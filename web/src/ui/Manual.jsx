// (Manual de la app, 14/12/2026, noche) «Manual de la app»: el índice con un capítulo por cada parte de la app y, dentro de
// cada capítulo, sus fichas: la ilustración, los pasos y una captura real de la pantalla (de la demo). Lo que sale, en
// logica/manual.js (según lo que lleve cada uno: coach o por su cuenta, entreno, comida, equipo, la app de iPhone).
// Se abre desde Ajustes («Ayuda»), desde «Buscar en la app» y con la dirección #manual, #manual/<capítulo> o
// #manual/<capítulo>/<ficha>. Va en su trozo, con su lista de capturas (datos/imagenes-manual.json). Estilos: manual.css
// (clases man-*).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { manualDe, iluCapitulo, iluFicha, capturaFicha, MANUAL_PUBLICADO } from '../logica/manual.js';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import LISTA_MANUAL from '../datos/imagenes-manual.json';
anadirImagenes(LISTA_TROZOS);
anadirImagenes(LISTA_MANUAL);

const ilu = (id, reserva) => (hayImagen(id) ? id : reserva && hayImagen(reserva) ? reserva : null);

function Ficha({ c, f, n, irA, abierta }) {
  const img = ilu(iluFicha(c, f), f.res);
  const cap = capturaFicha(c, f);
  const ref = useRef(null);
  useLayoutEffect(() => { if (abierta && ref.current) ref.current.scrollIntoView({ block: 'start' }); }, [abierta]);
  return (
    <article class={`man-ficha${abierta ? ' man-ficha-aqui' : ''}`} id={`mf-${c.id}-${f.id}`} ref={ref} aria-labelledby={`man-t-${c.id}-${f.id}`}>
      <div class="man-ficha-cab">
        {img ? <Imagen id={img} clase="man-ficha-ilu" tamanos="72px" /> : <span class="man-ficha-num num" aria-hidden="true">{n}</span>}
        <h3 id={`man-t-${c.id}-${f.id}`}>{f.titulo}</h3>
      </div>
      <ol class="man-pasos">
        {f.pasos.map((p, i) => <li key={i}><span class="man-paso-n num" aria-hidden="true">{i + 1}</span><span>{p}</span></li>)}
      </ol>
      {hayImagen(cap) && (
        <figure class="man-captura">
          <span class="man-movil"><Imagen id={cap} clase="man-captura-img" tamanos="(min-width: 720px) 300px, 70vw" /></span>
        </figure>
      )}
      {f.ir && irA && <button type="button" class="btn btn-peq man-ir" onClick={() => irA(f.ir)}><Icono n="derecha" /> Ir allí</button>}
    </article>
  );
}

function Capitulo({ c, ficha, irA, alVolver }) {
  const img = ilu(iluCapitulo(c), c.res);
  return (
    <div class="pila man-capitulo">
      <button type="button" class="btn-texto man-volver" onClick={alVolver}><Icono n="atras" /> Índice</button>
      {img && <Imagen id={img} clase="man-portada" tamanos="(min-width: 720px) 640px, 100vw" />}
      <div class="pila-xs">
        <h2 class="man-cap-titulo">{c.titulo}</h2>
        <p class="peq secundario">{c.entrada}</p>
      </div>
      {c.fichas.map((f, i) => <Ficha key={f.id} c={c} f={f} n={i + 1} irA={irA} abierta={ficha === f.id} />)}
    </div>
  );
}

// ruta: { cap, ficha } (o null: el índice); q: a quién (logica/manual.js); irA(pestaña): «Ir allí»
export function HojaManual({ ruta = null, q = {}, irA = null, alCerrar }) {
  const caps = manualDe(q);
  const [cap, setCap] = useState(ruta?.cap && caps.some((c) => c.id === ruta.cap) ? ruta.cap : null);
  const [ficha, setFicha] = useState(ruta?.ficha || null);
  // con el manual ya abierto, otra dirección (#manual/<capítulo>/<ficha>, desde el buscador) lo lleva allí
  useEffect(() => { if (ruta) { setCap(ruta.cap && caps.some((c) => c.id === ruta.cap) ? ruta.cap : null); setFicha(ruta.ficha || null); } }, [ruta]);
  const cuerpo = useRef(null);
  useEffect(() => { if (!ficha) cuerpo.current?.closest('.hoja-cuerpo, .hoja')?.scrollTo?.({ top: 0 }); }, [cap]);
  const c = caps.find((x) => x.id === cap) || null;
  const ir = irA ? (t) => { alCerrar(); irA(t); } : null;
  const portada = ilu('man-portada', 'guia-empieza');
  return (
    <Hoja titulo="Manual de la app" alCerrar={alCerrar} clase="man-dialogo">
      <div class="pila man-hoja" ref={cuerpo}>
        {!MANUAL_PUBLICADO && <p class="mini man-previa"><Icono n="ojo" /> Vista previa: los atletas aún no lo ven.</p>}
        {c ? <Capitulo c={c} ficha={ficha} irA={ir} alVolver={() => { setFicha(null); setCap(null); }} /> : (
          <>
            {portada && <Imagen id={portada} clase="man-portada" tamanos="(min-width: 720px) 640px, 100vw" />}
            <p class="peq">Cómo se usa cada parte de la app, paso a paso.</p>
            <ul class="lista man-indice">
              {caps.map((x, i) => {
                const img = ilu(iluCapitulo(x), x.res);
                return (
                  <li key={x.id}>
                    <button type="button" class="man-cap" onClick={() => { setFicha(null); setCap(x.id); }} style={`--i:${i}`}>
                      {img ? <Imagen id={img} clase="man-cap-img" tamanos="96px" /> : <span class="man-cap-img" />}
                      <span class="pila-xs" style="flex:1;min-width:0">
                        <strong>{x.titulo}</strong>
                        <span class="mini secundario">{x.entrada}</span>
                      </span>
                      <span class="man-cap-n num mini">{x.fichas.length}</span>
                      <Icono n="derecha" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Hoja>
  );
}
