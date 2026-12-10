-- =====================================================================
-- FBE Equipo, migración 129: los recordatorios de nutrición que enciende cada atleta (sus comidas, a su hora, y pesarse)
--
-- Por qué (Pelayo, 9/12/2026, la vuelta a la nutrición, mejora 10: «Recordatorios de comidas y de pesarse, si el atleta
-- quiere»; visto bueno a las tandas el 9/12):
--   * Hasta ahora hay un solo recordatorio de nutrición, por la tarde, si no ha apuntado el día (y, en FBE Esencial, «¿Te
--     pesas esta semana?»). Lo nuevo es opcional y lo enciende cada uno en Ajustes → Avisos:
--       - Sus comidas: a la hora que elija para cada comida, «Te toca: Pollo al curry con arroz», solo si en el menú de hoy
--         tiene algo en esa comida y aún no lo ha marcado (lo de comer fuera no cuenta). Uno por comida y día.
--       - Pesarse: los días de la semana y a la hora que elija, «¿Te pesas hoy?», si hoy no ha apuntado su peso. Solo a quien
--         contestó que NO tiene antecedente de trastorno de la conducta alimentaria (cuestionarios.tca = false) y no tiene el
--         SCOFF positivo: la misma regla del aviso de pesarse de FBE Esencial (104 y 106). A los demás no se les ofrece.
--   * Lo elegido vive en el árbol (123), clave 'comida:avisos': { "comidas": { "comida": "14:30", … }, "peso": { "dias":
--     [1, 3, 5], "hora": "07:30" } } (los días, de 1 = lunes a 7 = domingo). No hay tablas ni columnas nuevas.
--   * Salen con el tipo de aviso «Nutrición» de siempre (quien lo tiene apagado en Ajustes → Avisos no recibe ninguno), solo
--     con el consentimiento de datos de salud, nunca con la asesoría en pausa, a su hora (el «no molestar» no los retrasa,
--     como los demás recordatorios con hora) y caducan a las 2 horas (las comidas) o a las 3 (pesarse).
--   * Van en la pasada de siempre (crear_recordatorios_apuntes, como los de los suplementos y los protocolos): no hace falta
--     volver a desplegar la función del servidor. Si esta parte fallara, los demás recordatorios salen igual.
--   No se guarda nada nuevo de nadie salvo esas horas, que elige él y puede quitar cuando quiera.
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 128 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada. Sin ella, la app funciona igual: lo nuevo no sale.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 129 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 129 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 129;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 128) then  -- (2) la anterior
    raise exception 'Falta la migración 128 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Los avisos: sus comidas a su hora y pesarse
-- ---------------------------------------------------------------------
-- Una hora «HH:MM» bien escrita, o null (lo guardado lo escribe la app, pero no nos fiamos: una hora rara no rompe la pasada)
create or replace function fbe_privado.hora_de(t text) returns time
language sql immutable set search_path = '' as $$
  select case when t ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then t::time end
$$;

create or replace function fbe_privado.recordatorios_comida(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_dow integer := extract(isodow from (p_ahora at time zone 'Europe/Madrid'))::integer;
  v_n integer := 0;
  v_m integer;
begin
  -- Sus comidas: a su hora y durante la hora siguiente, lo que tiene hoy en el menú en esa comida y aún no ha marcado
  with c as materialized (
    select d.perfil_id, d.atleta_id, t.key as toma, fbe_privado.hora_de(t.value) as hora
    from fbe_privado.destinatarios d
    join public.esencial_arbol s on s.atleta_id = d.atleta_id and s.clave = 'comida:avisos'
    cross join lateral jsonb_each_text(case when jsonb_typeof(s.valor -> 'comidas') = 'object' then s.valor -> 'comidas' else '{}'::jsonb end) t
    where d.salud and not ('nutricion' = any (d.desactivados)) and public.toma_valida(t.key)
  ), x as materialized (
    select c.perfil_id, c.toma, c.hora, m.n, m.texto
    from c
    cross join lateral (
      select count(*) as n, (array_agg(e.texto order by e.orden, e.creado_en))[1] as texto
      from public.menu_comidas e
      where e.atleta_id = c.atleta_id and e.fecha = v_hoy and e.toma = c.toma and not e.hecho and not e.fuera
    ) m
    where c.hora is not null and v_local >= v_hoy + c.hora and v_local < v_hoy + c.hora + interval '1 hour' and m.n > 0
  )
  select count(*) into v_m from x
  where fbe_privado.notificar_seguro(x.perfil_id, 'nutricion',
          'Te toca: ' || left(x.texto, 60) || case when x.n > 1 then ' y ' || least(x.n - 1, 9) || ' más' else '' end,
          'Lo tienes en tu menú de hoy. Márcalo cuando te lo comas.',
          '#hoy', 'recordatorio_comida:' || x.toma || ':' || v_hoy, p_ahora,
          (v_hoy + x.hora + interval '2 hours') at time zone 'Europe/Madrid');
  v_n := v_n + v_m;

  -- Pesarse: los días que eligió, a su hora y durante la hora siguiente, si hoy no hay peso. Nunca con antecedente de TCA
  -- ni con el SCOFF positivo (la regla del aviso de pesarse de FBE Esencial): hace falta que conste que no
  with x as materialized (
    select d.perfil_id, fbe_privado.hora_de(s.valor #>> '{peso,hora}') as hora
    from fbe_privado.destinatarios d
    join public.esencial_arbol s on s.atleta_id = d.atleta_id and s.clave = 'comida:avisos'
    join public.cuestionarios c on c.atleta_id = d.atleta_id and c.tca is false
      and (select count(*) from jsonb_each(coalesce(c.nutricion_salud -> 'scoff', '{}'::jsonb)) q where q.value = 'true'::jsonb) < 2
    where d.salud and not ('nutricion' = any (d.desactivados))
      and jsonb_typeof(s.valor #> '{peso,dias}') = 'array' and (s.valor #> '{peso,dias}') @> to_jsonb(v_dow)
      and not exists (select 1 from public.pesos p where p.atleta_id = d.atleta_id and p.fecha = v_hoy)
  )
  select count(*) into v_m from x
  where x.hora is not null and v_local >= v_hoy + x.hora and v_local < v_hoy + x.hora + interval '1 hour'
    and fbe_privado.notificar_seguro(x.perfil_id, 'nutricion', '¿Te pesas hoy?',
          'Por la mañana y en ayunas, como siempre. Lo apuntas en Hoy.',
          '#hoy', 'recordatorio_peso:' || v_hoy, p_ahora,
          (v_hoy + x.hora + interval '3 hours') at time zone 'Europe/Madrid');
  v_n := v_n + v_m;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 2. La pasada de los recordatorios (la de la 115), con los de las comidas. Si esa parte fallara, lo demás sale igual
-- ---------------------------------------------------------------------
create or replace function public.crear_recordatorios_apuntes(p_ahora timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := p_ahora at time zone 'Europe/Madrid';
  v_hoy date := (p_ahora at time zone 'Europe/Madrid')::date;
  v_n integer := 0;
begin
  perform fbe_privado.solo_servidor();
  with x as materialized (
    select d.perfil_id, d.hora_tarde, count(v.apunte) as n
    from fbe_privado.destinatarios d
    join public.apuntes_vistos v on v.atleta_id = d.atleta_id and v.proxima is not null and v.proxima <= v_hoy
    where not ('repaso' = any (d.desactivados))
      and v_local >= v_hoy + d.hora_tarde - interval '2 hours' and v_local < v_hoy + d.hora_tarde
      and not exists (select 1 from public.bloques b
                      join public.semanas w on w.bloque_id = b.id
                      join public.sesiones s on s.semana_id = w.id and s.dia_previsto = v_hoy
                      where b.atleta_id = d.atleta_id and not b.es_plantilla and b.estado not in ('cancelado', 'finalizado'))
    group by d.perfil_id, d.hora_tarde
    having count(v.apunte) >= 3
  )
  select count(*) into v_n from x
  where fbe_privado.notificar_seguro(x.perfil_id, 'repaso',
          'Tienes ' || least(x.n, 99) || ' apuntes por repasar',
          'Un par de minutos y no se te olvidan. Están en Semana, en «Tus apuntes».',
          '#semana', 'recordatorio_repaso:' || v_hoy, p_ahora,
          (v_hoy + x.hora_tarde + interval '2 hours') at time zone 'Europe/Madrid');
  -- (077) y, en la misma pasada, los avisos de los suplementos (así no hace falta volver a desplegar la función del servidor).
  -- (revisión) Si esa parte fallara, los de los apuntes salen igual
  begin
    v_n := v_n + fbe_privado.recordatorios_suplementos(p_ahora);
  exception when others then
    raise warning 'FBE: avisos de suplementos no creados: %', sqlerrm;
  end;
  -- (115) y los de los protocolos
  begin
    v_n := v_n + fbe_privado.recordatorios_protocolos(p_ahora);
  exception when others then
    raise warning 'FBE: avisos de protocolos no creados: %', sqlerrm;
  end;
  -- (129) y los de la nutrición que cada uno enciende: sus comidas a su hora y pesarse
  begin
    v_n := v_n + fbe_privado.recordatorios_comida(p_ahora);
  exception when others then
    raise warning 'FBE: avisos de las comidas no creados: %', sqlerrm;
  end;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 3. Lo que la app necesita saber
-- ---------------------------------------------------------------------
-- La app la llama para saber que la base ya tiene la 129 (y ofrecer los avisos)
create or replace function public.nutricion_avisos_129() returns boolean language sql immutable as $$ select true $$;
-- ¿Se le puede ofrecer el aviso de pesarse? (la misma regla que usa la pasada: consta que no hay antecedente de TCA y el
-- SCOFF no es positivo). Solo de uno mismo (o el coach, de cualquiera)
create or replace function public.nutricion_aviso_peso(p_atleta uuid default null) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_atleta uuid := coalesce(p_atleta, public.mi_atleta_id());
begin
  if v_atleta is null or not (public.es_coach() or v_atleta = public.mi_atleta_id()) then return false; end if;
  return exists (select 1 from public.cuestionarios c where c.atleta_id = v_atleta and c.tca is false
    and (select count(*) from jsonb_each(coalesce(c.nutricion_salud -> 'scoff', '{}'::jsonb)) q where q.value = 'true'::jsonb) < 2);
end $$;

-- ---------------------------------------------------------------------
-- 4. Permisos (como en la 128)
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

insert into public.fbe_migraciones (numero) values (129)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
