// «Tu semana base» (8/12/2026; logica/semana-base.js la cuenta): lo que hay que leer para una semana de un atleta. Va
// aparte de datos/api.js (que se carga al abrir la app): lo piden la sección Movimiento de Protocolos, la línea de los
// lunes en Hoy y la ficha del coach. Sin migración: sus sesiones (y el cardio que apunta), sus hábitos, sus protocolos de
// fuerza, cardio y movilidad (8/12/2026) y, solo si hay permiso de datos de salud (salud = true), los pasos de Salud.
import { sumarDias, lunesDe } from '../logica/fechas.js';
import { semanaBase } from '../logica/semana-base.js';

// La edad (para la meta de pasos), del cuestionario inicial: «AAAA-MM-DD» → años, o null
export function edadDe(nacimiento, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(nacimiento || '')) || !hoy) return null;
  const [a, m, d] = nacimiento.split('-').map(Number);
  const [ha, hm, hd] = hoy.split('-').map(Number);
  const e = ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
  return e >= 0 && e < 120 ? e : null;
}

const COLS_SESION = 'id,semana_id,tipo,completada,fecha_realizada,cardio,cardio_hecho,duracion_min,rpe_sesion';
const callar = (p) => p.catch(() => []);

// b: el backend; api: el de datos/api.js (para hábitos, Salud y el cuestionario, con sus mismas reglas)
// → la semana base (logica/semana-base.js) o null si no se puede leer
export async function leerSemanaBase(b, api, { atleta, lunes, hoy, salud = false }) {
  if (!atleta || !lunes) return null;
  const fin = sumarDias(lunes, 6);
  const [bloques, atletaFila, habitos, registros, cuest, saludDias, protos] = await Promise.all([
    callar(b.select('bloques', { eq: { atleta_id: atleta, es_plantilla: false }, cols: 'id,estado' })),
    callar(b.select('atletas', { eq: { id: atleta }, limit: 1 })),
    api?.habitos ? api.habitos(atleta).catch(() => []) : [],
    api?.registrosHabitos ? api.registrosHabitos(atleta, lunes, fin).catch(() => []) : [],
    api?.cuestionario ? api.cuestionario(atleta).catch(() => null) : null,
    salud && api?.saludDiaria ? api.saludDiaria(atleta, lunes, fin).catch(() => null) : null,
    // (8/12/2026) lo de sus protocolos de fuerza, cardio y movilidad (sin la 115, nada)
    b.rpc ? b.rpc('protocolos_de', { p_atleta: atleta, p_desde: lunes, p_todos: false }).catch(() => null) : null,
  ]);
  const vivos = (bloques || []).filter((x) => x.estado !== 'cancelado').map((x) => x.id);
  const semanas = vivos.length ? (await callar(b.select('semanas', { in: { bloque_id: vivos }, cols: 'id,fecha_inicio,programacion' })))
    .filter((w) => w.fecha_inicio && (!w.programacion || w.programacion === 'programada')) : [];
  const ids = semanas.map((w) => w.id);
  const deEsta = semanas.filter((w) => lunesDe(w.fecha_inicio) === lunes).map((w) => w.id);
  const [hechas, previstas] = ids.length ? await Promise.all([
    callar(b.select('sesiones', { in: { semana_id: ids }, eq: { completada: true }, gte: { fecha_realizada: lunes }, lte: { fecha_realizada: fin }, cols: COLS_SESION })),
    deEsta.length ? callar(b.select('sesiones', { in: { semana_id: deEsta }, cols: COLS_SESION })) : [],
  ]) : [[], []];
  const porId = new Map([...previstas, ...hechas].map((s) => [s.id, s]));
  const diasSemana = Number(atletaFila?.[0]?.dias_semana) || null;
  return semanaBase({
    lunes, hoy, sesiones: [...porId.values()], semanas, diasSemana,
    habitos: habitos || [], registros: registros || [], salud: Array.isArray(saludDias?.dias) ? saludDias.dias : null,
    edad: edadDe(cuest?.inicial?.nacimiento, hoy), protocolos: protos || null,
  });
}
