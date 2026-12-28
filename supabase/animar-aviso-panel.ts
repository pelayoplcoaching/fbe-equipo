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
var VALE_MENSAJE_DIAS = 7;
var LLAVE_DIAS = 30;
var UUID_O = (x) => x === "-" || UUID.test(String(x));
async function firmarMensaje(secreto, perfil, atleta = null, comentario = null, ahora = Date.now(), dias = VALE_MENSAJE_DIAS) {
  const a = atleta ? String(atleta).toLowerCase() : "-", m = comentario ? String(comentario).toLowerCase() : "-";
  if (String(secreto || "").length < 16 || !UUID.test(String(perfil)) || !UUID_O(a) || !UUID_O(m)) return null;
  const e = Math.floor(ahora / 1e3) + dias * 86400;
  const base = `m.${String(perfil).toLowerCase()}.${a}.${m}.${e}`;
  return `${base}.${await hmac(secreto, base)}`;
}
async function comprobarMensaje(secreto, vale, ahora = Date.now()) {
  if (String(secreto || "").length < 16) return null;
  const m = /^m\.([0-9a-f-]{36})\.([0-9a-f-]{36}|-)\.([0-9a-f-]{36}|-)\.(\d{9,11})\.([A-Za-z0-9_-]{43})$/.exec(String(vale || ""));
  if (!m || !UUID.test(m[1]) || !UUID_O(m[2]) || !UUID_O(m[3]) || Number(m[4]) * 1e3 < ahora) return null;
  const esperada = await hmac(secreto, `m.${m[1]}.${m[2]}.${m[3]}.${m[4]}`);
  let d = esperada.length ^ m[5].length;
  for (let i = 0; i < Math.max(esperada.length, m[5].length); i++) d |= (esperada.charCodeAt(i) || 0) ^ (m[5].charCodeAt(i) || 0);
  return d === 0 ? { perfil: m[1], atleta: m[2] === "-" ? null : m[2], comentario: m[3] === "-" ? null : m[3] } : null;
}

// supabase/functions/animar-aviso/animar.js
var CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region", "Access-Control-Allow-Methods": "POST, OPTIONS" };
var json = (datos, estado) => new Response(JSON.stringify(datos), { status: estado, headers: { "Content-Type": "application/json", ...CORS } });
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
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "Solo POST" }, 405);
  const secreto = String(env.AVISOS_FIRMA || "");
  if (secreto.length < 16) return json({ error: "Falta AVISOS_FIRMA en los secretos de la función" }, 500);
  let cuerpo = null;
  try {
    cuerpo = await req.json();
  } catch {
    return json({ error: "Cuerpo no válido" }, 400);
  }
  if (cuerpo?.vale_m || cuerpo?.accion === "llave") return mensaje(req, cuerpo, { env, f, secreto, ahora });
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
var ACCIONES = /* @__PURE__ */ new Set(["responder", "reaccion", "leido", "contenido"]);
var UUIDV = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function mensaje(req, cuerpo, { env, f, secreto, ahora }) {
  const clave = claveServicio(env);
  if (!clave || !env.SUPABASE_URL) return json({ error: "Falta la configuración de Supabase" }, 500);
  const base = String(env.SUPABASE_URL).replace(/\/+$/, "");
  const cab = { apikey: clave, "Content-Type": "application/json" };
  if (clave.split(".").length === 3) cab.Authorization = `Bearer ${clave}`;
  if (cuerpo.accion === "llave") {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (token.split(".").length !== 3) return json({ error: "No autorizado" }, 401);
    const u = await f(`${base}/auth/v1/user`, { headers: { apikey: clave, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(1e4) }).catch(() => null);
    const usuario = u?.ok ? await u.json().catch(() => null) : null;
    if (!UUIDV.test(String(usuario?.id || ""))) return json({ error: "No autorizado" }, 401);
    const atleta = UUIDV.test(String(cuerpo.atleta || "")) ? String(cuerpo.atleta) : null;
    const vale = await firmarMensaje(secreto, usuario.id, atleta, null, ahora(), LLAVE_DIAS);
    return vale ? json({ llave: vale, dias: LLAVE_DIAS, url: `${base}/functions/v1/animar-aviso` }, 200) : json({ error: "No se ha podido" }, 500);
  }
  const ok = await comprobarMensaje(secreto, cuerpo.vale_m, ahora());
  if (!ok) return json({ error: "Vale no válido o caducado" }, 403);
  const accion = String(cuerpo.accion || "");
  if (!ACCIONES.has(accion)) return json({ error: "Acción no válida" }, 400);
  const args = {
    p_perfil: ok.perfil,
    p_atleta: ok.atleta,
    p_comentario: ok.comentario,
    p_accion: accion,
    p_texto: accion === "responder" ? String(cuerpo.texto ?? "").slice(0, 4e3) : null,
    p_emoji: accion === "reaccion" ? String(cuerpo.emoji ?? "").slice(0, 16) : null,
    p_cliente: UUIDV.test(String(cuerpo.cliente || "")) ? String(cuerpo.cliente) : null
  };
  const r = await f(`${base}/rest/v1/rpc/mensaje_desde_aviso`, { method: "POST", headers: cab, body: JSON.stringify(args), signal: AbortSignal.timeout(15e3) });
  if (!r.ok) {
    const t = await r.json().catch(() => null);
    return json({ error: String(t?.message || `La base no ha podido (${r.status})`).slice(0, 200) }, r.status === 400 ? 400 : 502);
  }
  const res = await r.json().catch(() => null);
  if (accion !== "contenido" || !res?.ruta) return json({ resultado: res }, 200);
  const bucket = res.medio === "audio" ? "voz" : "archivos";
  const ruta = String(res.miniatura || res.ruta).split("/").map(encodeURIComponent).join("/");
  const s = await f(`${base}/storage/v1/object/sign/${bucket}/${ruta}`, { method: "POST", headers: cab, body: JSON.stringify({ expiresIn: 300 }), signal: AbortSignal.timeout(1e4) }).catch(() => null);
  const firmada = s?.ok ? (await s.json().catch(() => null))?.signedURL : null;
  const { ruta: _r, miniatura: _m, ...resto } = res;
  return json({ resultado: { ...resto, url: firmada ? `${base}/storage/v1${firmada}` : null } }, 200);
}

// supabase/functions/animar-aviso/index.ts
Deno.serve((req) => atender(req, { env: Deno.env.toObject() }));
