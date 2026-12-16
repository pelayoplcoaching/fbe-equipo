// (IA del iPhone, tercera tanda, 14/12/2026) «Contestar con tus frases»: en el iPhone del coach con Apple Intelligence, el
// modelo elige 2 o 3 de sus respuestas guardadas (las de «/») que encajan con lo que acaba de escribir el atleta. No
// redacta nada: solo elige números de la lista; el texto es siempre el del coach, con sus huecos rellenos.
import { corto, leerNumeros, puntos } from './ia-texto.js';

export const TOPE_CANDIDATAS = 20;

// Las que se le enseñan al modelo: todas si son pocas; si no, las que más palabras comparten con el mensaje y, detrás,
// las primeras de su lista (por su orden)
export function candidatasRespuesta(lista = [], mensaje = '', tope = TOPE_CANDIDATAS) {
  const rs = (Array.isArray(lista) ? lista : []).filter((r) => r && String(r.texto || '').trim());
  if (rs.length <= tope) return rs;
  const con = rs.map((r, i) => ({ r, i, p: puntos(mensaje, `${r.titulo || ''} ${r.texto}`) }));
  return con.sort((a, b) => b.p - a.p || a.i - b.i).slice(0, tope).sort((a, b) => a.i - b.i).map((x) => x.r);
}

export const INSTRUCCIONES_RESPUESTAS = [
  'Ayudas a un entrenador a contestar a su atleta. Te paso el último mensaje del atleta y una lista numerada de',
  'respuestas que el entrenador ya tiene escritas. Elige las que mejor encajan con lo que dice o pregunta el atleta, como',
  'mucho 3, de la que más encaja a la que menos. Contesta solo con sus números separados por comas, sin nada más. Si',
  'ninguna encaja de verdad con el mensaje, contesta 0.',
].join(' ');

export function textoParaElegir(mensaje, candidatas = []) {
  return [
    `Mensaje del atleta: «${corto(mensaje, 400)}»`,
    '',
    'Respuestas del entrenador:',
    ...candidatas.map((r, i) => `${i + 1}. ${r.titulo ? `${corto(r.titulo, 50)}: ` : ''}${corto(r.texto, 140)}`),
  ].join('\n');
}

// Las elegidas, en el orden del modelo: [respuesta]
export const leerElegidasRespuesta = (texto, candidatas = []) => leerNumeros(texto, candidatas.length, 3).map((k) => candidatas[k - 1]);
