// Protocolos FBE (migración 115): lo de cada botón. Va aparte de datos/api.js, que se carga al abrir la app: lo piden la
// pantalla de Protocolos, la tarjeta de Hoy y la ficha del coach. Sin la 115 en la base, leer devuelve null y lo demás lo dice.
export const AVISO_115 = 'Esto aún no está disponible: falta poner al día la base (migración 115)';
const esFalta115 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /protocolos?_(de|activar|quitar|hecho|115)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883/i.test(m);
};
export const falta115 = (e) => { if (esFalta115(e)) throw new Error(`${AVISO_115} (supabase/migraciones/115_protocolos.sql).`); throw e; };

// ¿Está la 115? (para la versión de la política; cualquiera con sesión puede preguntarlo)
export const hay115 = (b) => b.rpc('protocolos_115', {}).then((r) => r === true).catch(() => false);

// { protocolos, hechos } del atleta (atleta null: los suyos; el coach pasa el del atleta). null sin la 115
export async function leerProtocolos(b, { atleta = null, desde = null, todos = false } = {}) {
  try { return (await b.rpc('protocolos_de', { p_atleta: atleta, p_desde: desde, p_todos: todos })) || { protocolos: [], hechos: [] }; } catch (e) { if (esFalta115(e)) return null; throw e; }
}
// p: el protocolo del catálogo; aviso: «HH:MM» o null (sin recordatorio)
// (116) el de antes de que anochezca manda p_atardecer, que solo entiende una base con la 116 (los demás, igual que antes)
export const AVISO_116 = 'Esto aún no está disponible: falta poner al día la base (migración 116)';
export function activarProtocolo(b, p, aviso) {
  const atardecer = !!p.recordatorio?.antesAtardecer;
  const args = { p_protocolo: p.id, p_nombre: p.titulo, p_hora: aviso || null, p_amanecer: !!p.recordatorio?.trasAmanecer };
  return b.rpc('protocolo_activar', atardecer ? { ...args, p_atardecer: true } : args).catch((e) => {
    if (atardecer && esFalta115(e)) throw new Error(`${AVISO_116} (supabase/migraciones/116_protocolos_atardecer.sql).`);
    return falta115(e);
  });
}
export const quitarProtocolo = (b, id) => b.rpc('protocolo_quitar', { p_protocolo: id }).catch(falta115);
export const marcarProtocolo = (b, id, hecho = true, fecha = null) => b.rpc('protocolo_hecho', { p_protocolo: id, p_fecha: fecha, p_hecho: hecho }).catch(falta115);
