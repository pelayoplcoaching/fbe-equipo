// (2/1/2027, migración 166) La sesión, de un viaje. sesion_entera() devuelve la sesión, su semana, lo pautado, sus series y
// los ejercicios (con alternativas y sustitutos) de una vez. La app la usa si está; si no, lo pide tabla a tabla como antes.
// Aquí: que por los dos caminos sale EXACTAMENTE lo mismo (en la base de verdad en miniatura, con sus permisos, y en la
// demo), que con ella se hacen menos viajes, y que no deja ver a nadie nada que no viera ya.
//   node test/sesion-entera.test.mjs
import { readFileSync } from 'node:fs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { MIGRACION_ULTIMA } from '../web/src/datos/migracion.js';
import { hoyISO, lunesDe } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lanza = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });

// Lo mismo, sin que importe cómo viene escrita una hora (la función la da como la base; las tablas de la base de pruebas,
// ya pasada a ISO) ni el orden de las claves
const HORA = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}(:?\d{2})?)$/;
const normal = (x) => (Array.isArray(x) ? x.map(normal)
  : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, normal(x[k])]))
  : typeof x === 'string' && HORA.test(x) ? new Date(x.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00')).toISOString() : x);
const igual = (a, b) => JSON.stringify(normal(a)) === JSON.stringify(normal(b));
// La misma capa de datos sobre una base que no tiene la 166 (la función no existe) y que cuenta sus viajes
const sinLa166 = (b) => Object.assign(Object.create(b), { rpc: async (n, a) => { if (n === 'sesion_entera') { const e = new Error('Could not find the function public.sesion_entera(p_sesion) in the schema cache'); e.code = 'PGRST202'; throw e; } return b.rpc(n, a); } });
const contando = (b, lista) => Object.assign(Object.create(b), {
  select: (t, f) => { lista.push(`s:${t}`); return b.select(t, f); },
  rpc: (n, a) => { lista.push(`r:${n}`); return b.rpc(n, a); },
});

console.log('En la base de verdad en miniatura (con sus permisos)');
{
  const db = await crearPglite();
  const b = crearBackendPglite(db), api = crearApi(b);
  await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
  await b.sql(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
  const entrarCoach = () => b.auth.entrar('coach@fbe.test', 'contraseña-coach');
  const alta = async (nombre, email, clave) => {
    await entrarCoach();
    const a = await api.crearAtleta({ nombre, email });
    const codigo = await api.crearInvitacion(a.id);
    await b.auth.registrar(email, clave, nombre);
    await api.canjearCodigo(codigo);
    await b.sql(`update atletas set estado = 'activo' where id = $1`, [a.id]);
    return a;
  };
  const ana = await alta('Ana', 'ana@test', 'contraseña-ana-1');
  const berta = await alta('Berta', 'berta@test', 'contraseña-berta-1');
  await entrarCoach();
  const ej = {};
  for (const n of ['Press banca', 'Remo con barra', 'Fondos', 'Press con mancuernas', 'Curl']) ej[n] = await api.crear('ejercicios', { nombre: n, grupos_musculares: ['pectoral'] });
  await api.actualizar('ejercicios', ej['Press banca'].id, { alternativas: [ej.Fondos.id, ej['Press con mancuernas'].id] });
  const montar = async (atleta) => {
    const bloque = await api.nuevoBloque(atleta.id, { nombre: 'Base', foco: 'adaptacion', fecha_inicio: lunesDe(hoyISO()), semanas: 2, sesionesPorSemana: 2 });
    const completo = await api.bloqueCompleto(bloque.id);
    const [dia1, dia2] = completo.sesiones[completo.semanas[0].id];
    const p2 = await api.crear('sesion_ejercicios', { sesion_id: dia1.id, ejercicio_id: ej['Remo con barra'].id, orden: 2, series: 3, reps_min: 8, reps_max: 10, carga_sugerida_kg: 50 });
    const p1 = await api.crear('sesion_ejercicios', { sesion_id: dia1.id, ejercicio_id: ej['Press banca'].id, orden: 1, series: 3, reps_min: 6, reps_max: 8, rir_objetivo: 2, carga_sugerida_kg: 60.5 });
    await api.publicarSemana?.(completo.semanas[0].id).catch(() => {});
    await b.sql(`update semanas set programacion = 'programada' where bloque_id = $1`, [bloque.id]).catch(() => {});
    return { bloque, dia1, dia2, p1, p2 };
  };
  const A = await montar(ana), B = await montar(berta);
  await b.auth.entrar('ana@test', 'contraseña-ana-1');
  await api.guardarSerie({ sesion_ejercicio_id: A.p1.id, numero: 2, kg: 62.5, reps: 7, rpe: 9 }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: A.p1.id, numero: 1, kg: 60, reps: 8, rpe: 8 }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: A.p2.id, numero: 1, kg: 20, reps: 10, sustituto_id: ej.Curl.id }, ana.id);

  // La función, tal cual
  const e = await b.rpc('sesion_entera', { p_sesion: A.dia1.id });
  check(e.sesion.id === A.dia1.id && e.semana?.id === e.sesion.semana_id && e.pautados.map((p) => p.id).join() === [A.p1.id, A.p2.id].join() && e.series.map((s) => s.numero).join() === '1,1,2',
    'devuelve la sesión, su semana, lo pautado en su orden y las series por su número');
  const nombres = e.ejercicios.map((x) => x.nombre).sort().join();
  check(nombres === 'Curl,Fondos,Press banca,Press con mancuernas,Remo con barra', `y los ejercicios de lo pautado, sus alternativas y el que se usó de sustituto (${nombres})`);
  check(e.pautados[0].carga_sugerida_kg === 60.5 && e.series.find((s) => s.numero === 2).kg === 62.5 && Array.isArray(e.ejercicios.find((x) => x.nombre === 'Press banca').alternativas), 'con sus números como números y sus listas como listas');

  // Por los dos caminos, lo mismo
  const porFuncion = await api.sesion(A.dia1.id, ana.id);
  const viajes = [];
  const porTablas = await crearApi(contando(sinLa166(b), viajes)).sesion(A.dia1.id, ana.id);
  check(igual(porFuncion, porTablas), 'api.sesion da EXACTAMENTE lo mismo con la función que pidiéndolo tabla a tabla (la atleta, su sesión con series, una alternativa y un sustituto)');
  check(porFuncion.ejercicios.length === 2 && porFuncion.ejercicios[0].hechas.length === 2 && porFuncion.ejercicios[0].alternativas.length === 2 && porFuncion.ejercicios[1].hechas[0].sustituto_id === ej.Curl.id && !!porFuncion.ejerciciosPorId[ej.Curl.id] && porFuncion.semana.numero === 1,
    'y es lo que tiene que ser: dos ejercicios, sus series, las dos alternativas del press y el sustituto del remo');
  const vacia = await api.sesion(A.dia2.id, ana.id);
  check(igual(vacia, await crearApi(sinLa166(b)).sesion(A.dia2.id, ana.id)) && vacia.ejercicios.length === 0, 'una sesión sin nada pautado, igual por los dos caminos');
  await entrarCoach();
  check(igual(await api.sesion(A.dia1.id, ana.id), await crearApi(sinLa166(b)).sesion(A.dia1.id, ana.id)), 'y lo que ve el coach de esa sesión, también');

  // Menos viajes
  await b.auth.entrar('ana@test', 'contraseña-ana-1');
  const conFuncion = [];
  await crearApi(contando(b, conFuncion)).sesion(A.dia1.id, ana.id);
  const de = (l, ...t) => l.filter((x) => t.includes(x)).length;
  check(de(conFuncion, 'r:sesion_entera') === 1 && de(conFuncion, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios') < de(viajes, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios') && de(viajes, 'r:sesion_entera') === 1,
    `con la función, una llamada en vez de pedir la sesión, la semana, lo pautado y los ejercicios por separado (${de(conFuncion, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios')} consultas a esas tablas; sin ella, ${de(viajes, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios')})`);
  const soloUnaVez = [];
  const apiVieja = crearApi(contando(sinLa166(b), soloUnaVez));
  await apiVieja.sesion(A.dia1.id, ana.id); await apiVieja.sesion(A.dia2.id, ana.id);
  check(de(soloUnaVez, 'r:sesion_entera') === 1, 'en una base sin la 166 se pregunta una sola vez: las siguientes sesiones van directas por el camino de siempre');
  const roto = Object.assign(Object.create(b), { rpc: async (n, a) => { if (n === 'sesion_entera') throw new TypeError('Load failed'); return b.rpc(n, a); } });
  check(/Load failed/.test((await lanza(() => crearApi(roto).sesion(A.dia1.id, ana.id)))?.message || ''), 'un fallo de red al pedirla sigue siendo un fallo de red (no se confunde con «no está la función»)');

  // Permisos: con los de quien llama
  const deOtra = await b.rpc('sesion_entera', { p_sesion: B.dia1.id });
  check(deOtra.sesion === null && deOtra.semana === null && deOtra.pautados.length === 0 && deOtra.series.length === 0 && deOtra.ejercicios.length === 0, 'una atleta que pide la sesión de otra no recibe nada (ni la sesión, ni lo pautado, ni las series)');
  check(/No se encuentra la sesi/.test((await lanza(() => api.sesion(B.dia1.id, ana.id)))?.message || ''), 'y la app le dice lo de siempre: «No se encuentra la sesión»');
  check((await b.rpc('sesion_entera', { p_sesion: '00000000-0000-4000-8000-000000000000' })).sesion === null, 'una sesión que no existe: nada');
  await b.auth.salir();
  check(!!(await lanza(() => b.rpc('sesion_entera', { p_sesion: A.dia1.id }))), 'sin sesión iniciada no se puede llamar');

  // La función y la migración
  const acl = async () => (await db.query(`select proacl::text a, prosecdef d, provolatile v, proconfig::text c from pg_proc where proname = 'sesion_entera'`)).rows;
  const p = await acl();
  check(p.length === 1 && p[0].d === false && p[0].v === 's' && /search_path=/.test(p[0].c) && !/(^|[{,])=X/.test(p[0].a) && !/anon=/.test(p[0].a) && /authenticated=X/.test(p[0].a),
    'la función lee con los permisos de quien llama (no con los del dueño), no escribe, y solo la pueden llamar quienes han iniciado sesión');
  const M = readFileSync(new URL('../supabase/migraciones/166_sesion_entera.sql', import.meta.url), 'utf8');
  await db.exec('reset role'); await db.exec(M); await db.exec(M.replace(/\n/g, '\r\n'));
  check(JSON.stringify(await acl()) === JSON.stringify(p) && Number((await db.query('select max(numero) n from public.fbe_migraciones')).rows[0].n) === 166 && MIGRACION_ULTIMA === 166, 'repetir la 166 no cambia nada, y la app sabe que es la última');
  check(!/\b(insert|update|delete|alter table|drop table|truncate)\b/i.test(M.replace(/insert into public\.fbe_migraciones[^;]+;/i, '').replace(/^\s*--.*$/gm, '').replace(/delete from public\.fbe_migraciones where numero > 166;/g, '')), 'la migración no toca ningún dato: solo crea la función');
}

console.log('\nEn la demo, igual');
{
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  await b.iniciar?.();
  const api = crearApi(b);
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const atleta = await api.miAtleta();
  const programa = await api.programa(atleta.id);
  const sesiones = Object.values(programa?.sesiones || {}).flat().slice(0, 8);
  let iguales = 0, conSeries = 0, conAlternativas = 0;
  for (const s of sesiones) {
    const a = await api.sesion(s.id, atleta.id), c = await crearApi(sinLa166(b)).sesion(s.id, atleta.id);
    if (igual(a, c)) iguales++;
    if (a.ejercicios.some((x) => x.hechas.length)) conSeries++;
    if (a.ejercicios.some((x) => x.alternativas.length)) conAlternativas++;
  }
  check(sesiones.length >= 3 && iguales === sesiones.length, `las ${sesiones.length} primeras sesiones de Ana salen iguales por los dos caminos (${conSeries} con series hechas, ${conAlternativas} con alternativas)`);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const s0 = sesiones[0];
  check(igual(await api.sesion(s0.id, atleta.id), await crearApi(sinLa166(b)).sesion(s0.id, atleta.id)), 'y lo que ve el coach, también');
}

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
