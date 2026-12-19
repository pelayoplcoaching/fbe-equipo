-- =====================================================================
-- FBE Equipo, migración 142: la comunidad, tanda B2 (primera parte): el amigo invisible de ánimos
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas» a las 15:52, la n.º 28 de «claude/propuesta-comunidad-50.md», que él mismo
-- puso entre las primeras «por las fechas»; «visto bueno a todo» a las 22:09; el estado, en «claude/comunidad-1219-estado.md»):
--   * El coach organiza un amigo invisible de ánimos de una semana (comunidad_amigo_rondas). Hasta el día antes de empezar,
--     quien quiera se apunta (comunidad_amigo_apuntados). El primer día, la base sortea a quién anima cada uno, en un círculo,
--     sin repetir y sin juntar a quien ha bloqueado a otro si se puede (comunidad_amigo_parejas). Hacen falta 3 personas.
--   * Durante la semana, cada uno manda a quien le ha tocado ánimos de una lista corta de frases (hasta 3 al día;
--     comunidad_amigo_animos): le llegan sin el nombre de quien los manda. Al terminar, cada uno ve quién era su amigo
--     invisible y a quién animaba. El coach solo ve cuántos se apuntan y cuántos ánimos hay, nunca las parejas.
--   * Sin texto libre: no hay nada que moderar ni nada que delate a quien escribe.
--   * comunidad_salir() y comunidad_mis_datos_142() con lo nuevo; comunidad_142(): la app sabe que la base ya lo tiene.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 141 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 142 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 142 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 142;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 141) then  -- (2) la anterior
    raise exception 'Falta la migración 141 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las tablas (sin políticas: todo va por sus funciones)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_amigo_rondas (
  id            uuid primary key default gen_random_uuid(),
  creado_por    uuid not null references public.perfiles(id) on delete cascade,
  empieza       date not null,
  acaba         date not null,
  sorteado_en   timestamptz,
  cancelada_en  timestamptz,
  motivo        text check (motivo in ('coach', 'pocos')),   -- por qué no salió
  creado_en     timestamptz not null default now(),
  check (acaba = empieza + 6),
  check ((cancelada_en is null) = (motivo is null))
);
create index if not exists comunidad_amigo_rondas_empieza on public.comunidad_amigo_rondas (empieza desc);
alter table public.comunidad_amigo_rondas enable row level security;

create table if not exists public.comunidad_amigo_apuntados (
  ronda_id     uuid not null references public.comunidad_amigo_rondas(id) on delete cascade,
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  atleta_id    uuid not null references public.atletas(id) on delete cascade,
  apuntado_en  timestamptz not null default now(),
  primary key (ronda_id, perfil_id)
);
create index if not exists comunidad_amigo_apuntados_perfil on public.comunidad_amigo_apuntados (perfil_id);
create index if not exists comunidad_amigo_apuntados_atleta on public.comunidad_amigo_apuntados (atleta_id);
alter table public.comunidad_amigo_apuntados enable row level security;

create table if not exists public.comunidad_amigo_parejas (
  ronda_id  uuid not null references public.comunidad_amigo_rondas(id) on delete cascade,
  de        uuid not null references public.perfiles(id) on delete cascade,   -- quien anima
  para      uuid not null references public.perfiles(id) on delete cascade,   -- a quién le ha tocado
  primary key (ronda_id, de),
  unique (ronda_id, para),
  check (de <> para)
);
create index if not exists comunidad_amigo_parejas_para on public.comunidad_amigo_parejas (para);
alter table public.comunidad_amigo_parejas enable row level security;

create table if not exists public.comunidad_amigo_animos (
  id         uuid primary key default gen_random_uuid(),
  ronda_id   uuid not null references public.comunidad_amigo_rondas(id) on delete cascade,
  de         uuid not null references public.perfiles(id) on delete cascade,
  para       uuid not null references public.perfiles(id) on delete cascade,
  frase      smallint not null check (frase between 0 and 7),
  creado_en  timestamptz not null default now()
);
create index if not exists comunidad_amigo_animos_ronda on public.comunidad_amigo_animos (ronda_id, de);
create index if not exists comunidad_amigo_animos_para on public.comunidad_amigo_animos (para);
create index if not exists comunidad_amigo_animos_de on public.comunidad_amigo_animos (de);
alter table public.comunidad_amigo_animos enable row level security;

-- ---------------------------------------------------------------------
-- 2. Las frases (las mismas que enseña la app: logica/amigo-invisible.js)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.comunidad_amigo_frase(p_frase smallint) returns text
language sql immutable set search_path = '' as $$
  select (array['¡A por la sesión de hoy! 💪', 'Se nota tu constancia.', 'Esta semana la vas a bordar.', 'Un día más sumando: ¡bien!',
                'Tu esfuerzo anima al equipo.', 'Descansa bien, que mañana toca.', '¡Vamos, que tú puedes!', 'Qué bien verte por aquí.'])[p_frase + 1]
$$;

-- ---------------------------------------------------------------------
-- 3. Organizar, cancelar y apuntarse
-- ---------------------------------------------------------------------
-- El coach organiza uno (empieza entre mañana y dentro de 30 días; dura una semana). Uno a la vez
create or replace function public.comunidad_amigo_organizar(p_empieza date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := fbe_privado.comunidad_hoy();
  v_id uuid;
begin
  if not public.es_coach() then raise exception 'Solo el coach organiza el amigo invisible' using errcode = '42501'; end if;
  if p_empieza is null or p_empieza < v_hoy + 1 or p_empieza > v_hoy + 30 then raise exception 'Que empiece entre mañana y dentro de un mes' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_amigo_rondas r where r.cancelada_en is null and r.acaba >= v_hoy) then
    raise exception 'Ya hay un amigo invisible organizado' using errcode = '22023';
  end if;
  insert into public.comunidad_amigo_rondas (creado_por, empieza, acaba) values (auth.uid(), p_empieza, p_empieza + 6) returning id into v_id;
  return v_id;
end $$;

-- El coach lo cancela (antes de que acabe). A quien se había apuntado le llega un aviso
create or replace function public.comunidad_amigo_cancelar(p_ronda uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.comunidad_amigo_rondas; k record;
begin
  if not public.es_coach() then raise exception 'Solo el coach cancela el amigo invisible' using errcode = '42501'; end if;
  select * into r from public.comunidad_amigo_rondas x where x.id = p_ronda for update;
  if not found or r.cancelada_en is not null or r.acaba < fbe_privado.comunidad_hoy() then raise exception 'Ese amigo invisible ya no está en marcha' using errcode = '22023'; end if;
  update public.comunidad_amigo_rondas set cancelada_en = now(), motivo = 'coach' where id = p_ronda;
  for k in select a.perfil_id from public.comunidad_amigo_apuntados a where a.ronda_id = p_ronda loop
    perform fbe_privado.notificar_seguro(k.perfil_id, 'comunidad', 'El amigo invisible se ha cancelado', 'Tu coach lo ha cancelado.', '#equipo', 'amigo-cancelado-' || p_ronda || '-' || k.perfil_id);
  end loop;
end $$;

-- Apuntarse (o borrarse) hasta el día antes de empezar
create or replace function public.comunidad_amigo_apuntarme(p_ronda uuid, p_si boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_atleta uuid := public.mi_atleta_id();
  r public.comunidad_amigo_rondas;
begin
  if v_uid is null or v_atleta is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into r from public.comunidad_amigo_rondas x where x.id = p_ronda;
  if not found or r.cancelada_en is not null or r.empieza <= fbe_privado.comunidad_hoy() then raise exception 'Ya no te puedes apuntar: el sorteo está hecho' using errcode = '22023'; end if;
  if coalesce(p_si, true) then
    insert into public.comunidad_amigo_apuntados (ronda_id, perfil_id, atleta_id) values (p_ronda, v_uid, v_atleta) on conflict do nothing;
  else
    delete from public.comunidad_amigo_apuntados where ronda_id = p_ronda and perfil_id = v_uid;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 4. El sorteo (el primer día, la primera vez que alguien lo mira) y los ánimos
-- ---------------------------------------------------------------------
-- En un círculo al azar: cada uno anima al siguiente. Se prueba hasta 50 órdenes para no juntar a quien ha bloqueado a otro (en
-- ningún sentido); si no se puede, vale el último. Solo quien sigue en la comunidad. Con menos de 3, no sale
create or replace function fbe_privado.comunidad_amigo_sortear(p_ronda uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.comunidad_amigo_rondas;
  v uuid[];
  n integer;
  intento integer := 0;
  choca boolean;
begin
  select * into r from public.comunidad_amigo_rondas x where x.id = p_ronda for update;
  if not found or r.sorteado_en is not null or r.cancelada_en is not null or r.empieza > fbe_privado.comunidad_hoy() then return; end if;
  select coalesce(array_agg(a.perfil_id), '{}') into v from public.comunidad_amigo_apuntados a
   where a.ronda_id = p_ronda and exists (select 1 from public.comunidad_miembros m where m.perfil_id = a.perfil_id and m.salido_en is null);
  n := coalesce(array_length(v, 1), 0);
  if n < 3 then
    update public.comunidad_amigo_rondas set cancelada_en = now(), motivo = 'pocos' where id = p_ronda;
    for i in 1..n loop
      perform fbe_privado.notificar_seguro(v[i], 'comunidad', 'El amigo invisible no ha salido', 'Hacían falta al menos 3 personas.', '#equipo', 'amigo-pocos-' || p_ronda || '-' || v[i]);
    end loop;
    return;
  end if;
  loop
    intento := intento + 1;
    select array_agg(x order by random()) into v from unnest(v) x;
    select exists (select 1 from generate_series(1, n) i join public.comunidad_bloqueos b
                     on (b.quien = v[i] and b.a_quien = v[(i % n) + 1]) or (b.quien = v[(i % n) + 1] and b.a_quien = v[i])) into choca;
    exit when not choca or intento >= 50;
  end loop;
  insert into public.comunidad_amigo_parejas (ronda_id, de, para) select p_ronda, v[i], v[(i % n) + 1] from generate_series(1, n) i;
  update public.comunidad_amigo_rondas set sorteado_en = now() where id = p_ronda;
  for i in 1..n loop
    perform fbe_privado.notificar_seguro(v[i], 'comunidad', 'Ya tienes amigo invisible 🎁', 'Entra en Equipo para ver a quién te toca animar esta semana.', '#equipo', 'amigo-sorteo-' || p_ronda || '-' || v[i]);
  end loop;
end $$;

-- La ronda de la que se habla: la última organizada que no lleva más de una semana terminada (o cancelada)
create or replace function fbe_privado.comunidad_amigo_ronda() returns uuid
language sql stable security definer set search_path = '' as $$
  select r.id from public.comunidad_amigo_rondas r
   where (r.cancelada_en is null and r.acaba + 7 >= fbe_privado.comunidad_hoy())
      or (r.cancelada_en is not null and r.cancelada_en >= now() - interval '7 days')
   order by r.empieza desc, r.creado_en desc limit 1
$$;

-- Mandar un ánimo a quien me ha tocado (hasta 3 al día). Le llega sin mi nombre
create or replace function public.comunidad_amigo_animar(p_frase smallint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_ronda uuid := fbe_privado.comunidad_amigo_ronda();
  r public.comunidad_amigo_rondas;
  v_para uuid;
  v_id uuid;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_frase is null or p_frase not between 0 and 7 then raise exception 'Ese ánimo no existe' using errcode = '22023'; end if;
  if v_ronda is not null then perform fbe_privado.comunidad_amigo_sortear(v_ronda); end if;
  select * into r from public.comunidad_amigo_rondas x where x.id = v_ronda;
  if not found or r.sorteado_en is null or r.cancelada_en is not null or v_hoy not between r.empieza and r.acaba then
    raise exception 'El amigo invisible no está en marcha' using errcode = '22023';
  end if;
  select p.para into v_para from public.comunidad_amigo_parejas p where p.ronda_id = r.id and p.de = v_uid;
  if v_para is null then raise exception 'No estás en este amigo invisible' using errcode = '22023'; end if;
  if not exists (select 1 from public.comunidad_miembros m where m.perfil_id = v_para and m.salido_en is null) then
    raise exception 'Esa persona ya no está en el equipo' using errcode = '22023';
  end if;
  if (select count(*) from public.comunidad_amigo_animos a where a.ronda_id = r.id and a.de = v_uid
        and (a.creado_en at time zone 'Europe/Madrid')::date = v_hoy) >= 3 then
    raise exception 'Hoy ya le has mandado tres ánimos: mañana, más' using errcode = '22023';
  end if;
  insert into public.comunidad_amigo_animos (ronda_id, de, para, frase) values (r.id, v_uid, v_para, p_frase) returning id into v_id;
  perform fbe_privado.notificar_seguro(v_para, 'comunidad', 'Tu amigo invisible te ha animado 🎁', fbe_privado.comunidad_amigo_frase(p_frase), '#equipo', 'amigo-animo-' || v_id);
end $$;

-- Lo que ve cada uno (null si no hay ninguno o no está en la comunidad). El coach, solo recuentos
create or replace function public.comunidad_amigo() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_coach boolean := public.es_coach();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_ronda uuid;
  r public.comunidad_amigo_rondas;
  v_estado text;
  v_para uuid;
  v_de uuid;
begin
  if v_uid is null or not (v_coach or public.comunidad_soy_miembro()) then return null; end if;
  v_ronda := fbe_privado.comunidad_amigo_ronda();
  if v_ronda is null then return null; end if;
  perform fbe_privado.comunidad_amigo_sortear(v_ronda);
  select * into r from public.comunidad_amigo_rondas x where x.id = v_ronda;
  v_estado := case when r.cancelada_en is not null then 'cancelada' when v_hoy < r.empieza then 'apuntarse' when v_hoy <= r.acaba then 'en_marcha' else 'terminada' end;
  if not v_coach then
    select p.para into v_para from public.comunidad_amigo_parejas p where p.ronda_id = r.id and p.de = v_uid;
    if v_estado = 'terminada' then select p.de into v_de from public.comunidad_amigo_parejas p where p.ronda_id = r.id and p.para = v_uid; end if;
  end if;
  return jsonb_build_object(
    'id', r.id, 'empieza', r.empieza, 'acaba', r.acaba, 'estado', v_estado, 'motivo', r.motivo, 'coach', v_coach,
    'apuntados', (select count(*) from public.comunidad_amigo_apuntados a where a.ronda_id = r.id),
    'yo_apuntado', exists (select 1 from public.comunidad_amigo_apuntados a where a.ronda_id = r.id and a.perfil_id = v_uid),
    'participantes', (select count(*) from public.comunidad_amigo_parejas p where p.ronda_id = r.id),
    'total_animos', (select count(*) from public.comunidad_amigo_animos a where a.ronda_id = r.id),
    'a_quien', case when v_para is null then null else jsonb_build_object('perfil_id', v_para, 'nombre', fbe_privado.comunidad_nombre(v_para)) end,
    'era', case when v_de is null then null else jsonb_build_object('perfil_id', v_de, 'nombre', fbe_privado.comunidad_nombre(v_de)) end,
    'mandados', (select count(*) from public.comunidad_amigo_animos a where a.ronda_id = r.id and a.de = v_uid),
    'mandados_hoy', (select count(*) from public.comunidad_amigo_animos a where a.ronda_id = r.id and a.de = v_uid and (a.creado_en at time zone 'Europe/Madrid')::date = v_hoy),
    'recibidos', coalesce((select jsonb_agg(jsonb_build_object('frase', a.frase, 'en', a.creado_en) order by a.creado_en)
                           from public.comunidad_amigo_animos a where a.ronda_id = r.id and a.para = v_uid), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------
-- 5. Salir de la comunidad, «Descargar mis datos» y la sonda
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 142 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_142() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'amigo_invisible_apuntado', coalesce((select jsonb_agg(jsonb_build_object('empieza', r.empieza, 'acaba', r.acaba, 'apuntado_en', k.apuntado_en) order by r.empieza)
                                         from public.comunidad_amigo_apuntados k join public.comunidad_amigo_rondas r on r.id = k.ronda_id
                                         where k.perfil_id = auth.uid()), '[]'::jsonb),
    'amigo_invisible_animabas_a', coalesce((select jsonb_agg(jsonb_build_object('empieza', r.empieza, 'a', fbe_privado.comunidad_nombre(p.para)) order by r.empieza)
                                           from public.comunidad_amigo_parejas p join public.comunidad_amigo_rondas r on r.id = p.ronda_id
                                           where p.de = auth.uid()), '[]'::jsonb),
    'amigo_invisible_animos_mandados', coalesce((select jsonb_agg(jsonb_build_object('frase', fbe_privado.comunidad_amigo_frase(a.frase), 'en', a.creado_en) order by a.creado_en)
                                                from public.comunidad_amigo_animos a where a.de = auth.uid()), '[]'::jsonb),
    'amigo_invisible_animos_recibidos', coalesce((select jsonb_agg(jsonb_build_object('frase', fbe_privado.comunidad_amigo_frase(a.frase), 'en', a.creado_en,
                                                                                     'de', case when r.acaba < fbe_privado.comunidad_hoy() then fbe_privado.comunidad_nombre(a.de) end) order by a.creado_en)
                                                 from public.comunidad_amigo_animos a join public.comunidad_amigo_rondas r on r.id = a.ronda_id
                                                 where a.para = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 142
create or replace function public.comunidad_142() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 6. Permisos (como en la 141)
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

insert into public.fbe_migraciones (numero) values (142)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
