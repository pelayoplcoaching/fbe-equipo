// La comunidad, segunda tanda (migración 114): lo que no necesita red. Qué se puede ocultar del muro y de arriba de Equipo, cómo
// se aplica, las reacciones de los comentarios, la propuesta de un reto, el enlace a una publicación, «Nuevo para ti» y el
// calendario del equipo. Va con la pantalla Equipo (no al abrir la app).
import { REACCIONES } from './comunidad.js';

// ---------------------------------------------------------------- Lo que cada uno oculta (comunidad_mis_filtros)
// Los temas que se pueden ocultar (los avisos del coach, nunca); hasta 30 palabras de 2 a 40 letras
export const TEMAS_OCULTABLES = ['charla', 'tecnica', 'logros', 'pregunta'];
export const MAX_PALABRAS = 30;
export const MAX_LETRAS_PALABRA = 40;
// Las tarjetas de arriba de Equipo que cada uno puede quitar (la clave y cómo se llama)
export const TARJETAS_EQUIPO = [
  ['momentos', 'Momentos de 24 horas'], ['cumples', 'Cumpleaños'], ['animos', 'Bienvenidas y ánimos'], ['entrenando', 'Entrenando ahora'],
  ['hoy_entrenan', 'Hoy entrenan'], ['padrinos', 'Acompañar a quien entra'], ['empujon', 'Un empujón'], ['lista', 'La lista del equipo'],
  ['musica', 'La música del equipo'], ['proximos', 'Próximos'], ['companeros', 'Compañeros de racha'], ['duelos', 'Duelos'], ['album', 'Álbum'],
];
export const tarjetaVisible = (miembro, clave) => !(miembro?.tarjetas_ocultas || []).includes(clave);

// Sin tildes ni mayúsculas, para comparar palabras
const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Una palabra (o frase) silenciada, tal como se guarda: en minúsculas, sin espacios de más (o null si no vale)
export function limpiarPalabra(p) {
  const v = String(p || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return v.length >= 2 && v.length <= MAX_LETRAS_PALABRA ? v : null;
}
// ¿Lleva el texto alguna de las palabras? (como palabra entera, sin distinguir tildes ni mayúsculas)
export function llevaPalabra(texto, palabras = []) {
  const t = ` ${normal(texto).replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return palabras.some((p) => { const w = normal(p).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); return !!w && t.includes(` ${w} `); });
}
// El muro, con lo que cada uno oculta: los temas, las palabras y a quien ha silenciado. Nunca se ocultan los avisos del coach,
// lo fijado, lo destacado ni lo propio. Devuelve { posts, ocultas }
export function filtrarMuro(posts = [], { miembro = null, silenciados = [] } = {}) {
  const temas = miembro?.temas_ocultos || [];
  const palabras = miembro?.palabras_silenciadas || [];
  const fuera = new Set((silenciados || []).map((x) => x.a_quien || x));
  if (!temas.length && !palabras.length && !fuera.size) return { posts, ocultas: 0 };
  const vale = (p) => p.esEvento || p.mio || p.autor?.coach || p.fijada || p.destacada
    || !((p.tema && temas.includes(p.tema)) || fuera.has(p.autor_id) || (palabras.length && llevaPalabra([p.texto, p.resumen?.nombre].filter(Boolean).join(' '), palabras)));
  const quedan = posts.filter(vale);
  return { posts: quedan, ocultas: posts.length - quedan.length };
}

// ---------------------------------------------------------------- Comentarios
// Las reacciones de un comentario: la de siempre y tres más (como comunidad_comentario_reacciones)
export const REACCIONES_COMENTARIO = [...REACCIONES, ['corazon', '❤️', 'Me encanta']];
// Un comentario que es solo una foto (sin texto, la base le pone «Foto»): el texto no se enseña
export const TEXTO_FOTO = 'Foto';
export const soloFoto = (c) => !!c?.foto_ruta && String(c.texto || '').trim() === TEXTO_FOTO;
// Los hilos con el fijado arriba (si es una respuesta, su hilo entero), como mejorPrimero
export function fijadoPrimero(hilos = [], fijadoId = null) {
  if (!fijadoId) return hilos;
  const i = hilos.findIndex((c) => c.id === fijadoId || (c.respuestas || []).some((r) => r.id === fijadoId));
  return i <= 0 ? hilos : [hilos[i], ...hilos.slice(0, i), ...hilos.slice(i + 1)];
}

// ---------------------------------------------------------------- Proponer un reto (comunidad_reto_proponer)
export const MAX_TITULO_RETO = 80;
export const MAX_DESCRIPCION_RETO = 500;
export function retoPropuestoValido({ titulo, descripcion = '', objetivo, dias } = {}) {
  const t = String(titulo || '').trim();
  if (!t) return 'Ponle un título al reto.';
  if (t.length > MAX_TITULO_RETO) return `El título, hasta ${MAX_TITULO_RETO} letras.`;
  if (String(descripcion || '').trim().length > MAX_DESCRIPCION_RETO) return `La explicación, hasta ${MAX_DESCRIPCION_RETO} letras.`;
  const o = Number(objetivo), d = Number(dias);
  if (!Number.isInteger(o) || o < 1 || o > 100) return 'El objetivo, de 1 a 100 sesiones.';
  if (!Number.isInteger(d) || d < 3 || d > 90) return 'De 3 a 90 días.';
  return null;
}

// ---------------------------------------------------------------- El enlace a una publicación (#equipo/<publicación>)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// La publicación a la que lleva una dirección («#equipo/<id>»), o null
export function postDeRuta(hash = typeof location !== 'undefined' ? location.hash : '') {
  const m = /^#equipo\/([0-9a-f-]{36})$/.exec(String(hash || ''));
  return m && UUID.test(m[1]) ? m[1] : null;
}

// ---------------------------------------------------------------- «Nuevo para ti»: lo de los demás desde tu última visita
export const nuevoParaTi = (posts = [], visto = null) => (visto ? posts.filter((p) => !p.esEvento && !p.mio && p.creado_en > visto) : []);

// ---------------------------------------------------------------- El calendario del equipo
// Las semanas de un mes (de lunes a domingo), cada día con sus eventos: [[{ dia: 'AAAA-MM-DD' | null, eventos }]]
export function mesCalendario(anio, mes, eventos = [], fechaDe = (e) => String(e.empieza_en || '').slice(0, 10)) {
  const primero = new Date(Date.UTC(anio, mes, 1));
  const dias = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const hueco = (primero.getUTCDay() + 6) % 7;
  const porDia = {};
  for (const e of eventos) (porDia[fechaDe(e)] ||= []).push(e);
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => `${anio}-${String(mes + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`)];
  while (celdas.length % 7) celdas.push(null);
  const semanas = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7).map((dia) => ({ dia, eventos: dia ? porDia[dia] || [] : [] })));
  return semanas;
}

// ---------------------------------------------------------------- (17) El resumen diario: un modo más de «Avisos del equipo»
export const MODO_RESUMEN = ['resumen', 'Un resumen al día', 'Lo de cada día te llega junto en un solo aviso, por la tarde. Los avisos de tu coach y la plaza que te toca en una quedada, en el momento.'];
// Los modos, con el resumen detrás de «Todo» (si la base ya lo tiene)
export const modosConResumen = (modos, con114) => (con114 ? [modos[0], MODO_RESUMEN, ...modos.slice(1)] : modos);

// ---------------------------------------------------------------- (2) El enlace a una publicación, fuera de la web
// En la app del iPhone la dirección no es una web (capacitor://): el enlace que se copia es el de la web de los atletas
export const WEB_ATLETAS = 'https://atletas.fuerzabasadaenevidencia.com/';
export function enlaceCompartible(id, loc = typeof location !== 'undefined' ? location : null) {
  const web = loc && /^https?:$/.test(loc.protocol || '') ? `${loc.origin}${loc.pathname}` : WEB_ATLETAS;
  return `${web}#equipo/${id}`;
}

// ---------------------------------------------------------------- Belleza: el muro por días, la frase sola y los emojis
// En qué tramo cae una publicación: hoy, ayer, esta semana (desde el lunes) o antes (con la hora de este móvil)
const medianoche = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export function grupoDia(iso, ahora = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const hoy = medianoche(ahora);
  const dia = medianoche(t);
  if (dia >= hoy) return 'hoy';
  if (Math.round((hoy - dia) / 864e5) === 1) return 'ayer';
  const lunes = hoy - ((new Date(hoy).getDay() + 6) % 7) * 864e5;
  return dia >= medianoche(lunes) ? 'semana' : 'antes';
}
export const NOMBRE_GRUPO_DIA = { hoy: 'Hoy', ayer: 'Ayer', semana: 'Esta semana', antes: 'Antes' };
// (belleza 45) El saludo de arriba de Equipo según la hora de este móvil (los mismos tramos que el de la cabecera de Atletas)
export const saludoHora = (h) => (h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches');
// Dónde va cada separador: { [índice]: 'hoy' | ... } (no antes de lo fijado, lo destacado ni los eventos, que van a su aire)
export function separadoresDia(posts = [], ahora = Date.now()) {
  const out = {};
  let antes = null;
  posts.forEach((p, i) => {
    if (p.esEvento || p.fijada || p.destacada) return;
    const g = grupoDia(p.creado_en, ahora);
    if (g && g !== antes) out[i] = g;
    antes = g || antes;
  });
  return out;
}
// Una publicación de una sola frase (sin fotos, voz ni cita), que se ve en letra más grande
export const fraseSola = (p) => p?.tipo === 'post' && !p.foto_ruta && !(p.fotos || []).length && !p.audio_ruta && !p.cita_post_id && !p.video_id
  && /^[^\n]{1,90}$/.test(String(p.texto || '').trim());
// Los enlaces de un texto: [{ texto, url, dominio } | string] (solo http y https)
const RE_URL = /\bhttps?:\/\/[^\s<>"\u00ab\u00bb]+[^\s<>"\u00ab\u00bb.,;:!?)\]]/gi;
export function trozosConEnlaces(texto) {
  const t = String(texto || '');
  const out = [];
  let i = 0;
  for (const m of t.matchAll(RE_URL)) {
    if (m.index > i) out.push(t.slice(i, m.index));
    let dominio = '';
    try { dominio = new URL(m[0]).hostname.replace(/^www\./, ''); } catch { dominio = ''; }
    out.push(dominio ? { url: m[0], dominio } : m[0]);
    i = m.index + m[0].length;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
}
// ¿Te mencionan aquí? (en lo de otro)
export const meMenciona = (p, yo) => !!yo && !p?.mio && Array.isArray(p?.menciones) && p.menciones.includes(yo);

// ---------------------------------------------------------------- Belleza: eventos y retos
// Cuántos días faltan para un evento (en Madrid): 0 hoy, 1 mañana… (null si ya ha empezado o no hay fecha)
export function diasParaEvento(e, hoy, fechaDe) {
  if (!e?.empieza_en || Date.parse(e.empieza_en) <= Date.now()) return null;
  const f = fechaDe(e.empieza_en);
  return Math.round((Date.parse(`${f}T12:00:00Z`) - Date.parse(`${hoy}T12:00:00Z`)) / 864e5);
}
export const textoFaltan = (d) => (d == null ? null : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d <= 30 ? `Faltan ${d} días` : null);
// Un reto recién salido (sus dos primeros días)
export const retoNuevo = (r, hoy) => !!r?.desde && r.desde <= hoy && Math.round((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${r.desde}T12:00:00Z`)) / 864e5) < 2;
// Los doce cuadritos de la racha (uno por semana; el último, esta): true las semanas que cuentan
export function cuadritosRacha(n, total = 12) {
  const k = Math.max(0, Math.min(total, Number(n) || 0));
  return Array.from({ length: total }, (_, i) => i >= total - k);
}

// ---------------------------------------------------------------- Belleza 34. Lo buscado, resaltado (sin distinguir tildes ni mayúsculas)
// Los trozos de un texto con lo buscado marcado: [string | { m: string }]
const plano = (c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function trozosResaltados(texto, busca) {
  const t = String(texto || '');
  const q = plano(String(busca || '').trim());
  if (q.length < 2 || !t) return [t];
  let norm = '';
  const mapa = [];
  for (let i = 0; i < t.length; i++) for (const ch of plano(t[i])) { norm += ch; mapa.push(i); }
  const out = [];
  let desde = 0;
  for (let k = norm.indexOf(q); k >= 0; k = norm.indexOf(q, k + q.length)) {
    const ini = mapa[k], fin = mapa[k + q.length - 1] + 1;
    if (ini < desde) continue;
    if (ini > desde) out.push(t.slice(desde, ini));
    out.push({ m: t.slice(ini, fin) });
    desde = fin;
  }
  if (desde < t.length) out.push(t.slice(desde));
  return out.length ? out : [t];
}
// Belleza 35: lo último que has buscado (en este móvil) y unas sugerencias para empezar
export const SUGERENCIAS_BUSCAR = ['Sentadilla', 'Peso muerto', 'Press banca', 'Proteína'];
// Belleza 37: el icono de cada filtro del muro
export const ICONO_FILTRO = { todo: 'equipo', nuevo: 'estrella', entrenos: 'rayo', logros: 'trofeo', tecnica: 'video', charla: 'mensaje', preguntas: 'pregunta', avisos: 'campana', guardados: 'guardar', mio: 'perfil' };
