// (25/12/2026, encargo de Pelayo) Lo que se puede coger en un súper y comer sin cocinar (en un hotel, de viaje, en el trabajo): lo que más
// proteína lleva para lo que suma, por supermercado y por momento del día, y una propuesta entera de cada uno. Los productos los elige
// scripts/super/elegidos.txt y las cifras salen de Open Food Facts por el código de barras (scripts/super/elegir.py → datos/super.json).
// Sin plan que cuente kcal, o con antecedente de TCA, salen sin cifras, como las cadenas (logica/cadenas-fuera.js). Su foto es la de Open Food Facts
// (CC BY-SA 3.0; Pelayo, 25/12: «Añade las fotos libres si»), recortada con scripts/super/fotos.py: web/super/<código>.webp.
//   producto: [nombre, ración, gramos, kcal, proteína, grasa, hidratos (por 100 g), cuándo ('d' 'm' 'c'; 'v' sin carne ni pescado), código]
//   juntos: [cuándo, [qué productos], [con qué más, cómo se dice que eso no se cuenta]]
const llano = (t) => String(t || '').normalize('NFD').replace(/[^\p{L}\p{N}\s]/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const superPorId = (supers, id) => supers.find((s) => s.id === id) || null;
// El súper que dice lo escrito al apuntarla («Mercadona», «lidl de la esquina»). «Dia» solo si es lo único: «día de fiesta» no es un súper
export function superDeTexto(supers, texto) {
  const t = llano(texto); if (!t) return null;
  return supers.find((s) => { const n = llano(s.nombre); return t === n || (n !== 'dia' && t.startsWith(`${n} `)); }) || null;
}
// De qué momento es cada comida del día: el desayuno, las de entre horas y las grandes
export const momentoDe = (toma) => (toma === 'desayuno' ? 'd' : ['comida', 'cena'].includes(toma) ? 'c' : 'm');
const PARA = { d: 'desayunar', m: 'media mañana o la merienda', c: 'comer o cenar' };
const deRacion = ([, , g, k, p]) => ({ kcal: (k * g) / 100, proteina: (p * g) / 100 });

// cifras: si cuenta kcal (y sin antecedente de TCA); g: la proteína que busca en esta comida
// → { titulo, marca, juntos: { cosas, con, sin, proteina, kcal, llega }, xs: [{ nombre, racion, sinCarne, proteina, kcal, llega }], fuente }
export function pautaDeSuper(s, { momento = 'c', cifras = false, g = null, visto = '' } = {}) {
  const llega = (p) => cifras && !!g && p >= g * 0.9;
  const fila = (x) => { const r = deRacion(x); return { nombre: x[0], racion: x[1], sinCarne: x[7].includes('v'), codigo: x[8], ...(cifras ? { proteina: Math.round(r.proteina), kcal: Math.round(r.kcal), llega: llega(r.proteina) } : {}) }; };
  const [, ix, [con, sin]] = s.juntos.find(([c]) => c === momento), suma = ix.map((i) => deRacion(s.xs[i])).reduce((a, b) => ({ kcal: a.kcal + b.kcal, proteina: a.proteina + b.proteina }));
  return {
    titulo: `En ${s.nombre}, para ${PARA[momento]} sin cocinar`, marca: s.marca,
    juntos: { cosas: ix.map((i) => ({ nombre: s.xs[i][0], racion: s.xs[i][1] })), con, sin, ...(cifras ? { proteina: Math.round(suma.proteina), kcal: Math.round(suma.kcal), llega: llega(suma.proteina) } : {}) },
    xs: s.xs.filter((x) => x[7].includes(momento)).map(fila),
    fuente: `${cifras ? 'Cifras' : 'Elegidos con las cifras'} de Open Food Facts, donde la gente copia las etiquetas (${visto}). Mira la del envase: pueden haber cambiado.`,
  };
}
