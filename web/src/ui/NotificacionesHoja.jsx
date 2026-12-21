// La hoja de Notificaciones (qué te llega, a qué hora, «no molestar», dónde están activadas y tus avisos). (avisos 1)
// En su trozo: antes iba entera en el arranque (Hoy pedía la tarjeta de activarlas del mismo archivo). Lo nuevo:
//   · (71) los tipos en cuatro grupos (De tu coach, Entreno, Recordatorios y Equipo), con su icono;
//   · (72, 81) debajo de cada tipo, un ejemplo con el texto que manda el servidor, y «Ver» enseña cómo llega en la
//     pantalla bloqueada (logica/avisos-grupos.js);
//   · (73, 74) «No molestar» como esfera de 24 horas: el arco de la noche se arrastra (y debajo siguen las horas, para
//     quien no arrastre), con las horas de la mañana y de la tarde marcadas;
//   · (75) al activarlas, la campana suena una vez; (76) bloqueadas, los pasos dibujados; (77) cada móvil con su icono y
//     «Este móvil» delante; (78) «Enviarme una de prueba» enseña cómo llega;
//   · (62, 84) «Tus avisos»: los de los últimos 30 días, por días, con su icono, los nuevos desde la última vez marcados,
//     y cada uno lleva a su sitio.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja, Cargando } from './comunes.jsx';
import { Interruptor } from './Interruptor.jsx';
import { Imagen } from './Imagen.jsx';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import { anadirImagenes } from '../logica/imagenes.js';
import { perezoso } from './perezoso.jsx';
import { leerAjustes, guardarAjustes } from './ajustes.js';
import { conNutricion } from '../logica/nivel.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import { DIAS_CHECKIN, ESTADO_NOTIFICACION, momentoNotificacion } from '../logica/notificaciones.js';
import { enGrupos, ejemploAviso, lineaEjemplo, avisosPorDia, grupoDeTipo, POR_QUE_GRUPO } from '../logica/avisos-grupos.js';
import { estadoPush, activarPush, desactivarPush, suscripcionActual, conEmail, EVENTO_PUSH } from '../datos/push.js';
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';
import { vibrar } from './hapticos.js';
import { sonarFBE } from './sonido.js';
import { hoyISO, sumarDias } from '../logica/fechas.js';
import { leerPreferencia, guardarPreferencia } from './preferencias.js';
import { tiposDe } from './Notificaciones.jsx';

// (10/12/2026, migración 129) los recordatorios de nutrición que enciende cada uno (sus comidas a su hora y pesarse), en su trozo
const AvisosComida = perezoso(() => import('./AvisosComida.jsx'), 'AvisosComida', { mientras: null });
// (mejoras nativas, 11/12/2026) la ilustración del apartado «Descanso»: su lista viaja con esta hoja (datos/imagenes-trozos.json)
anadirImagenes(LISTA_TROZOS);

const textoEstado = (coach, suyo = false) => ({
  demo: 'En la demo no se envían a ningún móvil: aquí ves cómo se eligen.',
  sin_configurar: coach ? 'Falta ponerlas en marcha en Supabase: está en el README, «Notificaciones al móvil».' : suyo ? 'Aún no están en marcha.' : 'Tu coach aún no las ha puesto en marcha.',
  ios_instalar: 'En iPhone y iPad solo llegan a la app instalada: en Safari, toca Compartir y «Añadir a pantalla de inicio», ábrela desde ahí y vuelve a esta pantalla.',
  no_soportado: 'Este navegador no permite notificaciones. Prueba con Chrome, Edge, Firefox o Safari al día.',
  bloqueado: esApp() ? 'Las has desactivado para la app. Para volver a recibirlas:'
    : 'Las has bloqueado para esta web. Para volver a recibirlas:',
});
// (76) Los pasos para volver a darles permiso, dibujados
const PASOS_BLOQUEO = () => (esAppAndroid()
  // (Android, rama app-android: textos pendientes del visto bueno de Pelayo)
  ? [['ajustes', 'Abre Ajustes del móvil'], ['movil', 'Aplicaciones → FBE Equipo'], ['campana', 'Notificaciones'], ['hecho', 'Actívalas']]
  : esApp()
  ? [['ajustes', 'Abre Ajustes del iPhone'], ['campana', 'Notificaciones'], ['movil', 'FBE Equipo'], ['hecho', 'Activa «Permitir notificaciones»']]
  : [['candado', 'Toca el candado junto a la dirección'], ['campana', 'Notificaciones'], ['hecho', 'Elige «Permitir»'], ['reiniciar', 'Vuelve a esta pantalla']]);

// Una hora: se guarda al salir del campo (al teclearla, el navegador va dando horas a medias: «02:00», «22:00»…)
function Hora({ id, valor, min, max, alCambiar }) {
  const [v, setV] = useState(valor || '');
  useEffect(() => { setV(valor || ''); }, [valor]);
  const fuera = !!v && ((min && v < min) || (max && v > max));
  return (
    <span class="ntf-hora">
      <input id={id} type="time" class="entrada entrada-hora" min={min} max={max} step="300" value={v}
        aria-invalid={fuera ? 'true' : undefined} aria-describedby={fuera ? `${id}-error` : undefined}
        onInput={(e) => setV(e.currentTarget.value)} onChange={(e) => setV(e.currentTarget.value)}
        onBlur={() => { if (v && !fuera && v !== valor) alCambiar(v); }} />
      {fuera && <span id={`${id}-error`} class="mini error-campo">De {min} a {max}</span>}
    </span>
  );
}

// (72, 78) Cómo llega en la pantalla bloqueada: la hora, el icono de la app, el título y el texto
export function MaquetaAviso({ titulo, cuerpo, etiqueta = 'Así te llega', esencial = false }) {
  const ahora = new Date();
  return (
    <figure class="ntf-maqueta" aria-label={`${etiqueta}: ${titulo}${cuerpo ? `. ${cuerpo}` : ''}`}>
      <div class="ntf-maqueta-pantalla" aria-hidden="true">
        <span class="ntf-maqueta-reloj num">{ahora.getHours()}:{String(ahora.getMinutes()).padStart(2, '0')}</span>
        <div class="ntf-maqueta-aviso">
          <img class="ntf-maqueta-icono" src={esencial ? 'esencial-192.png' : 'icono-192.png'} alt="" width="36" height="36" />
          <span class="ntf-maqueta-txt">
            <span class="ntf-maqueta-cab"><b>{esencial ? 'FBE Esencial' : 'FBE Equipo'}</b><span>ahora</span></span>
            <b class="ntf-maqueta-titulo">{titulo}</b>
            {cuerpo && <span class="ntf-maqueta-cuerpo">{cuerpo}</span>}
          </span>
        </div>
      </div>
      <figcaption class="mini terciario">{etiqueta}</figcaption>
    </figure>
  );
}

// Un tipo: su nombre, para qué es, su ejemplo, «Ver» y el interruptor
function FilaTipo({ t, nombre, ayuda, valor, alCambiar, coach, esencial }) {
  const [ver, setVer] = useState(false);
  const e = ejemploAviso(t, { coach, sinCoach: esencial });
  const linea = lineaEjemplo(t, { coach, sinCoach: esencial });
  return (
    <li class="panel-pad interruptor-fila ntf-tipo">
      <label for={`nt-${t}`} class="ntf-tipo-txt"><span>{nombre}</span><span class="peq terciario">{ayuda}</span>{linea && <span class="mini terciario ntf-ejemplo">{linea}</span>}</label>
      {e && <button type="button" class="btn btn-peq btn-icono plano ntf-ver" aria-expanded={ver ? 'true' : 'false'} aria-label={`Ver cómo llega: ${nombre}`} onClick={() => { setVer(!ver); vibrar('elegir'); }}><Icono n={ver ? 'ojo' : 'ojo-abierto'} /></button>}
      <input id={`nt-${t}`} type="checkbox" role="switch" class="interruptor" checked={valor} onChange={(ev) => alCambiar(ev.currentTarget.checked)} />
      {ver && e && <div class="ntf-tipo-maqueta"><MaquetaAviso titulo={e.titulo} cuerpo={e.cuerpo} etiqueta="Ejemplo de cómo llega" esencial={esencial} /></div>}
    </li>
  );
}

// (73, 74) La esfera de 24 horas: la noche de «no molestar» como arco, sus dos extremos se arrastran (de 15 en 15 min) y
// las horas de la mañana y de la tarde, marcadas
const aMin = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return (a * 60 + b) % 1440; };
const aHora = (m) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const punto = (m, r) => { const a = (m / 1440) * 2 * Math.PI - Math.PI / 2; return [60 + r * Math.cos(a), 60 + r * Math.sin(a)]; };
export function EsferaSilencio({ desde, hasta, manana = null, tarde = null, alCambiar }) {
  const svg = useRef(null);
  const [arr, setArr] = useState(null);   // { cual, min } mientras se arrastra
  const d = arr?.cual === 'desde' ? arr.min : aMin(desde), h = arr?.cual === 'hasta' ? arr.min : aMin(hasta);
  const largo = ((h - d) + 1440) % 1440;
  const [x0, y0] = punto(d, 48), [x1, y1] = punto(h, 48);
  const arco = `M${x0.toFixed(2)} ${y0.toFixed(2)} A48 48 0 ${largo > 720 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  const desdePuntero = (ev) => {
    const r = svg.current.getBoundingClientRect();
    const x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
    let a = Math.atan2(y, x) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
    return Math.round(((a / (2 * Math.PI)) * 1440) / 15) * 15 % 1440;
  };
  const empezar = (cual) => (ev) => { ev.preventDefault(); ev.currentTarget.setPointerCapture?.(ev.pointerId); setArr({ cual, min: cual === 'desde' ? d : h }); };
  const mover = (ev) => { if (!arr) return; const m = desdePuntero(ev); if (m !== arr.min) { setArr({ ...arr, min: m }); vibrar('elegir'); } };
  const soltar = () => { if (!arr) return; const v = aHora(arr.min); const cual = arr.cual; setArr(null); if (v !== (cual === 'desde' ? desde : hasta)) alCambiar(cual, v); };
  const marca = (m, clase, n) => { if (m == null) return null; const [x, y] = punto(aMin(m), 36); return <g class={`ntf-esfera-marca ${clase}`}><circle cx={x} cy={y} r="5" /><title>{n}</title></g>; };
  return (
    <figure class="ntf-esfera" aria-label={`Sin notificaciones de ${aHora(d)} a ${aHora(h)}`}>
      <svg ref={svg} class="ntf-esfera-svg" viewBox="0 0 120 120" onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
        <circle class="ntf-esfera-pista" cx="60" cy="60" r="48" />
        {[0, 6, 12, 18].map((hh) => { const [x, y] = punto(hh * 60, 30); return <text key={hh} class="ntf-esfera-num" x={x} y={y + 3} text-anchor="middle" font-size="8">{hh}</text>; })}
        {Array.from({ length: 24 }, (_, i) => { const [a, b] = punto(i * 60, 54), [c, e] = punto(i * 60, i % 6 ? 56 : 58); return <line key={i} class="ntf-esfera-tic" x1={a} y1={b} x2={c} y2={e} />; })}
        <path class="ntf-esfera-noche" d={arco} />
        {marca(manana, 'ntf-esfera-manana', `Mañana, ${manana}`)}
        {marca(tarde, 'ntf-esfera-tarde', `Tarde, ${tarde}`)}
        {[['desde', x0, y0], ['hasta', x1, y1]].map(([cual, x, y]) => (
          <circle key={cual} class={`ntf-esfera-asa${arr?.cual === cual ? ' ntf-esfera-asa-viva' : ''}`} cx={x} cy={y} r="8" onPointerDown={empezar(cual)} aria-hidden="true" />
        ))}
        <text class="ntf-esfera-centro num" x="60" y="57" text-anchor="middle" font-size="10">{aHora(d)}</text>
        <text class="ntf-esfera-centro num" x="60" y="70" text-anchor="middle" font-size="10">{aHora(h)}</text>
      </svg>
      <figcaption class="mini terciario">Arrastra los extremos del arco, o cambia las horas aquí debajo</figcaption>
    </figure>
  );
}

// (62, 84) «Tus avisos»: los de los últimos 30 días
const CLAVE_VISTO = 'fbe-avisos-visto';
// El color de cada grupo, como variable del elemento (--ng), como los colores de Salud
const COLOR_GRUPO = { entreno: 'ok-solido', recordatorios: 'aviso-solido', equipo: 'salud-hrv' };
const colorGrupo = (k) => `--ng:var(--${COLOR_GRUPO[k] || 'morado'})`;
const ICONO_GRUPO = { coach: 'mensaje', entreno: 'reloj', recordatorios: 'campana', equipo: 'equipo', atletas: 'atletas', fbe: 'campana' };
const NOMBRE_DIA = (dia, hoy) => (dia === hoy ? 'Hoy' : momentoNotificacion(`${dia}T12:00:00`).replace(/, .*$/, '').replace(/^./, (c) => c.toUpperCase()));
export function HojaTusAvisos({ coach = false, alCerrar, alIr = alCerrar }) {
  const { api } = useApp();
  const lista = useCarga(() => api.ultimasNotificaciones(120), []);
  const [visto] = useState(() => leerPreferencia(CLAVE_VISTO, null));
  useEffect(() => { guardarPreferencia(CLAVE_VISTO, new Date().toISOString()); }, []);
  const hoy = hoyISO();
  const dias = useMemo(() => avisosPorDia((lista.datos || []).map((n) => ({ ...n, cuando: n.enviada_en || n.enviar_desde || n.creado_en })), { visto, hoy, desde: sumarDias(hoy, -29) }), [lista.datos]);
  // (al ir a su sitio se cierran las dos hojas: esta y la de Notificaciones)
  const ir = (n) => { if (n.url && /^#[a-z]+/.test(n.url)) { alIr(); setTimeout(() => { location.hash = n.url; }, 0); } };
  return (
    <Hoja titulo="Tus avisos" alCerrar={alCerrar}>
      <div class="pila">
        <p class="peq secundario">Los de los últimos 30 días{coach ? '' : ', por si quitaste alguno sin leerlo'}. Tócalo para ir a su sitio.</p>
        {lista.cargando && !lista.datos ? <Cargando /> : !dias.length ? (
          <div class="ntf-vacio"><Imagen id="avisos-vacio" clase="ntf-vacio-img" tamanos="160px" alternativa={<Icono n="campana" class="ntf-ico28" />} /><p class="peq">Aún no te ha llegado ninguna.</p></div>
        ) : dias.map((g) => (
          <section key={g.dia} class="pila-s ntf-dia">
            <h3 class="sub-seccion">{NOMBRE_DIA(g.dia, hoy)}</h3>
            <ul class="panel lista ntf-avisos">
              {g.avisos.map((n) => (
                <li key={n.id}>
                  <button type="button" class="ntf-aviso" data-nuevo={n.nuevo ? '' : undefined} style={colorGrupo(n.grupo)} onClick={() => ir(n)}>
                    <span class="ntf-aviso-ico"><Icono n={ICONO_GRUPO[n.grupo] || 'campana'} class="ntf-ico16" /></span>
                    <span class="ntf-aviso-txt">
                      <span class="ntf-aviso-titulo">{n.titulo}</span>
                      {(n.cuerpo || n.estado !== 'enviada' || n.canal === 'email') && <span class="peq secundario">{[n.cuerpo, n.estado !== 'enviada' ? ESTADO_NOTIFICACION[n.estado] : null, n.canal === 'email' ? 'por email' : null, coach && n.estado === 'fallida' && n.error ? `(${n.error})` : null].filter(Boolean).join(' · ')}</span>}
                    </span>
                    <span class="mini terciario num ntf-aviso-hora">{momentoNotificacion(n.cuando).replace(/^.*, /, '')}{n.nuevo && <span class="sr">, nuevo</span>}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Hoja>
  );
}

export function HojaNotificaciones({ coach = false, equipo = false, alCerrar, alCambiar }) {
  const { api, aviso, modo, atleta } = useApp();
  const [estado, setEstado] = useState(() => estadoPush(modo));
  const prefs = useCarga(() => api.preferenciasNotificaciones(), []);
  const subs = useCarga(() => api.suscripcionesPush(), []);
  const ultimas = useCarga(() => api.ultimasNotificaciones(3), []);
  const [p, setP] = useState(null);
  const pRef = useRef(null);
  const [esta, setEsta] = useState(undefined); // undefined: aún no se sabe (no se enseña nada que luego cambie)
  const [ocupado, setOcupado] = useState(false);
  const [recien, setRecien] = useState(false);       // (75) la campana, al activarlas
  const [prueba, setPrueba] = useState(false);       // (78) la maqueta de la de prueba
  const [tusAvisos, setTusAvisos] = useState(false);
  useEffect(() => { if (prefs.datos) { pRef.current = prefs.datos; setP(prefs.datos); } }, [prefs.datos]);
  useEffect(() => { if (estado === 'ok') suscripcionActual().then((s) => setEsta(s?.endpoint || null)); }, [estado]);
  useEffect(() => {
    const otraVez = () => { if (estadoPush(modo) === 'ok') suscripcionActual().then((s) => setEsta(s?.endpoint || null)); subs.recargar(true); };
    window.addEventListener(EVENTO_PUSH, otraVez);
    return () => window.removeEventListener(EVENTO_PUSH, otraVez);
  }, []);
  const sabido = estado !== 'ok' || (esta !== undefined && !!subs.datos);
  const activadaAqui = !!esta && (subs.datos || []).some((s) => s.endpoint === esta);
  const disp = coach ? 'dispositivo' : esApp() && !esAppAndroid() ? 'iPhone' : 'móvil';
  const suyo = !coach && esPorSuCuenta(atleta);
  const nc = useCarga(() => (coach || suyo ? Promise.resolve(null) : api.nombreCoach()), []);
  const nombreCoach = coach ? null : suyo ? 'Pelayo' : (nc.datos || 'Tu coach');

  // Los cambios se guardan de uno en uno y en orden (dos toques seguidos no se pisan)
  const cola = useRef(Promise.resolve());
  const ultimo = useRef(0);
  function guardar(cambios) {
    const nuevo = { ...pRef.current, ...cambios };
    pRef.current = nuevo;
    setP(nuevo);
    alCambiar?.(nuevo);
    const n = ++ultimo.current;
    cola.current = cola.current.then(() => api.guardarPreferenciasNotificaciones(nuevo))
      .then((g) => { if (n === ultimo.current) { pRef.current = g; setP(g); alCambiar?.(g); } })
      .catch((e) => { aviso(e.message, 'error'); alCambiar?.(null); if (n === ultimo.current) prefs.recargar(true); });
  }
  const quiere = (t) => !!p && !p.desactivados.includes(t);
  // (mejoras nativas, 11/12/2026) El final del descanso como una alarma (iPhone con iOS 26: datos/avisos-app.js), en este iPhone
  const [alarma, setAlarma] = useState(null);   // null: aún no se sabe o no se puede; si no, { puede, encendida }
  useEffect(() => {
    if (coach || !esApp()) return;
    import('../datos/avisos-app.js').then(async (m) => {
      const e = await m.estadoAlarma();
      if (e !== 'no') setAlarma({ puede: true, encendida: m.alarmaEncendida() && e === 'si' });
    }).catch(() => {});
  }, []);
  async function cambiarAlarma(v) {
    const m = await import('../datos/avisos-app.js');
    if (!v) { m.ponerAlarma(false); setAlarma({ puede: true, encendida: false }); return; }
    const e = (await m.estadoAlarma()) === 'si' ? 'si' : await m.pedirAlarma();
    if (e === 'si') { m.ponerAlarma(true); setAlarma({ puede: true, encendida: true }); vibrar('hecho', { sonido: false }); return; }
    setAlarma({ puede: true, encendida: false });
    aviso('Para que suene como una alarma, permite las alarmas de FBE Equipo en Ajustes del iPhone.', 'error');
  }
  const alternar = (t, v) => { const d = pRef.current.desactivados; guardar({ desactivados: v ? d.filter((x) => x !== t) : [...d, t] }); };

  async function activar() {
    setOcupado(true);
    try {
      const r = await activarPush(api);
      if (r === 'bloqueado') setEstado('bloqueado');
      if (r === 'activadas') {
        setEsta((await suscripcionActual())?.endpoint || null);
        subs.recargar(true);
        setRecien(true);
        sonarFBE('ui', {}, { forzar: true });
        vibrar('hecho', { sonido: false });
        await api.probarNotificacion().catch(() => null);
        ultimas.recargar(true);
        aviso(`Activadas en este ${disp}: te llegará una de prueba`);
      }
    } catch (e) {
      aviso(`No se han podido activar: ${e.message}`, 'error');
    } finally { setOcupado(false); }
  }
  async function desactivar() {
    setOcupado(true);
    try { await desactivarPush(api); setEsta(null); subs.recargar(true); aviso(`Desactivadas en este ${disp}`); } finally { setOcupado(false); }
  }
  async function probar() {
    const r = await api.probarNotificacion().catch((e) => { aviso(e.message, 'error'); return null; });
    if (r === 'ok') { aviso('Enviada: te llegará en unos segundos'); setPrueba(true); }
    else if (r === 'espera') aviso('Ya te hemos enviado una hace un momento');
    else if (r === 'sin_canal') aviso(`Antes, actívalas en este ${disp}`, 'error');
    ultimas.recargar(true);
  }
  async function quitar(s) {
    try { await api.quitarDispositivo(s.id); subs.recargar(true); aviso('Quitado: ya no le llegarán'); } catch (e) { aviso(e.message, 'error'); }
  }
  useEffect(() => { if (!prueba) return undefined; const t = setTimeout(() => setPrueba(false), 9000); return () => clearTimeout(t); }, [prueba]);

  const tipos = tiposDe(coach, atleta, equipo);
  const grupos = enGrupos(tipos, { coach, sinCoach: suyo });
  const conNut = coach || conNutricion(atleta);
  const tarde = quiere('habitos') || (conNut && quiere('nutricion')) || quiere('checkin');
  // Este móvil, el primero
  const moviles = [...(subs.datos || [])].sort((a, b) => (a.endpoint === esta ? -1 : b.endpoint === esta ? 1 : 0));
  return (
    <Hoja titulo="Notificaciones" alCerrar={alCerrar}>
      <div class="pila">
        <div class="panel panel-pad pila-s estado-notificaciones" aria-busy={sabido ? undefined : 'true'}>
          {!sabido ? <Cargando /> : estado === 'ok' ? (activadaAqui ? (
            <>
              <p class="fila-icono"><span class={`ntf-campana${recien ? ' ntf-campana-suena' : ''}`}><Icono n="campana" /></span><span><strong>Activadas en este {disp}.</strong> Te llegan aunque tengas la app cerrada.</span></p>
              <span class="fila">
                <button class="btn btn-peq" onClick={probar} disabled={ocupado}>Enviarme una de prueba</button>
                <button class="btn btn-peq" onClick={desactivar} disabled={ocupado}>Desactivar aquí</button>
              </span>
              {prueba && <MaquetaAviso titulo="Notificaciones activadas" cuerpo="Así te llegarán los avisos de la app." etiqueta="La de prueba, en tu pantalla bloqueada" esencial={suyo} />}
            </>
          ) : (
            <>
              <p class="peq secundario">Te llegan aunque tengas la app cerrada. Solo dicen {suyo ? 'qué' : 'quién'} y dónde («{coach ? 'Ana te ha escrito · En Pierna A' : suyo ? 'Hoy toca entrenar · Día 1' : 'Pelayo te ha respondido · En Pierna A'}»): nunca el texto de los mensajes ni datos de salud.</p>
              <button class="btn btn-primario" style="justify-self:start" onClick={activar} disabled={ocupado}><Icono n="campana" /> Activar en este {disp}</button>
            </>
          )) : estado === 'bloqueado' ? (
            <div class="pila-s">
              <p class="fila-icono peq secundario"><Icono n="campana" /><span>{textoEstado(coach, suyo).bloqueado}</span></p>
              <ol class="ntf-pasos">{PASOS_BLOQUEO().map(([ic, t], i) => <li key={i}><span class="ntf-paso-ico"><Icono n={ic} class="ntf-ico18" /></span><span>{t}</span></li>)}</ol>
            </div>
          ) : <p class="fila-icono peq secundario"><Icono n="campana" /><span>{textoEstado(coach, suyo)[estado]}</span></p>}
        </div>

        {!p ? <Cargando /> : (
          <>
            {grupos.map((g) => (
              <section key={g.k} class="pila-s ntf-grupo" style={colorGrupo(g.k)}>
                <h3 class="sub-seccion ntf-grupo-t"><span class="ntf-grupo-ico"><Icono n={g.icono} class="ntf-ico16" /></span>{g.nombre}</h3>
                {suyo && POR_QUE_GRUPO[g.k] && <p class="mini secundario exp-ntf-por">{POR_QUE_GRUPO[g.k]}</p>}
                <div class="panel"><ul class="lista">
                  {g.tipos.map(([t, nombre, ayuda]) => <FilaTipo key={t} t={t} nombre={nombre} ayuda={ayuda} valor={quiere(t)} alCambiar={(v) => alternar(t, v)} coach={nombreCoach} esencial={suyo} />)}
                </ul></div>
              </section>
            ))}

            {!coach && (quiere('sesion_hoy') || tarde) && (
              <section class="pila-s">
                <h3 class="sub-seccion">A qué hora</h3>
                <div class="panel"><ul class="lista">
                  {quiere('sesion_hoy') && (
                    <li class="panel-pad separa"><label for="nt-manana">Sesión de hoy, a las</label>
                      <Hora id="nt-manana" valor={p.hora_manana} min="05:00" max="12:00" alCambiar={(v) => guardar({ hora_manana: v })} /></li>
                  )}
                  {tarde && (
                    <li class="panel-pad separa"><label for="nt-tarde">{quiere('habitos') || (conNut && quiere('nutricion')) ? (conNut ? 'Hábitos y nutrición, a las' : 'Hábitos, a las') : 'Check-in, a las'}</label>
                      <Hora id="nt-tarde" valor={p.hora_tarde} min="12:00" max="23:30" alCambiar={(v) => guardar({ hora_tarde: v })} /></li>
                  )}
                  {quiere('checkin') && (
                    <li class="panel-pad separa"><label for="nt-dia">Check-in, el</label>
                      <select id="nt-dia" class="selector entrada-hora" value={p.dia_checkin} onChange={(e) => guardar({ dia_checkin: Number(e.currentTarget.value) })}>
                        {DIAS_CHECKIN.map(([d, n]) => <option key={d} value={d}>{n}</option>)}
                      </select></li>
                  )}
                </ul></div>
                <p class="mini terciario">Solo si aún te falta algo. Llegan a la hora que elijas (el «no molestar» no los retrasa).</p>
              </section>
            )}

            {!coach && alarma?.puede && quiere('descanso') && (
              <section class="pila-s">
                <h3 class="sub-seccion h-con-ilu"><Imagen id="descanso-concentracion" clase="ico-ilu" tamanos="44px" />Descanso</h3>
                {/* (belleza 91-92, 12/12/2026) encendida, el panel se enciende en ámbar y sale un dibujo de la alarma en la pantalla
                    bloqueada (sin textos: la campana, la barra del descanso y el botón de pararla) */}
                <div class={`panel bna-panel${alarma.encendida ? ' bna-on' : ''}`}><ul class="lista">
                  <Interruptor id="nt-alarma" texto="El final del descanso, como una alarma" ayuda="Suena aunque tengas el iPhone en silencio. La paras desde la pantalla." valor={alarma.encendida} alCambiar={cambiarAlarma} />
                  {alarma.encendida && (
                    <li class="panel-pad bna-muestra" aria-hidden="true">
                      <span class="bna-pantalla"><span class="bna-campana"><Icono n="campana" class="bna-campana-i" /></span><span class="bna-lineas"><i class="bna-l" /><i class="bna-l bna-l2" /></span><span class="bna-parar" /></span>
                    </li>
                  )}
                </ul></div>
              </section>
            )}

            {!coach && atleta && conNut && quiere('nutricion') && <AvisosComida atleta={atleta} />}

            {/* (mensajes con la app oficial, F29 y F5) el número del icono y lo que enseña el aviso de un mensaje */}
            <AvisosMensajes coach={coach || suyo} />

            <section class="pila-s">
              <h3 class="sub-seccion">No molestar</h3>
              <div class="panel"><ul class="lista">
                <Interruptor id="nt-silencio" texto="De noche, sin notificaciones" ayuda="Lo que pase a esas horas te llega al acabar" valor={!!p.silencio_desde}
                  alCambiar={(v) => guardar(v ? { silencio_desde: '22:30', silencio_hasta: '08:00' } : { silencio_desde: null, silencio_hasta: null })} />
                {p.silencio_desde && (
                  <>
                    <li class="panel-pad"><EsferaSilencio desde={p.silencio_desde} hasta={p.silencio_hasta} manana={!coach && quiere('sesion_hoy') ? p.hora_manana : null} tarde={!coach && tarde ? p.hora_tarde : null}
                      alCambiar={(cual, v) => guardar(cual === 'desde' ? { silencio_desde: v } : { silencio_hasta: v })} /></li>
                    <li class="panel-pad separa"><label for="nt-desde">Desde las</label><Hora id="nt-desde" valor={p.silencio_desde} alCambiar={(v) => guardar({ silencio_desde: v })} /></li>
                    <li class="panel-pad separa"><label for="nt-hasta">Hasta las</label><Hora id="nt-hasta" valor={p.silencio_hasta} alCambiar={(v) => guardar({ silencio_hasta: v })} /></li>
                  </>
                )}
              </ul></div>
            </section>

            {conEmail() && (
              <section class="pila-s">
                <h3 class="sub-seccion">Por email</h3>
                <div class="panel"><ul class="lista">
                  <Interruptor id="nt-email" texto="Si no las tengo activadas en ningún móvil" ayuda="Como mucho un email por hora, con todo lo pendiente" valor={p.email} alCambiar={(v) => guardar({ email: v })} />
                </ul></div>
              </section>
            )}
          </>
        )}

        {moviles.length > 0 && (
          <section class="pila-s">
            <h3 class="sub-seccion">Dónde están activadas</h3>
            <div class="panel"><ul class="lista">
              {moviles.map((s) => (
                <li key={s.id} class="panel-pad separa ntf-movil" data-este={s.endpoint === esta ? '' : undefined}>
                  <span class="ntf-movil-ico"><Icono n="movil" class="ntf-ico18" /></span>
                  <div class="ntf-movil-txt"><div>{s.endpoint === esta ? <strong>Este {disp === 'iPhone' ? 'iPhone' : disp}</strong> : (s.dispositivo || 'Navegador')}{s.endpoint === esta && s.dispositivo && <span class="peq terciario"> · {s.dispositivo}</span>}</div>
                    <div class="peq terciario">{s.fallos > 0 ? 'Da error al enviar: si no te llegan, desactívalas y vuelve a activarlas' : s.usada_en ? `Última: ${momentoNotificacion(s.usada_en)}` : `Desde ${momentoNotificacion(s.creada_en)}`}</div></div>
                  {s.endpoint === esta
                    ? <button class="btn btn-peq ntf-movil-btn" onClick={desactivar} disabled={ocupado}>Desactivar</button>
                    : <button class="btn btn-peq ntf-movil-btn" onClick={() => quitar(s)}>Quitar</button>}
                </li>
              ))}
            </ul></div>
          </section>
        )}

        <section class="pila-s">
          <h3 class="sub-seccion">Las últimas</h3>
          {ultimas.cargando && !ultimas.datos ? <Cargando /> : (ultimas.datos || []).length ? (
            <div class="panel"><ul class="lista lista-notificaciones">
              {ultimas.datos.map((n) => (
                <li key={n.id} class="panel-pad ntf-ultima">
                  <span class="ntf-aviso-ico" style={colorGrupo(grupoDeTipo(n.tipo))}><Icono n={ICONO_GRUPO[grupoDeTipo(n.tipo)] || 'campana'} class="ntf-ico16" /></span>
                  <span class="ntf-aviso-txt"><strong class="peq">{n.titulo}</strong>{n.cuerpo && <span class="peq secundario">{n.cuerpo}</span>}</span>
                  <span class="mini terciario">{momentoNotificacion(n.enviada_en || n.enviar_desde || n.creado_en)}</span>
                </li>
              ))}
            </ul></div>
          ) : <p class="peq terciario">Aún no te ha llegado ninguna.</p>}
          <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setTusAvisos(true)}><Icono n="historial" /> Ver los de los últimos 30 días</button>
        </section>
        {tusAvisos && <HojaTusAvisos coach={coach} alCerrar={() => setTusAvisos(false)} alIr={() => { setTusAvisos(false); alCerrar(); }} />}
      </div>
    </Hoja>
  );
}

// (mensajes con la app oficial) «Mensajes»: el número del icono solo con lo que te han escrito (donde la app puede poner un número
// en su icono) y, en la app de iPhone desde la 1.0.9, «Ver el mensaje en el aviso» (apagado de serie: lo descarga el propio
// iPhone al llegar el aviso; no pasa por Apple). Los dos son de este móvil.
// (1.0.10, F9) Al atleta, en la app de iPhone: lo de los mensajes importantes de su coach y cómo quitarlo (es de iOS)
function AvisosMensajes({ coach = false }) {
  const [a, setA] = useState(leerAjustes);
  const F = esApp() ? pluginNativo('FbeApp') : null;
  const conNumero = esApp() || (typeof navigator !== 'undefined' && 'setAppBadge' in navigator);
  const conContenido = !!F?.avisoContenido;
  const [contenido, setContenido] = useState(null);
  useEffect(() => { if (conContenido) Promise.resolve(F.avisoContenido()).then((r) => setContenido(!!r?.si)).catch(() => {}); }, [conContenido]);
  const conImportante = !coach && esApp() && !esAppAndroid();
  // (iPhone 1.0.10, F14) los mensajes en el buscador del iPhone (apagado de serie; ui/buscador-mensajes.js)
  const { api } = useApp();
  const uid = api?.uid?.() || null;
  const conBuscador = esApp() && !esAppAndroid() && typeof F?.indexarMensajes === 'function';
  const [buscador, setBuscador] = useState(null);
  useEffect(() => { if (conBuscador) import('./buscador-mensajes.js').then((b) => setBuscador(b.buscadorMensajesActivo(uid))).catch(() => {}); }, [conBuscador, uid]);
  // (iPhone 1.0.10, F27) los mensajes en el Apple Watch (el atleta; apagado de serie; ui/reloj-mensajes.js)
  const conReloj = !coach && esApp() && !esAppAndroid() && typeof pluginNativo('FbeWidgets')?.relojMensajes === 'function';
  const [reloj, setReloj] = useState(null);
  useEffect(() => { if (conReloj) import('./reloj-mensajes.js').then((r) => setReloj(r.relojMensajesActivo(uid))).catch(() => {}); }, [conReloj, uid]);
  if (!conNumero && !conContenido && !conImportante && !conBuscador && !conReloj) return null;
  const cambiar = (k, v) => { const n = { ...leerAjustes(), [k]: v }; guardarAjustes(n); setA(n); try { window.dispatchEvent(new Event('fbe-cambio')); } catch { /* */ } };
  return (
    <section class="pila-s">
      <h3 class="sub-seccion">Mensajes</h3>
      <div class="panel"><ul class="lista">
        {conNumero && <Interruptor id="nt-insignia-mensajes" texto="El número del icono, solo con mensajes" ayuda="Cuenta solo lo que te han escrito, no lo demás que tengas pendiente." valor={!!a.insigniaMensajes} alCambiar={(v) => cambiar('insigniaMensajes', v)} />}
        {conContenido && contenido != null && (
          <Interruptor id="nt-ver-mensaje" texto="Ver el mensaje en el aviso" ayuda="Tu iPhone descarga el texto, la foto o la nota de voz al llegar el aviso (no pasa por Apple). Con la pantalla bloqueada, como digas en Ajustes del iPhone."
            valor={contenido} alCambiar={(v) => { setContenido(v); Promise.resolve(F.ponerAvisoContenido?.({ si: v })).catch(() => setContenido(!v)); }} />
        )}
        {conBuscador && buscador != null && (
          <Interruptor id="nt-buscador-mensajes" texto="Mensajes en el buscador del iPhone" ayuda="Encuentra lo que os habéis escrito desde el buscador del iPhone. Se guarda solo en este iPhone, de los chats que abras; al quitarlo, se borra."
            valor={buscador} alCambiar={(v) => { setBuscador(v); import('./buscador-mensajes.js').then((b) => b.ponerBuscadorMensajes(uid, v)).then((ok) => { if (!ok) setBuscador(!v); }).catch(() => setBuscador(!v)); }} />
        )}
        {conReloj && reloj != null && (
          <Interruptor id="nt-reloj-mensajes" texto="Mensajes en el Apple Watch" ayuda="Lee los últimos mensajes de tu chat y contesta desde el reloj. Se guardan solo en tu reloj; al quitarlo, se borran."
            valor={reloj} alCambiar={(v) => { setReloj(v); import('./reloj-mensajes.js').then((r) => r.ponerRelojMensajes(uid, v)).then((ok) => { if (!ok) setReloj(!v); }).catch(() => setReloj(!v)); }} />
        )}
      </ul></div>
      {conImportante && <p class="mini secundario">Si tu coach marca un mensaje como importante, su aviso te llega aunque tengas puesto un modo Concentración. Si no lo quieres, quítalo en Ajustes del iPhone → Notificaciones → FBE Equipo.</p>}
    </section>
  );
}
