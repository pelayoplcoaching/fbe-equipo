// (seguimiento, 17/12/2026, punto 9) La imagen de «Tu primer mes» y de tus 12 semanas para compartir (1080 × 1350, como
// una publicación): el título, tus sesiones y tus semanas y hasta tres ejercicios con lo que han subido. Nunca el peso
// corporal ni nada de salud (logica/esencial-cerca.js, tarjetaLlevas). La noche y el lobo de las tarjetas de la app. Se
// carga solo al pulsar «Compartir» en la hoja de «Tu primer mes» / «Tu trimestre».
import { FUENTE, dibujarLobo } from '../Compartir.jsx';

const W = 1080, H = 1350, M = 88;
const recortar = (x, t, max) => { let s = String(t || ''); while (x.measureText(s).width > max && s.length > 3) s = `${s.slice(0, -2)}…`; return s; };

export async function dibujarLlevas(c) {
  try { await Promise.all([document.fonts.load(`800 96px ${FUENTE}`), document.fonts.load(`600 40px ${FUENTE}`)]); } catch { /* la del sistema */ }
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const letra = (grosor, tam, ancho = 'normal') => { x.font = `${grosor} ${tam}px ${FUENTE}`; try { x.fontStretch = ancho; } catch { /* */ } };
  // La noche con sus dos resplandores y unos aros tenues (como el carné)
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241665'); g.addColorStop(1, '#140B3A');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const [cx, cy, r, a] of [[W * 0.92, H * 0.04, 760, 0.5], [W * 0.04, H * 1.04, 700, 0.42]]) {
    g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(104, 78, 236, ${a})`); g.addColorStop(1, 'rgba(104, 78, 236, 0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  x.strokeStyle = 'rgba(231, 227, 255, .10)'; x.lineWidth = 3;
  for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(W - 120, -40, 280 + i * 150, 0, Math.PI * 2); x.stroke(); }
  dibujarLobo(x, W - 520, H - 600, 680, '#FFFFFF', 0.05);
  // Arriba: el lobo y «FBE Esencial»
  const wl = dibujarLobo(x, M, 84, 72);
  x.fillStyle = '#F7F5FF'; letra(800, 40, 'expanded'); x.fillText('FBE Esencial', M + wl + 22, 140);
  // El título
  // (a su tamaño: de 104 px hacia abajo hasta que quepa entero)
  x.fillStyle = '#FFFFFF';
  let tt = 104;
  letra(820, tt);
  while (x.measureText(c.titulo).width > W - 2 * M && tt > 60) { tt -= 4; letra(820, tt); }
  x.fillText(recortar(x, c.titulo, W - 2 * M), M, 340);
  // Las dos cifras grandes
  let cx = M;
  for (const [v, etq] of c.cifras) {
    x.fillStyle = '#FFFFFF'; letra(850, 200); const tv = String(v); x.fillText(tv, cx, 590);
    const wv = x.measureText(tv).width;
    x.fillStyle = '#DDD9FF'; letra(650, 40); x.fillText(etq, cx + 6, 650);
    cx += Math.max(wv, x.measureText(etq).width) + 120;
  }
  // Más carga en N de M ejercicios
  if (c.de > 0) { x.fillStyle = '#FADA99'; letra(700, 40); x.fillText(recortar(x, `Más carga en ${c.suben} de ${c.de} ejercicios`, W - 2 * M), M, 740); }
  // Hasta tres ejercicios: el nombre, lo que ha subido (en oro) y de cuánto a cuánto
  c.lineas.slice(0, 3).forEach((l, i) => {
    const y = 860 + i * 122;
    x.strokeStyle = 'rgba(231, 227, 255, .16)'; x.lineWidth = 2; x.beginPath(); x.moveTo(M, y - 72); x.lineTo(W - M, y - 72); x.stroke();
    letra(800, 56); x.fillStyle = '#FADA99'; x.textAlign = 'right'; x.fillText(l.texto, W - M, y); const wg = x.measureText(l.texto).width; x.textAlign = 'left';
    x.fillStyle = '#F7F5FF'; letra(720, 42); x.fillText(recortar(x, l.nombre, W - 2 * M - wg - 40), M, y - 8);
    x.fillStyle = 'rgba(221, 217, 255, .78)'; letra(560, 30); x.fillText(recortar(x, l.detalle, W - 2 * M - wg - 40), M, y + 36);
  });
  // Abajo
  x.fillStyle = 'rgba(221, 217, 255, .8)'; letra(600, 30); x.fillText('fuerzabasadaenevidencia.com', M, H - 84);
  return new Promise((ok, mal) => cv.toBlob((b) => (b ? ok(b) : mal(new Error('No se ha podido crear la imagen.'))), 'image/png'));
}
