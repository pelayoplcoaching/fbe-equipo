// (24/12/2026, las 20 mejoras del cuestionario) Las piezas de «Tu próximo bloque»: la pantalla de noche con su panel, el lobo que
// pregunta y reacciona, la barra que se carga con cada paso, los siete días en discos, las tarjetas con dibujo, el cuerpo que se
// toca y las preguntas abiertas en forma de chat. Los lobos (datos/imagenes-cuest.json) viajan con este trozo; si falta uno, su
// hueco no se pinta. Nada se mueve solo: todo responde a un toque y dura menos de medio segundo.
import { useRef } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Avatar } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { MapaVista } from '../MapaVista.jsx';
import { anadirImagenes } from '../../logica/imagenes.js';
import { DIAS } from '../../logica/cuestionario-inicial.js';
import LISTA_LOBOS from '../../datos/imagenes-cuest.json';
import { LOBO } from '../marca-lobo.js';
import { vibrar } from '../hapticos.js';

anadirImagenes(LISTA_LOBOS);
export const hayLobo = (id) => hayImagen(id);

// La hoja, a pantalla completa y de noche (sinTitulo: en la portada y al enviar, el título va dentro)
export function Pantalla({ titulo, alCerrar, sinTitulo = false, children }) {
  return <Hoja titulo={titulo} alCerrar={alCerrar} clase={`bqn-pantalla${sinTitulo ? ' bqn-sin-titulo' : ''}`}>{children}</Hoja>;
}

// El amanecer de detrás de la cabecera (se funde con la noche de la hoja)
export const Cielo = () => <Imagen id="cuest-fondo" clase="bqn-cielo" tamanos="(min-width: 700px) 560px, 100vw" inmediata />;

// El lobo de un paso: «a» pregunta; al contestar (si), «b», una vez
export function Lobo({ a, b = null, si = false, clase = '' }) {
  if (!hayImagen(a)) return null;
  const otro = b && hayImagen(b);
  return (
    <span class={`bqn-lobo ${clase}`} data-si={si && otro ? '' : undefined} data-pareja={otro ? '' : undefined} aria-hidden="true">
      <Imagen key={a} id={a} tamanos="240px" inmediata />
      {otro && <Imagen key={b} id={b} tamanos="240px" inmediata />}
    </span>
  );
}

// La barra que se carga: un disco a cada lado por paso terminado (el que acaba de entrar, deslizándose desde la punta)
const DISCOS = [[13, 52], [13, 52], [12, 44], [11, 36], [10, 28], [9, 20]];
export function BarraDiscos({ n, etiqueta, clase = '' }) {
  const antes = useRef(n);
  const nuevo = n > antes.current ? n - 1 : -1;
  antes.current = n;
  let x = 111;
  const sitio = DISCOS.map(([w, h]) => { x -= w + 2; return [x, w, h]; });
  return (
    <svg class={`bqn-barra ${clase}`} viewBox="0 0 340 56" role="img" aria-label={etiqueta}>
      <rect class="bqn-eje" x="4" y="25.5" width="332" height="5" rx="2.5" />
      <rect class="bqn-tope" x="111" y="20" width="6" height="16" rx="2" />
      <rect class="bqn-tope" x="223" y="20" width="6" height="16" rx="2" />
      {sitio.flatMap(([px, w, h], i) => [px, 340 - px - w].map((cx, lado) => (
        <rect key={`${i}-${lado}`} class={`bqn-disco d${i + 1}`} data-si={i < n ? '' : undefined} data-entra={i === nuevo ? (lado ? 'der' : 'izq') : undefined}
          x={cx} y={28 - h / 2} width={w} height={h} rx="3" />
      )))}
    </svg>
  );
}

// Los siete días: los que elige se llenan con un disco
export function SemanaDiscos({ id, valor = [], alCambiar }) {
  return (
    <div class="bqn-semana" role="group" aria-labelledby={id}>
      {DIAS.map(([k, t]) => (
        <button type="button" key={k} aria-label={t} aria-pressed={valor.includes(k) ? 'true' : 'false'} onClick={() => { vibrar('elegir'); alCambiar(k); }}>
          <i aria-hidden="true" /><span>{k}</span>
        </button>
      ))}
    </div>
  );
}

// Una tarjeta con su dibujo (o su icono): objetivos, sitios, material y volumen
export function Tarjeta({ elegida, alTocar, imagen = null, icono = null, tamanos = '160px', cinta = null, clase = '', children }) {
  const con = imagen && hayImagen(imagen);
  return (
    <button type="button" class={`bqn-tarjeta ${clase}`} aria-pressed={elegida ? 'true' : 'false'} data-dibujo={con ? '' : undefined} onClick={() => { vibrar('elegir'); alTocar(); }}>
      {con ? <Imagen id={imagen} tamanos={tamanos} inmediata /> : icono ? <span class="bqn-ico"><Icono n={icono} /></span> : null}
      <span class="bqn-tarjeta-t">{children}</span>
      {cinta && <span class="bqn-cinta">{cinta}</span>}
    </button>
  );
}

// El cuerpo, para tocar: se elige el músculo que cae debajo del dedo o, si no hay ninguno, el más cercano
const CERCA = [0, 7, 13].flatMap((r) => (r ? Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r]) : [[0, 0]]));
export function CuerpoTocar({ elegidos = [], alTocar }) {
  const tocar = (e) => {
    if (!e.target.closest('svg')) return;
    for (const [dx, dy] of CERCA) {
      const g = document.elementFromPoint(e.clientX + dx, e.clientY + dy)?.closest?.('.bqn-cuerpo [data-g]')?.dataset.g;
      if (g) { alTocar(g); return; }
    }
  };
  return (
    <div class="bqn-cuerpo" onClick={tocar}>
      <MapaVista series={Object.fromEntries(elegidos.map((g) => [g, 1]))} nivel={(n) => (n ? 4 : 0)} etiqueta="Tus músculos" leyenda={false} rotulos={false} alElegir={(g) => g && alTocar(g)} />
    </div>
  );
}

// Las preguntas abiertas, como un mensaje: tu coach pregunta (con su foto) y tú contestas
export function ConCoach({ children }) {
  const { api } = useApp();
  const foto = useCarga(() => api.fotoCoach().catch(() => null), [], { recuerdo: `foto-coach:${api.uid()}` });
  return (
    <div class="bqn-charla">
      <span class="bqn-charla-cara">{foto.datos ? <Avatar nombre="Tu coach" foto={foto.datos} /> : <img class="avatar-coach" src={LOBO} alt="" width="44" height="44" aria-hidden="true" />}</span>
      <div class="bqn-charla-hilo">{children}</div>
    </div>
  );
}
export const Pregunta = ({ id, texto, children }) => <div class="bqn-turno"><label class="bqn-globo" for={id}>{texto}</label>{children}</div>;
