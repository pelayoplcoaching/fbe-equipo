// (2/1/2027) La ficha de un atleta, adelantada. Abrirla eran seis esperas a la base una detrás de otra (la ficha, sus bloques,
// y del bloque que se abre, sus semanas, sus sesiones, sus ejercicios y sus series). Lo que se pide aquí es lo mismo que
// pedirán la ficha y el editor: las consultas iguales se comparten (datos/api.js, COMPARTIR_MS), así que cuando se pintan, la
// respuesta ya ha llegado o está de camino. Se llama al pasar el ratón por su nombre, al poner el dedo encima y al abrirla.
import { cronometro } from '../../rendimiento.js';

// El bloque que se abre al entrar en «Programa»: el activo o, si no hay, el último
export const bloqueQueSeAbre = (bloques = []) => bloques.find((b) => ['activo', 'ajustado'].includes(b.estado)) || bloques[0] || null;

export function adelantarFicha(api, atletaId) {
  api.ficha(atletaId).catch(() => {});
  api.bloquesDe(atletaId).then((bs) => { const x = bloqueQueSeAbre(bs); return x ? api.bloqueCompleto(x.id) : null; }).catch(() => {});
}

// Cuánto tarda en verse su programa desde que se toca su nombre («Cómo va la app»): lo para el editor con el bloque cargado
let fin = null;
export const empiezaFicha = (cuenta) => { fin = cuenta ? cronometro('pantalla:ficha-bloque') : null; };
export const acabaFicha = () => { fin?.(); fin = null; };
