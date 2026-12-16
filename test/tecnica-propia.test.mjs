// (1.0.5, punto 7) «Tu técnica, revisada por ti», en FBE Esencial: lo que mirar en tu vídeo (de su ficha), qué vídeos se
// guardan en el móvil y con cuál se compara.
//   node test/tecnica-propia.test.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { puntosDeFicha, quePodar, conQueComparar, TECNICA_PROPIA } from '../web/src/logica/tecnica-propia.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (r) => readFileSync(join(raiz, r), 'utf8');
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Lo que mirar en tu vídeo');
const ficha = { id: 'f1', nombre: 'Sentadilla', ficha: { errores: ['**Rodillas hacia dentro**: empuja el suelo hacia fuera.', '**Talones arriba**: el peso, en todo el pie.', '**Espalda redonda** abajo: baja solo hasta donde la mantengas recta.', '**Rebotar** abajo.', '**Mirar al techo**: la vista, al frente.'] } };
const p = puntosDeFicha(ficha);
check(p.length === 4 && p[0] === 'Rodillas hacia dentro' && p[2] === 'Espalda redonda', `los errores típicos de su ficha, como mucho cuatro («${p.join('», «')}»)`);
check(puntosDeFicha(null).length === 0 && puntosDeFicha({ id: 'x', ficha: {} }).length === 0, 'sin ficha (o sin errores), nada que marcar');

console.log('\nQué se guarda en el móvil');
const v = (id, ej, fecha) => ({ id, ej, fecha });
const cuatro = [v('a', 'sent', '2027-01-04'), v('b', 'sent', '2027-01-20'), v('c', 'sent', '2027-02-10'), v('d', 'sent', '2027-03-01')];
check(quePodar(cuatro).join() === 'b', 'por ejercicio, el primero (su punto de partida) y los dos últimos: con cuatro, se borra el segundo');
check(quePodar(cuatro.slice(0, 3)).length === 0 && quePodar([]).length === 0, 'con tres o menos, nada');
const muchos = Array.from({ length: 30 }, (_, i) => v(`x${i}`, `ej${i % 15}`, `2027-01-${String(i + 1).padStart(2, '0')}`));
const fuera = quePodar(muchos);
const quedan = muchos.filter((x) => !fuera.includes(x.id));
check(quedan.length === TECNICA_PROPIA.total && [...new Set(quedan.map((x) => x.ej))].length === 15, `en total, como mucho ${TECNICA_PROPIA.total}: se borran los más antiguos que no son el punto de partida de su ejercicio`);

console.log('\nCon cuál se compara');
const suyos = [v('a', 'sent', '2026-11-02'), v('b', 'sent', '2026-12-14'), v('c', 'sent', '2027-01-04'), v('h', 'sent', '2027-02-08')];
check(conQueComparar(suyos, '2027-02-08', { sin: 'h' })?.id === 'b', 'el más cercano a hace ocho semanas (de los que tienen al menos cuatro)');
check(conQueComparar([v('c', 'sent', '2027-01-25')], '2027-02-08')?.id === 'c', 'si todos son recientes, el más antiguo');
check(conQueComparar([v('h', 'sent', '2027-02-08')], '2027-02-08') === null && conQueComparar([], '2027-02-08') === null, 'ni el de hoy ni nada si no hay otro');

console.log('\nEn la pantalla');
const pr = lee('web/src/ui/atleta/ApuntesPractica.jsx');
check(/const propia = sinCoach && !!ejercicioId/.test(pr) && /Lo que mirar en tu vídeo/.test(pr) && /Guardar en este móvil/.test(pr) && /Comparar con el del/.test(pr),
  'solo en FBE Esencial (sin coach): lo que mirar, guardar en el móvil y comparar con el de antes');
check(/ejercicioId=\{ejercicio\?\.id \|\| null\} ficha=\{ficha\.datos \|\| null\}/.test(lee('web/src/ui/atleta/Apuntes.jsx')), 'los apuntes le pasan el ejercicio y su ficha');
const local = lee('web/src/ui/tecnica-local.js');
check(/indexedDB\.open\('fbe-tecnica-propia'|indexedDB\.open\(BD/.test(local) && !/fetch\(|backend|upload|subir/.test(local), 'los vídeos se guardan en el móvil (IndexedDB) y no se suben');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
