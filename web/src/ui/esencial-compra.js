// (FBE Esencial en el App Store, 15/12/2026) La compra de Apple desde la web: el puente con FbeApp (Compras.swift) y con la
// función apple-compras. La app nunca da nada por comprado: cada compra se manda al servidor, que se la pregunta a Apple y
// da de alta la cuenta (migración 133). Lo usan la pantalla de los planes (EsencialCompra.jsx), la entrada sin código
// (Entrada.jsx) y App.jsx (al abrir, lo que el iPhone tiene pagado; y las renovaciones que llegan con la app abierta).
import { pluginNativo } from './nativo.js';
import { IDS_APPLE, PRODUCTOS_APPLE, compraAbierta } from '../logica/compras-apple.js';
import { fechaMadrid } from '../logica/fechas.js';

const A = () => pluginNativo('FbeApp');
// La app de iPhone que trae la compra (1.0.5 en adelante); en las de antes, FBE Esencial sigue solo en la web
export const conComprasApple = () => !!A()?.comprasProductos;

let entornoP = null;
export const entorno = () => (entornoP ||= Promise.resolve(A()?.comprasEntorno?.()).then((r) => r?.entorno || 'produccion').catch(() => 'produccion'));
// ¿Se puede comprar ya? Desde el 3/1; en TestFlight y para el revisor de Apple, siempre
export async function compraAbiertaAhora() {
  if (!conComprasApple()) return false;
  return compraAbierta({ hoy: fechaMadrid(), entorno: await entorno() });
}

// Los cuatro planes con su precio de Apple (en la moneda de su país), en el orden de la pantalla
export async function planes() {
  const r = await Promise.resolve(A()?.comprasProductos?.({ ids: IDS_APPLE })).catch(() => null);
  const porId = new Map((r?.productos || []).map((p) => [p.id, p]));
  // (15/12/2026, compra de prueba de Pelayo) lo nuestro (nivel, periodo 'mensual'/'anual', meses) va DESPUÉS de lo de Apple:
  // el iPhone manda también «periodo» ('mes'/'año') y, delante, pisaba el nuestro; ningún plan casaba y no se podía comprar
  return IDS_APPLE.filter((id) => porId.has(id)).map((id) => ({ ...porId.get(id), ...PRODUCTOS_APPLE[id], id }));
}

// Mandar al servidor lo que dice el iPhone que está pagado: { ok, acceso, nivel?, nueva?, ajena? }
async function alServidor(backend, jws) {
  const lista = (Array.isArray(jws) ? jws : [jws]).filter(Boolean);
  if (!lista.length) return { ok: true, acceso: false };
  return backend.funcion('apple-compras', { jws: lista });
}

// Comprar: { estado: 'hecha' | 'cancelada' | 'pendiente' | 'error', acceso?, nueva?, motivo? }
export async function comprar(backend, id, cuentaId) {
  const r = await Promise.resolve(A()?.comprasComprar?.({ id, cuenta: cuentaId })).catch(() => null);
  if (!r) return { estado: 'error', motivo: 'tienda' };
  if (r.estado !== 'hecha') return r;
  // (si el servidor no contesta ahora, la compra ya es suya: se vuelve a mandar al abrir la app)
  const s = await alServidor(backend, r.jws).catch(() => null);
  return { estado: 'hecha', acceso: !!s?.acceso, nueva: !!s?.nueva, servidor: !!s };
}

// Lo que el iPhone tiene pagado ahora, al servidor (al abrir la app y tras «Restaurar compras»)
export async function sincronizar(backend, { restaurar = false } = {}) {
  const r = await Promise.resolve(restaurar ? A()?.comprasRestaurar?.() : A()?.comprasActivas?.()).catch(() => null);
  const jws = (r?.compras || []).map((c) => c.jws);
  if (!jws.length) return { ok: true, acceso: false, ninguna: true };
  return (await alServidor(backend, jws).catch(() => null)) || { ok: false };
}

// La hoja de Apple para cambiar de plan o darse de baja
export const gestionar = () => Promise.resolve(A()?.comprasGestionar?.()).catch(() => null);

// Lo que avisa Apple con la app abierta (una renovación, una compra que estaba pendiente de aprobar): al servidor
let escuchando = null;
export function escucharCompras(backend, alCambiar = null) {
  const P = A();
  if (escuchando || !P?.addListener) return;
  escuchando = Promise.resolve(P.addListener('compra', async (e) => {
    const s = await alServidor(backend, e?.jws).catch(() => null);
    if (s) alCambiar?.(s);
  })).catch(() => { escuchando = null; });
}

// (16/12/2026, propuesta de la 1.0.5, punto 4: «Comprar desde la tienda») Las compras promocionadas: quien toca un plan en la
// página de la app en el App Store abre la app con ese plan. El iPhone lo pasa en el evento «compraTienda» ({ id }, desde la
// compilación 36: PurchaseIntent de StoreKit 2). La app no compra sola (hace falta la cuenta, que va en la compra): lo
// guarda en este iPhone dos días y la pantalla de los planes sale con ese plan elegido (también tras la llegada y la cuenta).
export const CLAVE_TIENDA = 'fbe-compra-tienda';
const TIENDA_VALE = 2 * 864e5;
export function planDeTienda(ahora = Date.now()) {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE_TIENDA) || 'null');
    if (!x || !PRODUCTOS_APPLE[x.id] || !(ahora - Number(x.t) < TIENDA_VALE)) return null;
    return { id: x.id, ...PRODUCTOS_APPLE[x.id] };
  } catch { return null; }
}
export function olvidarTienda() { try { localStorage.removeItem(CLAVE_TIENDA); } catch { /* sin almacenamiento */ } }
export function guardarTienda(id, ahora = Date.now()) {
  if (!PRODUCTOS_APPLE[id]) return false;
  try { localStorage.setItem(CLAVE_TIENDA, JSON.stringify({ id, t: ahora })); } catch { return false; }
  try { window.dispatchEvent(new CustomEvent('fbe-compra-tienda', { detail: { id } })); } catch { /* sin ventana */ }
  return true;
}
let escuchandoTienda = null;
export function escucharTienda() {
  const P = A();
  if (escuchandoTienda || !P?.addListener) return;
  escuchandoTienda = Promise.resolve(P.addListener('compraTienda', (e) => { guardarTienda(String(e?.id || '')); })).catch(() => { escuchandoTienda = null; });
}
