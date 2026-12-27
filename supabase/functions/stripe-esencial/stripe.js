// La función «stripe-esencial» (migración 137): FBE Esencial pagado en la web con Stripe, sin que Pelayo haga nada.
//   POST …/functions/v1/stripe-esencial  desde Stripe (webhook), con la cabecera Stripe-Signature. Se atienden:
//     checkout.session.completed            la reserva pagada (correo, nombre, nivel y pago): se crea su ficha y le llega
//                                            por correo su código para entrar (el mismo mensaje del alta a mano).
//     customer.subscription.created/updated el estado de la suscripción: si falla el cobro, su plan queda en pausa; si se
//                                            vuelve a cobrar, sigue; si se da de baja, se cierra al acabar lo pagado.
//     customer.subscription.deleted         la baja ya hecha.
//   Y, desde la migración 158 (27/12/2026):
//     el plan para dos                       metadata.plan = 'dos' en la suscripción y en su precio: la base lo apunta y la app deja
//                                            invitar a la segunda persona (esencial_dos_invitar).
//     checkout.session.completed de un regalo (mode 'payment', metadata.plan = 'regalo', metadata.meses = '3' | '12', metadata.para):
//                                            a quien lo compra le llega el código y la tarjeta para imprimir.
//     checkout.session.async_payment_succeeded  lo mismo, si el pago tarda en confirmarse.
//     charge.refunded                        la devolución entera de un regalo: el código deja de valer (o se cierra, si ya lo usaba).
//   Lo demás se responde con 200 y no se toca. Solo cuenta lo que lleva metadata.programa = 'esencial' (lo pone la web).
// Se despliega sin verificación de JWT (Stripe no tiene sesión): lo que vale es la firma del aviso.
// Secretos (los pone Pelayo en Supabase): STRIPE_WEBHOOK_SECRET (el «Signing secret» del webhook, whsec_…; si hay más de
// uno, separados por comas). Para el correo usa los de los avisos: RESEND_API_KEY, AVISOS_REMITENTE y APP_URL.
// Los avisos de prueba de Stripe (livemode: false) y las reservas de prueba de la web (tanda 'prueba-web', que allí no cuentan
// como plaza ni mandan correo) no se aplican salvo con STRIPE_PRUEBAS=1.
// Si algo falla responde 500: Stripe lo vuelve a mandar (durante unos días), y la base no repite lo ya hecho.
import { clienteBase, claveServicio } from '../enviar-notificaciones/envio.js';
import { mensajeInvitacion, enlaceInvitacion, ASUNTO_ESENCIAL } from '../../../web/src/logica/esencial-altas.js';
import { mensajeRegalo, ASUNTO_REGALO, MESES_REGALO } from '../../../web/src/logica/regalo.js';
import { fechaMadrid, lunesDe, sumarDias } from '../../../web/src/logica/fechas.js';

const MAX_CUERPO = 256 * 1024;
const ESPERA_MS = 10000;
export const TOLERANCIA_S = 300;
export const APP_POR_DEFECTO = 'https://atletas.fuerzabasadaenevidencia.com/';
export const RESPONDER_A = 'pelayofbe@fuerzabasadaenevidencia.com';
// El lunes en que empieza cada tanda (el de billing_cycle_anchor en fuerzabasadaenevidencia.com: fuente/formularios/funciones/esencial.mjs).
// Una tanda nueva: una línea más (o que la web mande metadata.inicio 'AAAA-MM-DD').
export const TANDAS = { 'fundador-2027-01': '2027-01-11' };
export const TANDA_PRUEBA = 'prueba-web';
export const EVENTOS = ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'];

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const texto = (x, max = 200) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, max) : null);
const id = (x) => (typeof x === 'string' ? x : (x && typeof x.id === 'string' ? x.id : null));

// ---------------------------------------------------------------- la firma (como la comprueba la librería de Stripe)
const hexDe = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
function iguales(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function firmar(crudo, secreto, t) {
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hexDe(await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(`${t}.${crudo}`)));
}
// cabecera: «t=1700000000,v1=…,v1=…» (puede traer más de una v1 mientras se cambia el secreto)
export async function firmaValida(crudo, cabecera, secretos, ahora = Date.now()) {
  const partes = String(cabecera || '').split(',').map((x) => x.trim().split('='));
  const t = partes.find(([k]) => k === 't')?.[1];
  const v1 = partes.filter(([k, v]) => k === 'v1' && /^[0-9a-f]{64}$/.test(v || '')).map(([, v]) => v);
  const claves = String(secretos || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!/^\d{1,12}$/.test(t || '') || !v1.length || !claves.length) return false;
  if (Math.abs(ahora / 1000 - Number(t)) > TOLERANCIA_S) return false;
  for (const s of claves) {
    const esperada = await firmar(crudo, s, t);
    if (v1.some((v) => iguales(v, esperada))) return true;
  }
  return false;
}

// ---------------------------------------------------------------- el aviso → lo que se le pasa a stripe_aplicar
// Su lunes de inicio: el de su tanda; si no, el del primer cobro (billing_cycle_anchor), si aún no ha llegado
export function inicioDe(meta = {}, ancla = null, hoy = fechaMadrid()) {
  if (FECHA.test(String(meta?.inicio || ''))) return meta.inicio;
  if (TANDAS[meta?.tanda]) return TANDAS[meta.tanda];
  if (!Number.isFinite(Number(ancla)) || !ancla) return null;
  const dia = fechaMadrid(new Date(Number(ancla) * 1000));
  if (dia <= hoy) return null;
  const lunes = lunesDe(dia);
  return lunes === dia ? dia : sumarDias(lunes, 7);
}

const deEsencial = (o) => o?.metadata?.programa === 'esencial';
// (158) para uno o para dos: si el precio es de FBE Esencial, manda él (puede cambiar en el portal); si no, los datos de la suscripción
const planDe = (m, pm = null) => (pm?.programa === 'esencial' ? (pm.plan === 'dos' ? 'dos' : 'uno') : m?.plan === 'dos' ? 'dos' : null);
const conPlan = (plan) => (plan ? { plan } : {});
const nivelDe = (m) => (m?.nivel === 'nut' || m?.nivel === 'ent' ? m.nivel : null);
const pagoDe = (m) => (m?.pago === 'm' || m?.pago === 'a' ? m.pago : null);
const instante = (s) => (Number.isFinite(Number(s)) && Number(s) > 0 ? new Date(Number(s) * 1000).toISOString() : null);

// Devuelve el objeto para stripe_aplicar, o null si el aviso no es de FBE Esencial (o no viene al caso)
export function desdeEvento(ev, hoy = fechaMadrid()) {
  const o = ev?.data?.object;
  if (!o || !EVENTOS.includes(ev?.type) || !deEsencial(o)) return null;
  const m = o.metadata || {};
  if (ev.type === 'checkout.session.completed') {
    if (o.mode !== 'subscription' || o.status !== 'complete' || !id(o.subscription)) return null;
    return {
      sub: id(o.subscription), cliente: id(o.customer), email: texto(o.customer_details?.email || o.customer_email, 254),
      nombre: texto(o.customer_details?.name, 120), nivel: nivelDe(m), pago: pagoDe(m), inicio: inicioDe(m, null, hoy), ...conPlan(planDe(m)),
    };
  }
  // customer.subscription.*: el estado (y cuándo lo dijo Stripe: los avisos pueden llegar desordenados). El nivel y el pago,
  // del precio que tiene ahora (si cambia de plan en el portal, el precio cambia y los datos de la suscripción no)
  if (!/^sub_/.test(String(o.id || ''))) return null;
  const linea = o.items?.data?.[0] || {};
  const pm = (linea.price || linea.plan)?.metadata || {};
  // La baja: antes, Stripe marcaba cancel_at_period_end; ahora, al darse de baja en su portal, deja eso en false y pone la fecha en
  // cancel_at (visto el 25/12/2026). Vale cualquiera de los dos; si hay fecha, es hasta cuándo sigue
  const corte = Number(o.cancel_at) > 0 ? o.cancel_at : null;
  const fin = corte ?? o.current_period_end ?? linea.current_period_end ?? null;
  return {
    sub: o.id, cliente: id(o.customer), nivel: nivelDe(pm) || nivelDe(m), pago: pagoDe(pm) || pagoDe(m), estado_stripe: texto(o.status, 40),
    evento: instante(ev.created) || new Date().toISOString(), inicio: inicioDe(m, o.billing_cycle_anchor, hoy),
    fin_periodo: instante(fin), baja_al_final: !!(o.cancel_at_period_end || corte), ...conPlan(planDe(m, pm)),
  };
}

// (158) Un regalo pagado → lo que se le pasa a regalo_aplicar; o null. «para»: de los datos o de un campo del pago con esa clave
export const EVENTOS_REGALO = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
export function regaloDeEvento(ev) {
  const o = ev?.data?.object, m = o?.metadata || {};
  if (!o || !EVENTOS_REGALO.includes(ev?.type) || !deEsencial(o) || m.plan !== 'regalo' || o.mode !== 'payment') return null;
  if (o.status !== 'complete' || o.payment_status !== 'paid' || !MESES_REGALO.includes(Number(m.meses))) return null;
  const campo = (o.custom_fields || []).find((c) => c?.key === 'para')?.text?.value;
  return { sesion: o.id, pago: id(o.payment_intent), meses: Number(m.meses), email: texto(o.customer_details?.email || o.customer_email, 254), nombre: texto(o.customer_details?.name, 120), para: texto(m.para || campo, 60) };
}
// La devolución entera de un cobro → su pago (la base mira si era de un regalo); una parcial no cambia nada
export const devolucionDeEvento = (ev) => (ev?.type === 'charge.refunded' && ev.data?.object?.refunded === true ? id(ev.data.object.payment_intent) : null);

// ---------------------------------------------------------------- el correo de la invitación
const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const appDe = (env) => String(env?.APP_URL || '').split(',').map((x) => x.trim()).filter(Boolean)[0] || APP_POR_DEFECTO;
export function correoInvitacion(r, env = {}) {
  const url = appDe(env);
  const enlace = enlaceInvitacion(url, r.codigo, true);
  const cuerpo = mensajeInvitacion({ nombre: r.nombre, codigo: r.codigo, url, esencial: true, inicio: r.inicio || null, caduca: r.caduca || null });
  // El HTML: el mismo texto, con el enlace como enlace (y como botón). (primer lunes, 18/12/2026) el código, entero en una
  // línea y en una pastilla, para leerlo y copiarlo sin que se parta en el móvil; el enlace largo se parte donde haga falta
  const pastilla = (t) => t.split(escapar(r.codigo)).join(`<span style="white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.02em;background:#efedfb;color:#2b1f7a;padding:1px 6px;border-radius:6px">${escapar(r.codigo)}</span>`);
  const partes = cuerpo.split(enlace).map((t) => pastilla(escapar(t)));
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.55;color:#1d1b2e;max-width:560px">
<p>${partes.join(`<a href="${escapar(enlace)}" style="color:#4f3ad9;word-break:break-all">${escapar(enlace)}</a>`)}</p>
<p style="margin:24px 0"><a href="${escapar(enlace)}" style="display:inline-block;background:#4f3ad9;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">Activa tu cuenta</a></p>
<p style="color:#6b6880;font-size:13px">FBE Esencial · Fuerza Basada en Evidencia</p></div>`;
  return { asunto: ASUNTO_ESENCIAL, texto: cuerpo, html };
}

// (158) El correo del regalo, a quien lo compra: el código en su pastilla y el botón de la tarjeta
export function correoRegalo(r, env = {}) {
  const { tarjeta, parrafos } = mensajeRegalo(r, appDe(env));
  const pastilla = `<span style="white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;letter-spacing:.02em;background:#efedfb;color:#2b1f7a;padding:1px 6px;border-radius:6px">${escapar(r.codigo)}</span>`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.55;color:#1d1b2e;max-width:560px">
${parrafos.map((t) => (t.includes(tarjeta)
    ? `<p>${escapar(t.replace(tarjeta, '').replace(/:\s*$/, '.'))}</p>\n<p style="margin:24px 0"><a href="${escapar(tarjeta)}" style="display:inline-block;background:#4f3ad9;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">Ver e imprimir la tarjeta</a></p>`
    : `<p>${escapar(t).split(escapar(r.codigo)).join(pastilla)}</p>`)).join('\n')}
<p style="color:#6b6880;font-size:13px">FBE Esencial · Fuerza Basada en Evidencia</p></div>`;
  return { asunto: ASUNTO_REGALO, texto: parrafos.join('\n\n'), html };
}

export const mandarInvitacion = (r, { env, f = globalThis.fetch, sub }) => mandarCorreo(r.email, correoInvitacion(r, env), `alta-${sub}-${r.codigo}`, { env, f });
export const mandarRegalo = (r, { env, f = globalThis.fetch, sesion }) => mandarCorreo(r.email, correoRegalo(r, env), `regalo-${sesion.slice(0, 80)}-${r.codigo}`, { env, f });
async function mandarCorreo(para, { asunto, texto: cuerpo, html }, clave, { env, f }) {
  if (!para || !env.RESEND_API_KEY || !env.AVISOS_REMITENTE) throw new Error('Falta la configuración del correo (RESEND_API_KEY y AVISOS_REMITENTE)');
  const resp = await f('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': clave },
    body: JSON.stringify({ from: env.AVISOS_REMITENTE, to: [para], reply_to: RESPONDER_A, subject: asunto, text: cuerpo, html }),
    signal: AbortSignal.timeout(ESPERA_MS),
  });
  const detalle = await resp.text().catch(() => '');
  if (!resp.ok) throw new Error(`Resend: HTTP ${resp.status} ${detalle.slice(0, 200)}`);
  return true;
}

// ---------------------------------------------------------------- la función
export async function atender(req, { env = {}, f = globalThis.fetch, ahora = Date.now() } = {}) {
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ ok: false, error: 'config_stripe' }, 500);
  if (!env.SUPABASE_URL || !claveServicio(env)) return json({ ok: false, error: 'config' }, 500);
  if (Number(req.headers.get('content-length') || 0) > MAX_CUERPO) return json({ ok: false, error: 'tamano' }, 413);
  const crudo = await req.text();
  if (new TextEncoder().encode(crudo).length > MAX_CUERPO) return json({ ok: false, error: 'tamano' }, 413);
  if (!(await firmaValida(crudo, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET, ahora))) return json({ ok: false, error: 'firma' }, 400);
  let ev;
  try { ev = JSON.parse(crudo); } catch { return json({ ok: false, error: 'json' }, 400); }
  const prueba = ev?.livemode === false || ev?.data?.object?.metadata?.tanda === TANDA_PRUEBA;
  if (prueba && env.STRIPE_PRUEBAS !== '1') return json({ ok: true, ignorado: 'prueba' });
  const p = desdeEvento(ev, fechaMadrid(new Date(ahora)));
  const g = p ? null : regaloDeEvento(ev), devuelto = p || g ? null : devolucionDeEvento(ev);
  if (!p && !g && !devuelto) return json({ ok: true, ignorado: ev?.type || 'evento' });

  const base = clienteBase(env, f);
  try {
    if (devuelto) return json({ ok: true, regalo_anulado: (await base.rpc('regalo_anular', { p_pago: devuelto })) === true });
    if (g) {
      const r = await base.rpc('regalo_aplicar', { p: g });
      if (!r?.ok) return json({ ok: false, error: r?.error || 'aplicar' }, 422);
      if (r.codigo) {
        await mandarRegalo(r, { env, f, sesion: g.sesion });
        await base.rpc('regalo_enviado', { p_sesion: g.sesion });
      }
      return json({ ok: true, regalo: true, meses: r.meses, correo: !!r.codigo });
    }
    const r = await base.rpc('stripe_aplicar', { p });
    if (!r?.ok) return json({ ok: false, error: r?.error || 'aplicar' }, 422);
    if (r.codigo) {
      await mandarInvitacion(r, { env, f, sub: p.sub });
      await base.rpc('stripe_invitacion_enviada', { p_sub: p.sub });
    }
    const { codigo, ...sinCodigo } = r;  // (el código no sale en la respuesta: Stripe la guarda en su registro)
    return json({ ...sinCodigo, ok: true, invitacion: !!codigo });
  } catch (e) {
    console.error('stripe-esencial:', String(e?.message || e));
    return json({ ok: false, error: 'interno' }, 500);
  }
}
