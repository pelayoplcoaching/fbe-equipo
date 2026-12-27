-- =====================================================================
-- FBE Equipo, migración 158: FBE Esencial para dos y para regalar
--
-- Por qué (Pelayo, 27/12/2026, 16:48: «13a 14a», en el formulario de las seis mejoras de FBE Esencial; doc del proyecto
-- «claude/esencial-seis-estado.md»):
--   * El plan para dos: una suscripción de la web (Stripe) con dos cuentas. Quien paga invita desde la app a la otra persona
--     (esencial_dos_invitar: su ficha y su código); la segunda sigue a la suscripción: si se pausa, se pausa; si se da de baja,
--     también; si cambia de nivel, cambia. Cuando las dos están dentro, la app les crea una racha compartida (esencial_dos).
--     Cualquiera de las dos puede separarse (esencial_dos_separar).
--   * El regalo: 3 o 12 meses, un pago único que no se renueva. regalo_aplicar() (la función stripe-esencial, con el pago) crea la
--     ficha y el código, que vale 12 meses; al entrar con él (el disparador de la ficha), empieza el lunes siguiente y se apunta
--     hasta cuándo dura. Al acabar, si no se ha suscrito, su ficha pasa a baja (regalo_caducar, una vez al día). Si se devuelve el
--     dinero, regalo_anular().
--   * Quien ya tiene su ficha de FBE Esencial (de antes, o con su propia suscripción) puede usar un código de los dos casos en su
--     cuenta de siempre, con su historial: esencial_usar_codigo.
--   * stripe_aplicar y apple_aplicar: una baja o un impago ya no cierran la ficha de quien tiene otra cosa pagada (un regalo en
--     marcha, el plan para dos de otra persona o la otra tienda). Lo demás de las dos, igual, letra por letra.
--   * A quien entra con un código y su ficha no tiene correo (los dos casos de arriba), se le pone el de su cuenta: así, si después
--     se suscribe en la web con ese correo, es la misma persona.
--   * 17 funciones de las que solo dicen «sí, esta base tiene lo de la N» quedan con su search_path fijo (aviso de Supabase del
--     21/12/2026: sin riesgo práctico, y así no sale).
--   * esencial_158(): dice «sí»; la app la llama para saber que la base ya tiene esto.
-- Para quien no tiene un plan para dos ni un regalo no cambia nada.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 157 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Después, volver a desplegar la función stripe-esencial.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 158 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 158 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 158;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 157) then  -- (2) la anterior
    raise exception 'Falta la migración 157 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Lo común: un código de invitación, la otra suscripción que pueda tener y el correo de su cuenta
-- ---------------------------------------------------------------------
-- Un código nuevo para esa ficha (los de antes dejan de valer), hasta el final del día p_caduca
create or replace function fbe_privado.codigo_para(p_atleta uuid, p_caduca date) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- (como crear_invitacion)
  b bytea := uuid_send(gen_random_uuid());
  pos int[] := array[0,1,2,3,4,5,9,10,11,12];
  crudo text := '';
  codigo text;
  i int;
begin
  foreach i in array pos loop crudo := crudo || substr(alfabeto, get_byte(b, i) % 32 + 1, 1); end loop;
  codigo := 'FBE-' || substr(crudo, 1, 5) || '-' || substr(crudo, 6, 5);
  update public.invitaciones set caduca_en = now() where atleta_id = p_atleta and usada_en is null and caduca_en > now();
  insert into public.invitaciones (atleta_id, codigo_hash, caduca_en)
    values (p_atleta, encode(sha256(convert_to(public.canon_codigo(codigo), 'UTF8')), 'hex'), (p_caduca + 1)::timestamp at time zone 'Europe/Madrid');
  return codigo;
end $$;

-- ---------------------------------------------------------------------
-- 2. El plan para dos
-- ---------------------------------------------------------------------
alter table public.stripe_suscripciones add column if not exists plan text not null default 'uno';
alter table public.stripe_suscripciones drop constraint if exists stripe_suscripciones_plan_check;
alter table public.stripe_suscripciones add constraint stripe_suscripciones_plan_check check (plan in ('uno', 'dos'));
alter table public.stripe_suscripciones add column if not exists segunda_id uuid references public.atletas(id) on delete set null;
alter table public.stripe_suscripciones add column if not exists racha_en timestamptz;
create index if not exists stripe_suscripciones_segunda on public.stripe_suscripciones (segunda_id) where segunda_id is not null;
comment on column public.stripe_suscripciones.segunda_id is '(158) En el plan para dos, la ficha de la segunda persona: sigue el estado y el nivel de esta suscripción.';

-- El regalo (3), aquí la tabla: hace falta para saber si a alguien le queda otra cosa pagada
create table if not exists public.regalos (
  id               uuid primary key default gen_random_uuid(),
  sesion           text not null unique check (sesion ~ '^cs_[A-Za-z0-9_]{6,120}$'),
  pago             text check (pago ~ '^pi_[A-Za-z0-9_]{6,120}$'),
  meses            smallint not null check (meses in (3, 12)),
  comprador_email  text check (char_length(comprador_email) <= 254),
  comprador_nombre text check (char_length(comprador_nombre) <= 120),
  para             text check (char_length(para) <= 60),
  atleta_id        uuid references public.atletas(id) on delete set null,
  enviado_en       timestamptz,
  canjeado_en      timestamptz,
  inicio           date,
  hasta            date,
  acabado_en       timestamptz,
  devuelto_en      timestamptz,
  creado_en        timestamptz not null default now()
);
create index if not exists regalos_atleta on public.regalos (atleta_id);
comment on table public.regalos is '(158) FBE Esencial de regalo (3 o 12 meses, pago único en la web): la escribe la función stripe-esencial. El código no se guarda en claro.';
alter table public.regalos enable row level security;
drop policy if exists coach_ver on public.regalos;
create policy coach_ver on public.regalos for select to authenticated using (public.es_coach());

-- ¿Le queda algo pagado, además de la suscripción p_sin? (la suya, una para dos, Apple o un regalo en marcha)
create or replace function fbe_privado.esencial_pagado(p_atleta uuid, p_sin text default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stripe_suscripciones s where (s.atleta_id = p_atleta or (s.segunda_id = p_atleta and s.plan = 'dos')) and s.id is distinct from p_sin and s.estado in ('activa', 'impago'))
      or exists (select 1 from public.apple_suscripciones a join public.atletas t on t.perfil_id = a.usuario_id
                  where t.id = p_atleta and a.estado in ('activa', 'en_gracia') and (a.caduca_en is null or a.caduca_en > now()))
      or exists (select 1 from public.regalos r where r.atleta_id = p_atleta and r.canjeado_en is not null and r.devuelto_en is null and r.acabado_en is null
                  and r.hasta > (now() at time zone 'Europe/Madrid')::date);
$$;

-- (137) lo que dice Stripe de una suscripción: igual, con el plan (uno o dos) y sin cerrar a quien tiene otra cosa pagada
create or replace function public.stripe_aplicar(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_sub     text := p ->> 'sub';
  v_email   text := lower(nullif(btrim(coalesce(p ->> 'email', '')), ''));
  v_nombre  text := nullif(left(regexp_replace(btrim(coalesce(p ->> 'nombre', '')), '\s+', ' ', 'g'), 120), '');
  v_nivel   text := case p ->> 'nivel' when 'nut' then 'nutricion' when 'nutricion' then 'nutricion'
                                       when 'ent' then 'entrenamiento' when 'entrenamiento' then 'entrenamiento' else null end;
  v_pago    text := case p ->> 'pago' when 'm' then 'mensual' when 'mensual' then 'mensual' when 'a' then 'anual' when 'anual' then 'anual' else null end;
  v_plan    text := case when p ->> 'plan' in ('uno', 'dos') then p ->> 'plan' else null end;  -- (158)
  v_est_s   text := nullif(left(coalesce(p ->> 'estado_stripe', ''), 40), '');
  v_evento  timestamptz := coalesce((p ->> 'evento')::timestamptz, now());
  v_inicio  date := case when coalesce(p ->> 'inicio', '') ~ '^\d{4}-\d{2}-\d{2}$' then (p ->> 'inicio')::date else null end;
  v_fin     timestamptz := (p ->> 'fin_periodo')::timestamptz;
  v_cliente text := case when coalesce(p ->> 'cliente', '') ~ '^cus_[A-Za-z0-9]{6,80}$' then p ->> 'cliente' else null end;
  v_hoy     date := (now() at time zone 'Europe/Madrid')::date;
  v_f       public.stripe_suscripciones;
  v_at      public.atletas;
  v_nueva   boolean := false;
  v_codigo  text;
  v_caduca  date;
  alfabeto  constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- (como crear_invitacion)
  b         bytea;
  pos       int[] := array[0,1,2,3,4,5,9,10,11,12];
  crudo     text := '';
  i         int;
begin
  if v_sub is null or v_sub !~ '^sub_[A-Za-z0-9]{6,80}$' then return jsonb_build_object('ok', false, 'error', 'sub'); end if;
  if v_email is not null and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254) then v_email := null; end if;

  insert into public.stripe_suscripciones (id) values (v_sub) on conflict (id) do nothing;
  select * into v_f from public.stripe_suscripciones where id = v_sub for update;
  -- Los datos, siempre; el estado, solo si el aviso es más nuevo que el último
  update public.stripe_suscripciones s set
    cliente = coalesce(v_cliente, s.cliente), email = coalesce(v_email, s.email), nombre = coalesce(v_nombre, s.nombre),
    nivel = coalesce(v_nivel, s.nivel), pago = coalesce(v_pago, s.pago), plan = coalesce(v_plan, s.plan), inicio = coalesce(s.inicio, v_inicio),
    estado = case when v_est_s is not null and (s.evento_en is null or v_evento >= s.evento_en)
                  then case v_est_s when 'active' then 'activa' when 'trialing' then 'activa' when 'past_due' then 'impago'
                                    when 'unpaid' then 'impago' when 'canceled' then 'baja' when 'incomplete_expired' then 'baja'
                                    else s.estado end
                  when v_est_s is null and s.estado = 'pendiente' then 'activa'   -- (el pago hecho: la reserva vale)
                  else s.estado end,
    estado_stripe = case when v_est_s is not null and (s.evento_en is null or v_evento >= s.evento_en) then v_est_s else s.estado_stripe end,
    fin_periodo = case when v_est_s is not null and (s.evento_en is null or v_evento >= s.evento_en) then coalesce(v_fin, s.fin_periodo) else s.fin_periodo end,
    baja_al_final = case when v_est_s is not null and (s.evento_en is null or v_evento >= s.evento_en) then coalesce((p ->> 'baja_al_final')::boolean, s.baja_al_final) else s.baja_al_final end,
    evento_en = case when v_est_s is not null and (s.evento_en is null or v_evento >= s.evento_en) then v_evento else s.evento_en end,
    actualizada_en = now()
  where s.id = v_sub returning * into v_f;

  -- Su ficha: la ya enlazada o, si no, la de su correo (antes la de FBE Esencial)
  if v_f.atleta_id is not null then select * into v_at from public.atletas where id = v_f.atleta_id; end if;
  if v_at.id is null and v_f.email is not null then
    select * into v_at from public.atletas where lower(btrim(email)) = v_f.email
     order by (modalidad = 'por_su_cuenta') desc, (estado <> 'baja') desc, creado_en desc limit 1;
  end if;
  if v_at.id is not null and v_at.modalidad <> 'por_su_cuenta' then
    return jsonb_build_object('ok', true, 'seguimiento', true, 'estado', v_f.estado);  -- (su asesoría no se toca)
  end if;
  if v_f.estado = 'pendiente' then return jsonb_build_object('ok', true, 'estado', v_f.estado, 'atleta', v_at.id); end if;

  if v_f.estado = 'activa' then
    if v_at.id is null then
      if v_f.email is null then return jsonb_build_object('ok', true, 'estado', v_f.estado, 'sin_correo', true); end if;
      insert into public.atletas (nombre, email, estado, nivel, nutricion, objetivo, modalidad, esencial_inicio, esencial_stripe)
      values (coalesce(v_f.nombre, initcap(split_part(v_f.email, '@', 1))), v_f.email, 'invitado', 'novato', coalesce(v_f.nivel = 'nutricion', false),
              case when v_f.nivel = 'nutricion' then 'FBE Esencial · Entrenamiento y nutrición' else 'FBE Esencial · Entrenamiento' end,
              'por_su_cuenta', coalesce(v_f.inicio, v_hoy + (8 - extract(isodow from v_hoy)::int)), true)
      returning * into v_at;
      v_nueva := true;
    else
      update public.atletas set esencial_stripe = true,
        nutricion = case when v_f.nivel is null then nutricion else v_f.nivel = 'nutricion' end,
        objetivo = case when v_f.nivel is null then objetivo when v_f.nivel = 'nutricion' then 'FBE Esencial · Entrenamiento y nutrición' else 'FBE Esencial · Entrenamiento' end,
        estado = case when estado in ('baja', 'pausado') then case when perfil_id is null then 'invitado' else 'activo' end else estado end,
        esencial_inicio = coalesce(esencial_inicio, v_f.inicio)
      where id = v_at.id returning * into v_at;
    end if;
    update public.stripe_suscripciones set atleta_id = v_at.id where id = v_sub;
    -- Su código, si aún no tiene cuenta y no se le ha mandado (ni tiene uno de Pelayo sin usar): vale hasta una semana
    -- después de su lunes, y como poco 14 días
    if v_at.perfil_id is null and v_f.invitacion_enviada_en is null
       and (v_f.invitacion_creada_en is not null
            or not exists (select 1 from public.invitaciones where atleta_id = v_at.id and usada_en is null and caduca_en > now())) then
      b := uuid_send(gen_random_uuid());
      foreach i in array pos loop crudo := crudo || substr(alfabeto, get_byte(b, i) % 32 + 1, 1); end loop;
      v_codigo := 'FBE-' || substr(crudo, 1, 5) || '-' || substr(crudo, 6, 5);
      v_caduca := greatest(v_hoy + 14, coalesce(v_at.esencial_inicio, v_hoy) + 7);
      update public.invitaciones set caduca_en = now() where atleta_id = v_at.id and usada_en is null and caduca_en > now();
      insert into public.invitaciones (atleta_id, codigo_hash, caduca_en)
        values (v_at.id, encode(sha256(convert_to(public.canon_codigo(v_codigo), 'UTF8')), 'hex'), (v_caduca + 1)::timestamp at time zone 'Europe/Madrid');
      update public.stripe_suscripciones set invitacion_creada_en = now() where id = v_sub;
    end if;
    return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado, 'nueva', v_nueva, 'nombre', v_at.nombre, 'email', v_at.email,
      'nivel', case when v_at.nutricion then 'nutricion' else 'entrenamiento' end, 'inicio', v_at.esencial_inicio)
      || case when v_codigo is not null then jsonb_build_object('codigo', v_codigo, 'caduca', v_caduca) else '{}'::jsonb end;
  end if;

  if v_at.id is null then return jsonb_build_object('ok', true, 'estado', v_f.estado); end if;
  update public.stripe_suscripciones set atleta_id = v_at.id where id = v_sub and atleta_id is null;

  -- El cobro no entra: en pausa hasta que pague (quien aún no ha entrado sigue invitado)
  if v_f.estado = 'impago' then
    if v_at.esencial_stripe and v_at.estado = 'activo' and not fbe_privado.esencial_pagado(v_at.id, v_sub) then
      update public.atletas set estado = 'pausado' where id = v_at.id;
      return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado, 'pausa', true);
    end if;
    return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado);
  end if;

  -- De baja: si no le queda otra cosa pagada (158: otra suscripción de la web, Apple, un regalo o el plan para dos de otra persona)
  if v_at.esencial_stripe and v_at.estado <> 'baja' and not fbe_privado.esencial_pagado(v_at.id, v_sub) then
    update public.atletas set estado = 'baja' where id = v_at.id;
    return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado, 'baja', true);
  end if;
  return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado);
end $$;

-- (133) lo que dice Apple: igual, sin cerrar a quien tiene otra cosa pagada
create or replace function public.apple_aplicar(
  p_usuario uuid, p_original text, p_producto text, p_estado text, p_caduca timestamptz, p_renueva boolean,
  p_entorno text, p_transaccion text, p_aviso text, p_inicio date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_perfil  public.perfiles;
  v_atleta  public.atletas;
  v_nivel   text;
  v_previo  uuid;
  v_email   text;
begin
  select * into v_perfil from public.perfiles where id = p_usuario;
  if not found then return jsonb_build_object('ok', false, 'error', 'cuenta'); end if;
  -- (una compra es de la cuenta con la que se hizo: no se pasa a otra)
  select usuario_id into v_previo from public.apple_suscripciones where original_id = p_original;
  if v_previo is not null and v_previo <> p_usuario then return jsonb_build_object('ok', false, 'error', 'otra_cuenta'); end if;

  insert into public.apple_suscripciones as s (original_id, usuario_id, producto, estado, caduca_en, renueva, entorno, transaccion_id, aviso)
  values (p_original, p_usuario, p_producto, p_estado, p_caduca, coalesce(p_renueva, true), coalesce(p_entorno, 'Production'), p_transaccion, left(p_aviso, 80))
  on conflict (original_id) do update set producto = excluded.producto, estado = excluded.estado, caduca_en = excluded.caduca_en,
    renueva = excluded.renueva, entorno = excluded.entorno, transaccion_id = coalesce(excluded.transaccion_id, s.transaccion_id),
    aviso = coalesce(excluded.aviso, s.aviso), actualizada_en = now();

  if v_perfil.rol = 'coach' then return jsonb_build_object('ok', true, 'coach', true); end if;

  -- El nivel con acceso más alto de sus suscripciones (nutrición por encima de entrenamiento); null sin ninguna con acceso
  select case when count(*) = 0 then null
              when bool_or(producto like 'fbe.esencial.nutricion.%') then 'nutricion' else 'entrenamiento' end into v_nivel
    from public.apple_suscripciones
   where usuario_id = p_usuario and estado in ('activa', 'en_gracia') and (caduca_en is null or caduca_en > now());

  select * into v_atleta from public.atletas where perfil_id = p_usuario;
  if found and v_atleta.modalidad <> 'por_su_cuenta' then
    return jsonb_build_object('ok', true, 'seguimiento', true);  -- (su asesoría no se toca)
  end if;

  if v_nivel is null then
    -- (solo las fichas que nacieron de una compra de Apple: quien paga en la web lo lleva Pelayo)
    if found and v_atleta.esencial_apple and v_atleta.estado <> 'baja' and not fbe_privado.esencial_pagado(v_atleta.id) then
      update public.atletas set estado = 'baja' where id = v_atleta.id;
      return jsonb_build_object('ok', true, 'atleta', v_atleta.id, 'baja', true);
    end if;
    return jsonb_build_object('ok', true, 'atleta', v_atleta.id, 'acceso', false);
  end if;

  if not found then
    select email into v_email from auth.users where id = p_usuario;
    insert into public.atletas (perfil_id, nombre, email, estado, nivel, nutricion, objetivo, modalidad, esencial_inicio, esencial_apple)
    values (p_usuario, coalesce(nullif(btrim(v_perfil.nombre), ''), split_part(coalesce(v_email, 'Atleta'), '@', 1)), v_email, 'activo',
            'novato', v_nivel = 'nutricion',
            case when v_nivel = 'nutricion' then 'FBE Esencial · Entrenamiento y nutrición' else 'FBE Esencial · Entrenamiento' end,
            'por_su_cuenta', p_inicio, true)
    returning * into v_atleta;
    return jsonb_build_object('ok', true, 'atleta', v_atleta.id, 'nueva', true, 'nivel', v_nivel);
  end if;

  update public.atletas
     set estado = 'activo', nutricion = (v_nivel = 'nutricion'),
         objetivo = case when v_nivel = 'nutricion' then 'FBE Esencial · Entrenamiento y nutrición' else 'FBE Esencial · Entrenamiento' end,
         esencial_inicio = coalesce(esencial_inicio, p_inicio)
   where id = v_atleta.id;
  return jsonb_build_object('ok', true, 'atleta', v_atleta.id, 'nivel', v_nivel);
end $$;

-- La segunda persona sigue a la suscripción (y si el plan deja de ser para dos, se queda fuera)
create or replace function fbe_privado.stripe_segunda_seguir() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_at public.atletas;
begin
  select * into v_at from public.atletas where id = new.segunda_id;
  if v_at.id is null or v_at.modalidad <> 'por_su_cuenta' then return null; end if;
  if new.plan = 'dos' and new.estado = 'activa' then
    update public.atletas set
      nutricion = case when new.nivel is null then nutricion else new.nivel = 'nutricion' end,
      objetivo = case when new.nivel is null then objetivo when new.nivel = 'nutricion' then 'FBE Esencial · Entrenamiento y nutrición' else 'FBE Esencial · Entrenamiento' end,
      esencial_stripe = true,
      estado = case when estado in ('baja', 'pausado') then case when perfil_id is null then 'invitado' else 'activo' end else estado end
    where id = v_at.id;
  elsif fbe_privado.esencial_pagado(v_at.id, new.id) then
    return null;
  elsif new.plan = 'dos' and new.estado = 'impago' then
    update public.atletas set estado = 'pausado' where id = v_at.id and estado = 'activo';
  elsif (new.estado = 'baja' or new.plan <> 'dos') and v_at.estado <> 'baja' then
    update public.atletas set estado = 'baja' where id = v_at.id;
  end if;
  return null;
end $$;
drop trigger if exists stripe_segunda_seguir on public.stripe_suscripciones;
create trigger stripe_segunda_seguir after update of estado, nivel, plan, segunda_id on public.stripe_suscripciones
  for each row when (new.segunda_id is not null) execute function fbe_privado.stripe_segunda_seguir();

-- Quien paga un plan para dos invita a la otra persona (o le hace otro código, si aún no ha entrado) → { codigo, caduca, nombre, inicio }
create or replace function public.esencial_dos_invitar(p_nombre text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_yo public.atletas;
  v_s public.stripe_suscripciones;
  v_seg public.atletas;
  v_nombre text := nullif(left(regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g'), 60), '');
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_lunes date := v_hoy + (8 - extract(isodow from v_hoy)::int);
  v_caduca date;
begin
  if v_id is null then raise exception 'Solo atletas' using errcode = '42501'; end if;
  if v_nombre is null then raise exception 'Escribe su nombre' using errcode = '22023'; end if;
  select * into v_yo from public.atletas where id = v_id;
  select * into v_s from public.stripe_suscripciones where atleta_id = v_id and plan = 'dos' and estado = 'activa' order by creada_en desc limit 1 for update;
  if not found or v_yo.estado = 'baja' then raise exception 'Tu plan no es para dos' using errcode = '42501'; end if;
  if v_s.segunda_id is not null then select * into v_seg from public.atletas where id = v_s.segunda_id; end if;
  if v_seg.perfil_id is not null then raise exception 'La segunda persona ya está dentro' using errcode = '22023'; end if;
  if v_seg.id is not null and (select count(*) from public.invitaciones i where i.atleta_id = v_seg.id and i.creada_en > now() - interval '1 day') >= 10 then
    raise exception 'Has hecho muchos enlaces hoy. Prueba mañana.' using errcode = '22023';
  end if;
  if v_seg.id is null then
    insert into public.atletas (nombre, email, estado, nivel, nutricion, objetivo, modalidad, esencial_inicio, esencial_stripe)
    values (v_nombre, null, 'invitado', 'novato', v_yo.nutricion, v_yo.objetivo, 'por_su_cuenta', greatest(coalesce(v_yo.esencial_inicio, v_lunes), v_lunes), true)
    returning * into v_seg;
    update public.stripe_suscripciones set segunda_id = v_seg.id, racha_en = null, actualizada_en = now() where id = v_s.id;
  else
    update public.atletas set nombre = v_nombre, esencial_inicio = greatest(coalesce(v_yo.esencial_inicio, v_lunes), v_lunes) where id = v_seg.id returning * into v_seg;
  end if;
  v_caduca := greatest(v_hoy + 14, v_seg.esencial_inicio + 7);
  return jsonb_build_object('codigo', fbe_privado.codigo_para(v_seg.id, v_caduca), 'caduca', v_caduca, 'nombre', v_seg.nombre, 'inicio', v_seg.esencial_inicio);
end $$;

-- Mi plan para dos, visto por quien paga o por la otra persona → null | { soy: 'titular' | 'segunda', otra, estado: 'sin' | 'invitada' |
-- 'caducada' | 'dentro', caduca }. Cuando las dos están dentro, su racha compartida se crea sola (una vez; si alguna tiene ya tres, no).
create or replace function public.esencial_dos() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_s public.stripe_suscripciones;
  v_yo public.atletas;
  v_seg public.atletas;
  v_caduca timestamptz;
  v_racha uuid;
  v_codigo text;
  v_letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_id is null then return null; end if;
  select * into v_s from public.stripe_suscripciones where plan = 'dos' and (atleta_id = v_id or segunda_id = v_id) and estado in ('activa', 'impago')
    order by creada_en desc limit 1;
  if not found then return null; end if;
  select * into v_yo from public.atletas where id = v_s.atleta_id;
  if v_s.segunda_id is not null then select * into v_seg from public.atletas where id = v_s.segunda_id; end if;
  if v_yo.perfil_id is not null and v_seg.perfil_id is not null and v_s.racha_en is null then
    update public.stripe_suscripciones set racha_en = now() where id = v_s.id and racha_en is null;
    if found and not exists (select 1 from public.rachas_miembros a join public.rachas_miembros b on b.racha_id = a.racha_id where a.atleta_id = v_yo.id and b.atleta_id = v_seg.id)
       and (select count(*) from public.rachas_miembros m where m.atleta_id = v_yo.id) < 3 and (select count(*) from public.rachas_miembros m where m.atleta_id = v_seg.id) < 3 then
      for i in 1..20 loop
        v_codigo := '';
        for j in 1..6 loop v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1); end loop;
        exit when not exists (select 1 from public.rachas r where r.codigo = v_codigo);
      end loop;
      insert into public.rachas (codigo, creada_por) values (v_codigo, v_yo.id) returning id into v_racha;
      insert into public.rachas_miembros (racha_id, atleta_id) values (v_racha, v_yo.id), (v_racha, v_seg.id);
    end if;
  end if;
  if v_s.segunda_id = v_id then
    return jsonb_build_object('soy', 'segunda', 'otra', split_part(v_yo.nombre, ' ', 1), 'estado', 'dentro');
  end if;
  if v_seg.id is null then return jsonb_build_object('soy', 'titular', 'estado', 'sin'); end if;
  if v_seg.perfil_id is not null then return jsonb_build_object('soy', 'titular', 'otra', split_part(v_seg.nombre, ' ', 1), 'estado', 'dentro'); end if;
  select max(i.caduca_en) into v_caduca from public.invitaciones i where i.atleta_id = v_seg.id and i.usada_en is null;
  return jsonb_build_object('soy', 'titular', 'otra', v_seg.nombre, 'estado', case when v_caduca > now() then 'invitada' else 'caducada' end,
    'caduca', ((v_caduca at time zone 'Europe/Madrid')::date - 1));
end $$;

-- Se separan: quien paga quita a la otra persona, o la otra persona se va. La invitación sin usar se borra; quien ya estaba dentro
-- pasa a baja (con su historial), si no tiene otra cosa pagada. La suscripción sigue: quien paga puede invitar a otra persona.
create or replace function public.esencial_dos_separar() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_s public.stripe_suscripciones;
begin
  if v_id is null then raise exception 'Solo atletas' using errcode = '42501'; end if;
  select * into v_s from public.stripe_suscripciones where plan = 'dos' and segunda_id is not null and (atleta_id = v_id or segunda_id = v_id) and estado in ('activa', 'impago')
    order by creada_en desc limit 1 for update;
  if not found then return false; end if;
  update public.stripe_suscripciones set segunda_id = null, racha_en = null, actualizada_en = now() where id = v_s.id;
  delete from public.atletas where id = v_s.segunda_id and perfil_id is null;  -- (nunca llegó a entrar: solo tenía su nombre)
  if not found and not fbe_privado.esencial_pagado(v_s.segunda_id) then
    update public.atletas set estado = 'baja' where id = v_s.segunda_id and estado <> 'baja';
  end if;
  return true;
end $$;

-- ---------------------------------------------------------------------
-- 3. El regalo
-- ---------------------------------------------------------------------
-- El pago de un regalo → su ficha y su código. p: { sesion, pago, email, nombre (quien lo compra), para, meses }
-- → { ok, codigo?, caduca?, meses, para, email, nombre }: con codigo, la función manda el correo y llama a regalo_enviado()
create or replace function public.regalo_aplicar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_sesion text := p ->> 'sesion';
  v_pago text := case when coalesce(p ->> 'pago', '') ~ '^pi_[A-Za-z0-9_]{6,120}$' then p ->> 'pago' else null end;
  v_meses int := case when coalesce(p ->> 'meses', '') ~ '^\d{1,2}$' then (p ->> 'meses')::int else null end;
  v_email text := lower(nullif(btrim(coalesce(p ->> 'email', '')), ''));
  v_nombre text := nullif(left(regexp_replace(btrim(coalesce(p ->> 'nombre', '')), '\s+', ' ', 'g'), 120), '');
  v_para text := nullif(left(regexp_replace(btrim(coalesce(p ->> 'para', '')), '\s+', ' ', 'g'), 60), '');
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_r public.regalos;
  v_at uuid;
  v_codigo text;
  v_caduca date;
begin
  if v_sesion is null or v_sesion !~ '^cs_[A-Za-z0-9_]{6,120}$' then return jsonb_build_object('ok', false, 'error', 'sesion'); end if;
  if v_meses is null or v_meses not in (3, 12) then return jsonb_build_object('ok', false, 'error', 'meses'); end if;
  if v_email is not null and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254) then v_email := null; end if;
  insert into public.regalos (sesion, pago, meses, comprador_email, comprador_nombre, para) values (v_sesion, v_pago, v_meses, v_email, v_nombre, v_para)
    on conflict (sesion) do nothing;
  select * into v_r from public.regalos where sesion = v_sesion for update;
  if v_r.devuelto_en is not null or v_r.enviado_en is not null or v_r.canjeado_en is not null then
    return jsonb_build_object('ok', true, 'meses', v_r.meses, 'ya', true);
  end if;
  if v_r.atleta_id is null then
    insert into public.atletas (nombre, email, estado, nivel, nutricion, objetivo, modalidad)
    values (coalesce(v_r.para, 'Regalo de ' || coalesce(split_part(v_r.comprador_nombre, ' ', 1), 'alguien')), null, 'invitado', 'novato', false, 'FBE Esencial · Entrenamiento', 'por_su_cuenta')
    returning id into v_at;
    update public.regalos set atleta_id = v_at where id = v_r.id returning * into v_r;
  end if;
  -- (el código vale 12 meses desde la compra)
  v_caduca := ((v_r.creado_en at time zone 'Europe/Madrid')::date + interval '12 months')::date;
  v_codigo := fbe_privado.codigo_para(v_r.atleta_id, greatest(v_caduca, v_hoy + 14));
  return jsonb_build_object('ok', true, 'codigo', v_codigo, 'caduca', greatest(v_caduca, v_hoy + 14), 'meses', v_r.meses, 'para', v_r.para, 'email', v_r.comprador_email, 'nombre', v_r.comprador_nombre);
end $$;

create or replace function public.regalo_enviado(p_sesion text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.regalos set enviado_en = now() where sesion = p_sesion and enviado_en is null;
  return found;
end $$;

-- Se ha devuelto el dinero: el código deja de valer y, si ya lo usaba, su ficha pasa a baja (si no le queda otra cosa pagada)
create or replace function public.regalo_anular(p_pago text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_r public.regalos;
begin
  update public.regalos set devuelto_en = now() where pago = p_pago and devuelto_en is null returning * into v_r;
  if not found then return false; end if;
  if v_r.atleta_id is not null then
    update public.invitaciones set caduca_en = now() where atleta_id = v_r.atleta_id and usada_en is null and caduca_en > now();
    if not fbe_privado.esencial_pagado(v_r.atleta_id) then update public.atletas set estado = 'baja' where id = v_r.atleta_id and estado <> 'baja'; end if;
  end if;
  return true;
end $$;

-- Al entrar con su código (la ficha pasa a tener cuenta): el correo de su cuenta, si no tenía; y, si es un regalo, su lunes y hasta cuándo
create or replace function fbe_privado.atleta_entra() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_r public.regalos;
  v_lunes date;
begin
  if new.email is null then select lower(u.email) into new.email from auth.users u where u.id = new.perfil_id; end if;
  select * into v_r from public.regalos where atleta_id = new.id and canjeado_en is null and devuelto_en is null for update;
  if found then
    v_lunes := v_hoy + (8 - extract(isodow from v_hoy)::int);
    new.esencial_inicio := v_lunes;
    update public.regalos set canjeado_en = now(), inicio = v_lunes, hasta = (v_lunes + make_interval(months => v_r.meses))::date where id = v_r.id;
  end if;
  -- (la segunda persona de un plan para dos que entra pasado su lunes: empieza el que viene)
  if new.esencial_inicio <= v_hoy and exists (select 1 from public.stripe_suscripciones s where s.segunda_id = new.id and s.plan = 'dos') then
    new.esencial_inicio := v_hoy + (8 - extract(isodow from v_hoy)::int);
  end if;
  return new;
end $$;
drop trigger if exists atletas_aa_entra on public.atletas;
create trigger atletas_aa_entra before update of perfil_id on public.atletas
  for each row when (old.perfil_id is null and new.perfil_id is not null and new.modalidad = 'por_su_cuenta') execute function fbe_privado.atleta_entra();

-- Un código (del plan para dos o de un regalo) en la ficha de FBE Esencial que ya tiene, con su historial →
-- { ok, que: 'dos' | 'regalo', otra (sigue pagando otra suscripción suya), hasta } | { ok: false, error }. Con p_mirar, solo dice si vale
-- (quien vuelve a abrir el enlace de su invitación, ya usada, no tiene que ver nada)
create or replace function public.esencial_usar_codigo(p_codigo text, p_mirar boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_yo public.atletas;
  v_inv public.invitaciones;
  v_s public.stripe_suscripciones;
  v_r public.regalos;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_desde date;
  v_otra boolean;
begin
  select * into v_yo from public.atletas where perfil_id = v_uid;
  if v_uid is null or v_yo.id is null then raise exception 'Solo atletas' using errcode = '42501'; end if;
  if v_yo.modalidad <> 'por_su_cuenta' then return jsonb_build_object('ok', false, 'error', 'seguimiento'); end if;
  if (select count(*) from public.intentos_invitacion i where i.perfil_id = v_uid and i.intentado_en > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('ok', false, 'error', 'demasiados');
  end if;
  select i.* into v_inv from public.invitaciones i join public.atletas a on a.id = i.atleta_id
   where i.codigo_hash = encode(sha256(convert_to(public.canon_codigo(p_codigo), 'UTF8')), 'hex') and i.usada_en is null and i.caduca_en > now()
     and a.perfil_id is null and a.modalidad = 'por_su_cuenta' for update of i;
  if not found then
    -- (un código de verdad, usado o caducado, no cuenta como intento)
    if not exists (select 1 from public.invitaciones i where i.codigo_hash = encode(sha256(convert_to(public.canon_codigo(p_codigo), 'UTF8')), 'hex')) then
      insert into public.intentos_invitacion (perfil_id) values (v_uid);
    end if;
    return jsonb_build_object('ok', false, 'error', 'codigo');
  end if;

  select * into v_s from public.stripe_suscripciones where segunda_id = v_inv.atleta_id and plan = 'dos' and estado = 'activa' for update;
  if v_s.id is not null then
    if v_s.atleta_id = v_yo.id then return jsonb_build_object('ok', false, 'error', 'propio'); end if;
    if p_mirar then return jsonb_build_object('ok', true, 'que', 'dos'); end if;
    v_otra := exists (select 1 from public.stripe_suscripciones s where s.atleta_id = v_yo.id and s.estado in ('activa', 'impago') and not s.baja_al_final)
      or exists (select 1 from public.apple_suscripciones a where a.usuario_id = v_uid and a.estado in ('activa', 'en_gracia') and a.renueva and (a.caduca_en is null or a.caduca_en > now()));
    update public.stripe_suscripciones set segunda_id = v_yo.id, racha_en = null, actualizada_en = now() where id = v_s.id;  -- (el disparador pone su nivel y su estado)
    delete from public.atletas where id = v_inv.atleta_id and perfil_id is null;
    return jsonb_build_object('ok', true, 'que', 'dos', 'otra', v_otra);
  end if;

  select * into v_r from public.regalos where atleta_id = v_inv.atleta_id and canjeado_en is null and devuelto_en is null for update;
  if v_r.id is null then return jsonb_build_object('ok', false, 'error', 'codigo'); end if;
  if p_mirar then return jsonb_build_object('ok', true, 'que', 'regalo'); end if;
  v_otra := fbe_privado.esencial_pagado(v_yo.id);
  -- (si ya tiene un regalo en marcha, este empieza cuando acabe el otro)
  v_desde := greatest(v_hoy + (8 - extract(isodow from v_hoy)::int),
    coalesce((select max(r.hasta) from public.regalos r where r.atleta_id = v_yo.id and r.canjeado_en is not null and r.devuelto_en is null and r.acabado_en is null), v_hoy));
  update public.regalos set atleta_id = v_yo.id, canjeado_en = now(), inicio = v_desde, hasta = (v_desde + make_interval(months => v_r.meses))::date where id = v_r.id returning * into v_r;
  update public.atletas set
    estado = case when estado in ('baja', 'pausado') then 'activo' else estado end,
    nutricion = case when v_otra then nutricion else false end,
    objetivo = case when v_otra then objetivo else 'FBE Esencial · Entrenamiento' end,
    esencial_inicio = coalesce(esencial_inicio, v_desde)
  where id = v_yo.id;
  delete from public.atletas where id = v_inv.atleta_id and perfil_id is null;
  return jsonb_build_object('ok', true, 'que', 'regalo', 'otra', v_otra, 'hasta', v_r.hasta);
end $$;

-- Los regalos que se han acabado: sin otra cosa pagada, su ficha pasa a baja (puede ver su historial y suscribirse cuando quiera)
create or replace function fbe_privado.regalo_caducar(p_atleta uuid default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select * from public.regalos where canjeado_en is not null and acabado_en is null and devuelto_en is null
             and hasta <= (now() at time zone 'Europe/Madrid')::date and (p_atleta is null or atleta_id = p_atleta) for update loop
    update public.regalos set acabado_en = now() where id = r.id;
    if r.atleta_id is not null and not fbe_privado.esencial_pagado(r.atleta_id) then
      update public.atletas set estado = 'baja' where id = r.atleta_id and estado in ('activo', 'pausado');
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      execute $q$select cron.schedule('fbe-regalos', '20 3 * * *', 'select fbe_privado.regalo_caducar()')$q$;
      raise notice 'FBE: fin de los regalos programado (tarea fbe-regalos, a las 3:20 UTC).';
    exception when others then
      raise warning 'FBE: no se ha podido programar la tarea fbe-regalos (%); se mira igual al abrir la app.', sqlerrm;
    end;
  end if;
end $$;

-- Mi regalo → null | { meses, inicio, hasta, de (quien lo regaló), acabado }
create or replace function public.mi_regalo() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public.mi_atleta_id();
  v_r public.regalos;
begin
  if v_id is null then return null; end if;
  perform fbe_privado.regalo_caducar(v_id);
  select * into v_r from public.regalos where atleta_id = v_id and canjeado_en is not null and devuelto_en is null order by canjeado_en desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('meses', v_r.meses, 'inicio', v_r.inicio, 'hasta', v_r.hasta, 'de', nullif(split_part(coalesce(v_r.comprador_nombre, ''), ' ', 1), ''), 'acabado', v_r.acabado_en is not null);
end $$;

create or replace function public.esencial_158() returns boolean language sql stable set search_path = '' as $$ select true $$;

-- (aviso de Supabase) las que solo contestan «sí»: con su search_path fijo
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.pronargs = 0 and p.proconfig is null
             and p.proname in ('chat_155', 'chat_156', 'comunidad_141', 'comunidad_142', 'comunidad_143', 'comunidad_144', 'comunidad_145', 'comunidad_147', 'comunidad_148',
               'comunidad_149', 'comunidad_150', 'comunidad_151', 'comunidad_152', 'esencial_146', 'mensajes_153', 'pegatinas_154', 'voz_157') loop
    execute format('alter function %s set search_path = %L', f, '');
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Permisos (los de siempre)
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

insert into public.fbe_migraciones (numero) values (158)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
