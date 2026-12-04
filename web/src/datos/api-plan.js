// (4/12/2026, capítulo de periodización, entrega 3, migración 126) El plan del año de FBE Equipo: sus fases, su fecha clave
// y la fase de cada bloque. Lo escribe el coach; el atleta ve sus fases (sin las notas) y su fecha clave con
// plan_anual_mio(). Sin la 126, no hay plan: todo devuelve null y la app sigue como siempre.
import { fasesDePlan, ordenar } from '../logica/plan-anual.js';

const hay = new WeakMap();
const falta126 = (e) => /plan_fases|plan_fecha_clave|plan_anual_mio|fase_id|PGRST202|PGRST204|PGRST205|42883|42P01|42703/.test(`${e?.message || ''} ${e?.code || ''}`);
export async function hay126(b) {
  if (hay.has(b)) return hay.get(b);
  let si;
  try { await b.select('plan_fecha_clave', { cols: 'atleta_id', limit: 1 }); si = true; } catch (e) { si = !falta126(e); }
  hay.set(b, si);
  return si;
}

// (coach) → null (sin la 126) | { fases (ordenadas, con sus notas), clave: { fecha, que } | null }
export async function planDe(b, atletaId) {
  if (!atletaId || !(await hay126(b))) return null;
  const [fases, claves] = await Promise.all([
    b.select('plan_fases', { eq: { atleta_id: atletaId } }),
    b.select('plan_fecha_clave', { eq: { atleta_id: atletaId } }),
  ]);
  const c = claves[0] || null;
  return { fases: ordenar(fases), clave: c ? { fecha: String(c.fecha).slice(0, 10), que: c.que } : null };
}
// (atleta) → null (sin la 126, o sin nada puesto) | { fases (sin notas), clave }
export async function miPlan(b) {
  try {
    const r = await b.rpc('plan_anual_mio', {});
    if (!r || (!(r.fases || []).length && !r.clave)) return null;
    return { fases: ordenar(r.fases || []), clave: r.clave ? { fecha: String(r.clave.fecha).slice(0, 10), que: r.clave.que } : null };
  } catch (e) { if (falta126(e)) return null; throw e; }
}

const limpia = (f) => ({ tipo: f.tipo, nombre: String(f.nombre || '').trim(), desde: String(f.desde).slice(0, 10), hasta: String(f.hasta).slice(0, 10), nota: f.nota ? String(f.nota).trim() || null : null });
export async function guardarFase(b, atletaId, fase) {
  if (fase.id) return (await b.update('plan_fases', limpia(fase), { eq: { id: fase.id } }))[0] || null;
  return (await b.insert('plan_fases', [{ atleta_id: atletaId, ...limpia(fase) }]))[0] || null;
}
export async function quitarFase(b, id) { await b.delete('plan_fases', { eq: { id } }); return true; }
// clave: { fecha, que } | null (la quita)
export async function ponerClave(b, atletaId, clave) {
  if (!clave) { await b.delete('plan_fecha_clave', { eq: { atleta_id: atletaId } }); return null; }
  return (await b.upsert('plan_fecha_clave', [{ atleta_id: atletaId, fecha: clave.fecha, que: String(clave.que).trim() }], 'atleta_id'))[0] || null;
}
// (9) Empezar con uno de los siete planes: crea sus fases (y la fecha clave, si la hay) → las fases creadas
export async function aplicarPlan(b, atletaId, plan, { desde = null, clave = null } = {}) {
  const fs = fasesDePlan(plan, { desde, clave: clave?.fecha || null });
  if (!fs.length) return [];
  if (plan.clave != null && clave?.fecha) await ponerClave(b, atletaId, clave);
  return b.insert('plan_fases', fs.map((f) => ({ atleta_id: atletaId, ...limpia(f) })));
}
// Colgar un bloque de una fase (o descolgarlo, con null)
export async function colgarBloque(b, bloqueId, faseId) {
  return (await b.update('bloques', { fase_id: faseId || null }, { eq: { id: bloqueId } }))[0] || null;
}
