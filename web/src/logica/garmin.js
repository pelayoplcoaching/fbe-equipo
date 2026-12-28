// (28/12/2026, encargo de Pelayo) El reloj Garmin del atleta: sus carreras y sus entrenos de fuerza, en Garmin Connect. Aquí, solo
// lo que se enseña; el plan para el reloj está en carrera-reloj.js y fuerza-reloj.js, y quien habla con Garmin es la función
// «garmin» de Supabase (su código es privado: la documentación de Garmin es confidencial y este repositorio, público).
import { haceDias } from './integraciones.js';

// APAGADO hasta que estén la migración 161 y la función, y Pelayo lo pruebe con un atleta. En la demo, con «&garmin» en la dirección
export const GARMIN_ABIERTO = false;
export const saleGarmin = (modo, busca = '') => (modo === 'demo' ? new URLSearchParams(busca).has('garmin') : GARMIN_ABIERTO);

const n = (k, uno, varios) => (k === 1 ? `1 ${uno}` : `${k} ${varios}`);

// d: lo de garmin_mio(). → { tono, detalle } para su fila de Conexiones
export function filaGarmin(d) {
  if (!d?.conectado) return { tono: '', detalle: 'Tus carreras y tu fuerza, en el reloj' };
  if (d.estado === 'caducada') return { tono: 'aviso', detalle: 'Hay que volver a conectarlo' };
  if (d.estado === 'sin_permiso') return { tono: 'aviso', detalle: 'Falta un permiso en Garmin' };
  return { tono: 'ok', detalle: d.ultimo ? `Conectado · último envío ${haceDias(d.ultimo)}` : 'Conectado · aún no se ha mandado nada' };
}

// Lo que tiene ahora en Garmin, en una o dos frases
export function loQueTiene(d) {
  const k = d?.enviados || 0, sin = d?.sin_dia || 0;
  if (!k) return 'Ahora no hay ninguna sesión que mandar. En cuanto haya una semana preparada, sale sola.';
  const con = k - sin, xs = [];
  if (con > 0) xs.push(`${n(con, 'sesión', 'sesiones')} en tu calendario de Garmin Connect.`);
  if (sin > 0) xs.push(`${n(sin, 'sesión sin día', 'sesiones sin día')}: ${sin === 1 ? 'está' : 'están'} en «Entrenamientos». ${sin === 1 ? 'Ponle' : 'Ponles'} día en tu plan y ${sin === 1 ? 'pasa' : 'pasan'} al calendario.`);
  return xs.join(' ');
}

// Cómo le va a un atleta, para su coach (lo suyo de garmin_equipo())
export function garminDe(d) {
  if (!d) return null;
  if (d.estado === 'caducada') return 'Tiene que volver a conectarlo desde su perfil.';
  if (d.estado === 'sin_permiso') return 'Ha apagado el permiso de los entrenos en Garmin.';
  return d.ultimo ? `Conectado · último envío ${haceDias(d.ultimo)}.` : 'Conectado. Aún no se ha mandado nada.';
}
