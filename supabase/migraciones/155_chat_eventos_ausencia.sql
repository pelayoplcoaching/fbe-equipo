-- =====================================================================
-- FBE Equipo, migración 155: el chat más como WhatsApp, tanda 2
--
-- Por qué (Pelayo, 21/12/2026, 16:30: «Adelante con todo»; propuesta en el doc del proyecto
-- «claude/propuesta-whatsapp-pegatinas.md», W8-W10):
--   * Eventos en el chat (W9): el coach manda «Videollamada de revisión, martes 19:00» (con un enlace, si quiere) y el atleta
--     contesta «Voy» o «No puedo». El mensaje lleva el título y el día (una versión vieja lo ve como texto). No se edita ni
--     se reenvía; si se elimina para todos, el evento se va con él.
--   * Aviso de ausencia del coach (W8, de WhatsApp Business): «fuera hasta el 7 de enero» y una nota corta. A los atletas
--     les sale como una franja encima de su chat (no es un mensaje automático) y se quita sola pasado ese día.
--   * Etiquetas de las conversaciones (W10, de WhatsApp Business): «Revisar», «Nuevo», «Seguimiento», «Pago pendiente» y
--     «En pausa». Solo el coach (van en conversacion_estado, que solo ve él).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 154 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 155 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 155 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 155;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 154) then  -- (2) la anterior
    raise exception 'Falta la migración 154 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Eventos en el chat (W9)
-- ---------------------------------------------------------------------
create table if not exists public.chat_eventos (
  id             uuid primary key default gen_random_uuid(),
  comentario_id  uuid not null unique references public.comentarios(id) on delete cascade,
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  titulo         text not null,
  empieza_en     timestamptz not null,
  minutos        smallint not null default 30,
  enlace         text,
  respuesta      text,
  respondido_en  timestamptz,
  creado_en      timestamptz not null default now()
);
create index if not exists chat_eventos_atleta_idx on public.chat_eventos (atleta_id);
alter table public.chat_eventos drop constraint if exists chat_eventos_validos;
alter table public.chat_eventos add constraint chat_eventos_validos
  check (char_length(titulo) between 1 and 80 and public.texto_visible(titulo) and minutos between 5 and 240
         and (enlace is null or (char_length(enlace) <= 300 and enlace ~ '^https://[^[:space:]]+$'))
         and (respuesta is null or respuesta in ('voy', 'no')));

-- El coach manda un evento al chat de un atleta (sin repetir con el mismo p_cliente). Devuelve el id del mensaje.
create or replace function public.chat_evento(p_atleta uuid, p_titulo text, p_empieza timestamptz, p_minutos integer default 30,
                                              p_enlace text default null, p_cliente uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_titulo text := btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g'));
  v_enlace text := nullif(btrim(coalesce(p_enlace, '')), '');
  v_id uuid;
begin
  if auth.uid() is null or not public.es_coach() then
    raise exception 'Solo el coach manda eventos' using errcode = '42501';
  end if;
  if not exists (select 1 from public.atletas x where x.id = p_atleta and x.estado <> 'baja') then
    raise exception 'Ese atleta no está (o está de baja)' using errcode = '42501';
  end if;
  if char_length(v_titulo) not between 1 and 80 or not public.texto_visible(v_titulo) then
    raise exception 'Escribe qué es (hasta 80 letras)' using errcode = '22023';
  end if;
  if p_empieza is null or p_empieza < now() - interval '1 hour' or p_empieza > now() + interval '365 days' then
    raise exception 'Elige un día y una hora de aquí a un año' using errcode = '22023';
  end if;
  if coalesce(p_minutos, 0) not between 5 and 240 then
    raise exception 'Un evento dura entre 5 minutos y 4 horas' using errcode = '22023';
  end if;
  if v_enlace is not null and (char_length(v_enlace) > 300 or v_enlace !~ '^https://[^[:space:]]+$') then
    raise exception 'El enlace tiene que empezar por https://' using errcode = '22023';
  end if;
  perform fbe_privado.chat_cupo_coach('encuesta', 1);
  insert into public.comentarios (atleta_id, autor, texto, cliente_id)
  values (p_atleta, 'coach', '📅 ' || v_titulo || ' · ' || to_char(p_empieza at time zone 'Europe/Madrid', 'DD/MM HH24:MI'), p_cliente)
  on conflict on constraint comentarios_cliente_unico do nothing
  returning id into v_id;
  if v_id is null then
    select k.id into v_id from public.comentarios k where k.atleta_id = p_atleta and k.autor = 'coach' and k.cliente_id = p_cliente;
    return v_id;
  end if;
  insert into public.chat_eventos (comentario_id, atleta_id, titulo, empieza_en, minutos, enlace)
  values (v_id, p_atleta, v_titulo, p_empieza, p_minutos, v_enlace);
  return v_id;
end $$;

-- El atleta de esa conversación contesta «voy» o «no» (o lo quita con null). Gasta cupo de votos. Devuelve la respuesta.
create or replace function public.chat_evento_responder(p_evento uuid, p_respuesta text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  e public.chat_eventos;
  c public.comentarios;
  v_atleta uuid := public.mi_atleta_id();
begin
  if auth.uid() is null or v_atleta is null or public.es_coach() then
    raise exception 'Solo el atleta de la conversación contesta' using errcode = '42501';
  end if;
  select * into e from public.chat_eventos x where x.id = p_evento;
  if e.id is not null then select * into c from public.comentarios k where k.id = e.comentario_id; end if;
  if e.id is null or e.atleta_id <> v_atleta or c.id is null or c.eliminado_en is not null then
    raise exception 'Ese evento no está' using errcode = '42501';
  end if;
  if public.esta_de_baja() then
    raise exception 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada' using errcode = '42501';
  end if;
  if p_respuesta is not null and p_respuesta not in ('voy', 'no') then
    raise exception 'Contesta «voy» o «no»' using errcode = '22023';
  end if;
  perform fbe_privado.chat_gastar_cupo('voto');
  update public.chat_eventos x set respuesta = p_respuesta, respondido_en = case when p_respuesta is null then null else now() end
  where x.id = e.id;
  return p_respuesta;
end $$;

-- Un mensaje con evento no se edita; si se elimina para todos, el evento se va con él
create or replace function fbe_privado.comentario_evento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.eliminado_en is not null and old.eliminado_en is null then
    delete from public.chat_eventos e where e.comentario_id = new.id;
    return new;
  end if;
  if new.texto is distinct from old.texto and exists (select 1 from public.chat_eventos e where e.comentario_id = old.id) then
    raise exception 'Un evento no se edita: elimínalo y manda otro' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists comentarios_evento on public.comentarios;
create trigger comentarios_evento before update on public.comentarios
  for each row execute function fbe_privado.comentario_evento();

alter table public.chat_eventos enable row level security;
-- El coach, todos; el atleta, los de su conversación. Se crean con chat_evento() y se contestan con chat_evento_responder()
drop policy if exists coach_ver on public.chat_eventos;
create policy coach_ver on public.chat_eventos for select to authenticated using (public.es_coach());
drop policy if exists atleta_ver on public.chat_eventos;
create policy atleta_ver on public.chat_eventos for select to authenticated
  using (public.mi_atleta_id() is not null and atleta_id = public.mi_atleta_id());
revoke all on public.chat_eventos from public, anon, authenticated;
grant select on public.chat_eventos to authenticated;

-- ---------------------------------------------------------------------
-- 2. El aviso de ausencia del coach (W8): una fila como mucho
-- ---------------------------------------------------------------------
create table if not exists public.coach_ausencia (
  id              smallint primary key default 1,
  hasta           date not null,
  texto           text not null default '',
  actualizada_en  timestamptz not null default now()
);
alter table public.coach_ausencia drop constraint if exists coach_ausencia_valida;
alter table public.coach_ausencia add constraint coach_ausencia_valida check (id = 1 and char_length(texto) <= 200);

create or replace function fbe_privado.coach_ausencia_preparar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  new.id := 1;
  new.texto := btrim(regexp_replace(coalesce(new.texto, ''), '\s+', ' ', 'g'));
  if new.hasta < v_hoy or new.hasta > v_hoy + 180 then
    raise exception 'Elige un día de aquí a seis meses' using errcode = '22023';
  end if;
  new.actualizada_en := now();
  return new;
end $$;
drop trigger if exists coach_ausencia_preparar on public.coach_ausencia;
create trigger coach_ausencia_preparar before insert or update on public.coach_ausencia
  for each row execute function fbe_privado.coach_ausencia_preparar();

alter table public.coach_ausencia enable row level security;
-- La pone y la quita el coach; la ven todos los que tienen sesión (sus atletas, en su chat)
drop policy if exists ver on public.coach_ausencia;
create policy ver on public.coach_ausencia for select to authenticated using (true);
drop policy if exists coach_poner on public.coach_ausencia;
create policy coach_poner on public.coach_ausencia for insert to authenticated with check (public.es_coach());
drop policy if exists coach_cambiar on public.coach_ausencia;
create policy coach_cambiar on public.coach_ausencia for update to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists coach_quitar on public.coach_ausencia;
create policy coach_quitar on public.coach_ausencia for delete to authenticated using (public.es_coach());
revoke all on public.coach_ausencia from public, anon, authenticated;
grant select, insert, update, delete on public.coach_ausencia to authenticated;

-- ---------------------------------------------------------------------
-- 3. Etiquetas de las conversaciones del coach (W10)
-- ---------------------------------------------------------------------
alter table public.conversacion_estado add column if not exists etiquetas text[] not null default '{}';
alter table public.conversacion_estado drop constraint if exists conversacion_etiquetas_validas;
alter table public.conversacion_estado add constraint conversacion_etiquetas_validas
  check (etiquetas <@ array['revisar', 'nuevo', 'seguimiento', 'pago', 'pausa']::text[] and cardinality(etiquetas) <= 5);

-- ---------------------------------------------------------------------
-- 4. Para que la app sepa que la base ya tiene la 155
-- ---------------------------------------------------------------------
create or replace function public.chat_155() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre; la 155 no añade nada que llamar desde fuera)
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

insert into public.fbe_migraciones (numero) values (155)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
