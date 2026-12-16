// FBE Equipo · función «apple-compras» en un solo archivo (generado; no lo edites a mano).
// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: apple-compras → pega TODO este archivo →
// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama Apple, sin sesión; la de la app la comprueba ella).
// Secretos: APPLE_COMPRAS_CLAVE (el .p8), APPLE_COMPRAS_CLAVE_ID y APPLE_COMPRAS_EMISOR. Código: supabase/functions/apple-compras.
// supabase/functions/enviar-notificaciones/webpush.js
var te = new TextEncoder();
var CERO = new Uint8Array([0]);
var UNO = new Uint8Array([1]);
var MAX_MENSAJE = 4096 - 86 - 16 - 1;

// supabase/functions/enviar-notificaciones/envio.js
var RECORDATORIOS = /* @__PURE__ */ new Set(["sesion_hoy", "checkin", "habitos", "nutricion", "repaso", "suplementos"]);
var DE_UNA_EN_UNA = /* @__PURE__ */ new Set([...RECORDATORIOS, "descanso"]);
var ESPERA_MS = 1e4;
function claveServicio(env) {
  try {
    const k = JSON.parse(env.SUPABASE_SECRET_KEYS || "null");
    const v = k && (k.default || Object.values(k)[0]);
    if (v) return String(v);
  } catch {
  }
  return env.SUPABASE_SERVICE_ROLE_KEY || "";
}
function clienteBase(env, f = globalThis.fetch) {
  const clave = claveServicio(env);
  const cab = { apikey: clave, "Content-Type": "application/json" };
  if (clave.split(".").length === 3) cab.Authorization = `Bearer ${clave}`;
  const url = String(env.SUPABASE_URL).replace(/\/+$/, "");
  return {
    async rpc(nombre, args = {}) {
      const r = await f(`${url}/rest/v1/rpc/${nombre}`, { method: "POST", headers: cab, body: JSON.stringify(args), signal: AbortSignal.timeout(ESPERA_MS * 2) });
      const texto = await r.text();
      if (!r.ok) throw new Error(`${nombre}: HTTP ${r.status} ${texto.slice(0, 200)}`);
      return texto ? JSON.parse(texto) : null;
    },
    // ¿Es una sesión válida de la app? (la comprueba el servidor de autenticación de Supabase)
    async usuario(token) {
      const r = await f(`${url}/auth/v1/user`, { headers: { apikey: clave, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(ESPERA_MS) });
      return r.ok ? r.json() : null;
    }
  };
}

// web/src/logica/fechas.js
var pad = (n) => String(n).padStart(2, "0");
function aISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function desdeISO(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}
var fmtDiaMadrid = null;
var partesCon = (f, d) => {
  const p = {};
  for (const x of f.formatToParts(d)) p[x.type] = x.value;
  return p;
};
function fechaMadrid(instante = /* @__PURE__ */ new Date()) {
  const d = instante instanceof Date ? instante : new Date(instante);
  try {
    fmtDiaMadrid ||= new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const p = partesCon(fmtDiaMadrid, d);
    return `${p.year}-${p.month}-${p.day}`;
  } catch {
    return aISO(d);
  }
}
function sumarDias(iso, n) {
  const d = desdeISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}
function lunesDe(iso) {
  const d = desdeISO(iso);
  const dia = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dia);
  return aISO(d);
}

// web/src/logica/compras-apple.js
var BUNDLE_APP = "com.fuerzabasadaenevidencia.equipo";
var PRODUCTOS_APPLE = {
  "fbe.esencial.nutricion.mensual": { nivel: "nutricion", periodo: "mensual", meses: 1 },
  "fbe.esencial.nutricion.anual": { nivel: "nutricion", periodo: "anual", meses: 12 },
  "fbe.esencial.entrenamiento.mensual": { nivel: "entrenamiento", periodo: "mensual", meses: 1 },
  "fbe.esencial.entrenamiento.anual": { nivel: "entrenamiento", periodo: "anual", meses: 12 }
};
var IDS_APPLE = Object.keys(PRODUCTOS_APPLE);
var PRIMER_LUNES = "2027-01-11";
function lunesDeInicio(dia, minimo = PRIMER_LUNES) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia || ""))) return null;
  const siguiente = sumarDias(lunesDe(dia), 7);
  return siguiente < minimo ? minimo : siguiente;
}
function leerJws(jws) {
  const partes = String(jws || "").split(".");
  if (partes.length !== 3 || !partes[1]) return null;
  try {
    const b64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - b64.length % 4) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const x = JSON.parse(new TextDecoder().decode(bytes));
    return x && typeof x === "object" ? x : null;
  } catch {
    return null;
  }
}
var ESTADOS = { 1: "activa", 2: "caducada", 3: "reintentando", 4: "en_gracia", 5: "revocada" };
var estadoApple = (status) => ESTADOS[Number(status)] || null;
var conAcceso = (estado) => estado === "activa" || estado === "en_gracia";
function suscripcionDe(respuesta, originalId) {
  if (!respuesta || respuesta.bundleId !== BUNDLE_APP) return null;
  for (const g of respuesta.data || []) {
    for (const u of g.lastTransactions || []) {
      if (String(u.originalTransactionId) !== String(originalId)) continue;
      const t = leerJws(u.signedTransactionInfo) || {};
      const r = leerJws(u.signedRenewalInfo) || {};
      if (t.bundleId && t.bundleId !== BUNDLE_APP) return null;
      const estado = t.revocationDate ? "revocada" : estadoApple(u.status);
      const hasta = estado === "en_gracia" && Number.isFinite(r.gracePeriodExpiresDate) ? r.gracePeriodExpiresDate : t.expiresDate;
      return {
        original: String(u.originalTransactionId),
        transaccion: t.transactionId ? String(t.transactionId) : null,
        producto: t.productId || null,
        estado,
        caduca: Number.isFinite(hasta) ? new Date(hasta).toISOString() : null,
        renueva: r.autoRenewStatus === 1,
        cuenta: t.appAccountToken ? String(t.appAccountToken).toLowerCase() : null,
        entorno: respuesta.environment === "Sandbox" ? "Sandbox" : "Production"
      };
    }
  }
  return null;
}
var TIENDA = { produccion: "https://api.storekit.itunes.apple.com", sandbox: "https://api.storekit-sandbox.itunes.apple.com" };
var b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var texto64 = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
function pemABytes(pem) {
  const b = String(pem || "").replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}
var APPLE_ID = "https://appleid.apple.com";
async function firmaEntrar({ clave, claveId, equipo, ahora = Date.now(), sutil = globalThis.crypto.subtle }) {
  const k = await sutil.importKey("pkcs8", pemABytes(clave), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const iat = Math.floor(ahora / 1e3);
  const cabecera = texto64({ alg: "ES256", kid: claveId });
  const cuerpo = texto64({ iss: equipo, iat, exp: iat + 600, aud: APPLE_ID, sub: BUNDLE_APP });
  const firma = await sutil.sign({ name: "ECDSA", hash: "SHA-256" }, k, new TextEncoder().encode(`${cabecera}.${cuerpo}`));
  return `${cabecera}.${cuerpo}.${b64url(firma)}`;
}
var esSuAppleId = (sub, usuario) => !!sub && (usuario?.identities || []).some((i) => i?.provider === "apple" && String(i.identity_data?.sub || i.id || "") === String(sub));
async function firmaTienda({ clave, claveId, emisor, ahora = Date.now(), sutil = globalThis.crypto.subtle }) {
  const k = await sutil.importKey("pkcs8", pemABytes(clave), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const iat = Math.floor(ahora / 1e3);
  const cabecera = texto64({ alg: "ES256", kid: claveId, typ: "JWT" });
  const cuerpo = texto64({ iss: emisor, iat, exp: iat + 1200, aud: "appstoreconnect-v1", bid: BUNDLE_APP });
  const firma = await sutil.sign({ name: "ECDSA", hash: "SHA-256" }, k, new TextEncoder().encode(`${cabecera}.${cuerpo}`));
  return `${cabecera}.${cuerpo}.${b64url(firma)}`;
}

// supabase/functions/apple-compras/apple.js
var MAX_CUERPO = 64 * 1024;
var ESPERA_MS2 = 1e4;
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
var ID = /^[0-9]{1,30}$/;
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
async function preguntarApple(id, { env, f = globalThis.fetch, firma = null } = {}) {
  const token = firma || await firmaTienda({ clave: env.APPLE_COMPRAS_CLAVE, claveId: env.APPLE_COMPRAS_CLAVE_ID, emisor: env.APPLE_COMPRAS_EMISOR });
  for (const base of [TIENDA.produccion, TIENDA.sandbox]) {
    const r = await f(`${base}/inApps/v1/subscriptions/${id}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(ESPERA_MS2) });
    if (r.status === 404) continue;
    if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
    return r.json();
  }
  return null;
}
async function aplicar(base, sus, usuario, aviso) {
  if (!sus || !PRODUCTOS_APPLE[sus.producto] || !sus.estado) return { ok: false, error: "compra" };
  return base.rpc("apple_aplicar", {
    p_usuario: usuario,
    p_original: sus.original,
    p_producto: sus.producto,
    p_estado: sus.estado,
    p_caduca: sus.caduca,
    p_renueva: sus.renueva,
    p_entorno: sus.entorno,
    p_transaccion: sus.transaccion,
    p_aviso: aviso || null,
    p_inicio: lunesDeInicio(fechaMadrid())
  });
}
var conEntrar = (env, firmaE) => !!firmaE || !!(env.APPLE_ENTRAR_CLAVE && env.APPLE_ENTRAR_CLAVE_ID && env.APPLE_EQUIPO);
var secretoEntrar = (env, firmaE) => firmaE || firmaEntrar({ clave: env.APPLE_ENTRAR_CLAVE, claveId: env.APPLE_ENTRAR_CLAVE_ID, equipo: env.APPLE_EQUIPO });
var formulario = (d) => new URLSearchParams(d).toString();
async function canjearCodigo(codigo, { env, f = globalThis.fetch, firmaE = null } = {}) {
  const r = await f(`${APPLE_ID}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formulario({ client_id: BUNDLE_APP, client_secret: await secretoEntrar(env, firmaE), code: codigo, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(ESPERA_MS2)
  });
  if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
  return r.json();
}
async function retirarPermiso(token, { env, f = globalThis.fetch, firmaE = null } = {}) {
  const r = await f(`${APPLE_ID}/auth/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formulario({ client_id: BUNDLE_APP, client_secret: await secretoEntrar(env, firmaE), token, token_type_hint: "refresh_token" }),
    signal: AbortSignal.timeout(ESPERA_MS2)
  });
  if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
  return true;
}
var sin134 = (e) => /apple_(guardar_token|token_de_solicitud|quitar_token)|PGRST202|42883/.test(String(e?.message || e));
async function atender(req, { env = {}, f = globalThis.fetch, firma = null, firmaE = null } = {}) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "metodo" }, 405);
  if (!env.SUPABASE_URL || !claveServicio(env)) return json({ ok: false, error: "config" }, 500);
  if (!firma && !(env.APPLE_COMPRAS_CLAVE && env.APPLE_COMPRAS_CLAVE_ID && env.APPLE_COMPRAS_EMISOR)) return json({ ok: false, error: "config_apple" }, 500);
  if (Number(req.headers.get("content-length") || 0) > MAX_CUERPO) return json({ ok: false, error: "tamano" }, 413);
  const crudo = await req.text();
  if (new TextEncoder().encode(crudo).length > MAX_CUERPO) return json({ ok: false, error: "tamano" }, 413);
  let cuerpo;
  try {
    cuerpo = JSON.parse(crudo || "{}");
  } catch {
    return json({ ok: false, error: "json" }, 400);
  }
  const base = clienteBase(env, f);
  const opts = { env, f, firma };
  try {
    if (typeof cuerpo?.signedPayload === "string") {
      const aviso = leerJws(cuerpo.signedPayload);
      if (!aviso) return json({ ok: false, error: "aviso" }, 400);
      if (aviso.notificationType === "TEST") return json({ ok: true, prueba: true });
      const datos = aviso.data || {};
      if (datos.bundleId && datos.bundleId !== BUNDLE_APP) return json({ ok: true, otra_app: true });
      const t = leerJws(datos.signedTransactionInfo);
      const original = t?.originalTransactionId != null ? String(t.originalTransactionId) : null;
      if (!original || !ID.test(original)) return json({ ok: true, sin_compra: true });
      const sus = suscripcionDe(await preguntarApple(original, opts), original);
      if (!sus) return json({ ok: true, desconocida: true });
      const usuario = sus.cuenta && UUID.test(sus.cuenta) ? sus.cuenta : await base.rpc("apple_cuenta_de", { p_original: original });
      if (!usuario) return json({ ok: true, sin_cuenta: true });
      const tipo = [aviso.notificationType, aviso.subtype].filter(Boolean).join("/");
      const r = await aplicar(base, sus, usuario, tipo);
      return json({ ok: true, aplicado: !!r?.ok });
    }
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const yo = token ? await base.usuario(token) : null;
    if (!yo?.id) return json({ ok: false, error: "sesion" }, 401);
    if (typeof cuerpo?.codigo === "string") {
      if (!conEntrar(env, firmaE)) return json({ ok: true, sin_config: true });
      const codigo = cuerpo.codigo.trim();
      if (!/^[A-Za-z0-9._-]{10,512}$/.test(codigo)) return json({ ok: false, error: "codigo" }, 422);
      const t = await canjearCodigo(codigo, { env, f, firmaE });
      const sub = leerJws(t?.id_token)?.sub;
      if (!t?.refresh_token || !esSuAppleId(sub, yo)) return json({ ok: false, error: "ajeno" }, 403);
      try {
        return json({ ok: true, guardado: await base.rpc("apple_guardar_token", { p_usuario: yo.id, p_token: t.refresh_token }) === true });
      } catch (e) {
        if (sin134(e)) return json({ ok: true, sin_config: true });
        throw e;
      }
    }
    if (typeof cuerpo?.revocar === "string") {
      if (!UUID.test(cuerpo.revocar)) return json({ ok: false, error: "solicitud" }, 422);
      if (!conEntrar(env, firmaE)) return json({ ok: true, sin_config: true });
      let d;
      try {
        d = await base.rpc("apple_token_de_solicitud", { p_coach: yo.id, p_solicitud: cuerpo.revocar });
      } catch (e) {
        if (sin134(e)) return json({ ok: true, sin_config: true });
        throw e;
      }
      if (!d?.token || !UUID.test(String(d.usuario || ""))) return json({ ok: true, sin_permiso: true });
      await retirarPermiso(d.token, { env, f, firmaE });
      await base.rpc("apple_quitar_token", { p_usuario: d.usuario });
      return json({ ok: true, retirado: true });
    }
    const lista = (Array.isArray(cuerpo?.jws) ? cuerpo.jws : [cuerpo?.jws]).filter((x) => typeof x === "string").slice(0, 8);
    if (!lista.length) return json({ ok: false, error: "compra" }, 422);
    let res = { ok: true, acceso: false };
    for (const jws of lista) {
      const t = leerJws(jws);
      const original = t?.originalTransactionId != null ? String(t.originalTransactionId) : null;
      if (!original || !ID.test(original)) continue;
      const sus = suscripcionDe(await preguntarApple(original, opts), original);
      if (!sus || sus.cuenta !== String(yo.id).toLowerCase()) {
        res = { ...res, ajena: true };
        continue;
      }
      const r = await aplicar(base, sus, yo.id, "app");
      if (r?.ok) {
        if (r.seguimiento || r.coach) res = { ...res, ...r.seguimiento ? { seguimiento: true } : { coach: true } };
        if (conAcceso(sus.estado)) res = { ...res, acceso: true, nivel: PRODUCTOS_APPLE[sus.producto].nivel, ...r.nueva ? { nueva: true } : {} };
      } else if (r?.error === "otra_cuenta") res = { ...res, ajena: true };
    }
    return json(res);
  } catch (e) {
    return json({ ok: false, error: "apple", detalle: String(e?.message || e).slice(0, 120) }, 502);
  }
}

// supabase/functions/apple-compras/index.ts
Deno.serve((req) => atender(req, { env: Deno.env.toObject() }));
