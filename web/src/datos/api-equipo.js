// FBE Equipo, cuestionario completo y «Entrenar con cabeza» (migración 119): lo de cada botón. Va aparte de datos/api.js,
// que se carga al abrir la app: lo piden la ficha del coach, Aprende y la tarjeta de Hoy. Sin la 119, lo leído es [] y
// marcar no guarda nada.
import { hoyISO } from '../logica/fechas.js';

// El peso y la cintura de partida para la ficha inicial: los del día del cuestionario (o el último de antes); sin ninguno de
// antes, el primero que tenga
export async function medidasDePartida(b, atletaId, fecha = null) {
  const hasta = fecha ? String(fecha).slice(0, 10) : hoyISO();
  const uno = async (t, extra = {}) => (await b.select(t, { eq: { atleta_id: atletaId }, lte: { fecha: hasta }, ...extra, order: [['fecha', 'desc']], limit: 1 }).catch(() => []))[0]
    || (await b.select(t, { eq: { atleta_id: atletaId }, ...extra, order: [['fecha', 'asc']], limit: 1 }).catch(() => []))[0] || null;
  const [p, m] = await Promise.all([uno('pesos'), uno('medidas', { nonulo: ['cintura_cm'] })]);
  return { peso: p ? Number(p.kg) : null, cintura: m?.cintura_cm != null ? Number(m.cintura_cm) : null };
}

// Las fichas que ha marcado como leídas (sus claves)
export async function conceptosLeidos(b, atletaId) {
  return (await b.select('conceptos_leidos', { eq: { atleta_id: atletaId }, cols: 'concepto' }).catch(() => [])).map((x) => x.concepto);
}
// Marcar (o desmarcar) una ficha
export async function marcarConcepto(b, atletaId, concepto, leido = true) {
  if (!leido) return b.delete('conceptos_leidos', { eq: { atleta_id: atletaId, concepto } });
  try {
    return await b.insert('conceptos_leidos', [{ atleta_id: atletaId, concepto }]);
  } catch (e) {
    if (/duplicate|duplicad|23505/i.test(`${e?.message || ''} ${e?.code || ''}`)) return null;   // (ya estaba)
    throw e;
  }
}

// (3/12/2026, capítulo de selección) Los movimientos básicos que le faltan a cada plantilla, mirando su primera semana:
// { bloqueId: ['tiron_h', …] } (las que no son de fuerza, o no les falta nada, con [])
export async function faltanEnPlantillas(api, b, ids = []) {
  const unicosDe = (xs) => [...new Set(xs.filter((x) => x != null))];
  const lista = unicosDe(ids);
  if (!lista.length) return {};
  const semanas = await b.select('semanas', { in: { bloque_id: lista }, cols: 'id,bloque_id,numero' });
  const primera = {};
  for (const w of semanas) if (!primera[w.bloque_id] || w.numero < primera[w.bloque_id].numero) primera[w.bloque_id] = w;
  const ws = Object.values(primera);
  const sesiones = ws.length ? await b.select('sesiones', { in: { semana_id: ws.map((w) => w.id) }, cols: 'id,semana_id' }) : [];
  const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,ejercicio_id' }) : [];
  const ejs = Object.fromEntries((await api.ejerciciosPorIds(unicosDe(pautas.map((x) => x.ejercicio_id)))).map((e) => [e.id, e]));
  const { faltanEnSemana } = await import('../logica/seleccion.js');
  const semanaDe = Object.fromEntries(sesiones.map((x) => [x.id, x.semana_id]));
  const bloqueDe = Object.fromEntries(ws.map((w) => [w.id, w.bloque_id]));
  const porBloque = {};
  for (const x of pautas) { const bl = bloqueDe[semanaDe[x.sesion_id]]; if (bl && ejs[x.ejercicio_id]) (porBloque[bl] ||= []).push(ejs[x.ejercicio_id]); }
  return Object.fromEntries(lista.map((id) => [id, faltanEnSemana(porBloque[id] || [])]));
}
