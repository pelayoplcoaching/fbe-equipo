// (4/12/2026, capítulo de periodización, entrega 4, punto 4, P: 'descarga_ofrecida', apagado) La descarga ofrecida en FBE
// Esencial: con ocho semanas seguidas de trabajo normal y la luz del esfuerzo en verde las tres últimas, y nunca en su primer
// año, «Llevas 8 semanas seguidas apretando…». «Sí» apunta la semana que viene como suave (la misma nota que «Necesito una
// semana suave», migración 100) y lo contestado se recuerda en el árbol (123, clave 'periodo:descarga'). Sin la 100 o sin
// la 123, no se ofrece. Solo lee, salvo al contestar.
import { fechaMadrid } from '../logica/fechas.js';
import { CLAVE_DESCARGA, OFRECER, tocaOfrecer, trasOfrecer, semanasSeguidas, lunesSiguiente } from '../logica/periodo-esencial.js';

const MESES_DE = { ninguna: 0, menos_1: 3 };   // (como en api-esencial: lo que dijo llevar al empezar)
const d10 = (x) => String(x || '').slice(0, 10);

// → null (no toca) | { semanas, estado }
export async function ofertaDescarga(api, b, atletaId, { hoy = fechaMadrid() } = {}) {
  const A = await import('./api-arbol.js');
  if (!(await A.hay123(b))) return null;
  let suaves;
  try { suaves = (await b.select('esencial_notas', { eq: { atleta_id: atletaId, tipo: 'suave' }, cols: 'desde' })).map((x) => d10(x.desde)); } catch { return null; }
  const prog = await api.programa(atletaId);
  if (!prog?.bloque || !prog.actual) return null;
  const semanas = semanasSeguidas({ semanas: prog.semanas, sesiones: prog.sesiones, actualId: prog.actual.id, suaves });
  if (semanas < OFRECER.semanas) return null;
  const [estados, cuest, bloques, atleta] = await Promise.all([
    A.estadosArbol(b, atletaId, 'periodo'), api.cuestionario ? api.cuestionario(atletaId).catch(() => null) : null,
    b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id,fecha_inicio' }).catch(() => []),
    b.select('atletas', { eq: { id: atletaId }, cols: 'id,nivel,modalidad,volumen_objetivo' }).then((x) => x[0] || null).catch(() => null),
  ]);
  const estado = estados[CLAVE_DESCARGA] || null;
  // los meses que lleva entrenando: lo que dijo al empezar y lo que lleva de plan
  const primero = (bloques || []).map((x) => d10(x.fecha_inicio)).filter(Boolean).sort()[0] || null;
  const antes = cuest?.experiencia in MESES_DE ? MESES_DE[cuest.experiencia] : cuest?.experiencia ? 24 : null;
  const meses = antes == null ? null : antes + (primero ? Math.floor((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${primero}T12:00:00Z`)) / (7 * 864e5) / 4.35) : 0);
  if (!tocaOfrecer({ semanas, luces: ['verde', 'verde', 'verde'], mesesEntrenando: meses, estado, hoy })) return null;
  // la luz del esfuerzo de las tres semanas anteriores a esta (de la más reciente a la más antigua)
  const d = await api.bloqueCompleto(prog.bloque.id);
  const n = Number(prog.actual.numero) || 0;
  const previas = [1, 2, 3].map((k) => (d.semanas || []).find((w) => Number(w.numero) === n - k)).filter(Boolean);
  const ids = [...new Set(previas.flatMap((w) => (d.sesiones?.[w.id] || []).flatMap((s) => (d.pautas?.[s.id] || []).map((p) => p.ejercicio_id))).filter(Boolean))];
  const ejercicios = Object.fromEntries((ids.length ? await api.ejerciciosPorIds(ids).catch(() => []) : []).map((e) => [e.id, e]));
  const { lucesDeSemana } = await import('./api-luces.js');
  const luces = await Promise.all(previas.map((w) => lucesDeSemana({ api }, atletaId, d, w, ejercicios, atleta, { hoy }).then((l) => l?.luces?.esfuerzo || null).catch(() => null)));
  return tocaOfrecer({ semanas, luces, mesesEntrenando: meses, estado, hoy }) ? { semanas, estado } : null;
}

// Al contestar: «Sí» apunta la semana que viene como suave; las dos, lo contestado. → true | false (no se pudo guardar)
export async function contestarDescarga(b, atletaId, { si, estado = null, hoy = fechaMadrid() } = {}) {
  const lunes = lunesSiguiente(hoy);
  if (si) {
    const { pedirSuave } = await import('./api-esencial.js');
    const r = await pedirSuave(b, atletaId, { hoy: lunes }).catch(() => null);
    if (!r || r.falta100) return false;
  }
  const A = await import('./api-arbol.js');
  return A.guardarArbol(b, atletaId, CLAVE_DESCARGA, trasOfrecer(estado || {}, { si, hoy, lunes }));
}
