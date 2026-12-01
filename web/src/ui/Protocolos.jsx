// Protocolos FBE (1/12/2026): las seis secciones, cada protocolo con lo que hay que saber (cómo hacerlo, por qué funciona,
// sus preguntas, cuándo consultar antes y sus fuentes) y lo suyo: activarlo con su recordatorio, marcarlo hoy y ver su
// semana (migración 115; logica/protocolos.js el catálogo, datos/api-protocolos.js los botones). Lo activa el atleta: el
// coach lo ve en su ficha. Se carga aparte y su lista de imágenes viaja con ella (datos/imagenes-trozos.json).
// (mejoras, 2/12/2026) 50 de belleza (protocolos.css, bloque «MEJORAS») y 20 de funcionamiento (F1-F20 en el código):
// racha, sus 5 semanas, marcar un día de la semana, deshacer al quitar, cambiar uno por otro al llegar a 3, el próximo
// recordatorio, si no le van a llegar, índice, abrir todas las preguntas, el siguiente, «atrás», horas a mano, compartir,
// su semana entre todos, celebrar al acabar, «Nuevo» y por dónde empezar. Sin migración.
import { useState, useEffect, useRef } from 'preact/hooks';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import { anadirImagenes } from '../logica/imagenes.js';
import { fechaMadrid, partesMadrid } from '../logica/fechas.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { useApp, useCarga, CabeceraGrande, Icono, Hoja, useUnaVez } from './comunes.jsx';
import { useProtocolos } from './TarjetaProtocolos.jsx';
import { tomarProtocolo } from './protocolos-ir.js';
import { useAtras } from './atras.js';
import { vibrar } from './hapticos.js';
import { activarProtocolo, quitarProtocolo, marcarProtocolo } from '../datos/api-protocolos.js';
import { SECCIONES_PROTOCOLOS, IMG_PORTADA, IMG_PRONTO, IMG_MARCO, SELLOS, MAX_ACTIVOS, protocolosDe, protocoloPorId, resumenSeccion, estadoProtocolo,
  activosDe, conHecho, horaRecordatorio, horaDePregunta, textoRecordatorio, avisoDeHoy, solMadrid, rachaProtocolo, historialProtocolo, sePuedeMarcar,
  proximoAviso, textoProximo, atajosHora, textoCompartir, resumenSemana, siguienteProtocolo, primerProtocolo, protocolosVistos, apuntarVisto,
  avisoRecordatorios, llenoDe } from '../logica/protocolos.js';

anadirImagenes(LISTA_TROZOS);

const arriba = () => window.scrollTo?.(0, 0);
const DIA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaSemana = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const letraDia = (iso) => DIA[diaSemana(iso)];
const ICONO_SECCION = { sueno: 'sueno', luz: 'sol', estres: 'enfoque', movimiento: 'movilidad', alimentacion: 'nutricion', motivacion: 'diana' };
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
// (V34) de qué sitio es cada enlace para escuchar (su color)
const plataforma = (url) => (/spotify\./.test(url) ? 'spotify' : /youtube\.|youtu\.be/.test(url) ? 'youtube' : /ivoox\./.test(url) ? 'ivoox' : 'otra');
const rachaTexto = (n) => `${n} días seguidos`;
const dias = (n) => (n === 1 ? 'día' : 'días');
const COLOR_PLATAFORMA = { spotify: 'ok', youtube: 'alerta', ivoox: 'aviso', otra: 'morado' };
// (mejoras) el tamaño y el color de cada icono, en el propio icono: así no hacen falta reglas que choquen con las de otros sitios
const ico = (t, c = null, mas = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}), ...mas });


export function Protocolos() {
  const datos = useProtocolos();
  const [vista, setVista] = useState(() => { const id = tomarProtocolo(); const p = id && protocoloPorId(id); return p ? { seccion: p.seccion, protocolo: p.id } : { seccion: null, protocolo: null }; });
  const ir = (v) => { setVista(v); arriba(); };
  const sec = SECCIONES_PROTOCOLOS.find((s) => s.id === vista.seccion) || null;
  const p = vista.protocolo ? protocoloPorId(vista.protocolo) : null;
  // (F11) «atrás» (el gesto o el botón del móvil): de la ficha a su sección y de la sección a todas
  useAtras(!!sec, () => ir(p ? { seccion: p.seccion, protocolo: null } : { seccion: null, protocolo: null }), 2);
  const activos = activosDe(datos.datos);
  const hoy = fechaMadrid();
  const vistos = protocolosVistos();
  const semana = resumenSemana(datos.datos, hoy);
  const empieza = !activos.length && datos.datos ? primerProtocolo() : null;
  return (
    <div class="contenido prot-pantalla">
      <CabeceraGrande>
        <div class="titulo">
          <h1>{p ? p.titulo : sec ? sec.titulo : 'Protocolos'}</h1>
          <div class="sub">{p ? sec?.titulo : sec ? sec.frase : 'Hábitos con evidencia para dormir, recuperarte y rendir mejor'}</div>
        </div>
      </CabeceraGrande>
      {p ? <Ficha key={p.id} p={p} datos={datos} alVolver={() => ir({ seccion: p.seccion, protocolo: null })} alIr={(id) => ir({ seccion: protocoloPorId(id).seccion, protocolo: id })} />
        : sec ? <Seccion sec={sec} datos={datos} vistos={vistos} alAbrir={(id) => ir({ seccion: sec.id, protocolo: id })} alVolver={() => ir({ seccion: null, protocolo: null })} /> : (
          <div class="pila">
            <figure class="prot-portada prot-portada-inicio"><Imagen id={IMG_PORTADA} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
            <p class="secundario prot-intro"><Icono n="escudo" style={ico(20, 'morado', { marginTop: 'var(--esp-2)' })} /><span>Cada protocolo, revisado con los estudios: qué tiene base, cómo aplicarlo y cuándo te lo recuerda la app.</span></p>
            {/* (F20) Si aún no tiene ninguno: por dónde empezar */}
            {empieza && (
              <button type="button" class="prot-empieza" data-protocolo={empieza.id} onClick={() => ir({ seccion: empieza.seccion, protocolo: empieza.id })}>
                {hayImagen(empieza.img) && <span class="prot-empieza-img"><Imagen id={empieza.img} clase="prot-img" tamanos="96px" /></span>}
                <span class="pila-xs"><span class="mini prot-empieza-et">Por dónde empezar</span><strong>{empieza.titulo}</strong><span class="mini secundario">{empieza.corto}</span></span>
                <Icono n="derecha" style={ico(18, 'morado')} />
              </button>
            )}
            {activos.length > 0 && (
              <section class="panel panel-pad pila-s prot-activos" aria-label="Los que tienes activados">
                <div class="prot-activos-cab">
                  {/* (F14) su semana entre todos, en un anillo */}
                  <Anillo hechos={semana.hechos} posibles={semana.posibles} />
                  <span class="pila-xs"><strong>Los que tienes activados</strong>
                    <span class="mini secundario">{activos.length} de {MAX_ACTIVOS} · esta semana, {semana.hechos} de {semana.posibles} {dias(semana.posibles)}</span></span>
                </div>
                <ul class="prot-lista">
                  {activos.map(({ protocolo: x }) => {
                    const st = estadoProtocolo(datos.datos, x.id, hoy);
                    const racha = rachaProtocolo(datos.datos, x.id, hoy);
                    return (
                      <li key={x.id}><button type="button" class="prot-fila prot-fila-activa" data-hecho-hoy={st.hoy ? '' : undefined} onClick={() => ir({ seccion: x.seccion, protocolo: x.id })}>
                        <span class="prot-fila-ico" aria-hidden="true" data-ok={st.hoy ? '' : undefined}><Icono n={ICONO_SECCION[x.seccion] || 'sol'} style={ico(20, st.hoy ? 'ok' : 'morado')} /></span>
                        <span class="pila-xs"><strong>{x.titulo}</strong>
                          <span class="mini terciario">{st.hechos7} de 7 días esta semana{racha >= 2 ? ` · ${rachaTexto(racha)}` : ''}</span>
                          <span class="prot-puntos" aria-hidden="true">{st.semana.map((d) => <i key={d.fecha} data-hecho={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} />)}</span></span>
                        <Icono n="derecha" />
                      </button></li>
                    );
                  })}
                </ul>
              </section>
            )}
            <ul class="prot-secciones" aria-label="Secciones">
              {SECCIONES_PROTOCOLOS.map((s, i) => {
                const lista = protocolosDe(s.id);
                const n = lista.length;
                const nuevos = lista.filter((x) => !vistos.has(x.id)).length;
                return (
                  <li key={s.id} style={`--i:${i}`}>
                    <button type="button" class="prot-tarjeta" data-seccion={s.id} data-vacia={n ? undefined : ''} onClick={() => ir({ seccion: s.id, protocolo: null })}>
                      <span class="prot-tarjeta-img"><Imagen id={s.img} clase="prot-img" tamanos="(min-width: 720px) 300px, 44vw" />
                        <span class={`chip ${n ? 'morado' : ''} prot-insignia`} data-vacia={n ? undefined : ''}>{resumenSeccion(s.id)}</span>
                        {nuevos > 0 && <span class="prot-nuevo" aria-label={nuevos === 1 ? '1 nuevo' : `${nuevos} nuevos`}>Nuevo</span>}</span>
                      <span class="prot-tarjeta-txt">
                        <strong><Icono n={ICONO_SECCION[s.id] || 'sol'} style={ico(16, 'morado')} /> {s.titulo}</strong>
                        <span class="mini terciario">{s.frase}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
    </div>
  );
}

// (F14, V9) El anillo de la semana: los días marcados de los posibles
function Anillo({ hechos, posibles }) {
  const f = posibles ? Math.min(1, hechos / posibles) : 0;
  return (
    <span class="prot-anillo" role="img" aria-label={`Esta semana, ${hechos} de ${posibles} ${dias(posibles)}`} style={`--f:${f}`} data-lleno={posibles && hechos >= posibles ? '' : undefined}>
      <svg class="prot-anillo-svg" viewBox="0 0 36 36" aria-hidden="true"><circle class="prot-anillo-fondo" cx="18" cy="18" r="15.5" /><circle class="prot-anillo-valor" cx="18" cy="18" r="15.5" pathLength="100" /></svg>
      <span class="prot-num">{posibles ? Math.round(f * 100) : 0}<small class="prot-pct">%</small></span>
    </span>
  );
}

function Seccion({ sec, datos, vistos, alAbrir, alVolver }) {
  const lista = protocolosDe(sec.id);
  const hoy = fechaMadrid();
  return (
    <div class="pila">
      <button type="button" class="btn-texto prot-volver" onClick={alVolver}><Icono n="atras" style={ico(16)} /> Todos los protocolos</button>
      <figure class="prot-portada"><Imagen id={sec.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
      {lista.length ? (
        <ul class="prot-lista prot-lista-larga">
          {lista.map((p, i) => {
            const st = estadoProtocolo(datos.datos, p.id, hoy);
            const racha = rachaProtocolo(datos.datos, p.id, hoy);
            return (
              <li key={p.id} style={`--i:${i}`}>
                <button type="button" class="prot-tarjeta prot-tarjeta-larga" data-protocolo={p.id} data-activo={st.activo ? '' : undefined} onClick={() => alAbrir(p.id)}>
                  {hayImagen(p.img) && <span class="prot-tarjeta-img"><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" />
                    {!vistos.has(p.id) && <span class="prot-nuevo">Nuevo</span>}</span>}
                  <span class="prot-tarjeta-txt">
                    <strong>{p.titulo}</strong>
                    <span class="mini secundario">{p.frase}</span>
                    <span class="prot-chips">
                      <span class={`chip ${SELLOS[p.sello][1]} prot-chip prot-chip-sello`}><Icono n={ICONO_SELLO[p.sello]} style={ico(14)} /> {SELLOS[p.sello][0]}</span>
                      {st.activo && <span class="chip ok prot-chip prot-chip-activo"><Icono n="hecho" style={ico(14)} /> Activado</span>}
                      {st.activo && racha >= 2 && <span class="chip prot-chip prot-chip-racha"><Icono n="llama" style={ico(14, 'oro')} /> {rachaTexto(racha)}</span>}
                    </span>
                    {st.activo && st.aviso && <span class="mini terciario prot-tarjeta-aviso"><Icono n="reloj" style={ico(14)} /> {textoRecordatorio(st.aviso, p)}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div class="panel prot-pronto">
          <span class="prot-pronto-img"><Imagen id={IMG_PRONTO} clase="prot-img" tamanos="(min-width: 720px) 420px, 80vw" /></span>
          <p class="prot-pronto-titulo"><strong>Pronto</strong></p>
          <p class="secundario">Aquí irán los protocolos de esta sección, revisados con la evidencia y listos para activar.</p>
        </div>
      )}
    </div>
  );
}

// (F8) Las partes de la ficha, para saltar
const PARTES = [['prot-como', 'Cómo hacerlo'], ['prot-porque', 'Por qué'], ['prot-preguntas', 'Preguntas'], ['prot-escuchar', 'Para escuchar'], ['prot-fuentes-t', 'Fuentes']];
const saltar = (id) => { const el = document.getElementById(id); if (!el) return; el.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.focus?.({ preventScroll: true }); };

function Ficha({ p, datos, alVolver, alIr }) {
  const { backend, aviso, atleta, api } = useApp();
  const [hoja, setHoja] = useState(null);   // 'activar' | 'cambiar' | { cambiarPor }
  const [ocupado, una] = useUnaVez();
  const [todas, setTodas] = useState(false);
  const dudas = useRef(null);
  const hoy = fechaMadrid();
  const ahora = partesMadrid().hora;
  const st = estadoProtocolo(datos.datos, p.id, hoy);
  const fila = (datos.datos?.protocolos || []).find((x) => x.protocolo === p.id && x.activo !== false) || null;
  const racha = rachaProtocolo(datos.datos, p.id, hoy);
  const hist = historialProtocolo(datos.datos, p.id, hoy);
  const proximo = proximoAviso(st, p, hoy, ahora);
  const lleno = llenoDe(datos.datos, p.id);
  const sig = siguienteProtocolo(p);
  // (sin la 115, cargando o sin conexión no hay nada que enseñar de lo suyo: solo la ficha)
  const conDatos = datos.datos != null;
  const baja = atleta?.estado === 'baja';
  // (F7) ¿le van a llegar los recordatorios? (los avisos de protocolos encendidos y las notificaciones sin bloquear)
  const conAviso = st.activo && !!st.aviso;
  const prefs = useCarga(() => (conAviso && api?.preferenciasNotificaciones ? api.preferenciasNotificaciones().catch(() => null) : Promise.resolve(null)), [conAviso]);
  const problema = conAviso ? avisoRecordatorios({ prefs: prefs.datos, permiso: typeof window !== 'undefined' ? window.Notification?.permission : 'default' }) : null;
  // (F19) abierto: ya no es «Nuevo»
  useEffect(() => { apuntarVisto(p.id); }, [p.id]);
  // (F3, F15) marcar hoy u otro día de la semana, con su toque
  const marcarDia = (fecha, hecho) => {
    vibrar(hecho ? 'hecho' : 'elegir', { sonido: false });
    return datos.alMomento((x) => conHecho(x, p.id, fecha, hecho), () => marcarProtocolo(backend, p.id, hecho, fecha)).catch((e) => aviso(e.message, 'error'));
  };
  const marcar = () => marcarDia(hoy, !st.hoy);
  // (F4) quitar, con «Deshacer» (vuelve a activarlo con su mismo recordatorio)
  const quitar = () => una(async () => {
    const antes = st.aviso;
    try {
      await quitarProtocolo(backend, p.id); await datos.recargar(true);
      aviso('Quitado: ya no te lo recordamos', 'ok', { texto: 'Deshacer', fn: async () => { try { await activarProtocolo(backend, p, antes); await datos.recargar(true); aviso('Vuelve a estar activado'); } catch (e) { aviso(e.message, 'error'); } } });
    } catch (e) { aviso(e.message, 'error'); }
  });
  // (F7) encender otra vez los avisos de protocolos, desde aquí
  const encender = () => una(async () => {
    try { await api.guardarPreferenciasNotificaciones({ ...prefs.datos, desactivados: (prefs.datos?.desactivados || []).filter((t) => t !== 'protocolos') }); await prefs.recargar(true); aviso('Recordatorios de protocolos encendidos'); } catch (e) { aviso(e.message, 'error'); }
  });
  // (F13) compartirlo: el menú del móvil o, si no hay, copiado
  const compartir = async () => {
    const texto = textoCompartir(p);
    try {
      if (navigator.share) { await navigator.share({ title: p.titulo, text: texto }); return; }
      await navigator.clipboard.writeText(texto); aviso('Copiado: pégalo donde quieras');
    } catch (e) { if (e?.name !== 'AbortError') aviso('No se ha podido compartir', 'error'); }
  };
  // (F9) abrir o cerrar todas las preguntas
  const abrirTodas = () => { const v = !todas; dudas.current?.querySelectorAll('details').forEach((d) => { d.open = v; }); setTodas(v); };
  const [nombre, tono] = SELLOS[p.sello];
  const ap = p.apoyo || {};
  const partes = PARTES.filter(([id]) => id !== 'prot-escuchar' || p.escuchar?.length);
  return (
    <div class="pila prot-ficha">
      <div class="prot-ficha-barra">
        <button type="button" class="btn-texto prot-volver" onClick={alVolver}><Icono n="atras" style={ico(16)} /> Volver</button>
        <button type="button" class="btn-texto peq prot-compartir" onClick={compartir}><Icono n="compartir" style={ico(16)} /> Compartir</button>
      </div>
      {hayImagen(p.img) && <figure class="prot-portada prot-portada-ficha"><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>}
      <p class="prot-entrada">{p.frase}</p>
      <p class="prot-sello"><span class={`chip ${tono} prot-chip`}><Icono n={ICONO_SELLO[p.sello]} style={ico(14)} /> {nombre}</span><span class="mini terciario">{p.selloPor}</span></p>
      <nav class="prot-indice" aria-label="En esta ficha">
        {partes.map(([id, t]) => <button key={id} type="button" class="prot-indice-b" onClick={() => saltar(id)}>{t}</button>)}
      </nav>
      {conDatos && !baja && (
        <section class="panel panel-pad pila-s prot-estado" aria-label="Lo tuyo" data-activo={st.activo ? '' : undefined}>
          {st.activo ? (
            <>
              <div class="prot-estado-cab">
                <span class="prot-estado-ico" aria-hidden="true"><Icono n="hecho" style={ico(20)} /></span>
                <div class="pila-xs"><strong>Lo tienes activado</strong><span class="peq secundario">{textoRecordatorio(st.aviso, p)}</span></div>
                {racha >= 2 && <span class="chip prot-chip prot-chip-racha"><Icono n="llama" style={ico(14, 'oro')} /> {rachaTexto(racha)}</span>}
              </div>
              {proximo && <p class="mini secundario prot-proximo"><Icono n="campana" style={ico(14, 'morado')} /> {textoProximo(proximo)}</p>}
              {problema && (
                <div class="prot-problema" role="note">
                  <Icono n="alerta" style={ico(18, 'aviso')} />
                  {problema === 'apagados'
                    ? <><p class="peq">Tienes apagados los avisos de protocolos: no te va a llegar el recordatorio.</p><button type="button" class="btn btn-peq prot-problema-b" disabled={ocupado} onClick={encender}>Encenderlos</button></>
                    : <p class="peq">Las notificaciones están bloqueadas en este móvil: actívalas en sus ajustes para que te llegue el recordatorio.</p>}
                </div>
              )}
              {/* (F3) cada día de la semana: tócalo para marcarlo o desmarcarlo */}
              <div class="prot-dias" role="group" aria-label={`Esta semana: ${st.hechos7} de 7 días. Toca un día para marcarlo o desmarcarlo`} data-llena={st.hechos7 === 7 ? '' : undefined}>
                {st.semana.map((d) => {
                  const puede = sePuedeMarcar(d.fecha, hoy, fila?.desde);
                  const etiqueta = `${d.fecha === hoy ? 'Hoy' : DIA_LARGO[diaSemana(d.fecha)]} ${Number(d.fecha.slice(8))}: ${d.hecho ? 'hecho' : 'sin hacer'}`;
                  return (
                    <button key={d.fecha} type="button" class="prot-dia" data-marcado={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined}
                      data-llena={st.hechos7 === 7 ? '' : undefined} aria-pressed={d.hecho ? 'true' : 'false'} aria-label={etiqueta} disabled={!puede} onClick={() => marcarDia(d.fecha, !d.hecho)}>{letraDia(d.fecha)}</button>
                  );
                })}
              </div>
              <button type="button" class={`btn ${st.hoy ? '' : 'btn-primario'} prot-hecho`} aria-pressed={st.hoy ? 'true' : 'false'} onClick={marcar}>
                <Icono n="hecho" /> {st.hoy ? 'Hecho hoy' : 'Marcar hecho hoy'}
              </button>
              {/* (F2) sus últimas 5 semanas */}
              <div class="prot-mapa" role="img" aria-label={`Tus últimas 5 semanas: ${hist.hechos} de ${hist.posibles} ${dias(hist.posibles)}`}>
                <div class="prot-mapa-cab"><span class="mini secundario">Tus últimas 5 semanas</span><span class="mini prot-num">{hist.hechos} de {hist.posibles} {dias(hist.posibles)}</span></div>
                <div class="prot-mapa-rejilla" aria-hidden="true">
                  {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l, i) => <span key={`l${i}`} class="prot-mapa-letra">{l}</span>)}
                  {hist.semanas.flat().map((d) => <span key={d.fecha} class="prot-mapa-dia" data-hecho={d.hecho ? '' : undefined} data-fuera={d.futuro || d.antes ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} />)}
                </div>
              </div>
              <div class="prot-acciones">
                <button type="button" class="btn-texto peq" onClick={() => setHoja('activar')}>Cambiar el recordatorio</button>
                <button type="button" class="btn-texto peq" disabled={ocupado} onClick={quitar}>Quitar</button>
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
            </>
          )}
        </section>
      )}
      <section class="pila-s prot-parte">
        <h2 class="etq prot-h" id="prot-como" tabIndex={-1}><Icono n="pasos" style={ico(16, 'morado')} /> Cómo hacerlo</h2>
        <ol class="prot-pasos">{p.pasos.map((x, i) => (
          <li key={i}>
            {x}
            {ap.tira?.paso === i && (
              <ul class="prot-cielo" aria-label={ap.tira.etiqueta || 'Cuánto rato, según el cielo'}>
                {ap.tira.imagenes.map(([img, cielo, rato]) => (
                  <li key={img}><Imagen id={img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /><span class="prot-cielo-txt"><span class="mini secundario">{cielo}</span><strong>{rato}</strong></span></li>
                ))}
              </ul>
            )}
            {ap.pasos?.[i] && <Apoyo id={ap.pasos[i]} />}
          </li>
        ))}</ol>
      </section>
      <section class="pila-s prot-parte prot-parte-porque">
        <h2 class="etq prot-h" id="prot-porque" tabIndex={-1}><Icono n="enfoque" style={ico(16, 'morado')} /> Por qué funciona</h2>
        {ap.porque?.[0] && <Apoyo id={ap.porque[0]} />}
        <p class="prot-porque">{p.porque}</p>
        {ap.porque?.[1] && <Apoyo id={ap.porque[1]} />}
      </section>
      <section class="pila-s prot-parte">
        <div class="prot-parte-cab">
          <h2 class="etq prot-h" id="prot-preguntas" tabIndex={-1}><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
          <button type="button" class="btn-texto peq prot-todas" onClick={abrirTodas} aria-expanded={todas ? 'true' : 'false'}>{todas ? 'Cerrar todas' : 'Abrir todas'}</button>
        </div>
        <div class="prot-dudas" ref={dudas}>{p.preguntas.map(([q, r], i) => <details key={q} class="prot-duda"><summary>{q}</summary>{ap.preguntas?.[i] && <Apoyo id={ap.preguntas[i]} />}<p class="secundario">{r}</p></details>)}</div>
      </section>
      <div class="prot-consulta" role="note"><span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span><p>{p.consulta}</p></div>
      {p.escuchar?.length > 0 && (
        <section class="pila-s prot-parte">
          <h2 class="etq prot-h" id="prot-escuchar" tabIndex={-1}><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar mientras entrenas</h2>
          <ul class="prot-lista prot-escuchar">
            {p.escuchar.map(([t, de, url, tipo]) => (
              <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma={plataforma(url)}>
                <span class="prot-escucha-ico" aria-hidden="true" data-p={plataforma(url)}><Icono n={tipo === 'video' ? 'video' : 'play'} style={ico(18, COLOR_PLATAFORMA[plataforma(url)])} /></span>
                <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span></span><Icono n="enlace" />
              </a></li>
            ))}
          </ul>
          <p class="mini terciario">Se abren fuera de la app.</p>
        </section>
      )}
      <section class="pila-s prot-parte">
        <h2 class="etq prot-h" id="prot-fuentes-t" tabIndex={-1}><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <ol class="prot-fuentes">
          {p.fuentes.map(([cita, que, doi]) => <li key={doi}><a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>)}
        </ol>
      </section>
      {/* (F10) el siguiente de su sección */}
      {sig && (
        <button type="button" class="prot-siguiente" data-protocolo={sig.id} onClick={() => alIr(sig.id)}>
          {hayImagen(sig.img) && <span class="prot-siguiente-img"><Imagen id={sig.img} clase="prot-img" tamanos="120px" /></span>}
          <span class="pila-xs"><span class="mini terciario">Siguiente</span><strong>{sig.titulo}</strong></span>
          <Icono n="derecha" style={ico(18, 'morado')} />
        </button>
      )}
      {hoja === 'cambiar' && <HojaCambiar p={p} activos={lleno || []} alCerrar={() => setHoja(null)} alElegir={(x) => setHoja({ cambiarPor: x })} />}
      {(hoja === 'activar' || hoja?.cambiarPor) && <HojaActivar p={p} actual={st.activo ? st.aviso : undefined} cambiarPor={hoja?.cambiarPor || null}
        avisoCambiado={hoja?.cambiarPor ? estadoProtocolo(datos.datos, hoja.cambiarPor.id, hoy).aviso : null} alCerrar={() => setHoja(null)}
        alHecho={async (txt) => { setHoja(null); await datos.recargar(true); aviso(txt); }} />}
    </div>
  );
}

// Una ilustración de apoyo dentro de la ficha (decorativa: lo que explica lo dice el texto de al lado). Sin la imagen (o con
// ahorro de datos), nada: ni el hueco
// Con una lista de [imagen, texto], una pareja de cuadradas con su texto debajo (la mañana y la tarde)
function Apoyo({ id }) {
  if (Array.isArray(id)) {
    const l = id.filter(([i]) => hayImagen(i));
    return l.length ? <ul class="prot-cielo prot-par">{l.map(([i, t]) => <li key={i}><Imagen id={i} clase="prot-img" tamanos="(min-width: 720px) 300px, 45vw" /><span class="prot-cielo-txt"><strong>{t}</strong></span></li>)}</ul> : null;
  }
  return hayImagen(id) ? <figure class="prot-apoyo"><Imagen id={id} clase="prot-img" tamanos="(min-width: 720px) 640px, 92vw" /></figure> : null;
}

// (F5) Ya tiene 3: cuál cambia por este
function HojaCambiar({ p, activos, alCerrar, alElegir }) {
  return (
    <Hoja titulo={`Cambiar uno por «${p.titulo}»`} alCerrar={alCerrar}>
      <div class="pila">
        <p class="peq secundario">Elige cuál quitas. Lo que llevas marcado se queda guardado.</p>
        <ul class="prot-lista">
          {activos.map((x) => (
            <li key={x.id}><button type="button" class="prot-fila" onClick={() => alElegir(x)}>
              <span class="pila-xs"><strong>{x.titulo}</strong><span class="mini terciario">{x.corto}</span></span><Icono n="intercambiar" />
            </button></li>
          ))}
        </ul>
      </div>
    </Hoja>
  );
}

function HojaActivar({ p, actual, cambiarPor = null, avisoCambiado = null, alCerrar, alHecho }) {
  const { backend } = useApp();
  const r = p.recordatorio;
  const cambiar = actual !== undefined;
  const [hora, setHora] = useState((cambiar && actual && horaDePregunta(actual, p)) || r.defecto);
  const [con, setCon] = useState(!cambiar || !!actual);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const aviso = con ? horaRecordatorio(hora, p) : null;
  // (116) a qué hora le llegaría hoy, si el amanecer o la puesta de sol la mueven
  const hoy = fechaMadrid();
  const hoyLlega = aviso ? avisoDeHoy(aviso, p, hoy) : null;
  const guardar = (e) => {
    e.preventDefault();
    if (con && !aviso) { setError('Esa hora no vale'); return; }
    una(async () => {
      setError(null);
      try {
        // (F5) primero quita el que cambia (si activar fallara, se vuelve a activar con su hora)
        if (cambiarPor) await quitarProtocolo(backend, cambiarPor.id);
        try { await activarProtocolo(backend, p, aviso); } catch (x) { if (cambiarPor) await activarProtocolo(backend, cambiarPor, avisoCambiado).catch(() => {}); throw x; }
        vibrar('hecho', { sonido: false });
        await alHecho(cambiarPor ? `Cambiado: «${cambiarPor.titulo}» por «${p.titulo}»` : cambiar ? `Guardado: ${textoRecordatorio(aviso, p).toLowerCase()}` : `Activado: ${textoRecordatorio(aviso, p).toLowerCase()}`);
      } catch (x) { setError(x.message); }
    });
  };
  const atajos = atajosHora(p);
  return (
    <Hoja titulo={cambiar ? 'Cambiar el recordatorio' : `Activar: ${p.titulo}`} alCerrar={alCerrar}>
      <form class="pila prot-hoja" onSubmit={guardar} noValidate>
        <Imagen id={IMG_MARCO.recordatorio} clase="prot-img prot-marco-img" tamanos="(min-width: 720px) 480px, 90vw" />
        {cambiarPor && <p class="peq secundario prot-cambia"><Icono n="intercambiar" style={ico(14, 'morado')} /> Quitas «{cambiarPor.titulo}» y activas este.</p>}
        <label class="pila-xs"><span>{r.pregunta}</span>
          <input type="time" class="prot-hora" value={hora} step="300" required onInput={(e) => setHora(e.currentTarget.value)} /></label>
        {/* (F12) horas a mano */}
        {atajos.length > 0 && (
          <div class="prot-atajos" role="group" aria-label="Horas rápidas">
            {atajos.map((h) => <button key={h} type="button" class="prot-atajo num" aria-pressed={h === hora ? 'true' : 'false'} onClick={() => setHora(h)}>{h}</button>)}
          </div>
        )}
        <label class="prot-casilla"><input type="checkbox" checked={con} onChange={(e) => setCon(e.currentTarget.checked)} /> Recordármelo</label>
        <p class="peq secundario" aria-live="polite">{con ? (aviso ? `${textoRecordatorio(aviso, p)}.` : 'Esa hora no vale.') : 'Sin recordatorio: lo marcas tú en Hoy.'}</p>
        {con && aviso && hoyLlega && hoyLlega !== aviso && (
          <p class="peq secundario prot-hoy-sol">{r.trasAmanecer ? `Hoy amanece a las ${solMadrid(hoy, 'amanecer')} (en Madrid): te llegaría a las ${hoyLlega}.` : `Hoy se pone el sol a las ${solMadrid(hoy, 'atardecer')} (en Madrid): te llegaría a las ${hoyLlega}.`}</p>
        )}
        {/* (V41) cómo le llegará: el aviso, dibujado */}
        {con && aviso && (
          <div class="prot-aviso-muestra" aria-hidden="true">
            <span class="prot-aviso-ico"><Icono n="campana" style={ico(16)} /></span>
            <span class="pila-xs"><span class="prot-aviso-arriba"><strong>FBE</strong><span class="mini terciario num">{hoyLlega || aviso}</span></span>
              <span class="peq">Te toca: {p.titulo}</span><span class="mini secundario">Márcalo en Hoy cuando lo hagas.</span></span>
          </div>
        )}
        {error && <div class="error" role="alert">{error}</div>}
        <button type="submit" class="btn btn-primario btn-grande" disabled={ocupado}>{cambiarPor ? 'Cambiar y activar' : cambiar ? 'Guardar' : 'Activar'}</button>
      </form>
    </Hoja>
  );
}
