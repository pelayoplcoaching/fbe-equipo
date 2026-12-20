-- =====================================================================
-- FBE Equipo, migración 146: FBE Esencial, el grupo de salida: «Tus cuatro primeras semanas» y la orla
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 46 y 47 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38,
-- «ponte de momento con la uno», lo que queda de la comunidad):
--   1. (n.º 47) El reto de las cuatro primeras semanas, solo para cada grupo de salida (los que empiezan el mismo lunes, 134):
--      esencial_reto_inicio() le dice a cada uno cómo van sus cuatro primeras semanas (cumplida si ha hecho al menos la mitad
--      de sus sesiones, como la racha compartida; en pausa no cuenta) y, del grupo, solo cifras: cuántos van al día (ninguna
--      semana sin cumplir hasta ahora). Sale de la semana 1 a la 5 (la 5, para ver cómo acabó).
--   2. (n.º 46) La orla del grupo, al acabar las 12 semanas (de la semana 13 a la 20): cuántos empezasteis (también quien ya no
--      está), cuántos han llegado entrenando (alguna sesión hecha en las semanas 11 o 12) y las sesiones y semanas cumplidas de
--      todos. Los nombres, solo de quien elige salir (esencial_orla, apagado de entrada) y solo para los del grupo.
--   Para quien lleva seguimiento no cambia nada. «Descargar mis datos» lleva si eligió salir en la orla.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 145 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 146 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 146 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 146;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 145) then  -- (2) la anterior
    raise exception 'Falta la migración 145 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El grupo de cada uno y sus semanas
-- ---------------------------------------------------------------------
-- Los de un grupo de salida (los que siguen y, con p_todos, también quien está de baja): su atleta y su perfil
create or replace function fbe_privado.esencial_del_grupo(p_grupo date, p_todos boolean default false)
returns table (atleta_id uuid, perfil_id uuid, nombre text, baja boolean)
language sql stable security definer set search_path = '' as $$
  select a.id, a.perfil_id, a.nombre, a.estado = 'baja'
  from public.atletas a
  where a.modalidad = 'por_su_cuenta' and a.esencial_inicio is not null
    and a.esencial_inicio <= (now() at time zone 'Europe/Madrid')::date
    and (p_todos or a.estado <> 'baja')
    and fbe_privado.esencial_grupo_de(a.esencial_inicio) = p_grupo
$$;

-- Su grupo (como esencial_mi_grupo de la 134): el lunes del grupo y en qué semana va (1 = la primera), o nada
create or replace function fbe_privado.esencial_mi_grupo_lunes(p_atleta uuid) returns date
language sql stable security definer set search_path = '' as $$
  select case when fbe_privado.es_esencial(a.id) and a.esencial_inicio <= (now() at time zone 'Europe/Madrid')::date
              then fbe_privado.esencial_grupo_de(a.esencial_inicio) end
  from public.atletas a where a.id = p_atleta
$$;

-- ---------------------------------------------------------------------
-- 2. «Tus cuatro primeras semanas» (n.º 47)
-- ---------------------------------------------------------------------
-- { lunes, semana, mias: ['si'|'no'|'pausa'|null (aún no ha llegado) × 4], personas, al_dia } (solo de la semana 1 a la 5)
create or replace function public.esencial_reto_inicio() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy - (extract(isodow from v_hoy)::int - 1);
  v_grupo date;
  v_semana integer;
  v_mias jsonb;
  v_personas integer;
  v_al_dia integer;
begin
  v_grupo := fbe_privado.esencial_mi_grupo_lunes(v_id);
  if v_grupo is null or v_grupo > v_hoy then return null; end if;
  v_semana := ((v_lunes - v_grupo) / 7) + 1;
  if v_semana < 1 or v_semana > 5 then return null; end if;
  -- (las semanas ya pasadas, y la de ahora si ya está cumplida; la que aún no ha llegado, nada)
  select jsonb_agg(case when v_grupo + 7 * k > v_lunes then null
                        when v_grupo + 7 * k = v_lunes and fbe_privado.racha_semana(v_id, v_lunes) <> 'si' then null
                        else fbe_privado.racha_semana(v_id, v_grupo + 7 * k) end order by k)
    into v_mias from generate_series(0, 3) as g(k);
  -- Del grupo, cuántos van al día: ninguna de sus semanas ya pasadas (de las cuatro) sin cumplir
  select count(*), count(*) filter (where not exists (
           select 1 from generate_series(0, 3) as g(k)
           where v_grupo + 7 * k < v_lunes and fbe_privado.racha_semana(d.atleta_id, v_grupo + 7 * k) = 'no'))
    into v_personas, v_al_dia
  from fbe_privado.esencial_del_grupo(v_grupo) d;
  return jsonb_build_object('lunes', v_grupo, 'semana', v_semana, 'mias', v_mias, 'personas', v_personas, 'al_dia', v_al_dia);
end $$;

-- ---------------------------------------------------------------------
-- 3. La orla del grupo (n.º 46)
-- ---------------------------------------------------------------------
create table if not exists public.esencial_orla (
  atleta_id  uuid primary key references public.atletas(id) on delete cascade,
  con_nombre boolean not null default false,
  cambiado_en timestamptz not null default now()
);
alter table public.esencial_orla enable row level security;
revoke all on public.esencial_orla from public, anon, authenticated;

-- { lunes, empezasteis, llegasteis, sesiones, semanas, con_nombre (lo mío), nombres: [nombre de pila de quien quiere salir] }
-- (de la semana 13 a la 20 de su grupo; con menos de tres en el grupo, nada)
create or replace function public.esencial_orla() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy - (extract(isodow from v_hoy)::int - 1);
  v_grupo date;
  v_semana integer;
  r record;
begin
  v_grupo := fbe_privado.esencial_mi_grupo_lunes(v_id);
  if v_grupo is null then return null; end if;
  v_semana := ((v_lunes - v_grupo) / 7) + 1;
  if v_semana < 13 or v_semana > 20 then return null; end if;
  with todos as (select * from fbe_privado.esencial_del_grupo(v_grupo, true)),
  ses as (
    select t.atleta_id, t.baja, w.fecha_inicio as lunes, s.completada
    from todos t join public.bloques b on b.atleta_id = t.atleta_id and not b.es_plantilla and b.estado <> 'cancelado'
    join public.semanas w on w.bloque_id = b.id and w.fecha_inicio >= v_grupo and w.fecha_inicio < v_grupo + 84
    join public.sesiones s on s.semana_id = w.id
  )
  select (select count(*) from todos) as empezasteis,
         (select count(distinct x.atleta_id) from ses x where not x.baja and x.completada and x.lunes >= v_grupo + 70) as llegasteis,
         (select count(*) from ses x where x.completada) as sesiones,
         (select count(*) from todos t cross join generate_series(0, 11) as g(k) where fbe_privado.racha_semana(t.atleta_id, v_grupo + 7 * k) = 'si') as semanas
    into r;
  if r.empezasteis < 3 then return null; end if;
  return jsonb_build_object('lunes', v_grupo, 'empezasteis', r.empezasteis, 'llegasteis', r.llegasteis, 'sesiones', r.sesiones, 'semanas', r.semanas,
    'con_nombre', coalesce((select o.con_nombre from public.esencial_orla o where o.atleta_id = v_id), false),
    'nombres', coalesce((select jsonb_agg(split_part(btrim(t.nombre), ' ', 1) order by t.nombre)
                         from fbe_privado.esencial_del_grupo(v_grupo) t join public.esencial_orla o on o.atleta_id = t.atleta_id and o.con_nombre), '[]'::jsonb));
end $$;

-- Salir (o no) con el nombre en la orla de su grupo
create or replace function public.esencial_orla_nombre(p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.mi_atleta_id();
begin
  if v_id is null or not fbe_privado.es_esencial(v_id) then raise exception 'Esto es para quien va por su cuenta en FBE Esencial' using errcode = '42501'; end if;
  insert into public.esencial_orla (atleta_id, con_nombre) values (v_id, coalesce(p_si, false))
  on conflict (atleta_id) do update set con_nombre = excluded.con_nombre, cambiado_en = now();
end $$;

-- Lo de la 146 de cada uno, para «Descargar mis datos»
create or replace function public.esencial_mis_datos_146() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public.mi_atleta_id() is null then null else jsonb_build_object(
    'orla_con_nombre', coalesce((select o.con_nombre from public.esencial_orla o where o.atleta_id = public.mi_atleta_id()), false)) end
$$;

-- La app la llama para saber que la base ya tiene la 146
create or replace function public.esencial_146() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 145)
-- ---------------------------------------------------------------------
revoke truncate, references, trigger on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
revoke execute on function public.crear_recordatorios(timestamptz), public.notificaciones_por_enviar(integer, boolean),
  public.notificaciones_resultado(jsonb), public.salud_recibir(text, jsonb), public.calendario_de(text),
  public.sesiones_hoy_de(uuid[]) from public, anon, authenticated;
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
-- (133) las de las compras de Apple: solo el servidor
revoke execute on function public.apple_aplicar(uuid, text, text, text, timestamptz, boolean, text, text, text, date),
  public.apple_cuenta_de(text) from public, anon, authenticated;
-- (134) las del permiso de Entrar con Apple: solo el servidor
revoke execute on function public.apple_guardar_token(uuid, text), public.apple_token_de_solicitud(uuid, uuid),
  public.apple_quitar_token(uuid) from public, anon, authenticated;
-- (134) las de la pregunta del mes, el grupo y la racha: sin sesión, nada
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;
-- (137) las de Stripe: solo el servidor
revoke execute on function public.stripe_aplicar(jsonb), public.stripe_invitacion_enviada(text) from public, anon, authenticated;
grant execute on function public.stripe_aplicar(jsonb), public.stripe_invitacion_enviada(text) to service_role;
-- (144) el 💪 desde el aviso: solo el servidor (la función «animar-aviso», con la clave de servicio)
revoke execute on function public.comunidad_reaccion_desde_aviso(uuid, uuid) from public, anon, authenticated;
grant execute on function public.comunidad_reaccion_desde_aviso(uuid, uuid) to service_role;


insert into public.fbe_migraciones (numero) values (146)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
