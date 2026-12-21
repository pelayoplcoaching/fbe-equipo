// (21/12/2026, punto 24 de «claude/propuesta-alto-nivel-fable.md») «Tu sesión, en vídeo»: la película de una sesión para historias
// (1080 × 1920): la portada con el nombre, las cifras que cuentan, las mejores series, el récord y la firma. La pinta el móvil en un
// lienzo y la graba el navegador (mp4 en el iPhone, webm en Android); se ve mientras se graba. Se carga solo al pedirla.
// Las escenas y los tiempos, en logica/pelicula.js. Los colores, la letra y el fondo se los da Compartir.jsx (los de su tarjeta).
import { PELICULA, escenasPelicula, tramo, sale, entra, muelle, cuenta, chispas } from '../logica/pelicula.js';

const { W, H, fps } = PELICULA;
const M = 90;

// k: { c (paleta), util (letra, cortar, titulo, icono), lobo(x, px, py, alto, color, opacidad), fondo (lienzo), app, firma, handle, fecha }
export function pintarPelicula(x, d, esc, t, k) {
  const { c, lobo } = k, { letra, cortar, titulo, icono } = k.util;
  // El fondo, que se acerca muy despacio toda la película
  const z = 1.02 + 0.1 * (t / esc.dura);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.fillStyle = c.fondo; x.fillRect(0, 0, W, H);
  x.drawImage(k.fondo, (W - W * z) / 2, (H - H * z) * 0.62, W * z, H * z);

  for (const e of esc.escenas) {
    if (t < e.de || t >= e.a + (e.k === 'cierre' ? 1 : 0)) continue;
    const s = t - e.de;
    const fuera = e.k === 'cierre' ? 0 : entra(tramo(t, e.a - 0.32, 0.3));   // al irse: sube y se apaga
    x.save();
    x.globalAlpha = 1 - fuera; x.translate(0, -140 * fuera);
    PINTA[e.k]?.(x, { d, e, s, k, c, lobo, letra, cortar, titulo, icono });
    x.restore();
  }
  x.globalAlpha = 1;
}

// Un trozo que aparece: sube `sube` píxeles y se aclara, desde el momento `de`
function aparece(x, s, de, fn, { dura = 0.7, sube = 70, lado = 0 } = {}) {
  const p = tramo(s, de, dura); if (p <= 0) return;
  const q = sale(p), a = x.globalAlpha;
  x.save(); x.globalAlpha = a * Math.min(1, p * 2.2); x.translate(lado * (1 - q), sube * (1 - q)); fn(p); x.restore();
}
const PINTA = {
  portada(x, { d, s, k, c, lobo, letra, titulo }) {
    aparece(x, s, 0, () => {
      const w = lobo(x, M, 300, 84, c.tinta);
      letra(800, 42, 'expanded'); x.fillStyle = c.tinta; x.fillText(k.app, M + w + 24, 356);
    }, { sube: 0, dura: 0.5 });
    const tn = titulo(d.nombre, { tams: [168, 140, 118], ancho: W - 2 * M, max: 3, estilo: 'expanded', luego: { tams: [100, 84], max: 4 } });
    const alto = tn.ls.length * (tn.tam + 6);
    let y = 1040 - alto / 2 + tn.tam * 0.8;
    tn.ls.forEach((l, i) => {
      // cada línea sube desde detrás de su propia raya (recortada), una tras otra
      const p = tramo(s, i * 0.12, 0.7), q = sale(p);
      if (p > 0) { x.save(); x.beginPath(); x.rect(0, y - tn.tam * 1.02, W, tn.tam * 1.34); x.clip(); letra(800, tn.tam, 'expanded'); x.fillStyle = c.tinta; x.fillText(l, M - 6, y + tn.tam * 1.3 * (1 - q)); x.restore(); }
      y += tn.tam + 6;
    });
    const ancho = (W - 2 * M) * 0.32 * sale(tramo(s, 0.7, 0.7));
    x.fillStyle = c.morado; x.fillRect(M, y - tn.tam * 0.55, ancho, 10);
    aparece(x, s, 0.85, () => { letra(600, 44); x.fillStyle = c.tinta2; x.fillText(k.fecha, M, y - tn.tam * 0.55 + 84); }, { sube: 30 });
    if (d.subtitulo) aparece(x, s, 0.95, () => { letra(500, 40); x.fillStyle = c.tinta3; x.fillText(k.util.cortar(d.subtitulo, W - 2 * M), M, y - tn.tam * 0.55 + 144); }, { sube: 30 });
  },
  cifras(x, { e, s, c, letra }) {
    const n = e.cifras.length, paso = n === 3 ? 430 : 490;
    let y = 960 - ((n - 1) * paso) / 2 + 40;
    e.cifras.forEach((q, i) => {
      const de = 0.1 + i * 0.4;
      aparece(x, s, de, () => {
        const p = sale(tramo(s, de, 1.1));
        letra(800, n === 3 ? 270 : 320, 'expanded'); x.fillStyle = c.tinta;
        const v = cuenta(q.v, p); x.fillText(v, M - 10, y);
        const w = x.measureText(v).width;
        letra(700, 76); x.fillStyle = c.morado; if (q.u) x.fillText(q.u, M + w + 14, y);
        letra(600, 46); x.fillStyle = c.tinta2; x.fillText(q.t, M, y + 112);
      }, { sube: 110, dura: 0.8 });
      y += paso;
    });
  },
  mejores(x, { d, e, s, c, letra, cortar }) {
    // (con pocas, más grandes)
    const n = e.mejores.length, g = n <= 3 ? 1.36 : n === 4 ? 1.16 : 1, paso = 190 * g, y0 = 960 - (n * paso) / 2;
    aparece(x, s, 0, () => { letra(800, 72, 'expanded'); x.fillStyle = c.tinta; x.fillText(d.tituloMejores || 'Mejores series', M, y0 - 30); });
    e.mejores.forEach((m, i) => {
      const y = y0 + 120 * g + i * paso, de = 0.2 + i * 0.13;
      aparece(x, s, de, () => {
        x.fillStyle = c.linea; x.fillRect(M, y + 52 * g, (W - 2 * M) * sale(tramo(s, de, 0.9)), 2);
        letra(600, 40 * g); x.fillStyle = c.tinta2; x.fillText(cortar(m.nombre, W - 2 * M), M, y - 52 * g);
        letra(800, 74 * g, 'semi-expanded'); x.fillStyle = c.tinta; x.fillText(cortar(m.serie, W - 2 * M), M, y + 24 * g);
      }, { sube: 0, lado: 140 });
    });
  },
  record(x, { e, s, c, letra, titulo, icono, cortar }) {
    const cx = W / 2, cy = 690;
    const luz = sale(tramo(s, 0, 0.6));
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, 620);
    g.addColorStop(0, c.clara ? 'rgba(216, 164, 40, .30)' : 'rgba(250, 218, 153, .34)'); g.addColorStop(1, 'rgba(250, 218, 153, 0)');
    x.save(); x.globalAlpha *= luz; x.fillStyle = g; x.fillRect(0, 0, W, H);
    // los rayos, girando muy despacio
    x.translate(cx, cy); x.rotate(s * 0.12); x.strokeStyle = c.oro; x.lineCap = 'round'; x.lineWidth = 5; x.globalAlpha *= 0.5;
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r1 = 210 + (i % 2) * 30, r2 = r1 + (70 + (i % 3) * 40) * luz; x.beginPath(); x.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); x.stroke(); }
    x.restore();
    x.fillStyle = c.oro;
    for (const h of chispas()) {
      const p = tramo(s, 0.1 + h.tarde, 1.3); if (p <= 0 || p >= 1) continue;
      const r = 120 + (h.r + 120) * sale(p); x.save(); x.globalAlpha *= (1 - p) * 0.95; x.beginPath(); x.arc(cx + Math.cos(h.a) * r, cy + Math.sin(h.a) * r + 160 * p * p, h.tam, 0, Math.PI * 2); x.fill(); x.restore();
    }
    const m = muelle(tramo(s, 0.05, 0.9));
    x.save(); x.translate(cx, cy); x.scale(m, m); x.fillStyle = c.oro; x.beginPath(); x.arc(0, 0, 150, 0, Math.PI * 2); x.fill(); icono('trofeo', 0, 0, 150, c.clara ? '#FFFFFF' : '#140B3A'); x.restore();
    x.textAlign = 'center';
    aparece(x, s, 0.3, () => { letra(800, 52, 'expanded'); x.fillStyle = c.oro; x.fillText('Nuevo récord', cx, cy + 390); }, { sube: 40 });
    const tn = titulo(e.record.nombre, { tams: [104, 88, 74], ancho: W - 2 * M, max: 2, estilo: 'expanded', luego: { tams: [64], max: 3 } });
    tn.ls.forEach((l, i) => aparece(x, s, 0.42 + i * 0.08, () => { letra(800, tn.tam, 'expanded'); x.fillStyle = c.tinta; x.fillText(l, cx, cy + 510 + i * (tn.tam + 6)); }));
    aparece(x, s, 0.65, () => { letra(600, 46); x.fillStyle = c.tinta2; x.fillText(cortar(e.record.texto || '', W - 2 * M), cx, cy + 510 + tn.ls.length * (tn.tam + 6) + 20); }, { sube: 30 });
    x.textAlign = 'left';
  },
  cierre(x, { s, k, c, lobo, letra }) {
    const m = muelle(tramo(s, 0, 0.9)), alto = 300 * Math.max(0.001, m);
    x.save(); x.globalAlpha = Math.min(1, s * 4);
    const w = alto * k.razonLobo; lobo(x, W / 2 - w / 2, 800 - alto / 2, alto, c.tinta); x.restore();
    x.textAlign = 'center';
    aparece(x, s, 0.25, () => { letra(800, 72, 'expanded'); x.fillStyle = c.tinta; x.fillText(k.app, W / 2, 1090); }, { sube: 40 });
    aparece(x, s, 0.4, () => { letra(500, 42); x.fillStyle = c.tinta2; x.fillText(k.firma, W / 2, 1160); }, { sube: 30 });
    if (k.handle) aparece(x, s, 0.5, () => { letra(700, 46); x.fillStyle = c.morado; x.fillText(k.handle, W / 2, 1240); }, { sube: 30 });
    x.textAlign = 'left';
  },
};

// Graba la película a la vez que se ve en `lienzo`. alAvanzar(0..1). Devuelve { blob, url, tipo } o null si se ha dejado
export async function grabarPelicula(lienzo, d, k, { alAvanzar, sigue = () => true } = {}) {
  const tipo = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!tipo) throw new Error('este navegador no graba vídeo');
  lienzo.width = W; lienzo.height = H;
  const x = lienzo.getContext('2d');
  k = { ...k, util: k.utiles(x) };
  const esc = escenasPelicula(d);
  pintarPelicula(x, d, esc, 0, k);
  const flujo = lienzo.captureStream(fps);
  const rec = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 8_000_000 });
  const trozos = [];
  rec.ondataavailable = (e) => { if (e.data?.size) trozos.push(e.data); };
  const fin = new Promise((ok, mal) => { rec.onstop = ok; rec.onerror = (e) => mal(e.error || new Error('no se ha podido grabar')); });
  rec.start(500);
  const inicio = performance.now();
  // (en segundo plano el navegador deja de pintar: lo que dura es el reloj, y si se deja, se corta)
  const entero = await new Promise((ok) => {
    const paso = () => {
      if (!sigue()) { ok(false); return; }
      const t = Math.min(esc.dura, (performance.now() - inicio) / 1000);
      pintarPelicula(x, d, esc, t, k); alAvanzar?.(t / esc.dura);
      if (t >= esc.dura) ok(true); else requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
  if (entero) await new Promise((r) => { setTimeout(r, 250); });
  rec.stop(); await fin;
  flujo.getTracks().forEach((t) => t.stop());
  if (!entero) return null;
  const blob = new Blob(trozos, { type: tipo.split(';')[0] });
  if (!blob.size) throw new Error('el vídeo ha salido vacío');
  return { blob, url: URL.createObjectURL(blob), tipo: tipo.split(';')[0] };
}
