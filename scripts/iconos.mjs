// Los iconos de las dos apps (v0.297): el lobo de FBE delante de la luna. Un solo dibujo, hecho con codigo, del que salen
// el icono del movil (iPhone y Android), los atajos, el de la pestana del navegador y el emblema de la pantalla de carga
// (scripts/portada.mjs lleva el suyo, mas ligero, con las mismas medidas). El dibujo del lobo no se toca: todo va por
// debajo, por encima o recortado por el (web/src/ui/lobo-trazo.js).
//
//   node scripts/iconos.mjs            vuelve a hacer todos los archivos de web/iconos/ (necesita el navegador de las pruebas)
//
// Los PNG se pintan a 2048 px y se encogen por mitades (asi el grano y los filos se promedian). Salen sin comprimir a
// fondo: despues hay que pasarlos por un optimizador sin perdida (los de la v0.297, con Pillow: Image.save(optimize=True)).
// La lista numerada de lo que lleva (las cien mejoras) esta en el doc del proyecto «claude/logo-definitivo-100.md»;
// los numeros entre parentesis de los comentarios son los de esa lista.
import { LOBO_D } from '../web/src/ui/lobo-trazo.js';

const SUBS = LOBO_D.split(/(?=M)/).filter(Boolean).map((d) => `${d.trim()}Z`);
// las partes del dibujo: 0 la silueta; 1 la mascara oscura (cejas, orejas, contorno de la cara); 2 y 3 los mechones de
// dentro de las orejas; 4 la marca de la frente; 5 y 6 las rendijas del lagrimal; 7 el puente del hocico; 8 y 9 las
// mejillas; 10 y 11 los lados del hocico; 12 la nariz; 13 y 14 las comisuras; 15 y 16 los huecos entre dientes; 17 la
// boca; 18 el labio de abajo
const EJE = 627.5;                      // (2) el eje de la cara, en las medidas del dibujo
const CIRCUNCENTRO = 584;               // (3) el centro del circulo que toca las dos orejas y la barbilla: cae a la altura de los ojos
const CIRCUNRADIO = 582;
const CUENCA = [{ c: [487.5, 585.5], r: 17.5, nariz: 1 }, { c: [767.5, 585.5], r: 17.5, nariz: -1 }];
const LUZ = [0.5, 0.866];               // (73) una sola luz, de arriba a la izquierda: hacia aqui caen todas las sombras

// --- color: las mezclas se hacen en OKLab, para que el degradado no se ensucie por el medio (11)
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const aLab = (h) => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const aHex = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return `#${[4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255).toString(16).padStart(2, '0')).join('')}`; };
export const mezcla = (a, b, t) => { const A = aLab(a), B = aLab(b); return aHex(A.map((v, i) => v + (B[i] - v) * t)); };
// paradas de un degradado, con pasos intermedios mezclados en OKLab
const paradas = (cs, pasos = 4) => { const o = []; for (let i = 0; i < cs.length - 1; i++) { const [p0, c0] = cs[i], [p1, c1] = cs[i + 1]; for (let j = 0; j < pasos; j++) { const t = j / pasos; o.push(`<stop offset="${(p0 + (p1 - p0) * t).toFixed(4)}" stop-color="${mezcla(c0, c1, t)}"/>`); } } const [pf, cf] = cs[cs.length - 1]; o.push(`<stop offset="${pf}" stop-color="${cf}"/>`); return o.join(''); };
export const luminancia = (h) => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// --- los dos temas: todo sale de la escala de la marca (morado 50-950) y de la del oro; ninguna sombra es negra (77)
const TEMAS = {
  equipo: {
    fondo: [[0, '#9882FF'], [0.34, '#7052F2'], [0.68, '#4B2DCA'], [1, '#2C1990']],
    luz: '#C2A8FF', vin: '#1A0A5E',
    disco: ['#34209C', '#26157C', '#190E58'], mar: '#130945', discoLuz: '#5540D0',
    aro: '#E6DEFF', creciente: ['#FFFFFF', '#D9D0FF'], halo: '#BCAAFF', haloLuz: '#F0E2FF', rebote: '#8E7CFF',
    sombra: '#10073A',
    oscuro: ['#2F1C9A', '#1D0F6C', '#27168A', '#3A25AE'], mejilla: '#3B26B0', boca: ['#12062E', '#230B45'], nariz: '#0E0630', labio: ['#24137C', '#34209E'],
    blanco: ['#FFFFFF', '#F4F1FF', '#DFD8FF'], lila: '#B7ABF8', canto: '#6B52D6', oreja: '#CFC6FF',
  },
  esencial: {
    fondo: [[0, '#42329F'], [0.38, '#281C6E'], [0.72, '#150D40'], [1, '#090520']],
    luz: '#7F86FF', vin: '#04020F',
    disco: ['#17123F', '#0E0A2C', '#07051A'], mar: '#05030F', discoLuz: '#2A2A74',
    aro: '#F1F4FF', creciente: ['#FFFFFF', '#C9D3FF'], halo: '#AEBEFF', haloLuz: '#EEF2FF', rebote: '#7686F2',
    sombra: '#03020C',
    oscuro: ['#1B1456', '#0D0834', '#130C44', '#22186A'], mejilla: '#221A6C', boca: ['#06031A', '#150A30'], nariz: '#05020F', labio: ['#110B40', '#1D1560'],
    blanco: ['#FFFFFF', '#F2F3FF', '#D6D9FB'], lila: '#A9B0EE', canto: '#5A5FC0', oreja: '#C3C9F7',
  },
};
// el oro de los ojos: de la escala del oro de la app, un punto mas vivo para que aguante sobre el morado (65)
const ORO = { luz: '#FFF8DC', claro: '#FFE08A', medio: '#F4B93A', hondo: '#C98512', borde: '#7A4A06', pupila: '#160B02', halo: '#FFBE3D' };

// la composicion: 'dentro' (el lobo entero dentro de la luna, con aire) | 'orejas' (las orejas rompen el aro)
const COMP = {
  dentro: { Ym: CIRCUNCENTRO, Rm: CIRCUNRADIO * 1.085, R: 420, CY: 512 },
  orejas: { Ym: 634, Rm: 572, R: 396, CY: 524 },
};
// los dibujos de los atajos (rejilla de 24)
export const GLIFOS = {
  sesion: 'M8.5 5.6v12.8l10.6-6.4z',
  checkin: 'M9 3.6h6a1 1 0 0 1 1 1V6H8V4.6a1 1 0 0 1 1-1zM8 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1M9 13.6l2.2 2.2 4.3-4.6',
  mensajes: 'M5 6.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6.4L7 19.2v-3.7a2 2 0 0 1-2-2z',
  revisar: 'M4 8.2a2 2 0 0 1 2-2h7.6a2 2 0 0 1 2 2v7.6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM15.6 10.6l4.4-2.7v8.2l-4.4-2.7',
  semana: 'M5 7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM5 10.2h14M9 3.4v3.2M15 3.4v3.2',
  progreso: 'M4.6 15.4l4.9-4.9 3.4 3.4 6-6M15.2 7.6h3.9v3.9M4.6 19.6h14.8',
};
const f = (x, n = 1) => Number(x).toFixed(n);
let cuenta = 0;

// tema: 'equipo' | 'esencial'. talla: 'grande' | 'pequena' (60 px o menos) | 'mini' (32 px o menos: la cabeza sola).
// comp: la composicion. zona: 1 (iPhone, a sangre) o la parte del lienzo que ocupa todo (Android: 0.76). sinFondo: solo el
// emblema (la pantalla de carga). plano: un solo color. quita: lista de mejoras que se apagan (para comparar).
export function icono({ tema = 'equipo', talla = 'grande', comp = 'dentro', zona = 1, sinFondo = false, plano = false, quita = [], tono = null, glifo = null } = {}) {
  const k = `q${++cuenta}`;   // (cada dibujo, con sus propios nombres: se pueden poner varios en una misma pagina)
  const T = { ...TEMAS[tema], ...(tono || {}) };
  const no = (x) => quita.includes(x);
  const peq = talla === 'pequena', mini = talla === 'mini';
  const chico = peq || mini;
  const C0 = COMP[comp];
  // (83) en pequeno el lobo llena mas; (84) en mini, la cabeza sola y a sangre
  const R = (mini ? 520 : C0.R * (peq ? 1.045 : 1)) * zona;
  const s = mini ? (1024 * 0.88) / 1092 : R / C0.Rm;
  const cx = 512, cy = mini ? 512 : 512 + (C0.CY - 512) * zona;
  const Ym = mini ? 628 : C0.Ym;
  const tr = `translate(${f(cx - EJE * s, 3)} ${f(cy - Ym * s, 3)}) scale(${f(s, 5)})`;
  const lobo = `<path transform="${tr}" fill-rule="evenodd" d="${LOBO_D}"/>`;
  if (plano) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><g fill="#fff">${lobo}</g></svg>`;
  const u = (n) => n * zona;                              // una medida del lienzo, encogida con la zona
  const e = 1 / s;                                        // un pixel del lienzo, en medidas del dibujo
  const C = `cx="${cx}" cy="${f(cy)}" r="${f(R)}"`;
  const [lx, ly] = LUZ;
  const cre = R * 0.062;                                  // (25) lo que abre el creciente
  const canto = u(peq ? 0 : 5.5);                         // (86) en pequeno, sin canto
  const destello = (x, y, r) => `M${x} ${y - r}L${x + r * 0.14} ${y - r * 0.14}L${x + r} ${y}L${x + r * 0.14} ${y + r * 0.14}L${x} ${y + r}L${x - r * 0.14} ${y + r * 0.14}L${x - r} ${y}L${x - r * 0.14} ${y - r * 0.14}Z`;
  const oscuras = [1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  const defs = `
<linearGradient id="${k}f" x1=".1" y1="0" x2=".9" y2="1">${paradas(T.fondo)}</linearGradient>
<radialGradient id="${k}fl" gradientUnits="userSpaceOnUse" cx="${f(cx - R * 0.28)}" cy="${f(cy - R * 0.34)}" r="${f(R * 1.7)}"><stop offset="0" stop-color="${T.luz}" stop-opacity=".42"/><stop offset=".5" stop-color="${T.luz}" stop-opacity=".14"/><stop offset="1" stop-color="${T.luz}" stop-opacity="0"/></radialGradient>
<radialGradient id="${k}fv" cx=".42" cy=".4" r=".86"><stop offset=".55" stop-color="${T.vin}" stop-opacity="0"/><stop offset="1" stop-color="${T.vin}" stop-opacity=".34"/></radialGradient>
<radialGradient id="${k}fv2" cx=".98" cy="1" r=".7"><stop offset="0" stop-color="${T.vin}" stop-opacity=".55"/><stop offset="1" stop-color="${T.vin}" stop-opacity="0"/></radialGradient>
<radialGradient id="${k}d" gradientUnits="userSpaceOnUse" cx="${f(cx + R * 0.2)}" cy="${f(cy + R * 0.26)}" r="${f(R * 1.25)}">${paradas([[0, T.disco[0]], [0.5, T.disco[1]], [1, T.disco[2]]])}</radialGradient>
<radialGradient id="${k}dl" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}"><stop offset=".72" stop-color="${T.discoLuz}" stop-opacity="0"/><stop offset=".93" stop-color="${T.discoLuz}" stop-opacity=".3"/><stop offset="1" stop-color="${T.discoLuz}" stop-opacity=".62"/></radialGradient>
<linearGradient id="${k}cr" gradientUnits="userSpaceOnUse" x1="${f(cx - R * 0.72)}" y1="${f(cy - R * 0.72)}" x2="${f(cx + R * 0.5)}" y2="${f(cy + R * 0.72)}"><stop offset="0" stop-color="${T.creciente[0]}"/><stop offset=".5" stop-color="${T.creciente[1]}"/><stop offset="1" stop-color="${T.creciente[1]}" stop-opacity=".7"/></linearGradient>
<linearGradient id="${k}ah" gradientUnits="userSpaceOnUse" x1="${f(cx - R * 0.7)}" y1="${f(cy - R * 0.7)}" x2="${f(cx + R * 0.7)}" y2="${f(cy + R * 0.7)}"><stop offset="0" stop-color="${T.haloLuz}" stop-opacity="1"/><stop offset=".5" stop-color="${T.halo}" stop-opacity=".55"/><stop offset="1" stop-color="${T.rebote}" stop-opacity=".2"/></linearGradient>
<linearGradient id="${k}ar" gradientUnits="userSpaceOnUse" x1="${f(cx - R * 0.7)}" y1="${f(cy - R * 0.7)}" x2="${f(cx + R * 0.7)}" y2="${f(cy + R * 0.7)}"><stop offset="0" stop-color="${T.aro}" stop-opacity=".95"/><stop offset=".6" stop-color="${T.aro}" stop-opacity=".5"/><stop offset="1" stop-color="${T.rebote}" stop-opacity=".62"/></linearGradient>
<mask id="${k}mc" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><circle ${C} fill="#fff"/><circle cx="${f(cx + cre * lx)}" cy="${f(cy + cre * ly)}" r="${f(R * 0.994)}" fill="#000" filter="url(#${k}b2)"/></mask>
<mask id="${k}mc2" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><circle ${C} fill="#fff"/><circle cx="${f(cx + cre * 2.3 * lx)}" cy="${f(cy + cre * 2.3 * ly)}" r="${f(R * 0.985)}" fill="#000" filter="url(#${k}b14)"/></mask>
<radialGradient id="${k}fu"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="${T.haloLuz}" stop-opacity=".18"/><stop offset="1" stop-color="${T.haloLuz}" stop-opacity="0"/></radialGradient>
<clipPath id="${k}cl"><circle ${C}/></clipPath>
<clipPath id="${k}cw"><path transform="${tr}" clip-rule="evenodd" d="${LOBO_D}"/></clipPath>
<clipPath id="${k}cwu"><path clip-rule="evenodd" d="${LOBO_D}"/></clipPath>
<clipPath id="${k}co">${oscuras.map((i) => `<path d="${SUBS[i]}"/>`).join('')}</clipPath>
<clipPath id="${k}cs"><path d="${SUBS[0]}"/></clipPath>
<linearGradient id="${k}o1" gradientUnits="userSpaceOnUse" x1="0" y1="134" x2="0" y2="1096"><stop offset="0" stop-color="${T.oscuro[0]}"/><stop offset=".2" stop-color="${T.oscuro[1]}"/><stop offset=".46" stop-color="${T.oscuro[2]}"/><stop offset="1" stop-color="${T.oscuro[3]}"/></linearGradient>
<linearGradient id="${k}o4" gradientUnits="userSpaceOnUse" x1="0" y1="339" x2="0" y2="591"><stop offset="0" stop-color="${T.oscuro[3]}"/><stop offset="1" stop-color="${T.oscuro[1]}"/></linearGradient>
<linearGradient id="${k}o8" gradientUnits="userSpaceOnUse" x1="0" y1="623" x2="0" y2="844"><stop offset="0" stop-color="${T.oscuro[2]}"/><stop offset="1" stop-color="${T.mejilla}"/></linearGradient>
<linearGradient id="${k}ob" gradientUnits="userSpaceOnUse" x1="0" y1="836" x2="0" y2="940"><stop offset="0" stop-color="${T.boca[0]}"/><stop offset="1" stop-color="${T.boca[1]}"/></linearGradient>
<linearGradient id="${k}ol" gradientUnits="userSpaceOnUse" x1="0" y1="900" x2="0" y2="1017"><stop offset="0" stop-color="${T.labio[0]}"/><stop offset="1" stop-color="${T.labio[1]}"/></linearGradient>
<linearGradient id="${k}w" gradientUnits="userSpaceOnUse" x1="${f(cx - R * 0.6)}" y1="${f(cy - R * 0.95)}" x2="${f(cx + R * 0.55)}" y2="${f(cy + R)}">${paradas([[0, T.blanco[0]], [0.45, T.blanco[1]], [1, T.blanco[2]]])}</linearGradient>
<radialGradient id="${k}wv" gradientUnits="userSpaceOnUse" cx="${EJE - 40}" cy="520" r="640"><stop offset=".5" stop-color="${T.lila}" stop-opacity="0"/><stop offset=".82" stop-color="${T.lila}" stop-opacity=".16"/><stop offset="1" stop-color="${T.lila}" stop-opacity=".38"/></radialGradient>
<linearGradient id="${k}wj" gradientUnits="userSpaceOnUse" x1="0" y1="930" x2="0" y2="1167"><stop offset="0" stop-color="${T.lila}" stop-opacity="0"/><stop offset="1" stop-color="${T.lila}" stop-opacity=".48"/></linearGradient>
<radialGradient id="${k}wh" gradientUnits="userSpaceOnUse" cx="${EJE - 14}" cy="752" r="92" gradientTransform="translate(0 ${752 * 0.34}) scale(1 .66)"><stop offset=".5" stop-color="${T.lila}" stop-opacity="0"/><stop offset="1" stop-color="${T.lila}" stop-opacity=".36"/></radialGradient>
${CUENCA.map((o, i) => `<radialGradient id="${k}ci${i}" gradientUnits="userSpaceOnUse" cx="${o.c[0] + 3.2}" cy="${o.c[1] + 4}" r="${o.r * 1.14}"><stop offset="0" stop-color="${ORO.luz}"/><stop offset=".3" stop-color="${ORO.claro}"/><stop offset=".62" stop-color="${ORO.medio}"/><stop offset=".88" stop-color="${ORO.hondo}"/><stop offset="1" stop-color="${ORO.borde}"/></radialGradient>
<linearGradient id="${k}cp${i}" gradientUnits="userSpaceOnUse" x1="${o.c[0] - o.nariz * 4}" y1="${o.c[1] - o.r}" x2="${o.c[0] + o.nariz * 3}" y2="${o.c[1] + o.r * 0.3}"><stop offset="0" stop-color="#4A2400" stop-opacity=".82"/><stop offset=".5" stop-color="#6E3802" stop-opacity=".3"/><stop offset="1" stop-color="#6E3802" stop-opacity="0"/></linearGradient>
<radialGradient id="${k}cn${i}" gradientUnits="userSpaceOnUse" cx="${o.c[0] + o.nariz * 1.2}" cy="${o.c[1] + 1.2}" r="6.6"><stop offset="0" stop-color="${ORO.pupila}"/><stop offset=".76" stop-color="#2A1503"/><stop offset="1" stop-color="#2A1503" stop-opacity="0"/></radialGradient>
<radialGradient id="${k}os${i}" gradientUnits="userSpaceOnUse" cx="${o.c[0]}" cy="${o.c[1] - 4}" r="78"><stop offset="0" stop-color="${T.canto}" stop-opacity=".34"/><stop offset=".6" stop-color="${T.canto}" stop-opacity=".12"/><stop offset="1" stop-color="${T.canto}" stop-opacity="0"/></radialGradient>
<radialGradient id="${k}oh${i}" gradientUnits="userSpaceOnUse" cx="${o.c[0]}" cy="${o.c[1]}" r="92"><stop offset="0" stop-color="${T.sombra}" stop-opacity=".66"/><stop offset=".55" stop-color="${T.sombra}" stop-opacity=".3"/><stop offset="1" stop-color="${T.sombra}" stop-opacity="0"/></radialGradient>
<linearGradient id="${k}or${i}" gradientUnits="userSpaceOnUse" x1="${i ? 741 : 513}" y1="580" x2="${i ? 701 : 553}" y2="604"><stop offset="0" stop-color="#C98512" stop-opacity=".9"/><stop offset=".55" stop-color="#7A4A06" stop-opacity=".55"/><stop offset="1" stop-color="#7A4A06" stop-opacity="0"/></linearGradient>`).join('\n')}
<mask id="${k}ma" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><g fill="#fff">${lobo}</g><g fill="#000" transform="translate(${f(canto * lx)} ${f(canto * ly)})">${lobo}</g></mask>
<mask id="${k}mb" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><g fill="#fff">${lobo}</g><g fill="#000" transform="translate(${f(-canto * lx * 0.9)} ${f(-canto * ly * 0.9)})">${lobo}</g></mask>
<filter id="${k}b1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f(u(1.1), 2)}"/></filter>
<filter id="${k}b2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f(u(chico ? 1.2 : 2.2), 2)}"/></filter>
<filter id="${k}b14" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(u(15), 2)}"/></filter>
<filter id="${k}h1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f(u(chico ? 5 : 7), 2)}"/></filter>
<filter id="${k}h2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${f(u(22), 2)}"/></filter>
<filter id="${k}h3" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="${f(u(58), 2)}"/></filter>
<filter id="${k}mr" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(u(15), 2)}"/></filter>
<filter id="${k}sc" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(u(chico ? 3 : 4), 2)}"/><feOffset dx="${f(u(7) * lx, 2)}" dy="${f(u(7) * ly, 2)}" result="d"/><feFlood flood-color="${T.sombra}" flood-opacity=".55"/><feComposite in2="d" operator="in"/></filter>
<filter id="${k}sa" x="-40%" y="-40%" width="180%" height="190%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(u(chico ? 14 : 24), 2)}"/><feOffset dx="${f(u(30) * lx, 2)}" dy="${f(u(30) * ly, 2)}" result="d"/><feFlood flood-color="${T.sombra}" flood-opacity=".5"/><feComposite in2="d" operator="in"/></filter>
<filter id="${k}si" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(5 * zona, 2)}"/><feOffset dx="${f(9 * lx, 2)}" dy="${f(9 * ly, 2)}" result="d"/><feFlood flood-color="${T.sombra}" flood-opacity=".72"/><feComposite in2="d" operator="in" result="s1"/><feGaussianBlur in="SourceAlpha" stdDeviation="${f(13 * zona, 2)}" result="d2"/><feFlood flood-color="${T.sombra}" flood-opacity=".4"/><feComposite in2="d2" operator="in" result="s2"/><feMerge><feMergeNode in="s2"/><feMergeNode in="s1"/></feMerge></filter>
<filter id="${k}ob0" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".5"/></filter>
<filter id="${k}ob1" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="${chico ? 5 : 3.2}"/></filter>
<filter id="${k}ob2" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${chico ? 15 : 11}"/></filter>
<filter id="${k}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .5 .5 .5 0 -.6"/></filter>
<filter id="${k}g2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="29"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 .1  .5 .5 .5 0 -.6"/></filter>
<linearGradient id="${k}gl" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="${T.vin}" stop-opacity="0"/><stop offset="1" stop-color="${T.vin}" stop-opacity=".16"/></linearGradient>
<linearGradient id="${k}br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;

  // ---------- el fondo
  const estrellas = sinFondo || chico || no('estrellas') ? '' : `<g fill="#fff">${[[262, 84, 2.2, 0.5], [790, 66, 2, 0.45], [78, 300, 2, 0.4], [950, 304, 1.8, 0.4], [88, 742, 1.8, 0.32], [224, 934, 1.6, 0.28]].map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}<path d="${destello(150, 166, 19)}" opacity=".95"/><path d="${destello(882, 150, 12.5)}" opacity=".8"/><path d="${destello(140, 872, 8.5)}" opacity=".5"/></g>`;
  const fondo = sinFondo ? '' : `<rect width="1024" height="1024" fill="url(#${k}f)"/>
${no('luzfondo') ? '' : `<rect width="1024" height="1024" fill="url(#${k}fl)"/>`}
${no('vineta') ? '' : `<rect width="1024" height="1024" fill="url(#${k}fv)"/><rect width="1024" height="1024" fill="url(#${k}fv2)"/>`}
${estrellas}`;

  // ---------- la luna
  const luna = mini ? '' : `
${chico ? '' : `<circle ${C} fill="none" stroke="url(#${k}ah)" stroke-width="${f(u(26))}" opacity=".5" filter="url(#${k}h3)"/>`}
<circle ${C} fill="none" stroke="url(#${k}ah)" stroke-width="${f(u(chico ? 18 : 14))}" opacity=".62" filter="url(#${k}h2)"/>
<circle ${C} fill="none" stroke="url(#${k}ah)" stroke-width="${f(u(chico ? 12 : 7))}" opacity=".85" filter="url(#${k}h1)"/>
${sinFondo && !no('corona') ? `<circle cx="${cx}" cy="${f(cy)}" r="${f(R + u(46))}" fill="none" stroke="url(#${k}ah)" stroke-width="${f(u(1.8))}" opacity=".34"/>` : ''}
${chico || no('fulgor') ? '' : `<circle cx="${f(cx - R * lx * 0.99)}" cy="${f(cy - R * ly * 0.99)}" r="${f(R * 0.34)}" fill="url(#${k}fu)"/>`}
<circle ${C} fill="url(#${k}d)"/>
${no('limbo') ? '' : `<circle ${C} fill="url(#${k}dl)" mask="url(#${k}mc2)" opacity=".8"/>`}
${chico || no('mares') ? '' : `<g clip-path="url(#${k}cl)" filter="url(#${k}mr)" fill="${T.mar}">${[[-0.62, 0.3, 0.22, 0.2, 0.42], [0.58, -0.5, 0.2, 0.15, 0.36], [0.68, 0.3, 0.14, 0.2, 0.34], [-0.3, 0.76, 0.2, 0.1, 0.3], [-0.5, -0.56, 0.12, 0.1, 0.22]].map(([x, y, rx, ry, o]) => `<ellipse cx="${f(cx + R * x)}" cy="${f(cy + R * y)}" rx="${f(R * rx)}" ry="${f(R * ry)}" opacity="${o}"/>`).join('')}</g>`}
${sinFondo || chico || no('grano') ? '' : `<g clip-path="url(#${k}cl)"><rect width="1024" height="1024" filter="url(#${k}g)" opacity=".1"/></g>`}
<circle cx="${cx}" cy="${f(cy)}" r="${f(R - u(chico ? 7 : 5))}" fill="none" stroke="${T.sombra}" stroke-width="${f(u(3))}" opacity=".3"/>
<circle ${C} fill="none" stroke="url(#${k}ar)" stroke-width="${f(u(chico ? 7 : 3.2))}"/>
<circle ${C} fill="url(#${k}cr)" mask="url(#${k}mc)"/>`;

  // ---------- el lobo
  const D = (i, relleno) => `<path d="${SUBS[i]}" fill="${relleno}"/>`;
  const manchas = `<g transform="${tr}">
${D(1, `url(#${k}o1)`)}${D(4, `url(#${k}o4)`)}${D(7, T.oscuro[2])}${D(8, `url(#${k}o8)`)}${D(9, `url(#${k}o8)`)}${D(10, `url(#${k}o8)`)}${D(11, `url(#${k}o8)`)}
${D(5, T.oscuro[1])}${D(6, T.oscuro[1])}${D(12, T.nariz)}${[13, 14, 15, 16, 17].map((i) => D(i, `url(#${k}ob)`)).join('')}${D(18, `url(#${k}ol)`)}
${CUENCA.map((o, i) => `<g clip-path="url(#${k}co)"><circle cx="${o.c[0]}" cy="${o.c[1]}" r="92" fill="url(#${k}oh${i})"/></g>`).join('')}
${chico || no('hundido') ? '' : `<g clip-path="url(#${k}co)"><g filter="url(#${k}si)"><path fill-rule="evenodd" d="${LOBO_D}"/></g></g>`}
${chico ? '' : `<ellipse cx="${EJE - 20}" cy="743" rx="22" ry="5.2" fill="#fff" opacity=".3" filter="url(#${k}ob0)" transform="rotate(-9 ${EJE - 20} 743)"/>`}
</g>`;
  const sombras = `${mini ? '' : `<g clip-path="url(#${k}cl)"><g filter="url(#${k}sa)"><path transform="${tr}" d="${SUBS[0]}"/></g></g><g filter="url(#${k}sa)" opacity=".4"><path transform="${tr}" d="${SUBS[0]}"/></g>`}
<g filter="url(#${k}sc)"><path transform="${tr}" d="${SUBS[0]}"/></g>`;
  const blanco = `<g fill="url(#${k}w)">${lobo}</g>
<g transform="${tr}" clip-path="url(#${k}cwu)">
${no('volumen') ? '' : `<rect x="100" y="60" width="1060" height="1140" fill="url(#${k}wv)"/><rect x="100" y="900" width="1060" height="300" fill="url(#${k}wj)"/>`}
${chico || no('hocico') ? '' : `<ellipse cx="${EJE}" cy="772" rx="84" ry="56" fill="url(#${k}wh)"/>`}
${chico || no('orejas') ? '' : `<path d="${SUBS[2]}" fill="${T.oreja}" opacity=".62"/><path d="${SUBS[3]}" fill="${T.oreja}" opacity=".62"/>`}
${CUENCA.map((o, i) => `<circle cx="${o.c[0]}" cy="${o.c[1] - 4}" r="78" fill="url(#${k}os${i})"/>`).join('')}
</g>
${canto ? `<g mask="url(#${k}mb)" filter="url(#${k}b1)"><g fill="${T.canto}" opacity=".4">${lobo}</g></g>
<g mask="url(#${k}ma)" filter="url(#${k}b1)"><g fill="#fff">${lobo}</g></g>` : ''}`;

  // ---------- los ojos, cada uno en su cuenca
  const ojos = `<g transform="${tr}">
<g clip-path="url(#${k}co)" filter="url(#${k}ob2)" opacity="${chico ? 1 : 0.9}">${CUENCA.map((o) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r * (chico ? 1.6 : 1.15)}" fill="${ORO.halo}"/>`).join('')}</g>
${chico ? '' : `<g clip-path="url(#${k}cwu)" filter="url(#${k}ob2)" opacity=".2">${CUENCA.map((o) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r * 1.1}" fill="${ORO.halo}"/>`).join('')}</g>`}
${chico || no('rendija') ? '' : `<path d="${SUBS[5]}" fill="url(#${k}or0)" opacity=".55"/><path d="${SUBS[6]}" fill="url(#${k}or1)" opacity=".55"/>`}
<g clip-path="url(#${k}cwu)">
${CUENCA.map((o) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r + 8}" fill="${ORO.halo}" opacity=".42" filter="url(#${k}ob1)"/>`).join('')}
${CUENCA.map((o, i) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${chico ? o.r * 1.12 : o.r}" fill="url(#${k}ci${i})"/>`).join('')}
${chico ? '' : CUENCA.map((o) => `<g stroke-linecap="round">${Array.from({ length: 36 }, (_, j) => { const a = (j / 36) * Math.PI * 2 + (j % 2 ? 0.05 : 0), r0 = 6.8 + (j % 3) * 0.7, r1 = o.r - 1.6 - (j % 4) * 0.5; const x = o.c[0] + o.nariz * 1.2, y = o.c[1] + 1.2; return `<line x1="${f(x + Math.cos(a) * r0, 2)}" y1="${f(y + Math.sin(a) * r0, 2)}" x2="${f(o.c[0] + Math.cos(a) * r1, 2)}" y2="${f(o.c[1] + Math.sin(a) * r1, 2)}" stroke="${j % 2 ? '#FFF0BE' : '#8E5406'}" stroke-width="${j % 2 ? 0.42 : 0.5}" opacity="${j % 2 ? 0.36 : 0.28}"/>`; }).join('')}</g>`).join('')}
${CUENCA.map((o, i) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r * (chico ? 1.12 : 1)}" fill="url(#${k}cp${i})"/>`).join('')}
${chico ? '' : CUENCA.map((o) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="${o.r - 0.6}" fill="none" stroke="#5E3002" stroke-width="1.2" opacity=".55"/><path d="M${f(o.c[0] - o.r + 1.4, 2)} ${f(o.c[1] + 3, 2)}A${o.r - 1.4} ${o.r - 1.4} 0 0 0 ${f(o.c[0] + o.r - 1.4, 2)} ${f(o.c[1] + 3, 2)}" fill="none" stroke="#FFF2C4" stroke-width=".7" opacity=".4"/>`).join('')}
${CUENCA.map((o, i) => `<circle cx="${o.c[0] + o.nariz * 1.2}" cy="${o.c[1] + 1.2}" r="${chico ? 7.6 : 6.6}" fill="url(#${k}cn${i})"/>`).join('')}
${CUENCA.map((o) => `<ellipse cx="${o.c[0] - 4.4}" cy="${o.c[1] - 3.4}" rx="${chico ? 3.6 : 2.7}" ry="${chico ? 2.8 : 2}" fill="#fff" opacity=".97"/>${chico ? '' : `<circle cx="${o.c[0] + 5.6}" cy="${o.c[1] + 6}" r="1.25" fill="#FFF3C0" opacity=".66"/>`}`).join('')}
</g>
</g>`;

  const encima = sinFondo ? '' : `${no('caida') ? '' : `<rect width="1024" height="1024" fill="url(#${k}gl)"/>`}<rect width="1024" height="1024" fill="url(#${k}br)"/>`;
  const granoFondo = sinFondo || chico || no('grano') ? '' : `<rect width="1024" height="1024" filter="url(#${k}g)" opacity=".1"/><rect width="1024" height="1024" filter="url(#${k}g2)" opacity=".22"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" shape-rendering="geometricPrecision">
<defs>${defs}</defs>
${fondo}
${granoFondo}
${luna}
${glifo ? `<g transform="translate(${f(cx - 12 * R * 0.046)} ${f(cy - 12 * R * 0.046)}) scale(${f(R * 0.046, 3)})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${GLIFOS[glifo]}" stroke="${T.sombra}" stroke-width="2.1" opacity=".5" transform="translate(${f(0.36 * lx, 2)} ${f(0.36 * ly, 2)})"/><path d="${GLIFOS[glifo]}" stroke="${T.blanco[1]}" stroke-width="1.9"/><path d="${GLIFOS[glifo]}" stroke="#fff" stroke-width="1.9" opacity=".9" transform="translate(${f(-0.1 * lx, 2)} ${f(-0.1 * ly, 2)})"/></g>` : `${sombras}
${manchas}
${blanco}
${ojos}`}
${encima}
</svg>`;
}

// El de la pestana del navegador (16-32 px): la cabeza sola sobre el fondo, sin filtros y con el trazado escrito una vez.
// A ese tamano el acabado no se ve y un SVG ligero carga antes (13 KB).
export function pestana({ tema = 'equipo' } = {}) {
  const T = TEMAS[tema];
  const s = (1024 * 0.86) / 1092;
  const tr = `translate(${f(512 - EJE * s, 2)} ${f(512 - 628 * s, 2)}) scale(${f(s, 5)})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><linearGradient id="f" x1=".1" y1="0" x2=".9" y2="1">${paradas(T.fondo, 2)}</linearGradient><path id="l" d="${LOBO_D}"/></defs><rect width="1024" height="1024" rx="224" fill="url(#f)"/><g transform="${tr}"><use href="#l" fill-rule="nonzero" fill="${T.oscuro[1]}"/><use href="#l" fill-rule="evenodd" fill="${T.blanco[1]}"/>${CUENCA.map((o) => `<circle cx="${o.c[0]}" cy="${o.c[1]}" r="23" fill="${ORO.medio}"/>`).join('')}</g></svg>\n`;
}

// Los archivos de web/iconos/ que salen de aqui (la insignia de los avisos y el de un solo color se quedan como estan)
export const ARCHIVOS = [
  ['icono-180.png', 180, { tema: 'equipo' }], ['icono-192.png', 192, { tema: 'equipo' }], ['icono-512.png', 512, { tema: 'equipo' }],
  ['icono-maskable-512.png', 512, { tema: 'equipo', zona: 0.84 }],
  ['esencial-180.png', 180, { tema: 'esencial' }], ['esencial-192.png', 192, { tema: 'esencial' }], ['esencial-512.png', 512, { tema: 'esencial' }],
  ['esencial-maskable-512.png', 512, { tema: 'esencial', zona: 0.84 }],
  ...[['sesion', 'sesion', 'equipo'], ['checkin', 'checkin', 'equipo'], ['mensajes', 'mensajes', 'equipo'], ['revisar', 'revisar', 'equipo'], ['e-sesion', 'sesion', 'esencial'], ['e-semana', 'semana', 'esencial'], ['e-progreso', 'progreso', 'esencial']]
    .map(([n, glifo, tema]) => [`atajo-${n}-192.png`, 192, { tema, glifo, talla: 'pequena' }]),
];
export const PESTANAS = [['icono.svg', { tema: 'equipo' }], ['esencial.svg', { tema: 'esencial' }]];

export async function hacerIconos({ destino, chrome = process.env.CHROME_PATH || '/opt/google/chrome/chrome' } = {}) {
  const { writeFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { chromium } = await import('playwright');
  const nav = await chromium.launch({ executablePath: chrome });
  const p = await nav.newPage();
  for (const [nombre, px, opciones] of ARCHIVOS) {
    const b64 = await p.evaluate(async ({ svg, px }) => {
      const img = new Image();
      await new Promise((r) => { img.onload = r; img.onerror = r; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg width="2048" height="2048" '))}`; });
      let g = document.createElement('canvas'); g.width = 2048; g.height = 2048; g.getContext('2d').drawImage(img, 0, 0, 2048, 2048);
      let t = 2048;
      while (t / 2 >= px) { const h = document.createElement('canvas'); h.width = t / 2; h.height = t / 2; const x = h.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, t / 2, t / 2); g = h; t /= 2; }
      const c = document.createElement('canvas'); c.width = px; c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, px, px);
      // los de 512, a 6 bits por canal: pesan un 40 % menos y, con el grano, no se nota (comprobado al lado del entero)
      if (px >= 512) { const d = x.getImageData(0, 0, px, px); for (let i = 0; i < d.data.length; i += 4) for (let j = 0; j < 3; j++) { const v = d.data[i + j] & 0xfc; d.data[i + j] = v | (v >> 6); } x.putImageData(d, 0, 0); }
      return c.toDataURL('image/png').split(',')[1];
    }, { svg: icono(opciones), px });
    writeFileSync(join(destino, nombre), Buffer.from(b64, 'base64'));
  }
  await nav.close();
  for (const [nombre, opciones] of PESTANAS) writeFileSync(join(destino, nombre), pestana(opciones));
  return [...ARCHIVOS.map((a) => a[0]), ...PESTANAS.map((a) => a[0])];
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const destino = new URL('../web/iconos/', import.meta.url).pathname;
  const hechos = await hacerIconos({ destino });
  console.log(`${hechos.length} iconos en ${destino}`);
}
