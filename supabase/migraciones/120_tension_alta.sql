-- =====================================================================
-- FBE, migración 120: «Tengo la tensión alta» en las preguntas de salud
--
-- Por qué (Pelayo, 3/12/2026, capítulo de técnica): al levantar mucho peso aguantando el aire, la tensión arterial sube
-- mucho esos segundos. Quien tiene la tensión alta lo marca en sus preguntas de salud y la app le recuerda en las fichas
-- de los ejercicios grandes que respire normal, sin aguantar el aire; su coach lo ve en su cuestionario.
--   * cuestionarios.otras admite «tension_alta» (es un dato de salud, como el resto de «otras»: solo con su
--     consentimiento, y se borra con «Borrar mis respuestas de salud»).
--   * cuestionario_otras_validas(text[]): lo que admite «otras» (lo usa la restricción; la app la llama para saber si la
--     base tiene la 120).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 119 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 120 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 120 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 120;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 119) then  -- (2) la anterior
    raise exception 'Falta la migración 119 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo que admite «otras» (lo mismo que OTRAS de logica/cuestionario.js)
-- ---------------------------------------------------------------------
create or replace function public.cuestionario_otras_validas(p_otras text[]) returns boolean
language sql immutable set search_path = '' as $$
  select p_otras is null or p_otras <@ array['embarazo', 'posparto', 'cirugia', 'medicacion', 'limitacion_medica', 'tension_alta']::text[]
$$;

-- La restricción del cuestionario, igual que en la 011 salvo «otras»
alter table public.cuestionarios drop constraint if exists cuestionarios_valido;
alter table public.cuestionarios add constraint cuestionarios_valido check (
  (objetivo is null or objetivo in ('fuerza', 'musculo', 'perder_grasa', 'salud', 'rendimiento', 'otro'))
  and (objetivo_detalle is null or (char_length(objetivo_detalle) <= 600 and public.texto_visible(objetivo_detalle)))
  and (experiencia is null or experiencia in ('ninguna', 'menos_1', '1_3', '3_5', 'mas_5'))
  and (dias_semana is null or dias_semana between 1 and 7)
  and (minutos_sesion is null or minutos_sesion between 15 and 240)
  and (lugar is null or lugar in ('gimnasio', 'gimnasio_basico', 'casa', 'aire_libre'))
  and material <@ array['barra', 'rack', 'banco', 'mancuernas', 'kettlebells', 'poleas', 'maquinas', 'gomas',
                        'dominadas', 'cardio']::text[]
  and (otros_deportes is null or (char_length(otros_deportes) <= 200 and public.texto_visible(otros_deportes)))
  and (enfermedad_detalle is null or (char_length(enfermedad_detalle) <= 300 and public.texto_visible(enfermedad_detalle)))
  and (sintomas is null or sintomas <@ array['dolor_pecho', 'falta_aire', 'mareo', 'palpitaciones', 'tobillos',
                                             'claudicacion', 'soplo', 'fatiga', 'ortopnea']::text[])
  and public.cuestionario_otras_validas(otras)  -- (120) con «Tengo la tensión alta»
  and (medicacion_detalle is null or (char_length(medicacion_detalle) <= 300 and public.texto_visible(medicacion_detalle)))
  and (lesiones is null or public.lesiones_validas(lesiones))
  and (alergias is null or (char_length(alergias) <= 300 and public.texto_visible(alergias)))
  and (resultado is null or resultado in ('sin_valoracion', 'valorar_antes_vigoroso', 'valorar_antes', 'parar_y_valorar'))
);

-- ---------------------------------------------------------------------
-- Permisos (como en la 119)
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
-- (105) la del disparador del perfil de nutrición: nadie la llama
revoke execute on function public.nutricion_perfil_hora() from public, anon, authenticated;
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (120)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
