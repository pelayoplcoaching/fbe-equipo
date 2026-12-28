// (28/12/2026) Una sesión de fuerza, para un reloj que la sigue paso a paso (la usa la función «garmin»; el del iPhone tiene su app).
// De la pauta de la sesión (sus ejercicios, como en la base) salen bloques: cada ejercicio con sus series y su descanso, y las
// superseries por vueltas. Las series iguales van juntas («4 vueltas de serie + descanso»); si cada una lleva lo suyo (serie a serie, o
// una top y las demás por debajo), una detrás de otra. Los kilos y el descanso, los mismos que enseña la app. No se inventa nada: sin
// kilos pautados, la serie va sin kilos y con su RPE en la nota. Puro: la prueba, test/fuerza-reloj.test.mjs.
import { gruposSuperserie, descansoGrupo, resolverDescanso, descansoTipo, descansoVuelta, esTopBackoff, cargaBackoff, objetivoSerie, esPorTiempo, num } from './calculos.js';
import { redondearCarga } from './unidades.js';

export const MAX_PASOS = 100;
const n = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const nombreDe = (e) => String(e?.ejercicio?.nombre || 'Ejercicio').replace(/\s+/g, ' ').trim().slice(0, 80);

// El esfuerzo y, si es un rango, las repeticiones: «8-10 reps · RPE 8»
function nota({ min = null, max = null, rpe = null, rir = null, seg = false }) {
  const xs = [];
  if (min != null && max != null && min !== max) xs.push(`${min}-${max} ${seg ? 's' : 'reps'}`);
  if (rir != null) xs.push(`RIR ${num(rir)}`); else if (rpe != null) xs.push(`RPE ${num(rpe)}`);
  return xs.join(' · ');
}

// La serie k (1, 2…) de un ejercicio, tal como la ve en la app
export function serieReloj(e, k, { junta = false } = {}) {
  const nombre = nombreDe(e), seg = esPorTiempo(e);
  const min = n(e.reps_min), max = n(e.reps_max);
  const d = junta ? null : objetivoSerie(e, k);
  let reps = max ?? min, kg = n(e.carga_sugerida_kg), rpe = n(e.rpe_objetivo), rir = n(e.rir_objetivo), rango = { min, max };
  if (d) { reps = n(d.reps) ?? reps; kg = n(d.kg) ?? kg; if (n(d.rpe) != null) { rpe = n(d.rpe); rir = null; } if (n(d.reps) != null) rango = {}; }
  else if (!junta && esTopBackoff(e) && k > 1) { kg = cargaBackoff(kg, e.backoff_pct, nombre); rpe = null; rir = null; }
  const paso = { tipo: 'serie', ejercicio: nombre, ...(reps > 0 ? (seg ? { seg: reps } : { reps }) : {}), ...(kg > 0 ? { kg: d ? kg : redondearCarga(kg) } : {}) };
  const t = nota({ ...rango, rpe, rir, seg });
  return t ? { ...paso, nota: t } : paso;
}

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Vueltas seguidas iguales, juntas
function juntar(vueltas) {
  const out = [];
  for (const pasos of vueltas) {
    const u = out[out.length - 1];
    if (u && igual(u.pasos, pasos)) u.reps += 1; else out.push({ reps: 1, pasos });
  }
  return out;
}
export const cuantosPasos = (plan) => (plan?.bloques || []).reduce((s, b) => s + b.pasos.length + (b.reps > 1 ? 1 : 0), 0);

function montar(ejercicios, junta) {
  // Sin descanso del coach, el que pone la app según el ejercicio (y entre vueltas de una superserie, el de siempre)
  const descansoDe = resolverDescanso({ defecto: (x) => descansoTipo(x.ejercicio), vuelta: (g) => (g.letra && g.items.every((x) => x.descanso_seg == null) ? descansoVuelta(g.items.map((x) => x.ejercicio)) : null) });
  // (el descanso por defecto se valida con la lista de los que puede elegir el atleta: los de su tipo están en ella)
  return gruposSuperserie(ejercicios).flatMap((g) => {
    const seg = g.letra ? descansoGrupo(g, descansoDe) : descansoDe(g.items[0]);
    const vueltas = [];
    for (let k = 1; k <= Math.max(...g.items.map((x) => n(x.series) || 1)); k++) {
      const pasos = g.items.filter((x) => (n(x.series) || 1) >= k).map((x) => serieReloj(x, k, { junta }));
      if (seg) pasos.push({ tipo: 'descanso', seg });
      vueltas.push(pasos);
    }
    return juntar(vueltas);
  });
}

// sesion: { nombre }; ejercicios: los de la base, con su ejercicio ({ nombre, tipo, por_tiempo }) → { nombre, bloques } | null
export function planFuerzaReloj(sesion, ejercicios = []) {
  const xs = [...(ejercicios || [])].filter((e) => e?.ejercicio).sort((a, b) => (n(a.orden) || 0) - (n(b.orden) || 0));
  if (!xs.length) return null;
  const nombre = String(sesion?.nombre || 'Tu sesión').replace(/\s+/g, ' ').trim().slice(0, 60);
  const plan = { nombre, bloques: montar(xs, false) };
  // (un reloj admite unos cien pasos: si la sesión va serie a serie y se pasa, cada ejercicio con lo de la mayoría de sus series)
  if (cuantosPasos(plan) > MAX_PASOS) { plan.bloques = montar(xs, true); plan.resumido = true; }
  // El último descanso sobra
  const u = plan.bloques[plan.bloques.length - 1];
  if (u?.pasos.at(-1)?.tipo === 'descanso') u.sinUltimoDescanso = true;
  return cuantosPasos(plan) <= MAX_PASOS ? plan : null;
}
