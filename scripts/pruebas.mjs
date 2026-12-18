// (18/12/2026) Las pruebas de «npm test», en trozos para pasarlas a la vez en GitHub (de unos 20 minutos a unos 7).
// La lista es la de «npm test» en package.json, en el mismo orden: no hay otra que mantener.
//   node scripts/pruebas.mjs                 todas, una detrás de otra (como npm test, pero sigue tras un fallo)
//   FBE_TROZO=2/3 node scripts/pruebas.mjs   solo el trozo 2 de 3
//   FBE_INFORME=x.json                       al acabar, lo que ha tardado cada una y las que han fallado
//   FBE_A_LA_VEZ=2 node scripts/pruebas.mjs  (18/12/2026, mantenimiento) varias a la vez en esta máquina: cada una sale
//                                            entera al acabar (sin mezclarse con las demás), de la más larga a la más corta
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

// (a la vez) El orden en que se van dando: de la más larga a la más corta (con los tiempos apuntados; las nuevas, como la
// mediana), para que al final no quede una larga sola mientras las demás esperan
export function colaPorTiempo(lista, tiempos = {}) {
  const conocidos = lista.map((f) => tiempos[f]).filter((s) => typeof s === 'number').sort((a, b) => a - b);
  const mediana = conocidos.length ? conocidos[Math.floor(conocidos.length / 2)] : 1;
  return lista.map((f, i) => ({ f, i, s: typeof tiempos[f] === 'number' ? tiempos[f] : mediana }))
    .sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.f);
}

function pasar(archivo, { guardar = false } = {}) {
  return new Promise((resolve) => {
    const trozos = [];
    const h = spawn(process.execPath, [archivo], { cwd: raiz, stdio: guardar ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
    if (guardar) { h.stdout.on('data', (d) => trozos.push(d)); h.stderr.on('data', (d) => trozos.push(d)); }
    const salida = () => Buffer.concat(trozos).toString('utf8');
    h.on('close', (codigo, senal) => resolve({ bien: codigo === 0 && !senal, salida: salida() }));
    h.on('error', (e) => resolve({ bien: false, salida: `${salida()}\n${e?.message || e}` }));
  });
}

async function principal() {
  const lista = listaPruebas();
  const [trozo, trozos] = (/^(\d+)\/(\d+)$/.exec(process.env.FBE_TROZO || '') || [0, 1, 1]).slice(1).map(Number);
  const mias = trozos > 1 ? repartir(lista, trozos, leerTiempos())[trozo - 1] : lista;
  console.log(`Pruebas${trozos > 1 ? ` (trozo ${trozo} de ${trozos})` : ''}: ${mias.length} de ${lista.length}`);
  const informe = { trozo: process.env.FBE_TROZO || null, tiempos: {}, fallidas: [] };
  const t0 = Date.now();
  const aLaVez = Math.max(1, Math.min(8, Number(process.env.FBE_A_LA_VEZ) || 1));
  const una = async (f) => {
    const t = Date.now();
    const { bien, salida } = await pasar(f, { guardar: aLaVez > 1 });
    informe.tiempos[f] = Math.round((Date.now() - t) / 100) / 10;
    if (aLaVez > 1) process.stdout.write(`\n━━ ${f}\n${salida}`);
    if (!bien) { informe.fallidas.push(f); console.log(`\n✗ ${f} ha fallado (se sigue con las demás)\n`); }
    console.log(`── ${f}: ${informe.tiempos[f]} s`);
    // (después de cada una: si se corta a medias, lo hecho queda apuntado)
    if (process.env.FBE_INFORME) writeFileSync(process.env.FBE_INFORME, JSON.stringify(informe, null, 1));
  };
  if (aLaVez > 1) {
    const cola = colaPorTiempo(mias, leerTiempos());
    console.log(`(${aLaVez} a la vez)`);
    await Promise.all(Array.from({ length: aLaVez }, async () => { for (let f = cola.shift(); f; f = cola.shift()) await una(f); }));
  } else for (const f of mias) await una(f);
  const min = Math.round((Date.now() - t0) / 6000) / 10;
  if (informe.fallidas.length) {
    console.log(`\n${informe.fallidas.length} archivo(s) de pruebas han fallado (${min} min): ${informe.fallidas.join(' ')}`);
    process.exit(1);
  }
  console.log(`\nTodas bien: ${mias.length} archivos en ${min} min`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
