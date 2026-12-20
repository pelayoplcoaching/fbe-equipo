// (145, 20/12/2026) La comunidad, tanda B2 (tercera parte): retos de un protocolo y de vídeos de técnica, mensajes por el
// camino y clubes de hitos. Lo puro (sin base ni pantalla): lo usan la app, la demo y las pruebas.
import { lunesDe, sumarDias } from './fechas.js';

// ---------- Retos que cuentan otra cosa ----------
// Lo que se añade a «Qué cuenta» (con la 145)
export const MEDIDAS_145 = [['protocolo', 'Días de un protocolo'], ['tecnica', 'Vídeos de técnica']];
// Los protocolos que valen para un reto (como la restricción de la 145): luz, el móvil fuera, caminar y movilidad. Nada de
// alimentación, suplementos, alcohol ni estrés: eso no se comparte
// (sus nombres, los del catálogo de logica/protocolos.js: aquí copiados para no cargar el catálogo entero al abrir la app; la prueba
// comprueba que coinciden)
export const NOMBRES_PROTOCOLO_RETO = { 'luz-manana': 'Luz natural por la mañana', 'luz-tarde': 'Luz de día por la tarde', 'luz-baja': 'Luz baja por la noche',
  'movil-fuera': 'El móvil, fuera del dormitorio', caminar: 'Caminar cada día', movilidad: 'Diez minutos de movilidad' };
export const PROTOCOLOS_RETO = Object.keys(NOMBRES_PROTOCOLO_RETO);
export const nombreProtocolo = (id) => NOMBRES_PROTOCOLO_RETO[id] || id || '';
export const protocoloDeReto = (id) => PROTOCOLOS_RETO.includes(id);
// El texto del pie de un reto (lo que cuenta)
export function cuentaReto(r) {
  if (r?.medida === 'protocolo') return `Cuentan los días que cada uno marca «${nombreProtocolo(r.protocolo)}» en Protocolos. Del protocolo no se ve nada más.`;
  if (r?.medida === 'tecnica') return 'Cuentan los vídeos de técnica que cada uno manda a su coach entre esas fechas. Los vídeos no se ven: solo cuántos.';
  return '';
}
// Plantillas de un toque (con la 145)
export const PLANTILLAS_RETO_145 = [
  ['semana_tecnica', 'La semana de la técnica'],
  ['luz_14', '14 días de luz por la mañana'],
  ['caminar_7', '7 días caminando'],
];
export function plantillaReto145(clave, hoy) {
  const base = { descripcion: '', modo: 'individual', equipos: null };
  switch (clave) {
    case 'semana_tecnica': {
      const lunes = lunesDe(hoy);
      return { ...base, titulo: 'La semana de la técnica', descripcion: 'Esta semana, manda a tu coach al menos un vídeo de técnica.', desde: lunes, hasta: sumarDias(lunes, 6), objetivo: 1, medida: 'tecnica', protocolo: null };
    }
    case 'luz_14': return { ...base, titulo: '14 días de luz por la mañana', descripcion: 'Catorce días seguidos saliendo a la luz del día en la primera hora.', desde: hoy, hasta: sumarDias(hoy, 13), objetivo: 14, medida: 'protocolo', protocolo: 'luz-manana' };
    case 'caminar_7': return { ...base, titulo: '7 días caminando', descripcion: 'Una semana marcando «Caminar cada día».', desde: hoy, hasta: sumarDias(hoy, 6), objetivo: 7, medida: 'protocolo', protocolo: 'caminar' };
    default: return null;
  }
}
export const esPlantilla145 = (clave) => PLANTILLAS_RETO_145.some(([k]) => k === clave);

// ---------- Mensajes por el camino ----------
export const PUNTOS_MENSAJE = [25, 50, 75];
export const textoPunto = (p) => (Number(p) === 50 ? 'A mitad de camino' : `Al ${Number(p)} %`);
export const MAX_MENSAJE = 280;
// Los de un reto, en orden
export const mensajesDe = (lista, retoId) => (lista || []).filter((m) => m.reto_id === retoId).sort((a, b) => a.porcentaje - b.porcentaje);
// Lo que se ve de uno cerrado: que hay un mensaje esperando, nunca su texto
export const textoCerrado = (p) => `${textoPunto(p)}, un mensaje de tu coach`;

// ---------- Clubes de hitos ----------
export const TIPOS_CLUB = [['sesiones', 'Sesiones'], ['semanas', 'Semanas completas'], ['meses', 'Meses en el equipo'], ['propio', 'Lo dice cada uno']];
export const MAX_CLUBES = 12;
export const META_CLUB = { sesiones: 5000, semanas: 520, meses: 120 };
export const PLANTILLAS_CLUB = [
  { titulo: 'Primera dominada', tipo: 'propio', meta: null },
  { titulo: '100 sesiones', tipo: 'sesiones', meta: 100 },
  { titulo: '25 semanas completas', tipo: 'semanas', meta: 25 },
  { titulo: 'Un año en el equipo', tipo: 'meses', meta: 12 },
];
const plural = (n, uno, varios) => `${n} ${Number(n) === 1 ? uno : varios}`;
export function cifraClub(tipo, n) {
  if (tipo === 'sesiones') return plural(n, 'sesión', 'sesiones');
  if (tipo === 'semanas') return plural(n, 'semana completa', 'semanas completas');
  if (tipo === 'meses') return Number(n) === 12 ? 'un año' : Number(n) % 12 === 0 ? `${Number(n) / 12} años` : plural(n, 'mes', 'meses');
  return '';
}
// Cómo se entra
export function comoSeEntra(c) {
  if (!c) return '';
  if (c.tipo === 'propio') return 'Entra quien dice que lo ha conseguido.';
  if (c.tipo === 'meses') return `Entra solo quien lleva ${cifraClub('meses', c.meta)} en el equipo.`;
  return `Entra solo quien llega a ${cifraClub(c.tipo, c.meta)}.`;
}
// Lo que le falta a uno (en los que se llenan solos)
export function faltaClub(c) {
  if (!c || c.tipo === 'propio' || c.mi_valor == null) return '';
  if (c.mio) return 'Ya estás dentro.';
  const falta = Math.max(0, Number(c.meta) - Number(c.mi_valor));
  return c.tipo === 'meses' ? `Te ${falta === 1 ? 'falta' : 'faltan'} ${cifraClub('meses', falta)}.` : `Te ${falta === 1 ? 'falta' : 'faltan'} ${cifraClub(c.tipo, falta)}.`;
}
// «Ana L., Carlos V. y 3 más»
export function nombresClub(personas = [], max = 4) {
  const n = personas.map((x) => x.nombre).filter(Boolean);
  if (!n.length) return '';
  if (n.length <= max) return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
  return `${n.slice(0, max).join(', ')} y ${n.length - max} más`;
}
export const textoMiembrosClub = (n) => (Number(n) === 1 ? '1 persona' : `${Number(n) || 0} personas`);
