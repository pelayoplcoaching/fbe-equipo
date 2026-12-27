// (27/12/2026, «Qué le ha funcionado a cada uno») Los bloques de un atleta con lo que ha cambiado cada ejercicio y con cuántas series
// (logica/que-funciona.js), y el equipo entero. Solo el coach; solo lee. Fuera del arranque.
import { queFunciona } from '../logica/que-funciona.js';
import { lunesDe, sumarDias, hoyISO } from '../logica/fechas.js';

// → [{ id, numero, nombre, inicio, fin, terminado, r }] de más nuevo a más viejo (sin los que no tienen nada hecho)
export async function funcionaDe(api, b, atletaId, hoy = hoyISO()) {
  const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false } });
  if (!bloques.length) return [];
  const [semanas, series] = await Promise.all([
    b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' }, cols: 'id,bloque_id,numero,fecha_inicio,foco' }),
    api.historial(atletaId),
  ]);
  const conFecha = semanas.filter((w) => w.fecha_inicio);
  const sesiones = conFecha.length ? await b.select('sesiones', { in: { semana_id: conFecha.map((w) => w.id) }, cols: 'id,semana_id' }) : [];
  return bloques.map((bl) => {
    const ws = conFecha.filter((w) => w.bloque_id === bl.id).sort((x, y) => x.numero - y.numero);
    if (!ws.length) return null;
    const suyas = new Set(ws.map((w) => w.id));
    const ss = sesiones.filter((s) => suyas.has(s.semana_id));
    const r = queFunciona({ semanas: ws, sesiones: ss, series });
    if (!r) return null;
    const inicio = lunesDe(ws[0].fecha_inicio), fin = sumarDias(lunesDe(ws[ws.length - 1].fecha_inicio), 6);
    return { id: bl.id, numero: bl.numero, nombre: bl.nombre, inicio, fin, terminado: fin < hoy, r };
  }).filter(Boolean).sort((x, y) => (x.inicio < y.inicio ? 1 : -1));
}

// El último bloque con datos de cada atleta tuyo (acabado hace diez semanas o menos, o en marcha) → [{ atleta_id, nombre, bloque, r }]
export async function funcionaEquipo(api, b, { hoy = hoyISO(), alAvanzar = null } = {}) {
  const atletas = (await api.atletas()).filter((a) => ['activo', 'pausado'].includes(a.estado) && a.modalidad !== 'por_su_cuenta' && a.entrenamiento !== false);
  const out = [];
  let hechos = 0;
  const cola = [...atletas];
  const uno = async () => {
    for (let a = cola.shift(); a; a = cola.shift()) {
      const bs = await funcionaDe(api, b, a.id, hoy).catch(() => []);
      const bl = bs.find((x) => x.fin >= sumarDias(hoy, -70) && x.r.ejercicios.some((e) => e.cambio != null));
      if (bl) out.push({ atleta_id: a.id, nombre: a.nombre, bloque: { id: bl.id, numero: bl.numero, nombre: bl.nombre, terminado: bl.terminado }, r: bl.r });
      alAvanzar?.(hechos += 1, atletas.length);
    }
  };
  await Promise.all(Array.from({ length: 4 }, uno));
  return out.sort((x, y) => String(x.nombre).localeCompare(String(y.nombre), 'es'));
}
