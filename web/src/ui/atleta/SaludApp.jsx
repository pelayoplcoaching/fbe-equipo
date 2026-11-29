// (app de iPhone) Salud sin atajos: la hoja «Salud del iPhone» y «Apuntar en Salud» de la app (en la web, los de
// Conexiones.jsx, con los atajos). Se pide aparte y solo en la app (Conexiones.jsx, EnLaApp).
//   · «Conectar con Salud»: el iPhone pregunta qué datos compartir (una sola hoja: pasos, sueño, pulso en reposo y HRV, y
//     apuntar entrenos), se crea la clave y llegan los últimos 14 días. Después se manda solo al abrir la app
//     (ui/salud-nativa.js; App.jsx). La clave es de este móvil y de esta cuenta.
//   · «Apuntar en Salud», al terminar la sesión: directo, sin atajo. Una sesión se apunta una sola vez.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { TablaSalud } from './Conexiones.jsx';
import { haceDias, tipoSalud } from '../../logica/integraciones.js';
import { conEntrenamiento } from '../../logica/nivel.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import {
  conectarSaludNativa, sincronizarSaludNativa, saludNativaConectada, ultimoEnvioNativo, olvidarSaludNativa,
  guardarEntrenoEnSalud, entrenoEnSalud, marcarEntrenoEnSalud,
} from '../salud-nativa.js';

// Dónde se cambian los permisos que se dieron (Salud no deja que la app los vea ni los cambie)
export const PERMISOS_SALUD = 'en la app Salud, toca tu foto → Apps y servicios → FBE Equipo';

export function HojaSaludApp({ estado, salud, alCerrar }) {
  const { api, atleta, aviso, modo, propio } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [, setVuelta] = useState(0);
  const aqui = saludNativaConectada(atleta?.id);
  const activa = !!estado.salud?.activa || aqui;
  const dias = useCarga(() => (activa ? api.saludDiaria(atleta.id).then((r) => r?.dias || []).catch(() => []) : Promise.resolve([])), [activa]);
  const ultimo = ultimoEnvioNativo(atleta?.id);

  async function conectar() {
    if (modo === 'demo') { aviso('En la demo no se conecta Salud de verdad: en tu app, aquí te pediría permiso para leer Salud'); return; }
    setOcupado(true);
    try {
      const r = await conectarSaludNativa(api, atleta.id);
      if (r?.error) aviso(`Conectada, pero aún no ha llegado nada: ${r.error}`, 'error');
      else aviso(r?.dias ? `Conectada: ${r.dias === 1 ? 'ha llegado 1 día' : `han llegado ${r.dias} días`} de Salud` : `Conectada, pero no ha llegado nada: mira los permisos (${PERMISOS_SALUD})`);
      // (si ya estaba activa por el atajo, la tabla se vuelve a leer aquí; si no, al pasar a activa)
      if (activa) dias.recargar(true);
      setVuelta((v) => v + 1);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  async function mandarAhora() {
    setOcupado(true);
    try {
      const r = await sincronizarSaludNativa(api, atleta.id);
      aviso(!r ? 'Vuelve a conectar Salud' : r.dias ? `${r.dias === 1 ? 'Enviado 1 día' : `Enviados ${r.dias} días`} de Salud` : `No hay nada nuevo en Salud: mira los permisos (${PERMISOS_SALUD})`);
      dias.recargar(true);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); setVuelta((v) => v + 1); }
  }
  async function quitar() {
    setOcupado(true);
    try { await api.quitarIntegracion('salud', borrar); olvidarSaludNativa(); aviso(borrar ? 'Desconectada y borrado lo que llegó' : 'Desconectada'); alCerrar(); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }

  return (
    <Hoja titulo="Salud del iPhone" alCerrar={alCerrar}>
      <div class="pila conexiones salud-app">
        <Imagen id="salud-conexion" clase="franja-ilu franja-hoja franja-salud" tamanos="(min-width: 640px) 560px, 92vw" />
        <p class="peq secundario salud-intro">Tu iPhone le pasa a la app tus <strong>pasos</strong>, cuánto has <strong>dormido</strong>, tu <strong>pulso en reposo</strong> y tu <strong>variabilidad (HRV)</strong>. {propio ? 'Así tus pasos y tu sueño se apuntan solos en tu ficha.' : esPorSuCuenta(atleta) ? 'Así el check-in viene relleno y tus pasos se apuntan solos en tus hábitos.' : 'Así el check-in viene relleno, tus pasos se apuntan solos en tus hábitos y tu coach ve cómo descansas sin preguntarte.'} Con tu permiso, se manda solo cada vez que abres la app.</p>
        {!salud ? (
          <p class="nota peq">Para traer datos de Salud hace falta tu consentimiento de datos de salud (en tu perfil, en Cuenta → Datos de salud).</p>
        ) : aqui ? (
          <div class="pila-s salud-nativa">
            <p class="peq salud-nativa-ok"><Icono n="hecho" /> Conectada en este iPhone{ultimo ? ` · último envío ${haceDias(ultimo)}` : ''}.</p>
            <button type="button" class="btn" disabled={ocupado} onClick={mandarAhora}><Icono n="enviar" /> Mandar ahora</button>
            <span class="mini terciario">Si falta algún dato, revisa los permisos: {PERMISOS_SALUD}.</span>
          </div>
        ) : (
          <div class="pila-s salud-nativa">
            {activa && <p class="nota peq">Ya te llega desde otro sitio (el atajo u otro móvil). Si conectas aquí, se manda desde este iPhone y la clave anterior deja de valer: puedes borrar el atajo y su automatización.</p>}
            <button type="button" class="btn btn-primario btn-grande" disabled={ocupado} onClick={conectar}><Icono n="pasos" /> Conectar con Salud</button>
            <span class="mini terciario">El iPhone te preguntará qué datos compartir: deja marcados los que quieras. Lo puedes cambiar cuando quieras ({PERMISOS_SALUD}).</span>
          </div>
        )}

        {activa && dias.datos?.length > 0 && (
          <section class="pila-s">
            <h3 class="peq">Lo que ha llegado</h3>
            <TablaSalud dias={dias.datos.slice(0, 7)} />
          </section>
        )}

        {conEntrenamiento(atleta) && (
          <section class="pila-s conexion-otra">
            <h3 class="peq">Tus entrenos, en Salud</h3>
            <p class="peq secundario">Al terminar una sesión, toca «Apuntar en Salud» y queda como entreno de fuerza (o de cardio) en Salud, con su duración. Cuenta para los anillos del Apple Watch.</p>
          </section>
        )}

        {activa && (confirmar ? (
          <div class="nota pila-s">
            <span class="peq">{aqui ? `La app dejará de mandar tus datos de Salud. Para quitarle también el permiso: ${PERMISOS_SALUD}.` : 'El atajo dejará de poder mandar nada. Bórralo también de Atajos si ya no lo quieres.'}</span>
            <label class="fila conexion-check"><input type="checkbox" checked={borrar} onChange={(e) => setBorrar(e.currentTarget.checked)} /><span class="peq">Borrar también lo que ha llegado de Salud (y lo que puso en tus hábitos, si no lo has cambiado tú)</span></label>
            <span class="fila"><button type="button" class="btn btn-peq" onClick={() => setConfirmar(false)}>Cancelar</button><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={quitar}>Desconectar</button></span>
          </div>
        ) : <button type="button" class="btn btn-plano peligro" onClick={() => setConfirmar(true)}>Desconectar Salud</button>)}
      </div>
    </Hoja>
  );
}

// «Apuntar en Salud», al terminar la sesión: la primera vez, el iPhone pide permiso
export function ApuntarEnSaludApp({ sesion, resumen }) {
  const { aviso } = useApp();
  const [estado, setEstado] = useState(null);   // null | 'ocupado' | 'hecho'
  const minutos = resumen?.cardio?.minutos || resumen?.minutos || sesion.duracion_min || 60;
  const tipo = tipoSalud({ tipo: sesion.tipo, modalidad: resumen?.cardio?.modalidad });
  const que = tipo === 'fuerza' ? 'fuerza' : tipo === 'flexibilidad' ? 'flexibilidad' : 'entreno';
  const hecho = estado === 'hecho' || entrenoEnSalud(sesion.id);
  async function apuntar() {
    setEstado('ocupado');
    try {
      await guardarEntrenoEnSalud({ nombre: sesion.nombre, minutos, tipo });
      marcarEntrenoEnSalud(sesion.id);
      setEstado('hecho');
      aviso('Apuntado en Salud');
    } catch (e) { setEstado(null); aviso(e.message || 'No se ha podido apuntar en Salud', 'error'); }
  }
  return (
    <p class="resumen-salud">
      {hecho ? <span class="peq resumen-salud-hecho"><Icono n="hecho" /> En Salud: {minutos} min de {que}</span>
        : <button type="button" class="btn" disabled={estado === 'ocupado'} onClick={apuntar}><Icono n="pasos" /> Apuntar en Salud</button>}
      {!hecho && <span class="mini terciario">{minutos} min de {que}. Cuenta para los anillos del Apple Watch.</span>}
    </p>
  );
}
