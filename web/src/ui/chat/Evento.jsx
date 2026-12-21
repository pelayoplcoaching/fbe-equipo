// (155, W9) Los eventos del chat: la tarjeta en la conversación («Voy» o «No puedo», el enlace, «Añadir al calendario») y la
// hoja con la que el coach lo manda. Doc del proyecto «claude/propuesta-whatsapp-pegatinas.md».
import { useRef, useState } from 'preact/hooks';
import { useApp, Icono, Hoja, Segmentos, descargar } from '../comunes.jsx';
import { cuandoEvento, estadoEvento, textoRespuesta, limpiarEvento, icsEventoChat, DURACIONES_EVENTO, MAX_TITULO_EVENTO } from '../../logica/chat-tanda2.js';
import { fechaMadrid, sumarDias } from '../../logica/fechas.js';

const nuevoId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// La tarjeta de un evento en el chat. yo: 'coach' | 'atleta'; conQuien: el nombre de la otra parte (para el calendario)
export function EventoChat({ c, yo, conQuien = '', alCambio }) {
  const { api, aviso } = useApp();
  const e = c.evento;
  const [resp, setResp] = useState(e.respuesta || null);
  const [ocupado, setOcupado] = useState(false);
  const estado = estadoEvento(e);
  const responder = async (r) => {
    const nueva = resp === r ? null : r;
    setOcupado(true);
    try { const x = await api.responderEventoChat(e.id, nueva); setResp(x || null); alCambio?.(); }
    catch (err) { aviso(err.message, 'error'); } finally { setOcupado(false); }
  };
  const alCalendario = async () => {
    const ok = await descargar(`evento-${String(e.empieza_en).slice(0, 10)}.ics`, icsEventoChat(e, { quien: conQuien }), 'text/calendar;charset=utf-8');
    if (!ok) aviso('No se ha podido descargar: prueba desde el navegador', 'error');
  };
  return (
    <div class={`cht2-evento cht2-evento-${estado}`}>
      <div class="cht2-evento-cab">
        <span class="cht2-evento-ico" aria-hidden="true"><Icono n="calendario" /></span>
        <span class="pila-xs">
          <strong class="cht2-evento-titulo">{e.titulo}</strong>
          <span class="peq cht2-evento-cuando">{cuandoEvento(e.empieza_en)} · {e.minutos} min{estado === 'ahora' ? ' · Ahora' : estado === 'pasado' ? ' · Ya pasó' : ''}</span>
        </span>
      </div>
      {yo === 'atleta' && estado !== 'pasado' && (
        <div class="cht2-evento-resp" role="group" aria-label="¿Vas?">
          <button type="button" class="btn btn-peq" aria-pressed={resp === 'voy' ? 'true' : 'false'} disabled={ocupado} onClick={() => responder('voy')}><Icono n="hecho" /> Voy</button>
          <button type="button" class="btn btn-peq" aria-pressed={resp === 'no' ? 'true' : 'false'} disabled={ocupado} onClick={() => responder('no')}><Icono n="cerrar" /> No puedo</button>
        </div>
      )}
      {yo === 'coach' && <p class={`mini cht2-evento-estado ${resp ? `cht2-r-${resp}` : ''}`}>{textoRespuesta(resp)}</p>}
      {yo === 'atleta' && estado === 'pasado' && resp && <p class="mini cht2-evento-estado">{resp === 'voy' ? 'Dijiste que ibas' : 'Dijiste que no podías'}</p>}
      {estado !== 'pasado' && (
        <div class="cht2-evento-acc">
          {e.enlace && <a class="btn btn-peq cht2-evento-enlace" href={e.enlace} target="_blank" rel="noopener noreferrer"><Icono n="enlace" /> Abrir el enlace<span class="sr"> (en otra pestaña)</span></a>}
          <button type="button" class="btn btn-peq plano" onClick={alCalendario}><Icono n="calendario" /> Añadir al calendario</button>
        </div>
      )}
    </div>
  );
}

// La hoja del coach: qué es, el día, la hora, cuánto dura y, si quiere, un enlace (su videollamada de siempre)
export function HojaEvento({ atletaId, para = '', alCerrar, alEnviado }) {
  const { api, aviso } = useApp();
  const hoy = fechaMadrid();
  const [titulo, setTitulo] = useState('Videollamada de revisión');
  const [dia, setDia] = useState(sumarDias(hoy, 1));
  const [hora, setHora] = useState('19:00');
  const [minutos, setMinutos] = useState(20);
  const [enlace, setEnlace] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cliente = useRef(nuevoId());
  const x = limpiarEvento({ titulo, dia, hora, minutos, enlace });
  async function enviar(ev) {
    ev?.preventDefault();
    if (x.error) { aviso(x.error, 'error'); return; }
    setEnviando(true);
    try {
      await api.crearEventoChat(atletaId, { ...x, clienteId: cliente.current });
      aviso('Evento enviado');
      alEnviado?.();
    } catch (err) { aviso(err.message, 'error'); } finally { setEnviando(false); }
  }
  const cambio = (f) => (e) => { cliente.current = nuevoId(); f(e.currentTarget.value); };
  return (
    <Hoja titulo={para ? `Evento para ${para}` : 'Nuevo evento'} alCerrar={alCerrar} medio>
      <form class="pila" onSubmit={enviar}>
        <div class="campo"><label for="evento-titulo">Qué es</label>
          <input id="evento-titulo" class="entrada" maxLength={MAX_TITULO_EVENTO} required value={titulo} onInput={cambio(setTitulo)} /></div>
        <div class="fila cht2-evento-dia">
          <div class="campo"><label for="evento-dia">Día</label>
            <input id="evento-dia" class="entrada" type="date" min={hoy} max={sumarDias(hoy, 365)} required value={dia} onInput={cambio(setDia)} /></div>
          <div class="campo"><label for="evento-hora">Hora</label>
            <input id="evento-hora" class="entrada" type="time" required value={hora} onInput={cambio(setHora)} /></div>
        </div>
        <div class="campo"><span class="peq" id="evento-dura">Cuánto dura</span>
          <Segmentos opciones={DURACIONES_EVENTO.map((m) => [m, `${m} min`])} valor={minutos} etiqueta="Cuánto dura" alCambiar={(v) => { if (v != null) { cliente.current = nuevoId(); setMinutos(v); } }} /></div>
        <div class="campo"><label for="evento-enlace">Enlace (opcional)</label>
          <input id="evento-enlace" class="entrada" type="url" inputMode="url" placeholder="https://…" value={enlace} onInput={cambio(setEnlace)} />
          <span class="mini secundario">El de tu videollamada, por ejemplo. Le sale un botón para abrirlo.</span></div>
        {x.error && (titulo || enlace) && <p class="mini cht2-error" role="alert">{x.error}</p>}
        <p class="mini secundario">Le llega al chat con «Voy» y «No puedo», y puede añadirlo a su calendario (con un aviso una hora antes).</p>
        <button class="btn btn-primario" disabled={enviando || !!x.error}><Icono n="enviar" /> Enviar el evento</button>
      </form>
    </Hoja>
  );
}
