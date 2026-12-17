// (18/12/2026) Si una pauta es de carrera y el semáforo de antes de entrenar, aparte de Carrera.jsx: la tarjeta del cardio de
// Hoy pregunta lo primero y así la carrera (sus pantallas) no se carga al abrir la app. Carrera.jsx los reexporta.
import { hoyISO, sumarDias } from '../../logica/fechas.js';

// ¿Es una pauta de carrera con estructura (tipo, zona o partes)?
export const pautaDeCarrera = (p) => !!p && p.modalidad === 'carrera' && !!(p.tipo || p.zona || (Array.isArray(p.partes) && p.partes.length));

// ---------- el semáforo, en este móvil hasta que termina la sesión (y entonces va con lo que apunta) ----------
// Se guarda con el día: vale ese día y el siguiente; después (o al cerrar la sesión de la app) se olvida
const CLAVE_SEMAFORO = (id) => `fbe-semaforo-${id}`;
export function leerSemaforo(sesionId) {
  try {
    const [v, dia] = String(localStorage.getItem(CLAVE_SEMAFORO(sesionId)) || '').split('|');
    if (!['verde', 'ambar', 'rojo'].includes(v) || !dia || dia < sumarDias(hoyISO(), -1)) { localStorage.removeItem(CLAVE_SEMAFORO(sesionId)); return null; }
    return v;
  } catch { return null; }
}
export function guardarSemaforo(sesionId, v) {
  try { if (v) localStorage.setItem(CLAVE_SEMAFORO(sesionId), `${v}|${hoyISO()}`); else localStorage.removeItem(CLAVE_SEMAFORO(sesionId)); } catch { /* sin almacenamiento: solo en pantalla */ }
}
export function olvidarSemaforo(sesionId) { guardarSemaforo(sesionId, null); }
