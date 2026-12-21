// (21/12/2026, punto 12 de «claude/propuesta-alto-nivel-fable.md») «El bloque, en cinco líneas», arriba del informe de un bloque, solo para
// el coach: las cuentas (logica/bloque-resumido.js), con «Copiar», y en el iPhone con Apple Intelligence, lo que ha escrito en
// todo el bloque, resumido por el propio iPhone (al tocar; no se guarda). Su trozo aparte.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, copiar } from '../comunes.jsx';
import { esApp } from '../nativo.js';
import { lineasBloque, textoCopiar, textoDelBloque, INSTRUCCIONES_BLOQUE } from '../../logica/bloque-resumido.js';
import { leerResumen, TEXTO_RESPONDER } from '../../logica/ia-coach.js';
import { transcripcionDe } from '../chat/voz-textos.js';
import { hoyISO } from '../../logica/fechas.js';

const ia = () => import('../../datos/ia-iphone.js');

export function BloqueResumido({ r, atletaId, titulo }) {
  const { api, aviso } = useApp();
  const hoy = hoyISO();
  const d = useCarga(() => (api.loEscrito && atletaId ? api.loEscrito({ desde: r.inicio, hasta: r.fin < hoy ? r.fin : hoy, deVoz: transcripcionDe, atletaId }).catch(() => null) : Promise.resolve(null)), [atletaId, r.bloque.id]);
  const lineas = useMemo(() => lineasBloque(r, d.datos || null), [r, d.datos]);
  const [modelo, setModelo] = useState(null);
  const [res, setRes] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!esApp()) return undefined;
    let vivo = true;
    ia().then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const texto = useMemo(() => (d.datos ? textoDelBloque(d.datos) : null), [d.datos]);
  if (!lineas.length) return null;
  const resumir = async () => {
    setOcupado(true);
    try {
      const m = await ia();
      const x = await m.responder(INSTRUCCIONES_BLOQUE, texto, { tope: 400 });
      const leido = x ? leerResumen(x, texto) : null;
      if (leido) setRes(leido); else aviso('Tu iPhone no ha podido resumirlo', 'error');
    } catch { aviso('Tu iPhone no ha podido resumirlo', 'error'); }
    setOcupado(false);
  };
  return (
    <section class="panel panel-pad pila-s brs" aria-label="El bloque, resumido" aria-busy={d.cargando && !d.datos ? 'true' : undefined}>
      <div class="brs-cab"><h3>El bloque, resumido</h3>
        <button type="button" class="btn-texto mini" onClick={async () => aviso((await copiar(textoCopiar(titulo, r, lineas))) ? 'Copiado' : 'No se ha podido copiar')}><Icono n="copiar" /> Copiar</button></div>
      <ul class="brs-lista">{lineas.map((l) => <li key={l.k} class="peq">{l.t}</li>)}</ul>
      {modelo === 'si' && texto && !res && (
        <button type="button" class="btn btn-peq" onClick={resumir} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}><Icono n="estrella" /> {ocupado ? 'Resumiendo…' : 'Resumir lo que ha escrito'}</button>
      )}
      {res && (
        <div class="pila-xs" aria-live="polite">
          <strong class="peq">Lo que ha escrito</strong>
          {res.resumen.length > 0 && <ul class="brs-lista">{res.resumen.map((f, i) => <li key={i} class="peq">{f}</li>)}</ul>}
          {res.responder.map((x, i) => <p key={i} class="peq"><strong>{TEXTO_RESPONDER[x.tipo]}:</strong> {x.texto}</p>)}
          <p class="mini terciario">Hecho por tu iPhone con lo que ha escrito en el bloque; no sale del móvil.</p>
        </div>
      )}
    </section>
  );
}
