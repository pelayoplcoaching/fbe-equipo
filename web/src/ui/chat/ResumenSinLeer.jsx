// (mensajes con la app oficial, F30) «Resumir lo que no has leído»: en el chat del coach, con 5 mensajes o más sin leer de un
// atleta, en la app de iPhone con Apple Intelligence, el propio iPhone resume lo que el atleta ha escrito. Solo con esos
// mensajes; el resumen no se guarda (en memoria mientras la app está abierta) y no sale del móvil. Como «Resumir el hilo» de la
// comunidad (ui/ResumenHilo.jsx). Fuera de la app, o en un iPhone sin el modelo, no sale nada.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Icono, useApp } from '../comunes.jsx';
import { esApp } from '../nativo.js';
import { ofrecerResumenChat, textoChatSinLeer, leerResumenChat, INSTRUCCIONES_CHAT } from '../../logica/chat-mas.js';

const ia = () => import('../../datos/ia-iphone.js');
const huella = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); };
const hechos = new Map();

export function ResumenSinLeer({ mensajes = [], nombre = 'El atleta' }) {
  const { aviso } = useApp();
  const ofrecer = ofrecerResumenChat(mensajes);
  const texto = useMemo(() => (ofrecer ? textoChatSinLeer(mensajes, nombre) : ''), [ofrecer, mensajes, nombre]);
  const clave = texto ? huella(texto) : null;
  const [modelo, setModelo] = useState(null);
  const [res, setRes] = useState(() => (clave && hechos.get(clave)) || null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!esApp() || !ofrecer) return undefined;
    let vivo = true;
    ia().then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, [ofrecer]);
  useEffect(() => { setRes((clave && hechos.get(clave)) || null); }, [clave]);
  if (!ofrecer || modelo !== 'si') return null;
  const resumir = async () => {
    setOcupado(true);
    try {
      const m = await ia();
      const r = await m.responder(INSTRUCCIONES_CHAT, texto, { tope: 300 });
      const leido = r ? leerResumenChat(r, texto) : null;
      if (leido) { hechos.set(clave, leido); setRes(leido); } else aviso('Tu iPhone no ha podido resumirlo', 'error');
    } catch { aviso('Tu iPhone no ha podido resumirlo', 'error'); }
    setOcupado(false);
  };
  return (
    <section class="msjr" aria-label="Lo que no has leído, resumido">
      {!res ? (
        <button type="button" class="btn btn-peq msjr-b" onClick={resumir} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
          <Icono n="estrella" /> {ocupado ? 'Resumiendo…' : 'Resumir lo que no has leído'}
        </button>
      ) : (
        <div class="pila-xs msjr-caja" aria-live="polite">
          <strong class="msjr-t"><Icono n="estrella" /> Lo que no has leído, resumido</strong>
          <ul class="pila-xs msjr-ideas">{res.ideas.map((f, i) => <li key={i} class="peq">{f}</li>)}</ul>
          {res.pide && <p class="peq msjr-pide"><strong>Te pide:</strong> {res.pide}</p>}
          <p class="mini terciario">Hecho por tu iPhone con lo que te ha escrito; no sale del móvil. Si algo importa, léelo entero.</p>
        </div>
      )}
    </section>
  );
}
