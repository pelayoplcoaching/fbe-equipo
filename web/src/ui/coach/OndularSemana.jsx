// (4/12/2026, capítulo de periodización, punto 15; frases aprobadas por Pelayo a las 10:02) Ondular la semana, en el editor de
// FBE Equipo: un ejercicio que se repite en dos o tres sesiones lleva el botón «Pesado, medio y ligero», que reparte su rango
// en tramos (el pesado, el primer día; el esfuerzo no cambia), y una sugerencia discreta de variante para la segunda sesión,
// con las de su misma familia. Lo aplica el coach con el botón; la app no cambia nada sola.
import { repetidos, tramosOndular, textoVariante, BOTON_ONDULAR } from '../../logica/periodo-equipo.js';
import { movimientoDe } from '../../logica/seleccion.js';

// sesiones y porSesion: las de la semana; ejercicios: { id: ejercicio }; biblioteca: todos (para las variantes);
// alAplicar([{ id, reps_min, reps_max }]): guarda los rangos nuevos
export function OndularSemana({ sesiones = [], porSesion = {}, ejercicios = {}, biblioteca = [], alAplicar = null }) {
  const reps = repetidos(sesiones, porSesion);
  const filas = Object.entries(reps).map(([id, ps]) => {
    const ej = ejercicios[id] || {};
    const p0 = ps[0];
    const mismos = ps.every((p) => p.reps_min === p0.reps_min && p.reps_max === p0.reps_max && !Array.isArray(p.series_detalle));
    const tramos = mismos ? tramosOndular(p0.reps_min, p0.reps_max, ps.length) : null;
    const mov = movimientoDe(ej);
    const variantes = (ej.alternativas || []).map((x) => (biblioteca || []).find((b) => b.id === x)).filter((b) => b && b.activo !== false && (!mov || movimientoDe(b) === mov)).map((b) => b.nombre.toLocaleLowerCase('es'));
    return { id, ej, ps, tramos, variantes };
  }).filter((f) => f.tramos || f.variantes.length);
  if (!filas.length) return null;
  return (
    <div class="pila-xs" data-ondular="">
      {filas.map((f) => (
        <div key={f.id} class="pila-xs">
          {f.tramos && alAplicar && (
            <p class="mini fila-envolver">
              <span>{f.ej.nombre}: {f.ps.length} veces con {f.ps[0].reps_min}-{f.ps[0].reps_max}.</span>
              <button type="button" class="btn-texto mini" data-ondular-boton={f.id} onClick={() => alAplicar(f.ps.map((p, i) => ({ id: p.id, ...f.tramos[i] })))}>{BOTON_ONDULAR}</button>
              <span class="terciario">({f.tramos.map((t) => `${t.reps_min}-${t.reps_max}`).join(', ')})</span>
            </p>
          )}
          {f.variantes.length > 0 && <p class="mini secundario" data-variante-sugerida={f.id}>{textoVariante(f.ej.nombre || 'Este ejercicio', f.ps.length, f.variantes)}</p>}
        </div>
      ))}
    </div>
  );
}
