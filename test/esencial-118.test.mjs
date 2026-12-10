// FBE Esencial, migración 118, contra el esquema real (PGlite, con RLS): el esfuerzo de las rutinas de hipertrofia al
// pasar a quien va por su cuenta (al asignar el plan y al cambiar de rutina desde la semana siguiente). Pelayo (2/12/2026):
// «que la última serie vaya al fallo, o sea, a RIR 1.0 en la última serie de los ejercicios pequeños y nunca los grandes».
// La plantilla de aquí es de prueba: las 20 de verdad van en su SQL aparte (no están en el repositorio).
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias, lunesDe, fechaMadrid } from '../web/src/logica/fechas.js';
import { textoSobran } from '../web/src/logica/esencial.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
if (hoyISO() !== fechaMadrid()) { console.log('  (ahora mismo, el día de este ordenador no es el de Madrid: se salta)'); process.exit(0); }
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;
const hoy = hoyISO(), lunes = lunesDe(hoy), proximo = sumarDias(lunes, 7);

// Los ejercicios de prueba (la plancha, por tiempo)
await db.exec(superusuario);
const EJ = {};
for (const [n, t, tiempo] of [['Press de prueba', 'multiarticular', false], ['Remo de prueba', 'multiarticular', false], ['Prensa de prueba', 'multiarticular', false],
  ['Curl de prueba', 'aislamiento', false], ['Elevación lateral de prueba', 'aislamiento', false], ['Gemelo de prueba', 'aislamiento', false], ['Plancha de prueba', 'aislamiento', true]]) {
  EJ[n] = (await db.query(`insert into ejercicios (nombre, grupos_musculares, tipo, por_tiempo) values ($1, '{}', array[$2], $3) returning id`, [n, t, tiempo])).rows[0].id;
}
// Una plantilla de hipertrofia como las del SQL aparte: RPE de las primeras series, la última y la técnica en la nota
const HIP = '2 días · Full body · Hipertrofia, prueba';
const plantilla = async (nombre, filas, catalogo = true) => {
  const pl = (await db.query(`insert into bloques (es_plantilla, nombre, estado, foco, esencial_catalogo) values (true, $1, 'planificado', 'volumen', $2) returning id`, [nombre, catalogo])).rows[0].id;
  const sem = (await db.query(`insert into semanas (bloque_id, numero, programacion) values ($1, 1, 'no_iniciada') returning id`, [pl])).rows[0].id;
  for (const [i, dia] of filas.entries()) {
    const ses = (await db.query(`insert into sesiones (semana_id, orden, nombre, tipo) values ($1, $2, $3, 'fuerza') returning id`, [sem, i + 1, `Full body ${i + 1}`])).rows[0].id;
    for (const [j, f] of dia.entries()) {
      await db.query(`insert into sesion_ejercicios (sesion_id, ejercicio_id, orden, superserie, prioridad, series, reps_min, reps_max, rpe_objetivo, rir_objetivo, descanso_seg, notas_coach)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`, [ses, EJ[f.ej], j + 1, f.ss || null, f.pr, f.series || 3, f.min, f.max, f.rpe ?? null, f.rir ?? null, f.desc || 120, f.nota || null]);
    }
  }
  return pl;
};
const DIA1 = [
  { ej: 'Prensa de prueba', pr: 'alta', min: 6, max: 8, rpe: 7, nota: 'Última serie: que te sobren 2 (RPE 8). Antes, 2-3 series de aproximación. Alternativas: sentadilla o zancadas.' },
  { ej: 'Press de prueba', pr: 'alta', min: 8, max: 10, rpe: 9, nota: 'Última serie: al fallo (RPE 10). Técnica (última serie): myo-reps. Alternativas: press banca o flexiones.' },
  { ej: 'Remo de prueba', pr: 'media', min: 8, max: 10, rpe: 7.5, nota: 'Última serie: que te sobre 1 (RPE 9).' },
  { ej: 'Curl de prueba', pr: 'baja', ss: 'A', min: 10, max: 12, rpe: 7.5, nota: 'Última serie: al fallo (RPE 10). Alternativas: curl martillo o curl en polea.' },
  { ej: 'Elevación lateral de prueba', pr: 'baja', ss: 'A', min: 12, max: 15, rpe: 9, nota: 'Última serie: al fallo (RPE 10). Técnica (última serie): parciales en estiramiento.' },
  { ej: 'Gemelo de prueba', pr: 'muy_baja', min: 10, max: 12, rpe: 8.5, nota: 'Última serie: al fallo (RPE 10).' },
  { ej: 'Plancha de prueba', pr: 'muy_baja', min: 30, max: 60, rpe: 9, nota: 'Última serie: al fallo (RPE 10).' },
];
const DIA2 = [
  { ej: 'Press de prueba', pr: 'alta', min: 6, max: 8, rpe: 6, nota: 'Última serie: que te sobren 3 (RPE 7).' },
  { ej: 'Curl de prueba', pr: 'baja', min: 10, max: 12, rpe: 9, rir: null },
  // (uno que Pelayo haya dejado con RIR en la plantilla: no se toca)
  { ej: 'Remo de prueba', pr: 'media', min: 10, max: 12, rir: 3, nota: 'Una nota suya.' },
];
await plantilla(HIP, [DIA1, DIA2]);
// Una de la biblioteca, sin esfuerzo (como las de Pelayo): sigue con «te sobran 2-3»
const BIB = '2 días · Full body · B · Máquinas y mancuernas';
await plantilla(BIB, [[{ ej: 'Prensa de prueba', pr: 'alta', min: 8, max: 12, nota: 'Una nota suya.' }, { ej: 'Curl de prueba', pr: 'baja', min: 10, max: 12 }], [{ ej: 'Press de prueba', pr: 'alta', min: 8, max: 12 }]]);

console.log('La 118');
const priv = (await db.query(`select has_function_privilege('authenticated', 'fbe_privado.esencial_esfuerzo_hipertrofia(uuid)', 'execute') u,
  has_function_privilege('anon', 'fbe_privado.esencial_esfuerzo_hipertrofia(uuid)', 'execute') a`)).rows[0];
check(priv.u === false && priv.a === false, 'la del esfuerzo es privada: nadie la llama desde fuera');
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 118')).rows[0].n) === 1, 'queda apuntada');

await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const alta = {};
for (const n of ['ana', 'berta']) alta[n] = await api.crearAtletaEsencial({ nombre: `${n} Prueba`, email: `${n}@test`, inicio: lunes });
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test', nivel: 'intermedio' });
const base = { objetivo: 'musculo', dias_semana: 2, minutos_sesion: 60, lugar: 'gimnasio', material: ['maquinas'], activo: true, enfermedad: false, sintomas: [], otras: [], lesiones: [] };
const gustos = { ahora: 'si', tecnica: 'si', barra: 'no', prioridad: 'equilibrado', otro: 'no', mayor: 'no' };
const id = {};
const entrar = async (n, codigo) => {
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n);
  await api.canjearCodigo(codigo);
  await api.darConsentimientos();
  id[n] = (await q('select id from atletas where email = $1', [`${n}@test`]))[0].id;
};
const como = (n) => b.auth.entrar(`${n}@test`, `clave-${n}@test`);
const suBloque = async (n) => { await db.exec(superusuario); return (await db.query(`select b.id, b.nombre from bloques b where b.atleta_id = $1 and not b.es_plantilla order by b.numero desc limit 1`, [id[n]])).rows[0]; };
const pautas = async (semana) => { await db.exec(superusuario); return (await db.query(`select e.nombre, s.orden so, x.orden xo, x.superserie ss, x.prioridad, x.series, x.reps_min, x.reps_max, x.rir_objetivo rir, x.rpe_objetivo rpe, x.descanso_seg, x.notas_coach nota
  from sesion_ejercicios x join sesiones s on s.id = x.sesion_id join ejercicios e on e.id = x.ejercicio_id where s.semana_id = $1 order by s.orden, x.orden`, [semana])).rows; };
const primeraSemana = async (bloque) => { await db.exec(superusuario); return (await db.query('select id from semanas where bloque_id = $1 order by numero limit 1', [bloque])).rows[0].id; };
const de = (xs, so, nombre) => xs.find((x) => x.so === so && x.nombre === nombre);
const comprobar = (xs, cuando) => {
  const d1 = (n) => de(xs, 1, n), d2 = (n) => de(xs, 2, n);
  check(xs.length === 10 && xs.every((x) => x.rpe === null), `${cuando}: todo en «te sobran» (sin RPE)`);
  check(Number(d1('Prensa de prueba').rir) === 3 && Number(d1('Remo de prueba').rir) === 2.5 && Number(d2('Press de prueba').rir) === 4,
    'los grandes: te sobran 10 − RPE de sus primeras series (RPE 7 → 3, 7-8 → 2-3, 6 → 4)');
  check(Number(d1('Press de prueba').rir) === 2 && !/Última serie|Técnica/.test(d1('Press de prueba').nota) && !/Última serie/.test(d1('Prensa de prueba').nota) && !/Última serie/.test(d2('Press de prueba').nota),
    'y nunca menos de 2, sin la última serie ni la técnica del libro (aunque en el libro vaya al fallo)');
  check(Number(d1('Curl de prueba').rir) === 2.5 && d1('Curl de prueba').nota === 'Última serie: que te sobre solo 1. Alternativas: curl martillo o curl en polea.',
    'los pequeños: sus primeras series como el libro y la última, que te sobre solo 1 (en lugar del fallo)');
  check(Number(d1('Elevación lateral de prueba').rir) === 1 && d1('Elevación lateral de prueba').nota === null && Number(d2('Curl de prueba').rir) === 1 && d2('Curl de prueba').nota === null,
    'si sus series ya van a 1, todas a 1 y sin nota (y sin la técnica)');
  check(Number(d1('Gemelo de prueba').rir) === 1.5 && d1('Gemelo de prueba').nota === 'Última serie: que te sobre solo 1.' && textoSobran('RIR 1.5') === 'Te sobran 1-2', 'RPE 8-9 → te sobran 1-2, y la última, 1');
  check(d1('Plancha de prueba').rir === null && d1('Plancha de prueba').nota === null, 'la plancha (por tiempo), sin esfuerzo y sin nota');
  check(Number(d2('Remo de prueba').rir) === 3 && d2('Remo de prueba').nota === 'Una nota suya.', 'lo que Pelayo haya dejado con RIR en la plantilla, tal cual');
  check(d1('Curl de prueba').ss === 'A' && d1('Elevación lateral de prueba').ss === 'A' && d1('Curl de prueba').prioridad === 'baja' && d1('Prensa de prueba').reps_min === 6 && d1('Prensa de prueba').descanso_seg === 120,
    'lo demás, como en la plantilla (superseries, prioridad, repeticiones, descanso)');
};

console.log('\nAl asignar el plan con una rutina de hipertrofia elegida');
await entrar('ana', alta.ana.codigo);
await api.esencialElegirRutina(HIP);
await api.guardarCuestionario(id.ana, { ...base, experiencia: '1_3', gustos }, { completar: true });
const r = await api.esencialAsignarPlan();
let bl = await suBloque('ana');
check(r.nuevo && bl.nombre === HIP, 'su plan es la rutina elegida');
comprobar(await pautas(await primeraSemana(bl.id)), 'al asignar');
// (la plantilla no cambia)
await db.exec(superusuario);
const enPlantilla = (await db.query(`select count(*) filter (where x.rpe_objetivo is not null) r, count(*) filter (where x.notas_coach like 'Última serie:%') n from sesion_ejercicios x join sesiones s on s.id = x.sesion_id join semanas w on w.id = s.semana_id join bloques b on b.id = w.bloque_id where b.es_plantilla and b.nombre = $1`, [HIP])).rows[0];
check(Number(enPlantilla.r) === 9 && Number(enPlantilla.n) === 8, 'y la plantilla sigue igual (con su RPE y sus notas, para FBE Equipo)');
// (llamarla otra vez no cambia nada)
const otra = (await db.query('select fbe_privado.esencial_esfuerzo_hipertrofia($1) n', [await primeraSemana(bl.id)])).rows[0].n;
check(otra === 0, 'se puede llamar otra vez sin cambiar nada');

console.log('\nAl cambiar de rutina desde la semana siguiente');
await entrar('berta', alta.berta.codigo);
await api.guardarCuestionario(id.berta, { ...base, experiencia: '1_3', gustos }, { completar: true });
await api.esencialElegirRutina(BIB);
await api.esencialAsignarPlan();
bl = await suBloque('berta');
const w1 = await primeraSemana(bl.id);
const bib = await pautas(w1);
// (3/12/2026, migración 123, capítulo de esfuerzo, punto 11) el esfuerzo de partida ya no es 2-3 para todo: 2-3 en los básicos, 1-2 en el
// primer ejercicio pequeño y 2 en el resto
check(bl.nombre === BIB && bib.length > 0 && bib.every((x) => [1.5, 2, 2.5].includes(Number(x.rir)) && x.rpe === null) && bib[0].nota === 'Una nota suya.', `con una de la biblioteca: el esfuerzo de partida de su tipo de ejercicio (no es de hipertrofia) [${bib.map((x) => x.rir).join()}]`);
// (su semana 1 empezó este lunes)
await db.exec(superusuario);
await db.query(`update semanas set fecha_inicio = $2 where id = $1`, [w1, lunes]);
await db.query(`update bloques set fecha_inicio = $2 where id = $1`, [bl.id, lunes]);
await como('berta');
await api.esencialElegirRutina(HIP);
const nueva = await b.rpc('esencial_semana_siguiente', { p: { base: w1, inicio: proximo, cambio: true, plantilla: HIP, sesiones: [] } });
bl = await suBloque('berta');
check(bl.nombre === HIP, 'pasa a la de hipertrofia desde el lunes que viene');
comprobar(await pautas(nueva), 'al cambiar');

console.log('\nEn FBE Equipo, tal cual');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
await db.exec(superusuario);
const plId = (await db.query('select id from bloques where es_plantilla and nombre = $1', [HIP])).rows[0].id;
const [res] = await api.asignarPlantilla(plId, [lucas.id], proximo);
const eq = await pautas(await primeraSemana(res.bloque.id));
check(res.ok && eq.length === 10 && Number(de(eq, 1, 'Press de prueba').rpe) === 9 && de(eq, 1, 'Press de prueba').rir === null && /^Última serie: al fallo \(RPE 10\)\. Técnica \(última serie\): myo-reps\./.test(de(eq, 1, 'Press de prueba').nota),
  'el coach la asigna con el RPE y las notas de la plantilla (la última serie y la técnica)');
await db.exec('reset role;');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
