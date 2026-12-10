// (9/12/2026) «Agua repartida en el día»: el hábito «Agua» que te haya puesto tu coach (si lo tiene) con lo apuntado hoy, para el
// contador de vasos de su ficha y de la tarjeta de Hoy. Aparte y pequeño, para que la tarjeta de Hoy no arrastre lo demás de
// Alimentación. Solo lee.
import { fechaMadrid } from '../logica/fechas.js';
import { esHabitoAgua } from '../logica/agua.js';

// { habito: { id, nombre, objetivo, unidad, hoy } | null }
export async function leerHabitoAgua(b, atletaId, hoy = fechaMadrid()) {
  if (!b || !atletaId) return { habito: null };
  const h = ((await b.select('habitos', { eq: { atleta_id: atletaId } }).catch(() => [])) || []).find(esHabitoAgua) || null;
  if (!h) return { habito: null };
  const r = h.id ? ((await b.select('registros_habito', { eq: { habito_id: h.id, fecha: hoy } }).catch(() => [])) || [])[0] : null;
  return { habito: { id: h.id, nombre: h.nombre, objetivo: h.objetivo, unidad: h.unidad, icono: h.icono, tipo: h.tipo, sentido: h.sentido, hoy: r?.valor ?? null } };
}
