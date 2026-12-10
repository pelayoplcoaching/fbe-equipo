// (10/12/2026, nutricion, suelta 9) Tus platos: lo que el atleta come a menudo y no es una receta del recetario (su desayuno
// de siempre, el bocadillo del trabajo), guardado con su nombre y sus cifras para ponerlo en el menu de un toque. Hasta ahora
// solo podia escribirlo cada vez; «Lo que sueles poner» lo recuerda cuatro semanas, esto lo guarda hasta que lo quite.
// Las cifras las pone el: la app no calcula ni propone nada. Se guardan en el arbol (123), una fila por plato
// ('plato:<id>'). Logica pura, probada en test/mis-platos.test.mjs.
import { textoVisible } from './texto.js';
import { textoMacros } from './comidas.js';

export const MAX_PLATOS = 40;
export const LARGO_NOMBRE = 80;
export const LARGO_NOTA = 300;
export const LINEAS_NOTA = 12;
// (los mismos topes que los campos de «O escribelo» del menu, y sus hermanos para hidratos y grasa)
export const TOPES_PLATO = { kcal: 5000, proteina_g: 500, carbos_g: 1000, grasa_g: 500 };
const CAMPOS = ['kcal', 'proteina_g', 'carbos_g', 'grasa_g'];
const CORTO = { kcal: 'k', proteina_g: 'p', carbos_g: 'c', grasa_g: 'g' };

export const clavePlato = (id) => `plato:${id}`;
const ID = /^[a-z0-9]{6,24}$/;
const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789';
export function nuevoIdPlato(azar = Math.random) {
  let s = '';
  for (let i = 0; i < 12; i += 1) s += LETRAS[Math.floor(azar() * LETRAS.length) % LETRAS.length];
  return s;
}

// Sin tildes, en minusculas y con los espacios en su sitio (para comparar y buscar)
export function normalPlato(t) {
  let s = '';
  for (const ch of String(t || '').normalize('NFD')) { const c = ch.codePointAt(0); if (c < 0x300 || c > 0x36f) s += ch; }
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

const r1 = (x) => Math.round(x * 10) / 10;
const cifra = (v, tope) => {
  if (v == null || v === '') return null;
  const x = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(x) && x >= 0 && x <= tope ? r1(x) : null;
};
// «Que lleva»: una cosa por linea, sin lineas vacias
export function limpiarNota(t) {
  const lineas = String(t || '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && textoVisible(l)).slice(0, LINEAS_NOTA);
  return lineas.join('\n').slice(0, LARGO_NOTA).trim();
}
export const lineasDeNota = (t) => limpiarNota(t).split('\n').filter(Boolean);

// Lo que se guarda de un plato: { id, nombre, kcal, proteina_g, carbos_g, grasa_g, nota } | null si no tiene nombre
export function limpiarPlato(p) {
  if (!p || typeof p !== 'object') return null;
  const nombre = String(p.nombre || '').replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE);
  if (!nombre || !textoVisible(nombre)) return null;
  const out = { id: ID.test(String(p.id || '')) ? String(p.id) : null, nombre };
  for (const k of CAMPOS) out[k] = cifra(p[k], TOPES_PLATO[k]);
  out.nota = limpiarNota(p.nota);
  return out;
}
// Por que no vale (para el formulario); null si vale
export function errorDePlato(p, platos = []) {
  const x = limpiarPlato(p);
  if (!x) return 'Ponle un nombre al plato.';
  const n = normalPlato(x.nombre);
  if (platos.some((o) => o.id !== x.id && normalPlato(o.nombre) === n)) return 'Ya tienes un plato con ese nombre.';
  if (!x.id && platos.length >= MAX_PLATOS) return `Puedes guardar hasta ${MAX_PLATOS} platos: quita alguno que ya no uses.`;
  return null;
}

// Del plato a lo que se guarda en el arbol (corto: cada fila tiene su tope de tamano) y de vuelta
export function valorDePlato(p) {
  const x = limpiarPlato(p);
  if (!x) return null;
  const v = { n: x.nombre };
  for (const k of CAMPOS) if (x[k] != null) v[CORTO[k]] = x[k];
  if (x.nota) v.i = x.nota;
  return v;
}
export function platoDeValor(clave, valor) {
  const m = /^plato:([a-z0-9]{6,24})$/.exec(String(clave || ''));
  if (!m || !valor || typeof valor !== 'object') return null;
  return limpiarPlato({ id: m[1], nombre: valor.n, kcal: valor.k, proteina_g: valor.p, carbos_g: valor.c, grasa_g: valor.g, nota: valor.i });
}
// { clave: valor } del arbol -> sus platos, por orden alfabetico
export function platosDe(estados = {}) {
  return Object.entries(estados || {}).map(([c, v]) => platoDeValor(c, v)).filter(Boolean)
    .sort((a, b) => normalPlato(a.nombre).localeCompare(normalPlato(b.nombre), 'es'));
}

export const platoPorNombre = (platos = [], texto) => {
  const n = normalPlato(texto);
  return (n && platos.find((p) => normalPlato(p.nombre) === n)) || null;
};
// Los que se ofrecen al anadir a una comida: sin los que ya estan puestos ese dia en esa comida; con texto, los que lo llevan
export function platosPara(platos = [], { yaPuesto = [], texto = '' } = {}) {
  const ya = new Set((yaPuesto || []).filter((e) => !e.receta_id).map((e) => normalPlato(e.texto)));
  const q = normalPlato(texto);
  return platos.filter((p) => !ya.has(normalPlato(p.nombre)) && (!q || normalPlato(p.nombre).includes(q)));
}

// Lo que se manda a «apuntar en el menu» (api.apuntarMenu): su nombre y sus cifras por las raciones
export function datosDeMenu(plato, { fecha, toma, raciones = 1 } = {}) {
  const rac = Math.min(10, Math.max(0.25, Math.round(Number(raciones || 1) * 4) / 4));
  const macros = {};
  for (const k of CAMPOS) macros[k] = plato[k] == null ? null : r1(plato[k] * rac);
  return { fecha, toma, texto: plato.nombre, raciones: rac, macros };
}
// De algo escrito en el menu (sin receta) a un plato: sus cifras por racion
export function platoDeEntrada(e) {
  if (!e || e.receta_id || e.fuera || !String(e.texto || '').trim()) return null;
  const rac = Number(e.raciones) > 0 ? Number(e.raciones) : 1;
  const p = { nombre: e.texto };
  for (const k of CAMPOS) p[k] = e[k] == null ? null : r1(Number(e[k]) / rac);
  return limpiarPlato(p);
}
export const tieneCifras = (p) => !!p && CAMPOS.some((k) => p[k] != null);

// Sus cifras en una linea, como en el resto del menu («450 kcal · P 30 · H 55 · G 9»; solo las que tenga)
export const textoCifrasPlato = (p) => textoMacros(p, true);
export const textoCuentaPlatos = (n) => (n === 0 ? 'Lo que comes a menudo, con sus cifras' : n === 1 ? 'Un plato guardado' : `${n} platos guardados`);

// Para la lista de la compra: lo que llevan sus platos del menu de esos dias (los que tienen «Que lleva»), con las veces
// que salen. No suma cantidades: son sus lineas, tal cual las escribio. -> [{ plato, veces, lineas }]
export function platosEnElMenu(entradas = [], platos = []) {
  const por = new Map();
  for (const e of entradas || []) {
    if (!e || e.receta_id) continue;
    const p = platoPorNombre(platos, e.texto);
    if (!p || !p.nota) continue;
    const g = por.get(p.id) || { plato: p, veces: 0, lineas: lineasDeNota(p.nota) };
    g.veces += 1;
    por.set(p.id, g);
  }
  return [...por.values()].sort((a, b) => normalPlato(a.plato.nombre).localeCompare(normalPlato(b.plato.nombre), 'es'));
}
