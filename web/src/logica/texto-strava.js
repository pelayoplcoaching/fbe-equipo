// «Copiar para Strava» (29/12/2026): la sesión escrita serie a serie, para pegarla en la app de Strava («Añadir ejercicios» →
// «Texto»). La app no se conecta con Strava: el texto lo pega quien entrena. Una línea por serie porque es la forma que Pelayo
// probó en su iPhone: reconoció los ejercicios en español, los kilos de cada serie y los decimales con coma. Puro: la prueba,
// test/texto-strava.test.mjs.
import { pesoTxt } from './unidades.js';

const positivo = (v) => (v !== null && v !== '' && Number(v) > 0 ? Number(v) : null);

// Los ejercicios de la sesión con sus series hechas, en su orden: [{ nombre, seg?, series: [{ kg?, reps? }] }]. Solo kilos y
// repeticiones (o segundos, en la plancha): ni el esfuerzo ni las notas. Con un cambio de ejercicio, cada serie en el que hizo.
export function seriesPorEjercicio(ejercicios = [], hechas = {}, porId = {}) {
  const out = new Map();
  for (const e of ejercicios) {
    const series = Object.values(hechas[e.id] || {}).sort((a, b) => Number(a.numero) - Number(b.numero));
    for (const s of series) {
      const kg = positivo(s.kg), reps = positivo(s.reps);
      if (reps == null && (kg == null || s.reps != null)) continue;
      const suyo = (s.sustituto_id && porId[s.sustituto_id]) || e.ejercicio || {};
      const id = s.sustituto_id || e.ejercicio_id;
      const x = out.get(id) || { nombre: suyo.nombre || 'Ejercicio', ...(suyo.por_tiempo ? { seg: true } : {}), series: [] };
      x.series.push({ ...(kg != null ? { kg } : {}), ...(reps != null ? { reps } : {}) });
      out.set(id, x);
    }
  }
  return [...out.values()];
}

const cuanto = (n, seg) => (seg ? `${n} ${n === 1 ? 'segundo' : 'segundos'}` : `${n} ${n === 1 ? 'repetici\u00f3n' : 'repeticiones'}`);
const linea = (s, seg) => [s.reps != null ? cuanto(s.reps, seg) : '', s.kg != null ? pesoTxt(s.kg, 2) : ''].filter(Boolean).join(' con ');

export const textoStrava = (porSerie = []) => porSerie.filter((x) => x.series?.length)
  .map((x) => [x.nombre, ...x.series.map((s, i) => `Serie ${i + 1}: ${linea(s, x.seg)}`)].join('\n')).join('\n\n');
