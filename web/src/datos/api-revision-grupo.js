// (27/12/2026, revisión por excepción) Lo que hace falta para el grupo de «sin novedad» de la revisión semanal: la norma del coach
// (migración 159: igual en el móvil y en el ordenador; sin ella, en este aparato), lo que ha escrito cada uno esa semana, su fecha
// clave, sus borradores de la semana que viene y darlos por revisados de una vez, con «Deshacer». Fuera del arranque.
import { normaLimpia, estadoBorrador } from '../logica/revision-grupo.js';
import { sumarDias, lunesDe } from '../logica/fechas.js';

const NORMA = 'fbe-revision-excepcion', GRUPO = 'fbe-revision-en-grupo';
const falta159 = (e) => /equipo_159|excepcion|en_grupo|plan_pruebas|PGRST20[0-9]|42883|42P01|42703/.test(`${e?.message || ''} ${e?.codigo || e?.code || ''}`);
const hay = new WeakMap();
// ¿Tiene la base la 159? (true | false); un corte no se recuerda
export async function hay159(b) {
  if (hay.has(b)) return hay.get(b);
  try { const r = (await b.rpc('equipo_159', {})) === true; hay.set(b, r); return r; } catch (e) { if (falta159(e)) hay.set(b, false); return false; }
}
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? si; } catch { return si; } };
const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

export async function leerNorma(b) {
  const aqui = leer(NORMA, null);
  if (!(await hay159(b))) return normaLimpia(aqui);
  const [x] = await b.select('revision_ajustes', { limit: 1, cols: 'excepcion' }).catch(() => []);
  if (x?.excepcion) { poner(NORMA, x.excepcion); return normaLimpia(x.excepcion); }
  return normaLimpia(aqui);
}
export async function guardarNorma(b, norma) {
  const n = normaLimpia(norma);
  poner(NORMA, n);
  if (await hay159(b)) await b.upsert('revision_ajustes', [{ excepcion: n }], 'usuario_id');
  return n;
}

// Sin la 159, quién fue en el grupo cada semana se recuerda en este aparato: { lunes: [atleta_id] }, las 8 últimas
export const enGrupoAqui = () => leer(GRUPO, {});
function apuntarAqui(lunes, ids, si) {
  const m = enGrupoAqui();
  const s = new Set(m[lunes] || []);
  for (const id of ids) if (si) s.add(id); else s.delete(id);
  m[lunes] = [...s];
  poner(GRUPO, Object.fromEntries(Object.entries(m).sort(([a], [z]) => (a < z ? 1 : -1)).slice(0, 8)));
}

// Lo que no traen las filas de la revisión → { atleta_id: { checkin, escrito: [{ donde, texto }], semanasFecha, que } }
export async function extrasGrupo(api, b, filas, lunes) {
  const ids = (filas || []).map((f) => f.atleta_id);
  if (!ids.length) return {};
  const fin = sumarDias(lunes, 6);
  const [checkins, escrito, claves] = await Promise.all([
    b.select('checkins', { in: { atleta_id: ids }, gte: { semana_inicio: sumarDias(lunes, -7) }, lte: { semana_inicio: lunes }, order: [['semana_inicio', 'desc']], cols: 'atleta_id,semana_inicio,energia,recuperacion,motivacion' }).catch(() => []),
    api.loEscrito({ desde: lunes, hasta: fin }).catch(() => []),
    b.select('plan_fecha_clave', { in: { atleta_id: ids }, cols: 'atleta_id,fecha,que' }).catch(() => []),
  ]);
  const out = Object.fromEntries(ids.map((id) => [id, { checkin: null, escrito: [], semanasFecha: null, que: null }]));
  for (const c of checkins) if (out[c.atleta_id] && !out[c.atleta_id].checkin) out[c.atleta_id].checkin = c;
  // (los mensajes no: los que no se han leído ya cuentan aparte, y los leídos, leídos están)
  for (const x of escrito) {
    if (!out[x.atleta_id] || !['sesion', 'checkin', 'molestia'].includes(x.tipo)) continue;
    out[x.atleta_id].escrito.push({ donde: x.tipo === 'sesion' ? x.sesion || 'Sesión' : x.tipo === 'checkin' ? 'Check-in' : `Molestia${x.zona ? ` (${String(x.zona).toLowerCase()})` : ''}`, texto: String(x.texto).trim() });
  }
  for (const c of claves) {
    if (!out[c.atleta_id]) continue;
    const dias = Math.round((Date.parse(`${String(c.fecha).slice(0, 10)}T12:00:00Z`) - Date.parse(`${lunes}T12:00:00Z`)) / 86400000);
    out[c.atleta_id].semanasFecha = dias < 0 ? null : Math.floor(dias / 7);
    out[c.atleta_id].que = c.que;
  }
  return out;
}

// La semana que viene de quien la tiene en borrador → { atleta_id: { semanaId, numero, estado: 'lista' | 'vacia' | 'copia' } }
export async function borradoresDe(b, filas, lunes) {
  const xs = (filas || []).filter((f) => f.proxima === 'borrador' && f.bloque?.id);
  if (!xs.length) return {};
  const que = { [lunes]: 'ahora', [sumarDias(lunes, 7)]: 'proxima' };
  const semanas = (await b.select('semanas', { in: { bloque_id: xs.map((f) => f.bloque.id) }, cols: 'id,bloque_id,numero,fecha_inicio,programacion' }))
    .filter((w) => w.fecha_inicio && que[lunesDe(w.fecha_inicio)]);
  const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id,semana_id' }) : [];
  const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } }) : [];
  const deSesion = Object.fromEntries(sesiones.map((s) => [s.id, s.semana_id]));
  const P = {};
  for (const p of pautas) (P[deSesion[p.sesion_id]] ||= []).push(p);
  const out = {};
  for (const f of xs) {
    const suyas = semanas.filter((w) => w.bloque_id === f.bloque.id);
    const de = (k) => suyas.find((w) => que[lunesDe(w.fecha_inicio)] === k) || null;
    const prox = de('proxima'), ahora = de('ahora');
    if (!prox || prox.programacion === 'programada') continue;
    out[f.atleta_id] = { semanaId: prox.id, numero: prox.numero, estado: estadoBorrador({ pautas: P[ahora?.id] || [] }, { pautas: P[prox.id] || [] }) };
  }
  return out;
}

// Darlos por revisados. filas: los elegidos; revisar: también lo suyo que espera en «Revisar»; semanas: { atleta_id: semanaId } a publicar
// → { bien: [{ atleta_id, nombre, mas: [], semanaId }], mal: [nombre], sinPublicar: [nombre] }
export async function aprobarGrupo(api, b, filas, { lunes, revisar = true, semanas = {}, alAvanzar = null } = {}) {
  const con159 = await hay159(b);
  // («Revisar» se lee una vez para todos: por atleta, con doce en el grupo serían doce bandejas enteras)
  const bj = revisar ? await api.bandeja().catch(() => null) : null;
  const suyo = (xs, id) => (xs || []).filter((x) => (x.atleta?.id || x.atleta_id) === id);
  const bien = [], mal = [], sinPublicar = [];
  for (const f of filas || []) {
    const id = f.atleta_id;
    try {
      await b.upsert('revisiones_semanales', [{ atleta_id: id, lunes, hecha: true, ...(con159 ? { en_grupo: true } : {}) }], 'atleta_id,lunes');
      const x = { atleta_id: id, nombre: f.nombre, mas: [], semanaId: null };
      bien.push(x);
      if (bj) for (const y of [...suyo(bj.sesiones, id).map((z) => ({ tipo: 'sesion', id: z.id })), ...suyo(bj.checkins, id).map((z) => ({ tipo: 'checkin', id: z.id }))]) {
        try { await api.marcarRevisado(y.tipo, y.id); x.mas.push(y); } catch { /* lo que no se pueda, se queda en «Revisar» */ }
      }
      if (semanas[id]) try { await api.publicarSemana(semanas[id], true); x.semanaId = semanas[id]; } catch { sinPublicar.push(f.nombre); }
    } catch { mal.push(f.nombre); }
    alAvanzar?.(bien.length + mal.length);
  }
  if (!con159) apuntarAqui(lunes, bien.map((x) => x.atleta_id), true);
  return { bien, mal, sinPublicar };
}
export async function deshacerGrupo(api, b, bien, lunes) {
  const con159 = await hay159(b);
  for (const x of bien || []) {
    await b.upsert('revisiones_semanales', [{ atleta_id: x.atleta_id, lunes, hecha: false, ...(con159 ? { en_grupo: false } : {}) }], 'atleta_id,lunes').catch(() => {});
    if (x.mas?.length) await api.deshacerRevisados(x.mas).catch(() => {});
    if (x.semanaId) await api.publicarSemana(x.semanaId, false).catch(() => {});
  }
  if (!con159) apuntarAqui(lunes, (bien || []).map((x) => x.atleta_id), false);
}
