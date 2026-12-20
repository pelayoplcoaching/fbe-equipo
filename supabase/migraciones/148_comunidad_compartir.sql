-- =====================================================================
-- FBE Equipo, migración 148: la comunidad, tanda B2 (sexta parte): compartir y cocinar juntos
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 9, 15, 34 y 36 de «claude/propuesta-comunidad-50.md»; el 20/12 a las
-- 10:38, «ponte de momento con la uno», lo que queda de la comunidad):
--   1. (n.º 9) Compartir en el muro una guía de Aprende o un protocolo, con su tarjeta (hasta ahora, solo recetas y vídeos del
--      canal). Los protocolos, solo los seis que ya valen para un reto (luz, el móvil fuera, caminar y movilidad): nada de
--      alimentación, suplementos, alcohol ni estrés. La tarjeta la escribe la base (título de la guía o del protocolo), no la app.
--   2. (n.º 15) La guía de la semana: el coach elige una guía y escribe por qué; sale arriba del muro toda la semana y se comenta
--      en su publicación (un aviso con la tarjeta de la guía).
--   3. (n.º 36) Cocinamos la misma: el coach elige la receta de la semana (del recetario del equipo); quien la hace sube su foto
--      (una por semana) y el equipo ve cuántos la han hecho y sus fotos.
--   4. (n.º 34) Después de la quedada: sus fotos, en su propio álbum. Las suben quienes iban (o estuvieron), quien la organiza y el
--      coach, desde que empieza hasta tres días después; tres por persona.
--   Las fotos son publicaciones del muro como las demás (se ven, se ocultan, se avisan y se borran igual), con una marca de la
--   quedada o de la receta. Al salir de la comunidad borrando lo suyo, se van con sus publicaciones. «Descargar mis datos» lo
--   lleva (comunidad_mis_datos_148).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 147 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 148 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 148 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 148;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 147) then  -- (2) la anterior
    raise exception 'Falta la migración 147 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo que una publicación lleva pegado: una guía o un protocolo (n.º 9), una quedada (n.º 34) o la receta de la semana (n.º 36)
-- ---------------------------------------------------------------------
-- Los protocolos que se comparten (los mismos que valen para un reto, 145) y su nombre en el catálogo de la app
create or replace function fbe_privado.comunidad_protocolo_nombre(p_id text) returns text
language sql immutable set search_path = '' as $$
  select case p_id
    when 'luz-manana' then 'Luz natural por la mañana'
    when 'luz-tarde' then 'Luz de día por la tarde'
    when 'luz-baja' then 'Luz baja por la noche'
    when 'movil-fuera' then 'El móvil, fuera del dormitorio'
    when 'caminar' then 'Caminar cada día'
    when 'movilidad' then 'Diez minutos de movilidad'
  end
$$;

-- { tipo: 'guia', guia_id, clave, titulo, subtitulo? } o { tipo: 'protocolo', id, titulo }
create or replace function public.comunidad_adjunto_valido(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if p is null then return true; end if;
  if jsonb_typeof(p) <> 'object' or pg_column_size(p) > 2000 then return false; end if;
  if p ->> 'tipo' = 'guia' then
    return (p ->> 'guia_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       and (p ->> 'clave') ~ '^[a-z0-9][a-z0-9-]{0,39}$'
       and char_length(coalesce(p ->> 'titulo', '')) between 1 and 200
       and (not p ? 'subtitulo' or char_length(coalesce(p ->> 'subtitulo', '')) between 1 and 300)
       and not exists (select 1 from jsonb_object_keys(p) k where k not in ('tipo', 'guia_id', 'clave', 'titulo', 'subtitulo'));
  elsif p ->> 'tipo' = 'protocolo' then
    return fbe_privado.comunidad_protocolo_nombre(p ->> 'id') is not null and p ->> 'titulo' = fbe_privado.comunidad_protocolo_nombre(p ->> 'id')
       and not exists (select 1 from jsonb_object_keys(p) k where k not in ('tipo', 'id', 'titulo'));
  end if;
  return false;
exception when others then
  return false;
end $$;

alter table public.comunidad_posts add column if not exists adjunto jsonb;
alter table public.comunidad_posts add column if not exists evento_id uuid references public.comunidad_eventos(id) on delete set null;
alter table public.comunidad_posts add column if not exists cocinada_id uuid references public.recetas(id) on delete set null;
create index if not exists comunidad_posts_evento on public.comunidad_posts (evento_id) where evento_id is not null;
create index if not exists comunidad_posts_cocinada on public.comunidad_posts (cocinada_id, creado_en) where cocinada_id is not null;

-- Los tipos de publicación (la regla de la 114, igual salvo una cosa: una publicación con una guía o un protocolo pegados puede
-- ir sin texto, como una receta compartida)
alter table public.comunidad_posts drop constraint if exists comunidad_posts_validos;
alter table public.comunidad_posts add constraint comunidad_posts_validos check (
  tipo in ('aviso', 'post', 'entreno', 'logro', 'encuesta', 'momento', 'aniversario', 'receta')
  and (texto is null or (char_length(texto) between 1 and 2000 and public.texto_visible(texto)))
  and (tipo not in ('aviso', 'encuesta') or texto is not null)
  and (tipo <> 'encuesta' or char_length(texto) <= 300)
  and (tipo <> 'post' or texto is not null or foto_ruta is not null or adjunto is not null)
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
-- Lo de la 148: lo pegado va en publicaciones y avisos; la quedada y la receta, con su foto; y una cosa a la vez
alter table public.comunidad_posts drop constraint if exists comunidad_posts_148_validos;
alter table public.comunidad_posts add constraint comunidad_posts_148_validos check (
  public.comunidad_adjunto_valido(adjunto)
  and (adjunto is null or (tipo in ('post', 'aviso') and foto_ruta is null and fotos is null))
  and (evento_id is null or (tipo in ('post', 'aviso') and foto_ruta is not null))
  and (cocinada_id is null or (tipo = 'post' and foto_ruta is not null))
  and num_nonnulls(adjunto, evento_id, cocinada_id) <= 1
);

-- Nada de esto se pone desde la app a mano: solo con las funciones de abajo (que escriben la tarjeta). Y no se cambia después
create or replace function fbe_privado.comunidad_post_148() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.adjunto := old.adjunto; new.evento_id := old.evento_id; new.cocinada_id := old.cocinada_id;
    return new;
  end if;
  if num_nonnulls(new.adjunto, new.evento_id, new.cocinada_id) > 0 and coalesce(current_setting('fbe.comunidad_148', true), '') <> 'si' then
    raise exception 'Esto se comparte desde la app' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists comunidad_post_148 on public.comunidad_posts;
create trigger comunidad_post_148 before insert or update on public.comunidad_posts
  for each row execute function fbe_privado.comunidad_post_148();

-- La publicación de quien llama (un atleta: «post»; el coach: «aviso», que necesita texto), con lo pegado. La usan las de abajo
create or replace function fbe_privado.comunidad_publicar_148(p_texto text, p_adjunto jsonb, p_foto text, p_evento uuid, p_receta uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_coach boolean := public.es_coach();
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  v_atleta uuid;
  v_id uuid;
begin
  if v_uid is null or (not v_coach and not public.comunidad_soy_miembro()) then raise exception 'Para compartir tienes que estar en la comunidad' using errcode = '42501'; end if;
  if v_texto is not null and char_length(v_texto) > 2000 then raise exception 'Hasta 2.000 letras' using errcode = '22023'; end if;
  if v_coach and v_texto is null then raise exception 'Escribe unas palabras para el equipo' using errcode = '22023'; end if;
  if not v_coach then v_atleta := public.mi_atleta_id(); end if;
  if p_foto is not null and p_foto !~ ('^' || case when v_coach then 'coach' else coalesce(v_atleta::text, '-') end || '/[A-Za-z0-9]{8,40}\.jpg$') then
    raise exception 'Esa foto no vale' using errcode = '22023';
  end if;
  perform set_config('fbe.comunidad_148', 'si', true);
  insert into public.comunidad_posts (tipo, autor_id, atleta_id, texto, adjunto, foto_ruta, evento_id, cocinada_id, retenida)
  values (case when v_coach then 'aviso' else 'post' end, v_uid, v_atleta, v_texto, p_adjunto, p_foto, p_evento, p_receta,
          not v_coach and v_texto is not null and fbe_privado.comunidad_moderar_entrada(v_uid, true, v_texto))
  returning id into v_id;
  perform set_config('fbe.comunidad_148', '', true);
  return v_id;
end $$;

-- Compartir una guía publicada de Aprende, con unas palabras si quieres
create or replace function public.comunidad_compartir_guia(p_guia uuid, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g public.guias;
begin
  select * into g from public.guias k where k.id = p_guia and k.publicada;
  if not found then raise exception 'Esa guía no está en Aprende' using errcode = '22023'; end if;
  return fbe_privado.comunidad_publicar_148(p_texto,
    jsonb_strip_nulls(jsonb_build_object('tipo', 'guia', 'guia_id', g.id, 'clave', g.clave, 'titulo', left(g.titulo, 200), 'subtitulo', nullif(left(coalesce(g.subtitulo, ''), 300), ''))),
    null, null, null);
end $$;

-- Compartir uno de los seis protocolos que se comparten
create or replace function public.comunidad_compartir_protocolo(p_protocolo text, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_nombre text := fbe_privado.comunidad_protocolo_nombre(p_protocolo);
begin
  if v_nombre is null then raise exception 'Ese protocolo no se comparte en el equipo' using errcode = '22023'; end if;
  return fbe_privado.comunidad_publicar_148(p_texto, jsonb_build_object('tipo', 'protocolo', 'id', p_protocolo, 'titulo', v_nombre), null, null, null);
end $$;

-- ---------------------------------------------------------------------
-- 2. La guía y la receta de la semana (n.º 15 y 36)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_semana_elegida (
  lunes      date not null,
  tipo       text not null check (tipo in ('guia', 'receta')),
  guia_id    uuid references public.guias(id) on delete cascade,
  receta_id  uuid references public.recetas(id) on delete cascade,
  post_id    uuid references public.comunidad_posts(id) on delete set null,
  texto      text check (texto is null or (char_length(texto) between 3 and 300 and public.texto_visible(texto))),
  puesta_en  timestamptz not null default now(),
  primary key (lunes, tipo),
  check ((tipo = 'guia') = (guia_id is not null) and (tipo = 'receta') = (receta_id is not null))
);
alter table public.comunidad_semana_elegida enable row level security;   -- solo con sus funciones

-- La guía de la semana: el coach la elige y dice por qué; sale como aviso con la tarjeta de la guía (para comentarla ahí)
create or replace function public.comunidad_guia_semana_poner(p_guia uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
  v_post uuid;
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  if v_texto is null or char_length(v_texto) not between 3 and 300 then raise exception 'Cuenta por qué esta guía, entre 3 y 300 letras' using errcode = '22023'; end if;
  v_post := public.comunidad_compartir_guia(p_guia, v_texto);
  insert into public.comunidad_semana_elegida (lunes, tipo, guia_id, post_id, texto)
  values (fbe_privado.comunidad_lunes(), 'guia', p_guia, v_post, v_texto)
  on conflict (lunes, tipo) do update set guia_id = excluded.guia_id, post_id = excluded.post_id, texto = excluded.texto, puesta_en = now();
  return v_post;
end $$;

-- La receta de la semana: el coach la elige (del recetario del equipo), con unas palabras si quiere
create or replace function public.comunidad_receta_semana_poner(p_receta uuid, p_texto text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_texto text := nullif(btrim(coalesce(p_texto, '')), '');
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  if not exists (select 1 from public.recetas r where r.id = p_receta and r.para_todos) then raise exception 'Esa receta no está en el recetario del equipo' using errcode = '22023'; end if;
  if v_texto is not null and char_length(v_texto) not between 3 and 300 then raise exception 'Unas palabras, entre 3 y 300 letras' using errcode = '22023'; end if;
  insert into public.comunidad_semana_elegida (lunes, tipo, receta_id, texto)
  values (fbe_privado.comunidad_lunes(), 'receta', p_receta, v_texto)
  on conflict (lunes, tipo) do update set receta_id = excluded.receta_id, texto = excluded.texto, puesta_en = now();
end $$;

-- Quitar la de esta semana (la publicación de la guía se queda en el muro: la borra el coach si quiere)
create or replace function public.comunidad_semana_quitar(p_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach' using errcode = '42501'; end if;
  delete from public.comunidad_semana_elegida where lunes = fbe_privado.comunidad_lunes() and tipo = p_tipo;
end $$;

-- Lo de esta semana: { lunes, guia: { guia_id, clave, titulo, subtitulo, texto, post_id, comentarios } | null,
--   receta: { receta_id, nombre, kcal, proteina_g, carbos_g, grasa_g, minutos, raciones, texto, hechas, yo } | null }
create or replace function public.comunidad_semana() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or not (public.es_coach() or public.comunidad_soy_miembro()) then null else jsonb_build_object(
    'lunes', fbe_privado.comunidad_lunes(),
    'guia', (select jsonb_strip_nulls(jsonb_build_object('guia_id', g.id, 'clave', g.clave, 'titulo', g.titulo, 'subtitulo', g.subtitulo, 'texto', s.texto,
                      'post_id', case when s.post_id is not null and public.comunidad_post_visible(s.post_id) then s.post_id end,
                      'comentarios', (select count(*) from public.comunidad_comentarios c where c.post_id = s.post_id and not c.oculto and not c.retenido)))
             from public.comunidad_semana_elegida s join public.guias g on g.id = s.guia_id and g.publicada
             where s.lunes = fbe_privado.comunidad_lunes() and s.tipo = 'guia'),
    'receta', (select jsonb_strip_nulls(jsonb_build_object('receta_id', r.id, 'nombre', r.nombre, 'kcal', r.kcal, 'proteina_g', r.proteina_g, 'carbos_g', r.carbos_g,
                        'grasa_g', r.grasa_g, 'minutos', r.minutos, 'raciones', r.raciones, 'texto', s.texto,
                        'hechas', (select count(distinct x.autor_id) from public.comunidad_posts x where x.cocinada_id = r.id and x.creado_en >= s.lunes::timestamp at time zone 'Europe/Madrid'
                                     and public.comunidad_post_visible(x.id)),
                        'yo', exists (select 1 from public.comunidad_posts x where x.cocinada_id = r.id and x.autor_id = auth.uid() and x.creado_en >= s.lunes::timestamp at time zone 'Europe/Madrid')))
               from public.comunidad_semana_elegida s join public.recetas r on r.id = s.receta_id and r.para_todos
               where s.lunes = fbe_privado.comunidad_lunes() and s.tipo = 'receta')
  ) end
$$;

-- «La he hecho»: la foto de la receta de esta semana (una por persona y semana). La app sube la foto después, a esa ruta
create or replace function public.comunidad_foto_receta_semana(p_ruta text, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_receta uuid;
begin
  if public.es_coach() then raise exception 'La foto de la receta la suben los atletas' using errcode = '22023'; end if;
  select s.receta_id into v_receta from public.comunidad_semana_elegida s where s.lunes = fbe_privado.comunidad_lunes() and s.tipo = 'receta';
  if v_receta is null then raise exception 'Esta semana no hay receta del equipo' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_posts x where x.cocinada_id = v_receta and x.autor_id = auth.uid()
             and x.creado_en >= fbe_privado.comunidad_lunes()::timestamp at time zone 'Europe/Madrid') then
    raise exception 'Ya has subido tu foto de esta receta' using errcode = '22023';
  end if;
  if p_ruta is null then raise exception 'Elige una foto' using errcode = '22023'; end if;
  return fbe_privado.comunidad_publicar_148(p_texto, null, p_ruta, null, v_receta);
end $$;

-- ---------------------------------------------------------------------
-- 3. Las fotos de la quedada (n.º 34)
-- ---------------------------------------------------------------------
-- ¿Puede subir fotos de este evento? Desde que empieza hasta tres días después, quien iba o estuvo, quien la organiza y el coach
create or replace function fbe_privado.comunidad_fotos_quedada_abiertas(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.comunidad_eventos e
    where e.id = p_evento and e.cancelado_en is null and now() >= e.empieza_en and now() <= e.empieza_en + interval '3 days'
      and (public.es_coach() or e.creado_por = auth.uid()
           or exists (select 1 from public.comunidad_evento_asistentes a where a.evento_id = e.id and a.perfil_id = auth.uid() and a.va)
           or exists (select 1 from public.comunidad_evento_presentes p where p.evento_id = e.id and p.perfil_id = auth.uid())))
$$;

create or replace function public.comunidad_foto_quedada(p_evento uuid, p_ruta text, p_texto text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not fbe_privado.comunidad_fotos_quedada_abiertas(p_evento) then
    raise exception 'Las fotos de una quedada las suben quienes iban, desde que empieza hasta tres días después' using errcode = '22023';
  end if;
  if (select count(*) from public.comunidad_posts x where x.evento_id = p_evento and x.autor_id = auth.uid()) >= 3 then
    raise exception 'Como mucho tres fotos tuyas por quedada' using errcode = '22023';
  end if;
  if p_ruta is null then raise exception 'Elige una foto' using errcode = '22023'; end if;
  return fbe_privado.comunidad_publicar_148(p_texto, null, p_ruta, p_evento, null);
end $$;

-- Las fotos de las quedadas (de los dos últimos meses) y de la receta de esta semana que quien llama puede ver:
-- [{ clase: 'quedada' | 'receta', ref (el evento o la receta), post_id, foto_ruta, nombre, yo, en }]
create or replace function public.comunidad_fotos_148()
returns table (clase text, ref uuid, post_id uuid, foto_ruta text, nombre text, yo boolean, en timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.clase, f.ref, f.id, f.foto_ruta, coalesce(d.nombre, fbe_privado.comunidad_nombre(f.autor_id)), f.autor_id = auth.uid(), f.creado_en
  from (select 'quedada'::text as clase, x.evento_id as ref, x.id, x.foto_ruta, x.autor_id, x.creado_en
        from public.comunidad_posts x where x.evento_id is not null and x.creado_en > now() - interval '60 days'
        union all
        select 'receta', x.cocinada_id, x.id, x.foto_ruta, x.autor_id, x.creado_en
        from public.comunidad_posts x join public.comunidad_semana_elegida s on s.tipo = 'receta' and s.lunes = fbe_privado.comunidad_lunes() and s.receta_id = x.cocinada_id
        where x.creado_en >= s.lunes::timestamp at time zone 'Europe/Madrid') f
  left join fbe_privado.comunidad_dentro d on d.perfil_id = f.autor_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro()) and public.comunidad_post_visible(f.id)
  order by f.creado_en desc
  limit 300
$$;

-- ---------------------------------------------------------------------
-- 4. «Descargar mis datos» y la sonda (al salir de la comunidad borrando lo suyo, estas fotos se van con sus publicaciones)
-- ---------------------------------------------------------------------
create or replace function public.comunidad_mis_datos_148() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'guias_y_protocolos_compartidos', coalesce((select jsonb_agg(jsonb_build_object('cuando', x.creado_en, 'que', x.adjunto ->> 'tipo', 'titulo', x.adjunto ->> 'titulo', 'texto', x.texto) order by x.creado_en)
                                                from public.comunidad_posts x where x.autor_id = auth.uid() and x.adjunto is not null), '[]'::jsonb),
    'fotos_de_quedadas', coalesce((select jsonb_agg(jsonb_build_object('cuando', x.creado_en, 'evento', e.titulo, 'foto', x.foto_ruta, 'texto', x.texto) order by x.creado_en)
                                   from public.comunidad_posts x left join public.comunidad_eventos e on e.id = x.evento_id where x.autor_id = auth.uid() and x.evento_id is not null), '[]'::jsonb),
    'recetas_de_la_semana_hechas', coalesce((select jsonb_agg(jsonb_build_object('cuando', x.creado_en, 'receta', r.nombre, 'foto', x.foto_ruta, 'texto', x.texto) order by x.creado_en)
                                             from public.comunidad_posts x left join public.recetas r on r.id = x.cocinada_id where x.autor_id = auth.uid() and x.cocinada_id is not null), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 148
create or replace function public.comunidad_148() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 5. Permisos (como en la 147)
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


insert into public.fbe_migraciones (numero) values (148)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
