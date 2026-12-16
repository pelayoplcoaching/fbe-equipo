// (app de iPhone) Salud sin atajos: la hoja «Salud del iPhone» y «Apuntar en Salud» de la app (en la web, los de
// Conexiones.jsx, con los atajos). Se pide aparte y solo en la app (Conexiones.jsx, EnLaApp). (Rama app-android) En
// Android, la misma hoja con Health Connect (textosSalud), sin «Apuntar en Salud».
//   · «Conectar con Salud»: el iPhone pregunta qué datos compartir (una sola hoja: pasos, sueño, pulso en reposo y HRV, y
//     apuntar entrenos), se crea la clave y llegan los últimos 60 días (salud 5). Después se manda solo al abrir la app
//     (ui/salud-nativa.js; App.jsx). La clave es de este móvil y de esta cuenta.
//   · (salud 21-27) La hoja: cabecera con el corazón y el estado en una línea; cada dato en su fila con su icono, su color,
//     la cifra, de dónde llega y la minigráfica de 7 días (los días sin dato, como hueco); «Mandar ahora» con su anillo; la
//     primera vez, los días entrando uno a uno; los estados vacíos con su ilustración.
//   · (salud 20) Qué llega y qué no, dato a dato (con cómo dar el permiso que falta), lo que ve su coach y «Pausar el envío».
//   · (salud 12) «Apuntar cada sesión al terminar»: sin tocar nada, al acabar la sesión se apunta en Salud.
//   · «Apuntar en Salud», al terminar la sesión: directo, sin atajo. Una sesión se apunta una sola vez.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { tipoSalud } from '../../logica/integraciones.js';
import { conEntrenamiento } from '../../logica/nivel.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { hoyISO, sumarDias } from '../../logica/fechas.js';
import { queLlega, baseSalud, lecturaSalud, datoSalud } from '../../logica/salud-vista.js';
import { IcoSalud, MiniSalud, CifraSalud, scSalud } from '../salud-graficas.jsx';
import {
  conectarSaludNativa, sincronizarSaludNativa, saludNativaConectada, ultimoEnvioNativo, olvidarSaludNativa,
  guardarEntrenoEnSalud, esfuerzoEnSalud, entrenoEnSalud, marcarEntrenoEnSalud, saludEnPausa, pausarSalud, fuentesSalud,
  apuntarSolo, ponerApuntarSolo, abrirHealthConnect, textosSalud, cambiaMovil,
} from '../salud-nativa.js';
import { esAppAndroid, pluginNativo } from '../nativo.js';

// Dónde se cambian los permisos que se dieron (Salud no deja que la app los vea ni los cambie). (Android) Los textos según
// el móvil (Health Connect en Android), en ui/salud-nativa.js: textosSalud.
export { PERMISOS_SALUD, PERMISOS_HEALTH_CONNECT, textosSalud } from '../salud-nativa.js';

// «hace un momento», «hace 25 min», «hace 2 h», «ayer», «hace 3 días»
export function haceRato(iso, ahora = Date.now()) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return null;
  const min = Math.max(0, Math.round((ahora - t) / 60000));
  if (min < 2) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}

// (49) Qué es cada dato, a un toque
export const EXPLICA_SALUD = {
  sueno_min: 'Las horas que el reloj o el iPhone te cuentan dormido, sin el rato despierto en la cama.',
  pasos: 'Los pasos del día, contando el iPhone y el reloj sin repetirlos.',
  fc_reposo: 'Tu pulso cuando llevas un rato quieto: el reloj o el iPhone lo calculan a lo largo del día.',
  hrv: 'Cuánto varía el tiempo entre un latido y el siguiente. Es muy personal: compárala solo con la tuya.',
};

// (Android) lo mismo, con «el móvil» en vez de «el iPhone»
export const explicaSalud = (k, android = esAppAndroid()) => cambiaMovil(EXPLICA_SALUD[k], android);

function FilaDato({ d, base, fuentes }) {
  const [explica, setExplica] = useState(false);
  const u = d.ultimo;
  const falta = d.dias === 0;
  return (
    <li class="sld-fila" style={scSalud(d.color)} data-falta={falta ? '' : undefined}>
      <span class="sld-fila-ico"><IcoSalud k={d.k} /></span>
      <span class="sld-fila-txt">
        <span class="sld-fila-nombre">
          <b>{d.nombre}</b>
          <button type="button" class="sld-info" aria-expanded={explica ? 'true' : 'false'} aria-label={`Qué es: ${d.nombre}`} onClick={() => setExplica(!explica)}><Icono n="pregunta" /></button>
        </span>
        {falta ? <span class="mini terciario">No ha llegado nada en 7 días</span>
          : <span aria-label={`${lecturaSalud(d.k, u.v)}${u.fecha !== d.serie[d.serie.length - 1].fecha ? ', el último día con dato' : ''}`}><CifraSalud k={d.k} v={u.v} /></span>}
        {fuentes?.length > 0 && !falta && <span class="sld-origen">Desde {fuentes.slice(0, 2).join(' y ')}</span>}
      </span>
      <MiniSalud k={d.k} serie={d.serie} base={base} />
      {explica && <p class="sld-explica" style={scSalud(d.color)}>{explicaSalud(d.k)}</p>}
    </li>
  );
}

export function HojaSaludApp({ estado, salud, alCerrar }) {
  const { api, atleta, aviso, modo, propio } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [hecho, setHecho] = useState(false);
  const [recien, setRecien] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [, setVuelta] = useState(0);
  const hoy = hoyISO();
  const aqui = saludNativaConectada(atleta?.id);
  const pausa = aqui && saludEnPausa(atleta?.id);
  const activa = !!estado.salud?.activa || aqui;
  // 35 días: los 7 de las filas y las 4 semanas de antes para su banda
  const dias = useCarga(() => (activa ? api.saludDiaria(atleta.id, sumarDias(hoy, -35), hoy).then((r) => r?.dias || []).catch(() => []) : Promise.resolve([])), [activa]);
  const ultimo = ultimoEnvioNativo(atleta?.id);
  const fuentes = fuentesSalud(atleta?.id);
  const filas = useMemo(() => (dias.datos ? queLlega(dias.datos, hoy) : []), [dias.datos, hoy]);
  const faltan = filas.filter((f) => f.dias === 0);
  const [solo, setSolo] = useState(() => apuntarSolo(atleta?.id));
  const android = esAppAndroid();
  const { n: N, hoja: HOJA, movil: MOVIL, permisos: PERMISOS } = textosSalud(android);

  async function conectar() {
    if (modo === 'demo') { aviso(`En la demo no se conecta ${N} de verdad: en tu app, aquí te pediría permiso para leer ${N}`); return; }
    setOcupado(true);
    try {
      const r = await conectarSaludNativa(api, atleta.id);
      if (r?.error) aviso(`Conectada, pero aún no ha llegado nada: ${r.error}`, 'error');
      else aviso(r?.dias ? `Conectada: ${r.dias === 1 ? 'ha llegado 1 día' : `han llegado ${r.dias} días`} de ${N}` : `Conectada, pero no ha llegado nada: mira los permisos (${PERMISOS})`);
      if (r?.dias) setRecien(true);
      if (activa) dias.recargar(true);
      setVuelta((v) => v + 1);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  async function mandarAhora() {
    setOcupado(true); setHecho(false);
    try {
      const r = await sincronizarSaludNativa(api, atleta.id, { forzar: true });
      aviso(!r ? `Vuelve a conectar ${N}` : r.dias ? `${r.dias === 1 ? 'Enviado 1 día' : `Enviados ${r.dias} días`} de ${N}` : `No hay nada nuevo en ${N}: mira los permisos (${PERMISOS})`);
      if (r?.dias) setHecho(true);
      dias.recargar(true);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); setVuelta((v) => v + 1); }
  }
  function cambiarPausa() {
    pausarSalud(atleta.id, !pausa);
    aviso(!pausa ? `En pausa: no se manda nada nuevo de ${N}` : 'Reanudado: se mandará al abrir la app');
    setVuelta((v) => v + 1);
  }
  async function quitar() {
    setOcupado(true);
    try { await api.quitarIntegracion('salud', borrar); olvidarSaludNativa(); aviso(borrar ? 'Desconectada y borrado lo que llegó' : 'Desconectada'); alCerrar(); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  useEffect(() => { if (!hecho) return undefined; const t = setTimeout(() => setHecho(false), 2400); return () => clearTimeout(t); }, [hecho]);

  const textoEstado = !aqui ? (activa ? 'Te llega desde otro sitio' : `Sin conectar en este ${MOVIL}`)
    : pausa ? 'En pausa: no se manda nada' : `Conectada${ultimo ? ` · último envío ${haceRato(ultimo)}` : ''}`;
  const queVe = propio ? null : esPorSuCuenta(atleta)
    ? 'Lo usa la app para rellenarte el check-in y tus hábitos de pasos y de sueño.'
    : 'Tu coach ve lo mismo que tú: cada día, tus pasos, tu sueño, tu pulso en reposo y tu HRV, y sus medias en tu revisión semanal.';

  return (
    <Hoja titulo={HOJA} alCerrar={alCerrar}>
      <div class="pila conexiones salud-app">
        <div class="sld-cab">
          <span class="sld-cab-corazon" aria-hidden="true"><IcoSalud k="fc_reposo" /></span>
          <span class="sld-cab-txt">
            <span class="sld-estado" data-on={aqui && !pausa ? '' : undefined} data-pausa={pausa ? '' : undefined}>{textoEstado}</span>
            <span class="peq secundario salud-intro">Tu {MOVIL} le pasa a la app{android ? ', desde Health Connect,' : ''} tus <strong>pasos</strong>, cuánto has <strong>dormido</strong>, tu <strong>pulso en reposo</strong> y tu <strong>variabilidad (HRV)</strong>. Con tu permiso, se manda solo cada vez que abres la app.</span>
          </span>
        </div>

        {!salud ? (
          <div class="sld-vacio">
            <Imagen id="salud-vacio-permiso" clase="sld-vacio-img" tamanos="220px" />
            <p class="nota peq">Para traer datos de {N} hace falta tu consentimiento de datos de salud (en tu perfil, en Cuenta → Datos de salud).</p>
          </div>
        ) : aqui ? (
          <div class="pila-s salud-nativa">
            {filas.length > 0 && (
              <ul class={`sld-filas${recien ? ' sld-recien' : ''}`} aria-label="Lo que ha llegado en los 7 últimos días">
                {filas.map((f) => <FilaDato key={f.k} d={f} base={baseSalud(dias.datos || [], f.k, f.ultimo?.fecha || hoy)} fuentes={fuentes[f.k] || []} />)}
              </ul>
            )}
            {filas.length > 0 && faltan.length === filas.length && (
              <div class="sld-vacio">
                <Imagen id="salud-vacio-datos" clase="sld-vacio-img" tamanos="220px" />
                <p class="peq">Esta semana no ha llegado nada. {android ? 'Si acabas de conectar, mira que la app de tu reloj o de tus pasos comparta sus datos con Health Connect.' : 'Si acabas de conectar, abre la app Salud un momento y vuelve.'} Si sigue sin llegar, mira los permisos: {PERMISOS}.</p>
              </div>
            )}
            {faltan.length > 0 && faltan.length < filas.length && (
              <p class="nota peq">No llega {faltan.map((f) => datoSalud(f.k).corto.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' ni $1')}. Para darle el permiso: {PERMISOS}.</p>
            )}
            {!pausa && (
              <button type="button" class="btn sld-mandar" data-ocupado={ocupado ? '' : undefined} disabled={ocupado} onClick={mandarAhora}>
                {ocupado ? (
                  <svg class="sld-mandar-anillo" viewBox="0 0 24 24" aria-hidden="true"><circle class="sld-mandar-pista" cx="12" cy="12" r="9" /><circle class="sld-mandar-gira" cx="12" cy="12" r="9" /></svg>
                ) : <Icono n={hecho ? 'hecho' : 'enviar'} />}
                {ocupado ? 'Mandando…' : hecho ? 'Enviado' : 'Mandar ahora'}
              </button>
            )}
            {queVe && <p class="sld-ve">{queVe}</p>}
            <button type="button" class="btn btn-plano" aria-pressed={pausa ? 'true' : 'false'} onClick={cambiarPausa}><Icono n={pausa ? 'play' : 'pausa'} /> {pausa ? 'Reanudar el envío' : 'Pausar el envío'}</button>
            {pausa && <span class="mini terciario">En pausa no se manda nada nuevo. Lo que ya llegó se queda.</span>}
            {android && <button type="button" class="btn btn-plano" onClick={() => abrirHealthConnect()}><Icono n="ajustes" /> Abrir Health Connect</button>}
          </div>
        ) : (
          <div class="pila-s salud-nativa">
            <div class="sld-vacio">
              <Imagen id="salud-vacio-conectar" clase="sld-vacio-img" tamanos="220px" />
              <p class="peq secundario">{propio ? 'Así tus pasos y tu sueño se apuntan solos en tu ficha.' : esPorSuCuenta(atleta) ? 'Así el check-in viene relleno y tus pasos se apuntan solos en tus hábitos.' : 'Así el check-in viene relleno, tus pasos se apuntan solos en tus hábitos y tu coach ve cómo descansas sin preguntarte.'}</p>
            </div>
            {activa && <p class="nota peq">{android ? 'Ya te llega desde otro móvil. Si conectas aquí, se manda desde este y la clave anterior deja de valer.' : 'Ya te llega desde otro sitio (el atajo u otro móvil). Si conectas aquí, se manda desde este iPhone y la clave anterior deja de valer: puedes borrar el atajo y su automatización.'}</p>}
            <button type="button" class="btn btn-primario btn-grande" disabled={ocupado} onClick={conectar}><Icono n="pasos" /> Conectar con {N}</button>
            <span class="mini terciario">{android ? 'Android' : 'El iPhone'} te preguntará qué datos compartir: deja marcados los que quieras. Lo puedes cambiar cuando quieras ({PERMISOS}).</span>
          </div>
        )}

        {/* (Android) apuntar los entrenos, con el plugin propio de la app también en Android (FbeSaludPlugin.kt) */}
        {conEntrenamiento(atleta) && (!android || pluginNativo('FbeSalud')) && (
          <section class="pila-s conexion-otra">
            <h3 class="peq">Tus entrenos, en {N}</h3>
            <p class="peq secundario">{android ? 'Al terminar una sesión, toca «Apuntar en Health Connect» y queda como entreno de fuerza (o de cardio), con su duración.' : 'Al terminar una sesión, toca «Apuntar en Salud» y queda como entreno de fuerza (o de cardio) en Salud, con su duración. Cuenta para los anillos del Apple Watch.'}</p>
            <label class="fila conexion-check"><input type="checkbox" checked={solo} onChange={(e) => { const v = e.currentTarget.checked; ponerApuntarSolo(atleta.id, v); setSolo(v); }} /><span class="peq">Apuntar cada sesión al terminar, sin tocar nada</span></label>
          </section>
        )}

        {activa && (confirmar ? (
          <div class="nota pila-s">
            <span class="peq">{aqui ? `La app dejará de mandar tus datos de ${N}. Para quitarle también el permiso: ${PERMISOS}.` : 'El atajo dejará de poder mandar nada. Bórralo también de Atajos si ya no lo quieres.'}</span>
            <label class="fila conexion-check"><input type="checkbox" checked={borrar} onChange={(e) => setBorrar(e.currentTarget.checked)} /><span class="peq">Borrar también lo que ha llegado de {N} (y lo que puso en tus hábitos, si no lo has cambiado tú)</span></label>
            <span class="fila"><button type="button" class="btn btn-peq" onClick={() => setConfirmar(false)}>Cancelar</button><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={quitar}>Desconectar</button></span>
          </div>
        ) : <button type="button" class="btn btn-plano peligro" onClick={() => setConfirmar(true)}>Desconectar {N}</button>)}
      </div>
    </Hoja>
  );
}

// «Apuntar en Salud», al terminar la sesión: la primera vez, el iPhone pide permiso. (salud 12) Con «Apuntar cada sesión
// al terminar», se apunta solo al salir el resumen. (salud 39) Hecho: el check se dibuja y el corazón al lado.
export function ApuntarEnSaludApp({ sesion, resumen }) {
  const { aviso, atleta } = useApp();
  const [estado, setEstado] = useState(null);   // null | 'ocupado' | 'hecho'
  const minutos = resumen?.cardio?.minutos || resumen?.minutos || sesion.duracion_min || 60;
  const tipo = tipoSalud({ tipo: sesion.tipo, modalidad: resumen?.cardio?.modalidad });
  const que = tipo === 'fuerza' ? 'fuerza' : tipo === 'flexibilidad' ? 'flexibilidad' : 'entreno';
  const yaEstaba = entrenoEnSalud(sesion.id);
  const hecho = estado === 'hecho' || yaEstaba;
  // (Android) en Health Connect, sin los anillos del Apple Watch
  const android = esAppAndroid(), N = android ? 'Health Connect' : 'Salud';
  async function apuntar({ callado = false } = {}) {
    setEstado('ocupado');
    try {
      const r = await guardarEntrenoEnSalud({ nombre: sesion.nombre, minutos, tipo });
      marcarEntrenoEnSalud(sesion.id);
      // (nativas 3) y su esfuerzo, si lo ha dicho
      if (sesion.rpe_sesion != null) esfuerzoEnSalud({ inicio: r?.inicio, fin: r?.fin, rpe: sesion.rpe_sesion }).catch(() => {});
      setEstado('hecho');
      if (!callado) aviso(`Apuntado en ${N}`);
    } catch (e) { setEstado(null); if (!callado) aviso(e.message || `No se ha podido apuntar en ${N}`, 'error'); }
  }
  useEffect(() => { if (!yaEstaba && apuntarSolo(atleta?.id)) apuntar({ callado: true }); }, [sesion.id]);
  return (
    <p class="resumen-salud">
      {hecho ? <span class="peq resumen-salud-hecho" data-recien={estado === 'hecho' ? '' : undefined}><Icono n="hecho" /><IcoSalud k="fc_reposo" /> En {N}: {minutos} min de {que}</span>
        : <button type="button" class="btn" disabled={estado === 'ocupado'} onClick={() => apuntar()}><Icono n="pasos" /> Apuntar en {N}</button>}
      {!hecho && <span class="mini terciario">{minutos} min de {que}.{android ? '' : ' Cuenta para los anillos del Apple Watch.'}</span>}
    </p>
  );
}
