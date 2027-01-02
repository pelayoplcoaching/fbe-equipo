-- =====================================================================
-- FBE Equipo, migración 166: la sesión, de un viaje
--
-- Abrir una sesión pedía a la base, una detrás de otra, la sesión y sus ejercicios, luego su semana, los ejercicios y las
-- series, y luego las alternativas de esos ejercicios: tres viajes encadenados antes de poder pintarla. Esta función lo
-- devuelve todo junto. Elegido por Pelayo el 2/1/2027 («Sesión en 1 viaje»).
--   sesion_entera(p_sesion): la sesión, su semana, lo pautado (en su orden), las series ya hechas, y los ejercicios de lo
--   pautado con sus alternativas y los que se usaron como sustituto.
-- Solo lee, y lee COMO QUIEN LLAMA (security invoker): cada tabla aplica sus permisos de siempre, así que nadie ve con ella
-- nada que no viera ya pidiéndolo tabla a tabla. La app la usa si está; si no, sigue pidiéndolo como hasta ahora.
-- No toca ningún dato. Se ejecuta en el SQL Editor después de la 165. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 166 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 166 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 166;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 165) then  -- (2) la anterior
    raise exception 'Falta la migración 165 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. La sesión entera
-- ---------------------------------------------------------------------
create or replace function public.sesion_entera(p_sesion uuid)
returns json
language sql stable security invoker set search_path = '' as $$
  with pa as (select p.* from public.sesion_ejercicios p where p.sesion_id = p_sesion),
       se as (select x.* from public.series x where x.sesion_ejercicio_id in (select pa.id from pa)),
       base as (select e.id, e.alternativas from public.ejercicios e where e.id in (select pa.ejercicio_id from pa)),
       ids as (
         select base.id from base
         union select unnest(base.alternativas) from base
         union select se.sustituto_id from se where se.sustituto_id is not null)
  select json_build_object(
    'sesion', (select row_to_json(s) from public.sesiones s where s.id = p_sesion),
    'semana', (select row_to_json(w) from public.semanas w where w.id = (select s.semana_id from public.sesiones s where s.id = p_sesion)),
    'pautados', coalesce((select json_agg(row_to_json(pa) order by pa.orden asc nulls last, pa.id asc) from pa), '[]'::json),
    'series', coalesce((select json_agg(row_to_json(se) order by se.numero asc nulls last, se.id asc) from se), '[]'::json),
    'ejercicios', coalesce((select json_agg(row_to_json(e) order by e.id asc) from public.ejercicios e where e.id in (select ids.id from ids)), '[]'::json));
$$;
comment on function public.sesion_entera(uuid) is '(166) Una sesión con su semana, lo pautado, sus series y los ejercicios (con alternativas y sustitutos), de un viaje. Solo lee, con los permisos de quien llama.';
revoke all on function public.sesion_entera(uuid) from public, anon;
grant execute on function public.sesion_entera(uuid) to authenticated, service_role;

insert into public.fbe_migraciones (numero) values (166)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
