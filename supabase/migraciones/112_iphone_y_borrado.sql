-- =====================================================================
-- FBE Equipo, migración 112: los avisos de la app de iPhone y «Borrar mi cuenta»
--
-- Por qué (Pelayo, 29/11/2026, preparando el paso al App Store; «claude/app-store-preparacion.md»):
--   * Los avisos que manda el servidor (mensajes, recordatorios…) llegan a la app de iPhone por APNs, el servicio de Apple.
--     El iPhone se apunta en suscripciones_push con su token («apns:» y el token en hexadecimal, sin claves de navegador):
--     registrar_iphone_push(). La función enviar-notificaciones manda a Apple las que empiezan por «apns:».
--   * Apple obliga a poder pedir el borrado de la cuenta desde la app (norma 5.1.1(v)). Pelayo prefiere que le llegue la
--     solicitud y cerrarla él en unos días: solicitudes_borrado, un aviso al coach («borrar_cuenta») y, desde su Cuenta,
--     «Borrar su cuenta y sus datos» (la app borra la ficha con sus archivos y después cerrar_solicitud_borrado() borra la
--     cuenta de acceso). El atleta puede anularla mientras esté pendiente.
--   * borrado_112(): no hace nada; la app la llama para saber que la base ya tiene esto.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 111 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 112 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 112 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 112;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 111) then  -- (2) la anterior
    raise exception 'Falta la migración 111 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Los iPhone con la app, en suscripciones_push: «apns:» y su token (hexadecimal; Apple dice que puede crecer, así que
--    de 64 a 200 cifras), sin las claves de navegador ni VAPID
-- ---------------------------------------------------------------------
alter table public.suscripciones_push alter column p256dh drop not null;
alter table public.suscripciones_push alter column auth drop not null;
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
  )
  and (dispositivo is null or (char_length(dispositivo) <= 60 and public.texto_visible(dispositivo)))
  and fallos between 0 and 1000
  and (ultimo_error is null or char_length(ultimo_error) <= 200)
);

-- Activar los avisos en la app de iPhone (y ponerlos al día al abrirla: Apple puede cambiar el token). Si ese token era de
-- otra cuenta (mismo iPhone, otra persona), pasa a esta. p_anterior: el token que tenía este iPhone, si ha cambiado (se
-- quita). Como mucho 10 por cuenta, como en el navegador.
create or replace function public.registrar_iphone_push(p_token text, p_anterior text default null, p_dispositivo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_token text := lower(btrim(coalesce(p_token, '')));
  v_id uuid;
begin
  if v_uid is null or not fbe_privado.puede_recibir(v_uid) then
    raise exception 'Solo las cuentas vinculadas a una ficha (o la del coach) pueden activar las notificaciones' using errcode = '42501';
  end if;
  if v_token !~ '^[0-9a-f]{64,200}$' then
    raise exception 'Ese no es un token de avisos de iPhone' using errcode = '22023';
  end if;
  if p_anterior is not null and lower(btrim(p_anterior)) <> v_token then
    delete from public.suscripciones_push where usuario_id = v_uid and endpoint = 'apns:' || lower(btrim(p_anterior));
  end if;
  delete from public.suscripciones_push where endpoint = 'apns:' || v_token and usuario_id <> v_uid;
  insert into public.suscripciones_push as s (usuario_id, endpoint, p256dh, auth, dispositivo, vapid)
  values (v_uid, 'apns:' || v_token, null, null, coalesce(fbe_privado.linea(p_dispositivo, 60), 'iPhone · app'), null)
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id, dispositivo = coalesce(excluded.dispositivo, s.dispositivo), fallos = 0, ultimo_error = null
  returning s.id into v_id;
  delete from public.suscripciones_push where id in (
    select s.id from public.suscripciones_push s where s.usuario_id = v_uid
    order by coalesce(s.usada_en, s.creada_en) desc, s.creada_en desc offset 10);
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 2. «Borrar mi cuenta»: la solicitud, que cierra el coach
-- ---------------------------------------------------------------------
create table if not exists public.solicitudes_borrado (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid references public.perfiles(id) on delete set null,
  atleta_id   uuid references public.atletas(id) on delete set null,
  nombre      text,          -- para la lista del coach; se borra al cerrarla o anularla
  motivo      text,          -- si quiere decir por qué (opcional); también se borra
  estado      text not null default 'pendiente',
  creada_en   timestamptz not null default now(),
  cerrada_en  timestamptz
);
alter table public.solicitudes_borrado drop constraint if exists solicitudes_borrado_validas;
alter table public.solicitudes_borrado add constraint solicitudes_borrado_validas check (
  estado in ('pendiente', 'anulada', 'hecha')
  and (nombre is null or char_length(nombre) <= 120)
  and (motivo is null or (char_length(motivo) between 1 and 500 and public.texto_visible(motivo)))
  and ((estado = 'pendiente') = (cerrada_en is null))
);
create unique index if not exists solicitudes_borrado_una_pendiente on public.solicitudes_borrado (usuario_id) where estado = 'pendiente';
alter table public.solicitudes_borrado enable row level security;
-- (sin políticas: solo por las funciones de abajo)

-- El aviso al coach: un tipo más de notificación (como en la 100, más 'borrar_cuenta')
alter table public.notificaciones drop constraint if exists notificaciones_validas;
alter table public.notificaciones add constraint notificaciones_validas check (
  tipo in ('respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
           'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'prueba', 'descanso', 'comunidad',
           'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'borrar_cuenta')
  and char_length(titulo) between 1 and 80
  and (cuerpo is null or char_length(cuerpo) <= 160)
  and (url in ('#hoy', '#semana', '#checkin', '#progreso', '#perfil', '#atletas', '#revisar', '#cuenta', '#mensajes', '#equipo')
       or url ~ '^#hoy/[a-z_]{2,20}$'
       or url ~ '^#mensajes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or url ~ '^#videos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(@[0-9]{1,4}(\.[0-9])?)?$')
  and char_length(clave) between 1 and 100
  and estado in ('pendiente', 'enviando', 'enviada', 'caducada', 'fallida')
  and (canal is null or canal in ('push', 'email'))
  and intentos between 0 and 100
  and (error is null or char_length(error) <= 200)
) not valid;

-- Pedir que borren mi cuenta (el atleta; la del coach no). Si ya hay una pendiente, devuelve esa. Avisa al coach.
create or replace function public.solicitar_borrado_cuenta(p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_atleta uuid;
  v_nombre text;
  v_coach uuid;
begin
  if v_uid is null then raise exception 'Hace falta iniciar sesión' using errcode = '42501'; end if;
  if exists (select 1 from public.perfiles where id = v_uid and rol = 'coach') then
    raise exception 'La cuenta del coach no se borra desde aquí' using errcode = '42501';
  end if;
  select id into v_id from public.solicitudes_borrado where usuario_id = v_uid and estado = 'pendiente';
  if found then return v_id; end if;
  select a.id, coalesce(fbe_privado.linea(a.nombre, 120), fbe_privado.linea(p.nombre, 120))
    into v_atleta, v_nombre
  from public.perfiles p left join public.atletas a on a.perfil_id = p.id
  where p.id = v_uid limit 1;
  insert into public.solicitudes_borrado (usuario_id, atleta_id, nombre, motivo)
  values (v_uid, v_atleta, v_nombre, fbe_privado.linea(p_motivo, 500))
  returning id into v_id;
  for v_coach in select id from public.perfiles where rol = 'coach' loop
    perform fbe_privado.notificar(v_coach, 'borrar_cuenta', 'Quieren borrar su cuenta',
      coalesce(v_nombre, 'Un atleta') || ' ha pedido borrar su cuenta y sus datos. Ciérralo desde tu Cuenta.',
      '#cuenta', 'borrar:' || v_id, now(), now() + interval '7 days');
  end loop;
  return v_id;
end $$;

-- Anular la mía, mientras siga pendiente
create or replace function public.anular_borrado_cuenta() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then return false; end if;
  update public.solicitudes_borrado set estado = 'anulada', cerrada_en = now(), nombre = null, motivo = null
  where usuario_id = v_uid and estado = 'pendiente'
  returning id into v_id;
  if v_id is null then return false; end if;
  delete from public.notificaciones where clave = 'borrar:' || v_id and estado = 'pendiente';
  return true;
end $$;

-- La mía, si hay una pendiente ({ id, creada_en }), o null
create or replace function public.mi_solicitud_borrado() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'creada_en', s.creada_en)
  from public.solicitudes_borrado s where s.usuario_id = auth.uid() and s.estado = 'pendiente'
$$;

-- Las pendientes (solo el coach), de la más antigua a la más nueva
create or replace function public.solicitudes_borrado_pendientes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'nombre', s.nombre, 'atleta_id', s.atleta_id,
      'motivo', s.motivo, 'creada_en', s.creada_en) order by s.creada_en)
    from public.solicitudes_borrado s where s.estado = 'pendiente'), '[]'::jsonb);
end $$;

-- Cerrarla (solo el coach): borra la ficha si sigue (la app ya habrá borrado sus archivos con «Borrar atleta») y la cuenta
-- de acceso; la solicitud queda como hecha, sin nombre ni motivo. Devuelve 'ok', 'sin_cuenta_acceso' (si la base no deja
-- borrar la cuenta de acceso: hay que borrarla en Supabase → Authentication → Users) o 'no' (no estaba pendiente).
create or replace function public.cerrar_solicitud_borrado(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  s public.solicitudes_borrado;
  v_resultado text := 'ok';
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  select * into s from public.solicitudes_borrado where id = p_id for update;
  if not found or s.estado <> 'pendiente' then return 'no'; end if;
  if s.usuario_id is not null then
    if exists (select 1 from public.perfiles where id = s.usuario_id and rol = 'coach') then
      raise exception 'Una cuenta de coach no se borra así' using errcode = '42501';
    end if;
    delete from public.atletas where perfil_id = s.usuario_id;
    begin
      delete from auth.users where id = s.usuario_id;
    exception when insufficient_privilege then
      v_resultado := 'sin_cuenta_acceso';
    end;
  end if;
  if s.atleta_id is not null then delete from public.atletas where id = s.atleta_id; end if;
  update public.solicitudes_borrado set estado = 'hecha', cerrada_en = now(), nombre = null, motivo = null
  where id = p_id;
  delete from public.notificaciones where clave = 'borrar:' || p_id and estado = 'pendiente';
  return v_resultado;
end $$;

-- La app la llama para saber que la base ya tiene la 112
create or replace function public.borrado_112() returns boolean language sql immutable as $$ select true $$;

revoke all on public.solicitudes_borrado from public, anon, authenticated;
grant all on public.solicitudes_borrado to service_role;

-- ---------------------------------------------------------------------
-- 3. Permisos (como al final de 003 a 111)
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

insert into public.fbe_migraciones (numero) values (112)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
