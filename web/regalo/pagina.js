// (27/12/2026) La tarjeta de FBE Esencial de regalo (regalo.html): pinta lo que lleva la dirección, con su QR, y la imprime o la manda.
// Todo va con textContent: lo que alguien escriba en «para quién» no puede ser más que texto.
import { leerTarjeta, TEXTOS_TARJETA as T, enlaceRegalo } from '../src/logica/regalo.js';
import { codigoQR, trazoQR } from '../src/logica/qr.js';
import FOTOS from '../src/datos/imagenes-regalo.json';

const $ = (id) => document.getElementById(id);
const APP = new URL('./', location.href).href;
function pintar() {
  const r = leerTarjeta(location.hash);
  $('tarjeta').hidden = $('botones').hidden = !r;
  $('falta').hidden = !!r;
  if (!r) return;
  // (su ilustración, según lo que dura; si no está o no carga, la tarjeta se queda sin ella)
  const f = FOTOS[`regalo-tarjeta-${r.meses}`], foto = $('foto');
  foto.hidden = !f; foto.onerror = () => { foto.hidden = true; };
  if (f) foto.src = f.archivos[1080];
  $('titulo').textContent = T.titulo(r); $('que').textContent = T.que(r); $('detalle').textContent = T.detalle;
  $('de').textContent = T.de(r); $('pie').textContent = T.pie(r); $('codigo').textContent = r.codigo;
  $('pasos').replaceChildren(...T.pasos.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
  const m = codigoQR(enlaceRegalo(APP, r.codigo)), NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', `-4 -4 ${m.length + 8} ${m.length + 8}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Código QR para activar el regalo');
  svg.setAttribute('shape-rendering', 'crispEdges'); p.setAttribute('d', trazoQR(m)); p.setAttribute('fill', '#181626');
  svg.append(p); $('qr').replaceChildren(svg);
}
pintar();
addEventListener('hashchange', pintar);
$('imprimir').addEventListener('click', () => print());
$('mandar').addEventListener('click', async () => {
  try {
    if (navigator.share) { await navigator.share({ title: 'FBE Esencial de regalo', url: location.href }); return; }
    await navigator.clipboard.writeText(location.href);
    $('dicho').textContent = 'Enlace copiado: pégalo donde quieras.';
  } catch (e) { if (e?.name !== 'AbortError') $('dicho').textContent = 'No se ha podido copiar. Copia la dirección de esta página.'; }
});
