-- =====================================================================
-- FBE Equipo, migración 116: el recordatorio de antes de que anochezca (protocolos FBE)
--
-- Por qué (Pelayo, 1/12/2026: el segundo protocolo, «Luz de día por la tarde»; documento «Protocolos FBE: el marco y el
-- primero»): su recordatorio llega a la hora que elige cada atleta para salir por la tarde, pero nunca más tarde de media
-- hora antes de que se ponga el sol en Madrid (en invierno, si elige las 18:30, le llega antes, cuando aún hay luz).
--   * protocolos_atleta.antes_atardecer: si su recordatorio no pasa de esa hora (como tras_amanecer, de la 115, al revés).
--   * fbe_privado.atardecer_madrid(día): la hora a la que se pone el sol en Madrid (la misma cuenta que el amanecer).
--   * protocolo_activar() acepta p_atardecer; protocolos_de() lo devuelve; el recordatorio lo tiene en cuenta.
--   No guarda nada nuevo de nadie: la hora del recordatorio ya estaba (política 2026-12.49).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 115 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 116 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 116 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 116;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 115) then  -- (2) la anterior
    raise exception 'Falta la migración 115 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La columna nueva
-- ---------------------------------------------------------------------
alter table public.protocolos_atleta add column if not exists antes_atardecer boolean not null default false;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'protocolos_atleta_amanecer_o_atardecer') then
    alter table public.protocolos_atleta add constraint protocolos_atleta_amanecer_o_atardecer check (not (tras_amanecer and antes_atardecer));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. La puesta de sol en Madrid (la misma aproximación que amanecer_madrid, de la 115; error de un par de minutos)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.atardecer_madrid(p_dia date) returns time
language sql stable set search_path = '' as $$
  with g as (select 2 * pi() / 365 * (extract(doy from p_dia)::float8 - 1) as y),
  e as (select 229.18 * (0.000075 + 0.001868 * cos(y) - 0.032077 * sin(y) - 0.014615 * cos(2 * y) - 0.040849 * sin(2 * y)) as eq,
               0.006918 - 0.399912 * cos(y) + 0.070257 * sin(y) - 0.006758 * cos(2 * y) + 0.000907 * sin(2 * y)
                 - 0.002697 * cos(3 * y) + 0.00148 * sin(3 * y) as de
        from g),
  h as (select eq, degrees(acos(cos(radians(90.833)) / (cos(radians(40.4168)) * cos(de)) - tan(radians(40.4168)) * tan(de))) as ha from e)
  select ((p_dia + make_interval(mins => round(720 - 4 * (-3.7038 - ha) - eq)::int)) at time zone 'UTC' at time zone 'Europe/Madrid')::time from h
$$;

-- ---------------------------------------------------------------------
-- 3. Lo que devuelve protocolos_de() de cada protocolo, con antes_atardecer
-- ---------------------------------------------------------------------
create or replace function fbe_privado.protocolo_json(x public.protocolos_atleta) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('protocolo', x.protocolo, 'nombre', x.nombre, 'aviso_hora', to_char(x.aviso_hora, 'HH24:MI'),
    'tras_amanecer', x.tras_amanecer, 'antes_atardecer', x.antes_atardecer, 'activo', x.activo, 'desde', x.desde, 'creado_en', x.creado_en);
$$;

-- ---------------------------------------------------------------------
-- 4. Activarlo, con p_atardecer (la de la 115 tenía 4 parámetros: se cambia por esta, que los acepta igual)
-- ---------------------------------------------------------------------
drop function if exists public.protocolo_activar(text, text, text, boolean);
create or replace function public.protocolo_activar(p_protocolo text, p_nombre text, p_hora text default null, p_amanecer boolean default false,
  p_atardecer boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_nombre text := fbe_privado.texto_limpio(p_nombre);
  v_hora time;
  v public.protocolos_atleta;
begin
  if p_protocolo is null or p_protocolo !~ '^[a-z][a-z0-9-]{1,40}$' then raise exception 'Ese protocolo no existe' using errcode = '22023'; end if;
  if v_nombre is null or char_length(v_nombre) > 60 then raise exception 'Ese protocolo no existe' using errcode = '22023'; end if;
  if p_hora is not null then
    begin v_hora := p_hora::time; exception when others then raise exception 'Esa hora no vale' using errcode = '22023'; end;
    if p_hora !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Esa hora no vale' using errcode = '22023'; end if;
    if v_hora < time '05:00' or v_hora > time '23:30' then raise exception 'La hora del recordatorio, entre las 5:00 y las 23:30' using errcode = '22023'; end if;
  end if;
  if coalesce(p_amanecer, false) and coalesce(p_atardecer, false) then raise exception 'Esa hora no vale' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('fbe-protocolos:' || v_atleta::text));
  if not exists (select 1 from public.protocolos_atleta where atleta_id = v_atleta and protocolo = p_protocolo and activo)
     and (select count(*) from public.protocolos_atleta where atleta_id = v_atleta and activo) >= 3 then
    raise exception 'Como mucho, 3 protocolos a la vez: quita alguno antes' using errcode = '22023';
  end if;
  insert into public.protocolos_atleta as t (atleta_id, protocolo, nombre, aviso_hora, tras_amanecer, antes_atardecer, activo, desde)
    values (v_atleta, p_protocolo, v_nombre, v_hora, coalesce(p_amanecer, false), coalesce(p_atardecer, false), true, (now() at time zone 'Europe/Madrid')::date)
  on conflict (atleta_id, protocolo) do update set nombre = excluded.nombre, aviso_hora = excluded.aviso_hora, tras_amanecer = excluded.tras_amanecer, antes_atardecer = excluded.antes_atardecer,
    desde = case when t.activo then t.desde else excluded.desde end, activo = true
  returning * into v;
  return fbe_privado.protocolo_json(v);
end $$;

-- ---------------------------------------------------------------------
-- 5. El recordatorio: el de antes de que anochezca, no más tarde de media hora antes de la puesta de sol
-- ---------------------------------------------------------------------
create or replace function fbe_privado.recordatorios_protocolos(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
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
      and not exists (select 1 from public.protocolos_hechos h where h.atleta_id = p.atleta_id and h.protocolo = p.protocolo and h.fecha = v_hoy)
  )
  select count(*) into v_n from x
  where v_local >= v_hoy + x.hora and v_local < v_hoy + x.hora + interval '1 hour'
    and fbe_privado.notificar_seguro(x.perfil_id, 'protocolos', 'Te toca: ' || left(x.nombre, 60), 'Márcalo en Hoy cuando lo hagas.',
          '#hoy', 'recordatorio_protocolo:' || x.protocolo || ':' || v_hoy, p_ahora,
          (v_hoy + x.hora + interval '3 hours') at time zone 'Europe/Madrid');
  return v_n;
end $$;

-- La app la llama para saber que la base ya tiene la 116
create or replace function public.protocolos_116() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 6. Permisos (como al final de 003 a 115)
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

insert into public.fbe_migraciones (numero) values (116)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
