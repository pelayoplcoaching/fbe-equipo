-- =====================================================================
-- FBE Equipo, migración 162: tres funciones que cambiaban o vaciaban una tabla sin decir qué filas
--
-- Por qué (captura de Pelayo, 28/12/2026, 16:52: «UPDATE requires a WHERE clause»): Supabase no deja que lo que llega por la app cambie
-- ni vacíe una tabla entera, ni desde dentro de una función. Aquí se dice qué filas (las dos primeras tablas tienen una sola).
--   * garmin_abrir (161): a quién le sale «Tu reloj Garmin».
--   * comunidad_llama_ajustar (141): el porcentaje de la llama del equipo.
--   * borrar_respuestas_apuntadas (038): al eliminar un mensaje con una respuesta en vídeo, o un vídeo que las tiene, vacía la lista de
--     las que se van con él (una lista de paso, que se llena y se vacía en la misma orden).
-- Lo demás de cada función queda igual. No toca ningún dato. test/con-where.test.mjs lo vigila desde ahora en todas las funciones.
--
-- Se ejecuta en el SQL Editor después de la 161. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 162 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 162 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 162;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 161) then  -- (2) la anterior
    raise exception 'Falta la migración 161 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

create or replace function public.garmin_abrir(p_atleta uuid default null, p_si boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach'; end if;
  if p_atleta is null then
    update public.garmin_ajustes set para_todos = coalesce(p_si, false) where unico;
  elsif not exists (select 1 from public.atletas where id = p_atleta) then
    raise exception 'Ese atleta no existe';
  else
    update public.garmin_ajustes set prueba = array_remove(prueba, p_atleta) || case when p_si then array[p_atleta] else '{}'::uuid[] end where unico;
  end if;
  return public.garmin_equipo();
end $$;

create or replace function public.comunidad_llama_ajustar(p_pct integer) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_coach() then raise exception 'Solo el coach cambia esto' using errcode = '42501'; end if;
  if p_pct is null or p_pct not between 30 and 100 then raise exception 'El porcentaje, entre 30 y 100' using errcode = '22023'; end if;
  update public.comunidad_ajustes set llama_pct = p_pct, actualizado_en = now() where id;
  return p_pct;
end $$;

create or replace function fbe_privado.borrar_respuestas_apuntadas() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from fbe_privado.respuestas_por_borrar) then return null; end if;
  -- (primero se vacía la lista: el borrado de abajo vuelve a pasar por aquí)
  with x as (delete from fbe_privado.respuestas_por_borrar where archivo_id is not null returning archivo_id)
  delete from public.archivos a where a.tipo = 'adjunto' and a.id in (select archivo_id from x);
  return null;
end $$;

insert into public.fbe_migraciones (numero) values (162)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
