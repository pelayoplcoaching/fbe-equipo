// (IA del iPhone, 13/12/2026) Para el coach, en la revisión semanal:
//   · Marcas del check-in: de lo que el atleta escribe con sus palabras («Algo más para tu coach»), si habla de dolor (y
//     dónde), de dormir mal, de un viaje o de un cambio de horario. Un lector propio de palabras (vale en cualquier sitio) y,
//     en el iPhone del coach con Apple Intelligence, el modelo, que entiende frases más sueltas.
//   · Resumen de su semana: sus notas, el check-in y los mensajes, en tres líneas, y lo que pide respuesta.
// La IA solo ordena lo que el atleta ha escrito: no aconseja, no diagnostica y no pone cifras que no estén en lo escrito.

const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Zonas: lo que se busca en el texto → cómo se dice en la marca
const ZONAS_TXT = [
  [/\brodillas?\b/, 'rodilla'], [/\bhombros?\b/, 'hombro'], [/\bespalda\b|\bdorsal(es)?\b/, 'espalda'], [/\blumbar(es)?\b|\brinones\b/, 'lumbar'],
  [/\bcuello\b|\bcervical(es)?\b/, 'cuello'], [/\bcodos?\b/, 'codo'], [/\bmunecas?\b/, 'muñeca'], [/\bmanos?\b|\bdedos?\b/, 'mano'],
  [/\bcaderas?\b|\bingle\b/, 'cadera'], [/\btobillos?\b/, 'tobillo'], [/\bpies?\b|\bplantar\b|\btalon\b/, 'pie'], [/\bgemelos?\b|\bpantorrilla\b/, 'gemelo'],
  [/\bisquio(tibiales|s)?\b|\bfemoral(es)?\b/, 'isquios'], [/\bcuadriceps\b/, 'cuádriceps'], [/\bgluteos?\b/, 'glúteo'], [/\baductor(es)?\b/, 'aductor'],
  [/\bpecho\b|\bpectoral(es)?\b/, 'pecho'], [/\bbiceps\b/, 'bíceps'], [/\btriceps\b/, 'tríceps'], [/\bantebrazos?\b/, 'antebrazo'], [/\btendon de aquiles\b|\baquiles\b/, 'tendón de Aquiles'],
  [/\bcabeza\b/, 'cabeza'],
];

const DOLOR = /\b(me duele|me duelen|duele|duelen|dolido|dolia|dolio|doliendo|dolor|dolores|dolorido|molestia|molestias|molesta|pinchazo|tiron|contractura|lesion|lesionado|sobrecarga|esguince|tendinitis)\b/;
const SIN_DOLOR = /\b(ya no me duele|ya no duele|sin dolor|ningun dolor|nada de dolor|sin molestias|ya no tengo molestias|no me duele)\b/;
const SUENO = /\b(dormido|dormi|duermo|durmiendo|he dormido)\s+(muy\s+)?(mal|poco|fatal|regular|fatal)\b|\binsomnio\b|\bno (he )?(podido )?dormi(r|do)?\b|\bme despierto\b|\bdescansado mal\b|\bpocas horas\b/;
const VIAJE = /\b(viaje|viajes|viajo|viajando|viajar|de viaje|vuelo|aeropuerto|vacaciones|hotel|fuera de casa)\b/;
const HORARIO = /\b(cambio|cambiado|cambia|cambiar) (de )?(horario|turno|turnos)\b|\bturno de noche\b|\bturnos\b|\bguardias?\b|\bnuevo horario\b|\bhorario nuevo\b/;

// (21/12/2026, «Busca en lo que te escriben») La primera zona de un texto ({ zona, re }), y si un texto la nombra
export function zonaEnTexto(texto) {
  const t = ` ${sinTildes(texto)} `;
  const z = ZONAS_TXT.find(([re]) => re.test(t));
  return z ? { re: z[0], zona: z[1] } : null;
}

export const TEXTO_MARCA = { dolor: 'Dolor', sueno: 'Duerme mal', viaje: 'Viaje', horario: 'Cambio de horario' };
export const etiquetaMarca = (m) => (m.tipo === 'dolor' && m.zona ? `Dolor: ${m.zona}` : TEXTO_MARCA[m.tipo] || '');

// El lector propio: [{ tipo, zona? }] (en este orden: dolor, sueño, viaje, horario)
export function marcasDeTexto(texto) {
  const t = ` ${sinTildes(texto)} `;
  const out = [];
  if (DOLOR.test(t) && !SIN_DOLOR.test(t)) {
    const zonas = ZONAS_TXT.filter(([re]) => re.test(t)).map(([, z]) => z);
    if (zonas.length) for (const z of [...new Set(zonas)].slice(0, 3)) out.push({ tipo: 'dolor', zona: z });
    else out.push({ tipo: 'dolor' });
  }
  if (SUENO.test(t)) out.push({ tipo: 'sueno' });
  if (VIAJE.test(t)) out.push({ tipo: 'viaje' });
  if (HORARIO.test(t)) out.push({ tipo: 'horario' });
  return out;
}

export const INSTRUCCIONES_MARCAS = [
  'Lees lo que un atleta escribe a su entrenador en su revisión semanal.',
  'Contesta solo con líneas de este formato, una por cada cosa que diga que le pasa ahora, y nada más:',
  'dolor | la parte del cuerpo, tal como la dice (o ?)',
  'sueño | mal',
  'viaje | sí',
  'horario | cambio',
  'Solo lo que diga claramente. Si dice que algo ya no le pasa, no lo pongas. Si no habla de nada de eso, contesta: nada.',
].join('\n');

// La respuesta del modelo, comprobada: la zona del dolor solo si aparece en el texto
export function leerMarcasModelo(respuesta, texto) {
  const t = ` ${sinTildes(texto)} `;
  const out = [];
  for (const linea of String(respuesta || '').split(/\n+/)) {
    const m = sinTildes(linea).match(/^\W*(dolor|sueno|viaje|horario)\s*\|\s*(.*)$/);
    if (!m) continue;
    const tipo = m[1];
    if (tipo !== 'dolor') { if (!out.some((x) => x.tipo === tipo)) out.push({ tipo }); continue; }
    const dicha = m[2].replace(/[?\u00bf.\u00ab\u00bb"]/g, '').trim();
    const zona = dicha ? ZONAS_TXT.find(([re]) => re.test(` ${dicha} `) && re.test(t))?.[1] : null;
    if (!out.some((x) => x.tipo === 'dolor' && (x.zona || null) === (zona || null))) out.push(zona ? { tipo, zona } : { tipo });
  }
  const orden = ['dolor', 'sueno', 'viaje', 'horario'];
  return out.sort((a, b) => orden.indexOf(a.tipo) - orden.indexOf(b.tipo)).slice(0, 6);
}

// ---------------------------------------------------------------- el resumen de su semana

const corta = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };

// Lo que se le pasa al modelo, con lo escrito por el atleta (lo que no ha escrito él ya se ve en la revisión). null si no
// ha escrito nada esa semana. nombreZona: { rodilla: 'Rodilla' } (logica/calculos.js)
export function textoSemana(x, { nombreZona = {} } = {}) {
  if (!x) return null;
  const partes = [];
  const notas = String(x.checkin?.notas || '').trim();
  if (notas) partes.push(`Lo que escribe en su check-in: «${corta(notas, 1200)}»`);
  const mol = (x.molestias || []).filter((m) => Number(m.intensidad) > 0 && String(m.notas || '').trim());
  if (mol.length) partes.push(`Lo que escribe de sus molestias: ${mol.slice(0, 6).map((m) => `${nombreZona[m.zona] || m.zona}: «${corta(m.notas, 200)}»`).join('; ')}`);
  const ses = (x.sesiones || []).filter((s) => String(s.nota_atleta || '').trim());
  if (ses.length) partes.push(`Lo que escribe al acabar sus sesiones: ${ses.slice(0, 7).map((s) => `«${corta(s.nota_atleta, 300)}»`).join(' ')}`);
  const men = (x.mensajes || []).filter((m) => String(m.texto || '').trim());
  if (men.length) partes.push(`Sus mensajes sin leer: ${men.slice(0, 12).map((m) => `«${corta(m.texto, 400)}»`).join(' ')}`);
  if (!partes.length) return null;
  return corta(partes.join('\n'), 6000);
}

export const INSTRUCCIONES_RESUMEN = [
  'Ayudas a un entrenador a leer rápido lo que un atleta le ha escrito esta semana.',
  'Contesta solo con estas líneas y nada más:',
  'resumen: una frase corta (como mucho tres líneas «resumen:»)',
  'responder: dolor | lo que dice, en pocas palabras',
  'responder: duda | la pregunta que hace, en pocas palabras',
  'responder: viaje | lo que dice, en pocas palabras',
  'responder: otro | lo que pide, en pocas palabras',
  'Pon «responder:» solo para lo que pide una respuesta del entrenador (dolor, preguntas, viajes o cambios, peticiones). Puede no haber ninguna.',
  'Usa solo lo que está escrito: no des consejos ni diagnósticos y no añadas cifras que no estén en el texto. Escribe en español, en tercera persona.',
].join('\n');

// { resumen: [frase], responder: [{ tipo, texto }] } o null si no hay nada que valga. Las cifras del resumen tienen que
// estar en lo escrito (si no, esa frase fuera)
export function leerResumen(respuesta, texto) {
  const cifrasTexto = new Set((String(texto || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.')));
  const conCifrasDichas = (f) => (String(f).match(/\d+(?:[.,]\d+)?/g) || []).every((x) => cifrasTexto.has(x.replace(',', '.')));
  const resumen = [];
  const responder = [];
  for (const linea of String(respuesta || '').split(/\n+/)) {
    const l = linea.trim().replace(/^[-\u2022*\u00b7]\s*/, '');
    let m = l.match(/^resumen\s*:\s*(.+)$/i);
    if (m) { const f = corta(m[1], 220); if (f && conCifrasDichas(f) && resumen.length < 3) resumen.push(f); continue; }
    m = l.match(/^responder\s*:\s*(dolor|duda|viaje|otro)\s*\|\s*(.+)$/i);
    if (m) { const f = corta(m[2], 140); if (f && conCifrasDichas(f) && responder.length < 4) responder.push({ tipo: m[1].toLowerCase(), texto: f }); }
  }
  return resumen.length || responder.length ? { resumen, responder } : null;
}

export const TEXTO_RESPONDER = { dolor: 'Dolor', duda: 'Pregunta', viaje: 'Viaje o cambio', otro: 'Pide' };
