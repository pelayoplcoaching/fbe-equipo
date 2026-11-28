// v0.68: la bienvenida personalizada al abrir la app (una vez al día). Lo puro: qué dice y cuándo sale.

// El nombre de pila (lo primero del nombre), sin espacios de más
export const nombreDePila = (nombre) => String(nombre || '').trim().split(/\s+/)[0] || '';

// ¿Sale hoy? Una vez al día (la primera vez que se abre la app ese día, por la fecha de Madrid), nunca con una sesión a medias
// (entonces se va directo a ella) y nunca si no se sabe la fecha
export function tocaBienvenida({ vista = null, hoy, sesionEnCurso = false }) {
  if (!hoy || sesionEnCurso) return false;
  return vista !== hoy;
}

// (v0.292) Qué dice y el panel de debajo del saludo (mensajeBienvenida, panelBienvenida, panelNutricion y panelCoach) van
// en logica/bienvenida-panel.js, con el trozo de la pantalla: aquí queda lo que hace falta al abrir (si toca) y lo que
// usan otras pantallas (las últimas semanas y la mejor racha).

export const lunesISO = (iso) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
export const masDias = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Las últimas n semanas (de lunes a domingo), de la más antigua a la de hoy. semanas: [{ fecha_inicio, total, hechas }]
// (las de la constancia). Cada una: 'completa', 'parcial', 'vacia' (tenía sesiones y no hizo ninguna) o 'sin' (nada programado).
export function ultimasSemanas(semanas = [], hoy, n = 12) {
  if (!hoy) return [];
  const por = new Map();
  for (const s of semanas || []) {
    if (!s?.fecha_inicio || !(s.total > 0)) continue;
    const k = lunesISO(s.fecha_inicio);
    const x = por.get(k) || { total: 0, hechas: 0 };
    x.total += s.total; x.hechas += s.hechas || 0;
    por.set(k, x);
  }
  const actual = lunesISO(hoy);
  return Array.from({ length: n }, (_, i) => {
    const lunes = masDias(actual, -7 * (n - 1 - i));
    const x = por.get(lunes);
    return { lunes, actual: lunes === actual, estado: !x ? 'sin' : x.hechas >= x.total ? 'completa' : x.hechas > 0 ? 'parcial' : 'vacia' };
  });
}

// La racha más larga de semanas completas seguidas (la semana de hoy, a medias, no la rompe)
export function mejorRacha(semanas = [], hoy) {
  let max = 0, n = 0;
  for (const s of ultimasSemanas(semanas, hoy, 104)) {
    if (s.estado === 'completa') { n++; max = Math.max(max, n); } else if (s.estado !== 'sin' && !s.actual) n = 0;
  }
  return max;
}
