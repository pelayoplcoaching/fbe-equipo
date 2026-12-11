// (12/12/2026) «Traer de Salud» al terminar una sesión de cardio (solo en la app de iPhone): los entrenos de ese día que
// guardó en Salud otra app (el Apple Watch, Garmin, Strava…) y, al elegir uno, su modalidad, sus minutos y sus kilómetros
// pasan a lo de la sesión. Nada de pulso ni calorías. Pide a Salud permiso para leer los entrenos la primera vez.
// La lógica, en logica/cardio-salud.js. APAGADO hasta el visto bueno de Pelayo a la línea de la política (CARDIO_DE_SALUD).
import { useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { pluginNativo } from '../nativo.js';
import { entrenosParaCardio } from '../../logica/cardio-salud.js';
import { NOMBRE_MODALIDAD } from '../../logica/cardio.js';
import { num } from '../../logica/calculos.js';

export function TraerDeSalud({ fecha, alElegir }) {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const H = pluginNativo('Health');
  if (!H?.queryWorkouts) return null;

  const traer = async () => {
    setCargando(true); setError(null);
    try {
      await H.requestAuthorization({ read: ['workouts'], write: [] });
      const ini = new Date(`${fecha}T00:00:00`);
      // (un margen a cada lado: el día se mira en hora de Madrid, en logica/cardio-salud.js)
      const r = await H.queryWorkouts({ startDate: new Date(ini.getTime() - 3 * 3600000).toISOString(), endDate: new Date(ini.getTime() + 27 * 3600000).toISOString(), limit: 50, ascending: true });
      setLista(entrenosParaCardio(r?.workouts, { fecha }));
    } catch {
      setError('No he podido leer Salud. En Ajustes del iPhone → Salud → Acceso a datos, deja a FBE Equipo leer los entrenos.');
    }
    setCargando(false);
  };

  return (
    <div class="pila-xs" style="margin-top:var(--esp-8)">
      {!lista && <button type="button" class="btn btn-peq plano" onClick={traer} disabled={cargando}><Icono n="descargar" /> {cargando ? 'Mirando en Salud…' : 'Traer de Salud'}</button>}
      {error && <p class="peq secundario" role="status">{error}</p>}
      {lista && (lista.length ? (
        <ul class="lista">
          {lista.map((e) => (
            <li key={e.id}>
              <button type="button" class="btn plano" style="width:100%;flex-direction:column;align-items:flex-start;gap:var(--esp-4)" onClick={() => { alElegir(e); setLista(null); }}>
                <span>{NOMBRE_MODALIDAD[e.modalidad]} · {e.minutos} min{e.km ? ` · ${num(e.km)} km` : ''}</span>
                <span class="mini terciario">{[e.fuente, e.hora].filter(Boolean).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p class="peq secundario" role="status">No hay entrenos de cardio de ese día en Salud.</p>)}
    </div>
  );
}
