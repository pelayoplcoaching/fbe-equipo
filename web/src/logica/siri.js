// (IA del iPhone, 13/12/2026) «Oye Siri, apunta mi peso en FBE Equipo»: Siri lo deja en la cola de los widgets (tipo
// «peso», el id son los kilos: «82.4») y la app lo guarda al abrirse (ui/widgets-app.js). Va aparte de logica/widgets.js,
// que es lo que enseñan los widgets: ahí el peso no sale nunca. Vale el último de cada día; los pesos imposibles, fuera.
export function pesosDeMarcas(marcas = [], hoy) {
  const valida = (f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f || '')) && (!hoy || (f <= hoy && Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${f}T12:00:00Z`) <= 2 * 86400000));
  const porDia = new Map();
  for (const m of (marcas || []).filter((x) => x && x.tipo === 'peso' && valida(x.fecha))) {
    const kg = Number(m.id);
    if (Number.isFinite(kg) && kg >= 25 && kg <= 300) porDia.set(m.fecha, { kg: Math.round(kg * 10) / 10, fecha: m.fecha });
  }
  return [...porDia.values()];
}
