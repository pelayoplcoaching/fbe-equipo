// (27/12/2026, las seis mejoras de FBE Esencial, 6) «Traer mis pesos de otra app»: quien viene de apuntar en otra app (Hevy,
// Strong, FitNotes o cualquiera que exporte una tabla) elige su archivo y, para cada ejercicio de su rutina, la app le
// propone sus kilos de partida con lo que hizo allí. El archivo se lee en su móvil y no se manda a ningún sitio: lo único
// que se guarda son los kilos que él confirme, igual que si los escribiera a mano (apuntarKilosPartida). No toca su plan ni
// el motor: son la referencia que ya enseña «¿Qué peso pongo?» en la semana 1. Lógica pura (test/importar-historial.test.mjs).
import { llano } from './ia-texto.js';
import { nombreLimpio } from './importar-rutina.js';
import { e1rm, kgPara } from './calculos.js';

export const TOPE_BYTES = 15 * 1024 * 1024;   // un archivo de años cabe de sobra; más es que no es esto
export const SEMANAS_VALE = 12;               // lo de hace más de doce semanas se enseña con su fecha, pero no se pone solo
export const REPS_PARTIDA = 10;               // los kilos de partida son «para una serie de unas diez repeticiones»
const LB = 0.45359237;

// ---------- la tabla ----------
// Un CSV como los de verdad: con coma, punto y coma o tabulador, comillas, saltos de línea dentro de las comillas y BOM
export function leerTabla(texto) {
  const s = String(texto || '').replace(/^\uFEFF/, '');
  const primera = s.slice(0, s.search(/\r?\n|$/) < 0 ? s.length : s.search(/\r?\n|$/));
  const sep = [',', ';', '\t'].map((c) => [c, primera.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const filas = [];
  let fila = [], campo = '', dentro = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dentro) {
      if (c === '"') { if (s[i + 1] === '"') { campo += '"'; i++; } else dentro = false; } else campo += c;
    } else if (c === '"') dentro = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      fila.push(campo); campo = '';
      if (fila.some((x) => x.trim())) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((x) => x.trim())) filas.push(fila);
  return filas;
}

// ---------- las columnas ----------
// Cada dato, por los nombres con que lo exportan las apps (en inglés o en español). El primero que case.
const COLUMNAS = {
  fecha: ['start_time', 'date', 'fecha', 'workout date', 'start time', 'hora de inicio'],
  ejercicio: ['exercise_title', 'exercise name', 'exercise', 'ejercicio', 'nombre del ejercicio', 'exercise_name'],
  kg: ['weight_kg', 'weight (kg)', 'weight (kgs)', 'peso (kg)', 'kg', 'weightkg'],
  lb: ['weight_lbs', 'weight (lbs)', 'weight (lb)', 'peso (lb)', 'lbs'],
  peso: ['weight', 'peso'],
  unidad: ['weight unit', 'unidad de peso', 'unit', 'unidad'],
  reps: ['reps', 'repetitions', 'repeticiones'],
  rpe: ['rpe'],
  tipo: ['set_type', 'set type', 'tipo de serie', 'iswarmup'],
  orden: ['set order', 'set_index', 'orden de la serie'],
};
const cab = (t) => llano(String(t || '')).replace(/\s+/g, ' ').trim();
export function columnasDe(cabecera = []) {
  const c = cabecera.map(cab), out = {};
  for (const [k, nombres] of Object.entries(COLUMNAS)) {
    for (const n of nombres) { const i = c.indexOf(n); if (i >= 0) { out[k] = i; break; } }
  }
  return out;
}
// De qué app parece (solo para decirlo en la pantalla)
export function origenDe(cabecera = []) {
  const c = cabecera.map(cab);
  if (c.includes('exercise_title') && c.includes('set_type')) return 'Hevy';
  if (c.includes('workout name') && c.includes('set order')) return 'Strong';
  if (c.includes('exercise') && c.includes('category')) return 'FitNotes';
  return null;
}

// ---------- los datos ----------
const MES = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 };
const fechaValida = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  if (y < 1990 || y > 2100 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return t.toISOString().slice(0, 10);
};
// «2024-01-15 10:00:00», «15 Jan 2024, 10:00», «15 ene 2024», «Jan 15, 2024» o «15/01/2024» (día primero) → «2024-01-15»
export function fechaDe(v) {
  const t = llano(String(v || '')).trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t);
  if (m) return fechaValida(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})(?: de)?[ -]([a-z]{3})[a-z]*\.?(?: de)?[ ,-]+(\d{4})/.exec(t);
  if (m && MES[m[2]]) return fechaValida(+m[3], MES[m[2]], +m[1]);
  m = /^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/.exec(t);
  if (m && MES[m[1]]) return fechaValida(+m[3], MES[m[1]], +m[2]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(t);
  if (m) return fechaValida(+m[3], +m[2], +m[1]) || fechaValida(+m[3], +m[1], +m[2]);
  return null;
}
// «82,5», «82.5» y «1,025.5»
export function numeroDe(v) {
  let t = String(v ?? '').trim().replace(/\s/g, '');
  if (!t) return null;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else t = t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
const esLibras = (t) => /^(lb|lbs|libra|libras|pound|pounds)$/.test(cab(t));
const esCalentamiento = (tipo, orden) => /warm|calent|^true$/.test(cab(tipo)) || /^w/.test(cab(orden));

// El archivo entero → { origen, series: [{ fecha, ejercicio, kg, reps, rpe }], dudaUnidad, error }
// unidad: 'kg' | 'lb' para los archivos que no la dicen (la app pregunta: dudaUnidad); sin contestar, kilos
export function leerHistorial(texto, { unidad = null } = {}) {
  const [cabecera, ...filas] = leerTabla(texto);
  if (!cabecera) return { error: 'vacio', series: [] };
  const c = columnasDe(cabecera);
  if (c.ejercicio == null || c.reps == null || (c.kg == null && c.lb == null && c.peso == null)) return { error: 'columnas', series: [] };
  const series = [];
  const dudaUnidad = c.kg == null && c.lb == null && c.unidad == null;
  for (const f of filas) {
    if (esCalentamiento(f[c.tipo], c.tipo == null ? f[c.orden] : '')) continue;
    const ejercicio = String(f[c.ejercicio] || '').trim().slice(0, 120);
    const reps = numeroDe(f[c.reps]);
    let kg = c.kg != null ? numeroDe(f[c.kg]) : null;
    if (kg == null && c.lb != null) { const x = numeroDe(f[c.lb]); kg = x == null ? null : x * LB; }
    if (kg == null && c.peso != null) {
      const x = numeroDe(f[c.peso]);
      const lb = c.unidad != null ? esLibras(f[c.unidad]) : unidad === 'lb';
      kg = x == null ? null : lb ? x * LB : x;
    }
    if (!ejercicio || !(reps >= 1) || reps > 100 || !(kg > 0) || kg > 600) continue;
    const rpe = c.rpe == null ? null : numeroDe(f[c.rpe]);
    series.push({ fecha: c.fecha == null ? null : fechaDe(f[c.fecha]), ejercicio, kg: Math.round(kg * 100) / 100, reps: Math.round(reps), rpe: rpe >= 5 && rpe <= 10 ? rpe : null });
  }
  if (!series.length) return { error: 'sin_series', series: [] };
  return { origen: origenDe(cabecera), series, dudaUnidad, error: null };
}

// ---------- por ejercicio ----------
const dias = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
// Hacia abajo: mejor quedarse corto el primer día. De kilo en kilo por debajo de 10; después, de 2,5 en 2,5
export const redondeaAbajo = (kg) => { const p = kg < 10 ? 1 : 2.5; return Math.floor(kg / p + 1e-9) * p; };

// Los kilos para unas diez repeticiones con lo de ese ejercicio: si en sus últimas doce semanas apuntadas hizo series de 8 a
// 12, el peso de la más pesada del último día que las hizo; si no, desde su mejor serie de 1 a 12 repeticiones, con el
// 1RM estimado de siempre y dejando dos en reserva. null si solo hay series de más de doce.
// (con una exportación real de Strong) Las de calentar no siempre vienen marcadas: la barra vacía para diez, en quien hace
// sentadillas con 105 kg, no es su peso. Una serie cuenta si da al menos tres cuartas partes de su mejor marca de esas semanas.
export const PARTE_DE_VERDAD = 0.75;
export function kilosPara(series = []) {
  const marca = Math.max(0, ...series.map((s) => e1rm({ kg: s.kg, reps: s.reps }) || 0));
  const con = series.filter((s) => s.reps >= REPS_PARTIDA - 2 && s.reps <= REPS_PARTIDA + 2 && (e1rm({ kg: s.kg, reps: s.reps }) || 0) >= marca * PARTE_DE_VERDAD);
  if (con.length) {
    const ultimo = con.reduce((m, s) => ((s.fecha || '') > m ? s.fecha : m), '');
    const mejor = con.filter((s) => (s.fecha || '') === ultimo).reduce((m, s) => (s.kg > m.kg ? s : m));
    return { kg: redondeaAbajo(mejor.kg), serie: mejor };
  }
  let mejor = null, top = 0;
  for (const s of series) { const x = e1rm(s); if (x && x > top) { top = x; mejor = s; } }
  if (!mejor) return null;
  const kg = redondeaAbajo(kgPara(top, REPS_PARTIDA, 2, 0.5));
  return kg > 0 ? { kg, serie: mejor } : null;
}
// Lo que hizo en cada ejercicio de la otra app: [{ nombre, veces, ultima, viejo, kg, serie, par }], de más a menos usado.
// (con una exportación real de Hevy) Con mancuernas hay quien apunta el peso de una y hay quien suma las dos: aquí el peso es
// el de una. par: va con dos mancuernas. mancuernas: 'dos' si las sumaba (la serie guarda lo que apuntó, en `apuntado`).
export function porEjercicio(series = [], hoy, { mancuernas = 'una' } = {}) {
  const g = new Map();
  const suma = new Map();
  const par = (n) => { if (!suma.has(n)) suma.set(n, conDosMancuernas(n)); return suma.get(n); };
  for (const x of series) {
    const s = mancuernas === 'dos' && par(x.ejercicio) ? { ...x, kg: x.kg / 2, apuntado: x.kg } : x;
    const k = nombreLimpio(s.ejercicio);
    if (!k) continue;
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(s);
  }
  return [...g.values()].map((l) => {
    const ultima = l.reduce((m, s) => ((s.fecha || '') > m ? s.fecha : m), '') || null;
    const cerca = ultima ? l.filter((s) => s.fecha && dias(s.fecha, ultima) <= SEMANAS_VALE * 7) : l;
    const k = kilosPara(cerca);
    return { nombre: l[0].ejercicio, veces: l.length, ultima, viejo: !ultima || dias(ultima, hoy) > SEMANAS_VALE * 7, kg: k?.kg ?? null, serie: k?.serie ?? null, par: par(l[0].ejercicio) };
  }).filter((x) => x.kg != null).sort((a, b) => b.veces - a.veces || a.nombre.localeCompare(b.nombre));
}

// ---------- qué ejercicio es ----------
// Cada app llama a lo mismo de una manera («Bench Press (Barbell)», «Press de Banca (Barra)», «Press banca»). En vez de
// comparar palabras, cada nombre (de allí y de la biblioteca, en español o en inglés) se traduce a un movimiento, su material
// y lo que cambia los kilos (inclinado, a una mano, sentado…). Solo se pone solo lo que coincide en todo.
// [movimiento, cómo se reconoce, material si no lo dice]; gana el primero que case: los más concretos, arriba.
const MOVIMIENTOS = [
  ['hip-thrust', /hip thrust|empuje de cadera/, 'barra'],
  ['puente', /glute bridge|puente de gluteo/],
  ['gemelo', /calf|gemelo|talones|soleo/],
  ['aduccion', /adduct|aductor|aduccion/, 'maquina'],
  ['abduccion', /abduct|abduccion/, 'maquina'],
  ['pm-rumano', /romanian|rumano|\brdl\b|stiff leg|piernas rigidas/, 'barra'],
  ['pm-sumo', /\bsumo\b/, 'barra'],
  ['pm-hexagonal', /(trap|hex) bar deadlift|peso muerto.*(trap|hex)/, 'barra'],
  ['buenos-dias', /good ?mornings?|buenos dias/, 'barra'],
  ['pm', /deadlift|peso muerto/, 'barra'],
  ['bulgara', /bulgarian|bulgara/],
  ['goblet', /goblet/, 'mancuernas'],
  ['hack', /hack squat|sentadilla hack|\bhack\b/, 'maquina'],
  ['pendulo', /pendulum|pendulo/, 'maquina'],
  ['cinturon', /belt squat|sentadilla con cinturon/],
  ['frontal', /front squat|sentadilla frontal/, 'barra'],
  ['split', /split squat/],
  ['zancada', /lunges?|zancadas?|desplantes?/],
  ['subida', /step ?ups?|subidas? al? /],
  ['prensa', /leg press|\bprensa\b/, 'maquina'],
  ['sentadilla', /squats?|sentadillas?/, 'barra'],
  ['ext-cuadriceps', /leg extensions?|extension(es)? de (cuadriceps|piernas?)/, 'maquina'],
  ['curl-femoral', /(leg|hamstring) curl|curl (de )?(femoral|isquio\w*|piernas?)/, 'maquina'],
  ['patada-gluteo', /glute kickback|cable kickback|patada de gluteo/],
  ['patada-triceps', /triceps kickback|patada de triceps/, 'mancuernas'],
  ['hiperextension', /(back|hyper) ?extensions?|hiperextension|extensiones en banco/],
  ['face-pull', /face ?pulls?/, 'polea'],
  ['pajaros', /rear delt|reverse fl(y|ye|ies)|pajaros|delt post|contractora invertida|poleas reverso/],
  ['aperturas', /\bfl(y|ye|yes|ies)\b|aperturas?|pec ?(deck|fly)|crossovers?|cruces? (de|en) polea|contractora/],
  ['press-frances', /skull ?crushers?|french press|press frances|rompecraneos|lying triceps extension/],
  ['trasnuca', /overhead (cable )?(triceps )?extension|triceps overhead|trasnuca|katana/],
  ['ext-triceps', /(triceps|rope|cable|bar) (push|press) ?downs?|push ?downs?|triceps extensions?|extension(es)? de triceps|extensiones desde polea alta/, 'polea'],
  ['remo-punta', /landmine rows?|remo en punta|meadows/, 'barra'],
  ['landmine', /landmine/, 'barra'],
  ['pullover', /pull ?overs?|straight ?arm|brazos rectos/],
  ['pecho', /bench press|press (de )?(banca|banco|pecho|plano|inclinado|declinado)|chest press|(incline|decline) press/, 'barra'],
  ['arnold', /arnold/, 'mancuernas'],
  ['press-hombro', /(overhead|shoulder|military) press|press (de )?hombros?|press militar|\bohp\b/],
  ['menton', /upright rows?|remo al menton/],
  ['elev-laterales', /lateral raises?|elevacion(es)? lateral(es)?/, 'mancuernas'],
  ['elev-frontales', /front raises?|elevacion(es)? frontal(es)?/],
  ['encogimientos', /shrugs?|encogimientos?/],
  ['dominadas', /(pull|chin) ?ups?|dominadas?/],
  ['jalon', /(lat )?pull ?downs?|jalon(es)?|polea al pecho/, 'polea'],
  ['remo-t', /t[- ]?bar rows?|remo en t\b/],
  ['remo-pendlay', /pendlay/, 'barra'],
  ['remo-seal', /seal rows?/],
  ['remo', /\brows?\b|\bremo\b/],
  ['fondos', /\bdips?\b|fondos/],
  ['muneca', /wrist|muneca/],
  ['curl-martillo', /hammer|martillo/, 'mancuernas'],
  ['curl-predicador', /preacher|predicador|scott/],
  ['curl-concentrado', /concentrat|concentrado/, 'mancuernas'],
  ['curl-arana', /spider curl|curl arana/],
  ['curl', /\bcurls?\b/],
  ['crunch', /crunch(es)?/],
];
const MATERIALES = [
  ['multipower', /smith|multipower/], ['mancuernas', /dumbbells?|mancuernas?|\bdb\b/], ['polea', /cables?|poleas?|rope|cuerda|gironda/],
  ['maquina', /machine|maquina|\bmaq\b|lever(age)?|plate loaded|pec ?deck/], ['kettlebell', /kettlebells?|pesa rusa/], ['goma', /\bbands?\b|gomas?|\bbandas?\b|banded/],
  ['corporal', /body ?weight|peso corporal|assisted|asistid[ao]s?|weighted|lastrad[ao]s?|con lastre/], ['barra', /barbell|\bbarra\b|\bbb\b|ez bar|barra z|safety bar/],
];
// En la polea, «barra» es el agarre, no el material
const SOLO_POLEA = new Set(['jalon', 'ext-triceps', 'face-pull']);
const MATICES = [
  ['inclinado', /inclin(e|ado|ada)/], ['declinado', /declin(e|ado|ada)/], ['cerrado', /close ?grip|agarre (cerrado|estrecho)/],
  ['unilateral', /(single|one) (arm|leg)|iso ?lateral|unilateral|a una (mano|pierna)|una mano/], ['sentado', /seated|sentad[ao]/], ['tumbado', /lying|tumbad[ao]|prone/],
  ['pie', /standing|de pie\b/], ['alto', /\balto\b|high row/], ['safety', /safety/], ['hatfield', /hatfield/], ['platz', /platz/], ['inverso', /reverse hyper/], ['supino', /supin[oa]|underhand|reverse grip|chin ?ups?/], ['neutro', /neutral|neutr[oa]/],
];
// Lo que cambia los kilos siempre, y lo que solo los cambia en el femoral y el gemelo (sentado, tumbado, de pie)
const PESAN = ['inclinado', 'declinado', 'cerrado', 'unilateral', 'alto', 'safety', 'hatfield', 'platz', 'inverso'];
const POSTURA = ['sentado', 'tumbado', 'pie'];
const CON_POSTURA = new Set(['curl-femoral', 'gemelo']);
const simple = (t) => ` ${llano(t).replace(/[^a-z0-9]+/g, ' ').trim()} `;
export function queEs(nombre) {
  const t = simple(nombre);
  const m = MOVIMIENTOS.find(([, re]) => re.test(t));
  if (!m) return null;
  let materiales = MATERIALES.filter(([, re]) => re.test(t)).map(([k]) => k);
  if (materiales.includes('multipower')) materiales = materiales.filter((x) => x !== 'maquina');   // («Smith Machine»)
  if (SOLO_POLEA.has(m[0]) && materiales.every((x) => x === 'barra' || x === 'polea')) materiales = ['polea'];
  // («Chest Press» y «Press de pecho» a secas son la máquina; «Pull over desde polea», la polea)
  const deSerie = m[0] === 'pecho' && /chest press|press (de )?pecho/.test(t) ? 'maquina' : m[2] || null;
  if (!materiales.length && deSerie) materiales = [deSerie];
  const matices = MATICES.filter(([, re]) => re.test(t)).map(([k]) => k);
  return { mov: m[0], materiales, matices };
}
// Los que se hacen con una mancuerna en cada mano: donde alguien puede haber sumado las dos
const CON_UNA = new Set(['goblet', 'pullover', 'trasnuca', 'curl-concentrado', 'patada-triceps', 'patada-gluteo', 'pm-sumo', 'remo', 'puente', 'hip-thrust', 'crunch', 'landmine']);
export function conDosMancuernas(nombre) {
  const q = queEs(nombre);
  return !!q && q.materiales.includes('mancuernas') && !q.matices.includes('unilateral') && !CON_UNA.has(q.mov);
}
// Cómo casan dos nombres: 3 es el mismo; 2, el mismo movimiento con algo sin decir; 1, el mismo movimiento de otra manera;
// 0, no tienen que ver
export function casan(a, b) {
  const A = queEs(a), B = queEs(b);
  if (!A || !B) return nombreLimpio(a) === nombreLimpio(b) && nombreLimpio(a) ? 3 : 0;
  if (A.mov !== B.mov) return 0;
  const comun = A.materiales.filter((x) => B.materiales.includes(x));
  if (A.materiales.length && B.materiales.length && !comun.length) return 1;
  if (PESAN.some((k) => A.matices.includes(k) !== B.matices.includes(k))) return 1;
  if (CON_POSTURA.has(A.mov)) {
    const pa = POSTURA.filter((k) => A.matices.includes(k)), pb = POSTURA.filter((k) => B.matices.includes(k));
    if (pa.length && pb.length && !pa.some((k) => pb.includes(k))) return 1;
    if (pa.join() !== pb.join()) return 2;
  }
  return comun.length === 1 && A.materiales.length === 1 && B.materiales.length === 1 ? 3 : 2;
}

// ---------- con los de su rutina ----------
// ejercicios: los de su rutina [{ id, nombre }]; hechos: porEjercicio(). Para cada uno: { ejercicio, de (el suyo de la otra
// app, o null), seguro (se pone solo: es el mismo y es reciente), opciones: [los del mismo movimiento, para elegir a mano] }
export function emparejar(ejercicios = [], hechos = []) {
  return ejercicios.map((ejercicio) => {
    const l = hechos.map((h) => ({ h, c: casan(ejercicio.nombre, h.nombre) })).filter((x) => x.c > 0)
      .sort((a, b) => b.c - a.c || (a.h.viejo ? 1 : 0) - (b.h.viejo ? 1 : 0) || b.h.veces - a.h.veces);
    // (lo que solo comparte el movimiento se ofrece, pero no se propone: unas sentadillas en máquina no son las de barra)
    const [x, y] = l.filter((z) => z.c >= 2);
    const seguro = !!x && x.c === 3 && !x.h.viejo && !(y && y.c === 3 && !y.h.viejo && y.h.kg !== x.h.kg);
    return { ejercicio, de: x?.h || null, seguro, opciones: l.map((z) => z.h).slice(0, 6) };
  });
}

// ---------- los textos ----------
export const ERRORES = {
  vacio: 'El archivo está vacío.',
  columnas: 'No encuentro las columnas de ejercicio, repeticiones y peso. Tiene que ser el archivo CSV que exporta tu otra app, sin cambiarlo.',
  sin_series: 'El archivo no tiene ninguna serie con peso y repeticiones.',
  grande: 'El archivo es demasiado grande. ¿Seguro que es el de tus entrenos?',
  leer: 'No se ha podido leer el archivo. Vuelve a exportarlo y prueba otra vez.',
};
const coma = (n) => String(n).replace('.', ',');
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const fechaCorta = (f) => { if (!f) return null; const [y, m, d] = f.split('-').map(Number); return `${d} ${MESES[m - 1]} ${y}`; };
// «Bench Press (Barbell): 80 kg × 8, el 12 dic 2026»
export const textoDe = (h) => (h?.serie ? `${h.nombre}: ${coma(Math.round((h.serie.apuntado ?? h.serie.kg) * 10) / 10)} kg${h.serie.apuntado ? ' entre las dos' : ''} × ${h.serie.reps}${h.serie.fecha ? `, el ${fechaCorta(h.serie.fecha)}` : ''}` : h?.nombre || '');
