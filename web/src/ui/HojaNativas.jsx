// (Nativas, 14/12/2026) Ajustes → «Tu iPhone y tu reloj»: lo que la app hace con el iPhone y el Apple Watch (sin IA), con
// lo que se activa aquí (de esta cuenta, en este iPhone): bloquear con Face ID, tus sesiones en los anillos, la sesión de
// hoy en la pantalla bloqueada, tus calorías y tu proteína en Salud, tu ánimo en Salud, tu forma cardio y tu ciclo. Solo en
// la app.
import { useEffect, useState } from 'preact/hooks';
import { Hoja, Segmentos, useApp, Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { Interruptor } from './Interruptor.jsx';
import { pluginNativo } from './nativo.js';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
anadirImagenes(LISTA_TROZOS);

const PEDIR = [[0, 'Al momento'], [300, 'A los 5 min'], [3600, 'A la hora']];
const NOMBRE_BIOMETRIA = { faceID: 'Face ID', touchID: 'Touch ID', opticID: 'Optic ID', codigo: 'el código del iPhone' };

// (belleza de lo nuevo, 14/12/2026, noche) Cada fila: su ilustración (o, mientras no llega la suya, la de reserva), en
// verde suave si está activada, lo que falta en una pastilla y, en «Y ya lo hace», un sello de hecho sobre la ilustración
function Fila({ ilu, reserva = null, titulo, texto, falta = null, on = false, ya = false, children = null }) {
  const id = ilu && hayImagen(ilu) ? ilu : reserva && hayImagen(reserva) ? reserva : null;
  return (
    <li class={`fila nat-fila${on ? ' nat-on' : ''}${ya ? ' nat-ya-fila' : ''}`}>
      {id && <span class="nat-ilu"><Imagen id={id} clase="ico-ilu" tamanos="44px" />{(on || ya) && <span class="nat-sello" aria-hidden="true"><Icono n="hecho" /></span>}</span>}
      <span class="pila-xs" style="flex:1;min-width:0">
        <strong>{titulo}</strong>
        {texto && <span class="peq secundario">{texto}</span>}
        {falta && <span class="mini nat-falta"><Icono n="alerta" />{falta}</span>}
        {children}
      </span>
    </li>
  );
}

export function HojaNativas({ coach = false, alCerrar }) {
  const { api, atleta, aviso } = useApp();
  const id = atleta?.id || null;
  const conCoach = !coach && atleta?.modalidad !== 'por_su_cuenta';
  const [cam, setCam] = useState(null);       // { fps, bloqueada }
  const [bloq, setBloq] = useState(null);     // { activo, tras, tipo }
  const [anillos, setAnillos] = useState(null); // { si, reloj, iphone }
  const [vivo, setVivo] = useState(false);
  const [ex, setEx] = useState({});
  const [salud, setSalud] = useState(false);
  const [confCiclo, setConfCiclo] = useState(false);
  // (1.0.4) la perimenopausia y la menopausia: ¿la puede leer este iPhone? (iOS 27) y su confirmación
  const [meno, setMeno] = useState(null);
  const [confMeno, setConfMeno] = useState(false);
  const A = pluginNativo('FbeApp'), S = pluginNativo('FbeSalud');
  useEffect(() => {
    let vivoH = true;
    Promise.resolve(A?.camaraCapacidad?.()).then((c) => { if (vivoH && c) setCam(c); }).catch(() => {});
    Promise.resolve(A?.bloqueoEstado?.()).then((b) => { if (vivoH && b) setBloq(b); }).catch(() => {});
    if (!coach) {
      Promise.resolve(S?.anillosEstado?.()).then((x) => { if (vivoH && x) setAnillos(x); }).catch(() => {});
      if (S?.menopausiaDisponible) Promise.resolve(S.menopausiaDisponible()).then((x) => { if (vivoH) setMeno({ si: !!x?.si }); }).catch(() => {});
      import('./nativas-app.js').then((m) => { if (vivoH) setVivo(m.vivoHoyPuesto(id)); }).catch(() => {});
      import('./salud-nativa.js').then((m) => { if (vivoH) { setEx(m.extrasSalud(id)); setSalud(m.saludNativaConectada(id)); } }).catch(() => {});
    }
    return () => { vivoH = false; };
  }, []);

  const ponerBloqueo = async (activo, tras = bloq?.tras ?? 300) => {
    try { const r = await A.bloqueoPoner({ activo, tras }); setBloq({ ...bloq, activo: !!r?.activo, tras: r?.tras ?? tras }); } catch { aviso('No se ha podido cambiar el bloqueo', 'error'); }
  };
  const ponerAnillos = async (si) => {
    try { await S.anillosPoner({ si }); setAnillos({ ...anillos, si }); } catch { aviso('No se ha podido cambiar', 'error'); }
  };
  const ponerVivo = async (si) => {
    const m = await import('./nativas-app.js');
    const r = await m.ponerVivoHoy(api, id, si).catch(() => ({ ok: false }));
    if (r.ok) { setVivo(si); return; }
    aviso(r.motivo === 'avisos' ? 'Primero, activa las notificaciones en este iPhone (Ajustes → Notificaciones).' : r.motivo === 'version' ? 'Actualiza la app para usarlo.' : 'No se ha podido activar', 'error');
  };
  const ponerExtra = async (k, si) => {
    const m = await import('./salud-nativa.js');
    setEx(m.ponerExtraSalud(id, k, si));
    if (si && k === 'comida') m.comidaASalud(api, id).catch(() => {});
    if (si && (k === 'vo2' || k === 'ciclo' || k === 'meno') && m.saludNativaConectada(id)) m.sincronizarSaludNativa(api, id, { dias: 30, forzar: true }).catch(() => {});
    if (!si && k === 'ciclo') Promise.resolve(api.cicloOlvidar?.()).catch(() => {});
    if (!si && k === 'meno') Promise.resolve(api.menopausiaOlvidar?.()).catch(() => {});
  };

  const bio = NOMBRE_BIOMETRIA[bloq?.tipo] || 'Face ID';
  const sinCodigo = bloq?.tipo === 'no';
  const lenta = cam?.fps >= 60;
  return (
    <Hoja titulo="Tu iPhone y tu reloj" alCerrar={alCerrar}>
      <div class="pila-s nat-hoja">
        {hayImagen('nat-cabecera') && <Imagen id="nat-cabecera" clase="nat-cab-img" tamanos="(min-width: 720px) 640px, 100vw" />}
        <p class="peq">Lo que hace la app con tu iPhone y tu Apple Watch. Lo que actives aquí vale para este iPhone.</p>
        {!coach && (
          <>
            <h3 class="etq nat-etq"><Icono n="disco" />En el gimnasio</h3>
            <ul class="lista pila-xs nat-grupo">
              <Fila ilu="nat-camara-bloqueada" titulo="Grabar la serie con el iPhone bloqueado"
                texto="Añade el botón «Grabar la serie» a la pantalla bloqueada, al Centro de control o al botón de Acción: abre la cámara lenta sin desbloquear. Los vídeos te esperan en la app para enviárselos a tu coach."
                falta={cam && !cam.bloqueada ? 'Necesita iOS 18.' : null} />
              <Fila ilu="nat-camara-lenta" titulo="Cámara lenta de verdad"
                texto={`En «Grabar con guía», «Cámara lenta del iPhone» graba${lenta ? ` a ${cam.fps} fotogramas por segundo` : ' a cámara lenta'} y tu coach lo abre a cámara lenta.`}
                falta={cam && !lenta ? 'La cámara de este iPhone no llega a 60 fotogramas por segundo.' : null} />
              <Fila ilu="nat-anillos" on={!!anillos?.si} titulo="Tus sesiones en los anillos"
                texto="Tu sesión se guarda en Salud con su pulso, sus calorías y tu esfuerzo: con el Apple Watch o, sin él, con una banda de pulso en el iPhone. Cuenta para los anillos."
                falta={anillos && !anillos.reloj && !anillos.iphone ? 'Sin Apple Watch, necesita iOS 26.' : null}>
                {anillos && <Interruptor id="nat-anillos" texto="Guardar mis sesiones con su pulso" valor={!!anillos.si} alCambiar={ponerAnillos} />}
              </Fila>
              <Fila ilu="nat-tempo-reloj" titulo="El tempo en la muñeca"
                texto="Si la serie lleva tempo (por ejemplo, 3-1-1), toca «Tempo» en el Apple Watch: un toque distinto al bajar, en la pausa y al subir." />
              <Fila ilu="nat-reloj-solo" titulo="El Apple Watch sin el iPhone"
                texto="Deja el iPhone en la taquilla: el reloj se lleva las series que vienen, las apuntas con «Hecha» y pasan a tu sesión al volver." />
              <Fila ilu="nat-esfera-reloj" titulo="Tu sesión en la esfera del reloj"
                texto="Añade «Sesión de hoy» y «Tu semana» a la esfera del Apple Watch o al Smart Stack." />
            </ul>
            <h3 class="etq nat-etq"><Icono n="movil" />Sin abrir la app</h3>
            <ul class="lista pila-xs nat-grupo">
              <Fila ilu="nat-sesion-pantalla" on={!!vivo} titulo="La sesión de hoy en la pantalla bloqueada"
                texto="A la hora del recordatorio de tu sesión, aparece en la pantalla bloqueada con «Empezar»."
                falta="Necesita iOS 17.2 y las notificaciones activadas en este iPhone.">
                <Interruptor id="nat-vivo" texto="Ponerla en la pantalla bloqueada" valor={vivo} alCambiar={ponerVivo} />
              </Fila>
              {/* (Pelayo, 14/12/2026: «según tu criterio») el widget Hoy, al momento con el aviso de la sesión o del plan */}
              <Fila ilu="nat-widget-hoy" reserva="nat-widgets-instante" titulo="Tu widget Hoy, al momento"
                texto="Con el aviso de tu sesión de hoy o de tu plan nuevo, el widget Hoy enseña la sesión que toca, sin abrir la app." />
            </ul>
          </>
        )}
        <h3 class="etq nat-etq"><Icono n={coach ? 'movil' : 'candado'} />{coach ? 'Tu iPhone' : 'Tu privacidad'}</h3>
        <ul class="lista pila-xs nat-grupo">
          <Fila ilu="nat-face-id" on={!!bloq?.activo} titulo={`Bloquear con ${bio}`}
            texto={`Al volver a la app, te pide ${bio}. Mientras está cerrada, no se ve tu chat, tus fotos ni tus datos de salud.`}
            falta={sinCodigo ? 'Pon un código en el iPhone para poder usarlo.' : null}>
            {bloq && !sinCodigo && <Interruptor id="nat-bloqueo" texto={`Pedir ${bio}`} valor={!!bloq.activo} alCambiar={(v) => ponerBloqueo(v)} />}
            {bloq?.activo && <Segmentos opciones={PEDIR} valor={bloq.tras} etiqueta="Cuándo pedirlo" alCambiar={(v) => v != null && ponerBloqueo(true, v)} />}
          </Fila>
          {coach && (
            <Fila ilu="nat-widgets-instante" titulo="Widgets al momento"
              texto="Cuando un atleta termina una sesión, manda su check-in o un vídeo, tu widget «Por revisar» se pone al día solo, sin abrir la app." />
          )}
        </ul>
        {!coach && (
          <>
            <h3 class="etq nat-etq"><Icono n="pasos" />Salud</h3>
            <ul class="lista pila-xs nat-grupo">
              <Fila ilu="nat-escribir-salud" on={!!ex.comida} titulo="Tus calorías y tu proteína, en Salud" texto="Lo que apuntas cada día de comida va también a Salud.">
                <Interruptor id="nat-comida" texto="Apuntarlas en Salud" valor={!!ex.comida} alCambiar={(v) => ponerExtra('comida', v)} />
              </Fila>
              {/* (Pelayo, 14/12/2026: «según tu criterio») el ánimo del check-in, como estado de ánimo de Salud (iOS 18) */}
              <Fila ilu="nat-animo-salud" reserva="beneficio-animo" on={!!ex.animo} titulo="Tu ánimo, en Salud" texto="El ánimo que marcas en el check-in va también a Salud, como estado de ánimo."
                falta={cam && !cam.bloqueada ? 'Necesita iOS 18.' : null}>
                <Interruptor id="nat-animo" texto="Apuntarlo en Salud" valor={!!ex.animo} desactivado={!!(cam && !cam.bloqueada)} alCambiar={(v) => ponerExtra('animo', v)} />
              </Fila>
              <Fila ilu="salud-vo2" on={!!ex.vo2} titulo="Tu forma cardio"
                texto={`El VO2max que calcula tu Apple Watch va con lo demás de Salud${conCoach ? ' y lo ve tu coach' : ''}.`}
                falta={!salud ? 'Primero, conecta Salud en Progreso.' : null}>
                <Interruptor id="nat-vo2" texto="Mandar mi VO2max" valor={!!ex.vo2} desactivado={!salud} alCambiar={(v) => ponerExtra('vo2', v)} />
              </Fila>
              <Fila ilu="nat-ciclo" on={!!ex.ciclo} titulo="Tu ciclo"
                texto={`Solo si quieres: el día de tu ciclo, contado desde la regla que apuntas en Salud, va con lo demás de Salud${conCoach ? ' y lo ve tu coach' : ''}. Si lo quitas, se borra.`}
                falta={!salud ? 'Primero, conecta Salud en Progreso.' : null}>
                {confCiclo ? (
                  <span class="fila-envolver nat-confirma">
                    <button type="button" class="btn btn-peq btn-primario" onClick={() => { setConfCiclo(false); ponerExtra('ciclo', true); }}>Sí, mandarlo</button>
                    <button type="button" class="btn btn-peq" onClick={() => setConfCiclo(false)}>Cancelar</button>
                  </span>
                ) : <Interruptor id="nat-ciclo" texto="Mandar el día de mi ciclo" valor={!!ex.ciclo} desactivado={!salud} alCambiar={(v) => (v ? setConfCiclo(true) : ponerExtra('ciclo', false))} />}
              </Fila>
              {/* (1.0.4) la perimenopausia y la menopausia que apunta en Salud (iOS 27), solo si lo activa, con confirmación */}
              {meno && (
                <Fila ilu="nat-menopausia" reserva="nat-ciclo" on={!!ex.meno} titulo="Perimenopausia y menopausia"
                  texto={`Solo si quieres: si apuntas en Salud que estás en la perimenopausia o en la menopausia, va con lo demás de Salud${conCoach ? ' y lo ve tu coach' : ''}. Si lo quitas, se borra.`}
                  falta={!meno.si ? 'Necesita iOS 27.' : !salud ? 'Primero, conecta Salud en Progreso.' : null}>
                  {confMeno ? (
                    <span class="fila-envolver nat-confirma">
                      <button type="button" class="btn btn-peq btn-primario" onClick={() => { setConfMeno(false); ponerExtra('meno', true); }}>Sí, mandarlo</button>
                      <button type="button" class="btn btn-peq" onClick={() => setConfMeno(false)}>Cancelar</button>
                    </span>
                  ) : <Interruptor id="nat-meno" texto="Mandarlo con lo de Salud" valor={!!ex.meno} desactivado={!salud || !meno.si} alCambiar={(v) => (v ? setConfMeno(true) : ponerExtra('meno', false))} />}
                </Fila>
              )}
            </ul>
            <h3 class="etq nat-etq"><Icono n="estrella" />Y ya lo hace</h3>
            <ul class="lista pila-xs nat-grupo nat-ya">
              <Fila ilu="nat-hecha-fuera" ya titulo="«Hecha» sin abrir la app" texto="Apunta la serie desde la pantalla bloqueada, la isla o el Apple Watch." />
              <Fila ilu="nat-subida-fondo" ya titulo="Tus vídeos se suben solos" texto="Aunque bloquees el iPhone o salgas de la app." />
              <Fila ilu="nat-escuchar" ya titulo="Escuchar con el iPhone bloqueado" texto="Las guías, los apuntes y los protocolos, con la voz del iPhone." />
              <Fila ilu="nat-accesos-icono" ya titulo="Atajos del icono" texto="Mantén pulsado el icono de la app para ir directo a lo que más usas." />
              <Fila ilu="nat-medicacion-salud" ya titulo="Tu medicación, desde Salud" texto="En «Tu medicación y el ejercicio», trae los medicamentos que elijas de Salud." />
            </ul>
          </>
        )}
      </div>
    </Hoja>
  );
}
