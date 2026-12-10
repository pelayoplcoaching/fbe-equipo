import { fechaMadrid, sumarDias } from '../logica/fechas.js';
import { cardioHechoDe, esVigoroso } from '../logica/cardio.js';
// Protocolos FBE (migración 115): lo de cada botón. Va aparte de datos/api.js, que se carga al abrir la app: lo piden la
// pantalla de Protocolos, la tarjeta de Hoy y la ficha del coach. Sin la 115 en la base, leer devuelve null y lo demás lo dice.
export const AVISO_115 = 'Esto aún no está disponible: falta poner al día la base (migración 115)';
const esFalta115 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /protocolos?_(de|activar|quitar|hecho|115|pausar|dias|nota|equipo|117)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883/i.test(m);
};
export const falta115 = (e) => { if (esFalta115(e)) throw new Error(`${AVISO_115} (supabase/migraciones/115_protocolos.sql).`); throw e; };

// ¿Está la 115? (para la versión de la política; cualquiera con sesión puede preguntarlo)
export const hay115 = (b) => b.rpc('protocolos_115', {}).then((r) => r === true).catch(() => false);

// { protocolos, hechos } del atleta (atleta null: los suyos; el coach pasa el del atleta). null sin la 115
// (8/12/2026) plan: el id del atleta para sumar a «Cardio en tres tiempos» el cardio de su plan (los días con una sesión
// hecha que lleva cardio), como marcas suyas con plan: true (no se desmarcan a mano). Solo si lo tiene activado
export async function leerProtocolos(b, { atleta = null, desde = null, todos = false, plan = null } = {}) {
  let r;
  try { r = (await b.rpc('protocolos_de', { p_atleta: atleta, p_desde: desde, p_todos: todos })) || { protocolos: [], hechos: [] }; } catch (e) { if (esFalta115(e)) return null; throw e; }
  return plan ? conFuerzaDeHoy(b, await conCardioDelPlan(b, r, plan, desde), plan) : r;
}
// Las sesiones hechas de sus bloques (sin plantillas ni cancelados) que cumplen `filtro`; [] si no tiene o no se puede leer
async function sesionesHechas(b, atleta, filtro, cols) {
  const bloques = await b.select('bloques', { eq: { atleta_id: atleta, es_plantilla: false }, cols: 'id,estado' });
  const vivos = (bloques || []).filter((x) => x.estado !== 'cancelado').map((x) => x.id);
  if (!vivos.length) return [];
  const semanas = await b.select('semanas', { in: { bloque_id: vivos }, cols: 'id' });
  const ids = (semanas || []).map((w) => w.id);
  if (!ids.length) return [];
  return (await b.select('sesiones', { in: { semana_id: ids }, eq: { completada: true, ...filtro.eq }, ...(filtro.gte ? { gte: filtro.gte } : {}), cols })) || [];
}
// (9/12/2026) Con «Agua fría a propósito» activado: si hoy ya hay una sesión de fuerza hecha (fuerzaHoy: true), la ficha y
// la tarjeta de Hoy lo avisan (el frío justo después de la fuerza frena el músculo). Si no se puede leer, lo de siempre
export async function conFuerzaDeHoy(b, datos, atleta) {
  if (!datos || !atleta || !(datos.protocolos || []).some((p) => p.protocolo === 'frio' && p.activo !== false)) return datos;
  try {
    const ses = await sesionesHechas(b, atleta, { eq: { fecha_realizada: fechaMadrid() } }, 'id,tipo,fecha_realizada');
    return ses.some((s) => (s.tipo || 'fuerza') === 'fuerza') ? { ...datos, fuerzaHoy: true } : datos;
  } catch { return datos; }
}
// El cardio del plan: de sus bloques, las sesiones hechas desde `desde` (o las 5 últimas semanas) con cardio apuntado.
// Si no se puede leer, lo de siempre
export async function conCardioDelPlan(b, datos, atleta, desde = null) {
  if (!datos || !atleta || !(datos.protocolos || []).some((p) => p.protocolo === 'cardio' && p.activo !== false)) return datos;
  try {
    const ini = desde || sumarDias(fechaMadrid(), -35);
    const bloques = await b.select('bloques', { eq: { atleta_id: atleta, es_plantilla: false }, cols: 'id,estado' });
    const vivos = (bloques || []).filter((x) => x.estado !== 'cancelado').map((x) => x.id);
    if (!vivos.length) return datos;
    const semanas = await b.select('semanas', { in: { bloque_id: vivos }, cols: 'id' });
    const ids = (semanas || []).map((w) => w.id);
    if (!ids.length) return datos;
    const ses = await b.select('sesiones', { in: { semana_id: ids }, eq: { completada: true }, gte: { fecha_realizada: ini }, cols: 'id,tipo,completada,fecha_realizada,cardio,cardio_hecho,duracion_min,rpe_sesion' });
    const ya = new Set((datos.hechos || []).filter((h) => h.protocolo === 'cardio').map((h) => h.fecha));
    const extra = [];
    for (const s of ses || []) {
      const c = cardioHechoDe(s);
      if (!c || !(Number(c.minutos) > 0) || !s.fecha_realizada || ya.has(s.fecha_realizada)) continue;
      ya.add(s.fecha_realizada);
      extra.push({ protocolo: 'cardio', fecha: s.fecha_realizada, plan: true, minutos: Math.round(Number(c.minutos)), tipo: esVigoroso(s) ? 'intensa' : 'media' });
    }
    return extra.length ? { ...datos, hechos: [...(datos.hechos || []), ...extra].sort((x, y) => x.fecha.localeCompare(y.fecha) || x.protocolo.localeCompare(y.protocolo)) } : datos;
  } catch { return datos; }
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

// (117) Pausarlo, qué días le llega el recordatorio, la nota de un día y el equipo para el coach: solo con la 117
export const AVISO_117 = 'Esto aún no está disponible: falta poner al día la base (migración 117)';
const falta117 = (e) => { if (esFalta115(e)) throw new Error(`${AVISO_117} (supabase/migraciones/117_protocolos_pausa_dias_nota.sql).`); throw e; };
export const hay117 = (b) => b.rpc('protocolos_117', {}).then((r) => r === true).catch(() => false);
export const pausarProtocolo = (b, id, hasta = null) => b.rpc('protocolo_pausar', { p_protocolo: id, p_hasta: hasta }).catch(falta117);
export const diasProtocolo = (b, id, dias = null) => b.rpc('protocolo_dias', { p_protocolo: id, p_dias: dias }).catch(falta117);
export const notaProtocolo = (b, id, fecha, nota) => b.rpc('protocolo_nota', { p_protocolo: id, p_fecha: fecha, p_nota: nota || null }).catch(falta117);

// (128) El tipo y los minutos del cardio de un día (lo marca si no lo estaba): solo con la 128
export const AVISO_128 = 'Esto aún no está disponible: falta poner al día la base (migración 128)';
const falta128 = (e) => { if (esFalta115(e) || /protocolo_cardio|protocolos_128/.test(`${e?.message || ''}`)) throw new Error(`${AVISO_128} (supabase/migraciones/128_protocolos_cardio.sql).`); throw e; };
export const hay128 = (b) => b.rpc('protocolos_128', {}).then((r) => r === true).catch(() => false);
export const cardioProtocolo = (b, fecha, tipo, minutos) => b.rpc('protocolo_cardio', { p_protocolo: 'cardio', p_fecha: fecha, p_tipo: tipo || null, p_minutos: tipo ? Math.round(Number(minutos)) : null }).catch(falta128);
// [{ atleta_id, nombre, protocolos, hechos }] del equipo (solo el coach); null sin la 117
export async function leerEquipoProtocolos(b) {
  try { return (await b.rpc('protocolos_equipo', {})) || []; } catch (e) { if (esFalta115(e)) return null; throw e; }
}
