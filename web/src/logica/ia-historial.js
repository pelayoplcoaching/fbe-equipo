// (IA del iPhone, segunda tanda, 14/12/2026) «Pregunta a tu historial», en el buscador de la app:
// «¿cuánto hice en peso muerto en octubre?», «¿cuándo hice sentadilla por última vez?», «¿cuántas veces entrené en
// noviembre?». Un lector propio de palabras entiende el ejercicio (de los que ha hecho), el periodo y qué quiere saber;
// en el iPhone con Apple Intelligence, si el lector no lo entiende, el modelo del propio iPhone solo elige esas tres
// cosas de una lista. Las cifras salen siempre de su historial (aquí), nunca del modelo, y la respuesta lleva a la ficha.
import { e1rm, num } from './calculos.js';
import { lunesDe, sumarDias, fmtCorta, hace } from './fechas.js';
import { pesoTxt, pesoNum, etiquetaPeso } from './unidades.js';

// Sin tildes ni mayúsculas (y la «ñ», como «n»): todo lo de abajo compara así
const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NUMEROS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, treinta: 30 };
const VACIAS = new Set(['de', 'del', 'con', 'en', 'la', 'el', 'los', 'las', 'a', 'al', 'y', 'o', 'por', 'mi', 'mis', 'para', 'un', 'una', 'sin']);
// Palabras que salen en muchos nombres y no bastan, solas, para saber de qué ejercicio habla
const GENERICAS = new Set(['barra', 'mancuerna', 'mancuernas', 'maquina', 'polea', 'banco', 'inclinado', 'declinado', 'unilateral', 'sentado', 'pie', 'agarre', 'cerrado', 'abierto', 'neutro', 'press', 'remo', 'curl', 'extension', 'elevacion', 'elevaciones', 'kettlebell', 'smith', 'trasera', 'frontal', 'alterno', 'alternas']);

const palabras = (t) => llano(t).split(/[^a-z0-9]+/).filter((w) => w && !VACIAS.has(w));
const igual = (a, b) => a === b || a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`;

// ---------------------------------------------------------------- el periodo

const ultimoDiaDe = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1-12
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// La última que haya empezado: { desde, hasta, etiqueta } (del 21 al 20, para que se sepa qué cuenta, va en la etiqueta)
const ESTACIONES = { primavera: ['03-21', '06-20', 'primavera'], verano: ['06-21', '09-22', 'verano'], otono: ['09-23', '12-20', 'oto\u00f1o'], invierno: ['12-21', '03-20', 'invierno'] };
function estacion(e, hoy) {
  const [a, z, nombre] = ESTACIONES[e];
  let y = Number(hoy.slice(0, 4));
  if (`${y}-${a}` > hoy) y -= 1;
  const desde = `${y}-${a}`, hasta = `${e === 'invierno' ? y + 1 : y}-${z}`;
  return { desde, hasta: hasta > hoy ? hoy : hasta, etiqueta: `en ${nombre}${y !== Number(hoy.slice(0, 4)) ? ` de ${y}` : ''} (desde el ${fmtCorta(desde)})` };
}
// «desde septiembre», «desde enero de 2026», «desde 2025», «desde el verano», «desde hace tres meses»
function desdeCuando(t, hoy) {
  const [Y, M] = hoy.split('-').map(Number);
  const h = t.match(/\bdesde hace (\d{1,3}|[a-z]+) (dias?|semanas?|mes(?:es)?|anos?)\b/);
  if (h) {
    const n = Number(h[1]) || NUMEROS[h[1]] || 0;
    if (!n || n > 400) return null;
    const dias = /^dia/.test(h[2]) ? n : /^semana/.test(h[2]) ? n * 7 : /^mes/.test(h[2]) ? n * 30 : n * 365;
    return { desde: sumarDias(hoy, -dias), hasta: hoy, etiqueta: `desde hace ${n} ${h[2].replace('ano', 'a\u00f1o').replace('dia', 'd\u00eda')}` };
  }
  const e = t.match(/\bdesde (?:el |la |este |esta )?(?:pasad[oa] |ultim[oa] )?(verano|otono|invierno|primavera)\b/);
  if (e) { const x = estacion(e[1], hoy); return { desde: x.desde, hasta: hoy, etiqueta: `desde ${e[1] === 'primavera' ? 'la' : 'el'} ${ESTACIONES[e[1]][2]} (${fmtCorta(x.desde)})` }; }
  const m = t.match(new RegExp(`\\bdesde (?:el mes de |principios de |finales de )?(${MESES.join('|')}|setiembre)\\b(?:\\s+(?:de|del)?\\s*(\\d{4}))?`));
  if (m) {
    const mes = m[1] === 'setiembre' ? 9 : MESES.indexOf(m[1]) + 1, y = m[2] ? Number(m[2]) : (mes > M ? Y - 1 : Y);
    if (y < 2000 || iso(y, mes, 1) > hoy) return null;
    return { desde: iso(y, mes, 1), hasta: hoy, etiqueta: `desde ${MESES[mes - 1]}${y !== Y ? ` de ${y}` : ''}` };
  }
  const a = t.match(/\bdesde (20\d\d)\b/);
  if (a && Number(a[1]) <= Y) return { desde: iso(Number(a[1]), 1, 1), hasta: hoy, etiqueta: `desde ${a[1]}` };
  return null;
}

// { desde, hasta, etiqueta } o null (de siempre). hoy: AAAA-MM-DD
export function periodoDe(texto, hoy) {
  const t = ` ${llano(texto)} `;
  const [Y, M] = hoy.split('-').map(Number);
  // (21/12/2026) «desde…» (hasta hoy) y las estaciones
  const desde = desdeCuando(t, hoy);
  if (desde) return desde;
  const est = t.match(/\b(?:en|este|el|esta|la)(?: ultim[oa]| pasad[oa])? (verano|otono|invierno|primavera)\b/);
  if (est) return estacion(est[1], hoy);
  if (/\bhoy\b/.test(t)) return { desde: hoy, hasta: hoy, etiqueta: 'hoy' };
  if (/\bayer\b/.test(t)) { const a = sumarDias(hoy, -1); return { desde: a, hasta: a, etiqueta: 'ayer' }; }
  if (/\b(la )?semana pasada\b|\bsemana anterior\b/.test(t)) { const l = sumarDias(lunesDe(hoy), -7); return { desde: l, hasta: sumarDias(l, 6), etiqueta: 'la semana pasada' }; }
  if (/\besta semana\b/.test(t)) return { desde: lunesDe(hoy), hasta: hoy, etiqueta: 'esta semana' };
  if (/\b(el )?mes pasado\b|\bmes anterior\b/.test(t)) { const y = M === 1 ? Y - 1 : Y, m = M === 1 ? 12 : M - 1; return { desde: iso(y, m, 1), hasta: iso(y, m, ultimoDiaDe(y, m)), etiqueta: 'el mes pasado' }; }
  if (/\beste mes\b/.test(t)) return { desde: iso(Y, M, 1), hasta: hoy, etiqueta: 'este mes' };
  if (/\b(el )?ano pasado\b/.test(t)) return { desde: iso(Y - 1, 1, 1), hasta: iso(Y - 1, 12, 31), etiqueta: `en ${Y - 1}` };
  if (/\beste ano\b/.test(t)) return { desde: iso(Y, 1, 1), hasta: hoy, etiqueta: 'este año' };
  const ult = t.match(/\bultim[oa]s? (\d{1,3}|[a-z]+)? ?(dias?|semanas?|mes(?:es)?)\b/);
  if (ult) {
    const n = ult[1] ? (Number(ult[1]) || NUMEROS[ult[1]] || 0) : 1;
    if (n > 0 && n <= 400) {
      const tipo = /^dia/.test(ult[2]) ? 'd' : /^semana/.test(ult[2]) ? 's' : 'm';
      const dias = tipo === 'd' ? n : tipo === 's' ? n * 7 : n * 30;
      const etiqueta = n === 1
        ? { d: 'en el último día', s: 'en la última semana', m: 'en el último mes' }[tipo]
        : { d: `en los últimos ${n} días`, s: `en las últimas ${n} semanas`, m: `en los últimos ${n} meses` }[tipo];
      return { desde: sumarDias(hoy, -(dias - 1)), hasta: hoy, etiqueta };
    }
  }
  const mes = t.match(new RegExp(`\\b(${MESES.join('|')}|setiembre)\\b(?:\\s+(?:de|del)?\\s*(\\d{4}))?`));
  if (mes) {
    const m = mes[1] === 'setiembre' ? 9 : MESES.indexOf(mes[1]) + 1;
    const y = mes[2] ? Number(mes[2]) : (m > M ? Y - 1 : Y);
    if (y >= 2000 && y <= Y) {
      const hasta = iso(y, m, ultimoDiaDe(y, m));
      return { desde: iso(y, m, 1), hasta: hasta > hoy ? hoy : hasta, etiqueta: `en ${MESES[m - 1]}${y !== Y ? ` de ${y}` : ''}` };
    }
  }
  const anio = t.match(/\ben (20\d\d)\b/);
  if (anio && Number(anio[1]) <= Y) { const y = Number(anio[1]); return { desde: iso(y, 1, 1), hasta: y === Y ? hoy : iso(y, 12, 31), etiqueta: `en ${y}` }; }
  return null;
}

// ---------------------------------------------------------------- qué quiere saber y de qué ejercicio

// 'veces' | 'series' | 'ultima' | 'volumen' | 'mejor' | 'resumen'
export function queQuiere(texto) {
  const t = ` ${llano(texto)} `;
  if (/\bcuantas series\b/.test(t)) return 'series';
  if (/\bcuantas veces\b|\bcuantas sesiones\b|\bcuantos dias\b|\bcuantos entrenos\b|\bcuantos entrenamientos\b|\bcuanto (he )?entrenad[oa]\b|\bcuanto entrene\b/.test(t)) return 'veces';
  if (/\bultima vez\b|\bcuando (fue|hice|he hecho|toco|entrene|lo hice)\b|\bcuando\b.*\bultim/.test(t)) return 'ultima';
  if (/\bvolumen\b|\btonelaje\b|\bkilos (en total|totales)\b|\ben total\b|\bcuantos kilos (he )?movid/.test(t)) return 'volumen';
  if (/\brecord\b|\bmejor\b|\bmaximo\b|\bmax\b|\bmas (peso|kilos|pesado|carga)\b|\b1 ?rm\b|\brm\b|\bcuanto (hice|he hecho|levante|he levantado|movi|subi|cargue|meti|tire|empuje)\b|\bcuantos kilos\b|\bque peso\b|\bcon cuanto\b/.test(t)) return 'mejor';
  return 'resumen';
}

// El ejercicio del que habla, de los que ha hecho ([{ id, nombre, veces }], del más hecho al menos): { ejercicio, otros } o null
export function ejercicioDe(texto, ejercicios = []) {
  const q = palabras(texto);
  if (!q.length) return null;
  const tiene = (w) => q.some((x) => igual(x, w));
  let completos = [], parciales = [];
  for (const e of ejercicios) {
    const ws = palabras(e.nombre);
    if (!ws.length) continue;
    const dentro = ws.filter(tiene);
    if (dentro.length === ws.length) completos.push({ e, n: ws.length });
    else {
      const buenas = dentro.filter((w) => w.length >= 4 && !GENERICAS.has(w));
      // dos palabras del nombre, o una que diga algo por sí sola («banca», «sentadilla», «dominadas»)
      if (dentro.length >= 2 && buenas.length >= 1) parciales.push({ e, n: dentro.length });
      else if (buenas.some((w) => w.length >= 5)) parciales.push({ e, n: 1 });
    }
  }
  const orden = (a, b) => b.n - a.n || (b.e.veces || 0) - (a.e.veces || 0);
  completos.sort(orden); parciales.sort(orden);
  if (completos.length) {
    const top = completos[0];
    // («peso muerto» con «Peso muerto» y «Peso muerto rumano»: el de nombre más largo que esté entero; los otros, a mano)
    return { ejercicio: top.e, otros: [...completos.slice(1), ...parciales].filter((x) => x.e.id !== top.e.id).slice(0, 3).map((x) => x.e) };
  }
  if (parciales.length) {
    const n = parciales[0].n;
    const empatados = parciales.filter((x) => x.n === n);
    return { ejercicio: empatados[0].e, otros: parciales.filter((x) => x.e.id !== empatados[0].e.id).slice(0, 3).map((x) => x.e) };
  }
  return null;
}

const PREGUNTA = /^\s*(cuanto|cuanta|cuantos|cuantas|cuando|cual|cuales|que|como|mi record|mi mejor|record|mejor|ultima vez)\b/;

// La consulta: { ejercicio, otros, periodo, que, deModelo? } o null (no parece una pregunta a su historial).
// Una palabra suelta («sentadilla») es una búsqueda, no una pregunta: hace falta algo más (interrogación, periodo o qué).
export function leerPregunta(texto, { ejercicios = [], hoy }) {
  const t = llano(texto).trim();
  if (t.length < 4) return null;
  const pregunta = t.includes('?') || PREGUNTA.test(t.replace(/^[\u00bf\s]+/, ''));
  const periodo = periodoDe(t, hoy);
  const que = queQuiere(t);
  const ej = ejercicioDe(t, ejercicios);
  if (ej && (pregunta || periodo || que !== 'resumen')) return { ejercicio: ej.ejercicio, otros: ej.otros, periodo, que };
  if (!ej && pregunta && (periodo || que === 'veces' || que === 'volumen' || que === 'series')) return { ejercicio: null, otros: [], periodo, que: que === 'mejor' || que === 'ultima' ? 'resumen' : que };
  return null;
}

// ¿Merece la pena preguntárselo al modelo? (parece una pregunta y el lector no la ha entendido)
export const pareceDePregunta = (texto) => {
  const t = llano(texto).trim().replace(/^[\u00bf\s]+/, '');
  return t.length >= 8 && (t.includes('?') || PREGUNTA.test(t));
};

// ---------------------------------------------------------------- el modelo (solo elige de una lista)

export function instruccionesHistorial(ejercicios = [], hoy) {
  const lista = ejercicios.slice(0, 80).map((e) => e.nombre).join('; ');
  return [
    'Lees preguntas de un atleta sobre su propio historial de entrenamiento en una app.',
    'No contestas la pregunta ni das cifras: solo dices de qué ejercicio, de qué periodo y qué quiere saber.',
    'Contesta exactamente con tres líneas:',
    'ejercicio: el nombre copiado tal cual de la lista de abajo, o ninguno',
    'periodo: AAAA-MM para un mes, AAAA para un año, semana, semana pasada, mes, mes pasado, hoy, ayer o siempre',
    'que: mejor (lo más pesado o su récord), ultima (cuándo fue la última vez), veces (cuántas veces o días), volumen (kilos en total) o resumen',
    `Hoy es ${hoy}.`,
    `Ejercicios del atleta: ${lista || 'ninguno'}.`,
  ].join('\n');
}

// Lo que dice el modelo → consulta (como leerPregunta) o null. El ejercicio solo vale si está en la lista
export function leerRespuestaHistorial(texto, { ejercicios = [], hoy }) {
  const t = String(texto || '');
  const campo = (k) => (t.match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')) || [])[1]?.trim().replace(/^["\u00ab]|["\u00bb.]$/g, '') || '';
  const nombre = campo('ejercicio'), per = llano(campo('periodo')), que = llano(campo('que'));
  if (!['mejor', 'ultima', 'veces', 'volumen', 'resumen'].includes(que)) return null;
  const ej = llano(nombre) && llano(nombre) !== 'ninguno' ? ejercicios.find((e) => llano(e.nombre) === llano(nombre)) : null;
  if (llano(nombre) && llano(nombre) !== 'ninguno' && !ej) return null;
  const [Y] = hoy.split('-').map(Number);
  let periodo = null;
  const m = per.match(/^(\d{4})-(\d{2})$/);
  if (m) periodo = periodoDe(`${MESES[Number(m[2]) - 1] || ''} de ${m[1]}`, hoy);
  else if (/^\d{4}$/.test(per)) { if (Number(per) > Y) return null; periodo = periodoDe(`en ${per}`, hoy); }
  else if (per === 'semana') periodo = periodoDe('esta semana', hoy);
  else if (per === 'semana pasada') periodo = periodoDe('semana pasada', hoy);
  else if (per === 'mes') periodo = periodoDe('este mes', hoy);
  else if (per === 'mes pasado') periodo = periodoDe('mes pasado', hoy);
  else if (per === 'hoy' || per === 'ayer') periodo = periodoDe(per, hoy);
  else if (per !== 'siempre' && per) return null;
  if (!ej && !['veces', 'volumen', 'resumen'].includes(que)) return null;
  return { ejercicio: ej || null, otros: [], periodo, que, deModelo: true };
}

// ---------------------------------------------------------------- la respuesta (de su historial)

const kgSerie = (s) => `${pesoTxt(s.kg, 2)} × ${s.reps}`;
const enPeriodo = (f, p) => !p || (f && f >= p.desde && f <= p.hasta);
const plural = (n, uno, varios) => `${num(n, 0)} ${n === 1 ? uno : varios}`;
const miles = (v) => {
  const n = Math.round(Number(pesoNum(v, 0).replace(',', '.')) || 0);
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${etiquetaPeso()}`;
};

// { titulo, lineas: [texto], ejercicio (para abrir su ficha) | null, vacio } — series: las de api.historial; sesiones: las
// de api.entrenamientos ({ fecha })
export function responderHistorial(consulta, { series = [], sesiones = [], hoy }) {
  const { ejercicio, periodo, que } = consulta;
  const cuando = periodo ? periodo.etiqueta : 'desde que apuntas';
  if (!ejercicio) {
    const ss = series.filter((s) => enPeriodo(s.fecha, periodo) && Number(s.reps) > 0);
    const dias = new Set([...ss.map((s) => s.fecha), ...sesiones.filter((x) => enPeriodo(x.fecha, periodo)).map((x) => x.fecha)].filter(Boolean));
    const ton = ss.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
    const titulo = periodo ? `Tus entrenos ${periodo.etiqueta}` : 'Tus entrenos';
    if (!dias.size) return { titulo, lineas: [`No tienes entrenos apuntados ${cuando}.`], ejercicio: null, vacio: true };
    const lineas = [];
    if (que === 'volumen') lineas.push(`Kilos movidos: ${miles(ton)}, en ${plural(ss.length, 'serie', 'series')}.`);
    else if (que === 'series') lineas.push(`${plural(ss.length, 'serie apuntada', 'series apuntadas')}, en ${plural(dias.size, 'día', 'días')}.`);
    else lineas.push(`Entrenaste ${plural(dias.size, 'día', 'días')}${ss.length ? `, con ${plural(ss.length, 'serie', 'series')}` : ''}.`);
    if (que === 'resumen' && ton > 0) lineas.push(`Kilos movidos: ${miles(ton)}.`);
    return { titulo, lineas, ejercicio: null, vacio: false };
  }
  const todas = series.filter((s) => s.ejercicio_id === ejercicio.id);
  const ss = todas.filter((s) => enPeriodo(s.fecha, periodo));
  const titulo = `${ejercicio.nombre}${periodo ? `, ${periodo.etiqueta}` : ''}`;
  if (!ss.length) {
    const ult = todas.map((s) => s.fecha).filter(Boolean).sort().pop();
    return { titulo, lineas: [`No tienes series de ${ejercicio.nombre.toLowerCase()} ${cuando}.`, ...(ult ? [`La última vez fue el ${fmtCorta(ult)} (${hace(ult, hoy)}).`] : [])], ejercicio, vacio: true };
  }
  const dias = new Set(ss.map((s) => s.sesion_id || s.fecha));
  const conKg = ss.filter((s) => Number(s.kg) > 0 && Number(s.reps) > 0);
  const pesada = conKg.reduce((m, s) => (!m || Number(s.kg) > Number(m.kg) || (Number(s.kg) === Number(m.kg) && Number(s.reps) > Number(m.reps)) ? s : m), null);
  let mejorE = null;
  for (const s of conKg) { const v = e1rm(s); if (v != null && (!mejorE || v > mejorE.v)) mejorE = { v, s }; }
  const masReps = ss.reduce((m, s) => (Number(s.reps) > (Number(m?.reps) || 0) ? s : m), null);
  const ult = [...ss].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.numero || 0) - (b.numero || 0))).pop();
  const delUltimo = ss.filter((s) => (s.sesion_id || s.fecha) === (ult.sesion_id || ult.fecha) && Number(s.kg) > 0);
  const topUltimo = delUltimo.reduce((m, s) => (!m || Number(s.kg) > Number(m.kg) || (Number(s.kg) === Number(m.kg) && Number(s.reps) > Number(m.reps)) ? s : m), null);
  const ton = ss.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
  const L = {
    pesada: pesada ? `Lo más pesado: ${kgSerie(pesada)} (${fmtCorta(pesada.fecha)}).` : masReps ? `Lo máximo: ${plural(Number(masReps.reps), 'repetición', 'repeticiones')} (${fmtCorta(masReps.fecha)}).` : null,
    e1rm: mejorE ? `1RM estimado: ${pesoTxt(mejorE.v, 1)} (con ${kgSerie(mejorE.s)} el ${fmtCorta(mejorE.s.fecha)}).` : null,
    veces: `${plural(dias.size, 'sesión', 'sesiones')} y ${plural(ss.length, 'serie', 'series')}${periodo ? '' : ' desde que apuntas'}.`,
    ultima: `La última vez: el ${fmtCorta(ult.fecha)} (${hace(ult.fecha, hoy)})${topUltimo ? `, con ${kgSerie(topUltimo)}` : ''}.`,
    volumen: `Kilos movidos: ${miles(ton)}.`,
  };
  const orden = {
    mejor: ['pesada', 'e1rm', 'veces'],
    ultima: ['ultima', 'pesada'],
    veces: ['veces', 'ultima'],
    series: ['veces', 'ultima'],
    volumen: ['volumen', 'veces'],
    resumen: ['pesada', 'veces', 'ultima'],
  }[que] || ['pesada', 'veces', 'ultima'];
  return { titulo, lineas: orden.map((k) => L[k]).filter(Boolean), ejercicio, vacio: false };
}
