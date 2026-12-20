// (148, 20/12/2026) La comunidad, tanda B2 (sexta parte): compartir una guía o un protocolo, la guía y la receta de la semana y
// las fotos de la quedada. Lo puro (sin base ni pantalla): lo usan la app, la demo y las pruebas.
import { NOMBRES_PROTOCOLO_RETO, PROTOCOLOS_RETO } from './comunidad-145.js';

// ---------- Compartir una guía o un protocolo ----------
// Los protocolos que se comparten: los mismos seis que valen para un reto (luz, el móvil fuera, caminar y movilidad)
export const protocoloCompartible = (id) => PROTOCOLOS_RETO.includes(id);
export const nombreProtocoloCompartir = (id) => (protocoloCompartible(id) ? NOMBRES_PROTOCOLO_RETO[id] : null);
// La tarjeta de lo que lleva pegado una publicación: { tipo, etiqueta, titulo, sub, enlace } (o null)
export function tarjetaAdjunto(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.tipo === 'guia' && a.clave && a.titulo) return { tipo: 'guia', etiqueta: 'Guía de Aprende', titulo: a.titulo, sub: a.subtitulo || '', clave: a.clave, enlace: `#aprende/guia/${encodeURIComponent(a.clave)}` };
  if (a.tipo === 'protocolo' && protocoloCompartible(a.id)) return { tipo: 'protocolo', etiqueta: 'Protocolo FBE', titulo: a.titulo || NOMBRES_PROTOCOLO_RETO[a.id], sub: '', id: a.id, enlace: `#protocolo/${a.id}` };
  return null;
}
// Lo que se dice de una publicación sin texto (en avisos, citas y listas)
export const textoAdjunto = (a) => { const t = tarjetaAdjunto(a); return t ? `${t.etiqueta}: ${t.titulo}` : ''; };

// ---------- La guía y la receta de la semana ----------
export const MIN_POR_QUE = 3;
export const MAX_POR_QUE = 300;
export const porQueValido = (t, obligatorio = true) => {
  const s = String(t ?? '').trim();
  return s ? s.length >= MIN_POR_QUE && s.length <= MAX_POR_QUE : !obligatorio;
};
export const textoComentarios = (n = 0) => (!n ? 'Comentarla' : n === 1 ? 'Comentarla (1)' : `Comentarla (${n})`);
// Cuántos la han hecho, con quien mira
export function textoHechas(n = 0, yo = false) {
  const k = Number(n) || 0;
  if (!k) return 'Nadie la ha hecho aún esta semana: estrénala.';
  if (yo) return k === 1 ? 'La has hecho tú: la primera.' : `La has hecho tú y ${k - 1} ${k - 1 === 1 ? 'persona más' : 'personas más'}.`;
  return k === 1 ? 'La ha hecho 1 persona.' : `La han hecho ${k} personas.`;
}

// ---------- Las fotos de la quedada ----------
export const MAX_FOTOS_QUEDADA = 3;
export const DIAS_FOTOS_QUEDADA = 3;
// ¿Puede subir fotos de este evento ahora? (lo comprueba también la base): desde que empieza hasta tres días después, quien iba o
// estuvo, quien la organiza y el coach
export function fotosQuedadaAbiertas(e, { ahora = Date.now(), voy = false, estuve = false, organiza = false, coach = false } = {}) {
  if (!e || e.cancelado_en || e.estado === 'cancelado') return false;
  const t = Date.parse(e.empieza_en);
  if (!Number.isFinite(t) || ahora < t || ahora > t + DIAS_FOTOS_QUEDADA * 86400000) return false;
  return !!(coach || organiza || voy || estuve);
}
// Las fotos de un evento (o de una receta), de la lista de comunidad_fotos_148, de la más reciente a la más antigua
export const fotosDe = (lista = [], clase, ref) => lista.filter((x) => x.clase === clase && x.ref === ref);
export const textoFotos = (n = 0) => (n === 1 ? '1 foto' : `${n} fotos`);
