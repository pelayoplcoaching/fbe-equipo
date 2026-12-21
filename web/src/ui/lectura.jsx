// (vista 271-273, v0.276) Leer a gusto. La barra de lectura: una línea fina arriba que avanza con lo leído y los minutos
// que quedan (unas 200 palabras por minuto). Sigue al desplazamiento de la página o de la hoja que tenga el texto; nada se
// mueve si no se desplaza. Y las guías leídas (solo su clave, en el móvil), para «Leída ✓».
import { useEffect, useRef, useState } from 'preact/hooks';
import { minutosLectura, avanceLectura, textoQuedan, apuntarPorDonde, marcasSecciones, escalaLetra, textoEscala } from '../logica/lectura.js';

// La caja que desplaza un elemento (una hoja) o null si es la página
function cajaQueDesplaza(el) {
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4) return p;
  }
  return null;
}

// raiz: ref del texto que se lee; clave: lo que, al cambiar, vuelve a contar (otra guía)
// (App Store, 15/12/2026) recordar: apunta por dónde va (lo leído, la sección y su título) para «Seguir leyendo»; y, si el
// texto tiene secciones ([data-seccion]), una marca en la barra donde empieza cada una (las ya pasadas, encendidas)
export function BarraLectura({ raiz, clave = null, recordar = false }) {
  const barra = useRef(null);
  const [min, setMin] = useState(null);
  const [marcas, setMarcas] = useState([]);
  useEffect(() => {
    const art = raiz.current, b = barra.current;
    if (!art || !b) return undefined;
    const total = minutosLectura(art.textContent || '');
    const caja = cajaQueDesplaza(art);
    b.dataset.en = caja ? 'hoja' : 'pagina';
    // (en la página, justo debajo de la cabecera pegada de arriba, mida lo que mida)
    const colocar = () => {
      if (caja) {
        // (7/12/2026, belleza) en una hoja, justo debajo de su cabecera pegada (el título y la ×): antes las dos se
        // pegaban arriba y la barra tapaba medio título
        const cab = caja.querySelector(':scope > .hoja-cab');
        const fin = cab && getComputedStyle(cab).position === 'sticky' ? cab.getBoundingClientRect().height + (parseFloat(getComputedStyle(cab).top) || 0) : 0;
        if (fin > 0 && b.style.top !== `${Math.round(fin)}px`) b.style.top = `${Math.round(fin)}px`;
        return;
      }
      const cab = document.querySelector('main .cabecera, .contenido > .cabecera');
      const fin = cab && getComputedStyle(cab).position === 'sticky' ? cab.getBoundingClientRect().height + (parseFloat(getComputedStyle(cab).top) || 0) : 0;   // (con la zona de la hora del iPhone)
      if (fin > 0 && b.style.top !== `${Math.round(fin)}px`) b.style.top = `${Math.round(fin)}px`;
    };
    let raf = 0, ultimo = null, guardado = 0, pendiente = null;
    // las marcas: dónde empieza cada sección dentro del texto (se rehacen si el texto cambia de alto: llegan las imágenes)
    const medirMarcas = () => {
      const r = art.getBoundingClientRect();
      const f = art.querySelector('[data-lec-fin]');
      const altoTexto = f ? Math.max(1, f.getBoundingClientRect().top - r.top) : r.height;
      const nuevas = marcasSecciones([...art.querySelectorAll('[data-seccion]')].map((el) => el.getBoundingClientRect().top - r.top), altoTexto);
      setMarcas((a) => (a.length === nuevas.length && a.every((x, i) => x === nuevas[i]) ? a : nuevas));
    };
    // la sección que se está leyendo: la última que ya ha subido hasta el primer tercio de lo que se ve
    const seccionActual = (arriba, alto) => {
      let s = null, st = '';
      for (const el of art.querySelectorAll('[data-seccion]')) {
        if (el.getBoundingClientRect().top - arriba > alto * 0.35) break;
        s = el.dataset.seccion; st = (el.querySelector('h2, h3')?.textContent || '').trim();
      }
      return { s: s == null ? null : (/^\d+$/.test(s) ? Number(s) : s), st };
    };
    const guardar = () => { if (pendiente) { try { localStorage.setItem(CLAVE_POR_DONDE, JSON.stringify(apuntarPorDonde(leerPorDonde(), clave, pendiente))); } catch { /* sin almacenamiento */ } pendiente = null; guardado = Date.now(); } };
    const medir = () => {
      raf = 0;
      colocar();
      const r = art.getBoundingClientRect();
      // (el texto acaba donde empieza su final: «Guía leída» y la siguiente no cuentan como lectura)
      const f = art.querySelector('[data-lec-fin]');
      const altoTexto = f ? Math.max(1, f.getBoundingClientRect().top - r.top) : r.height;
      const arriba = caja ? caja.getBoundingClientRect().top : 0;
      const alto = caja ? caja.clientHeight : window.innerHeight;
      const desplazado = caja ? caja.scrollTop : window.scrollY;
      const maxDesplazar = caja ? caja.scrollHeight - caja.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      const inicio = desplazado + (r.top - arriba);
      const p = avanceLectura({ arriba: r.top - arriba, alto: altoTexto, ventana: alto, maxRecorrido: maxDesplazar - inicio });
      b.style.setProperty('--p', p.toFixed(3));
      b.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      const q = Math.max(0, Math.ceil(total * (1 - p) - 0.05));
      if (q !== ultimo) { ultimo = q; setMin(q); }
      for (const m of b.querySelectorAll('.lec-marca')) m.classList.toggle('lec-pasada', Number(m.dataset.x) <= p + 0.001);
      if (recordar && clave && p > 0.02) {
        pendiente = { p, ...seccionActual(arriba, alto) };
        if (Date.now() - guardado > 1500) guardar();
      }
    };
    const al = () => { if (!raf) raf = requestAnimationFrame(medir); };
    const redim = () => { colocar(); medirMarcas(); al(); };
    const blanco = caja || window;
    blanco.addEventListener('scroll', al, { passive: true });
    window.addEventListener('resize', redim);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { medirMarcas(); al(); }) : null;
    ro?.observe(art);
    colocar();
    medirMarcas();
    medir();
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); guardar(); blanco.removeEventListener('scroll', al); window.removeEventListener('resize', redim); };
  }, [clave]);
  return (
    <div class="lec-barra" ref={barra} role="progressbar" aria-label="Lo que llevas de lectura" aria-valuemin="0" aria-valuemax="100" aria-valuetext={min == null ? undefined : textoQuedan(min, true)}>
      <span class="lec-pista" aria-hidden="true"><i class="lec-lleno" />{marcas.map((x) => <i key={x} class="lec-marca" data-x={x} style={`--x:${x}`} />)}</span>
      {min != null && <span class="lec-min num" aria-hidden="true">{textoQuedan(min)}</span>}
    </div>
  );
}

const CLAVE_LEIDAS = 'fbe-guias-leidas';
// (App Store) por dónde va cada guía: { [clave]: { p, s, st, t } } (logica/lectura.js)
const CLAVE_POR_DONDE = 'fbe-guias-por-donde';
export const leerPorDonde = () => { try { const o = JSON.parse(localStorage.getItem(CLAVE_POR_DONDE) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };

// (App Store) la letra de las guías se agranda o se achica pellizcando con dos dedos (de 85 % a 160 %); se recuerda en el
// móvil. Mientras se pellizca, una pastilla dice el tamaño («Letra al 120 %»). Va en --lec-escala del texto
const CLAVE_ESCALA = 'fbe-lectura-escala';
export const leerEscala = () => { try { return escalaLetra(Number(localStorage.getItem(CLAVE_ESCALA)) || 1); } catch { return 1; } };
export function usePellizco(raiz) {
  const [aviso, setAviso] = useState(null);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return undefined;
    let escala = leerEscala(), inicio = null, base = escala, quitar = 0;
    el.style.setProperty('--lec-escala', String(escala));
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const empieza = (e) => { if (e.touches.length === 2) { inicio = dist(e.touches); base = escala; } };
    const mueve = (e) => {
      if (inicio == null || e.touches.length !== 2) return;
      e.preventDefault();
      const n = escalaLetra(base * (dist(e.touches) / Math.max(1, inicio)));
      if (n !== escala) { escala = n; el.style.setProperty('--lec-escala', String(n)); setAviso(textoEscala(n)); }
    };
    const acaba = (e) => {
      if (inicio == null || e.touches.length >= 2) return;
      inicio = null;
      try { localStorage.setItem(CLAVE_ESCALA, String(escala)); } catch { /* sin almacenamiento */ }
      clearTimeout(quitar); quitar = setTimeout(() => setAviso(null), 900);
    };
    el.addEventListener('touchstart', empieza, { passive: true });
    el.addEventListener('touchmove', mueve, { passive: false });
    el.addEventListener('touchend', acaba, { passive: true });
    el.addEventListener('touchcancel', acaba, { passive: true });
    return () => { clearTimeout(quitar); el.removeEventListener('touchstart', empieza); el.removeEventListener('touchmove', mueve); el.removeEventListener('touchend', acaba); el.removeEventListener('touchcancel', acaba); };
  }, []);
  return aviso;
}
export const guiasLeidas = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE_LEIDAS) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
export const marcarLeida = (clave) => { try { const l = guiasLeidas(); if (!l.includes(clave)) localStorage.setItem(CLAVE_LEIDAS, JSON.stringify([clave, ...l].slice(0, 200))); } catch { /* sin almacenamiento */ } };

// Un aviso cuando algo llega a verse (el final de la guía): vale = la mitad a la vista
export function useAlVerse(ref, fn, deps = []) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, deps);
}
