// (21/12/2026, punto 13 de «claude/propuesta-alto-nivel-fable.md») Contar las repeticiones mientras se graba, con los puntos del cuerpo
// que va dando el modelo (el del iPhone o el de la web): el mismo punto y el mismo detector que el análisis del vídeo
// (tecnica-auto.js y analisis.js), pero con lo que hay hasta ahora. Sin pantalla. Al acabar, dónde empieza y dónde acaba la
// serie, para proponer el recorte, y el momento de cada repetición.
import { PUNTOS_POSE, VISIBLE_MIN, repeticiones } from './analisis.js';
import { reglaDe } from './tecnica-auto.js';

const esNum = (x) => typeof x === 'number' && Number.isFinite(x);
const mediana = (xs) => { const v = xs.filter(esNum).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const IDX = { ...PUNTOS_POSE };
const CANDIDATOS = ['cadera', 'muneca', 'hombro'];

// Un contador: poner(t, kp) con cada fotograma (t en s desde que empieza a grabar; kp, los 33 puntos o null) → { n, listo }
export function crearContador({ ejercicio = null } = {}) {
  const regla = reglaDe(ejercicio);
  const tr = { cadera: [], muneca: [], hombro: [] };
  let iz = 0, de = 0, ultimo = { n: 0, listo: false }, vistos = 0, total = 0;
  const punto = (kp, n) => {
    const [a, b] = IDX[n];
    const q = (j) => { const p = kp[j]; return p && esNum(p[0]) && esNum(p[1]) && (p[2] == null || p[2] >= VISIBLE_MIN) ? p : null; };
    const pa = q(a), pb = q(b);
    // (de lado se ve uno; si se ven los dos, el centro: así no salta de uno a otro)
    if (pa && pb && Math.abs(pa[1] - pb[1]) < 0.08) return [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
    return (de > iz ? pb || pa : pa || pb) || null;
  };
  const elegido = () => {
    if (regla.punto) return regla.punto;
    let mejor = null, rango = 0;
    for (const c of CANDIDATOS) { const ys = tr[c].map((p) => p[2]); if (ys.length < total * 0.5) continue; const r = Math.max(...ys) - Math.min(...ys); if (r > rango) { rango = r; mejor = c; } }
    return mejor;
  };
  // Las repeticiones de lo que hay: las del detector, sin las que recorren mucho menos que las demás (colocarse, soltar la barra)
  const reps = (enVivo) => {
    const p = elegido();
    if (!p) return [];
    const t = tr[p];
    if (t.length < 6) return [];
    const yEn = (s) => { let m = t[0]; for (const x of t) if (Math.abs(x[0] - s) < Math.abs(m[0] - s)) m = x; return m[2]; };
    let l = repeticiones(t, { sigma: 1 }).map((r) => ({ t: r.t, rom: yEn(r.t[1]) - yEn(r.t[2]) })).filter((r) => r.rom > 0);
    const med = mediana(l.map((r) => r.rom));
    l = l.filter((r) => r.rom >= 0.5 * med);
    if (enVivo && l.length) {
      // la última, solo cuando ha llegado arriba: ha recorrido casi lo de las demás o se ha parado
      const z = l.at(-1), ahora = t.at(-1);
      if (ahora[0] - z.t[2] < 0.12) {
        const antes = mediana(l.slice(0, -1).map((r) => r.rom));
        const k = t.length - 1, v = k >= 2 ? Math.abs(t[k][2] - t[k - 2][2]) / Math.max(0.01, t[k][0] - t[k - 2][0]) : 1;
        const arriba = antes ? z.rom >= 0.82 * antes : v < 0.35 * (z.rom / Math.max(0.2, z.t[2] - z.t[1]));
        if (!arriba) l = l.slice(0, -1);
      }
    }
    return l;
  };
  return {
    poner(t, kp) {
      total++;
      if (Array.isArray(kp) && kp.length >= 33) {
        vistos++;
        for (const n of ['hombro', 'cadera', 'rodilla']) { iz += kp[IDX[n][0]]?.[2] || 0; de += kp[IDX[n][1]]?.[2] || 0; }
        for (const c of CANDIDATOS) { const p = punto(kp, c); if (p) tr[c].push([t, p[0], p[1]]); }
      }
      // (no baja a la vista por un fotograma malo: solo si el detector lo dice dos veces seguidas)
      const n = reps(true).length;
      const x = n >= ultimo.n ? n : ultimo.duda === n ? n : ultimo.n;
      ultimo = { n: x, duda: n < ultimo.n ? n : null, listo: vistos >= 3 };
      return { n: ultimo.n, listo: ultimo.listo };
    },
    // Al parar: { n, reps: [[empieza, abajo, arriba]], recorte: { desde, hasta } | null }. duracion: la del vídeo (s)
    acabar(duracion = null) {
      const l = reps(false);
      if (!l.length) return { n: 0, reps: [], recorte: null };
      const fin = esNum(duracion) ? duracion : Infinity;
      const desde = Math.max(0, Math.min(l[0].t[0], l[0].t[1] - 0.3) - 1.5), hasta = Math.min(fin, l.at(-1).t[2] + 1.5);
      // (si solo se quitaría un par de segundos, no merece la pena recortar)
      const quita = desde + (esNum(duracion) ? duracion - hasta : 0);
      return { n: l.length, reps: l.map((r) => r.t.map((x) => Math.round(x * 100) / 100)), recorte: quita >= 2 && hasta - desde >= 2 ? { desde: Math.round(desde * 10) / 10, hasta: Math.round(hasta * 10) / 10 } : null };
    },
  };
}
