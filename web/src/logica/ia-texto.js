// (IA del iPhone, tercera tanda, 14/12/2026) Lo que comparten las funciones que eligen o limpian textos con el modelo del
// iPhone: comparar palabras sin tildes, puntuar por palabras en común, leer los números que contesta el modelo y comprobar
// que lo que devuelve no dice nada que no estuviera en lo que se le dio (sin palabras ni cifras nuevas).

// Sin tildes ni mayúsculas (la «ñ», como «n»)
export const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Las palabras que no dicen de qué va una frase
const VACIAS = new Set(('a al algo alguna alguno algun ante antes asi aun aunque bien cada como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estas este esto estos fue ha han hay he hoy la las le les lo los mas me mi mis mucho muy nada ni no nos o os otra otro para pero poco por porque que quien se ser si sin sobre son su sus tambien te tengo ti tiene tu tus un una uno unos unas usted vale va vas voy y ya yo eh pues bueno vale osea tal cosa cosas hacer hago hace hecho estoy esta estan estado').split(' '));
export const palabrasDe = (t) => llano(t).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !VACIAS.has(w));
// La raíz corta de una palabra (para que «respiro», «respirar» y «respiración» cuenten igual)
export const raiz = (w) => (w.length > 5 ? w.slice(0, 5) : w);
export const raicesDe = (t) => new Set(palabrasDe(t).map(raiz));

// Cuántas raíces de la pregunta salen en el texto (las largas cuentan un poco más)
export function puntos(pregunta, texto) {
  const r = raicesDe(texto);
  let n = 0;
  for (const w of new Set(palabrasDe(pregunta))) if (r.has(raiz(w))) n += w.length >= 6 ? 1.5 : 1;
  return n;
}

// Los números que contesta el modelo, en orden, sin repetir, entre 1 y n (0 o «ninguno»: lista vacía)
export function leerNumeros(texto, n, max = 3) {
  const out = [];
  for (const m of String(texto || '').matchAll(/\d+/g)) {
    const k = Number(m[0]);
    if (k >= 1 && k <= n && !out.includes(k)) out.push(k);
    if (out.length >= max) break;
  }
  return out;
}

// Las cifras de un texto (con coma o punto decimal), como texto: «2,5» y «2.5» cuentan igual
export const cifrasDe = (t) => (String(t || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.'));

// ¿Lo que devuelve el modelo sale de lo que se le dio? Todas sus cifras estaban, casi todas sus palabras también (raíz
// común) y no es más largo de la cuenta. umbral: la parte de palabras que tiene que estar (0 a 1)
export function soloLoDicho(salida, entrada, { umbral = 0.9, largo = 1.15 } = {}) {
  const s = String(salida || '').trim();
  if (!s) return false;
  if (s.length > String(entrada || '').length * largo + 12) return false;
  const cifras = new Set(cifrasDe(entrada));
  if (cifrasDe(s).some((c) => !cifras.has(c))) return false;
  const dentro = raicesDe(entrada);
  const ws = llano(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!ws.length) return false;
  const estan = ws.filter((w) => dentro.has(raiz(w)) || VACIAS.has(w)).length;
  return estan / ws.length >= umbral;
}

// Recorta un texto para dárselo al modelo (sin partir palabras)
export function corto(t, max = 160) {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const c = s.slice(0, max);
  return `${c.slice(0, Math.max(c.lastIndexOf(' '), max - 20))}…`;
}
