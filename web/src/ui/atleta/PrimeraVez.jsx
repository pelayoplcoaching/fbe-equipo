// (belleza 471 a 476, v0.295) Las pantallas de la primera vez, en su trozo (ui/atleta/Bienvenida.jsx las pide al hacer falta):
// solo se ven una vez en la vida de una cuenta. Los dibujos van a sangre (sin marco), los pasos se pasan con el dedo (con
// rebote en los extremos; con «Solo botones», solo con los botones y las flechas), cada paso entra por tiempos y, al acabar,
// «Tu primera sesión te espera»: la ficha de la sesión y el botón que lleva a ella.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, Capa } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenPrimerosPasos, imagenComida } from '../../logica/imagenes.js';
import { soloBotones } from '../ajustes.js';
import { vibrar } from '../hapticos.js';
import { lanzarConfeti } from '../confeti.js';
import { ArteSesion } from './ArteSesion.jsx';
import { esIosNavegador } from './Bienvenida.jsx';

// ---------- Bienvenida: cuatro pantallas la primera vez que entra un atleta nuevo ----------
const DIBUJOS = {
  programa: (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <rect x="62" y="6" width="76" height="138" rx="14" class="b-marco" />
      <rect x="70" y="22" width="60" height="8" rx="4" class="b-tinta" />
      {[['b-rojo', 44], ['b-azul', 70], ['b-amarillo', 96], ['b-verde', 122]].map(([c, y]) => (
        <g key={y}>
          <rect x="70" y={y - 9} width="60" height="20" rx="6" class="b-hoja" />
          <circle cx="79" cy={y + 1} r="4.5" class={c} />
          <rect x="88" y={y - 3} width="34" height="5" rx="2.5" class="b-linea" />
          <rect x="88" y={y + 4} width="22" height="4" rx="2" class="b-linea-suave" />
        </g>
      ))}
    </svg>
  ),
  serie: (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <rect x="18" y="48" width="58" height="54" rx="12" class="b-hoja" />
      <text x="47" y="84" text-anchor="middle" class="b-cifra">62,5</text>
      <rect x="84" y="48" width="44" height="54" rx="12" class="b-hoja" />
      <text x="106" y="84" text-anchor="middle" class="b-cifra">8</text>
      <rect x="138" y="48" width="44" height="54" rx="12" class="b-ok" />
      <path d="M149 76l8 8 15-17" class="b-check" />
      <text x="47" y="40" text-anchor="middle" class="b-etq">kg</text>
      <text x="106" y="40" text-anchor="middle" class="b-etq">reps</text>
    </svg>
  ),
  coach: (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <path d="M22 26h104a10 10 0 0 1 10 10v28a10 10 0 0 1-10 10H50l-16 14v-14H22a10 10 0 0 1-10-10V36a10 10 0 0 1 10-10z" class="b-hoja" />
      <rect x="26" y="40" width="80" height="6" rx="3" class="b-linea" />
      <rect x="26" y="52" width="58" height="6" rx="3" class="b-linea-suave" />
      <path d="M178 70H76a10 10 0 0 0-10 10v28a10 10 0 0 0 10 10h76l16 14v-14h10a10 10 0 0 0 10-10V80a10 10 0 0 0-10-10z" class="b-morado" />
      <rect x="80" y="84" width="84" height="6" rx="3" class="b-sobre" />
      <rect x="80" y="96" width="56" height="6" rx="3" class="b-sobre" opacity=".7" />
    </svg>
  ),
  instalar: (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <rect x="62" y="6" width="76" height="138" rx="14" class="b-marco" />
      {[0, 1, 2].flatMap((f) => [0, 1, 2].map((c) => (
        f === 1 && c === 1
          ? <g key={`${f}${c}`}><rect x="89" y="58" width="22" height="22" rx="6" class="b-morado" /><circle cx="100" cy="69" r="4.5" class="b-sobre" /></g>
          : <rect key={`${f}${c}`} x={71 + c * 18 + (c ? c * 0 : 0)} y={30 + f * 28} width="16" height="16" rx="5" class="b-linea-suave" />
      )))}
      <path d="M100 112v18M92 122l8 8 8-8" class="b-flecha" />
    </svg>
  ),
};

// v0.50: en su capa (en <body>), como las hojas
export function Bienvenida(props) { return <Capa><BienvenidaPantalla {...props} /></Capa>; }
// (FBE Esencial) suyo: va por su cuenta: sin conversación con su coach; su plan lo prepara la app (su bienvenida propia,
// con su lunes y los avisos, va en Esencial.jsx y usa estas mismas pantallas)
function BienvenidaPantalla({ nombre, alTerminar, suyo = false, nutricion = false }) {
  const ios = esIosNavegador();
  const foto = (toma) => (hayImagen(imagenComida(toma)) ? <Imagen id={imagenComida(toma)} clase="bienvenida-foto" tamanos="(min-width: 500px) 460px, 100vw" prioridad /> : 'programa');
  const instalar = { dibujo: 'instalar', instalar: true, titulo: 'Tenla a mano', texto: ios ? 'En Safari, toca Compartir y luego «Añadir a pantalla de inicio». Se abrirá como una app.' : 'En Chrome, toca el menú ⋮ y luego «Instalar aplicación». Se abrirá como una app.' };
  // (análisis 8/12) quien solo lleva nutrición: su menú, cómo apuntar lo que come y su coach (sin series ni ejercicios)
  if (nutricion) {
    return <Pantallas pantallas={[
      { dibujo: foto('desayuno'), titulo: `Hola, ${nombre}`, texto: 'Aquí tienes tu nutrición: tu menú de cada día, tus recetas y la lista de la compra.' },
      { dibujo: foto('comida'), titulo: 'Marca lo que comes', texto: 'En Hoy, toca cada comida al hacerla. Si comes fuera o prefieres hacerle una foto al plato, también vale.' },
      { dibujo: 'coach', titulo: 'Habla con tu coach', texto: 'Cada check-in tiene su conversación. Cuéntale cambios, dudas o cómo te sienta el plan.' },
      instalar,
    ]} alTerminar={alTerminar} />;
  }
  const pantallas = [
    suyo ? { dibujo: 'programa', titulo: `Hola, ${nombre}`, texto: 'Aquí tendrás tu plan: cada sesión con sus ejercicios y sus series. Lo primero, tu cuestionario: con él, la app te lo prepara.' }
      : { dibujo: 'programa', titulo: `Hola, ${nombre}`, texto: 'Aquí tienes tu programa: cada sesión con sus ejercicios, series y cargas. El disco de color marca la prioridad de cada ejercicio.' },
    { dibujo: 'serie', titulo: 'Apunta cada serie', texto: 'Kilos, repeticiones y cuánto te ha costado. Si haces justo lo que te propone la app, basta con tocar ✓. Funciona aunque el gimnasio no tenga cobertura.' },
    suyo ? { dibujo: 'coach', titulo: 'Cada semana, la siguiente', texto: 'Con lo que apuntas, la app te prepara la semana siguiente con las reglas de progresión de Pelayo. Y una vez por semana, tu check-in: cómo vas y si algo te molesta.' }
      : { dibujo: 'coach', titulo: 'Habla con tu coach', texto: 'Cada sesión y cada check-in tienen su conversación. Cuéntale cambios, dudas o molestias, o mándale un vídeo para que te corrija la técnica.' },
    { dibujo: 'instalar', instalar: true, titulo: 'Tenla a mano', texto: ios ? 'En Safari, toca Compartir y luego «Añadir a pantalla de inicio». Se abrirá como una app.' : 'En Chrome, toca el menú ⋮ y luego «Instalar aplicación». Se abrirá como una app.' },
  ];
  return <Pantallas pantallas={pantallas} alTerminar={alTerminar} />;
}

// Las pantallas de una bienvenida: { dibujo (el nombre de uno de DIBUJOS o el propio dibujo), titulo, texto, extra (lo que
// va debajo del texto), instalar (en esa pantalla, el botón «Instalar» si el navegador lo ofrece) }
const PASO_PX = 56;
export function Pantallas({ pantallas, alTerminar, etiqueta = 'Bienvenida a FBE Equipo' }) {
  const ios = esIosNavegador();
  const [i, setI] = useState(0);
  // (474) hacia dónde se ha pasado: el paso nuevo entra por ese lado
  const [dir, setDir] = useState(1);
  const ultima = i === pantallas.length - 1;
  const caja = useRef(null);
  const cuerpo = useRef(null);
  const estado = useRef({ i: 0, n: pantallas.length });
  estado.current = { i, n: pantallas.length };
  const ir = (k) => { const { i: de, n } = estado.current; const a = Math.max(0, Math.min(n - 1, k)); if (a !== de) { setDir(a > de ? 1 : -1); setI(a); } };
  useEffect(() => { caja.current?.focus(); }, []);
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') alTerminar(); if (e.key === 'ArrowRight') ir(estado.current.i + 1); if (e.key === 'ArrowLeft') ir(estado.current.i - 1); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  // (473) Los pasos se pasan con el dedo: el paso sigue al dedo; al soltar, si ha pasado de un tramo (o va deprisa), cambia; si
  // no, vuelve. En los extremos, cede un poco y rebota. Nunca con «Solo botones», ni con el ratón, ni empezando en un botón.
  const gesto = useRef(null);
  const alBajar = (e) => {
    if (soloBotones() || e.pointerType === 'mouse' || !e.isPrimary || e.target.closest?.('button, a, input, select, textarea, label')) return;
    gesto.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, va: null };
  };
  const alMover = (e) => {
    const g = gesto.current; const el = cuerpo.current;
    if (!g || !el) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (g.va === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.va = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!g.va) { gesto.current = null; return; }
      el.classList.remove('prm-vuelve');
    }
    const borde = (dx > 0 && estado.current.i === 0) || (dx < 0 && estado.current.i === estado.current.n - 1);
    g.dx = borde ? dx * 0.3 : dx;
    el.style.transform = `translateX(${Math.round(g.dx)}px)`;
  };
  const alSoltar = (e) => {
    const g = gesto.current; const el = cuerpo.current;
    gesto.current = null;
    if (!g || !g.va || !el) return;
    const v = g.dx / Math.max(1, e.timeStamp - g.t);
    const { i: de, n } = estado.current;
    const a = e.type === 'pointerup' && (g.dx < -PASO_PX || v < -0.5) && de < n - 1 ? de + 1 : e.type === 'pointerup' && (g.dx > PASO_PX || v > 0.5) && de > 0 ? de - 1 : de;
    if (a !== de) { vibrar('elegir'); ir(a); return; }
    // (se queda: vuelve a su sitio, con su rebote)
    el.classList.add('prm-vuelve');
    el.style.transform = '';
  };
  const p = pantallas[i];
  const prompt = typeof window !== 'undefined' ? window.__fbeInstalar : null;
  const clave = typeof p.dibujo === 'string' ? p.dibujo : null;
  // (472) con su ilustración (la del paso o la que trae la pantalla), a sangre; el dibujo de línea, en su ficha
  const conFoto = clave ? hayImagen(imagenPrimerosPasos(clave)) : p.dibujo?.type === Imagen;
  return (
    <div class="bienvenida prm" role="dialog" aria-modal="true" aria-label={etiqueta} tabIndex={-1} ref={caja} data-sin-deslizar=""
      onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar}>
      <button class="btn-texto bienvenida-saltar prm-saltar" onClick={alTerminar}>Saltar</button>
      <div class={`bienvenida-cuerpo prm-cuerpo${conFoto ? ' prm-alto' : ''}${dir < 0 ? ' prm-atras' : ''}`} key={i} ref={cuerpo}>
        {/* (imágenes) el programa, la puerta del gimnasio y la mesa del check-in; la de instalar, con su dibujo */}
        <div class={`bienvenida-dibujo ${conFoto ? 'con-foto prm-sangre' : 'prm-ficha'}`}>
          {clave ? <Imagen id={imagenPrimerosPasos(clave)} clase="bienvenida-foto" tamanos="(min-width: 500px) 460px, 100vw" prioridad alternativa={DIBUJOS[clave]} /> : p.dibujo}
        </div>
        <h2>{p.titulo}</h2>
        {p.texto && <p>{p.texto}</p>}
        {p.extra}
      </div>
      <div class="bienvenida-pie">
        <div class="bienvenida-puntos" role="img" aria-label={`Pantalla ${i + 1} de ${pantallas.length}`}>
          {pantallas.map((_, k) => <span key={k} class={k === i ? 'actual' : ''} />)}
        </div>
        {p.instalar && prompt && !ios && (
          <button class="btn btn-grande" onClick={async () => { try { await prompt.prompt(); } catch { /* */ } window.__fbeInstalar = null; }}><Icono n="movil" /> Instalar</button>
        )}
        <button class="btn btn-primario btn-grande" onClick={() => (ultima ? alTerminar() : ir(i + 1))}>{ultima ? 'Empezar' : 'Siguiente'}</button>
      </div>
    </div>
  );
}

// (476) Al acabar, «Tu primera sesión te espera»: la ficha de la sesión, un confeti contenido y el botón que lleva a ella
// (debajo, «Ver mi día»). Solo si hoy hay sesión que empezar.
export function PrimeraSesion({ sesion, alEmpezar, alVer }) {
  const caja = useRef(null);
  useEffect(() => {
    caja.current?.focus();
    const t = setTimeout(() => lanzarConfeti({ vibracion: 'celebrar', momento: 'otros' }), 450);
    const tecla = (e) => { if (e.key === 'Escape') alVer(); };
    document.addEventListener('keydown', tecla);
    return () => { clearTimeout(t); document.removeEventListener('keydown', tecla); };
  }, []);
  return (
    <Capa>
      <section class="bienvenida prm prm-fin" role="dialog" aria-modal="true" aria-label="Tu primera sesión te espera" tabIndex={-1} ref={caja} data-sin-deslizar="">
        <div class="bienvenida-cuerpo prm-cuerpo">
          <h2>Tu primera sesión te espera</h2>
          <div class="prm-sesion">
            {sesion.arte && <ArteSesion nombre={sesion.arte.nombre} tipo={sesion.arte.tipo} patron={sesion.arte.patron} clase="hero-arte prm-arte" />}
            <strong class="prm-sesion-t">{sesion.titulo}</strong>
            {sesion.meta && <span class="prm-sesion-m">{sesion.meta}</span>}
          </div>
        </div>
        <div class="bienvenida-pie">
          <button class="btn btn-primario btn-grande" onClick={alEmpezar}><Icono n="play" /> Empezar {sesion.titulo}</button>
          <button class="btn-texto prm-ver" onClick={alVer}>Ver mi día</button>
        </div>
      </section>
    </Capa>
  );
}
