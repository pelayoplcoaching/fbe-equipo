// (21/12/2026, punto 17 de «claude/propuesta-alto-nivel-fable.md») Las fotos de progreso, alineadas: con los puntos del cuerpo
// (los mismos del análisis de la técnica, en el propio móvil) se calcula cómo mover, escalar y enderezar cada foto para que los
// hombros y las caderas caigan en el mismo sitio en todas. No cambia el cuerpo: solo encuadra. Aquí, las cuentas (sin pantalla).

// Los puntos de MediaPipe (0 a 1): nariz 0, hombros 11 y 12, caderas 23 y 24, tobillos 27 y 28
const VIS = 0.5;
const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const visto = (p) => !!p && (p.visibility ?? 1) >= VIS && p.x > -0.2 && p.x < 1.2 && p.y > -0.2 && p.y < 1.2;

// { hombros, caderas, tobillos (o null), tronco } en píxeles de la foto, o null si no se ven los hombros y las caderas.
// De perfil, con uno de cada lado vale.
export function cuerpoDe(puntos, ancho, alto) {
  if (!Array.isArray(puntos) || puntos.length < 29 || !(ancho > 0) || !(alto > 0)) return null;
  const par = (i, j) => { const a = puntos[i], b = puntos[j]; const p = visto(a) && visto(b) ? medio(a, b) : visto(a) ? a : visto(b) ? b : null; return p ? { x: p.x * ancho, y: p.y * alto } : null; };
  const hombros = par(11, 12), caderas = par(23, 24);
  if (!hombros || !caderas) return null;
  const tronco = Math.hypot(caderas.x - hombros.x, caderas.y - hombros.y);
  // (tumbado, del revés o demasiado pequeño: no es una foto de progreso que se pueda encuadrar)
  if (tronco < alto * 0.08 || caderas.y <= hombros.y || Math.abs(caderas.x - hombros.x) > tronco * 0.5) return null;
  return { hombros, caderas, tobillos: par(27, 28), tronco };
}

// Dónde cae el cuerpo en el marco: el centro de los hombros arriba y, abajo, las caderas o, si se ven en todas, los tobillos
const ARRIBA = 0.24, CADERAS = 0.52, TOBILLOS = 0.92;
const GIRO_MAX = 8 * (Math.PI / 180);

// cuerpos: uno por foto (de cuerpoDe). marco: { ancho, alto }. → por foto { escala, giro, x, y }: la foto se pinta con
// translate(x, y) · rotate(giro) · scale(escala)
export function ajustesFotos(cuerpos, marco) {
  if (!cuerpos.length || cuerpos.some((c) => !c)) return null;
  const enteros = cuerpos.every((c) => c.tobillos && c.tobillos.y > c.caderas.y);
  const destinoA = { x: marco.ancho / 2, y: marco.alto * ARRIBA };
  const largo = marco.alto * ((enteros ? TOBILLOS : CADERAS) - ARRIBA);
  return cuerpos.map((c) => {
    const b = enteros ? c.tobillos : c.caderas;
    // se endereza por el tronco, poco: una foto muy torcida se queda como está, solo encuadrada
    const inclinada = Math.atan2(c.caderas.x - c.hombros.x, c.caderas.y - c.hombros.y);
    const giro = Math.abs(inclinada) <= GIRO_MAX ? inclinada : 0;
    const escala = largo / Math.max(1, Math.hypot(b.x - c.hombros.x, b.y - c.hombros.y));
    const cos = Math.cos(giro) * escala, sen = Math.sin(giro) * escala;
    return { escala, giro, x: destinoA.x - (c.hombros.x * cos - c.hombros.y * sen), y: destinoA.y - (c.hombros.x * sen + c.hombros.y * cos) };
  });
}
export const punto = (a, p) => ({ x: a.x + (p.x * Math.cos(a.giro) - p.y * Math.sin(a.giro)) * a.escala, y: a.y + (p.x * Math.sin(a.giro) + p.y * Math.cos(a.giro)) * a.escala });

// El vídeo: qué dos fotos y con cuánta mezcla en cada momento. t de 0 a 1; n fotos; cada una se queda quieta y luego se
// funde con la siguiente; la última se queda el doble
export const SEG_FOTO = 1.3;
export const segundosVideo = (n) => Math.round((n + 1) * SEG_FOTO * 10) / 10;
export function momentoVideo(t, n) {
  if (n <= 1) return { a: 0, b: 0, mezcla: 0 };
  const p = Math.min(Math.max(t, 0), 1) * (n + 1);
  const i = Math.min(n - 1, Math.floor(p));
  if (i >= n - 1) return { a: n - 1, b: n - 1, mezcla: 0 };
  const f = p - i, funde = Math.max(0, (f - 0.6) / 0.4);
  return { a: i, b: i + 1, mezcla: funde * funde * (3 - 2 * funde) };
}
// Como mucho 8, repartidas: siempre la primera y la última
export function repartir(fotos, max = 8) {
  if (fotos.length <= max) return [...fotos];
  return Array.from({ length: max }, (_, i) => fotos[Math.round((i * (fotos.length - 1)) / (max - 1))]);
}
