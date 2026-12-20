-- =====================================================================
-- FBE Equipo, migración 152: la comunidad, tanda B2 (décima parte): una semana de invitado y los ayudantes
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 32 y 40 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 15:28,
-- «visto bueno a tu criterio en ambas cosas»):
--   * Una semana de invitado: un atleta de la comunidad pide invitar a un amigo; el coach lo aprueba (o no). Aprobada, sale un
--     enlace que vale siete días: quien lo abre, sin cuenta, ve los textos del muro (avisos del coach y publicaciones del
--     equipo) sin nombres ni fotos de nadie, y cuántos sois. Ni publica ni comenta. No salen las preguntas al coach, lo que va
--     para un grupo, los entrenos, ni nada de quien ha elegido «Que los invitados no vean lo que publico». Una invitación en
--     marcha por persona y tres al mes como mucho. Se borran a los 30 días de terminar.
--   * Ayudantes: el coach nombra hasta dos atletas de la comunidad que pueden ocultar publicaciones y comentarios de otros
--     atletas (no borrarlos; lo del coach, nunca) y fijar un comentario útil en una publicación de un atleta. Lo que oculta
--     un ayudante solo lo vuelve a mostrar un ayudante o el coach; lo que oculta el coach, solo el coach. El coach ve lo que
--     hace cada uno (90 días) y le llega un aviso cuando un ayudante oculta algo. El equipo ve quiénes son los ayudantes.
--   Al salir de la comunidad se borran sus invitaciones y deja de ser ayudante; borrando lo suyo, también lo que hizo como
--   ayudante. «Descargar mis datos» lo lleva (comunidad_mis_datos_152).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 151 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 152 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 152 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 152;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 151) then  -- (2) la anterior
    raise exception 'Falta la migración 151 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Una semana de invitado
-- ---------------------------------------------------------------------
alter table public.comunidad_miembros add column if not exists sin_invitados boolean not null default false;

create table if not exists public.comunidad_invitados (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  para         text not null check (char_length(btrim(para)) between 2 and 40),
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada', 'retirada')),
  token        text unique check (token is null or token ~ '^[0-9a-f]{64}$'),
  pedida_en    timestamptz not null default now(),
  decidida_en  timestamptz,
  caduca_en    timestamptz,
  vistas       integer not null default 0,
  vista_en     timestamptz,
  check ((estado = 'aprobada') = (token is not null and caduca_en is not null))
);
create index if not exists comunidad_invitados_perfil on public.comunidad_invitados (perfil_id);
alter table public.comunidad_invitados enable row level security;   -- solo con sus funciones

-- ¿En vigor? (aprobada y sin caducar)
create or replace function fbe_privado.comunidad_invitado_vigente(p_estado text, p_caduca timestamptz) returns boolean
language sql stable set search_path = '' as $$ select p_estado = 'aprobada' and p_caduca > now() $$;

-- El texto para el invitado: las menciones, sin nombre
create or replace function fbe_privado.comunidad_texto_invitado(p_texto text, p_menciones uuid[]) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := p_texto; m uuid; n text;
begin
  if v is null then return null; end if;
  foreach m in array coalesce(p_menciones, '{}') loop
    n := fbe_privado.comunidad_nombre(m);
    if n is not null and n <> '' then v := replace(v, '@' || n, '@alguien'); end if;
  end loop;
  return v;
end $$;

-- Pedirla (un atleta de la comunidad): para quién (solo su nombre, para el coach)
create or replace function public.comunidad_invitado_pedir(p_para text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_para text := btrim(coalesce(p_para, '')); v_id uuid; c record;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if char_length(v_para) not between 2 and 40 or not public.texto_visible(v_para) then raise exception 'Su nombre, entre 2 y 40 letras' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_invitados i where i.perfil_id = v_uid
             and (i.estado = 'pendiente' or fbe_privado.comunidad_invitado_vigente(i.estado, i.caduca_en))) then
    raise exception 'Ya tienes una invitación en marcha' using errcode = '22023';
  end if;
  if (select count(*) from public.comunidad_invitados i where i.perfil_id = v_uid and i.pedida_en > now() - interval '30 days') >= 3 then
    raise exception 'Como mucho tres invitaciones al mes' using errcode = '22023';
  end if;
  -- (de paso, las que terminaron hace más de 30 días se borran)
  delete from public.comunidad_invitados i where i.estado <> 'pendiente' and coalesce(i.caduca_en, i.decidida_en) < now() - interval '30 days';
  insert into public.comunidad_invitados (perfil_id, para) values (v_uid, v_para) returning id into v_id;
  for c in select p.id from public.perfiles p where p.rol = 'coach' loop
    perform fbe_privado.notificar_seguro(c.id, 'comunidad', left(fbe_privado.comunidad_nombre(v_uid) || ' quiere invitar a alguien una semana 👋', 80),
      'Verá el muro sin nombres ni fotos. Lo apruebas (o no) en tu Panel de Equipo.', '#equipo', 'invitado:' || v_id);
  end loop;
  return v_id;
end $$;

-- Decidir (el coach): aprobada, sale el enlace (siete días)
create or replace function public.comunidad_invitado_decidir(p_id uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.comunidad_invitados;
begin
  if not public.es_coach() then raise exception 'Esto lo decide el coach' using errcode = '42501'; end if;
  select * into i from public.comunidad_invitados k where k.id = p_id and k.estado = 'pendiente';
  if not found then raise exception 'Esa invitación ya no está pendiente' using errcode = '22023'; end if;
  if coalesce(p_si, false) then
    update public.comunidad_invitados set estado = 'aprobada', decidida_en = now(), caduca_en = now() + interval '7 days',
      token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
    where id = p_id;
    perform fbe_privado.notificar_seguro(i.perfil_id, 'comunidad', 'Tu invitación está aprobada 👋',
      left('Ya puedes mandarle el enlace a ' || i.para || ': vale una semana.', 200), '#equipo', 'invitado_ok:' || p_id);
  else
    update public.comunidad_invitados set estado = 'rechazada', decidida_en = now() where id = p_id;
    perform fbe_privado.notificar_seguro(i.perfil_id, 'comunidad', 'Esta vez, tu invitación no sale adelante',
      'Tu coach no la ha aprobado. Si quieres, pregúntale.', '#equipo', 'invitado_no:' || p_id);
  end if;
end $$;

-- Quitarla (quien la pidió o el coach): el enlace deja de valer al momento (queda apuntada, para contar las del mes)
create or replace function public.comunidad_invitado_quitar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.comunidad_invitados i set estado = 'retirada', token = null, decidida_en = coalesce(i.decidida_en, now()), caduca_en = least(coalesce(i.caduca_en, now()), now())
  where i.id = p_id and (i.perfil_id = auth.uid() or public.es_coach()) and i.estado in ('pendiente', 'aprobada');
  if not found then raise exception 'Esa invitación no es tuya' using errcode = '42501'; end if;
end $$;

-- Las mías (un atleta: de los últimos 30 días, con el enlace si está en vigor) o, el coach, las pendientes y las en vigor
create or replace function public.comunidad_invitados() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when public.es_coach() then coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'para', i.para, 'estado', i.estado, 'de', fbe_privado.comunidad_nombre(i.perfil_id),
        'pedida_en', i.pedida_en, 'caduca_en', i.caduca_en, 'vistas', i.vistas, 'vigente', fbe_privado.comunidad_invitado_vigente(i.estado, i.caduca_en))
        order by i.estado <> 'pendiente', i.pedida_en desc)
      from public.comunidad_invitados i
      where i.estado = 'pendiente' or fbe_privado.comunidad_invitado_vigente(i.estado, i.caduca_en)), '[]'::jsonb)
    when public.comunidad_soy_miembro() then coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'para', i.para, 'estado', i.estado, 'pedida_en', i.pedida_en,
        'caduca_en', i.caduca_en, 'vistas', i.vistas, 'vigente', fbe_privado.comunidad_invitado_vigente(i.estado, i.caduca_en),
        'token', case when fbe_privado.comunidad_invitado_vigente(i.estado, i.caduca_en) then i.token end) order by i.pedida_en desc)
      from public.comunidad_invitados i where i.perfil_id = auth.uid() and i.pedida_en > now() - interval '30 days'), '[]'::jsonb)
    else null end
$$;

-- «Que los invitados no vean lo que publico»
create or replace function public.comunidad_sin_invitados_poner(p_si boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  update public.comunidad_miembros set sin_invitados = coalesce(p_si, false) where perfil_id = auth.uid() and salido_en is null;
  return coalesce(p_si, false);
end $$;
create or replace function public.comunidad_sin_invitados() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.sin_invitados from public.comunidad_miembros m where m.perfil_id = auth.uid() and m.salido_en is null limit 1), false)
$$;

-- Lo que ve el invitado (sin sesión, con el enlace): { caducada } o { caducada: false, caduca_en, coach, miembros, posts: [{ id,
-- tipo, del_coach, texto, foto, adjunto, reacciones, comentarios, creado_en }] }. Sin el enlace bueno, nada.
create or replace function public.comunidad_invitado_ver(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare i public.comunidad_invitados;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into i from public.comunidad_invitados k where k.token = p_token and k.estado = 'aprobada';
  if not found then return null; end if;
  if i.caduca_en <= now() or not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = i.perfil_id)
     or not exists (select 1 from public.comunidad_ajustes a where a.activa) then
    return jsonb_build_object('caducada', true);
  end if;
  update public.comunidad_invitados set vistas = vistas + 1, vista_en = now() where id = i.id;
  return jsonb_build_object(
    'caducada', false,
    'caduca_en', i.caduca_en,
    'coach', (select split_part(coalesce(p.nombre, ''), ' ', 1) from public.perfiles p where p.rol = 'coach' order by p.creado_en limit 1),
    'miembros', (select count(*) from fbe_privado.comunidad_dentro),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'tipo', t.tipo, 'del_coach', t.del_coach, 'texto', t.texto, 'foto', t.foto,
        'adjunto', t.adjunto, 'reacciones', t.reacciones, 'comentarios', t.comentarios, 'creado_en', t.creado_en) order by t.creado_en desc)
      from (select x.id, x.tipo, x.atleta_id is null as del_coach, fbe_privado.comunidad_texto_invitado(x.texto, x.menciones) as texto,
                   (x.foto_ruta is not null or coalesce(cardinality(x.fotos), 0) > 0) as foto, x.adjunto ->> 'titulo' as adjunto,
                   (select count(*) from public.comunidad_reacciones r where r.post_id = x.id) as reacciones,
                   (select count(*) from public.comunidad_comentarios c where c.post_id = x.id and not c.oculto and not c.retenido) as comentarios,
                   coalesce(x.publicar_en, x.creado_en) as creado_en
            from public.comunidad_posts x
            where x.tipo in ('aviso', 'post') and coalesce(x.tema, '') <> 'pregunta' and x.texto is not null
              and not x.oculta and not x.retenida and (x.publicar_en is null or x.publicar_en <= now()) and x.para_grupo is null
              and coalesce(x.publicar_en, x.creado_en) > now() - interval '60 days'
              and (case when x.atleta_id is null then exists (select 1 from public.perfiles p where p.id = x.autor_id and p.rol = 'coach')
                        else exists (select 1 from fbe_privado.comunidad_dentro d join public.comunidad_miembros m on m.perfil_id = d.perfil_id and m.salido_en is null
                                     where d.perfil_id = x.autor_id and not m.sin_invitados) end)
            order by coalesce(x.publicar_en, x.creado_en) desc limit 30) t), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------
-- 2. Los ayudantes
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_ayudantes (
  perfil_id  uuid primary key references public.perfiles(id) on delete cascade,
  desde      timestamptz not null default now()
);
alter table public.comunidad_ayudantes enable row level security;

-- Lo que ha ocultado un ayudante (solo eso lo puede volver a mostrar un ayudante)
create table if not exists public.comunidad_ayudante_ocultos (
  id             uuid primary key default gen_random_uuid(),
  post_id        uuid references public.comunidad_posts(id) on delete cascade,
  comentario_id  uuid references public.comunidad_comentarios(id) on delete cascade,
  por            uuid not null references public.perfiles(id) on delete cascade,
  en             timestamptz not null default now(),
  check ((post_id is null) <> (comentario_id is null))
);
create unique index if not exists comunidad_ayudante_ocultos_post on public.comunidad_ayudante_ocultos (post_id) where post_id is not null;
create unique index if not exists comunidad_ayudante_ocultos_com on public.comunidad_ayudante_ocultos (comentario_id) where comentario_id is not null;
alter table public.comunidad_ayudante_ocultos enable row level security;

-- Lo que hace cada ayudante (lo ve el coach; 90 días)
create table if not exists public.comunidad_ayudante_acciones (
  id             uuid primary key default gen_random_uuid(),
  perfil_id      uuid not null references public.perfiles(id) on delete cascade,
  accion         text not null check (accion in ('ocultar', 'mostrar', 'ocultar_comentario', 'mostrar_comentario', 'fijar_comentario', 'quitar_fijado')),
  post_id        uuid references public.comunidad_posts(id) on delete cascade,
  comentario_id  uuid references public.comunidad_comentarios(id) on delete set null,
  autor_id       uuid references public.perfiles(id) on delete set null,
  en             timestamptz not null default now()
);
create index if not exists comunidad_ayudante_acciones_en on public.comunidad_ayudante_acciones (en);
alter table public.comunidad_ayudante_acciones enable row level security;

create or replace function fbe_privado.comunidad_soy_ayudante() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not public.es_coach() and exists (
    select 1 from public.comunidad_ayudantes a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id where a.perfil_id = auth.uid())
$$;
create or replace function fbe_privado.comunidad_ayudante_apuntar(p_accion text, p_post uuid, p_comentario uuid, p_autor uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.comunidad_ayudante_acciones where en < now() - interval '90 days';
  insert into public.comunidad_ayudante_acciones (perfil_id, accion, post_id, comentario_id, autor_id) values (auth.uid(), p_accion, p_post, p_comentario, p_autor);
end $$;

-- Nombrar o quitar (el coach): hasta dos, de los que están en la comunidad
create or replace function public.comunidad_ayudante_poner(p_perfil uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  if not public.es_coach() then raise exception 'Los ayudantes los nombra el coach' using errcode = '42501'; end if;
  if not coalesce(p_si, false) then
    delete from public.comunidad_ayudantes where perfil_id = p_perfil;
    return;
  end if;
  if not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p_perfil) then raise exception 'Esa persona no está en la comunidad' using errcode = '22023'; end if;
  if exists (select 1 from public.comunidad_ayudantes a where a.perfil_id = p_perfil) then return; end if;
  if (select count(*) from public.comunidad_ayudantes a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id) >= 2 then
    raise exception 'Como mucho dos ayudantes: quita uno antes' using errcode = '22023';
  end if;
  delete from public.comunidad_ayudantes a where not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = a.perfil_id);
  insert into public.comunidad_ayudantes (perfil_id) values (p_perfil);
  perform fbe_privado.notificar_seguro(p_perfil, 'comunidad', 'Eres ayudante del equipo 🛡️',
    'Tu coach te pide que eches una mano: puedes ocultar lo que no deba estar en el muro y fijar comentarios útiles.', '#equipo', 'ayudante:' || p_perfil || ':' || extract(epoch from now())::bigint);
end $$;

-- Quiénes son (lo ve el equipo)
create or replace function public.comunidad_ayudantes() returns table (perfil_id uuid, nombre text, yo boolean)
language sql stable security definer set search_path = '' as $$
  select a.perfil_id, fbe_privado.comunidad_nombre(a.perfil_id), a.perfil_id = auth.uid()
  from public.comunidad_ayudantes a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
  order by a.desde
$$;

-- Ocultar (o volver a mostrar) la publicación de otro atleta
create or replace function public.comunidad_ayudante_ocultar(p_post uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare x public.comunidad_posts; c record;
begin
  if not fbe_privado.comunidad_soy_ayudante() then raise exception 'Esto es de los ayudantes del equipo' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts k where k.id = p_post;
  if not found then raise exception 'Esa publicación ya no está' using errcode = '22023'; end if;
  if coalesce(p_si, true) then
    if not public.comunidad_post_visible(x.id) or x.oculta then raise exception 'Esa publicación ya no está' using errcode = '22023'; end if;
    if x.atleta_id is null or x.autor_id = auth.uid() then raise exception 'Solo publicaciones de otros atletas' using errcode = '22023'; end if;
    update public.comunidad_posts set oculta = true where id = p_post;
    insert into public.comunidad_ayudante_ocultos (post_id, por) values (p_post, auth.uid()) on conflict do nothing;
    perform fbe_privado.comunidad_ayudante_apuntar('ocultar', p_post, null, x.autor_id);
    for c in select p.id from public.perfiles p where p.rol = 'coach' loop
      perform fbe_privado.notificar_seguro(c.id, 'comunidad', left(fbe_privado.comunidad_nombre(auth.uid()) || ' ha ocultado una publicación 🛡️', 80),
        left('De ' || fbe_privado.comunidad_nombre(x.autor_id) || '. La ves en tu Panel de Equipo y puedes volver a mostrarla.', 200), '#equipo/' || p_post, 'ayudante_oculta:' || p_post);
    end loop;
  else
    if not x.oculta or not exists (select 1 from public.comunidad_ayudante_ocultos o where o.post_id = p_post) then
      raise exception 'Esa la ha ocultado el coach: solo él la vuelve a mostrar' using errcode = '22023';
    end if;
    update public.comunidad_posts set oculta = false where id = p_post;
    delete from public.comunidad_ayudante_ocultos where post_id = p_post;
    perform fbe_privado.comunidad_ayudante_apuntar('mostrar', p_post, null, x.autor_id);
  end if;
end $$;

-- Ocultar (o volver a mostrar) el comentario de otro atleta
create or replace function public.comunidad_ayudante_ocultar_comentario(p_comentario uuid, p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare k public.comunidad_comentarios; c record;
begin
  if not fbe_privado.comunidad_soy_ayudante() then raise exception 'Esto es de los ayudantes del equipo' using errcode = '42501'; end if;
  select * into k from public.comunidad_comentarios x where x.id = p_comentario;
  if not found then raise exception 'Ese comentario ya no está' using errcode = '22023'; end if;
  if coalesce(p_si, true) then
    if k.oculto or not public.comunidad_comentario_visible(k.id) then raise exception 'Ese comentario ya no está' using errcode = '22023'; end if;
    if k.atleta_id is null or k.autor_id = auth.uid() then raise exception 'Solo comentarios de otros atletas' using errcode = '22023'; end if;
    update public.comunidad_comentarios set oculto = true where id = p_comentario;
    insert into public.comunidad_ayudante_ocultos (comentario_id, por) values (p_comentario, auth.uid()) on conflict do nothing;
    perform fbe_privado.comunidad_ayudante_apuntar('ocultar_comentario', k.post_id, p_comentario, k.autor_id);
    for c in select p.id from public.perfiles p where p.rol = 'coach' loop
      perform fbe_privado.notificar_seguro(c.id, 'comunidad', left(fbe_privado.comunidad_nombre(auth.uid()) || ' ha ocultado un comentario 🛡️', 80),
        left('De ' || fbe_privado.comunidad_nombre(k.autor_id) || '. Lo ves en tu Panel de Equipo y puedes volver a mostrarlo.', 200), '#equipo/' || k.post_id, 'ayudante_oculto:' || p_comentario);
    end loop;
  else
    if not k.oculto or not exists (select 1 from public.comunidad_ayudante_ocultos o where o.comentario_id = p_comentario) then
      raise exception 'Ese lo ha ocultado el coach: solo él lo vuelve a mostrar' using errcode = '22023';
    end if;
    update public.comunidad_comentarios set oculto = false where id = p_comentario;
    delete from public.comunidad_ayudante_ocultos where comentario_id = p_comentario;
    perform fbe_privado.comunidad_ayudante_apuntar('mostrar_comentario', k.post_id, p_comentario, k.autor_id);
  end if;
end $$;

-- Fijar (o quitar) un comentario útil arriba del hilo de una publicación de un atleta
create or replace function public.comunidad_ayudante_fijar_comentario(p_post uuid, p_comentario uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare x public.comunidad_posts;
begin
  if not fbe_privado.comunidad_soy_ayudante() then raise exception 'Esto es de los ayudantes del equipo' using errcode = '42501'; end if;
  select * into x from public.comunidad_posts p where p.id = p_post and public.comunidad_post_visible(p.id);
  if not found then raise exception 'Esa publicación ya no está' using errcode = '22023'; end if;
  if x.atleta_id is null then raise exception 'En lo del coach, lo fija el coach' using errcode = '22023'; end if;
  if p_comentario is not null and not exists (select 1 from public.comunidad_comentarios c
                                              where c.id = p_comentario and c.post_id = p_post and not c.oculto and not c.retenido
                                                and public.comunidad_comentario_visible(c.id)) then
    raise exception 'Ese comentario ya no está' using errcode = '22023';
  end if;
  update public.comunidad_posts set comentario_fijado = p_comentario where id = p_post;
  perform fbe_privado.comunidad_ayudante_apuntar(case when p_comentario is null then 'quitar_fijado' else 'fijar_comentario' end, p_post, p_comentario, x.autor_id);
  return p_comentario;
end $$;

-- El panel: un ayudante, lo que ha ocultado él (para volver a mostrarlo); el coach, lo que han hecho los ayudantes (90 días)
create or replace function public.comunidad_ayudante_panel() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when public.es_coach() then jsonb_build_object('coach', true,
      'acciones', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'quien', fbe_privado.comunidad_nombre(a.perfil_id), 'accion', a.accion, 'post_id', a.post_id,
          'autor', case when a.autor_id is null then null else fbe_privado.comunidad_nombre(a.autor_id) end,
          'texto', left(coalesce((select k.texto from public.comunidad_comentarios k where k.id = a.comentario_id), (select p.texto from public.comunidad_posts p where p.id = a.post_id), ''), 140),
          'en', a.en) order by a.en desc)
        from (select * from public.comunidad_ayudante_acciones z where z.en > now() - interval '90 days' order by z.en desc limit 30) a), '[]'::jsonb))
    when fbe_privado.comunidad_soy_ayudante() then jsonb_build_object('ayudante', true,
      'ocultos', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'tipo', case when o.post_id is null then 'comentario' else 'post' end,
          'post_id', coalesce(o.post_id, k.post_id), 'comentario_id', o.comentario_id,
          'autor', fbe_privado.comunidad_nombre(coalesce(p.autor_id, k.autor_id)), 'texto', left(coalesce(p.texto, k.texto, ''), 140), 'en', o.en) order by o.en desc)
        from public.comunidad_ayudante_ocultos o
        left join public.comunidad_posts p on p.id = o.post_id and p.oculta
        left join public.comunidad_comentarios k on k.id = o.comentario_id and k.oculto
        where o.por = auth.uid() and (p.id is not null or k.id is not null)), '[]'::jsonb))
    else jsonb_build_object('ayudante', false) end
$$;

-- ---------------------------------------------------------------------
-- 3. Salir de la comunidad, «Descargar mis datos» y la sonda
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
  -- (149) sus compromisos (con sus ánimos) y su «Sé de esto»
  delete from public.comunidad_compromisos where perfil_id = v_uid;
  update public.comunidad_miembros set se_de = null where perfil_id = v_uid;
  -- (150) deja de estar apuntado a la pareja del mes
  delete from public.comunidad_pareja_apuntados where perfil_id = v_uid;
  -- (151) los «a la vez» que abrió y en los que estaba
  delete from public.comunidad_juntos where creado_por = v_uid;
  delete from public.comunidad_juntos_miembros where perfil_id = v_uid;
  -- (152) sus invitaciones de una semana (el enlace deja de valer) y, si era ayudante, deja de serlo
  delete from public.comunidad_invitados where perfil_id = v_uid;
  delete from public.comunidad_ayudantes where perfil_id = v_uid;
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
    -- (147) las quedadas en las que confirmó que estuvo (y sus intentos de código)
    delete from public.comunidad_evento_presentes where perfil_id = v_uid;
    delete from public.comunidad_evento_intentos where perfil_id = v_uid;
    -- (149) los ánimos que dio a los compromisos de otros
    delete from public.comunidad_compromiso_animos where perfil_id = v_uid;
    -- (150) sus parejas del mes (a quien le tocó, se le queda sin nombre) y su cápsula del tiempo
    delete from public.comunidad_parejas_mes where perfil_id = v_uid;
    update public.comunidad_parejas_mes set pareja_id = null where pareja_id = v_uid;
    delete from public.comunidad_capsulas where perfil_id = v_uid;
    -- (151) los choques que dio y recibió
    delete from public.comunidad_juntos_choques where de = v_uid or para = v_uid;
    -- (152) lo que hizo como ayudante (lo que ocultó sigue oculto: solo el coach lo puede volver a mostrar)
    delete from public.comunidad_ayudante_acciones where perfil_id = v_uid;
    delete from public.comunidad_ayudante_ocultos where por = v_uid;
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;
-- Lo de la 152 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_152() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('para', i.para, 'estado', i.estado, 'pedida_en', i.pedida_en, 'caduca_en', i.caduca_en, 'vistas', i.vistas) order by i.pedida_en)
                             from public.comunidad_invitados i where i.perfil_id = auth.uid()), '[]'::jsonb),
    'que_los_invitados_no_vean_lo_que_publicas', public.comunidad_sin_invitados(),
    'ayudante', exists (select 1 from public.comunidad_ayudantes a where a.perfil_id = auth.uid()),
    'como_ayudante', coalesce((select jsonb_agg(jsonb_build_object('accion', a.accion, 'en', a.en) order by a.en)
                              from public.comunidad_ayudante_acciones a where a.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 152
create or replace function public.comunidad_152() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 151, y la página del invitado, sin sesión)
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


-- (152) la página del invitado se abre sin sesión: solo esta, que pide el enlace de una invitación aprobada y en vigor
grant execute on function public.comunidad_invitado_ver(text) to anon;

insert into public.fbe_migraciones (numero) values (152)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
