-- =====================================================================
-- FBE Equipo, migración 140: «Tu lunes de FBE Esencial», un aviso para el coach
--
-- Por qué (Pelayo, 18/12/2026, 14:09: la tanda del fin de semana, punto 3, con su visto bueno). Lo de FBE Esencial está en el
-- panel del coach, pero solo si entra a mirarlo. Ahora le llega un aviso:
--   * Los lunes a las 9:00 (hora de Madrid), lo de la semana pasada: cuántos de los que van por su cuenta entrenaron (de los
--     activos), altas, bajas (con su motivo, si lo dieron) y cuántos llevan 10 días o más sin entrenar.
--   * El día 1 de cada mes a las 9:00, las tres búsquedas más repetidas en las respuestas sin encontrar nada (el recuento
--     de esencial_consultas, «sin-…»: solo las palabras, nunca quién), para la pregunta del mes o una respuesta nueva.
-- Al tocarlo, Atletas (el panel). Tipo nuevo, «esencial_lunes»: el coach lo puede apagar en sus avisos, como los demás, y
-- respeta el silencio de la noche.
-- Lo hace fbe_privado.esencial_lunes, que el programador llama a las 7:02 y a las 8:02 (hora del servidor, UTC): una de las
-- dos es las 9 en Madrid, en invierno y en verano (tarea «fbe-esencial-lunes»; solo si la base tiene pg_cron). Cada aviso
-- sale una vez (su clave). La función de los avisos (enviar-notificaciones) no cambia: no hay que volver a desplegarla.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 139 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 140 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 140 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 140;» y, después de ella, todas las siguientes.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 139) then  -- (2) la anterior
    raise exception 'Falta la migración 139 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El aviso nuevo, 'esencial_lunes' (la lista de la 115, con él; el coach lo puede apagar en sus avisos)
-- ---------------------------------------------------------------------
alter table public.notificaciones drop constraint if exists notificaciones_validas;
alter table public.notificaciones add constraint notificaciones_validas check (
  tipo in ('respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
           'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'prueba', 'descanso', 'comunidad',
           'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'borrar_cuenta', 'protocolos', 'esencial_lunes')
  and char_length(titulo) between 1 and 80
  and (cuerpo is null or char_length(cuerpo) <= 160)
  and (url in ('#hoy', '#semana', '#checkin', '#progreso', '#perfil', '#atletas', '#revisar', '#cuenta', '#mensajes', '#equipo')
       or url ~ '^#hoy/[a-z_]{2,20}$'
       or url ~ '^#mensajes/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or url ~ '^#equipo/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or url ~ '^#videos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(@[0-9]{1,4}(\.[0-9])?)?$')
  and char_length(clave) between 1 and 100
  and estado in ('pendiente', 'enviando', 'enviada', 'caducada', 'fallida')
  and (canal is null or canal in ('push', 'email'))
  and intentos between 0 and 100
  and (error is null or char_length(error) <= 200)
) not valid;
alter table public.preferencias_notificaciones drop constraint if exists preferencias_notificaciones_validas;
alter table public.preferencias_notificaciones add constraint preferencias_notificaciones_validas check (
  desactivados <@ array['respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario',
                        'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'descanso', 'comunidad',
                        'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'protocolos', 'esencial_lunes']::text[]
  and hora_manana between time '05:00' and time '12:00' and extract(second from hora_manana) = 0
  and hora_tarde between time '12:00' and time '23:30' and extract(second from hora_tarde) = 0
  and dia_checkin between 1 and 7
  and (silencio_desde is null) = (silencio_hasta is null)
  and (silencio_desde is null or (silencio_desde <> silencio_hasta
       and extract(second from silencio_desde) = 0 and extract(second from silencio_hasta) = 0))
);

-- ---------------------------------------------------------------------
-- 2. El aviso de los lunes (y el del día 1)
-- ---------------------------------------------------------------------
create or replace function fbe_privado.esencial_lunes(p_ahora timestamptz default now())
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_lunes date;
  v_desde date;
  v_hasta date;
  v_activos integer;
  v_entrenaron integer;
  v_altas integer;
  v_bajas integer;
  v_motivos text;
  v_parados integer;
  v_cuerpo text;
  v_busq text;
  v_ini date;
  v_fin date;
  v_coach uuid;
  v_n integer := 0;
begin
  if extract(hour from v_local) <> 9 then return 0; end if;
  v_lunes := v_hoy - (extract(isodow from v_local)::integer - 1);
  -- Los lunes: lo de la semana pasada (de lunes a domingo)
  if extract(isodow from v_local) = 1 then
    v_desde := v_lunes - 7;
    v_hasta := v_lunes - 1;
    select count(*) into v_activos from public.atletas a where a.modalidad = 'por_su_cuenta' and a.estado = 'activo';
    select count(distinct b.atleta_id) into v_entrenaron
      from public.sesiones s join public.semanas w on w.id = s.semana_id join public.bloques b on b.id = w.bloque_id
      join public.atletas a on a.id = b.atleta_id
      where a.modalidad = 'por_su_cuenta' and s.completada and s.fecha_realizada between v_desde and v_hasta;
    select count(*) into v_altas from public.atletas a
      where a.modalidad = 'por_su_cuenta' and (a.creado_en at time zone 'Europe/Madrid')::date between v_desde and v_hasta;
    select coalesce(sum(x.n), 0)::integer,
           string_agg(x.motivo || case when x.n > 1 then ' ' || x.n else '' end, ', ' order by x.n desc, x.motivo)
      into v_bajas, v_motivos
      from (select case b.motivo when 'tiempo' then 'tiempo' when 'precio' then 'precio' when 'seguimiento' then 'seguimiento'
                                  when 'app' then 'la app' when 'resultados' then 'resultados' else 'otro' end as motivo,
                   count(*) as n
              from public.esencial_bajas b
              where (b.creada_en at time zone 'Europe/Madrid')::date between v_desde and v_hasta
              group by 1) x;
    select count(*) into v_parados from public.atletas a
      where a.modalidad = 'por_su_cuenta' and a.estado = 'activo'
        and (a.creado_en at time zone 'Europe/Madrid')::date <= v_hoy - 10
        and not exists (select 1 from public.sesiones s join public.semanas w on w.id = s.semana_id
                          join public.bloques b on b.id = w.bloque_id
                        where b.atleta_id = a.id and s.completada and s.fecha_realizada > v_hoy - 10);
    if v_activos > 0 or v_altas > 0 or v_bajas > 0 then
      v_cuerpo := 'La semana pasada entrenaron ' || v_entrenaron || ' de ' || v_activos || '. Altas: ' || v_altas
        || '. Bajas: ' || v_bajas || coalesce(' (' || v_motivos || ')', '') || '.'
        || case when v_parados > 0 then ' Para mirar: ' || v_parados || case when v_parados = 1 then ' lleva' else ' llevan' end
                || ' 10 días o más sin entrenar.' else '' end;
      for v_coach in select p.id from public.perfiles p where p.rol = 'coach' loop
        if fbe_privado.notificar(v_coach, 'esencial_lunes', 'Tu lunes de FBE Esencial', v_cuerpo, '#atletas',
                                 'esencial-lunes:' || v_lunes::text, p_ahora, p_ahora + interval '12 hours') then
          v_n := v_n + 1;
        end if;
      end loop;
    end if;
  end if;
  -- El día 1: lo más buscado sin respuesta el mes pasado (por las semanas que empezaron en él)
  if extract(day from v_local) = 1 then
    v_ini := (date_trunc('month', v_local) - interval '1 month')::date;
    v_fin := date_trunc('month', v_local)::date - 1;
    select string_agg('«' || replace(substr(x.clave, 5), '-', ' ') || '» (' || x.n || ')', ', ' order by x.n desc, x.clave)
      into v_busq
      from (select c.clave, sum(c.n)::integer as n from public.esencial_consultas c
              where c.clave like 'sin-%' and c.semana between v_ini and v_fin
              group by c.clave order by sum(c.n) desc, c.clave limit 3) x;
    if v_busq is not null then
      for v_coach in select p.id from public.perfiles p where p.rol = 'coach' loop
        if fbe_privado.notificar(v_coach, 'esencial_lunes', 'Lo que buscan en FBE Esencial',
             'Lo más buscado sin respuesta en ' || (array['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
               'septiembre', 'octubre', 'noviembre', 'diciembre'])[extract(month from v_ini)::integer] || ': ' || v_busq || '.',
             '#atletas', 'esencial-mes:' || to_char(v_ini, 'YYYY-MM'), p_ahora, p_ahora + interval '12 hours') then
          v_n := v_n + 1;
        end if;
      end loop;
    end if;
  end if;
  return v_n;
end $$;
comment on function fbe_privado.esencial_lunes(timestamptz) is 'FBE Esencial: el aviso del coach de los lunes a las 9 (la semana pasada) y el del día 1 (lo más buscado sin respuesta). Lo llama el programador; cada aviso, una vez.';

-- ---------------------------------------------------------------------
-- 3. El programador: a las 7:02 y a las 8:02 UTC (una de las dos es las 9 en Madrid)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      execute $q$select cron.schedule('fbe-esencial-lunes', '2 7,8 * * *', 'select fbe_privado.esencial_lunes()')$q$;
      raise notice 'FBE: el aviso de los lunes de FBE Esencial, programado (tarea fbe-esencial-lunes).';
    exception when others then
      raise warning 'FBE: no se ha podido programar el aviso de los lunes de FBE Esencial (%).', sqlerrm;
    end;
  else
    raise notice 'FBE: sin pg_cron, el aviso de los lunes no se programa (actívalo en Database → Extensions y repite esta migración).';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 139)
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

insert into public.fbe_migraciones (numero) values (140)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
