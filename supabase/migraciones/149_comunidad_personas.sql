-- =====================================================================
-- FBE Equipo, migración 149: la comunidad, tanda B2 (séptima parte): compromisos públicos y «Sé de esto»
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 21 y 26 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38,
-- «ponte de momento con la uno», lo que queda de la comunidad):
--   1. (n.º 21) Compromisos públicos: un objetivo con fecha que el equipo ve, anima (💪) y celebra cuando se cumple. Como mucho
--      dos a la vez, de mañana a seis meses. Nada de peso corporal ni de calorías (lo comprueba la base, como el aviso del muro).
--      Quien animó recibe un aviso cuando se cumple; el autor, cuando alguien le anima (uno por persona).
--   2. (n.º 26) «Sé de esto»: cada uno marca, si quiere, hasta tres cosas en las que puede echar una mano (de una lista cerrada:
--      nada de salud). Sale en su perfil del equipo y en «Quién sabe de qué».
--   Al salir de la comunidad se van sus compromisos y su «Sé de esto»; borrando lo suyo, también los ánimos que dio. «Descargar
--   mis datos» lo lleva (comunidad_mis_datos_149).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 148 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 149 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 149 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 149;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 148) then  -- (2) la anterior
    raise exception 'Falta la migración 148 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Compromisos públicos (n.º 21)
-- ---------------------------------------------------------------------
-- ¿Habla de peso corporal o de calorías? (como hablaDeCuerpo de la app: los kilos de una barra no cuentan)
create or replace function fbe_privado.comunidad_de_cuerpo(p_texto text) returns boolean
language sql immutable set search_path = '' as $$
  select translate(lower(coalesce(p_texto, '')), 'áéíóúü', 'aeiouu')
    ~ '(peso corporal|bascula|adelgaz|engord|\mimc\M|grasa corporal|porcentaje de grasa|% de grasa|calorias|\mkcal\M|deficit calorico|superavit|\m(subir|subido|ganar|ganado|coger|cogido|bajar|bajado|perder|perdido) (de )?peso\M|\m(perder|perdido|perdi|bajar|bajado|baje|pesar|peso|pesaba|pesando)\s+(ya\s+|casi\s+|unos\s+|otros\s+)?[0-9]+([.,][0-9]+)?\s?(kg|kilos?)\M|\mkilos? de (mas|menos)\M)'
$$;

create table if not exists public.comunidad_compromisos (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  texto        text not null check (char_length(texto) between 3 and 120 and public.texto_visible(texto)),
  fecha        date not null,
  cumplido_en  timestamptz,
  creado_en    timestamptz not null default now()
);
create index if not exists comunidad_compromisos_perfil on public.comunidad_compromisos (perfil_id);
alter table public.comunidad_compromisos enable row level security;   -- solo con sus funciones

create table if not exists public.comunidad_compromiso_animos (
  compromiso_id  uuid not null references public.comunidad_compromisos(id) on delete cascade,
  perfil_id      uuid not null references public.perfiles(id) on delete cascade,
  en             timestamptz not null default now(),
  primary key (compromiso_id, perfil_id)
);
create index if not exists comunidad_compromiso_animos_perfil on public.comunidad_compromiso_animos (perfil_id);
alter table public.comunidad_compromiso_animos enable row level security;

-- Comprometerse (un atleta de la comunidad): un texto de una línea y una fecha, de mañana a seis meses; dos abiertos como mucho
create or replace function public.comunidad_compromiso_poner(p_texto text, p_fecha date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := fbe_privado.comunidad_hoy();
  v_t text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if char_length(v_t) not between 3 and 120 then raise exception 'Tu compromiso, en una línea: entre 3 y 120 letras' using errcode = '22023'; end if;
  if p_fecha is null or p_fecha <= v_hoy or p_fecha > v_hoy + 183 then raise exception 'Una fecha de mañana a seis meses' using errcode = '22023'; end if;
  if fbe_privado.comunidad_de_cuerpo(v_t) then raise exception 'Nada de peso corporal ni de calorías: eso, con tu coach' using errcode = '22023'; end if;
  if fbe_privado.comunidad_moderar_entrada(v_uid, false, v_t) then raise exception 'Hay palabras que no van en el equipo' using errcode = '22023'; end if;
  if (select count(*) from public.comunidad_compromisos c where c.perfil_id = v_uid and c.cumplido_en is null and c.fecha >= v_hoy) >= 2 then
    raise exception 'Como mucho dos compromisos a la vez: cumple o quita uno' using errcode = '22023';
  end if;
  insert into public.comunidad_compromisos (perfil_id, texto, fecha) values (v_uid, v_t, p_fecha) returning id into v_id;
  return v_id;
end $$;

-- ¡Cumplido! (el autor): avisa a quienes le animaron
create or replace function public.comunidad_compromiso_cumplido(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.comunidad_compromisos; a record;
begin
  select * into c from public.comunidad_compromisos k where k.id = p_id and k.perfil_id = auth.uid();
  if not found then raise exception 'Ese compromiso no es tuyo' using errcode = '42501'; end if;
  if c.cumplido_en is not null then return; end if;
  update public.comunidad_compromisos set cumplido_en = now() where id = p_id;
  for a in select k.perfil_id from public.comunidad_compromiso_animos k
           join fbe_privado.comunidad_dentro d on d.perfil_id = k.perfil_id
           where k.compromiso_id = p_id and not fbe_privado.comunidad_hay_bloqueo(k.perfil_id, c.perfil_id) loop
    perform fbe_privado.notificar_seguro(a.perfil_id, 'comunidad', fbe_privado.comunidad_nombre(c.perfil_id) || ' ha cumplido su compromiso 🎉',
      left(c.texto, 120), '#equipo', 'compromiso-cumplido-' || p_id || '-' || a.perfil_id);
  end loop;
end $$;

-- Quitarlo: el autor (o el coach, si no debe estar)
create or replace function public.comunidad_compromiso_quitar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.comunidad_compromisos k where k.id = p_id and (k.perfil_id = auth.uid() or public.es_coach());
  if not found then raise exception 'Ese compromiso no es tuyo' using errcode = '42501'; end if;
end $$;

-- Animar (o dejar de animar) el compromiso de otro; la primera vez, un aviso al autor
create or replace function public.comunidad_compromiso_animar(p_id uuid, p_si boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); c public.comunidad_compromisos;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into c from public.comunidad_compromisos k where k.id = p_id;
  if not found or not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = c.perfil_id) or fbe_privado.comunidad_hay_bloqueo(v_uid, c.perfil_id) then
    raise exception 'Ese compromiso ya no está' using errcode = '22023';
  end if;
  if c.perfil_id = v_uid then raise exception 'Tu propio compromiso no lo animas tú' using errcode = '22023'; end if;
  if not coalesce(p_si, true) then delete from public.comunidad_compromiso_animos where compromiso_id = p_id and perfil_id = v_uid; return; end if;
  insert into public.comunidad_compromiso_animos (compromiso_id, perfil_id) values (p_id, v_uid) on conflict do nothing;
  if found then
    perform fbe_privado.notificar_seguro(c.perfil_id, 'comunidad', fbe_privado.comunidad_nombre(v_uid) || ' te anima con tu compromiso 💪',
      left(c.texto, 120), '#equipo', 'compromiso-animo-' || p_id || '-' || v_uid);
  end if;
end $$;

-- Los compromisos que se ven: los abiertos (hasta una semana después de su fecha) y los cumplidos en las dos últimas semanas
create or replace function public.comunidad_compromisos()
returns table (id uuid, perfil_id uuid, nombre text, texto text, fecha date, cumplido_en timestamptz, animos integer, animado boolean, mio boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.perfil_id, coalesce(d.nombre, fbe_privado.comunidad_nombre(c.perfil_id)), c.texto, c.fecha, c.cumplido_en,
         (select count(*)::integer from public.comunidad_compromiso_animos k where k.compromiso_id = c.id),
         exists (select 1 from public.comunidad_compromiso_animos k where k.compromiso_id = c.id and k.perfil_id = auth.uid()),
         c.perfil_id = auth.uid()
  from public.comunidad_compromisos c
  left join fbe_privado.comunidad_dentro d on d.perfil_id = c.perfil_id
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and (d.perfil_id is not null or c.perfil_id = auth.uid())
    and (public.es_coach() or not fbe_privado.comunidad_hay_bloqueo(auth.uid(), c.perfil_id))
    and ((c.cumplido_en is null and c.fecha >= fbe_privado.comunidad_hoy() - 7) or c.cumplido_en > now() - interval '14 days')
  order by (c.cumplido_en is not null), c.fecha, c.creado_en
$$;

-- ---------------------------------------------------------------------
-- 2. «Sé de esto» (n.º 26)
-- ---------------------------------------------------------------------
alter table public.comunidad_miembros add column if not exists se_de text[];
alter table public.comunidad_miembros drop constraint if exists comunidad_miembros_se_de;
alter table public.comunidad_miembros add constraint comunidad_miembros_se_de check (
  se_de is null or (cardinality(se_de) between 1 and 3
    and se_de <@ array['dominadas', 'sentadilla', 'peso-muerto', 'press', 'tapers', 'turnos', 'casa', 'viaje', 'madrugar', 'volver', 'correr', 'constancia']));

-- Decir (o quitar, con una lista vacía) en qué puedo echar una mano
create or replace function public.comunidad_se_de_poner(p_temas text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v text[] := (select array_agg(distinct t order by t) from unnest(coalesce(p_temas, '{}'::text[])) t where t is not null);
begin
  if v_uid is null or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if cardinality(v) > 3 then raise exception 'Como mucho tres' using errcode = '22023'; end if;
  if v is not null and not v <@ array['dominadas', 'sentadilla', 'peso-muerto', 'press', 'tapers', 'turnos', 'casa', 'viaje', 'madrugar', 'volver', 'correr', 'constancia'] then
    raise exception 'Eso no está en la lista' using errcode = '22023';
  end if;
  update public.comunidad_miembros set se_de = v where perfil_id = v_uid and salido_en is null;
  return v;
end $$;

-- Quién sabe de qué (los de dentro que lo han dicho): [{ perfil_id, nombre, temas, yo }]
create or replace function public.comunidad_se_de()
returns table (perfil_id uuid, nombre text, temas text[], yo boolean)
language sql stable security definer set search_path = '' as $$
  select m.perfil_id, d.nombre, m.se_de, m.perfil_id = auth.uid()
  from public.comunidad_miembros m
  join fbe_privado.comunidad_dentro d on d.perfil_id = m.perfil_id
  where m.se_de is not null and m.salido_en is null and auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and (public.es_coach() or not fbe_privado.comunidad_hay_bloqueo(auth.uid(), m.perfil_id))
  order by d.nombre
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 149 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_149() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'compromisos', coalesce((select jsonb_agg(jsonb_build_object('texto', c.texto, 'fecha', c.fecha, 'cumplido', c.cumplido_en, 'creado', c.creado_en,
                                                                 'animos', (select count(*) from public.comunidad_compromiso_animos k where k.compromiso_id = c.id)) order by c.creado_en)
                             from public.comunidad_compromisos c where c.perfil_id = auth.uid()), '[]'::jsonb),
    'compromisos_que_animas', coalesce((select jsonb_agg(jsonb_build_object('de', fbe_privado.comunidad_nombre(c.perfil_id), 'texto', c.texto, 'desde', k.en) order by k.en)
                                        from public.comunidad_compromiso_animos k join public.comunidad_compromisos c on c.id = k.compromiso_id where k.perfil_id = auth.uid()), '[]'::jsonb),
    'se_de', (select to_jsonb(m.se_de) from public.comunidad_miembros m where m.perfil_id = auth.uid() and m.salido_en is null order by m.creado_en desc limit 1)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 149
create or replace function public.comunidad_149() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 148)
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


insert into public.fbe_migraciones (numero) values (149)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
