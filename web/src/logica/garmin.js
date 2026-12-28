// (28/12/2026, encargo de Pelayo) El reloj Garmin del atleta: sus carreras y sus entrenos de fuerza, en Garmin Connect. Aquí, solo
// lo que se enseña; el plan para el reloj está en carrera-reloj.js y fuerza-reloj.js, y quien habla con Garmin es la función
// «garmin» de Supabase (su código es privado: la documentación de Garmin es confidencial y este repositorio, público).
import { haceDias } from './integraciones.js';

// A quién le sale lo dice la base (migración 161, garmin_abrir): a nadie, hasta que Pelayo lo abra a un atleta desde su Cuenta, y
// luego a todos. Sin la 161 no sale nada. En la demo, solo con «&garmin» en la dirección
export const saleGarmin = (modo, busca = '') => modo !== 'demo' || new URLSearchParams(busca).has('garmin');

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

// Para su coach: a quién le sale ahora. e: garmin_equipo(); nombre: (id) → su nombre
export function quienLoVe(e, nombre) {
  if (e?.para_todos) return 'Les sale a todos, en su perfil, en Conexiones.';
  const xs = (e?.prueba || []).map(nombre).filter(Boolean);
  if (!xs.length) return 'Ahora no le sale a nadie. Pruébalo primero con un atleta que tenga un Garmin.';
  return `Ahora solo le sale a ${xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`}, en su perfil, en Conexiones.`;
}

// Cómo le va a un atleta, para su coach (lo suyo de garmin_equipo().conectados)
export function garminDe(d) {
  if (!d) return null;
  if (d.estado === 'caducada') return 'Tiene que volver a conectarlo desde su perfil.';
  if (d.estado === 'sin_permiso') return 'Ha apagado el permiso de los entrenos en Garmin.';
  return d.ultimo ? `Conectado · último envío ${haceDias(d.ultimo)}.` : 'Conectado. Aún no se ha mandado nada.';
}
