// FBE Esencial en casa (28/12/2026; aprobado por Pelayo a las 20:31, «Perfecto con ello»): «Primeras 4 semanas» para quien
// empieza de cero y entrena en casa o al aire libre. Son las mismas cuatro semanas de la guía (los mismos dos días, series,
// esfuerzo y marcas en la cuarta) con ejercicios que puede hacer allí. Antes le salía la de gimnasio (prensa, press en
// máquina y jalón), aunque hubiera dicho que entrena en casa. Lógica pura; la base hace lo mismo (migración 163,
// fbe_privado.esencial_en_casa) y test/esencial-casa.test.mjs comprueba que coinciden.
import { NOMBRE_PRIMERAS_4 } from './esencial.js';
import { enGimnasio } from './esencial-gustos.js';

export const DESCRIPCION_CASA = 'La guía del vídeo, en su versión para casa: dos días por semana que no vayan seguidos y la misma sesión las cuatro semanas. En la cuarta, tus marcas: el punto de partida para todo lo que venga.';
export const REMO_MOCHILA = 'Remo con mochila';

// Lo que cambia, ejercicio a ejercicio: { de: el de la guía, a: [los que valen, el primero que esté en la biblioteca], nota }
// (la plancha se queda; sin mancuernas, sin su alternativa, que es un curl)
export function cambiosEnCasa(cuestionario = {}) {
  const m = Array.isArray(cuestionario?.material) ? cuestionario.material : [];
  const pesas = m.includes('mancuernas');
  const remo = pesas ? { a: ['Remo con mancuerna a una mano', 'Remo con mancuerna'], nota: 'Con una mancuerna, primero un brazo y luego el otro: las repeticiones son de cada brazo.' }
    : m.includes('gomas') ? { a: ['Remo con goma sentado', 'Remo con banda'], nota: 'Con la goma. Si se te hace fácil, cógela más corta.' }
      : { a: [REMO_MOCHILA], nota: 'Con una mochila cargada con libros o botellas. Si se te hace fácil, mete más peso.' };
  return [
    { de: 'Prensa de piernas', a: ['Sentadilla a un banco'], nota: `Empieza sin peso (deja los kilos en blanco), en un banco o una silla que no se mueva. Si se te hace fácil, coge ${pesas ? 'una mancuerna' : 'una mochila con peso'}.` },
    ...(pesas ? [] : [{ de: 'Peso muerto rumano con mancuernas', a: ['Puente de glúteo'], nota: 'Empieza sin peso (deja los kilos en blanco). Si se te hace fácil, apoya una mochila con peso en la cadera.' }]),
    { de: 'Press de pecho en máquina', a: ['Flexiones'], nota: 'Sin peso (deja los kilos en blanco). Con más o menos inclinación según tu nivel: cuanto más altas apoyes las manos, más fácil.' },
    { de: 'Jalón al pecho', ...remo },
    ...(pesas ? [] : [{ de: 'Plancha abdominal', a: ['Plancha abdominal'], nota: null }]),
  ];
}

// Los cinco ejercicios que hará (para enseñarlos antes de tener plan): los de la guía con sus cambios
export function primerasEnCasa(ejercicios = [], cuestionario = {}) {
  if (enGimnasio(cuestionario)) return ejercicios;
  const de = new Map(cambiosEnCasa(cuestionario).map((x) => [x.de, x]));
  return ejercicios.map((e) => { const x = de.get(e.nombre); return x ? { ...e, nombre: x.a[0], nota: x.nota, alternativa: null } : e; });
}

// Sus cuatro semanas son las de casa (lo dice su propio plan, no lo que conteste después)
export const planEnCasa = (bloques) => (Array.isArray(bloques) ? bloques : bloques ? [bloques] : [])
  .some((b) => b?.nombre === NOMBRE_PRIMERAS_4 && b.estado !== 'cancelado' && b.descripcion === DESCRIPCION_CASA);

// ¿Lo que hace ahora se hace en casa? (su bloque: las cuatro semanas de casa o una rutina de casa del catálogo; las de viaje, no).
// Para que la sesión abra en «Casa» y no en «Gimnasio» (test/esencial-casa.test.mjs mira que valga para todas las del catálogo)
const RUTINA_DE_CASA = /^\d d\u00edas \u00b7 .*(en casa|con gomas|con mancuernas y banco|Calistenia)/;
export const seHaceEnCasa = (bloque) => !!bloque && (planEnCasa(bloque) || RUTINA_DE_CASA.test(bloque.nombre || ''));

// Los textos de las primeras semanas, sin lo que solo pasa en un gimnasio (se quita esa frase; lo demás, igual)
const SOLO_GIMNASIO = [
  ['El primer día, pide a alguien de sala que te ajuste las máquinas: son cinco minutos y te ahorran un mes de dudas.', ''],
  ['Pide que te ajusten las máquinas y empieza con poco.', 'Empieza con poco.'],
  [' y el gimnasio ya no es un sitio raro', ''],
];
export const sinGimnasio = (texto) => SOLO_GIMNASIO.reduce((t, [a, b]) => t.replace(a, b), String(texto || '')).replace(/ {2,}/g, ' ').trim();
// Al enseñarle su plan (antes y después de pagar)
export const EN_TU_CASA = 'Las haces en casa, con lo que tienes: los mismos días y series, con ejercicios sin máquinas.';
