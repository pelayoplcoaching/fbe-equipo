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
  [/\bisquio(tibiales|s)?\b|\bfemoral(es)?\b/, 'isquios'], [/\bcuadriceps\b/, 'cuádriceps'], [/\bgluteos?\b|\bpiramidal(es)?\b/, 'glúteo'], [/\baductor(es)?\b/, 'aductor'],
  [/\bpecho\b|\bpectoral(es)?\b/, 'pecho'], [/\bbiceps\b/, 'bíceps'], [/\btriceps\b/, 'tríceps'], [/\bantebrazos?\b/, 'antebrazo'], [/\btendon de aquiles\b|\baquiles\b/, 'tendón de Aquiles'],
  [/\bcabeza\b/, 'cabeza'],
];

// (21/12/2026, banco de frases: test/banco-ia.test.mjs) Se lee frase a frase: «me duele la rodilla, pero el hombro ya no» es
// solo la rodilla, y «no tengo dolor», «cero molestias» o «ya se me ha pasado» no son dolor.
// Lo que es dolor por sí solo, y lo que solo lo es junto a una zona («tengo la espalda cargada», «me tira el isquio»)
const DOLOR = /\b(duelen?|duelan?|dolid[oa]s?|dolian?|dolio|dolieron|doliendo|doler|dolor(es)?|dolorid[oa]s?|molestias?|molestan?|molestaban?|molestaron|molesto|molestado|molestando|molesten?|pinchazos?|pellizcos?|pinchan?|contracturas?|contracturad[oa]s?|lesion(es)?|lesionad[oa]s?|lesione|torcid[oa]|torci|torcedura|luxad[oa]|luxacion|fisura|esguinces?|tendinitis|tendinopatia|fascitis|bursitis|rotura|sobrecargas?|sobrecargad[oa]s?|resentid[oa]s?|resenti|hecho dano|hice dano|inflamad[oa]s?|hinchad[oa]s?)\b|\btiron(es)?\b(?! de (motivacion|orejas))/;
const DOLOR_CON_ZONA = /\b(cargad[oa]s?|sobrecargo|sobrecarg(an?|ue)|tens[oa]s?|tensionad[oa]s?|tocad[oa]s?|tira|tirante|crujio|cruje|crujid[oa]|rigid[oa]s?|rigidez|fisio|guerra|matando|pillad[oa]s?|algo raro|raro|rara|(tengo|esta|estaba|siento|noto|va) (muy |bastante |un poco )?(fatal|mal|regular|floj[oa])|fastidiad[oa]s?|jodid[oa]s?)\b/;
// («he cargado más peso», «ha tocado pecho»: no es dolor)
const NO_ES = /\b(cargad[oa]s? (mas|con|de|a|hasta|la barra|el disco)|(ha|han|me ha) tocado|tocaba|tocado (hacer|entrenar)|barra cargada|dolor(es)? muscular(es)?(?=.*\bagujetas\b))\b|\bme (duele|dolio|molesta|molesto) (?!al\b)[a-z]+(ar|er|ir)\b/g;
// Quitarse el dolor: la frase no cuenta
const SIN_DOLOR = /\b(sin|cero|ningun|ninguna|nada de|ni)\b[^,;.]{0,24}\b(dolor(es)?|molestias?|lesion(es)?|contracturas?)\b|\b(ya )?no\b[^,;.]{0,30}\b(duelen?|dolid[oa]|dolio|dolia|dolor(es)?|molestias?|molestan?|molestado|resentid[oa]|lesionad[oa]|cargad[oa]|tens[oa]|sobrecargad[oa])\b|\b(dolor|molestia|molestias|contractura|lesion)\b[^,;.]{0,24}\b(ya no|desaparecid[oa]|desaparecio|se (me )?(ha|han) (ido|pasado|quitado)|se me (fue|paso|quito)|superad[oa]|curad[oa]|recuperad[oa])\b/;
// «no puedo hacer press sin molestias», «no hay día que no me duela»: sí lo es
const DOLOR_AL_REVES = /\bno (puedo|consigo|logro|soy capaz|hay)\b[^,;.]*\b(sin|no me)\b[^,;.]*\b(dolor|molestias?|duela|moleste)\b/;
const HORAS = '(?:[1-5]|un[ao]?|dos|tres|cuatro|cinco)';
const SUENO = new RegExp([
  String.raw`\b(dormido|dormi|duermo|durmiendo|duerme|dormir)\s+(muy\s+|bastante\s+|super\s+)?(mal|poco|fatal|regular|peor|a ratos)\b`, String.raw`\binsomnio\b|\bdesvel(ad[oa]|o|aba)\b|\bno hay quien duerma\b|\bno (he )?pegado? ojo\b|\bno pego ojo\b`,
  String.raw`\bno (he )?(podido )?dormi(r|do)?( nada| bien)?\b|\bno (estoy durmiendo|duermo|dormi)( nada| bien| mucho)\b`, String.raw`\bsin (poder )?dormir\b|\bcuesta (mucho )?(dormir|dormirme|conciliar|coger el sueno)\b|\bno (me|nos) dejan? dormir\b`,
  String.raw`\bme (estoy despertando|despierto|he despertado)\b[^,;.]*\b(noche|noches|veces|madrugada)\b|\bme despierto\b`, String.raw`\bdescansado (muy )?(mal|poco|fatal)\b|\bdescanso (mal|poco|fatal)\b|\bpocas horas\b|\bfalta de sueno\b`,
  String.raw`\b(sin|no (estoy|he|consigo|puedo|logro)) (descansar|descansado|descansando)( nada| bien)?\b|\bacuesto (muy )?tard`, String.raw`\b(casi no|apenas) (he dormido|dormi|duermo)\b`,
  String.raw`\b(duermo|dormido|dormi|durmiendo)\s+(solo\s+|unas\s+|apenas\s+|como\s+)*${HORAS}(?:[.,]5)?\s+horas?\b`,
].join('|'));
const SUENO_BIEN = /\bno (he dormido|duermo|estoy durmiendo|dormi) (tan |nada )?mal\b/;
const VIAJE = /\b(viajes?|viajo|viajamos|viajando|viajar|vuelo|aeropuerto|vacaciones|hotel|fuera de casa|congreso|escapada|de puente)\b|\b(estare|estoy|estaba|estuve|estaremos|me voy|me pilla) fuera\b(?! de (forma|combate|lugar|mi))/;
const VIAJE_NO = /\b(no|sin) (tengo|hay|cojo|pillo|tendre)? ?(vacaciones|viajes?)\b|\bno (viajo|viajamos|me voy de viaje)\b/g;
// (con el texto tal cual, por la mayúscula: «me voy a Asturias», «vuelvo de Roma», «no estaré en Madrid»)
const VIAJE_A = /\b(?:[Mm]e voy|[Nn]os vamos|[Mm]e marcho|[Ii]r[e\u00e9]|[Vv]uelvo|[Vv]olvemos|[Vv]olver[e\u00e9]|[Ee]stoy|[Ee]star[e\u00e9]|[Ee]staremos) (?:unos d[i\u00ed]as |el finde |esta semana )?(?:a|de|en|por|desde) (?:el |la |los |las )?[A-Z\u00c1\u00c9\u00cd\u00d3\u00da\u00d1][a-z\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1]+|\bcasa de (?:mis|sus|los) (?:padres|suegros|abuelos)\b|\bsin gimnasio\b|\b(?:a|en) (?:la (?:nieve|playa|monta[\u00f1n]a)|el pueblo)\b/;
const DIA = '(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?|fines de semana|finde)';
const HORARIO = new RegExp([
  String.raw`\b(cambio|cambios|cambiado|cambia|cambian|cambiar|cambiaron) (de |el |mi |los |del )?(horarios?|turnos?)\b|\bturno de noche\b|\bturnos\b|\bguardias?\b|\bnuevo horario\b|\bhorario nuevo\b|\bque horario\b`,
  String.raw`\btrabaj(o|ando|are|ar) (de|por las) (noches?|tardes?|mananas)\b|\b(hago|haciendo|tengo) noches\b|\b(puesto|pasado|pasan|ponen) (de|a) (noches?|tardes?|mananas)\b|\bentro a (las|trabajar)\b|\bsalgo (a las|tarde|mas tarde)\b[^,;.]*\b(curro|trabajo|trabajar)\b|\bsolo (un|dos|tres|\d) dias?\b`,
  String.raw`\bsolo (voy a poder|podre|puedo|tengo)\b[^,;.]*\b(por la (manana|tarde|noche)|dias?|${DIA})\b|\b(entrenar|entreno|ir) solo (los |las |el )?(${DIA}|por la (manana|tarde|noche)|\d dias)\b`,
].join('|'));

// (21/12/2026, «Busca en lo que te escriben») La primera zona de un texto ({ zona, re }), y si un texto la nombra
export function zonaEnTexto(texto) {
  const t = ` ${sinTildes(texto)} `;
  const z = ZONAS_TXT.find(([re]) => re.test(t));
  return z ? { re: z[0], zona: z[1] } : null;
}

export const TEXTO_MARCA = { dolor: 'Dolor', sueno: 'Duerme mal', viaje: 'Viaje', horario: 'Cambio de horario' };
export const etiquetaMarca = (m) => (m.tipo === 'dolor' && m.zona ? `Dolor: ${m.zona}` : TEXTO_MARCA[m.tipo] || '');

// El lector propio: [{ tipo, zona? }] (en este orden: dolor, sueño, viaje, horario)
const frasesDe = (t) => t.split(/[.;!?\n]+|,(?!\d)|\b(?:pero|aunque|sin embargo|eso si|en cambio)\b/).map((f) => ` ${f.replace(/\s+/g, ' ').trim()} `).filter((f) => f.trim());
export function marcasDeTexto(texto) {
  const t = ` ${sinTildes(texto)} `;
  const out = [];
  const zonas = [];
  let dolor = false;
  const nombradas = new Set();   // (las que nombra sin decir ahí que le duelan: «otra vez la rodilla, dolor al final»)
  // (NO_ES mira también lo que sigue a la coma: «dolor muscular del bueno, agujetas»)
  for (const f of frasesDe(t.replace(NO_ES, ' '))) {
    if (!DOLOR_AL_REVES.test(f) && SIN_DOLOR.test(f)) continue;
    const deEsta = ZONAS_TXT.filter(([re]) => re.test(f)).map(([, z]) => z);
    for (const z of deEsta) nombradas.add(z);
    if (!DOLOR.test(f) && !DOLOR_AL_REVES.test(f) && !(deEsta.length && DOLOR_CON_ZONA.test(f))) continue;
    dolor = true;
    zonas.push(...deEsta);
  }
  if (zonas.length) for (const z of [...new Set(zonas)].slice(0, 3)) out.push({ tipo: 'dolor', zona: z });
  else if (dolor) out.push(nombradas.size === 1 ? { tipo: 'dolor', zona: [...nombradas][0] } : { tipo: 'dolor' });
  if (SUENO.test(t.replace(SUENO_BIEN, ' '))) out.push({ tipo: 'sueno' });
  if (VIAJE.test(t.replace(VIAJE_NO, ' ')) || VIAJE_A.test(String(texto || ''))) out.push({ tipo: 'viaje' });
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
