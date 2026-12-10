// (4/12/2026, capítulo de distribución y frecuencia, punto 12; frases aprobadas el 3/12/2026 a las 20:35) Los tres retoques
// del árbol del atasco por cómo está colocado el trabajo: separar los días antes de quitar una serie, a qué día va la
// serie de más y, si ya no caben más series en sus días, el escalón siguiente del reparto. Lógica pura
// (test/arbol-reparto.test.mjs). En la app no sale el libro ni su autor.
import { NOMBRE_GRUPO } from './calculos.js';
import { TOPE_SESION } from './reparto.js';

const DIA = 864e5;
const d10 = (x) => String(x || '').slice(0, 10);
const minus = (s) => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);
const musculo = (g) => String(NOMBRE_GRUPO[g] || g || '').toLocaleLowerCase('es');
const seguidos = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DIA) === 1;

export const claveSeparar = (ejercicioId) => `separar:${ejercicioId}`;
export const claveReparto = (grupo) => `reparto:${grupo}`;
export const SEPARAR_DURA = 2;      // semanas

// ---------- 1. Separar los días antes de quitar una serie ----------
// sesiones: las de la semana hecha, con su día ([{ id, nombre, dia: 'AAAA-MM-DD' | null }]); duros: { sesionId: [grupos que
// esa sesión carga con un básico o un multiarticular] }; grupo: el músculo del ejercicio atascado → la primera pareja en días
// seguidos que lo carga
// ({ a, b }: sus nombres), o null
export function seguidasDelMusculo(sesiones = [], duros = {}, grupo = null) {
  if (!grupo) return null;
  const con = (sesiones || []).filter((s) => s?.dia && (duros?.[s.id] || []).includes(grupo)).map((s) => ({ ...s, dia: d10(s.dia) })).sort((x, y) => x.dia.localeCompare(y.dia));
  for (let i = 1; i < con.length; i++) if (seguidos(con[i - 1].dia, con[i].dia)) return { a: con[i - 1].nombre || '', b: con[i].nombre || '' };
  return null;
}
// estado: lo guardado ({ desde }) | null; hoy: el lunes que se prepara; toca: atascado sin recuperarse y con esas dos
// sesiones en días seguidos → { estado, accion: 'separar' (la tarjeta, esta semana) | 'espera' (su segunda semana) | null }
export function pasoSeparar({ estado = null, hoy, toca = false } = {}) {
  if (estado?.desde) {
    if (d10(estado.desde) === d10(hoy)) return { estado: { ...estado }, accion: 'separar' };
    const semanas = Math.round((Date.parse(`${d10(hoy)}T12:00:00Z`) - Date.parse(`${d10(estado.desde)}T12:00:00Z`)) / (7 * DIA));
    if (semanas < SEPARAR_DURA) return { estado: { ...estado }, accion: 'espera' };
    // ya se le propuso: no se repite en doce semanas (si sigue igual, lo siguiente es la serie de menos)
    return semanas < 12 ? { estado: { ...estado }, accion: null } : { estado: null, accion: null };
  }
  return toca ? { estado: { desde: d10(hoy) }, accion: 'separar' } : { estado: null, accion: null };
}

// ---------- 2. A qué día va la serie de más ----------
// porSesion: las series directas de ese músculo en cada sesión en que sale el ejercicio ([{ clave, series }], en su
// orden) → la clave de la sesión con menos, si con una más no pasa de 10; null si no cabe en ninguna
export function sesionParaSerie(porSesion = [], tope = TOPE_SESION) {
  const caben = (porSesion || []).filter((x) => (Number(x.series) || 0) + 1 <= tope);
  if (!caben.length) return null;
  return caben.reduce((a, b) => ((Number(b.series) || 0) < (Number(a.series) || 0) ? b : a)).clave;
}

// ---------- 3. El escalón siguiente del reparto ----------
// Las mismas series en más días: cuerpo entero de 2 → de 3 → torso y pierna de 4 → 5 días → 6 días
export const ESCALONES = [{ dias: 2, familia: 'fullbody' }, { dias: 3, familia: 'fullbody' }, { dias: 4, familia: 'torso_pierna' }, { dias: 5, familia: 'ppl_tp' }, { dias: 6, familia: 'ppl2' }];
// dias: los de su rutina; disponibles: los que dijo tener; nivel: el de su experiencia (0 a 4)
// → { dias, familia } | null (nunca más días de los que tiene, ni por encima del tope de su experiencia: 4, 5 o 6)
export function siguienteEscalon({ dias, disponibles = null, nivel = null } = {}) {
  const d = Number(dias) || 0;
  const tope = nivel == null ? 6 : Number(nivel) <= 1 ? 4 : Number(nivel) === 2 ? 5 : 6;
  const max = Math.min(tope, Number(disponibles) > 0 ? Number(disponibles) : 6);
  return ESCALONES.find((e) => e.dias === d + 1 && e.dias <= max) || null;
}

// ---------- Las frases ----------
export const textoSeparar = (ejercicio, a, b) => `Llevas tres semanas igual en ${minus(ejercicio)} y tienes ${a} y ${b} en días seguidos. Estas dos semanas, deja un día entre medias: primero recuperar.`;
export const textoEscalon = (grupo, dias, rutina) => `Ya no caben más series de ${musculo(grupo)} en tus ${dias} días. El siguiente paso es repartirlas en uno más: ${rutina}.`;
export const textoTecho = (grupo, dias) => `Con tus ${dias} días, este es tu techo de series para ${musculo(grupo)}. A partir de aquí, lo que más cuenta es no fallar semanas.`;
export const LO_QUE_TOCA_REPARTO = { separar: 'deja un día entre esas dos sesiones' };
