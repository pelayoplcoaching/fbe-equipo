-- =====================================================================
-- FBE Equipo, migración 128: el tipo y los minutos del cardio que marcas en su protocolo
--
-- Por qué (Pelayo, 8/12/2026, protocolos 14, 15 y 16 de Movimiento: «sí que podemos ejecutar una migración para el cardio»;
-- documento «Protocolos FBE: el marco y el primero», sección «Fuerza, cardio y movilidad»):
--   * El protocolo 15, «Cardio en tres tiempos»: el cardio que haces por tu cuenta lo marcas tú y eliges cuál ha sido (suave,
--     media o intensa) y cuántos minutos, para que sume en la pieza «Cardio» de tu semana base (la intensa cuenta doble, como en
--     la OMS). protocolos_hechos.tipo y protocolos_hechos.minutos (de 1 a 300), los dos o ninguno.
--   * protocolo_cardio(): marca ese día (si no lo estaba) con su tipo y sus minutos, o se los quita (los dos nulos). Solo el
--     protocolo «cardio» y solo lo de la última semana, como marcarlo.
--   * protocolos_de() devuelve también el tipo y los minutos de cada día marcado.
--   Es lo único nuevo que se guarda de cada atleta (política de privacidad 2026-12.53, «Tus protocolos»). El cardio de tu plan
--   no se toca: la app lo suma por su cuenta, como siempre.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 127 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 128 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 128 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 128;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 127) then  -- (2) la anterior
    raise exception 'Falta la migración 127 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las columnas nuevas: el tipo de sesión y sus minutos (los dos o ninguno)
-- ---------------------------------------------------------------------
alter table public.protocolos_hechos add column if not exists tipo text;
alter table public.protocolos_hechos add column if not exists minutos smallint;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'protocolos_hechos_cardio_valido') then
    alter table public.protocolos_hechos add constraint protocolos_hechos_cardio_valido check (
      (tipo is null and minutos is null) or (tipo is not null and minutos is not null and tipo in ('suave', 'media', 'intensa') and minutos between 1 and 300));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Lo que devuelve protocolos_de(): lo de la 117 y, de cada día marcado, su tipo y sus minutos (si los tiene)
-- ---------------------------------------------------------------------
create or replace function public.protocolos_de(p_atleta uuid default null, p_desde date default null, p_todos boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_atleta uuid := fbe_privado.protocolos_de_quien(p_atleta); v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  return jsonb_build_object(
    'protocolos', coalesce((select jsonb_agg(fbe_privado.protocolo_json(x) order by x.creado_en, x.protocolo) from public.protocolos_atleta x
      where x.atleta_id = v_atleta and (x.activo or coalesce(p_todos, false))), '[]'::jsonb),
    'hechos', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('protocolo', h.protocolo, 'fecha', h.fecha, 'nota', h.nota,
        'tipo', h.tipo, 'minutos', h.minutos)) order by h.fecha, h.protocolo)
      from public.protocolos_hechos h where h.atleta_id = v_atleta and h.fecha >= coalesce(p_desde, v_hoy - 35)), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------
-- 3. El cardio de un día: lo marca (si no lo estaba) con su tipo y sus minutos; con los dos nulos, se los quita (sigue marcado)
-- ---------------------------------------------------------------------
create or replace function public.protocolo_cardio(p_protocolo text, p_fecha date default null, p_tipo text default null, p_minutos integer default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_fecha date := coalesce(p_fecha, v_hoy);
  v_tipo text := nullif(btrim(coalesce(p_tipo, '')), '');
  v public.protocolos_hechos;
begin
  if p_protocolo is distinct from 'cardio' then raise exception 'El tipo y los minutos son solo del cardio' using errcode = '22023'; end if;
  if not exists (select 1 from public.protocolos_atleta where atleta_id = v_atleta and protocolo = p_protocolo and activo) then
    raise exception 'Ese protocolo no lo tienes activado' using errcode = '22023';
  end if;
  if v_fecha > v_hoy or v_fecha < v_hoy - 6 then raise exception 'Solo se marca lo de esta última semana' using errcode = '22023'; end if;
  if (v_tipo is null) <> (p_minutos is null) then raise exception 'Elige el tipo y los minutos' using errcode = '22023'; end if;
  if v_tipo is not null and v_tipo not in ('suave', 'media', 'intensa') then raise exception 'Ese tipo no vale: suave, media o intensa' using errcode = '22023'; end if;
  if p_minutos is not null and (p_minutos < 1 or p_minutos > 300) then raise exception 'Los minutos, de 1 a 300' using errcode = '22023'; end if;
  insert into public.protocolos_hechos (atleta_id, protocolo, fecha, tipo, minutos) values (v_atleta, p_protocolo, v_fecha, v_tipo, p_minutos)
    on conflict (atleta_id, protocolo, fecha) do update set tipo = excluded.tipo, minutos = excluded.minutos
    returning * into v;
  return jsonb_strip_nulls(jsonb_build_object('protocolo', v.protocolo, 'fecha', v.fecha, 'nota', v.nota, 'tipo', v.tipo, 'minutos', v.minutos));
end $$;

-- La app la llama para saber que la base ya tiene la 128
create or replace function public.protocolos_128() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 127)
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
-- (123) la del disparador del árbol: nadie la llama
revoke execute on function public.esencial_arbol_tocar() from public, anon, authenticated;
-- (105) la del disparador del perfil de nutrición: nadie la llama
revoke execute on function public.nutricion_perfil_hora() from public, anon, authenticated;
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (128)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
