-- =====================================================================
-- FBE, migración 127: el motor de nutrición con las cifras del capítulo de nutrición
--
-- Por qué (Pelayo, 4/12/2026, capítulo de nutrición, cardio y suplementos, decisiones D y E):
--
--   * Ganar en quien empieza: de un 0,5 a un 0,35 % del peso por semana (decisión D). Intermedios (0,25) y avanzados (0,1),
--     igual.
--   * La proteína al mantener o recomponer: de 1,6 a 2,0 g por kilo (antes, de 1,4 a 1,6; decisión E). Ganar y perder, igual.
--   Solo cambian los planes que se calculen a partir de ahora: ninguno de los que ya están en marcha. Es la misma función de
--   la 105 con esas dos cifras (la app usa las mismas: logica/nutricion-motor.js).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 126 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 127 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 127 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 127;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 126) then  -- (2) la anterior
    raise exception 'Falta la migración 126 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El cálculo del plan (el de la 105, con las cifras de las decisiones D y E)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.nutricion_plan_calcular(p jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_sexo text := p ->> 'sexo';
  v_edad double precision := (p ->> 'edad')::double precision;
  v_altura double precision := (p ->> 'altura')::double precision;
  v_peso double precision := (p ->> 'peso')::double precision;
  v_cintura double precision := (p ->> 'cintura')::double precision;
  v_mm double precision := (p ->> 'masa_magra')::double precision;
  v_pasos double precision := coalesce((p ->> 'pasos')::double precision, 0);
  v_dias double precision := coalesce((p ->> 'dias_entreno')::double precision, 0);
  v_obj text := p ->> 'objetivo';
  v_ritmo_pedido double precision := (p ->> 'ritmo_pct')::double precision;
  v_exp text := coalesce(p ->> 'experiencia', 'intermedio');
  v_pocos boolean := coalesce((p ->> 'pocos_hidratos')::boolean, false);
  v_bebidas double precision := coalesce((p ->> 'bebidas_semana')::double precision, 0);
  v_tomas integer := coalesce((p ->> 'tomas')::integer, 4);
  v_solo_mantener boolean := coalesce((p ->> 'solo_mantener')::boolean, false);
  v_reposo double precision; v_formula text; v_factor double precision; v_mant double precision;
  v_imc double precision; v_a25 double precision; v_ca double precision; v_ref double precision;
  v_ritmo double precision; v_kcal_ritmo double precision; v_kcal double precision; v_limite text;
  v_suelo double precision; v_piso double precision; v_tope double precision;
  v_lo double precision; v_hi double precision; v_gkg double precision; v_prot double precision; v_prot_min double precision;
  v_alc double precision; v_gmin double precision; v_gmax double precision; v_grasa double precision; v_carb double precision; v_g2 double precision; v_p2 double precision;
begin
  if v_solo_mantener then v_obj := 'mantener'; end if;
  -- R8: el gasto en reposo
  if v_mm is not null and v_mm > 20 and v_mm < v_peso then
    v_reposo := fbe_privado.js_round(500 + 22 * v_mm); v_formula := 'cunningham';
  else
    v_reposo := fbe_privado.js_round(10 * v_peso + 6.25::double precision * v_altura - 5 * v_edad + case when v_sexo = 'mujer' then -161 else 5 end); v_formula := 'mifflin';
  end if;
  -- R9: el factor (trabajo + pasos + entreno, como mucho 2)
  v_factor := least(2, fbe_privado.js_round((case p ->> 'trabajo' when 'sentado' then 1.4::double precision when 'de_pie' then 1.55::double precision else 1.7::double precision end
    + case when v_pasos >= 10000 then 0.15::double precision when v_pasos >= 7500 then 0.1::double precision when v_pasos >= 5000 then 0.05::double precision else 0 end
    + case when v_dias >= 5 then 0.15::double precision when v_dias >= 3 then 0.1::double precision when v_dias >= 1 then 0.05::double precision else 0 end) * 100) / 100);
  v_mant := fbe_privado.js_round(v_reposo * v_factor / 10) * 10;
  -- R20: el peso de referencia
  v_imc := fbe_privado.js_round(v_peso / ((v_altura / 100) * (v_altura / 100)) * 10) / 10;
  v_a25 := fbe_privado.js_round(25 * ((v_altura / 100) * (v_altura / 100)) * 10) / 10;
  v_ca := case when v_cintura > 0 then fbe_privado.js_round(v_cintura / v_altura * 100) / 100 end;
  v_ref := case when v_imc >= 30 or (v_imc > 25 and v_ca is not null and v_ca >= 0.5) then least(v_peso, v_a25) else v_peso end;
  -- R11 a R13: el ritmo
  v_ritmo := case v_obj when 'mantener' then 0
    when 'ganar' then case v_exp when 'novato' then 0.35 when 'avanzado' then 0.1 else 0.25 end   -- (127, decisión D: 0,5 → 0,35 en novatos)
    else case when v_ritmo_pedido = -1 and v_imc > 30 then -1 when v_ritmo_pedido in (-0.25, -0.5, -0.75) then v_ritmo_pedido else -0.5 end end;
  -- R14 a R16: las kcal y los suelos (los de Pelayo: 1.500 en mujeres, 1.800 en hombres, y nunca más de un 25 % por debajo)
  v_kcal_ritmo := fbe_privado.js_round(v_mant + (v_ritmo / 100) * v_peso * 7700 / 7);
  if v_obj = 'mantener' or v_ritmo = 0 then
    v_kcal := fbe_privado.js_round(v_mant / 10) * 10;
  elsif v_obj = 'ganar' then
    v_tope := floor(v_mant * 1.2::double precision / 10) * 10;
    if v_kcal_ritmo > v_tope then v_kcal := v_tope; v_limite := 'superavit'; else v_kcal := fbe_privado.js_round(v_kcal_ritmo / 50) * 50; end if;
  else
    v_suelo := case when v_sexo = 'mujer' then 1500 else 1800 end;
    v_piso := greatest(v_suelo, ceil(0.75::double precision * v_mant / 10) * 10);
    if v_piso >= v_mant then
      v_kcal := fbe_privado.js_round(v_mant / 10) * 10; v_limite := 'mantenimiento';
    else
      v_kcal := fbe_privado.js_round(v_kcal_ritmo / 50) * 50;
      if v_kcal < v_piso then v_kcal := v_piso; v_limite := case when v_piso = v_suelo then 'suelo' else 'deficit' end; end if;
      v_kcal := least(v_kcal, fbe_privado.js_round(v_mant / 10) * 10);
    end if;
  end if;
  -- R18 y R19: la proteína (con 40 años o más, la mitad alta) y su centro
  -- (127, decisión E) al mantener o recomponer, de 1,6 a 2,0 g/kg (antes, de 1,4 a 1,6)
  v_lo := case v_obj when 'perder' then 1.8 when 'ganar' then 1.6 else 1.6 end;
  v_hi := case v_obj when 'perder' then 2.4 when 'ganar' then 2.2 else 2.0 end;
  if v_edad >= 40 then v_lo := (v_lo + v_hi) / 2; end if;
  v_gkg := fbe_privado.js_round(((v_lo + v_hi) / 2) * 100) / 100;
  v_prot := fbe_privado.js_round(v_gkg * v_ref / 5) * 5;
  v_prot_min := fbe_privado.js_round(v_lo * v_ref / 5) * 5;
  -- R22, R23 y R25: grasa, hidratos y alcohol
  v_alc := fbe_privado.js_round(v_bebidas * 100 / 7);
  v_gmin := ceil(0.2::double precision * v_kcal / 9 / 5) * 5;
  v_gmax := floor(0.35::double precision * v_kcal / 9 / 5) * 5;
  v_grasa := least(v_gmax, greatest(v_gmin, fbe_privado.js_round(0.8::double precision * v_ref / 5) * 5));
  if not v_pocos and (v_kcal - v_alc - 4 * v_prot - 9 * v_grasa) / 4 < 130 then
    v_g2 := greatest(v_gmin, floor((v_kcal - v_alc - 4 * v_prot - 520) / 9 / 5) * 5);
    if v_g2 < v_grasa then v_grasa := v_g2; end if;
    if (v_kcal - v_alc - 4 * v_prot - 9 * v_grasa) / 4 < 130 then
      v_p2 := greatest(v_prot_min, floor((v_kcal - v_alc - 9 * v_grasa - 520) / 4 / 5) * 5);
      if v_p2 < v_prot then v_prot := v_p2; end if;
    end if;
  end if;
  v_carb := greatest(0, fbe_privado.js_round((v_kcal - v_alc - 4 * v_prot - 9 * v_grasa) / 4));
  while fbe_privado.js_round(4 * v_prot + 4 * v_carb + 9 * v_grasa) + v_alc < v_kcal loop v_carb := v_carb + 1; end loop;
  if v_tomas not in (3, 4, 5) then v_tomas := 4; end if;
  return jsonb_build_object('objetivo', v_obj, 'ritmo_pct', v_ritmo, 'reposo', v_reposo, 'formula', v_formula, 'factor', v_factor,
    'mantenimiento', v_mant, 'limite', v_limite, 'peso_referencia', v_ref,
    'kcal', fbe_privado.js_round(4 * v_prot + 4 * v_carb + 9 * v_grasa) + v_alc, 'proteina_g', v_prot, 'grasa_g', v_grasa, 'carbos_g', v_carb,
    'alcohol_kcal', v_alc, 'fibra_g', 25, 'tomas', v_tomas,
    'proteina_toma_g', greatest(fbe_privado.js_round(0.4::double precision * v_ref / 5) * 5, fbe_privado.js_round(v_prot / v_tomas / 5) * 5));
end $$;


-- ---------------------------------------------------------------------
-- Permisos (como en la 126)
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


insert into public.fbe_migraciones (numero) values (127)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
