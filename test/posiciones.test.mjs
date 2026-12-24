// Cada ejercicio en dos posiciones (24/12/2026): cuál es cuál, y sin la segunda todo sigue como estaba.
//   node test/posiciones.test.mjs
import { readFileSync } from 'node:fs';
import { posicionesDe } from '../web/src/logica/posiciones.js';
let ok = 0, fallos = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8'), json = (r) => JSON.parse(lee(r));
const L = json('web/src/datos/imagenes-posiciones.json'), IMG = json('web/src/datos/imagenes.json'), EJ = json('web/src/datos/ejercicios-imagenes.json');

const X = { 'a--inicio': {}, 'b--final': {}, 'd--inicio': {}, 'd--final': {} };
check(posicionesDe('a', X).inicio === 'a--inicio' && posicionesDe('a', X).final === 'a' && posicionesDe('b', X).inicio === 'b' && posicionesDe('b', X).final === 'b--final' && posicionesDe('d', X).inicio === 'd--inicio' && posicionesDe('d', X).final === 'd--final', 'la que ya había es una de las dos y la nueva dice en su nombre cuál es (o vienen las dos)');
check(posicionesDe('c', X) === null && posicionesDe(null, X) === null && posicionesDe('a', null) === null, 'sin la segunda, nada cambia');
const pedidas = lee('scripts/posiciones/pedidas.txt').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split('|').map((x) => x.trim()));
const deEjercicio = new Set([...Object.values(EJ.porId), ...Object.values(EJ.porNombre)]);
check(pedidas.length === 199 && new Set(pedidas.map((x) => x[1])).size === 199 && pedidas.every(([, id, d]) => IMG[id] && deEjercicio.has(id) && ['inicio', 'final'].includes(d)), 'las 199 pedidas son de ejercicios de la app que ya tienen su dibujo');
check(Object.keys(L).every((k) => { const m = k.match(/^(.+)--(inicio|final)$/); const p = m && pedidas.find((x) => x[1] === m[1]); return p && (p[2] !== m[2] || L[`${m[1]}--${m[2] === 'inicio' ? 'final' : 'inicio'}`]) && L[k].proporcion.join(':') === '1:1' && L[k].archivos['192'] && L[k].archivos['512']; }), `cada una de las que han llegado (${Object.keys(L).length}) es la que faltaba (o su pareja rehecha), cuadrada y a 192 y 512`);
check(pedidas.every(([, id]) => posicionesDe(id, L)), 'los 199 ya tienen las dos');
check(!/imagenes-posiciones|PosicionesEjercicio/.test(lee('web/src/main.jsx') + lee('web/src/ui/App.jsx') + lee('web/src/ui/Imagen.jsx')), 'va con la ficha del ejercicio, no con el arranque');
console.log(`\n${ok} correctas, ${fallos} fallidas`); process.exit(fallos ? 1 : 0);
