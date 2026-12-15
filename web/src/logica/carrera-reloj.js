// (1.0.4, 15/12/2026) Las salidas de carrera, al Apple Watch. Pelayo, 09:15: «la de las salidas de carrera al Apple Watch».
// De la pauta de una salida (sus partes, logica/carrera.js) y las zonas del corredor (zonasDe), el plan que la app de iPhone
// convierte en un entreno propio de la app Entreno del reloj (WorkoutKit: CustomWorkout, en FbeSaludPlugin.carreraReloj):
// el calentamiento, los bloques con sus repeticiones y su recuperación, y la vuelta a la calma, cada tramo con su duración o
// su distancia y, si se puede, un aviso: las pulsaciones de SU zona (las que puso el coach o salen de su FC umbral o su
// reserva), o su ritmo si la parte lo lleva o si corre sin pulsómetro. No se inventa nada: sin zona ni ritmo, el tramo va
// sin aviso. Puro: la prueba test/carrera-reloj.test.mjs.
import { zonasDe } from './carrera.js';

const entero = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : null);
// Las pulsaciones de la zona z (o de z a zHasta): [min, max]; sin suelo (Z1) o sin techo (Z5), los límites que acepta el reloj
const LPM_MIN = 40, LPM_MAX = 230;
function fcDeZona(zonas, z, zHasta) {
  const a = zonas?.[z - 1], b = zonas?.[(zHasta || z) - 1];
  if (!a || !b || a.sinFC || b.sinFC) return null;
  const min = a.min ?? LPM_MIN, max = b.max ?? LPM_MAX;
  return min < max ? [min, max] : null;
}
// El ritmo (s/km) de la zona z (o de z a zHasta): [rápido, lento] o un solo límite
function ritmoDeZona(zonas, z, zHasta) {
  const a = zonas?.[z - 1]?.ritmo, b = zonas?.[(zHasta || z) - 1]?.ritmo;
  if (!a || !b) return null;
  const rapido = b.rapido ?? null, lento = a.lento ?? null;
  if (rapido && lento && rapido < lento) return { ritmo: [rapido, lento] };
  if (lento) return { ritmoMax: lento }; // «no más lento de»
  return null;
}
// El aviso de una parte: su ritmo escrito por el coach; si no, la FC de su zona; si no hay FC válida, el ritmo de la zona
function alerta(p, zonas) {
  const r = Array.isArray(p?.ritmo) ? p.ritmo.map(entero).filter(Boolean) : [];
  if (r.length === 2 && r[0] !== r[1]) return { ritmo: [Math.min(...r), Math.max(...r)] };
  if (r.length >= 1) return { ritmoMax: Math.max(...r) };
  if (!p?.zona) return {};
  const fc = fcDeZona(zonas, p.zona, p.zona_hasta);
  if (fc) return { fc };
  return ritmoDeZona(zonas, p.zona, p.zona_hasta) || {};
}
const meta = (p) => (entero(p?.seg) ? { seg: entero(p.seg) } : entero(p?.m) ? { m: entero(p.m) } : {});
const zonaTxt = (p) => (p?.zona ? (p.zona_hasta && p.zona_hasta !== p.zona ? ` · Z${p.zona}-Z${p.zona_hasta}` : ` · Z${p.zona}`) : '');

// pauta: la de la sesión ({ tipo, titulo?, minutos?, km?, zona?, partes? }); perfil: su ficha de carrera (para zonasDe).
// → { nombre, calentar?, bloques: [{ reps, pasos: [{ tipo: 'trabajo' | 'recupera', nombre, seg? | m?, fc? | ritmo? | ritmoMax? }] }],
//     enfriar? } o null si no hay nada que hacer
export function planReloj(pauta, perfil = null, nombre = 'Tu salida') {
  if (!pauta || typeof pauta !== 'object') return null;
  const zonas = perfil ? zonasDe(perfil) : null;
  const partes = Array.isArray(pauta.partes) ? pauta.partes : [];
  const plan = { nombre: String(nombre || 'Tu salida').slice(0, 60), bloques: [] };
  if (!partes.length) {
    // Una salida continua (los minutos o los km de la pauta, con su zona)
    const p = { seg: pauta.minutos ? pauta.minutos * 60 : null, m: pauta.km ? pauta.km * 1000 : null, zona: pauta.zona, zona_hasta: pauta.zona_hasta, ritmo: pauta.ritmo };
    const paso = { tipo: 'trabajo', nombre: `Carrera${zonaTxt(p)}`, ...meta(p), ...alerta(p, zonas) };
    plan.bloques.push({ reps: 1, pasos: [paso] });
    return plan;
  }
  let nBloque = 0;
  for (const p of partes) {
    if (p.fase === 'calentar' || p.fase === 'enfriar') {
      const paso = { nombre: `${p.fase === 'calentar' ? 'Calentar' : 'Enfriar'}${zonaTxt(p)}`, ...meta(p), ...alerta(p, zonas) };
      // (el reloj lleva un solo calentamiento y una sola vuelta a la calma: si hay más, van como bloques)
      if (p.fase === 'calentar' && !plan.calentar && !plan.bloques.length) { plan.calentar = paso; continue; }
      if (p.fase === 'enfriar' && p === partes[partes.length - 1]) { plan.enfriar = paso; continue; }
      plan.bloques.push({ reps: 1, pasos: [{ tipo: 'trabajo', ...paso }] });
      continue;
    }
    if (p.fase === 'libre') { plan.bloques.push({ reps: 1, pasos: [{ tipo: 'trabajo', nombre: 'A tu aire', ...meta(p) }] }); continue; }
    const rectas = p.fase === 'strides';
    if (!rectas) nBloque++;
    const reps = Math.min(50, entero(p.reps) || 1);
    const pasos = [{ tipo: 'trabajo', nombre: `${rectas ? 'Recta' : reps > 1 ? 'Serie' : `Bloque ${nBloque}`}${zonaTxt(p)}`, ...meta(p), ...(rectas ? {} : alerta(p, zonas)) }];
    if (entero(p.rec_seg)) pasos.push({ tipo: 'recupera', nombre: `Recupera${p.rec ? `, ${String(p.rec).slice(0, 30)}` : ''}`, seg: entero(p.rec_seg) });
    plan.bloques.push({ reps, pasos });
  }
  return plan.calentar || plan.enfriar || plan.bloques.length ? plan : null;
}

// Cuántas zonas, ritmos y tramos lleva (para el texto de después: «4 tramos con aviso de pulso»)
export function resumenPlanReloj(plan) {
  if (!plan) return { tramos: 0, conFC: 0, conRitmo: 0 };
  const todos = [plan.calentar, ...plan.bloques.flatMap((b) => b.pasos), plan.enfriar].filter(Boolean);
  return { tramos: todos.length, conFC: todos.filter((x) => x.fc).length, conRitmo: todos.filter((x) => x.ritmo || x.ritmoMax).length };
}
