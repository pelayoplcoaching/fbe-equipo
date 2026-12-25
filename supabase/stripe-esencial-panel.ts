// FBE Equipo · función «stripe-esencial» en un solo archivo (generado; no lo edites a mano).
// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: stripe-esencial → pega TODO este archivo →
// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama Stripe, sin sesión; vale la firma de cada aviso).
// Secreto: STRIPE_WEBHOOK_SECRET (el «Signing secret» del webhook en Stripe, whsec_…). Para el correo usa los de los avisos
// (RESEND_API_KEY, AVISOS_REMITENTE y APP_URL). Necesita la migración 137. Código: supabase/functions/stripe-esencial.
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
      const texto2 = await r.text();
      if (!r.ok) throw new Error(`${nombre}: HTTP ${r.status} ${texto2.slice(0, 200)}`);
      return texto2 ? JSON.parse(texto2) : null;
    },
    // ¿Es una sesión válida de la app? (la comprueba el servidor de autenticación de Supabase)
    async usuario(token) {
      const r = await f(`${url}/auth/v1/user`, { headers: { apikey: clave, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(ESPERA_MS) });
      return r.ok ? r.json() : null;
    }
  };
}

// web/src/logica/esencial-alta.js
var DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
var MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function fechaLarga(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
  const d = /* @__PURE__ */ new Date(`${iso}T12:00:00Z`);
  return `${DIAS_L[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES_L[d.getUTCMonth()]}`;
}

// web/src/logica/esencial-altas.js
var ASUNTO_ESENCIAL = "Tu plaza en FBE Esencial: tu código para entrar";
function enlaceInvitacion(url, codigo, esencial = false) {
  if (!codigo) return "";
  return `${String(url || "").replace(/[?#].*$/, "")}?codigo=${encodeURIComponent(codigo)}${esencial ? "&plan=esencial" : ""}`;
}
function mensajeInvitacion({ nombre = "", codigo, url, esencial = false, inicio = null, caduca = null }) {
  const n = String(nombre).trim().split(/\s+/)[0] || "";
  if (!codigo) return "";
  const enlace = enlaceInvitacion(url, codigo, esencial);
  const vale = caduca ? `Sirve una sola vez, hasta el ${fechaLarga(caduca)}.` : "Caduca en 14 días y solo sirve una vez.";
  if (!esencial) return `Hola, ${n}. Ya tienes tu acceso a la app de FBE Coaching. Para activar tu cuenta, abre este enlace, que ya lleva tu código: ${enlace} (o entra en ${url}, toca «Activa tu cuenta» y escribe ${codigo}). ${vale}`;
  const dia = inicio ? fechaLarga(inicio) : "";
  return `Hola, ${n}. Ya tienes tu plaza en FBE Esencial. Para activar tu cuenta, abre este enlace, que ya lleva tu código: ${enlace} (o entra en ${url}, toca «Activa tu cuenta» y escribe ${codigo}). ${vale} Lo primero, tu cuestionario: con él, la app te prepara tu plan${dia ? `, que empieza el ${dia}` : ""}.`;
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
function fechaMadrid(instante2 = /* @__PURE__ */ new Date()) {
  const d = instante2 instanceof Date ? instante2 : new Date(instante2);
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

// supabase/functions/stripe-esencial/stripe.js
var MAX_CUERPO = 256 * 1024;
var ESPERA_MS2 = 1e4;
var TOLERANCIA_S = 300;
var APP_POR_DEFECTO = "https://atletas.fuerzabasadaenevidencia.com/";
var RESPONDER_A = "pelayofbe@fuerzabasadaenevidencia.com";
var TANDAS = { "fundador-2027-01": "2027-01-11" };
var TANDA_PRUEBA = "prueba-web";
var EVENTOS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];
var json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
var FECHA = /^\d{4}-\d{2}-\d{2}$/;
var texto = (x, max = 200) => typeof x === "string" && x.trim() ? x.trim().slice(0, max) : null;
var id = (x) => typeof x === "string" ? x : x && typeof x.id === "string" ? x.id : null;
var hexDe = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
function iguales(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function firmar(crudo, secreto, t) {
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hexDe(await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(`${t}.${crudo}`)));
}
async function firmaValida(crudo, cabecera, secretos, ahora = Date.now()) {
  const partes = String(cabecera || "").split(",").map((x) => x.trim().split("="));
  const t = partes.find(([k]) => k === "t")?.[1];
  const v1 = partes.filter(([k, v]) => k === "v1" && /^[0-9a-f]{64}$/.test(v || "")).map(([, v]) => v);
  const claves = String(secretos || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!/^\d{1,12}$/.test(t || "") || !v1.length || !claves.length) return false;
  if (Math.abs(ahora / 1e3 - Number(t)) > TOLERANCIA_S) return false;
  for (const s of claves) {
    const esperada = await firmar(crudo, s, t);
    if (v1.some((v) => iguales(v, esperada))) return true;
  }
  return false;
}
function inicioDe(meta = {}, ancla = null, hoy = fechaMadrid()) {
  if (FECHA.test(String(meta?.inicio || ""))) return meta.inicio;
  if (TANDAS[meta?.tanda]) return TANDAS[meta.tanda];
  if (!Number.isFinite(Number(ancla)) || !ancla) return null;
  const dia = fechaMadrid(new Date(Number(ancla) * 1e3));
  if (dia <= hoy) return null;
  const lunes = lunesDe(dia);
  return lunes === dia ? dia : sumarDias(lunes, 7);
}
var deEsencial = (o) => o?.metadata?.programa === "esencial";
var nivelDe2 = (m) => m?.nivel === "nut" || m?.nivel === "ent" ? m.nivel : null;
var pagoDe = (m) => m?.pago === "m" || m?.pago === "a" ? m.pago : null;
var instante = (s) => Number.isFinite(Number(s)) && Number(s) > 0 ? new Date(Number(s) * 1e3).toISOString() : null;
function desdeEvento(ev, hoy = fechaMadrid()) {
  const o = ev?.data?.object;
  if (!o || !EVENTOS.includes(ev?.type) || !deEsencial(o)) return null;
  const m = o.metadata || {};
  if (ev.type === "checkout.session.completed") {
    if (o.mode !== "subscription" || o.status !== "complete" || !id(o.subscription)) return null;
    return {
      sub: id(o.subscription),
      cliente: id(o.customer),
      email: texto(o.customer_details?.email || o.customer_email, 254),
      nombre: texto(o.customer_details?.name, 120),
      nivel: nivelDe2(m),
      pago: pagoDe(m),
      inicio: inicioDe(m, null, hoy)
    };
  }
  if (!/^sub_/.test(String(o.id || ""))) return null;
  const linea = o.items?.data?.[0] || {};
  const pm = (linea.price || linea.plan)?.metadata || {};
  const corte = Number(o.cancel_at) > 0 ? o.cancel_at : null;
  const fin = corte ?? o.current_period_end ?? linea.current_period_end ?? null;
  return {
    sub: o.id,
    cliente: id(o.customer),
    nivel: nivelDe2(pm) || nivelDe2(m),
    pago: pagoDe(pm) || pagoDe(m),
    estado_stripe: texto(o.status, 40),
    evento: instante(ev.created) || (/* @__PURE__ */ new Date()).toISOString(),
    inicio: inicioDe(m, o.billing_cycle_anchor, hoy),
    fin_periodo: instante(fin),
    baja_al_final: !!(o.cancel_at_period_end || corte)
  };
}
var escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var appDe = (env) => String(env?.APP_URL || "").split(",").map((x) => x.trim()).filter(Boolean)[0] || APP_POR_DEFECTO;
function correoInvitacion(r, env = {}) {
  const url = appDe(env);
  const enlace = enlaceInvitacion(url, r.codigo, true);
  const cuerpo = mensajeInvitacion({ nombre: r.nombre, codigo: r.codigo, url, esencial: true, inicio: r.inicio || null, caduca: r.caduca || null });
  const pastilla = (t) => t.split(escapar(r.codigo)).join(`<span style="white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.02em;background:#efedfb;color:#2b1f7a;padding:1px 6px;border-radius:6px">${escapar(r.codigo)}</span>`);
  const partes = cuerpo.split(enlace).map((t) => pastilla(escapar(t)));
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.55;color:#1d1b2e;max-width:560px">
<p>${partes.join(`<a href="${escapar(enlace)}" style="color:#4f3ad9;word-break:break-all">${escapar(enlace)}</a>`)}</p>
<p style="margin:24px 0"><a href="${escapar(enlace)}" style="display:inline-block;background:#4f3ad9;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">Activa tu cuenta</a></p>
<p style="color:#6b6880;font-size:13px">FBE Esencial · Fuerza Basada en Evidencia</p></div>`;
  return { asunto: ASUNTO_ESENCIAL, texto: cuerpo, html };
}
async function mandarInvitacion(r, { env, f = globalThis.fetch, sub }) {
  const { asunto, texto: cuerpo, html } = correoInvitacion(r, env);
  const resp = await f("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `alta-${sub}-${r.codigo}` },
    body: JSON.stringify({ from: env.AVISOS_REMITENTE, to: [r.email], reply_to: RESPONDER_A, subject: asunto, text: cuerpo, html }),
    signal: AbortSignal.timeout(ESPERA_MS2)
  });
  const detalle = await resp.text().catch(() => "");
  if (!resp.ok) throw new Error(`Resend: HTTP ${resp.status} ${detalle.slice(0, 200)}`);
  return true;
}
async function atender(req, { env = {}, f = globalThis.fetch, ahora = Date.now() } = {}) {
  if (req.method !== "POST") return json({ ok: false, error: "metodo" }, 405);
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ ok: false, error: "config_stripe" }, 500);
  if (!env.SUPABASE_URL || !claveServicio(env)) return json({ ok: false, error: "config" }, 500);
  if (Number(req.headers.get("content-length") || 0) > MAX_CUERPO) return json({ ok: false, error: "tamano" }, 413);
  const crudo = await req.text();
  if (new TextEncoder().encode(crudo).length > MAX_CUERPO) return json({ ok: false, error: "tamano" }, 413);
  if (!await firmaValida(crudo, req.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET, ahora)) return json({ ok: false, error: "firma" }, 400);
  let ev;
  try {
    ev = JSON.parse(crudo);
  } catch {
    return json({ ok: false, error: "json" }, 400);
  }
  const prueba = ev?.livemode === false || ev?.data?.object?.metadata?.tanda === TANDA_PRUEBA;
  if (prueba && env.STRIPE_PRUEBAS !== "1") return json({ ok: true, ignorado: "prueba" });
  const p = desdeEvento(ev, fechaMadrid(new Date(ahora)));
  if (!p) return json({ ok: true, ignorado: ev?.type || "evento" });
  const base = clienteBase(env, f);
  try {
    const r = await base.rpc("stripe_aplicar", { p });
    if (!r?.ok) return json({ ok: false, error: r?.error || "aplicar" }, 422);
    if (r.codigo) {
      if (!r.email || !env.RESEND_API_KEY || !env.AVISOS_REMITENTE) throw new Error("Falta la configuración del correo (RESEND_API_KEY y AVISOS_REMITENTE)");
      await mandarInvitacion(r, { env, f, sub: p.sub });
      await base.rpc("stripe_invitacion_enviada", { p_sub: p.sub });
    }
    const { codigo, ...sinCodigo } = r;
    return json({ ...sinCodigo, ok: true, invitacion: !!codigo });
  } catch (e) {
    console.error("stripe-esencial:", String(e?.message || e));
    return json({ ok: false, error: "interno" }, 500);
  }
}

// supabase/functions/stripe-esencial/index.ts
Deno.serve((req) => atender(req, { env: Deno.env.toObject() }));
