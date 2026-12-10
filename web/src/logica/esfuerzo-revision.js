// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo, punto 19) El esfuerzo de la semana de un atleta, para su coach:
// cómo se reparten sus series (lejos del límite, cerca y al límite) y las señales de que puede estar quedándose corto.
// Solo se enseña: no cambia nada de su programación.
import { senalesCorto, textoSenal } from './calibracion.js';
import { sumarDias } from './fechas.js';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
// El esfuerzo apuntado en una serie, como RPE (quien apunta RIR: 10 − RIR); sin apuntar, null
const rpeDe = (s) => { const r = num(s?.rpe); if (r != null && r > 0) return r; const i = num(s?.rir); return i != null ? 10 - i : null; };
const hecha = (s) => num(s?.reps) != null && num(s.reps) > 0;

// Cerca del límite: con tres o menos de margen (7 o más), como en la revisión del atleta; al límite: no salía otra (10)
export const CERCA_DESDE = 7;
// series: las del historial ([{ fecha, reps, rpe | rir }]); lunes: el de la semana → { lejos, cerca, limite, total } | null
// (total: las que llevan el esfuerzo apuntado; sin ninguna, null)
export function repartoEsfuerzo(series = [], lunes) {
  const fin = sumarDias(lunes, 6);
  let lejos = 0, cerca = 0, limite = 0;
  for (const s of series || []) {
    if (!s?.fecha || s.fecha < lunes || s.fecha > fin || !hecha(s)) continue;
    // (capítulo de técnicas avanzadas) la serie con técnica, al límite (a propósito)
    const r = s.tecnica ? 10 : rpeDe(s);
    if (r == null) continue;
    if (r >= 10) limite += 1; else if (r >= CERCA_DESDE) cerca += 1; else lejos += 1;
  }
  const total = lejos + cerca + limite;
  return total ? { lejos, cerca, limite, total } : null;
}
// (va bajo el rótulo «Esfuerzo de la semana»)
export const TITULO_ESFUERZO_SEMANA = 'Esfuerzo de la semana';
export const textoRepartoEsfuerzo = (r) => (r ? `${r.lejos} ${r.lejos === 1 ? 'serie' : 'series'} lejos del límite, ${r.cerca} cerca y ${r.limite} al límite.` : '');

// Las semanas de su historial como las quiere senalesCorto: de la más reciente (la de ese lunes) hacia atrás
export function semanasDeHistorial(series = [], lunes, cuantas = 3) {
  const out = [];
  for (let k = 0; k < cuantas; k++) {
    const desde = sumarDias(lunes, -7 * k), hasta = sumarDias(desde, 6);
    const ejercicios = {};
    for (const s of series || []) {
      if (!s?.fecha || s.fecha < desde || s.fecha > hasta || !hecha(s) || !s.ejercicio_id) continue;
      (ejercicios[s.ejercicio_id] ||= { nombre: s.ejercicio || '', por_tiempo: !!s.por_tiempo, series: [] }).series.push({ kg: s.kg, reps: s.reps, rpe: rpeDe(s) });
    }
    out.push({ ejercicios });
  }
  return out;
}

export const MIN_PARA_LEJOS = 6;
export const textoLejos = (atleta, pct) => `${atleta}: ${Math.round(pct)} % de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo.`;
// Lo que ve el coach: { reparto, texto, senales: [frase] } | null si esa semana no hay nada que decir
export function esfuerzoSemana(series = [], lunes, { atleta = '' } = {}) {
  const reparto = repartoEsfuerzo(series, lunes);
  const nombre = String(atleta || '').trim().split(/\s+/)[0] || 'El atleta';
  const senales = senalesCorto(semanasDeHistorial(series, lunes)).map((s) => textoSenal(nombre, s));
  // (4/12/2026, capítulo de volumen, punto 10) volumen y esfuerzo, juntos: si más de la mitad de sus series (con seis o más
  // apuntadas) se quedan lejos, antes que añadir series toca subir el esfuerzo
  if (reparto && reparto.total >= MIN_PARA_LEJOS && reparto.lejos / reparto.total > 0.5) senales.unshift(textoLejos(nombre, (reparto.lejos / reparto.total) * 100));
  if (!reparto && !senales.length) return null;
  return { reparto, texto: textoRepartoEsfuerzo(reparto), senales };
}
