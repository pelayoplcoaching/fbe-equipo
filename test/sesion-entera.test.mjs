// (2/1/2027, migraciones 166 y 167) La sesión, de un viaje. sesion_entera() (166) devuelve la sesión, su semana, lo pautado,
// sus series y los ejercicios (con alternativas y sustitutos) de una vez. sesion_con_ultimas() (167), eso mismo y las series
// de «la última vez» de cada ejercicio, sin bajar las 800 últimas del atleta. La app usa la 167 si está; si no, lo pide
// tabla a tabla como antes.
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
const sinLa166 = (b) => Object.assign(Object.create(b), { rpc: async (n, a) => { if (n === 'sesion_con_ultimas') { const e = new Error('Could not find the function public.sesion_con_ultimas(p_atleta, p_sesion) in the schema cache'); e.code = 'PGRST202'; throw e; } return b.rpc(n, a); } });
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
  // Lo que hizo antes, en otras sesiones (para «la última vez»): el press dos veces (vale la más reciente), el remo una, el
  // curl como sustituto del remo, y los fondos (alternativa del press) como sustituto del press hace más tiempo
  await entrarCoach();
  const V = await montar(ana);   // (otro bloque suyo, con dos sesiones más)
  const otra1 = V.dia1, otra2 = V.dia2, q1 = V.p1, q2 = V.p2;
  const q3 = await api.crear('sesion_ejercicios', { sesion_id: otra2.id, ejercicio_id: ej['Press banca'].id, orden: 1, series: 3, reps_min: 6, reps_max: 8, carga_sugerida_kg: 57.5 });
  const q4 = await api.crear('sesion_ejercicios', { sesion_id: otra2.id, ejercicio_id: ej['Remo con barra'].id, orden: 2, series: 2, reps_min: 8, reps_max: 10, carga_sugerida_kg: 47.5 });
  await b.auth.entrar('ana@test', 'contraseña-ana-1');
  const hace = (dias, min = 0) => new Date(Date.now() - dias * 864e5 + min * 60000).toISOString();
  await api.guardarSerie({ sesion_ejercicio_id: q1.id, numero: 1, kg: 55, reps: 6, registrada_en: hace(14) }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: q1.id, numero: 2, kg: 30, reps: 12, sustituto_id: ej.Fondos.id, registrada_en: hace(14, 5) }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: q2.id, numero: 1, kg: 45, reps: 10, registrada_en: hace(14, 9) }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: q3.id, numero: 2, kg: 57.5, reps: 7, registrada_en: hace(7, 4) }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: q3.id, numero: 1, kg: 57.5, reps: 8, registrada_en: hace(7) }, ana.id);
  await api.guardarSerie({ sesion_ejercicio_id: q4.id, numero: 1, kg: 18, reps: 12, sustituto_id: ej.Curl.id, registrada_en: hace(7, 9) }, ana.id);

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
  // «La última vez»
  const U = porFuncion.ultimas, uP = U[ej['Press banca'].id], uR = U[ej['Remo con barra'].id], uC = U[ej.Curl.id], uF = U[ej.Fondos.id];
  check(uP?.sesion_id === otra2.id && uP.series.map((x) => `${x.numero}:${x.kg}×${x.reps}`).join() === '1:57.5×8,2:57.5×7' && uP.pauta?.carga_sugerida_kg === 57.5,
    `«la última vez» del press: la sesión más reciente de las dos (no esta), con sus series en orden y lo que tenía pautado (${uP?.series.map((x) => `${x.kg}×${x.reps}`).join(', ')})`);
  check(uR?.sesion_id === otra1.id && uR.series.length === 1 && uR.series[0].kg === 45 && uC?.sesion_id === otra2.id && uC.series[0].kg === 18 && uC.pauta === null && uF?.sesion_id === otra1.id && uF.series[0].kg === 30 && uF.pauta === null,
    'la del remo, la de hace dos semanas (la semana pasada hizo curl en su lugar); la del curl y la de los fondos, las veces que los hizo como sustituto');
  check(Object.keys(U).length === 4 && !U[ej['Press con mancuernas'].id] && porFuncion.ejercicios[0].ultimas === uP && igual(U, porTablas.ultimas), 'lo que no ha hecho nunca no sale; y es lo mismo que calculándolo con las 800 últimas series');
  const e167 = await b.rpc('sesion_con_ultimas', { p_sesion: A.dia1.id, p_atleta: ana.id });
  check(e167.recientes.length === 5 && !e167.recientes.some((x) => x.kg === 55) && e167.recientes.every((x) => x.atleta_id === ana.id) && e167.pautas_recientes.length === 4 && e167.sesiones_recientes.length === 2 && igual({ ...e167, recientes: 0, pautas_recientes: 0, sesiones_recientes: 0 }, { ...e, recientes: 0, pautas_recientes: 0, sesiones_recientes: 0 }),
    `la función da lo mismo que la 166 y solo las series que hacen falta (${e167.recientes.length}, no todas las del atleta)`);
  const vacia = await api.sesion(A.dia2.id, ana.id);
  check(igual(vacia, await crearApi(sinLa166(b)).sesion(A.dia2.id, ana.id)) && vacia.ejercicios.length === 0, 'una sesión sin nada pautado, igual por los dos caminos');
  await entrarCoach();
  check(igual(await api.sesion(A.dia1.id, ana.id), await crearApi(sinLa166(b)).sesion(A.dia1.id, ana.id)), 'y lo que ve el coach de esa sesión, también');

  // Menos viajes
  await b.auth.entrar('ana@test', 'contraseña-ana-1');
  const conFuncion = [];
  await crearApi(contando(b, conFuncion)).sesion(A.dia1.id, ana.id);
  const de = (l, ...t) => l.filter((x) => t.includes(x)).length;
  check(de(conFuncion, 'r:sesion_con_ultimas') === 1 && de(conFuncion, 's:series') === 0 && de(viajes, 's:series') >= 2 && de(conFuncion, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios') < de(viajes, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios') && de(viajes, 'r:sesion_con_ultimas') === 1,
    `con la función, una llamada en vez de pedir la sesión, la semana, lo pautado, los ejercicios y las series por separado (${de(conFuncion, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios', 's:series')} consultas a esas tablas; sin ella, ${de(viajes, 's:sesiones', 's:semanas', 's:sesion_ejercicios', 's:ejercicios', 's:series')})`);
  const soloUnaVez = [];
  const apiVieja = crearApi(contando(sinLa166(b), soloUnaVez));
  await apiVieja.sesion(A.dia1.id, ana.id); await apiVieja.sesion(A.dia2.id, ana.id);
  check(de(soloUnaVez, 'r:sesion_con_ultimas') === 1, 'en una base sin la 167 se pregunta una sola vez: las siguientes sesiones van directas por el camino de siempre');
  const roto = Object.assign(Object.create(b), { rpc: async (n, a) => { if (n === 'sesion_con_ultimas') throw new TypeError('Load failed'); return b.rpc(n, a); } });
  check(/Load failed/.test((await lanza(() => crearApi(roto).sesion(A.dia1.id, ana.id)))?.message || ''), 'un fallo de red al pedirla sigue siendo un fallo de red (no se confunde con «no está la función»)');

  // Permisos: con los de quien llama
  const deOtra = await b.rpc('sesion_entera', { p_sesion: B.dia1.id });
  check(deOtra.sesion === null && deOtra.semana === null && deOtra.pautados.length === 0 && deOtra.series.length === 0 && deOtra.ejercicios.length === 0, 'una atleta que pide la sesión de otra no recibe nada (ni la sesión, ni lo pautado, ni las series)');
  check(/No se encuentra la sesi/.test((await lanza(() => api.sesion(B.dia1.id, ana.id)))?.message || ''), 'y la app le dice lo de siempre: «No se encuentra la sesión»');
  check((await b.rpc('sesion_entera', { p_sesion: '00000000-0000-4000-8000-000000000000' })).sesion === null, 'una sesión que no existe: nada');
  // (167) ni con la de «la última vez»: pedir la sesión de otra, o la propia diciendo que se es otra, no enseña series ajenas
  await b.auth.entrar('berta@test', 'contraseña-berta-1');
  const ajena = await b.rpc('sesion_con_ultimas', { p_sesion: A.dia1.id, p_atleta: ana.id });
  const propiaConOtra = await b.rpc('sesion_con_ultimas', { p_sesion: B.dia1.id, p_atleta: ana.id });
  check(ajena.sesion === null && ajena.recientes.length === 0 && ajena.series.length === 0 && propiaConOtra.sesion?.id === B.dia1.id && propiaConOtra.recientes.length === 0 && propiaConOtra.pautas_recientes.length === 0,
    'otra atleta no recibe con ella ni la sesión ni las series de Ana, ni siquiera pidiendo su propia sesión con el identificador de Ana');
  await entrarCoach();
  check((await b.rpc('sesion_con_ultimas', { p_sesion: A.dia1.id, p_atleta: ana.id })).recientes.length === 5 && (await b.rpc('sesion_con_ultimas', { p_sesion: A.dia1.id, p_atleta: null })).recientes.length === 0, 'el coach sí las ve; y sin decir de quién, ninguna');
  await b.auth.salir();
  check(!!(await lanza(() => b.rpc('sesion_entera', { p_sesion: A.dia1.id }))) && !!(await lanza(() => b.rpc('sesion_con_ultimas', { p_sesion: A.dia1.id, p_atleta: ana.id }))), 'sin sesión iniciada no se puede llamar a ninguna de las dos');

  // La función y la migración
  const acl = async () => (await db.query(`select proname n, proacl::text a, prosecdef d, provolatile v, proconfig::text c from pg_proc where proname in ('sesion_entera', 'sesion_con_ultimas') order by proname`)).rows;
  const p = await acl();
  check(p.length === 2 && p.every((f) => f.d === false && f.v === 's' && /search_path=/.test(f.c) && !/(^|[{,])=X/.test(f.a) && !/anon=/.test(f.a) && /authenticated=X/.test(f.a)),
    'las dos funciones leen con los permisos de quien llama (no con los del dueño), no escriben, y solo las pueden llamar quienes han iniciado sesión');
  const M = readFileSync(new URL('../supabase/migraciones/167_sesion_con_ultimas.sql', import.meta.url), 'utf8');
  const M166 = readFileSync(new URL('../supabase/migraciones/166_sesion_entera.sql', import.meta.url), 'utf8');
  await db.exec('reset role'); await db.exec(M); await db.exec(M.replace(/\n/g, '\r\n'));
  check(JSON.stringify(await acl()) === JSON.stringify(p) && Number((await db.query('select max(numero) n from public.fbe_migraciones')).rows[0].n) === 167 && MIGRACION_ULTIMA === 167, 'repetir la 167 no cambia nada, y la app sabe que es la última');
  const soloCrea = (m, n) => !/\b(insert|update|delete|alter table|drop table|truncate)\b/i.test(m.replace(/insert into public\.fbe_migraciones[^;]+;/i, '').replace(/^\s*--.*$/gm, '').replace(new RegExp(`delete from public\\.fbe_migraciones where numero > ${n};`, 'g'), ''));
  check(soloCrea(M, 167) && soloCrea(M166, 166), 'ninguna de las dos migraciones toca ningún dato: solo crean su función');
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
  let iguales = 0, conSeries = 0, conAlternativas = 0, conUltimas = 0;
  for (const s of sesiones) {
    const a = await api.sesion(s.id, atleta.id), c = await crearApi(sinLa166(b)).sesion(s.id, atleta.id);
    if (igual(a, c)) iguales++;
    if (a.ejercicios.some((x) => x.hechas.length)) conSeries++;
    if (a.ejercicios.some((x) => x.alternativas.length)) conAlternativas++;
    if (Object.keys(a.ultimas || {}).length) conUltimas++;
  }
  check(sesiones.length >= 3 && iguales === sesiones.length && conUltimas >= 1, `las ${sesiones.length} primeras sesiones de Ana salen iguales por los dos caminos (${conSeries} con series hechas, ${conAlternativas} con alternativas, ${conUltimas} con «la última vez»)`);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const s0 = sesiones[0];
  check(igual(await api.sesion(s0.id, atleta.id), await crearApi(sinLa166(b)).sesion(s0.id, atleta.id)), 'y lo que ve el coach, también');
}

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
