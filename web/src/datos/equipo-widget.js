// (iPhone 1.0.9, 20/12/2026) Lo que lee la app para «Tu equipo hoy» y los ánimos en el reloj (ui/atleta/PiezaEquipo.jsx la deja
// para los widgets; logica/widgets.js, piezaEquipo, la recorta). Prueba: test/iphone-109.test.mjs
// Lo que va en la pieza: { entrenan: [{ nombre, hora }], reto: { titulo, objetivo, medida, equipo, valor } | null, animos: [nombre] }
export async function leerEquipo(api, hoy) {
  const m = await api.miembroComunidad().catch(() => null);
  if (!m || m.salido_en) return null;
  const [intenciones, retos, animos] = await Promise.all([
    api.intencionesComunidad().catch(() => []), api.retosComunidad().catch(() => []), api.animosComunidad().catch(() => null),
  ]);
  const entrenan = (intenciones || []).filter((x) => String(x.fecha).slice(0, 10) === hoy && !x.soy_yo).map((x) => ({ nombre: x.nombre, hora: x.hora || null }));
  const activos = (retos || []).filter((r) => r.desde <= hoy && r.hasta >= hoy && Number(r.objetivo) > 0);
  const r = activos.find((x) => x.modo === 'equipo') || activos[0] || null;
  const yo = r?.progreso?.find((x) => x.yo);
  const reto = r ? { titulo: r.titulo, objetivo: r.objetivo, medida: r.medida, equipo: r.modo === 'equipo', valor: r.modo === 'equipo' ? r.total : yo?.hechas || 0 } : null;
  return { entrenan, reto, animos: (animos?.recibidos || []).map((x) => x.nombre) };
}
