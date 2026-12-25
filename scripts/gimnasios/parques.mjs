// (25/12/2026, encargo de Pelayo) Los parques con barras, las zonas de ejercicio al aire libre y las pistas de atletismo de España, de lo
// recogido de OpenStreetMap (ODbL; recoger-parques.mjs, en la rama «gimnasios») → web/gimnasios/fuera-<fecha>.json.
//   GEO=<es-atlas/es> node scripts/gimnasios/parques.mjs <gimnasios-datos/parques> <aaaammdd>
// Junta los aparatos de un mismo sitio, quita lo que no es para todos (gimnasios, recintos privados, circuitos de mayores) y le pone a
// cada uno el nombre del parque o del recinto donde está y la calle más cercana.
import { readFileSync, writeFileSync } from 'node:fs';
import { norm, municipioDe, PROVINCIAS } from './geo.mjs';
const [de, fecha] = process.argv.slice(2), lee = (n) => JSON.parse(readFileSync(`${de}/${n}.json`, 'utf8'));
const cuenta = {}; const suma = (k, n = 1) => { cuenta[k] = (cuenta[k] || 0) + n; };
const centro = (e) => (e.lat != null ? [e.lon, e.lat] : e.center ? [e.center.lon, e.center.lat] : [(e.bounds.minlon + e.bounds.maxlon) / 2, (e.bounds.minlat + e.bounds.maxlat) / 2]);
const MX = 111320 * Math.cos((40 * Math.PI) / 180), MY = 110950;
const metros = ([x1, y1], [x2, y2]) => Math.hypot((x1 - x2) * 111320 * Math.cos((y1 * Math.PI) / 180), (y1 - y2) * MY);
const nombreDe = (t) => (t['name:es'] || t.name || '').replace(/\s+/g, ' ').trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase());

// ---------- Los nombres de alrededor: parques, recintos y calles ----------
const conCaja = (xs) => xs.filter((e) => e.bounds && nombreDe(e.tags)).map((e) => ({ n: nombreDe(e.tags), t: e.tags, b: e.bounds, area: (e.bounds.maxlon - e.bounds.minlon) * (e.bounds.maxlat - e.bounds.minlat) })).sort((a, b) => a.area - b.area);
const PARQUES = conCaja(lee('parques')), RECINTOS = conCaja(lee('recintos'));
// (dentro de su caja: la forma no la pedimos; el más pequeño que lo contiene. Si es enorme, un monte entero, no dice nada)
const dentroDe = (xs, [x, y], cual = () => true) => xs.find((p) => x >= p.b.minlon && x <= p.b.maxlon && y >= p.b.minlat && y <= p.b.maxlat && cual(p) && metros([p.b.minlon, p.b.minlat], [p.b.maxlon, p.b.maxlat]) < 4000);
const rejilla = new Map(), PASO = 0.002, casilla = (x, y) => `${Math.floor(x / PASO)},${Math.floor(y / PASO)}`;
const vistas = new Set();
for (const w of [...lee('calles'), ...lee('calles_pistas')]) {
  if (vistas.has(w.id)) continue; vistas.add(w.id);
  const n = nombreDe(w.tags); if (/^(motorway|trunk|service|cycleway|steps|track|path)/.test(w.tags.highway) || !n) continue;
  for (let i = 1; i < w.geometry.length; i++) { const a = w.geometry[i - 1], b = w.geometry[i], s = { n, a: [a.lon, a.lat], b: [b.lon, b.lat] };
    for (let x = Math.floor(Math.min(a.lon, b.lon) / PASO); x <= Math.floor(Math.max(a.lon, b.lon) / PASO); x++) for (let y = Math.floor(Math.min(a.lat, b.lat) / PASO); y <= Math.floor(Math.max(a.lat, b.lat) / PASO); y++) { const k = `${x},${y}`; if (!rejilla.has(k)) rejilla.set(k, []); rejilla.get(k).push(s); } }
}
function calleDe([x, y], tope) {
  let mejor = null, d0 = tope; const cx = Math.floor(x / PASO), cy = Math.floor(y / PASO);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of rejilla.get(`${cx + i},${cy + j}`) || []) {
    const ax = (s.a[0] - x) * MX, ay = (s.a[1] - y) * MY, bx = (s.b[0] - x) * MX, by = (s.b[1] - y) * MY, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy);
    if (d < d0) { d0 = d; mejor = s.n; }
  }
  return mejor;
}
const PRIVADO = /^(private|no|customers|members|permit|residents)$/;
// Un nombre que solo dice lo que es no ayuda a encontrarlo
const SOSO = /^(zona|area|espacio|espai|parque|parc|circuito|circuit|aparatos?|barras?|gimnasio|gimnas|pista|pistas|pistes)?( ?(de|d|para|al|del|el|la|les|les|deportiva|esportiva|deportivo|esportiu|municipal|publico|exterior|urbano|urban|aire|libre|lliure|aire lliure|calistenia|calisthenics|cal listenia|street|workout|fitness|gimnasia|ejercicios?|exercicis?|salud|salut|saludable|biosaludable|biosaudable|barras?|dominadas|musculacion|atletismo|atletisme|carrera|running|correr|entrenamiento|\d+ ?m?))*$/;
const util = (n) => (n && !SOSO.test(norm(n)) ? n : '');

// ---------- Los sitios con aparatos ----------
const BARRAS = /cal+is?th?en|callisten|clisthen|calisten|cal listen|street ?work ?out|\bwork ?out\b|\bbarras\b|\bbarres\b|dominad|parkour/, DE_BARRAS = new Set(['horizontal_bar', 'parallel_bars', 'horizontal_ladder', 'rings', 'pull_up', 'pull-up', 'dip']);
const MAYORES = /mayores|gent gran|terc?eira idade|tercera edad|adineko|biosal|biosau|geri[aá]tr|petanca|passejar|fisioterap/, DE_MAYORES = new Set(['elliptical_trainer', 'air_walker', 'exercise_bike', 'steering_wheel', 'ab_twist', 'stepper', 'back_massager', 'rider', 'ski_swing', 'rudder', 'maquinas_para_personas_mayores', 'Bancos_con_pedales']);
const DENTRO = /\bgym\b|fitness (club|center|centre)|cross ?fit|\bbox\b|pilates|yoga|studio|training|tai ?chi|kung|karate|wushu|escuela|academia|nutrition|entrenador|instituto|sala de/;
const brutos = lee('estaciones').filter((e) => {
  const t = e.tags, n = norm(nombreDe(t));
  if (PRIVADO.test(t.access || '')) { suma('aparatos en privado'); return false; }
  if (t.building || t.leisure === 'fitness_centre' || t.indoor === 'yes' || (DENTRO.test(n) && !BARRAS.test(n)) || (/^gimnasio (?!al aire|exterior|urbano|publico)/.test(n))) { suma('aparatos de dentro'); return false; }
  return true;
}).map((e) => ({ e, p: centro(e), barras: BARRAS.test(norm([e.tags.sport, e.tags.name, e.tags.description, e.tags.fitness_station].join(' '))) || DE_BARRAS.has(e.tags.fitness_station) || Object.keys(e.tags).some((k) => /^fitness_station:(parallel_bars|horizontal_bar|horizontal_ladder|rings)/.test(k) && e.tags[k] !== 'no'),
  mayores: MAYORES.test(norm([e.tags.name, e.tags.description, e.tags.fitness_station].join(' '))) || DE_MAYORES.has(e.tags.fitness_station) }));
// Los que están a menos de 90 m unos de otros son el mismo sitio
const padre = brutos.map((_, i) => i), raiz = (i) => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; };
const g2 = new Map(); brutos.forEach((b, i) => { const k = casilla(...b.p); if (!g2.has(k)) g2.set(k, []); g2.get(k).push(i); });
brutos.forEach((b, i) => { const cx = Math.floor(b.p[0] / PASO), cy = Math.floor(b.p[1] / PASO); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (const j of g2.get(`${cx + x},${cy + y}`) || []) if (j < i && metros(b.p, brutos[j].p) < 90) padre[raiz(i)] = raiz(j); });
const grupos = new Map(); brutos.forEach((b, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(b); });
const sitios = [];
for (const xs of grupos.values()) {
  const conBarras = xs.filter((x) => x.barras), barras = conBarras.length > 0;
  if (!barras && xs.every((x) => x.mayores)) { suma('solo de mayores'); continue; }
  const p = (barras ? conBarras : xs)[0].p, propio = xs.map((x) => util(nombreDe(x.e.tags))).find(Boolean) || '';
  sitios.push({ k: barras ? 'b' : 'e', p, n: propio || dentroDe(PARQUES, p)?.n || '', calle: calleDe(p, 75) || '', luz: xs.some((x) => /^(yes|24\/7|automatic|dusk)/.test(x.e.tags.lit || '')) });
}
// ---------- Las pistas ----------
const largo = (b) => (b ? Math.round(metros([b.minlon, b.minlat], [b.maxlon, b.maxlat])) : 0);
const pistas = [];
for (const e of lee('pistas')) {
  const t = e.tags, p = centro(e), n = norm(nombreDe(t)), l = largo(e.bounds);
  if (PRIVADO.test(t.access || '')) { suma('pistas privadas'); continue; }
  if (/velodrom|motocros|karting|hipodrom|canodrom|^circuit/.test(n) && !/atletis/.test(n)) { suma('velódromos y circuitos'); continue; }
  if (t.leisure !== 'track' && !/atletis|estadi|stadi|polideport|poliesport|pist|deportiv|esportiu|kirol/.test(n)) { suma('clubes con atletismo entre lo suyo'); continue; }
  // La vuelta de 400 m (la calle 1 y sus ocho calles) mide de punta a punta entre 175 y 250 m
  const entera = t.leisure === 'track' && l >= 175 && l <= 250, atletismo = /athletics/.test(t.sport) || /atletis|athletic/.test(n) || t.athletics || /^(tartan|synthetic|rubber)$/.test(t.surface || '') || Number(t.lanes) >= 4;
  if (t.leisure === 'track' && !(entera && (atletismo || e.type === 'relation' || t.area === 'yes' || t.type === 'multipolygon' || /running/.test(t.sport))) && !(atletismo && l >= 120 && l < 420)) { suma('pistas que no son de atletismo'); continue; }
  const rec = dentroDe(RECINTOS, p, (r) => /sports_centre|stadium/.test(r.t.leisure || '')) || dentroDe(RECINTOS, p);
  if (/^velodrom/.test(norm(rec?.n || '')) && !atletismo) { suma('velódromos y circuitos'); continue; }
  if (/\barmada\b|militar|ejercito|guardia civil|policia|cuartel|acuartelamiento|base aerea/.test(norm(`${rec?.n || ''} ${n}`))) { suma('pistas militares'); continue; }
  if (rec && (rec.t.landuse === 'military' || /police/.test(rec.t.amenity || ''))) { suma('pistas militares'); continue; }
  pistas.push({ p, n: util(nombreDe(t)) || rec?.n || dentroDe(PARQUES, p)?.n || '', calle: calleDe(p, 200) || '', entera, tartan: /^(tartan|synthetic|rubber)$/.test(t.surface || ''), cole: !!rec && /school|university|college/.test(rec.t.amenity || ''), luz: /^(yes|24\/7)/.test(t.lit || ''), l, sitio: t.leisure !== 'track' });
}
// La misma pista dibujada dos veces (la calle y el recinto, o las dos rectas): se queda la entera
pistas.sort((a, b) => Number(b.entera) - Number(a.entera) || Number(a.sitio) - Number(b.sitio) || b.l - a.l);
const buenas = []; for (const x of pistas) { const y = buenas.find((z) => metros(z.p, x.p) < 180); if (y) { if (!y.n) y.n = x.n; y.tartan ||= x.tartan; y.luz ||= x.luz; suma('pistas repetidas'); } else buenas.push(x); }

// ---------- Al archivo ----------
const muns = new Map(), red = (v) => Math.round(v * 1e5) / 1e5, filas = [];
const mete = (k, x, marcas) => {
  const m = municipioDe(...x.p); if (!m) { suma('sin municipio'); return; }
  if (!muns.has(m.id)) muns.set(m.id, [m.nombre.replace(/^\p{Ll}/u, (c) => c.toUpperCase()), m.prov]);
  filas.push([k, m.id, x.n, x.n && norm(x.n) === norm(x.calle) ? '' : x.calle, red(x.p[1]), red(x.p[0]), marcas]);
};
for (const x of sitios) mete(x.k, x, x.luz ? 'l' : '');
for (const x of buenas) mete('p', x, [x.entera && 'v', x.tartan && 't', x.cole && 'c', x.luz && 'l'].filter(Boolean).join(''));
const ids = [...muns.keys()].sort((a, b) => muns.get(a)[0].localeCompare(muns.get(b)[0], 'es')), prov = [...new Set(ids.map((i) => muns.get(i)[1]))].sort();
filas.sort((a, b) => ids.indexOf(a[1]) - ids.indexOf(b[1]) || 'bep'.indexOf(a[0]) - 'bep'.indexOf(b[0]) || a[2].localeCompare(b[2], 'es'));
const x = { v: 1, fecha: `${fecha.slice(6)}/${fecha.slice(4, 6)}/${fecha.slice(0, 4)}`, provincias: prov.map((p) => PROVINCIAS[p]), municipios: ids.map((i) => [muns.get(i)[0], prov.indexOf(muns.get(i)[1])]), s: filas.map(([k, m, ...r]) => [k, ids.indexOf(m), ...r]) };
writeFileSync(new URL(`../../web/gimnasios/fuera-${fecha}.json`, import.meta.url), JSON.stringify(x) + '\n');
const de_ = (k) => x.s.filter((y) => y[0] === k); console.log(cuenta);
console.log({ barras: de_('b').length, ejercicio: de_('e').length, pistas: de_('p').length, 'pistas enteras': de_('p').filter((y) => y[6].includes('v')).length, municipios: ids.length, 'sin nombre ni calle': x.s.filter((y) => !y[2] && !y[3]).length, KB: Math.round(JSON.stringify(x).length / 1024) });
