// (10/12/2026, nutrición, tanda 6, mejora 13) Los alimentos básicos, sin envase (arroz cocido, pechuga, plátano…), para
// apuntarlos sin escáner. Sus valores por 100 g y el peso de sus raciones son los de la tabla de la USDA (FoodData Central,
// SR Legacy; de dominio público): están en datos/alimentos-basicos.js, que genera scripts/alimentos-usda.py y se pide solo
// al abrir el buscador. Aquí, lo que se hace con ellos: buscarlos y darles la forma de un producto, para que la hoja de
// «Sumar un producto» los trate igual (gramos → lo que suman). Funciones puras, probadas en test/alimentos-basicos.test.mjs.

export const MIN_LETRAS_BASICO = 2;
export const MAX_BASICOS = 8;

// Sin tildes y en minúsculas (recorriendo las letras: el build no deja letras raras dentro de una expresión regular)
export function limpioBasico(t) {
  let o = '';
  for (const ch of String(t ?? '').normalize('NFD')) { const c = ch.codePointAt(0); if (c < 0x300 || c > 0x36f) o += ch; }
  return o.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();
}

// Una fila de la lista → un producto como los del escáner (logica/alimentos.js): sus cifras por 100 g y su ración
export function productoBasico(fila) {
  if (!Array.isArray(fila) || fila.length < 8) return null;
  const [fdc, grupo, nombre, kcal, p, c, g, f, racionG = null, racion = null] = fila;
  if (!Number.isFinite(Number(fdc)) || typeof nombre !== 'string' || !nombre) return null;
  return {
    codigo: `usda:${fdc}`,
    fdc: Number(fdc),
    basico: true,
    grupo,
    nombre,
    marca: '',
    cantidad: '',
    racion_g: racionG != null && Number(racionG) > 0 ? Number(racionG) : null,
    racion: racion || '',
    unidad: 'g',
    por100: { kcal, proteina_g: p, carbos_g: c, grasa_g: g, fibra_g: f ?? null },
    imagen: null,
  };
}
export const esBasico = (prod) => !!prod && (prod.basico === true || /^usda:\d+$/.test(String(prod.codigo || '')));
// Su ficha en la web de la USDA (para quien quiera ver de dónde sale)
export const urlBasico = (prod) => (esBasico(prod) && Number(prod.fdc || String(prod.codigo).slice(5)) > 0 ? `https://fdc.nal.usda.gov/food-details/${Number(prod.fdc || String(prod.codigo).slice(5))}/nutrients` : null);

// «1 mediano (118 g)»: la ración de un alimento básico, como se enseña en el botón de la cantidad
export function textoRacionBasico(prod) {
  if (!prod?.racion_g) return '';
  const g = String(prod.racion_g).replace('.', ',');
  return prod.racion ? `${prod.racion} (${g} g)` : `${g} g`;
}

// Buscar en la lista: todas las palabras escritas tienen que estar en el nombre o en sus otras formas de llamarlo. Primero
// los que empiezan por lo escrito, luego los que tienen una palabra que empieza así, luego el resto; a igualdad, el orden
// de la lista (que va por grupos). Con menos de dos letras, nada.
export function buscarBasicos(filas, texto, max = MAX_BASICOS) {
  const q = limpioBasico(texto);
  if (q.length < MIN_LETRAS_BASICO || !Array.isArray(filas)) return [];
  const palabras = q.split(' ').filter(Boolean);
  const hallados = [];
  filas.forEach((fila, i) => {
    const nombre = limpioBasico(fila?.[2]);
    if (!nombre) return;
    const alias = (Array.isArray(fila[10]) ? fila[10] : []).map(limpioBasico);
    const todo = [nombre, ...alias].join(' | ');
    const trozos = todo.split(/[ |]+/).filter(Boolean);
    if (!palabras.every((w) => trozos.some((t) => t.startsWith(w)) || todo.includes(w))) return;
    const puesto = nombre.startsWith(q) ? 0 : alias.some((a) => a.startsWith(q)) ? 1 : palabras.every((w) => trozos.some((t) => t.startsWith(w))) ? 2 : 3;
    hallados.push({ puesto, i, fila });
  });
  return hallados.sort((a, b) => a.puesto - b.puesto || a.i - b.i).slice(0, max).map((x) => productoBasico(x.fila)).filter(Boolean);
}

// La lista entera, revisada (lo que se enseña a Pelayo y lo que comprueban las pruebas): cada fila con sus cifras en orden
export function filaBasicaValida(fila, grupos) {
  if (!Array.isArray(fila) || fila.length !== 11) return false;
  const [fdc, grupo, nombre, kcal, p, c, g, f, rg, rt, alias] = fila;
  const cifra = (x, max) => typeof x === 'number' && x >= 0 && x <= max;
  return Number.isInteger(fdc) && fdc > 0 && grupos.includes(grupo) && typeof nombre === 'string' && nombre.length >= 3 && nombre.length <= 60
    && Number.isInteger(kcal) && kcal >= 0 && kcal <= 900 && cifra(p, 100) && cifra(c, 100) && cifra(g, 100) && (f === null || cifra(f, 100))
    && p + c + g <= 100.5 && ((rg === null && rt === null) || (typeof rg === 'number' && rg > 0 && rg <= 1000 && typeof rt === 'string' && rt.length >= 3))
    && Array.isArray(alias) && alias.every((a) => typeof a === 'string' && a.length >= 2);
}
