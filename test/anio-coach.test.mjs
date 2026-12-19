// (19/12/2026) «Tu año como coach» (logica/anio-coach.js): los recuentos del año y la tarjeta para compartir, sin nombres.
//   node test/anio-coach.test.mjs
import { resumenAnioCoach, datosCompartirAnioCoach } from '../web/src/logica/anio-coach.js';
import { anioParaResumen } from '../web/src/logica/anio.js';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };

console.log('\nTu año como coach');
const d = {
  atletas: [
    { id: 'a', nombre: 'Ana', fecha_alta: '2025-03-01' },
    { id: 'b', nombre: 'Bea', fecha_alta: '2026-02-10' },
    { id: 'c', nombre: 'Carlos', fecha_alta: '2026-06-01' },                      // invitado que no ha entrenado
    { id: 'e', nombre: 'Eva', fecha_alta: '2026-12-14', modalidad: 'por_su_cuenta' },
  ],
  hechas: [
    { atleta_id: 'a', fecha_realizada: '2025-12-30' },                            // del año anterior: no cuenta
    { atleta_id: 'a', fecha_realizada: '2026-01-05' }, { atleta_id: 'a', fecha_realizada: '2026-03-02' }, { atleta_id: 'a', fecha_realizada: '2026-03-04' },
    { atleta_id: 'b', fecha_realizada: '2026-03-03' }, { atleta_id: 'b', fecha_realizada: '2026-11-20' },
    { atleta_id: 'e', fecha_realizada: '2026-12-15' },
    { atleta_id: 'b', fecha_realizada: '2026-12-28' },                            // después de hoy: aún no
    { atleta_id: null, fecha_realizada: '2026-04-01' },                           // sin atleta (el propio del coach): fuera
  ],
  programadas: { sesiones: 40, semanas: 12 },
  revisadas: { sesiones: 5, checkins: 3, videos: 2 },
  records: [{ fecha: '2026-03-02', ejercicio_id: 'sq' }, { fecha: '2026-11-20', ejercicio_id: 'sq' }, { fecha: '2026-11-20', ejercicio_id: 'pm' }, { fecha: '2025-10-01', ejercicio_id: 'pm' }],
  mensajes: 31,
};
const r = resumenAnioCoach(d, 2026, '2026-12-19');
check(r.anio === 2026 && r.hasta === '2026-12-19', 'el año en curso, hasta hoy');
check(r.hechas === 6 && r.atletas === 3, `las sesiones del año hasta hoy (${r.hechas}) y quién ha entrenado (${r.atletas})`);
check(r.altas === 1 && r.esencial === 1, `altas que han llegado a entrenar: una de FBE Equipo y una de FBE Esencial, aparte (${r.altas} y ${r.esencial}); el invitado sin estrenar no cuenta`);
check(r.porMes[2] === 3 && r.mesTop.mes === 'marzo' && r.mesTop.sesiones === 3, `mes a mes y su mejor mes (${r.mesTop.mes}, ${r.mesTop.sesiones})`);
check(r.totalRevisadas === 10 && r.revisadas.tareas === 0, `lo revisado: sesiones, check-ins, vídeos y tareas (${r.totalRevisadas})`);
check(r.records === 3 && r.ejerciciosConRecord === 2, `los récords del año y en cuántos ejercicios (${r.records} en ${r.ejerciciosConRecord})`);
check(r.programadas.sesiones === 40 && r.programadas.semanas === 12 && r.mensajes === 31 && !r.vacio, 'lo programado y los mensajes, tal cual');
const enero = resumenAnioCoach(d, 2026, '2027-01-10');
check(enero.hasta === '2026-12-31' && enero.hechas === 7, 'en enero, el año entero que acaba de terminar');
check(anioParaResumen('2026-12-19') === 2026 && anioParaResumen('2027-01-10') === 2026 && anioParaResumen('2026-06-01') === null, 'sale en diciembre y en enero, como el de los atletas');
check(resumenAnioCoach({}, 2026, '2026-12-19').vacio, 'sin nada, vacío (no sale)');

console.log('\nLa tarjeta para compartir');
const c = datosCompartirAnioCoach(r);
check(c.tipo === 'equipo' && c.etiqueta === 'Mi 2026 como coach' && c.nombre === '3 atletas' && c.cifra.v === '6' && c.cifra.t === 'sesiones entrenadas', `«Mi 2026 como coach»: atletas y sesiones (${c.nombre}, ${c.cifra.v} ${c.cifra.t})`);
check(c.lineas.join(' | ') === '40 sesiones programadas | 10 revisiones | 3 récords del equipo', `y lo programado, lo revisado y los récords («${c.lineas.join(' | ')}»)`);
check(!/Ana|Bea|Carlos|Eva/.test(JSON.stringify(c)), 'sin ningún nombre de atleta');
const uno = datosCompartirAnioCoach(resumenAnioCoach({ atletas: [{ id: 'a' }], hechas: [{ atleta_id: 'a', fecha_realizada: '2026-05-01' }], records: [{ fecha: '2026-05-01' }] }, 2026, '2026-12-19'));
check(uno.nombre === '1 atleta' && uno.cifra.t === 'sesión entrenada' && uno.lineas.join() === '1 récord del equipo', 'en singular cuando toca');

console.log(`\n${ok} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
