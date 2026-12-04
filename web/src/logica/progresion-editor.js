// (4/12/2026, capítulo de sobrecarga progresiva, FBE Equipo, punto 17) «Antes de publicar»: lo que parece un despiste de
// progresión. Avisan; no impiden nada. (El quinto aviso del capítulo, la técnica avanzada con poca experiencia, ya lo da
// el capítulo de técnicas avanzadas: aquí no se repite.)
import { tipoDe } from './seleccion.js';

const EMPIEZA = ['ninguna', 'menos_1'];
export const SEMANAS_MINIMAS = 4;      // un ejercicio, al menos cuatro semanas antes de cambiarlo
export const SERIES_PEQUENO = 5;       // cinco series o más en un ejercicio pequeño rinden poco
export const DESCANSO_GRANDE = 60;     // menos de un minuto en un ejercicio grande

// sesiones: las de la semana que se publica ([{ id, nombre }]); pautas: { [sesion_id]: [pauta] }; ejercicios: { id: { nombre,
// tipo } }; semanasAntes: las semanas anteriores del mismo bloque, de la más reciente a la más antigua, cada una con los
// ejercicios que llevaba ([[ejercicio_id, …], …]); experiencia: la de su cuestionario; atleta: su nombre de pila
// → [{ sesion, texto, pautaId, clave }] (los mismos campos que revisarSemana)
export function avisosProgresion({ sesiones = [], pautas = {}, ejercicios = {}, semanasAntes = [], experiencia = null, atleta = null } = {}) {
  const out = [];
  const ahora = new Set();
  for (const s of sesiones || []) for (const p of pautas?.[s.id] || []) if (p?.ejercicio_id) ahora.add(p.ejercicio_id);
  // 1 y 2. Lo que se cambia respecto a la semana anterior (solo si entra algo nuevo en su lugar: quitar sin más no es cambiar)
  const antes = (semanasAntes || []).map((w) => new Set(w || []));
  if (antes.length && ahora.size) {
    const quitados = [...antes[0]].filter((id) => !ahora.has(id));
    const nuevos = [...ahora].filter((id) => !antes[0].has(id));
    if (quitados.length && nuevos.length) {
      const semanasCon = (id) => { let n = 0; for (const w of antes) { if (!w.has(id)) break; n += 1; } return n; };
      const pronto = quitados.filter((id) => ejercicios[id] && semanasCon(id) < SEMANAS_MINIMAS);
      for (const id of pronto.slice(0, 3)) out.push({ sesion: '', pautaId: null, clave: 'pronto', texto: `${ejercicios[id].nombre || 'Un ejercicio'}: lo cambias con menos de cuatro semanas.` });
      const basico = (id) => tipoDe(ejercicios[id]) === 'basico';
      if (EMPIEZA.includes(experiencia) && quitados.some(basico) && nuevos.some(basico)) out.push({ sesion: '', pautaId: null, clave: 'basicos', texto: `${atleta ? `${atleta} está` : 'Está'} empezando: mejor los mismos básicos de tres a seis meses.` });
    }
  }
  // 3 y 4. Ejercicio a ejercicio
  for (const s of sesiones || []) {
    for (const p of pautas?.[s.id] || []) {
      const e = ejercicios?.[p?.ejercicio_id];
      if (!e) continue;
      const n = e.nombre || 'Un ejercicio';
      const tipo = tipoDe(e);
      const di = (clave, texto) => out.push({ sesion: s.nombre || '', pautaId: p.id ?? null, clave, texto });
      if (tipo === 'aislamiento' && !e.por_tiempo && Number(p.series) >= SERIES_PEQUENO) di('series-pequeno', `${n}: cinco series o más en un ejercicio pequeño rinden poco.`);
      const d = p.descanso_seg == null || p.descanso_seg === '' ? null : Number(p.descanso_seg);
      if (tipo === 'basico' && !p.superserie && d != null && d > 0 && d < DESCANSO_GRANDE) di('descanso-grande', `${n}: menos de un minuto de descanso en un ejercicio grande.`);
    }
  }
  return out;
}
