// (app de iPhone) Lo que la web necesita dentro de la app desde que arranca. Se pide aparte, solo en la app (ui/nativo.js).
//   · Descargar y compartir: dentro de la app el navegador no descarga (un enlace con «download» no hace nada) y puede no
//     tener navigator.share. Lo que la web «descarga» (Descargar mis datos, la tabla del piloto, un vídeo corregido, una
//     imagen de la travesía…) se guarda en la caché de la app y se abre la hoja de compartir del iPhone (Guardar en
//     Archivos, Fotos, AirDrop, Mail…). Si falta navigator.share, lo hace el plugin Share. (Plugins Filesystem y Share.)
//   · La barra de arriba del iPhone (hora, batería): letras claras sobre fondo oscuro y oscuras sobre claro, siguiendo el
//     color que la web pone en theme-color (el tema, la portada, los intervalos…; barra-color.js y ajustes.js).
import { pluginNativo } from './nativo.js';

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

function instalarBarra() {
  const B = pluginNativo('StatusBar');
  if (!B) return;
  let ultimo = null;
  const poner = () => {
    const est = estiloBarra(colorActual());
    if (!est || est === ultimo) return;
    ultimo = est;
    Promise.resolve(B.setStyle({ style: est })).catch(() => {});
  };
  poner();
  new MutationObserver(poner).observe(document.head, { subtree: true, childList: true, attributes: true, attributeFilter: ['content', 'media'] });
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', poner);
}

let hecho = false;
export function arrancar() {
  if (hecho || typeof document === 'undefined') return;
  hecho = true;
  try { instalarDescargas(); } catch { /* */ }
  try { instalarBarra(); } catch { /* */ }
}
