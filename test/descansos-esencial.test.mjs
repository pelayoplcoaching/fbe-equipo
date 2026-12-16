// (4/12/2026, capítulo de descansos entre series, entrega 2: FBE Esencial) Los descansos de las rutinas de novato (punto 5),
// la sesión corta con su descanso entre vueltas (11), «Quiero sesiones más cortas» (12 y 13, apagado: 'sesiones_cortas') y
// los descansos en el informe del catálogo (15).
import { readFileSync } from 'node:fs';
const { descansoNovato, filasNovato3, NOVATO_2 } = await import('../web/src/logica/esencial-plantilla.js');
const { sesionCorta, aplicarCorta, textoCorta, descansoParejas } = await import('../web/src/logica/sesion-corta.js');
const D = await import('../web/src/logica/descanso-corto.js');
const { descansosRutina, informeCatalogo } = await import('../web/src/logica/catalogo-volumen.js');
const { APAGADO } = await import('../web/src/logica/esencial-respuestas.js');
const { REVISAR } = await import('../web/src/logica/esencial-ajustes.js');
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { propuestaEsencial } = await import('../web/src/logica/esencial-motor.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Las rutinas de novato (punto 5)');
check(descansoNovato('Prensa de piernas') === 120 && descansoNovato('Press de pecho en máquina') === 120 && descansoNovato('Jalón al pecho') === 120 && descansoNovato('Remo en máquina') === 120
  && descansoNovato('Peso muerto rumano con mancuernas') === 120 && descansoNovato('Curl de bíceps con mancuernas') === 90 && descansoNovato('Plancha abdominal', true) === 90 && descansoNovato('Puente de glúteo') === 90,
  '2:00 en los de varios músculos (prensa, press, jalón, remo, peso muerto rumano) y 1:30 en el resto');
check(filasNovato3(NOVATO_2)[0].sesiones[0].ejercicios.every((e) => e.descanso_seg === 90), 'las filas de la plantilla siguen como las crean las migraciones (90 s): en la base lo cambia descansos-novato.sql');
const sem = readFileSync(new URL('../web/src/datos/semilla-esencial.js', import.meta.url), 'utf8');
check((sem.match(/descansoNovato\(e\.nombre, e\.por_tiempo\)/g) || []).length === 2, 'en la demo, las dos plantillas de novato con sus descansos nuevos');

console.log('\nLa sesión corta: descanso entre vueltas (punto 11)');
const E = (id, nombre, tipo, grupos, descanso = 90) => ({ id, series: 3, descanso_seg: descanso, ejercicio: { id, nombre, tipo, grupos_musculares: grupos } });
const S = [E('a', 'Prensa', ['multiarticular'], ['cuadriceps'], 120), E('b', 'Press en máquina', ['multiarticular'], ['pectoral'], 120), E('c', 'Curl de bíceps', ['aislamiento'], ['biceps']), E('d', 'Elevaciones laterales', ['aislamiento'], ['deltoides']), E('e', 'Extensión de cuádriceps', ['aislamiento'], ['cuadriceps'])];
const c = sesionCorta(S, 25);
const ap = aplicarCorta(S, c);
check(c && ap.filter((e) => e.superserie).every((e) => e.descanso_seg === null) && ap.filter((e) => !e.superserie).every((e) => e.descanso_seg > 0), 'las de la superserie, sin el descanso de su rutina (la sesión les pone el de entre vueltas)');
check(c.vuelta === '45 segundos' && / descansas 45 segundos al acabar los dos\):/.test(textoCorta(c, 25)), `y la frase lo dice (${(textoCorta(c, 25).match(/\(uno detrás[^)]*\)/) || [''])[0]})`);
check(descansoParejas([E('x', 'Prensa', ['multiarticular'], []), E('y', 'Curl', ['aislamiento'], [])], { x: 'A', y: 'A' }) === '1:30', 'con uno de varios músculos, 1:30');

console.log('\n«Quiero sesiones más cortas» (puntos 12 y 13): la regla');
check(D.CORTOS.paso === 15 && D.CORTOS.minimo === 60 && !APAGADO.has('sesiones_cortas') && REVISAR.some((r) => r.clave === 'sesiones_cortas'), '15 s cada semana, hasta 1:00; encendido (Pelayo, 16/12), con su ficha');
const ej = (id, nombre, tipo) => ({ id, nombre, tipo });
const s3 = (kg, reps) => [1, 2, 3].map((numero) => ({ numero, kg, reps }));
let r = D.cortosSemana({ elegido: true, estados: {}, ejercicios: [
  { ejercicio: ej('pr', 'Prensa', ['multiarticular']), descanso: 120, hechas: s3(100, 10), antes: s3(100, 10) },
  { ejercicio: ej('cu', 'Curl', ['aislamiento']), descanso: null, hechas: s3(10, 12), antes: s3(10, 12) },
  { ejercicio: ej('se', 'Sentadilla', ['basico']), descanso: 180, hechas: s3(80, 6), antes: s3(80, 6) },
] });
check(r.baja && r.cambios['descanso:pr'].seg === 105 && r.cambios['descanso:pr'].antes === 120 && r.cambios['descanso:cu'].seg === 75 && !r.cambios['descanso:se'], 'baja 15 s en máquinas y pequeños (sin descanso puesto, desde el de su tipo); los grandes con barra, no');
r = D.cortosSemana({ elegido: true, estados: { 'descanso:pr': { seg: 90, antes: 120, fijo: false } }, ejercicios: [{ ejercicio: ej('pr', 'Prensa', ['multiarticular']), descanso: 120, hechas: s3(100, 9), antes: s3(100, 10) }] });
check(r.cambios['descanso:pr'].seg === 105 && r.cambios['descanso:pr'].fijo && r.vueltas.join() === 'Prensa' && D.textoVueltaCorto('Prensa') === 'En prensa hiciste menos repeticiones con el mismo peso: vuelve a su descanso de antes y ahí se queda.',
  'pierde repeticiones con el mismo peso: vuelve al de la semana anterior y se queda');
check(!D.cortosSemana({ elegido: true, estados: { 'descanso:pr': { seg: 105, antes: 120, fijo: true } }, ejercicios: [{ ejercicio: ej('pr', 'Prensa', ['multiarticular']), descanso: 120, hechas: s3(100, 10), antes: s3(100, 10) }] }).cambios['descanso:pr']
  && !D.cortosSemana({ elegido: true, estados: { 'descanso:cu': { seg: 60, antes: 90 } }, ejercicios: [{ ejercicio: ej('cu', 'Curl', ['aislamiento']), descanso: 90, hechas: s3(10, 12), antes: s3(10, 12) }] }).cambios['descanso:cu'],
  'el que se quedó, ahí sigue; y nunca por debajo de 1:00');
r = D.cortosSemana({ elegido: false, estados: { 'descanso:pr': { seg: 90, antes: 120 }, 'descanso:elegido': { desde: '2026-12-01' } } });
check(r.cambios['descanso:pr'] === null && !('descanso:elegido' in r.cambios) && !r.baja, 'si lo quita, todo vuelve a lo de antes');
check(D.conCortos([{ id: 1, ejercicio_id: 'pr', descanso_seg: 120 }, { id: 2, ejercicio_id: 'x', descanso_seg: 90 }], { 'descanso:pr': { seg: 90 } }, true).map((p) => p.descanso_seg).join() === '90,90'
  && D.conCortos([{ id: 1, ejercicio_id: 'pr', descanso_seg: 120 }], { 'descanso:pr': { seg: 90 } }, false)[0].descanso_seg === 120, 'en la sesión, el descanso acortado (solo con la opción puesta)');
check(D.tocaOfrecer(['2026-12-01', '2026-12-04', '2026-12-10'], '2026-12-12') && !D.tocaOfrecer(['2026-11-20', '2026-12-04', '2026-12-10'], '2026-12-12') && D.apuntarPocoTiempo(['2026-12-10', '2026-10-01'], '2026-12-10').join() === '2026-12-10',
  'se ofrece con tres días de poco tiempo en dos semanas (uno por día, los del último mes)');
check(D.TEXTO_OFRECER_CORTOS === 'Llevas varias sesiones con poco tiempo. Hay dos formas de acortarlas sin perder resultados: la sesión corta de hoy o descansos algo más breves cada semana.' && D.NOTA_CORTOS === 'Esta semana, 15 segundos menos de descanso en máquinas y pequeños.', 'las frases aprobadas');

console.log('\nEn el motor, con la semana de Tomás');
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
const pr = await api.programa(yo.id);
for (const s of pr.sesiones[pr.actual.id] || []) {
  const det = await api.sesion(s.id, yo.id);
  for (const p of det.ejercicios) for (let k = 1; k <= p.series; k++) await api.guardarSerie({ sesion_ejercicio_id: p.id, numero: k, kg: p.ejercicio.por_tiempo ? null : 20, reps: p.reps_max, rpe: p.ejercicio.por_tiempo ? null : 8 }, yo.id);
  await api.marcarSesion(s.id, { completada: true, fecha_realizada: hoy });
}
const d = await api.bloqueCompleto(pr.bloque.id);
const ejercicios = Object.fromEntries((await api.ejerciciosPorIds([...new Set(Object.values(d.pautas).flat().map((p) => p.ejercicio_id))])).map((q) => [q.id, q]));
const con = (extras) => propuestaEsencial({ d, base: pr.actual, tipo: 'siguiente', ejercicios, atleta: yo, hoy: sumarDias(pr.actual.fecha_inicio, 7), extras });
const r0 = con(null), r1 = con({ cortos: { elegido: true, estados: { 'descanso:elegido': { desde: hoy } } } });
const claves = Object.keys(r1.arbol || {}).filter((k) => k.startsWith('descanso:'));
check(!Object.keys(r0.arbol || {}).some((k) => k.startsWith('descanso:')) && !(r0.nota || '').includes('15 segundos menos'), 'sin la opción, nada');
check(claves.length > 0 && claves.every((k) => r1.arbol[k].seg >= 60 && r1.arbol[k].antes > r1.arbol[k].seg) && (r1.nota || '').includes('Esta semana, 15 segundos menos de descanso en máquinas y pequeños.')
  && claves.every((k) => ejercicios[k.slice(9)] && (ejercicios[k.slice(9)].tipo || []).indexOf('basico') === -1), `con ella: lo que acorta queda para el árbol y lo dice en la nota (${claves.length} ejercicios)`);

console.log('\nEl informe del catálogo (punto 15)');
const bib = new Map([['prensa', { nombre: 'Prensa', tipo: ['multiarticular'], grupos_musculares: ['cuadriceps'] }], ['curl', { nombre: 'Curl', tipo: ['aislamiento'], grupos_musculares: ['biceps'] }], ['curl martillo', { nombre: 'Curl martillo', tipo: ['aislamiento'], grupos_musculares: ['biceps'] }], ['sentadilla', { nombre: 'Sentadilla', tipo: ['basico'], grupos_musculares: ['cuadriceps'] }]]);
const rut = { nombre: 'X', sesiones: [{ ejercicios: [{ nombre: 'Prensa', descanso_seg: 60 }, { nombre: 'Sentadilla', descanso_seg: 180 }, { nombre: 'Curl', superserie: 'A', descanso_seg: 30 }, { nombre: 'Curl martillo', superserie: 'A', descanso_seg: 30 }] }] };
const ds = descansosRutina(rut, bib);
check(ds.join(' | ') === 'Prensa: 1:00 de descanso, por debajo de 1:30. | Superserie con dos ejercicios de bíceps: curl y curl martillo.', `descansos por debajo del suelo y superseries del mismo músculo (${ds.join(' | ')})`);
const f = informeCatalogo({ catalogo: [rut], biblioteca: [...bib.values()], rutinas: [{ nombre: 'X', nivel: 2 }] });
check(f[0].descansos.length === 2, 'y salen en el informe');
const cv = readFileSync(new URL('../web/src/ui/coach/CatalogoVolumen.jsx', import.meta.url), 'utf8');
check(cv.includes('...(f.descansos || [])'), 'en su tarjeta, con los demás avisos');

const ui = readFileSync(new URL('../web/src/ui/atleta/SesionTuya.jsx', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/atleta/EsencialRutinas.jsx', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/atleta/Sesion.jsx', import.meta.url), 'utf8');
check(ui.includes('<SesionesCortas ofrecer />') && ui.includes("encendido('sesiones_cortas')") && ui.includes('<SesionesCortas />') && /conCortos\((conTecnicaArbol\()?(conArranqueSuave\()?aplicarOrden\(det\.datos\.ejercicios, ordenSes\)/.test(ui),
  'se ofrece en «¿Cuánto tiempo tienes hoy?», está en «Tu rutina» y la sesión usa el descanso acortado');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
