// (17/12/2026) FBE Esencial, «que sepa siempre qué hace»: lo poco que se pinta al abrir la app (Hoy y su portada). El resto de
// textos y la lógica, en logica/esencial-explica.js (que lo reexporta). Lo comprueba test/esencial-explica.test.mjs.
import { NOMBRE_PRIMERAS_4 } from './esencial.js';

// ---------- (2) Una sola forma de contar las semanas ----------
// plan: la semana de su plan (desde el lunes en que empezó); rutina: la de esta rutina (la del bloque); primeras: está en
// «Primeras 4 semanas» (ahí las dos coinciden)
export const SEMANAS_RUTINA = 12;
export function lineaSemana({ plan = null, rutina = null, primeras = false } = {}) {
  const p = Number(plan) >= 1 ? Number(plan) : null;
  const r = Number(rutina) >= 1 ? Number(rutina) : null;
  if (primeras) return p || r ? `Semana ${p || r} de tu plan` : null;
  if (!r) return p ? `Semana ${p} de tu plan` : null;
  const deRutina = r <= SEMANAS_RUTINA ? `${r} de ${SEMANAS_RUTINA} con esta rutina` : `la ${r}.ª con esta rutina`;
  return p && p !== r ? `Semana ${p} de tu plan · ${deRutina}` : `Semana ${deRutina}`;
}

// (11) «La app te va conociendo», dicho en lo que hace
export function textoConociendo(semana) {
  const n = Math.max(1, Math.min(4, Number(semana) || 1));
  return n === 4 ? 'Semana 4 de 4: esta semana guardamos tus marcas' : `Semana ${n} de 4: la app aprende con qué pesos vas`;
}

// (9) El disco de color, para alguien sin entrenador
export const TEXTO_DISCOS = 'Si vas justo de tiempo: los de disco rojo, siempre; los azules, si puedes; los amarillos y verdes, si te da tiempo.';

// (10) Las cifras de Hoy se pueden tocar: se dice una vez
export const PISTA_CIFRAS = 'Toca cada cifra para ver qué mide y qué hace la app con ella.';

// La semana de su plan (1, 2…) desde el lunes en que empezó «Primeras 4 semanas»; null si no empezó con ese bloque o aún
// no ha llegado. bloques: los suyos (api.programa); lunes: el de la semana que está viendo (la actual).
export function semanaDelPlan(bloques = [], lunes) {
  const ini = (bloques || []).filter((b) => b?.nombre === NOMBRE_PRIMERAS_4 && b.fecha_inicio).map((b) => b.fecha_inicio).sort()[0];
  if (!ini || !lunes || lunes < ini) return null;
  return Math.floor((Date.parse(`${lunes}T12:00:00Z`) - Date.parse(`${ini}T12:00:00Z`)) / (7 * 864e5)) + 1;
}
