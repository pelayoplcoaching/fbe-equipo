// (3/12/2026, capítulo de descansos entre series, entrega 1) Lo que la app dice del descanso: por qué ese ejercicio lleva
// el suyo y, en la sesión, cuándo descansar poco le está quitando repeticiones. Lógica pura, fuera del arranque: la carga
// la sesión cuando la necesita. Las frases, las aprobadas el 3/12/2026.
import { DESCANSO_TIPO, tipoDescanso, mmss } from './calculos.js';
import { materialNecesario } from './material.js';

// ---------- Por qué este descanso (en su «Más» y en la hoja «Descanso») ----------
export const POR_QUE_DESCANSO = {
  aislamiento: 'Trabaja un músculo con poco peso: se recupera pronto.',
  multiarticular: 'Trabajan varios músculos a la vez: necesitan algo más para que la siguiente serie salga igual.',
  basico: 'Mucho músculo, mucho peso y técnica: aquí el descanso es parte del ejercicio.',
};
// → '3:00. Mucho músculo…' solo si el descanso que tiene es el de su tipo de ejercicio (lo haya puesto quien lo haya puesto)
export function porQueDescanso(ejercicio, seg) {
  const t = tipoDescanso(ejercicio);
  return Number(seg) > 0 && Number(seg) === DESCANSO_TIPO[t] && !ejercicio?.por_tiempo ? `${mmss(Number(seg))}. ${POR_QUE_DESCANSO[t]}` : null;
}

// ---------- En la sesión ----------
export const LINEA_PRISA = 'Descansar no es perder el tiempo: con menos de un minuto, la siguiente serie sale peor.';
export const LINEA_HUNDIDA = 'Tres repeticiones menos que en la serie anterior, y entre las dos no llegó a pasar un minuto. Espera al reloj en la siguiente.';
export const PAUSA = { dura: 30, minuto: 60, caen: 3, mitad: 0.5, veces: 2 };
// Entre que se apunta una serie y la siguiente pasa el descanso más lo que dura la serie (se cuentan 30 s, como en
// «Tu descanso de verdad»). → los descansos de verdad, en segundos, entre cada serie y la anterior (null si no se sabe)
export function descansosHechos(series = []) {
  const ss = [...(series || [])].filter((s) => s && Number(s.reps) > 0).sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0));
  return ss.map((s, i) => {
    if (!i) return { serie: s, antes: null, descanso: null };
    const d = (Date.parse(s.registrada_en) - Date.parse(ss[i - 1].registrada_en)) / 1000;
    return { serie: s, antes: ss[i - 1], descanso: Number.isFinite(d) && d > 0 && d < 3600 ? Math.max(0, d - PAUSA.dura) : null };
  });
}
// series: las de ese ejercicio en esta sesión, con la que acaba de apuntar; descanso: el que tiene puesto (segundos | null)
// → null | { clave: 'hundida' | 'prisa', texto }
//   · hundida: la última pierde tres repeticiones o más respecto a la anterior con el mismo peso y entre las dos no pasó
//     un minuto;
//   · prisa: en un ejercicio grande con barra, dos series empezadas con menos de la mitad de su descanso.
// Lo que va por tiempo no cuenta (una plancha no pierde «repeticiones»).
export function avisoDescanso({ series = [], ejercicio = {}, descanso = null } = {}) {
  if (ejercicio?.por_tiempo) return null;
  const hs = descansosHechos(series);
  const u = hs[hs.length - 1];
  if (!u || u.descanso == null) return null;
  const kg = (s) => Number(s.kg) || 0;
  if (u.descanso < PAUSA.minuto && Math.abs(kg(u.serie) - kg(u.antes)) < 1e-9 && Number(u.antes.reps) - Number(u.serie.reps) >= PAUSA.caen) return { clave: 'hundida', texto: LINEA_HUNDIDA };
  const d = Number(descanso) || 0;
  if (tipoDescanso(ejercicio) === 'basico' && d > 0 && u.descanso < d * PAUSA.mitad && hs.filter((h) => h.descanso != null && h.descanso < d * PAUSA.mitad).length >= PAUSA.veces) return { clave: 'prisa', texto: LINEA_PRISA };
  return null;
}
export const claveDescanso = ({ clave, atletaId, sesionId }) => `fbe-descanso-${clave}-${atletaId}-${sesionId}`;

// ---------- (4/12/2026, entrega 3: FBE Equipo, para el coach; frases aprobadas el 3/12/2026) ----------
// Punto 14, la señal en Revisar: en los ejercicios grandes con barra, descansa de forma habitual (en dos o más sesiones de
// la semana) menos de la mitad de lo pautado (si no hay nada pautado, de lo de su tipo: 3:00). No en superseries.
//   series: las de la semana ({ sesion_ejercicio_id, registrada_en, reps, numero }); pautas: { id: { ejercicio_id,
//   descanso_seg, superserie } }; ejercicios: { id: { nombre, tipo } } → [{ ejercicio_id, nombre, veces }]
export function descansaPoco({ series = [], pautas = {}, ejercicios = {} } = {}) {
  const porPauta = {};
  for (const s of series || []) if (s?.sesion_ejercicio_id && Number(s.reps) > 0) (porPauta[s.sesion_ejercicio_id] ||= []).push(s);
  const veces = {};
  for (const [pid, ss] of Object.entries(porPauta)) {
    const p = pautas[pid];
    const e = p ? ejercicios[p.ejercicio_id] : null;
    if (!e || e.por_tiempo || p.superserie || tipoDescanso(e) !== 'basico') continue;
    const pautado = Number(p.descanso_seg) > 0 ? Number(p.descanso_seg) : DESCANSO_TIPO.basico;
    const hs = descansosHechos(ss).map((x) => x.descanso).filter((d) => d != null);
    if (hs.length < 2) continue;
    const mediana = [...hs].sort((a, b) => a - b)[Math.floor((hs.length - 1) / 2)];
    if (mediana < pautado * PAUSA.mitad) (veces[p.ejercicio_id] ||= { ejercicio_id: p.ejercicio_id, nombre: e.nombre || '', veces: 0 }).veces += 1;
  }
  return Object.values(veces).filter((x) => x.veces >= PAUSA.veces);
}
export const textoDescansaPoco = (atleta, x) => `${atleta} descansa la mitad de lo pautado en ${String(x.nombre || 'un ejercicio grande').toLocaleLowerCase('es')}.`;

// Punto 10 (decisión E: avisos, nunca bloqueos), en «Antes de publicar»: una superserie con dos ejercicios del mismo músculo
// principal, y una superserie que lleva un básico con barra. pautas: { sesionId: [pauta] }; ejercicios: { id: ejercicio }
export function avisosSuperseries({ sesiones = [], pautas = {}, ejercicios = {}, nombresGrupo = {} } = {}) {
  const out = [];
  const conBarra = (e) => { const m = materialNecesario(e?.nombre || ''); return !m || m.flat().includes('barra'); };
  for (const s of sesiones || []) {
    const grupos = {};
    for (const p of pautas?.[s.id] || []) if (p?.superserie && p.ejercicio_id) (grupos[p.superserie] ||= []).push(p);
    for (const ps of Object.values(grupos)) {
      if (ps.length < 2) continue;
      const vistos = {};
      for (const p of ps) {
        const g = (ejercicios[p.ejercicio_id]?.grupos_musculares || [])[0];
        if (g && vistos[g] && !out.some((a) => a.clave === 'ss-musculo' && a.grupo === g && a.sesion === (s.nombre || ''))) out.push({ sesion: s.nombre || '', pautaId: p.id, clave: 'ss-musculo', grupo: g, texto: `Superserie con dos ejercicios de ${String(nombresGrupo[g] || g).toLocaleLowerCase('es')}: el segundo saldrá con menos repeticiones.` });
        if (g) vistos[g] = true;
      }
      for (const p of ps) {
        const e = ejercicios[p.ejercicio_id];
        if (e && !e.por_tiempo && tipoDescanso(e) === 'basico' && conBarra(e)) out.push({ sesion: s.nombre || '', pautaId: p.id, clave: 'ss-basico', texto: `${e.nombre} en superserie: un básico con barra rinde menos sin su descanso entero.` });
      }
    }
  }
  return out;
}
