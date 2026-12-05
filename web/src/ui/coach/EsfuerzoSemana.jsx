// (4/12/2026, capítulo de esfuerzo, punto 19) «Esfuerzo de la semana» de un atleta, para su coach: cómo se reparten sus
// series (lejos del límite, cerca y al límite), su calibración, las señales de que puede estar quedándose corto y las
// series de referencia de esa semana. Sale en la revisión semanal (con lo que ya trae su detalle) y en su ficha (lo pide
// aquí, de la semana en curso). Solo se enseña: no cambia nada de su programación.
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { hoyISO, lunesDe, sumarDias } from '../../logica/fechas.js';
import { TITULO_ESFUERZO_SEMANA } from '../../logica/esfuerzo-revision.js';
import { ORDEN_LUCES, NOMBRE_LUZ, lineaLucesCoach, fraseCoach } from '../../logica/luces.js';

// e: lo de datos/api-esfuerzo.js ({ texto, senales, calibracion, referencias }) | null
export function BloqueEsfuerzo({ e }) {
  if (!e) return null;
  return (
    <div class="pila-xs" data-rev-esfuerzo="">
      <span class="peq secundario fb6-titulo"><Icono n="rayo" />{TITULO_ESFUERZO_SEMANA}</span>
      {e.texto && <p class="peq" data-rev-reparto="">{e.texto}</p>}
      {/* (5/12/2026, belleza 6.24 y 6.25) la barra apilada del reparto, con su leyenda */}
      {e.reparto?.total > 0 && (
        <div class="fb6-reparto" aria-hidden="true">
          <span class="fb6-reparto-b">{[['lejos', e.reparto.lejos], ['cerca', e.reparto.cerca], ['limite', e.reparto.limite]].filter(([, n]) => n > 0).map(([k, n]) => <i key={k} data-k={k} style={{ flexGrow: n }} />)}</span>
          <span class="fb6-reparto-l mini terciario"><span data-k="lejos">lejos del límite</span><span data-k="cerca">cerca</span><span data-k="limite">al límite</span></span>
        </div>
      )}
      {e.calibracion && <p class="fila-envolver"><span class={`chip ${e.calibracion.clave === 'bien' ? 'ok' : 'aviso'}`} data-rev-calibracion="">{e.calibracion.texto}</span></p>}
      {e.senales?.length > 0 && <ul class="rev-comentarios fb6-senales">{e.senales.map((t) => <li key={t} data-rev-senal=""><Icono n="alerta" /><span>{t}</span></li>)}</ul>}
      {e.referencias?.length > 0 && <ul class="rev-comentarios">{e.referencias.map((r) => <li key={r.id} data-rev-referencia=""><span>{r.texto}</span></li>)}</ul>}
      {/* (capítulo de técnicas avanzadas, punto 15) lo que hizo de más con sus técnicas */}
      {e.deMas?.length > 0 && <div class="pila-xs" data-rev-de-mas=""><p class="mini secundario">Lo que hizo de más con sus técnicas</p><ul class="rev-comentarios fb6-demas">{e.deMas.map((t) => <li key={t}><Icono n="rayo" /><span>{(() => { /* (belleza 12.30) lo que hizo de más, en negrita (mismo texto) */ const i = t.indexOf(': '); return i < 0 ? t : <>{t.slice(0, i + 2)}<b>{t.slice(i + 2)}</b></>; })()}</span></li>)}</ul></div>}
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

// (5/12/2026, belleza 6.33) el icono de cada luz, dentro de su chip
const ICONO_LUZ = { constancia: 'calendario', recuperacion: 'sueno', esfuerzo: 'rayo', series: 'ordenar' };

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
      <span class="peq secundario fb6-titulo"><Icono n="calendario" />{titulo}</span>
      <p class="fila-envolver fb6-luces">{ORDEN_LUCES.map((k) => <span key={k} class={`chip ${r.luces[k] === 'verde' ? 'ok' : 'aviso'}`}><Icono n={ICONO_LUZ[k]} />{NOMBRE_LUZ[k]}<span class="sr">: {r.luces[k] === 'verde' ? 'bien' : 'a mejorar'}</span></span>)}</p>
      {/* (belleza 9.23) lo que toca arreglar, en negrita (mismo texto) */}
      <p class="peq">{r.ambar.length ? <><b>{lineaLucesCoach(primer, r)}</b> {fraseCoach(r)}</> : fraseCoach(r)}</p>
    </div>
  );
}
