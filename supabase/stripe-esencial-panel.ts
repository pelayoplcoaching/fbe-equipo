// FBE Equipo · función «stripe-esencial» en un solo archivo (generado; no lo edites a mano).
// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: stripe-esencial → pega TODO este archivo →
// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama Stripe, sin sesión; vale la firma de cada aviso).
// Secreto: STRIPE_WEBHOOK_SECRET (el «Signing secret» del webhook en Stripe, whsec_…). Para el correo usa los de los avisos
// (RESEND_API_KEY, AVISOS_REMITENTE y APP_URL). Necesita la migración 137 (y la 158: el plan para dos y los regalos). Código: supabase/functions/stripe-esencial.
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

// web/src/logica/esencial-respuestas.js
var APAGADO = /* @__PURE__ */ new Set([
  // (v0.247, tanda 6) las sustituye el motor de molestias (v0.257): el seguimiento de una molestia a los 3 y 7 días y, con
  // una molestia en la zona, no sube (con las zonas del cuestionario de lesiones ya no sabe a qué ejercicios frenar).
  // Pelayo, 16/12/2026: «Dejar apagado» las dos
  "molestia_sigue",
  "molestia_frena",
  // (1.0.5, punto 9) su plan de carrera de 5 o 10 km: después del lanzamiento (Pelayo, 16/12/2026)
  "carrera_esencial",
  // (27/12/2026, las seis mejoras de FBE Esencial) los bloques de 12 semanas, con «Adelgazar sin perder músculo» (1 y 4); la edad
  // por tramos y «Fuerza 45+» (3); y, desde los 60, la potencia y el equilibrio: hasta que Pelayo lo vea. Con fecha: antes del
  // 4 de abril de 2027, cuando acaban sus 12 semanas los que empiezan en enero
  "bloques",
  "fuerza_45",
  "potencia_60",
  "equilibrio_60",
  // (27/12/2026, las seis, 5) el plan para dos y el regalo: se enciende cuando la web los venda (pide la migración 158)
  "dos_regalo"
]);
var REMOTO = /* @__PURE__ */ new Map();
var encendido = (clave, previa = false) => !!previa || !APAGADO.has(clave) || REMOTO.get(clave)?.encendido === true;

// web/src/logica/esencial-gustos.js
var NIVELES = ["ninguna", "menos_1", "1_3", "3_5", "mas_5"];
var nivelDe = (experiencia) => Math.max(0, NIVELES.indexOf(experiencia || "ninguna"));
var enGimnasio = (c) => ["gimnasio", "gimnasio_basico"].includes(c?.lugar || "gimnasio");
var GUSTOS = [
  { id: "ahora", titulo: "¿Entrenas fuerza ahora mismo?", opciones: [["si", "Sí, con regularidad"], ["poco", "Lo dejé hace menos de tres meses"], ["parado", "Llevo más de tres meses sin entrenar"]], si: (c) => nivelDe(c?.experiencia) > 0 },
  { id: "tecnica", titulo: "¿Te manejas con la sentadilla o la prensa, los empujes y los remos?", opciones: [["si", "Sí, sin problema"], ["algunos", "Con algunos"], ["no", "No mucho"]], si: (c) => nivelDe(c?.experiencia) > 0 },
  { id: "barra", titulo: "¿Haces sentadilla, press banca y peso muerto con barra, con buena técnica?", opciones: [["si", "Sí"], ["no", "No, o no los hago"]], si: (c) => nivelDe(c?.experiencia) > 0 && enGimnasio(c) },
  { id: "prioridad", titulo: "¿Qué quieres priorizar?", opciones: [["equilibrado", "Todo por igual"], ["gluteo", "Glúteo y pierna"], ["torso", "Torso: pecho, espalda y brazos"], ["fuerza", "Subir mis marcas en los básicos"], ["salud", "Salud y encontrarme bien"]] },
  { id: "otro", titulo: "¿Haces otro deporte?", opciones: [["no", "No"], ["correr", "Corro"], ["deporte", "Pádel, fútbol u otro de equipo o de raqueta"]] },
  { id: "mayor", titulo: "¿Tienes 60 años o más?", opciones: [["no", "No"], ["si", "Sí"]], si: () => !conEdad() },
  // (27/12/2026, FBE Esencial 45+, 7a; clave 'fuerza_45') la edad por tramos, en lugar de «¿60 o más?»: desde los 45 cambia lo
  // que se le propone; las reglas de los 60 siguen saliendo de «mayor», que se rellena solo con el tramo
  { id: "edad", titulo: "¿Cuántos años tienes?", opciones: [["menos_45", "Menos de 45"], ["45_59", "De 45 a 59"], ["60_64", "De 60 a 64"], ["65", "65 o más"]], si: () => conEdad() }
];
var previaDemo = () => {
  try {
    return /[?&]demo/.test(location.search) && /[?&]previa=1(&|$)/.test(location.search);
  } catch {
    return false;
  }
};
var conEdad = () => encendido("fuerza_45", previaDemo());
var TRAMOS_EDAD = GUSTOS.find((x) => x.id === "edad").opciones;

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

// web/src/logica/regalo.js
var MESES_REGALO = [3, 12];
var textoMeses = (m) => Number(m) === 12 ? "Un año" : `${Number(m)} meses`;
var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
var fechaConAnio = (iso) => {
  const [a, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
};
var limpio = (t, max) => String(t || "").replace(/\s+/g, " ").trim().slice(0, max);
var nombreDe = (t) => limpio(t, 60).split(" ")[0] || "";
function enlaceTarjeta(app, r) {
  const q = new URLSearchParams();
  q.set("codigo", r.codigo);
  q.set("meses", String(r.meses));
  if (limpio(r.para, 60)) q.set("para", limpio(r.para, 60));
  if (nombreDe(r.de)) q.set("de", nombreDe(r.de));
  if (r.caduca) q.set("hasta", String(r.caduca).slice(0, 10));
  return `${String(app || "").replace(/[?#].*$/, "").replace(/\/?$/, "/")}regalo.html#${q}`;
}
var ASUNTO_REGALO = "Tu regalo de FBE Esencial: el código y la tarjeta";
function mensajeRegalo(r, app) {
  const n = nombreDe(r.nombre), tarjeta = enlaceTarjeta(app, { ...r, de: r.nombre }), dura = Number(r.meses) === 12 ? "El año cuenta" : `Los ${r.meses} meses cuentan`;
  return {
    tarjeta,
    parrafos: [
      `${n ? `Hola, ${n}. ` : "Hola. "}Gracias por regalar FBE Esencial: ${textoMeses(r.meses).toLowerCase()}${limpio(r.para, 60) ? ` para ${limpio(r.para, 60)}` : ""}.`,
      `Su código es ${r.codigo}.${r.caduca ? ` Vale hasta el ${fechaConAnio(r.caduca)} y sirve una sola vez.` : " Sirve una sola vez."}`,
      `Aquí tienes la tarjeta, para imprimirla o mandarla por el móvil: ${tarjeta}`,
      `Para usarlo, basta con abrir el enlace o escanear la tarjeta y activar la cuenta. Empieza el lunes siguiente al día en que lo use. ${dura} desde ese lunes.`,
      "Es un pago único: no se renueva y a esa persona no se le cobra nada. Si ya entrena con FBE Esencial, puede usar el código en su cuenta de siempre.",
      "Si tienes cualquier duda, responde a este correo."
    ]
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
var planDe = (m, pm = null) => pm?.programa === "esencial" ? pm.plan === "dos" ? "dos" : "uno" : m?.plan === "dos" ? "dos" : null;
var conPlan = (plan) => plan ? { plan } : {};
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
      inicio: inicioDe(m, null, hoy),
      ...conPlan(planDe(m))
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
    baja_al_final: !!(o.cancel_at_period_end || corte),
    ...conPlan(planDe(m, pm))
  };
}
var EVENTOS_REGALO = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
function regaloDeEvento(ev) {
  const o = ev?.data?.object, m = o?.metadata || {};
  if (!o || !EVENTOS_REGALO.includes(ev?.type) || !deEsencial(o) || m.plan !== "regalo" || o.mode !== "payment") return null;
  if (o.status !== "complete" || o.payment_status !== "paid" || !MESES_REGALO.includes(Number(m.meses))) return null;
  const campo = (o.custom_fields || []).find((c) => c?.key === "para")?.text?.value;
  return { sesion: o.id, pago: id(o.payment_intent), meses: Number(m.meses), email: texto(o.customer_details?.email || o.customer_email, 254), nombre: texto(o.customer_details?.name, 120), para: texto(m.para || campo, 60) };
}
var devolucionDeEvento = (ev) => ev?.type === "charge.refunded" && ev.data?.object?.refunded === true ? id(ev.data.object.payment_intent) : null;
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
function correoRegalo(r, env = {}) {
  const { tarjeta, parrafos } = mensajeRegalo(r, appDe(env));
  const pastilla = `<span style="white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.02em;background:#efedfb;color:#2b1f7a;padding:1px 6px;border-radius:6px">${escapar(r.codigo)}</span>`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.55;color:#1d1b2e;max-width:560px">
${parrafos.map((t) => t.includes(tarjeta) ? `<p>${escapar(t.replace(tarjeta, "").replace(/:\s*$/, "."))}</p>
<p style="margin:24px 0"><a href="${escapar(tarjeta)}" style="display:inline-block;background:#4f3ad9;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">Ver e imprimir la tarjeta</a></p>` : `<p>${escapar(t).split(escapar(r.codigo)).join(pastilla)}</p>`).join("\n")}
<p style="color:#6b6880;font-size:13px">FBE Esencial · Fuerza Basada en Evidencia</p></div>`;
  return { asunto: ASUNTO_REGALO, texto: parrafos.join("\n\n"), html };
}
var mandarInvitacion = (r, { env, f = globalThis.fetch, sub }) => mandarCorreo(r.email, correoInvitacion(r, env), `alta-${sub}-${r.codigo}`, { env, f });
var mandarRegalo = (r, { env, f = globalThis.fetch, sesion }) => mandarCorreo(r.email, correoRegalo(r, env), `regalo-${sesion.slice(0, 80)}-${r.codigo}`, { env, f });
async function mandarCorreo(para, { asunto, texto: cuerpo, html }, clave, { env, f }) {
  if (!para || !env.RESEND_API_KEY || !env.AVISOS_REMITENTE) throw new Error("Falta la configuración del correo (RESEND_API_KEY y AVISOS_REMITENTE)");
  const resp = await f("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": clave },
    body: JSON.stringify({ from: env.AVISOS_REMITENTE, to: [para], reply_to: RESPONDER_A, subject: asunto, text: cuerpo, html }),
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
  const g = p ? null : regaloDeEvento(ev), devuelto = p || g ? null : devolucionDeEvento(ev);
  if (!p && !g && !devuelto) return json({ ok: true, ignorado: ev?.type || "evento" });
  const base = clienteBase(env, f);
  try {
    if (devuelto) return json({ ok: true, regalo_anulado: await base.rpc("regalo_anular", { p_pago: devuelto }) === true });
    if (g) {
      const r2 = await base.rpc("regalo_aplicar", { p: g });
      if (!r2?.ok) return json({ ok: false, error: r2?.error || "aplicar" }, 422);
      if (r2.codigo) {
        await mandarRegalo(r2, { env, f, sesion: g.sesion });
        await base.rpc("regalo_enviado", { p_sesion: g.sesion });
      }
      return json({ ok: true, regalo: true, meses: r2.meses, correo: !!r2.codigo });
    }
    const r = await base.rpc("stripe_aplicar", { p });
    if (!r?.ok) return json({ ok: false, error: r?.error || "aplicar" }, 422);
    if (r.codigo) {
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
