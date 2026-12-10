// (3/12/2026, capítulo de selección de ejercicios) Los seis movimientos básicos y lo que sale de ellos: «Qué trabaja» en
// la ficha de cada ejercicio, los avisos al coach antes de publicar, lo que les falta a sus plantillas, el orden de las
// alternativas (las del mismo movimiento primero), los ejercicios a una pierna o a un brazo y el básico que se queda detrás
// de los pequeños. Textos aprobados por Pelayo el 3/12/2026 (Claude Doc «Capítulo de selección de ejercicios: propuesta»).
// Lógica pura, sin pantallas. En la app no sale el libro del que sale el capítulo ni su autor.
import { patronEjercicio } from './diseno.js';

const plano = (s) => ` ${String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[()/,.;:'"-]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
const tipos = (e) => (Array.isArray(e?.tipo) ? e.tipo : e?.tipo ? [e.tipo] : []);
const grupos = (e) => (Array.isArray(e?.grupos_musculares) ? e.grupos_musculares : Array.isArray(e?.grupos) ? e.grupos : []).filter(Boolean);
const nombreDe = (e) => (typeof e === 'string' ? e : e?.nombre || e?.ejercicio?.nombre || '');

// ---------- Los seis movimientos ----------
// [clave, nombre, ejemplos, artículo («un» o «una»)]
export const MOVIMIENTOS = [
  ['sentadilla', 'ejercicio tipo sentadilla', 'sentadilla, prensa, zancada', 'un'],
  ['bisagra', 'bisagra de cadera', 'peso muerto, rumano, buenos días', 'una'],
  ['empuje_h', 'empuje horizontal', 'press de pecho o banca, fondos, flexiones', 'un'],
  ['empuje_v', 'empuje vertical', 'press de hombros', 'un'],
  ['tiron_h', 'tirón horizontal', 'remo', 'un'],
  ['tiron_v', 'tirón vertical', 'jalón o dominadas', 'un'],
];
export const CLAVES_MOVIMIENTO = MOVIMIENTOS.map((m) => m[0]);
export const nombreMovimiento = (k) => MOVIMIENTOS.find((m) => m[0] === k)?.[1] || null;
const articulo = (k) => MOVIMIENTOS.find((m) => m[0] === k)?.[3] || 'un';

const NO_ES = /\b(gemelos?|elevaci(on|ones) de talones|soleo|sissy|nordico inverso|hip ?thrust|puentes? de gluteos?|glute bridge|empuje de cadera|remo al menton|upright row|ergometro|remoergometro|concept ?2|colgar(se)?|colgado|triceps|pull ?over|brazos? (rectos|estirados)|face ?pulls?|pajaros?|reverse fly|delt post(erior)?|leg swing|press frances|aperturas?|cruces?|pec ?deck|contractora)\b/;
const REGLAS = [
  ['empuje_v', /\b(press (militar|de hombros?|hombros?|arnold|vertical|por encima)|militar|arnold|overhead press|ohp|push press|landmine (shoulder )?press|shoulder press|flexiones en pica|pike)\b/],
  ['empuje_h', /\b(press (de )?banca|banca|press (plano|inclinado|declinado|de pecho|en maquina|cerrado)|chest press|bench press|flexiones|push ?ups?|fondos|dips?)\b/],
  ['tiron_v', /\b(dominadas?|chin ?ups?|pull ?ups?|jalon(es)?|lat ?pulldown|pulldown)\b/],
  ['tiron_h', /\b(remos?|rows?|seal row|pendlay|meadows|yates)\b/],
  ['bisagra', /\b(peso muerto|rumano|rdl|buenos dias|good ?mornings?|hiperextensi(on|ones)|hyperextensions?|extensi(on|ones) (lumbar(es)?|en banco)|swings?|pull ?through|deadlift|rack pull|stiff)\b/],
  ['sentadilla', /\b(sentadillas?|squats?|prensa|leg press|hack|pendulo|belt squat|goblet|jaca|zancadas?|lunges?|bulgaras?|split squat|step ?ups?|subidas? al (cajon|banco)|pistol)\b/],
];

// El movimiento de un ejercicio ({ nombre, grupos_musculares, tipo }), o null (aislamiento, core, cardio, el hip thrust…)
export function movimientoDe(e) {
  const n = plano(nombreDe(e));
  if (n.trim()) {
    if (NO_ES.test(n)) return null;
    for (const [k, re] of REGLAS) if (re.test(n)) return k;
    const p = patronEjercicio(nombreDe(e), grupos(e), tipos(e));
    if (['cardio', 'core', 'brazo', 'pierna'].includes(p)) return null;
  }
  // Sin nombre que lo diga: por su grupo principal, solo si no es de aislamiento
  if (!tipos(e).length || tipos(e)[0] === 'aislamiento') return null;
  return { pectoral: 'empuje_h', deltoides: 'empuje_v', cuadriceps: 'sentadilla' }[grupos(e)[0]] || null;
}

// ---------- A una pierna o a un brazo ----------
export const esUnilateral = (e) => /\b((a|con) (una|un) (pierna|mano|brazo)|unilateral(es)?|bulgaras?|zancadas?|lunges?|split squat|step ?(ups?|downs?)|subidas? al (cajon|banco)|pistol|alternad[oa]s?|single (arm|leg))\b/.test(plano(nombreDe(e)));
export const LINEA_UNILATERAL = 'Empieza por tu lado más flojo y haz con el otro las mismas repeticiones, no más.';

// ---------- «Qué trabaja» (la ficha de cada ejercicio) ----------
export const esHipThrust = (e) => /\b(hip ?thrust|puentes? de gluteos?|glute bridge|empuje de cadera)\b/.test(plano(nombreDe(e)));
const TRABAJA = {
  sentadilla: 'Tipo sentadilla: cuádriceps, glúteos y aductores.',
  unilateral: 'Tipo sentadilla, a una pierna: cuádriceps, glúteos y aductores, y además el equilibrio.',
  bisagra: 'Bisagra de cadera: glúteos e isquios; la zona lumbar trabaja para sujetar.',
  hip: 'Hip thrust y puentes: sobre todo los glúteos, en la parte de arriba del recorrido.',
  empuje_h: 'Empuje hacia delante: pecho, hombro de delante y tríceps.',
  empuje_v: 'Empuje hacia arriba: hombro (sobre todo el de delante y el del lado), tríceps y la parte alta del pecho.',
  tiron_v: 'Tirón desde arriba: dorsal y buena parte de la espalda, bíceps y antebrazo.',
  tiron_h: 'Tirón hacia ti: espalda media y dorsal, hombro de atrás, bíceps y antebrazo.',
};
const MUSCULO = {
  pectoral: 'el pecho', espalda: 'la espalda', deltoides: 'el hombro', cuadriceps: 'el cuádriceps', gluteo: 'los glúteos', isquiotibiales: 'los isquios',
  biceps: 'el bíceps', triceps: 'el tríceps', abdominales: 'el abdomen', gemelo: 'los gemelos', antebrazo: 'el antebrazo', aductores: 'los aductores', lumbares: 'la zona lumbar',
};
export const TIPO_LLANO = {
  basico: 'Básico: de los que más fuerza construyen; va al principio de la sesión.',
  multiarticular: 'Multiarticular: mueve varias articulaciones; más repeticiones y atento a notar el músculo.',
  aislamiento: 'Aislamiento: una sola articulación, más ligero y con más repeticiones.',
};
// básico · multiarticular · aislamiento (como el motor: el básico manda; el primero de la lista decide el resto), o null
export function tipoDe(e) {
  const t = tipos(e);
  if (!t.length) return null;
  return t.includes('basico') ? 'basico' : t[0] === 'aislamiento' ? 'aislamiento' : t.includes('multiarticular') ? 'multiarticular' : null;
}
// → { movimiento: texto | null, tipo: texto | null } (las dos null: no se enseña nada)
export function queTrabaja(e) {
  const tipo = tipoDe(e);
  if (patronEjercicio(nombreDe(e), grupos(e), tipos(e)) === 'cardio') return { movimiento: null, tipo: null };
  let movimiento = null;
  if (tipo === 'aislamiento') {
    const m = MUSCULO[grupos(e)[0]];
    movimiento = m ? `Sobre todo ${m}; completa lo que los movimientos grandes no cubren.` : null;
  } else if (esHipThrust(e)) movimiento = TRABAJA.hip;
  else {
    const k = movimientoDe(e);
    movimiento = k === 'sentadilla' && esUnilateral(e) ? TRABAJA.unilateral : k ? TRABAJA[k] : null;
  }
  return { movimiento, tipo: tipo ? TIPO_LLANO[tipo] : null };
}

// ---------- Lo que falta de los seis ----------
// ejercicios: [{ nombre, grupos_musculares, tipo }] → las claves que no tiene ninguno, en su orden
export function faltanMovimientos(ejercicios = []) {
  const hay = new Set((ejercicios || []).map(movimientoDe).filter(Boolean));
  return CLAVES_MOVIMIENTO.filter((k) => !hay.has(k));
}
const lista = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
// Plantillas: «Le falta: tirón horizontal y empuje vertical.» (null si no le falta nada)
export function textoLeFalta(faltan = []) {
  const xs = (faltan || []).map((k) => (k === 'sentadilla' ? 'sentadilla' : nombreMovimiento(k))).filter(Boolean);
  return xs.length ? `Le falta: ${lista(xs)}.` : null;
}
// Editor: «Te falta un tirón horizontal» / «Te falta una bisagra de cadera»
export const textoTeFalta = (k) => (nombreMovimiento(k) ? `Te falta ${articulo(k)} ${nombreMovimiento(k)}` : null);

// ---------- Avisos al coach antes de publicar (FBE Equipo; no cambian nada) ----------
const FLEXION_RODILLA = /\b(curl femoral|curl de (isquios|femoral)|leg curl|nordicos?|nordic|glute ?ham|ghr|isquios en maquina|curl deslizante|curl de isquios deslizante)\b/;
const esCurlFemoral = (e) => FLEXION_RODILLA.test(plano(nombreDe(e))) && !/\bnordico inverso\b/.test(plano(nombreDe(e)));
const TRAS_NUCA = /\b(tras (la )?nuca|detras de la nuca|behind (the )?neck)\b/;
const esCore = (e) => grupos(e)[0] === 'abdominales' || patronEjercicio(nombreDe(e), grupos(e), tipos(e)) === 'core';
const BAJA_TRONCO = /\b(crunch(es)?|encogimientos? abdominal(es)?|abdominal(es)? en maquina|sit ?ups?|v ?ups?)\b/;
const SUBE_PIERNAS = /\b(elevaci(on|ones) de (piernas|rodillas)|leg raises?|knee raises?|crunch(es)? inversos?|toes? to bar|captain|silla romana|dragon flag|v ?ups?)\b/;
const bajaTronco = (e) => { const n = plano(nombreDe(e)); return BAJA_TRONCO.test(n.replace(/\bcrunch(es)? inversos?\b/g, '')); };
const subePiernas = (e) => SUBE_PIERNAS.test(plano(nombreDe(e)));
const ningun = (k) => (articulo(k) === 'una' ? 'ninguna' : 'ningún');

// sesiones: las de la semana (en su orden); pautas: { sesionId: [pauta] }; ejercicios: { id: { nombre, grupos_musculares,
// tipo } }; foco: el de la semana → [{ sesion, texto, pautaId }] (los mismos campos que revisarSemana)
export function avisosSeleccion({ sesiones = [], pautas = {}, ejercicios = {}, foco = null } = {}) {
  const out = [];
  const ej = (p) => ejercicios[p?.ejercicio_id] || null;
  const todas = (sesiones || []).flatMap((s) => (pautas[s.id] || []).filter((p) => p?.ejercicio_id && ej(p) && Number(p.series) > 0).map((p) => ({ p, s, e: ej(p) })));
  const conMovimiento = todas.filter((x) => movimientoDe(x.e));
  // 1. Falta uno de los seis (solo en semanas de fuerza: con algún ejercicio de los grandes)
  if (conMovimiento.length) {
    for (const [k, nombre, ejemplos] of MOVIMIENTOS) {
      if (!conMovimiento.some((x) => movimientoDe(x.e) === k)) out.push({ sesion: '', texto: `Esta semana no hay ${ningun(k)} ${nombre} (${ejemplos}).`, pautaId: null });
    }
  }
  // 2. Bisagra sin ningún ejercicio de doblar la rodilla
  if (conMovimiento.some((x) => movimientoDe(x.e) === 'bisagra') && !todas.some((x) => esCurlFemoral(x.e))) {
    out.push({ sesion: '', texto: 'Hay bisagra de cadera pero ningún ejercicio de doblar la rodilla (curl femoral o nórdico): a los isquios les falta una parte.', pautaId: null });
  }
  // 3. Un aislamiento antes que un básico del mismo músculo (en la misma sesión; menos el curl femoral antes de la sentadilla)
  for (const s of sesiones || []) {
    const ps = (pautas[s.id] || []).filter((p) => ej(p)).slice().sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    const dichos = new Set();
    ps.forEach((p, i) => {
      const e = ej(p);
      if (tipoDe(e) !== 'aislamiento' || dichos.has(p.id)) return;
      const g = grupos(e)[0];
      if (!g) return;
      const despues = ps.slice(i + 1).find((q) => {
        const b = ej(q);
        if (tipoDe(b) !== 'basico' || !grupos(b).includes(g)) return false;
        if (p.superserie && q.superserie && p.superserie === q.superserie) return false;
        return !(esCurlFemoral(e) && movimientoDe(b) === 'sentadilla');
      });
      if (despues) { dichos.add(p.id); out.push({ sesion: s.nombre || '', texto: `${e.nombre} va antes que ${ej(despues).nombre}: los grandes rinden más al principio.`, pautaId: p.id }); }
    });
  }
  // 4. Tras nuca
  for (const x of todas) if (TRAS_NUCA.test(plano(x.e.nombre))) out.push({ sesion: x.s.nombre || '', texto: `${x.e.nombre}: la versión por delante trabaja lo mismo y a algunos les molesta menos el hombro.`, pautaId: x.p.id });
  // 5. Con foco de volumen, el abdominal completo: uno que baje el tronco y otro que suba las piernas (si hay abdominal)
  if (foco === 'volumen') {
    const core = todas.filter((x) => esCore(x.e) && (bajaTronco(x.e) || subePiernas(x.e) || /\bplancha|plank\b/.test(plano(x.e.nombre)) || grupos(x.e)[0] === 'abdominales'));
    if (core.length) {
      const tronco = core.some((x) => bajaTronco(x.e)), piernas = core.some((x) => subePiernas(x.e));
      const falta = [!tronco && 'un ejercicio que baje el tronco (crunch)', !piernas && `${tronco ? 'un ejercicio' : 'otro'} que suba las piernas (elevación de piernas o crunch inverso)`].filter(Boolean);
      if (falta.length) out.push({ sesion: '', texto: `Foco de volumen: al abdominal le falta ${falta.join(' y ')}.`, pautaId: null });
    }
  }
  return out;
}

// ---------- Alternativas: primero las del mismo movimiento ----------
// Mismo movimiento: de los seis, el mismo; si no es de los seis, el mismo patrón y el mismo grupo principal
export function mismoMovimiento(a, b) {
  const ma = movimientoDe(a), mb = movimientoDe(b);
  if (ma || mb) return ma === mb;
  if (esHipThrust(a) || esHipThrust(b)) return esHipThrust(a) && esHipThrust(b);
  const pa = patronEjercicio(nombreDe(a), grupos(a), tipos(a)), pb = patronEjercicio(nombreDe(b), grupos(b), tipos(b));
  return pa === pb && (grupos(a)[0] || null) === (grupos(b)[0] || null);
}
// A igualdad, el que prefiere el capítulo: el curl femoral sentado antes que el tumbado
const preferido = (e) => (/\b(curl femoral|leg curl)\b.*\bsentad/.test(plano(nombreDe(e))) ? -1 : 0);
// La lista con las del mismo movimiento que base delante (sin perder su orden de siempre dentro de cada grupo)
export function porMovimiento(base, alternativas = []) {
  if (!base || !Array.isArray(alternativas)) return alternativas || [];
  return alternativas.map((a, i) => ({ a, i, m: mismoMovimiento(base, a) ? 0 : 1, f: preferido(a) }))
    .sort((x, y) => x.m - y.m || x.f - y.f || x.i - y.i).map((x) => x.a);
}

// ---------- En la sesión: un básico detrás de los pequeños ----------
export const LINEA_ORDEN = 'Los ejercicios grandes rinden más al principio: si puedes, haz este antes que los pequeños.';
// pendientes: lo que queda por hacer, en el orden en que va a ir ([{ ejercicio | nombre, tipo… }]) → el primer básico que
// tiene algún aislamiento delante, o null
export function basicoTrasPequenos(pendientes = []) {
  const ej = (x) => x?.ejercicio || x;
  let pequeno = false;
  for (const x of pendientes || []) {
    const t = tipoDe(ej(x));
    if (t === 'aislamiento') pequeno = true;
    else if (t === 'basico' && pequeno) return x;
  }
  return null;
}

// ---------- FBE Esencial: lo que prioriza en «Tus gustos», lo primero entre los grandes ----------
// pautas: las de una sesión en su orden ([{ id, superserie, ejercicio }]); prioridad: la de sus gustos ('gluteo', 'torso' o
// 'fuerza'; las demás no cambian nada) → los ids en el orden nuevo, o null si se queda igual (o lleva superseries)
const grande = (e) => { const t = tipoDe(e); return t === 'basico' || (t !== 'aislamiento' && (!!movimientoDe(e) || esHipThrust(e))); };
const encaja = {
  gluteo: (e) => esHipThrust(e) || ['sentadilla', 'bisagra'].includes(movimientoDe(e)),
  torso: (e) => ['empuje_h', 'empuje_v', 'tiron_h', 'tiron_v'].includes(movimientoDe(e)),
  fuerza: (e) => tipoDe(e) === 'basico',
};
export function ordenPorPrioridad(pautas = [], prioridad = null) {
  const f = encaja[prioridad];
  const ps = (pautas || []).filter(Boolean);
  if (!f || ps.length < 2 || ps.some((p) => p.superserie)) return null;
  const orden = ps.map((p, i) => {
    const e = p.ejercicio || {};
    return { id: p.id, i, k: grande(e) ? (f(e) ? 0 : 1) : 2 };
  }).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.id);
  return orden.every((id, i) => id === ps[i].id) ? null : orden;
}

// ---------- FBE Esencial: un ejercicio atascado tres semanas, cambiar ese y no la rutina ----------
// (punto B del documento: manda el libro, «cambiar algunos de los atascados, no todos») Con tres o más atascados a la vez, o
// si se vuelve a atascar uno que ya se cambió, lo que toca es cambiar de rutina (lo propone «Tu rutina»).
export const ATASCADOS_PARA_RUTINA = 3;
// filas: las de «Tu revisión de la semana» ([{ ejercicio_id, nombre, estancado }]); puestas: atleta.esencial_alternativas
// ({ el de su rutina: el que hace }); conPaso: los ids que ya tienen su «siguiente paso» (no se proponen dos cosas)
// → { cambiar: [{ ejercicio_id, nombre }], rutina: true | false }
// (123, el árbol) Con el árbol, el cambio es su último peldaño: de las filas que traen su paso solo cuentan las de «cambiar»
// (la bajada ya no lo propone); tambien: los ids en los que el atleta ha dicho «Prefiero cambiarlo».
export function atascosDeSemana(filas = [], puestas = {}, conPaso = [], tambien = []) {
  const atascados = new Map(), pedidos = new Map();
  for (const f of filas || []) {
    if (!f?.ejercicio_id) continue;
    if ((f.paso ? f.paso.nombre === 'cambiar' : !!f.estancado) && !atascados.has(f.ejercicio_id)) atascados.set(f.ejercicio_id, f.nombre || 'Ejercicio');
    else if ((tambien || []).includes(f.ejercicio_id) && !pedidos.has(f.ejercicio_id)) pedidos.set(f.ejercicio_id, f.nombre || 'Ejercicio');
  }
  const cambiados = new Set(Object.values(puestas || {}).filter(Boolean).map(String));
  const rutina = atascados.size >= ATASCADOS_PARA_RUTINA || [...atascados.keys()].some((id) => cambiados.has(String(id)));
  const lista = (m) => [...m].map(([ejercicio_id, nombre]) => ({ ejercicio_id, nombre }));
  // (lo que ha pedido él se le ofrece siempre; lo que propone la app, no si lo que toca es cambiar de rutina)
  return { cambiar: [...(rutina ? [] : lista(atascados).filter((x) => !(conPaso || []).includes(x.ejercicio_id))), ...lista(pedidos).filter((x) => !atascados.has(x.ejercicio_id))], rutina };
}
export const textoAtasco = (nombre) => `${nombre}: tres semanas igual. Cuando un ejercicio se atasca, a veces basta con cambiarlo por otro del mismo movimiento. El resto de tu rutina sigue igual.`;
// Por cuál: de sus alternativas que se midan igual y no evite, las del mismo movimiento (si hay); de ellas, la que menos
// carga sus zonas de lesión (carga(alternativa) → 0, 1 o 2, la más alta de sus zonas); a igualdad, su orden de siempre
export function alternativaAtasco(base, alternativas = [], { evitados = {}, carga = () => 0 } = {}) {
  if (!base) return null;
  const vale = (alternativas || []).filter((a) => a?.id && a.id !== base.id && a.activo !== false && !!a.por_tiempo === !!base.por_tiempo && !evitados[a.id]);
  const mismas = vale.filter((a) => mismoMovimiento(base, a));
  const lista = porMovimiento(base, mismas.length ? mismas : vale);
  return lista.map((a, i) => ({ a, i, c: Number(carga(a)) || 0 })).sort((x, y) => x.c - y.c || x.i - y.i)[0]?.a || null;
}
// «Ahora no»: no vuelve a proponerlo hasta pasadas cuatro semanas (como el siguiente paso)
export const claveAtascoNo = (atletaId, ejercicioId) => `fbe-atasco-no:${atletaId}:${ejercicioId}`;

// ---------- «No lo noto» (migración 121) ----------
export const LINEA_NO_NOTO_BASICO = 'En los ejercicios grandes es normal no notar tanto el músculo y siguen funcionando. Si aun así quieres cambiarlo, elige otro del mismo movimiento.';
export const PREGUNTA_QUE_TAL = '¿Qué tal este ejercicio?';
export const textoQueTal = (alternativa) => `Entre dos ejercicios parecidos, mejor el que notas y te gusta. ¿Lo cambiamos por ${alternativa}?`;
export const claveQueTal = (atletaId, ejercicioId) => `fbe-que-tal:${atletaId}:${ejercicioId}`;

// El editor: los movimientos que le faltan a una semana (solo si es de fuerza: con alguno de los grandes)
export function faltanEnSemana(ejercicios = []) {
  return (ejercicios || []).some((e) => movimientoDe(e)) ? faltanMovimientos(ejercicios) : [];
}
