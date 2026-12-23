// (18/12/2026) La serie que viene, dentro del descanso de la pantalla bloqueada y la isla del iPhone (Pelayo: «en el widget
// no sale el RPE»). Con el móvil bloqueado la app duerme y no puede cambiar la tarjeta al acabar el descanso, así que se
// quedaba en «+30 s» y «Saltar» hasta abrir la app. Ahora el descanso ya lleva la serie que toca después (su marca, el
// descanso de detrás y el RPE pautado) y la tarjeta enseña sola sus botones al llegar a cero («Hecha» o los cinco de RPE).
// Y lleva también las que vienen detrás (pasosBloqueo), para que tras marcar una ahí la siguiente salga igual sin abrir la
// app (nativa/ios/App/Compartido/Descanso.swift, PasosBloqueo). Nada de salud: lo mismo que ya va al reloj. Lógica pura: la
// prueba test/rpe-bloqueo.test.mjs.
import { num } from './calculos.js';

export const MAX_PASOS_BLOQUEO = 30;

const limpio = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

// Lo que toca después del descanso, de lo que guarda «Sesión en curso» (x, la de la píldora: su marca, repeticiones,
// descansoSig y rpe, los mismos de «Hecha»): { marca, descanso, rpe? } o null. serie y ejercicio: los que enseña el
// descanso («Serie 3 de 5», «Sentadilla»); si no son los de x, nada (mejor «+30 s» que marcar otra serie).
export function siguienteBloqueo(x, { serie = null, ejercicio = null } = {}) {
  if (!x || typeof x.marca !== 'string' || !x.marca || !Number.isInteger(x.reps)) return null;
  if (limpio(ejercicio) && limpio(x.ejercicio) && limpio(ejercicio) !== limpio(x.ejercicio)) return null;
  const primero = Array.isArray(x.plan) ? x.plan[0] : null;
  if (limpio(serie)) {
    // (el nombre de la serie, como lo escribe el descanso: «Serie top», «Back-off 2 de 3»… el primer paso del plan es esa
    // misma serie; sin plan, lo que dice la píldora, «Serie 3 de 5: 80 kg × 6»)
    if (primero && primero.m === x.marca && limpio(primero.s)) { if (limpio(primero.s) !== limpio(serie)) return null; }
    else if (limpio(x.siguiente) && !limpio(x.siguiente).startsWith(limpio(serie))) return null;
  }
  const out = { marca: x.marca.slice(0, 80), descanso: Math.max(0, Math.min(900, Math.round(Number(x.descansoSig) || 0))) };
  // (el de la pantalla bloqueada: siempre, con o sin pautado; si no viene, el pautado)
  const r = Number.isFinite(x.rpeBloqueo) ? x.rpeBloqueo : x.rpe;
  if (Number.isFinite(r) && r >= 6 && r <= 10) out.rpe = r;
  return out;
}

// (18/12/2026, Pelayo: el RPE en la pantalla bloqueada, siempre) El RPE del medio de los cinco botones: el pautado y, sin
// pautado, el de la serie anterior de ese ejercicio hoy (hechasEj: { numero: serie }), o 8. De medio en medio, de 6 a 10
export function rpeParaBloqueo(objetivo, hechasEj = {}, numero = 1) {
  const cerca = (v) => Math.min(10, Math.max(6, Math.round(Number(v) * 2) / 2));
  if (objetivo != null && objetivo !== '' && Number.isFinite(Number(objetivo))) return cerca(objetivo);
  const previas = Object.entries(hechasEj || {}).map(([k, x]) => [Number(k), x?.rpe]).filter(([k, r]) => k < Number(numero) && r != null && r !== '' && Number.isFinite(Number(r)) && Number(r) > 0);
  if (previas.length) return cerca(previas.sort((a, b) => b[0] - a[0])[0][1]);
  return 8;
}

// «80 kg × 6», «135 lb × 8» u «8 repeticiones», como «Ahora toca» (pesoTxt): el plan ya trae los kilos en la unidad de la app
export function cargaBloqueo(kg, reps, unidad = 'kg') {
  const u = unidad === 'lb' ? 'lb' : 'kg';
  const r = Number(reps);
  if (Number.isFinite(Number(kg)) && Number(kg) > 0) return `${num(Number(kg), u === 'lb' ? 1 : 2)} ${u}${Number.isFinite(r) ? ` × ${r}` : ''}`;
  return Number.isFinite(r) ? `${r} repeticiones` : null;
}

// Las series que vienen (el plan del reloj, plan-reloj.js: { m, e, s, reps, d, kg?, r?, l? }), con lo que enseña la tarjeta:
// [{ m, e, s, c, d, r? }]
export function pasosBloqueo(plan, unidad = 'kg') {
  if (!Array.isArray(plan)) return [];
  const out = [];
  for (const p of plan.slice(0, MAX_PASOS_BLOQUEO)) {
    if (!p || typeof p.m !== 'string' || !p.m) break;
    const x = { m: p.m.slice(0, 80), e: limpio(p.e).slice(0, 60), s: limpio(p.s).slice(0, 40), d: Math.max(0, Math.min(900, Math.round(Number(p.d) || 0))) };
    const c = cargaBloqueo(p.kg, p.reps, unidad);
    if (c) x.c = c;
    // (sin pautado, l: el iPhone los centra en el que se acaba de tocar en ese ejercicio)
    if (!p.l && Number.isFinite(p.r) && p.r >= 6 && p.r <= 10) x.r = p.r;
    out.push(x);
  }
  return out;
}
