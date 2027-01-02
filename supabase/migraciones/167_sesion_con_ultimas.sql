-- =====================================================================
-- FBE Equipo, migración 167: la sesión con «la última vez», de un viaje
--
-- Para enseñar «la última vez» de cada ejercicio, abrir una sesión bajaba las últimas 800 series del atleta (161 KB de media,
-- hasta 267) y luego sus pautas y las fechas de sus sesiones: dos viajes más, casi todo para no usarlo. Esta función devuelve
-- lo de la 166 (sesion_entera) y, además, solo las series que hacen falta: para cada ejercicio de la sesión (lo pautado, sus
-- alternativas y los usados de sustituto), las de la última sesión anterior en que el atleta lo hizo, con sus pautas y la
-- fecha de esas sesiones. Elegido por Pelayo el 2/1/2027 («Prepararla y publicar hoy»).
--   sesion_con_ultimas(p_sesion, p_atleta)
-- Solo lee, y lee COMO QUIEN LLAMA (security invoker): cada tabla aplica sus permisos de siempre. La app la usa si está; si
-- no, sigue como hasta ahora. La 166 se queda (la usan los móviles que aún no se han puesto al día).
-- No toca ningún dato. Se ejecuta en el SQL Editor después de la 166. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 167 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 167 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 167;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 166) then  -- (2) la anterior
    raise exception 'Falta la migración 166 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La sesión entera, con «la última vez» de sus ejercicios
-- ---------------------------------------------------------------------
create or replace function public.sesion_con_ultimas(p_sesion uuid, p_atleta uuid)
returns json
language sql stable security invoker set search_path = '' as $$
  with pa as (select p.* from public.sesion_ejercicios p where p.sesion_id = p_sesion),
       se as (select x.* from public.series x where x.sesion_ejercicio_id in (select pa.id from pa)),
       base as (select e.id, e.alternativas from public.ejercicios e where e.id in (select pa.ejercicio_id from pa)),
       ids as (
         select pa.ejercicio_id as id from pa
         union select unnest(base.alternativas) from base
         union select se.sustituto_id from se where se.sustituto_id is not null),
       -- cada serie del atleta en OTRA sesión, con el ejercicio que hizo de verdad (el sustituto o el pautado), si es de los de esta
       ef as (
         select x.id, x.registrada_en, p.sesion_id, coalesce(x.sustituto_id, p.ejercicio_id) as ej
         from public.series x join public.sesion_ejercicios p on p.id = x.sesion_ejercicio_id
         where x.atleta_id = p_atleta and p.sesion_id <> p_sesion and coalesce(x.sustituto_id, p.ejercicio_id) in (select ids.id from ids)),
       -- la última sesión de cada ejercicio
       ult as (select distinct on (ef.ej) ef.ej, ef.sesion_id from ef order by ef.ej, ef.registrada_en desc, ef.id asc),
       rec as (select x.* from public.series x where x.id in (select ef.id from ef join ult on ult.ej = ef.ej and ult.sesion_id = ef.sesion_id))
  select json_build_object(
    'sesion', (select row_to_json(s) from public.sesiones s where s.id = p_sesion),
    'semana', (select row_to_json(w) from public.semanas w where w.id = (select s.semana_id from public.sesiones s where s.id = p_sesion)),
    'pautados', coalesce((select json_agg(row_to_json(pa) order by pa.orden asc nulls last, pa.id asc) from pa), '[]'::json),
    'series', coalesce((select json_agg(row_to_json(se) order by se.numero asc nulls last, se.id asc) from se), '[]'::json),
    'ejercicios', coalesce((select json_agg(row_to_json(e) order by e.id asc) from public.ejercicios e where e.id in (select ids.id from ids)), '[]'::json),
    'recientes', coalesce((select json_agg(row_to_json(rec) order by rec.registrada_en desc, rec.id asc) from rec), '[]'::json),
    'pautas_recientes', coalesce((select json_agg(row_to_json(p) order by p.id asc) from public.sesion_ejercicios p where p.id in (select rec.sesion_ejercicio_id from rec)), '[]'::json),
    'sesiones_recientes', coalesce((select json_agg(json_build_object('id', s.id, 'fecha_realizada', s.fecha_realizada) order by s.id asc) from public.sesiones s where s.id in (select ult.sesion_id from ult)), '[]'::json));
$$;
comment on function public.sesion_con_ultimas(uuid, uuid) is '(167) Lo de sesion_entera (166) y, de cada ejercicio de la sesión, las series de la última sesión anterior en que el atleta lo hizo, con sus pautas y fechas. Solo lee, con los permisos de quien llama.';
revoke all on function public.sesion_con_ultimas(uuid, uuid) from public, anon;
grant execute on function public.sesion_con_ultimas(uuid, uuid) to authenticated, service_role;

insert into public.fbe_migraciones (numero) values (167)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
