// (IA del iPhone, tercera tanda, 14/12/2026) «Contestar con tus frases»: en el iPhone del coach con Apple Intelligence, un
// botón junto al cuadro de escribir. El modelo del propio iPhone elige 2 o 3 de sus respuestas guardadas que encajan con lo
// último que ha escrito el atleta; tocar una la pone en el cuadro (con sus huecos rellenos) para retocarla y mandarla.
// Fuera de la app, o sin el modelo, no sale nada.
import { useEffect, useState } from 'preact/hooks';
import { useApp, Icono } from './comunes.jsx';
import { rellenarHuecos } from '../logica/mensajes.js';
import { candidatasRespuesta, INSTRUCCIONES_RESPUESTAS, textoParaElegir, leerElegidasRespuesta } from '../logica/ia-respuestas.js';

export function TusFrasesIA({ mensaje, datos = {}, alElegir, clase = '' }) {
  const { api } = useApp();
  const [modelo, setModelo] = useState(null);
  const [estado, setEstado] = useState(null);   // null | 'pensando' | { elegidas } | 'ninguna' | 'sin'
  useEffect(() => {
    let vivo = true;
    import('../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  useEffect(() => { setEstado(null); }, [mensaje]);
  if (modelo !== 'si' || !mensaje) return null;
  const rellenar = (t) => rellenarHuecos(t, datos);
  async function elegir() {
    setEstado('pensando');
    try {
      const lista = await api.respuestasGuardadas().catch(() => []);
      if (!lista?.length) { setEstado('sin'); return; }
      const cands = candidatasRespuesta(lista, mensaje);
      const ia = await import('../datos/ia-iphone.js');
      const r = await ia.responder(INSTRUCCIONES_RESPUESTAS, textoParaElegir(mensaje, cands), { tope: 20 });
      const elegidas = leerElegidasRespuesta(r, cands);
      setEstado(elegidas.length ? { elegidas } : 'ninguna');
    } catch { setEstado('ninguna'); }
  }
  return (
    <div class={`tf-ia pila-xs ${clase}`}>
      {(estado === null || estado === 'pensando') && (
        <button type="button" class="btn-texto mini tf-ia-b" onClick={elegir} disabled={estado === 'pensando'} aria-busy={estado === 'pensando' ? 'true' : undefined}>
          <Icono n="estrella" /> {estado === 'pensando' ? 'Buscando entre tus respuestas…' : 'Elegir de tus respuestas'}
        </button>
      )}
      {estado?.elegidas && (
        <div class="tf-ia-lista" role="group" aria-label="Tus respuestas que encajan">
          {estado.elegidas.map((r) => {
            const t = rellenar(r.texto);
            return (
              <button key={r.id || r.titulo} type="button" class="tf-ia-r" onClick={() => alElegir(t)}>
                {r.titulo && <strong class="peq">{r.titulo}</strong>}
                <span class="mini secundario">{t.length > 110 ? `${t.slice(0, 108)}…` : t}</span>
              </button>
            );
          })}
          <span class="mini terciario">Elegidas por tu iPhone de tus respuestas guardadas. Tócala para ponerla en el cuadro.</span>
        </div>
      )}
      {estado === 'ninguna' && <p class="mini terciario" role="status">Ninguna de tus respuestas guardadas encaja con este mensaje.</p>}
      {estado === 'sin' && <p class="mini terciario" role="status">Aún no tienes respuestas guardadas.</p>}
    </div>
  );
}
