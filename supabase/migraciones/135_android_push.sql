-- =====================================================================
-- FBE Equipo, migración 135: los avisos de la app de Android (en la rama era la 131; main la usó antes para las nativas)
--
-- Por qué (Pelayo, 12/12/2026: «por mi adelante con que vayas haciendo la app [de Android] en una rama aparte»; rama
-- app-android, «claude/android-estado.md»):
--   * Los avisos que manda el servidor (mensajes, recordatorios…) llegan a la app de Android por FCM, el servicio de avisos
--     de Google (Firebase). El móvil se apunta en suscripciones_push con su token («fcm:» y el token, sin claves de
--     navegador): registrar_android_push(). La función enviar-notificaciones manda a Google las que empiezan por «fcm:»
--     (con el secreto FCM_CUENTA; sin él, no se manda nada a los Android y sus tokens se quedan).
--   * android_135(): no hace nada; la app la llama para saber que la base ya tiene esto.
--
-- Qué hace: amplía la comprobación de suscripciones_push (la de la 112) para admitir «fcm:» y crea las dos funciones.
-- Nada más: los navegadores y los iPhone siguen igual.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 134 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la web y el iPhone funcionan igual; la app de Android, sin avisos del servidor.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 135 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 135 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 135;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 134) then  -- (2) la anterior
    raise exception 'Falta la migración 134 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Los Android con la app, en suscripciones_push: «fcm:» y su token (letras, cifras, «_», «-» y «:»; Google no fija su
--    largo: de 32 a 1000), sin las claves de navegador ni VAPID. El resto, como en la 112.
-- ---------------------------------------------------------------------
alter table public.suscripciones_push drop constraint if exists suscripciones_push_valida;
alter table public.suscripciones_push add constraint suscripciones_push_valida check (
  char_length(endpoint) <= 1024
  and (
    -- (con «is not null» delante: un null haría el «and» desconocido, y la base da por buena una comprobación desconocida)
    (endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[!-~]+$'
      and p256dh is not null and auth is not null
      and p256dh ~ '^B[A-Za-z0-9_-]{86}$'
      and auth ~ '^[A-Za-z0-9_-]{22}$'
      and (vapid is null or vapid ~ '^B[A-Za-z0-9_-]{86}$'))
    or (endpoint ~ '^apns:[0-9a-f]{64,200}$' and p256dh is null and auth is null and vapid is null)
    -- (Postgres no admite repeticiones de más de 255 en una expresión: el largo, aparte)
    or (endpoint ~ '^fcm:[A-Za-z0-9_:-]+$' and char_length(endpoint) between 36 and 1004 and p256dh is null and auth is null and vapid is null)
  )
  and (dispositivo is null or (char_length(dispositivo) <= 60 and public.texto_visible(dispositivo)))
  and fallos between 0 and 1000
  and (ultimo_error is null or char_length(ultimo_error) <= 200)
);

-- Activar los avisos en la app de Android (y ponerlos al día al abrirla: Google puede cambiar el token). Igual que
-- registrar_iphone_push (112): si ese token era de otra cuenta (mismo móvil, otra persona), pasa a esta; p_anterior, el que
-- tenía este móvil si ha cambiado (se quita); como mucho 10 por cuenta. El token se guarda tal cual (distingue mayúsculas).
create or replace function public.registrar_android_push(p_token text, p_anterior text default null, p_dispositivo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_token text := btrim(coalesce(p_token, ''));
  v_id uuid;
begin
  if v_uid is null or not fbe_privado.puede_recibir(v_uid) then
    raise exception 'Solo las cuentas vinculadas a una ficha (o la del coach) pueden activar las notificaciones' using errcode = '42501';
  end if;
  if v_token !~ '^[A-Za-z0-9_:-]+$' or char_length(v_token) not between 32 and 1000 then
    raise exception 'Ese no es un token de avisos de Android' using errcode = '22023';
  end if;
  if p_anterior is not null and btrim(p_anterior) <> v_token then
    delete from public.suscripciones_push where usuario_id = v_uid and endpoint = 'fcm:' || btrim(p_anterior);
  end if;
  delete from public.suscripciones_push where endpoint = 'fcm:' || v_token and usuario_id <> v_uid;
  insert into public.suscripciones_push as s (usuario_id, endpoint, p256dh, auth, dispositivo, vapid)
  values (v_uid, 'fcm:' || v_token, null, null, coalesce(fbe_privado.linea(p_dispositivo, 60), 'Android · app'), null)
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id, dispositivo = coalesce(excluded.dispositivo, s.dispositivo), fallos = 0, ultimo_error = null
  returning s.id into v_id;
  delete from public.suscripciones_push where id in (
    select s.id from public.suscripciones_push s where s.usuario_id = v_uid
    order by coalesce(s.usada_en, s.creada_en) desc, s.creada_en desc offset 10);
  return v_id;
end $$;

create or replace function public.android_135() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 2. Permisos (como en la 134: los de siempre, con los de las 131 a 134)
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

insert into public.fbe_migraciones (numero) values (135)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
