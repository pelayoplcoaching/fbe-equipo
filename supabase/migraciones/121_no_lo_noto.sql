-- =====================================================================
-- FBE, migración 121: «No lo noto» y los seis movimientos en las plantillas de novato
--
-- Por qué (Pelayo, 3/12/2026, capítulo de selección de ejercicios):
--   * «Lo que prefiero evitar» admite un cuarto motivo, «No lo noto» (no_noto): fuera de los ejercicios grandes, entre dos
--     parecidos conviene el que se nota y gusta. personal_perfil4_guardar es la de la 073 con ese motivo más.
--   * «Novato 2 días» y «Novato 3 días» de FBE Esencial trabajan los seis movimientos básicos: en el de 2 días, el día 2
--     cambia el press de pecho por press de hombros en máquina y el jalón por remo en máquina; en el de 3 días, el día 2
--     cambia las flexiones por press de hombros en máquina. Solo las plantillas: lo que ya tiene cada atleta no se toca.
--     El press de hombros en máquina es el de la biblioteca («Press militar en máquina/inverso»), tal cual; solo si no hay
--     ninguno se crea «Press de hombros en máquina».
--
-- Se ejecuta en el SQL Editor después de schema.sql y las migraciones 002 a 120 (o con instalar.sql en una base nueva).
-- Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 121 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 121 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 121;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 120) then  -- (2) la anterior
    raise exception 'Falta la migración 120 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. «No lo noto» entre los motivos de lo que prefiere evitar (la de la 073 con un motivo más)
-- ---------------------------------------------------------------------
create or replace function public.personal_perfil4_guardar(p_datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_atleta uuid := public.mi_atleta_id();
  v public.personal_atleta;
  v_evitados jsonb; v_material jsonb;
begin
  if v_atleta is null then raise exception 'Solo el atleta guarda lo suyo' using errcode = '42501'; end if;
  if exists (select 1 from public.atletas where id = v_atleta and estado = 'baja') then
    raise exception 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada';
  end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_datos) k where k not in ('evitados', 'material')) then
    raise exception 'Faltan los datos' using errcode = '22023';
  end if;
  select * into v from public.personal_atleta where atleta_id = v_atleta;
  v_evitados := case when p_datos ? 'evitados' then p_datos -> 'evitados' else coalesce(v.evitados, '[]'::jsonb) end;
  v_material := case when p_datos ? 'material' then p_datos -> 'material' else coalesce(v.material, '{}'::jsonb) end;
  if jsonb_typeof(v_evitados) <> 'array' or jsonb_array_length(v_evitados) > 60 then
    raise exception 'Como mucho 60 ejercicios que evitar' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(v_evitados) x
             where jsonb_typeof(x) <> 'object' or (select count(*) from jsonb_object_keys(x)) <> 2
                or coalesce(x ->> 'motivo', '') not in ('gusto', 'molestia', 'material', 'no_noto')
                or coalesce(x ->> 'ejercicio_id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
    raise exception 'Cada ejercicio, con su motivo (no me gusta, me molesta, no tengo el material o no lo noto)' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(v_evitados) x
             where not exists (select 1 from public.ejercicios e where e.id = (x ->> 'ejercicio_id')::uuid))
     or (select count(distinct x ->> 'ejercicio_id') from jsonb_array_elements(v_evitados) x) <> jsonb_array_length(v_evitados) then
    raise exception 'Algún ejercicio no está en la biblioteca (o está repetido)' using errcode = '22023';
  end if;
  if not fbe_privado.material_valido(v_material) then
    raise exception 'Ese material no vale' using errcode = '22023';
  end if;
  insert into public.personal_atleta as t (atleta_id, evitados, material, actualizado_en)
    values (v_atleta, v_evitados, v_material, now())
  -- (revisión) solo lo que viene: guardar lo que evita no pisa el material (ni al revés) si llegan a la vez
  on conflict (atleta_id) do update set evitados = case when p_datos ? 'evitados' then excluded.evitados else t.evitados end,
    material = case when p_datos ? 'material' then excluded.material else t.material end, actualizado_en = now()
  returning * into v;
  return fbe_privado.personal_json(v);
end $$;
comment on function public.personal_perfil4_guardar(jsonb) is 'El atleta guarda los ejercicios que prefiere evitar (con su motivo: no me gusta, me molesta, no tengo el material o no lo noto) y su material de casa y de viaje. Lo ve su coach.';

-- ---------------------------------------------------------------------
-- 2. Las plantillas de novato (el día 2), igual que NOVATO_2 y NOVATO_3 en logica/esencial-plantilla.js
-- ---------------------------------------------------------------------
-- El press de hombros en máquina es el de la biblioteca («Press militar en máquina/inverso»), con su nombre, su vídeo y su
-- técnica: no se renombra nada. Solo si la biblioteca tiene las plantillas de novato y ningún press de hombros en máquina,
-- se crea «Press de hombros en máquina» (como hizo la 091 con la sentadilla a un banco). Una base vacía no se toca.
do $$
declare
  v_hombro uuid;
  v_remo uuid := (select id from public.ejercicios where nombre = 'Remo en máquina' order by creado_en limit 1);
  r record;
begin
  if not exists (select 1 from public.bloques where es_plantilla and atleta_id is null and nombre in ('Novato 2 días · FBE Esencial', 'Novato 3 días · FBE Esencial')) then return; end if;
  select e.id into v_hombro from public.ejercicios e
   where e.nombre in ('Press de hombros en máquina', 'Press militar en máquina/inverso', 'Press militar en máquina') and coalesce(e.activo, true)
   order by array_position(array['Press de hombros en máquina', 'Press militar en máquina/inverso', 'Press militar en máquina'], e.nombre), e.creado_en limit 1;
  if v_hombro is null then
    insert into public.ejercicios (nombre, grupos_musculares, tipo, instrucciones)
    values ('Press de hombros en máquina', array['deltoides', 'triceps'], array['multiarticular'],
            'Siéntate con la espalda apoyada y las empuñaduras a la altura de los hombros. Empuja hacia arriba hasta casi estirar los brazos, sin bloquear los codos de golpe, y baja despacio hasta la altura de las orejas.')
    returning id into v_hombro;
  end if;
  for r in select * from (values
      ('Novato 2 días · FBE Esencial', 'Press de pecho en máquina', 'hombro', 'El día 2, en lugar del press de pecho.'),
      ('Novato 2 días · FBE Esencial', 'Jalón al pecho', 'remo', 'El día 2, en lugar del jalón.'),
      ('Novato 3 días · FBE Esencial', 'Flexiones', 'hombro', 'El día 2, en lugar de las flexiones.')
    ) as t(plantilla, antes, despues, nota) loop
    update public.sesion_ejercicios x
       set ejercicio_id = case r.despues when 'hombro' then v_hombro else v_remo end, notas_coach = r.nota
      from public.sesiones s, public.semanas w, public.bloques b
     where x.sesion_id = s.id and s.semana_id = w.id and w.bloque_id = b.id
       and b.es_plantilla and b.atleta_id is null and b.nombre = r.plantilla and s.orden = 2
       and x.ejercicio_id = (select id from public.ejercicios where nombre = r.antes order by creado_en limit 1)
       and (case r.despues when 'hombro' then v_hombro else v_remo end) is not null;
  end loop;
  update public.bloques set descripcion = 'Desde la semana 5: dos días por semana que no vayan seguidos. El día 1, los cinco ejercicios de siempre; el día 2, press de hombros y remo en lugar del press de pecho y el jalón, para trabajar los seis movimientos básicos. Cada semana, la app te prepara la siguiente a partir de lo que apuntas, con las reglas de progresión de Pelayo.'
   where es_plantilla and atleta_id is null and nombre = 'Novato 2 días · FBE Esencial';
  update public.semanas w set nota_coach = 'Tu plan desde ahora: tres series en los cuatro primeros ejercicios. El día 1, los cinco de siempre, con los kilos de tus marcas; el día 2, press de hombros y remo en lugar del press de pecho y el jalón: busca el peso con el que te sobren 2. Cada semana, la app te prepara la siguiente con lo que apuntas.'
    from public.bloques b
   where w.bloque_id = b.id and b.es_plantilla and b.atleta_id is null and b.nombre = 'Novato 2 días · FBE Esencial' and w.numero = 1;
end $$;

-- ---------------------------------------------------------------------
-- Permisos (como en la 120)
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

insert into public.fbe_migraciones (numero) values (121)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
