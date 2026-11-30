-- =====================================================================
-- FBE Equipo, migración 114: la comunidad, segunda tanda
--
-- Por qué (Pelayo, 30/11/2026: «Perfecto todo»; la lista, en el documento «Comunidad: segunda tanda»; el estado, en
-- «claude/comunidad-70-mejoras-estado.md»):
--   * Ocultar temas del muro, silenciar palabras y elegir qué tarjetas se ven arriba en Equipo: temas_ocultos,
--     palabras_silenciadas y tarjetas_ocultas en comunidad_miembros (comunidad_mis_filtros()). Solo cambian lo que ve cada uno:
--     lo aplica la app (los avisos del coach se ven siempre).
--   * Silenciar a alguien sin bloquearle: dejas de ver lo que publica en el muro y no se entera (comunidad_silenciados).
--   * Editar un comentario durante sus 15 minutos, con «editado» (editado_en): comunidad_editar_comentario().
--   * Comentar con una foto (foto_ruta en comunidad_comentarios), en el bucket «comunidad», con las reglas de las fotos.
--   * Más reacciones en los comentarios (tipo en comunidad_comentario_reacciones: fuerza, fuego, aplauso, corazón).
--   * Fijar un comentario arriba del hilo (comentario_fijado en comunidad_posts): quien publicó, o el coach.
--   * Encuestas anónimas y de varias respuestas («anonima» y «varias» en la encuesta). De una anónima nadie ve quién ha votado
--     qué, tampoco el coach: solo cuántos (comunidad_encuesta_cuentas()).
--   * La lista de espera de las quedadas llenas (comunidad_evento_espera): si alguien deja su plaza, entra el primero de la
--     lista y le llega un aviso.
--   * Proponer un reto (los atletas): comunidad_retos_propuestas. El coach lo saca (o no) desde sus retos.
--   * «A mí también» en las preguntas al coach (comunidad_amitambien): solo cuántos, para ver qué dudas se repiten.
--   * Destacar la publicación de un atleta un día, arriba del muro (destacada_hasta): comunidad_destacar_post().
--   * El resumen diario: un modo más de «Avisos a tu medida» ('resumen'): los avisos de la comunidad del día se juntan en uno
--     por la tarde (fbe_privado.comunidad_resumen_dia y fbe_privado.comunidad_mandar_resumenes(), cada hora con pg_cron).
--   * Compartir una receta del recetario del equipo en el muro (tipo 'receta', con su nombre y sus macros):
--     comunidad_compartir_receta().
--   * Los avisos de comentarios y reacciones, de los avisos del coach y de lo destacado llevan a su publicación
--     (#equipo/<publicación>), y la app la resalta al llegar.
--   * comunidad_salir() y comunidad_mis_datos_114() con lo nuevo; comunidad_114(): la app sabe que la base ya lo tiene.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 113 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 114 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 114 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 114;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 113) then  -- (2) la anterior
    raise exception 'Falta la migración 113 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo que cada uno oculta: temas, palabras y tarjetas de arriba (lo aplica la app; los avisos del coach se ven siempre)
-- ---------------------------------------------------------------------
alter table public.comunidad_miembros add column if not exists temas_ocultos text[] not null default '{}';
alter table public.comunidad_miembros add column if not exists palabras_silenciadas text[] not null default '{}';
alter table public.comunidad_miembros add column if not exists tarjetas_ocultas text[] not null default '{}';

-- Hasta 5 temas (los de comunidad_tema_valido, sin los avisos), 30 palabras de 2 a 40 letras y 30 tarjetas (por su clave)
create or replace function public.comunidad_filtros_validos(p_temas text[], p_palabras text[], p_tarjetas text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(cardinality(p_temas), 0) <= 5 and coalesce(cardinality(p_palabras), 0) <= 30 and coalesce(cardinality(p_tarjetas), 0) <= 30
    and not exists (select 1 from unnest(coalesce(p_temas, '{}')) t where t is null or t = 'avisos' or not public.comunidad_tema_valido(t))
    and not exists (select 1 from unnest(coalesce(p_palabras, '{}')) w where w is null or char_length(w) not between 2 and 40 or not public.texto_visible(w))
    and not exists (select 1 from unnest(coalesce(p_tarjetas, '{}')) k where k is null or k !~ '^[a-z][a-z_]{1,29}$')
$$;
alter table public.comunidad_miembros drop constraint if exists comunidad_miembros_114_validos;
alter table public.comunidad_miembros add constraint comunidad_miembros_114_validos check (
  public.comunidad_filtros_validos(temas_ocultos, palabras_silenciadas, tarjetas_ocultas)
);

-- Guardar lo que oculto (null: sin cambiar esa lista). Las palabras, en minúsculas, sin espacios de más y sin repetir
create or replace function public.comunidad_mis_filtros(p_temas text[] default null, p_palabras text[] default null, p_tarjetas text[] default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  m public.comunidad_miembros;
  v_temas text[];
  v_palabras text[];
  v_tarjetas text[];
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then raise exception 'No estás en la comunidad' using errcode = '42501'; end if;
  if p_temas is not null then
    select coalesce(array_agg(distinct t order by t), '{}') into v_temas from unnest(p_temas) t where t is not null;
  end if;
  if p_palabras is not null then
    select coalesce(array_agg(distinct w order by w), '{}') into v_palabras
    from (select lower(btrim(regexp_replace(x, '\s+', ' ', 'g'))) as w from unnest(p_palabras) x) y where coalesce(w, '') <> '';
  end if;
  if p_tarjetas is not null then
    select coalesce(array_agg(distinct t order by t), '{}') into v_tarjetas from unnest(p_tarjetas) t where t is not null;
  end if;
  if not public.comunidad_filtros_validos(v_temas, v_palabras, v_tarjetas) then
    raise exception 'Hasta 5 temas, 30 palabras (de 2 a 40 letras) y 30 tarjetas' using errcode = '22023';
  end if;
  update public.comunidad_miembros k
  set temas_ocultos = coalesce(v_temas, k.temas_ocultos),
      palabras_silenciadas = coalesce(v_palabras, k.palabras_silenciadas),
      tarjetas_ocultas = coalesce(v_tarjetas, k.tarjetas_ocultas)
  where k.perfil_id = auth.uid() and k.salido_en is null
  returning * into m;
  if not found then raise exception 'No estás en la comunidad' using errcode = '42501'; end if;
  return jsonb_build_object('temas_ocultos', m.temas_ocultos, 'palabras_silenciadas', m.palabras_silenciadas, 'tarjetas_ocultas', m.tarjetas_ocultas);
end $$;

-- ---------------------------------------------------------------------
-- 2. Silenciar a alguien sin bloquearle (lo ve solo quien silencia; al coach no se le silencia: sus avisos son para todos)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_silenciados (
  quien      uuid not null references public.perfiles(id) on delete cascade,
  a_quien    uuid not null references public.perfiles(id) on delete cascade,
  creado_en  timestamptz not null default now(),
  primary key (quien, a_quien)
);
create index if not exists comunidad_silenciados_a_quien on public.comunidad_silenciados (a_quien);
alter table public.comunidad_silenciados drop constraint if exists comunidad_silenciados_validos;
alter table public.comunidad_silenciados add constraint comunidad_silenciados_validos check (quien <> a_quien);
alter table public.comunidad_silenciados enable row level security;
drop policy if exists propio_ver on public.comunidad_silenciados;
create policy propio_ver on public.comunidad_silenciados for select to authenticated using (quien = auth.uid());
grant select on public.comunidad_silenciados to authenticated;

create or replace function public.comunidad_silenciar_persona(p_perfil uuid, p_silenciar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para silenciar tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_perfil is null or p_perfil = v_uid then raise exception 'A ti no te puedes silenciar' using errcode = '22023'; end if;
  if exists (select 1 from public.perfiles p where p.id = p_perfil and p.rol = 'coach') then
    raise exception 'Al coach no se le silencia: sus avisos son para todo el equipo' using errcode = '22023';
  end if;
  if coalesce(p_silenciar, false) then
    if not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p_perfil) then
      raise exception 'Esa persona ya no está en el equipo' using errcode = '22023';
    end if;
    if (select count(*) from public.comunidad_silenciados s where s.quien = v_uid) >= 200 then
      raise exception 'Como mucho 200 personas silenciadas' using errcode = '54000';
    end if;
    insert into public.comunidad_silenciados (quien, a_quien) values (v_uid, p_perfil) on conflict (quien, a_quien) do nothing;
  else
    delete from public.comunidad_silenciados where quien = v_uid and a_quien = p_perfil;
  end if;
  return coalesce(p_silenciar, false);
end $$;

-- ---------------------------------------------------------------------
-- 3. Comentarios: editarlos en sus 15 minutos, con una foto, más reacciones y uno fijado arriba del hilo
-- ---------------------------------------------------------------------
alter table public.comunidad_comentarios add column if not exists editado_en timestamptz;
alter table public.comunidad_comentarios add column if not exists foto_ruta text;
alter table public.comunidad_comentarios drop constraint if exists comunidad_comentarios_foto_valida;
alter table public.comunidad_comentarios add constraint comunidad_comentarios_foto_valida check (
  foto_ruta is null or foto_ruta ~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)/[A-Za-z0-9]{8,40}\.jpg$'
);
create index if not exists comunidad_comentarios_foto on public.comunidad_comentarios (foto_ruta) where foto_ruta is not null;

-- La foto de un comentario va en la carpeta de quien comenta (la de su ficha, o «coach»), sola (sin pegatina ni nota de voz) y en
-- un solo sitio: ni la de una publicación u otro comentario, ni la que guarda un aviso abierto al coach, ni la que espera a
-- borrarse de Storage (como las de las publicaciones, 043 y 045; si no, al borrar uno se iría la del otro).
-- Sin texto, el comentario dice «Foto» (la app no lo enseña debajo de la foto)
create or replace function fbe_privado.comunidad_comentario_114() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.editado_en := null;
  if new.foto_ruta is not null then
    if new.pegatina is not null or new.audio_ruta is not null then
      raise exception 'Una foto, una pegatina o una nota de voz: una sola cosa' using errcode = '22023';
    end if;
    if split_part(new.foto_ruta, '/', 1) is distinct from coalesce(new.atleta_id::text, 'coach') then
      raise exception 'La foto no va en su sitio' using errcode = '42501';
    end if;
    perform pg_advisory_xact_lock(hashtext('comunidad_foto:' || new.foto_ruta));
    if exists (select 1 from public.comunidad_posts x where x.foto_ruta = new.foto_ruta or x.fotos @> array[new.foto_ruta])
       or exists (select 1 from public.comunidad_comentarios k where k.foto_ruta = new.foto_ruta)
       or exists (select 1 from public.comunidad_reportes r where r.resuelto_en is null and (r.copia_foto = new.foto_ruta or r.copia_fotos @> array[new.foto_ruta]))
       or exists (select 1 from fbe_privado.storage_por_borrar s where s.bucket = 'comunidad' and s.ruta = new.foto_ruta) then
      raise exception 'Esa foto ya está en otra publicación' using errcode = '23505';
    end if;
    if nullif(btrim(coalesce(new.texto, '')), '') is null then new.texto := 'Foto'; end if;
  end if;
  return new;
end $$;

-- Y la de una publicación, tampoco la de un comentario (la regla de la 045, con ellos)
create or replace function fbe_privado.comunidad_fotos_unicas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v text;
begin
  for v in select distinct f from unnest(array_append(coalesce(new.fotos, '{}'::text[]), new.foto_ruta)) as u(f) where f is not null order by 1 loop
    perform pg_advisory_xact_lock(hashtext('comunidad_foto:' || v));
    if exists (select 1 from public.comunidad_posts x where x.id <> new.id and (x.foto_ruta = v or x.fotos @> array[v]))
       or exists (select 1 from public.comunidad_comentarios k where k.foto_ruta = v)
       or exists (select 1 from public.comunidad_reportes r where r.resuelto_en is null and (r.copia_foto = v or r.copia_fotos @> array[v]))
       or exists (select 1 from fbe_privado.storage_por_borrar s where s.bucket = 'comunidad' and s.ruta = v) then
      raise exception 'Esa foto ya está en otra publicación' using errcode = '23505';
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists comunidad_comentarios_aj_114 on public.comunidad_comentarios;
create trigger comunidad_comentarios_aj_114 before insert on public.comunidad_comentarios
  for each row execute function fbe_privado.comunidad_comentario_114();

-- Editar un comentario mío durante los 15 minutos después de escribirlo (el texto y sus menciones). Ni las pegatinas ni las
-- notas de voz. Con una palabra del filtro, queda pendiente de revisión, como al comentar
create or replace function public.comunidad_editar_comentario(p_comentario uuid, p_texto text, p_menciones uuid[] default '{}') returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  k public.comunidad_comentarios;
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  v_retener boolean := false;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then
    raise exception 'Para editar tienes que estar en la comunidad' using errcode = '42501';
  end if;
  select * into k from public.comunidad_comentarios c where c.id = p_comentario for update;
  if not found or k.autor_id is distinct from v_uid then raise exception 'Solo puedes editar lo tuyo' using errcode = '42501'; end if;
  if k.oculto then raise exception 'Ese comentario ya no está' using errcode = '42501'; end if;
  if k.pegatina is not null or k.audio_ruta is not null then raise exception 'Una pegatina o una nota de voz no se editan' using errcode = '22023'; end if;
  if k.creado_en < now() - interval '15 minutes' then raise exception 'Se puede editar durante los 15 minutos después de comentar' using errcode = '22023'; end if;
  if v_texto is null and k.foto_ruta is null then raise exception 'Escribe algo' using errcode = '22023'; end if;
  if v_texto is null then v_texto := 'Foto'; end if;
  if char_length(v_texto) > 1000 then raise exception 'Hasta 1.000 letras' using errcode = '22023'; end if;
  if not public.es_coach() then v_retener := fbe_privado.comunidad_moderar_entrada(v_uid, false, v_texto); end if;
  update public.comunidad_comentarios c
  set texto = v_texto,
      menciones = fbe_privado.comunidad_menciones_validas(v_uid, p_menciones),
      editado_en = now(),
      retenido = c.retenido or v_retener
  where c.id = p_comentario;
  return now();
end $$;

-- Las reacciones a un comentario: la de siempre (💪) y tres más
alter table public.comunidad_comentario_reacciones add column if not exists tipo text not null default 'fuerza';
alter table public.comunidad_comentario_reacciones drop constraint if exists comunidad_comentario_reacciones_tipo;
alter table public.comunidad_comentario_reacciones add constraint comunidad_comentario_reacciones_tipo check (tipo in ('fuerza', 'fuego', 'aplauso', 'corazon'));

-- Reaccionar a un comentario con una de las cuatro (la misma otra vez la quita; otra la cambia). Devuelve la que queda (o null)
create or replace function public.comunidad_reaccionar_comentario(p_comentario uuid, p_tipo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_antes text;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then
    raise exception 'Para reaccionar tienes que estar en la comunidad' using errcode = '42501';
  end if;
  if p_tipo is null or p_tipo not in ('fuerza', 'fuego', 'aplauso', 'corazon') then raise exception 'Esa reacción no existe' using errcode = '22023'; end if;
  if not public.comunidad_comentario_visible(p_comentario) then raise exception 'Ese comentario ya no está' using errcode = '42501'; end if;
  select r.tipo into v_antes from public.comunidad_comentario_reacciones r where r.comentario_id = p_comentario and r.autor_id = v_uid;
  if v_antes = p_tipo then
    delete from public.comunidad_comentario_reacciones where comentario_id = p_comentario and autor_id = v_uid;
    return null;
  end if;
  insert into public.comunidad_comentario_reacciones (comentario_id, autor_id, atleta_id, tipo)
  values (p_comentario, v_uid, case when public.es_coach() then null else public.mi_atleta_id() end, p_tipo)
  on conflict (comentario_id, autor_id) do update set tipo = excluded.tipo, creado_en = now();
  return p_tipo;
end $$;

-- Un comentario fijado arriba del hilo: lo elige quien publicó (o el coach); puede ser suyo. null lo suelta
alter table public.comunidad_posts add column if not exists comentario_fijado uuid references public.comunidad_comentarios(id) on delete set null;
create or replace function public.comunidad_fijar_comentario(p_post uuid, p_comentario uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  x public.comunidad_posts;
begin
  if v_uid is null then raise exception 'Necesitas iniciar sesión' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts p where p.id = p_post and public.comunidad_post_visible(p.id);
  if not found then raise exception 'Esa publicación ya no está' using errcode = '42501'; end if;
  if not (public.es_coach() or (x.autor_id = v_uid and public.comunidad_soy_miembro())) then
    raise exception 'El comentario fijado lo elige quien ha publicado (o el coach)' using errcode = '42501';
  end if;
  if p_comentario is not null and not exists (select 1 from public.comunidad_comentarios c
                                              where c.id = p_comentario and c.post_id = p_post and not c.oculto and not c.retenido
                                                and public.comunidad_comentario_visible(c.id)) then
    raise exception 'Ese comentario ya no está' using errcode = '42501';
  end if;
  update public.comunidad_posts set comentario_fijado = p_comentario where id = p_post;
  return p_comentario;
end $$;

-- La foto de un comentario se ve si se ve el comentario; se sube justo después de registrarlo (15 minutos); la borra su autor
-- cuando ya no la usa nadie (ni un aviso al coach sin resolver)
create or replace function public.comunidad_foto_visible(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and (
    exists (select 1 from public.comunidad_posts x
            where (x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta) and public.comunidad_post_visible(x.id))
    or exists (select 1 from public.comunidad_comentarios k
               where (k.audio_ruta = p_ruta or k.foto_ruta = p_ruta) and public.comunidad_comentario_visible(k.id)))
$$;
create or replace function public.comunidad_foto_registrada(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro()) and (
    exists (select 1 from public.comunidad_posts x
            where (x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta) and x.autor_id = auth.uid() and not x.oculta
              and x.creado_en > now() - interval '15 minutes')
    or exists (select 1 from public.comunidad_comentarios k
               where (k.audio_ruta = p_ruta or k.foto_ruta = p_ruta) and k.autor_id = auth.uid() and not k.oculto
                 and k.creado_en > now() - interval '15 minutes'))
$$;
create or replace function public.comunidad_foto_borrable(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ruta is not null and public.mi_atleta_id() is not null
    and split_part(p_ruta, '/', 1) = public.mi_atleta_id()::text
    and not exists (select 1 from public.comunidad_posts x where x.foto_ruta = p_ruta or x.fotos @> array[p_ruta] or x.audio_ruta = p_ruta)
    and not exists (select 1 from public.comunidad_comentarios k where k.audio_ruta = p_ruta or k.foto_ruta = p_ruta)
    and not exists (select 1 from public.comunidad_reportes r where (r.copia_foto = p_ruta or r.copia_fotos @> array[p_ruta]) and r.resuelto_en is null)
$$;

-- Al borrar un comentario con foto (también el coach), la foto va a la cola de Storage, salvo que la guarde un aviso sin resolver
create or replace function fbe_privado.comunidad_comentario_foto_fuera() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.foto_ruta is not null
     and not exists (select 1 from public.comunidad_reportes r where r.copia_foto = old.foto_ruta and r.resuelto_en is null) then
    insert into fbe_privado.storage_por_borrar (ruta, bucket) values (old.foto_ruta, 'comunidad') on conflict (bucket, ruta) do nothing;
  end if;
  return null;
exception when others then
  raise warning 'FBE: foto de un comentario % sin apuntar para borrar: %', old.foto_ruta, sqlerrm;
  return null;
end $$;
drop trigger if exists comunidad_comentarios_zz_foto_fuera on public.comunidad_comentarios;
create trigger comunidad_comentarios_zz_foto_fuera after delete on public.comunidad_comentarios
  for each row execute function fbe_privado.comunidad_comentario_foto_fuera();

-- ---------------------------------------------------------------------
-- 4. Encuestas anónimas y de varias respuestas
-- ---------------------------------------------------------------------
-- La encuesta admite «anonima» y «varias» (solo si son true)
create or replace function public.comunidad_encuesta_valida(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  o jsonb;
  vistas text[] := '{}';
begin
  if p is null or jsonb_typeof(p) <> 'object' or (p - 'opciones' - 'cierre' - 'anonima' - 'varias') <> '{}'::jsonb then return false; end if;
  if jsonb_typeof(p -> 'opciones') is distinct from 'array' or jsonb_array_length(p -> 'opciones') not between 2 and 4 then return false; end if;
  if p ? 'cierre' and jsonb_typeof(p -> 'cierre') not in ('null', 'string') then return false; end if;
  if p ? 'anonima' and p -> 'anonima' <> 'true'::jsonb then return false; end if;
  if p ? 'varias' and p -> 'varias' <> 'true'::jsonb then return false; end if;
  for o in select t.v from jsonb_array_elements(p -> 'opciones') as t(v) loop
    if jsonb_typeof(o) <> 'string' or char_length(o #>> '{}') not between 1 and 80 or not public.texto_visible(o #>> '{}')
       or lower(btrim(o #>> '{}')) = any (vistas) then
      return false;
    end if;
    vistas := vistas || lower(btrim(o #>> '{}'));
  end loop;
  return true;
exception when others then
  return false;
end $$;

create or replace function public.comunidad_encuesta_limpia(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_cierre timestamptz;
  v_opciones jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'object' or jsonb_typeof(p -> 'opciones') is distinct from 'array' then
    raise exception 'Una encuesta lleva de 2 a 4 opciones' using errcode = '22023';
  end if;
  begin
    v_cierre := nullif(btrim(coalesce(p ->> 'cierre', '')), '')::timestamptz;
  exception when others then
    raise exception 'El cierre de la encuesta no es una fecha válida' using errcode = '22023';
  end;
  if v_cierre is not null and v_cierre <= now() + interval '5 minutes' then
    raise exception 'El cierre de la encuesta, más adelante (o sin cierre)' using errcode = '22023';
  end if;
  select jsonb_agg(to_jsonb(btrim(e.o #>> '{}')) order by e.n) into v_opciones
  from jsonb_array_elements(p -> 'opciones') with ordinality as e(o, n);
  return jsonb_build_object('opciones', coalesce(v_opciones, '[]'::jsonb), 'cierre', to_jsonb(v_cierre))
    || case when p -> 'anonima' = 'true'::jsonb then jsonb_build_object('anonima', true) else '{}'::jsonb end
    || case when p -> 'varias' = 'true'::jsonb then jsonb_build_object('varias', true) else '{}'::jsonb end;
end $$;

-- ¿Es anónima? (para las reglas de quién ve los votos)
create or replace function public.comunidad_encuesta_anonima(p_post uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select x.encuesta -> 'anonima' = 'true'::jsonb from public.comunidad_posts x where x.id = p_post), false)
$$;

-- En una de varias respuestas, cada uno puede tener un voto por opción
do $$
begin
  if exists (select 1 from pg_constraint c where c.conrelid = 'public.comunidad_votos'::regclass and c.contype = 'p'
             and pg_get_constraintdef(c.oid) = 'PRIMARY KEY (post_id, autor_id)') then
    alter table public.comunidad_votos drop constraint comunidad_votos_pkey;
    alter table public.comunidad_votos add constraint comunidad_votos_pkey primary key (post_id, autor_id, opcion);
  end if;
end $$;

-- Votar: en una de una respuesta, como siempre (votar otra la cambia); en una de varias, cada opción se marca o se desmarca.
-- Devuelve la opción que queda marcada (o null si se ha desmarcado)
create or replace function public.comunidad_votar(p_post uuid, p_opcion integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  x public.comunidad_posts;
  v_cierre timestamptz;
  v_varias boolean;
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then
    raise exception 'Para votar tienes que estar en la comunidad' using errcode = '42501';
  end if;
  select * into x from public.comunidad_posts k where k.id = p_post and k.tipo = 'encuesta' and public.comunidad_post_visible(k.id);
  if not found then raise exception 'Esa encuesta ya no está' using errcode = '42501'; end if;
  if p_opcion is null or p_opcion < 0 or p_opcion >= jsonb_array_length(x.encuesta -> 'opciones') then
    raise exception 'Esa opción no existe' using errcode = '22023';
  end if;
  v_cierre := (x.encuesta ->> 'cierre')::timestamptz;
  if v_cierre is not null and now() >= v_cierre then raise exception 'La encuesta ya está cerrada' using errcode = '22023'; end if;
  v_varias := x.encuesta -> 'varias' = 'true'::jsonb;
  perform pg_advisory_xact_lock(hashtextextended('comunidad_voto:' || p_post || ':' || auth.uid(), 0));
  if v_varias then
    if exists (select 1 from public.comunidad_votos v where v.post_id = p_post and v.autor_id = auth.uid() and v.opcion = p_opcion) then
      delete from public.comunidad_votos where post_id = p_post and autor_id = auth.uid() and opcion = p_opcion;
      return null;
    end if;
    perform fbe_privado.comunidad_gastar_cupo('voto');
    insert into public.comunidad_votos (post_id, autor_id, atleta_id, opcion) values (p_post, auth.uid(), public.mi_atleta_id(), p_opcion)
    on conflict (post_id, autor_id, opcion) do nothing;
    return p_opcion;
  end if;
  -- Votar lo mismo otra vez no cambia nada (ni gasta cupo); votar o cambiar el voto, como mucho 30 veces al día
  if exists (select 1 from public.comunidad_votos v where v.post_id = p_post and v.autor_id = auth.uid() and v.opcion = p_opcion) then
    return p_opcion;
  end if;
  perform fbe_privado.comunidad_gastar_cupo('voto');
  delete from public.comunidad_votos where post_id = p_post and autor_id = auth.uid();
  insert into public.comunidad_votos (post_id, autor_id, atleta_id, opcion) values (p_post, auth.uid(), public.mi_atleta_id(), p_opcion);
  return p_opcion;
end $$;

-- Los votos de una encuesta anónima: cada uno ve el suyo; los demás, nadie (tampoco el coach)
drop policy if exists coach_ver on public.comunidad_votos;
create policy coach_ver on public.comunidad_votos for select to authenticated
  using (public.es_coach() and (autor_id = auth.uid() or not public.comunidad_encuesta_anonima(post_id)));
drop policy if exists miembro_ver on public.comunidad_votos;
create policy miembro_ver on public.comunidad_votos for select to authenticated
  using (public.comunidad_soy_miembro() and public.comunidad_autor_visible(autor_id) and public.comunidad_post_visible(post_id)
         and (autor_id = auth.uid() or not public.comunidad_encuesta_anonima(post_id)));

-- Cuántos votos tiene cada opción (de quien sigue dentro y se ve), para las anónimas. Solo de las encuestas que se ven
create or replace function public.comunidad_encuesta_cuentas(p_posts uuid[])
returns table (post_id uuid, opcion smallint, votos integer, personas integer)
language sql stable security definer set search_path = '' as $$
  select v.post_id, v.opcion, count(*)::integer,
    (select count(distinct w.autor_id)::integer from public.comunidad_votos w where w.post_id = v.post_id and public.comunidad_autor_visible(w.autor_id))
  from public.comunidad_votos v
  join public.comunidad_posts x on x.id = v.post_id and x.tipo = 'encuesta'
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and v.post_id = any (coalesce(p_posts, '{}')) and cardinality(coalesce(p_posts, '{}')) <= 100
    and public.comunidad_post_visible(v.post_id) and public.comunidad_autor_visible(v.autor_id)
  group by v.post_id, v.opcion
$$;

-- ---------------------------------------------------------------------
-- 5. La lista de espera de las quedadas llenas
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_evento_espera (
  evento_id  uuid not null references public.comunidad_eventos(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  atleta_id  uuid references public.atletas(id) on delete cascade,
  creado_en  timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
create index if not exists comunidad_evento_espera_perfil on public.comunidad_evento_espera (perfil_id);
create index if not exists comunidad_evento_espera_atleta on public.comunidad_evento_espera (atleta_id);
alter table public.comunidad_evento_espera enable row level security;
drop policy if exists coach_ver on public.comunidad_evento_espera;
create policy coach_ver on public.comunidad_evento_espera for select to authenticated using (public.es_coach());
drop policy if exists miembro_ver on public.comunidad_evento_espera;
create policy miembro_ver on public.comunidad_evento_espera for select to authenticated
  using (public.comunidad_soy_miembro() and public.comunidad_autor_visible(perfil_id));
grant select on public.comunidad_evento_espera to authenticated;

-- Si hay plaza y alguien espera, entra el primero de la lista (y le llega un aviso). Devuelve cuántos han entrado
create or replace function fbe_privado.comunidad_evento_promover(p_evento uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  e public.comunidad_eventos;
  w public.comunidad_evento_espera;
  v_n integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('comunidad_evento:' || coalesce(p_evento::text, ''), 0));
  select * into e from public.comunidad_eventos x where x.id = p_evento;
  if not found or e.cancelado_en is not null or e.empieza_en <= now() then return 0; end if;
  loop
    exit when e.plazas is not null and (select count(*) from public.comunidad_evento_asistentes a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id
                                         where a.evento_id = e.id and a.va) >= e.plazas;
    select s.* into w from public.comunidad_evento_espera s join fbe_privado.comunidad_dentro d on d.perfil_id = s.perfil_id
    where s.evento_id = e.id order by s.creado_en, s.perfil_id limit 1;
    exit when not found;
    delete from public.comunidad_evento_espera where evento_id = e.id and perfil_id = w.perfil_id;
    insert into public.comunidad_evento_asistentes (evento_id, perfil_id, atleta_id, va) values (e.id, w.perfil_id, w.atleta_id, true)
    on conflict (evento_id, perfil_id) do update set va = true, creado_en = now();
    perform fbe_privado.notificar_seguro(w.perfil_id, 'comunidad', 'Te ha tocado plaza 🎉',
      left('Ya vas a «' || e.titulo || '»: alguien ha dejado su plaza.', 160), '#equipo', 'comunidad_espera:' || e.id || ':' || w.perfil_id, null, e.empieza_en);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- Apuntarse a la lista de espera (solo si está lleno) o salir de ella. Devuelve el puesto (null: fuera de la lista)
create or replace function public.comunidad_evento_esperar(p_evento uuid, p_esperar boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  e public.comunidad_eventos;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para apuntarte tienes que estar en la comunidad' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('comunidad_evento:' || coalesce(p_evento::text, ''), 0));
  select * into e from public.comunidad_eventos x where x.id = p_evento;
  if not found then raise exception 'Ese evento ya no está' using errcode = '22023'; end if;
  if not coalesce(p_esperar, false) then
    delete from public.comunidad_evento_espera where evento_id = e.id and perfil_id = v_uid;
    return null;
  end if;
  if e.cancelado_en is not null then raise exception 'Ese evento está cancelado' using errcode = '22023'; end if;
  if e.empieza_en <= now() then raise exception 'Ese evento ya ha empezado' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_evento_asistentes a where a.evento_id = e.id and a.perfil_id = v_uid and a.va) then
    raise exception 'Ya vas' using errcode = '22023';
  end if;
  if e.plazas is null or (select count(*) from public.comunidad_evento_asistentes a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id
                          where a.evento_id = e.id and a.va) < e.plazas then
    raise exception 'Aún quedan plazas: apúntate sin esperar' using errcode = '22023';
  end if;
  if (select count(*) from public.comunidad_evento_espera s where s.evento_id = e.id) >= 100 then
    raise exception 'La lista de espera está llena' using errcode = '54000';
  end if;
  insert into public.comunidad_evento_espera (evento_id, perfil_id, atleta_id) values (e.id, v_uid, public.mi_atleta_id())
  on conflict (evento_id, perfil_id) do nothing;
  return (select count(*)::integer from public.comunidad_evento_espera s join fbe_privado.comunidad_dentro d on d.perfil_id = s.perfil_id
          where s.evento_id = e.id and (s.creado_en, s.perfil_id) <= (select t.creado_en, t.perfil_id from public.comunidad_evento_espera t
                                                                       where t.evento_id = e.id and t.perfil_id = v_uid));
end $$;

-- Al dejar una plaza (o al quitarla, por lo que sea) o al subir las plazas, entra quien espera
create or replace function fbe_privado.comunidad_evento_plaza_libre() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'comunidad_evento_asistentes' then
    if (tg_op = 'DELETE' and old.va) or (tg_op = 'UPDATE' and old.va and not new.va) then
      perform fbe_privado.comunidad_evento_promover(old.evento_id);
    end if;
  elsif new.plazas is distinct from old.plazas then
    perform fbe_privado.comunidad_evento_promover(new.id);
  end if;
  return null;
exception when others then
  raise warning 'FBE: la lista de espera del evento no ha podido avanzar: %', sqlerrm;
  return null;
end $$;
drop trigger if exists comunidad_evento_asistentes_zz_espera on public.comunidad_evento_asistentes;
create trigger comunidad_evento_asistentes_zz_espera after update or delete on public.comunidad_evento_asistentes
  for each row execute function fbe_privado.comunidad_evento_plaza_libre();
drop trigger if exists comunidad_eventos_zz_espera on public.comunidad_eventos;
create trigger comunidad_eventos_zz_espera after update of plazas on public.comunidad_eventos
  for each row execute function fbe_privado.comunidad_evento_plaza_libre();

-- Quien se apunta deja de esperar
create or replace function fbe_privado.comunidad_evento_ya_va() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.va then delete from public.comunidad_evento_espera where evento_id = new.evento_id and perfil_id = new.perfil_id; end if;
  return null;
end $$;
drop trigger if exists comunidad_evento_asistentes_zz_ya_va on public.comunidad_evento_asistentes;
create trigger comunidad_evento_asistentes_zz_ya_va after insert or update of va on public.comunidad_evento_asistentes
  for each row execute function fbe_privado.comunidad_evento_ya_va();

-- ---------------------------------------------------------------------
-- 6. Proponer un reto (los atletas; el coach lo saca desde sus retos, o lo descarta)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_retos_propuestas (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  atleta_id    uuid references public.atletas(id) on delete cascade,
  titulo       text not null,
  descripcion  text,
  objetivo     smallint not null,               -- sesiones que propone
  dias         smallint not null,               -- cuánto dura
  estado       text not null default 'pendiente',
  reto_id      uuid references public.comunidad_retos(id) on delete set null,
  creado_en    timestamptz not null default now(),
  resuelta_en  timestamptz
);
create index if not exists comunidad_retos_propuestas_perfil on public.comunidad_retos_propuestas (perfil_id, creado_en desc);
create index if not exists comunidad_retos_propuestas_atleta on public.comunidad_retos_propuestas (atleta_id);
create index if not exists comunidad_retos_propuestas_reto on public.comunidad_retos_propuestas (reto_id) where reto_id is not null;
alter table public.comunidad_retos_propuestas drop constraint if exists comunidad_retos_propuestas_validas;
alter table public.comunidad_retos_propuestas add constraint comunidad_retos_propuestas_validas check (
  char_length(titulo) between 1 and 80 and public.texto_visible(titulo)
  and (descripcion is null or (char_length(descripcion) between 1 and 500 and public.texto_visible(descripcion)))
  and objetivo between 1 and 100 and dias between 3 and 90
  and estado in ('pendiente', 'aprobada', 'descartada')
  and (estado = 'pendiente') = (resuelta_en is null)
);
alter table public.comunidad_retos_propuestas enable row level security;
drop policy if exists coach_ver on public.comunidad_retos_propuestas;
create policy coach_ver on public.comunidad_retos_propuestas for select to authenticated using (public.es_coach());
drop policy if exists propio_ver on public.comunidad_retos_propuestas;
create policy propio_ver on public.comunidad_retos_propuestas for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_retos_propuestas to authenticated;

-- Proponer uno: una pendiente a la vez y, como mucho, tres al mes. Al coach le llega un aviso
create or replace function public.comunidad_reto_proponer(p_titulo text, p_descripcion text default null, p_objetivo integer default 8, p_dias integer default 14)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_titulo text := nullif(btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g')), '');
  v_desc text := nullif(btrim(coalesce(p_descripcion, '')), '');
  v_id uuid;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para proponer un reto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if v_titulo is null then raise exception 'Ponle un título al reto' using errcode = '22023'; end if;
  if char_length(v_titulo) > 80 then raise exception 'El título, hasta 80 letras' using errcode = '22023'; end if;
  if v_desc is not null and char_length(v_desc) > 500 then raise exception 'La explicación, hasta 500 letras' using errcode = '22023'; end if;
  if p_objetivo is null or p_objetivo not between 1 and 100 then raise exception 'El objetivo, de 1 a 100 sesiones' using errcode = '22023'; end if;
  if p_dias is null or p_dias not between 3 and 90 then raise exception 'De 3 a 90 días' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('comunidad_reto_proponer:' || v_uid, 0));
  if exists (select 1 from public.comunidad_retos_propuestas r where r.perfil_id = v_uid and r.estado = 'pendiente') then
    raise exception 'Ya tienes una propuesta esperando a tu coach' using errcode = '54000';
  end if;
  if (select count(*) from public.comunidad_retos_propuestas r where r.perfil_id = v_uid and r.creado_en > now() - interval '30 days') >= 3 then
    raise exception 'Como mucho tres propuestas al mes' using errcode = '54000';
  end if;
  if fbe_privado.comunidad_moderar_entrada(v_uid, false, concat_ws(' ', v_titulo, v_desc)) then
    raise exception 'Revisa las palabras de tu propuesta' using errcode = '22023';
  end if;
  insert into public.comunidad_retos_propuestas (perfil_id, atleta_id, titulo, descripcion, objetivo, dias)
  values (v_uid, public.mi_atleta_id(), v_titulo, v_desc, p_objetivo, p_dias)
  returning id into v_id;
  perform fbe_privado.notificar_seguro(p.id, 'comunidad', 'Un reto propuesto por el equipo',
            left(fbe_privado.comunidad_nombre(v_uid) || ' propone «' || v_titulo || '». Míralo en tus retos.', 160), '#equipo', 'comunidad_reto_propuesto:' || v_id)
  from public.perfiles p where p.rol = 'coach';
  return v_id;
end $$;

-- Retirar la mía mientras está pendiente
create or replace function public.comunidad_reto_propuesta_retirar(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.comunidad_retos_propuestas r where r.id = p_id and r.perfil_id = auth.uid() and r.estado = 'pendiente';
$$;

-- El coach: la saca (con el reto que ha creado a partir de ella) o la descarta. A quien la propuso, si sale, le llega un aviso
create or replace function public.comunidad_reto_propuesta_resolver(p_id uuid, p_reto uuid default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  x public.comunidad_retos_propuestas;
  r public.comunidad_retos;
begin
  if not public.es_coach() then raise exception 'Las propuestas las resuelve el coach' using errcode = '42501'; end if;
  select * into x from public.comunidad_retos_propuestas k where k.id = p_id for update;
  if not found then raise exception 'Esa propuesta ya no está' using errcode = '22023'; end if;
  if x.estado <> 'pendiente' then return x.estado; end if;
  if p_reto is not null then
    select * into r from public.comunidad_retos k where k.id = p_reto;
    if not found then raise exception 'Ese reto no existe' using errcode = '22023'; end if;
  end if;
  update public.comunidad_retos_propuestas k
  set estado = case when p_reto is null then 'descartada' else 'aprobada' end, reto_id = p_reto, resuelta_en = now()
  where k.id = p_id;
  delete from public.notificaciones n where n.estado = 'pendiente' and n.clave = 'comunidad_reto_propuesto:' || p_id;
  if p_reto is not null and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = x.perfil_id) then
    perform fbe_privado.notificar_seguro(x.perfil_id, 'comunidad', 'Tu reto ya está en el equipo 🏁',
      left('«' || r.titulo || '», a partir de tu propuesta. Míralo en Equipo.', 160), '#equipo', 'comunidad_reto_aprobado:' || p_id);
  end if;
  return case when p_reto is null then 'descartada' else 'aprobada' end;
end $$;

-- ---------------------------------------------------------------------
-- 7. «A mí también» en las preguntas al coach (solo cuántos)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_amitambien (
  post_id    uuid not null references public.comunidad_posts(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  atleta_id  uuid references public.atletas(id) on delete cascade,
  creado_en  timestamptz not null default now(),
  primary key (post_id, perfil_id)
);
create index if not exists comunidad_amitambien_perfil on public.comunidad_amitambien (perfil_id);
create index if not exists comunidad_amitambien_atleta on public.comunidad_amitambien (atleta_id);
alter table public.comunidad_amitambien enable row level security;
drop policy if exists propio_ver on public.comunidad_amitambien;
create policy propio_ver on public.comunidad_amitambien for select to authenticated using (perfil_id = auth.uid());
grant select on public.comunidad_amitambien to authenticated;

-- Marcarlo (o quitarlo) en una pregunta al coach de otra persona. Devuelve cuántos lo tienen ya
create or replace function public.comunidad_amitambien(p_post uuid, p_si boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  x public.comunidad_posts;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts k where k.id = p_post and public.comunidad_post_visible(k.id);
  if not found or x.tema is distinct from 'pregunta' then raise exception 'Esa pregunta ya no está' using errcode = '42501'; end if;
  if x.autor_id = v_uid then raise exception 'Es tu pregunta' using errcode = '22023'; end if;
  if coalesce(p_si, false) then
    insert into public.comunidad_amitambien (post_id, perfil_id, atleta_id) values (p_post, v_uid, public.mi_atleta_id())
    on conflict (post_id, perfil_id) do nothing;
  else
    delete from public.comunidad_amitambien where post_id = p_post and perfil_id = v_uid;
  end if;
  return (select count(*)::integer from public.comunidad_amitambien a where a.post_id = p_post and public.comunidad_autor_visible(a.perfil_id));
end $$;

-- Cuántos tienen cada pregunta (de quien sigue dentro) y si la tengo yo
create or replace function public.comunidad_amitambien_cuentas(p_posts uuid[])
returns table (post_id uuid, n integer, mio boolean)
language sql stable security definer set search_path = '' as $$
  select a.post_id, count(*)::integer, bool_or(a.perfil_id = auth.uid())
  from public.comunidad_amitambien a
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and a.post_id = any (coalesce(p_posts, '{}')) and cardinality(coalesce(p_posts, '{}')) <= 100
    and public.comunidad_post_visible(a.post_id) and public.comunidad_autor_visible(a.perfil_id)
  group by a.post_id
$$;

-- ---------------------------------------------------------------------
-- 8. Destacar la publicación de un atleta un día, arriba del muro (una a la vez)
-- ---------------------------------------------------------------------
alter table public.comunidad_posts add column if not exists destacada_hasta timestamptz;
create index if not exists comunidad_posts_destacada on public.comunidad_posts (destacada_hasta) where destacada_hasta is not null;

-- Nada se publica ya destacado ni con un comentario fijado: eso, con sus funciones (un atleta no se destaca a sí mismo)
create or replace function fbe_privado.comunidad_post_114() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.destacada_hasta := null;
  new.comentario_fijado := null;
  return new;
end $$;
drop trigger if exists comunidad_posts_aj_114 on public.comunidad_posts;
create trigger comunidad_posts_aj_114 before insert on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_post_114();

create or replace function public.comunidad_destacar_post(p_post uuid, p_destacar boolean) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  x public.comunidad_posts;
  v_hasta timestamptz := case when coalesce(p_destacar, false) then now() + interval '1 day' end;
begin
  if not public.es_coach() then raise exception 'Destacar es cosa del coach' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts k where k.id = p_post;
  if not found or x.oculta then raise exception 'Esa publicación ya no está' using errcode = '22023'; end if;
  if v_hasta is not null then
    if x.atleta_id is null or x.tipo not in ('post', 'entreno', 'logro', 'receta') then
      raise exception 'Se destaca la publicación de un atleta' using errcode = '22023';
    end if;
    if x.retenida then raise exception 'Primero apruébala' using errcode = '22023'; end if;
    update public.comunidad_posts k set destacada_hasta = null where k.destacada_hasta is not null and k.id <> p_post;
  end if;
  update public.comunidad_posts k set destacada_hasta = v_hasta where k.id = p_post;
  if v_hasta is not null and x.destacada_hasta is null and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = x.autor_id) then
    perform fbe_privado.notificar_seguro(x.autor_id, 'comunidad', 'Tu coach ha destacado tu publicación ⭐',
      'Hoy sale arriba del muro, para todo el equipo.', '#equipo/' || x.id, 'comunidad_destacada:' || x.id, null, v_hasta);
  end if;
  return v_hasta;
end $$;

-- ---------------------------------------------------------------------
-- 9. Compartir una receta del recetario del equipo en el muro (su nombre y sus macros; la foto la pone la app desde la receta)
-- ---------------------------------------------------------------------
alter table public.comunidad_posts add column if not exists receta_id uuid references public.recetas(id) on delete set null;
create index if not exists comunidad_posts_receta on public.comunidad_posts (receta_id) where receta_id is not null;

-- Los tipos de publicación, con «receta» (la regla de la 045, con ella)
alter table public.comunidad_posts drop constraint if exists comunidad_posts_validos;
alter table public.comunidad_posts add constraint comunidad_posts_validos check (
  tipo in ('aviso', 'post', 'entreno', 'logro', 'encuesta', 'momento', 'aniversario', 'receta')
  and (texto is null or (char_length(texto) between 1 and 2000 and public.texto_visible(texto)))
  and (tipo not in ('aviso', 'encuesta') or texto is not null)
  and (tipo <> 'encuesta' or char_length(texto) <= 300)
  and (tipo <> 'post' or texto is not null or foto_ruta is not null)
  and (tipo in ('entreno', 'logro', 'aniversario', 'receta')) = (resumen is not null)
  and (tipo = 'entreno' or sesion_id is null)
  and (tipo = 'logro' or reto_id is null)
  and (tipo in ('post', 'aviso', 'momento') or foto_ruta is null)
  and (tipo = 'encuesta') = (encuesta is not null)
  and (encuesta is null or public.comunidad_encuesta_valida(encuesta))
  and (not fijada or tipo in ('aviso', 'encuesta'))
  and cardinality(menciones) <= 5
  and (foto_ruta is null or foto_ruta ~ '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)/[A-Za-z0-9]{8,40}\.jpg$')
  and (resumen is null or (jsonb_typeof(resumen) = 'object' and pg_column_size(resumen) <= 16000))
);
alter table public.comunidad_posts drop constraint if exists comunidad_posts_114_validos;
alter table public.comunidad_posts add constraint comunidad_posts_114_validos check (
  (tipo = 'receta' or receta_id is null)
  and (destacada_hasta is null or (atleta_id is not null and tipo in ('post', 'entreno', 'logro', 'receta')))
);

-- Compartirla, con unas palabras opcionales. Solo las del recetario del equipo (las que ve todo el equipo)
create or replace function public.comunidad_compartir_receta(p_receta uuid, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  r public.recetas;
  v_id uuid;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para compartir tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into r from public.recetas k where k.id = p_receta and k.para_todos;
  if not found then raise exception 'Esa receta no está en el recetario del equipo' using errcode = '22023'; end if;
  if v_texto is not null and char_length(v_texto) > 2000 then raise exception 'Hasta 2.000 letras' using errcode = '22023'; end if;
  insert into public.comunidad_posts (tipo, autor_id, atleta_id, texto, receta_id, resumen, retenida)
  values ('receta', v_uid, public.mi_atleta_id(), v_texto, r.id,
          jsonb_strip_nulls(jsonb_build_object('nombre', r.nombre, 'kcal', r.kcal, 'proteina_g', r.proteina_g, 'carbos_g', r.carbos_g,
                                               'grasa_g', r.grasa_g, 'minutos', r.minutos, 'raciones', r.raciones)),
          v_texto is not null and fbe_privado.comunidad_moderar_entrada(v_uid, true, v_texto))
  returning id into v_id;
  return v_id;
end $$;

-- El aviso al coach también puede ser de una receta compartida o de un comentario con foto (la regla de la 045, con ellos)
alter table public.comunidad_reportes drop constraint if exists comunidad_reportes_validos;
alter table public.comunidad_reportes add constraint comunidad_reportes_validos check (
  (motivo is null or (char_length(motivo) between 1 and 300 and public.texto_visible(motivo)))
  and (copia_tipo is null or copia_tipo in ('aviso', 'post', 'entreno', 'logro', 'encuesta', 'comentario', 'momento', 'aniversario', 'receta'))
  and (copia_texto is null or char_length(copia_texto) <= 2000)
  and (copia_autor_nombre is null or char_length(copia_autor_nombre) <= 80)
);
create or replace function public.comunidad_avisar_coach(p_post uuid default null, p_comentario uuid default null, p_motivo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  x public.comunidad_posts;
  c public.comunidad_comentarios;
  v_id uuid;
begin
  if v_uid is null or not public.comunidad_soy_miembro() then
    raise exception 'Para avisar al coach tienes que estar en la comunidad' using errcode = '42501';
  end if;
  if p_comentario is not null then
    select * into c from public.comunidad_comentarios k
    where k.id = p_comentario and not k.oculto and public.comunidad_comentario_visible(k.id);
    if not found then raise exception 'Ese comentario ya no está' using errcode = '42501'; end if;
    select * into x from public.comunidad_posts k where k.id = c.post_id;
  else
    select * into x from public.comunidad_posts k where k.id = p_post and public.comunidad_post_visible(k.id);
    if not found then raise exception 'Esa publicación ya no está' using errcode = '42501'; end if;
  end if;
  if v_motivo is not null and char_length(v_motivo) > 300 then raise exception 'El motivo, hasta 300 letras' using errcode = '22023'; end if;
  select r.id into v_id from public.comunidad_reportes r
  where r.autor_id = v_uid and r.post_id = x.id and r.comentario_id is not distinct from p_comentario and r.resuelto_en is null;
  if v_id is not null then return v_id; end if;
  perform fbe_privado.comunidad_gastar_cupo('reporte');
  insert into public.comunidad_reportes (post_id, comentario_id, autor_id, motivo, de_comentario, copia_tipo, copia_texto, copia_foto, copia_fotos,
                                         copia_autor_id, copia_autor_nombre, copia_atleta_id, copia_creado_en)
  values (x.id, p_comentario, v_uid, v_motivo, p_comentario is not null,
          case when p_comentario is not null then 'comentario' else x.tipo end,
          left(case when p_comentario is not null then c.texto
                    when x.tipo = 'entreno' then concat_ws(': ', 'Entreno compartido', x.resumen ->> 'nombre', x.texto)
                    when x.tipo = 'logro' then concat_ws(': ', 'Logro', x.resumen ->> 'titulo', x.texto)
                    when x.tipo = 'receta' then concat_ws(': ', 'Receta', x.resumen ->> 'nombre', x.texto)
                    else x.texto end, 2000),
          case when p_comentario is null then x.foto_ruta else c.foto_ruta end,
          case when p_comentario is null then x.fotos end,
          case when p_comentario is not null then c.autor_id else x.autor_id end,
          left(fbe_privado.comunidad_nombre(case when p_comentario is not null then c.autor_id else x.autor_id end), 80),
          case when p_comentario is not null then c.atleta_id else x.atleta_id end,
          case when p_comentario is not null then c.creado_en else x.creado_en end)
  returning id into v_id;
  perform fbe_privado.notificar_seguro(p.id, 'comunidad', 'Aviso en la comunidad',
            case when p_comentario is null then 'Alguien te avisa de una publicación. Míralo en Revisar.' else 'Alguien te avisa de un comentario. Míralo en Revisar.' end,
            '#revisar', 'comunidad_reporte:' || v_id)
  from public.perfiles p where p.rol = 'coach';
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 10. Los avisos que llevan a su publicación (#equipo/<publicación>) y el resumen diario
-- ---------------------------------------------------------------------
alter table public.notificaciones drop constraint if exists notificaciones_validas;
alter table public.notificaciones add constraint notificaciones_validas check (
  tipo in ('respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
           'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'prueba', 'descanso', 'comunidad',
           'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'borrar_cuenta')
  and char_length(titulo) between 1 and 80
  and (cuerpo is null or char_length(cuerpo) <= 160)
  and (url in ('#hoy', '#semana', '#checkin', '#progreso', '#perfil', '#atletas', '#revisar', '#cuenta', '#mensajes', '#equipo')
       or url ~ '^#hoy/[a-z_]{2,20}$'
       or url ~ '^#mensajes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or url ~ '^#equipo/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or url ~ '^#videos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(@[0-9]{1,4}(\.[0-9])?)?$')
  and char_length(clave) between 1 and 100
  and estado in ('pendiente', 'enviando', 'enviada', 'caducada', 'fallida')
  and (canal is null or canal in ('push', 'email'))
  and intentos between 0 and 100
  and (error is null or char_length(error) <= 200)
) not valid;

-- Lo que retira los avisos pendientes de quien deja de estar dentro (027 y 042) mira también los que llevan a su publicación
create or replace function fbe_privado.comunidad_retirar_pendientes(p_perfil uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.notificaciones n
  where n.tipo = 'comunidad' and (n.url = '#equipo' or n.url like '#equipo/%') and n.estado = 'pendiente' and (p_perfil is null or n.usuario_id = p_perfil);
$$;
create or replace function fbe_privado.comunidad_retirar_suyas(p_perfil uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.notificaciones n
  where n.tipo = 'comunidad' and (n.url = '#equipo' or n.url like '#equipo/%') and n.estado = 'pendiente'
    and (n.clave like 'comunidad_animo:' || p_perfil || ':%' or n.clave like 'comunidad_mencion:%:' || replace(p_perfil::text, '-', '') || ':%'
         or n.clave = 'comunidad_bienvenida:' || p_perfil or n.clave like 'comunidad_companero:' || p_perfil || ':%'
         or n.clave like 'comunidad_mejor:%:' || p_perfil
         or exists (select 1 from public.comunidad_companeros c where p_perfil in (c.de, c.para)
                    and (n.clave like 'comunidad_pareja:' || c.id || ':%' or n.clave = 'comunidad_companero_si:' || c.id)));
$$;

-- Los avisos de la comunidad, a tu medida: también un resumen al día
alter table public.comunidad_miembros drop constraint if exists comunidad_miembros_avisos_validos;
alter table public.comunidad_miembros add constraint comunidad_miembros_avisos_validos check (avisos in ('todo', 'menciones', 'resumen', 'nada'));
create or replace function public.comunidad_avisos_modo(p_modo text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then raise exception 'No estás en la comunidad' using errcode = '42501'; end if;
  if p_modo is null or p_modo not in ('todo', 'menciones', 'resumen', 'nada') then raise exception 'Ese modo no existe' using errcode = '22023'; end if;
  update public.comunidad_miembros set avisos = p_modo where perfil_id = auth.uid() and salido_en is null;
  if p_modo = 'nada' then perform fbe_privado.comunidad_retirar_pendientes(auth.uid()); end if;
  return p_modo;
end $$;

-- Lo que se junta para el resumen: por persona y día (en Madrid)
create table if not exists fbe_privado.comunidad_resumen_dia (
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  dia          date not null,
  comentarios  integer not null default 0,
  reacciones   integer not null default 0,
  menciones    integer not null default 0,
  otros        integer not null default 0,
  primary key (perfil_id, dia)
);
alter table fbe_privado.comunidad_resumen_dia enable row level security;
revoke all on fbe_privado.comunidad_resumen_dia from public, anon, authenticated;

-- Antes de guardar una notificación de la comunidad (la de la 113, con lo nuevo): los comentarios, las reacciones, los avisos del
-- coach y lo destacado llevan a su publicación; con el resumen diario, lo del día se apunta y sale junto por la tarde (los avisos
-- del coach, la plaza de la lista de espera y el propio resumen salen en el momento)
create or replace function fbe_privado.comunidad_filtrar_aviso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_pausa timestamptz;
  v_modo text;
  v_clave text := coalesce(new.clave, '');
  v_post text;
begin
  -- (114) a su publicación
  if new.url = '#equipo' then
    v_post := coalesce(substring(v_clave from '^comunidad:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):'),
                       substring(v_clave from '^comunidad_aviso:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$'));
    if v_post is not null then new.url := '#equipo/' || v_post; end if;
  end if;
  select k.pausa_hasta, k.avisos into v_pausa, v_modo from public.comunidad_miembros k
  where k.perfil_id = new.usuario_id and k.salido_en is null order by k.creado_en desc limit 1;
  if v_modo is not null then
    if v_pausa > now() or v_modo = 'nada' then return null; end if;
    if v_modo = 'menciones' and not (v_clave like 'comunidad_mencion:%' or v_clave like 'comunidad_aviso:%' or v_clave like 'comunidad_espera:%'
                                     or v_clave ~ '^comunidad:[0-9a-f-]{36}:r[0-9]') then
      return null;
    end if;
  end if;
  if v_clave ~ '^comunidad:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:'
     and exists (select 1 from public.comunidad_seguimientos s
                 where s.perfil_id = new.usuario_id and s.post_id = substr(v_clave, 11, 36)::uuid and not s.sigue) then
    return null;
  end if;
  -- (114) el resumen diario
  if v_modo = 'resumen' and not (v_clave like 'comunidad_aviso:%' or v_clave like 'comunidad_espera:%' or v_clave like 'comunidad_resumen_dia:%'
                                 or v_clave like 'comunidad_reporte:%') then
    insert into fbe_privado.comunidad_resumen_dia as d (perfil_id, dia, comentarios, reacciones, menciones, otros)
    values (new.usuario_id, (now() at time zone 'Europe/Madrid')::date,
            case when v_clave ~ '^comunidad:[0-9a-f-]{36}:(r|s)' or (v_clave ~ '^comunidad:[0-9a-f-]{36}:' and new.titulo like '% ha comentado %') then 1 else 0 end,
            case when v_clave ~ '^comunidad:[0-9a-f-]{36}:[0-9]' and new.titulo like '% ha reaccionado %' then 1 else 0 end,
            case when v_clave like 'comunidad_mencion:%' then 1 else 0 end,
            case when not (v_clave ~ '^comunidad:[0-9a-f-]{36}:' or v_clave like 'comunidad_mencion:%') then 1 else 0 end)
    on conflict (perfil_id, dia) do update
      set comentarios = d.comentarios + excluded.comentarios, reacciones = d.reacciones + excluded.reacciones,
          menciones = d.menciones + excluded.menciones, otros = d.otros + excluded.otros;
    return null;
  end if;
  return new;
exception when others then
  raise warning 'FBE: el filtro de avisos de la comunidad no ha podido mirar uno: %', sqlerrm;
  return new;
end $$;

-- Por la tarde (de 20:00 a 21:00 en Madrid), el resumen de lo del día a quien lo ha elegido; lo de días anteriores que no salió,
-- junto. Lo llama una tarea cada hora (pg_cron); devuelve cuántos ha mandado
create or replace function fbe_privado.comunidad_mandar_resumenes(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_n integer := 0;
  x record;
  v_partes text[];
  v_cuerpo text;
begin
  if extract(hour from v_local) <> 20 then return 0; end if;
  for x in select d.perfil_id, sum(d.comentarios)::integer c, sum(d.reacciones)::integer r, sum(d.menciones)::integer m, sum(d.otros)::integer o
           from fbe_privado.comunidad_resumen_dia d where d.dia <= v_hoy group by d.perfil_id loop
    delete from fbe_privado.comunidad_resumen_dia d where d.perfil_id = x.perfil_id and d.dia <= v_hoy;
    continue when x.c + x.r + x.m + x.o = 0
               or not exists (select 1 from fbe_privado.comunidad_dentro k where k.perfil_id = x.perfil_id)
               or not exists (select 1 from public.comunidad_miembros k where k.perfil_id = x.perfil_id and k.salido_en is null and k.avisos = 'resumen'
                                and (k.pausa_hasta is null or k.pausa_hasta <= p_ahora));
    v_partes := array_remove(array[
      case when x.c = 1 then '1 comentario' when x.c > 1 then x.c || ' comentarios' end,
      case when x.r = 1 then '1 reacción' when x.r > 1 then x.r || ' reacciones' end,
      case when x.m = 1 then '1 mención' when x.m > 1 then x.m || ' menciones' end,
      case when x.o = 1 then '1 aviso más' when x.o > 1 then x.o || ' avisos más' end], null);
    v_cuerpo := case when cardinality(v_partes) = 1 then v_partes[1]
                     else array_to_string(v_partes[1:cardinality(v_partes) - 1], ', ') || ' y ' || v_partes[cardinality(v_partes)] end || '. Míralo en Equipo.';
    if fbe_privado.notificar_seguro(x.perfil_id, 'comunidad', 'Hoy en el equipo', left(v_cuerpo, 160), '#equipo', 'comunidad_resumen_dia:' || v_hoy,
                                    p_ahora, (v_hoy + time '23:59') at time zone 'Europe/Madrid') then
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;
revoke all on function fbe_privado.comunidad_mandar_resumenes(timestamptz) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      execute $q$select cron.schedule('fbe-resumen-comunidad', '3 * * * *', 'select fbe_privado.comunidad_mandar_resumenes()')$q$;
      raise notice 'FBE: el resumen diario de la comunidad, programado (tarea fbe-resumen-comunidad, cada hora; sale de 20:00 a 21:00).';
    exception when others then
      raise warning 'FBE: no se ha podido programar la tarea fbe-resumen-comunidad (%). Ejecuta supabase/notificaciones_programadas.sql.', sqlerrm;
    end;
  else
    raise notice 'FBE: sin pg_cron todavía: la tarea fbe-resumen-comunidad la programa supabase/notificaciones_programadas.sql.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 11. Salir (con «borrar lo mío» también se va lo de la 114) y lo nuevo para «Descargar mis datos»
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 114 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_114() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'lo_que_ocultas', (select jsonb_build_object('temas', m.temas_ocultos, 'palabras', m.palabras_silenciadas, 'tarjetas', m.tarjetas_ocultas)
                       from public.comunidad_miembros m where m.perfil_id = auth.uid() order by m.creado_en desc limit 1),
    'silenciados', coalesce((select jsonb_agg(jsonb_build_object(
                              'a', coalesce((select m.nombre from public.comunidad_miembros m where m.perfil_id = s.a_quien order by m.creado_en desc limit 1), 'Alguien del equipo'),
                              'desde', s.creado_en) order by s.creado_en)
                            from public.comunidad_silenciados s where s.quien = auth.uid()), '[]'::jsonb),
    'a_mi_tambien', coalesce((select jsonb_agg(jsonb_build_object('post_id', a.post_id, 'desde', a.creado_en) order by a.creado_en)
                              from public.comunidad_amitambien a where a.perfil_id = auth.uid()), '[]'::jsonb),
    'listas_de_espera', coalesce((select jsonb_agg(jsonb_build_object('evento_id', e.evento_id, 'desde', e.creado_en) order by e.creado_en)
                                  from public.comunidad_evento_espera e where e.perfil_id = auth.uid()), '[]'::jsonb),
    'retos_propuestos', coalesce((select jsonb_agg(jsonb_build_object('titulo', r.titulo, 'descripcion', r.descripcion, 'objetivo', r.objetivo, 'dias', r.dias,
                                                                   'estado', r.estado, 'creado_en', r.creado_en) order by r.creado_en)
                                  from public.comunidad_retos_propuestas r where r.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 114
create or replace function public.comunidad_114() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 12. Permisos (como al final de 003 a 113)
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

insert into public.fbe_migraciones (numero) values (114)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
