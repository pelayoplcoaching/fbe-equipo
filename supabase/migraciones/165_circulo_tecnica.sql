-- =====================================================================
-- FBE Equipo, migración 165: los vídeos que cierran el círculo
--
-- Al ver un vídeo de técnica, el coach dice con un toque cómo va lo que corrigió la vez anterior. Con eso el atleta sabe qué
-- le toca grabar y qué ya hace bien (web/src/logica/circulo-tecnica.js). Aprobado por Pelayo el 2/1/2027.
--   1. video_revisiones.estado: corregido, mejor, igual, bien o corregir (o nada). Solo lo escribe el coach, como el resto de
--      la corrección. No cuenta como «corregir»: no crea ningún aviso. Lo que avisa al atleta es la respuesta del coach.
--   2. video_correcciones() (038), que es lo que lee el atleta, devuelve también el estado. Sigue sin dar ninguna hora.
-- No toca ningún dato que ya exista. Se ejecuta en el SQL Editor después de la 164. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 165 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 165 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 165;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 164) then  -- (2) la anterior
    raise exception 'Falta la migración 164 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Cómo va lo que corrigió
-- ---------------------------------------------------------------------
alter table public.video_revisiones add column if not exists estado text;
alter table public.video_revisiones drop constraint if exists video_revisiones_estado_valido;
alter table public.video_revisiones add constraint video_revisiones_estado_valido
  check (estado is null or estado in ('corregido', 'mejor', 'igual', 'bien', 'corregir'));
comment on column public.video_revisiones.estado is '(165) Cómo va su técnica en ese ejercicio en este vídeo: corregido, mejor o igual frente a lo que le dijo la vez anterior; bien o corregir, si es el primero.';

-- ---------------------------------------------------------------------
-- 2. Lo que lee el atleta: video_correcciones() (038) con el estado
-- ---------------------------------------------------------------------
-- (Cambia lo que devuelve: hay que borrarla y crearla otra vez, con sus permisos de siempre)
drop function if exists public.video_correcciones(uuid[]);
create function public.video_correcciones(p_archivos uuid[])
returns table (archivo_id uuid, atleta_id uuid, puntuacion smallint, checklist jsonb, tempo jsonb, voz_archivo_id uuid, voz_inicio numeric,
               visto_el date, corregido_el date, analisis jsonb, dos_angulos jsonb, estado text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_coach boolean := public.es_coach();
  v_atleta uuid := public.mi_atleta_id();
begin
  if auth.uid() is null or not (v_coach or v_atleta is not null) then
    raise exception 'Necesitas iniciar sesión' using errcode = '42501';
  end if;
  if p_archivos is null or cardinality(p_archivos) > 1000 then
    raise exception 'De 0 a 1000 vídeos de una vez' using errcode = '22023';
  end if;
  return query
    select r.archivo_id, r.atleta_id, r.puntuacion, r.checklist, r.tempo, r.voz_archivo_id, r.voz_inicio::numeric, r.visto_el,
           (r.corregido_en at time zone 'Europe/Madrid')::date, r.analisis, r.dos_angulos, r.estado
    from public.video_revisiones r
    where r.archivo_id = any(p_archivos) and (v_coach or r.atleta_id = v_atleta);
end $$;
revoke all on function public.video_correcciones(uuid[]) from public, anon;
grant execute on function public.video_correcciones(uuid[]) to authenticated, service_role;

insert into public.fbe_migraciones (numero) values (165)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
