// (4/12/2026, capítulo de volumen, FBE Equipo, punto 15) «Antes de publicar»: lo que parece un despiste de volumen. Cuatro
// avisos (frases aprobadas el 3/12/2026): un músculo por encima del máximo de su nivel, los isquiotibiales por encima de
// 15, un músculo por encima de 30 y un músculo que sube más de un 20 % de golpe. Quedarse por debajo del mínimo se sigue
// viendo en los chips de la semana, sin avisar. Avisan; no impiden nada.
import { num, NOMBRE_GRUPO } from './calculos.js';
import { pautadoPorGrupo, rangoDe, valorDeRango, SOLO_DIRECTAS, TOPE_ISQUIOS, TOPE_MUSCULO } from './volumen.js';

export const SUBE_PCT = 20;          // más de un 20 % de una semana a la siguiente
export const SUBE_DESDE = 4;         // …en un músculo que ya llevaba cuatro series o más
export const SUBE_SERIES = 2;        // …y que sube dos series o más (una serie suelta no es «de golpe»)
const SIN_SUBIDA = ['descarga', 'evaluacion'];

const nombre = (g) => NOMBRE_GRUPO[g] || g;
const series = (n) => `${num(n)} ${n === 1 ? 'serie' : 'series'}`;

// pautas: las de la semana que se publica ([{ ejercicio_id, series }]); anteriores: las de la semana anterior del bloque
// ([] si no hay o no toca comparar); ejercicios: { id: { grupos_musculares } }; nivel: el de sus rangos ('principiante' |
// 'entre' | 'intermedio' | 'avanzado'; null en una plantilla: sin aviso de nivel); objetivo: los rangos que le haya puesto
// su coach ({ grupo: [min, max] }); foco: el de la semana; focoAnterior: el de la anterior; especiales: los músculos que su
// coach está especializando, con las series a las que quiere llegar ({ grupo: objetivo }): hasta ahí, ni «por encima de su
// nivel» ni «sube de golpe»
// → [{ sesion: '', texto, pautaId: null, clave, grupo }] (los mismos campos que revisarSemana)
export function avisosVolumen({ pautas = [], anteriores = [], ejercicios = {}, nivel = null, objetivo = null, foco = null, focoAnterior = null, especiales = null } = {}) {
  const out = [];
  const ahora = pautadoPorGrupo(pautas, ejercicios);
  const antes = (anteriores || []).length ? pautadoPorGrupo(anteriores, ejercicios) : null;
  const di = (clave, grupo, texto) => out.push({ sesion: '', pautaId: null, clave, grupo, texto });
  for (const g of Object.keys(NOMBRE_GRUPO)) {
    const v = ahora[g];
    if (!v) continue;
    const total = v.total || 0;
    // Lo que se compara con el rango: en bíceps y tríceps, las series directas
    const x = valorDeRango(g, v);
    // 1. De mayor a menor: más de 30, los isquiotibiales por encima de 15 y el máximo de su nivel (uno solo por músculo)
    if (total > TOPE_MUSCULO) di('treinta', g, `${nombre(g)}: más de 30 series a la semana.`);
    else if (g === 'isquiotibiales' && total > TOPE_ISQUIOS) di('isquios', g, `Isquiotibiales: ${series(total)}. Por encima de 15 suele costar recuperarse.`);
    else if (especiales?.[g] != null) {
      if (x > especiales[g]) di('especial', g, `${nombre(g)}: ${series(x)}, por encima de las ${num(especiales[g])} de su especialización.`);
    } else if (nivel) {
      const { rango, propio } = rangoDe(objetivo, g, nivel);
      if (x > rango[1]) {
        const que = SOLO_DIRECTAS.includes(g) ? `${num(x)} ${x === 1 ? 'serie directa' : 'series directas'}` : series(x);
        di('nivel', g, propio ? `${nombre(g)}: ${que}, por encima del rango que le has puesto (${rango[0]}–${rango[1]}).` : `${nombre(g)}: ${que}, por encima de lo habitual para su nivel (${rango[0]}–${rango[1]}).`);
      }
    }
    // 2. Sube más de un 20 % de golpe (no al volver de una descarga o de una evaluación, ni en ellas)
    const a = antes?.[g]?.total || 0;
    if (antes && especiales?.[g] == null && a >= SUBE_DESDE && total - a >= SUBE_SERIES && !SIN_SUBIDA.includes(foco) && !SIN_SUBIDA.includes(focoAnterior)) {
      const p = Math.round(((total - a) / a) * 100);
      if (p > SUBE_PCT) di('sube', g, `${nombre(g)}: sube un ${p} % de golpe (de ${num(a)} a ${series(total)}).`);
    }
  }
  return out;
}
