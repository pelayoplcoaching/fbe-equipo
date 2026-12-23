// (21/12/2026) Encontrar el disco solo (logica/disco.js), con escenas de gimnasio dibujadas aquí: con ruido, el rack, el suelo, una
// persona delante, el disco algo de lado y su buje. No son vídeos de verdad: lo que se mide es que la cuenta funciona
import { buscarDisco, pistaDeLaBarra } from '../web/src/logica/disco.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
function escena(semilla, { conDisco = true, ruido = 14, tapa = 0.3 } = {}) {
  let s = semilla * 7919 + 13; const z = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const w = 180, h = 320, g = new Float32Array(w * h); const base = 60 + z() * 120;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = base + (y / h - 0.5) * 40 * (z() < 2 ? 1 : 0);
  const caja = (x0, y0, x1, y1, v) => { for (let y = Math.max(0, y0 | 0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(w, x1); x++) g[y * w + x] = v; };
  const elipse = (cx, cy, rx, ry, v) => { for (let y = Math.max(0, (cy - ry) | 0); y < Math.min(h, cy + ry + 1); y++) for (let x = Math.max(0, (cx - rx) | 0); x < Math.min(w, cx + rx + 1); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) g[y * w + x] = v; };
  // el suelo, el rack, un espejo y un banco
  caja(0, h * 0.86, w, h, base * 0.6 + z() * 40);
  for (let i = 0; i < 3; i++) { const x = z() * w; caja(x, h * 0.1, x + 4 + z() * 5, h * 0.88, 20 + z() * 60); }
  caja(z() * w * 0.6, h * (0.1 + z() * 0.2), z() * w * 0.4 + w * 0.5, h * (0.3 + z() * 0.2), base + 25);
  // la persona, de lado
  const px = w * (0.4 + z() * 0.2), col = 40 + z() * 160;
  elipse(px, h * 0.26, 11, 14, col + 20); caja(px - 14, h * 0.3, px + 12, h * 0.55, col); caja(px - 11, h * 0.55, px + 9, h * 0.86, col * 0.6);
  const R = 17 + z() * 12, cx = px + (z() - 0.5) * 24, cy = h * (0.32 + z() * 0.12), alar = 0.88 + z() * 0.12, v = z() < 0.5 ? 15 + z() * 40 : 150 + z() * 90;
  if (conDisco) {
    elipse(cx, cy, R * alar, R, v); elipse(cx, cy, R * 0.72 * alar, R * 0.72, v + (z() - 0.5) * 24); elipse(cx, cy, R * 0.2, R * 0.2, 200);
    // un brazo por delante
    if (tapa) { const a = z() * Math.PI * 2; for (let t = 0; t < R * 1.6; t += 0.5) caja(cx + Math.cos(a) * t - R * tapa * 0.5, cy + Math.sin(a) * t - R * tapa * 0.5, cx + Math.cos(a) * t + R * tapa * 0.5, cy + Math.sin(a) * t + R * tapa * 0.5, col); }
  }
  // desenfoque de cámara y ruido
  const b = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += g[(y + j) * w + x + i]; b[y * w + x] = t / 9; }
  const out = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) out[i] = Math.max(0, Math.min(255, b[i] + (z() - 0.5) * 2 * ruido));
  return { gris: out, w, h, disco: conDisco ? { x: cx / w, y: cy / h, r: R / h } : null, hombro: { x: px / w, y: 0.36 }, cabeza: { x: px / w, y: 0.26, r: 0.05 }, contraste: Math.abs(v - base) };
}
const acierta = (d, e) => !!d && Math.hypot((d.x - e.disco.x) * e.w, (d.y - e.disco.y) * e.h) < e.disco.r * e.h * 0.25 && Math.abs(d.r - e.disco.r) < e.disco.r * 0.3;
const N = 60; let sin = 0, con = 0, ms = 0; const t0 = performance.now();
for (let i = 1; i <= N; i++) { const e = escena(i); if (acierta(buscarDisco(e.gris, e.w, e.h), e)) sin++; if (acierta(buscarDisco(e.gris, e.w, e.h, { pista: e.hombro, evitar: e.cabeza }), e)) con++; }
ms = (performance.now() - t0) / (N * 2);
console.log(`  sin los puntos del cuerpo: ${sin} de ${N}; con ellos: ${con} de ${N}; ${ms.toFixed(0)} ms por imagen`);
// (23/12/2026) Con vídeos reales (validacion-camara/INFORME.md), pidiendo dos tercios de la circunferencia se inventaba un disco
// en el 69 % de los fotogramas sin disco; estas escenas dibujadas daban un 10 % y lo escondían. Ahora pide el 85 %: aquí deja de
// encontrar los discos más tapados por el brazo (45 de 60 en vez de 51; con la pista, 46 en vez de 56) y no se inventa ninguno.
check(sin >= N * 0.72, `lo encuentra en ${sin} de ${N} escenas`);
check(con >= N * 0.75, `y con la pista del cuerpo, en ${con} de ${N}`);
{
  let antes = 0; for (let i = 1; i <= N; i++) { const e = escena(i); if (acierta(buscarDisco(e.gris, e.w, e.h, { minVuelta: 0.67 }), e)) antes++; }
  check(antes > sin, `(pidiéndole menos círculo, como antes, encuentra ${antes}: lo que se cambia por no inventárselo)`);
}
let falsos = 0; for (let i = 101; i <= 140; i++) { const e = escena(i, { conDisco: false }); if (buscarDisco(e.gris, e.w, e.h, { pista: e.hombro, evitar: e.cabeza })) falsos++; }
check(falsos <= 1, `sin disco en la imagen, no se lo inventa (${falsos} de 40)`);
check(buscarDisco(new Uint8Array(180 * 320).fill(120), 180, 320) === null, 'una imagen lisa: nada');
const kp = Array.from({ length: 33 }, () => [0.5, 0.5, 0]); kp[11] = [0.4, 0.3, 0.9]; kp[15] = [0.6, 0.55, 0.9];
check(pistaDeLaBarra(kp, 'sentadilla').y === 0.3 && pistaDeLaBarra(kp, 'peso_muerto').y === 0.55 && pistaDeLaBarra(null, 'banca') === null, 'la pista: los hombros en la sentadilla, las manos en lo demás');
check(ms < 400, `tarda ${ms.toFixed(0)} ms`);
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
