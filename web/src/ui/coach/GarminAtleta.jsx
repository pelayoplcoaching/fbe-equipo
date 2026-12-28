// (28/12/2026) En la ficha (Seguimiento), si el atleta tiene su Garmin conectado: cómo le va y un botón para mandarle ahora lo que haya.
// Solo sale con Garmin encendido (logica/garmin.js) y si lo tiene conectado.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { garminDe } from '../../logica/garmin.js';
import { garminEquipo, garminAlDia } from '../../datos/api-garmin.js';

export function GarminAtleta({ atleta }) {
  const { backend, aviso } = useApp();
  const r = useCarga(() => garminEquipo(backend), [atleta.id]);
  const [ocupado, setOcupado] = useState(false);
  const d = r.datos?.[atleta.id];
  if (!d) return null;
  const mandar = async () => {
    setOcupado(true);
    try { const e = await garminAlDia(backend, atleta.id); aviso(e === 'bien' ? 'Su Garmin está al día' : e === 'luego' ? 'Garmin va lento ahora: se manda solo en unos minutos' : garminDe({ estado: e }), e === 'bien' || e === 'luego' ? undefined : 'error'); r.recargar(true); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  };
  return (
    <section class="seccion garmin-atleta">
      <h2>Su reloj Garmin</h2>
      <div class="panel panel-pad fila-entre">
        <span class="peq secundario">{garminDe(d)}</span>
        {d.estado === 'bien' && <button type="button" class="btn btn-peq" disabled={ocupado} onClick={mandar}><Icono n="reloj" /> {ocupado ? 'Mandando…' : 'Mandar ahora'}</button>}
      </div>
    </section>
  );
}
