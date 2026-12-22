// «Aprende» (migración 057): las guías del coach por grupo muscular y la ficha de técnica de cada ejercicio. Aquí, lo
// que se pinta: el texto con su negrita, los bloques de una sección, la ficha (pasos, errores, niveles, cuándo sí y
// cuándo no, y la tabla por objetivo), el lector de una guía y la pantalla con todas. Todo es texto: nunca HTML.
import { audioParaMicro } from './sonido.js';
import { Fragment } from 'preact';
import { useState, useMemo, useRef, useEffect, useId } from 'preact/hooks';
import { tomarBusqueda, pedirBusqueda, EVENTO_BUSCA } from './busqueda-pedida.js';
import { BotonGuiaAlEquipo } from './AlEquipo148.jsx';
import { IndiceLateral } from './IndiceLateral.jsx';
import { BarraLectura, guiasLeidas, marcarLeida, useAlVerse, usePellizco, leerPorDonde } from './lectura.jsx';
// (App Store, 15/12/2026) «Seguir leyendo», los enlaces de Aprende (Spotlight y compartir) y el glosario en el buscador
import { guiaParaSeguir, textoLlevas } from '../logica/lectura.js';
import { enlaceAprende } from '../logica/aprende-ruta.js';
import { itemsAprende, glosarioBuscado } from '../logica/aprende-indice.js';
import { tomarAprende, EVENTO_APRENDE } from './aprende-ir.js';
import { pluginNativo } from './nativo.js';
import { sinMovimiento, conTransicion } from './transiciones.js';
import { VideoYoutube } from './YouTube.jsx';
import { videosDeTexto } from '../logica/youtube.js';
import { VideotecaAprende } from './Videos.jsx';
import { fmtCorta } from '../logica/fechas.js';
import { useApp, useCarga, Icono, Hoja, Vacio, Siluetas, ErrorCaja, CabeceraGrande } from './comunes.jsx';
import { hoyISO } from '../logica/fechas.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { imagenGuia, IMAGEN_MITO, imagenPortadaGuia, tiraGuia } from '../logica/imagenes.js';
import { detallesPara, molestiasPara, zonasDeCuestionario, OBJETIVOS_DETALLE } from '../logica/ficha-extras.js';
import { objetivosDe, ZONAS_LESION, tieneTensionAlta } from '../logica/cuestionario.js';
import { GUIAS_CON_COACH, trozos, guiaParaLeer, fichaParaLeer, ordenarGuias, buscarFichas, cuantosEjercicios, fichasParecidas, erroresDeFicha, resumenTabla, avisosMolestia, NOMBRE_ZONA, tipoDeRutina, fichaConContenido, porEstantes, estanteDe, buscarEnGuias, mitosDeGuia, mitoDeLaSemana, numeroDeSemana, OCASIONES } from '../logica/guias.js';
import { GLOSARIO, apuntesDeGuias, apuntesDeGlosario, apuntesDeNovedades, apuntesDeFicha, preguntasDeFicha, masFallados, mensajeDeApunte } from '../logica/apuntes.js';
import { dominioEquipo, nombreTema } from '../logica/apuntes-camino.js';
import { FAQ } from '../datos/faq.js';
import { apuntesDeDudas } from '../logica/apuntes.js';
import { listaGuias, guiaEntera, todasLasFichas, enlacesFichas, enlazarFicha, publicarGuia, fichaDeEjercicio, guiasConTexto, guiaPorClave, guiasLigeras } from '../datos/guias.js';
// (3/12/2026) «Entrenar con cabeza»
import './conceptos-imagenes.js';
import { TODAS as CONCEPTOS } from '../logica/conceptos.js';
// (5/12/2026, belleza por capítulos, capítulo 4) los músculos con su color, el mapa pequeño, su nivel y su fila
import { musculosDeTexto, seriesDeFicha, ZONA_GRUPO, nivelDeExperiencia, filaEsSuya, partirError } from '../logica/musculos-texto.js';
import { perezoso } from './perezoso.jsx';
import { Escuchar } from './Escuchar.jsx';
import { partesDeGuia } from '../logica/escuchar.js';
// (el mapa, en su propio trozo: así no cambia el reparto de los demás)
const MapaMuscular = perezoso(() => import('./MapaMuscular.jsx'), 'MapaMuscular', { mientras: null });
import { imagenEjercicio } from '../logica/imagenes.js';
import { HojaConcepto, useLeidos as useLeidosConceptos, useEtapa as useEtapaConceptos } from './Conceptos.jsx';

// Un texto con su negrita
export function Rico({ x }) {
  return <>{trozos(x).map((t, i) => (t.n ? <strong key={i}>{t.t}</strong> : t.t))}</>;
}

const ICONO_TONO = { nota: 'pregunta', clave: 'hecho', aviso: 'alerta', ojo: 'ojo' };
export function Bloques({ bloques }) {
  return (
    <>
      {bloques.map((b, i) => (
        b.t === 'p' ? (videosDeTexto(b.x).length ? <Fragment key={i}><p><Rico x={b.x} /></p>{videosDeTexto(b.x).map((v) => <VideoYoutube key={v.id} url={v.url} titulo="Vídeo de la guía" />)}</Fragment> : <p key={i}><Rico x={b.x} /></p>)
          : b.t === 'video' ? <figure key={i} class="guia-video">{b.titulo && <figcaption class="peq"><strong>{b.titulo}</strong></figcaption>}<VideoYoutube url={b.url} titulo={b.titulo || 'Vídeo de la guía'} notas={b.x || ''} /></figure>
          : b.t === 'h' ? <h3 key={i} class="guia-h">{b.x}</h3>
            : b.t === 'cita' ? <blockquote key={i} class="guia-cita"><Rico x={b.x} /></blockquote>
            : b.t === 'ul' ? <ul key={i} class="guia-lista">{b.xs.map((x, k) => <li key={k}><Rico x={x} /></li>)}</ul>
              : b.t === 'ol' ? <ol key={i} class="guia-lista guia-num">{b.xs.map((x, k) => <li key={k}><Rico x={x} /></li>)}</ol>
                : b.t === 'tabla' ? (
                  <div key={i} class="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla (se desliza a los lados)"><table class="tabla-simple tabla-guia tabla-guia-ancha">
                    <thead><tr>{b.cab.map((c, k) => <th key={k} scope="col">{c}</th>)}</tr></thead>
                    <tbody>{b.filas.map((f, k) => <tr key={k}>{f.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
                  </table></div>
                )
                : (
                  <div key={i} class={`guia-caja tono-${b.tono}`}>
                    {b.titulo && <p class="guia-caja-titulo"><Icono n={ICONO_TONO[b.tono]} />{b.titulo}</p>}
                    <Bloques bloques={b.bloques} />
                  </div>
                )
      ))}
    </>
  );
}

// La ficha de técnica de un ejercicio. ficha: la fila (o su «ficha»); guia: { clave, titulo } para el enlace a su guía
export function FichaFBE({ ficha, guia = null, alAbrirGuia = null }) {
  const { atleta, api } = useApp();
  const f = fichaParaLeer(ficha);
  // (3/12/2026, técnica 3 y 5) su cuestionario: los detalles de su objetivo primero y «Si te molesta» de sus zonas, marcado
  // (120) y si es de los de aguantar el aire y tiene la tensión alta, que respire normal
  const conExtra = !!atleta && (f.detalles.length > 0 || f.siMolesta.length > 0 || f.respira === 'aguantar' || f.niveles.length > 0 || f.tabla.length > 0);
  const q = useCarga(() => (conExtra && api?.cuestionario ? api.cuestionario(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta?.id, conExtra], { recuerdo: conExtra ? `cuestionario:${atleta.id}` : null });
  const detalles = detallesPara(f.detalles, objetivosDe(q.datos));
  const molestias = molestiasPara(f.siMolesta, zonasDeCuestionario(q.datos));
  const nombreZona = (z) => (ZONAS_LESION.find(([k]) => k === z)?.[1] || '').toLowerCase();
  // (belleza 4.7) un índice de un toque con las partes que tiene (con cuatro o más)
  const base = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const partes = [
    f.pasos.length > 0 && ['pasos', 'Cómo'], f.errores.length > 0 && ['errores', 'Errores'], detalles.length > 0 && ['detalles', 'Detalles'],
    molestias.length > 0 && ['molesta', 'Si te molesta'], f.niveles.length > 0 && ['niveles', 'Nivel'], (f.si || f.no) && ['cuando', 'Cuándo'], f.tabla.length > 0 && ['tabla', 'Tabla'],
  ].filter(Boolean);
  // (va a su parte dejando sitio a la cabecera de la hoja, que se queda arriba)
  const ir = (k) => {
    const el = document.getElementById(`${base}-${k}`);
    const caja = el?.closest('.hoja-dialogo');
    if (!el || !caja) { el?.scrollIntoView({ block: 'start' }); return; }
    const cab = caja.querySelector(':scope > .hoja-cab')?.offsetHeight || 0;
    caja.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - caja.getBoundingClientRect().top + caja.scrollTop - cab - 8), behavior: sinMovimiento() ? 'auto' : 'smooth' });
  };
  const sid = (k) => (partes.length >= 4 ? `${base}-${k}` : undefined);
  return (
    <div class="pila ficha-fbe">
      {partes.length >= 4 && (
        <nav class="fb4-indice" aria-label="Partes de la ficha">{partes.map(([k, t]) => <button key={k} type="button" class="chip" onClick={() => ir(k)}>{t}</button>)}</nav>
      )}
      {f.descripcion && <p class="ficha-fbe-entrada">{f.descripcion}</p>}
      {(f.patron || f.principales || f.secundarios) && (
        <div class="fb4-datos">
          <dl class="ficha-fbe-datos">
            {f.patron && <><dt>Patrón</dt><dd>{f.patron}</dd></>}
            {f.principales && <><dt>Músculos principales</dt><dd><Musculos texto={f.principales} /></dd></>}
            {f.secundarios && <><dt>Secundarios</dt><dd><Musculos texto={f.secundarios} /></dd></>}
          </dl>
          {/* (belleza 4.4) el mapa pequeño: los principales a tope y los secundarios a medias */}
          {Object.keys(seriesDeFicha(f.principales, f.secundarios)).length > 0 && (
            <div class="fb4-mapa"><MapaMuscular series={seriesDeFicha(f.principales, f.secundarios)} leyenda={false} rotulos={false} etiqueta="Músculos que trabaja" /></div>
          )}
        </div>
      )}
      {f.respira === 'aguantar' && tieneTensionAlta(q.datos) && (
        <div class="guia-caja tono-ojo ficha-respira" role="note"><p class="guia-caja-titulo"><Icono n="alerta" />Por tu tensión alta</p><p>Respira normal, sin aguantar el aire: coge aire al bajar y suéltalo al subir.</p></div>
      )}
      {f.pasos.length > 0 && (
        <section id={sid('pasos')} class="pila-s">
          <h3 class="etq">Cómo ejecutarlo</h3>
          <ol class="pasos-guia fb4-rail">{f.pasos.map((p, i) => <li key={i}><span><Rico x={p} /></span></li>)}</ol>
        </section>
      )}
      {f.atencion && (
        <section class="pila-s ficha-atencion">
          <h3 class="etq">Dónde poner la atención</h3>
          <p>{f.atencion}</p>
        </section>
      )}
      {f.errores.length > 0 && (
        <section id={sid('errores')} class="pila-s">
          <h3 class="etq">Errores típicos</h3>
          {/* (belleza 4.8 y 4.9) filo fino en vez de caja llena; el error arriba y lo que explica debajo */}
          <ul class="errores-guia fb4-errores">{f.errores.map((p, i) => { const e = partirError(p); return <li key={i}><Icono n="alerta" /><span class="pila-xs"><span class="fb4-err"><Rico x={e.error} /></span>{e.explica && <span class="fb4-explica"><Rico x={e.explica} /></span>}</span></li>; })}</ul>
        </section>
      )}
      {detalles.length > 0 && (
        <section id={sid('detalles')} class="pila-s ficha-detalles">
          <h3 class="etq">Detalles que marcan la diferencia</h3>
          <ul class="lineas-ficha">{detalles.map((d, i) => <li key={i} data-tuyo={d.tuyo ? 'si' : null}>{d.tuyo && <Icono n="diana" width="16" height="16" style={{ marginRight: 'var(--esp-6)', verticalAlign: '-3px', color: 'var(--morado)' }} />}{d.objetivo && <strong>{OBJETIVOS_DETALLE[d.objetivo]}{d.tuyo ? ' (tu objetivo)' : ''}: </strong>}<Rico x={d.texto} /></li>)}</ul>
        </section>
      )}
      {molestias.length > 0 && (
        <section id={sid('molesta')} class="pila-s ficha-molesta">
          <h3 class="etq">Si te molesta</h3>
          <ul class="lineas-ficha">{molestias.map((l, i) => <li key={i} data-tuya={l.tuya ? 'si' : null} class={l.tuya && ZONA_GRUPO[l.zona] ? 'fb4-zona' : undefined}>{l.tuya && ZONA_GRUPO[l.zona] && <span class="fb4-zona-mapa"><MapaMuscular series={{ [ZONA_GRUPO[l.zona]]: 15 }} leyenda={false} rotulos={false} etiqueta={`Tu ${nombreZona(l.zona)}`} /></span>}<span>{l.tuya && <strong>Por tu {nombreZona(l.zona)}: </strong>}<Rico x={l.texto} /></span></li>)}</ul>
        </section>
      )}
      {f.niveles.length > 0 && (
        <section id={sid('niveles')} class="pila-s">
          <h3 class="etq">Según tu nivel</h3>
          {/* (belleza 4.12) los tres niveles como peldaños, con el suyo marcado si su experiencia lo dice */}
          <dl class="niveles-guia fb4-escalera">{f.niveles.map((n, i) => <div key={n.nivel} data-peldano={i} data-suyo={nivelDeExperiencia(q.datos?.experiencia) === n.nivel ? 'si' : null}><dt>{n.nombre}{nivelDeExperiencia(q.datos?.experiencia) === n.nivel && <span class="fb4-tu">Tú</span>}</dt><dd><Rico x={n.x} /></dd></div>)}</dl>
        </section>
      )}
      {(f.si || f.no) && (
        <section id={sid('cuando')} class="pila-s">
          <h3 class="etq">{atleta?.modalidad === 'por_su_cuenta' ? 'Cuándo te conviene' : 'Cuándo lo prescribe tu coach'}</h3>
          <div class="fb4-sino">
          {f.si && <div class="guia-caja tono-clave"><p class="guia-caja-titulo"><Icono n="hecho" />Sí, cuando</p><p><Rico x={f.si} /></p></div>}
          {f.no && <div class="guia-caja tono-ojo"><p class="guia-caja-titulo"><Icono n="cerrar" />No, cuando</p><p><Rico x={f.no} /></p></div>}
          </div>
        </section>
      )}
      {f.tabla.length > 0 && (
        <section id={sid('tabla')} class="pila-s">
          <h3 class="etq">Repeticiones, esfuerzo y descanso</h3>
          <div class="tabla-desliza"><table class="tabla-simple tabla-guia">
            <thead><tr><th scope="col">Objetivo</th><th scope="col">Reps</th><th scope="col">RPE</th><th scope="col">Descanso</th></tr></thead>
            <tbody>{f.tabla.map((r, i) => <tr key={i} data-suya={filaEsSuya(r.objetivo, objetivosDe(q.datos)) ? 'si' : null}><th scope="row">{r.objetivo}</th><td class="num">{r.reps}</td><td class="num">{r.rpe}</td><td class="num">{r.descanso}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}
      {guia && alAbrirGuia && <button type="button" class="btn plano" style="justify-self:start" onClick={() => alAbrirGuia(guia)}><Icono n="biblioteca" /> Ver la guía de {guia.titulo}</button>}
    </div>
  );
}

// (belleza 4.3) Los músculos de la ficha, cada uno con el punto de color de su grupo (el de la biblioteca)
function Musculos({ texto }) {
  return <>{musculosDeTexto(texto).map((m, i) => <Fragment key={i}>{i ? ', ' : ''}<span class="fb4-musc" data-g={m.grupo || undefined}>{m.texto}</span></Fragment>)}</>;
}

// (App Store, 15/12/2026) Compartir una guía o una ficha: un enlace que, en el iPhone de alguien con la app, la abre ahí;
// en otro sitio, la web (con su cuenta). Con el menú de compartir del móvil o, si no hay, copiándolo.
export function BotonCompartirAprende({ tipo, valor, titulo }) {
  const { aviso } = useApp() || {};
  const compartir = async () => {
    const url = enlaceAprende(tipo, valor);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') { await navigator.share({ title: titulo, url }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); aviso?.(`Enlace copiado: al abrirlo, la app va a esta ${tipo === 'ficha' ? 'ficha' : 'guía'}`); } catch { aviso?.(`No se ha podido copiar. El enlace: ${url}`, 'error'); }
  };
  return <button type="button" class="btn btn-peq compartir-aprende" onClick={compartir}><Icono n="compartir" /> Compartir</button>;
}

// Una ficha, en su hoja (desde una guía o desde el buscador)
export function HojaFichaGuia({ ficha, alCerrar }) {
  return (
    <Hoja titulo={ficha.nombre} alCerrar={alCerrar} ancho clase="fb4-hoja">
      {/* (belleza 4.1) la figura del ejercicio, si la hay (la misma de su pestaña «Técnica») */}
      {hayImagen(imagenEjercicio({ nombre: ficha.nombre })) && (
        <div class="fb4-cab">
          <p class="peq">{fichaParaLeer(ficha).principales || ''}</p>
          <span class="fb4-cab-fig"><Imagen id={imagenEjercicio({ nombre: ficha.nombre })} tamanos="9rem" /></span>
        </div>
      )}
      {/* (belleza 4.2) el patrón y el material, como chips con su icono */}
      {fichaParaLeer(ficha).cabecera && (
        <p class="fb4-chips ficha-fbe-cab">{String(fichaParaLeer(ficha).cabecera).split(' · ').map((t, i) => <span key={i} class="chip"><Icono n={i === 0 ? 'intercambiar' : 'disco'} />{t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t}</span>)}</p>
      )}
      <FichaFBE ficha={ficha} />
      {ficha?.id && <div class="fila-chips compartir-fila"><BotonCompartirAprende tipo="ficha" valor={ficha.id} titulo={ficha.nombre} /></div>}
    </Hoja>
  );
}

function FilaFicha({ f, alAbrir, guia = false }) {
  return (
    <li>
      <button type="button" class="accion-fila fila-ficha" onClick={(e) => { const t = e.currentTarget.querySelector('strong'); conTransicion(() => alAbrir(f), 'morph', t ? [{ nombre: 'fb4-ficha', desde: t, hasta: '.fb4-hoja .hoja-cab h2' }] : null); }}>
        <span class="num fila-ficha-n" aria-hidden="true">{String(f.orden).padStart(2, '0')}</span>
        <span class="pila-xs"><strong>{f.nombre}</strong>{(guia ? f.guia_titulo : f.ficha?.cabecera) && <span class="mini terciario">{guia ? f.guia_titulo : f.ficha.cabecera}</span>}</span>
        <Icono n="derecha" />
      </button>
    </li>
  );
}

// Una guía entera para leer: la entrada, un índice de un toque, las secciones con sus fichas y las ideas clave
// soloSeccion: la clave de una sección; con ella se enseña solo esa (y un botón para ver la guía entera)
// seccionInicial: el número de la sección a la que se baja al abrir (-1: las ideas clave), desde el buscador
// (vista 271-273) alSiguiente(guia): con él, al final, «Leída ✓» y la siguiente guía asoma debajo
// (App Store, 15/12/2026) alCargar(guia): con la guía ya leída de la base (para el título, si se abrió desde un enlace);
// compartir: con «Compartir» junto a «Escuchar»; la letra, de lectura y a pellizcos; y se apunta por dónde va
export function LectorGuia({ clave, soloSeccion = null, seccionInicial = null, alSiguiente = null, alCargar = null, compartir = false }) {
  const { backend, api } = useApp();
  const d = useCarga(() => guiaEntera({ backend }, clave), [clave], { recuerdo: `guia:${api.uid()}:${clave}` });
  const [ficha, setFicha] = useState(null);
  const [entera, setEntera] = useState(false);
  const raiz = useRef(null);
  const g = useMemo(() => (d.datos ? guiaParaLeer(d.datos.guia, d.datos.fichas) : null), [d.datos]);
  useEffect(() => {
    if (seccionInicial == null || !g) return;
    raiz.current?.querySelector(`[data-seccion="${typeof seccionInicial === 'string' ? seccionInicial : seccionInicial < 0 ? 'ideas' : seccionInicial}"]`)?.scrollIntoView({ block: 'start' });
  }, [seccionInicial, !!g]);
  useEffect(() => { if (d.datos?.guia) alCargar?.(d.datos.guia); }, [d.datos?.guia?.id]);
  const pellizco = usePellizco(raiz);
  if (!d.datos) return d.error ? <ErrorCaja error={d.error} reintentar={() => d.recargar(true)} /> : d.cargando ? <Siluetas forma="tarjetas" n={3} texto="Cargando la guía" /> : <div class="panel"><Vacio ilustracion="biblioteca" imagen="vacio-guias" icono="biblioteca" titulo="Esa guía ya no está" /></div>;
  const una = soloSeccion && !entera ? g.secciones.find((x) => x.clave === soloSeccion) : null;
  if (una) {
    return (
      <div class="pila lector-guia">
        <section class="seccion guia-seccion">
          {una.subtitulo && <p class="peq terciario">{una.subtitulo}</p>}
          <Bloques bloques={una.bloques} />
        </section>
        <button type="button" class="btn" style="justify-self:start" onClick={() => setEntera(true)}><Icono n="biblioteca" /> Ver la guía entera</button>
      </div>
    );
  }
  const ir = (i) => raiz.current?.querySelector(`[data-seccion="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const tira = tiraGuia(clave);
  const partes = [...g.secciones.map((s, i) => [i, s.titulo]), ...(g.sueltas.length ? [['sueltas', 'Más ejercicios']] : []), ...(g.ideas.length ? [['ideas', 'Ideas clave']] : [])];
  return (
    <div class="pila lector-guia lec-modo" ref={raiz}>
      {/* (vista 271) la barra de lectura: lo leído y los minutos que quedan */}
      <BarraLectura raiz={raiz} clave={clave} recordar />
      {/* (tanda de diciembre) escucharla con la voz del iPhone, también con la pantalla bloqueada (solo en la app); y
          (App Store) compartirla */}
      <div class="fila-chips lec-acciones">
        <Escuchar clave={`guia:${clave}`} titulo={d.datos.guia?.titulo || 'Guía'} de="Guía" partes={() => partesDeGuia(g)} etiqueta="Escuchar la guía" />
        {compartir && <BotonCompartirAprende tipo="guia" valor={clave} titulo={d.datos.guia?.titulo || 'Guía'} />}
        {/* (148) y en el muro del equipo */}
        {compartir && <BotonGuiaAlEquipo guia={d.datos.guia} />}
      </div>
      {pellizco && <p class="lec-escala-aviso num" role="status">{pellizco}</p>}
      {hayImagen(imagenPortadaGuia(clave)) && <Imagen id={imagenPortadaGuia(clave)} clase="franja-ilu portada-guia lec-portada" tamanos="(min-width: 720px) 640px, 100vw" prioridad />}
      {g.entrada && <p class="secundario">{g.entrada}</p>}
      {g.cita && <blockquote class="guia-cita">{g.cita}</blockquote>}
      {/* (imágenes, tanda 11) las figuras de ejemplo de la guía */}
      {tira && tira.figuras.some(([id]) => hayImagen(id)) && (
        <div class="pila-xs">
          <p class="peq terciario">{tira.titulo}</p>
          <ul class="tira-figuras" aria-label={tira.titulo}>
            {tira.figuras.filter(([id]) => hayImagen(id)).map(([id, nombre]) => <li key={id}><Imagen id={id} clase="tira-figura" tamanos="132px" /><span>{nombre}</span></li>)}
          </ul>
        </div>
      )}
      {partes.length > 1 && (
        <div class="selector-chips" role="group" aria-label="Partes de la guía">
          {partes.map(([i, t]) => <button type="button" key={i} onClick={() => ir(i)}>{t}</button>)}
        </div>
      )}
      {g.secciones.map((s, i) => (
        <section class="seccion guia-seccion" key={i} data-seccion={i}>
          <div class="pila-xs"><h2 class="guia-titulo">{s.titulo}</h2>{s.subtitulo && <p class="peq terciario">{s.subtitulo}</p>}</div>
          <Bloques bloques={s.bloques} />
          {s.fichas.length > 0 && <div class="panel"><ul class="lista">{s.fichas.map((f) => <FilaFicha key={f.id} f={f} alAbrir={setFicha} />)}</ul></div>}
        </section>
      ))}
      {g.sueltas.length > 0 && (
        <section class="seccion guia-seccion" data-seccion="sueltas">
          <h2 class="guia-titulo">Más ejercicios</h2>
          <div class="panel"><ul class="lista">{g.sueltas.map((f) => <FilaFicha key={f.id} f={f} alAbrir={setFicha} />)}</ul></div>
        </section>
      )}
      {g.ideas.length > 0 && (
        <section class="seccion guia-seccion" data-seccion="ideas">
          <div class="pila-xs"><h2 class="guia-titulo">Para llevarte a casa</h2><p class="peq terciario">Las ideas clave de esta guía</p></div>
          <ol class="ideas-guia">{g.ideas.map((x, i) => <li key={i}><span class="num ideas-guia-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><strong>{x.titulo}</strong><span class="peq secundario">{x.x}</span></li>)}</ol>
        </section>
      )}
      {/* (vista 273) al acabar, «Leída ✓» y la siguiente asoma debajo */}
      <FinGuia clave={clave} alSiguiente={alSiguiente} />
      {ficha && <HojaFichaGuia ficha={ficha} alCerrar={() => setFicha(null)} />}
    </div>
  );
}

// (vista 273) El final de una guía: al llegar, «Leída ✓» (se apunta su clave en el móvil) y, en «Aprende», la siguiente
function FinGuia({ clave, alSiguiente }) {
  const { backend, api, atleta } = useApp();
  const caja = useRef(null);
  const [leida, setLeida] = useState(() => guiasLeidas().includes(clave));
  useAlVerse(caja, () => {
    marcarLeida(clave);
    setLeida(true);
    if (!sinMovimiento()) requestAnimationFrame(() => { try { caja.current?.querySelector('.lec-leida-i')?.animate([{ transform: 'scale(.3) rotate(-25deg)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, 1.4, .4, 1)' }); } catch { /* */ } });
  }, [clave]);
  const guias = useCarga(() => (alSiguiente ? listaGuias({ backend }) : Promise.resolve([])), [!!alSiguiente], { recuerdo: alSiguiente ? `guias:${api.uid()}` : null });
  const suyo = atleta?.modalidad === 'por_su_cuenta';
  const gs = ordenarGuias(guias.datos || []).filter((g) => g.publicada && !(suyo && GUIAS_CON_COACH.includes(g.clave)));
  const i = gs.findIndex((g) => g.clave === clave);
  const sig = alSiguiente && i >= 0 ? gs[i + 1] || null : null;
  return (
    <div class="lec-fin" data-lec-fin ref={caja}>
      <p class="lec-leida" data-si={leida ? '' : undefined} role="status"><Icono n="hecho" class="lec-leida-i" />{leida ? 'Guía leída' : 'Final de la guía'}</p>
      {sig && <div class="lec-sig pila-xs"><span class="mini terciario">La siguiente</span><TarjetaGuia g={sig} alAbrir={alSiguiente} esCoach={false} /></div>}
    </div>
  );
}

// Una guía en su hoja (desde la ficha de un ejercicio)
export function HojaGuia({ guia, alCerrar, soloSeccion = null, titulo = null }) {
  return <Hoja titulo={titulo || guia.titulo} alCerrar={alCerrar} ancho><LectorGuia clave={guia.clave} soloSeccion={soloSeccion} /></Hoja>;
}

// (2) Antes de enviar un vídeo de técnica: los errores típicos de ese ejercicio, para repasarse. Plegado; sin ficha, nada.
export function RepasoErrores({ ejercicioId }) {
  const { backend, perfil, atleta } = useApp();
  const fbe = useCarga(() => (perfil?.rol === 'coach' ? Promise.resolve(null) : fichaDeEjercicio({ backend }, ejercicioId).catch(() => null)), [ejercicioId], { recuerdo: `ficha-fbe:${ejercicioId}` });
  const [abierto, setAbierto] = useState(false);
  const errores = fbe.datos ? erroresDeFicha(fbe.datos.ficha) : [];
  if (!errores.length) return null;
  return (
    <div class="repaso-errores panel-pad">
      <button type="button" class="btn-texto" aria-expanded={abierto ? 'true' : 'false'} onClick={() => setAbierto(!abierto)}>
        <Icono n={abierto ? 'abajo' : 'derecha'} /> Antes de enviarlo: {errores.length === 1 ? 'el error típico' : `los ${errores.length} errores típicos`}
      </button>
      {abierto && (
        <>
          <ul class="errores-guia">{errores.map((e, i) => <li key={i}><Icono n="alerta" /><span><strong>{e.titulo}</strong>{e.x ? `${e.seguido ? ' ' : ': '}${e.x}` : ''}</span></li>)}</ul>
          <p class="mini terciario">{atleta?.modalidad === 'por_su_cuenta' ? 'Míralos en tu vídeo. Si ves alguno, baja un poco el peso y repite la serie cuidando ese punto.' : 'Míralos en tu vídeo. Si ves alguno, cuéntaselo a tu coach en la nota o graba otra.'}</p>
        </>
      )}
    </div>
  );
}

// (4) En la semana del atleta: cómo está montada (por los nombres de sus sesiones) y por qué, de la guía de rutinas.
// Sin guía de rutinas, o si la distribución no se reconoce, no sale.
export function PorQueEntrenasAsi({ sesiones }) {
  const { backend, api } = useApp();
  const tipo = tipoDeRutina(sesiones);
  const guias = useCarga(() => (tipo ? listaGuias({ backend }).catch(() => []) : Promise.resolve([])), [!!tipo], { recuerdo: tipo ? `guias:${api.uid()}` : null });
  const [abierta, setAbierta] = useState(false);
  const guia = (guias.datos || []).find((g) => g.clave === 'rutinas' && g.publicada);
  if (!tipo || !guia) return null;
  return (
    <>
      <button type="button" class="panel panel-pad por-que" onClick={() => setAbierta(true)} aria-haspopup="dialog">
        <Icono n="biblioteca" />
        <span class="pila-xs"><span class="mini terciario">Cómo está montada tu semana</span><strong>{tipo.nombre}</strong><span class="peq secundario">Por qué entrenas así y cómo progresa</span></span>
        <Icono n="derecha" />
      </button>
      {abierta && <HojaGuia guia={guia} soloSeccion={tipo.clave} titulo={tipo.nombre} alCerrar={() => setAbierta(false)} />}
    </>
  );
}

// (3) Las guías de unos grupos musculares, en botones (debajo del mapa muscular): tocar uno abre su guía
export function GuiasDeGrupos({ grupos = [] }) {
  const { backend, api, perfil } = useApp();
  const guias = useCarga(() => listaGuias({ backend }).catch(() => []), [], { recuerdo: `guias:${api.uid()}` });
  const [abierta, setAbierta] = useState(null);
  const suyas = ordenarGuias(guias.datos || []).filter((g) => g.grupo && grupos.includes(g.grupo) && (g.publicada || perfil?.rol === 'coach'));
  if (!suyas.length) return null;
  return (
    <div class="pila-xs guias-de-grupos">
      <span class="mini terciario">Las guías de estos músculos</span>
      <div class="selector-chips" role="group" aria-label="Guías por grupo muscular">
        {suyas.map((g) => <button type="button" key={g.id} onClick={() => setAbierta(g)} aria-haspopup="dialog">{g.titulo}</button>)}
      </div>
      {abierta && <HojaGuia guia={abierta} alCerrar={() => setAbierta(null)} />}
    </div>
  );
}

// (5) Al programar: lo que dice la ficha del ejercicio (repeticiones por objetivo) y, si el atleta apuntó una molestia
// que la ficha nombra en su «no lo prescribo cuando», un aviso. fichas: { [ficha_id]: fila }; enlaces: { [ejercicio_id]: ficha_id }
export function AyudaFicha({ ejercicioId, fichas, enlaces, molestias = [] }) {
  const [ver, setVer] = useState(false);
  const fila = ejercicioId && enlaces && fichas ? fichas[enlaces[ejercicioId]] : null;
  if (!fila || !fichaConContenido(fila)) return null;
  const avisos = avisosMolestia(fila, molestias);
  const resumen = resumenTabla(fila);
  return (
    <div class="mini ayuda-ficha">
      <button type="button" class="btn-texto mini" onClick={() => setVer(true)} aria-haspopup="dialog" title="Tu ficha de este ejercicio">
        <Icono n="biblioteca" /> {resumen || 'Tu ficha'}
      </button>
      {avisos.map((a) => (
        <button type="button" key={a.zona} class="chip aviso" onClick={() => setVer(true)} title="Míralo en «No, cuando» de tu ficha">
          <Icono n="alerta" /> Molestia en {NOMBRE_ZONA[a.zona]}{a.intensidad >= 2 ? (a.intensidad >= 3 ? ' (grave)' : ' (moderada)') : ''}: revisa cuándo no lo prescribes
        </button>
      ))}
      {ver && <HojaFichaGuia ficha={fila} alCerrar={() => setVer(false)} />}
    </div>
  );
}

// (3/12/2026) Aprende: la estantería de «Entrenar con cabeza» (la ficha y lo leído, en Conceptos.jsx)
function EstanteConceptos({ esCoach = false }) {
  const { leidos, marcar } = useLeidosConceptos();
  const etapa = useEtapaConceptos();
  const [abierta, setAbierta] = useState(null);
  return (
    <section class="pila-s estante" data-estante="cabeza-fbe">
      <div class="estante-cab"><h2 id="est-cabeza-fbe">Entrenar con cabeza</h2><span class="mini terciario">Lo que más pesa en tu progreso, en {CONCEPTOS.length} fichas cortas{!esCoach && leidos.size ? ` · ${leidos.size} de ${CONCEPTOS.length} leídas` : ''}</span></div>
      <div class="rejilla-guias">
        {CONCEPTOS.map((c) => (
          <button type="button" class="tarjeta-guia" key={c.id} onClick={() => setAbierta(c)}>
            {hayImagen(c.imagen) ? <Imagen id={c.imagen} clase="tarjeta-guia-img" tamanos="72px" /> : <span class="tarjeta-guia-img vacia" aria-hidden="true"><Icono n="biblioteca" /></span>}
            <span class="pila-xs tarjeta-guia-texto"><strong>{c.titulo}</strong>{/* (orden 964) de qué va (su idea, en una frase) en lugar de «Ficha 5» */}<span class="mini secundario gui-idea">{c.idea || (c.numero ? `Ficha ${c.numero}` : 'Para empezar')}</span>
              {!esCoach && leidos.has(c.id) && <span class="fila-chips"><span class="chip ok lec-chip"><Icono n="hecho" class="lec-chip-i" />Leída</span></span>}</span>
          </button>
        ))}
      </div>
      {abierta && <HojaConcepto concepto={abierta} etapa={etapa} leida={leidos.has(abierta.id)} alMarcar={esCoach ? null : () => marcar(abierta.id)} alCerrar={() => setAbierta(null)} />}
    </section>
  );
}

// (App Store, 15/12/2026) progreso: lo leído de la guía (0 a 1), con un aro alrededor de su imagen; leída, un sello
function TarjetaGuia({ g, alAbrir, esCoach, icono = 'biblioteca', leida = false, progreso = 0 }) {
  const aro = !leida && progreso > 0.03 && progreso < 0.97;
  return (
    <button type="button" class="tarjeta-guia" onClick={() => alAbrir(g)} aria-description={aro ? textoLlevas(progreso) : undefined}>
      {/* la estatua de su grupo, su portada o, si no tiene, la ilustración de su estantería; sin imagen, su icono */}
      <span class={`tg-marco${aro ? ' tg-con-aro' : ''}${leida ? ' leida' : ''}`} style={aro ? `--p:${progreso.toFixed(3)}` : undefined}>
        {hayImagen(imagenGuia(g, estanteDe(g))) ? <Imagen id={imagenGuia(g, estanteDe(g))} clase="tarjeta-guia-img" tamanos="72px" /> : <span class="tarjeta-guia-img vacia" aria-hidden="true"><Icono n={icono} /></span>}
        {leida && <span class="tg-sello" aria-hidden="true"><Icono n="hecho" /></span>}
      </span>
      <span class="pila-xs tarjeta-guia-texto"><strong>{g.titulo}</strong>{g.subtitulo && <span class="mini terciario">{g.subtitulo}</span>}
        <span class="fila-chips">{leida && <span class="chip ok lec-chip"><Icono n="hecho" class="lec-chip-i" />Leída</span>}{g.fichas > 0 && <span class="chip">{cuantosEjercicios(g.fichas)}</span>}{esCoach && !g.publicada && <span class="chip aviso">Sin publicar</span>}</span></span>
    </button>
  );
}

// (App Store, 15/12/2026) «Seguir leyendo»: la guía que dejó a medias (logica/lectura.js, guiaParaSeguir), con la sección
// por la que iba y lo que lleva; al tocarla, se abre en esa sección
function SeguirLeyendo({ gs, leidas, porDonde, alAbrir, esCoach }) {
  if (esCoach) return null;
  const x = guiaParaSeguir(porDonde, { claves: gs.map((g) => g.clave), leidas: [...leidas] });
  const g = x && gs.find((y) => y.clave === x.clave);
  if (!g) return null;
  return (
    <section class="pila-s seguir-leyendo" aria-labelledby="seguir-leyendo-t">
      <h2 class="etq" id="seguir-leyendo-t">Seguir leyendo</h2>
      <button type="button" class="tarjeta-guia seguir-leyendo-b" onClick={() => alAbrir(g, x.s ?? null)}>
        <span class="tg-marco tg-con-aro" style={`--p:${x.p.toFixed(3)}`}>
          {hayImagen(imagenGuia(g, estanteDe(g))) ? <Imagen id={imagenGuia(g, estanteDe(g))} clase="tarjeta-guia-img" tamanos="72px" /> : <span class="tarjeta-guia-img vacia" aria-hidden="true"><Icono n="biblioteca" /></span>}
        </span>
        <span class="pila-xs tarjeta-guia-texto"><strong>{g.titulo}</strong>
          {x.st && <span class="mini terciario">Por «{x.st}»</span>}
          <span class="seguir-barra" aria-hidden="true"><i style={`--p:${x.p.toFixed(3)}`} /></span>
          <span class="mini secundario num">{textoLlevas(x.p)}</span></span>
        <Icono n="derecha" />
      </button>
    </section>
  );
}

// Todas las guías, por estanterías, y un buscador: de ejercicios (sus fichas) y dentro del texto de las guías.
// alAbrir(guia, seccion?) abre una (en esa sección, si viene del buscador)
// (App Store, 15/12/2026) fichaInicial: { id, n } de una ficha que abrir en cuanto estén cargadas (un enlace de Aprende)
export function ListaGuias({ alAbrir, esCoach = false, fichaInicial = null }) {
  const { backend, api, atleta } = useApp();
  // (FBE Esencial) quien va por su cuenta, sin las guías que explican la asesoría con coach
  const suyo = !esCoach && atleta?.modalidad === 'por_su_cuenta';
  const paraEl = (g) => !(suyo && GUIAS_CON_COACH.includes(g?.clave));
  const guias = useCarga(() => listaGuias({ backend }), [], { recuerdo: `guias:${api.uid()}` });
  const fichas = useCarga(() => todasLasFichas({ backend }, { conFicha: true }).catch(() => []), [], { recuerdo: `fichas-guias:${api.uid()}` });
  // (tacto 243) si llega del buscador de «Más», con ese texto ya puesto
  const [q, setQ] = useState(() => tomarBusqueda('aprende'));
  useEffect(() => { const al = (e) => { if (e.detail === 'aprende') setQ(tomarBusqueda('aprende')); }; window.addEventListener(EVENTO_BUSCA, al); return () => window.removeEventListener(EVENTO_BUSCA, al); }, []);
  const buscando = q.trim().length >= 2;
  // el texto de las guías solo se pide al empezar a buscar
  const textos = useCarga(() => (buscando ? guiasConTexto({ backend }).catch(() => []) : Promise.resolve(null)), [buscando], { recuerdo: buscando ? `guias-texto:${api.uid()}` : null });
  const [ficha, setFicha] = useState(null);
  // (vista 273) las que ya ha leído, con su «Leída»
  const leidas = useMemo(() => new Set(esCoach ? [] : guiasLeidas()), [esCoach]);
  // (App Store) por dónde va cada guía: el aro de su portada y «Seguir leyendo»
  const porDonde = useMemo(() => (esCoach ? {} : leerPorDonde()), [esCoach]);
  // (App Store) la ficha de un enlace, en cuanto están las fichas
  useEffect(() => {
    if (!fichaInicial?.id || !fichas.datos) return;
    const f = fichas.datos.find((x) => String(x.id) === String(fichaInicial.id));
    if (f) setFicha(f);
  }, [fichaInicial, !!fichas.datos]);
  // (App Store) el buscador del iPhone: las guías que ve, las palabras del glosario y las fichas (solo en la app)
  useEffect(() => {
    if (esCoach || !guias.datos || !fichas.datos || !pluginNativo('FbeApp')) return;
    const vistas = ordenarGuias(guias.datos).filter((g) => g.publicada && paraEl(g));
    import('./app-extra.js').then((m) => m.indexarAprende?.(itemsAprende({ guias: vistas, fichas: fichas.datos, glosario: GLOSARIO }))).catch(() => {});
  }, [!!guias.datos, !!fichas.datos, esCoach]);
  const gs = ordenarGuias(guias.datos || []).filter((g) => (esCoach || g.publicada) && paraEl(g));
  const estantes = useMemo(() => porEstantes(gs), [guias.datos, esCoach]);
  const halladas = buscando ? buscarFichas(fichas.datos || [], q) : [];
  // (App Store) las palabras del glosario que casan (sus enlaces del buscador del iPhone buscan la palabra)
  const palabras = buscando ? glosarioBuscado(GLOSARIO, q) : [];
  const enTexto = useMemo(() => (buscando && textos.datos ? buscarEnGuias(textos.datos.filter((g) => (esCoach || g.publicada) && paraEl(g)), q) : []), [buscando, q, textos.datos, esCoach]);
  if (!guias.datos) return guias.error ? <ErrorCaja error={guias.error} reintentar={() => guias.recargar(true)} /> : <Siluetas forma="tarjetas" n={4} texto="Cargando las guías" />;
  if (!gs.length) return <div class="panel"><Vacio ilustracion="biblioteca" imagen="vacio-guias" icono="biblioteca" titulo="Aún no hay guías">{esCoach ? 'Cuando cargues tus guías, tus atletas las leerán en «Aprende» y cada ejercicio enlazado enseñará su ficha de técnica.' : suyo ? 'Cuando haya guías publicadas, las leerás aquí.' : 'Cuando tu coach publique sus guías, las leerás aquí.'}</Vacio></div>;
  const abrirHallazgo = (h) => alAbrir(gs.find((g) => g.id === h.guia.id) || h.guia, h.seccion);
  return (
    <div class={`pila aprende${!esCoach && !buscando && estantes.length >= 3 ? ' fb4-con-indice' : ''}`}>
      <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" maxLength={60} value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Buscar en las guías" aria-label="Buscar un ejercicio o un tema en las guías" /></div>
      {buscando ? (
        <div class="pila hallazgos-guias" aria-live="polite">
          {palabras.length > 0 && (
            <section class="pila-s"><h2 class="etq">Glosario</h2>
              <div class="panel"><ul class="lista glosario-hallado">{palabras.map(([t, x]) => <li key={t} class="pila-xs"><strong>{t}</strong><span class="peq secundario">{x}</span></li>)}</ul></div></section>
          )}
          {halladas.length > 0 && (
            <section class="pila-s"><h2 class="etq">Ejercicios</h2>
              <div class="panel"><ul class="lista">{halladas.slice(0, 12).map((f) => <FilaFicha key={f.id} f={f} guia alAbrir={setFicha} />)}</ul></div></section>
          )}
          {enTexto.length > 0 && (
            <section class="pila-s"><h2 class="etq">En las guías</h2>
              <div class="panel"><ul class="lista">{enTexto.map((h, i) => (
                <li key={i}>
                  <button type="button" class="accion-fila hallazgo-guia" onClick={() => abrirHallazgo(h)}>
                    <span class="pila-xs"><span class="mini terciario">{h.guia.titulo}</span><strong>{h.titulo || h.guia.titulo}</strong>
                      {h.hallado && <span class="peq secundario">{h.antes}<mark>{h.hallado}</mark>{h.despues}</span>}</span>
                    <Icono n="derecha" />
                  </button>
                </li>
              ))}</ul></div></section>
          )}
          {!halladas.length && !enTexto.length && !palabras.length && (textos.datos ? <div class="panel"><Vacio icono="buscar" imagen="vacio-buscar" titulo="Nada con eso" accion={<button type="button" class="btn" onClick={() => setQ('')}>Quitar la búsqueda</button>}>Prueba con otra palabra.</Vacio></div> : <Siluetas forma="tarjetas" n={2} texto="Buscando en las guías" />)}
        </div>
      ) : estantes.length > 1 ? (
        [<SeguirLeyendo key="seguir" gs={gs} leidas={leidas} porDonde={porDonde} alAbrir={alAbrir} esCoach={esCoach} />, <EstanteConceptos key="cabeza-fbe" esCoach={esCoach} />, ...estantes.map((e) => (
          <section class="pila-s estante" key={e.id} data-estante={e.id}>
            <div class="estante-cab"><h2 id={`est-${e.id}`}>{e.nombre}</h2>{e.detalle && <span class="mini terciario">{suyo && e.id === 'empieza' ? 'Lo básico para arrancar' : e.detalle}</span>}</div>
            <div class="rejilla-guias">{e.guias.map((g) => <TarjetaGuia key={g.id} g={g} alAbrir={alAbrir} esCoach={esCoach} icono={e.icono} leida={leidas.has(g.clave)} progreso={porDonde[g.clave]?.p || 0} />)}</div>
          </section>
        ))]
      ) : <><SeguirLeyendo gs={gs} leidas={leidas} porDonde={porDonde} alAbrir={alAbrir} esCoach={esCoach} /><div class="rejilla-guias">{gs.map((g) => <TarjetaGuia key={g.id} g={g} alAbrir={alAbrir} esCoach={esCoach} leida={leidas.has(g.clave)} progreso={porDonde[g.clave]?.p || 0} />)}</div></>}
      {/* (tacto 242) el índice lateral de las estanterías */}
      {!esCoach && !buscando && estantes.length >= 3 && <IndiceLateral items={[{ id: 'est-cabeza-fbe', texto: 'Entrenar con cabeza' }, ...estantes.map((e) => ({ id: `est-${e.id}`, texto: e.nombre }))]} />}
      {ficha && <HojaFichaGuia ficha={ficha} alCerrar={() => setFicha(null)} />}
    </div>
  );
}

// (v0.208) GuiaSugerida y MitoDeLaSemana, en GuiasHoy.jsx (salen en Hoy: no arrastran al abrir la app todo «Aprende»);
// aquí se siguen exportando
export { GuiaSugerida, MitoDeLaSemana } from './GuiasHoy.jsx';

// (coach) Biblioteca → Guías: las mismas guías que leen sus atletas, con cuántos ejercicios de la biblioteca llevan ficha
// y un interruptor para publicar o esconder cada una
// (coach, 060) «La novedad de la semana»: un estudio o una idea en tres líneas, que sale a los atletas como un apunte más
// (en el descanso, la primera; en Hoy, como «Novedad de la semana» hasta que la leen). El coach la escribe, la publica y
// la puede corregir o borrar. Sin la 060, la lista sale vacía y al guardar se avisa de que falta.
const NOVEDAD_VACIA = { id: null, titulo: '', texto: '', fuente: '', enlace: '', publicada: true, tipo: 'novedad', ejercicio_id: null, ejercicio: '', opciones: ['', '', ''], correcta: 0, explicaciones: ['', '', ''] };

// (tanda 4) Mandar un apunte a un atleta: le llega por Mensajes, como cualquier otro mensaje del coach
function HojaMandarApunte({ apunte, alCerrar }) {
  const { api, aviso } = useApp();
  const atletas = useCarga(() => api.atletas().catch(() => []), []);
  const [enviando, setEnviando] = useState(null);
  const texto = mensajeDeApunte(apunte);
  const mandar = async (a) => {
    setEnviando(a.id);
    try { await api.enviarMensaje(a.id, { autor: 'coach', texto }); aviso(`Enviado a ${a.nombre.split(' ')[0]}: lo verá en Mensajes`); alCerrar(); }
    catch (e) { aviso(e.message, 'error'); setEnviando(null); }
  };
  const activos = (atletas.datos || []).filter((a) => a.estado !== 'baja');
  return (
    <Hoja titulo="Mandar a un atleta" alCerrar={alCerrar}>
      <div class="pila-s mandar-apunte">
        <blockquote class="panel panel-pad peq">{texto}</blockquote>
        {atletas.cargando && <Siluetas forma="lista" n={3} texto="Cargando tus atletas" />}
        {!atletas.cargando && !activos.length && <p class="peq secundario">Aún no tienes atletas a los que mandárselo.</p>}
        {activos.length > 0 && (
          <div class="panel">
            {activos.map((a) => <button type="button" class="novedad-fila" key={a.id} disabled={!!enviando} onClick={() => mandar(a)}><strong>{a.nombre}</strong><span class="chip">{enviando === a.id ? 'Enviando…' : 'Mandar'}</span></button>)}
          </div>
        )}
      </div>
    </Hoja>
  );
}

// (tanda 4) «Lo que más se falla»: los apuntes que más atletas han dicho que no sabían (o han fallado en una pregunta).
// Solo cuentas: nunca quién. Desde aquí se le puede mandar ese apunte a un atleta.
export function FalladosCoach() {
  const { api, backend } = useApp();
  const [mandar, setMandar] = useState(null);
  const datos = useCarga(async () => {
    const filas = await api.apuntesFallados().catch(() => []);
    if (!filas.length) return [];
    const [guias, fichas, novedades] = await Promise.all([guiasConTexto({ backend }).catch(() => []), todasLasFichas({ backend }, { conFicha: true }).catch(() => []), api.novedades().catch(() => [])]);
    const apuntes = [...apuntesDeGuias(guias), ...apuntesDeGlosario(), ...apuntesDeNovedades(novedades), ...fichas.flatMap((f) => [...apuntesDeFicha(f), ...preguntasDeFicha(f)])];
    return masFallados(filas, apuntes, 5);
  }, []);
  const filas = datos.datos || [];
  if (!filas.length) return null;
  return (
    <section class="fallados-coach pila-s" aria-label="Lo que más se falla">
      <div class="novedades-cab"><h2>Lo que más se falla</h2></div>
      <p class="peq secundario">Los apuntes que más atletas no sabían al verlos en sus descansos. Buena pista para tu próxima novedad.</p>
      <div class="panel">
        {filas.map((x) => (
          <div class="fallado-fila" key={x.id}>
            <span class="pila-xs"><strong>{x.titulo || x.texto}</strong><span class="peq secundario">{x.etiqueta}{x.de ? ` · ${x.de}` : ''} · {x.atletas === 1 ? '1 atleta no lo sabía' : `${x.atletas} atletas no lo sabían`}</span></span>
            <button type="button" class="btn btn-peq" onClick={() => setMandar(x)}>Mandar a…</button>
          </div>
        ))}
      </div>
      {mandar && <HojaMandarApunte apunte={mandar} alCerrar={() => setMandar(null)} />}
    </section>
  );
}
export function NovedadesCoach() {
  const { api, aviso } = useApp();
  const [n, setN] = useState(0);
  const lista = useCarga(() => api.novedades().catch(() => []), [n]);
  const [f, setF] = useState(null);          // la que se está escribiendo
  const [guardando, setGuardando] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [mandar, setMandar] = useState(null);
  // (tanda 4) los ejercicios de la biblioteca, para el apunte suelto de un ejercicio (solo se piden al escribir uno)
  const suelto = f?.tipo === 'apunte';
  // (apuntes, tanda A) o una pregunta tuya, de test: también puede ir a un ejercicio
  const pregunta = f?.tipo === 'pregunta';
  const conEjercicio = suelto || pregunta;
  const ejercicios = useCarga(() => (conEjercicio ? api.biblioteca().catch(() => []) : Promise.resolve(null)), [conEjercicio]);
  const nombreDe = (id) => (id ? (ejercicios.datos || []).find((e) => e.id === id)?.nombre || '' : '');
  const abrir = (x) => { setBorrar(false); setF(x ? { id: x.id, titulo: x.titulo || '', texto: x.texto || '', fuente: x.fuente || '', enlace: x.enlace || '', publicada: !!x.publicada, tipo: ['apunte', 'pregunta'].includes(x.tipo) ? x.tipo : 'novedad', ejercicio_id: x.ejercicio_id || null, ejercicio: null, audio: x.audio_ruta ? { ruta: x.audio_ruta, segundos: x.audio_segundos } : null, audioCambiado: false, opciones: x.opciones?.length ? [...x.opciones] : ['', '', ''], correcta: Number.isInteger(x.correcta) ? x.correcta : 0, explicaciones: x.explicaciones?.length ? [...x.explicaciones] : (x.opciones || ['', '', '']).map(() => '') } : { ...NOVEDAD_VACIA }); };
  const guardar = async (ev) => {
    ev.preventDefault();
    setGuardando(true);
    try {
      // (el ejercicio se escribe por su nombre: tiene que ser uno de la biblioteca)
      let ejercicio_id = null;
      if (conEjercicio) {
        const escrito = (f.ejercicio ?? nombreDe(f.ejercicio_id)).trim().toLocaleLowerCase('es');
        ejercicio_id = escrito ? (ejercicios.datos || []).find((e) => e.nombre.trim().toLocaleLowerCase('es') === escrito)?.id || null : null;
        if (escrito && !ejercicio_id) throw new Error('No encuentro ese ejercicio en tu biblioteca: elige uno de la lista o déjalo vacío');
      }
      let extra = {};
      if (pregunta) {
        const filas = f.opciones.map((o, i) => ({ o: o.trim(), x: (f.explicaciones[i] || '').trim(), buena: i === f.correcta })).filter((r) => r.o);
        if (filas.length < 2) throw new Error('Escribe al menos dos opciones');
        if (!filas.some((r) => r.buena)) throw new Error('Marca cuál es la buena (y que no esté vacía)');
        extra = { opciones: filas.map((r) => r.o), correcta: filas.findIndex((r) => r.buena), explicaciones: filas.map((r) => (r.buena ? '' : r.x)) };
      }
      // (apuntes, tanda D, 065) su audio-píldora: si es nueva, se sube antes; si la ha quitado, fuera
      let audio;
      if (f.audioCambiado) audio = f.audio?.blob ? { ruta: await api.subirAudioApunte(f.audio.blob, f.audio.blob.type || 'audio/webm'), segundos: f.audio.segundos } : null;
      await api.guardarNovedad({ id: f.id, titulo: f.titulo, texto: f.texto, fuente: f.fuente, enlace: f.enlace, publicada: f.publicada, tipo: f.tipo, ejercicio_id, ...extra, ...(audio !== undefined ? { audio } : {}) });
      aviso(f.publicada ? (pregunta ? 'Publicada: tus atletas la verán en sus apuntes, como un test' : suelto ? 'Publicado: tus atletas lo verán en sus apuntes' : 'Publicada: tus atletas la verán en sus apuntes') : 'Guardada sin publicar'); setF(null); setN(n + 1);
    }
    catch (e) { aviso(e.message, 'error'); } finally { setGuardando(false); }
  };
  const quitar = async () => {
    if (!borrar) { setBorrar(true); return; }
    try { await api.borrarNovedad(f.id); aviso('Novedad borrada'); setF(null); setN(n + 1); } catch (e) { aviso(e.message, 'error'); }
  };
  const filas = lista.datos || [];
  return (
    <section class="novedades-coach pila-s" aria-label="La novedad de la semana">
      <div class="novedades-cab">
        <h2>La novedad de la semana</h2>
        <button type="button" class="btn btn-peq" onClick={() => abrir(null)}><Icono n="mas" /> Nueva</button>
      </div>
      <p class="peq secundario">Un estudio o una idea en tres líneas. Tus atletas la ven la primera en sus apuntes del descanso y en Hoy, hasta que la leen.</p>
      {filas.length > 0 && (
        <div class="panel">
          {filas.map((x) => (
            <button type="button" class="novedad-fila" key={x.id} onClick={() => abrir(x)}>
              <strong>{x.titulo}</strong>
              {x.publicada ? <span class="chip">Publicada</span> : <span class="chip aviso">Sin publicar</span>}
              <span class="peq secundario">{x.tipo === 'apunte' ? 'Apunte suelto · ' : x.tipo === 'pregunta' ? 'Pregunta · ' : ''}{x.publicada_en ? fmtCorta(String(x.publicada_en).slice(0, 10)) : 'Borrador'}{x.fuente ? ` · ${x.fuente}` : ''}</span>
            </button>
          ))}
        </div>
      )}
      {f && (
        <Hoja titulo={f.id ? (pregunta ? 'Pregunta' : suelto ? 'Apunte suelto' : 'Novedad') : pregunta ? 'Nueva pregunta' : suelto ? 'Nuevo apunte' : 'Nueva novedad'} alCerrar={() => setF(null)}>
          <form class="novedad-form" onSubmit={guardar}>
            <div class="segmentos novedad-tipo" role="group" aria-label="Qué es">
              <button type="button" aria-pressed={!conEjercicio ? 'true' : 'false'} onClick={() => setF({ ...f, tipo: 'novedad' })}>Novedad</button>
              <button type="button" aria-pressed={suelto ? 'true' : 'false'} onClick={() => setF({ ...f, tipo: 'apunte' })}>Apunte suelto</button>
              <button type="button" aria-pressed={pregunta ? 'true' : 'false'} onClick={() => setF({ ...f, tipo: 'pregunta' })}>Pregunta</button>
            </div>
            <p class="mini secundario">{pregunta ? 'Una pregunta de test tuya: sale en los apuntes como «Pregunta de tu coach». Al fallarla, ven por qué no era esa. Si eliges un ejercicio, solo en los descansos de ese ejercicio.' : suelto ? 'Un apunte tuyo que no caduca: sale en los descansos como «De tu coach». Si eliges un ejercicio, solo en los descansos de ese ejercicio.' : 'La ven la primera, en el descanso y en Hoy, durante una semana o hasta que la leen.'}</p>
            {conEjercicio && (
              <div class="campo"><label for="nov-ejercicio">Ejercicio <span class="secundario">(opcional)</span></label>
                <input id="nov-ejercicio" class="entrada" list="nov-ejercicios" autocomplete="off" value={f.ejercicio ?? nombreDe(f.ejercicio_id)} placeholder="Escribe para buscar en tu biblioteca" onInput={(e) => setF({ ...f, ejercicio: e.currentTarget.value })} />
                <datalist id="nov-ejercicios">{(ejercicios.datos || []).map((e) => <option key={e.id} value={e.nombre} />)}</datalist></div>
            )}
            <div class="campo"><label for="nov-titulo">{pregunta ? 'La pregunta' : 'Título'}</label>
              <input id="nov-titulo" class="entrada" required maxLength={90} value={f.titulo} placeholder={pregunta ? '¿Qué pasa si…?' : 'La idea, en una frase'} onInput={(e) => setF({ ...f, titulo: e.currentTarget.value })} /></div>
            {pregunta && (
              <fieldset class="campo pregunta-opciones">
                <legend>Opciones <span class="secundario">(marca la buena; el «por qué no» de las malas es opcional)</span></legend>
                {f.opciones.map((o, i) => (
                  <div class="pregunta-opcion" key={i}>
                    <label class="pregunta-buena"><input type="radio" name="nov-correcta" checked={f.correcta === i} onChange={() => setF({ ...f, correcta: i })} aria-label={`La buena es la opción ${i + 1}`} /></label>
                    <input class="entrada" maxLength={120} value={o} aria-label={`Opción ${i + 1}`} placeholder={`Opción ${i + 1}`} onInput={(e) => { const opciones = [...f.opciones]; opciones[i] = e.currentTarget.value; setF({ ...f, opciones }); }} />
                    {f.correcta !== i && <input class="entrada entrada-peq" maxLength={200} value={f.explicaciones[i] || ''} aria-label={`Por qué no es la opción ${i + 1}`} placeholder="Por qué no es esta (opcional)" onInput={(e) => { const explicaciones = [...f.explicaciones]; explicaciones[i] = e.currentTarget.value; setF({ ...f, explicaciones }); }} />}
                  </div>
                ))}
                <div class="fila-s">
                  {f.opciones.length < 4 && <button type="button" class="btn-texto" onClick={() => setF({ ...f, opciones: [...f.opciones, ''], explicaciones: [...f.explicaciones, ''] })}><Icono n="mas" /> Otra opción</button>}
                  {f.opciones.length > 2 && <button type="button" class="btn-texto" onClick={() => setF({ ...f, opciones: f.opciones.slice(0, -1), explicaciones: f.explicaciones.slice(0, -1), correcta: Math.min(f.correcta, f.opciones.length - 2) })}><Icono n="menos" /> Quitar la última</button>}
                </div>
              </fieldset>
            )}
            <div class="campo"><label for="nov-texto">{pregunta ? 'La explicación' : 'Texto'}</label>
              <textarea id="nov-texto" class="entrada" required maxLength={500} value={f.texto} placeholder={pregunta ? 'Lo que leen al responder: por qué es la buena.' : 'Qué se hizo, qué salió y qué hacer con ello. Tres líneas.'} onInput={(e) => setF({ ...f, texto: e.currentTarget.value })} />
              <span class="cuenta-letras num">{[...f.texto].length}/500</span></div>
            <GrabarAudio valor={f.audio} alCambiar={(audio) => setF({ ...f, audio, audioCambiado: true })} />
            <div class="campo"><label for="nov-fuente">De dónde sale <span class="secundario">(opcional)</span></label>
              <input id="nov-fuente" class="entrada" maxLength={200} value={f.fuente} placeholder="Apellido et al., Revista, 2026" onInput={(e) => setF({ ...f, fuente: e.currentTarget.value })} /></div>
            <div class="campo"><label for="nov-enlace">Enlace <span class="secundario">(opcional)</span></label>
              <input id="nov-enlace" class="entrada" type="url" inputMode="url" maxLength={300} value={f.enlace} placeholder="https://pubmed.ncbi.nlm.nih.gov/…" onInput={(e) => setF({ ...f, enlace: e.currentTarget.value })} /></div>
            <label class="interruptor-fila panel panel-pad"><span class="pila-xs"><strong>Publicada</strong><span class="mini secundario">Sin publicar se queda como borrador: tus atletas no la ven.</span></span>
              <input type="checkbox" role="switch" class="interruptor" checked={f.publicada} onChange={(e) => setF({ ...f, publicada: e.currentTarget.checked })} /></label>
            <button type="submit" class="btn btn-primario" disabled={guardando}>{f.publicada ? 'Guardar y publicar' : 'Guardar borrador'}</button>
            {f.id && <button type="button" class="btn" onClick={() => setMandar({ titulo: f.titulo, texto: f.texto, de: '' })}><Icono n="enviar" /> Mandar a un atleta</button>}
            {f.id && <button type="button" class="btn-texto peligro" onClick={quitar}>{borrar ? '¿Seguro? Toca otra vez para borrarla' : pregunta ? 'Borrar esta pregunta' : suelto ? 'Borrar este apunte' : 'Borrar esta novedad'}</button>}
          </form>
        </Hoja>
      )}
      {mandar && <HojaMandarApunte apunte={mandar} alCerrar={() => setMandar(null)} />}
    </section>
  );
}

// (apuntes, tanda D) La audio-píldora de una novedad: grabarla (hasta 5 minutos) o subir un audio; se oye antes de guardar
export function GrabarAudio({ valor, alCambiar, max = 300, maxBytes = 5242880, etiqueta = 'Audio-píldora', ayuda = 'Tus atletas lo escuchan en el apunte, a 1× o 1,5×.' }) {
  const { aviso } = useApp();
  const [grabando, setGrabando] = useState(false);
  const [seg, setSeg] = useState(0);
  const rec = useRef(null);
  const url = useMemo(() => (valor?.blob ? URL.createObjectURL(valor.blob) : null), [valor?.blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { try { rec.current?.r.stop(); rec.current?.s.getTracks().forEach((t) => t.stop()); } catch { /* nada */ } }, []);
  const empezar = async () => {
    try {
      audioParaMicro(true);   // (v0.180.2)
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(s), trozos = [], t0 = Date.now();
      r.ondataavailable = (e) => { if (e.data?.size) trozos.push(e.data); };
      r.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        clearInterval(rec.current?.reloj);
        const blob = new Blob(trozos, { type: r.mimeType || 'audio/webm' });
        alCambiar({ blob, segundos: Math.max(1, Math.min(max, Math.round((Date.now() - t0) / 1000))) });
        setGrabando(false);
      };
      const reloj = setInterval(() => { const n = Math.round((Date.now() - t0) / 1000); setSeg(n); if (n >= max) r.stop(); }, 500);
      rec.current = { r, s, reloj };
      r.start(); setSeg(0); setGrabando(true);
    } catch { aviso('No se puede usar el micro: revisa el permiso del navegador', 'error'); }
  };
  const subir = (ev) => {
    const archivo = ev.currentTarget.files?.[0];
    if (!archivo) return;
    if (archivo.size > maxBytes) { aviso(`El audio no puede pasar de ${Math.round(maxBytes / 1048576)} MB`, 'error'); return; }
    const a = new Audio(URL.createObjectURL(archivo));
    a.onloadedmetadata = () => { const d = Math.round(a.duration || 0); if (!(d >= 1 && d <= max)) { aviso(`El audio tiene que durar entre 1 segundo y ${max >= 120 && max % 60 === 0 ? `${max / 60} minutos` : `${max} segundos`}`, 'error'); return; } alCambiar({ blob: archivo, segundos: d }); };
    a.onerror = () => aviso('Ese archivo no parece un audio', 'error');
  };
  const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  return (
    <div class="campo audio-coach">
      <span class="etiqueta-campo">{etiqueta} <span class="secundario">(opcional, hasta {max % 60 === 0 ? `${max / 60} minutos` : `${max} segundos`})</span></span>
      {grabando ? (
        <div class="fila-s"><span class="audio-grabando num" role="status">● Grabando {mmss(seg)}</span><button type="button" class="btn btn-peq" onClick={() => rec.current?.r.stop()}>Parar</button></div>
      ) : valor ? (
        <div class="fila-s audio-coach-hay">
          {url ? <audio src={url} controls preload="metadata" /> : <span class="peq">Audio guardado ({mmss(valor.segundos || 0)})</span>}
          <button type="button" class="btn-texto peligro" onClick={() => alCambiar(null)}>Quitar</button>
        </div>
      ) : (
        <div class="fila-s">
          {typeof MediaRecorder !== 'undefined' && <button type="button" class="btn btn-peq" onClick={empezar}><Icono n="micro" />Grabar</button>}
          <label class="btn btn-peq audio-subir"><Icono n="arriba" />Subir un audio<input type="file" accept="audio/*" onChange={subir} /></label>
        </div>
      )}
      <span class="mini secundario">{ayuda}</span>
    </div>
  );
}

// (apuntes, tanda D, coach) Cómo va el equipo en apuntes: quién participa cada semana y el dominio por tema. Solo cuentas.
export function EquipoApuntesCoach() {
  const { api, backend } = useApp();
  const part = useCarga(() => (api.participacionApuntes ? api.participacionApuntes() : Promise.resolve(null)), []);
  const dom = useCarga(() => (api.dominioEquipoApuntes ? api.dominioEquipoApuntes() : Promise.resolve(null)), []);
  const guias = useCarga(() => guiasConTexto({ backend }).catch(() => []), [], { recuerdo: 'apuntes-guias' });
  const nov = useCarga(() => api.novedades().catch(() => []), []);
  const semanas = part.datos || [];
  const todos = useMemo(() => [...apuntesDeGuias(guias.datos || []), ...apuntesDeGlosario(), ...apuntesDeDudas(FAQ), ...apuntesDeNovedades(nov.datos || [])], [guias.datos, nov.datos]);
  const d = dom.datos ? dominioEquipo(dom.datos, todos) : null;
  if (!semanas.some((x) => x.atletas > 0) && !d?.temas.length) return null;
  const max = Math.max(1, ...semanas.map((x) => x.activos || x.atletas));
  return (
    <section class="equipo-apuntes pila-s" aria-label="El equipo en apuntes">
      <div class="novedades-cab"><h2>El equipo en apuntes</h2></div>
      <p class="peq secundario">Cuántos aprenden cada semana y cómo va cada tema. Solo cuentas: nunca quién.</p>
      {semanas.length > 0 && (
        <div class="panel panel-pad equipo-semanas" role="img" aria-label={`Esta semana, ${semanas[semanas.length - 1].atletas} de ${semanas[semanas.length - 1].activos} atletas`}>
          {semanas.map((x) => (
            <span key={x.semana} class="equipo-semana"><i style={{ height: `${Math.max(4, (x.atletas / max) * 100)}%` }} /><b class="num">{x.atletas}</b><small>{fmtCorta(x.semana)}</small></span>
          ))}
        </div>
      )}
      {d?.temas.length > 0 && (
        <div class="panel panel-pad pila-s">
          {d.temas.map((t) => (
            <div key={t.tema} class="equipo-tema">
              <span class="prog-tema-cab"><strong>{t.nombre}</strong><span class="mini secundario num">caja media {String(t.cajaMedia).replace('.', ',')} · {t.pctDominio} % dominado</span></span>
              <span class="prog-barra"><i class="d" style={{ width: `${t.pctDominio}%` }} /></span>
            </div>
          ))}
          {d.flojo && <p class="peq">Conviene publicar sobre <strong>{nombreTema(d.flojo.tema)}</strong>: es lo que menos se queda.</p>}
        </div>
      )}
    </section>
  );
}

export function GuiasCoach() {
  const { backend, aviso } = useApp();
  const [abierta, setAbierta] = useState(null);
  const [n, setN] = useState(0);
  const enlaces = useCarga(() => enlacesFichas({ backend }).catch(() => null), [n]);
  const guias = useCarga(() => listaGuias({ backend }), [n]);
  const cuantos = enlaces.datos ? Object.keys(enlaces.datos).length : 0;
  const cambiar = async (g, si) => { try { await publicarGuia({ backend }, g.id, si); aviso(si ? 'Publicada: ya la ven tus atletas' : 'Escondida: tus atletas ya no la ven'); setN(n + 1); } catch (e) { aviso(e.message, 'error'); } };
  return (
    <div class="pila">
      <NovedadesCoach />
      <FalladosCoach />
      <EquipoApuntesCoach />
      <p class="peq secundario">Tus guías. Tus atletas las leen en «Aprende», y cada ejercicio de la biblioteca enlazado a una ficha la enseña en su pestaña «Técnica»{enlaces.datos ? ` (ahora, ${cuantos === 1 ? '1 ejercicio enlazado' : `${cuantos} ejercicios enlazados`}; se enlazan al editar cada ejercicio)` : ''}.</p>
      <ListaGuias key={n} alAbrir={(g, seccion = null) => setAbierta({ ...g, seccion })} esCoach />
      {abierta && (
        <Hoja titulo={abierta.titulo} alCerrar={() => setAbierta(null)} ancho>
          <label class="interruptor-fila panel panel-pad"><span class="pila-xs"><strong>Publicada</strong><span class="mini secundario">Sin publicar, tus atletas no la ven ni ven sus fichas en los ejercicios.</span></span>
            <input type="checkbox" role="switch" class="interruptor" checked={(guias.datos || []).find((g) => g.id === abierta.id)?.publicada ?? abierta.publicada} onChange={(e) => cambiar(abierta, e.currentTarget.checked)} /></label>
          <LectorGuia clave={abierta.clave} seccionInicial={abierta.seccion ?? null} />
        </Hoja>
      )}
    </div>
  );
}

// (coach) En el editor de un ejercicio: qué ficha de técnica lleva. Las que más se parecen a su nombre, primero.
export function ElegirFicha({ ejercicio }) {
  const { backend, aviso } = useApp();
  const fichas = useCarga(() => todasLasFichas({ backend }).catch(() => []), []);
  const enlaces = useCarga(() => enlacesFichas({ backend }).catch(() => null), []);
  const [ver, setVer] = useState(null);
  if (!fichas.datos?.length || !enlaces.datos) return null;   // sin guías (o sin la migración), no se ofrece
  const actual = enlaces.datos[ejercicio.id] || '';
  const parecidas = fichasParecidas(fichas.datos, ejercicio.nombre).slice(0, 5);
  const cambiar = async (id) => {
    try { await enlazarFicha({ backend }, ejercicio.id, id || null); aviso(id ? 'Ficha enlazada: sus atletas la ven en «Técnica»' : 'Ficha quitada'); enlaces.recargar(true); } catch (e) { aviso(e.message, 'error'); }
  };
  const etiqueta = (f) => `${f.nombre} (${f.guia_titulo})`;
  return (
    <div class="campo">
      <label for="ej-ficha">Ficha de técnica <span class="terciario">(de tus guías)</span></label>
      <select id="ej-ficha" class="selector" value={actual} onChange={(e) => cambiar(e.currentTarget.value)}>
        <option value="">Sin ficha</option>
        <optgroup label="Las que más se parecen">{parecidas.map((f) => <option key={`p-${f.id}`} value={f.id}>{etiqueta(f)}</option>)}</optgroup>
        <optgroup label="Todas">{fichas.datos.filter((f) => !parecidas.includes(f)).map((f) => <option key={f.id} value={f.id}>{etiqueta(f)}</option>)}</optgroup>
      </select>
      <span class="ayuda">Con ficha, el atleta ve en la pestaña «Técnica» del ejercicio cómo ejecutarlo, los errores típicos, las variaciones y cuándo lo prescribes.
        {actual && <> <button type="button" class="btn-texto" onClick={async () => setVer((await backend.select('fichas_ejercicio', { eq: { id: actual } }).catch(() => []))[0] || null)}>Ver la ficha</button></>}</span>
      {ver && <HojaFichaGuia ficha={ver} alCerrar={() => setVer(null)} />}
    </div>
  );
}

// La pantalla «Aprende» del atleta: las guías y, al abrir una, su lector (con «volver»)
export function Aprende() {
  const { atleta } = useApp();
  const [abierta, setAbierta] = useState(null);
  // (App Store, 15/12/2026) lo que pide un enlace de Aprende (el buscador del iPhone o un enlace compartido)
  const [fichaInicial, setFichaInicial] = useState(null);
  useEffect(() => {
    const ir = () => {
      const r = tomarAprende();
      if (!r) return;
      if (r.tipo === 'guia') { setAbierta({ clave: r.valor, titulo: '', seccion: r.seccion }); if (r.seccion == null) window.scrollTo?.(0, 0); }
      else if (r.tipo === 'ficha') { setAbierta(null); setFichaInicial({ id: r.valor, n: Date.now() }); }
      else { setAbierta(null); pedirBusqueda('aprende', r.valor); }
    };
    ir();
    window.addEventListener(EVENTO_APRENDE, ir);
    return () => window.removeEventListener(EVENTO_APRENDE, ir);
  }, []);
  const volver = () => { setAbierta(null); window.scrollTo?.(0, 0); };
  return (
    <div class="contenido">
      <CabeceraGrande>
        {abierta ? (
          <div class="titulo"><h1>{abierta.titulo}</h1>{abierta.subtitulo && <div class="sub">{abierta.subtitulo}</div>}</div>
        ) : <div class="titulo"><h1>Aprende</h1><div class="sub">{atleta?.modalidad === 'por_su_cuenta' ? 'Las guías de FBE, para leer y para buscar' : 'Las guías de tu coach, para leer y para buscar'}</div></div>}
      </CabeceraGrande>
      {/* «volver», arriba y al final de la guía (la cabecera se encoge al bajar y una guía es larga) */}
      {abierta ? (
        <div class="pila">
          <button type="button" class="btn-texto volver-guias" onClick={volver}><Icono n="atras" /> Todas las guías</button>
          <LectorGuia key={abierta.clave} clave={abierta.clave} seccionInicial={abierta.seccion ?? null} compartir alCargar={(guia) => { if (!abierta.titulo) setAbierta((a) => (a && !a.titulo ? { ...a, titulo: guia.titulo || '', subtitulo: guia.subtitulo } : a)); }}
            alSiguiente={(g) => { setAbierta({ ...g, seccion: null }); window.scrollTo?.(0, 0); }} />
          <button type="button" class="btn" style="justify-self:start" onClick={volver}><Icono n="atras" /> Volver a las guías</button>
        </div>
      ) : (
        <div class="pila">
          <ListaGuias fichaInicial={fichaInicial} alAbrir={(g, seccion = null) => { setAbierta({ ...g, seccion }); if (seccion == null) window.scrollTo?.(0, 0); }} />
          {/* (YouTube) los vídeos de tu coach: lo último de su canal y sus vídeos por tema */}
          <VideotecaAprende />
        </div>
      )}
    </div>
  );
}
