#!/usr/bin/env node
// Antes y después de un cambio en el contador, serie a serie: qué series mejoran, cuáles empeoran (con sus números) y cuáles
// siguen igual. «Mejor» es quedar más cerca de la referencia; se mira lo que da al parar y lo que marcaba en pantalla.
//   node validacion-camara/scripts/comparar.mjs <antes.json> <después.json> [--campo=cuenta_al_parar]
// Los dos archivos son resultados de probar-contador.mjs (por ejemplo local/resultados/base-HEAD/contador.json y
// local/resultados/contador-finCompleto.json).
import { readFileSync } from 'node:fs';
const [fa, fb] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const campo = process.argv.find((a) => a.startsWith('--campo='))?.slice(8) || 'cuenta_al_parar';
const A = JSON.parse(readFileSync(fa, 'utf8')).filas, B = Object.fromEntries(JSON.parse(readFileSync(fb, 'utf8')).filas.map((f) => [f.id, f]));
const mejor = [], peor = [], igual = [], otro = [];
for (const a of A) {
  const b = B[a.id]; if (!b) continue;
  const ea = Math.abs(a[campo] - a.verdad), eb = Math.abs(b[campo] - b.verdad);
  (eb < ea ? mejor : eb > ea ? peor : a[campo] === b[campo] ? igual : otro).push({ id: a.id, ejercicio: a.ejercicio, verdad: a.verdad, antes: a[campo], despues: b[campo] });
}
const n = A.filter((a) => B[a.id]).length, exactas = (l, k) => l.filter((f) => f[k] === f.verdad).length;
const todas = [...mejor, ...peor, ...igual, ...otro];
console.log(`${campo} · ${n} series · exactas: ${exactas(todas, 'antes')} → ${exactas(todas, 'despues')} · mejoran ${mejor.length} · empeoran ${peor.length} · cambian sin acercarse ni alejarse ${otro.length} · iguales ${igual.length}`);
const ver = (t, l) => { if (l.length) { console.log(`  ${t}:`); for (const f of l) console.log(`    ${f.id.padEnd(40)} ${String(f.ejercicio).slice(0, 34).padEnd(34)} referencia ${f.verdad} · antes ${f.antes} · después ${f.despues}`); } };
ver('EMPEORAN', peor); if (process.argv.includes('--todo')) { ver('mejoran', mejor); ver('cambian igual de lejos', otro); }
// lo que se ve mientras se graba
const suma = (k, f = (x) => x) => [A.filter((a) => B[a.id]).reduce((t, a) => t + f(a[k]), 0), A.filter((a) => B[a.id]).reduce((t, a) => t + f(B[a.id][k]), 0)];
const [e0, e1] = suma('marcaba_al_empezar', (x) => (x >= 1 ? 1 : 0)), [b0, b1] = suma('bajadas_en_pantalla', (x) => (x > 0 ? 1 : 0)), [a0, a1] = suma('antes_de_la_serie', (x) => (x > 0 ? 1 : 0)), [d0, d1] = suma('despues_de_la_serie', (x) => (x > 0 ? 1 : 0));
console.log(`  en pantalla: ya marcaba 1 o más al empezar la serie en ${e0} → ${e1} · el número baja alguna vez en ${b0} → ${b1} · con repeticiones antes de la serie ${a0} → ${a1} · después ${d0} → ${d1}`);
