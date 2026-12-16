// La función «apple-compras» (migración 133): FBE Esencial comprado con Apple.
//   POST …/functions/v1/apple-compras  desde la app, con su sesión (Authorization) y { jws: [ … ] }: las compras que el
//        iPhone dice que tiene. De cada una solo se lee su id; lo que vale se le pregunta a Apple (App Store Server API)
//        y, si es de esta cuenta, se apunta y se da de alta (apple_aplicar). Responde { ok, acceso, nivel?, nueva? }.
//   POST …/functions/v1/apple-compras  desde Apple (App Store Server Notifications v2), con { signedPayload }: una
//        renovación, una baja, una devolución… Se vuelve a preguntar a Apple el estado de esa suscripción y se aplica.
// Se despliega sin verificación de JWT (Apple no tiene sesión): la sesión de la app la comprueba la propia función.
// Secretos (los pone Pelayo en Supabase): APPLE_COMPRAS_CLAVE (el .p8 de la clave de compras de App Store Connect),
// APPLE_COMPRAS_CLAVE_ID y APPLE_COMPRAS_EMISOR (el «Issuer ID»).
// (134, 1.0.5 punto 14) Entrar con Apple: Apple pide retirar el permiso al borrar la cuenta.
//   POST …/apple-compras  desde la app, con su sesión y { codigo }: el código que da el iPhone al entrar con Apple. Se
//        canjea en Apple por su permiso (refresh token) y se guarda aparte (apple_tokens, solo el servidor lo lee).
//   POST …/apple-compras  desde la app del coach, con su sesión y { revocar: id de la solicitud de borrado }: antes de
//        cerrarla, se retira en Apple el permiso de esa cuenta y se borra.
//   Secretos: APPLE_ENTRAR_CLAVE (el .p8 de la clave «Sign in with Apple»), APPLE_ENTRAR_CLAVE_ID y APPLE_EQUIPO (el Team ID).
//   Sin ellos (o sin la 134), no hace nada y la app sigue: { ok: true, sin_config: true }.
import { clienteBase, claveServicio } from '../enviar-notificaciones/envio.js';
import { BUNDLE_APP, PRODUCTOS_APPLE, TIENDA, leerJws, suscripcionDe, conAcceso, firmaTienda, lunesDeInicio, APPLE_ID, firmaEntrar, esSuAppleId } from '../../../web/src/logica/compras-apple.js';
import { fechaMadrid } from '../../../web/src/logica/fechas.js';

const MAX_CUERPO = 64 * 1024;
const ESPERA_MS = 10000;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
const ID = /^[0-9]{1,30}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Preguntar a Apple por una compra: primero en producción y, si no la conoce, en sandbox (TestFlight y el revisor)
export async function preguntarApple(id, { env, f = globalThis.fetch, firma = null } = {}) {
  const token = firma || await firmaTienda({ clave: env.APPLE_COMPRAS_CLAVE, claveId: env.APPLE_COMPRAS_CLAVE_ID, emisor: env.APPLE_COMPRAS_EMISOR });
  for (const base of [TIENDA.produccion, TIENDA.sandbox]) {
    const r = await f(`${base}/inApps/v1/subscriptions/${id}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(ESPERA_MS) });
    if (r.status === 404) continue;  // (no la conoce este entorno)
    if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
    return r.json();
  }
  return null;
}

// Apuntar lo que dice Apple de una compra (originalId, o el id de cualquier transacción suya) para esa cuenta
async function aplicar(base, sus, usuario, aviso) {
  if (!sus || !PRODUCTOS_APPLE[sus.producto] || !sus.estado) return { ok: false, error: 'compra' };
  return base.rpc('apple_aplicar', {
    p_usuario: usuario, p_original: sus.original, p_producto: sus.producto, p_estado: sus.estado, p_caduca: sus.caduca,
    p_renueva: sus.renueva, p_entorno: sus.entorno, p_transaccion: sus.transaccion, p_aviso: aviso || null,
    p_inicio: lunesDeInicio(fechaMadrid()),
  });
}

// (134) Canjear el código de la entrada por su permiso, y retirarlo
const conEntrar = (env, firmaE) => !!firmaE || !!(env.APPLE_ENTRAR_CLAVE && env.APPLE_ENTRAR_CLAVE_ID && env.APPLE_EQUIPO);
const secretoEntrar = (env, firmaE) => firmaE || firmaEntrar({ clave: env.APPLE_ENTRAR_CLAVE, claveId: env.APPLE_ENTRAR_CLAVE_ID, equipo: env.APPLE_EQUIPO });
const formulario = (d) => new URLSearchParams(d).toString();
export async function canjearCodigo(codigo, { env, f = globalThis.fetch, firmaE = null } = {}) {
  const r = await f(`${APPLE_ID}/auth/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formulario({ client_id: BUNDLE_APP, client_secret: await secretoEntrar(env, firmaE), code: codigo, grant_type: 'authorization_code' }), signal: AbortSignal.timeout(ESPERA_MS) });
  if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
  return r.json();
}
export async function retirarPermiso(token, { env, f = globalThis.fetch, firmaE = null } = {}) {
  const r = await f(`${APPLE_ID}/auth/revoke`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formulario({ client_id: BUNDLE_APP, client_secret: await secretoEntrar(env, firmaE), token, token_type_hint: 'refresh_token' }), signal: AbortSignal.timeout(ESPERA_MS) });
  if (!r.ok) throw new Error(`Apple: HTTP ${r.status}`);
  return true;
}
const sin134 = (e) => /apple_(guardar_token|token_de_solicitud|quitar_token)|PGRST202|42883/.test(String(e?.message || e));

export async function atender(req, { env = {}, f = globalThis.fetch, firma = null, firmaE = null } = {}) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  if (!env.SUPABASE_URL || !claveServicio(env)) return json({ ok: false, error: 'config' }, 500);
  if (!firma && !(env.APPLE_COMPRAS_CLAVE && env.APPLE_COMPRAS_CLAVE_ID && env.APPLE_COMPRAS_EMISOR)) return json({ ok: false, error: 'config_apple' }, 500);
  if (Number(req.headers.get('content-length') || 0) > MAX_CUERPO) return json({ ok: false, error: 'tamano' }, 413);
  const crudo = await req.text();
  if (new TextEncoder().encode(crudo).length > MAX_CUERPO) return json({ ok: false, error: 'tamano' }, 413);
  let cuerpo;
  try { cuerpo = JSON.parse(crudo || '{}'); } catch { return json({ ok: false, error: 'json' }, 400); }
  const base = clienteBase(env, f);
  const opts = { env, f, firma };

  try {
    // ---- Un aviso de Apple
    if (typeof cuerpo?.signedPayload === 'string') {
      const aviso = leerJws(cuerpo.signedPayload);
      if (!aviso) return json({ ok: false, error: 'aviso' }, 400);
      if (aviso.notificationType === 'TEST') return json({ ok: true, prueba: true });
      const datos = aviso.data || {};
      if (datos.bundleId && datos.bundleId !== BUNDLE_APP) return json({ ok: true, otra_app: true });
      const t = leerJws(datos.signedTransactionInfo);
      const original = t?.originalTransactionId != null ? String(t.originalTransactionId) : null;
      if (!original || !ID.test(original)) return json({ ok: true, sin_compra: true });
      const sus = suscripcionDe(await preguntarApple(original, opts), original);
      if (!sus) return json({ ok: true, desconocida: true });
      const usuario = sus.cuenta && UUID.test(sus.cuenta) ? sus.cuenta : await base.rpc('apple_cuenta_de', { p_original: original });
      if (!usuario) return json({ ok: true, sin_cuenta: true });
      const tipo = [aviso.notificationType, aviso.subtype].filter(Boolean).join('/');
      const r = await aplicar(base, sus, usuario, tipo);
      return json({ ok: true, aplicado: !!r?.ok });
    }

    // ---- La app: con la sesión de quien compra
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    const yo = token ? await base.usuario(token) : null;
    if (!yo?.id) return json({ ok: false, error: 'sesion' }, 401);
    // ---- (134) Entrar con Apple: guardar su permiso (solo si el código es de su cuenta de Apple)
    if (typeof cuerpo?.codigo === 'string') {
      if (!conEntrar(env, firmaE)) return json({ ok: true, sin_config: true });
      const codigo = cuerpo.codigo.trim();
      if (!/^[A-Za-z0-9._-]{10,512}$/.test(codigo)) return json({ ok: false, error: 'codigo' }, 422);
      const t = await canjearCodigo(codigo, { env, f, firmaE });
      const sub = leerJws(t?.id_token)?.sub;
      if (!t?.refresh_token || !esSuAppleId(sub, yo)) return json({ ok: false, error: 'ajeno' }, 403);
      try { return json({ ok: true, guardado: (await base.rpc('apple_guardar_token', { p_usuario: yo.id, p_token: t.refresh_token })) === true }); }
      catch (e) { if (sin134(e)) return json({ ok: true, sin_config: true }); throw e; }
    }
    // ---- (134) El coach, antes de cerrar una solicitud de borrado: retirar el permiso de Apple de esa cuenta
    if (typeof cuerpo?.revocar === 'string') {
      if (!UUID.test(cuerpo.revocar)) return json({ ok: false, error: 'solicitud' }, 422);
      if (!conEntrar(env, firmaE)) return json({ ok: true, sin_config: true });
      let d;
      try { d = await base.rpc('apple_token_de_solicitud', { p_coach: yo.id, p_solicitud: cuerpo.revocar }); }
      catch (e) { if (sin134(e)) return json({ ok: true, sin_config: true }); throw e; }
      if (!d?.token || !UUID.test(String(d.usuario || ''))) return json({ ok: true, sin_permiso: true });
      await retirarPermiso(d.token, { env, f, firmaE });
      await base.rpc('apple_quitar_token', { p_usuario: d.usuario });
      return json({ ok: true, retirado: true });
    }
    const lista = (Array.isArray(cuerpo?.jws) ? cuerpo.jws : [cuerpo?.jws]).filter((x) => typeof x === 'string').slice(0, 8);
    if (!lista.length) return json({ ok: false, error: 'compra' }, 422);
    let res = { ok: true, acceso: false };
    for (const jws of lista) {
      const t = leerJws(jws);
      const original = t?.originalTransactionId != null ? String(t.originalTransactionId) : null;
      if (!original || !ID.test(original)) continue;
      const sus = suscripcionDe(await preguntarApple(original, opts), original);
      // (solo lo que se compró con esta cuenta: el id de la cuenta va dentro de la compra)
      if (!sus || sus.cuenta !== String(yo.id).toLowerCase()) { res = { ...res, ajena: true }; continue; }
      const r = await aplicar(base, sus, yo.id, 'app');
      if (r?.ok) {
        if (r.seguimiento || r.coach) res = { ...res, ...(r.seguimiento ? { seguimiento: true } : { coach: true }) };
        if (conAcceso(sus.estado)) res = { ...res, acceso: true, nivel: PRODUCTOS_APPLE[sus.producto].nivel, ...(r.nueva ? { nueva: true } : {}) };
      } else if (r?.error === 'otra_cuenta') res = { ...res, ajena: true };
    }
    return json(res);
  } catch (e) {
    return json({ ok: false, error: 'apple', detalle: String(e?.message || e).slice(0, 120) }, 502);
  }
}
