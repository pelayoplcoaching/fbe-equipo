// Junta todas las fuentes en un solo directorio: la web de cada cadena manda sobre All the Places, este sobre OpenStreetMap y este sobre
// Overture. Quita lo que no es un gimnasio, une las fichas repetidas (cerca y con nombre parecido) y sitúa cada una en su municipio.
//   GEO=<es-atlas/es> node scripts/gimnasios/unir.mjs <datos> <salida web/gimnasios> [--webs]
// --webs: solo escribe <datos>/webs-pendientes.json, la lista de webs de gimnasios sueltos que leer
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { norm, municipioDe, municipioLlamado, provinciaDeCP, PROVINCIAS, MUNICIPIOS } from './geo.mjs';
import { MARCAS, PORCLAVE, AHORA, marcaDe, hostDe } from './marcas.mjs';
import { deLd, deTexto } from './horarios.mjs';
import { sinEntidades } from './leer.mjs';
const [datos, salida, ...ops] = process.argv.slice(2);
const lee = (f, si = null) => (existsSync(`${datos}/${f}`) ? JSON.parse(readFileSync(`${datos}/${f}`, 'utf8')) : si);
const cuenta = {}; const suma = (k, n = 1) => { cuenta[k] = (cuenta[k] || 0) + n; };

// ---------- Limpiar textos ----------
const MINUS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a', 'al', 'i', 'les', 'dels', 'd', 'l', 'da', 'do', 'das', 'dos']);
const SIGLAS = /^(CEM|CDM|CF|CD|PMD|II|III|IV|VI|VII|XXI|UD|SL|BH|GHD|OCR|HIIT|EMS|24H|[A-Z]\d|\d[A-Z]+|TRX|WOD|BCN|MMA|DIR|BDIR|CTC|C\.C\.|CC|S\/N|KM|N-\d+|A-\d+)$/i;
export function titular(t) {   // «GIMNASIO LA NAVE DE MÓSTOLES» → «Gimnasio la Nave de Móstoles»; lo que ya va bien escrito no se toca
  const s = String(t || '').replace(/\s+/g, ' ').trim(); const letras = s.replace(/[^\p{L}]/gu, '');
  const gritos = letras.length > 5 && letras === letras.toUpperCase(), susurro = letras === letras.toLowerCase();
  if (!gritos && !susurro) return s;
  return s.split(' ').map((w, i) => { const l = w.toLowerCase(); if (gritos && (SIGLAS.test(w) || (w.length <= 3 && !/[AEIOUÁÉÍÓÚ]/.test(w)))) return w; if (i && MINUS.has(l)) return l; return l.replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase()).replace(/([-'’./(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()); }).join(' ');
}
// Lo que algunos ponen detrás del nombre para salir en los buscadores («… - Centro de entrenamiento personal y grupos reducidos») y los nombres larguísimos
const sinCola = (s) => { const m = /^(.{4,}?)\s*(?:\s[-–—]\s|:\s|\s\/\s|\.\s(?=clases))\s*(.*)$/i.exec(s); if (m && /\b(centro|gimnasio|entrenamiento|entrenador|box|club|clases|estudio|preparaci[oó]n|grupos|personal|crossfit|te ense|fitness|gimn[aà]s|ex )/i.test(m[2]) && m[2].length > 8 && !/^(centro|gimnasio|club|box|crossfit|estudio|fitness|gym)$/i.test(m[1].trim())) s = m[1]; return s.length > 62 ? s.slice(0, 63).replace(/\s+\S*$/, '').replace(/[\s,–-]+$|\s(de|del|la|el|y|en)$/g, '') : s; };
const limpiaNombre = (s) => sinCola(limpiaNombre0(s));
const limpiaNombre0 = (s) => sinMayus(titular(sinEntidades(s || '').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F®™©]/gu, '').replace(/\s*[|•·]\s*.*$/, '').replace(/\s*[-–,]\s*(gimnasio|gym|entrenamiento personal|entrenador personal)\b.*$/i, (m, _, i) => (i > 3 ? '' : m)).replace(/,?\s*S\.?\s?L\.?(U\.?)?$/i, '')).replace(/^["'“«\s]+|["'”»\s.,-]+$/g, '').replace(/^([^"“”]*)["“”]([^"“”]*)$/, '$1$2').trim());
const sinMayus = (s) => s.replace(/(\S) (De|Del|De La|De Los|De Las|En|Y|E) (?=\S)/g, (_, a, b) => `${a} ${b.toLowerCase()} `);
const VIAS = [[/^(calle|c\/|c\.|cl\.?|c)\s+(?=\S)/i, 'Calle '], [/^c\/\s*/i, 'Calle '], [/^(avenida|avda\.?|avd\.?|av\.?|avdª)\s+(?=\S)/i, 'Avenida '], [/^(plaza|pza\.?|plz\.?|pl\.)\s+/i, 'Plaza '], [/^(paseo|pº|p\.º|pso\.?)\s+/i, 'Paseo '], [/^(carretera|ctra\.?|crta\.?)\s+/i, 'Carretera '], [/^(pol[ií]gono(?: industrial)?|pol\.? ?ind\.?|p\.i\.)\s+/i, 'Polígono ']];
export function limpiaDir(d, cp, ciudad) {
  let s = sinEntidades(String(d || '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (!s) return '';
  if (cp) s = s.replace(new RegExp(`[,\\s-]*\\b${cp}\\b.*$`), '');
  s = s.replace(/[,\s-]*\b\d{5}\b.*$/, ''); if (ciudad) { const i = norm(s).lastIndexOf(norm(ciudad)); if (i > 8 && i + norm(ciudad).length >= norm(s).length) s = s.replace(new RegExp(`[,\\s-]*${ciudad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), ''); }
  s = titular(s); for (const [re, v] of VIAS) if (re.test(s)) { s = s.replace(re, v); break; }
  s = s.replace(/\\n[\s\S]*$|https?:.*$/i, '').replace(/[\s,·|-]*(tel[eé]?f?o?n?o?\.?:?\s*)?(\+?34[\s.-]?)?[6789]\d{2}[\s.-]?(\d{3}[\s.-]?\d{3}|\d{2}[\s.-]?\d{2}[\s.-]?\d{2})\b.*$/i, '').replace(/\s*\([^)]*$/, '');   // un teléfono o una dirección web metidos en la calle
  if (!/\p{L}{3}/u.test(s) || /\b(es un|ocupa|cuenta con|podr[aá]s|consulta)\b/i.test(s)) return '';   // un número suelto, o una frase
  if (/^(espana|spain)$/.test(norm(s)) || (ciudad && norm(s) === norm(ciudad))) return '';
  return s.replace(/\s*,\s*,+/g, ',').replace(/\s+,/g, ',').replace(/^[\s,.-]+|[\s,.-]+$/g, '').replace(/^(\p{Ll})/u, (m) => m.toUpperCase()).replace(/^(.{0,80})(?:\s.*|$)/s, '$1').replace(/[\s,(-]+$/, '').slice(0, 80);
}
const cpBueno = (c) => { const m = /\b(\d{4,5})\b/.exec(String(c || '')); const x = m ? m[1].padStart(5, '0') : ''; return provinciaDeCP(x) ? x : ''; };

// ---------- Qué es ----------
const SI = /\bgyms?\b|\bgim\b|gimnas(?!ia)|ximnasi|\bgym|gym\b|fitness|\bfit\b|\w{3,}fit\b|\bfit[a-z]{3,}|cross ?(fit|box|training)|musculaci|musculo|\bmuscle|power ?lift|halterof|weightlift|strength|\bstrong|barbell|\bbox\b|\bwod\b|calisten|street workout|body ?(build|factory|shape|center|zone)|fuerza\b|\biron\b|hierro|entrena(mi|t|\b)|\btraining\b|workout|wellness|sport ?(center|club|centre)|sporting club|centro deportivo|centre esportiu|club esportiu|athletic|\bhealth club\b|kiroldegi|\bgimnasi/;
const FUERTE = /\bgyms?\b|gimnas(io|\b|i\b)|ximnasio|fitness|cross ?fit|musculaci|power ?lift|halterof|weightlift|strength|barbell|bodybuild/;
const NO = /\byoga\b|pilates|\bpadel\b|\btenis\b|\btennis\b|hipic|ecuestre|equitaci|caball|\bdanza\b|\bdansa\b|\bbaile|\bball\b|\bdance|\bballet\b|flamenco|\bzumba\b|karate|\bjudo\b|taekwondo|jiu ?jitsu|\bbjj\b|\bmma\b|muay|kick ?box|aikido|kung ?fu|capoeira|krav|artes marciales|arts marcials|\bboxeo\b|\bboxing\b|\bboxa\b|fitbox|\besgrima|escalada|climb|rocodromo|boulder|bulder|\bnatacio|\bnatacion|swim|piscina|\bsurf|buceo|diving|nautic|\bvela\b|remo\b|kayak|ciclis|bike|bici|\bmtb\b|futbol|football|\bsoccer|\bgolf\b|baloncesto|basket|voley|volei|balonmano|handbol|rugby|hockey|patin|skate|ritmica|gimnasia (?!en)|gimnastica(?! i)|acrobac|trampol|circo\b|\bpole\b|aerial|aereo|tiro\b|\barco\b|\bcaza\b|pesca|ajedrez|petanca|bolos|bolera|motor|kart|federaci|asociaci|associaci|ayuntam|ajuntam|concejal|patronato|\bfisio|clinic|osteopat|quiroprac|nutrici|dietet|suplement|farmac|tienda|store\b|decathlon|druni|restaurant|\bbar\b|cafeter|hotel|hostal|apartament|camping|colegio|escola\b|escuela|instituto|\bies\b|ceip|academia|universidad|parque|jardin|mirador|playa|puerto|sierra|ermita|museo|teatro|biblioteca|civic|cultural|social|juvenil|infantil|fronton|estadio|estadi\b|\bpista|\bcampo\b|\bcamp\b|velodromo|plaza de toros|viajes|travel|\brun(ner|ning)?\b|triatl|triathl|atletismo|senderis|montan|aventura|paintball|escape|estetic|beauty|peluquer|\bspa\b|masaj|terapia|therapy|inmobil|electric|abogad|psicolog|electroestim|\bems\b/;
const PERSONA = /^(entrenador|entrenadora|personal trainer|coach|preparador|monitor)\b|\b(entrenador|entrenadora) personal\b|\bpersonal trainer\b|\bcoach\b/;
const POLI = /polideport|poliesport|pabell|pavell|complejo|complex|ciudad deport|instalacion|centro deportivo|centre esportiu|\bcem\b|\bcdm\b|municipal|kiroldegi|\budal\b|parque deport|piscin/;
const BOX = /cross ?fit|cross ?box|\bbox\b|\bwod\b|functional|funcional|cross ?training/;
const ESTUDIO = /entrenamiento personal|entrenament personal|personal train|personal studio|\bestudio\b|\bstudio\b|\bsano\b|\bpt\b/;
export const tipoDe = (n) => (BOX.test(n) ? 'box' : POLI.test(n) ? 'polideportivo' : ESTUDIO.test(n) ? 'estudio' : 'gimnasio');
// si / duda (el nombre no lo dice) / no
export function esGimnasio(n, { etiqueta = false } = {}) {
  if (!n || n.length < 2) return 'no';
  if (/gimnasia (ritmica|artistica)|club de gimnasia|escuela de gimnasia|parque infantil|al aire libre|outdoor|beach gym|gimnasio del colegio|calistenia (parque|park)|parque de calistenia/.test(n)) return 'no';
  if (FUERTE.test(n)) return /\bclub (de )?gimnas(ia|tica)\b/.test(n) ? 'no' : PERSONA.test(n) && !/gimnas|gym/.test(n) ? 'no' : 'si';
  if (NO.test(n) || PERSONA.test(n)) return 'no';
  if (/pabell|pavell/.test(n)) return 'no';
  if (POLI.test(n)) return 'si';
  return SI.test(n) || etiqueta ? 'si' : 'duda';
}

// ---------- Leer las fuentes ----------
const F = [];   // { fuente, orden, nombre, cadena, dir, cp, ciudad, lat, lon, h, web, conf, pub (lo que publica del material), propia }
const esES = (lat, lon) => (lat >= 35 && lat <= 44.2 && lon >= -9.6 && lon <= 4.6) || (lat >= 27.4 && lat <= 29.6 && lon >= -18.4 && lon <= -13.2);
const mete = (x) => { x.lat = Number(x.lat) || null; x.lon = Number(x.lon) || null; if (x.lat && !esES(x.lat, x.lon)) { x.lat = null; x.lon = null; } F.push(x); };
const nombreDe = {
  basicfit: (x) => x.titulo.replace(/^Gimnasio\s+/i, ''),
  fitnesspark: (x) => (x.ld?.nombre || x.titulo.split('|')[0]).replace(/\s*[–-]\s*/g, ' ').replace(/^(?!Fitness ?Park)/i, 'Fitness Park '), vivagym: (x) => x.ld?.nombre || '', anytime: (x) => (x.ld?.nombre || '').replace(/^(Anytime Fitness )Gimnasio /i, '$1'),
  dir: (x) => x.ld?.nombre || '', beone: (x) => x.ld?.nombre || '', areafit: (x) => { const t = x.titulo.split('|').map((s) => s.trim()); const s = t.find((y) => /^areafit\s+\S/i.test(y)); return s || `Areafit ${t[0].replace(/^gimnasio en\s+/i, '')}`; },
  forus: (x) => { const s = /Forus\s+([^|,]+?)(?:\s+en\s+.*|\s+-\s+.*|\s*[|,].*)?$/i.exec(x.titulo)?.[1] || ''; const d = /^https?:\/\/([a-z0-9]+)\.forus/.exec(x.u)?.[1] || ''; return /bienestar|blog|fundaci|deporte para/i.test(x.titulo) || !d ? '' : `Forus ${(s && !/^deportivo/i.test(s) ? s.replace(/^[–-]\s*Madrid\s*/, '') : FORUS[d]) || titular(d)}`; },
  metropolitan: (x) => (/\/club\/niza\//.test(x.u) ? '' : `Metropolitan ${x.titulo.split(' - ')[0]}`), supera: (x) => { if (/golf/i.test(x.titulo)) return ''; const s = x.titulo.split(/\s+-\s+|\s*\|\s*/)[0].replace(/\b(Centro|Complejo) (de Deporte y Ocio|Deportivo|Polideportivo)\b/gi, ' ').replace(/\b(Municipal|de Supera|Supera)\b/gi, ' ').replace(/\s+/g, ' ').trim(), m = /^(.*?)\s*\ben\s+(.+)$/i.exec(s); return `Supera ${m ? m[1] || m[2] : s}`.trim(); },
  gofit: (x) => x.titulo.replace(/^Gimnasio\s+/i, '').replace(/\s+-\s+.*$/, '').replace(/^GO ?fit/i, 'GO fit'),
  dreamfit: (x) => x.titulo.split('|')[0].replace(/^Gimnasio (en )?/i, 'Dreamfit ').trim(), planetfitness: (x) => `Planet Fitness ${x.titulo.split(',')[0]}`,
  // (las de «gimnasios en Madrid» y «en Girona» son la lista de los de allí)
  o2: (x) => { const t = x.titulo.split(/[|·]/)[0].replace(/\s+-\s+.*$/, '').trim(); return /^gimnasios en/i.test(t) ? '' : `O2 Centro Wellness ${t.replace(/^O2 Centro Wellness\s*/i, '').replace(/^Gimnasio\s+(en\s+)?/i, '').replace(/\s+con piscina.*$/i, '')}`; }, altafit: (x) => x.titulo.split(/[|]/)[0].replace(/^(Gimnasio|Gym)\s+(en\s+)?/i, 'Altafit '),
};
const FORUS = { candrago: 'Can Dragó', canarimon: "Ca n'Arimon", lescorts: 'Les Corts', picornell: 'Picornell', sardenya: 'Sardenya', gijon: 'Gijón', cadiz: 'Cádiz', cordoba: 'Córdoba', antonioprieto: 'Antonio Prieto', jaen: 'Jaén', condeguadalhorce: 'Conde Guadalhorce', laflota: 'La Flota', baltavida: 'Baltavida', sardineira: 'Sardiñeira' };
// La ciudad: la que va detrás del código postal («03293 Elche, Alicante»); si no hay, la de la dirección de la página o la del título
const sinPrefijo = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const trasCp = (s) => (/\b\d{5}\b\)?[\s,–-]*([^,(|\d]{3,45})/.exec(s || '')?.[1] || '').replace(/\s+[-–].*$/, '').trim();
const ciudadDeUrl = { metropolitan: (x) => (/\/club\/([^/]+)\//.exec(x.u)?.[1] || '').replace(/-/g, ' ') };
const empieza = (s) => { const w = s.trim().split(/\s+/); for (let n = Math.min(w.length, 7); n; n--) if (municipioLlamado(w.slice(0, n).join(' '))) return w.slice(0, n).join(' '); return ''; };
const acaba = (s) => { const w = String(s || '').replace(/[.,]\s*$/, '').trim().split(/\s+/); for (let i = Math.max(1, w.length - 7); i < w.length; i++) if (municipioLlamado(w.slice(i).join(' '))) return w.slice(i).join(' '); return ''; };
const ciudadDeTitulo = (s) => { for (const m of String(s || '').matchAll(/\b(?:en|de|supera|gofit)\s+(?=([^|,·-]+))/gi)) { const c = empieza(m[1]); if (c) return c; } return ''; };
const AMANO = JSON.parse(readFileSync(new URL('./a-mano.json', import.meta.url), 'utf8'));
const SIN_ABRIR = { planetfitness: /venta de preapertura|llegaremos pronto/i, gofit: /promoci[oó]n de lanzamiento|primero en enterarte/i, fitnesspark: /en preapertura|oferta de preapertura/i, forus: /pr[oó]xima apertura/i };
const apuntaSinAbrir = (k, x, nombre) => { sinAbrir.push({ cadena: k, lat: Number(x.ld?.lat || x.coord?.[0]) || null, lon: Number(x.ld?.lon || x.coord?.[1]) || null, web: x.u, nombre }); suma('próxima apertura'); };
const sinAbrir = [];   // los que la cadena anuncia y aún no han abierto: si otra fuente trae el mismo, tampoco entra
const PROX = /pr[oó]xima(mente)?[- ]?apertura|proxima-apertura|preapertura|pr[oó]ximamente/i;
for (const m of MARCAS.filter((y) => y.propia)) {
  const xs = lee(`cadenas/${m.k}.json`, []); let n = 0;
  // (la dirección de la central sale en el pie de todas las páginas: no es la de ningún club)
  const pie = new Map(); for (const x of xs) for (const p of new Set((x.pistas || []).map((q) => q.replace(/^\S \d+ /, '')))) pie.set(p, (pie.get(p) || 0) + 1);
  for (const x of xs) if (x.pistas) x.pistas = x.pistas.filter((p) => pie.get(p.replace(/^\S \d+ /, '')) < Math.max(4, xs.length * 0.25) || /^d/.test(p) || (/^H/.test(p) && !/24\/7|24 h/i.test(p)));
  // (GO fit repite la ficha de un club en otros: un punto o una calle que salen en dos páginas no valen para ninguna)
  const veces = new Map(), cuentaV = (k) => k && veces.set(k, (veces.get(k) || 0) + 1), punto = (y) => (y ? String(y) : '');
  for (const x of xs) { cuentaV(punto(x.coord)); cuentaV(x.ld?.lat ? `ld ${x.ld.lat},${x.ld.lon}` : ''); cuentaV(x.ld?.dir ? `d ${x.ld.dir}` : ''); }
  for (const x of xs) { if (x.coord && veces.get(punto(x.coord)) > 1) x.coord = null; if (x.ld && (veces.get(`ld ${x.ld.lat},${x.ld.lon}`) > 1 || (x.ld.dir && veces.get(`d ${x.ld.dir}`) > 1))) x.ld = { ...x.ld, dir: null, cp: null, ciudad: '', lat: null, lon: null }; }
  for (const x of xs) {
    if (!x.titulo || !nombreDe[m.k]) continue;
    // (sus páginas de antes llevan a la de VivaGym: si está en la lista de VivaGym, ya entró; los de Pamplona solo salen por aquí)
    if (m.k === 'altafit' && /vivagym/.test(x.u)) { if (F.some((g) => g.cadena === 'vivagym' && sinPrefijo(g.web) === sinPrefijo(x.u)) || !x.ld?.nombre) { suma('Altafit que ya es VivaGym'); continue; } mete({ fuente: 'web', orden: 0, propia: true, cadena: 'vivagym', nombre: x.ld.nombre, dir: x.ld.dir, cp: cpBueno(x.ld.cp), ciudad: x.ld.ciudad || '', lat: x.ld.lat, lon: x.ld.lon, h: deLd(x.ld.horario) || deTexto(x.pistas.filter((p) => p[0] !== 'D').map((p) => p.replace(/^[Hd] \d+ /, ''))), web: x.u, conf: 1, pub: x.material, servicios: x.servicios }); suma('VivaGym que era Altafit'); continue; }
    if (AMANO[m.k]?.paginas) {   // la cadena que da sus direcciones en otra página
      const y = AMANO[m.k].paginas.find(([u]) => x.u.includes(u)); if (!y) { suma('próxima apertura'); continue; }
      const [, nombre, dir, ciudad] = y; mete({ fuente: 'web', orden: 0, propia: true, cadena: m.k, nombre, dir, cp: '', ciudad, h: deTexto(x.pistas.filter((p) => p[0] !== 'D').map((p) => p.replace(/^[Hd] \d+ /, ''))), web: x.u, conf: 1, pub: x.material, servicios: x.servicios }); n += 1; continue;
    }
    const nombre = nombreDe[m.k](x).trim(), dirs = x.pistas.filter((p) => p[0] === 'D').map((p) => p.replace(/^D \d+ /, ''));
    const conCp = dirs.find((d) => /\b\d{5}\b/.test(d)); const ciudad = x.ld?.ciudad || trasCp(conCp) || ciudadDeUrl[m.k]?.(x) || acaba(dirs[0]) || ciudadDeTitulo(x.titulo); let dir = x.ld?.dir, cp = cpBueno(x.ld?.cp) || cpBueno(conCp);
    if (!nombre || !(cp || x.coord || x.ld?.lat || (dirs.length && ciudad) || (ciudad && x.pistas.some((p) => p[0] === 'H')))) { suma('cadena sin dirección'); continue; }
    // (Fitness Park pone los clubes «en proyecto» con su página y todo: los abiertos se distinguen en que llevan el horario de cada día. Y sus páginas de zona, «Gimnasio(s) en Madrid», no son un club)
    if (m.k === 'fitnesspark' && !x.ld) { suma('página de zona'); continue; }
    if (SIN_ABRIR[m.k]?.test((x.avisos || []).join(' | '))) { apuntaSinAbrir(m.k, x, nombre); continue; }
    if (PROX.test(`${x.u} ${x.titulo} ${x.ld?.nombre || ''}`) || (m.k === 'fitnesspark' && !x.pistas.some((p) => /^H \d+ Lunes/.test(p)))) { apuntaSinAbrir(m.k, x, nombre); continue; }
    if (!dir) { const i = x.pistas.findIndex((p) => p[0] === 'D' && /\b\d{5}\b/.test(p)); dir = conCp && /[a-z]{4}/i.test(conCp.replace(/\b\d{5}\b.*$/, '')) ? conCp : i > 0 && x.pistas[i - 1][0] === 'D' ? x.pistas[i - 1].replace(/^D \d+ /, '') : dirs[0]; }
    const hs = x.pistas.filter((p) => p[0] !== 'D').map((p) => p.replace(/^[Hd] \d+ /, ''));
    mete({ fuente: 'web', orden: 0, propia: true, cadena: m.k, nombre, dir, cp, ciudad, lat: x.ld?.lat || x.coord?.[0], lon: x.ld?.lon || x.coord?.[1], h: deLd(x.ld?.horario) || deTexto(hs), web: x.u, conf: 1, pub: x.material, servicios: x.servicios });
    n += 1;
  }
  cuenta[`web ${m.k}`] = n;
}
for (const [k, c] of Object.entries(AMANO)) if (c.clubes) { for (const [nombre, dir, cp, ciudad, web] of c.clubes) mete({ fuente: 'web', orden: 0, propia: true, cadena: k, nombre, dir, cp, ciudad, h: null, web, conf: 1, pub: {} }); cuenta[`web ${k}`] = (c.paginas ? cuenta[`web ${k}`] : 0) + c.clubes.length; }
for (const f of readdirSync(`${datos}/abiertos`).filter((x) => /^atp-/.test(x))) for (const x of lee(`abiertos/${f}`, [])) {
  const c = x._c || [], nombre = x.branch && !norm(x.branch).startsWith(norm(x.brand)) ? `${x.brand || x.name} ${x.branch}` : x.branch || (norm(x.name).includes(norm(x.brand)) ? x.name : `${x.brand} ${x.name}`);
  mete({ fuente: 'atp', orden: 1, cadena: marcaDe(x.name, x.website, x.brand), nombre, dir: x['addr:street_address'] || x['addr:full'], cp: cpBueno(x['addr:postcode'] || x['addr:full']), ciudad: x['addr:city'] || '', lat: c[1], lon: c[0], h: x.opening_hours, web: x.website, conf: 1 });
}
for (const [f, poli] of [['osm-gimnasios', false], ['osm-polideportivos', true]]) for (const x of lee(`abiertos/${f}.json`, [])) {
  const t = x.tags || {}; if (x.center) Object.assign(x, x.center); if (!t.name || t.access === 'private' && !/gym|gimnas|fitness/i.test(t.name)) continue;
  const sp = String(t.sport || ''); if (poli && !/fitness|gym|weight|crossfit/.test(sp) && !/gimnas(io|\b)|\bgym\b|fitness/.test(norm(t.name))) continue;
  if (!poli && sp && !/fitness|gym|weight|crossfit|multi|bodybuild|cross|exercise|swim/.test(sp)) { suma('osm otro deporte'); continue; }
  mete({ fuente: 'osm', orden: 2, cadena: marcaDe(t.name, t.website || t['contact:website'], t.brand), nombre: t.name, dir: [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(', ') || t['addr:full'], cp: cpBueno(t['addr:postcode']), ciudad: t['addr:city'] || '', lat: x.lat, lon: x.lon, h: t.opening_hours, web: t.website || t['contact:website'] || t.url, conf: 1, etiqueta: true, poli });
}
const CAT = { gym: 2, boxing_gym: 0, fitness_trainer: 1, sport_or_fitness_facility: 1, sports_complex: 1, sports_and_recreation: 0, sport_or_recreation_club: 0, gymnastics_center: 0 };
const cerrados = [];
for (const x of lee('abiertos/overture.json', [])) {
  const cat = x.taxonomy?.primary; if (!(cat in CAT)) continue;
  const a = x.addresses?.[0] || {}, web = (x.websites || []).find((u) => !/facebook|instagram|twitter|youtu|tiktok|linktr|bit\.ly|goo\.gl|google\.|wa\.me|wa\.link|whatsapp|forms\.gle/i.test(u)) || null;
  const n = norm(x.names);
  if (x.operating_status === 'permanently_closed') { cerrados.push({ n, lat: x.lat, lon: x.lon }); continue; }
  if (CAT[cat] < 2 && !FUERTE.test(n)) continue;
  mete({ fuente: 'overture', orden: 3, id: x.id, cadena: marcaDe(x.names, web, x.brand), nombre: x.names, dir: a.freeform, cp: cpBueno(a.postcode), ciudad: a.locality || '', lat: x.lat, lon: x.lon, h: null, web, conf: x.confidence || 0, varias: x.sources.filter((s) => s !== 'Overture').length, redes: !!x.socials });
}
// Synergym no deja leer su web, pero sí publica la lista de clubes (mapa del sitio): cada uno que no traiga otra fuente entra con su nombre y su ciudad
const DE_SYN = lee('explorar/synergym.json', { urls: [] }), SYN = [...new Set([...JSON.stringify(DE_SYN).matchAll(/synergym\.es\/gimnasios\/([a-z0-9-]+)\//g)].map((m) => m[1]))].filter((s) => s !== 'preapertura');
suma('leídas', F.length);

// ---------- Cribar ----------
const buenas = [];
for (const x of F) {
  const n = norm(x.nombre);
  if (!x.propia) {
    const e = x.cadena ? (x.cadena !== 'mcfit' && NO.test(n) && !FUERTE.test(n) && !PORCLAVE[x.cadena].re.test(n) ? 'no' : 'si') : esGimnasio(n, { etiqueta: x.etiqueta });
    if (e === 'no') { suma(`criba ${x.fuente}`); continue; }
    // (poca confianza suele ser que es nuevo o que ha cerrado: decide su web)
    x.floja = x.fuente === 'overture' && x.conf < (x.varias > 1 ? 0.3 : 0.45); if (x.floja && !x.web) { suma('poca confianza y sin web'); continue; }
    x.duda = e === 'duda' || x.floja;
    if (x.duda && !x.web) { suma('sin señal ni web'); continue; }
  }
  x.nombre = limpiaNombre(x.nombre); x.n = norm(x.nombre); if (x.n.length < 2) continue;
  if (/ @ /.test(x.nombre)) { suma('de un hotel o un barco'); continue; }
  if (!x.propia && (/^(el |la |sala de |zona )?(gimnasio|gym|gim|gimnas|fitness|gimnasi|musculacion|pesas|box|crossfit|centro deportivo|polideportivo|club deportivo|sport|sports|fitness center|sala fitness|gimnasio privado)$/.test(x.n) || /cerrado|closed|^c (de )?\w.* n? ?\d/.test(x.n))) { suma('nombre vacío'); continue; }
  if (/^(gimnasio|polideportivo|pabellon polideportivo|centro deportivo|complejo deportivo) municipal$/.test(x.n)) x.generico = true;
  buenas.push(x);
}

// ---------- Situar ----------
// El municipio de cada código postal, según los que traen los dos (el más repetido)
const votos = new Map(); for (const x of buenas) if (x.lat && x.cp && !x.propia) { const m = municipioDe(x.lon, x.lat); if (m && m.prov === provinciaDeCP(x.cp)) { if (!votos.has(x.cp)) votos.set(x.cp, new Map()); const v = votos.get(x.cp); v.set(m, (v.get(m) || 0) + 1); } }
const municipioDeCP = (cp, claro = false) => { const v = votos.get(cp); if (!v) return null; const [[m, n]] = [...v].sort((a, b) => b[1] - a[1]), t = [...v.values()].reduce((a, b) => a + b, 0); return !claro || (n > 2 && n / t >= 0.7) ? m : null; };
for (const x of buenas) {
  if (x.lat) { const m = municipioDe(x.lon, x.lat); x.mun = m; }
  if (!x.mun || (x.propia && x.cp && provinciaDeCP(x.cp) !== x.mun.prov)) {
    // (la web de la cadena puede traer mal el punto: si no casa con su código postal, vale el nombre)
    const p = provinciaDeCP(x.cp), m = (x.propia ? municipioDeCP(x.cp, true) : null) || municipioLlamado(x.ciudad, p) || (x.propia ? municipioDeCP(x.cp) : null) || (x.propia && p ? MUNICIPIOS.filter((y) => y.prov === p).map((y) => [y, ` ${norm([x.nombre, x.dir, x.ciudad, x.web].join(' '))} `.lastIndexOf(` ${norm(y.nombre)} `)]).filter(([, i]) => i >= 0).sort((a, b) => b[0].nombre.length - a[0].nombre.length)[0]?.[0] : null) || municipioDeCP(x.cp);
    if (m || x.mun) { if (m && x.lat) { x.lat = null; x.lon = null; } x.mun = m || x.mun; }
  }
}

// ---------- Unir ----------
const VACIAS = new Set(['gimnasio', 'gimnas', 'gym', 'gimnasi', 'fitness', 'club', 'centro', 'center', 'centre', 'deportivo', 'sport', 'sports', 'de', 'del', 'la', 'el', 'los', 'las', 'en', 'y', 'the', 'crossfit', 'box', 'training', 'personal', 'entrenamiento', 'municipal', 'polideportivo', 'esportiu', 'wellness', 'studio', 'estudio', 'health', 'sl', 's', 'l', 'd', 'c', 'i']);
const fichas = (x) => { const lugar = new Set(norm(`${x.mun?.nombre || ''} ${x.ciudad || ''}`).split(' ')); const t = x.n.split(' ').filter(Boolean), u = t.filter((w) => !VACIAS.has(w) && !lugar.has(w)); return u.length ? u : t.filter((w) => !VACIAS.has(w)).length ? t.filter((w) => !VACIAS.has(w)) : t; };
const pega = (x) => x.n.replace(/ /g, '');
const metros = (a, b) => { const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k), y = (b.lat - a.lat) * k; return Math.hypot(x, y) * 6371000; };
// El nombre sin lo que lleva cualquiera, todo junto: «Gimnasio Tony Sport» y «Tonysport Gym»; una o dos letras de diferencia, el mismo
const nucleo = (x) => (x.nu ??= x.n.split(' ').filter((w) => !/^(gimnasio|gimnas|gimnasi|ximnasio|gym|gim|centro|centre|center|deportivo|esportiu|fitness|crossfit|box|club|the|el|la|los|las|de|del|training|studio|estudio)$/.test(w)).join(''));
const letras = (a, b) => { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let ant = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, ant + (a[i - 1] === b[j - 1] ? 0 : 1)); ant = t; } } return p[b.length]; };
const parecidos = (a, b) => {
  a.t ||= fichas(a); b.t ||= fichas(b);
  const na = nucleo(a), nb = nucleo(b); if (Math.min(na.length, nb.length) >= 5 && (na === nb || letras(na, nb) <= (Math.min(na.length, nb.length) >= 8 ? 2 : 1))) return 1;
  const A = (a.t ||= fichas(a)), B = (b.t ||= fichas(b)); const s = new Set(B), com = A.filter((w) => s.has(w)).length;
  if (com && com >= Math.min(A.length, B.length)) return 1;
  const ja = pega(a), jb = pega(b), ca = A.join(''), cb = B.join(''); if (ca === cb || ja === jb) return 1;
  if (Math.min(ca.length, cb.length) >= 5 && (ca.includes(cb) || cb.includes(ca))) return 0.9;
  return com / Math.max(1, A.length + B.length - com);
};
const calleNum = (x) => { const d = norm(x.dir), w = d.split(' ').filter((y) => y.length > 2 && !/^\d+$/.test(y) && !/^(del|las|los|les|dels|esq|nave|bis|bloque|planta|espana|avda|ctra)$/.test(y) && !/^(calle|carrer|avenida|avinguda|plaza|paseo|rua|local|bajo|numero|poligono|industrial|centro|comercial)$/.test(y)); const num = /\b(\d{1,3})\b/.exec(d)?.[1]; return { w, num }; };
const mismaCalle = (a, b) => { const A = calleNum(a), B = calleNum(b); return A.w.length && B.w.length && A.w.some((y) => B.w.includes(y)) ? (A.num && A.num === B.num ? 2 : 1) : 0; };
buenas.sort((a, b) => a.orden - b.orden || (b.cadena ? 1 : 0) - (a.cadena ? 1 : 0) || b.conf - a.conf);
const G = [], celdas = new Map(), porMun = new Map(); const K = 0.01, cel = (x) => [Math.floor(x.lon / K), Math.floor(x.lat / K)];
const mira = (x) => { const out = []; if (x.lat) { const [i, j] = cel(x); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) out.push(...(celdas.get(`${a},${b}`) || [])); } return out; };
const pon = (g) => { if (g.lat) { const c = cel(g).join(','); if (!celdas.has(c)) celdas.set(c, []); celdas.get(c).push(g); } if (g.mun) { if (!porMun.has(g.mun.id)) porMun.set(g.mun.id, []); porMun.get(g.mun.id).push(g); } };
const porWeb = new Map(); const kw = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').toLowerCase();
const casa = (x) => {
  if (x.propia) return x.pub && Object.keys(x.pub).length ? porWeb.get(kw(x.web)) || null : null;
  if (x.cadena && x.web && porWeb.has(kw(x.web))) return porWeb.get(kw(x.web));
  let mejor = null, nota = 0; const pr = x.cadena && PORCLAVE[x.cadena].entera;
  for (const g of mira(x)) {
    if (!g.lat) continue; const d = metros(x, g); let p = 0;
    if (x.cadena && g.cadena) { if (x.cadena !== g.cadena) { if (AHORA[x.cadena] === g.cadena && d < 300) p = 1; else continue; } else p = d < (pr ? 700 : 250) ? 3 - d / 1000 : 0; } else {
      const s = parecidos(x, g), c = mismaCalle(x, g);
      if (s >= 0.9 && d < 400) p = 2 - d / 1000; else if (s >= 0.5 && (d < 150 || (c === 2 && d < 500))) p = 1.5 - d / 1000; else if (c === 2 && d < 60 && s > 0.2) p = 1.2;
      if (!p && x.web && g.web && hostDe(x.web) === hostDe(g.web) && d < 250) p = 1.1;
    }
    if (p > nota) { nota = p; mejor = g; }
  }
  if (!mejor && x.mun) for (const g of porMun.get(x.mun.id) || []) {   // sin punto, o con el punto lejos: mismo municipio y mismo nombre o misma calle
    if (x.lat && g.lat && !(x.cadena && pr)) { if (parecidos(x, g) === 1 && mismaCalle(x, g) === 2 && metros(x, g) < 3000) return g; continue; }
    if ((x.cadena || g.cadena) && x.cadena !== g.cadena && AHORA[x.cadena] !== g.cadena) continue;
    if (mismaCalle(x, g) === 2 || (parecidos(x, g) >= 0.9 && (!x.cadena || x.t.some((w) => !PORCLAVE[x.cadena].re.test(w) && g.t.includes(w))) && (!x.lat || !g.lat))) return g;
  }
  // un solo club de la cadena sin situar en ese municipio: es ese
  if (!mejor && x.cadena && x.mun) { const s = (porMun.get(x.mun.id) || []).filter((g) => g.cadena === x.cadena); if (s.length === 1 && !s[0].lat) return s[0]; }
  return mejor;
};
const aunNo = (x) => x.cadena && sinAbrir.some((s) => s.cadena === x.cadena && ((x.web && kw(x.web) === kw(s.web)) || (x.lat && s.lat && metros(x, s) < 250)));
const sueltasCadena = [];
for (const x of buenas) {
  if (!x.propia && aunNo(x)) { suma('aún sin abrir'); continue; }
  const g = casa(x);
  if (g) {
    if (!g.lat && x.lat) { g.lat = x.lat; g.lon = x.lon; const m = municipioDe(x.lon, x.lat); if (m && (!g.cp || provinciaDeCP(g.cp) === m.prov)) g.mun = m; pon(g); }
    for (const k of ['dir', 'cp', 'web', 'cadena', 'ciudad']) if (!g[k] && x[k]) g[k] = x[k];
    if (!g.h && x.h) { g.h = x.h; g.hf = x.fuente; } if (!x.duda) g.duda = false;
    g.fuentes.add(x.fuente); g.veces += 1; if (x.propia && !g.pub) g.pub = x.pub; suma(`unida ${x.fuente}`); continue;
  }
  if (x.cadena && PORCLAVE[x.cadena].entera && !x.propia && !(x.fuente === 'atp' && x.dir && x.cadena !== 'fitnesspark') && cuenta[`web ${x.cadena}`] > 3) { sueltasCadena.push(x); suma(`fuera de su lista: ${x.cadena}`); continue; }
  if (x.cadena === 'mcfit') { suma('mcfit suelto'); sueltasCadena.push(x); continue; }
  const nuevo = { ...x, fuentes: new Set([x.fuente]), veces: 1, hf: x.h ? x.fuente : null }; G.push(nuevo); pon(nuevo); if (x.propia && kw(x.web).includes('/') && !porWeb.has(kw(x.web))) porWeb.set(kw(x.web), nuevo);
}
{ // Synergym: los de su lista que nadie más trae
  const ya = G.filter((g) => g.cadena === 'synergym'), PROV = { mallorca: 'Palma', coruna: 'A Coruña', cornella: 'Cornellà de Llobregat', hospitalet: "L'Hospitalet de Llobregat", 'san vicente': 'San Vicente del Raspeig', santiago: 'Santiago de Compostela', torrejon: 'Torrejón de Ardoz', 'siete palmas': 'Las Palmas de Gran Canaria', 'las palmas': 'Las Palmas de Gran Canaria', 'factory dos hermanas': 'Dos Hermanas', 'vall de uxo': "La Vall d'Uixó", 'la vall': "La Vall d'Uixó", vilafranca: 'Vilafranca del Penedès', 'el prat': 'El Prat de Llobregat', montcada: 'Montcada i Reixac', guadalajara: 'Guadalajara', castellon: 'Castellón de la Plana', palma: 'Palma', galdar: 'Gáldar', 'san fernando': 'San Fernando', getxo: 'Getxo', leon: 'León', jaen: 'Jaén' };
  const ACENTO = { malaga: 'Málaga', cadiz: 'Cádiz', cordoba: 'Córdoba', leon: 'León', gijon: 'Gijón', lugo: 'Lugo', constitucion: 'Constitución', logrono: 'Logroño', coruna: 'Coruña', caceres: 'Cáceres', almeria: 'Almería', castellon: 'Castellón', nervion: 'Nervión', cuellar: 'Cuéllar', merida: 'Mérida', cornella: 'Cornellà', 'uxo': 'Uxó', torrejon: 'Torrejón', valdepenas: 'Valdepeñas', canas: 'Cañas', mataro: 'Mataró', penacastillo: 'Peñacastillo', baranain: 'Barañáin', rio: 'Río', jaen: 'Jaén', avila: 'Ávila', andujar: 'Andújar', galdar: 'Gáldar', alhaurin: 'Alhaurín', taulí: 'Taulí', forum: 'Fòrum' };
  const munDeSyn = (s) => { const w = s.split('-'); for (let n = w.length; n; n--) { const p = w.slice(0, n).join(' '), m = municipioLlamado(PROV[p] || p) || MUNICIPIOS.find((y) => norm(y.nombre) === norm(PROV[p] || p)); if (m) return m; } return null; };
  const deSyn = new Map(SYN.map((s) => [s, munDeSyn(s)?.id]));
  for (const s of SYN) {
    const w = s.split('-'), t = s.replace(/-/g, ' ');
    if (ya.some((g) => kw(g.web).split('/').at(-1) === s || kw(g.web).includes(`/${s}`) && !SYN.some((o) => o !== s && o.startsWith(s) && kw(g.web).includes(`/${o}`)))) continue;
    const m = munDeSyn(s);
    if (!m) { suma(`synergym sin municipio: ${s}`); continue; }
    if (ya.some((g) => g.mun?.id === m.id && (norm(g.nombre).replace('synergym ', '') === t || w.filter((y) => y.length > 3 && !norm(m.nombre).includes(y)).some((y) => norm(`${g.nombre} ${g.dir}`).includes(y)) || (w.join(' ') === norm(m.nombre) && ya.filter((z) => z.mun?.id === m.id).length >= SYN.filter((z) => z.startsWith(s)).length)))) continue;
    // (si en ese municipio ya hay tantas fichas como clubes en su lista, es una de ellas con otro nombre)
    if (ya.filter((g) => g.mun?.id === m.id).length + G.filter((g) => g.deLista && g.mun.id === m.id).length >= SYN.filter((z) => (deSyn.get(z) || 0) === m.id).length) { suma('synergym que ya está con otro nombre'); continue; }
    const nombre = `Synergym ${w.map((y, i) => ACENTO[y] || (i && MINUS.has(y) ? y : y[0].toUpperCase() + y.slice(1))).join(' ')}`;
    G.push({ fuente: 'web', propia: true, cadena: 'synergym', nombre, n: norm(nombre), dir: '', cp: '', mun: m, lat: null, lon: null, web: `https://synergym.es/gimnasios/${s}/`, conf: 1, fuentes: new Set(['web']), veces: 1, deLista: true }); suma('synergym de su lista');
  }
}
// El mismo nombre dos veces en el mismo municipio, sin cadena: se queda la ficha con más confianza, salvo que las dos la tengan toda
const mejores = new Map(); for (const g of G) if (!g.cadena && g.mun) { const k = `${g.mun.id}|${pega(g)}`; if (!mejores.has(k)) mejores.set(k, []); mejores.get(k).push(g); }
const sobra = new Set(); for (const xs of mejores.values()) if (xs.length > 1) { xs.sort((a, b) => b.fuentes.size - a.fuentes.size || b.conf - a.conf || (b.dir ? 1 : 0) - (a.dir ? 1 : 0)); for (const g of xs.slice(1)) if (g.conf < 0.95 || xs[0].generico || (g.lat && xs[0].lat && metros(g, xs[0]) < 600) || !g.dir) sobra.add(g); }
suma('mismo nombre y municipio', sobra.size);
// Otro nombre en el mismo portal: si uno sale de la web de su cadena, el otro es el de antes; si no, se quita el que tenga bastante menos confianza
{ const n0 = sobra.size, vivo = G.filter((g) => g.lat && !sobra.has(g));
  for (const g of vivo) for (const o of mira(g)) if (o !== g && o.lat && !sobra.has(o) && !sobra.has(g) && metros(g, o) < 60 && mismaCalle(g, o) === 2 && !o.propia && o.fuentes.size === 1 && !o.fuentes.has('osm') && !o.fuentes.has('atp')) {
    if ((g.propia && !(BOX.test(o.n) || ESTUDIO.test(o.n))) || (metros(g, o) < 30 && g.conf - o.conf >= 0.15 && o.conf < 0.9)) sobra.add(o);
  }
  suma('otro nombre en el mismo portal', sobra.size - n0); }
// Los que Overture da por cerrados y nadie más confirma
let vivos = G.filter((g) => !sobra.has(g)).filter((g) => !(g.fuentes.size === 1 && !g.propia && g.lat && cerrados.some((c) => Math.abs(c.lat - g.lat) < 0.002 && Math.abs(c.lon - g.lon) < 0.002 && c.n === g.n)));
suma('cerrados', G.length - sobra.size - vivos.length);
const sinSitio = vivos.filter((g) => !g.mun); suma('sin municipio', sinSitio.length); vivos = vivos.filter((g) => g.mun);

// ---------- Las webs de los sueltos ----------
const webs = lee('webs/webs.json', {});
const clave = (g) => `${hostDe(g.web)}${(() => { try { return new URL(/^https?:/.test(g.web) ? g.web : `https://${g.web}`).pathname.replace(/\/$/, ''); } catch { return ''; } })()}`.toLowerCase();
if (ops.includes('--webs')) {
  const m = new Map(); for (const g of vivos) if (g.web && !g.propia && !(g.cadena && PORCLAVE[g.cadena].propia)) { const k = clave(g); if (k && !m.has(k)) m.set(k, g.web); }
  writeFileSync(`${datos}/webs-pendientes.json`, JSON.stringify([...m]).replace(/\],\[/g, '],\n['));
  console.log('webs por leer:', m.size);
}
// Su web decide los dudosos: se quedan si habla de gimnasio de verdad (y más que de otra cosa); los demás, solo si dice que ha cerrado, fuera
const FUERZA = ['rack', 'hack', 'pendulo', 'belt', 'prensa', 'multipower', 'trapbar', 'safety', 'ghd', 'hipthrust', 'plataforma', 'peso_libre', 'musculacion', 'mancuernas_kg', 'halterofilia'];
const cuantosEnHost = new Map(); for (const g of vivos) if (g.web) cuantosEnHost.set(hostDe(g.web), (cuantosEnHost.get(hostDe(g.web)) || 0) + 1);
vivos = vivos.filter((g) => {
  const w = g.web && webs[clave(g)]; g.leida = w && !w.no ? w : null;
  // (una dirección que ya no existe no se enseña)
  if (w && ['ENOTFOUND', '404', '410'].includes(String(w.no)) && !g.propia) { suma('web muerta'); g.web = null; }
  if (g.leida?.v?.cerrado && !g.propia && !g.cadena) { suma('su web dice que ha cerrado'); return false; }
  if (!g.duda) return true;
  const v = g.leida?.v;
  // (con nombre de gimnasio y una web viva que no se deja leer: vale)
  if (g.floja && esGimnasio(g.n) === 'si' && w && (['403', '429', '503', 'robots'].includes(String(w.no)) || (g.leida && g.leida.l < 500 && !/domain|dominio|hosting|parking|casino/i.test(g.leida.t)))) { suma('flojo con web viva'); return true; }
  if (!v) { suma('dudoso sin web que lo aclare'); return false; }
  const t = norm(g.leida.t), fuerza = FUERZA.filter((k) => g.leida.m?.[k]).length, n = esGimnasio(g.n) === 'si';
  const si = (n && v.gym >= 1) || v.gym >= 6 && v.gym > v.otro || (v.gym >= 3 && (fuerza >= 1 || v.fuerza >= 2) && v.gym > v.otro) || (FUERTE.test(t) && v.gym >= 2 && v.gym >= v.otro);
  suma(si ? 'dudoso que sí' : 'dudoso que no'); if (process.env.DUDAS) (globalThis.D ||= []).push([si, g.nombre, g.mun.nombre, g.leida.t.slice(0, 70), v.gym, v.otro, fuerza]);
  return si;
});
if (process.env.DUDAS) writeFileSync(process.env.DUDAS, JSON.stringify(globalThis.D || []));

// ---------- Lo que publica del material ----------
const HAY = { rack: 'rack', hack: 'hack', pendulo: 'pendulo', belt: 'belt', prensa: 'prensa', multipower: 'multipower', trapbar: 'trapbar', safety: 'safety', kettlebells: 'kettlebells', ghd: 'ghd', hipthrust: 'hipthrust', legext: 'legext', abductora: 'abductora', aductora: 'aductora', pecdeck: 'pecdeck', remo_t: 'remo_t', poleas: 'poleas', plataforma: 'plataforma', peso_libre: 'peso_libre', powerlifting: 'powerlifting' };
// Lo que dicen las zonas de cada club (sus títulos): en Basic-Fit, la funcional lleva kettlebells; en Fitness Park, la de powerlifting
const porZonas = (g) => { const z = (g.servicios || []).join(' | '); return { ...(g.cadena === 'basicfit' && /Zona funcional|FUNCIONAL|Pesas rusas/.test(z) ? { kettlebells: 'zona funcional' } : {}), ...(g.cadena === 'fitnesspark' && /Powerlifting/.test(z) ? { powerlifting: 'zona' } : {}), ...(g.cadena === 'dreamfit' && /poleas/i.test(z) ? { poleas: 'zona' } : {}) }; };
// Ni tiendas, ni artículos, ni la pizarra de un entreno: lo que se quiere es lo que hay en la sala
const NO_ES_SALA = /€|carrito|comprar|añadir|valoraci[oó]n|\bart[ií]culos?\b|\bblog\b|\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de 20|sit ?ups|\bamrap\b|\bemom\b|\brounds?\b|\breps\b|tutorial|c[oó]mo (hacer|bajar|mejorar)|t[eé]cnica|trabajan durante|sesi[oó]n de hipertrofia|donde entren[eé]|catering|barra de bar/i;
const limpiaM = (m) => (m ? Object.fromEntries(Object.entries(m).filter(([k, v]) => ['m2', 'marcas'].includes(k) || !NO_ES_SALA.test(Array.isArray(v) ? v[1] : v))) : m);
const publicado = (m0, solo = true) => { const m = limpiaM(m0);   // solo: la web es de ese gimnasio nada más (los metros de una web con varios no se sabe de cuál son)
  if (!m) return null;
  const hay = Object.keys(HAY).filter((k) => m[k]), o = {};
  if (hay.length) o.hay = hay; if (m.marcas?.length) o.marcas = m.marcas.slice(0, 6); if (m.mancuernas_kg) o.kg = m.mancuernas_kg[0]; if (solo && m.m2) o.m2 = m.m2;
  return Object.keys(o).length ? o : null;
};
// Un horario sacado del texto de una web puede ser el de una clase o el de la oficina: vale si va de lunes a viernes (o casi) y abre siete horas o más
const creible = (h) => { if (h === '24/7') return true; const m = /^Mo-(Fr|Th|Sa|Su) ([\d:,-]+)/.exec(h); if (!m) return false; const t = m[2].split(',').reduce((s, r) => { const [a, b] = r.split('-').map((x) => +x.slice(0, 2) * 60 + +x.slice(3)); return s + (b > a ? b - a : b + 1440 - a); }, 0); return t >= 420; };
const CADENA = existsSync(new URL('./material-cadenas.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('./material-cadenas.json', import.meta.url), 'utf8')) : {};
for (const g of vivos) {
  g.m = g.propia ? publicado({ ...g.pub, ...porZonas(g) }) : publicado(g.leida?.m, cuantosEnHost.get(hostDe(g.web)) === 1);
  if (!g.h && g.leida && cuantosEnHost.get(hostDe(g.web)) === 1) { const h = deLd(g.leida.ld?.horario) || deTexto((g.leida.p || []).filter((p) => p[0] !== 'D').map((p) => p.replace(/^[Hd] \d+ /, ''))); if (h && creible(h)) { g.h = h; g.hf = 'web'; suma('horario de su web'); } else if (h) suma('horario de su web que no convence'); }
  if (!g.dir && g.leida && cuantosEnHost.get(hostDe(g.web)) === 1) { const d = g.leida.ld?.dir; if (d) g.dir = d; }
}

// ---------- Escribir ----------
if (salida && !ops.includes('--webs')) {
  const version = process.env.VERSION || new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const slug = (t) => norm(t).replace(/ /g, '-');
  // Las claves de antes se conservan (lo que guardó un atleta sigue apuntando a su gimnasio): mismo sitio y nombre parecido
  const antes = process.env.ANTES && existsSync(process.env.ANTES) ? JSON.parse(readFileSync(process.env.ANTES, 'utf8')) : null;
  const viejos = new Map(); if (antes) for (const f of antes.g) { const k = `${f[5]}`; if (!viejos.has(k)) viejos.set(k, []); viejos.get(k).push(f); }
  const muns = [...new Set(vivos.map((g) => g.mun.id))].sort(), provs = [...new Set(muns.map((m) => m.slice(0, 2)))].sort((a, b) => PROVINCIAS[a].localeCompare(PROVINCIAS[b], 'es'));
  const iM = new Map(muns.map((m, i) => [m, i])), iP = new Map(provs.map((p, i) => [p, i])), nomM = new Map(MUNICIPIOS.map((m) => [m.id, m.nombre]));
  const idsAntes = new Set(), usados = new Set();
  vivos.sort((a, b) => iP.get(a.mun.prov) - iP.get(b.mun.prov) || nomM.get(a.mun.id).localeCompare(nomM.get(b.mun.id), 'es') || a.nombre.localeCompare(b.nombre, 'es') || (a.dir || '').localeCompare(b.dir || ''));
  for (const g of vivos) {
    if (g.generico) g.nombre = `${g.nombre} de ${nomM.get(g.mun.id)}`;
    const cand = antes ? (viejos.get(String(antes.municipios.indexOf(nomM.get(g.mun.id)))) || []).find((f) => !idsAntes.has(f[0]) && (norm(f[1]) === norm(g.nombre) || (f[2] && f[2] === g.cadena)) && (!f[7] || !g.lat || metros({ lat: f[7], lon: f[8] }, g) < 200)) : null;
    let id = cand?.[0]; if (id) idsAntes.add(id);
    if (!id) { const m = slug(nomM.get(g.mun.id)), n = slug(g.nombre); const base = (n.includes(m) ? n : `${n.slice(0, 40 - Math.min(16, m.length))}-${m.slice(0, 16)}`).slice(0, 36).replace(/^-|-$/g, '') || 'gimnasio'; id = base; for (let i = 2; usados.has(id) || idsAntes.has(id); i++) id = `${base}-${i}`; }
    usados.add(id); g.id = id;
  }
  mkdirSync(`${salida}/p`, { recursive: true }); for (const f of readdirSync(salida)) if (/^buscar-/.test(f)) unlinkSync(`${salida}/${f}`); for (const f of readdirSync(`${salida}/p`)) unlinkSync(`${salida}/p/${f}`);
  const deCadena = {}; for (const g of vivos) if (g.cadena) deCadena[g.cadena] = (deCadena[g.cadena] || 0) + 1;
  const cadenas = Object.fromEntries(Object.entries(deCadena).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, [PORCLAVE[k].nombre, n, ...(CADENA[k]?.hay ? [{ hay: CADENA[k].hay, marcas: CADENA[k].marcas, de: CADENA[k].de }] : [])]]));
  const r4 = (x) => (x ? Math.round(x * 1e4) / 1e4 : null);
  const indice = { v: version, cadenas, provincias: provs.map((p) => PROVINCIAS[p]), municipios: muns.map((m) => nomM.get(m)), g: vivos.map((g) => { const f = [g.id, g.nombre, g.cadena || 0, limpiaDir(g.dir, g.cp, nomM.get(g.mun.id)) || 0, g.cp || 0, iM.get(g.mun.id), iP.get(g.mun.prov), r4(g.lat), r4(g.lon)]; return g.lat ? f : f.slice(0, 7); }) };
  writeFileSync(`${salida}/buscar-${version}.json`, JSON.stringify(indice));
  const TIPO = (g) => (g.cadena && !['brooklyn', 'sano', 'curves', 'f45', 'orangetheory', 'trib3', 'wezone', 'theboxer', 'ironbodyfit'].includes(g.cadena) ? null : { box: 'b', polideportivo: 'p', estudio: 'e' }[tipoDe(g.n)] || null);
  for (const [p, i] of iP) {
    const o = {}; for (const g of vivos) if (g.mun.prov === p) { const d = { ...(g.h ? { h: g.h } : {}), ...(g.web && !/^https?:\/\/(www\.)?(facebook|instagram)/.test(g.web) ? { w: g.web.replace(/^http:\/\//, 'https://').replace(/^(?!https)/, 'https://') } : {}), ...(TIPO(g) ? { t: TIPO(g) } : {}), ...(g.m ? { m: g.m } : {}) }; if (Object.keys(d).length) o[g.id] = d; }
    writeFileSync(`${salida}/p/${i}-${version}.json`, JSON.stringify(o));
  }
  writeFileSync(new URL('../../web/src/datos/gimnasios-version.json', import.meta.url), `${JSON.stringify({ ...JSON.parse(readFileSync(new URL('../../web/src/datos/gimnasios-version.json', import.meta.url), 'utf8')), v: version, n: vivos.length })}\n`);
  console.log('escrito', version, vivos.length);
}
console.log(Object.entries(cuenta).map(([k, v]) => `${k}: ${v}`).join('\n')); console.log('fichas:', vivos.length, 'con duda:', vivos.filter((g) => g.duda).length, 'cadena:', vivos.filter((g) => g.cadena).length, 'horario:', vivos.filter((g) => g.h).length, 'web:', vivos.filter((g) => g.web).length, 'cp:', vivos.filter((g) => g.cp).length, 'dir:', vivos.filter((g) => g.dir).length, 'material:', vivos.filter((g) => g.m?.hay?.length).length);
if (process.env.VER) writeFileSync(process.env.VER, JSON.stringify({ vivos: vivos.map((g) => ({ ...g, mun: g.mun.nombre, prov: g.mun.prov, fuentes: [...g.fuentes], pub: undefined, t: undefined, leida: undefined, servicios: undefined })), sueltasCadena, sinSitio }));
