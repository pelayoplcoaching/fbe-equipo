// (9/12/2026) «Hazlo conmigo» de «Meditar cinco minutos»: 5 o 10 minutos, una cuenta atrás tranquila con su aro, tres avisos
// suaves por el camino («Si te has ido, vuelve a la respiración»…) y un toque al acabar. Al final, si lo tienes activado y no lo
// has marcado hoy, se marca con un toque (si lo dejas antes de la mitad, no). La voz, si la enciendes. Con «reducir
// movimiento», el aro no se anima: quedan el texto y la cuenta. Nada se guarda por el camino.
import { useState, useEffect, useRef } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { vibrar } from './hapticos.js';
import { hablar, callar } from './voz.js';
import { DURACIONES_MEDITAR, avisoMeditar } from '../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

// puedeMarcar: lo tiene activado y no lo ha marcado hoy; alMarcar(); alCerrar()
export function MeditacionGuiada({ puedeMarcar = false, alMarcar, alCerrar }) {
  // fase: 'listo' | 'va' | 'fin'
  const [fase, setFase] = useState('listo');
  const [total, setTotal] = useState(DURACIONES_MEDITAR[0][0]);
  const [seg, setSeg] = useState(0);
  const [parado, setParado] = useState(false);
  const [voz, setVoz] = useState(false);
  const [marcado, setMarcado] = useState(false);
  const inicio = useRef(0);
  const ultimo = useRef(0);
  const pausadoEn = useRef(0);
  const decir = (x) => { if (voz) hablar(x, { forzar: true }); };
  const empezar = () => { setSeg(0); setMarcado(false); setParado(false); ultimo.current = 0; inicio.current = Date.now(); setFase('va'); decir(avisoMeditar(0, total)); };
  const acabar = (s) => { setSeg(s); setFase('fin'); vibrar('hecho', { sonido: false }); decir(avisoMeditar(total, total)); };
  useEffect(() => {
    if (fase !== 'va' || parado) return undefined;
    const id = setInterval(() => {
      const s = Math.min(total, Math.floor((Date.now() - inicio.current) / 1000));
      if (s === ultimo.current) return;
      const antes = ultimo.current;
      ultimo.current = s;
      if (s >= total) { clearInterval(id); acabar(total); return; }
      // un toque suave (y la voz) cuando toca un aviso
      if (avisoMeditar(s, total) !== avisoMeditar(antes, total)) { vibrar('elegir', { sonido: false }); decir(avisoMeditar(s, total)); }
      setSeg(s);
    }, 250);
    return () => clearInterval(id);
  }, [fase, total, voz, parado]);
  useEffect(() => () => callar(), []);
  // pausar y seguir: el tiempo que faltaba se respeta
  const alternar = () => {
    if (parado) { inicio.current += Date.now() - pausadoEn.current; setParado(false); } else { pausadoEn.current = Date.now(); setParado(true); }
  };
  const marcar = async () => { await alMarcar?.(); setMarcado(true); };
  const cerrar = () => { callar(); alCerrar(); };
  const bastante = seg >= total / 2;
  const sello = <span class="prot-md-sello" data-ok={bastante ? '' : undefined} aria-hidden="true"><Icono n={bastante ? 'hecho' : 'reloj'} style={ico(32)} /></span>;
  return (
    <Hoja titulo="Meditar, conmigo" alCerrar={cerrar}>
      <div class="pila prot-md" data-fase={fase}>
        {fase === 'listo' && (
          <>
            <Escena id="protocolo-meditar" />
            <p class="peq">Siéntate o quédate tumbado si no te vas a dormir. Respira por la nariz y lleva la atención al aire que entra y sale. Cuando te vayas a otras cosas, vuelve.</p>
            <div class="prot-md-elige" role="radiogroup" aria-label="Cuánto rato">
              {DURACIONES_MEDITAR.map(([s, t]) => <button key={s} type="button" role="radio" class="prot-md-rato" aria-checked={total === s ? 'true' : 'false'} onClick={() => setTotal(s)}>{t}</button>)}
            </div>
            <label class="prot-casilla"><input type="checkbox" checked={voz} onChange={(e) => setVoz(e.currentTarget.checked)} /> Que me lo diga en voz alta</label>
            <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={empezar}><Icono n="play" /> Empezar</button></div>
          </>
        )}
        {fase === 'va' && (
          <>
            <span class="prot-md-aro" style={`--f:${seg / total}`}>
              <span class="prot-md-dentro"><strong class="prot-md-cuenta num" role="timer" aria-label={`Quedan ${mmss(total - seg)}`}>{mmss(total - seg)}</strong></span>
            </span>
            <strong class="prot-md-que" aria-live="polite">{avisoMeditar(seg, total)}</strong>
            <div class="prot-md-botones">
              <button type="button" class="btn btn-primario prot-md-pausa" aria-pressed={parado ? 'true' : 'false'} onClick={alternar}><Icono n={parado ? 'play' : 'pausa'} /> {parado ? 'Seguir' : 'Pausa'}</button>
              <button type="button" class="btn-texto peq" onClick={() => acabar(seg)}>Terminar</button>
            </div>
          </>
        )}
        {fase === 'fin' && (
          <>
            {bastante ? <Escena id="guiado-meditar-hecho" alternativa={sello} /> : sello}
            <strong>{seg >= total ? `Hecho: ${total / 60} minutos` : `${mmss(seg)}: mañana, un poco más`}</strong>
            {bastante && puedeMarcar && !marcado
              ? <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={marcar}><Icono n="hecho" /> Marcar hecho hoy</button></div>
              : marcado && <p class="peq secundario">Marcado: cuenta en tu racha.</p>}
            <div class="prot-md-botones">
              <button type="button" class="btn-texto peq" onClick={cerrar}>Cerrar</button>
            </div>
          </>
        )}
      </div>
    </Hoja>
  );
}
