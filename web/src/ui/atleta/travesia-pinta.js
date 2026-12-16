// «La travesía»: cómo se pinta el juego en su lienzo (el juego en sí, en logica/travesia.js). Todo a mano, con formas
// planas en la paleta de la casa: sin imágenes que descargar. Va con el trozo del juego, que solo se pide al abrirlo.
import { azar, perfil, altoTerreno, VENTISCA } from '../../logica/travesia.js';
import { fugaz, estirar, parpadea, colaAlViento, impetu, sacudida, entrada, hayAurora, alturaAstro, avisoDe, zoomDe, metaFinal } from '../../logica/travesia-efectos.js';

const NOCHE = '#0B0726', MORADO_NOCHE = '#1E1548', TIZA = '#F1F0F6', ORO = '#F2C230';
// (color, mejora 16) el violeta y la lavanda del juego son el acento elegido (claro y oscuro); con el morado FBE, los de siempre.
// (El resto del juego conserva su paleta de ilustración: pieles del lobo, paisajes y cielos.)
let VIOLETA = '#5438D8', LAVANDA = '#A08CFF';
export function acentoTravesia(claro, oscuro) { if (/^#[0-9A-F]{6}$/i.test(claro || '')) VIOLETA = claro; if (/^#[0-9A-F]{6}$/i.test(oscuro || '')) LAVANDA = oscuro; }

// (App Store, 15/12/2026) Colores más vivos en la pantalla del iPhone. Las pantallas de los iPhone (y de los Mac) pintan la
// gama de color amplia (Display P3). En ellas, el lienzo del juego se pide en P3 y cada color que se le da (en hex, rgb o
// rgba, y los de los degradados) se lleva un 60 % del camino hacia su versión más saturada de P3: el cielo, la aurora, el
// oro de las estrellas y la luna ganan viveza; los grises y el negro no cambian. En otra pantalla, como siempre.
const M_P3 = [[0.8225, 0.1774, 0], [0.0332, 0.9669, 0], [0.0171, 0.0724, 0.9108]];
const lineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const VIVEZA = 0.6;
const r3 = (x) => Math.round(Math.min(1, Math.max(0, x)) * 1000) / 1000;
export function aP3(color, k = VIVEZA) {
  if (typeof color !== 'string') return color;
  let r, g, b, a = 1;
  const t = color.trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t);
  if (m) {
    const h = m[1].length === 3 ? m[1].split('').map((x) => x + x).join('') : m[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  } else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(t))) {
    [r, g, b] = [m[1], m[2], m[3]].map((x) => Number(x) / 255);
    if (m[4] != null) a = Number(m[4]);
  } else return color;
  const L = [lineal(r), lineal(g), lineal(b)];
  const igual = M_P3.map((f) => gamma(f[0] * L[0] + f[1] * L[1] + f[2] * L[2]));
  const [pr, pg, pb] = [r, g, b].map((v, i) => r3(igual[i] + (v - igual[i]) * k));
  return `color(display-p3 ${pr} ${pg} ${pb}${a < 1 ? ` / ${r3(a)}` : ''})`;
}
function conColoresVivos(c) {
  if (!c || c.__vivo) return c;
  const cache = new Map();
  const vivo = (x) => { if (typeof x !== 'string') return x; let v = cache.get(x); if (v === undefined) { v = aP3(x); if (cache.size < 800) cache.set(x, v); } return v; };
  const proto = Object.getPrototypeOf(c);
  for (const prop of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const d = Object.getOwnPropertyDescriptor(proto, prop);
    if (!d?.set) continue;
    Object.defineProperty(c, prop, { configurable: true, get() { return d.get.call(c); }, set(v) { d.set.call(c, vivo(v)); } });
  }
  for (const f of ['createLinearGradient', 'createRadialGradient', 'createConicGradient']) {
    if (typeof c[f] !== 'function') continue;
    const orig = c[f].bind(c);
    c[f] = (...args) => { const gr = orig(...args); const parada = gr.addColorStop.bind(gr); gr.addColorStop = (o, col) => parada(o, vivo(col)); return gr; };
  }
  c.__vivo = true;
  return c;
}
// El contexto del lienzo del juego: en P3 y con colores vivos si la pantalla lo pinta; si no, el de siempre
export function contextoJuego(lienzo) {
  let c = null;
  const p3 = typeof matchMedia === 'function' && matchMedia('(color-gamut: p3)').matches;
  if (p3) { try { c = lienzo.getContext('2d', { colorSpace: 'display-p3' }); } catch { c = null; } }
  if (!c) c = lienzo.getContext('2d');
  if (p3 && c?.getContextAttributes?.()?.colorSpace === 'display-p3') conColoresVivos(c);
  return sinRadiosNegativos(c);
}

// (v0.207) Un óvalo o un arco con radio negativo (algo que se encoge en su animación y pasa de 0 un instante) hace que
// el navegador corte el dibujo con un error («IndexSizeError»: pasó una vez en la 0.153). En los lienzos del juego, un radio
// negativo se queda en 0: ese trozo no se ve durante ese cuadro y lo demás sigue.
export function sinRadiosNegativos(c) {
  if (!c || c.__radiosSeguros) return c;
  const ovalo = typeof c.ellipse === 'function' ? c.ellipse.bind(c) : null, arco = typeof c.arc === 'function' ? c.arc.bind(c) : null;
  const r0 = (r) => (r > 0 ? r : 0);
  if (ovalo) c.ellipse = (x, y, rx, ry, ...resto) => ovalo(x, y, r0(rx), r0(ry), ...resto);
  if (arco) c.arc = (x, y, r, ...resto) => arco(x, y, r0(r), ...resto);
  c.__radiosSeguros = true;
  return c;
}

// Tres cordilleras al fondo, de lejos a cerca: cada una, una fila de picos que se repite cada `periodo` px
function cordillera(semilla, { periodo, alto, ancho, n }) {
  const r = azar(semilla);
  return Array.from({ length: n }, (_, i) => ({
    x: (i + 0.15 + r() * 0.7) * (periodo / n),
    h: alto * (0.55 + r() * 0.45),
    w: ancho * (0.75 + r() * 0.6),
  })).sort((a, b) => a.h - b.h);   // (los altos, delante)
}

export function nuevoPaisaje(semilla = 1) {
  const r = azar(semilla * 31 + 7);
  return {
    // (tanda 5) las estrellas, de tres colores (c: 0 tiza, 1 lavanda, 2 cálida) y las más grandes con destello en cruz
    estrellas: Array.from({ length: 96 }, (_, i) => ({ x: r(), y: r() * 0.62, t: i < 8 ? 2.2 + r() * 0.8 : 0.5 + r() * 1.4, f: r() * 6.28, v: 0.6 + r() * 1.6, c: i % 7 === 3 ? 2 : i % 4 === 1 ? 1 : 0, cruz: i < 8 })),
    // la Vía Láctea: un reguero de puntitos en diagonal
    lactea: Array.from({ length: 120 }, () => { const a = r(); return { x: a, y: 0.06 + a * 0.36 + (r() - r()) * 0.09, t: 0.6 + r() * 0.9, a: 0.12 + r() * 0.22 }; }),
    // las nubes: dos capas (la de lejos, más lenta y más tenue), cada nube con sus lóbulos
    nubes: Array.from({ length: 7 }, (_, i) => ({ x: r() * 1.5, y: 0.1 + r() * 0.36, w: 70 + r() * 90, lejos: i % 2 === 0, lobulos: Array.from({ length: 4 }, (__, k) => ({ dx: (k - 1.5) * 0.3 + (r() - 0.5) * 0.1, dy: (r() - 0.5) * 0.12, rx: 0.3 + r() * 0.16, ry: 0.11 + r() * 0.07 })) })),
    // el suelo: matas en la línea, flores, brillos de la nieve, piedras del fondo y lo que pasa por delante
    matas: Array.from({ length: 30 }, () => ({ x: r() * 900, h: 5 + r() * 8, f: r() * 6.28, n: 2 + Math.floor(r() * 3) })),
    flores: Array.from({ length: 9 }, () => ({ x: r() * 900, h: 7 + r() * 6, c: Math.floor(r() * 3), f: r() * 6.28 })),
    brillos: Array.from({ length: 22 }, () => ({ x: r() * 900, y: 8 + r() * 70, f: r() * 6.28, v: 1 + r() * 2 })),
    piedras: Array.from({ length: 8 }, () => ({ x: r() * 800, s: 7 + r() * 12, a: 0.6 + r() * 0.7 })),
    delante: Array.from({ length: 7 }, (_, i) => ({ x: r() * 1300, s: 0.7 + r() * 0.8, roca: i % 3 === 2, f: r() * 6.28 })),
    pinos2: Array.from({ length: 12 }, () => ({ x: r() * 800, h: 0.05 + r() * 0.05 })),
    luciernagas: Array.from({ length: 14 }, () => ({ x: r(), y: 0.2 + r() * 0.7, f: r() * 6.28, v: 0.5 + r() })),
    pajaros: Array.from({ length: 4 }, () => ({ x: r(), y: 0.16 + r() * 0.2, f: r() * 6.28, s: 5 + r() * 4 })),
    capas: [
      { v: 0.035, luz: '#3A2E8E', sombra: '#2E2475', nieve: 0.5, picos: cordillera(semilla + 11, { periodo: 1100, alto: 0.4, ancho: 0.66, n: 6 }), periodo: 1100 },
      { v: 0.09, luz: '#30257A', sombra: '#251C63', nieve: 0.28, picos: cordillera(semilla + 23, { periodo: 900, alto: 0.27, ancho: 0.52, n: 6 }), periodo: 900 },
      { v: 0.2, luz: '#261C66', sombra: '#1C144F', nieve: 0, picos: cordillera(semilla + 37, { periodo: 700, alto: 0.13, ancho: 0.42, n: 7 }), periodo: 700 },
    ],
    hierbas: Array.from({ length: 26 }, () => ({ x: r() * 900, y: 6 + r() * 60, w: 6 + r() * 16 })),
    // (tanda 1) lo que cae del cielo (lluvia o nieve) y los pinos del bosque
    gotas: Array.from({ length: 46 }, () => ({ x: r(), y: r(), v: 0.6 + r() * 0.8, f: r() * 6.28 })),
    pinos: Array.from({ length: 9 }, () => ({ x: r() * 800, h: 0.09 + r() * 0.08 })),
    chispas: [],   // lo que salta al coger una estrella o al caer: { x, y, vx, vy, t, oro }
    // (tanda 5) el polvo, el vaho, las estrellas que vuelan al marcador, los trozos del escudo, los aros del doble salto y las huellas
    polvo: [], vaho: [], volando: [], trozos: [], aros: [], huellas: [],
    t0: null, tCae: null, tTropiezo: null, tFin: null, tPolvo: 0, tVaho: 0, pisada: 0, rayo: -99,
    zancada: 0,
    ciervo: 120 + r() * 420,   // (travesia-bella) dónde asoma el ciervo de lejos
    // (top, tanda 1) los textos que suben («¡Por los pelos!», «+2») y las cordilleras ya pintadas (se pintan una vez y se desplazan)
    textos: [], fondo: null, estela: [],
    // (jugo) las ondas de la caída limpia, las copias del doble salto, lo que salta del suelo, los pedazos del aullido, la
    // cinta del combo, los fuegos del récord y el momento del destello
    ondas: [], ecos: [], suelto: [], pedazos: [], cinta: [], fuegos: [], tDestello: -9, tDoble: -9, consLinea: null,
  };
}

// (top, tanda 1) Cada cordillera, pintada una vez en su lienzo (un tramo de `periodo` px que se repite sin costura: lo que
// sobresale de un tramo se pinta también en el siguiente) y luego solo desplazada. Se vuelve a pintar si cambia la altura
// de la pantalla, la hora o la calidad.
function cordilleraPintada(capa, nc, { suelo, dpr, deDia, tinte, bruma, ligero }) {
  if (typeof document === 'undefined') return null;
  const alto = Math.ceil(suelo * Math.max(capa.picos.reduce((m, q) => Math.max(m, q.h), 0), ligero ? 0 : 0.24)) + 2;
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.ceil(capa.periodo * dpr); lienzo.height = Math.ceil(alto * dpr);
  const c = contextoJuego(lienzo);
  if (!c) return null;
  c.setTransform(dpr, 0, 0, dpr, 0, alto * dpr - suelo * dpr);   // (y en las mismas medidas que la pantalla: el pie, en `suelo`)
  for (let k = -1; k <= 1; k++) {
    for (const m of capa.picos) {
      const cx = k * capa.periodo + m.x, h = m.h * suelo, medio = (m.w * suelo) / 2;
      if (cx + medio < 0 || cx - medio > capa.periodo) continue;
      tri(c, cx - medio, suelo, cx, suelo - h, cx + medio * 0.12, suelo, capa.sombra);
      tri(c, cx, suelo - h, cx + medio, suelo, cx + medio * 0.12, suelo, capa.luz);
      if (capa.nieve) {
        c.globalAlpha = capa.nieve;
        tri(c, cx, suelo - h, cx + medio * 0.3, suelo - h * 0.7, cx + medio * 0.06, suelo - h * 0.76, TIZA);
        c.globalAlpha = capa.nieve * 0.45;
        tri(c, cx, suelo - h, cx - medio * 0.26, suelo - h * 0.74, cx + medio * 0.06, suelo - h * 0.76, TIZA);
        c.globalAlpha = 1;
      }
      if (nc < 2 && !deDia) {
        c.strokeStyle = `rgba(${tinte}, ${nc ? 0.22 : 0.34})`; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(cx, suelo - h); c.lineTo(cx + medio * 0.55, suelo - h * 0.45); c.stroke();
      }
    }
  }
  if (!ligero) {
    const velo = c.createLinearGradient(0, suelo - suelo * 0.24, 0, suelo);
    velo.addColorStop(0, `rgba(${bruma}, 0)`); velo.addColorStop(1, `rgba(${bruma}, ${[0.42, 0.3, 0.16][nc]})`);
    c.fillStyle = velo; c.fillRect(0, suelo - suelo * 0.24, capa.periodo, suelo * 0.24);
  }
  return { lienzo, alto };
}

// (top, tanda 2) Un ciervo de la estampida, al galope (x, base: su centro en el suelo, en px; u: px por metro)
// (jugo, tanda 10) mira: el lobo se acerca y el ciervo gira la cabeza hacia él
function ciervo(c, x, base, u, t, semilla, mira = false) {
  const k = u * 0.72, f = t * 11 + semilla, salto = Math.max(0, Math.sin(f)) * 0.12;
  c.save(); c.translate(x, base - salto * u); c.scale(k, -k);
  c.fillStyle = '#6A58B8'; c.strokeStyle = '#5A4A9E'; c.lineCap = 'round';
  c.lineWidth = 0.16;
  const a = Math.sin(f) * 0.5, b = Math.sin(f + 2.4) * 0.5;
  for (const [px, ang] of [[-0.55, a], [-0.35, -a], [0.45, b], [0.62, -b]]) { c.beginPath(); c.moveTo(px, 0.95); c.lineTo(px + Math.sin(ang) * 0.5, 0.95 - Math.cos(ang) * 0.95); c.stroke(); }
  c.beginPath(); c.ellipse(0, 1.2, 0.85, 0.36, 0, 0, 6.3); c.fill();
  c.beginPath(); c.moveTo(0.55, 1.35); c.lineTo(0.95, 1.95); c.lineTo(1.18, 1.85); c.lineTo(0.8, 1.2); c.closePath(); c.fill();
  // (la cabeza: mirando adelante o, si mira, girada hacia atrás, hacia el lobo)
  const hx = mira ? 0.82 : 1.18, inc = mira ? 0.45 : -0.4;
  c.beginPath(); c.ellipse(hx, 1.98, 0.26, 0.15, inc, 0, 6.3); c.fill();
  c.lineWidth = 0.07; c.strokeStyle = '#A08CFF';
  for (const d of [-0.12, 0.08]) { const b = hx - 0.13 + d; c.beginPath(); c.moveTo(b, 2.08); c.lineTo(b - 0.1, 2.5); c.lineTo(b - 0.27, 2.62); c.moveTo(b - 0.08, 2.4); c.lineTo(b + 0.07, 2.62); c.stroke(); }
  if (mira) { c.fillStyle = '#0B0726'; c.beginPath(); c.arc(hx - 0.13, 2.0, 0.035, 0, 6.3); c.fill(); }
  c.fillStyle = 'rgba(241, 240, 246, .35)'; c.beginPath(); c.ellipse(-0.1, 1.44, 0.62, 0.1, 0, 0, 6.3); c.fill();
  c.fillStyle = TIZA; c.beginPath(); c.arc(-0.82, 1.32, 0.12, 0, 6.3); c.fill();
  c.restore();
}
// (top, tanda 2) El dibujo de cada potenciador, dentro de su círculo: imán, luna llena, aullido
function simbolo(c, tipo, x, y) {
  c.save(); c.strokeStyle = TIZA; c.fillStyle = TIZA; c.lineWidth = 2.6; c.lineCap = 'round';
  if (tipo === 'iman') {
    c.beginPath(); c.arc(x, y - 1, 5.5, Math.PI, 0, true); c.stroke();
    c.beginPath(); c.moveTo(x - 5.5, y - 1); c.lineTo(x - 5.5, y + 5); c.moveTo(x + 5.5, y - 1); c.lineTo(x + 5.5, y + 5); c.stroke();
    c.strokeStyle = ORO; c.beginPath(); c.moveTo(x - 5.5, y + 3); c.lineTo(x - 5.5, y + 5.5); c.moveTo(x + 5.5, y + 3); c.lineTo(x + 5.5, y + 5.5); c.stroke();
  } else if (tipo === 'luna') {
    c.beginPath(); c.arc(x, y, 6.5, 0, 6.3); c.fill();
    c.fillStyle = 'rgba(160, 140, 255, .55)'; c.beginPath(); c.arc(x - 2, y - 1.5, 1.6, 0, 6.3); c.arc(x + 2.4, y + 2, 1.2, 0, 6.3); c.fill();
  } else {
    c.lineWidth = 2;
    for (const r of [3, 6, 9]) { c.globalAlpha = 1.2 - r / 9; c.beginPath(); c.arc(x - 4, y, r, -0.7, 0.7); c.stroke(); }
  }
  c.restore();
}

const tri = (c, x1, y1, x2, y2, x3, y3, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill(); };

function estrella4(c, x, y, r, giro = 0) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = giro + (i * Math.PI) / 4, q = i % 2 ? r * 0.38 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}

// El lobo, de perfil y hacia la derecha, en metros (x a la derecha, y hacia arriba; 0,0 en el suelo bajo su centro)
function pata(c, x, y, a, doblez, largo, color, grosor) {
  const x1 = x + Math.sin(a) * largo, y1 = y - Math.cos(a) * largo;
  const a2 = a + doblez;
  const x2 = x1 + Math.sin(a2) * largo, y2 = y1 - Math.cos(a2) * largo;
  c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = grosor; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.stroke();
  c.lineWidth = grosor * 0.72; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

// (tanda 3) tinta: los dos colores del lobo elegido ({ claro, sombra }); sin ella, el de tiza
// (tanda 5) vida: { cola (-1 a 1), orejas (-1 a 1: hacia atrás), cabeza (giro en radianes: hacia arriba), ojos ('cerrados'),
// luz (el color del contraluz en el lomo), aulla } — solo para el lobo que juega; los demás van sin ella
function lobo(c, e, fase, tinta = null, vida = null) {
  const aire = e.saltos > 0;
  const cae = e.tropiezo > 0;
  // En carrera, las patas de delante y las de atrás van a contratiempo; en el aire, estiradas; al tropezar, recogidas
  const A = cae ? 0.25 : 0.62;
  const atras = aire ? -0.95 : Math.sin(fase) * A;
  const delante = aire ? 0.95 : Math.sin(fase + 2.6) * A;
  const bote = aire || cae ? 0 : Math.abs(Math.sin(fase)) * 0.05;
  const inclina = cae ? -0.42 : aire ? Math.max(-0.35, Math.min(0.4, e.vy * 0.028)) : 0;
  const bajo = e.agachado > 0 && !aire;   // (tanda 1) agachado: el cuerpo pegado al suelo
  const sombra = tinta?.sombra || '#B4A8EA', claro = tinta?.claro || TIZA;
  c.save();
  if (bajo) { c.translate(0, -0.02); c.scale(1.08, 0.58); }
  c.translate(0, 0.52 + bote);
  c.rotate(inclina);
  c.translate(0, -0.52);
  // (las de detrás, más oscuras)
  pata(c, -0.5, 0.54, atras + 0.5, aire ? 0.5 : -0.35, 0.29, sombra, 0.18);
  pata(c, 0.34, 0.54, delante - 0.45, aire ? -0.3 : 0.3, 0.29, sombra, 0.16);
  // La cola, que sube en el salto
  const cola = vida?.cola != null ? vida.cola * 0.24 : aire ? 0.22 : Math.sin(fase * 0.5) * 0.05;
  const giro = vida?.cabeza || 0, orejas = vida?.orejas || 0;
  const conCabeza = (pinta) => { if (!giro) { pinta(); return; } c.save(); c.translate(0.6, 1.0); c.rotate(giro); c.translate(-0.6, -1.0); pinta(); c.restore(); };
  c.fillStyle = claro; c.beginPath();
  c.moveTo(-0.6, 0.92); c.quadraticCurveTo(-1.06, 1.12 + cola, -1.5, 0.74 + cola * 1.6);
  c.quadraticCurveTo(-1.1, 0.5 + cola * 0.6, -0.62, 0.58); c.closePath(); c.fill();
  c.fillStyle = sombra; c.beginPath();
  c.moveTo(-1.5, 0.74 + cola * 1.6); c.quadraticCurveTo(-1.28, 0.9 + cola * 1.3, -1.12, 0.9 + cola); c.quadraticCurveTo(-1.2, 0.72 + cola, -1.5, 0.74 + cola * 1.6); c.fill();
  // La oreja de detrás
  conCabeza(() => tri(c, 0.5, 1.18, 0.55 - orejas * 0.07, 1.46 - Math.abs(orejas) * 0.04, 0.7, 1.22, sombra));
  // El cuerpo
  c.fillStyle = claro; c.beginPath();
  c.moveTo(-0.84, 0.66); c.bezierCurveTo(-0.88, 1.02, -0.3, 0.98, 0.18, 0.98);
  c.bezierCurveTo(0.42, 1.0, 0.5, 1.06, 0.62, 1.2);
  c.lineTo(0.94, 0.86); c.bezierCurveTo(0.76, 0.56, 0.66, 0.4, 0.42, 0.36);
  c.bezierCurveTo(0.1, 0.32, -0.3, 0.44, -0.56, 0.38); c.bezierCurveTo(-0.76, 0.4, -0.84, 0.52, -0.84, 0.66); c.closePath(); c.fill();
  // (la tripa, en sombra)
  c.fillStyle = sombra; c.globalAlpha *= 0.55; c.beginPath();
  c.moveTo(-0.82, 0.58); c.bezierCurveTo(-0.3, 0.6, 0.2, 0.52, 0.7, 0.6); c.bezierCurveTo(0.6, 0.42, 0.5, 0.38, 0.42, 0.36);
  c.bezierCurveTo(0.1, 0.32, -0.3, 0.44, -0.56, 0.38); c.bezierCurveTo(-0.76, 0.4, -0.84, 0.5, -0.82, 0.58); c.fill();
  c.globalAlpha /= 0.55;
  // (tanda 5) el contraluz: una línea de luz por el lomo, del lado de la luna
  if (vida?.luz) {
    c.strokeStyle = vida.luz; c.lineWidth = 0.035; c.lineCap = 'round'; c.globalAlpha *= 0.6; c.beginPath();
    c.moveTo(-0.8, 0.84); c.bezierCurveTo(-0.7, 1.0, -0.3, 0.975, 0.18, 0.975); c.bezierCurveTo(0.4, 0.99, 0.48, 1.04, 0.58, 1.15); c.stroke();
    c.globalAlpha /= 0.6;
  }
  // (top, tanda 3) los adornos que lleva puestos: el pañuelo al viento y el collar de luna, al cuello
  const ad = vida?.adornos;
  if (ad?.includes('panuelo')) {
    const ond = Math.sin(fase * 1.3) * 0.06;
    c.fillStyle = '#E2506F'; c.beginPath(); c.moveTo(0.36, 1.02); c.lineTo(0.72, 0.86); c.lineTo(0.62, 0.74); c.lineTo(0.3, 0.88); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.34, 0.98); c.quadraticCurveTo(0.05, 1.08 + ond, -0.24, 1.0 + ond * 2); c.lineTo(-0.18, 0.9 + ond * 1.5); c.quadraticCurveTo(0.06, 0.94 + ond, 0.32, 0.9); c.closePath(); c.fill();
    c.fillStyle = '#F7849C'; c.beginPath(); c.moveTo(0.38, 1.0); c.lineTo(0.7, 0.86); c.lineTo(0.66, 0.82); c.lineTo(0.36, 0.95); c.closePath(); c.fill();
  }
  if (ad?.includes('collar')) {
    c.strokeStyle = ORO; c.lineWidth = 0.06; c.beginPath(); c.moveTo(0.42, 1.0); c.lineTo(0.7, 0.8); c.stroke();
    c.fillStyle = TIZA; c.beginPath(); c.arc(0.62, 0.78, 0.07, 0, 6.3); c.fill();
    c.fillStyle = ORO; c.beginPath(); c.arc(0.6, 0.79, 0.05, 0, 6.3); c.fill();
  }
  // La cabeza: oreja, frente, hocico y mandíbula
  conCabeza(() => {
    c.fillStyle = claro; c.beginPath();
    c.moveTo(0.44, 1.0); c.lineTo(0.62, 1.24); c.lineTo(0.7 - orejas * 0.07, 1.52 - Math.abs(orejas) * 0.04); c.lineTo(0.84, 1.26); c.lineTo(0.96, 1.2);
    c.lineTo(1.3, 1.02); c.lineTo(1.38, 0.95); c.lineTo(1.28, 0.87); c.lineTo(0.94, 0.84); c.lineTo(0.72, 0.7); c.closePath(); c.fill();
    tri(c, 0.94, 0.84, 1.28, 0.87, 1.02, 0.94, sombra);
    c.fillStyle = MORADO_NOCHE; c.beginPath(); c.arc(1.345, 0.955, 0.04, 0, 6.3); c.fill();
    if (vida?.ojos === 'cerrados' || vida?.aulla) { c.strokeStyle = MORADO_NOCHE; c.lineWidth = 0.022; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.955, 1.07); c.lineTo(1.03, 1.09); c.stroke(); }
    // (jugo, tanda 9) concentrado: el ojo entornado, con la ceja baja
    else if (vida?.cara === 'concentrado') { c.beginPath(); c.ellipse(0.995, 1.075, 0.036, 0.016, -0.25, 0, 6.3); c.fill(); c.strokeStyle = MORADO_NOCHE; c.lineWidth = 0.02; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.94, 1.125); c.lineTo(1.05, 1.105); c.stroke(); }
    else { c.beginPath(); c.ellipse(0.99, 1.08, 0.036, 0.028, -0.3, 0, 6.3); c.fill(); }
    // (jugo, tanda 9) cansado al final: la lengua fuera
    if (vida?.cara === 'lengua') { c.fillStyle = '#F07A9A'; c.beginPath(); c.ellipse(1.2, 0.8, 0.06, 0.1, 0.35, 0, 6.3); c.fill(); c.fillStyle = '#C9506F'; c.fillRect(1.19, 0.78, 0.012, 0.07); }
  });
  // Las patas de delante
  pata(c, -0.56, 0.52, atras, aire ? 0.55 : -0.4, 0.29, claro, 0.2);
  pata(c, 0.42, 0.52, delante, aire ? -0.35 : 0.35, 0.29, claro, 0.18);
  c.restore();
}

// (jugo, tanda 11) La guarida del lobo: un montículo con su cueva iluminada por dentro (de ahí sale al empezar la etapa)
function guarida(c, gx, base, gr, loma) {
  c.fillStyle = loma; c.beginPath(); c.moveTo(gx - gr * 2.4, base); c.quadraticCurveTo(gx - gr * 0.4, base - gr * 2.2, gx + gr * 1.6, base); c.closePath(); c.fill();
  const luz = c.createRadialGradient(gx, base, gr * 0.15, gx, base, gr * 1.7);
  luz.addColorStop(0, 'rgba(242, 194, 48, .42)'); luz.addColorStop(1, 'rgba(242, 194, 48, 0)');
  c.fillStyle = luz; c.fillRect(gx - gr * 1.8, base - gr * 1.8, gr * 3.6, gr * 1.9);
  c.fillStyle = '#2A1606'; c.beginPath(); c.ellipse(gx - gr * 0.25, base, gr * 0.55, gr * 0.7, 0, Math.PI, 0); c.fill();
  const dentro = c.createRadialGradient(gx - gr * 0.25, base, 1, gx - gr * 0.25, base, gr * 0.62);
  dentro.addColorStop(0, 'rgba(255, 214, 120, .95)'); dentro.addColorStop(1, 'rgba(242, 150, 48, .15)');
  c.fillStyle = dentro; c.beginPath(); c.ellipse(gx - gr * 0.25, base, gr * 0.44, gr * 0.57, 0, Math.PI, 0); c.fill();
}
// (jugo, tanda 11) La silueta de un sitio de la ruta en el horizonte (s: px por unidad), con ventanas encendidas de noche
function silueta(c, tipo, cx, base, s, color, ventanas) {
  c.fillStyle = color;
  const casa = (x, an, al) => { c.fillRect(x, base - al, an, al); c.beginPath(); c.moveTo(x - an * 0.1, base - al); c.lineTo(x + an / 2, base - al - an * 0.5); c.lineTo(x + an * 1.1, base - al); c.closePath(); c.fill(); };
  const torre = (x, an, al, punta) => { c.fillRect(x, base - al, an, al); c.beginPath(); c.moveTo(x - an * 0.08, base - al); c.lineTo(x + an / 2, base - al - punta); c.lineTo(x + an * 1.08, base - al); c.closePath(); c.fill(); };
  const luces = [];
  if (tipo === 'castillo') {
    c.fillRect(cx - s * 2.2, base - s * 1.4, s * 4.4, s * 1.4);
    for (let i = 0; i < 9; i++) c.fillRect(cx - s * 2.2 + i * s * 0.5, base - s * 1.65, s * 0.28, s * 0.3);
    for (const d of [-2.6, 1.8]) { c.fillRect(cx + d * s, base - s * 2.4, s * 0.8, s * 2.4); for (let i = 0; i < 3; i++) c.fillRect(cx + d * s + i * s * 0.3, base - s * 2.65, s * 0.2, s * 0.3); luces.push([cx + d * s + s * 0.3, base - s * 1.8]); }
  } else if (tipo === 'catedral') {
    c.fillRect(cx - s * 1.6, base - s * 1.8, s * 3.2, s * 1.8);
    c.beginPath(); c.moveTo(cx - s * 1.6, base - s * 1.8); c.lineTo(cx, base - s * 2.6); c.lineTo(cx + s * 1.6, base - s * 1.8); c.closePath(); c.fill();
    torre(cx - s * 2.3, s * 0.8, s * 3.1, s * 1.5); torre(cx + s * 1.5, s * 0.8, s * 3.1, s * 1.5);
    luces.push([cx, base - s * 1.1], [cx - s * 1.9, base - s * 2.2], [cx + s * 1.9, base - s * 2.2]);
  } else if (tipo === 'puente') {
    c.fillRect(cx - s * 3, base - s * 1.3, s * 6, s * 0.35);
    for (let i = 0; i < 5; i++) { const x = cx - s * 3 + i * s * 1.2; c.fillRect(x, base - s * 1.0, s * 0.3, s * 1.0); }
    casa(cx + s * 3.3, s * 0.8, s * 0.9); torre(cx - s * 4, s * 0.55, s * 1.9, s * 0.6);
    luces.push([cx + s * 3.7, base - s * 0.5]);
  } else if (tipo === 'ciudad') {
    [[-3, 0.7, 1.6], [-2.2, 0.8, 2.6], [-1.3, 0.6, 1.9], [-0.6, 0.9, 3.4], [0.4, 0.7, 2.2], [1.2, 0.8, 2.9], [2.1, 0.6, 1.5], [2.8, 0.7, 2.0]].forEach(([d, an, al]) => { c.fillRect(cx + d * s, base - al * s, an * s, al * s); luces.push([cx + (d + an / 2) * s, base - al * s * 0.6], [cx + (d + an / 3) * s, base - al * s * 0.3]); });
  } else if (tipo === 'montana') {
    c.beginPath(); c.moveTo(cx - s * 3.4, base); c.lineTo(cx - s * 0.4, base - s * 3.6); c.lineTo(cx + s * 0.4, base - s * 3.2); c.lineTo(cx + s * 3.2, base); c.closePath(); c.fill();
    c.fillStyle = 'rgba(241, 240, 246, .85)'; c.beginPath(); c.moveTo(cx - s * 1.1, base - s * 2.7); c.lineTo(cx - s * 0.4, base - s * 3.6); c.lineTo(cx + s * 0.4, base - s * 3.2); c.lineTo(cx + s * 0.7, base - s * 2.8); c.lineTo(cx, base - s * 3.0); c.closePath(); c.fill();
    c.fillStyle = ORO; c.fillRect(cx - s * 0.42, base - s * 4.3, s * 0.06, s * 0.7); c.beginPath(); c.moveTo(cx - s * 0.36, base - s * 4.3); c.lineTo(cx + s * 0.2, base - s * 4.1); c.lineTo(cx - s * 0.36, base - s * 3.9); c.closePath(); c.fill();
  } else {
    casa(cx - s * 2.4, s * 0.9, s * 0.9); casa(cx - s * 1.3, s * 1.0, s * 1.2); torre(cx - s * 0.1, s * 0.6, s * 2.4, s * 0.7); casa(cx + s * 0.7, s * 1.1, s * 1.0); casa(cx + s * 2.0, s * 0.8, s * 0.8);
    luces.push([cx - s * 1.95, base - s * 0.45], [cx - s * 0.8, base - s * 0.6], [cx + s * 1.25, base - s * 0.5], [cx + s * 0.2, base - s * 1.7]);
  }
  if (ventanas) { c.fillStyle = 'rgba(255, 214, 120, .9)'; for (const [x, y] of luces) c.fillRect(x - s * 0.08, y - s * 0.1, s * 0.16, s * 0.2); }
}
// Los fuegos artificiales: una palmera de chispas en (x, y), después de `d` s
function fuego(p, x, y, d, color) { for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28, v = 70 + (i % 3) * 30; p.fuegos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d, t: 1.1, c: color }); } }

// Pinta un cuadro. c: contexto 2D ya escalado a px de CSS; e: la etapa; p: el paisaje; { w, h, t, dt, quieto }
// (tanda 1) Los cielos, según la hora: de arriba al horizonte
const CIELOS = {
  noche: [NOCHE, MORADO_NOCHE, '#3B2A8F'],
  alba: ['#1E1548', '#6B46A8', '#F0A27A'],
  ocaso: ['#1A1245', '#5A3A9E', '#E0806B'],
  dia: ['#3348B0', '#6E86E0', '#C3CFFF'],
};

// (tanda 5) Los colores de cada paisaje (montaña, bosque, nieve, valle del amanecer): la mata, el polvo y lo de delante
const MATA = ['#7E6BE0', '#2FA36B', '#FFFFFF', '#C58BD0'];
const POLVO = ['160, 140, 255', '150, 190, 170', '255, 255, 255', '225, 170, 200'];
const DELANTE = ['#07041A', '#06121A', '#3A3378', '#120A2E'];
const FLOR = [ORO, '#C9BCFF', TIZA];
const ESTRELLA = [TIZA, '#C9BCFF', '#FFE9B0'];
// La bruma del horizonte (lo que tiñe la base de las cordilleras), según la hora
const BRUMA = { noche: '59, 42, 143', alba: '240, 162, 122', ocaso: '224, 128, 107', dia: '195, 207, 255' };
const NUBE = { noche: ['140, 120, 255', 0.13], alba: ['255, 181, 154', 0.26], ocaso: ['255, 160, 140', 0.24], dia: ['255, 255, 255', 0.5] };

const envuelve = (x, ancho) => ((x % ancho) + ancho) % ancho;

// Un pino (o un abeto nevado): tres pisos de triángulos
function pino(c, px, base, ph, oscuro, claro, nevado) {
  for (let n = 0; n < 3; n++) {
    const medio = ph * (0.34 - n * 0.07), y0 = base - ph * n * 0.26, y1 = base - ph * (0.5 + n * 0.25);
    tri(c, px - medio, y0, px, y1, px + medio, y0, n % 2 ? claro : oscuro);
    if (nevado) tri(c, px - medio * 0.5, y0 - (y0 - y1) * 0.5, px, y1, px + medio * 0.55, y0 - (y0 - y1) * 0.45, 'rgba(241, 240, 246, .85)');
  }
}

// amb (tanda 1): { fase, luna: { ilum, creciente }, clima, paisaje } (logica/travesia.js, ambiente); fantasma: los metros
// que llevaría a estas alturas su mejor ritmo (o null)
// (tanda 3) skin: los colores de su lobo; seguidores: cuántos lobos de su manada le siguen (0 a 4); corren: cuántos
// compañeros han corrido hoy (sus siluetas, a lo lejos); cielo: las constelaciones que lleva ({ puntos, lineas, cogidas, completa })
// (tanda 5) meta: dónde está el marcador de estrellas ({ x, y } en px del lienzo: allí vuelan las que coge); fin: la etapa
// ha acabado (el lobo se para y aúlla); ligero: el móvil va justo y se deja lo más caro (aurora, Vía Láctea, rayos,
// bruma, nubes de lejos, lo de delante). Todo lo de esta tanda es solo pintura: con `quieto`, nada se mueve.
// (top, tanda 1) minimo: el móvil sigue yendo justo aun ligero, y se deja también lo de adorno (nubes, polvo, huellas, fauna,
// brillos); contraste: los obstáculos con borde claro; temblor: false para que el tropiezo no sacuda la pantalla;
// combo: el multiplicador de ahora (las estrellas cogidas dicen «+2»)
export function pintar(c, e, p, { w, h, t, dt = 0, quieto = false, amb = null, fantasma = null, amigo = null, pueblo = null, skin = null, seguidores = 0, corren = 0, cielo: constel = null, meta = null, fin = false, ligero = false, minimo = false, contraste = false, temblor = true, combo = 1, adornos = [], marcas = [], reloj = null, quedan = null, especial = null, dorada = false }) {
  sinRadiosNegativos(c);
  // (top, tanda 2) la tormenta del momento raro: mientras dura, llueve y relampaguea
  const enTormenta = !!e.tormenta && e.x >= e.tormenta.desde && e.x <= e.tormenta.hasta;
  const fase = amb?.fase || 'noche', paisaje = amb?.paisaje || 0, clima = enTormenta ? 'tormenta' : amb?.clima || null;
  const deDia = fase === 'dia', noche = fase === 'noche', nevado = paisaje === 2, bosque = paisaje === 1, valle = paisaje === 3;
  // (remate, tanda 5) en la estampida y el puente colgante, la cámara se aleja para verlos enteros (y vuelve despacio)
  const zObj = zoomDe(e.momentos, e.x);
  p.zoom = p.zoom == null || quieto ? zObj : p.zoom + (zObj - p.zoom) * Math.min(1, dt * 1.6);
  const u = Math.max(22, Math.min(38, w / 13)) * p.zoom;          // px por metro
  const suelo = Math.round(h * 0.66);
  const x0 = w * 0.2;                                    // dónde va el lobo
  const sx = (x) => x0 + (x - e.x) * u;
  // (top, tanda 2) la cámara sigue el terreno bajo el lobo: la línea de suelo de la pantalla es su suelo; lo de delante
  // y lo de detrás sube o baja con las cuestas. sueloEn(px): dónde está el suelo en esa columna de la pantalla
  const altoT = (x) => altoTerreno(e, x);
  if (p.cam == null || quieto || !(dt > 0)) p.cam = p.cam == null || quieto ? altoT(e.x) : p.cam;
  else p.cam += (altoT(e.x) - p.cam) * Math.min(1, dt * 12);
  const cam = p.cam;
  const sy = (y) => suelo - (y - cam) * u;
  const sueloEn = (px) => sy(altoT(e.x + (px - x0) / u));
  // (el suelo bajo el lobo: el terreno o, si va encima, la cornisa)
  const cornisaL = (e.cornisas || []).find((q) => Math.abs(e.x - q.x) <= q.w / 2 && e.y >= q.h - 0.05);
  const gL = cornisaL ? cornisaL.h : altoT(e.x);
  if (p.t0 == null) p.t0 = t;
  const entra = quieto ? 1 : entrada(t - p.t0);          // la entrada: el cielo se enciende y la luna sube
  const enAire = e.saltos > 0;

  // Lo que ha pasado desde el último cuadro, para lo que solo se pinta (el momento de caer, de tropezar…)
  if (!quieto) for (const s of e.sucesos) {
    if (s === 'cae') p.tCae = t;
    if (s === 'tropiezo') p.tTropiezo = t;
  }
  if (fin && p.tFin == null) p.tFin = t;
  // La sacudida del tropiezo: todo el cuadro tiembla un instante
  const tiembla = quieto || !temblor || p.tTropiezo == null ? { dx: 0, dy: 0 } : sacudida(t - p.tTropiezo);
  c.save();
  if (tiembla.dx || tiembla.dy) c.translate(tiembla.dx, tiembla.dy);

  // ---------- El cielo ----------
  const cielo = c.createLinearGradient(0, 0, 0, suelo);
  const [c0, c1, c2] = CIELOS[fase] || CIELOS.noche;
  cielo.addColorStop(0, c0); cielo.addColorStop(0.6, c1); cielo.addColorStop(1, c2);
  c.fillStyle = cielo; c.fillRect(-12, -12, w + 24, suelo + 12);
  const veEstrellas = (noche ? 1 : deDia ? 0 : 0.35) * (0.25 + 0.75 * entra);
  if (veEstrellas) {
    // (la Vía Láctea: una franja tenue en diagonal y su reguero de puntitos; solo de noche cerrada)
    if (noche && !ligero) {
      c.strokeStyle = 'rgba(160, 140, 255, .055)'; c.lineWidth = suelo * 0.17; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(-20, suelo * 0.04); c.lineTo(w + 20, suelo * 0.44); c.stroke();
      c.fillStyle = TIZA;
      for (const s of p.lactea) { c.globalAlpha = s.a * veEstrellas; c.fillRect(envuelve(s.x * w - e.x * 0.4, w), s.y * suelo, s.t, s.t); }
    }
    for (const s of p.estrellas) {
      const brillo = (quieto ? 0.7 : 0.45 + 0.4 * Math.sin(t * s.v + s.f)) * veEstrellas;
      const ex = envuelve(s.x * w - e.x * 0.6, w), ey = s.y * suelo;
      c.globalAlpha = brillo; c.fillStyle = ESTRELLA[s.c] || TIZA;
      if (s.cruz) { estrella4(c, ex, ey, s.t * (1.6 + (quieto ? 0 : 0.5 * Math.sin(t * s.v * 1.7 + s.f))), 0); c.fill(); }
      else c.fillRect(ex, ey, s.t, s.t);
    }
    c.globalAlpha = 1;
  }
  // (la aurora: dos cortinas que ondean, una verde y otra lavanda; cada una, en tiras que suben y bajan con la onda)
  if (hayAurora(amb) && !ligero) {
    const ta = quieto ? 0 : t;
    for (let j = 0; j < 2; j++) {
      const base = suelo * (0.12 + j * 0.11), alto = suelo * (0.26 + j * 0.04);
      const tono = j === 1 ? '160, 140, 255' : '110, 240, 190';
      const luz = c.createLinearGradient(0, base, 0, base + alto);
      luz.addColorStop(0, `rgba(${tono}, 0)`); luz.addColorStop(0.16, `rgba(${tono}, ${0.3 * entra})`); luz.addColorStop(0.5, `rgba(${tono}, ${0.1 * entra})`); luz.addColorStop(1, `rgba(${tono}, 0)`);
      c.fillStyle = luz;
      for (let x = -12; x < w + 12; x += 14) {
        const dy = Math.sin(x * 0.011 + ta * 0.22 + j * 2.1) * 20 + Math.sin(x * 0.029 - ta * 0.35 + j) * 9;
        c.globalAlpha = 0.55 + 0.45 * Math.sin(x * 0.017 + ta * 0.3 + j * 1.7);
        c.save(); c.translate(0, dy); c.fillRect(x, base, 14.5, alto); c.restore();
      }
      c.globalAlpha = 1;
    }
  }
  // (tanda 3) sus constelaciones: la última completa y la que está formando, a la izquierda de la luna
  if (constel?.length && veEstrellas) {
    const lado = Math.min(w * 0.3, suelo * 0.34, 150);
    constel.slice(0, 2).forEach((k, i) => {
      const ox = w * 0.07 + i * (lado + w * 0.05), oy = Math.max(96, h * 0.15) + i * lado * 0.25;
      const px = (q) => ox + q[0] * lado, py = (q) => oy + q[1] * lado * 0.8;
      c.strokeStyle = LAVANDA; c.lineWidth = 1; c.globalAlpha = 0.5 * veEstrellas;
      for (const [a, b] of k.lineas) {
        if (!k.completa && (a >= k.cogidas || b >= k.cogidas)) continue;
        c.beginPath(); c.moveTo(px(k.puntos[a]), py(k.puntos[a])); c.lineTo(px(k.puntos[b]), py(k.puntos[b])); c.stroke();
      }
      k.puntos.forEach((q, n) => {
        const mia = k.completa || n < k.cogidas;
        c.globalAlpha = (mia ? 0.95 : 0.22) * veEstrellas; c.fillStyle = mia && k.completa ? ORO : TIZA;
        estrella4(c, px(q), py(q), mia ? 3.4 : 2, 0); c.fill();
      });
    });
    c.globalAlpha = 1;
  }
  // (una estrella fugaz de vez en cuando: la cabeza y su estela)
  if (!quieto && veEstrellas > 0.3) {
    const f = fugaz(t - p.t0, p.estrellas.length + Math.round(p.estrellas[0].f * 100));
    if (f) {
      const fx = f.x * w, fy = f.y * suelo, largo = 70 * Math.sin(f.k * Math.PI);
      const cola = c.createLinearGradient(fx, fy, fx - f.dx * 300, fy - f.dy * 300);
      cola.addColorStop(0, 'rgba(241, 240, 246, .9)'); cola.addColorStop(1, 'rgba(241, 240, 246, 0)');
      const n = Math.hypot(f.dx, f.dy);
      c.strokeStyle = cola; c.lineWidth = 2; c.lineCap = 'round'; c.globalAlpha = veEstrellas;
      c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - (f.dx / n) * largo, fy - (f.dy / n) * largo); c.stroke();
      c.globalAlpha = 1;
    }
  }
  // La luna (o el sol): alta de noche y de día; al alba y al ocaso, el sol bajo, casi en el horizonte
  const bajo = fase === 'alba' || fase === 'ocaso';
  const lx = w * 0.74, lr = Math.max(30, Math.min(56, w * 0.11));
  const ly = (bajo ? suelo * alturaAstro(fase) : Math.max(110, h * 0.23)) + (1 - entra) * suelo * 0.22;
  const tinte = bajo ? '255, 170, 120' : deDia ? '255, 220, 130' : '160, 140, 255';
  const halo = c.createRadialGradient(lx, ly, lr * 0.6, lx, ly, lr * (bajo ? 5.2 : 3.4));
  halo.addColorStop(0, `rgba(${tinte}, ${bajo ? 0.5 : 0.38})`); halo.addColorStop(0.45, `rgba(${tinte}, ${bajo ? 0.16 : 0.1})`); halo.addColorStop(1, `rgba(${tinte}, 0)`);
  c.fillStyle = halo; c.fillRect(lx - lr * 5.4, ly - lr * 5.4, lr * 10.8, lr * 10.8);
  // (los rayos: una corona que gira despacio; de día y con el sol bajo se ven más)
  c.fillStyle = `rgba(${tinte}, ${deDia ? 0.2 : bajo ? 0.16 : 0.07})`;
  const gira = quieto ? 0.2 : t * 0.05;
  for (let i = 0; i < 12 && !ligero; i++) {
    const a = gira + (i * Math.PI) / 6, r1 = lr * 1.25, r2 = lr * (i % 2 ? 2.1 : 2.9), an = 0.07;
    c.beginPath(); c.moveTo(lx + Math.cos(a - an) * r1, ly + Math.sin(a - an) * r1); c.lineTo(lx + Math.cos(a) * r2, ly + Math.sin(a) * r2); c.lineTo(lx + Math.cos(a + an) * r1, ly + Math.sin(a + an) * r1); c.closePath(); c.fill();
  }
  if (deDia || bajo) {
    const sol = c.createRadialGradient(lx - lr * 0.2, ly - lr * 0.2, lr * 0.1, lx, ly, lr);
    sol.addColorStop(0, bajo ? '#FFE3B8' : '#FFF1B8'); sol.addColorStop(1, bajo ? '#F79A6B' : ORO);
    c.fillStyle = sol; c.beginPath(); c.arc(lx, ly, lr * 0.9, 0, 6.3); c.fill();
  } else {
    c.fillStyle = TIZA; c.beginPath(); c.arc(lx, ly, lr, 0, 6.3); c.fill();
    c.fillStyle = 'rgba(160, 140, 255, .32)';
    for (const [dx, dy, r] of [[-0.3, -0.25, 0.2], [0.32, 0.1, 0.26], [-0.1, 0.42, 0.14], [0.05, -0.5, 0.1]]) { c.beginPath(); c.arc(lx + dx * lr, ly + dy * lr, r * lr, 0, 6.3); c.fill(); }
    // (su fase de verdad: la parte en sombra, del color del cielo, entra por un lado)
    const il = amb?.luna ? Math.max(0, Math.min(1, amb.luna.ilum)) : 1;
    if (il < 0.97) {
      c.save(); c.beginPath(); c.arc(lx, ly, lr + 0.5, 0, 6.3); c.clip();
      c.fillStyle = c1; c.globalAlpha = 0.93;
      c.beginPath(); c.arc(lx + (amb.luna.creciente ? -1 : 1) * lr * 2 * il, ly, lr * 1.02, 0, 6.3); c.fill();
      c.restore();
    }
  }
  // Las nubes, en dos capas que pasan despacio, teñidas por la hora
  const [tonoNube, alfaNube] = NUBE[fase] || NUBE.noche;
  for (const n of p.nubes) {
    if ((ligero && n.lejos) || minimo) continue;
    const v = n.lejos ? 4 : 9, ancho = w + n.w * 2;
    const nx = envuelve(n.x * w - (quieto ? 0 : t * v) - e.x * (n.lejos ? 0.5 : 1.1), ancho) - n.w, ny = n.y * suelo;
    c.fillStyle = `rgba(${tonoNube}, ${alfaNube * (n.lejos ? 0.6 : 1) * (0.4 + 0.6 * entra)})`;
    c.beginPath();
    for (const l of n.lobulos) { c.moveTo(nx + l.dx * n.w + l.rx * n.w, ny + l.dy * n.w); c.ellipse(nx + l.dx * n.w, ny + l.dy * n.w, l.rx * n.w, l.ry * n.w, 0, 0, 6.3); }
    c.fill();
  }

  // ---------- Las cordilleras: cada pico, con su cara a la luna más clara, su cresta iluminada y, las lejanas, su nieve ----------
  const bruma = BRUMA[fase] || BRUMA.noche;
  const dpr = Math.max(1, Math.min(2, Math.abs(c.getTransform?.().a || 1)));
  const claveFondo = `${suelo}|${fase}|${dpr}|${ligero}`;
  if (!p.fondo || p.fondo.clave !== claveFondo) p.fondo = { clave: claveFondo, capas: p.capas.map((capa, nc) => cordilleraPintada(capa, nc, { suelo, dpr, deDia, tinte, bruma, ligero })) };
  p.capas.forEach((capa, nc) => {
    const hecha = p.fondo.capas[nc];
    const corre = (e.x * u * capa.v) % capa.periodo;
    for (let k = -1; k * capa.periodo - corre < w; k++) {
      const x = k * capa.periodo - corre;
      if (x + capa.periodo < 0) continue;
      // (a píxel entero: así no se emborrona al desplazarse)
      if (hecha) c.drawImage(hecha.lienzo, Math.round(x * dpr) / dpr, suelo - hecha.alto, capa.periodo, hecha.alto);
    }
  });

  // (tanda 3) la manada, a lo lejos: una silueta por cada compañero que ha corrido hoy, al trote por la loma
  if (corren > 0) {
    const uu = u * 0.36, n = Math.min(5, corren);
    for (let i = 0; i < n; i++) {
      const bx = ((w * (0.5 + i * 0.13) + (quieto ? 0 : t * 5) - e.x * u * 0.05) % (w + 120) + (w + 120)) % (w + 120) - 60;
      c.save(); c.globalAlpha = deDia ? 0.5 : 0.62; c.translate(bx, suelo - 1); c.scale(uu, -uu);
      lobo(c, { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 }, quieto ? i : t * 7 + i * 1.7, { claro: '#4A3FA6', sombra: '#3A3090' });
      c.restore();
    }
  }
  // (travesia-bella) un ciervo, a lo lejos, quieto en la loma (levanta la cabeza cuando el lobo pasa)
  if (!ligero && !nevado) {
    const cx = (((p.ciervo - e.x * u * 0.2) % 1900) + 1900) % 1900 - 60;
    if (cx < w + 40) {
      const k = u * 0.27, alza = cx < w * 0.55 ? 1 : 0.55, tinta = deDia ? '#3B3290' : '#1C144F';
      c.save(); c.globalAlpha = 0.7; c.translate(cx, suelo); c.scale(k, -k); c.fillStyle = tinta; c.strokeStyle = tinta; c.lineCap = 'round';
      c.beginPath(); c.ellipse(0, 0.95, 0.62, 0.3, 0, 0, 6.3); c.fill();
      c.lineWidth = 0.1; for (const lx of [-0.45, -0.3, 0.3, 0.45]) { c.beginPath(); c.moveTo(lx, 0.9); c.lineTo(lx * 1.05, 0); c.stroke(); }
      c.lineWidth = 0.2; c.beginPath(); c.moveTo(-0.5, 1.05); c.lineTo(-0.8, 1.2 + 0.5 * alza); c.stroke();
      c.beginPath(); c.ellipse(-0.92, 1.24 + 0.5 * alza, 0.2, 0.11, 0.3, 0, 6.3); c.fill();
      c.lineWidth = 0.05;
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-0.82, 1.32 + 0.5 * alza); c.lineTo(-0.82 + d * 0.16, 1.72 + 0.5 * alza); c.lineTo(-0.82 + d * 0.34, 1.86 + 0.5 * alza); c.moveTo(-0.82 + d * 0.16, 1.72 + 0.5 * alza); c.lineTo(-0.82 + d * 0.1, 1.96 + 0.5 * alza); c.stroke(); }
      c.restore();
    }
  }
  // Cada paisaje, con lo suyo, delante de las cordilleras
  if (bosque || nevado) {
    // (dos filas de pinos: la de lejos, más pequeña y más lenta; en la nieve, abetos nevados)
    const corre2 = (e.x * u * 0.24) % 800;
    for (const pi of p.pinos2) for (let k = 0; k * 800 - corre2 + pi.x < w + 30; k++) {
      const px = k * 800 - corre2 + pi.x;
      if (px > -30) pino(c, px, suelo, pi.h * suelo, nevado ? '#3D3489' : '#12303A', nevado ? '#4A40A0' : '#173B40', nevado);
    }
    const corre = (e.x * u * 0.32) % 800;
    for (const pi of p.pinos) for (let k = 0; k * 800 - corre + pi.x < w + 40; k++) {
      const px = k * 800 - corre + pi.x;
      if (px > -40) pino(c, px, suelo, pi.h * suelo, nevado ? '#30287A' : '#173B40', nevado ? '#3A318C' : '#1F4B4A', nevado);
    }
  } else if (valle) {
    // (el valle: lomas suaves con el filo cálido del amanecer, y unos pájaros que planean)
    const corre = e.x * u * 0.28;
    c.fillStyle = '#34266F'; c.beginPath(); c.moveTo(-12, suelo);
    for (let x = -12; x <= w + 12; x += 12) c.lineTo(x, suelo - 20 - 14 * Math.sin((x + corre) * 0.008) - 8 * Math.sin((x + corre) * 0.021));
    c.lineTo(w + 12, suelo); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255, 170, 120, .45)'; c.lineWidth = 1.5; c.beginPath();
    for (let x = -12; x <= w + 12; x += 12) c.lineTo(x, suelo - 20 - 14 * Math.sin((x + corre) * 0.008) - 8 * Math.sin((x + corre) * 0.021));
    c.stroke();
    c.strokeStyle = 'rgba(30, 21, 72, .7)'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (const b of minimo ? [] : p.pajaros) {
      const bx = envuelve(b.x * w + (quieto ? 0 : t * 14) - e.x * 0.8, w + 40) - 20, by = b.y * suelo + (quieto ? 0 : Math.sin(t * 0.7 + b.f) * 6), ala = quieto ? 0.4 : 0.25 + 0.3 * Math.sin(t * 6 + b.f);
      c.beginPath(); c.moveTo(bx - b.s, by - b.s * ala); c.lineTo(bx, by); c.lineTo(bx + b.s, by - b.s * ala); c.stroke();
    }
  } else {
    // (la montaña: piedras sueltas al pie de las cordilleras)
    const corre = (e.x * u * 0.32) % 800;
    for (const q of p.piedras) for (let k = 0; k * 800 - corre + q.x < w + 30; k++) {
      const px = k * 800 - corre + q.x;
      if (px < -30) continue;
      c.fillStyle = '#231A5C'; c.beginPath(); c.moveTo(px - q.s, suelo); c.lineTo(px - q.s * 0.5, suelo - q.s * q.a * 0.7); c.lineTo(px + q.s * 0.3, suelo - q.s * q.a); c.lineTo(px + q.s, suelo); c.closePath(); c.fill();
      c.fillStyle = '#33288A'; c.beginPath(); c.moveTo(px + q.s * 0.3, suelo - q.s * q.a); c.lineTo(px + q.s, suelo); c.lineTo(px + q.s * 0.35, suelo); c.closePath(); c.fill();
    }
  }
  // (remate, tanda 6) la etapa dorada (tras un récord en la serie): el cielo se tiñe de oro; y las fechas especiales
  if (dorada) { c.fillStyle = 'rgba(242, 194, 48, .13)'; c.fillRect(-12, -12, w + 24, suelo + 12); }
  if (especial === 'halloween') {
    // (la luna, naranja)
    const halo2 = c.createRadialGradient(lx, ly, lr * 0.5, lx, ly, lr * 2.4); halo2.addColorStop(0, 'rgba(255, 140, 50, .55)'); halo2.addColorStop(1, 'rgba(255, 140, 50, 0)');
    c.fillStyle = halo2; c.fillRect(lx - lr * 2.5, ly - lr * 2.5, lr * 5, lr * 5);
    c.fillStyle = 'rgba(255, 140, 50, .55)'; c.beginPath(); c.arc(lx, ly, lr, 0, 6.3); c.fill();
  }
  if (especial === 'lunallena') {
    const halo3 = c.createRadialGradient(lx, ly, lr, lx, ly, lr * 4.5); halo3.addColorStop(0, 'rgba(241, 240, 246, .3)'); halo3.addColorStop(1, 'rgba(241, 240, 246, 0)');
    c.fillStyle = halo3; c.fillRect(lx - lr * 4.6, ly - lr * 4.6, lr * 9.2, lr * 9.2);
  }
  // (la luz de la hora, por encima del paisaje)
  if (!noche) { c.fillStyle = deDia ? 'rgba(150, 175, 255, .2)' : 'rgba(255, 150, 110, .1)'; c.fillRect(-12, -12, w + 24, suelo + 12); }
  // (jugo, tanda 10) de día, rayos de luz que bajan del sol entre los pinos
  if ((deDia || bajo) && !ligero) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const a = 2.15 + i * 0.14 + (quieto ? 0 : Math.sin(t * 0.25 + i) * 0.025), largo = suelo * 1.25, ancho = 0.05 + (i % 2) * 0.03;
      c.fillStyle = `rgba(255, 236, 190, ${(bajo ? 0.06 : 0.045) * (quieto ? 1 : 0.75 + 0.25 * Math.sin(t * 0.6 + i * 1.7))})`;
      c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a - ancho) * largo, ly + Math.sin(a - ancho) * largo); c.lineTo(lx + Math.cos(a + ancho) * largo, ly + Math.sin(a + ancho) * largo); c.closePath(); c.fill();
    }
    c.restore();
  }

  // ---------- El suelo ----------
  const tierra = c.createLinearGradient(0, suelo, 0, h);
  tierra.addColorStop(0, nevado ? '#CFCAF2' : bosque ? '#14263A' : valle ? '#2A1B5E' : '#1A1247'); tierra.addColorStop(1, nevado ? '#8F86CF' : '#0E0930');
  // (top, tanda 2) con cuestas a la vista, el suelo sigue el terreno (y bajo el horizonte, por si hay una hondonada, la bruma)
  const perfilSuelo = [];
  for (let px = -12; px <= w + 20; px += 8) perfilSuelo.push([px, sueloEn(px)]);
  if (perfilSuelo.every(([, y]) => Math.abs(y - suelo) < 0.5)) {
    c.fillStyle = tierra; c.fillRect(-12, suelo, w + 24, h - suelo + 12);
    c.fillStyle = nevado ? '#FFFFFF' : LAVANDA; c.globalAlpha = 0.85; c.fillRect(-12, suelo, w + 24, 2.5); c.globalAlpha = 1;
  } else {
    // (bajo el horizonte, el llano de lejos: el mismo suelo, algo más claro, y luego el perfil de lo de cerca encima)
    c.fillStyle = tierra; c.fillRect(-12, suelo, w + 24, h - suelo + 12);
    c.fillStyle = `rgba(${bruma}, .22)`; c.fillRect(-12, suelo, w + 24, h - suelo + 12);
    c.fillStyle = nevado ? '#FFFFFF' : LAVANDA; c.globalAlpha = 0.35; c.fillRect(-12, suelo, w + 24, 1.5); c.globalAlpha = 1;
    c.fillStyle = tierra; c.beginPath(); c.moveTo(-12, h + 12);
    for (const [px, y] of perfilSuelo) c.lineTo(px, y);
    c.lineTo(w + 20, h + 12); c.closePath(); c.fill();
    c.strokeStyle = nevado ? '#FFFFFF' : LAVANDA; c.globalAlpha = 0.85; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath();
    perfilSuelo.forEach(([px, y], i) => (i ? c.lineTo(px, y + 1) : c.moveTo(px, y + 1)));
    c.stroke(); c.globalAlpha = 1;
  }
  c.fillStyle = 'rgba(160, 140, 255, .16)';
  const corre = (e.x * u) % 900;
  for (const g of p.hierbas) for (let k = 0; k * 900 - corre + g.x < w; k++) { const gx = k * 900 - corre + g.x; if (gx + g.w > 0) c.fillRect(gx, sueloEn(gx) + g.y, g.w, 2); }
  // (más cerca, matas sueltas por el suelo, más grandes y más rápidas: dan fondo)
  if (!ligero && h - suelo > 150) {
    const correM = (e.x * u * 1.22) % 900, fondo = h - suelo - 90;
    c.strokeStyle = nevado ? 'rgba(120, 110, 200, .5)' : 'rgba(160, 140, 255, .2)'; c.lineWidth = 2; c.lineCap = 'round';
    for (const g of p.matas) {
      if (g.n !== 3) continue;
      for (let k = 0; k * 900 - correM + g.x < w + 16; k++) {
        const gx = k * 900 - correM + g.x, gy = sueloEn(gx) + 30 + ((g.f * 37) % fondo);
        if (gx < -16) continue;
        const mece = quieto ? 0 : Math.sin(t * 1.6 + g.f) * 3 - Math.min(4, e.v * 0.3);
        c.beginPath();
        for (let n = -1; n <= 1; n++) { c.moveTo(gx + n * 5, gy); c.quadraticCurveTo(gx + n * 6 + mece * 0.4, gy - g.h * 1.1, gx + n * 9 + mece, gy - g.h * (2 - Math.abs(n) * 0.5)); }
        c.stroke();
      }
    }
  }
  // (las huellas que va dejando)
  if (!quieto && !minimo) {
    const paso = Math.floor(p.zancada / Math.PI);
    if (paso !== p.pisada && !enAire && e.tropiezo === 0 && !e.calma) { p.pisada = paso; p.huellas.push(e.x - 0.55); if (p.huellas.length > 16) p.huellas.shift(); }
    // (top, tanda 3) con «Huellas de luz», las huellas brillan
    c.fillStyle = adornos.includes('huellas') ? 'rgba(242, 194, 48, .55)' : nevado ? 'rgba(110, 100, 190, .5)' : 'rgba(6, 4, 24, .38)';
    p.huellas.forEach((hx, i) => { const px = sx(hx); if (px > -10) { c.beginPath(); c.ellipse(px, sy(altoT(hx)) + 7 + (i % 2) * 3, 4, 1.7, 0, 0, 6.3); c.fill(); } });
  }
  // (las matas de la línea del suelo, que se mecen, y alguna flor)
  c.lineCap = 'round';
  for (const g of p.matas) for (let k = 0; k * 900 - corre + g.x < w + 10; k++) {
    const gx = k * 900 - corre + g.x;
    if (gx < -10) continue;
    const mece = quieto ? 0 : Math.sin(t * 1.8 + g.f) * 2.2 - Math.min(3, e.v * 0.18), suelo = sueloEn(gx);
    c.strokeStyle = MATA[paisaje] || MATA[0]; c.globalAlpha = nevado ? 0.75 : 0.6; c.lineWidth = 1.4; c.beginPath();
    for (let n = 0; n < g.n; n++) { const bx = gx + (n - (g.n - 1) / 2) * 3; c.moveTo(bx, suelo + 1); c.quadraticCurveTo(bx + mece * 0.4, suelo - g.h * 0.6, bx + mece + (n - 1) * 1.5, suelo - g.h * (0.75 + n * 0.12)); }
    c.stroke();
  }
  if (!nevado && !minimo) for (const fl of p.flores) for (let k = 0; k * 900 - corre + fl.x < w + 10; k++) {
    const gx = k * 900 - corre + fl.x;
    if (gx < -10) continue;
    const mece = quieto ? 0 : Math.sin(t * 1.5 + fl.f) * 1.6, suelo = sueloEn(gx);
    c.strokeStyle = MATA[paisaje] || MATA[0]; c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx, suelo + 1); c.quadraticCurveTo(gx + mece * 0.4, suelo - fl.h * 0.6, gx + mece, suelo - fl.h); c.stroke();
    c.globalAlpha = 0.95; c.fillStyle = FLOR[fl.c]; c.beginPath(); c.arc(gx + mece, suelo - fl.h, 2.1, 0, 6.3); c.fill();
  }
  c.globalAlpha = 1;
  // (en la nieve, brillos que se encienden y se apagan)
  if (nevado && !minimo) {
    c.fillStyle = '#FFFFFF';
    for (const b of p.brillos) for (let k = 0; k * 900 - corre + b.x < w; k++) {
      const gx = k * 900 - corre + b.x, a = quieto ? 0.5 : Math.max(0, Math.sin(t * b.v + b.f)), suelo = sueloEn(gx);
      if (gx < -6 || suelo + b.y > h || a < 0.15) continue;
      c.globalAlpha = a * 0.9; estrella4(c, gx, suelo + b.y, 2.6, 0); c.fill();
    }
    c.globalAlpha = 1;
  }

  // (remate, tanda 6) en Navidad, una guirnalda de luces al borde del camino; en Halloween, calabazas
  if (especial === 'navidad' || especial === 'halloween') {
    const corre3 = (e.x * u) % 600;
    for (let k = -1; k * 600 - corre3 < w + 40; k++) for (let i = 0; i < (especial === 'navidad' ? 12 : 2); i++) {
      const gx = k * 600 - corre3 + (especial === 'navidad' ? i * 50 : 140 + i * 270);
      if (gx < -20 || gx > w + 20) continue;
      const gy = sueloEn(gx);
      if (especial === 'navidad') {
        const on = quieto || Math.sin(t * 3 + i * 1.9 + k) > -0.3;
        c.fillStyle = ['#FF5A6E', '#F2C230', '#5FD38A', '#6EA8FF'][i % 4]; c.globalAlpha = on ? 1 : 0.35;
        c.beginPath(); c.arc(gx, gy - 6 - Math.sin((i % 6) / 6 * Math.PI) * 3, 2.6, 0, 6.3); c.fill(); c.globalAlpha = 1;
      } else {
        c.fillStyle = '#E8792B'; c.beginPath(); c.ellipse(gx, gy - 6, 9, 7, 0, 0, 6.3); c.fill();
        c.fillStyle = '#C45E1C'; c.beginPath(); c.ellipse(gx, gy - 6, 3, 7, 0, 0, 6.3); c.fill();
        c.fillStyle = '#2FA36B'; c.fillRect(gx - 1, gy - 15, 2, 4);
        c.fillStyle = quieto || Math.sin(t * 7 + i) > -0.6 ? '#FFD65A' : '#B88A20'; tri(c, gx - 5, gy - 7, gx - 2, gy - 10, gx - 1, gy - 7, c.fillStyle); tri(c, gx + 1, gy - 7, gx + 2, gy - 10, gx + 5, gy - 7, c.fillStyle);
      }
    }
  }

  // (jugo, tanda 10) de día, las sombras de las nubes cruzan el suelo
  if (deDia && !ligero) {
    c.fillStyle = 'rgba(20, 16, 70, .09)';
    for (let i = 0; i < 3; i++) {
      const cx = envuelve(i * 560 + 180 - e.x * u * 0.55 - (quieto ? 0 : t * 14), 1680) - 240;
      if (cx < -260 || cx > w + 260) continue;
      c.beginPath(); c.ellipse(cx, suelo + (h - suelo) * (0.18 + i * 0.12), 150 + i * 40, 10 + i * 5, 0, 0, 6.3); c.fill();
    }
  }
  // (jugo, tanda 11) al empezar la etapa, el lobo sale corriendo de su guarida (que se queda atrás)
  if (p.xGuarida == null) p.xGuarida = e.x < 3 && !fin ? e.x - 0.8 : NaN;
  if (Number.isFinite(p.xGuarida)) {
    const gx = sx(p.xGuarida);
    if (gx > -u * 3) guarida(c, gx, sueloEn(gx) + 1, u * 1.05, DELANTE[paisaje] || DELANTE[0]);
    else p.xGuarida = NaN;
  }
  // (jugo, tanda 11) un sitio de la ruta que llega en esta etapa: su silueta asoma en el horizonte y pasa despacio
  if (pueblo && Number.isFinite(pueblo.x)) {
    const px = x0 + (pueblo.x - e.x) * u * 0.35;
    if (px > -u * 5 && px < w + u * 5) silueta(c, pueblo.tipo, px, suelo + 1, u * 0.8, noche ? 'rgba(30, 22, 80, .92)' : deDia ? 'rgba(70, 82, 170, .75)' : 'rgba(40, 28, 96, .88)', !deDia);
  }
  // (jugo, tanda 11) los fuegos del récord (y del sitio de la ruta): se lanzan cuando la pantalla lo dice
  if (!quieto && p.tRecord != null && p.tRecordVisto !== p.tRecord) { p.tRecordVisto = p.tRecord; fuego(p, w * 0.35, suelo * 0.32, 0, ORO); fuego(p, w * 0.66, suelo * 0.22, 0.35, LAVANDA); fuego(p, w * 0.5, suelo * 0.42, 0.7, '#6FD3A8'); }
  if (!quieto && p.tPueblo != null && p.tPuebloVisto !== p.tPueblo) { p.tPuebloVisto = p.tPueblo; fuego(p, w * 0.55, suelo * 0.3, 0, ORO); fuego(p, w * 0.75, suelo * 0.38, 0.3, TIZA); }
  if (p.fuegos.length) {
    p.fuegos = p.fuegos.filter((q) => (q.d > 0 ? ((q.d -= dt), true) : (q.t -= dt) > 0));
    for (const q of p.fuegos) {
      if (q.d > 0) continue;
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; q.vx *= 1 - dt * 1.2; q.vy *= 1 - dt * 0.8;
      c.globalAlpha = Math.min(1, q.t * 1.4); c.fillStyle = q.c;
      c.beginPath(); c.arc(q.x, q.y, 2.2, 0, 6.3); c.fill();
      c.globalAlpha *= 0.4; c.beginPath(); c.arc(q.x - q.vx * 0.04, q.y - q.vy * 0.04, 1.6, 0, 6.3); c.fill();
    }
    c.globalAlpha = 1;
  }
  // (jugo, tanda 10) la lluvia de estrellas: mientras dura, el cielo se llena de estrellas fugaces doradas
  const enLluvia = !!e.lluvia && e.x > e.lluvia.desde - 25 && e.x < e.lluvia.hasta + 5;
  if (enLluvia && !quieto) {
    const fuerza = Math.min(1, (e.x - e.lluvia.desde + 25) / 15, (e.lluvia.hasta + 5 - e.x) / 10);
    c.fillStyle = `rgba(242, 194, 48, ${0.07 * fuerza})`; c.fillRect(-12, -12, w + 24, suelo + 12);
    c.lineCap = 'round';
    for (let i = 0; i < (minimo ? 5 : 12); i++) {
      const k = (t * (0.7 + (i % 5) * 0.13) + i * 0.173) % 1, fx = ((i * 97) % 100) / 100 * (w + 120) - k * 120, fy = k * suelo * 0.9;
      c.strokeStyle = `rgba(255, 236, 170, ${0.7 * fuerza * (1 - k)})`; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 26, fy - 40); c.stroke();
      c.fillStyle = `rgba(255, 246, 214, ${fuerza * (1 - k)})`; c.beginPath(); c.arc(fx, fy, 2, 0, 6.3); c.fill();
    }
  }

  // ---------- Lo que hay que saltar ----------
  for (const o of e.obstaculos) {
    const izq = sx(o.x - o.w / 2), der = sx(o.x + o.w / 2);
    if (der < -24 || izq > w + 24) continue;
    const suelo = sy(0);   // (top, tanda 2: los obstáculos van siempre en el llano; con la cámara en una cuesta, su suelo se mueve)
    // (top, tanda 2) lo que ha apartado el aullido: un fantasma que se desvanece; (jugo, tanda 10) con movimiento, se parte
    // en trozos que caen y se apagan
    if (o.apartado && !quieto && o.tipo !== 'rio' && o.tipo !== 'ciervo') {
      if (!o.roto) {
        o.roto = true;
        const cx0 = sx(o.x), alto = (suelo - sy(o.h)) || u, col = o.tipo === 'roca' ? ['#6F64AE', '#A69CDB'] : o.tipo === 'rama' ? ['#5B4590', '#7E6BC9'] : [VIOLETA, '#8C78FF'];
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.32; p.pedazos.push({ x: cx0 + (i - 4) * (der - izq) * 0.09, y: (o.tipo === 'rama' ? sy(o.h) : suelo - alto * (0.25 + (i % 3) * 0.25)), vx: Math.cos(a) * (90 + (i % 4) * 30) + 40, vy: Math.sin(a) * (120 + (i % 3) * 40), g: 5 + (i % 3) * 3, a: i, c: col[i % 2], t: 0.9 }); }
      }
      continue;
    }
    c.globalAlpha = o.apartado ? 0.28 : 1;
    if (o.tipo === 'ciervo') { ciervo(c, sx(o.x), suelo, u, quieto ? 0 : t, o.x, !quieto && !o.pasado && o.x - e.x < 4.5 && o.x - e.x > -0.5); pista(o); continue; }
    if (o.tipo === 'rio') {
      // (el río: agua bajo el nivel del suelo, con el reflejo de la luna, ondas que corren y juncos en las orillas)
      const ancho = der - izq;
      const agua = c.createLinearGradient(0, suelo, 0, suelo + 46);
      agua.addColorStop(0, nevado ? '#8FA6F0' : '#6E86E0'); agua.addColorStop(1, '#2B2C8F');
      c.fillStyle = agua; c.fillRect(izq, suelo - 1, ancho, 48);
      c.save(); c.beginPath(); c.rect(izq, suelo - 1, ancho, 48); c.clip();
      if (!deDia) {
        // (la luna, a trozos que tiemblan)
        c.fillStyle = `rgba(${bajo ? '255, 200, 160' : '241, 240, 246'}, .5)`;
        const rx = izq + ancho * 0.62;
        for (let i = 0; i < 5; i++) { const an = (14 - i * 2) * (1 + (quieto ? 0 : 0.25 * Math.sin(t * 3 + i * 1.3))); c.fillRect(rx - an / 2 + (quieto ? 0 : Math.sin(t * 2.2 + i) * 2), suelo + 5 + i * 7, an, 2.2); }
      }
      c.strokeStyle = 'rgba(241, 240, 246, .4)'; c.lineWidth = 1.4; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const oy = suelo + 8 + i * 10, corr = quieto ? 0 : (t * (14 + i * 5)) % 40;
        for (let x = izq - 40 + corr + i * 9; x < der; x += 40) { c.beginPath(); c.moveTo(x, oy); c.quadraticCurveTo(x + 6, oy - 2.5, x + 12, oy); c.stroke(); }
      }
      // (travesia-bella) y al lobo, cuando pasa por encima
      if (Math.abs(e.x - o.x) < o.w / 2 + 1.2) {
        c.save(); c.globalAlpha = 0.2; c.translate(x0, suelo + 3 + e.y * u * 0.45); c.scale(u, u * 0.7);
        lobo(c, e, p.zancada, skin);
        c.restore();
      }
      c.restore();
      c.strokeStyle = bosque ? '#2FA36B' : nevado ? '#FFFFFF' : '#9B8CF0'; c.lineWidth = 1.6; c.globalAlpha = 0.85;
      for (const [bx, lado] of [[izq, -1], [der, 1]]) for (let i = 0; i < 3; i++) {
        const jx = bx + lado * (2 + i * 4), jh = 12 + i * 4, mece = quieto ? 0 : Math.sin(t * 1.6 + i + bx * 0.01) * 2.5;
        c.beginPath(); c.moveTo(jx, suelo + 2); c.quadraticCurveTo(jx + mece * 0.5, suelo - jh * 0.6, jx + mece + lado * 2, suelo - jh); c.stroke();
      }
      c.globalAlpha = 1;
      continue;
    }
    if (o.tipo === 'rama') {
      // (la rama: cuelga de un tronco que sube hasta fuera de la pantalla; sus hojas se mecen)
      // (jugo, tanda 10) al pasar el lobo por debajo, se dobla un poco hacia arriba y vuelve dando unos botes
      if (!quieto && o.tDobla == null && Math.abs(e.x - o.x) < o.w / 2 + 0.3) o.tDobla = t;
      const dobla = o.tDobla == null ? 0 : Math.sin((t - o.tDobla) * 17) * Math.exp(-(t - o.tDobla) * 3.6) * u * 0.16;
      const yr = sy(o.h) - Math.abs(dobla), g = u * 0.34;
      c.fillStyle = '#3A2A5C'; c.fillRect(der - u * 0.2, -12, u * 0.3, yr - g + 14);
      c.fillStyle = '#4A3878'; c.fillRect(der - u * 0.2, -12, u * 0.09, yr - g + 14);
      c.fillStyle = '#5B4590'; c.beginPath(); c.roundRect(izq - u * 0.25, yr - g, der - izq + u * 0.45, g, g / 2); c.fill();
      c.fillStyle = 'rgba(241, 240, 246, .16)'; c.beginPath(); c.roundRect(izq - u * 0.2, yr - g + 1, der - izq + u * 0.3, g * 0.3, g / 4); c.fill();
      [0.08, 0.3, 0.5, 0.68, 0.86].forEach((d, i) => {
        const mece = quieto ? 0 : Math.sin(t * 2 + i * 1.4 + o.x) * 0.22 + dobla / u * 2.2;
        c.fillStyle = nevado ? '#FFFFFF' : bosque ? (i % 2 ? '#3FBF80' : '#2FA36B') : i % 2 ? '#B9A8FF' : LAVANDA;
        c.beginPath(); c.ellipse(izq + (der - izq) * d, yr - g * (i % 2 ? 1.25 : 1.05), u * 0.26, u * 0.14, -0.4 + mece, 0, 6.3); c.fill();
        if (i % 2 === 0) { c.beginPath(); c.ellipse(izq + (der - izq) * d + u * 0.1, yr + g * 0.12, u * 0.16, u * 0.09, 0.5 + mece, 0, 6.3); c.fill(); }
      });
      // (travesia-bella) un búho en la rama: parpadea
      {
        const bx = izq + (der - izq) * 0.42, by = yr - g - u * 0.3, guino = !quieto && (t * 0.37 + o.x) % 3.1 < 0.14;
        c.fillStyle = '#2A1F4A'; c.beginPath(); c.ellipse(bx, by, u * 0.2, u * 0.3, 0, 0, 6.3); c.fill();
        tri(c, bx - u * 0.19, by - u * 0.2, bx - u * 0.13, by - u * 0.4, bx - u * 0.04, by - u * 0.24, '#2A1F4A');
        tri(c, bx + u * 0.19, by - u * 0.2, bx + u * 0.13, by - u * 0.4, bx + u * 0.04, by - u * 0.24, '#2A1F4A');
        c.fillStyle = ORO;
        for (const d of [-1, 1]) { if (guino) c.fillRect(bx + d * u * 0.08 - u * 0.045, by - u * 0.1, u * 0.09, 1.2); else { c.beginPath(); c.arc(bx + d * u * 0.08, by - u * 0.1, u * 0.048, 0, 6.3); c.fill(); } }
      }
      continue;
    }
    const cx = sx(o.x), arriba = sy(o.h), llano = ((o.w / 2) * o.plano) * u;
    const roca = o.tipo === 'roca';
    // (su sombra, alargada hacia el lado contrario a la luna)
    c.fillStyle = 'rgba(6, 4, 24, .28)'; c.beginPath(); c.ellipse(cx - (der - izq) * 0.18, suelo + 4, (der - izq) * 0.62, 4, 0, 0, 6.3); c.fill();
    c.fillStyle = roca ? '#6F64AE' : VIOLETA;
    c.beginPath(); c.moveTo(izq, suelo); c.lineTo(cx - llano, arriba); c.lineTo(cx + llano * 0.2, arriba); c.lineTo(cx + llano * 0.5, suelo); c.closePath(); c.fill();
    c.fillStyle = roca ? '#A69CDB' : '#8C78FF';
    c.beginPath(); c.moveTo(cx + llano * 0.2, arriba); c.lineTo(cx + llano, arriba); c.lineTo(der, suelo); c.lineTo(cx + llano * 0.5, suelo); c.closePath(); c.fill();
    // (las vetas de la piedra y el filo de luz de arriba)
    c.strokeStyle = 'rgba(30, 21, 72, .28)'; c.lineWidth = 1.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - llano * 0.6, arriba + (suelo - arriba) * 0.35); c.lineTo(cx - llano * 0.15, arriba + (suelo - arriba) * 0.62);
    c.moveTo(cx + llano * 0.75, arriba + (suelo - arriba) * 0.3); c.lineTo(cx + llano * 0.9 + (der - cx - llano) * 0.4, arriba + (suelo - arriba) * 0.7); c.stroke();
    c.strokeStyle = 'rgba(241, 240, 246, .5)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(cx + llano * 0.2, arriba + 0.6); c.lineTo(cx + llano, arriba + 0.6); c.stroke();
    if (roca && (bosque || nevado)) {
      // (en el bosque, musgo arriba; en la nieve, una capa blanca)
      c.fillStyle = nevado ? TIZA : '#2FA36B'; c.globalAlpha = nevado ? 0.95 : 0.8;
      c.beginPath(); c.moveTo(cx - llano, arriba); c.lineTo(cx + llano, arriba); c.lineTo(cx + llano + 3, arriba + 4); c.quadraticCurveTo(cx, arriba + 8, cx - llano - 3, arriba + 4); c.closePath(); c.fill();
      c.globalAlpha = 1;
    }
    if (o.tipo === 'monte' && !o.pasado) {
      // (travesia-bella) el monte pide doble salto: un brillo suave en su silueta lo avisa
      c.strokeStyle = LAVANDA; c.lineWidth = 2.5; c.lineJoin = 'round'; c.globalAlpha = quieto ? 0.55 : 0.4 + 0.3 * Math.sin(t * 3.4);
      c.beginPath(); c.moveTo(izq, suelo); c.lineTo(cx - llano, arriba); c.lineTo(cx + llano, arriba); c.lineTo(der, suelo); c.stroke();
      c.globalAlpha = 1;
    }
    if (!roca) {
      // (la nieve de la cima: hasta donde la silueta baja un 30 %)
      const baja = o.h * 0.3, yN = sy(o.h - baja), anchoN = llano + ((o.w / 2) * (1 - o.plano) * u * 0.3);
      c.fillStyle = TIZA;
      c.beginPath(); c.moveTo(cx - llano, arriba); c.lineTo(cx + llano, arriba); c.lineTo(cx + anchoN, yN); c.lineTo(cx + anchoN * 0.35, yN - 4); c.lineTo(cx, yN + 3); c.lineTo(cx - anchoN * 0.4, yN - 4); c.lineTo(cx - anchoN, yN); c.closePath(); c.fill();
    }
  }

  c.globalAlpha = 1;
  // (top, tanda 2) las cornisas: un tronco caído sobre dos estacas (o el puente colgante, con sus cuerdas)
  for (const q of e.cornisas || []) {
    const izq = sx(q.x - q.w / 2), der = sx(q.x + q.w / 2);
    if (der < -24 || izq > w + 24) continue;
    const arriba = sy(q.h), grueso = q.grosor * u, base0 = sy(0);
    if (q.alta) {
      // (remate, tanda 6) el secreto: un saliente de roca sobre una columna, muy alto
      const base0 = sy(0), cx = (izq + der) / 2;
      c.fillStyle = '#2E2470'; c.beginPath(); c.moveTo(cx - u * 0.45, base0); c.lineTo(cx - u * 0.3, arriba + grueso); c.lineTo(cx + u * 0.35, arriba + grueso); c.lineTo(cx + u * 0.5, base0); c.closePath(); c.fill();
      c.fillStyle = '#4A3E9E'; c.beginPath(); c.moveTo(izq, arriba + grueso * 0.3); c.lineTo(izq + u * 0.3, arriba); c.lineTo(der - u * 0.2, arriba); c.lineTo(der, arriba + grueso * 0.5); c.lineTo(der - u * 0.5, arriba + grueso); c.lineTo(izq + u * 0.4, arriba + grueso); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(241, 240, 246, .45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(izq + u * 0.3, arriba + 0.5); c.lineTo(der - u * 0.2, arriba + 0.5); c.stroke();
      continue;
    }
    if (q.puente) {
      c.strokeStyle = '#8C7BD8'; c.lineWidth = 2; c.lineCap = 'round';
      for (const lado of [izq - u * 1.6, der + u * 1.6]) { c.beginPath(); c.moveTo(lado, base0); c.lineTo(lado, arriba - u * 0.9); c.stroke(); }
      c.beginPath(); c.moveTo(izq - u * 1.6, arriba - u * 0.9); c.quadraticCurveTo((izq + der) / 2, arriba - u * 0.15, der + u * 1.6, arriba - u * 0.9); c.stroke();
      const n = Math.max(4, Math.round((der - izq) / 9)), mece = quieto ? 0 : Math.sin(t * 2.2) * 1.5;
      for (let i = 0; i < n; i++) { const x = izq + ((i + 0.5) / n) * (der - izq); c.fillStyle = i % 2 ? '#6B57B8' : '#5B4590'; c.fillRect(x - (der - izq) / n / 2 + 0.5, arriba + mece * Math.sin((i / n) * Math.PI), (der - izq) / n - 1, grueso); }
      continue;
    }
    c.fillStyle = '#2A1F4A';
    for (const d of [0.12, 0.88]) { const x = izq + (der - izq) * d; c.fillRect(x - u * 0.07, arriba + grueso - 2, u * 0.14, base0 - arriba - grueso + 2); }
    c.fillStyle = '#5B4590'; c.beginPath(); c.roundRect(izq, arriba, der - izq, grueso, grueso / 2); c.fill();
    c.fillStyle = 'rgba(241, 240, 246, .2)'; c.beginPath(); c.roundRect(izq + 4, arriba + 1.5, der - izq - 8, grueso * 0.28, grueso / 4); c.fill();
    c.fillStyle = '#7E6BC9'; c.beginPath(); c.ellipse(der - grueso * 0.2, arriba + grueso / 2, grueso * 0.32, grueso / 2, 0, 0, 6.3); c.fill();
    c.strokeStyle = '#4A3878'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(der - grueso * 0.2, arriba + grueso / 2, grueso * 0.15, grueso * 0.25, 0, 0, 6.3); c.stroke();
    if (bosque || nevado) { c.fillStyle = nevado ? TIZA : '#2FA36B'; c.globalAlpha = 0.85; c.beginPath(); c.roundRect(izq + grueso * 0.4, arriba - 2, (der - izq) * 0.55, 4, 2); c.fill(); c.globalAlpha = 1; }
  }
  // (top, tanda 2) los potenciadores: flotan con su halo (imán, luna llena, aullido)
  for (const q of e.potenciadores || []) {
    if (q.cogido) continue;
    const x = sx(q.x); if (x < -30 || x > w + 30) continue;
    const y = sy(q.y) + (quieto ? 0 : Math.sin(t * 2.6 + q.x) * 4);
    const halo = c.createRadialGradient(x, y, 2, x, y, 26);
    halo.addColorStop(0, 'rgba(241, 240, 246, .5)'); halo.addColorStop(1, 'rgba(160, 140, 255, 0)');
    c.fillStyle = halo; c.fillRect(x - 26, y - 26, 52, 52);
    c.fillStyle = VIOLETA; c.beginPath(); c.arc(x, y, 13, 0, 6.3); c.fill();
    c.strokeStyle = TIZA; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 13, 0, 6.3); c.stroke();
    simbolo(c, q.tipo, x, y);
  }
  // (remate, tanda 5) el final con su clímax: en los diez últimos segundos, una meta donde estará el lobo cuando acabe el
  // descanso (se cruza justo al acabar) y una ristra de banderines en la recta
  const mf = fin ? (p.metaX ?? null) : metaFinal(e.x, e.v, quedan);
  if (mf != null) {
    p.metaX = fin ? p.metaX : p.metaX == null ? mf : p.metaX + (mf - p.metaX) * Math.min(1, dt * 3);
    const mx = sx(p.metaX), pie = sueloEn(mx), alto = u * 3.1;
    // (los banderines: de poste en poste, cada 8 m, hasta la meta)
    c.lineWidth = 1.3; c.strokeStyle = 'rgba(241, 240, 246, .55)';
    for (let k = 1; k <= 4; k++) {
      const a = sx(p.metaX - k * 8), b = sx(p.metaX - (k - 1) * 8);
      if (b < -10 || a > w + 10) continue;
      const ya = sueloEn(a) - u * 2.5, yb = sueloEn(b) - u * 2.5;
      c.strokeStyle = 'rgba(241, 240, 246, .6)'; c.beginPath(); c.moveTo(a, sueloEn(a)); c.lineTo(a, ya); c.stroke();
      c.beginPath(); c.moveTo(a, ya); c.quadraticCurveTo((a + b) / 2, (ya + yb) / 2 + u * 0.5, b, yb); c.stroke();
      for (let i = 1; i < 6; i++) {
        const q = i / 6, fx = a + (b - a) * q, fy = ya + (yb - ya) * q + Math.sin(q * Math.PI) * u * 0.5;
        c.fillStyle = [ORO, LAVANDA, TIZA][(i + k) % 3]; c.beginPath(); c.moveTo(fx - 5, fy); c.lineTo(fx + 5, fy); c.lineTo(fx, fy + 10 + (quieto ? 0 : Math.sin(t * 6 + i) * 1.5)); c.closePath(); c.fill();
      }
    }
    if (mx > -40 && mx < w + 60) {
      // (la meta: dos postes y una pancarta a cuadros)
      c.fillStyle = '#2A1F4A'; c.fillRect(mx + u * 0.5, pie - alto, 4, alto);
      c.fillStyle = TIZA; c.fillRect(mx, pie - alto, 5, alto);
      const pw = u * 1.6, ph = u * 0.62, px = mx - pw * 0.1, py = pie - alto - ph * 0.2;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#0B0726' : TIZA; c.fillRect(px + (i * pw) / 8, py + (j * ph) / 2, pw / 8 + 0.5, ph / 2 + 0.5); }
      c.font = '800 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.strokeStyle = 'rgba(11, 7, 38, .8)'; c.lineWidth = 3; c.strokeText('META', px + pw / 2, py - 3); c.fillStyle = ORO; c.fillText('META', px + pw / 2, py - 3);
    }
  } else if (!fin) p.metaX = null;

  // (top, tanda 4) las marcas del camino: una banderita donde acabó la mejor etapa de la semana de cada compañero (y la suya)
  for (const m of marcas) {
    const x = sx(m.metros);
    if (x < -40 || x > w + 40) continue;
    const pie = sueloEn(x), alto = u * 1.9, ondea = quieto ? 0 : Math.sin(t * 5 + m.metros) * 2.5;
    // (jugo, tanda 11) donde acabó su mejor etapa, una raya dorada en el suelo que brilla
    if (m.mia) { const g = c.createLinearGradient(x, pie - u * 1.2, x, pie); g.addColorStop(0, 'rgba(242, 194, 48, 0)'); g.addColorStop(1, `rgba(242, 194, 48, ${quieto ? 0.45 : 0.35 + 0.15 * Math.sin(t * 6)})`); c.fillStyle = g; c.fillRect(x - u * 0.35, pie - u * 1.2, u * 0.7, u * 1.2); c.fillStyle = ORO; c.fillRect(x - u * 0.5, pie - 1.5, u, 3); }
    c.strokeStyle = 'rgba(241, 240, 246, .75)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, pie); c.lineTo(x, pie - alto); c.stroke();
    c.fillStyle = m.mia ? ORO : LAVANDA;
    c.beginPath(); c.moveTo(x, pie - alto); c.quadraticCurveTo(x + 13, pie - alto + 3 + ondea, x + 24, pie - alto + 7 + ondea); c.lineTo(x, pie - alto + 15); c.closePath(); c.fill();
    c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(11, 7, 38, .7)'; c.lineWidth = 3; c.lineJoin = 'round';
    c.strokeText(m.nombre, x + 4, pie - alto - 9); c.fillStyle = TIZA; c.fillText(m.nombre, x + 4, pie - alto - 9);
  }
  // (top, tanda 2) los letreros del primer kilómetro, sobre lo que enseñan
  function pista(o) {
    if (!o.pista || o.pasado) return;
    const x = sx(o.x), y = sy(o.h + 1.5);
    if (x < -60 || x > w + 60) return;
    c.save(); c.globalAlpha = 1; c.font = '700 13px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const an = c.measureText(o.pista).width + 18;
    c.fillStyle = 'rgba(11, 7, 38, .78)'; c.beginPath(); c.roundRect(x - an / 2, y - 13, an, 26, 13); c.fill();
    c.fillStyle = TIZA; c.fillText(o.pista, x, y + 0.5);
    c.beginPath(); c.moveTo(x - 5, y + 13); c.lineTo(x + 5, y + 13); c.lineTo(x, y + 19); c.closePath(); c.fillStyle = 'rgba(11, 7, 38, .78)'; c.fill();
    c.restore();
  }
  for (const o of e.obstaculos) if (o.tipo !== 'ciervo') pista(o);

  // (top, tanda 1: accesibilidad) con «alto contraste», cada obstáculo lleva un borde claro y grueso
  if (contraste) {
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const o of e.obstaculos) {
      const izq = sx(o.x - o.w / 2), der = sx(o.x + o.w / 2);
      if (der < -24 || izq > w + 24 || o.apartado) continue;
      const suelo = sy(0);
      c.beginPath();
      if (o.tipo === 'rio') { c.moveTo(izq, suelo + 1); c.lineTo(izq, suelo + 40); c.moveTo(der, suelo + 1); c.lineTo(der, suelo + 40); c.moveTo(izq, suelo + 1); c.lineTo(der, suelo + 1); }
      else if (o.tipo === 'rama') { const g = u * 0.34; c.roundRect(izq - u * 0.25, sy(o.h) - g, der - izq + u * 0.45, g, g / 2); }
      else { const cx = sx(o.x), llano = ((o.w / 2) * o.plano) * u; c.moveTo(izq, suelo); c.lineTo(cx - llano, sy(o.h)); c.lineTo(cx + llano, sy(o.h)); c.lineTo(der, suelo); }
      c.stroke();
    }
  }

  // Las estrellas que se cogen: giran, laten y llevan un destello que les da vueltas
  for (const s of e.estrellas) {
    if (s.cogida) continue;
    const x = sx(s.x); if (x < -20 || x > w + 20) continue;
    if (s.dorada) {
      // (remate, tanda 6) la estrella dorada del secreto: más grande, con rayos que giran
      const y = sy(s.y) + (quieto ? 0 : Math.sin(t * 2.4) * 4), g = quieto ? 0 : t * 0.7;
      const luz = c.createRadialGradient(x, y, 2, x, y, 34); luz.addColorStop(0, 'rgba(255, 214, 90, .7)'); luz.addColorStop(1, 'rgba(255, 214, 90, 0)');
      c.fillStyle = luz; c.fillRect(x - 34, y - 34, 68, 68);
      c.strokeStyle = 'rgba(255, 226, 122, .7)'; c.lineWidth = 2;
      for (let i = 0; i < 8; i++) { const a = g + (i * Math.PI) / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24); c.stroke(); }
      c.fillStyle = '#FFD65A'; estrella4(c, x, y, 14, g); c.fill();
      c.fillStyle = '#FFF6D6'; estrella4(c, x, y, 5, -g); c.fill();
      continue;
    }
    let y = sy(s.y) + (quieto ? 0 : Math.sin(t * 3 + s.x) * 3);
    const late = quieto ? 1 : 1 + 0.12 * Math.sin(t * 5 + s.x * 2);
    // (jugo, tanda 10) las de la lluvia de estrellas caen del cielo hasta su sitio según se acercan, con su rastro
    if (s.cae && !quieto) {
      const k = Math.max(0, Math.min(1, (x - x0 - u * 4) / (w * 0.62))), baja = k * k * (y + 40);
      if (k > 0) { c.strokeStyle = `rgba(255, 226, 122, ${0.55 * k})`; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 18 * k, y - baja - 46 * k); c.lineTo(x, y - baja); c.stroke(); }
      y -= baja;
    }
    const luz = c.createRadialGradient(x, y, 1, x, y, 20 * late);
    luz.addColorStop(0, 'rgba(242, 194, 48, .55)'); luz.addColorStop(1, 'rgba(242, 194, 48, 0)');
    c.fillStyle = luz; c.fillRect(x - 22, y - 22, 44, 44);
    c.fillStyle = ORO; estrella4(c, x, y, 9 * late, quieto ? 0 : t * 0.8); c.fill();
    c.fillStyle = '#FFF3C4'; estrella4(c, x, y, 3.6, quieto ? 0 : -t * 1.2); c.fill();
    if (!quieto) { const a = t * 2.6 + s.x; c.fillStyle = TIZA; c.globalAlpha = 0.85; estrella4(c, x + Math.cos(a) * 14, y + Math.sin(a) * 9, 2.2, 0); c.fill(); c.globalAlpha = 1; }
  }

  // ---------- Sucesos del juego desde el último cuadro ----------
  // Chispas al coger una estrella (que además vuela al marcador), polvo al caer o tropezar, agua al cruzar el río, los
  // trozos del escudo y el aro del doble salto
  const polvo = POLVO[paisaje] || POLVO[0];
  for (const s of e.sucesos) {
    if (quieto) break;
    const n = s === 'estrella' || s === 'escudo' ? 7 : s === 'tropiezo' ? 8 : s === 'rio' ? 12 : 0;
    for (let i = 0; i < n; i++) {
      const rio = s === 'rio';
      const a = s === 'estrella' || s === 'escudo' ? (i / n) * 6.28 : rio ? -Math.PI / 2 + (i / n - 0.5) * 1.5 : Math.PI + (i / n - 0.5) * 1.6;
      p.chispas.push({ x: x0 + (s === 'estrella' ? 10 : rio ? -u * (0.4 + (i % 4) * 0.3) : -8), y: s === 'estrella' ? sy(e.y + 0.8) : suelo - 2, vx: Math.cos(a) * (60 + i * 12), vy: Math.sin(a) * (rio ? 130 + i * 9 : 60 + i * 9) - (s === 'estrella' ? 0 : 30), t: rio ? 0.7 : 0.5, oro: s === 'estrella' || s === 'escudo', agua: rio });
    }
    if (s === 'estrella' && meta) p.volando.push({ x: x0 + 10, y: sy(e.y + 0.8), k: 0 });
    if (s === 'cae' || s === 'tropiezo') for (let i = 0; i < (s === 'cae' ? 5 : 7); i++) p.polvo.push({ x: x0 - u * 0.3 + (i - 2) * 7, y: sy(gL) - 2, vx: (i - 2.5) * 22, vy: -14 - (i % 3) * 9, r: 3 + (i % 3) * 1.5, t: 0.45, t0: 0.45 });
    if (s === 'escudo') for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; p.trozos.push({ x: x0 + Math.cos(a) * u * 1.2, y: sy(e.y + 0.75) + Math.sin(a) * u, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 - 40, a, g: 5 + (i % 3) * 3, t: 0.6 }); }
    if (s === 'doble') p.aros.push({ x: x0, y: sy(e.y) + 4, t: 0.32 });
    // (top, tanda 1) lo que sube junto al lobo: «¡Por los pelos!» al rozar, y lo que vale la estrella si hay combo
    if (s === 'roce') {
      // (jugo, tanda 10) la roca rozada suelta polvo de su cima
      const ro = e.obstaculos.filter((o) => o.pasado && e.x - o.x < 2.5 && o.tipo !== 'rama' && o.tipo !== 'rio').pop();
      if (ro && !minimo) for (let i = 0; i < 6; i++) p.polvo.push({ x: sx(ro.x) + (i - 3) * 4, y: sy(ro.h) + 2, vx: (i - 3) * 16 - 20, vy: -20 - (i % 3) * 12, r: 2.4, t: 0.5, t0: 0.5 });
      p.textos.push({ x: x0 + u * 0.4, y: sy(e.y + 1.6), txt: '¡Por los pelos!', t: 1.1, t0: 1.1, grande: true });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; p.chispas.push({ x: x0 + u * 0.2, y: sy(e.y + 0.4), vx: Math.cos(a) * 120, vy: Math.sin(a) * 90 - 20, t: 0.45, oro: false }); }
    }
    // (top, tanda 2) el cabezazo contra la cornisa, y lo que dice cada potenciador al cogerlo
    if (s === 'cabeza') for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.4; p.chispas.push({ x: x0 + u * 0.4, y: sy(e.y + 0.85), vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, t: 0.4, oro: true }); }
    if (s.startsWith?.('pot-')) {
      const que = { 'pot-iman': 'Imán de estrellas', 'pot-luna': 'Luna llena', 'pot-aullido': '¡Auuu!' }[s];
      if (que) p.textos.push({ x: x0 + u * 0.5, y: sy(e.y + 1.8), txt: que, t: 1.3, t0: 1.3, grande: true });
      if (s === 'pot-aullido') for (let i = 0; i < 3; i++) p.aros.push({ x: x0 + u * 1.2, y: sy(e.y + 1.1), t: 0.32 + i * 0.12 });
    }
    // (jugo, tanda 9) lo que vale cada estrella sube desde donde la coges (más grande con el combo); la dorada y la
    // constelación, a lo grande
    if (s === 'estrella') { const v = e.valeUltima || 1; p.textos.push({ x: x0 + 16, y: sy(e.y + 1.3), txt: combo > 1 ? `+${v} ×${combo}` : `+${v}`, t: 0.8, t0: 0.8, tam: 13 + Math.min(4, combo) * 2 }); }
    if (s === 'dorada') p.textos.push({ x: x0 + 16, y: sy(e.y + 1.5), txt: '+10', t: 1.1, t0: 1.1, tam: 26 });
    if (s === 'constelacion') {
      p.textos.push({ x: x0 + u * 0.6, y: sy(e.y + 2), txt: `¡Constelación! +${e.valeUltima}`, t: 1.3, t0: 1.3, grande: true, tam: 19 });
      p.consLinea = { grupo: e.grupoHecho, t: 1.1 };
      const g = e.estrellas.filter((x) => x.grupo === e.grupoHecho), gx = g.length ? sx(g.reduce((n, x) => n + x.x, 0) / g.length) : x0, gy = g.length ? sy(Math.max(...g.map((x) => x.y))) : sy(2.4);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; p.chispas.push({ x: gx, y: gy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 120 - 30, t: 0.7, oro: i % 2 === 0 }); }
    }
    // (jugo, tanda 9) la caída limpia: una onda en el suelo y un aro de polvo
    if (s === 'limpio') {
      p.ondas.push({ x: x0, y: sy(gL) + 2, t: 0.5 });
      p.textos.push({ x: x0 - u * 0.2, y: sy(gL + 1.9), txt: '¡Limpio!', t: 0.7, t0: 0.7, tam: 13, color: TIZA });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; p.polvo.push({ x: x0 - u * 0.2 + Math.cos(a) * 6, y: sy(gL) - 2, vx: Math.cos(a) * 70, vy: -8 - Math.abs(Math.sin(a)) * 16, r: 2.6, t: 0.4, t0: 0.4 }); }
    }
    // (jugo, tanda 9) al caer salta lo que hay en el suelo: piedrecillas, hojas, nieve en polvo o pétalos, según el paisaje
    if ((s === 'cae' || s === 'limpio') && !minimo) {
      const n = s === 'limpio' ? 7 : 4;
      for (let i = 0; i < n; i++) p.suelto.push({ x: x0 - u * 0.2 + (i - n / 2) * 5, y: sy(gL) - 2, vx: (i - n / 2) * 26 + 10, vy: -60 - (i % 3) * 30, g: paisaje, a: i * 1.3, t: 0.75, t0: 0.75 });
    }
    if (s === 'doble') p.tDoble = t;
    // (jugo, tanda 9) el golpe del momento: un destello corto (la pausa del juego la pone la pantalla)
    if (s === 'dorada' || s === 'combo' || s === 'roce' || s === 'constelacion') p.tDestello = t;
  }
  e.sucesos.length = 0;
  // (jugo, tanda 10) los trozos de lo que ha roto el aullido
  p.pedazos = p.pedazos.filter((q) => (q.t -= dt) > 0);
  for (const q of p.pedazos) {
    q.x += (q.vx - e.v * u * 0.6) * dt; q.vy += 420 * dt; q.y = Math.min(q.y + q.vy * dt, suelo - 2); q.a += dt * 9;
    c.globalAlpha = Math.min(1, q.t * 1.8); c.fillStyle = q.c;
    c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.beginPath(); c.moveTo(-q.g, q.g * 0.6); c.lineTo(q.g, q.g * 0.8); c.lineTo(0, -q.g); c.closePath(); c.fill(); c.restore();
  }
  c.globalAlpha = 1;
  // (jugo, tanda 9) la onda de la caída limpia, que se abre por el suelo
  p.ondas = p.ondas.filter((q) => (q.t -= dt) > 0);
  c.strokeStyle = TIZA; c.lineWidth = 2;
  for (const q of p.ondas) { q.x -= e.v * u * dt * 0.8; const k = Math.max(0, 1 - q.t / 0.5); c.globalAlpha = (1 - k) * 0.6; c.beginPath(); c.ellipse(q.x, q.y, u * (0.5 + k * 2.3), u * (0.08 + k * 0.22), 0, 0, 6.3); c.stroke(); }
  c.globalAlpha = 1;
  // (lo que ha saltado del suelo: cae y se va quedando atrás)
  p.suelto = p.suelto.filter((q) => (q.t -= dt) > 0);
  for (const q of p.suelto) {
    q.x += (q.vx - e.v * u * 0.7) * dt; q.vy += (q.g === 1 || q.g === 3 ? 140 : 300) * dt; q.y = Math.min(q.y + q.vy * dt, suelo - 1); q.a += dt * 7;
    c.globalAlpha = Math.min(1, (q.t / q.t0) * 2);
    if (q.g === 1 || q.g === 3) { c.fillStyle = q.g === 1 ? (q.a % 2 < 1 ? '#3FBF80' : '#B08A3E') : '#F2A6C8'; c.beginPath(); c.ellipse(q.x + Math.sin(q.a) * 3, q.y, 3.4, 1.6, q.a, 0, 6.3); c.fill(); }
    else if (q.g === 2) { c.fillStyle = TIZA; c.beginPath(); c.arc(q.x, q.y, 2.6, 0, 6.3); c.fill(); }
    else { c.fillStyle = '#A69CDB'; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillRect(-1.8, -1.8, 3.6, 3.6); c.restore(); }
  }
  c.globalAlpha = 1;
  // (jugo, tanda 9) la constelación del camino, completa: líneas entre sus estrellas, que se apagan
  if (p.consLinea) {
    const cl = p.consLinea;
    if ((cl.t -= dt) <= 0 || quieto) p.consLinea = null;
    else {
      const pts = e.estrellas.filter((x) => x.grupo === cl.grupo).map((x) => [sx(x.x), sy(x.y)]);
      c.strokeStyle = ORO; c.lineWidth = 2; c.globalAlpha = Math.min(1, cl.t * 1.6); c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
      c.fillStyle = '#FFF3C4'; for (const [a, b] of pts) { estrella4(c, a, b, 6, t * 2); c.fill(); }
      c.globalAlpha = 1;
    }
  }
  // (el polvo de correr: una nubecilla tras las patas de atrás cuando va lanzado)
  if (!quieto && !minimo && dt > 0 && !enAire && e.tropiezo === 0 && e.v > 7) {
    p.tPolvo += dt;
    if (p.tPolvo > 0.085) { p.tPolvo = 0; p.polvo.push({ x: x0 - u * 0.75, y: sy(gL) - 2, vx: -26 - (p.pisada % 3) * 12, vy: -12 - (p.pisada % 2) * 10, r: 2.2 + (p.pisada % 3), t: 0.34, t0: 0.34 }); }
  }
  // (el polvo va por detrás de los lobos, para no taparlos)
  p.polvo = p.polvo.filter((q) => (q.t -= dt) > 0);
  for (const q of p.polvo) {
    q.x += (q.vx - e.v * u * 0.55) * dt; q.y += q.vy * dt; q.vy += 30 * dt;
    c.fillStyle = `rgba(${polvo}, ${0.34 * (q.t / q.t0)})`;
    c.beginPath(); c.arc(q.x, Math.min(q.y, suelo - 1), q.r * (1.9 - q.t / q.t0), 0, 6.3); c.fill();
  }
  p.chispas = p.chispas.filter((q) => (q.t -= dt) > 0);
  for (const q of p.chispas) {
    q.x += q.vx * dt - e.v * u * dt * 0.6; q.y += q.vy * dt; q.vy += (q.agua ? 420 : 220) * dt;
    c.globalAlpha = Math.min(1, q.t * 2.4); c.fillStyle = q.agua ? '#C3CFFF' : q.oro ? ORO : LAVANDA;
    c.beginPath(); c.arc(q.x, Math.min(q.y, suelo - 1), q.agua ? 2.2 : q.oro ? 2.4 : 3, 0, 6.3); c.fill();
  }
  c.globalAlpha = 1;
  // (los trozos del escudo: arcos dorados que salen despedidos)
  p.trozos = p.trozos.filter((q) => (q.t -= dt) > 0);
  c.strokeStyle = ORO; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const q of p.trozos) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt; q.a += 6 * dt;
    c.globalAlpha = Math.min(1, q.t * 2.2);
    c.beginPath(); c.moveTo(q.x - Math.cos(q.a) * q.g, q.y - Math.sin(q.a) * q.g); c.lineTo(q.x + Math.cos(q.a) * q.g, q.y + Math.sin(q.a) * q.g); c.stroke();
  }
  // (el aro del doble salto, que se abre bajo las patas)
  p.aros = p.aros.filter((q) => (q.t -= dt) > 0);
  c.strokeStyle = TIZA; c.lineWidth = 2;
  for (const q of p.aros) { q.x -= e.v * u * dt * 0.7; const k = Math.max(0, 1 - q.t / 0.32); if (q.t > 0.32) continue; c.globalAlpha = (1 - k) * 0.7; c.beginPath(); c.ellipse(q.x, q.y, u * (0.4 + k * 0.9), u * (0.12 + k * 0.2), 0, 0, 6.3); c.stroke(); }
  c.globalAlpha = 1;

  // (en el bosque, de noche, luciérnagas)
  if (bosque && !deDia && !minimo) {
    for (const l of p.luciernagas) {
      const a = quieto ? 0.6 : Math.max(0, Math.sin(t * l.v * 1.3 + l.f));
      if (a < 0.08) continue;
      const fx = envuelve(l.x * w - e.x * u * 0.5 + (quieto ? 0 : Math.sin(t * 0.5 + l.f) * 16), w), fy = suelo * (0.55 + l.y * 0.42) + (quieto ? 0 : Math.cos(t * 0.8 + l.f) * 8);
      const luz = c.createRadialGradient(fx, fy, 0, fx, fy, 7);
      luz.addColorStop(0, `rgba(214, 255, 150, ${0.85 * a})`); luz.addColorStop(1, 'rgba(214, 255, 150, 0)');
      c.fillStyle = luz; c.fillRect(fx - 7, fy - 7, 14, 14);
    }
  }

  // ---------- (tanda 1) Lo que cae: lluvia en rayas (con sus salpicaduras), nieve en copos de dos tamaños, niebla en bandas ----------
  if (clima && !quieto) {
    if (clima === 'niebla') {
      for (let i = 0; i < 3; i++) {
        const by = suelo * (0.46 + i * 0.15) + Math.sin(t * 0.4 + i) * 6, alto = 34 + i * 10;
        const banda = c.createLinearGradient(0, by, 0, by + alto);
        banda.addColorStop(0, 'rgba(241, 240, 246, 0)'); banda.addColorStop(0.5, `rgba(241, 240, 246, ${0.1 + i * 0.03})`); banda.addColorStop(1, 'rgba(241, 240, 246, 0)');
        c.fillStyle = banda; c.fillRect(-12, by, w + 24, alto);
      }
    } else {
      const nieve = clima === 'nieve';
      c.strokeStyle = 'rgba(200, 210, 255, .55)'; c.fillStyle = 'rgba(255, 255, 255, .85)'; c.lineWidth = 1.2;
      p.gotas.forEach((g, i) => {
        const gy = ((g.y + t * g.v * (nieve ? 0.09 : 0.75)) % 1) * suelo;
        const gx = (((g.x * w - e.x * (nieve ? 3 : 8) + (nieve ? Math.sin(t + g.f) * 10 : -gy * 0.25)) % w) + w) % w;
        if (nieve) { c.globalAlpha = i % 3 ? 0.85 : 0.5; c.beginPath(); c.arc(gx, gy, (i % 3 ? 1.2 : 2.4) + g.v, 0, 6.3); c.fill(); }
        else {
          c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy + 11); c.stroke();
          // (la gota que llega al suelo salpica)
          if (gy > suelo - 26) { const k = (gy - (suelo - 26)) / 26; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(gx - 3 - k * 5, suelo - k * 4); c.lineTo(gx - 3, suelo); c.lineTo(gx - 3 + k * 5, suelo - k * 4); c.stroke(); c.globalAlpha = 1; }
        }
      });
      c.globalAlpha = 1;
      // (en la tormenta, un resplandor lejano y suave de tarde en tarde)
      if (clima === 'tormenta') {
        if (t - p.rayo > 9 && Math.sin(t * 1.7) > 0.995) p.rayo = t;
        // (top, tanda 2) en la tormenta del momento raro, un relámpago cada pocos segundos, con su rayo
        if (enTormenta && t - p.rayo > 2.6 && Math.sin(t * 3.1 + 1) > 0.97) { p.rayo = t; p.rayoX = w * (0.3 + 0.6 * Math.abs(Math.sin(t * 7.3))); }
        if (enTormenta && t - p.rayo < 0.16 && p.rayoX != null) {
          c.strokeStyle = 'rgba(241, 240, 246, .9)'; c.lineWidth = 2.2; c.lineJoin = 'round'; c.beginPath();
          let rx = p.rayoX, ry = -10; c.moveTo(rx, ry);
          for (let i = 1; i <= 6; i++) { rx += (Math.sin(p.rayo * 13 + i * 2.7)) * 18; ry = (suelo * 0.62 * i) / 6; c.lineTo(rx, ry); }
          c.stroke();
        }
        const dr = t - p.rayo;
        if (dr >= 0 && dr < 0.5) { c.fillStyle = `rgba(200, 210, 255, ${0.14 * (1 - dr / 0.5)})`; c.fillRect(-12, -12, w + 24, suelo + 12); }
      }
    }
  }
  // (tanda 1) su fantasma: el lobo de su mejor ritmo, traslúcido, por delante o por detrás
  if (fantasma != null && !fin) {
    const fx = sx(fantasma);
    if (fx > -u * 2 && fx < w + u * 2) {
      c.save(); c.globalAlpha = 0.28; c.translate(fx, sy(altoT(fantasma))); c.scale(u, -u);
      lobo(c, { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 }, p.zancada + 1.3);
      c.restore();
    }
  }

  // (remate, tanda 8) el lobo de un compañero en la etapa del día: su mejor intento, traslúcido y lavanda, con su nombre
  if (amigo && !fin) {
    const ax = sx(amigo.x);
    if (ax > -u * 2 && ax < w + u * 2) {
      const ay = sy(amigo.y);
      c.save(); c.globalAlpha = 0.42; c.translate(ax, ay); c.scale(u, -u);
      lobo(c, { saltos: amigo.y > altoT(amigo.x) + 0.05 ? 1 : 0, tropiezo: 0, vy: 0, agachado: 0 }, p.zancada + 0.7, { claro: '#C9BCFF', sombra: '#8C78FF' });
      c.restore();
      if (amigo.nombre) {
        c.save(); c.globalAlpha = 0.85; c.font = `700 ${Math.round(Math.max(11, u * 0.36))}px system-ui, sans-serif`; c.textAlign = 'center';
        c.fillStyle = 'rgba(11, 7, 38, 0.55)'; const tw = c.measureText(amigo.nombre).width + 10;
        c.fillRect(ax - tw / 2, ay - u * 1.55 - 13, tw, 18); c.fillStyle = '#C9BCFF'; c.fillText(amigo.nombre, ax, ay - u * 1.55);
        c.restore();
      }
    }
  }

  // (remate, tanda 6) la ventisca que persigue: una pared de nieve detrás del lobo, que se acerca si tropieza
  const vt = e.ventisca;
  if (vt?.empezada && !vt.fuera && e.x < vt.hasta + 10) {
    // (el frente se ve siempre: pegado al borde con toda la ventaja; encima del lobo, si le alcanza)
    const cercania = 1 - Math.max(0, Math.min(1, vt.distancia / VENTISCA.ventaja));
    const vx = x0 * (0.22 + 0.78 * cercania) - u * 0.5, sale = Math.min(1, Math.max(0, (vt.hasta - e.x) / 10));
    const muro = c.createLinearGradient(Math.min(0, vx - u * 3), 0, vx + u * 0.5, 0);
    muro.addColorStop(0, `rgba(241, 240, 246, ${(0.6 + 0.3 * cercania) * sale})`); muro.addColorStop(1, 'rgba(241, 240, 246, 0)');
    c.fillStyle = muro; c.fillRect(-12, -12, vx + u * 0.5 + 12, h + 24);
    c.fillStyle = TIZA;
    for (let i = 0; i < (minimo ? 8 : 22); i++) {
      const k = ((t * (1.3 + (i % 5) * 0.3) + i * 0.137) % 1), fy = (i * 97 % 100) / 100 * (h * 0.9);
      c.globalAlpha = (1 - k) * 0.8 * sale; c.beginPath(); c.arc(vx - u * 2 + k * u * 3.2, fy + Math.sin(t * 4 + i) * 6, 1.6 + (i % 3), 0, 6.3); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ---------- El lobo ----------
  if (!fin) p.zancada += dt * e.v * (e.calma ? 3.2 : 1.9);
  // (la racha se ve: un resplandor detrás y líneas de viento)
  const imp = e.calma || fin ? 0 : impetu(e.racha);
  if (imp > 0) {
    const aura = c.createRadialGradient(x0 - u * 0.3, sy(e.y + 0.7), u * 0.2, x0 - u * 0.3, sy(e.y + 0.7), u * 2.1);
    aura.addColorStop(0, `rgba(160, 140, 255, ${0.3 * imp})`); aura.addColorStop(1, 'rgba(160, 140, 255, 0)');
    c.fillStyle = aura; c.fillRect(x0 - u * 2.5, sy(e.y + 0.7) - u * 2.2, u * 4.6, u * 4.4);
    if (!quieto) {
      c.strokeStyle = TIZA; c.lineWidth = 1.6; c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const k = (t * (1.6 + i * 0.23) + i * 0.37) % 1, ly2 = sy(e.y + 0.3 + i * 0.24), lx2 = x0 - u * (1.0 + k * 2.6);
        c.globalAlpha = imp * 0.55 * (1 - k);
        c.beginPath(); c.moveTo(lx2, ly2); c.lineTo(lx2 - u * (0.5 + imp * 0.9), ly2); c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  // (tanda 3) su manada: detrás de él y un poco más al fondo, un lobo más pequeño por cada semana seguida (corren con él, sin saltar)
  const TONOS = [['#D9D3F7', '#9C8FE0'], ['#C6BEEF', '#8E81D6'], ['#B3A9E6', '#8073CC'], ['#A095DD', '#7266C2']];
  for (let i = Math.min(4, seguidores); i >= 1; i--) {
    const fx = x0 - u * (0.8 * i + 0.3), k = 0.64 - i * 0.04, fy = sueloEn(fx) - u * 0.09 * i;
    c.fillStyle = 'rgba(6, 4, 24, .3)'; c.beginPath(); c.ellipse(fx - 1, fy + 3, u * 0.7 * k, 2.6, 0, 0, 6.3); c.fill();
    c.save(); c.translate(fx, fy); c.scale(u * k, -u * k);
    lobo(c, { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 }, p.zancada + i * 1.9, { claro: TONOS[i - 1][0], sombra: TONOS[i - 1][1] });
    c.restore();
  }
  // (su sombra: alargada hacia el lado contrario a la luna, y más pequeña cuanto más alto va)
  const aulla = fin && p.tFin != null;
  // (al acabar la etapa, si iba por el aire, baja al suelo antes de aullar)
  const yL = aulla ? (quieto ? gL : gL + (e.y - gL) * Math.max(0, 1 - (t - p.tFin) / 0.25)) : e.y;
  c.fillStyle = 'rgba(6, 4, 24, .45)';
  const encoge = 1 / (1 + Math.max(0, yL - gL) * 0.5);
  c.beginPath(); c.ellipse(x0 - 2 - u * 0.3 * encoge, sy(gL) + 4, u * 1.15 * encoge, 4.5 * encoge, 0, 0, 6.3); c.fill();
  // (se estira en el salto y se aplasta al caer; la cola y las orejas van detrás del cuerpo; parpadea; y, de noche o con frío, el contraluz)
  const forma = quieto || fin ? { sx: 1, sy: 1 } : estirar({ vy: e.vy, enAire, desdeCaer: p.tCae == null ? null : t - p.tCae });
  const kAulla = aulla ? (quieto ? 1 : Math.min(1, (t - p.tFin) / 0.5)) : 0;
  const vida = {
    cola: aulla ? 0.5 : quieto ? null : colaAlViento({ fase: p.zancada, vy: e.vy, enAire, racha: e.racha }),
    orejas: aulla ? 0.8 * kAulla : quieto ? 0 : enAire ? Math.max(-1, Math.min(1, e.vy / 14)) : e.combo >= 3 ? -0.65 + Math.sin(p.zancada * 2) * 0.05 : Math.sin(p.zancada * 2) * 0.12,
    cabeza: aulla ? 0.78 * kAulla : quieto ? 0 : enAire ? Math.max(-0.12, Math.min(0.16, e.vy * 0.01)) : Math.sin(p.zancada) * 0.025,
    ojos: !quieto && (e.tropiezo > 0 || parpadea(t - p.t0, e.semilla % 97)) ? 'cerrados' : null,
    luz: deDia ? null : bajo ? '#FFD2B0' : '#FFFFFF',
    aulla,
    // (jugo, tanda 9) su cara: concentrado con el combo alto; con la lengua fuera en los últimos segundos
    cara: aulla || quieto ? null : Number.isFinite(quedan) && quedan > 0 && quedan <= 8 ? 'lengua' : e.combo >= 3 ? 'concentrado' : null,
    adornos,
  };
  // (top, tanda 3) el aura plateada, detrás del lobo; y la estela de estrellas, que se queda atrás
  if (adornos.includes('aura')) {
    const ay = sy(yL + 0.75), aura = c.createRadialGradient(x0, ay, u * 0.3, x0, ay, u * 1.7);
    aura.addColorStop(0, 'rgba(241, 240, 246, .22)'); aura.addColorStop(1, 'rgba(241, 240, 246, 0)');
    c.fillStyle = aura; c.fillRect(x0 - u * 1.8, ay - u * 1.8, u * 3.6, u * 3.6);
  }
  if (adornos.includes('estela') && !quieto && !minimo) {
    if (!fin && dt > 0 && (p.tEstela = (p.tEstela || 0) + dt) > 0.07) { p.tEstela = 0; p.estela.push({ x: x0 - u * 0.9, y: sy(yL + 0.75) + Math.sin(t * 9) * 5, t: 0.6 }); }
    p.estela = p.estela.filter((q) => (q.t -= dt) > 0);
    c.fillStyle = ORO;
    for (const q of p.estela) { q.x -= e.v * u * dt * 0.8; c.globalAlpha = q.t / 0.6; estrella4(c, q.x, q.y, 2.2 + q.t * 3, t * 3); c.fill(); }
    c.globalAlpha = 1;
  }
  // (jugo, tanda 10) la estela del combo: una cinta detrás del lobo, lavanda con ×2, oro con ×3 y de colores de aurora con ×4
  if (!quieto && !minimo && dt > 0) {
    if (!fin && e.combo >= 2) p.cinta.push({ x: x0 - u * 0.75, y: sy(yL + 0.68), t: 0.32, combo: e.combo });
    for (const q of p.cinta) q.x -= e.v * u * dt;
    p.cinta = p.cinta.filter((q) => (q.t -= dt) > 0);
    c.lineCap = 'round';
    for (let i = 1; i < p.cinta.length; i++) {
      const a = p.cinta[i - 1], b = p.cinta[i], k = b.t / 0.32;
      c.strokeStyle = b.combo >= 4 ? `hsla(${(t * 140 + i * 14) % 360}, 85%, 70%, ${0.75 * k})` : b.combo === 3 ? `rgba(242, 194, 48, ${0.7 * k})` : `rgba(160, 140, 255, ${0.65 * k})`;
      c.lineWidth = 2 + k * u * 0.22;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
  }
  // (jugo, tanda 9) el doble salto deja detrás dos o tres copias del lobo que se desvanecen, en abanico
  if (!quieto && !minimo && !fin && dt > 0 && enAire && t - p.tDoble < 0.36 && (p.tEco = (p.tEco || 0) + dt) > 0.05) { p.tEco = 0; p.ecos.push({ x: x0, y: sy(yL), vy: e.vy, t: 0.3 }); }
  p.ecos = p.ecos.filter((q) => (q.t -= dt) > 0);
  for (const q of p.ecos) {
    q.x -= e.v * u * dt * 0.9;
    c.save(); c.globalAlpha = (q.t / 0.3) * 0.32; c.translate(q.x, q.y); c.scale(u, -u);
    lobo(c, { saltos: 1, tropiezo: 0, vy: q.vy, agachado: 0 }, p.zancada, { claro: '#C9BCFF', sombra: '#8C78FF' });
    c.restore();
  }
  c.save();
  c.translate(x0, sy(yL)); c.scale(u * forma.sx, -u * forma.sy);
  if (e.inmune > 0 && e.tropiezo === 0 && !quieto && !fin) c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 24);
  lobo(c, aulla ? { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 } : e, aulla ? 0 : p.zancada, skin, vida);
  c.restore();
  // (el aullido: tres ondas que salen del hocico hacia la luna)
  if (aulla && !quieto) {
    const hx = x0 + u * 0.95, hy = sy(yL + 1.75);
    c.strokeStyle = TIZA; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const k = ((t - p.tFin) * 0.8 - i * 0.28) % 1.4;
      if (k < 0 || k > 1) continue;
      c.globalAlpha = (1 - k) * 0.75;
      c.beginPath(); c.arc(hx, hy, 8 + k * 34, -1.35, -0.35); c.stroke();
    }
    c.globalAlpha = 1;
  }
  // (el vaho: de noche o en la nieve, una nubecilla del hocico cada segundo y pico)
  if (!quieto && (noche || nevado) && !fin) {
    p.tVaho += dt;
    if (p.tVaho > 1.5) { p.tVaho = 0; p.vaho.push({ x: x0 + u * 1.42, y: sy(e.y + 0.94), t: 0.9 }); }
  }
  p.vaho = p.vaho.filter((q) => (q.t -= dt) > 0);
  for (const q of p.vaho) {
    q.x -= e.v * u * dt * 0.35; q.y -= 9 * dt;
    const k = 1 - q.t / 0.9;
    c.fillStyle = `rgba(241, 240, 246, ${0.2 * (1 - k)})`;
    c.beginPath(); c.arc(q.x, q.y, 3 + k * 8, 0, 6.3); c.fill();
  }
  // (jugo, tanda 10) de noche, a ratos, unas luciérnagas acompañan al lobo unos segundos
  if (noche && !quieto && !minimo && !fin && p.t0 != null) {
    const ciclo = (t - p.t0 - 9) % 22;
    if (t - p.t0 > 9 && ciclo < 6.5) {
      const fade = Math.min(1, ciclo / 0.8, (6.5 - ciclo) / 0.8);
      for (let i = 0; i < 4; i++) {
        const fx = x0 - u * 0.2 + Math.cos(t * 1.25 + i * 1.6) * u * (1.2 + i * 0.25), fy = sy(e.y + 1.05) + Math.sin(t * 1.7 + i * 2.1) * u * 0.55;
        const a = fade * (0.55 + 0.45 * Math.sin(t * 6 + i * 1.9));
        const luz = c.createRadialGradient(fx, fy, 0, fx, fy, 8);
        luz.addColorStop(0, `rgba(214, 255, 150, ${0.9 * a})`); luz.addColorStop(1, 'rgba(214, 255, 150, 0)');
        c.fillStyle = luz; c.fillRect(fx - 8, fy - 8, 16, 16);
      }
    }
  }
  // (tras un tropiezo, tres estrellitas le dan vueltas a la cabeza)
  if (!quieto && p.tTropiezo != null && t - p.tTropiezo < 0.9 && !fin) {
    const k = (t - p.tTropiezo) / 0.9;
    c.fillStyle = ORO; c.globalAlpha = 1 - k * k;
    for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.09; estrella4(c, x0 + u * 0.85 + Math.cos(a) * u * 0.5, sy(e.y + 1.7) + Math.sin(a) * u * 0.16, 3.4, a); c.fill(); }
    c.globalAlpha = 1;
  }
  // (tanda 1) el escudo: un aro dorado alrededor mientras le quede alguno, con un destello que lo recorre
  if (e.escudos > 0 && !fin) {
    c.globalAlpha = quieto ? 0.7 : 0.55 + 0.25 * Math.sin(t * 4);
    c.strokeStyle = ORO; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(x0, sy(e.y + 0.75), u * 1.25, u * 1.05, 0, 0, 6.3); c.stroke();
    if (!quieto) { const a = t * 2.4; c.globalAlpha = 1; c.fillStyle = '#FFF3C4'; estrella4(c, x0 + Math.cos(a) * u * 1.25, sy(e.y + 0.75) + Math.sin(a) * u * 1.05, 4, a); c.fill(); }
  }
  c.globalAlpha = 1;
  // (las estrellas cogidas vuelan al marcador, en arco y con su estela)
  if (meta) {
    p.volando = p.volando.filter((q) => (q.k += dt / 0.55) < 1);
    c.fillStyle = ORO;
    for (const q of p.volando) {
      for (let j = 0; j < 3; j++) {
        const k = Math.max(0, q.k - j * 0.07), s = k * k * (3 - 2 * k);
        const bx = (1 - s) * (1 - s) * q.x + 2 * (1 - s) * s * ((q.x + meta.x) / 2) + s * s * meta.x;
        const by = (1 - s) * (1 - s) * q.y + 2 * (1 - s) * s * (Math.min(q.y, meta.y) - 50) + s * s * meta.y;
        c.globalAlpha = (1 - j * 0.33) * (1 - q.k * 0.3);
        estrella4(c, bx, by, (7 - j * 1.6) * (1 - q.k * 0.45), q.k * 9); c.fill();
      }
    }
    c.globalAlpha = 1;
  } else p.volando.length = 0;

  // ---------- Lo que pasa por delante: hierbas altas y rocas oscuras, muy cerca, que dan fondo a la escena ----------
  if (h - suelo > 150 && !ligero) {
    const correD = (e.x * u * 1.55) % 1300, baseD = h + 6;
    c.fillStyle = DELANTE[paisaje] || DELANTE[0]; c.strokeStyle = c.fillStyle; c.globalAlpha = nevado ? 0.7 : 0.88; c.lineCap = 'round';
    for (const d of p.delante) for (let k = 0; k * 1300 - correD + d.x < w + 80; k++) {
      const dx = k * 1300 - correD + d.x;
      if (dx < -80) continue;
      if (d.roca) { c.beginPath(); c.moveTo(dx - 44 * d.s, baseD); c.quadraticCurveTo(dx - 30 * d.s, baseD - 52 * d.s, dx + 4 * d.s, baseD - 46 * d.s); c.quadraticCurveTo(dx + 40 * d.s, baseD - 38 * d.s, dx + 50 * d.s, baseD); c.closePath(); c.fill(); }
      else {
        const mece = quieto ? 0 : Math.sin(t * 1.4 + d.f) * 5 - Math.min(8, e.v * 0.5);
        c.lineWidth = 4 * d.s; c.beginPath();
        for (let n = -2; n <= 2; n++) { c.moveTo(dx + n * 7 * d.s, baseD); c.quadraticCurveTo(dx + n * 9 * d.s + mece * 0.4, baseD - 34 * d.s, dx + n * 15 * d.s + mece, baseD - (58 - Math.abs(n) * 9) * d.s); }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  // (top, tanda 2) mientras dura un potenciador: con el imán, un aro rosa que late alrededor del lobo; con la luna llena,
  // la escena se tiñe de azul
  if (e.luna > 0) { c.fillStyle = `rgba(120, 150, 255, ${0.1 * Math.min(1, e.luna)})`; c.fillRect(-12, -12, w + 24, h + 24); }
  if (e.iman > 0) {
    c.strokeStyle = '#FF9BC2'; c.lineWidth = 2; c.globalAlpha = Math.min(1, e.iman) * (quieto ? 0.6 : 0.45 + 0.25 * Math.sin(t * 8));
    c.beginPath(); c.arc(x0 + u * 0.2, sy(e.y + 0.7), u * (1.5 + (quieto ? 0 : (t * 1.8) % 1) * 0.8), 0, 6.3); c.stroke();
    c.globalAlpha = 1;
  }
  // (top, tanda 1) los textos que suben y se van
  if (p.textos.length) {
    p.textos = p.textos.filter((q) => (q.t -= Math.max(dt, quieto ? 0.05 : 0)) > 0);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const q of p.textos) {
      const k = 1 - q.t / q.t0;
      c.globalAlpha = Math.min(1, (q.t / q.t0) * 2.5);
      c.font = `800 ${q.tam || (q.grande ? 17 : 15)}px system-ui, sans-serif`;
      c.strokeStyle = 'rgba(11, 7, 38, .75)'; c.lineWidth = 4;
      const ty = q.y - (quieto ? 0 : k * 34);
      c.strokeText(q.txt, q.x, ty); c.fillStyle = q.color || (q.grande ? TIZA : ORO); c.fillText(q.txt, q.x, ty);
    }
    c.globalAlpha = 1;
  }
  // (top, tanda 1) el aviso de lo que viene y aún no se ve: el monte (doble salto) o la rama (agacharse), en el borde derecho
  const aviso = fin ? null : avisoDe(e.obstaculos, e.x + (w - x0) / u);
  if (aviso) {
    const ay = aviso.tipo === 'monte' ? sy(1.7) : sy(0.75), ax = w - 26, late = quieto ? 1 : 0.85 + 0.15 * Math.sin(t * 9);
    c.globalAlpha = 0.35 + 0.65 * aviso.cerca;
    c.fillStyle = 'rgba(11, 7, 38, .55)'; c.beginPath(); c.arc(ax, ay, 17 * late, 0, 6.3); c.fill();
    c.strokeStyle = aviso.tipo === 'monte' ? ORO : TIZA; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    // (monte: dos flechas hacia arriba; rama: una hacia abajo bajo una raya)
    if (aviso.tipo === 'monte') for (const d of [3, -5]) { c.moveTo(ax - 6, ay + d + 4); c.lineTo(ax, ay + d - 2); c.lineTo(ax + 6, ay + d + 4); }
    else { c.moveTo(ax - 7, ay - 6); c.lineTo(ax + 7, ay - 6); c.moveTo(ax - 5, ay); c.lineTo(ax, ay + 5); c.lineTo(ax + 5, ay); }
    c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();
  // (jugo, tanda 10) los bordes de la pantalla se encienden con la racha (lavanda, oro, aurora) y se apagan al tropezar
  const bordeObj = fin || e.calma ? 0 : Math.min(1, (e.combo - 1) / 3 * 0.75 + impetu(e.racha) * 0.25);
  p.borde = p.borde == null || quieto ? bordeObj : p.borde + (bordeObj - p.borde) * Math.min(1, dt * (bordeObj < p.borde ? 6 : 1.5));
  if (p.borde > 0.02 && !minimo) {
    const col = e.combo >= 4 ? '111, 211, 168' : e.combo === 3 ? '242, 194, 48' : '160, 140, 255';
    const vi = c.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.42, w / 2, h * 0.48, Math.hypot(w, h) * 0.62);
    vi.addColorStop(0, `rgba(${col}, 0)`); vi.addColorStop(1, `rgba(${col}, ${0.3 * p.borde})`);
    c.fillStyle = vi; c.fillRect(0, 0, w, h);
  }
  // (jugo, tanda 9) el destello del golpe: un instante de luz sobre toda la escena
  if (!quieto && t - p.tDestello < 0.14) { c.fillStyle = `rgba(255, 246, 214, ${0.24 * (1 - (t - p.tDestello) / 0.14)})`; c.fillRect(0, 0, w, h); }
  // (travesia-bella) los diez últimos segundos: alrededor de la cuenta, un marco que se vacía y late con cada segundo
  if (reloj && Number.isFinite(quedan) && quedan > 0 && quedan <= 10 && !fin) {
    const late = quieto ? 0 : Math.max(0, 1 - (1 - (quedan % 1)) * 5);
    const W = reloj.w + 28, H = reloj.h + 12, R = 20, X = reloj.x - W / 2, Y = Math.max(3, reloj.y - H / 2);
    const largo = 2 * (W + H) - 8 * R + 2 * Math.PI * R;
    c.lineCap = 'round'; c.lineWidth = 3.5;
    c.strokeStyle = 'rgba(241, 240, 246, .16)'; c.beginPath(); c.roundRect(X, Y, W, H, R); c.stroke();
    c.strokeStyle = quedan <= 3 ? ORO : TIZA; c.lineWidth = 3.5 + late * 2;
    c.setLineDash([largo * (quedan / 10), largo]);
    c.beginPath(); c.roundRect(X, Y, W, H, R); c.stroke();
    c.setLineDash([]);
  }
  return { u, suelo, x0 };
}

// (tanda 3) Un lobo suelto, parado en mitad de la zancada, para elegirlo en «Tu travesía»
export function pintarLobo(c, { w, h, skin = null, fase = 0.9 }) {
  sinRadiosNegativos(c);
  c.clearRect(0, 0, w, h);
  const u = Math.min(w / 3.2, h / 1.75);
  c.save(); c.translate(w * 0.53, h * 0.94); c.scale(u, -u);
  lobo(c, { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 }, fase, skin);
  c.restore();
}

// (remate, tanda 7) «La vuelta a casa»: al acabar la sesión, el lobo vuelve a su guarida bajo el cielo de esa hora.
// k: de 0 (sale de la izquierda) a 1 (ya ha llegado y se sienta). Escena fija salvo el lobo; sin texto (lo pone la tarjeta)
export function pintarVuelta(c, { w, h, k = 1, t = 0, fase = 'noche', paisaje = 0, skin = null }) {
  sinRadiosNegativos(c);
  const cielo = CIELOS[fase] || CIELOS.noche, deDia = fase === 'dia';
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, cielo[0]); g.addColorStop(0.6, cielo[1]); g.addColorStop(1, cielo[2]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // estrellas y luna (de noche), o un sol bajo (al alba y al ocaso)
  if (!deDia) {
    for (let i = 0; i < 26; i++) {
      const az = (k2) => { const v = Math.sin(i * 12.9898 + k2 * 78.233) * 43758.5453; return v - Math.floor(v); };
      const sx = az(1) * w, sy = az(2) * h * 0.55;
      c.globalAlpha = fase === 'noche' ? 0.35 + 0.5 * az(3) : 0.25; c.fillStyle = TIZA;
      c.fillRect(Math.round(sx), Math.round(sy), 1.5, 1.5);
    }
    c.globalAlpha = 1;
  }
  const lx = w * 0.78, ly = h * 0.22, lr = Math.max(8, h * 0.08);
  const halo = c.createRadialGradient(lx, ly, lr * 0.6, lx, ly, lr * 3);
  halo.addColorStop(0, deDia ? 'rgba(255,255,255,0.35)' : 'rgba(241,240,246,0.28)'); halo.addColorStop(1, 'rgba(241,240,246,0)');
  c.fillStyle = halo; c.fillRect(lx - lr * 3, ly - lr * 3, lr * 6, lr * 6);
  c.fillStyle = fase === 'noche' ? TIZA : fase === 'dia' ? '#FFF6D6' : '#FFD7A8';
  c.beginPath(); c.arc(lx, ly, lr, 0, Math.PI * 2); c.fill();
  // dos cordilleras lejanas y la loma de la guarida
  const suelo = h * 0.8;
  const capa = (alto, color, fase0) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, suelo - alto * (0.55 + 0.25 * Math.sin(x / w * 5 + fase0) + 0.2 * Math.sin(x / w * 13 + fase0 * 2)));
    c.lineTo(w, h); c.closePath(); c.fill();
  };
  capa(h * 0.32, deDia ? 'rgba(80,96,190,0.55)' : 'rgba(84,56,216,0.35)', 1.3);
  capa(h * 0.2, deDia ? 'rgba(52,64,150,0.75)' : 'rgba(30,21,72,0.85)', 4.1);
  const loma = DELANTE[paisaje] || DELANTE[0];
  const gx = w * 0.7, gr = h * 0.17;   // la guarida: un hueco en la loma, con luz cálida dentro
  c.fillStyle = loma; c.beginPath(); c.moveTo(0, suelo);
  c.lineTo(w * 0.45, suelo); c.quadraticCurveTo(w * 0.62, suelo - h * 0.34, w * 0.86, suelo - h * 0.3); c.quadraticCurveTo(w * 0.97, suelo - h * 0.26, w, suelo - h * 0.18);
  c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
  const luz = c.createRadialGradient(gx, suelo, gr * 0.2, gx, suelo, gr * 1.9);
  luz.addColorStop(0, 'rgba(242,194,48,0.45)'); luz.addColorStop(1, 'rgba(242,194,48,0)');
  c.fillStyle = luz; c.fillRect(gx - gr * 2, suelo - gr * 2, gr * 4, gr * 2.4);
  c.fillStyle = '#2A1606'; c.beginPath(); c.ellipse(gx, suelo, gr * 0.62, gr * 0.78, 0, Math.PI, 0); c.fill();
  const dentro = c.createRadialGradient(gx, suelo, 1, gx, suelo, gr * 0.7);
  dentro.addColorStop(0, 'rgba(255,214,120,0.9)'); dentro.addColorStop(1, 'rgba(242,150,48,0.15)');
  c.fillStyle = dentro; c.beginPath(); c.ellipse(gx, suelo, gr * 0.5, gr * 0.64, 0, Math.PI, 0); c.fill();
  // el suelo y el sendero hasta la guarida
  c.fillStyle = loma; c.fillRect(0, suelo, w, h - suelo);
  c.strokeStyle = 'rgba(241,240,246,0.16)'; c.lineWidth = 2; c.setLineDash([5, 7]);
  c.beginPath(); c.moveTo(0, suelo + 3); c.lineTo(gx - gr * 0.6, suelo + 3); c.stroke(); c.setLineDash([]);
  // el lobo: camina hasta la puerta y se para (las patas quietas cuando llega)
  const u = h * 0.14, llega = Math.min(1, Math.max(0, k));
  const px = -u * 1.5 + (gx - gr * 0.75 - u * 1.1 + u * 1.5) * (1 - (1 - llega) * (1 - llega));
  c.save(); c.translate(px, suelo); c.scale(u, -u);
  lobo(c, { saltos: 0, tropiezo: 0, vy: 0, agachado: 0 }, llega >= 1 ? 0.9 : t * 9, skin);
  c.restore();
}
