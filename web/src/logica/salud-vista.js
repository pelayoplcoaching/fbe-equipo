// (salud 1) Lo que se enseña de Salud del iPhone: cada dato con su nombre, su unidad y su color, la serie de los últimos
// días (los días sin dato son huecos, nunca ceros), su media de las 4 semanas anteriores y si hoy está dentro o fuera de su
// rango habitual. Lógica pura: la prueba test/salud-vista.test.mjs.
//   · El rango habitual de la HRV y del pulso en reposo es el mismo que ya usa la revisión semanal del coach
//     (UMBRALES_PROGRESO de logica/progreso-revision.js: la HRV, un 15 % por debajo o por encima de su media de las 4
//     semanas anteriores; el pulso en reposo, 5 lpm por encima o por debajo). Están copiados aquí para no cargar la revisión
//     del coach en la pantalla del atleta: test/salud-vista.test.mjs comprueba que siguen siendo los mismos.
//   · El sueño y los pasos no tienen rango «bueno» ni «malo»: su banda es su media ± una desviación típica de esos días,
//     solo para ver si un día se sale de lo suyo. Las horas de sueño con aviso son las de siempre (6 y 7 h, como la revisión).
//   · Nada de esto cambia una sesión: en FBE Equipo solo informa.

export const FC_SUBE = 5;        // lpm sobre su media (UMBRALES_PROGRESO.fcSube)
export const HRV_BAJA = 15;      // % bajo su media (UMBRALES_PROGRESO.hrvBaja)
export const SUENO_VERDE = 7;    // horas (UMBRALES_PROGRESO.suenoVerde)
export const SUENO_AMBAR = 6;    // horas (UMBRALES_PROGRESO.suenoAmbar)
export const DIAS_BASE = 28;     // la media: las 4 semanas anteriores al día
export const MIN_BASE = 7;       // con menos de 7 días con dato no hay media (ni banda)

const sumar = (iso, d) => { const t = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const lunesDe = (iso) => { const t = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`); const dw = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dw); return t.toISOString().slice(0, 10); };
const vale = (x) => x != null && x !== '' && Number.isFinite(Number(x)) && Number(x) > 0;
const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const desv = (xs) => { if (xs.length < 2) return null; const m = media(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
export const miles = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const horasMin = (min) => { const m = Math.round(Number(min)); return { h: Math.floor(m / 60), m: m % 60 }; };

// Los cuatro datos, en el orden en que salen. color: la clase de su color (tokens --salud-* en el CSS)
export const DATOS_SALUD = [
  { k: 'sueno_min', nombre: 'Sueño', corto: 'Sueño', icono: 'sueno', color: 'sueno', unidad: '' },
  { k: 'pasos', nombre: 'Pasos', corto: 'Pasos', icono: 'pasos', color: 'pasos', unidad: 'pasos' },
  { k: 'fc_reposo', nombre: 'Pulso en reposo', corto: 'Pulso', icono: 'corazon', color: 'pulso', unidad: 'lpm' },
  { k: 'hrv', nombre: 'Variabilidad (HRV)', corto: 'HRV', icono: 'onda', color: 'hrv', unidad: 'ms' },
];
export const datoSalud = (k) => DATOS_SALUD.find((d) => d.k === k) || null;

// La cifra tal como se ve: «7 h 32 min», «8.432», «54», «45». Sin unidad (la unidad va aparte, más pequeña).
export function cifraSalud(k, v) {
  if (!vale(v)) return '—';
  if (k === 'sueno_min') { const { h, m } = horasMin(v); return `${h} h ${String(m).padStart(2, '0')} min`; }
  if (k === 'pasos') return miles(v);
  return String(Math.round(Number(v)));
}
// Lo que lee VoiceOver: «7 horas y 32 minutos», «8.432 pasos», «54 pulsaciones por minuto», «45 milisegundos»
export function lecturaSalud(k, v) {
  if (!vale(v)) return 'sin dato';
  if (k === 'sueno_min') { const { h, m } = horasMin(v); return `${h} ${h === 1 ? 'hora' : 'horas'}${m ? ` y ${m} ${m === 1 ? 'minuto' : 'minutos'}` : ''}`; }
  if (k === 'pasos') return `${miles(v)} pasos`;
  if (k === 'fc_reposo') return `${Math.round(Number(v))} pulsaciones por minuto`;
  return `${Math.round(Number(v))} milisegundos`;
}

// Los n últimos días hasta «hasta» (incluido), del más antiguo al más reciente: [{ fecha, v }] con v = null si no hay dato
export function serieDias(dias = [], k, hasta, n = 7) {
  const por = new Map((dias || []).filter((d) => d && d.fecha).map((d) => [String(d.fecha).slice(0, 10), d]));
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const f = sumar(hasta, -i); const d = por.get(f); out.push({ fecha: f, v: d && vale(d[k]) ? Number(d[k]) : null }); }
  return out;
}

// El dato de hoy o, si aún no ha llegado, el de ayer (el pulso en reposo y la HRV salen a lo largo del día): { fecha, v, cual }
export function ultimoDato(dias = [], k, hoy) {
  for (const [i, cual] of [[0, 'hoy'], [1, 'ayer']]) {
    const f = sumar(hoy, -i);
    const d = (dias || []).find((x) => x && String(x.fecha).slice(0, 10) === f);
    if (d && vale(d[k])) return { fecha: f, v: Number(d[k]), cual };
  }
  return null;
}

// Su media y su banda de los 28 días anteriores a «antesDe» (sin contarlo): { media, desv, n, bajo, alto } o null
export function baseSalud(dias = [], k, antesDe) {
  const desde = sumar(antesDe, -DIAS_BASE);
  const xs = (dias || []).filter((d) => d && d.fecha >= desde && d.fecha < antesDe && vale(d[k])).map((d) => Number(d[k]));
  if (xs.length < MIN_BASE) return null;
  const m = media(xs), s = desv(xs);
  let bajo, alto;
  if (k === 'hrv') { bajo = m * (1 - HRV_BAJA / 100); alto = m * (1 + HRV_BAJA / 100); }
  else if (k === 'fc_reposo') { bajo = m - FC_SUBE; alto = m + FC_SUBE; }
  else { bajo = s != null ? m - s : m; alto = s != null ? m + s : m; }
  return { media: m, desv: s, n: xs.length, bajo: Math.max(0, bajo), alto };
}

// ¿Dentro o fuera de su rango? 'bajo' | 'media' | 'alto' (o null sin media). La HRV y el pulso, con los umbrales de la
// revisión (un 15 % y 5 lpm, contando el borde como fuera, igual que allí).
export function estadoFrente(k, v, base) {
  if (!vale(v) || !base) return null;
  if (k === 'hrv') { const dif = ((v - base.media) / base.media) * 100; return dif <= -HRV_BAJA ? 'bajo' : dif >= HRV_BAJA ? 'alto' : 'media'; }
  if (k === 'fc_reposo') { const dif = v - base.media; return dif >= FC_SUBE ? 'alto' : dif <= -FC_SUBE ? 'bajo' : 'media'; }
  return v < base.bajo ? 'bajo' : v > base.alto ? 'alto' : 'media';
}

// «Cómo llegas hoy»: el sueño de anoche (con las horas de siempre) y la HRV y el pulso en reposo frente a su media.
// Devuelve { sueno, hrv, fc } (cada uno { v, cual, base, estado } o null) y la frase de la HRV y el pulso (o null).
export function comoLlegasHoy(dias = [], hoy) {
  const uno = (k) => {
    const u = ultimoDato(dias, k, hoy);
    if (!u) return null;
    const base = baseSalud(dias, k, u.fecha);
    let estado = estadoFrente(k, u.v, base);
    if (k === 'sueno_min') estado = u.v / 60 >= SUENO_VERDE ? 'bien' : u.v / 60 >= SUENO_AMBAR ? 'justo' : 'poco';
    return { ...u, base, estado };
  };
  const r = { sueno: uno('sueno_min'), hrv: uno('hrv'), fc: uno('fc_reposo') };
  return { ...r, frase: fraseHrvPulso(r.hrv, r.fc) };
}

// La frase de la HRV y el pulso en reposo (textos para aprobar: «claude/salud-avisos-textos.md»). Solo informa.
export function fraseHrvPulso(hrv, fc) {
  const h = hrv?.estado || null, p = fc?.estado || null;
  if (!h && !p) return null;
  const malHrv = h === 'bajo', malFc = p === 'alto';
  if (malHrv && malFc) return { nivel: 'regular', texto: 'Tu HRV está por debajo de tu media y tu pulso en reposo, por encima. Si además te notas cansado, cuéntaselo a tu coach.' };
  if (malHrv) return { nivel: 'regular', texto: 'Tu HRV está por debajo de tu media. Si además te notas cansado, cuéntaselo a tu coach.' };
  if (malFc) return { nivel: 'regular', texto: 'Tu pulso en reposo está por encima de tu media. Si además te notas cansado, cuéntaselo a tu coach.' };
  if ((h === 'media' || !h) && (p === 'media' || !p)) return { nivel: 'bueno', texto: h && p ? 'Tu HRV y tu pulso en reposo están en tu media.' : h ? 'Tu HRV está en tu media.' : 'Tu pulso en reposo está en tu media.' };
  return { nivel: 'bueno', texto: h === 'alto' ? 'Tu HRV está por encima de tu media.' : 'Tu pulso en reposo está por debajo de tu media.' };
}

// Por semanas (lunes a domingo) hasta la de «hasta», n semanas: [{ lunes, v }] con la media de los días con dato
export function porSemanas(dias = [], k, hasta, n = 12) {
  const ult = lunesDe(hasta);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const l = sumar(ult, -7 * i), fin = sumar(l, 6);
    const xs = (dias || []).filter((d) => d && d.fecha >= l && d.fecha <= fin && vale(d[k])).map((d) => Number(d[k]));
    out.push({ lunes: l, v: xs.length ? media(xs) : null, dias: xs.length });
  }
  return out;
}
// Por meses naturales, hasta el de «hasta», n meses: [{ mes: 'AAAA-MM', v }]
export function porMeses(dias = [], k, hasta, n = 6) {
  const [a, m] = String(hasta).slice(0, 7).split('-').map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(a, m - 1 - i, 1));
    const mes = d.toISOString().slice(0, 7);
    const xs = (dias || []).filter((x) => x && String(x.fecha).slice(0, 7) === mes && vale(x[k])).map((x) => Number(x[k]));
    out.push({ mes, v: xs.length ? media(xs) : null, dias: xs.length });
  }
  return out;
}

// Para «Qué llega» de la hoja de Salud: de cada dato, cuántos de los 7 últimos días han llegado
export function queLlega(dias = [], hoy) {
  return DATOS_SALUD.map((d) => {
    const s = serieDias(dias, d.k, hoy, 7);
    const n = s.filter((x) => x.v != null).length;
    return { ...d, serie: s, dias: n, hoy: s[s.length - 1]?.v ?? null, ultimo: [...s].reverse().find((x) => x.v != null) || null };
  });
}

// Los puntos de una minigráfica (0-100 en x e y; los huecos cortan la línea): [[x, y] | null]
export function puntosMini(serie = [], { bajo = null, alto = null } = {}) {
  const vs = serie.map((x) => x.v).filter((v) => v != null);
  if (!vs.length) return [];
  let lo = Math.min(...vs, ...(bajo != null ? [bajo] : [])), hi = Math.max(...vs, ...(alto != null ? [alto] : []));
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const n = serie.length;
  return serie.map((x, i) => (x.v == null ? null : [n === 1 ? 50 : (i / (n - 1)) * 100, 100 - ((x.v - lo) / (hi - lo)) * 100]));
}
// La escala de esos puntos (para dibujar la banda en la misma escala)
export function escalaMini(serie = [], { bajo = null, alto = null } = {}) {
  const vs = serie.map((x) => x.v).filter((v) => v != null);
  if (!vs.length) return null;
  let lo = Math.min(...vs, ...(bajo != null ? [bajo] : [])), hi = Math.max(...vs, ...(alto != null ? [alto] : []));
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  return { lo, hi, y: (v) => 100 - ((v - lo) / (hi - lo)) * 100 };
}

// El informe para el médico: las medias de las semanas del informe (sueño ya estaba; pulso en reposo, pasos y HRV)
export function mediasInforme(dias = [], desde, hasta) {
  const en = (dias || []).filter((d) => d && d.fecha >= desde && d.fecha <= hasta);
  const una = (k) => { const xs = en.filter((d) => vale(d[k])).map((d) => Number(d[k])); return xs.length ? { media: media(xs), dias: xs.length } : null; };
  return { sueno_min: una('sueno_min'), pasos: una('pasos'), fc_reposo: una('fc_reposo'), hrv: una('hrv') };
}
