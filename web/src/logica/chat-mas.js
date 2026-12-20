// (mensajes con la app oficial, 20/12/2026) Lo puro de la tanda de mensajes (doc del proyecto «claude/propuesta-mensajes-app.md»):
// las fotos seguidas en mosaico (B32), los mensajes con efecto (B29), las horas de «Recuérdamelo» (F31), el resumen de lo que
// no has leído hecho por el iPhone (F30) y cuándo merece la pena «Volver a donde estabas» tras saltar a un mensaje (B48).

import { aISO } from './fechas.js';

const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const corta = (t, n) => { const s = limpio(t); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}\u2026` : s; };

// ---------------------------------------------------------------- fotos seguidas en mosaico (B32)
// Dos o más fotos sueltas (sin texto, sin cita, sin reenviar) del mismo autor, una detrás de otra y con menos de 3 minutos
// entre cada una, van juntas en un mosaico, como en WhatsApp. Cada foto sigue siendo su mensaje (su menú, su hora, sus
// reacciones). esFotoSola(c) lo decide el chat (sabe qué es «un marcador» de adjunto). cortes: ids delante de los que no
// se junta (el separador «Mensajes nuevos»).
export const MOSAICO_SEG = 180;
export function gruposMosaico(items = [], esFotoSola = () => false, cortes = new Set()) {
  const salida = [];
  let tanda = [];
  const cerrar = () => {
    if (tanda.length >= 2) salida.push({ tipo: 'mosaico', clave: `m-${tanda[0].cliente_id || tanda[0].id}`, cs: tanda });
    else for (const c of tanda) salida.push({ tipo: 'uno', c });
    tanda = [];
  };
  for (const c of items) {
    const vale = !!c && esFotoSola(c) && !c.eliminado_en && !c.programado && !c.responde_a && !c.reenviado && !c.pendiente && !c.fallo && !c.subida;
    const previo = tanda[tanda.length - 1];
    const sigue = vale && previo && previo.autor === c.autor && !cortes.has(c.id)
      && Math.abs(Date.parse(c.creado_en) - Date.parse(previo.creado_en)) <= MOSAICO_SEG * 1000;
    if (sigue) { tanda.push(c); continue; }
    cerrar();
    if (vale) tanda = [c]; else salida.push({ tipo: 'uno', c });
  }
  cerrar();
  return salida;
}

// ---------------------------------------------------------------- mensajes con efecto (B29 ◆)
// Un mensaje con 🎉 / 🥳 / 🎊 o que dice «felicidades» o «enhorabuena» suelta confeti una vez, la primera vez que lo ve
// quien lo recibe (no quien lo escribe). → 'confeti' o null
const FIESTA = /(\u{1F389}|\u{1F973}|\u{1F38A})|\b(felicidades|felicitaciones|enhorabuena)\b/iu;
export function efectoDe(c) {
  if (!c || c.eliminado_en || c.programado || !limpio(c.texto)) return null;
  return FIESTA.test(String(c.texto)) ? 'confeti' : null;
}

// ---------------------------------------------------------------- «Recuérdamelo» (F31)
// Las tres horas que se ofrecen, según la hora de ahora (Madrid, la del móvil): en 1 hora; esta tarde a las 18:00 (antes de
// las 17:00), esta noche a las 21:00 (antes de las 20:00) o, si ya es tarde, nada; y mañana a las 9:00. [{ k, t, en: Date }]
export function horasRecordar(ahora = new Date()) {
  const d = new Date(ahora);
  const a = (h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return x; };
  const manana = a(9); manana.setDate(manana.getDate() + 1);
  const h = d.getHours();
  return [
    { k: 'hora', t: 'En 1 hora', en: new Date(d.getTime() + 3600000) },
    h < 17 ? { k: 'tarde', t: 'Esta tarde, a las 18:00', en: a(18) } : h < 20 ? { k: 'noche', t: 'Esta noche, a las 21:00', en: a(21) } : null,
    { k: 'manana', t: 'Mañana, a las 9:00', en: manana },
  ].filter(Boolean);
}
// Lo que dice el recordatorio (en el aviso del móvil y en la app): «Recuerda: …» con el principio del mensaje
export const textoRecordar = (c) => `Recuerda: ${corta(c?.texto || (c?.archivo ? 'un archivo del chat' : 'un mensaje del chat'), 90)}`;
// Los guardados: los que aún no han llegado, los 50 más próximos
export const MAX_RECORDAR = 50;
export function ponerRecordatorio(lista = [], r) {
  const fuera = (Array.isArray(lista) ? lista : []).filter((x) => x && x.id !== r.id);
  return [...fuera, r].sort((a, b) => a.en - b.en).slice(0, MAX_RECORDAR);
}
export const vencidos = (lista = [], ahora = Date.now()) => (Array.isArray(lista) ? lista : []).filter((x) => x && x.en <= ahora);
export const pendientes = (lista = [], ahora = Date.now()) => (Array.isArray(lista) ? lista : []).filter((x) => x && x.en > ahora);
// El id del aviso del móvil (un entero de 31 bits a partir del id del recordatorio; los del descanso y demás son pequeños)
export function idAviso(id) {
  let h = 7;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return 20000 + (Math.abs(h) % 2000000000);
}

// ---------------------------------------------------------------- resumen de lo que no has leído (F30)
// En el chat del coach, con 5 mensajes o más sin leer de un atleta (con texto), en la app de iPhone con Apple Intelligence.
// El modelo solo ve esos mensajes; una frase con una cifra que no está en ellos, fuera. No se guarda ni sale del móvil.
export const MIN_SIN_LEER_RESUMEN = 5;
const MAX_TEXTO = 3000;
export const INSTRUCCIONES_CHAT = [
  'Resumes para su entrenador los mensajes que un atleta le ha escrito y que el entrenador aún no ha leído.',
  'Contesta solo con estas líneas y nada más:',
  'idea: una frase corta con algo que cuenta el atleta (entre una y cuatro líneas «idea:»)',
  'pide: si el atleta pregunta o pide algo al entrenador, qué pide, en pocas palabras (como mucho una línea «pide:»)',
  'Usa solo lo que está escrito: no des consejos ni diagnósticos y no añadas cifras que no estén en el texto. Escribe en español.',
].join('\n');
export const conTextoSinLeer = (mensajes = []) => mensajes.filter((c) => c && !c.eliminado_en && limpio(c.texto).length > 0
  && !/^(\u{1F4F7}|\u{1F3A5}|\u{1F3A4}|\u{1F4C4})/u.test(limpio(c.texto)));
export const ofrecerResumenChat = (mensajes = []) => conTextoSinLeer(mensajes).length >= MIN_SIN_LEER_RESUMEN;
export function textoChatSinLeer(mensajes = [], nombre = 'El atleta') {
  const lineas = conTextoSinLeer(mensajes).sort((a, b) => String(a.creado_en || '').localeCompare(String(b.creado_en || '')))
    .map((c) => `${limpio(nombre) || 'El atleta'}: ${corta(c.texto, 400)}`);
  let cuerpo = lineas;
  let total = lineas.reduce((s, l) => s + l.length + 1, 0);
  let fuera = 0;
  while (total > MAX_TEXTO && cuerpo.length > 1) { total -= cuerpo[0].length + 1; cuerpo = cuerpo.slice(1); fuera++; }
  return [...(fuera ? [`(antes hubo ${fuera} mensajes más)`] : []), ...cuerpo].join('\n');
}
// { ideas: [frase], pide: frase | null } o null
export function leerResumenChat(respuesta, texto) {
  const cifras = new Set((String(texto || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.')));
  const vale = (f) => (String(f).match(/\d+(?:[.,]\d+)?/g) || []).every((x) => cifras.has(x.replace(',', '.')));
  const ideas = [];
  let pide = null;
  for (const linea of String(respuesta || '').split(/\n+/)) {
    const l = linea.trim().replace(/^[-\u2022*\u00b7]\s*/, '');
    let m = l.match(/^idea\s*:\s*(.+)$/i);
    if (m) { const f = corta(m[1], 200); if (f && vale(f) && ideas.length < 4 && !ideas.includes(f)) ideas.push(f); continue; }
    m = l.match(/^pide\s*:\s*(.+)$/i);
    if (m && !pide) { const f = corta(m[1], 200); if (f && vale(f) && !/^(nada|ninguna|no pide|no hay)\b/i.test(f)) pide = f; }
  }
  return ideas.length ? { ideas, pide } : null;
}

// ---------------------------------------------------------------- volver tras saltar (B48)
// Tras ir a un mensaje citado (o destacado), «Volver» si el salto ha sido de más de una pantalla
export const saltoLargo = (desde, hasta, alto) => Number.isFinite(desde) && Number.isFinite(hasta) && Math.abs(hasta - desde) > Math.max(200, Number(alto) || 600);

// ---------------------------------------------------------------- los tramos de la lista del coach (B74)
// Los tramos de la lista, en su orden: las fijadas, lo que tiene algo sin leer y, después,
// por el día del último mensaje
export function tramoConversacion(x, hoy = new Date()) {
  if (x.estado?.fijada_en) return 'Fijadas';
  if (x.sinLeer > 0 || x.estado?.no_leida) return 'Sin leer';
  if (!x.ultimo?.creado_en) return 'Antes';
  const d = aISO(new Date(x.ultimo.creado_en));
  const h = new Date(hoy); const iso = (n) => { const y = new Date(h); y.setDate(y.getDate() - n); return aISO(y); };
  if (d === iso(0)) return 'Hoy';
  if (d === iso(1)) return 'Ayer';
  if (d >= iso(6)) return 'Esta semana';
  return 'Antes';
}
