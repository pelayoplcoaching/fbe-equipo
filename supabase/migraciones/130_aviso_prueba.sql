-- =====================================================================
-- FBE Equipo, migración 130: el aviso de prueba ya no dice «FBE Atletas»
--
-- Por qué (10/12/2026): al activar los avisos en la app de iPhone, Pelayo recibió el de prueba con el nombre viejo
-- («Así te llegarán los avisos de FBE Atletas.»). La app se llama FBE Equipo y, para quien entra por su cuenta, FBE
-- Esencial: el texto pasa a no nombrarla («Así te llegarán los avisos de la app.»).
--
-- Qué hace: vuelve a crear public.probar_notificacion() igual que estaba (010), con ese texto cambiado. Nada más: ni
-- tablas, ni datos; los permisos, los de siempre (los repasa al final, como todas).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 129 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: solo cambia ese texto.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 130 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 130 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 130;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 129) then  -- (2) la anterior
    raise exception 'Falta la migración 129 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El aviso de prueba, sin el nombre viejo de la app (igual que en la 010, con el texto cambiado)
create or replace function public.probar_notificacion() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_clave text := 'prueba:' || to_char(now() at time zone 'Europe/Madrid', 'YYYYMMDDHH24MI');
begin
  if v_uid is null or not fbe_privado.puede_recibir(v_uid) then
    raise exception 'Solo las cuentas vinculadas a una ficha (o la del coach) reciben notificaciones' using errcode = '42501';
  end if;
  if not exists (select 1 from public.suscripciones_push where usuario_id = v_uid)
     and not exists (select 1 from public.preferencias_notificaciones where usuario_id = v_uid and email) then
    return 'sin_canal';
  end if;
  if exists (select 1 from public.notificaciones where usuario_id = v_uid and clave = v_clave) then return 'espera'; end if;
  perform fbe_privado.notificar(v_uid, 'prueba', 'Notificaciones activadas', 'Así te llegarán los avisos de la app.',
    case when exists (select 1 from public.perfiles where id = v_uid and rol = 'coach') then '#cuenta' else '#perfil' end,
    v_clave, now(), now() + interval '1 hour');
  return 'ok';
end $$;

-- ---------------------------------------------------------------------
-- 2. Permisos (como en la 129)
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

insert into public.fbe_migraciones (numero) values (130)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
