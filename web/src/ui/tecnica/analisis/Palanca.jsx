// (19/12/2026, análisis automático, punto 7: «biomecánica a lo Cualigrafía») La palanca de la carga en el momento más difícil
// de cada repetición (abajo en la sentadilla y el rumano; al despegar en el peso muerto): sobre el fotograma de ese momento,
// la línea vertical de la carga y lo lejos que pasa de la cadera y de la rodilla (logica/tecnica-auto.js, palancaDe). El
// fotograma se lee del vídeo en este dispositivo solo al abrirla; si no se puede leer, se dibuja igual sobre fondo oscuro.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono } from '../../comunes.jsx';
import { abrirVideo, irA } from './procesar.js';
import { textosPalanca, TEXTOS_PALANCA, UMBRALES_PALANCA } from '../../../logica/tecnica-auto.js';

// Lo más alto que se dibuja (un vídeo vertical, a lo ancho del móvil, ocuparía la pantalla entera)
const ALTO_MAX = 360;

function repartoDe(rep) {
  const d = rep.brazo.cadera - rep.brazo.rodilla;
  return d >= UMBRALES_PALANCA.reparto ? 'cadera' : d <= -UMBRALES_PALANCA.reparto ? 'rodilla' : 'repartido';
}

export default function Palanca({ palanca, origen, w, h, alIr = null }) {
  const tx = textosPalanca(palanca);
  const reps = palanca?.reps || [];
  const [abierta, setAbierta] = useState(false);
  const [i, setI] = useState(0);
  const [foto, setFoto] = useState('cargando'); // 'cargando' | 'ok' | 'sin'
  const lienzo = useRef(null);
  const video = useRef(null); // { v, cerrar }
  const rep = reps[Math.min(i, reps.length - 1)] || null;
  // (lo que se enseña: el trozo del fotograma donde está el cuerpo, el mismo en todas las repeticiones, a lo ancho del vídeo)
  const zona = (() => {
    const ys = reps.flatMap((x) => Object.values(x.puntos).filter(Boolean).map((q) => q[1]));
    if (!ys.length) return [0, 1];
    let a = Math.max(0, Math.min(...ys) - 0.1), b = Math.min(1, Math.max(...ys) + 0.06);
    if (b - a < 0.35) { const m = (a + b) / 2; a = Math.max(0, m - 0.175); b = Math.min(1, a + 0.35); }
    return [a, b];
  })();

  // El vídeo se abre al abrir la palanca y se cierra al cerrarla (o al irse)
  useEffect(() => {
    if (!abierta || !origen) return undefined;
    let vivo = true;
    const ac = new AbortController();
    abrirVideo(origen, ac.signal).then((x) => { if (vivo) video.current = x; else x.cerrar(); }).catch(() => vivo && setFoto('sin'));
    return () => { vivo = false; ac.abort(); video.current?.cerrar(); video.current = null; };
  }, [abierta, origen]);

  // El fotograma de la repetición elegida
  useEffect(() => {
    if (!abierta || !rep) return undefined;
    let vivo = true;
    const pintar = async () => {
      const x = video.current, c = lienzo.current;
      if (!x || !c) return;
      try {
        await irA(x.v, rep.t);
        if (!vivo) return;
        const sy = zona[0] * x.h, sh = (zona[1] - zona[0]) * x.h;
        const esc = Math.min(1, 720 / Math.max(x.w, sh));
        c.width = Math.round(x.w * esc); c.height = Math.round(sh * esc);
        c.getContext('2d').drawImage(x.v, 0, sy, x.w, sh, 0, 0, c.width, c.height);
        setFoto('ok');
      } catch { if (vivo) setFoto('sin'); }
    };
    // (si el vídeo aún se está abriendo, se espera un poco)
    let intentos = 0;
    const t = setInterval(() => { if (video.current || ++intentos > 40) { clearInterval(t); if (video.current) pintar(); else if (vivo) setFoto('sin'); } }, 100);
    return () => { vivo = false; clearInterval(t); };
  }, [abierta, rep?.t, zona[0], zona[1]]);

  if (!tx) return null;
  if (tx.necesita) return <p class="mini secundario aa-pl-falta"><span class="aa-ico aa-ico-aviso" aria-hidden="true"><Icono n="camara" /></span> {tx.necesita}</p>;
  if (!reps.length) return null;

  const cambio = tx.cambio;
  const sw = Math.max(w, h) / 150;
  const pt = (q) => (q ? [q[0] * w, q[1] * h] : null);
  const P = rep ? Object.fromEntries(Object.entries(rep.puntos).map(([k, q]) => [k, pt(q)])) : {};
  const ys = [P.carga, P.cadera, P.rodilla, P.tobillo, P.hombro].filter(Boolean).map((q) => q[1]);
  const zy = zona[0] * h, zh = (zona[1] - zona[0]) * h;
  const y0 = Math.max(zy, Math.min(...ys) - h * 0.06), y1 = Math.min(zy + zh, Math.max(...ys) + h * 0.04);
  const cuerpo = [P.hombro, P.cadera, P.rodilla, P.tobillo].filter(Boolean).map((q) => q.join(',')).join(' ');
  const r1 = repartoDe(rep);
  const etiqueta = `Repetición ${rep.n}: ${TEXTOS_PALANCA[r1].replace('{momento}', TEXTOS_PALANCA.momento[palanca.momento] || TEXTOS_PALANCA.momento.abajo)}`;
  const anchoMax = Math.round((ALTO_MAX * w) / zh);
  return (
    <div class="aa-pl pila-xs">
      <p class="aa-et">La palanca</p>
      <p class="aa-pl-frase">{tx.reparto}</p>
      {cambio && <p class="peq aa-pl-cambio">{cambio}</p>}
      {!abierta && <div><button type="button" class="btn btn-peq" onClick={() => setAbierta(true)}><Icono n="ojo-abierto" /> Ver la palanca</button></div>}
      {abierta && (
        <div class="pila-xs">
          {reps.length > 1 && (
            <div class="aa-reps" role="group" aria-label="Elegir la repetición">
              {reps.map((x, k) => <button key={x.n} type="button" class="aa-rep num" aria-pressed={k === i ? 'true' : 'false'} aria-label={`Palanca de la repetición ${x.n}`} onClick={() => setI(k)}>{x.n}</button>)}
            </div>
          )}
          <div class={`aa-pl-marco${foto === 'ok' ? ' aa-pl-con-foto' : ''}`} style={{ aspectRatio: `${w} / ${Math.round(zh)}`, maxWidth: `min(100%, ${anchoMax}px)` }}>
            <canvas ref={lienzo} class="aa-pl-lienzo" aria-hidden="true" />
            <svg class="aa-pl-svg" viewBox={`0 ${Math.round(zy)} ${w} ${Math.round(zh)}`} role="img" aria-label={etiqueta}>
              {cuerpo && <polyline class="aa-pl-cuerpo" points={cuerpo} style={{ strokeWidth: sw }} />}
              <line class="aa-pl-carga" x1={P.carga[0]} y1={y0} x2={P.carga[0]} y2={y1} style={{ strokeWidth: sw * 0.8, strokeDasharray: `${sw * 2.5} ${sw * 1.8}` }} />
              <line class="aa-pl-cadera" x1={P.cadera[0]} y1={P.cadera[1]} x2={P.carga[0]} y2={P.cadera[1]} style={{ strokeWidth: sw * 1.6 }} />
              <line class="aa-pl-rodilla" x1={P.rodilla[0]} y1={P.rodilla[1]} x2={P.carga[0]} y2={P.rodilla[1]} style={{ strokeWidth: sw * 1.6 }} />
              <circle class="aa-pl-punto-cadera" cx={P.cadera[0]} cy={P.cadera[1]} r={sw * 1.8} />
              <circle class="aa-pl-punto-rodilla" cx={P.rodilla[0]} cy={P.rodilla[1]} r={sw * 1.8} />
              <circle class="aa-pl-barra" cx={P.carga[0]} cy={P.carga[1]} r={sw * 2.4} style={{ strokeWidth: sw }} />
            </svg>
          </div>
          <ul class="aa-pl-leyenda mini" aria-label="Leyenda">
            <li class="aa-pl-ley"><span class="aa-pl-muestra aa-pl-m-carga" aria-hidden="true" />Línea de la carga</li>
            <li class="aa-pl-ley"><span class="aa-pl-muestra aa-pl-m-cadera" aria-hidden="true" />Palanca en la cadera</li>
            <li class="aa-pl-ley"><span class="aa-pl-muestra aa-pl-m-rodilla" aria-hidden="true" />Palanca en la rodilla</li>
          </ul>
          {alIr && <div><button type="button" class="btn-texto" onClick={() => alIr(rep.t)}>Ver este momento en el vídeo</button></div>}
          <p class="mini terciario">{TEXTOS_PALANCA.por_que} {TEXTOS_PALANCA.aproximacion}</p>
        </div>
      )}
    </div>
  );
}
