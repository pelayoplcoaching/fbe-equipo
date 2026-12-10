-- =====================================================================
-- FBE Equipo, migración 117: pausar un protocolo, qué días te lo recuerda, una nota al marcarlo y la vista del equipo
--
-- Por qué (Pelayo, 2/12/2026: «otras 20 mejoras de funcionamiento» de los protocolos, las cinco que necesitan la base;
-- documento «Protocolos FBE: el marco y el primero», propuesta del 2/12):
--   * (36) Pausarlo unos días (vacaciones, enfermedad): sin recordatorio y sin que esos días rompan su racha.
--     protocolos_atleta.pausa_desde y pausa_hasta (la última pausa; la app no cuenta esos días).
--   * (37) Qué días de la semana le llega el recordatorio (por ejemplo, solo entre semana): protocolos_atleta.aviso_dias
--     (1 = lunes ... 7 = domingo; null, todos).
--   * (38) Una nota corta y opcional al marcarlo («¿qué tal?»), que ve su coach: protocolos_hechos.nota (hasta 280 letras).
--     Es lo único nuevo que se guarda de cada atleta (política de privacidad 2026-12.50, «Tus protocolos»).
--   * (39, 40) El coach ve, de todo el equipo, quién tiene cada protocolo y cómo le va, y en Revisar quién lleva 5 días
--     sin marcar uno que tiene activado: protocolos_equipo().
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 116 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 117 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 117 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 117;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 116) then  -- (2) la anterior
    raise exception 'Falta la migración 116 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las columnas nuevas
-- ---------------------------------------------------------------------
alter table public.protocolos_atleta add column if not exists pausa_desde date;
alter table public.protocolos_atleta add column if not exists pausa_hasta date;
alter table public.protocolos_atleta add column if not exists aviso_dias smallint[];
alter table public.protocolos_hechos add column if not exists nota text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'protocolos_atleta_pausa_valida') then
    alter table public.protocolos_atleta add constraint protocolos_atleta_pausa_valida check (
      (pausa_desde is null and pausa_hasta is null) or (pausa_desde is not null and pausa_hasta is not null and pausa_hasta >= pausa_desde and pausa_hasta - pausa_desde <= 60));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'protocolos_atleta_dias_validos') then
    alter table public.protocolos_atleta add constraint protocolos_atleta_dias_validos check (
      aviso_dias is null or (cardinality(aviso_dias) between 1 and 7 and aviso_dias <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'protocolos_hechos_nota_valida') then
    alter table public.protocolos_hechos add constraint protocolos_hechos_nota_valida check (nota is null or char_length(nota) between 1 and 280);
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Lo que devuelve protocolos_de() de cada protocolo y de cada día marcado (con la pausa, los días y la nota)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.protocolo_json(x public.protocolos_atleta) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('protocolo', x.protocolo, 'nombre', x.nombre, 'aviso_hora', to_char(x.aviso_hora, 'HH24:MI'),
    'tras_amanecer', x.tras_amanecer, 'antes_atardecer', x.antes_atardecer, 'activo', x.activo, 'desde', x.desde, 'creado_en', x.creado_en,
    'pausa_desde', x.pausa_desde, 'pausa_hasta', x.pausa_hasta, 'aviso_dias', to_jsonb(x.aviso_dias));
$$;

create or replace function public.protocolos_de(p_atleta uuid default null, p_desde date default null, p_todos boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_atleta uuid := fbe_privado.protocolos_de_quien(p_atleta); v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  return jsonb_build_object(
    'protocolos', coalesce((select jsonb_agg(fbe_privado.protocolo_json(x) order by x.creado_en, x.protocolo) from public.protocolos_atleta x
      where x.atleta_id = v_atleta and (x.activo or coalesce(p_todos, false))), '[]'::jsonb),
    'hechos', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('protocolo', h.protocolo, 'fecha', h.fecha, 'nota', h.nota)) order by h.fecha, h.protocolo)
      from public.protocolos_hechos h where h.atleta_id = v_atleta and h.fecha >= coalesce(p_desde, v_hoy - 35)), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------
-- 3. Quitarlo deja también sin pausa ni días (si lo vuelve a activar, empieza limpio)
-- ---------------------------------------------------------------------
create or replace function public.protocolo_quitar(p_protocolo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_atleta uuid := fbe_privado.protocolos_mio();
begin
  update public.protocolos_atleta set activo = false, aviso_hora = null, pausa_desde = null, pausa_hasta = null, aviso_dias = null
  where atleta_id = v_atleta and protocolo = p_protocolo;
end $$;

-- ---------------------------------------------------------------------
-- 4. (36) Pausarlo hasta un día (como mucho, 60 días) o reanudarlo (p_hasta null)
-- ---------------------------------------------------------------------
create or replace function public.protocolo_pausar(p_protocolo text, p_hasta date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v public.protocolos_atleta;
begin
  select * into v from public.protocolos_atleta where atleta_id = v_atleta and protocolo = p_protocolo and activo;
  if not found then raise exception 'Ese protocolo no lo tienes activado' using errcode = '22023'; end if;
  if p_hasta is null then
    -- Reanudar: si la pausa ya había empezado, acaba ayer (esos días siguen sin contar); si no, se borra
    update public.protocolos_atleta set
      pausa_hasta = case when pausa_desde is not null and pausa_desde < v_hoy and pausa_hasta >= v_hoy then v_hoy - 1 when pausa_desde is not null and pausa_desde >= v_hoy then null else pausa_hasta end,
      pausa_desde = case when pausa_desde is not null and pausa_desde >= v_hoy then null else pausa_desde end
    where atleta_id = v_atleta and protocolo = p_protocolo returning * into v;
  else
    if p_hasta < v_hoy or p_hasta > v_hoy + 60 then raise exception 'Como mucho, una pausa de 60 días' using errcode = '22023'; end if;
    update public.protocolos_atleta set
      pausa_desde = case when pausa_desde is not null and v_hoy between pausa_desde and pausa_hasta then pausa_desde else v_hoy end,
      pausa_hasta = p_hasta
    where atleta_id = v_atleta and protocolo = p_protocolo returning * into v;
  end if;
  return fbe_privado.protocolo_json(v);
end $$;

-- ---------------------------------------------------------------------
-- 5. (37) Qué días le llega el recordatorio (1 = lunes ... 7 = domingo; null o los siete, todos)
-- ---------------------------------------------------------------------
create or replace function public.protocolo_dias(p_protocolo text, p_dias smallint[] default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_dias smallint[] := (select array_agg(distinct d order by d) from unnest(p_dias) d);
  v public.protocolos_atleta;
begin
  if v_dias is not null and (cardinality(v_dias) = 0 or not (v_dias <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])) then
    raise exception 'Elige al menos un día' using errcode = '22023';
  end if;
  if cardinality(v_dias) = 7 then v_dias := null; end if;
  update public.protocolos_atleta set aviso_dias = v_dias where atleta_id = v_atleta and protocolo = p_protocolo and activo returning * into v;
  if not found then raise exception 'Ese protocolo no lo tienes activado' using errcode = '22023'; end if;
  return fbe_privado.protocolo_json(v);
end $$;

-- ---------------------------------------------------------------------
-- 6. (38) La nota de un día marcado (de la última semana, como marcarlo); vacía, se borra
-- ---------------------------------------------------------------------
create or replace function public.protocolo_nota(p_protocolo text, p_fecha date, p_nota text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_nota text := nullif(btrim(fbe_privado.texto_limpio(p_nota)), '');
begin
  if p_fecha is null or p_fecha > v_hoy or p_fecha < v_hoy - 6 then raise exception 'Solo se anota lo de esta última semana' using errcode = '22023'; end if;
  if char_length(v_nota) > 280 then raise exception 'La nota, como mucho 280 letras' using errcode = '22023'; end if;
  update public.protocolos_hechos set nota = v_nota where atleta_id = v_atleta and protocolo = p_protocolo and fecha = p_fecha;
  if not found then raise exception 'Márcalo primero; luego le pones la nota' using errcode = '22023'; end if;
end $$;

-- ---------------------------------------------------------------------
-- 7. El recordatorio: ni durante la pausa ni los días que no ha elegido
-- ---------------------------------------------------------------------
create or replace function fbe_privado.recordatorios_protocolos(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_dia smallint := extract(isodow from (p_ahora at time zone 'Europe/Madrid')::date)::smallint;
  v_amanecer time := fbe_privado.amanecer_madrid((p_ahora at time zone 'Europe/Madrid')::date);
  v_atardecer time := fbe_privado.atardecer_madrid((p_ahora at time zone 'Europe/Madrid')::date);
  v_n integer := 0;
begin
  with x as materialized (
    select d.perfil_id, p.protocolo, p.nombre,
           case when p.tras_amanecer then greatest(p.aviso_hora, v_amanecer)
                when p.antes_atardecer then least(p.aviso_hora, v_atardecer - interval '30 minutes')
                else p.aviso_hora end as hora
    from fbe_privado.destinatarios d
    join public.protocolos_atleta p on p.atleta_id = d.atleta_id and p.activo and p.aviso_hora is not null
    where not ('protocolos' = any (d.desactivados))
      and not (p.pausa_desde is not null and v_hoy between p.pausa_desde and p.pausa_hasta)
      and (p.aviso_dias is null or v_dia = any (p.aviso_dias))
      and not exists (select 1 from public.protocolos_hechos h where h.atleta_id = p.atleta_id and h.protocolo = p.protocolo and h.fecha = v_hoy)
  )
  select count(*) into v_n from x
  where v_local >= v_hoy + x.hora and v_local < v_hoy + x.hora + interval '1 hour'
    and fbe_privado.notificar_seguro(x.perfil_id, 'protocolos', 'Te toca: ' || left(x.nombre, 60), 'Márcalo en Hoy cuando lo hagas.',
          '#hoy', 'recordatorio_protocolo:' || x.protocolo || ':' || v_hoy, p_ahora,
          (v_hoy + x.hora + interval '3 hours') at time zone 'Europe/Madrid');
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 8. (39, 40) El equipo, para el coach: cada atleta que no está de baja y tiene alguno activado, con lo suyo de las
--    5 últimas semanas (sin las notas: esas, en la ficha de cada uno)
-- ---------------------------------------------------------------------
create or replace function public.protocolos_equipo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('atleta_id', a.id, 'nombre', a.nombre,
      'protocolos', (select jsonb_agg(fbe_privado.protocolo_json(x) order by x.creado_en, x.protocolo) from public.protocolos_atleta x where x.atleta_id = a.id and x.activo),
      'hechos', coalesce((select jsonb_agg(jsonb_build_object('protocolo', h.protocolo, 'fecha', h.fecha) order by h.fecha, h.protocolo)
        from public.protocolos_hechos h where h.atleta_id = a.id and h.fecha >= v_hoy - 35), '[]'::jsonb)) order by a.nombre)
    from public.atletas a
    where a.estado <> 'baja' and exists (select 1 from public.protocolos_atleta x where x.atleta_id = a.id and x.activo)), '[]'::jsonb);
end $$;

-- La app la llama para saber que la base ya tiene la 117
create or replace function public.protocolos_117() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 9. Permisos (como al final de 003 a 116)
-- ---------------------------------------------------------------------
revoke truncate, references, trigger on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
revoke execute on function public.crear_recordatorios(timestamptz), public.notificaciones_por_enviar(integer, boolean),
  public.notificaciones_resultado(jsonb), public.salud_recibir(text, jsonb), public.calendario_de(text) from public, anon, authenticated;
revoke execute on function public.sesion_video_proteger(), public.guia_tocar(), public.novedad_tocar() from public, anon, authenticated;
revoke execute on function public.crear_recordatorios_apuntes(timestamptz) from public, anon, authenticated;
revoke execute on function public.novedad_audio_fuera() from public, anon, authenticated;
revoke execute on function public.mensaje_coach_audio_fuera() from public, anon, authenticated;
-- (073) la de la cola de las portadas es de un trigger: nadie la llama
revoke execute on function public.portada_fuera() from public, anon, authenticated;
-- (las del reloj, si están)
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('reloj_estado', 'reloj_serie', 'reloj_saltar', 'reloj_elegir', 'reloj_terminar') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;
-- (079) la de un trigger: nadie la llama
revoke execute on function public.menu_comida_con_foto() from public, anon, authenticated;
-- (089) las de dos triggers: nadie las llama
revoke execute on function public.carrera_atleta_salud(), public.carrera_manana_comprobar() from public, anon, authenticated;
-- (091) la de un trigger: nadie la llama
revoke execute on function public.atleta_visto_bueno_salud() from public, anon, authenticated;
-- (100) la de un trigger: nadie la llama
revoke execute on function public.esencial_nota_tope() from public, anon, authenticated;
-- (103) las de los disparadores de los ajustes: nadie las llama
revoke execute on function public.esencial_ajuste_hora(), public.esencial_ajuste_registrar() from public, anon, authenticated;
-- (105) la del disparador del perfil de nutrición: nadie la llama
revoke execute on function public.nutricion_perfil_hora() from public, anon, authenticated;
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (117)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
