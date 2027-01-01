// FBE Equipo · función «enviar-notificaciones» en un solo archivo (generado; no lo edites a mano).
// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: enviar-notificaciones →
// pega TODO este archivo → Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la función comprueba
// ella misma quién la llama). El código fuente está en supabase/functions/enviar-notificaciones.
// supabase/functions/enviar-notificaciones/webpush.js
var te = new TextEncoder();
var sutil = () => globalThis.crypto.subtle;
var ENDPOINT_VALIDO = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[!-~]+$/;
function b64url(bytes) {
  const b = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64url(s) {
  const t = String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  const bin = atob(t + "=".repeat((4 - t.length % 4) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function juntar(...partes) {
  const out = new Uint8Array(partes.reduce((t, p) => t + p.length, 0));
  let o = 0;
  for (const p of partes) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
var CERO = new Uint8Array([0]);
var UNO = new Uint8Array([1]);
async function hmac(clave, datos) {
  const k = await sutil().importKey("raw", clave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await sutil().sign("HMAC", k, datos));
}
async function hkdf(sal, ikm, info, largo) {
  const prk = await hmac(sal, ikm);
  return (await hmac(prk, juntar(info, UNO))).slice(0, largo);
}
var MAX_MENSAJE = 4096 - 86 - 16 - 1;
async function cifrar(mensaje, { p256dh, auth }, { sal = null, efimeras = null } = {}) {
  const uaPublica = deB64url(p256dh);
  const secreto = deB64url(auth);
  if (uaPublica.length !== 65 || uaPublica[0] !== 4 || secreto.length !== 16) throw new Error("Claves de la suscripción no válidas");
  const datos = typeof mensaje === "string" ? te.encode(mensaje) : new Uint8Array(mensaje);
  if (datos.length > MAX_MENSAJE) throw new Error("Mensaje demasiado largo para una notificación");
  const par = efimeras || await sutil().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublica = new Uint8Array(await sutil().exportKey("raw", par.publicKey));
  const uaClave = await sutil().importKey("raw", uaPublica, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const compartido = new Uint8Array(await sutil().deriveBits({ name: "ECDH", public: uaClave }, par.privateKey, 256));
  const ikm = await hkdf(secreto, compartido, juntar(te.encode("WebPush: info"), CERO, uaPublica, asPublica), 32);
  const s = sal || globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(s, ikm, juntar(te.encode("Content-Encoding: aes128gcm"), CERO), 16);
  const nonce = await hkdf(s, ikm, juntar(te.encode("Content-Encoding: nonce"), CERO), 12);
  const clave = await sutil().importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await sutil().encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, clave, juntar(datos, new Uint8Array([2]))));
  const cabecera = new Uint8Array(16 + 4 + 1 + 65);
  cabecera.set(s, 0);
  new DataView(cabecera.buffer).setUint32(16, 4096);
  cabecera[20] = 65;
  cabecera.set(asPublica, 21);
  return juntar(cabecera, cifrado);
}
async function cabeceraVapid(endpoint, { publica, privada, contacto }, ahora = Date.now()) {
  const pub = deB64url(publica);
  if (pub.length !== 65 || pub[0] !== 4 || deB64url(privada).length !== 32) throw new Error("Claves VAPID no válidas");
  if (!/^(mailto:|https:\/\/)/.test(contacto || "")) throw new Error("Falta el contacto de VAPID (mailto:… o https://…)");
  const cab = b64url(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64url(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1e3) + 12 * 3600, sub: contacto })));
  const jwk = { kty: "EC", crv: "P-256", x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), d: privada, ext: true };
  const clave = await sutil().importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = new Uint8Array(await sutil().sign({ name: "ECDSA", hash: "SHA-256" }, clave, te.encode(`${cab}.${cuerpo}`)));
  return `vapid t=${cab}.${cuerpo}.${b64url(firma)}, k=${publica}`;
}
async function comprobarVapid({ publica, privada }) {
  const pub = deB64url(publica);
  if (pub.length !== 65 || pub[0] !== 4 || deB64url(privada).length !== 32) throw new Error("Claves VAPID no válidas");
  const jwk = { kty: "EC", crv: "P-256", x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), d: privada, ext: true };
  const priv = await sutil().importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const verif = await sutil().importKey("raw", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const datos = te.encode("fbe");
  const firma = await sutil().sign({ name: "ECDSA", hash: "SHA-256" }, priv, datos);
  if (!await sutil().verify({ name: "ECDSA", hash: "SHA-256" }, verif, firma, datos)) {
    throw new Error("VAPID_PUBLICA y VAPID_PRIVADA no son pareja: vuelve a ponerlas con lo que dio «npm run claves-push»");
  }
}
var temaPush = (t) => t && String(t).length % 4 === 1 ? `${t}AAA` : t ? String(t) : null;
async function enviarPush(sub, mensaje, vapid, { ttl = 86400, urgencia = "normal", tema = null, fetch: f = globalThis.fetch, espera = 1e4 } = {}) {
  let cuerpo, autorizacion;
  try {
    if (!ENDPOINT_VALIDO.test(sub.endpoint || "")) throw new Error("Dirección de push no permitida");
    cuerpo = await cifrar(mensaje, sub);
    autorizacion = await cabeceraVapid(sub.endpoint, vapid);
  } catch (e) {
    e.local = true;
    throw e;
  }
  const cabeceras = {
    "Content-Encoding": "aes128gcm",
    "Content-Type": "application/octet-stream",
    TTL: String(Math.max(0, Math.round(ttl))),
    Urgency: urgencia,
    Authorization: autorizacion
  };
  if (tema) cabeceras.Topic = temaPush(tema);
  const r = await f(sub.endpoint, { method: "POST", headers: cabeceras, body: cuerpo, redirect: "error", signal: AbortSignal.timeout(espera) });
  const ok = r.status >= 200 && r.status < 300;
  const texto = ok ? "" : (await r.text().catch(() => "")).slice(0, 120);
  if (ok) await r.body?.cancel?.().catch(() => {
  });
  const ra = Number(r.headers?.get?.("retry-after"));
  return { estado: r.status, ok, texto, esperar: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) : 0 };
}

// supabase/functions/enviar-notificaciones/animar-firma.js
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var VALE_DIAS = 7;
var b64url2 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac2(secreto, texto) {
  const clave = await globalThis.crypto.subtle.importKey("raw", new TextEncoder().encode(String(secreto)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url2(await globalThis.crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(texto)));
}
async function firmarAnimar(secreto, perfil, post, ahora = Date.now()) {
  if (String(secreto || "").length < 16 || !UUID.test(String(perfil)) || !UUID.test(String(post))) return null;
  const e = Math.floor(ahora / 1e3) + VALE_DIAS * 86400;
  const base = `${String(perfil).toLowerCase()}.${String(post).toLowerCase()}.${e}`;
  return `${base}.${await hmac2(secreto, base)}`;
}
var VALE_MENSAJE_DIAS = 7;
var UUID_O = (x) => x === "-" || UUID.test(String(x));
async function firmarMensaje(secreto, perfil, atleta = null, comentario = null, ahora = Date.now(), dias = VALE_MENSAJE_DIAS) {
  const a = atleta ? String(atleta).toLowerCase() : "-", m = comentario ? String(comentario).toLowerCase() : "-";
  if (String(secreto || "").length < 16 || !UUID.test(String(perfil)) || !UUID_O(a) || !UUID_O(m)) return null;
  const e = Math.floor(ahora / 1e3) + dias * 86400;
  const base = `m.${String(perfil).toLowerCase()}.${a}.${m}.${e}`;
  return `${base}.${await hmac2(secreto, base)}`;
}

// supabase/functions/enviar-notificaciones/apns.js
var TOKEN_APNS = /^apns:([0-9a-f]{64,200})$/;
var esApns = (endpoint) => TOKEN_APNS.test(String(endpoint || ""));
var TEMA_APNS = "com.fuerzabasadaenevidencia.equipo";
var te2 = /* @__PURE__ */ new TextEncoder();
var b64url3 = (bytes) => {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
function configApns(env = {}) {
  const clave = String(env.APNS_CLAVE || "").trim(), id = String(env.APNS_CLAVE_ID || "").trim(), equipo = String(env.APNS_EQUIPO || "").trim();
  if (!clave || !id || !equipo) return null;
  return {
    clave,
    id,
    equipo,
    tema: String(env.APNS_TEMA || TEMA_APNS).trim(),
    desarrollo: /^(desarrollo|sandbox|development)$/i.test(String(env.APNS_ENTORNO || "").trim()),
    // (iPhone 1.0.9, 144) el 💪 desde el aviso: con el secreto y la dirección del proyecto (sin ellos, el aviso va sin el botón)
    firma: String(env.AVISOS_FIRMA || "").trim() || null,
    base: String(env.SUPABASE_URL || "").trim().replace(/\/+$/, "") || null
  };
}
async function importarClave(pem) {
  const cuerpo = String(pem).replace(/\\n/g, "\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
  return globalThis.crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}
var guardado = null;
async function jwtApns(cfg, ahora = Date.now()) {
  if (guardado && guardado.id === cfg.id && guardado.equipo === cfg.equipo && guardado.clave === cfg.clave && ahora >= guardado.en && ahora - guardado.en < 50 * 6e4) return guardado.jwt;
  const clave = await importarClave(cfg.clave);
  const datos = `${b64url3(te2.encode(JSON.stringify({ alg: "ES256", kid: cfg.id })))}.${b64url3(te2.encode(JSON.stringify({ iss: cfg.equipo, iat: Math.floor(ahora / 1e3) })))}`;
  const firma = await globalThis.crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, clave, te2.encode(datos));
  guardado = { id: cfg.id, equipo: cfg.equipo, clave: cfg.clave, en: ahora, jwt: `${datos}.${b64url3(firma)}` };
  return guardado.jwt;
}
var olvidarJwtApns = () => {
  guardado = null;
};
var GRUPO_APNS = {
  respuesta: "coach",
  semana: "coach",
  aviso: "coach",
  cuestionario: "coach",
  tarea: "coach",
  sesion_hoy: "entreno",
  descanso: "entreno",
  checkin: "recordatorios",
  habitos: "recordatorios",
  nutricion: "recordatorios",
  suplementos: "recordatorios",
  protocolos: "recordatorios",
  repaso: "recordatorios",
  comunidad: "equipo",
  mensaje: "atletas",
  checkin_recibido: "atletas",
  video_recibido: "atletas",
  sesion_hecha: "atletas",
  cuestionario_recibido: "atletas",
  tarea_hecha: "atletas",
  esencial_lunes: "atletas"
};
function categoriaApns(n) {
  const url = String(n?.url || "");
  if ((n?.tipo === "respuesta" || n?.tipo === "mensaje") && /^#mensajes(\/[0-9a-f-]{36})?$/.test(url)) return "fbe-mensaje";
  if (n?.tipo === "suplementos" || n?.tipo === "protocolos") return "fbe-hecho";
  if (n?.tipo === "nutricion" && /^Te toca: /.test(String(n?.titulo || ""))) return "fbe-comida";
  if (n?.tipo === "sesion_hoy") return "fbe-sesion";
  if (n?.tipo === "repaso") return "fbe-repaso";
  return null;
}
var WIDGET_APNS = { sesion_hecha: "sesiones", checkin_recibido: "checkin", video_recibido: "videos" };
function postDeAnimar(n) {
  if (n?.tipo !== "comunidad" || !/ ha publicado (un aviso )?en el equipo$/.test(String(n?.titulo || ""))) return null;
  const m = /^#equipo\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.exec(String(n?.url || ""));
  return m ? m[1] : null;
}
async function animarDe(n, cfg, ahora = Date.now()) {
  const post = postDeAnimar(n);
  if (!post || !cfg?.firma || !/^https:\/\//.test(String(cfg.base || "")) || !n?.usuario_id) return null;
  const vale = await firmarAnimar(cfg.firma, n.usuario_id, post, ahora);
  return vale ? { u: `${cfg.base}/functions/v1/animar-aviso`, v: vale } : null;
}
var MENSAJE_CLAVE = /^comentario:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
function datosMensaje(n) {
  const url = String(n?.url || "");
  if (n?.tipo !== "respuesta" && n?.tipo !== "mensaje" || !/^#mensajes(\/[0-9a-f-]{36})?$/.test(url)) return null;
  const atleta = /^#mensajes\/([0-9a-f-]{36})$/.exec(url)?.[1] || null;
  const m = MENSAJE_CLAVE.exec(String(n?.clave || ""))?.[1] || null;
  return { atleta, m };
}
async function mensajeDe(n, cfg, ahora = Date.now()) {
  const d = datosMensaje(n);
  if (!d || !cfg?.firma || !/^https:\/\//.test(String(cfg.base || "")) || !n?.usuario_id) return null;
  const vale = await firmarMensaje(cfg.firma, n.usuario_id, d.atleta, d.m, ahora);
  return vale ? { u: `${cfg.base}/functions/v1/animar-aviso`, v: vale, ...d.m ? { m: d.m } : {} } : null;
}
function cuerpoApns(n, animar = null, mensaje = null) {
  const aps = { alert: { title: String(n.titulo || "FBE Equipo"), body: String(n.cuerpo || "") }, sound: "default", "thread-id": GRUPO_APNS[n.tipo] || "fbe" };
  if (n.urgente) aps["interruption-level"] = "time-sensitive";
  const cat = categoriaApns(n) || (animar ? "fbe-animar" : null);
  if (cat) aps.category = cat;
  const w = WIDGET_APNS[n.tipo] || null;
  const wh = hoyWidget(n);
  if (cat === "fbe-mensaje" || cat === "fbe-repaso" || w || wh) aps["mutable-content"] = 1;
  return {
    aps,
    url: n.url || "#hoy",
    id: n.id,
    tipo: n.tipo || null,
    ...w ? { w } : {},
    ...wh ? { wh } : {},
    ...cat === "fbe-animar" ? { animar } : {},
    ...cat === "fbe-mensaje" && mensaje ? { mensaje: { u: mensaje.u, v: mensaje.v }, ...mensaje.m ? { m: mensaje.m } : {} } : {}
  };
}
function hoyWidget(n) {
  const h = n?.hoy;
  if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(String(h.f || "")) || !Array.isArray(h.s)) return null;
  const s = h.s.map((x) => String(x ?? "").trim().slice(0, 60)).filter(Boolean).slice(0, 6);
  return s.length ? { f: String(h.f), s } : null;
}
var DESDE_2001 = 978307200;
function cuerpoVivo(n, ahora = Date.now()) {
  const t = Math.floor(ahora / 1e3);
  const titulo = String(n.titulo || "FBE Equipo");
  const sesion = titulo.replace(/^Hoy toca /, "").slice(0, 40);
  return {
    aps: {
      timestamp: t,
      event: "start",
      "stale-date": t + 6 * 3600,
      "attributes-type": "DescansoAtributos",
      attributes: { titulo: "Hoy" },
      "content-state": { inicio: t - DESDE_2001, fin: t - DESDE_2001, modo: "hoy", sesion },
      alert: { title: titulo, body: String(n.cuerpo || ""), sound: "default" }
    },
    url: n.url || "#hoy",
    id: n.id,
    tipo: n.tipo || null
  };
}
var TOKEN_VIVO = /^[0-9a-f]{64,255}$/;
var conVivo = (sub, n) => n?.tipo === "sesion_hoy" && TOKEN_VIVO.test(String(sub?.vivo || ""));
var CADUCADA_400 = /* @__PURE__ */ new Set(["BadDeviceToken", "DeviceTokenNotForTopic"]);
var NUESTRAS_400 = /* @__PURE__ */ new Set(["BadTopic", "MissingTopic", "TopicDisallowed", "InvalidPushType", "BadExpirationDate", "BadPriority", "BadCollapseId", "PayloadEmpty"]);
async function enviarApns(sub, n, cfg, { ttl = 86400, urgente = true, colapso = null, fetch: f = globalThis.fetch, espera = 1e4, ahora = Date.now(), vivo = false } = {}) {
  const m = vivo ? TOKEN_VIVO.test(String(sub?.vivo || "")) ? [null, String(sub.vivo)] : null : TOKEN_APNS.exec(String(sub?.endpoint || ""));
  if (!m) return { estado: 0, ok: false, texto: "Token de iPhone no válido", esperar: 0, caducada: true, config: false };
  const cabeceras = {
    authorization: `bearer ${await jwtApns(cfg, ahora)}`,
    "apns-topic": vivo ? `${cfg.tema}.push-type.liveactivity` : cfg.tema,
    "apns-push-type": vivo ? "liveactivity" : "alert",
    "apns-priority": urgente ? "10" : "5",
    "apns-expiration": String(Math.floor(ahora / 1e3) + Math.max(0, Math.round(Number(ttl) || 0))),
    "content-type": "application/json"
  };
  if (colapso) cabeceras["apns-collapse-id"] = String(colapso).slice(0, 64);
  const host = cfg.desarrollo ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const animar = vivo ? null : await animarDe(n, cfg, ahora).catch(() => null);
  const mensaje = vivo ? null : await mensajeDe(n, cfg, ahora).catch(() => null);
  const r = await f(`${host}/3/device/${m[1]}`, { method: "POST", headers: cabeceras, body: JSON.stringify(vivo ? cuerpoVivo(n, ahora) : cuerpoApns(n, animar, mensaje)), redirect: "error", signal: AbortSignal.timeout(espera) });
  let razon = "";
  if (r.status !== 200) {
    try {
      razon = String((await r.json())?.reason || "").slice(0, 80);
    } catch {
      razon = "";
    }
  }
  if (r.status === 403 && /ProviderToken/.test(razon)) olvidarJwtApns();
  const ra = Number(r.headers?.get?.("retry-after"));
  return {
    estado: r.status,
    ok: r.status === 200,
    texto: razon,
    esperar: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) : 0,
    caducada: r.status === 410 || r.status === 400 && CADUCADA_400.has(razon),
    config: r.status === 403 || r.status === 400 && NUESTRAS_400.has(razon)
  };
}
async function quitarApns(sub, url, cfg, { fetch: f = globalThis.fetch, espera = 1e4, ahora = Date.now() } = {}) {
  const m = TOKEN_APNS.exec(String(sub?.endpoint || ""));
  if (!m || !/^#mensajes(\/[0-9a-f-]{36})?$/.test(String(url || ""))) return { ok: false, caducada: !m };
  const host = cfg.desarrollo ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const r = await f(`${host}/3/device/${m[1]}`, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(espera),
    headers: {
      authorization: `bearer ${await jwtApns(cfg, ahora)}`,
      "apns-topic": cfg.tema,
      "apns-push-type": "background",
      "apns-priority": "5",
      "apns-expiration": String(Math.floor(ahora / 1e3) + 3600),
      "apns-collapse-id": `quitar-${String(url).slice(10, 46) || "coach"}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ aps: { "content-available": 1 }, quitar: url })
  });
  return { ok: r.status === 200, caducada: r.status === 410 };
}

// supabase/functions/enviar-notificaciones/fcm.js
var TOKEN_FCM = /^fcm:([A-Za-z0-9_:-]{32,1000})$/;
var esFcm = (endpoint) => TOKEN_FCM.test(String(endpoint || ""));
var AMBITO = "https://www.googleapis.com/auth/firebase.messaging";
var URL_TOKEN = "https://oauth2.googleapis.com/token";
var te3 = /* @__PURE__ */ new TextEncoder();
var b64url4 = (bytes) => {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
function configFcm(env = {}) {
  const crudo = String(env.FCM_CUENTA || "").trim();
  if (!crudo) return null;
  let c;
  try {
    c = JSON.parse(crudo);
  } catch {
    return null;
  }
  const correo = String(c?.client_email || "").trim(), clave = String(c?.private_key || "").trim(), proyecto = String(c?.project_id || "").trim();
  if (!correo || !clave || !/^[a-z0-9-]{4,40}$/.test(proyecto)) return null;
  return { correo, clave, proyecto };
}
async function importarClave2(pem) {
  const cuerpo = String(pem).replace(/\\n/g, "\n").replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
  return globalThis.crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}
async function jwtFcm(cfg, ahora = Date.now()) {
  const iat = Math.floor(ahora / 1e3);
  const datos = `${b64url4(te3.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })))}.${b64url4(te3.encode(JSON.stringify({ iss: cfg.correo, scope: AMBITO, aud: URL_TOKEN, iat, exp: iat + 3600 })))}`;
  const firma = await globalThis.crypto.subtle.sign("RSASSA-PKCS1-v1_5", await importarClave2(cfg.clave), te3.encode(datos));
  return `${datos}.${b64url4(firma)}`;
}
var guardado2 = null;
async function permisoFcm(cfg, { fetch: f = globalThis.fetch, ahora = Date.now(), espera = 1e4 } = {}) {
  if (guardado2 && guardado2.correo === cfg.correo && guardado2.clave === cfg.clave && ahora >= guardado2.en && ahora - guardado2.en < 50 * 6e4) return guardado2.token;
  const r = await f(URL_TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${await jwtFcm(cfg, ahora)}`,
    redirect: "error",
    signal: AbortSignal.timeout(espera)
  });
  let d = null;
  try {
    d = await r.json();
  } catch {
    d = null;
  }
  if (!r.ok || typeof d?.access_token !== "string") {
    const e = new Error(`Google no da permiso para FCM (HTTP ${r.status}${d?.error ? ` ${String(d.error).slice(0, 40)}` : ""})`);
    e.config = true;
    e.estado = r.status;
    throw e;
  }
  guardado2 = { correo: cfg.correo, clave: cfg.clave, en: ahora, token: d.access_token };
  return guardado2.token;
}
var olvidarPermisoFcm = () => {
  guardado2 = null;
};
var CATEGORIAS_ANDROID = /* @__PURE__ */ new Set(["fbe-mensaje", "fbe-hecho", "fbe-comida", "fbe-sesion"]);
function mensajeFcm(token, n, { ttl = 86400, urgente = true, colapso = null } = {}) {
  const grupo = GRUPO_APNS[n?.tipo] || "fbe";
  const cat = categoriaApns(n);
  if (CATEGORIAS_ANDROID.has(cat)) {
    const data2 = { url: String(n?.url || "#hoy"), tipo: String(n?.tipo || ""), titulo: String(n?.titulo || "FBE Equipo"), cuerpo: String(n?.cuerpo || ""), canal: grupo, cat };
    if (n?.id != null) data2.id = String(n.id);
    if (colapso) data2.etiqueta = String(colapso).slice(0, 64);
    const android2 = { priority: "HIGH", ttl: `${Math.max(0, Math.round(Number(ttl) || 0))}s` };
    if (colapso) android2.collapse_key = String(colapso).slice(0, 64);
    return { message: { token, data: data2, android: android2 } };
  }
  const notificacion = { channel_id: grupo, sound: "default" };
  if (colapso) notificacion.tag = String(colapso).slice(0, 64);
  const android = { priority: urgente ? "HIGH" : "NORMAL", ttl: `${Math.max(0, Math.round(Number(ttl) || 0))}s`, notification: notificacion };
  if (colapso) android.collapse_key = String(colapso).slice(0, 64);
  const data = { url: String(n?.url || "#hoy"), tipo: String(n?.tipo || "") };
  if (n?.id != null) data.id = String(n.id);
  return { message: { token, notification: { title: String(n?.titulo || "FBE Equipo"), body: String(n?.cuerpo || "") }, data, android } };
}
function codigoFcm(d) {
  for (const x of d?.error?.details || []) if (x?.errorCode) return String(x.errorCode);
  return String(d?.error?.status || "");
}
async function enviarFcm(sub, n, cfg, { ttl = 86400, urgente = true, colapso = null, fetch: f = globalThis.fetch, espera = 1e4, ahora = Date.now() } = {}) {
  const m = TOKEN_FCM.exec(String(sub?.endpoint || ""));
  if (!m) return { estado: 0, ok: false, texto: "Token de Android no válido", esperar: 0, caducada: true, config: false };
  let permiso;
  try {
    permiso = await permisoFcm(cfg, { fetch: f, ahora, espera });
  } catch (e) {
    return { estado: Number(e.estado) || 0, ok: false, texto: String(e.message || e).slice(0, 120), esperar: 0, caducada: false, config: true };
  }
  const r = await f(`https://fcm.googleapis.com/v1/projects/${cfg.proyecto}/messages:send`, {
    method: "POST",
    headers: { authorization: `Bearer ${permiso}`, "content-type": "application/json" },
    body: JSON.stringify(mensajeFcm(m[1], n, { ttl, urgente, colapso })),
    redirect: "error",
    signal: AbortSignal.timeout(espera)
  });
  let d = null;
  if (r.status !== 200) {
    try {
      d = await r.json();
    } catch {
      d = null;
    }
  }
  const codigo = r.status === 200 ? "" : codigoFcm(d);
  const mensaje = String(d?.error?.message || "");
  if (r.status === 401) olvidarPermisoFcm();
  const ra = Number(r.headers?.get?.("retry-after"));
  const tokenMalo = codigo === "INVALID_ARGUMENT" && /registration token|token is not a valid/i.test(mensaje);
  return {
    estado: r.status,
    ok: r.status === 200,
    texto: codigo.slice(0, 80),
    esperar: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) : 0,
    caducada: codigo === "UNREGISTERED" || codigo === "SENDER_ID_MISMATCH" || tokenMalo || r.status === 404 && !codigo,
    config: r.status === 401 || codigo === "THIRD_PARTY_AUTH_ERROR" || r.status === 403 && codigo !== "SENDER_ID_MISMATCH" || codigo === "INVALID_ARGUMENT" && !tokenMalo
  };
}

// supabase/functions/enviar-notificaciones/envio.js
var RECORDATORIOS = /* @__PURE__ */ new Set(["sesion_hoy", "checkin", "habitos", "nutricion", "repaso", "suplementos"]);
var URGENTES = /* @__PURE__ */ new Set(["respuesta", "mensaje", "prueba", "sesion_hoy", "checkin", "habitos", "nutricion", "descanso"]);
var DE_UNA_EN_UNA = /* @__PURE__ */ new Set([...RECORDATORIOS, "descanso"]);
var ESPERA_MS = 1e4;
var PLAZO_MS = 9e4;
var json = (datos, estado, cabeceras) => new Response(JSON.stringify(datos), { status: estado, headers: { ...cabeceras, "Content-Type": "application/json" } });
var pausa = (ms) => new Promise((r) => setTimeout(r, ms));
function iguales(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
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
var escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var direcciones = (appUrl) => String(appUrl || "").split(",").map((x) => x.trim()).filter(Boolean);
function componerEmail(notis, appUrl = "") {
  const asunto = notis.length === 1 ? notis[0].titulo : `${notis.length} novedades en FBE Equipo`;
  const lineas = notis.map((n) => `${n.titulo}${n.cuerpo ? `: ${n.cuerpo}` : ""}`);
  const base = direcciones(appUrl)[0] || "";
  const enlace = base ? `${base.replace(/\/+$/, "")}/${notis[0].url || ""}` : "";
  const pie = "Puedes elegir qué te llega en la app, en Notificaciones.";
  const texto = [...lineas.map((l) => `- ${l}`), "", enlace ? `Ábrela: ${enlace}` : "", "", pie].filter((l, i, a) => l || a[i - 1]).join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#1d1b2e">
<ul style="padding-left:20px">${notis.map((n) => `<li><strong>${escapar(n.titulo)}</strong>${n.cuerpo ? `<br>${escapar(n.cuerpo)}` : ""}</li>`).join("")}</ul>
${enlace ? `<p><a href="${escapar(enlace)}" style="color:#4f3ad9">Abrir FBE Equipo</a></p>` : ""}
<p style="color:#6b6880;font-size:13px">${escapar(pie)}</p></div>`;
  return { asunto, texto, html };
}
async function enviarEmail(env, f, para, notis, espera = ESPERA_MS) {
  const { asunto, texto, html } = componerEmail(notis, env.APP_URL);
  const r = await f("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.AVISOS_REMITENTE, to: [para], subject: asunto, text: texto, html }),
    signal: AbortSignal.timeout(espera)
  });
  await r.body?.cancel?.().catch(() => {
  });
  return { estado: r.status, ok: r.ok };
}
var reintentable = (estado) => estado === 429 || estado >= 500 || estado === 0;
var nuevoResultado = () => ({ enviadas: [], reintentar: [], fallidas: [], suscripciones_ok: [], suscripciones_caducadas: [], suscripciones_error: [] });
async function enviarDeUsuario(notis, { env, f, vapid, apns, fcm, conEmail, res, sinTiempo, espera }) {
  const email = conEmail ? notis[0].email : null;
  const fallos = /* @__PURE__ */ new Map();
  let subs = [];
  let motivo = "";
  for (const s of notis[0].suscripciones || []) {
    if (esApns(s.endpoint)) {
      if (apns) {
        subs.push(s);
        fallos.set(s.id, Number(s.fallos) || 0);
      } else motivo ||= "Faltan las claves de Apple para la app de iPhone (APNS_CLAVE, APNS_CLAVE_ID y APNS_EQUIPO)";
      continue;
    }
    if (esFcm(s.endpoint)) {
      if (fcm) {
        subs.push(s);
        fallos.set(s.id, Number(s.fallos) || 0);
      } else motivo ||= "Falta la cuenta de Firebase para la app de Android (FCM_CUENTA)";
      continue;
    }
    if (!ENDPOINT_VALIDO.test(s.endpoint) || s.vapid && s.vapid !== vapid.publica) {
      res.suscripciones_caducadas.push(s.id);
      if (s.vapid && s.vapid !== vapid.publica) motivo = "Activada con otra clave VAPID (revisa vapidPublica en web/config.js o vuelve a activarlas)";
    } else {
      subs.push(s);
      fallos.set(s.id, Number(s.fallos) || 0);
    }
  }
  const paraEmail = [];
  for (const n of notis) {
    if (sinTiempo()) {
      res.reintentar.push({ id: n.id, error: "Sin tiempo en esta pasada", esperar: 0 });
      continue;
    }
    const recordatorio = DE_UNA_EN_UNA.has(n.tipo);
    const mensaje = JSON.stringify({ id: n.id, tipo: n.tipo, titulo: n.titulo, cuerpo: n.cuerpo || "", url: n.url, etiqueta: recordatorio ? n.tipo : n.id, repetir: recordatorio });
    const ttl = Math.max(60, Math.min(2 * 86400, (new Date(n.caduca_en) - Date.now()) / 1e3));
    let llegada = false;
    let repetir = false;
    let esperar = 0;
    let error = motivo;
    for (const s of subs) {
      let r;
      const iphone = esApns(s.endpoint), android = esFcm(s.endpoint), app = iphone || android;
      try {
        let vivo = null;
        if (iphone && conVivo(s, n)) {
          try {
            vivo = await enviarApns(s, n, apns, { ttl, urgente: true, fetch: f, espera, vivo: true });
          } catch {
            vivo = null;
          }
        }
        r = vivo?.ok ? vivo : iphone ? await enviarApns(s, n, apns, { ttl, urgente: URGENTES.has(n.tipo), colapso: recordatorio ? n.tipo : null, fetch: f, espera }) : android ? await enviarFcm(s, n, fcm, { ttl, urgente: URGENTES.has(n.tipo), colapso: recordatorio ? n.tipo : null, fetch: f, espera }) : await enviarPush(s, mensaje, vapid, { ttl, urgencia: URGENTES.has(n.tipo) ? "high" : "normal", tema: recordatorio ? n.tipo : null, fetch: f, espera });
      } catch (e) {
        r = { estado: 0, ok: false, texto: String(e.message || e).slice(0, 120), local: !!e.local };
      }
      if (r.ok) {
        llegada = true;
        fallos.set(s.id, 0);
        if (!res.suscripciones_ok.includes(s.id)) res.suscripciones_ok.push(s.id);
      } else if (app ? r.caducada : r.estado === 404 || r.estado === 410 || r.local) {
        res.suscripciones_caducadas.push(s.id);
        error = r.local ? r.texto : `HTTP ${r.estado}${app && r.texto ? ` ${r.texto}` : ""}`;
      } else {
        error = r.estado ? `HTTP ${r.estado}${r.texto ? ` ${r.texto}` : ""}` : r.texto;
        res.suscripciones_error.push({ id: s.id, error: error.slice(0, 200) });
        if (reintentable(r.estado)) {
          repetir = true;
          esperar = Math.max(esperar, r.esperar || 0);
        } else if ((r.estado === 401 || r.estado === 403) && !r.config) {
          fallos.set(s.id, fallos.get(s.id) + 1);
          if (fallos.get(s.id) >= 3) res.suscripciones_caducadas.push(s.id);
        }
      }
    }
    subs = subs.filter((s) => !res.suscripciones_caducadas.includes(s.id));
    if (llegada) res.enviadas.push({ id: n.id, canal: "push" });
    else if (repetir) res.reintentar.push({ id: n.id, error: error.slice(0, 200), esperar });
    else if (email) paraEmail.push(n);
    else res.fallidas.push({ id: n.id, error: (error || "Sin móviles activados").slice(0, 200) });
  }
  if (paraEmail.length) {
    let r;
    try {
      r = await enviarEmail(env, f, email, paraEmail, espera);
    } catch {
      r = { estado: 0, ok: false };
    }
    if (r.ok) {
      for (const n of paraEmail) res.enviadas.push({ id: n.id, canal: "email" });
    } else {
      for (const n of paraEmail) (reintentable(r.estado) ? res.reintentar : res.fallidas).push({ id: n.id, error: `Email: HTTP ${r.estado}`, esperar: 0 });
    }
  }
}
async function apuntar(db, res) {
  if (!Object.values(res).some((x) => x.length)) return;
  for (let i = 0; ; i++) {
    try {
      await db.rpc("notificaciones_resultado", { p_resultado: res });
      return;
    } catch (e) {
      if (i >= 2) throw e;
      await pausa(300 * (i + 1) ** 2);
    }
  }
}
var TIPOS_HOY = /* @__PURE__ */ new Set(["sesion_hoy", "semana"]);
async function enviarPendientes({ env, db, fetch: f = globalThis.fetch, recordatorios = true, limite = 100, enParalelo = 6, plazoMs = PLAZO_MS, espera = ESPERA_MS }) {
  const inicio = Date.now();
  const sinTiempo = () => Date.now() - inicio > plazoMs;
  const conEmail = !!(env.RESEND_API_KEY && env.AVISOS_REMITENTE);
  const vapid = { publica: env.VAPID_PUBLICA, privada: env.VAPID_PRIVADA, contacto: env.AVISOS_CONTACTO || direcciones(env.APP_URL)[0] };
  await comprobarVapid(vapid);
  const apns = configApns(env);
  const fcm = configFcm(env);
  let creados = recordatorios ? Number(await db.rpc("crear_recordatorios", {})) || 0 : 0;
  if (recordatorios) {
    try {
      creados += Number(await db.rpc("crear_recordatorios_apuntes", {})) || 0;
    } catch {
    }
  }
  const lote = await db.rpc("notificaciones_por_enviar", { p_limite: limite, p_email: conEmail }) || [];
  const conHoy = [...new Set(lote.filter((n) => TIPOS_HOY.has(n.tipo)).map((n) => n.usuario_id))];
  if (conHoy.length) {
    try {
      const hoy = await db.rpc("sesiones_hoy_de", { p_cuentas: conHoy }) || {};
      for (const n of lote) if (TIPOS_HOY.has(n.tipo) && hoy[n.usuario_id]) n.hoy = hoy[n.usuario_id];
    } catch {
    }
  }
  const delChat = apns ? lote.filter((n) => (n.tipo === "respuesta" || n.tipo === "mensaje") && n.clave === void 0).map((n) => n.id) : [];
  if (delChat.length) {
    try {
      const mas = new Map((await db.rpc("avisos_mas", { p_ids: delChat }) || []).map((x) => [x.id, x]));
      for (const n of lote) {
        const x = mas.get(n.id);
        if (x) {
          n.clave = x.clave || null;
          n.urgente = !!x.urgente;
        }
      }
    } catch {
    }
  }
  const total = nuevoResultado();
  const porUsuario = /* @__PURE__ */ new Map();
  for (const n of lote) {
    if (!porUsuario.has(n.usuario_id)) porUsuario.set(n.usuario_id, []);
    porUsuario.get(n.usuario_id).push(n);
  }
  const grupos = [...porUsuario.values()];
  for (let i = 0; i < grupos.length; i += enParalelo) {
    const res = nuevoResultado();
    try {
      await Promise.all(grupos.slice(i, i + enParalelo).map((notis) => enviarDeUsuario(notis, { env, f, vapid, apns, fcm, conEmail, res, sinTiempo, espera })));
    } finally {
      await apuntar(db, res);
      for (const k of Object.keys(total)) total[k].push(...res[k]);
    }
  }
  let quitados = 0;
  if (apns && !sinTiempo()) {
    try {
      const filas = await db.rpc("avisos_quitar_tomar", { p_limite: 200 }) || [];
      for (const q of filas) {
        for (const sub of q.suscripciones || []) {
          if (sinTiempo() || !esApns(sub.endpoint)) continue;
          try {
            if ((await quitarApns(sub, q.url, apns, { fetch: f, espera })).ok) quitados++;
          } catch {
          }
        }
      }
    } catch {
    }
  }
  return {
    quitados,
    recordatorios: creados,
    tomadas: lote.length,
    enviadas: total.enviadas.length,
    reintentar: total.reintentar.length,
    fallidas: total.fallidas.length,
    moviles_borrados: new Set(total.suscripciones_caducadas).size
  };
}
var ultimaDeSesion = 0;
var CADA_MIN_RECORDATORIOS = 5;
var tocaRecordar = (ms = Date.now()) => new Date(ms).getUTCMinutes() % CADA_MIN_RECORDATORIOS === 0;
async function atender(req, { env, fetch: f = globalThis.fetch, ahora = Date.now } = {}) {
  const permitidas = direcciones(env.APP_URL).map((u) => {
    try {
      return new URL(u).origin;
    } catch {
      return null;
    }
  }).filter(Boolean);
  const origen = req.headers.get("origin");
  const cors = {
    "Access-Control-Allow-Origin": !permitidas.length ? "*" : permitidas.includes(origen) ? origen : permitidas[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-fbe-secreto, x-region",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin"
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Usa POST" }, 405, cors);
  const secreto = req.headers.get("x-fbe-secreto");
  const faltan = ["SUPABASE_URL", "VAPID_PUBLICA", "VAPID_PRIVADA"].filter((k) => !env[k]);
  if (!claveServicio(env)) faltan.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!env.AVISOS_CONTACTO && !env.APP_URL) faltan.push("AVISOS_CONTACTO");
  if (secreto && !env.AVISOS_SECRETO) faltan.push("AVISOS_SECRETO");
  if (faltan.length) return json({ error: `Faltan secretos de la función: ${faltan.join(", ")}` }, 500, cors);
  const db = clienteBase(env, f);
  const programado = !!(env.AVISOS_SECRETO && secreto && iguales(secreto, env.AVISOS_SECRETO));
  if (!programado) {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const usuario = token.split(".").length === 3 ? await db.usuario(token).catch(() => null) : null;
    if (!usuario?.id) return json({ error: "No autorizado" }, 401, cors);
    if (Date.now() - ultimaDeSesion < 3e3) return json({ ok: true }, 200, cors);
    ultimaDeSesion = Date.now();
  }
  try {
    const resumen = await enviarPendientes({ env, db, fetch: f, recordatorios: programado && tocaRecordar(ahora()) });
    return json(programado ? resumen : { ok: true }, 200, cors);
  } catch (e) {
    console.error("enviar-notificaciones:", e);
    const vapidMal = /VAPID/.test(String(e?.message));
    return json({ error: vapidMal ? e.message : "No se han podido enviar las notificaciones" }, 500, cors);
  }
}

// supabase/functions/enviar-notificaciones/index.ts
Deno.serve((req) => atender(req, { env: Deno.env.toObject() }));
