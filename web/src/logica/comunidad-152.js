// (152, 20/12/2026) Una semana de invitado y los ayudantes del equipo. Lo puro: textos, enlaces y fechas.
import { partesMadrid, fmtConDia, hace, hoyISO } from './fechas.js';
import { listaNombres } from './comunidad-151.js';

export const WEB_ATLETAS = 'https://atletas.fuerzabasadaenevidencia.com/';
export const PEDIR_PLAZA = 'https://fuerzabasadaenevidencia.com/pedir-plaza.html';
export const MAX_AYUDANTES = 2;
export const DIAS_INVITADO = 7;

export const paraValido = (t) => { const s = String(t ?? '').trim(); return s.length >= 2 && s.length <= 40; };
export const enlaceInvitado = (token) => (token && /^[0-9a-f]{64}$/.test(token) ? `${WEB_ATLETAS}?invitado=${token}` : '');
// El enlace de la dirección (?invitado=…), si lo hay y tiene buena pinta
export function tokenDeDireccion(busqueda = '') {
  try { const t = new URLSearchParams(busqueda).get('invitado'); return t && /^[0-9a-f]{64}$/.test(t) ? t : null; } catch { return null; }
}

// «dom 27 dic», en hora de Madrid
export function diaCorto(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : fmtConDia(partesMadrid(d).fecha);
}
// «hoy», «ayer», «hace 3 días»… (en hora de Madrid)
export function cuando(iso, ahora = new Date()) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : hace(partesMadrid(d).fecha, partesMadrid(ahora).fecha || hoyISO());
}

export function textoVistas(n) {
  const k = Number(n) || 0;
  return k === 0 ? 'Aún no lo ha abierto' : k === 1 ? 'Lo ha abierto 1 vez' : `Lo ha abierto ${k} veces`;
}

// Lo que ve quien invita: { titulo, texto, tipo: 'pendiente' | 'vigente' | 'rechazada' | 'terminada', enlace }
export function estadoInvitacion(i) {
  if (!i) return null;
  if (i.estado === 'pendiente') return { tipo: 'pendiente', titulo: 'Esperando a tu coach', texto: `Has pedido invitar a ${i.para}. Cuando tu coach lo apruebe, te llega un aviso con el enlace.`, enlace: '' };
  if (i.estado === 'retirada') return { tipo: 'terminada', titulo: `Invitación de ${i.para} quitada`, texto: 'El enlace ya no vale.', enlace: '' };
  if (i.estado === 'rechazada') return { tipo: 'rechazada', titulo: 'Esta vez no ha salido adelante', texto: `Tu coach no ha aprobado la invitación de ${i.para}.`, enlace: '' };
  if (i.vigente) return { tipo: 'vigente', titulo: `Invitación para ${i.para}`, texto: `Vale hasta el ${diaCorto(i.caduca_en)}. ${textoVistas(i.vistas)}.`, enlace: enlaceInvitado(i.token) };
  return { tipo: 'terminada', titulo: `La semana de ${i.para} ha terminado`, texto: textoVistas(i.vistas) + '.', enlace: '' };
}
// La que manda ahora (la pendiente o la que está en vigor; si no, la última)
export const invitacionActual = (lista = []) => (lista || []).find((i) => i.estado === 'pendiente' || i.vigente) || (lista || [])[0] || null;
export const puedePedir = (lista = []) => !(lista || []).some((i) => i.estado === 'pendiente' || i.vigente) && (lista || []).filter((i) => Date.parse(i.pedida_en) > Date.now() - 30 * 864e5).length < 3;

// Lo que ve el coach de cada una
export function textoCoachInvitacion(i) {
  if (!i) return '';
  if (i.estado === 'pendiente') return `${i.de} quiere invitar a ${i.para}`;
  return `${i.para}, invitado por ${i.de}: hasta el ${diaCorto(i.caduca_en)} · ${textoVistas(i.vistas).toLowerCase()}`;
}

// En la página del invitado
export const autorInvitado = (p, coach) => (p?.del_coach ? `${coach || 'El coach'} (coach)` : 'Alguien del equipo');
export const textoMiembrosInvitado = (n) => { const k = Number(n) || 0; return k === 1 ? '1 persona entrena en el equipo' : `${k} personas entrenan en el equipo`; };

// Los ayudantes
export function textoAyudantes(lista = []) {
  const n = (lista || []).map((a) => (a.yo ? 'tú' : a.nombre));
  return n.length ? `Ayudantes del equipo: ${listaNombres(n)}` : '';
}
const QUE = {
  ocultar: 'ocultó una publicación', mostrar: 'volvió a mostrar una publicación',
  ocultar_comentario: 'ocultó un comentario', mostrar_comentario: 'volvió a mostrar un comentario',
  fijar_comentario: 'fijó un comentario en una publicación', quitar_fijado: 'quitó el comentario fijado de una publicación',
};
export const textoAccion = (a) => (a && QUE[a.accion] ? `${a.quien} ${QUE[a.accion]}${a.autor ? ` de ${a.autor}` : ''}` : '');
