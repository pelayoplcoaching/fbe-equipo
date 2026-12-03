// (3/12/2026, capítulo de volumen, entrega 1) Cuánto entrenar: qué series cuentan, los rangos por músculo y nivel, los
// brazos con las directas aparte y los textos de la hoja de Progreso.
import { nivelVolumen, RANGOS_NIVEL, rangoNivel, rangoDe, rangoVolumenNivel, limpiarObjetivoNivel, SOLO_DIRECTAS, TOPE_ISQUIOS, TOPE_MUSCULO, topeDe, pasaTope,
  RPE_CUENTA, esGrande, cuentaSerie, volumenSemana, totales, volumenDePautas, pautadoPorGrupo, ejerciciosDelMusculo, estadoMusculo, valorDeRango,
  TEXTO_ESTADO, TEXTO_ESTADO_COACH, PIE_HOJA, tituloHoja, lineaContaron, lineaBrazos, lineaPautadasContaron } from '../web/src/logica/volumen.js';
import { GRUPOS, seriesPorGrupo, rangoVolumen } from '../web/src/logica/calculos.js';
import { ejerciciosDeGrupo } from '../web/src/logica/datos-vista.js';
import { compararVolumen } from '../web/src/logica/motor/volumen.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('El nivel');
check(nivelVolumen({ nivel: 'novato' }) === 'principiante' && nivelVolumen({ nivel: 'novato_intermedio' }) === 'entre' && nivelVolumen({ nivel: 'intermedio' }) === 'intermedio' && nivelVolumen({ nivel: 'avanzado' }) === 'avanzado',
  'FBE Equipo: el nivel que le ha puesto su coach (novato/intermedio queda entre los dos)');
check(nivelVolumen({ nivel: null, experiencia: 'menos_1' }) === 'intermedio' && nivelVolumen({}) === 'intermedio' && nivelVolumen({ nivel: 'avanzado', experiencia: 'ninguna' }) === 'avanzado',
  'sin nivel puesto, intermedio (en FBE Equipo no se mira el cuestionario: manda su coach)');
check(nivelVolumen({ porSuCuenta: true, experiencia: 'ninguna' }) === 'principiante' && nivelVolumen({ porSuCuenta: true, experiencia: '1_3' }) === 'intermedio' && nivelVolumen({ porSuCuenta: true, experiencia: '3_5' }) === 'avanzado'
  && nivelVolumen({ porSuCuenta: true, nivel: 'avanzado', experiencia: 'menos_1' }) === 'principiante' && nivelVolumen({ porSuCuenta: true }) === 'principiante',
  'FBE Esencial: por su cuestionario (sin contestar, principiante)');

console.log('\nLos rangos por músculo y nivel');
{
  const t = (g, a, b, c) => igual(rangoNivel(g, 'principiante'), a) && igual(rangoNivel(g, 'intermedio'), b) && igual(rangoNivel(g, 'avanzado'), c);
  check(t('espalda', [8, 12], [10, 20], [10, 30]) && t('gluteo', [8, 12], [10, 20], [10, 30]) && t('deltoides', [8, 12], [10, 20], [10, 25]) && t('cuadriceps', [8, 10], [10, 15], [10, 20])
    && t('pectoral', [8, 10], [8, 15], [10, 20]) && t('isquiotibiales', [6, 10], [8, 12], [8, 15]), 'los grandes, como en la tabla aprobada');
  check(t('biceps', [3, 6], [6, 10], [8, 20]) && t('triceps', [3, 6], [6, 10], [8, 20]) && t('abdominales', [3, 10], [6, 10], [6, 15]) && t('gemelo', [3, 10], [6, 10], [6, 15]) && t('antebrazo', [0, 6], [3, 8], [3, 10]),
    'los pequeños, también');
  check(igual(rangoNivel('aductores', 'avanzado'), [0, 20]) && igual(rangoNivel('lumbares', 'principiante'), [0, 20]), 'aductores y lumbares, sin mínimo, como siempre');
  check(igual(rangoNivel('pectoral', 'entre'), [8, 15]) && igual(rangoNivel('biceps', 'entre'), [3, 10]) && igual(rangoNivel('espalda', 'entre'), [8, 20]), 'novato/intermedio: del mínimo del principiante al máximo del intermedio');
  check(igual(rangoNivel('pectoral', null), [8, 15]) && igual(rangoNivel('pectoral', 'otro'), [8, 15]), 'sin nivel conocido, el del intermedio');
  check(GRUPOS.every(([g]) => { const r = ['principiante', 'entre', 'intermedio', 'avanzado'].map((n) => rangoNivel(g, n)); return r.every(([a, b]) => a >= 0 && b > a && b <= TOPE_MUSCULO) && r[0][1] <= r[2][1] && r[3][1] >= r[2][1]; }),
    'todos los músculos de la app tienen rango en los cuatro niveles, el máximo crece con el nivel y ninguno pasa de 30');
  check(Object.values(RANGOS_NIVEL.isquiotibiales).every(([, b]) => b <= TOPE_ISQUIOS) && topeDe('isquiotibiales') === 15 && topeDe('espalda') === 30 && pasaTope('isquiotibiales', 16) && !pasaTope('isquiotibiales', 15) && pasaTope('gluteo', 30.5) && !pasaTope('gluteo', 30),
    'dos límites fijos: isquiotibiales, 15; cualquier músculo, 30');
  const o = { pectoral: [12, 18], biceps: ['x', 2] };
  check(igual(rangoDe(o, 'pectoral', 'principiante'), { rango: [12, 18], propio: true }) && igual(rangoDe(o, 'biceps', 'principiante'), { rango: [3, 6], propio: false }) && igual(rangoVolumenNivel(null, 'gemelo', 'avanzado'), [6, 15]),
    'lo que ponga el coach a un atleta manda; lo demás, por su nivel');
  check(igual(limpiarObjetivoNivel({ pectoral: [8, 15], espalda: [12, 22], gemelo: [10, 20], biceps: [5, 3], tibial: [1, 2] }, 'intermedio'), { espalda: [12, 22], gemelo: [10, 20] }) && limpiarObjetivoNivel({ pectoral: [8, 15] }, 'intermedio') === null
    && igual(limpiarObjetivoNivel({ pectoral: [8, 15] }, 'avanzado'), { pectoral: [8, 15] }),
    'se guarda solo lo que es distinto del rango de su nivel (un 10 a 20 puesto a mano ya se guarda)');
}

console.log('\nQué series cuentan');
const SENTADILLA = { id: 'sen', nombre: 'Sentadilla', tipo: ['basico'], grupos_musculares: ['cuadriceps', 'gluteo'] };
const PRESS = { id: 'pre', nombre: 'Press de banca', tipo: ['basico'], grupos_musculares: ['pectoral', 'triceps', 'deltoides'] };
const REMO = { id: 'rem', nombre: 'Remo en máquina', tipo: ['multiarticular'], grupos_musculares: ['espalda', 'biceps'] };
const CURL = { id: 'cur', nombre: 'Curl de bíceps', tipo: ['aislamiento'], grupos_musculares: ['biceps'] };
const PLANCHA = { id: 'pla', nombre: 'Plancha', tipo: ['aislamiento'], grupos_musculares: ['abdominales'], por_tiempo: true };
const EJ = { sen: SENTADILLA, pre: PRESS, rem: REMO, cur: CURL, pla: PLANCHA };
{
  check(RPE_CUENTA.grande === 6 && RPE_CUENTA.resto === 7 && esGrande(SENTADILLA) && esGrande(PRESS) && !esGrande(REMO) && !esGrande(CURL) && !esGrande(null), 'los grandes son los básicos');
  check(cuentaSerie({ rpe: 6 }, { grande: true }) && !cuentaSerie({ rpe: 5.5 }, { grande: true }) && cuentaSerie({ rpe: 7 }) && !cuentaSerie({ rpe: 6.5 }) && !cuentaSerie({ rpe: 6 }),
    'cuenta con cuatro o menos de margen en los grandes y con tres o menos en el resto');
  check(cuentaSerie({ rpe: null }) && cuentaSerie({}) && cuentaSerie({ rpe: '' }, { grande: true }) && cuentaSerie({ rpe: 3 }, { porTiempo: true }), 'sin esfuerzo apuntado cuenta, y las que van por tiempo también');
  const corto2 = { puntos: 2 }, bien = { puntos: 0 };
  check(!cuentaSerie({ rpe: 8 }, { calibracion: corto2 }) && cuentaSerie({ rpe: 8 }, { grande: true, calibracion: corto2 }) && cuentaSerie({ rpe: 9 }, { calibracion: corto2 }) && cuentaSerie({ rpe: 10 }, { calibracion: corto2 }) && cuentaSerie({ rpe: 8 }, { calibracion: bien }),
    'con su calibración: si se queda corto dos, su «me sobran 2» cuenta como «me sobran 4» (y el límite sigue siendo el límite)');
}

console.log('\nLas series de la semana, músculo a músculo');
const LUN = '2026-11-30';
const s = (e, fecha, rpe, reps = 8) => ({ fecha, reps, rpe, ejercicio_id: e.id, ejercicio: e.nombre, grupos: e.grupos_musculares });
const SEMANA = [
  ...[8, 8, 5].map((r) => s(PRESS, '2026-11-30', r)),            // dos cuentan, una se queda lejos
  ...[7, 8, 6].map((r) => s(REMO, '2026-12-01', r)),             // dos cuentan (el resto pide 7)
  ...[9, null].map((r) => s(CURL, '2026-12-01', r)),             // las dos (sin apuntar, cuenta)
  s(PLANCHA, '2026-12-02', 4, 40),                                // por tiempo, cuenta
  s(SENTADILLA, '2026-11-29', 9), s(SENTADILLA, '2026-12-07', 9), // de otras semanas
  { ...s(CURL, '2026-12-02', 9), reps: 0 },                       // sin repeticiones
];
{
  const v = volumenSemana(SEMANA, LUN, { ejercicios: EJ });
  check(igual(v.pectoral, { total: 2, directas: 2, indirectas: 0, lejos: 1, hechas: 3 }) && igual(v.triceps, { total: 1, directas: 0, indirectas: 1, lejos: 0.5, hechas: 1.5 }),
    'el principal cuenta una y los secundarios, media; las que se quedan lejos van aparte');
  check(igual(v.biceps, { total: 3, directas: 2, indirectas: 1, lejos: 0.5, hechas: 3.5 }) && igual(v.espalda, { total: 2, directas: 2, indirectas: 0, lejos: 1, hechas: 3 }) && v.abdominales.total === 1 && !v.cuadriceps,
    'bíceps: dos directas del curl y una que le llega del remo; lo de otras semanas y lo que no tiene repeticiones, fuera');
  check(igual(totales(v), { pectoral: 2, triceps: 1, deltoides: 1, espalda: 2, biceps: 3, abdominales: 1 }), 'los totales, para las barras y el mapa');
  const todas = seriesPorGrupo(SEMANA, LUN);
  check(Object.keys(todas).every((g) => todas[g] === v[g].hechas) && Object.keys(v).every((g) => v[g].total + v[g].lejos === v[g].hechas && v[g].directas + v[g].indirectas === v[g].total),
    'lo hecho es lo de siempre: las que cuentan y las que no suman lo que la app contaba antes');
  const c = volumenSemana(SEMANA, LUN, { ejercicios: EJ, calibracion: { puntos: 2 } });
  check(c.pectoral.total === 2 && c.espalda.total === 0 && c.espalda.lejos === 3 && c.biceps.total === 2 && c.biceps.directas === 2, 'con calibración (se queda corto dos): el remo a 7 y 8 ya no cuenta; el press a 8, sí (es de los grandes)');
  const sinEj = volumenSemana([s(PRESS, LUN, 6), { ...s(PRESS, LUN, 6), ejercicio_id: null }], LUN);
  check(sinEj.pectoral.total === 0 && sinEj.pectoral.lejos === 2 && igual(volumenSemana(SEMANA, null), {}) && igual(volumenSemana(null, LUN), {}), 'sin la ficha del ejercicio no se le trata como grande (pide 7); sin semana o sin series, nada');
}

console.log('\nCon qué ejercicios sumó');
{
  const l = ejerciciosDelMusculo(SEMANA, LUN, 'biceps', { ejercicios: EJ });
  check(l.length === 2 && igual(l[0], { id: 'cur', nombre: 'Curl de bíceps', series: 2, cuentan: 2, lejos: 0, cuenta: 2, principal: true }) && igual(l[1], { id: 'rem', nombre: 'Remo en máquina', series: 3, cuentan: 2, lejos: 1, cuenta: 1, principal: false }),
    'cada ejercicio, con las que hizo, las que contaron y las que se quedaron lejos');
  const antes = ejerciciosDeGrupo(SEMANA, LUN, 'biceps');
  check(l.every((x) => antes.find((y) => y.id === x.id)?.series === x.series) && ejerciciosDelMusculo(SEMANA, LUN, 'gemelo', { ejercicios: EJ }).length === 0 && ejerciciosDelMusculo(SEMANA, LUN, null).length === 0, 'los mismos ejercicios y series que el desglose de siempre');
}

console.log('\nLo pautado y lo que contó (FBE Equipo)');
{
  const pautas = [{ id: 'p1', ejercicio_id: 'pre', series: 4 }, { id: 'p2', ejercicio_id: 'cur', series: 3 }, { id: 'p3', ejercicio_id: 'rem', series: 0 }, { id: 'p4', ejercicio_id: 'no', series: 3 }];
  const pg = pautadoPorGrupo(pautas, EJ);
  check(igual(pg.pectoral, { total: 4, directas: 4, indirectas: 0 }) && igual(pg.triceps, { total: 2, directas: 0, indirectas: 2 }) && igual(pg.biceps, { total: 3, directas: 3, indirectas: 0 }) && !pg.espalda, 'lo pautado, con las directas aparte');
  const hecho = volumenDePautas(pautas, { p1: [{ reps: 8, rpe: 8 }, { reps: 8, rpe: 5 }, { reps: 0, rpe: 9 }], p2: [{ reps: 12, rpe: 6 }, { reps: 12, rpe: null }] }, { ejercicios: EJ });
  check(igual(hecho.pectoral, { total: 1, directas: 1, indirectas: 0, lejos: 1, hechas: 2 }) && igual(hecho.biceps, { total: 1, directas: 1, indirectas: 0, lejos: 1, hechas: 2 }) && hecho.triceps.total === 0.5,
    'lo hecho en la semana del programa: las que contaron y las que no');
  check(lineaPautadasContaron('pectoral', 12, 9) === 'Pectoral: 12 series pautadas; la semana pasada contaron 9.' && lineaPautadasContaron('gemelo', 1, 1) === 'Gemelo: 1 serie pautada; la semana pasada contó 1.'
    && lineaPautadasContaron('triceps', 6.5, 4.5) === 'Tríceps: 6,5 series pautadas; la semana pasada contaron 4,5.', 'la frase del coach, con su singular y sus medias');
}

console.log('\nDónde cae');
{
  check(estadoMusculo('pectoral', { total: 7 }, [8, 15]) === 'bajo' && estadoMusculo('pectoral', { total: 8 }, [8, 15]) === 'dentro' && estadoMusculo('pectoral', { total: 15 }, [8, 15]) === 'dentro' && estadoMusculo('pectoral', { total: 15.5 }, [8, 15]) === 'alto',
    'por debajo, dentro y por encima de su rango');
  check(estadoMusculo('biceps', { total: 9, directas: 4, indirectas: 5 }, [6, 10], 'intermedio') === 'bajo' && estadoMusculo('biceps', { total: 11, directas: 6, indirectas: 5 }, [6, 10], 'intermedio') === 'dentro'
    && estadoMusculo('triceps', { total: 14, directas: 11, indirectas: 3 }, [6, 10], 'intermedio') === 'alto' && estadoMusculo('triceps', { total: 14, directas: 4, indirectas: 10 }, [6, 10], 'avanzado') === 'bajo',
    'en los brazos manda lo directo: lo que llega de press y remos no llena el rango');
  check(estadoMusculo('biceps', { total: 4, directas: 0, indirectas: 4 }, [3, 6], 'principiante') === 'dentro' && estadoMusculo('biceps', { total: 2, directas: 0, indirectas: 2 }, [3, 6], 'principiante') === 'bajo'
    && estadoMusculo('triceps', { total: 9, directas: 0, indirectas: 9 }, [3, 10], 'entre') === 'dentro' && estadoMusculo('biceps', { total: 9, directas: 7, indirectas: 2 }, [3, 6], 'principiante') === 'alto',
    'a quien empieza, lo que le llega de press y remos le vale para el mínimo (nunca para pasarse)');
  check(valorDeRango('biceps', { total: 9, directas: 4 }) === 4 && valorDeRango('espalda', { total: 9, directas: 4 }) === 9 && igual(SOLO_DIRECTAS, ['biceps', 'triceps']), 'lo que se compara con el rango: en los brazos, las directas');
}

console.log('\nLos textos de la hoja');
{
  check(TEXTO_ESTADO.bajo === 'Poco para tu nivel' && TEXTO_ESTADO.dentro === 'En tu rango' && TEXTO_ESTADO.alto === 'De sobra' && TEXTO_ESTADO_COACH.bajo === 'Poco para su nivel', 'dónde cae, como se aprobó');
  check(tituloHoja('pectoral') === 'Tus series de pectoral esta semana' && tituloHoja('cuadriceps', 'la semana pasada') === 'Tus series de cuádriceps la semana pasada' && tituloHoja('biceps', 'esta semana', { coach: true }) === 'Sus series de bíceps esta semana', 'el título');
  check(lineaContaron({ total: 9, lejos: 2 }) === '9 series contaron. 2 se quedaron lejos: acabaste con más margen del que tocaba.' && lineaContaron({ total: 1, lejos: 1 }) === '1 serie contó. 1 se quedó lejos: acabaste con más margen del que tocaba.'
    && lineaContaron({ total: 9.5, lejos: 0.5 }) === '9,5 series contaron. 0,5 se quedaron lejos: acabaste con más margen del que tocaba.' && lineaContaron({ total: 9, lejos: 0 }) === null && lineaContaron({ total: 3, lejos: 2 }, { coach: true }).endsWith('acabó con más margen del que tocaba.'),
    'las que contaron y las que se quedaron lejos (si ninguna se quedó lejos, no se dice nada)');
  check(lineaBrazos('biceps', { directas: 6, indirectas: 5 }) === '6 directas y 5 que te llegan de press y remos.' && lineaBrazos('triceps', { directas: 1, indirectas: 2.5 }) === '1 directa y 2,5 que te llegan de press y remos.'
    && lineaBrazos('biceps', { directas: 0, indirectas: 4 }) === 'Ninguna directa y 4 que te llegan de press y remos.' && lineaBrazos('biceps', { directas: 6, indirectas: 0 }) === '6 directas.' && lineaBrazos('pectoral', { directas: 6, indirectas: 5 }) === null && lineaBrazos('biceps', {}) === null
    && lineaBrazos('biceps', { directas: 2, indirectas: 1 }, { coach: true }) === '2 directas y 1 que le llegan de press y remos.', 'brazos: directas e indirectas, por separado');
  check(PIE_HOJA === 'Cuentan las series que acaban cerca de tu límite. El rango es orientativo: si avanzas, vas bien.', 'el pie');
  const todo = [...Object.values(TEXTO_ESTADO), PIE_HOJA, tituloHoja('gluteo'), lineaContaron({ total: 2, lejos: 1 }), lineaBrazos('biceps', { directas: 1, indirectas: 1 })].join(' ');
  check(!/\b(RPE|RIR|volumen|hipertrofia|est[ií]mulo)\b/i.test(todo), 'sin siglas ni palabras de entrenador');
}

console.log('\n«Programar según FBE»: el rango de su nivel');
{
  const ejercicios = EJ;
  const antes = [{ ejercicio_id: 'pre', series: 12 }, { ejercicio_id: 'cur', series: 4 }, { ejercicio_id: 'rem', series: 12 }];
  const sin = compararVolumen({ antes, despues: antes, ejercicios });
  check(igual(sin.grupos.find((x) => x.grupo === 'pectoral').rango, rangoVolumen(null, 'pectoral')) && sin.grupos.find((x) => x.grupo === 'biceps').estado === 'dentro', 'sin nivel, como hasta ahora: el rango general y el recuento de siempre');
  const con = compararVolumen({ antes, despues: antes, ejercicios, nivel: 'principiante' });
  const g = (k) => con.grupos.find((x) => x.grupo === k);
  check(igual(g('pectoral').rango, [8, 10]) && g('pectoral').estado === 'alto' && con.avisos.some((a) => a.grupo === 'pectoral' && /por encima de su máximo \(10\)/.test(a.texto)), 'con nivel: el rango de su nivel, y avisa de pasarse de ese máximo');
  check(igual(g('biceps').rango, [3, 6]) && g('biceps').despues === 10 && g('biceps').directas === 4 && g('biceps').estado === 'dentro' && !con.avisos.some((a) => a.grupo === 'biceps'), 'bíceps: 4 directas y 6 que le llegan de los remos no es pasarse (cuentan las directas)');
  const suyo = compararVolumen({ antes, despues: antes, ejercicios, nivel: 'principiante', objetivo: { pectoral: [10, 14] } });
  check(igual(suyo.grupos.find((x) => x.grupo === 'pectoral').rango, [10, 14]) && suyo.grupos.find((x) => x.grupo === 'pectoral').estado === 'dentro', 'el ajuste del coach para ese atleta sigue mandando');
}

console.log(`\n${ok} bien${fallos ? `, ${fallos} MAL` : ''}`);
process.exit(fallos ? 1 : 0);
