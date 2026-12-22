// (app de iPhone) Lo que la web necesita dentro de la app desde que arranca. Se pide aparte, solo en la app (ui/nativo.js).
//   · Descargar y compartir: dentro de la app el navegador no descarga (un enlace con «download» no hace nada) y puede no
//     tener navigator.share. Lo que la web «descarga» (Descargar mis datos, la tabla del piloto, un vídeo corregido, una
//     imagen de la travesía…) se guarda en la caché de la app y se abre la hoja de compartir del iPhone (Guardar en
//     Archivos, Fotos, AirDrop, Mail…). Si falta navigator.share, lo hace el plugin Share. (Plugins Filesystem y Share.)
//   · La barra de arriba del iPhone (hora, batería): letras claras sobre fondo oscuro y oscuras sobre claro, siguiendo el
//     color que la web pone en theme-color (el tema, la portada, los intervalos…; barra-color.js y ajustes.js).
//   · Actualizar sin pasar por Apple (opción A): al abrir la app (y al volver a ella, como mucho cada 30 minutos) mira el
//     manifiesto publicado con la web; si es otra versión y vale para esta app (nativoMin), baja solo los archivos que han
//     cambiado y la usa la vez siguiente que se abra. Si una web nueva no arrancara, el plugin vuelve sola a la anterior
//     (por eso aquí se avisa de que la app ha arrancado bien: notifyAppReady). logica/version-nativa.js lo explica.
//   · (fluidez, 1.0.9) El teclado: con el plugin Keyboard, la vista se encoge hasta él y en el chat no sale la barra de
//     flechas y «OK» (teclado-nativo.js).
import { pluginNativo, esAppAndroid } from './nativo.js';
import { NATIVO, WEB_APP, MANIFIESTO_APP, versionMayor } from '../logica/version-nativa.js';
import { instalarTecladoNativo } from './teclado-nativo.js';
import { leerAjustes } from './ajustes.js';

// La versión de esta web (package.json, al compilar)
const ESTA = typeof __APP_VERSION__ !== 'undefined' ? String(__APP_VERSION__) : '';

// ---------------------------------------------------------------- descargar y compartir
const aBase64 = async (blob) => {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
export const nombreSeguro = (n) => String(n || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/^[.\s-]+/, '').slice(0, 120) || 'archivo';

// Comparte archivos (File o Blob con nombre), texto o un enlace con la hoja del iPhone
export async function compartirEnApp({ archivos = [], texto = '', titulo = '', url = '' } = {}) {
  const S = pluginNativo('Share');
  if (!S) throw new Error('No se puede compartir en este móvil');
  const files = [];
  if (archivos.length) {
    const F = pluginNativo('Filesystem');
    if (!F) throw new Error('No se puede guardar el archivo en este móvil');
    for (const [i, a] of archivos.entries()) {
      const r = await F.writeFile({ path: `compartir/${Date.now()}-${i}-${nombreSeguro(a.name)}`, data: await aBase64(a), directory: 'CACHE', recursive: true });
      files.push(r.uri);
    }
  }
  return S.share({ ...(titulo ? { title: titulo } : {}), ...(texto ? { text: texto } : {}), ...(url ? { url } : {}), ...(files.length ? { files } : {}) });
}

// Un enlace de descarga (el que crea la web para «descargar», o uno que se toca): su archivo, a la hoja de compartir
export async function descargaAlCompartir(href, nombre) {
  const r = await fetch(href);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const b = await r.blob();
  return compartirEnApp({ archivos: [new File([b], nombreSeguro(nombre || decodeURIComponent(String(href).split(/[?#]/)[0].split('/').pop() || '')), { type: b.type || 'application/octet-stream' })] });
}

function instalarDescargas() {
  // (en captura: también recibe el clic de a.click(), que es como la web descarga; y se adelanta a la navegación)
  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[download]');
    if (!a) return;
    const href = a.href || '';
    if (!/^(blob:|data:|https:)/.test(href)) return;
    e.preventDefault();
    descargaAlCompartir(href, a.getAttribute('download')).catch((err) => {
      if (/cancel/i.test(String(err?.message || err))) return;   // (la persona cerró la hoja)
      if (href.startsWith('https:')) window.open(href, '_blank');   // (que lo abra Safari)
    });
  }, true);
  if (typeof navigator.share !== 'function') {
    navigator.share = (d = {}) => compartirEnApp({ archivos: d.files || [], texto: d.text || '', titulo: d.title || '', url: d.url || '' });
    navigator.canShare = (d = {}) => !!(d.files?.length || d.text || d.url || d.title);
  }
}

// ---------------------------------------------------------------- la barra de arriba
// 'DARK' = letras claras (fondo oscuro); 'LIGHT' = letras oscuras (fondo claro). Con un color raro, null (no se toca).
export function estiloBarra(color) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(color || '').trim());
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? 'LIGHT' : 'DARK';
}
// El color que vale ahora: el primer theme-color sin «media» o con un «media» que se cumple (como hace el navegador)
const colorActual = () => [...document.querySelectorAll('meta[name="theme-color"]')]
  .find((m) => !m.media || window.matchMedia?.(m.media).matches)?.getAttribute('content');

// (Android, rama app-android) Con un motor web de Android anterior al 140 (móviles sin actualizar), la app no llega debajo
// de la barra de arriba: Capacitor la deja encima de la noche de la app (#1E1548), así que las letras de la barra van
// siempre claras. Con uno más nuevo, la app llega hasta arriba como en el iPhone y la barra sigue el color de la pantalla.
export function bajoLaBarra() {
  try {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top)';
    document.body.appendChild(d);
    const arriba = parseFloat(getComputedStyle(d).paddingTop) || 0;
    d.remove();
    return arriba > 0;
  } catch { return true; }
}
export const estiloBarraApp = (color, { android = esAppAndroid(), debajo = true } = {}) => (android && !debajo ? 'DARK' : estiloBarra(color));

function instalarBarra() {
  const B = pluginNativo('StatusBar');
  if (!B) return;
  let ultimo = null;
  const poner = () => {
    const est = estiloBarraApp(colorActual(), { debajo: !esAppAndroid() || bajoLaBarra() });
    if (!est || est === ultimo) return;
    ultimo = est; (window.__barra ||= []).push(`${Math.round(performance.now())}:${est}`);
    Promise.resolve(B.setStyle({ style: est })).then(() => window.__barra.push('ok'), (e) => window.__barra.push(`mal ${e?.message}`));
  };
  poner();
  new MutationObserver(poner).observe(document.head, { subtree: true, childList: true, attributes: true, attributeFilter: ['content', 'media'] });
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', poner);
}

// ---------------------------------------------------------------- actualizar sin pasar por Apple
// Qué versión es la que corre: la del paquete bajado o, si es la que vino con la app, la de su propio manifiesto
async function versionActual(U) {
  const v = (await Promise.resolve(U.current()).catch(() => null))?.bundle?.version;
  if (v && v !== 'builtin') return v;
  return (await fetch(MANIFIESTO_APP).then((r) => r.json()).catch(() => null))?.version || null;
}
// Devuelve qué ha hecho: 'al-dia', 'no-vale' (pide una app más nueva), 'mas-vieja' (la publicada es anterior a esta),
// 'preparada' (se usará la próxima vez) o null
export async function buscarActualizacion({ U = pluginNativo('CapacitorUpdater'), traer = fetch, esta = ESTA } = {}) {
  if (!U) return null;
  const m = await traer(WEB_APP + MANIFIESTO_APP, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!m?.version || !Array.isArray(m.archivos) || !m.archivos.length) return null;
  if (Number(m.nativoMin || 0) > NATIVO) return 'no-vale';
  // (11/12/2026) Nunca hacia atrás: si la app trae una web más nueva que la publicada (se compiló antes de publicar), o la
  // publicada es de antes de este aviso (sin «app»), no se baja: volver a ella quitaría arreglos (así se perdía el de la
  // regla de seguridad que deja leer este manifiesto, y la app ya no se actualizaba)
  if (esta && (!m.app || versionMayor(esta, m.app))) return 'mas-vieja';
  if (m.version === await versionActual(U)) return 'al-dia';
  const lista = (await Promise.resolve(U.list()).catch(() => null))?.bundles || [];
  const ya = lista.find((b) => b.version === m.version && b.status !== 'error');
  const b = ya || await U.download({ url: WEB_APP + MANIFIESTO_APP, version: m.version, manifest: m.archivos });
  await U.next({ id: b.id });
  return 'preparada';
}
function instalarActualizaciones() {
  const U = pluginNativo('CapacitorUpdater');
  if (!U) return;
  Promise.resolve(U.notifyAppReady()).catch(() => {});
  let ultima = 0;
  const mirar = () => {
    if (document.visibilityState !== 'visible' || Date.now() - ultima < 30 * 60000) return;
    ultima = Date.now();
    buscarActualizacion({ U }).catch(() => {});
  };
  setTimeout(mirar, 8000);   // (sin competir con el arranque)
  document.addEventListener('visibilitychange', mirar);
}

// ---------------------------------------------------------------- el anillo del foco, solo con un teclado de verdad
// (22/12/2026) <html data-sin-teclas> hasta que se usa Tab o una flecha (un teclado conectado al iPhone o al iPad); al volver a tocar
// la pantalla, otra vez sin anillo (la regla, en estilos.css). VoiceOver lleva su propio recuadro.
export function instalarFoco(doc = document) {
  const r = doc.documentElement;
  r.setAttribute('data-sin-teclas', '');
  doc.addEventListener('keydown', (e) => { if (e.isTrusted !== false && (e.key === 'Tab' || /^Arrow/.test(e.key))) r.removeAttribute('data-sin-teclas'); }, true);
  doc.addEventListener('pointerdown', () => r.setAttribute('data-sin-teclas', ''), { capture: true, passive: true });
}

let hecho = false;
export function arrancar() {
  if (hecho || typeof document === 'undefined') return;
  hecho = true;
  try { instalarDescargas(); } catch { /* */ }
  try { instalarBarra(); } catch { /* */ }
  try { instalarActualizaciones(); } catch { /* */ }
  try { instalarFoco(); } catch { /* */ }
  // (fluidez, 1.0.9) el teclado del sistema encoge la vista (teclado-nativo.js; sin el plugin, nada)
  try { instalarTecladoNativo(); } catch { /* */ }
  // (1.0.12) la barra de abajo con el cristal del iPhone, si está encendida en Ajustes (barra-cristal.js)
  if (leerAjustes().cristal) import('./barra-cristal.js').then((m) => m.arrancarCristal()).catch(() => {});
}
