// (18/12/2026) Vuelve a apuntar lo que tarda cada prueba en GitHub, para que los trozos sigan igualados al crecer.
//   node scripts/tiempos-ci.mjs <número de la ejecución de «Pruebas y publicación»>
// Baja los informes que deja cada trozo (artefactos «tiempos-pruebas-N» y «tiempos-e2e-N»), y pone sus tiempos en
// test/pruebas-tiempos.json (archivos de «npm test») y test/e2e-tiempos.json (partes de la prueba de punta a punta).
// Lo que no se haya pasado en esa ejecución conserva su tiempo de antes. Necesita «gh» con acceso al repositorio.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const run = process.argv[2];
if (!/^\d+$/.test(run || '')) { console.log('Uso: node scripts/tiempos-ci.mjs <número de la ejecución>'); process.exit(1); }
const dir = mkdtempSync(join(tmpdir(), 'tiempos-'));
execFileSync('gh', ['run', 'download', run, '-p', 'tiempos-*', '-D', dir], { stdio: 'inherit' });

function juntar(prefijo, archivo, destino, redondeo) {
  const ruta = new URL(`../test/${destino}`, import.meta.url);
  const antes = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : {};
  let n = 0;
  for (const sub of readdirSync(dir).filter((d) => d.startsWith(prefijo))) {
    const f = join(dir, sub, archivo);
    if (!existsSync(f)) continue;
    for (const [k, s] of Object.entries(JSON.parse(readFileSync(f, 'utf8')).tiempos || {})) { antes[k] = Math.max(redondeo, Math.round(s / redondeo) * redondeo); n++; }
  }
  const orden = Object.fromEntries(Object.keys(antes).sort((a, b) => a.localeCompare(b, 'es')).map((k) => [k, antes[k]]));
  writeFileSync(ruta, `${JSON.stringify(orden, null, 1)}\n`);
  console.log(`${destino}: ${n} tiempos nuevos (${Object.keys(orden).length} en total)`);
}
juntar('tiempos-pruebas-', 'pruebas-informe.json', 'pruebas-tiempos.json', 0.1);
juntar('tiempos-e2e-', 'e2e-partes.json', 'e2e-tiempos.json', 1);
