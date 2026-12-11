// (Widgets, 11/12/2026) «A quién escribir» para el widget del coach, sin tener que abrir esa pantalla: lo mismo que calcula
// RadarContacto al abrirse (sus datos, tus ajustes de la base o de este móvil, sin filas abiertas ni récords), y las tres
// primeras de hoy. Se pide aparte y solo en la app de iPhone (CoachApp, al entrar).
import { contactosPorAtleta, programadosPorAtleta, radar, leerLocal, limpiarAjustesRadar, objetivoDe, juntarLocal } from '../../logica/radar/index.js';
import { datosRadar } from '../../datos/radar.js';
import { fechaMadrid } from '../../logica/fechas.js';

const almacen = () => { try { return window.localStorage; } catch { return null; } };

// Lo de salud va sin detalles (es la pantalla de inicio del coach)
export const filaWidget = (f) => ({ atleta_id: f.atleta_id, nombre: f.nombre, motivo: f.motivo?.grupo === 'salud' ? 'molestias en el check-in' : (f.motivo?.etiqueta || f.porque || '') });

export async function filasHoyRadar({ api, backend, perfil }) {
  const hoy = fechaMadrid();
  const datos = await datosRadar({ api, backend }, { hoy });
  if (!datos) return null;
  const local = leerLocal(almacen(), perfil?.id, hoy);
  const aj = (await Promise.resolve(api.radarAjustes?.()).catch(() => null)) || limpiarAjustesRadar({}, hoy);
  const todos = [...(datos.comentarios || [])];
  const junto = juntarLocal(local, aj);
  const contactos = contactosPorAtleta(todos, { hoy, fuera: junto.fuera });
  const extra = {};
  for (const [id, e] of Object.entries(datos.extra || {})) extra[id] = { ...e, pendientes: e.pendientes || [], objetivo: null, enlace: aj.enlace, mesCifras: null, bloqueCifras: null };
  const r = radar({ resumenes: datos.resumenes, contactos, sesiones: datos.sesiones, checkins: datos.checkins, records: {}, pospuestos: junto.pospuestos, hoy, extra,
    programados: programadosPorAtleta(todos), objetivoDe: (id) => objetivoDe(aj, id), extraOtros: datos.otros || {}, reenganche: aj.reenganche });
  return r.filas.filter((f) => f.grupo === 'hoy').slice(0, 3).map(filaWidget);
}
