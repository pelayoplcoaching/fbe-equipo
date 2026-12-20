// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» y los ánimos en el reloj: deja para los widgets (y el Apple Watch, que lee el
// mismo JSON) quién del equipo ha dicho que entrena hoy, cómo va el reto del equipo en marcha y quién te ha animado esta
// semana (logica/widgets.js, piezaEquipo). Solo en la app y si estás en la comunidad; en el navegador no pide nada.
import { useApp, useCarga } from '../comunes.jsx';
import { usePiezaWidget, esApp } from '../nativo.js';
import { fechaMadrid } from '../../logica/fechas.js';
import { leerEquipo } from '../../datos/equipo-widget.js';

export function PiezaEquipo() {
  const { api } = useApp();
  const app = esApp();
  const hoy = fechaMadrid();
  const d = useCarga(() => (app ? leerEquipo(api, hoy).catch(() => null) : Promise.resolve(null)), [app, hoy]);
  usePiezaWidget('equipo', app ? d.datos || null : null);
  return null;
}
