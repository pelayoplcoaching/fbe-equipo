// (4/12/2026, capítulo de esfuerzo, punto 19) «Esfuerzo de la semana» de un atleta, para su coach: cómo se reparten sus
// series (lejos del límite, cerca y al límite), su calibración, las señales de que puede estar quedándose corto y las
// series de referencia de esa semana. Sale en la revisión semanal (con lo que ya trae su detalle) y en su ficha (lo pide
// aquí, de la semana en curso). Solo se enseña: no cambia nada de su programación.
import { useApp, useCarga } from '../comunes.jsx';
import { hoyISO, lunesDe } from '../../logica/fechas.js';
import { TITULO_ESFUERZO_SEMANA } from '../../logica/esfuerzo-revision.js';

// e: lo de datos/api-esfuerzo.js ({ texto, senales, calibracion, referencias }) | null
export function BloqueEsfuerzo({ e }) {
  if (!e) return null;
  return (
    <div class="pila-xs" data-rev-esfuerzo="">
      <span class="peq secundario">{TITULO_ESFUERZO_SEMANA}</span>
      {e.texto && <p class="peq" data-rev-reparto="">{e.texto}</p>}
      {e.calibracion && <p class="fila-envolver"><span class={`chip ${e.calibracion.clave === 'bien' ? 'ok' : 'aviso'}`} data-rev-calibracion="">{e.calibracion.texto}</span></p>}
      {e.senales?.length > 0 && <ul class="rev-comentarios">{e.senales.map((t) => <li key={t} data-rev-senal=""><span>{t}</span></li>)}</ul>}
      {e.referencias?.length > 0 && <ul class="rev-comentarios">{e.referencias.map((r) => <li key={r.id} data-rev-referencia=""><span>{r.texto}</span></li>)}</ul>}
    </div>
  );
}

// En su ficha: el de la semana en curso (sin nada que decir, no sale)
export function EsfuerzoSemanaFicha({ atleta }) {
  const { api, backend } = useApp();
  const d = useCarga(async () => {
    const [m, series] = await Promise.all([import('../../datos/api-esfuerzo.js'), api.historial(atleta.id).catch(() => [])]);
    return m.deLaSemana(backend, atleta.id, series, lunesDe(hoyISO()), atleta.nombre || '').catch(() => null);
  }, [atleta.id]);
  if (!d.datos) return null;
  return <section class="seccion seg-apartado" id="seg-a-esfuerzo" aria-label={TITULO_ESFUERZO_SEMANA}><BloqueEsfuerzo e={d.datos} /></section>;
}
