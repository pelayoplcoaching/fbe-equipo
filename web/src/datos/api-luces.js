// (4/12/2026, capítulo de distribución y frecuencia, punto 7) Las cuatro luces de una semana ya hecha, con lo que la app ya
// tiene de ella: sus sesiones (y cómo llegó), su check-in, sus series (las que se quedaron lejos y las que contaron por
// músculo) y los rangos de su nivel. Fuera del arranque: lo pide quien lo enseña (la revisión de la semana, del atleta y
// del coach). Solo lee.
import { lucesSemana } from '../logica/luces.js';
import { cuentaSerie, esGrande, volumenDePautas, pautadoPorGrupo, nivelVolumen } from '../logica/volumen.js';
import { consejoPreparacion } from '../logica/preparacion.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import { fechaMadrid } from '../logica/fechas.js';

const d10 = (x) => String(x || '').slice(0, 10);
// d: el bloque completo (api.bloqueCompleto); w: la semana hecha; ejercicios: { id: ejercicio }; atleta: su fila (nivel,
// modalidad, volumen_objetivo) → lo de lucesSemana, o null si esa semana no dice nada (descarga, o sin sesiones)
// (una semana que aún no ha acabado no dice nada de constancia ni de series: esas dos se quedan en verde)
export async function lucesDeSemana({ api }, atletaId, d, w, ejercicios = {}, atleta = null, { hoy = fechaMadrid() } = {}) {
  if (!w || w.foco === 'descarga') return null;
  const ses = d.sesiones?.[w.id] || [];
  if (!ses.length) return null;
  const pautas = ses.flatMap((s) => d.pautas?.[s.id] || []);
  const con = ses.filter((s) => s.completada && consejoPreparacion(s.preparacion));
  const llegaMal = con.length > 0 && con.filter((s) => consejoPreparacion(s.preparacion).nivel !== 'bien').length / con.length >= 0.5;
  const seriesPor = Object.fromEntries(pautas.map((p) => [p.id, (d.series?.[p.id] || []).filter((x) => Number(x.reps) > 0)]));
  let lejos = 0, conEsfuerzo = 0;
  for (const p of pautas) {
    const e = ejercicios[p.ejercicio_id] || {};
    if (e.por_tiempo) continue;
    for (const x of seriesPor[p.id]) {
      if (x.rpe == null && x.rir == null) continue;
      conEsfuerzo += 1;
      if (!cuentaSerie(x, { grande: esGrande(e), porTiempo: false })) lejos += 1;
    }
  }
  const [chk, cuest] = await Promise.all([api.checkin(atletaId, d10(w.fecha_inicio)).catch(() => null), api.cuestionario ? api.cuestionario(atletaId).catch(() => null) : null]);
  const c = chk?.checkin || null;
  const acabada = hoy > masDias(d10(w.fecha_inicio), 6);
  return lucesSemana({
    hechas: acabada ? ses.filter((s) => s.completada).length : null, previstas: acabada ? ses.length : null, llegaMal,
    checkin: c ? { energia: c.energia ?? null, recuperacion: c.recuperacion ?? null } : null,
    lejos, conEsfuerzo, volumen: acabada ? volumenDePautas(pautas, seriesPor, { ejercicios }) : null, pautados: Object.keys(pautadoPorGrupo(pautas, ejercicios)),
    nivel: nivelVolumen({ nivel: atleta?.nivel ?? null, experiencia: cuest?.experiencia ?? null, porSuCuenta: esPorSuCuenta(atleta) }), objetivo: atleta?.volumen_objetivo ?? null,
  });
}

// (para el coach) Las de la semana que empieza ese lunes, de un atleta: busca su semana entre sus bloques y la lee entera.
// → lo de lucesSemana | null (sin semana programada ese lunes, o de descarga)
export async function lucesDeAtleta({ api, backend }, atletaId, lunes) {
  const bloques = await backend.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' }).catch(() => []);
  if (!bloques.length) return null;
  const semanas = await backend.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,fecha_inicio,programacion' }).catch(() => []);
  const w0 = semanas.find((w) => w.programacion === 'programada' && w.fecha_inicio && d10(w.fecha_inicio) >= lunes && d10(w.fecha_inicio) <= masDias(lunes, 6));
  if (!w0) return null;
  const [d, atleta] = await Promise.all([api.bloqueCompleto(w0.bloque_id), backend.select('atletas', { eq: { id: atletaId }, cols: 'id,nivel,modalidad,volumen_objetivo' }).then((x) => x[0] || null).catch(() => null)]);
  const w = (d.semanas || []).find((x) => x.id === w0.id);
  if (!w) return null;
  const ids = [...new Set((d.sesiones?.[w.id] || []).flatMap((s) => (d.pautas?.[s.id] || []).map((p) => p.ejercicio_id)).filter(Boolean))];
  const ejercicios = Object.fromEntries((ids.length ? await api.ejerciciosPorIds(ids).catch(() => []) : []).map((e) => [e.id, e]));
  return lucesDeSemana({ api }, atletaId, d, w, ejercicios, atleta);
}
const masDias = (iso, n) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
