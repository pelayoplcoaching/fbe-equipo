-- =====================================================================
-- FBE Equipo, migración 141: la comunidad, tanda del 19/12 (primera parte con base)
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todo» a las 15:49 y «Ponte con todas» a las 15:52; las listas, en los documentos
-- «claude/propuesta-comunidad-1219.md» y «claude/propuesta-comunidad-50.md»; el estado, en «claude/comunidad-1219-estado.md»):
--   * Retos entre amigos: retos pequeños (de 2 a 10 personas) que crea un atleta y a los que se entra con un código, como la
--     racha compartida. De meta común («entre todos, 40 sesiones») o de clasificación; cuentan sesiones o semanas completas.
--     comunidad_retos_amigos y comunidad_retos_amigos_miembros. Quien entra acepta que los demás del reto vean su recuento.
--   * Temporadas del ranking: cada trimestre, las semanas completas y las sesiones de cada uno (comunidad_temporada()), con
--     el podio del trimestre anterior. Solo constancia; sin quien no sale en el ranking.
--   * La llama del equipo: semanas seguidas en que la mayoría del equipo (el porcentaje lo elige el coach: llama_pct en
--     comunidad_ajustes) completa su semana. comunidad_llama() y comunidad_llama_ajustar().
--   * «Mis personas»: a quién sigues de cerca dentro del equipo (comunidad_seguidos), con un aviso opcional cuando publica.
--   * Tu gimnasio y tu estado: dos datos voluntarios de cada miembro (gimnasio, estado y estado_hasta en comunidad_miembros),
--     que ven los demás del equipo (comunidad_fichas()). El estado es de una lista corta («de viaje», «de guardias»…): nada de salud.
--   * Competiciones del equipo: quien compite lo apunta con su fecha (comunidad_competiciones), los demás le desean suerte
--     (comunidad_competicion_suerte) y, después, ve su resultado si lo comparte.
--   * «Me ha servido» en los comentarios (comunidad_servido): cuántos, y a cuántas personas ha ayudado cada uno.
--   * Los vídeos de técnica, en el muro: el atleta comparte el suyo (comunidad_compartir_video()) o el coach se lo propone y él
--     decide (comunidad_video_propuestas). Se ve el vídeo con la corrección (una copia: la nota y los puntos clave). El vídeo sigue
--     en el bucket privado: una regla más de lectura lo abre a los del equipo solo mientras su publicación está a la vista.
--   * comunidad_salir() y comunidad_mis_datos_141() con lo nuevo; comunidad_141(): la app sabe que la base ya lo tiene.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 140 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 141 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 141 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 141;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 140) then  -- (2) la anterior
    raise exception 'Falta la migración 140 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Retos entre amigos (de 2 a 10 personas, con código)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_retos_amigos (
  id          uuid primary key default gen_random_uuid(),
  creado_por  uuid not null references public.perfiles(id) on delete cascade,
  titulo      text not null check (char_length(btrim(titulo)) between 3 and 60),
  tipo        text not null default 'meta' check (tipo in ('meta', 'ranking')),          -- meta común o clasificación
  medida      text not null default 'sesiones' check (medida in ('sesiones', 'semanas')), -- sesiones o semanas completas
  objetivo    integer check (objetivo between 1 and 2000),                                -- solo en los de meta común
  desde       date not null,
  hasta       date not null,
  codigo      text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{6}$'),
  creado_en   timestamptz not null default now(),
  check (hasta >= desde and hasta - desde <= 92),
  check ((tipo = 'meta') = (objetivo is not null))
);
create index if not exists comunidad_retos_amigos_creador on public.comunidad_retos_amigos (creado_por);
alter table public.comunidad_retos_amigos enable row level security;   -- sin políticas: todo va por sus funciones

create table if not exists public.comunidad_retos_amigos_miembros (
  reto_id    uuid not null references public.comunidad_retos_amigos(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  atleta_id  uuid not null references public.atletas(id) on delete cascade,
  unido_en   timestamptz not null default now(),
  primary key (reto_id, perfil_id)
);
create index if not exists comunidad_retos_amigos_miembros_perfil on public.comunidad_retos_amigos_miembros (perfil_id);
create index if not exists comunidad_retos_amigos_miembros_atleta on public.comunidad_retos_amigos_miembros (atleta_id);
alter table public.comunidad_retos_amigos_miembros enable row level security;
drop policy if exists propio_ver on public.comunidad_retos_amigos_miembros;
create policy propio_ver on public.comunidad_retos_amigos_miembros for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_retos_amigos_miembros to authenticated;

-- Lo que lleva alguien en un reto: sesiones que cuentan entre sus fechas (hasta hoy) o semanas completas que empiezan en ellas
create or replace function fbe_privado.comunidad_reto_amigos_valor(p_medida text, p_atleta uuid, p_desde date, p_hasta date) returns integer
language sql stable security definer set search_path = '' as $$
  select case when p_medida = 'semanas'
    then (select count(*)::integer from fbe_privado.comunidad_semanas_de(array[p_atleta]) x
          where x.lunes between p_desde and p_hasta and x.previstas > 0 and x.hechas >= x.previstas)
    else fbe_privado.comunidad_hechas(p_atleta, p_desde, least(p_hasta, fbe_privado.comunidad_hoy())) end
$$;

-- Crear uno (con su código de seis letras y números, sin los que se confunden) → { id, codigo }. Hasta tres en marcha por persona
create or replace function public.comunidad_reto_amigos_crear(p_titulo text, p_tipo text default 'meta', p_medida text default 'sesiones',
  p_objetivo integer default null, p_desde date default null, p_hasta date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_atleta uuid := public.mi_atleta_id();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_desde date := coalesce(p_desde, fbe_privado.comunidad_hoy());
  v_hasta date := coalesce(p_hasta, fbe_privado.comunidad_hoy() + 27);
  v_letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_codigo text;
  v_id uuid;
begin
  if v_uid is null or v_atleta is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_titulo, ''))) not between 3 and 60 then raise exception 'El título, entre 3 y 60 letras' using errcode = '22023'; end if;
  if coalesce(p_tipo, '') not in ('meta', 'ranking') or coalesce(p_medida, '') not in ('sesiones', 'semanas') then raise exception 'Ese tipo de reto no existe' using errcode = '22023'; end if;
  if v_hasta < v_hoy or v_hasta < v_desde or v_hasta - v_desde > 92 or v_desde < v_hoy - 31 then raise exception 'Las fechas: como mucho tres meses, que no haya terminado y que no empezara hace más de un mes' using errcode = '22023'; end if;
  if p_tipo = 'meta' and (p_objetivo is null or p_objetivo not between 1 and 2000) then raise exception 'El objetivo, entre 1 y 2000' using errcode = '22023'; end if;
  if (select count(*) from public.comunidad_retos_amigos r where r.creado_por = v_uid and r.hasta >= v_hoy) >= 3 then
    raise exception 'Ya tienes tres retos entre amigos en marcha' using errcode = '22023';
  end if;
  loop
    v_codigo := '';
    for j in 1..6 loop v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1); end loop;
    exit when not exists (select 1 from public.comunidad_retos_amigos r where r.codigo = v_codigo);
  end loop;
  insert into public.comunidad_retos_amigos (creado_por, titulo, tipo, medida, objetivo, desde, hasta, codigo)
  values (v_uid, btrim(p_titulo), p_tipo, p_medida, case when p_tipo = 'meta' then p_objetivo end, v_desde, v_hasta, v_codigo) returning id into v_id;
  insert into public.comunidad_retos_amigos_miembros (reto_id, perfil_id, atleta_id) values (v_id, v_uid, v_atleta);
  return jsonb_build_object('id', v_id, 'codigo', v_codigo);
end $$;

-- Entrar con el código (hasta 10 personas; ni con quien me ha bloqueado ni con quien he bloqueado). Devuelve el reto
create or replace function public.comunidad_reto_amigos_unirme(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_atleta uuid := public.mi_atleta_id();
  r public.comunidad_retos_amigos;
begin
  if v_uid is null or v_atleta is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into r from public.comunidad_retos_amigos k where k.codigo = upper(btrim(coalesce(p_codigo, '')));
  if not found or r.hasta < fbe_privado.comunidad_hoy()
     or exists (select 1 from public.comunidad_bloqueos b where (b.quien = v_uid and b.a_quien = r.creado_por) or (b.quien = r.creado_por and b.a_quien = v_uid)) then
    raise exception 'Ese código no es de ningún reto en marcha' using errcode = '22023';
  end if;
  if exists (select 1 from public.comunidad_retos_amigos_miembros k where k.reto_id = r.id and k.perfil_id = v_uid) then return r.id; end if;
  if (select count(*) from public.comunidad_retos_amigos_miembros k where k.reto_id = r.id) >= 10 then raise exception 'Ese reto ya está completo (10 personas)' using errcode = '22023'; end if;
  insert into public.comunidad_retos_amigos_miembros (reto_id, perfil_id, atleta_id) values (r.id, v_uid, v_atleta);
  perform fbe_privado.notificar_seguro(r.creado_por, 'comunidad', fbe_privado.comunidad_nombre(v_uid) || ' se ha unido a tu reto', r.titulo, '#equipo',
    'reto-amigos-' || r.id || '-' || v_uid);
  return r.id;
end $$;

-- Salir de uno; si es mío, se borra para todos
create or replace function public.comunidad_reto_amigos_salir(p_reto uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  if exists (select 1 from public.comunidad_retos_amigos r where r.id = p_reto and r.creado_por = v_uid) then
    delete from public.comunidad_retos_amigos where id = p_reto;
  else
    delete from public.comunidad_retos_amigos_miembros where reto_id = p_reto and perfil_id = v_uid;
  end if;
end $$;

-- Los míos (en marcha o terminados hace menos de 30 días): [{ id, titulo, tipo, medida, objetivo, desde, hasta, codigo, mio,
-- personas: [{ perfil_id, nombre, yo, valor }] }] (solo quien sigue dentro)
create or replace function public.comunidad_retos_amigos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or not public.comunidad_soy_miembro() then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'titulo', r.titulo, 'tipo', r.tipo, 'medida', r.medida, 'objetivo', r.objetivo, 'desde', r.desde, 'hasta', r.hasta,
        'codigo', r.codigo, 'mio', r.creado_por = auth.uid(),
        'personas', (select coalesce(jsonb_agg(jsonb_build_object('perfil_id', d.perfil_id, 'nombre', d.nombre, 'yo', d.perfil_id = auth.uid(),
                        'valor', fbe_privado.comunidad_reto_amigos_valor(r.medida, d.atleta_id, r.desde, r.hasta)) order by d.nombre), '[]'::jsonb)
                     from public.comunidad_retos_amigos_miembros k join fbe_privado.comunidad_dentro d on d.perfil_id = k.perfil_id where k.reto_id = r.id))
      order by r.hasta desc, r.creado_en desc)
    from public.comunidad_retos_amigos r
    where exists (select 1 from public.comunidad_retos_amigos_miembros k where k.reto_id = r.id and k.perfil_id = auth.uid())
      and r.hasta >= fbe_privado.comunidad_hoy() - 30), '[]'::jsonb) end
$$;

-- ---------------------------------------------------------------------
-- 2. Temporadas del ranking: por trimestre, semanas completas y sesiones (solo constancia)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.comunidad_temporada_filas(p_desde date, p_hasta date)
returns table (perfil_id uuid, nombre text, sin_ranking boolean, semanas integer, sesiones integer)
language sql stable security definer set search_path = '' as $$
  with d as (
    select k.atleta_id, k.perfil_id, k.nombre, k.sin_ranking from fbe_privado.comunidad_dentro k
  ), at as (
    select coalesce(array_agg(d.atleta_id), '{}') as a from d
  ), sem as (
    select x.atleta_id, count(*)::integer as n from fbe_privado.comunidad_semanas_de((select at.a from at)) x
    where x.lunes between p_desde and p_hasta and x.previstas > 0 and x.hechas >= x.previstas group by x.atleta_id
  ), ses as (
    select v.atleta_id, count(*)::integer as n from fbe_privado.comunidad_sesiones_validas((select at.a from at)) v
    where v.fecha between p_desde and p_hasta group by v.atleta_id
  )
  select d.perfil_id, d.nombre, d.sin_ranking, coalesce(sem.n, 0), coalesce(ses.n, 0)
  from d left join sem on sem.atleta_id = d.atleta_id left join ses on ses.atleta_id = d.atleta_id
$$;

-- La temporada del día que se pide (o la de hoy): { desde, hasta, filas: [{ perfil_id, nombre, semanas, sesiones, yo, fuera }],
-- anterior: { desde, hasta, podio: [{ perfil_id, nombre, semanas, sesiones }] } }. Quien no sale en el ranking solo se ve a sí mismo
create or replace function public.comunidad_temporada(p_dia date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_dia date := least(coalesce(p_dia, fbe_privado.comunidad_hoy()), fbe_privado.comunidad_hoy());
  v_desde date := date_trunc('quarter', v_dia::timestamp)::date;
  v_hasta date := (date_trunc('quarter', v_dia::timestamp) + interval '3 months')::date - 1;
  v_antes_desde date := (date_trunc('quarter', v_dia::timestamp) - interval '3 months')::date;
  v_antes_hasta date := date_trunc('quarter', v_dia::timestamp)::date - 1;
begin
  if auth.uid() is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  return jsonb_build_object(
    'desde', v_desde, 'hasta', v_hasta,
    'filas', coalesce((select jsonb_agg(jsonb_build_object('perfil_id', f.perfil_id, 'nombre', f.nombre, 'semanas', f.semanas, 'sesiones', f.sesiones,
                                                           'yo', f.perfil_id = auth.uid(), 'fuera', f.sin_ranking)
                                        order by f.semanas desc, f.sesiones desc, f.nombre)
                       from fbe_privado.comunidad_temporada_filas(v_desde, v_hasta) f
                       where not f.sin_ranking or f.perfil_id = auth.uid()), '[]'::jsonb),
    'anterior', jsonb_build_object('desde', v_antes_desde, 'hasta', v_antes_hasta,
      'podio', coalesce((select jsonb_agg(jsonb_build_object('perfil_id', t.perfil_id, 'nombre', t.nombre, 'semanas', t.semanas, 'sesiones', t.sesiones)
                                          order by t.semanas desc, t.sesiones desc, t.nombre)
                         from (select f.perfil_id, f.nombre, f.semanas, f.sesiones from fbe_privado.comunidad_temporada_filas(v_antes_desde, v_antes_hasta) f
                               where not f.sin_ranking and f.semanas > 0
                               order by f.semanas desc, f.sesiones desc, f.nombre limit 3) t), '[]'::jsonb)));
end $$;

-- ---------------------------------------------------------------------
-- 3. La llama del equipo: semanas seguidas en que la mayoría completa su semana
-- ---------------------------------------------------------------------
alter table public.comunidad_ajustes add column if not exists llama_pct smallint not null default 60;
alter table public.comunidad_ajustes drop constraint if exists comunidad_ajustes_llama;
alter table public.comunidad_ajustes add constraint comunidad_ajustes_llama check (llama_pct between 30 and 100);

-- { pct, semanas, esta: { con_plan, completas } }. Cuenta a los de dentro que salen en el ranking y tienen semana publicada; una
-- semana con menos de dos personas con plan se salta (ni suma ni rompe). La de esta semana va aparte: aún no ha terminado
create or replace function public.comunidad_llama() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_pct integer;
  v_lunes date := fbe_privado.comunidad_lunes();
  v_atletas uuid[];
  v_racha integer := 0;
  v_esta jsonb;
  w record;
begin
  if auth.uid() is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  select a.llama_pct into v_pct from public.comunidad_ajustes a;
  v_pct := coalesce(v_pct, 60);
  select coalesce(array_agg(d.atleta_id), '{}') into v_atletas from fbe_privado.comunidad_dentro d where not d.sin_ranking;
  for w in
    select x.lunes, count(*) filter (where x.previstas > 0)::integer as con_plan,
           count(*) filter (where x.previstas > 0 and x.hechas >= x.previstas)::integer as completas
    from fbe_privado.comunidad_semanas_de(v_atletas) x
    where x.lunes < v_lunes and x.lunes >= v_lunes - 7 * 52
    group by x.lunes order by x.lunes desc
  loop
    continue when w.con_plan < 2;
    exit when w.completas * 100 < v_pct * w.con_plan;
    v_racha := v_racha + 1;
  end loop;
  select jsonb_build_object('con_plan', count(*) filter (where x.previstas > 0), 'completas', count(*) filter (where x.previstas > 0 and x.hechas >= x.previstas))
  into v_esta from fbe_privado.comunidad_semanas_de(v_atletas) x where x.lunes = v_lunes;
  return jsonb_build_object('pct', v_pct, 'semanas', v_racha, 'esta', v_esta);
end $$;

-- El coach elige el porcentaje (entre 30 y 100)
create or replace function public.comunidad_llama_ajustar(p_pct integer) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach cambia esto' using errcode = '42501'; end if;
  if p_pct is null or p_pct not between 30 and 100 then raise exception 'El porcentaje, entre 30 y 100' using errcode = '22023'; end if;
  update public.comunidad_ajustes set llama_pct = p_pct, actualizado_en = now();
  return p_pct;
end $$;

-- ---------------------------------------------------------------------
-- 4. «Mis personas»: a quién sigo de cerca (hasta 30), con un aviso opcional cuando publica
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_seguidos (
  quien      uuid not null references public.perfiles(id) on delete cascade,
  a_quien    uuid not null references public.perfiles(id) on delete cascade,
  avisar     boolean not null default false,
  creado_en  timestamptz not null default now(),
  primary key (quien, a_quien),
  check (quien <> a_quien)
);
create index if not exists comunidad_seguidos_a_quien on public.comunidad_seguidos (a_quien);
alter table public.comunidad_seguidos enable row level security;
drop policy if exists propio_ver on public.comunidad_seguidos;
create policy propio_ver on public.comunidad_seguidos for select to authenticated using (quien = auth.uid());
grant select on public.comunidad_seguidos to authenticated;

-- Seguir (o dejar de seguir) a alguien del equipo; p_avisar: que me llegue un aviso cuando publique. Nadie ve quién le sigue
create or replace function public.comunidad_seguir_persona(p_perfil uuid, p_seguir boolean, p_avisar boolean default false) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_perfil is null or p_perfil = v_uid then raise exception 'A ti ya te sigues de cerca' using errcode = '22023'; end if;
  if not coalesce(p_seguir, false) then
    delete from public.comunidad_seguidos where quien = v_uid and a_quien = p_perfil;
    return false;
  end if;
  if not public.comunidad_autor_visible(p_perfil) then raise exception 'Esa persona ya no está en el equipo' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_seguidos s where s.quien = v_uid and s.a_quien = p_perfil)
     and (select count(*) from public.comunidad_seguidos s where s.quien = v_uid) >= 30 then
    raise exception 'Hasta 30 personas' using errcode = '22023';
  end if;
  insert into public.comunidad_seguidos (quien, a_quien, avisar) values (v_uid, p_perfil, coalesce(p_avisar, false))
  on conflict (quien, a_quien) do update set avisar = excluded.avisar;
  return true;
end $$;

-- Al publicar (una publicación, un entreno o un logro que ya se ve), el aviso a quien lo ha pedido: ni a quien ha bloqueado o
-- silenciado al autor, ni a quien el autor ha bloqueado, ni a quien ya no está dentro
create or replace function fbe_privado.comunidad_avisar_mis_personas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  if new.tipo not in ('post', 'entreno', 'logro') or new.oculta or coalesce(new.retenida, false) or new.publicar_en is not null then return new; end if;
  for s in
    select g.quien from public.comunidad_seguidos g
    where g.a_quien = new.autor_id and g.avisar
      and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = g.quien)
      and not exists (select 1 from public.comunidad_bloqueos b where (b.quien = g.quien and b.a_quien = new.autor_id) or (b.quien = new.autor_id and b.a_quien = g.quien))
      and not exists (select 1 from public.comunidad_silenciados z where z.quien = g.quien and z.a_quien = new.autor_id)
  loop
    perform fbe_privado.notificar_seguro(s.quien, 'comunidad', fbe_privado.comunidad_nombre(new.autor_id) || ' ha publicado en el equipo',
      left(coalesce(nullif(btrim(new.texto), ''), case new.tipo when 'entreno' then 'Ha compartido un entreno' when 'logro' then 'Ha compartido un logro' else 'Una publicación nueva' end), 120),
      '#equipo/' || new.id, 'seguido-' || new.id || '-' || s.quien);
  end loop;
  return new;
end $$;
drop trigger if exists comunidad_avisar_mis_personas on public.comunidad_posts;
create trigger comunidad_avisar_mis_personas after insert on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_avisar_mis_personas();

-- ---------------------------------------------------------------------
-- 5. Tu gimnasio y tu estado (voluntarios; los ven los demás del equipo)
-- ---------------------------------------------------------------------
alter table public.comunidad_miembros add column if not exists gimnasio text;
alter table public.comunidad_miembros add column if not exists estado text;
alter table public.comunidad_miembros add column if not exists estado_hasta date;
alter table public.comunidad_miembros drop constraint if exists comunidad_miembros_ficha;
alter table public.comunidad_miembros add constraint comunidad_miembros_ficha check (
  (gimnasio is null or char_length(btrim(gimnasio)) between 2 and 60)
  and (estado is null or estado in ('viaje', 'guardias', 'examenes', 'trabajo', 'familia', 'vacaciones', 'a_tope')));

-- Decir (o quitar, con null o vacío) en qué gimnasio entreno
create or replace function public.comunidad_mi_gimnasio(p_gimnasio text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v text := nullif(btrim(regexp_replace(coalesce(p_gimnasio, ''), '\s+', ' ', 'g')), '');
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if v is not null and char_length(v) not between 2 and 60 then raise exception 'El nombre del gimnasio, entre 2 y 60 letras' using errcode = '22023'; end if;
  update public.comunidad_miembros set gimnasio = v where perfil_id = v_uid and salido_en is null;
  return v;
end $$;

-- Mi estado (o quitarlo, con null), hasta un día (como mucho, dos meses; sin fecha, hasta que lo quite)
create or replace function public.comunidad_mi_estado(p_estado text, p_hasta date default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_estado is not null and p_estado not in ('viaje', 'guardias', 'examenes', 'trabajo', 'familia', 'vacaciones', 'a_tope') then raise exception 'Ese estado no existe' using errcode = '22023'; end if;
  if p_estado is not null and p_hasta is not null and (p_hasta < v_hoy or p_hasta > v_hoy + 62) then raise exception 'Hasta un día de los próximos dos meses' using errcode = '22023'; end if;
  update public.comunidad_miembros set estado = p_estado, estado_hasta = case when p_estado is null then null else p_hasta end
  where perfil_id = v_uid and salido_en is null;
  return p_estado;
end $$;

-- El gimnasio y el estado (si no ha caducado) de los de dentro que han dicho alguno: para quien ve la comunidad y les ve a ellos
create or replace function public.comunidad_fichas()
returns table (perfil_id uuid, gimnasio text, estado text, estado_hasta date)
language sql stable security definer set search_path = '' as $$
  select m.perfil_id, m.gimnasio,
         case when m.estado_hasta is null or m.estado_hasta >= fbe_privado.comunidad_hoy() then m.estado end,
         case when m.estado_hasta >= fbe_privado.comunidad_hoy() then m.estado_hasta end
  from public.comunidad_miembros m
  join fbe_privado.comunidad_dentro d on d.perfil_id = m.perfil_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and (m.gimnasio is not null or (m.estado is not null and (m.estado_hasta is null or m.estado_hasta >= fbe_privado.comunidad_hoy())))
    and (m.perfil_id = auth.uid() or public.comunidad_autor_visible(m.perfil_id))
$$;

-- ---------------------------------------------------------------------
-- 6. Competiciones del equipo
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_competiciones (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfiles(id) on delete cascade,
  atleta_id   uuid references public.atletas(id) on delete cascade,
  titulo      text not null check (char_length(btrim(titulo)) between 3 and 80),
  deporte     text not null default 'otro' check (deporte in ('powerlifting', 'halterofilia', 'carrera', 'trail', 'triatlon', 'ciclismo', 'natacion', 'crossfit', 'hyrox', 'otro')),
  fecha       date not null,
  lugar       text check (lugar is null or char_length(lugar) <= 80),
  resultado   text check (resultado is null or char_length(resultado) <= 200),
  creado_en   timestamptz not null default now()
);
create index if not exists comunidad_competiciones_fecha on public.comunidad_competiciones (fecha);
create index if not exists comunidad_competiciones_perfil on public.comunidad_competiciones (perfil_id);
create index if not exists comunidad_competiciones_atleta on public.comunidad_competiciones (atleta_id);
alter table public.comunidad_competiciones enable row level security;
drop policy if exists propio_ver on public.comunidad_competiciones;
create policy propio_ver on public.comunidad_competiciones for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_competiciones to authenticated;

create table if not exists public.comunidad_competicion_suerte (
  competicion_id  uuid not null references public.comunidad_competiciones(id) on delete cascade,
  perfil_id       uuid not null references public.perfiles(id) on delete cascade,
  creado_en       timestamptz not null default now(),
  primary key (competicion_id, perfil_id)
);
create index if not exists comunidad_competicion_suerte_perfil on public.comunidad_competicion_suerte (perfil_id);
alter table public.comunidad_competicion_suerte enable row level security;
drop policy if exists propio_ver on public.comunidad_competicion_suerte;
create policy propio_ver on public.comunidad_competicion_suerte for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_competicion_suerte to authenticated;

-- Apuntar una competición (p_id null) o cambiar una mía. La fecha, de hoy a dentro de 400 días; hasta 5 por venir
create or replace function public.comunidad_competicion_guardar(p_id uuid, p_titulo text, p_deporte text, p_fecha date, p_lugar text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_lugar text := nullif(btrim(coalesce(p_lugar, '')), '');
  v_id uuid;
begin
  if v_uid is null or public.mi_atleta_id() is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_titulo, ''))) not between 3 and 80 then raise exception 'El nombre de la competición, entre 3 y 80 letras' using errcode = '22023'; end if;
  if coalesce(p_deporte, '') not in ('powerlifting', 'halterofilia', 'carrera', 'trail', 'triatlon', 'ciclismo', 'natacion', 'crossfit', 'hyrox', 'otro') then raise exception 'Ese deporte no está en la lista' using errcode = '22023'; end if;
  if p_fecha is null or p_fecha < v_hoy or p_fecha > v_hoy + 400 then raise exception 'La fecha, de hoy a dentro de un año' using errcode = '22023'; end if;
  if v_lugar is not null and char_length(v_lugar) > 80 then raise exception 'El lugar, hasta 80 letras' using errcode = '22023'; end if;
  if p_id is null then
    if (select count(*) from public.comunidad_competiciones c where c.perfil_id = v_uid and c.fecha >= v_hoy) >= 5 then raise exception 'Hasta cinco competiciones por venir' using errcode = '22023'; end if;
    insert into public.comunidad_competiciones (perfil_id, atleta_id, titulo, deporte, fecha, lugar)
    values (v_uid, public.mi_atleta_id(), btrim(p_titulo), p_deporte, p_fecha, v_lugar) returning id into v_id;
  else
    update public.comunidad_competiciones set titulo = btrim(p_titulo), deporte = p_deporte, fecha = p_fecha, lugar = v_lugar
    where id = p_id and perfil_id = v_uid returning id into v_id;
    if v_id is null then raise exception 'Esa competición ya no está' using errcode = '42501'; end if;
  end if;
  return v_id;
end $$;

-- Mi resultado, cuando ya ha sido (o quitarlo, con null). Texto libre y corto
create or replace function public.comunidad_competicion_resultado(p_id uuid, p_resultado text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v text := nullif(btrim(coalesce(p_resultado, '')), '');
begin
  if v_uid is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  if v is not null and char_length(v) > 200 then raise exception 'El resultado, hasta 200 letras' using errcode = '22023'; end if;
  update public.comunidad_competiciones set resultado = v where id = p_id and perfil_id = v_uid and fecha <= fbe_privado.comunidad_hoy();
  if not found then raise exception 'El resultado se apunta cuando la competición ya ha sido' using errcode = '22023'; end if;
end $$;

-- Borrar una mía (o el coach, cualquiera)
create or replace function public.comunidad_competicion_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  delete from public.comunidad_competiciones where id = p_id and (perfil_id = auth.uid() or public.es_coach());
end $$;

-- Desear suerte (o quitarlo) a quien compite; le llega un aviso la primera vez. Devuelve cuántos se la desean
create or replace function public.comunidad_competicion_suerte(p_id uuid, p_si boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  c public.comunidad_competiciones;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into c from public.comunidad_competiciones k where k.id = p_id and public.comunidad_autor_visible(k.perfil_id);
  if not found then raise exception 'Esa competición ya no está' using errcode = '42501'; end if;
  if c.perfil_id = v_uid then raise exception 'Es tu competición' using errcode = '22023'; end if;
  if coalesce(p_si, false) then
    if c.fecha < fbe_privado.comunidad_hoy() then raise exception 'Esa competición ya ha sido' using errcode = '22023'; end if;
    insert into public.comunidad_competicion_suerte (competicion_id, perfil_id) values (p_id, v_uid) on conflict do nothing;
    if found then
      perform fbe_privado.notificar_seguro(c.perfil_id, 'comunidad', fbe_privado.comunidad_nombre(v_uid) || ' te desea suerte 🍀', c.titulo, '#equipo',
        'suerte-' || p_id || '-' || v_uid);
    end if;
  else
    delete from public.comunidad_competicion_suerte where competicion_id = p_id and perfil_id = v_uid;
  end if;
  return (select count(*)::integer from public.comunidad_competicion_suerte s where s.competicion_id = p_id and public.comunidad_autor_visible(s.perfil_id));
end $$;

-- Las competiciones por venir y las de los últimos 30 días, de quien sigue dentro y se ve:
-- [{ id, perfil_id, nombre, titulo, deporte, fecha, lugar, resultado, mia, suerte, yo_suerte }]
create or replace function public.comunidad_competiciones() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or not (public.es_coach() or public.comunidad_soy_miembro()) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'perfil_id', c.perfil_id, 'nombre', d.nombre, 'titulo', c.titulo, 'deporte', c.deporte, 'fecha', c.fecha,
        'lugar', c.lugar, 'resultado', c.resultado, 'mia', c.perfil_id = auth.uid(),
        'suerte', (select count(*)::integer from public.comunidad_competicion_suerte s where s.competicion_id = c.id and public.comunidad_autor_visible(s.perfil_id)),
        'yo_suerte', exists (select 1 from public.comunidad_competicion_suerte s where s.competicion_id = c.id and s.perfil_id = auth.uid()))
      order by c.fecha, c.creado_en)
    from public.comunidad_competiciones c
    join fbe_privado.comunidad_dentro d on d.perfil_id = c.perfil_id
    where c.fecha >= fbe_privado.comunidad_hoy() - 30 and (c.perfil_id = auth.uid() or public.comunidad_autor_visible(c.perfil_id))), '[]'::jsonb) end
$$;

-- ---------------------------------------------------------------------
-- 7. «Me ha servido» en los comentarios (solo cuántos) y a cuántas personas ha ayudado cada uno
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_servido (
  comentario_id  uuid not null references public.comunidad_comentarios(id) on delete cascade,
  perfil_id      uuid not null references public.perfiles(id) on delete cascade,
  creado_en      timestamptz not null default now(),
  primary key (comentario_id, perfil_id)
);
create index if not exists comunidad_servido_perfil on public.comunidad_servido (perfil_id);
alter table public.comunidad_servido enable row level security;
drop policy if exists propio_ver on public.comunidad_servido;
create policy propio_ver on public.comunidad_servido for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_servido to authenticated;

-- Marcarlo (o quitarlo) en el comentario de otra persona. Devuelve cuántos lo tienen ya
create or replace function public.comunidad_servido(p_comentario uuid, p_si boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  k public.comunidad_comentarios;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into k from public.comunidad_comentarios x where x.id = p_comentario and public.comunidad_post_visible(x.post_id) and public.comunidad_autor_visible(x.autor_id);
  if not found then raise exception 'Ese comentario ya no está' using errcode = '42501'; end if;
  if k.autor_id = v_uid then raise exception 'Es tu comentario' using errcode = '22023'; end if;
  if coalesce(p_si, false) then
    insert into public.comunidad_servido (comentario_id, perfil_id) values (p_comentario, v_uid) on conflict do nothing;
  else
    delete from public.comunidad_servido where comentario_id = p_comentario and perfil_id = v_uid;
  end if;
  return (select count(*)::integer from public.comunidad_servido s where s.comentario_id = p_comentario and public.comunidad_autor_visible(s.perfil_id));
end $$;

-- Cuántos tienen cada comentario (de quien sigue dentro) y si lo tengo yo
create or replace function public.comunidad_servido_cuentas(p_comentarios uuid[])
returns table (comentario_id uuid, n integer, mio boolean)
language sql stable security definer set search_path = '' as $$
  select s.comentario_id, count(*)::integer, bool_or(s.perfil_id = auth.uid())
  from public.comunidad_servido s
  join public.comunidad_comentarios k on k.id = s.comentario_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and s.comentario_id = any (coalesce(p_comentarios, '{}')) and cardinality(coalesce(p_comentarios, '{}')) <= 300
    and public.comunidad_post_visible(k.post_id) and public.comunidad_autor_visible(s.perfil_id)
  group by s.comentario_id
$$;

-- A cuántas personas distintas ha ayudado alguien (las que han marcado «Me ha servido» en algún comentario suyo)
create or replace function public.comunidad_ayudados(p_perfil uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or not (public.es_coach() or public.comunidad_soy_miembro()) then 0 else (
    select count(distinct s.perfil_id)::integer
    from public.comunidad_servido s join public.comunidad_comentarios k on k.id = s.comentario_id
    where k.autor_id = p_perfil and public.comunidad_autor_visible(s.perfil_id)) end
$$;

-- ---------------------------------------------------------------------
-- 8. Los vídeos de técnica, en el muro (Pelayo, 19/12, 17:24: «Quiero poder subir vídeos de revisión técnica a la comunidad
--    para compartirlos»; decidido: lo comparte el atleta, el suyo, o el coach se lo propone y la app le pide permiso; y se ve el
--    vídeo con la corrección). El vídeo sigue siendo privado: solo lo ven los del equipo mientras su publicación esté a la vista
-- ---------------------------------------------------------------------
alter table public.comunidad_posts add column if not exists video_archivo_id uuid references public.archivos(id) on delete cascade;
alter table public.comunidad_posts add column if not exists tecnica jsonb;
create unique index if not exists comunidad_posts_video_unico on public.comunidad_posts (video_archivo_id) where video_archivo_id is not null;
alter table public.comunidad_posts drop constraint if exists comunidad_posts_141_validos;
alter table public.comunidad_posts add constraint comunidad_posts_141_validos check (
  (video_archivo_id is null or (tipo = 'post' and atleta_id is not null and texto is not null))
  and (tecnica is null or (video_archivo_id is not null and jsonb_typeof(tecnica) = 'object' and pg_column_size(tecnica) <= 8000))
);

-- Lo que se enseña de la corrección al compartir (una copia de ese momento): el ejercicio, la nota de técnica y los puntos clave
-- (bien, mal o no aplica; sin los segundos). Nunca los kilos de la serie, ni el tempo, ni la voz, ni la conversación del vídeo
create or replace function fbe_privado.comunidad_video_tecnica(p_archivo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'ejercicio', (select concat_ws(' ', e.nombre, nullif('(' || e.variante || ')', '()')) from public.sesion_ejercicios se join public.ejercicios e on e.id = se.ejercicio_id where se.id = a.sesion_ejercicio_id),
    'fecha', a.fecha,
    'nota', r.puntuacion,
    'puntos', (select jsonb_agg(jsonb_build_object('t', left(p ->> 't', 120), 'e', p ->> 'e'))
               from jsonb_array_elements(case when jsonb_typeof(r.checklist -> 'puntos') = 'array' then r.checklist -> 'puntos' else '[]'::jsonb end) p
               where p ->> 'e' in ('bien', 'mal')),
    'corregido', r.corregido_en is not null))
  from public.archivos a left join public.video_revisiones r on r.archivo_id = a.id
  where a.id = p_archivo
$$;

-- Al publicar con un vídeo: tiene que ser un vídeo de técnica de quien publica, y la corrección la copia la base (no vale la
-- que mande la app). Y un vídeo no se le pone ni se le cambia a una publicación ya hecha
create or replace function fbe_privado.comunidad_post_141() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.video_archivo_id is distinct from old.video_archivo_id or new.tecnica is distinct from old.tecnica then
      raise exception 'El vídeo de una publicación no se cambia' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.video_archivo_id is null then new.tecnica := null; return new; end if;
  if new.atleta_id is null or not exists (select 1 from public.archivos a where a.id = new.video_archivo_id and a.tipo = 'video_tecnica' and a.atleta_id = new.atleta_id) then
    raise exception 'Solo puedes compartir un vídeo de técnica tuyo' using errcode = '42501';
  end if;
  new.tecnica := coalesce(fbe_privado.comunidad_video_tecnica(new.video_archivo_id), '{}'::jsonb);
  new.tema := 'tecnica';
  return new;
end $$;
drop trigger if exists comunidad_post_141 on public.comunidad_posts;
create trigger comunidad_post_141 before insert or update on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_post_141();

-- Compartir en el muro un vídeo de técnica mío (uno por vídeo). Devuelve la publicación
create or replace function public.comunidad_compartir_video(p_archivo uuid, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_atleta uuid := public.mi_atleta_id();
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  v_id uuid;
begin
  if v_uid is null or v_atleta is null or not public.comunidad_soy_miembro() then raise exception 'Para compartir tienes que estar en la comunidad' using errcode = '42501'; end if;
  if not exists (select 1 from public.archivos a where a.id = p_archivo and a.tipo = 'video_tecnica' and a.atleta_id = v_atleta) then
    raise exception 'Solo puedes compartir un vídeo de técnica tuyo' using errcode = '42501';
  end if;
  if exists (select 1 from public.comunidad_posts x where x.video_archivo_id = p_archivo) then raise exception 'Ese vídeo ya está compartido en el equipo' using errcode = '22023'; end if;
  if v_texto is not null and char_length(v_texto) > 2000 then raise exception 'Hasta 2.000 letras' using errcode = '22023'; end if;
  v_texto := coalesce(v_texto, 'Mi vídeo de técnica');
  insert into public.comunidad_posts (tipo, autor_id, atleta_id, texto, video_archivo_id, retenida)
  values ('post', v_uid, v_atleta, v_texto, p_archivo, fbe_privado.comunidad_moderar_entrada(v_uid, true, v_texto))
  returning id into v_id;
  update public.comunidad_video_propuestas set estado = 'aceptada', respondido_en = now() where archivo_id = p_archivo and estado = 'pendiente';
  return v_id;
end $$;

-- ¿Se ve este archivo por estar compartido en el muro? (la ruta de un vídeo de técnica con su publicación a la vista)
create or replace function public.comunidad_video_visible(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.archivos a join public.comunidad_posts x on x.video_archivo_id = a.id
                 where a.ruta = p_ruta and a.tipo = 'video_tecnica' and public.comunidad_post_visible(x.id))
$$;
-- Una regla más de lectura en el bucket privado (se suma a las que hay: no cambia ninguna)
drop policy if exists fbe_archivos_comunidad_ver on storage.objects;
create policy fbe_archivos_comunidad_ver on storage.objects for select to authenticated
  using (bucket_id = 'archivos' and public.comunidad_video_visible(name));
-- La ruta del vídeo de una publicación que veo (la tabla archivos no la leen los demás): para pedir su enlace temporal
create or replace function public.comunidad_video_ruta(p_post uuid) returns text
language sql stable security definer set search_path = '' as $$
  select a.ruta from public.comunidad_posts x join public.archivos a on a.id = x.video_archivo_id
  where x.id = p_post and auth.uid() is not null and public.comunidad_post_visible(x.id)
$$;

-- El coach propone compartir un vídeo; el atleta dice que sí (y entonces lo comparte él) o que no
create table if not exists public.comunidad_video_propuestas (
  archivo_id     uuid primary key references public.archivos(id) on delete cascade,
  atleta_id      uuid not null references public.atletas(id) on delete cascade,
  estado         text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada')),
  propuesto_en   timestamptz not null default now(),
  respondido_en  timestamptz
);
create index if not exists comunidad_video_propuestas_atleta on public.comunidad_video_propuestas (atleta_id);
alter table public.comunidad_video_propuestas enable row level security;
drop policy if exists ver on public.comunidad_video_propuestas;
create policy ver on public.comunidad_video_propuestas for select to authenticated using (public.es_coach() or atleta_id = public.mi_atleta_id());
grant select on public.comunidad_video_propuestas to authenticated;

create or replace function public.comunidad_video_proponer(p_archivo uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.archivos;
  v_perfil uuid;
begin
  if not public.es_coach() then raise exception 'Solo el coach propone compartir un vídeo' using errcode = '42501'; end if;
  select * into a from public.archivos k where k.id = p_archivo and k.tipo = 'video_tecnica';
  if not found then raise exception 'Ese vídeo ya no está' using errcode = '22023'; end if;
  select d.perfil_id into v_perfil from fbe_privado.comunidad_dentro d where d.atleta_id = a.atleta_id;
  if v_perfil is null then raise exception 'Ese atleta no está en la comunidad' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_posts x where x.video_archivo_id = p_archivo) then raise exception 'Ese vídeo ya está compartido en el equipo' using errcode = '22023'; end if;
  insert into public.comunidad_video_propuestas (archivo_id, atleta_id) values (p_archivo, a.atleta_id)
  on conflict (archivo_id) do update set estado = 'pendiente', propuesto_en = now(), respondido_en = null
    where public.comunidad_video_propuestas.estado <> 'pendiente';
  perform fbe_privado.notificar_seguro(v_perfil, 'comunidad', 'Tu coach propone compartir un vídeo tuyo en el equipo',
    'Tú decides: no se comparte si no dices que sí.', '#videos/' || p_archivo, 'video-propuesta-' || p_archivo);
  return 'pendiente';
end $$;

-- El atleta responde: con «sí», se comparte (como si lo compartiera él); con «no», se queda como estaba. Devuelve la publicación o null
create or replace function public.comunidad_video_responder(p_archivo uuid, p_si boolean, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_atleta uuid := public.mi_atleta_id();
begin
  if auth.uid() is null or v_atleta is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_video_propuestas p where p.archivo_id = p_archivo and p.atleta_id = v_atleta and p.estado = 'pendiente') then
    raise exception 'Esa propuesta ya no está' using errcode = '22023';
  end if;
  if coalesce(p_si, false) then return public.comunidad_compartir_video(p_archivo, p_texto); end if;
  update public.comunidad_video_propuestas set estado = 'rechazada', respondido_en = now() where archivo_id = p_archivo and atleta_id = v_atleta;
  return null;
end $$;

-- ---------------------------------------------------------------------
-- 9. Salir (con lo de la 141) y lo nuevo para «Descargar mis datos»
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 141 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_141() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'gimnasio_y_estado', (select jsonb_build_object('gimnasio', m.gimnasio, 'estado', m.estado, 'estado_hasta', m.estado_hasta)
                          from public.comunidad_miembros m where m.perfil_id = auth.uid() order by m.creado_en desc limit 1),
    'mis_personas', coalesce((select jsonb_agg(jsonb_build_object(
                               'a', coalesce((select m.nombre from public.comunidad_miembros m where m.perfil_id = s.a_quien order by m.creado_en desc limit 1), 'Alguien del equipo'),
                               'con_aviso', s.avisar, 'desde', s.creado_en) order by s.creado_en)
                             from public.comunidad_seguidos s where s.quien = auth.uid()), '[]'::jsonb),
    'retos_entre_amigos', coalesce((select jsonb_agg(jsonb_build_object('titulo', r.titulo, 'tipo', r.tipo, 'medida', r.medida, 'objetivo', r.objetivo,
                                                                    'desde', r.desde, 'hasta', r.hasta, 'creado_por_mi', r.creado_por = auth.uid(), 'unido_en', k.unido_en) order by k.unido_en)
                                   from public.comunidad_retos_amigos_miembros k join public.comunidad_retos_amigos r on r.id = k.reto_id
                                   where k.perfil_id = auth.uid()), '[]'::jsonb),
    'competiciones', coalesce((select jsonb_agg(jsonb_build_object('titulo', c.titulo, 'deporte', c.deporte, 'fecha', c.fecha, 'lugar', c.lugar, 'resultado', c.resultado,
                                                               'creado_en', c.creado_en) order by c.fecha)
                              from public.comunidad_competiciones c where c.perfil_id = auth.uid()), '[]'::jsonb),
    'suerte_deseada', coalesce((select jsonb_agg(jsonb_build_object('competicion_id', s.competicion_id, 'desde', s.creado_en) order by s.creado_en)
                               from public.comunidad_competicion_suerte s where s.perfil_id = auth.uid()), '[]'::jsonb),
    'me_ha_servido', coalesce((select jsonb_agg(jsonb_build_object('comentario_id', s.comentario_id, 'desde', s.creado_en) order by s.creado_en)
                              from public.comunidad_servido s where s.perfil_id = auth.uid()), '[]'::jsonb),
    'videos_compartidos', coalesce((select jsonb_agg(jsonb_build_object('publicacion_id', x.id, 'texto', x.texto, 'compartido_en', x.creado_en, 'lo_que_se_ve', x.tecnica) order by x.creado_en)
                                   from public.comunidad_posts x where x.autor_id = auth.uid() and x.video_archivo_id is not null), '[]'::jsonb),
    'propuestas_de_compartir_video', coalesce((select jsonb_agg(jsonb_build_object('estado', p.estado, 'propuesto_en', p.propuesto_en, 'respondido_en', p.respondido_en) order by p.propuesto_en)
                                              from public.comunidad_video_propuestas p join public.atletas a on a.id = p.atleta_id where a.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 141
create or replace function public.comunidad_141() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 10. Permisos (como en la 140)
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

insert into public.fbe_migraciones (numero) values (141)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
