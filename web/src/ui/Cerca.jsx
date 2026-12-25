// (25/12/2026) «Cerca de mí», en el buscador de gimnasios y en «Entrenar fuera de casa»: la ubicación se pide al tocar el botón, se queda
// en esta pantalla (al cerrarla se olvida) y solo sirve para ordenar la lista. Lógica en logica/cerca.js; el permiso, en ubicacion.js.
import { useState } from 'preact/hooks';
import { Icono } from './comunes.jsx';
import { pedirUbicacion } from './ubicacion.js';
import { vibrar } from './hapticos.js';

const NO = {
  permiso: 'No tenemos permiso para tu ubicación. Puedes darlo en los ajustes del móvil o escribir la ciudad.',
  app: 'Para esto hace falta la última versión de la app. Mientras, escribe la ciudad.',
  'no-hay': 'Este navegador no da la ubicación: escribe la ciudad.',
};
// alPedir(): al tocar (para vaciar lo escrito)
export function useCerca({ alPedir } = {}) {
  const [donde, setDonde] = useState(null);
  const [pidiendo, setPidiendo] = useState(false);
  const [error, setError] = useState('');
  const tocar = async () => {
    vibrar('elegir'); setError('');
    if (donde) { setDonde(null); return; }
    setPidiendo(true);
    try { const d = await pedirUbicacion(); alPedir?.(); setDonde(d); } catch (e) { setError(NO[e.motivo] || 'No se ha podido saber dónde estás. Prueba otra vez o escribe la ciudad.'); } finally { setPidiendo(false); }
  };
  return { donde, pidiendo, error, tocar, quitar: () => { setDonde(null); setError(''); } };
}
export const BotonCerca = ({ cerca }) => (
  <>
    <div class="zonas elegir"><button type="button" class="gim-cerca" aria-pressed={cerca.donde ? 'true' : 'false'} aria-busy={cerca.pidiendo ? 'true' : undefined} disabled={cerca.pidiendo} onClick={cerca.tocar}><Icono n="ubicacion" /> {cerca.pidiendo ? 'Mirando dónde estás…' : 'Cerca de mí'}</button></div>
    {cerca.error && <p class="peq" role="alert">{cerca.error}</p>}
  </>
);
export const textoCerca = (xs, n) => (!xs.total ? 'No hay ninguno a menos de 50 km. La lista es de España.' : xs.total > xs.length ? `Los ${n} más cercanos, en línea recta.` : xs.total === 1 ? 'Hay uno a menos de 50 km.' : `Los ${xs.total} que hay a menos de 50 km, en línea recta.`);
