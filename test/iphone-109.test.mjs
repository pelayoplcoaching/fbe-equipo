// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» y los ánimos en el reloj: la pieza de los widgets (logica/widgets.js, piezaEquipo),
// lo que la lee en la app (ui/atleta/PiezaEquipo.jsx, leerEquipo, con la demo) y el enlace del widget a Equipo.
// Uso: node test/iphone-109.test.mjs
import * as W from '../web/src/logica/widgets.js';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

console.log('La pieza «Tu equipo hoy»');
check(W.piezaEquipo({}) === null && W.piezaEquipo({ entrenan: [], animos: [], reto: { titulo: 'Sin meta', objetivo: 0 } }) === null, 'sin nada que enseñar, nada');
const p = W.piezaEquipo({
  entrenan: [{ nombre: 'Carlos V.', hora: '19:00:00' }, { nombre: 'Lucía F.' }, { nombre: 'Bea R.', hora: '07:30' }, { nombre: 'Dani S.' }, { nombre: 'Eva M.' }],
  reto: { titulo: 'Diciembre sin fallar', objetivo: 60, valor: 45.4, medida: 'sesiones', equipo: true },
  animos: ['Ana L.', 'Rubén M.', 'Iván P.', 'Marta G.'],
});
check(p.hoy.length === 4 && p.nHoy === 5 && p.hoy[0].n === 'Carlos V.' && p.hoy[0].h === '19:00' && !('h' in p.hoy[1]), 'quién entrena hoy: hasta cuatro nombres, cuántos son y la hora (si la dijo)');
check(p.reto.t === 'Diciembre sin fallar' && p.reto.v === 45 && p.reto.m === 60 && p.reto.u === 'sesiones' && p.reto.eq === true, 'el reto del equipo: título, lo que lleva, la meta y la unidad');
check(W.piezaEquipo({ reto: { titulo: 'Cardio', objetivo: 600, valor: 120, medida: 'cardio' } }).reto.u === 'min' && !('eq' in W.piezaEquipo({ reto: { titulo: 'X', objetivo: 3, valor: 1 } }).reto), 'el cardio, en minutos; el reto de cada uno, sin la marca de equipo');
check(p.animos.length === 3 && p.nAnimos === 4, 'quién te ha animado: hasta tres nombres y cuántos');
check(!/kg|peso|kcal/i.test(JSON.stringify(p)), 'nada de kilos ni de salud');
const d = W.datosWidgets({ equipo: p }, { fecha: '2026-12-21' });
check(d.equipo === p && d.fecha === '2026-12-21', 'va en el JSON de los widgets (y del reloj)');
check(pantallaDeEnlace('fbeequipo://equipo') === '#equipo', 'el widget abre Equipo');

console.log('Lo que la lee en la app (la demo)');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
const { leerEquipo } = await import('../web/src/datos/equipo-widget.js');
{
  await b.auth.entrar('ruben@fbe.demo', 'demo');
  const x = await leerEquipo(api, fechaMadrid());
  check(x && x.entrenan.some((e) => e.nombre === 'Carlos V.' && e.hora === '19:00') && !x.entrenan.some((e) => e.nombre === 'Rubén M.'), 'Rubén: Carlos entrena hoy a las 19:00 (él no sale)');
  check(Array.isArray(x.animos) && (x.reto === null || (x.reto.titulo && Number(x.reto.objetivo) > 0)), 'el reto en marcha (si hay) y los ánimos de la semana');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  check((await leerEquipo(api, fechaMadrid())) === null, 'quien no está en la comunidad: nada');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
