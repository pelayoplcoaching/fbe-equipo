// Vista previa por software: la figura desde varios angulos, con sombreado plano y un color por grupo. node pinta.mjs <salida.png> [az,...]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
export function png(w, h, rgb) {
  const fila = w * 3 + 1, raw = Buffer.alloc(fila * h);
  for (let y = 0; y < h; y++) { raw[y * fila] = 0; rgb.copy(raw, y * fila + 1, y * w * 3, (y + 1) * w * 3); }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
export const COLOR = { piel: [222, 216, 232], hueso: [226, 220, 205], n_musculo: [150, 118, 116], pectoral: [124, 92, 255], espalda: [124, 92, 255], deltoides: [170, 150, 255], cuadriceps: [124, 92, 255], gluteo: [170, 150, 255], isquiotibiales: [200, 188, 255], biceps: [90, 60, 220], triceps: [200, 188, 255], abdominales: [170, 150, 255], gemelo: [90, 60, 220], antebrazo: [200, 188, 255], aductores: [170, 150, 255], lumbares: [90, 60, 220] };
export function pintar(ps, azs, { esc = 0.42, el = 5, fondo = [18, 16, 28] } = {}) {
  const C = [0, -100, 815]; const w1 = Math.ceil(760 * esc), H = Math.ceil(1760 * esc), W = w1 * azs.length;
  const rgb = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) { rgb[i * 3] = fondo[0]; rgb[i * 3 + 1] = fondo[1]; rgb[i * 3 + 2] = fondo[2]; }
  azs.forEach((az, n) => {
    const zb = new Float32Array(w1 * H).fill(-Infinity);
    const e = el * Math.PI / 180, a = az * Math.PI / 180;
    const f = [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)], r = [Math.cos(a), Math.sin(a), 0];
    const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    const L = (() => { const l = [f[0] + r[0] * 0.5 + u[0] * 0.6, f[1] + r[1] * 0.5 + u[1] * 0.6, f[2] + r[2] * 0.5 + u[2] * 0.6]; const m = Math.hypot(...l); return l.map((x) => x / m); })();
    for (const p of ps) {
      const col = p.col || COLOR[p.g] || [200, 200, 200];
      const nv = p.P.length / 3; const X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv);
      for (let i = 0; i < nv; i++) { const x = p.P[i * 3] - C[0], y = p.P[i * 3 + 1] - C[1], z = p.P[i * 3 + 2] - C[2]; X[i] = (x * r[0] + y * r[1] + z * r[2]) * esc + w1 / 2; Y[i] = H / 2 - (x * u[0] + y * u[1] + z * u[2]) * esc; Z[i] = x * f[0] + y * f[1] + z * f[2]; }
      for (let t = 0; t < p.I.length; t += 3) {
        const a0 = p.I[t], a1 = p.I[t + 1], a2 = p.I[t + 2];
        const x0 = X[a0], y0 = Y[a0], x1 = X[a1], y1 = Y[a1], x2 = X[a2], y2 = Y[a2];
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (area === 0) continue;
        // normal de la cara (en el mundo)
        const ax = p.P[a1 * 3] - p.P[a0 * 3], ay = p.P[a1 * 3 + 1] - p.P[a0 * 3 + 1], az2 = p.P[a1 * 3 + 2] - p.P[a0 * 3 + 2], bx = p.P[a2 * 3] - p.P[a0 * 3], by = p.P[a2 * 3 + 1] - p.P[a0 * 3 + 1], bz = p.P[a2 * 3 + 2] - p.P[a0 * 3 + 2];
        let nx = ay * bz - az2 * by, ny = az2 * bx - ax * bz, nz = ax * by - ay * bx; const nm = Math.hypot(nx, ny, nz) || 1; nx /= nm; ny /= nm; nz /= nm;
        let d = nx * L[0] + ny * L[1] + nz * L[2]; const cara = nx * f[0] + ny * f[1] + nz * f[2];
        if (cara < 0) d = -d * 0.35;   // por dentro: mas oscuro
        const luz = 0.38 + 0.62 * Math.max(0, d);
        const xa = Math.max(0, Math.floor(Math.min(x0, x1, x2))), xb = Math.min(w1 - 1, Math.ceil(Math.max(x0, x1, x2))), ya = Math.max(0, Math.floor(Math.min(y0, y1, y2))), yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
        const z0 = Z[a0], z1 = Z[a1], z2 = Z[a2], inv = 1 / area;
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
          const px = x + 0.5, py = y + 0.5;
          const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * inv, w1b = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * inv, w2 = 1 - w0 - w1b;
          if (w0 < 0 || w1b < 0 || w2 < 0) continue;
          const z = w0 * z0 + w1b * z1 + w2 * z2, k = y * w1 + x;
          if (z > zb[k]) { zb[k] = z; const o = (y * W + n * w1 + x) * 3; rgb[o] = col[0] * luz; rgb[o + 1] = col[1] * luz; rgb[o + 2] = col[2] * luz; }
        }
      }
    }
  });
  return png(W, H, rgb);
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const { piezas } = await import('./leer.mjs');
  const azs = (process.argv[3] || '0,60,180,240').split(',').map(Number);
  writeFileSync(process.argv[2] || 'previa.png', pintar(piezas(), azs));
}
