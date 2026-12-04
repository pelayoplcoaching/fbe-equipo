// (4/12/2026, capítulo de carga y repeticiones, punto 6; aprobado por Pelayo el 3/12 a las 21:52) El primer día con un
// ejercicio: sin kilos pautados y sin ningún registro suyo de ese ejercicio. La app lo dice al abrirlo y acompaña serie a
// serie (hasta un 10 % más, o menos si costó de más) hasta caer en su zona: ese es su peso de partida. Lógica pura
// (test/primer-dia.test.mjs). Lo usan la sesión (las dos apps) y el motor de FBE Esencial (P: 'peso_partida').
import { e1rm, kgPara, num } from './calculos.js';

export const TEXTO_PRIMER_DIA = 'Primer día con este ejercicio. Empieza con un peso con el que harías varias repeticiones más de las que tocan. Apunta cuántas te sobraban y te digo con cuánto seguir.';
export const PRIMER_DIA = { margen: 1, sube: 0.10, baja: 0.10, rpe: 8 };

const n = (x) => (x === null || x === undefined || x === '' || Number.isNaN(Number(x)) ? null : Number(x));
// El esfuerzo que toca: su RPE pautado o, si va en «te sobran», el RIR pasado a RPE; sin nada, 8 (le sobran dos)
export const rpeObjetivoDe = (p) => n(p?.rpe_objetivo) ?? (n(p?.rir_objetivo) != null ? 10 - n(p.rir_objetivo) : PRIMER_DIA.rpe);
// ¿Esta serie cae en su zona? Las repeticiones del plan (al menos el mínimo) y el esfuerzo a un punto de lo que toca
export function enZona({ reps, rpe }, { rpeObjetivo = PRIMER_DIA.rpe, repsMin = null } = {}) {
  const r = n(reps), e = n(rpe);
  if (!(r > 0) || e == null) return false;
  return (repsMin == null || r >= Number(repsMin)) && Math.abs(e - rpeObjetivo) <= PRIMER_DIA.margen;
}

// Tras una serie del primer día: { tipo: 'partida' | 'sube' | 'baja', kg, texto } | null (sin kilos o sin esfuerzo, nada)
//   serie: { kg, reps, rpe }; rpeObjetivo; repsMin; salto: el de los discos de ese ejercicio; partidaSigue: si la semana
//   siguiente empieza de verdad ahí (en FBE Esencial, con el motor encendido)
export function trasSeriePrimerDia({ kg, reps, rpe }, { rpeObjetivo = PRIMER_DIA.rpe, repsMin = null, salto = 2.5, partidaSigue = false } = {}) {
  const k = n(kg), r = n(reps), e = n(rpe);
  if (!(k > 0) || !(r > 0) || e == null) return null;
  if (enZona({ reps: r, rpe: e }, { rpeObjetivo, repsMin })) {
    return { tipo: 'partida', kg: k, texto: `Este es tu peso de partida: ${num(k, 2)} kg.${partidaSigue ? ' La semana que viene empiezas aquí.' : ''}` };
  }
  // (con pesos pequeños, de menos de 10 kg, el salto es de 1 kg: con mancuernas ligeras 2,5 kg es demasiado)
  if (k < 10) salto = Math.min(salto, 1);
  const rm = e1rm({ kg: k, reps: r, rpe: e });
  const meta = Math.max(1, n(repsMin) ?? r);
  const ideal = rm ? kgPara(rm, meta, 10 - rpeObjetivo, salto) : null;
  const redondea = (x) => Math.round(x / salto) * salto;
  if (e < rpeObjetivo - PRIMER_DIA.margen && (repsMin == null || r >= Number(repsMin))) {
    // le sobraba de más: hasta un 10 % más (y al menos un salto)
    const tope = Math.max(k + salto, redondea(k * (1 + PRIMER_DIA.sube)));
    const kg2 = Math.min(tope, Math.max(k + salto, ideal ?? k + salto));
    return { tipo: 'sube', kg: kg2, texto: `Te sobraban más de las que tocan: en la siguiente serie, prueba con ${num(kg2, 2)} kg.` };
  }
  // le costó de más (o no llegó a las repeticiones): hasta un 10 % menos (y al menos un salto)
  const suelo = Math.min(k - salto, redondea(k * (1 - PRIMER_DIA.baja)));
  const kg2 = Math.max(suelo, Math.min(k - salto, ideal ?? k - salto));
  if (!(kg2 > 0)) return null;
  return { tipo: 'baja', kg: kg2, texto: `Te ha costado más de lo que toca: en la siguiente serie, baja a ${num(kg2, 2)} kg.` };
}

// (FBE Esencial, el motor) su peso de partida tras el primer día: el de la última serie que cayó en su zona; si ninguna
// cayó, ninguno (la semana siguiente, lo de siempre). series: las suyas de ese día ({ numero, kg, reps, rpe })
export function pesoPartida(series = [], { rpeObjetivo = PRIMER_DIA.rpe, repsMin = null } = {}) {
  const ok = [...(series || [])].filter((x) => n(x.kg) > 0 && !x.sustituto_id).sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0))
    .filter((x) => enZona(x, { rpeObjetivo, repsMin }));
  return ok.length ? n(ok[ok.length - 1].kg) : null;
}
export const textoPartidaPorque = (kg) => `El primer día encontraste tu peso: ${num(kg, 2)} kg. Esta semana empiezas ahí.`;
