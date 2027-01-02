// El récord del año (2/1/2027): logica/record-anio.js
import { recordsDelAnio, mejorDelAnio, cuentaElAnio, MIN_SESIONES_ANIO } from '../web/src/logica/record-anio.js';

let fallos = 0;
const check = (ok, t) => { console.log(`${ok ? '✓' : '✗'} ${t}`); if (!ok) { fallos++; process.exitCode = 1; } };
const S = (fecha, kg, reps, rpe = 8, ej = 'press', n = 1) => ({ fecha, sesion_id: `s-${fecha}`, ejercicio_id: ej, ejercicio: ej, kg, reps, rpe, numero: n, sesion_ejercicio_id: `se-${fecha}-${ej}` });
// El año pasado movía 100 × 8; este ha vuelto de un parón
const pasado = [S('2026-06-01', 95, 8), S('2026-06-08', 100, 8)];
const este = [S('2027-01-05', 70, 8), S('2027-01-12', 72.5, 8), S('2027-01-19', 75, 8)];
const hoy = (kg, reps = 8, rpe = 8, n = 1) => ({ ...S('2027-02-09', kg, reps, rpe, 'press', n), sesion_id: 'hoy', nombre: 'Press banca' });
const op = { sesionId: 'hoy', hoy: '2027-02-09' };

check(!cuentaElAnio('2027-01-31') && cuentaElAnio('2027-02-01') && cuentaElAnio('2027-12-31'), 'cuenta desde el 1 de febrero');
{
  const r = recordsDelAnio([hoy(77.5)], [...pasado, ...este], op);
  check(r.length === 1 && r[0].nombre === 'Press banca' && r[0].r.tipo === 'e1rm' && /^1RM estimado/.test(r[0].r.texto), 'la mejor del año sale aunque la de siempre quede lejos');
}
check(recordsDelAnio([hoy(77.5)], [...pasado, ...este], { ...op, hoy: '2027-01-26' }).length === 0, 'en enero, no');
check(recordsDelAnio([hoy(75)], [...pasado, ...este], op).length === 0, 'igualar la del año no es batirla');
check(recordsDelAnio([hoy(77.5)], [...pasado, ...este.slice(0, MIN_SESIONES_ANIO - 1)], op).length === 0, 'con dos sesiones este año, aún no');
check(recordsDelAnio([hoy(77.5)], [...pasado, ...este], { ...op, conSiempre: ['press'] }).length === 0, 'si hoy hay récord de siempre, manda ese');
check(recordsDelAnio([hoy(77.5)], [...pasado, ...este, { ...hoy(77.5), fecha: '2027-02-09' }], op).length === 1, 'la sesión de hoy, ya guardada en el historial, no se compara consigo misma');
{
  const r = recordsDelAnio([hoy(77.5, 8, 8, 1), hoy(80, 8, 8, 2), hoy(60, 8, 8, 3)], [...pasado, ...este], op);
  check(r.length === 1 && r[0].s.numero === 2, 'uno por ejercicio: el más alto');
}
{
  const sin = (f, reps) => ({ ...S(f, null, reps, null, 'dominada') });
  const h = [sin('2026-05-01', 15), sin('2027-01-05', 8), sin('2027-01-12', 9), sin('2027-01-19', 9)];
  const r = recordsDelAnio([{ ...sin('2027-02-09', 11), sesion_id: 'hoy', nombre: 'Dominada' }], h, op);
  check(r.length === 1 && r[0].r.texto === '11 repeticiones (antes 9)', 'sin carga, por repeticiones');
  const m = mejorDelAnio(h, 'dominada', '2027-02-09');
  check(m?.tipo === 'reps' && m.valor === 9 && m.anio === '2027', 'la mejor del año al lado de la de siempre, sin carga');
}
check(recordsDelAnio([hoy(77.5)], null, op).length === 0 && recordsDelAnio([], pasado, op).length === 0 && recordsDelAnio(null, pasado, op).length === 0, 'sin datos, nada');
{
  const m = mejorDelAnio([...pasado, ...este], 'press', '2027-02-09');
  check(m?.tipo === 'e1rm' && m.serie.kg === 75, 'la mejor del año de un ejercicio con carga');
  check(mejorDelAnio([...pasado, ...este, S('2027-02-02', 110, 8)], 'press', '2027-02-09') === null, 'si la del año ya es la de siempre, no se repite');
  check(mejorDelAnio([...pasado, ...este], 'press', '2027-01-26') === null && mejorDelAnio([...pasado], 'press', '2027-02-09') === null, 'en enero o sin sesiones este año, nada');
}
console.log(fallos ? `\n${fallos} fallos` : '\nrecord-anio: todo bien');
