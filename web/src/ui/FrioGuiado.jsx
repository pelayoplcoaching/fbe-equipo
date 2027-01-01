// (9/12/2026) «Hazlo conmigo» de «Agua fría a propósito»: eliges cuánto rato (de 30 segundos a 3 minutos, nunca más), una
// cuenta atrás grande con un aro que se va llenando y lo que toca en cada momento (entrar despacio, dejar pasar el jadeo,
// respirar tranquilo, los últimos segundos). «Ganas de salir» cuenta las veces que te vienen y te quedas. Al acabar, si lo
// tienes activado y no lo has marcado hoy, se marca con un toque (con menos de 30 segundos, no). Un toque en cada cambio y
// la voz, si la enciendes (el móvil suele quedarse fuera de la ducha). Nada se guarda por el camino.
import { useState, useEffect, useRef } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { vibrar } from './hapticos.js';
import { hablar, callar } from './voz.js';
import { DURACIONES_FRIO, MINIMO_FRIO, consejoFrio, textoRatoFrio } from '../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

// puedeMarcar: lo tiene activado y no lo ha marcado hoy; alMarcar(); alCerrar()
export function FrioGuiado({ puedeMarcar = false, alMarcar, alCerrar }) {
  // fase: 'listo' | 'va' | 'fin'
  const [fase, setFase] = useState('listo');
  const [total, setTotal] = useState(DURACIONES_FRIO[0][0]);
  const [seg, setSeg] = useState(0);
  const [ganas, setGanas] = useState(0);
  const [voz, setVoz] = useState(false);
  const [marcado, setMarcado] = useState(false);
  const inicio = useRef(0);
  const ultimo = useRef(0);
  const dicho = useRef('');
  const decir = (x) => { if (voz && x !== dicho.current) { dicho.current = x; hablar(x, { forzar: true }); } };
  const empezar = () => { setSeg(0); setGanas(0); setMarcado(false); dicho.current = ''; ultimo.current = 0; inicio.current = Date.now(); setFase('va'); decir(consejoFrio(0, total)); };
  const acabar = (s) => { setSeg(s); setFase('fin'); vibrar('hecho', { sonido: false }); decir(consejoFrio(total, total)); };
  useEffect(() => {
    if (fase !== 'va') return undefined;
    const id = setInterval(() => {
      const s = Math.min(total, Math.floor((Date.now() - inicio.current) / 1000));
      if (s === ultimo.current) return;
      const antes = ultimo.current;
      ultimo.current = s;
      if (s >= total) { clearInterval(id); acabar(total); return; }
      // un toque (y la voz) cuando cambia lo que toca
      if (consejoFrio(s, total) !== consejoFrio(antes, total)) { vibrar('elegir', { sonido: false }); decir(consejoFrio(s, total)); }
      setSeg(s);
    }, 250);
    return () => clearInterval(id);
  }, [fase, total, voz]);
  useEffect(() => () => callar(), []);
  const unaMas = () => { setGanas((n) => n + 1); vibrar('elegir', { sonido: false }); };
  const marcar = async () => { await alMarcar?.(); setMarcado(true); };
  const cerrar = () => { callar(); alCerrar(); };
  const cuenta = ganas === 1 ? 'Te has quedado 1 vez con ganas de salir' : `Te has quedado ${ganas} veces con ganas de salir`;
  const sello = <span class="prot-frio-sello" data-ok={seg >= MINIMO_FRIO ? '' : undefined} aria-hidden="true"><Icono n={seg >= MINIMO_FRIO ? 'hecho' : 'reloj'} style={ico(32)} /></span>;
  return (
    <Hoja titulo="Agua fría, conmigo" alCerrar={cerrar}>
      <div class="pila prot-frio" data-fase={fase}>
        {fase === 'listo' && (
          <>
            <Escena id="protocolo-frio" />
            <p class="peq">¿Cuánto rato? Si es la primera vez, 30 segundos al final de la ducha. Como mucho, 3 minutos.</p>
            <div class="prot-frio-elige" role="radiogroup" aria-label="Cuánto rato">
              {DURACIONES_FRIO.map(([s, t]) => <button key={s} type="button" role="radio" class="prot-frio-rato" aria-checked={total === s ? 'true' : 'false'} onClick={() => setTotal(s)}>{t}</button>)}
            </div>
            <p class="mini secundario">Cada vez que te vengan las ganas de salir y te quedes, toca «Ganas de salir»: verás cómo van y vienen.</p>
            <label class="prot-casilla"><input type="checkbox" checked={voz} onChange={(e) => setVoz(e.currentTarget.checked)} /> Que me lo diga en voz alta</label>
            <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={empezar}><Icono n="play" /> Empezar</button></div>
          </>
        )}
        {fase === 'va' && (
          <>
            <span class="prot-frio-aro" style={`--f:${seg / total}`}>
              <span class="prot-frio-dentro"><strong class="prot-frio-cuenta num" role="timer" aria-label={`Quedan ${mmss(total - seg)}`}>{mmss(total - seg)}</strong></span>
            </span>
            <strong class="prot-frio-que" aria-live="polite">{consejoFrio(seg, total)}</strong>
            <button type="button" class="btn plano prot-frio-ganas" onClick={unaMas}><Icono n="mas" /> Ganas de salir{ganas ? ` · ${ganas}` : ''}</button>
            <span class="sr" aria-live="polite">{ganas ? cuenta : ''}</span>
            <button type="button" class="btn-texto peq" onClick={() => acabar(seg)}>Salir ya</button>
          </>
        )}
        {fase === 'fin' && (
          <>
            {seg >= MINIMO_FRIO ? <Escena id="guiado-frio-hecho" alternativa={sello} /> : sello}
            <strong>{seg >= MINIMO_FRIO ? `Hecho: ${textoRatoFrio(seg)} de agua fría` : `${textoRatoFrio(seg)}: la próxima, un poco más`}</strong>
            {ganas > 0 && <p class="peq">{cuenta}.</p>}
            <p class="peq secundario">Sécate y abrígate. Si tiritas un buen rato, la próxima vez, menos rato o menos fría.</p>
            {seg >= MINIMO_FRIO && puedeMarcar && !marcado
              ? <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={marcar}><Icono n="hecho" /> Marcar hecho hoy</button></div>
              : marcado && <p class="peq secundario">Marcado: cuenta en tu semana.</p>}
            <div class="prot-frio-botones">
              <button type="button" class="btn-texto peq" onClick={cerrar}>Cerrar</button>
            </div>
          </>
        )}
      </div>
    </Hoja>
  );
}
