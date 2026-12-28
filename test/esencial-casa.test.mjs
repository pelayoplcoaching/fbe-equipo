// (28/12/2026, migración 163) «Primeras 4 semanas» para quien empieza de cero y entrena en casa: la regla, la base de verdad (PGlite) y
// la demo dan los mismos ejercicios; las series, el esfuerzo y las marcas no cambian; en el gimnasio, todo igual que antes; y en la
// semana 5 sigue con una rutina de casa, no con la de novato (que es de gimnasio).
//   node test/esencial-casa.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { cambiosEnCasa, primerasEnCasa, planEnCasa, seHaceEnCasa, sinGimnasio, DESCRIPCION_CASA } from '../web/src/logica/esencial-casa.js';
import { PRIMERAS_4 } from '../web/src/logica/esencial-plantilla.js';
import { LECCIONES } from '../web/src/logica/esencial-lecciones.js';
import { NOTAS_LUNES, DIA_A_DIA } from '../web/src/logica/esencial-cerca.js';
import { recomendar, RUTINAS } from '../web/src/logica/esencial-catalogo.js';
import { pasoDeHoy, listaListo, primerDia } from '../web/src/logica/esencial-espera.js';
import { planDeLlegada, datosDePlan, resumenPlan } from '../web/src/logica/esencial-llegada.js';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias, lunesDe } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) ok++; else fallos++; console.log(c ? '  ✓' : '  ✗', t); };
const NOMBRES = (c) => primerasEnCasa(PRIMERAS_4.ejercicios, c).map((e) => e.nombre);
const CASOS = [
  ['con mancuernas', { lugar: 'casa', material: ['mancuernas'] }, ['Sentadilla a un banco', 'Peso muerto rumano con mancuernas', 'Flexiones', 'Remo con mancuerna a una mano', 'Plancha abdominal']],
  ['con gomas', { lugar: 'casa', material: ['gomas'] }, ['Sentadilla a un banco', 'Puente de glúteo', 'Flexiones', 'Remo con goma sentado', 'Plancha abdominal']],
  ['sin nada', { lugar: 'casa', material: [] }, ['Sentadilla a un banco', 'Puente de glúteo', 'Flexiones', 'Remo con mochila', 'Plancha abdominal']],
  ['con mancuernas y gomas, al aire libre', { lugar: 'aire_libre', material: ['gomas', 'mancuernas'] }, ['Sentadilla a un banco', 'Peso muerto rumano con mancuernas', 'Flexiones', 'Remo con mancuerna a una mano', 'Plancha abdominal']],
  ['en el gimnasio', { lugar: 'gimnasio', material: ['mancuernas'] }, PRIMERAS_4.ejercicios.map((e) => e.nombre)],
];

console.log('La regla');
for (const [n, c, quiere] of CASOS) check(NOMBRES(c).join() === quiere.join(), `${n}: ${NOMBRES(c).join(' · ')}`);
check(NOMBRES({}).join() === CASOS[4][2].join() && NOMBRES({ lugar: 'gimnasio_basico' }).join() === CASOS[4][2].join(), 'sin decir dónde, o en un gimnasio pequeño, las de la guía');
check(cambiosEnCasa({ material: [] }).every((x) => !/mancuerna/.test(x.nota || '')) && cambiosEnCasa({ material: ['mancuernas'] }).every((x) => !/mochila/.test(x.nota || '')), 'las notas nombran solo lo que tiene');

console.log('\nLos textos, sin gimnasio');
{
  const t = [...LECCIONES.filter((l) => l.semana <= 4).map((l) => l.texto), ...[1, 2, 3, 4].map((n) => NOTAS_LUNES[n]), ...Object.values(DIA_A_DIA)].map(sinGimnasio);
  check(t.every((x) => x.length > 20 && !/m[aá]quina|gimnasio|sala\b/i.test(x)), 'las cuatro lecciones, las notas de los lunes y el día a día no nombran máquinas, sala ni gimnasio');
  check(sinGimnasio(LECCIONES[1].texto) === LECCIONES[1].texto && sinGimnasio(null) === '', 'lo que no habla de eso se queda igual');
  const p = primerDia({ primeras: true, casa: true }), g = primerDia({ primeras: true });
  check(p.length === 4 && p.every((x) => !/m[aá]quina|gimnasio|sala\b/i.test(`${x.titulo} ${x.texto}`)) && g.length === 5, '«Tu primer día»: en casa, cuatro pasos; en el gimnasio, los cinco');
  const ids = (casa) => { const s = new Set(); for (let f = 27; f >= 1; f--) s.add(pasoDeHoy({ faltan: f, conPlan: true, ejercicios: 5, casa })?.id); return s; };
  check(!ids(true).has('gimnasio') && ids(false).has('gimnasio') && !listaListo({ conPlan: true, casa: true }).items.some((x) => x.id === 'gimnasio') && listaListo({ conPlan: true }).items.some((x) => x.id === 'gimnasio'), 'la espera no le pide que mire su gimnasio');
}

console.log('\nAntes de pagar');
{
  const base = { objetivos: ['fuerza'], experiencia: 'ninguna', dias_semana: 2, minutos_sesion: 45, gustos: { prioridad: 'equilibrado', otro: 'no', mayor: 'no', edad: '45_59' } };
  const casa = planDeLlegada({ ...base, lugar: 'casa', material: ['mancuernas'] }, recomendar), gym = planDeLlegada({ ...base, lugar: 'gimnasio' }, recomendar);
  check(casa?.primeras && casa.casa === true && gym?.primeras && gym.casa === false, 'su plan dice si es el de casa');
  check(resumenPlan(datosDePlan(casa)) === 'Primeras 4 semanas · 2 días · En casa' && resumenPlan(datosDePlan(gym)) === 'Primeras 4 semanas · 2 días', 'y su resumen');
}

console.log('\nDespués de las cuatro semanas');
for (const mat of [[], ['mancuernas'], ['gomas'], ['mancuernas', 'banco']]) for (const dias of [2, 3, 5]) {
  const l = recomendar({ cuestionario: { experiencia: 'ninguna', dias_semana: dias, lugar: 'casa', material: mat }, gustos: { prioridad: 'equilibrado', otro: 'no', mayor: 'no' }, trasPrimeras: true });
  if (!(l.length >= 2 && l.every((x) => x.rutina.donde === 'c' && x.rutina.material.every((m) => mat.includes(m))))) check(false, `con ${mat.join(' y ') || 'nada'}, ${dias} días: ${l.map((x) => x.rutina.nombre).join(' | ')}`);
}
check(recomendar({ cuestionario: { experiencia: 'ninguna', dias_semana: 2, lugar: 'gimnasio' }, gustos: {}, trasPrimeras: true })[0].rutina.nombre === 'Novato 2 días · FBE Esencial', 'en casa, solo rutinas de casa que puede hacer; en el gimnasio, la de novato sigue la primera');

// ---------------------------------------------------------------- la base de verdad
console.log('\nLa base (PGlite), con la 163');
const db = await crearPglite(); const b = crearBackendPglite(db); const api = crearApi(b);
const su = async (sql, p = []) => { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`); return (await db.query(sql, p)).rows; };
const dir = new URL('../supabase/migraciones/', import.meta.url), SQL = (f) => readFileSync(new URL(f, dir), 'utf8');
for (const n of ['Prensa (miscelánea)', 'Press plano en máquina', 'Jalón al pecho en máquina', 'Remo en máquina (miscelánea)', 'Curl de bíceps con mancuernas', 'Peso muerto rumano con mancuernas', 'Puente de glúteo', 'Flexiones', 'Plancha abdominal', 'Remo con mancuerna a una mano', 'Remo con goma sentado'])
  await su(`insert into ejercicios (nombre, grupos_musculares, tipo) values ($1, '{}', '{multiarticular}')`, [n]);
// (una de casa en el catálogo, para la semana 5)
const CASA2 = '2 días · Full body en casa, sin material';
{ const pl = (await su(`insert into bloques (es_plantilla, nombre, estado) values (true, $1, 'planificado') returning id`, [CASA2]))[0].id, w = (await su(`insert into semanas (bloque_id, numero, programacion) values ($1, 1, 'no_iniciada') returning id`, [pl]))[0].id;
  for (const o of [1, 2]) { const s = (await su(`insert into sesiones (semana_id, orden, nombre, tipo) values ($1, $2, $3, 'fuerza') returning id`, [w, o, `Día ${o}`]))[0].id; await su(`insert into sesion_ejercicios (sesion_id, ejercicio_id, orden, series, reps_min, reps_max) select $1, id, 1, 3, 8, 12 from ejercicios where nombre = 'Flexiones'`, [s]); } }
await su('delete from fbe_migraciones where numero >= 91');
for (const m of readdirSync(dir).filter((x) => /^\d{3}_.*\.sql$/.test(x) && x >= '091' && x < '164').sort()) { await db.exec('reset role;'); await db.exec(SQL(m)); }
await db.exec('reset role;'); await db.exec(SQL('163_primeras_en_casa.sql'));   // (se puede repetir)
check((await su(`select count(*)::int n from ejercicios where nombre = 'Remo con mochila'`))[0].n === 1 && !(await su(`select has_function_privilege('authenticated', 'fbe_privado.esencial_en_casa(uuid, text, text[])', 'execute') p`))[0].p, '«Remo con mochila», una vez; y la función no la puede llamar nadie desde la app');

await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await su(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const proximo = sumarDias(lunesDe(hoyISO()), 7);
const planDe = async (id) => su(`select w.numero sem, s.orden dia, x.orden o, e.nombre, x.series, x.reps_min, x.reps_max, x.rir_objetivo rir, x.notas_coach nota, w.marcas, k.descripcion, k.nombre bloque from bloques k join semanas w on w.bloque_id = k.id join sesiones s on s.semana_id = w.id
  join sesion_ejercicios x on x.sesion_id = s.id join ejercicios e on e.id = x.ejercicio_id where k.atleta_id = $1 and k.estado <> 'finalizado' order by 1, 2, 3`, [id]);
const gente = {};
const alta = async (n, lugar, material, experiencia = 'ninguna', gustos = null) => {
  await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
  const r = await api.crearAtletaEsencial({ nombre: `${n} Prueba`, email: `${n}@test`, inicio: proximo });
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n); await api.canjearCodigo(r.codigo); await api.darConsentimientos();
  const id = (await su('select id from atletas where email = $1', [`${n}@test`]))[0].id; await b.auth.entrar(`${n}@test`, `clave-${n}@test`);
  await api.guardarCuestionario(id, { objetivos: ['salud'], experiencia, dias_semana: 2, minutos_sesion: 45, otros_deportes: null, ...(gustos ? { gustos } : {}) }, {});
  await api.guardarCuestionario(id, { lugar, material }, {});
  await api.guardarCuestionario(id, { activo: false, enfermedad: false, enfermedad_detalle: null, sintomas: [], otras: [], medicacion_detalle: null }, {});
  await api.guardarCuestionario(id, { lesiones: [], alergias: null }, { completar: true });
  await api.esencialAsignarPlan(); gente[n] = id; return planDe(id);
};
let guia = null;
for (const [i, [n, c, quiere]] of [CASOS[4], ...CASOS.slice(0, 4)].entries()) {
  const f = await alta(`p${i}`, c.lugar, c.material);
  if (!guia) guia = f;
  const igual = f.length === 40 && f.every((x, k) => ['sem', 'dia', 'o', 'series', 'reps_min', 'reps_max', 'rir', 'marcas'].every((q) => String(x[q]) === String(guia[k][q])));
  const suyos = [1, 2, 3, 4].every((s) => [1, 2].every((d) => f.filter((x) => x.sem === s && x.dia === d).map((x) => x.nombre).join() === quiere.join()));
  const notas = i === 0 || cambiosEnCasa(c).every((x) => f.filter((y) => x.a.includes(y.nombre)).every((y) => (y.nota ?? null) === x.nota));
  check(igual && suyos && notas && f[0].bloque === 'Primeras 4 semanas' && planEnCasa({ nombre: f[0].bloque, descripcion: f[0].descripcion }) === (i > 0), `${n}: sus ejercicios en los ocho días, con las series, repeticiones y esfuerzo de la guía${i ? ' y las notas de la app' : ''}`);
}
{ const f = await alta('exp', 'casa', [], '3_5', { ahora: 'si', tecnica: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' }); check(f[0].bloque === CASA2 && !planEnCasa({ nombre: f[0].bloque, descripcion: f[0].descripcion }), 'quien ya entrena sigue con su rutina de casa de siempre'); }

console.log('\nDónde se hace: la sesión abre en «Casa»');
{ const deCasa = RUTINAS.filter((r) => r.donde === 'c' && r.familia !== 'viaje'), resto = RUTINAS.filter((r) => !deCasa.includes(r)), mal = [...deCasa.filter((r) => !seHaceEnCasa({ nombre: r.nombre })), ...resto.filter((r) => seHaceEnCasa({ nombre: r.nombre }))];
  check(deCasa.length >= 8 && resto.length > 30 && !mal.length, `las ${deCasa.length} rutinas de casa del catálogo, y ninguna de las otras ${resto.length}${mal.length ? `: ${mal.map((r) => r.nombre).join(', ')}` : ''}`);
  check(seHaceEnCasa({ nombre: 'Primeras 4 semanas', descripcion: DESCRIPCION_CASA }) && !seHaceEnCasa({ nombre: 'Primeras 4 semanas', descripcion: 'La guía del vídeo' }) && !seHaceEnCasa(null) && !seHaceEnCasa({}), 'las cuatro semanas, solo en su versión para casa');
  const ses = readFileSync(new URL('../web/src/ui/atleta/Sesion.jsx', import.meta.url), 'utf8');
  check(/planDeCasa = esPorSuCuenta\(atleta\) && !propio && seHaceEnCasa\(programa\?\.bloque\)/.test(ses) && /lugarDicho \|\| \(planDeCasa \? 'casa' : 'gimnasio'\)/.test(ses), 'solo a quien va por su cuenta, y manda lo que elija en la sesión');
  // (28/12/2026) a la sesión le llegaba «programa.datos» de lo que ya eran los datos, o sea, nada: ni esto ni «Lo siguiente: …» del final
  const app = readFileSync(new URL('../web/src/ui/atleta/AtletaApp.jsx', import.meta.url), 'utf8');
  check(/const programa = compartido\.programa\.datos;/.test(app) && /<Sesion id=\{sesionId\}[^>]* programa=\{programa\} \/>/.test(app), 'y a la sesión le llega el plan'); }

console.log('\nLa semana 5, sin elegir nada');
const semana5 = async (n) => {
  const id = gente[n];
  // (como si hubiera empezado hace cuatro lunes y lo tuviera todo hecho)
  await su(`update semanas w set fecha_inicio = w.fecha_inicio - 35 from bloques k where k.id = w.bloque_id and k.atleta_id = $1`, [id]);
  await su(`update bloques set fecha_inicio = fecha_inicio - 35, fecha_fin = fecha_fin - 35 where atleta_id = $1`, [id]);
  await su(`update sesiones s set completada = true, fecha_realizada = w.fecha_inicio from semanas w join bloques k on k.id = w.bloque_id where s.semana_id = w.id and k.atleta_id = $1`, [id]);
  await b.auth.entrar(`${n}@test`, `clave-${n}@test`);
  const r = await api.prepararSemanaEsencial(id);
  return { r, plan: await planDe(id), at: (await su('select esencial_plantilla p from atletas where id = $1', [id]))[0].p };
};
const c5 = await semana5('p3'), g5 = await semana5('p0');
check(c5.r?.tipo === 'cambio' && c5.plan[0]?.bloque === CASA2 && c5.at === CASA2, `en casa: «${c5.plan[0]?.bloque}»`);
check(g5.r?.tipo === 'novato' && g5.plan[0]?.bloque === 'Novato 2 días · FBE Esencial' && g5.at == null, `en el gimnasio: «${g5.plan[0]?.bloque}», como siempre`);

console.log('\nLa demo');
for (const [n, c, quiere] of CASOS) {
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoyISO(), { esencial: true }), persistir: false }), a2 = crearApi(bd);
  await bd.auth.entrar('marina@fbe.demo', 'demo'); const yo = (await bd.select('atletas', { eq: { email: 'marina@fbe.demo' } }))[0];
  await a2.guardarCuestionario(yo.id, { objetivos: ['salud'], experiencia: 'ninguna', dias_semana: 2, minutos_sesion: 45, otros_deportes: null }, {});
  await a2.guardarCuestionario(yo.id, { lugar: c.lugar, material: c.material }, {});
  await a2.guardarCuestionario(yo.id, { activo: false, enfermedad: false, enfermedad_detalle: null, sintomas: [], otras: [], medicacion_detalle: null }, {});
  await a2.guardarCuestionario(yo.id, { lesiones: [], alergias: null }, { completar: true });
  await a2.esencialAsignarPlan(); const p = await a2.programa(yo.id), w = p.semanas.find((x) => x.numero === 1), d = await a2.sesion(p.sesiones[w.id][0].id, yo.id);
  check(d.ejercicios.map((x) => x.ejercicio.nombre).join() === quiere.join() && planEnCasa(p.bloques) === (c.lugar !== 'gimnasio') && (c.lugar === 'gimnasio' || p.bloque.descripcion === DESCRIPCION_CASA), `${n}: los mismos`);
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
