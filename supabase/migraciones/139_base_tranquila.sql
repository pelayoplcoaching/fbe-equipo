-- =====================================================================
-- FBE Equipo, migración 139: que la base trabaje menos por detrás (las tareas de cada minuto y el resumen de los chats
-- del coach)
--
-- Por qué (Pelayo, 18/12/2026, 12:01: «tareas tediosas… que le vengan bien a la aplicación para que esté sana, funcione
-- bien a nivel de rendimiento y optimización de todo y no tenga errores»; visto bueno a «Avisos cada minuto» y
-- «Consultas lentas»). En los registros de la base de un día entero:
--   * El programador de Supabase guarda una línea por cada vez que hace una tarea, y la del fin del descanso va cada 5
--     segundos: unas 17.000 líneas al día que nunca se borran (cron.job_run_details). Se borran las de hace más de 7 días
--     y se programa que se haga solo cada noche (tarea «fbe-limpiar-cron», a las 4:17; solo si la base tiene pg_cron).
--   * notificaciones_por_enviar (cada minuto) empezaba borrando las notificaciones de hace más de 30 días: recorría la
--     tabla entera 1.440 veces al día para no encontrar casi nunca nada. Ahora, una vez por hora. Lo demás, igual.
--   * conversaciones_resumen (la lista de chats del coach, 0,3 s de media) sacaba los atletas recorriendo TODOS los
--     mensajes; ahora sale de los atletas que tienen alguno (mismo resultado), y los mensajes sin leer de cada uno, de un
--     índice pequeño (solo los que están sin leer) que también usan el número de no leídos del coach y del atleta.
-- Lo que se ve en la app no cambia. (Los recordatorios de cada minuto se miran cada 5 minutos desde la función
-- enviar-notificaciones, que se vuelve a desplegar: eso no está aquí.)
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 138 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 139 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 139 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 139;» y, después de ella, todas las siguientes.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 138) then  -- (2) la anterior
    raise exception 'Falta la migración 138 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo que apunta el programador de Supabase: solo la última semana
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      execute $q$delete from cron.job_run_details where end_time < now() - interval '7 days'$q$;
      execute $q$select cron.schedule('fbe-limpiar-cron', '17 4 * * *', $t$delete from cron.job_run_details where end_time < now() - interval '7 days'$t$)$q$;
      raise notice 'FBE: el registro del programador, solo la última semana (tarea fbe-limpiar-cron, cada noche a las 4:17).';
    exception when others then
      raise warning 'FBE: no se ha podido limpiar ni programar la limpieza del registro del programador (%).', sqlerrm;
    end;
  else
    raise notice 'FBE: sin pg_cron, no hay registro del programador que limpiar.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. La cola de notificaciones: la limpieza de las viejas, una vez por hora
-- ---------------------------------------------------------------------
create or replace function public.notificaciones_por_enviar(p_limite integer default 100, p_email boolean default false)
returns table (id uuid, usuario_id uuid, tipo text, titulo text, cuerpo text, url text, caduca_en timestamptz,
               intentos smallint, email text, suscripciones jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform fbe_privado.solo_servidor();
  -- (139) la limpieza de las de hace más de 30 días, una vez por hora (el minuto 7) y no en cada pasada: recorría la
  -- tabla entera cada minuto para no encontrar casi nunca nada
  if extract(minute from now())::integer = 7 then
    delete from public.notificaciones n
    where n.creado_en < now() - interval '30 days' and n.estado in ('enviada', 'caducada', 'fallida');
  end if;
  update public.notificaciones n set estado = 'caducada'
  where n.caduca_en < now()
    and (n.estado = 'pendiente' or (n.estado = 'enviando' and n.tomada_en < now() - interval '10 minutes'));
  return query
  with candidatas as (
    select n.id from public.notificaciones n
    left join public.preferencias_notificaciones p on p.usuario_id = n.usuario_id
    where ((n.estado = 'pendiente' and n.enviar_desde <= now())
           or (n.estado = 'enviando' and n.tomada_en < now() - interval '10 minutes'))
      and n.intentos < 5
      and (exists (select 1 from public.suscripciones_push s where s.usuario_id = n.usuario_id)
           or (p_email and coalesce(p.email, false)
               and not exists (select 1 from public.notificaciones x
                               where x.usuario_id = n.usuario_id and x.canal = 'email' and x.enviada_en > now() - interval '1 hour')))
    order by n.enviar_desde
    limit greatest(1, least(coalesce(p_limite, 100), 500))
    for update of n skip locked
  ), tomadas as (
    update public.notificaciones n set estado = 'enviando', tomada_en = now(), intentos = n.intentos + 1
    from candidatas c where n.id = c.id
    returning n.id, n.usuario_id, n.tipo, n.titulo, n.cuerpo, n.url, n.caduca_en, n.intentos
  )
  select t.id, t.usuario_id, t.tipo, t.titulo, t.cuerpo, t.url, t.caduca_en, t.intentos,
         case when p_email and coalesce(p.email, false) and u.email_confirmed_at is not null then u.email::text end,
         coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                                                       'vapid', s.vapid, 'fallos', s.fallos, 'vivo', s.vivo_token)
                                    order by s.creada_en)
                   from public.suscripciones_push s where s.usuario_id = t.usuario_id), '[]'::jsonb)
  from tomadas t
  left join public.preferencias_notificaciones p on p.usuario_id = t.usuario_id
  left join auth.users u on u.id = t.usuario_id;
end $$;


-- ---------------------------------------------------------------------
-- 3. La lista de chats del coach, sin recorrer todos los mensajes
-- ---------------------------------------------------------------------
-- (los sin leer de cada atleta y de quién: el número de no leídos del coach, el del atleta y la lista de chats)
create index if not exists comentarios_sin_leer_idx on public.comentarios (atleta_id, autor) where leido_en is null;

create or replace function public.conversaciones_resumen()
returns table (atleta_id uuid, sin_leer integer, programados integer, ultimo jsonb)
language sql stable security invoker set search_path = '' as $$
  select a.id,
    (select count(*)::integer from public.comentarios x
      where x.atleta_id = a.id and x.autor = 'atleta' and x.leido_en is null and x.eliminado_en is null
        and not (x.enviar_en is not null and x.enviar_en > now())),
    (select count(*)::integer from public.comentarios x
      where x.atleta_id = a.id and x.enviar_en is not null and x.enviar_en > now()),
    (select to_jsonb(u) from (
       select x.id, x.atleta_id, x.autor, left(x.texto, 300) as texto, x.creado_en, x.leido_en, x.sesion_id, x.checkin_id,
              x.archivo_id, x.enviar_en, x.adjunto, x.eliminado_en, x.editado_en, x.entregado_en
       from public.comentarios x
       where x.atleta_id = a.id and not (x.enviar_en is not null and x.enviar_en > now())
       order by x.creado_en desc, x.id desc
       limit 1) u)
  from public.atletas a
  where exists (select 1 from public.comentarios c where c.atleta_id = a.id);
$$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 138)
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


insert into public.fbe_migraciones (numero) values (139)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
