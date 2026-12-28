// (iPhone 1.0.9, 20/12/2026; migración 144) La función «animar-aviso»: el botón «💪» de un aviso del iPhone. Recibe el vale que
// el servidor puso en el aviso ({ vale }), comprueba su firma (animar-firma.js) y pone el 💪 con la clave de servicio
// (comunidad_reaccion_desde_aviso, que aplica las mismas reglas que la app). No lleva sesión: lo que manda es el vale.
// Se despliega sin verificación de JWT (--no-verify-jwt). Prueba: test/animar-aviso.test.mjs
// (mensajes con la app oficial, migración 153) Y lo del chat desde el aviso: { vale_m, accion: 'responder' | 'reaccion' | 'leido' |
// 'contenido', texto?, emoji?, cliente? } con el vale de ese mensaje (mensaje_desde_aviso aplica las reglas); 'contenido' devuelve
// lo que dice el mensaje y, si es una foto o una nota de voz, un enlace que dura 5 minutos. Y { accion: 'llave' } con la sesión
// de la app (Authorization): la llave de ese móvil para compartir o escribir con Siri sin abrir la app (30 días).
import { comprobarAnimar, comprobarMensaje, firmarMensaje, LLAVE_DIAS } from './animar-firma.js';

// (28/12/2026) La llave la pide la app desde su navegador interno, que antes pregunta (OPTIONS) si puede llamar. Sin esto el
// navegador cortaba la petición y ningún iPhone tenía su llave. Vale para cualquier página: lo que manda es la sesión o el vale.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (datos, estado) => new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json', ...CORS } });

// La clave de servicio (como enviar-notificaciones/envio.js): con las claves nuevas, en SUPABASE_SECRET_KEYS; con las antiguas,
// en SUPABASE_SERVICE_ROLE_KEY
function claveServicio(env) {
  try {
    const k = JSON.parse(env.SUPABASE_SECRET_KEYS || 'null');
    const v = k && (k.default || Object.values(k)[0]);
    if (v) return String(v);
  } catch { /* no es JSON: se usa la antigua */ }
  return env.SUPABASE_SERVICE_ROLE_KEY || '';
}

export async function atender(req, { env = {}, fetch: f = globalThis.fetch, ahora = Date.now } = {}) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Solo POST' }, 405);
  const secreto = String(env.AVISOS_FIRMA || '');
  if (secreto.length < 16) return json({ error: 'Falta AVISOS_FIRMA en los secretos de la función' }, 500);
  let cuerpo = null;
  try { cuerpo = await req.json(); } catch { return json({ error: 'Cuerpo no válido' }, 400); }
  if (cuerpo?.vale_m || cuerpo?.accion === 'llave') return mensaje(req, cuerpo, { env, f, secreto, ahora });
  const ok = await comprobarAnimar(secreto, cuerpo?.vale, ahora());
  if (!ok) return json({ error: 'Vale no válido o caducado' }, 403);
  const clave = claveServicio(env);
  if (!clave || !env.SUPABASE_URL) return json({ error: 'Falta la configuración de Supabase' }, 500);
  const cab = { apikey: clave, 'Content-Type': 'application/json' };
  if (clave.split('.').length === 3) cab.Authorization = `Bearer ${clave}`;
  const r = await f(`${String(env.SUPABASE_URL).replace(/\/+$/, '')}/rest/v1/rpc/comunidad_reaccion_desde_aviso`, {
    method: 'POST', headers: cab, body: JSON.stringify({ p_perfil: ok.perfil, p_post: ok.post }), signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) return json({ error: `La base no ha podido (${r.status})` }, 502);
  return json({ resultado: await r.json().catch(() => null) }, 200);
}

// ---------------------------------------------------------------- (153) el chat desde el aviso
const ACCIONES = new Set(['responder', 'reaccion', 'leido', 'contenido']);
const UUIDV = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function mensaje(req, cuerpo, { env, f, secreto, ahora }) {
  const clave = claveServicio(env);
  if (!clave || !env.SUPABASE_URL) return json({ error: 'Falta la configuración de Supabase' }, 500);
  const base = String(env.SUPABASE_URL).replace(/\/+$/, '');
  const cab = { apikey: clave, 'Content-Type': 'application/json' };
  if (clave.split('.').length === 3) cab.Authorization = `Bearer ${clave}`;
  // La llave del móvil: con la sesión de la app (la de esa persona), un vale de 30 días sin mensaje
  if (cuerpo.accion === 'llave') {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (token.split('.').length !== 3) return json({ error: 'No autorizado' }, 401);
    const u = await f(`${base}/auth/v1/user`, { headers: { apikey: clave, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000) }).catch(() => null);
    const usuario = u?.ok ? await u.json().catch(() => null) : null;
    if (!UUIDV.test(String(usuario?.id || ''))) return json({ error: 'No autorizado' }, 401);
    const atleta = UUIDV.test(String(cuerpo.atleta || '')) ? String(cuerpo.atleta) : null;
    const vale = await firmarMensaje(secreto, usuario.id, atleta, null, ahora(), LLAVE_DIAS);
    return vale ? json({ llave: vale, dias: LLAVE_DIAS, url: `${base}/functions/v1/animar-aviso` }, 200) : json({ error: 'No se ha podido' }, 500);
  }
  const ok = await comprobarMensaje(secreto, cuerpo.vale_m, ahora());
  if (!ok) return json({ error: 'Vale no válido o caducado' }, 403);
  const accion = String(cuerpo.accion || '');
  if (!ACCIONES.has(accion)) return json({ error: 'Acción no válida' }, 400);
  const args = {
    p_perfil: ok.perfil, p_atleta: ok.atleta, p_comentario: ok.comentario, p_accion: accion,
    p_texto: accion === 'responder' ? String(cuerpo.texto ?? '').slice(0, 4000) : null,
    p_emoji: accion === 'reaccion' ? String(cuerpo.emoji ?? '').slice(0, 16) : null,
    p_cliente: UUIDV.test(String(cuerpo.cliente || '')) ? String(cuerpo.cliente) : null,
  };
  const r = await f(`${base}/rest/v1/rpc/mensaje_desde_aviso`, { method: 'POST', headers: cab, body: JSON.stringify(args), signal: AbortSignal.timeout(15000) });
  if (!r.ok) {
    const t = await r.json().catch(() => null);
    return json({ error: String(t?.message || `La base no ha podido (${r.status})`).slice(0, 200) }, r.status === 400 ? 400 : 502);
  }
  const res = await r.json().catch(() => null);
  if (accion !== 'contenido' || !res?.ruta) return json({ resultado: res }, 200);
  // Lo que dice el mensaje, con un enlace de 5 minutos a su foto o su nota de voz (el iPhone lo descarga y lo pone en el aviso)
  const bucket = res.medio === 'audio' ? 'voz' : 'archivos';
  const ruta = String(res.miniatura || res.ruta).split('/').map(encodeURIComponent).join('/');
  const s = await f(`${base}/storage/v1/object/sign/${bucket}/${ruta}`, { method: 'POST', headers: cab, body: JSON.stringify({ expiresIn: 300 }), signal: AbortSignal.timeout(10000) }).catch(() => null);
  const firmada = s?.ok ? (await s.json().catch(() => null))?.signedURL : null;
  const { ruta: _r, miniatura: _m, ...resto } = res;
  return json({ resultado: { ...resto, url: firmada ? `${base}/storage/v1${firmada}` : null } }, 200);
}
