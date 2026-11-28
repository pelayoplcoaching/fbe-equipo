// (v0.68) La bienvenida del día: la pantalla. Cuándo toca y lo que se guarda en el móvil, en ui/Bienvenida.jsx (que la
// carga en su trozo desde la v0.291).
import { tratoDe, saludoDeHora, bienvenidaPrimera, rematePorTono } from '../logica/trato.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { hoyISO } from '../logica/fechas.js';
import { LOBO_CAJA, loboD } from './lobo-trazo.js';
import { Icono, CifraSube, useApp, useCarga } from './comunes.jsx';
import { cuentaMeta } from '../logica/rumbo.js';
import { esCumple, porqueParaHoy, momentoBienvenida, textoMensajeCoach, mensajeDe } from '../logica/personal.js';
import { mensajeBienvenida, panelBienvenida, panelNutricion } from '../logica/bienvenida-panel.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { imagenBienvenida } from '../logica/imagenes.js';
import { apuntarCumple } from './app-movil.js';
import { ArteSesion } from './atleta/ArteSesion.jsx';
import { lanzarConfeti } from './confeti.js';
import { leerRecord, avisarAbierta } from './Bienvenida.jsx';
// (v0.143) la hora y el día del móvil (de viaje, «buenos días» cuando allí es por la mañana)
const horaDelMovil = () => new Date().getHours();
const sinMovimiento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Tanda 11 de diseño: el panel de debajo del saludo (logica/bienvenida.js: panelBienvenida y panelCoach). Solo pinta.
const ESTADO_SEMANA = { completa: 'completa', parcial: 'a medias', vacia: 'sin entrenar', sin: 'sin programa' };
// (belleza 412-414, v0.292) La llama de la racha crece con ella (nivel 0 a 4) y, dentro de su ficha, sus últimas doce
// semanas; el bloque, como capítulo (su nombre; en su primer día entra como un título).
function Cifra({ c, semanas = null, resumen = '' }) {
  return (
    <div class={`bdia-cifra bdia-cifra-${c.id}${c.estreno ? ' ini-estreno' : ''}${semanas ? ' ini-con-doce' : ''}`}>
      <dt>{c.etiqueta}</dt>
      <dd>
        <span class="bdia-cifra-v"><CifraSube texto={c.valor} clase="num" espera={420} />{c.de != null && <small>de {c.de}</small>}{c.id === 'racha' && c.valor > 0 && <span class="ini-llama" data-nivel={c.nivel || 0}><Icono n="llama" /></span>}</span>
        {c.puntos > 0 && <span class="bdia-puntos" aria-hidden="true">{Array.from({ length: c.puntos }, (_, i) => <i key={i} class={i < c.valor ? 'on' : ''} />)}</span>}
        {!c.puntos && c.barra != null && <span class="bdia-barra" aria-hidden="true"><i style={{ width: `${Math.round(Math.max(0, Math.min(1, c.barra)) * 100)}%` }} /></span>}
        {c.nombre && <span class="bdia-cifra-d ini-capitulo">{c.nombre}</span>}
        {c.detalle && <span class="bdia-cifra-d">{c.detalle}</span>}
        {semanas && <span class="bdia-semanas ini-doce" role="img" aria-label={`Tus últimas 12 semanas: ${resumen || 'sin sesiones'}`}>{semanas.map((s) => <i key={s.lunes} class={`${s.estado}${s.actual ? ' actual' : ''}`} />)}</span>}
      </dd>
    </div>
  );
}
function Tablero({ panel, alAbrirHito = null, hito = null }) {
  const { sesion, cifras, semanas, completas } = panel;
  const cuenta = (e) => semanas.filter((s) => s.estado === e).length;
  const resumen = semanas.length ? ['completa', 'parcial', 'vacia'].map((e) => [cuenta(e), ESTADO_SEMANA[e]]).filter(([n]) => n > 0).map(([n, t]) => `${n} ${t}${n > 1 && t === 'completa' ? 's' : ''}`).join(', ') : '';
  // (411) con los días de la semana a la vista, la semana va en su ficha (L M X J V S D) y las doce semanas, con la racha
  const tira = panel.tira?.length ? panel.tira : null;
  const cSemana = tira ? cifras.find((c) => c.id === 'semana') : null;
  const resto = cSemana ? cifras.filter((c) => c.id !== 'semana') : cifras;
  const doceDentro = !!cSemana && semanas.length > 0 && resto.some((c) => c.id === 'racha');
  return (
    <div class={`bdia-tablero${panel.modo ? ` ini-modo-${panel.modo}` : ''}`}>
      {/* (418) viene de un récord: su ficha, en dorado */}
      {panel.record && (
        <div class="bdia-sesion ini-record">
          <span class="ini-medalla" aria-hidden="true"><Icono n="trofeo" /></span>
          <span class="bdia-sobre">Récord</span>
          <strong>{panel.record.ejercicio}</strong>
        </div>
      )}
      {/* (437) el hito del día, aquí dentro: se abre desde su ficha en vez de salir encima */}
      {hito && alAbrirHito && (
        <button type="button" class="bdia-sesion ini-hito" onClick={alAbrirHito}>
          <span class="ini-medalla" aria-hidden="true"><Icono n="llama" /></span>
          <span class="bdia-sobre">Nuevo hito</span>
          <strong>¡{hito} semanas seguidas!</strong>
          <Icono n="derecha" />
        </button>
      )}
      {sesion && (
        <div class={`bdia-sesion${sesion.hecha ? ' ini-hecha' : ''}${sesion.arte ? ' ini-con-arte' : ''}`} data-bv-sesion="">
          {/* (410) con el dibujo de la sesión (el de su portada) y sus músculos en pastillas */}
          {sesion.arte && <ArteSesion nombre={sesion.arte.nombre} tipo={sesion.arte.tipo} patron={sesion.arte.patron} clase="hero-arte ini-arte" />}
          <span class="bdia-sobre">{sesion.sobre}</span>
          <strong>{sesion.titulo}</strong>
          {sesion.grupos?.length > 0 ? (
            <>
              {sesion.metaCorta && <span class="bdia-sesion-meta">{sesion.metaCorta}</span>}
              <span class="ini-pastillas">{sesion.grupos.slice(0, 4).map((g) => <span key={g}>{g}</span>)}</span>
            </>
          ) : sesion.meta && <span class="bdia-sesion-meta">{sesion.meta}</span>}
          {/* (416) ya hecha: con su sello */}
          {sesion.hecha && <span class="ini-sello"><Icono n="hecho" />Hecha</span>}
        </div>
      )}
      {cSemana && (
        <div class="bdia-doce ini-semana">
          <div class="bdia-doce-cab"><span class="bdia-sobre">Esta semana</span><span class="bdia-doce-n"><b class="num">{cSemana.valor}</b> de {cSemana.de}</span></div>
          <div class="ini-dias" role="img" aria-label={panel.tiraTexto || ''}>
            {tira.map((d, i) => <span key={d.iso} class={`ini-dia ini-dia-${d.estado}${d.hoy ? ' ini-dia-hoy' : ''}`} style={{ '--n': i }}><span>{d.letra}</span><i>{d.estado === 'hecho' ? <Icono n="hecho" /> : d.hoy && panel.modo === 'descanso' ? <Icono n="luna" /> : null}</i></span>)}
          </div>
        </div>
      )}
      {resto.length > 0 && <dl class={`bdia-cifras bdia-cifras-${resto.length}`}>{resto.map((c) => <Cifra key={c.id} c={c} semanas={doceDentro && c.id === 'racha' ? semanas : null} resumen={resumen} />)}</dl>}
      {!doceDentro && semanas.length > 0 && (
        <div class="bdia-doce">
          <div class="bdia-doce-cab"><span class="bdia-sobre">Últimas 12 semanas</span><span class="bdia-doce-n">{completas} {completas === 1 ? 'completa' : 'completas'}</span></div>
          <div class="bdia-semanas" role="img" aria-label={`Tus últimas 12 semanas: ${resumen || 'sin sesiones'}`}>
            {semanas.map((s) => <i key={s.lunes} class={`${s.estado}${s.actual ? ' actual' : ''}`} />)}
          </div>
        </div>
      )}
      {panel.dias?.length > 0 && (
        <div class="bdia-doce">
          <div class="bdia-doce-cab"><span class="bdia-sobre">Esta semana</span><span class="bdia-doce-n">{panel.enObjetivo} {panel.enObjetivo === 1 ? 'día' : 'días'} en objetivo</span></div>
          <div class="bdia-semanas bdia-dias" role="img" aria-label={`Tu semana, de lunes a domingo: ${panel.enObjetivo} ${panel.enObjetivo === 1 ? 'día' : 'días'} en objetivo`}>
            {panel.dias.map((d) => <i key={d.lunes} class={`${d.estado}${d.actual ? ' actual' : ''}`} />)}
          </div>
        </div>
      )}
    </div>
  );
}
const fechaCorta = () => { try { return new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date()).replace(/[.,]/g, ''); } catch { return ''; } };

// datos: null mientras carga; luego lo de mensajeBienvenida (sin el nombre ni el rol, que van aparte)
// panel: lo de panelBienvenida o panelCoach (o null: entonces, solo el saludo y el mensaje, como hasta la v0.87)
// (ilustraciones vivas) La luz de la hora, dibujada encima del fondo: por la mañana, dos rayos suaves que entran por la
// derecha; por la tarde, un resplandor cálido que respira; por la noche, estrellas que titilan. Solo adorno, y solo se
// mueve con transform y opacity (imagenes.css, bloque V); con «reducir movimiento» se queda quieta y tenue.
const ESTRELLAS_BDIA = [[8, 7, 2.2, 0], [22, 15, 1.6, 1.3], [37, 5, 1.4, .6], [52, 12, 2, 2.1], [66, 4, 1.5, .9], [79, 17, 1.8, 1.7], [91, 9, 2.4, .3], [14, 27, 1.4, 2.4], [45, 24, 1.6, 1.1], [72, 29, 1.3, .2], [88, 33, 1.7, 1.9], [30, 36, 1.2, .8], [58, 38, 1.5, 2.7], [96, 22, 1.3, 1.5]];
function LuzDelDia({ momento }) {
  return (
    <span class={`bdia-luz bdia-luz-${momento}`} aria-hidden="true">
      {momento === 'manana' && <><i class="bdia-rayo" /><i class="bdia-rayo" /><i class="bdia-rayo" /></>}
      {momento === 'noche' && ESTRELLAS_BDIA.map(([x, y, r, espera], i) => <i key={i} class="bdia-estrella" style={{ left: `${x}%`, top: `${y}%`, width: `${r * 2}px`, height: `${r * 2}px`, '--espera': `${espera}s`, '--dura': `${2.6 + (i % 5) * 0.55}s` }} />)}
    </span>
  );
}

// (belleza 433 y 434) El telón dura esto; mientras sube, el lobo de la marca viaja a la cabecera de Hoy en una ficha con
// el color de la noche (así se ve también sobre el fondo claro de Hoy) y, al llegar, deja paso al lobo de allí.
const TELON_MS = 340;
function viajeDelLobo(bienvenida) {
  try {
    const origen = bienvenida?.querySelector('[data-bv-marca] svg');
    const destino = [...document.querySelectorAll('.marca img')].find((d) => {
      const r = d.getBoundingClientRect();
      return !bienvenida.contains(d) && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    });
    if (!origen || !destino || typeof origen.animate !== 'function') return;
    const a = origen.getBoundingClientRect(), b = destino.getBoundingClientRect();
    if (!(a.width > 0) || !(b.width > 0)) return;
    const ficha = document.createElement('span');
    ficha.className = 'ini-lobo-viaja';
    ficha.setAttribute('aria-hidden', 'true');
    const copia = origen.cloneNode(true);
    copia.removeAttribute('class');
    ficha.appendChild(copia);
    Object.assign(ficha.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
    document.body.appendChild(ficha);
    origen.style.visibility = 'hidden';
    // (empieza con el lobo de la ficha justo encima del de la bienvenida, y a su tamaño)
    const dentro = copia.getBoundingClientRect();
    const k = dentro.width > 0 ? a.width / dentro.width : 1;
    const x = a.left + a.width / 2 - (b.left + b.width / 2), y = a.top + a.height / 2 - (b.top + b.height / 2);
    const anim = ficha.animate([
      { transform: `translate(${x}px, ${y}px) scale(${k})`, opacity: 1 },
      { transform: 'none', opacity: 1, offset: 0.8 },
      { transform: 'none', opacity: 0 },
    ], { duration: TELON_MS + 120, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
    let hecho = false;
    const fin = () => { if (hecho) return; hecho = true; ficha.remove(); };
    anim.finished.then(fin, fin);
    setTimeout(fin, TELON_MS + 400);
  } catch { /* sin viaje: el telón sube igual */ }
}

// (belleza 409) La ficha «Hoy» es la tarjeta de Hoy: al entrar, el nombre de la sesión sale de su ficha y viaja hasta el
// de la tarjeta grande de Hoy (que ya está debajo), mientras lo demás sube con el telón. Solo si es la misma sesión.
function viajeDeLaFicha(bienvenida) {
  try {
    const titulo = bienvenida?.querySelector('[data-bv-sesion] strong');
    const h2 = document.querySelector('.hero-dia h2');
    if (!titulo || !h2 || typeof titulo.animate !== 'function' || bienvenida.contains(h2) || titulo.textContent.trim() !== h2.textContent.trim()) return;
    const ta = titulo.getBoundingClientRect(), tb = h2.getBoundingClientRect();
    if (!(ta.height > 0) || !(tb.height > 0) || tb.top > window.innerHeight * 0.8 || tb.bottom < 0 || ta.bottom < 0 || ta.top > window.innerHeight) return;
    const cs = getComputedStyle(titulo);
    const copia = document.createElement('span');
    copia.className = 'ini-titulo-viaja';
    copia.setAttribute('aria-hidden', 'true');
    copia.textContent = titulo.textContent;
    Object.assign(copia.style, { left: `${ta.left}px`, top: `${ta.top}px`, width: `${ta.width}px`, fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStretch: cs.fontStretch, letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight });
    document.body.appendChild(copia);
    titulo.style.visibility = 'hidden';
    const k = Math.max(0.8, Math.min(1.7, parseFloat(getComputedStyle(h2).fontSize) / parseFloat(cs.fontSize) || 1));
    const anim = copia.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${tb.left - ta.left}px, ${tb.top - ta.top}px) scale(${k})`, opacity: 1, offset: 0.8 },
      { transform: `translate(${tb.left - ta.left}px, ${tb.top - ta.top}px) scale(${k})`, opacity: 0 },
    ], { duration: TELON_MS + 120, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
    let hecho = false;
    const fin = () => { if (hecho) return; hecho = true; copia.remove(); };
    anim.finished.then(fin, fin);
    setTimeout(fin, TELON_MS + 400);
  } catch { /* sin viaje: el telón sube igual */ }
}

// (belleza 401-450, tanda H; v0.291) marca: el nombre de su app («FBE Esencial» para quien va por su cuenta). alEmpezarSesion:
// si hoy toca y aún no está hecha, el botón principal lleva directo a la sesión («Empezar Torso B») y debajo queda «Ver mi
// día» (◆ 429, aprobada el 28/11/2026). La salida es un telón: la bienvenida sube y Hoy ya está debajo.
// (v0.292) hito: las semanas del hito de racha que hoy se estrena (va dentro, en su ficha) y alAbrirHito, que lo abre.
// paraPanel: con qué hacer el panel del atleta (lo de panelBienvenida o, con nutricion: true, lo de panelNutricion): se
// calcula aquí, en este trozo, y no al abrir la app; ajustarAnimo: para retocar su frase (FBE Esencial).
export function BienvenidaDia({ rol = 'atleta', nombre, atletaId = null, datos = null, panel: panelHecho = null, paraPanel = null, ajustarAnimo = null, alCerrar, marca = 'FBE Equipo', alEmpezarSesion = null, hito = null, alAbrirHito = null }) {
  const panel = panelHecho || (paraPanel ? (paraPanel.nutricion ? panelNutricion(paraPanel) : panelBienvenida(paraPanel)) : null);
  if (panel && ajustarAnimo) panel.animo = ajustarAnimo(panel.animo);
  const boton = useRef(null);
  // (404) en vertical, la escena del día entera (las doce verticales); apaisado o en el ordenador, la de siempre
  const [vertical] = useState(() => typeof window !== 'undefined' && window.innerHeight >= window.innerWidth);
  const idFondo = imagenBienvenida(horaDelMovil(), hoyISO(), { vertical });
  const enVertical = vertical && String(idFondo || '').startsWith('bienvenida-v-') && hayImagen(idFondo);
  // (433) el telón: al entrar, la bienvenida sube; lo de después (cerrar, abrir la sesión) pasa cuando ya no está
  const [saliendo, setSaliendo] = useState(false);
  const raiz = useRef(null);
  const salir = (despues, { conLobo = false } = {}) => {
    if (saliendo) return;
    if (sinMovimiento()) { despues(); return; }
    // (434) el lobo sigue el viaje: de la marca de la bienvenida a la de la cabecera de Hoy, que ya está debajo
    if (conLobo) { viajeDelLobo(raiz.current); viajeDeLaFicha(raiz.current); }
    setSaliendo(true);
    setTimeout(despues, TELON_MS);
  };
  useEffect(() => { avisarAbierta(true); return () => avisarAbierta(false); }, []);
  const [esperaLarga, setEsperaLarga] = useState(false);
  // (si tarda más de 4 s en cargar, «Empezar» igual: la bienvenida nunca te deja esperando)
  useEffect(() => { const t = setTimeout(() => setEsperaLarga(true), 4000); return () => clearTimeout(t); }, []);
  const listo = rol === 'coach' || !!datos || esperaLarga;
  const m = mensajeBienvenida({ rol, nombre, hoy: hoyISO(), record: atletaId ? leerRecord(atletaId) : null, ...(datos || {}) });
  // (v0.104) lo suyo: cómo quiere que le llamemos, su cumpleaños, su porqué (al volver tras unos días) y lo que su coach
  // dejó escrito para la vuelta o el cumpleaños. Sin nada de eso (o sin la 050), la de siempre.
  const { api } = useApp() || {};
  const conPersonal = rol === 'atleta' && !!atletaId && !!api;
  const extra = useCarga(() => (conPersonal ? Promise.all([api.personal().catch(() => null), api.mensajesCoach().catch(() => [])]) : Promise.resolve([null, []])), [atletaId, conPersonal]);
  const [personal, mensajesCoach] = extra.datos || [null, []];
  // (belleza 381) su cumpleaños (día y mes), apuntado en este móvil para la portada de ese día
  useEffect(() => { if (conPersonal && extra.datos) apuntarCumple(personal); }, [conPersonal, extra.datos]);
  const hoyM = hoyISO();
  const cumple = esCumple(personal, hoyM);
  // (423) tu cumpleaños: un confeti, una vez
  useEffect(() => {
    if (!cumple) return undefined;
    const t = setTimeout(() => lanzarConfeti({ vibracion: 'celebrar', momento: 'otros' }), 600);
    return () => clearTimeout(t);
  }, [cumple]);
  const nombreVisible = personal?.apodo || m.nombre;
  // (personalización 2) su género (si lo ha elegido), el saludo de su hora y de su día y su tono
  const trato = tratoDe(personal, nombre);
  const ahoraM = new Date();
  const deHora = rol === 'atleta' ? saludoDeHora({ hora: ahoraM.getHours(), dow: (ahoraM.getDay() + 6) % 7, costumbre: datos?.costumbre || null, primeraDeSemana: !!datos?.primeraDeSemana }, trato) : null;
  const saludo = cumple ? '¡Feliz cumpleaños,' : rol !== 'atleta' ? m.saludo : m.saludo === 'Hola,' ? bienvenidaPrimera(trato) : deHora.saludo;
  const mensajeVisible = rol === 'atleta' ? rematePorTono(trato, m.mensaje) : m.mensaje;
  const detalleVisible = m.detalle || deHora?.detalle || null;
  const porque = listo ? porqueParaHoy({ porque: personal?.porque, ultimoDia: datos?.ultimoDia, hoy: hoyM, haceMucho: !!datos?.haceMucho }) : null;
  const laMeta = rol === 'atleta' ? cuentaMeta(personal, hoyM) : null;
  const momento = listo ? momentoBienvenida({ cumple, ultimoDia: datos?.ultimoDia, hoy: hoyM, haceMucho: !!datos?.haceMucho, metaDias: laMeta?.dias ?? null }) : null;
  const delCoach = momento ? textoMensajeCoach(mensajeDe(mensajesCoach, momento), { nombre: nombreVisible, meta: laMeta?.nombre || '' }) : null;
  const conPanel = listo && !!panel && (panel.cifras?.length > 0 || !!panel.sesion);
  // En una pantalla baja el cuerpo se desliza (con «Empezar» siempre a la vista): entonces tiene que poder recibir el
  // foco, para deslizarlo con el teclado
  // (belleza 442, v0.292) Y antes de deslizar, se aprieta: si lo de dentro no cabe (un móvil bajo, la letra grande, la isla
  // y la barra de gestos del iPhone), primero menos aire, luego sin la racha ni el bloque y, al final, el nombre más
  // pequeño. Se mide lo que ocupa de verdad (sin contar lo que las piezas se mueven al entrar).
  const cuerpo = useRef(null);
  const [desliza, setDesliza] = useState(false);
  const [prieto, setPrieto] = useState(0);
  const nivel = useRef(0);
  useEffect(() => {
    const el = cuerpo.current;
    if (!el) return undefined;
    const mirar = () => {
      const fin = el.lastElementChild;
      const sobra = fin ? fin.offsetTop + fin.offsetHeight - el.offsetTop - el.clientHeight : 0;
      if (sobra > 1 && nivel.current < 3) { nivel.current += 1; setPrieto(nivel.current); return; }
      setDesliza(sobra > 1);
    };
    mirar();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mirar);
    ro?.observe(el);
    for (const h of el.children) ro?.observe(h);
    // (si la pantalla crece —se gira, se despliega—, se vuelve a empezar desde holgado)
    let alto = window.innerHeight;
    const alCambiar = () => { if (window.innerHeight > alto + 60) { nivel.current = 0; setPrieto(0); } alto = window.innerHeight; };
    window.addEventListener('resize', alCambiar);
    return () => { ro?.disconnect(); window.removeEventListener('resize', alCambiar); };
  }, [conPanel, prieto]);
  useEffect(() => { if (listo) boton.current?.focus(); }, [listo]);
  useEffect(() => {
    const al = (e) => { if (e.key === 'Escape' && listo) salir(alCerrar, { conLobo: true }); };
    document.addEventListener('keydown', al);
    return () => document.removeEventListener('keydown', al);
  }, [listo]);
  const aLaSesion = listo && rol === 'atleta' && !!alEmpezarSesion && datos?.estado === 'entreno' && !!panel?.sesion?.titulo;
  const letras = Math.max(3, Math.min(14, String(nombreVisible || '').length));
  return (
    <div class={`bdia${conPanel ? ' bdia-con-panel' : ''}${enVertical ? ' ini-vertical' : ''}${saliendo ? ' ini-sale' : ''}`} data-bv="" data-prieto={prieto || undefined} ref={raiz} role="dialog" aria-modal="true" aria-labelledby="bdia-titulo" aria-describedby="bdia-mensaje">
      {/* (imágenes) de fondo, la mañana, la tarde o la noche según la hora y la estación: en vertical, la escena entera */}
      <Imagen id={idFondo} clase="bdia-fondo" tamanos="100vw" prioridad={enVertical} />
      {!enVertical && hayImagen(idFondo) && <LuzDelDia momento={imagenBienvenida(horaDelMovil()).replace('bienvenida-', '')} />}
      {enVertical && <span class="ini-velo" aria-hidden="true" />}
      <div class="bdia-cuerpo" ref={cuerpo} {...(desliza ? { tabIndex: 0, role: 'group', 'aria-label': 'Tu resumen de hoy' } : {})}>
        <div class="bdia-arriba">
          <span class="bdia-marca" data-bv-marca=""><svg viewBox={LOBO_CAJA} aria-hidden="true" focusable="false"><path fill-rule="evenodd" d={loboD()} /></svg>{marca}</span>
          <span class="bdia-fecha">{fechaCorta()}</span>
        </div>
        <h1 id="bdia-titulo"><span class="bdia-saludo">{saludo}</span> <span class="bdia-nombre ini-brillo" style={{ '--ini-letras': letras }}>{nombreVisible}</span></h1>
        <p id="bdia-mensaje" class="bdia-mensaje" aria-live="polite">{listo ? mensajeVisible : 'Preparando tu día…'}</p>
        {/* (426) lo de tu coach, como en Mensajes: su marca y una burbuja; (427) tu porqué, como una cita */}
        {delCoach && (
          <div class="bdia-coach ini-burbuja">
            <span class="ini-avatar" aria-hidden="true"><svg viewBox={LOBO_CAJA} focusable="false"><path fill-rule="evenodd" d={loboD()} /></svg></span>
            <p><span class="bdia-sobre">{marca === 'FBE Esencial' ? 'Pelayo' : 'Tu coach'}</span>{delCoach}</p>
          </div>
        )}
        {porque && <p class="bdia-porque ini-cita"><span class="bdia-sobre">Tu porqué</span><span class="ini-cita-t">{porque}</span></p>}
        {/* (con el panel, la racha y lo que toca ya van en él: el detalle sobraría) */}
        {listo && !conPanel && detalleVisible && <p class="bdia-detalle">{detalleVisible}</p>}
        {conPanel && <Tablero panel={panel} hito={listo ? hito : null} alAbrirHito={alAbrirHito ? () => salir(alAbrirHito) : null} />}
      </div>
      <div class="ini-acciones">
        {/* (415) el motivo para entrar, con su icono y pegado encima del botón */}
        {conPanel && panel.animo && <p class="bdia-animo ini-motivo"><Icono n={panel.modo === 'semana' || /seguidas|racha/.test(panel.animo) ? 'llama' : 'estrella'} />{panel.animo}</p>}
        {/* (430) mientras carga, el botón se llena; (429) si hoy toca, directo a la sesión */}
        <button ref={boton} class="bdia-empezar" disabled={!listo} onClick={() => (aLaSesion ? salir(() => { alCerrar(); alEmpezarSesion(); }) : salir(alCerrar, { conLobo: true }))}>
          {!listo && <i class="ini-carga" aria-hidden="true" />}
          <span class="ini-rotulo">{!listo ? 'Cargando…' : aLaSesion ? `Empezar ${panel.sesion.titulo}` : 'Empezar'}</span>
        </button>
        {aLaSesion && <button class="ini-ver" onClick={() => salir(alCerrar, { conLobo: true })}>Ver mi día</button>}
      </div>
    </div>
  );
}
