-- =====================================================================
-- FBE Equipo, migración 154: las pegatinas del chat
--
-- Por qué (Pelayo, 21/12/2026, 16:30: «Adelante con todo»; propuesta en el doc del proyecto
-- «claude/propuesta-whatsapp-pegatinas.md», W1-W3):
--   * Un mensaje del chat puede ser una pegatina, como en WhatsApp. La base guarda solo su clave (comentarios.pegatina):
--     p001 a p200, las del lobo FBE (las imágenes van dentro de la app); c-…, las seis clásicas de la Comunidad; t1 a t4,
--     una pegatina de texto con uno de cuatro estilos. El texto del mensaje lleva lo que pone la pegatina: una versión de la
--     app que no las conoce la enseña como un mensaje de texto, y el buscador del chat la encuentra.
--   * Va suelta en el chat (sin foto, vídeo ni documento; no en el hilo de una sesión, un check-in o un vídeo; no se
--     programa), no se edita ni se cambia por otra, y al eliminarla para todos se va con el resto del mensaje.
--   * No guarda nada nuevo de nadie: no cambia la política de privacidad.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 153 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 154 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 154 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 154;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 153) then  -- (2) la anterior
    raise exception 'Falta la migración 153 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La pegatina de un mensaje
-- ---------------------------------------------------------------------
alter table public.comentarios add column if not exists pegatina text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'comentarios_pegatina_valida') then
    alter table public.comentarios add constraint comentarios_pegatina_valida
      check (pegatina is null or pegatina ~ '^(p[0-9]{3}|c-[a-z_]{2,24}|t[1-4])$');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Sus reglas: suelta en el chat, una pegatina de texto corta, no se edita ni se cambia, y se va al eliminarla
-- ---------------------------------------------------------------------
create or replace function fbe_privado.comentario_pegatina() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if tg_op = 'INSERT' then
    if new.pegatina is not null then
      if new.archivo_id is not null or new.sesion_id is not null or new.checkin_id is not null or new.dibujo is not null
         or new.enviar_en is not null then
        raise exception 'Una pegatina va suelta en el chat' using errcode = '22023';
      end if;
      if new.pegatina like 't%' then
        t := btrim(coalesce(new.texto, ''));
        if char_length(t) < 1 or char_length(t) > 40 or array_length(regexp_split_to_array(t, E'\n'), 1) > 3 then
          raise exception 'Una pegatina de texto lleva entre 1 y 40 letras, en 3 líneas como mucho' using errcode = '22023';
        end if;
      end if;
    end if;
    return new;
  end if;
  -- eliminarla para todos: se va con el resto del mensaje
  if new.eliminado_en is not null and old.eliminado_en is null then
    new.pegatina := null;
    return new;
  end if;
  if new.pegatina is distinct from old.pegatina then
    raise exception 'Una pegatina no se cambia por otra' using errcode = '42501';
  end if;
  if old.pegatina is not null and new.texto is distinct from old.texto then
    raise exception 'Una pegatina no se edita' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists comentarios_pegatina on public.comentarios;
create trigger comentarios_pegatina before insert or update on public.comentarios
  for each row execute function fbe_privado.comentario_pegatina();

-- ---------------------------------------------------------------------
-- 3. Para que la app sepa que la base ya tiene la 154 (y enseñe las pegatinas)
-- ---------------------------------------------------------------------
create or replace function public.pegatinas_154() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre; la 154 no añade nada que llamar desde fuera)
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

insert into public.fbe_migraciones (numero) values (154)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
