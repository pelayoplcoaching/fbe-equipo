// (4/12/2026, capítulo de periodización, entrega 2: FBE Equipo, sin base; aprobado por Pelayo a las 10:02) Herramientas y
// avisos para el coach: el foco de la semana ordena la propuesta (punto 11, decisión C), «N semanas sin descarga» y su
// aviso (12, decisión B), lo importante primero (14) y ondular la semana (15). La app no cambia programas: propone,
// avisa y rellena cuando el coach lo pide. Lógica pura.
import { NOMBRE_GRUPO } from './calculos.js';

// ---------- (11) El foco, con efecto: solo ordena cuál es la propuesta principal y cuál la alternativa ----------
// r: la propuesta del motor para un ejercicio ({ tipo, propuesta, motivo, alternativas }); foco: el de la semana que se
// prepara; base: la pauta de la que parte → r reordenado (o r tal cual)
export const MOTIVO_FOCO = { volumen: 'Semana de volumen: primero, una serie más.', intensidad: 'Semana de intensidad: primero, los kilos.' };
export const TOPE_SERIES_FOCO = 5;
export function ordenarPorFoco(r, foco, base = {}) {
  if (!r || !r.propuesta || (foco !== 'volumen' && foco !== 'intensidad')) return r;
  const alts = r.alternativas || [];
  if (foco === 'volumen' && r.tipo === 'subir' && !Array.isArray(r.propuesta.series_detalle)) {
    const series = Number(base.series) || Number(r.propuesta.series) || 0;
    if (!(series >= 1) || series >= TOPE_SERIES_FOCO) return r;
    const mantener = alts.find((a) => a.id === 'mantener')?.propuesta || { ...base };
    return { ...r, tipo: 'series', propuesta: { ...mantener, series: series + 1 }, motivo: `${MOTIVO_FOCO.volumen} ${r.motivo}`,
      alternativas: [{ id: 'subir', etiqueta: 'Subir kilos', propuesta: r.propuesta }, ...alts.filter((a) => a.id !== 'subir')].slice(0, 2) };
  }
  if (foco === 'intensidad' && r.tipo === 'series') {
    const subir = alts.find((a) => a.id === 'subir');
    if (!subir) return r;
    return { ...r, tipo: 'subir', propuesta: subir.propuesta, motivo: `${MOTIVO_FOCO.intensidad} ${r.motivo}`,
      alternativas: [...alts.filter((a) => a.id === 'mantener').map((a) => ({ ...a, etiqueta: 'Sumar repeticiones' })), { id: 'series', etiqueta: 'Una serie más', propuesta: r.propuesta }].slice(0, 2) };
  }
  return r;
}

// ---------- (12) Las descargas: la cuenta y el aviso ----------
// Siempre a la vista: «9 semanas sin descarga.» El aviso, solo con 8 semanas (6 en un atleta avanzado) y, a la vez, al
// menos una señal de fatiga (las del motor). Nunca en su primer año ni si la mayoría de sus series quedan lejos del límite.
export const AVISO_DESCARGA = { semanas: 8, avanzado: 6 };
export const textoSinDescarga = (n) => (Number(n) >= 1 ? `${n} ${Number(n) === 1 ? 'semana' : 'semanas'} sin descarga.` : null);
export function avisoDescarga({ semanas = null, senales = [], nivel = null, experiencia = null, lejos = false, atleta = 'El atleta' } = {}) {
  const n = Number(semanas);
  if (!(n >= 1) || !senales?.length || lejos || nivel === 'novato' || ['ninguna', 'menos_1'].includes(experiencia)) return null;
  if (n < (nivel === 'avanzado' ? AVISO_DESCARGA.avanzado : AVISO_DESCARGA.semanas)) return null;
  const s = String(senales[0]?.texto || senales[0] || '');
  return `${atleta} lleva ${n} semanas sin descarga y ${s.charAt(0).toLowerCase()}${s.slice(1)}.`;
}

// ---------- (14) Lo importante, primero (en «Antes de publicar») ----------
// sesiones: [{ id, nombre, dia_previsto }]; pautas: { sesion_id: [{ ejercicio_id, orden }] }; ejercicios: { id: ejercicio };
// objetivos: los ejercicios de sus objetivos en curso ([id]); prioridad: los músculos en especialización ([grupo])
export function avisosPrioridad({ sesiones = [], pautas = {}, ejercicios = {}, objetivos = [], prioridad = [] } = {}) {
  const out = [];
  const objs = new Set(objetivos || []);
  for (const s of sesiones || []) {
    const ps = [...(pautas?.[s.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    ps.forEach((p, i) => {
      if (i >= 2 && objs.has(p.ejercicio_id)) out.push({ sesion: s.nombre || '', clave: 'objetivo', texto: `${ejercicios[p.ejercicio_id]?.nombre || 'Un ejercicio'} es su objetivo y va el ${i + 1}.º en ${s.nombre || 'esa sesión'}: lo que más importa, al principio.` });
    });
  }
  // la sesión más dura de un músculo prioritario (la que más series le da), en el tercer día seguido, habiendo un día después
  // de descansar: con los días que tiene previstos
  const dias = (sesiones || []).filter((s) => s.dia_previsto).map((s) => String(s.dia_previsto).slice(0, 10));
  if (dias.length === (sesiones || []).length && dias.length >= 3) {
    const hay = new Set(dias);
    const menos = (d, k) => new Date(Date.parse(`${d}T12:00:00Z`) - k * 864e5).toISOString().slice(0, 10);
    const tercero = (d) => hay.has(menos(d, 1)) && hay.has(menos(d, 2));
    const trasDescanso = dias.some((d) => !hay.has(menos(d, 1)));
    for (const g of prioridad || []) {
      let mejor = null, max = 0;
      for (const s of sesiones) {
        const n = (pautas?.[s.id] || []).filter((p) => (ejercicios[p.ejercicio_id]?.grupos_musculares || [])[0] === g).reduce((t, p) => t + (Number(p.series) || 0), 0);
        if (n > max) { max = n; mejor = s; }
      }
      if (mejor && trasDescanso && tercero(String(mejor.dia_previsto).slice(0, 10))) {
        out.push({ sesion: mejor.nombre || '', clave: 'prioridad', texto: `${NOMBRE_GRUPO[g] || g} es su prioridad y su sesión más dura cae en el tercer día seguido.` });
      }
    }
  }
  return out;
}

// ---------- (15) Ondular la semana ----------
// Un ejercicio que se repite en dos o tres sesiones: «Pesado, medio y ligero» reparte su rango en tramos (el pesado, el
// primer día). Con 6-12 y tres sesiones: 6-8, 8-10 y 10-12; con dos, el tramo bajo y el alto. El esfuerzo no cambia y no se
// sale de su rango. → [{ reps_min, reps_max }] en el orden de las sesiones | null
export const BOTON_ONDULAR = 'Pesado, medio y ligero';
export function tramosOndular(min, max, veces) {
  const a = Number(min), b = Number(max), k = Number(veces);
  if (!(a >= 1) || !(b > a) || !(k >= 2 && k <= 3)) return null;
  const ancho = (b - a) / k;
  if (ancho < 1) return null;
  return Array.from({ length: k }, (_, i) => ({ reps_min: Math.round(a + ancho * i), reps_max: i === k - 1 ? b : Math.round(a + ancho * (i + 1)) }));
}
// Los que se repiten esa semana: { ejercicio_id: [pauta, …] } (dos o tres veces, en el orden de las sesiones)
export function repetidos(sesiones = [], pautas = {}) {
  const por = {};
  for (const s of [...(sesiones || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))) for (const p of pautas?.[s.id] || []) (por[p.ejercicio_id] ||= []).push(p);
  return Object.fromEntries(Object.entries(por).filter(([, xs]) => xs.length >= 2 && xs.length <= 3));
}
// La sugerencia de variante: «{Ejercicio}, {n} veces esta semana: en la segunda puedes poner una variante ({variantes}).»
export const textoVariante = (nombre, n, variantes = []) => `${nombre}, ${n} veces esta semana: en la segunda puedes poner una variante (${variantes.slice(0, 3).join(', ')}).`;
// Semanas seguidas de trabajo normal hasta la semana hecha (base), dentro de su bloque: vuelven a cero con una descarga o
// una semana hecha a menos de la mitad (d: el bloque completo, { semanas, sesiones: { semana_id: [sesión] } })
export function semanasSinDescarga(d, base) {
  if (!d || !base) return null;
  const ws = [...(d.semanas || [])].filter((w) => (w.numero ?? 0) <= (base.numero ?? 0)).sort((a, b) => (b.numero ?? 0) - (a.numero ?? 0));
  let n = 0;
  for (const w of ws) {
    if (w.foco === 'descarga') break;
    const ss = (d.sesiones?.[w.id] || []).filter((s) => (s.tipo || 'fuerza') === 'fuerza');
    if (ss.length && ss.filter((s) => s.completada).length * 2 < ss.length) break;
    n += 1;
  }
  return n;
}
