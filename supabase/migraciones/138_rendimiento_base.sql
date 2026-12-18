-- =====================================================================
-- FBE Equipo, migración 138: que la base conteste antes (las reglas de permisos, una vez por consulta; los índices que
-- faltaban) y el ajuste de seguridad pendiente de 13 funciones
--
-- Por qué (Pelayo, 18/12/2026, 07:25: «Optimizar y mejorar el rendimiento de la app… tiene que ir como un cohete»; dio el
-- visto bueno a «Base más rápida» de la lista que le mandé):
--   * Las reglas de permisos (RLS) preguntan «¿eres el coach?» (es_coach), «¿qué atleta eres?» (mi_atleta_id), «¿quién
--     eres?» (auth.uid) y otras parecidas. Escritas tal cual, la base las vuelve a calcular en CADA FILA que mira (y cada
--     una es otra consulta): con varias reglas por tabla, una lectura de 2.000 series hacía miles de esas preguntas.
--     Entre paréntesis con «select», la base las calcula una vez por consulta y usa la respuesta para todas las filas.
--     Es lo que recomienda Supabase (su asesor de rendimiento marcaba 51 reglas con auth.uid; las de es_coach y
--     mi_atleta_id, que son 435 llamadas más, tienen el mismo problema aunque el asesor no las vea). Lo que deja ver
--     cada regla no cambia: solo cuándo se calcula. Se reescribe cada regla de public desde lo que tiene la base (no
--     desde una copia), así que da igual si alguna se cambió a mano.
--   * 38 claves que apuntan a otra tabla sin índice: borrar una fila de la tabla apuntada (una sesión, un comentario)
--     obligaba a recorrer entera la que apunta. Se crea el índice que falta en cada una (las que ya tienen uno, nada).
--   * 13 funciones sin «search_path» fijo (las comprobaciones de las migraciones, canon_codigo y version_consentimiento):
--     se les fija, como a todas las demás. Ninguna mira tablas.
--   * rendimiento_138(): no hace nada; la app la llama para saber que la base ya tiene esto.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 137 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada (lo ya reescrito y los índices que ya existen se dejan como están).
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 138 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 138 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 138;» y, después de ella, todas las siguientes.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 137) then  -- (2) la anterior
    raise exception 'Falta la migración 137 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las reglas de permisos: cada pregunta, una vez por consulta
-- ---------------------------------------------------------------------
-- public.rls_una_vez(texto): la expresión de una regla con cada llamada a esas funciones (sin argumentos: lo que dicen
-- depende de quién pregunta, no de la fila) dentro de «(select …)». Lo que ya está dentro de un select se deja: repetirla
-- no cambia nada. Se queda en la base para la prueba de la 138 y por si una migración nueva quiere usarla.
create or replace function public.rls_una_vez(p text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(
    coalesce(p, ''),
    '(?<!SELECT )(?<![A-Za-z0-9_.])(public\.)?(auth\.uid|es_coach|mi_atleta_id|comunidad_soy_miembro|tiene_consentimiento_salud|esta_de_baja|comunidad_activa|portada_hueco)\(\)',
    '(SELECT \2())',
    'g')
$$;

do $$
declare
  r record;
  q text;
  c text;
  sql text;
  n int := 0;
  fallos int := 0;
begin
  for r in select schemaname, tablename, policyname, cmd, qual, with_check from pg_policies where schemaname = 'public' loop
    q := case when r.qual is null then null else public.rls_una_vez(r.qual) end;
    c := case when r.with_check is null then null else public.rls_una_vez(r.with_check) end;
    if q is not distinct from r.qual and c is not distinct from r.with_check then continue; end if;
    -- (las funciones de public, con su esquema: la expresión se lee sin él)
    q := regexp_replace(q, '\(SELECT (es_coach|mi_atleta_id|comunidad_soy_miembro|tiene_consentimiento_salud|esta_de_baja|comunidad_activa|portada_hueco)\(\)\)', '(SELECT public.\1())', 'g');
    c := regexp_replace(c, '\(SELECT (es_coach|mi_atleta_id|comunidad_soy_miembro|tiene_consentimiento_salud|esta_de_baja|comunidad_activa|portada_hueco)\(\)\)', '(SELECT public.\1())', 'g');
    sql := format('alter policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
    if q is not null then sql := sql || format(' using (%s)', q); end if;
    if c is not null then sql := sql || format(' with check (%s)', c); end if;
    begin
      execute sql;
      n := n + 1;
    exception when others then
      fallos := fallos + 1;
      raise notice 'La regla % de % se queda como estaba: %', r.policyname, r.tablename, sqlerrm;
    end;
  end loop;
  raise notice 'Reglas de permisos reescritas: % (sin poder: %)', n, fallos;
end $$;

-- ---------------------------------------------------------------------
-- 2. Los índices que faltaban en las claves que apuntan a otra tabla
-- ---------------------------------------------------------------------
do $$
declare
  r record;
  nombre text;
  n int := 0;
begin
  for r in
    select c.conrelid::regclass as tabla, c.conname,
           (select string_agg(format('%I', a.attname), ', ' order by k.ord)
              from unnest(c.conkey) with ordinality k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as columnas
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace s on s.oid = t.relnamespace
    where c.contype = 'f' and s.nspname = 'public'
      -- (ningún índice de la tabla empieza por esas columnas, en ese orden)
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and (string_to_array(i.indkey::text, ' ')::int2[])[1:array_length(c.conkey, 1)] = c.conkey
      )
  loop
    nombre := left(r.conname, 59) || '_idx';
    execute format('create index if not exists %I on %s (%s)', nombre, r.tabla, r.columnas);
    n := n + 1;
  end loop;
  raise notice 'Índices nuevos: %', n;
end $$;

-- ---------------------------------------------------------------------
-- 3. Las funciones sin «search_path» fijo
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.proname in ('android_135', 'protocolos_117', 'carrera_136', 'borrado_112', 'protocolos_128', 'canon_codigo',
                               'version_consentimiento', 'protocolos_115', 'nutricion_avisos_129', 'comunidad_113', 'comunidad_114',
                               'protocolos_116', 'stripe_137')
             and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%') loop
    execute format('alter function %s set search_path = %L', f, '');
  end loop;
end $$;

-- ¿Tiene la base lo de la 138? (la app lo pregunta)
create or replace function public.rendimiento_138() returns boolean language sql immutable set search_path = '' as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 137)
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


insert into public.fbe_migraciones (numero) values (138)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
