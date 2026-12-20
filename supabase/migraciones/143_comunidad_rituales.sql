-- =====================================================================
-- FBE Equipo, migración 143: la comunidad, tanda B2 (segunda parte): rituales, gracias, bingo, quedadas que se repiten, el pulso,
-- publicar para un grupo y las horas del equipo
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas» a las 15:52, de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38:
-- «Ponte de momento con la uno y la 2»; el estado, en «claude/comunidad-1219-estado.md»):
--   * (n.º 7 y 10) La pregunta del día (comunidad_dia_preguntas, comunidad_dia_respuestas): los lunes, «¿Cuál es tu objetivo de
--     esta semana?»; los viernes, «¿Cuál ha sido tu victoria de la semana?» (los rituales, puestos una vez); el resto de días, si
--     el coach lo enciende, una pregunta ligera de una lista. El coach puede poner la suya para un día. Respuestas de una línea.
--   * (n.º 30) Gracias públicas (comunidad_gracias): «Gracias a Lucía por…». Le llega un aviso; se ven las de esta semana y la pasada.
--   * (n.º 17) El bingo del mes: nueve casillas que se marcan solas con lo que ya hace cada uno (no hay nada que apuntar a mano).
--   * (n.º 35) Quedadas que se repiten: el coach repite un evento cada semana (comunidad_eventos.serie_id) y puede cancelar las que quedan.
--   * (n.º 41) El pulso del equipo: una pregunta al mes de 1 a 5. Solo se guardan los recuentos (comunidad_pulso), no quién contestó
--     qué; aparte, quién ya ha contestado ese mes (comunidad_pulso_hecho), para no contestar dos veces. El coach ve la media con 3 o más.
--   * (n.º 42) Publicar para un grupo (comunidad_posts.para_grupo): un aviso, una encuesta o un momento del coach solo para los
--     corredores, los nuevos (entraron hace menos de 30 días) o quienes van por su cuenta (FBE Esencial). Los demás no lo ven ni les avisa.
--   * (n.º 25 y 44) Las horas del equipo: cuándo entrena (para el atleta) y cuándo está en el muro (para el coach). Solo recuentos de 28
--     días, sin nombres, con 3 personas o más. En lo de entrenar no cuenta quien ha elegido no salir en el ranking.
--   * comunidad_salir() y comunidad_mis_datos_143() con lo nuevo; comunidad_143(): la app sabe que la base ya lo tiene.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 142 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 143 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 143 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 143;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 142) then  -- (2) la anterior
    raise exception 'Falta la migración 142 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La pregunta del día y los rituales de la semana
-- ---------------------------------------------------------------------
-- (los ajustes del coach: los rituales, de entrada encendidos; la pregunta ligera y el pulso, apagados hasta que él quiera)
alter table public.comunidad_ajustes add column if not exists rituales boolean not null default true;
alter table public.comunidad_ajustes add column if not exists pregunta_dia boolean not null default false;
alter table public.comunidad_ajustes add column if not exists pulso boolean not null default false;

create table if not exists public.comunidad_dia_preguntas (
  dia         date primary key,
  pregunta    text not null check (char_length(btrim(pregunta)) between 5 and 140),
  creado_por  uuid references public.perfiles(id) on delete set null,
  creado_en   timestamptz not null default now()
);
alter table public.comunidad_dia_preguntas enable row level security;

create table if not exists public.comunidad_dia_respuestas (
  dia        date not null,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  pregunta   text not null,   -- la de ese día, tal como salió (para «Descargar mis datos»)
  texto      text not null check (char_length(btrim(texto)) between 1 and 80),
  creado_en  timestamptz not null default now(),
  primary key (dia, perfil_id)
);
create index if not exists comunidad_dia_respuestas_perfil on public.comunidad_dia_respuestas (perfil_id);
alter table public.comunidad_dia_respuestas enable row level security;

-- Las preguntas ligeras (las mismas que enseña la app: logica/pregunta-dia.js), una por día y en orden
create or replace function fbe_privado.comunidad_pregunta_ligera(p_dia date) returns text
language sql immutable set search_path = '' as $$
  select (array[
    '¿Cuál es tu ejercicio favorito?', '¿Qué canción te pone a tope para entrenar?', '¿Mañana, tarde o noche: cuándo entrenas mejor?',
    '¿Qué ejercicio te costaba al principio y ahora te sale?', '¿Qué te hizo empezar a entrenar?', '¿Un consejo para quien empieza?',
    '¿Qué ejercicio no te gusta pero haces igual?', '¿Qué es lo que más te gusta de tu gimnasio?', '¿Un pódcast o una lista para entrenar?',
    '¿Qué te ayuda a no saltarte una sesión?', '¿Tu mejor momento entrenando este año?', '¿Qué deporte te gustaría probar?',
    '¿Qué haces para descansar bien?', '¿Un truco para organizar las comidas de la semana?', '¿Qué ejercicio quieres dominar este año?',
    '¿Entrenas con música, con pódcast o en silencio?', '¿Qué te dirías a ti hace un año?', '¿Qué es lo primero que haces al llegar al gimnasio?',
    '¿Qué te motiva los días que no te apetece?', '¿Qué llevas siempre en la bolsa del gimnasio?', '¿Qué meta pequeña tienes para este mes?',
    '¿Qué movilidad o estiramiento no te saltas?', '¿Qué has aprendido de tu técnica últimamente?', '¿Una receta fácil que repites?',
    '¿Cuál es tu día favorito para entrenar?', '¿Qué celebras de esta semana?', '¿Con quién te gustaría entrenar un día?',
    '¿Qué hábito pequeño te ha cambiado más?', '¿Qué te gustaría aprender del equipo?', '¿Cómo te premias después de una buena semana?'
  ])[((p_dia - date '2026-01-05') % 30 + 30) % 30 + 1]
$$;

-- La pregunta de un día: la que haya puesto el coach; si no, los lunes y los viernes la del ritual (con los rituales encendidos)
-- y, con la pregunta del día encendida, una ligera el resto de días. tipo: 'coach' | 'lunes' | 'viernes' | 'ligera' (o nada)
create or replace function fbe_privado.comunidad_pregunta_de(p_dia date, out pregunta text, out tipo text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_rituales boolean;
  v_ligera boolean;
begin
  select q.pregunta into pregunta from public.comunidad_dia_preguntas q where q.dia = p_dia;
  if pregunta is not null then tipo := 'coach'; return; end if;
  select a.rituales, a.pregunta_dia into v_rituales, v_ligera from public.comunidad_ajustes a where a.id;
  if coalesce(v_rituales, true) and extract(isodow from p_dia) = 1 then
    pregunta := '¿Cuál es tu objetivo de esta semana?'; tipo := 'lunes';
  elsif coalesce(v_rituales, true) and extract(isodow from p_dia) = 5 then
    pregunta := '¿Cuál ha sido tu victoria de la semana?'; tipo := 'viernes';
  elsif coalesce(v_ligera, false) then
    pregunta := fbe_privado.comunidad_pregunta_ligera(p_dia); tipo := 'ligera';
  end if;
end $$;

-- La de hoy, con sus respuestas (las de quien ves): { dia, pregunta, tipo, respuestas: [{ perfil_id, texto, creado_en, yo }],
-- objetivo_lunes } (el viernes, lo que contestaste el lunes). Sin pregunta hoy, null
create or replace function public.comunidad_pregunta_dia() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  q record;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  select * into q from fbe_privado.comunidad_pregunta_de(v_hoy);
  if q.pregunta is null then return null; end if;
  return jsonb_build_object('dia', v_hoy, 'pregunta', q.pregunta, 'tipo', q.tipo,
    'respuestas', coalesce((select jsonb_agg(jsonb_build_object('perfil_id', r.perfil_id, 'texto', r.texto, 'creado_en', r.creado_en, 'yo', r.perfil_id = v_uid)
                                             order by r.creado_en)
                            from public.comunidad_dia_respuestas r
                            where r.dia = v_hoy and (r.perfil_id = v_uid or public.comunidad_autor_visible(r.perfil_id))), '[]'::jsonb),
    'objetivo_lunes', case when q.tipo = 'viernes' then (select r.texto from public.comunidad_dia_respuestas r where r.dia = v_hoy - 4 and r.perfil_id = v_uid
                                                          and (select x.tipo from fbe_privado.comunidad_pregunta_de(v_hoy - 4) x) = 'lunes') end);
end $$;

-- Contestar (o cambiar la respuesta) la de hoy; vacío, la quita. Una línea, como mucho 80 letras
create or replace function public.comunidad_pregunta_responder(p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_t text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
  v_pregunta text;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select q.pregunta into v_pregunta from fbe_privado.comunidad_pregunta_de(v_hoy) q;
  if v_pregunta is null then raise exception 'Hoy no hay pregunta del día' using errcode = '22023'; end if;
  if v_t = '' then delete from public.comunidad_dia_respuestas where dia = v_hoy and perfil_id = v_uid; return; end if;
  if char_length(v_t) > 80 then raise exception 'La respuesta, en una línea: como mucho 80 letras' using errcode = '22023'; end if;
  if fbe_privado.comunidad_moderar_entrada(v_uid, false, v_t) then raise exception 'Hay palabras que no van en el equipo' using errcode = '22023'; end if;
  insert into public.comunidad_dia_respuestas (dia, perfil_id, pregunta, texto) values (v_hoy, v_uid, v_pregunta, v_t)
  on conflict (dia, perfil_id) do update set texto = excluded.texto, pregunta = excluded.pregunta, creado_en = now();
end $$;

-- El coach quita la respuesta de alguien (la de hoy o la de otro día)
create or replace function public.comunidad_pregunta_quitar(p_dia date, p_perfil uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  delete from public.comunidad_dia_respuestas where dia = p_dia and perfil_id = p_perfil;
end $$;

-- El coach pone su pregunta para un día (de hoy a dos meses); vacía, vuelve la de siempre
create or replace function public.comunidad_pregunta_poner(p_dia date, p_pregunta text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := fbe_privado.comunidad_hoy();
  v_t text := btrim(regexp_replace(coalesce(p_pregunta, ''), '\s+', ' ', 'g'));
begin
  if not public.es_coach() then raise exception 'Solo el coach pone la pregunta del día' using errcode = '42501'; end if;
  if p_dia is null or p_dia < v_hoy or p_dia > v_hoy + 60 then raise exception 'Para un día entre hoy y dentro de dos meses' using errcode = '22023'; end if;
  if v_t = '' then delete from public.comunidad_dia_preguntas where dia = p_dia; return; end if;
  if char_length(v_t) not between 5 and 140 then raise exception 'La pregunta, entre 5 y 140 letras' using errcode = '22023'; end if;
  insert into public.comunidad_dia_preguntas (dia, pregunta, creado_por) values (p_dia, v_t, auth.uid())
  on conflict (dia) do update set pregunta = excluded.pregunta, creado_por = excluded.creado_por, creado_en = now();
end $$;

-- Para el coach: los ajustes y las preguntas de los próximos 14 días { rituales, pregunta_dia, pulso, dias: [{ dia, pregunta, tipo }] }
create or replace function public.comunidad_rituales() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoy date := fbe_privado.comunidad_hoy();
  a record;
begin
  if not public.es_coach() then return null; end if;
  select coalesce(x.rituales, true) as rituales, coalesce(x.pregunta_dia, false) as pregunta_dia, coalesce(x.pulso, false) as pulso
  into a from public.comunidad_ajustes x where x.id;
  return jsonb_build_object('rituales', coalesce(a.rituales, true), 'pregunta_dia', coalesce(a.pregunta_dia, false), 'pulso', coalesce(a.pulso, false),
    'dias', (select jsonb_agg(jsonb_build_object('dia', g.d::date, 'pregunta', q.pregunta, 'tipo', q.tipo) order by g.d)
             from generate_series(v_hoy::timestamp, (v_hoy + 13)::timestamp, interval '1 day') g(d)
             cross join lateral fbe_privado.comunidad_pregunta_de(g.d::date) q));
end $$;

-- El coach enciende o apaga los rituales, la pregunta ligera y el pulso (lo que llega en null no cambia)
create or replace function public.comunidad_ajustes_143(p_rituales boolean default null, p_pregunta_dia boolean default null, p_pulso boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  update public.comunidad_ajustes set rituales = coalesce(p_rituales, rituales), pregunta_dia = coalesce(p_pregunta_dia, pregunta_dia),
    pulso = coalesce(p_pulso, pulso) where id;
end $$;

-- ---------------------------------------------------------------------
-- 2. Gracias públicas
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_gracias (
  id         uuid primary key default gen_random_uuid(),
  de         uuid not null references public.perfiles(id) on delete cascade,
  para       uuid not null references public.perfiles(id) on delete cascade,
  texto      text not null check (char_length(btrim(texto)) between 3 and 140),
  creado_en  timestamptz not null default now(),
  check (de <> para)
);
create index if not exists comunidad_gracias_creado on public.comunidad_gracias (creado_en desc);
create index if not exists comunidad_gracias_de on public.comunidad_gracias (de);
create index if not exists comunidad_gracias_para on public.comunidad_gracias (para);
alter table public.comunidad_gracias enable row level security;

-- Dar las gracias a alguien del equipo (o al coach). Hasta 5 al día. A quien las recibe le llega un aviso
create or replace function public.comunidad_dar_gracias(p_para uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_t text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_para is null or p_para = v_uid then raise exception 'Elige a quién le das las gracias' using errcode = '22023'; end if;
  if not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p_para)
     and not exists (select 1 from public.perfiles p where p.id = p_para and p.rol = 'coach') then
    raise exception 'Esa persona no está en el equipo' using errcode = '22023';
  end if;
  if fbe_privado.comunidad_hay_bloqueo(v_uid, p_para) then raise exception 'Esa persona no está en el equipo' using errcode = '22023'; end if;
  if char_length(v_t) not between 3 and 140 then raise exception 'Cuenta por qué, entre 3 y 140 letras' using errcode = '22023'; end if;
  if fbe_privado.comunidad_moderar_entrada(v_uid, false, v_t) then raise exception 'Hay palabras que no van en el equipo' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('comunidad_gracias:' || v_uid::text));
  if (select count(*) from public.comunidad_gracias g where g.de = v_uid and g.creado_en > now() - interval '1 day') >= 5 then
    raise exception 'Hoy ya has dado cinco veces las gracias: mañana, más' using errcode = '54000';
  end if;
  insert into public.comunidad_gracias (de, para, texto) values (v_uid, p_para, v_t) returning id into v_id;
  perform fbe_privado.notificar_seguro(p_para, 'comunidad', fbe_privado.comunidad_nombre(v_uid) || ' te da las gracias 🙏', left(v_t, 120), '#equipo', 'gracias-' || v_id);
  return v_id;
end $$;

-- Las de esta semana y la pasada (desde el lunes anterior): [{ id, de, para, texto, creado_en, mia, para_mi }]
create or replace function public.comunidad_gracias_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_desde timestamptz := ((fbe_privado.comunidad_lunes() - 7)::timestamp at time zone 'Europe/Madrid');
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'de', g.de, 'para', g.para, 'texto', g.texto, 'creado_en', g.creado_en,
                                                       'mia', g.de = v_uid, 'para_mi', g.para = v_uid) order by g.creado_en desc)
                   from public.comunidad_gracias g
                   where g.creado_en >= v_desde
                     and (g.de = v_uid or public.comunidad_autor_visible(g.de))
                     and (g.para = v_uid or public.comunidad_autor_visible(g.para))), '[]'::jsonb);
end $$;

-- Quitar unas gracias: quien las dio, o el coach
create or replace function public.comunidad_gracias_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  delete from public.comunidad_gracias g where g.id = p_id and (g.de = auth.uid() or public.es_coach());
  if not found then raise exception 'Eso ya no está (o no es tuyo)' using errcode = '22023'; end if;
  delete from public.notificaciones n where n.estado = 'pendiente' and n.clave = 'gracias-' || p_id;
end $$;

-- ---------------------------------------------------------------------
-- 3. El bingo del mes (las casillas se marcan solas)
-- ---------------------------------------------------------------------
-- Las nueve casillas (las mismas que enseña la app: logica/bingo.js), en el orden del cartón de ese mes
create or replace function fbe_privado.comunidad_bingo_casillas(p_mes date) returns text[]
language sql immutable set search_path = '' as $$
  select array_agg(c order by md5(c || to_char(p_mes, 'YYYY-MM')))
  from unnest(array['manana', 'semana', 'finde', 'animar', 'publicar', 'reaccionar', 'comentar', 'pregunta', 'gracias']) c
$$;

-- Cuántas líneas (filas, columnas y diagonales) tiene hechas un cartón
create or replace function fbe_privado.comunidad_bingo_lineas(p_orden text[], p_hechas text[]) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer
  from (values (1, 2, 3), (4, 5, 6), (7, 8, 9), (1, 4, 7), (2, 5, 8), (3, 6, 9), (1, 5, 9), (3, 5, 7)) l(a, b, c)
  where p_orden[l.a] = any (p_hechas) and p_orden[l.b] = any (p_hechas) and p_orden[l.c] = any (p_hechas)
$$;

-- Lo que lleva cada uno de los de dentro en un mes (hasta p_hasta): (perfil_id, casillas hechas)
create or replace function fbe_privado.comunidad_bingo_filas(p_desde date, p_hasta date)
returns table (perfil_id uuid, hechas text[])
language sql stable security definer set search_path = '' as $$
  with d as (
    select k.perfil_id, k.atleta_id from fbe_privado.comunidad_dentro k
  ), at as (
    select coalesce(array_agg(d.atleta_id), '{}') as a from d
  ), t as (
    select (p_desde::timestamp at time zone 'Europe/Madrid') as desde, ((p_hasta + 1)::timestamp at time zone 'Europe/Madrid') as hasta
  ), sem as (
    select distinct x.atleta_id from fbe_privado.comunidad_semanas_de((select at.a from at)) x
    where x.lunes <= p_hasta and x.lunes + 6 >= p_desde and x.previstas > 0 and x.hechas >= x.previstas
  ), fin as (
    select distinct v.atleta_id from fbe_privado.comunidad_sesiones_validas((select at.a from at)) v
    where v.fecha between p_desde and p_hasta and extract(isodow from v.fecha) in (6, 7)
  )
  select d.perfil_id, array_remove(array[
    case when exists (select 1 from public.series s, t where s.atleta_id = d.atleta_id and s.registrada_en >= t.desde and s.registrada_en < t.hasta
                      and extract(hour from s.registrada_en at time zone 'Europe/Madrid') < 10) then 'manana' end,
    case when exists (select 1 from sem where sem.atleta_id = d.atleta_id) then 'semana' end,
    case when exists (select 1 from fin where fin.atleta_id = d.atleta_id) then 'finde' end,
    case when (select count(distinct a.para) from public.comunidad_animos a, t where a.de = d.perfil_id and a.creado_en >= t.desde and a.creado_en < t.hasta) >= 3 then 'animar' end,
    case when exists (select 1 from public.comunidad_posts x, t where x.autor_id = d.perfil_id and not x.oculta and x.tipo <> 'aniversario'
                      and x.creado_en >= t.desde and x.creado_en < t.hasta) then 'publicar' end,
    case when (select count(*) from public.comunidad_reacciones r, t where r.autor_id = d.perfil_id and r.creado_en >= t.desde and r.creado_en < t.hasta) >= 5 then 'reaccionar' end,
    case when exists (select 1 from public.comunidad_comentarios k join public.comunidad_posts x on x.id = k.post_id, t
                      where k.autor_id = d.perfil_id and x.autor_id <> d.perfil_id and k.creado_en >= t.desde and k.creado_en < t.hasta) then 'comentar' end,
    case when exists (select 1 from public.comunidad_dia_respuestas r where r.perfil_id = d.perfil_id and r.dia between p_desde and p_hasta) then 'pregunta' end,
    case when exists (select 1 from public.comunidad_gracias g, t where g.de = d.perfil_id and g.creado_en >= t.desde and g.creado_en < t.hasta) then 'gracias' end
  ], null)
  from d
$$;

-- El cartón de este mes: { mes, hasta, orden: [9 casillas], hechas: [las tuyas] (null para el coach),
-- equipo: { personas, con_linea, con_bingo } (solo cuántos, sin nombres) }
create or replace function public.comunidad_bingo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_desde date := date_trunc('month', v_hoy::timestamp)::date;
  v_orden text[] := fbe_privado.comunidad_bingo_casillas(date_trunc('month', v_hoy::timestamp)::date);
  v_mias text[];
  v_personas integer := 0;
  v_lineas integer := 0;
  v_bingos integer := 0;
  f record;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  for f in select * from fbe_privado.comunidad_bingo_filas(v_desde, v_hoy) loop
    v_personas := v_personas + 1;
    if f.perfil_id = v_uid then v_mias := f.hechas; end if;
    if fbe_privado.comunidad_bingo_lineas(v_orden, f.hechas) > 0 then v_lineas := v_lineas + 1; end if;
    if cardinality(f.hechas) = 9 then v_bingos := v_bingos + 1; end if;
  end loop;
  return jsonb_build_object('mes', v_desde, 'hasta', (date_trunc('month', v_hoy::timestamp) + interval '1 month')::date - 1, 'orden', to_jsonb(v_orden),
    'hechas', case when public.es_coach() then null else to_jsonb(coalesce(v_mias, '{}')) end,
    'equipo', jsonb_build_object('personas', v_personas, 'con_linea', v_lineas, 'con_bingo', v_bingos));
end $$;

-- ---------------------------------------------------------------------
-- 4. Quedadas que se repiten
-- ---------------------------------------------------------------------
alter table public.comunidad_eventos add column if not exists serie_id uuid;
create index if not exists comunidad_eventos_serie on public.comunidad_eventos (serie_id) where serie_id is not null;

-- El coach repite un evento suyo cada semana, a la misma hora (de 1 a 12 semanas más). Devuelve cuántos ha puesto
create or replace function public.comunidad_evento_repetir(p_evento uuid, p_semanas integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  e public.comunidad_eventos;
  v_serie uuid := gen_random_uuid();
  v_cuando timestamptz;
  v_n integer := 0;
begin
  if not public.es_coach() then raise exception 'Solo el coach repite un evento' using errcode = '42501'; end if;
  if p_semanas is null or p_semanas not between 1 and 12 then raise exception 'Entre 1 y 12 semanas más' using errcode = '22023'; end if;
  select * into e from public.comunidad_eventos x where x.id = p_evento for update;
  if not found or e.cancelado_en is not null or e.creado_por is not null then raise exception 'Ese evento ya no está (o no es tuyo)' using errcode = '22023'; end if;
  if e.serie_id is not null then raise exception 'Ese evento ya se repite' using errcode = '22023'; end if;
  update public.comunidad_eventos set serie_id = v_serie where id = p_evento;
  for k in 1 .. p_semanas loop
    v_cuando := ((e.empieza_en at time zone 'Europe/Madrid') + make_interval(days => 7 * k)) at time zone 'Europe/Madrid';
    exit when v_cuando > now() + interval '1 year';
    insert into public.comunidad_eventos (titulo, empieza_en, lugar, descripcion, plazas, serie_id)
    values (e.titulo, v_cuando, e.lugar, e.descripcion, e.plazas, v_serie);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- Cancelar las que quedan de una serie (las que ya han pasado se quedan). A quien iba le llega el aviso de siempre
create or replace function public.comunidad_serie_cancelar(p_serie uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  update public.comunidad_eventos set cancelado_en = now() where serie_id = p_serie and cancelado_en is null and empieza_en > now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 5. El pulso del equipo (anónimo: solo recuentos)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_pulso (
  mes  date primary key check (extract(day from mes) = 1),
  n    integer[] not null default '{0,0,0,0,0}' check (cardinality(n) = 5)   -- cuántos han contestado 1, 2, 3, 4 y 5
);
alter table public.comunidad_pulso enable row level security;
create table if not exists public.comunidad_pulso_hecho (
  mes        date not null,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  primary key (mes, perfil_id)
);
create index if not exists comunidad_pulso_hecho_perfil on public.comunidad_pulso_hecho (perfil_id);
alter table public.comunidad_pulso_hecho enable row level security;

-- Contestar el de este mes (de 1 a 5), una vez. No se guarda qué contestó cada uno: solo se suma a su recuento
create or replace function public.comunidad_pulso_votar(p_nota integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_mes date := date_trunc('month', fbe_privado.comunidad_hoy()::timestamp)::date;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if not coalesce((select a.pulso from public.comunidad_ajustes a where a.id), false) then raise exception 'El pulso no está en marcha' using errcode = '22023'; end if;
  if p_nota is null or p_nota not between 1 and 5 then raise exception 'Del 1 al 5' using errcode = '22023'; end if;
  insert into public.comunidad_pulso_hecho (mes, perfil_id) values (v_mes, v_uid) on conflict do nothing;
  if not found then raise exception 'Este mes ya has contestado' using errcode = '22023'; end if;
  insert into public.comunidad_pulso (mes) values (v_mes) on conflict (mes) do nothing;
  update public.comunidad_pulso set n[p_nota] = n[p_nota] + 1 where mes = v_mes;
end $$;

-- El atleta: { activo, mes, hecho }. El coach: { activo, personas, meses: [{ mes, n, media, reparto }] } (de los últimos 6;
-- la media y el reparto, solo con 3 respuestas o más)
create or replace function public.comunidad_pulso_estado() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_mes date := date_trunc('month', fbe_privado.comunidad_hoy()::timestamp)::date;
  v_activo boolean := coalesce((select a.pulso from public.comunidad_ajustes a where a.id), false);
begin
  if v_uid is null then return null; end if;
  if public.es_coach() then
    return jsonb_build_object('activo', v_activo, 'personas', (select count(*) from fbe_privado.comunidad_dentro),
      'meses', coalesce((select jsonb_agg(jsonb_build_object('mes', x.mes, 'n', x.total,
                                          'media', case when x.total >= 3 then round((x.n[1] + 2 * x.n[2] + 3 * x.n[3] + 4 * x.n[4] + 5 * x.n[5])::numeric / x.total, 1) end,
                                          'reparto', case when x.total >= 3 then to_jsonb(x.n) end) order by x.mes desc)
                         from (select p.mes, p.n, (p.n[1] + p.n[2] + p.n[3] + p.n[4] + p.n[5]) as total from public.comunidad_pulso p
                               where p.mes > v_mes - interval '6 months' order by p.mes desc) x), '[]'::jsonb));
  end if;
  if not public.comunidad_soy_miembro() then return null; end if;
  return jsonb_build_object('activo', v_activo, 'mes', v_mes,
    'hecho', exists (select 1 from public.comunidad_pulso_hecho h where h.mes = v_mes and h.perfil_id = v_uid));
end $$;

-- ---------------------------------------------------------------------
-- 6. Publicar para un grupo
-- ---------------------------------------------------------------------
alter table public.comunidad_posts add column if not exists para_grupo text;
alter table public.comunidad_posts drop constraint if exists comunidad_posts_para_grupo;
alter table public.comunidad_posts add constraint comunidad_posts_para_grupo check (para_grupo in ('corredores', 'nuevos', 'esencial'));

-- ¿Es alguien de un grupo? corredores: con la carrera encendida; esencial: va por su cuenta; nuevos: entró por primera vez en la
-- comunidad menos de 30 días antes de esa publicación (o después)
create or replace function fbe_privado.comunidad_en_grupo(p_perfil uuid, p_grupo text, p_cuando timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_grupo is null or exists (
    select 1 from public.comunidad_miembros m join public.atletas a on a.id = m.atleta_id
    where m.perfil_id = p_perfil and m.salido_en is null
      and case p_grupo
            when 'corredores' then coalesce(a.carrera, false)
            when 'esencial' then a.modalidad = 'por_su_cuenta'
            when 'nuevos' then m.creado_en > coalesce(p_cuando, now()) - interval '30 days'
            else false end)
$$;

-- Para la política del muro: el coach y quien la publica la ven siempre; los demás, si son del grupo
create or replace function public.comunidad_veo_grupo(p_grupo text, p_autor uuid, p_cuando timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_grupo is null or public.es_coach() or p_autor = auth.uid() or fbe_privado.comunidad_en_grupo(auth.uid(), p_grupo, p_cuando)
$$;

-- Solo el coach publica para un grupo, y solo avisos, encuestas y momentos. Después, no se cambia
create or replace function fbe_privado.comunidad_post_143() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then new.para_grupo := old.para_grupo; return new; end if;
  if new.para_grupo is not null and not (public.es_coach() and new.tipo in ('aviso', 'encuesta', 'momento')) then new.para_grupo := null; end if;
  return new;
end $$;
drop trigger if exists comunidad_post_143 on public.comunidad_posts;
create trigger comunidad_post_143 before insert or update of para_grupo on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_post_143();

-- La política del muro (la de la 045, con el grupo)
drop policy if exists miembro_ver on public.comunidad_posts;
create policy miembro_ver on public.comunidad_posts for select to authenticated
  using (not oculta and (not retenida or autor_id = auth.uid()) and (publicar_en is null or publicar_en <= now())
         and (tipo <> 'momento' or creado_en > now() - interval '24 hours')
         and (tipo <> 'aniversario' or autor_id = auth.uid() or not public.comunidad_fuera_del_ranking(autor_id))
         and public.comunidad_soy_miembro() and public.comunidad_autor_visible(autor_id)
         and (para_grupo is null or public.comunidad_veo_grupo(para_grupo, autor_id, coalesce(publicar_en, creado_en))));

-- Y la de comentar, reaccionar y citar (la de la 045, con el grupo)
create or replace function public.comunidad_post_visible(p_post uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.comunidad_posts x where x.id = p_post
                 and (public.es_coach() or (not x.oculta and (not x.retenida or x.autor_id = auth.uid()) and (x.publicar_en is null or x.publicar_en <= now())
                                            and (x.tipo <> 'momento' or x.creado_en > now() - interval '24 hours')
                                            and (x.tipo <> 'aniversario' or x.autor_id = auth.uid() or not public.comunidad_fuera_del_ranking(x.autor_id))
                                            and public.comunidad_soy_miembro() and public.comunidad_autor_visible(x.autor_id)
                                            and (x.para_grupo is null or public.comunidad_veo_grupo(x.para_grupo, x.autor_id, coalesce(x.publicar_en, x.creado_en))))))
$$;

-- El aviso de «ha publicado un aviso en el equipo» (al publicarlo o al llegar su hora): solo a los del grupo
create or replace function fbe_privado.comunidad_aviso_grupo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_post uuid;
  v_grupo text;
  v_cuando timestamptz;
begin
  if new.clave is null or new.clave not like 'comunidad_aviso:%' then return new; end if;
  begin v_post := substring(new.clave from 17)::uuid; exception when others then return new; end;
  select x.para_grupo, coalesce(x.publicar_en, x.creado_en) into v_grupo, v_cuando from public.comunidad_posts x where x.id = v_post;
  if v_grupo is not null and not fbe_privado.comunidad_en_grupo(new.usuario_id, v_grupo, v_cuando) then return null; end if;
  return new;
end $$;
drop trigger if exists notificaciones_comunidad_143 on public.notificaciones;
create trigger notificaciones_comunidad_143 before insert on public.notificaciones
  for each row execute function fbe_privado.comunidad_aviso_grupo();

-- Para el coach: cuántos hay ahora en cada grupo { corredores, nuevos, esencial }
create or replace function public.comunidad_grupos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when not public.es_coach() then null else jsonb_build_object(
    'corredores', (select count(*) from fbe_privado.comunidad_dentro d where fbe_privado.comunidad_en_grupo(d.perfil_id, 'corredores', now())),
    'nuevos', (select count(*) from fbe_privado.comunidad_dentro d where fbe_privado.comunidad_en_grupo(d.perfil_id, 'nuevos', now())),
    'esencial', (select count(*) from fbe_privado.comunidad_dentro d where fbe_privado.comunidad_en_grupo(d.perfil_id, 'esencial', now()))) end
$$;

-- ---------------------------------------------------------------------
-- 7. Las horas del equipo (últimos 28 días, solo recuentos)
-- ---------------------------------------------------------------------
-- p_que = 'entreno' (los de dentro y el coach): cuándo registra series quien sale en el ranking. p_que = 'muro' (solo el coach):
-- cuándo están en el muro (ven avisos, reaccionan o comentan). { personas, horas: [24], dias: [7, de lunes a domingo] }: personas
-- distintas por día y hora. Con menos de 3 personas, { personas, pocos: true }
create or replace function public.comunidad_horas(p_que text default 'entreno') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_desde timestamptz := now() - interval '28 days';
  v jsonb;
begin
  if auth.uid() is null then return null; end if;
  if p_que = 'entreno' then
    if not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  elsif p_que = 'muro' then
    if not public.es_coach() then return null; end if;
  else
    raise exception 'Eso no se cuenta' using errcode = '22023';
  end if;
  with f as (
    select distinct q.quien, (q.en at time zone 'Europe/Madrid')::date as dia, extract(hour from q.en at time zone 'Europe/Madrid')::integer as h
    from (
      select d.perfil_id as quien, s.registrada_en as en
      from fbe_privado.comunidad_dentro d join public.series s on s.atleta_id = d.atleta_id
      where p_que = 'entreno' and not d.sin_ranking and s.registrada_en >= v_desde
      union all select l.perfil_id, l.visto_en from public.comunidad_lecturas l where p_que = 'muro' and l.visto_en >= v_desde
      union all select r.autor_id, r.creado_en from public.comunidad_reacciones r where p_que = 'muro' and r.creado_en >= v_desde
      union all select k.autor_id, k.creado_en from public.comunidad_comentarios k where p_que = 'muro' and k.creado_en >= v_desde
    ) q
    where p_que = 'entreno' or exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = q.quien)
  ), p as (
    select count(distinct f.quien)::integer as n from f
  )
  select case when p.n < 3 then jsonb_build_object('personas', p.n, 'pocos', true) else jsonb_build_object('personas', p.n,
    'horas', (select jsonb_agg(coalesce(c.n, 0) order by g.h) from generate_series(0, 23) g(h)
              left join (select f.h, count(*)::integer as n from f group by f.h) c on c.h = g.h),
    'dias', (select jsonb_agg(coalesce(c.n, 0) order by g.d) from generate_series(1, 7) g(d)
             left join (select extract(isodow from y.dia)::integer as d, count(*)::integer as n from (select distinct f.quien, f.dia from f) y group by 1) c on c.d = g.d)) end
  into v from p;
  return v;
end $$;

-- ---------------------------------------------------------------------
-- 8. Salir de la comunidad, «Descargar mis datos» y la sonda
-- ---------------------------------------------------------------------
create or replace function public.comunidad_salir(p_borrar boolean default false) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_fotos text[] := '{}';
begin
  if v_uid is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  update public.comunidad_miembros set salido_en = now() where perfil_id = v_uid and salido_en is null;
  delete from public.comunidad_companeros where de = v_uid or para = v_uid;
  -- (053) lo que solo tiene sentido estando dentro se va siempre
  delete from public.comunidad_intenciones where perfil_id = v_uid;
  delete from public.comunidad_duelos where (de = v_uid or para = v_uid) and semana + 6 >= fbe_privado.comunidad_hoy();
  update public.comunidad_padrinos set terminado_en = coalesce(terminado_en, now()) where (nuevo = v_uid or padrino = v_uid) and hasta >= fbe_privado.comunidad_hoy();
  -- (114) y las listas de espera, las propuestas de reto pendientes y el resumen que aún no ha salido
  delete from public.comunidad_evento_espera where perfil_id = v_uid;
  delete from public.comunidad_retos_propuestas where perfil_id = v_uid and estado = 'pendiente';
  delete from fbe_privado.comunidad_resumen_dia where perfil_id = v_uid;
  -- (141) sus retos entre amigos (los suyos se borran para todos), a quién seguía y quién le seguía, su gimnasio y su estado, y
  -- sus competiciones por venir
  delete from public.comunidad_retos_amigos where creado_por = v_uid;
  delete from public.comunidad_retos_amigos_miembros where perfil_id = v_uid;
  delete from public.comunidad_seguidos where quien = v_uid or a_quien = v_uid;
  update public.comunidad_miembros set gimnasio = null, estado = null, estado_hasta = null where perfil_id = v_uid;
  delete from public.comunidad_competiciones where perfil_id = v_uid and fecha >= fbe_privado.comunidad_hoy();
  delete from public.comunidad_video_propuestas p where p.estado = 'pendiente' and p.atleta_id in (select a.id from public.atletas a where a.perfil_id = v_uid);
  -- (142) si estaba apuntado a un amigo invisible que aún no se ha sorteado, deja de estarlo
  delete from public.comunidad_amigo_apuntados k using public.comunidad_amigo_rondas r
   where k.ronda_id = r.id and k.perfil_id = v_uid and r.sorteado_en is null;
  if coalesce(p_borrar, false) and not exists (select 1 from public.perfiles p where p.id = v_uid and p.rol = 'coach') then
    -- (113) con las notas de voz, que van en el mismo bucket que las fotos; (114) y las fotos de los comentarios
    select coalesce(array_agg(distinct f.ruta) filter (where f.ruta is not null), '{}') into v_fotos
    from (select unnest(coalesce(x.fotos, array[x.foto_ruta])) as ruta from public.comunidad_posts x where x.autor_id = v_uid
          union all select x.audio_ruta from public.comunidad_posts x where x.autor_id = v_uid
          union all select k.audio_ruta from public.comunidad_comentarios k where k.autor_id = v_uid
          union all select k.foto_ruta from public.comunidad_comentarios k where k.autor_id = v_uid) f
    where not exists (select 1 from public.comunidad_reportes r where (r.copia_foto = f.ruta or r.copia_fotos @> array[f.ruta]) and r.resuelto_en is null);
    delete from public.comunidad_reacciones where autor_id = v_uid;
    delete from public.comunidad_comentario_reacciones where autor_id = v_uid;
    delete from public.comunidad_votos where autor_id = v_uid;
    delete from public.comunidad_animos where de = v_uid or para = v_uid;
    delete from public.comunidad_bienvenidas where de = v_uid or para = v_uid;
    delete from public.comunidad_guardados where perfil_id = v_uid;
    delete from public.comunidad_evento_asistentes where perfil_id = v_uid;
    delete from public.comunidad_duelos where de = v_uid or para = v_uid;
    delete from public.comunidad_padrinos where nuevo = v_uid or padrino = v_uid;
    delete from public.comunidad_votos_semana where de = v_uid or para = v_uid;
    -- (113) los bloqueos que hizo, lo que seguía y los avisos del coach que vio
    delete from public.comunidad_bloqueos where quien = v_uid;
    delete from public.comunidad_seguimientos where perfil_id = v_uid;
    delete from public.comunidad_lecturas where perfil_id = v_uid;
    -- (114) a quién silenció, sus «a mí también» y sus propuestas de reto
    delete from public.comunidad_silenciados where quien = v_uid;
    delete from public.comunidad_amitambien where perfil_id = v_uid;
    delete from public.comunidad_retos_propuestas where perfil_id = v_uid;
    -- (141) todas sus competiciones, la suerte que deseó y sus «me ha servido»
    delete from public.comunidad_competiciones where perfil_id = v_uid;
    delete from public.comunidad_competicion_suerte where perfil_id = v_uid;
    delete from public.comunidad_servido where perfil_id = v_uid;
    -- (142) sus ánimos del amigo invisible (los que mandó y los que recibió), sus parejas y a qué se apuntó
    delete from public.comunidad_amigo_animos where de = v_uid or para = v_uid;
    delete from public.comunidad_amigo_parejas where de = v_uid or para = v_uid;
    delete from public.comunidad_amigo_apuntados where perfil_id = v_uid;
    -- (143) sus respuestas a la pregunta del día, las gracias que dio y recibió y qué meses contestó el pulso (lo que contestó
    -- nunca se guardó con su nombre: se queda en los recuentos)
    delete from public.comunidad_dia_respuestas where perfil_id = v_uid;
    delete from public.comunidad_gracias where de = v_uid or para = v_uid;
    delete from public.comunidad_pulso_hecho where perfil_id = v_uid;
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 143 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_143() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'pregunta_del_dia', coalesce((select jsonb_agg(jsonb_build_object('dia', r.dia, 'pregunta', r.pregunta, 'respuesta', r.texto) order by r.dia)
                                  from public.comunidad_dia_respuestas r where r.perfil_id = auth.uid()), '[]'::jsonb),
    'gracias_dadas', coalesce((select jsonb_agg(jsonb_build_object('a', fbe_privado.comunidad_nombre(g.para), 'texto', g.texto, 'en', g.creado_en) order by g.creado_en)
                               from public.comunidad_gracias g where g.de = auth.uid()), '[]'::jsonb),
    'gracias_recibidas', coalesce((select jsonb_agg(jsonb_build_object('de', fbe_privado.comunidad_nombre(g.de), 'texto', g.texto, 'en', g.creado_en) order by g.creado_en)
                                   from public.comunidad_gracias g where g.para = auth.uid()), '[]'::jsonb),
    'pulso_contestado', coalesce((select jsonb_agg(h.mes order by h.mes) from public.comunidad_pulso_hecho h where h.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 143
create or replace function public.comunidad_143() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 9. Permisos (como en la 142)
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

insert into public.fbe_migraciones (numero) values (143)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
