// (28/12/2026) El reloj Garmin, contra la base (migración 161) y la función «garmin». b: el backend.
// En la demo se hace como que sí: nada sale de este móvil.
let demo = { conectado: false };
const DEMO = () => ({ conectado: true, estado: 'bien', desde: new Date().toISOString(), ultimo: new Date().toISOString(), enviados: 6, sin_dia: 1 });

// { conectado, estado, desde, ultimo, enviados, sin_dia }; null sin la 161 o sin ficha de atleta
export async function garminMio(b) {
  if (b.modo === 'demo') return { ...demo };
  return (await b.rpc('garmin_mio', {}).catch(() => null)) || null;
}
// { para_todos, prueba: [id], conectados: { id: { estado, ultimo } } }; null sin la 161. Solo el coach
let equipoDemo = { para_todos: false, prueba: [], conectados: {} };
export async function garminEquipo(b) {
  if (b.modo === 'demo') return equipoDemo;
  return (await b.rpc('garmin_equipo', {}).catch(() => null)) || null;
}
// Abrirlo o cerrarlo a un atleta (o a todos, con null) → lo mismo que garminEquipo
export async function garminAbrir(b, atleta, si) {
  if (b.modo !== 'demo') return b.rpc('garmin_abrir', { p_atleta: atleta, p_si: si });
  const prueba = equipoDemo.prueba.filter((x) => x !== atleta);
  equipoDemo = atleta ? { ...equipoDemo, prueba: si ? [...prueba, atleta] : prueba } : { ...equipoDemo, para_todos: si };
  return equipoDemo;
}

// Lo que contesta la función cuando algo va mal viene dentro de la respuesta: se dice eso, no «Edge Function returned…»
async function pedir(b, accion, mas = {}) {
  try { return await b.funcion('garmin', { accion, ...mas }); } catch (e) {
    const d = typeof e?.context?.json === 'function' ? await e.context.json().catch(() => null) : null;
    throw new Error(typeof d?.error === 'string' && e.context.status !== 401 && e.context.status !== 500 ? d.error : 'Ahora no se puede. Comprueba la conexión y prueba en un momento.');
  }
}
// La dirección de Garmin en la que da su permiso (vale 15 minutos y una vez); en la demo, null
export async function garminEntrar(b) {
  if (b.modo === 'demo') return null;
  const r = await pedir(b, 'conectar');
  if (!/^https:\/\/connect\.garmin\.com\//.test(r?.url || '')) throw new Error('Ahora no se puede. Prueba en un momento.');
  return r.url;
}
export async function garminQuitar(b) {
  if (b.modo === 'demo') { demo = { conectado: false }; return; }
  await pedir(b, 'desconectar');
}
// → 'bien', 'luego', 'sin_permiso' o 'caducada'
export async function garminAlDia(b, atleta = null) {
  if (b.modo === 'demo') return 'bien';
  return (await pedir(b, 'al-dia', atleta ? { atleta } : {}))?.estado || 'luego';
}
export const garminDemo = () => { demo = DEMO(); };
