// (155, W8) El aviso de ausencia del coach, como en WhatsApp Business: hasta qué día estás fuera y una nota corta. A tus
// atletas les sale como una franja encima de su chat (no es un mensaje automático) y se quita sola pasado ese día.
import { useState } from 'preact/hooks';
import { useApp, Icono, Hoja } from '../comunes.jsx';
import { Escena } from '../Escena.jsx';
import { fechaMadrid, sumarDias } from '../../logica/fechas.js';
import { MAX_TEXTO_AUSENCIA, textoAusencia } from '../../logica/chat-tanda2.js';

export function HojaAusencia({ actual = null, nombre = 'Pelayo', alCerrar, alCambio }) {
  const { api, aviso } = useApp();
  const hoy = fechaMadrid();
  const [hasta, setHasta] = useState(actual?.hasta || sumarDias(hoy, 7));
  const [texto, setTexto] = useState(actual?.texto || '');
  const [ocupado, setOcupado] = useState(false);
  const valido = /^\d{4}-\d{2}-\d{2}$/.test(hasta) && hasta >= hoy && hasta <= sumarDias(hoy, 180) && texto.length <= MAX_TEXTO_AUSENCIA;
  const guardar = async (ev) => {
    ev?.preventDefault();
    if (!valido) { aviso('Elige un día de aquí a seis meses', 'error'); return; }
    setOcupado(true);
    try { await api.ponerAusencia({ hasta, texto }); aviso('Aviso de ausencia puesto'); alCambio?.(); alCerrar(); }
    catch (err) { aviso(err.message, 'error'); } finally { setOcupado(false); }
  };
  const quitar = async () => {
    setOcupado(true);
    try { await api.quitarAusencia(); aviso('Aviso de ausencia quitado'); alCambio?.(); alCerrar(); }
    catch (err) { aviso(err.message, 'error'); } finally { setOcupado(false); }
  };
  return (
    <Hoja titulo="Aviso de ausencia" alCerrar={alCerrar} medio>
      <Escena id="coach-ausencia" />
      <form class="pila" onSubmit={guardar}>
        <p class="peq secundario">A tus atletas les sale encima de su chat hasta ese día (incluido). No les manda ningún mensaje.</p>
        <div class="campo"><label for="ausencia-hasta">Estás fuera hasta el</label>
          <input id="ausencia-hasta" class="entrada" type="date" min={hoy} max={sumarDias(hoy, 180)} required value={hasta} onInput={(e) => setHasta(e.currentTarget.value)} /></div>
        <div class="campo"><label for="ausencia-texto">Una nota (opcional)</label>
          <textarea id="ausencia-texto" class="area" rows={2} maxLength={MAX_TEXTO_AUSENCIA} value={texto} placeholder="Si es urgente, escríbeme igual: lo miro una vez al día."
            onInput={(e) => setTexto(e.currentTarget.value)} />
          <span class="mini terciario">{texto.length}/{MAX_TEXTO_AUSENCIA}</span></div>
        {valido && (
          <div class="cht2-ausencia" aria-label="Así lo verán"><Icono n="sol" /><span class="pila-xs"><strong class="peq">{textoAusencia({ hasta }, nombre)}</strong>{texto.trim() && <span class="mini">{texto.trim()}</span>}</span></div>
        )}
        <div class="fila-envolver">
          <button class="btn btn-primario" disabled={ocupado || !valido}><Icono n="hecho" /> {actual ? 'Guardar' : 'Poner el aviso'}</button>
          {actual && <button type="button" class="btn" disabled={ocupado} onClick={quitar}><Icono n="cerrar" /> Quitarlo</button>}
        </div>
      </form>
    </Hoja>
  );
}
