// Notificaciones al móvil: la fila de Perfil (y de Cuenta) y la tarjeta de Hoy que propone activarlas. Lo de la cuenta
// (qué tipos, a qué hora, «no molestar») se guarda en la base; activarlas es de cada navegador. (avisos 1) La hoja, en su
// trozo (NotificacionesHoja.jsx): iba entera en el arranque porque Hoy pide la tarjeta de este archivo.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, FilaIos } from './comunes.jsx';
import { perezoso } from './perezoso.jsx';
import { conNutricion } from '../logica/nivel.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import { tiposAtleta, TIPOS_COACH, RECORDATORIOS } from '../logica/notificaciones.js';
import { estadoPush, activarPush, suscripcionActual } from '../datos/push.js';
import { esApp, esAppAndroid, permisoAvisos } from './nativo.js';

const HojaNotificaciones = perezoso(() => import('./NotificacionesHoja.jsx'), 'HojaNotificaciones', { mientras: null });

// Los tipos que puede elegir: a quien solo le llevas el entrenamiento, sin el de nutrición
// (y el del equipo, solo con la comunidad abierta: v0.43)
export const tiposDe = (coach, atleta, equipo = false) => (coach ? TIPOS_COACH : tiposAtleta(esPorSuCuenta(atleta)).filter(([t]) => t !== 'nutricion' || conNutricion(atleta)))
  .filter(([t]) => t !== 'comunidad' || equipo);

// «Respuestas, semana y 3 recordatorios»
function resumenTipos(p, coach, atleta = null, equipo = false) {
  if (!p) return '';
  const tipos = tiposDe(coach, atleta, equipo).filter(([t]) => !p.desactivados.includes(t));
  if (!tipos.length) return 'Ninguna activada';
  // (17/12/2026) la primera palabra de cada uno, sin el «Tu» de delante («Tu cuestionario» → «cuestionario», no «tu»)
  const avisos = tipos.filter(([t]) => !RECORDATORIOS.includes(t)).map(([, n]) => { const w = n.split(' '); return (/^tus?$/i.test(w[0]) && w[1] ? w[1] : w[0]).toLowerCase(); });
  const rec = tipos.filter(([t]) => RECORDATORIOS.includes(t)).length;
  const partes = [...avisos, ...(rec ? [`${rec} ${rec === 1 ? 'recordatorio' : 'recordatorios'}`] : [])];
  const texto = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0];
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// fila (v0.50): en el perfil, una fila de la lista agrupada «Este móvil» en lugar de su propia sección
export function SeccionNotificaciones({ coach = false, fila = false }) {
  const { api, modo, atleta } = useApp();
  const [abierta, setAbierta] = useState(false);
  const [aqui, setAqui] = useState(null);
  const prefs = useCarga(() => api.preferenciasNotificaciones(), [abierta]);
  const equipo = !!useCarga(() => api.comunidad(), []).datos?.activa;
  // Lo último que se ha elegido en la hoja (puede que aún se esté guardando al cerrarla)
  const [local, setLocal] = useState(null);
  const estado = estadoPush(modo);
  useEffect(() => { if (estado === 'ok') suscripcionActual().then((s) => setAqui(!!s)); }, [abierta]);
  const disp = coach ? 'dispositivo' : 'móvil';
  const titulo = estado === 'ok' ? (aqui ? `Activadas en este ${disp}` : `Desactivadas en este ${disp}`) : 'Qué te llega y cuándo';
  const hoja = abierta && <HojaNotificaciones coach={coach} equipo={equipo} alCerrar={() => setAbierta(false)} alCambiar={setLocal} />;
  if (fila) {
    const resumen = resumenTipos(local || prefs.datos, coach, atleta, equipo);
    return (
      <>
        <FilaIos icono="campana" titulo="Notificaciones" detalle={<>{titulo}<span class="sr">. </span><br /><span class="resumen-noti">{resumen}</span></>}
          valor={estado === 'ok' && aqui === false ? 'Activar' : null} alTocar={() => setAbierta(true)} etiqueta={`Notificaciones: ${titulo}. ${resumen}`} clase="fila-notificaciones" dentro={hoja} />
      </>
    );
  }
  return (
    <section class="seccion">
      <h2>Notificaciones</h2>
      <div class="panel">
        <ul class="lista">
          <li class="panel-pad separa">
            <div><div>{titulo}</div><div class="peq terciario">{resumenTipos(local || prefs.datos, coach, atleta, equipo)}</div></div>
            <button class="btn btn-peq" onClick={() => setAbierta(true)}><Icono n="campana" class="ico-campana" /> {estado === 'ok' && aqui === false ? 'Activar' : 'Ajustes'}</button>
          </li>
        </ul>
      </div>
      {hoja}
    </section>
  );
}

// En Hoy, una vez el atleta ya ha entrenado con la app: proponer activarlas (el permiso del navegador se pide
// solo al tocar «Activar», nunca al abrir la app). «Ahora no» la esconde un mes.
const CLAVE_TARJETA = 'fbe-notificaciones-tarjeta';
const descartadaHace = () => { try { return Date.now() - Number(localStorage.getItem(CLAVE_TARJETA) || 0); } catch { return Infinity; } };
export function TarjetaNotificaciones() {
  const { api, modo, aviso, atleta } = useApp();
  // (alta) quien va por su cuenta no tiene coach que le responda: sus avisos son los de entrenar
  const suyo = esPorSuCuenta(atleta);
  const [visible, setVisible] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  // (avisos 65) En la app de iPhone no hay window.Notification: el permiso es el del iPhone, que se lee al mirar la
  // suscripción (antes la tarjeta no salía nunca en la app)
  useEffect(() => {
    if (estadoPush(modo) !== 'ok' || descartadaHace() < 30 * 864e5) return;
    suscripcionActual().then((s) => setVisible(!s && (esApp() ? /^prompt/.test(permisoAvisos() || '') : window.Notification?.permission === 'default')));
  }, []);
  if (!visible) return null;
  const ocultar = () => { try { localStorage.setItem(CLAVE_TARJETA, String(Date.now())); } catch { /* */ } setVisible(false); };
  return (
    <section class="panel panel-pad pila-s tarjeta-notificaciones" aria-label="Notificaciones">
      <p class="fila-icono"><Icono n="campana" /><strong>{suyo ? '¿Te aviso cuando toque entrenar?' : '¿Te aviso cuando tu coach te responda?'}</strong></p>
      <p class="peq secundario">{suyo ? 'Y si llevas días sin entrenar o se te pasa apuntar algo. Tú eliges qué te llega y a qué hora.' : 'Y cuando publique tu semana, o si se te pasa apuntar algo. Tú eliges qué te llega y a qué hora.'}</p>
      {/* (avisos 65) tres de ejemplo, como llegan a la pantalla bloqueada (los textos del servidor) */}
      <ul class="ntf-tarjeta-ejemplos" aria-label="Por ejemplo">
        {(suyo ? ['Hoy toca Día 1', '¿Haces el check-in?', 'Te quedan 2 hábitos de hoy'] : ['Pelayo te ha respondido', 'Tu semana ya está lista', 'Hoy toca Pierna A']).map((t) => (
          <li key={t}><img src={suyo ? 'esencial-192.png' : 'icono-192.png'} alt="" width="20" height="20" /><span>{t}</span></li>
        ))}
      </ul>
      <span class="fila">
        <button class="btn btn-primario btn-peq" disabled={ocupado} onClick={async () => {
          setOcupado(true);
          try {
            const r = await activarPush(api);
            if (r === 'activadas') { api.probarNotificacion().catch(() => {}); aviso('Activadas: te llegará una de prueba'); setVisible(false); }
            else if (r === 'bloqueado') { aviso(esAppAndroid() ? 'Las has desactivado: puedes activarlas en Ajustes del móvil → Aplicaciones → FBE Equipo → Notificaciones' : esApp() ? 'Las has desactivado: puedes activarlas en Ajustes del iPhone → Notificaciones' : 'Las has bloqueado: puedes permitirlas en los ajustes del navegador', 'error'); ocultar(); }
          } catch (e) { aviso(`No se han podido activar: ${e.message}`, 'error'); } finally { setOcupado(false); }
        }}>Activar</button>
        <button class="btn btn-peq" onClick={ocultar}>Ahora no</button>
      </span>
    </section>
  );
}
