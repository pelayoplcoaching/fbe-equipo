// «La travesía» (remate, tanda 7): compartir una imagen o un vídeo del juego (o guardarlo si el móvil no deja compartir)
export async function compartirArchivo(blob, nombre, texto = '') {
  if (!blob) throw new Error('sin archivo');
  const archivo = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo], ...(texto ? { text: texto } : {}) }); return 'compartida'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'guardada';
}

// Un lienzo con una franja abajo (los metros y el nombre del juego; ningún nombre de persona), como PNG
export async function conFranja(lienzo, titulo) {
  const w = lienzo.width, h = lienzo.height, k = w / (lienzo.getBoundingClientRect?.().width || w), banda = Math.round(64 * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h + banda;
  const x = c.getContext('2d');
  x.drawImage(lienzo, 0, 0);
  x.fillStyle = '#0B0726'; x.fillRect(0, h, w, banda);
  x.fillStyle = '#F1F0F6'; x.textBaseline = 'middle';
  x.font = `800 ${Math.round(22 * k)}px system-ui, sans-serif`; x.fillText(titulo, Math.round(18 * k), h + banda / 2);
  x.textAlign = 'right'; x.fillStyle = '#A08CFF'; x.font = `700 ${Math.round(15 * k)}px system-ui, sans-serif`; x.fillText('FBE Equipo', w - Math.round(18 * k), h + banda / 2);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

// (remate, tanda 7) «El clip de la etapa»: graba unos segundos del propio lienzo cuando pasa algo especial (un momento
// raro, el combo ×4). Una vez por etapa, solo donde el navegador sabe (MediaRecorder y captureStream) y nunca con la
// batería baja. Lo grabado se queda en memoria hasta que se comparte o empieza otra etapa: no se sube a ningún sitio.
const TIPOS = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
export const puedeGrabar = () => typeof MediaRecorder === 'function' && typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
export function crearGrabadora(lienzo, { segundos = 5, alTener = () => {} } = {}) {
  if (!puedeGrabar() || !lienzo) return null;
  const tipo = TIPOS.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  let rec = null, partes = [], hecho = false, empezo = 0, reloj = 0, motivo = '';
  const cerrar = () => { clearTimeout(reloj); if (rec && rec.state !== 'inactive') try { rec.stop(); } catch { /* ya parado */ } };
  return {
    // empieza a grabar (si no ha grabado ya en esta etapa)
    grabar(por) {
      if (hecho || rec) return false;
      try {
        const flujo = lienzo.captureStream(30);
        rec = new MediaRecorder(flujo, { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: 2_500_000 });
      } catch { hecho = true; return false; }
      motivo = por || ''; empezo = performance.now();
      rec.ondataavailable = (ev) => { if (ev.data?.size) partes.push(ev.data); };
      rec.onstop = () => {
        hecho = true;
        rec.stream?.getTracks?.().forEach((t) => t.stop());
        const dura = (performance.now() - empezo) / 1000;
        if (partes.length && dura >= 1.5) alTener({ blob: new Blob(partes, { type: rec.mimeType || tipo || 'video/webm' }), motivo });
        partes = [];
      };
      try { rec.start(); } catch { hecho = true; rec = null; return false; }
      reloj = setTimeout(cerrar, segundos * 1000);
      return true;
    },
    // al acabar la etapa: si aún graba, corta ya (y entrega lo que haya)
    cerrar,
    // al salir sin acabar: corta y tira lo grabado
    tirar() { hecho = true; partes = []; if (rec) rec.ondataavailable = null; if (rec) rec.onstop = () => rec.stream?.getTracks?.().forEach((t) => t.stop()); cerrar(); },
  };
}
export const extensionDe = (blob) => (/mp4/.test(blob?.type || '') ? 'mp4' : 'webm');

// (App Store, 15/12/2026) La postal como fondo de pantalla: una imagen del tamaño de la pantalla del móvil (como mucho
// 1320 × 2868) con la postal entera en medio, algo por debajo (arriba van la hora y los widgets), sobre ella misma
// ampliada, borrosa y oscurecida; y debajo el sitio y su kilómetro. Sin nombres de nadie. Se comparte (en el iPhone, el
// menú tiene «Guardar imagen») o, si no se puede, se descarga.
const cargarImagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => mal(new Error('sin imagen')); i.src = src; });
export async function postalComoFondo({ src, lugar = '', km = null }) {
  const img = await cargarImagen(src);
  const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 2);
  const W = Math.min(1320, Math.round(((typeof screen !== 'undefined' && screen.width) || 430) * dpr));
  const H = Math.min(2868, Math.round(((typeof screen !== 'undefined' && screen.height) || 932) * dpr));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  // el fondo: la misma postal, cubriendo, borrosa y oscura
  const cubre = Math.max(W / img.width, H / img.height) * 1.15;
  x.filter = `blur(${Math.round(W / 22)}px) brightness(0.55) saturate(1.2)`;
  x.drawImage(img, (W - img.width * cubre) / 2, (H - img.height * cubre) / 2, img.width * cubre, img.height * cubre);
  x.filter = 'none';
  const velo = x.createLinearGradient(0, 0, 0, H);
  velo.addColorStop(0, 'rgba(10,8,28,0.35)'); velo.addColorStop(0.5, 'rgba(10,8,28,0)'); velo.addColorStop(1, 'rgba(10,8,28,0.55)');
  x.fillStyle = velo; x.fillRect(0, 0, W, H);
  // la postal, entera, con sus esquinas redondeadas y su sombra
  const pw = Math.round(W * 0.86), ph = Math.round((pw * img.height) / img.width);
  const px = Math.round((W - pw) / 2), py = Math.round(H * 0.5 - ph / 2 + H * 0.04), r = Math.round(W * 0.04);
  x.save();
  x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = Math.round(W / 18); x.shadowOffsetY = Math.round(W / 60);
  x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, r) : x.rect(px, py, pw, ph); x.fillStyle = '#000'; x.fill();
  x.restore();
  x.save(); x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, r) : x.rect(px, py, pw, ph); x.clip(); x.drawImage(img, px, py, pw, ph); x.restore();
  // el sitio y su kilómetro
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,0.95)';
  x.font = `800 ${Math.round(W / 16)}px system-ui, -apple-system, sans-serif`;
  x.fillText(String(lugar || ''), W / 2, py + ph + Math.round(W / 9));
  if (km != null) { x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = `600 ${Math.round(W / 30)}px system-ui, -apple-system, sans-serif`; x.fillText(`km ${km}`, W / 2, py + ph + Math.round(W / 9) + Math.round(W / 18)); }
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('sin imagen'))), 'image/jpeg', 0.92));
}
