// (9/12/2026, nutricion, tanda 5) Traer a un atleta el menu de la semana de otro (solo el coach). Sin migraciones: lee los
// dos menus, sus planes y sus recetarios, asigna al de destino las recetas que no tiene y anade las comidas ya escaladas.
import { ajusteEntre, filasDeOtro, asignacionesQueFaltan } from '../logica/menu-de-otro.js';
import { sumarDias } from '../logica/fechas.js';

// Quien tiene menu esa semana: { atleta_id: cuantas comidas }
export async function menusDeLaSemana(b, lunes) {
  const filas = await b.select('menu_comidas', { gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) }, cols: 'atleta_id,fuera' });
  const n = {};
  for (const f of filas) if (!f.fuera) n[f.atleta_id] = (n[f.atleta_id] || 0) + 1;
  return n;
}

// Lo que se traeria, sin tocar nada: { filas, ajuste, faltan }
export async function prepararMenuDeOtro({ api, backend: b }, { origenId, destinoId, lunes, hoy }) {
  const [origen, destino, planesO, planesD, asigO, asigD, equipo] = await Promise.all([
    api.menuSemana(origenId, lunes), api.menuSemana(destinoId, lunes),
    api.planesNutricion(origenId).catch(() => []), api.planesNutricion(destinoId).catch(() => []),
    b.select('recetas_atleta', { eq: { atleta_id: origenId }, cols: 'receta_id,factor' }).catch(() => []),
    b.select('recetas_atleta', { eq: { atleta_id: destinoId }, cols: 'receta_id' }).catch(() => []),
    b.select('recetas', { eq: { para_todos: true }, cols: 'id' }).then((x) => x.map((r) => r.id)).catch(() => []),
  ]);
  const ajuste = ajusteEntre(planesO, planesD, hoy);
  const filas = filasDeOtro(origen, destino, lunes, ajuste.k);
  return { filas, ajuste, faltan: asignacionesQueFaltan(filas, { asignadasOrigen: asigO, asignadasDestino: asigD, delEquipo: equipo }, ajuste.k) };
}

// Traerlo: asigna las recetas que faltan (la que no se pueda, va como texto) y anade las comidas. Devuelve { n, ajuste }
export async function traerMenuDeOtro(entorno, datos) {
  const { api, backend: b } = entorno;
  const { filas, ajuste, faltan } = await prepararMenuDeOtro(entorno, datos);
  if (!filas.length) return { n: 0, ajuste };
  const sin = new Set();
  for (const f of faltan) {
    try { await api.asignarReceta(datos.destinoId, f.receta_id, f.tomas, { factor: f.factor }); } catch { sin.add(f.receta_id); }
  }
  await b.insert('menu_comidas', filas.map((f) => ({ ...f, receta_id: f.receta_id && sin.has(f.receta_id) ? null : f.receta_id, atleta_id: datos.destinoId })));
  return { n: filas.length, ajuste, asignadas: faltan.length - sin.size };
}
