// (24/12/2026) La imagen del cromo, para compartirla (1080 × 1350): el marco dorado, la noche con sus rayos, el lobo y sus líneas.
// Nunca su edad, su oficio ni nada de salud (logica/cromo.js, lineasCromo). Se carga solo al pulsar «Compartirlo».
import { FUENTE, dibujarLobo } from '../Compartir.jsx';
import { fuenteImagen } from '../../logica/imagenes.js';

const W = 1080, H = 1350;
const recortar = (x, t, max) => { let s = String(t || ''); while (x.measureText(s).width > max && s.length > 3) s = `${s.slice(0, -2)}…`; return s; };
const imagen = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function dibujarCromo({ nombre, lineas }) {
  try { await Promise.all([document.fonts.load(`800 96px ${FUENTE}`), document.fonts.load(`600 40px ${FUENTE}`)]); } catch { /* la del sistema */ }
  const f = fuenteImagen('cromo-retrato'), lobo = f ? await imagen(f.srcset.split(', ').pop().split(' ')[0]) : null;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const letra = (grosor, tam, ancho = 'normal') => { x.font = `${grosor} ${tam}px ${FUENTE}`; try { x.fontStretch = ancho; } catch { /* */ } };
  // El marco, de oro
  let g = x.createLinearGradient(0, 0, W, H);
  for (const [p, c] of [[0, '#FEEDC9'], [0.3, '#D3A329'], [0.55, '#FADA99'], [0.8, '#A97F00'], [1, '#FADA99']]) g.addColorStop(p, c);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.beginPath(); x.roundRect(34, 34, W - 68, H - 68, 64); x.clip();
  // La noche y sus rayos, detrás del lobo
  g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4A32B0'); g.addColorStop(0.5, '#241665'); g.addColorStop(1, '#140B3A');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, 520); x.fillStyle = 'rgba(250, 218, 153, .10)';
  for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(-110, -1100); x.lineTo(110, -1100); x.closePath(); x.fill(); }
  x.restore();
  const wl = dibujarLobo(x, 92, 92, 58);
  x.fillStyle = '#F7F5FF'; letra(800, 36, 'expanded'); x.fillText('FBE Equipo', 92 + wl + 18, 136);
  x.fillStyle = '#FADA99'; x.textAlign = 'right'; x.fillText('2027', W - 92, 136); x.textAlign = 'left';
  // El lobo, encima de la franja del nombre
  const alto = lineas.length > 3 ? 700 : 780;
  if (lobo) x.drawImage(lobo, (W - alto) / 2, 140, alto, alto);
  let y = 140 + alto + 70;
  x.fillStyle = '#FFFFFF'; x.textAlign = 'center';
  let t = 108; letra(820, t, 'expanded');
  while (x.measureText(nombre).width > W - 220 && t > 52) { t -= 4; letra(820, t, 'expanded'); }
  x.fillText(recortar(x, nombre, W - 220), W / 2, y); x.textAlign = 'left';
  y += 44; x.fillStyle = '#D3A329'; x.fillRect(W / 2 - 60, y - 6, 120, 6);
  // Sus líneas, repartidas en lo que queda
  const paso = Math.min(78, (H - 120 - y) / Math.max(1, lineas.length));
  letra(620, Math.min(40, paso * 0.56));
  x.textAlign = 'center';
  lineas.forEach(([, texto], i) => { x.fillStyle = i ? '#DDD9FF' : '#FADA99'; x.fillText(recortar(x, texto, W - 220), W / 2, y + paso * (i + 0.85)); });
  return new Promise((ok, mal) => cv.toBlob((b) => (b ? ok(b) : mal(new Error('No se ha podido crear la imagen.'))), 'image/png'));
}
