// (9/12/2026, nutricion, tanda 5) La nutricion del equipo: cuatro consultas para todos a la vez (el coach lo ve todo),
// al abrir la hoja; no engorda la carga de la lista de atletas. Sin migraciones.
import { filaNutricion, ordenarNutricion } from '../logica/nutricion-equipo.js';
import { sumarDias } from '../logica/fechas.js';

const porAtleta = (xs = []) => { const m = {}; for (const x of xs) (m[x.atleta_id] ||= []).push(x); return m; };

// atletas: [{ atleta_id, nombre, foto }]. Devuelve sus filas ya ordenadas (logica/nutricion-equipo.js)
export async function nutricionDelEquipo(b, atletas = [], hoy) {
  const ids = atletas.map((a) => a.atleta_id);
  if (!ids.length) return [];
  const [planes, registros, pesos, cambios] = await Promise.all([
    b.select('planes_nutricion', { in: { atleta_id: ids } }),
    b.select('registros_nutricion', { in: { atleta_id: ids }, gte: { fecha: sumarDias(hoy, -13) }, cols: 'atleta_id,fecha,kcal,proteina_g,cumplido' }).catch(() => []),
    b.select('pesos', { in: { atleta_id: ids }, gte: { fecha: sumarDias(hoy, -27) }, cols: 'atleta_id,fecha' }).catch(() => []),
    b.select('recetas_atleta', { in: { atleta_id: ids }, nonulo: ['cambio_pedido_en'], cols: 'atleta_id' }).catch(() => []),
  ]);
  const P = porAtleta(planes), R = porAtleta(registros), W = porAtleta(pesos), C = porAtleta(cambios);
  return ordenarNutricion(atletas.map((a) => ({
    atleta_id: a.atleta_id, nombre: a.nombre, foto: a.foto || null,
    ...filaNutricion({ planes: P[a.atleta_id] || [], registros: R[a.atleta_id] || [], pesos: W[a.atleta_id] || [], cambios: (C[a.atleta_id] || []).length }, hoy),
  })));
}
