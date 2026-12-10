// (3/12/2026, capítulo de técnica) Lo que la ficha de un ejercicio añade según quién la lee: los detalles de su objetivo
// primero (técnica 5) y, en «Si te molesta», las líneas de sus zonas primero (técnica 3). Va aparte de logica/guias.js,
// que se carga al abrir la app: esto solo lo pide la ficha.
const objeto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const lista = (x) => (Array.isArray(x) ? x : []);

export const OBJETIVOS_DETALLE = { fuerza: 'Si buscas fuerza', musculo: 'Si buscas músculo' };
// Las mismas claves que ZONAS_LESION del cuestionario (logica/cuestionario.js)
export const ZONAS_MOLESTIA = ['cuello', 'hombro', 'codo', 'muneca_mano', 'espalda_alta', 'zona_lumbar', 'cadera', 'rodilla', 'tobillo_pie'];

// Los detalles: sin objetivo, para todos; los de su objetivo, delante y marcados (tuyo); los de otro, detrás con su etiqueta.
// Un objetivo que no conocemos cuenta como «para todos».
export function detallesPara(detalles = [], objetivos = []) {
  const suyo = lista(objetivos).find((o) => OBJETIVOS_DETALLE[o]) || null;
  const limpios = lista(detalles).map((d, i) => ({ ...d, objetivo: OBJETIVOS_DETALLE[d?.objetivo] ? d.objetivo : null, i }));
  const rango = (d) => (!d.objetivo ? 1 : d.objetivo === suyo ? 0 : 2);
  return limpios.sort((a, b) => rango(a) - rango(b) || a.i - b.i).map(({ i, ...d }) => ({ ...d, tuyo: !!suyo && d.objetivo === suyo }));
}

// «Si te molesta»: las de sus zonas (lesión de ahora o de antes) primero y marcadas (tuya); el resto, en su orden
export function molestiasPara(lineas = [], zonas = []) {
  const z = new Set(lista(zonas));
  const limpias = lista(lineas).map((l, i) => ({ ...l, zona: ZONAS_MOLESTIA.includes(l?.zona) ? l.zona : null, i }));
  return limpias.map((l) => ({ ...l, tuya: !!l.zona && z.has(l.zona) })).sort((a, b) => (b.tuya - a.tuya) || a.i - b.i).map(({ i, ...l }) => l);
}

// Las zonas de su cuestionario: lesiones de ahora (lesiones) y de antes (salud_extra.lesiones_pasadas), sin repetir
export function zonasDeCuestionario(c) {
  const ahora = lista(c?.lesiones).map((l) => objeto(l).zona);
  const antes = lista(objeto(c?.salud_extra).lesiones_pasadas).map((l) => objeto(l).zona);
  return [...new Set([...ahora, ...antes].filter((z) => ZONAS_MOLESTIA.includes(z)))];
}

// (motor 2) La línea de «Si te molesta» de esa zona en la ficha de un ejercicio (o null): el motor de molestias la propone
// antes de bajar la carga o cambiar de ejercicio
export function siMolestaDe(ficha, zona) {
  const o = objeto(ficha?.ficha ?? ficha);
  const l = lista(o.si_molesta).map((x) => (typeof x === 'string' ? { texto: x } : objeto(x))).find((x) => x.zona === zona && String(x.texto || '').trim());
  return l ? String(l.texto).trim() : null;
}
