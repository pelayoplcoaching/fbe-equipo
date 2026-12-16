-- =====================================================================
-- FBE Equipo, migración 133: FBE Esencial con la compra de Apple (15/12/2026)
--
-- Por qué: Pelayo, 15/12: FBE Esencial dentro de la app del App Store, con la compra de Apple («la vamos a meter porque la
-- necesitamos tener en el App Store para que se la descargue la gente»). Decisiones del 15/12 a las 11:20: se compra desde
-- el 3/1 y cada uno empieza el lunes siguiente a su compra (el primero, el 11/1); precio normal; sin prueba gratis.
--   * apple_suscripciones: cada suscripción de Apple (su transacción original) con su cuenta, su producto, su estado y
--     hasta cuándo está pagada. La escribe solo el servidor (la función apple-compras, después de preguntárselo a Apple);
--     cada uno ve las suyas y el coach todas.
--   * apple_aplicar(): lo que dice Apple de una suscripción → la ficha. Con acceso (activa o en el periodo de gracia):
--     quien aún no tiene ficha la recibe ya de FBE Esencial (por su cuenta, el nivel comprado, activa y con su lunes de
--     inicio) y quien la tenía de FBE Esencial vuelve a activa con su nivel. Sin acceso (caducada, devuelta, revocada o
--     reintentando el cobro) y sin ninguna otra activa: su ficha pasa a baja si nació de una compra de Apple
--     (atletas.esencial_apple; la de quien paga en la web la lleva Pelayo). Nunca toca una ficha con seguimiento ni la
--     cuenta del coach. Solo la llama el servidor (service_role).
--   Para quien lleva seguimiento, y para quien paga FBE Esencial en la web, no cambia nada.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 132 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Después, desplegar la función apple-compras.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 133 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 133 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 133;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 132) then  -- (2) la anterior
    raise exception 'Falta la migración 132 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las suscripciones de Apple
-- ---------------------------------------------------------------------
create table if not exists public.apple_suscripciones (
  original_id     text primary key check (original_id ~ '^[0-9]{1,30}$'),
  usuario_id      uuid not null references public.perfiles(id) on delete cascade,
  producto        text not null check (producto in ('fbe.esencial.nutricion.mensual', 'fbe.esencial.nutricion.anual',
                                                    'fbe.esencial.entrenamiento.mensual', 'fbe.esencial.entrenamiento.anual')),
  estado          text not null check (estado in ('activa', 'en_gracia', 'reintentando', 'caducada', 'revocada')),
  caduca_en       timestamptz,
  renueva         boolean not null default true,
  entorno         text not null default 'Production' check (entorno in ('Production', 'Sandbox')),
  transaccion_id  text check (transaccion_id ~ '^[0-9]{1,30}$'),
  aviso           text check (char_length(aviso) <= 80),
  creada_en       timestamptz not null default now(),
  actualizada_en  timestamptz not null default now()
);
create index if not exists apple_suscripciones_usuario on public.apple_suscripciones (usuario_id);
comment on table public.apple_suscripciones is '(133) FBE Esencial comprado con Apple: la escribe la función apple-compras tras preguntárselo a Apple.';

alter table public.apple_suscripciones enable row level security;
drop policy if exists coach_ver on public.apple_suscripciones;
create policy coach_ver on public.apple_suscripciones for select to authenticated using (public.es_coach());
drop policy if exists usuario_ver on public.apple_suscripciones;
create policy usuario_ver on public.apple_suscripciones for select to authenticated using (usuario_id = auth.uid());
revoke all on public.apple_suscripciones from anon, authenticated;
grant select on public.apple_suscripciones to authenticated;

-- La ficha que nació de una compra de Apple (sin acceso, pasa sola a baja; la de la web, no: esa la lleva Pelayo)
alter table public.atletas add column if not exists esencial_apple boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. Lo que dice Apple → la ficha
-- ---------------------------------------------------------------------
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
    if found and v_atleta.esencial_apple and v_atleta.estado <> 'baja' then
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
comment on function public.apple_aplicar(uuid, text, text, text, timestamptz, boolean, text, text, text, date) is
  '(133) Lo que dice Apple de una suscripción de FBE Esencial → su ficha. Solo el servidor (función apple-compras).';

-- ¿Quién es esta compra? (los avisos de Apple de una compra sin la cuenta dentro)
create or replace function public.apple_cuenta_de(p_original text) returns uuid
language sql stable security definer set search_path = '' as $$
  select usuario_id from public.apple_suscripciones where original_id = p_original
$$;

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
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;

insert into public.fbe_migraciones (numero) values (133)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
