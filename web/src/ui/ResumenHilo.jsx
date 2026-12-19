// (A2 #11, 19/12/2026) «Resumir el hilo»: en los comentarios de una publicación con un hilo largo (8 comentarios o más), en la
// app de iPhone con Apple Intelligence, el propio iPhone hace un resumen de lo que hay escrito. Solo con lo que ya ve quien lo
// pide; el resumen no se guarda (se queda en memoria mientras la app está abierta) y no sale del móvil. Fuera de la app, o
// en un iPhone sin el modelo, no sale nada.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Icono, useApp } from './comunes.jsx';
import { esApp } from './nativo.js';
import { ofrecerResumen, textoHilo, leerResumenHilo, INSTRUCCIONES_HILO } from '../logica/resumen-hilo.js';

const ia = () => import('../datos/ia-iphone.js');
const huella = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); };
// lo ya resumido en esta visita (por publicación y por lo escrito): si llega un comentario nuevo, se puede volver a resumir
const hechos = new Map();

export function ResumenHilo({ post, comentarios = [] }) {
  const { aviso } = useApp();
  const ofrecer = ofrecerResumen(comentarios);
  const texto = useMemo(() => (ofrecer ? textoHilo(post, comentarios) : ''), [ofrecer, post, comentarios]);
  const clave = texto ? `${post.id}:${huella(texto)}` : null;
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
      const r = await m.responder(INSTRUCCIONES_HILO, texto, { tope: 300 });
      const leido = r ? leerResumenHilo(r, texto) : null;
      if (leido) { hechos.set(clave, leido); setRes(leido); } else aviso('Tu iPhone no ha podido resumirlo', 'error');
    } catch { aviso('Tu iPhone no ha podido resumirlo', 'error'); }
    setOcupado(false);
  };
  return (
    <section class="c19-rh" aria-label="El hilo, resumido">
      {!res ? (
        <button type="button" class="btn btn-peq c19-rh-b" onClick={resumir} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
          <Icono n="estrella" /> {ocupado ? 'Resumiendo…' : 'Resumir el hilo con tu iPhone'}
        </button>
      ) : (
        <div class="pila-xs c19-rh-caja" aria-live="polite">
          <strong class="c19-rh-t"><Icono n="estrella" /> El hilo, resumido</strong>
          <ul class="pila-xs c19-rh-ideas">{res.ideas.map((f, i) => <li key={i} class="peq">{f}</li>)}</ul>
          {res.respuesta && <p class="peq c19-rh-resp"><strong>Respuesta:</strong> {res.respuesta}</p>}
          <p class="mini terciario">Hecho por tu iPhone con lo escrito en el hilo; no sale del móvil. Si algo importa, léelo entero.</p>
        </div>
      )}
    </section>
  );
}
