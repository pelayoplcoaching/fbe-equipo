import { pluginNativo } from '../ui/nativo.js';

// (Tanda de diciembre, 14/12/2026) En la app de iPhone, los vídeos se suben solos, en segundo plano (Subidas.swift): se le
// pide a Storage una subida firmada para su ruta (con la sesión de la persona, ya registrado el archivo), el vídeo pasa a la
// app a trozos de 1,5 MB y la app lo comprime si es muy grande y lo sube aunque se bloquee el móvil o se salga de la app.
// Lo pide datos/backend-supabase.js (subirAhora), en su propio trozo. Devuelve 'hecha', u 'otra' si no se ha podido empezar
// así o la subida firmada no ha valido (entonces sigue por trozos, como siempre). Sin cobertura o cancelada, falla como la de
// siempre. Se exporta para probarla.
const PASO_NATIVO = 1536 * 1024;
async function aBase64(blob) {
  const u = new Uint8Array(await blob.arrayBuffer());
  let t = '';
  for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(t);
}
export async function subirEnFondo({ sb, bucket, ruta, archivo, tipo, anonKey, alProgreso = null, senal = null, P = pluginNativo('FbeApp') }) {
  if (!P?.subirFondo || !P?.subidaTrozo || !archivo?.size) return 'otra';
  let firmada = null;
  try {
    const { data, error } = await sb.storage.from(bucket).createSignedUploadUrl(ruta);
    if (error) return /already exists|duplicate|409/i.test(`${error.message || ''} ${error.statusCode || ''}`) ? 'hecha' : 'otra';
    firmada = data?.signedUrl;
  } catch { return 'otra'; }
  if (!/^https:\/\//.test(firmada || '')) return 'otra';
  const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  // (nativas) Un vídeo de la cámara del iPhone ya está en el iPhone: se usa tal cual, sin pasar a trozos
  let yaEsta = false;
  if (archivo.rutaNativa && P.subidaArchivo) {
    try { await P.subidaArchivo({ id, ruta: archivo.rutaNativa }); yaEsta = true; alProgreso?.(0.2); } catch { yaEsta = false; }
  }
  if (!yaEsta) try {
    for (let o = 0; o < archivo.size; o += PASO_NATIVO) {
      if (senal?.cancelada) { const e = new Error('Cancelado'); e.cancelado = true; throw e; }
      await P.subidaTrozo({ id, b64: await aBase64(archivo.slice(o, o + PASO_NATIVO)), primero: o === 0 });
      alProgreso?.(Math.min(0.2, (0.2 * (o + PASO_NATIVO)) / archivo.size));
    }
  } catch (e) { if (e?.cancelado) throw e; return 'otra'; }
  const ext = (/\.([a-z0-9]{2,5})$/i.exec(ruta) || [])[1] || 'mov';
  return new Promise((bien, mal) => {
    let oyente = null, acabado = false;
    const fin = (f) => {
      if (acabado) return;
      acabado = true;
      Promise.resolve(oyente).then((h) => h?.remove?.()).catch(() => {});
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', mirar);
      f();
    };
    const llega = (e) => {
      if (!e || e.id !== id) return;
      if (e.estado === 'subiendo') { if (e.total > 0) alProgreso?.(0.2 + 0.8 * Math.min(1, e.enviado / e.total)); return; }
      if (e.estado === 'hecha') { fin(() => { alProgreso?.(1); bien('hecha'); }); return; }
      if (e.estado === 'cancelada') { fin(() => { const x = new Error('Cancelado'); x.cancelado = true; mal(x); }); return; }
      if (e.estado === 'fallo' && e.sinConexion) { fin(() => { const x = new Error('Sin conexión.'); x.sinConexion = true; mal(x); }); return; }
      if (e.estado === 'fallo') fin(() => bien('otra'));
    };
    // (al volver a la app, por si el aviso llegó con ella dormida)
    const mirar = () => { if (document.visibilityState === 'visible') Promise.resolve(P.subidaEstado?.({ id })).then((e) => llega(e ? { ...e, id } : null)).catch(() => {}); };
    oyente = Promise.resolve(P.addListener?.('subida', llega)).catch(() => null);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', mirar);
    if (senal) senal.abortar = () => { Promise.resolve(P.subidaCancelar?.({ id })).catch(() => {}); };
    Promise.resolve(P.subirFondo({ id, url: firmada, tipo, ext, apikey: anonKey, comprimir: /^video\//.test(tipo || '') })).catch(() => fin(() => bien('otra')));
  });
}
