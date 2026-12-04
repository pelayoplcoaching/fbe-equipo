-- =====================================================================
-- FBE, migración 125: lo que se hace de más con una técnica avanzada
--
-- Por qué (Pelayo, 3/12/2026, capítulo de técnicas avanzadas, decisión D: «apuntar lo de más con una migración corta»):
--
--   * series.tecnica: la técnica que hizo en esa serie (la última de un ejercicio que la lleva pautada): parciales en
--     estiramiento, serie descendente, myo-reps o estiramiento con carga. Así el motor sabe que esa serie fue al límite a
--     propósito: la lee con su peso y sus repeticiones, sin que su esfuerzo cuente como «demasiadas series al límite».
--   * series.reps_extra: las repeticiones que hizo de más con la técnica («+5»). No se suman a las de la serie: el motor no
--     las confunde con repeticiones ganadas y no sube el peso por ellas. Las ve el atleta en su historial y su coach en Revisar.
--   * esencial_catalogo(): cada ejercicio dice también la técnica de su última serie, si la lleva (para el informe del
--     catálogo del coach).
--
-- No hay migración 124 (el capítulo de volumen no la necesitó). Se ejecuta en el SQL Editor después de schema.sql y las
-- migraciones 002 a 123 (o con instalar.sql en una base nueva). Se puede repetir sin romper nada. Sin ella, la app funciona
-- igual: lo nuevo no sale.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 125 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 125 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 125;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 123) then  -- (2) la anterior (no hay 124)
    raise exception 'Falta la migración 123 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La técnica de la serie y lo que se hizo de más
-- ---------------------------------------------------------------------
alter table public.series add column if not exists tecnica text;
alter table public.series add column if not exists reps_extra smallint;
alter table public.series drop constraint if exists series_tecnica_valida;
alter table public.series add constraint series_tecnica_valida
  check (tecnica is null or tecnica in ('parciales', 'serie-descendente', 'myo-reps', 'estiramiento-carga'));
alter table public.series drop constraint if exists series_reps_extra_valida;
alter table public.series add constraint series_reps_extra_valida
  check (reps_extra is null or (reps_extra between 0 and 40 and tecnica is not null));
comment on column public.series.tecnica is 'La técnica avanzada que hizo en esta serie (la última de un ejercicio que la lleva): parciales, serie-descendente, myo-reps o estiramiento-carga. Para el motor, una serie al límite a propósito.';
comment on column public.series.reps_extra is 'Las repeticiones que hizo de más con la técnica («+5»). No se suman a reps.';
-- (las de siempre: cada atleta, las suyas, con los permisos de la tabla; el coach, todas)

-- ---------------------------------------------------------------------
-- 2. El catálogo de FBE Esencial, con la técnica de la última serie de cada ejercicio (para el informe del catálogo que lee
--    el coach: qué rutinas llevan técnicas en básicos con barra o dos para el mismo músculo en una sesión). La de la 099,
--    con un dato más.
-- ---------------------------------------------------------------------
create or replace function public.esencial_catalogo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
begin
  if not public.es_coach() and not exists (select 1 from public.atletas a where a.id = v_id and a.modalidad = 'por_su_cuenta') then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('nombre', b.nombre,
        'dias', (select count(*) from public.sesiones s where s.semana_id = w.id),
        'sesiones', coalesce((select jsonb_agg(jsonb_build_object('orden', s.orden, 'nombre', s.nombre,
            'ejercicios', coalesce((select jsonb_agg(jsonb_build_object('nombre', e.nombre, 'series', x.series, 'reps_min', x.reps_min, 'reps_max', x.reps_max,
                'por_tiempo', coalesce(e.por_tiempo, false), 'descanso_seg', x.descanso_seg, 'superserie', x.superserie,
                -- (125) la técnica de la última serie, si su nota la nombra (solo su nombre: el resto de la nota no sale)
                'tecnica', substring(coalesce(x.notas_coach, '') from 'Técnica \(última serie\): ([^.]+)\.')) order by x.orden)
              from public.sesion_ejercicios x join public.ejercicios e on e.id = x.ejercicio_id where x.sesion_id = s.id), '[]'::jsonb)) order by s.orden)
          from public.sesiones s where s.semana_id = w.id), '[]'::jsonb)) order by b.nombre)
    from public.bloques b
    join lateral (select w0.id from public.semanas w0 where w0.bloque_id = b.id order by w0.numero limit 1) w on true
    where b.es_plantilla and b.esencial_catalogo
      and b.id = (select b2.id from public.bloques b2 where b2.es_plantilla and b2.nombre = b.nombre order by b2.creado_en limit 1)
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------
-- Permisos (como en la 123)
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
-- (123) la del disparador del árbol: nadie la llama
revoke execute on function public.esencial_arbol_tocar() from public, anon, authenticated;
-- (105) la del disparador del perfil de nutrición: nadie la llama
revoke execute on function public.nutricion_perfil_hora() from public, anon, authenticated;
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;


insert into public.fbe_migraciones (numero) values (125)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
