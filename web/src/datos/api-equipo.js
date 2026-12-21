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
export async function faltanEnPlantillas(api, b, ids = []) { return (await resumenDePlantillas(api, b, ids)).faltan; }
// (4/12/2026, capítulo de distribución y frecuencia, punto 15) …y, con la misma lectura, el resumen del reparto de cada una
// («Cada músculo, 2 veces por semana; como mucho, 8 series en un día.»; null en las que no llevan fuerza)
// → { faltan: { bloqueId: [movimientos] }, reparto: { bloqueId: texto | null } }
export async function resumenDePlantillas(api, b, ids = []) {
  const unicosDe = (xs) => [...new Set(xs.filter((x) => x != null))];
  const lista = unicosDe(ids);
  if (!lista.length) return { faltan: {}, reparto: {} };
  const semanas = await b.select('semanas', { in: { bloque_id: lista }, cols: 'id,bloque_id,numero' });
  const primera = {};
  for (const w of semanas) if (!primera[w.bloque_id] || w.numero < primera[w.bloque_id].numero) primera[w.bloque_id] = w;
  const ws = Object.values(primera);
  const sesiones = ws.length ? await b.select('sesiones', { in: { semana_id: ws.map((w) => w.id) }, cols: 'id,semana_id,nombre,orden' }) : [];
  const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,ejercicio_id,series' }) : [];
  const ejs = Object.fromEntries((await api.ejerciciosPorIds(unicosDe(pautas.map((x) => x.ejercicio_id)))).map((e) => [e.id, e]));
  const [{ faltanEnSemana }, { repartoPautado, resumenReparto, textoRepartoCoach }] = await Promise.all([import('../logica/seleccion.js'), import('../logica/reparto.js')]);
  const semanaDe = Object.fromEntries(sesiones.map((x) => [x.id, x.semana_id]));
  const bloqueDe = Object.fromEntries(ws.map((w) => [w.id, w.bloque_id]));
  const porBloque = {};
  for (const x of pautas) { const bl = bloqueDe[semanaDe[x.sesion_id]]; if (bl && ejs[x.ejercicio_id]) (porBloque[bl] ||= []).push(ejs[x.ejercicio_id]); }
  const porSesion = {};
  for (const x of pautas) (porSesion[x.sesion_id] ||= []).push(x);
  const reparto = {};
  for (const w of ws) {
    const ss = sesiones.filter((s) => s.semana_id === w.id && (porSesion[s.id] || []).length).sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0));
    reparto[w.bloque_id] = ss.length ? textoRepartoCoach(resumenReparto(repartoPautado({ sesiones: ss, pautas: porSesion, ejercicios: ejs }))) : null;
  }
  return { faltan: Object.fromEntries(lista.map((id) => [id, faltanEnSemana(porBloque[id] || [])])), reparto };
}

// (21/12/2026) Lo que explica un bajón en las gráficas de Progreso: { descargas: [lunes], pausas: [{ desde, hasta }] }
export async function notasGraficas(api, b, atletaId, bloques = null) {
  const bs = bloques || await api.bloquesDe(atletaId);
  const [semanas, pausas] = await Promise.all([
    bs.length ? b.select('semanas', { in: { bloque_id: bs.map((x) => x.id) }, eq: { foco: 'descarga' }, nonulo: ['fecha_inicio'], cols: 'id,bloque_id,foco,fecha_inicio' }) : [],
    api.pausas(atletaId).catch(() => []),
  ]);
  return { descargas: semanas.map((s) => s.fecha_inicio).sort(), pausas: pausas.map((p) => ({ desde: p.desde, hasta: p.hasta || null })) };
}
