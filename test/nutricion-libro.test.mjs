// (4/12/2026) Capítulo de nutrición, cardio y suplementos (el último del libro): las fichas 24 y 25 (puntos 1 y 2), «Tu
// cardio, en una línea» (6), el margen a la vista (4), el aviso de cardio (7), los días de más (5) y las cifras de las decisiones D y E. Los
// suplementos por niveles (3), en test/suplementos.test.mjs.
import { readFileSync } from 'node:fs';
const C = await import('../web/src/logica/conceptos.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('(1) Ficha 24, «Comer para entrenar»');
const a = C.conceptoDe('comer');
check(a?.numero === 24 && a.titulo === 'Comer para entrenar' && a.idea === 'No hace falta comer perfecto: hace falta acertar en dos o tres cosas y repetirlas.' && a.pasos.length === 4,
  'su número, su título, su idea y sus cuatro pasos');
check(/^Manda la energía\./.test(a.pasos[0].texto) && /^Después, la proteína\./.test(a.pasos[1].texto) && /^La báscula baila\./.test(a.pasos[2].texto) && /Quedarte a 100 kcal de tu objetivo es clavarlo\./.test(a.pasos[3].texto)
  && /deciden casi todo/.test(a.porque.texto) && a.pregunta.p === '¿Tengo que comer justo después de entrenar?' && /vas servido\.$/.test(a.pregunta.r), 'los textos aprobados');
check(a.fuentes.join() === 'morton2018,aragon2013,naharudin2020' && C.FUENTES.aragon2013[1] === '23360586' && C.FUENTES.naharudin2020[1] === '32174286', 'sus fuentes, con su PMID');

console.log('\n(2) Ficha 25, «Cardio y suplementos, en su sitio»');
const b = C.conceptoDe('cardio');
check(b?.numero === 25 && b.titulo === 'Cardio y suplementos, en su sitio' && b.pasos.length === 4 && /^El cardio es salud, y no te quita músculo\./.test(b.pasos[0].texto)
  && /^Cuánto y cuándo\./.test(b.pasos[1].texto) && /creatina \(de 3 a 5 g al día, sin cargas ni descansos\)/.test(b.pasos[2].texto) && /^Un seguro, no un atajo\./.test(b.pasos[3].texto), 'su número, su título y sus cuatro pasos, los aprobados');
check(/gestos explosivos/.test(b.porque.texto) && b.pregunta.p === '¿Y por qué no está el que yo tomo?' && /dormir, comer y entrenar\.$/.test(b.pregunta.r) && b.fuentes.join() === 'schumann2022' && C.FUENTES.schumann2022[1] === '34757594',
  'su porqué, su pregunta y su fuente');
check(C.SEMANAS_EQUIPO[12].join() === 'comer,cardio' && C.ORDEN.slice(-2).join() === 'comer,cardio', 'las dos últimas: en FBE Equipo, la semana 13; en FBE Esencial, al final');
const imgs = [a, b].flatMap((c) => [c.imagen, ...c.pasos.map((p) => p.imagen), c.porque.imagen, c.pregunta.imagen]);
const lista = JSON.parse(lee('web/src/datos/imagenes-conceptos.json'));
check(imgs.length === 14 && new Set(imgs).size === 14 && imgs.every((id) => lista[id]?.proporcion.join(':') === '16:9'), 'sus catorce imágenes, apaisadas');

console.log('\n(6) Tu cardio, en una línea');
check(C.lineaCardio({ trabajo: 'sentado', pasos: 4000 }) === 'Con un trabajo sentado y los pasos que das, el cardio te conviene: empieza por dos ratos de media hora a la semana.'
  && C.lineaCardio({ trabajo: 'fisico', pasos: 12000 }) === 'Con un trabajo físico como el tuyo, el cardio extra es opcional.', 'las dos frases aprobadas');
check(C.lineaCardio({ trabajo: 'sentado', pasos: 10000 }) === null && C.lineaCardio({ trabajo: 'de_pie', pasos: 3000 }) === null && C.lineaCardio({}) === null, 'sentado con 10.000 pasos o más, de pie o sin contestar: nada');
const ui = lee('web/src/ui/Conceptos.jsx');
check(/c\.id === 'cardio' && <TuCardio \/>/.test(ui) && /m\.perfil\(backend, atleta\.id\)/.test(ui), 'sale al final de la ficha 25, con su cuestionario de nutrición');
check(/\['comer', 13\], \['cardio', 13\]/.test(ui) && /Veintiséis fichas/.test(ui) && /const TOTAL_CONCEPTOS = 26;/.test(lee('web/src/ui/coach/CuestionarioCoach.jsx')), 'con su aviso «Nuevo en Aprende» y el total de fichas al día');

console.log('\n(4) El margen, a la vista');
const M = await import('../web/src/logica/margen.js');
check(M.TEXTO_MARGEN === 'A menos de 100 kcal y de 15 g de proteína de tu objetivo: clavado.', 'la frase del margen, la aprobada');
{
  const planes = [{ desde: '2027-01-01', modo: 'kcal_proteina', kcal: 2100, kcal_descanso: 1900, proteina_g: 150 }];
  const registros = [{ fecha: '2027-03-08', kcal: 2000 }, { fecha: '2027-03-09', kcal: 2300 }, { fecha: '2027-03-10', kcal: null, cumplido: 1 }, { fecha: '2027-03-07', kcal: 3000 }];
  const m = M.mediaSemana({ registros, planes, entrenos: new Set(['2027-03-08', '2027-03-09']), dia: '2027-03-10' });
  check(m?.dias === 2 && m.comido === 2150 && m.objetivo === 2100 && /^Lo que cuenta es la media de la semana: llevas 2\.?150 de 2\.?100\.$/.test(M.textoMedia(m)), 'la media de la semana, de lunes a ese día (lo del domingo anterior no entra)');
  const m2 = M.mediaSemana({ registros, planes, entrenos: new Set(['2027-03-08']), dia: '2027-03-10' });
  check(m2.objetivo === 2000 && M.mediaSemana({ registros: [], planes, dia: '2027-03-10' }) === null && M.textoMedia(null) === null, 'con los días de descanso a su objetivo; sin nada apuntado, nada');
}
check(/data-margen=""/.test(lee('web/src/ui/atleta/NutricionHojas.jsx')) && /lineaMedia && <span data-margen-media/.test(lee('web/src/ui/atleta/NutricionHojas.jsx')), 'donde se apunta la comida (solo texto: no cambia ningún cálculo)');

console.log('\n(7) El aviso de cardio');
const K = await import('../web/src/logica/cardio.js');
check(K.esIntervalos({ modalidad: 'carrera', tipo: 'calidad' }) && K.esIntervalos({ modalidad: 'bici', partes: [{ fase: 'calentar', seg: 600 }, { fase: 'bloque', reps: 6, seg: 60 }] }) && K.esIntervalos({ modalidad: 'remo', zona: 4 })
  && K.esIntervalos({ modalidad: 'bici', esfuerzo: 8 }) && !K.esIntervalos({ modalidad: 'andar', minutos: 40, esfuerzo: 4 }) && !K.esIntervalos(null), 'qué es una sesión de intervalos');
const ses = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, nombre: `S${i}`, tipo: 'cardio', cardio: { modalidad: 'bici', esfuerzo: 9, minutos: 20 } }));
check(K.avisoIntervalos({ sesiones: ses(3), objetivos: ['musculo'] }) === '3 sesiones de intervalos esta semana y su objetivo es ganar músculo: con una o dos basta.'
  && K.avisoIntervalos({ sesiones: ses(2), objetivos: ['fuerza'] }) === null && K.avisoIntervalos({ sesiones: ses(4), objetivos: ['perder_grasa'] }) === null, 'la frase aprobada: con más de dos y un objetivo de músculo o fuerza');
const { revisarSemana } = await import('../web/src/logica/editor.js');
check(revisarSemana({ sesiones: ses(3), pautas: {}, metas: ['musculo'] }).some((a) => /3 sesiones de intervalos/.test(a.texto)) && !revisarSemana({ sesiones: ses(3), pautas: {} }).some((a) => /intervalos/.test(a.texto)),
  'sale en «Antes de publicar» (y solo con su objetivo)');
check(/metas: bloque\.es_plantilla \? null : objetivosDe\(cuestAtleta\.datos\)/.test(lee('web/src/ui/coach/Editor.jsx')), 'el editor le pasa los objetivos de su cuestionario');

console.log('\n(5) Días de más');
const D = await import('../web/src/logica/dias-mas.js');
const { objetivoDelDia } = await import('../web/src/logica/nutricion.js');
const pl = { fase: 'perder', modo: 'macros', kcal: 2000, mantenimiento: 2400, proteina_g: 160, carbos_g: 200, grasa_g: 70 };
const r2 = D.repartoDiasMas(pl, [6, 7], 'hombre');
check(r2 && r2.kcalMas === 2400 && r2.kcalResto === 1840 && r2.carbosMas === 300 && r2.carbosResto === 160 && Math.abs((2 * r2.kcalMas + 5 * r2.kcalResto) / 7 - 2000) < 10,
  'dos días a mantenimiento (2.400) y el resto, lo justo (1.840): la media no cambia; el extra, en hidratos');
check(D.textoDiasMas(r2) === `Sábado y domingo, ${(2400).toLocaleString('es-ES')} kcal; el resto de días, ${(1840).toLocaleString('es-ES')}. La media sigue siendo ${(2000).toLocaleString('es-ES')}.`, 'la frase al elegir, la aprobada');
check(D.repartoDiasMas({ ...pl, kcal: 1900 }, [6, 7], 'hombre') === null && D.repartoDiasMas({ ...pl, kcal: 1900 }, [6], 'mujer')?.kcalResto === 1820
  && D.repartoDiasMas({ ...pl, kcal: 1900, mantenimiento: 2600 }, [6], 'mujer') === null, 'sin pasar de los suelos (1.800 en hombres, 1.500 en mujeres, y nunca más de un 25 % por debajo del mantenimiento)');
check(D.NO_CABE === 'Con tu plan no hay sitio para días de más sin bajar demasiado el resto.' && D.OFERTA_DIAS_MAS.startsWith('¿Te vendría bien un respiro?') && D.BOTONES_DIAS_MAS.join() === 'Un día,Dos días,Seguir igual', 'las frases aprobadas de la oferta');
check(!D.planConDiasMas({ ...pl, fase: 'mantener' }) && !D.planConDiasMas({ ...pl, mantenimiento: null }) && !D.planConDiasMas({ ...pl, kcal_descanso: 1800 }) && !D.planConDiasMas({ ...pl, modo: 'sin_contar' }) && D.repartoDiasMas(pl, [1, 2, 3]) === null,
  'solo en un plan para perder, con su mantenimiento, sin días de descanso distintos y de uno o dos días');
const [conR] = D.conDiasMas([pl], { dias: [6] }, 'hombre');
check(objetivoDelDia(conR, true, '2027-03-13').kcal === 2400 && objetivoDelDia(conR, true, '2027-03-13').mas && objetivoDelDia(conR, true, '2027-03-10').kcal === conR.dias_mas.kcalResto
  && objetivoDelDia(conR, true).kcal === 2000 && D.conDiasMas([pl], null)[0] === pl, 'cada día, su objetivo: el sábado, mantenimiento; el resto, lo justo (sin fecha, la media)');
const api = lee('web/src/datos/api.js');
check(/planesConDiasMas\(b, atletaId, planes0\)/.test(api) && /objetivoDelDia\(plan, entrenos\.has\(hoy\), hoy\)/.test(api) && /objetivoDelDia\(plan, r\.entrenos\.has\(dia\), dia\)/.test(lee('web/src/ui/atleta/NutricionHojas.jsx')),
  'el resumen de nutrición carga lo elegido y cada día lleva su objetivo');
check(/encendido\('dias_mas', previaDemo\(modo\)\) && <DiasDeMas/.test(lee('web/src/ui/atleta/EsencialComida.jsx')) && /d\.datos\.tca/.test(lee('web/src/ui/atleta/EsencialDiasMas.jsx'))
  && /<DiasDeMasCoach atleta=\{atleta\}/.test(lee('web/src/ui/coach/NutricionCoach.jsx')), 'en FBE Esencial (encendido el 9/12/2026), nunca con trastorno de la conducta alimentaria; en FBE Equipo, el mismo cálculo para el coach');

console.log('\n(D y E) Las cifras del motor');
const N = await import('../web/src/logica/nutricion-motor.js');
const sql = lee('supabase/migraciones/127_nutricion_cifras.sql');
check(N.RITMO_GANAR.novato === 0.35 && N.PROTEINA_RANGO.mantener.join() === '1.6,2' && /when 'novato' then 0\.35/.test(sql) && /else 1\.6 end;/.test(sql) && /else 2\.0 end;/.test(sql),
  'novatos al ganar, 0,35 % por semana; mantener, 1,6-2,0 g/kg (en la app y en la base, migración 127)');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
