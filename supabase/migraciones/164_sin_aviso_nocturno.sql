-- =====================================================================
-- FBE Equipo, migración 164: sin el aviso de la tarde de la nutrición
--
-- Por qué (1/1/2027; decisión de Pelayo de las 21:04): «¿Apuntas lo que has comido hoy?» llegaba cada tarde a quien tiene plan de
-- nutrición y no había apuntado el día, y casi nadie lo apunta: el aviso se repetía sin servir de nada. Se quita. También deja de
-- nombrarse la nutrición en el de los hábitos.
--   1. public.crear_recordatorios(): la misma de la 111, con el trozo de la tarde cambiado: solo los hábitos que le faltan de hoy.
-- Sigue igual todo lo demás: los hábitos, la sesión del día, el check-in, las comidas y pesarse a la hora que cada uno enciende (129)
-- y «¿Te pesas esta semana?» de FBE Esencial.
-- Se cambia solo ese trozo de la función que ya tiene la base (no se vuelve a escribir entera) y, si no lo encuentra tal cual, se
-- para sin tocar nada. Se ejecuta en el SQL Editor después de la 163. Se puede repetir sin romper nada.
-- =====================================================================

do $$
declare v smallint;
begin
  select max(numero) into v from public.fbe_migraciones;
  if v > 164 then  -- (1) número de esta migración
    raise exception 'Esta base ya tiene la migración %: repetir la 164 desharía sus cambios. Ejecuta solo las que te falten.', to_char(v, 'FM000')
      using hint = 'Si de verdad hace falta repetirla: ejecuta antes «delete from public.fbe_migraciones where numero > 164;» y, después de ella, todas las siguientes en orden.';
  end if;
  if not exists (select 1 from public.fbe_migraciones where numero = 163) then  -- (2) la anterior
    raise exception 'Falta la migración 163 (esta base va por la %). Ejecuta las migraciones en orden.', to_char(coalesce(v, 0), 'FM000');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. El aviso de la tarde, solo con los hábitos
-- ---------------------------------------------------------------------
do $patch$
declare
  -- (pegada desde Windows, la función lleva un retorno de más en cada línea: se compara y se guarda sin ellos)
  v_def text := replace(pg_get_functiondef('public.crear_recordatorios(timestamptz)'::regprocedure), chr(13), '');
  v_ini constant text := '  -- Por la tarde, una sola: los hábitos que hoy le hacen falta';
  v_fin constant text := '  -- (v0.69, 041) El domingo por la tarde, el resumen de la semana del equipo';
  v_a int := strpos(v_def, v_ini);
  v_b int := strpos(v_def, v_fin);
  v_viejo text;
  v_nuevo constant text := replace($trozo$  -- Por la tarde, una sola: los hábitos que hoy le hacen falta (los diarios sin apuntar y los de x días a la
  -- semana que ya no llegan si se salta hoy). (164) La nutrición sin apuntar ya no se recuerda
  with x as materialized (
    select * from (
    select d.perfil_id, d.hora_tarde,
      (
        select count(*) from public.habitos h
        where h.atleta_id = d.atleta_id and h.activo
          and not exists (select 1 from public.registros_habito r where r.habito_id = h.id and r.fecha = v_hoy)
          and h.dias_semana - (
            select count(*) from public.registros_habito r
            where r.habito_id = h.id and r.fecha >= v_lunes and r.fecha < v_hoy
              and case when h.tipo = 'si_no' then r.valor >= 1
                       when h.sentido = 'al_menos' then r.valor >= h.objetivo
                       else r.valor <= h.objetivo end
          ) >= 8 - v_dow
      ) as habitos
    from fbe_privado.destinatarios d
    where d.salud and not ('habitos' = any (d.desactivados))
      and v_local >= v_hoy + d.hora_tarde and v_local < v_hoy + d.hora_tarde + interval '2 hours'
    ) y
    where y.habitos > 0
  )
  select count(*) into v_m from x
  where fbe_privado.notificar_seguro(x.perfil_id, 'habitos',
          case when x.habitos = 1 then 'Te queda un hábito de hoy' else 'Te quedan ' || x.habitos || ' hábitos de hoy' end,
          'Apúntalo en Hoy antes de que acabe el día.',
          '#hoy', 'recordatorio_tarde:' || v_hoy, p_ahora,
          (v_hoy + x.hora_tarde + interval '4 hours') at time zone 'Europe/Madrid');
  v_n := v_n + v_m;

$trozo$, chr(13), '');
begin
  if v_a = 0 or v_b <= v_a then
    raise exception 'La función de los recordatorios no es la que esperaba la 164: no se ha cambiado nada. Díselo a Claude.';
  end if;
  v_viejo := substr(v_def, v_a, v_b - v_a);
  if v_viejo = v_nuevo then return; end if;  -- ya estaba
  -- Solo si el trozo es el de la 111 (con la nutrición y una sola llamada)
  if strpos(v_viejo, '¿Apuntas lo que has comido hoy?') = 0 or strpos(v_viejo, 'public.registros_nutricion') = 0
     or length(v_viejo) - length(replace(v_viejo, 'notificar_seguro', '')) <> length('notificar_seguro') then
    raise exception 'El aviso de la tarde no es el que esperaba la 164: no se ha cambiado nada. Díselo a Claude.';
  end if;
  execute substr(v_def, 1, v_a - 1) || v_nuevo || substr(v_def, v_b);
end $patch$;

insert into public.fbe_migraciones (numero) values (164)  -- (3) número de esta migración
  on conflict (numero) do update set aplicada_en = excluded.aplicada_en;
