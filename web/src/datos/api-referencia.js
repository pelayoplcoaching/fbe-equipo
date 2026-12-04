// (3/12/2026, capítulo de esfuerzo, migración 122) La serie de referencia y la calibración, contra la base. Fuera del
// arranque: lo carga quien lo usa (la sesión, la revisión de la semana, la ficha del atleta), con { api, backend }.
// Sin la 122, todo contesta vacío (lo nuevo no sale).
import { fechaMadrid, sumarDias, lunesDe } from '../logica/fechas.js';
import { CADUCA_SEMANAS, calibracionDe, sobrabanDeVerdad, sobrabanDicho, lecturaReferencia, puedeReferencia, tocaReferencia, eligeReferencia, senalesCorto, valeParaReferencia } from '../logica/calibracion.js';
import { zonasDe } from '../logica/zonas-ejercicio.js';

const falta122 = (e) => /series_referencia|referencia_permisos|PGRST202|PGRST204|PGRST205|42P01|42703/.test(`${e?.message || ''} ${e?.code || ''}`);
const NOMBRE_PRIMERAS_4 = 'Primeras 4 semanas';

// ¿Está la 122? (se mira una vez por sesión, para cada base; es una lectura: no vacía lo recordado)
const hay = new WeakMap();
export async function hay122(b) {
  if (hay.has(b)) return hay.get(b);
  let si;
  try { await b.select('series_referencia', { cols: 'id', limit: 1 }); si = true; } catch (e) { si = !falta122(e); }
  hay.set(b, si);
  return si;
}

// Sus series de referencia (y lo que vio su coach), de la más reciente a la más antigua; por defecto, las que aún valen
export async function referencias(b, atletaId, desde = sumarDias(fechaMadrid(), -CADUCA_SEMANAS * 7)) {
  if (!(await hay122(b))) return [];
  try {
    const xs = await b.select('series_referencia', { eq: { atleta_id: atletaId }, ...(desde ? { gte: { fecha: desde } } : {}) });
    return (xs || []).map((x) => ({ ...x, fecha: String(x.fecha).slice(0, 10), dicho: Number(x.dicho), real: Number(x.real), ojo: x.origen === 'coach' }))
      .sort((x, y) => y.fecha.localeCompare(x.fecha) || String(y.creado_en || '').localeCompare(String(x.creado_en || '')));
  } catch (e) { if (falta122(e)) return []; throw e; }
}
// Su calibración de hoy (null sin referencias que valgan)
export async function calibracion({ backend }, atletaId, hoy = fechaMadrid()) {
  return calibracionDe(await referencias(backend, atletaId), { hoy });
}
// El permiso puesto a mano por su coach: true | false | null (sin poner: lo decide su cuestionario)
export async function permisoDe(b, atletaId) {
  if (!(await hay122(b))) return null;
  try { const x = (await b.select('referencia_permisos', { eq: { atleta_id: atletaId } }))[0]; return x ? !!x.permitido : null; } catch (e) { if (falta122(e)) return null; throw e; }
}
export async function ponerPermiso({ backend }, atletaId, permitido) {
  if (permitido == null) return backend.delete('referencia_permisos', { eq: { atleta_id: atletaId } });
  return backend.upsert('referencia_permisos', [{ atleta_id: atletaId, permitido: !!permitido }], 'atleta_id');
}
// ¿Puede? Con su cuestionario (decisión E): nunca con la tensión alta, embarazo, posparto o visto bueno médico; sin
// cuestionario no se sabe, así que tampoco. Lo que ponga su coach a mano manda.
export function puedeCon(cuestionario, permiso = null) {
  if (permiso === true || permiso === false) return permiso;
  if (!cuestionario) return false;
  const otras = Array.isArray(cuestionario.otras) ? cuestionario.otras : [];
  return puedeReferencia({ tensionAlta: otras.includes('tension_alta'), embarazo: otras.includes('embarazo'), posparto: otras.includes('posparto'),
    vistoBuenoMedico: !!cuestionario.resultado && cuestionario.resultado !== 'sin_valoracion' });
}

// Apuntar una serie de referencia hecha. → { fila, lectura }
export async function apuntar({ backend }, { atletaId, ejercicioId, sesionEjercicioId = null, numero = null, usuales, hechas, dicho, nombre = '' }) {
  const real = sobrabanDeVerdad({ hechas, usuales });
  const fila = (await backend.insert('series_referencia', [{ atleta_id: atletaId, ejercicio_id: ejercicioId, sesion_ejercicio_id: sesionEjercicioId, numero, usuales, hechas, dicho, real }]))[0];
  return { fila, lectura: lecturaReferencia({ real, dicho, ejercicio: nombre }) };
}
// ---------- (4/12/2026, capítulo de esfuerzo, punto 18) Lo que vio su coach al corregir el vídeo de una serie ----------
// La fila de su coach para esa serie (o null). Sin la 122, null.
export async function ojoDe(b, sesionEjercicioId, numero) {
  if (!sesionEjercicioId || !numero || !(await hay122(b))) return null;
  try {
    const xs = await b.select('series_referencia', { eq: { sesion_ejercicio_id: sesionEjercicioId, numero: Number(numero), origen: 'coach' } });
    return (xs || []).sort((x, y) => String(y.creado_en || '').localeCompare(String(x.creado_en || '')))[0] || null;
  } catch (e) { if (falta122(e)) return null; throw e; }
}
// Guardarlo (una por serie: la nueva sustituye a la anterior) o quitarlo (real = null). → la fila | null
export async function ponerOjo({ backend }, video, real) {
  if (!(await hay122(backend))) return null;
  const { filaOjo } = await import('../logica/ojo-coach.js');
  const fila = real == null ? null : filaOjo(video, real);
  if (!video?.sesion_ejercicio_id || !video?.serie?.numero || (real != null && !fila)) return null;
  await backend.delete('series_referencia', { eq: { sesion_ejercicio_id: video.sesion_ejercicio_id, numero: Number(video.serie.numero), origen: 'coach' } });
  return fila ? (await backend.insert('series_referencia', [fila]))[0] : null;
}
// «Subir» / «Ahora no» cuando se quedó algo corto
export const contestar = ({ backend }, id, subir) => backend.update('series_referencia', { subir: !!subir }, { eq: { id } });
// Si quita la serie, se va su referencia
export async function quitar({ backend }, sesionEjercicioId, numero) {
  if (!(await hay122(backend))) return null;
  return backend.delete('series_referencia', { eq: { sesion_ejercicio_id: sesionEjercicioId, numero } }).catch(() => null);
}

// Las semanas del bloque, de la más reciente a la más antigua, como las quiere senalesCorto (y cuántas lleva cada ejercicio)
function semanasDe(d, ejercicios, hastaSemanaId) {
  const semanas = [...(d.semanas || [])].sort((a, b) => (b.numero ?? 0) - (a.numero ?? 0));
  const desde = semanas.findIndex((w) => w.id === hastaSemanaId);
  const lista = (desde >= 0 ? semanas.slice(desde) : semanas).map((w) => {
    const ej = {};
    for (const s of d.sesiones?.[w.id] || []) {
      for (const p of d.pautas?.[s.id] || []) {
        const hechas = (d.series?.[p.id] || []).filter((x) => Number(x.reps) > 0 && !x.sustituto_id);
        if (!hechas.length) continue;
        const e = ejercicios[p.ejercicio_id] || {};
        (ej[p.ejercicio_id] ||= { nombre: e.nombre || '', por_tiempo: !!e.por_tiempo, series: [] }).series.push(...hechas.map((x) => ({ kg: x.kg, reps: x.reps, rpe: x.rpe })));
      }
    }
    return { id: w.id, ejercicios: ej };
  });
  return lista;
}

// (4/12/2026, capítulo de sobrecarga progresiva: «antes de llamarlo atasco, mirar el esfuerzo») Los ejercicios de la semana
// hecha en los que hay dudas sobre su esfuerzo: salta una señal de que se queda corto, o su calibración lo dice. Solo los
// que valen para una serie de referencia y aún no tienen una que valga: en esos, el árbol espera a la referencia.
// d: el bloque completo ({ semanas, sesiones, pautas, series }); base: la semana hecha → [ejercicio_id]
export async function dudasDeEsfuerzo(b, atletaId, d, base, hoy = fechaMadrid()) {
  if (!atletaId || !d || !(await hay122(b))) return [];
  const ejercicios = {};
  const faltan = new Set();
  for (const ps of Object.values(d.pautas || {})) for (const p of ps || []) { if (!p?.ejercicio_id || ejercicios[p.ejercicio_id]) continue; if (p.ejercicio) ejercicios[p.ejercicio_id] = p.ejercicio; else faltan.add(p.ejercicio_id); }
  // (el bloque del motor no trae la ficha de cada ejercicio: se piden su nombre y su tipo)
  if (faltan.size) for (const e of await b.select('ejercicios', { in: { id: [...faltan] }, cols: 'id,nombre,tipo,por_tiempo' }).catch(() => [])) ejercicios[e.id] = e;
  const semanas = semanasDe(d, ejercicios, base?.id);
  const senales = senalesCorto(semanas);
  const refs = (await referencias(b, atletaId)).filter((r) => !r.ojo);
  const cal = calibracionDe(refs, { hoy });
  const ids = new Set(senales.filter((s) => s.ejercicio_id).map((s) => String(s.ejercicio_id)));
  if (senales.some((s) => !s.ejercicio_id) || (cal && cal.clave !== 'bien')) for (const id of Object.keys(semanas[0]?.ejercicios || {})) ids.add(String(id));
  const conReferencia = new Set(refs.map((r) => String(r.ejercicio_id)));
  return [...ids].filter((id) => valeParaReferencia(ejercicios[id]) && !conReferencia.has(id));
}

// (4/12/2026, capítulo de esfuerzo, punto 20; FBE Equipo) La serie de referencia que le ha pedido su coach en esta sesión:
// el primer ejercicio con la marca en su nota (logica/referencia-coach.js) que valga para una (ni básico ni por tiempo).
// No sale si no debe hacerlas (decisión E; lo que ponga su coach en su ficha manda) ni si ya la hizo en esa pauta.
// → null | { pautaId, ejercicioId, nombre, usuales, dicho, por: 'coach', coach: true }
export async function pedidaPorCoach({ api, backend: b }, atleta, sesionId) {
  if (!atleta?.id || !sesionId || !(await hay122(b))) return null;
  const det = await api.sesion(sesionId, atleta.id);
  const { pideReferencia } = await import('../logica/referencia-coach.js');
  const p = (det?.ejercicios || []).find((x) => pideReferencia(x.notas_coach) && (x.series ?? 0) >= 1 && valeParaReferencia(x.ejercicio));
  if (!p) return null;
  const [refs, permiso, cuestionario, ultimas] = await Promise.all([referencias(b, atleta.id), permisoDe(b, atleta.id), api.cuestionario(atleta.id).catch(() => null),
    api.ultimasPorEjercicio(atleta.id, [p.ejercicio_id], sesionId).catch(() => ({}))]);
  if (!puedeCon(cuestionario, permiso) || refs.some((r) => !r.ojo && r.sesion_ejercicio_id === p.id)) return null;
  // lo que venía diciendo: el esfuerzo de la última serie de la última vez que lo hizo; si no, lo pautado
  const rpes = (ultimas?.[p.ejercicio_id]?.series || []).slice(-1).map((s) => s.rpe).filter((x) => x != null);
  return { pautaId: p.id, ejercicioId: p.ejercicio_id, nombre: p.ejercicio?.nombre || '', usuales: p.reps_max ?? p.reps_min ?? null, dicho: sobrabanDicho({ rpes, pauta: p }), por: 'coach', coach: true };
}
// ¿Puede hacerlas? (para avisar a su coach en el editor): true | false, o null sin la 122
export async function puedeHacerlas({ api, backend: b }, atletaId) {
  if (!atletaId || !(await hay122(b))) return null;
  const [permiso, cuestionario] = await Promise.all([permisoDe(b, atletaId), api.cuestionario(atletaId).catch(() => null)]);
  return puedeCon(cuestionario, permiso);
}

// (FBE Esencial) ¿Toca hoy una serie de referencia en esta sesión, y en qué ejercicio?
//   estado: lo de este móvil ({ noes, pausa }); lo demás (la última y cuándo toca la siguiente) sale de la base.
// → null | { pautaId, ejercicioId, nombre, usuales, dicho, por: 'primera' | 'turno' | 'senal' }
export async function paraSesion({ api, backend: b }, atleta, sesionId, { hoy = fechaMadrid(), estado = {} } = {}) {
  if (!atleta?.id || !(await hay122(b))) return null;
  const [refs, permiso, cuestionario, prog, det] = await Promise.all([referencias(b, atleta.id), permisoDe(b, atleta.id), api.cuestionario(atleta.id).catch(() => null), api.programa(atleta.id), api.sesion(sesionId, atleta.id)]);
  if (!prog?.bloque || !det?.sesion) return null;
  const semana = det.semana || prog.actual;
  const lunes = lunesDe(hoy);
  const propias = refs.filter((r) => !r.ojo);
  const ultima = propias[0] || null;
  const l = ultima ? lecturaReferencia({ real: ultima.real, dicho: ultima.dicho }) : null;
  const inicio = (prog.bloques || []).map((x) => x.fecha_inicio).filter(Boolean).sort()[0] || null;
  const semanaDelPlan = inicio && hoy >= inicio ? Math.floor((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / (7 * 864e5)) + 1 : null;
  const d = await api.bloqueCompleto(prog.bloque.id);
  const pautas = det.ejercicios || [];
  const ejercicios = { ...Object.fromEntries(pautas.map((p) => [p.ejercicio_id, p.ejercicio || {}])) };
  for (const ps of Object.values(d.pautas || {})) for (const p of ps) if (p.ejercicio && !ejercicios[p.ejercicio_id]) ejercicios[p.ejercicio_id] = p.ejercicio;
  const semanas = semanasDe(d, ejercicios, semana?.id);
  // la semana suave que pidió (094) y la vuelta de un parón: sin sesiones hechas en alguna de las dos semanas anteriores
  const notas = await b.select('esencial_notas', { eq: { atleta_id: atleta.id, tipo: 'suave' } }).catch(() => []);
  const suave = (notas || []).some((n) => String(n.desde || '').slice(0, 10) === String(semana?.fecha_inicio || lunes).slice(0, 10));
  const previas = [...(d.semanas || [])].filter((w) => (w.numero ?? 0) < (semana?.numero ?? 0)).sort((a, z) => (z.numero ?? 0) - (a.numero ?? 0)).slice(0, 2);
  const paron = previas.length === 2 && previas.some((w) => !(d.sesiones?.[w.id] || []).some((s) => s.completada));
  const senales = senalesCorto(semanas.slice(1));   // (de las semanas ya hechas: la de hoy está a medias)
  const t = tocaReferencia({
    puede: puedeCon(cuestionario, permiso), semanaDelPlan, primeras: prog.bloque.nombre === NOMBRE_PRIMERAS_4, descarga: semana?.foco === 'descarga', suave,
    semanasDesdeParon: paron ? 0 : null,
    hechasEstaSemana: propias.filter((r) => r.fecha >= lunes).length, hechaEnSesion: propias.some((r) => pautas.some((p) => p.id === r.sesion_ejercicio_id)),
    estado: { ...estado, ultima: ultima?.fecha || null, proxima: ultima && l ? sumarDias(ultima.fecha, l.semanas * 7) : null }, senales, hoy,
  });
  if (!t.toca) return null;
  // las molestias de la última semana, por zona (109)
  let zonas = [];
  try { const A = await import('./api-dolor.js'); if (await A.hay109(b)) zonas = [...new Set((await A.registros(b, atleta.id, sumarDias(hoy, -7))).filter((x) => Number(x.valor) > 0).map((x) => x.zona))]; } catch { /* sin la 109: sin molestias */ }
  const semanasHaciendo = (id) => semanas.slice(1).filter((w) => w.ejercicios[id]).length;
  const candidatos = pautas.filter((p) => (p.series ?? 0) >= 1 && valeParaReferencia(p.ejercicio)).map((p) => ({
    id: p.id, ejercicio: p.ejercicio, pauta: p, semanasHaciendolo: semanasHaciendo(p.ejercicio_id),
    ultimaReferencia: propias.find((r) => r.ejercicio_id === p.ejercicio_id)?.fecha || null,
    molestia: zonas.some((z) => (zonasDe(p.ejercicio)[z] || 0) > 0),
  }));
  const c = eligeReferencia(candidatos, { senales, otro: ultima && l?.otro ? ultima.ejercicio_id : null });
  if (!c) return null;
  // lo que venía diciendo: el RPE de sus últimas series de ese ejercicio (de las semanas hechas)
  const rpes = semanas.slice(1).flatMap((w) => (w.ejercicios[c.ejercicio.id]?.series || []).slice(-1).map((s) => s.rpe)).filter((x) => x != null);
  return { pautaId: c.id, ejercicioId: c.ejercicio.id, nombre: c.ejercicio.nombre, usuales: c.pauta.reps_max ?? c.pauta.reps_min ?? null, dicho: sobrabanDicho({ rpes, pauta: c.pauta }), por: t.por || 'turno' };
}
