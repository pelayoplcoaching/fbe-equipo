// El chat más como WhatsApp, tanda 2 (migración 155; doc del proyecto «claude/propuesta-whatsapp-pegatinas.md», W8-W10):
//   · los eventos del chat: cuándo es, si ya pasó, su .ics para el calendario y lo que se comprueba antes de mandarlo
//   · el aviso de ausencia del coach: si está puesto y su frase
//   · las etiquetas de las conversaciones del coach
import { partesMadrid, instanteMadrid } from './fechas.js';

// ---------- Eventos ----------
export const MAX_TITULO_EVENTO = 80;
export const DURACIONES_EVENTO = [15, 20, 30, 45, 60, 90];
const FMT_DIA = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' });
const limpiarPunto = (t) => t.replace(/\./g, '').replace(',', '');
// «mar 23 dic, 19:00» (en Madrid)
export function cuandoEvento(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  return `${limpiarPunto(FMT_DIA.format(new Date(t)))}, ${partesMadrid(new Date(t).toISOString()).hora}`;
}
// 'futuro' | 'ahora' (de 10 minutos antes al final) | 'pasado'
export function estadoEvento(e, ahora = Date.now()) {
  const ini = Date.parse(e?.empieza_en), fin = ini + (Number(e?.minutos) || 30) * 60000;
  if (!Number.isFinite(ini)) return 'pasado';
  if (ahora > fin) return 'pasado';
  if (ahora >= ini - 10 * 60000) return 'ahora';
  return 'futuro';
}
export const textoRespuesta = (r) => (r === 'voy' ? 'Va' : r === 'no' ? 'No puede' : 'Sin contestar');
// Lo que pide la base (155) antes de mandarlo: { titulo, empiezaISO, minutos, enlace } o { error }
export function limpiarEvento({ titulo = '', dia = '', hora = '', minutos = 30, enlace = '' } = {}, ahora = Date.now()) {
  const t = String(titulo).replace(/\s+/g, ' ').trim();
  if (!t) return { error: 'Escribe qué es' };
  if (t.length > MAX_TITULO_EVENTO) return { error: `Como mucho ${MAX_TITULO_EVENTO} letras` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !/^\d{2}:\d{2}$/.test(hora)) return { error: 'Elige el día y la hora' };
  const ini = Date.parse(instanteMadrid(dia, hora));
  if (!Number.isFinite(ini) || ini < ahora - 3600e3) return { error: 'Ese día y esa hora ya han pasado' };
  if (ini > ahora + 365 * 864e5) return { error: 'Como mucho, de aquí a un año' };
  const m = Math.round(Number(minutos));
  if (!Number.isInteger(m) || m < 5 || m > 240) return { error: 'Entre 5 minutos y 4 horas' };
  const e = String(enlace || '').trim();
  if (e && (e.length > 300 || !/^https:\/\/\S+$/.test(e))) return { error: 'El enlace tiene que empezar por https://' };
  return { titulo: t, empiezaISO: new Date(ini).toISOString(), minutos: m, enlace: e || null };
}
// El .ics del evento (en UTC, con un aviso una hora antes), para «Añadir al calendario»
const escaparIcs = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
export function icsEventoChat(e, { quien = '' } = {}) {
  const ini = Date.parse(e.empieza_en), fin = ini + (Number(e.minutos) || 30) * 60000;
  const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FBE Coaching//FBE Equipo//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:fbe-chat-evento-${e.id}@fbe-atletas`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(ini)}`, `DTEND:${utc(fin)}`,
    `SUMMARY:${escaparIcs(e.titulo)}`, `DESCRIPTION:${escaparIcs([quien ? `Con ${quien}` : '', e.enlace || ''].filter(Boolean).join('\n') || 'FBE Equipo')}`,
    ...(e.enlace ? [`URL:${escaparIcs(e.enlace)}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escaparIcs(`En una hora: ${e.titulo}`)}`, 'TRIGGER:-PT60M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'];
  return lineas.join('\r\n') + '\r\n';
}

// ---------- Aviso de ausencia ----------
export const MAX_TEXTO_AUSENCIA = 200;
const FMT_LARGO = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
// «el miércoles 7 de enero»
export function diaLargo(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) return '';
  return `el ${FMT_LARGO.format(new Date(`${fecha}T12:00:00Z`)).replace(',', '')}`;
}
// ¿Sigue en vigor? (hasta ese día incluido, en Madrid)
export const ausenciaVigente = (a, hoy) => !!a?.hasta && a.hasta >= hoy;
// La franja que ve el atleta: «Pelayo está fuera hasta el miércoles 7 de enero. Te contesta a la vuelta.»
export function textoAusencia(a, nombreCoach = 'Tu coach') {
  if (!a?.hasta) return '';
  return `${nombreCoach || 'Tu coach'} está fuera hasta ${diaLargo(a.hasta)}. Te contesta a la vuelta.`;
}

// ---------- Etiquetas de las conversaciones (solo el coach) ----------
export const ETIQUETAS_CHAT = [
  { k: 'revisar', t: 'Revisar' },
  { k: 'nuevo', t: 'Nuevo' },
  { k: 'seguimiento', t: 'Seguimiento' },
  { k: 'pago', t: 'Pago pendiente' },
  { k: 'pausa', t: 'En pausa' },
];
export const etiquetaValida = (k) => ETIQUETAS_CHAT.some((e) => e.k === k);
export const nombreEtiqueta = (k) => ETIQUETAS_CHAT.find((e) => e.k === k)?.t || '';
// Las de una conversación, en el orden de la lista y sin repetir
export const etiquetasDe = (estado) => ETIQUETAS_CHAT.map((e) => e.k).filter((k) => (estado?.etiquetas || []).includes(k));
export function alternarEtiqueta(lista = [], k) {
  if (!etiquetaValida(k)) return etiquetasDe({ etiquetas: lista });
  const s = new Set(lista.filter(etiquetaValida));
  if (s.has(k)) s.delete(k); else s.add(k);
  return etiquetasDe({ etiquetas: [...s] });
}
