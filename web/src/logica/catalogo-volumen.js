// (4/12/2026, capítulo de volumen, punto 11) Las rutinas del catálogo de FBE Esencial, músculo a músculo, frente a los
// rangos de series del nivel al que va dirigida cada una. Un informe para el coach: la app no cambia ninguna rutina.
// Lógica pura (test/catalogo-volumen.test.mjs).
import { avisosTecnicas } from './tecnicas.js';
import { NOMBRE_GRUPO, SUELO_DESCANSO, tipoDescanso, mmss } from './calculos.js';
import { pautadoPorGrupo, rangoNivel, valorDeRango, estadoMusculo, SOLO_DIRECTAS, NOMBRE_NIVEL_VOLUMEN } from './volumen.js';
import { avisosVolumen } from './volumen-editor.js';
import { repartoPautado, resumenReparto, textoRepartoCoach, avisosReparto } from './reparto.js';
import { repartoRepeticiones, textoRepartoReps, avisosRepartoReps } from './reps-coach.js';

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
  // (capítulo de carga y repeticiones, punto 11) las de fuerza (solo para fuerza en su ficha) se miran con el reparto de fuerza
  const fuerzaPor = new Map((rutinas || []).map((r) => [r.nombre, Array.isArray(r.para) && r.para.length > 0 && r.para.every((x) => x === 'fuerza')]));
  return (catalogo || []).map((r) => {
    const nivel = nivelDeRutina(nivelPor.get(r.nombre) ?? 2);
    const ejercicios = {}, pautas = [], sinFicha = [];
    for (const s of r.sesiones || []) for (const x of s.ejercicios || []) {
      const e = porNombre.get(clave(x.nombre));
      if (!e) { if (x.nombre && !sinFicha.includes(x.nombre)) sinFicha.push(x.nombre); continue; }
      ejercicios[clave(x.nombre)] = e;
      pautas.push({ ejercicio_id: clave(x.nombre), series: x.series, reps_min: x.reps_min ?? null, reps_max: x.reps_max ?? null });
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
    // (capítulo de carga y repeticiones, punto 11) qué parte de sus series va de 1 a 5, de 6 a 15 y de más de 15, y si encaja
    const fuerza = !!fuerzaPor.get(r.nombre);
    const reps = repartoRepeticiones({ pautas, ejercicios });
    // (belleza 8.38) repsPct: la misma cuenta, para pintar su barra de tres tramos
    return { nombre: r.nombre, nivel, nombreNivel: NOMBRE_NIVEL_VOLUMEN[nivel], sinFicha, musculos, fuerza, reps: textoRepartoReps(reps), repsPct: reps ? reps.pct : null,
      avisosReps: avisosRepartoReps(reps, { fuerza }).map((a) => a.texto.replace('Perfil Fuerza', 'Rutina de fuerza')),
      // (capítulo de descansos, punto 15) descansos por debajo del suelo de su tipo y superseries con dos del mismo músculo
      descansos: descansosRutina(r, porNombre),
      // (capítulo de técnicas avanzadas, punto 16) técnicas en básicos con barra y dos para el mismo músculo en una sesión
      tecnicas: tecnicasRutina(r, porNombre), avisos: avisosVolumen({ pautas, ejercicios, nivel }).map((a) => a.texto.replace('para su nivel', 'para ese nivel')),
      reparto: textoRepartoCoach(resumenReparto(rep)), avisosReparto: avisosReparto({ sesiones, pautas: porSesion, ejercicios: ejsTodos }).map((a) => a.texto), notas: notasEmpujeTiron(r) };
  });
}
// (4/12/2026, capítulo de descansos entre series, punto 15) Los descansos de una rutina: los que quedan por debajo del suelo
// de su tipo (1:00 los pequeños, 1:30 los de varios músculos, 2:00 los grandes con barra; no en superseries, que descansan
// al acabar la vuelta) y las superseries con dos ejercicios del mismo músculo principal → [frase]
export function descansosRutina(r, porNombre = new Map()) {
  const out = [];
  for (const s of r?.sesiones || []) {
    const grupos = {};
    for (const x of s.ejercicios || []) {
      const e = porNombre.get(clave(x.nombre));
      if (!e || x.por_tiempo || e.por_tiempo) continue;
      if (x.superserie) { (grupos[x.superserie] ||= []).push({ x, e }); continue; }
      const d = Number(x.descanso_seg), suelo = SUELO_DESCANSO[tipoDescanso(e)];
      if (d > 0 && d < suelo) { const t = `${x.nombre}: ${mmss(d)} de descanso, por debajo de ${mmss(suelo)}.`; if (!out.includes(t)) out.push(t); }
    }
    for (const g of Object.values(grupos)) {
      const por = {};
      for (const { x, e } of g) { const m = (e.grupos_musculares || [])[0]; if (m) (por[m] ||= []).push(x.nombre); }
      for (const [m, ns] of Object.entries(por)) if (ns.length > 1) { const t = `Superserie con dos ejercicios de ${String(NOMBRE_GRUPO[m] || m).toLowerCase()}: ${ns.slice(0, 2).map((n) => n.toLowerCase()).join(' y ')}.`; if (!out.includes(t)) out.push(t); }
    }
  }
  return out;
}
// (4/12/2026, capítulo de técnicas avanzadas, punto 16) Las técnicas de una rutina (la de la última serie que nombra su nota;
// el catálogo la da desde la 125), con las reglas de «Antes de publicar»: ninguna en un básico con barra y una por músculo y
// sesión → [frase]
export function tecnicasRutina(r, porNombre = new Map()) {
  const sesiones = (r?.sesiones || []).map((s, i) => ({ id: `s${i}`, nombre: s.nombre || `Día ${i + 1}` }));
  const pautas = {}, ejercicios = {};
  (r?.sesiones || []).forEach((s, i) => {
    pautas[`s${i}`] = (s.ejercicios || []).filter((x) => x.tecnica && porNombre.get(clave(x.nombre))).map((x) => {
      ejercicios[clave(x.nombre)] = porNombre.get(clave(x.nombre));
      return { ejercicio_id: clave(x.nombre), notas_coach: `Técnica (última serie): ${String(x.tecnica).trim()}.` };
    });
  });
  const nombresGrupo = Object.fromEntries(Object.entries(NOMBRE_GRUPO).map(([k, v]) => [k, v]));
  return [...new Set(avisosTecnicas({ sesiones, pautas, ejercicios, nombresGrupo }).map((a) => (a.sesion ? `${a.sesion}: ${a.texto}` : a.texto)))];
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
export const seSalen = (filas = []) => (filas || []).filter((f) => f.avisos.length > 0 || (f.avisosReparto || []).length > 0 || (f.avisosReps || []).length > 0 || (f.descansos || []).length > 0 || (f.tecnicas || []).length > 0);
export const tituloInforme = 'Series por músculo de cada rutina';
export function resumenInforme(filas = []) {
  const n = seSalen(filas).length, m = (filas || []).length;
  if (!m) return 'No hay rutinas en el catálogo.';
  return n ? `${n} de ${m} ${m === 1 ? 'rutina' : 'rutinas'} ${n === 1 ? 'tiene' : 'tienen'} algo que mirar: series por encima de lo habitual para su nivel, un reparto apretado, repeticiones fuera de lo habitual, descansos cortos o técnicas fuera de sitio.` : `Las ${m} rutinas están dentro de lo habitual para su nivel, bien repartidas, con repeticiones y descansos habituales.`;
}
const celda = (s) => (/[";\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
// Para descargarlo: una fila por rutina y músculo (separado por punto y coma, como abre Excel en español)
export function csvInforme(filas = []) {
  const out = [['Rutina', 'Nivel', 'Músculo', 'Series', 'Mínimo', 'Máximo', 'Cómo queda', 'Veces por semana', 'Máximo en un día'].join(';')];
  const TXT = { bajo: 'Por debajo', dentro: 'Dentro', alto: 'Por encima' };
  for (const f of filas || []) for (const m of f.musculos) out.push([f.nombre, f.nombreNivel, `${m.nombre}${m.directas ? ' (directas)' : ''}`, String(m.n).replace('.', ','), m.rango[0], m.rango[1], TXT[m.estado], m.dias, String(m.maxDia).replace('.', ',')].map(celda).join(';'));
  return out.join('\n');
}
