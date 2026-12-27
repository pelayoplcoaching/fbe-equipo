// (27/12/2026, encargo de Pelayo: «Revisión por excepción. Tú defines qué es "sin novedad", la app agrupa a esos atletas y los
// apruebas de una vez. Los demás, uno a uno, como hoy».) Lógica pura: las condiciones, por qué alguien no entra en el grupo y lo
// que se ve de quien sí. Nunca cambia la programación de nadie. Va en el trozo de la revisión, no en el arranque.
import { avisosPanel } from './revision.js';

const DIA = 86400000;
const masDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);

// ---------------------------------------------------------------- la norma: qué es «sin novedad»
// sesiones: 'todas' | 'una' (le puede faltar una) | 'da_igual'; progreso: 'rojo' (nada en rojo) | 'ambar' (ni rojo ni amarillo) |
// 'da_igual'; seguidas: cuántas semanas seguidas puede ir en el grupo (0: las que sean); siempre: los que van siempre uno a uno
export const NORMAS = {
  normal: { sesiones: 'todas', checkin: true, bajo: true, molestia: true, pendiente: true, avisos: true, nota: true, escrito: false, progreso: 'rojo', fecha: true, seguidas: 2 },
  estricta: { sesiones: 'todas', checkin: true, bajo: true, molestia: true, pendiente: true, avisos: true, nota: true, escrito: true, progreso: 'ambar', fecha: true, seguidas: 2 },
  amplia: { sesiones: 'una', checkin: false, bajo: true, molestia: true, pendiente: true, avisos: true, nota: true, escrito: false, progreso: 'rojo', fecha: true, seguidas: 2 },
};
export const NOMBRE_NORMA = { normal: 'Normal', estricta: 'Estricta', amplia: 'Amplia' };
export const CONDICIONES = [
  ['checkin', 'Ha mandado el check-in'],
  ['bajo', 'Nada bajo en el check-in (energía, recuperación o motivación, 2 de 5 o menos)'],
  ['molestia', 'Sin molestias de 2 de 5 o más'],
  ['pendiente', 'Sin mensajes por leer ni vídeos por revisar'],
  ['avisos', 'Sin avisos en tu panel'],
  ['nota', 'Sin una nota tuya de la semana pasada'],
  ['escrito', 'No ha escrito nada en el check-in ni en sus sesiones'],
  ['fecha', 'No está a tres semanas o menos de su fecha clave'],
];
export const SESIONES_NORMA = [['todas', 'Todas'], ['una', 'Le puede faltar una'], ['da_igual', 'Da igual']];
export const PROGRESO_NORMA = [['rojo', 'Nada en rojo'], ['ambar', 'Ni rojo ni amarillo'], ['da_igual', 'Da igual']];
export const SEGUIDAS_NORMA = [[1, 'Una'], [2, 'Dos'], [3, 'Tres'], [0, 'Las que sean']];
export const SEMANAS_FECHA = 3;

// Lo guardado (o nada) → una norma completa y válida; lo que no valga, como en la normal
export function normaLimpia(x) {
  const n = { ...NORMAS.normal };
  const y = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  for (const [k] of CONDICIONES) if (typeof y[k] === 'boolean') n[k] = y[k];
  if (SESIONES_NORMA.some(([k]) => k === y.sesiones)) n.sesiones = y.sesiones;
  if (PROGRESO_NORMA.some(([k]) => k === y.progreso)) n.progreso = y.progreso;
  if (SEGUIDAS_NORMA.some(([k]) => k === y.seguidas)) n.seguidas = y.seguidas;
  n.siempre = [...new Set((Array.isArray(y.siempre) ? y.siempre : []).filter((id) => /^[0-9a-zA-Z-]{1,40}$/.test(String(id))))].slice(0, 200);
  return n;
}
// ¿Cuál de las tres es? (null: a su medida)
export function cualNorma(n) {
  const x = normaLimpia(n);
  return Object.keys(NORMAS).find((k) => Object.keys(NORMAS[k]).every((c) => NORMAS[k][c] === x[c])) || null;
}

// ---------------------------------------------------------------- por qué alguien va uno a uno
// Cuántas semanas seguidas, justo antes de esta, se le dio por revisado con el grupo. historial: [{ lunes, hecha, enGrupo }]
export function semanasEnGrupo(historial, lunes) {
  const H = new Map((historial || []).map((h) => [h.lunes, h]));
  let n = 0;
  for (let l = masDias(lunes, -7); H.get(l)?.hecha && H.get(l).enGrupo; l = masDias(l, -7)) n += 1;
  return n;
}
const NOMBRE_PROGRESO = { peso: 'el peso', medidas: 'las medidas', comida: 'la comida', descanso: 'el descanso' };
const enumerar = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const deColor = (p, color) => enumerar(Object.keys(NOMBRE_PROGRESO).filter((k) => p?.semaforo?.[k] === color).map((k) => NOMBRE_PROGRESO[k]));
// (la semana que viene por programar o por publicar es trabajo del coach, no una novedad del atleta: se ve en su línea, pero no lo saca del grupo)
const TAREAS_TUYAS = new Set(['programar', 'publicar']);
const CUENTAN = new Set(['cuestionario']);   // aunque en el panel sea un aviso menor: tiene algo de salud por mirar
const ESCALAS = [['energia', 'Energía'], ['recuperacion', 'Recuperación'], ['motivacion', 'Motivación']];

// f: la fila de la revisión (con su progreso); extra: { checkin, escrito: [{ donde, texto }], semanasFecha, que } de api-revision-grupo.js
// → [{ clave, texto }]; vacío: sin novedad
export function motivos(f, norma, { lunes, extra = null } = {}) {
  const n = norma || NORMAS.normal, x = extra || {}, out = [];
  const m = (clave, texto) => out.push({ clave, texto });
  if ((n.siempre || []).includes(f.atleta_id)) m('siempre', 'Lo quieres siempre uno a uno');
  if (f.estadoRevision) m('a_medias', f.estadoRevision === 'esperando' ? 'Esperas su respuesta' : 'Te falta programarle');
  if (f.servicio !== 'nutricion' && n.sesiones !== 'da_igual') {
    const { completadas = 0, total = 0 } = f.sesiones || {};
    const faltan = Math.max(0, total - completadas);
    if (!total && !completadas) m('sesiones', 'Sin sesiones esta semana');
    else if (faltan > (n.sesiones === 'una' ? 1 : 0)) m('sesiones', faltan === 1 ? `Le falta 1 de ${total} sesiones` : `Le faltan ${faltan} de ${total} sesiones`);
  }
  if (n.checkin && !f.checkin && f.servicio !== 'nutricion') m('checkin', 'Sin check-in');
  if (n.bajo && x.checkin) {
    const bajas = ESCALAS.filter(([k]) => Number(x.checkin[k]) > 0 && Number(x.checkin[k]) <= 2).map(([k, t]) => `${t.toLowerCase()} ${x.checkin[k]} de 5`);
    if (bajas.length) m('bajo', `En el check-in, ${enumerar(bajas)}`);
  }
  if (n.molestia && f.molestia >= 2) m('molestia', `Molestia ${f.molestia} de 5`);
  if (n.pendiente && f.mensajes > 0) m('pendiente', f.mensajes === 1 ? '1 mensaje sin leer' : `${f.mensajes} mensajes sin leer`);
  if (n.pendiente && f.videos > 0) m('pendiente', f.videos === 1 ? '1 vídeo sin revisar' : `${f.videos} vídeos sin revisar`);
  if (n.avisos) for (const a of (f.alertas || []).filter((y) => y?.tipo === 'invitado')) m('avisos', a.texto);
  if (n.avisos) for (const a of avisosPanel(f)) if (!TAREAS_TUYAS.has(a.tipo) && (CUENTAN.has(a.tipo) || (a.nivel !== 'info' && a.nivel !== 'ok'))) m('avisos', a.texto);
  if (n.nota && String(f.notaAnterior || '').trim()) m('nota', 'Le dejaste una nota la semana pasada');
  if (n.escrito && (x.escrito || []).length) m('escrito', 'Te ha escrito algo');
  if (n.progreso !== 'da_igual' && f.progreso) {
    if (f.progreso.rojos > 0) m('progreso', `En rojo: ${deColor(f.progreso, 'rojo') || 'su progreso'}`);
    else if (n.progreso === 'ambar' && f.progreso.ambar > 0) m('progreso', `En amarillo: ${deColor(f.progreso, 'ambar') || 'su progreso'}`);
  }
  if (n.fecha && x.semanasFecha != null && x.semanasFecha >= 0 && x.semanasFecha <= SEMANAS_FECHA) m('fecha', `${x.semanasFecha === 0 ? 'Esta semana' : x.semanasFecha === 1 ? 'Falta 1 semana' : `Faltan ${x.semanasFecha} semanas`}${x.semanasFecha === 0 ? ':' : ' para'} ${x.que || 'su fecha clave'}`);
  if (n.seguidas > 0) {
    const k = semanasEnGrupo(f.historial, lunes);
    if (k >= n.seguidas) m('seguidas', k === 1 ? 'La semana pasada ya fue en el grupo' : `Lleva ${k} semanas seguidas en el grupo`);
  }
  return out;
}

// filas: las que cuentan (sin pausados); extras: { atleta_id: extra } → { grupo: [f], resto: [{ f, motivos }] } (los ya revisados, fuera)
export function repartirGrupo(filas, norma, { lunes, extras = {} } = {}) {
  const grupo = [], resto = [];
  for (const f of filas || []) {
    if (f.hecha) continue;
    const ms = motivos(f, norma, { lunes, extra: extras[f.atleta_id] || null });
    if (ms.length) resto.push({ f, motivos: ms }); else grupo.push(f);
  }
  const porNombre = (a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es');
  return { grupo: grupo.sort(porNombre), resto: resto.sort((a, b) => a.motivos.length - b.motivos.length || porNombre(a.f, b.f)) };
}

// Una línea de quien va en el grupo: «4 de 4 sesiones, check-in enviado»
export function lineaGrupo(f) {
  const { completadas = 0, total = 0 } = f.sesiones || {};
  const xs = [f.servicio === 'nutricion' ? 'Solo nutrición' : total ? `${completadas} de ${total} sesiones` : completadas ? `${completadas} sesiones` : 'Sin sesiones'];
  if (f.servicio !== 'nutricion' || f.checkin) xs.push(f.checkin ? 'check-in enviado' : 'sin check-in');
  return xs.join(', ');
}

// ---------------------------------------------------------------- la semana que viene, preparada en borrador
// Dos semanas iguales: los mismos ejercicios con las mismas series, repeticiones, kilos y esfuerzo. Un borrador que es una copia sin
// tocar no se publica en grupo: casi siempre es una semana que aún no se ha programado
const CAMPOS = ['ejercicio_id', 'series', 'reps_min', 'reps_max', 'carga_sugerida_kg', 'rpe_objetivo', 'rir_objetivo'];
const huella = (pautas) => (pautas || []).map((p) => CAMPOS.map((k) => (p[k] == null ? '' : String(p[k]))).join('|') + (p.series_detalle ? JSON.stringify(p.series_detalle) : '')).sort().join('\n');
// ahora y proxima: [{ sesiones: n, pautas: [] }] → 'lista' | 'vacia' | 'copia'
export function estadoBorrador(ahora, proxima) {
  if (!(proxima?.pautas || []).length) return 'vacia';
  return (ahora?.pautas || []).length && huella(ahora.pautas) === huella(proxima.pautas) ? 'copia' : 'lista';
}

// ---------------------------------------------------------------- el mensaje (lo cambia y lo manda el coach)
export const MENSAJE_GRUPO = (n) => `Hola, ${n}. He mirado tu semana y va todo en orden. Seguimos igual. Si algo te chirría, dímelo.`;
export function destinatariosGrupo(filas) {
  return (filas || []).map((f) => ({ atleta_id: f.atleta_id, nombre: f.nombre, texto: MENSAJE_GRUPO(String(f.nombre || '').split(' ')[0] || 'qué tal') }));
}
