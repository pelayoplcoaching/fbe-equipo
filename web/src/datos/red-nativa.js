// (2/1/2027, prueba) Lecturas de la base por la red del propio iPhone (CapacitorHttp), no por la del navegador de la app.
//
// Por qué: la app pide los datos a otro dominio, y el navegador, antes de cada consulta que no ha hecho ya, manda una
// pregunta previa (OPTIONS) y espera su respuesta. Medido en los registros de la base (24 h, 2/1/2027): en la app del
// iPhone, 5.237 preguntas previas para 11.459 peticiones de verdad: casi la mitad de las lecturas esperan un viaje más.
// La red del móvil no hace esa pregunta.
//
// Solo lecturas (GET de /rest/v1/). Lo que guarda, las subidas, la sesión y el tiempo real siguen como siempre. Si algo
// falla por aquí, la misma lectura se hace por el navegador (una lectura se puede repetir sin riesgo).
// Apagado salvo que este móvil tenga «fbe-red-nativa» a 1 (Cuenta, Cómo va la app; solo el coach, solo en el iPhone).

export const CLAVE_RED = 'fbe-red-nativa';
export const CLAVE_CUENTA = 'fbe-red-nativa-cuenta';
// cuántas han ido por el móvil y cuántas han tenido que volver al navegador, desde que se abrió la app
export const cuenta = { directas: 0, vueltas: 0, motivo: '' };

const almacen = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const encendida = () => { try { return globalThis.Capacitor?.getPlatform?.() === 'ios' && almacen()?.getItem(CLAVE_RED) === '1'; } catch { return false; } };
export function encender(si) { try { if (si) almacen()?.setItem(CLAVE_RED, '1'); else almacen()?.removeItem(CLAVE_RED); } catch { /* sin almacenamiento */ } }

// Lo contado, guardado en el móvil (para verlo en Cuenta otro día): { directas, vueltas, motivo }
export function contado() { try { const x = JSON.parse(almacen()?.getItem(CLAVE_CUENTA) || 'null'); return x && typeof x === 'object' ? { directas: Number(x.directas) || 0, vueltas: Number(x.vueltas) || 0, motivo: String(x.motivo || '') } : { directas: 0, vueltas: 0, motivo: '' }; } catch { return { directas: 0, vueltas: 0, motivo: '' }; } }
export function borrarContado() { try { almacen()?.removeItem(CLAVE_CUENTA); } catch { /* */ } cuenta.directas = 0; cuenta.vueltas = 0; cuenta.motivo = ''; }
let porGuardar = null;
function apuntar(directa, motivo = '') {
  if (directa) cuenta.directas++; else { cuenta.vueltas++; cuenta.motivo = String(motivo || '').slice(0, 120); }
  if (porGuardar) return;
  porGuardar = setTimeout(() => {
    porGuardar = null;
    try {
      const x = contado();
      almacen()?.setItem(CLAVE_CUENTA, JSON.stringify({ directas: x.directas + cuenta.directas, vueltas: x.vueltas + cuenta.vueltas, motivo: cuenta.motivo || x.motivo }));
      cuenta.directas = 0; cuenta.vueltas = 0;
    } catch { /* */ }
  }, 3000);
}

const deBase64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const esBase64 = (s) => s.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(s);
const esJson = (t) => { try { JSON.parse(t); return true; } catch { return false; } };

// El cuerpo, tal como lo mandó la base. El móvil lo devuelve de tres formas según la versión y el tipo: ya leído como
// JSON (un objeto o una lista), en base64 (se pidió así: son los bytes tal cual) o como texto.
export function cuerpoDe(data, tipo = '') {
  if (data == null || data === '') return null;
  if (typeof data !== 'string') return JSON.stringify(data);
  if (esBase64(data)) {
    try { const t = new TextDecoder('utf-8', { fatal: true }).decode(deBase64(data)); if (!/json/i.test(tipo) || esJson(t)) return t; } catch { /* no era base64 */ }
  }
  // (un texto que la base mandó como JSON y el móvil ya leyó: vuelve a ir entre comillas; si ya es JSON, tal cual)
  return /json/i.test(tipo) && !esJson(data) ? JSON.stringify(data) : data;
}

function abortada() { try { return new DOMException('The operation was aborted.', 'AbortError'); } catch { const e = new Error('The operation was aborted.'); e.name = 'AbortError'; return e; } }

// Como fetch(entrada, opciones), pero por la red del móvil. porWeb(entrada, opciones): la de siempre, si por aquí no sale.
export async function leerNativo(entrada, opciones = {}, porWeb, Http = globalThis.Capacitor?.Plugins?.CapacitorHttp) {
  const web = (motivo) => { apuntar(false, motivo); return porWeb(entrada, opciones); };
  const metodo = String(opciones.method || entrada?.method || 'GET').toUpperCase();
  const url = typeof entrada === 'string' ? entrada : String(entrada?.url || entrada || '');
  if (metodo !== 'GET' || !/^https:\/\//.test(url) || typeof Http?.request !== 'function' || typeof Response !== 'function') return porWeb(entrada, opciones);
  const senal = opciones.signal || null;
  if (senal?.aborted) return porWeb(entrada, opciones);
  const cabeceras = {};
  try { new Headers(opciones.headers || entrada?.headers || {}).forEach((v, k) => { cabeceras[k] = v; }); } catch { return web('cabeceras'); }
  // (que la red del móvil no conteste con algo guardado de antes: siempre lo de la base)
  cabeceras['cache-control'] = 'no-cache';
  let r;
  try {
    r = await new Promise((ok, mal) => {
      const al = () => mal(abortada());
      senal?.addEventListener('abort', al, { once: true });
      Promise.resolve(Http.request({ url, method: 'GET', headers: cabeceras, responseType: 'arraybuffer', connectTimeout: 15000, readTimeout: 15000 }))
        .then(ok, mal).finally(() => senal?.removeEventListener('abort', al));
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    return web(e?.message || 'error');
  }
  const estado = Number(r?.status);
  if (!(estado >= 200 && estado <= 599)) return web(`estado ${r?.status}`);
  try {
    const cab = new Headers();
    for (const [k, v] of Object.entries(r.headers || {})) {
      // (el móvil ya ha descomprimido el cuerpo: esas dos cabeceras hablarían de otro)
      if (/^(content-encoding|content-length|transfer-encoding)$/i.test(k)) continue;
      try { cab.set(k, String(v)); } catch { /* una cabecera que el navegador no admite: sin ella */ }
    }
    const sinCuerpo = estado === 204 || estado === 205 || estado === 304;
    const res = new Response(sinCuerpo ? null : cuerpoDe(r.data, cab.get('content-type') || ''), { status: estado, headers: cab });
    apuntar(true);
    return res;
  } catch (e) {
    return web(e?.message || 'respuesta');
  }
}

// La prueba de Cuenta: las mismas lecturas por el navegador y por la red del móvil, una detrás de otra, y si dan lo mismo.
// leer(tabla, filtro): la lectura del backend. Cada consulta pequeña pide un ejercicio que no existe (un identificador
// al azar): una dirección nueva cada vez, como al abrir una pantalla, y ni un dato de nadie.
// → { web, directa, grandeWeb, grandeDirecta, iguales, directas, vueltas, motivo, filas }
export async function compararRedes(leer, { veces = 8, reloj = () => performance.now(), uuid = () => crypto.randomUUID() } = {}) {
  const estaba = encendida();
  const total = () => { const g = contado(); return { directas: g.directas + cuenta.directas, vueltas: g.vueltas + cuenta.vueltas }; };
  const mediana = (l) => { const o = [...l].sort((a, b) => a - b); return o.length ? o[Math.floor((o.length - 1) / 2)] : null; };
  const firma = (lista) => (lista || []).map((x) => `${x.id}|${x.nombre}`).join('\n');
  const tanda = async (directa) => {
    encender(directa);
    await leer('ejercicios', { eq: { id: uuid() }, cols: 'id' });   // (la primera abre la conexión: no se cuenta)
    const t = [];
    for (let i = 0; i < veces; i++) { const t0 = reloj(); await leer('ejercicios', { eq: { id: uuid() }, cols: 'id' }); t.push(reloj() - t0); }
    const t0 = reloj();
    const lista = await leer('ejercicios', { cols: 'id,nombre', order: [['id', 'asc']], limit: 300 });
    return { ms: mediana(t), grande: reloj() - t0, lista };
  };
  try {
    const w = await tanda(false);
    const antes = total();
    const d = await tanda(true);
    const despues = total();
    return {
      web: w.ms, directa: d.ms, grandeWeb: w.grande, grandeDirecta: d.grande, filas: (d.lista || []).length,
      iguales: firma(w.lista) === firma(d.lista), directas: despues.directas - antes.directas, vueltas: despues.vueltas - antes.vueltas, motivo: cuenta.motivo || contado().motivo,
    };
  } finally { encender(estaba); }
}
