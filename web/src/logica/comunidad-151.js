// (151, 20/12/2026) «Entrenamos a la vez»: alguien dice a qué hora entrena hoy, otros se suman y, mientras dura, cada uno
// ve cuántas series lleva el otro (solo cuántas, nunca kilos) y se chocan la mano entre series. Lo puro: textos y horas.
import { partesMadrid, instanteMadrid } from './fechas.js';

export const MAX_JUNTOS = 8;          // con quien lo abre
export const HORAS_ANTES = 12;        // se abre para dentro de doce horas como mucho
export const MIN_ATRAS = 30;          // o para hace media hora (para quien ya ha empezado)

// «19:05», en hora de Madrid
export function horaCorta(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : partesMadrid(d).hora;
}

// «Ana», «Ana y Bea», «Ana, Bea y Carla»
export function listaNombres(nombres = []) {
  const n = nombres.filter(Boolean);
  if (n.length <= 1) return n[0] || '';
  return `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
}

// La hora que escribe («19:30») como instante de hoy en Madrid, si vale: de hace media hora a dentro de doce
export function instanteHoy(hhmm, ahora = new Date()) {
  const iso = instanteMadrid(partesMadrid(ahora).fecha, String(hhmm || ''));
  if (!iso) return null;
  const t = new Date(iso).getTime(), a = ahora.getTime();
  return t >= a - MIN_ATRAS * 60000 && t <= a + HORAS_ANTES * 3600000 ? iso : null;
}
// La hora que se propone al abrir: la siguiente media hora en punto
export function horaPropuesta(ahora = new Date()) {
  const t = new Date(Math.ceil((ahora.getTime() + 60000) / 1800000) * 1800000);
  return partesMadrid(t).hora;
}

export function textoSeries(n) {
  if (n == null) return '';
  const k = Number(n) || 0;
  return k === 0 ? 'aún sin series' : k === 1 ? '1 serie' : `${k} series`;
}

// El título de cada uno: «Entrenas a las 19:00» o «Ana L. entrena a las 19:00»
export function tituloJuntos(j) {
  if (!j) return '';
  const h = horaCorta(j.empieza_en);
  return j.mio ? `Entrenas a las ${h}` : `${j.nombre || 'Alguien'} entrena a las ${h}`;
}
// Quién se suma (sin quien lo abre): «Se suman Bea R. y tú», «De momento, nadie más»
export function textoMiembros(j) {
  const otros = (j?.miembros || []).filter((m) => m.perfil_id !== j.creado_por);
  if (!otros.length) return 'De momento, nadie más';
  const nombres = otros.filter((m) => !m.yo).map((m) => m.nombre);
  if (otros.some((m) => m.yo)) nombres.push('tú');
  return `${otros.length === 1 ? 'Se suma' : 'Se suman'} ${listaNombres(nombres)}`;
}
export const completo = (j) => (j?.miembros || []).length >= MAX_JUNTOS;

// El que está en marcha y en el que estoy (para la sesión), si hay
export function enMarchaMio(lista = []) {
  return (lista || []).find((j) => j.en_marcha && j.dentro) || null;
}
// Los demás de ese, con sus series: «Bea R. · 5 series»
export function companeros(j) {
  return (j?.miembros || []).filter((m) => !m.yo).map((m) => ({ ...m, texto: `${m.nombre} · ${textoSeries(m.series) || 'aún sin series'}` }));
}
// La línea de la sesión: «A la vez con Bea R. (5 series) y Carla G. (aún sin series)»
export function lineaSesion(j) {
  const c = (j?.miembros || []).filter((m) => !m.yo);
  if (!c.length) return 'A la vez: de momento, nadie más';
  return `A la vez con ${listaNombres(c.map((m) => `${m.nombre} (${textoSeries(m.series) || 'aún sin series'})`))}`;
}
export const textoChoque = (c) => `${c?.nombre || 'Alguien'} te choca la mano 👋`;
