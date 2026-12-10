-- =====================================================================
-- FBE, migración 126: el plan del año de FBE Equipo
--
-- Por qué (Pelayo, 4/12/2026, capítulo de periodización, puntos 8, 9 y 16 y decisión E):
--
--   * plan_fases: las fases del plan del año de cada atleta (ganar músculo, fuerza, definición, mantenimiento, preparar una
--     prueba, transición, especialización u otra), cada una con su nombre, sus fechas y una nota corta que solo ve el
--     coach. Las escribe el coach; el atleta no lee la tabla: ve sus fases (sin las notas) con plan_anual_mio().
--   * plan_fecha_clave: la fecha clave de su plan, si la hay (una competición, una boda, un viaje), con lo que es. Una por
--     atleta. La escribe el coach y la ve también el atleta.
--   * bloques.fase_id: la fase de la que cuelga un bloque (si se borra la fase, el bloque se queda sin ella).
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 125 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: el plan del año no sale.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 126 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 126 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 126;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 125) then  -- (2) la anterior
    raise exception 'Falta la migración 125 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las fases
-- ---------------------------------------------------------------------
create table if not exists public.plan_fases (
  id         uuid primary key default gen_random_uuid(),
  atleta_id  uuid not null references public.atletas(id) on delete cascade,
  tipo       text not null check (tipo in ('musculo', 'fuerza', 'definicion', 'mantenimiento', 'prueba', 'transicion', 'especializacion', 'otra')),
  nombre     text not null check (char_length(btrim(nombre)) between 1 and 60),
  desde      date not null,
  hasta      date not null,
  nota       text check (nota is null or char_length(nota) <= 600),
  creada_en  timestamptz not null default now(),
  constraint plan_fases_fechas check (hasta >= desde and hasta - desde <= 371)
);
create index if not exists plan_fases_atleta on public.plan_fases (atleta_id, desde);
comment on table public.plan_fases is 'FBE Equipo: las fases del plan del año de cada atleta (tipo, nombre, fechas y una nota que solo ve el coach). El atleta las ve sin la nota con plan_anual_mio().';

alter table public.plan_fases enable row level security;
drop policy if exists coach_todo on public.plan_fases;
create policy coach_todo on public.plan_fases for all to authenticated using (public.es_coach()) with check (public.es_coach());
grant select, insert, update, delete on public.plan_fases to authenticated;

-- ---------------------------------------------------------------------
-- 2. La fecha clave
-- ---------------------------------------------------------------------
create table if not exists public.plan_fecha_clave (
  atleta_id      uuid primary key references public.atletas(id) on delete cascade,
  fecha          date not null,
  que            text not null check (char_length(btrim(que)) between 1 and 60),
  actualizado_en timestamptz not null default now()
);
comment on table public.plan_fecha_clave is 'FBE Equipo: la fecha clave del plan del año de cada atleta (una competición, una boda, un viaje). La escribe el coach; la ve también el atleta.';

alter table public.plan_fecha_clave enable row level security;
drop policy if exists coach_todo on public.plan_fecha_clave;
create policy coach_todo on public.plan_fecha_clave for all to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists atleta_ver on public.plan_fecha_clave;
create policy atleta_ver on public.plan_fecha_clave for select to authenticated using (atleta_id = public.mi_atleta_id());
grant select, insert, update, delete on public.plan_fecha_clave to authenticated;

-- ---------------------------------------------------------------------
-- 3. El bloque, colgado de su fase
-- ---------------------------------------------------------------------
alter table public.bloques add column if not exists fase_id uuid references public.plan_fases(id) on delete set null;

-- ---------------------------------------------------------------------
-- 4. Lo que ve el atleta: sus fases (sin las notas) y su fecha clave
-- ---------------------------------------------------------------------
create or replace function public.plan_anual_mio()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'fases', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'tipo', f.tipo, 'nombre', f.nombre, 'desde', f.desde, 'hasta', f.hasta) order by f.desde, f.creada_en)
                       from public.plan_fases f where f.atleta_id = public.mi_atleta_id()), '[]'::jsonb),
    'clave', (select jsonb_build_object('fecha', c.fecha, 'que', c.que) from public.plan_fecha_clave c where c.atleta_id = public.mi_atleta_id())
  )
$$;
comment on function public.plan_anual_mio() is 'FBE Equipo: el plan del año del atleta que llama (sus fases sin las notas del coach, y su fecha clave).';

-- ---------------------------------------------------------------------
-- Permisos (como en la 125)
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
-- (123) la del disparador del árbol: nadie la llama
revoke execute on function public.esencial_arbol_tocar() from public, anon, authenticated;
-- (105) la del disparador del perfil de nutrición: nadie la llama
revoke execute on function public.nutricion_perfil_hora() from public, anon, authenticated;
revoke all on all functions in schema fbe_privado from public, anon, authenticated;
-- (revisión de la 072) la comprobación de las columnas de música la usa una restricción: el servidor (service_role) también tiene que poder llamarla
grant execute on function fbe_privado.musica_url_valida(text) to service_role;


insert into public.fbe_migraciones (numero) values (126)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
