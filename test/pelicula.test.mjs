// (21/12/2026, punto 24) La película de una sesión: sus escenas, sus tiempos y cómo cuentan las cifras (logica/pelicula.js)
import { readFileSync } from 'node:fs';
import { escenasPelicula, cuenta, tramo, sale, muelle, chispas } from '../web/src/logica/pelicula.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const d = { nombre: 'Torso A', fecha: '2026-12-21', series: 18, tonelaje: 12450, minutos: 62, records: [{ nombre: 'Press banca', texto: '90 kg × 5' }],
  mejores: [{ nombre: 'Press banca', serie: '90 kg × 5' }, { nombre: 'Remo', serie: '70 kg × 8' }, { nombre: 'Press militar', serie: '50 kg × 6' }] };
const p = escenasPelicula(d);
check(p.escenas.map((e) => e.k).join(' ') === 'portada cifras mejores record cierre', `las escenas: ${p.escenas.map((e) => e.k).join(', ')}`);
check(p.dura > 9 && p.dura < 15, `dura ${p.dura} s`);
check(p.escenas.every((e, i) => e.a > e.de && (!i || (e.de < p.escenas[i - 1].a && e.de > p.escenas[i - 1].de))) && p.escenas.at(-1).a === p.dura, 'cada una empieza cuando la de antes se está yendo, y la última acaba con el vídeo');
check(!p.escenas.find((e) => e.k === 'cifras').cifras.some((c) => c.k === 'records'), 'los récords tienen su escena: no se repiten en las cifras');
check(p.escenas.find((e) => e.k === 'mejores').mejores.map((m) => m.nombre).join() === 'Remo,Press militar', 'ni el ejercicio del récord en las mejores series');
const q = escenasPelicula({ nombre: 'Movilidad', series: 0, tonelaje: 0, records: [], mejores: [] });
check(q.escenas.map((e) => e.k).join(' ') === 'portada cifras cierre' && q.dura < 7, 'una sesión sin series ni récords: corta');
const muchos = escenasPelicula({ ...d, records: Array.from({ length: 6 }, (_, i) => ({ nombre: `E${i}`, texto: '' })), mejores: Array.from({ length: 14 }, (_, i) => ({ nombre: `M${i}`, serie: '10' })) });
check(muchos.dura <= 16 && muchos.escenas.filter((e) => e.k === 'record').length === 2 && muchos.escenas.find((e) => e.k === 'mejores').mejores.length === 5, `con seis récords y catorce ejercicios, no se alarga (${muchos.dura} s)`);
check(cuenta('12,5', 1) === '12,5' && cuenta('12,5', 0.5) === '6,3' && cuenta('12,5', 0) === '0,0' && cuenta('62', 0.5) === '31' && cuenta('12.450', 0.5) === '6.225' && cuenta('5:30', 0.3) === '5:30', 'las cifras cuentan con sus decimales y sus miles; un ritmo («5:30») sale tal cual');
check(tramo(1, 0, 2) === 0.5 && tramo(9, 0, 2) === 1 && tramo(-1, 0, 2) === 0 && sale(1) === 1 && sale(0) === 0 && muelle(1) === 1 && Math.max(...Array.from({ length: 50 }, (_, i) => muelle(i / 50))) > 1, 'los movimientos empiezan en 0, acaban en 1 y el muelle se pasa un poco');
check(JSON.stringify(chispas()) === JSON.stringify(chispas()) && chispas().every((h) => h.r > 0 && h.tam > 0), 'las chispas del récord son siempre las mismas');
const co = readFileSync(new URL('../web/src/ui/Compartir.jsx', import.meta.url), 'utf8');
check(co.includes("import('./pelicula.js')") && co.includes("conPelicula ? 'Tu sesión, en vídeo' : 'Versión animada (5 s)'"), 'se carga al pedirla; las demás tarjetas siguen con su versión animada');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
