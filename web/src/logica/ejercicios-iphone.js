// (iPhone 1.0.12, 21/12/2026) Los ejercicios que ha hecho, con lo que enseña el widget «Tu ejercicio» (FBEWidgets/TravesiaWidget.swift,
// EjercicioGuardado en WidgetsDatos.swift): su mejor serie, su 1RM estimado y cómo ha cambiado, y la última vez. Ya escritos
// en su unidad. Se quedan en su iPhone. De un ejercicio sin kilos, su mejor serie en repeticiones.
import { e1rm, e1rmPorSemana } from './calculos.js';
import { fmtCorta, sumarDias } from './fechas.js';
import { pesoTxt, vista } from './unidades.js';

// ejercicios: [{ id, nombre }] (del más hecho al menos); slug(nombre): la dirección de cada uno
export function ejerciciosParaElIphone(ejercicios = [], series = [], { slug, hoy, tope = 40 } = {}) {
  const por = new Map();
  for (const s of series) if (s.ejercicio_id && s.fecha && Number(s.reps) > 0) { if (!por.has(s.ejercicio_id)) por.set(s.ejercicio_id, []); por.get(s.ejercicio_id).push(s); }
  const out = [], vistos = new Set();
  const dice = (s) => (Number(s.kg) > 0 ? `${pesoTxt(s.kg, 1)} \u00d7 ${s.reps}` : `${s.reps} reps`);
  const masPesada = (l) => l.reduce((m, s) => (!m || (Number(s.kg) || 0) > (Number(m.kg) || 0) || ((Number(s.kg) || 0) === (Number(m.kg) || 0) && Number(s.reps) > Number(m.reps)) ? s : m), null);
  for (const e of ejercicios) {
    const s = slug(e?.nombre), l = por.get(e?.id) || [];
    if (!s || vistos.has(s)) continue;
    vistos.add(s);
    const x = { s, n: String(e.nombre).slice(0, 80) };
    if (l.length) {
      // la mejor: la que da más 1RM estimado (sin kilos, la de más repeticiones)
      let mejor = null, v = null;
      for (const y of l) { const k = e1rm(y); if (k != null && (v == null || k > v)) { v = k; mejor = y; } }
      mejor ||= masPesada(l);
      x.m = dice(mejor); x.f = fmtCorta(mejor.fecha);
      const u = l.reduce((a, y) => (y.fecha > a ? y.fecha : a), '');
      x.u = u; x.us = dice(masPesada(l.filter((y) => y.fecha === u)));
      const sem = e1rmPorSemana(l).slice(-12);
      if (sem.length) {
        const z = sem.at(-1), desde = sumarDias(hoy, -90), a = sem.find((w) => w.semana >= desde);
        x.e = pesoTxt(z.valor, 1);
        if (a && a !== z) { const d = Math.round((z.valor - a.valor) * 10) / 10; x.c = d === 0 ? 'igual' : `${d > 0 ? '+' : '\u2212'}${pesoTxt(Math.abs(d), 1)}`; }
        if (sem.length >= 3) x.p = sem.map((w) => Math.round(vista(w.valor) * 10) / 10);
      }
    }
    out.push(x);
    if (out.length >= tope) break;
  }
  return out;
}
