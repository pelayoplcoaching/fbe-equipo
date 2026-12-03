// Migración 121, contra el esquema real (PGlite, con RLS): «No lo noto» entre los motivos de lo que prefiere evitar y los
// seis movimientos básicos en las plantillas de novato de FBE Esencial (el día 2). Lo que deja la base es lo mismo que
// NOVATO_2 y NOVATO_3 de la app. Sin la 121, «No lo noto» se guarda como «No me gusta».
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { NOVATO_2, NOVATO_3, filasNovato3, PRESS_HOMBROS } from '../web/src/logica/esencial-plantilla.js';
import { faltanMovimientos } from '../web/src/logica/seleccion.js';
import { MOTIVOS_EVITAR, mapaEvitados } from '../web/src/logica/perfil-mas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;
const SQL = (n) => readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8');
const SQL_121 = SQL('121_no_lo_noto.sql');

console.log('La 121');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 121')).rows[0].n) === 1, 'queda apuntada');
check((await db.query(`select count(*)::int n from ejercicios where nombre = 'Press de hombros en máquina'`)).rows[0].n === 0, 'en una base sin plantillas de novato no crea ningún ejercicio');

// La biblioteca con los nombres de antes (como la de Pelayo) y las plantillas de novato como las dejan la 092 y la 096
const plantillas = async () => {
  await db.exec(superusuario);
  await db.exec(`delete from bloques where es_plantilla and nombre like 'Novato % días · FBE Esencial'; delete from fbe_migraciones where numero >= 91;`);
  for (const m of ['091_esencial_alta.sql', '092_esencial_semana.sql', '093_esencial_comida.sql', '094_esencial_piloto.sql', '095_esencial_cuestionario.sql', '096_esencial_dias.sql']) await db.exec(SQL(m));
  await db.exec(`insert into fbe_migraciones (numero) select generate_series(97, 120) on conflict do nothing;`);
};
const pautas = async (nombre) => (await db.query(`select s.orden so, s.nombre sn, x.orden xo, e.nombre ej, x.series, x.reps_min, x.reps_max, x.rir_objetivo rir, x.descanso_seg d, x.prioridad, x.notas_coach nota
  from bloques b join semanas w on w.bloque_id = b.id join sesiones s on s.semana_id = w.id join sesion_ejercicios x on x.sesion_id = s.id join ejercicios e on e.id = x.ejercicio_id
  where b.es_plantilla and b.nombre = $1 order by s.orden, x.orden`, [nombre])).rows;
const deLaApp = (p, press = PRESS_HOMBROS) => filasNovato3(p)[0].sesiones.flatMap((s) => s.ejercicios.map((e) => ({ so: s.orden, sn: s.nombre, xo: e.orden, ej: e.nombre === PRESS_HOMBROS ? press : e.nombre,
  series: e.series, reps_min: e.reps_min, reps_max: e.reps_max, rir: e.rir_objetivo, d: e.descanso_seg, prioridad: e.prioridad, nota: e.notas_coach })));
const iguales = (filas, js) => filas.length === js.length && filas.every((f, i) => Object.keys(js[i]).every((k) => String(f[k] ?? '') === String(js[i][k] ?? '') || (f[k] != null && js[i][k] != null && Number(f[k]) === Number(js[i][k]))));

await db.exec(superusuario);
for (const n of ['Prensa (miscelánea)', 'Press plano en máquina', 'Jalón al pecho en máquina', 'Remo en máquina (miscelánea)', 'Curl de bíceps con mancuernas',
  'Peso muerto rumano con mancuernas', 'Puente de glúteo', 'Flexiones', 'Plancha abdominal', PRESS_HOMBROS]) await db.query(`insert into ejercicios (nombre, grupos_musculares, tipo) values ($1, '{}', '{multiarticular}')`, [n]);

console.log('\nLas plantillas de novato, con el press de hombros de la biblioteca');
await plantillas();
const antes2 = await pautas(NOVATO_2.nombre);
check(antes2.length === 10 && antes2.filter((f) => f.so === 2).map((f) => f.ej).join('|') === antes2.filter((f) => f.so === 1).map((f) => f.ej).join('|'), 'antes de la 121, «Novato 2 días» tiene los dos días iguales');
await db.exec(SQL_121);
const n2 = await pautas(NOVATO_2.nombre), n3 = await pautas(NOVATO_3.nombre);
check(iguales(n2, deLaApp(NOVATO_2)), `«Novato 2 días», igual que NOVATO_2 de la app (${n2.length} filas; el día 2: ${n2.filter((f) => f.so === 2).map((f) => f.ej).join(', ')})`);
check(iguales(n3, deLaApp(NOVATO_3)) && n3.length === 15, `«Novato 3 días», igual que NOVATO_3 de la app (el día 2: ${n3.filter((f) => f.so === 2).map((f) => f.ej).join(', ')})`);
check(faltanMovimientos(n2.map((f) => ({ nombre: f.ej, tipo: ['multiarticular'] }))).length === 0 && faltanMovimientos(n3.map((f) => ({ nombre: f.ej, tipo: ['multiarticular'] }))).length === 0,
  'las dos cubren los seis movimientos básicos');
const cab = (await db.query(`select b.descripcion, w.nota_coach from bloques b join semanas w on w.bloque_id = b.id where b.es_plantilla and b.nombre = $1`, [NOVATO_2.nombre])).rows[0];
check(cab.descripcion === NOVATO_2.descripcion && cab.nota_coach === NOVATO_2.nota, 'con su descripción y su nota de la semana, las de la app');
check((await db.query(`select count(*)::int n from ejercicios where nombre = 'Press de hombros en máquina'`)).rows[0].n === 0, 'no crea otro press de hombros: usa el de la biblioteca, con su nombre');
await db.exec(SQL_121);
check(iguales(await pautas(NOVATO_2.nombre), deLaApp(NOVATO_2)) && iguales(await pautas(NOVATO_3.nombre), deLaApp(NOVATO_3)), 'repetirla no cambia nada');

console.log('\nEn una biblioteca sin press de hombros en máquina');
await db.exec(superusuario);
await plantillas();
await db.exec(`delete from ejercicios where nombre = $$${PRESS_HOMBROS}$$;`);
await db.exec(SQL_121);
const creado = (await db.query(`select grupos_musculares g, tipo t, instrucciones i from ejercicios where nombre = 'Press de hombros en máquina'`)).rows;
check(creado.length === 1 && creado[0].g.join() === 'deltoides,triceps' && creado[0].t.join() === 'multiarticular' && creado[0].i.length > 40, 'lo crea, con sus grupos, su tipo y cómo se hace');
check(iguales(await pautas(NOVATO_2.nombre), deLaApp(NOVATO_2, 'Press de hombros en máquina')) && iguales(await pautas(NOVATO_3.nombre), deLaApp(NOVATO_3, 'Press de hombros en máquina')), 'y las plantillas lo llevan en el día 2');

console.log('\n«No lo noto»');
await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test' });
const cod = await api.crearInvitacion(lucas.id);
await b.auth.registrar('lucas@test', 'clave-lucas@test', 'lucas');
await api.canjearCodigo(typeof cod === 'string' ? cod : cod?.codigo || cod);
await api.darConsentimientos();
const [e1, e2] = (await q(`select id from ejercicios order by nombre limit 2`)).map((x) => x.id);
check(MOTIVOS_EVITAR.map(([k]) => k).join() === 'gusto,molestia,material,no_noto', 'la app lo ofrece como cuarto motivo');
let r = await api.guardarPerfil4({ evitados: [{ ejercicio_id: e1, motivo: 'no_noto' }, { ejercicio_id: e2, motivo: 'gusto' }] });
check(mapaEvitados(r)[e1] === 'no_noto' && mapaEvitados(r)[e2] === 'gusto', 'la base lo guarda');
check(/con su motivo/.test((await falla(() => b.rpc('personal_perfil4_guardar', { p_datos: { evitados: [{ ejercicio_id: e1, motivo: 'porque_si' }] } })))?.message || ''), 'y lo que no vale, lo rechaza');

console.log('\nUna base sin la 121');
await db.exec(superusuario);
const SQL_073 = SQL('073_perfil_4.sql');
const i = SQL_073.indexOf('create or replace function public.personal_perfil4_guardar');
await db.exec(SQL_073.slice(i, SQL_073.indexOf('end $$;', i) + 7));
await b.auth.entrar('lucas@test', 'clave-lucas@test');
const sin = crearApi(b);
r = await sin.guardarPerfil4({ evitados: [{ ejercicio_id: e1, motivo: 'no_noto' }] });
check(mapaEvitados(r)[e1] === 'gusto', '«No lo noto» se guarda como «No me gusta», sin fallar');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
