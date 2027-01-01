// (1/1/2027) Los pesos que ha puesto un atleta en cada ejercicio, de sus últimas 800 series: de ahí sale el salto de su máquina y el de
// las mancuernas de su gimnasio (saltoVisto y kilosSiguientes, en logica/motor/progresion.js). Solo números: { ejercicio_id: [kilos] }
export async function pesosPorEjercicio(b, atletaId) {
  const series = await b.select('series', { eq: { atleta_id: atletaId }, order: [['registrada_en', 'desc']], limit: 800, cols: 'sesion_ejercicio_id,sustituto_id,kg,registrada_en' });
  const ids = [...new Set(series.map((s) => s.sesion_ejercicio_id).filter(Boolean))];
  const de = Object.fromEntries((ids.length ? await b.select('sesion_ejercicios', { in: { id: ids }, cols: 'id,ejercicio_id' }) : []).map((p) => [p.id, p.ejercicio_id]));
  const out = {};
  for (const s of series) { const e = s.sustituto_id || de[s.sesion_ejercicio_id], kg = Number(s.kg); if (e && kg > 0) (out[e] ||= new Set()).add(kg); }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
}
