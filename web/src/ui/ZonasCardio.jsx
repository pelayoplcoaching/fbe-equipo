// (1.0.4, 15/12/2026) El tiempo en cada zona de pulso de un cardio (logica/zonas-cardio.js): una barra con los cinco
// colores de las zonas y debajo los minutos de cada una. Para el atleta (al traer el cardio de Salud y en su sesión) y para
// el coach (en la revisión), que la ve como «sus zonas».
import { zonasParaVer } from '../logica/zonas-cardio.js';

export function BarraZonas({ zonas, coach = false }) {
  const v = zonasParaVer(zonas);
  if (!v) return null;
  const fuente = coach ? v.fuente.replace('tus', 'sus') : v.fuente;
  const etiqueta = v.filas.filter((f) => f.min > 0).map((f) => `zona ${f.z}, ${f.min} min`).join('; ');
  return (
    <div class="zc-caja">
      <span class="mini secundario">Tiempo en cada zona · {fuente}</span>
      <div class="zc-barra" role="img" aria-label={`Tiempo en cada zona: ${etiqueta}`}>
        {v.filas.map((f) => (f.pct > 0 ? <span key={f.z} data-zona={f.z} class="zc-trozo" style={{ flexGrow: f.pct }} /> : null))}
      </div>
      <ul class="zc-leyenda" aria-hidden="true">
        {v.filas.map((f) => <li key={f.z} data-zona={f.z}><i class="zc-punto" />Z{f.z} <b class="num">{f.min}</b> min</li>)}
      </ul>
    </div>
  );
}
