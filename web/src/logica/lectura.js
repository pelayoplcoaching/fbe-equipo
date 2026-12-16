// (vista 271, v0.276) Las cuentas de la barra de lectura (ui/lectura.jsx).

// Los minutos de un texto: unas 200 palabras por minuto, como poco uno
export const PALABRAS_MINUTO = 200;
export function minutosLectura(texto) {
  const n = String(texto || '').trim().split(/\s+/).filter(Boolean).length;
  return n ? Math.max(1, Math.round(n / PALABRAS_MINUTO)) : 0;
}

// Lo leído, de 0 a 1: arriba = dónde empieza el texto respecto a lo que se ve (negativo si ya ha subido); alto = lo que
// mide el texto; ventana = lo que se ve. Se da por leído cuando su final llega al último cuarto de lo que se ve
// maxRecorrido: lo que de verdad se puede bajar desde que el texto llega arriba (si debajo no hay bastante página, el
// final del texto nunca llegaría a ese último cuarto: entonces, leído al llegar abajo del todo)
export function avanceLectura({ arriba, alto, ventana, maxRecorrido = Infinity }) {
  if (!(alto > 0) || !(ventana > 0)) return 0;
  const recorrido = Math.min(Math.max(1, alto - ventana * 0.75), maxRecorrido);
  if (!(recorrido > 0)) return 1;
  return Math.min(1, Math.max(0, -arriba / recorrido));
}
// Lo que dice: «Te quedan 3 min», «Te queda 1 min» o «Leído»
export const textoQuedan = (min, largo = false) => (min <= 0 ? 'Leído' : `Te ${min === 1 ? 'queda' : 'quedan'} ${min} ${largo ? (min === 1 ? 'minuto' : 'minutos') : 'min'}`);

// (App Store, 15/12/2026) «Sigue donde lo dejaste»: por dónde va cada guía (en el móvil, solo su clave, lo leído, la
// sección y su título). ¿Cuál se ofrece en «Seguir leyendo»? La última abierta que no está leída, con algo leído (más del
// 3 %) y sin acabar (menos del 97 %), de las que se pueden ver, de los últimos 30 días.
export const SEGUIR_DIAS = 30;
export function guiaParaSeguir(porDonde = {}, { claves = null, leidas = [], ahora = Date.now() } = {}) {
  const ya = new Set(leidas || []);
  const vale = claves ? new Set(claves) : null;
  let mejor = null;
  for (const [clave, x] of Object.entries(porDonde || {})) {
    if (!x || typeof x !== 'object' || ya.has(clave) || (vale && !vale.has(clave))) continue;
    const p = Number(x.p), t = Number(x.t);
    if (!(p > 0.03 && p < 0.97) || !(t > 0) || ahora - t > SEGUIR_DIAS * 86400000) continue;
    if (!mejor || t > mejor.t) mejor = { clave, p, s: x.s ?? null, st: typeof x.st === 'string' ? x.st : '', t };
  }
  return mejor;
}
// Lo que se guarda de una guía: como mucho 60 guías (las más recientes)
export function apuntarPorDonde(porDonde = {}, clave, { p, s = null, st = '' }, ahora = Date.now()) {
  if (!clave || !(p >= 0)) return porDonde || {};
  const n = { ...(porDonde || {}), [clave]: { p: Math.round(Math.min(1, p) * 1000) / 1000, s, st: String(st || '').slice(0, 80), t: ahora } };
  const orden = Object.entries(n).sort((a, b) => (b[1]?.t || 0) - (a[1]?.t || 0)).slice(0, 60);
  return Object.fromEntries(orden);
}
// «Llevas el 40 %»
export const textoLlevas = (p) => `Llevas el ${Math.max(1, Math.min(99, Math.round(p * 100)))} %`;

// (App Store) el tamaño de la letra de las guías, al pellizcar: de 0,85 a 1,6 veces (pasos de 0,05)
export const ESCALA_MIN = 0.85, ESCALA_MAX = 1.6;
export const escalaLetra = (x) => Math.round(Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, Number(x) || 1)) * 20) / 20;
// «Letra al 120 %»
export const textoEscala = (x) => `Letra al ${Math.round(escalaLetra(x) * 100)} %`;

// (App Store) las marcas de las secciones en la barra de lectura: dónde empieza cada una, de 0 a 1, dentro del texto.
// La primera (al principio) no se marca, ni dos casi juntas (a menos de un 3 %)
export function marcasSecciones(inicios = [], alto = 0) {
  if (!(alto > 0)) return [];
  const out = [];
  for (const y of inicios) {
    const x = Math.round((y / alto) * 1000) / 1000;
    if (!(x > 0.02 && x < 0.99)) continue;
    if (out.length && x - out[out.length - 1] < 0.03) continue;
    out.push(x);
  }
  return out;
}
