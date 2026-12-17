-- =====================================================================
-- FBE Equipo, migración 137: FBE Esencial pagado en la web, solo (alta, impago y baja con Stripe); la semana 5 tras un
-- parón, con la rebaja de la vuelta; y una receta sin marca en el nombre
--
-- Por qué (Pelayo, 17/12/2026, 20:22: «Sí, empieza», a la propuesta del punto 5 de «claude/propuesta-esencial-siguiente.md»;
-- y, en las mismas respuestas, «De sus marcas, con rebaja» y «Tiras vegetales al estilo fajita»):
--   * Stripe (la función stripe-esencial, que llama Stripe con cada cambio de una suscripción de FBE Esencial comprada en
--     la web): stripe_aplicar() apunta la suscripción (stripe_suscripciones) y lleva la ficha sola:
--       - pagada (o reservada, antes de su primer cobro): quien no tenía ficha la recibe de FBE Esencial (por su cuenta, su
--         nivel, su lunes de inicio) y un código de invitación que la función le manda por correo; quien la tenía de FBE
--         Esencial vuelve a activa con su nivel.
--       - el cobro falla (Stripe reintenta): la ficha pasa a «pausado» hasta que entre el pago; entonces, activa otra vez.
--       - se da de baja (Stripe la cierra al final de lo pagado): la ficha pasa a baja, si no le queda otra suscripción.
--     Solo toca fichas de FBE Esencial que lleve Stripe (atletas.esencial_stripe), nunca una con seguimiento. Solo la llama
--     el servidor (service_role). stripe_invitacion_enviada() apunta que el correo ya salió.
--   * La semana 5 (esencial_semana_siguiente, la de la 123): con quitar_series en una pauta, la plantilla pierde esas
--     series (la vuelta tras un parón: desde 2 semanas, una menos).
--   * La receta «Heura al estilo fajita con arroz y alubias» pasa a «Tiras vegetales al estilo fajita con arroz y alubias» y
--     «Hamburguesa de heura al plato con ensalada», a «Hamburguesa vegetal al plato con ensalada» (sin la marca tampoco en
--     sus ingredientes ni en su preparación)
--     (con su misma foto).
--   * stripe_137(): no hace nada; la app la llama para saber que la base ya tiene esto.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 136 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Después, desplegar la función stripe-esencial y crear su aviso (webhook) en Stripe.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 137 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 137 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 137;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 136) then  -- (2) la anterior
    raise exception 'Falta la migración 136 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La semana 5 tras un parón
-- ---------------------------------------------------------------------
-- La semana siguiente: la de la 123, con quitar_series en la semana 5
create or replace function public.esencial_semana_siguiente(p jsonb, p_atleta uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_coach boolean := public.es_coach();
  v_id uuid := coalesce(p_atleta, public.mi_atleta_id());
  v_at public.atletas;
  v_base public.semanas;
  v_bloque public.bloques;
  v_nuevo uuid;
  v_molde uuid;
  v_inicio date;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_novato boolean := coalesce((p ->> 'novato')::boolean, false);
  v_cambio boolean := coalesce((p ->> 'cambio')::boolean, false) and not coalesce((p ->> 'novato')::boolean, false);
  v_destino text;
  v_sem uuid;
  v_numero int;
  v_nota text := nullif(left(btrim(coalesce(p ->> 'nota', '')), 600), '');
  v_foco text;
  s record;
  q record;
  v_ses uuid;
  v_js jsonb;
  v_jp jsonb;
  v_series int; v_rmin int; v_rmax int; v_rir numeric; v_rpe numeric; v_kg numeric; v_bo numeric; v_det jsonb;
  b_kg numeric; b_det jsonb;
  v_ej uuid;
  v_tiempo boolean;
  v_tope numeric;
  c_kg numeric; c_rmin int; c_rmax int; c_hay boolean;
begin
  if v_id is null then raise exception 'No hay atleta' using errcode = 'P0002'; end if;
  if not v_coach and public.mi_atleta_id() is distinct from v_id then
    raise exception 'Solo puedes preparar tu propia semana' using errcode = '42501';
  end if;
  select * into v_at from public.atletas where id = v_id;
  if not found then raise exception 'Ese atleta no existe' using errcode = 'P0002'; end if;
  if v_at.modalidad <> 'por_su_cuenta' then raise exception 'Solo para quien va por su cuenta (FBE Esencial)' using errcode = '22023'; end if;
  if v_at.estado <> 'activo' then raise exception 'Su cuenta no está activa' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('fbe-esencial-semana:' || v_id::text));

  -- La semana hecha: suya, publicada
  select w.* into v_base from public.semanas w join public.bloques b on b.id = w.bloque_id
  where w.id = (p ->> 'base')::uuid and b.atleta_id = v_id and not b.es_plantilla and w.programacion = 'programada';
  if not found then raise exception 'Esa semana no es tuya' using errcode = '42501'; end if;
  select * into v_bloque from public.bloques where id = v_base.bloque_id;
  -- Su lunes: un lunes después de la semana hecha y como mucho el que viene
  v_inicio := (p ->> 'inicio')::date;
  if v_inicio is null or v_inicio <> fbe_privado.lunes_de(v_inicio) or v_inicio <= v_base.fecha_inicio or v_inicio > fbe_privado.lunes_de(v_hoy) + 7 then
    raise exception 'Ese lunes no vale para la semana siguiente' using errcode = '22023';
  end if;
  -- Una por semana: si ya tiene una para ese lunes, esa
  select w.id into v_sem from public.semanas w join public.bloques b on b.id = w.bloque_id
  where b.atleta_id = v_id and not b.es_plantilla and w.fecha_inicio = v_inicio and w.programacion = 'programada' limit 1;
  if v_sem is not null then return v_sem; end if;

  -- El molde: tras «Primeras 4 semanas» (su semana de marcas), la plantilla de novato de sus días en un bloque nuevo; (096) si
  -- ha pedido otros días, la otra plantilla de novato en un bloque nuevo; si no, la semana hecha
  if v_novato or v_cambio then
    if v_novato then
      if v_bloque.nombre <> 'Primeras 4 semanas' or not coalesce(v_base.marcas, false) then
        raise exception 'El bloque de novato va después de la semana de marcas' using errcode = '22023';
      end if;
      v_destino := case when v_at.esencial_dias = 3 then 'Novato 3 días · FBE Esencial' else 'Novato 2 días · FBE Esencial' end;
    elsif v_at.esencial_plantilla is not null and v_at.esencial_plantilla <> v_bloque.nombre
          and exists (select 1 from public.bloques b where b.es_plantilla and b.esencial_catalogo and b.nombre = v_at.esencial_plantilla) then
      -- (099) la rutina que ha elegido de su catálogo: desde cualquier plan, pero no a mitad de «Primeras 4 semanas»
      if v_bloque.nombre = 'Primeras 4 semanas' and not coalesce(v_base.marcas, false) then
        raise exception 'Hasta acabar tus cuatro primeras semanas no se cambia de rutina' using errcode = '22023';
      end if;
      v_destino := v_at.esencial_plantilla;
    else
      if v_bloque.nombre not in ('Novato 2 días · FBE Esencial', 'Novato 3 días · FBE Esencial') then
        raise exception 'Solo se cambia de días desde una plantilla de novato' using errcode = '22023';
      end if;
      v_destino := case v_at.esencial_dias when 3 then 'Novato 3 días · FBE Esencial' when 2 then 'Novato 2 días · FBE Esencial' end;
      if v_destino is null or v_destino = v_bloque.nombre then raise exception 'Ya entrenas esos días' using errcode = '22023'; end if;
    end if;
    if p ? 'plantilla' and (p ->> 'plantilla') is distinct from v_destino then
      raise exception 'Esa plantilla no es la de tus días' using errcode = '22023';
    end if;
    select w.id into v_molde from public.semanas w join public.bloques b on b.id = w.bloque_id
    where b.es_plantilla and b.nombre = v_destino order by b.creado_en, w.numero limit 1;
    if v_molde is null then raise exception 'No está la plantilla «%»', v_destino using errcode = 'P0002'; end if;
    update public.bloques set estado = 'finalizado' where id = v_bloque.id and estado in ('activo', 'ajustado');
    insert into public.bloques (atleta_id, numero, nombre, foco, objetivo, descripcion, fecha_inicio, fecha_fin, estado)
    select v_id, (select coalesce(max(numero), 0) + 1 from public.bloques where atleta_id = v_id), b.nombre, b.foco, b.objetivo, b.descripcion, v_inicio, v_inicio + 6, 'activo'
    from public.bloques b where b.id = (select bloque_id from public.semanas where id = v_molde)
    returning id into v_nuevo;
    v_numero := 1;
  else
    v_molde := v_base.id;
    v_nuevo := v_bloque.id;
    select coalesce(max(numero), 0) + 1 into v_numero from public.semanas where bloque_id = v_nuevo;
    update public.bloques set fecha_fin = greatest(coalesce(fecha_fin, v_inicio + 6), v_inicio + 6) where id = v_nuevo;
  end if;
  -- (la nota: la que manda la app con lo que cambia; en la semana 5, si no manda ninguna, la de la plantilla)
  if v_nota is null and (v_novato or v_cambio) then select nota_coach into v_nota from public.semanas where id = v_molde; end if;
  v_foco := case when coalesce((p ->> 'descarga')::boolean, false) then 'descarga'
                 else (select coalesce(nullif(foco, 'descarga'), (select foco from public.bloques where id = v_nuevo)) from public.semanas where id = v_molde) end;
  insert into public.semanas (bloque_id, numero, foco, fecha_inicio, nota_coach, programacion)
  values (v_nuevo, v_numero, v_foco, v_inicio, v_nota, 'programada') returning id into v_sem;

  -- Las sesiones y ejercicios del molde (con su alternativa, si la ha elegido para siempre); de lo que manda la app, solo
  -- lo del motor (si cuadra con el molde y con los topes)
  for s in select * from public.sesiones where semana_id = v_molde order by orden loop
    insert into public.sesiones (semana_id, orden, nombre, tipo, intencion, dinamica, cardio)
    values (v_sem, s.orden, s.nombre, s.tipo, s.intencion, s.dinamica, s.cardio) returning id into v_ses;
    select value into v_js from jsonb_array_elements(coalesce(p -> 'sesiones', '[]'::jsonb)) where (value ->> 'orden')::int = s.orden limit 1;
    for q in select se.*, coalesce(e.por_tiempo, false) as tiempo from public.sesion_ejercicios se join public.ejercicios e on e.id = se.ejercicio_id
             where se.sesion_id = s.id order by se.orden loop
      -- (094) su alternativa para siempre (solo entre ejercicios que se miden igual), sin los kilos del otro ejercicio
      v_ej := coalesce((v_at.esencial_alternativas ->> q.ejercicio_id::text)::uuid, q.ejercicio_id);
      if v_ej <> q.ejercicio_id and not exists (select 1 from public.ejercicios where id = v_ej and coalesce(por_tiempo, false) = q.tiempo) then v_ej := q.ejercicio_id; end if;
      v_tiempo := q.tiempo;
      b_kg := q.carga_sugerida_kg; b_det := q.series_detalle;
      if v_ej <> q.ejercicio_id then b_kg := null; b_det := null; end if;
      v_jp := null;
      if v_js is not null then
        select value into v_jp from jsonb_array_elements(coalesce(v_js -> 'pautas', '[]'::jsonb))
        where (value ->> 'orden')::int = q.orden and (value ->> 'ejercicio_id')::uuid = v_ej limit 1;
      end if;
      v_series := q.series; v_rmin := q.reps_min; v_rmax := q.reps_max; v_rir := q.rir_objetivo; v_rpe := q.rpe_objetivo;
      v_kg := b_kg; v_bo := q.backoff_pct; v_det := b_det;
      -- (096) al cambiar de días: los kilos que llevaba en ese ejercicio en la semana hecha (y, en la plancha, sus segundos,
      -- con 20 kg como mucho); lo que no hacía (el día de alternativas), sin kilos. De la app, nada.
      if v_cambio then
        select x.carga_sugerida_kg, x.reps_min, x.reps_max, true into c_kg, c_rmin, c_rmax, c_hay
        from public.sesion_ejercicios x join public.sesiones ss on ss.id = x.sesion_id
        where ss.semana_id = v_base.id and x.ejercicio_id = v_ej order by x.carga_sugerida_kg desc nulls last limit 1;
        if coalesce(c_hay, false) then
          v_kg := c_kg; v_det := null;
          if v_tiempo and c_rmin is not null and c_rmax is not null and c_rmin <= c_rmax and c_rmax <= 60 then v_rmin := c_rmin; v_rmax := c_rmax; end if;
        else
          v_kg := null; v_det := null;
        end if;
        if v_tiempo and v_kg > 20 then v_kg := 20; end if;
        c_kg := null; c_rmin := null; c_rmax := null; c_hay := null;
        v_jp := null;
        -- (099) las plantillas de la biblioteca no llevan esfuerzo: de partida, «te sobran 2-3»
        -- (123) según el ejercicio: los grandes, 2-3; máquinas, poleas y demás multiarticulares, 2; los pequeños, 1-2
        if v_rir is null and v_rpe is null and not v_tiempo then v_rir := fbe_privado.esencial_sobran_partida((select e.tipo from public.ejercicios e where e.id = v_ej)); end if;
      end if;
      if v_jp is not null then
        -- Lo más que se puede proponer en kilos: lo más que ha movido en ese ejercicio en sus dos últimas semanas, +10 % y un
        -- salto; en la plancha (por tiempo, hasta 60 s), 5 kg más como mucho (el primer peso o un salto de 2,5)
        select max(sr.kg) into v_tope from public.series sr join public.sesion_ejercicios x on x.id = sr.sesion_ejercicio_id
          join public.sesiones ss on ss.id = x.sesion_id join public.semanas ww on ww.id = ss.semana_id join public.bloques bb on bb.id = ww.bloque_id
          where bb.atleta_id = v_id and ww.fecha_inicio >= v_base.fecha_inicio - 7 and coalesce(sr.sustituto_id, x.ejercicio_id) = v_ej;
        -- (la semana 5: la plantilla manda en series, repeticiones y esfuerzo; de la app, solo los kilos de partida)
        if not v_novato then
          v_series := coalesce((v_jp ->> 'series')::int, v_series);
          v_rmin := (v_jp ->> 'reps_min')::int;
          v_rmax := (v_jp ->> 'reps_max')::int;
          v_rir := (v_jp ->> 'rir_objetivo')::numeric;
          v_rpe := (v_jp ->> 'rpe_objetivo')::numeric;
          v_bo := (v_jp ->> 'backoff_pct')::numeric;
          v_det := case when jsonb_typeof(v_jp -> 'series_detalle') = 'array' and jsonb_array_length(v_jp -> 'series_detalle') between 1 and 6 then v_jp -> 'series_detalle' else null end;
        end if;
        -- (137, Pelayo, 17/12/2026) tras un parón, la semana 5 sale de sus marcas con la rebaja de la vuelta: también las
        -- series que quita la vuelta (quitar_series, como mucho 2), sobre las de la plantilla y nunca por debajo de 1
        if v_novato and (v_jp ->> 'quitar_series') ~ '^[12]$' and v_series > 1 then
          v_series := greatest(1, v_series - (v_jp ->> 'quitar_series')::int);
        end if;
        v_kg := (v_jp ->> 'carga_sugerida_kg')::numeric;
        if v_series not between 1 and 6
           or (v_rmin is not null and v_rmin not between 1 and 60)
           or (v_rmax is not null and v_rmax not between 1 and 60)
           or (v_rmin is not null and v_rmax is not null and v_rmin > v_rmax)
           or (v_rir is not null and v_rir not between 0 and 5)
           or (v_rpe is not null and v_rpe not between 5 and 10)
           or (v_bo is not null and v_bo not between 0 and 50)
           or (v_kg is not null and (v_kg < 0 or (v_tiempo and (v_kg > coalesce(v_tope, 0) + 5 or v_kg > 20))
                                     or (not v_tiempo and (v_tope is null or v_kg > v_tope * 1.1 + 2.5))))
           or not public.series_detalle_valido(v_det, v_series) or (v_det is not null and v_bo is not null)
           or exists (select 1 from jsonb_array_elements(coalesce(v_det, '[]'::jsonb)) d
                      where jsonb_typeof(d -> 'kg') = 'number' and (v_tope is null or (d ->> 'kg')::numeric > v_tope * 1.1 + 2.5)) then
          -- (fuera de los topes: se queda la del molde, sin parar la semana)
          v_series := q.series; v_rmin := q.reps_min; v_rmax := q.reps_max; v_rir := q.rir_objetivo; v_rpe := q.rpe_objetivo;
          v_kg := b_kg; v_bo := q.backoff_pct; v_det := b_det;
        end if;
      end if;
      insert into public.sesion_ejercicios (sesion_id, ejercicio_id, orden, superserie, prioridad, series, reps_min, reps_max, rir_objetivo,
        rpe_objetivo, carga_sugerida_kg, descanso_seg, tempo, notas_coach, variante, backoff_pct, series_detalle)
      values (v_ses, v_ej, q.orden, q.superserie, q.prioridad, v_series, v_rmin, v_rmax, v_rir,
        v_rpe, v_kg, q.descanso_seg, q.tempo, q.notas_coach, q.variante, v_bo, v_det);
    end loop;
  end loop;
  -- (118) al pasar a una rutina de hipertrofia: su esfuerzo, en «te sobran», con lo de Pelayo
  if v_novato or v_cambio then perform fbe_privado.esencial_esfuerzo_hipertrofia(v_sem); end if;
  return v_sem;
end $$;

-- ---------------------------------------------------------------------
-- 2. Las recetas, sin marca (Pelayo, 17/12/2026: «Tiras vegetales al estilo fajita…» y, a las 21:14, «Hamburguesa vegetal
--    al plato con ensalada»). En el nombre, los dos nombres nuevos; en los ingredientes y la preparación de cualquier
--    receta, la palabra de la marca pasa a «proteína vegetal». Una receta que no admita el cambio (por largo) se queda como
--    está y la base lo avisa (no para la migración).
-- ---------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select id from public.recetas
            where nombre ~* '\mheura\M' or coalesce(preparacion, '') ~* '\mheura\M' or ingredientes::text ~* '\mheura\M' loop
    begin
      update public.recetas set
        nombre = case lower(regexp_replace(btrim(nombre), '\s+', ' ', 'g'))
                   when 'heura al estilo fajita con arroz y alubias' then 'Tiras vegetales al estilo fajita con arroz y alubias'
                   when 'hamburguesa de heura al plato con ensalada' then 'Hamburguesa vegetal al plato con ensalada'
                   else nombre end,
        preparacion = regexp_replace(regexp_replace(preparacion, '\mHEURA\M|\mHeura\M', 'Proteína vegetal', 'g'), '\mheura\M', 'proteína vegetal', 'gi'),
        ingredientes = regexp_replace(regexp_replace(ingredientes::text, '\mHEURA\M|\mHeura\M', 'Proteína vegetal', 'g'), '\mheura\M', 'proteína vegetal', 'gi')::jsonb,
        actualizada_en = now()
      where id = r.id;
    exception when others then
      raise notice 'La receta % se queda como estaba: %', r.id, sqlerrm;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. FBE Esencial pagado en la web: Stripe
-- ---------------------------------------------------------------------
-- La ficha que lleva Stripe (sin pagar, en pausa; de baja, de baja). La de quien Pelayo dio de alta a mano pasa a llevarla
-- Stripe en cuanto llega un aviso de su suscripción (mismo correo).
alter table public.atletas add column if not exists esencial_stripe boolean not null default false;

create table if not exists public.stripe_suscripciones (
  id                    text primary key check (id ~ '^sub_[A-Za-z0-9]{6,80}$'),
  atleta_id             uuid references public.atletas(id) on delete set null,
  cliente               text check (cliente ~ '^cus_[A-Za-z0-9]{6,80}$'),
  email                 text check (char_length(email) <= 254),
  nombre                text check (char_length(nombre) <= 120),
  nivel                 text check (nivel in ('entrenamiento', 'nutricion')),
  pago                  text check (pago in ('mensual', 'anual')),
  estado                text not null default 'pendiente' check (estado in ('activa', 'impago', 'baja', 'pendiente')),
  estado_stripe         text check (char_length(estado_stripe) <= 40),
  inicio                date,
  fin_periodo           timestamptz,
  baja_al_final         boolean not null default false,
  evento_en             timestamptz,
  invitacion_creada_en  timestamptz,
  invitacion_enviada_en timestamptz,
  creada_en             timestamptz not null default now(),
  actualizada_en        timestamptz not null default now()
);
create index if not exists stripe_suscripciones_atleta on public.stripe_suscripciones (atleta_id);
comment on table public.stripe_suscripciones is '(137) FBE Esencial pagado en la web: la escribe la función stripe-esencial con los avisos de Stripe.';

alter table public.stripe_suscripciones enable row level security;
drop policy if exists coach_ver on public.stripe_suscripciones;
create policy coach_ver on public.stripe_suscripciones for select to authenticated using (public.es_coach());
drop policy if exists atleta_ver on public.stripe_suscripciones;
create policy atleta_ver on public.stripe_suscripciones for select to authenticated using (atleta_id is not null and atleta_id = public.mi_atleta_id());
revoke all on public.stripe_suscripciones from anon, authenticated;
grant select on public.stripe_suscripciones to authenticated;

-- Lo que dice Stripe de una suscripción → su fila y la ficha. p: { sub, cliente, email, nombre, nivel ('ent' | 'nut'),
-- pago ('m' | 'a'), estado_stripe (el de Stripe; sin él, solo se completan sus datos), evento (cuándo lo dijo Stripe),
-- inicio (su lunes de inicio), fin_periodo, baja_al_final }. Los datos (correo, nombre, nivel…) se completan siempre; el
-- estado solo con un aviso más nuevo que el último (Stripe no garantiza el orden).
-- Devuelve { ok, atleta, estado, nueva?, codigo?, caduca?, inicio?, nombre?, email?, nivel?, pausa?, baja?, seguimiento? }:
-- con codigo, la función manda el correo de la invitación y después llama a stripe_invitacion_enviada().
create or replace function public.stripe_aplicar(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_sub     text := p ->> 'sub';
  v_email   text := lower(nullif(btrim(coalesce(p ->> 'email', '')), ''));
  v_nombre  text := nullif(left(regexp_replace(btrim(coalesce(p ->> 'nombre', '')), '\s+', ' ', 'g'), 120), '');
  v_nivel   text := case p ->> 'nivel' when 'nut' then 'nutricion' when 'nutricion' then 'nutricion'
                                       when 'ent' then 'entrenamiento' when 'entrenamiento' then 'entrenamiento' else null end;
  v_pago    text := case p ->> 'pago' when 'm' then 'mensual' when 'mensual' then 'mensual' when 'a' then 'anual' when 'anual' then 'anual' else null end;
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
    nivel = coalesce(v_nivel, s.nivel), pago = coalesce(v_pago, s.pago), inicio = coalesce(s.inicio, v_inicio),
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
    if v_at.esencial_stripe and v_at.estado = 'activo' then
      update public.atletas set estado = 'pausado' where id = v_at.id;
      return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado, 'pausa', true);
    end if;
    return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado);
  end if;

  -- De baja: si no le queda otra suscripción (de la web o de Apple)
  if v_at.esencial_stripe and v_at.estado <> 'baja'
     and not exists (select 1 from public.stripe_suscripciones s where s.atleta_id = v_at.id and s.id <> v_sub and s.estado in ('activa', 'impago'))
     and not exists (select 1 from public.apple_suscripciones a where v_at.perfil_id is not null and a.usuario_id = v_at.perfil_id
                       and a.estado in ('activa', 'en_gracia') and (a.caduca_en is null or a.caduca_en > now())) then
    update public.atletas set estado = 'baja' where id = v_at.id;
    return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado, 'baja', true);
  end if;
  return jsonb_build_object('ok', true, 'atleta', v_at.id, 'estado', v_f.estado);
end $$;
comment on function public.stripe_aplicar(jsonb) is '(137) Lo que dice Stripe de una suscripción de FBE Esencial → su ficha. Solo el servidor (función stripe-esencial).';

-- El correo de la invitación ya salió
create or replace function public.stripe_invitacion_enviada(p_sub text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.stripe_suscripciones set invitacion_enviada_en = now() where id = p_sub;
  return found;
end $$;

-- ¿Tiene la base lo de la 137? (la app lo pregunta)
create or replace function public.stripe_137() returns boolean language sql stable as $$ select true $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 136)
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


insert into public.fbe_migraciones (numero) values (137)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
