// (IA del iPhone, tercera tanda, 14/12/2026) «El check-in, hablando»: en la app de iPhone con Apple Intelligence, el
// atleta cuenta su semana de viva voz (puede seguir hablando en varias veces) y su iPhone rellena las preguntas de las que
// ha hablado y «Algo más para tu coach» con sus palabras (logica/ia-checkin.js). Nada se envía: lleva al repaso para
// cambiar lo que haga falta y enviarlo él. Fuera de la app, o sin el modelo, no sale.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, useApp } from '../comunes.jsx';
import { instruccionesCheckin, leerCheckinHablado } from '../../logica/ia-checkin.js';
import { marcasDeTexto } from '../../logica/ia-coach.js';

// campos: las escalas que tiene su check-in; conSueno, conPeso, conNotas, conMolestias: si salen esas preguntas;
// alRellenar({ f, peso, rellenas }, { dolor }): pone lo dicho en el check-in y lleva al repaso
export function CheckinHablado({ campos = [], conSueno = false, conPeso = false, conNotas = true, conMolestias = false, alRellenar }) {
  const { aviso } = useApp();
  const [puede, setPuede] = useState(false);
  const [estado, setEstado] = useState(null);   // null | 'escuchando' | 'pensando' | 'oido'
  const [dicho, setDicho] = useState('');
  const [parcial, setParcial] = useState('');
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    import('../../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo.current) setPuede(e.modelo === 'si' && e.voz !== 'no'); }).catch(() => {});
    return () => { vivo.current = false; import('../../datos/ia-iphone.js').then((m) => m.pararEscucha()).catch(() => {}); };
  }, []);
  if (!puede) return null;
  async function escuchar() {
    const ia = await import('../../datos/ia-iphone.js');
    let voz = (await ia.estadoIA()).voz;
    if (voz === 'permiso') voz = await ia.pedirVoz();
    if (voz !== 'si') { aviso('Para contestar hablando, permite el micrófono y el reconocimiento de voz a FBE Equipo en Ajustes del iPhone', 'error'); return; }
    setEstado('escuchando'); setParcial('');
    const r = await ia.escuchar({ maxSeg: 60, pausa: 3, alParcial: (t) => { if (vivo.current) setParcial(t); } });
    if (!vivo.current) return;
    const nuevo = [dicho, r.texto || ''].filter(Boolean).join('. ').replace(/\s+/g, ' ').trim();
    setDicho(nuevo); setParcial('');
    setEstado(nuevo ? 'oido' : null);
    if (!r.texto && r.motivo !== 'otra') aviso('No se ha oído nada: prueba otra vez', 'error');
  }
  async function rellenar() {
    setEstado('pensando');
    const ia = await import('../../datos/ia-iphone.js').catch(() => null);
    const salida = ia ? await ia.responder(instruccionesCheckin(campos), dicho.slice(0, 1500), { tope: 400 }).catch(() => null) : null;
    if (!vivo.current) return;
    const res = leerCheckinHablado(salida, dicho, { campos, conSueno, conPeso, conNotas });
    const dolor = conMolestias && marcasDeTexto(dicho).some((m) => m.tipo === 'dolor');
    if (!res.rellenas.length) { setEstado('oido'); aviso('No he sacado ninguna respuesta de lo que has dicho: cuéntalo otra vez o contesta a mano', 'error'); return; }
    alRellenar(res, { dolor });
    setEstado(null); setDicho('');
  }
  return (
    <section class="panel panel-pad pila-s ck-hablado" aria-label="Contestar hablando">
      {!estado && (
        <>
          <button type="button" class="btn ck-hablado-b" onClick={escuchar}><Icono n="micro" /> Contestar hablando</button>
          <span class="mini terciario">Cuéntale tu semana a tu iPhone: cuánto duermes, cómo vas de energía, de recuperación y de ganas{campos.includes('saciedad') ? ', si te quedas con hambre' : ''}{conPeso ? ', tu peso' : ''} y lo que quieras contar. Rellena lo que digas y lo repasas antes de enviar.</span>
        </>
      )}
      {(estado === 'escuchando' || estado === 'oido' || estado === 'pensando') && (
        <p class="peq ck-hablado-texto" aria-live="polite">{[dicho, parcial].filter(Boolean).join('. ') || 'Te escucho…'}</p>
      )}
      {estado === 'escuchando' && (
        <button type="button" class="btn btn-peq" onClick={() => import('../../datos/ia-iphone.js').then((m) => m.pararEscucha()).catch(() => {})}><Icono n="pausa" /> Ya está</button>
      )}
      {estado === 'oido' && (
        <div class="fila-envolver">
          <button type="button" class="btn btn-primario btn-peq" onClick={rellenar}><Icono n="hecho" /> Rellenar el check-in</button>
          <button type="button" class="btn btn-peq" onClick={escuchar}><Icono n="micro" /> Seguir hablando</button>
          <button type="button" class="btn-texto mini" onClick={() => { setDicho(''); setEstado(null); }}>Borrar</button>
        </div>
      )}
      {estado === 'pensando' && <p class="mini terciario" role="status">Rellenando con lo que has dicho…</p>}
    </section>
  );
}
