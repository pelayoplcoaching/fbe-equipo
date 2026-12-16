// (FBE Esencial en el App Store, 15/12/2026) Lo que comparten la app (ui/esencial-compra.js), la función apple-compras
// (supabase/functions/apple-compras) y las pruebas: los cuatro productos, cuándo está abierta la compra, el lunes en que
// empieza quien compra, cómo leer lo que manda Apple y la firma para preguntarle. Decisiones de Pelayo (15/12, 11:20; doc
// «claude/esencial-app-store.md»): la compra se abre con el vídeo del 3/1 y cada uno empieza el lunes siguiente a su compra
// (el primero, el 11/1); precio normal; sin prueba gratis.
import { lunesDe, sumarDias } from './fechas.js';

export const BUNDLE_APP = 'com.fuerzabasadaenevidencia.equipo';
// id del producto en App Store Connect → nivel y periodo (los de nutrición, nivel más alto del grupo)
export const PRODUCTOS_APPLE = {
  'fbe.esencial.nutricion.mensual': { nivel: 'nutricion', periodo: 'mensual', meses: 1 },
  'fbe.esencial.nutricion.anual': { nivel: 'nutricion', periodo: 'anual', meses: 12 },
  'fbe.esencial.entrenamiento.mensual': { nivel: 'entrenamiento', periodo: 'mensual', meses: 1 },
  'fbe.esencial.entrenamiento.anual': { nivel: 'entrenamiento', periodo: 'anual', meses: 12 },
};
export const IDS_APPLE = Object.keys(PRODUCTOS_APPLE);
export const productoApple = (id) => PRODUCTOS_APPLE[id] || null;

// La compra se abre el domingo 3/1/2027 (el vídeo); en pruebas (TestFlight, el revisor de Apple), siempre
export const ABIERTA_DESDE = '2027-01-03';
export const PRIMER_LUNES = '2027-01-11';
export const compraAbierta = ({ hoy, entorno } = {}) => entorno === 'sandbox' || entorno === 'xcode' || (!!hoy && hoy >= ABIERTA_DESDE);

// El lunes en que empieza: el siguiente al día de la compra (aunque compre un lunes: le da tiempo al cuestionario) y nunca
// antes del 11/1. dia: 'AAAA-MM-DD' (hora de Madrid)
export function lunesDeInicio(dia, minimo = PRIMER_LUNES) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia || ''))) return null;
  const siguiente = sumarDias(lunesDe(dia), 7);
  return siguiente < minimo ? minimo : siguiente;
}

// ---------------------------------------------------------------- lo que manda Apple
// El cuerpo de un JWS (sin comprobar la firma: lo que vale es lo que se le pregunta después a Apple)
export function leerJws(jws) {
  const partes = String(jws || '').split('.');
  if (partes.length !== 3 || !partes[1]) return null;
  try {
    const b64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const x = JSON.parse(new TextDecoder().decode(bytes));
    return x && typeof x === 'object' ? x : null;
  } catch { return null; }
}

// El estado de una suscripción en la App Store Server API (status: 1 activa, 2 caducada, 3 reintentando el cobro, 4 en el
// periodo de gracia, 5 revocada) → el nuestro. Con acceso: activa y en gracia.
const ESTADOS = { 1: 'activa', 2: 'caducada', 3: 'reintentando', 4: 'en_gracia', 5: 'revocada' };
export const estadoApple = (status) => ESTADOS[Number(status)] || null;
export const conAcceso = (estado) => estado === 'activa' || estado === 'en_gracia';

// De la respuesta de /inApps/v1/subscriptions/{id}: la suscripción de esta compra (su transacción original), con su estado,
// su producto, hasta cuándo, si se renueva y para qué cuenta. null si no está o no es de esta app.
export function suscripcionDe(respuesta, originalId) {
  if (!respuesta || respuesta.bundleId !== BUNDLE_APP) return null;
  for (const g of respuesta.data || []) {
    for (const u of g.lastTransactions || []) {
      if (String(u.originalTransactionId) !== String(originalId)) continue;
      const t = leerJws(u.signedTransactionInfo) || {};
      const r = leerJws(u.signedRenewalInfo) || {};
      if (t.bundleId && t.bundleId !== BUNDLE_APP) return null;
      const estado = t.revocationDate ? 'revocada' : estadoApple(u.status);
      // (en el periodo de gracia de facturación, la compra ya caducó: vale hasta el final de la gracia)
      const hasta = estado === 'en_gracia' && Number.isFinite(r.gracePeriodExpiresDate) ? r.gracePeriodExpiresDate : t.expiresDate;
      return {
        original: String(u.originalTransactionId),
        transaccion: t.transactionId ? String(t.transactionId) : null,
        producto: t.productId || null,
        estado,
        caduca: Number.isFinite(hasta) ? new Date(hasta).toISOString() : null,
        renueva: r.autoRenewStatus === 1,
        cuenta: t.appAccountToken ? String(t.appAccountToken).toLowerCase() : null,
        entorno: respuesta.environment === 'Sandbox' ? 'Sandbox' : 'Production',
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------- preguntar a Apple (App Store Server API)
export const TIENDA = { produccion: 'https://api.storekit.itunes.apple.com', sandbox: 'https://api.storekit-sandbox.itunes.apple.com' };
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const texto64 = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
function pemABytes(pem) {
  const b = String(pem || '').replace(/-----[^-]+-----/g, '').replace(/\\n/g, '').replace(/\s+/g, '');
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}
// (134, 1.0.5 punto 14) El «client_secret» de Entrar con Apple: firmado (ES256) con la clave «Sign in with Apple» de
// Apple Developer (.p8). Sirve para canjear el código de la entrada por su permiso y para retirarlo al borrar la cuenta.
// Vale 10 minutos (Apple deja hasta seis meses: no hace falta más).
export const APPLE_ID = 'https://appleid.apple.com';
export async function firmaEntrar({ clave, claveId, equipo, ahora = Date.now(), sutil = globalThis.crypto.subtle }) {
  const k = await sutil.importKey('pkcs8', pemABytes(clave), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const iat = Math.floor(ahora / 1000);
  const cabecera = texto64({ alg: 'ES256', kid: claveId });
  const cuerpo = texto64({ iss: equipo, iat, exp: iat + 600, aud: APPLE_ID, sub: BUNDLE_APP });
  const firma = await sutil.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(`${cabecera}.${cuerpo}`));
  return `${cabecera}.${cuerpo}.${b64url(firma)}`;
}
// ¿Es de esta cuenta? sub: el de Apple (del id_token); usuario: el de Supabase (/auth/v1/user), con sus identidades
export const esSuAppleId = (sub, usuario) => !!sub && (usuario?.identities || []).some((i) => i?.provider === 'apple' && (String(i.identity_data?.sub || i.id || '') === String(sub)));

// La firma (ES256) con la clave de compras de App Store Connect (.p8). Vale 20 minutos.
export async function firmaTienda({ clave, claveId, emisor, ahora = Date.now(), sutil = globalThis.crypto.subtle }) {
  const k = await sutil.importKey('pkcs8', pemABytes(clave), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const iat = Math.floor(ahora / 1000);
  const cabecera = texto64({ alg: 'ES256', kid: claveId, typ: 'JWT' });
  const cuerpo = texto64({ iss: emisor, iat, exp: iat + 1200, aud: 'appstoreconnect-v1', bid: BUNDLE_APP });
  const firma = await sutil.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(`${cabecera}.${cuerpo}`));
  return `${cabecera}.${cuerpo}.${b64url(firma)}`;
}
