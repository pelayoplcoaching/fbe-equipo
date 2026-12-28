// (28/12/2026, encargo de Pelayo) «Tu reloj Garmin»: la hoja de Conexiones con la que el atleta da permiso en Garmin para que la app le
// deje allí sus carreras y sus entrenos de fuerza. Fuera del arranque: se baja al abrirla. Lógica en logica/garmin.js.
import { useEffect, useState } from 'preact/hooks';
import { useApp, Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
import { esApp, esAppAndroid } from '../nativo.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { loQueTiene } from '../../logica/garmin.js';
import { fmtCorta } from '../../logica/fechas.js';
import { garminEntrar, garminQuitar, garminAlDia, garminDemo } from '../../datos/api-garmin.js';

anadirImagenes(LISTA_TROZOS);

const TRAS = { bien: 'Al día: sincroniza el reloj con Garmin Connect', luego: 'Garmin va lento ahora: se manda solo en unos minutos', sin_permiso: 'Garmin no nos deja: falta encender el permiso', caducada: 'Hay que volver a conectarlo' };

// El botón de entrar es un enlace de verdad: la dirección se pide antes de tocarlo (si se pidiera al tocar, el iPhone no la dejaría
// abrir). Vale 15 minutos: a los 13 se pide otra.
function Entrar({ texto, alHacer }) {
  const { backend } = useApp();
  const [url, setUrl] = useState(null);
  const [fallo, setFallo] = useState(null);
  const [vez, setVez] = useState(0);
  const demo = backend.modo === 'demo';
  useEffect(() => {
    if (demo) return undefined;
    let vivo = true;
    setFallo(null);
    garminEntrar(backend).then((u) => { if (vivo) setUrl(u); }).catch((e) => { if (vivo) { setUrl(null); setFallo(e.message); } });
    const t = setTimeout(() => { setUrl(null); setVez((v) => v + 1); }, 13 * 60000);
    return () => { vivo = false; clearTimeout(t); };
  }, [vez]);
  if (demo) return <button type="button" class="btn btn-primario btn-grande" onClick={() => { garminDemo(); alHacer(); }}><Icono n="reloj" /> {texto}</button>;
  if (fallo) return <div class="pila-s"><p class="error peq" role="alert">{fallo}</p><button type="button" class="btn" onClick={() => setVez((v) => v + 1)}>Probar otra vez</button></div>;
  if (!url) return <button type="button" class="btn btn-primario btn-grande" disabled><Icono n="reloj" /> Un momento…</button>;
  return <a class="btn btn-primario btn-grande" href={url} {...(esApp() ? { target: '_blank', rel: 'noopener' } : {})}><Icono n="reloj" /> {texto}</a>;
}

export function HojaGarmin({ datos: d, recargar, alCerrar }) {
  const { backend, aviso, atleta } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [quitar, setQuitar] = useState(false);
  const suyo = esPorSuCuenta(atleta);
  // Al volver de Garmin (otra página u otra app), se mira cómo ha quedado
  useEffect(() => {
    const mira = () => { if (document.visibilityState === 'visible') recargar(true); };
    document.addEventListener('visibilitychange', mira);
    return () => document.removeEventListener('visibilitychange', mira);
  }, []);
  const hace = async (fn, dice) => {
    setOcupado(true);
    try { const r = await fn(); aviso(typeof dice === 'function' ? dice(r) : dice); await recargar(true); setQuitar(false); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  };
  const bien = d?.conectado && d.estado === 'bien', porSalud = esApp() && !esAppAndroid();
  return (
    <Hoja titulo="Tu reloj Garmin" alCerrar={alCerrar}>
      <div class="pila conexiones hoja-garmin">
        <Imagen id="reloj-entrenos" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
        <p class="peq secundario">Las carreras y los entrenos de fuerza de {suyo ? 'tu plan' : 'tu plan de FBE'}, en el reloj: los tramos con sus ritmos y pulsos, o los ejercicios con sus series, sus kilos y sus descansos. Si {suyo ? 'cambia tu plan' : 'tu coach cambia algo'}, en Garmin cambia solo en unos minutos.</p>

        {!d?.conectado && (
          <>
            <ol class="conexion-pasos pila">
              <Paso n="1" titulo="Conecta tu cuenta">Se abre Garmin. Entra con tu cuenta de Garmin Connect y deja encendido el permiso de los entrenos.</Paso>
              <Paso n="2" titulo="Vuelve aquí">Tus sesiones de esta semana y las siguientes salen en un momento.</Paso>
              <Paso n="3" titulo="Sincroniza el reloj">Las que tienen día están en el calendario de Garmin Connect; las demás, en «Entrenamientos».</Paso>
            </ol>
            <Entrar texto="Conectar con Garmin" alHacer={() => recargar(true)} />
          </>
        )}

        {bien && (
          <>
            <p><Icono n="hecho" /> Conectado desde el {fmtCorta(String(d.desde).slice(0, 10))}.</p>
            <p class="peq">{loQueTiene(d)}</p>
            <button type="button" class="btn btn-primario" disabled={ocupado} onClick={() => hace(() => garminAlDia(backend), (r) => TRAS[r] || TRAS.luego)}>{ocupado && !quitar ? 'Mandando…' : 'Mandar ahora'}</button>
            <p class="mini terciario">Un ejercicio puede salir en el reloj con otro nombre, el más parecido de Garmin. El suyo va en la nota de cada serie.</p>
            <p class="mini terciario">Lo que grabe el reloj se queda en tu Garmin Connect. En la app, apunta tus series como siempre.{porSalud ? ' Al terminar una carrera, «Traer de Salud» rellena sus minutos y sus kilómetros, si tienes Garmin Connect conectado con Salud.' : ''}</p>
          </>
        )}

        {d?.conectado && !bien && (
          <>
            <p class="nota peq">{d.estado === 'caducada' ? 'Garmin ya no nos deja mandarte sesiones: el permiso se ha quitado o ha caducado. Vuelve a conectarlo y sigue donde estaba.'
              : 'En tu cuenta de Garmin está apagado el permiso de los entrenos. Vuelve a conectar y déjalo encendido.'}</p>
            <Entrar texto="Volver a conectar" alHacer={() => recargar(true)} />
          </>
        )}

        {d?.conectado && (quitar ? (
          <div class="nota pila-s">
            <span class="peq">Quitamos de Garmin las sesiones que te quedan por hacer y borramos el permiso. Tus actividades no se tocan.</span>
            <span class="fila"><button type="button" class="btn btn-peq" onClick={() => setQuitar(false)}>Cancelar</button><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => hace(() => garminQuitar(backend), 'Desconectado')}>{ocupado ? 'Quitando…' : 'Desconectar'}</button></span>
          </div>
        ) : <button type="button" class="btn-texto" onClick={() => setQuitar(true)}>Desconectar</button>)}

        <p class="mini terciario">A Garmin solo va el plan de cada sesión: su nombre, los tramos o los ejercicios, las repeticiones, los kilos y los descansos. No leemos tus actividades, tu pulso ni tu sueño.</p>
      </div>
    </Hoja>
  );
}

function Paso({ n, titulo, children }) {
  return (
    <li class="conexion-paso">
      <span class="conexion-num num" aria-hidden="true">{n}</span>
      <div class="pila-s"><strong>{titulo}</strong><span class="peq">{children}</span></div>
    </li>
  );
}
