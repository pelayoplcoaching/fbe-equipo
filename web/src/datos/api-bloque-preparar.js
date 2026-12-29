// (23/12/2026, encargo de Pelayo) Los bloques nuevos, en el lado del coach: leer lo que hace falta de todos sus atletas de una
// vez, guardar cada bloque como borrador, publicarlo y, cuando llega su lunes, dejarlo activo. Los cálculos, en
// logica/bloque-preparar.js. Fuera del arranque: lo carga la pantalla «Bloques nuevos».
import { BLOQUE, claveBloque, claveEjercicios, limpiar, leerMarcas } from '../logica/bloque-nuevo.js';
import { CLAVE_CROMO } from '../logica/cromo.js';
import { CLAVE_GIMNASIO, limpiarGimnasio, conLoDeOtros } from '../logica/gimnasios.js';
import { SEMANAS_ATRAS, diasPrevistos, serieASerie } from '../logica/bloque-preparar.js';
import { mapaEvitados } from '../logica/perfil-mas.js';
import { ZONAS_LESION } from '../logica/cuestionario.js';
import { esCarrera } from '../logica/semana-natural.js';
import { sumarDias, lunesDe } from '../logica/fechas.js';
import { NOMBRE_GUARDADAS } from './api.js';

const agrupar = (xs, k) => { const o = {}; for (const x of xs || []) (o[x[k]] ||= []).push(x); return o; };
const COLS_PAUTA = 'sesion_id,ejercicio_id,orden,series,reps_min,reps_max,prioridad,superserie,descanso_seg,tempo,variante,notas_coach';
export const NOTA_SEMANA_1 = 'Primera semana del bloque: los básicos, a RPE 6-7; los accesorios, a RPE 8. Elige tú los kilos y apunta lo que haces: con eso se programa la segunda.';
// (los que llevan seguimiento de entrenamiento: ni quien va por su cuenta, ni solo nutrición, ni la ficha del propio coach)
const llevaSeguimiento = (a, yo) => a.modalidad !== 'por_su_cuenta' && a.servicio !== 'nutricion' && (!a.perfil_id || a.perfil_id !== yo);
const vivo = (x) => x.estado !== 'cancelado';
const esDelBloque = (x, B = BLOQUE) => vivo(x) && !!x.fecha_inicio && lunesDe(x.fecha_inicio) === B.inicio;

// → { atletas: [{ id, nombre, nivel, experiencia, respuestas, marcas, semanas, lesiones, evitados, nuevo: { id, nombre, publicado } | null }],
//     ejercicios: { id: ej }, plantillas: [{ id, nombre, foco, sesiones: [{ nombre, dinamica, intencion, pautas }] }] }
export async function leerParaPreparar(api, b, hoy, { soloAtleta = null } = {}) {
  const yo = b.auth?.sesion?.()?.user?.id || null;
  const desde = sumarDias(lunesDe(hoy), -7 * SEMANAS_ATRAS);
  const [todos, biblioteca, plantillas, personal] = await Promise.all([
    b.select('atletas', { eq: { estado: 'activo', ...(soloAtleta ? { id: soloAtleta } : {}) }, order: [['nombre', 'asc']] }),
    api.biblioteca(), api.plantillas(), api.personalAtletas().catch(() => []),
  ]);
  const atletas = todos.filter((a) => llevaSeguimiento(a, yo));
  const ids = atletas.map((a) => a.id);
  const ejercicios = Object.fromEntries(biblioteca.map((e) => [e.id, e]));
  if (!ids.length) return { atletas: [], ejercicios, usados: {}, plantillas: [] };
  const suyas = plantillas.filter((p) => p.nombre !== NOMBRE_GUARDADAS);
  const [arbol, bloques, cuest, semPl] = await Promise.all([
    b.select('esencial_arbol', { in: { atleta_id: ids }, cols: 'atleta_id,clave,valor' }).catch(() => []),
    b.select('bloques', { in: { atleta_id: ids }, eq: { es_plantilla: false }, cols: 'id,atleta_id,estado,fecha_inicio,numero,nombre' }),
    b.select('cuestionarios', { in: { atleta_id: ids } }).catch(() => []),
    suyas.length ? b.select('semanas', { in: { bloque_id: suyas.map((p) => p.id) }, cols: 'id,bloque_id,numero,foco' }) : [],
  ]);
  const vivos = bloques.filter(vivo);
  const semanas = vivos.length ? await b.select('semanas', { in: { bloque_id: vivos.map((x) => x.id) }, gte: { fecha_inicio: desde }, cols: 'id,bloque_id,numero,fecha_inicio,foco,programacion' }) : [];
  // De cada plantilla, su primera semana
  const primera = {};
  for (const w of semPl) if (!primera[w.bloque_id] || w.numero < primera[w.bloque_id].numero) primera[w.bloque_id] = w;
  // De cada atleta, una semana por lunes (si dos bloques tienen la misma, la del más nuevo), ya empezada y publicada
  const B = Object.fromEntries(vivos.map((x) => [x.id, x])), elegida = new Map();
  for (const w of semanas) {
    const x = B[w.bloque_id];
    if (!x || w.programacion !== 'programada' || !w.fecha_inicio || w.fecha_inicio > hoy || esDelBloque(x)) continue;
    const k = `${x.atleta_id}|${lunesDe(w.fecha_inicio)}`, otra = elegida.get(k);
    if (!otra || (B[otra.bloque_id].fecha_inicio || '') < (x.fecha_inicio || '')) elegida.set(k, w);
  }
  const cuentan = [...elegida.values()], wsPl = Object.values(primera);
  const idsSemanas = [...cuentan, ...wsPl].map((w) => w.id);
  const sesiones = idsSemanas.length ? await b.select('sesiones', { in: { semana_id: idsSemanas }, order: [['orden', 'asc']], cols: 'id,semana_id,nombre,orden,tipo,intencion,dinamica,completada,cardio' }) : [];
  const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) }, order: [['orden', 'asc']], cols: COLS_PAUTA }) : [];
  const P = agrupar(pautas, 'sesion_id');
  const S = agrupar(sesiones.map((s) => ({ ...s, pautas: P[s.id] || [] })), 'semana_id');
  const A = agrupar(arbol, 'atleta_id'), W = {};
  for (const w of cuentan) (W[B[w.bloque_id].atleta_id] ||= []).push({ lunes: lunesDe(w.fecha_inicio), foco: w.foco, sesiones: S[w.id] || [] });
  const Q = Object.fromEntries(cuest.map((q) => [q.atleta_id, q])), Pe = Object.fromEntries((personal || []).map((x) => [x.atleta_id, x]));
  // Cuántos atletas hacen cada ejercicio: entre dos que valen, antes el que ya usa el equipo
  const usados = {};
  for (const ws of Object.values(W)) for (const id of new Set(ws.slice(0, 6).flatMap((w) => w.sesiones.flatMap((s) => s.pautas.map((p) => p.ejercicio_id))))) usados[id] = (usados[id] || 0) + 1;
  const clave = claveBloque(), pre = claveEjercicios('');
  const G = Object.fromEntries(arbol.filter((x) => x.clave === CLAVE_GIMNASIO).map((x) => [x.atleta_id, limpiarGimnasio(x.valor)]));
  return {
    ejercicios, usados,
    plantillas: suyas.map((p) => ({ id: p.id, nombre: p.nombre, foco: p.foco, sesiones: (S[primera[p.id]?.id] || []).filter((s) => s.pautas.length) })).filter((p) => p.sesiones.length),
    atletas: atletas.map((a) => {
      const estados = Object.fromEntries((A[a.id] || []).filter((x) => x.clave === clave || x.clave.startsWith(pre)).map((x) => [x.clave, x.valor]));
      const nuevo = vivos.filter((x) => x.atleta_id === a.id && esDelBloque(x)).sort((x, y) => (y.numero || 0) - (x.numero || 0))[0] || null;
      const q = Q[a.id] || null;
      return {
        id: a.id, nombre: a.nombre, nivel: a.nivel || null, experiencia: q?.experiencia || null, respuestas: estados[clave] ? limpiar(estados[clave]) : null, gimnasio: conLoDeOtros(G[a.id], Object.values(G).filter((x) => x !== G[a.id])), marcas: leerMarcas(estados),
        semanas: (W[a.id] || []).sort((x, y) => y.lunes.localeCompare(x.lunes)), evitados: mapaEvitados(Pe[a.id]),
        lesiones: (Array.isArray(q?.lesiones) ? q.lesiones : []).map((l) => ({ zona: l.zona, limita: l.limita, detalle: l.detalle || '', nombre: (ZONAS_LESION.find(([k]) => k === l.zona) || [])[1] || l.zona })),
        nuevo: nuevo ? { id: nuevo.id, nombre: nuevo.nombre, publicado: semanas.some((w) => w.bloque_id === nuevo.id && w.numero === 1 && w.programacion === 'programada') } : null,
      };
    }),
  };
}

// Para la tarjeta de Atletas: cuántos han contestado y cuántos bloques hay en borrador y publicados
export async function cuentaBloques(b) {
  const yo = b.auth?.sesion?.()?.user?.id || null;
  const ids = new Set((await b.select('atletas', { eq: { estado: 'activo' } })).filter((a) => llevaSeguimiento(a, yo)).map((a) => a.id));
  const [resp, bloques] = await Promise.all([
    b.select('esencial_arbol', { in: { clave: [claveBloque(), CLAVE_CROMO] }, cols: 'atleta_id,clave,valor' }).catch(() => []),
    b.select('bloques', { eq: { es_plantilla: false, fecha_inicio: BLOQUE.inicio }, cols: 'id,atleta_id,estado' }),
  ]);
  const nuevos = bloques.filter((x) => vivo(x) && ids.has(x.atleta_id));
  const listas = nuevos.length ? await b.select('semanas', { in: { bloque_id: nuevos.map((x) => x.id) }, eq: { numero: 1, programacion: 'programada' }, cols: 'bloque_id' }) : [];
  return { total: ids.size, contestan: resp.filter((x) => ids.has(x.atleta_id) && x.clave === claveBloque() && x.valor?.enviado).length, cromos: resp.filter((x) => x.clave === CLAVE_CROMO).length, borradores: nuevos.length - listas.length, publicados: listas.length };
}

// Guarda el bloque preparado como borrador: sus semanas (la primera, con sus sesiones; las demás, vacías). Si algo falla a medias,
// no deja nada. rehacer: si ya había un borrador para ese lunes, lo cambia por este (uno publicado no se toca)
export async function guardarBorrador(api, b, atleta, r, { rehacer = false } = {}) {
  const previos = await api.bloquesDe(atleta.id);
  const ya = previos.filter((x) => esDelBloque(x));
  if (ya.length) {
    const publicadas = await b.select('semanas', { in: { bloque_id: ya.map((x) => x.id) }, eq: { programacion: 'programada' }, cols: 'id' });
    if (publicadas.length) throw new Error('Ese bloque ya está publicado: cámbialo en el editor.');
    if (!rehacer) throw new Error('Ya tiene un borrador para ese lunes.');
  }
  const [bloque] = await b.insert('bloques', [{
    atleta_id: atleta.id, numero: Math.max(0, ...previos.filter((x) => !ya.includes(x)).map((x) => x.numero || 0)) + 1, nombre: nombreBloque(r), foco: r.plantilla.foco || null,
    objetivo: null, fecha_inicio: BLOQUE.inicio, estado: 'planificado',
  }]);
  try {
    const semanas = await b.insert('semanas', Array.from({ length: BLOQUE.semanas }, (_, i) => ({ bloque_id: bloque.id, numero: i + 1, foco: null, fecha_inicio: sumarDias(BLOQUE.inicio, i * 7),
      programacion: 'en_programacion', nota_coach: i === 0 ? NOTA_SEMANA_1 : null })));
    const una = semanas.find((w) => w.numero === 1);
    const dias = diasPrevistos(atleta.respuestas?.cuales, r.sesiones.length, BLOQUE.inicio);
    // (a quien le va la carrera por calendario, sus carreras le llegan de su plan)
    let sueltas = r.sueltas || [];
    if (sueltas.some(esCarrera) && (await api.programa(atleta.id, { soloProgramadas: false }).catch(() => null))?.carril) sueltas = sueltas.filter((s) => !esCarrera(s));
    const filas = [
      ...r.sesiones.map((s, i) => ({ nombre: s.nombre, tipo: 'fuerza', intencion: s.intencion ?? null, dinamica: s.dinamica ?? null, cardio: null, dia_previsto: dias?.[i] ?? null })),
      ...sueltas.map((s) => ({ nombre: s.nombre, tipo: s.tipo, intencion: s.intencion ?? null, dinamica: s.dinamica ?? null, cardio: s.cardio ?? null, dia_previsto: null })),
    ].map((s, i) => ({ semana_id: una.id, orden: i + 1, ...s }));
    const sesiones = await b.insert('sesiones', filas);
    const de = Object.fromEntries(sesiones.map((s) => [s.orden, s.id]));
    // (todo, serie a serie: el atleta cambia la carga de una serie a otra)
    const porTiempo = new Set((await api.biblioteca()).filter((e) => e.por_tiempo).map((e) => e.id));
    await b.insert('sesion_ejercicios', r.sesiones.flatMap((s, i) => s.pautas.map((p) => ({ ...serieASerie(p, porTiempo.has(p.ejercicio_id)), sesion_id: de[i + 1] }))));
  } catch (e) {
    await b.delete('bloques', { eq: { id: bloque.id } }).catch(() => {});
    throw e;
  }
  for (const x of ya) await b.delete('bloques', { eq: { id: x.id } });
  return bloque;
}
// «4 días · Torso-pierna · A · Barra y básicos» → «Torso-pierna, 4 días»; lo suyo de ahora, «Bloque de enero»
export function nombreBloque(r) {
  const n = r.plantilla.nombre || '';
  const m = n.match(/^\d+ d\u00edas? \u00b7 ([^\u00b7]+)/);
  return r.plantilla.id === 'suya' ? 'Bloque de enero' : m ? `${m[1].replace(/\(.*?\)/g, '').trim()}, ${r.dias} d\u00edas` : n;
}

// Publicar: su primera semana. El bloque sigue «planificado» hasta su lunes, para que hasta entonces vea el que está acabando
export async function publicarBloque(api, b, bloqueId) {
  const [w] = await b.select('semanas', { eq: { bloque_id: bloqueId, numero: 1 } });
  if (!w) throw new Error('Ese bloque no tiene semanas.');
  return api.publicarSemana(w.id, true);
}
export async function despublicarBloque(api, b, bloqueId) {
  const [w] = await b.select('semanas', { eq: { bloque_id: bloqueId, numero: 1 } });
  return w ? api.publicarSemana(w.id, false) : null;
}
export async function borrarBorrador(b, bloqueId) {
  const ws = await b.select('semanas', { eq: { bloque_id: bloqueId, programacion: 'programada' }, cols: 'id' });
  if (ws.length) throw new Error('Está publicado: quítale antes la publicación.');
  await b.delete('bloques', { eq: { id: bloqueId } });
}
// Llegado su lunes, los publicados pasan a ser el bloque activo (y el de antes, a finalizado) → cuántos. Para cualquier bloque que
// empiece desde el 4/1/2027 (como api.programa, que ya se lo enseña al atleta ese día)
export const DESDE_ENTRA_SOLO = '2027-01-04';
export async function activarLosQueEmpiezan(api, b, hoy, desde = DESDE_ENTRA_SOLO) {
  if (hoy < desde) return 0;
  const xs = (await b.select('bloques', { eq: { es_plantilla: false, estado: 'planificado' }, gte: { fecha_inicio: desde }, cols: 'id,atleta_id,fecha_inicio' })).filter((x) => x.fecha_inicio <= hoy);
  if (!xs.length) return 0;
  const [ws, activos] = await Promise.all([
    b.select('semanas', { in: { bloque_id: xs.map((x) => x.id) }, eq: { programacion: 'programada' }, cols: 'bloque_id' }),
    b.select('bloques', { in: { atleta_id: xs.map((x) => x.atleta_id), estado: ['activo', 'ajustado'] }, eq: { es_plantilla: false }, cols: 'atleta_id,fecha_inicio' }),
  ]);
  const listas = new Set(ws.map((w) => w.bloque_id));
  let n = 0;
  for (const x of xs) if (listas.has(x.id) && !activos.some((y) => y.atleta_id === x.atleta_id && (y.fecha_inicio || '') >= x.fecha_inicio)) { await api.activarBloque(x.id, x.atleta_id); n += 1; }
  return n;
}
