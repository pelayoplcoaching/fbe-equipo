// (iPhone 1.0.12, 21/12/2026; puntos 6 y 7 de «claude/propuesta-alto-nivel-fable.md») El texto que sigue a la voz y los
// subtítulos: con los trozos que da el iPhone ([{ t, s, d }], en orden), las frases con su segundo. Sin pantalla.

// Frases de una a dos líneas: se corta tras un punto, una pausa larga o a las 14 palabras. [{ t, s, f }] (f: hasta dónde)
export function frasesDe(trozos = [], { palabras = 14, pausa = 1.2 } = {}) {
  const out = [];
  let act = null;
  const cerrar = () => { if (act) { out.push(act); act = null; } };
  for (const x of trozos) {
    const ws = x.t.split(/\s+/).filter(Boolean);
    // un trozo largo se reparte por palabras (el segundo de cada parte, a proporción)
    for (let i = 0; i < ws.length; i += palabras) {
      const parte = ws.slice(i, i + palabras), s = x.s + (x.d * i) / ws.length, f = x.s + (x.d * Math.min(ws.length, i + palabras)) / ws.length;
      if (act && (s - act.f > pausa || act.t.split(' ').length + parte.length > palabras || /[.?!\u2026]$/.test(act.t))) cerrar();
      if (act) { act.t += ` ${parte.join(' ')}`; act.f = Math.max(act.f, f); } else act = { t: parte.join(' '), s, f: Math.max(f, s) };
    }
  }
  cerrar();
  return out;
}
// La frase que suena en el segundo t (o -1): la última que ha empezado
export function fraseEn(frases, t) {
  let k = -1;
  for (let i = 0; i < frases.length; i++) { if (frases[i].s <= t + 0.15) k = i; else break; }
  return k;
}
// Para guardarlas en poco sitio: [[segundo, texto], …] y vuelta
export const guardarFrases = (fs) => fs.map((f) => [Math.round(f.s * 10) / 10, f.t]);
export const abrirFrases = (l) => (Array.isArray(l) ? l.filter((x) => Array.isArray(x) && typeof x[1] === 'string').map(([s, t], i, a) => ({ s: Number(s) || 0, t, f: Number(a[i + 1]?.[0]) || (Number(s) || 0) + 4 })) : []);

// WebVTT (los subtítulos de un vídeo)
const reloj = (s) => { const ms = Math.max(0, Math.round(s * 1000)); const p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`; };
export function vtt(frases) {
  const limpio = (t) => t.replace(/-->/g, '\u2192').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\s+/g, ' ').trim();
  return `WEBVTT\n\n${frases.map((f, i) => {
    const sig = frases[i + 1]?.s ?? Infinity;
    const fin = Math.min(Math.max(f.f, f.s + 1), sig);
    return `${reloj(f.s)} --> ${reloj(fin > f.s ? fin : f.s + 0.5)}\n${limpio(f.t)}`;
  }).join('\n\n')}\n`;
}
