// (18/12/2026) Vuelve a apuntar lo que tarda cada prueba en GitHub, para que los trozos sigan igualados al crecer.
//   node scripts/tiempos-ci.mjs <número de la ejecución de «Pruebas y publicación»>
// Lee el registro de esa ejecución (gh run view --log): cada trozo de «npm test» escribe «── test/x.mjs: 12.3 s» al
// acabar cada archivo (scripts/pruebas.mjs) y cada trozo de la prueba de punta a punta, «── <parte>: 45 s» al acabar cada
// parte (test/e2e.test.mjs, con FBE_INFORME). Lo pone en test/pruebas-tiempos.json y test/e2e-tiempos.json; lo que no se
// haya pasado en esa ejecución conserva su tiempo de antes. Necesita «gh» con acceso al repositorio.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const run = process.argv[2];
if (!/^\d+$/.test(run || '')) { console.log('Uso: node scripts/tiempos-ci.mjs <número de la ejecución>'); process.exit(1); }
const log = execFileSync('gh', ['run', 'view', run, '--log'], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });

export function tiemposDelRegistro(texto) {
  const pruebas = {}, e2e = {};
  for (const l of texto.split('\n')) {
    const m = /^(pruebas|e2e) \(\d+\)\t[^\t]*\t\S+ ── (.+): ([\d.]+) s\s*$/.exec(l);
    if (!m) continue;
    // (si una parte se repitió, vale la primera vez)
    const dest = m[1] === 'pruebas' ? pruebas : e2e;
    if (!(m[2] in dest)) dest[m[2]] = Number(m[3]);
  }
  return { pruebas, e2e };
}

function juntar(nuevos, destino, redondeo) {
  const ruta = new URL(`../test/${destino}`, import.meta.url);
  const antes = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : {};
  for (const [k, s] of Object.entries(nuevos)) antes[k] = Math.max(redondeo, Math.round(s / redondeo) * redondeo);
  const orden = Object.fromEntries(Object.keys(antes).sort((a, b) => a.localeCompare(b, 'es')).map((k) => [k, Math.round(antes[k] * 10) / 10]));
  writeFileSync(ruta, `${JSON.stringify(orden, null, 1)}\n`);
  console.log(`${destino}: ${Object.keys(nuevos).length} tiempos nuevos (${Object.keys(orden).length} en total)`);
}
const { pruebas, e2e } = tiemposDelRegistro(log);
if (!Object.keys(pruebas).length && !Object.keys(e2e).length) { console.log('No hay tiempos en ese registro (¿es una ejecución de antes del 18/12/2026?)'); process.exit(1); }
juntar(pruebas, 'pruebas-tiempos.json', 0.1);
juntar(e2e, 'e2e-tiempos.json', 1);
