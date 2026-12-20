// (iPhone 1.0.9, 20/12/2026; migración 144) La firma del 💪 desde el aviso. El servidor que manda los avisos
// (enviar-notificaciones) pone en el aviso de una publicación un vale firmado con el secreto AVISOS_FIRMA: quién (p), qué
// publicación (o) y hasta cuándo vale (e, segundos desde 1970). El iPhone lo devuelve tal cual a la función «animar-aviso», que
// comprueba la firma antes de poner el 💪. Este archivo va igual en las dos funciones (enviar-notificaciones y animar-aviso: la
// prueba test/animar-aviso.test.mjs comprueba que son iguales), para que cada una se despliegue sola.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const VALE_DIAS = 7;

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(secreto, texto) {
  const clave = await globalThis.crypto.subtle.importKey('raw', new TextEncoder().encode(String(secreto)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await globalThis.crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(texto)));
}

// El vale: «p.o.e.firma» (o null si falta algo o el secreto es corto)
export async function firmarAnimar(secreto, perfil, post, ahora = Date.now()) {
  if (String(secreto || '').length < 16 || !UUID.test(String(perfil)) || !UUID.test(String(post))) return null;
  const e = Math.floor(ahora / 1000) + VALE_DIAS * 86400;
  const base = `${String(perfil).toLowerCase()}.${String(post).toLowerCase()}.${e}`;
  return `${base}.${await hmac(secreto, base)}`;
}

// ¿Vale? → { perfil, post } o null (mal formado, caducado o con otra firma). La comparación, sin atajos
export async function comprobarAnimar(secreto, vale, ahora = Date.now()) {
  if (String(secreto || '').length < 16) return null;
  const m = /^([0-9a-f-]{36})\.([0-9a-f-]{36})\.(\d{9,11})\.([A-Za-z0-9_-]{43})$/.exec(String(vale || ''));
  if (!m || !UUID.test(m[1]) || !UUID.test(m[2]) || Number(m[3]) * 1000 < ahora) return null;
  const esperada = await hmac(secreto, `${m[1]}.${m[2]}.${m[3]}`);
  let d = esperada.length ^ m[4].length;
  for (let i = 0; i < Math.max(esperada.length, m[4].length); i++) d |= (esperada.charCodeAt(i) || 0) ^ (m[4].charCodeAt(i) || 0);
  return d === 0 ? { perfil: m[1], post: m[2] } : null;
}

// (mensajes con la app oficial, migración 153) El vale de un mensaje del chat: quién recibe el aviso (p), de qué conversación
// (a, el atleta; «-» si no se sabe: el atleta que lo recibe) y qué mensaje (m; «-» si no se sabe: el último de la otra parte),
// hasta cuándo (e). Con él, desde el aviso: responder, reaccionar, marcar como leído y descargar lo que dice el mensaje (si
// esa persona lo ha encendido en su iPhone). La llave de un móvil (para compartir o escribir con Siri sin abrir la app) es el
// mismo vale sin mensaje y con 30 días.
export const VALE_MENSAJE_DIAS = 7;
export const LLAVE_DIAS = 30;
const UUID_O = (x) => x === '-' || UUID.test(String(x));
export async function firmarMensaje(secreto, perfil, atleta = null, comentario = null, ahora = Date.now(), dias = VALE_MENSAJE_DIAS) {
  const a = atleta ? String(atleta).toLowerCase() : '-', m = comentario ? String(comentario).toLowerCase() : '-';
  if (String(secreto || '').length < 16 || !UUID.test(String(perfil)) || !UUID_O(a) || !UUID_O(m)) return null;
  const e = Math.floor(ahora / 1000) + dias * 86400;
  const base = `m.${String(perfil).toLowerCase()}.${a}.${m}.${e}`;
  return `${base}.${await hmac(secreto, base)}`;
}
// ¿Vale? → { perfil, atleta (o null), comentario (o null) } o null
export async function comprobarMensaje(secreto, vale, ahora = Date.now()) {
  if (String(secreto || '').length < 16) return null;
  const m = /^m\.([0-9a-f-]{36})\.([0-9a-f-]{36}|-)\.([0-9a-f-]{36}|-)\.(\d{9,11})\.([A-Za-z0-9_-]{43})$/.exec(String(vale || ''));
  if (!m || !UUID.test(m[1]) || !UUID_O(m[2]) || !UUID_O(m[3]) || Number(m[4]) * 1000 < ahora) return null;
  const esperada = await hmac(secreto, `m.${m[1]}.${m[2]}.${m[3]}.${m[4]}`);
  let d = esperada.length ^ m[5].length;
  for (let i = 0; i < Math.max(esperada.length, m[5].length); i++) d |= (esperada.charCodeAt(i) || 0) ^ (m[5].charCodeAt(i) || 0);
  return d === 0 ? { perfil: m[1], atleta: m[2] === '-' ? null : m[2], comentario: m[3] === '-' ? null : m[3] } : null;
}
