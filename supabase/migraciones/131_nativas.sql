-- =====================================================================
-- FBE Equipo, migración 131: lo nativo de la app de iPhone que necesita la base (14/12/2026)
--
-- Qué hace:
--   1. (nativas 7) «La sesión de hoy en la pantalla bloqueada»: cada iPhone puede guardar, junto a su token de avisos, el
--      de la tarjeta en vivo de la app (suscripciones_push.vivo_token, con registrar_vivo_push). Con él, el recordatorio
--      de la sesión de hoy pone esa tarjeta en la pantalla bloqueada (la función enviar-notificaciones). La cola de avisos
--      (notificaciones_por_enviar) lo devuelve con cada iPhone; por lo demás, igual que en la 010. Y sesiones_hoy_de da,
--      para los avisos de la sesión de hoy y del plan, las sesiones que le quedan hoy a cada atleta: con ellas, su widget
--      Hoy se pone al día al llegar el aviso, sin abrir la app.
--   2. (nativas 10 y 12) De Salud, el VO2max del Apple Watch y, solo para quien lo activa en la app, el día del ciclo
--      (salud_diaria.vo2max y ciclo_dia; salud_recibir los guarda y salud_diaria_de los devuelve, igual que en la 051 con
--      eso añadido). ciclo_olvidar() borra los días del ciclo de quien lo desactiva.
--   3. El ánimo de la semana en el check-in (checkins.animo, de 1 a 5).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 130 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: la tarjeta de hoy no sale, Salud manda lo de siempre y el
-- check-in guarda todo menos el ánimo.
-- Después, volver a desplegar las funciones enviar-notificaciones e integraciones.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 131 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 131 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 131;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 130) then  -- (2) la anterior
    raise exception 'Falta la migración 130 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La tarjeta de la sesión de hoy en la pantalla bloqueada
-- ---------------------------------------------------------------------
alter table public.suscripciones_push add column if not exists vivo_token text;
alter table public.suscripciones_push drop constraint if exists suscripciones_push_vivo_valido;
alter table public.suscripciones_push add constraint suscripciones_push_vivo_valido check (
  vivo_token is null or (endpoint like 'apns:%' and vivo_token ~ '^[0-9a-f]{64,255}$')
);
comment on column public.suscripciones_push.vivo_token is '(131) El token de la tarjeta en vivo de la app de iPhone: con él, el recordatorio de la sesión de hoy pone la tarjeta en la pantalla bloqueada.';

-- p_iphone: el token de avisos de este iPhone (el de registrar_iphone_push); p_token: el de la tarjeta (null: quitarla)
create or replace function public.registrar_vivo_push(p_iphone text, p_token text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_token text := nullif(lower(btrim(coalesce(p_token, ''))), '');
  n int;
begin
  if v_uid is null then raise exception 'Hace falta entrar en la app' using errcode = '42501'; end if;
  if v_token is not null and v_token !~ '^[0-9a-f]{64,255}$' then
    raise exception 'Ese no es un token de la pantalla bloqueada' using errcode = '22023';
  end if;
  update public.suscripciones_push set vivo_token = v_token
  where usuario_id = v_uid and endpoint = 'apns:' || lower(btrim(coalesce(p_iphone, '')));
  get diagnostics n = row_count;
  return n > 0;
end $$;
comment on function public.registrar_vivo_push(text, text) is '(131) Guarda (o quita) el token de la tarjeta en vivo de un iPhone de la propia cuenta.';

-- La cola de avisos, con el token de la tarjeta de cada iPhone (lo demás, igual que en la 010)
create or replace function public.notificaciones_por_enviar(p_limite integer default 100, p_email boolean default false)
returns table (id uuid, usuario_id uuid, tipo text, titulo text, cuerpo text, url text, caduca_en timestamptz,
               intentos smallint, email text, suscripciones jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform fbe_privado.solo_servidor();
  delete from public.notificaciones n
  where n.creado_en < now() - interval '30 days' and n.estado in ('enviada', 'caducada', 'fallida');
  update public.notificaciones n set estado = 'caducada'
  where n.caduca_en < now()
    and (n.estado = 'pendiente' or (n.estado = 'enviando' and n.tomada_en < now() - interval '10 minutes'));
  return query
  with candidatas as (
    select n.id from public.notificaciones n
    left join public.preferencias_notificaciones p on p.usuario_id = n.usuario_id
    where ((n.estado = 'pendiente' and n.enviar_desde <= now())
           or (n.estado = 'enviando' and n.tomada_en < now() - interval '10 minutes'))
      and n.intentos < 5
      and (exists (select 1 from public.suscripciones_push s where s.usuario_id = n.usuario_id)
           or (p_email and coalesce(p.email, false)
               and not exists (select 1 from public.notificaciones x
                               where x.usuario_id = n.usuario_id and x.canal = 'email' and x.enviada_en > now() - interval '1 hour')))
    order by n.enviar_desde
    limit greatest(1, least(coalesce(p_limite, 100), 500))
    for update of n skip locked
  ), tomadas as (
    update public.notificaciones n set estado = 'enviando', tomada_en = now(), intentos = n.intentos + 1
    from candidatas c where n.id = c.id
    returning n.id, n.usuario_id, n.tipo, n.titulo, n.cuerpo, n.url, n.caduca_en, n.intentos
  )
  select t.id, t.usuario_id, t.tipo, t.titulo, t.cuerpo, t.url, t.caduca_en, t.intentos,
         case when p_email and coalesce(p.email, false) and u.email_confirmed_at is not null then u.email::text end,
         coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                                                       'vapid', s.vapid, 'fallos', s.fallos, 'vivo', s.vivo_token)
                                    order by s.creada_en)
                   from public.suscripciones_push s where s.usuario_id = t.usuario_id), '[]'::jsonb)
  from tomadas t
  left join public.preferencias_notificaciones p on p.usuario_id = t.usuario_id
  left join auth.users u on u.id = t.usuario_id;
end $$;

-- (14/12/2026, «según tu criterio») Las sesiones que les quedan hoy a estas cuentas de atleta ({ cuenta: { f, s: [nombres] } };
-- sin sesión pendiente hoy, la cuenta no sale). La función de los avisos lo pide para los de la sesión de hoy y del plan, y
-- con ello el widget Hoy del atleta se pone al día al llegar el aviso, sin abrir la app (FBEAvisos). Solo el servidor.
create or replace function public.sesiones_hoy_de(p_cuentas uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
begin
  perform fbe_privado.solo_servidor();
  return coalesce((
    select jsonb_object_agg(y.perfil_id, jsonb_build_object('f', v_hoy, 's', y.s))
    from (select x.perfil_id, (array_agg(x.nombre order by x.ini, x.orden))[1:6] as s
          from (select a.perfil_id, s.nombre, w.fecha_inicio as ini, s.orden
                from public.atletas a
                join public.bloques b on b.atleta_id = a.id and not b.es_plantilla and b.estado not in ('cancelado', 'finalizado')
                join public.semanas w on w.bloque_id = b.id and w.programacion = 'programada'
                join public.sesiones s on s.semana_id = w.id and s.dia_previsto = v_hoy and not s.completada
                where a.perfil_id = any (coalesce(p_cuentas, '{}'::uuid[])) and a.estado = 'activo' and a.entrenamiento
                  and not fbe_privado.esencial_de_viaje(a.id, v_hoy) and not fbe_privado.esencial_tope(a.id, v_hoy)) x
          group by x.perfil_id) y
  ), '{}'::jsonb);
end $$;
comment on function public.sesiones_hoy_de(uuid[]) is '(131) Las sesiones que les quedan hoy a esas cuentas de atleta, para su widget Hoy. Solo el servidor.';

-- ---------------------------------------------------------------------
-- 2. El VO2max y el día del ciclo, de Salud
-- ---------------------------------------------------------------------
alter table public.salud_diaria add column if not exists vo2max numeric(4,1);
alter table public.salud_diaria add column if not exists ciclo_dia smallint;
alter table public.salud_diaria drop constraint if exists salud_diaria_nativas;
alter table public.salud_diaria add constraint salud_diaria_nativas check (
  (vo2max is null or vo2max between 10 and 90) and (ciclo_dia is null or ciclo_dia between 1 and 60)
);

create or replace function public.salud_recibir(p_enlace text, p_dias jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  d jsonb; v_fecha date; v_pasos int; v_sueno int; v_fc int; v_hrv numeric; v_peso numeric; v_vo2 numeric; v_ciclo int;
  n_dias int := 0; n_habitos int := 0; n_pesos int := 0; n int;
  v_hab_pasos uuid; v_hab_sueno uuid; v_prev numeric;
begin
  if coalesce(p_enlace, '') !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'error', 'enlace'); end if;
  -- (for update: si a la vez se retira el consentimiento, uno espera al otro; el que espera ya no encuentra la clave)
  select atleta_id into v_atleta from public.integraciones where salud_huella = fbe_privado.huella(p_enlace) for update;
  if v_atleta is null then return jsonb_build_object('ok', false, 'error', 'enlace'); end if;
  if exists (select 1 from public.atletas where id = v_atleta and estado = 'baja') then return jsonb_build_object('ok', false, 'error', 'baja'); end if;
  if not exists (select 1 from public.atletas a join public.consentimientos c on c.perfil_id = a.perfil_id
                 where a.id = v_atleta and c.tipo = 'datos_salud' and c.revocado_en is null) then
    return jsonb_build_object('ok', false, 'error', 'consentimiento');
  end if;
  if p_dias is null or jsonb_typeof(p_dias) <> 'array' or jsonb_array_length(p_dias) = 0 then return jsonb_build_object('ok', false, 'error', 'datos'); end if;
  if jsonb_array_length(p_dias) > 31 then return jsonb_build_object('ok', false, 'error', 'demasiados'); end if;

  -- Sus hábitos de pasos y de sueño (los activos, de número)
  select h.id into v_hab_pasos from public.habitos h
    where h.atleta_id = v_atleta and h.activo and h.tipo = 'numero' and (lower(coalesce(h.unidad, '')) = 'pasos' or h.icono = 'pasos')
    order by h.orden, h.creado_en limit 1;
  select h.id into v_hab_sueno from public.habitos h
    where h.atleta_id = v_atleta and h.activo and h.tipo = 'numero' and h.icono = 'sueno' and lower(coalesce(h.unidad, '')) in ('h', 'horas', 'hora')
    order by h.orden, h.creado_en limit 1;

  for d in select * from jsonb_array_elements(p_dias) loop
    continue when jsonb_typeof(d) <> 'object';
    begin v_fecha := (d ->> 'fecha')::date; exception when others then v_fecha := null; end;
    continue when v_fecha is null or v_fecha < v_hoy - 60 or v_fecha > v_hoy + 1;
    begin v_pasos := round((d ->> 'pasos')::numeric); exception when others then v_pasos := null; end;
    begin v_sueno := round((d ->> 'sueno_min')::numeric); exception when others then v_sueno := null; end;
    begin v_fc := round((d ->> 'fc_reposo')::numeric); exception when others then v_fc := null; end;
    begin v_hrv := round((d ->> 'hrv')::numeric, 1); exception when others then v_hrv := null; end;
    begin v_peso := round((d ->> 'peso_kg')::numeric, 2); exception when others then v_peso := null; end;
    -- (131) el VO2max del Apple Watch y el día del ciclo (este, solo si la persona lo activa en la app)
    begin v_vo2 := round((d ->> 'vo2max')::numeric, 1); exception when others then v_vo2 := null; end;
    begin v_ciclo := round((d ->> 'ciclo_dia')::numeric); exception when others then v_ciclo := null; end;
    if v_pasos not between 0 and 100000 then v_pasos := null; end if;
    if v_sueno not between 1 and 1080 then v_sueno := null; end if;
    if v_fc not between 25 and 150 then v_fc := null; end if;
    if v_hrv not between 1 and 300 then v_hrv := null; end if;
    if v_peso not between 25 and 350 then v_peso := null; end if;
    if v_vo2 not between 10 and 90 then v_vo2 := null; end if;
    if v_ciclo not between 1 and 60 then v_ciclo := null; end if;
    continue when v_pasos is null and v_sueno is null and v_fc is null and v_hrv is null and v_peso is null and v_vo2 is null and v_ciclo is null;

    insert into public.salud_diaria as s (atleta_id, fecha, pasos, sueno_min, fc_reposo, hrv, peso_kg, vo2max, ciclo_dia)
      values (v_atleta, v_fecha, v_pasos, v_sueno, v_fc, v_hrv, v_peso, v_vo2, v_ciclo)
    on conflict (atleta_id, fecha) do update set
      -- los pasos de un día solo suben (un envío a media tarde y otro por la noche); lo demás, lo último que llega
      pasos = greatest(s.pasos, excluded.pasos), sueno_min = coalesce(excluded.sueno_min, s.sueno_min),
      fc_reposo = coalesce(excluded.fc_reposo, s.fc_reposo), hrv = coalesce(excluded.hrv, s.hrv),
      peso_kg = coalesce(excluded.peso_kg, s.peso_kg), vo2max = coalesce(excluded.vo2max, s.vo2max),
      ciclo_dia = coalesce(excluded.ciclo_dia, s.ciclo_dia), actualizado_en = now();
    n_dias := n_dias + 1;

    -- Los pasos, en su hábito de pasos (sin bajar lo que ya apuntó)
    if v_pasos is not null and v_hab_pasos is not null and v_fecha <= v_hoy then
      select valor into v_prev from public.registros_habito where habito_id = v_hab_pasos and fecha = v_fecha;
      insert into public.registros_habito as r (habito_id, atleta_id, fecha, valor) values (v_hab_pasos, v_atleta, v_fecha, v_pasos)
      on conflict (habito_id, fecha) do update set valor = greatest(r.valor, excluded.valor) where r.valor < excluded.valor;
      get diagnostics n = row_count; n_habitos := n_habitos + n;
      -- (se apunta la copia con lo que había antes; si ya había una copia, se queda su «antes», el de él)
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'pasos', v_hab_pasos, v_fecha, v_prev, v_pasos)
        -- (su «antes» se queda, salvo que él haya cambiado o borrado el día desde la última copia, o cambie el hábito)
        on conflict (atleta_id, tipo, fecha) do update set
          valor_previo = case when public.salud_copias.valor_puesto is distinct from v_prev or public.salud_copias.habito_id is distinct from excluded.habito_id
                              then excluded.valor_previo else public.salud_copias.valor_previo end,
          valor_puesto = excluded.valor_puesto, habito_id = excluded.habito_id;
      end if;
    end if;
    -- Las horas de sueño, en su hábito de sueño si ese día no las apuntó él
    if v_sueno is not null and v_hab_sueno is not null and v_fecha <= v_hoy then
      insert into public.registros_habito (habito_id, atleta_id, fecha, valor) values (v_hab_sueno, v_atleta, v_fecha, round(v_sueno / 60.0, 1))
      on conflict (habito_id, fecha) do nothing;
      get diagnostics n = row_count; n_habitos := n_habitos + n;
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'sueno', v_hab_sueno, v_fecha, null, round(v_sueno / 60.0, 1))
        on conflict (atleta_id, tipo, fecha) do update set valor_puesto = excluded.valor_puesto, habito_id = excluded.habito_id, valor_previo = null;
      end if;
    end if;
    -- El peso, en sus pesos si ese día no hay otro
    if v_peso is not null and v_fecha <= v_hoy then
      insert into public.pesos (atleta_id, fecha, kg, notas) values (v_atleta, v_fecha, v_peso, 'Desde Salud')
      on conflict (atleta_id, fecha) do nothing;
      get diagnostics n = row_count; n_pesos := n_pesos + n;
      if n > 0 then
        insert into public.salud_copias (atleta_id, tipo, habito_id, fecha, valor_previo, valor_puesto) values (v_atleta, 'peso', null, v_fecha, null, v_peso)
        on conflict (atleta_id, tipo, fecha) do update set valor_puesto = excluded.valor_puesto;
      end if;
    end if;
  end loop;

  update public.integraciones set salud_ultimo = now() where atleta_id = v_atleta;
  return jsonb_build_object('ok', true, 'dias', n_dias, 'habitos', n_habitos, 'pesos', n_pesos);
end $$;

create or replace function public.salud_diaria_de(p_atleta uuid, p_desde date default null, p_hasta date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_desde date := coalesce(p_desde, (now() at time zone 'Europe/Madrid')::date - 13);
        v_hasta date := coalesce(p_hasta, (now() at time zone 'Europe/Madrid')::date + 1);
        i public.integraciones;
begin
  if p_atleta is null or not (public.es_coach() or p_atleta = public.mi_atleta_id()) then
    return jsonb_build_object('conectada', false, 'ultimo', null, 'dias', '[]'::jsonb);
  end if;
  -- (sin tope: un día por fila; la descarga de sus datos pide todo)
  select * into i from public.integraciones where atleta_id = p_atleta;
  return jsonb_build_object('conectada', coalesce(i.salud_huella is not null, false), 'ultimo', i.salud_ultimo,
    'dias', coalesce((select jsonb_agg(jsonb_build_object('fecha', s.fecha, 'pasos', s.pasos, 'sueno_min', s.sueno_min, 'fc_reposo', s.fc_reposo,
                       'hrv', s.hrv, 'peso_kg', s.peso_kg, 'vo2max', s.vo2max, 'ciclo_dia', s.ciclo_dia) order by s.fecha desc)
                     from public.salud_diaria s where s.atleta_id = p_atleta and s.fecha between v_desde and v_hasta), '[]'::jsonb));
end $$;

-- Quien desactiva «Tu ciclo» en la app: sus días del ciclo se borran (lo demás de Salud se queda)
create or replace function public.ciclo_olvidar() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_atleta uuid := public.mi_atleta_id(); n int;
begin
  if v_atleta is null then return 0; end if;
  update public.salud_diaria set ciclo_dia = null where atleta_id = v_atleta and ciclo_dia is not null;
  get diagnostics n = row_count;
  return n;
end $$;
comment on function public.ciclo_olvidar() is '(131) Borra los días del ciclo de quien lo desactiva en la app.';

-- ---------------------------------------------------------------------
-- 3. El ánimo del check-in (de 1 a 5; con la app de iPhone, si lo activa, también va a su Salud)
-- ---------------------------------------------------------------------
alter table public.checkins add column if not exists animo smallint;
alter table public.checkins drop constraint if exists checkins_animo_valido;
alter table public.checkins add constraint checkins_animo_valido check (animo is null or animo between 1 and 5);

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
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (131)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
