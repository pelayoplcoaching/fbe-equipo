// (18/12/2026) Las pruebas en trozos (scripts/pruebas.mjs y la prueba de punta a punta): cada prueba va a un trozo y solo
// a uno, sea cual sea el número de trozos, y el reparto sale igualado con los tiempos apuntados.
import { existsSync, readFileSync } from 'node:fs';
import { listaPruebas, repartir, leerTiempos, colaPorTiempo } from '../scripts/pruebas.mjs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const raiz = new URL('..', import.meta.url).pathname;

console.log('Las pruebas, en trozos');
const lista = listaPruebas();
check(lista.length > 250 && new Set(lista).size === lista.length, `«npm test» lista ${lista.length} archivos, sin repetir ninguno`);
check(lista.every((f) => existsSync(raiz + f)), 'todos los archivos de «npm test» existen');
check(lista.includes('test/pruebas-trozos.test.mjs'), 'esta prueba está en «npm test»');
const tiempos = leerTiempos();
for (const n of [1, 2, 3, 5, 7]) {
  const trozos = repartir(lista, n, tiempos);
  const todos = trozos.flat();
  check(trozos.length === n && todos.length === lista.length && new Set(todos).size === lista.length, `en ${n} trozo(s), cada archivo va a uno y solo a uno`);
  check(trozos.every((t) => t.every((f, i) => i === 0 || lista.indexOf(t[i - 1]) < lista.indexOf(f))), `en ${n} trozo(s), cada trozo conserva el orden de package.json`);
}
// Con los tiempos apuntados, los tres trozos de GitHub quedan parecidos (ninguno pasa en más de un 15 % a la media)
const conocidos = lista.filter((f) => typeof tiempos[f] === 'number').length;
check(conocidos >= lista.length * 0.9, `hay tiempo apuntado para casi todas (${conocidos} de ${lista.length}; node scripts/tiempos-ci.mjs <ejecución> los pone al día)`);
const cargas = repartir(lista, 3, tiempos).map((t) => t.reduce((a, f) => a + (tiempos[f] ?? 0), 0));
const media = cargas.reduce((a, b) => a + b, 0) / 3;
check(Math.max(...cargas) <= media * 1.15, `los tres trozos de «npm test», igualados (${cargas.map((c) => Math.round(c / 60)).join(', ')} min)`);
// Un archivo sin tiempo cuenta como la mediana: no cae siempre en el mismo trozo ni descuadra el reparto
const conNueva = repartir([...lista, 'test/nueva.test.mjs'], 3, tiempos);
check(conNueva.flat().includes('test/nueva.test.mjs'), 'una prueba nueva, sin tiempo apuntado, también va a un trozo');
// (18/12/2026) Varias a la vez en una máquina (FBE_A_LA_VEZ): todas, una vez cada una, de la más larga a la más corta
const cola = colaPorTiempo([...lista, 'test/nueva.test.mjs'], tiempos);
check(cola.length === lista.length + 1 && new Set(cola).size === cola.length, 'a la vez: cada archivo sale una vez y solo una');
const seg = (f) => tiempos[f] ?? null;
check(cola.filter((f) => seg(f) != null).every((f, i, xs) => i === 0 || seg(xs[i - 1]) >= seg(f)), 'a la vez: de la más larga a la más corta');

console.log('La prueba de punta a punta, en trozos');
const e2e = readFileSync(new URL('./e2e.test.mjs', import.meta.url), 'utf8');
const partes = [...e2e.matchAll(/\bparte\((['"`])((?:\\.|(?!\1).)+)\1\)/g)].map((m) => m[2]);
const te2e = JSON.parse(readFileSync(new URL('./e2e-tiempos.json', import.meta.url), 'utf8'));
const sin = partes.filter((t) => !(t in te2e));
check(partes.length > 150, `la prueba de punta a punta tiene ${partes.length} partes con nombre`);
check(sin.length <= 15, `casi todas tienen su tiempo en test/e2e-tiempos.json (sin él: ${sin.length}${sin.length ? `, «${sin.slice(0, 3).join('», «')}»…` : ''}; las que no, se reparten por turno)`);
const yml = readFileSync(new URL('../.github/workflows/publicar.yml', import.meta.url), 'utf8');
// Cada trabajo de GitHub, por su nombre (las líneas con dos espacios y «nombre:»)
const trabajos = Object.fromEntries(yml.split(/^(?=  [\w-]+:\s*$)/m).slice(1).map((b) => [b.trim().split(':')[0], b]));
const trozosDe = (b) => {
  const n = Number((/FBE_TROZO: \$\{\{ matrix\.trozo \}\}\/(\d+)/.exec(b || '') || [])[1]);
  return n && (b.includes(`trozo: [${Array.from({ length: n }, (_, i) => i + 1).join(', ')}]`) ? n : -n);
};
check(trozosDe(trabajos.pruebas) > 1 && trabajos.pruebas.includes('node scripts/pruebas.mjs'), `GitHub pasa «npm test» en ${trozosDe(trabajos.pruebas)} trozos y la matriz los tiene todos`);
check(trozosDe(trabajos.e2e) > 1 && trabajos.e2e.includes('npm run e2e'), `GitHub pasa la prueba de punta a punta en ${trozosDe(trabajos.e2e)} trozos y la matriz los tiene todos`);
check(/needs: \[empaquetar, pruebas, e2e\]/.test(trabajos.publicar || ''), 'publicar espera a que pasen todas: empaquetar, «npm test» y la prueba de punta a punta');
check(/needs: empaquetar\b/.test(trabajos.e2e || '') && !/needs:/.test(trabajos.pruebas || '') && trabajos.empaquetar?.includes('npm run build'), 'la prueba de punta a punta espera solo a la app empaquetada, y «npm test» no espera a nada');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
