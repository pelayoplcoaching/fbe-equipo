// (21/12/2026, punto 18 de «claude/propuesta-alto-nivel-fable.md») Encontrar el disco de la barra en un fotograma, para no tener que
// tocarlo: se proponen el centro y el círculo, y quien analiza los ve, los ajusta o toca otro. Experimental. Sin modelo ni red: cada
// borde de la imagen «vota» por los centros que podría tener un círculo de cada tamaño (el gradiente apunta hacia el centro), y gana
// el que tiene más vuelta entera. Con los puntos del cuerpo, se prefiere el que está donde
// tiene que estar la barra (pista) y nunca la cabeza (evitar).
const VUELTA = 36;   // los trozos de la circunferencia que se miran

// (23/12/2026, validación con vídeos reales: validacion-camara/INFORME.md, apartado 5) minVuelta, la parte de la circunferencia
// que tiene que verse, sube de 0,67 a 0,85. Con 0,67, en 378 fotogramas reales sin disco proponía uno en 260 (69 %): sobre la
// cabeza, el cuerpo o una silla. Con 0,85, en 19 (5 %), y con disco a la vista acierta en 34 de 53 en vez de en 35. Lo que se
// pierde: discos medio tapados por un brazo (en las escenas dibujadas de test/disco.test.mjs, 45 de 60 en vez de 51). Cuando
// no lo ve claro no propone nada y se toca el disco, como siempre.
// gris: Uint8Array de w × h (mejor pequeño: 200-320 px de lado mayor). pista: { x, y } de 0 a 1 o null. min y max: el radio, en parte
// del lado mayor. Devuelve { x, y (0 a 1), r (en parte del lado mayor), vuelta (0 a 1) } o null si no lo ve claro
export function buscarDisco(gris, w, h, { pista = null, evitar = null, min = 0.045, max = 0.2, minVuelta = 0.85 } = {}) {
  const lado = Math.max(w, h), r0 = Math.max(5, Math.round(min * lado)), r1 = Math.max(r0 + 2, Math.round(max * lado)), nr = r1 - r0 + 1;
  // Un poco de desenfoque (3 × 3), que el ruido de la cámara tuerce los bordes
  { const b = new Uint8Array(gris.length); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; b[i] = (gris[i - w - 1] + gris[i - w] + gris[i - w + 1] + gris[i - 1] + gris[i] + gris[i + 1] + gris[i + w - 1] + gris[i + w] + gris[i + w + 1]) / 9; } gris = b; }
  // Los bordes (Sobel) y hacia dónde miran
  const mag = new Float32Array(w * h), ux = new Float32Array(w * h), uy = new Float32Array(w * h);
  const hist = new Uint32Array(1500); let total = 0;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x;
    const gx = gris[i - w + 1] + 2 * gris[i + 1] + gris[i + w + 1] - gris[i - w - 1] - 2 * gris[i - 1] - gris[i + w - 1];
    const gy = gris[i + w - 1] + 2 * gris[i + w] + gris[i + w + 1] - gris[i - w - 1] - 2 * gris[i - w] - gris[i - w + 1];
    const m = Math.hypot(gx, gy); mag[i] = m; if (m > 1) { ux[i] = gx / m; uy[i] = gy / m; }
    hist[Math.min(1499, m | 0)]++; total++;
  }
  // Un quinto de la imagen como mucho son bordes (y nunca los que son casi ruido)
  let corte = 1499, van = 0; while (corte > 1 && van < total * 0.2) van += hist[--corte];
  corte = Math.max(24, corte);
  const bordes = []; for (let i = 0; i < w * h; i++) if (mag[i] >= corte) bordes.push(i);
  if (bordes.length < 30) return null;
  // Los votos: por cada borde y cada tamaño, los dos centros posibles (el disco puede ser más claro o más oscuro que lo de detrás)
  const votos = new Float32Array(w * h * nr);
  for (const i of bordes) {
    const x = i % w, y = (i / w) | 0;
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < nr; k++) {
      const r = r0 + k, cx = Math.round(x + s * ux[i] * r), cy = Math.round(y + s * uy[i] * r);
      if (cx < 1 || cy < 1 || cx >= w - 1 || cy >= h - 1) continue;
      votos[(k * h + cy) * w + cx] += 1;
    }
  }
  // Los mejores centros: lo votado en su vecindad (3 × 3 × 3) en proporción a lo largo del círculo
  const cand = [];
  for (let k = 0; k < nr; k++) for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const c = (k * h + y) * w + x; if (votos[c] < 2) continue;
    let s = 0;
    for (let dk = -1; dk <= 1; dk++) { if (k + dk < 0 || k + dk >= nr) continue; const b = ((k + dk) * h + y) * w + x; s += votos[b - w - 1] + votos[b - w] + votos[b - w + 1] + votos[b - 1] + votos[b] + votos[b + 1] + votos[b + w - 1] + votos[b + w] + votos[b + w + 1]; }
    if (evitar && Math.hypot(x - evitar.x * w, y - evitar.y * h) < evitar.r * lado) continue;   // (la cabeza también es redonda)
    const r = r0 + k; let p = s / (2 * Math.PI * r);
    if (pista) { const d = Math.hypot(x - pista.x * w, y - pista.y * h) / lado; p *= 0.45 + 0.55 * Math.exp(-(d * d) / (2 * 0.09 * 0.09)); }
    if (p > 0.6) cand.push([p, x, y, r]);
  }
  if (!cand.length) return null;
  cand.sort((a, b) => b[0] - a[0]);
  // De los 60 más votados (sin repetir casi el mismo), el que tiene la vuelta más entera; a igualdad, el más grande (el disco, no su
  // buje ni su letra)
  const vuelta = (cx, cy, r) => {
    let n = 0, dentro = 0;
    for (let a = 0; a < VUELTA; a++) {
      const t = (a / VUELTA) * 2 * Math.PI, dx = Math.cos(t), dy = Math.sin(t); let si = 0;
      for (let e = -2; e <= 2; e++) { const x = Math.round(cx + dx * (r + e)), y = Math.round(cy + dy * (r + e)); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; const i = y * w + x, c = ux[i] * dx + uy[i] * dy; if (mag[i] >= corte * 0.7 && Math.abs(c) > 0.92 && mag[i] > Math.abs(si)) si = c > 0 ? mag[i] : -mag[i]; }
      if (si) { n++; dentro += Math.sign(si); }
    }
    // (en un disco, el paso de dentro afuera es siempre del mismo signo: más claro o más oscuro; en el ruido, a medias)
    return [n / VUELTA, n ? Math.abs(dentro) / n : 0];
  };
  const vistos = []; let mejor = null;
  for (const [p, x, y, r] of cand) {
    if (vistos.length >= 80) break;
    if (vistos.some((v) => Math.abs(v[0] - x) < 2 && Math.abs(v[1] - y) < 2 && Math.abs(v[2] - r) < 2)) continue;
    vistos.push([x, y, r]);
    const [v, igual] = vuelta(x, y, r); if (v < minVuelta || igual < 0.6) continue;
    const nota = v * igual * Math.min(1.6, p) * (1 + 0.5 * (r / r1));
    if (!mejor || nota > mejor.nota) mejor = { x, y, r, v, nota };
  }
  if (!mejor) return null;
  return { x: mejor.x / w, y: mejor.y / h, r: mejor.r / lado, vuelta: Math.round(mejor.v * 100) / 100 };
}

// Dónde se espera la barra con los puntos del cuerpo (kp: [x, y, visible] de 0 a 1): en la sentadilla, por los hombros (en la espalda);
// en lo demás, en las manos. null si no se ven
export function pistaDeLaBarra(kp, clave) {
  const de = (a, b) => { const l = [kp?.[a], kp?.[b]].filter((p) => p && p[2] >= 0.4); return l.length ? { x: l.reduce((t, p) => t + p[0], 0) / l.length, y: l.reduce((t, p) => t + p[1], 0) / l.length } : null; };
  return clave === 'sentadilla' ? de(11, 12) || de(15, 16) : de(15, 16) || de(11, 12);
}
// La cabeza, para no confundirla con un disco: su centro (entre las orejas o la nariz) y hasta dónde llega (de la cabeza a los hombros)
export function cabezaDe(kp) {
  const ve = (i) => (kp?.[i] && kp[i][2] >= 0.4 ? kp[i] : null), o = ve(7) || ve(8) || ve(0), h = ve(11) || ve(12);
  return o && h ? { x: o[0], y: o[1], r: Math.min(0.12, Math.hypot(o[0] - h[0], o[1] - h[1]) * 0.75) } : null;
}
