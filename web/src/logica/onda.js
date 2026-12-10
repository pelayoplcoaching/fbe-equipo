// (sonido 91) La forma de onda de cada sonido del descanso, para dibujarla en Ajustes → Sonido: n barras de 0 a 1. Lógica
// pura (test/avisos1.test.mjs).

// De las muestras de un sonido grabado: el pico de cada tramo, con el más alto a 1
export function picos(datos, n = 40) {
  const len = datos?.length || 0;
  if (!len || n < 1) return Array(Math.max(0, n)).fill(0);
  const paso = len / n, out = [];
  for (let i = 0; i < n; i++) {
    let m = 0;
    const a = Math.floor(i * paso), b = Math.max(a + 1, Math.min(len, Math.floor((i + 1) * paso)));
    for (let j = a; j < b; j++) { const v = Math.abs(datos[j] || 0); if (v > m) m = v; }
    out.push(m);
  }
  return normalizar(out);
}
// De los que se tocan con notas (el motivo FBE, el pitido suave): [frecuencia, inicio, duración, volumen] → su envolvente
// (cada nota sube de golpe y se apaga con su duración)
export function ondaDeNotas(notas = [], n = 40, dur = null) {
  if (!notas.length || n < 1) return Array(Math.max(0, n)).fill(0);
  const total = dur || Math.max(0.1, ...notas.map(([, t, d]) => t + d + 0.15));
  const out = Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) * total) / n;
    let a = 0;
    for (const [, t0, d, v = 1] of notas) if (t >= t0 && t <= t0 + d + 0.15) a += v * Math.exp((-(t - t0) / Math.max(0.05, d)) * 2.2);
    return a;
  });
  return normalizar(out);
}
const normalizar = (xs) => { const max = Math.max(...xs) || 1; return xs.map((v) => Math.round((v / max) * 100) / 100); };
// El pitido suave (sesion-audio.js, pitidoSuave): dos notas de 0,22 s
export const NOTAS_SUAVE = [[880, 0, 0.22, 1], [880, 0.28, 0.22, 1]];
