// Leer una página de un gimnasio: sus datos estructurados, las líneas con dirección u horario y lo que diga de su material.
// De cada página se guardan solo datos sueltos (y el trocito de frase donde salen, para poder comprobarlo), nunca la página.
import { jsonLd } from './red.mjs';

const ENT = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', ordm: 'º', ordf: 'ª', ccedil: 'ç', agrave: 'à', egrave: 'è', ograve: 'ò', ndash: '–', mdash: '—', middot: '·', bull: '•' };
export const sinEntidades = (t) => String(t).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(\w+);/g, (m, k) => ENT[k] ?? ENT[k.toLowerCase()] ?? m);
export function lineas(html) {
  const t = String(html).replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|td|tr|dt|dd|section|article|address|span|a|button|label)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ');
  const out = []; let antes = '';
  for (const l of sinEntidades(t).split('\n')) { const x = l.replace(/\s+/g, ' ').trim(); if (x && x !== antes) { out.push(x); antes = x; } }
  return out;
}

// Lo que se busca: [clave, patrón]. Se queda la primera frase donde sale (90 letras alrededor)
const M = [
  ['hack', /hack[ -]?squat|\bm[aá]quina hack\b|sentadilla hack/i], ['pendulo', /p[eé]nd[uú]lum? ?(squat)?\b(?=.*squat)|pendulum squat|sentadilla p[eé]ndulo/i], ['belt', /belt[ -]?squat/i],
  ['prensa', /\bprensas?( de piernas?| inclinada| 45| horizontal| atl[eé]tica)\b|leg press/i], ['multipower', /multi-?power|m[aá]quina smith|smith machine/i], ['rack', /\b(squat |power |half )?racks?\b(?! de mancuernas)|\bjaulas?\b(?! de (futbol|f[uú]tbol|p[aá]del|bateo))|power cage/i],
  ['trapbar', /trap ?bar|barra hexagonal/i], ['safety', /safety (squat )?bar/i], ['kettlebells', /kettle ?bells?|pesas rusas/i], ['ghd', /glute[- ]ham|banco ghd|m[aá]quina ghd|ghd (machine|bench|sit)/i], ['hipthrust', /hip ?thrust(er)?|booty builder/i],
  ['legext', /leg extension|extensi[oó]n de (pierna|cu[aá]driceps)/i], ['curl', /leg curl|curl femoral|femoral (tumbado|sentado)/i], ['abductora', /abductor(a|es)?\b/i], ['aductora', /\baductor(a|es)?\b/i], ['pecdeck', /pec[- ]?deck|contractora/i],
  ['poleas', /\bpoleas?\b|\bpolitges?\b|cable cross|cross ?over/i], ['remo_t', /remo en t\b|t-?bar row/i], ['plataforma', /plataformas? (de |ol[ií]mpicas?|para )?(halterofilia|peso muerto|levantamiento|ol[ií]mpicas?)|tarimas? de halterofilia/i],
  ['peso_libre', /peso libre|pesos libres|pes(os)? lliures?|free ?weights?|(zona|sala|[aá]rea) de (pesas|peses|pes lliure)|\bpesas\b/i], ['musculacion', /musculaci[oó]n?\b|sala de fitness|sala fitness|sala de m[aá]quinas/i], ['halterofilia', /halterofilia|weightlifting|powerlifting/i], ['crossfit', /cross ?fit|cross ?training|\bbox\b.*funcional/i], ['calistenia', /calistenia/i],
];
const MARCAS = ['Technogym', 'Matrix', 'Hammer Strength', 'Life Fitness', 'Precor', 'Panatta', 'Gym80', 'Eleiko', 'Rogue', 'Nautilus', 'Cybex', 'BH Fitness', 'Salter', 'Gervasport', 'Telju', 'Bodytone', 'Atlantis', 'Arsenal Strength', 'Newtech', 'Realleader', 'Booty Builder', 'Prime Fitness', 'Watson', 'Star Trac', 'Keiser', 'Concept2', 'Ivanko', 'York Barbell', 'Ziva', 'Hoist', 'Sterling', 'DHZ', 'Impulse', 'Freemotion', 'BLK BOX', 'Ffittech', 'Nike Strength', 'Oemmebi', 'Pannata', 'Fitness Line', 'Singular Wod', 'Xenios'];
const trozo = (t, i, n) => t.slice(Math.max(0, i - 45), i + n + 55).replace(/\s+/g, ' ').trim();
export function material(ls) {
  const out = {}, t = ls.join(' · ');
  for (const [k, re] of M) { const m = re.exec(t); if (m) out[k] = trozo(t, m.index, m[0].length); }
  const marcas = MARCAS.filter((x) => new RegExp(`\\b${x.replace(/ /g, '[ -]?')}\\b`, x === 'Matrix' || x === 'Prime Fitness' || x === 'Rogue' || x === 'Watson' || x === 'Sterling' || x === 'Impulse' || x === 'Hoist' || x === 'Atlantis' || x === 'York Barbell' ? '' : 'i').test(t));
  if (marcas.length) out.marcas = marcas;
  // Mancuernas hasta cuánto: «mancuernas de 2 a 42 kg», «mancuernas hasta 50kg», «hasta 60 kg en mancuernas»
  const mk = /mancuernas?[^.·]{0,60}?(?:hasta|a|-|–)\s*(?:los\s*)?(\d{2,3})(?:[.,]5)?\s*(?:kg|kilos?)/i.exec(t) || /hasta\s*(?:los\s*)?(\d{2,3})\s*(?:kg|kilos?)[^.·]{0,30}mancuernas?/i.exec(t);
  if (mk && +mk[1] >= 10 && +mk[1] <= 100) out.mancuernas_kg = [+mk[1], trozo(t, mk.index, mk[0].length)];
  const nr = /\b(\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|diez|doce)\s+(?:\w+\s){0,2}(?:racks?|jaulas?)\b(?! de)/i.exec(t); if (nr) out.racks = trozo(t, nr.index, nr[0].length);
  const nm = /(?:m[aá]s de |\+ ?)?(\d{2,3})\s+(?:m[aá]quinas|equipos|estaciones|puestos)\b[^.·]{0,40}/i.exec(t); if (nm) out.maquinas = trozo(t, nm.index, nm[0].length);
  const m2 = [...t.matchAll(/(\d{1,2}[.,]?\d{3}|\d{3})\s?(?:m2|m²|mts?2|metros cuadrados)/gi)].map((x) => +x[1].replace(/[.,]/, '')).filter((x) => x >= 100 && x <= 30000);
  if (m2.length) out.m2 = Math.max(...m2);
  return out;
}

// Las líneas con pinta de dirección o de horario
const VIA = /\b(c\/|c\.|calle|carrer|avda|avd|av\.|avenida|avinguda|avenue|plaza|pla[cç]a|paseo|passeig|p[ºo]\.|r[uú]a|ronda|camino|cam[ií]|carretera|ctra|pol[ií]gono|c\.? ?c\.?|centro comercial|kalea|etorbidea|traves[ií]a|glorieta|urb)/i;
const HORA = /\d{1,2}[:.h]\d{0,2}\s*h?\s*(?:a|-|–|—|hasta|y)\s*(?:las\s*)?\d{1,2}[:.h]?\d{0,2}|24\s?(?:h|horas)|24\/7/i;
// «Lu a Vi: 6:00 AM - 12:00 AM» → «Lunes a viernes: 6:00 - 24:00»
const DIAS = [[/\blu\s*a\s*vi\b/i, 'Lunes a viernes'], [/\blu\s*a\s*do\b/i, 'Lunes a domingo'], [/\bsa\s*(&|y)\s*do\b/i, 'Sábados y domingos']];
const a24 = (l) => (/\d\s*[ap]\.?m\b/i.test(l) ? DIAS.reduce((s, [re, d]) => s.replace(re, d), l)
  .replace(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?/gi, (_, h, m, x) => `${(Number(h) % 12) + (/p/i.test(x) ? 12 : 0)}:${m || '00'}`).replace(/([-–—]\s*)0:00/g, (_, a) => `${a}24:00`) : l);
export function pistas(ls, max = 40) {
  const out = [];
  ls.map(a24).forEach((l, i) => {
    if (l.length > 220) return;
    const dir = (/\b\d{5}\b/.test(l) && /[a-z]{3}/i.test(l)) || (VIA.test(l) && /\d|s\/n/i.test(l)), hor = HORA.test(l), dia = /\b(lunes|l-v|lu ?- ?vi|s[aá]bados?|domingos?|festivos?|dilluns|dissabte)\b/i.test(l);
    if (dir || hor || (dia && l.length < 60)) out.push(`${dir ? 'D' : hor ? 'H' : 'd'} ${i} ${l.slice(0, 180)}`);
  });
  return out.slice(0, max);
}

// Lo que la página dice de sí misma si el club aún no ha abierto (o ha cerrado): quien une decide cuál vale en cada cadena
const SINABRIR = /venta de preapertura|en preapertura|oferta de preapertura|llegaremos pronto|apertura prevista|en proyecto|pr[oó]xima apertura|pr[oó]ximamente|promoci[oó]n de lanzamiento|primero en enterarte|abrimos pronto|cerrado (temporal|definitiva)mente|cierre (temporal|definitivo)/i;
export const avisos = (ls) => [...new Set(ls.filter((l) => l.length < 200 && SINABRIR.test(l)))].slice(0, 6).map((l) => l.slice(0, 160));

// La ficha de un negocio en los datos estructurados (la primera con dirección)
const TIPOS = /ExerciseGym|HealthClub|SportsActivityLocation|SportsClub|LocalBusiness|GymAndHealthClub|Place\b/;
export function fichaLd(html) {
  for (const x of jsonLd(html)) {
    const tipo = [].concat(x?.['@type'] || []).join(' '); if (!TIPOS.test(tipo) || !x.address) continue;
    const a = [].concat(x.address)[0] || {}, g = [].concat(x.geo || [])[0] || {};
    return { nombre: sinEntidades(x.name || ''), dir: typeof a === 'string' ? a : a.streetAddress, cp: a.postalCode, ciudad: a.addressLocality, region: a.addressRegion, pais: typeof a.addressCountry === 'object' ? a.addressCountry?.name : a.addressCountry,
      lat: Number(g.latitude) || null, lon: Number(g.longitude) || null, horario: x.openingHoursSpecification || x.openingHours || null, servicios: [].concat(x.amenityFeature || []).filter((f) => f && f.value !== false && f.value !== 'False').map((f) => f.name).filter(Boolean).slice(0, 40), url: x.url };
  }
  return null;
}
// Los títulos de la página (las zonas de cada club suelen ir ahí) y las frases que hablan de material
export const titulares = (html, max = 70) => [...new Set([...String(html).replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => sinEntidades(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 90))].slice(0, max);
const CONCRETO = M.filter(([k]) => !['musculacion', 'crossfit', 'peso_libre', 'calistenia'].includes(k)).map(([, re]) => re).concat([/mancuernas?/i, /\bbarras? ol[ií]mpicas?|barra y discos|discos ol[ií]mpicos/i]);
export const frases = (ls, max = 14) => [...new Set(ls.filter((l) => l.length < 600 && CONCRETO.some((re) => re.test(l))))].slice(0, max).map((l) => l.slice(0, 320));

// De qué va la web: cuántas veces habla de gimnasio y cuántas de otra cosa, y si dice que ha cerrado
export function deQueVa(ls) {
  const t = ls.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), n = (re) => (t.match(re) || []).length;
  return { gym: n(/\bgimnas(io|ios)?\b|\bgyms?\b|\bfitness\b|musculacio|crossfit|\bcross training|entrenamiento de fuerza|entrenament de forca|\bpesas\b|sala de maquinas|personal train|entrenamiento personal|entrenament personal/g), otro: n(/\byoga\b|\bpilates\b|\bpadel\b|\btenis\b|\bdanza\b|\bbaile\b|karate|taekwondo|judo|jiu.?jitsu|\bboxeo\b|natacion|escalada|\bgolf\b|futbol|hotel|restaurante|fisioterapia|caballo|surf/g), fuerza: n(/musculacio|\bpesas\b|peso libre|pes lliure|sala de maquinas|\bfuerza\b|\bforca\b|mancuernas|barra olimpica|\bracks?\b/g), cerrado: /cerrad[oa] (permanente|definitiva)mente|hemos cerrado|cese de (la )?actividad|dominio (esta )?en venta|domain (is )?for sale|buy this domain/.test(t) || undefined };
}
export const titulo = (html) => sinEntidades(/<title[^>]*>([^<]*)/i.exec(html)?.[1] || '').trim().slice(0, 160);
