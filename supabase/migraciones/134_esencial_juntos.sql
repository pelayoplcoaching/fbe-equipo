-- =====================================================================
-- FBE Equipo, migración 134: la 1.0.5 de FBE Esencial (16/12/2026)
--
-- Por qué: Pelayo, 16/12 a las 13:47, aprobó la tanda de la 1.0.5 («por mi haria todo esto»), del 5 al 14.
--   1. (punto 14) Entrar con Apple: Apple pide retirar el permiso de la cuenta de Apple cuando se borra una cuenta que
--      entró con ella. Al entrar, la app manda el código de un solo uso; la función apple-compras lo canjea en Apple por
--      su permiso (refresh token) y lo guarda en apple_tokens, que solo lee el servidor. Al cerrar una solicitud de
--      borrado, la app del coach pide antes a la función que lo retire en Apple y lo borre.
--   (Los puntos 5, 12 y 13 se añaden aquí cuando Pelayo conteste su formulario: la pregunta del mes, el grupo de salida
--   y la racha compartida.)
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 133 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Después, volver a desplegar la función apple-compras (supabase/apple-compras-panel.ts).
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 134 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 134 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 134;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 133) then  -- (2) la anterior
    raise exception 'Falta la migración 133 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El permiso de Entrar con Apple (punto 14)
-- ---------------------------------------------------------------------
create table if not exists public.apple_tokens (
  usuario_id  uuid primary key references public.perfiles(id) on delete cascade,
  token       text not null check (char_length(token) between 10 and 4000),
  creado_en   timestamptz not null default now()
);
comment on table public.apple_tokens is '(134) El permiso de Apple (refresh token) de quien entró con Apple, para retirarlo si borra la cuenta. Solo el servidor.';
alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from public, anon, authenticated;
grant all on public.apple_tokens to service_role;

-- Guardarlo (la función apple-compras, tras canjear el código y comprobar que es de esa cuenta de Apple)
create or replace function public.apple_guardar_token(p_usuario uuid, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_usuario is null or p_token is null or char_length(p_token) not between 10 and 4000 then return false; end if;
  if not exists (select 1 from public.perfiles where id = p_usuario) then return false; end if;
  insert into public.apple_tokens (usuario_id, token) values (p_usuario, p_token)
  on conflict (usuario_id) do update set token = excluded.token, creado_en = now();
  return true;
end $$;

-- (el coach, antes de cerrar una solicitud de borrado pendiente) el permiso que hay que retirar: { usuario, token } | null
create or replace function public.apple_token_de_solicitud(p_coach uuid, p_solicitud uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_usuario uuid;
  v_token text;
begin
  if p_coach is null or not exists (select 1 from public.perfiles where id = p_coach and rol = 'coach') then return null; end if;
  select coalesce(s.usuario_id, a.perfil_id) into v_usuario
  from public.solicitudes_borrado s left join public.atletas a on a.id = s.atleta_id
  where s.id = p_solicitud and s.estado = 'pendiente';
  if v_usuario is null then return null; end if;
  select t.token into v_token from public.apple_tokens t where t.usuario_id = v_usuario;
  if v_token is null then return null; end if;
  return jsonb_build_object('usuario', v_usuario, 'token', v_token);
end $$;

-- Borrarlo (ya retirado en Apple)
create or replace function public.apple_quitar_token(p_usuario uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.apple_tokens where usuario_id = p_usuario;
  return found;
end $$;

-- ---------------------------------------------------------------------
-- Los permisos de siempre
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
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (134)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
