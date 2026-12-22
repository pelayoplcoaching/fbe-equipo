// Protocolos FBE (1/12/2026): las seis secciones, cada protocolo con lo que hay que saber (cómo hacerlo, por qué funciona,
// sus preguntas, cuándo consultar antes y sus fuentes) y lo suyo: activarlo con su recordatorio, marcarlo hoy y ver su
// semana (migración 115; logica/protocolos.js el catálogo, datos/api-protocolos.js los botones). Lo activa el atleta: el
// coach lo ve en su ficha. Se carga aparte y su lista de imágenes viaja con ella (datos/imagenes-trozos.json).
// (mejoras, 2/12/2026) 50 de belleza (protocolos.css, bloque «MEJORAS») y 20 de funcionamiento (F1-F20 en el código):
// racha, sus 5 semanas, marcar un día de la semana, deshacer al quitar, cambiar uno por otro al llegar a 3, el próximo
// recordatorio, si no le van a llegar, índice, abrir todas las preguntas, el siguiente, «atrás», horas a mano, compartir,
// su semana entre todos, celebrar al acabar, «Nuevo» y por dónde empezar. Sin migración.
// (otras mejoras, 2/12/2026) 20 de funcionamiento (21-40, con su número en el código) y 100 de belleza (51-150, en
// protocolos.css, bloque «OTRAS MEJORAS»). Pausar, elegir los días y la nota van con la migración 117.
import { useState, useEffect, useRef } from 'preact/hooks';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import { anadirImagenes } from '../logica/imagenes.js';
import { fechaMadrid, partesMadrid, sumarDias } from '../logica/fechas.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { useApp, useCarga, CabeceraGrande, Icono, Hoja, useUnaVez, descargar as descargarArchivo } from './comunes.jsx';
import { useProtocolos, marcarConCola } from './TarjetaProtocolos.jsx';
import { tomarProtocolo, alPedirProtocolo } from './protocolos-ir.js';
// (8/12/2026) la entrada de Movimiento y entrenamiento y los pasos de la semana en la ficha de «Caminar cada día»
import { EntradaMovimiento, PasosDeLaSemana } from './MovimientoEntrada.jsx';
import { useAtras } from './atras.js';
import { vibrar } from './hapticos.js';
import { hablar, callar } from './voz.js';
import { hayEscuchaNativa, escuchar as escucharNativo, mandoEscucha, useEscucha } from './Escuchar.jsx';
import { partesDeProtocolo } from '../logica/escuchar.js';
import { activarProtocolo, quitarProtocolo, hay117, pausarProtocolo, diasProtocolo, notaProtocolo, leerProtocolos, hay128, cardioProtocolo } from '../datos/api-protocolos.js';
// (8/12/2026) el tipo y los minutos del cardio (128) y «Hazlo conmigo» de la movilidad
import { HojaCardio } from './HojaCardio.jsx';
import { MovilidadGuiada } from './MovilidadGuiada.jsx';
import { RespiracionGuiada } from './RespiracionGuiada.jsx';
import { FrioGuiado } from './FrioGuiado.jsx';
import { MeditacionGuiada } from './MeditacionGuiada.jsx';
import { EntradaEstres } from './EstresEntrada.jsx';
// (9/12/2026) Alimentación: su entrada (tu plato) y lo de cada protocolo en su ficha (los vasos, tu ración, «¿Es ultraprocesado?»)
import { EntradaAlimentacion } from './AlimentacionEntrada.jsx';
import { ExtraAlimentacion } from './AlimentacionFicha.jsx';
import { EntradaLuz, BotonUV } from './LuzEntrada.jsx';
import { EntradaMotivacion, PlanEscrito } from './MotivacionEntrada.jsx';
import { conEntrenamiento } from '../logica/nivel.js';
import { BotonProtocoloAlEquipo } from './AlEquipo148.jsx';
import { SECCIONES_PROTOCOLOS, IMG_PORTADA, IMG_PRONTO, IMG_MARCO, SELLOS, MAX_ACTIVOS, protocolosDe, protocolosTambien, protocoloPorId, resumenSeccion, estadoProtocolo,
  activosDe, conHecho, horaRecordatorio, horaDePregunta, textoRecordatorio, avisoDeHoy, solMadrid, rachaDetalle, historialProtocolo, sePuedeMarcar,
  proximoAviso, textoProximo, atajosHora, textoCompartir, resumenSemana, siguienteProtocolo, primerProtocolo, protocolosVistos, apuntarVisto,
  avisoRecordatorios, llenoDe, textoAviso, textoPausa, PAUSAS, DIAS_LETRA, DIAS_LARGOS, diaIso, fechaCorta, buscarProtocolos, diaFlojo, logrosDe, logrosNuevos,
  icsProtocolo, enlaceProtocolo, paraProbar, alternarProbar, meSirve, animoRacha, minutosLectura, MOMENTOS, RAYAS, faltaPara, ESCALA_SELLOS, cieloDe,
  IMG_CIELO, anteriorProtocolo, nivelLlama, frenteSemanaPasada, anioFuente, enlaceFuente, tipoFuente, TIPOS_FUENTE, trozosConCifras, iconoPaso, enPausa, llano,
  textoRacha, rachaEnDias, textoSemanaProtocolo, conCardio, TIPOS_CARDIO, minutosGuiada, MODOS_SUSPIRO, AVISO_FRIO_FUERZA } from '../logica/protocolos.js';

anadirImagenes(LISTA_TROZOS);

const quieto = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const arriba = () => window.scrollTo?.({ top: 0, behavior: 'auto' });
const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaSemana = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const ICONO_SECCION = { sueno: 'sueno', luz: 'sol', estres: 'enfoque', movimiento: 'movilidad', alimentacion: 'nutricion', motivacion: 'diana' };
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const ICONO_LOGRO = { llama: 'llama', trofeo: 'trofeo', estrella: 'estrella', escudo: 'escudo' };
// (V34) de qué sitio es cada enlace para escuchar (su color)
const plataforma = (url) => (/spotify\./.test(url) ? 'spotify' : /youtube\.|youtu\.be/.test(url) ? 'youtube' : /ivoox\./.test(url) ? 'ivoox' : 'otra');
const NOMBRE_PLATAFORMA = { spotify: 'Spotify', youtube: 'YouTube', ivoox: 'iVoox', otra: 'Web' };
// (35) con la racha flexible ya no son siempre «seguidos»
const dias = (n) => (n === 1 ? 'día' : 'días');
const COLOR_PLATAFORMA = { spotify: 'ok', youtube: 'alerta', ivoox: 'aviso', otra: 'morado' };
// (mejoras) el tamaño y el color de cada icono, en el propio icono: así no hacen falta reglas que choquen con las de otros sitios
const ico = (t, c = null, mas = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}), ...mas });
// (33) el recorrido del primer uso
const CLAVE_GUIA = 'fbe-protocolos-guia';
const GUIA = [
  ['buscar', 'Elige uno y léelo', 'Cada uno, con cómo hacerlo, por qué funciona y sus fuentes.'],
  ['campana', 'Actívalo', 'Te lo recordamos a tu hora. Como mucho, tres a la vez.'],
  ['hecho', 'Márcalo en Hoy', 'Con un toque cuando lo hagas: verás tu racha y tus semanas.'],
];
const leerLocal = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const ponerLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

// (76) Abrir con el paso de una vista a otra (la ilustración de la tarjeta crece hasta la portada), si el móvil lo sabe hacer
function conTransicion(fn) {
  if (!quieto() && typeof document !== 'undefined' && document.startViewTransition) { try { const t = document.startViewTransition(fn); [t.ready, t.finished, t.updateCallbackDone].forEach((x) => x?.catch?.(() => {})); return; } catch { /* */ } }
  fn();
}

// (56) Una cifra que cuenta hasta su valor al entrar (una vez)
function useCuenta(v) {
  const [n, setN] = useState(() => (quieto() ? v : 0));
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current || quieto()) { setN(v); return undefined; }
    hecho.current = true;
    const t0 = performance.now();
    let raf = 0;
    const paso = (t) => { const f = Math.min(1, (t - t0) / 700); setN(Math.round(v * (1 - (1 - f) ** 3))); if (f < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    return () => { cancelAnimationFrame(raf); setN(v); };
  }, [v]);
  return n;
}

// (73) El momento del día, dibujado: el sol saliendo, el sol bajando o la luna
function IcoMomento({ m, t = 14 }) {
  if (m === 'noche') return <Icono n="luna" style={ico(t)} />;
  // (8/12/2026) antes de entrenar, tus días de cardio y después de entrenar: el icono de su pieza
  // (9/12/2026) y los demás que no son la mañana ni la tarde (cuando lo necesites, los de Alimentación, al sol): el suyo,
  // que hasta ahora salía el sol poniéndose
  if (m !== 'manana' && m !== 'tarde' && MOMENTOS[m]) return <Icono n={MOMENTOS[m][1]} style={ico(t)} />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style={ico(t)}>
      <path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v3M5.2 9.2l1.6 1.6M18.8 9.2l-1.6 1.6" />
      <path d={m === 'manana' ? 'M9.5 22l2.5-2.5 2.5 2.5' : 'M9.5 19.5l2.5 2.5 2.5-2.5'} />
    </svg>
  );
}

// Adónde ir con lo que se pidió desde fuera: un protocolo (su id) o una sección («seccion:<id>», la línea de los lunes de Hoy)
function vistaDe(id) {
  if (/^seccion:/.test(id || '')) { const s = SECCIONES_PROTOCOLOS.find((x) => x.id === id.slice(8)); return s ? { seccion: s.id, protocolo: null } : null; }
  const p = id && protocoloPorId(id);
  return p ? { seccion: p.seccion, protocolo: p.id } : null;
}

// salud: si tiene el permiso de datos de salud (para los pasos de Salud en la semana base de Movimiento)
// pestanas e irA: las pestañas de la app y cómo ir a una (para llevar «Recetas con tu ración» a Recetas o a Comidas)
export function Protocolos({ salud = false, pestanas = [], irA = null }) {
  const datos = useProtocolos();
  const [vista, setVista] = useState(() => vistaDe(tomarProtocolo()) || { seccion: null, protocolo: null });
  const [dir, setDir] = useState(null);
  const ir = (v, d = 'adelante') => conTransicion(() => { setDir(d); setVista(v); arriba(); });
  // (24) un enlace directo (#protocolo/<id>) con la pantalla ya abierta
  useEffect(() => alPedirProtocolo((id) => { const v = vistaDe(id); if (v) ir(v); }), []);
  const sec = SECCIONES_PROTOCOLOS.find((s) => s.id === vista.seccion) || null;
  const p = vista.protocolo ? protocoloPorId(vista.protocolo) : null;
  // (F11) «atrás» (el gesto o el botón del móvil): de la ficha a su sección y de la sección a todas
  useAtras(!!sec, () => ir(p ? { seccion: p.seccion, protocolo: null } : { seccion: null, protocolo: null }, 'atras'), 2);
  const cielo = cieloDe(partesMadrid().hora);
  const aTodos = () => ir({ seccion: null, protocolo: null }, 'atras');
  const aSeccion = (s) => ir({ seccion: s, protocolo: null }, 'atras');
  return (
    <div class="contenido prot-pantalla" data-cielo={cielo} data-sec={sec?.id}>
      <CabeceraGrande>
        <div class="titulo">
          <h1>{p ? p.titulo : sec ? sec.titulo : 'Protocolos'}</h1>
          {/* (87) en la ficha, la miga: Protocolos › su sección */}
          {p ? (
            <nav class="sub prot-miga" aria-label="Estás en">
              <button type="button" class="prot-miga-b" onClick={aTodos}>Protocolos</button><span aria-hidden="true">›</span>
              <button type="button" class="prot-miga-b" onClick={() => aSeccion(p.seccion)}>{sec?.titulo}</button>
            </nav>
          ) : <div class="sub">{sec ? sec.frase : 'Hábitos con evidencia para dormir, recuperarte y rendir mejor'}</div>}
        </div>
      </CabeceraGrande>
      <div class="prot-cuerpo" data-dir={dir || undefined} key={`${vista.seccion}|${vista.protocolo}`} onAnimationEnd={(e) => { if (e.target === e.currentTarget) setDir(null); }}>
        {p ? <Ficha key={p.id} p={p} datos={datos} cielo={cielo} salud={salud} pestanas={pestanas} irPestana={irA} alVolver={() => aSeccion(p.seccion)} alIr={(id, d) => ir({ seccion: protocoloPorId(id).seccion, protocolo: id }, d)} />
          : sec ? <Seccion sec={sec} datos={datos} salud={salud} alAbrir={(id) => ir({ seccion: sec.id, protocolo: id })} alIr={ir} alVolver={aTodos} />
            : <Portada datos={datos} cielo={cielo} ir={ir} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------- Portada
function Portada({ datos, cielo, ir }) {
  const activos = activosDe(datos.datos);
  const hoy = fechaMadrid();
  const vistos = protocolosVistos();
  const semana = resumenSemana(datos.datos, hoy);
  const empieza = !activos.length && datos.datos ? primerProtocolo() : null;
  // (21) buscar y filtrar
  const [q, setQ] = useState('');
  const [sello, setSello] = useState(null);
  const [soloAct, setSoloAct] = useState(false);
  const buscando = !!(q.trim() || sello || soloAct);
  const resultados = buscando ? buscarProtocolos(q, { sello, activos: soloAct ? new Set(activos.map((x) => x.protocolo.id)) : null }) : [];
  // (33) el primer uso
  const [guia, setGuia] = useState(() => (leerLocal(CLAVE_GUIA) ? -1 : 0));
  const cerrarGuia = () => { ponerLocal(CLAVE_GUIA, '1'); setGuia(-1); };
  // (31) los que quiere probar más adelante
  const probar = paraProbar(leerLocal).map((id) => protocoloPorId(id)).filter((x) => x && !activos.some((a) => a.protocolo.id === x.id));
  const conProt = SECCIONES_PROTOCOLOS.filter((s) => protocolosDe(s.id).length);
  const pronto = SECCIONES_PROTOCOLOS.filter((s) => !protocolosDe(s.id).length);
  // (55) lo que te toca hoy
  const pendientes = activos.map(({ protocolo: x }) => ({ x, st: estadoProtocolo(datos.datos, x.id, hoy) })).filter(({ st }) => !st.hoy && !st.enPausa);
  const abrir = (x) => ir({ seccion: x.seccion, protocolo: x.id });
  // (52) la ilustración de portada según la hora (amanecer, tarde o noche); sin la de esa hora, la de siempre
  const imgPortada = hayImagen(IMG_CIELO[cielo]) ? IMG_CIELO[cielo] : IMG_PORTADA;
  const tarjetaSeccion = (s, i, ancha) => {
    const lista = protocolosDe(s.id);
    const n = lista.length;
    const nuevos = lista.filter((x) => !vistos.has(x.id)).length;
    return (
      <li key={s.id} style={`--i:${i}`} data-ancha={ancha ? '' : undefined}>
        <button type="button" class="prot-tarjeta" data-seccion={s.id} data-sec={s.id} data-vacia={n ? undefined : ''} onClick={() => ir({ seccion: s.id, protocolo: null })}>
          <span class="prot-tarjeta-img"><Imagen id={s.img} clase="prot-img" tamanos={ancha ? '(min-width: 720px) 640px, 100vw' : '(min-width: 720px) 300px, 44vw'} />
            <span class={`chip ${n ? 'morado' : ''} prot-insignia`} data-vacia={n ? undefined : ''}>{resumenSeccion(s.id)}</span>
            {nuevos > 0 && <span class="prot-nuevo" aria-label={nuevos === 1 ? '1 nuevo' : `${nuevos} nuevos`}>Nuevo</span>}</span>
          <span class="prot-tarjeta-txt">
            <strong><span class="prot-sec-ico" data-sec={s.id} aria-hidden="true"><Icono n={ICONO_SECCION[s.id] || 'sol'} style={ico(14)} /></span> {s.titulo}</strong>
            <span class="mini terciario">{s.frase}</span>
          </span>
        </button>
      </li>
    );
  };
  return (
    <div class="pila">
      {/* (orden 963, 22/12/2026) lo tuyo, lo primero: la portada, pequeña y al lado de su frase (antes, a todo el ancho y una encima
          de otra: los protocolos empezaban a pantalla y media) */}
      <div class="prot-cab">
        <figure class="prot-portada prot-portada-inicio" data-cielo={cielo}><Imagen id={imgPortada} clase="prot-img" tamanos="96px" prioridad /></figure>
        <p class="secundario prot-intro"><span>Cada protocolo, revisado con los estudios: qué tiene base, cómo aplicarlo y cuándo te lo recuerda la app.</span></p>
      </div>
      {/* (33) el primer uso: tres pasos */}
      {guia >= 0 && (
        <section class="panel panel-pad prot-guia" aria-label="Cómo funciona">
          <span class="prot-guia-ico" aria-hidden="true"><Icono n={GUIA[guia][0]} style={ico(20)} /></span>
          <div class="pila-xs"><span class="mini prot-guia-paso">{`${guia + 1} de ${GUIA.length}`}</span><strong>{GUIA[guia][1]}</strong><span class="peq secundario">{GUIA[guia][2]}</span></div>
          <div class="prot-guia-pie">
            <span class="prot-guia-puntos" aria-hidden="true">{GUIA.map((_, i) => <i key={i} data-ok={i <= guia ? '' : undefined} />)}</span>
            <button type="button" class="btn-texto peq" onClick={cerrarGuia}>Saltar</button>
            <button type="button" class="btn btn-peq btn-primario" onClick={() => (guia < GUIA.length - 1 ? setGuia(guia + 1) : cerrarGuia())}>{guia < GUIA.length - 1 ? 'Siguiente' : 'Entendido'}</button>
          </div>
        </section>
      )}
      {/* (21) buscar y filtrar */}
      <div class="prot-buscar" role="search">
        <label class="prot-buscar-campo"><Icono n="buscar" style={ico(18, 'tinta-2')} /><span class="sr">Buscar un protocolo</span>
          <input type="search" value={q} placeholder="Buscar un protocolo" onInput={(e) => setQ(e.currentTarget.value)} /></label>
        <div class="selector-chips prot-filtros" role="group" aria-label="Filtrar">
          {['solida', 'prometedora'].map((k) => <button key={k} type="button" aria-pressed={sello === k ? 'true' : 'false'} onClick={() => setSello(sello === k ? null : k)}><Icono n={ICONO_SELLO[k]} style={ico(14)} /> {SELLOS[k][0]}</button>)}
          {activos.length > 0 && <button type="button" aria-pressed={soloAct ? 'true' : 'false'} onClick={() => setSoloAct(!soloAct)}><Icono n="hecho" style={ico(14)} /> Solo los activados</button>}
        </div>
      </div>
      {buscando ? (
        <section class="pila-s" aria-label="Resultados">
          <p class="mini secundario" role="status">{resultados.length === 1 ? '1 protocolo' : `${resultados.length} protocolos`}</p>
          {resultados.length ? (
            <ul class="prot-lista prot-lista-larga">{resultados.map((x, i) => <TarjetaProtocolo key={x.id} p={x} i={i} datos={datos} vistos={vistos} alAbrir={() => abrir(x)} />)}</ul>
          ) : <p class="peq secundario prot-sin">Ningún protocolo con eso. Prueba con otra palabra.</p>}
        </section>
      ) : (
        <>
          {/* (64, 60, F20) Si aún no tiene ninguno: el estado vacío con por dónde empezar */}
          {empieza && (
            <section class="panel panel-pad pila-s prot-vacio" aria-label="Aún no tienes ninguno">
              <strong>Aún no tienes ninguno activado</strong>
              <span class="peq secundario">Empieza por uno: en unos días verás tu racha.</span>
              <button type="button" class="prot-empieza" data-protocolo={empieza.id} onClick={() => abrir(empieza)}>
                {hayImagen(empieza.img) && <span class="prot-empieza-img"><Imagen id={empieza.img} clase="prot-img" tamanos="(min-width: 720px) 560px, 92vw" /></span>}
                <span class="prot-empieza-txt"><span class="pila-xs"><span class="mini prot-empieza-et">Por dónde empezar</span><strong>{empieza.titulo}</strong><span class="mini secundario">{empieza.corto}</span></span>
                  <Icono n="derecha" style={ico(18, 'morado')} /></span>
              </button>
            </section>
          )}
          {activos.length > 0 && (
            <>
              <h2 class="etq prot-h-bloque">Tus protocolos</h2>
              <section class="panel panel-pad pila-s prot-activos" aria-label="Los que tienes activados">
                <div class="prot-activos-cab">
                  {/* (53, 54, F14) un aro por protocolo y los siete días alrededor */}
                  <Anillos datos={datos.datos} activos={activos} hoy={hoy} semana={semana} />
                  <span class="pila-xs"><strong>Los que tienes activados</strong>
                    <span class="mini secundario">{activos.length} de {MAX_ACTIVOS} · esta semana, {semana.hechos} de {semana.posibles} {dias(semana.posibles)}</span></span>
                </div>
                {/* (55) Hoy te toca */}
                {pendientes.length > 0 && (
                  <div class="prot-toca" role="group" aria-label="Hoy te toca">
                    <span class="mini secundario">Hoy te toca</span>
                    {pendientes.map(({ x, st }) => {
                      const h = st.aviso && (!st.dias || st.dias.includes(diaIso(hoy))) ? avisoDeHoy(st.aviso, x, hoy) : null;
                      return <button key={x.id} type="button" class="prot-toca-b" data-sec={x.seccion} onClick={() => abrir(x)}><IcoMomento m={x.momento} /> {x.titulo}{h && <span class="num prot-toca-h">{h}</span>}</button>;
                    })}
                  </div>
                )}
                <ul class="prot-lista">
                  {activos.map(({ protocolo: x }) => {
                    const st = estadoProtocolo(datos.datos, x.id, hoy);
                    const rd = rachaDetalle(datos.datos, x.id, hoy), racha = rd.n;
                    return (
                      <li key={x.id}><button type="button" class="prot-fila prot-fila-activa" data-hecho-hoy={st.hoy ? '' : undefined} onClick={() => abrir(x)}>
                        <span class="prot-fila-ico" aria-hidden="true" data-ok={st.hoy ? '' : undefined} data-sec={x.seccion}><Icono n={ICONO_SECCION[x.seccion] || 'sol'} style={ico(20)} /></span>
                        <span class="pila-xs"><strong>{x.titulo}</strong>
                          <span class="mini terciario">{st.enPausa ? textoPausa(st.pausa) : `${st.semanal ? textoSemanaProtocolo(st.semanal) : `${st.hechos7} de 7 días esta semana`}${racha >= 2 ? ` · ${textoRacha(rd)}` : ''}`}</span>
                          <span class="prot-puntos" aria-hidden="true">{st.semana.map((d) => <i key={d.fecha} data-hecho={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} data-pausa={d.pausa ? '' : undefined} />)}</span></span>
                        <Icono n="derecha" />
                      </button></li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}
          {/* (31) Para probar más adelante */}
          {probar.length > 0 && (
            <section class="pila-s" aria-label="Para probar más adelante">
              <h2 class="etq prot-h-bloque">Para probar más adelante</h2>
              <ul class="prot-lista">{probar.map((x) => (
                <li key={x.id}><button type="button" class="prot-fila prot-fila-probar" onClick={() => abrir(x)}>
                  <span class="pila-xs"><strong>{x.titulo}</strong><span class="mini terciario">{x.corto}</span></span><Icono n="derecha" />
                </button></li>
              ))}</ul>
            </section>
          )}
          <h2 class="etq prot-h-bloque">Secciones</h2>
          {/* (57) la sección con protocolos, a todo el ancho; (59) las de «Pronto», juntas al final */}
          <ul class="prot-secciones" aria-label="Secciones">{conProt.map((s, i) => tarjetaSeccion(s, i, true))}</ul>
          {pronto.length > 0 && (
            <>
              <h2 class="etq prot-h-bloque prot-h-pronto">Próximamente</h2>
              <ul class="prot-secciones prot-secciones-pronto" aria-label="Próximamente">{pronto.map((s, i) => tarjetaSeccion(s, i + conProt.length, false))}</ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

// (53, 54, 56, F14, V9) Un aro por protocolo activado (como los de actividad), los siete días alrededor como cuentas y, en el
// centro, el porcentaje de la semana entre todos, que cuenta hasta su valor al entrar
function Anillos({ datos, activos, hoy, semana }) {
  const f = semana.posibles ? Math.min(1, semana.hechos / semana.posibles) : 0;
  const pct = useCuenta(Math.round(f * 100));
  const R = [27, 21, 15];
  const cuentas = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(hoy, i - 6);
    const tocan = activos.filter(({ fila }) => fila.desde && fila.desde <= fecha && !enPausa(fila, fecha));
    const hechos = tocan.filter(({ protocolo: p }) => (datos?.hechos || []).some((h) => h.protocolo === p.id && h.fecha === fecha)).length;
    return { fecha, n: tocan.length ? (hechos === tocan.length ? 2 : hechos ? 1 : 0) : -1 };
  });
  return (
    <span class="prot-anillo prot-anillos" role="img" aria-label={`Esta semana, ${semana.hechos} de ${semana.posibles} ${dias(semana.posibles)}`} data-lleno={semana.posibles && semana.hechos >= semana.posibles ? '' : undefined}>
      <svg class="prot-anillos-svg" viewBox="0 0 72 72" aria-hidden="true">
        {activos.slice(0, 3).map(({ protocolo: p }, i) => {
          const st = estadoProtocolo(datos, p.id, hoy);
          return (
            <g key={p.id}>
              <circle class="prot-aro-fondo" cx="36" cy="36" r={R[i]} />
              <circle class="prot-aro-valor" data-n={i} cx="36" cy="36" r={R[i]} pathLength="100" style={`--f:${st.hechos7 / 7}`} transform="rotate(-90 36 36)" />
            </g>
          );
        })}
        {cuentas.map((c, i) => {
          const a = (-90 + i * (360 / 7) + 360 / 14) * (Math.PI / 180);
          return <circle key={c.fecha} class="prot-cuenta" data-n={c.n} data-hoy={c.fecha === hoy ? '' : undefined} cx={36 + 33.5 * Math.cos(a)} cy={36 + 33.5 * Math.sin(a)} r="2.2" />;
        })}
      </svg>
      <span class="prot-num prot-anillos-num">{pct}<small class="prot-pct">%</small></span>
    </span>
  );
}

// ---------------------------------------------------------------------------------------------------------------- Sección
function Seccion({ sec, datos, salud = false, alAbrir, alIr = null, alVolver }) {
  const lista = protocolosDe(sec.id);
  const hoy = fechaMadrid();
  const vistos = protocolosVistos();
  const [hoja, setHoja] = useState(null);
  const { aviso, atleta } = useApp();
  const activosIds = new Set(activosDe(datos.datos).map((x) => x.protocolo.id));
  const act = lista.filter((x) => activosIds.has(x.id));
  const resto = lista.filter((x) => !activosIds.has(x.id));
  const lleno = activosIds.size >= MAX_ACTIVOS;
  const compacta = lista.length > 3;
  const fila = (x, i) => <TarjetaProtocolo key={x.id} p={x} i={i} datos={datos} vistos={vistos} compacta={compacta && i > 0} alAbrir={() => alAbrir(x.id)}
    alActivar={datos.datos && !lleno ? () => setHoja(x) : null} />;
  return (
    <div class="pila">
      <button type="button" class="btn-texto prot-volver" onClick={alVolver}><Icono n="atras" style={ico(16)} /> Todos los protocolos</button>
      {/* (65) la cabecera de la sección, con su título sobre la ilustración */}
      <figure class="prot-portada prot-portada-seccion" data-sec={sec.id}><Imagen id={sec.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad />
        <figcaption class="prot-portada-cap" aria-hidden="true"><span class="prot-sec-ico" data-sec={sec.id}><Icono n={ICONO_SECCION[sec.id] || 'sol'} style={ico(16)} /></span><strong>{sec.titulo}</strong></figcaption></figure>
      {(() => {
        const protocolos = lista.length ? (
          <>
            {/* (66) cuántos tienes activados aquí */}
            {act.length > 0 && <p class="mini secundario prot-cuantos"><Icono n="hecho" style={ico(14, 'ok')} /> {`${act.length} de ${lista.length} activados en esta sección`}</p>}
            {/* (77) primero los activados y debajo «Para probar» */}
            {act.length > 0 && <ul class="prot-lista prot-lista-larga">{act.map((x, i) => fila(x, i))}</ul>}
            {act.length > 0 && resto.length > 0 && <h2 class="etq prot-h-bloque">Para probar</h2>}
            {resto.length > 0 && <ul class="prot-lista prot-lista-larga">{resto.map((x, i) => fila(x, i + act.length))}</ul>}
          </>
        ) : (
          <div class="panel prot-pronto">
            <span class="prot-pronto-img"><Imagen id={IMG_PRONTO} clase="prot-img" tamanos="(min-width: 720px) 420px, 80vw" /></span>
            <p class="prot-pronto-titulo"><strong>Pronto</strong></p>
            <p class="secundario">Aquí irán los protocolos de esta sección, revisados con la evidencia y listos para activar.</p>
          </div>
        );
        // (8/12/2026) Movimiento y entrenamiento: su entrada (no es un protocolo), con sus protocolos justo después de «Tu semana base»
        // (8/12/2026) Control del estrés: su entrada (tu balancín), con su protocolo justo después
        // (9/12/2026) y los de otra sección que también sirven aquí (el descanso guiado, de Sueño), que se abren en la suya
        if (sec.id === 'estres') {
          const tambien = protocolosTambien(sec.id);
          return (
            <EntradaEstres alIr={alIr}>
              {lista.length > 0 && <h2 class="etq prot-h-bloque estr-h-protocolos">Protocolos para activar</h2>}
              {protocolos}
              {tambien.length > 0 && <h2 class="etq prot-h-bloque estr-h-tambien">De Sueño, también para el estrés</h2>}
              {tambien.length > 0 && <ul class="prot-lista prot-lista-larga estr-tambien">{tambien.map((x, i) => (
                <TarjetaProtocolo key={x.id} p={x} i={lista.length + i} datos={datos} vistos={vistos} compacta alAbrir={() => alIr?.({ seccion: x.seccion, protocolo: x.id })}
                  alActivar={datos.datos && !lleno && !activosIds.has(x.id) ? () => setHoja(x) : null} />
              ))}</ul>}
            </EntradaEstres>
          );
        }
        // (9/12/2026) Alimentación: su entrada (tu plato), con sus protocolos justo después
        if (sec.id === 'alimentacion') {
          return (
            <EntradaAlimentacion alIr={alIr}>
              {lista.length > 0 && <h2 class="etq prot-h-bloque ali-h-protocolos">Protocolos para activar</h2>}
              {protocolos}
            </EntradaAlimentacion>
          );
        }
        // (9/12/2026) Luz: su entrada (tu día de luz, con tus horas), con sus protocolos justo después
        if (sec.id === 'luz') {
          return (
            <EntradaLuz alIr={alIr} datos={datos.datos}>
              {lista.length > 0 && <h2 class="etq prot-h-bloque luz-h-protocolos">Protocolos para activar</h2>}
              {protocolos}
            </EntradaLuz>
          );
        }
        // (9/12/2026) Motivación y concentración: su entrada (cómo se aprende algo difícil), con sus protocolos justo después
        if (sec.id === 'motivacion') {
          return (
            <EntradaMotivacion alIr={alIr}>
              {lista.length > 0 && <h2 class="etq prot-h-bloque mot-h-protocolos">Protocolos para activar</h2>}
              {protocolos}
            </EntradaMotivacion>
          );
        }
        if (sec.id !== 'movimiento') return protocolos;
        return (
          <EntradaMovimiento salud={salud} esencial={!!atleta && esPorSuCuenta(atleta)}>
            {lista.length > 0 && <h2 class="etq prot-h-bloque mov-h-protocolos">Protocolos para activar</h2>}
            {protocolos}
          </EntradaMovimiento>
        );
      })()}
      {hoja && <HojaActivar p={hoja} datos={datos.datos} alCerrar={() => setHoja(null)} alHecho={async (txt) => { setHoja(null); await datos.recargar(true); aviso(txt); }} />}
    </div>
  );
}

// Un protocolo en la lista: su ilustración, su frase, el sello con sus tres rayas (68), el momento (73) y lo que lleva (72);
// si lo tienes, su hora (69), su semana (70) y «Hecho hoy» (71); si no, «Activar» sin entrar (74). Con su onda al tocarlo (75)
function TarjetaProtocolo({ p, i, datos, vistos, compacta = false, alAbrir, alActivar = null }) {
  const hoy = fechaMadrid();
  const st = estadoProtocolo(datos.datos, p.id, hoy);
  const rd = rachaDetalle(datos.datos, p.id, hoy), racha = rd.n;
  const img = useRef(null);
  const onda = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--ox', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--oy', `${e.clientY - r.top}px`); };
  const abrir = () => { if (img.current) img.current.style.viewTransitionName = 'prot-foto'; alAbrir(); };
  const conBoton = !st.activo && !!alActivar;
  return (
    <li style={`--i:${i}`} class="prot-item" data-compacta={compacta ? '' : undefined}>
      <button type="button" class="prot-tarjeta prot-tarjeta-larga" data-protocolo={p.id} data-sec={p.seccion} data-activo={st.activo ? '' : undefined} data-con-boton={conBoton ? '' : undefined} onPointerDown={onda} onClick={abrir}>
        {hayImagen(p.img) && <span class="prot-tarjeta-img" ref={img}><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" />
          {!vistos.has(p.id) && <span class="prot-nuevo">Nuevo</span>}</span>}
        <span class="prot-tarjeta-txt">
          <strong>{p.titulo}</strong>
          <span class="mini secundario">{p.frase}</span>
          <span class="prot-chips">
            <span class={`chip ${SELLOS[p.sello][1]} prot-chip prot-chip-sello`}><Icono n={ICONO_SELLO[p.sello]} style={ico(14)} /> {SELLOS[p.sello][0]} <Rayas s={p.sello} /></span>
            {p.momento && <span class="chip prot-chip prot-chip-momento" data-m={p.momento}><IcoMomento m={p.momento} /> {MOMENTOS[p.momento][0]}</span>}
            {p.dura && <span class="chip prot-chip prot-chip-dura"><Icono n="reloj" style={ico(14)} /> {p.dura}</span>}
            {st.activo && <span class="chip ok prot-chip prot-chip-activo"><Icono n="hecho" style={ico(14)} /> Activado</span>}
            {st.activo && racha >= 2 && <span class="chip prot-chip prot-chip-racha"><Icono n="llama" style={ico(14, 'oro')} /> {textoRacha(rd)}</span>}
          </span>
          {st.activo && (
            <span class="prot-tarjeta-suyo">
              {st.enPausa ? <span class="chip prot-chip prot-chip-pausa"><Icono n="pausa" style={ico(14)} /> {textoPausa(st.pausa)}</span>
                : st.aviso && <span class="chip prot-chip prot-tarjeta-aviso"><Icono n="reloj" style={ico(14)} /> {textoRecordatorio(st.aviso, p)}</span>}
              {st.hoy && <span class="chip ok prot-chip prot-chip-hoy"><Icono n="hecho" style={ico(14)} /> Hecho hoy</span>}
              <span class="prot-puntos" aria-hidden="true">{st.semana.map((d) => <i key={d.fecha} data-hecho={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} data-pausa={d.pausa ? '' : undefined} />)}</span>
            </span>
          )}
        </span>
      </button>
      {conBoton && <button type="button" class="btn btn-peq btn-primario prot-activar-ya" onClick={alActivar} aria-label={`Activar «${p.titulo}»`}><Icono n="mas" style={ico(14)} /> Activar</button>}
    </li>
  );
}

// (68) La evidencia en tres rayas: sólida, tres; prometedora, dos; débil, una
function Rayas({ s }) {
  return <span class="prot-rayas" data-n={RAYAS[s]} aria-hidden="true"><i /><i /><i /></span>;
}

// ---------------------------------------------------------------------------------------------------------------- Ficha
// (F8) Las partes de la ficha, para saltar
const PARTES = [['prot-como', 'Cómo hacerlo'], ['prot-porque', 'Por qué'], ['prot-preguntas', 'Preguntas'], ['prot-escuchar', 'Para escuchar'], ['prot-fuentes-t', 'Fuentes']];
const saltar = (id) => { const el = document.getElementById(id); if (!el) return; el.scrollIntoView?.({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); el.focus?.({ preventScroll: true }); };

function Ficha({ p, datos, cielo, salud = false, pestanas = [], irPestana = null, alVolver, alIr }) {
  const { backend, aviso, atleta, api, propio } = useApp();
  const [hoja, setHoja] = useState(null);   // 'activar' | 'cambiar' | { cambiarPor } | 'pausa' | 'nota' | 'calendario' | { zoom }
  const [ocupado, una] = useUnaVez();
  const [todas, setTodas] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  const [recien, setRecien] = useState(false);
  const [confeti, setConfeti] = useState(false);
  const [diaVisto, setDiaVisto] = useState(null);
  const [leyendo, setLeyendo] = useState(false);
  const [qDudas, setQDudas] = useState('');
  const [flota, setFlota] = useState(false);
  const [parte, setParte] = useState(null);
  const [, refrescar] = useState(0);
  const dudas = useRef(null);
  const raiz = useRef(null);
  const panel = useRef(null);
  const hoy = fechaMadrid();
  const ahora = partesMadrid().hora;
  const st = estadoProtocolo(datos.datos, p.id, hoy);
  const fila = (datos.datos?.protocolos || []).find((x) => x.protocolo === p.id && x.activo !== false) || null;
  const rd = rachaDetalle(datos.datos, p.id, hoy);
  const racha = rd.n;
  const hist = historialProtocolo(datos.datos, p.id, hoy);
  const proximo = proximoAviso(st, p, hoy, ahora);
  const falta = faltaPara(proximo, hoy, ahora);
  const lleno = llenoDe(datos.datos, p.id);
  const sig = siguienteProtocolo(p);
  const ant = anteriorProtocolo(p);
  const flojo = st.activo ? diaFlojo(datos.datos, p.id, hoy) : null;
  const frente = st.activo ? frenteSemanaPasada(datos.datos, p.id, hoy) : null;
  const logros = st.activo ? logrosDe(datos.datos, p.id, hoy) : [];
  const probar = paraProbar(leerLocal).includes(p.id);
  // (sin la 115, cargando o sin conexión no hay nada que enseñar de lo suyo: solo la ficha)
  const conDatos = datos.datos != null;
  const baja = atleta?.estado === 'baja';
  // (36-38) pausar, los días y la nota, solo con la 117
  const con117 = useCarga(() => (conDatos ? hay117(backend) : Promise.resolve(false)), [conDatos]).datos === true;
  // (8/12/2026) el cardio, con su tipo y sus minutos (solo con la 128); la fuerza, solo se activa sin entrenamiento programado
  const esCardio = p.id === 'cardio';
  const con128 = useCarga(() => (conDatos && esCardio ? hay128(backend) : Promise.resolve(false)), [conDatos, esCardio]).datos === true;
  const soloLee = !!p.soloSinEntreno && conEntrenamiento(atleta) && !st.activo;
  // (22) ¿Me sirve?: sus check-ins de antes y de después de activarlo
  const ck = useCarga(() => (st.activo && st.desde && atleta?.id && !propio
    ? backend.select('checkins', { eq: { atleta_id: atleta.id }, gte: { semana_inicio: sumarDias(st.desde, -35) }, cols: 'semana_inicio,horas_sueno,energia' }).catch(() => [])
    : Promise.resolve([])), [st.activo, st.desde, atleta?.id]);
  const sirve = st.activo ? meSirve(ck.datos || [], st.desde) : null;
  // (F7) ¿le van a llegar los recordatorios? (los avisos de protocolos encendidos y las notificaciones sin bloquear)
  const conAviso = st.activo && !!st.aviso;
  const prefs = useCarga(() => (conAviso && api?.preferenciasNotificaciones ? api.preferenciasNotificaciones().catch(() => null) : Promise.resolve(null)), [conAviso]);
  const problema = conAviso && !st.enPausa ? avisoRecordatorios({ prefs: prefs.datos, permiso: typeof window !== 'undefined' ? window.Notification?.permission : 'default' }) : null;
  // (115) «Pregúntale a tu coach»: quien tiene chat (no quien va por su cuenta ni el coach en su modo atleta)
  const conChat = !propio && atleta && !esPorSuCuenta(atleta);
  // (F19) abierto: ya no es «Nuevo»
  useEffect(() => { apuntarVisto(p.id); }, [p.id]);
  // (30) al salir de la ficha, se calla
  useEffect(() => () => callar(), []);
  // (84) el índice marca la parte en la que estás; (89) «Activar» flotante cuando el recuadro de lo tuyo ya ha quedado arriba
  useEffect(() => {
    // (84) la parte en la que estás: la última cuyo título ya ha pasado del tercio de arriba de la pantalla
    let raf = 0;
    const mira = () => { raf = 0; const lim = window.innerHeight * 0.35; let cur = null; for (const [id] of PARTES) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < lim) cur = id; } setParte(cur); };
    const alBajar = () => { if (!raf) raf = requestAnimationFrame(mira); };
    window.addEventListener('scroll', alBajar, { passive: true });
    mira();
    const o2 = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => setFlota(!e.isIntersecting && e.boundingClientRect.top < 0));
    if (o2 && panel.current) o2.observe(panel.current);
    // (84) el índice, pegado justo debajo de la cabecera de la app
    const cab = document.querySelector('.cabecera');
    if (cab && raiz.current) raiz.current.style.setProperty('--prot-arriba', `${cab.getBoundingClientRect().height + (parseFloat(getComputedStyle(cab).top) || 0)}px`);
    return () => { window.removeEventListener('scroll', alBajar); if (raf) cancelAnimationFrame(raf); o2?.disconnect(); };
  }, [p.id, conDatos, st.activo]);
  // (F3, F15, 32, 34, 27, 94) marcar hoy u otro día de la semana: su toque, sin conexión se queda en el móvil, se anuncia,
  // dice los logros nuevos y, si cierra la semana, el confeti
  const marcarDia = (fecha, hecho) => {
    // (128) el cardio por tu cuenta: antes, cuál ha sido y cuántos minutos
    if (hecho && esCardio && con128) { setHoja({ cardio: fecha }); return Promise.resolve(); }
    const antes7 = st.hechos7;
    const ahora7 = antes7 + (hecho ? 1 : -1) * (st.semana.some((d) => d.fecha === fecha) ? 1 : 0);
    const semanaLlena = hecho && antes7 < 7 && ahora7 === 7;
    // (149) un toque distinto al completar la semana
    vibrar(semanaLlena ? 'anillo' : hecho ? 'hecho' : 'elegir', { sonido: false });
    setAnuncio(`${hecho ? 'Marcado' : 'Desmarcado'}: ${ahora7} de 7`);
    if (semanaLlena && !quieto()) { setConfeti(true); setTimeout(() => setConfeti(false), 2200); }
    const despues = conHecho(datos.datos, p.id, fecha, hecho);
    return datos.alMomento((x) => conHecho(x, p.id, fecha, hecho), () => marcarConCola(backend, p.id, hecho, fecha, atleta?.id))
      .then((r) => {
        if (r?.enCola) aviso('Sin conexión: se guardará al volver la cobertura');
        if (hecho) for (const l of logrosNuevos(despues, p.id, hoy)) aviso(`Logro: ${l.titulo}`, 'ok');
      })
      .catch((e) => aviso(e.message, 'error'));
  };
  const marcar = () => marcarDia(hoy, !st.hoy);
  // (128) guardar el cardio de un día con su tipo y sus minutos (lo marca si no lo estaba)
  const guardarCardio = (fecha, tipo, minutos) => {
    const despues = conCardio(datos.datos, p.id, fecha, tipo, minutos);
    return datos.alMomento((x) => conCardio(x, p.id, fecha, tipo, minutos), () => cardioProtocolo(backend, fecha, tipo, minutos)).then(() => {
      vibrar('hecho', { sonido: false });
      setHoja(null);
      aviso(`Guardado: ${TIPOS_CARDIO.find(([k]) => k === tipo)[1].toLowerCase()}, ${minutos} min`, 'ok');
      for (const l of logrosNuevos(despues, p.id, hoy)) aviso(`Logro: ${l.titulo}`, 'ok');
    });
  };
  const deHoy = st.cardioHoy ? `${TIPOS_CARDIO.find(([k]) => k === st.cardioHoy.tipo)?.[1] || ''} · ${st.cardioHoy.minutos} min` : null;
  // (F4) quitar, con «Deshacer» (vuelve a activarlo con su mismo recordatorio)
  const quitar = () => una(async () => {
    const antes = st.aviso;
    try {
      await quitarProtocolo(backend, p.id); await datos.recargar(true);
      aviso('Quitado: ya no te lo recordamos', 'ok', { texto: 'Deshacer', fn: async () => { try { await activarProtocolo(backend, p, antes); await datos.recargar(true); aviso('Vuelve a estar activado'); } catch (e) { aviso(e.message, 'error'); } } });
    } catch (e) { aviso(e.message, 'error'); }
  });
  // (36) reanudar
  const reanudar = () => una(async () => { try { await pausarProtocolo(backend, p.id, null); await datos.recargar(true); aviso('Reanudado: vuelve a contar'); } catch (e) { aviso(e.message, 'error'); } });
  // (F7) encender otra vez los avisos de protocolos, desde aquí
  const encender = () => una(async () => {
    try { await api.guardarPreferenciasNotificaciones({ ...prefs.datos, desactivados: (prefs.datos?.desactivados || []).filter((t) => t !== 'protocolos') }); await prefs.recargar(true); aviso('Recordatorios de protocolos encendidos'); } catch (e) { aviso(e.message, 'error'); }
  });
  // (F13, 24) compartirlo: el menú del móvil (con su enlace directo) o, si no hay, copiado
  const compartir = async () => {
    const texto = `${textoCompartir(p)}\n\n${enlaceProtocolo(p.id)}`;
    try {
      if (navigator.share) { await navigator.share({ title: p.titulo, text: texto }); return; }
      await navigator.clipboard.writeText(texto); aviso('Copiado: pégalo donde quieras');
    } catch (e) { if (e?.name !== 'AbortError') aviso('No se ha podido compartir', 'error'); }
  };
  // (30) escuchar la ficha con la voz del móvil
  // (tanda de diciembre) en la app de iPhone, con su voz: por partes y con la pantalla bloqueada
  const nativo = useEscucha(`protocolo:${p.id}`);
  const escuchar = () => {
    if (hayEscuchaNativa()) { if (nativo) mandoEscucha('parar'); else escucharNativo({ clave: `protocolo:${p.id}`, titulo: p.titulo, de: 'Protocolo', partes: partesDeProtocolo(p) }); return; }
    if (leyendo) { callar(); setLeyendo(false); return; }
    const t = [p.titulo, p.frase, 'Cómo hacerlo.', ...p.pasos, 'Por qué funciona.', p.porque, 'Consulta antes si.', p.consulta].join(' ');
    hablar(t, { forzar: true });
    setLeyendo(true);
    try { const u = window.speechSynthesis; const mira = setInterval(() => { if (!u?.speaking) { setLeyendo(false); clearInterval(mira); } }, 800); } catch { setLeyendo(false); }
  };
  // (29) el recordatorio, al calendario del móvil
  const alCalendario = () => { const t = icsProtocolo(p, st, hoy); if (t) descargarArchivo(`protocolo-${p.id}.ics`, t, 'text/calendar'); };
  // (31) para probar más adelante
  const alternarProbando = () => { const n = alternarProbar(p.id, leerLocal, ponerLocal); aviso(n.includes(p.id) ? 'Guardado para probar más adelante' : 'Quitado de «Para probar»'); refrescar((x) => x + 1); };
  // (F9) abrir o cerrar todas las preguntas
  const abrirTodas = () => { const v = !todas; dudas.current?.querySelectorAll('details').forEach((d) => { d.open = v; }); setTodas(v); };
  // (124) deslizar con el dedo al anterior o al siguiente de la sección (no sobre lo que ya se desliza)
  const toque = useRef(null);
  const tocaIni = (e) => { if (e.target.closest?.('.prot-pasos, .prot-indice, .prot-atajos, input, textarea, .prot-rueda')) { toque.current = null; return; } const t = e.touches[0]; toque.current = { x: t.clientX, y: t.clientY }; };
  const tocaFin = (e) => {
    const t0 = toque.current; toque.current = null;
    if (!t0 || hoja) return;
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
    if (Math.abs(dx) > 90 && Math.abs(dy) < 40) { const otro = dx < 0 ? sig : ant; if (otro) alIr(otro.id, dx < 0 ? 'adelante' : 'atras'); }
  };
  const [nombre, tono] = SELLOS[p.sello];
  const ap = p.apoyo || {};
  const partes = PARTES.filter(([id]) => id !== 'prot-escuchar' || p.escuchar?.length);
  const zoom = (id, pie) => setHoja({ zoom: id, pie });
  const llama = nivelLlama(rachaEnDias(rd));
  const animo = animoRacha(rachaEnDias(rd));
  const pctHist = hist.posibles ? Math.round((hist.hechos / hist.posibles) * 100) : 0;
  const dudasVisibles = p.preguntas.map(([q, r]) => !qDudas.trim() || llano(`${q} ${r}`).includes(llano(qDudas.trim())));
  const puedeActivar = conDatos && !baja && !st.activo;
  return (
    <div class="pila prot-ficha" ref={raiz} onTouchStart={tocaIni} onTouchEnd={tocaFin}>
      {/* (85) la barra fina de lo leído */}
      <span class="prot-leido" aria-hidden="true" />
      <p class="sr" aria-live="polite">{anuncio}</p>
      <div class="prot-ficha-barra">
        <button type="button" class="btn-texto prot-volver" onClick={alVolver}><Icono n="atras" style={ico(16)} /> Volver</button>
        <span class="prot-barra-der">
          {/* (30) escuchar; (86) compartir, redondos */}
          {typeof window !== 'undefined' && ('speechSynthesis' in window || hayEscuchaNativa()) && (
            <button type="button" class="prot-redondo" aria-pressed={leyendo || nativo ? 'true' : 'false'} aria-label={leyendo || nativo ? 'Parar la lectura' : 'Escuchar esta ficha'} onClick={escuchar}><Icono n={leyendo || nativo ? 'parar' : 'altavoz'} style={ico(18)} /></button>
          )}
          <button type="button" class="prot-redondo prot-compartir" aria-label="Compartir" onClick={compartir}><Icono n="compartir" style={ico(18)} /></button>
          {/* (148) y en el muro del equipo (los que se comparten) */}
          <BotonProtocoloAlEquipo p={p} clase="prot-redondo c48-al-equipo-prot" estilo={ico(18)} />
        </span>
      </div>
      {/* (79, 80, 76) la portada de borde a borde, con el título sobre el velo; se mueve algo más despacio al bajar */}
      {hayImagen(p.img) && (
        <figure class="prot-portada prot-portada-ficha" data-sec={p.seccion} style="view-transition-name: prot-foto"><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad />
          <figcaption class="prot-portada-cap" aria-hidden="true"><strong>{p.titulo}</strong></figcaption></figure>
      )}
      {/* (81) los chips rápidos: momento, cuánto lleva y evidencia; (88) y cuánto se tarda en leer */}
      <div class="prot-chips prot-chips-ficha">
        {p.momento && <span class="chip prot-chip prot-chip-momento" data-m={p.momento}><IcoMomento m={p.momento} /> {MOMENTOS[p.momento][0]}</span>}
        {p.dura && <span class="chip prot-chip prot-chip-dura"><Icono n="reloj" style={ico(14)} /> {p.dura}</span>}
        <span class={`chip ${tono} prot-chip`}><Icono n={ICONO_SELLO[p.sello]} style={ico(14)} /> {nombre}</span>
        <span class="mini terciario prot-lee"><Icono n="documento" style={ico(14)} /> {`Se lee en ${minutosLectura(p)} min`}</span>
      </div>
      <p class="prot-entrada">{p.frase}</p>
      {/* (8/12/2026) en «Caminar cada día», tus pasos de esta semana frente a tu meta */}
      {p.id === 'caminar' && conDatos && <PasosDeLaSemana salud={salud} />}
      {/* (9/12/2026) Alimentación: los vasos de hoy, tu ración y sus recetas, lo de hoy de tus hábitos de comida y «¿Es ultraprocesado?» */}
      {p.seccion === 'alimentacion' && <ExtraAlimentacion p={p} pestanas={pestanas} irPestana={irPestana} puedeMarcar={conDatos && st.activo && !st.hoy && !st.enPausa && !baja} alMarcar={() => marcarDia(hoy, true)} />}
      {/* (9/12/2026) en «Sol en la piel», el índice UV de hoy (AEMET, fuera de la app) */}
      {p.id === 'sol-piel' && <BotonUV />}
      {/* (82) el sello con su medidor y qué significa cada uno */}
      <div class="prot-sello">
        <span class="prot-sello-fila"><span class={`chip ${tono} prot-chip`}><Icono n={ICONO_SELLO[p.sello]} style={ico(14)} /> {nombre} <Rayas s={p.sello} /></span><span class="mini terciario">{p.selloPor}</span></span>
        <details class="prot-escala">
          <summary class="mini">¿Qué significa?</summary>
          <ul class="prot-escala-l">{ESCALA_SELLOS.map(([k, t]) => <li key={k} data-actual={k === p.sello ? '' : undefined}><span class={`chip ${SELLOS[k][1]} prot-chip`}>{SELLOS[k][0]} <Rayas s={k} /></span><span class="mini secundario">{t}</span></li>)}</ul>
        </details>
      </div>
      {/* (84, F8) el índice, pegado arriba al bajar, con la parte en la que estás */}
      <nav class="prot-indice" aria-label="En esta ficha">
        {partes.map(([id, t]) => <button key={id} type="button" class="prot-indice-b" aria-current={parte === id ? 'true' : undefined} onClick={() => saltar(id)}>{t}</button>)}
      </nav>
      {/* (8/12/2026) la fuerza, con entrenamiento programado: solo para leer */}
      {conDatos && !baja && soloLee && (
        <section ref={panel} class="panel panel-pad pila-s prot-solo-lee" aria-label="Lo tuyo">
          <span class="prot-estado-ico" aria-hidden="true"><Icono n="rayo" style={ico(20)} /></span>
          <strong>Tu entrenamiento ya lo llevas programado</strong>
          <p class="peq secundario">Esta ficha es para hacer bien cada sesión. Tus sesiones ya cuentan en la pieza «Fuerza» de tu semana base.</p>
        </section>
      )}
      {conDatos && !baja && !soloLee && (
        <section ref={panel} class="panel panel-pad pila-s prot-estado" aria-label="Lo tuyo" data-activo={st.activo ? '' : undefined} data-cielo={cielo} data-recien={recien ? '' : undefined}>
          {st.activo ? (
            <>
              <div class="prot-estado-cab">
                <span class="prot-estado-ico" aria-hidden="true"><Icono n="hecho" style={ico(20)} /></span>
                <div class="pila-xs"><strong>Lo tienes activado</strong>
                  <span class="peq secundario prot-aviso-txt">{!st.aviso && !st.enPausa && <Icono n="silencio" style={ico(14, 'tinta-3')} />}{textoAviso(st, p, hoy)}</span></div>
                {racha >= 2 && <span class="chip prot-chip prot-chip-racha"><span class="prot-llama" data-nivel={llama} aria-hidden="true"><Icono n="llama" style={ico(14, 'oro')} /></span> {textoRacha(rd)}</span>}
              </div>
              {/* (8/12/2026) los de por semanas: esta semana, de lunes a domingo, frente a su meta */}
              {st.semanal && (
                <p class="peq prot-semanal" data-cumplida={st.semanal.cumplida ? '' : undefined}>
                  <span class="prot-semanal-n num">{st.semanal.hechos}<small>/{st.semanal.meta}</small></span>
                  <span>{st.semanal.cumplida ? `${textoSemanaProtocolo(st.semanal)}: cumplida` : `${textoSemanaProtocolo(st.semanal)}: te ${st.semanal.falta === 1 ? 'falta 1' : `faltan ${st.semanal.falta}`}`}</span>
                </p>
              )}
              {/* (106) una frase de ánimo según la racha; (35) un día suelto no la rompe */}
              {animo && <p class="mini prot-animo">{animo}{rd.comodines > 0 ? '. Un día suelto no rompe la racha.' : ''}</p>}
              {st.enPausa && (
                <div class="prot-pausa" role="note">
                  <Icono n="pausa" style={ico(20, 'morado')} /><p class="peq">{textoPausa(st.pausa)}. Mientras, no te lo recordamos y no cuenta en tu racha.</p>
                  <button type="button" class="btn btn-peq prot-pausa-b" disabled={ocupado} onClick={reanudar}>Reanudar</button>
                </div>
              )}
              {proximo && !st.enPausa && <p class="mini secundario prot-proximo"><Icono n="campana" style={ico(14, 'morado')} /> {textoProximo(proximo)}{falta ? <span class="prot-falta"> · {falta}</span> : null}</p>}
              {problema && (
                <div class="prot-problema" role="note">
                  <Icono n="alerta" style={ico(24, 'aviso')} />
                  {problema === 'apagados'
                    ? <><p class="peq">Tienes apagados los avisos de protocolos: no te va a llegar el recordatorio.</p><button type="button" class="btn btn-peq prot-problema-b" disabled={ocupado} onClick={encender}>Encenderlos</button></>
                    : <p class="peq">Las notificaciones están bloqueadas en este móvil: actívalas en sus ajustes para que te llegue el recordatorio.</p>}
                </div>
              )}
              {/* (F3, 92) cada día de la semana, con su número: tócalo para marcarlo o desmarcarlo */}
              <div class="prot-dias" role="group" aria-label={`Esta semana: ${st.hechos7} de 7 días. Toca un día para marcarlo o desmarcarlo`} data-llena={st.hechos7 === 7 ? '' : undefined}>
                {st.semana.map((d) => {
                  const puede = sePuedeMarcar(d.fecha, hoy, fila?.desde) && !d.plan;
                  const etiqueta = `${d.fecha === hoy ? 'Hoy' : DIA_LARGO[diaSemana(d.fecha)]} ${Number(d.fecha.slice(8))}: ${d.plan ? 'hecho con tu plan' : d.hecho ? 'hecho' : d.pausa ? 'en pausa' : 'sin hacer'}`;
                  return (
                    <button key={d.fecha} type="button" class="prot-dia" data-marcado={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} data-pausa={d.pausa ? '' : undefined}
                      data-llena={st.hechos7 === 7 ? '' : undefined} data-plan={d.plan ? '' : undefined} aria-pressed={d.hecho ? 'true' : 'false'} aria-label={etiqueta} disabled={!puede} onClick={() => marcarDia(d.fecha, !d.hecho)}>
                      <span class="prot-dia-l" data-l={DIAS_LETRA[diaIso(d.fecha) - 1]} /><span class="prot-dia-n">{Number(d.fecha.slice(8))}</span>
                    </button>
                  );
                })}
              </div>
              {confeti && <Confeti />}
              {/* (101) hecho hoy, como un sello verde con la fecha */}
              <button type="button" class={`btn ${st.hoy ? '' : 'btn-primario'} prot-hecho`} aria-pressed={st.hoy ? 'true' : 'false'} disabled={st.planHoy} onClick={marcar}>
                <Icono n="hecho" /> {st.planHoy ? 'Hecho hoy con tu plan' : st.hoy ? <>Hecho hoy <span class="prot-hecho-fecha">{fechaCorta(hoy)}</span></> : 'Marcar hecho hoy'}
              </button>
              {/* (128) el cardio de hoy: cuál y cuántos minutos */}
              {esCardio && st.hoy && !st.planHoy && con128 && (
                deHoy
                  ? <p class="peq prot-cardio-hoy"><Icono n="intervalos" style={ico(16, 'morado')} /><span><span class="secundario">Hoy:</span> {deHoy}</span><button type="button" class="btn-texto peq" onClick={() => setHoja({ cardio: hoy })}>Cambiar</button></p>
                  : <button type="button" class="btn-texto peq prot-cardio-falta" onClick={() => setHoja({ cardio: hoy })}><Icono n="intervalos" style={ico(16)} /> Añadir cuál y cuántos minutos</button>
              )}
              {/* (38) la nota del día (la ve tu coach) */}
              {st.hoy && con117 && (
                st.notaHoy
                  ? <div class="prot-nota"><Icono n="editar" style={ico(16, 'morado')} /><p class="peq"><span class="secundario">Tu nota:</span> {st.notaHoy}</p><button type="button" class="btn-texto peq" onClick={() => setHoja('nota')}>Cambiar</button></div>
                  : <button type="button" class="btn-texto peq prot-nota-b" onClick={() => setHoja('nota')}><Icono n="editar" style={ico(16)} /> Añadir una nota de hoy</button>
              )}
              {/* (F2, 95-99) sus últimas 5 semanas */}
              <div class="prot-mapa">
                <div class="prot-mapa-cab">
                  <span class="pila-xs"><span class="mini secundario">Tus últimas 5 semanas</span><span class="mini prot-num">{hist.hechos} de {hist.posibles} {dias(hist.posibles)}</span>
                    {frente && <span class="mini prot-frente" data-d={frente.d > 0 ? 'mas' : frente.d < 0 ? 'menos' : 'igual'}><Icono n={frente.d > 0 ? 'arriba' : frente.d < 0 ? 'abajo' : 'menos'} style={ico(12)} /> {frente.texto}</span>}</span>
                  {hist.posibles > 0 && <span class="prot-cifra-arco" style={`--f:${pctHist / 100}`} aria-hidden="true"><span class="prot-num">{pctHist}<small class="prot-pct">%</small></span></span>}
                </div>
                <div class="prot-mapa-rejilla" role="group" aria-label={`Tus últimas 5 semanas: ${hist.hechos} de ${hist.posibles} ${dias(hist.posibles)}. Toca un día para ver su fecha`}>
                  {DIAS_LETRA.map((l, i) => <span key={`l${i}`} class="prot-mapa-letra" aria-hidden="true">{l}</span>)}
                  {hist.semanas.flat().map((d) => {
                    const t = `${DIAS_LARGOS[diaIso(d.fecha) - 1]} ${Number(d.fecha.slice(8))}: ${d.futuro ? 'aún no ha llegado' : d.antes ? 'antes de activarlo' : d.hecho ? 'hecho' : d.pausa ? 'en pausa' : 'sin hacer'}${d.nota ? ` («${d.nota}»)` : ''}`;
                    return <button key={d.fecha} type="button" class="prot-mapa-dia" data-marcado={d.hecho ? '' : undefined} data-nivel={d.nivel || undefined} data-fuera={d.futuro || d.antes ? '' : undefined} data-pausa={d.pausa ? '' : undefined}
                      data-hoy={d.fecha === hoy ? '' : undefined} data-visto={diaVisto === t ? '' : undefined} aria-label={t} onClick={() => setDiaVisto(diaVisto === t ? null : t)} />;
                  })}
                </div>
                <p class="mini secundario prot-mapa-visto" aria-live="polite">{diaVisto ? diaVisto.charAt(0).toUpperCase() + diaVisto.slice(1) : ''}</p>
                {/* (96) la leyenda */}
                <p class="prot-leyenda mini terciario" aria-hidden="true"><span><i data-k="hecho" /> Hecho</span><span><i data-k="no" /> Sin hacer</span><span><i data-k="antes" /> Antes de activarlo</span>{hist.semanas.flat().some((d) => d.pausa) && <span><i data-k="pausa" /> En pausa</span>}</p>
                {/* (26) su día flojo */}
                {flojo && <p class="mini secundario prot-flojo"><Icono n="calendario" style={ico(14, 'aviso')} /> {flojo.texto}</p>}
                {/* (25) todo el calendario */}
                {st.desde && st.desde < sumarDias(hoy, -28) && <button type="button" class="btn-texto peq prot-ver-todo" onClick={() => setHoja('calendario')}>Ver todo el calendario</button>}
              </div>
              {/* (27) sus logros */}
              <div class="prot-logros" role="list" aria-label="Tus logros">
                {logros.map((l) => <span key={l.id} role="listitem" class="prot-logro" data-hecho={l.hecho ? '' : undefined} aria-label={`${l.titulo}: ${l.hecho ? 'conseguido' : 'aún no'}`}><Icono n={ICONO_LOGRO[l.icono]} style={ico(16)} /><span class="mini">{l.titulo}</span></span>)}
              </div>
              {/* (22) ¿Me sirve? */}
              {sirve && <MeSirve s={sirve} />}
              {/* (104) cambiar y quitar, con su icono; (36) pausar y (29) al calendario */}
              <div class="prot-acciones">
                <button type="button" class="btn-texto peq" onClick={() => setHoja('activar')}><Icono n="reloj" style={ico(16)} /> Cambiar el recordatorio</button>
                {con117 && !st.enPausa && <button type="button" class="btn-texto peq" onClick={() => setHoja('pausa')}><Icono n="pausa" style={ico(16)} /> Pausar</button>}
                {st.aviso && <button type="button" class="btn-texto peq" onClick={alCalendario}><Icono n="calendario" style={ico(16)} /> Añadir a tu calendario</button>}
                <button type="button" class="btn-texto peq" disabled={ocupado} onClick={quitar}><Icono n="basura" style={ico(16)} /> Quitar</button>
              </div>
            </>
          ) : (
            <>
              <Imagen id={IMG_MARCO.hecho} clase="prot-img prot-marco-img" tamanos="(min-width: 720px) 560px, 90vw" />
              <strong>¿Lo pruebas?</strong>
              {lleno ? (
                <>
                  {/* (F5) ya tiene 3: cambiar uno por este */}
                  <p class="peq secundario">Ya tienes {MAX_ACTIVOS} activados, que es el máximo. Para probar este, cambia uno por él.</p>
                  <button type="button" class="btn btn-primario prot-boton-izq" onClick={() => setHoja('cambiar')}>Cambiar uno por este</button>
                </>
              ) : (
                <>
                  <p class="peq secundario">Actívalo y te lo recordamos; lo marcas en Hoy con un toque. Como mucho, {MAX_ACTIVOS} protocolos a la vez.</p>
                  <button type="button" class="btn btn-primario prot-boton-izq" onClick={() => setHoja('activar')}>Activar</button>
                </>
              )}
              {/* (31) para más adelante */}
              <button type="button" class="btn-texto peq prot-probar" aria-pressed={probar ? 'true' : 'false'} onClick={alternarProbando}><Icono n={probar ? 'hecho' : 'guardar'} style={ico(16)} /> {probar ? 'Guardado para probar' : 'Lo quiero probar'}</button>
            </>
          )}
        </section>
      )}
      <section class="pila-s prot-parte">
        <h2 class="etq prot-h" id="prot-como" tabIndex={-1}><Icono n="pasos" style={ico(16, 'morado')} /> Cómo hacerlo</h2>
        {/* (107-109) los pasos: en el móvil, tarjetas que se deslizan con «1 de 5», un icono y las cifras en negrita */}
        <ol class="prot-pasos" tabIndex={0} aria-label="Pasos">{p.pasos.map((x, i) => (
          <li key={i}>
            <span class="prot-paso-cab"><span class="mini prot-paso-n">{`${i + 1} de ${p.pasos.length}`}</span><span class="prot-paso-ico" aria-hidden="true"><Icono n={iconoPaso(x)} style={ico(14)} /></span></span>
            <span class="prot-paso-txt">{trozosConCifras(x).map((t, k) => (Array.isArray(t) ? <b key={k}>{t[0]}</b> : t))}</span>
            {ap.tira?.paso === i && ap.tira.imagenes.every(([img]) => hayImagen(img)) && (
              <ul class="prot-cielo" aria-label={ap.tira.etiqueta || 'Cuánto rato, según el cielo'}>
                {ap.tira.imagenes.map(([img, cielo2, rato]) => (
                  <li key={img}><button type="button" class="prot-zoom-b" aria-label={`Ver en grande: ${cielo2}`} onClick={() => zoom(img, `${cielo2} · ${rato}`)}><Imagen id={img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /></button>
                    <span class="prot-cielo-txt"><span class="mini secundario">{cielo2}</span><strong>{rato}</strong></span></li>
                ))}
              </ul>
            )}
            {ap.pasos?.[i] && <Apoyo id={ap.pasos[i]} alZoom={zoom} />}
          </li>
        ))}</ol>
        {/* (8/12/2026) la movilidad, guiada */}
        {p.id === 'movilidad' && <button type="button" class="btn btn-primario prot-hc-b" onClick={() => setHoja('guia')}><Icono n="play" /> {`Hazlo conmigo · ${minutosGuiada()} min`}</button>}
        {/* (8/12/2026) el suspiro, guiado: ahora (tres suspiros, no marca nada) o los cinco minutos (lo que se marca) */}
        {p.id === 'suspiro' && (
          <div class="prot-sp-elige">
            <button type="button" class="btn btn-primario prot-sp-b" onClick={() => setHoja({ sp: 'ahora' })}><Icono n="viento" /> {MODOS_SUSPIRO.ahora.boton}</button>
            <button type="button" class="btn plano prot-sp-b" onClick={() => setHoja({ sp: 'cinco' })}><Icono n="reloj" /> {`Hazlo conmigo · ${MODOS_SUSPIRO.cinco.boton.toLowerCase()}`}</button>
          </div>
        )}
        {/* (9/12/2026) el agua fría, guiada (de 30 s a 3 min); si hoy ya ha entrenado fuerza, el aviso */}
        {p.id === 'frio' && datos.datos?.fuerzaHoy && <p class="prot-frio-aviso peq" role="note"><Icono n="alerta" style={ico(16)} /> {AVISO_FRIO_FUERZA}</p>}
        {p.id === 'frio' && <button type="button" class="btn btn-primario prot-frio-b" onClick={() => setHoja('frio')}><Icono n="play" /> Hazlo conmigo · agua fría</button>}
        {/* (9/12/2026) la meditación, guiada (5 o 10 minutos) */}
        {p.id === 'meditar' && <button type="button" class="btn btn-primario prot-md-b" onClick={() => setHoja('meditar')}><Icono n="play" /> Hazlo conmigo · cinco minutos</button>}
        {/* (9/12/2026) meta, obstáculo y plan: los cuatro huecos para escribirlo (solo en este móvil) */}
        {p.id === 'meta-plan' && <PlanEscrito atletaId={atleta?.id || null} />}
      </section>
      <section class="pila-s prot-parte prot-parte-porque">
        <h2 class="etq prot-h" id="prot-porque" tabIndex={-1}><Icono n="enfoque" style={ico(16, 'morado')} /> Por qué funciona</h2>
        {ap.porque?.[0] && <Apoyo id={ap.porque[0]} alZoom={zoom} />}
        <p class="prot-porque">{p.porque}</p>
        {/* (110) el esquema del día, para los de luz */}
        {p.seccion === 'luz' && <Esquema m={p.momento} />}
        {/* (111) una cifra de sus estudios */}
        {p.cifra && <div class="prot-cifra"><strong class="prot-cifra-n">{p.cifra[0]}</strong><p class="peq">{p.cifra[1]} <span class="mini terciario">({p.cifra[2]})</span></p></div>}
        {ap.porque?.[1] && <Apoyo id={ap.porque[1]} alZoom={zoom} />}
      </section>
      <section class="pila-s prot-parte">
        <div class="prot-parte-cab">
          <h2 class="etq prot-h" id="prot-preguntas" tabIndex={-1}><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
          <button type="button" class="btn-texto peq prot-todas" onClick={abrirTodas} aria-expanded={todas ? 'true' : 'false'}>{todas ? 'Cerrar todas' : 'Abrir todas'}</button>
        </div>
        {/* (114) buscar en las preguntas, cuando hay más de seis */}
        {p.preguntas.length > 6 && (
          <label class="prot-buscar-campo prot-buscar-dudas"><Icono n="buscar" style={ico(16, 'tinta-2')} /><span class="sr">Buscar en las preguntas</span>
            <input type="search" value={qDudas} placeholder="Buscar en las preguntas" onInput={(e) => setQDudas(e.currentTarget.value)} /></label>
        )}
        <div class="prot-dudas" ref={dudas}>{p.preguntas.map(([q, r], i) => <details key={q} class="prot-duda" hidden={!dudasVisibles[i]}><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary>{ap.preguntas?.[i] && <Apoyo id={ap.preguntas[i]} alZoom={zoom} />}<p class="secundario">{r}</p></details>)}</div>
        {!dudasVisibles.some(Boolean) && <p class="peq secundario">Ninguna pregunta con eso.</p>}
      </section>
      <div class="prot-consulta" role="note"><span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span>
        <div class="pila-s"><p>{p.consulta}</p>
          {/* (115) pregúntale a tu coach, por el chat */}
          {conChat && <a class="btn btn-peq prot-coach-b" href="#mensajes"><Icono n="mensaje" style={ico(16)} /> Pregúntale a tu coach</a>}</div></div>
      {p.escuchar?.length > 0 && (
        <section class="pila-s prot-parte">
          <h2 class="etq prot-h" id="prot-escuchar" tabIndex={-1}><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar mientras entrenas</h2>
          <ul class="prot-lista prot-escuchar">
            {p.escuchar.map(([t, de, url, tipo]) => (
              <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma={plataforma(url)}>
                <span class="prot-escucha-ico" aria-hidden="true" data-p={plataforma(url)}><Icono n={tipo === 'video' ? 'video' : 'play'} style={ico(18, COLOR_PLATAFORMA[plataforma(url)])} /></span>
                <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span>
                  {/* (116) el sitio, en su etiqueta de color */}
                  <span class="prot-sitio mini" data-p={plataforma(url)}>{NOMBRE_PLATAFORMA[plataforma(url)]} · {tipo === 'video' ? 'Vídeo' : 'Pódcast'}</span></span><Icono n="enlace" />
              </a></li>
            ))}
          </ul>
          <p class="mini terciario">Se abren fuera de la app.</p>
        </section>
      )}
      <section class="pila-s prot-parte">
        <h2 class="etq prot-h" id="prot-fuentes-t" tabIndex={-1}><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        {/* (117, 118) plegadas; el año en su pastilla y el tipo de estudio con su icono */}
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${p.fuentes.length} fuentes`}</summary>
          <ol class="prot-fuentes">
            {p.fuentes.map(([cita, que, doi]) => {
              const tipo = tipoFuente(cita, que);
              return <li key={doi}><span class="prot-fuente-meta"><span class="prot-anio num">{anioFuente(cita)}</span><span class="mini terciario prot-tipo"><Icono n={TIPOS_FUENTE[tipo][1]} style={ico(12)} /> {TIPOS_FUENTE[tipo][0]}</span></span>
                <a href={enlaceFuente(doi)} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>;
            })}
          </ol>
        </details>
      </section>
      {/* (122) al final, en una frase y, si no lo tienes, «Activar» */}
      <section class="panel panel-pad pila-s prot-final" aria-label="En una frase">
        <span class="mini secundario">En una frase</span>
        <p class="prot-final-t">{p.corto}.</p>
        {puedeActivar && !lleno && <button type="button" class="btn btn-primario btn-grande" onClick={() => setHoja('activar')}>Activar este protocolo</button>}
      </section>
      {/* (F10, 123) el siguiente de su sección, con su ilustración más grande y su sello */}
      {sig && (
        <button type="button" class="prot-siguiente" data-protocolo={sig.id} onClick={() => alIr(sig.id)}>
          {hayImagen(sig.img) && <span class="prot-siguiente-img"><Imagen id={sig.img} clase="prot-img" tamanos="(min-width: 720px) 280px, 40vw" /></span>}
          <span class="pila-xs"><span class="mini terciario">Siguiente</span><strong>{sig.titulo}</strong>
            <span class={`chip ${SELLOS[sig.sello][1]} prot-chip`}><Icono n={ICONO_SELLO[sig.sello]} style={ico(12)} /> {SELLOS[sig.sello][0]}</span></span>
          <Icono n="derecha" style={ico(18, 'morado')} />
        </button>
      )}
      {/* (90) volver arriba */}
      <button type="button" class="btn-texto peq prot-arriba" onClick={() => { window.scrollTo?.({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); }}><Icono n="arriba" style={ico(16)} /> Volver arriba</button>
      {/* (89) «Activar» flotante, al bajar, si aún no lo tienes */}
      {puedeActivar && !lleno && flota && !hoja && <button type="button" class="btn btn-primario prot-flota" aria-label="Activar este protocolo" onClick={() => setHoja('activar')}><Icono n="mas" style={ico(16)} /> Activar</button>}
      {hoja === 'cambiar' && <HojaCambiar p={p} datos={datos.datos} activos={lleno || []} alCerrar={() => setHoja(null)} alElegir={(x) => setHoja({ cambiarPor: x })} />}
      {(hoja === 'activar' || hoja?.cambiarPor) && <HojaActivar p={p} datos={datos.datos} actual={st.activo ? st.aviso : undefined} diasActuales={st.dias} con117={con117} cambiarPor={hoja?.cambiarPor || null}
        avisoCambiado={hoja?.cambiarPor ? estadoProtocolo(datos.datos, hoja.cambiarPor.id, hoy).aviso : null} alCerrar={() => setHoja(null)}
        alHecho={async (txt) => { const nuevo = !st.activo; setHoja(null); await datos.recargar(true); aviso(txt); if (nuevo) { setRecien(true); setTimeout(() => setRecien(false), 1500); } }} />}
      {hoja === 'pausa' && <HojaPausa p={p} alCerrar={() => setHoja(null)} alHecho={async (txt) => { setHoja(null); await datos.recargar(true); aviso(txt); }} />}
      {hoja === 'nota' && <HojaNota p={p} nota={st.notaHoy} alCerrar={() => setHoja(null)} alHecho={async (txt) => { setHoja(null); await datos.recargar(true); aviso(txt); }} />}
      {hoja === 'calendario' && <HojaCalendario p={p} desde={st.desde} alCerrar={() => setHoja(null)} />}
      {hoja?.cardio && <HojaCardio fecha={hoja.cardio} hoy={hoy} actual={(datos.datos?.hechos || []).find((h) => h.protocolo === p.id && h.fecha === hoja.cardio && !h.plan && h.tipo) || null}
        alCerrar={() => setHoja(null)} alGuardar={(tipo, min) => guardarCardio(hoja.cardio, tipo, min)} />}
      {hoja?.sp && <RespiracionGuiada modo={hoja.sp} puedeMarcar={hoja.sp === 'cinco' && st.activo && !st.hoy && !st.enPausa && !baja} alMarcar={() => marcarDia(hoy, true)} alCerrar={() => setHoja(null)} />}
      {hoja === 'meditar' && <MeditacionGuiada puedeMarcar={st.activo && !st.hoy && !st.enPausa && !baja} alMarcar={() => marcarDia(hoy, true)} alCerrar={() => setHoja(null)} />}
      {hoja === 'frio' && <FrioGuiado puedeMarcar={st.activo && !st.hoy && !st.enPausa && !baja} alMarcar={() => marcarDia(hoy, true)} alCerrar={() => setHoja(null)} />}
      {hoja === 'guia' && <MovilidadGuiada puedeMarcar={st.activo && !st.hoy && !st.enPausa && !baja} alMarcar={() => marcarDia(hoy, true)} alCerrar={() => setHoja(null)} />}
      {hoja?.zoom && (
        <Hoja titulo={hoja.pie || 'Ilustración'} alCerrar={() => setHoja(null)}>
          <figure class="prot-zoom"><Imagen id={hoja.zoom} clase="prot-img" tamanos="100vw" prioridad /></figure>
        </Hoja>
      )}
    </div>
  );
}

// (94) Un confeti pequeño al completar la semana (una vez; sin «reducir movimiento»)
function Confeti() {
  const piezas = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r = 70 + ((i * 37) % 60); return { x: `${Math.round(Math.cos(a) * r * 1.6)}px`, y: `${Math.round(Math.sin(a) * r - 40)}px`, r: `${((i * 97) % 540) - 270}deg`, t: (i % 4) * 0.05, k: i % 3 }; });
  return (
    <span class="prot-confeti" aria-hidden="true">
      {piezas.map((c, i) => <i key={i} data-k={c.k} style={`--x:${c.x};--y:${c.y};--r:${c.r};animation-delay:${c.t}s`} />)}
    </span>
  );
}

// (22) ¿Me sirve? El sueño y la energía de sus check-ins, antes y desde que lo activó
function MeSirve({ s }) {
  const fmt = (n) => String(n).replace('.', ',');
  return (
    <section class="prot-sirve" aria-label="¿Te está sirviendo?">
      {hayImagen(IMG_MARCO.meSirve) && <span class="prot-sirve-img"><Imagen id={IMG_MARCO.meSirve} clase="prot-img" tamanos="96px" /></span>}
      <div class="pila-xs">
        <strong>¿Te está sirviendo?</strong>
        {s.filas.map((f) => (
          <span key={f.id} class="peq prot-sirve-fila"><span class="secundario">{f.titulo}:</span> <span class="num">{fmt(f.antes)}</span> <Icono n="derecha" style={ico(12, 'tinta-3')} /> <b class="num" data-mejor={f.despues > f.antes ? '' : undefined}>{fmt(f.despues)}</b> {f.unidad}</span>
        ))}
        <span class="mini terciario">{`Media de tus check-ins: ${s.semanasAntes === 1 ? '1 semana' : `${s.semanasAntes} semanas`} antes de activarlo y ${s.semanasDespues} desde entonces. No quiere decir que sea por el protocolo, pero te ayuda a mirarlo.`}</span>
      </div>
    </section>
  );
}

// (110) El esquema del día para los de luz: el sol de día, la luna de noche y la melatonina que sube al anochecer; resaltado
// el momento de este protocolo
function Esquema({ m }) {
  return (
    <figure class="prot-esquema" data-m={m} aria-hidden="true">
      <svg viewBox="0 0 320 120" class="prot-esquema-svg">
        <path class="prot-esq-dia" d="M20 92 Q 110 6 200 92" />
        <path class="prot-esq-mel" d="M190 92 C 230 92 240 40 300 30" />
        <line class="prot-esq-suelo" x1="12" y1="92" x2="308" y2="92" />
        <circle class="prot-esq-sol" cx={m === 'tarde' ? 176 : 48} cy={m === 'tarde' ? 70 : 64} r="9" />
        <circle class="prot-esq-luna" cx="276" cy="24" r="7" />
        <rect class="prot-esq-marca" x={m === 'manana' ? 20 : m === 'tarde' ? 150 : 214} y="96" width={m === 'noche' ? 86 : 64} height="6" rx="3" />
      </svg>
      <figcaption class="prot-esquema-pie mini"><span>Mañana</span><span>Tarde</span><span>Noche</span><span class="prot-esq-l">Melatonina</span></figcaption>
    </figure>
  );
}

// Una ilustración de apoyo dentro de la ficha (decorativa: lo que explica lo dice el texto de al lado). Sin la imagen (o con
// ahorro de datos), nada: ni el hueco. (119) Se ve en grande al tocarla
// Con una lista de [imagen, texto], una pareja de cuadradas con su texto debajo (la mañana y la tarde)
function Apoyo({ id, alZoom }) {
  if (Array.isArray(id)) {
    const l = id.filter(([i]) => hayImagen(i));
    return l.length ? <ul class="prot-cielo prot-par">{l.map(([i, t]) => <li key={i}><button type="button" class="prot-zoom-b" aria-label={`Ver en grande: ${t}`} onClick={() => alZoom(i, t)}><Imagen id={i} clase="prot-img" tamanos="(min-width: 720px) 300px, 45vw" /></button><span class="prot-cielo-txt"><strong>{t}</strong></span></li>)}</ul> : null;
  }
  return hayImagen(id) ? <figure class="prot-apoyo"><button type="button" class="prot-zoom-b" aria-label="Ver la ilustración en grande" onClick={() => alZoom(id, null)}><Imagen id={id} clase="prot-img" tamanos="(min-width: 720px) 640px, 92vw" /></button></figure> : null;
}

// ---------------------------------------------------------------------------------------------------------------- Hojas
// (F5, 129) Ya tiene 3: cuál cambia por este (cada uno con su racha y su semana, para elegir sabiendo)
function HojaCambiar({ p, datos, activos, alCerrar, alElegir }) {
  const hoy = fechaMadrid();
  return (
    <Hoja titulo={`Cambiar uno por «${p.titulo}»`} alCerrar={alCerrar}>
      <div class="pila">
        <p class="peq secundario">Elige cuál quitas. Lo que llevas marcado se queda guardado.</p>
        <ul class="prot-lista">
          {activos.map((x) => {
            const st = estadoProtocolo(datos, x.id, hoy);
            const rd = rachaDetalle(datos, x.id, hoy), r = rd.n;
            return (
              <li key={x.id}><button type="button" class="prot-fila" onClick={() => alElegir(x)}>
                <span class="pila-xs"><strong>{x.titulo}</strong><span class="mini terciario">{`${st.semanal ? textoSemanaProtocolo(st.semanal) : `${st.hechos7} de 7 días esta semana`}${r >= 2 ? ` · ${textoRacha(rd)}` : ''}`}</span>
                  <span class="prot-puntos" aria-hidden="true">{st.semana.map((d) => <i key={d.fecha} data-hecho={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} />)}</span></span><Icono n="intercambiar" />
              </button></li>
            );
          })}
        </ul>
      </div>
    </Hoja>
  );
}

// (125) La rueda de la hora: horas y minutos (de 5 en 5) que se deslizan; va a la par con el campo de la hora
function Rueda({ hora, alCambiar }) {
  const [h, m] = (hora || '07:00').split(':').map(Number);
  const hs = useRef(null), ms = useRef(null), alto = 40;
  const quieta = useRef(0);   // (lo que mueve el propio código no cuenta como elegir)
  const pon = (el, i) => { if (el && Math.abs(el.scrollTop - i * alto) > 4) { quieta.current = Date.now(); el.scrollTop = i * alto; } };
  useEffect(() => { pon(hs.current, h); pon(ms.current, Math.round(m / 5)); }, [hora]);
  const fin = useRef(0);
  const leer = () => { if (Date.now() - quieta.current < 400) return; clearTimeout(fin.current); fin.current = setTimeout(() => {
    const nh = Math.max(0, Math.min(23, Math.round((hs.current?.scrollTop || 0) / alto)));
    const nm = Math.max(0, Math.min(11, Math.round((ms.current?.scrollTop || 0) / alto)));
    if (nh !== h || nm !== Math.round(m / 5)) alCambiar(`${String(nh).padStart(2, '0')}:${String(nm * 5).padStart(2, '0')}`);
  }, 150); };
  const col = (ref, n, paso, sel) => (
    <div class="prot-rueda-col" ref={ref} onScroll={leer}>
      <span class="prot-rueda-hueco" />
      {Array.from({ length: n }, (_, i) => <span key={i} class="prot-rueda-v num" data-sel={i === sel ? '' : undefined}>{String(i * paso).padStart(2, '0')}</span>)}
      <span class="prot-rueda-hueco" />
    </div>
  );
  return (
    <div class="prot-rueda" aria-hidden="true">
      {col(hs, 24, 1, h)}<span class="prot-rueda-sep">:</span>{col(ms, 12, 5, Math.round(m / 5))}
    </div>
  );
}

// (126) La línea del día: dónde cae tu recordatorio respecto al amanecer y la puesta de sol (hoy, en Madrid)
function LineaDia({ aviso, hoy }) {
  const aM = (t) => { const [a, b] = String(t || '').split(':').map(Number); return a * 60 + b; };
  const am = aM(solMadrid(hoy, 'amanecer')), at = aM(solMadrid(hoy, 'atardecer')), av = aM(aviso);
  const pct = (x) => `${(x / 1440) * 100}%`;
  return (
    <div class="prot-linea" aria-hidden="true">
      <span class="prot-linea-dia" style={`left:${pct(am)};width:${pct(at - am)}`} />
      <span class="prot-linea-sol" style={`left:${pct(am)}`}><Icono n="sol" style={ico(12)} /></span>
      <span class="prot-linea-sol" style={`left:${pct(at)}`}><Icono n="luna" style={ico(12)} /></span>
      {Number.isFinite(av) && <span class="prot-linea-aviso" style={`left:${pct(av)}`}><Icono n="campana" style={ico(12)} /></span>}
      <span class="prot-linea-h mini terciario"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></span>
    </div>
  );
}

function HojaActivar({ p, datos = null, actual, diasActuales = null, con117 = false, cambiarPor = null, avisoCambiado = null, alCerrar, alHecho }) {
  const { backend } = useApp();
  const r = p.recordatorio;
  const cambiar = actual !== undefined;
  // (4.º) si otro protocolo activado ya pregunta lo mismo (la hora de acostarse), se propone la suya
  // (2/12/2026) `comparte` puede ser una lista: el primero que tenga activado con su recordatorio
  const conAviso = (o) => (o && datos ? estadoProtocolo(datos, o.id, fechaMadrid()).aviso : null);
  const otro = !cambiar && r.comparte ? ([].concat(r.comparte).map((id) => protocoloPorId(id)).find((o) => conAviso(o)) || null) : null;
  const otroAviso = conAviso(otro);
  const deOtro = otroAviso ? horaDePregunta(otroAviso, otro) : null;
  const [hora, setHora] = useState((cambiar && actual && horaDePregunta(actual, p)) || deOtro || r.defecto);
  const [con, setCon] = useState(!cambiar || !!actual);
  // (8/12/2026) los de por semanas proponen sus días (los de Movimiento: tres o dos a la semana)
  const [dias7, setDias7] = useState(() => diasActuales || (!cambiar && r.dias) || [1, 2, 3, 4, 5, 6, 7]);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const aviso = con ? horaRecordatorio(hora, p) : null;
  const malHora = con && !aviso;
  // (116) a qué hora le llegaría hoy, si el amanecer o la puesta de sol la mueven
  const hoy = fechaMadrid();
  const hoyLlega = aviso ? avisoDeHoy(aviso, p, hoy) : null;
  const cambiaDias = con117 && con && JSON.stringify([...dias7].sort()) !== JSON.stringify(diasActuales ? [...diasActuales].sort() : [1, 2, 3, 4, 5, 6, 7]);
  const guardar = (e) => {
    e.preventDefault();
    if (malHora) { setError('Esa hora no vale'); return; }
    if (con && !dias7.length) { setError('Elige al menos un día'); return; }
    una(async () => {
      setError(null);
      try {
        // (F5) primero quita el que cambia (si activar fallara, se vuelve a activar con su hora)
        if (cambiarPor) await quitarProtocolo(backend, cambiarPor.id);
        try { await activarProtocolo(backend, p, aviso); } catch (x) { if (cambiarPor) await activarProtocolo(backend, cambiarPor, avisoCambiado).catch(() => {}); throw x; }
        // (37) los días del recordatorio (todos: null)
        if (cambiaDias) await diasProtocolo(backend, p.id, dias7.length === 7 ? null : [...dias7].sort());
        vibrar('hecho', { sonido: false });
        await alHecho(cambiarPor ? `Cambiado: «${cambiarPor.titulo}» por «${p.titulo}»` : cambiar ? `Guardado: ${textoRecordatorio(aviso, p).toLowerCase()}` : `Activado: ${textoRecordatorio(aviso, p).toLowerCase()}`);
      } catch (x) { setError(x.message); }
    });
  };
  const atajos = atajosHora(p);
  const alternarDia = (d) => setDias7(dias7.includes(d) ? dias7.filter((x) => x !== d) : [...dias7, d].sort());
  return (
    <Hoja titulo={cambiar ? 'Cambiar el recordatorio' : `Activar: ${p.titulo}`} alCerrar={alCerrar}>
      <form class="pila prot-hoja" onSubmit={guardar} noValidate>
        <Imagen id={IMG_MARCO.recordatorio} clase="prot-img prot-marco-img" tamanos="(min-width: 720px) 480px, 90vw" />
        {cambiarPor && <p class="peq secundario prot-cambia"><Icono n="intercambiar" style={ico(14, 'morado')} /> Quitas «{cambiarPor.titulo}» y activas este.</p>}
        <Rueda hora={hora} alCambiar={setHora} />
        {deOtro && hora === deOtro && <p class="peq secundario prot-comparte"><Icono n="intercambiar" style={ico(14, 'morado')} /> {`Te proponemos la misma hora de acostarte que en «${otro.titulo}».`}</p>}
        <label class="pila-xs"><span>{r.pregunta}</span>
          {/* (132) si la hora no vale, en rojo y con el mensaje debajo */}
          <input type="time" class="prot-hora" value={hora} step="300" required aria-invalid={malHora ? 'true' : undefined} aria-describedby={malHora ? 'prot-hora-mal' : undefined} onInput={(e) => setHora(e.currentTarget.value)} /></label>
        {malHora && <p class="peq prot-hora-mal" id="prot-hora-mal">Esa hora no vale. Elige otra.</p>}
        {/* (F12, 131) horas a mano, con un sol o una luna según la hora */}
        {atajos.length > 0 && (
          <div class="prot-atajos" role="group" aria-label="Horas rápidas">
            {atajos.map((h) => { const n = Number(h.slice(0, 2)); return <button key={h} type="button" class="prot-atajo num" aria-pressed={h === hora ? 'true' : 'false'} onClick={() => setHora(h)}><Icono n={n >= 7 && n < 20 ? 'sol' : 'luna'} style={ico(14)} />{h}</button>; })}
          </div>
        )}
        <label class="prot-casilla"><input type="checkbox" checked={con} onChange={(e) => setCon(e.currentTarget.checked)} /> Recordármelo</label>
        {/* (37) qué días */}
        {con && con117 && (
          <div class="pila-xs">
            <span class="peq">Qué días</span>
            <div class="prot-dias-elige" role="group" aria-label="Qué días te lo recordamos">
              {DIAS_LETRA.map((l, i) => <button key={l} type="button" class="prot-dia-elige" aria-pressed={dias7.includes(i + 1) ? 'true' : 'false'} aria-label={DIAS_LARGOS[i]} onClick={() => alternarDia(i + 1)}>{l}</button>)}
            </div>
          </div>
        )}
        <p class="peq secundario" aria-live="polite">{con ? (aviso ? `${textoRecordatorio(aviso, p)}.` : 'Esa hora no vale.') : 'Sin recordatorio: lo marcas tú en Hoy.'}</p>
        {con && aviso && hoyLlega && hoyLlega !== aviso && (
          <p class="peq secundario prot-hoy-sol">{r.trasAmanecer ? `Hoy amanece a las ${solMadrid(hoy, 'amanecer')} (en Madrid): te llegaría a las ${hoyLlega}.` : `Hoy se pone el sol a las ${solMadrid(hoy, 'atardecer')} (en Madrid): te llegaría a las ${hoyLlega}.`}</p>
        )}
        {con && aviso && <LineaDia aviso={hoyLlega || aviso} hoy={hoy} />}
        {/* (V41, 127) cómo le llegará: el aviso, como en la pantalla bloqueada */}
        {con && aviso && (
          <div class="prot-bloqueo" aria-hidden="true">
            <span class="prot-bloqueo-hora num">{hoyLlega || aviso}</span>
            <div class="prot-aviso-muestra">
              <span class="prot-aviso-ico"><Icono n="campana" style={ico(16)} /></span>
              <span class="pila-xs"><span class="prot-aviso-arriba"><strong>FBE</strong><span class="mini terciario num">{hoyLlega || aviso}</span></span>
                <span class="peq">Te toca: {p.titulo}</span><span class="mini secundario">Márcalo en Hoy cuando lo hagas.</span></span>
            </div>
          </div>
        )}
        {error && <div class="error" role="alert">{error}</div>}
        {/* (128) el botón, fijo abajo */}
        <div class="prot-hoja-pie"><button type="submit" class="btn btn-primario btn-grande" disabled={ocupado}>{cambiarPor ? 'Cambiar y activar' : cambiar ? 'Guardar' : 'Activar'}</button></div>
      </form>
    </Hoja>
  );
}

// (36) Pausarlo: hasta mañana, una semana, dos o hasta el día que vuelvas (como mucho, dos meses)
function HojaPausa({ p, alCerrar, alHecho }) {
  const { backend } = useApp();
  const hoy = fechaMadrid();
  const [vuelta, setVuelta] = useState(sumarDias(hoy, 7));
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const pausar = (hasta) => una(async () => {
    setError(null);
    try { await pausarProtocolo(backend, p.id, hasta); vibrar('elegir', { sonido: false }); await alHecho(textoPausa({ hasta })); } catch (x) { setError(x.message); }
  });
  return (
    <Hoja titulo={`Pausar: ${p.titulo}`} alCerrar={alCerrar}>
      <div class="pila prot-hoja">
        <p class="peq secundario">Para vacaciones o si estás malo: mientras dure, no te lo recordamos y no cuenta en tu racha. Lo que llevas marcado se queda.</p>
        <div class="prot-pausas">
          {PAUSAS.map(([n, t]) => <button key={n} type="button" class="btn prot-pausa-op" disabled={ocupado} onClick={() => pausar(sumarDias(hoy, n - 1))}>{t}</button>)}
        </div>
        <label class="pila-xs"><span class="peq">O elige qué día vuelves</span>
          <input type="date" class="prot-hora" value={vuelta} min={sumarDias(hoy, 1)} max={sumarDias(hoy, 60)} onInput={(e) => setVuelta(e.currentTarget.value)} /></label>
        {error && <div class="error" role="alert">{error}</div>}
        <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" disabled={ocupado || !vuelta || vuelta <= hoy} onClick={() => pausar(sumarDias(vuelta, -1))}>{`Pausar hasta el ${vuelta ? fechaCorta(vuelta) : '…'}`}</button></div>
      </div>
    </Hoja>
  );
}

// (38) La nota de hoy: cómo te fue (opcional, la ve tu coach)
function HojaNota({ p, nota, alCerrar, alHecho }) {
  const { backend } = useApp();
  const hoy = fechaMadrid();
  const [t, setT] = useState(nota || '');
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => {
    e.preventDefault();
    una(async () => { setError(null); try { await notaProtocolo(backend, p.id, hoy, t.trim()); await alHecho(t.trim() ? 'Nota guardada' : 'Nota quitada'); } catch (x) { setError(x.message); } });
  };
  return (
    <Hoja titulo="¿Qué tal hoy?" alCerrar={alCerrar}>
      <form class="pila prot-hoja" onSubmit={guardar} noValidate>
        <label class="pila-xs"><span class="peq">{`Tu nota de hoy en «${p.titulo}»`}</span>
          <textarea class="prot-nota-campo" rows="3" maxLength={280} value={t} onInput={(e) => setT(e.currentTarget.value)} /></label>
        <span class="mini terciario prot-nota-cuenta" aria-live="polite">{`${t.length} de 280`}</span>
        <p class="mini secundario">La ve tu coach. Es opcional.</p>
        {error && <div class="error" role="alert">{error}</div>}
        <div class="prot-hoja-pie"><button type="submit" class="btn btn-primario btn-grande" disabled={ocupado}>Guardar la nota</button></div>
      </form>
    </Hoja>
  );
}

// (25) Todo el calendario: cada mes desde que lo activó
function HojaCalendario({ p, desde, alCerrar }) {
  const { backend, atleta, propio } = useApp();
  const hoy = fechaMadrid();
  const d = useCarga(() => leerProtocolos(backend, { atleta: propio ? atleta?.id : null, desde }), [desde]);
  const fila = (d.datos?.protocolos || []).find((x) => x.protocolo === p.id && x.activo !== false) || null;
  const hechos = new Set((d.datos?.hechos || []).filter((h) => h.protocolo === p.id).map((h) => h.fecha));
  const meses = [];
  for (let m = `${desde.slice(0, 7)}-01`; m <= hoy; m = sumarDias(`${m.slice(0, 7)}-28`, 4).slice(0, 7) + '-01') meses.push(m);
  const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  return (
    <Hoja titulo={`Tu calendario: ${p.titulo}`} alCerrar={alCerrar}>
      <div class="pila prot-calendario">
        {d.cargando && !d.datos ? <p class="peq secundario">Cargando…</p> : meses.reverse().map((m) => {
          const ini = diaIso(m) - 1;
          const n = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate();
          const ds = Array.from({ length: n }, (_, i) => `${m.slice(0, 8)}${String(i + 1).padStart(2, '0')}`);
          const h = ds.filter((f) => hechos.has(f)).length;
          return (
            <section key={m} class="prot-mes" aria-label={`${MES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}: ${h} ${dias(h)}`}>
              <div class="separa"><strong class="peq">{`${MES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`}</strong><span class="mini secundario num">{`${h} ${dias(h)}`}</span></div>
              <div class="prot-mes-rejilla" aria-hidden="true">
                {DIAS_LETRA.map((l) => <span key={l} class="prot-mapa-letra">{l}</span>)}
                {Array.from({ length: ini }, (_, i) => <span key={`v${i}`} />)}
                {ds.map((f) => <span key={f} class="prot-mes-dia num" data-hecho={hechos.has(f) ? '' : undefined} data-fuera={f < desde || f > hoy ? '' : undefined} data-pausa={enPausa(fila, f) ? '' : undefined} data-hoy={f === hoy ? '' : undefined}>{Number(f.slice(8))}</span>)}
              </div>
            </section>
          );
        })}
      </div>
    </Hoja>
  );
}
