// (4/12/2026, capítulo de volumen, FBE Equipo, punto 16, decisión D) «Especializar un músculo»: una herramienta del coach.
// Elige uno o dos músculos, cuánto subir (del 20 al 40 %) y cuántas semanas (de 4 a 12); la app lo apunta, se lo enseña
// en el editor y en la ficha y le recuerda cuándo volver a lo de antes. La app no cambia ninguna serie: las pone el coach.
// Lógica pura, probada en test/especializar.test.mjs. Se guarda en lo que el árbol recuerda de cada atleta (migración 123),
// con la clave 'especial:<músculo>': no pide migración propia.
import { num, NOMBRE_GRUPO } from './calculos.js';
import { sumarDias, lunesDe, fmtCorta } from './fechas.js';

export const PCTS = [20, 30, 40];
export const SEMANAS = [4, 5, 6, 7, 8, 9, 10, 11, 12];
export const MAX_MUSCULOS = 2;
export const PREFIJO = 'especial';
export const claveEspecial = (grupo) => `${PREFIJO}:${grupo}`;

const n0 = (v) => { if (v == null || v === '') return null; const x = Number(v); return Number.isFinite(x) ? x : null; };
const musculo = (g) => String(NOMBRE_GRUPO[g] || g).toLocaleLowerCase('es');
const esISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

// Lo que se apunta: de `antes` series (las pautadas hoy para ese músculo) a `objetivo`, desde el lunes de esa semana y
// durante `semanas`; `hasta` es el lunes de la semana en que toca volver. null si algo no vale.
export function planEspecial({ grupo, antes, pct, semanas, desde } = {}) {
  const a = n0(antes), p = n0(pct), n = n0(semanas);
  if (!NOMBRE_GRUPO[grupo] || !(a > 0) || !PCTS.includes(p) || !SEMANAS.includes(n) || !esISO(desde)) return null;
  const lunes = lunesDe(desde);
  // (al menos una serie más: con pocas series, un 20 % redondeado se quedaría igual)
  const objetivo = Math.max(Math.round(a * (1 + p / 100)), Math.floor(a) + 1);
  return { grupo, antes: a, objetivo, pct: p, semanas: n, desde: lunes, hasta: sumarDias(lunes, 7 * n) };
}
// ¿Vale lo guardado? (lo lee quien lo enseña: lo que no vale, como si no estuviera)
export const valeEspecial = (e) => !!e && !!NOMBRE_GRUPO[e.grupo] && n0(e.antes) > 0 && n0(e.objetivo) > n0(e.antes) && n0(e.semanas) >= 1 && esISO(e.desde) && esISO(e.hasta) && e.hasta > e.desde;

// De lo guardado ({ 'especial:<músculo>': valor }) a la lista, en el orden de los músculos de la app
export function especiales(estados = {}) {
  const out = [];
  for (const g of Object.keys(NOMBRE_GRUPO)) {
    const e = estados?.[claveEspecial(g)];
    if (e && valeEspecial({ ...e, grupo: g })) out.push({ ...e, grupo: g });
  }
  return out;
}
// 'vigente' (aún no toca volver) | 'termina' (hoy empieza la semana de vuelta) | 'terminada' (ya pasó)
export function estadoEspecial(e, hoy) {
  if (!valeEspecial(e) || !esISO(hoy)) return null;
  return hoy < e.hasta ? 'vigente' : hoy === e.hasta ? 'termina' : 'terminada';
}
// Para los avisos de volumen de «Antes de publicar»: mientras dura, hasta dónde puede llegar ese músculo sin avisar
export function topesEspeciales(lista = [], hoy) {
  return Object.fromEntries((lista || []).filter((e) => estadoEspecial(e, hoy) === 'vigente').map((e) => [e.grupo, e.objetivo]));
}

// ---------- Las frases (lo lee el coach) ----------
export const BOTON_ESPECIALIZAR = 'Especializar un músculo';
// «Especializar glúteo: de 12 a 16 series durante 8 semanas. Vuelve a 12 la semana del 1 feb.»
export const textoEspecial = (e) => `Especializar ${musculo(e.grupo)}: de ${num(e.antes)} a ${num(e.objetivo)} series durante ${e.semanas} semanas. Vuelve a ${num(e.antes)} la semana del ${fmtCorta(e.hasta)}.`;
// «Hoy termina la especialización de glúteo de Ana: toca volver a 12 series.» (pasado el día: «terminó el 1 feb»)
export function textoTermina(e, atleta, hoy) {
  const de = atleta ? ` de ${atleta}` : '';
  const que = `la especialización de ${musculo(e.grupo)}${de}`;
  const vuelve = `toca volver a ${num(e.antes)} ${e.antes === 1 ? 'serie' : 'series'}.`;
  return estadoEspecial(e, hoy) === 'terminada' ? `${que[0].toUpperCase()}${que.slice(1)} terminó el ${fmtCorta(e.hasta)}: ${vuelve}` : `Hoy termina ${que}: ${vuelve}`;
}
// El recordatorio que queda en su tarjeta de la lista de atletas (se enseña ese día)
export const INICIO_RECORDATORIO = 'Termina la especialización de ';
export function recordatorioEspecial(lista = []) {
  const ls = (lista || []).filter(valeEspecial);
  if (!ls.length) return null;
  const fecha = ls.map((e) => e.hasta).sort()[0];
  const ms = ls.map((e) => musculo(e.grupo)), ns = ls.map((e) => num(e.antes));
  const texto = ls.length === 1 ? `${INICIO_RECORDATORIO}${ms[0]}: toca volver a ${ns[0]} series.` : `${INICIO_RECORDATORIO}${ms.join(' y ')}: toca volver a ${ns.join(' y ')} series.`;
  return { fecha, texto };
}
// ¿Se puede poner el recordatorio? Solo si no hay otro suyo (uno escrito por el coach no se pisa)
export const sePuedeRecordar = (actual) => !actual || String(actual.texto || '').startsWith(INICIO_RECORDATORIO);
