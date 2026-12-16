// (4/12/2026) Capítulo de técnicas avanzadas, entrega 3 (FBE Esencial): quién puede (punto 11), la técnica como segundo
// peldaño del árbol (12, apagado: 'arbol_tecnica') y el informe del catálogo (16).
import { readFileSync } from 'node:fs';
const { puedeTecnicas, tecnicaArbol, PUEDE_TECNICA, tecnicaEspecial, textoTecnicaEspecial } = await import('../web/src/logica/tecnica-arbol.js');
const { paraTecnica, textoParaTecnica } = await import('../web/src/logica/tecnica-coach.js');
const { pasoArbol, seSalta, textoPaso, pasosDeSemana, lineaRevision } = await import('../web/src/logica/arbol.js');
const { enTecnicaArbol, conTecnicaArbol, tecnicasDe, guiaTecnica } = await import('../web/src/logica/tecnicas.js');
const { tecnicasRutina, informeCatalogo, seSalen } = await import('../web/src/logica/catalogo-volumen.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { REVISAR_POR } = await import('../web/src/logica/esencial-ajustes.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('Quién puede (punto 11)');
check(PUEDE_TECNICA.meses === 12 && PUEDE_TECNICA.semanas === 24, 'más de un año entrenando y más de 24 semanas en el plan');
check(puedeTecnicas({ mesesEntrenando: 30, semanaDelPlan: 30 }) && !puedeTecnicas({ mesesEntrenando: 12, semanaDelPlan: 30 }) && !puedeTecnicas({ mesesEntrenando: 30, semanaDelPlan: 24 })
  && !puedeTecnicas({ mesesEntrenando: 30, semanaDelPlan: 30, molestia: true }) && !puedeTecnicas({}), 'y sin molestias; sin datos, no');

console.log('\nCuál toca (punto 12)');
const ej = (nombre, tipo = ['aislamiento'], extra = {}) => ({ id: nombre, nombre, tipo, ...extra });
check(tecnicaArbol(ej('Curl femoral en máquina')) === 'parciales' && tecnicaArbol(ej('Jalón al pecho', ['multiarticular'])) === 'parciales' && tecnicaArbol(ej('Remo en polea baja', ['multiarticular'])) === 'parciales'
  && tecnicaArbol(ej('Elevaciones laterales con mancuernas')) === 'parciales' && tecnicaArbol(ej('Curl de bíceps en polea')) === 'parciales', 'parciales en estiramiento donde encajan: curl femoral, jalón, remos, curl de bíceps y elevaciones laterales');
check(tecnicaArbol(ej('Extensión de cuádriceps en máquina')) === 'serie-descendente' && tecnicaArbol(ej('Prensa de piernas', ['multiarticular'])) === 'serie-descendente' && tecnicaArbol(ej('Tríceps en polea alta')) === 'serie-descendente',
  'serie descendente en el resto de máquinas y poleas');
check(tecnicaArbol(ej('Sentadilla con barra', ['basico'])) === null && tecnicaArbol(ej('Remo con barra', ['multiarticular'])) === null && tecnicaArbol(ej('Plancha', ['aislamiento'], { por_tiempo: true })) === null
  && tecnicaArbol(ej('Press de banca con barra', ['basico'])) === null && tecnicaArbol(null) === null, 'nunca en un básico, con barra libre ni en lo que va por tiempo');

console.log('\nEl árbol con técnica');
const marca = { kg: 40, reps: 30 };
const ctx = { series: 3, semanaDelPlan: 30, mesesEntrenando: 30, lento: true, serie: true, tecnica: 'parciales' };
const p1 = pasoArbol({ estado: { peldano: 1, desde: '2026-11-16', marca }, hoy: '2026-11-30', atascado: true, marcaAhora: marca, ctx });
check(p1.estado?.peldano === 2 && p1.estado.tecnica === 'parciales' && p1.estado.series_antes === null && p1.accion === 'tecnica' && p1.nombre === 'tecnica' && p1.nuevo, 'tras bajar más despacio, el segundo peldaño es la técnica (sin serie de más)');
const p2 = pasoArbol({ estado: p1.estado, hoy: '2026-12-07', atascado: true, marcaAhora: marca, ctx });
check(p2.accion === 'tecnica' && !p2.nuevo && p2.estado.peldano === 2, 'la segunda semana sigue con ella');
const p3 = pasoArbol({ estado: p1.estado, hoy: '2026-12-14', atascado: true, marcaAhora: marca, ctx });
check(p3.estado?.peldano === 3 && !p3.estado.tecnica && p3.accion === 'baja' && p3.quitaSerie == null, 'pasadas sus dos semanas sin superar su marca, la bajada del 10 % (sin series que quitar)');
const p4 = pasoArbol({ estado: p1.estado, hoy: '2026-12-14', atascado: false, marcaAhora: { kg: 40, reps: 32 }, ctx });
check(p4.fin && p4.quitaSerie == null, 'si supera su marca, el atasco se acaba');
check(seSalta(2, { tecnica: 'parciales', series: 4, otraEnSesion: true, serie: false }) === null && seSalta(2, { tecnica: 'parciales', llegaMal: true }) === 'llega_mal' && seSalta(2, { series: 4, serie: true }) === 'cuatro_series',
  'la técnica no añade series: no le aplican sus topes (ni hace falta «una serie más» encendida); llegando mal, no');
const sin = pasoArbol({ estado: { peldano: 1, desde: '2026-11-16', marca }, hoy: '2026-11-30', atascado: true, marcaAhora: marca, ctx: { ...ctx, tecnica: null } });
check(sin.estado?.peldano === 2 && !sin.estado.tecnica && sin.accion === 'serie', 'sin técnica (apagado, sin poder o en otro ejercicio), una serie más, como siempre');
check(textoPaso('tecnica', 'Curl femoral', { tecnica: 'parciales' }) === 'Llevas tres semanas igual en curl femoral. Estas dos semanas, en la última serie, parciales en estiramiento.'
  && textoPaso('tecnica', 'Extensión de cuádriceps', { tecnica: 'serie-descendente' }) === 'Llevas tres semanas igual en extensión de cuádriceps. Estas dos semanas, en la última serie, serie descendente.', 'con la frase aprobada');
check(pasosDeSemana([{ ejercicio_id: 'e1', nombre: 'Curl femoral', paso: { nombre: 'tecnica', nuevo: true, texto: 'x' } }]).length === 1 && lineaRevision('tecnica', 'Curl femoral') === 'Tercera semana igual en curl femoral: esta semana, una técnica en la última serie.',
  'lleva su tarjeta «El siguiente paso en…» y su línea en la revisión');

console.log('\nEn la sesión');
const est = { 'atasco:e1': { peldano: 2, tecnica: 'parciales', desde: '2026-11-30' }, 'atasco:e2': { peldano: 2, series_antes: 3, desde: '2026-11-30' } };
check(enTecnicaArbol(est['atasco:e1'], '2026-11-30') === 'parciales' && enTecnicaArbol(est['atasco:e1'], '2026-12-07') === 'parciales' && enTecnicaArbol(est['atasco:e1'], '2026-12-14') === null && enTecnicaArbol(est['atasco:e2'], '2026-11-30') === null,
  'sus dos semanas (no la serie de más)');
const ps = conTecnicaArbol([{ ejercicio_id: 'e1', notas_coach: 'Controla.' }, { ejercicio_id: 'e2', notas_coach: null }], est, '2026-11-30');
check(tecnicasDe(ps[0])[0]?.id === 'parciales' && /^Controla\. Técnica \(última serie\): parciales en estiramiento\.$/.test(ps[0].notas_coach) && ps[1].notas_coach === null, 'la sesión le pone la nota de la técnica (y con ella su ficha, su guía y «¿Cuántas de más?»)');
check(guiaTecnica('parciales') === 'Ahora, 4 o 5 medias repeticiones desde abajo.', '(la guía de las parciales, la de siempre)');
check(conTecnicaArbol(ps, null) === ps, 'sin la regla, nada');
const ses = lee('web/src/ui/atleta/Sesion.jsx'), motor = lee('web/src/logica/esencial-motor.js'), apiE = lee('web/src/datos/api-esencial.js');
check(/encendido\('arbol_tecnica', previaDemo\)/.test(ses) && /conTecnicaArbol\(/.test(ses) && /tecnica: puedeTec \? tecnicaArbol\(ej\) : null/.test(motor) && /tecnica: on\('arbol_tecnica'\)/.test(apiE), 'la sesión, el motor y sus datos la usan solo con la regla encendida');
check(!APAGADO.has('arbol_tecnica') && /más de un año/.test(REVISAR_POR.arbol_tecnica?.que || '') && /Llevas tres semanas igual en \{ejercicio\}/.test(REVISAR_POR.arbol_tecnica?.que || ''), 'encendida (Pelayo, 16/12), con su ficha en el panel');

console.log('\nEl informe del catálogo (punto 16)');
const porNombre = new Map([['sentadilla con barra', { nombre: 'Sentadilla con barra', tipo: ['basico'], grupos_musculares: ['cuadriceps'] }], ['curl femoral', { nombre: 'Curl femoral', tipo: ['aislamiento'], grupos_musculares: ['isquiotibiales'] }],
  ['curl nórdico', { nombre: 'Curl nórdico', tipo: ['aislamiento'], grupos_musculares: ['isquiotibiales'] }], ['extensión de cuádriceps', { nombre: 'Extensión de cuádriceps', tipo: ['aislamiento'], grupos_musculares: ['cuadriceps'] }]]);
const r = { nombre: 'R', sesiones: [{ nombre: 'Pierna', ejercicios: [{ nombre: 'Sentadilla con barra', series: 3, tecnica: 'myo-reps' }, { nombre: 'Curl femoral', series: 3, tecnica: 'parciales en estiramiento' }, { nombre: 'Curl nórdico', series: 3, tecnica: 'serie descendente' }, { nombre: 'Extensión de cuádriceps', series: 3 }] }] };
const t = tecnicasRutina(r, porNombre);
check(t.some((x) => /Sentadilla con barra lleva myo-reps: en un básico con barra, mejor no\./.test(x)) && t.some((x) => /Dos técnicas para isquiotibiales en esta sesión: con una basta\./.test(x)) && t.every((x) => x.startsWith('Pierna: ')),
  `técnicas en básicos con barra y dos para el mismo músculo, con su día (${t.join(' / ')})`);
check(tecnicasRutina({ sesiones: [{ ejercicios: [{ nombre: 'Curl femoral', tecnica: 'parciales en estiramiento' }] }] }, porNombre).length === 0, 'una bien puesta, nada');
const sql = lee('supabase/migraciones/125_tecnica_series.sql');
check(/create or replace function public\.esencial_catalogo\(\)/.test(sql) && /'tecnica', substring\(coalesce\(x\.notas_coach, ''\)/.test(sql), 'el catálogo da la técnica de cada ejercicio desde la 125 (solo su nombre)');
check(lee('web/src/ui/coach/CatalogoVolumen.jsx').includes('...(f.tecnicas || [])') && seSalen([{ avisos: [], tecnicas: ['x'] }]).length === 1, 'en su tarjeta, con los demás avisos, y cuenta para «las que se salen»');

console.log('\nEspecializar un músculo (punto 13, FBE Equipo: una sugerencia)');
const ejs = { a: { id: 'a', nombre: 'Curl femoral sentado', tipo: ['aislamiento'], grupos_musculares: ['isquiotibiales'] }, b: { id: 'b', nombre: 'Peso muerto rumano con barra', tipo: ['multiarticular'], grupos_musculares: ['isquiotibiales'] },
  c: { id: 'c', nombre: 'Curl femoral tumbado en máquina', tipo: ['aislamiento'], grupos_musculares: ['isquiotibiales'] }, d: { id: 'd', nombre: 'Extensión de cuádriceps', tipo: ['aislamiento'], grupos_musculares: ['cuadriceps'] } };
const sug = tecnicaEspecial('isquiotibiales', [{ ejercicio_id: 'b' }, { ejercicio_id: 'a' }, { ejercicio_id: 'c' }, { ejercicio_id: 'd' }], ejs);
check(sug?.ejercicio === 'Curl femoral tumbado en máquina' && sug.tecnica === 'parciales', 'el último ejercicio pequeño o de máquina de ese músculo, con su técnica');
check(textoTecnicaEspecial(sug) === 'Mientras dure, si quieres, una técnica en la última serie de curl femoral tumbado en máquina: parciales en estiramiento. Se elige en su selector de técnica.', 'dicha como sugerencia (la pone el coach)');
check(tecnicaEspecial('isquiotibiales', [{ ejercicio_id: 'a', notas_coach: 'Técnica (última serie): myo-reps.' }, { ejercicio_id: 'c' }], ejs) === null && tecnicaEspecial('isquiotibiales', [{ ejercicio_id: 'b' }], ejs) === null,
  'si ese músculo ya lleva una, o solo tiene ejercicios con barra, nada');
check(/tecnicaEspecial\(e\.grupo, pautas, ejercicios\)/.test(lee('web/src/ui/coach/Especializar.jsx')), 'sale junto a la especialización, en el editor');

console.log('\nLa señal que sugiere una técnica (punto 14, FBE Equipo)');
const pz = { p1: { id: 'p1', ejercicio_id: 'c' }, p2: { id: 'p2', ejercicio_id: 'c' }, p3: { id: 'p3', ejercicio_id: 'c' }, q1: { id: 'q1', ejercicio_id: 'b' }, q2: { id: 'q2', ejercicio_id: 'b' }, q3: { id: 'q3', ejercicio_id: 'b' } };
const sr = (pid, fecha, kg, reps) => ({ sesion_ejercicio_id: pid, registrada_en: `${fecha}T18:00:00Z`, kg, reps });
const igual = [sr('p1', '2026-11-17', 40, 10), sr('p1', '2026-11-17', 40, 9), sr('p2', '2026-11-24', 40, 10), sr('p2', '2026-11-24', 40, 8), sr('p3', '2026-12-01', 40, 9), sr('p3', '2026-12-01', 40, 9),
  sr('q1', '2026-11-17', 80, 8), sr('q2', '2026-11-24', 80, 8), sr('q3', '2026-12-01', 80, 8)];
const x = paraTecnica({ series: igual, pautas: pz, ejercicios: ejs, lunes: '2026-11-30', experiencia: '1_3' });
check(x.length === 1 && x[0].ejercicio === 'Curl femoral tumbado en máquina', 'tres semanas igual en una máquina (no en el peso muerto con barra)');
check(textoParaTecnica('Lucas', x[0]) === 'Lucas lleva tres semanas igual en curl femoral tumbado en máquina. Es una máquina y entrena desde hace más de un año: puede ser el momento de una técnica en la última serie.', 'con la frase aprobada');
check(paraTecnica({ series: igual, pautas: pz, ejercicios: ejs, lunes: '2026-11-30', experiencia: 'menos_1' }).length === 0, 'no a quien lleva menos de un año');
check(paraTecnica({ series: igual.map((s) => (s.sesion_ejercicio_id === 'p3' ? { ...s, reps: 11 } : s)), pautas: pz, ejercicios: ejs, lunes: '2026-11-30', experiencia: '1_3' }).length === 0, 'si mejora, nada');
check(paraTecnica({ series: igual, pautas: { ...pz, p3: { ...pz.p3, notas_coach: 'Técnica (última serie): parciales en estiramiento.' } }, ejercicios: ejs, lunes: '2026-11-30', experiencia: '1_3' }).length === 0, 'ni si ya lleva una técnica');
check(/sugerenciasTecnica\(b, atletaId, lunes, nombre\)/.test(lee('web/src/datos/api-esfuerzo.js')), 'sale con las señales de «Esfuerzo de la semana»');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
