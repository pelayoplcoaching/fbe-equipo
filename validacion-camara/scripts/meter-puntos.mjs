#!/usr/bin/env node
// Lo contrario de sacar-puntos.mjs: con los archivos de validacion-camara/puntos/, deja local/manifiesto.json y local/cache/pose
// como si se hubieran pasado los vídeos, para poder ejecutar probar-contador.mjs y comparar.mjs sin tenerlos.
// No toca nada si en esta máquina ya hay un local/manifiesto.json hecho con los vídeos.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { BANCO, RUTA_MANIFIESTO, asegurar, leerJson, escribirJson, rutaPose } from './lib/comun.mjs';
import { desempaquetar } from './lib/puntos.mjs';

const dir = join(BANCO, 'puntos');
if (!existsSync(dir)) { console.error('Falta validacion-camara/puntos/ (lo escribe sacar-puntos.mjs donde están los vídeos).'); process.exit(1); }
const hay = leerJson(RUTA_MANIFIESTO);
if (hay && !hay.solo_puntos) { console.error('Aquí ya hay un local/manifiesto.json hecho con los vídeos: no se toca.'); process.exit(1); }
const videos = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json.gz')).sort()) {
  for (const s of JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString('utf8')).series) {
    const { video, pose } = desempaquetar(s);
    asegurar(dirname(rutaPose(video.id)));
    writeFileSync(rutaPose(video.id), JSON.stringify(pose));
    videos.push(video);
  }
}
escribirJson(RUTA_MANIFIESTO, { solo_puntos: true, videos });
console.log(`${videos.length} series listas: node validacion-camara/scripts/probar-contador.mjs`);
