// El formato de validacion-camara/puntos/: los números tal como los guarda pose.mjs (x, y con cinco decimales; la visibilidad, con
// tres; el tiempo, en millonésimas), sin redondear más: con menos, 4 de 80 series cambiaban de recuento. Cada valor va como
// diferencia con el fotograma anterior (se comprime mucho mejor). Un fotograma sin nadie va como 0.
export const PUNTOS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const N = PUNTOS.length * 3, E = [1e5, 1e5, 1e3];
const DEL_VIDEO = ['id', 'fuente', 'ejercicio', 'ejercicio_app', 'atleta', 'kg', 'vista', 'w', 'h', 'dur', 'serie', 'reps', 'levantamientos'];

export function empaquetar(v, pose) {
  const antes = new Array(N).fill(0), t = [], kp = [];
  let ta = 0;
  for (const f of pose.fotos) {
    const ms = Math.round(f.t * 1e6); t.push(ms - ta); ta = ms;
    if (!Array.isArray(f.kp)) { kp.push(0); continue; }
    const fila = [];
    PUNTOS.forEach((j, i) => { const p = f.kp[j] || [0, 0, 0]; for (let k = 0; k < 3; k++) { const x = Math.round((Number.isFinite(p[k]) ? p[k] : k === 2 ? 1 : 0) * E[k]); fila.push(x - antes[i * 3 + k]); antes[i * 3 + k] = x; } });
    kp.push(fila);
  }
  return { video: Object.fromEntries(DEL_VIDEO.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])), pose: { w: pose.w, h: pose.h, t, kp } };
}

export function desempaquetar(s) {
  const antes = new Array(N).fill(0), fotos = [];
  let ms = 0;
  s.pose.t.forEach((d, i) => {
    ms += d;
    const fila = s.pose.kp[i];
    if (!fila) { fotos.push({ t: ms / 1e6, kp: null }); return; }
    // (los puntos que no se guardan van sin visibilidad: el contador no los usa)
    const kp = Array.from({ length: 33 }, () => [0, 0, 0]);
    PUNTOS.forEach((j, q) => { for (let k = 0; k < 3; k++) { antes[q * 3 + k] += fila[q * 3 + k]; kp[j][k] = antes[q * 3 + k] / E[k]; } });
    fotos.push({ t: ms / 1e6, kp });
  });
  return { video: s.video, pose: { id: s.video.id, modo: 'vivo', w: s.pose.w, h: s.pose.h, n: fotos.length, conPersona: fotos.filter((f) => f.kp).length, fotos } };
}
