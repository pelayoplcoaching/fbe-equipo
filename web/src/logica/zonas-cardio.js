// (1.0.4, 15/12/2026) Las zonas de pulso de cada cardio. Pelayo, 09:15: «la de las zonas de pulso en cada cardio».
// Al traer un cardio de Salud (ui/atleta/CardioSalud.jsx), el iPhone da sus pulsaciones (FbeSalud.pulsoEntreno). Aquí:
//   · con las zonas del corredor (las de su ficha de carrera: zonasFC), el tiempo en cada una (f: 'fbe');
//   · si no tiene, las que calcula Salud con iOS 27 (las zonas de Salud del atleta, f: 'apple');
//   · y el pulso medio y el máximo.
// Se guarda en lo hecho del cardio (cardio_hecho.zonas = { s: [segundos en Z1…Z5], f }, fc_media y fc_max; migración 132),
// solo con el consentimiento de datos de salud. Las pulsaciones no se guardan. Puro: test/zonas-menopausia.test.mjs.
import { zonasValidas } from './cardio.js';

// Cada muestra cuenta hasta la siguiente, como mucho TOPE_HUECO segundos (si el reloj deja de medir un rato, ese hueco no
// suma a ninguna zona) y la última, TOPE_HUECO o hasta el final del entreno.
const TOPE_HUECO = 30;

// limites: [inicio de Z2, Z3, Z4, Z5] en lpm (limitesZonas de logica/carrera.js)
export function zonaDe(lpm, limites) {
  let z = 1;
  for (const l of limites) if (lpm >= l) z++;
  return z;
}

// muestras: [[segundo desde el inicio, lpm]] en orden; duracion: lo que duró (s) → [s en Z1…Z5] o null
export function tiempoEnZonas(muestras, limites, duracion = null) {
  if (!Array.isArray(limites) || limites.length !== 4 || !Array.isArray(muestras) || muestras.length < 2) return null;
  const m = muestras.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]) && x[1] >= 30 && x[1] <= 250).sort((a, b) => a[0] - b[0]);
  if (m.length < 2) return null;
  const s = [0, 0, 0, 0, 0];
  for (let i = 0; i < m.length; i++) {
    const fin = i + 1 < m.length ? m[i + 1][0] : Math.min(m[i][0] + TOPE_HUECO, Number.isFinite(duracion) ? duracion : m[i][0] + TOPE_HUECO);
    const d = Math.max(0, Math.min(TOPE_HUECO, fin - m[i][0]));
    s[zonaDe(m[i][1], limites) - 1] += d;
  }
  const total = s.reduce((a, x) => a + x, 0);
  return total >= 60 ? s.map((x) => Math.round(x)) : null;
}

// El pulso medio (por tiempo, como las zonas) y el máximo, en lpm enteros
export function pulsoMedioMax(muestras) {
  const m = (Array.isArray(muestras) ? muestras : []).filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && x[1] >= 30 && x[1] <= 250).sort((a, b) => a[0] - b[0]);
  if (m.length < 2) return null;
  let suma = 0, t = 0;
  for (let i = 0; i < m.length - 1; i++) { const d = Math.min(TOPE_HUECO, m[i + 1][0] - m[i][0]); suma += m[i][1] * d; t += d; }
  if (!t) return null;
  const media = Math.round(suma / t), max = Math.max(...m.map((x) => x[1]));
  return media >= 40 && media <= 230 && max >= media && max <= 240 ? { fc_media: media, fc_max: max } : null;
}

// Lo que da el iPhone (pulsoEntreno) y los límites de sus zonas (o null) → { zonas?, fc_media?, fc_max? } para lo hecho
export function zonasDeSalud(pulso, limites = null) {
  if (!pulso || typeof pulso !== 'object') return {};
  const out = {};
  const propias = limites ? tiempoEnZonas(pulso.muestras, limites, pulso.duracion) : null;
  if (propias) out.zonas = { s: propias, f: 'fbe' };
  else if (zonasValidas({ s: pulso.zonasApple, f: 'apple' }) && pulso.zonasApple.reduce((a, x) => a + x, 0) >= 60) out.zonas = { s: pulso.zonasApple.map(Math.round), f: 'apple' };
  const fc = pulsoMedioMax(pulso.muestras);
  if (fc) Object.assign(out, fc);
  return out;
}

// (la forma que guarda la base vive en logica/cardio.js, que va al arrancar: aquí se reexporta)
export { zonasValidas };

// Para enseñar: [{ z, min, pct }] y el texto de quién las calcula
export function zonasParaVer(z) {
  if (!zonasValidas(z)) return null;
  const total = z.s.reduce((a, x) => a + x, 0) || 1;
  return { filas: z.s.map((x, i) => ({ z: i + 1, min: Math.round(x / 60), pct: Math.round((x / total) * 100) })),
    fuente: z.f === 'fbe' ? 'Con tus zonas de carrera' : 'Con tus zonas de Salud' };
}
