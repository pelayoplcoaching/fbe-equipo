-- =====================================================================
-- FBE Equipo, migración 132: lo de la 1.0.4 que necesita la base (15/12/2026)
--
-- Qué hace:
--   1. (zonas de pulso) Lo hecho en un cardio puede llevar el tiempo en cada zona de pulso, que el atleta trae de Salud
--      con la app de iPhone: cardio_hecho.zonas = { "s": [segundos en Z1, Z2, Z3, Z4 y Z5], "f": "fbe" (las zonas de su
--      ficha de carrera) o "apple" (las de Salud) }. Es dato de salud: como la FC, sin el consentimiento de datos de salud
--      de esa semana la base no lo guarda (sesion_carrera_salud lo quita).
--   2. (perimenopausia y menopausia) De Salud, solo para quien lo activa en la app (iOS 27): salud_diaria.menopausia
--      ('peri', 'meno' o 'no'); salud_recibir la guarda y salud_diaria_de la devuelve (igual que en la 131 con eso
--      añadido). menopausia_olvidar() la borra de quien lo desactiva.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 131 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: el cardio se guarda sin las zonas y Salud manda lo de
-- siempre. Después, volver a desplegar la función integraciones.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 132 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 132 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 132;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 131) then  -- (2) la anterior
    raise exception 'Falta la migración 131 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El tiempo en cada zona de pulso de un cardio
-- ---------------------------------------------------------------------
create or replace function public.cardio_zonas_validas(z jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(z) = 'object'
    and not exists (select 1 from jsonb_object_keys(z) k where k not in ('s', 'f'))
    and coalesce(z ->> 'f', '') in ('fbe', 'apple')
    and coalesce(jsonb_typeof(z -> 's'), '') = 'array' and jsonb_array_length(z -> 's') = 5
    and not exists (select 1 from jsonb_array_elements(z -> 's') e
                    where jsonb_typeof(e) <> 'number' or not public.json_entero_entre(e, 0, 36000))
$$;

-- Lo hecho: lo de la 056 y, además, las zonas
create or replace function public.cardio_hecho_valido(j jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'object'
    and not exists (select 1 from jsonb_object_keys(j) k where k not in ('modalidad', 'minutos', 'km', 'seg', 'desnivel', 'semaforo', 'fc_media', 'fc_max', 'dolor', 'zonas'))
    and coalesce(j ->> 'modalidad', '') in ('carrera', 'andar', 'bici', 'eliptica', 'remo', 'nadar', 'cuerda', 'otro')
    and coalesce(jsonb_typeof(j -> 'minutos'), '') = 'number' and public.json_entero_entre(j -> 'minutos', 1, 600)
    and public.json_numero_entre(j -> 'km', 0, 200)
    and public.json_entero_entre(j -> 'seg', 0, 59)
    and public.json_entero_entre(j -> 'desnivel', 0, 10000)
    and (not (j ? 'semaforo') or coalesce(j ->> 'semaforo', '') in ('verde', 'ambar', 'rojo'))
    and public.json_entero_entre(j -> 'fc_media', 40, 230)
    and public.json_entero_entre(j -> 'fc_max', 40, 240)
    and (not (j ? 'fc_media' and j ? 'fc_max') or (j ->> 'fc_max')::int >= (j ->> 'fc_media')::int)
    and public.json_entero_entre(j -> 'dolor', 0, 10)
    and (not (j ? 'zonas') or public.cardio_zonas_validas(j -> 'zonas'))
$$;

-- Las zonas son datos de salud, como la FC: sin el consentimiento de esa semana, la base no las guarda
create or replace function public.sesion_carrera_salud() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.cardio_hecho is not null and jsonb_typeof(new.cardio_hecho) = 'object'
     and current_user in ('authenticated', 'anon')
     and new.cardio_hecho ?| array['fc_media', 'fc_max', 'dolor', 'semaforo', 'zonas'] and not public.consentimiento_salud_de_semana(new.semana_id) then
    new.cardio_hecho := new.cardio_hecho - 'fc_media' - 'fc_max' - 'dolor' - 'semaforo' - 'zonas';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 2. La perimenopausia y la menopausia, de Salud
-- ---------------------------------------------------------------------
alter table public.salud_diaria add column if not exists menopausia text;
alter table public.salud_diaria drop constraint if exists salud_diaria_menopausia;
alter table public.salud_diaria add constraint salud_diaria_menopausia check (menopausia is null or menopausia in ('peri', 'meno', 'no'));

create or replace function public.salud_recibir(p_enlace text, p_dias jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  d jsonb; v_fecha date; v_pasos int; v_sueno int; v_fc int; v_hrv numeric; v_peso numeric; v_vo2 numeric; v_ciclo int; v_meno text;
  n_dias int := 0; n_habitos int := 0; n_pesos int := 0; n int;
  v_hab_pasos uuid; v_hab_sueno uuid; v_prev numeric;
begin
  if coalesce(p_enlace, '') !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'error', 'enlace'); end if;
  -- (for update: si a la vez se retira el consentimiento, uno espera al otro; el que espera ya no encuentra la clave)
  select atleta_id into v_atleta from public.integraciones where salud_huella = fbe_privado.huella(p_enlace) for update;
  if v_atleta is null then return jsonb_build_object('ok', false, 'error', 'enlace'); end if;
  if exists (select 1 from public.atletas where id = v_atleta and estado = 'baja') then return jsonb_build_object('ok', false, 'error', 'baja'); end if;
  if not exists (select 1 from public.atletas a join public.consentimientos c on c.perfil_id = a.perfil_id
                 where a.id = v_atleta and c.tipo = 'datos_salud' and c.revocado_en is null) then
    return jsonb_build_object('ok', false, 'error', 'consentimiento');
  end if;
  if p_dias is null or jsonb_typeof(p_dias) <> 'array' or jsonb_array_length(p_dias) = 0 then return jsonb_build_object('ok', false, 'error', 'datos'); end if;
  if jsonb_array_length(p_dias) > 31 then return jsonb_build_object('ok', false, 'error', 'demasiados'); end if;

  -- Sus hábitos de pasos y de sueño (los activos, de número)
  select h.id into v_hab_pasos from public.habitos h
    where h.atleta_id = v_atleta and h.activo and h.tipo = 'numero' and (lower(coalesce(h.unidad, '')) = 'pasos' or h.icono = 'pasos')
    order by h.orden, h.creado_en limit 1;
  select h.id into v_hab_sueno from public.habitos h
    where h.atleta_id = v_atleta and h.activo and h.tipo = 'numero' and h.icono = 'sueno' and lower(coalesce(h.unidad, '')) in ('h', 'horas', 'hora')
    order by h.orden, h.creado_en limit 1;

  for d in select * from jsonb_array_elements(p_dias) loop
    continue when jsonb_typeof(d) <> 'object';
    begin v_fecha := (d ->> 'fecha')::date; exception when others then v_fecha := null; end;
    continue when v_fecha is null or v_fecha < v_hoy - 60 or v_fecha > v_hoy + 1;
    begin v_pasos := round((d ->> 'pasos')::numeric); exception when others then v_pasos := null; end;
    begin v_sueno := round((d ->> 'sueno_min')::numeric); exception when others then v_sueno := null; end;
    begin v_fc := round((d ->> 'fc_reposo')::numeric); exception when others then v_fc := null; end;
    begin v_hrv := round((d ->> 'hrv')::numeric, 1); exception when others then v_hrv := null; end;
    begin v_peso := round((d ->> 'peso_kg')::numeric, 2); exception when others then v_peso := null; end;
    -- (131) el VO2max del Apple Watch y el día del ciclo (este, solo si la persona lo activa en la app)
    begin v_vo2 := round((d ->> 'vo2max')::numeric, 1); exception when others then v_vo2 := null; end;
    begin v_ciclo := round((d ->> 'ciclo_dia')::numeric); exception when others then v_ciclo := null; end;
    -- (132) la perimenopausia o la menopausia que apunta en Salud (solo si lo activa en la app)
    v_meno := case when d ->> 'menopausia' in ('peri', 'meno', 'no') then d ->> 'menopausia' end;
    if v_pasos not between 0 and 100000 then v_pasos := null; end if;
    if v_sueno not between 1 and 1080 then v_sueno := null; end if;
    if v_fc not between 25 and 150 then v_fc := null; end if;
    if v_hrv not between 1 and 300 then v_hrv := null; end if;
    if v_peso not between 25 and 350 then v_peso := null; end if;
    if v_vo2 not between 10 and 90 then v_vo2 := null; end if;
    if v_ciclo not between 1 and 60 then v_ciclo := null; end if;
    continue when v_pasos is null and v_sueno is null and v_fc is null and v_hrv is null and v_peso is null and v_vo2 is null and v_ciclo is null and v_meno is null;

    insert into public.salud_diaria as s (atleta_id, fecha, pasos, sueno_min, fc_reposo, hrv, peso_kg, vo2max, ciclo_dia, menopausia)
      values (v_atleta, v_fecha, v_pasos, v_sueno, v_fc, v_hrv, v_peso, v_vo2, v_ciclo, v_meno)
    on conflict (atleta_id, fecha) do update set
      -- los pasos de un día solo suben (un envío a media tarde y otro por la noche); lo demás, lo último que llega
      pasos = greatest(s.pasos, excluded.pasos), sueno_min = coalesce(excluded.sueno_min, s.sueno_min),
      fc_reposo = coalesce(excluded.fc_reposo, s.fc_reposo), hrv = coalesce(excluded.hrv, s.hrv),
      peso_kg = coalesce(excluded.peso_kg, s.peso_kg), vo2max = coalesce(excluded.vo2max, s.vo2max),
      ciclo_dia = coalesce(excluded.ciclo_dia, s.ciclo_dia), menopausia = coalesce(excluded.menopausia, s.menopausia), actualizado_en = now();
    n_dias := n_dias + 1;

    -- Los pasos, en su hábito de pasos (sin bajar lo que ya apuntó)
    if v_pasos is not null and v_hab_pasos is not null and v_fecha <= v_hoy then
      select valor into v_prev from public.registros_habito where habito_id = v_hab_pasos and fecha = v_fecha;
      insert into public.registros_habito as r (habito_id, atleta_id, fecha, valor) values (v_hab_pasos, v_atleta, v_fecha, v_pasos)
      on conflict (habito_id, fecha) do update set valor = greatest(r.valor, excluded.valor) where r.valor < excluded.valor;
      get diagnostics n = row_count; n_habitos := n_habitos + n;
      -- (se apunta la copia con lo que había antes; si ya había una copia, se queda su «antes», el de él)
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'pasos', v_hab_pasos, v_fecha, v_prev, v_pasos)
        -- (su «antes» se queda, salvo que él haya cambiado o borrado el día desde la última copia, o cambie el hábito)
        on conflict (atleta_id, tipo, fecha) do update set
          valor_previo = case when public.salud_copias.valor_puesto is distinct from v_prev or public.salud_copias.habito_id is distinct from excluded.habito_id
                              then excluded.valor_previo else public.salud_copias.valor_previo end,
          valor_puesto = excluded.valor_puesto, habito_id = excluded.habito_id;
      end if;
    end if;
    -- Las horas de sueño, en su hábito de sueño si ese día no las apuntó él
    if v_sueno is not null and v_hab_sueno is not null and v_fecha <= v_hoy then
      insert into public.registros_habito (habito_id, atleta_id, fecha, valor) values (v_hab_sueno, v_atleta, v_fecha, round(v_sueno / 60.0, 1))
      on conflict (habito_id, fecha) do nothing;
      get diagnostics n = row_count; n_habitos := n_habitos + n;
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'sueno', v_hab_sueno, v_fecha, null, round(v_sueno / 60.0, 1))
        on conflict (atleta_id, tipo, fecha) do update set valor_puesto = excluded.valor_puesto, habito_id = excluded.habito_id, valor_previo = null;
      end if;
    end if;
    -- El peso, en sus pesos si ese día no hay otro
    if v_peso is not null and v_fecha <= v_hoy then
      insert into public.pesos (atleta_id, fecha, kg, notas) values (v_atleta, v_fecha, v_peso, 'Desde Salud')
      on conflict (atleta_id, fecha) do nothing;
      get diagnostics n = row_count; n_pesos := n_pesos + n;
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'peso', null, v_fecha, null, v_peso)
        on conflict (atleta_id, tipo, fecha) do update set valor_puesto = excluded.valor_puesto;
      end if;
    end if;
  end loop;

  update public.integraciones set salud_ultimo = now() where atleta_id = v_atleta;
  return jsonb_build_object('ok', true, 'dias', n_dias, 'habitos', n_habitos, 'pesos', n_pesos);
end $$;

create or replace function public.salud_diaria_de(p_atleta uuid, p_desde date default null, p_hasta date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_desde date := coalesce(p_desde, (now() at time zone 'Europe/Madrid')::date - 13);
        v_hasta date := coalesce(p_hasta, (now() at time zone 'Europe/Madrid')::date + 1);
        i public.integraciones;
begin
  if p_atleta is null or not (public.es_coach() or p_atleta = public.mi_atleta_id()) then
    return jsonb_build_object('conectada', false, 'ultimo', null, 'dias', '[]'::jsonb);
  end if;
  -- (sin tope: un día por fila; la descarga de sus datos pide todo)
  select * into i from public.integraciones where atleta_id = p_atleta;
  return jsonb_build_object('conectada', coalesce(i.salud_huella is not null, false), 'ultimo', i.salud_ultimo,
    'dias', coalesce((select jsonb_agg(jsonb_build_object('fecha', s.fecha, 'pasos', s.pasos, 'sueno_min', s.sueno_min, 'fc_reposo', s.fc_reposo,
                       'hrv', s.hrv, 'peso_kg', s.peso_kg, 'vo2max', s.vo2max, 'ciclo_dia', s.ciclo_dia, 'menopausia', s.menopausia) order by s.fecha desc)
                     from public.salud_diaria s where s.atleta_id = p_atleta and s.fecha between v_desde and v_hasta), '[]'::jsonb));
end $$;

-- Quien desactiva «Perimenopausia y menopausia» en la app: se borra (lo demás de Salud se queda)
create or replace function public.menopausia_olvidar() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_atleta uuid := public.mi_atleta_id(); n int;
begin
  if v_atleta is null then return 0; end if;
  update public.salud_diaria set menopausia = null where atleta_id = v_atleta and menopausia is not null;
  get diagnostics n = row_count;
  return n;
end $$;
comment on function public.menopausia_olvidar() is '(132) Borra la perimenopausia o la menopausia de quien lo desactiva en la app.';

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
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (132)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
