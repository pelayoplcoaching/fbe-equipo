// (3/12/2026, capítulo de distribución y frecuencia, entrega 1) Cómo quedan repartidas las series de cada músculo en la
// semana: cuántas caen el mismo día, cuántos días le toca y si dos sesiones que cargan lo mismo van seguidas. Funciones
// puras, probadas en test/reparto.test.mjs. Textos aprobados por Pelayo el 3/12/2026 (20:35, Claude Doc «Capítulo de
// distribución y frecuencia: propuesta»). En la app no sale el libro del que sale el capítulo ni su autor. Las dos apps.
// Aquí no se cambia nada del programa: se cuenta, se enseña y se propone en qué día hacer cada sesión.
import { num, NOMBRE_GRUPO, GRUPOS } from './calculos.js';
import { sumarDias } from './fechas.js';
import { diaPrevistoValido, repartir } from './plan.js';
import { esGrande, cuentaSerie } from './volumen.js';

// ---------- Las dos reglas ----------
// 1. Más de 10 series de un músculo en una sesión son muchas para un día (más de 6, si ese músculo se entrena tres días
//    o más). Se cuentan las directas: las del músculo principal de cada ejercicio.
// 2. Dos días seguidos con un ejercicio grande (un básico) del mismo músculo son poca recuperación.
export const TOPE_SESION = 10;
export const TOPE_SESION_FRECUENTE = 6;
export const DIAS_FRECUENTE = 3;
export const SESIONES_SEGUIDAS = 4;   // desde cuántas sesiones de fuerza por semana se avisa de dos seguidas que cargan lo mismo
export const topeSesion = (dias = 1) => (dias >= DIAS_FRECUENTE ? TOPE_SESION_FRECUENTE : TOPE_SESION);
// Los músculos que cuentan para «cada músculo, n veces por semana» (los pequeños trabajan además en casi todo)
export const MUSCULOS_GRANDES = ['pectoral', 'espalda', 'deltoides', 'cuadriceps', 'gluteo', 'isquiotibiales'];

const nombre = (g) => NOMBRE_GRUPO[g] || g;
const series = (n) => `${num(n)} ${n === 1 ? 'serie' : 'series'}`;
const veces = (n) => `${n} ${n === 1 ? 'vez' : 'veces'}`;

// ---------- El reparto de una semana pautada ----------
// sesiones: las de la semana, en su orden ([{ id, nombre }]); pautas: { sesionId: [{ ejercicio_id, series }] };
// ejercicios: { id: { nombre, tipo, grupos_musculares } }
// → { sesiones: [{ id, nombre }], musculos: { [grupo]: { total, dias, max, sesionMax, porSesion: { [sesionId]: n } } } }
export function repartoPautado({ sesiones = [], pautas = {}, ejercicios = {} } = {}) {
  const musculos = {};
  for (const s of sesiones || []) {
    for (const p of pautas?.[s.id] || []) {
      const n = Number(p?.series) || 0;
      const g = ejercicios?.[p?.ejercicio_id]?.grupos_musculares?.[0];
      if (!n || !g) continue;
      const m = (musculos[g] ||= { total: 0, dias: 0, max: 0, sesionMax: null, porSesion: {} });
      m.total += n;
      m.porSesion[s.id] = (m.porSesion[s.id] || 0) + n;
    }
  }
  for (const m of Object.values(musculos)) {
    m.dias = Object.keys(m.porSesion).length;
    for (const [sid, n] of Object.entries(m.porSesion)) if (n > m.max) { m.max = n; m.sesionMax = sid; }
  }
  return { sesiones: (sesiones || []).map((s) => ({ id: s.id, nombre: s.nombre || '' })), musculos };
}

// → null | { veces: [min, max] (de los músculos grandes que lleva), maxDia, musculoMax }
export function resumenReparto(reparto) {
  const ms = Object.entries(reparto?.musculos || {});
  if (!ms.length) return null;
  const grandes = ms.filter(([g]) => MUSCULOS_GRANDES.includes(g)).map(([, m]) => m.dias);
  const dias = grandes.length ? grandes : ms.map(([, m]) => m.dias);
  const [musculoMax, mayor] = ms.reduce((a, b) => (b[1].max > a[1].max ? b : a));
  return { veces: [Math.min(...dias), Math.max(...dias)], maxDia: mayor.max, musculoMax };
}
// «Cada músculo, 2 veces por semana. Como mucho, 8 series de un músculo en un día.»
export function textoReparto(resumen) {
  if (!resumen) return null;
  const [a, b] = resumen.veces;
  return `Cada músculo, ${a === b ? veces(a) : `de ${a} a ${veces(b)}`} por semana. Como mucho, ${series(resumen.maxDia)} de un músculo en un día.`;
}

// (17/12/2026, «que sepa siempre qué hace», arreglo) Lo mismo, dicho para el atleta (en su semana y en las rutinas): «Trabajas
// cada músculo 2 veces por semana, y nunca más de 7 series del mismo músculo en un día.» (antes: «… Como mucho, 1 serie de un
// músculo en un día.», que se entendía mal)
export function textoRepartoAtleta(resumen) {
  if (!resumen) return null;
  const [a, b] = resumen.veces;
  return `Trabajas cada músculo ${a === b ? veces(a) : `de ${a} a ${veces(b)}`} por semana, y nunca más de ${series(resumen.maxDia)} del mismo músculo en un día.`;
}

// (FBE Equipo, junto a un ejercicio atascado) El dato de reparto de su músculo, si lo hay: «14 series de pectoral el mismo
// día» o «cuádriceps, en dos sesiones seguidas». → frase | null
export function datoReparto({ sesiones = [], pautas = {}, ejercicios = {}, grupo = null } = {}) {
  if (!grupo) return null;
  const r = repartoPautado({ sesiones, pautas, ejercicios });
  const m = r.musculos[grupo];
  if (m && m.max > topeSesion(m.dias)) return `${series(m.max)} de ${nombre(grupo).toLocaleLowerCase('es')} el mismo día`;
  const duros = (sesiones || []).map((s) => musculosDuros(pautas?.[s.id], ejercicios));
  const deFuerza = (sesiones || []).filter((s) => (pautas?.[s.id] || []).length > 0).length;
  for (let i = 1; i < duros.length && deFuerza >= SESIONES_SEGUIDAS; i++) if (duros[i - 1].includes(grupo) && duros[i].includes(grupo)) return `${nombre(grupo).toLocaleLowerCase('es')}, en dos sesiones seguidas`;
  return null;
}

// ---------- (4/12/2026, punto 10) Cambiar de días sin empezar de cero ----------
// antes y despues: el reparto (repartoPautado) de la rutina que lleva y de la nueva. Qué cambia músculo a músculo: los
// grandes que mantienen sus series (una arriba o abajo) y cambian de días, y los que suben más de un 20 % de golpe.
// → [frase] (la primera, «Pasas de 3 a 4 días.»; [] si son los mismos días)
export const SUBE_CAMBIO_PCT = 20;
export function lineasCambioDias(antes, despues) {
  const a = antes?.sesiones?.length || 0, b = despues?.sesiones?.length || 0;
  if (!a || !b || a === b) return [];
  const out = [`Pasas de ${a} a ${b} días.`];
  const mismas = [], suben = [];
  for (const g of MUSCULOS_GRANDES) {
    const x = antes.musculos?.[g], y = despues.musculos?.[g];
    if (!x || !y || !(x.total > 0)) continue;
    if (y.total > x.total * (1 + SUBE_CAMBIO_PCT / 100) && y.total - x.total >= 2) suben.push(`${nombre(g)} pasa de ${num(x.total)} a ${series(y.total)} a la semana. La primera semana, sin prisa.`);
    else if (Math.abs(y.total - x.total) <= 1 && x.dias !== y.dias) mismas.push(`${nombre(g)}: las mismas series, en ${y.dias} ${y.dias === 1 ? 'día' : 'días'} en vez de ${x.dias}.`);
  }
  return [...out, ...mismas.slice(0, 3), ...suben.slice(0, 3)];
}

// (FBE Equipo, en la lista de plantillas) «Cada músculo, 2 veces por semana; como mucho, 8 series en un día.»
export function textoRepartoCoach(resumen) {
  if (!resumen) return null;
  const [a, b] = resumen.veces;
  return `Cada músculo, ${a === b ? veces(a) : `de ${a} a ${veces(b)}`} por semana; como mucho, ${series(resumen.maxDia)} en un día.`;
}

// La tabla del editor: una fila por músculo, una casilla por sesión (series directas), de más series a menos
// → [{ grupo, nombre, total, veces, tope, celdas: [{ sesionId, n, pasa }] }]
export function tablaReparto(reparto) {
  const orden = GRUPOS.map(([g]) => g);
  return Object.entries(reparto?.musculos || {}).map(([g, m]) => {
    const tope = topeSesion(m.dias);
    return { grupo: g, nombre: nombre(g), total: m.total, veces: m.dias, tope, celdas: (reparto.sesiones || []).map((s) => ({ sesionId: s.id, n: m.porSesion[s.id] || 0, pasa: (m.porSesion[s.id] || 0) > tope })) };
  }).sort((x, y) => y.total - x.total || orden.indexOf(x.grupo) - orden.indexOf(y.grupo));
}

// ---------- Sesiones que cargan lo mismo ----------
// Los músculos que una sesión trabaja con un ejercicio grande: el principal de cada básico
export function musculosDuros(pautasDeSesion = [], ejercicios = {}) {
  const out = [];
  for (const p of pautasDeSesion || []) {
    const e = ejercicios?.[p?.ejercicio_id];
    const g = e?.grupos_musculares?.[0];
    if (g && Number(p?.series) > 0 && esGrande(e) && !out.includes(g)) out.push(g);
  }
  return out;
}
// El primer músculo que comparten (o null)
export const chocan = (a = [], b = []) => (a || []).find((g) => (b || []).includes(g)) || null;

// (FBE Equipo, lo lee el coach) Los avisos de reparto de una semana: [{ sesion, texto, clave }]
export function avisosReparto({ sesiones = [], pautas = {}, ejercicios = {} } = {}) {
  const r = repartoPautado({ sesiones, pautas, ejercicios });
  const de = Object.fromEntries(r.sesiones.map((s) => [s.id, s.nombre]));
  const out = [];
  for (const [g, m] of Object.entries(r.musculos)) {
    const tope = topeSesion(m.dias);
    for (const s of r.sesiones) {
      const n = m.porSesion[s.id] || 0;
      if (n <= tope) continue;
      out.push({ sesion: de[s.id], clave: 'muchas', texto: m.dias >= DIAS_FRECUENTE
        ? `${nombre(g)}: ${series(n)} en «${de[s.id]}» y lo entrena ${m.dias} días. Con tantos días, de 3 a 5 por sesión suele bastar.`
        : `${nombre(g)}: ${series(n)} en «${de[s.id]}». Repartidas en dos días rinden más.` });
    }
  }
  // (el coach pauta sesiones, no días: con tres o menos caben con un día entre medias; desde cuatro, las que van seguidas
  // en la lista acaban cayendo en días seguidos)
  const duros = (sesiones || []).map((s) => musculosDuros(pautas?.[s.id], ejercicios));
  const deFuerza = (sesiones || []).filter((s) => (pautas?.[s.id] || []).length > 0).length;
  for (let i = 1; i < duros.length && deFuerza >= SESIONES_SEGUIDAS; i++) {
    const g = chocan(duros[i - 1], duros[i]);
    if (g) out.push({ sesion: de[sesiones[i].id], clave: 'seguidas', texto: `«${de[sesiones[i - 1].id]}» y «${de[sesiones[i].id]}» van seguidas y las dos llevan un ejercicio grande de ${nombre(g).toLocaleLowerCase('es')}.` });
  }
  return out;
}

// ---------- El plan de la semana: «Repartir por mí», mirando los músculos ----------
// Como plan.repartir (las sesiones sin día, en días libres, con uno de descanso entre medias si cabe), pero sin poner
// en días seguidos dos sesiones que cargan el mismo músculo si hay otra forma. duros: { sesionId: [grupos] }.
// Sin `duros`, lo de siempre. → { sesionId: 'AAAA-MM-DD' }
const diaDe = (s, semana) => diaPrevistoValido(s, semana) || (s?.completada && s.fecha_realizada ? String(s.fecha_realizada).slice(0, 10) : null);
export function repartirConMusculos(sesiones = [], semana = null, hoy = undefined, duros = null) {
  const base = repartir(sesiones, semana, hoy);
  if (!duros || !Object.keys(base).length) return base;
  const fin = sumarDias(semana.fecha_inicio, 6);
  const enDia = new Map();   // día → músculos duros de lo que ya hay ese día
  for (const s of sesiones) { const d = diaDe(s, semana); if (d) enDia.set(d, [...(enDia.get(d) || []), ...(duros[s.id] || [])]); }
  const sinDia = sesiones.filter((s) => base[s.id]);
  const libres = [];
  for (let d = Object.values(base).sort()[0]; d <= fin; d = sumarDias(d, 1)) if (!enDia.has(d)) libres.push(d);
  const paso = libres.length >= sinDia.length * 2 - 1 ? 2 : 1;
  const choca = (s, d) => !!chocan(duros[s.id], enDia.get(sumarDias(d, -1))) || !!chocan(duros[s.id], enDia.get(sumarDias(d, 1)));
  const out = {};
  const usados = new Set();
  let i = 0;
  sinDia.forEach((s, k) => {
    const quedan = sinDia.length - k - 1;
    const candidatos = libres.map((d, j) => [d, j]).filter(([d, j]) => j >= i && !usados.has(d) && libres.filter((x, y) => y > j && !usados.has(x)).length >= quedan);
    const elegido = candidatos.find(([d]) => !choca(s, d)) || candidatos[0] || libres.map((d, j) => [d, j]).find(([d]) => !usados.has(d));
    if (!elegido) return;
    const [d, j] = elegido;
    out[s.id] = d; usados.add(d); enDia.set(d, duros[s.id] || []);
    i = Math.min(j + paso, libres.length - quedan);
  });
  return out;
}

// Dos sesiones puestas en días seguidos que cargan el mismo músculo: la primera pareja que haya
// → null | { a, b, grupo, texto }
export function seguidasQueChocan(sesiones = [], semana = null, duros = {}) {
  const con = sesiones.map((s) => [s, diaDe(s, semana)]).filter(([, d]) => d).sort((x, y) => x[1].localeCompare(y[1]));
  for (let i = 1; i < con.length; i++) {
    const [a, da] = con[i - 1], [b, db] = con[i];
    if (sumarDias(da, 1) !== db || (a.completada && b.completada)) continue;
    const g = chocan(duros?.[a.id], duros?.[b.id]);
    if (g) return { a: a.id, b: b.id, grupo: g, texto: `${a.nombre || 'Una sesión'} y ${String(b.nombre || 'la siguiente')} cargan ${nombre(g).toLocaleLowerCase('es')}: si puedes, deja un día entre medias.` };
  }
  return null;
}

// ---------- La hoja del músculo: en cuántos días ----------
// Las series directas que contaron de ese músculo, día a día. series: el historial; lunes: el de la semana
// → { dias, maxDia, total }
export function diasDelMusculo(series = [], lunes, g, { ejercicios = {}, calibracion = null } = {}) {
  const porDia = {};
  if (!lunes || !g) return { dias: 0, maxDia: 0, total: 0 };
  const fin = sumarDias(lunes, 6);
  for (const s of series || []) {
    if (!s?.fecha || s.fecha < lunes || s.fecha > fin || !(Number(s.reps) > 0) || (s.grupos || [])[0] !== g) continue;
    const e = ejercicios?.[s.ejercicio_id] || { nombre: s.ejercicio || '', grupos: s.grupos || [] };
    if (!cuentaSerie(s, { grande: esGrande(e), porTiempo: !!e.por_tiempo, calibracion })) continue;
    porDia[s.fecha] = (porDia[s.fecha] || 0) + 1;
  }
  const ns = Object.values(porDia);
  return { dias: ns.length, maxDia: ns.length ? Math.max(...ns) : 0, total: ns.reduce((t, n) => t + n, 0) };
}
// «En 2 días.»
export const lineaDias = (dias) => (dias > 0 ? `En ${dias} ${dias === 1 ? 'día' : 'días'}.` : null);
// «12 de ellas, el mismo día: repartidas en dos días rinden más.» (solo si pasan del tope)
export const lineaMismoDia = ({ dias = 0, maxDia = 0 } = {}) => (maxDia > topeSesion(dias) ? `${maxDia} de ellas, el mismo día: repartidas en dos días rinden más.` : null);
