// (21/12/2026, punto 12 de «claude/propuesta-alto-nivel-fable.md») «El bloque, en cinco líneas», para el coach antes de una revisión o de
// la videollamada: lo hecho, lo que sube y lo que baja, el esfuerzo, lo que ha contado (dolor, sueño, viajes) y el peso con
// los récords. Son cuentas del informe y de lo que ha escrito, sin IA y sin consejos. En el iPhone con Apple Intelligence,
// además, lo que ha escrito en todo el bloque, resumido (las frases, comprobadas por leerResumen de ia-coach.js).
import { signo, num } from './calculos.js';
import { pesoTxt, difVista, etiquetaPeso } from './unidades.js';
import { marcasDeTexto } from './ia-coach.js';
import { fmtCorta } from './fechas.js';

const lista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || '');
const veces = (n) => (n === 1 ? 'una vez' : `${n} veces`);
const May = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Lo que ha contado en el bloque: { dolor: Map(zona → veces), sueno, viaje, horario } (una vez por texto)
export function loContado(escrito = []) {
  const dolor = new Map(), n = { sueno: 0, viaje: 0, horario: 0 };
  for (const x of escrito) {
    // (una molestia del check-in lleva su zona aparte)
    if (x.tipo === 'molestia' && x.zona) { const z = String(x.zona).toLowerCase(); dolor.set(z, (dolor.get(z) || 0) + 1); continue; }
    for (const m of marcasDeTexto(x.texto)) {
      if (m.tipo === 'dolor') { const z = m.zona || ''; dolor.set(z, (dolor.get(z) || 0) + 1); } else n[m.tipo] += 1;
    }
  }
  return { dolor, ...n };
}

// r: el informe del bloque (informe.js); escrito: [{ tipo, texto, zona? }] o null si no se ha podido leer. [{ k, t }]
export function lineasBloque(r, escrito = null) {
  const out = [];
  const c = r.cumplimiento || {};
  const p = c.sesiones?.pct;
  if (r.sesiones?.total) {
    const tocaban = c.sesiones?.total ?? r.sesiones.total;
    out.push({ k: 'hecho', t: `Ha hecho ${c.sesiones?.hechas ?? r.sesiones.hechas} ${tocaban < r.sesiones.total ? `de las ${tocaban} sesiones que tocaban hasta hoy` : `de ${tocaban} sesiones`}${p != null && tocaban ? ` (${p} %)` : ''}${c.series?.pct != null ? ` y el ${c.series.pct} % de las series` : ''}.` });
  }
  const con = (r.principales || []).filter((x) => x.cambio != null);
  const di = (x) => `${x.nombre} (${signo(x.cambio, 1)} %)`;
  // (menos de un 1 % es lo mismo)
  const sube = con.filter((x) => x.cambio >= 1).slice(0, 3), baja = con.filter((x) => x.cambio <= -1).slice(-3).reverse(), igual = con.filter((x) => Math.abs(x.cambio) < 1).slice(0, 3);
  if (con.length) out.push({ k: 'fuerza', t: `Fuerza estimada: ${[sube.length && `sube en ${lista(sube.map(di))}`, igual.length && `sigue igual en ${lista(igual.map((x) => x.nombre))}`, baja.length && `baja en ${lista(baja.map(di))}`].filter(Boolean).join('; ')}.` });
  const e = c.esfuerzo || {};
  if (e.conEsfuerzo >= 10) {
    const justo = Math.max(0, 100 - (e.pctEncima || 0) - (e.pctDebajo || 0));
    out.push({ k: 'esfuerzo', t: `Esfuerzo: el ${justo} % de las series, como estaba pautado${[e.pctEncima > 0 && `el ${e.pctEncima} %, por encima`, e.pctDebajo > 0 && `el ${e.pctDebajo} %, m\u00e1s suave`].filter(Boolean).map((x, i) => (i ? `, y ${x}` : `; ${x}`)).join('')}.` });
  }
  if (escrito) {
    const l = loContado(escrito);
    const d = [...l.dolor.entries()].sort((a, b) => b[1] - a[1]);
    const trozos = [
      d.length && `dolor o molestias${d.some(([z]) => z) ? ` en ${lista(d.filter(([z]) => z).slice(0, 4).map(([z, n]) => `${z} (${veces(n)})`))}` : ` (${veces(d[0][1])})`}`,
      l.sueno && `que duerme mal (${veces(l.sueno)})`, l.viaje && `un viaje (${veces(l.viaje)})`, l.horario && `un cambio de horario (${veces(l.horario)})`,
    ].filter(Boolean);
    out.push({ k: 'contado', t: trozos.length ? `Ha contado ${lista(trozos)}.` : escrito.length ? 'En lo que ha escrito no habla de dolor, de dormir mal ni de viajes.' : 'No ha escrito nada en este bloque.' });
  }
  const fin = [r.records?.length ? `${r.records.length === 1 ? 'un r\u00e9cord' : `${r.records.length} r\u00e9cords`}` : null, r.peso ? `peso, de ${pesoTxt(r.peso.inicio, 1)} a ${pesoTxt(r.peso.fin, 1)} (${signo(difVista(r.peso.cambio), 1)} ${etiquetaPeso()})` : null].filter(Boolean);
  if (fin.length) out.push({ k: 'mas', t: `${May(fin.join('; '))}.` });
  return out;
}

export const textoCopiar = (nombre, r, lineas) => `${nombre} (${fmtCorta(r.inicio)} a ${fmtCorta(r.fin)})\n${lineas.map((l) => `- ${l.t}`).join('\n')}`;

// Lo escrito en todo el bloque, para el modelo (de lo más nuevo a lo más viejo hasta donde cabe) o null
const DE = { mensaje: 'Mensaje', voz: 'Nota de voz', sesion: 'Tras la sesi\u00f3n', checkin: 'Check-in', molestia: 'Molestia' };
export function textoDelBloque(escrito = [], tope = 6000) {
  const l = [...escrito].filter((x) => String(x.texto || '').trim().length >= 12).sort((a, b) => (String(a.en) < String(b.en) ? 1 : -1));
  const out = [];
  let n = 0;
  for (const x of l) {
    const t = `${DE[x.tipo] || 'Mensaje'}, ${fmtCorta(String(x.en).slice(0, 10))}: \u00ab${String(x.texto).replace(/\s+/g, ' ').trim().slice(0, 400)}\u00bb`;
    if (n + t.length > tope) break;
    out.push(t); n += t.length + 1;
  }
  return out.length >= 2 ? out.reverse().join('\n') : null;
}
export const INSTRUCCIONES_BLOQUE = [
  'Ayudas a un entrenador a recordar lo que un atleta le ha escrito durante un bloque de entrenamiento de varias semanas.',
  'Contesta solo con estas l\u00edneas y nada m\u00e1s:',
  'resumen: una frase corta (como mucho tres l\u00edneas \u00abresumen:\u00bb): lo que m\u00e1s se repite y lo que ha cambiado',
  'responder: duda | la pregunta que hace y sigue abierta, en pocas palabras (puede no haber ninguna)',
  'Usa solo lo que est\u00e1 escrito: no des consejos ni diagn\u00f3sticos y no a\u00f1adas cifras que no est\u00e9n en el texto. Escribe en espa\u00f1ol, en tercera persona.',
].join('\n');
