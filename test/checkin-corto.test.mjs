// El check-in corto (2/1/2027): logica/checkin-corto.js y lo que devuelve api.checkin
import { cabeCorto, datosCorto, esCompleto, esPasoCorto, listoCorto, semanaDelCorto, tocaCompleto } from '../web/src/logica/checkin-corto.js';
import { crearApi } from '../web/src/datos/api.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { sumarDias, lunesDe, hoyISO } from '../web/src/logica/fechas.js';

let fallos = 0;
const check = (ok, t) => { console.log(`${ok ? '✓' : '✗'} ${t}`); if (!ok) { fallos++; process.exitCode = 1; } };
// Lunes 4/1/2027 · domingo 10/1/2027
check(semanaDelCorto({ hoy: '2027-01-08', sigue: { ultima: true } }) === '2027-01-04', 'viernes, con la última hecha: esta semana');
check(semanaDelCorto({ hoy: '2027-01-08', sigue: null }) === '2027-01-04', 'viernes, con una sola sesión en la semana: esta semana');
check(semanaDelCorto({ hoy: '2027-01-08', sigue: { nombre: 'Torso B' } }) === null, 'viernes, si queda otra sesión: todavía no');
check(semanaDelCorto({ hoy: '2027-01-08', sigue: null, conSemana: false }) === null, 'sin semana en curso, no');
check(semanaDelCorto({ hoy: '2027-01-10', sigue: { nombre: 'Torso B' } }) === '2027-01-04', 'domingo: esta semana, aunque quede una sin hacer');
check(semanaDelCorto({ hoy: '2027-01-11', sigue: { nombre: 'Torso A' } }) === '2027-01-04', 'lunes: la semana que acaba de terminar');

const C = (semana_inicio, mas = {}) => ({ semana_inicio, energia: 4, recuperacion: 4, ...mas });
check(!esCompleto(C('2027-01-04')) && esCompleto(C('2027-01-04', { horas_sueno: '7-8' })) && esCompleto(C('2027-01-04', { motivacion: 3 })) && !esCompleto(null), 'completo: con el sueño o la motivación');
check(tocaCompleto([], '2027-01-25') && tocaCompleto(undefined, '2027-01-25'), 'sin ninguno antes, toca el completo');
check(!tocaCompleto([C('2027-01-04', { horas_sueno: '7-8' })], '2027-01-25'), 'con uno completo hace tres semanas, el corto');
check(tocaCompleto([C('2026-12-28', { horas_sueno: '7-8' }), C('2027-01-18'), C('2027-01-11')], '2027-01-25'), 'con el último completo hace cuatro semanas, toca otra vez');
check(cabeCorto(null) && cabeCorto(['descanso', 'molestias']) && !cabeCorto(['peso', 'molestias']), 'sin «Descanso y motivación» entre sus apartados, el suyo ya es corto');
check(['energia', 'recuperacion', 'molestias', 'notas', 'p-123'].every(esPasoCorto) && !['peso', 'sueno', 'motivacion', 'animo', 'adherencia', 'medidas', 'reloj'].some(esPasoCorto), 'los pasos del corto (y las preguntas de su coach)');
check(!listoCorto({ energia: 4, recuperacion: null, molesta: false }) && !listoCorto({ energia: 4, recuperacion: 3, molesta: null }) && listoCorto({ energia: 1, recuperacion: 1, molesta: false }), 'se envía con las tres contestadas');
check(datosCorto({ energia: 4, recuperacion: 3, notas: '  ' }).notas === null && datosCorto({ energia: 4, recuperacion: 3 }, { notas: 'De viaje', horas_sueno: '7-8' }).horas_sueno === '7-8', 'sin nota, nada; y no pisa lo que hubiera');

// Con la base: el corto se guarda y, a la semana siguiente, cuenta como corto
{
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const ana = (await api.atletas()).find((a) => /^Ana/.test(a.nombre));
  const lunes = lunesDe(hoyISO());
  const antes = await api.checkin(ana.id, lunes);
  check(Array.isArray(antes.recientes) && antes.recientes.every((c) => c.semana_inicio < lunes && c.semana_inicio >= sumarDias(lunes, -21)), `trae los de las tres semanas anteriores (${antes.recientes.length})`);
  await api.guardarCheckin(ana.id, lunes, datosCorto({ energia: 2, recuperacion: 3, notas: 'De viaje' }), { hombros: 1, aductor: 0 });
  const ya = await api.checkin(ana.id, lunes);
  check(ya.checkin.energia === 2 && ya.checkin.recuperacion === 3 && ya.checkin.notas === 'De viaje' && ya.checkin.horas_sueno == null && !esCompleto(ya.checkin) && ya.molestias.some((m) => m.zona === 'hombros'), 'el corto se guarda como un check-in más, con su molestia');
  check((antes.anterior?.semana_inicio ?? null) === (antes.recientes.find((c) => c.semana_inicio === sumarDias(lunes, -7))?.semana_inicio ?? null), 'y el de la anterior sigue siendo el suyo');
}
console.log(fallos ? `\n${fallos} fallos` : '\ncheckin-corto: todo bien');
