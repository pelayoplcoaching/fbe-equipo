// (4/12/2026, capítulo de periodización, entrega 3, decisión E; frases aprobadas por Pelayo a las 10:02) «Tu plan», en «Tu
// bloque»: las fases de su plan del año con sus fechas y su fecha clave, y «Ahora: {fase}, hasta el {fecha}. Después:
// {fase}.». Sin las notas de su coach ni lo que tendrán los bloques que vienen. Sin la 126 o sin plan, nada.
import { useApp, useCarga } from '../comunes.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { LineaFases } from '../LineaFases.jsx';
import { TITULO_ATLETA, textoAhora, dondeEnPlan, fechaCorta, semanasHasta } from '../../logica/plan-anual.js';

export function TuPlan() {
  const { backend, atleta } = useApp();
  const d = useCarga(() => import('../../datos/api-plan.js').then((m) => m.miPlan(backend)).catch(() => null), [atleta?.id]);
  if (!d.datos) return null;
  const hoy = hoyISO();
  const { fases, clave } = d.datos;
  const { ahora } = dondeEnPlan(fases, hoy);
  const linea = textoAhora(fases, hoy);
  const n = clave ? semanasHasta(clave.fecha, hoy) : null;
  return (
    <section class="pila-s tu-plan" aria-labelledby="tu-plan-t" data-tu-plan="">
      <h3 id="tu-plan-t" class="sub-seccion">{TITULO_ATLETA}</h3>
      {linea && <p class="peq" data-tu-plan-ahora="">{linea}</p>}
      {clave && n != null && n >= 0 && <p class="mini secundario">Fecha clave: {clave.que}, el {fechaCorta(clave.fecha)}{n > 0 ? ` (${n === 1 ? 'queda 1 semana' : `quedan ${n} semanas`})` : ''}.</p>}
      <LineaFases fases={fases} hoy={hoy} />
      {fases.length > 0 && (
        <ol class="plan-fases plan-fases-atleta">
          {fases.map((f) => (
            <li key={f.id} class={`plan-fase fb13-fa plan-${f.tipo}${ahora?.id === f.id ? ' plan-ahora' : ''}${String(f.hasta) < hoy ? ' plan-pasada' : ''}`}>
              <strong>{f.nombre}</strong><span class="mini terciario">del {fechaCorta(f.desde)} al {fechaCorta(f.hasta)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
