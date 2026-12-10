-- =====================================================================
-- FBE, migración 122: la serie de referencia y la calibración del esfuerzo
--
-- Por qué (Pelayo, 3/12/2026, capítulo de esfuerzo): casi todo el mundo se queda más lejos del límite de lo que cree. De
-- vez en cuando, en la última serie de un ejercicio seguro (máquina, polea o uno pequeño), el atleta hace sus repeticiones
-- de siempre y sigue hasta que no le sale otra bien hecha: lo que hace de más es lo que le sobraba de verdad. Con eso la
-- app sabe cuánto se queda corto (su calibración). En FBE Esencial la propone la app y el motor lo tiene en cuenta; en FBE
-- Equipo la pide su coach y la app solo lo enseña.
--
--   * series_referencia: cada serie de referencia hecha (o lo que vio su coach al corregir un vídeo, origen 'coach'): sus
--     repeticiones de siempre, las que hizo, lo que venía diciendo que le sobraba y lo que le sobraba de verdad. La
--     calibración no se guarda: se calcula de aquí.
--   * referencia_permisos: quién puede hacerlas cuando el coach lo decide a mano. Sin fila, lo decide su cuestionario
--     (nunca con la tensión alta, embarazo o posparto, o si necesitó el visto bueno médico).
--   * sesion_ejercicios.referencia: el coach le pide una serie de referencia en ese ejercicio.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 121 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: lo nuevo no sale.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 122 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 122 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 122;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 121) then  -- (2) la anterior
    raise exception 'Falta la migración 121 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Las series de referencia
-- ---------------------------------------------------------------------
create table if not exists public.series_referencia (
  id                  uuid primary key default gen_random_uuid(),
  atleta_id           uuid not null references public.atletas(id) on delete cascade,
  ejercicio_id        uuid not null references public.ejercicios(id) on delete cascade,
  sesion_ejercicio_id uuid references public.sesion_ejercicios(id) on delete set null,
  numero              smallint check (numero between 1 and 30),
  fecha               date not null default (now() at time zone 'Europe/Madrid')::date,
  usuales             smallint not null check (usuales between 1 and 100),   -- sus repeticiones de siempre en esa serie
  hechas              smallint not null check (hechas between 1 and 200),    -- las que hizo, hasta el límite
  dicho               numeric(3,1) not null check (dicho between 0 and 10),  -- lo que venía diciendo que le sobraba
  real                smallint not null check (real between 0 and 100),      -- lo que le sobraba de verdad
  origen              text not null default 'app' check (origen in ('app', 'coach')),
  subir               boolean,                                               -- «Subir» / «Ahora no» cuando se queda algo corto
  creado_en           timestamptz not null default now()
);
create unique index if not exists series_referencia_serie on public.series_referencia (sesion_ejercicio_id, numero) where sesion_ejercicio_id is not null and origen = 'app';
create index if not exists series_referencia_atleta on public.series_referencia (atleta_id, fecha desc);
comment on table public.series_referencia is 'Series de referencia: lo que le sobraba de verdad al atleta frente a lo que decía (o lo que vio su coach en un vídeo, origen coach). De aquí sale su calibración.';
drop trigger if exists series_referencia_exigir_alta on public.series_referencia;
create trigger series_referencia_exigir_alta before insert or update on public.series_referencia
  for each row execute function public.exigir_alta();
alter table public.series_referencia enable row level security;
drop policy if exists coach_todo on public.series_referencia;
create policy coach_todo on public.series_referencia for all to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists atleta_ver on public.series_referencia;
create policy atleta_ver on public.series_referencia for select to authenticated using (atleta_id = public.mi_atleta_id());
drop policy if exists atleta_crear on public.series_referencia;
create policy atleta_crear on public.series_referencia for insert to authenticated with check (atleta_id = public.mi_atleta_id() and origen = 'app');
drop policy if exists atleta_cambiar on public.series_referencia;
create policy atleta_cambiar on public.series_referencia for update to authenticated
  using (atleta_id = public.mi_atleta_id() and origen = 'app') with check (atleta_id = public.mi_atleta_id() and origen = 'app');
-- (si quita la serie, se va con ella)
drop policy if exists atleta_borrar on public.series_referencia;
create policy atleta_borrar on public.series_referencia for delete to authenticated using (atleta_id = public.mi_atleta_id() and origen = 'app');
grant select, insert, update, delete on public.series_referencia to authenticated;

-- ---------------------------------------------------------------------
-- 2. Quién puede hacerlas, cuando el coach lo decide a mano
-- ---------------------------------------------------------------------
create table if not exists public.referencia_permisos (
  atleta_id  uuid primary key references public.atletas(id) on delete cascade,
  permitido  boolean not null,
  puesto_en  timestamptz not null default now()
);
comment on table public.referencia_permisos is 'Si el atleta puede hacer series de referencia cuando su coach lo decide a mano. Sin fila, lo decide su cuestionario.';
alter table public.referencia_permisos enable row level security;
drop policy if exists coach_todo on public.referencia_permisos;
create policy coach_todo on public.referencia_permisos for all to authenticated using (public.es_coach()) with check (public.es_coach());
drop policy if exists atleta_ver on public.referencia_permisos;
create policy atleta_ver on public.referencia_permisos for select to authenticated using (atleta_id = public.mi_atleta_id());
grant select, insert, update, delete on public.referencia_permisos to authenticated;

-- ---------------------------------------------------------------------
-- 3. El coach le pide una serie de referencia en un ejercicio de su plan
-- ---------------------------------------------------------------------
alter table public.sesion_ejercicios add column if not exists referencia boolean not null default false;
comment on column public.sesion_ejercicios.referencia is 'Su coach le pide una serie de referencia en este ejercicio (en su última serie).';

-- ---------------------------------------------------------------------
-- Permisos (como en la 121)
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

insert into public.fbe_migraciones (numero) values (122)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
