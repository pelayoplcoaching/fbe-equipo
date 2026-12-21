// Pulido: pequeños comportamientos de toda la app para que responda mejor al dedo. Se instalan una vez al arrancar
// (main.jsx). Los estilos van en pulido.css.

import { instalarAtras } from './atras.js';
import { vibrar } from './hapticos.js';
import { sonarFBE } from './sonido.js';
import { instalarTirar } from './tirar.js';

// Lo que da un toque háptico al tocarlo (además de lo que ya lo daba: las series, el teclado de la app, los récords):
// interruptores, casillas, «+» y «−», grupos de opciones y «Revisado»
const CON_TOQUE = 'input.interruptor, [role="switch"], .casilla-redonda, .paso > button, .segmentos button, .si-casi-no button, .si-no button, .selector-chips button, .revisar-hecho, .bnc-accion';

let instalado = false;

// (pulido 2.7) Teclado y formularios, para toda la app a la vez:
// 1. En el iPhone, al entrar en un campo con letra de menos de 16 px (casi todos los del editor del coach), Safari
//    amplía la página y la deja ampliada. Mientras se escribe en él, ese campo pasa a 16 px (y vuelve a su tamaño al
//    salir): así Safari no amplía. Solo en iOS y solo el campo en el que se está. No se toca el «viewport» (limitar
//    la ampliación con maximum-scale quitaría el pellizco para ampliar en la app instalada: no es accesible).
// 2. La tecla Intro del teclado del móvil dice lo que va a hacer («Siguiente» o «Hecho») y, en un formulario con
//    varios campos, pasa al siguiente en vez de enviarlo a medias; en el último, lo envía, como siempre. Con teclado
//    de verdad (ordenador) no cambia nada: Intro envía.
// 3. Con el teclado abierto, las hojas que suben desde abajo se quedan encima de él (--teclado-hoja, lo que tapa el
//    teclado, de visualViewport; pulido.css), en vez de quedar con el botón de guardar debajo.
// (arreglo 12/12/2026) Cuánto acaba la parte visible por debajo de la página. En el iPhone, a veces, al cerrarse el teclado
// mientras se desplaza (sobre todo en el chat), WebKit deja lo que se ve más abajo de donde coloca lo fijo: el menú de abajo
// y la caja de escribir se quedaban a media pantalla. Más de 80 px (lo de menos es el rebote al llegar al final) y sin
// pellizco: eso; si no, 0.
export const desfaseVisible = (vv, alto) => {
  if (!vv || !(vv.scale <= 1.01)) return 0;
  const f = Math.round((vv.offsetTop || 0) + vv.height - alto);
  return f > 80 ? f : 0;
};

export const esIOS = (nav = typeof navigator !== 'undefined' ? navigator : null) => !!nav && (/iP(hone|ad|od)/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1));
const DE_TEXTO = new Set(['', 'text', 'email', 'number', 'tel', 'url', 'password', 'search']);
const esCampoDeTexto = (el) => !!el && el.tagName === 'INPUT' && DE_TEXTO.has((el.getAttribute('type') || '').toLowerCase()) && !el.readOnly && !el.disabled;
// El siguiente campo de escribir del mismo formulario (los desplegables y las fechas se saltan: abren su propio selector)
export function campoSiguiente(el) {
  const form = el?.form || el?.closest?.('form');
  if (!form) return null;
  const campos = [...form.querySelectorAll('input, textarea')].filter((c) => (c === el || esCampoDeTexto(c) || (c.tagName === 'TEXTAREA' && !c.readOnly && !c.disabled)) && c.getClientRects().length > 0 && !c.closest('[inert]'));
  const i = campos.indexOf(el);
  return i >= 0 ? campos[i + 1] || null : null;
}
export function instalarTecladoYFormularios(d = typeof document !== 'undefined' ? document : null) {
  if (!d || typeof window === 'undefined') return;
  if (esIOS()) {
    const DE_ESCRIBIR = (el) => !!el && (esCampoDeTexto(el) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && /^(date|time|datetime-local|month|week)$/.test(el.type)));
    const crecer = (e) => {
      const el = e.target;
      if (!DE_ESCRIBIR(el) || el.hasAttribute('data-letra')) return;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (!(px > 0) || px >= 16) return;
      el.setAttribute('data-letra', el.style.fontSize || '');
      el.style.fontSize = '16px';
    };
    // (al tocarlo, antes de que entre el cursor; y al entrar, por si llega con el tabulador o desde «Siguiente»)
    d.addEventListener('touchstart', crecer, { passive: true, capture: true });
    d.addEventListener('focusin', crecer);
    const volver = (el) => { if (el?.hasAttribute?.('data-letra')) { el.style.fontSize = el.getAttribute('data-letra'); el.removeAttribute('data-letra'); } };
    d.addEventListener('focusout', (e) => volver(e.target));
    // (un toque que no acaba entrando en el campo, p. ej. al desplazar la pantalla con el dedo encima)
    d.addEventListener('touchend', (e) => { const el = e.target; setTimeout(() => { if (d.activeElement !== el) volver(el); }, 400); }, { passive: true, capture: true });
    d.addEventListener('touchcancel', (e) => { if (d.activeElement !== e.target) volver(e.target); }, { passive: true, capture: true });
  }
  d.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!esCampoDeTexto(el) || !(el.form || el.closest('form'))) return;
    if (el.hasAttribute('enterkeyhint') && !el.hasAttribute('data-intro')) return;   // (el que ya lo dice, manda)
    el.setAttribute('enterkeyhint', campoSiguiente(el) ? 'next' : el.type === 'search' ? 'search' : 'done');
    el.setAttribute('data-intro', '');
  });
  const tactil = () => { try { return window.matchMedia('(pointer: coarse)').matches; } catch { return false; } };
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || !esCampoDeTexto(e.target) || !tactil()) return;
    const s = campoSiguiente(e.target);
    if (!s) return;
    e.preventDefault();
    try { s.focus(); } catch { /* */ }
  });
  const vv = window.visualViewport;
  if (!vv) return;
  let raf = 0, antes = -1;
  // (arreglo 12/12/2026) Si lo visible se queda por debajo de lo fijo (desfaseVisible) y sigue así un momento (no es el
  // rebote), primero un toque al desplazamiento, que hace que WebKit lo recoloque; si aun así sigue, lo fijo de abajo (el
  // menú, la caja del chat y su flecha) baja eso con --vv-ajuste (estilos.css). En cuanto se arregla, se quita.
  let tAjuste = null, ajuste = 0;
  const ponerAjuste = (px) => {
    if (px === ajuste) return;
    ajuste = px;
    const r = d.documentElement;
    if (px) { r.style.setProperty('--vv-ajuste', `${px}px`); r.setAttribute('data-vv-ajuste', ''); }
    else { r.style.removeProperty('--vv-ajuste'); r.removeAttribute('data-vv-ajuste'); }
  };
  let ultimoScroll = 0;
  // el toque: un píxel arriba y vuelta (WebKit recoloca lo fijo al desplazarse)
  const empujon = () => { try { const y = window.scrollY; window.scrollTo(window.scrollX, Math.max(0, y - 1)); window.scrollTo(window.scrollX, y); } catch { /* */ } };
  // (13/12/2026) Con un campo de texto activo (el teclado abierto), nada: en la app de iPhone, con el teclado abierto, lo
  // visible mide igual que cuando se queda bajado al cerrarlo, y bajar lo fijo escondía la caja del chat detrás del teclado
  const escribe = (el) => !!el && (el.tagName === 'TEXTAREA' || !!el.isContentEditable || esCampoDeTexto(el));
  const revisarAjuste = () => {
    tAjuste = null;
    if (escribe(d.activeElement) || !desfaseVisible(vv, window.innerHeight)) { ponerAjuste(0); return; }
    empujon();
    requestAnimationFrame(() => ponerAjuste(desfaseVisible(vv, window.innerHeight)));
  };
  const vigilarAjuste = () => {
    clearTimeout(tAjuste);
    if (escribe(d.activeElement) || !desfaseVisible(vv, window.innerHeight)) { tAjuste = null; ponerAjuste(0); return; }
    tAjuste = setTimeout(revisarAjuste, 350);
  };
  window.addEventListener('scroll', () => { ultimoScroll = Date.now(); vigilarAjuste(); }, { passive: true });
  // (13/12/2026) Al entrar en un campo (se abre el teclado), fuera el ajuste al momento
  d.addEventListener('focusin', (e) => { if (escribe(e.target)) { clearTimeout(tAjuste); tAjuste = null; ponerAjuste(0); } });
  // Al cerrarse el teclado (se sale de un campo y no se entra en otro), el toque también, aunque no se note nada raro (hay
  // veces que WebKit lo pinta mal sin que se pueda medir); nunca a mitad de un desplazamiento, para no frenarlo
  d.addEventListener('focusout', (e) => {
    if (!escribe(e.target)) return;
    let n = 0;
    const probar = () => {
      if (escribe(d.activeElement)) return;
      if (Date.now() - ultimoScroll < 200 && n++ < 10) { setTimeout(probar, 200); return; }
      empujon();
      vigilarAjuste();
    };
    setTimeout(probar, 450);
  });
  const poner = () => {
    raf = 0;
    vigilarAjuste();
    // (lo mismo que mide el chat: lo que tapa menos de 80 px es la barra del navegador o un pellizco, no el teclado)
    const medida = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    const tapa = medida > 80 && vv.scale <= 1.01 ? medida : 0;
    if (tapa === antes) return;
    antes = tapa;
    if (tapa) d.documentElement.style.setProperty('--teclado-hoja', `${tapa}px`); else d.documentElement.style.removeProperty('--teclado-hoja');
    // El campo en el que se está escribiendo, a la vista dentro de su hoja
    const el = d.activeElement;
    if (tapa && el?.closest?.('.hoja-dialogo')) requestAnimationFrame(() => { try { el.scrollIntoView({ block: 'nearest' }); } catch { /* */ } });
  };
  const al = () => { if (!raf) raf = requestAnimationFrame(poner); };
  vv.addEventListener('resize', al);
  vv.addEventListener('scroll', al);
}

// (pulido 2.6) El botón que se acaba de pulsar enseña que está guardando. En la app, casi todos los botones que
// guardan se quedan desactivados mientras tanto (para que no se envíe dos veces), pero solo unos pocos lo decían
// («Guardando…»): los demás se quedaban grises, sin más. Aquí, para todos a la vez: si el botón pulsado se desactiva
// y hay algo guardándose (datos/api.js avisa con «fbe-guardando»), lleva la marca data-guardando (pulido.css le pone
// una rueda en el sitio del texto, sin cambiarle el tamaño) hasta que se guarda o el botón vuelve a estar activo.
// Un botón que se desactiva por otra cosa (un «−» que llega al mínimo, «Enviar» sin texto) no la lleva: no hay nada
// guardándose.
export function instalarGuardando(d = typeof document !== 'undefined' ? document : null) {
  if (!d || typeof window === 'undefined') return () => {};
  let boton = null, guardando = 0, quitar = null;
  const fuera = (b) => { if (b) { b.removeAttribute('data-guardando'); b.removeAttribute('aria-busy'); } };
  const mirar = () => {
    clearTimeout(quitar);
    const b = boton;
    if (!b) return;
    if (!b.isConnected) { boton = null; return; }
    if (!b.disabled) { fuera(b); return; }
    if (guardando > 0) { if (!b.hasAttribute('data-guardando')) { b.setAttribute('data-guardando', ''); b.setAttribute('aria-busy', 'true'); } }
    // (entre un paso y el siguiente de un mismo guardado, la rueda no parpadea)
    else if (b.hasAttribute('data-guardando')) quitar = setTimeout(() => { if (guardando === 0) fuera(b); }, 180);
  };
  const alPulsar = (e) => {
    const b = e.target?.closest?.('button');
    if (!b) return;
    if (b !== boton) { fuera(boton); boton = b; }
    setTimeout(mirar, 0);
  };
  const alGuardar = (e) => { guardando = Number(e.detail) || 0; mirar(); };
  d.addEventListener('click', alPulsar, true);
  window.addEventListener('fbe-guardando', alGuardar);
  const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(mirar) : null;
  mo?.observe(d.documentElement, { subtree: true, attributes: true, attributeFilter: ['disabled'] });
  return () => { d.removeEventListener('click', alPulsar, true); window.removeEventListener('fbe-guardando', alGuardar); mo?.disconnect(); clearTimeout(quitar); fuera(boton); };
}

// (fluidez, 20/12/2026) Las cajas de texto de varias líneas crecen con lo que se escribe (hasta el 40 % de la pantalla; después,
// se desplaza dentro), en vez de quedarse en su alto mínimo con el texto escondido. Solo crecen al escribir y no encogen al
// borrar (así la caja no salta). Las que ya crecen solas con field-sizing (Chrome y Android con el compositor) se dejan; una
// caja que no debe crecer, o que crece a su manera (la del chat, Chat.jsx), lleva data-alto-fijo. (Sin nombres de clase aquí:
// este archivo va al abrir la app y un nombre de clase en él se llevaría sus estilos a lo que se descarga al abrir.)
export const altoQueCabe = (el, max) => {
  if (!el || !(el.scrollHeight > el.clientHeight + 1) || !(el.offsetHeight < max)) return null;
  return Math.min(max, el.scrollHeight + (el.offsetHeight - el.clientHeight));
};
export function instalarCajasQueCrecen(d = typeof document !== 'undefined' ? document : null) {
  if (!d || typeof window === 'undefined') return;
  d.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'TEXTAREA' || el.hasAttribute('data-alto-fijo') || el.readOnly) return;
    let cs = null;
    try { cs = getComputedStyle(el); } catch { return; }
    if (cs.fieldSizing === 'content' || cs.display === 'none') return;
    const alto = altoQueCabe(el, Math.round(window.innerHeight * 0.4));
    if (alto) el.style.height = `${alto}px`;
  }, true);
}

export function instalarPulido(d = typeof document !== 'undefined' ? document : null) {
  if (!d || instalado) return;
  instalado = true;
  // En iPhone, lo pulsable solo enseña su estado «pulsado» (:active) si la página escucha los toques: con este oyente
  // vacío basta. Pasivo: no frena el scroll.
  d.addEventListener('touchstart', () => {}, { passive: true });
  // El botón «atrás» cierra lo último que se abrió en vez de sacar de la app (atras.js)
  instalarAtras();
  // Tirar para recargar en las pantallas de consulta (tirar.js)
  instalarTirar(d);
  // El botón pulsado enseña que está guardando
  instalarGuardando(d);
  // Teclado y formularios: sin ampliación en iPhone, Intro al campo siguiente, las hojas encima del teclado
  instalarTecladoYFormularios(d);
  // (fluidez, 20/12/2026) Las cajas de texto crecen con lo que se escribe
  instalarCajasQueCrecen(d);
  // (pulido 8) Al entrar en un campo de números que ya tiene algo, se selecciona: lo que se teclea lo sustituye (como
  // en la sesión y en los «+» y «−», que ya lo hacían). Un segundo toque coloca el cursor donde se quiera.
  d.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT' || el.readOnly || el.disabled || !el.value) return;
    const modo = el.getAttribute('inputmode');
    if (!(el.type === 'number' || modo === 'decimal' || modo === 'numeric') || el.getAttribute('autocomplete') === 'one-time-code') return;
    // (tras el toque: en el iPhone, el propio toque deja el cursor donde cayó y desharía la selección)
    // (diseño, tanda 41) También al momento, y la de después solo si no se ha tecleado nada: con el teclado, lo que se
    // escribe justo después de Intro llegaba antes que la selección aplazada, y la segunda tecla borraba la primera
    // («50» quedaba en «0»; la e2e del editor lo cazó cuando la página iba un poco más cargada).
    const antes = el.value;
    try { el.select(); } catch { /* */ }
    setTimeout(() => { if (d.activeElement === el && el.value === antes) { try { el.select(); } catch { /* */ } } }, 0);
  });
  // Un toque háptico al tocar los controles de cada día (hapticos.js; con su ajuste)
  // (belleza 319) y, con «Sonidos de la interfaz», el clic del interruptor (sube al encender, baja al apagar) y el tic de
  // la pestaña a la que se va (en la que ya estás, nada)
  d.addEventListener('click', (e) => {
    const el = e.target?.closest?.(CON_TOQUE);
    if (el && !el.disabled && el.getAttribute('aria-disabled') !== 'true') {
      vibrar('toque');
      if (el.matches('input.interruptor, [role="switch"]')) sonarFBE('interruptor', { on: el.tagName === 'INPUT' ? el.checked : el.getAttribute('aria-checked') !== 'true' });
    }
    const tab = e.target?.closest?.('nav.tabs .tab');
    if (tab && tab.getAttribute('aria-current') !== 'page') sonarFBE('pestana');
  }, { passive: true, capture: true });
}
