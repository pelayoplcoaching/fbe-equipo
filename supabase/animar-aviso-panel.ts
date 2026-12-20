// FBE Equipo · función «animar-aviso» en un solo archivo (generado; no lo edites a mano).
// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: animar-aviso → pega TODO este archivo →
// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama el iPhone desde un aviso, sin sesión; vale la firma del vale).
// Secreto: AVISOS_FIRMA, el mismo que usa «enviar-notificaciones» (una frase larga, 16 letras o más). Necesita la migración 144.
// Código: supabase/functions/animar-aviso.
// supabase/functions/animar-aviso/animar-firma.js
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(secreto, texto) {
  const clave = await globalThis.crypto.subtle.importKey("raw", new TextEncoder().encode(String(secreto)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await globalThis.crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(texto)));
}
async function comprobarAnimar(secreto, vale, ahora = Date.now()) {
  if (String(secreto || "").length < 16) return null;
  const m = /^([0-9a-f-]{36})\.([0-9a-f-]{36})\.(\d{9,11})\.([A-Za-z0-9_-]{43})$/.exec(String(vale || ""));
  if (!m || !UUID.test(m[1]) || !UUID.test(m[2]) || Number(m[3]) * 1e3 < ahora) return null;
  const esperada = await hmac(secreto, `${m[1]}.${m[2]}.${m[3]}`);
  let d = esperada.length ^ m[4].length;
  for (let i = 0; i < Math.max(esperada.length, m[4].length); i++) d |= (esperada.charCodeAt(i) || 0) ^ (m[4].charCodeAt(i) || 0);
  return d === 0 ? { perfil: m[1], post: m[2] } : null;
}

// supabase/functions/animar-aviso/animar.js
var json = (datos, estado) => new Response(JSON.stringify(datos), { status: estado, headers: { "Content-Type": "application/json" } });
function claveServicio(env) {
  try {
    const k = JSON.parse(env.SUPABASE_SECRET_KEYS || "null");
    const v = k && (k.default || Object.values(k)[0]);
    if (v) return String(v);
  } catch {
  }
  return env.SUPABASE_SERVICE_ROLE_KEY || "";
}
async function atender(req, { env = {}, fetch: f = globalThis.fetch, ahora = Date.now } = {}) {
  if (req.method !== "POST") return json({ error: "Solo POST" }, 405);
  const secreto = String(env.AVISOS_FIRMA || "");
  if (secreto.length < 16) return json({ error: "Falta AVISOS_FIRMA en los secretos de la función" }, 500);
  let cuerpo = null;
  try {
    cuerpo = await req.json();
  } catch {
    return json({ error: "Cuerpo no válido" }, 400);
  }
  const ok = await comprobarAnimar(secreto, cuerpo?.vale, ahora());
  if (!ok) return json({ error: "Vale no válido o caducado" }, 403);
  const clave = claveServicio(env);
  if (!clave || !env.SUPABASE_URL) return json({ error: "Falta la configuración de Supabase" }, 500);
  const cab = { apikey: clave, "Content-Type": "application/json" };
  if (clave.split(".").length === 3) cab.Authorization = `Bearer ${clave}`;
  const r = await f(`${String(env.SUPABASE_URL).replace(/\/+$/, "")}/rest/v1/rpc/comunidad_reaccion_desde_aviso`, {
    method: "POST",
    headers: cab,
    body: JSON.stringify({ p_perfil: ok.perfil, p_post: ok.post }),
    signal: AbortSignal.timeout(15e3)
  });
  if (!r.ok) return json({ error: `La base no ha podido (${r.status})` }, 502);
  return json({ resultado: await r.json().catch(() => null) }, 200);
}

// supabase/functions/animar-aviso/index.ts
Deno.serve((req) => atender(req, { env: Deno.env.toObject() }));
