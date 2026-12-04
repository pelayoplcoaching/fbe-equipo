// (4/12/2026, capítulo de volumen, punto 11) Las rutinas del catálogo de FBE Esencial, músculo a músculo, frente a los
// rangos de series del nivel al que va dirigida cada una. Un informe para el coach: la app no cambia ninguna rutina.
// Lógica pura (test/catalogo-volumen.test.mjs).
import { NOMBRE_GRUPO } from './calculos.js';
import { pautadoPorGrupo, rangoNivel, valorDeRango, estadoMusculo, SOLO_DIRECTAS, NOMBRE_NIVEL_VOLUMEN } from './volumen.js';
import { avisosVolumen } from './volumen-editor.js';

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
    const pg = pautadoPorGrupo(pautas, ejercicios);
    const musculos = Object.keys(NOMBRE_GRUPO).filter((g) => pg[g]).map((g) => {
      const rango = rangoNivel(g, nivel);
      return { grupo: g, nombre: NOMBRE_GRUPO[g], n: valorDeRango(g, pg[g]), total: pg[g].total, directas: SOLO_DIRECTAS.includes(g), rango, estado: estadoMusculo(g, pg[g], rango, nivel) };
    });
    return { nombre: r.nombre, nivel, nombreNivel: NOMBRE_NIVEL_VOLUMEN[nivel], sinFicha, musculos, avisos: avisosVolumen({ pautas, ejercicios, nivel }).map((a) => a.texto.replace('para su nivel', 'para ese nivel')) };
  });
}
export const seSalen = (filas = []) => (filas || []).filter((f) => f.avisos.length > 0);
export const tituloInforme = 'Series por músculo de cada rutina';
export function resumenInforme(filas = []) {
  const n = seSalen(filas).length, m = (filas || []).length;
  if (!m) return 'No hay rutinas en el catálogo.';
  return n ? `${n} de ${m} ${m === 1 ? 'rutina' : 'rutinas'} ${n === 1 ? 'tiene' : 'tienen'} algún músculo por encima de lo habitual para su nivel.` : `Las ${m} rutinas están dentro de lo habitual para su nivel.`;
}
const celda = (s) => (/[";\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
// Para descargarlo: una fila por rutina y músculo (separado por punto y coma, como abre Excel en español)
export function csvInforme(filas = []) {
  const out = [['Rutina', 'Nivel', 'Músculo', 'Series', 'Mínimo', 'Máximo', 'Cómo queda'].join(';')];
  const TXT = { bajo: 'Por debajo', dentro: 'Dentro', alto: 'Por encima' };
  for (const f of filas || []) for (const m of f.musculos) out.push([f.nombre, f.nombreNivel, `${m.nombre}${m.directas ? ' (directas)' : ''}`, String(m.n).replace('.', ','), m.rango[0], m.rango[1], TXT[m.estado]].map(celda).join(';'));
  return out.join('\n');
}
