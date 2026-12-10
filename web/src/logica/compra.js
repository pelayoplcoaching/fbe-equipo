// (9/12/2026, nutricion, tanda 2: la compra y la cocina; visto bueno de Pelayo a las tandas el 9/12) Lo que la lista de la
// compra y la cocina de la semana necesitan ademas de sumar ingredientes (eso es listaCompra, en comidas.js):
//   - que dias entran en la lista;
//   - «siempre tengo»: lo que hay siempre en casa sale de la lista (en el movil);
//   - lo anadido a mano, por semana (en el movil);
//   - cocinar para mas de uno: los demas de casa comen la racion de la receta, sin ajustar, en comida y cena;
//   - la lista en texto, para compartirla;
//   - «tu tarde de taper»: que cocinar de una vez y en que orden;
//   - el menu de la semana en una tabla, para imprimirlo o guardarlo en PDF.
// Funciones puras, probadas en test/nutricion-compra.test.mjs.
import { NOMBRE_TOMA, ordenarTomas, diasDeSemana, listaCompra, porSecciones, lineaCompra, menuPorDia, totalesDia } from './comidas.js';
import { esParaVariosDias, textoBatch, textoTiempo } from './recetario-equipo.js';

export const CLAVE_TENGO = 'fbe-compra-tengo';             // claves de compra de lo que siempre tiene en casa
export const CLAVE_CASA = 'fbe-compra-casa';               // para cuantos compra y cocina (1 a 6)
export const claveMano = (lunes) => `fbe-compra-mano-${lunes}`;   // lo anadido a mano esa semana
export const MAX_CASA = 6;
export const MAX_MANO = 40;
export const MAX_TENGO = 80;
export const LARGO_MANO = 60;
export const TOMAS_CASA = ['comida', 'cena'];              // lo que se come en casa con los demas

// ------------------------------------------------------------ los dias
// Los dias de esa semana que tienen algo en el menu, en orden
export const diasConMenu = (entradas = [], lunes) => diasDeSemana(lunes).filter((d) => entradas.some((e) => e.fecha === d));
// Los que entran de serie: en la semana en curso, de hoy en adelante; en otra, todos
export function diasDeSerie(entradas = [], lunes, hoy) {
  const con = diasConMenu(entradas, lunes);
  const quedan = con.filter((d) => d >= hoy);
  return hoy >= lunes && hoy <= diasDeSemana(lunes)[6] ? quedan : con;
}
export const deLosDias = (entradas = [], dias = []) => entradas.filter((e) => dias.includes(e.fecha));

// ------------------------------------------------------------ para cuantos
export const limpiarCasa = (n) => { const x = Math.round(Number(n)); return Number.isFinite(x) ? Math.min(MAX_CASA, Math.max(1, x)) : 1; };
// Las comidas de los demas: una racion de la receta (sin el ajuste del atleta) por cada otro de casa, en comida y cena
export function entradasDeCasa(entradas = [], casa = 1) {
  const otros = limpiarCasa(casa) - 1;
  if (!otros) return entradas;
  return [...entradas, ...entradas.filter((e) => e.receta_id && TOMAS_CASA.includes(e.toma)).map((e) => ({ ...e, id: `${e.id}-casa`, factor_fijo: 1, raciones: otros, de_casa: true }))];
}
// Cocinando una receta para varios: su parte va ajustada (factor) y las demas, la racion de la receta.
// Devuelve la escala sobre una racion de la receta y su texto. Con una sola racion o sin ajuste, nada especial.
export function repartoDeCasa(factor = 1, raciones = 1) {
  const f = Number(factor) > 0 ? Number(factor) : 1;
  const n = Math.max(1, Math.round(Number(raciones) || 1));
  return { raciones: n, tuya: f, otras: n - 1, total: Math.round((f + n - 1) * 100) / 100 };
}

// ------------------------------------------------------------ siempre tengo
export const limpiarTengo = (xs) => [...new Set((Array.isArray(xs) ? xs : []).map((x) => String(x || '').trim()).filter(Boolean))].slice(0, MAX_TENGO);
export const alternarTengo = (xs, clave) => { const t = limpiarTengo(xs); return t.includes(clave) ? t.filter((x) => x !== clave) : limpiarTengo([...t, clave]); };
// La lista partida: lo que hay que comprar y lo que ya hay en casa
export function repartirLista(lista, tengo = []) {
  const t = new Set(limpiarTengo(tengo));
  const items = lista?.items || [];
  return { comprar: items.filter((i) => !t.has(i.clave)), enCasa: items.filter((i) => t.has(i.clave)) };
}

// ------------------------------------------------------------ a mano
const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, LARGO_MANO);
export const limpiarMano = (xs) => {
  const out = [];
  for (const x of Array.isArray(xs) ? xs : []) { const t = limpio(x); if (t && !out.some((y) => y.toLowerCase() === t.toLowerCase())) out.push(t); }
  return out.slice(0, MAX_MANO);
};
// Anadir lo escrito (varias cosas separadas por comas o por lineas, de una vez)
export const anadirAMano = (xs, texto) => limpiarMano([...limpiarMano(xs), ...String(texto || '').split(/[,;\n]+/)]);
export const quitarDeMano = (xs, texto) => limpiarMano(xs).filter((x) => x !== texto);

// ------------------------------------------------------------ la lista entera y su texto
// La lista de esos dias, para tantos de casa: { items, libres, comprar, enCasa, mano }
export function listaDeLaCasa({ entradas = [], recetas = [], asignaciones = [], dias = null, casa = 1, tengo = [], mano = [] } = {}) {
  const xs = entradasDeCasa(dias ? deLosDias(entradas, dias) : entradas, casa);
  const lista = listaCompra(xs, recetas, asignaciones);
  return { ...lista, ...repartirLista(lista, tengo), mano: limpiarMano(mano) };
}
// En texto, para compartirla: lo que hay que comprar por secciones (lo ya tachado, marcado), lo anadido a mano y lo que
// no sale de recetas. Lo que siempre tiene en casa no va.
export function textoParaCompartir({ comprar = [], libres = [], mano = [] } = {}, { titulo = 'Lista de la compra', tachados = [], casa = 1, platos = [] } = {}) {
  const hecho = new Set(tachados);
  const marca = (k) => (hecho.has(k) ? '☑' : '☐');
  const lineas = [casa > 1 ? `${titulo} (para ${casa})` : titulo];
  for (const { seccion, items } of porSecciones(comprar)) { lineas.push('', `${seccion}:`); for (const i of items) lineas.push(`${marca(i.clave)} ${lineaCompra(i)}`); }
  if (mano.length) { lineas.push('', 'Además:'); for (const t of mano) lineas.push(`${marca(`mano:${t}`)} ${t}`); }
  // (10/12/2026, tus platos) lo que llevan sus platos de esos dias, tal cual lo escribio
  for (const g of platos) { lineas.push('', `${g.plato.nombre}${g.veces > 1 ? ` (${g.veces} veces)` : ''}:`); for (const l of g.lineas) lineas.push(`${marca(clavePlatoCompra(g.plato.id, l))} ${l}`); }
  if (libres.length) { lineas.push('', 'Sin receta:'); for (const t of libres) lineas.push(`☐ ${t}`); }
  return lineas.join('\n');
}
// «12 cosas por comprar» / «Todo comprado»
export const clavePlatoCompra = (id, linea) => `plato:${id}:${linea}`;
export function textoPendiente({ comprar = [], mano = [] } = {}, tachados = [], platos = []) {
  const hecho = new Set(tachados);
  const dePlatos = platos.flatMap((g) => g.lineas.map((l) => clavePlatoCompra(g.plato.id, l)));
  const total = comprar.length + mano.length + dePlatos.length;
  const quedan = comprar.filter((i) => !hecho.has(i.clave)).length + mano.filter((t) => !hecho.has(`mano:${t}`)).length + dePlatos.filter((k) => !hecho.has(k)).length;
  if (!total) return '';
  return quedan === 0 ? 'Todo comprado' : quedan === 1 ? '1 cosa por comprar' : `${quedan} cosas por comprar`;
}

// ------------------------------------------------------------ tu tarde de taper
// Lo que conviene cocinar de una vez con el menu de esos dias: las recetas que el recetario marca para varios dias (o que
// se adelantan en parte) y, de las que no dicen nada (las del coach), las que se repiten. De la que mas tarda a la que menos (la que no dice su tiempo, al final):
// se empieza por lo que mas tarda y, mientras se hace, se prepara lo demas.
// [{ id, receta, nombre, veces, raciones, dias: [fechas], tomas, tipo: 'varios' | 'parte' | 'repite', nota, tiempo, minutos }]
export function tardeDeTaper(entradas = [], recetas = [], { casa = 1 } = {}) {
  // (la misma receta puede venir dos veces: la del atleta, sin lo que dice el recetario, y la del equipo, con ello: manda la que lo trae)
  const R = {};
  for (const r of recetas) if (!R[r.id] || (r.libro && !R[r.id].libro)) R[r.id] = r;
  const otros = limpiarCasa(casa) - 1;
  const g = new Map();
  for (const e of entradas) {
    const r = e.receta_id ? R[e.receta_id] : null;
    if (!r) continue;
    const x = g.get(r.id) || { id: r.id, receta: r, nombre: r.nombre, veces: 0, raciones: 0, dias: [], tomas: [] };
    x.veces += 1;
    x.raciones += Number(e.raciones || 1) + (TOMAS_CASA.includes(e.toma) ? otros : 0);
    if (!x.dias.includes(e.fecha)) x.dias.push(e.fecha);
    if (!x.tomas.includes(e.toma)) x.tomas.push(e.toma);
    g.set(r.id, x);
  }
  const out = [];
  for (const x of g.values()) {
    const r = x.receta;
    const parte = /^Se adelanta en parte/.test(textoBatch(r));
    // (la que el recetario dice que no es para varios dias no entra aunque se repita: se hace en el momento)
    const dice = r.libro && typeof r.libro === 'object' && String(r.libro.batch || '').trim() !== '';
    // (de las que no dicen nada, las que se repiten en comida o cena: un desayuno que se repite se hace en el momento)
    const tipo = esParaVariosDias(r) ? 'varios' : parte ? 'parte' : !dice && x.veces >= 2 && x.tomas.some((t) => TOMAS_CASA.includes(t)) ? 'repite' : null;
    if (!tipo) continue;
    const m = r.minutos == null || !Number.isFinite(Number(r.minutos)) ? null : Number(r.minutos);
    out.push({ ...x, dias: [...x.dias].sort(), tomas: ordenarTomas(x.tomas), raciones: Math.round(x.raciones * 100) / 100, tipo, nota: textoBatch(r), tiempo: textoTiempo(r), minutos: m });
  }
  return out.sort((a, b) => ((b.minutos ?? -1) - (a.minutos ?? -1)) || a.nombre.localeCompare(b.nombre, 'es'));
}
// «3 veces esta semana» / «1 vez»
export const textoVecesTaper = (x) => (x.veces === 1 ? '1 vez' : `${x.veces} veces`);
// Por que entra: «Para varios dias», «Se adelanta en parte» o «La repites»
export const porQueTaper = (x) => (x.tipo === 'repite' ? 'La repites' : x.nota || (x.tipo === 'varios' ? 'Para varios días' : 'Se adelanta en parte'));

// ------------------------------------------------------------ el menu en papel
// La semana en filas, para imprimirla: [{ fecha, tomas: [{ toma, nombre, lineas: ['Pollo al curry (2 raciones)'] }], total }]
// Solo los dias con algo; las comidas, las del atleta y en su orden. total: lo que suma el dia ({ kcal, proteina_g... }).
export function menuEnPapel(entradas = [], lunes, tomas = []) {
  const porDia = menuPorDia(entradas, lunes);
  const suyas = ordenarTomas([...new Set([...(tomas || []), ...entradas.map((e) => e.toma)])]);
  return diasDeSemana(lunes).map((fecha) => {
    const d = porDia[fecha] || {};
    const filas = suyas.filter((t) => (d[t] || []).length).map((t) => ({
      toma: t, nombre: NOMBRE_TOMA[t] || t,
      lineas: d[t].map((e) => { const n = Number(e.raciones || 1); return `${e.texto}${e.receta_id && n !== 1 ? ` (${String(n).replace('.', ',')} raciones)` : ''}`; }),
    }));
    return { fecha, tomas: filas, total: totalesDia(entradas.filter((e) => e.fecha === fecha)) };
  }).filter((x) => x.tomas.length);
}
