-- =====================================================================
-- FBE Equipo, migración 161: los entrenos del plan, en el reloj Garmin
--
-- Por qué (Pelayo, 28/12/2026, 14:28: «tengo atletas que tienen reloj Garmin y quiero que tengan sus entrenamientos de carrera y también
-- los de fuerza en el reloj»; doc del proyecto «claude/garmin-estado.md»):
--   * garmin_conexiones: el permiso que da cada atleta en su cuenta de Garmin (dos llaves que solo lee el servidor) y cómo va.
--   * garmin_vueltas: mientras el atleta está en la página de Garmin, para saber de quién es la vuelta (dura 15 minutos y se usa una vez).
--   * garmin_envios: qué entreno de Garmin es cada sesión, para poder cambiarlo o quitarlo cuando cambie el plan.
--   * garmin_adioses: el permiso de quien borra su ficha sin desconectar antes, hasta que el servidor se lo dice a Garmin.
--   * garmin_mio(): lo suyo, para «Conexiones» (nunca las llaves). garmin_equipo(): quién lo tiene conectado, solo el coach.
--   * garmin_revisar(): cada cinco minutos mira si a alguien conectado le ha cambiado el plan y, solo entonces, llama a la función
--     «garmin». No hay disparadores en las tablas del plan: guardar una sesión va igual que siempre, falle esto o no.
-- De Garmin no se guarda nada suyo: ni actividades, ni pulso, ni sueño. Solo se mandan entrenos.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 160 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 161 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 161 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 161;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 160) then  -- (2) la anterior
    raise exception 'Falta la migración 160 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las tablas (solo las toca el servidor)
-- ---------------------------------------------------------------------
create table if not exists public.garmin_conexiones (
  atleta_id     uuid primary key references public.atletas(id) on delete cascade,
  usuario       text not null check (char_length(usuario) between 1 and 200),       -- su número en Garmin (no es su nombre ni su correo)
  acceso        text not null check (char_length(acceso) between 1 and 8000),
  acceso_hasta  timestamptz not null,
  renovar       text not null check (char_length(renovar) between 1 and 8000),
  renovar_hasta timestamptz not null,
  estado        text not null default 'bien' check (estado in ('bien', 'sin_permiso', 'caducada')),
  huella        text,                 -- cómo estaba el plan la última vez que se mandó
  cogida_en     timestamptz,          -- alguien la está poniendo al día
  intentos      smallint not null default 0,
  otra_vez      timestamptz,          -- si algo falla, cuándo se vuelve a probar
  conectada_en  timestamptz not null default now(),
  ultimo_en     timestamptz
);
comment on table public.garmin_conexiones is '(161) El permiso de cada atleta en su cuenta de Garmin y cómo va. Las llaves solo las lee el servidor.';
create unique index if not exists garmin_conexiones_usuario on public.garmin_conexiones (usuario);

create table if not exists public.garmin_vueltas (
  estado      text primary key check (char_length(estado) between 20 and 200),
  atleta_id   uuid not null references public.atletas(id) on delete cascade,
  verificador text not null check (char_length(verificador) between 43 and 128),
  creada_en   timestamptz not null default now()
);
comment on table public.garmin_vueltas is '(161) De quién es la vuelta de la página de Garmin: dura 15 minutos y se usa una vez. Solo el servidor.';

create table if not exists public.garmin_envios (
  atleta_id  uuid not null references public.garmin_conexiones(atleta_id) on delete cascade,
  sesion_id  uuid not null,           -- (sin enlace: si la sesión se borra, hay que saber qué quitar en Garmin)
  parte      text not null check (parte in ('fuerza', 'carrera')),
  entreno    text not null check (char_length(entreno) between 1 and 60),
  dueno      text check (char_length(dueno) between 1 and 60),
  agenda     text check (char_length(agenda) between 1 and 60),
  dia        date,
  huella     text not null,
  enviado_en timestamptz not null default now(),
  primary key (atleta_id, sesion_id, parte)
);
comment on table public.garmin_envios is '(161) Qué entreno de Garmin es cada sesión del plan. Solo el servidor.';

create table if not exists public.garmin_adioses (
  id        bigint generated always as identity primary key,
  renovar   text not null,
  creado_en timestamptz not null default now()
);
comment on table public.garmin_adioses is '(161) El permiso de quien borra su ficha sin desconectar antes, hasta que se lo decimos a Garmin. Solo el servidor.';

alter table public.garmin_conexiones enable row level security;
alter table public.garmin_vueltas enable row level security;
alter table public.garmin_envios enable row level security;
alter table public.garmin_adioses enable row level security;

create or replace function fbe_privado.garmin_se_va() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.estado <> 'caducada' then insert into public.garmin_adioses (renovar) values (old.renovar); end if;
  return old;
end $$;
drop trigger if exists garmin_se_va on public.garmin_conexiones;
create trigger garmin_se_va before delete on public.garmin_conexiones for each row execute function fbe_privado.garmin_se_va();

-- A quién le sale en su app: a nadie, hasta que el coach lo abra a un atleta (para probarlo) o a todos (garmin_abrir)
create table if not exists public.garmin_ajustes (
  unico      boolean primary key default true check (unico),
  para_todos boolean not null default false,
  prueba     uuid[] not null default '{}'
);
insert into public.garmin_ajustes default values on conflict do nothing;
alter table public.garmin_ajustes enable row level security;
comment on table public.garmin_ajustes is '(161) A quién le sale «Tu reloj Garmin»: a los de la prueba o a todos.';

-- ---------------------------------------------------------------------
-- 2. Lo que hay que mandar
-- ---------------------------------------------------------------------
-- De quién es una cuenta de la app: el atleta que puede conectar (con entrenamiento y sin estar de baja)
create or replace function public.garmin_atleta_de(p_usuario uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select a.id from public.atletas a where a.perfil_id = p_usuario and a.estado <> 'baja' and a.entrenamiento is not false limit 1;
$$;

-- (para que el coach pueda poner al día a un atleta desde su ficha)
create or replace function public.garmin_es_coach(p_usuario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = p_usuario and rol = 'coach');
$$;

-- ¿Le sale en su app? (quien ya lo tiene conectado lo sigue viendo, para poder desconectarlo)
create or replace function fbe_privado.garmin_abierto(p_atleta uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.garmin_ajustes g where g.para_todos or p_atleta = any (g.prueba))
    or exists (select 1 from public.garmin_conexiones c where c.atleta_id = p_atleta);
$$;

-- Las sesiones que tienen que estar en Garmin: de semanas publicadas, sin hacer, desde esta semana hasta dentro de tres; las que
-- tienen día, de hoy en adelante. Las de fuerza, con sus ejercicios; las de correr, con su pauta
create or replace function fbe_privado.garmin_sesiones(p_atleta uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  if not exists (select 1 from public.atletas where id = p_atleta and estado not in ('baja', 'pausado')) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'nombre', s.nombre, 'tipo', s.tipo, 'dia', x.dia,
      'cardio', case when s.cardio ->> 'modalidad' = 'carrera' then s.cardio end,
      'ejercicios', case when s.tipo = 'fuerza' then coalesce((select jsonb_agg(jsonb_build_object(
          'id', se.id, 'orden', se.orden, 'superserie', se.superserie, 'series', se.series, 'reps_min', se.reps_min, 'reps_max', se.reps_max,
          'rir_objetivo', se.rir_objetivo, 'rpe_objetivo', se.rpe_objetivo, 'carga_sugerida_kg', se.carga_sugerida_kg, 'descanso_seg', se.descanso_seg,
          'backoff_pct', se.backoff_pct, 'series_detalle', se.series_detalle,
          'ejercicio', jsonb_build_object('nombre', e.nombre, 'tipo', to_jsonb(e.tipo), 'por_tiempo', e.por_tiempo)) order by se.orden, se.id)
        from public.sesion_ejercicios se join public.ejercicios e on e.id = se.ejercicio_id where se.sesion_id = s.id), '[]'::jsonb) else '[]'::jsonb end)
      order by w.fecha_inicio, s.orden, s.id)
    from public.sesiones s
    join public.semanas w on w.id = s.semana_id
    join public.bloques b on b.id = w.bloque_id
    cross join lateral (select case when s.dia_previsto between w.fecha_inicio and w.fecha_inicio + 6 then s.dia_previsto end as dia) x
    where b.atleta_id = p_atleta and not b.es_plantilla and b.estado not in ('cancelado', 'finalizado') and w.programacion = 'programada'
      and s.tipo in ('fuerza', 'cardio') and not s.completada
      and w.fecha_inicio between v_hoy - 6 and v_hoy + 21 and coalesce(x.dia, v_hoy) >= v_hoy), '[]'::jsonb);
end $$;

-- Sus zonas de correr, para el pulso y el ritmo de cada tramo: lo mismo que ve en la app. Va también si algo le cambia el pulso (089): con
-- eso, la función calla las pulsaciones igual que las calla la app (zonasDe, en web/src/logica/carrera.js). Nada de esto sale hacia Garmin
create or replace function fbe_privado.garmin_perfil(p_atleta uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('lthr', c.lthr, 'fc_max', c.fc_max, 'fc_reposo', c.fc_reposo, 'zonas', to_jsonb(c.zonas), 'umbral', to_jsonb(c.umbral),
    'farmaco_pulso', c.farmaco_pulso, 'farmaco_cambio', c.farmaco_cambio, 'test_fecha', c.test_fecha, 'test_tipo', c.test_tipo)
  from public.carrera_atleta c where c.atleta_id = p_atleta;
$$;

-- Cómo está el plan ahora (con el día de hoy: una vez al día se repasa aunque no cambie nada, para quitar lo viejo y renovar el permiso)
create or replace function fbe_privado.garmin_huella(p_atleta uuid) returns text
language sql stable security definer set search_path = '' as $$
  select md5((now() at time zone 'Europe/Madrid')::date::text || fbe_privado.garmin_sesiones(p_atleta)::text || coalesce(fbe_privado.garmin_perfil(p_atleta)::text, ''));
$$;

-- ---------------------------------------------------------------------
-- 3. Lo que ve la app
-- ---------------------------------------------------------------------
-- Lo mío: { conectado, estado, desde, ultimo, enviados } | { conectado: false } | null (aún no se le ha abierto)
create or replace function public.garmin_mio() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.garmin_conexiones; v_atleta uuid;
begin
  select a.id into v_atleta from public.atletas a where a.perfil_id = auth.uid() limit 1;
  if v_atleta is null or not fbe_privado.garmin_abierto(v_atleta) then return null; end if;
  select * into c from public.garmin_conexiones where atleta_id = v_atleta;
  if not found then return jsonb_build_object('conectado', false); end if;
  return jsonb_build_object('conectado', true, 'estado', c.estado, 'desde', c.conectada_en, 'ultimo', c.ultimo_en,
    'enviados', (select count(*) from public.garmin_envios e where e.atleta_id = v_atleta and (e.dia is null or e.dia >= (now() at time zone 'Europe/Madrid')::date)),
    'sin_dia', (select count(*) from public.garmin_envios e where e.atleta_id = v_atleta and e.dia is null));
end $$;
comment on function public.garmin_mio() is '(161) Si el atleta tiene Garmin conectado y cómo va. Nunca las llaves.';

-- Cómo va: { para_todos, prueba: [atleta_id], conectados: { atleta_id: { estado, ultimo } } }. Solo el coach
create or replace function public.garmin_equipo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach'; end if;
  return (select jsonb_build_object('para_todos', g.para_todos, 'prueba', to_jsonb(g.prueba),
      'conectados', coalesce((select jsonb_object_agg(c.atleta_id, jsonb_build_object('estado', c.estado, 'ultimo', c.ultimo_en)) from public.garmin_conexiones c), '{}'::jsonb))
    from public.garmin_ajustes g);
end $$;
comment on function public.garmin_equipo() is '(161) A quién le sale Garmin, quién lo tiene conectado y cómo le va. Solo el coach.';

-- Abrirlo (o cerrarlo) a un atleta, o a todos si no se dice cuál. A quien ya lo tiene conectado no se le quita. Solo el coach
create or replace function public.garmin_abrir(p_atleta uuid default null, p_si boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach'; end if;
  if p_atleta is null then
    update public.garmin_ajustes set para_todos = coalesce(p_si, false);
  elsif not exists (select 1 from public.atletas where id = p_atleta) then
    raise exception 'Ese atleta no existe';
  else
    update public.garmin_ajustes set prueba = array_remove(prueba, p_atleta) || case when p_si then array[p_atleta] else '{}'::uuid[] end;
  end if;
  return public.garmin_equipo();
end $$;
comment on function public.garmin_abrir(uuid, boolean) is '(161) A quién le sale «Tu reloj Garmin». Solo el coach.';

-- ---------------------------------------------------------------------
-- 4. Lo que usa la función «garmin» (solo el servidor)
-- ---------------------------------------------------------------------
create or replace function public.garmin_empezar(p_atleta uuid, p_estado text, p_verificador text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  if not fbe_privado.garmin_abierto(p_atleta) then return false; end if;
  delete from public.garmin_vueltas where creada_en < now() - interval '15 minutes' or atleta_id = p_atleta;
  insert into public.garmin_vueltas (estado, atleta_id, verificador) values (p_estado, p_atleta, p_verificador);
  return true;
end $$;

-- La vuelta de Garmin, una sola vez: { atleta, verificador } | null
create or replace function public.garmin_volver(p_estado text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.garmin_vueltas;
begin
  perform fbe_privado.solo_servidor();
  delete from public.garmin_vueltas where estado = p_estado returning * into v;
  if v.estado is null or v.creada_en < now() - interval '15 minutes' then return null; end if;
  return jsonb_build_object('atleta', v.atleta_id, 'verificador', v.verificador);
end $$;

-- Guarda la conexión → true | false (esa cuenta de Garmin ya la usa otro atleta)
create or replace function public.garmin_conectar(p_atleta uuid, p_usuario text, p_acceso text, p_acceso_seg integer, p_renovar text, p_renovar_seg integer, p_permiso boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  if exists (select 1 from public.garmin_conexiones where usuario = p_usuario and atleta_id <> p_atleta) then return false; end if;
  -- (si vuelve con otra cuenta de Garmin, lo mandado a la de antes ya no vale)
  delete from public.garmin_envios e using public.garmin_conexiones c where c.atleta_id = p_atleta and e.atleta_id = p_atleta and c.usuario <> p_usuario;
  insert into public.garmin_conexiones (atleta_id, usuario, acceso, acceso_hasta, renovar, renovar_hasta, estado)
  values (p_atleta, p_usuario, p_acceso, now() + make_interval(secs => p_acceso_seg), p_renovar, now() + make_interval(secs => p_renovar_seg), case when p_permiso then 'bien' else 'sin_permiso' end)
  on conflict (atleta_id) do update set usuario = excluded.usuario, acceso = excluded.acceso, acceso_hasta = excluded.acceso_hasta, renovar = excluded.renovar,
    renovar_hasta = excluded.renovar_hasta, estado = excluded.estado, huella = null, cogida_en = null, intentos = 0, otra_vez = null, conectada_en = now();
  return true;
end $$;

-- Las llaves nuevas, al renovarlas
create or replace function public.garmin_renovado(p_atleta uuid, p_acceso text, p_acceso_seg integer, p_renovar text, p_renovar_seg integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  update public.garmin_conexiones set acceso = p_acceso, acceso_hasta = now() + make_interval(secs => p_acceso_seg), renovar = p_renovar,
    renovar_hasta = now() + make_interval(secs => p_renovar_seg) where atleta_id = p_atleta;
  return found;
end $$;

-- Coge a un atleta para ponerlo al día (dos a la vez mandarían lo mismo dos veces): todo lo que hace falta | null si ya lo tiene otro
create or replace function public.garmin_coger(p_atleta uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.garmin_conexiones;
begin
  perform fbe_privado.solo_servidor();
  update public.garmin_conexiones set cogida_en = now() where atleta_id = p_atleta and (cogida_en is null or cogida_en < now() - interval '3 minutes') returning * into c;
  if c.atleta_id is null then return null; end if;
  return jsonb_build_object('atleta', c.atleta_id, 'usuario', c.usuario, 'estado', c.estado, 'acceso', c.acceso, 'renovar', c.renovar,
    'acceso_seg', extract(epoch from c.acceso_hasta - now())::integer, 'renovar_seg', extract(epoch from c.renovar_hasta - now())::integer,
    'hoy', (now() at time zone 'Europe/Madrid')::date, 'huella', fbe_privado.garmin_huella(p_atleta),
    'sesiones', fbe_privado.garmin_sesiones(p_atleta), 'perfil', fbe_privado.garmin_perfil(p_atleta),
    'envios', coalesce((select jsonb_agg(jsonb_build_object('sesion', e.sesion_id, 'parte', e.parte, 'entreno', e.entreno, 'dueno', e.dueno, 'agenda', e.agenda, 'dia', e.dia,
      'huella', e.huella, 'viejo', e.enviado_en < now() - interval '14 days')) from public.garmin_envios e where e.atleta_id = p_atleta), '[]'::jsonb));
end $$;

-- Lo suelta. p_huella: el plan que ha quedado puesto (null: algo ha fallado y se prueba más tarde, cada vez con más espera)
create or replace function public.garmin_soltar(p_atleta uuid, p_huella text, p_estado text default 'bien', p_espera integer default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  update public.garmin_conexiones set cogida_en = null, estado = coalesce(p_estado, estado),
    huella = coalesce(p_huella, huella), ultimo_en = case when p_huella is not null then now() else ultimo_en end,
    intentos = case when p_huella is not null then 0 else least(intentos + 1, 10) end,
    otra_vez = case when p_huella is not null then null else now() + make_interval(mins => coalesce(p_espera, least(5 * (1 << least(intentos::integer, 6)), 360))) end
  where atleta_id = p_atleta;
end $$;

create or replace function public.garmin_apuntar(p_atleta uuid, p_sesion uuid, p_parte text, p_entreno text, p_dueno text, p_agenda text, p_dia date, p_huella text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  insert into public.garmin_envios (atleta_id, sesion_id, parte, entreno, dueno, agenda, dia, huella)
  values (p_atleta, p_sesion, p_parte, p_entreno, p_dueno, p_agenda, p_dia, p_huella)
  on conflict (atleta_id, sesion_id, parte) do update set entreno = excluded.entreno, dueno = excluded.dueno, agenda = excluded.agenda, dia = excluded.dia,
    huella = excluded.huella, enviado_en = now();
end $$;

create or replace function public.garmin_olvidar(p_atleta uuid, p_sesion uuid, p_parte text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  delete from public.garmin_envios where atleta_id = p_atleta and sesion_id = p_sesion and parte = p_parte;
end $$;

-- Desconectar (ya avisado Garmin, o porque Garmin dice que el atleta lo ha quitado allí)
create or replace function public.garmin_quitar(p_atleta uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  update public.garmin_conexiones set estado = 'caducada' where atleta_id = p_atleta;  -- (así no queda en los adioses)
  delete from public.garmin_conexiones where atleta_id = p_atleta;
end $$;

-- De quién es un aviso de Garmin
create or replace function public.garmin_de_usuario(p_usuario text) returns uuid
language sql stable security definer set search_path = '' as $$
  select atleta_id from public.garmin_conexiones where usuario = p_usuario;
$$;

-- A quién le toca: con el plan cambiado (o un día nuevo) y sin estar esperando a volver a probar
create or replace function public.garmin_pendientes(p_max integer default 20) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(x.atleta_id), '{}') from (
    select c.atleta_id from public.garmin_conexiones c
    where c.estado <> 'caducada' and (c.otra_vez is null or c.otra_vez <= now()) and (c.cogida_en is null or c.cogida_en < now() - interval '3 minutes')
      and c.huella is distinct from fbe_privado.garmin_huella(c.atleta_id)
    order by c.ultimo_en nulls first limit greatest(1, least(coalesce(p_max, 20), 50))) x;
$$;

-- Los permisos de quien ya no está: se leen y se borran al decírselo a Garmin
create or replace function public.garmin_adioses_ver() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'renovar', renovar)), '[]'::jsonb) from (select id, renovar from public.garmin_adioses order by id limit 10) x;
$$;
create or replace function public.garmin_adios_hecho(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform fbe_privado.solo_servidor();
  delete from public.garmin_adioses where id = p_id or creado_en < now() - interval '90 days';
end $$;

-- ---------------------------------------------------------------------
-- 5. Cada cinco minutos: solo llama a la función si hay algo que hacer
-- ---------------------------------------------------------------------
create or replace function fbe_privado.garmin_revisar() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_secreto text;
begin
  if not exists (select 1 from public.garmin_adioses) and cardinality(public.garmin_pendientes(1)) = 0 then return false; end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'fbe_notificaciones_url';
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'fbe_notificaciones_secreto';
  if v_url is null or v_secreto is null then return false; end if;
  perform net.http_post(url := regexp_replace(v_url, '/enviar-notificaciones$', '/garmin'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-region', 'eu-central-1', 'x-fbe-secreto', v_secreto),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
  return true;
end $$;

-- (si la base tiene pg_cron, queda puesto; sin nadie conectado no hace nada. Para pararlo: select cron.unschedule('fbe-garmin');)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('fbe-garmin', '*/5 * * * *', 'select fbe_privado.garmin_revisar()');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 6. Permisos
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
-- (153) el chat desde el aviso y los avisos que se quitan: solo el servidor (la función «animar-aviso» y la de los avisos)
revoke execute on function public.mensaje_desde_aviso(uuid, uuid, uuid, text, text, text, uuid), public.avisos_quitar_tomar(integer),
  public.avisos_mas(uuid[]) from public, anon, authenticated;
grant execute on function public.mensaje_desde_aviso(uuid, uuid, uuid, text, text, text, uuid), public.avisos_quitar_tomar(integer),
  public.avisos_mas(uuid[]) to service_role;
revoke all on table public.avisos_quitar from public, anon, authenticated;
revoke all on sequence public.avisos_quitar_id_seq from public, anon, authenticated;

-- (157) el disparador del momento de una respuesta: nadie lo llama
revoke all on function fbe_privado.comentario_responde_seg() from public, anon, authenticated;

-- (158) las del plan para dos y del regalo que llama Stripe: solo el servidor; la tabla de los regalos, de solo lectura para el coach
revoke execute on function public.regalo_aplicar(jsonb), public.regalo_enviado(text), public.regalo_anular(text) from public, anon, authenticated;
grant execute on function public.regalo_aplicar(jsonb), public.regalo_enviado(text), public.regalo_anular(text) to service_role;
revoke all on table public.regalos from public, anon, authenticated;
grant select on table public.regalos to authenticated;
grant all on table public.regalos to service_role;

-- (161) las tablas de Garmin y lo que usa su función: solo el servidor
revoke all on table public.garmin_conexiones, public.garmin_vueltas, public.garmin_envios, public.garmin_adioses, public.garmin_ajustes from public, anon, authenticated;
grant all on table public.garmin_conexiones, public.garmin_vueltas, public.garmin_envios, public.garmin_adioses, public.garmin_ajustes to service_role;
revoke execute on function public.garmin_atleta_de(uuid), public.garmin_es_coach(uuid), public.garmin_empezar(uuid, text, text), public.garmin_volver(text),
  public.garmin_conectar(uuid, text, text, integer, text, integer, boolean), public.garmin_renovado(uuid, text, integer, text, integer),
  public.garmin_coger(uuid), public.garmin_soltar(uuid, text, text, integer), public.garmin_apuntar(uuid, uuid, text, text, text, text, date, text),
  public.garmin_olvidar(uuid, uuid, text), public.garmin_quitar(uuid), public.garmin_de_usuario(text), public.garmin_pendientes(integer),
  public.garmin_adioses_ver(), public.garmin_adios_hecho(bigint) from public, anon, authenticated;

insert into public.fbe_migraciones (numero) values (161)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
