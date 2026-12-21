// (21/12/2026, punto 10 de «claude/propuesta-alto-nivel-fable.md») Para el coach, al crear una receta:
//   · unirLineas: lo que lee el iPhone de la foto de un libro viene en renglones cortados; aquí se juntan antes de pasarlo a
//     recetaDeTexto (receta-de-texto.js).
//   · macrosDeIngredientes: las cifras de la receta, sumadas de sus ingredientes con la base de alimentos básicos (USDA y las
//     tablas de datos/alimentos-basicos.js). Dice con qué alimento ha contado cada uno y cuáles no ha podido contar: el coach
//     lo mira y decide. No se pone nada solo.
import { buscarBasicos } from './alimentos-basicos.js';
import { macrosDeCantidad } from './alimentos.js';
import { nucleo, esDeDespensa } from './lo-que-tengo.js';

const plano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Los renglones de una página → una línea por cosa: se junta el que sigue a medias (empieza en minúscula, o el anterior se
// quedó en un guion o una coma)
export function unirLineas(lineas = []) {
  const out = [];
  for (const cruda of lineas) {
    const l = String(cruda || '').replace(/\s+/g, ' ').trim();
    if (!l || /^\d{1,3}$/.test(l)) continue;   // (el número de la página)
    const a = out.at(-1);
    if (a && /[a-z\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1]-$/.test(a) && /^[a-z\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1]/.test(l)) { out[out.length - 1] = a.slice(0, -1) + l; continue; }
    if (a && !/[.:!?]$/.test(a) && (/,$/.test(a) || /^[a-z\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1(]/.test(l)) && !/^\d/.test(l)) { out[out.length - 1] = `${a} ${l}`; continue; }
    out.push(l);
  }
  return out;
}

const COCIDO = /\b(cocid[oa]s?|asad[oa]s?|a la plancha|hervid[oa]s?|de bote|en lata|al natural|escurrid[oa]s?|cocinad[oa]s?)\b/;
// El alimento de la base que vale para un ingrediente, o null. Si no dice que está cocido, el de crudo (así se pesa)
export function alimentoDe(nombre, filas) {
  const t = plano(nombre).replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9%\u00f1 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const sinCifras = t.replace(/\b\d+\s*%?/g, ' ').replace(/\s+/g, ' ').trim();
  const pruebas = [t, sinCifras, sinCifras.replace(/\b(fresc[oa]s?|congelad[oa]s?|natural(es)?|maduros?|grandes?|median[oa]s?|pequen[oa]s?|picad[oa]s?|en polvo|virgen|extra|light)\b/g, ' ').replace(/\s+/g, ' ').trim(), nucleo(t).join(' ')];
  const sing = (x) => x.split(' ').map((w) => (w.length > 4 && /[^s]es$/.test(w) && !/[aeiou]es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)).join(' ');
  for (const q of [...new Set([...pruebas, ...pruebas.map(sing)])].filter((x) => x.length >= 3)) {
    const l = buscarBasicos(filas, q, 8).filter((p) => plano(p.nombre).split(/[ ,]+/).some((w) => w.startsWith(sing(q).split(' ')[0].slice(0, 5))));
    if (!l.length) continue;
    const cocido = COCIDO.test(plano(nombre));
    // («0 %» o «desnatado»: el desnatado)
    const sinGrasa = /\b0 ?%|desnatad/.test(plano(nombre)) ? l.find((p) => /\bdesnatad|\b0 ?%/.test(plano(p.nombre))) : null;
    if (sinGrasa) return sinGrasa;
    return l.find((p) => (cocido ? COCIDO.test(plano(p.nombre)) : /\ben crudo\b/.test(plano(p.nombre)))) || l.find((p) => cocido || !COCIDO.test(plano(p.nombre))) || l[0];
  }
  return null;
}

// Los gramos (o ml) de un ingrediente con ese alimento, o null si no se sabe
export function gramosDe(i, p) {
  const c = Number(i.cantidad);
  if (!(c > 0)) return null;
  const u = i.unidad || 'ud', r = Number(p?.racion_g) || null, dice = plano(p?.racion);
  if (u === 'g' || u === 'ml') return c;
  if (u === 'kg' || u === 'l') return c * 1000;
  if (u === 'cl') return c * 10;
  if (!r) return null;
  const uno = r / (Number((dice.match(/^(\d+)/) || [])[1]) || 1);
  if (u === 'cda') return /cucharada/.test(dice) ? c * uno : null;
  if (u === 'cdta') return /cucharada/.test(dice) ? (c * uno) / 3 : null;
  if (u === 'taza') return /taza/.test(dice) ? c * (/^media/.test(dice) ? r * 2 : uno) : null;
  if (u === 'rebanada' || u === 'loncha') return new RegExp(u).test(dice) ? c * uno : null;
  // por piezas: vale si su ración es de una pieza («1 huevo», «1 mediana»), no de una taza o una cucharada
  if (['ud', 'pieza', 'filete'].includes(u)) return /taza|cucharada|loncha|rebanada|lata|copa|rodaja/.test(dice) ? null : c * uno;
  return null;
}

// { total: { kcal, proteina_g, carbos_g, grasa_g } por ración, contados: [{ nombre, con, gramos }], sin: [nombres], poco: [nombres
// de la despensa sin contar] } o null si no se ha podido contar ninguno
export function macrosDeIngredientes(ingredientes = [], raciones = 1, filas = []) {
  const t = { kcal: 0, proteina_g: 0, carbos_g: 0, grasa_g: 0 }, contados = [], sin = [], poco = [];
  for (const i of ingredientes) {
    if (!i?.nombre) continue;
    const p = alimentoDe(i.nombre, filas), g = p ? gramosDe(i, p) : null, m = g ? macrosDeCantidad(p, g) : null;
    if (m) { for (const k of Object.keys(t)) t[k] += Number(m[k]) || 0; contados.push({ nombre: i.nombre, con: p.nombre, gramos: Math.round(g) }); continue; }
    // (el aceite s\u00ed cuenta, aunque sea de la despensa: si no se sabe cu\u00e1nto, se dice)
    (esDeDespensa(i.nombre) && !/^aceite|^aove/.test(plano(i.nombre)) ? poco : sin).push(i.nombre);
  }
  if (!contados.length) return null;
  const r = Math.max(1, Number(raciones) || 1), uno = (v) => Math.round((v / r) * 10) / 10;
  return { total: { kcal: Math.round(t.kcal / r), proteina_g: uno(t.proteina_g), carbos_g: uno(t.carbos_g), grasa_g: uno(t.grasa_g) }, contados, sin, poco };
}
