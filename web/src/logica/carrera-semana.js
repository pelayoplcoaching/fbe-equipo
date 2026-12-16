// La carrera: lo de carrera-plan.js que usan también los avisos del coach (carrera-avisos.js, que importa api.js de entrada).
// Aparte para que el asistente de plan (carrera-plan.js, unos 19 KB) no vaya en el código de arranque.
// (R16) la tirada larga, como mucho este tanto de los km de la semana según los días
export const LARGA_PCT_MAX = { 2: 0.65, 3: 0.6, 4: 0.55, 5: 0.45, 6: 0.45 };
// (R42) ninguna salida más de un 10 % por encima de la más larga de los 30 días anteriores
export const PICO_SALIDA = 1.1;

// Copiar una semana con progresión: los km y los minutos de cada sesión (y los de la semana) un pct % más (5 o 10)
export function progresarSemana(semana, pct = 0) {
  const f = 1 + (Number(pct) || 0) / 100;
  const escala = (x, dec) => (x == null ? x : dec ? Math.round(x * f * 10) / 10 : Math.max(1, Math.round(x * f)));
  const sesiones = (semana?.sesiones || []).map((s) => {
    if (s.tipo === 'descanso' || s.tipo === 'carrera') return { ...s };
    const n = { ...s };
    if (n.km != null) n.km = Math.min(200, escala(n.km, true));
    if (n.km_max != null) n.km_max = Math.min(200, Math.max(escala(n.km_max, true), (n.km || 0) + 0.1));
    if (n.minutos != null) n.minutos = Math.min(600, escala(n.minutos));
    if (n.minutos_max != null) n.minutos_max = Math.min(600, Math.max(escala(n.minutos_max), (n.minutos || 0) + 1));
    return n;
  });
  const kmDe = (x) => { const n = x === '' || x == null ? null : Number(String(x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const kmin = kmDe(semana?.km_min), kmax = kmDe(semana?.km_max);
  return {
    etiqueta: semana?.etiqueta || null, ab: semana?.ab || null, clave: semana?.clave || null, nota: semana?.nota || null,
    km_min: kmin != null ? escala(kmin, true) : null, km_max: kmax != null ? escala(kmax, true) : null,
    sesiones,
  };
}
