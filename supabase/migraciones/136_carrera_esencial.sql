-- =====================================================================
-- FBE Equipo, migración 136: la carrera de quien va por su cuenta (FBE Esencial) y la petición de un plan de carrera
-- en FBE Equipo
--
-- Por qué (1.0.5, punto 9; Pelayo, 16/12/2026, 14:18: «9 (después del lanzamiento): 5 y 10 km; 2 días a la semana; en los
-- dos planes»; 14:35: también en FBE Equipo, opción a, «el atleta pide el plan desde la app y le llega a Pelayo para
-- aceptarlo con el asistente de carrera que ya existe»):
--   * FBE Esencial: el atleta prepara él mismo un plan de 5 o 10 km (la app lo propone con las reglas del asistente del
--     coach) y lo guarda: carrera_esencial_empezar() pone sus semanas (carrera_semanas), su carrera (carrera_eventos), su
--     plan (carrera_atleta) y le enciende la carrera (atletas.carrera). carrera_esencial_dejar() lo quita. Sus salidas no
--     se meten en su semana de fuerza sin hacer (no cuentan como «sesiones que te faltan» ni cambian el cierre de su
--     semana): al acabar una, carrera_esencial_apuntar() la apunta ya hecha en la semana de fuerza en la que cae hoy.
--     (A quien va por su cuenta no le toca carrera_al_dia(): no tiene objetivo de días por semana en su ficha.)
--   * FBE Equipo: carrera_peticiones. El atleta pide el plan (carrera_pedir_plan(); una pendiente como mucho) y la puede
--     anular; a Pelayo le llega un aviso. Pelayo la acepta (y entonces le enciende la carrera y prepara el plan con el
--     asistente) o no (carrera_peticion_resolver()); al atleta le llega un aviso.
--   * carrera_136(): no hace nada; la app la llama para saber que la base ya tiene esto.
-- Todo sale apagado en la app hasta después del lanzamiento (lo enciende Pelayo).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 135 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual, sin esto.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 136 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 136 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 136;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 135) then  -- (2) la anterior
    raise exception 'Falta la migración 135 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. FBE Equipo: las peticiones de un plan de carrera
-- ---------------------------------------------------------------------
create table if not exists public.carrera_peticiones (
  id            uuid primary key default gen_random_uuid(),
  atleta_id     uuid not null references public.atletas(id) on delete cascade,
  distancia_km  numeric(4,1) not null check (distancia_km in (5, 10)),
  fecha         date,                                                  -- la de su carrera (si no, la propone Pelayo)
  dias          smallint not null default 2 check (dias between 2 and 6),
  km_ahora      numeric(5,1) check (km_ahora between 0 and 200),
  larga_km      numeric(4,1) check (larga_km between 0 and 60),
  nivel         text check (nivel in ('empieza', 'intermedio', 'avanzado')),
  nota          text check (char_length(nota) between 1 and 500),
  estado        text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada', 'anulada')),
  respuesta     text check (char_length(respuesta) between 1 and 500),
  creada_en     timestamptz not null default now(),
  resuelta_en   timestamptz
);
comment on table public.carrera_peticiones is 'FBE Equipo: el atleta pide un plan de carrera de 5 o 10 km; Pelayo lo acepta (y lo prepara con el asistente) o no.';
create unique index if not exists carrera_peticiones_una on public.carrera_peticiones (atleta_id) where estado = 'pendiente';
create index if not exists carrera_peticiones_atleta on public.carrera_peticiones (atleta_id, creada_en desc);
alter table public.carrera_peticiones enable row level security;
drop policy if exists coach_todo on public.carrera_peticiones;
create policy coach_todo on public.carrera_peticiones for all to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists atleta_ver on public.carrera_peticiones;
create policy atleta_ver on public.carrera_peticiones for select to authenticated using (atleta_id = public.mi_atleta_id());
grant select, insert, update, delete on public.carrera_peticiones to authenticated;
revoke all on public.carrera_peticiones from anon;

-- Pedir el plan (el atleta de FBE Equipo, para sí mismo). p: { km, fecha?, dias, km_ahora?, larga_km?, nivel?, nota? } → la
-- petición (como JSON)
create or replace function public.carrera_pedir_plan(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_at public.atletas;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_km numeric; v_fecha date; v_dias integer; v_ka numeric; v_la numeric;
  v_nivel text := nullif(btrim(coalesce(p ->> 'nivel', '')), '');
  v_nota text := nullif(btrim(coalesce(p ->> 'nota', '')), '');
  r public.carrera_peticiones;
  v_coach uuid;
begin
  if v_id is null then raise exception 'Solo los atletas piden un plan de carrera' using errcode = '42501'; end if;
  select * into v_at from public.atletas where id = v_id;
  if v_at.modalidad <> 'seguimiento' then raise exception 'Solo para quien lleva seguimiento (FBE Equipo)' using errcode = '22023'; end if;
  if v_at.estado = 'baja' or v_at.entrenamiento is false then raise exception 'Tu plan no lleva entrenamiento' using errcode = '22023'; end if;
  if coalesce(v_at.carrera, false) then raise exception 'Ya tienes plan de carrera: háblalo con tu coach' using errcode = '22023'; end if;
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'Petición no válida' using errcode = '22023'; end if;
  begin
    v_km := (p ->> 'km')::numeric; v_fecha := (p ->> 'fecha')::date; v_dias := coalesce((p ->> 'dias')::integer, 2);
    v_ka := (p ->> 'km_ahora')::numeric; v_la := (p ->> 'larga_km')::numeric;
  exception when others then raise exception 'Petición no válida' using errcode = '22023';
  end;
  if v_km is null or v_km not in (5, 10) then raise exception 'Elige 5 o 10 km' using errcode = '22023'; end if;
  if v_fecha is not null and v_fecha < v_hoy + 7 then raise exception 'La carrera, como pronto dentro de una semana' using errcode = '22023'; end if;
  if v_dias not between 2 and 6 then raise exception 'Los días de correr, de 2 a 6' using errcode = '22023'; end if;
  if v_nota is not null and not public.texto_visible(v_nota) then v_nota := null; end if;
  begin
    insert into public.carrera_peticiones (atleta_id, distancia_km, fecha, dias, km_ahora, larga_km, nivel, nota)
    values (v_id, v_km, v_fecha, v_dias, v_ka, v_la, v_nivel, left(v_nota, 500))
    returning * into r;
  exception
    when unique_violation then raise exception 'Ya tienes una petición pendiente' using errcode = '22023';
    when check_violation then raise exception 'Revisa los datos de tu petición' using errcode = '22023';
  end;
  -- A Pelayo, un aviso (como el de un mensaje: lo lleva a Atletas)
  select id into v_coach from public.perfiles where rol = 'coach' order by creado_en limit 1;
  perform fbe_privado.notificar(v_coach, 'mensaje', 'Petición de plan de carrera',
    coalesce(fbe_privado.linea(v_at.nombre, 60), 'Un atleta') || ' te pide un plan de ' || v_km::integer || ' km',
    '#atletas', 'carrera-peticion:' || r.id::text);
  return to_jsonb(r);
end $$;

-- Anular la suya, si sigue pendiente
create or replace function public.carrera_peticion_anular(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.carrera_peticiones set estado = 'anulada', resuelta_en = now()
  where id = p_id and atleta_id = public.mi_atleta_id() and estado = 'pendiente';
  return found;
end $$;

-- El coach la acepta (y le enciende la carrera) o no. p_estado: 'aceptada' o 'rechazada'
create or replace function public.carrera_peticion_resolver(p_id uuid, p_estado text, p_respuesta text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.carrera_peticiones;
  v_perfil uuid;
  v_txt text := nullif(btrim(coalesce(p_respuesta, '')), '');
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  if p_estado is null or p_estado not in ('aceptada', 'rechazada') then raise exception 'Acepta o no la petición' using errcode = '22023'; end if;
  if v_txt is not null and not public.texto_visible(v_txt) then v_txt := null; end if;
  update public.carrera_peticiones set estado = p_estado, respuesta = left(v_txt, 500), resuelta_en = now()
  where id = p_id and estado = 'pendiente' returning * into r;
  if not found then raise exception 'Esa petición ya no está pendiente' using errcode = '22023'; end if;
  if p_estado = 'aceptada' then update public.atletas set carrera = true where id = r.atleta_id and not coalesce(carrera, false); end if;
  select perfil_id into v_perfil from public.atletas where id = r.atleta_id;
  perform fbe_privado.notificar(v_perfil, 'respuesta',
    case when p_estado = 'aceptada' then 'Tu plan de carrera' else 'Tu petición de carrera' end,
    case when p_estado = 'aceptada' then 'Pelayo ha aceptado tu petición: tu plan, en «Tu carrera»' else coalesce(fbe_privado.linea(v_txt, 160), 'Pelayo no ha aceptado tu petición') end,
    '#hoy', 'carrera-peticion-resuelta:' || r.id::text);
  return to_jsonb(r);
end $$;

-- ---------------------------------------------------------------------
-- 2. FBE Esencial: su plan de carrera, por su cuenta
-- ---------------------------------------------------------------------
-- Quién llama: su ficha, si va por su cuenta, está activo y su plan lleva entrenamiento
create or replace function fbe_privado.carrera_esencial_atleta() returns public.atletas
language plpgsql stable security definer set search_path = '' as $$
declare
  v_at public.atletas;
begin
  select * into v_at from public.atletas where id = public.mi_atleta_id();
  if not found then raise exception 'No hay atleta' using errcode = '42501'; end if;
  if v_at.modalidad <> 'por_su_cuenta' then raise exception 'Solo para quien va por su cuenta (FBE Esencial)' using errcode = '22023'; end if;
  if v_at.estado <> 'activo' or v_at.entrenamiento is false then raise exception 'Tu cuenta no está activa' using errcode = '22023'; end if;
  return v_at;
end $$;

-- Empezar (o cambiar) su plan. p: { km (5 o 10), fecha, nombre, inicio (un lunes, desde esta semana), prudente, fases,
-- semanas: [{ lunes, etiqueta, km_min, km_max, clave, sesiones }] } (lo que propone la app: logica/carrera-esencial.js).
-- Lo que tenía desde esta semana (semanas y carreras por venir) se sustituye.
create or replace function public.carrera_esencial_empezar(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_at public.atletas := fbe_privado.carrera_esencial_atleta();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := fbe_privado.lunes_de((now() at time zone 'Europe/Madrid')::date);
  v_km numeric; v_fecha date; v_inicio date; v_prudente boolean;
  v_nombre text := left(btrim(coalesce(p ->> 'nombre', '')), 80);
  v_semanas jsonb := p -> 'semanas';
  v_n integer;
  v_i integer := 0;
  v_s jsonb;
begin
  if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(v_semanas) is distinct from 'array' then
    raise exception 'Plan no válido' using errcode = '22023';
  end if;
  begin
    v_km := (p ->> 'km')::numeric; v_fecha := (p ->> 'fecha')::date; v_inicio := (p ->> 'inicio')::date;
    v_prudente := coalesce((p ->> 'prudente')::boolean, false);
  exception when others then raise exception 'Plan no válido' using errcode = '22023';
  end;
  if v_km is null or v_km not in (5, 10) then raise exception 'Elige 5 o 10 km' using errcode = '22023'; end if;
  if v_fecha is null or v_fecha <= v_hoy then raise exception 'La carrera tiene que ser más adelante' using errcode = '22023'; end if;
  if v_inicio is null or extract(isodow from v_inicio) <> 1 or v_inicio < v_lunes or v_inicio > fbe_privado.lunes_de(v_fecha) then
    raise exception 'El plan empieza un lunes, desde esta semana' using errcode = '22023';
  end if;
  v_n := jsonb_array_length(v_semanas);
  if v_n < 1 or v_n > 24 or v_inicio + 7 * (v_n - 1) <> fbe_privado.lunes_de(v_fecha) then
    raise exception 'El plan, de 1 a 24 semanas seguidas hasta la de la carrera' using errcode = '22023';
  end if;
  for v_s in select value from jsonb_array_elements(v_semanas) loop
    if jsonb_typeof(v_s) is distinct from 'object' or (v_s ->> 'lunes') is distinct from to_char(v_inicio + 7 * v_i, 'YYYY-MM-DD')
       or jsonb_typeof(v_s -> 'sesiones') is distinct from 'array'
       or (select count(*) from jsonb_array_elements(v_s -> 'sesiones') x where x ->> 'tipo' is distinct from 'descanso') > 2
       or (select count(*) from jsonb_array_elements(v_s -> 'sesiones') x where x ->> 'tipo' = 'carrera') > (case when v_i = v_n - 1 then 1 else 0 end)
       or coalesce((v_s ->> 'km_max')::numeric, 0) > 60 then
      raise exception 'El plan no vale: como mucho 2 salidas y 60 km por semana, y la carrera en la última' using errcode = '22023';
    end if;
    v_i := v_i + 1;
  end loop;
  if v_nombre = '' or not public.texto_visible(v_nombre) then v_nombre := 'Tu ' || v_km::integer || ' km'; end if;
  perform pg_advisory_xact_lock(hashtext('fbe-carrera-esencial:' || v_at.id::text));

  begin
    delete from public.carrera_semanas where atleta_id = v_at.id and lunes >= v_lunes;
    insert into public.carrera_semanas (atleta_id, lunes, etiqueta, km_min, km_max, clave, nota, sesiones)
    select v_at.id, (x ->> 'lunes')::date, nullif(x ->> 'etiqueta', ''), (x ->> 'km_min')::numeric, (x ->> 'km_max')::numeric,
      nullif(x ->> 'clave', ''), nullif(x ->> 'nota', ''), coalesce(x -> 'sesiones', '[]'::jsonb)
    from jsonb_array_elements(v_semanas) x;
    delete from public.carrera_eventos where atleta_id = v_at.id and fecha >= v_hoy;
    insert into public.carrera_eventos (atleta_id, nombre, fecha, distancia_km, prioridad, decision)
    values (v_at.id, v_nombre, v_fecha, v_km, 'A', 'va');
    insert into public.carrera_atleta as c (atleta_id, plan_nombre, plan_inicio, fases, ventanas, prudente)
    values (v_at.id, v_nombre, v_inicio, p -> 'fases', 2, v_prudente)
    on conflict (atleta_id) do update set plan_nombre = excluded.plan_nombre, plan_inicio = excluded.plan_inicio,
      fases = excluded.fases, ventanas = excluded.ventanas, prudente = excluded.prudente;
  exception
    when check_violation or not_null_violation or invalid_text_representation or datetime_field_overflow or numeric_value_out_of_range then
      raise exception 'El plan no vale: vuelve a prepararlo' using errcode = '22023';
  end;
  update public.atletas set carrera = true where id = v_at.id and not coalesce(carrera, false);
  return jsonb_build_object('semanas', v_n, 'inicio', v_inicio, 'fecha', v_fecha);
end $$;

-- Dejarlo: se quitan las semanas desde esta y las carreras por venir, y se apaga su carrera. Lo corrido se queda.
create or replace function public.carrera_esencial_dejar()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_at public.atletas := fbe_privado.carrera_esencial_atleta();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_semanas integer;
begin
  perform pg_advisory_xact_lock(hashtext('fbe-carrera-esencial:' || v_at.id::text));
  delete from public.carrera_semanas where atleta_id = v_at.id and lunes >= fbe_privado.lunes_de(v_hoy);
  get diagnostics v_semanas = row_count;
  delete from public.carrera_eventos where atleta_id = v_at.id and fecha >= v_hoy;
  update public.carrera_atleta set plan_nombre = null, plan_inicio = null, fases = null where atleta_id = v_at.id;
  update public.atletas set carrera = false where id = v_at.id;
  return jsonb_build_object('semanas', v_semanas);
end $$;

-- Apuntar una salida hecha hoy: la de su plan de esta semana en el sitio p_i (empezando en 0), con lo que ha corrido
-- (p_hecho, como cardio_hecho). Va, ya hecha, a su semana de fuerza en la que cae hoy (la del plan en marcha). Una vez por
-- salida y semana. Sin su consentimiento de salud, el pulso, el dolor y el semáforo no se guardan (como 056).
create or replace function public.carrera_esencial_apuntar(p_i integer, p_hecho jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_at public.atletas := fbe_privado.carrera_esencial_atleta();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := fbe_privado.lunes_de((now() at time zone 'Europe/Madrid')::date);
  v_plan jsonb;
  v_it jsonb;
  v_nombre text;
  v_cardio jsonb;
  v_hecho jsonb := p_hecho;
  w public.semanas;
  v_orden integer;
  v_id uuid;
begin
  if not coalesce(v_at.carrera, false) then raise exception 'No tienes plan de carrera' using errcode = '22023'; end if;
  select sesiones into v_plan from public.carrera_semanas where atleta_id = v_at.id and lunes = v_lunes;
  if jsonb_typeof(v_plan) is distinct from 'array' or p_i is null or p_i < 0 or p_i >= jsonb_array_length(v_plan) then
    raise exception 'Esa salida no está en tu plan de esta semana' using errcode = '22023';
  end if;
  v_it := v_plan -> p_i;
  if v_it ->> 'tipo' = 'descanso' or not public.carrera_sesion_plan_valida(v_it) then
    raise exception 'Esa salida no está en tu plan de esta semana' using errcode = '22023';
  end if;
  -- (el nombre, como tituloSalida de la app)
  v_nombre := left(coalesce(nullif(v_it ->> 'titulo', ''), case v_it ->> 'tipo' when 'larga' then 'Tirada larga'
    when 'calidad' then 'Carrera de calidad' else 'Rodaje suave' end), 60);
  if jsonb_typeof(v_hecho) is distinct from 'object' or v_hecho ->> 'modalidad' is distinct from 'carrera'
     or not coalesce(public.cardio_hecho_valido(v_hecho), false) then
    raise exception 'Lo que has corrido no es válido' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('fbe-carrera-esencial:' || v_at.id::text));
  -- (una vez por salida: si dos salidas de la semana se llaman igual, caben dos con ese nombre)
  if (select count(*) from public.sesiones s join public.semanas x on x.id = s.semana_id join public.bloques b on b.id = x.bloque_id
      where b.atleta_id = v_at.id and not b.es_plantilla and s.completada and s.nombre = v_nombre
        and s.fecha_realizada between v_lunes and v_lunes + 6 and fbe_privado.es_carrera(s.tipo, s.cardio))
     >= (select count(*) from jsonb_array_elements(v_plan) e
         where e ->> 'tipo' is distinct from 'descanso'
           and left(coalesce(nullif(e ->> 'titulo', ''), case e ->> 'tipo' when 'larga' then 'Tirada larga'
             when 'calidad' then 'Carrera de calidad' else 'Rodaje suave' end), 60) = v_nombre) then
    raise exception 'Esa salida ya está apuntada esta semana' using errcode = '22023';
  end if;
  -- Su semana de fuerza en la que cae hoy (la del plan en marcha, si hay varias)
  select x.* into w from public.semanas x join public.bloques b on b.id = x.bloque_id
  where b.atleta_id = v_at.id and not b.es_plantilla and x.fecha_inicio is not null and v_hoy between x.fecha_inicio and x.fecha_inicio + 6
  order by (b.estado in ('activo', 'ajustado')) desc, b.fecha_inicio desc nulls last, x.numero desc limit 1;
  if not found then
    raise exception 'Para apuntar tus salidas, tu plan de fuerza tiene que estar en marcha esta semana.' using errcode = '22023';
  end if;
  if v_hecho ?| array['fc_media', 'fc_max', 'dolor', 'semaforo'] and not public.consentimiento_salud_de_semana(w.id) then
    v_hecho := v_hecho - 'fc_media' - 'fc_max' - 'dolor' - 'semaforo';
  end if;
  v_cardio := jsonb_build_object('modalidad', 'carrera') || (v_it - 'titulo' - 'dia');
  if not coalesce(public.cardio_pauta_valida(v_cardio, true), false) then v_cardio := null; end if;
  select coalesce(max(orden), 0) + 1 into v_orden from public.sesiones where semana_id = w.id;
  insert into public.sesiones (semana_id, orden, nombre, tipo, cardio, completada, fecha_realizada, cardio_hecho, duracion_min)
  values (w.id, v_orden, v_nombre, 'cardio', v_cardio, true, v_hoy, v_hecho, (v_hecho ->> 'minutos')::integer)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.carrera_136() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 3. Permisos (como en la 135)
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


insert into public.fbe_migraciones (numero) values (136)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
