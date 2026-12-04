// (3/12/2026, capítulo de descansos entre series, entrega 1) Lo que la app dice del descanso: por qué ese ejercicio lleva
// el suyo y, en la sesión, cuándo descansar poco le está quitando repeticiones. Lógica pura, fuera del arranque: la carga
// la sesión cuando la necesita. Las frases, las aprobadas el 3/12/2026.
import { DESCANSO_TIPO, tipoDescanso, mmss } from './calculos.js';

// ---------- Por qué este descanso (en su «Más» y en la hoja «Descanso») ----------
export const POR_QUE_DESCANSO = {
  aislamiento: 'Trabaja un músculo con poco peso: se recupera pronto.',
  multiarticular: 'Trabajan varios músculos a la vez: necesitan algo más para que la siguiente serie salga igual.',
  basico: 'Mucho músculo, mucho peso y técnica: aquí el descanso es parte del ejercicio.',
};
// → '3:00. Mucho músculo…' solo si el descanso que tiene es el de su tipo de ejercicio (lo haya puesto quien lo haya puesto)
export function porQueDescanso(ejercicio, seg) {
  const t = tipoDescanso(ejercicio);
  return Number(seg) > 0 && Number(seg) === DESCANSO_TIPO[t] && !ejercicio?.por_tiempo ? `${mmss(Number(seg))}. ${POR_QUE_DESCANSO[t]}` : null;
}

// ---------- En la sesión ----------
export const LINEA_PRISA = 'Descansar no es perder el tiempo: con menos de un minuto, la siguiente serie sale peor.';
export const LINEA_HUNDIDA = 'Tres repeticiones menos que en la serie anterior, y entre las dos no llegó a pasar un minuto. Espera al reloj en la siguiente.';
export const PAUSA = { dura: 30, minuto: 60, caen: 3, mitad: 0.5, veces: 2 };
// Entre que se apunta una serie y la siguiente pasa el descanso más lo que dura la serie (se cuentan 30 s, como en
// «Tu descanso de verdad»). → los descansos de verdad, en segundos, entre cada serie y la anterior (null si no se sabe)
export function descansosHechos(series = []) {
  const ss = [...(series || [])].filter((s) => s && Number(s.reps) > 0).sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0));
  return ss.map((s, i) => {
    if (!i) return { serie: s, antes: null, descanso: null };
    const d = (Date.parse(s.registrada_en) - Date.parse(ss[i - 1].registrada_en)) / 1000;
    return { serie: s, antes: ss[i - 1], descanso: Number.isFinite(d) && d > 0 && d < 3600 ? Math.max(0, d - PAUSA.dura) : null };
  });
}
// series: las de ese ejercicio en esta sesión, con la que acaba de apuntar; descanso: el que tiene puesto (segundos | null)
// → null | { clave: 'hundida' | 'prisa', texto }
//   · hundida: la última pierde tres repeticiones o más respecto a la anterior con el mismo peso y entre las dos no pasó
//     un minuto;
//   · prisa: en un ejercicio grande con barra, dos series empezadas con menos de la mitad de su descanso.
// Lo que va por tiempo no cuenta (una plancha no pierde «repeticiones»).
export function avisoDescanso({ series = [], ejercicio = {}, descanso = null } = {}) {
  if (ejercicio?.por_tiempo) return null;
  const hs = descansosHechos(series);
  const u = hs[hs.length - 1];
  if (!u || u.descanso == null) return null;
  const kg = (s) => Number(s.kg) || 0;
  if (u.descanso < PAUSA.minuto && Math.abs(kg(u.serie) - kg(u.antes)) < 1e-9 && Number(u.antes.reps) - Number(u.serie.reps) >= PAUSA.caen) return { clave: 'hundida', texto: LINEA_HUNDIDA };
  const d = Number(descanso) || 0;
  if (tipoDescanso(ejercicio) === 'basico' && d > 0 && u.descanso < d * PAUSA.mitad && hs.filter((h) => h.descanso != null && h.descanso < d * PAUSA.mitad).length >= PAUSA.veces) return { clave: 'prisa', texto: LINEA_PRISA };
  return null;
}
export const claveDescanso = ({ clave, atletaId, sesionId }) => `fbe-descanso-${clave}-${atletaId}-${sesionId}`;
