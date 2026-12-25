// (App de iPhone 1.0.12, 21/12/2026, punto 22 de «claude/propuesta-alto-nivel-fable.md») La barra de abajo con el cristal del iPhone
// (iOS 26 o posterior), en pruebas: la pinta el iPhone (BarraCristal, en ViewController.swift) encima de la de la web, que se queda
// en su sitio sin verse. Lee la de la web tal cual (sus pestañas, sus iconos, la de ahora y sus números) y, al tocar una, toca la
// suya: las pantallas no saben nada. Se quita sola cuando algo tapa la barra (una hoja, el teclado, un vídeo a pantalla completa) y
// en la sesión, donde no hay barra. Se enciende en Ajustes, «Barra de cristal» (ajustes.cristal), y se carga solo entonces.
import { pluginNativo } from './nativo.js';
import { leerAjustes, EVENTO_AJUSTES } from './ajustes.js';

const P = () => { const p = pluginNativo('FbeApp'); return typeof p?.barraCristal === 'function' ? p : null; };
// ¿La puede poner este iPhone? (la app, de la 1.0.12; el iPhone, con iOS 26)
export async function hayCristal() { try { return (await P()?.barraCristal({ consulta: true }))?.ok === true; } catch { return false; } }

const LADO = 26, X3 = 3;
const iconos = new Map();
function iconoPng(d) {
  if (iconos.has(d)) return iconos.get(d);
  const c = document.createElement('canvas'); c.width = LADO * X3; c.height = LADO * X3;
  const x = c.getContext('2d');
  x.scale((LADO * X3) / 24, (LADO * X3) / 24); x.lineWidth = 1.8; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'black';
  x.stroke(new Path2D(d));
  const s = c.toDataURL('image/png').split(',')[1];
  iconos.set(d, s);
  return s;
}
const hex = (css) => { const m = String(css).match(/[\d.]+/g); return m && m.length >= 3 ? `#${m.slice(0, 3).map((n) => Math.round(Number(n)).toString(16).padStart(2, '0')).join('')}` : null; };
const claro = (css) => { const m = String(css).match(/[\d.]+/g); return !m || m.length < 3 || (m.length > 3 && Number(m[3]) === 0) ? null : 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2] > 128; };

// Lo que hay ahora en la barra de la web, o null si no hay barra
export function leerBarra(nav) {
  const botones = [...nav.querySelectorAll('.tab')].filter((b) => b.getClientRects().length);
  if (botones.length < 2 || botones.length > 5) return null;   // (el iPhone enseña cinco como mucho)
  const items = botones.map((b, i) => {
    const d = b.querySelector('.tab-ico svg path')?.getAttribute('d') || '';
    const n = (b.querySelector('.insignia')?.textContent || '').match(/\d+\+?/)?.[0] || (b.querySelector('.punto') ? '\u2022' : '');
    // El nombre: el texto suelto del botón o, si en el móvil va en corto (el coach: «Semanal», «Escribir»), el que se ve, que
    // va en su <span> (22/12/2026: sin esto, «Revisión semanal» salía en la del iPhone con el icono y sin nombre)
    const t = [...b.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join('').trim()
      || (b.querySelector(':scope > span[aria-hidden="true"]')?.textContent || '').trim();
    return { id: b.dataset.tab || `t${i}`, t, i: d ? iconoPng(d) : '', n };
  });
  const activa = botones.findIndex((b) => b.getAttribute('aria-current') === 'page');
  return { botones, items, activa: activa < 0 ? null : items[activa].id, color: hex(getComputedStyle(botones[Math.max(0, activa)]).color) };
}

let quitar = null;
function instalar() {
  let nav = null, mira = null, raf = 0, ultimo = '', botones = [], escucha = null, fuera = false, piezas = null;
  const mandar = (o) => {
    const j = JSON.stringify(o);
    if (j === ultimo || fuera) return;
    ultimo = j;
    P()?.barraCristal(o).catch(() => {});
  };
  const mirar = () => {
    raf = 0;
    if (fuera) return;
    piezas?.mirar();
    const n = document.querySelector('nav.tabs');
    if (n !== nav) { mira?.disconnect(); nav = n; if (nav) { mira = new MutationObserver(pedir); mira.observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'class'], characterData: true }); } }
    const r = nav?.getBoundingClientRect();
    // ¿Se ve? Lo que hay en su sitio es ella (si hay algo encima, no), y no se está escribiendo
    const a = document.activeElement, escribe = !!a?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, [contenteditable="true"]');
    const en = r && r.height ? document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 2, r.top + r.height / 2)) : null;
    const l = nav && !escribe && en && nav.contains(en) ? leerBarra(nav) : null;
    if (!l) { mandar({ ver: false }); return; }
    botones = l.botones;
    const oscuro = claro(getComputedStyle(document.body).backgroundColor) === false;
    mandar({ ver: true, items: l.items, activa: l.activa, color: l.color, oscuro });
  };
  function pedir() { if (!raf && !fuera) raf = requestAnimationFrame(mirar); }
  const luego = () => { pedir(); setTimeout(pedir, 350); };
  const raiz = new MutationObserver(pedir);
  raiz.observe(document.documentElement, { attributes: true });
  raiz.observe(document.body, { attributes: true, childList: true });
  const EV = [['focusin', luego], ['focusout', luego], ['click', luego], ['popstate', luego], ['hashchange', luego], ['resize', luego], ['transitionend', pedir], ['animationend', pedir]];
  EV.forEach(([e, f]) => window.addEventListener(e, f, { capture: true, passive: true }));
  document.documentElement.setAttribute('data-barra-cristal', '');
  Promise.resolve(P()?.addListener?.('barraToca', ({ id }) => {
    const b = botones.find((x, i) => (x.dataset.tab || `t${i}`) === id);
    b?.click();
    ultimo = ''; luego();   // (si no ha cambiado de pestaña, como con «Más», vuelve a marcar la de ahora)
  })).then((h) => { if (fuera) h?.remove?.(); else escucha = h; }).catch(() => {});
  mirar();
  // (1.0.13) y, si esta app sabe, la cuenta del descanso y el pie del enfoque (piezas-cristal.js); en la 1.0.12, los de la web
  Promise.resolve(P()?.cristalPiezas?.({ consulta: true })).then((r) => (r?.ok === true ? import('./piezas-cristal.js') : null))
    .then((m) => { if (m && !fuera) { piezas = m.crearPiezas({ plugin: P, pedir }); pedir(); } }).catch(() => {});
  return () => {
    piezas?.quitar();
    P()?.barraCristal({ ver: false }).catch(() => {});
    fuera = true; cancelAnimationFrame(raf); mira?.disconnect(); raiz.disconnect(); escucha?.remove?.();
    EV.forEach(([e, f]) => window.removeEventListener(e, f, { capture: true }));
    document.documentElement.removeAttribute('data-barra-cristal');
  };
}
// Según el ajuste: la pone o la quita (también al cambiarlo)
export async function alDia() {
  const si = leerAjustes().cristal === true;
  if (si && !quitar) { if (await hayCristal() && leerAjustes().cristal === true && !quitar) quitar = instalar(); }
  else if (!si && quitar) { quitar(); quitar = null; }
}
let puesto = false;
export function arrancarCristal() { if (puesto) return; puesto = true; window.addEventListener(EVENTO_AJUSTES, () => { alDia(); }); alDia(); }
