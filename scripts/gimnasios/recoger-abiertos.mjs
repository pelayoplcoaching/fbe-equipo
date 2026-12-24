// Los datos abiertos: All the Places (CC0, cadenas) y OpenStreetMap (ODbL, toda España).
// node scripts/gimnasios/recoger-abiertos.mjs <carpeta>
import { mkdirSync, writeFileSync } from 'node:fs';
import { pedir } from './red.mjs';
const fuera = process.argv[2] || 'gimnasios-datos'; mkdirSync(`${fuera}/abiertos`, { recursive: true });
const guardar = (n, x) => writeFileSync(`${fuera}/abiertos/${n}.json`, JSON.stringify(x));
const informe = { cuando: new Date().toISOString() };

// --- All the Places: solo lo de España
const ARANAS = ['basic_fit', 'vivagym_es_pt', 'fitness_park', 'anytime_fitness', 'go_fit', 'supera', 'beone_es', 'f45_training', 'snap_fitness', 'orangetheory_fitness', 'l_orange_bleue'];
const enEspana = ([lon, lat]) => (lat > 35.1 && lat < 43.9 && lon > -9.5 && lon < 4.5) || (lat > 27.5 && lat < 29.5 && lon > -18.3 && lon < -13.3);
try { const r = await pedir('https://data.alltheplaces.xyz/runs/latest.json'); informe.atp = await r.json(); } catch (e) { informe.atp = String(e); }
informe.aranas = {};
for (const a of ARANAS) {
  try {
    const run = informe.atp?.run_id || '2026-12-12-13-32-53';
    let r = null;
    for (const u of [`https://alltheplaces-data.openaddresses.io/runs/latest/output/${a}.geojson`, `https://alltheplaces-data.openaddresses.io/runs/${run}/output/${a}.geojson`, `https://data.alltheplaces.xyz/runs/latest/output/${a}.geojson`]) { r = await pedir(u); if (r?.ok) break; }
    if (!r?.ok) { informe.aranas[a] = `HTTP ${r?.status}`; continue; }
    const j = await r.json();
    const es = j.features.filter((f) => (f.properties['addr:country'] ? f.properties['addr:country'] === 'ES' : f.geometry && enEspana(f.geometry.coordinates)));
    guardar(`atp-${a}`, es.map((f) => ({ ...f.properties, _c: f.geometry?.coordinates || null })));
    informe.aranas[a] = { total: j.features.length, es: es.length };
  } catch (e) { informe.aranas[a] = String(e); }
}

// --- OpenStreetMap, por Overpass (tres servidores, por si uno está lleno)
const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q) {
  let ultimo = null;
  for (let v = 0; v < 2; v++) for (const s of SERVIDORES) {
    try {
      const r = await pedir(s, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'content-type': 'application/x-www-form-urlencoded' }, tope: 400000, intentos: 1, pausa: 5000 });
      if (r?.ok) { const j = await r.json(); if (!/runtime error|timed out/i.test(j.remark || '')) return j; ultimo = j.remark; } else ultimo = `HTTP ${r?.status} ${s}`;
    } catch (e) { ultimo = String(e); }
  }
  throw new Error(ultimo);
}
const Z = 'area["ISO3166-1"="ES"][admin_level=2]->.e;';
const CONSULTAS = {
  gimnasios: `[out:json][timeout:360];${Z}(nwr[leisure=fitness_centre](area.e);nwr[amenity=gym](area.e);nwr[leisure=sports_centre][sport~"fitness|weightlifting|crossfit|powerlifting|bodybuilding"](area.e);nwr[sport~"crossfit|weightlifting|powerlifting|bodybuilding"][name](area.e);nwr[club=sport][sport~"fitness|crossfit"](area.e););out center tags;`,
  polideportivos: `[out:json][timeout:360];${Z}nwr[leisure=sports_centre][name](area.e);out center tags;`,
};
informe.osm = {};
for (const [n, q] of Object.entries(CONSULTAS)) {
  try { const j = await overpass(q); guardar(`osm-${n}`, j.elements); informe.osm[n] = { n: j.elements.length, base: j.osm3s?.timestamp_osm_base }; } catch (e) { informe.osm[n] = String(e); }
}
guardar('informe', informe); console.log(JSON.stringify(informe, null, 1));
