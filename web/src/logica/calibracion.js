// (3/12/2026, capítulo de esfuerzo, entrega 2) La serie de referencia y la calibración: cuánto le sobraba de verdad a cada
// atleta frente a lo que dice. Funciones puras, probadas en test/calibracion.test.mjs. Reglas y frases aprobadas por Pelayo
// el 3/12/2026 (15:03; decisiones D y E). En la app no sale el libro del que sale el capítulo ni su autor.
//
// La serie de referencia: en la última serie de un ejercicio seguro (máquina, polea o uno pequeño; nunca un básico ni uno
// por tiempo), hace sus repeticiones de siempre y, sin parar, sigue hasta que no le sale otra bien hecha. Lo que hace de
// más es lo que le sobraba de verdad. En FBE Esencial la propone la app; en FBE Equipo la pide su coach y la app no toca nada.
import { tipoDe } from './seleccion.js';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const DIA = 864e5;
const dias = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DIA);

// ---------- Lo que le sobraba ----------
// hechas: las repeticiones de la serie de referencia (hasta el límite); usuales: las que venía haciendo en esa serie
export const sobrabanDeVerdad = ({ hechas, usuales }) => {
  const h = num(hechas), u = num(usuales);
  return h == null || u == null ? null : Math.max(0, Math.round(h - u));
};
// Lo que venía diciendo que le sobraba: 10 − RPE de sus últimas series de ese ejercicio (la mediana de hasta tres); sin
// ninguna apuntada, lo pautado ({ rpe_objetivo, rir_objetivo }); sin eso, null
export function sobrabanDicho({ rpes = [], pauta = null } = {}) {
  const xs = rpes.map(num).filter((x) => x != null && x >= 5 && x <= 10).slice(0, 3).sort((a, b) => a - b);
  if (xs.length) return Math.round((10 - xs[Math.floor((xs.length - 1) / 2)]) * 2) / 2;
  const r = num(pauta?.rpe_objetivo), i = num(pauta?.rir_objetivo);
  return r != null ? Math.max(0, 10 - r) : i != null ? Math.max(0, i) : null;
}

// ---------- La lectura de una serie de referencia ----------
// → { clave, dif, titulo, texto(…), accion, semanas: en cuántas toca la siguiente, otro: en otro ejercicio }
//   bien: lo mismo, una arriba o abajo · algo: 2 o 3 más · mucho: 4 o más · justo: 2 o más de menos
export const LECTURAS = {
  bien: { titulo: 'Calculas bien', accion: null, semanas: 8, otro: false },
  algo: { titulo: 'Te quedas algo corto', accion: 'salto', semanas: 4, otro: true },
  mucho: { titulo: 'Te sobraban muchas más', accion: 'recalcular', semanas: 2, otro: true },
  justo: { titulo: 'Vas más justo de lo que apuntas', accion: 'no_subir', semanas: 6, otro: false },
};
const n0 = (x) => String(Math.round(x * 2) / 2).replace('.', ',');
export function lecturaReferencia({ real, dicho, ejercicio = '' } = {}) {
  const r = num(real), d = num(dicho);
  if (r == null || d == null) return null;
  const dif = r - d;
  const clave = dif >= 4 ? 'mucho' : dif >= 2 ? 'algo' : dif <= -2 ? 'justo' : 'bien';
  const e = String(ejercicio || '').toLowerCase() || 'este ejercicio';
  const texto = clave === 'bien' ? 'Calculas bien: te sobraba lo que decías.'
    : clave === 'algo' ? `Te quedas algo corto: te sobraban ${n0(r)}, no ${n0(d)}. ¿Subimos un salto en ${e}?`
      : clave === 'mucho' ? `Te sobraban muchas más: ${n0(r)}, no ${n0(d)}. Te ajusto el peso de ${e} para la semana que viene.`
        : `Vas más justo de lo que apuntas. Esta semana no subimos en ${e}.`;
  return { clave, dif, real: r, dicho: d, texto, ...LECTURAS[clave] };
}

// ---------- La calibración del atleta ----------
// refs: sus series de referencia, [{ fecha, real, dicho }] (y, en FBE Equipo, lo que vio su coach al corregir un vídeo,
// con ojo: true). Manda la más reciente (cada referencia nueva sustituye a la anterior); pasadas CADUCA_SEMANAS, ya no vale.
// → { clave: 'bien' | 'corto2' | 'corto4', texto, puntos (lo que se corrige su RPE: tope, dos), dif, fecha, ojo } | null
export const TOPE_CALIBRACION = 2;
export const CADUCA_SEMANAS = 16;
export const TEXTO_CALIBRACION = { bien: 'Calcula bien', corto2: 'Se queda corto unas 2', corto4: 'Se queda corto 4 o más' };
export function calibracionDe(refs = [], { hoy = null } = {}) {
  const validas = (refs || []).filter((x) => x && x.fecha && num(x.real) != null && num(x.dicho) != null)
    .filter((x) => !hoy || dias(String(x.fecha).slice(0, 10), hoy) <= CADUCA_SEMANAS * 7)
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const u = validas[0];
  if (!u) return null;
  const dif = num(u.real) - num(u.dicho);
  const clave = dif >= 4 ? 'corto4' : dif >= 2 ? 'corto2' : 'bien';
  return { clave, texto: TEXTO_CALIBRACION[clave], puntos: clave === 'bien' ? 0 : Math.min(TOPE_CALIBRACION, Math.floor(dif)), dif, fecha: String(u.fecha).slice(0, 10), ojo: !!u.ojo };
}
// Su RPE, leído con su calibración: «RPE 8 (calibrado, 6)». Nunca por debajo de 5 ni si apuntó el límite (10 es 10)
export function rpeCalibrado(rpe, cal) {
  const r = num(rpe);
  if (r == null || !cal || !(cal.puntos > 0) || r >= 10) return r;
  return Math.max(5, r - cal.puntos);
}

// ---------- Señales de que se queda corto (sin esperar a la serie de referencia) ----------
// semanas: de la más reciente a la más antigua, [{ ejercicios: { [id]: { nombre, series: [{ kg, reps, rpe }] } } }]
// → [{ clave: 'calcadas' | 'salto' | 'largas' | 'plano', ejercicio_id, nombre, motivo, n }]
export const SENALES = { calcadasSeries: 3, calcadasRpe: 8, salto: 3, planoSemanas: 3, planoSeries: 12, largasReps: 12, largasSemanas: 3, largasSeries: 2 };
const hechas = (ss) => (ss || []).filter((s) => num(s.reps) != null && num(s.reps) > 0);
export function senalesCorto(semanas = []) {
  const out = [];
  const [w0, w1] = semanas;
  // (a) series calcadas: tres o más series con el mismo peso, las mismas repeticiones y el mismo esfuerzo alto, dos semanas seguidas
  const calcada = (e) => {
    const ss = hechas(e?.series);
    if (ss.length < SENALES.calcadasSeries) return false;
    const k = (s) => `${num(s.kg) ?? ''}|${num(s.reps)}|${num(s.rpe) ?? ''}`;
    return ss.every((s) => num(s.rpe) != null && num(s.rpe) >= SENALES.calcadasRpe && num(s.rpe) < 10 && k(s) === k(ss[0]));
  };
  for (const [id, e] of Object.entries(w0?.ejercicios || {})) {
    if (e.por_tiempo) continue;
    if (calcada(e) && calcada(w1?.ejercicios?.[id])) out.push({ clave: 'calcadas', ejercicio_id: id, nombre: e.nombre, motivo: 'series calcadas dos semanas seguidas' });
    // (b) un salto de repeticiones: tres o más que la semana anterior con el mismo peso y diciendo lo mismo
    const a = hechas(e.series), b = hechas(w1?.ejercicios?.[id]?.series);
    if (a.length && b.length) {
      const mejor = (ss) => ss.reduce((m, s) => (num(s.reps) > num(m.reps) ? s : m), ss[0]);
      const x = mejor(a), y = mejor(b);
      const n = num(x.reps) - num(y.reps);
      if (num(x.kg) != null && num(x.kg) === num(y.kg) && num(x.rpe) != null && num(x.rpe) === num(y.rpe) && n >= SENALES.salto && !out.some((o) => o.ejercicio_id === id)) {
        out.push({ clave: 'salto', ejercicio_id: id, nombre: e.nombre, n, motivo: `${n} repeticiones más que la semana pasada con el mismo peso` });
      }
    }
  }
  // (d) (4/12/2026, capítulo de carga y repeticiones, punto 15) series largas (más de 12) en un ejercicio, tres semanas con el
  // mismo esfuerzo apuntado en todas y sin avanzar (ni más kilos ni más repeticiones): en las series largas es donde peor se
  // calcula lo que sobra
  const tresL = semanas.slice(0, SENALES.largasSemanas);
  if (tresL.length === SENALES.largasSemanas) {
    for (const [id, e] of Object.entries(w0?.ejercicios || {})) {
      if (e.por_tiempo || out.some((o) => o.ejercicio_id === id)) continue;
      const porSemana = tresL.map((w) => hechas(w?.ejercicios?.[id]?.series));
      if (porSemana.some((ss) => ss.length < SENALES.largasSeries || ss.some((s) => num(s.reps) <= SENALES.largasReps || num(s.rpe) == null || num(s.rpe) >= 10))) continue;
      const rpes = porSemana.flat().map((s) => num(s.rpe));
      if (!rpes.every((r) => r === rpes[0])) continue;
      const kgMax = (ss) => Math.max(...ss.map((s) => num(s.kg) ?? 0)), repsMax = (ss) => Math.max(...ss.map((s) => num(s.reps)));
      const [ahora, , antes] = porSemana;
      if (kgMax(ahora) > kgMax(antes) || (kgMax(ahora) === kgMax(antes) && repsMax(ahora) > repsMax(antes))) continue;
      out.push({ clave: 'largas', ejercicio_id: id, nombre: e.nombre, motivo: 'series largas y siempre el mismo esfuerzo apuntado, sin avanzar' });
    }
  }
  // (c) siempre el mismo esfuerzo en todo, tres semanas
  const tres = semanas.slice(0, SENALES.planoSemanas);
  if (tres.length === SENALES.planoSemanas) {
    const rpes = tres.flatMap((w) => Object.values(w?.ejercicios || {}).filter((e) => !e.por_tiempo).flatMap((e) => hechas(e.series).map((s) => num(s.rpe))));
    if (rpes.length >= SENALES.planoSeries && rpes.every((r) => r != null && r === rpes[0]) && tres.every((w) => Object.values(w?.ejercicios || {}).some((e) => hechas(e.series).length))) {
      out.push({ clave: 'plano', ejercicio_id: null, nombre: null, motivo: 'el mismo esfuerzo en todo desde hace tres semanas' });
    }
  }
  return out;
}
// Para el coach (FBE Equipo): «{Atleta} puede estar quedándose corto en {ejercicio}: {motivo}.»
export const textoSenal = (atleta, s) => `${atleta} puede estar quedándose corto${s.nombre ? ` en ${String(s.nombre).toLowerCase()}` : ''}: ${s.motivo}.${s.clave === 'largas' ? ' Pídele una serie de referencia.' : ''}`;

// ---------- Quién puede y en qué ejercicio ----------
// (decisión E) Nunca a quien marcó «Tengo la tensión alta», a embarazadas o en posparto, ni a quien necesitó el visto bueno
// médico en el cribado; su coach puede activarla (o quitarla) a mano en su ficha: permiso === true | false manda.
export function puedeReferencia({ permiso = null, tensionAlta = false, embarazo = false, posparto = false, vistoBuenoMedico = false } = {}) {
  if (permiso === true || permiso === false) return permiso;
  return !(tensionAlta || embarazo || posparto || vistoBuenoMedico);
}
// Un ejercicio vale para una serie de referencia: no es básico ni va por tiempo (máquina, polea o uno pequeño)
const GRANDES = /sentadilla|peso muerto|press (de )?banca|press militar con barra|press militar de pie|dominadas?|fondos|hip thrust con barra|zancadas?|b[u\u00fa]lgara/i;
export function valeParaReferencia(ej) {
  if (!ej || ej.por_tiempo) return false;
  const t = tipoDe(ej);
  if (!t || t === 'basico') return false;
  return !GRANDES.test(String(ej.nombre || ''));
}

// ---------- Cuándo toca (FBE Esencial) ----------
export const REFERENCIA = { primeraSemana: 6, semanasEjercicio: 4, cada: 6, porSemana: 2, tresNo: 3, pausaSemanas: 8, trasParon: 2 };
// estado (en este móvil): { ultima: 'AAAA-MM-DD' | null, proxima: 'AAAA-MM-DD' | null, otro: id del ejercicio de la última
//   si la siguiente va en otro, noes: [fechas de «Hoy no» seguidas], pausa: 'AAAA-MM-DD' hasta cuándo no insistir }
// → { toca: true } | { toca: false, por: motivo }
export function tocaReferencia({ puede = true, semanaDelPlan = null, primeras = false, descarga = false, suave = false, enfermo = false, semanasDesdeParon = null,
  hechasEstaSemana = 0, hechaEnSesion = false, estado = {}, senales = [], hoy } = {}) {
  const no = (por) => ({ toca: false, por });
  if (!puede) return no('permiso');
  if (primeras || semanaDelPlan == null || semanaDelPlan < REFERENCIA.primeraSemana) return no('pronto');
  if (descarga) return no('descarga');
  if (suave) return no('suave');
  if (enfermo) return no('enfermo');
  if (semanasDesdeParon != null && semanasDesdeParon < REFERENCIA.trasParon) return no('paron');
  if (hechaEnSesion) return no('sesion');
  if (hechasEstaSemana >= REFERENCIA.porSemana) return no('semana');
  if (estado?.pausa && hoy < estado.pausa) return no('pausa');
  // con una señal de quedarse corto, se adelanta (pero no dos veces en la misma semana por la misma señal)
  if (senales.length && (!estado?.ultima || dias(estado.ultima, hoy) >= 7)) return { toca: true, por: 'senal' };
  if (!estado?.ultima) return { toca: true, por: 'primera' };
  const proxima = estado.proxima || null;
  if (proxima ? hoy >= proxima : dias(estado.ultima, hoy) >= REFERENCIA.cada * 7) return { toca: true, por: 'turno' };
  return no('aun');
}
// En qué ejercicio, de los de la sesión: [{ id, ejercicio, semanasHaciendolo, ultimaReferencia: fecha | null, molestia: bool }]
// Primero, el que tenga una señal; si no, el que lleve más tiempo sin referencia y, entre iguales, el de rango de repeticiones
// más alto (capítulo de carga: en las series largas es donde peor se calcula lo que sobra). Nunca con una molestia abierta en su zona,
// ni el de la última vez si la siguiente toca en otro. → el candidato | null
// (capítulo de técnicas avanzadas, punto 10) un ejercicio con una técnica en la última serie no da una serie de referencia
const conTecnica = (c) => /T\u00e9cnica \(\u00faltima serie\)/.test(String(c?.pauta?.notas_coach ?? c?.notas_coach ?? ''));
export function eligeReferencia(candidatos = [], { senales = [], otro = null } = {}) {
  const validos = (candidatos || []).filter((c) => c && valeParaReferencia(c.ejercicio) && !c.molestia && !conTecnica(c) && (c.semanasHaciendolo ?? 0) >= REFERENCIA.semanasEjercicio && c.id !== otro && c.ejercicio?.id !== otro);
  if (!validos.length) return null;
  const conSenal = validos.find((c) => senales.some((s) => s.ejercicio_id && (s.ejercicio_id === c.ejercicio?.id || s.ejercicio_id === c.id)));
  if (conSenal) return conSenal;
  const tope = (c) => Number(c.repsMax ?? c.pauta?.reps_max) || 0;
  return [...validos].sort((a, b) => String(a.ultimaReferencia || '').localeCompare(String(b.ultimaReferencia || '')) || tope(b) - tope(a))[0];
}
// Tras contestar: el estado que se guarda. respuesta: 'hecha' (con su lectura) | 'no' («Hoy no»)
export function trasReferencia(estado = {}, { respuesta, lectura = null, ejercicioId = null, hoy }) {
  const mas = (d) => new Date(Date.parse(`${hoy}T12:00:00Z`) + d * DIA).toISOString().slice(0, 10);
  if (respuesta === 'no') {
    const noes = [...(estado.noes || []), hoy].slice(-REFERENCIA.tresNo);
    // a la tercera, la app deja de insistir ocho semanas; antes, vuelve la semana siguiente
    return noes.length >= REFERENCIA.tresNo ? { ...estado, noes: [], pausa: mas(REFERENCIA.pausaSemanas * 7) } : { ...estado, noes, pausa: mas(7) };
  }
  const semanas = lectura?.semanas ?? REFERENCIA.cada;
  return { ultima: hoy, proxima: mas(semanas * 7), otro: lectura?.otro ? ejercicioId : null, noes: [], pausa: null };
}

// ---------- La tarjeta (frases aprobadas) ----------
export const TITULO_REFERENCIA = 'Tu serie de referencia';
export const textoReferencia = ({ ejercicio = '', reps = null, coach = false } = {}) => `${coach ? 'Tu coach te pide una serie de referencia. ' : ''}Hoy, en la última serie de ${String(ejercicio).toLowerCase()}: haz tus ${reps ?? ''} repeticiones y, sin parar, sigue hasta que no te salga otra bien hecha. Suelta el aire en cada subida. Si la técnica se rompe o algo te molesta, para.`.replace('tus  repeticiones', 'tus repeticiones');
export const PARA_QUE_REFERENCIA = 'Así la app sabe cuánto te sobraba de verdad y calcula mejor tus pesos.';

// ---------- Para el motor de FBE Esencial (decisión D) ----------
// Las series que apuntó, leídas con lo que se sabe de verdad, antes de pasarlas al motor (que no cambia):
//   · la serie de referencia entra como sus repeticiones de siempre con lo que le sobraba de verdad (RPE = 10 − real): si
//     le sobraban muchas, el motor sube con sus reglas y sus topes de siempre; si iba más justo, frena solo; y hacer más
//     repeticiones hasta el límite no cuenta como pasarse. Si se quedó «algo corto», solo cuenta así si tocó «Subir»
//     (subir === true); con «Ahora no», entra como venía diciendo (RPE = 10 − dicho).
//   · las demás, con su calibración (RPE − puntos; tope, dos), hasta la siguiente serie de referencia.
// seriesPorPauta: { [pautaId]: [{ numero, kg, reps, rpe, … }] }; referencias: [{ sesion_ejercicio_id, numero, usuales, real, dicho, subir }]
// → lo mismo, con reps y rpe corregidos (y referencia: true en la que lo es). No toca lo que no tiene RPE.
export function seriesCalibradas(seriesPorPauta = {}, { referencias = [], calibracion = null } = {}) {
  const ref = new Map((referencias || []).filter((r) => r && r.sesion_ejercicio_id).map((r) => [`${r.sesion_ejercicio_id}|${r.numero}`, r]));
  if (!ref.size && !(calibracion?.puntos > 0)) return seriesPorPauta;
  // el RPE de verdad de la serie de referencia con sus repeticiones de siempre (calculando bien, o algo corto sin «Subir»: lo que decía)
  const rpeDe = (r) => {
    const l = lecturaReferencia({ real: r.real, dicho: r.dicho });
    const sobraban = !l || l.clave === 'bien' || (l.clave === 'algo' && r.subir !== true) ? num(r.dicho) : num(r.real);
    return sobraban == null ? null : Math.max(5, Math.min(10, 10 - sobraban));
  };
  const out = {};
  for (const [pid, ss] of Object.entries(seriesPorPauta || {})) {
    // (si a la última le sobraban tantas, a las de antes, con el mismo peso y esas repeticiones o menos, también)
    const suya = (ss || []).map((s) => [s, ref.get(`${pid}|${s.numero}`)]).find(([, r]) => r);
    const techo = suya ? { rpe: rpeDe(suya[1]), kg: num(suya[0].kg), numero: Number(suya[0].numero), reps: num(suya[1].usuales) } : null;
    out[pid] = (ss || []).map((s) => {
      const r = ref.get(`${pid}|${s.numero}`);
      if (r) { const x = rpeDe(r); return { ...s, reps: num(r.usuales) ?? s.reps, rpe: x == null ? s.rpe : x, referencia: true }; }
      if (s.rpe == null || s.rpe === '') return s;
      let c = rpeCalibrado(s.rpe, calibracion);
      if (techo && techo.rpe != null && Number(s.numero) < techo.numero && num(s.kg) === techo.kg && (techo.reps == null || num(s.reps) <= techo.reps)) c = Math.min(c, techo.rpe);
      return c === num(s.rpe) ? s : { ...s, rpe: c, calibrada: true };
    });
  }
  return out;
}
