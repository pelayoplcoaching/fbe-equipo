// (4/12/2026, capítulo de esfuerzo, punto 18) «Tu ojo, al corregir un vídeo»: el coach dice cuántas repeticiones le
// sobraban al atleta en la serie del vídeo. Se guarda como una serie de referencia vista por su coach (origen 'coach',
// migración 122): alimenta su calibración y el atleta ve las dos cifras, la suya y la de su coach.
const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const fmt = (n) => String(n).replace('.', ',');

export const PREGUNTA_SOBRABAN = '¿Cuántas le sobraban?';
// (4 = «4 o más»)
export const OPCIONES_SOBRABAN = [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4 o más']];
export const textoSobraban = (n) => (num(n) == null ? '' : num(n) >= 4 ? '4 o más' : fmt(num(n)));

// Lo que apuntó el atleta que le sobraba en esa serie (10 − su RPE); sin esfuerzo apuntado, null
export function dichoDeSerie(serie) {
  const r = num(serie?.rpe);
  return r != null && r > 0 && r <= 10 ? Math.round((10 - r) * 10) / 10 : null;
}
// ¿Se le puede preguntar? El vídeo tiene que ser de una serie hecha, con su esfuerzo apuntado (si no, no hay con qué comparar)
export const puedeOjo = (video) => !!(video?.atleta_id && (video?.ejercicio?.id || video?.ejercicio_id) && video?.sesion_ejercicio_id && num(video?.serie?.numero) >= 1
  && num(video?.serie?.reps) >= 1 && dichoDeSerie(video.serie) != null);
// La fila que se guarda (o null si no se puede): las repeticiones de la serie, lo que dijo él y lo que vio su coach
export function filaOjo(video, real) {
  const r = num(real);
  if (!puedeOjo(video) || r == null || r < 0) return null;
  const reps = Math.min(100, Math.round(num(video.serie.reps)));
  return { atleta_id: video.atleta_id, ejercicio_id: video.ejercicio?.id || video.ejercicio_id, sesion_ejercicio_id: video.sesion_ejercicio_id, numero: Math.round(num(video.serie.numero)),
    usuales: reps, hechas: reps, dicho: dichoDeSerie(video.serie), real: Math.min(4, Math.round(r)), origen: 'coach' };
}

// ---------- La sugerencia, si el coach ha marcado el tempo del vídeo ----------
// reps: [[empieza la bajada, abajo, arriba], …] (segundos). Cuánto más lenta sube la última repetición que la primera,
// en %; null con menos de dos repeticiones marcadas
export function lentitud(reps = []) {
  const sube = (r) => (Array.isArray(r) && r.length === 3 ? num(r[2]) - num(r[1]) : null);
  if (!Array.isArray(reps) || reps.length < 2) return null;
  const a = sube(reps[0]), z = sube(reps[reps.length - 1]);
  if (!(a > 0) || !(z > 0)) return null;
  return Math.round((z / a - 1) * 100);
}
// Si la última sube poco más lenta que la primera (hasta un 30 %), es que quedaba margen: se le sugiere al coach. Si se
// frena más, no se sugiere nada: lo decide su ojo.
export const LENTA_POCO = 30;
export function sugerenciaOjo(reps = []) {
  const x = lentitud(reps);
  if (x == null || x > LENTA_POCO) return null;
  return x > 0 ? `La última repetición, un ${x} % más lenta que la primera: probablemente le sobraban varias.` : 'La última repetición, tan rápida como la primera: probablemente le sobraban varias.';
}

// ---------- Lo que ve el atleta ----------
export const textoDosCifras = (dicho, visto) => (num(dicho) == null || num(visto) == null ? '' : `Tú apuntaste que te sobraban ${fmt(num(dicho))}; tu coach vio ${textoSobraban(visto)}.`);
