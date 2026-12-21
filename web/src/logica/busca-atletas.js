// (21/12/2026, doc del proyecto «claude/propuesta-alto-nivel-fable.md», punto 3) «Busca en lo que te escriben», para el coach:
// «¿quién me habló de la rodilla este mes?» → los atletas y lo que dijeron, en sus mensajes, en la nota de sus sesiones, en su
// check-in y en sus molestias (y en sus notas de voz ya pasadas a texto en este móvil). Un lector propio de palabras entiende
// la zona del cuerpo, el tema, las demás palabras y el periodo; no hay modelo ni cifras: solo enseña lo escrito.
import { marcasDeTexto, zonaEnTexto } from './ia-coach.js';
import { periodoDe } from './ia-historial.js';
import { sumarDias } from './fechas.js';

const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Sin periodo en la pregunta, los tres últimos meses
export const DIAS_SIN_PERIODO = 90;
const PREGUNTA = /^\s*(?:a |de |con )?(quien|quienes|que atletas?|cuales?)\b/;
export const esPreguntaDeAtletas = (texto) => PREGUNTA.test(llano(texto).replace(/^[\u00bf\s]+/, ''));

const TEMAS = [
  ['dolor', /\b(duele|duelen|dolor|dolores|dolid[oa]s?|dolorid[oa]s?|molestias?|molesta|molestan|lesion|lesiones|lesionad[oa]s?)\b/g],
  ['sueno', /\b(duermen?|dormir|dormid[oa]s?|durmiendo|sueno|insomnio|descansan? mal)\b(?:\s+(?:mal|poco|fatal|regular))?/g],
  ['viaje', /\b(viajes?|viajan?|viajar|viajando|vacaciones)\b/g],
  ['horario', /\b(horarios?|turnos?|guardias?)\b/g],
];
export const TEXTO_TEMA = { dolor: 'dolor o molestias', sueno: 'dormir mal', viaje: 'viajes', horario: 'cambios de horario' };

// Lo que en la pregunta no es lo que se busca: verbos de decir, enlaces y el periodo
const RELLENO = new Set(('a ante al algo alguien alguna alguno aqui asi atleta atletas con contado contaba conto comento comentado comentaba como cual cuales cuando de decia '
  + 'del dice dicen dicho dijeron dijo el ella ellos en era es escribe escriben escribia escribio escrito esta este esto estos estas estan esta fue ha haber habla hablado hablan hablando hablaron hablaba '
  + 'hablo han hay hizo la las le les lo los me mal menciona mencionado menciono mi mis nombra nombro o para pero pide pidio pidieron por preguntado pregunta preguntaron preguntan pregunto que quejan queja quejado quejo quien quienes '
  + 'se sido sobre son su sus tema tenia tenian tiene tienen tuvo un una unas uno unos va van y ya tengo han comentan comenta cuenta cuentan pasado pasada anterior ultimo ultima ultimos ultimas dia dias semana semanas mes meses ano anos hoy ayer '
  + 'enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre').split(' '));

// Una palabra, por su raíz («corriendo» y «correr» no; «dudas» y «duda», «nervioso» y «nerviosa», sí)
export function raiz(w) {
  let r = llano(w);
  if (r.length > 4) r = r.replace(/(es|s)$/, '');
  if (r.length > 4) r = r.replace(/[aeo]$/, '');
  return r;
}
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// { zona, tema, palabras, periodo, desde, hasta, pregunta } o null si no queda nada que buscar. hoy: AAAA-MM-DD
export function leerBusqueda(texto, hoy) {
  const pregunta = esPreguntaDeAtletas(texto);
  let t = ` ${llano(texto).replace(/[\u00bf?\u00a1!.,;:"\u00ab\u00bb()]/g, ' ').replace(/\s+/g, ' ')} `;
  const periodo = pregunta ? periodoDe(texto, hoy) : null;
  const z = zonaEnTexto(t);
  if (z) t = t.replace(new RegExp(z.re.source, 'g'), ' ');
  let tema = null;
  if (pregunta) for (const [k, re] of TEMAS) { re.lastIndex = 0; if (re.test(t)) { tema = tema || k; t = t.replace(re, ' '); } }
  // («este mes», «en octubre de 2026», «los últimos 15 días»: sus cifras tampoco se buscan)
  const palabras = t.split(/\s+/).filter((w) => w.length >= 2 && (pregunta ? !RELLENO.has(w) && !(periodo && /^\d+$/.test(w)) : true)).slice(0, 6);
  if (!z && !tema && !palabras.length) return null;
  return {
    zona: z?.zona || null, reZona: z?.re || null, tema, palabras, pregunta, periodo,
    desde: periodo?.desde || sumarDias(hoy, -(DIAS_SIN_PERIODO - 1)), hasta: periodo?.hasta || hoy,
  };
}

// «rodilla · dolor o molestias · este mes»: lo que se ha entendido, a la vista
export function textoBusqueda(b) {
  if (!b) return '';
  return [b.zona, b.tema && TEXTO_TEMA[b.tema], ...b.palabras.map((w) => `«${w}»`), b.periodo ? b.periodo.etiqueta : 'en los últimos 3 meses'].filter(Boolean).join(' \u00b7 ');
}

// ¿Lo dice? 0 (no), 1 (sí) o 2 (con el tema además de la zona: «le duele la rodilla» antes que «rodilla» a secas)
export function loDice(texto, b, { zonaFila = null } = {}) {
  if (!b) return 0;
  const t = ` ${llano(texto)} `;
  if (b.reZona && !b.reZona.test(t) && !(zonaFila && b.reZona.test(` ${llano(zonaFila)} `))) return 0;
  for (const w of b.palabras) if (!new RegExp(`(^|[^a-z0-9])${escapar(raiz(w))}`).test(t)) return 0;
  const conTema = b.tema ? marcasDeTexto(texto).some((m) => m.tipo === b.tema) || (b.tema === 'dolor' && !!zonaFila) : false;
  if (b.tema && !b.zona && !b.palabras.length && !conTema) return 0;
  return conTema ? 2 : 1;
}

const DONDE = { mensaje: 'En un mensaje', voz: 'En una nota de voz', sesion: 'En la nota de una sesión', checkin: 'En su check-in', molestia: 'En sus molestias' };
export const dondeLoDice = (f) => (f.tipo === 'sesion' && f.sesion ? `En la nota de «${f.sesion}»` : DONDE[f.tipo] || '');

// Un trozo del texto alrededor de lo encontrado
export function extracto(texto, b, largo = 140) {
  const s = String(texto || '').replace(/\s+/g, ' ').trim();
  if (s.length <= largo) return s;
  const t = llano(s);   // (sin tildes mide lo mismo: cada letra con tilde queda en una)
  const donde = t.length !== s.length ? -1 : Math.max(b?.reZona ? t.search(b.reZona) : -1, ...(b?.palabras || []).map((w) => t.indexOf(raiz(w))));
  const i = Math.max(0, Math.min(s.length - largo, (donde < 0 ? 0 : donde) - Math.floor(largo / 3)));
  const trozo = s.slice(i, i + largo);
  return `${i > 0 ? '\u2026' : ''}${i > 0 ? trozo.replace(/^\S*\s/, '') : trozo}`.replace(/\s+\S*$/, '') + (i + largo < s.length ? '\u2026' : '');
}

// filas: [{ id, tipo, atleta_id, texto, en (ISO o AAAA-MM-DD), zona?, … }] → por atleta, primero quien lo dice más claro y
// más reciente: [{ atleta_id, veces, filas: [las 3 más recientes] }]
export function quienLoDice(filas, b, { max = 3 } = {}) {
  const por = new Map();
  for (const f of filas || []) {
    const n = loDice(f.texto, b, { zonaFila: f.zona });
    if (!n) continue;
    if (!por.has(f.atleta_id)) por.set(f.atleta_id, []);
    por.get(f.atleta_id).push({ ...f, n });
  }
  const orden = (a, c) => String(c.en).localeCompare(String(a.en));
  return [...por].map(([atleta_id, fs]) => {
    fs.sort((a, c) => c.n - a.n || orden(a, c));
    return { atleta_id, veces: fs.length, n: fs[0].n, en: fs.reduce((x, f) => (String(f.en) > String(x) ? f.en : x), ''), filas: fs.slice(0, max) };
  }).sort((a, c) => c.n - a.n || String(c.en).localeCompare(String(a.en)));
}
