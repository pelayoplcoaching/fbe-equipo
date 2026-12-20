-- =====================================================================
-- FBE Equipo, migración 151: la comunidad, tanda B2 (novena parte): entrenamos a la vez
--
-- Por qué (Pelayo, 19/12/2026: «Ponte con todas», la n.º 33 de «claude/propuesta-comunidad-50.md»; el 20/12 a las 10:38,
-- «ponte de momento con la uno», lo que queda de la comunidad):
--   Alguien del equipo dice «entreno a las 19:00» y abre un «a la vez»; quien quiere se suma. Mientras entrenan (desde un cuarto
--   de hora antes hasta tres horas después de la hora), cada uno ve en su sesión cuántas series llevan los demás (solo cuántas:
--   nunca kilos, repeticiones ni ejercicios) y puede «chocar» con alguien entre series (le sale en su sesión). Uno abierto por
--   persona a la vez; hasta ocho dentro. Al salir de la comunidad deja los «a la vez» en los que estaba; borrando lo suyo, también
--   los choques. «Descargar mis datos» lo lleva (comunidad_mis_datos_151).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 150 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 151 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 151 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 151;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 150) then  -- (2) la anterior
    raise exception 'Falta la migración 150 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Los «a la vez» y quién está dentro
-- ---------------------------------------------------------------------
create table if not exists public.comunidad_juntos (
  id          uuid primary key default gen_random_uuid(),
  creado_por  uuid not null references public.perfiles(id) on delete cascade,
  empieza_en  timestamptz not null,
  creado_en   timestamptz not null default now()
);
create index if not exists comunidad_juntos_empieza on public.comunidad_juntos (empieza_en);
alter table public.comunidad_juntos enable row level security;   -- solo con sus funciones

create table if not exists public.comunidad_juntos_miembros (
  sala_id    uuid not null references public.comunidad_juntos(id) on delete cascade,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  atleta_id  uuid references public.atletas(id) on delete cascade,
  unido_en   timestamptz not null default now(),
  primary key (sala_id, perfil_id)
);
create index if not exists comunidad_juntos_miembros_perfil on public.comunidad_juntos_miembros (perfil_id);
alter table public.comunidad_juntos_miembros enable row level security;

create table if not exists public.comunidad_juntos_choques (
  id       uuid primary key default gen_random_uuid(),
  sala_id  uuid not null references public.comunidad_juntos(id) on delete cascade,
  de       uuid not null references public.perfiles(id) on delete cascade,
  para     uuid not null references public.perfiles(id) on delete cascade,
  en       timestamptz not null default now(),
  check (de <> para)
);
create index if not exists comunidad_juntos_choques_para on public.comunidad_juntos_choques (para, en);
alter table public.comunidad_juntos_choques enable row level security;

-- ¿Está en marcha? (de un cuarto de hora antes a tres horas después de la hora)
create or replace function fbe_privado.comunidad_juntos_en_marcha(p_empieza timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select now() between p_empieza - interval '15 minutes' and p_empieza + interval '3 hours'
$$;

-- Abrir uno (un atleta de la comunidad): para hoy, desde hace media hora hasta dentro de doce; uno sin terminar por persona
create or replace function public.comunidad_juntos_crear(p_empieza timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  if p_empieza is null or p_empieza < now() - interval '30 minutes' or p_empieza > now() + interval '12 hours' then
    raise exception 'Una hora de ahora a dentro de doce horas' using errcode = '22023';
  end if;
  if exists (select 1 from public.comunidad_juntos j where j.creado_por = v_uid and j.empieza_en + interval '3 hours' > now()) then
    raise exception 'Ya tienes uno abierto: quítalo antes de abrir otro' using errcode = '22023';
  end if;
  -- (de paso, los de hace más de dos días se borran, con quién estaba y sus choques)
  delete from public.comunidad_juntos where empieza_en < now() - interval '2 days';
  insert into public.comunidad_juntos (creado_por, empieza_en) values (v_uid, p_empieza) returning id into v_id;
  insert into public.comunidad_juntos_miembros (sala_id, perfil_id, atleta_id) values (v_id, v_uid, public.mi_atleta_id());
  return v_id;
end $$;

-- Quitarlo: quien lo abrió (o el coach)
create or replace function public.comunidad_juntos_quitar(p_sala uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.comunidad_juntos j where j.id = p_sala and (j.creado_por = auth.uid() or public.es_coach());
  if not found then raise exception 'Ese no lo has abierto tú' using errcode = '42501'; end if;
end $$;

-- Sumarse (o salir): hasta ocho dentro, antes de que termine
create or replace function public.comunidad_juntos_unirme(p_sala uuid, p_si boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); j public.comunidad_juntos;
begin
  if v_uid is null or public.es_coach() or not public.comunidad_soy_miembro() then raise exception 'Para esto tienes que estar en la comunidad' using errcode = '42501'; end if;
  select * into j from public.comunidad_juntos k where k.id = p_sala and k.empieza_en + interval '3 hours' > now();
  if not found or not exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = j.creado_por) or fbe_privado.comunidad_hay_bloqueo(v_uid, j.creado_por) then
    raise exception 'Ese ya no está' using errcode = '22023';
  end if;
  if not coalesce(p_si, true) then
    if j.creado_por = v_uid then raise exception 'Es tuyo: si no vas, quítalo' using errcode = '22023'; end if;
    delete from public.comunidad_juntos_miembros where sala_id = p_sala and perfil_id = v_uid;
    return;
  end if;
  if (select count(*) from public.comunidad_juntos_miembros m where m.sala_id = p_sala) >= 8 then raise exception 'Ya son ocho: está completo' using errcode = '22023'; end if;
  insert into public.comunidad_juntos_miembros (sala_id, perfil_id, atleta_id) values (p_sala, v_uid, public.mi_atleta_id()) on conflict do nothing;
end $$;

-- Los de hoy que se ven (los que no han terminado), con quién está dentro y, si está en marcha, cuántas series lleva cada uno
-- desde que empezó (solo cuántas): [{ id, creado_por, nombre, empieza_en, en_marcha, mio, dentro, miembros: [{ perfil_id,
-- nombre, yo, series }] }]
create or replace function public.comunidad_juntos()
returns table (id uuid, creado_por uuid, nombre text, empieza_en timestamptz, en_marcha boolean, mio boolean, dentro boolean, miembros jsonb)
language sql stable security definer set search_path = '' as $$
  select j.id, j.creado_por, fbe_privado.comunidad_nombre(j.creado_por), j.empieza_en, fbe_privado.comunidad_juntos_en_marcha(j.empieza_en),
         j.creado_por = auth.uid(),
         exists (select 1 from public.comunidad_juntos_miembros m where m.sala_id = j.id and m.perfil_id = auth.uid()),
         coalesce((select jsonb_agg(jsonb_build_object('perfil_id', m.perfil_id, 'nombre', fbe_privado.comunidad_nombre(m.perfil_id), 'yo', m.perfil_id = auth.uid(),
                                                       'series', case when fbe_privado.comunidad_juntos_en_marcha(j.empieza_en) then
                                                         (select count(*) from public.series s where s.atleta_id = m.atleta_id
                                                            and s.registrada_en >= greatest(j.empieza_en - interval '15 minutes', m.unido_en - interval '15 minutes')
                                                            and s.registrada_en <= j.empieza_en + interval '3 hours') end) order by m.unido_en)
                   from public.comunidad_juntos_miembros m
                   where m.sala_id = j.id and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = m.perfil_id)
                     and (public.es_coach() or not fbe_privado.comunidad_hay_bloqueo(auth.uid(), m.perfil_id))), '[]'::jsonb)
  from public.comunidad_juntos j
  where auth.uid() is not null and (public.es_coach() or public.comunidad_soy_miembro())
    and j.empieza_en + interval '3 hours' > now() and j.empieza_en < now() + interval '13 hours'
    and exists (select 1 from fbe_privado.comunidad_dentro d where d.perfil_id = j.creado_por)
    and (public.es_coach() or not fbe_privado.comunidad_hay_bloqueo(auth.uid(), j.creado_por))
  order by j.empieza_en
$$;

-- ---------------------------------------------------------------------
-- 2. Chocar entre series
-- ---------------------------------------------------------------------
-- Chocar con alguien del mismo «a la vez», mientras está en marcha (una vez por minuto a la misma persona)
create or replace function public.comunidad_juntos_chocar(p_sala uuid, p_para uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); j public.comunidad_juntos;
begin
  select * into j from public.comunidad_juntos k where k.id = p_sala;
  if not found or not fbe_privado.comunidad_juntos_en_marcha(j.empieza_en) then raise exception 'Ahora no está en marcha' using errcode = '22023'; end if;
  if not exists (select 1 from public.comunidad_juntos_miembros m where m.sala_id = p_sala and m.perfil_id = v_uid)
     or not exists (select 1 from public.comunidad_juntos_miembros m where m.sala_id = p_sala and m.perfil_id = p_para)
     or p_para = v_uid or fbe_privado.comunidad_hay_bloqueo(v_uid, p_para) then
    raise exception 'Solo con alguien que entrena contigo ahora' using errcode = '22023';
  end if;
  if exists (select 1 from public.comunidad_juntos_choques c where c.sala_id = p_sala and c.de = v_uid and c.para = p_para and c.en > now() - interval '1 minute') then return; end if;
  insert into public.comunidad_juntos_choques (sala_id, de, para) values (p_sala, v_uid, p_para);
end $$;

-- Los choques que me han llegado desde un momento (para enseñarlos en la sesión): [{ id, nombre, en }]
create or replace function public.comunidad_juntos_choques_mios(p_desde timestamptz)
returns table (id uuid, nombre text, en timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, fbe_privado.comunidad_nombre(c.de), c.en
  from public.comunidad_juntos_choques c
  where c.para = auth.uid() and c.en > greatest(coalesce(p_desde, now() - interval '10 minutes'), now() - interval '3 hours')
    and not fbe_privado.comunidad_hay_bloqueo(c.de, c.para)
  order by c.en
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
    update public.comunidad_eventos set cancelado_en = coalesce(cancelado_en, now()) where creado_por = v_uid and empieza_en > now();
    delete from public.comunidad_eventos where creado_por = v_uid;   -- el aviso de que se cancela ya ha salido
    delete from public.comunidad_comentarios where autor_id = v_uid;
    delete from public.comunidad_posts where autor_id = v_uid;
  end if;
  return v_fotos;
end $$;

-- Lo de la 151 de cada uno, para juntarlo con comunidad_mis_datos() en «Descargar mis datos»
create or replace function public.comunidad_mis_datos_151() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'a_la_vez', coalesce((select jsonb_agg(jsonb_build_object('a_las', j.empieza_en, 'lo_abriste', j.creado_por = auth.uid(), 'te_sumaste', m.unido_en) order by j.empieza_en)
                          from public.comunidad_juntos_miembros m join public.comunidad_juntos j on j.id = m.sala_id where m.perfil_id = auth.uid()), '[]'::jsonb),
    'choques_dados', (select count(*) from public.comunidad_juntos_choques c where c.de = auth.uid()),
    'choques_recibidos', (select count(*) from public.comunidad_juntos_choques c where c.para = auth.uid())
  ) end
$$;

-- La app la llama para saber que la base ya tiene la 151
create or replace function public.comunidad_151() returns boolean language sql immutable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 150)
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


insert into public.fbe_migraciones (numero) values (151)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
