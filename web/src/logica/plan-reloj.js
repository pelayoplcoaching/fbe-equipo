// (Nativas, 14/12/2026: 4 y 5) Lo que se lleva el Apple Watch de la sesión en marcha, para seguir sin el iPhone (en la
// taquilla): las series que vienen, en el orden en que las pide la sesión (trasSerie, el mismo que usa «Hecha»), con lo
// propuesto, el descanso de detrás y el tempo. El reloj avanza solo con ellas y manda cada «Hecha» al iPhone en cuanto
// lo vuelve a tener cerca (la sesión las apunta en orden, a la hora en que se marcaron). Nada de salud. Lógica pura: la
// prueba test/nativas.test.mjs.
//   ejercicios: los de la sesión, en su orden; hechas: id → { numero: serie }; prox: { id, numero } (la que toca);
//   propuestaDe(x, numero) → { kg, reps }; nombreDe(x) → el ejercicio que hace (con su variante); tempoDe(x) → «3-1-1» o
//   null; descansoDe: como en la sesión; kgVista(kg) → en la unidad de la app.
// (16/12/2026) rpeDe(x, numero, prop) → el RPE con el que empieza la corona si la serie lo pide (r), o null.
// (23/12/2026) rpeSin(x, numero) → con qué RPE empieza si la serie no lo pide: el reloj lo pregunta en todas. Esas van marcadas
// (l: 1) para que la pantalla bloqueada siga centrando sus botones en el último que se tocó (plan-bloqueo.js).
import { trasSerie } from './calculos.js';
import { nombreSerie } from './ahora-toca.js';

export const MAX_PLAN_RELOJ = 30;

export function planReloj({ ejercicios = [], hechas = {}, prox = null, propuestaDe, nombreDe = (x) => x?.nombre || '', tempoDe = () => null, descansoDe, kgVista = (k) => k, rpeDe = () => null, rpeSin = null, max = MAX_PLAN_RELOJ } = {}) {
  const plan = [];
  if (!prox || !Array.isArray(ejercicios) || !ejercicios.length) return plan;
  const cuenta = Object.fromEntries(ejercicios.map((x) => [x.id, Object.keys(hechas?.[x.id] || {}).length]));
  const vistas = new Set();
  let cur = { id: prox.id, numero: prox.numero };
  while (cur && plan.length < max) {
    const marca = `${cur.id}:${cur.numero}`;
    if (vistas.has(marca)) break;
    vistas.add(marca);
    const x = ejercicios.find((y) => y.id === cur.id);
    if (!x || !(cur.numero >= 1)) break;
    let prop = null;
    try { prop = propuestaDe(x, cur.numero); } catch { prop = null; }
    const reps = Number(prop?.reps);
    if (prop?.reps == null || prop.reps === '' || !Number.isFinite(reps)) break;
    cuenta[x.id] = (cuenta[x.id] || 0) + 1;
    const rs = trasSerie(ejercicios, cuenta, x.id, descansoDe);
    const kg = prop.kg == null || prop.kg === '' ? null : Number(kgVista(Number(prop.kg)));
    const p = { m: marca.slice(0, 80), e: String(nombreDe(x) || '').slice(0, 60), s: nombreSerie(x, cur.numero), reps: Math.round(reps), d: rs.enRonda ? 0 : Math.max(0, Math.min(900, Math.round(Number(rs.descanso) || 0))) };
    if (Number.isFinite(kg)) p.kg = kg;
    let t = null;
    try { t = tempoDe(x); } catch { t = null; }
    if (t) p.t = String(t).slice(0, 12);
    let r = null;
    try { r = rpeDe(x, cur.numero, prop); } catch { r = null; }
    if (Number.isFinite(r)) p.r = r;
    else if (rpeSin) { const s = Number(rpeSin(x, cur.numero)); if (s >= 6 && s <= 10) { p.r = s; p.l = 1; } }
    plan.push(p);
    cur = rs.siguiente;
  }
  return plan;
}

// (5) Las «Hecha» de fuera de la app (pantalla bloqueada, isla, reloj con o sin el iPhone), en cola: se apunta la que
// coincide con la serie que toca, en orden; las de series ya hechas se olvidan; las demás esperan a su turno.
// Devuelve { aplicar: la que toca ahora o null, resto }
export function siguienteFuera(cola = [], prox = null, hechas = {}) {
  const pend = (cola || []).filter((h) => {
    const [pid, n] = String(h?.marca || '').split(':');
    return pid && Number(n) >= 1 && !hechas?.[pid]?.[Number(n)];
  }).sort((a, b) => (Number(a.t) || 0) - (Number(b.t) || 0));
  if (!prox) return { aplicar: null, resto: pend };
  const i = pend.findIndex((h) => h.marca === `${prox.id}:${prox.numero}`);
  if (i < 0) return { aplicar: null, resto: pend };
  return { aplicar: pend[i], resto: [...pend.slice(0, i), ...pend.slice(i + 1)] };
}
