// (21/12/2026, punto 24 de «claude/propuesta-alto-nivel-fable.md») «Tu sesión, en vídeo»: qué escenas lleva la película de una sesión,
// cuánto dura cada una y cómo se mueven sus cosas. Aquí solo hay cuentas (se prueban sin navegador); las pinta ui/pelicula.js.
// Lleva lo mismo que la tarjeta: el nombre, las cifras, las mejores series y los récords. Nada de peso corporal ni de salud.
import { cifrasTarjeta } from './arte.js';
import { cifrasCardio } from './compartir.js';

export const PELICULA = { W: 1080, H: 1920, fps: 30 };
const SOLAPE = 0.12;   // lo que se pisan dos escenas (una se va mientras entra la otra)

// d: lo de la tarjeta (datosTarjeta). → { dura, escenas: [{ k, de, a, … }] }, en segundos
export function escenasPelicula(d = {}) {
  const cifras = (d.cardio ? cifrasCardio(d.cardio) : cifrasTarjeta(d)).filter((c) => c.k !== 'records').slice(0, 3);
  const records = (d.records || []).filter((r) => r?.nombre).slice(0, 2);
  const conRecord = new Set(records.map((r) => r.nombre));
  const mejores = (d.mejores || []).filter((m) => m?.nombre && m.serie && !conRecord.has(m.nombre)).slice(0, 5);
  const lista = [{ k: 'portada', dura: 2.4 }];
  if (cifras.length) lista.push({ k: 'cifras', cifras, dura: 1.9 + cifras.length * 0.55 });
  if (mejores.length) lista.push({ k: 'mejores', mejores, dura: 1.8 + mejores.length * 0.35 });
  for (const r of records) lista.push({ k: 'record', record: r, dura: 2.6 });
  lista.push({ k: 'cierre', dura: 1.9 });
  let t = 0;
  const escenas = lista.map((e, i) => { const de = t, a = t + e.dura; t = a - (i < lista.length - 1 ? SOLAPE : 0); const { dura, ...x } = e; return { ...x, de: r2(de), a: r2(a) }; });
  return { dura: r2(t), escenas };
}
const r2 = (n) => Math.round(n * 100) / 100;

// De 0 a 1 entre dos momentos
export const tramo = (t, de, dura) => Math.min(1, Math.max(0, (t - de) / dura));
export const sale = (p) => 1 - (1 - p) ** 4;                 // llega deprisa y frena
export const entra = (p) => p * p * p;                       // arranca despacio (para irse)
export const muelle = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(9 * p));   // se pasa un poco y vuelve

// Una cifra que cuenta desde cero hasta la suya, con los mismos decimales y los puntos de los miles; «28:30» no cuenta
export function cuenta(v, p) {
  const s = String(v ?? '');
  if (p >= 1 || !/^\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^\d+(?:,\d+)?$/.test(s)) return s;
  const dec = (s.split(',')[1] || '').length;
  const n = Number(s.replace(/\./g, '').replace(',', '.')) * Math.max(0, p);
  const [ent, d] = n.toFixed(dec).split('.');
  const miles = s.includes('.') ? ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ent;
  return d ? `${miles},${d}` : miles;
}

// Las chispas del récord: siempre las mismas para el mismo número (sin azar: la vista y el vídeo son iguales)
export const chispas = (n = 26) => Array.from({ length: n }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180, s = Math.sin(i * 12.9898) * 43758.5453, z = s - Math.floor(s);
  return { a, r: 260 + z * 420, tam: 5 + (i % 4) * 3, tarde: (i % 5) * 0.05 };
});
