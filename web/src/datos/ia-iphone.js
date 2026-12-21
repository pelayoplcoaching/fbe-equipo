// (IA del iPhone, 13/12/2026) Lo que la web pide a la inteligencia del propio iPhone (nativa/ios/App/App/IA.swift, por el
// plugin FbeApp). Todo se hace en el móvil. Fuera de la app (o en un iPhone sin lo necesario) cada función dice que no se
// puede y la pantalla sigue como siempre. Se importa perezoso, solo desde lo que lo usa.
import { pluginNativo } from '../ui/nativo.js';

const P = () => pluginNativo('FbeApp');
const NADA = { modelo: 'no', fotos: false, voz: 'no' };

// { modelo: 'si'|'no'|'apagado'|'preparando', fotos: bool, voz: 'si'|'permiso'|'denegado'|'no' }
let ultimo = null;
export async function estadoIA({ fresco = false } = {}) {
  const p = P();
  if (!p?.iaEstado) return NADA;
  if (ultimo && !fresco && Date.now() - ultimo.t < 60000) return ultimo.e;
  const e = await Promise.resolve(p.iaEstado({ idioma: 'es-ES' })).catch(() => null);
  const r = e ? { modelo: e.modelo || 'no', fotos: !!e.fotos, voz: e.voz || 'no' } : NADA;
  ultimo = { t: Date.now(), e: r };
  return r;
}
export const olvidarEstado = () => { ultimo = null; };

// La respuesta del modelo (texto) o null
export async function responder(instrucciones, texto, { tope = 300 } = {}) {
  const p = P();
  if (!p?.iaResponder) return null;
  const r = await Promise.resolve(p.iaResponder({ instrucciones, texto, tope })).catch(() => null);
  return typeof r?.texto === 'string' && r.texto.trim() ? r.texto : null;
}

// Con una foto (iOS 27): base64 de un JPEG, sin la cabecera «data:»
export async function responderConFoto(instrucciones, texto, base64, { tope = 300 } = {}) {
  const p = P();
  if (!p?.iaImagen) return null;
  const r = await Promise.resolve(p.iaImagen({ instrucciones, texto, base64, tope })).catch(() => null);
  return typeof r?.texto === 'string' && r.texto.trim() ? r.texto : null;
}

// ---------------------------------------------------------------- la voz

// Pide los permisos (micro y reconocimiento de voz) si hacen falta. Devuelve el estado de la voz
export async function pedirVoz() {
  const p = P();
  if (!p?.vozPermiso) return 'no';
  const r = await Promise.resolve(p.vozPermiso({ idioma: 'es-ES' })).catch(() => null);
  olvidarEstado();
  return r?.voz || 'no';
}

// Escucha hasta que se calla. alParcial(texto) con lo que va oyendo. → { texto, motivo }
// pausa: los segundos callado que dan lo dicho por terminado (la app de iPhone que lo trae; si no, 1,6)
export async function escuchar({ maxSeg = 20, alParcial = null, pausa = null } = {}) {
  const p = P();
  if (!p?.vozEscuchar) return escucharEnLaWeb({ alParcial });
  let oyente = null;
  try {
    if (alParcial && p.addListener) oyente = await Promise.resolve(p.addListener('vozParcial', (d) => { try { alParcial(String(d?.texto || '')); } catch { /* */ } })).catch(() => null);
    const r = await Promise.resolve(p.vozEscuchar({ idioma: 'es-ES', maxSeg, ...(pausa ? { pausa } : {}) })).catch(() => null);
    return { texto: typeof r?.texto === 'string' ? r.texto : null, motivo: r?.motivo || (r ? null : 'audio') };
  } finally {
    try { await oyente?.remove?.(); } catch { /* */ }
  }
}
export function pararEscucha() {
  try { P()?.vozParar?.(); } catch { /* */ }
  try { webActual?.stop(); } catch { /* */ }
}

// Fuera de la app, el reconocimiento de voz del navegador (Safari, Chrome), como «Dictar»
let webActual = null;
export const hayVozEnLaWeb = () => typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function escucharEnLaWeb({ alParcial }) {
  const R = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  if (!R) return Promise.resolve({ texto: null, motivo: 'no' });
  return new Promise((ok) => {
    let texto = '';
    let fin = false;
    const acabar = (motivo) => { if (fin) return; fin = true; webActual = null; ok({ texto: texto.trim() || null, motivo: texto.trim() ? null : motivo }); };
    try {
      const r = new R();
      r.lang = 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      r.onresult = (ev) => { texto = Array.from(ev.results).map((x) => x[0]?.transcript || '').join(' ').replace(/\s+/g, ' ').trim(); try { alParcial?.(texto); } catch { /* */ } };
      r.onerror = (ev) => acabar(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'denegado' : 'nada');
      r.onend = () => acabar('nada');
      webActual = r;
      r.start();
    } catch { acabar('no'); }
  });
}

// Pasa a texto una nota de voz (un Blob). → { texto, motivo } («formato» si el iPhone no sabe leer ese audio)
const EXT = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/x-caf': 'caf', 'video/mp4': 'mp4' };
export const extDeAudio = (mime) => EXT[String(mime || '').split(';')[0].trim().toLowerCase()] || null;
export async function transcribir(blob, mime = blob?.type) {
  const p = P();
  if (!p?.vozTranscribir) return { texto: null, motivo: 'no' };
  const ext = extDeAudio(mime);
  if (!ext) return { texto: null, motivo: 'formato' };
  if (!blob || blob.size > 11_000_000) return { texto: null, motivo: 'formato' };
  const base64 = await aBase64(blob);
  const r = await Promise.resolve(p.vozTranscribir({ base64, ext, idioma: 'es-ES' })).catch(() => null);
  // (1.0.12) y en qué segundo empieza cada trozo: [{ t, s, d }] (en las versiones de antes, ninguno)
  return { texto: typeof r?.texto === 'string' && r.texto.trim() ? r.texto.trim() : null, trozos: trozosBuenos(r?.trozos), motivo: r?.motivo || (r ? null : 'formato') };
}
const trozosBuenos = (l) => (Array.isArray(l) ? l.filter((x) => typeof x?.t === 'string' && x.t.trim() && Number.isFinite(x.s)).map((x) => ({ t: x.t.trim(), s: Math.max(0, x.s), d: Number(x.d) || 0 })) : []);

// (1.0.12) Los subtítulos de un vídeo, hechos en el propio iPhone (no sale de él): { trozos, motivo }
export const haySubtitulos = () => { try { return typeof P()?.vozSubtitular === 'function'; } catch { return false; } };
export async function subtitular(url) {
  if (!haySubtitulos()) return { trozos: [], motivo: 'no' };
  const r = await Promise.resolve(P().vozSubtitular({ url, idioma: 'es-ES' })).catch(() => null);
  return { trozos: trozosBuenos(r?.trozos), motivo: r?.motivo || (r ? null : 'formato') };
}

export function aBase64(blob) {
  return new Promise((ok, mal) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result || '').replace(/^data:[^,]*,/, ''));
    fr.onerror = () => mal(fr.error);
    fr.readAsDataURL(blob);
  });
}
