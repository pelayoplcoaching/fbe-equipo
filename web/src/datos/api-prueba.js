// (27/12/2026, «Preparar una fecha») De qué es la fecha clave de cada atleta, sus intentos y sus marcas (plan_pruebas, migración 159; sin
// ella, en este aparato) y crear su camino en el plan del año (126). Solo el coach. Fuera del arranque.
import { pruebaLimpia, choques, marcasRecientes } from '../logica/preparar-fecha.js';
import { guardarFase, quitarFase, ponerClave } from './api-plan.js';
import { hay159 } from './api-revision-grupo.js';

const AQUI = (id) => `fbe-prueba:${id}`;
const leerAqui = (id) => { try { return JSON.parse(localStorage.getItem(AQUI(id)) || 'null'); } catch { return null; } };
export async function leerPrueba(b, atletaId) {
  if (!atletaId) return null;
  if (!(await hay159(b))) return pruebaLimpia(leerAqui(atletaId));
  const [x] = await b.select('plan_pruebas', { eq: { atleta_id: atletaId } });
  return pruebaLimpia(x?.prueba || leerAqui(atletaId));
}
// prueba: null la quita
export async function guardarPrueba(b, atletaId, prueba) {
  const p = prueba ? pruebaLimpia(prueba) : null;
  const con = await hay159(b);
  try { if (p && !con) localStorage.setItem(AQUI(atletaId), JSON.stringify(p)); else localStorage.removeItem(AQUI(atletaId)); } catch { /* */ }
  if (!con) return p;
  if (!p) await b.delete('plan_pruebas', { eq: { atleta_id: atletaId } });
  else await b.upsert('plan_pruebas', [{ atleta_id: atletaId, prueba: p }], 'atleta_id');
  return p;
}
// Crea el camino: acorta o cambia lo que ya tenía en esas fechas, pone la fecha clave y apunta de qué es (con lo que ya tuviera si es del mismo tipo)
export async function crearCamino(b, atletaId, { tipo, fecha, que, camino, fases = [], prueba = null }) {
  const c = choques(fases, camino.fases);
  for (const x of c.acortar) await guardarFase(b, atletaId, { ...x.fase, hasta: x.hasta });
  for (const f of c.quitar) await quitarFase(b, f.id);
  for (const f of camino.fases) await guardarFase(b, atletaId, f);
  await ponerClave(b, atletaId, { fecha, que });
  return guardarPrueba(b, atletaId, prueba?.tipo === tipo ? prueba : { tipo, ...(prueba?.sexo ? { sexo: prueba.sexo } : {}) });
}
export async function basicosDe(api, atletaId, hoy) { return marcasRecientes(await api.historial(atletaId), hoy); }
