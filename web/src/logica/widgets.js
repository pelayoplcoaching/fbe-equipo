// (Widgets, 11/12/2026) Lo que enseñan los widgets de la app de iPhone (nativa/ios/App/FBEWidgets), sacado de lo que ya
// calcula cada pantalla: Hoy (la sesión y la semana), las tarjetas de suplementos y protocolos («Lo de hoy»), el menú de
// hoy, «Cómo llegas hoy» y, para el coach, Revisar y «A quién escribir». Cada pantalla deja su pieza (ui/widgets-app.js) y
// aquí se juntan en el JSON que lee la extensión (DatosWidgets en WidgetsDatos.swift).
// Lógica pura: la prueba test/widgets.test.mjs.
// Reglas: en la pantalla bloqueada solo salen la sesión, la semana y la racha (nada de salud ni peso); el peso no sale en
// ningún widget; los textos de cada estado son los mismos que los de Hoy.
import { tiraSemana } from './bienvenida-panel.js';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const corta = (t, n = 80) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const entero = (x) => (Number.isFinite(Number(x)) ? Math.round(Number(x)) : null);

// «jueves 10» (de una fecha AAAA-MM-DD, sin depender de la zona del móvil)
export function diaCorto(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return `${DIAS[d.getUTCDay()]} ${+m[3]}`;
}

// «4 × 6», «3 × 8–10»: las series y las repeticiones de un ejercicio de la sesión
export function pautaCorta(x = {}) {
  const series = entero(x.series);
  const a = x.reps_min, b = x.reps_max;
  const reps = a != null && b != null && Number(a) !== Number(b) ? `${a}–${b}` : (b ?? a);
  if (!(series > 0)) return null;
  return reps != null && reps !== '' ? `${series} × ${reps}` : `${series} series`;
}

// 1 · «Hoy»: estado (entreno, hecha, descanso, semana o sin), título, detalle, el bloque y los ejercicios
//   tipo: el de estadoHoy (logica/diseno.js); nombre: la sesión que toca; minutos y ejercicios: los de resumenPautas;
//   pautas: los ejercicios de la sesión (para el widget grande); hechaHoy: el nombre de la hecha hoy;
//   semanaN y bloque: «semana 3 de Fuerza base»; todoHecho: con objetivo de días y semana natural sin acabar («¡Todo hecho!»)
export function piezaHoy({ hoy, tipo, nombre = null, minutos = 0, ejercicios = 0, pautas = [], hechaHoy = null, semanaN = null, bloque = null, todoHecho = false } = {}) {
  const estado = { entreno: 'entreno', hecha: 'hecha', descanso: 'descanso', semana: 'semana' }[tipo] || 'sin';
  if (estado === 'sin' || (estado === 'entreno' && !nombre)) return null;
  const titulo = estado === 'entreno' ? corta(nombre, 40) : estado === 'hecha' ? '¡Sesión hecha!' : estado === 'descanso' ? 'Hoy descansas' : todoHecho ? '¡Todo hecho!' : '¡Semana completa!';
  const n = entero(ejercicios) || 0, min = entero(minutos) || 0;
  const detalle = estado === 'entreno' ? [min > 0 ? `${min} min` : null, n > 0 ? `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}` : null].filter(Boolean).join(' · ') || null
    : estado === 'hecha' && hechaHoy ? corta(hechaHoy, 40) : null;
  const sub = semanaN && bloque ? corta(`semana ${semanaN} de ${bloque}`, 40) : null;
  const lista = estado === 'entreno' ? (pautas || []).filter((x) => x && Number(x.series) > 0).slice(0, 8)
    .map((x) => ({ n: corta(x.ejercicio?.nombre || x.nombre || '', 34), p: pautaCorta(x) })).filter((x) => x.n) : [];
  return { dia: diaCorto(hoy), estado, titulo, detalle, sub, ejercicios: lista.length ? lista : null };
}

// 3 · «Tu semana»: los siete días (hecho, hoy, prog o no), lo hecho de lo que toca y la racha
export function piezaSemana({ hoy, diasHechos = [], diasPrevistos = [], hechas = 0, total = 0, racha = null } = {}) {
  if (!hoy || !(total > 0)) return null;
  const dias = tiraSemana({ hoy, diasHechos, diasPrevistos }).map((d) => ({ l: d.letra, e: d.estado === 'hecho' ? 'hecho' : d.hoy ? 'hoy' : d.estado === 'toca' ? 'prog' : 'no' }));
  return { dias, hechas: Math.min(entero(hechas) || 0, entero(total)), total: entero(total), racha: racha == null ? null : Math.max(0, entero(racha) || 0) };
}

// 2 · «Lo de hoy»: suplementos (s:id) y protocolos (p:id), cada uno con si está hecho. Fuera el cardio (pide tipo y
// minutos) y lo que marcó la sesión del plan (no se desmarca desde fuera)
// (mejoras nativas, 11/12/2026) Con «Hecho» en el aviso de su hora, el iPhone sabe cuál es: h, la hora de su aviso
// («08:30»); t, el nombre tal como lo pone el aviso («Te toca: …»: el del suplemento hasta 40 letras; el del protocolo, 60)
const horaAviso = (h) => (/^\d{2}:\d{2}/.test(String(h || '')) ? String(h).slice(0, 5) : undefined);
export function piezaSuplementos(lista = []) {
  return (lista || []).filter((s) => s && s.id != null && s.nombre)
    .map((s) => ({ id: `s:${s.id}`, txt: corta(s.nombre, 30), hecho: !!s.tomado, h: horaAviso(s.aviso), t: String(s.nombre).slice(0, 40) }));
}
export function piezaProtocolos(lista = []) {
  return (lista || []).filter((x) => x?.p?.id && x.p.id !== 'cardio' && !x.st?.planHoy)
    .map((x) => ({ id: `p:${x.p.id}`, txt: corta(x.p.titulo || x.p.nombre || x.p.id, 30), hecho: !!(x.hecho || x.listo), h: horaAviso(x.aviso), t: String(x.nombre || x.p.titulo || x.p.id).slice(0, 60), ...(x.listo && !x.hecho ? { sem: true } : {}) }));
}

// (App Store, 15/12/2026) 10 · «Tu travesía»: lo que lleva el lobo (km, con un decimal), lo de esta semana, por dónde va
// de su ruta (el último sitio, el siguiente, lo que falta y el tramo recorrido entre los dos, de 0 a 1) y el reto del día.
// Nada de nadie más.
const km1 = (m) => Math.round((Math.max(0, Number(m) || 0) / 1000) * 10) / 10;
export function piezaTravesia({ total = 0, estrellas = 0, semana = 0, ruta = null, anterior = null, siguiente = null, faltan = null, tramo = null, reto = null, retoValor = 0, retoMeta = 0, retoHecho = false } = {}) {
  if (!(Number(total) > 0)) return null;
  const p = { km: km1(total), estrellas: Math.max(0, entero(estrellas) || 0), semana: km1(semana) };
  if (ruta) p.ruta = corta(ruta, 40);
  if (anterior) p.desde = corta(anterior, 24);
  if (siguiente) { p.hacia = corta(siguiente, 24); p.faltan = Math.max(0, Math.round((Number(faltan) || 0) * 10) / 10); }
  if (tramo != null && Number.isFinite(Number(tramo))) p.tramo = Math.round(Math.min(1, Math.max(0, Number(tramo))) * 100) / 100;
  if (reto) { p.reto = corta(reto, 48); p.retoHecho = !!retoHecho; if (!retoHecho && retoMeta > 0) { p.retoValor = Math.max(0, entero(retoValor) || 0); p.retoMeta = entero(retoMeta); } }
  return p;
}

// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» (y los ánimos en el reloj): quién del equipo ha dicho que entrena hoy y a qué
// hora (sin ti; hasta 4 nombres y cuántos son), cómo va el reto del equipo en marcha y quién te ha animado esta semana (hasta
// 3 nombres y cuántos). Solo nombres del equipo y recuentos de constancia: nada de salud ni de kilos. Sin nada que enseñar, null
const UNIDAD_RETO = { sesiones: 'sesiones', cardio: 'min', semanas: 'semanas' };
export function piezaEquipo({ entrenan = [], reto = null, animos = [] } = {}) {
  const hoy = (entrenan || []).filter((x) => x?.nombre).map((x) => ({ n: corta(x.nombre, 18), ...(x.hora ? { h: String(x.hora).slice(0, 5) } : {}) }));
  const an = (animos || []).filter(Boolean).map((n) => corta(n, 18));
  const r = reto?.titulo && Number(reto.objetivo) > 0 ? { t: corta(reto.titulo, 40), v: Math.max(0, entero(reto.valor) || 0), m: entero(reto.objetivo), u: UNIDAD_RETO[reto.medida] || 'sesiones', ...(reto.equipo ? { eq: true } : {}) } : null;
  if (!hoy.length && !an.length && !r) return null;
  return { ...(hoy.length ? { hoy: hoy.slice(0, 4), nHoy: hoy.length } : {}), ...(r ? { reto: r } : {}), ...(an.length ? { animos: an.slice(0, 3), nAnimos: an.length } : {}) };
}

// (iPhone 1.0.10, F28) «Tu coach»: cuántos mensajes suyos tienes sin leer (n, hasta 99), cuándo te escribió por última vez
// (u, ISO) y su nombre de pila (c). Nunca el texto. Si nunca te ha escrito, null
export function piezaChat({ sinLeer = 0, ultimo = null, nombre = null } = {}) {
  const n = Math.min(99, Math.max(0, entero(sinLeer) || 0));
  const t = ultimo ? Date.parse(ultimo) : NaN;
  const u = Number.isNaN(t) ? null : new Date(t).toISOString();
  const pila = String(nombre || '').trim().split(/\s+/)[0];
  if (!n && !u) return null;
  return { n, ...(u ? { u } : {}), ...(pila ? { c: corta(pila, 18) } : {}) };
}

// (App Store, 15/12/2026) 11 · El apunte que toca repasar, para el aviso de «Apuntes por repasar»
export function piezaRepaso(x) {
  if (!x?.id || !x.q || !x.r) return null;
  return { id: String(x.id).slice(0, 120), q: String(x.q).slice(0, 160), r: String(x.r).slice(0, 420), n: Math.max(1, entero(x.n) || 1) };
}

// (mejoras nativas, 11/12/2026) 9 · «Mañana»: lo que enseñan los widgets pasada la medianoche si la app no se ha abierto
// (WidgetsDatos.swift, alDia): la sesión que toca mañana y la semana con mañana como hoy. Solo si mañana sigue en la misma
// semana del plan (si no, no se sabe y los widgets dicen «abre la app»). tipo: el de estadoHoy para mañana
export function piezaManana({ fecha, tipo, nombre = null, semanaN = null, bloque = null, semana = null } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) return null;
  const hoy = piezaHoy({ hoy: fecha, tipo, nombre, semanaN, bloque });
  const sem = semana ? piezaSemana({ ...semana, hoy: fecha }) : null;
  return hoy || sem ? { fecha, hoy, semana: sem } : null;
}

// 5 · «Menú de hoy»: la comida que toca (la de esta hora con algo sin comer, o la siguiente), su proteína y lo que llevas
//   deHoy: las entradas del menú de hoy ({ id, toma, texto, hecho, proteina_g }); tomaAhora: la toma de esta hora (la que
//   tenga entradas); nombres: { toma: 'Comida' } (NOMBRE_TOMA); objetivo: los g de proteína del día
// La cabecera, como la tarjeta de Hoy: «Ahora toca · comida» o «Lo siguiente · cena»
export function piezaMenu({ deHoy = [], tomaAhora = null, nombres = {}, objetivo = null } = {}) {
  const lista = deHoy || [];
  if (!lista.length) return null;
  const pend = lista.filter((e) => !e.hecho);
  const toma = tomaAhora && pend.some((e) => e.toma === tomaAhora) ? tomaAhora : (pend[0]?.toma || null);
  const plato = toma ? pend.find((e) => e.toma === toma) : null;
  const prot = (e) => Number(e?.proteina_g);
  const comidas = lista.filter((e) => e.hecho).reduce((t, e) => t + (Number.isFinite(prot(e)) ? prot(e) : 0), 0);
  const obj = entero(objetivo);
  return {
    id: plato ? String(plato.id) : null,
    cab: plato ? `${toma === tomaAhora ? 'Ahora toca' : 'Lo siguiente'}${nombres?.[toma] ? ` · ${String(nombres[toma]).toLowerCase()}` : ''}` : null,
    plato: plato ? corta(plato.texto, 60) : null,
    // (las cifras, solo si su plan las cuenta: con un plan «sin contar» no hay objetivo y no sale ninguna)
    cifra: obj > 0 && plato && Number.isFinite(prot(plato)) && prot(plato) > 0 ? `${Math.round(prot(plato))} g de proteína` : null,
    llevas: obj > 0 ? `${Math.round(comidas)} g` : null,
    de: obj > 0 ? `de ${obj} g hoy` : null,
    comido: false,
    // (mejoras nativas) lo que queda por comer hoy, para «Me lo he comido» en el aviso de cada comida (que dice el primer
    // plato de esa comida, hasta 60 letras, y marca todos los de esa comida)
    pend: pend.filter((e) => !e.fuera && e.id != null).slice(0, 16).map((e) => ({ id: String(e.id), toma: String(e.toma || ''), t: String(e.texto || '').slice(0, 60) })),
  };
}

// 4 · «Cómo llegas hoy»: el sueño y una frase (la misma que la tarjeta), con su nivel para el punto de color
export function piezaLlegas({ sueno = null, frase = null, nivel = null } = {}) {
  if (!sueno && !frase) return null;
  return { sueno: sueno ? corta(sueno, 20) : null, frase: frase ? corta(frase, 70) : null, nivel: ['bien', 'medio', 'bajo'].includes(nivel) ? nivel : 'bien' };
}

// 7 · «Por revisar» (coach): de lo que devuelve api.bandeja() (sus listas, o ya contadas)
export function piezaRevisar(bandeja = null, semanal = null) {
  if (!bandeja) return null;
  const n = (k) => (Array.isArray(bandeja[k]) ? bandeja[k].length : Math.max(0, entero(bandeja[k]) || 0));
  return {
    total: Math.max(0, entero(bandeja.total) || 0), sesiones: n('sesiones'), checkin: n('checkins'), videos: n('archivos'),
    semanalHechas: semanal?.total > 0 ? entero(semanal.hechas) : null, semanalTotal: semanal?.total > 0 ? entero(semanal.total) : null,
  };
}

// 8 · «A quién escribir» (coach): las tres primeras filas del radar, con sus iniciales y su motivo
export const iniciales = (nombre) => String(nombre || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
export function piezaEscribir(filas = []) {
  return (filas || []).filter((f) => f?.atleta_id && f.nombre).slice(0, 3)
    .map((f) => ({ id: String(f.atleta_id), ini: iniciales(f.nombre), nombre: corta(String(f.nombre).split(/\s+/)[0], 16), motivo: corta(f.motivo || '', 40) }));
}

// Todo junto, para la extensión. piezas: { hoy, semana, s, p, menu, llegas, revisar, escribir }
// (el coach que entrena con su propia ficha, en el modo atleta, lleva lo suyo de atleta y lo de coach a la vez)
export function datosWidgets(piezas = {}, { fecha, ahora = new Date() } = {}) {
  const d = { v: 1, t: new Date(ahora).toISOString(), rol: piezas.revisar || piezas.escribir ? 'coach' : 'atleta', fecha };
  if (piezas.revisar || piezas.escribir) d.coach = { revisar: piezas.revisar || null, escribir: piezas.escribir || null };
  if (piezas.hoy) d.hoy = piezas.hoy;
  const falta = [...(piezas.s || []), ...(piezas.p || [])];
  if (falta.length) d.falta = falta;
  if (piezas.semana) d.semana = piezas.semana;
  if (piezas.llegas) d.llegas = piezas.llegas;
  if (piezas.menu) d.menu = piezas.menu;
  if (piezas.travesia) d.travesia = piezas.travesia;
  if (piezas.repaso) d.repaso = piezas.repaso;
  if (piezas.equipo) d.equipo = piezas.equipo;
  if (piezas.chat) d.chat = piezas.chat;
  // lo de mañana: lo de hoy sin marcar (lo ya cumplido de la semana, como está)
  if (piezas.manana) d.manana = { ...piezas.manana, falta: falta.length ? falta.map((x) => ({ ...x, hecho: !!x.sem })) : undefined };
  return d;
}

// (28/12/2026) Los widgets de Android (nativa/android/.../FbeWidgets.kt) son tres: «Hoy», «Lo de hoy» y «Tu semana». Se les
// deja solo lo suyo: ni el menú, ni «Cómo llegas» (el sueño), ni los mensajes, ni las listas del coach salen de la app.
const cosaAndroid = (x) => ({ id: x.id, txt: x.txt, hecho: !!x.hecho });
const diaAndroid = (d) => ({
  ...(d.hoy ? { hoy: { dia: d.hoy.dia, estado: d.hoy.estado, titulo: d.hoy.titulo, detalle: d.hoy.detalle, sub: d.hoy.sub } } : {}),
  ...(d.semana ? { semana: d.semana } : {}), ...(d.falta?.length ? { falta: d.falta.map(cosaAndroid) } : {}),
});
export function soloAndroid(d = {}) {
  return { v: d.v, t: d.t, rol: d.rol, fecha: d.fecha, ...diaAndroid(d), ...(d.manana ? { manana: { fecha: d.manana.fecha, ...diaAndroid(d.manana) } } : {}) };
}

// Lo marcado desde los widgets, en órdenes para la app: [{ tipo: 'suplemento'|'protocolo'|'comida', id, hecho, fecha }].
// Solo de los últimos 2 días (lo de antes ya no tiene sentido apuntarlo) y la última marca de cada cosa.
export function ordenesDeMarcas(marcas = [], hoy) {
  const valida = (f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f || '')) && (!hoy || (f <= hoy && Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${f}T12:00:00Z`) <= 2 * 86400000));
  const ultimas = new Map();
  for (const m of (marcas || []).filter((x) => x && valida(x.fecha))) {
    const id = String(m.id || '');
    let tipo = null, clave = id;
    if (m.tipo === 'comida') tipo = 'comida';
    else if (m.tipo === 'repaso') tipo = 'repaso';   // (App Store) «Lo sabía» / «No lo sabía» desde el aviso
    else if (id.startsWith('s:')) { tipo = 'suplemento'; clave = id.slice(2); } else if (id.startsWith('p:')) { tipo = 'protocolo'; clave = id.slice(2); }
    if (!tipo || !clave) continue;
    ultimas.set(`${tipo}:${clave}:${m.fecha}`, { tipo, id: clave, hecho: !!m.hecho, fecha: m.fecha });
  }
  return [...ultimas.values()];
}
