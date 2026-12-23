#!/usr/bin/env node
// Descarga a local/originales (fuera de Git) lo que dice fuentes.json, comprueba cada archivo con su suma (md5 o sha256) y
// descomprime lo que haga falta. Se puede repetir: lo que ya está bien no se vuelve a bajar. Nada se sube a ningún sitio.
//
//   node validacion-camara/scripts/descargar.mjs [--solo=mm-fit,mm-cleanjerk,landmine,osf-5ejcp]
import { existsSync, statSync, createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { BANCO, ORIGINALES, asegurar, leerJson, argumentos } from './lib/comun.mjs';

const arg = argumentos();
const solo = arg.solo ? String(arg.solo).split(',') : null;
const AGENTE = 'validacion-interna/1.0';
const suma = (f, tipo) => new Promise((ok, mal) => { const h = createHash(tipo); createReadStream(f).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', mal); });
async function bien(f, a) {
  if (!existsSync(f) || (a.bytes && statSync(f).size !== a.bytes)) return false;
  if (a.md5) return (await suma(f, 'md5')) === a.md5;
  if (a.sha256) return (await suma(f, 'sha256')) === a.sha256;
  return true;
}
let fallos = 0;
for (const [clave, fuente] of Object.entries(leerJson(join(BANCO, 'fuentes.json')).fuentes)) {
  if (solo && !solo.includes(clave)) continue;
  console.log(`\n${fuente.nombre} · ${fuente.licencia}\n${fuente.url}`);
  for (const a of fuente.archivos || []) {
    const destino = join(ORIGINALES, a.destino);
    if (a.zip_remoto) {
      // unos pocos archivos de un .zip grande, sin bajarlo entero
      const r = spawnSync('python3', ['-I', join(BANCO, 'scripts/lib/zip_remoto.py'), a.zip_remoto, asegurar(destino), a.patron], { stdio: 'inherit' });
      if (r.status !== 0) { fallos++; console.log(`  ✗ ${a.destino}`); }
      continue;
    }
    asegurar(dirname(destino));
    if (await bien(destino, a)) console.log(`  ✓ ${a.destino} (ya estaba)`);
    else {
      console.log(`  ↓ ${a.destino} (${a.bytes ? `${Math.round(a.bytes / 1e6)} MB` : '?'})`);
      // -C -: sigue por donde iba si se cortó
      spawnSync('curl', ['-sS', '-L', '-A', AGENTE, '--retry', '5', '--retry-delay', '20', '-C', '-', '-o', destino, a.url], { stdio: 'inherit' });
      if (!(await bien(destino, a))) { fallos++; console.log(`  ✗ ${a.destino}: no coincide con su suma de comprobación (¿descarga a medias? repite la orden)`); continue; }
      console.log('  ✓ comprobado');
    }
    if (a.descomprimir) {
      const en = asegurar(join(ORIGINALES, a.descomprimir.en));
      const args = ['-q', '-n', destino, ...(a.descomprimir.solo || []), '-d', en, ...(a.descomprimir.sin ? ['-x', a.descomprimir.sin] : [])];
      const r = spawnSync('unzip', args, { stdio: 'inherit' });
      if (r.status > 1) { fallos++; console.log(`  ✗ no se ha podido descomprimir ${a.destino}`); }
    }
  }
}
console.log(fallos ? `\n${fallos} archivos con problemas` : '\nTodo descargado y comprobado. Ahora: node validacion-camara/scripts/preparar.mjs');
process.exit(fallos ? 1 : 0);
