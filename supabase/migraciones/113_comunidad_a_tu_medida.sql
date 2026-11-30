-- =====================================================================
-- FBE Equipo, migración 113: la comunidad, a tu medida
--
-- Por qué (Pelayo, 30/11/2026: «adelante con todo»; la lista, en el documento «Comunidad: 20 mejoras de funcionalidad y 50 de
-- belleza»; el estado, en «claude/comunidad-70-mejoras-estado.md»):
--   * Bloquear a alguien (Apple lo pide en las apps donde la gente publica, norma 1.2): comunidad_bloqueos. Entre los dos dejan
--     de verse lo que publican, comentan y reaccionan (comunidad_autor_visible), no se pueden mencionar, ni mandar ánimo, ni dar
--     la bienvenida, ni invitarse a ser compañeros de racha, padrinos o a un duelo; lo que tenían en común se termina. El coach
--     ni bloquea ni puede ser bloqueado (modera con lo de siempre). Lo ve solo quien bloquea.
--   * Editar una publicación en sus primeros 15 minutos, con la marca «editado» (editado_en): comunidad_editar_post(). Pasa el
--     mismo filtro de palabras que al publicar.
--   * Seguir una publicación (avisa de cada comentario nuevo) o dejar de seguirla (ni un aviso más de ella): comunidad_seguimientos.
--   * Pausar la comunidad (ni avisos ni números) y los avisos a tu medida (todo; solo menciones, respuestas y los avisos del
--     coach; o nada): pausa_hasta y avisos en comunidad_miembros. Los aplica un filtro antes de guardar cada notificación de la
--     comunidad (comunidad_filtrar_aviso), que también calla lo de las publicaciones que has dejado de seguir.
--   * Notas de voz de hasta un minuto en los comentarios y en las preguntas al coach (audio_ruta y audio_seg), en el bucket
--     «comunidad», con las mismas reglas que las fotos.
--   * Un vídeo del canal de YouTube en un aviso del coach (video_id y video_titulo).
--   * Una frase que describe las fotos, para los lectores de pantalla (foto_alt).
--   * Hasta 3 publicaciones tuyas fijadas en tu perfil del equipo (fijada_perfil_en): comunidad_fijar_en_perfil().
--   * Las normas propias del equipo, que escribe el coach y cada atleta acepta (normas_equipo en comunidad_ajustes y
--     normas_equipo_leidas_en en comunidad_miembros).
--   * Cuántos han visto los avisos del coach (comunidad_lecturas) y cuántos publican, solo miran o llevan dos semanas sin entrar
--     (ultima_visita): comunidad_vistos() y comunidad_participacion(). Solo números, sin nombres (decisión de Pelayo, 30/11/2026):
--     así no cambia lo que se acepta al entrar en el equipo.
--   * comunidad_mis_datos_113(): lo nuevo de cada uno, para «Descargar mis datos» (con comunidad_mis_datos()).
--   * comunidad_113(): no hace nada; la app la llama para saber que la base ya tiene esto.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 112 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 113 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 113 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 113;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 112) then  -- (2) la anterior
    raise exception 'Falta la migración 112 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Bloquear
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_bloqueos (
  quien      uuid not null references public.perfiles(id) on delete cascade,   -- quien bloquea
  a_quien    uuid not null references public.perfiles(id) on delete cascade,   -- a quien bloquea
  creado_en  timestamptz not null default now(),
  primary key (quien, a_quien),
  check (quien <> a_quien)
);
create index if not exists comunidad_bloqueos_a_quien on public.comunidad_bloqueos (a_quien);
alter table public.comunidad_bloqueos enable row level security;
drop policy if exists propio_ver on public.comunidad_bloqueos;
create policy propio_ver on public.comunidad_bloqueos for select to authenticated using (quien = auth.uid());
revoke all on public.comunidad_bloqueos from public, anon, authenticated;
grant select on public.comunidad_bloqueos to authenticated;
grant all on public.comunidad_bloqueos to service_role;

-- ¿Se han bloqueado (uno a otro, en cualquier sentido)?
create or replace function fbe_privado.comunidad_hay_bloqueo(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_a is not null and p_b is not null and p_a <> p_b and exists (
    select 1 from public.comunidad_bloqueos k where (k.quien = p_a and k.a_quien = p_b) or (k.quien = p_b and k.a_quien = p_a))
$$;

-- Lo de alguien se ve si está dentro (o es el coach) y, desde la 113, si entre los dos no hay un bloqueo (el coach lo ve todo).
-- La usan las reglas de las publicaciones, los comentarios, las reacciones, los votos, los ánimos, las bienvenidas, las
-- parejas y los asistentes a los eventos: con esto, todo eso deja de verse entre los dos.
create or replace function public.comunidad_autor_visible(p_perfil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (public.es_coach() or public.comunidad_soy_miembro()) and (
    exists (select 1 from public.perfiles p where p.id = p_perfil and p.rol = 'coach')
    or exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p_perfil))
    and (public.es_coach() or not fbe_privado.comunidad_hay_bloqueo(auth.uid(), p_perfil))
$$;

-- Las menciones que valen: de los de dentro (o el coach), sin uno mismo, sin repetir, como mucho 5 y, desde la 113, sin quien
-- tenga un bloqueo con el autor (no se le puede mencionar). La usan el disparador de siempre y comunidad_editar_post()
create or replace function fbe_privado.comunidad_menciones_validas(p_autor uuid, p_menciones uuid[]) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select array_agg(m.x order by m.o)
    from (select u.x, min(u.o) as o
          from unnest(coalesce(p_menciones, '{}'::uuid[])) with ordinality as u(x, o)
          where u.x is not null and u.x is distinct from p_autor
            and (exists (select 1 from public.perfiles p where p.id = u.x and p.rol = 'coach')
                 or exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = u.x))
            and not fbe_privado.comunidad_hay_bloqueo(p_autor, u.x)
          group by u.x order by min(u.o) limit 5) m), '{}'::uuid[])
$$;
create or replace function fbe_privado.comunidad_menciones_limpiar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.menciones := fbe_privado.comunidad_menciones_validas(new.autor_id, new.menciones);
  return new;
end $$;

-- Ni ánimo, ni bienvenida, ni invitación a ser compañeros, padrinos o a un duelo entre dos que se han bloqueado
create or replace function fbe_privado.comunidad_sin_bloqueo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_a uuid;
  v_b uuid;
begin
  if tg_table_name = 'comunidad_padrinos' then
    v_a := (to_jsonb(new) ->> 'nuevo')::uuid; v_b := (to_jsonb(new) ->> 'padrino')::uuid;
  else
    v_a := (to_jsonb(new) ->> 'de')::uuid; v_b := (to_jsonb(new) ->> 'para')::uuid;
  end if;
  if fbe_privado.comunidad_hay_bloqueo(v_a, v_b) then
    raise exception 'Con esta persona no se puede' using errcode = '42501';
  end if;
  return new;
end $$;
do $$
declare t text;
begin
  foreach t in array array['comunidad_animos', 'comunidad_bienvenidas', 'comunidad_companeros', 'comunidad_duelos', 'comunidad_padrinos'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_ab_sin_bloqueo', t);
      execute format('create trigger %I before insert on public.%I for each row execute function fbe_privado.comunidad_sin_bloqueo()', t || '_ab_sin_bloqueo', t);
    end if;
  end loop;
end $$;

-- Bloquear a alguien del equipo. Lo que tenían en común (la pareja de racha o la invitación, el duelo de esta semana o de la
-- siguiente, el padrino) se termina, y se retiran los avisos pendientes que vienen de esa persona
create or replace function public.comunidad_bloquear(p_perfil uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  c record;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then
    raise exception 'Para bloquear a alguien tienes que estar en la comunidad' using errcode = '42501';
  end if;
  if p_perfil is null or p_perfil = v_uid then raise exception 'A ti no te puedes bloquear' using errcode = '22023'; end if;
  if exists (select 1 from public.perfiles p where p.id = p_perfil and p.rol = 'coach') then
    raise exception 'Al coach no se le puede bloquear' using errcode = '22023';
  end if;
  if not exists (select 1 from public.comunidad_miembros m where m.perfil_id = p_perfil) then
    raise exception 'Esa persona no está en el equipo' using errcode = '22023';
  end if;
  if (select count(*) from public.comunidad_bloqueos k where k.quien = v_uid) >= 200 then
    raise exception 'Has llegado al límite de personas bloqueadas' using errcode = '54000';
  end if;
  insert into public.comunidad_bloqueos (quien, a_quien) values (v_uid, p_perfil) on conflict do nothing;
  for c in delete from public.comunidad_companeros x
           where (x.de = v_uid and x.para = p_perfil) or (x.de = p_perfil and x.para = v_uid) returning x.id, x.de, x.para loop
    delete from public.notificaciones n where n.estado = 'pendiente'
      and (n.clave = 'comunidad_companero:' || c.de || ':' || c.para or n.clave = 'comunidad_companero_si:' || c.id
           or n.clave like 'comunidad_pareja:' || c.id || ':%');
  end loop;
  delete from public.comunidad_duelos d
  where ((d.de = v_uid and d.para = p_perfil) or (d.de = p_perfil and d.para = v_uid)) and d.semana + 6 >= fbe_privado.comunidad_hoy();
  update public.comunidad_padrinos x set terminado_en = coalesce(x.terminado_en, now())
  where ((x.nuevo = v_uid and x.padrino = p_perfil) or (x.nuevo = p_perfil and x.padrino = v_uid)) and x.hasta >= fbe_privado.comunidad_hoy();
  delete from public.notificaciones n
  where n.usuario_id = v_uid and n.estado = 'pendiente' and n.tipo = 'comunidad'
    and (strpos(n.clave, p_perfil::text) > 0 or strpos(n.clave, replace(p_perfil::text, '-', '')) > 0);
end $$;

create or replace function public.comunidad_desbloquear(p_perfil uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  delete from public.comunidad_bloqueos k where k.quien = auth.uid() and k.a_quien = p_perfil;
end $$;

-- A quién he bloqueado (para «Personas bloqueadas», donde se desbloquea): con su nombre en el equipo y su foto
create or replace function public.comunidad_mis_bloqueos()
returns table (perfil_id uuid, nombre text, foto text, desde timestamptz)
language sql stable security definer set search_path = '' as $$
  select k.a_quien,
         coalesce((select m.nombre from public.comunidad_miembros m where m.perfil_id = k.a_quien order by m.creado_en desc limit 1),
                  'Alguien que ya no está en el equipo'),
         (select p.foto from public.perfiles p where p.id = k.a_quien),
         k.creado_en
  from public.comunidad_bloqueos k
  where k.quien = auth.uid()
  order by k.creado_en desc
$$;

-- ---------------------------------------------------------------------
-- 2. Editar una publicación (sus primeros 15 minutos), y lo que se puede guardar con ella: la frase de las fotos, el vídeo
--    del canal del coach y la nota de voz de una pregunta
-- ---------------------------------------------------------------------
alter table public.comunidad_posts add column if not exists editado_en timestamptz;
alter table public.comunidad_posts add column if not exists foto_alt text;
alter table public.comunidad_posts add column if not exists video_id text;
alter table public.comunidad_posts add column if not exists video_titulo text;
alter table public.comunidad_posts add column if not exists audio_ruta text;
alter table public.comunidad_posts add column if not exists audio_seg smallint;
alter table public.comunidad_posts add column if not exists fijada_perfil_en timestamptz;
alter table public.comunidad_posts drop constraint if exists comunidad_posts_113_validos;
alter table public.comunidad_posts add constraint comunidad_posts_113_validos check (
  (foto_alt is null or (char_length(foto_alt) between 1 and 300 and public.texto_visible(foto_alt)
                        and (foto_ruta is not null or coalesce(cardinality(fotos), 0) > 0)))
  -- (con «is not null» delante: un null haría el «and» desconocido, y la base da por buena una comprobación desconocida)
  and ((video_id is null and video_titulo is null)
       or (tipo = 'aviso' and video_id is not null and video_titulo is not null
           and video_id ~ '^[A-Za-z0-9_-]{11}$' and char_length(video_titulo) between 1 and 200 and public.texto_visible(video_titulo)))
  and ((audio_ruta is null and audio_seg is null)
       or (tipo = 'post' and audio_ruta is not null and audio_seg is not null and audio_seg between 1 and 60
           and audio_ruta ~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)/[A-Za-z0-9]{8,40}\.(m4a|mp4|webm|ogg|aac|mp3)$'))
  and (fijada_perfil_en is null or tipo in ('post', 'entreno', 'logro', 'aniversario'))
);
create index if not exists comunidad_posts_audio on public.comunidad_posts (audio_ruta) where audio_ruta is not null;
create index if not exists comunidad_posts_fijadas_perfil on public.comunidad_posts (autor_id) where fijada_perfil_en is not null;

-- Al publicar: el vídeo, solo en un aviso del coach; la nota de voz, solo en una pregunta y de su carpeta; la frase de las fotos,
-- solo si hay fotos; fijar en el perfil, con comunidad_fijar_en_perfil(); y el texto de una pregunta solo de voz
create or replace function fbe_privado.comunidad_post_113() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.editado_en := null;
  new.fijada_perfil_en := null;
  if new.tipo is distinct from 'aviso' or new.atleta_id is not null then new.video_id := null; new.video_titulo := null; end if;
  if new.foto_ruta is null and coalesce(cardinality(new.fotos), 0) = 0 then new.foto_alt := null; end if;
  new.foto_alt := nullif(btrim(regexp_replace(coalesce(new.foto_alt, ''), '\s+', ' ', 'g')), '');
  if new.audio_ruta is not null then
    if new.tipo is distinct from 'post' or new.tema is distinct from 'pregunta' then
      raise exception 'La nota de voz va en las preguntas al coach' using errcode = '22023';
    end if;
    if split_part(new.audio_ruta, '/', 1) is distinct from coalesce(new.atleta_id::text, 'coach') then
      raise exception 'La nota de voz no va en su sitio' using errcode = '42501';
    end if;
    if nullif(btrim(coalesce(new.texto, '')), '') is null then new.texto := 'Pregunta en una nota de voz'; end if;
  else
    new.audio_seg := null;
  end if;
  return new;
end $$;
drop trigger if exists comunidad_posts_ai_113 on public.comunidad_posts;
create trigger comunidad_posts_ai_113 before insert on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_post_113();

-- Editar lo tuyo durante los 15 minutos después de publicarlo: el texto, las menciones y la frase de las fotos. Las encuestas no
-- (ya pueden tener votos). Si lleva una palabra del filtro, queda pendiente de revisión, como al publicar
create or replace function public.comunidad_editar_post(p_post uuid, p_texto text, p_menciones uuid[] default '{}', p_alt text default null)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  x public.comunidad_posts;
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  v_alt text := nullif(btrim(regexp_replace(coalesce(p_alt, ''), '\s+', ' ', 'g')), '');
  v_retener boolean := false;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then
    raise exception 'Para editar tienes que estar en la comunidad' using errcode = '42501';
  end if;
  select * into x from public.comunidad_posts k where k.id = p_post for update;
  if not found or x.autor_id is distinct from v_uid then raise exception 'Solo puedes editar lo tuyo' using errcode = '42501'; end if;
  if x.oculta then raise exception 'Esa publicación ya no está' using errcode = '42501'; end if;
  if x.tipo not in ('post', 'aviso', 'entreno', 'logro', 'momento') then raise exception 'Esto no se puede editar' using errcode = '22023'; end if;
  if x.publicar_en is not null and x.publicar_en > now() then
    raise exception 'Lo programado se cambia en «Programados»' using errcode = '22023';
  end if;
  if greatest(x.creado_en, coalesce(x.publicar_en, x.creado_en)) < now() - interval '15 minutes' then
    raise exception 'Se puede editar durante los 15 minutos después de publicar' using errcode = '22023';
  end if;
  if v_texto is null and (x.tipo = 'aviso' or (x.tipo = 'post' and x.foto_ruta is null and coalesce(cardinality(x.fotos), 0) = 0 and x.audio_ruta is null)) then
    raise exception 'Escribe algo' using errcode = '22023';
  end if;
  if v_texto is null and x.audio_ruta is not null then v_texto := 'Pregunta en una nota de voz'; end if;
  if v_texto is not null and char_length(v_texto) > 2000 then raise exception 'Hasta 2.000 letras' using errcode = '22023'; end if;
  if v_alt is not null and char_length(v_alt) > 300 then raise exception 'La frase de la foto, hasta 300 letras' using errcode = '22023'; end if;
  if not public.es_coach() then v_retener := fbe_privado.comunidad_moderar_entrada(v_uid, false, v_texto); end if;
  update public.comunidad_posts k
  set texto = v_texto,
      menciones = fbe_privado.comunidad_menciones_validas(v_uid, p_menciones),
      foto_alt = case when k.foto_ruta is not null or coalesce(cardinality(k.fotos), 0) > 0 then v_alt end,
      editado_en = now(),
      retenida = k.retenida or v_retener
  where k.id = p_post;
  return now();
end $$;

-- Fijar (o soltar) una publicación tuya en tu perfil del equipo: hasta 3
create or replace function public.comunidad_fijar_en_perfil(p_post uuid, p_fijar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  x public.comunidad_posts;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then
    raise exception 'Para fijar tienes que estar en la comunidad' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('comunidad_fijar_perfil:' || v_uid, 0));
  select * into x from public.comunidad_posts k where k.id = p_post;
  if not found or x.autor_id is distinct from v_uid or x.oculta then raise exception 'Solo puedes fijar lo tuyo' using errcode = '42501'; end if;
  if x.tipo not in ('post', 'entreno', 'logro', 'aniversario') then raise exception 'Esto no se puede fijar en tu perfil' using errcode = '22023'; end if;
  if coalesce(p_fijar, false) and x.fijada_perfil_en is null
     and (select count(*) from public.comunidad_posts k where k.autor_id = v_uid and k.fijada_perfil_en is not null) >= 3 then
    raise exception 'Ya tienes 3 fijadas en tu perfil: quita una antes' using errcode = '54000';
  end if;
  update public.comunidad_posts k set fijada_perfil_en = case when coalesce(p_fijar, false) then coalesce(k.fijada_perfil_en, now()) end
  where k.id = p_post;
  return coalesce(p_fijar, false);
end $$;

-- ---------------------------------------------------------------------
-- 3. Notas de voz en los comentarios (y en las preguntas, arriba). Van al bucket «comunidad», con las fotos: se ven si se ve su
--    comentario o su publicación; se suben justo después de registrarlo (15 minutos); se borran cuando ya nadie las usa
-- ---------------------------------------------------------------------
alter table public.comunidad_comentarios add column if not exists audio_ruta text;
alter table public.comunidad_comentarios add column if not exists audio_seg smallint;
alter table public.comunidad_comentarios drop constraint if exists comunidad_comentarios_audio_valido;
alter table public.comunidad_comentarios add constraint comunidad_comentarios_audio_valido check (
  (audio_ruta is null and audio_seg is null)
  or (audio_ruta is not null and audio_seg is not null and audio_seg between 1 and 60
      and audio_ruta ~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)/[A-Za-z0-9]{8,40}\.(m4a|mp4|webm|ogg|aac|mp3)$')
);
create index if not exists comunidad_comentarios_audio on public.comunidad_comentarios (audio_ruta) where audio_ruta is not null;

create or replace function fbe_privado.comunidad_comentario_113() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.audio_ruta is not null then
    if (to_jsonb(new) ->> 'pegatina') is not null then raise exception 'Una pegatina o una nota de voz, no las dos' using errcode = '22023'; end if;
    if split_part(new.audio_ruta, '/', 1) is distinct from coalesce(new.atleta_id::text, 'coach') then
      raise exception 'La nota de voz no va en su sitio' using errcode = '42501';
    end if;
    if nullif(btrim(coalesce(new.texto, '')), '') is null then new.texto := 'Nota de voz'; end if;
  else
    new.audio_seg := null;
  end if;
  return new;
end $$;
drop trigger if exists comunidad_comentarios_ai_113 on public.comunidad_comentarios;
create trigger comunidad_comentarios_ai_113 before insert on public.comunidad_comentarios
  for each row execute function fbe_privado.comunidad_comentario_113();

create or replace function public.comunidad_foto_visible(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and (
    exists (select 1 from public.comunidad_posts x
            where (x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta) and public.comunidad_post_visible(x.id))
    or exists (select 1 from public.comunidad_comentarios k where k.audio_ruta = p_ruta and public.comunidad_comentario_visible(k.id)))
$$;
create or replace function public.comunidad_foto_registrada(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro()) and (
    exists (select 1 from public.comunidad_posts x
            where (x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta) and x.autor_id = auth.uid() and not x.oculta
              and x.creado_en > now() - interval '15 minutes')
    or exists (select 1 from public.comunidad_comentarios k
               where k.audio_ruta = p_ruta and k.autor_id = auth.uid() and not k.oculto and k.creado_en > now() - interval '15 minutes'))
$$;
create or replace function public.comunidad_foto_borrable(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and public.mi_atleta_id() is not null
    and split_part(p_ruta, '/', 1) = public.mi_atleta_id()::text
    and not exists (select 1 from public.comunidad_posts x where x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta)
    and not exists (select 1 from public.comunidad_comentarios k where k.audio_ruta = p_ruta)
    and not exists (select 1 from public.comunidad_reportes r where (r.copia_foto = p_ruta or r.copia_fotos @> array[p_ruta]) and r.resuelto_en is null)
$$;

-- El bucket admite también audio (lo que graban el iPhone, Android y los navegadores). 600 KB sobran para un minuto
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'audio/mp4', 'audio/aac', 'audio/webm', 'audio/ogg', 'audio/mpeg']
where id = 'comunidad';

-- Al borrar un comentario o una publicación con su nota de voz, el audio va a la cola de Storage (la vacía el coach)
create or replace function fbe_privado.comunidad_audio_fuera() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.audio_ruta is not null then
    insert into fbe_privado.storage_por_borrar (ruta, bucket) values (old.audio_ruta, 'comunidad') on conflict (bucket, ruta) do nothing;
  end if;
  return null;
exception when others then
  raise warning 'FBE: audio de la comunidad % sin apuntar para borrar: %', old.audio_ruta, sqlerrm;
  return null;
end $$;
drop trigger if exists comunidad_comentarios_zz_audio_fuera on public.comunidad_comentarios;
create trigger comunidad_comentarios_zz_audio_fuera after delete on public.comunidad_comentarios
  for each row execute function fbe_privado.comunidad_audio_fuera();
drop trigger if exists comunidad_posts_zz_audio_fuera on public.comunidad_posts;
create trigger comunidad_posts_zz_audio_fuera after delete on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_audio_fuera();

-- ---------------------------------------------------------------------
-- 4. Seguir una publicación (o dejar de seguirla)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_seguimientos (
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  post_id    uuid not null references public.comunidad_posts(id) on delete cascade,
  sigue      boolean not null,                  -- true: me avisa de cada comentario; false: ni un aviso más de ella
  creado_en  timestamptz not null default now(),
  primary key (perfil_id, post_id)
);
create index if not exists comunidad_seguimientos_post on public.comunidad_seguimientos (post_id) where sigue;
alter table public.comunidad_seguimientos enable row level security;
drop policy if exists propio_ver on public.comunidad_seguimientos;
create policy propio_ver on public.comunidad_seguimientos for select to authenticated using (perfil_id = auth.uid());
revoke all on public.comunidad_seguimientos from public, anon, authenticated;
grant select on public.comunidad_seguimientos to authenticated;
grant all on public.comunidad_seguimientos to service_role;

-- p_sigue: true (seguir), false (dejar de seguir) o null (como al principio). Devuelve lo que queda
create or replace function public.comunidad_seguir(p_post uuid, p_sigue boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then
    raise exception 'Para seguir una publicación tienes que estar en la comunidad' using errcode = '42501';
  end if;
  if p_sigue is null then
    delete from public.comunidad_seguimientos s where s.perfil_id = v_uid and s.post_id = p_post;
    return null;
  end if;
  if not public.comunidad_post_visible(p_post) then raise exception 'Esa publicación ya no está' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_seguimientos s where s.perfil_id = v_uid and s.post_id = p_post)
     and (select count(*) from public.comunidad_seguimientos s where s.perfil_id = v_uid) >= 500 then
    delete from public.comunidad_seguimientos s
    where s.perfil_id = v_uid and s.post_id = (select z.post_id from public.comunidad_seguimientos z where z.perfil_id = v_uid order by z.creado_en limit 1);
  end if;
  insert into public.comunidad_seguimientos (perfil_id, post_id, sigue) values (v_uid, p_post, p_sigue)
  on conflict (perfil_id, post_id) do update set sigue = excluded.sigue, creado_en = now();
  if not p_sigue then
    delete from public.notificaciones n where n.usuario_id = v_uid and n.estado = 'pendiente' and n.clave like 'comunidad:' || p_post || ':%';
  end if;
  return p_sigue;
end $$;

-- Un comentario nuevo avisa a quien sigue la publicación (no a su autor ni al del comentario, que ya tienen sus avisos; ni a
-- quien tenga un bloqueo con alguno de los dos). Uno por publicación y hora
create or replace function fbe_privado.comunidad_avisar_seguidores() returns trigger
language plpgsql security definer set search_path = '' set lock_timeout = '1s' as $$
declare
  v_autor_post uuid;
  v_padre uuid;
  v_quien text;
begin
  if new.oculto or coalesce((to_jsonb(new) ->> 'retenido')::boolean, false) or not public.comunidad_activa() then return null; end if;
  select x.autor_id into v_autor_post from public.comunidad_posts x
  where x.id = new.post_id and not x.oculta and not x.retenida and (x.publicar_en is null or x.publicar_en <= now());
  if v_autor_post is null then return null; end if;
  select k.autor_id into v_padre from public.comunidad_comentarios k where k.id = (to_jsonb(new) ->> 'responde_a')::uuid;
  v_quien := fbe_privado.comunidad_nombre(new.autor_id);
  perform fbe_privado.notificar_seguro(s.perfil_id, 'comunidad', v_quien || ' ha comentado en una publicación que sigues',
            'Míralo en Equipo.', '#equipo', 'comunidad:' || new.post_id || ':s' || to_char(now() at time zone 'Europe/Madrid', 'YYYYMMDDHH24'))
  from public.comunidad_seguimientos s
  where s.post_id = new.post_id and s.sigue and s.perfil_id <> new.autor_id and s.perfil_id <> v_autor_post
    and s.perfil_id is distinct from v_padre
    and (exists (select 1 from public.perfiles p where p.id = s.perfil_id and p.rol = 'coach')
         or exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = s.perfil_id))
    and not fbe_privado.comunidad_hay_bloqueo(s.perfil_id, new.autor_id)
    and not fbe_privado.comunidad_hay_bloqueo(s.perfil_id, v_autor_post);
  return null;
exception when others then
  raise warning 'FBE: aviso a quien sigue la publicación % no creado: %', new.post_id, sqlerrm;
  return null;
end $$;
drop trigger if exists comunidad_comentarios_zz_seguidores on public.comunidad_comentarios;
create trigger comunidad_comentarios_zz_seguidores after insert on public.comunidad_comentarios
  for each row execute function fbe_privado.comunidad_avisar_seguidores();

-- ---------------------------------------------------------------------
-- 5. Pausar la comunidad y los avisos a tu medida
-- ---------------------------------------------------------------------
alter table public.comunidad_miembros add column if not exists pausa_hasta timestamptz;
alter table public.comunidad_miembros add column if not exists avisos text not null default 'todo';
alter table public.comunidad_miembros add column if not exists normas_equipo_leidas_en timestamptz;
alter table public.comunidad_miembros add column if not exists ultima_visita timestamptz;
alter table public.comunidad_miembros drop constraint if exists comunidad_miembros_avisos_validos;
alter table public.comunidad_miembros add constraint comunidad_miembros_avisos_validos check (avisos in ('todo', 'menciones', 'nada'));

-- Pausar una semana o un mes (de 1 a 90 días; null la quita). Mientras dura, ni un aviso de la comunidad
create or replace function public.comunidad_pausar(p_dias integer) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_hasta timestamptz;
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then
    raise exception 'Para pausar la comunidad tienes que estar dentro' using errcode = '42501';
  end if;
  if p_dias is not null and (p_dias < 1 or p_dias > 90) then raise exception 'La pausa, de 1 a 90 días' using errcode = '22023'; end if;
  v_hasta := case when p_dias is not null then now() + make_interval(days => p_dias) end;
  update public.comunidad_miembros set pausa_hasta = v_hasta where perfil_id = auth.uid();
  if v_hasta is not null then perform fbe_privado.comunidad_retirar_pendientes(auth.uid()); end if;
  return v_hasta;
end $$;

-- Qué avisos de la comunidad te llegan: 'todo', 'menciones' (las menciones, las respuestas a tus comentarios y los avisos del coach)
-- o 'nada'
create or replace function public.comunidad_avisos_modo(p_modo text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then
    raise exception 'Para cambiar tus avisos tienes que estar en la comunidad' using errcode = '42501';
  end if;
  if p_modo is null or p_modo not in ('todo', 'menciones', 'nada') then raise exception 'Esa opción no existe' using errcode = '22023'; end if;
  update public.comunidad_miembros set avisos = p_modo where perfil_id = auth.uid();
  if p_modo = 'nada' then perform fbe_privado.comunidad_retirar_pendientes(auth.uid()); end if;
  return p_modo;
end $$;

-- Antes de guardar una notificación de la comunidad: si quien la recibe la ha pausado o no quiere ese aviso, o ha dejado de
-- seguir esa publicación, no se guarda (el coach, que no es miembro, las recibe todas). Si algo falla, se guarda como siempre
create or replace function fbe_privado.comunidad_filtrar_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_pausa timestamptz;
  v_modo text;
begin
  select k.pausa_hasta, k.avisos into v_pausa, v_modo from public.comunidad_miembros k
  where k.perfil_id = new.usuario_id and k.salido_en is null order by k.creado_en desc limit 1;
  if v_modo is not null then
    if v_pausa > now() or v_modo = 'nada' then return null; end if;
    if v_modo = 'menciones' and not (coalesce(new.clave, '') like 'comunidad_mencion:%' or coalesce(new.clave, '') like 'comunidad_aviso:%'
                                     or coalesce(new.clave, '') ~ '^comunidad:[0-9a-f-]{36}:r[0-9]') then
      return null;
    end if;
  end if;
  if coalesce(new.clave, '') ~ '^comunidad:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:'
     and exists (select 1 from public.comunidad_seguimientos s
                 where s.perfil_id = new.usuario_id and s.post_id = substr(new.clave, 11, 36)::uuid and not s.sigue) then
    return null;
  end if;
  return new;
exception when others then
  raise warning 'FBE: el filtro de avisos de la comunidad no ha podido mirar uno: %', sqlerrm;
  return new;
end $$;
drop trigger if exists notificaciones_comunidad_113 on public.notificaciones;
create trigger notificaciones_comunidad_113 before insert on public.notificaciones
  for each row when (new.tipo = 'comunidad') execute function fbe_privado.comunidad_filtrar_aviso();

-- ---------------------------------------------------------------------
-- 6. Las normas propias del equipo (las escribe el coach; cada atleta las acepta al entrar y cuando cambian)
-- ---------------------------------------------------------------------
alter table public.comunidad_ajustes add column if not exists normas_equipo text;
alter table public.comunidad_ajustes add column if not exists normas_equipo_en timestamptz;
alter table public.comunidad_ajustes drop constraint if exists comunidad_ajustes_normas_validas;
alter table public.comunidad_ajustes add constraint comunidad_ajustes_normas_validas check (
  (normas_equipo is null and normas_equipo_en is null)
  or (normas_equipo is not null and normas_equipo_en is not null
      and char_length(normas_equipo) between 1 and 3000 and public.texto_visible(normas_equipo))
);

-- El coach las guarda (vacías: sin normas propias). Si el texto cambia, todos las vuelven a aceptar
create or replace function public.comunidad_normas_equipo_guardar(p_texto text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v text := nullif(btrim(coalesce(p_texto, '')), '');
  v_en timestamptz;
begin
  if not public.es_coach() then raise exception 'Las normas del equipo las escribe el coach' using errcode = '42501'; end if;
  if v is not null and char_length(v) > 3000 then raise exception 'Las normas, hasta 3.000 letras' using errcode = '22023'; end if;
  insert into public.comunidad_ajustes (id) values (true) on conflict (id) do nothing;
  update public.comunidad_ajustes a
  set normas_equipo = v,
      normas_equipo_en = case when v is null then null when v is distinct from a.normas_equipo then now() else a.normas_equipo_en end
  where a.id
  returning a.normas_equipo_en into v_en;
  return v_en;
end $$;

-- El atleta las acepta (las vigentes)
create or replace function public.comunidad_normas_equipo_aceptar() returns timestamptz
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  update public.comunidad_miembros set normas_equipo_leidas_en = now() where perfil_id = auth.uid();
  return now();
end $$;

-- ---------------------------------------------------------------------
-- 7. Quién ha visto los avisos del coach, y la última visita de cada uno a Equipo (para el panel de participación del coach)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_lecturas (
  post_id    uuid not null references public.comunidad_posts(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  visto_en   timestamptz not null default now(),
  primary key (post_id, perfil_id)
);
alter table public.comunidad_lecturas enable row level security;
revoke all on public.comunidad_lecturas from public, anon, authenticated;
grant all on public.comunidad_lecturas to service_role;

-- Al abrir Equipo y al ver los avisos del coach: apunta la visita (como mucho una cada 10 minutos) y cuáles de esos avisos (o
-- encuestas) del coach se han visto. Devuelve cuántos son nuevos
create or replace function public.comunidad_visto(p_posts uuid[] default '{}') returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  n integer := 0;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then return 0; end if;
  update public.comunidad_miembros set ultima_visita = now()
  where perfil_id = v_uid and (ultima_visita is null or ultima_visita < now() - interval '10 minutes');
  insert into public.comunidad_lecturas (post_id, perfil_id)
  select x.id, v_uid from public.comunidad_posts x
  where x.id = any((coalesce(p_posts, '{}'::uuid[]))[1:50]) and x.tipo in ('aviso', 'encuesta') and x.atleta_id is null
    and x.autor_id <> v_uid and public.comunidad_post_visible(x.id)
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- (coach) Cuántos han visto un aviso suyo, de cuántos que podían verlo (solo los números)
create or replace function public.comunidad_vistos(p_post uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  x public.comunidad_posts;
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts k where k.id = p_post;
  if not found or x.atleta_id is not null or x.tipo not in ('aviso', 'encuesta') then return null; end if;
  return jsonb_build_object(
    'vistos', (select count(*) from public.comunidad_lecturas l join fbe_privado.comunidad_dentro d on d.perfil_id = l.perfil_id where l.post_id = p_post),
    'de', (select count(*) from fbe_privado.comunidad_dentro d));
end $$;

-- (coach) La participación de las últimas 4 semanas, solo los números: cuántos publican o comentan, cuántos solo miran (han
-- entrado sin publicar ni comentar) y cuántos llevan dos semanas o más sin entrar (sin visita apuntada, desde que entraron); y
-- cuántas publicaciones, comentarios y reacciones ha habido
create or replace function public.comunidad_participacion() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  return (
    with x as (
      select d.perfil_id, coalesce(m.ultima_visita, m.entrado_en) as visita,
        (select count(*) from public.comunidad_posts p where p.autor_id = d.perfil_id and p.tipo in ('post', 'entreno', 'logro', 'encuesta', 'momento')
           and p.creado_en > now() - interval '28 days') as pub,
        (select count(*) from public.comunidad_comentarios k where k.autor_id = d.perfil_id and k.creado_en > now() - interval '28 days') as com,
        (select count(*) from public.comunidad_reacciones r where r.autor_id = d.perfil_id and r.creado_en > now() - interval '28 days') as rea
      from fbe_privado.comunidad_dentro d
      join public.comunidad_miembros m on m.atleta_id = d.atleta_id
    )
    select jsonb_build_object(
      'miembros', count(*),
      'publican', count(*) filter (where pub + com > 0),
      'miran', count(*) filter (where pub + com = 0 and visita >= now() - interval '14 days'),
      'ausentes', count(*) filter (where pub + com = 0 and visita < now() - interval '14 days'),
      'publicaciones', coalesce(sum(pub), 0),
      'comentarios', coalesce(sum(com), 0),
      'reacciones', coalesce(sum(rea), 0))
    from x);
end $$;

-- ---------------------------------------------------------------------
-- 8. Salir (con «borrar lo mío» también se va lo de la 113) y lo nuevo para «Descargar mis datos»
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
  if coalesce(p_borrar, false) and not exists (select 1 from public.perfiles p where p.id = v_uid and p.rol = 'coach') then
    -- (113) con las notas de voz, que van en el mismo bucket que las fotos
    select coalesce(array_agg(distinct f.ruta) filter (where f.ruta is not null), '{}') into v_fotos
    from (select unnest(coalesce(x.fotos, array[x.foto_ruta])) as ruta from public.comunidad_posts x where x.autor_id = v_uid
          union all select x.audio_ruta from public.comunidad_posts x where x.autor_id = v_uid
          union all select k.audio_ruta from public.comunidad_comentarios k where k.autor_id = v_uid) f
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 113 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_113() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'bloqueos', coalesce((select jsonb_agg(jsonb_build_object(
                            'a', coalesce((select m.nombre from public.comunidad_miembros m where m.perfil_id = k.a_quien order by m.creado_en desc limit 1), 'Alguien del equipo'),
                            'desde', k.creado_en) order by k.creado_en)
                          from public.comunidad_bloqueos k where k.quien = auth.uid()), '[]'::jsonb),
    'seguimientos', coalesce((select jsonb_agg(jsonb_build_object('post_id', s.post_id, 'sigue', s.sigue, 'desde', s.creado_en) order by s.creado_en)
                              from public.comunidad_seguimientos s where s.perfil_id = auth.uid()), '[]'::jsonb),
    'avisos_del_coach_vistos', coalesce((select jsonb_agg(jsonb_build_object('post_id', l.post_id, 'visto_en', l.visto_en) order by l.visto_en)
                                         from public.comunidad_lecturas l where l.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 113
create or replace function public.comunidad_113() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 9. Permisos (como al final de 003 a 112)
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

insert into public.fbe_migraciones (numero) values (113)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
