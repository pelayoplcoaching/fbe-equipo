// (App de iPhone 1.0.13, 23/12/2026) El cristal del iPhone en la sesión: la cuenta del descanso (la pastilla que flota) y el pie del
// modo enfoque. Como la barra de abajo (barra-cristal.js, que carga esto y le avisa de cuándo mirar): las pinta el iPhone encima de
// las de la web (Cristal.swift), que siguen en su sitio sin verse; al tocar una, se toca la suya. La cuenta atrás la lleva el iPhone
// solo, con la hora a la que acaba: aquí no se manda nada mientras corre, solo cuando cambia algo. VoiceOver lee las de la web.
// (se buscan por su marca, data-cristal, y no por su clase: nombrarla aquí traería sus estilos al paquete de abrir la app)
const DESCANSO = '[data-cristal="descanso"]', PIE = '[data-cristal="pie"]';
const raiz = () => document.documentElement;

// Un color de CSS, como lo pinta el navegador (rgb, oklch, color-mix…), en #rrggbb; null si es transparente
const vistos = new Map();
let lienzo = null;
export function aHex(css) {
  if (!css) return null;
  if (vistos.has(css)) return vistos.get(css);
  if (!lienzo) { const c = document.createElement('canvas'); c.width = 1; c.height = 1; lienzo = c.getContext('2d', { willReadFrequently: true }); }
  lienzo.clearRect(0, 0, 1, 1); lienzo.fillStyle = '#000'; lienzo.fillStyle = css; lienzo.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = lienzo.getImageData(0, 0, 1, 1).data;
  const s = a < 128 ? null : `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  vistos.set(css, s);
  return s;
}
const esClaro = (h) => !!h && 0.299 * parseInt(h.slice(1, 3), 16) + 0.587 * parseInt(h.slice(3, 5), 16) + 0.114 * parseInt(h.slice(5, 7), 16) > 128;
// (el cristal se aclara o se oscurece solo, según lo que tenga debajo: los colores claros de la casa, el dorado de los diez últimos
// segundos y el verde de «hecha», llevan otro para cuando está claro; si no, no se leían)
const ficha = (n) => aHex(getComputedStyle(raiz()).getPropertyValue(n).trim());
const medio = (n) => Math.round(n * 2) / 2;
// ¿Se ve? Está en la pantalla y lo que hay en su sitio es ella (con una hoja, el teclado de las series o el cartel encima, no)
function caja(el) {
  const r = el?.getClientRects().length ? el.getBoundingClientRect() : null;
  if (!r || !r.height || r.top >= innerHeight) return null;
  const en = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, r.top + Math.min(r.height / 2, 30)));
  return en && el.contains(en) ? r : null;
}

// La pastilla: lo que dice y sus colores salen de la de la web (el rótulo es el de sus estilos)
export function leerDescanso(b) {
  const r = caja(b);
  if (!r) return null;
  const v = b.querySelector('[data-t]'), n = v?.parentElement, arco = b.querySelectorAll('svg circle')[1];
  if (!v || !n || !arco) return null;
  const cs = getComputedStyle(b), cv = getComputedStyle(v), estado = b.dataset.pst || 'cuenta', fin = Number(b.dataset.fin) || 0;
  const lleno = estado === 'toca' || estado === 'otro' || estado === 'vamos';
  const diez = b.hasAttribute('data-sd-diez'), enClaro = diez ? ficha('--oro-600') : estado === 'hecha' ? ficha('--verde-700') : null;
  const largo = parseFloat(arco.getAttribute('stroke-dasharray')) || 1;
  return {
    estado, fin, total: Number(b.dataset.total) || 0,
    rotulo: getComputedStyle(n, '::before').content.replace(/^"|"$/g, ''),
    // (corriendo, la cifra la pone el iPhone)
    valor: estado === 'cuenta' && fin ? '' : v.dataset.t || '',
    frac: fin ? 0 : Math.round((1 - (parseFloat(arco.getAttribute('stroke-dashoffset')) || 0) / largo) * 1000) / 1000,
    letra: medio(parseFloat(cv.fontSize) || 22),
    arco: aHex(getComputedStyle(arco).stroke), cifra: diez ? aHex(cv.color) : null, enClaro,
    // (llena de color: el suyo y el de la letra que va encima)
    tinte: lleno ? aHex(cs.backgroundColor) : null, sobre: lleno ? aHex(cs.color) : null,
    oscuro: esClaro(aHex(cs.color)), cx: medio(r.left + r.width / 2), cy: medio(r.top + r.height / 2), alto: medio(r.height), maximo: Math.max(120, innerWidth - 32),
  };
}

// El pie del enfoque: anterior, lo que viene después y siguiente
export function leerPie(f) {
  if (!caja(f)) return null;
  const [antes, luego] = f.querySelectorAll('button'), d = f.querySelector(':scope > div');
  if (!antes || !luego || !d) return null;
  const a = antes.getBoundingClientRect(), l = luego.getBoundingClientRect(), t = [...d.querySelectorAll('span')].map((x) => x.textContent.trim()).filter(Boolean);
  return {
    x: medio(a.left), y: medio(a.top), ancho: medio(l.right - a.left), alto: medio(a.height), lado: medio(a.width), hueco: medio(Math.max(0, d.getBoundingClientRect().left - a.right)),
    antes: !antes.disabled, luego: !luego.disabled, rotulo: t.length > 1 ? t[0] : '', nombre: t.at(-1) || '',
    oscuro: !esClaro(aHex(getComputedStyle(document.body).backgroundColor) || '#ffffff'),
  };
}

export function crearPiezas({ plugin, pedir }) {
  let ultimo = '', escucha = null, fuera = false;
  const ojos = new Map();   // (qué se mira de cada una: solo lo que cambia lo que se ve, nunca la cuenta de cada segundo)
  const mirarA = (clave, el, que) => {
    const o = ojos.get(clave);
    if (o?.el === el) return;
    o?.mira.disconnect(); ojos.delete(clave);
    if (!el) return;
    const mira = new MutationObserver(pedir);
    mira.observe(el, que); ojos.set(clave, { el, mira });
  };
  const mandar = (o) => { const j = JSON.stringify(o); if (j === ultimo) return; ultimo = j; plugin()?.cristalPiezas(o).catch(() => {}); };
  Promise.resolve(plugin()?.addListener?.('cristalToca', ({ id }) => {
    const pie = document.querySelectorAll(`${PIE} button`);
    (id === 'antes' ? pie[0] : id === 'luego' ? pie[1] : document.querySelector(DESCANSO))?.click();
    pedir();
  })).then((h) => { if (fuera) h?.remove?.(); else escucha = h; }).catch(() => {});
  return {
    mirar() {
      // En «modo ligero» (un móvil que va justo), las de la web, que allí van sin cristal
      const si = !raiz().hasAttribute('data-ligero');
      if (raiz().hasAttribute('data-cristal-piezas') !== si) raiz().toggleAttribute('data-cristal-piezas', si);
      const p = si ? document.querySelector(DESCANSO) : null, f = si ? document.querySelector(PIE) : null;
      mirarA('descanso', p, { attributes: true, attributeFilter: ['data-pst', 'data-fin', 'data-total', 'data-sd-diez'] });
      mirarA('pie', f, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
      mandar({ descanso: p ? leerDescanso(p) : null, pie: f ? leerPie(f) : null });
    },
    quitar() {
      fuera = true; escucha?.remove?.(); ojos.forEach((o) => o.mira.disconnect()); ojos.clear();
      mandar({ descanso: null, pie: null });
      raiz().removeAttribute('data-cristal-piezas');
    },
  };
}
