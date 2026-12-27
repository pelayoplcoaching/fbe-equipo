// (27/12/2026, las seis mejoras de FBE Esencial, 3; decisiones de Pelayo del 27/12 a las 16:48, formulario: 8a y 9a) Desde los
// 60: la potencia (dos series ligeras y rápidas antes del primer ejercicio de pierna de la sesión, desde la semana 5) y el
// equilibrio (dos minutos al final, junto a una pared). Ninguna de las dos se apunta como serie ni toca la progresión: el motor
// no se entera. Lógica pura. Claves: 'potencia_60' y 'equilibrio_60'.
// De dónde sale:
//   · potencia: Balachandran 2022 (10.1001/jamanetworkopen.2022.11623), 20 ensayos, 566 personas de 60 o más, certeza baja; y con
//     cargas bajas o medias se gana la misma potencia que con altas (Bandeira-Guimarães 2023, 10.1186/s40798-023-00646-9, tres
//     ensayos; Katsoulis 2019, 10.1123/japa.2018-0054): por eso, unas dos terceras partes de su peso de trabajo.
//   · equilibrio: Sherrington 2019 (10.1002/14651858.CD012424.pub2) y Lesinski 2015 (10.1007/s40279-015-0375-y).
import { tieneTensionAlta } from './cuestionario.js';
import { desde60 } from './bloques-esencial.js';

export const SEMANA_POTENCIA = 5;
export const POTENCIA = { series: 2, reps: 6, parte: 2 / 3, descanso: 90 };
export const ZONAS_PIERNA = ['rodilla', 'cadera', 'tobillo_pie', 'zona_lumbar'];
const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Los de pierna que se pueden hacer deprisa sin riesgo: máquinas y levantarse de un banco. Nada con barra, a una pierna ni gemelos
const RAPIDOS = [/\bprensa\b/, /sentadilla (a|en|al) (un |el )?(banco|cajon|silla)|levantarse de la silla/, /\bhack\b/, /goblet/, /extension(es)? de (cuadriceps|pierna)|leg extensions?/];
const NUNCA = /gemelo|talones|soleo|bulgara|una pierna|unilateral|zancada|\bbarra\b/;
export const esRapido = (nombre) => { const n = plano(nombre); return !NUNCA.test(n) && RAPIDOS.some((re) => re.test(n)); };

// ¿Le toca? Si no, por qué (para las pruebas y el panel): 'edad' | 'semana' | 'suave' | 'tension' | 'visto_bueno' | 'otras' | null
// semana: la de su plan; foco: el de su semana; suave: pidió esa semana suave (o el plan mínimo); c: su cuestionario
export function sinPotencia({ gustos = {}, c = null, semana = null, foco = null, suave = false } = {}) {
  if (!desde60(gustos)) return 'edad';
  if (!(Number(semana) >= SEMANA_POTENCIA)) return 'semana';
  if (foco === 'descarga' || suave) return 'suave';
  if (!c) return 'visto_bueno';                                    // (sin saber su salud, no)
  if (tieneTensionAlta(c)) return 'tension';
  if (c.resultado !== 'sin_valoracion') return 'visto_bueno';      // (aunque ya lo tenga: 8a, «nunca si necesitó visto bueno médico»)
  if ((c.otras || []).some((o) => ['embarazo', 'posparto', 'cirugia'].includes(o))) return 'otras';
  return null;
}
// Una serie más ligera: dos terceras partes, hacia abajo (de kilo en kilo por debajo de 10; después, de 2,5 en 2,5)
export function kgPotencia(kg) {
  const k = Number(kg) * POTENCIA.parte;
  if (!(k > 0)) return null;
  const p = k < 10 ? 1 : 2.5;
  const r = Math.floor(k / p + 1e-9) * p;
  return r > 0 ? r : null;
}
// El primer ejercicio de pierna de la sesión que vale, con su peso: { id, nombre, kg } | null. molestias: { zonas abiertas };
// porPauta: { pauta: zona } de lo que carga hoy una molestia; lesiones: las del cuestionario ([{ zona, limita }])
export function potenciaDeSesion({ pautas = [], nombreDe = (e) => e.nombre, pesoDe = (e) => e.carga_sugerida_kg, porPauta = {}, lesiones = [] } = {}) {
  if ((lesiones || []).some((l) => ZONAS_PIERNA.includes(l?.zona) && Number(l?.limita ?? 1) > 0)) return null;
  if (Object.values(porPauta || {}).some((z) => ZONAS_PIERNA.includes(z))) return null;
  const e = (pautas || []).find((x) => Number(x.series) > 0 && esRapido(nombreDe(x)));
  return e ? { id: e.id, nombre: nombreDe(e), kg: kgPotencia(pesoDe(e)) } : null;
}
const coma = (n) => String(n).replace('.', ',');
export const TEXTOS_POTENCIA = {
  titulo: 'Antes, dos series rápidas',
  que: (x) => `${POTENCIA.series} × ${POTENCIA.reps} ${x?.kg ? `con unos ${coma(x.kg)} kg` : 'con unas dos terceras partes de tu peso'}.`,
  como: 'Sube todo lo rápido que puedas y baja despacio, en tres segundos. Tiene que resultarte ligero: si subes más lento, para. Minuto y medio de descanso y empiezas tus series de siempre.',
  por: 'La potencia es lo que se pierde antes con los años, y es lo que usas al levantarte de una silla o al tropezar.',
  hechas: 'Series rápidas, hechas', hoyNo: 'Hoy no',
};

// ---------- El equilibrio ----------
export const TURNO_SEG = 30;
export const TURNOS = 4;
export const SEGUIDAS = 2;               // dos sesiones seguidas sin tocar la pared: pasa a la postura siguiente
export const CLAVE_EQUILIBRIO = 'equilibrio:postura';
export const POSTURAS = [
  { id: 'juntos', nombre: 'Pies juntos', como: 'De pie, con los pies juntos y las manos cerca de la pared.' },
  { id: 'semi', nombre: 'Un pie algo delante', como: 'El talón de un pie, junto al dedo gordo del otro. Cambia de pie en cada turno.' },
  { id: 'tandem', nombre: 'Un pie justo delante del otro', como: 'El talón de uno, pegado a la punta del otro, como en una cuerda. Cambia de pie en cada turno.' },
  { id: 'una', nombre: 'A una pierna', como: 'Levanta un pie y aguanta. Cambia de pierna en cada turno.' },
];
export const AVISO_EQUILIBRIO = 'Junto a una pared o una encimera, para agarrarte si hace falta. Si te mareas, para y siéntate.';
export const tocaEquilibrio = (gustos = {}) => desde60(gustos);
// estado: { p: postura, n: sesiones seguidas sin tocar la pared, dia }; prueba: ¿aguantó 10 segundos a una pierna? (para empezar)
export function posturaDe(estado = null, prueba = null) {
  const p = Number(estado?.p);
  if (Number.isInteger(p) && p >= 0 && p < POSTURAS.length) return p;
  return prueba === true ? 2 : 0;
}
export function trasEquilibrio({ estado = null, prueba = null, toco = false, dia }) {
  const p = posturaDe(estado, prueba);
  if (toco) return { p, n: 0, dia };
  const n = (Number(estado?.n) || 0) + 1;
  return n >= SEGUIDAS && p < POSTURAS.length - 1 ? { p: p + 1, n: 0, dia, sube: true } : { p, n: Math.min(n, SEGUIDAS), dia };
}
