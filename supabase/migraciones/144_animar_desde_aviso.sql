-- =====================================================================
-- FBE Equipo, migración 144: animar desde el aviso (la app de iPhone 1.0.9)
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», la n.º 50 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 11:54, «te doy
-- visto bueno a todo», con la opción A: que el 💪 llegue al momento, sin abrir la app):
--   * En el iPhone, el aviso de «Rubén M. ha publicado en el equipo» (y el de un aviso del coach) lleva el botón «💪». Al tocarlo,
--     el iPhone manda a la función «animar-aviso» lo que el servidor puso en el aviso: quién, qué publicación, hasta cuándo vale y su
--     firma (con el secreto AVISOS_FIRMA, que solo conoce el servidor). La función comprueba la firma y llama a
--     comunidad_reaccion_desde_aviso() con la clave de servicio: pone un 💪 en esa publicación a nombre de esa persona, como si
--     reaccionara desde la app (con las mismas reglas: tiene que estar en la comunidad y ver la publicación). Si ya tenía su 💪, no
--     lo quita.
--   * Solo la puede llamar el servidor (service_role): nadie más, ni con sesión.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 143 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 144 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 144 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 144;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 143) then  -- (2) la anterior
    raise exception 'Falta la migración 143 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El 💪 desde el aviso
-- ---------------------------------------------------------------------
-- Como si p_perfil reaccionara 💪 desde la app (comunidad_reaccionar, 045): con su sesión puesta solo para esta llamada.
-- Devuelve 'ok', 'ya' (ya tenía su 💪), 'propia' (es suya), 'no_visible' (ya no está, o ya no está en la comunidad)
create or replace function public.comunidad_reaccion_desde_aviso(p_perfil uuid, p_post uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_perfil is null or p_post is null then return 'no_visible'; end if;
  perform set_config('request.jwt.claim.sub', p_perfil::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_perfil, 'role', 'authenticated')::text, true);
  if not (public.es_coach() or public.comunidad_soy_miembro()) or not public.comunidad_post_visible(p_post) then return 'no_visible'; end if;
  if exists (select 1 from public.comunidad_posts x where x.id = p_post and x.autor_id = p_perfil) then return 'propia'; end if;
  if exists (select 1 from public.comunidad_reacciones r where r.post_id = p_post and r.autor_id = p_perfil and r.tipo = 'fuerza') then return 'ya'; end if;
  perform public.comunidad_reaccionar(p_post, 'fuerza');
  return 'ok';
end $$;

-- La app la llama para saber que la base ya tiene la 144 (no hace nada)
create or replace function public.comunidad_144() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 2. Permisos (como en la 143; y la nueva, solo el servidor)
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

insert into public.fbe_migraciones (numero) values (144)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
