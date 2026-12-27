-- =====================================================================
-- FBE Equipo, migración 160: tu tensión y tus analíticas
--
-- Por qué (Pelayo, 27/12/2026, 20:16: «Tensión y analíticas. Se apuntan, se ven junto al entreno y salen en una hoja para su médico. La
-- app no interpreta nada»; doc del proyecto «claude/tension-y-analiticas-estado.md»):
--   * apuntes_permiso: el consentimiento de cada atleta SOLO para esto (el de salud de siempre no nombra ni la tensión ni las
--     analíticas) y si quiere que lo vea también su coach. De entrada, no.
--   * tension_tomas: cada toma de tensión: las dos cifras, el pulso si lo apunta, el día, la hora y una nota.
--   * analiticas: cada analítica: su día, lo que escribe de cada valor (nombre, valor, unidad y el rango que pone su laboratorio) y una nota.
--   * tension_puede(atleta): quién lo ve: el atleta, lo suyo; el coach, solo si el atleta lo ha encendido. Escribir, solo el atleta.
--   * tension_160(): dice «sí»; la app la llama para saber que la base ya tiene esto.
-- Las tomas y las analíticas cuelgan del permiso: si el atleta lo retira (borra su fila), se borran con él. La base no calcula ni
-- compara nada con los números: solo mira que sean números posibles. Nada de esto toca el plan ni avisa a nadie.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 159 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 160 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 160 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 160;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 159) then  -- (2) la anterior
    raise exception 'Falta la migración 159 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El consentimiento de esto, y si lo ve el coach
-- ---------------------------------------------------------------------
create table if not exists public.apuntes_permiso (
  atleta_id      uuid primary key references public.atletas(id) on delete cascade,
  dado_en        timestamptz not null default now(),
  version        text not null,
  ve_coach       boolean not null default false,
  actualizado_en timestamptz not null default now()
);
comment on table public.apuntes_permiso is 'Tu tensión y tus analíticas (160): el consentimiento de cada atleta solo para esto y si lo ve su coach. Al borrar la fila se borran sus tomas y sus analíticas.';
alter table public.apuntes_permiso drop constraint if exists apuntes_permiso_version;
alter table public.apuntes_permiso add constraint apuntes_permiso_version check (length(version) between 1 and 40);

-- ---------------------------------------------------------------------
-- 2. La tensión y las analíticas
-- ---------------------------------------------------------------------
create table if not exists public.tension_tomas (
  id         uuid primary key default gen_random_uuid(),
  atleta_id  uuid not null references public.apuntes_permiso(atleta_id) on delete cascade,
  fecha      date not null,
  hora       time,
  sistolica  smallint not null,
  diastolica smallint not null,
  pulso      smallint,
  nota       text,
  creado_en  timestamptz not null default now()
);
comment on table public.tension_tomas is 'Tu tensión (160): cada toma, como la escribe el atleta. La app no la interpreta.';
alter table public.tension_tomas drop constraint if exists tension_tomas_validas;
alter table public.tension_tomas add constraint tension_tomas_validas check (
  sistolica between 40 and 300 and diastolica between 20 and 200 and sistolica > diastolica
  and (pulso is null or pulso between 20 and 250) and (nota is null or length(nota) between 1 and 200)
  and fecha between date '1990-01-01' and date '2100-12-31');
create index if not exists tension_tomas_atleta on public.tension_tomas (atleta_id, fecha desc);

create table if not exists public.analiticas (
  id         uuid primary key default gen_random_uuid(),
  atleta_id  uuid not null references public.apuntes_permiso(atleta_id) on delete cascade,
  fecha      date not null,
  valores    jsonb not null,
  nota       text,
  creado_en  timestamptz not null default now()
);
comment on table public.analiticas is 'Tus analíticas (160): cada una, con sus valores como los escribe el atleta: [{ n: nombre, v: valor, u: unidad, r: rango de su laboratorio }]. La app no los interpreta.';
alter table public.analiticas drop constraint if exists analiticas_validas;
alter table public.analiticas add constraint analiticas_validas check (
  case when jsonb_typeof(valores) = 'array' then jsonb_array_length(valores) between 1 and 60 else false end
  and octet_length(valores::text) <= 20000 and (nota is null or length(nota) between 1 and 500)
  and fecha between date '1990-01-01' and date '2100-12-31');
create index if not exists analiticas_atleta on public.analiticas (atleta_id, fecha desc);

-- ---------------------------------------------------------------------
-- 3. Quién ve y quién escribe
-- ---------------------------------------------------------------------
create or replace function public.tension_puede(p_atleta uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.apuntes_permiso x where x.atleta_id = p_atleta
    and (x.atleta_id = public.mi_atleta_id() or (x.ve_coach and public.es_coach())))
$$;
comment on function public.tension_puede(uuid) is 'Quién ve la tensión y las analíticas de un atleta (160): él y, si lo ha encendido, su coach.';

alter table public.apuntes_permiso enable row level security;
alter table public.tension_tomas enable row level security;
alter table public.analiticas enable row level security;

drop policy if exists ver on public.apuntes_permiso;
create policy ver on public.apuntes_permiso for select to authenticated
  using (atleta_id = public.mi_atleta_id() or (ve_coach and public.es_coach()));
drop policy if exists dar on public.apuntes_permiso;
create policy dar on public.apuntes_permiso for insert to authenticated with check (atleta_id = public.mi_atleta_id());
drop policy if exists cambiar on public.apuntes_permiso;
create policy cambiar on public.apuntes_permiso for update to authenticated
  using (atleta_id = public.mi_atleta_id()) with check (atleta_id = public.mi_atleta_id());
drop policy if exists retirar on public.apuntes_permiso;
create policy retirar on public.apuntes_permiso for delete to authenticated using (atleta_id = public.mi_atleta_id());

do $$
declare t text;
begin
  foreach t in array array['tension_tomas', 'analiticas'] loop
    execute format('drop policy if exists ver on public.%I', t);
    execute format('create policy ver on public.%I for select to authenticated using (public.tension_puede(atleta_id))', t);
    execute format('drop policy if exists apuntar on public.%I', t);
    execute format('create policy apuntar on public.%I for insert to authenticated with check (atleta_id = public.mi_atleta_id())', t);
    execute format('drop policy if exists cambiar on public.%I', t);
    execute format('create policy cambiar on public.%I for update to authenticated using (atleta_id = public.mi_atleta_id()) with check (atleta_id = public.mi_atleta_id())', t);
    execute format('drop policy if exists borrar on public.%I', t);
    execute format('create policy borrar on public.%I for delete to authenticated using (atleta_id = public.mi_atleta_id())', t);
    -- (como lo demás suyo: de baja, lo ve, lo descarga y lo borra, pero no apunta nada nuevo)
    execute format('drop trigger if exists %I on public.%I', t || '_exigir_alta', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.exigir_alta()', t || '_exigir_alta', t);
  end loop;
end $$;

revoke all on table public.apuntes_permiso, public.tension_tomas, public.analiticas from public, anon, authenticated;
grant select, insert, update, delete on public.apuntes_permiso, public.tension_tomas, public.analiticas to authenticated;
grant all on table public.apuntes_permiso, public.tension_tomas, public.analiticas to service_role;

create or replace function public.tension_160() returns boolean
language sql immutable set search_path = '' as $$ select true $$;
comment on function public.tension_160() is 'La base ya tiene lo de la migración 160 (tu tensión y tus analíticas).';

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

insert into public.fbe_migraciones (numero) values (160)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
