// (Hoy bello, 1094-1152, 13/12/2026) La belleza de la pantalla de Hoy, apartado por apartado. Va aparte (se carga con Hoy,
// perezoso): su CSS (hoy-bello.css, colgado de html.hbella) viaja con este trozo y app.css no crece. Aquí solo lo que el
// CSS no puede saber solo: lo apunta en atributos (data-hb-*) o variables (--hb-*) de lo que ya pinta Hoy, sin añadir ni
// quitar nada de su árbol. Se repasa cuando Hoy cambia (MutationObserver, sin mirar atributos: los suyos no lo despiertan)
// y una vez por minuto (la hora de «hasta las…»).
import { useEffect } from 'preact/hooks';
import { useMarcaPagina } from '../marca-pagina.js';

const dosCifras = (n) => String(n).padStart(2, '0');

function aplicar(raiz) {
  const hero = raiz.querySelector('.hero-dia');
  if (hero) {
    // (1094) la raya de esta semana, en la tira del bloque, llena con lo que llevas (los puntos de «Te queda…»)
    const puntos = [...hero.querySelectorAll('.fbA9-puntos i')];
    const actual = hero.querySelector('.fbA13-tira b[data-e="a"]');
    if (actual && puntos.length) {
      const v = (puntos.filter((i) => i.hasAttribute('data-h')).length / puntos.length).toFixed(3);
      if (actual.style.getPropertyValue('--hb-p') !== v) actual.style.setProperty('--hb-p', v);
    }
    // (1098) si hoy toca entrenar, el punto de hoy (el primero sin hacer) lleva su punto dentro
    const toca = !!hero.querySelector('.chip.toca-hoy:not(.descanso):not(.hecha):not(.fiesta)');
    const hoy = toca ? puntos.find((i) => !i.hasAttribute('data-h')) : null;
    for (const i of puntos) { if (i === hoy) { if (!i.hasAttribute('data-hb-hoy')) i.setAttribute('data-hb-hoy', ''); } else if (i.hasAttribute('data-hb-hoy')) i.removeAttribute('data-hb-hoy'); }
    // (1105 ◆) «unos 40 min» dice hasta qué hora, si empiezas ahora (no con la sesión ya empezada)
    const reloj = [...hero.querySelectorAll('.hero-meta > span')].find((s) => /^unos\s+\d+\s+min$/.test(s.textContent.trim()));
    const empezada = /Continuar/.test(hero.querySelector('.btn-hero')?.textContent || '');
    if (reloj) {
      // (en el texto, no en la pastilla: el CSS lo lee con attr() en el ::after del texto)
      const texto = reloj.querySelector(':scope > span') || reloj;
      const m = Number(/\d+/.exec(reloj.textContent)?.[0]);
      const f = new Date(Date.now() + m * 60000);
      const t = !empezada && m > 0 && m < 300 ? `hasta las ${f.getHours()}:${dosCifras(f.getMinutes())}` : null;
      if (t && texto.getAttribute('data-hb-hasta') !== t) texto.setAttribute('data-hb-hasta', t);
      if (!t && texto.hasAttribute('data-hb-hasta')) texto.removeAttribute('data-hb-hasta');
    }
  }
  agrupar(raiz);
  // (1133) el reto del mes: una rayita por sesión del objetivo
  for (const b of raiz.querySelectorAll('.reto-barra[aria-valuemax]')) {
    const n = Number(b.getAttribute('aria-valuemax'));
    const v = n >= 2 && n <= 40 ? String(n) : '';
    if (b.style.getPropertyValue('--hb-n') !== v) { if (v) b.style.setProperty('--hb-n', v); else b.style.removeProperty('--hb-n'); }
  }
}

// (1121, aprobada ◆ ✎) Lo hecho de «Tu día» se agrupa: con dos o más filas hechas (y alguna sin hacer), la primera hecha
// dice «2 hechas» y las demás se recogen; tocarla las enseña (hasta que se vuelva a abrir Hoy). Solo atributos: el CSS
// esconde y rotula (hoy-bello.css)
let diaAbierto = false;
function agrupar(raiz) {
  const ul = raiz.querySelector('.tu-dia ul.lista');
  if (!ul) return;
  const lis = [...ul.children].filter((li) => li.tagName === 'LI');
  const hechos = lis.filter((li) => li.querySelector(':scope > .fila-dia.hecho'));
  const recoge = !diaAbierto && hechos.length >= 2 && hechos.length < lis.length;
  const pon = (el, a, v) => { if (v == null) { if (el.hasAttribute(a)) el.removeAttribute(a); } else if (el.getAttribute(a) !== v) el.setAttribute(a, v); };
  pon(ul, 'data-hb-recoge', recoge ? '' : null);
  for (const li of lis) {
    const hecho = hechos.includes(li), primera = recoge && li === hechos[0];
    pon(li, 'data-hb-hecho', hecho ? '' : null);
    pon(li, 'data-hb-primera', primera ? '' : null);
    const b = li.querySelector(':scope > .fila-dia');
    if (b) { pon(b, 'data-hb-hechas', primera ? `${hechos.length} hechas` : null); pon(b, 'aria-label', primera ? `${hechos.length} hechas` : null); }
  }
}
function abrirDia(e) {
  const b = e.target?.closest?.('.tu-dia ul[data-hb-recoge] > li[data-hb-primera] > .fila-dia');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  diaAbierto = true;
  try { agrupar(document); } catch { /* */ }
}

// (1128) La etiqueta de cada tramo («De tu coach»…) sabe cuándo va pegada arriba: entonces lleva fondo sólido y su sombra
function pegadas(raiz) {
  for (const t of raiz.querySelectorAll('.tramo-t')) {
    const arriba = parseFloat(getComputedStyle(t).top) || 0;
    const r = t.getBoundingClientRect();
    const sec = t.parentElement?.getBoundingClientRect();
    const pegada = r.top <= arriba + 0.5 && !!sec && sec.top < arriba - 1 && sec.bottom > r.bottom + 8;
    if (pegada !== t.hasAttribute('data-hb-pegada')) { if (pegada) t.setAttribute('data-hb-pegada', ''); else t.removeAttribute('data-hb-pegada'); }
  }
}

export function HoyBella() {
  useMarcaPagina('hbella');
  useEffect(() => {
    const raiz = document.querySelector('.contenido') || document.body;
    let raf = 0, rafP = 0;
    const pedir = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; try { aplicar(raiz); } catch { /* */ } }); };
    const pedirP = () => { if (!rafP) rafP = requestAnimationFrame(() => { rafP = 0; try { pegadas(raiz); } catch { /* */ } }); };
    pedir(); pedirP();
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(pedir) : null;
    mo?.observe(raiz, { childList: true, subtree: true, characterData: true });
    const cada = setInterval(pedir, 60000);
    document.addEventListener('click', abrirDia, true);
    window.addEventListener('scroll', pedirP, { passive: true });
    window.addEventListener('resize', pedirP);
    return () => { mo?.disconnect(); clearInterval(cada); document.removeEventListener('click', abrirDia, true); cancelAnimationFrame(raf); cancelAnimationFrame(rafP); window.removeEventListener('scroll', pedirP); window.removeEventListener('resize', pedirP); };
  }, []);
  return null;
}
