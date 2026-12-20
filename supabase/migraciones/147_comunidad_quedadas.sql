-- =====================================================================
-- FBE Equipo, migración 147: la comunidad, tanda B2 (quinta parte): quedadas de verdad
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 34, 37 y 38 de «claude/propuesta-comunidad-50.md»; el 20/12 a las
-- 10:38, «ponte de momento con la uno», lo que queda de la comunidad):
--   1. (n.º 37) Asistencia de verdad: quien organiza el evento o la quedada (el coach o el atleta que la propuso) ve un código de
--      cuatro cifras desde media hora antes hasta seis horas después de empezar, y lo dice allí. Quien está, lo pone en la app y
--      queda como que estuvo (comunidad_evento_presentes). Cinco intentos por persona y evento. El código no se lee de ninguna
--      tabla: solo quien organiza lo pide (comunidad_evento_codigo).
--   2. (n.º 34) Después de la quedada: «Fuisteis 6», con quiénes confirmaron (lo ven los del equipo).
--   3. (n.º 38) Salidas de carrera en grupo: quien organiza pone la distancia y hasta cuatro ritmos (comunidad_eventos.carrera);
--      quien va elige su grupo de ritmo (comunidad_evento_asistentes.ritmo) y los del equipo ven los grupos.
--   Al salir de la comunidad borrando lo suyo, se van sus presencias. «Descargar mis datos» las lleva (comunidad_mis_datos_147).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 146 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 147 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 147 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 147;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 146) then  -- (2) la anterior
    raise exception 'Falta la migración 146 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Salidas de carrera en grupo (n.º 38)
-- ---------------------------------------------------------------------
-- { km: 1 a 50 (con un decimal), ritmos: ['5:00', '5:30'] (de 1 a 4, «m:ss» por km, de 3:00 a 9:59, sin repetir) }
create or replace function public.comunidad_carrera_valida(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare r text; v text[] := '{}';
begin
  if p is null then return true; end if;
  if jsonb_typeof(p) <> 'object' or jsonb_typeof(p -> 'km') <> 'number' or jsonb_typeof(p -> 'ritmos') <> 'array' then return false; end if;
  if (p ->> 'km')::numeric < 1 or (p ->> 'km')::numeric > 50 or round((p ->> 'km')::numeric, 1) <> (p ->> 'km')::numeric then return false; end if;
  if jsonb_array_length(p -> 'ritmos') not between 1 and 4 then return false; end if;
  for r in select jsonb_array_elements_text(p -> 'ritmos') loop
    if r !~ '^[3-9]:[0-5][0-9]$' or r = any(v) then return false; end if;
    v := v || r;
  end loop;
  return (select count(*) from jsonb_object_keys(p)) = 2;
exception when others then
  return false;
end $$;

alter table public.comunidad_eventos add column if not exists carrera jsonb;
alter table public.comunidad_eventos drop constraint if exists comunidad_eventos_carrera_valida;
alter table public.comunidad_eventos add constraint comunidad_eventos_carrera_valida check (public.comunidad_carrera_valida(carrera));
alter table public.comunidad_evento_asistentes add column if not exists ritmo text;

-- ¿Organiza este evento? El coach (todos) o el atleta que propuso la quedada
create or replace function fbe_privado.comunidad_organiza(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (public.es_coach() or exists (select 1 from public.comunidad_eventos e where e.id = p_evento and e.creado_por = auth.uid()))
$$;

-- Quien organiza pone (o quita, con p_km null) la salida de carrera de un evento que aún no ha empezado
create or replace function public.comunidad_evento_carrera(p_evento uuid, p_km numeric, p_ritmos text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  if not fbe_privado.comunidad_organiza(p_evento) then raise exception 'Solo quien organiza el evento' using errcode = '42501'; end if;
  if not exists (select 1 from public.comunidad_eventos e where e.id = p_evento and e.cancelado_en is null and e.empieza_en > now()) then
    raise exception 'Ese evento ya no se puede cambiar' using errcode = '22023';
  end if;
  v := case when p_km is null then null else jsonb_build_object('km', round(p_km, 1), 'ritmos', to_jsonb(coalesce(p_ritmos, '{}'))) end;
  if not public.comunidad_carrera_valida(v) then raise exception 'La distancia, de 1 a 50 km; y de 1 a 4 ritmos distintos, como 5:30' using errcode = '22023'; end if;
  update public.comunidad_eventos set carrera = v, actualizado_en = now() where id = p_evento;
  if v is null then update public.comunidad_evento_asistentes set ritmo = null where evento_id = p_evento;
  else update public.comunidad_evento_asistentes set ritmo = null where evento_id = p_evento and not (ritmo = any(p_ritmos)); end if;
end $$;

-- Quien va elige su grupo de ritmo (o ninguno)
create or replace function public.comunidad_evento_ritmo(p_evento uuid, p_ritmo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_c jsonb;
begin
  if auth.uid() is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select e.carrera into v_c from public.comunidad_eventos e where e.id = p_evento and e.cancelado_en is null;
  if v_c is null then raise exception 'Ese evento no es una salida de carrera' using errcode = '22023'; end if;
  if p_ritmo is not null and not (v_c -> 'ritmos') ? p_ritmo then raise exception 'Ese ritmo no está en la salida' using errcode = '22023'; end if;
  update public.comunidad_evento_asistentes set ritmo = p_ritmo where evento_id = p_evento and perfil_id = auth.uid() and va;
  if not found then raise exception 'Apúntate primero' using errcode = '22023'; end if;
end $$;

-- Los grupos de ritmo de los eventos que se ven: [{ evento_id, ritmo, perfil_id, nombre, yo }]
create or replace function public.comunidad_eventos_ritmos()
returns table (evento_id uuid, ritmo text, perfil_id uuid, nombre text, yo boolean)
language sql stable security definer set search_path = '' as $$
  select a.evento_id, a.ritmo, a.perfil_id, coalesce(d.nombre, fbe_privado.comunidad_nombre(a.perfil_id)), a.perfil_id = auth.uid()
  from public.comunidad_evento_asistentes a
  join public.comunidad_eventos e on e.id = a.evento_id and e.carrera is not null
  left join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id
  where a.va and a.ritmo is not null and auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and (d.perfil_id is not null or a.perfil_id = auth.uid())
  order by a.evento_id, a.ritmo, 4
$$;

-- ---------------------------------------------------------------------
-- 2. Asistencia de verdad (n.º 37) y después de la quedada (n.º 34)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_evento_codigos (
  evento_id  uuid primary key references public.comunidad_eventos(id) on delete cascade,
  codigo     text not null check (codigo ~ '^[0-9]{4}$'),
  creado_en  timestamptz not null default now()
);
alter table public.comunidad_evento_codigos enable row level security;
revoke all on public.comunidad_evento_codigos from public, anon, authenticated;

create table if not exists public.comunidad_evento_presentes (
  evento_id  uuid not null references public.comunidad_eventos(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  en         timestamptz not null default now(),
  primary key (evento_id, perfil_id)
);
create index if not exists comunidad_evento_presentes_perfil on public.comunidad_evento_presentes (perfil_id);
alter table public.comunidad_evento_presentes enable row level security;
revoke all on public.comunidad_evento_presentes from public, anon, authenticated;

create table if not exists public.comunidad_evento_intentos (
  evento_id  uuid not null references public.comunidad_eventos(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  n          smallint not null default 0,
  primary key (evento_id, perfil_id)
);
alter table public.comunidad_evento_intentos enable row level security;
revoke all on public.comunidad_evento_intentos from public, anon, authenticated;

-- ¿Se puede confirmar ahora? Desde media hora antes hasta seis horas después de empezar, si no está cancelado
create or replace function fbe_privado.comunidad_evento_abierto(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.comunidad_eventos e where e.id = p_evento and e.cancelado_en is null
                 and now() between e.empieza_en - interval '30 minutes' and e.empieza_en + interval '6 hours')
$$;

-- Quien organiza pide el código (la primera vez se crea). Solo mientras se puede confirmar
create or replace function public.comunidad_evento_codigo(p_evento uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if not fbe_privado.comunidad_organiza(p_evento) then raise exception 'Solo quien organiza el evento' using errcode = '42501'; end if;
  if not fbe_privado.comunidad_evento_abierto(p_evento) then return null; end if;
  insert into public.comunidad_evento_codigos (evento_id, codigo) values (p_evento, lpad((floor(random() * 10000))::integer::text, 4, '0'))
  on conflict (evento_id) do nothing;
  select c.codigo into v from public.comunidad_evento_codigos c where c.evento_id = p_evento;
  return v;
end $$;

-- Quien estuvo pone el código: 'ok' | 'ya' | 'mal' (quedan intentos) | 'tope' (cinco fallos) | 'cerrado' (fuera de hora)
create or replace function public.comunidad_evento_estuve(p_evento uuid, p_codigo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_bien text;
  v_n integer;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if exists (select 1 from public.comunidad_evento_presentes p where p.evento_id = p_evento and p.perfil_id = v_uid) then return 'ya'; end if;
  if not fbe_privado.comunidad_evento_abierto(p_evento) then return 'cerrado'; end if;
  perform pg_advisory_xact_lock(hashtext('comunidad_evento_estuve:' || p_evento::text || v_uid::text));
  select coalesce((select i.n from public.comunidad_evento_intentos i where i.evento_id = p_evento and i.perfil_id = v_uid), 0) into v_n;
  if v_n >= 5 then return 'tope'; end if;
  select c.codigo into v_bien from public.comunidad_evento_codigos c where c.evento_id = p_evento;
  if v_bien is null or btrim(coalesce(p_codigo, '')) <> v_bien then
    insert into public.comunidad_evento_intentos (evento_id, perfil_id, n) values (p_evento, v_uid, 1)
    on conflict (evento_id, perfil_id) do update set n = public.comunidad_evento_intentos.n + 1;
    return case when v_n + 1 >= 5 then 'tope' else 'mal' end;
  end if;
  insert into public.comunidad_evento_presentes (evento_id, perfil_id) values (p_evento, v_uid) on conflict do nothing;
  return 'ok';
end $$;

-- Quiénes estuvieron en los eventos que se ven (los que siguen en el equipo, y uno mismo): [{ evento_id, perfil_id, nombre, yo }]
create or replace function public.comunidad_eventos_presentes()
returns table (evento_id uuid, perfil_id uuid, nombre text, yo boolean)
language sql stable security definer set search_path = '' as $$
  select p.evento_id, p.perfil_id, coalesce(d.nombre, fbe_privado.comunidad_nombre(p.perfil_id)), p.perfil_id = auth.uid()
  from public.comunidad_evento_presentes p
  left join fbe_privado.comunidad_dentro d on d.perfil_id = p.perfil_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and (d.perfil_id is not null or p.perfil_id = auth.uid())
  order by p.evento_id, p.en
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 147 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_147() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'quedadas_en_las_que_estuve', coalesce((select jsonb_agg(jsonb_build_object('evento', e.titulo, 'dia', (e.empieza_en at time zone 'Europe/Madrid')::date, 'confirmado', p.en) order by p.en)
                                            from public.comunidad_evento_presentes p join public.comunidad_eventos e on e.id = p.evento_id where p.perfil_id = auth.uid()), '[]'::jsonb),
    'ritmos_elegidos', coalesce((select jsonb_agg(jsonb_build_object('evento', e.titulo, 'ritmo', a.ritmo) order by e.empieza_en)
                                 from public.comunidad_evento_asistentes a join public.comunidad_eventos e on e.id = a.evento_id where a.perfil_id = auth.uid() and a.ritmo is not null), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 147
create or replace function public.comunidad_147() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 146)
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

insert into public.fbe_migraciones (numero) values (147)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
