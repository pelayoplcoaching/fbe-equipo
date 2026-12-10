// (4/12/2026, capítulo de volumen, punto 11) El informe de las rutinas del catálogo, músculo a músculo, frente a los rangos
// del nivel de cada una.
import { nivelDeRutina, informeCatalogo, seSalen, resumenInforme, csvInforme, notasEmpujeTiron } from '../web/src/logica/catalogo-volumen.js';
import { RUTINAS } from '../web/src/logica/esencial-catalogo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const BIB = [
  { nombre: 'Press banca', grupos_musculares: ['pectoral', 'triceps', 'deltoides'] },
  { nombre: 'Aperturas', grupos_musculares: ['pectoral'] },
  { nombre: 'Curl de bíceps', grupos_musculares: ['biceps'] },
  { nombre: 'Remo', grupos_musculares: ['espalda', 'biceps'] },
  { nombre: 'Curl femoral', grupos_musculares: ['isquiotibiales'] },
];
const R = (nombre, ...ejs) => ({ nombre, sesiones: [{ ejercicios: ejs.map(([n, series]) => ({ nombre: n, series })) }] });

check(nivelDeRutina(0) === 'principiante' && nivelDeRutina(1) === 'principiante' && nivelDeRutina(2) === 'intermedio' && nivelDeRutina(3) === 'avanzado' && nivelDeRutina(4) === 'avanzado', 'el nivel de una rutina, por el mínimo que pide');
const filas = informeCatalogo({
  catalogo: [R('Suave', ['Press banca', 3], ['Remo', 3], ['Curl de bíceps', 3]), R('Mucha', ['press banca', 6], ['Aperturas', 6], ['Curl femoral', 16], ['Sentadilla búlgara rara', 3])],
  biblioteca: BIB, rutinas: [{ nombre: 'Suave', nivel: 0 }, { nombre: 'Mucha', nivel: 1 }],
});
const m = (f, g) => f.musculos.find((x) => x.grupo === g);
check(filas.length === 2 && filas[0].nivel === 'principiante' && filas[0].nombreNivel === 'principiante' && m(filas[0], 'pectoral').n === 3 && m(filas[0], 'pectoral').estado === 'bajo' && m(filas[0], 'pectoral').rango.join() === '8,10', 'cada rutina, con sus series por músculo y el rango de su nivel');
check(m(filas[0], 'biceps').n === 3 && m(filas[0], 'biceps').total === 4.5 && m(filas[0], 'biceps').directas && m(filas[0], 'biceps').estado === 'dentro' && m(filas[0], 'triceps').estado === 'bajo', 'en los brazos se comparan las directas (y a quien empieza, lo indirecto le vale para el mínimo)');
check(filas[0].avisos.length === 0 && filas[1].avisos.join('|') === 'Pectoral: 12 series, por encima de lo habitual para ese nivel (8–10).|Isquiotibiales: 16 series. Por encima de 15 suele costar recuperarse.', 'las que se salen por arriba, con las frases de «Antes de publicar»');
check(filas[1].sinFicha.join() === 'Sentadilla búlgara rara' && m(filas[1], 'pectoral').n === 12, 'un ejercicio que no está en la biblioteca se dice aparte (y los nombres casan sin mirar mayúsculas)');
check(seSalen(filas).length === 1 && resumenInforme(filas) === '1 de 2 rutinas tiene algo que mirar: series por encima de lo habitual para su nivel, un reparto apretado, repeticiones fuera de lo habitual, descansos cortos o técnicas fuera de sitio.' && resumenInforme([filas[0]]) === 'Las 1 rutinas están dentro de lo habitual para su nivel, bien repartidas, con repeticiones y descansos habituales.' && resumenInforme([]) === 'No hay rutinas en el catálogo.', 'el resumen');
{
  const csv = csvInforme(filas).split('\n');
  check(csv[0] === 'Rutina;Nivel;Músculo;Series;Mínimo;Máximo;Cómo queda;Veces por semana;Máximo en un día' && csv.includes('Suave;principiante;Bíceps (directas);3;3;6;Dentro;1;3') && csv.includes('Mucha;principiante;Pectoral;12;8;10;Por encima;1;12') && csv.some((l) => l.startsWith('Suave;principiante;Tríceps (directas);0;')), 'y se puede descargar');
}
check(informeCatalogo({ catalogo: [R(RUTINAS[4].nombre, ['Press banca', 3])], biblioteca: BIB, rutinas: RUTINAS })[0].nivel === nivelDeRutina(RUTINAS[4].nivel), 'con el catálogo de la app, cada rutina lleva el nivel de su ficha');

console.log('El reparto de cada rutina (capítulo de distribución y frecuencia, punto 11)');
{
  check(filas[1].reparto === 'Cada músculo, 1 vez por semana; como mucho, 16 series en un día.' && filas[1].avisosReparto.some((x) => x === 'Pectoral: 12 series en «Día 1». Repartidas en dos días rinden más.') && m(filas[1], 'pectoral').dias === 1 && m(filas[1], 'pectoral').maxDia === 12,
    `veces por semana, máximo en un día y los avisos de reparto [${filas[1].reparto} · ${filas[1].avisosReparto.join(' | ')}]`);
  const S = (nombre, ...ejs) => ({ nombre, ejercicios: ejs.map((n) => ({ nombre: n, series: 3 })) });
  const ppl = { nombre: 'PPL', sesiones: [S('Empuje', 'Press banca'), S('Tirón', 'Remo', 'Peso muerto'), S('Pierna', 'Curl femoral')] };
  const n = notasEmpujeTiron(ppl);
  check(n.length === 2 && n[0] === 'Los días van en el orden empuje, tirón, pierna; el capítulo propone tirón, empuje y pierna.' && n[1] === 'El peso muerto cae en «Tirón»; el capítulo lo pone el día de pierna.', 'en las de empuje, tirón y pierna: el orden de los días y dónde cae el peso muerto');
  check(notasEmpujeTiron({ sesiones: [S('Tirón', 'Remo'), S('Empuje', 'Press banca'), S('Pierna', 'Peso muerto', 'Peso muerto rumano')] }).length === 0 && notasEmpujeTiron({ sesiones: [S('Torso', 'Press banca', 'Peso muerto'), S('Pierna', 'Curl femoral')] }).length === 0, 'si coinciden, o si no es de ese reparto, nada');
  check(seSalen([{ avisos: [], avisosReparto: ['x'] }]).length === 1 && seSalen([{ avisos: [], avisosReparto: [] }]).length === 0, 'una rutina con el reparto apretado también sale entre las que mirar');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
