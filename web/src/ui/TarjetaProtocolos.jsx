// Protocolos FBE (migración 115): la tarjeta de Hoy con los que tiene activados, para marcarlos con un toque (como los
// suplementos), y lo que comparten la pantalla de Protocolos y esta tarjeta: sus datos (useProtocolos, con el mismo
// recuerdo). Se carga aparte (Hoy la pide con perezoso): sin la 115 o sin ninguno activado, no sale nada.
// (mejoras, 2/12/2026) su toque al marcar, la celebración al acabar todos (F15), la hora de cada pendiente (F16), su racha
// y un anillo con los que lleva hoy
// (otras mejoras, 2/12/2026) lo marcado sin conexión se guarda en el móvil y se manda al volver la red (32); el resumen
// del lunes (28); los de pausa no cuentan; y la tarjeta según la hora (133), el icono de su sección (134), lo hecho al
// final (135), la barra del día (136), en una línea cuando está todo (137), «Llevas N días cumpliendo todos» (138) y la
// campana con la hora a la derecha (139)
import { useState, useEffect } from 'preact/hooks';
import { useApp, useCarga, Icono } from './comunes.jsx';
import { usePiezaWidget, esApp } from './nativo.js';
import { fechaMadrid, partesMadrid } from '../logica/fechas.js';
import { leerProtocolos, marcarProtocolo, hay128, cardioProtocolo } from '../datos/api-protocolos.js';
import { activosDe, estadoProtocolo, conHecho, rachaDetalle, avisoDeHoy, conCola, leerCola, ponerEnCola, esFalloDeRed, CLAVE_COLA, resumenSemanaPasada,
  rachaTodos, cieloDe, diaIso, listoHoy, textoRacha, textoSemanaProtocolo, conCardio, TIPOS_CARDIO, MODOS_SUSPIRO, AVISO_FRIO_FUERZA } from '../logica/protocolos.js';
// (8/12/2026, 128) el cardio por tu cuenta: cuál ha sido y cuántos minutos
import { HojaCardio } from './HojaCardio.jsx';
import { RespiracionGuiada } from './RespiracionGuiada.jsx';
// (9/12/2026) con «Agua repartida en el día» activado, el contador de vasos
import { AguaHoy } from './ContadorAgua.jsx';
import { apuntarProtocolo } from './protocolos-ir.js';
import { vibrar } from './hapticos.js';

// (mejoras) el tamaño y el color de cada icono, en el propio icono: así no hacen falta reglas que choquen con las de otros sitios
const ico = (t, c = null, mas = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}), ...mas });
export const ICONO_SECCION = { sueno: 'sueno', luz: 'sol', estres: 'enfoque', movimiento: 'movilidad', alimentacion: 'nutricion', motivacion: 'diana' };

// (32) Manda lo que quedó guardado en el móvil (una vez a la vez, aunque lo pidan la tarjeta y la pantalla)
let vaciando = null;
export function vaciarCola(backend) {
  vaciando ||= (async () => {
    let enviados = 0;
    for (const m of leerCola()) {
      try {
        await marcarProtocolo(backend, m.id, m.hecho, m.fecha); enviados++;
        try { localStorage.setItem(CLAVE_COLA, JSON.stringify(leerCola().filter((x) => !(x.id === m.id && x.fecha === m.fecha)))); } catch { /* */ }
      } catch (e) {
        if (esFalloDeRed(e)) break;
        // (lo que la base no acepta, p. ej. de hace más de una semana, se quita: no se puede mandar nunca)
        try { localStorage.setItem(CLAVE_COLA, JSON.stringify(leerCola().filter((x) => !(x.id === m.id && x.fecha === m.fecha)))); } catch { /* */ }
      }
    }
    return enviados;
  })().finally(() => { vaciando = null; });
  return vaciando;
}

// Lo suyo (null sin la 115). El coach en modo atleta pide los de su propia ficha (la base le pide el atleta)
// (32) Encima de lo que dice la base, lo que quedó marcado en el móvil sin conexión; al volver la red, se manda
export function useProtocolos() {
  const { backend, atleta, propio } = useApp();
  // (8/12/2026) plan: con «Cardio en tres tiempos» activado, el cardio de su plan cuenta solo
  const estado = useCarga(() => leerProtocolos(backend, { atleta: propio ? atleta?.id : null, plan: atleta?.id || null }), [atleta?.id, propio], { recuerdo: `protocolos:${atleta?.id}` });
  useEffect(() => {
    if (propio) return undefined;
    const ir = () => { if (leerCola().length) vaciarCola(backend).then((n) => { if (n) estado.recargar(true); }); };
    ir();
    window.addEventListener('online', ir);
    return () => window.removeEventListener('online', ir);
  }, [backend, propio]);
  return { ...estado, datos: estado.datos ? conCola(estado.datos) : estado.datos };
}

// (32) Marcar: si no hay red, se queda en el móvil (y se ve igual que si se hubiera guardado)
// (mejoras nativas, 11/12/2026) atleta: en la app de iPhone, los de respiración y meditación van a Salud como minutos de
// atención plena si tiene «Apuntar en Salud» encendido (ui/app-extra.js)
export function marcarConCola(backend, id, hecho, fecha, atleta = null) {
  if (hecho && atleta && esApp()) import('./app-extra.js').then((m) => m.atencionPlena(id, atleta)).catch(() => {});
  const guardar = () => { ponerEnCola({ id, hecho, fecha }); return { enCola: true }; };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(guardar());
  return marcarProtocolo(backend, id, hecho, fecha).catch((e) => { if (esFalloDeRed(e)) return guardar(); throw e; });
}

// (135) Lo hecho baja al final, con el paso de una vista a otra si el móvil lo sabe hacer
const conTransicion = (fn) => {
  const quieto = typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!quieto && typeof document !== 'undefined' && document.startViewTransition) { try { const t = document.startViewTransition(fn); [t.ready, t.finished, t.updateCallbackDone].forEach((x) => x?.catch?.(() => {})); return; } catch { /* */ } }
  fn();
};

export function TarjetaProtocolos({ irA }) {
  const { backend, aviso, atleta } = useApp();
  const estado = useProtocolos();
  const [abierta, setAbierta] = useState(false);
  const [toco, setToco] = useState(false);
  const [hojaCardio, setHojaCardio] = useState(false);
  const [sp, setSp] = useState(false);
  const d = estado.datos;
  // (128) el tipo y los minutos del cardio, solo si lo tiene activado y la base tiene la 128
  const conCardioActivo = !!d && activosDe(d).some(({ protocolo: p }) => p.id === 'cardio');
  const con128 = useCarga(() => (conCardioActivo ? hay128(backend) : Promise.resolve(false)), [conCardioActivo]).datos === true;
  // (Widgets) los de hoy, para «Lo de hoy» en la app de iPhone (los que están en pausa, fuera)
  const hoyW = fechaMadrid();
  usePiezaWidget('p', d && atleta?.estado !== 'baja' ? activosDe(d).map(({ protocolo: p, fila }) => { const st = estadoProtocolo(d, p.id, hoyW); return { p: { id: p.id, titulo: p.titulo }, st: { planHoy: !!st.planHoy }, hecho: !!st.hoy, listo: !!listoHoy(st, p, hoyW), pausa: !!st.enPausa, nombre: fila?.nombre || null, aviso: fila?.aviso_hora || null }; })
    .filter((x) => !x.pausa) : null);
  if (!d || atleta?.estado === 'baja') return null;
  const activos = activosDe(d);
  if (!activos.length) return null;
  const hoy = fechaMadrid();
  const cielo = cieloDe(partesMadrid().hora);
  // (36) los que están en pausa no se marcan hoy; (37) ni los de un día que no toca no cuentan como pendientes de aviso
  // (8/12/2026) los de por semanas no quedan pendientes si ya ha cumplido la semana o hoy no es uno de sus días (listo)
  const lista = activos.map(({ protocolo: p }) => { const st = estadoProtocolo(d, p.id, hoy); const rd = rachaDetalle(d, p.id, hoy); return { p, st, hecho: st.hoy, listo: listoHoy(st, p, hoy), aviso: st.aviso && (!st.dias || st.dias.includes(diaIso(hoy))) ? avisoDeHoy(st.aviso, p, hoy) : null, racha: rd.n, rd }; })
    .filter((x) => !x.st.enPausa)
    .sort((a, b) => Number(a.listo) - Number(b.listo));
  if (!lista.length) return null;
  const quedan = lista.filter((x) => !x.listo).length;
  // (8/12/2026) con «El suspiro que calma» activado, «Calma en 30 s» a mano (tres suspiros guiados; no marca nada)
  const conSuspiro = lista.some((x) => x.p.id === 'suspiro');
  const calma = conSuspiro ? <button type="button" class="btn btn-peq plano prot-sp-hoy" onClick={() => setSp(true)}><Icono n="viento" style={ico(16)} /> {MODOS_SUSPIRO.ahora.boton}</button> : null;
  const hojaSp = sp ? <RespiracionGuiada modo="ahora" alCerrar={() => setSp(false)} /> : null;
  // (9/12/2026) con «Agua repartida en el día» activado (y sin pausa), los vasos de hoy con «+1 vaso»; al llegar a la meta, lo ofrece
  const xAgua = lista.find((x) => x.p.id === 'agua') || null;
  const todosN = rachaTodos(d, hoy);
  // (28) los lunes, cómo fue la semana pasada
  const lunes = diaIso(hoy) === 1 ? resumenSemanaPasada(d, hoy) : null;
  const marcar = ({ p, hecho, listo, st }) => {
    // (8/12/2026) lo que puso la sesión de su plan no se desmarca aquí; el cardio por tu cuenta, antes cuál y cuántos minutos
    if (st.planHoy) { aviso('Hoy ya lo marcó tu sesión del plan'); return Promise.resolve(); }
    if (!hecho && p.id === 'cardio' && con128) { setHojaCardio(true); return Promise.resolve(); }
    // (F15) un toque al marcar y, si era el último que quedaba, la celebración
    const ultimo = !hecho && !listo && quedan === 1;
    setToco(true);
    vibrar(ultimo ? 'celebrar' : hecho ? 'elegir' : 'hecho', { sonido: false });
    const hacer = () => estado.alMomento((x) => conHecho(x, p.id, hoy, !hecho), () => marcarConCola(backend, p.id, !hecho, hoy, atleta?.id));
    return new Promise((res) => conTransicion(() => res(hacer()))).then((r) => {
      if (r?.enCola) aviso('Sin conexión: se guardará al volver la cobertura');
      else if (ultimo) aviso('¡Todos los de hoy, hechos!');
    }).catch((e) => aviso(e.message, 'error'));
  };
  const f = lista.length ? (lista.length - quedan) / lista.length : 0;
  // (128) guardar el cardio de hoy con su tipo y sus minutos
  const guardarCardio = (tipo, minutos) => {
    const ultimo = quedan === 1 && !lista.find((x) => x.p.id === 'cardio')?.listo;
    setToco(true);
    return estado.alMomento((x) => conCardio(x, 'cardio', hoy, tipo, minutos), () => cardioProtocolo(backend, hoy, tipo, minutos)).then(() => {
      setHojaCardio(false);
      vibrar(ultimo ? 'celebrar' : 'hecho', { sonido: false });
      aviso(ultimo ? '¡Todos los de hoy, hechos!' : `Guardado: ${TIPOS_CARDIO.find(([k]) => k === tipo)[1].toLowerCase()}, ${minutos} min`);
    });
  };
  const ver = (id) => { apuntarProtocolo(id); irA?.('protocolos'); };
  // (137) con todo hecho, en una línea (se despliega al tocarla)
  if (!quedan && !abierta && !toco) {
    const plegada = (
      <button type="button" class="panel tarjeta-protocolos prot-hoy-plegada" data-todos="" data-cielo={cielo} aria-expanded="false" onClick={() => setAbierta(true)}>
        <span class="prot-hoy-sello" aria-hidden="true"><Icono n="hecho" style={ico(16)} /></span>
        <span class="pila-xs"><strong>Tus protocolos: hecho por hoy</strong>
          {todosN >= 2 && <span class="mini prot-hoy-todos">{`Llevas ${todosN} días cumpliendo todos`}</span>}</span>
        <Icono n="abajo" style={ico(18, 'tinta-2')} />
      </button>
    );
    if (!calma) return plegada;
    return <div class="pila-s prot-hoy-con-calma">{plegada}<div class="prot-sp-hoy-fila">{calma}</div>{hojaSp}</div>;
  }
  return (
    <section class="panel panel-pad pila-s tarjeta-protocolos" aria-label="Tus protocolos" data-todos={quedan ? undefined : ''} data-cielo={cielo} data-widget="lodehoy protocolos">
      <div class="separa">
        <span class="prot-hoy-cab"><span class="prot-hoy-aro" style={`--f:${f}`} data-ok={quedan ? undefined : ''} aria-hidden="true"><Icono n="sol" style={ico(16, quedan ? 'morado' : 'ok', { gridArea: '1 / 1', position: 'relative' })} /></span><strong>Tus protocolos</strong></span>
        <span class={`chip ${quedan ? '' : 'ok'}`}>{quedan ? (quedan === 1 ? 'Te queda 1' : `Te quedan ${quedan}`) : 'Hecho por hoy'}</span>
      </div>
      {/* (136) la barra del día */}
      <span class="prot-hoy-barra" style={`--f:${f}`} role="progressbar" aria-label="Lo de hoy" aria-valuemin="0" aria-valuemax={lista.length} aria-valuenow={lista.length - quedan} />
      {todosN >= 2 && <p class="mini prot-hoy-todos"><Icono n="llama" style={ico(12, 'oro')} /> {`Llevas ${todosN} días cumpliendo todos`}</p>}
      {lunes && (
        <p class="mini prot-hoy-lunes"><Icono n="calendario" style={ico(14, 'morado')} />
          <span>{`La semana pasada: ${lunes.hechos} de ${lunes.posibles} días`}{lunes.mejor ? `. Tu mejor protocolo: ${lunes.mejor.titulo}` : ''}</span></p>
      )}
      <ul class="suplementos-lista">
        {lista.map((x) => (
          <li key={x.p.id} class="prot-hoy-fila" style={`view-transition-name: prot-hoy-${x.p.id}`}>
            <button type="button" class="suplemento-fila" aria-pressed={x.hecho ? 'true' : 'false'} onClick={() => marcar(x)}>
              <span class="suplemento-marca prot-marca" aria-hidden="true">{x.hecho && <Icono n="hecho" />}</span>
              <span class="pila-xs"><span class="prot-hoy-nombre"><span class="prot-hoy-sec" data-sec={x.p.seccion} aria-hidden="true"><Icono n={ICONO_SECCION[x.p.seccion] || 'sol'} style={ico(12)} /></span><span class="suplemento-nombre">{x.p.titulo}</span>
                {!x.hecho && x.aviso && <span class="prot-hoy-hora mini"><Icono n="campana" style={ico(12)} /> <span class="sr">Aviso a las </span>{x.aviso}</span>}</span>
                <span class="mini secundario">{x.p.corto}</span>
                {/* (9/12/2026) el agua fría, si hoy ya ha entrenado fuerza */}
                {x.p.id === 'frio' && d.fuerzaHoy && !x.hecho && <span class="mini prot-frio-hoy"><Icono n="alerta" style={ico(12)} /> {AVISO_FRIO_FUERZA}</span>}
                {(x.racha >= 2 || x.st.semanal) && <span class="prot-hoy-extra mini">
                  {x.st.semanal && <span class="prot-hoy-semana" data-cumplida={x.st.semanal.cumplida ? '' : undefined}>{textoSemanaProtocolo(x.st.semanal)}</span>}
                  {x.racha >= 2 && <span class="prot-hoy-racha"><Icono n="llama" style={ico(12, 'oro')} /> {textoRacha(x.rd)}</span>}</span>}</span>
            </button>
            <button type="button" class="btn-texto peq prot-hoy-ver" onClick={() => ver(x.p.id)} aria-label={`Ver «${x.p.titulo}»`}><Icono n="derecha" /></button>
          </li>
        ))}
      </ul>
      {xAgua && <AguaHoy hecho={xAgua.hecho} alMeta={() => aviso('Ya llevas tu meta de agua de hoy', 'ok', { texto: 'Marcar hecho', fn: () => { const x = lista.find((y) => y.p.id === 'agua'); if (x && !x.hecho) marcar(x); } })} />}
      <div class="separa">
        <button type="button" class="btn-texto peq" onClick={() => ver(null)}>Ver todos los protocolos</button>
        {calma}
        {!quedan && <button type="button" class="btn-texto peq" aria-expanded="true" onClick={() => { setAbierta(false); setToco(false); }}>Plegar</button>}
      </div>
      {hojaCardio && <HojaCardio fecha={hoy} hoy={hoy} alCerrar={() => setHojaCardio(false)} alGuardar={guardarCardio} />}
      {hojaSp}
    </section>
  );
}
