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
