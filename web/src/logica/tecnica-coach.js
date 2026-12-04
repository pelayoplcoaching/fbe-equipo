// (4/12/2026, capítulo de técnicas avanzadas, punto 15; frase de la señal aprobada el 3/12/2026) Para la revisión del coach
// (FBE Equipo): lo que el atleta hizo de más con sus técnicas esa semana («Curl femoral: +5 parciales.») y una señal si,
// tras una técnica, la sesión siguiente de ese músculo cae en repeticiones. Lógica pura.
import { masDe } from './tecnicas.js';
import { pierdeReps } from './descanso-corto.js';
import { sumarDias } from './fechas.js';
import { NOMBRE_GRUPO } from './calculos.js';
import { tecnicaArbol } from './tecnica-arbol.js';

const dia = (s) => String(s?.registrada_en || '').slice(0, 10);
const hecha = (s) => Number(s?.reps) > 0 && !s?.sustituto_id;
const principal = (ej) => (Array.isArray(ej?.grupos_musculares) ? ej.grupos_musculares[0] : null) || null;
const nombreDe = (ej) => String(ej?.nombre || 'Un ejercicio');
const DIAS_TRAS = 10;   // la sesión siguiente de ese músculo, como mucho diez días después de la técnica

// series: [{ sesion_ejercicio_id, registrada_en, reps, kg, numero, tecnica, reps_extra }]; pautas: { id: { sesion_id,
// ejercicio_id } }; ejercicios: { id: { nombre, grupos_musculares } }; lunes: el de la semana → [«Curl femoral: +5 parciales.»]
export function deMasDeLaSemana({ series = [], pautas = {}, ejercicios = {}, lunes } = {}) {
  const fin = sumarDias(lunes, 6);
  const por = new Map();
  for (const s of [...(series || [])].sort((a, b) => String(a.registrada_en).localeCompare(String(b.registrada_en)))) {
    if (!s?.tecnica || dia(s) < lunes || dia(s) > fin) continue;
    const t = masDe(s);
    if (!t) continue;
    const ej = ejercicios[pautas[s.sesion_ejercicio_id]?.ejercicio_id];
    const k = nombreDe(ej);
    if (!por.has(k)) por.set(k, []);
    por.get(k).push(t);
  }
  return [...por.entries()].map(([k, ts]) => `${k}: ${ts.join('; ')}.`);
}

// Las sesiones de cada músculo: { grupo: [{ sesion, fecha, porEj: { ejercicio_id: [series] } }] } (por fecha)
function sesionesPorMusculo(series, pautas, ejercicios) {
  const ses = new Map();
  for (const s of series || []) {
    const p = pautas[s.sesion_ejercicio_id];
    if (!p || !hecha(s)) continue;
    const g = principal(ejercicios[p.ejercicio_id]);
    if (!g) continue;
    const k = `${g}|${p.sesion_id}`;
    if (!ses.has(k)) ses.set(k, { grupo: g, sesion: p.sesion_id, fecha: dia(s), porEj: {}, tecnica: false });
    const x = ses.get(k);
    if (dia(s) < x.fecha) x.fecha = dia(s);
    (x.porEj[p.ejercicio_id] ||= []).push(s);
    if (s.tecnica) x.tecnica = true;
  }
  const out = {};
  for (const x of ses.values()) (out[x.grupo] ||= []).push(x);
  for (const g of Object.keys(out)) out[g].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return out;
}

// La señal: una sesión de la semana con técnica en un músculo y la siguiente de ese músculo (en los diez días siguientes)
// con menos repeticiones, con el mismo peso, en algún ejercicio que ya había hecho antes → [{ grupo, ejercicio }]
export function caidaTrasTecnica({ series = [], pautas = {}, ejercicios = {}, lunes } = {}) {
  const fin = sumarDias(lunes, 6);
  const out = [];
  const por = sesionesPorMusculo(series, pautas, ejercicios);
  for (const [g, xs] of Object.entries(por)) {
    for (let i = 0; i < xs.length - 1; i++) {
      const t = xs[i];
      if (!t.tecnica || t.fecha < sumarDias(lunes, -DIAS_TRAS) || t.fecha > fin) continue;
      const sig = xs[i + 1];
      if (sig.fecha > sumarDias(t.fecha, DIAS_TRAS) || sig.fecha < lunes || sig.fecha > fin) continue;
      // cada ejercicio de la siguiente, contra la última vez que lo hizo antes (la serie con técnica cuenta con sus
      // repeticiones, sin las de más, que van aparte)
      const cae = Object.entries(sig.porEj).find(([ejId, ahora]) => {
        const antes = [...xs.slice(0, i + 1)].reverse().find((y) => y.porEj[ejId])?.porEj[ejId];
        return antes && pierdeReps(ahora, antes);
      });
      if (cae && !out.some((x) => x.grupo === g)) out.push({ grupo: g, ejercicio: nombreDe(ejercicios[cae[0]]) });
    }
  }
  return out;
}
export const textoCaida = (atleta, x) => `${atleta} usa técnicas en ${String(NOMBRE_GRUPO[x.grupo] || x.grupo || 'ese músculo').toLocaleLowerCase('es')} y en la sesión siguiente hace menos repeticiones: puede ser demasiado.`;

// ---------- (4/12/2026, capítulo de técnicas avanzadas, punto 14; frase aprobada el 3/12/2026) La señal que la sugiere ----------
// FBE Equipo, en Revisar: un ejercicio pequeño o de máquina con tres semanas igual (la marca de la semana, el peso más alto y
// las repeticiones con él, sin superar la de hace dos semanas), sin técnica pautada, en alguien que entrena desde hace más de
// un año. Sugerencia para el coach: la app no la pone. series: las de las tres últimas semanas; pautas: { id: { ejercicio_id,
// notas_coach } }; ejercicios: { id: ejercicio } → [{ ejercicio }] (como mucho dos)
const TEC = /T\u00e9cnica \(\u00faltima serie\)/;
const marcaSemana = (ss) => {
  const xs = (ss || []).filter(hecha);
  if (!xs.length) return null;
  const kg = Math.max(...xs.map((s) => Number(s.kg) || 0));
  return { kg, reps: xs.filter((s) => (Number(s.kg) || 0) === kg).reduce((t, s) => t + Number(s.reps), 0) };
};
export function paraTecnica({ series = [], pautas = {}, ejercicios = {}, lunes, experiencia = null } = {}) {
  if (!experiencia || ['ninguna', 'menos_1'].includes(experiencia)) return [];
  const lunesDe3 = [sumarDias(lunes, -14), sumarDias(lunes, -7), lunes];
  const por = new Map();   // ejercicio → [series de cada semana]
  const conTecnica = new Set();
  for (const s of series || []) {
    const p = pautas[s.sesion_ejercicio_id];
    if (!p) continue;
    const k = lunesDe3.findIndex((l) => dia(s) >= l && dia(s) <= sumarDias(l, 6));
    if (k < 0) continue;
    if (!por.has(p.ejercicio_id)) por.set(p.ejercicio_id, [[], [], []]);
    por.get(p.ejercicio_id)[k].push(s);
    if (k === 2 && TEC.test(String(p.notas_coach || ''))) conTecnica.add(p.ejercicio_id);
  }
  const out = [];
  for (const [id, sem] of por) {
    const ej = ejercicios[id];
    if (conTecnica.has(id) || !tecnicaArbol(ej)) continue;
    const m = sem.map(marcaSemana);
    if (m.some((x) => !x || !(x.kg > 0))) continue;
    const supera = (a, b) => a.kg > b.kg + 1e-9 || (Math.abs(a.kg - b.kg) < 1e-9 && a.reps > b.reps);
    if (!supera(m[1], m[0]) && !supera(m[2], m[0])) out.push({ ejercicio: nombreDe(ej) });
  }
  return out.slice(0, 2);
}
export const textoParaTecnica = (atleta, x) => `${atleta} lleva tres semanas igual en ${String(x.ejercicio).toLocaleLowerCase('es')}. Es una máquina y entrena desde hace más de un año: puede ser el momento de una técnica en la última serie.`;
