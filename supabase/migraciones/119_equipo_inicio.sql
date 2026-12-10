-- =====================================================================
-- FBE Equipo, migración 119: el cuestionario inicial completo y lo leído de «Entrenar con cabeza»
--
-- Por qué (Pelayo, 3/12/2026): «en el onboarding de FB equipo hubiera un cuestionario inicial completo como el que les
-- mandaba yo aparte, para tener todos sus datos ahí y con ellos programarles la primera rutina», con peso y medidas al
-- inicio y, para quien lleva nutrición, sus preguntas de comida. Y que los conceptos de «Entrenar con cabeza» se enseñen
-- en las primeras semanas (el coach ve cuántos ha leído cada atleta).
--   * cuestionarios.inicial: lo nuevo que no es de salud (sus datos básicos, su día, sus días y su hora, sus series de
--     ahora, sus gustos y su comida). Sin consentimiento, como el resto de lo que no es de salud.
--   * cuestionarios.salud_extra: lo nuevo que sí es de salud (operaciones, antecedentes familiares, tabaco, alcohol,
--     lesiones de antes, quién le trata, su grasa medida y si no tenía cinta). Con el consentimiento de datos de salud,
--     como lo de salud de siempre; si cambia, vuelve a estar por revisar.
--   * conceptos_leidos: qué fichas de «Entrenar con cabeza» ha marcado como leídas cada atleta.
-- El peso y las medidas de partida van a las tablas de siempre (pesos y medidas).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 118 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 119 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 119 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 119;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 118) then  -- (2) la anterior
    raise exception 'Falta la migración 118 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo nuevo del cuestionario que no es de salud (lo mismo que limpiarInicial de logica/cuestionario-inicial.js)
-- ---------------------------------------------------------------------
-- Sus mejores series de ahora: { sentadilla | banca | muerto | dominadas: { kg, reps } o { no: true } (y goma en dominadas) }
create or replace function public.series_iniciales_validas(j jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'object' and not exists (
    select 1 from jsonb_each(j) e
    where e.key not in ('sentadilla', 'banca', 'muerto', 'dominadas')
       or jsonb_typeof(e.value) <> 'object'
       or exists (select 1 from jsonb_object_keys(e.value) k where k not in ('kg', 'reps', 'no', 'goma'))
       or (e.value ? 'no' and jsonb_typeof(e.value -> 'no') <> 'boolean')
       or (e.value ? 'goma' and jsonb_typeof(e.value -> 'goma') <> 'boolean')
       or case when not e.value ? 'kg' then false
               when jsonb_typeof(e.value -> 'kg') <> 'number' then true
               else (e.value ->> 'kg')::numeric not between 0 and 500 end
       or case when not e.value ? 'reps' then false
               when jsonb_typeof(e.value -> 'reps') <> 'number' then true
               else (e.value ->> 'reps')::numeric not between 1 and 50 or (e.value ->> 'reps')::numeric <> floor((e.value ->> 'reps')::numeric) end
  )
$$;

create or replace function public.cuestionario_inicial_valido(j jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  v jsonb;
  -- Textos cortos: clave → largo máximo
  textos constant jsonb := '{"meta_que": 120, "porque": 300, "profesion": 80, "rutina_previa": 300, "gustan": 300,
    "no_gustan": 300, "suplementos_otro": 120, "forma_otra": 80, "horas": 120, "no_come": 300}';
  -- Una opción de una lista
  opciones constant jsonb := '{"sexo": ["h", "m"], "trabajo": ["sentado", "de_pie", "fisico"],
    "horario": ["manana", "tarde", "turnos", "noches", "cambia"], "pasos": ["menos_5000", "5000_7499", "7500_9999", "10000", "no_se"],
    "sueno": ["menos_6", "6", "7", "8", "9_mas"], "sueno_calidad": ["bien", "regular", "mal"], "estres": ["poco", "normal", "mucho"],
    "entrena_ahora": ["si", "menos_6m", "mas_6m"], "hora": ["temprano", "mediodia", "tarde", "noche", "cambia"],
    "comidas": ["2", "3", "4", "5_mas"], "forma": ["ninguna", "vegetariana", "vegana", "sin_gluten", "otra"],
    "donde_come": ["casa", "taper", "menu", "comedor"], "cocina": ["yo", "otra", "medias", "casi_no"], "fuera": ["0_1", "2_3", "4_mas"],
    "picoteo": ["casi_nunca", "a_veces", "a_menudo"], "agua": ["menos_1", "1_2", "mas_2"]}';
  -- Varias opciones de una lista
  listas constant jsonb := '{"como": ["solo", "entrenador", "clases", "crossfit", "powerlifting", "otro"],
    "dias": ["L", "M", "X", "J", "V", "S", "D"], "suplementos": ["creatina", "proteina", "cafeina", "vitamina_d", "otro"]}';
  ok boolean;
begin
  if j is null then return true; end if;
  if jsonb_typeof(j) <> 'object' or pg_column_size(j) > 8000 then return false; end if;
  for k, v in select e.key, e.value from jsonb_each(j) e loop
    if jsonb_typeof(v) = 'null' then continue; end if;
    if textos ? k then
      ok := jsonb_typeof(v) = 'string';
      if ok then ok := char_length(v #>> '{}') <= (textos ->> k)::int and public.texto_visible(v #>> '{}'); end if;
    elsif opciones ? k then
      ok := jsonb_typeof(v) = 'string';
      if ok then ok := (opciones -> k) ? (v #>> '{}'); end if;
    elsif listas ? k then
      ok := jsonb_typeof(v) = 'array';
      if ok then ok := jsonb_array_length(v) <= 10 and not exists (
        select 1 from jsonb_array_elements(v) x where jsonb_typeof(x) <> 'string' or not ((listas -> k) ? (x #>> '{}'))); end if;
    elsif k in ('meta_fecha', 'nacimiento') then
      ok := jsonb_typeof(v) = 'string';
      if ok then ok := (v #>> '{}') ~ '^\d{4}-\d{2}-\d{2}$'; end if;
      if ok then
        begin
          ok := (v #>> '{}')::date between date '1900-01-01' and date '2100-12-31';
        exception when others then ok := false;
        end;
      end if;
    elsif k = 'altura' then
      ok := jsonb_typeof(v) = 'number';
      if ok then ok := (v #>> '{}')::numeric between 100 and 250; end if;
    elsif k = 'mancuernas_max' then
      ok := jsonb_typeof(v) = 'number';
      if ok then ok := (v #>> '{}')::numeric between 0 and 150; end if;
    elsif k = 'series' then
      ok := public.series_iniciales_validas(v);
    else
      ok := false;
    end if;
    if not ok then return false; end if;
  end loop;
  return true;
end $$;

alter table public.cuestionarios add column if not exists inicial jsonb;
alter table public.cuestionarios drop constraint if exists cuestionarios_inicial_valido;
alter table public.cuestionarios add constraint cuestionarios_inicial_valido check (public.cuestionario_inicial_valido(inicial));

-- ---------------------------------------------------------------------
-- 2. Lo nuevo que es de salud (lo mismo que limpiarSaludExtra de logica/cuestionario-inicial.js)
-- ---------------------------------------------------------------------
create or replace function public.cuestionario_salud_extra_valida(j jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  v jsonb;
  opciones constant jsonb := '{"familia_cv": ["si", "no", "no_se"], "tabaco": ["nunca", "dejado", "si"],
    "alcohol": ["0", "menos_1", "1_2", "3_4", "5_mas"], "grasa_metodo": ["dexa", "bioimpedancia", "pliegues"]}';
  zonas constant jsonb := '["cuello", "hombro", "codo", "muneca_mano", "espalda_alta", "zona_lumbar", "cadera", "rodilla", "tobillo_pie", "otra"]';
  ok boolean;
begin
  if j is null then return true; end if;
  if jsonb_typeof(j) <> 'object' or pg_column_size(j) > 8000 then return false; end if;
  for k, v in select e.key, e.value from jsonb_each(j) e loop
    if jsonb_typeof(v) = 'null' then continue; end if;
    if opciones ? k then
      ok := jsonb_typeof(v) = 'string';
      if ok then ok := (opciones -> k) ? (v #>> '{}'); end if;
    elsif k in ('familia_otras', 'tratamiento') then
      ok := jsonb_typeof(v) = 'string';
      if ok then ok := char_length(v #>> '{}') <= 300 and public.texto_visible(v #>> '{}'); end if;
    elsif k in ('tratando', 'sin_cinta') then
      ok := jsonb_typeof(v) = 'boolean';
    elsif k = 'grasa' then
      ok := jsonb_typeof(v) = 'number';
      if ok then ok := (v #>> '{}')::numeric between 3 and 70; end if;
    elsif k = 'cirugias' then
      -- [{ que, anio }]: como mucho 10
      ok := jsonb_typeof(v) = 'array';
      if ok then ok := jsonb_array_length(v) <= 10 and not exists (
        select 1 from jsonb_array_elements(v) x
        where jsonb_typeof(x) <> 'object'
           or exists (select 1 from jsonb_object_keys(x) kk where kk not in ('que', 'anio'))
           or jsonb_typeof(x -> 'que') is distinct from 'string'
           or case when jsonb_typeof(x -> 'que') = 'string' then char_length(x ->> 'que') not between 1 and 120 or not public.texto_visible(x ->> 'que') else true end
           or case when not x ? 'anio' or jsonb_typeof(x -> 'anio') = 'null' then false
                   when jsonb_typeof(x -> 'anio') <> 'number' then true
                   else (x ->> 'anio')::numeric not between 1930 and 2100 or (x ->> 'anio')::numeric <> floor((x ->> 'anio')::numeric) end); end if;
    elsif k = 'lesiones_pasadas' then
      -- [{ zona, anio, paro }]: como mucho 10
      ok := jsonb_typeof(v) = 'array';
      if ok then ok := jsonb_array_length(v) <= 10 and not exists (
        select 1 from jsonb_array_elements(v) x
        where jsonb_typeof(x) <> 'object'
           or exists (select 1 from jsonb_object_keys(x) kk where kk not in ('zona', 'anio', 'paro'))
           or jsonb_typeof(x -> 'zona') is distinct from 'string'
           or not (zonas ? coalesce(x ->> 'zona', ''))
           or (x ? 'paro' and jsonb_typeof(x -> 'paro') not in ('boolean', 'null'))
           or case when not x ? 'anio' or jsonb_typeof(x -> 'anio') = 'null' then false
                   when jsonb_typeof(x -> 'anio') <> 'number' then true
                   else (x ->> 'anio')::numeric not between 1930 and 2100 or (x ->> 'anio')::numeric <> floor((x ->> 'anio')::numeric) end); end if;
    else
      ok := false;
    end if;
    if not ok then return false; end if;
  end loop;
  return true;
end $$;

alter table public.cuestionarios add column if not exists salud_extra jsonb;
alter table public.cuestionarios drop constraint if exists cuestionarios_salud_extra_valida;
alter table public.cuestionarios add constraint cuestionarios_salud_extra_valida check (public.cuestionario_salud_extra_valida(salud_extra));

-- ---------------------------------------------------------------------
-- 3. El disparador del cuestionario: lo nuevo de salud pide el consentimiento y, si cambia, vuelve a estar por revisar
--    (el de la 093, con salud_extra)
-- ---------------------------------------------------------------------
create or replace function public.cuestionario_preparar() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_coach boolean := public.es_coach();
  v_app boolean := current_user in ('authenticated', 'anon');
  v_prev public.cuestionarios;
  v_pide_consentimiento boolean;
  v_cambia_salud boolean;
begin
  if tg_op = 'UPDATE' and new.atleta_id is distinct from old.atleta_id then
    raise exception 'Un cuestionario no se puede pasar a otro atleta' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then
    v_prev := old;
  else
    select * into v_prev from public.cuestionarios c where c.atleta_id = new.atleta_id;
  end if;
  -- Un valor de salud nuevo (distinto del que había y no vacío) pide el consentimiento
  v_pide_consentimiento :=
       (new.activo is not null and new.activo is distinct from v_prev.activo)
    or (new.enfermedad is not null and new.enfermedad is distinct from v_prev.enfermedad)
    or (new.enfermedad_detalle is not null and new.enfermedad_detalle is distinct from v_prev.enfermedad_detalle)
    or (new.sintomas is not null and new.sintomas is distinct from v_prev.sintomas)
    or (new.otras is not null and new.otras is distinct from v_prev.otras)
    or (new.medicacion_detalle is not null and new.medicacion_detalle is distinct from v_prev.medicacion_detalle)
    or (new.lesiones is not null and new.lesiones is distinct from v_prev.lesiones)
    or (new.alergias is not null and new.alergias is distinct from v_prev.alergias)
    or (new.tca is not null and new.tca is distinct from v_prev.tca)                          -- (093)
    or (new.salud_extra is not null and new.salud_extra is distinct from v_prev.salud_extra);  -- (119)
  if v_app and v_pide_consentimiento and not public.consentimiento_salud_de_atleta(new.atleta_id) then
    raise exception 'Para responder lo de salud hace falta el consentimiento de datos de salud del atleta' using errcode = '42501';
  end if;
  v_cambia_salud := tg_op = 'UPDATE'
    and (new.activo, new.enfermedad, new.enfermedad_detalle, new.sintomas, new.otras, new.medicacion_detalle, new.lesiones, new.alergias, new.salud_extra)
        is distinct from (old.activo, old.enfermedad, old.enfermedad_detalle, old.sintomas, old.otras, old.medicacion_detalle,
                          old.lesiones, old.alergias, old.salud_extra);
  new.resultado := public.resultado_cribado(new.activo, new.enfermedad, new.sintomas);
  if v_app and not v_coach then
    new.revisado_en := case when tg_op = 'UPDATE' then old.revisado_en end;
    new.pedido_en := case when tg_op = 'UPDATE' then old.pedido_en end;
  end if;
  -- La petición y la revisión del coach, con la hora de la base (no la de su móvil), como la de completado
  if v_app and v_coach then
    if new.pedido_en is not null and (tg_op = 'INSERT' or new.pedido_en is distinct from old.pedido_en) then new.pedido_en := now(); end if;
    if new.revisado_en is not null and (tg_op = 'INSERT' or new.revisado_en is distinct from old.revisado_en) then new.revisado_en := now(); end if;
  end if;
  if v_cambia_salud then new.revisado_en := null; end if;
  -- Completado: la fecha la pone la base
  if new.completado_en is not null and (tg_op = 'INSERT' or new.completado_en is distinct from old.completado_en) then
    new.completado_en := now();
  end if;
  if v_app and v_coach and tg_op = 'UPDATE' and new.completado_en is distinct from old.completado_en then
    new.completado_en := old.completado_en;  -- lo completa el atleta, no el coach
  end if;
  new.actualizado_en := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 4. Lo leído de «Entrenar con cabeza» (lo marca el atleta; el coach ve cuántas lleva)
-- ---------------------------------------------------------------------
create table if not exists public.conceptos_leidos (
  atleta_id  uuid not null references public.atletas(id) on delete cascade,
  concepto   text not null check (concepto ~ '^[a-z0-9-]{1,40}$'),
  leido_en   timestamptz not null default now(),
  primary key (atleta_id, concepto)
);
drop trigger if exists conceptos_leidos_exigir_alta on public.conceptos_leidos;
create trigger conceptos_leidos_exigir_alta before insert or update on public.conceptos_leidos
  for each row execute function public.exigir_alta();
alter table public.conceptos_leidos enable row level security;
drop policy if exists coach_todo on public.conceptos_leidos;
create policy coach_todo on public.conceptos_leidos for all to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists atleta_ver on public.conceptos_leidos;
create policy atleta_ver on public.conceptos_leidos for select to authenticated using (atleta_id = public.mi_atleta_id());
drop policy if exists atleta_crear on public.conceptos_leidos;
create policy atleta_crear on public.conceptos_leidos for insert to authenticated with check (atleta_id = public.mi_atleta_id());
drop policy if exists atleta_borrar on public.conceptos_leidos;
create policy atleta_borrar on public.conceptos_leidos for delete to authenticated using (atleta_id = public.mi_atleta_id());
grant select, insert, delete on public.conceptos_leidos to authenticated;

-- ---------------------------------------------------------------------
-- Permisos (como en la 118)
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

insert into public.fbe_migraciones (numero) values (119)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
