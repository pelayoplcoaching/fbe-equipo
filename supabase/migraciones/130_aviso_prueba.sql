-- =====================================================================
-- FBE Equipo, migración 130: el aviso de prueba ya no dice «FBE Atletas»
--
-- Por qué (10/12/2026): al activar los avisos en la app de iPhone, Pelayo recibió el de prueba con el nombre viejo
-- («Así te llegarán los avisos de FBE Atletas.»). La app se llama FBE Equipo y, para quien entra por su cuenta, FBE
-- Esencial: el texto pasa a no nombrarla («Así te llegarán los avisos de la app.»).
--
-- Qué hace: vuelve a crear public.probar_notificacion() igual que estaba (010), con ese texto cambiado. Nada más: ni
-- tablas, ni permisos, ni datos. Se puede ejecutar las veces que haga falta.
-- =====================================================================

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
