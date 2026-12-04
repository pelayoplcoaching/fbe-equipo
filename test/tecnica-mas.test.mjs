// (4/12/2026) Capítulo de técnicas avanzadas, entrega 2: lo que se hace de más con una técnica (punto 7), que el motor lea
// esa serie como una serie al límite a propósito (9 y 10) y lo que ve el coach en Revisar (15). Y, del capítulo de
// distribución y frecuencia, el arranque suave (punto 9).
const T = await import('../web/src/logica/tecnicas.js');
const { entradaDesdeBloque } = await import('../web/src/logica/motor/adaptador.js');
const { frenoLimite } = await import('../web/src/logica/esencial-motor.js');
const { eligeReferencia } = await import('../web/src/logica/calibracion.js');
const { repartoEsfuerzo } = await import('../web/src/logica/esfuerzo-revision.js');
const C = await import('../web/src/logica/tecnica-coach.js');
const A = await import('../web/src/logica/arranque-suave.js');
const { RUTINAS, esCuerpoEnteroLargo } = await import('../web/src/logica/esencial-catalogo.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Lo que se hace de más (punto 7)');
check(T.masDe({ tecnica: 'parciales', reps_extra: 5 }) === '+5 parciales' && T.masDe({ tecnica: 'serie-descendente', reps_extra: 4 }) === '+4 en la descendente'
  && T.masDe({ tecnica: 'myo-reps', reps_extra: 9 }) === '+9 en myo-reps', 'con cuántas de más: «+5 parciales», «+4 en la descendente», «+9 en myo-reps»');
check(T.masDe({ tecnica: 'estiramiento-carga' }) === 'estiramiento con carga' && T.masDe({ tecnica: 'parciales', reps_extra: 0 }) === 'parciales en estiramiento' && T.masDe({}) === '' && T.masDe(null) === '' && T.masDe({ tecnica: 'impulso', reps_extra: 3 }) === '',
  'sin cuántas, el nombre; sin técnica (o una que va dentro de la serie, como el impulso), nada');
check(JSON.stringify(T.SE_APUNTA) === JSON.stringify(['parciales', 'serie-descendente', 'myo-reps', 'estiramiento-carga']), 'se apuntan las cuatro que tienen un después (las mismas que admite la 125)');
const sql = (await import('node:fs')).readFileSync(new URL('../supabase/migraciones/125_tecnica_series.sql', import.meta.url), 'utf8');
check(T.SE_APUNTA.every((t) => sql.includes(`'${t}'`)), 'la 125 admite justo esas');
check(T.RELOJ_TECNICA['myo-reps'].seg >= 15 && T.RELOJ_TECNICA['myo-reps'].seg <= 20 && T.RELOJ_TECNICA['myo-reps'].veces === 3 && T.RELOJ_TECNICA['estiramiento-carga'].seg === 15,
  'el reloj: 15-20 segundos en las myo-reps, hasta tres veces; 15 segundos en el estiramiento con carga');

console.log('\nEl motor (puntos 9 y 10)');
const d = {
  semanas: [{ id: 'w1', numero: 1, fecha_inicio: '2026-11-30' }],
  sesiones: { w1: [{ id: 's1', semana_id: 'w1', orden: 1, tipo: 'fuerza', completada: true }] },
  pautas: { s1: [{ id: 'p1', sesion_id: 's1', ejercicio_id: 'e1', orden: 1, series: 3, reps_min: 10, reps_max: 12, rir_objetivo: 2, notas_coach: 'Técnica (última serie): parciales en estiramiento.' }] },
  series: { p1: [{ numero: 1, kg: 40, reps: 12, rpe: 8 }, { numero: 2, kg: 40, reps: 11, rpe: 9 }, { numero: 3, kg: 40, reps: 10, rpe: 10, tecnica: 'parciales', reps_extra: 5 }] },
};
const ent = entradaDesdeBloque({ d, base: d.semanas[0], ejercicios: { e1: { id: 'e1', nombre: 'Curl femoral', tipo: ['aislamiento'] } }, hoy: '2026-12-04' });
const ss = ent.series.p1;
check(ss[2].reps === 10 && ss[2].kg === 40, 'la serie con técnica cuenta con su peso y sus repeticiones (las de más no se suman)');
check(ss[2].rpe === null && ss[2].rir === null && ss[0].rpe === 8 && ss[1].rpe === 9, 'su esfuerzo no cuenta para calcular (se lee como el pautado): ni «se queda corto» ni «se pasa»; las demás, como siempre');
check(ss.length === 3, 'y vale por una serie, no por dos');
const fl = frenoLimite({ pautas: [{ id: 'p1', ejercicio_id: 'e1' }, { id: 'p2', ejercicio_id: 'e2' }], ejercicios: { e1: { tipo: ['aislamiento'] }, e2: { tipo: ['aislamiento'] } },
  hechas: { p1: [{ reps: 10, rpe: 10, tecnica: 'parciales' }, { reps: 10, rpe: 9 }], p2: [{ reps: 8, rpe: 8 }] } });
check(fl.limite === 0 && fl.total === 3 && fl.frena.size === 0, 'no entra en «Demasiadas series al límite»');
const fl2 = frenoLimite({ pautas: [{ id: 'p1', ejercicio_id: 'e1' }], ejercicios: { e1: { tipo: ['aislamiento'] } }, hechas: { p1: [{ reps: 10, rpe: 10 }, { reps: 10, rpe: 10 }] } });
check(fl2.limite === 2 && fl2.frena.has('p1'), '(sin técnica, las de 10 sí cuentan, como siempre)');
const maquina = { id: 'e1', nombre: 'Curl femoral en máquina', tipo: ['aislamiento'] };
const cand = (nota) => ({ id: 'p1', ejercicio: maquina, pauta: { notas_coach: nota, reps_max: 12 }, semanasHaciendolo: 6 });
check(eligeReferencia([cand('Técnica (última serie): myo-reps.')]) === null && eligeReferencia([cand('Controla la bajada.')])?.id === 'p1', 'un ejercicio con técnica en la última serie no se elige para la serie de referencia');
const rep = repartoEsfuerzo([{ fecha: '2026-11-30', reps: 10, rpe: 8, tecnica: 'myo-reps' }, { fecha: '2026-11-30', reps: 10, rpe: 6 }], '2026-11-30');
check(rep.limite === 1 && rep.lejos === 1, 'en «Esfuerzo de la semana», la serie con técnica va al límite (a propósito)');

console.log('\nLo que ve el coach (punto 15)');
const pautas = { a: { id: 'a', sesion_id: 'S1', ejercicio_id: 'curl' }, b: { id: 'b', sesion_id: 'S2', ejercicio_id: 'curl' }, c: { id: 'c', sesion_id: 'S0', ejercicio_id: 'curl' }, j: { id: 'j', sesion_id: 'S1', ejercicio_id: 'jalon' } };
const ejercicios = { curl: { id: 'curl', nombre: 'Curl femoral', grupos_musculares: ['isquiotibiales'] }, jalon: { id: 'jalon', nombre: 'Jalón al pecho', grupos_musculares: ['espalda'] } };
const se = (pid, fecha, kg, reps, extra = {}) => ({ sesion_ejercicio_id: pid, registrada_en: `${fecha}T18:00:00Z`, kg, reps, numero: 1, ...extra });
const series = [
  se('c', '2026-11-27', 40, 12), { ...se('c', '2026-11-27', 40, 11), numero: 2 },
  se('a', '2026-11-30', 40, 12), { ...se('a', '2026-11-30', 40, 10), numero: 2, tecnica: 'parciales', reps_extra: 5 },
  se('j', '2026-11-30', 50, 10, { tecnica: 'myo-reps', reps_extra: 9 }),
  se('b', '2026-12-03', 40, 10), { ...se('b', '2026-12-03', 40, 9), numero: 2 },
];
const lineas = C.deMasDeLaSemana({ series, pautas, ejercicios, lunes: '2026-11-30' });
check(lineas.length === 2 && lineas.includes('Curl femoral: +5 parciales.') && lineas.includes('Jalón al pecho: +9 en myo-reps.'), `lo que hizo de más, por ejercicio (${lineas.join(' / ')})`);
check(C.deMasDeLaSemana({ series, pautas, ejercicios, lunes: '2026-12-07' }).length === 0, 'solo lo de esa semana');
const caidas = C.caidaTrasTecnica({ series, pautas, ejercicios, lunes: '2026-11-30' });
check(caidas.length === 1 && caidas[0].grupo === 'isquiotibiales', 'la sesión siguiente de isquiotibiales, con el mismo peso, hace menos repeticiones (19 frente a 22): señal');
check(C.textoCaida('Lucas', caidas[0]) === 'Lucas usa técnicas en isquiotibiales y en la sesión siguiente hace menos repeticiones: puede ser demasiado.', 'con la frase aprobada');
const bien = series.map((s) => (s.sesion_ejercicio_id === 'b' ? { ...s, reps: 12 } : s));
check(C.caidaTrasTecnica({ series: bien, pautas, ejercicios, lunes: '2026-11-30' }).length === 0, 'si la siguiente sale igual o mejor, nada');
const sinTec = series.map((s) => ({ ...s, tecnica: null, reps_extra: null }));
check(C.caidaTrasTecnica({ series: sinTec, pautas, ejercicios, lunes: '2026-11-30' }).length === 0 && C.deMasDeLaSemana({ series: sinTec, pautas, ejercicios, lunes: '2026-11-30' }).length === 0, 'sin técnicas, nada');
const masPeso = series.map((s) => (s.sesion_ejercicio_id === 'b' ? { ...s, kg: 45 } : s));
check(C.caidaTrasTecnica({ series: masPeso, pautas, ejercicios, lunes: '2026-11-30' }).length === 0, 'con más peso, menos repeticiones no es caer');

console.log('\nEl arranque suave (capítulo de distribución y frecuencia, punto 9)');
const largas = RUTINAS.filter(esCuerpoEnteroLargo).map((r) => r.nombre);
check(largas.length > 0 && RUTINAS.every((r) => A.esCuerpoEnteroLargoNombre(r.nombre) === esCuerpoEnteroLargo(r)), `las mismas rutinas que el recomendador llama «cuerpo entero de muchos días» (${largas.length})`);
const bl = { nombre: largas[0], fecha_inicio: '2026-11-30', es_plantilla: false };
check(A.enArranqueSuave({ bloque: bl, lunes: '2026-11-30' }) && A.enArranqueSuave({ bloque: bl, lunes: '2026-12-07' }) && !A.enArranqueSuave({ bloque: bl, lunes: '2026-12-14' }), 'sus dos primeras semanas; la tercera, lo normal');
check(!A.enArranqueSuave({ bloque: { ...bl, nombre: '4 días · Torso y pierna · A' }, lunes: '2026-11-30' }) && !A.enArranqueSuave({ bloque: { ...bl, es_plantilla: true }, lunes: '2026-11-30' }) && !A.enArranqueSuave({ bloque: null, lunes: '2026-11-30' }) && !A.enArranqueSuave({ bloque: bl, lunes: '2026-11-23' }),
  'ni en otras rutinas, ni en la plantilla, ni sin bloque, ni antes de empezar');
const ps = [{ id: 1, rir_objetivo: 2, ejercicio: {} }, { id: 2, rir_objetivo: 4, ejercicio: {} }, { id: 3, rpe_objetivo: 9, ejercicio: {} }, { id: 4, ejercicio: {} }, { id: 5, rir_objetivo: 1, ejercicio: { por_tiempo: true } },
  { id: 6, rir_objetivo: 2, series_detalle: [{ reps: 8, rpe: 9 }, { reps: 8, rpe: 6 }], ejercicio: {} }];
const sv = A.conArranqueSuave(ps, true);
check(sv[0].rir_objetivo === 3 && sv[1].rir_objetivo === 4 && sv[2].rpe_objetivo === 7 && sv[3].rir_objetivo === 3 && sv[4].rir_objetivo === 1, '«te sobran 3 o más» (RPE 7 como mucho); lo que ya tenía más margen y lo que va por tiempo, igual');
check(sv[5].series_detalle[0].rpe === 7 && sv[5].series_detalle[1].rpe === 6, 'también serie a serie');
check(A.conArranqueSuave(ps, false) === ps && ps[0].rir_objetivo === 2, 'sin arranque, tal cual (y la pauta no se toca)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
