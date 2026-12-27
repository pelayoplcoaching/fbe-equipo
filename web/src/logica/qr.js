// (27/12/2026, FBE Esencial de regalo) Un código QR para la tarjeta que se imprime: modo de bytes, corrección M, versiones de la 1 a
// la 10 (hasta 213 bytes: de sobra para un enlace). Sin librerías. codigoQR(texto) → matriz de booleanos (true = negro), sin el
// margen blanco de alrededor (al pintarlo hacen falta 4 módulos por lado); trazoQR(matriz) → el «d» de un path de SVG.
// (norma ISO/IEC 18004; test/dos-regalo.test.mjs lo compara con uno leído por un lector de verdad)

// Por versión: [códigos de corrección por bloque, [[bloques, datos por bloque], …]] (corrección M)
const BLOQUES = [null, [10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]], [16, [[4, 27]]], [18, [[4, 31]]],
  [22, [[2, 38], [2, 39]]], [22, [[3, 36], [2, 37]]], [26, [[4, 43], [1, 44]]]];
const ALINEA = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
export const MAX_QR = 213;

// El campo GF(256) con x^8+x^4+x^3+x^2+1
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 285 : x << 1; }
const por = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function correccion(datos, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const s = new Array(g.length + 1).fill(0); g.forEach((c, j) => { s[j] ^= c; s[j + 1] ^= por(c, EXP[i]); }); g = s; }
  const r = [...datos, ...new Array(n).fill(0)];
  for (let i = 0; i < datos.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= por(c, f); }); }
  return r.slice(datos.length);
}

function codigos(bytes, v) {
  const [nec, grupos] = BLOQUES[v];
  const total = grupos.reduce((s, [b, d]) => s + b * d, 0);
  const bits = [];
  const mete = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  mete(4, 4); mete(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => mete(b, 8));
  mete(0, Math.min(4, total * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const datos = [];
  for (let i = 0; i < bits.length; i += 8) datos.push(bits.slice(i, i + 8).reduce((s, b) => s * 2 + b, 0));
  for (let k = 0; datos.length < total; k++) datos.push(k % 2 ? 17 : 236);
  const bloques = [];
  let p = 0;
  for (const [b, d] of grupos) for (let i = 0; i < b; i++) { const t = datos.slice(p, p + d); p += d; bloques.push([t, correccion(t, nec)]); }
  const sale = [];
  const largo = Math.max(...bloques.map(([t]) => t.length));
  for (let i = 0; i < largo; i++) for (const [t] of bloques) if (i < t.length) sale.push(t[i]);
  for (let i = 0; i < nec; i++) for (const [, c] of bloques) sale.push(c[i]);
  return sale;
}

const MASCARAS = [(f, c) => (f + c) % 2 === 0, (f) => f % 2 === 0, (f, c) => c % 3 === 0, (f, c) => (f + c) % 3 === 0,
  (f, c) => (Math.floor(f / 2) + Math.floor(c / 3)) % 2 === 0, (f, c) => ((f * c) % 2) + ((f * c) % 3) === 0,
  (f, c) => (((f * c) % 2) + ((f * c) % 3)) % 2 === 0, (f, c) => (((f + c) % 2) + ((f * c) % 3)) % 2 === 0];
const resto = (x, g, n) => { let r = x << n; for (let i = 31 - Math.clz32(r); i >= n; i--) if ((r >> i) & 1) r ^= g << (i - n); return (x << n) | r; };

function pesa(m) {
  const n = m.length;
  let p = 0, negros = 0;
  const linea = (en) => {
    let racha = 1, txt = '';
    for (let i = 0; i < n; i++) {
      txt += en(i) ? '1' : '0';
      if (i && en(i) === en(i - 1)) { racha++; if (racha === 5) p += 3; else if (racha > 5) p++; } else racha = 1;
    }
    for (let i = 0; i + 11 <= n; i++) { const t = txt.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
  };
  for (let a = 0; a < n; a++) { linea((i) => m[a][i]); linea((i) => m[i][a]); }
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) {
    if (m[f][c]) negros++;
    if (f && c && m[f][c] === m[f - 1][c] && m[f][c] === m[f][c - 1] && m[f][c] === m[f - 1][c - 1]) p += 3;
  }
  return p + Math.floor(Math.abs((negros * 100) / (n * n) - 50) / 5) * 10;
}

export function codigoQR(texto) {
  const bytes = [...new TextEncoder().encode(String(texto))];
  const v = BLOQUES.findIndex((b, i) => b && b[1].reduce((s, [x, d]) => s + x * d, 0) * 8 >= 4 + (i < 10 ? 8 : 16) + bytes.length * 8);
  if (v < 1) throw new Error('Demasiado largo para el QR');
  const n = 17 + v * 4;
  const m = Array.from({ length: n }, () => new Array(n).fill(false)), fijo = Array.from({ length: n }, () => new Array(n).fill(false));
  const pon = (f, c, x) => { if (f >= 0 && c >= 0 && f < n && c < n) { m[f][c] = !!x; fijo[f][c] = true; } };
  for (const [f, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) {
      const d = Math.max(Math.abs(i - 3), Math.abs(j - 3));
      pon(f + i, c + j, d !== 2 && d < 4);
    }
  }
  for (let i = 8; i < n - 8; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
  for (const f of ALINEA[v]) for (const c of ALINEA[v]) {
    if ((f === 6 && c === 6) || (f === 6 && c === n - 7) || (f === n - 7 && c === 6)) continue;
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) pon(f + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  }
  const formato = (k) => {
    const b = resto(k, 0x537, 10) ^ 0x5412;  // (corrección M: 00)
    for (let i = 0; i < 15; i++) {
      const x = (b >> i) & 1;
      if (i < 6) pon(i, 8, x); else if (i < 8) pon(i + 1, 8, x); else if (i === 8) pon(8, 7, x); else pon(8, 14 - i, x);
      if (i < 8) pon(8, n - 1 - i, x); else pon(n - 15 + i, 8, x);
    }
    pon(n - 8, 8, 1);
  };
  formato(0);
  if (v > 6) { const b = resto(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const x = (b >> i) & 1, a = Math.floor(i / 3), z = n - 11 + (i % 3); pon(a, z, x); pon(z, a, x); } }
  const bits = codigos(bytes, v).flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (b >> i) & 1));
  let k = 0, arriba = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let i = 0; i < n; i++) { const f = arriba ? n - 1 - i : i; for (const cc of [c, c - 1]) if (!fijo[f][cc]) m[f][cc] = bits[k++] === 1; }
    arriba = !arriba;
  }
  let mejor = null;
  MASCARAS.forEach((mas, q) => {
    formato(q);
    const t = m.map((fila, f) => fila.map((x, c) => (fijo[f][c] ? x : x !== mas(f, c))));
    const p = pesa(t);
    if (!mejor || p < mejor.p) mejor = { p, t };
  });
  return mejor.t;
}

export const trazoQR = (m) => m.map((fila, f) => fila.map((x, c) => (x ? `M${c} ${f}h1v1h-1z` : '')).join('')).join('');
