// (25/12/2026, encargo de Pelayo) Lo que pesa cada barra. Hasta ahora los discos por lado se contaban siempre con una de 20 kg, también
// con la Z, que pesa la mitad. Aquí, qué barra lleva cada ejercicio (por su nombre), la que ha dicho el atleta que usa (lo que pesan según sus marcas,
// en barras-marcas.js). Los kilos apuntados son el total, como siempre: no cambia ni uno.
import { esBarra } from './calculos.js';
import { normal } from './busqueda.js';
import { barraVista, enLibras, vista } from './unidades.js';

// Los kilos que se ofrecen al decir cuánto pesa la suya, los de cada clase primero
export const KG_BARRA = { olimpica: [20, 15, 10, 25], z: [8, 10, 12, 20], hex: [20, 22, 25, 27], safety: [20, 24, 28, 32] };
export const kgBarraValido = (x) => typeof x === 'number' && x >= 4 && x <= 45;

// Qué barra pide un ejercicio, por su nombre → su clave (las de barras-marcas.js), o null si no lleva
export function claseDeBarra(nombre = '') {
  const n = normal(nombre);
  if (!n || /\bmancuernas?\b|\bmaquina\b|\bmultipower\b|\bpoleas?\b|\bkettlebells?\b|\blandmine\b/.test(n)) return null;
  if (/\btrap bar\b|\bhexagonal\b|\bhex bar\b/.test(n)) return 'hex';
  if (/\bsafety\b|\bhatfield\b/.test(n)) return 'safety';
  if (/\bbarra (z|ez)\b|\brecta ?\/ ?z\b/.test(n)) return 'z';
  return esBarra(nombre) ? 'olimpica' : null;
}
// Con qué barra se cuentan los discos de un ejercicio, en la unidad de la app. dichas: { nombre: kilos }, lo que ha dicho él.
// kg null: esa clase cambia tanto de una marca a otra que, hasta que lo diga, no se cuentan discos → { clase, kg } | null (no lleva barra)
export function barraDeEjercicio(nombre, dichas = null) {
  const clase = claseDeBarra(nombre); if (!clase) return null;
  const suya = dichas?.[normal(nombre)];
  if (kgBarraValido(suya)) return { clase, kg: enVista(suya) };
  return { clase, kg: clase === 'olimpica' ? barraVista() : null };
}
// (en libras, al múltiplo de 5 más cercano: 20 kg son 45 lb y 15 kg, 35)
export const enVista = (kg) => (enLibras() ? Math.round(vista(kg) / 5) * 5 : kg);
export const conBarra = (dichas, nombre, kg) => ({ ...(dichas || {}), [normal(nombre)]: kg });
