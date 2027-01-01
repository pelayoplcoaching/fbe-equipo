// (8/12/2026) «Hazlo conmigo» de «El suspiro que calma»: un círculo que se llena en dos tiempos al coger aire y se vacía
// despacio al soltarlo. «Ahora: tres suspiros» (unos 30 segundos, para el momento: no marca nada) y «Cinco minutos» (al
// acabar, si lo tienes activado y no lo has marcado, se marca con un toque). Un toque en cada cambio y la voz, si la
// enciendes. Con «reducir movimiento», el círculo no crece: quedan el texto y la cuenta. Nada se guarda por el camino.
import { useState, useEffect, useRef } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { vibrar } from './hapticos.js';
import { hablar, callar } from './voz.js';
import { FASES_SUSPIRO, MODOS_SUSPIRO, ciclosSuspiro, segundosSuspiro } from '../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
// lo lleno que está el círculo al acabar cada tiempo (coge aire: 0,8; un poco más: 1; suéltalo: 0)
const LLENO = { inspira: 0.8, mas: 1, suelta: 0 };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

// modo: 'ahora' | 'cinco'; puedeMarcar: lo tiene activado y no lo ha marcado hoy (solo en «Cinco minutos»); alMarcar(); alCerrar()
export function RespiracionGuiada({ modo = 'ahora', puedeMarcar = false, alMarcar, alCerrar }) {
  const ciclos = ciclosSuspiro(modo);
  const total = ciclos * segundosSuspiro();
  // fase: 'listo' | 'va' | 'fin'; c: el suspiro (0…); f: el tiempo dentro del suspiro (0, 1, 2)
  const [fase, setFase] = useState('listo');
  const [c, setC] = useState(0);
  const [f, setF] = useState(0);
  const [parado, setParado] = useState(false);
  const [voz, setVoz] = useState(false);
  const [marcado, setMarcado] = useState(false);
  const [quedan, setQuedan] = useState(total);
  const fin = useRef(0);
  const inicio = useRef(0);
  const [nombre, texto, s] = FASES_SUSPIRO[f];
  const decir = (x) => { if (voz) hablar(x, { forzar: true }); };
  const poner = (cc, ff) => { setC(cc); setF(ff); fin.current = Date.now() + FASES_SUSPIRO[ff][2] * 1000; decir(FASES_SUSPIRO[ff][1]); };
  const empezar = () => { setFase('va'); setParado(false); inicio.current = Date.now(); poner(0, 0); };
  useEffect(() => {
    if (fase !== 'va' || parado) return undefined;
    const id = setInterval(() => {
      if (modo === 'cinco') setQuedan(Math.max(0, total - Math.round((Date.now() - inicio.current) / 1000)));
      if (Date.now() < fin.current) return;
      clearInterval(id);
      if (f < FASES_SUSPIRO.length - 1) { vibrar('elegir', { sonido: false }); poner(c, f + 1); return; }
      if (c + 1 >= ciclos) { vibrar('hecho', { sonido: false }); setFase('fin'); decir(modo === 'cinco' ? 'Hecho. Cinco minutos' : 'Hecho'); return; }
      vibrar('elegir', { sonido: false });
      poner(c + 1, 0);
    }, 200);
    return () => clearInterval(id);
  }, [fase, c, f, parado]);
  useEffect(() => () => callar(), []);
  // pausar y seguir: el tiempo que faltaba se respeta (y la cuenta de los cinco minutos también)
  const pausadoEn = useRef(0);
  const alternar = () => {
    if (parado) { const d = Date.now() - pausadoEn.current; fin.current += d; inicio.current += d; setParado(false); } else { pausadoEn.current = Date.now(); setParado(true); }
  };
  const marcar = async () => { await alMarcar?.(); setMarcado(true); };
  const cerrar = () => { callar(); alCerrar(); };
  const lleno = fase === 'va' ? LLENO[nombre] : 0;
  return (
    <Hoja titulo={MODOS_SUSPIRO[modo].titulo} alCerrar={cerrar}>
      <div class="pila prot-sp" data-fase={fase} data-modo={modo}>
        {fase === 'listo' && (
          <>
            <Escena id="protocolo-suspiro" />
            <p class="peq">{modo === 'cinco'
              ? 'Un suspiro tras otro durante cinco minutos: dos inspiraciones por la nariz y una espiración larga por la boca. Siéntate cómodo.'
              : 'Tres suspiros, unos 30 segundos: dos inspiraciones por la nariz y una espiración larga por la boca.'}</p>
            <ol class="prot-sp-tiempos">{FASES_SUSPIRO.map(([k, t, seg]) => <li key={k} data-t={k}><span class="peq">{t}</span><span class="mini secundario num">{`${String(seg).replace('.', ',')} s`}</span></li>)}</ol>
            <label class="prot-casilla"><input type="checkbox" checked={voz} onChange={(e) => setVoz(e.currentTarget.checked)} /> Que me lo diga en voz alta</label>
            <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={empezar}><Icono n="play" /> Empezar</button></div>
          </>
        )}
        {fase === 'va' && (
          <>
            <span class="prot-sp-circulo" data-t={nombre} data-parado={parado ? '' : undefined} style={`--f:${lleno};--t:${parado ? 0 : s}s`} aria-hidden="true"><span class="prot-sp-nucleo" /></span>
            <strong class="prot-sp-que" aria-live="polite">{texto}</strong>
            <span class="mini secundario prot-sp-cuenta num">{modo === 'cinco' ? `Quedan ${mmss(quedan)}` : `Suspiro ${c + 1} de ${ciclos}`}</span>
            <div class="prot-sp-botones">
              <button type="button" class="btn btn-primario prot-sp-pausa" aria-pressed={parado ? 'true' : 'false'} onClick={alternar}><Icono n={parado ? 'play' : 'pausa'} /> {parado ? 'Seguir' : 'Pausa'}</button>
              <button type="button" class="btn-texto peq" onClick={cerrar}>Terminar</button>
            </div>
          </>
        )}
        {fase === 'fin' && (
          <>
            <Escena id="guiado-suspiro-hecho" alternativa={<span class="prot-sp-sello" aria-hidden="true"><Icono n="hecho" style={ico(32)} /></span>} />
            <strong>{modo === 'cinco' ? 'Hecho: cinco minutos de suspiros' : 'Hecho. Si aún notas tensión, uno más.'}</strong>
            {modo === 'cinco' && puedeMarcar && !marcado
              ? <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={marcar}><Icono n="hecho" /> Marcar hecho hoy</button></div>
              : <p class="peq secundario">{marcado ? 'Marcado: cuenta en tu racha.' : 'Cuando quieras, otra vez.'}</p>}
            <div class="prot-sp-botones">
              {modo === 'ahora' && <button type="button" class="btn plano prot-sp-otra" onClick={() => { setFase('listo'); setTimeout(empezar, 0); }}><Icono n="reiniciar" /> Otra vez</button>}
              <button type="button" class="btn-texto peq" onClick={cerrar}>Cerrar</button>
            </div>
          </>
        )}
      </div>
    </Hoja>
  );
}
