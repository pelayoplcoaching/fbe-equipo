// (21/12/2026, punto 8 de «claude/propuesta-alto-nivel-fable.md») «Con lo que tengo», en «¿Qué ceno?»: con lo que escribe (o con lo que
// el propio iPhone ve en una foto de la nevera o de la encimera), qué recetas del equipo puede hacer y qué le falta de cada
// una. Elige entre las recetas que hay: no inventa ninguna. El modelo solo dice qué alimentos ve; el resto se calcula aquí.
import { variantesPalabra } from './recetario-equipo.js';

const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const MAX_TENGO = 24;

// Lo que casi siempre hay en casa: no cuenta como que falta
const DESPENSA = /^(aceites?|aove|sal|pimienta|agua|vinagres?|especias?|hierbas?|oregano|comino|pimenton|curry|curcuma|canela|laurel|hoja de laurel|perejil|tomillo|romero|eneldo|albahaca|cilantro|ajo en polvo|cebolla en polvo|nuez moscada|jengibre en polvo|zumo de limon|chorrito|unas gotas|edulcorante|levadura|cubito|caldo)\b/;
export const esDeDespensa = (nombre) => DESPENSA.test(llano(nombre)) || /\bal gusto\b/.test(llano(nombre));

const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'con', 'sin', 'al', 'a', 'y', 'o', 'en', 'poco', 'poca', 'algo', 'tengo', 'hay', 'queda', 'quedan', 'medio', 'media', 'bote', 'lata', 'latas', 'paquete', 'bolsa', 'trozo', 'resto', 'restos', 'gramos', 'kilo', 'g', 'kg', 'ud', 'uds', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'varios', 'varias', 'unos']);
// Las palabras que dicen cómo es, no qué es: «lentejas pardinas» son lentejas; «leche desnatada», leche
const DE_COMO = new Set(['integral', 'integrales', 'desnatada', 'desnatado', 'semidesnatada', 'entera', 'entero', 'light', 'natural', 'naturales', 'fresco', 'fresca', 'frescos', 'frescas', 'congelado', 'congelada', 'congelados', 'congeladas', 'cocido', 'cocida', 'cocidos', 'cocidas', 'crudo', 'cruda', 'basmati', 'pardina', 'pardinas', 'cherry', 'griego', 'griegos', 'rojo', 'roja', 'rojos', 'rojas', 'verde', 'verdes', 'amarillo', 'amarilla', 'blanco', 'blanca', 'dulce', 'maduro', 'madura', 'grande', 'pequeno', 'pequena', 'variada', 'variado', 'picada', 'picado', 'molida', 'molido', 'fileteada', 'fileteado', 'lomo', 'lomos', 'pechuga', 'pechugas', 'filete', 'filetes', 'solomillo', 'muslo', 'muslos', 'diente', 'dientes', 'rodaja', 'rodajas', 'copos', 'clara', 'claras', 'campero', 'camperos', 'extra', 'virgen', 'bajo', 'grasa', 'azucar', 'anadido', 'sabor', 'polvo', 'conserva', 'triturado', 'triturada', 'frito']);
// Grupos con los que se nombra lo mismo
const IGUALES = [['frutos rojos', 'arandanos', 'fresas', 'frambuesas', 'moras'], ['alubias', 'judias blancas', 'habichuelas'], ['calabacin', 'zucchini'], ['patata', 'papa'], ['gambas', 'langostinos'], ['ensalada', 'lechuga', 'canonigos', 'rucula', 'brotes'], ['queso fresco', 'queso batido'], ['cacahuete', 'crema de cacahuete'], ['ternera', 'carne picada'], ['pan', 'tostadas', 'barra de pan', 'pan de molde', 'pan de centeno', 'pan de pita'], ['judias verdes', 'judia verde']];

export const nucleo = (t) => { const ws = llano(t).split(' ').filter((w) => w.length >= 2 && !VACIAS.has(w) && !/^\d+$/.test(w)); const n = ws.filter((w) => !DE_COMO.has(w)); return n.length ? n : ws; };
const mismaPalabra = (a, b) => a === b || variantesPalabra(a).includes(b) || variantesPalabra(b).includes(a);

// ¿Es (o vale como) lo mismo? «pollo» sirve para «Pechuga de pollo»; «leche» no sirve para «Leche de coco», ni «tomate» para «Atún»
export function valePara(tengo, ingrediente) {
  const a = nucleo(tengo), b = nucleo(ingrediente);
  if (!a.length || !b.length) return false;
  if (b.every((w) => a.some((x) => mismaPalabra(x, w)))) return true;
  // «leche de coco», «harina de avena»: si el ingrediente tiene dos nombres, hacen falta los dos
  return IGUALES.some((g) => { const de = (ws) => g.some((n) => { const k = nucleo(n); return k.length === ws.length && k.every((w) => ws.some((x) => mismaPalabra(x, w))); }); return de(a) && de(b); });
}

// Lo que escribe: «pollo, 3 huevos y medio calabacín» → ['pollo', 'huevos', 'calabacín']
export function leerTengo(texto = '') {
  const out = [], vistas = new Set();
  for (const p of String(texto).split(/[,;.\n]+|\s+y\s+|\s+e\s+(?=[hi])|\s+con\s+/i)) {
    const t = p.replace(/^[\s\-*\u2022\d.)]+/, '').replace(/\s+/g, ' ').trim();
    const ws = t.split(' ').filter((w) => !/^\d+([.,]\d+)?$/.test(w));
    while (ws.length > 1 && VACIAS.has(llano(ws[0]))) ws.shift();
    const limpio = ws.join(' ').toLowerCase().slice(0, 40), k = llano(limpio);
    if (k.length < 2 || !nucleo(k).length || VACIAS.has(k) || vistas.has(k)) continue;
    vistas.add(k); out.push(limpio);
    if (out.length >= MAX_TENGO) break;
  }
  return out;
}

// Una receta con lo que hay: { tienes: [ingredientes], faltan: [ingredientes] } (lo de la despensa no cuenta)
export function conLoQueTengo(receta, tengo = []) {
  const tienes = [], faltan = [];
  for (const i of receta?.ingredientes || []) {
    if (!i?.nombre || esDeDespensa(i.nombre)) continue;
    // «Cebolleta y pimiento»: basta con uno
    const partes = String(i.nombre).split(/\s+[yo]\s+/i);
    (partes.some((p) => tengo.some((t) => valePara(t, p))) ? tienes : faltan).push(i.nombre);
  }
  return { tienes, faltan };
}

// Las que puede hacer, primero a las que menos les falta: tienen que llevar al menos la mitad de lo suyo. Devuelve
// [{ r, tienes, faltan }]. orden: las recetas ya ordenadas por lo que le queda hoy (desempata)
export function recetasConLoQueTengo(recetas = [], tengo = []) {
  if (!tengo.length) return [];
  return recetas.map((r, k) => ({ r, k, ...conLoQueTengo(r, tengo) })).filter((x) => x.tienes.length > 0 && x.tienes.length >= x.faltan.length)
    .sort((a, b) => a.faltan.length - b.faltan.length || b.tienes.length - a.tienes.length || a.k - b.k);
}
export const textoFaltan = (faltan = []) => {
  if (!faltan.length) return 'Lo tienes todo';
  const l = faltan.map((f) => f.toLowerCase());
  return `Te falta${l.length > 1 ? 'n' : ''} ${l.length > 3 ? `${l.slice(0, 2).join(', ')} y ${l.length - 2} cosas m\u00e1s` : l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]}`;
};

// La foto (iOS 27): el modelo del iPhone solo dice qué alimentos ve
export const INSTRUCCIONES_NEVERA = [
  'Miras la foto de una nevera, una despensa o una encimera y dices qu\u00e9 alimentos se ven.',
  'Contesta solo con los nombres, uno por l\u00ednea, cortos, en espa\u00f1ol y en singular (por ejemplo \u00abpollo\u00bb, \u00abcalabac\u00edn\u00bb, \u00abyogur\u00bb).',
  'Sin marcas, sin cantidades y sin explicaciones. No pongas nada que no se vea. Si no ves comida, contesta: nada',
].join('\n');
export const PREGUNTA_NEVERA = '\u00bfQu\u00e9 alimentos se ven?';
export function leerNevera(respuesta) {
  const t = String(respuesta || '').trim();
  if (!t || /^nada\b/i.test(t)) return [];
  // (una l\u00ednea que no es un nombre \u2014una frase\u2014 no vale)
  return leerTengo(t.split(/\n+/).filter((l) => l.trim().split(/\s+/).length <= 5).join('\n'));
}
