-- =====================================================================
-- FBE Equipo, migración 163: «Primeras 4 semanas» en casa (FBE Esencial)
--
-- Por qué (repaso del 28/12/2026; aprobado por Pelayo a las 20:31): quien contesta que nunca ha entrenado y que entrena en casa recibía
-- las cuatro semanas de la guía, que son de gimnasio (prensa, press en máquina y jalón). Ahora recibe las mismas cuatro semanas (dos
-- días, las mismas series, el mismo esfuerzo y las marcas en la cuarta) con ejercicios que puede hacer allí:
--   * prensa → sentadilla a un banco;
--   * peso muerto rumano con mancuernas → el mismo si tiene mancuernas; si no, puente de glúteo;
--   * press de pecho en máquina → flexiones;
--   * jalón → con mancuernas, remo con mancuerna a una mano; con gomas, remo con goma; sin nada, remo con mochila;
--   * plancha → igual.
-- Lo mismo que cambiosEnCasa() de web/src/logica/esencial-casa.js (test/esencial-casa.test.mjs lo comprueba).
--   1. Un ejercicio nuevo en la biblioteca: «Remo con mochila» (si ya hay uno con ese nombre, no se toca).
--   2. fbe_privado.esencial_en_casa(): cambia los ejercicios de un plan recién copiado.
--   3. fbe_privado.esencial_asignar(): la de la 123, con una línea más.
-- No toca ningún plan que ya exista. Se ejecuta en el SQL Editor después de la 162. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 163 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 163 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 163;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 162) then  -- (2) la anterior
    raise exception 'Falta la migración 162 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. «Remo con mochila» (solo en una biblioteca que tenga los de la guía: una base vacía no se toca)
-- ---------------------------------------------------------------------
insert into public.ejercicios (nombre, grupos_musculares, tipo, por_tiempo)
select 'Remo con mochila', array['espalda', 'biceps'], array['multiarticular'], false
 where exists (select 1 from public.ejercicios where nombre = 'Prensa de piernas')
   and not exists (select 1 from public.ejercicios where lower(btrim(nombre)) = 'remo con mochila');

-- ---------------------------------------------------------------------
-- 2. Un plan recién copiado de «Primeras 4 semanas», en su versión para casa
-- ---------------------------------------------------------------------
create or replace function fbe_privado.esencial_en_casa(p_bloque uuid, p_lugar text, p_material text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pesas boolean := 'mancuernas' = any (coalesce(p_material, array[]::text[]));
  v_gomas boolean := 'gomas' = any (coalesce(p_material, array[]::text[]));
  v_de uuid;
  v_a uuid;
  r record;
begin
  if coalesce(p_lugar, 'gimnasio') in ('gimnasio', 'gimnasio_basico') then return; end if;
  if not exists (select 1 from public.bloques where id = p_bloque and atleta_id is not null and nombre = 'Primeras 4 semanas') then return; end if;
  for r in select * from (values
      ('Prensa de piernas', array['Sentadilla a un banco'], case when v_pesas then 'Empieza sin peso (deja los kilos en blanco), en un banco o una silla que no se mueva. Si se te hace fácil, coge una mancuerna.' else 'Empieza sin peso (deja los kilos en blanco), en un banco o una silla que no se mueva. Si se te hace fácil, coge una mochila con peso.' end, true),
      ('Peso muerto rumano con mancuernas', array['Puente de glúteo'], 'Empieza sin peso (deja los kilos en blanco). Si se te hace fácil, apoya una mochila con peso en la cadera.', not v_pesas),
      ('Press de pecho en máquina', array['Flexiones'], 'Sin peso (deja los kilos en blanco). Con más o menos inclinación según tu nivel: cuanto más altas apoyes las manos, más fácil.', true),
      ('Jalón al pecho', case when v_pesas then array['Remo con mancuerna a una mano', 'Remo con mancuerna'] when v_gomas then array['Remo con goma sentado', 'Remo con banda'] else array['Remo con mochila'] end,
        case when v_pesas then 'Con una mancuerna, primero un brazo y luego el otro: las repeticiones son de cada brazo.' when v_gomas then 'Con la goma. Si se te hace fácil, cógela más corta.' else 'Con una mochila cargada con libros o botellas. Si se te hace fácil, mete más peso.' end, true),
      ('Plancha abdominal', array['Plancha abdominal'], null, not v_pesas)
    ) as t(de, a, nota, toca) where t.toca loop
    select id into v_de from public.ejercicios where nombre = r.de order by creado_en limit 1;
    -- (el primero de los que valen que esté en la biblioteca; si no hay ninguno, se queda el de la guía)
    select e.id into v_a from unnest(r.a) with ordinality as n(nombre, orden) join public.ejercicios e on e.nombre = n.nombre order by n.orden, e.creado_en limit 1;
    continue when v_de is null or v_a is null;
    update public.sesion_ejercicios x set ejercicio_id = v_a, notas_coach = r.nota
      from public.sesiones s join public.semanas w on w.id = s.semana_id
     where s.id = x.sesion_id and w.bloque_id = p_bloque and x.ejercicio_id = v_de;
  end loop;
  update public.bloques set descripcion = 'La guía del vídeo, en su versión para casa: dos días por semana que no vayan seguidos y la misma sesión las cuatro semanas. En la cuarta, tus marcas: el punto de partida para todo lo que venga.'
   where id = p_bloque;
end $$;
revoke all on function fbe_privado.esencial_en_casa(uuid, text, text[]) from public, anon, authenticated;
comment on function fbe_privado.esencial_en_casa(uuid, text, text[]) is '(163) «Primeras 4 semanas» para quien entrena en casa o al aire libre: los mismos días, series y esfuerzo, con otros ejercicios.';

-- ---------------------------------------------------------------------
-- 3. Su plan, al asignarlo: la de la 123 con la línea «(163)»
-- ---------------------------------------------------------------------
create or replace function fbe_privado.esencial_asignar(p_id uuid, p_hoy date default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := p_id;
  v_at public.atletas;
  v_c public.cuestionarios;
  v_nombre text;
  v_pl uuid;
  v_hoy date := coalesce(p_hoy, (now() at time zone 'Europe/Madrid')::date);
  v_lunes date;
  v_inicio date;
  v_bloque uuid;
begin
  if v_id is null then raise exception 'No hay atleta' using errcode = 'P0002'; end if;
  select * into v_at from public.atletas where id = v_id;
  if not found then raise exception 'Ese atleta no existe' using errcode = 'P0002'; end if;
  if v_at.modalidad <> 'por_su_cuenta' then raise exception 'Solo para quien va por su cuenta (FBE Esencial)' using errcode = '22023'; end if;
  -- Ya tiene su plan
  select id into v_bloque from public.bloques where atleta_id = v_id and not es_plantilla and estado in ('activo', 'ajustado', 'planificado') order by fecha_inicio desc nulls last limit 1;
  if v_bloque is not null then
    return jsonb_build_object('bloque', v_bloque, 'nuevo', false);
  end if;
  select * into v_c from public.cuestionarios where atleta_id = v_id;
  if not found or v_c.completado_en is null or v_c.resultado is null then
    raise exception 'Antes, el cuestionario (con la parte de salud)' using errcode = '22023';
  end if;
  if v_c.resultado <> 'sin_valoracion' and v_at.visto_bueno_en is null then
    raise exception 'Antes de empezar, el visto bueno médico' using errcode = '22023';
  end if;
  -- (099) La criba: quien nunca ha entrenado, o lleva menos de un año y está parado o no se maneja con los movimientos:
  -- «Primeras 4 semanas». Los demás: la rutina que hayan elegido de su catálogo; sin elegir, la de su cuestionario.
  if coalesce(v_c.experiencia, 'ninguna') = 'ninguna'
     or (v_c.experiencia = 'menos_1' and ((v_c.gustos ->> 'ahora') = 'parado' or (v_c.gustos ->> 'tecnica') = 'no')) then
    v_nombre := 'Primeras 4 semanas';
  else
    v_nombre := coalesce(
      (select b.nombre from public.bloques b where b.es_plantilla and b.esencial_catalogo and b.nombre = v_at.esencial_plantilla
         and b.nombre <> 'Primeras 4 semanas' limit 1),
      fbe_privado.esencial_plantilla(v_c.experiencia, v_c.dias_semana, v_c.lugar, v_c.material));
  end if;
  select id into v_pl from public.bloques where es_plantilla and nombre = v_nombre order by creado_en limit 1;
  if v_pl is null then
    select id into v_pl from public.bloques where es_plantilla and nombre = 'Primeras 4 semanas' order by creado_en limit 1;
  end if;
  if v_pl is null then raise exception 'No está la plantilla «Primeras 4 semanas»' using errcode = 'P0002'; end if;
  -- Su lunes: el de su tanda si aún no ha llegado; si ya llegó (esta semana) o pasó, este lunes (de lunes a miércoles) o el
  -- siguiente; sin tanda, el próximo lunes
  v_lunes := fbe_privado.lunes_de(v_hoy);
  v_inicio := case when v_at.esencial_inicio is null then case when v_hoy = v_lunes then v_hoy else v_lunes + 7 end
                   when v_at.esencial_inicio > v_lunes then v_at.esencial_inicio
                   -- (097) su lunes ya ha llegado (esta semana) o pasó: este lunes hasta el miércoles; desde el jueves, el
                   -- siguiente (sin una semana 1 perdida)
                   when v_hoy - v_lunes <= 2 then v_lunes
                   else v_lunes + 7 end;
  v_bloque := fbe_privado.esencial_copiar_plantilla(v_pl, v_id, v_inicio);
  -- (163) quien entrena en casa o al aire libre: las mismas cuatro semanas, con ejercicios que puede hacer allí
  perform fbe_privado.esencial_en_casa(v_bloque, v_c.lugar, v_c.material);
  -- (118) las rutinas de hipertrofia llevan su esfuerzo (RPE y la última serie en la nota): en «te sobran», con lo de Pelayo
  perform fbe_privado.esencial_esfuerzo_hipertrofia(w.id) from public.semanas w where w.bloque_id = v_bloque;
  -- (099) las plantillas de la biblioteca no llevan esfuerzo. (123) De partida, según el ejercicio: los grandes, «te sobran
  -- 2-3»; máquinas, poleas y el resto de multiarticulares, 2; los pequeños, 1-2 (menos en lo que va por tiempo)
  update public.sesion_ejercicios x set rir_objetivo = fbe_privado.esencial_sobran_partida(e.tipo)
  from public.sesiones s, public.semanas w, public.ejercicios e
  where s.id = x.sesion_id and w.id = s.semana_id and w.bloque_id = v_bloque and e.id = x.ejercicio_id
    and x.rir_objetivo is null and x.rpe_objetivo is null and not coalesce(e.por_tiempo, false);
  return jsonb_build_object('bloque', v_bloque, 'nuevo', true, 'plantilla', (select nombre from public.bloques where id = v_pl), 'inicio', v_inicio);
end $$;

insert into public.fbe_migraciones (numero) values (163)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
