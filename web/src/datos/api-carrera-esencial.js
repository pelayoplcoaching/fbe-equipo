// (1.0.5, punto 9; migración 136) La carrera de FBE Esencial y la petición de un plan de carrera en FBE Equipo: lo que se
// pide a la base. Fuera del arranque: lo importan solo sus pantallas. b: el backend. Sin la 136: con136() da false y las
// pantallas no enseñan lo que no se puede hacer.
const falta = (e) => /carrera_peticiones|carrera_pedir_plan|carrera_peticion_|carrera_esencial_|carrera_136/.test(`${e?.message || ''}`)
  && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883|42703|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);
const o = (vacio) => (e) => { if (falta(e)) return vacio; throw e; };

// ¿Está la 136? true / false (null si no se sabe)
export const con136 = (b) => b.rpc('carrera_136', {}).then(() => true).catch((e) => (falta(e) ? false : null));

// ---------- FBE Esencial ----------
// plan: el de paraGuardar() (logica/carrera-esencial.js) → { semanas, inicio, fecha }
export const empezarPlan = (b, plan) => b.rpc('carrera_esencial_empezar', { p: plan });
export const dejarPlan = (b) => b.rpc('carrera_esencial_dejar', {});
// i: su sitio en la semana del plan; hecho: lo que ha corrido (limpiarSalida) → el id de la sesión apuntada
export const apuntarSalida = (b, i, hecho) => b.rpc('carrera_esencial_apuntar', { p_i: i, p_hecho: hecho });

// ---------- FBE Equipo: pedir un plan ----------
// Las suyas, las últimas primero (null sin la 136)
export const misPeticiones = (b, atletaId) => b.select('carrera_peticiones', { eq: { atleta_id: atletaId }, order: [['creada_en', 'desc']], limit: 10 }).catch(o(null));
// p: la de limpiarPeticion()
export const pedirPlan = (b, p) => b.rpc('carrera_pedir_plan', { p: { km: p.distancia_km, fecha: p.fecha, dias: p.dias, km_ahora: p.km_ahora, larga_km: p.larga_km, nivel: p.nivel, nota: p.nota } });
export const anularPeticion = (b, id) => b.rpc('carrera_peticion_anular', { p_id: id });

// ---------- el coach ----------
// Las pendientes de todos, con el nombre de cada atleta (las más antiguas primero); [] sin la 136
export async function peticionesPendientes(b) {
  try {
    const filas = await b.select('carrera_peticiones', { eq: { estado: 'pendiente' }, order: [['creada_en', 'asc']] });
    if (!filas.length) return [];
    const at = await b.select('atletas', { in: { id: [...new Set(filas.map((f) => f.atleta_id))] }, cols: 'id,nombre' });
    const nombre = Object.fromEntries(at.map((a) => [a.id, a.nombre]));
    return filas.map((f) => ({ ...f, nombre: nombre[f.atleta_id] || '' }));
  } catch (e) { if (falta(e)) return []; throw e; }
}
// La pendiente de un atleta (o null)
export const peticionDe = (b, atletaId) => b.select('carrera_peticiones', { eq: { atleta_id: atletaId, estado: 'pendiente' }, limit: 1 })
  .then((x) => x[0] || null).catch(o(null));
// estado: 'aceptada' (le enciende la carrera) o 'rechazada'; respuesta: lo que le dice (opcional)
export const resolverPeticion = (b, id, estado, respuesta = null) => b.rpc('carrera_peticion_resolver', { p_id: id, p_estado: estado, p_respuesta: respuesta || null });
