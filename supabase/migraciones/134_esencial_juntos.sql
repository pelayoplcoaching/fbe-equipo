-- =====================================================================
-- FBE Equipo, migración 134: la 1.0.5 de FBE Esencial (16/12/2026)
--
-- Por qué: Pelayo, 16/12 a las 13:47, aprobó la tanda de la 1.0.5 («por mi haria todo esto»), del 5 al 14.
--   1. (punto 14) Entrar con Apple: Apple pide retirar el permiso de la cuenta de Apple cuando se borra una cuenta que
--      entró con ella. Al entrar, la app manda el código de un solo uso; la función apple-compras lo canjea en Apple por
--      su permiso (refresh token) y lo guarda en apple_tokens, que solo lee el servidor. Al cerrar una solicitud de
--      borrado, la app del coach pide antes a la función que lo retire en Apple y lo borre.
--   2. (punto 5, «Decisiones de la 1.0.5», 14:18: 1a 2a 3a 4a) La pregunta del mes: quien va por su cuenta manda su
--      pregunta (la de «pregunta_directo», una al mes); Pelayo la publica para votar escribiéndola sin datos personales
--      (en_votacion, con su pregunta_publica); los demás de FBE Esencial la votan (esencial_votos, sin ver quién vota ni
--      quién preguntó); al empezar el mes ve las tres más votadas del anterior y contesta por escrito y, si quiere, con el
--      enlace a un vídeo suyo de YouTube (respuesta_video), que sale en «Respuestas».
--   3. (punto 12: 5a 6a 7b) El grupo de salida: los que empiezan el mismo lunes; si ese lunes empiezan menos de tres, van
--      con el grupo del lunes anterior. esencial_mi_grupo(): su lunes, su semana, cuántos son, cuántos han entrenado esta
--      semana (solo cifras) y, para el filtro «Mi grupo» de Equipo, quiénes del grupo están en la comunidad.
--   4. (punto 13: 8a 9b 10a 11a) La racha compartida: hasta cinco personas (de FBE Esencial o de FBE Equipo) unidas por un
--      código. Una semana suma si cada uno hace al menos la mitad de sus sesiones (una semana en pausa o sin sesiones no
--      la rompe). Cada uno ve de los demás solo su nombre de pila y si ha cumplido su semana. Un toque por semana a cada
--      uno, con aviso al móvil («Laura te anima»), salvo que lo silencie.
--   Para quien lleva seguimiento solo cambia la racha, si se une a una.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 133 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Después, volver a desplegar la función apple-compras (supabase/apple-compras-panel.ts).
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 134 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 134 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 134;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 133) then  -- (2) la anterior
    raise exception 'Falta la migración 133 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El permiso de Entrar con Apple (punto 14)
-- ---------------------------------------------------------------------
create table if not exists public.apple_tokens (
  usuario_id  uuid primary key references public.perfiles(id) on delete cascade,
  token       text not null check (char_length(token) between 10 and 4000),
  creado_en   timestamptz not null default now()
);
comment on table public.apple_tokens is '(134) El permiso de Apple (refresh token) de quien entró con Apple, para retirarlo si borra la cuenta. Solo el servidor.';
alter table public.apple_tokens enable row level security;
revoke all on public.apple_tokens from public, anon, authenticated;
grant all on public.apple_tokens to service_role;

-- Guardarlo (la función apple-compras, tras canjear el código y comprobar que es de esa cuenta de Apple)
create or replace function public.apple_guardar_token(p_usuario uuid, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_usuario is null or p_token is null or char_length(p_token) not between 10 and 4000 then return false; end if;
  if not exists (select 1 from public.perfiles where id = p_usuario) then return false; end if;
  insert into public.apple_tokens (usuario_id, token) values (p_usuario, p_token)
  on conflict (usuario_id) do update set token = excluded.token, creado_en = now();
  return true;
end $$;

-- (el coach, antes de cerrar una solicitud de borrado pendiente) el permiso que hay que retirar: { usuario, token } | null
create or replace function public.apple_token_de_solicitud(p_coach uuid, p_solicitud uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_usuario uuid;
  v_token text;
begin
  if p_coach is null or not exists (select 1 from public.perfiles where id = p_coach and rol = 'coach') then return null; end if;
  select coalesce(s.usuario_id, a.perfil_id) into v_usuario
  from public.solicitudes_borrado s left join public.atletas a on a.id = s.atleta_id
  where s.id = p_solicitud and s.estado = 'pendiente';
  if v_usuario is null then return null; end if;
  select t.token into v_token from public.apple_tokens t where t.usuario_id = v_usuario;
  if v_token is null then return null; end if;
  return jsonb_build_object('usuario', v_usuario, 'token', v_token);
end $$;

-- Borrarlo (ya retirado en Apple)
create or replace function public.apple_quitar_token(p_usuario uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.apple_tokens where usuario_id = p_usuario;
  return found;
end $$;


-- ---------------------------------------------------------------------
-- 2. La pregunta del mes (punto 5)
-- ---------------------------------------------------------------------
alter table public.esencial_notas add column if not exists en_votacion boolean not null default false;
alter table public.esencial_notas add column if not exists respuesta_video text;
alter table public.esencial_notas drop constraint if exists esencial_notas_mes;
alter table public.esencial_notas add constraint esencial_notas_mes check (
  (not en_votacion or (tipo = 'pregunta_directo' and pregunta_publica is not null))
  and (respuesta_video is null or (char_length(respuesta_video) <= 200
       and respuesta_video ~ '^https://((www|m)\.)?(youtube\.com|youtu\.be)/[A-Za-z0-9_?=&./-]+$'))
);

-- (quien pregunta no puede ponerla él mismo a votar ni ponerle vídeo: eso lo hace Pelayo)
drop policy if exists atleta_crea on public.esencial_notas;
create policy atleta_crea on public.esencial_notas for insert to authenticated
  with check (atleta_id = public.mi_atleta_id() and respuesta is null and pregunta_publica is null and respondida_en is null and not publica
    and not en_votacion and respuesta_video is null
    and exists (select 1 from public.atletas a where a.id = atleta_id and a.modalidad = 'por_su_cuenta' and a.estado <> 'baja'));

create table if not exists public.esencial_votos (
  pregunta_id  uuid not null references public.esencial_notas(id) on delete cascade,
  atleta_id    uuid not null references public.atletas(id) on delete cascade,
  creado_en    timestamptz not null default now(),
  primary key (pregunta_id, atleta_id)
);
comment on table public.esencial_votos is '(134) Los votos de la pregunta del mes. Se votan con esencial_votar(); el coach ve los votos, nadie más.';
alter table public.esencial_votos enable row level security;
revoke all on public.esencial_votos from public, anon, authenticated;
grant select on public.esencial_votos to authenticated;
grant all on public.esencial_votos to service_role;
drop policy if exists coach_ver on public.esencial_votos;
create policy coach_ver on public.esencial_votos for select to authenticated using (public.es_coach());

-- ¿Va por su cuenta (y no está de baja)?
create or replace function fbe_privado.es_esencial(p_atleta uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atletas a where a.id = p_atleta and a.modalidad = 'por_su_cuenta' and a.estado <> 'baja')
$$;

-- Las de este mes que Pelayo ha publicado para votar y aún no ha contestado: [{ id, pregunta, votos, mia, propia }]
-- (sin quién preguntó ni quién vota; «propia»: es la suya, y no la puede votar)
create or replace function public.esencial_preguntas_votacion() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_mes date := date_trunc('month', (now() at time zone 'Europe/Madrid'))::date;
begin
  if not public.es_coach() and not fbe_privado.es_esencial(v_id) then return null; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'pregunta', n.pregunta_publica,
             'votos', (select count(*) from public.esencial_votos v where v.pregunta_id = n.id),
             'mia', exists (select 1 from public.esencial_votos v where v.pregunta_id = n.id and v.atleta_id = v_id),
             'propia', n.atleta_id is not distinct from v_id) order by n.creada_en)
    from public.esencial_notas n
    where n.tipo = 'pregunta_directo' and n.en_votacion and n.respondida_en is null
      and (n.creada_en at time zone 'Europe/Madrid')::date >= v_mes
  ), '[]'::jsonb);
end $$;

-- Votarla (p_si) o quitar su voto → cuántos votos lleva
create or replace function public.esencial_votar(p_pregunta uuid, p_si boolean default true) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_mes date := date_trunc('month', (now() at time zone 'Europe/Madrid'))::date;
  n public.esencial_notas;
begin
  if not fbe_privado.es_esencial(v_id) then raise exception 'Solo quien va por su cuenta' using errcode = '42501'; end if;
  select * into n from public.esencial_notas where id = p_pregunta;
  if not found or n.tipo <> 'pregunta_directo' or not n.en_votacion or n.respondida_en is not null
     or (n.creada_en at time zone 'Europe/Madrid')::date < v_mes then
    raise exception 'Esa pregunta ya no se vota' using errcode = '22023';
  end if;
  if n.atleta_id = v_id then raise exception 'La tuya no se vota' using errcode = '22023'; end if;
  if coalesce(p_si, true) then
    insert into public.esencial_votos (pregunta_id, atleta_id) values (p_pregunta, v_id) on conflict do nothing;
  else
    delete from public.esencial_votos where pregunta_id = p_pregunta and atleta_id = v_id;
  end if;
  return (select count(*)::int from public.esencial_votos where pregunta_id = p_pregunta);
end $$;

-- Las contestadas y públicas, ahora también con el enlace a su vídeo (si lo hay)
create or replace function public.esencial_respuestas_publicas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
begin
  if not public.es_coach() and not exists (select 1 from public.atletas a where a.id = v_id and a.modalidad = 'por_su_cuenta') then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'pregunta', n.pregunta_publica, 'respuesta', n.respuesta, 'respondida_en', n.respondida_en,
                                        'video', n.respuesta_video)
                     order by n.respondida_en desc nulls last, n.creada_en desc)
    from public.esencial_notas n
    where n.tipo = 'pregunta_directo' and n.publica and n.respuesta is not null and n.pregunta_publica is not null
  ), '[]'::jsonb);
end $$;
comment on function public.esencial_respuestas_publicas() is 'FBE Esencial: las preguntas que el coach ha contestado y hecho públicas (su pregunta reescrita, su respuesta y, si lo hay, su vídeo; sin quién preguntó).';

-- ---------------------------------------------------------------------
-- 3. El grupo de salida (punto 12)
-- ---------------------------------------------------------------------
-- El lunes del grupo de quien empezó el lunes p_inicio: el suyo si ese lunes empiezan tres o más; si no, el del lunes
-- anterior en que empezó alguien (y así hacia atrás). Si no hay ninguno antes, el suyo.
create or replace function fbe_privado.esencial_grupo_de(p_inicio date) returns date
language plpgsql stable security definer set search_path = '' as $$
declare
  v date := p_inicio;
  v_antes date;
  n integer;
begin
  if v is null then return null; end if;
  for i in 1..60 loop
    select count(*) into n from public.atletas a where a.modalidad = 'por_su_cuenta' and a.estado <> 'baja' and a.esencial_inicio = v;
    if n >= 3 then return v; end if;
    select max(a.esencial_inicio) into v_antes from public.atletas a
    where a.modalidad = 'por_su_cuenta' and a.estado <> 'baja' and a.esencial_inicio < v;
    if v_antes is null then return v; end if;
    v := v_antes;
  end loop;
  return v;
end $$;

-- Su grupo: { lunes, semana, personas, entrenado (cuántos han entrenado esta semana; solo cifras), autores (quiénes del
-- grupo están en la comunidad, para el filtro «Mi grupo»: lo mismo que ya ve en Equipo) } | null
create or replace function public.esencial_mi_grupo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date;
  v_grupo date;
  v_personas integer;
  v_entrenado integer;
  v_autores jsonb;
begin
  if not fbe_privado.es_esencial(v_id) then return null; end if;
  -- (quien aún no ha empezado, sin grupo)
  select case when a.esencial_inicio <= v_hoy then fbe_privado.esencial_grupo_de(a.esencial_inicio) end into v_grupo
  from public.atletas a where a.id = v_id;
  if v_grupo is null or v_grupo > v_hoy then return null; end if;
  v_lunes := v_hoy - (extract(isodow from v_hoy)::int - 1);
  with del as (
    select a.id, a.perfil_id from public.atletas a
    where a.modalidad = 'por_su_cuenta' and a.estado <> 'baja' and a.esencial_inicio <= v_hoy
      and fbe_privado.esencial_grupo_de(a.esencial_inicio) = v_grupo
  )
  select count(*),
         count(*) filter (where exists (
           select 1 from public.bloques b join public.semanas w on w.bloque_id = b.id join public.sesiones s on s.semana_id = w.id
           where b.atleta_id = del.id and not b.es_plantilla and w.fecha_inicio = v_lunes and s.completada)),
         coalesce(jsonb_agg(m.perfil_id) filter (where m.perfil_id is not null), '[]'::jsonb)
    into v_personas, v_entrenado, v_autores
  from del left join public.comunidad_miembros m on m.atleta_id = del.id and m.salido_en is null and not m.bloqueado;
  return jsonb_build_object('lunes', v_grupo, 'semana', ((v_lunes - v_grupo) / 7) + 1, 'personas', v_personas,
                            'entrenado', v_entrenado, 'autores', v_autores);
end $$;

-- ---------------------------------------------------------------------
-- 4. La racha compartida (punto 13)
-- ---------------------------------------------------------------------
create table if not exists public.rachas (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{6}$'),
  creada_por  uuid references public.atletas(id) on delete set null,
  creada_en   timestamptz not null default now()
);
create table if not exists public.rachas_miembros (
  racha_id   uuid not null references public.rachas(id) on delete cascade,
  atleta_id  uuid not null references public.atletas(id) on delete cascade,
  unido_en   timestamptz not null default now(),
  silencio   boolean not null default false,   -- «Sin toques»
  primary key (racha_id, atleta_id)
);
create table if not exists public.rachas_toques (
  racha_id  uuid not null references public.rachas(id) on delete cascade,
  de_id     uuid not null references public.atletas(id) on delete cascade,
  para_id   uuid not null references public.atletas(id) on delete cascade,
  lunes     date not null,
  creado_en timestamptz not null default now(),
  primary key (racha_id, de_id, para_id, lunes)
);
comment on table public.rachas is '(134) La racha compartida: hasta cinco personas unidas por un código. Se lee y se toca solo con sus funciones (mis_rachas, racha_*).';
alter table public.rachas enable row level security;
alter table public.rachas_miembros enable row level security;
alter table public.rachas_toques enable row level security;
revoke all on public.rachas, public.rachas_miembros, public.rachas_toques from public, anon, authenticated;
grant all on public.rachas, public.rachas_miembros, public.rachas_toques to service_role;
grant select on public.rachas, public.rachas_miembros, public.rachas_toques to authenticated;
drop policy if exists coach_ver on public.rachas;
create policy coach_ver on public.rachas for select to authenticated using (public.es_coach());
drop policy if exists coach_ver on public.rachas_miembros;
create policy coach_ver on public.rachas_miembros for select to authenticated using (public.es_coach());
drop policy if exists coach_ver on public.rachas_toques;
create policy coach_ver on public.rachas_toques for select to authenticated using (public.es_coach());

-- Cómo va su semana para la racha: 'si' (ha hecho al menos la mitad de sus sesiones), 'pausa' (en pausa o sin sesiones:
-- no la rompe) o 'no'
create or replace function fbe_privado.racha_semana(p_atleta uuid, p_lunes date) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_total integer;
  v_hechas integer;
  v_pausa boolean;
begin
  select count(s.id), count(s.id) filter (where s.completada), coalesce(bool_or(w.esencial_cierre = 'pausa'), false)
    into v_total, v_hechas, v_pausa
  from public.bloques b join public.semanas w on w.bloque_id = b.id left join public.sesiones s on s.semana_id = w.id
  where b.atleta_id = p_atleta and not b.es_plantilla and b.estado <> 'cancelado' and w.fecha_inicio = p_lunes;
  if v_pausa or coalesce(v_total, 0) = 0 then return 'pausa'; end if;
  return case when v_hechas * 2 >= v_total then 'si' else 'no' end;
end $$;

-- Las semanas seguidas que lleva una racha (la de esta semana cuenta si ya la han cumplido todos)
create or replace function fbe_privado.racha_semanas(p_racha uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy - (extract(isodow from v_hoy)::int - 1);
  v_desde date;
  v_l date;
  v_n integer := 0;
  v_res text;
  v_m record;
  v_e text;
begin
  select (r.creada_en at time zone 'Europe/Madrid')::date into v_desde from public.rachas r where r.id = p_racha;
  if v_desde is null then return 0; end if;
  v_desde := v_desde - (extract(isodow from v_desde)::int - 1);
  v_l := v_lunes;
  while v_l >= v_desde loop
    v_res := 'pausa';
    for v_m in select m.atleta_id from public.rachas_miembros m where m.racha_id = p_racha
                and (m.unido_en at time zone 'Europe/Madrid')::date < v_l + 7 loop
      v_e := fbe_privado.racha_semana(v_m.atleta_id, v_l);
      if v_e = 'no' then v_res := 'no'; exit; end if;
      if v_e = 'si' then v_res := 'si'; end if;
    end loop;
    if v_res = 'no' then
      if v_l = v_lunes then v_l := v_l - 7; continue; end if;   -- (la de esta semana aún se puede cumplir)
      exit;
    end if;
    if v_res = 'si' then v_n := v_n + 1; end if;
    v_l := v_l - 7;
  end loop;
  return v_n;
end $$;

-- Las suyas: [{ id, codigo, semanas, miembros: [{ id, nombre (de pila), yo, cumplida (esta semana), toque (ya se lo ha
-- dado esta semana), silencio (solo el suyo) }] }]. De los demás, solo su nombre de pila y si ha cumplido su semana.
create or replace function public.mis_rachas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy - (extract(isodow from v_hoy)::int - 1);
begin
  if v_id is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'codigo', r.codigo, 'semanas', fbe_privado.racha_semanas(r.id),
      'miembros', (select jsonb_agg(jsonb_build_object('id', m.atleta_id, 'nombre', split_part(trim(a.nombre), ' ', 1), 'yo', m.atleta_id = v_id,
                     'cumplida', fbe_privado.racha_semana(m.atleta_id, v_lunes) = 'si',
                     'toque', exists (select 1 from public.rachas_toques t where t.racha_id = r.id and t.de_id = v_id and t.para_id = m.atleta_id and t.lunes = v_lunes),
                     'silencio', case when m.atleta_id = v_id then m.silencio else null end) order by m.unido_en)
                   from public.rachas_miembros m join public.atletas a on a.id = m.atleta_id where m.racha_id = r.id))
      order by r.creada_en)
    from public.rachas r
    where exists (select 1 from public.rachas_miembros m where m.racha_id = r.id and m.atleta_id = v_id)
  ), '[]'::jsonb);
end $$;

-- Crear una (con su código de seis letras y números, sin los que se confunden) → { id, codigo }
create or replace function public.racha_crear() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_codigo text;
  v_racha uuid;
  v_letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_id is null or exists (select 1 from public.atletas a where a.id = v_id and a.estado = 'baja') then raise exception 'Solo atletas' using errcode = '42501'; end if;
  if (select count(*) from public.rachas_miembros m where m.atleta_id = v_id) >= 3 then raise exception 'Como mucho, tres rachas' using errcode = '22023'; end if;
  for i in 1..20 loop
    v_codigo := '';
    for j in 1..6 loop v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1); end loop;
    exit when not exists (select 1 from public.rachas r where r.codigo = v_codigo);
  end loop;
  insert into public.rachas (codigo, creada_por) values (v_codigo, v_id) returning id into v_racha;
  insert into public.rachas_miembros (racha_id, atleta_id) values (v_racha, v_id);
  return jsonb_build_object('id', v_racha, 'codigo', v_codigo);
end $$;

-- Unirse con su código → 'ok' | 'ya' | 'llena' | 'no'
create or replace function public.racha_unirse(p_codigo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_racha uuid;
begin
  if v_id is null or exists (select 1 from public.atletas a where a.id = v_id and a.estado = 'baja') then raise exception 'Solo atletas' using errcode = '42501'; end if;
  select r.id into v_racha from public.rachas r where r.codigo = upper(trim(coalesce(p_codigo, '')));
  if v_racha is null then return 'no'; end if;
  if exists (select 1 from public.rachas_miembros m where m.racha_id = v_racha and m.atleta_id = v_id) then return 'ya'; end if;
  if (select count(*) from public.rachas_miembros m where m.racha_id = v_racha) >= 5 then return 'llena'; end if;
  if (select count(*) from public.rachas_miembros m where m.atleta_id = v_id) >= 3 then return 'tope'; end if;
  insert into public.rachas_miembros (racha_id, atleta_id) values (v_racha, v_id);
  return 'ok';
end $$;

-- Salir (la última persona en salir la borra)
create or replace function public.racha_salir(p_racha uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
begin
  delete from public.rachas_miembros where racha_id = p_racha and atleta_id = v_id;
  if not found then return false; end if;
  delete from public.rachas r where r.id = p_racha and not exists (select 1 from public.rachas_miembros m where m.racha_id = p_racha);
  return true;
end $$;

-- «Sin toques» (o volver a recibirlos)
create or replace function public.racha_silencio(p_racha uuid, p_si boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.rachas_miembros set silencio = coalesce(p_si, false) where racha_id = p_racha and atleta_id = public.mi_atleta_id();
  return found;
end $$;

-- Un toque a alguien de su racha, una vez por semana → 'ok' | 'ya' | 'cumplida' | 'silencio' | 'no'
create or replace function public.racha_toque(p_racha uuid, p_para uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy - (extract(isodow from v_hoy)::int - 1);
  v_nombre text;
  v_perfil uuid;
  v_silencio boolean;
begin
  if v_id is null or p_para = v_id
     or not exists (select 1 from public.rachas_miembros m where m.racha_id = p_racha and m.atleta_id = v_id) then return 'no'; end if;
  select m.silencio, a.perfil_id into v_silencio, v_perfil from public.rachas_miembros m join public.atletas a on a.id = m.atleta_id
  where m.racha_id = p_racha and m.atleta_id = p_para;
  if not found then return 'no'; end if;
  if fbe_privado.racha_semana(p_para, v_lunes) = 'si' then return 'cumplida'; end if;
  insert into public.rachas_toques (racha_id, de_id, para_id, lunes) values (p_racha, v_id, p_para, v_lunes) on conflict do nothing;
  if not found then return 'ya'; end if;
  if v_silencio then return 'silencio'; end if;
  select split_part(trim(a.nombre), ' ', 1) into v_nombre from public.atletas a where a.id = v_id;
  perform fbe_privado.notificar_seguro(v_perfil, 'aviso', coalesce(nullif(v_nombre, ''), 'Tu racha') || ' te anima',
    'Aún estás a tiempo esta semana.', '#hoy', 'racha:' || p_racha || ':' || v_id || ':' || p_para || ':' || v_lunes, now(),
    ((v_lunes + 7)::timestamp at time zone 'Europe/Madrid'));
  return 'ok';
end $$;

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

insert into public.fbe_migraciones (numero) values (134)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
