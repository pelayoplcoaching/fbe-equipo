-- =====================================================================
-- FBE Equipo, migración 145: la comunidad, tanda B2 (tercera parte): retos de protocolos y de técnica, mensajes por el
-- camino y clubes de hitos
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38, «ponte de
-- momento con la uno», lo que queda de la comunidad):
--   1. (n.º 18 y 19) Retos que cuentan otra cosa (comunidad_retos.medida): los días que cada uno marca un protocolo
--      ('protocolo', con comunidad_retos.protocolo) o los vídeos de técnica que manda a su coach ('tecnica'). Del protocolo
--      solo cuenta los días marcados; de los vídeos, cuántos: nunca se enseñan ni se leen. Los protocolos que valen para un
--      reto son los de luz, el móvil fuera del dormitorio, caminar y la movilidad (nada de alimentación, sueño con
--      suplementos, alcohol ni estrés: eso no se comparte).
--   2. (n.º 22) Mensajes por el camino (comunidad_reto_mensajes): el coach deja en un reto hasta tres mensajes, al 25, al 50 y
--      al 75 %. Cada atleta ve el suyo cuando llega a ese punto: en un reto de cada uno, con lo suyo; entre todos, con el total;
--      por equipos, con el de su equipo. Hasta entonces solo ve que hay un mensaje esperando (no su texto).
--   3. (n.º 20) Clubes de hitos (comunidad_clubes): los define el coach («Primera dominada», «100 sesiones», «Un año en el
--      equipo»). Los de sesiones, semanas completas o meses en el equipo se llenan solos (sale quien llega a la cifra, salvo
--      quien no sale en el ranking, como en los retos); en los «propios» entra quien dice que lo ha conseguido
--      (comunidad_club_miembros) y el coach puede sacar a alguien.
--   Al salir de la comunidad se sale de los clubes propios. «Descargar mis datos» los lleva (comunidad_mis_datos_145).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 144 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 145 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 145 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 145;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 144) then  -- (2) la anterior
    raise exception 'Falta la migración 144 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Retos de un protocolo y de vídeos de técnica (n.º 18 y 19)
-- ---------------------------------------------------------------------
alter table public.comunidad_retos add column if not exists protocolo text;

-- Hasta cuánto puede pedir un reto (042): los días de un protocolo, como mucho los del año; los vídeos, 50 cada uno
create or replace function public.comunidad_reto_maximo(p_modo text, p_medida text) returns integer
language plpgsql immutable set search_path = '' as $$
begin
  return case
    when p_modo not in ('individual', 'equipo', 'equipos') then 0
    when p_medida = 'sesiones' then case when p_modo = 'individual' then 100 else 5000 end
    when p_medida = 'cardio' then case when p_modo = 'individual' then 3000 else 30000 end
    when p_medida = 'semanas' then case when p_modo = 'individual' then 52 else 1000 end
    when p_medida = 'protocolo' then case when p_modo = 'individual' then 366 else 10000 end
    when p_medida = 'tecnica' then case when p_modo = 'individual' then 50 else 1000 end
    else 0 end;
exception when others then
  return 0;
end $$;

alter table public.comunidad_retos drop constraint if exists comunidad_retos_validos;
alter table public.comunidad_retos add constraint comunidad_retos_validos check (
  char_length(titulo) between 1 and 80 and public.texto_visible(titulo)
  and (descripcion is null or (char_length(descripcion) between 1 and 500 and public.texto_visible(descripcion)))
  and desde >= date '2020-01-01' and hasta < date '2100-01-01' and hasta >= desde and hasta - desde <= 366
  and modo in ('individual', 'equipo', 'equipos')
  and medida in ('sesiones', 'cardio', 'semanas', 'protocolo', 'tecnica')
  and objetivo between 1 and public.comunidad_reto_maximo(modo, medida)
  and (modo = 'equipos') = (equipos is not null)
  and (equipos is null or public.comunidad_equipos_validos(equipos))
  -- (145) el protocolo, solo en los retos de un protocolo y de los que se pueden compartir
  and (medida = 'protocolo') = (protocolo is not null)
  and (protocolo is null or protocolo in ('luz-manana', 'luz-tarde', 'luz-baja', 'movil-fuera', 'caminar', 'movilidad'))
);

-- Lo que lleva un atleta en un reto (042), con lo nuevo: los días que ha marcado el protocolo (hasta hoy) y los vídeos de
-- técnica que ha mandado (uno por serie: el segundo ángulo de la misma serie no cuenta)
create or replace function fbe_privado.comunidad_valor_reto(p_reto uuid, p_atleta uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when r.medida = 'cardio' and not coalesce((select m.cardio_en_retos from public.comunidad_miembros m where m.atleta_id = p_atleta), false) then 0
      when r.medida = 'protocolo' then (
        select count(*)::integer from public.protocolos_hechos h
        where h.atleta_id = p_atleta and h.protocolo = r.protocolo and h.fecha between r.desde and least(r.hasta, fbe_privado.comunidad_hoy()))
      when r.medida = 'tecnica' then (
        select count(*)::integer from public.archivos f
        where f.atleta_id = p_atleta and f.tipo = 'video_tecnica' and f.angulo_de is null and f.fecha between r.desde and r.hasta)
      else fbe_privado.comunidad_valor(r.medida, p_atleta, r.desde, r.hasta) end
    from public.comunidad_retos r where r.id = p_reto), 0)
$$;

-- ---------------------------------------------------------------------
-- 2. Mensajes por el camino (n.º 22)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_reto_mensajes (
  reto_id     uuid not null references public.comunidad_retos(id) on delete cascade,
  porcentaje  smallint not null check (porcentaje in (25, 50, 75)),
  texto       text not null check (char_length(texto) between 3 and 280 and public.texto_visible(texto)),
  creado_en   timestamptz not null default now(),
  primary key (reto_id, porcentaje)
);
alter table public.comunidad_reto_mensajes enable row level security;
revoke all on public.comunidad_reto_mensajes from public, anon, authenticated;

-- Lo que cuenta para abrir los mensajes de alguien: en un reto de cada uno, lo suyo; entre todos, el total; por equipos, el de
-- su equipo (si no está en ninguno, nada)
create or replace function fbe_privado.comunidad_reto_avance(p_reto uuid, p_atleta uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case r.modo
      when 'equipo' then fbe_privado.comunidad_total_reto(r.id)
      when 'equipos' then (select fbe_privado.comunidad_total_equipo(r.id, x.equipo) from public.comunidad_reto_equipos x
                           where x.reto_id = r.id and x.atleta_id = p_atleta)
      else fbe_privado.comunidad_valor_reto(r.id, p_atleta) end
    from public.comunidad_retos r where r.id = p_reto), 0)
$$;

-- El coach pone (o cambia) el mensaje de un punto del reto; vacío, lo quita
create or replace function public.comunidad_reto_mensaje_poner(p_reto uuid, p_porcentaje integer, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_t text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
begin
  if not public.es_coach() then raise exception 'Solo el coach deja mensajes en un reto' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_retos r where r.id = p_reto) then raise exception 'Ese reto no existe' using errcode = '22023'; end if;
  if p_porcentaje is null or p_porcentaje not in (25, 50, 75) then raise exception 'Al 25, al 50 o al 75 %%' using errcode = '22023'; end if;
  if v_t = '' then delete from public.comunidad_reto_mensajes where reto_id = p_reto and porcentaje = p_porcentaje; return; end if;
  if char_length(v_t) not between 3 and 280 then raise exception 'El mensaje, entre 3 y 280 letras' using errcode = '22023'; end if;
  insert into public.comunidad_reto_mensajes (reto_id, porcentaje, texto) values (p_reto, p_porcentaje::smallint, v_t)
  on conflict (reto_id, porcentaje) do update set texto = excluded.texto, creado_en = now();
end $$;

-- Los mensajes: el coach, todos; cada miembro, los de cada reto, con el texto solo de los que ya ha abierto
create or replace function public.comunidad_reto_mensajes()
returns table (reto_id uuid, porcentaje smallint, texto text, abierto boolean)
language sql stable security definer set search_path = '' as $$
  with yo as (select d.atleta_id from fbe_privado.comunidad_dentro d where d.perfil_id = auth.uid())
  select m.reto_id, m.porcentaje,
    case when public.es_coach() or a.abierto then m.texto end,
    case when public.es_coach() then null else a.abierto end
  from public.comunidad_reto_mensajes m
  join public.comunidad_retos r on r.id = m.reto_id
  left join lateral (
    select (select fbe_privado.comunidad_reto_avance(r.id, yo.atleta_id) from yo) * 100 >= r.objetivo * m.porcentaje as abierto
  ) a on true
  where auth.uid() is not null and (public.es_coach() or exists (select 1 from yo))
  order by m.reto_id, m.porcentaje
$$;

-- ---------------------------------------------------------------------
-- 3. Clubes de hitos (n.º 20)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_clubes (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  tipo        text not null,
  meta        integer,
  creado_por  uuid references public.perfiles(id) on delete set null,
  creado_en   timestamptz not null default now()
);
alter table public.comunidad_clubes drop constraint if exists comunidad_clubes_validos;
alter table public.comunidad_clubes add constraint comunidad_clubes_validos check (
  char_length(titulo) between 3 and 60 and public.texto_visible(titulo)
  and tipo in ('sesiones', 'semanas', 'meses', 'propio')
  and (tipo = 'propio') = (meta is null)
  and (meta is null or meta between 1 and case tipo when 'sesiones' then 5000 when 'semanas' then 520 else 120 end)
);
alter table public.comunidad_clubes enable row level security;
revoke all on public.comunidad_clubes from public, anon, authenticated;

create table if not exists public.comunidad_club_miembros (
  club_id    uuid not null references public.comunidad_clubes(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  desde      timestamptz not null default now(),
  primary key (club_id, perfil_id)
);
create index if not exists comunidad_club_miembros_perfil on public.comunidad_club_miembros (perfil_id);
alter table public.comunidad_club_miembros enable row level security;
revoke all on public.comunidad_club_miembros from public, anon, authenticated;

-- El coach crea un club (como mucho 12)
create or replace function public.comunidad_club_crear(p_titulo text, p_tipo text, p_meta integer default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_t text := btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if not public.es_coach() then raise exception 'Solo el coach crea los clubes' using errcode = '42501'; end if;
  if char_length(v_t) not between 3 and 60 then raise exception 'El nombre del club, entre 3 y 60 letras' using errcode = '22023'; end if;
  if coalesce(p_tipo, '') not in ('sesiones', 'semanas', 'meses', 'propio') then raise exception 'Ese tipo de club no existe' using errcode = '22023'; end if;
  if p_tipo <> 'propio' and (p_meta is null or p_meta < 1 or p_meta > case p_tipo when 'sesiones' then 5000 when 'semanas' then 520 else 120 end) then
    raise exception 'La cifra del club, de 1 a %', case p_tipo when 'sesiones' then '5000 sesiones' when 'semanas' then '520 semanas' else '120 meses' end using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('comunidad_clubes'));
  if (select count(*) from public.comunidad_clubes) >= 12 then raise exception 'Ya hay 12 clubes: borra uno para crear otro' using errcode = '22023'; end if;
  insert into public.comunidad_clubes (titulo, tipo, meta, creado_por)
  values (v_t, p_tipo, case when p_tipo = 'propio' then null else p_meta end, auth.uid()) returning id into v_id;
  return v_id;
end $$;

create or replace function public.comunidad_club_borrar(p_club uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach borra los clubes' using errcode = '42501'; end if;
  delete from public.comunidad_clubes where id = p_club;
end $$;

-- Entrar en un club propio («Lo he conseguido»). En los que se llenan solos no se entra a mano
create or replace function public.comunidad_club_entrar(p_club uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_clubes c where c.id = p_club) then raise exception 'Ese club no existe' using errcode = '22023'; end if;
  if not exists (select 1 from public.comunidad_clubes c where c.id = p_club and c.tipo = 'propio') then raise exception 'En este club se entra solo, al llegar a su cifra' using errcode = '22023'; end if;
  insert into public.comunidad_club_miembros (club_id, perfil_id) values (p_club, v_uid) on conflict do nothing;
end $$;

-- Salir de un club propio; el coach saca a alguien (p_perfil)
create or replace function public.comunidad_club_salir(p_club uuid, p_perfil uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  if p_perfil is not null and p_perfil <> auth.uid() and not public.es_coach() then raise exception 'Solo el coach saca a alguien de un club' using errcode = '42501'; end if;
  delete from public.comunidad_club_miembros where club_id = p_club and perfil_id = coalesce(p_perfil, auth.uid());
end $$;

-- Los clubes, con quién está en cada uno. Los que se llenan solos: quien llega a la cifra (sesiones que cuentan desde siempre,
-- semanas completas o meses desde que es atleta del equipo), sin quien no sale en el ranking salvo uno mismo y para el coach;
-- los propios: quien ha entrado (y sigue en la comunidad). mi_valor: lo que lleva uno en los que se llenan solos
create or replace function public.comunidad_clubes()
returns table (id uuid, titulo text, tipo text, meta integer, n integer, personas jsonb, mio boolean, mi_valor integer)
language sql stable security definer set search_path = '' as $$
  with valores as (
    select d.atleta_id, d.perfil_id, d.nombre, d.sin_ranking,
      fbe_privado.comunidad_hechas(d.atleta_id, date '2000-01-01', fbe_privado.comunidad_hoy()) as sesiones,
      (select count(*)::integer from fbe_privado.comunidad_semanas_de(array[d.atleta_id]) w where w.hechas >= w.previstas) as semanas,
      (select (extract(year from age(fbe_privado.comunidad_hoy(), a.fecha_alta)) * 12 + extract(month from age(fbe_privado.comunidad_hoy(), a.fecha_alta)))::integer
       from public.atletas a where a.id = d.atleta_id) as meses
    from fbe_privado.comunidad_dentro d
  ), dentro as (
    select c.id as club_id, v.perfil_id, v.nombre, null::timestamptz as desde
    from public.comunidad_clubes c join valores v on c.tipo <> 'propio'
      and case c.tipo when 'sesiones' then v.sesiones when 'semanas' then v.semanas else v.meses end >= c.meta
      and (not v.sin_ranking or v.perfil_id = auth.uid() or public.es_coach())
    union all
    select k.club_id, v.perfil_id, v.nombre, k.desde
    from public.comunidad_club_miembros k join valores v on v.perfil_id = k.perfil_id
  )
  select c.id, c.titulo, c.tipo, c.meta,
    (select count(*)::integer from dentro x where x.club_id = c.id),
    coalesce((select jsonb_agg(jsonb_build_object('perfil_id', x.perfil_id, 'nombre', x.nombre, 'desde', x.desde) order by x.desde nulls last, x.nombre)
              from dentro x where x.club_id = c.id), '[]'::jsonb),
    exists (select 1 from dentro x where x.club_id = c.id and x.perfil_id = auth.uid()),
    case when c.tipo = 'propio' then null
         else (select case c.tipo when 'sesiones' then v.sesiones when 'semanas' then v.semanas else v.meses end from valores v where v.perfil_id = auth.uid()) end
  from public.comunidad_clubes c
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
  order by c.creado_en, c.titulo
$$;

-- ---------------------------------------------------------------------
-- 4. Salir de la comunidad, «Descargar mis datos» y la sonda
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
  -- (145) los clubes en los que había entrado diciendo que lo había conseguido
  delete from public.comunidad_club_miembros where perfil_id = v_uid;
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

-- Lo de la 145 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»: los clubes en los que entró
create or replace function public.comunidad_mis_datos_145() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'clubes', coalesce((select jsonb_agg(jsonb_build_object('club', c.titulo, 'desde', k.desde) order by k.desde)
                        from public.comunidad_club_miembros k join public.comunidad_clubes c on c.id = k.club_id
                        where k.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 145
create or replace function public.comunidad_145() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 5. Permisos (como en la 144)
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
-- (144) el 💪 desde el aviso: solo el servidor (la función «animar-aviso», con la clave de servicio)
revoke execute on function public.comunidad_reaccion_desde_aviso(uuid, uuid) from public, anon, authenticated;
grant execute on function public.comunidad_reaccion_desde_aviso(uuid, uuid) to service_role;

insert into public.fbe_migraciones (numero) values (145)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
