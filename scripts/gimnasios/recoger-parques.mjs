// Los parques de calistenia y las pistas de atletismo de España, de OpenStreetMap (ODbL). node recoger-parques.mjs <carpeta>
import { mkdirSync, writeFileSync } from 'node:fs';
import { pedir } from './red.mjs';
const fuera = `${process.argv[2] || 'gimnasios-datos'}/parques`; mkdirSync(fuera, { recursive: true });
const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function overpass(q) {
  let ultimo = null;
  for (let v = 0; v < 3; v++) for (const s of SERVIDORES) {
    try {
      const r = await pedir(s, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'content-type': 'application/x-www-form-urlencoded' }, tope: 400000, intentos: 1, pausa: 5000 });
      if (r?.ok) { const j = await r.json(); if (!/runtime error|timed out/i.test(j.remark || '')) return j; ultimo = j.remark; } else ultimo = `HTTP ${r?.status} ${s}`;
    } catch (e) { ultimo = String(e); }
  }
  throw new Error(ultimo);
}
const Z = 'area["ISO3166-1"="ES"][admin_level=2]->.e;';
const CONSULTAS = {
  // las estaciones de ejercicio al aire libre (también las de mayores: se separan al unir por lo que dicen tener)
  estaciones: `[out:json][timeout:360];${Z}(nwr[leisure=fitness_station](area.e);nwr[sport~"calisthenics|street_workout"](area.e);nwr[leisure=pitch][sport~"fitness|exercise"](area.e););out center tags;`,
  pistas: `[out:json][timeout:360];${Z}(nwr[leisure=track][sport~"athletics|running"](area.e);nwr[leisure=stadium][sport~"athletics"](area.e);nwr[leisure=sports_centre][sport~"athletics"](area.e););out center bb tags;`,
  // la calle más cercana a cada estación y el recinto de cada pista: para decir dónde están las que no tienen nombre
  calles: `[out:json][timeout:360];${Z}(nwr[leisure=fitness_station](area.e);nwr[sport~"calisthenics|street_workout"](area.e);nwr[leisure=pitch][sport~"fitness|exercise"](area.e);)->.x;way(around.x:70)[highway][name];out geom tags;`,
  recintos: `[out:json][timeout:360];${Z}(nwr[leisure=track][sport~"athletics|running"](area.e);nwr[leisure=stadium][sport~"athletics"](area.e);nwr[leisure=sports_centre][sport~"athletics"](area.e);)->.x;(nwr(around.x:120)[leisure~"^(sports_centre|stadium|park|recreation_ground)$"][name];nwr(around.x:120)[amenity~"^(school|university|college)$"][name];nwr(around.x:120)[landuse=military][name];);out center bb tags;`,
  calles_pistas: `[out:json][timeout:360];${Z}(nwr[leisure=track][sport~"athletics|running"](area.e);)->.x;way(around.x:120)[highway][name];out geom tags;`,
  // el parque en el que está cada uno, para ponerle nombre
  parques: `[out:json][timeout:360];${Z}(nwr[leisure=fitness_station](area.e);nwr[sport~"calisthenics|street_workout"](area.e););node(w)->.x;(way[leisure=park][name](area.e););out center bb tags;`,
};
const informe = { cuando: new Date().toISOString(), osm: {} };
const SOLO = (process.argv[3] || '').split(',').filter(Boolean);
for (const [n, q] of Object.entries(CONSULTAS)) {
  if (SOLO.length && !SOLO.includes(n)) continue;
  try { const j = await overpass(q); writeFileSync(`${fuera}/${n}.json`, JSON.stringify(j.elements)); informe.osm[n] = { n: j.elements.length, base: j.osm3s?.timestamp_osm_base }; } catch (e) { informe.osm[n] = String(e); }
}
writeFileSync(`${fuera}/informe.json`, JSON.stringify(informe)); console.log(JSON.stringify(informe, null, 1));
