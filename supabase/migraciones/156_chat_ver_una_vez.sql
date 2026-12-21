-- =====================================================================
-- FBE Equipo, migración 156: fotos y vídeos de «ver una vez»
--
-- Por qué (Pelayo, 21/12/2026: «Adelante con todo» a las 16:30 y «te doy el visto bueno a los textos» a las 17:43; doc del
-- proyecto «claude/propuesta-whatsapp-pegatinas.md», W14):
--   * Una foto o un vídeo del chat se puede mandar para ver una vez. Quien lo recibe lo abre una sola vez; no se guarda ni
--     se reenvía desde la app, y se borra al verlo (o, si nadie lo abre, a los 14 días).
--   * El mensaje se queda como «Foto» o «Vídeo» (lo que ven las versiones viejas) con la marca una_vez; su archivo pasa a
--     ser del tipo «una_vez», que nadie lee con la API (ni el coach): solo chat_una_vez_abrir(), una vez, a quien lo recibe.
--   * Al cerrarlo (chat_una_vez_cerrar) se borra su fila y su ruta va a la cola de Storage; quien lo recibe también lo
--     borra de Storage al momento (el atleta puede, solo este). Lo que se queda sin cerrar (o sin abrir en 14 días) lo
--     borra chat_una_vez_caducar(), que llama la app del coach al abrirse, con la cola de Storage.
--   * El aviso del iPhone con «Ver el mensaje en el aviso» no lleva su imagen (mensaje_desde_aviso).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 155 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 156 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 156 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 156;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 155) then  -- (2) la anterior
    raise exception 'Falta la migración 155 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las columnas y el tipo de archivo
-- ---------------------------------------------------------------------
alter table public.comentarios add column if not exists una_vez boolean not null default false;
alter table public.comentarios add column if not exists una_vez_abierta_en timestamptz;
alter table public.archivos drop constraint if exists archivos_tipo_check;
alter table public.archivos add constraint archivos_tipo_check
  check (tipo in ('video_tecnica', 'foto_progreso', 'adjunto', 'documento', 'audio', 'una_vez')) not valid;
create index if not exists comentarios_una_vez_idx on public.comentarios (creado_en) where una_vez and archivo_id is not null;

-- Un archivo de ver una vez no lo lee nadie con la API, ni el coach (así no sale en ninguna lista, galería ni copia):
-- solo chat_una_vez_abrir(), una vez, a quien lo recibe
drop policy if exists una_vez_oculto on public.archivos;
create policy una_vez_oculto on public.archivos as restrictive for select to authenticated using (tipo <> 'una_vez');

-- ---------------------------------------------------------------------
-- 2. El mensaje: una foto o un vídeo del chat recién subido, que pasa a ser de ver una vez
-- ---------------------------------------------------------------------
-- (Corre después de comentario_preparar, que ya ha comprobado que el archivo es del chat y de quien escribe.) La marca no
-- se pone ni se quita después; «abierta» solo la pone chat_una_vez_abrir() (con fbe.una_vez); no se edita.
create or replace function fbe_privado.comentario_una_vez() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a public.archivos;
  v_func boolean := coalesce(current_setting('fbe.una_vez', true), '') = 'si';
begin
  if tg_op = 'INSERT' then
    if new.archivo_id is not null and exists (select 1 from public.archivos x where x.id = new.archivo_id and x.tipo = 'una_vez') then
      raise exception 'Una foto o un vídeo de ver una vez no se vuelve a mandar' using errcode = '42501';
    end if;
    new.una_vez_abierta_en := null;
    if not coalesce(new.una_vez, false) then
      new.una_vez := false;
      return new;
    end if;
    if new.archivo_id is null or not new.adjunto or new.sesion_id is not null or new.checkin_id is not null or new.enviar_en is not null
       or new.dibujo is not null or new.pegatina is not null then
      raise exception 'Solo una foto o un vídeo del chat se manda para ver una vez' using errcode = '22023';
    end if;
    select * into a from public.archivos x where x.id = new.archivo_id;
    if a.id is null or a.tipo <> 'adjunto' or a.atleta_id <> new.atleta_id or a.derivado_de is not null
       or not (coalesce(a.mime, '') like 'image/%' or coalesce(a.mime, '') like 'video/%')
       or exists (select 1 from public.comentarios k where k.archivo_id = a.id) then
      raise exception 'Solo una foto o un vídeo del chat se manda para ver una vez' using errcode = '22023';
    end if;
    new.texto := case when a.mime like 'video/%' then 'Vídeo' else 'Foto' end;
    update public.archivos x set tipo = 'una_vez' where x.id = a.id;
    return new;
  end if;
  if new.una_vez is distinct from old.una_vez then
    raise exception 'Un mensaje no pasa a ser (ni deja de ser) de ver una vez' using errcode = '42501';
  end if;
  if new.una_vez_abierta_en is distinct from old.una_vez_abierta_en and not v_func then
    raise exception 'Una foto de ver una vez se abre desde el chat' using errcode = '42501';
  end if;
  if old.una_vez and new.texto is distinct from old.texto and new.eliminado_en is null then
    raise exception 'Una foto o un vídeo de ver una vez no se edita' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists comentarios_una_vez on public.comentarios;
create trigger comentarios_una_vez before insert or update on public.comentarios
  for each row execute function fbe_privado.comentario_una_vez();

-- ---------------------------------------------------------------------
-- 3. Abrir, cerrar y caducar
-- ---------------------------------------------------------------------
-- Quien lo recibe (el atleta, de su coach; el coach, de un atleta) lo abre una vez: de dónde sale la imagen o el vídeo.
-- Si la descarga falla, la app no la cierra y se puede reintentar en 10 minutos; al cerrarla, ya no
create or replace function public.chat_una_vez_abrir(p_comentario uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.comentarios;
  ar public.archivos;
  v_coach boolean := public.es_coach();
  v_atleta uuid := public.mi_atleta_id();
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  select * into c from public.comentarios k where k.id = p_comentario for update;
  if c.id is null or not c.una_vez or c.eliminado_en is not null
     or not ((v_coach and c.autor = 'atleta') or (not v_coach and v_atleta is not null and c.atleta_id = v_atleta and c.autor = 'coach')) then
    raise exception 'Esa foto no es para ti' using errcode = '42501';
  end if;
  -- (si se abrió pero no llegó a descargarse, se puede volver a intentar en los 10 minutos siguientes, hasta cerrarla)
  if c.una_vez_abierta_en is not null and (c.archivo_id is null or c.una_vez_abierta_en < now() - interval '10 minutes') then
    raise exception 'Ya la has abierto: era para ver una vez' using errcode = '42501';
  end if;
  if c.archivo_id is null then
    raise exception 'Ya no está: se borra a los 14 días si nadie la abre' using errcode = '42501';
  end if;
  select * into ar from public.archivos x where x.id = c.archivo_id and x.tipo = 'una_vez';
  if ar.id is null then
    raise exception 'Ya no está' using errcode = '42501';
  end if;
  perform set_config('fbe.una_vez', 'si', true);
  update public.comentarios k set una_vez_abierta_en = coalesce(k.una_vez_abierta_en, now()) where k.id = c.id;
  perform set_config('fbe.una_vez', '', true);
  return jsonb_build_object('ruta', ar.ruta, 'poster', ar.poster_ruta, 'mime', ar.mime);
end $$;

-- Al cerrarlo: fuera su fila (su ruta va a la cola de Storage); el mensaje se queda como «Abierta»
create or replace function public.chat_una_vez_cerrar(p_comentario uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  c public.comentarios;
  v_coach boolean := public.es_coach();
  v_atleta uuid := public.mi_atleta_id();
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  select * into c from public.comentarios k where k.id = p_comentario for update;
  if c.id is null or not c.una_vez
     or not ((v_coach and c.autor = 'atleta') or (not v_coach and v_atleta is not null and c.atleta_id = v_atleta and c.autor = 'coach')) then
    raise exception 'Esa foto no es para ti' using errcode = '42501';
  end if;
  if c.una_vez_abierta_en is null or c.archivo_id is null then
    return false;
  end if;
  update public.comentarios k set archivo_id = null where k.id = c.id;
  delete from public.archivos a where a.id = c.archivo_id and a.tipo = 'una_vez';
  return true;
end $$;

-- La app del coach, al abrirse (antes de vaciar la cola de Storage): lo abierto hace más de una hora y no cerrado, lo que
-- nadie ha abierto en 14 días y lo eliminado. Devuelve cuántos ha borrado
create or replace function public.chat_una_vez_caducar() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n integer := 0;
begin
  if not public.es_coach() then
    raise exception 'Solo el coach' using errcode = '42501';
  end if;
  for r in select k.id, k.archivo_id from public.comentarios k
           where k.una_vez and k.archivo_id is not null
             and (k.eliminado_en is not null
                  or (k.una_vez_abierta_en is not null and k.una_vez_abierta_en < now() - interval '1 hour')
                  or (k.una_vez_abierta_en is null and k.creado_en < now() - interval '14 days'))
           order by k.creado_en limit 500 loop
    update public.comentarios k set archivo_id = null where k.id = r.id;
    delete from public.archivos a where a.id = r.archivo_id and a.tipo = 'una_vez';
    n := n + 1;
  end loop;
  return n;
end $$;

-- (La de la 034, más esto.) El atleta borra de Storage la foto o el vídeo de ver una vez que le ha mandado su coach, una vez abierto (como el
-- coach, que borra todo): así se va al verlo, sin esperar a la cola
create or replace function public.archivo_borrable(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.mi_atleta_id() is not null
    and exists (select 1 from public.archivos a where (a.ruta = p_ruta or a.poster_ruta = p_ruta) and a.atleta_id = public.mi_atleta_id()
                and (a.tipo not in ('adjunto', 'documento', 'audio', 'una_vez')
                     or (a.tipo = 'una_vez' and exists (select 1 from public.comentarios c
                         where c.archivo_id = a.id and c.una_vez and c.autor = 'coach' and c.una_vez_abierta_en is not null))))
$$;

-- Eliminar para todos (la de la 038, con lo de ver una vez: su archivo se borra igual que el de una foto)
create or replace function public.comentario_eliminar(p_comentario uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.comentarios;
  v_coach boolean := public.es_coach();
  v_atleta uuid := public.mi_atleta_id();
  v_rutas text[] := '{}';
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  select * into c from public.comentarios k where k.id = p_comentario for update;
  if c.id is null or not (v_coach or (v_atleta is not null and c.atleta_id = v_atleta and (c.enviar_en is null or c.enviar_en <= now()))) then
    raise exception 'Ese mensaje ya no está' using errcode = '42501';
  end if;
  if c.autor <> (case when v_coach then 'coach' else 'atleta' end) then
    raise exception 'Solo puedes eliminar tus mensajes' using errcode = '42501';
  end if;
  if c.eliminado_en is not null then
    return jsonb_build_object('estado', 'eliminado', 'rutas', '[]'::jsonb);
  end if;
  if not v_coach and public.esta_de_baja() then
    raise exception 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada' using errcode = '42501';
  end if;
  if c.enviar_en is not null and c.enviar_en > now() then
    delete from public.comentarios k where k.id = c.id;
    return jsonb_build_object('estado', 'cancelado', 'rutas', '[]'::jsonb);
  end if;
  if c.creado_en < now() - interval '48 hours' then
    raise exception 'Un mensaje se elimina para todos en las 48 horas siguientes a enviarlo' using errcode = '42501';
  end if;
  perform fbe_privado.chat_gastar_cupo('eliminar');
  if c.adjunto and c.archivo_id is not null then
    select array_remove(array[a.ruta, a.poster_ruta], null) into v_rutas from public.archivos a where a.id = c.archivo_id and a.tipo in ('adjunto', 'documento', 'audio', 'una_vez');
  end if;
  -- (038) el vídeo de una respuesta: sus rutas, para el coach (el atleta no borra de Storage: lo hace la cola)
  if v_coach and c.video_respuesta_id is not null then
    select coalesce(v_rutas, '{}') || array_remove(array[a.ruta, a.poster_ruta], null) into v_rutas from public.archivos a where a.id = c.video_respuesta_id and a.tipo = 'adjunto';
  end if;
  perform fbe_privado.comentario_vaciar(c.id);
  if c.adjunto and c.archivo_id is not null then
    update public.comentarios k set archivo_id = null where k.archivo_id = c.archivo_id and k.id <> c.id;
    delete from public.archivos a where a.id = c.archivo_id and a.tipo in ('adjunto', 'documento', 'audio', 'una_vez');
  end if;
  return jsonb_build_object('estado', 'eliminado', 'rutas', to_jsonb(coalesce(v_rutas, '{}')));
end $$;

-- El aviso del iPhone (la de la 153): de una foto o un vídeo de ver una vez, ni la imagen ni de dónde sale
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
  -- (156) de una foto o un vídeo de ver una vez, nada: ni su imagen ni de dónde sale
  if c.archivo_id is not null and not c.una_vez then select * into ar from public.archivos x where x.id = c.archivo_id; end if;
  v_medio := case when ar.id is null then null
    when ar.tipo = 'audio' or coalesce(ar.mime, '') like 'audio/%' then 'audio'
    when ar.tipo = 'foto_progreso' or coalesce(ar.mime, '') like 'image/%' then 'foto'
    when ar.tipo = 'video_tecnica' or coalesce(ar.mime, '') like 'video/%' then 'video'
    else 'documento' end;
  return jsonb_build_object('id', c.id, 'autor', c.autor,
    'texto', case when c.una_vez then case when c.texto = 'Vídeo' then 'Vídeo de ver una vez' else 'Foto de ver una vez' end when ar.id is not null and c.texto in ('Foto', 'Vídeo', 'Documento', 'Nota de voz') then '' else left(c.texto, 600) end,
    'medio', v_medio, 'duracion', ar.duracion_seg,
    'ruta', case v_medio when 'foto' then ar.ruta when 'video' then ar.poster_ruta when 'audio' then ar.ruta end);
end $$;

-- ---------------------------------------------------------------------
-- 4. Para que la app sepa que la base ya tiene la 156
-- ---------------------------------------------------------------------
create or replace function public.chat_156() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre; las de la 156 que se llaman desde la app van con los demás, para quien ha iniciado sesión)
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

-- (156) el disparador de ver una vez: nadie lo llama
revoke all on function fbe_privado.comentario_una_vez() from public, anon, authenticated;

insert into public.fbe_migraciones (numero) values (156)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
