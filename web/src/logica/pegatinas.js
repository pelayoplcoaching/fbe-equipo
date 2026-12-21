// Las pegatinas del chat (W1-W3, migración 154; propuesta en el doc del proyecto «claude/propuesta-whatsapp-pegatinas.md»).
// Tres clases, y en la base solo viaja su clave (comentarios.pegatina):
//   · p001 a p200: las del lobo FBE (datos/pegatinas-catalogo.js). Cada una entra en el panel cuando llega su imagen
//     (datos/imagenes-pegatinas.json, la llena scripts/pegatinas.py con lo que genera Pelayo).
//   · c-…: las seis clásicas de la Comunidad (dibujadas en SVG, ui/pegatina-svg.jsx).
//   · t1 a t4: una pegatina de texto (lo escrito, con uno de cuatro estilos).
// El texto del mensaje lleva lo que pone la pegatina: una versión de la app que no las conoce la enseña como un mensaje de
// texto, el buscador la encuentra y la cita o el aviso dicen qué era.
import { CATALOGO } from '../datos/pegatinas-catalogo.js';
import { RE_PEGATINA, MAX_TEXTO_PEGATINA, MAX_LINEAS_PEGATINA, textoParaPegatina } from './pegatina-base.js';

export { RE_PEGATINA, MAX_TEXTO_PEGATINA, MAX_LINEAS_PEGATINA, textoParaPegatina };

export const GRUPOS_PEGATINA = CATALOGO.grupos.map(([k, t, ico]) => ({ k, t, ico }));
export const PEGATINAS_FBE = CATALOGO.pegatinas.map(([k, t, g, e]) => ({ k, t, g, e }));
const POR_CLAVE = new Map(PEGATINAS_FBE.map((p) => [p.k, p]));

// Las de la Comunidad (logica/celebracion.js, PEGATINAS), con el mismo texto
export const CLASICAS = [
  { k: 'c-pr', t: 'PR', e: '🏆🥇' },
  { k: 'c-a_tope', t: 'A tope', e: '🔥⚡' },
  { k: 'c-semana_completa', t: 'Semana completa', e: '✅🗓️' },
  { k: 'c-constancia', t: 'Constancia', e: '🔥📈' },
  { k: 'c-vamos', t: 'Vamos', e: '💪🙌' },
  { k: 'c-dia_pierna', t: 'Día de pierna', e: '🦵🏋️' },
];
const CLASICA = new Map(CLASICAS.map((c) => [c.k, c]));

// Las pegatinas de texto: cuatro estilos (mensajes-a.css, «chp-t1» a «chp-t4»)
export const ESTILOS_TEXTO = [
  { k: 't1', t: 'Morada' },
  { k: 't2', t: 'Tiza' },
  { k: 't3', t: 'Dorada' },
  { k: 't4', t: 'Contorno' },
];
// Igual que la restricción de la 154 (comentarios_pegatina_valida), y que exista
export function pegatinaValida(k) {
  if (typeof k !== 'string' || !RE_PEGATINA.test(k)) return false;
  if (k[0] === 'p') return POR_CLAVE.has(k);
  if (k[0] === 'c') return CLASICA.has(k);
  return true;
}
export const tipoPegatina = (k) => (!pegatinaValida(k) ? null : k[0] === 'p' ? 'fbe' : k[0] === 'c' ? 'clasica' : 'texto');
// Lo que pone una pegatina (la de texto, lo escrito)
export function rotuloPegatina(k, texto = '') {
  if (!pegatinaValida(k)) return null;
  if (k[0] === 'p') return POR_CLAVE.get(k).t;
  if (k[0] === 'c') return CLASICA.get(k).t;
  return String(texto || '').trim();
}
export const datosPegatina = (k) => (k?.[0] === 'p' ? POR_CLAVE.get(k) || null : CLASICA.get(k) || null);

// ¿Es una pegatina este mensaje? (de la 154, válida y sin eliminar)
export const esPegatina = (c) => !!c && !c.eliminado_en && pegatinaValida(c.pegatina);

// Las que ya tienen imagen (las que salen en el panel), en el orden del catálogo
export const conImagen = (lista = {}) => PEGATINAS_FBE.filter((p) => Object.prototype.hasOwnProperty.call(lista, p.k));

// ---------- Buscar ----------
export const normalPeg = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u00a1!\u00bf?.,\u2026:;"'\u00ab\u00bb()]/g, ' ').replace(/\s+/g, ' ').trim();
const sinVariantes = (e) => String(e ?? '').replace(/[\uFE0E\uFE0F]/g, '');
const NOMBRE_GRUPO = new Map(GRUPOS_PEGATINA.map((g) => [g.k, normalPeg(g.t)]));
// Por palabras (todas tienen que estar, en lo que pone o en el nombre de su grupo) o por un emoji
export function buscarPegatinas(q, lista = PEGATINAS_FBE) {
  const crudo = String(q ?? '').trim();
  if (!crudo) return lista;
  const emoji = sinVariantes(crudo);
  if (!/[\p{L}\p{N}]/u.test(emoji)) return lista.filter((p) => sinVariantes(p.e).includes(emoji));
  const palabras = normalPeg(crudo).split(' ').filter(Boolean);
  return lista.filter((p) => {
    const donde = `${normalPeg(p.t)} ${NOMBRE_GRUPO.get(p.g) || ''}`;
    return palabras.every((w) => donde.includes(w));
  });
}
// (W3) Si lo escrito es un emoji solo, hasta tres pegatinas que lo llevan (primero las del lobo con imagen; si no, las clásicas)
export function sugerenciasPorEmoji(texto, lista = [], max = 3) {
  const e = sinVariantes(String(texto ?? '').trim());
  if (!e || /[\p{L}\p{N}\s]/u.test(e) || [...e].length > 8) return [];
  const casa = (p) => sinVariantes(p.e).includes(e);
  return [...lista.filter(casa), ...CLASICAS.filter(casa)].slice(0, max);
}

// ---------- Recientes y favoritas (en este móvil, por cuenta) ----------
export const MAX_RECIENTES_PEG = 24;
export const MAX_FAVORITAS_PEG = 60;
const claveRec = (uid) => `fbe-peg-rec:${uid || 'nadie'}`;
const claveFav = (uid) => `fbe-peg-fav:${uid || 'nadie'}`;
function leerLista(almacen, clave) {
  try { const x = JSON.parse(almacen?.getItem(clave) || '[]'); return Array.isArray(x) ? x.filter((k) => pegatinaValida(k) && k[0] !== 't') : []; } catch { return []; }
}
function guardarLista(almacen, clave, lista) { try { almacen?.setItem(clave, JSON.stringify(lista)); } catch { /* sin almacenamiento: vale mientras siga abierta */ } return lista; }
export const leerRecientesPeg = (almacen, uid) => leerLista(almacen, claveRec(uid));
export const leerFavoritasPeg = (almacen, uid) => leerLista(almacen, claveFav(uid));
// Una que acabas de mandar, la primera de las recientes (las de texto no: cada una es distinta)
export function apuntarRecientePeg(almacen, uid, k) {
  if (!pegatinaValida(k) || k[0] === 't') return leerRecientesPeg(almacen, uid);
  return guardarLista(almacen, claveRec(uid), [k, ...leerRecientesPeg(almacen, uid).filter((x) => x !== k)].slice(0, MAX_RECIENTES_PEG));
}
export function alternarFavoritaPeg(almacen, uid, k) {
  if (!pegatinaValida(k) || k[0] === 't') return leerFavoritasPeg(almacen, uid);
  const ya = leerFavoritasPeg(almacen, uid);
  return guardarLista(almacen, claveFav(uid), ya.includes(k) ? ya.filter((x) => x !== k) : [k, ...ya].slice(0, MAX_FAVORITAS_PEG));
}
