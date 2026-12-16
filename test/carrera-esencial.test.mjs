// (1.0.5, punto 9) La carrera por su cuenta (FBE Esencial) y la petición de un plan (FBE Equipo): las cuentas y los textos
// (logica/carrera-esencial.js), la demo (como la migración 136) y que sus pantallas están donde tienen que estar, apagadas.
// La base, en carrera-136.test.mjs.
import { readFileSync } from 'node:fs';
import * as C from '../web/src/logica/carrera-esencial.js';
import { APAGADO, encendido } from '../web/src/logica/esencial-respuestas.js';
import { REVISAR_POR } from '../web/src/logica/esencial-ajustes.js';
import { sinTuCoach } from '../web/src/logica/esencial.js';
import { SEMAFORO } from '../web/src/logica/carrera.js';
import { respuestaManana } from '../web/src/logica/carrera-salud.js';
import { hoyISO, lunesDe, sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('El plan de quien va por su cuenta');
const hoy = '2027-01-13'; // un miércoles
check(C.lunesInicio(hoy) === '2027-01-18' && C.lunesInicio('2027-01-11') === '2027-01-11' && C.lunesInicio('2027-01-12') === '2027-01-11', 'empieza este lunes si hoy es lunes o martes; si no, el que viene (como el asistente)');
const f10 = C.fechaPorDefecto({ km: 10, hoy, nivel: 'intermedio', kmAhora: 15, largaAhora: 8 });
const f10e = C.fechaPorDefecto({ km: 10, hoy, nivel: 'empieza', kmAhora: 0 });
check(f10 === '2027-03-14' && new Date(`${f10}T12:00:00Z`).getUTCDay() === 0 && f10e > f10, `la fecha que propone: un domingo; 8 semanas si ya corre; más si empieza (${f10}, ${f10e})`);
const p = C.planEsencial({ km: 10, fecha: f10, hoy, nivel: 'intermedio', kmAhora: 15, largaAhora: 8, dias: [2, 7] });
check(!p.error && p.viable.ok && p.dias === 2 && p.semanas.length === 8 && p.nombre === 'Tu 10 km', 'con 15 km por semana: 8 semanas, 2 días, llega bien');
check(p.semanas.slice(0, -1).every((s) => s.sesiones.length === 2 && s.sesiones.every((x) => [2, 7].includes(x.dia))), 'los dos días que elige (martes y domingo)');
const ult = p.semanas[p.semanas.length - 1];
check(ult.sesiones.some((x) => x.tipo === 'carrera' && x.dia === 7 && x.km === 10) && ult.sesiones.length === 2, 'la última, su carrera (el domingo) y un rodaje antes');
check(Math.max(...p.semanas.map((s) => s.km_max || 0)) <= 60 && p.semanas.every((s) => s.sesiones.filter((x) => x.tipo !== 'descanso').length <= 2), 'nunca más de 2 salidas ni de 60 km por semana');
const pa = C.planEsencial({ km: 10, fecha: f10, hoy, nivel: 'avanzado', kmAhora: 15, largaAhora: 8 });
const pi = C.planEsencial({ km: 10, fecha: f10, hoy, nivel: 'intermedio', kmAhora: 15, largaAhora: 8 });
check(pa.nivel === 'intermedio' && JSON.stringify(pa.semanas) === JSON.stringify(pi.semanas), 'sin «avanzado»: por su cuenta, como mucho «intermedio»');
const pz = C.planEsencial({ km: 5, fecha: C.fechaPorDefecto({ km: 5, hoy, nivel: 'intermedio', kmAhora: 15 }), hoy, nivel: 'intermedio', kmAhora: 15, sinZ5: true });
const zmax = (x) => Math.max(Number(x.zona_hasta || x.zona) || 0, ...(x.partes || []).map((q) => Number(q.zona_hasta || q.zona) || 0));
check(pz.semanas.every((s) => s.sesiones.every((x) => x.tipo === 'carrera' || zmax(x) < 5)), 'sin el visto bueno médico para lo intenso: nada de Z5');
check(C.planEsencial({ km: 21.1, fecha: f10, hoy }).error === 'Elige 5 o 10 km.' && C.planEsencial({ km: 5, hoy }).error === 'Elige la fecha de tu carrera.', 'solo 5 o 10 km, con fecha');
const corto = C.planEsencial({ km: 10, fecha: '2027-02-07', hoy, nivel: 'empieza', kmAhora: 0 });
check(!corto.error && corto.viable.ok === false && !!corto.viable.texto, 'con poco tiempo, el plan dice que no llega bien (la pantalla no deja empezarlo)');
const g = C.paraGuardar(p, { prudente: true });
check(g.km === 10 && g.fecha === f10 && g.inicio === p.semanas[0].lunes && g.prudente === true && g.semanas.length === 8 && g.semanas.every((s) => !('fase' in s)) && g.fases.every((f) => f.nombre && f.semanas),
  'lo que va a la base: sin lo que solo se enseña');
check(JSON.stringify(C.moverDias([{ sesiones: [{ dia: 3 }, { dia: 6 }] }], [5, 1])[0].sesiones.map((x) => x.dia)) === '[1,5]' && JSON.stringify(C.diasValidos([4, 4])) === '[3,6]',
  'los días: el rodaje al primero y la otra al segundo; si no son dos distintos, los de serie');
check(JSON.stringify(C.loQueCorre([{ fecha_realizada: sumarDias(lunesDe(hoy), -3), cardio_hecho: { modalidad: 'carrera', km: 8 }, cardio: { tipo: 'larga' } },
  { fecha_realizada: sumarDias(lunesDe(hoy), -10), cardio_hecho: { modalidad: 'carrera', km: 12 } }], hoy)) === '{"kmAhora":5,"largaAhora":12,"nivel":"empieza"}' && C.loQueCorre([], hoy) === null,
  'lo que corre ahora, de lo apuntado (la media de 4 semanas y su salida más larga)');

console.log('\nSu salud para correr');
check(C.saludParaCorrer({ resultado: 'sin_valoracion' }).puede && !C.saludParaCorrer({ resultado: 'sin_valoracion' }).sinZ5, 'sin valoración: plan completo');
check(C.saludParaCorrer({ resultado: 'valorar_antes_vigoroso' }).sinZ5 && C.saludParaCorrer({ resultado: 'valorar_antes_vigoroso' }).puede, 'valoración solo para lo intenso: sin Z5');
check(!C.saludParaCorrer({ resultado: 'valorar_antes' }).puede && !C.saludParaCorrer({ resultado: 'parar_y_valorar' }).puede, 'valoración antes de empezar: no se prepara');
check(C.saludParaCorrer({ resultado: 'parar_y_valorar', vistoBueno: '2027-01-02' }).puede && !C.saludParaCorrer({ resultado: 'parar_y_valorar', vistoBueno: '2027-01-02' }).sinZ5, 'con el visto bueno de su médico, plan completo');

console.log('\nSu salida de la semana');
const sem = [{ lunes: '2027-01-11', sesiones: [{ tipo: 'facil', titulo: 'Rodaje suave', dia: 2, km: 5, zona: 2 }, { tipo: 'descanso', dia: 4 }, { tipo: 'larga', dia: 6, km: 8, zona: 2 }] }];
const l = C.salidasDeLaSemana(sem, '2027-01-12');
check(l.length === 2 && l[0].i === 0 && l[0].hoy && l[1].i === 2 && l[1].fecha === '2027-01-16', 'las de esta semana (sin el descanso), con su sitio y su día');
check(C.salidaQueToca(sem, [], '2027-01-12').i === 0 && C.salidaQueToca(sem, [], '2027-01-14').i === 2, 'la de hoy; si no, la siguiente');
const hecha = [{ fecha_realizada: '2027-01-12', nombre: 'Rodaje suave', cardio_hecho: { modalidad: 'carrera', minutos: 30 } }];
check(C.salidaQueToca(sem, hecha, '2027-01-12').i === 2 && C.salidaQueToca(sem, [...hecha, { fecha_realizada: '2027-01-16', nombre: 'Tirada larga', cardio_hecho: { modalidad: 'carrera', minutos: 50 } }], '2027-01-16') === null,
  'la hecha ya no sale; con las dos hechas, nada');
check(C.salidaQueToca(sem, [], '2027-01-18') === null, 'otra semana sin plan: nada');
const dosIguales = [{ lunes: '2027-01-11', sesiones: [{ tipo: 'facil', titulo: 'Correr 1 y andar 1, × 10', dia: 3, km: 2, zona: 2 }, { tipo: 'facil', titulo: 'Correr 1 y andar 1, × 10', dia: 6, km: 2, zona: 2 }] }];
const unaIgual = [{ fecha_realizada: '2027-01-11', nombre: 'Correr 1 y andar 1, × 10', cardio_hecho: { modalidad: 'carrera', minutos: 20 } }];
check(C.salidaQueToca(dosIguales, unaIgual, '2027-01-11')?.i === 1 && C.salidaQueToca(dosIguales, [...unaIgual, { ...unaIgual[0], fecha_realizada: '2027-01-13' }], '2027-01-13') === null
  && C.salidaHecha(unaIgual, C.salidasDeLaSemana(dosIguales, '2027-01-11')[1], '2027-01-11', C.salidasDeLaSemana(dosIguales, '2027-01-11')) === false,
  'dos salidas que se llaman igual (primeras semanas): una hecha tacha solo la primera');
check(C.tituloSalida({ tipo: 'larga' }) === 'Tirada larga' && C.tituloSalida({ tipo: 'facil' }) === 'Rodaje suave' && C.tituloSalida({ tipo: 'calidad' }) === 'Carrera de calidad' && C.tituloSalida({ titulo: 'Series 6 × 800 m' }) === 'Series 6 × 800 m',
  'su nombre (como lo apunta la base)');
check(/when 'larga' then 'Tirada larga'\s+when 'calidad' then 'Carrera de calidad' else 'Rodaje suave'/.test(leer('supabase/migraciones/136_carrera_esencial.sql')), 'y la base lo apunta con el mismo nombre');
check(C.cuandoSalida('2027-01-12', '2027-01-12') === 'Hoy' && C.cuandoSalida('2027-01-13', '2027-01-12') === 'Mañana' && C.cuandoSalida('2027-01-16', '2027-01-12') === 'El sábado', '«Hoy», «Mañana», «El sábado»');
check(JSON.stringify(C.limpiarSalida({ minutos: '32', seg: '10', km: '5,4', fc_media: '148', dolor: '2', semaforo: 'ambar' }).hecho) === '{"modalidad":"carrera","minutos":32,"seg":10,"km":5.4,"fc_media":148,"dolor":2,"semaforo":"ambar"}',
  'lo que apunta, como en la sesión de carrera (con el semáforo de antes de salir)');
check(!!C.limpiarSalida({ minutos: '' }).error && !!C.limpiarSalida({ minutos: '30', dolor: '11' }).error && !!C.limpiarSalida({ minutos: '30', seg: '70' }).error, 'sin minutos o con datos raros, no');

console.log('\nSin «tu coach» para quien va por su cuenta');
const suyo = { modalidad: 'por_su_cuenta' };
check(sinTuCoach(SEMAFORO.rojo.texto, suyo).startsWith('Hoy no entrenes: descansa. Si es por fiebre') && sinTuCoach(SEMAFORO.rojo.texto, { modalidad: 'seguimiento' }) === SEMAFORO.rojo.texto, 'el semáforo en rojo');
check(['peor', 'igual'].every((como) => !/coach/.test(sinTuCoach(respuestaManana({ fecha: hoy, dolor: 4, como }, null)?.texto || '', suyo))) && !/coach/.test(sinTuCoach(respuestaManana({ fecha: hoy, dolor: 7, como: 'peor' }, { como: 'peor' })?.texto || '', suyo)),
  'la mañana siguiente');
check(sinTuCoach('Si tienes diabetes y te pinchas insulina o tomas sulfonilureas, esto te lo pauta tu coach.', suyo) === 'Si tienes diabetes y te pinchas insulina o tomas sulfonilureas, háblalo antes con tu médico.', 'el día de la carrera');

console.log('\nFBE Equipo: pedir un plan');
const pet = C.limpiarPeticion({ km: 10, fecha: '2027-03-14', dias: 3, kmAhora: '12', larga: '6', nivel: 'empieza', nota: ' La de mi barrio ' }, hoy).peticion;
check(JSON.stringify(pet) === '{"distancia_km":10,"fecha":"2027-03-14","dias":3,"km_ahora":12,"larga_km":6,"nivel":"empieza","nota":"La de mi barrio"}', 'la petición, limpia');
check(!!C.limpiarPeticion({ km: 21 }, hoy).error && !!C.limpiarPeticion({ km: 5, fecha: '2027-01-15' }, hoy).error && !!C.limpiarPeticion({ km: 5, dias: 7 }, hoy).error && !C.limpiarPeticion({ km: 5 }, hoy).error,
  '5 o 10 km, la carrera dentro de una semana o más (o sin fecha), de 2 a 6 días');
check(C.textoPeticion(pet) === 'Un plan de 10 km para el 14/3/2027, 3 días a la semana. Corre unos 12 km por semana (su salida más larga, 6 km). Nivel: empieza.'
  && C.textoPeticion(pet, { suya: true }) === 'Un plan de 10 km para el 14/3/2027, 3 días a la semana. Corres unos 12 km por semana (tu salida más larga, 6 km). Nivel: empiezo.', 'cómo se lee (para Pelayo y para él)');
check(JSON.stringify(C.asistenteDePeticion(pet)) === '{"evento":"otra","nombre":"10 km","km":"10","fecha":"2027-03-14","dias":"3","kmAhora":"12","larga":"6","nivel":"empieza"}', 'lo que rellena en el asistente del coach');
check(C.peticionQueEnsenar([{ estado: 'anulada' }, { estado: 'pendiente', id: 1 }], hoy)?.id === 1 && C.peticionQueEnsenar([{ estado: 'rechazada', id: 2, resuelta_en: '2027-01-10T10:00:00Z' }], hoy)?.id === 2
  && C.peticionQueEnsenar([{ estado: 'rechazada', id: 2, resuelta_en: '2026-11-10T10:00:00Z' }], hoy) === null, 'la pendiente; si no, la resuelta en el último mes');

console.log('\nApagado hasta después del lanzamiento');
check(APAGADO.has('carrera_esencial') && !encendido('carrera_esencial') && encendido('carrera_esencial', true) && C.PEDIR_CARRERA === false, 'apagado en FBE Esencial y en FBE Equipo (en la demo, con «?previa=1», se ve)');
check(REVISAR_POR.carrera_esencial?.tipo === 'regla' && /136/.test(REVISAR_POR.carrera_esencial.que), 'en el panel de Pelayo, para encenderlo (y probarlo en una cuenta)');
const carreraJsx = leer('web/src/ui/atleta/Carrera.jsx'), perfil = leer('web/src/ui/atleta/Perfil.jsx');
check(/perezoso\(\(\) => import\('\.\/CarreraEsencial\.jsx'\), 'SalidaEsencial'/.test(carreraJsx) && /perezoso\(\(\) => import\('\.\/CarreraEsencial\.jsx'\), 'DejarCarrera'/.test(carreraJsx)
  && /perezoso\(\(\) => import\('\.\/CarreraEsencial\.jsx'\), 'FilaCarrera'/.test(perfil) && /<FilaCarrera \/>/.test(perfil), 'sus pantallas, aparte (fuera del arranque): la salida y dejarlo en «Tu carrera»; la fila, en su perfil');
check(!/from '\.\.\/\.\.\/logica\/carrera-plan\.js'/.test(leer('web/src/logica/carrera-avisos.js')) && /from '\.\/carrera-semana\.js'/.test(leer('web/src/logica/carrera-avisos.js')),
  'el asistente de plan ya no va en el arranque (los avisos usan carrera-semana.js)');

console.log('\nLa demo (como la 136)');
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const CE = await import('../web/src/datos/api-carrera-esencial.js');
const b = crearBackendMemoria({ semilla: () => semillaDemo(undefined, { esencial: true }), persistir: false });
const api = crearApi(b);
const hoyD = hoyISO(), lunesD = lunesDe(hoyD);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
await b.auth.entrar('carmen@fbe.demo', 'demo');
const tomas = await api.miAtleta();
check(await CE.con136(b) === true && tomas.modalidad === 'por_su_cuenta' && !tomas.carrera, 'Carmen (FBE Esencial, en su primera semana), sin carrera');
const pd = C.planEsencial({ km: 5, fecha: sumarDias(lunesD, 7 * 5 + 6), hoy: lunesD, nivel: 'intermedio', kmAhora: 12, largaAhora: 6 });
const rd = await CE.empezarPlan(b, C.paraGuardar(pd));
const t2 = await api.miAtleta();
const cd = await api.carrera(tomas.id);
check(rd.semanas === 6 && t2.carrera === true && cd.semanas.length === 6 && cd.eventos.length === 1 && cd.eventos[0].prioridad === 'A' && cd.perfil?.plan_inicio === lunesD, 'empieza su plan: su carrera encendida, sus semanas, su carrera y su plan');
check(/2 salidas/.test((await falla(() => CE.empezarPlan(b, { ...C.paraGuardar(pd), semanas: C.paraGuardar(pd).semanas.map((s, i) => (i === 1 ? { ...s, sesiones: [...s.sesiones, { tipo: 'facil', titulo: 'Otro', dia: 4, km: 4 }] } : s)) })))?.message || ''), 'como mucho 2 salidas por semana');
const sal = C.salidasDeLaSemana(cd.semanas, hoyD);
const { hecho } = C.limpiarSalida({ minutos: '28', km: '4,5', dolor: '1' });
const sid = await CE.apuntarSalida(b, sal[0].i, hecho);
const cd2 = await api.carrera(tomas.id);
check(!!sid && cd2.hechas.some((x) => x.id === sid && x.cardio_hecho.km === 4.5 && x.completada) && C.salidaQueToca(cd2.semanas, cd2.hechas, hoyD)?.i !== sal[0].i, 'apunta una salida: cuenta en «Tu carrera» y ya no le sale como pendiente');
check(/ya está apuntada/.test((await falla(() => CE.apuntarSalida(b, sal[0].i, hecho)))?.message || ''), 'una vez por salida y semana');
check(/seguimiento/.test((await falla(() => CE.pedirPlan(b, pet)))?.message || ''), 'quien va por su cuenta no pide: se lo prepara');
await CE.dejarPlan(b);
check((await api.miAtleta()).carrera === false && (await api.carrera(tomas.id)).semanas.length === 0 && (await api.carrera(tomas.id)).hechas.some((x) => x.id === sid), 'lo deja: se apaga y se quitan sus semanas; lo corrido se queda');
await b.auth.salir();
await b.auth.entrar('ana@fbe.demo', 'demo');
const ana = await api.miAtleta();
if (ana.carrera) console.log('  (Ana ya tiene carrera en la demo: la petición se prueba con quien no la tenga)');
const quien = ana.carrera ? null : ana;
if (quien) {
  const pp = await CE.pedirPlan(b, pet);
  check(pp.estado === 'pendiente' && (await CE.misPeticiones(b, quien.id)).length === 1 && /pendiente/.test((await falla(() => CE.pedirPlan(b, pet)))?.message || ''), 'Ana pide un plan: pendiente, una como mucho');
  check(/Solo el coach/.test((await falla(() => CE.resolverPeticion(b, pp.id, 'aceptada')))?.message || '') && !!(await falla(() => b.insert('carrera_peticiones', [{ atleta_id: quien.id, distancia_km: 5 }]))),
    'ni se la acepta ella ni escribe en la tabla');
  await b.auth.salir();
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const pend = await CE.peticionesPendientes(b);
  check(pend.length === 1 && pend[0].nombre === quien.nombre, 'Pelayo la ve, con su nombre');
  await CE.resolverPeticion(b, pp.id, 'aceptada');
  check((await b.select('atletas', { eq: { id: quien.id } }))[0].carrera === true && (await CE.peticionesPendientes(b)).length === 0, 'la acepta: le enciende la carrera');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
