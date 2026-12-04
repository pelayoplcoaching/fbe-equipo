// (4/12/2026, capítulo de esfuerzo, punto 19) «Esfuerzo de la semana» de un atleta, para su coach: cómo se reparten sus
// series (lejos del límite, cerca y al límite), su calibración, las señales de que puede estar quedándose corto y las
// series de referencia de esa semana. Sale en la revisión semanal (con lo que ya trae su detalle) y en su ficha (lo pide
// aquí, de la semana en curso). Solo se enseña: no cambia nada de su programación.
import { useApp, useCarga } from '../comunes.jsx';
import { hoyISO, lunesDe, sumarDias } from '../../logica/fechas.js';
import { TITULO_ESFUERZO_SEMANA } from '../../logica/esfuerzo-revision.js';
import { ORDEN_LUCES, NOMBRE_LUZ, lineaLucesCoach, fraseCoach } from '../../logica/luces.js';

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
      {/* (capítulo de técnicas avanzadas, punto 15) lo que hizo de más con sus técnicas */}
      {e.deMas?.length > 0 && <div class="pila-xs" data-rev-de-mas=""><p class="mini secundario">Lo que hizo de más con sus técnicas</p><ul class="rev-comentarios">{e.deMas.map((t) => <li key={t}><span>{t}</span></li>)}</ul></div>}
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
  // (capítulo de distribución y frecuencia) y sus cuatro luces de la semana pasada (la última entera)
  return (
    <>
      {d.datos && <section class="seccion seg-apartado" id="seg-a-esfuerzo" aria-label={TITULO_ESFUERZO_SEMANA}><BloqueEsfuerzo e={d.datos} /></section>}
      <LucesCoach atletaId={atleta.id} nombre={atleta.nombre || ''} lunes={sumarDias(lunesDe(hoyISO()), -7)} titulo="La semana pasada, en cuatro luces" />
    </>
  );
}

// (4/12/2026, capítulo de distribución y frecuencia, punto 7) Las cuatro luces de la semana de un atleta, para su coach:
// constancia, recuperación, esfuerzo y series, con cuáles están en ámbar y lo primero que arreglar. Se piden aparte (leen
// su semana entera) y, si esa semana no dice nada, no sale. Solo se enseña.
export function LucesCoach({ atletaId, nombre = '', lunes, titulo = 'Su semana, en cuatro luces' }) {
  const { api, backend } = useApp();
  const d = useCarga(() => import('../../datos/api-luces.js').then((L) => L.lucesDeAtleta({ api, backend }, atletaId, lunes)).catch(() => null), [atletaId, lunes]);
  const r = d.datos;
  if (!r) return null;
  const primer = String(nombre || '').trim().split(/\s+/)[0] || '';
  return (
    <div class="pila-xs" data-luces-coach={ORDEN_LUCES.map((k) => r.luces[k][0]).join('')}>
      <span class="peq secundario">{titulo}</span>
      <p class="fila-envolver">{ORDEN_LUCES.map((k) => <span key={k} class={`chip ${r.luces[k] === 'verde' ? 'ok' : 'aviso'}`}>{NOMBRE_LUZ[k]}<span class="sr">: {r.luces[k] === 'verde' ? 'bien' : 'a mejorar'}</span></span>)}</p>
      <p class="peq">{r.ambar.length ? `${lineaLucesCoach(primer, r)} ${fraseCoach(r)}` : fraseCoach(r)}</p>
    </div>
  );
}
