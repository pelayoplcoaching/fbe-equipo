// (IA del iPhone, tercera tanda, 14/12/2026) «Cuéntale a tu coach cómo ha ido»: tras dictar la nota de la sesión, en el
// iPhone con Apple Intelligence, «Dejarla en limpio». El modelo del propio iPhone quita muletillas y repeticiones; la
// nota limpia sale debajo para verla y elegir: «Usar esta» o «Dejar la mía». Nada se guarda hasta que guarda la sesión.
import { useEffect, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { INSTRUCCIONES_NOTA, merecePulir, notaEnLimpio } from '../../logica/ia-nota.js';

export function NotaEnLimpio({ texto, alUsar }) {
  const [modelo, setModelo] = useState(null);
  const [estado, setEstado] = useState(null);   // null | 'pensando' | { limpia, de } | { fallo, de }
  useEffect(() => {
    let vivo = true;
    import('../../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (modelo !== 'si' || !merecePulir(texto)) return null;
  const vigente = estado && estado !== 'pensando' && estado.de === texto ? estado : null;
  async function limpiar() {
    const de = texto;
    setEstado('pensando');
    const ia = await import('../../datos/ia-iphone.js').catch(() => null);
    const r = ia ? await ia.responder(INSTRUCCIONES_NOTA, de, { tope: 600 }).catch(() => null) : null;
    const limpia = notaEnLimpio(r, de);
    setEstado(limpia ? { limpia, de } : { fallo: true, de });
  }
  return (
    <div class="nota-limpia pila-xs" aria-live="polite">
      {!vigente && (
        <button type="button" class="btn-texto mini nl-b" onClick={limpiar} disabled={estado === 'pensando'} aria-busy={estado === 'pensando' ? 'true' : undefined}>
          <Icono n="estrella" /> {estado === 'pensando' ? 'Poniéndola en limpio…' : 'Dejarla en limpio con tu iPhone'}
        </button>
      )}
      {vigente?.limpia && (
        <div class="nl-caja pila-s">
          <span class="mini terciario">Así queda, con lo que has dicho y nada más:</span>
          <p class="peq nl-texto">{vigente.limpia}</p>
          <div class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" onClick={() => { alUsar(vigente.limpia); setEstado(null); }}><Icono n="hecho" /> Usar esta</button>
            <button type="button" class="btn btn-peq" onClick={() => setEstado({ fallo: false, de: '' })}>Dejar la mía</button>
          </div>
        </div>
      )}
      {vigente?.fallo && <p class="mini terciario" role="status">No ha salido mejor que la tuya: se queda como la has dictado.</p>}
    </div>
  );
}
