// La comunidad, tanda del 19/12/2026 (aprobada por Pelayo: «Ponte con todo» a las 15:49 y «Ponte con todas» a las 15:52). Lo
// puro de las piezas que no necesitan nada nuevo en la base: las preguntas ya contestadas mientras escribes, el aviso antes de
// publicar algo de peso o calorías, «A este ritmo…» en los retos de equipo, tu primera semana y tu presentación, «Mientras no
// estabas», las preguntas que esperan al coach y «Sin comparaciones».
import { sumarDias, diasEntre } from './fechas.js';
import { normalPalabra } from './comunidad.js';

// ---------------------------------------------------------------- 1. Antes de preguntar, lo que ya está contestado
// Palabras que no dicen de qué va una pregunta
const HUECAS = new Set(('como cuando cuanto cuanta cuantos cuantas donde porque para pero esto esta este estos estas tengo tiene tienes puedo puede puedes hacer hago hace '
  + 'debo deberia mejor mucho mucha muchos poco algo algun alguna sobre desde hasta entre tras antes despues durante tambien solo cada todo toda todos todas '
  + 'cual cuales quien hola gracias coach pregunta duda dudas vale bien seria sirve hay que los las una unos unas del con sin por mas muy').split(' '));
// Las palabras que cuentan de un texto: sin tildes, de 3 letras o más y que no sean de relleno; los plurales, a su singular
export function palabrasClave(texto) {
  const r = new Set();
  for (const p of String(texto || '').split(/[^\p{L}\p{N}]+/u)) {
    let w = normalPalabra(p);
    if (w.length < 3 || HUECAS.has(w)) continue;
    if (w.length > 4 && w.endsWith('es') && !w.endsWith('ses')) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
    if (w.length >= 3 && !HUECAS.has(w)) r.add(w);
  }
  return r;
}
export const MIN_LETRAS_PARECIDAS = 12;
// Las preguntas guardadas que se parecen a lo que se está escribiendo: comparten dos palabras, o una larga (7 letras o más).
// lista: [{ id, pregunta, respuesta }]. Las más parecidas, primero
export function preguntasParecidas(texto, lista = [], max = 3) {
  if (String(texto || '').trim().length < MIN_LETRAS_PARECIDAS) return [];
  const mias = palabrasClave(texto);
  if (!mias.size) return [];
  const r = [];
  for (const q of lista || []) {
    const suyas = palabrasClave(q.pregunta);
    let n = 0, larga = false;
    for (const w of mias) if (suyas.has(w)) { n++; if (w.length >= 7) larga = true; }
    if (n >= 2 || larga) r.push({ q, n: n + (larga ? 0.5 : 0) });
  }
  return r.sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.q);
}

// ---------------------------------------------------------------- 2. Aviso antes de publicar: peso corporal o calorías
// En el muro no se habla de peso corporal ni de calorías (eso, con el coach). No bloquea: avisa. Los kilos de una barra no
// cuentan («100 kg en sentadilla», «he subido 5 kg en press»); sí «he bajado 3 kilos», la báscula, las calorías o el déficit.
const DE_CUERPO = /(peso corporal|bascula|adelgaz|engord|\bimc\b|grasa corporal|porcentaje de grasa|% de grasa|calorias|\bkcal\b|deficit calorico|superavit|\b(subido|ganado|cogido|bajado|perdido) (de )?peso\b|\b(perdido|perdi|bajado|baje|peso|pesaba|pesando)\s+(ya\s+|casi\s+|unos\s+|otros\s+)?\d+([.,]\d+)?\s?(kg|kilos?)\b|\bkilos? de (mas|menos)\b)/;
export function hablaDeCuerpo(texto) {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return DE_CUERPO.test(t);
}

// ---------------------------------------------------------------- 3. «A este ritmo…» (retos de equipo)
// r: { modo, medida, desde, hasta, objetivo, total }. Solo en un reto «Entre todos» en marcha, de sesiones o de minutos de
// cardio (las semanas completas llegan de golpe los domingos: no hay ritmo diario que valga), con dos días o más de camino.
// → { fecha, llega, faltan, alDia } o null. alDia: lo que haría falta al día entre todos para llegar a tiempo
export function ritmoReto(r, hoy) {
  if (!r || r.modo !== 'equipo' || !['sesiones', 'cardio'].includes(r.medida || 'sesiones') || !r.objetivo) return null;
  if (hoy < r.desde || hoy > r.hasta || r.total >= r.objetivo) return null;
  const dias = diasEntre(r.desde, hoy) + 1;
  if (dias < 2 || !(r.total > 0)) return null;
  const faltan = r.objetivo - r.total;
  const quedan = Math.max(1, diasEntre(hoy, r.hasta));
  const hacenFalta = Math.ceil(faltan / (r.total / dias));
  const fecha = sumarDias(hoy, hacenFalta);
  return { fecha, llega: fecha <= r.hasta, faltan, alDia: Math.ceil(faltan / quedan) };
}

// ---------------------------------------------------------------- 4. Tu primera semana en el equipo y tu presentación
// Los cuatro pasos (en este orden) y si ya están hechos. d: { publicado, animado, reaccionado, intencion }
export const PASOS_PRIMERA_SEMANA = [
  ['presentate', 'Preséntate', 'Cuéntale al equipo quién eres'],
  ['anima', 'Anima a alguien', 'Un ánimo desde el ranking o desde su perfil'],
  ['reacciona', 'Reacciona a una publicación', 'Un 💪 a algo que te guste del muro'],
  ['cuando', 'Di cuándo entrenas', '«Hoy entreno a las…», por si alguien coincide'],
];
export function pasosPrimeraSemana(d = {}) {
  const hecho = { presentate: !!d.publicado, anima: !!d.animado, reacciona: !!d.reaccionado, cuando: !!d.intencion };
  const pasos = PASOS_PRIMERA_SEMANA.map(([k, titulo, texto]) => ({ k, titulo, texto, hecho: hecho[k] }));
  return { pasos, hechos: pasos.filter((p) => p.hecho).length, total: pasos.length };
}
export const MAX_RESPUESTA_PRESENTACION = 120;
// Las tres respuestas de la presentación guiada, hechas un texto para el muro (lo que falte, no sale)
export function textoPresentacion({ nombre = '', entrena = '', desde = '', busca = '' } = {}) {
  const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim().replace(/[.!\s]+$/, '').slice(0, MAX_RESPUESTA_PRESENTACION);
  const min = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);
  const [e, d, b] = [limpio(entrena), limpio(desde), limpio(busca)];
  const n = limpio(nombre).split(' ')[0];
  const frases = [n ? `¡Hola! Soy ${n} y acabo de entrar en el equipo.` : '¡Hola! Acabo de entrar en el equipo.'];
  if (e) frases.push(`Entreno ${min(e)}.`);
  if (d) frases.push(`Llevo ${min(d)}.`);
  if (b) frases.push(`Aquí busco ${min(b)}.`);
  return frases.join(' ');
}

// ---------------------------------------------------------------- 5. «Mientras no estabas»
export const DIAS_AUSENCIA = 14;
// ¿Cuántos días hace de la última visita? (null sin visita anterior)
export const diasFuera = (ultima, ahora = Date.now()) => (ultima && Number.isFinite(Date.parse(ultima)) ? Math.floor((ahora - Date.parse(ultima)) / 864e5) : null);
// Lo que ha pasado desde la última visita: d: { posts: [{ creado_en, tipo, tema, mio, autor: { coach } }], retos: [{ creado_en,
// titulo, hasta }], miembros: [{ creado_en, salido_en, perfil_id }], eventos: [{ creado_en, empieza_en, cancelado_en }] }.
// → { dias, avisos, publicaciones, retos, nuevos, quedadas, vacio } o null si no toca (menos de DIAS_AUSENCIA días fuera)
export function resumenAusencia(d = {}, ultima, { ahora = Date.now(), hoy = null, yo = null } = {}) {
  const dias = diasFuera(ultima, ahora);
  if (dias == null || dias < DIAS_AUSENCIA) return null;
  const despues = (iso) => !!iso && iso > ultima && Date.parse(iso) <= ahora;
  const posts = (d.posts || []).filter((x) => !x.mio && despues(x.creado_en));
  const avisos = posts.filter((x) => x.tipo === 'aviso' || (x.autor?.coach && x.tema === 'avisos')).length;
  const retos = (d.retos || []).filter((r) => despues(r.creado_en) && (!hoy || r.hasta >= hoy)).length;
  const nuevos = (d.miembros || []).filter((m) => !m.salido_en && m.perfil_id !== yo && despues(m.creado_en)).length;
  const quedadas = (d.eventos || []).filter((e) => !e.cancelado_en && Date.parse(e.empieza_en) > ahora && despues(e.creado_en)).length;
  const r = { dias, avisos, publicaciones: posts.length - avisos, retos, nuevos, quedadas };
  return { ...r, vacio: !(r.avisos || r.publicaciones || r.retos || r.nuevos || r.quedadas) };
}

// ---------------------------------------------------------------- 6. Las preguntas que esperan al coach
export const HORAS_SIN_RESPUESTA = 24;
// posts: [{ id, texto, creado_en, autor_id, oculta, retenida }] (los de tema «Pregunta para el coach»); comentarios: [{ post_id,
// autor_id }]; esCoach(perfilId). → las que no tienen respuesta del coach, las más antiguas primero; tarde: llevan 24 h o más
export function preguntasPendientes(posts = [], comentarios = [], esCoach = () => false, ahora = Date.now()) {
  const contestadas = new Set(comentarios.filter((c) => esCoach(c.autor_id)).map((c) => c.post_id));
  const n = {};
  for (const c of comentarios) n[c.post_id] = (n[c.post_id] || 0) + 1;
  return posts.filter((p) => !p.oculta && !p.retenida && !esCoach(p.autor_id) && !contestadas.has(p.id) && Date.parse(p.creado_en) <= ahora)
    .map((p) => ({ ...p, comentarios: n[p.id] || 0, horas: Math.floor((ahora - Date.parse(p.creado_en)) / 36e5), tarde: ahora - Date.parse(p.creado_en) >= HORAS_SIN_RESPUESTA * 36e5 }))
    .sort((a, b) => (a.creado_en < b.creado_en ? -1 : 1));
}
export const textoEspera = (horas) => (horas < 1 ? 'hace un momento' : horas < 24 ? `hace ${horas} h` : `hace ${Math.floor(horas / 24)} ${Math.floor(horas / 24) === 1 ? 'día' : 'días'}`);

// ---------------------------------------------------------------- 7. «Sin comparaciones»
// Un ajuste de cada móvil (como el tema): quien lo enciende no ve el ranking ni lo que llevan los demás en los retos
export const CLAVE_SIN_COMPARAR = 'fbe-equipo-sin-comparar';

// ---------------------------------------------------------------- 8. Tú y otra persona: constancia y lo que tenéis en común
// Solo si los dos salís en el ranking (filas: lo de comunidad_ranking, que ya deja fuera a quien no sale; yoFuera: yo tengo
// «No salir en el ranking»). Nunca kilos ni nada de salud: sesiones de la semana, racha e insignias.
// → { filas: [[etiqueta, lo mío, lo suyo]], comun: { insignias: [{ emoji, nombre }], retos: [títulos] } } o null
export function compararConstancia({ ranking = [], otroId, yoFuera = false, insYo = [], insOtro = [], retosYo = [], retosOtro = [] } = {}) {
  const yo = ranking.find((x) => x.yo);
  const otro = ranking.find((x) => x.perfil_id === otroId && !x.yo);
  if (!yo || !otro || yoFuera) return null;
  const semana = (x) => (x.previstas ? `${x.hechas} de ${x.previstas}` : 'Sin sesiones');
  const racha = (x) => (x.racha ? `${x.racha} ${x.racha === 1 ? 'semana' : 'semanas'}` : 'Sin racha');
  const n = (l) => (l || []).filter((i) => i.conseguida).length;
  const suyas = new Set((insOtro || []).filter((i) => i.conseguida).map((i) => i.clave));
  const tit = new Set(retosOtro || []);
  return {
    filas: [['Esta semana', semana(yo), semana(otro)], ['Racha', racha(yo), racha(otro)], ['Insignias', String(n(insYo)), String(n(insOtro))]],
    comun: {
      insignias: (insYo || []).filter((i) => i.conseguida && suyas.has(i.clave)).map((i) => ({ emoji: i.emoji, nombre: i.nombre })),
      retos: [...new Set(retosYo || [])].filter((t) => tit.has(t)).slice(0, 5),
    },
  };
}
