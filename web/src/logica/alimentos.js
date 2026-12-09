// (9/12/2026, nutrición, tanda 4: FBE Esencial; reglas R7 y N3 de «claude/nutricion-motor-reglas.md») Tus alimentos: la lista
// de la que el atleta marca lo que le gusta («sí», hasta 15) y lo que no come («no», hasta 10), por grupos y con buscador. Con
// ella, la propuesta de menú pone delante las recetas con lo que le gusta y deja fuera las que llevan lo que no come, y el
// recetario las oculta. Cada alimento se busca por sus palabras en el nombre y en los ingredientes de la receta (sin tildes,
// en singular y en plural). Es un filtro de gustos, no un control de alergias: lo dice la pantalla. Lógica pura.
import { variantesPalabra, esDeDieta } from './recetario-equipo.js';

export const MAX_SI = 15, MAX_NO = 10;
export const CLAVE_ALIMENTOS = 'comida:alimentos';

// Los grupos (cada uno con su ilustración, `esencial-grupo-<id>`, si existe)
export const GRUPOS_ALIMENTOS = [
  ['carne', 'Carne y aves'], ['pescado', 'Pescado y marisco'], ['huevos-lacteos', 'Huevos y lácteos'], ['legumbres', 'Legumbres y tofu'],
  ['cereales', 'Cereales, pan y patata'], ['verduras', 'Verduras'], ['frutas', 'Frutas'], ['grasas', 'Aceite, frutos secos y aguacate'],
];

// [id, nombre, grupo, palabras con las que se reconoce en una receta]
export const ALIMENTOS = [
  ['pollo', 'Pollo', 'carne', ['pollo', 'pechuga', 'contramuslo']],
  ['pavo', 'Pavo', 'carne', ['pavo']],
  ['ternera', 'Ternera', 'carne', ['ternera', 'vacuno', 'entrecot', 'buey']],
  ['cerdo', 'Cerdo', 'carne', ['cerdo', 'lomo', 'secreto', 'costilla', 'carrillera', 'magro']],
  ['carne_picada', 'Carne picada', 'carne', ['carne picada', 'hamburguesa', 'albondiga']],
  ['jamon_serrano', 'Jamón serrano', 'carne', ['jamon serrano', 'jamon iberico', 'jamon curado']],
  ['jamon_cocido', 'Jamón cocido', 'carne', ['jamon cocido', 'jamon york', 'jamon de york']],
  ['chorizo', 'Chorizo y embutido', 'carne', ['chorizo', 'salchichon', 'embutido', 'beicon', 'bacon', 'panceta']],
  ['conejo', 'Conejo', 'carne', ['conejo']],
  ['salchichas', 'Salchichas', 'carne', ['salchicha']],

  ['atun', 'Atún y bonito', 'pescado', ['atun', 'bonito', 'ventresca']],
  ['salmon', 'Salmón', 'pescado', ['salmon']],
  ['merluza', 'Merluza', 'pescado', ['merluza']],
  ['bacalao', 'Bacalao', 'pescado', ['bacalao']],
  ['pescado_azul', 'Sardinas y caballa', 'pescado', ['sardina', 'sardinilla', 'caballa', 'boqueron', 'anchoa']],
  ['pescado_blanco', 'Otros pescados blancos', 'pescado', ['lubina', 'dorada', 'lenguado', 'rape', 'emperador', 'corvina', 'trucha', 'pescado blanco']],
  ['gambas', 'Gambas y langostinos', 'pescado', ['gamba', 'langostino', 'gambon']],
  ['calamar', 'Calamar, sepia y pulpo', 'pescado', ['calamar', 'sepia', 'pulpo']],
  ['mejillones', 'Mejillones y almejas', 'pescado', ['mejillon', 'almeja', 'berberecho']],

  ['huevo', 'Huevo', 'huevos-lacteos', ['huevo', 'clara']],
  ['leche', 'Leche', 'huevos-lacteos', ['leche']],
  ['yogur', 'Yogur y skyr', 'huevos-lacteos', ['yogur', 'skyr', 'kefir']],
  ['queso_fresco', 'Queso fresco y requesón', 'huevos-lacteos', ['queso fresco', 'queso batido', 'requeson', 'cottage', 'ricotta']],
  ['queso', 'Queso curado', 'huevos-lacteos', ['queso curado', 'queso rallado', 'parmesano', 'manchego', 'queso semicurado']],
  ['mozzarella', 'Mozzarella y burrata', 'huevos-lacteos', ['mozzarella', 'burrata']],
  ['feta', 'Feta y queso de cabra', 'huevos-lacteos', ['feta', 'queso de cabra', 'halloumi']],
  ['proteina_polvo', 'Proteína en polvo', 'huevos-lacteos', ['proteina en polvo', 'whey', 'proteina de suero']],

  ['lentejas', 'Lentejas', 'legumbres', ['lenteja']],
  ['garbanzos', 'Garbanzos', 'legumbres', ['garbanzo', 'hummus']],
  ['alubias', 'Alubias', 'legumbres', ['alubia', 'judion', 'faba', 'verdina', 'frijol']],
  ['guisantes', 'Guisantes', 'legumbres', ['guisante']],
  ['edamame', 'Edamame y soja', 'legumbres', ['edamame', 'soja texturizada']],
  ['tofu', 'Tofu', 'legumbres', ['tofu']],
  ['tempeh', 'Tempeh y seitán', 'legumbres', ['tempeh', 'seitan']],

  ['arroz', 'Arroz', 'cereales', ['arroz', 'risotto']],
  ['pasta', 'Pasta', 'cereales', ['pasta', 'espagueti', 'macarron', 'tallarin', 'fideo', 'noodle', 'lasana', 'gnocchi']],
  ['pan', 'Pan', 'cereales', ['pan', 'tostada', 'bocadillo', 'sandwich', 'pita']],
  ['avena', 'Avena', 'cereales', ['avena', 'porridge']],
  ['patata', 'Patata', 'cereales', ['patata']],
  ['boniato', 'Boniato', 'cereales', ['boniato', 'batata']],
  ['quinoa', 'Quinoa', 'cereales', ['quinoa']],
  ['cuscus', 'Cuscús', 'cereales', ['cuscus']],
  ['tortillas_trigo', 'Tortillas de trigo o maíz', 'cereales', ['tortilla de trigo', 'tortilla de maiz', 'wrap', 'fajita', 'taco', 'quesadilla', 'burrito']],
  ['maiz', 'Maíz', 'cereales', ['maiz']],

  ['tomate', 'Tomate', 'verduras', ['tomate']],
  ['lechuga', 'Lechuga y hojas verdes', 'verduras', ['lechuga', 'rucula', 'canonigo', 'brotes']],
  ['espinacas', 'Espinacas', 'verduras', ['espinaca']],
  ['brocoli', 'Brócoli', 'verduras', ['brocoli']],
  ['coliflor', 'Coliflor', 'verduras', ['coliflor']],
  ['calabacin', 'Calabacín', 'verduras', ['calabacin']],
  ['berenjena', 'Berenjena', 'verduras', ['berenjena']],
  ['pimiento', 'Pimiento', 'verduras', ['pimiento']],
  ['cebolla', 'Cebolla', 'verduras', ['cebolla', 'cebolleta']],
  ['zanahoria', 'Zanahoria', 'verduras', ['zanahoria']],
  ['champinones', 'Champiñones y setas', 'verduras', ['champinon', 'seta', 'hongo', 'portobello']],
  ['calabaza', 'Calabaza', 'verduras', ['calabaza']],
  ['judias_verdes', 'Judías verdes', 'verduras', ['judia verde', 'judias verdes']],
  ['esparragos', 'Espárragos', 'verduras', ['esparrago']],
  ['pepino', 'Pepino', 'verduras', ['pepino', 'pepinillo']],
  ['col', 'Col y repollo', 'verduras', ['col', 'repollo', 'lombarda']],
  ['remolacha', 'Remolacha', 'verduras', ['remolacha']],
  ['puerro', 'Puerro', 'verduras', ['puerro']],
  ['ajo', 'Ajo', 'verduras', ['ajo']],

  ['platano', 'Plátano', 'frutas', ['platano']],
  ['manzana', 'Manzana', 'frutas', ['manzana']],
  ['frutos_rojos', 'Fresas y frutos rojos', 'frutas', ['fresa', 'frambuesa', 'arandano', 'frutos rojos']],
  ['citricos', 'Naranja y cítricos', 'frutas', ['naranja', 'mandarina', 'pomelo']],
  ['mango', 'Mango', 'frutas', ['mango']],
  ['pina', 'Piña', 'frutas', ['pina']],
  ['melocoton', 'Melocotón', 'frutas', ['melocoton']],
  ['kiwi', 'Kiwi', 'frutas', ['kiwi']],
  ['sandia', 'Sandía y melón', 'frutas', ['sandia', 'melon']],
  ['datiles', 'Dátiles y pasas', 'frutas', ['datil', 'pasa', 'higo']],

  ['aceite_oliva', 'Aceite de oliva', 'grasas', ['aceite de oliva']],
  ['aguacate', 'Aguacate', 'grasas', ['aguacate', 'guacamole']],
  ['nueces', 'Nueces', 'grasas', ['nuez']],
  ['almendras', 'Almendras', 'grasas', ['almendra']],
  ['cacahuete', 'Cacahuete', 'grasas', ['cacahuete']],
  ['otros_frutos_secos', 'Avellanas, anacardos y pistachos', 'grasas', ['avellana', 'anacardo', 'pistacho']],
  ['semillas', 'Semillas (chía, sésamo…)', 'grasas', ['chia', 'sesamo', 'semilla', 'pipa', 'tahini']],
  ['aceitunas', 'Aceitunas', 'grasas', ['aceituna']],
  ['chocolate', 'Chocolate y cacao', 'grasas', ['chocolate', 'cacao']],
  ['coco', 'Coco', 'grasas', ['coco']],
];

const POR_ID = new Map(ALIMENTOS.map((a) => [a[0], a]));
export const alimento = (id) => { const a = POR_ID.get(id); return a ? { id: a[0], nombre: a[1], grupo: a[2], palabras: a[3] } : null; };
export const alimentosDeGrupo = (grupo) => ALIMENTOS.filter((a) => a[2] === grupo).map((a) => alimento(a[0]));

const normal = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// El buscador de la lista: por el nombre o por alguna de sus palabras, sin tildes («atun» encuentra «Atún y bonito»; «skyr», «Yogur y skyr»)
export function buscarAlimentos(texto) {
  const q = normal(texto);
  if (!q) return ALIMENTOS.map((a) => alimento(a[0]));
  return ALIMENTOS.filter((a) => normal(a[1]).includes(q) || a[3].some((p) => p.includes(q))).map((a) => alimento(a[0]));
}

// Lo elegido, en limpio: solo ids de la lista, sin repetir, lo que está en «no» no puede estar en «sí», y con sus topes
export function limpiarAlimentos(x = {}) {
  const lista = (v) => [...new Set((Array.isArray(v) ? v : []).filter((id) => POR_ID.has(id)))];
  const no = lista(x?.no).slice(0, MAX_NO);
  const si = lista(x?.si).filter((id) => !no.includes(id)).slice(0, MAX_SI);
  return { si, no };
}
// Un toque en un alimento: sin marcar → «sí» → «no» → sin marcar (si no cabe en «sí», pasa a «no»; si tampoco, se queda como estaba)
export function tocarAlimento(x, id) {
  const { si, no } = limpiarAlimentos(x);
  if (!POR_ID.has(id)) return { si, no };
  if (si.includes(id)) return no.length < MAX_NO ? { si: si.filter((y) => y !== id), no: [...no, id] } : { si: si.filter((y) => y !== id), no };
  if (no.includes(id)) return { si, no: no.filter((y) => y !== id) };
  if (si.length < MAX_SI) return { si: [...si, id], no };
  return no.length < MAX_NO ? { si, no: [...no, id] } : { si, no };
}
export const estadoAlimento = (x, id) => ((x?.si || []).includes(id) ? 'si' : (x?.no || []).includes(id) ? 'no' : null);
// «6 que te gustan · 2 que no comes»
export function textoAlimentos(x) {
  const { si, no } = limpiarAlimentos(x);
  const partes = [si.length ? `${si.length} que te ${si.length === 1 ? 'gusta' : 'gustan'}` : '', no.length ? `${no.length} que no comes` : ''].filter(Boolean);
  return partes.join(' · ');
}

// ---------- En una receta ----------
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reDe = (palabras) => { const vs = [...new Set(palabras.flatMap(variantesPalabra))]; return vs.length ? new RegExp(`(^|[^a-z0-9])(${vs.map(escapar).join('|')})($|[^a-z0-9])`) : null; };
const RE = new Map();
const reAlimento = (id) => { if (!RE.has(id)) RE.set(id, reDe(POR_ID.get(id)?.[3] || [])); return RE.get(id); };
const textoReceta = (r) => normal([r?.nombre, ...(r?.ingredientes || []).map((i) => i?.nombre)].join(' | '));
// Los alimentos de la lista que lleva una receta (de los ids que se le pasan; sin ids, de todos)
export function alimentosDeReceta(r, ids = null) {
  const t = textoReceta(r);
  return (ids || ALIMENTOS.map((a) => a[0])).filter((id) => { const re = reAlimento(id); return !!re && re.test(t); });
}
export const llevaAlimento = (r, ids = []) => alimentosDeReceta(r, ids).length > 0;

// Su forma de comer (R7): qué recetas valen. Vegetariana y vegana, por la etiqueta de la receta (si el recetario no etiqueta
// ninguna, por lo que lleva: sin carne ni pescado; y la vegana, además, sin huevo ni lácteos ni miel); sin cerdo y sin pescado,
// por lo que lleva
const CERDO = ['cerdo', 'jamon_serrano', 'jamon_cocido', 'chorizo', 'salchichas'];
const deGrupo = (g) => ALIMENTOS.filter((a) => a[2] === g).map((a) => a[0]);
const CARNE = deGrupo('carne'), PESCADO = deGrupo('pescado'), HUEVOS_LACTEOS = deGrupo('huevos-lacteos');
const RE_CERDO = reDe(['lomo embuchado', 'panceta', 'beicon', 'bacon', 'costilla', 'secreto', 'carrillera']);
const RE_PESCADO = reDe(['pescado', 'marisco']);
const RE_CARNE = reDe(['carne', 'caldo de pollo', 'caldo de carne', 'gelatina']);
const RE_MIEL = reDe(['miel', 'queso', 'mantequilla', 'nata']);
const sinCarneNiPescado = (r) => !llevaAlimento(r, CARNE) && !llevaAlimento(r, PESCADO) && !RE_CARNE.test(textoReceta(r)) && !RE_PESCADO.test(textoReceta(r));
// conEtiquetas: ¿el recetario etiqueta sus recetas con esa dieta? (lo mira recetasParaTi con el recetario entero)
export function valeParaForma(r, forma = 'omnivora', conEtiquetas = true) {
  if (forma === 'vegetariana') return conEtiquetas ? esDeDieta(r, 'vegetariana') : sinCarneNiPescado(r);
  if (forma === 'vegana') return conEtiquetas ? esDeDieta(r, 'vegana') : sinCarneNiPescado(r) && !llevaAlimento(r, HUEVOS_LACTEOS) && !RE_MIEL.test(textoReceta(r));
  if (forma === 'sin_cerdo') return !llevaAlimento(r, CERDO) && !RE_CERDO.test(textoReceta(r));
  if (forma === 'sin_pescado') return !llevaAlimento(r, PESCADO) && !RE_PESCADO.test(textoReceta(r));
  return true;
}
// Las recetas que puede ver: fuera las de lo que no come y las que no van con su forma de comer
export function recetasParaTi(recetas = [], { no = [], forma = 'omnivora' } = {}) {
  const ids = limpiarAlimentos({ no }).no;
  const conEtiquetas = (forma === 'vegetariana' || forma === 'vegana') ? recetas.some((r) => esDeDieta(r, forma)) : true;
  return recetas.filter((r) => valeParaForma(r, forma, conEtiquetas) && !llevaAlimento(r, ids));
}
