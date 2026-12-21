-- =====================================================================
-- FBE Equipo, migración 157: notas de voz de hasta tres minutos y responder a un momento de una nota
--
-- Por qué (Pelayo, 21/12/2026, 21:01: «quiero que me los resuman en texto y aumentar el límite a tres minutos»; a las 21:15,
-- «Adelante con todos»; doc del proyecto «claude/propuesta-audios.md», A2 y A8):
--   * Una nota de voz del chat dura de 1 a 181 segundos (los tres minutos y un poco de margen por el redondeo) y pesa como
--     mucho 4,5 MB (antes, 121 segundos y 3 MB). voz_limite_seg() dice 180: así la app sabe que ya puede grabarlos.
--   * comentarios.responde_seg: al responder a una nota de voz, el segundo al que se responde («Responder en 1:23»). Solo
--     con una cita; no se cambia después; al eliminar el mensaje (o quitar su cita) se va con ella.
--   * El resumen en texto de las notas (A1) se hace en el propio iPhone y no toca la base.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 156 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 157 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 157 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 157;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 156) then  -- (2) la anterior
    raise exception 'Falta la migración 156 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Tres minutos (la de la 081, con 181 segundos y 4,5 MB)
-- ---------------------------------------------------------------------
alter table public.archivos drop constraint if exists archivos_audio_valido;
alter table public.archivos add constraint archivos_audio_valido
  check (tipo <> 'audio' or (coalesce(mime in ('audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'), false)
                              and coalesce(bytes between 1 and 4718592, false) and coalesce(duracion_seg between 1 and 181, false)
                              and ruta ~ '/audio-[A-Za-z0-9._-]+\.(webm|ogg|m4a|mp4|mp3|aac)$'
                              and nombre is null and poster_ruta is null and paginas is null));
update storage.buckets set file_size_limit = 4718592 where id = 'voz' and coalesce(file_size_limit, 0) < 4718592;
create or replace function public.voz_limite_seg() returns integer
language sql immutable set search_path = '' as $$ select 180 $$;
comment on function public.voz_limite_seg() is 'Los segundos que puede durar una nota de voz del chat (157: tres minutos). La app la pregunta para saber si ya puede grabarlos.';

-- ---------------------------------------------------------------------
-- 2. Responder a un momento de una nota de voz
-- ---------------------------------------------------------------------
alter table public.comentarios add column if not exists responde_seg smallint;
alter table public.comentarios drop constraint if exists comentarios_responde_seg_valido;
alter table public.comentarios add constraint comentarios_responde_seg_valido
  check (responde_seg is null or (responde_a is not null and responde_seg between 0 and 600)) not valid;
create or replace function fbe_privado.comentario_responde_seg() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- sin cita, sin segundo (también al eliminar el mensaje, que quita su cita)
  if new.responde_a is null then
    new.responde_seg := null;
    return new;
  end if;
  if tg_op = 'INSERT' then
    -- solo a una nota de voz
    if new.responde_seg is not null and not exists (
         select 1 from public.comentarios k join public.archivos a on a.id = k.archivo_id
         where k.id = new.responde_a and a.tipo = 'audio') then
      new.responde_seg := null;
    end if;
    return new;
  end if;
  if new.responde_seg is distinct from old.responde_seg and new.eliminado_en is null then
    raise exception 'El momento de una respuesta no se cambia' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists comentarios_responde_seg on public.comentarios;
create trigger comentarios_responde_seg before insert or update on public.comentarios
  for each row execute function fbe_privado.comentario_responde_seg();

-- ---------------------------------------------------------------------
-- 3. Para que la app sepa que la base ya tiene la 157
-- ---------------------------------------------------------------------
create or replace function public.voz_157() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre)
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

-- (157) el disparador del momento de una respuesta: nadie lo llama
revoke all on function fbe_privado.comentario_responde_seg() from public, anon, authenticated;

insert into public.fbe_migraciones (numero) values (157)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
