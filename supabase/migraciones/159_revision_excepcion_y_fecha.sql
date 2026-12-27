-- =====================================================================
-- FBE Equipo, migración 159: revisión por excepción y preparar una fecha
--
-- Por qué (Pelayo, 27/12/2026, 19:23: «Revisión por excepción… Preparar una fecha…»; doc del proyecto
-- «claude/equipo-7-8-9-estado.md»):
--   * revision_ajustes.excepcion: qué es «sin novedad» para el coach (sus condiciones y a quién quiere ver siempre uno a uno), igual
--     en el móvil y en el ordenador. Sin nada, las condiciones de partida.
--   * revisiones_semanales.en_grupo: esa semana se dio por revisado con el grupo, no uno a uno. Sirve para que nadie pase demasiadas
--     semanas seguidas sin que el coach lo mire.
--   * plan_pruebas: de qué es la fecha clave (competición de fuerza, Hyrox, oposición), los intentos y las marcas de cada prueba. Va
--     aparte de plan_fecha_clave porque esa la puede leer el atleta y esto, no.
--   * equipo_159(): dice «sí»; la app la llama para saber que la base ya tiene esto.
-- Todo es del coach (los permisos de esas tablas no cambian) y nada cambia lo que ya hay.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 158 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 159 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 159 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 159;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 158) then  -- (2) la anterior
    raise exception 'Falta la migración 158 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Revisión por excepción
-- ---------------------------------------------------------------------
alter table public.revision_ajustes add column if not exists excepcion jsonb;
alter table public.revision_ajustes drop constraint if exists revision_ajustes_excepcion;
alter table public.revision_ajustes add constraint revision_ajustes_excepcion
  check (excepcion is null or (jsonb_typeof(excepcion) = 'object' and octet_length(excepcion::text) <= 20000));
comment on column public.revision_ajustes.excepcion is 'Qué es «sin novedad» en la revisión semanal (159). Sin nada, las condiciones de partida.';

alter table public.revisiones_semanales add column if not exists en_grupo boolean not null default false;
comment on column public.revisiones_semanales.en_grupo is 'Esa semana se dio por revisado con el grupo de «sin novedad», no uno a uno (159).';

-- ---------------------------------------------------------------------
-- 2. Preparar una fecha
-- ---------------------------------------------------------------------
create table if not exists public.plan_pruebas (
  atleta_id      uuid primary key references public.atletas(id) on delete cascade,
  prueba         jsonb not null,
  actualizado_en timestamptz not null default now()
);
comment on table public.plan_pruebas is 'FBE Equipo (159): de qué es la fecha clave de cada atleta (competición de fuerza, Hyrox u oposición), los intentos y las marcas. Solo lo ve el coach.';
alter table public.plan_pruebas drop constraint if exists plan_pruebas_prueba;
alter table public.plan_pruebas add constraint plan_pruebas_prueba
  check (jsonb_typeof(prueba) = 'object' and coalesce(prueba ->> 'tipo', '') in ('fuerza', 'hyrox', 'oposicion') and octet_length(prueba::text) <= 20000);
alter table public.plan_pruebas enable row level security;
drop policy if exists coach_todo on public.plan_pruebas;
create policy coach_todo on public.plan_pruebas for all to authenticated using (public.es_coach()) with check (public.es_coach());
revoke all on table public.plan_pruebas from public, anon, authenticated;
grant select, insert, update, delete on public.plan_pruebas to authenticated;
grant all on table public.plan_pruebas to service_role;

create or replace function public.equipo_159() returns boolean
language sql immutable set search_path = '' as $$ select true $$;
comment on function public.equipo_159() is 'La base ya tiene lo de la migración 159 (revisión por excepción y preparar una fecha).';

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

insert into public.fbe_migraciones (numero) values (159)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
