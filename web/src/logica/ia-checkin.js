// (IA del iPhone, tercera tanda, 14/12/2026) «El check-in, hablando»: el atleta cuenta su semana de viva voz y su iPhone
// rellena las preguntas de las que ha hablado (horas de sueño, energía, recuperación, motivación, hambre, si disfruta la
// dieta), su peso si lo dice y «Algo más para tu coach» con sus palabras. Ninguna respuesta que no haya dicho:
//   · el peso y las horas de sueño los lee un lector propio (la cifra tiene que estar en lo dicho);
//   · las escalas las elige el modelo de una lista, y solo valen si ha hablado de eso (sus palabras, aquí abajo);
//   · la nota, solo con palabras y cifras de lo dicho.
// Nada se envía: todo queda en el repaso para cambiarlo antes de enviar.
import { ESCALAS, HORAS_SUENO } from './calculos.js';
import { numerosEnCifras } from './ia-serie.js';
import { llano, soloLoDicho } from './ia-texto.js';

// De qué tiene que haber hablado para que valga cada escala
const HABLA = {
  energia: /\b(energi|cansad|cansancio|agotad|exhaust|reventad|descansad|pilas|fresc|sin fuerzas|con fuerzas)/,
  recuperacion: /\b(recuper|fatiga|fatigad|agujeta|cargad|dolor muscular|me cuesta recuperar)/,
  motivacion: /\b(motivad|motivacion|desmotivad|ganas|animad|desanimad)/,
  saciedad: /\b(hambre|hambrient|saciad|llen[oa]|me quedo bien|me quedo con)/,
  satisfaccion_dieta: /\b(disfrut|me gusta|me gustan|aburrid|harto|a gusto|satisfech)/,
};
export const CAMPOS_ESCALA = Object.keys(HABLA);
const TOPE = { energia: 5, recuperacion: 5, motivacion: 5, saciedad: 4, satisfaccion_dieta: 5 };

// Las horas de sueño dichas («duermo unas seis horas y media») → su tramo, o null
export function suenoDicho(texto) {
  const t = numerosEnCifras(llano(texto));
  if (!/\b(duermo|dormido|dormi|durmiendo|dormir|sueno|noches?)\b/.test(t)) return null;
  const m = t.match(/\b(\d{1,2}(?:\.\d)?)\s*(?:horas?|h)\b/) || t.match(/\b(?:duermo|he dormido|dormi|durmiendo)\s+(?:unas?\s+|sobre\s+|como\s+|mas o menos\s+)?(\d{1,2}(?:\.\d)?)\b/);
  if (!m) return null;
  const h = Number(m[1]);
  if (!(h >= 2 && h <= 14)) return null;
  return h < 5 ? '<5' : h < 6 ? '5-6' : h < 7 ? '6-7' : h <= 8 ? '7-8' : '>8';
}

// El peso dicho («peso ochenta y dos con cuatro», «estoy en 78,5 kilos») → kg, o null
export function pesoDicho(texto) {
  const t = numerosEnCifras(llano(texto)).replace(/(\d+) con (\d)\b/g, '$1.$2');
  const m = t.match(/\b(?:peso|pesaba|pese|me he pesado|estoy en|la bascula marca|bascula)\D{0,16}(\d{2,3}(?:\.\d{1,2})?)\s*(?:kilos|kg|kilogramos)?\b/) || t.match(/\b(\d{2,3}(?:\.\d{1,2})?)\s*(?:kilos|kg)\b/);
  if (!m) return null;
  const kg = Number(m[1]);
  return kg >= 25 && kg <= 350 ? Math.round(kg * 10) / 10 : null;
}

// Las instrucciones: solo las preguntas que tiene su check-in (campos: los de CAMPOS_ESCALA que salen)
export function instruccionesCheckin(campos = CAMPOS_ESCALA) {
  const nombre = { energia: 'su energía', recuperacion: 'cómo se recupera', motivacion: 'su motivación', saciedad: 'si se queda con hambre', satisfaccion_dieta: 'si disfruta las comidas de la dieta' };
  const clave = { energia: 'energia', recuperacion: 'recuperacion', motivacion: 'motivacion', saciedad: 'saciedad', satisfaccion_dieta: 'satisfaccion' };
  const escalas = { energia: ESCALAS.energia, recuperacion: ESCALAS.recuperacion, motivacion: ESCALAS.motivacion, saciedad: ESCALAS.saciedad, satisfaccion_dieta: ESCALAS.satisfaccion };
  return [
    'Te paso lo que ha dicho un atleta al contestar su check-in semanal. Contesta solo las preguntas de las que habla',
    'claramente; si no habla de una, no la pongas. Una línea por respuesta, con este formato exacto: clave: valor.',
    ...campos.filter((c) => clave[c]).map((c) => `${clave[c]} (${nombre[c]}): un número del 1 al ${escalas[c].length}: ${escalas[c].map((x, i) => `${i + 1} ${x}`).join('; ')}.`),
    'notas: lo que cuente que no encaje en lo anterior, con sus mismas palabras y en primera persona, sin resumir de más.',
    'No inventes nada ni pongas lo que no ha dicho.',
  ].join('\n');
}

// Lo que se rellena: { f: { energia, …, horas_sueno, notas }, peso, rellenas: [ids de pasos] }
// campos: los de CAMPOS_ESCALA que salen; conSueno, conPeso, conNotas: si esas preguntas salen en su check-in
export function leerCheckinHablado(salida, dicho, { campos = CAMPOS_ESCALA, conSueno = true, conPeso = true, conNotas = true } = {}) {
  const t = ` ${llano(dicho)} `;
  const f = {};
  const de = { energia: 'energia', recuperacion: 'recuperacion', motivacion: 'motivacion', saciedad: 'saciedad', satisfaccion: 'satisfaccion_dieta', satisfaccion_dieta: 'satisfaccion_dieta' };
  for (const l of String(salida || '').split('\n')) {
    const m = llano(l).match(/^\s*[-*]?\s*([a-z_]+)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const k = de[m[1]];
    if (k && campos.includes(k)) {
      const n = Number((m[2].match(/^\d/) || [])[0]);
      if (n >= 1 && n <= TOPE[k] && HABLA[k].test(t)) f[k] = n;
      continue;
    }
    if (m[1] === 'notas' && conNotas) {
      const nota = l.replace(/^\s*[-*]?\s*notas\s*:\s*/i, '').trim().replace(/^["\u00ab\u201c]+|["\u00bb\u201d]+$/g, '').trim();
      if (nota.length >= 6 && !/^(ninguna|nada|no|-)\.?$/i.test(nota) && soloLoDicho(nota, dicho, { umbral: 0.85, largo: 1.05 })) f.notas = nota.slice(0, 1000);
    }
  }
  if (conSueno) { const s = suenoDicho(dicho); if (s && HORAS_SUENO.includes(s)) f.horas_sueno = s; }
  const peso = conPeso ? pesoDicho(dicho) : null;
  const rellenas = [peso != null && 'peso', f.horas_sueno && 'sueno', f.energia && 'energia', f.recuperacion && 'recuperacion', f.motivacion && 'motivacion', f.saciedad && 'saciedad', f.satisfaccion_dieta && 'satisfaccion', f.notas && 'notas'].filter(Boolean);
  return { f, peso, rellenas };
}
