// «Programar según FBE»: la progresión de los bloques serie a serie (1/1/2027). Reglas de Pelayo, del cuestionario de ese día;
// el porqué de cada una, en LEEME.md. Solo con seguimiento (FBE Equipo): «por su cuenta» sigue con la regla por RPE.
//
// Un ejercicio se programa como 10 · 12 · 15, con menos kilos en cada serie, y avanza ENTERO: las series van juntas.
//   · pequeño: una semana de una repetición más (11 · 13 · 16) y a la siguiente, kilos y vuelta a 10 · 12 · 15
//   · grande:  kilos y una repetición menos (7 · 9 · 11); a la siguiente, recupera (8 · 10 · 12); y otra vez kilos
//   · básico:  a RPE 7 o menos, kilos con las mismas repeticiones; por encima, como los grandes
// Hasta qué RPE avanza sale de lo pautado esa semana, y lo pautado sube con el bloque (planDe). Lógica pura.
import { num, tieneDetalle, limpiarDetalle, agregadosDetalle, esBarra } from '../calculos.js';
import { esBasico } from './reglas.js';
import { campos } from './campos.js';

const dos = (x) => Math.round(x * 100) / 100;
const lista = (xs) => xs.join(' \u00b7 ');
const enKg = (xs) => `${xs.map((x) => num(x, 2)).join(' \u00b7 ')} kg`;

// ---------- Qué es cada ejercicio ----------
const ES_PEQUENO = /face pull|p[a\u00e1]jaro/i, FONDOS = /fondos/i;
// Básico: los de la biblioteca y el que hace de básico ese día (va pautado a RPE 6,5 o menos en la primera semana: un hack squat en
// lugar de la sentadilla). Pequeño: los de aislamiento y, aunque la biblioteca los marque también como multiarticulares, el
// abdomen, el tríceps (menos los fondos), el antebrazo y el hombro posterior. Grande: los demás
export function claseDe(ejercicio, rpeDePartida = null) {
  if (esBasico(ejercicio) || (rpeDePartida != null && rpeDePartida <= 6.5)) return 'basico';
  const tipos = [].concat(ejercicio?.tipo || []), g = (ejercicio?.grupos_musculares || [])[0], n = ejercicio?.nombre || '';
  if (!tipos.includes('multiarticular')) return 'pequeno';
  return ES_PEQUENO.test(n) || ['abdominales', 'antebrazo'].includes(g) || (g === 'triceps' && !FONDOS.test(n)) ? 'pequeno' : 'grande';
}

// ---------- Los kilos que existen ----------
const MANCUERNA = /mancuerna|kettlebell/i, MUCHO_PESO = /prensa|hack|hip thrust|pendulum|belt squat|puente de gl/i;
export const esAsistido = (nombre) => /asistid/i.test(nombre || '');
// El salto de una máquina, por los pesos que ha puesto ahí ese atleta: el más pequeño que se repite entre pesos seguidos y que
// explica casi todos. Con menos de cuatro pesos distintos no se sabe (null)
export function saltoVisto(pesos = []) {
  const xs = [...new Set((pesos || []).map(Number).filter((x) => x > 0))].sort((a, b) => a - b);
  if (xs.length < 4) return null;
  const difs = xs.slice(1).map((x, i) => dos(x - xs[i])).filter((x) => x >= 1 && x <= 10), veces = {};
  for (const x of difs) veces[x] = (veces[x] || 0) + 1;
  const cand = Object.keys(veces).map(Number).filter((x) => veces[x] >= 2).sort((a, b) => a - b);
  return cand.find((p) => xs.filter((x) => { const r = (x - xs[0]) / p; return Math.abs(r - Math.round(r)) < 0.02; }).length / xs.length >= 0.8) ?? null;
}
// Las mancuernas de su gimnasio: de 2 en 2 si las suyas son pares que no encajan de 2,5 en 2,5 (12, 14, 16, 24…); si no, de 2,5
function pasoMancuernas(pesos, regla) {
  if (Number(regla) > 0) return Number(regla);
  const xs = [...new Set((pesos || []).map(Number).filter((x) => x > 5))];
  const pares = xs.filter((x) => x % 2 === 0 && x % 2.5 !== 0).length, medios = xs.filter((x) => x % 2.5 === 0 && x % 2 !== 0).length;
  return pares > medios ? 2 : 2.5;
}
// Los kilos siguientes (o los anteriores: signo −1) a unos dados. Siempre un peso que exista
export function kilosSiguientes(kg, { nombre = '', reglas = {}, pesos = [], signo = 1, mayor = kg } = {}) {
  const s = reglas.salto || {}, x = Number(kg);
  const de = (p) => dos(Math.max(0, x + signo * p));
  if (s.tipo === 'kg' && Number(s.valor) > 0) return de(Number(s.valor));
  if (s.tipo === 'pct' && Number(s.valor) > 0) return de(Math.max(0.5, Math.round((x * Number(s.valor)) / 100 * 2) / 2));
  if (MANCUERNA.test(nombre)) {
    if (signo > 0 ? x < 5 : x <= 5) return de(1);
    const p = pasoMancuernas(pesos, s.mancuernas), n = x / p;
    return dos(signo > 0 ? (Math.floor(n + 1e-6) + 1) * p : (Math.ceil(n - 1e-6) - 1) * p);
  }
  if (MUCHO_PESO.test(nombre)) return de(mayor >= 200 ? 10 : mayor >= 100 ? 5 : 2.5);
  return de(esBarra(nombre) || /multipower/i.test(nombre) ? 2.5 : saltoVisto(pesos) ?? 2.5);
}
// El peso que existe por debajo (o igual) de uno calculado, sin pasar del de partida
function aPesoQueExiste(objetivo, desde, op) {
  let x = desde;
  for (let i = 0; i < 60 && x > objetivo + 1e-6; i++) { const y = kilosSiguientes(x, { ...op, signo: -1 }); if (!(y > 0) || y >= x) break; x = y; }
  for (let i = 0; i < 60; i++) { const y = kilosSiguientes(x, op); if (y > objetivo + 1e-6 || y <= x) break; x = y; }
  return x;
}

// ---------- El plan del bloque ----------
// El RPE que se suma a lo pautado en la primera semana, según por qué semana va el bloque. Pensado para 16 semanas; con otra
// duración, en proporción; con menos de 8, no sube
const enSemana = (w, total) => 1 + Math.round(((w - 1) * total) / 16);
export function planDe({ clase, semana, semanas, reglas }) {
  const P = reglas.progresion?.[clase === 'basico' ? 'basico' : 'accesorio'];
  if (!P || !semana || !(semanas >= reglas.progresion.semanasMinimas)) return { suma: 0, bajada: null };
  return { suma: P.rpe.reduce((t, [w, mas]) => (semana >= enSemana(w, semanas) ? mas : t), 0), bajada: P.bajada ? enSemana(P.bajada, semanas) : null };
}
// Un escalón menos de repeticiones, a mitad de bloque: 6 · 8 · 8 · 10 → 5 · 6 · 6 · 8 y 5 · 6 · 6 · 8 → 4 · 5 · 5 · 6
const ESCALON = { 15: 12, 14: 12, 13: 10, 12: 10, 11: 9, 10: 8, 9: 7, 8: 6, 7: 6, 6: 5, 5: 4, 4: 3, 3: 2, 2: 1 };
export const unEscalonMenos = (reps) => reps.map((r) => ESCALON[r] ?? Math.max(1, Math.round(r * 0.8)));
const noBaja = (nombre) => /hip thrust|puente de gl/i.test(nombre || '');

// ---------- Sus repeticiones: las que escribió el coach ----------
const repsDe = (pauta) => (tieneDetalle(pauta) ? pauta.series_detalle.map((x) => (x.reps == null ? NaN : Number(x.reps))) : []);
// Serie a serie de verdad: cada serie con las repeticiones de la anterior o más y dos o más de diferencia en total. Mientras
// avanza, alguna puede ir una por delante (`casi`)
const esSerieASerie = (reps, casi = false) => reps.length >= 2 && reps.every((x) => x > 0) && reps.every((x, i) => i === 0 || x >= reps[i - 1] - (casi ? 1 : 0)) && reps[reps.length - 1] - reps[0] >= (casi ? 1 : 2);
const igualReps = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// previas: [{ pauta, numero, delCoach }] de más antigua a más nueva; delCoach: las repeticiones de esa semana las escribió él (no el
// motor). Devuelve { reps, numero } (la última que escribió) o null si no va serie a serie. Sin esa marca, la más antigua del tramo
// en el que la pauta es la misma, movida unas pocas repeticiones
export function suyasDe(pauta, previas = [], { numero = null, delCoach } = {}) {
  const ahora = repsDe(pauta);
  if (ahora.length < 2) return null;
  const kgs = pauta.series_detalle.map((x) => x.kg).filter((x) => x != null).map(Number);
  if (delCoach !== false && kgs.length && kgs[kgs.length - 1] > kgs[0]) return null;   // más kilos al final: no es esto
  if (delCoach === true) return esSerieASerie(ahora) ? { reps: ahora, numero } : null;
  if (delCoach === false) {
    for (let i = previas.length - 1; i >= 0; i--) if (previas[i].delCoach === true) { const r = repsDe(previas[i].pauta); return r.length === ahora.length && esSerieASerie(r) ? { reps: r, numero: previas[i].numero ?? null } : null; }
  }
  if (!esSerieASerie(ahora, true)) return null;
  let mejor = { reps: ahora, numero };
  for (let i = previas.length - 1; i >= 0; i--) {
    const suyas = repsDe(previas[i].pauta);
    if (suyas.length !== ahora.length || !esSerieASerie(suyas, true)) break;
    const dif = ahora.map((x, k) => x - suyas[k]);
    if (Math.max(...dif) - Math.min(...dif) > 2 || Math.max(...dif) > 4 || Math.min(...dif) < -4) break;
    mejor = { reps: suyas, numero: previas[i].numero ?? null };
    if (previas[i].delCoach === true) break;
  }
  return esSerieASerie(mejor.reps) ? mejor : null;
}

// ---------- La progresión ----------
const rmDe = (kg, reps, rpe) => kg * (1 + (reps + (10 - rpe)) / 30);
const repsCon = (rm, kg, rpe) => 30 * (rm / kg - 1) - (10 - rpe);
const aKg = (rm, reps, rpe) => rm / (1 + (reps + (10 - rpe)) / 30);
const rpeDe = (s) => (s?.rpe != null && s.rpe !== '' ? Number(s.rpe) : s?.rir != null && s.rir !== '' ? 10 - Number(s.rir) : null);
const serieDe = (s) => (s && Number(s.reps) > 0 ? { kg: Number(s.kg) > 0 ? Number(s.kg) : 0, reps: Number(s.reps), rpe: rpeDe(s) } : null);
const seriesDe = (pauta, series) => { const n = Object.fromEntries((series || []).filter((s) => !s.sustituto_id).map((s) => [Number(s.numero), s])); return pauta.series_detalle.map((_, i) => serieDe(n[i + 1])); };

// hechas: las series de la semana, limpias ([{ numero, kg, reps, rpe }]) · previas: [{ pauta, series, numero, delCoach }] · semana: la que se
// programa · semanas: las del bloque · numero: la de la pauta · pesos: los que ha puesto ese atleta en ese ejercicio
// Devuelve lo que un modelo (tipo, propuesta, motivo, alternativas, avisos) y `progresion`, para enseñarla; o null si no va serie a serie
export function progresar({ pauta, hechas = [], previas = [], ejercicio = {}, reglas, semana = null, semanas = null, numero = null, delCoach, rpeDelCoach, pesos = [] }) {
  const base0 = suyasDe(pauta, previas, { numero, delCoach });
  if (!base0) return null;
  const G = reglas.progresion, nombre = ejercicio?.nombre || '', pautado = pauta.series_detalle, n = pautado.length;
  const rpePauta = (p) => { const xs = (p?.series_detalle || []).map((x) => x.rpe).filter((x) => x != null).map(Number); return xs.length ? Math.min(...xs) : p?.rpe_objetivo != null ? Number(p.rpe_objetivo) : null; };
  const primera = previas.length ? previas[0].pauta : pauta;
  const clase = claseDe(ejercicio, rpePauta(primera));
  // Lo pautado la semana que viene: el RPE que escribió el coach (la última vez que lo tocó) y lo que el plan suma desde entonces
  const ancla = rpeDelCoach === true ? { p: pauta, numero } : (() => { for (let i = previas.length - 1; i >= 0; i--) if (previas[i].rpeDelCoach === true || i === 0) return { p: previas[i].pauta, numero: previas[i].numero ?? null }; return { p: pauta, numero }; })();
  const luego = planDe({ clase, semana, semanas, reglas }), P = G[clase === 'basico' ? 'basico' : 'accesorio'];
  const suma = Math.max(0, luego.suma - planDe({ clase, semana: ancla.numero, semanas, reglas }).suma);
  const deAncla = (i) => (tieneDetalle(ancla.p) ? ancla.p.series_detalle[i]?.rpe : null) ?? ancla.p.rpe_objetivo ?? pautado[i].rpe ?? pauta.rpe_objetivo ?? null;
  const rpeNuevo = (i) => { const v = deAncla(i); if (v == null) return null; const r = Number(v), y = suma ? Math.max(r, Math.min(r + suma, P.tope)) : r; return reglas.rpeMax != null ? Math.min(y, reglas.rpeMax) : y; };
  const objetivo = Math.max(...pautado.map((_, i) => rpeNuevo(i) ?? reglas.porSerie.rpeObjetivo));
  const cambiaRpe = pautado.some((o, i) => { const r = rpeNuevo(i), a = o.rpe ?? pauta.rpe_objetivo; return r != null && a != null && r > Number(a); });
  const limite = clase === 'pequeno' ? (objetivo >= 9 ? 9.5 : Math.min(9, objetivo + 1)) : Math.min(objetivo + G.margen, clase === 'basico' ? G.techoBasico : 9.5);
  const facil = clase === 'basico' ? Math.min(7, limite) : objetivo - 1;

  // A mitad de bloque, los básicos bajan un escalón (menos el hip thrust)
  const cruza = (desde) => clase === 'basico' && luego.bajada != null && desde != null && desde < luego.bajada && !noBaja(nombre);
  const yaBajo = cruza(base0.numero) && numero != null && numero >= luego.bajada;
  const suyas = yaBajo ? unEscalonMenos(base0.reps) : base0.reps, tocaBajar = cruza(numero) && semana >= luego.bajada && !yaBajo;

  const x = seriesDe(pauta, hechas), asistido = esAsistido(nombre);
  const mayor = Math.max(0, ...x.map((s) => s?.kg || 0)), op = { nombre, reglas, pesos, mayor };
  const sube = (kg) => kilosSiguientes(kg, { ...op, signo: asistido ? -1 : 1 }), baja = (kg) => kilosSiguientes(kg, { ...op, signo: asistido ? 1 : -1 });
  const corporal = !asistido && (esDominada(nombre) || FONDOS.test(nombre));   // los kilos son de lastre: la cuenta del 1RM no vale
  const completa = x.every(Boolean), conKg = completa && x.every((s) => s.kg > 0);
  const poner = (i, cambio) => { const o = { ...pautado[i], ...cambio }, r = rpeNuevo(i); if (r != null) o.rpe = r; if (o.kg == null) delete o.kg; return o; };
  // Igual: lo que hizo si cumplió lo pautado; si no, lo pautado
  const igual = (i) => { const o = pautado[i], s = x[i]; if (!s || (o.reps != null && s.reps < Number(o.reps)) || (o.kg != null && s.kg < Number(o.kg) - 0.001 && !asistido)) return poner(i, {}); return poner(i, { ...(s.kg > 0 ? { kg: s.kg } : {}), reps: s.reps }); };
  const conDetalle = (d) => { const limpio = limpiarDetalle(d); return limpio ? { ...campos(pauta), series_detalle: limpio, ...agregadosDetalle(limpio), backoff_pct: null } : campos(pauta); };
  const progresion = { clase, suyas: tocaBajar ? unEscalonMenos(suyas) : suyas, objetivo, limite, ...(cambiaRpe ? { subeRpe: true } : {}), ...(tocaBajar ? { escalon: true } : {}) };
  const cerrar = (tipo, d, motivo, { avisos = [], alternativas = [], marca = null } = {}) => {
    const sinCambios = JSON.stringify(limpiarDetalle(d)) === JSON.stringify(limpiarDetalle(pautado));
    const plan = cambiaRpe ? `. Desde esta semana, a RPE ${num(objetivo)}` : '';
    return { tipo, propuesta: sinCambios ? campos(pauta) : conDetalle(d), motivo: `${motivo}${plan}`, orientativa: null, avisos, progresion: { ...progresion, ...(marca ? { marca } : {}) },
      alternativas: [...alternativas, ...(tipo === 'mantener' ? [] : [{ id: 'mantener', etiqueta: 'Mantener', propuesta: conDetalle(pautado.map((_, i) => igual(i))) }])] };
  };
  const todasIgual = () => pautado.map((_, i) => igual(i));
  const conRpe = x.filter((s) => s && s.rpe != null);
  const dura = conRpe.length ? Math.max(...conRpe.map((s) => s.rpe)) : null, rpe = (i) => x[i]?.rpe ?? dura;
  const poco = conRpe.length * 2 <= n;   // sin RPE en la mitad de las series o más (decisión del 18/11/2026: se queda igual)

  // ---- la semana del escalón ----
  if (tocaBajar) {
    const nuevas = unEscalonMenos(suyas);
    const kgs = x.map((s, i) => { if (!s || !(s.kg > 0)) return null; if (corporal) return sube(s.kg); if (poco || asistido) return s.kg; const k = aKg(rmDe(s.kg, s.reps, rpe(i)), nuevas[i], objetivo); return Math.max(s.kg, aPesoQueExiste(Math.min(k, s.kg * 1.1), s.kg, op)); });
    const lastre = completa && !conKg && corporal;
    return cerrar('subir', pautado.map((_, i) => poner(i, { ...(kgs[i] ? { kg: kgs[i] } : lastre ? { kg: 2.5 } : {}), reps: nuevas[i] })),
      `Mitad del bloque: un escalón menos de repeticiones (${lista(nuevas)})${kgs.some((k, i) => k > (x[i]?.kg || 0)) ? ` y ${enKg(kgs.filter((k) => k > 0))}` : lastre ? ' con 2,5 kg de lastre' : ' con los mismos kilos'}`, { marca: 'escalon' });
  }
  if (!conRpe.length) return cerrar('mantener', todasIgual(), 'Sin RPE apuntado: igual');
  if (poco) return cerrar('mantener', todasIgual(), 'Falta el RPE en la mitad de las series: igual');

  // ---- serie a serie: la que no llega y la que lleva semanas clavada ----
  // Una serie «falla» si se queda corta a RPE 9,5 o más; «clavada», tres semanas con lo mismo a RPE 9 o más sin que le cueste menos.
  // Si le pasa a la mitad de las series o más, vale para todas; si es una suelta, solo para ella
  const atras1 = previas.length ? previas[previas.length - 1] : null, s1 = atras1 && tieneDetalle(atras1.pauta) ? seriesDe(atras1.pauta, atras1.series) : [];
  const fallaEn = (p, ss, i) => { const o = p.series_detalle[i], s = ss[i]; return !!s && o?.reps != null && s.reps < Number(o.reps) && s.rpe != null && s.rpe >= 9.5; };
  const mismoKg = (a, c) => !!a && !!c && Math.abs(a.kg - c.kg) < 0.01;
  const falla = x.map((_, i) => fallaEn(pauta, x, i)), dosVeces = x.map((s, i) => falla[i] && s1.length === n && fallaEn(atras1.pauta, s1, i) && mismoKg(s, s1[i]));
  const ult = previas.length >= G.atasco.semanas - 1 ? previas.slice(-(G.atasco.semanas - 1)).map((h) => (tieneDetalle(h.pauta) ? seriesDe(h.pauta, h.series) : [])) : null;
  const clavada = x.map((s, i) => !!s && !!ult && s.kg > 0 && rpe(i) > limite && rpe(i) >= G.atasco.rpe && ult.every((w) => w.length === n && mismoKg(w[i], s) && w[i].reps >= s.reps && w[i].rpe != null && w[i].rpe >= G.atasco.rpe) && rpe(i) >= ult[0][i].rpe);
  const cuantas = (xs) => xs.filter(Boolean).length, mayoria = (xs) => cuantas(xs) * 2 >= n;
  const kg2 = x.map((s) => (s?.kg > 0 ? sube(s.kg) : null)), pctDe = (i) => (x[i]?.kg > 0 ? (Math.abs(kg2[i] - x[i].kg) / x[i].kg) * 100 : 0);
  const pct = Math.max(...x.map((_, i) => pctDe(i))), muyLigero = conKg && !corporal && !asistido && pct > G.muyLigeroPct;
  const k = x.map((s, i) => (s ? s.reps : Number(pautado[i].reps)) - suyas[i]), atras = Math.min(...k);

  if (mayoria(falla) && !mayoria(dosVeces)) return cerrar('mantener', pautado.map((_, i) => poner(i, x[i]?.kg > 0 ? { kg: x[i].kg } : {})), 'A RPE 10 y sin llegar a las repeticiones: se repite igual (si pasa otra semana, baja un salto)');
  if (mayoria(dosVeces) && !conKg) return cerrar('mantener', pautado.map((_, i) => poner(i, {})), 'Dos semanas sin llegar a las repeticiones y sin kilos que bajar: igual', { avisos: ['Dos semanas sin llegar y sin kilos que bajar: toca una variante más fácil'] });
  if (mayoria(dosVeces) && !muyLigero) { const kg = x.map((s) => baja(s.kg)); return cerrar('bajar', pautado.map((_, i) => poner(i, { kg: kg[i], reps: suyas[i] })), `Dos semanas sin llegar a las repeticiones: un salto menos, ${enKg(kg)} a ${lista(suyas)}`, { marca: 'baja_salto' }); }
  // (en los muy ligeros, una mancuerna menos es demasiado: vuelven a sus repeticiones con los mismos kilos)
  const menosPct = (s, i) => (muyLigero && k[i] > 0 ? s.kg : aPesoQueExiste(asistido ? s.kg * (1 + G.atasco.pct / 100) : s.kg * (1 - G.atasco.pct / 100), s.kg, op));
  if (conKg && mayoria(clavada)) {
    const kg = x.map(menosPct), igualKg = kg.every((y, i) => y === x[i].kg);
    return cerrar('bajar', pautado.map((_, i) => poner(i, { kg: kg[i], reps: suyas[i] })), igualKg ? `Tres semanas sin avanzar a RPE ${num(dura)}: vuelve a ${lista(suyas)} con los mismos kilos y remonta` : `Tres semanas sin avanzar a RPE ${num(dura)}: baja un ${G.atasco.pct} % (${enKg(kg)}) y remonta desde ahí`, { marca: 'atasco' });
  }

  // ---- lo que hace cada serie, y cómo se cuenta ----
  const TEXTO = { falta: 'sin hacer, igual', pasa: `igual (RPE por encima de ${num(limite)})`, espera: 'espera a las demás', mas: 'una repetición más', dos: 'le sobra, dos repeticiones más', recupera: 'recupera una repetición', vuelve: 'vuelve a sus repeticiones',
    baja_salto: 'dos semanas sin llegar, baja un salto', atasco: muyLigero ? 'tres semanas clavada, baja unas repeticiones y remonta' : 'tres semanas clavada, baja un salto y remonta', afloja: 'dos semanas sin llegar, baja dos repeticiones', repite: 'no llegó, repite', sube: 'sube de kilos', sube_menos: 'sube de kilos con una repetición menos', sube_varias: 'sube de kilos con menos repeticiones' };
  const acciones = [], dicho = {}, hacer = (i, a, cambio) => { acciones[i] = a; return poner(i, cambio); };
  const conLoSuyo = (i, reps) => ({ ...(x[i].kg > 0 ? { kg: x[i].kg } : {}), reps });
  const texto = () => {
    const g = []; acciones.forEach((a, i) => { const y = g.find((z) => z.a === a); if (y) y.ns.push(i + 1); else g.push({ a, ns: [i + 1] }); });
    const de = (a) => dicho[a] || TEXTO[a], todas = g.length === 1;
    const t = todas ? (dicho[`todas_${g[0].a}`] || `las ${n} series: ${de(g[0].a)}`) : g.map((y) => `${y.ns.length === 1 ? `serie ${y.ns[0]}` : `series ${y.ns.slice(0, -1).join(', ')} y ${y.ns[y.ns.length - 1]}`}: ${de(y.a)}`).join(' \u00b7 ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const fin = (d, extra = {}) => {
    const hay = (...as) => as.some((a) => acciones.includes(a));
    const tipo = hay('sube', 'sube_menos', 'sube_varias') ? 'subir' : hay('mas', 'dos', 'recupera', 'vuelve') ? 'reps' : hay('baja_salto', 'atasco', 'afloja') ? 'bajar' : 'mantener';
    const marca = hay('atasco') ? 'atasco' : hay('baja_salto') ? 'baja_salto' : null;
    return cerrar(tipo, d, texto(), { ...extra, ...(marca ? { marca } : {}) });
  };
  // Lo que le pasa a una serie suelta antes de mirar si avanza: no la hizo, no llegó, está clavada o se pasa de RPE
  const suelta = (i) => {
    const s = x[i];
    if (!s) return hacer(i, 'falta', {});
    if (dosVeces[i] && muyLigero && k[i] > 0) return hacer(i, 'afloja', conLoSuyo(i, Math.max(suyas[i], s.reps - 2)));
    if (dosVeces[i] && s.kg > 0) return hacer(i, 'baja_salto', { kg: baja(s.kg), reps: suyas[i] });
    if (falla[i]) return hacer(i, 'repite', s.kg > 0 ? { kg: s.kg } : {});
    if (clavada[i]) return hacer(i, 'atasco', muyLigero && k[i] > 0 ? conLoSuyo(i, Math.max(suyas[i], s.reps - 3)) : { kg: baja(s.kg), reps: suyas[i] });
    if (rpe(i) > limite) { acciones[i] = 'pasa'; return igual(i); }
    return null;
  };

  // ---- peso corporal, sin kilos: repeticiones y, en dominadas y fondos, lastre ----
  if (completa && !conKg) {
    const lastra = clase === 'basico' || corporal, meta = lastra ? 2 : 4;
    if (atras >= meta && dura <= limite && lastra) return cerrar('subir', pautado.map((_, i) => poner(i, { kg: 2.5, reps: suyas[i] })), `Dos repeticiones más en todas: 2,5 kg de lastre y vuelve a ${lista(suyas)}`, { marca: 'lastre' });
    if (atras >= meta && !lastra) return cerrar('tope', todasIgual(), `Las ${n} series: ya van muy por encima, le toca más carga`, { avisos: ['Ha sumado cuatro repeticiones en todas las series sin carga que subir: le toca lastre o una variante más difícil'] });
    dicho.todas_mas = `una repetición más en cada serie${lastra ? ' (a las dos, 2,5 kg de lastre)' : ''}`;
    return fin(pautado.map((_, i) => suelta(i) || (k[i] >= meta || k[i] > Math.max(atras, -1) ? hacer(i, 'espera', conLoSuyo(i, x[i].reps)) : hacer(i, 'mas', conLoSuyo(i, x[i].reps + 1)))));
  }

  // Cuántos saltos de kilos lleva cada serie desde la semana que escribió el coach
  const origen = [...previas].reverse().find((h) => h.delCoach === true && tieneDetalle(h.pauta)) || (previas.length && tieneDetalle(previas[0].pauta) ? previas[0] : null);
  const s0 = origen && origen.pauta.series_detalle.length === n ? seriesDe(origen.pauta, origen.series) : [];
  const saltos = x.map((s, i) => (s?.kg > 0 && s0[i]?.kg > 0 && kg2[i] !== s.kg ? Math.round((s.kg - s0[i].kg) / (kg2[i] - s.kg)) : 0));

  // ---- muy ligeros (el salto pasa del 20 %): a las cuatro de más sube una serie, y cuando vuelve a las suyas, la siguiente ----
  if (muyLigero) {
    // (cuatro de más, o las que hagan falta, hasta ocho, para que con el peso siguiente le salgan al menos cinco)
    const saldrian = (i) => Math.floor(repsCon(rmDe(x[i].kg, x[i].reps, rpe(i)), kg2[i], Math.min(9, limite)) + 0.75), bajo = Math.min(...saltos);
    const subida = saltos.map((y) => y > bajo), primeraAlta = k.findIndex((_, i) => !subida[i]), mas = k[primeraAlta] >= 4 && saldrian(primeraAlta) < 5 ? 8 : 4;
    const techo = suyas.map((r) => r + mas), listas = x.every((s, i) => subida[i] ? s.reps >= suyas[i] : s.reps >= techo[i]);
    if (listas && dura <= limite && saldrian(primeraAlta) < 4) return cerrar('tope', todasIgual(), `El peso siguiente (${num(kg2[primeraAlta], 2)} kg) es demasiado salto: con ${num(x[primeraAlta].kg, 2)} kg ya hace ${x[primeraAlta].reps}`, { avisos: ['El peso siguiente es demasiado salto: busca uno intermedio, una polea o una variante más difícil'] });
    const quien = listas && dura <= limite ? primeraAlta : -1;
    dicho.todas_mas = 'una repetición más en cada serie (con un salto tan grande, sube a las cuatro y de una serie en una)';
    return fin(pautado.map((_, i) => {
      const y = suelta(i); if (y) return y;
      const s = x[i];
      if (i === quien) {
        const reps = Math.max(1, suyas[i] - 6, Math.min(suyas[i] - 2, saldrian(i)));
        dicho.sube_varias = `sube a ${num(kg2[i], 2)} kg, a ${reps} repeticiones`; return hacer(i, 'sube_varias', { kg: kg2[i], reps });
      }
      if (subida[i] && s.reps < suyas[i]) return hacer(i, 'recupera', conLoSuyo(i, s.reps + 1));
      if (subida[i] || s.reps >= techo[i] || k[i] > Math.min(...k.filter((_, j) => !subida[j]))) return hacer(i, 'espera', conLoSuyo(i, s.reps));
      return rpe(i) <= facil ? hacer(i, 'dos', conLoSuyo(i, Math.min(techo[i], s.reps + 2))) : hacer(i, 'mas', conLoSuyo(i, s.reps + 1));
    }));
  }

  // Ninguna serie pasa en kilos a la anterior: si con el salto la pasaría, la espera
  const enOrden = (suben, res) => {
    for (let j = 0; j < suben.length; j++) {
      const i = suben[j], delante = i === 0 ? Infinity : suben.includes(i - 1) ? kg2[i - 1] : Number(res[i - 1]?.kg ?? Infinity);
      if (!asistido && kg2[i] > delante + 0.001) { res[i] = hacer(i, 'espera', conLoSuyo(i, x[i].reps)); suben.splice(j, 1); j = -1; }
    }
  };

  // ---- pequeños: una semana de repeticiones y, a la siguiente, kilos. Todas juntas; solo la que bajó un salto remonta por su cuenta ----
  if (clase === 'pequeno') {
    const ligero = pct > reglas.porSerie.cargaBajaPct, meta = ligero ? 3 : 1, arriba = Math.max(...saltos), sola = saltos.map((y) => y < arriba);
    const juntas = x.map((_, i) => i).filter((i) => !sola[i]), duraJ = Math.max(...juntas.map(rpe)), atrasJ = Math.min(...juntas.map((i) => k[i])), sobra = duraJ <= facil;
    const avanzan = conKg && duraJ <= limite && atrasJ >= 0 && (atrasJ >= meta || (sobra && !ligero)) && saltos.every((y) => y > arriba - 2);
    const avanza = (i) => (sola[i] ? conKg && rpe(i) <= limite && k[i] >= 0 && (k[i] >= meta || rpe(i) <= facil) : avanzan);
    if (x.every((_, i) => avanza(i))) return cerrar('subir', pautado.map((_, i) => poner(i, { kg: kg2[i], reps: suyas[i] })), `${atrasJ >= meta ? 'Suben' : 'Le sobra: suben'} los kilos, ${enKg(kg2)} a ${lista(suyas)}`);
    dicho.todas_mas = `una repetición más en cada serie${ligero ? ' (es ligero: sube a las tres)' : ' y, a la siguiente, kilos'}`;
    dicho.todas_dos = `le sobra: dos repeticiones más en cada serie (es ligero: sube a las tres)`;
    dicho.todas_vuelve = `le sobra: vuelve a ${lista(suyas)}`;
    const suben = [], res = pautado.map((_, i) => {
      const y = suelta(i); if (y) return y;
      const s = x[i], facilA = sola[i] ? rpe(i) <= facil : sobra;
      if (avanza(i)) { suben.push(i); return null; }
      if (s.reps < suyas[i]) return facilA ? hacer(i, 'vuelve', conLoSuyo(i, suyas[i])) : hacer(i, 'recupera', conLoSuyo(i, s.reps + 1));
      if (k[i] >= meta || (!sola[i] && k[i] > atrasJ)) return hacer(i, 'espera', conLoSuyo(i, s.reps));
      return facilA && ligero ? hacer(i, 'dos', conLoSuyo(i, Math.min(suyas[i] + meta, s.reps + 2))) : hacer(i, 'mas', conLoSuyo(i, s.reps + 1));
    });
    enOrden(suben, res);
    suben.forEach((i) => { res[i] = hacer(i, 'sube', { kg: kg2[i], reps: suyas[i] }); });
    dicho.sube = `sube${suben.length > 1 ? 'n' : ''} a ${enKg(suben.map((i) => kg2[i]))} con sus repeticiones (${lista(suben.map((i) => suyas[i]))})`;
    return fin(res, ligero && conKg && dura <= limite ? { alternativas: [{ id: 'subir_carga', etiqueta: 'Subir carga', propuesta: conDetalle(pautado.map((_, i) => poner(i, { kg: kg2[i], reps: suyas[i] }))) }] } : {});
  }

  // ---- grandes y básicos: kilos y una repetición menos, y a la siguiente la recuperan. La que se pasa de RPE repite y las
  // demás siguen, sin alejarse más de dos saltos de la que va más atrás ----
  const enPie = x.map((s, i) => !!s && rpe(i) > facil), menor = Math.min(...saltos.filter((_, i) => enPie[i]), Infinity);
  const granSalto = (i) => !corporal && !asistido && pctDe(i) > G.granSaltoPct;
  // Con un salto grande (mancuernas), antes una repetición más; y las que hagan falta para que con los kilos nuevos no baje más de tres
  const conNuevos = (i) => Math.floor(repsCon(rmDe(x[i].kg, x[i].reps, rpe(i)), kg2[i], objetivo) + 0.75) - suyas[i];
  const techo = (i) => (clase === 'grande' ? Math.max(suyas[i], Math.min(suyas[i] + 4, G.maxRepsGrande)) : suyas[i] + 2);
  const grande = granSalto(0) || (!x[0] && x.some((_, i) => granSalto(i)));
  const lista1 = (i) => !grande || rpe(i) <= facil || (x[i].reps >= Math.min(suyas[i] + 1, techo(i)) && (conNuevos(0) >= -3 || x[i].reps >= techo(i)));
  const res = pautado.map((_, i) => suelta(i)), suben = [];
  x.forEach((s, i) => {
    if (res[i]) return;
    if (s.reps < suyas[i]) { res[i] = rpe(i) <= facil ? hacer(i, 'vuelve', conLoSuyo(i, suyas[i])) : hacer(i, 'recupera', conLoSuyo(i, s.reps + 1)); return; }
    if (!(s.kg > 0)) { res[i] = hacer(i, 'espera', conLoSuyo(i, s.reps)); return; }
    if (saltos[i] - menor >= 2) { res[i] = hacer(i, 'espera', conLoSuyo(i, s.reps)); return; }
    if (!lista1(i)) { res[i] = hacer(i, 'mas', conLoSuyo(i, s.reps + 1)); return; }
    suben.push(i);
  });
  // Con un salto grande (mancuernas), todas a la vez o ninguna: de una en una se quedarían muy desiguales. Solo la que va muy
  // sobrada (la que bajó un salto, por ejemplo) no espera
  if (grande && suben.length && suben.length < n) suben.splice(0).forEach((i) => { if (rpe(i) <= facil - 1) suben.push(i); else res[i] = hacer(i, 'espera', conLoSuyo(i, x[i].reps)); });
  enOrden(suben, res);
  if (suben.length) {
    const masDura = Math.max(...suben.map(rpe)), sobra = masDura <= facil;
    const menos = grande ? Math.max(-3, Math.min(sobra ? 0 : -1, conNuevos(suben[0]))) : sobra ? 0 : -1;
    const a = menos === 0 ? 'sube' : menos === -1 ? 'sube_menos' : 'sube_varias';
    suben.forEach((i) => { res[i] = hacer(i, a, { kg: kg2[i], reps: Math.max(1, suyas[i] + menos) }); });
    const ks = enKg(suben.map((i) => kg2[i])), rs = lista(suben.map((i) => Math.max(1, suyas[i] + menos)));
    dicho.sube = `sube${suben.length > 1 ? 'n' : ''} a ${ks} con las mismas repeticiones`;
    dicho.sube_menos = `sube${suben.length > 1 ? 'n' : ''} a ${ks} con una repetición menos (${rs})`;
    dicho.sube_varias = `sube${suben.length > 1 ? 'n' : ''} a ${ks} con ${-menos} repeticiones menos (${rs})`;
    dicho.todas_sube = `suben los kilos con las mismas repeticiones: ${ks}`;
    dicho.todas_sube_menos = `suben los kilos y una repetición menos: ${ks} a ${rs}`;
    dicho.todas_sube_varias = `suben los kilos y ${-menos} repeticiones menos: ${ks} a ${rs}`;
  }
  dicho.todas_mas = `el salto es grande (un ${num(Math.round(pctDe(0)))} %): antes, una repetición más en cada serie`;
  dicho.todas_recupera = `recupera una repetición en cada serie, camino de ${lista(suyas)}`;
  dicho.todas_vuelve = `le sobra: vuelve a ${lista(suyas)}`;
  dicho.todas_pasa = `a RPE ${num(dura)}, con ${num(objetivo)} pautado: repite los mismos kilos`;
  return fin(res);
}
const esDominada = (nombre) => /dominada|chin.?up|pull.?up/i.test(nombre || '');
