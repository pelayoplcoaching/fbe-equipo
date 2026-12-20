-- =====================================================================
-- FBE Equipo, migración 150: la comunidad, tanda B2 (octava parte): la pareja del mes y la cápsula del tiempo
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», las n.º 27 y 29 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38,
-- «ponte de momento con la uno», lo que queda de la comunidad):
--   1. (n.º 27) La pareja del mes: quien se apunta conoce cada mes a otra persona del equipo, al azar. Las parejas salen al
--      empezar el mes (la primera vez que alguien lo mira ese mes), entre los apuntados que siguen dentro y sin juntar a quien
--      tenga un bloqueo; si se puede, distinta de la del mes anterior. Si sois impares, uno se queda sin pareja ese mes. Cada uno
--      ve solo la suya y puede saludarla (un aviso, una vez al mes). El coach solo ve cuántos se han apuntado.
--   2. (n.º 29) La cápsula del tiempo: en enero y febrero, cada uno escribe un mensaje a su yo de diciembre; se abre el 1 de
--      diciembre. Solo lo lee quien lo escribe (nadie más en la app, tampoco el coach).
--   Al salir de la comunidad deja de estar apuntado a la pareja; borrando lo suyo, también sus parejas y su cápsula.
--   «Descargar mis datos» lo lleva (comunidad_mis_datos_150).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 149 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 150 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 150 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 150;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 149) then  -- (2) la anterior
    raise exception 'Falta la migración 149 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La pareja del mes (n.º 27)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_pareja_apuntados (
  perfil_id  uuid primary key references public.perfiles(id) on delete cascade,
  desde      timestamptz not null default now()
);
alter table public.comunidad_pareja_apuntados enable row level security;   -- solo con sus funciones

-- Una fila por persona y mes (las dos direcciones de cada pareja); quien se queda sin pareja ese mes, con pareja_id null
create table if not exists public.comunidad_parejas_mes (
  mes          date not null check (extract(day from mes) = 1),
  perfil_id    uuid not null references public.perfiles(id) on delete cascade,
  pareja_id    uuid references public.perfiles(id) on delete set null,
  saludo_en    timestamptz,
  primary key (mes, perfil_id)
);
create index if not exists comunidad_parejas_mes_pareja on public.comunidad_parejas_mes (pareja_id);
alter table public.comunidad_parejas_mes enable row level security;

create or replace function fbe_privado.comunidad_mes() returns date
language sql stable set search_path = '' as $$
  select date_trunc('month', fbe_privado.comunidad_hoy())::date
$$;

-- Las parejas del mes, si aún no están: los apuntados que siguen dentro, al azar, sin juntar a quien tenga un bloqueo y, si se
-- puede, distintos de la pareja del mes anterior. Cada uno se empareja con el primero de los que quedan que le valga.
create or replace function fbe_privado.comunidad_parejas_sortear() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_mes date := fbe_privado.comunidad_mes();
  v_quedan uuid[];
  v_a uuid;
  v_b uuid;
  v_i integer;
begin
  if exists (select 1 from public.comunidad_parejas_mes p where p.mes = v_mes) then return; end if;
  perform pg_advisory_xact_lock(hashtext('fbe-parejas-' || v_mes::text));
  if exists (select 1 from public.comunidad_parejas_mes p where p.mes = v_mes) then return; end if;
  select coalesce(array_agg(a.perfil_id order by random()), '{}') into v_quedan
  from public.comunidad_pareja_apuntados a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id;
  if cardinality(v_quedan) < 2 then return; end if;
  while cardinality(v_quedan) > 0 loop
    v_a := v_quedan[1];
    v_quedan := v_quedan[2:];
    v_b := null;
    -- primero, alguien que no fue su pareja el mes pasado; si no, cualquiera sin bloqueo
    for v_i in 1 .. cardinality(v_quedan) loop
      if not fbe_privado.comunidad_hay_bloqueo(v_a, v_quedan[v_i])
         and not exists (select 1 from public.comunidad_parejas_mes p where p.mes = (v_mes - interval '1 month')::date and p.perfil_id = v_a and p.pareja_id = v_quedan[v_i]) then
        v_b := v_quedan[v_i]; exit;
      end if;
    end loop;
    if v_b is null then
      for v_i in 1 .. cardinality(v_quedan) loop
        if not fbe_privado.comunidad_hay_bloqueo(v_a, v_quedan[v_i]) then v_b := v_quedan[v_i]; exit; end if;
      end loop;
    end if;
    if v_b is null then
      insert into public.comunidad_parejas_mes (mes, perfil_id, pareja_id) values (v_mes, v_a, null);
    else
      v_quedan := array_remove(v_quedan, v_b);
      insert into public.comunidad_parejas_mes (mes, perfil_id, pareja_id) values (v_mes, v_a, v_b), (v_mes, v_b, v_a);
      perform fbe_privado.notificar_seguro(v_a, 'comunidad', 'Ya tienes pareja del mes 👋', 'Entra en Equipo para ver quién es y saludarla.', '#equipo', 'pareja-' || v_mes || '-' || v_a);
      perform fbe_privado.notificar_seguro(v_b, 'comunidad', 'Ya tienes pareja del mes 👋', 'Entra en Equipo para ver quién es y saludarla.', '#equipo', 'pareja-' || v_mes || '-' || v_b);
    end if;
  end loop;
end $$;

-- Apuntarse (o dejar de estarlo): las parejas salen al empezar cada mes
create or replace function public.comunidad_pareja_apuntarme(p_si boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if coalesce(p_si, false) then insert into public.comunidad_pareja_apuntados (perfil_id) values (auth.uid()) on conflict do nothing;
  else delete from public.comunidad_pareja_apuntados where perfil_id = auth.uid(); end if;
end $$;

-- Lo mío: { apuntado, mes, tengo: (ya hay parejas este mes y estoy en ellas), pareja: { perfil_id, nombre } | null,
-- saludada (la he saludado este mes), me_saluda (me ha saludado) }. El coach: { coach: true, apuntados, parejas }
create or replace function public.comunidad_pareja() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_mes date := fbe_privado.comunidad_mes();
  p public.comunidad_parejas_mes;
  v_otra public.comunidad_parejas_mes;
begin
  if v_uid is null or not (public.es_coach() or public.comunidad_soy_miembro()) then return null; end if;
  perform fbe_privado.comunidad_parejas_sortear();
  if public.es_coach() then
    return jsonb_build_object('coach', true, 'mes', v_mes,
      'apuntados', (select count(*) from public.comunidad_pareja_apuntados a join fbe_privado.comunidad_dentro d on d.perfil_id = a.perfil_id),
      'parejas', (select count(*) / 2 from public.comunidad_parejas_mes k where k.mes = v_mes and k.pareja_id is not null));
  end if;
  select * into p from public.comunidad_parejas_mes k where k.mes = v_mes and k.perfil_id = v_uid;
  if p.pareja_id is not null then select * into v_otra from public.comunidad_parejas_mes k where k.mes = v_mes and k.perfil_id = p.pareja_id; end if;
  return jsonb_build_object(
    'apuntado', exists (select 1 from public.comunidad_pareja_apuntados a where a.perfil_id = v_uid),
    'mes', v_mes,
    'tengo', p.perfil_id is not null,
    'pareja', case when p.pareja_id is not null and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p.pareja_id)
                   then jsonb_build_object('perfil_id', p.pareja_id, 'nombre', fbe_privado.comunidad_nombre(p.pareja_id)) end,
    'saludada', p.saludo_en is not null,
    'me_saluda', v_otra.saludo_en is not null);
end $$;

-- Saludar a mi pareja del mes (un aviso, una vez al mes)
create or replace function public.comunidad_pareja_saludar() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_mes date := fbe_privado.comunidad_mes();
  p public.comunidad_parejas_mes;
begin
  select * into p from public.comunidad_parejas_mes k where k.mes = v_mes and k.perfil_id = v_uid;
  if p.pareja_id is null or not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = p.pareja_id) then raise exception 'Este mes no tienes pareja' using errcode = '22023'; end if;
  if p.saludo_en is not null then return; end if;
  update public.comunidad_parejas_mes set saludo_en = now() where mes = v_mes and perfil_id = v_uid;
  perform fbe_privado.notificar_seguro(p.pareja_id, 'comunidad', fbe_privado.comunidad_nombre(v_uid) || ', tu pareja del mes, te saluda 👋',
    'Entra en Equipo y salúdale tú también.', '#equipo', 'pareja-saludo-' || v_mes || '-' || v_uid);
end $$;

-- ---------------------------------------------------------------------
-- 2. La cápsula del tiempo (n.º 29)
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_capsulas (
  perfil_id       uuid not null references public.perfiles(id) on delete cascade,
  anio            smallint not null check (anio between 2026 and 2100),
  texto           text not null check (char_length(texto) between 3 and 1000 and public.texto_visible(texto)),
  creada_en       timestamptz not null default now(),
  actualizada_en  timestamptz not null default now(),
  primary key (perfil_id, anio)
);
alter table public.comunidad_capsulas enable row level security;   -- solo con sus funciones (cada uno, la suya)

-- Escribirla (o cambiarla) en enero o febrero, para el diciembre de ese año
create or replace function public.comunidad_capsula_poner(p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := fbe_privado.comunidad_hoy();
  v_t text := btrim(coalesce(p_texto, ''));
begin
  if auth.uid() is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if extract(month from v_hoy) > 2 then raise exception 'La cápsula se escribe en enero y febrero' using errcode = '22023'; end if;
  if char_length(v_t) not between 3 and 1000 then raise exception 'Tu mensaje, entre 3 y 1.000 letras' using errcode = '22023'; end if;
  insert into public.comunidad_capsulas (perfil_id, anio, texto) values (auth.uid(), extract(year from v_hoy)::smallint, v_t)
  on conflict (perfil_id, anio) do update set texto = excluded.texto, actualizada_en = now();
end $$;

-- La mía de este año: { anio, escribir (es enero o febrero), abierta (es diciembre), hay, texto (solo si se puede leer:
-- mientras se escribe o ya abierta), escrita_en }
create or replace function public.comunidad_capsula() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or public.es_coach() or not public.comunidad_soy_miembro() then null else (
    select jsonb_build_object('anio', extract(year from h.d)::integer, 'escribir', extract(month from h.d) <= 2, 'abierta', extract(month from h.d) = 12,
             'hay', c.perfil_id is not null,
             'texto', case when extract(month from h.d) <= 2 or extract(month from h.d) = 12 then c.texto end,
             'escrita_en', c.creada_en)
    from (select fbe_privado.comunidad_hoy() as d) h
    left join public.comunidad_capsulas c on c.perfil_id = auth.uid() and c.anio = extract(year from h.d)::smallint) end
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 150 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_150() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'pareja_del_mes_apuntado', exists (select 1 from public.comunidad_pareja_apuntados a where a.perfil_id = auth.uid()),
    'parejas_del_mes', coalesce((select jsonb_agg(jsonb_build_object('mes', p.mes, 'pareja', case when p.pareja_id is not null then fbe_privado.comunidad_nombre(p.pareja_id) end, 'saludaste', p.saludo_en) order by p.mes)
                                 from public.comunidad_parejas_mes p where p.perfil_id = auth.uid()), '[]'::jsonb),
    'capsulas_del_tiempo', coalesce((select jsonb_agg(jsonb_build_object('anio', c.anio, 'texto', c.texto, 'escrita', c.creada_en) order by c.anio)
                                     from public.comunidad_capsulas c where c.perfil_id = auth.uid()), '[]'::jsonb)
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 150
create or replace function public.comunidad_150() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 149)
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


insert into public.fbe_migraciones (numero) values (150)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
