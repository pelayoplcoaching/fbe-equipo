// De los nombres que publica cada marca, el directorio de máquinas de la app: marca, serie, nombre, código, cómo se carga, su página
// y de qué tipo es (para saber qué ejercicios de la biblioteca se hacen en ella). node scripts/maquinas/unir.mjs <maquinas-datos> [vV]
// Solo máquinas: ni bancos, ni racks, ni peso libre, ni cardio, ni accesorios.
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tiposDe } from './tipos.mjs';
const aqui = dirname(fileURLToPath(import.meta.url)), raiz = join(aqui, '../..');
const datos = process.argv[2], V = process.argv[3] || '20261224';
const leer = (f) => JSON.parse(readFileSync(join(datos, f), 'utf8'));
export const MARCAS = [
  ['hammer', 'Hammer Strength', 'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/hammer-strength'],
  ['lifefitness', 'Life Fitness', 'https://www.lifefitness.com'], ['technogym', 'Technogym', 'https://www.technogym.com'], ['matrix', 'Matrix', 'https://www.matrixfitness.com'],
  ['panatta', 'Panatta', 'https://www.panattasport.com'], ['precor', 'Precor', 'https://www.precor.com'], ['nautilus', 'Nautilus', 'https://www.corehandf.com'],
  ['gym80', 'gym80', 'https://gym80.de'], ['bodytone', 'Bodytone', 'https://pro.bodytone.eu'], ['bh', 'BH Fitness', 'https://bh.fitness'],
];
const titulo = (s) => s.toLowerCase().replace(/(^|[\s/(-])([a-zà-ú])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(With|And|For|Of|Without)\b/g, (w) => w.toLowerCase()).replace(/\b(Ez|Iso|Ftm|Ab)\b/g, (w) => (w === 'Ab' ? w : w.toUpperCase()));
const todas = [], fuera = [];
// Lo que el nombre no dice y se ha visto en su foto, por su código, su página o su serie y nombre
const VISTO = {
  'plate-loaded/life-fitness-calf-raise': ['gemelo_sentado'], MG45: ['gemelo_prensa'], MNIC: ['curl_sentado'], 'selectorized/axiom-series-leg-curl': ['curl_tumbado'], 'plate-loaded/plate-loaded-abdominal-oblique-crunch': ['crunch'], 'G7-S42': ['fondos'], 'selectorized/insignia-series-triceps-press': ['fondos'], // «Triceps Press»: se empuja hacia abajo sentado, como en unos fondos
  DPL0561: ['curl_pie'], DPL0616: ['gemelo_sentado'], // Precor Discovery: el femoral se hace arrodillado, con el pecho apoyado; el gemelo, sentado (su pegatina)
  'G3-S22': ['contractora', 'inversa'], 'VS-S401': ['poleas'], // la G3-S22 lo dice en su pegatina (Rear Delt / Pec Fly); la VS-S401 es una columna de poleas, con cuerda arriba y barra abajo
  MNMC: ['legext', 'curl_sentado'], MM90: ['curl_sentado'], 'technogym|Artis|Leg Curl': ['curl_sentado'],
  M170: ['curl_sentado'], // «Prone» en su lista en inglés, pero su página dice «femoral sentado», como la L170 (el tumbado es la M030)
};
const mete = (marca, serie, nombre, carga, url, codigo = null) => {
  const n = nombre.replace(/\s+/g, ' ').replace(/[\u200b\u00a0]/g, '').trim(), t = VISTO[codigo] || VISTO[`${marca}|${serie}|${n}`] || VISTO[Object.keys(VISTO).find((k) => url?.endsWith(k))] || tiposDe(n, { serie, carga });
  if (!t.length) { fuera.push(`${marca} | ${serie} | ${n}`); return; }
  if (todas.some((x) => x.marca === marca && x.serie === serie && x.nombre.toLowerCase() === n.toLowerCase())) return;
  todas.push({ marca, serie, nombre: n, carga, url, codigo, tipos: t });
};

// ---------- Life Fitness y Hammer Strength (la misma web) ----------
const LF = leer('fichas/lifefitness.json');
const SOBRA_LF = /\/(life-fitness|axiom-series|hammer-strength|insignia-series|synrgy|hammer-strength-select|motion-technology-selectorised|pwr-play|circuit-series|universal-cable)$|home-gym|multi-gym|storage|racks-rigs|platform/;
for (const y of LF) {
  const cat = /strength-training\/([^/]+)\//.exec(y.u)?.[1]; if (!cat || SOBRA_LF.test(y.u) || (cat === 'benches' && !/glute-?ham|smith/.test(y.u))) continue;
  const hs = /Hammer Strength$/.test(y.titulo) || /hammer-strength|mts-/.test(y.u);
  let n = y.titulo.replace(/ \| .*$/, '').replace(/^AXIOM SERIES (.*)$/, (_, a) => titulo(a));
  let serie = cat === 'plate-loaded' ? 'Plate Loaded' : '';
  const s = /^(Axiom|Insignia|Circuit|Signature|Optima) Series\b/i.exec(n); if (s) { serie = `${titulo(s[1])} Series`; n = n.slice(s[0].length); }
  if (/^(Hammer Strength )?MTS\b/.test(n)) { serie = 'MTS'; n = n.replace(/^(Hammer Strength )?MTS\s*/, ''); }
  if (/^(Hammer Strength )?Select\b/.test(n)) { serie = 'Select'; n = n.replace(/^(Hammer Strength )?Select\s*/, ''); }
  if (/^HD Elite\b/.test(n)) { serie = 'HD Elite'; n = n.replace(/^HD Elite\s+/, ''); }
  n = n.replace(/^(Hammer Strength|Life Fitness)\s+/, '').replace(/^Plate[- ]Loaded\s+/, '').replace(/(?<!Smith|Cable) Machine$/, '').replace(/^-\s*/, '').trim();
  if (y.u.includes('/axiom-series-pectoral')) serie = 'Axiom Series';
  mete(hs ? 'hammer' : 'lifefitness', serie, n, cat === 'plate-loaded' ? 'discos' : cat.startsWith('cable') ? 'cable' : cat === 'selectorized' ? 'placas' : null, y.u);
}

// ---------- Matrix (el nombre va en la dirección de cada ficha) ----------
const SERIE_MATRIX = { g3: 'Aura', g7: 'Ultra', vs: 'Versa', go: 'Go', mg: 'Magnum', vy: 'Varsity', g1: 'G1', md: '' };
const MATRIX = new Set(leer('explorar/matrix.json').urls);
for (const u of new Set([...MATRIX].map((x) => x.replace(/#.*/, '')).filter((x) => x.includes('//world.matrixfitness.com/eng/strength/')))) {
  const m = /\/eng\/strength\/(single-station|plate-loaded|multi-station|free-weights)\/([^/]+)$/.exec(u); if (!m) continue;
  const p = /^(g1|g3|g7|vs|go|mg|vy|md)-((?:pl|fw|ms|mg|s|m|a)?\d+[a-z]*|msft3|vft|ft|ap)-(?:(0\d)-)?(.+)$/.exec(m[2]); if (!p) { fuera.push(`matrix | ${m[2]}`); continue; }
  if (m[1] === 'free-weights' && !/smith|glute-ham/.test(m[2])) continue;
  if (p[1] === 'g7' && /^s\d+b$/.test(p[2])) continue;   // (la misma sin pantalla)
  const cod = `${p[1]}-${p[2]}`.toUpperCase();
  if (cod === 'G7-S22') p[4] = 'pectoral-fly-rear-delt';   // (en la web dice solo «pectoral fly», pero su pegatina pone las dos)
  mete('matrix', SERIE_MATRIX[p[1]], titulo(p[4].replace(/-/g, ' ').replace('tbar', 't-bar').replace(/^(18|30)$/, 'functional trainer')).replace(/(Pectoral Fly) (Rear Delt)|(Leg Extension) (Leg Curl|Seated Leg Curl)|(Lat Pulldown) (Seated Row)|(Bicep) (Tricep)|(Abdominal) (Back Extension)|(Leg Press) (Calf Press)|(Hip Abductor) (Adductor)/, (x, ...g) => g.slice(0, 14).filter(Boolean).join(' / ')),
    m[1] === 'plate-loaded' ? 'discos' : m[1] === 'multi-station' ? 'cable' : m[1] === 'single-station' ? 'placas' : null, (MATRIX.has(u.replace('/eng/', '/esp/')) ? u.replace('/eng/', '/esp/') : u).replace('http://', 'https://'), cod);
}

// ---------- gym80 ----------
for (const y of leer('fichas/gym80.json')) {
  const m = /^(\w+) - (.+?) – gym80/.exec(y.titulo); if (!m) continue;
  let [, cod, n] = m, serie = '';
  const s = /^(PURE KRAFT-STRONG|PURE KRAFT|INNOVATION|CABLE ART|FTM|BASIC)\b\s*/.exec(n); if (s) { serie = { 'PURE KRAFT-STRONG': 'Pure Kraft Strong', 'PURE KRAFT': 'Pure Kraft', INNOVATION: 'Innovation', 'CABLE ART': 'Cable Art', FTM: 'FTM', BASIC: 'Basic' }[s[1]]; n = n.slice(s[0].length); }
  if (/^80CL/.test(cod)) serie = '80Classics'; if (/^80A/.test(cod)) serie = '80Athletics';
  // (hay fichas repetidas con y sin la N del final: la de la N es la de ahora)
  if (!/N$/.test(cod) && leer('fichas/gym80.json').some((z) => z.titulo.startsWith(`${cod}N - `))) continue;
  mete('gym80', serie, titulo(n), /^Pure Kraft|FTM/.test(serie) ? 'discos' : serie === 'Cable Art' || /pulley|cable|station|tower/i.test(n) ? 'cable' : null, y.u, cod);
}

// ---------- Bodytone ----------
for (const y of leer('fichas/bodytone.json')) {
  let n = y.h1 === y.h1.toUpperCase() ? titulo(y.h1) : y.h1, serie = '', cod = null;
  if (/catalogo|dumbbell|rack|bench|banco|ergonomic|rope|calf raise bench/i.test(n) && !/smith/i.test(n)) continue;
  const s = /^(Forza Bold|Forza Hero|Forza Dual|Solid Rock)\s+/.exec(n); if (s) { serie = s[1]; n = n.slice(s[0].length); }
  const c = /^(SRX\d+)\s+/i.exec(n); if (c) { serie = 'Solid Rock'; cod = c[1].toUpperCase(); n = n.slice(c[0].length); }
  const polea = !serie && /^Cruce de poleas|Doble Polea/.test(n);
  if (/^(Dorsales|Cuerda|Remo en|Remo recto|Biceps( 28|\/OL| \/ Triceps)|BICEPS)/.test(n) && serie === '') continue;   // (agarres de polea)
  mete('bodytone', serie, n, serie === 'Solid Rock' ? 'discos' : /^Forza/.test(serie) ? 'placas' : polea ? 'cable' : null, y.u, cod);
}

// ---------- Nautilus ----------
const SERIE_NAUTILUS = { Inspiration: 'placas', Impact: 'placas', Instinct: 'placas', HumanSport: 'cable', Leverage: 'discos', XPLOAD: 'discos' };
for (const y of leer('fichas/nautilus.json')) {
  let n = y.h1.replace(/&#39;/g, "'").replace(/^ImpactLat/, 'Impact Lat'), serie = '';
  const s = /^(Inspiration|Impact|Instinct|HumanSport|Leverage|XPLOAD)\s*-?\s*/.exec(n); if (s) { serie = s[1]; n = n.slice(s[0].length); }
  if (/bench|rack|platform|curl$/i.test(n) && !/smith|bench press/i.test(n) && !serie) continue;
  if (/rack|bench(?! press)|platform|stool/i.test(n) || /^Olympic|45 Degree Back|Adjustable Abdominal/.test(n)) continue;
  mete('nautilus', serie, n, SERIE_NAUTILUS[serie] || null, y.u);
}

// ---------- Las que van a mano ----------
let de = null;
for (const l of readFileSync(join(aqui, 'a-mano.txt'), 'utf8').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  if (l.startsWith('= ')) { de = l.slice(2).split(' | '); continue; }
  const [, cod, n, suya] = /^(\S+) (.+?)(?: (https:\/\/\S+))?$/.exec(l.trim()); mete(de[0], de[1], n, de[2], suya || de[3], cod === '-' ? null : cod);
}

// Un «Leg Curl» a secas: si en su serie hay otro que dice «tumbado», es el sentado; y al revés. Si no, no se sabe (y se dice)
// (las que hacen extensión y curl en la misma, no: ahí el descarte no dice nada de la postura)
for (const x of todas.filter((y) => y.tipos.includes('curl_pierna') && !y.tipos.includes('legext') && y.marca !== 'bodytone' && y.serie)) {
  const hay = (t) => todas.some((y) => y.marca === x.marca && y.serie === x.serie && y.tipos.length === 1 && y.tipos[0] === t);
  const es = hay('curl_tumbado') && !hay('curl_sentado') ? 'curl_sentado' : hay('curl_sentado') && !hay('curl_tumbado') ? 'curl_tumbado' : null;
  if (es) x.deSerie = es;
}
for (const x of todas) if (x.deSerie) x.tipos = x.tipos.map((t) => (t === 'curl_pierna' ? x.deSerie : t));

// ---------- Lo que lleva la app ----------
const orden = MARCAS.map(([k]) => k), series = [], idx = (s) => { let i = series.indexOf(s); if (i < 0) { series.push(s); i = series.length - 1; } return i; };
const urls = [], iu = (u) => { let i = urls.indexOf(u); if (i < 0) { urls.push(u); i = urls.length - 1; } return i; };
todas.sort((a, b) => orden.indexOf(a.marca) - orden.indexOf(b.marca) || a.serie.localeCompare(b.serie, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
const CARGA = { placas: 'p', discos: 'd', cable: 'c', motor: 'm' };
const id = (x) => `${x.marca}-${(x.codigo || `${x.serie}-${x.nombre}`)}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const vistos = new Set();
const m = todas.map((x) => { let k = id(x); if (vistos.has(k)) k = `${id({ ...x, codigo: null })}`.slice(0, 60); if (vistos.has(k)) throw new Error(`repetida: ${k}`); vistos.add(k); return [k, orden.indexOf(x.marca), idx(x.serie), x.nombre, x.tipos.join(' '), CARGA[x.carga] || '', x.codigo || '', iu(x.url)]; });
for (const f of readdirSync(join(raiz, 'web/maquinas')).filter((x) => x.startsWith('lista-'))) unlinkSync(join(raiz, 'web/maquinas', f));
// Las fotos de cada modelo, si las hay (web/maquinas/fotos/<clave>.webp, con su autor en creditos.json): solo las que manda Pelayo
const dirFotos = join(raiz, 'web/maquinas/fotos'), fotos = {};
if (existsSync(dirFotos)) {
  const c = existsSync(join(dirFotos, 'creditos.json')) ? JSON.parse(readFileSync(join(dirFotos, 'creditos.json'), 'utf8')) : {};
  for (const f of readdirSync(dirFotos).filter((x) => x.endsWith('.webp'))) { const k = f.slice(0, -5); if (!vistos.has(k)) throw new Error(`la foto ${f} no es de ninguna máquina`); if (!c[k]) throw new Error(`falta de quién es la foto ${f}`); if (!existsSync(join(dirFotos, 'mini', f))) throw new Error(`falta la pequeña de ${f}`); fotos[k] = c[k]; }
}
// Lo que pesa cada una sin discos, según su marca (en-vacio.txt) → { clave: [de, a, 'brazo' o de qué depende] }, sin lo que sobre
const vacio = {};
for (const l of readFileSync(join(aqui, 'en-vacio.txt'), 'utf8').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  const [k, kg, , como = ''] = l.split('|').map((x) => x.trim()), [de, a = de] = kg.split('-').map(Number);
  if (!vistos.has(k)) throw new Error(`en-vacio.txt: ${k} no es de ninguna máquina`);
  if (vacio[k] || !(de > 0) || !(a >= de)) throw new Error(`en-vacio.txt: revisa ${k}`);
  vacio[k] = como ? [de, a, como] : a > de ? [de, a] : [de];
}
writeFileSync(join(raiz, `web/maquinas/lista-${V}.json`), JSON.stringify({ v: V, marcas: MARCAS, series, urls, fotos, vacio, m }));
writeFileSync(join(raiz, 'web/src/datos/maquinas-version.json'), `${JSON.stringify({ v: V, n: m.length })}\n`);
const cuenta = (f) => Object.entries(todas.reduce((o, x) => { for (const k of [].concat(f(x))) o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
console.log(`${m.length} máquinas\npor marca: ${cuenta((x) => x.marca)}\npor tipo: ${cuenta((x) => x.tipos)}`);
if (process.env.FUERA) console.log(`\nfuera (${fuera.length}):\n${fuera.join('\n')}`);
if (process.env.VER) for (const x of todas) console.log(`${x.marca} | ${x.serie} | ${x.nombre} | ${x.tipos.join('+')} | ${x.carga || '-'} | ${x.codigo || ''}`);
