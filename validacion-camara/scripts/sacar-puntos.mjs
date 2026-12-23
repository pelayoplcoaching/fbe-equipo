#!/usr/bin/env node
// Los puntos del cuerpo de cada vídeo del banco, en pocos megas y sin ninguna imagen, para poder medir un cambio del contador en
// otra máquina que no tenga los vídeos (los saca pose.mjs y se quedan en local/cache/pose; esto los junta y los encoge).
// De cada fotograma: el momento y 13 puntos (nariz, hombros, codos, muñecas, caderas, rodillas y tobillos) con x, y y visibilidad.
// Solo de las series que tienen repeticiones contadas, que son las que mide probar-contador.mjs.
//   node validacion-camara/scripts/sacar-puntos.mjs [--filtro=<regex>]   → validacion-camara/puntos/<fuente>.json.gz
// En la otra máquina: node validacion-camara/scripts/meter-puntos.mjs, y ya funciona probar-contador.mjs.
import { existsSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { BANCO, asegurar, leerManifiesto, leerJson, leerPose, argumentos, esNum } from './lib/comun.mjs';
import { empaquetar } from './lib/puntos.mjs';

const arg = argumentos(), dir = asegurar(join(BANCO, 'puntos'));
const anotado = Object.fromEntries((leerJson(join(BANCO, 'manifiesto.json'))?.videos || []).map((v) => [v.id, v]));
if (!arg.filtro) for (const f of readdirSync(dir)) if (/\.json\.gz$/.test(f)) rmSync(join(dir, f));
const porFuente = {}; let sinPose = 0, sinReps = 0;
for (const v of leerManifiesto({ filtro: arg.filtro })) {
  if (!esNum(anotado[v.id]?.reps_completas ?? v.reps?.completas)) { sinReps++; continue; }
  // (los vídeos propios no salen nunca de local/)
  if (v.fuente === 'propios' || !anotado[v.id]) continue;
  const pose = leerPose(v.id, 'vivo');
  if (!pose?.fotos?.length) { sinPose++; continue; }
  (porFuente[v.fuente] ||= []).push(empaquetar(v, pose));
}
let total = 0, series = 0;
for (const [k, l] of Object.entries(porFuente)) {
  const f = join(dir, `${k}.json.gz`);
  writeFileSync(f, gzipSync(Buffer.from(JSON.stringify({ version: 1, fuente: k, series: l })), { level: 9 }));
  total += statSync(f).size; series += l.length;
  console.log(`${k.padEnd(16)} ${String(l.length).padStart(4)} series · ${(statSync(f).size / 1e6).toFixed(2)} MB`);
}
console.log(`\n${series} series, ${(total / 1e6).toFixed(1)} MB en ${dir}${sinPose ? ` · ${sinPose} sin puntos (falta pose.mjs)` : ''} · ${sinReps} sin repeticiones contadas (no se sacan)`);
if (!existsSync(dir) || !series) process.exit(1);
