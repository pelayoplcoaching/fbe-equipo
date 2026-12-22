import { TarjetaApuntes } from './ApuntesTarjeta.jsx';
import { Huella } from './datos-vista.jsx';
import { leerHuella } from '../../logica/datos-vista.js';
import { TarjetaTravesia } from './TravesiaTarjeta.jsx';
import { PorQueEntrenasAsi, GuiaSugerida } from '../Guias.jsx';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CabeceraGrande, Siluetas, useApp, useCarga, Icono, Vacio, ErrorCaja, Pista, PistaGesto } from '../comunes.jsx';
import { DiaSesion } from './Hoy.jsx';
import { cardioDelCalendario, esCarrera, carrerasDeLaSemana } from '../../logica/semana-natural.js';
import { escalaArrastrable } from '../arrastrar-escala.js';
import { IndiceLateral } from '../IndiceLateral.jsx';
import { PlanSemana, TiraSemana } from './Plan.jsx';
import { HojaBloque } from './TuBloque.jsx';
import { TextoConEnlaces } from '../Enlaces.jsx';
import { esPorSuCuenta, nombreBloque } from '../../logica/esencial.js';
import { perezoso } from '../perezoso.jsx';
// (17/12/2026, «que sepa siempre qué hace», 12) el «?» de la cabecera, con la ayuda de esta pantalla (FBE Esencial; en su trozo)
const BotonAyuda = perezoso(() => import('./EsencialExplica.jsx'), 'BotonAyuda', { mientras: null });

import { NOMBRE_FOCO, NOMBRE_GRUPO, NOMBRE_TIPO_SESION, num } from '../../logica/calculos.js';
import { rangoSemana, desdeISO, fmtConDia, hoyISO, sumarDias } from '../../logica/fechas.js';
import { useDeslizar } from '../deslizar.js';
import { vibrar } from '../hapticos.js';
import { LOBO } from '../marca-lobo.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenFoco, FRASE_FOCO } from '../../logica/imagenes.js';
import { cambiosQueViene } from '../../logica/semana-viene.js';

// (FBE Esencial, 099) «Tu rutina»: cuál lleva, desde cuándo y cambiarla (en su trozo)
const TuRutina = perezoso(() => import('./EsencialRutinas.jsx'), 'TuRutina', { mientras: null });

// (diseño, tanda 26) El día de la semana en la hoja de calendario de «Tus entrenamientos»
const DIA_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

// (belleza 618) El sello: la sesión que has hecho desde la última vez que abriste Semana (hoy o ayer) recibe su ✓ con
// un golpe de tampón, una vez, y la mano lo nota. En el móvil solo se guarda qué sesiones ya llevan su sello (sus
// identificadores, los últimos 80). En las pruebas automáticas, solo si la prueba lo pide.
const SELLOS = 'fbe-sellos';
const SELLO_INTENTOS = 12, SELLO_ESPERA_MS = 250;
const pideSello = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-sello') === '1'; } catch { return true; } };
function useSellos(sesiones, listo) {
  // (con su fecha: si Semana se pinta primero con la copia del móvil y luego llega lo de la base con otra fecha, se vuelve a mirar)
  const clave = sesiones.filter((s) => s.completada).map((s) => `${s.id}@${s.fecha_realizada || ''}`).join();
  useEffect(() => {
    if (!listo || !clave) return undefined;
    let t = null, intentos = 0;
    const pasar = () => {
      let vistos = [];
      try { vistos = JSON.parse(localStorage.getItem(SELLOS) || '[]') || []; } catch { /* sin guardar: sin sellos */ }
      const nuevas = sesiones.filter((s) => s.completada && !vistos.includes(s.id));
      if (!nuevas.length) return;
      const desde = sumarDias(hoyISO(), -1);
      const pide = pideSello();
      // (lo que queda apuntado: lo que ya lleva su sello y lo que no lo va a llevar. La sesión de hoy o de ayer cuya marca
      // aún no está pintada -la tira llega un instante después- no se apunta: se vuelve a mirar, y si no, la próxima vez)
      const apuntar = [];
      let alguno = false, faltan = false;
      for (const s of nuevas) {
        if (!pide) { apuntar.push(s.id); continue; }
        // (las de antes de ayer no llevan sello, pero tampoco se apuntan: la fecha que se ve puede ser la de la copia del móvil,
        // de antes de que llegue lo de la base. Falló así en el servidor el 29/11/2026: quedaba apuntada sin su sello)
        if (!(String(s.fecha_realizada || '') >= desde)) continue;
        const el = document.querySelector(`.tira-semana .tira-chip.hecha[data-ses="${CSS.escape(String(s.id))}"]`);
        if (el) { el.classList.add('tl-sello'); alguno = true; apuntar.push(s.id); } else faltan = true;
      }
      if (alguno) vibrar('hecho');
      if (apuntar.length) try { localStorage.setItem(SELLOS, JSON.stringify([...vistos, ...apuntar].slice(-80))); } catch { /* */ }
      if (faltan && intentos++ < SELLO_INTENTOS) t = setTimeout(pasar, SELLO_ESPERA_MS);
    };
    pasar();
    return () => clearTimeout(t);
  }, [clave, listo]);
}

// Un título que se parte en varias líneas sin dejar «·» al principio de una ni el número lejos de su unidad
const sinCortes = (t) => String(t || '').replace(/ \u00b7 /g, '\u00a0\u00b7 ').replace(/(\d) (d\u00edas?|semanas?|sesiones?)\b/g, '$1\u00a0$2');

export function Semana({ programa, abrirSesion, noLeidos = [], irA: irAPestana = null }) {
  const { api, atleta, propio } = useApp();
  const { datos: p, cargando, error, recargar } = programa;
  const [elegida, setElegida] = useState(null);
  const [bloque, setBloque] = useState(false);
  // v0.50: hacia dónde se ha cambiado de semana (para que la nueva entre por ese lado)
  const [dir, setDir] = useState(0);
  useEffect(() => { if (p?.actual && !elegida) setElegida(p.actual.id); }, [p]);
  const semana = p?.semanas.find((s) => s.id === elegida) || p?.actual || null;
  // (v0.218) «la carrera va por calendario»: en la semana del microciclo en curso, su fuerza (las carreras de esta semana,
  // aparte, de la semana del programa en que estén); en las demás, todo, como siempre
  const carril = !!p?.carril;
  const sinCarreras = (ss) => (carril ? ss.filter((x) => !esCarrera(x)) : ss);
  const sesiones = semana ? (semana.id === p.actual?.id ? sinCarreras(p.sesiones[semana.id] || []) : p.sesiones[semana.id] || []) : [];
  // Lo que trae cada sesión (músculos, minutos, pictogramas): solo de la semana que se ve
  const ids = sesiones.map((s) => s.id).join(',');
  const pautas = useCarga(() => (ids ? api.pautasSemana(ids.split(',')).catch(() => ({})) : Promise.resolve({})), [ids], { recuerdo: ids ? `pautas:${ids}` : null });
  const idx = semana ? p.semanas.findIndex((s) => s.id === semana.id) : -1;
  const irA = (d) => { const j = idx + d; if (j >= 0 && j < p.semanas.length) { setDir(d); setElegida(p.semanas[j].id); } };
  // (diseño, tanda 22) el gesto de la casa (ui/deslizar.js): sigue al dedo, asoma la semana de al lado y se puede lanzar
  const gesto = useDeslizar(irA, { ignorar: '.velo, [aria-modal="true"]', hay: (d) => !!p?.semanas?.[idx + d], nombre: (d) => (p?.semanas?.[idx + d] ? `Semana ${p.semanas[idx + d].numero}` : null) });

  useSellos(sesiones, !!p && !!semana?.fecha_inicio);

  if (cargando && !p) return <div class="contenido"><Siluetas forma="lista" n={4} texto="Cargando tu programa" /></div>;
  const siguiente = sesiones.find((s) => !s.completada);
  // El plan, para la semana en curso o una que aún no ha empezado
  const cardioCal = p && !carril ? cardioDelCalendario(p, hoyISO()) : null;
  const carreras = p && carril ? carrerasDeLaSemana(p, hoyISO()) : [];
  const planificable = semana?.fecha_inicio && sumarDias(semana.fecha_inicio, 6) >= hoyISO() && sesiones.some((s) => !s.completada);
  const conMensajes = new Set(noLeidos.map((c) => c.sesion_id).filter(Boolean));
  const hechasSemana = sesiones.filter((x) => x.completada).length;
  const anterior = idx > 0 ? p.semanas[idx - 1] : null, posterior = idx >= 0 && idx < (p?.semanas.length || 0) - 1 ? p.semanas[idx + 1] : null;

  return (
    <div class="contenido">
      {/* (17/12/2026) con el «?» de FBE Esencial al lado, el título tiene menos sitio: pasa a su propia línea antes */}
      <CabeceraGrande clase={p?.bloque && `Bloque ${p.bloque.numero}: ${nombreBloque(p.bloque.nombre)}`.length > (esPorSuCuenta(atleta) && !propio ? 18 : 30) ? 'cab-larga' : ''}>
        <div class="titulo">
          {/* (7/12/2026, belleza) con espacios que no parten: ni una línea que empiece por «·» ni «2» lejos de «días» */}
          <h1>{p?.bloque ? sinCortes(`Bloque ${p.bloque.numero}: ${nombreBloque(p.bloque.nombre)}`) : 'Tu programa'}</h1>
          {p?.bloque?.objetivo && <div class="sub">{p.bloque.objetivo}</div>}
        </div>
        {p?.bloque && <button class="btn btn-peq" onClick={() => setBloque(true)}><Icono n="semana" /> Tu bloque entero</button>}
        {esPorSuCuenta(atleta) && !propio && <BotonAyuda pantalla="semana" />}
      </CabeceraGrande>
      {bloque && <HojaBloque alCerrar={() => setBloque(false)} abrirSesion={(id) => { setBloque(false); abrirSesion(id); }} />}
      <ErrorCaja error={error} reintentar={recargar} />
      {p?.semanas.length > 0 && <Pista id="semana" icono="semana">Aquí está tu bloque entero: cada semana con sus sesiones. Desliza los días a los lados para cambiar de semana. Para entrenar, vuelve a Hoy y toca «Empezar»; aquí puedes ver lo que viene y lo que ya hiciste.</Pista>}
      {!p?.semanas.length ? (
        <div class="panel"><Vacio ilustracion="espera" imagen="vacio-espera" titulo={esPorSuCuenta(atleta) ? 'Aún sin semana' : 'Sin semanas publicadas'}
          accion={/* (orden 954) a quien va por su cuenta, el camino a lo que falta: la tarjeta grande de Hoy dice el paso pendiente */
            esPorSuCuenta(atleta) && !propio && irAPestana ? <button type="button" class="btn btn-peq" onClick={() => irAPestana('hoy')}>Ver qué falta</button> : null}>{esPorSuCuenta(atleta) ? 'Cuando la app te prepare tu semana, aparecerá aquí.' : 'Cuando tu coach publique una semana, aparecerá aquí.'}</Vacio></div>
      ) : (
        <>
          {/* (tacto 231) el bloque como una regla: deslizar el dedo por S1, S2, S3… pasa de semana, con un toque en cada una
              (si caben todas; con un bloque largo, la tira se desplaza de lado como siempre) */}
          <div class="semanas-tabs" role="group" aria-label="Semanas del bloque" ref={(el) => { if (el && el.scrollWidth <= el.clientWidth + 2) escalaArrastrable(el); }}>
            {p.semanas.map((s, i) => {
              const ss = s.id === p.actual?.id ? sinCarreras(p.sesiones[s.id] || []) : p.sesiones[s.id] || [];
              const hechas = ss.filter((x) => x.completada).length;
              return (
                <button key={s.id} aria-pressed={s.id === semana?.id ? 'true' : 'false'} class={hechas === ss.length && ss.length ? 'programada' : ''} style={{ '--f': ss.length ? hechas / ss.length : 0 }} onClick={() => { setDir(i > idx ? 1 : -1); setElegida(s.id); }}>
                  S{s.numero}
                  <span class="est">{hechas}/{ss.length}{s.id === p.actual?.id ? ' ahora' : ''}</span>
                </button>
              );
            })}
          </div>
          {semana && (
            <section class="seccion semana-vista" aria-labelledby="semana-titulo">
              <div class="semana-nav">
                <button type="button" class="btn btn-icono plano" disabled={!anterior} onClick={() => irA(-1)} aria-label={anterior ? `Semana anterior (semana ${anterior.numero})` : 'Semana anterior'}><Icono n="atras" /></button>
                <div class="semana-nav-titulo">
                  <h2 id="semana-titulo">Semana {semana.numero}{semana.id === p.actual?.id ? <span class="chip morado">Ahora</span> : null}</h2>
                  <span class="peq secundario num">{semana.fecha_inicio ? rangoSemana(semana.fecha_inicio) : 'Sin fecha'} · {`${hechasSemana}\u00a0de\u00a0${sesiones.length}`} hechas</span>
                </div>
                <button type="button" class="btn btn-icono plano" disabled={!posterior} onClick={() => irA(1)} aria-label={posterior ? `Semana siguiente (semana ${posterior.numero})` : 'Semana siguiente'}><Icono n="derecha" /></button>
              </div>
              {/* Los días: se desliza a los lados para cambiar de semana (los botones de arriba hacen lo mismo) */}
              <div class={`dias-deslizar ${dir > 0 ? 'desde-der' : dir < 0 ? 'desde-izq' : ''}`} key={semana.id} {...gesto}>
                {planificable
                  ? <PlanSemana semana={semana} sesiones={sesiones} alCambiar={() => recargar(true)} soloTira />
                  : semana.fecha_inicio && <div class="panel panel-pad"><TiraSemana semana={semana} sesiones={sesiones} /></div>}
              </div>
              {/* v0.53.2: la semana que toca ya pasó en el calendario (el coach la publicó con fechas de la anterior) */}
              {semana.id === p.actual?.id && !planificable && semana.fecha_inicio && sumarDias(semana.fecha_inicio, 6) < hoyISO() && sesiones.some((s) => !s.completada) && (
                <p class="aviso-suave peq">Las fechas de esta semana ya han pasado. Puedes hacer sus sesiones igual (al terminar, la app te pregunta qué día fue){esPorSuCuenta(atleta) ? '.' : '; para colocarlas por días, pídele a tu coach que mueva la semana a estas fechas.'}</p>
              )}
              {(semana.foco || semana.nota_coach) && (
                <div class="pila-s">
                  {semana.foco && (hayImagen(imagenFoco(semana.foco)) ? (
                    // (imágenes, bloque P) el foco de la semana, ilustrado: qué toca y qué significa
                    <div class="cab-ilu foco-cab" data-foco={semana.foco}>
                      <div class="cab-ilu-texto pila-xs"><span class="mini foco-cab-k">Foco de la semana</span><strong class="foco-cab-t">{NOMBRE_FOCO[semana.foco]}</strong>{FRASE_FOCO[semana.foco] && <span class="peq foco-cab-f">{FRASE_FOCO[semana.foco]}</span>}</div>
                      <Imagen key={imagenFoco(semana.foco)} id={imagenFoco(semana.foco)} clase="cab-ilu-img" tamanos="(min-width: 720px) 400px, 70vw" />
                    </div>
                  ) : <span class="chip morado" style="justify-self:start">Foco: {NOMBRE_FOCO[semana.foco]?.toLowerCase()}</span>)}
                  {semana.nota_coach && <div class="nota-coach con-lobo"><img class="nota-lobo" src={LOBO} alt="" /><div><strong>{esPorSuCuenta(atleta) ? 'Esta semana: ' : 'Tu coach: '}</strong><TextoConEnlaces texto={semana.nota_coach} como="span" /></div></div>}
                </div>
              )}
              {/* (057) cómo está montada la semana y por qué, de la guía de rutinas */}
              {semana.id === p.actual?.id && <PorQueEntrenasAsi sesiones={sesiones} />}
              {/* (filosofía) en la semana de descarga, cómo se hace y por qué */}
              {semana.id === p.actual?.id && semana.foco === 'descarga' && <GuiaSugerida ocasion="descarga" />}
              <div class="semana-dias">
                {sesiones.map((s) => <DiaSesion key={s.id} sesion={s} semana={semana} resumen={pautas.datos?.[s.id] || null} llegando={pautas.cargando && !pautas.datos} actual={semana.id === p.actual?.id && s.id === siguiente?.id} mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
              </div>
              {/* (belleza 185) la semana que viene, ya publicada: la misma ficha en gris, con lo que cambia de un vistazo (se toca para verla) */}
              {semana.id === p.actual?.id && posterior && (
                <button type="button" class="amb-viene amb-viene-ir" onClick={() => irA(1)}>
                  <Icono n="semana" />
                  <span class="pila-xs"><strong>La semana que viene: semana {posterior.numero}</strong>
                    <span class="peq secundario">{[posterior.fecha_inicio ? rangoSemana(posterior.fecha_inicio) : null, ...cambiosQueViene({ actual: semana, sesActual: sesiones, siguiente: posterior, sesSiguiente: sinCarreras(p.sesiones[posterior.id] || []) })].filter(Boolean).join(' · ')}</span></span>
                  <Icono n="derecha" />
                </button>
              )}
              {/* (belleza B80) la semana que viene, en gris, mientras no está: quién la prepara */}
              {semana.id === p.actual?.id && !posterior && sesiones.length > 0 && !propio && (
                <div class="amb-viene" role="note">
                  <Icono n="semana" />
                  <span class="pila-xs"><strong>La semana que viene</strong><span class="peq secundario">{esPorSuCuenta(atleta) ? 'La prepara la app con lo que apuntes esta semana.' : 'La prepara tu coach.'}</span></span>
                </div>
              )}
              {/* v0.218: la carrera por calendario, la de esta semana */}
              {semana.id === p.actual?.id && carreras.length > 0 && (
                <>
                  <p class="peq secundario cardio-cal">Tu carrera de esta semana</p>
                  <div class="semana-dias">
                    {carreras.map(({ sesion: s, semana: w }) => <DiaSesion key={s.id} sesion={s} semana={w} resumen={null} actual={false} carrera mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
                  </div>
                </>
              )}
              {/* v0.175: con microciclos, el cardio de la semana del calendario aunque quede fuerza de esta */}
              {semana.id === p.actual?.id && cardioCal && (
                <>
                  <p class="peq secundario cardio-cal">Tu cardio de esta semana (semana {cardioCal.semana.numero})</p>
                  <div class="semana-dias">
                    {cardioCal.sesiones.map((s) => <DiaSesion key={s.id} sesion={s} semana={cardioCal.semana} resumen={null} actual={false} mensajes={conMensajes.has(s.id)} abrir={() => abrirSesion(s.id)} />)}
                  </div>
                </>
              )}
              {semana.id !== p.actual?.id && <p class="peq secundario">Puedes abrir cualquier sesión para repasarla o registrar una que hiciste otro día.</p>}
            </section>
          )}
        </>
      )}
      {esPorSuCuenta(atleta) && p?.bloque && <TuRutina p={p} recargarPrograma={() => recargar(true)} />}
      <Entrenamientos abrirSesion={abrirSesion} />
      {/* «La travesía»: el juego de los descansos, con sus marcas y un minuto de práctica */}
      {/* «Apuntes»: lo que lleva vistos y un repaso (los que no sabía y los de esta semana) */}
      <TarjetaApuntes repaso finBloque={!!p?.actual && p.semanas[p.semanas.length - 1]?.id === p.actual.id} />
      <TarjetaTravesia />
    </div>
  );
}

// (el gesto de deslizar entre semanas, desde la tanda 22 de diseño, es el de ui/deslizar.js)

// Todas las sesiones hechas, de todos los bloques, agrupadas por meses (como el historial de Hevy)
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function Entrenamientos({ abrirSesion }) {
  const { api, atleta } = useApp();
  // (v0.212) recordado: al volver a Semana sale al momento (y no se vuelve a pedir si es de hace menos de 20 s)
  const lista = useCarga(() => api.entrenamientos(atleta.id).catch(() => []), [atleta.id], { recuerdo: `entrenamientos:${atleta.id}` });
  const [cuantos, setCuantos] = useState(12);
  const todos = lista.datos || [];
  if (!todos.length) return null;
  const visibles = todos.slice(0, cuantos);
  const meses = [];
  for (const e of visibles) {
    const f = e.fecha ? desdeISO(e.fecha) : null;
    const clave = f ? `${MESES[f.getMonth()]} de ${f.getFullYear()}` : 'Sin fecha';
    let m = meses.find((x) => x.clave === clave);
    if (!m) { m = { clave, items: [] }; meses.push(m); }
    m.items.push(e);
  }
  return (
    <section class="seccion">
      <div class="seccion-cab"><h2>Tus entrenamientos</h2><span class="peq secundario num">{todos.length} en total</span></div>
      {/* (belleza 342) la primera vez, cómo asomarse */}
      <PistaGesto id="asomar">Mantén pulsada una sesión para asomarte sin entrar.</PistaGesto>
      {meses.map((m) => (
        <div class="pila-s" key={m.clave}>
          <span class="mes-etq" id={`ent-${m.clave.replace(/ /g, '-')}`}>{m.clave.charAt(0).toUpperCase() + m.clave.slice(1)}</span>
          <div class="panel">
            <ul class="lista">
              {m.items.map((e) => (
                <li key={e.id}>
                  <button class="entreno" data-asoma={`sesion:${e.id}`} data-asoma-t={e.nombre} onClick={() => abrirSesion(e.id)}>
                    <span class="entreno-dia num" aria-hidden="true">{e.fecha && <i>{DIA_CORTO[desdeISO(e.fecha).getDay()]}</i>}<b>{e.fecha ? desdeISO(e.fecha).getDate() : '—'}</b></span>
                    <span class="pila-xs">
                      <span class="entreno-nombre">{e.nombre}{e.records > 0 && <span class="chip morado"><Icono n="trofeo" />{e.records}</span>}</span>
                      <span class="peq secundario">
                        {e.fecha ? fmtConDia(e.fecha) : ''}
                        {e.tipo && e.tipo !== 'fuerza' ? `, ${NOMBRE_TIPO_SESION[e.tipo].toLowerCase()}` : ''}
                        {/* (v0.214) cada cifra con su unidad, sin partirse entre dos líneas */}
                        {e.duracion_min ? `, ${e.duracion_min}\u00a0min` : ''}
                        {e.series ? `, ${e.series}\u00a0series, ${num(Math.round(e.tonelaje / 100) / 10)}\u00a0t` : ''}
                      </span>
                      {e.musculos.length > 0 && <span class="mini terciario">{e.musculos.map((g) => NOMBRE_GRUPO[g]).join(', ')}</span>}
                      {/* (vista 263) la sesión de un vistazo: una fila de puntos por ejercicio, uno por serie (su esfuerzo; el récord, dorado) */}
                      <Huella filas={leerHuella(e.huella)} />
                    </span>
                    {e.rpe_sesion ? <span class="entreno-rpe num" data-rpe={Math.round(e.rpe_sesion)} title="Esfuerzo de la sesión">{e.rpe_sesion}<small>/10</small></span> : <span />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
      {todos.length > cuantos && <button class="btn" onClick={() => setCuantos(cuantos + 12)}>Ver más ({todos.length - cuantos})</button>}
      {/* (tacto 242) con tres meses o más a la vista, el índice lateral por meses */}
      {meses.length >= 3 && <IndiceLateral items={meses.map((m) => ({ id: `ent-${m.clave.replace(/ /g, '-')}`, texto: m.clave.charAt(0).toUpperCase() + m.clave.slice(1) }))} />}
    </section>
  );
}
