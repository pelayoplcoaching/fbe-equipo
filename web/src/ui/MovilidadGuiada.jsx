// (8/12/2026) «Hazlo conmigo»: «Diez minutos de movilidad», guiado. Los cuatro movimientos, uno tras otro, cada tanda con su
// cuenta atrás, su ilustración y unos segundos para colocarte entre tandas. Un toque al acabar cada tanda (y la voz, si la
// enciendes). Al terminar, si lo tienes activado y no lo has marcado, se marca con un toque. Nada se guarda por el camino.
import { useState, useEffect, useRef } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { vibrar } from './hapticos.js';
import { hablar, callar } from './voz.js';
import { MOVILIDAD_GUIADA, PAUSA_GUIADA, tandasGuiadas, minutosGuiada } from '../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });

// puedeMarcar: lo tiene activado y no lo ha marcado hoy; alMarcar(): lo marca; alCerrar()
export function MovilidadGuiada({ puedeMarcar = false, alMarcar, alCerrar }) {
  const tandas = tandasGuiadas();
  // fase: 'listo' (antes de empezar) | 'colocate' (los segundos entre tandas) | 'tanda' | 'fin'
  const [fase, setFase] = useState('listo');
  const [k, setK] = useState(0);
  const [resta, setResta] = useState(PAUSA_GUIADA);
  const [parado, setParado] = useState(false);
  const [voz, setVoz] = useState(false);
  const [marcado, setMarcado] = useState(false);
  const fin = useRef(0);
  const t = tandas[k];
  const m = t ? MOVILIDAD_GUIADA[t.mov] : null;
  const decir = (x) => { if (voz) hablar(x, { forzar: true }); };
  // empezar una fase con sus segundos (con la hora de acabar, para que la cuenta no se retrase)
  const poner = (f, s, kk = k) => { setFase(f); setK(kk); setResta(s); fin.current = Date.now() + s * 1000; };
  const empezar = () => { poner('colocate', PAUSA_GUIADA, 0); setParado(false); decir(`Colócate: ${MOVILIDAD_GUIADA[0].titulo}`); };
  useEffect(() => {
    if (parado || (fase !== 'colocate' && fase !== 'tanda')) return undefined;
    const id = setInterval(() => {
      const r = Math.max(0, Math.ceil((fin.current - Date.now()) / 1000));
      setResta(r);
      if (r > 0) return;
      clearInterval(id);
      if (fase === 'colocate') { vibrar('elegir', { sonido: false }); decir(t.texto); poner('tanda', t.s); return; }
      vibrar('hecho', { sonido: false });
      if (k + 1 >= tandas.length) { setFase('fin'); decir('Hecho. Diez minutos de movilidad'); return; }
      const sig = tandas[k + 1];
      decir(sig.mov !== t.mov ? `Colócate: ${MOVILIDAD_GUIADA[sig.mov].titulo}` : sig.texto);
      poner('colocate', PAUSA_GUIADA, k + 1);
    }, 250);
    return () => clearInterval(id);
  }, [fase, k, parado]);
  useEffect(() => () => callar(), []);
  // pausar y seguir (la cuenta sigue donde estaba); saltar y volver a la tanda de antes
  const alternar = () => { if (parado) { fin.current = Date.now() + resta * 1000; setParado(false); } else setParado(true); };
  const ir = (d) => { const n = Math.max(0, Math.min(tandas.length - 1, k + d)); setParado(false); poner('colocate', PAUSA_GUIADA, n); };
  const marcar = async () => { await alMarcar?.(); setMarcado(true); };
  const total = tandas.length;
  const hechas = fase === 'fin' ? total : k;
  return (
    <Hoja titulo="Hazlo conmigo" alCerrar={() => { callar(); alCerrar(); }}>
      <div class="pila prot-hc" data-fase={fase}>
        {fase === 'listo' && (
          <>
            <p class="peq">{`Los cuatro movimientos, uno tras otro, con su tiempo: unos ${minutosGuiada()} minutos. Entre tanda y tanda tienes ${PAUSA_GUIADA} segundos para colocarte.`}</p>
            <ol class="prot-hc-lista">{MOVILIDAD_GUIADA.map((x) => <li key={x.paso}><strong class="peq">{x.titulo}</strong><span class="mini secundario">{x.tandas.length} × {x.tandas[0][1]} s</span></li>)}</ol>
            <label class="prot-casilla"><input type="checkbox" checked={voz} onChange={(e) => setVoz(e.currentTarget.checked)} /> Que me lo diga en voz alta</label>
            <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={empezar}><Icono n="play" /> Empezar</button></div>
          </>
        )}
        {(fase === 'colocate' || fase === 'tanda') && m && (
          <>
            <div class="prot-hc-puntos" role="progressbar" aria-label="Tandas" aria-valuemin="0" aria-valuemax={total} aria-valuenow={hechas}>
              {tandas.map((x, i) => <span key={i} class="prot-hc-punto" data-hecho={i < k ? '' : undefined} data-ahora={i === k ? '' : undefined} aria-hidden="true" />)}
            </div>
            {hayImagen(m.img) && <Imagen id={m.img} clase="prot-img prot-hc-img" tamanos="(min-width: 720px) 480px, 90vw" />}
            <div class="pila-xs prot-hc-txt">
              <span class="mini secundario">{`${t.mov + 1} de ${MOVILIDAD_GUIADA.length} · ${m.titulo}`}</span>
              <strong class="prot-hc-que" aria-live="polite">{fase === 'colocate' ? `Colócate: ${t.texto.toLowerCase()}` : t.texto}</strong>
              <p class="peq secundario">{m.pista}</p>
            </div>
            <span class="prot-hc-cuenta num" data-fase={fase} style={`--f:${fase === 'tanda' ? resta / t.s : resta / PAUSA_GUIADA}`} role="timer" aria-label={`${resta} segundos`}>{resta}</span>
            <div class="prot-hc-botones">
              <button type="button" class="prot-redondo" aria-label="La tanda de antes" disabled={k === 0} onClick={() => ir(-1)}><Icono n="atras" style={ico(18)} /></button>
              <button type="button" class="btn btn-primario prot-hc-pausa" aria-pressed={parado ? 'true' : 'false'} onClick={alternar}><Icono n={parado ? 'play' : 'pausa'} /> {parado ? 'Seguir' : 'Pausa'}</button>
              <button type="button" class="prot-redondo" aria-label="Saltar esta tanda" disabled={k >= total - 1} onClick={() => ir(1)}><Icono n="derecha" style={ico(18)} /></button>
            </div>
          </>
        )}
        {fase === 'fin' && (
          <>
            <Escena id="guiado-movilidad-hecha" alternativa={<span class="prot-hc-sello" aria-hidden="true"><Icono n="hecho" style={ico(32)} /></span>} />
            <strong>Hecho: diez minutos de movilidad</strong>
            {puedeMarcar && !marcado
              ? <div class="prot-hoja-pie"><button type="button" class="btn btn-primario btn-grande" onClick={marcar}><Icono n="hecho" /> Marcar hecho hoy</button></div>
              : <p class="peq secundario">{marcado ? 'Marcado: cuenta en tu semana.' : 'Cuando quieras, otra vez.'}</p>}
            <button type="button" class="btn-texto peq" onClick={() => { callar(); alCerrar(); }}>Cerrar</button>
          </>
        )}
      </div>
    </Hoja>
  );
}
