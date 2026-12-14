// (IA del iPhone, tercera tanda, 14/12/2026) «Pregunta a las guías»: en «Buscar en la app», «¿cómo respiro en la
// sentadilla?» lleva al párrafo de una guía o de una ficha de técnica que lo responde, tal cual está escrito, con su
// enlace. Aquí se sacan los párrafos que comparten palabras con la pregunta; el modelo del iPhone solo elige uno de esos
// (su número). No escribe nada: lo que se enseña es siempre el texto de la guía.
import { indiceDeGuia, fichaParaLeer } from './guias.js';
import { llano, palabrasDe, puntos, corto, leerNumeros } from './ia-texto.js';

const PREGUNTA = /^(como|por que|porque|para que|que es|que son|que significa|que hago|que hacer|que pasa|que tal|debo|deberia|tengo que|puedo|se puede|es normal|es malo|es bueno|es mejor|sirve|vale la pena|conviene|hace falta|cuanto|cuanta|cuantos|cuantas|cuando|donde|cual|cuales|hay que)\b/;
// Lo que es de su historial («¿cuánto hice…?», «mi récord…»): eso lo contesta «Pregunta a tu historial»
const DE_HISTORIAL = /\b(hice|hize|he hecho|entrene|he entrenado|levante|he levantado|mi record|mis records|mejor marca|ultima vez|cuantas veces|movi|kilos movidos|llevo hechas?)\b/;

// ¿Parece una pregunta para las guías?
export function pareceDeGuias(texto) {
  const t = llano(texto).trim().replace(/^[\u00bf\s]+/, '');
  return t.length >= 10 && PREGUNTA.test(t) && !DE_HISTORIAL.test(t) && palabrasDe(t).length >= 2;
}

// Los párrafos que se pueden enseñar: los de cada sección de las guías y los de cada ficha (cada parte, entera)
export function parrafosDeGuias(guias = [], fichas = []) {
  const out = [];
  for (const g of guias) {
    for (const s of indiceDeGuia(g)) {
      for (const p of s.parrafos) if (p.length >= 40) out.push({ tipo: 'guia', guia: { id: g.id, clave: g.clave, titulo: g.titulo }, seccion: s.i, apartado: s.titulo, texto: p });
    }
  }
  for (const f of fichas) {
    const x = fichaParaLeer(f);
    const poner = (apartado, texto) => { if (texto && texto.length >= 30) out.push({ tipo: 'ficha', ficha: f, apartado, texto }); };
    poner('Qué es', x.descripcion);
    poner('Cómo', x.pasos.join('\n'));
    poner('Errores', x.errores.join('\n'));
    poner('Dónde poner la atención', x.atencion);
    poner('Sí, cuando', x.si);
    poner('No, cuando', x.no);
  }
  return out;
}

// Los que más palabras comparten con la pregunta (con el nombre de su guía, su apartado o su ejercicio), de más a menos
export function candidatosGuias(parrafos = [], pregunta = '', tope = 12) {
  const con = parrafos.map((p, i) => {
    const titulo = p.tipo === 'ficha' ? `${p.ficha.nombre} ${p.apartado}` : `${p.guia.titulo} ${p.apartado}`;
    return { p, i, n: puntos(pregunta, p.texto) + 1.5 * puntos(pregunta, titulo) };
  }).filter((x) => x.n >= 1.5);
  return con.sort((a, b) => b.n - a.n || a.i - b.i).slice(0, tope).map((x) => x.p);
}

export const INSTRUCCIONES_GUIAS = [
  'Ayudas a un atleta a encontrar la respuesta a su pregunta en las guías de su entrenador. Te paso su pregunta y unos',
  'párrafos numerados de esas guías. Elige el párrafo que responde a la pregunta. Contesta solo con su número, sin nada',
  'más. Si ninguno la responde de verdad, contesta 0. No contestes tú la pregunta.',
].join(' ');

export function textoParaGuias(pregunta, candidatos = []) {
  return [
    `Pregunta: «${corto(pregunta, 200)}»`,
    '',
    'Párrafos:',
    ...candidatos.map((p, i) => `${i + 1}. (${p.tipo === 'ficha' ? `${p.ficha.nombre}, ${p.apartado}` : `${p.guia.titulo}${p.apartado ? `, ${p.apartado}` : ''}`}) ${corto(p.texto.replace(/\n/g, ' · '), 260)}`),
  ].join('\n');
}

// El elegido, o null
export const leerParrafoElegido = (texto, candidatos = []) => {
  const [k] = leerNumeros(texto, candidatos.length, 1);
  return k ? candidatos[k - 1] : null;
};
