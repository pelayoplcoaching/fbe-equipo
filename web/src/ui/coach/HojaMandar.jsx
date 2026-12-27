// (27/12/2026) Un mensaje ya escrito para un atleta, que el coach cambia antes de mandarlo por el chat. Pequeña y suelta: la de «Revisión
// semanal» (HojaLote) arrastraba sus estilos al arranque de todos al usarla desde otros trozos.
import { useState } from 'preact/hooks';
import { useApp, Hoja, Icono, useUnaVez } from '../comunes.jsx';

export function HojaMandar({ atletaId, titulo, texto, alCerrar }) {
  const { api, aviso } = useApp();
  const [t, setT] = useState(texto);
  const [ocupado, una] = useUnaVez();
  const enviar = () => una(async () => {
    try {
      await api.enviarMensaje(atletaId, { texto: t.trim(), autor: 'coach', clienteId: globalThis.crypto?.randomUUID?.() || `mandar-${Date.now()}` });
      aviso('Mensaje enviado'); alCerrar(true);
    } catch (e) { aviso(e?.message || 'No se ha podido enviar: vuelve a intentarlo', 'error'); }
  });
  return (
    <Hoja titulo={titulo} alCerrar={() => alCerrar(false)} ancho={560}>
      <div class="pila">
        <div class="campo"><label for="mandar-texto">El mensaje. Cámbialo si quieres.</label>
          <textarea id="mandar-texto" class="entrada" rows={7} maxLength={2000} value={t} onInput={(e) => setT(e.currentTarget.value)} /></div>
        <button type="button" class="btn btn-primario" disabled={ocupado || !t.trim()} onClick={enviar}><Icono n="enviar" /> {ocupado ? 'Enviando…' : 'Enviar por el chat'}</button>
      </div>
    </Hoja>
  );
}
