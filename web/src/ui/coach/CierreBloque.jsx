// (4/12/2026, capítulo de periodización, entrega 3, punto 16; frases aprobadas por Pelayo a las 10:02) Al acabar un bloque, el
// informe del coach añade sus obligatorios de la primera semana a la última («De la primera semana a la última: …, de … a
// ….») y, con plan del año (la 126), «Según su plan, ahora toca: {fase}.». El botón «Nuevo bloque» que apunta a esa fase
// está en el plan del año (pestaña Programa).
import { useApp, useCarga } from '../comunes.jsx';
import { pesoTxt } from '../../logica/unidades.js';
import { textoMarcas, textoTocaFase, faseTrasBloque } from '../../logica/plan-anual.js';

const marcaTxt = (m) => `${pesoTxt(m.kg, 2)} × ${m.reps}`;
export function CierreBloque({ r, atletaId }) {
  const { backend } = useApp();
  const plan = useCarga(() => (atletaId ? import('../../datos/api-plan.js').then((m) => m.planDe(backend, atletaId)).catch(() => null) : Promise.resolve(null)), [atletaId]);
  const marcas = r.principales.filter((p) => p.obligatorio && p.marcas);
  const fase = plan.datos ? faseTrasBloque(plan.datos.fases, r.fin) : null;
  if (!marcas.length && !fase) return null;
  return (
    <section class="pila-xs informe-cierre" data-informe-cierre="">
      {marcas.map((p) => <p key={p.ejercicio_id} class="peq">{textoMarcas(p.nombre, marcaTxt(p.marcas.de), marcaTxt(p.marcas.a))}</p>)}
      {fase && <p class="peq" data-informe-fase=""><strong>{textoTocaFase(fase.nombre)}</strong></p>}
    </section>
  );
}

