// (8/12/2026, migración 128) «Cardio en tres tiempos»: al marcar el cardio que haces por tu cuenta, cuál ha sido (suave, media
// o intensa) y cuántos minutos, para que sume en la pieza «Cardio» de tu semana base (la intensa cuenta doble). La usan la
// tarjeta de Hoy y la ficha del protocolo. El cardio de tu plan no pasa por aquí: se suma solo.
import { useState } from 'preact/hooks';
import { Hoja, Icono, useUnaVez } from './comunes.jsx';
import { TIPOS_CARDIO, fechaCorta } from '../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_TIPO = { suave: 'pasos', media: 'intervalos', intensa: 'rayo' };

// fecha: el día que se marca; hoy: para decir «hoy»; actual: { tipo, minutos } si ya lo tenía; alGuardar(tipo, minutos)
export function HojaCardio({ fecha, hoy, actual = null, alCerrar, alGuardar }) {
  const [tipo, setTipo] = useState(actual?.tipo || null);
  const [min, setMin] = useState(actual?.minutos || null);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const elegir = (t) => { setTipo(t); if (!min || !actual) setMin(TIPOS_CARDIO.find(([k]) => k === t)[3]); };
  const cambiar = (d) => setMin((m) => Math.max(5, Math.min(300, (Number(m) || 0) + d)));
  const minOk = Number.isInteger(Number(min)) && Number(min) >= 1 && Number(min) <= 300;
  const guardar = (e) => {
    e.preventDefault();
    if (!tipo) { setError('Elige cuál has hecho'); return; }
    if (!minOk) { setError('Los minutos, de 1 a 300'); return; }
    una(async () => { setError(null); try { await alGuardar(tipo, Number(min)); } catch (x) { setError(x.message); } });
  };
  return (
    <Hoja titulo={fecha === hoy ? 'Tu cardio de hoy' : `Tu cardio del ${fechaCorta(fecha)}`} alCerrar={alCerrar}>
      <form class="pila prot-hoja prot-cardio-hoja" onSubmit={guardar} noValidate>
        <span class="peq">¿Cuál has hecho?</span>
        <div class="prot-cardio-tipos" role="radiogroup" aria-label="Cuál has hecho">
          {TIPOS_CARDIO.map(([k, t, habla]) => (
            <button key={k} type="button" role="radio" class="prot-cardio-tipo" data-t={k} aria-checked={tipo === k ? 'true' : 'false'} onClick={() => elegir(k)}>
              <Icono n={ICONO_TIPO[k]} style={ico(20, k === 'intensa' ? 'oro-texto' : 'morado')} /><strong>{t}</strong><span class="mini secundario">{habla}</span>
            </button>
          ))}
        </div>
        {/* (un div, no un label: dentro hay dos botones y el label se iría al primero) */}
        <div class="pila-xs"><span class="peq" id="prot-min-et">¿Cuántos minutos?</span>
          <span class="prot-min">
            <button type="button" class="prot-min-b" aria-label="5 minutos menos" onClick={() => cambiar(-5)}><Icono n="menos" style={ico(18)} /></button>
            <input type="number" class="prot-min-campo num" aria-labelledby="prot-min-et" inputMode="numeric" min="1" max="300" step="1" value={min ?? ''} aria-invalid={min != null && !minOk ? 'true' : undefined}
              onInput={(e) => setMin(e.currentTarget.value === '' ? null : Number(e.currentTarget.value))} />
            <button type="button" class="prot-min-b" aria-label="5 minutos más" onClick={() => cambiar(5)}><Icono n="mas" style={ico(18)} /></button>
          </span>
        </div>
        <p class="mini secundario">{tipo === 'intensa' ? 'La intensa cuenta doble en tu semana base, como en la OMS.' : 'Suma en la pieza «Cardio» de tu semana base.'}</p>
        {error && <div class="error" role="alert">{error}</div>}
        <div class="prot-hoja-pie"><button type="submit" class="btn btn-primario btn-grande" disabled={ocupado}>Guardar</button></div>
      </form>
    </Hoja>
  );
}
