// (23/12/2026, encargo de Pelayo) El bloque nuevo de cada atleta, preparado: con lo que ha contestado, lo que viene haciendo y las
// plantillas del coach, la primera semana de su bloque. Lógica pura: no lee ni escribe en la base y no publica nada; devuelve un
// borrador con lo que ha hecho y por qué, para que el coach lo mire. Lo decidido por Pelayo (23/12, 21:47):
//   · El volumen, el que lleva cada uno: las series por músculo de sus últimas cuatro semanas normales. Lo que prioriza sube un
//     20 % y sale de los demás: el total queda igual.
//   · Los ejercicios que quiere, dentro; los que no quiere o para los que no tiene material, nunca.
//   · Primera semana, los básicos a RPE 6-7 y los accesorios a RPE 8, sin kilos (los elige el atleta por el esfuerzo).
//   · (24/12) Es para empezar el año con aire nuevo: los básicos siguen y cambia la mitad de los accesorios por otros del mismo
//     músculo y movimiento. Lo que marca en el cuestionario manda: lo que quiere mantener, se queda (todo, si lo marca todo).
// De la plantilla salen los días, qué músculos van juntos y el tipo de cada ejercicio (qué movimiento, grande o pequeño); en cada
// hueco va antes uno que esa persona ya hace y no toca cambiar, para que conserve sus kilos.
import { GRUPOS, NOMBRE_GRUPO, duracionEstimada, esPorTiempo, esBarra, limpiarDetalle, agregadosDetalle, detalleDesdePauta } from './calculos.js';
import { tipoDe as tipoDeE, movimientoDe as movimientoDeE, esHipThrust, faltanEnSemana, textoTeFalta } from './seleccion.js';
import { patronEjercicio } from './diseno.js';
import { normal } from './busqueda.js';
import { topeDe } from './volumen.js';
import { repartoPautado, topeSesion } from './reparto.js';
import { cargaZona } from './motor/proponer.js';
import { rutinaDe } from './esencial-catalogo.js';
import { puedeHacer, conTodo } from './bloque-nuevo.js';
import { faltaAlli } from './gimnasios.js';
import { sumarDias } from './fechas.js';

export const RPE_BASICO = 6.5;     // «RPE 6-7»: el punto medio (la app compara con medio punto de margen)
export const RPE_ACCESORIO = 8;
export const textoRpe = (r) => (Number(r) === RPE_BASICO ? '6-7' : String(r).replace('.', ','));
export const SUBE_PRIORIDAD = 0.2;
export const CAMBIA_ACCESORIOS = 0.5;
export const SEMANAS_VOLUMEN = 4;
export const SEMANAS_ATRAS = 12;   // hasta dónde se buscan sus semanas normales
const MAX_SERIES = { basico: 5, multiarticular: 4, aislamiento: 4 };
const RANGO = { basico: [6, 10], multiarticular: [8, 12], aislamiento: [10, 15] };
const TORSO = ['pectoral', 'espalda', 'deltoides', 'biceps', 'triceps', 'antebrazo'];
const PIERNA = ['cuadriceps', 'isquiotibiales', 'gluteo', 'gemelo', 'aductores'];
const region = (g) => (TORSO.includes(g) ? 'torso' : PIERNA.includes(g) ? 'pierna' : 'medio');
const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2, muy_baja: 3 };
const principal = (e) => e?.grupos_musculares?.[0] || null;
const suma = (o) => Object.values(o).reduce((t, x) => t + x, 0);
const nombreG = (g) => NOMBRE_GRUPO[g] || g;
const minus = (g) => nombreG(g).toLocaleLowerCase('es');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const deTiempo = (p, e) => esPorTiempo(e) || /\b(segundos|metros|pasos)\b/i.test(p?.variante || '');
const HABLA_DE_ESFUERZO = /\b(rpe|rir|fallo|rec[a\u00e1]mara|[u\u00fa]ltima serie|t[e\u00e9]cnica|velocidad|series de aproximaci[o\u00f3]n)\b/i;

// (qué es cada ejercicio, mirado una sola vez: se compara miles de veces por atleta)
const vistos = new WeakMap();
const mirar = (e) => {
  if (!e) return { tipo: null, mov: null, patron: null };
  let x = vistos.get(e);
  if (!x) vistos.set(e, x = { tipo: tipoDeE(e), mov: movimientoDeE(e), hip: esHipThrust(e), patron: patronEjercicio(e.nombre, e.grupos_musculares || [], e.tipo || []) });
  return x;
};
const tipoDe = (e) => mirar(e).tipo;
// Qué hace de verdad uno pequeño (o uno de pierna): una elevación lateral no se cambia por una frontal, ni un press francés por
// una extensión en polea. Por músculo: [clave, cómo se llama]
const FINO = {
  deltoides: [['frontal', /frontal/], ['posterior', /pajaro|reverso|post\.|face pull|pull apart/], ['lateral', /lateral|butterfly|egipcia|en y |menton/]],
  triceps: [['arriba', /frances|trasnuca|katana|rompecraneos/], ['abajo', /extension/]],
  biceps: [['braquial', /martillo|zottman/], ['curl', /curl|biceps/]],
  gluteo: [['abduccion', /abducc|almeja|paso lateral/], ['puente', /hip thrust|puente/], ['extension', /patada|leg swing|pull through|reverse hyper|45/]],
  isquiotibiales: [['bisagra', /peso muerto|45|buenos dias/], ['curl', /curl|nordico|ham raise|puente/]],
  cuadriceps: [['extension', /leg extension|sissy|nordico inverso/], ['una', /bulgara|zancada|split|step|una pierna/]],
  gemelo: [['tibial', /tibial|puntas/], ['soleo', /soleo/], ['gemelo', /gemelo|talones/]],
  pectoral: [['aperturas', /apertura|cruce|pec-/]],
  espalda: [['pullover', /pull ?over/], ['trapecio', /encogimiento/], ['remo', /remo/], ['jalon', /jalon|dominada/]],
  abdominales: [['lado', /pallof|lenador|lateral|toque de hombros/], ['piernas', /raises|elevacion de piernas|l-sit|crunch inverso/], ['flexion', /crunch|v-ups/], ['quieto', /ab wheel|rollout|plancha|dead bug|hollow|dragon/]],
};
const finoDe = (e) => { const x = mirar(e); if (x.fino === undefined && e) { const n = normal(e.nombre); x.fino = (FINO[principal(e)] || []).find(([, re]) => re.test(n))?.[0] || null; } return x.fino || null; };
const deApano = (e) => /\bgomas?\b|sin peso|en pared|deslizante/.test(normal(e?.nombre));
const movimientoDe = (e) => mirar(e).mov;
// (como en seleccion.js: de los seis movimientos, el mismo; si no, el mismo patrón y el mismo músculo)
function mismoMovimiento(a, b) {
  const x = mirar(a), y = mirar(b);
  if (x.mov || y.mov) return x.mov === y.mov;
  if (x.hip || y.hip) return x.hip && y.hip;
  return x.patron === y.patron && principal(a) === principal(b);
}

// ---------- Lo que lleva ahora ----------
// semanas: las publicadas, de la más nueva a la más antigua: [{ lunes, foco, sesiones: [{ id, nombre, completada, pautas: [...] }] }]
// → { volumen: { [grupo]: series por semana }, semanas: cuántas se han contado, dias, suyos: Map(idEjercicio → su última pauta),
//     cumple: parte de las sesiones que hizo (0-1, o null), sesiones: las de su última semana normal, sueltas: las de esa semana
//     que no son de fuerza, veces: Map(id → en cuántas semanas ha salido), antes: Set(los que hizo antes y ya no) }
export function loQueLleva(semanas = [], ejercicios = {}) {
  const deFuerza = (w) => (w.sesiones || []).filter((s) => (s.pautas || []).some((p) => principal(ejercicios[p.ejercicio_id])));
  const con = semanas.map((w) => ({ ...w, fuerza: deFuerza(w) })).filter((w) => w.fuerza.length)
    .map((w) => ({ ...w, total: w.fuerza.reduce((t, s) => t + s.pautas.reduce((u, p) => u + (Number(p.series) || 0), 0), 0) }));
  const suyos = new Map();
  for (const w of con.slice(0, 6)) for (const s of w.fuerza) for (const p of s.pautas) if (p.ejercicio_id && !suyos.has(p.ejercicio_id)) suyos.set(p.ejercicio_id, p);
  const veces = new Map(), antes = new Set();
  con.forEach((w, i) => { for (const id of new Set(w.fuerza.flatMap((s) => s.pautas.map((p) => p.ejercicio_id)))) { veces.set(id, (veces.get(id) || 0) + 1); if (i >= 6 && !suyos.has(id)) antes.add(id); } });
  // (normales: ni de descarga ni a medias: por debajo del 60 % de su semana más cargada, como la de un viaje)
  const sinDescarga = con.filter((w) => w.foco !== 'descarga');
  const max = Math.max(0, ...sinDescarga.slice(0, 8).map((w) => w.total));
  const normales = (sinDescarga.length ? sinDescarga : con).filter((w) => !sinDescarga.length || w.total >= 0.6 * max).slice(0, SEMANAS_VOLUMEN);
  const media = {};
  for (const w of normales) for (const s of w.fuerza) for (const p of s.pautas) {
    const g = principal(ejercicios[p.ejercicio_id]);
    if (g) media[g] = (media[g] || 0) + (Number(p.series) || 0) / normales.length;
  }
  const volumen = {};
  for (const [g] of GRUPOS) if (Math.round(media[g] || 0) > 0) volumen[g] = Math.round(media[g]);
  const cuenta = {};
  for (const w of normales) cuenta[w.fuerza.length] = (cuenta[w.fuerza.length] || 0) + 1;
  const dias = Number(Object.entries(cuenta).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0]) || null;
  const todas = normales.flatMap((w) => w.fuerza);
  const cumple = todas.length ? todas.filter((s) => s.completada).length / todas.length : null;
  // (lo que no es fuerza, como un día de cardio: sigue tal cual en el bloque nuevo)
  const ultima = normales[0], sueltas = ultima ? (ultima.sesiones || []).filter((s) => !ultima.fuerza.includes(s) && (s.cardio || s.tipo === 'movilidad')) : [];
  return { volumen, semanas: normales.length, dias, suyos, veces, antes, cumple, sesiones: ultima?.fuerza || [], sueltas };
}

// ---------- Cuántas series de cada músculo ----------
// El total no cambia: lo que se prioriza sube un 20 % (dos series como poco) y sale antes de los que ha pedido aflojar y, si no
// llega, de los demás, a partes según lo que tienen. Nadie baja de tres cuartas partes de lo suyo por esto.
export function objetivoSeries(volumen = {}, { priorizar = [], quitar = [] } = {}) {
  const v = { ...volumen };
  const pri = (priorizar || []).filter((g) => g), out = { ...v };
  let faltan = 0;
  for (const g of pri) {
    const base = v[g] || 0;
    const mas = Math.min(topeDe(g) - base, Math.max(2, Math.round(base * SUBE_PRIORIDAD)));
    if (mas > 0) { out[g] = base + mas; faltan += mas; }
  }
  const quita = (grupos, suelo) => {
    // (una a una, de quien más le queda por ceder: así sale a partes según lo que tiene cada uno)
    while (faltan > 0) {
      const g = grupos.filter((x) => out[x] > Math.max(2, Math.ceil((v[x] || 0) * suelo))).sort((a, b) => out[b] / v[b] - out[a] / v[a] || out[b] - out[a])[0];
      if (!g) return;
      out[g] -= 1; faltan -= 1;
    }
  };
  quita((quitar || []).filter((g) => v[g] && !pri.includes(g)), 0.6);
  quita(Object.keys(v).filter((g) => !pri.includes(g)), 0.75);
  // (lo que ha pedido aflojar baja un 20 % aunque no priorice nada: esas series no van a ningún sitio)
  for (const g of quitar || []) if (v[g] && !pri.includes(g)) out[g] = Math.min(out[g], Math.max(2, Math.round(v[g] * (1 - SUBE_PRIORIDAD))));
  return out;
}

// ---------- El reparto en los días de la plantilla ----------
// T series de un músculo entre las sesiones: según lo que le da la plantilla, de dos en dos como poco y sin pasar del tope del día
function repartir(T, sesiones, g, { dias2 = false, porDia = 0 } = {}) {
  if (T <= 0) return {};
  const n = Math.max(2, T);
  const de = sesiones.map((s, i) => ({ i, p: s.huecos.filter((h) => h.g === g).reduce((t, h) => t + h.series, 0), misma: s.huecos.filter((h) => region(h.g) === region(g)).length, total: s.puestas }));
  let elegidas = de.filter((x) => x.p > 0).sort((a, b) => b.p - a.p || a.i - b.i);
  // (un músculo que la plantilla no trabaja, o que no cabe en sus días: en los de su mitad del cuerpo, el menos cargado antes)
  const libres = de.filter((x) => !x.p).sort((a, b) => a.total - b.total || b.misma - a.misma || a.i - b.i);
  const otras = libres.filter((x) => x.misma > 0 || region(g) === 'medio');
  if (!elegidas.length) elegidas = (otras.length ? otras : libres).splice(0, n > 5 ? 2 : 1);
  const cabe = Math.max(1, Math.floor(n / 2));
  elegidas = elegidas.slice(0, cabe);
  while (otras.length && elegidas.length < cabe && (n > topeSesion(elegidas.length) * elegidas.length || (dias2 && elegidas.length < 2 && n >= 6))) elegidas.push(otras.shift());
  // (el día que ya va cargado se lleva algo menos)
  const holgura = (x) => (porDia ? Math.min(1.4, Math.max(0.4, (1.25 * porDia - x.total) / porDia)) : 1);
  const w = elegidas.map((x) => (x.p || Math.max(1, ...elegidas.map((y) => y.p)) * 0.8) * holgura(x)), W = w.reduce((a, b) => a + b, 0);
  // (a igualdad, la serie de más, para el día que lleva su ejercicio grande)
  const grande = (x) => sesiones[x.i].huecos.some((h) => h.g === g && tipoDe(h.ref) === 'basico');
  const out = elegidas.map((x, k) => ({ i: x.i, n: 2, ideal: (n * w[k]) / W + (grande(x) ? 0.4 : 0) }));
  // (sin pasar del tope del día mientras quede otro por debajo)
  const tope = topeSesion(elegidas.length);
  for (let q = n - 2 * elegidas.length; q > 0; q--) out.sort((a, b) => (a.n >= tope) - (b.n >= tope) || (b.ideal - b.n) - (a.ideal - a.n) || a.i - b.i)[0].n += 1;
  return Object.fromEntries(out.map((x) => [x.i, x.n]));
}

// ---------- Lo que cambia ----------
// La mitad de sus accesorios sin marcar, repartidos entre los músculos (de cada uno, la mitad como mucho si tiene varios): antes
// los que lleva más semanas haciendo y, a igualdad, los pequeños. Los que no quiere o no puede hacer ya cuentan como cambiados.
export function queCambian(lleva, ejercicios, marcas = {}, parte = CAMBIA_ACCESORIOS) {
  const accesorios = [...lleva.suyos.keys()].filter((id) => ejercicios[id] && tipoDe(ejercicios[id]) !== 'basico' && marcas[id] !== 'q');
  let quedan = Math.floor(accesorios.length * parte) - accesorios.filter((id) => marcas[id]).length;
  const out = new Set();
  if (quedan <= 0) return out;
  const por = {};
  for (const id of accesorios) if (!marcas[id]) (por[principal(ejercicios[id])] ||= []).push(id);
  const veces = (id) => lleva.veces.get(id) || 0, pequeno = (id) => (tipoDe(ejercicios[id]) === 'aislamiento' ? 1 : 0);
  const grupos = Object.entries(por).map(([g, ids]) => ({ g, ids: ids.sort((a, b) => veces(b) - veces(a) || pequeno(b) - pequeno(a) || ejercicios[a].nombre.localeCompare(ejercicios[b].nombre, 'es')), max: ids.length > 1 ? Math.ceil(ids.length / 2) : 1 }))
    .sort((a, b) => b.ids.length - a.ids.length || a.g.localeCompare(b.g));
  for (let v = 0; quedan > 0 && grupos.some((x) => v < x.max); v++) for (const x of grupos) if (quedan > 0 && v < x.max) { out.add(x.ids[v]); quedan -= 1; }
  return out;
}

// ---------- Qué ejercicio va en cada hueco ----------
function elector({ ejercicios, marcas, respuestas, suyos, evitados, cambian = new Set(), antes = new Set(), usados = {}, comunes = new Set() }) {
  const lista = Object.values(ejercicios).filter((e) => e && e.activo !== false && principal(e) && !(e.tipo || []).includes('cardio'));
  const vetado = (e) => marcas[e.id] === 'n' || marcas[e.id] === 's' || (!!evitados[e.id] && marcas[e.id] !== 'q');
  // (lo que ha marcado o ya hace lo puede hacer, diga lo que diga el nombre)
  const vale = (e) => !vetado(e) && (marcas[e.id] === 'q' || suyos.has(e.id) || puedeHacer(e, respuestas));
  const porGrupo = {};
  for (const e of lista) if (vale(e)) (porGrupo[principal(e)] ||= []).push(e);
  const quiere = (e) => marcas[e.id] === 'q';
  // (uno nuevo, mejor si ya lo hizo antes o lo hacen otros del equipo: es más fácil que lo tenga en su gimnasio)
  // (y no uno de goma o sin peso a quien tiene un gimnasio)
  const conocido = (e) => (antes.has(e.id) ? 2 : 0) + Math.min(2, (usados[e.id] || 0) * 0.4) + (comunes.has(normal(e.nombre)) ? 1.5 : 0) - (conTodo(respuestas) && deApano(e) ? 5 : 0);
  // (un básico que no hacía no se estrena: si no lo tenía puesto, por algo sería; antes, un accesorio de ese movimiento)
  const estreno = (e) => (suyos.size && tipoDe(e) === 'basico' ? 7 : 0);
  const afin = (e) => (quiere(e) ? 12 : 0) + (cambian.has(e.id) ? -14 : suyos.has(e.id) ? 8 : conocido(e) - (quiere(e) ? 0 : estreno(e)));
  // ref: el ejercicio de la plantilla en ese hueco (o null: un hueco de más)
  function elegir(g, ref, { enSesion, enSemana, movimientos }) {
    const xs = (porGrupo[g] || []).filter((e) => !enSesion.has(e.id));
    if (!xs.length) return null;
    const mov = ref ? movimientoDe(ref) : null, tipo = ref ? tipoDe(ref) : null;
    const alt = new Set((ref?.alternativas || []).map(String));
    const nota = (e) => {
      const m = movimientoDe(e), veces = enSemana.get(e.id) || 0;
      let p = afin(e);
      if (ref) {
        p += e.id === ref.id ? 5 : mismoMovimiento(ref, e) ? 3 : 0;
        if (alt.has(String(e.id)) || alt.has(e.nombre)) p += 1.5;
        const f = finoDe(ref), h = finoDe(e);
        if (f && h) p += f === h ? 4 : -4;
        if (tipoDe(e) === tipo) p += 3; else if (tipo === 'basico' || tipoDe(e) === 'basico') p -= 3;
        // (un hueco de los seis movimientos es de ese movimiento; uno pequeño no se llena con uno grande)
        if (mov && m !== mov) p -= 14;
        if (!mov && m && tipo === 'aislamiento') p -= 9;
      } else p += (m && !movimientos.has(m) ? 2 : 0) + (tipoDe(e) === 'aislamiento' ? 2 : 0);
      // (repetido en la semana, solo si no hay otro suyo; lo que quiere y aún no está, delante)
      if (veces) p -= ref?.id === e.id && tipo === 'basico' ? 7 : 12; else if (quiere(e)) p += 4;
      return p;
    };
    return xs.map((e) => ({ e, p: nota(e) })).sort((a, b) => b.p - a.p || a.e.nombre.localeCompare(b.e.nombre, 'es'))[0].e;
  }
  // el que mejor le va de un movimiento, de los que ya hace
  const mejorDe = (mov) => Object.values(porGrupo).flat().filter((e) => suyos.has(e.id) && movimientoDe(e) === mov).sort((a, b) => afin(b) - afin(a) || a.nombre.localeCompare(b.nombre, 'es'))[0] || null;
  return { elegir, quiere, puede: vale, mejorDe, hayPara: (g) => (porGrupo[g] || []).length };
}

// Los campos de un ejercicio pautado: del hueco (repeticiones, descanso) y del atleta (su variante y si es de los de referencia)
function pauta(e, hueco, series, suya) {
  const tipo = tipoDe(e) || 'multiarticular', ref = hueco?.ref || null;
  const mismo = !!ref && ref.id === e.id;
  const tiempo = deTiempo(suya, e) || (mismo && deTiempo(hueco.p, e));
  const valenLasDeLaPlantilla = ref && !/velocidad/i.test(hueco.p?.notas_coach || '')
    && (mismo || (tipoDe(ref) === tipoDe(e) && !deTiempo(hueco.p, ref) && !tiempo));
  let reps = RANGO[tipo];
  if (valenLasDeLaPlantilla && hueco.p?.reps_min != null) reps = [hueco.p.reps_min, hueco.p.reps_max ?? hueco.p.reps_min];
  else if (tiempo) reps = suya?.reps_min != null ? [suya.reps_min, suya.reps_max ?? suya.reps_min] : [20, 40];
  const nota = mismo && !suya && hueco.p?.notas_coach && !HABLA_DE_ESFUERZO.test(hueco.p.notas_coach) ? hueco.p.notas_coach : null;
  return {
    ejercicio_id: e.id, superserie: hueco?.p?.superserie || null, prioridad: hueco?.p?.prioridad || 'baja', series, reps_min: reps[0], reps_max: reps[1],
    rir_objetivo: null, rpe_objetivo: tiempo ? null : tipo === 'basico' ? RPE_BASICO : RPE_ACCESORIO, carga_sugerida_kg: null,
    descanso_seg: valenLasDeLaPlantilla ? hueco.p?.descanso_seg ?? null : null, tempo: mismo && !suya ? hueco.p?.tempo ?? null : null,
    variante: suya ? suya.variante ?? null : mismo ? hueco.p?.variante ?? null : null, notas_coach: nota,
  };
}

// ---------- Una plantilla, a la medida ----------
// plantilla: { id, nombre, sesiones: [{ nombre, dinamica, intencion, pautas: [...] }] } (su primera semana)
export function ajustar(plantilla, c) {
  const { ejercicios, objetivo, respuestas, suyos, elige, lleva } = c;
  const sesiones = plantilla.sesiones.map((s) => ({
    ...s, puestas: 0,
    huecos: (s.pautas || []).map((p, k) => ({ p, k, ref: ejercicios[p.ejercicio_id], g: principal(ejercicios[p.ejercicio_id]), series: Number(p.series) || 0 })).filter((h) => h.g && h.series),
  })).filter((s) => s.huecos.length);
  const nuevas = sesiones.map((s) => ({ nombre: s.nombre, dinamica: s.dinamica && !HABLA_DE_ESFUERZO.test(s.dinamica) ? s.dinamica : null, intencion: s.intencion ?? null, filas: [] }));
  const enSemana = new Map(), enSesion = sesiones.map(() => new Set()), movimientos = new Set();
  let quitados = 0, puestos = 0;
  const porDia = suma(objetivo) / Math.max(1, sesiones.length);
  // cuántas series suele llevar por ejercicio (o las de la plantilla, si no tiene semanas)
  const filasDe = (lleva.sesiones.length ? lleva.sesiones : plantilla.sesiones).flatMap((s) => s.pautas || []).filter((p) => Number(p.series) > 0);
  const porEj = Math.min(4, Math.max(2, filasDe.reduce((t, p) => t + Number(p.series), 0) / Math.max(1, filasDe.length)));
  const sinSitio = [];
  // (los músculos con más series, antes: son los que mandan en cómo queda cada día)
  for (const g of Object.keys(objetivo).sort((a, b) => objetivo[b] - objetivo[a] || a.localeCompare(b))) {
    if (!(objetivo[g] > 0)) continue;
    if (!elige.hayPara(g)) { sinSitio.push(g); continue; }
    const dias = repartir(objetivo[g], sesiones, g, { dias2: (respuestas?.priorizar || []).includes(g), porDia });
    for (const [i, n] of Object.entries(dias).map(([a, b]) => [Number(a), b]).sort((a, b) => a[0] - b[0])) {
      const suyosDeAqui = sesiones[i].huecos.filter((h) => h.g === g);
      const huecos = [...suyosDeAqui].sort((a, b) => (ORDEN_PRIORIDAD[a.p.prioridad] ?? 1) - (ORDEN_PRIORIDAD[b.p.prioridad] ?? 1) || a.k - b.k);
      const maxDe = (h) => (h?.ref ? MAX_SERIES[tipoDe(h.ref)] || 4 : 4);
      // cuántos ejercicios: con las series por ejercicio que suele llevar y sin pasar de los de la plantilla; más, si no caben
      let k = Math.max(1, Math.min(huecos.length || 1, Math.floor(n / 2), Math.round(n / porEj)));
      while (Array.from({ length: k }, (_, q) => maxDe(huecos[q])).reduce((a, b) => a + b, 0) < n) k += 1;
      quitados += Math.max(0, huecos.length - k); puestos += Math.max(0, k - huecos.length);
      const elegidos = [];
      for (let q = 0; q < k; q++) {
        const h = huecos[q] || null;
        const e = elige.elegir(g, h?.ref || null, { enSesion: enSesion[i], enSemana, movimientos });
        if (!e) break;
        enSesion[i].add(e.id); enSemana.set(e.id, (enSemana.get(e.id) || 0) + 1);
        if (movimientoDe(e)) movimientos.add(movimientoDe(e));
        elegidos.push({ e, h });
      }
      if (!elegidos.length) { sinSitio.push(g); continue; }
      // las series, según las de la plantilla (los de más, tres) y sin pasar del tope de cada tipo
      const w = elegidos.map((x) => x.h?.series || 3), W = w.reduce((a, b) => a + b, 0);
      const cuantas = elegidos.map((x, q) => ({ q, n: Math.min(2, n), ideal: (n * w[q]) / W + (tipoDe(x.e) === 'basico' ? 0.6 : 0), max: MAX_SERIES[tipoDe(x.e)] || 4 }));
      for (let r = n - cuantas.reduce((t, x) => t + x.n, 0); r > 0; r--) {
        const libre = cuantas.filter((x) => x.n < x.max).sort((a, b) => (b.ideal - b.n) - (a.ideal - a.n) || a.q - b.q)[0];
        if (!libre) break;
        libre.n += 1;
      }
      for (const x of cuantas) {
        const { e, h } = elegidos[x.q];
        nuevas[i].filas.push({ e, h, g, orden: h ? h.k : 90 + nuevas[i].filas.length, pauta: pauta(e, h, x.n, suyos.get(e.id)) });
        sesiones[i].puestas += x.n;
      }
    }
  }
  // Lo que quiere y no ha entrado: en el sitio de otro de su músculo que no ha pedido, si es del mismo movimiento o de uno que
  // ya sale en otro sitio de la semana
  const todas = () => nuevas.flatMap((s, i) => s.filas.map((f) => ({ f, i })));
  const fuera = [];
  const cambiar = ({ f, i }, e) => {
    enSesion[i].delete(f.e.id); enSesion[i].add(e.id);
    enSemana.set(f.e.id, (enSemana.get(f.e.id) || 1) - 1); enSemana.set(e.id, (enSemana.get(e.id) || 0) + 1);
    f.e = e; f.pauta = pauta(e, f.h, Math.min(f.pauta.series, MAX_SERIES[tipoDe(e)] || 4), suyos.get(e.id));
  };
  // (y lo mismo con sus básicos, los haya marcado o no: siguen)
  const suyoGrande = (x) => suyos.has(x.id) && tipoDe(x) === 'basico' && elige.puede(x);
  const deben = Object.values(ejercicios).filter((x) => x && x.activo !== false && (elige.quiere(x) || suyoGrande(x))).sort((a, b) => elige.quiere(b) - elige.quiere(a));
  for (const e of deben) {
    if (enSemana.get(e.id)) continue;
    const cand = todas().filter(({ f, i }) => f.g === principal(e) && !elige.quiere(f.e) && !suyoGrande(f.e) && !enSesion[i].has(e.id)).map((x) => {
      const m = movimientoDe(x.f.e);
      const cubierto = !m || todas().some((y) => y.f !== x.f && movimientoDe(y.f.e) === m);
      return { ...x, p: (mismoMovimiento(x.f.e, e) ? 4 : 0) + (tipoDe(x.f.e) === tipoDe(e) ? 2 : 0) + ((enSemana.get(x.f.e.id) || 0) > 1 ? 3 : 0) - (suyos.has(x.f.e.id) ? 1 : 0), ok: cubierto || movimientoDe(e) === m };
    }).filter((x) => x.ok).sort((a, b) => b.p - a.p)[0];
    if (!cand) { if (elige.quiere(e)) fuera.push(e); continue; }
    cambiar(cand, e);
  }
  // Un movimiento de los seis que ya hacía y se ha quedado fuera: en el sitio de otro de su músculo cuyo movimiento se repite
  for (const mov of new Set([...suyos.keys()].map((id) => movimientoDe(ejercicios[id])).filter(Boolean))) {
    if (todas().some((x) => movimientoDe(x.f.e) === mov)) continue;
    const e = elige.mejorDe(mov);
    const cand = e && todas().filter(({ f, i }) => f.g === principal(e) && !elige.quiere(f.e) && !enSesion[i].has(e.id))
      .filter(({ f }) => !movimientoDe(f.e) || todas().some((y) => y.f !== f && movimientoDe(y.f.e) === movimientoDe(f.e)))
      .sort((a, b) => (tipoDe(b.f.e) !== 'aislamiento') - (tipoDe(a.f.e) !== 'aislamiento'))[0];
    if (cand) cambiar(cand, e);
  }
  // El orden de cada día: el de la plantilla; los de más, detrás de los suyos grandes y antes de lo último (gemelo, abdomen)
  for (const s of nuevas) {
    const pos = (f) => (f.h ? f.orden : tipoDe(f.e) === 'basico' ? 0.5 : ['gemelo', 'abdominales'].includes(f.g) ? 98 : 60);
    s.filas.sort((a, b) => pos(a) - pos(b) || a.orden - b.orden);
    // (una superserie que se ha quedado sola deja de serlo)
    const letras = {};
    for (const f of s.filas) if (f.pauta.superserie) letras[f.pauta.superserie] = (letras[f.pauta.superserie] || 0) + 1;
    s.filas.forEach((f, k) => { f.pauta.orden = k + 1; if (letras[f.pauta.superserie] < 2) f.pauta.superserie = null; });
    s.pautas = s.filas.map((f) => f.pauta);
    s.minutos = duracionEstimada(s.filas.map((f) => ({ ...f.pauta, id: `${f.pauta.orden}`, ejercicio: f.e })));
    s.series = s.pautas.reduce((t, p) => t + p.series, 0);
  }
  const conAlgo = nuevas.filter((s) => s.pautas.length);
  const volumen = {};
  for (const s of conAlgo) for (const f of s.filas) volumen[f.g] = (volumen[f.g] || 0) + f.pauta.series;
  const puestosEj = conAlgo.flatMap((s) => s.filas.map((f) => f.e));
  return {
    plantilla: { id: plantilla.id ?? null, nombre: plantilla.nombre, foco: plantilla.foco ?? null }, sesiones: conAlgo.map(({ filas, ...s }) => ({ ...s, ejercicios: filas.map((f) => f.e.id) })),
    volumen, fuera: fuera.map((e) => e.id), sinSitio: [...new Set(sinSitio)], cambios: quitados + puestos,
    suyos: puestosEj.filter((e) => suyos.has(e.id) || elige.quiere(e)).length, total: puestosEj.length,
    nuevos: [...new Set(puestosEj.filter((e) => !suyos.has(e.id)).map((e) => e.id))],
  };
}

// ---------- Cuál de las plantillas ----------
const FUERA_SIEMPRE = ['viaje', 'mantenimiento', 'primeras'];
const NIVEL_DE = { ninguna: 0, menos_1: 1, '1_3': 2, '3_5': 3, mas_5: 4 };
const NIVEL_EQUIPO = { novato: 1, novato_intermedio: 1, intermedio: 2, avanzado: 4 };
// Qué es cada día (para ver si se parece a lo que ya hace): pierna, empuje, tirón, torso o cuerpo entero
export function claseDia(pautas = [], ejercicios = {}) {
  const v = {};
  for (const p of pautas) { const g = principal(ejercicios[p.ejercicio_id]); if (g) v[g] = (v[g] || 0) + (Number(p.series) || 0); }
  const de = (gs) => gs.reduce((t, g) => t + (v[g] || 0), 0);
  const pierna = de(PIERNA), torso = de(TORSO), T = pierna + torso;
  if (!T) return 'otro';
  if (pierna / T > 0.75) return 'pierna';
  if (torso / T > 0.75) { const e = de(['pectoral', 'deltoides', 'triceps']), t = de(['espalda', 'biceps', 'antebrazo']); return e > 3 * t ? 'empuje' : t > 3 * e ? 'tiron' : 'torso'; }
  return 'entero';
}
function parecido(a = [], b = []) {
  const quedan = [...b];
  let n = 0;
  for (const x of a) { const i = quedan.indexOf(x); if (i >= 0) { quedan.splice(i, 1); n += 1; } }
  return Math.max(a.length, b.length) ? n / Math.max(a.length, b.length) : 0;
}
export function puntuar(r, plantilla, c) {
  const { ejercicios, respuestas: d, lleva, nivel } = c, meta = rutinaDe(plantilla.nombre), porque = [];
  const dias = r.sesiones.length, quiere = d?.dias || lleva.dias || dias;
  // (los días que pide mandan: otra de más o de menos, solo si no hay ninguna de los suyos)
  let p = -60 * Math.abs(dias - quiere);
  if (dias === quiere) porque.push(d?.dias ? `Son los ${dias} días que pide` : `Son los ${dias} días que viene haciendo`);
  else porque.push(`Tiene ${plural(dias, 'día', 'días')} y ${d?.dias ? 'pide' : 'venía haciendo'} ${quiere}`);
  // lo que se conserva y lo que hay que tocarla
  p += 24 * (r.suyos / Math.max(1, r.total)) - 1.2 * r.cambios - 8 * r.sinSitio.length - 4 * r.fuera.length;
  porque.push(`${r.suyos} de sus ${r.total} ejercicios ya los hacía o los ha pedido`);
  const igual = parecido(r.sesiones.map((s) => claseDia(s.pautas, ejercicios)), lleva.sesiones.map((s) => claseDia(s.pautas, ejercicios)));
  p += 8 * igual;
  if (igual >= 0.99 && lleva.sesiones.length) porque.push('Mismo reparto de días que ahora');
  // lo que prioriza, dos días por semana o más
  const rep = repartoPautado({ sesiones: r.sesiones.map((s, i) => ({ id: i, nombre: s.nombre })), pautas: Object.fromEntries(r.sesiones.map((s, i) => [i, s.pautas])), ejercicios });
  for (const g of d?.priorizar || []) {
    const n = rep.musculos[g]?.dias || 0;
    p += n >= 2 ? 6 : -4;
    if (n >= 2) porque.push(`Da ${n} días a ${minus(g)}, que quiere priorizar`);
  }
  for (const m of Object.values(rep.musculos)) p -= 2 * Math.max(0, m.max - topeSesion(m.dias));
  // días parecidos entre sí y los minutos que tiene
  const ss = r.sesiones.map((s) => s.series);
  p -= 0.6 * Math.max(0, Math.max(...ss) - Math.min(...ss) - 5);
  if (d?.minutos) p -= 0.15 * r.sesiones.reduce((t, s) => t + Math.max(0, s.minutos - d.minutos), 0) / dias;
  p -= 3 * faltanEnSemana(r.sesiones.flatMap((s) => s.pautas.map((x) => ejercicios[x.ejercicio_id])).filter(Boolean)).length;
  // de qué va la plantilla (las del catálogo)
  if (meta) {
    const obj = d?.objetivos || [], para = meta.para || [], otro = `${d?.deporte || ''}`;
    if (meta.nivel > nivel) p -= 8 * (meta.nivel - nivel);
    if (para.includes('iniciacion') && nivel >= 2) p -= 14;
    if (para.includes('correr')) p += /\b(corr|carrera|running|marat|trail|atletismo)/i.test(otro) ? 10 : -20;
    if (para.includes('deporte')) p += otro && obj.includes('rendimiento') ? 6 : -20;
    if (para.includes('mayores')) p -= obj.includes('salud') ? 6 : 16;
    if (para.includes('fuerza')) p += obj[0] === 'fuerza' ? 8 : obj.includes('fuerza') ? 2 : -10;
    if (meta.familia === 'hipertrofia' && obj.includes('musculo')) p += 3;
    if (para.includes('poco_tiempo')) p += d?.minutos && d.minutos <= 60 ? 2 : -3;
    if (para.includes('especializacion')) {
      const top = Object.entries(plantilla.sesiones.reduce((v, s) => { for (const x of s.pautas) { const g = principal(ejercicios[x.ejercicio_id]); if (g) v[g] = (v[g] || 0) + (Number(x.series) || 0); } return v; }, {})).sort((a, b) => b[1] - a[1])[0]?.[0];
      p += (d?.priorizar || []).includes(top) ? 5 : -16;
    }
    if (meta.opcion === 'C') p += (d?.priorizar || []).includes('gluteo') ? 6 : -5;
    if (meta.opcion === 'A') { const b = [...lleva.suyos.keys()].filter((id) => tipoDe(ejercicios[id]) === 'basico' && esBarra(ejercicios[id]?.nombre || '')).length; p += b >= 2 ? 3 : -4; }
    if (meta.donde === 'c' && conTodo(d)) p -= 16;
  }
  return { puntos: Math.round(p * 100) / 100, porque };
}

// ---------- Lo que conviene mirar ----------
function avisos(r, c) {
  const { ejercicios, respuestas: d, lleva, objetivo, lesiones, sinResponder } = c, out = [];
  const pon = (clave, texto) => out.push({ clave, texto });
  const de = (id) => ejercicios[id]?.nombre || 'Un ejercicio';
  if (sinResponder && r.plantilla.id !== 'suya') pon('sin_responder', 'No ha contestado: los días y los ejercicios son los que viene haciendo.');
  if (!lleva.semanas) pon('sin_historial', 'No tiene semanas anteriores: las series son las de la plantilla.');
  else if (lleva.semanas < 3) pon('pocas_semanas', `Su volumen sale de ${plural(lleva.semanas, 'semana', 'semanas')}: no hay más normales en los últimos tres meses.`);
  if (lleva.cumple != null && lleva.semanas && lleva.cumple < 0.75) pon('cumple', `En esas semanas hizo el ${Math.round(lleva.cumple * 100)} % de las sesiones: el volumen es el que tenía puesto, no el que hizo.`);
  if (d?.dias && d.dias !== r.sesiones.length) pon('dias', `Pide ${d.dias} días y este bloque tiene ${r.sesiones.length}.`);
  const antes = suma(lleva.volumen), ahora = suma(r.volumen);
  if (lleva.semanas && Math.abs(ahora - antes) > Math.max(2, antes * 0.05)) pon('volumen', `El total pasa de ${antes} a ${ahora} series por semana.`);
  for (const g of r.sinSitio) pon('sin_ejercicios', `${nombreG(g)}: no queda ningún ejercicio que pueda y quiera hacer (llevaba ${objetivo[g]} series).`);
  for (const id of r.fuera) pon('fuera', `Quiere ${de(id)} y no ha cabido.`);
  if (d?.gim && ['gimnasio', 'gimnasio_basico'].includes(d.lugar)) for (const id of new Set(r.sesiones.flatMap((s) => s.pautas.map((x) => x.ejercicio_id)))) { const f = faltaAlli(ejercicios[id]?.nombre, d.gim); if (f) pon('gimnasio', `${de(id)}: en su gimnasio no ha marcado ${f}.`); }
  if (d?.volumen === 'menos') pon('volumen_dice', 'Dice que el volumen de ahora le sobra.');
  if (d?.volumen === 'mas') pon('volumen_dice', 'Dice que haría más volumen.');
  if (d?.minutos) for (const s of r.sesiones) if (s.minutos > d.minutos + 10) pon('minutos', `«${s.nombre}» sale a unos ${s.minutos} minutos y tiene ${d.minutos}.`);
  const rep = repartoPautado({ sesiones: r.sesiones.map((s, i) => ({ id: i, nombre: s.nombre })), pautas: Object.fromEntries(r.sesiones.map((s, i) => [i, s.pautas])), ejercicios });
  for (const [g, m] of Object.entries(rep.musculos)) if (m.max > Math.min(10, topeSesion(m.dias) + 2)) pon('dia_cargado', `${nombreG(g)}: ${m.max} series el mismo día.`);
  // (los movimientos que ya hacía y no salen; los que ya le faltaban, no: los decidió su coach)
  const antesTenia = new Set([...lleva.suyos.keys()].map((id) => movimientoDe(ejercicios[id])));
  for (const k of faltanEnSemana(r.sesiones.flatMap((s) => s.pautas.map((x) => ejercicios[x.ejercicio_id])).filter(Boolean))) if (!lleva.semanas || antesTenia.has(k)) pon('movimiento', `${textoTeFalta(k)}.`);
  for (const l of lesiones || []) {
    const cuales = [...new Set(r.sesiones.flatMap((s) => s.pautas.map((x) => x.ejercicio_id)))].filter((id) => tipoDe(ejercicios[id]) !== 'aislamiento' && cargaZona(l.zona, ejercicios[id])).map(de);
    if (cuales.length && l.limita && l.limita !== 'No me limita') pon('molestia', `${l.nombre || l.zona} (${String(l.limita).toLocaleLowerCase('es')}): mira ${cuales.slice(0, 3).join(', ')}.`);
  }
  return out;
}

// ---------- El bloque de un atleta ----------
// entrada: { respuestas (lo contestado, limpio, o null), marcas: { id: 'q'|'n'|'s' }, ejercicios: { id: ej }, plantillas: [{ id, nombre, foco,
//   sesiones }], semanas (las suyas, publicadas), nivel, experiencia, evitados: { id: motivo }, lesiones: [{ zona, nombre, limita }], volumenPropio }
// mantener: el coach prefiere no cambiarle los accesorios. usados: { id: cuántos atletas del equipo lo hacen }.
// comunes: los nombres de los de siempre (los que están en cualquier gimnasio)
// elegida: el id de una plantilla (la que ha escogido el coach); sin ella, la que mejor le va
// → { plantilla, porque, sesiones, volumen: [{ grupo, nombre, antes, despues }], avisos, otras: [{ id, nombre }], nuevos, ... } | null
export function prepararBloque({ respuestas = null, gimnasio = null, marcas = {}, ejercicios = {}, plantillas = [], semanas = [], nivel = null, experiencia = null, evitados = {}, lesiones = [], elegida = null, mantener = false, usados = {}, comunes = [] } = {}) {
  // (24/12/2026) con su gimnasio, si ha dicho qué hay: lo que allí no se puede no se elige (salvo lo que ya hace o ha pedido)
  const d = respuestas?.enviado ? { ...respuestas, gim: gimnasio } : null;
  const lleva = loQueLleva(semanas, ejercicios);
  const n = NIVEL_EQUIPO[nivel] ?? NIVEL_DE[experiencia] ?? 2;
  const deSiempre = new Set(comunes.map(normal));
  const cambian = mantener ? new Set() : queCambian(lleva, ejercicios, marcas);
  // (sin contestar, su última semana normal también es candidata: «lo que ya hace»; y si ha pedido seguir con casi todo lo suyo)
  const suya = lleva.sesiones.length ? { id: 'suya', nombre: 'Su bloque de ahora', sesiones: lleva.sesiones } : null;
  const suyosIds = [...lleva.suyos.keys()], conserva = !!suya && suyosIds.filter((id) => marcas[id] === 'q').length >= 0.7 * suyosIds.length && (!d?.dias || d.dias === lleva.dias);
  const todas = plantillas.filter((p) => p.sesiones?.length && !FUERA_SIEMPRE.includes(rutinaDe(p.nombre)?.familia));
  const candidatas = elegida ? (elegida === 'suya' ? [suya] : todas.filter((p) => p.id === elegida)) : !d && suya ? [suya] : conserva ? [suya, ...todas] : todas;
  if (!candidatas.filter(Boolean).length) return null;
  const hechos = candidatas.filter(Boolean).map((pl) => {
    // sin semanas suyas, las series son las de la plantilla
    const base = lleva.semanas ? lleva.volumen : loQueLleva([{ sesiones: pl.sesiones.map((s) => ({ ...s, completada: false })) }], ejercicios).volumen;
    const objetivo = objetivoSeries(base, { priorizar: d?.priorizar, quitar: d?.quitar });
    // (un músculo que no trabajaba y del que ha pedido ejercicios: dos series, para que entren)
    for (const [id, m] of Object.entries(marcas)) { const g = m === 'q' ? principal(ejercicios[id]) : null; if (g && !objetivo[g]) objetivo[g] = 2; }
    const c = { ejercicios, objetivo, respuestas: d, suyos: lleva.suyos, lleva, nivel: n, lesiones, sinResponder: !d, elige: elector({ ejercicios, marcas, respuestas: d, suyos: lleva.suyos, evitados, cambian, antes: lleva.antes, usados, comunes: deSiempre }) };
    const r = ajustar(pl, c);
    return { r, c, pl, ...puntuar(r, pl, c) };
  }).filter((x) => x.r.sesiones.length).sort((a, b) => b.puntos - a.puntos || a.pl.nombre.localeCompare(b.pl.nombre, 'es'));
  if (!hechos.length) return null;
  const { r, c, porque, puntos } = hechos[0];
  const antes = lleva.volumen;
  const volumen = GRUPOS.map(([g, nombre]) => ({ grupo: g, nombre, antes: antes[g] || 0, despues: r.volumen[g] || 0 })).filter((x) => x.antes || x.despues);
  return {
    ...r, porque: r.plantilla.id === 'suya' ? [d ? 'Se queda con su reparto de ahora' : 'No ha contestado: se queda con su reparto de ahora', ...(d ? porque.slice(1) : [])] : porque, puntos, volumen, objetivo: c.objetivo,
    total: { antes: suma(antes), despues: suma(r.volumen) }, avisos: avisos(r, c), otras: hechos.slice(1, 6).map((x) => ({ id: x.pl.id, nombre: x.pl.nombre, puntos: x.puntos })),
    contesta: !!d, mantener, cambian: cambian.size, semanasContadas: lleva.semanas, dias: r.sesiones.length, sueltas: lleva.sueltas,
  };
}

// ---------- Los días de la primera semana ----------
// Los días que ha marcado, con descanso entre medias si cabe: [fecha] (una por sesión), o null si le da igual
// (29/12/2026, Pelayo: «en todos y cada uno de los ejercicios, serie a serie, no series iguales, porque él modificará la carga en las
// diferentes series») La pauta, serie a serie: la primera, con las repeticiones de abajo del rango (la más pesada), y se sube hasta las de
// arriba, como ya programa él. Sin kilos (los elige el atleta) y con el RPE del ejercicio en cada una. El rango no cambia, y el volumen tampoco.
export function repsPorSerie(series, min, max) {
  const n = Math.max(1, Math.min(20, Math.round(Number(series) || 1))), a = min ?? max ?? null, z = max ?? min ?? null;
  if (n === 1 || a === z) return Array.from({ length: n }, () => z);
  const medio = Math.floor((a + z) / 2);
  return Array.from({ length: n }, (_, i) => (i === 0 ? a : i === n - 1 ? z : medio));
}
export function serieASerie(p, porTiempo = false) {
  // (lo que va por tiempo, como al pasarlo en el editor: cada serie, con lo de arriba)
  const d = porTiempo ? detalleDesdePauta(p) : limpiarDetalle(repsPorSerie(p.series, p.reps_min, p.reps_max).map((reps) => ({ reps, rpe: p.rpe_objetivo })));
  return d ? { ...p, series_detalle: d, ...agregadosDetalle(d) } : p;
}

export function diasPrevistos(cuales = [], n = 0, lunes = null) {
  const letras = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const idx = (cuales || []).map((k) => letras.indexOf(String(k).toUpperCase())).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!lunes || !n || idx.length < n) return null;
  let mejor = null;
  const prueba = (desde, xs) => {
    if (xs.length === n) {
      // cuantos menos seguidos, mejor; a igualdad, los más tempranos
      const seguidos = xs.filter((x, i) => i && x - xs[i - 1] === 1).length, hueco = Math.min(9, ...xs.slice(1).map((x, i) => x - xs[i]));
      const p = [seguidos, -hueco, ...xs];
      if (!mejor || p.some((v, i) => v !== mejor.p[i] && p.slice(0, i).every((u, j) => u === mejor.p[j]) && v < mejor.p[i])) mejor = { p, xs };
      return;
    }
    for (let i = desde; i < idx.length; i++) prueba(i + 1, [...xs, idx[i]]);
  };
  prueba(0, []);
  return mejor.xs.map((i) => sumarDias(lunes, i));
}
