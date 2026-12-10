-- =====================================================================
-- FBE Equipo, migración 115: los protocolos FBE (activarlos, su recordatorio y marcarlos)
--
-- Por qué (Pelayo, 1/12/2026: «Primer protocolo, revisa evidencia, prepáralo… y móntalo»; el marco y el primero, en el
-- documento «Protocolos FBE: el marco y el primero»):
--   * protocolos_atleta: los protocolos que activa cada atleta (como mucho 3 a la vez), con su nombre, la hora de su
--     recordatorio (o ninguna) y si el recordatorio espera al amanecer (la luz por la mañana: si a su hora aún es de noche,
--     llega con el amanecer de Madrid). Lo activa siempre el atleta: su coach lo ve, pero no lo activa por él.
--   * protocolos_hechos: un registro por protocolo y día que lo hizo (se marca lo de la última semana).
--   * El aviso nuevo, 'protocolos' (se puede apagar en Ajustes → Avisos): a su hora, si aún no lo ha marcado hoy. Sale en
--     la misma pasada que el de los apuntes y el de los suplementos (crear_recordatorios_apuntes()).
--   El catálogo (qué es cada protocolo, cómo se hace, sus preguntas y sus fuentes) va en la app (logica/protocolos.js).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 114 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 115 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 115 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 115;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 114) then  -- (2) la anterior
    raise exception 'Falta la migración 114 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las tablas (solo por funciones: no se leen directamente)
-- ---------------------------------------------------------------------
create table if not exists public.protocolos_atleta (
  atleta_id uuid not null references public.atletas(id) on delete cascade,
  protocolo text not null,
  nombre text not null,
  aviso_hora time,
  tras_amanecer boolean not null default false,
  activo boolean not null default true,
  desde date not null default ((now() at time zone 'Europe/Madrid')::date),
  creado_en timestamptz not null default now(),
  primary key (atleta_id, protocolo)
);
alter table public.protocolos_atleta drop constraint if exists protocolos_atleta_validos;
alter table public.protocolos_atleta add constraint protocolos_atleta_validos check (
  protocolo ~ '^[a-z][a-z0-9-]{1,40}$'
  and char_length(nombre) between 1 and 60
  and (aviso_hora is null or (aviso_hora between time '05:00' and time '23:30' and extract(second from aviso_hora) = 0))
  and (activo or aviso_hora is null)
);
alter table public.protocolos_atleta enable row level security;
revoke all on public.protocolos_atleta from public, anon, authenticated;

create table if not exists public.protocolos_hechos (
  atleta_id uuid not null references public.atletas(id) on delete cascade,
  protocolo text not null,
  fecha date not null,
  creado_en timestamptz not null default now(),
  primary key (atleta_id, protocolo, fecha)
);
create index if not exists protocolos_hechos_fecha on public.protocolos_hechos (atleta_id, fecha);
alter table public.protocolos_hechos enable row level security;
revoke all on public.protocolos_hechos from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Las funciones
-- ---------------------------------------------------------------------
-- Quién los mira: el atleta, los suyos; el coach, los de cualquiera (p_atleta)
create or replace function fbe_privado.protocolos_de_quien(p_atleta uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.es_coach() then
    if p_atleta is null or not exists (select 1 from public.atletas where id = p_atleta) then raise exception 'Ese atleta no existe' using errcode = '22023'; end if;
    return p_atleta;
  end if;
  if public.mi_atleta_id() is null then raise exception 'Solo el atleta o su coach' using errcode = '42501'; end if;
  return public.mi_atleta_id();
end $$;

-- Solo el propio atleta, y no estando de baja
create or replace function fbe_privado.protocolos_mio() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.mi_atleta_id() is null then raise exception 'Los protocolos los activa y los marca cada atleta' using errcode = '42501'; end if;
  if public.esta_de_baja() then raise exception 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada'; end if;
  return public.mi_atleta_id();
end $$;

create or replace function fbe_privado.protocolo_json(x public.protocolos_atleta) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('protocolo', x.protocolo, 'nombre', x.nombre, 'aviso_hora', to_char(x.aviso_hora, 'HH24:MI'),
    'tras_amanecer', x.tras_amanecer, 'activo', x.activo, 'desde', x.desde, 'creado_en', x.creado_en);
$$;

-- Los activos (con p_todos, también los que quitó) y los días que los hizo desde p_desde (de entrada, 35 días)
create or replace function public.protocolos_de(p_atleta uuid default null, p_desde date default null, p_todos boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_atleta uuid := fbe_privado.protocolos_de_quien(p_atleta); v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  return jsonb_build_object(
    'protocolos', coalesce((select jsonb_agg(fbe_privado.protocolo_json(x) order by x.creado_en, x.protocolo) from public.protocolos_atleta x
      where x.atleta_id = v_atleta and (x.activo or coalesce(p_todos, false))), '[]'::jsonb),
    'hechos', coalesce((select jsonb_agg(jsonb_build_object('protocolo', h.protocolo, 'fecha', h.fecha) order by h.fecha, h.protocolo)
      from public.protocolos_hechos h where h.atleta_id = v_atleta and h.fecha >= coalesce(p_desde, v_hoy - 35)), '[]'::jsonb));
end $$;

-- Activarlo (o volver a activarlo, con su hora nueva). Como mucho 3 a la vez. p_hora: «HH:MM» (hora de España) o null
create or replace function public.protocolo_activar(p_protocolo text, p_nombre text, p_hora text default null, p_amanecer boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_nombre text := fbe_privado.texto_limpio(p_nombre);
  v_hora time;
  v public.protocolos_atleta;
begin
  if p_protocolo is null or p_protocolo !~ '^[a-z][a-z0-9-]{1,40}$' then raise exception 'Ese protocolo no existe' using errcode = '22023'; end if;
  if v_nombre is null or char_length(v_nombre) > 60 then raise exception 'Ese protocolo no existe' using errcode = '22023'; end if;
  if p_hora is not null then
    begin v_hora := p_hora::time; exception when others then raise exception 'Esa hora no vale' using errcode = '22023'; end;
    if p_hora !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Esa hora no vale' using errcode = '22023'; end if;
    if v_hora < time '05:00' or v_hora > time '23:30' then raise exception 'La hora del recordatorio, entre las 5:00 y las 23:30' using errcode = '22023'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('fbe-protocolos:' || v_atleta::text));
  if not exists (select 1 from public.protocolos_atleta where atleta_id = v_atleta and protocolo = p_protocolo and activo)
     and (select count(*) from public.protocolos_atleta where atleta_id = v_atleta and activo) >= 3 then
    raise exception 'Como mucho, 3 protocolos a la vez: quita alguno antes' using errcode = '22023';
  end if;
  insert into public.protocolos_atleta as t (atleta_id, protocolo, nombre, aviso_hora, tras_amanecer, activo, desde)
    values (v_atleta, p_protocolo, v_nombre, v_hora, coalesce(p_amanecer, false), true, (now() at time zone 'Europe/Madrid')::date)
  on conflict (atleta_id, protocolo) do update set nombre = excluded.nombre, aviso_hora = excluded.aviso_hora, tras_amanecer = excluded.tras_amanecer,
    desde = case when t.activo then t.desde else excluded.desde end, activo = true
  returning * into v;
  return fbe_privado.protocolo_json(v);
end $$;

-- Quitarlo: deja de recordarse (lo marcado se conserva)
create or replace function public.protocolo_quitar(p_protocolo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_atleta uuid := fbe_privado.protocolos_mio();
begin
  update public.protocolos_atleta set activo = false, aviso_hora = null where atleta_id = v_atleta and protocolo = p_protocolo;
end $$;

-- Marcarlo hecho (o desmarcarlo) hoy o en los 6 días de antes. Solo uno activo
create or replace function public.protocolo_hecho(p_protocolo text, p_fecha date default null, p_hecho boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := fbe_privado.protocolos_mio();
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_fecha date := coalesce(p_fecha, v_hoy);
begin
  if not exists (select 1 from public.protocolos_atleta where atleta_id = v_atleta and protocolo = p_protocolo and activo) then
    raise exception 'Ese protocolo no lo tienes activado' using errcode = '22023';
  end if;
  if v_fecha > v_hoy or v_fecha < v_hoy - 6 then raise exception 'Solo se marca lo de esta última semana' using errcode = '22023'; end if;
  if coalesce(p_hecho, true) then
    insert into public.protocolos_hechos (atleta_id, protocolo, fecha) values (v_atleta, p_protocolo, v_fecha) on conflict do nothing;
  else
    delete from public.protocolos_hechos where atleta_id = v_atleta and protocolo = p_protocolo and fecha = v_fecha;
  end if;
end $$;

-- El amanecer en Madrid de un día (hora de España), con la aproximación de la NOAA (un par de minutos arriba o abajo)
create or replace function fbe_privado.amanecer_madrid(p_dia date) returns time
language sql stable set search_path = '' as $$
  with g as (select 2 * pi() / 365 * (extract(doy from p_dia)::float8 - 1) as y),
  e as (select 229.18 * (0.000075 + 0.001868 * cos(y) - 0.032077 * sin(y) - 0.014615 * cos(2 * y) - 0.040849 * sin(2 * y)) as eq,
               0.006918 - 0.399912 * cos(y) + 0.070257 * sin(y) - 0.006758 * cos(2 * y) + 0.000907 * sin(2 * y)
                 - 0.002697 * cos(3 * y) + 0.00148 * sin(3 * y) as de
        from g),
  h as (select eq, degrees(acos(cos(radians(90.833)) / (cos(radians(40.4168)) * cos(de)) - tan(radians(40.4168)) * tan(de))) as ha from e)
  select ((p_dia + make_interval(mins => round(720 - 4 * (-3.7038 + ha) - eq)::int)) at time zone 'UTC' at time zone 'Europe/Madrid')::time from h
$$;

-- A su hora (y, si espera al amanecer, no antes de que amanezca en Madrid) y durante la hora siguiente, si aún no lo ha
-- marcado hoy: un aviso por protocolo y día («Te toca: Luz natural por la mañana»). Caduca a las 3 horas
create or replace function fbe_privado.recordatorios_protocolos(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_amanecer time := fbe_privado.amanecer_madrid((p_ahora at time zone 'Europe/Madrid')::date);
  v_n integer := 0;
begin
  with x as materialized (
    select d.perfil_id, p.protocolo, p.nombre,
           case when p.tras_amanecer then greatest(p.aviso_hora, v_amanecer) else p.aviso_hora end as hora
    from fbe_privado.destinatarios d
    join public.protocolos_atleta p on p.atleta_id = d.atleta_id and p.activo and p.aviso_hora is not null
    where not ('protocolos' = any (d.desactivados))
      and not exists (select 1 from public.protocolos_hechos h where h.atleta_id = p.atleta_id and h.protocolo = p.protocolo and h.fecha = v_hoy)
  )
  select count(*) into v_n from x
  where v_local >= v_hoy + x.hora and v_local < v_hoy + x.hora + interval '1 hour'
    and fbe_privado.notificar_seguro(x.perfil_id, 'protocolos', 'Te toca: ' || left(x.nombre, 60), 'Márcalo en Hoy cuando lo hagas.',
          '#hoy', 'recordatorio_protocolo:' || x.protocolo || ':' || v_hoy, p_ahora,
          (v_hoy + x.hora + interval '3 hours') at time zone 'Europe/Madrid');
  return v_n;
end $$;

-- La pasada de los recordatorios (la de la 077), con los de los protocolos. Si esa parte fallara, lo demás sale igual
create or replace function public.crear_recordatorios_apuntes(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_n integer := 0;
begin
  perform fbe_privado.solo_servidor();
  with x as materialized (
    select d.perfil_id, d.hora_tarde, count(v.apunte) as n
    from fbe_privado.destinatarios d
    join public.apuntes_vistos v on v.atleta_id = d.atleta_id and v.proxima is not null and v.proxima <= v_hoy
    where not ('repaso' = any (d.desactivados))
      and v_local >= v_hoy + d.hora_tarde - interval '2 hours' and v_local < v_hoy + d.hora_tarde
      and not exists (select 1 from public.bloques b
                      join public.semanas w on w.bloque_id = b.id
                      join public.sesiones s on s.semana_id = w.id and s.dia_previsto = v_hoy
                      where b.atleta_id = d.atleta_id and not b.es_plantilla and b.estado not in ('cancelado', 'finalizado'))
    group by d.perfil_id, d.hora_tarde
    having count(v.apunte) >= 3
  )
  select count(*) into v_n from x
  where fbe_privado.notificar_seguro(x.perfil_id, 'repaso',
          'Tienes ' || least(x.n, 99) || ' apuntes por repasar',
          'Un par de minutos y no se te olvidan. Están en Semana, en «Tus apuntes».',
          '#semana', 'recordatorio_repaso:' || v_hoy, p_ahora,
          (v_hoy + x.hora_tarde + interval '2 hours') at time zone 'Europe/Madrid');
  -- (077) y, en la misma pasada, los avisos de los suplementos (así no hace falta volver a desplegar la función del servidor).
  -- (revisión) Si esa parte fallara, los de los apuntes salen igual
  begin
    v_n := v_n + fbe_privado.recordatorios_suplementos(p_ahora);
  exception when others then
    raise warning 'FBE: avisos de suplementos no creados: %', sqlerrm;
  end;
  -- (115) y los de los protocolos
  begin
    v_n := v_n + fbe_privado.recordatorios_protocolos(p_ahora);
  exception when others then
    raise warning 'FBE: avisos de protocolos no creados: %', sqlerrm;
  end;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 3. El aviso nuevo, 'protocolos' (la lista de la 114 y la de las preferencias de la 077, con él)
-- ---------------------------------------------------------------------
alter table public.notificaciones drop constraint if exists notificaciones_validas;
alter table public.notificaciones add constraint notificaciones_validas check (
  tipo in ('respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
           'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'prueba', 'descanso', 'comunidad',
           'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'borrar_cuenta', 'protocolos')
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
alter table public.preferencias_notificaciones drop constraint if exists preferencias_notificaciones_validas;
alter table public.preferencias_notificaciones add constraint preferencias_notificaciones_validas check (
  desactivados <@ array['respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
                        'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'descanso', 'comunidad',
                        'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'protocolos']::text[]
  and hora_manana between time '05:00' and time '12:00' and extract(second from hora_manana) = 0
  and hora_tarde between time '12:00' and time '23:30' and extract(second from hora_tarde) = 0
  and dia_checkin between 1 and 7
  and (silencio_desde is null) = (silencio_hasta is null)
  and (silencio_desde is null or (silencio_desde <> silencio_hasta
       and extract(second from silencio_desde) = 0 and extract(second from silencio_hasta) = 0))
);

-- El de un protocolo es un recordatorio con su hora: el «no molestar» no lo retrasa (como el de los suplementos). La función,
-- la de la 077, con el tipo nuevo en esa lista
create or replace function fbe_privado.notificar(
  p_usuario uuid, p_tipo text, p_titulo text, p_cuerpo text, p_url text, p_clave text,
  p_desde timestamptz default null, p_caduca timestamptz default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  pr public.preferencias_notificaciones;
  v_desde timestamptz := coalesce(p_desde, now());
  v_caduca timestamptz;
begin
  if p_usuario is null then return false; end if;
  select * into pr from public.preferencias_notificaciones where usuario_id = p_usuario;
  if p_tipo <> 'prueba' and p_tipo = any (coalesce(pr.desactivados, '{sesion_hecha}'::text[])) then return false; end if;
  if not coalesce(pr.email, false)
     and not exists (select 1 from public.suscripciones_push s where s.usuario_id = p_usuario) then
    return false;
  end if;
  if p_tipo not in ('sesion_hoy', 'checkin', 'habitos', 'nutricion', 'prueba', 'suplementos', 'protocolos') then
    if pr.usuario_id is null then
      v_desde := fbe_privado.fuera_de_silencio(v_desde, time '22:30', time '08:00');
    else
      v_desde := fbe_privado.fuera_de_silencio(v_desde, pr.silencio_desde, pr.silencio_hasta);
    end if;
  end if;
  v_caduca := coalesce(p_caduca, v_desde + interval '1 day');
  if v_caduca <= v_desde then return false; end if;
  insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, url, clave, enviar_desde, caduca_en)
  values (p_usuario, p_tipo, coalesce(fbe_privado.linea(p_titulo, 80), 'FBE Atletas'), fbe_privado.linea(p_cuerpo, 160),
          p_url, left(p_clave, 100), v_desde, v_caduca)
  on conflict (usuario_id, clave) do nothing;
  return found;
end $$;

-- La copia completa del coach (Cuenta → Copia completa): las dos tablas solo se abren con funciones, así que van en la
-- copia privada (la de la 078, más estas dos)
create or replace function public.copia_privada() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach'; end if;
  return jsonb_build_object(
    'personal_atleta', coalesce((select jsonb_agg(to_jsonb(t)) from public.personal_atleta t), '[]'::jsonb),
    'mensajes_coach', coalesce((select jsonb_agg(to_jsonb(t)) from public.mensajes_coach t), '[]'::jsonb),
    'musica_coach', coalesce((select jsonb_agg(to_jsonb(t)) from public.musica_coach t), '[]'::jsonb),
    'integraciones', coalesce((select jsonb_agg(to_jsonb(t) - 'salud_huella' - 'calendario_huella') from public.integraciones t), '[]'::jsonb),
    'salud_diaria', coalesce((select jsonb_agg(to_jsonb(t)) from public.salud_diaria t), '[]'::jsonb),
    'salud_copias', coalesce((select jsonb_agg(to_jsonb(t)) from public.salud_copias t), '[]'::jsonb),
    'atajos_coach', coalesce((select jsonb_agg(to_jsonb(t)) from public.atajos_coach t), '[]'::jsonb),
    'contacto_atleta', coalesce((select jsonb_agg(to_jsonb(t)) from public.contacto_atleta t), '[]'::jsonb),
    'agenda_vida', coalesce((select jsonb_agg(to_jsonb(t)) from public.agenda_vida t), '[]'::jsonb),
    'musica_sesion', coalesce((select jsonb_agg(to_jsonb(t)) from public.musica_sesion t), '[]'::jsonb),
    'musica_aperturas_lista', coalesce((select jsonb_agg(to_jsonb(t)) from public.musica_aperturas_lista t), '[]'::jsonb),
    'musica_biblioteca', coalesce((select jsonb_agg(to_jsonb(t)) from public.musica_biblioteca t), '[]'::jsonb),
    'musica_retos', coalesce((select jsonb_agg(to_jsonb(t)) from public.musica_retos t), '[]'::jsonb),
    'portadas', coalesce((select jsonb_agg(to_jsonb(t)) from public.portadas t), '[]'::jsonb),
    'objetivos_propuestos', coalesce((select jsonb_agg(to_jsonb(t)) from public.objetivos_propuestos t), '[]'::jsonb),
    'objetivos_rondas', coalesce((select jsonb_agg(to_jsonb(t)) from public.objetivos_rondas t), '[]'::jsonb),
    'suplementos', coalesce((select jsonb_agg(to_jsonb(t)) from public.suplementos t), '[]'::jsonb),
    'suplementos_tomas', coalesce((select jsonb_agg(to_jsonb(t)) from public.suplementos_tomas t), '[]'::jsonb),
    'pausas', coalesce((select jsonb_agg(to_jsonb(t)) from public.pausas t), '[]'::jsonb),
    'protocolos_atleta', coalesce((select jsonb_agg(to_jsonb(t)) from public.protocolos_atleta t), '[]'::jsonb),
    'protocolos_hechos', coalesce((select jsonb_agg(to_jsonb(t)) from public.protocolos_hechos t), '[]'::jsonb));
end $$;

-- La app la llama para saber que la base ya tiene la 115
create or replace function public.protocolos_115() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como al final de 003 a 114)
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

insert into public.fbe_migraciones (numero) values (115)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
