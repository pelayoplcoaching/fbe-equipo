// «Borrar mi cuenta» (Perfil → Cuenta; migración 112). Apple obliga a poder pedirlo desde la app (norma 5.1.1(v)); Pelayo
// prefiere que le llegue la solicitud y cerrarla él en unos días (29/11/2026). Aquí se pide (con un motivo, si quiere) o se
// anula mientras esté pendiente. Sin la 112, o en la demo, dice qué hacer. Va en su propio trozo (Perfil.jsx, perezoso).
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Cargando } from '../comunes.jsx';
import { fmtConDia, fechaMadrid } from '../../logica/fechas.js';
import { CORREO_CONTACTO, esPorSuCuenta } from '../../logica/esencial.js';
import { miSolicitud, solicitar, anular } from '../../datos/api-borrado.js';

export function HojaBorrarCuenta({ alCerrar }) {
  const { backend, aviso, modo, atleta } = useApp();
  const quien = esPorSuCuenta(atleta) ? 'Pelayo' : 'Tu coach';
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [seguro, setSeguro] = useState(false);
  const estado = useCarga(() => (modo === 'demo' ? Promise.resolve(null) : miSolicitud(backend)), []);
  const s = estado.datos;

  async function pedir() {
    if (modo === 'demo') { aviso('En la demo no se pide nada: en tu cuenta, aquí se enviaría la solicitud'); return; }
    setOcupado(true);
    try { await solicitar(backend, motivo); aviso('Solicitud enviada'); estado.recargar(true); setSeguro(false); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  async function quitar() {
    setOcupado(true);
    try { await anular(backend); aviso('Solicitud anulada: tu cuenta sigue como estaba'); estado.recargar(true); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }

  return (
    <Hoja titulo="Borrar mi cuenta" alCerrar={alCerrar}>
      <div class="pila borrar-cuenta">
        {estado.cargando && !estado.datos ? <Cargando /> : s === 'sin112' ? (
          <p class="peq">Para borrar tu cuenta y tus datos, escribe a <strong>{CORREO_CONTACTO}</strong> desde el correo con el que entras en la app.</p>
        ) : s?.id ? (
          <>
            <p class="peq"><Icono n="hecho" /> Pediste borrar tu cuenta el {fmtConDia(fechaMadrid(new Date(s.creada_en)))}. {quien} la borrará, con todos tus datos, en los próximos días.</p>
            <p class="peq secundario">Hasta entonces puedes seguir usando la app. Si cambias de idea, anúlala.</p>
            <button type="button" class="btn" disabled={ocupado} onClick={quitar}>Anular la solicitud</button>
          </>
        ) : (
          <>
            <p class="peq">{quien} borrará tu cuenta y todos tus datos (entrenos, check-ins, mensajes, fotos y vídeos) en los próximos días. No se puede deshacer.</p>
            <p class="peq secundario">Si quieres guardarlos, antes descárgalos en «Descargar mis datos».</p>
            <label class="pila-s">
              <span class="peq">¿Por qué te vas? (opcional)</span>
              <textarea rows="3" maxLength={500} value={motivo} onInput={(e) => setMotivo(e.currentTarget.value)} />
            </label>
            {seguro ? (
              <div class="nota pila-s">
                <span class="peq">¿Seguro? Cuando la borren, no se puede recuperar.</span>
                <span class="fila"><button type="button" class="btn btn-peq" onClick={() => setSeguro(false)}>Cancelar</button><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={pedir}>Sí, pedir que la borren</button></span>
              </div>
            ) : <button type="button" class="btn btn-peligro" onClick={() => setSeguro(true)}><Icono n="basura" /> Pedir que borren mi cuenta</button>}
          </>
        )}
      </div>
    </Hoja>
  );
}
