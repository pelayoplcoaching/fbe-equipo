-- =====================================================================
-- FBE Equipo, migración 153: los mensajes con la app oficial (lo del servidor)
--
-- Por qué (Pelayo, 20/12/2026, 18:15: «Ponte con todo. Adelante»; 18:28: «Te doy visto bueno a todo»; propuesta en el doc del
-- proyecto «claude/propuesta-mensajes-app.md»):
--   * Desde el aviso de un mensaje del chat, sin abrir la app: responder, reaccionar y marcar como leído (y, en el iPhone de
--     quien lo encienda, ver el texto, la foto o la nota de voz en el propio aviso). Lo hace la función «animar-aviso» con un
--     vale firmado que lleva el aviso (o la llave de ese móvil, para compartir o escribir con Siri) y la clave de servicio:
--     mensaje_desde_aviso, solo para el servidor, con las mismas reglas que el chat (lo hace como esa persona).
--   * Los avisos llevan qué mensaje es («m») para abrir el chat en ese mensaje: avisos_mas() da su clave.
--   * Leer en un dispositivo quita el aviso de los demás: al marcar como leído, una fila en avisos_quitar que la función de los
--     avisos convierte en un aviso silencioso para los móviles de esa persona (y borra en ese momento).
--   * Mensaje importante (preparado y apagado en la app): el coach puede marcar un mensaje como importante y su aviso pasa el
--     modo Concentración del iPhone (urgente). Solo el coach.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 152 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 153 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 153 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 153;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 152) then  -- (2) la anterior
    raise exception 'Falta la migración 152 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Mensaje importante (solo el coach) y el aviso urgente
-- ---------------------------------------------------------------------
alter table public.comentarios add column if not exists importante boolean not null default false;
alter table public.notificaciones add column if not exists urgente boolean not null default false;

create or replace function fbe_privado.comentario_importante() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- solo lo pone el coach, en un mensaje suyo del chat
  if new.importante and (new.autor <> 'coach' or not exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'coach')) then
    new.importante := false;
  end if;
  return new;
end $$;
drop trigger if exists comentarios_importante on public.comentarios;
create trigger comentarios_importante before insert on public.comentarios
  for each row execute function fbe_privado.comentario_importante();

-- su aviso, urgente (el aviso lo crea el disparador de siempre, al_comentar; este va después)
create or replace function fbe_privado.comentario_importante_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.importante then
    update public.notificaciones n set urgente = true where n.clave = 'comentario:' || new.id and n.estado = 'pendiente';
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists comentarios_zzz_importante on public.comentarios;
create trigger comentarios_zzz_importante after insert on public.comentarios
  for each row when (new.importante) execute function fbe_privado.comentario_importante_aviso();

-- ---------------------------------------------------------------------
-- 2. De los avisos de la cola: la clave (qué mensaje es) y si es urgente
-- ---------------------------------------------------------------------
-- (aparte de notificaciones_por_enviar, que se queda como estaba: así las migraciones anteriores se pueden repetir
-- y, si esta aún no está puesta, la función de envío sigue igual, sin vale)
create or replace function public.avisos_mas(p_ids uuid[])
returns table (id uuid, clave text, urgente boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform fbe_privado.solo_servidor();
  return query
  select n.id, n.clave, n.urgente from public.notificaciones n
  where n.id = any((coalesce(p_ids, '{}'::uuid[]))[1:500]);
end $$;

-- ---------------------------------------------------------------------
-- 3. El chat desde el aviso (solo el servidor: la función «animar-aviso», con el vale ya comprobado)
-- ---------------------------------------------------------------------
-- p_perfil: quien recibió el aviso. p_atleta: la conversación (null: la del atleta que lo recibió). p_comentario: el mensaje
-- del aviso (null: el último de la otra parte). Lo hace como esa persona (los disparadores del chat ven su auth.uid()).
create or replace function public.mensaje_desde_aviso(p_perfil uuid, p_atleta uuid, p_comentario uuid, p_accion text,
  p_texto text default null, p_emoji text default null, p_cliente uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.atletas;
  c public.comentarios;
  ar public.archivos;
  v_autor text;
  v_otro text;
  v_id uuid;
  v_t text;
  v_n integer;
  v_medio text;
begin
  if p_accion is null or p_accion not in ('responder', 'reaccion', 'leido', 'contenido') then raise exception 'Acción no válida'; end if;
  if p_atleta is null then
    select * into a from public.atletas x where x.perfil_id = p_perfil order by (x.estado = 'activo') desc limit 1;
  else
    select * into a from public.atletas x where x.id = p_atleta;
  end if;
  if a.id is null then raise exception 'Esa conversación ya no está'; end if;
  if a.perfil_id = p_perfil then
    if a.estado <> 'activo' then raise exception 'Tu cuenta no está activa'; end if;
    v_autor := 'atleta';
  elsif exists (select 1 from public.perfiles p where p.id = p_perfil and p.rol = 'coach') then
    v_autor := 'coach';
  else
    raise exception 'Esa conversación no es tuya';
  end if;
  v_otro := case when v_autor = 'coach' then 'atleta' else 'coach' end;
  -- como esa persona
  perform set_config('request.jwt.claims', json_build_object('sub', p_perfil, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_perfil::text, true);
  if p_comentario is not null then
    select * into c from public.comentarios x where x.id = p_comentario and x.atleta_id = a.id;
  end if;
  if c.id is null and p_accion in ('reaccion', 'contenido') then
    select * into c from public.comentarios x
    where x.atleta_id = a.id and x.autor = v_otro and x.eliminado_en is null and (x.enviar_en is null or x.enviar_en <= now())
      and ((x.sesion_id is null and x.checkin_id is null and x.archivo_id is null) or x.adjunto)
    order by x.creado_en desc limit 1;
  end if;

  if p_accion = 'responder' then
    v_t := btrim(coalesce(p_texto, ''));
    if v_t = '' or length(v_t) > 4000 then raise exception 'El mensaje: de 1 a 4000 letras'; end if;
    if p_cliente is not null then
      select x.id into v_id from public.comentarios x where x.atleta_id = a.id and x.autor = v_autor and x.cliente_id = p_cliente;
      if v_id is not null then return jsonb_build_object('id', v_id, 'repetido', true); end if;
    end if;
    insert into public.comentarios (atleta_id, autor, texto, cliente_id) values (a.id, v_autor, v_t, p_cliente) returning id into v_id;
  end if;

  if p_accion in ('responder', 'leido') then
    -- al contestar o al marcarlo, lo de la otra parte en el chat queda leído (como al abrir el chat)
    update public.comentarios x set leido_en = now(), entregado_en = coalesce(x.entregado_en, now())
    where x.atleta_id = a.id and x.autor = v_otro and x.leido_en is null and x.eliminado_en is null
      and (x.enviar_en is null or x.enviar_en <= now())
      and ((x.sesion_id is null and x.checkin_id is null and x.archivo_id is null) or x.adjunto);
    get diagnostics v_n = row_count;
    if v_autor = 'coach' then
      update public.conversacion_estado e set no_leida = false where e.atleta_id = a.id and e.no_leida;
    end if;
    return case when p_accion = 'responder' then jsonb_build_object('id', v_id, 'leidos', v_n) else jsonb_build_object('leidos', v_n) end;
  end if;

  if c.id is null or c.autor <> v_otro or c.eliminado_en is not null or (c.enviar_en is not null and c.enviar_en > now()) then
    if p_accion = 'contenido' then return jsonb_build_object('nada', true); end if;
    raise exception 'Ese mensaje ya no está';
  end if;

  if p_accion = 'reaccion' then
    if p_emoji is null or char_length(p_emoji) not between 1 and 16 then raise exception 'Esa reacción no es un emoji'; end if;
    insert into public.comentario_reacciones (comentario_id, usuario_id, emoji) values (c.id, p_perfil, p_emoji)
      on conflict (comentario_id, usuario_id) do update set emoji = excluded.emoji, creado_en = now();
    return jsonb_build_object('id', c.id, 'emoji', p_emoji);
  end if;

  -- contenido: lo que dice (sin la marca «Foto», «Vídeo»…) y, si lleva una foto, un vídeo o una nota de voz, de dónde sale su imagen o su audio
  if c.archivo_id is not null then select * into ar from public.archivos x where x.id = c.archivo_id; end if;
  v_medio := case when ar.id is null then null
    when ar.tipo = 'audio' or coalesce(ar.mime, '') like 'audio/%' then 'audio'
    when ar.tipo = 'foto_progreso' or coalesce(ar.mime, '') like 'image/%' then 'foto'
    when ar.tipo = 'video_tecnica' or coalesce(ar.mime, '') like 'video/%' then 'video'
    else 'documento' end;
  return jsonb_build_object('id', c.id, 'autor', c.autor,
    'texto', case when ar.id is not null and c.texto in ('Foto', 'Vídeo', 'Documento', 'Nota de voz') then '' else left(c.texto, 600) end,
    'medio', v_medio, 'duracion', ar.duracion_seg,
    'ruta', case v_medio when 'foto' then ar.ruta when 'video' then ar.poster_ruta when 'audio' then ar.ruta end);
end $$;

-- ---------------------------------------------------------------------
-- 4. Leer en un dispositivo quita el aviso de los demás
-- ---------------------------------------------------------------------
create table if not exists public.avisos_quitar (
  id          bigserial primary key,
  usuario_id  uuid not null references public.perfiles(id) on delete cascade,
  url         text not null check (url ~ '^#mensajes(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$'),
  creado_en   timestamptz not null default now()
);
create index if not exists avisos_quitar_usuario_idx on public.avisos_quitar (usuario_id, url);
alter table public.avisos_quitar enable row level security;
-- (nadie la lee ni la escribe desde la app: solo el disparador y la función de los avisos)

create or replace function fbe_privado.al_leer_chat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := auth.uid();
  v_url text;
begin
  if v_yo is null then return null; end if;
  -- quien lee: el atleta (lo del coach) o el coach (lo de un atleta)
  v_url := case when new.autor = 'coach' then '#mensajes' else '#mensajes/' || new.atleta_id::text end;
  -- una por persona y conversación cada minuto (al abrir un chat se marcan muchos a la vez)
  if exists (select 1 from public.avisos_quitar q where q.usuario_id = v_yo and q.url = v_url and q.creado_en > now() - interval '1 minute') then return null; end if;
  -- solo si esa persona tiene un móvil con la app (iPhone o Android): en el navegador no hace falta
  if not exists (select 1 from public.suscripciones_push s where s.usuario_id = v_yo and (s.endpoint like 'apns:%' or s.endpoint like 'fcm:%')) then return null; end if;
  insert into public.avisos_quitar (usuario_id, url) values (v_yo, v_url);
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists comentarios_zzz_leido on public.comentarios;
create trigger comentarios_zzz_leido after update of leido_en on public.comentarios
  for each row when (old.leido_en is null and new.leido_en is not null) execute function fbe_privado.al_leer_chat();

-- La función de los avisos las recoge (y se borran): una por persona y conversación, con sus móviles de la app
create or replace function public.avisos_quitar_tomar(p_limite integer default 200)
returns table (usuario_id uuid, url text, suscripciones jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform fbe_privado.solo_servidor();
  delete from public.avisos_quitar q where q.creado_en < now() - interval '1 hour';
  return query
  with tomadas as (
    delete from public.avisos_quitar q
    where q.id in (select x.id from public.avisos_quitar x order by x.id limit greatest(1, least(coalesce(p_limite, 200), 500)))
    returning q.usuario_id, q.url
  )
  select d.usuario_id, d.url,
         coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint))
                   from public.suscripciones_push s where s.usuario_id = d.usuario_id and (s.endpoint like 'apns:%' or s.endpoint like 'fcm:%')), '[]'::jsonb)
  from (select distinct t.usuario_id, t.url from tomadas t) d;
end $$;

-- ---------------------------------------------------------------------
-- 5. Para que la app sepa que la base ya tiene la 153 (la política de privacidad que toca)
-- ---------------------------------------------------------------------
create or replace function public.mensajes_153() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre y los de la 153)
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

-- (152) la página del invitado se abre sin sesión: solo esta, que pide el enlace de una invitación aprobada y en vigor
grant execute on function public.comunidad_invitado_ver(text) to anon;
-- (153) el chat desde el aviso y los avisos que se quitan: solo el servidor (la función «animar-aviso» y la de los avisos)
revoke execute on function public.mensaje_desde_aviso(uuid, uuid, uuid, text, text, text, uuid), public.avisos_quitar_tomar(integer),
  public.avisos_mas(uuid[]) from public, anon, authenticated;
grant execute on function public.mensaje_desde_aviso(uuid, uuid, uuid, text, text, text, uuid), public.avisos_quitar_tomar(integer),
  public.avisos_mas(uuid[]) to service_role;
revoke all on table public.avisos_quitar from public, anon, authenticated;
revoke all on sequence public.avisos_quitar_id_seq from public, anon, authenticated;

insert into public.fbe_migraciones (numero) values (153)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
