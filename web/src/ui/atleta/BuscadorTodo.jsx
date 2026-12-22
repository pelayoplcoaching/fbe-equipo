// (tacto 243, v0.273) Un solo buscador, en «Más»: tus sesiones, tus ejercicios, las recetas, las guías, las secciones y
// los ajustes, desde el mismo sitio. Una sesión se abre; un ejercicio enseña su ficha (gráficas, récords e historial);
// una receta o una guía llevan a su pantalla con el texto ya buscado; un ajuste, a Ajustes, con su fila a la vista.
// Va aparte: se pide al tocar «Buscar en la app».
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Grafica } from '../comunes.jsx';
import { FichaEjercicio } from '../FichaEjercicio.jsx';
import { listaGuias, guiasConTexto, todasLasFichas } from '../../datos/guias.js';
import { fmtConDia } from '../../logica/fechas.js';
import { buscarTodo, ejerciciosDeHistorial } from '../../logica/buscar-todo.js';
import { pedirBusqueda } from '../busqueda-pedida.js';
// (IA del iPhone, segunda tanda, 14/12/2026) «Pregunta a tu historial»: «¿cuánto hice en peso muerto en octubre?»
import { leerPregunta, pareceDePregunta, responderHistorial, leerRespuestaHistorial } from '../../logica/ia-historial.js';
// (21/12/2026) y mucho más: si has mejorado, un periodo contra otro, tu mejor semana, un músculo… con su gráfica
import { QUE_MAS, leerPreguntaMas, responderHistorialMas, instruccionesMas, leerRespuestaMas } from '../../logica/ia-historial-mas.js';
import { vista } from '../../logica/unidades.js';
import { indexar, parecidos, documentos, recetasDe, leerIntencion } from '../../logica/por-significado.js';
import { hoyISO } from '../../logica/fechas.js';
import { pluginNativo } from '../nativo.js';
import { sinBarraTeclado } from '../teclado-nativo.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
// (IA del iPhone, tercera tanda) «Pregunta a las guías» y preguntar hablando
import { pareceDeGuias, parrafosDeGuias, candidatosGuias, INSTRUCCIONES_GUIAS, textoParaGuias, leerParrafoElegido } from '../../logica/ia-guias.js';
import { GUIAS_CON_COACH } from '../../logica/guias.js';
import { Dictar } from '../Dictar.jsx';
import { perezoso } from '../perezoso.jsx';
const LectorGuia = perezoso(() => import('../Guias.jsx'), 'LectorGuia', { mientras: null });
const HojaFichaGuia = perezoso(() => import('../Guias.jsx'), 'HojaFichaGuia', { mientras: null });
// (su ilustración viaja con este trozo, como las de la IA del iPhone)
anadirImagenes(LISTA_TROZOS);

// La gráfica de la respuesta: una línea (con la de siempre) o barras con su nombre y su cifra
function GraficaResp({ g, titulo }) {
  if (!g) return null;
  if (g.tipo === 'linea') return <Grafica puntos={g.puntos} unidad={g.unidad} alto={130} dec={1} etiqueta={titulo} />;
  const max = Math.max(...g.filas.map((f) => f.n), 0) || 1;
  return (
    <ul class="bus-barras" aria-label="Gráfica">
      {g.filas.map((f, i) => <li key={i} data-si={f.si ? '' : undefined}><span class="mini bus-barra-t">{f.t}</span><span class="bus-barra" aria-hidden="true"><i style={{ width: `${Math.max(f.n > 0 ? 3 : 0, (f.n / max) * 100)}%` }} /></span><span class="mini num bus-barra-n">{f.txt}</span></li>)}
    </ul>
  );
}

// secciones: [[id, texto, icono]] (todas sus pestañas); irA(id); abrirSesion(id); alCerrar(); leerRecetas(): las del
// recetario (la pide AtletaApp, que ya tiene ese módulo: importarlo aquí lo sacaría a un archivo más del arranque)
export function BuscadorTodo({ secciones, irA, abrirSesion, alCerrar, leerRecetas, pregunta = null, manual = null }) {
  const { api, atleta, backend } = useApp();
  // (IA del iPhone, tercera tanda) pregunta: lo que se le dijo a Siri; se pregunta en cuanto se sabe si hay modelo
  // (21/12/2026) «ejercicio:press-banca» (del buscador del iPhone o de Siri): su ficha, abierta
  const deFuera = /^ejercicio:(.+)$/.exec(pregunta || '')?.[1] || null;
  const [q, setQ] = useState(deFuera ? '' : pregunta || '');
  const [ejercicio, setEjercicio] = useState(null);
  // Pregunta a tu historial: lo que entendió el modelo (para ese texto), el ejercicio elegido a mano y si hay modelo
  const [deIA, setDeIA] = useState(null);
  const [otro, setOtro] = useState(null);
  const [modelo, setModelo] = useState(null);
  const [pensando, setPensando] = useState(false);
  // Pregunta a las guías: { q, p } (el párrafo elegido) o { q, nada }; el que se está leyendo; y lo dicho por voz
  const [deGuias, setDeGuias] = useState(null);
  const [leyendo, setLeyendo] = useState(null);
  const [dicho, setDicho] = useState(0);
  const [volverBarra] = useState(sinBarraTeclado);
  useEffect(() => volverBarra, []);
  const entrada = useRef(null);
  const hay = (id) => secciones.some(([t]) => t === id);
  // Lo que se busca se pide una vez, al abrirlo (lo que ya estaba pedido en otra pantalla sale de lo recordado)
  const d = useCarga(() => Promise.all([
    api.entrenamientos(atleta.id).catch(() => []),
    api.historial(atleta.id).catch(() => []),
    hay('recetas') && leerRecetas ? leerRecetas().then((r) => r?.recetas || []).catch(() => []) : Promise.resolve([]),
    hay('aprende') ? listaGuias({ backend }).then((gs) => gs.filter((g) => g.publicada)).catch(() => []) : Promise.resolve([]),
  ]).then(([sesiones, series, recetas, guias]) => ({ sesiones, series, ejercicios: ejerciciosDeHistorial(series), recetas, guias })), [atleta.id]);
  useEffect(() => { if (!deFuera) entrada.current?.focus({ preventScroll: true }); }, []);
  // Los ejercicios que ha hecho, al buscador del iPhone (solo en la app; solo el nombre)
  useEffect(() => {
    const l = d.datos?.ejercicios;
    if (!l?.length || (!deFuera && !pluginNativo('FbeApp'))) return;
    import('../app-extra.js').then((m) => {
      if (deFuera) { const e = l.find((x) => m.slugReceta(x.nombre) === deFuera); if (e) { setQ(e.nombre); setEjercicio(e); } }
      return m.indexarEjercicios(l, { series: d.datos.series });
    }).catch(() => {});
  }, [!!d.datos]);
  useEffect(() => {
    if (!pluginNativo('FbeApp')?.iaResponder) return undefined;
    let vivo = true;
    import('../../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const hoy = hoyISO();
  const texto = q.trim();
  const local = useMemo(() => (d.datos ? leerPreguntaMas(texto, { ejercicios: d.datos.ejercicios, hoy }) || leerPregunta(texto, { ejercicios: d.datos.ejercicios, hoy }) : null), [texto, d.datos, hoy]);
  // (tanda de diciembre) una pregunta de cómo se hace algo («¿cómo respiro en la sentadilla?») va a las guías aunque nombre
  // un ejercicio tuyo; lo de tu historial («¿cuánto levanté…?») sigue yendo a tu historial
  const aGuias = modelo === 'si' && hay('aprende') && pareceDeGuias(texto);
  let consulta = aGuias ? null : local || (deIA && deIA.q === texto ? deIA.consulta : null);
  if (consulta && otro && otro.q === texto) consulta = { ...consulta, ejercicio: otro.ejercicio, otros: [consulta.ejercicio, ...consulta.otros].filter((e) => e && e.id !== otro.ejercicio.id).slice(0, 3) };
  const respuesta = useMemo(() => (!consulta || !d.datos ? null : QUE_MAS.includes(consulta.que) ? responderHistorialMas(consulta, { series: d.datos.series, sesiones: d.datos.sesiones, hoy, enKg: vista })
    : responderHistorial(consulta, { series: d.datos.series, sesiones: d.datos.sesiones, hoy })), [consulta?.ejercicio?.id, consulta?.periodo?.desde, consulta?.periodo?.hasta, consulta?.contra?.desde, consulta?.metrica, consulta?.grupo, consulta?.reps, consulta?.que, !!consulta, d.datos]);
  const conGuias = !consulta && aGuias;
  const puedePreguntar = !consulta && modelo === 'si' && !!d.datos && pareceDePregunta(texto) && !conGuias;
  // El párrafo de las guías que responde: el lector saca los que comparten palabras; el iPhone elige uno (o ninguno)
  const buscarEnGuias = async () => {
    if (!conGuias || pensando) return;
    const pedido = texto;
    setPensando(true);
    try {
      const suyo = atleta?.modalidad === 'por_su_cuenta';
      const [gs, fs] = await Promise.all([guiasConTexto({ backend }).catch(() => []), todasLasFichas({ backend }, { conFicha: true }).catch(() => [])]);
      const publicadas = gs.filter((g) => g.publicada && !(suyo && GUIAS_CON_COACH.includes(g.clave)));
      const ids = new Set(publicadas.map((g) => g.id));
      const cands = candidatosGuias(parrafosDeGuias(publicadas, fs.filter((f) => ids.has(f.guia_id))), pedido);
      let p = null;
      if (cands.length) {
        const m = await import('../../datos/ia-iphone.js');
        p = leerParrafoElegido(await m.responder(INSTRUCCIONES_GUIAS, textoParaGuias(pedido, cands), { tope: 10 }), cands);
      }
      setDeGuias(p ? { q: pedido, p } : { q: pedido, nada: true });
    } catch { setDeGuias({ q: pedido, nada: true }); }
    setPensando(false);
  };
  const preguntar = async () => {
    if (!puedePreguntar || pensando) return;
    const pedido = texto;
    setPensando(true);
    try {
      const m = await import('../../datos/ia-iphone.js');
      const r = await m.responder(instruccionesMas(d.datos.ejercicios, hoy), pedido, { tope: 90 });
      const c = r ? leerRespuestaMas(r, { ejercicios: d.datos.ejercicios, hoy }) || leerRespuestaHistorial(r, { ejercicios: d.datos.ejercicios, hoy }) : null;
      setDeIA({ q: pedido, consulta: c, fallo: !c });
    } catch { setDeIA({ q: pedido, consulta: null, fallo: true }); }
    setPensando(false);
  };
  // (manual de la app) sus fichas, si se ve (manual: a quién, o null); el texto del manual va en su trozo, al buscar
  const [fichasManual, setFichasManual] = useState([]);
  useEffect(() => { if (manual) import('../../logica/manual.js').then((m) => setFichasManual(m.fichasParaBuscar(manual))).catch(() => {}); }, [!!manual]);
  const grupos = useMemo(() => buscarTodo(q, { secciones, manual: fichasManual, ...(d.datos || {}) }, { fecha: fmtConDia }), [q, d.datos, secciones, fichasManual]);
  // Lo dicho por voz, como si lo hubiera escrito y pulsado buscar
  useEffect(() => { if (!dicho) return; if (conGuias) buscarEnGuias(); else if (puedePreguntar) preguntar(); }, [dicho]);
  useEffect(() => { if (pregunta && !deFuera && modelo === 'si' && d.datos) setDicho((n) => n + 1); }, [modelo === 'si' && !!d.datos]);
  const guiaAqui = deGuias && deGuias.q === texto ? deGuias : null;
  const abrir = (it) => {
    if (it.tipo === 'ejercicio') { setEjercicio(it.dato); return; }
    if (it.tipo === 'parrafo') { setLeyendo(it.dato); return; }
    alCerrar();
    if (it.tipo === 'sesion') abrirSesion(it.id);
    else if (it.tipo === 'seccion') irA(it.id);
    else if (it.tipo === 'manual') location.hash = `#manual/${it.id}`;
    else if (it.tipo === 'protocolo') location.hash = `#protocolo/${it.id}`;
    else if (it.tipo === 'receta') { pedirBusqueda('recetas', it.titulo); irA('recetas'); }
    else if (it.tipo === 'guia') { pedirBusqueda('aprende', it.titulo); irA('aprende'); }
    else if (it.tipo === 'ajuste') {
      location.hash = '#ajustes';
      // (su fila, a la vista y marcada un instante, en cuanto Ajustes esté pintado)
      const fin = Date.now() + 4000;
      const mirar = () => {
        const el = it.ancla ? document.getElementById(it.ancla) : [...document.querySelectorAll('main .fila-ios, main li')].find((x) => x.textContent.trim().startsWith(it.titulo.split(' (')[0]));
        const fila = el?.closest('li, .fila-ios, label') || el;
        if (!fila) { if (Date.now() < fin) setTimeout(mirar, 150); return; }
        fila.scrollIntoView({ block: 'center', behavior: 'auto' });
        try { fila.animate([{ outline: '2px solid var(--morado)', outlineOffset: '2px' }, { outline: '2px solid transparent', outlineOffset: '2px' }], { duration: 1400, easing: 'ease-out' }); } catch { /* sin marca */ }
      };
      setTimeout(mirar, 350);
    }
  };
  const escrito = q.trim().length >= 2;
  // (21/12/2026) Por lo que quiere decir: cuando lo de siempre casi no encuentra nada, el texto entero del manual, las guías,
  // las fichas y los protocolos (logica/por-significado.js); se pide la primera vez que hace falta (si ya sale un ajuste, es lo que se buscaba). Y las recetas, con lo que pide
  const pocos = escrito && !respuesta && !guiaAqui?.p && grupos.reduce((t, g) => t + g.total, 0) < 3 && !grupos.some((g) => g.grupo === 'Ajustes') && leerIntencion(texto).length > 0;
  const [indice, setIndice] = useState(null);
  const pedido = useRef(false);
  useEffect(() => {
    if (!pocos || pedido.current) return;
    pedido.current = true;
    (async () => {
      const suyo = atleta?.modalidad === 'por_su_cuenta';
      const [gs, fs, protocolos] = await Promise.all([
        hay('aprende') ? guiasConTexto({ backend }).catch(() => []) : [], hay('aprende') ? todasLasFichas({ backend }, { conFicha: true }).catch(() => []) : [],
        hay('protocolos') ? import('../../logica/protocolos.js').then((m) => m.PROTOCOLOS).catch(() => []) : [],
      ]);
      const publicadas = gs.filter((g) => g.publicada && !(suyo && GUIAS_CON_COACH.includes(g.clave))), ids = new Set(publicadas.map((g) => g.id));
      const m = manual ? await import('../../logica/manual.js').then((x) => x.fichasParaBuscar(manual)).catch(() => []) : [];
      setIndice(indexar(documentos({ manual: m, parrafos: parrafosDeGuias(publicadas, fs.filter((f) => ids.has(f.guia_id))), protocolos })));
    })().catch(() => {});
  }, [pocos]);
  const yaSalen = new Set(grupos.flatMap((g) => g.items.map((i) => `${i.tipo}:${i.id}`)));
  const servirte = useMemo(() => (pocos ? [...recetasDe(texto, d.datos?.recetas || []).map((r) => ({ tipo: 'receta', id: r.id, titulo: r.nombre, detalle: 'Receta', icono: 'receta' })), ...(indice ? parecidos(indice, texto).map((x) => x.d) : [])].filter((x) => !yaSalen.has(`${x.tipo}:${x.id}`)).slice(0, 5) : []), [pocos, texto, indice, d.datos]);
  // Preguntas de ejemplo, con el ejercicio que más hace
  const elQueMas = d.datos?.ejercicios?.[0]?.nombre?.toLowerCase();
  const ejemplos = [elQueMas ? `¿He mejorado en ${elQueMas}?` : '¿En qué he mejorado más?', '¿Qué semana entrené más?', '¿Cuántas series de espalda hice este mes?', '¿Entrené más este mes que el pasado?'].filter((e) => e.length <= 80);
  return (
    <Hoja titulo="Buscar en la app" alCerrar={alCerrar} clase="hoja-completa bus-hoja">
      <div class="pila bus-raiz">
        <div class="bus-fila-q">
          <form class="buscador" role="search" onSubmit={(e) => { e.preventDefault(); if (conGuias) buscarEnGuias(); else preguntar(); }}><Icono n="buscar" /><input ref={entrada} class="entrada" type="search" enterkeyhint="search" maxLength={80} value={q} onInput={(e) => setQ(e.currentTarget.value)}
            placeholder="Una sesión, un ejercicio, una receta, un ajuste…" aria-label="Buscar en toda la app" /></form>
          {modelo === 'si' && <Dictar etiqueta="Hablar" clase="bus-dictar" alTexto={(t) => { setQ(t.replace(/[.\s]+$/, '').slice(0, 80)); setDicho((n) => n + 1); }} />}
        </div>
        <p class="sr" role="status">{respuesta ? respuesta.titulo : escrito ? (grupos.length ? `${grupos.reduce((t, g) => t + g.total, 0)} resultados` : 'Sin resultados') : ''}</p>
        {!escrito && <p class="peq secundario">Escribe al menos dos letras. Busca en tus sesiones, tus ejercicios{hay('recetas') ? ', las recetas' : ''}{hay('aprende') ? ', las guías' : ''}, las secciones y los ajustes.</p>}
        {!escrito && <p class="peq secundario">También puedes preguntar por tu historial: toca una o escribe la tuya.</p>}
        {!escrito && <ul class="bus-ejemplos" aria-label="Preguntas de ejemplo">{ejemplos.map((e) => <li key={e}><button type="button" class="bus-ejemplo" onClick={() => setQ(e)}>{e}</button></li>)}</ul>}
        {!escrito && modelo === 'si' && hay('aprende') && <p class="peq secundario">Y a las guías: «¿cómo respiro en la sentadilla?».</p>}
        {respuesta && (
          <section class="pila-s bus-historial" aria-label="Tu historial">
            <h3 class="mes-etq bus-grupo">Tu historial</h3>
            <div class="panel pila-xs bus-resp" data-vacio={respuesta.vacio ? '' : undefined}>
              <div class="bus-resp-cab">{hayImagen('ia-historial') && <Imagen id="ia-historial" clase="ico-ilu" tamanos="44px" />}<p class="bus-resp-tit">{respuesta.titulo}</p></div>
              <ul class="pila-xs">{respuesta.lineas.map((l, i) => <li key={i} class="peq">{l}</li>)}</ul>
              <GraficaResp g={respuesta.grafica} titulo={respuesta.titulo} />
              {respuesta.ejercicio && <button type="button" class="btn btn-peq bus-ficha" onClick={() => setEjercicio(respuesta.ejercicio)}><Icono n="progreso" /> Ver la ficha</button>}
              {consulta.otros?.length > 0 && (
                <div class="bus-otros"><span class="mini terciario">¿Era otro?</span>
                  {consulta.otros.map((o) => <button key={o.id} type="button" class="chip" onClick={() => setOtro({ q: texto, ejercicio: o })}>{o.nombre}</button>)}
                </div>
              )}
              {consulta.deModelo && <p class="mini terciario">Tu iPhone ha entendido la pregunta; las cifras salen de tu historial.</p>}
            </div>
          </section>
        )}
        {guiaAqui?.p && (
          <section class="pila-s bus-historial bus-guia" aria-label="En las guías">
            <h3 class="mes-etq bus-grupo">En las guías</h3>
            <div class="panel pila-xs bus-resp">
              <div class="bus-resp-cab">{hayImagen('ia-guias') && <Imagen id="ia-guias" clase="ico-ilu" tamanos="44px" />}<p class="bus-resp-tit">{guiaAqui.p.tipo === 'ficha' ? guiaAqui.p.ficha.nombre : guiaAqui.p.guia.titulo}</p></div>
              {guiaAqui.p.apartado && <span class="mini terciario">{guiaAqui.p.apartado}</span>}
              <p class="peq bus-guia-texto">{guiaAqui.p.texto}</p>
              <button type="button" class="btn btn-peq bus-ficha" onClick={() => setLeyendo(guiaAqui.p)}><Icono n="biblioteca" /> {guiaAqui.p.tipo === 'ficha' ? 'Ver la ficha' : 'Abrir la guía'}</button>
              <p class="mini terciario">Tu iPhone ha elegido el párrafo; el texto es el de la guía, tal cual.</p>
            </div>
          </section>
        )}
        {guiaAqui?.nada && <p class="peq secundario" role="status">No he encontrado la respuesta en las guías. Prueba con otras palabras o búscalo en Aprende.</p>}
        {conGuias && !guiaAqui && (
          <button type="button" class="btn btn-peq bus-preguntar" onClick={buscarEnGuias} disabled={pensando} aria-busy={pensando ? 'true' : undefined}>
            <Icono n="biblioteca" /> {pensando ? 'Buscando en las guías…' : 'Buscar la respuesta en las guías'}
          </button>
        )}
        {puedePreguntar && (!deIA || deIA.q !== texto) && (
          <button type="button" class="btn btn-peq bus-preguntar" onClick={preguntar} disabled={pensando} aria-busy={pensando ? 'true' : undefined}>
            <Icono n="estrella" /> {pensando ? 'Leyendo tu pregunta…' : 'Entender la pregunta con tu iPhone'}
          </button>
        )}
        {!consulta && escrito && !grupos.length && pareceDePregunta(texto) && (modelo !== 'si' || (deIA && deIA.q === texto && deIA.fallo)) && (
          <p class="peq secundario">Para preguntar por tu historial, nombra el ejercicio como sale en tus sesiones: «¿cuál es mi récord en press banca?».</p>
        )}
        {escrito && !grupos.length && !respuesta && !servirte.length && <p class="peq secundario">{d.cargando && !d.datos ? 'Buscando…' : `Nada con «${q.trim()}».`}</p>}
        {grupos.map((g) => (
          <section key={g.grupo} class="pila-s" aria-label={g.grupo}>
            <h3 class="mes-etq bus-grupo">{g.grupo}{g.total > g.items.length && <span class="mini terciario num"> · {g.items.length} de {g.total}</span>}</h3>
            <div class="panel"><ul class="lista">
              {g.items.map((it) => (
                <li key={`${it.tipo}-${it.id}`}>
                  <button type="button" class="bus-fila" data-tipo={it.tipo} onClick={() => abrir(it)}>
                    <span class="bus-ico" aria-hidden="true"><Icono n={it.icono} /></span>
                    <span class="pila-xs bus-texto"><span class="bus-titulo">{it.titulo}</span>{it.detalle && <span class="mini terciario">{it.detalle}</span>}</span>
                    <Icono n="derecha" />
                  </button>
                </li>
              ))}
            </ul></div>
          </section>
        ))}
        {servirte.length > 0 && (
          <section class="pila-s" aria-label="También puede servirte">
            <h3 class="mes-etq bus-grupo">También puede servirte</h3>
            <div class="panel"><ul class="lista">
              {servirte.map((it) => (
                <li key={`${it.tipo}-${it.id}`}>
                  <button type="button" class="bus-fila" data-tipo={it.tipo} onClick={() => abrir(it)}>
                    <span class="bus-ico" aria-hidden="true"><Icono n={it.icono} /></span>
                    <span class="pila-xs bus-texto"><span class="bus-titulo">{it.titulo}</span>{it.detalle && <span class="mini terciario">{it.detalle}</span>}</span>
                    <Icono n="derecha" />
                  </button>
                </li>
              ))}
            </ul></div>
          </section>
        )}
      </div>
      {ejercicio && <FichaEjercicio atletaId={atleta.id} ejercicio={ejercicio} alCerrar={() => setEjercicio(null)} />}
      {leyendo?.tipo === 'ficha' && <HojaFichaGuia ficha={leyendo.ficha} alCerrar={() => setLeyendo(null)} />}
      {leyendo?.tipo === 'guia' && <Hoja titulo={leyendo.guia.titulo} alCerrar={() => setLeyendo(null)} ancho><LectorGuia clave={leyendo.guia.clave} seccionInicial={leyendo.seccion} /></Hoja>}
    </Hoja>
  );
}
