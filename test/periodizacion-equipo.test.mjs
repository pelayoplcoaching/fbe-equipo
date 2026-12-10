// (4/12/2026) Capítulo de periodización, entrega 2 (FBE Equipo, sin base): el bloque de un toque (punto 10), el foco con
// efecto (11), las semanas sin descarga y su aviso (12), la descarga «a su aire» (13), lo importante primero (14) y ondular
// la semana (15).
import { readFileSync } from 'node:fs';
const B = await import('../web/src/logica/bloque-toque.js');
const P = await import('../web/src/logica/periodo-equipo.js');
const M = await import('../web/src/logica/motor/index.js');
const { revisarSemana } = await import('../web/src/logica/editor.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const cadena = (p, tipo, ej, n = 4, descarga = false) => { const out = []; let x = p; for (let i = 1; i <= n; i++) { x = B.pautaSiguiente(x, { tipo, paso: i, ejercicio: ej, descarga: descarga && i === n }); out.push(x); } return out; };

console.log('El bloque de un toque (punto 10)');
check(B.PROGRESIONES.map((x) => x.nombre).join() === 'Subir kilos,RPE progresivo,Una serie más,Repeticiones a la baja,Repeticiones al alza,Ondulante por semanas'
  && B.PROGRESIONES.filter((x) => x.avanzados).length === 3 && B.ROTULO_AVANZADOS === 'Para avanzados' && B.CASILLA_DESCARGA === 'Acabar en descarga', 'los seis botones (tres «Para avanzados») y «Acabar en descarga»');
const banca = { nombre: 'Press banca con barra', tipo: ['basico'] }, curl = { nombre: 'Curl de bíceps con mancuernas', tipo: ['aislamiento'] }, jalon = { nombre: 'Jalón al pecho', tipo: ['multiarticular'] };
const pb = { series: 3, reps_min: 6, reps_max: 8, carga_sugerida_kg: 80, rpe_objetivo: 8 };
check(cadena(pb, 'kilos', banca).map((x) => x.carga_sugerida_kg).join() === '82.5,85,87.5,90', 'subir kilos: un salto por semana');
const rpe = cadena({ series: 3, reps_min: 10, reps_max: 12, carga_sugerida_kg: null, rpe_objetivo: 7.5 }, 'rpe', curl);
check(rpe.map((x) => x.rpe_objetivo).join() === '8,8.5,9,9.5', 'RPE progresivo: medio punto por semana');
check(cadena({ series: 2, reps_min: 10, reps_max: 12 }, 'serie', curl).map((x) => x.series).join() === '3,4,5,5' && cadena(pb, 'serie', banca).every((x) => x.series === 3), 'una serie más por semana hasta 5, no en los básicos');
const baja = cadena(pb, 'baja', banca);
check(baja.map((x) => x.reps_min).join() === '8,6,4,3' && baja.every((x) => x.reps_min === x.reps_max) && baja[1].carga_sugerida_kg > baja[0].carga_sugerida_kg && baja[3].carga_sugerida_kg > baja[2].carga_sugerida_kg,
  `repeticiones a la baja: 8, 6, 4, 3 y más peso cada semana (${baja.map((x) => x.carga_sugerida_kg).join(', ')})`);
check(cadena({ series: 3, reps_min: 12, reps_max: 15, carga_sugerida_kg: 12 }, 'baja', curl).map((x) => x.reps_min).join() === '14,12,10,8', 'en los pequeños, 14, 12, 10 y 8');
const alza = cadena({ series: 3, reps_min: 6, reps_max: 8, carga_sugerida_kg: 60 }, 'alza', jalon, 2);
check(alza[0].reps_min === 8 && alza[0].reps_max === 10 && alza[1].reps_min === 10 && alza[0].carga_sugerida_kg < 60, 'repeticiones al alza: dos más cada semana, con menos peso para el mismo esfuerzo');
const onda = cadena({ series: 3, reps_min: 8, reps_max: 10, carga_sugerida_kg: 60 }, 'ondulante', jalon);
check(onda.map((x) => `${x.reps_min}-${x.reps_max}`).join() === '10-12,6-8,8-10,4-6' && cadena({ series: 3, reps_min: 10, reps_max: 12 }, 'ondulante', curl).every((x) => x.reps_min >= 6),
  'ondulante: 10-12, 6-8, 8-10, 4-6 (en los pequeños, sin bajar de 6)');
const conDesc = cadena(pb, 'baja', banca, 3, true);
check(conDesc[2].series === 2 && conDesc[2].reps_min === conDesc[1].reps_min, 'y acabar en descarga: la última, sobre la anterior');
check(B.pautaSiguiente({ series: 3, reps_min: 6, reps_max: 6, carga_sugerida_kg: null }, { tipo: 'baja', paso: 1, ejercicio: banca }).carga_sugerida_kg === null, 'sin kilos, la pauta va sin kilos');
check(B.kgParaReps(100, 5, 5, 'Sentadilla con barra') === 100 && B.kgParaReps(100, 10, 5, 'Sentadilla con barra') > 100, 'los kilos para otras repeticiones, con la marca estimada de siempre');
const api = lee('web/src/datos/api.js'), ed = lee('web/src/ui/coach/Editor.jsx');
check(/paso: i, descarga: descargaUltima && i === total/.test(api) && /tipoProg \? pautaSiguiente\(campos/.test(api) && /data-bloque-toque/.test(ed), 'en «Preparar las semanas siguientes», y al preparar cada semana');

console.log('\nEl foco, con efecto (punto 11)');
const subir = { tipo: 'subir', propuesta: { series: 3, reps_min: 8, reps_max: 10, carga_sugerida_kg: 62.5 }, motivo: 'Al tope: un salto', alternativas: [{ id: 'mantener', etiqueta: 'Mantener', propuesta: { series: 3, reps_min: 8, reps_max: 10, carga_sugerida_kg: 60 } }] };
const v = P.ordenarPorFoco(subir, 'volumen', { series: 3 });
check(v.tipo === 'series' && v.propuesta.series === 4 && v.propuesta.carga_sugerida_kg === 60 && v.alternativas[0].id === 'subir' && v.alternativas[0].propuesta.carga_sugerida_kg === 62.5 && v.motivo.startsWith('Semana de volumen: primero, una serie más.'),
  'semana de volumen: primero, una serie más; subir kilos, la alternativa');
const serie = { tipo: 'series', propuesta: { series: 4, carga_sugerida_kg: 60 }, motivo: 'Al tope: una serie más', alternativas: [{ id: 'subir', etiqueta: 'Subir un salto', propuesta: { series: 3, carga_sugerida_kg: 62.5 } }, { id: 'mantener', etiqueta: 'Mantener', propuesta: { series: 3, carga_sugerida_kg: 60 } }] };
const i = P.ordenarPorFoco(serie, 'intensidad', { series: 3 });
check(i.tipo === 'subir' && i.propuesta.carga_sugerida_kg === 62.5 && i.alternativas[0].etiqueta === 'Sumar repeticiones' && i.motivo.startsWith('Semana de intensidad: primero, los kilos.'), 'semana de intensidad: primero, los kilos; sumar repeticiones, la alternativa');
check(P.ordenarPorFoco(subir, 'mixto', {}) === subir && P.ordenarPorFoco(subir, 'volumen', { series: 5 }) === subir && P.ordenarPorFoco(serie, 'volumen', {}) === serie, 'los demás focos, igual (y con cinco series, no añade)');
check(/!pico && !porSuCuenta\) r = ordenarPorFoco/.test(lee('web/src/logica/motor/proponer.js')), 'solo en FBE Equipo (en Esencial, igual que siempre)');

console.log('\nLas descargas (puntos 12 y 13)');
check(P.textoSinDescarga(9) === '9 semanas sin descarga.' && P.textoSinDescarga(1) === '1 semana sin descarga.' && P.textoSinDescarga(0) === null, 'el dato: «9 semanas sin descarga.»');
const sen = [{ id: 'rendimiento', texto: '2 ejercicios obligatorios van a la baja' }];
check(P.avisoDescarga({ semanas: 8, senales: sen, atleta: 'Ana' }) === 'Ana lleva 8 semanas sin descarga y 2 ejercicios obligatorios van a la baja.', 'el aviso, con la señal que escribe el motor');
check(P.avisoDescarga({ semanas: 7, senales: sen }) === null && P.avisoDescarga({ semanas: 6, senales: sen, nivel: 'avanzado' }) !== null && P.avisoDescarga({ semanas: 12, senales: [] }) === null
  && P.avisoDescarga({ semanas: 12, senales: sen, nivel: 'novato' }) === null && P.avisoDescarga({ semanas: 12, senales: sen, lejos: true }) === null, 'solo con 8 semanas (6 en avanzados) y una señal; nunca quien empieza ni si no aprieta');
const d = { semanas: [1, 2, 3, 4, 5].map((n) => ({ id: `w${n}`, numero: n, foco: n === 1 ? 'descarga' : 'volumen' })), sesiones: { w2: [{ completada: true }], w3: [{ completada: true }, { completada: false }], w4: [{ completada: true }], w5: [{ completada: true }] } };
check(P.semanasSinDescarga(d, d.semanas[4]) === 4 && P.semanasSinDescarga({ ...d, sesiones: { ...d.sesiones, w4: [{ completada: false }, { completada: false }] } }, d.semanas[4]) === 1, 'se cuentan desde la última descarga (y vuelven a cero con una semana hecha a menos de la mitad)');
check(/fatiga, propuesta: !esDescarga/.test(lee('web/src/logica/motor/proponer.js')) && /data-sin-descarga/.test(lee('web/src/ui/coach/ProgramarFBE.jsx')), 'las señales se miran siempre (la app sigue sin poner descargas) y se enseña en «Programar según FBE»');
check(M.TIPOS_DESCARGA.includes('aire') && M.NOMBRE_DESCARGA.aire === 'a su aire', 'un tipo más de descarga: «A su aire»');
const aire = M.aplicarDescarga({ series: 4, reps_min: 8, reps_max: 10, carga_sugerida_kg: 60, rpe_objetivo: 9 }, { tipo: 'aire', nombre: 'Jalón al pecho' });
const aire5 = M.aplicarDescarga({ series: 5, reps_min: 8, reps_max: 10, carga_sugerida_kg: 60, rir_objetivo: 1 }, { tipo: 'aire', nombre: 'Jalón al pecho' });
check(aire.series === 3 && aire.carga_sugerida_kg === null && aire.rpe_objetivo === 7 && aire5.series === 3 && aire5.carga_sugerida_kg === null, `una serie menos (dos con cinco), RPE 7 como mucho y sin kilos (${JSON.stringify(aire)})`);
check(M.motivoDescarga('aire') === 'Descarga a su aire: una serie menos, RPE 6-7 y el peso lo elige el atleta' && M.notaDeSemana({ semana: 'descarga', descarga: 'aire' }).startsWith('Semana de descarga a tu aire:'), 'con su motivo y su nota al atleta');
const g = M.conReglasDeAtleta({}, { tipoDescarga: 'aire' });
check(g.guardadas?.atleta?.descarga?.tipo === 'aire' && M.reglasDeAtleta(g.guardadas).tipoDescarga === 'aire' && M.conReglasDeAtleta({}, { tipoDescarga: 'otra' }).errores?.length === 1, 'se elige por atleta, en sus reglas');

console.log('\nLo importante, primero (punto 14)');
const ejs = { a: { nombre: 'Sentadilla', grupos_musculares: ['cuadriceps'] }, b: { nombre: 'Press banca', grupos_musculares: ['pectoral'] }, c: { nombre: 'Peso muerto', grupos_musculares: ['isquiotibiales'] }, e: { nombre: 'Elevaciones laterales', grupos_musculares: ['deltoides'] } };
const ses = [{ id: 's1', nombre: 'Pierna' }];
const ps = { s1: [{ ejercicio_id: 'a', orden: 1 }, { ejercicio_id: 'b', orden: 2 }, { ejercicio_id: 'c', orden: 3 }] };
const av = P.avisosPrioridad({ sesiones: ses, pautas: ps, ejercicios: ejs, objetivos: ['c'] });
check(av.length === 1 && av[0].texto === 'Peso muerto es su objetivo y va el 3.º en Pierna: lo que más importa, al principio.', 'su objetivo, el tercero o más tarde');
check(P.avisosPrioridad({ sesiones: ses, pautas: ps, ejercicios: ejs, objetivos: ['a'] }).length === 0, 'el primero o el segundo, nada');
const dias = [{ id: 'x1', nombre: 'Lunes', dia_previsto: '2026-11-30' }, { id: 'x2', nombre: 'Martes', dia_previsto: '2026-12-01' }, { id: 'x3', nombre: 'Miércoles', dia_previsto: '2026-12-02' }, { id: 'x4', nombre: 'Viernes', dia_previsto: '2026-12-04' }];
const pz = { x1: [{ ejercicio_id: 'e', series: 2 }], x2: [], x3: [{ ejercicio_id: 'e', series: 5 }], x4: [{ ejercicio_id: 'e', series: 2 }] };
check(P.avisosPrioridad({ sesiones: dias, pautas: pz, ejercicios: ejs, prioridad: ['deltoides'] })[0]?.texto === 'Deltoides es su prioridad y su sesión más dura cae en el tercer día seguido.', 'su músculo en especialización: la sesión más dura, el tercer día seguido habiendo uno tras descanso');
check(P.avisosPrioridad({ sesiones: dias, pautas: { ...pz, x3: [{ ejercicio_id: 'e', series: 1 }], x4: [{ ejercicio_id: 'e', series: 6 }] }, ejercicios: ejs, prioridad: ['deltoides'] }).length === 0, 'en el día tras descanso, nada');
const rv = revisarSemana({ sesiones: ses, pautas: ps, ejercicios: ejs, nombres: {}, objetivos: ['c'] });
check(rv.some((x) => /es su objetivo y va el 3\.º/.test(x.texto)), 'sale en «Antes de publicar»');

console.log('\nOndular la semana (punto 15)');
check(JSON.stringify(P.tramosOndular(6, 12, 3)) === JSON.stringify([{ reps_min: 6, reps_max: 8 }, { reps_min: 8, reps_max: 10 }, { reps_min: 10, reps_max: 12 }]) && JSON.stringify(P.tramosOndular(6, 12, 2)) === JSON.stringify([{ reps_min: 6, reps_max: 9 }, { reps_min: 9, reps_max: 12 }]),
  '«Pesado, medio y ligero»: con 6-12 y tres sesiones, 6-8, 8-10 y 10-12; con dos, el tramo bajo y el alto');
check(P.tramosOndular(8, 9, 3) === null && P.tramosOndular(8, 12, 4) === null, 'sin sitio para repartir, nada');
const rep = P.repetidos([{ id: 's1', orden: 1 }, { id: 's2', orden: 2 }], { s1: [{ ejercicio_id: 'a' }, { ejercicio_id: 'b' }], s2: [{ ejercicio_id: 'a' }] });
check(Object.keys(rep).join() === 'a' && rep.a.length === 2, 'los que se repiten esa semana');
check(P.textoVariante('Sentadilla', 2, ['sentadilla frontal', 'sentadilla con safety bar']) === 'Sentadilla, 2 veces esta semana: en la segunda puedes poner una variante (sentadilla frontal, sentadilla con safety bar).', 'y la sugerencia de variante');
check(/<OndularSemana/.test(ed), 'en el editor');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
