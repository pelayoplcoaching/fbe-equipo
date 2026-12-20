// (149, 20/12/2026) La comunidad, tanda B2 (séptima parte): compromisos públicos y «Sé de esto». Lo puro (sin base ni
// pantalla): lo usan la app, la demo y las pruebas.
import { hablaDeCuerpo } from './comunidad-1219.js';
import { sumarDias, diasEntre } from './fechas.js';

// ---------- Compromisos públicos ----------
export const MAX_COMPROMISO = 120;
export const MAX_ABIERTOS = 2;
export const DIAS_MAX_COMPROMISO = 183;
// Además del aviso del muro (que mira lo ya hecho: «he bajado 3 kilos»), una meta habla en infinitivo: «perder 5 kilos»,
// «bajar de peso» (lo mismo que comprueba la base, fbe_privado.comunidad_de_cuerpo)
const META_DE_CUERPO = /(\b(perder|bajar|pesar)\s+(ya\s+|casi\s+|unos\s+|otros\s+)?\d+([.,]\d+)?\s?(kg|kilos?)\b|\b(subir|ganar|coger|bajar|perder) (de )?peso\b)/;
export const compromisoDeCuerpo = (t) => hablaDeCuerpo(t) || META_DE_CUERPO.test(String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
// ¿Vale? → '' o el porqué (lo mismo que comprueba la base)
export function problemaCompromiso(texto, fecha, hoy) {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (t.length < 3 || t.length > MAX_COMPROMISO) return `Tu compromiso, en una línea: entre 3 y ${MAX_COMPROMISO} letras`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || '')) || fecha <= hoy || fecha > sumarDias(hoy, DIAS_MAX_COMPROMISO)) return 'Una fecha de mañana a seis meses';
  if (compromisoDeCuerpo(t)) return 'Nada de peso corporal ni de calorías: eso, con tu coach';
  return '';
}
// Lo que se dice de la fecha: «antes del 31 ene» / «hoy es el día» / «pasó el 3 ene»
export function textoFecha(c, hoy, fmt = (d) => d) {
  if (c?.cumplido_en) return 'Cumplido';
  const d = diasEntre(hoy, c?.fecha);
  if (d == null) return '';
  if (d > 0) return `Para el ${fmt(c.fecha)}`;
  if (d === 0) return 'Hoy es el día';
  return `Era para el ${fmt(c.fecha)}`;
}
export const textoAnimos = (n = 0) => (!n ? '' : n === 1 ? '1 ánimo' : `${n} ánimos`);
// Los míos abiertos (para no dejar poner un tercero)
export const abiertosMios = (lista = [], hoy) => lista.filter((c) => c.mio && !c.cumplido_en && c.fecha >= hoy).length;

// ---------- «Sé de esto» ----------
// La lista cerrada (igual que la restricción de la 149): nada de salud
export const TEMAS_SE_DE = [
  ['dominadas', 'Dominadas'], ['sentadilla', 'Sentadilla'], ['peso-muerto', 'Peso muerto'], ['press', 'Press de banca'],
  ['tapers', 'Preparar táperes'], ['turnos', 'Entrenar con turnos'], ['casa', 'Entrenar en casa'], ['viaje', 'Entrenar de viaje'],
  ['madrugar', 'Entrenar temprano'], ['volver', 'Volver tras un parón'], ['correr', 'Empezar a correr'], ['constancia', 'No saltarse sesiones'],
];
export const MAX_SE_DE = 3;
const NOMBRE_TEMA = Object.fromEntries(TEMAS_SE_DE);
export const nombreTema = (k) => NOMBRE_TEMA[k] || k;
export const textoSeDe = (temas = []) => temas.map(nombreTema).join(', ');
// Quién sabe de qué: [{ tema, nombre, personas: [nombre…] }] (solo los temas con alguien), en el orden de la lista
export function porTema(filas = []) {
  return TEMAS_SE_DE.map(([k, n]) => ({ tema: k, nombre: n, personas: filas.filter((f) => (f.temas || []).includes(k)).map((f) => (f.yo ? 'Tú' : f.nombre)) }))
    .filter((x) => x.personas.length);
}
