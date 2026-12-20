// (iPhone 1.0.9, 20/12/2026; migración 144) La función «animar-aviso»: el botón «💪» de un aviso del iPhone. Recibe el vale que
// el servidor puso en el aviso ({ vale }), comprueba su firma (animar-firma.js) y pone el 💪 con la clave de servicio
// (comunidad_reaccion_desde_aviso, que aplica las mismas reglas que la app). No lleva sesión: lo que manda es el vale.
// Se despliega sin verificación de JWT (--no-verify-jwt). Prueba: test/animar-aviso.test.mjs
import { comprobarAnimar } from './animar-firma.js';

const json = (datos, estado) => new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json' } });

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
  if (req.method !== 'POST') return json({ error: 'Solo POST' }, 405);
  const secreto = String(env.AVISOS_FIRMA || '');
  if (secreto.length < 16) return json({ error: 'Falta AVISOS_FIRMA en los secretos de la función' }, 500);
  let cuerpo = null;
  try { cuerpo = await req.json(); } catch { return json({ error: 'Cuerpo no válido' }, 400); }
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
