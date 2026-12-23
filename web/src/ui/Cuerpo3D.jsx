// (23/12/2026, punto 23 de «claude/propuesta-alto-nivel-fable.md») «Tu cuerpo en 3D»: el mapa muscular en una figura que se
// gira con el dedo. Mismos datos, mismos niveles y mismos colores que el mapa plano (MapaMuscular.jsx): cada grupo, según sus
// series; la cabeza, las manos, los pies y lo que no cuenta series, en neutro. Se toca un músculo y se elige, como en el plano.
// Nada se mueve solo. Con el teclado: flechas a los lados para girar. Va en su propio trozo, y la figura (modelos/cuerpo3d-1.bin,
// unos 220 KB) se baja la primera vez que se pide: ui/cuerpo3d.js. Si este móvil no puede (sin WebGL, sin red la primera vez),
// avisa a quien lo pinta (alFallar) y sale el mapa plano.
import { useEffect, useRef, useState } from 'preact/hooks';
import { num, GRUPOS } from '../logica/calculos.js';
import { NIVELES, nivelSeries } from './MapaMuscular.jsx';
import { cargarFigura, crearVisor, leerColor, GRUPOS_3D } from './cuerpo3d.js';
import { PistaGesto } from './comunes.jsx';

const sobre = (c, f) => [c[0] * c[3] + f[0] * (1 - c[3]), c[1] * c[3] + f[1] * (1 - c[3]), c[2] * c[3] + f[2] * (1 - c[3])];
const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Los colores de la figura, de los mismos tokens que el mapa plano: --mm-0…4 (los niveles), --hoja-2 (lo neutro) y --tinta
function coloresDe(raiz, series, nivel, elegido) {
  const sonda = document.createElement('i');
  sonda.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0';
  raiz.appendChild(sonda);
  const de = (v) => { sonda.style.color = `var(${v})`; return leerColor(getComputedStyle(sonda).color); };
  const fondo = sobre(de('--hoja'), [1, 1, 1]);
  const niv = [0, 1, 2, 3, 4].map((n) => sobre(de(`--mm-${n}`), fondo));
  const neutro = sobre(de('--hoja-2'), fondo), tinta = sobre(de('--tinta'), fondo);
  sonda.remove();
  const oscuro = 0.299 * fondo[0] + 0.587 * fondo[1] + 0.114 * fondo[2] < 0.5;
  // (en oscuro, lo neutro se aclara mas y los niveles un poco: si no, la figura se pierde contra el fondo)
  const k = oscuro ? [0.26, 0.17, 0.32, 0.1] : [0.09, 0.04, 0.14, 0];
  const col = new Float32Array(48);
  GRUPOS_3D.forEach((g, i) => {
    let c = g === 'piel' ? mezcla(neutro, tinta, k[0]) : g === 'hueso' ? mezcla(neutro, tinta, k[1]) : g === 'neutro' ? mezcla(neutro, tinta, k[2]) : mezcla(niv[nivel(series[g])], tinta, k[3]);
    // con un músculo elegido, lo demás se apaga (como en el plano)
    if (elegido && g !== elegido) c = mezcla(c, fondo, 0.55);
    col.set(c, i * 3);
  });
  return { col, luz: oscuro ? [1.5, 1.4, 2.1] : [1, 1, 1] };
}

export function Cuerpo3D({ ruta, series = {}, etiqueta = 'Series por músculo', nivel = nivelSeries, elegido = null, alElegir, alFallar }) {
  const figura = useRef(null), lienzo = useRef(null), visor = useRef(null), gesto = useRef(null);
  const [lista, setLista] = useState(false);
  const datos = useRef({}); datos.current = { series, nivel, elegido, alElegir, alFallar };
  // (solo se vuelve a pintar si los colores han cambiado de verdad: <html> cambia de atributos por muchas cosas)
  const puesto = useRef('');
  const pintar = () => {
    const v = visor.current; if (!v || !figura.current) return;
    const d = datos.current; const { col, luz } = coloresDe(figura.current, d.series, d.nivel, d.elegido);
    const clave = `${col.join()}|${luz.join()}|${d.elegido || ''}`;
    if (clave === puesto.current) return;
    puesto.current = clave;
    v.colorear(col, luz); v.elegir(d.elegido ? GRUPOS_3D.indexOf(d.elegido) : null);
  };
  useEffect(() => {
    let vivo = true, mira = null, tema = null;
    cargarFigura(ruta).then((fig) => {
      if (!vivo) return;
      const c = lienzo.current; const v = c && crearVisor(c, fig);
      if (!v) throw new Error('figura: sin WebGL');
      visor.current = v;
      const medir = () => { const r = c.getBoundingClientRect(); if (r.width) v.medir(r.width, r.height, Math.min(2.5, window.devicePixelRatio || 1)); };
      puesto.current = ''; medir(); pintar();
      if (typeof ResizeObserver === 'function') { mira = new ResizeObserver(medir); mira.observe(c); }
      // (al cambiar de tema o de color de la app, los suyos)
      tema = new MutationObserver(pintar); tema.observe(document.documentElement, { attributes: true });
      setLista(true);
    }).catch(() => { if (vivo) datos.current.alFallar?.(); });
    return () => { vivo = false; mira?.disconnect(); tema?.disconnect(); visor.current?.soltar(); visor.current = null; };
  }, [ruta]);
  // (las series llegan en un objeto nuevo cada vez que Progreso se pinta: se mira lo que dicen, no el objeto)
  useEffect(pintar, [GRUPOS.map(([g]) => series[g] || 0).join(), elegido, nivel]);

  const girar = (a) => visor.current?.girar(a);
  // El dedo: a los lados gira; arriba y abajo, la página (touch-action: pan-y); un toque sin moverse elige el músculo
  const alBajar = (e) => { if (e.button > 0 || !visor.current) return; gesto.current = { x: e.clientX, y: e.clientY, giro: visor.current.giro, id: e.pointerId, mueve: false }; };
  const alMover = (e) => {
    const g = gesto.current; if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.mueve) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; g.mueve = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } }
    girar(g.giro + dx * 0.0105);
  };
  const alSubir = (e) => {
    const g = gesto.current; gesto.current = null;
    if (!g || g.id !== e.pointerId || g.mueve || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = visor.current.grupoEn((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    datos.current.alElegir?.(i >= 0 && i < 13 ? GRUPOS_3D[i] : null);
  };
  const alTeclear = (e) => {
    const v = visor.current; if (!v) return;
    const a = e.key === 'ArrowLeft' ? v.giro - 0.35 : e.key === 'ArrowRight' ? v.giro + 0.35 : e.key === 'Home' ? 0 : e.key === 'End' ? Math.PI : null;
    if (a == null) return;
    e.preventDefault(); girar(a);
  };
  const texto = GRUPOS.filter(([g]) => series[g]).map(([g, n]) => `${n} ${num(series[g])}`).join(', ');
  // (la pista y el crédito van fuera de la <figure>: dentro, «.mapa-muscular svg» agranda cualquier icono)
  return (
    <div data-sin-deslizar="" data-cuerpo3d={lista ? 'lista' : 'cargando'} style="display:grid;gap:var(--esp-10);justify-items:center">
      <figure class="mapa-muscular" ref={figura} style="width:100%">
        <canvas ref={lienzo} tabIndex={0} role="img" aria-label={`${etiqueta}: ${texto || 'ninguna'}`} aria-busy={lista ? undefined : 'true'}
          style="display:block;width:100%;max-width:330px;aspect-ratio:3/4;touch-action:pan-y;cursor:grab;border-radius:var(--r-12)"
          onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSubir} onPointerCancel={() => { gesto.current = null; }} onKeyDown={alTeclear} />
        <figcaption class="leyenda-mapa" aria-hidden="true">
          {NIVELES.map(([n, t]) => <span key={n}><i class={`m${n}`} />{t}</span>)}
        </figcaption>
      </figure>
      <div class="fila" style="gap:var(--esp-8);justify-content:center">
        <button type="button" class="btn btn-peq" onClick={() => girar(0)}>Delante</button>
        <button type="button" class="btn btn-peq" onClick={() => girar(Math.PI)}>Detrás</button>
      </div>
      <PistaGesto id="cuerpo3d">Gira la figura con el dedo.</PistaGesto>
      <p class="mini terciario" style="text-align:center;margin:0">Figura adaptada de «BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International».</p>
    </div>
  );
}
