// (21/12/2026, punto 17 de «claude/propuesta-alto-nivel-fable.md») Las fotos de progreso alineadas y «Tus fotos, en vídeo»: los
// puntos del cuerpo los saca el propio móvil (el modelo del iPhone o el de la web, como en el análisis de la técnica), las
// cuentas van en logica/alinear-fotos.js y aquí se pinta en un lienzo. Nada se guarda ni sale del móvil: las imágenes y el
// vídeo viven en la memoria mientras la hoja está abierta.
import { crearDetector, poseDisponible } from './tecnica/analisis/pose.js';
import { cuerpoDe, ajustesFotos, momentoVideo, segundosVideo } from '../logica/alinear-fotos.js';
import { fmtCorta } from '../logica/fechas.js';

export const MARCO = { ancho: 720, alto: 960 };
export const sePuedeAlinear = (demo) => (demo ? typeof globalThis.__fbePosePrueba === 'function' : poseDisponible(false));
const TIPOS = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
export const sePuedeVideo = () => typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype && TIPOS.some((t) => MediaRecorder.isTypeSupported(t));

const lienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: Math.round(ancho), height: Math.round(alto) });
// (de Storage se baja entera, para poder pintarla en el lienzo; las de la demo ya son de aquí)
async function abrirFoto(url) {
  let u = url;
  if (/^https?:/.test(url) && new URL(url).origin !== location.origin) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('No se ha podido descargar la foto');
    u = URL.createObjectURL(await r.blob());
  }
  try { const img = new Image(); img.src = u; await img.decode(); return { img, ancho: img.naturalWidth, alto: img.naturalHeight, soltar: () => { if (u !== url) URL.revokeObjectURL(u); } }; } catch { if (u !== url) URL.revokeObjectURL(u); throw new Error('No se ha podido abrir la foto'); }
}
const FONDO = '#140B3A';
function pintarFoto(x, f, a, alfa = 1) {
  x.save(); x.globalAlpha = alfa; x.translate(a.x, a.y); x.rotate(a.giro); x.scale(a.escala, a.escala); x.drawImage(f.img, 0, 0); x.restore();
}

// fotos: [{ id, url, fecha }]. → { fotos: [{ id, fecha, url (la alineada) }], soltar(), video() } o { fallan: [ids] } si en alguna
// no se encuentra el cuerpo. alEstado('descargando' | 'preparando' | 'n de m')
export async function alinearFotos(fotos, { demo = false, alEstado = () => {}, senal = null } = {}) {
  const det = await crearDetector({ demo, complejidad: 1, alEstado });
  const abiertas = [], cuerpos = [], fallan = [];
  try {
    for (const [i, f] of fotos.entries()) {
      if (senal?.aborted) throw new Error('cancelado');
      alEstado(`${i + 1} de ${fotos.length}`);
      const a = await abrirFoto(f.url);
      abiertas.push(a);
      const e = Math.min(1, 720 / Math.max(a.ancho, a.alto)), c = lienzo(a.ancho * e, a.alto * e);
      c.getContext('2d').drawImage(a.img, 0, 0, c.width, c.height);
      // (el de la web va mejor con la misma imagen dos veces: la primera, para encontrar a la persona)
      let puntos = await det.detectar(c, i);
      if (!det.nativo && !det.prueba) puntos = (await det.detectar(c, i)) || puntos;
      const cuerpo = cuerpoDe(puntos, a.ancho, a.alto);
      if (cuerpo) cuerpos.push(cuerpo); else fallan.push(f.id);
    }
    if (fallan.length) { abiertas.forEach((a) => a.soltar()); return { fallan }; }
    const ajustes = ajustesFotos(cuerpos, MARCO);
    const salida = [];
    for (const [i, f] of fotos.entries()) {
      const c = lienzo(MARCO.ancho, MARCO.alto), x = c.getContext('2d');
      x.fillStyle = FONDO; x.fillRect(0, 0, c.width, c.height);
      pintarFoto(x, abiertas[i], ajustes[i]);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
      salida.push({ id: f.id, fecha: f.fecha, url: URL.createObjectURL(blob) });
    }
    return {
      fotos: salida,
      soltar: () => { abiertas.forEach((a) => a.soltar()); salida.forEach((s) => URL.revokeObjectURL(s.url)); },
      video: (op) => videoFotos(fotos, abiertas, ajustes, op),
    };
  } catch (e) { abiertas.forEach((a) => a.soltar()); throw e; } finally { det.cerrar(); }
}

// Un vídeo corto: cada foto quieta un momento y fundida con la siguiente, con su fecha. Sin sonido
async function videoFotos(fotos, abiertas, ajustes, { fps = 30 } = {}) {
  const tipo = TIPOS.find((t) => MediaRecorder.isTypeSupported(t));
  if (!tipo) throw new Error('Este navegador no graba vídeo');
  const c = lienzo(MARCO.ancho, MARCO.alto), x = c.getContext('2d');
  const flujo = c.captureStream(fps);
  const rec = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 6_000_000 });
  const trozos = [];
  rec.ondataavailable = (e) => { if (e.data?.size) trozos.push(e.data); };
  const fin = new Promise((ok, mal) => { rec.onstop = ok; rec.onerror = (e) => mal(e.error || new Error('No se ha podido grabar')); });
  const pintar = (t) => {
    const m = momentoVideo(t, fotos.length);
    x.fillStyle = FONDO; x.fillRect(0, 0, c.width, c.height);
    pintarFoto(x, abiertas[m.a], ajustes[m.a]);
    if (m.mezcla > 0) pintarFoto(x, abiertas[m.b], ajustes[m.b], m.mezcla);
    const g = x.createLinearGradient(0, c.height - 150, 0, c.height);
    g.addColorStop(0, 'rgba(23,16,31,0)'); g.addColorStop(1, 'rgba(23,16,31,.82)');
    x.fillStyle = g; x.fillRect(0, c.height - 150, c.width, 150);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '700 38px Archivo, system-ui, sans-serif';
    x.fillText(fmtCorta(fotos[m.mezcla > 0.5 ? m.b : m.a].fecha), c.width / 2, c.height - 42);
  };
  const dura = segundosVideo(fotos.length) * 1000;
  pintar(0);
  rec.start(200);
  const t0 = performance.now();
  await new Promise((ok) => { const paso = () => { const t = (performance.now() - t0) / dura; pintar(t); if (t >= 1) ok(); else requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
  await new Promise((r) => setTimeout(r, 200));
  rec.stop();
  await fin;
  flujo.getTracks().forEach((k) => k.stop());
  const blob = new Blob(trozos, { type: tipo.split(';')[0] });
  if (!blob.size) throw new Error('El vídeo ha salido vacío');
  return { blob, url: URL.createObjectURL(blob), tipo: blob.type };
}
