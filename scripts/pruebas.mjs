// (18/12/2026) Las pruebas de «npm test», en trozos para pasarlas a la vez en GitHub (de unos 20 minutos a unos 7).
// La lista es la de «npm test» en package.json, en el mismo orden: no hay otra que mantener.
//   node scripts/pruebas.mjs                 todas, una detrás de otra (como npm test, pero sigue tras un fallo)
//   FBE_TROZO=2/3 node scripts/pruebas.mjs   solo el trozo 2 de 3
//   FBE_INFORME=x.json                       al acabar, lo que ha tardado cada una y las que han fallado
// El reparto usa lo que tardó cada prueba en GitHub (test/pruebas-tiempos.json, en segundos): se van dando, de la más
// larga a la más corta, al trozo que menos lleva. Una prueba nueva, sin tiempo apuntado, cuenta como la mediana.
// Dentro de cada trozo se pasan en el orden de package.json.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const raiz = new URL('..', import.meta.url).pathname;

export function listaPruebas(pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))) {
  return pkg.scripts.test.split('&&').map((s) => s.trim()).map((s) => {
    const m = /^node (test\/[\w.-]+\.mjs)$/.exec(s);
    if (!m) throw new Error(`«npm test» tiene algo que no es «node test/….mjs»: ${s}`);
    return m[1];
  });
}

export function leerTiempos() {
  try { return JSON.parse(readFileSync(new URL('../test/pruebas-tiempos.json', import.meta.url), 'utf8')); } catch { return {}; }
}

export function repartir(lista, trozos, tiempos = {}) {
  const conocidos = lista.map((f) => tiempos[f]).filter((s) => typeof s === 'number').sort((a, b) => a - b);
  const mediana = conocidos.length ? conocidos[Math.floor(conocidos.length / 2)] : 1;
  const cargas = Array(trozos).fill(0);
  const de = new Map();
  const orden = lista.map((f, i) => ({ f, i, s: typeof tiempos[f] === 'number' ? tiempos[f] : mediana }))
    .sort((a, b) => b.s - a.s || a.i - b.i);
  for (const { f, s } of orden) {
    const t = cargas.indexOf(Math.min(...cargas));
    cargas[t] += s;
    de.set(f, t);
  }
  return Array.from({ length: trozos }, (_, t) => lista.filter((f) => de.get(f) === t));
}

function pasar(archivo) {
  return new Promise((resolve) => {
    const h = spawn(process.execPath, [archivo], { cwd: raiz, stdio: 'inherit' });
    h.on('close', (codigo, senal) => resolve(codigo === 0 && !senal));
    h.on('error', () => resolve(false));
  });
}

async function principal() {
  const lista = listaPruebas();
  const [trozo, trozos] = (/^(\d+)\/(\d+)$/.exec(process.env.FBE_TROZO || '') || [0, 1, 1]).slice(1).map(Number);
  const mias = trozos > 1 ? repartir(lista, trozos, leerTiempos())[trozo - 1] : lista;
  console.log(`Pruebas${trozos > 1 ? ` (trozo ${trozo} de ${trozos})` : ''}: ${mias.length} de ${lista.length}`);
  const informe = { trozo: process.env.FBE_TROZO || null, tiempos: {}, fallidas: [] };
  const t0 = Date.now();
  for (const f of mias) {
    const t = Date.now();
    const bien = await pasar(f);
    informe.tiempos[f] = Math.round((Date.now() - t) / 100) / 10;
    if (!bien) { informe.fallidas.push(f); console.log(`\n✗ ${f} ha fallado (se sigue con las demás)\n`); }
    console.log(`── ${f}: ${informe.tiempos[f]} s`);
    // (después de cada una: si se corta a medias, lo hecho queda apuntado)
    if (process.env.FBE_INFORME) writeFileSync(process.env.FBE_INFORME, JSON.stringify(informe, null, 1));
  }
  const min = Math.round((Date.now() - t0) / 6000) / 10;
  if (informe.fallidas.length) {
    console.log(`\n${informe.fallidas.length} archivo(s) de pruebas han fallado (${min} min): ${informe.fallidas.join(' ')}`);
    process.exit(1);
  }
  console.log(`\nTodas bien: ${mias.length} archivos en ${min} min`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
