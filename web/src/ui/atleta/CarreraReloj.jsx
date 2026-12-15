// (1.0.4, 15/12/2026) La salida de carrera, al Apple Watch: en la app de iPhone (compilación 1.0.4 en adelante), la salida
// como entreno propio de la app Entreno del reloj, con sus tramos y los avisos de SUS zonas (logica/carrera-reloj.js;
// FbeSalud.carreraReloj, WorkoutKit). Se programa para hoy y, si el reloj está cerca, se abre en él. Lo carga Carrera.jsx.
import { useMemo, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { planReloj, resumenPlanReloj } from '../../logica/carrera-reloj.js';
import { pluginNativo } from '../nativo.js';
import { vibrar } from '../hapticos.js';

const RELOJ_MOTIVO = {
  'sin-reloj': 'Este iPhone no tiene un Apple Watch al que mandarla.',
  'sin-permiso': 'No has dado permiso para mandar entrenos a tu reloj. Vuelve a tocar el botón y acéptalo.',
  version: 'Mandarla al reloj necesita iOS 17 o posterior.',
};
export function AlReloj({ pauta, perfil, titulo }) {
  const S = pluginNativo('FbeSalud');
  const [estado, setEstado] = useState(null);
  const plan = useMemo(() => planReloj(pauta, perfil, titulo), [pauta, perfil, titulo]);
  if (!S?.carreraReloj || !plan) return null;
  const r = resumenPlanReloj(plan);
  const mandar = async () => {
    vibrar('toque');
    setEstado({ cargando: true });
    try {
      const x = await S.carreraReloj({ plan, abrir: true });
      if (x?.ok) { vibrar('hecho'); setEstado({ ok: true, texto: x.abierta ? 'Abierta en tu Apple Watch: empieza cuando quieras.' : 'Ya está en la app Entreno de tu Apple Watch.' }); }
      else { vibrar('aviso'); setEstado({ texto: RELOJ_MOTIVO[x?.motivo] || 'No se ha podido mandar al reloj.' }); }
    } catch { vibrar('aviso'); setEstado({ texto: 'No se ha podido mandar al reloj.' }); }
  };
  return (
    <div class="pila-xs carrera-reloj">
      <button type="button" class="btn btn-peq plano cr-reloj-btn" onClick={mandar} disabled={!!estado?.cargando}>
        <Icono n={estado?.ok ? 'hecho' : 'reloj'} /> {estado?.cargando ? 'Mandándola…' : 'Mandarla al Apple Watch'}
      </button>
      {!estado && (r.conFC || r.conRitmo) ? <p class="mini terciario">{r.conFC ? 'El reloj te avisa si te sales de tus zonas de pulso.' : 'El reloj te avisa si te sales de tu ritmo.'}</p> : null}
      {estado?.texto && <p class={`mini ${estado.ok ? 'secundario' : 'aviso-texto'}`} role="status">{estado.texto}</p>}
    </div>
  );
}

