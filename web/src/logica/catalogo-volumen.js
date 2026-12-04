// (4/12/2026, capítulo de volumen, punto 11) Las rutinas del catálogo de FBE Esencial, músculo a músculo, frente a los
// rangos de series del nivel al que va dirigida cada una. Un informe para el coach: la app no cambia ninguna rutina.
// Lógica pura (test/catalogo-volumen.test.mjs).
import { NOMBRE_GRUPO } from './calculos.js';
import { pautadoPorGrupo, rangoNivel, valorDeRango, estadoMusculo, SOLO_DIRECTAS, NOMBRE_NIVEL_VOLUMEN } from './volumen.js';
import { avisosVolumen } from './volumen-editor.js';
import { repartoPautado, resumenReparto, textoRepartoCoach, avisosReparto } from './reparto.js';

// El nivel de una rutina para sus rangos, por el nivel mínimo que pide en el catálogo (0 a 4): hasta un año entrenando,
// principiante; de uno a tres, intermedio; más, avanzado
export const nivelDeRutina = (n) => (Number(n) <= 1 ? 'principiante' : Number(n) === 2 ? 'intermedio' : 'avanzado');
const clave = (s) => String(s || '').trim().toLocaleLowerCase('es');

// catalogo: lo de esencial_catalogo() ([{ nombre, sesiones: [{ ejercicios: [{ nombre, series }] }] }]); biblioteca: los
// ejercicios ([{ nombre, grupos_musculares }]); rutinas: las del catálogo de la app ([{ nombre, nivel }])
// → [{ nombre, nivel, nombreNivel, sinFicha: [ejercicios que no están en la biblioteca], musculos: [{ grupo, nombre, n (lo
//      que se compara: en brazos, las directas), total, rango, estado: 'bajo' | 'dentro' | 'alto' }], avisos: [frase] }]
export function informeCatalogo({ catalogo = [], biblioteca = [], rutinas = [] } = {}) {
  const porNombre = new Map((biblioteca || []).map((e) => [clave(e.nombre), e]));
  const nivelPor = new Map((rutinas || []).map((r) => [r.nombre, r.nivel]));
  return (catalogo || []).map((r) => {
    const nivel = nivelDeRutina(nivelPor.get(r.nombre) ?? 2);
    const ejercicios = {}, pautas = [], sinFicha = [];
    for (const s of r.sesiones || []) for (const x of s.ejercicios || []) {
      const e = porNombre.get(clave(x.nombre));
      if (!e) { if (x.nombre && !sinFicha.includes(x.nombre)) sinFicha.push(x.nombre); continue; }
      ejercicios[clave(x.nombre)] = e;
      pautas.push({ ejercicio_id: clave(x.nombre), series: x.series });
    }
    // (4/12/2026, capítulo de distribución y frecuencia, punto 11) el reparto: veces por semana y máximo en un día de cada
    // músculo, las sesiones seguidas que cargan lo mismo y, en las de empuje, tirón y pierna, el orden de los días y dónde
    // cae el peso muerto
    const sesiones = (r.sesiones || []).map((s, i) => ({ id: `s${i}`, nombre: s.nombre || `Día ${i + 1}` }));
    const porSesion = Object.fromEntries((r.sesiones || []).map((s, i) => [`s${i}`, (s.ejercicios || []).filter((x) => porNombre.get(clave(x.nombre))).map((x) => ({ ejercicio_id: clave(x.nombre), series: x.series }))]));
    const ejsTodos = Object.fromEntries([...porNombre.entries()]);
    const rep = repartoPautado({ sesiones, pautas: porSesion, ejercicios: ejsTodos });
    const pg = pautadoPorGrupo(pautas, ejercicios);
    const musculos = Object.keys(NOMBRE_GRUPO).filter((g) => pg[g]).map((g) => {
      const rango = rangoNivel(g, nivel);
      return { grupo: g, nombre: NOMBRE_GRUPO[g], n: valorDeRango(g, pg[g]), total: pg[g].total, directas: SOLO_DIRECTAS.includes(g), rango, estado: estadoMusculo(g, pg[g], rango, nivel),
        dias: rep.musculos[g]?.dias ?? 0, maxDia: rep.musculos[g]?.max ?? 0 };
    });
    return { nombre: r.nombre, nivel, nombreNivel: NOMBRE_NIVEL_VOLUMEN[nivel], sinFicha, musculos, avisos: avisosVolumen({ pautas, ejercicios, nivel }).map((a) => a.texto.replace('para su nivel', 'para ese nivel')),
      reparto: textoRepartoCoach(resumenReparto(rep)), avisosReparto: avisosReparto({ sesiones, pautas: porSesion, ejercicios: ejsTodos }).map((a) => a.texto), notas: notasEmpujeTiron(r) };
  });
}
// Las de empuje, tirón y pierna: el orden de los días (tirón, empuje, pierna: así el tirón no llega con la espalda cargada
// del peso muerto) y dónde cae el peso muerto (en pierna). Solo se dice lo que no coincide; en las demás rutinas, nada
const sinTilde = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function notasEmpujeTiron(r) {
  const ss = (r?.sesiones || []).map((s) => ({ nombre: s.nombre || '', n: sinTilde(s.nombre), ejercicios: (s.ejercicios || []).map((x) => sinTilde(x.nombre)) }));
  const tipo = (s) => (/empuje/.test(s.n) ? 'empuje' : /tiron/.test(s.n) ? 'tiron' : /pierna/.test(s.n) ? 'pierna' : null);
  const tipos = ss.map(tipo);
  if (!['empuje', 'tiron', 'pierna'].every((k) => tipos.includes(k))) return [];
  const out = [];
  const orden = ['empuje', 'tiron', 'pierna'].map((k) => [k, tipos.indexOf(k)]).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  const NOMBRE = { empuje: 'empuje', tiron: 'tirón', pierna: 'pierna' };
  if (orden.join() !== 'tiron,empuje,pierna') out.push(`Los días van en el orden ${orden.map((k) => NOMBRE[k]).join(', ')}; el capítulo propone tirón, empuje y pierna.`);
  const conPM = ss.filter((s) => s.ejercicios.some((e) => /^peso muerto( convencional| con barra)?$/.test(e) || /^peso muerto (sumo|con barra hexagonal)/.test(e)));
  const fuera = conPM.filter((s) => tipo(s) !== 'pierna');
  if (fuera.length) out.push(`El peso muerto cae en «${fuera[0].nombre}»; el capítulo lo pone el día de pierna.`);
  return out;
}
export const seSalen = (filas = []) => (filas || []).filter((f) => f.avisos.length > 0 || (f.avisosReparto || []).length > 0);
export const tituloInforme = 'Series por músculo de cada rutina';
export function resumenInforme(filas = []) {
  const n = seSalen(filas).length, m = (filas || []).length;
  if (!m) return 'No hay rutinas en el catálogo.';
  return n ? `${n} de ${m} ${m === 1 ? 'rutina' : 'rutinas'} ${n === 1 ? 'tiene' : 'tienen'} algo que mirar: series por encima de lo habitual para su nivel o un reparto apretado.` : `Las ${m} rutinas están dentro de lo habitual para su nivel y bien repartidas.`;
}
const celda = (s) => (/[";\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
// Para descargarlo: una fila por rutina y músculo (separado por punto y coma, como abre Excel en español)
export function csvInforme(filas = []) {
  const out = [['Rutina', 'Nivel', 'Músculo', 'Series', 'Mínimo', 'Máximo', 'Cómo queda', 'Veces por semana', 'Máximo en un día'].join(';')];
  const TXT = { bajo: 'Por debajo', dentro: 'Dentro', alto: 'Por encima' };
  for (const f of filas || []) for (const m of f.musculos) out.push([f.nombre, f.nombreNivel, `${m.nombre}${m.directas ? ' (directas)' : ''}`, String(m.n).replace('.', ','), m.rango[0], m.rango[1], TXT[m.estado], m.dias, String(m.maxDia).replace('.', ',')].map(celda).join(';'));
  return out.join('\n');
}
