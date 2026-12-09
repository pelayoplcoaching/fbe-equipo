// (9/12/2026, nutricion, tanda 4; regla R17) La pausa de dieta en FBE Esencial, bajo «Nutricion de hoy»: tras 12 semanas
// seguidas con un plan para perder grasa, «Hacer la pausa» (dos semanas a mantenimiento) o «Ahora no» (se vuelve a ofrecer a
// las 4 semanas). Mientras dura, lo que toca cada dia es su mantenimiento y la tarjeta dice hasta cuando; se puede terminar
// antes. Lo elegido se guarda en el arbol (123); sin la 123, no sale. Nunca con antecedente de trastorno de la conducta
// alimentaria.
import { useApp, useCarga, useUnaVez } from '../comunes.jsx';
import { Arte } from './EsencialArte.jsx';
import { hoyISO, sumarDias, fmtConDia } from '../../logica/fechas.js';
import { fmtKcal } from '../../logica/nutricion.js';
import { OFERTA_PAUSA, BOTONES_PAUSA, planConPausa, cifrasPausa, ofrecerPausa, enPausa, diasDePausa, textoPausa } from '../../logica/pausa-dieta.js';

const datos = () => import('../../datos/api-pausa.js');

// r: su resumen de nutricion (api.resumenNutricion: el plan, ya con su pausa si la hay); alCambiar: volver a leerlo
export function PausaDieta({ r, alCambiar = null }) {
  const { api, backend, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const plan = r?.plan || null;
  const puede = planConPausa(plan);
  const d = useCarga(() => (puede ? Promise.all([api.esencialTca(atleta.id).catch(() => null), datos().then((m) => m.estadoPausa(backend, atleta.id)).catch(() => undefined)])
    .then(([tca, estado]) => ({ tca: tca === true, estado })) : Promise.resolve(null)), [atleta.id, puede, plan?.pausa?.hasta || '']);
  const [ocupado, una] = useUnaVez();
  if (!puede || !d.datos || d.datos.tca || d.datos.estado === undefined) return null;
  const estado = d.datos.estado;
  const hacer = (fn, texto) => una(async () => {
    const ok = await datos().then(fn).catch(() => false);
    if (!ok) { aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    if (texto) aviso(texto);
    d.recargar?.(true); alCambiar?.();
  });
  if (enPausa(estado, hoy)) {
    const c = cifrasPausa(plan), quedan = diasDePausa(estado, hoy);
    return (
      <section class="nota-coach vid-dias-mas nut-pausa" aria-label="Pausa de dieta" data-pausa-dieta="activa">
        <div class="pila-s">
          <span class="peq">{textoPausa({ ...plan, pausa: c }, fmtConDia(estado.hasta))} <span class="terciario">{quedan === 1 ? 'Hoy es el último día.' : `Te quedan ${quedan} días.`}</span></span>
          <span class="fila-envolver"><button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => hacer((m) => m.terminarPausa(backend, atleta.id, estado, sumarDias(hoy, -1)), 'Pausa terminada: vuelves a tu plan.')}>Terminarla ya</button></span>
        </div>
      </section>
    );
  }
  if (!ofrecerPausa({ plan, planes: r?.planes || [], estado, hoy, tca: d.datos.tca })) return null;
  const c = cifrasPausa(plan);
  return (
    <section class="nota-coach vid-dias-mas nut-pausa" aria-label="Pausa de dieta" data-pausa-dieta="">
      <div class="pila-s">
        <Arte id="esencial-nutri-pausa" />
        <span class="peq">{OFERTA_PAUSA}</span>
        <span class="mini secundario num nut-pausa-cifras">Serían {fmtKcal(c.kcal)} kcal al día durante dos semanas, en lugar de {fmtKcal(plan.kcal)}.</span>
        <div class="fila-envolver" role="group" aria-label="Pausa de dieta">
          <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => hacer((m) => m.empezarPausa(backend, atleta.id, hoy), `Pausa empezada: ${fmtKcal(c.kcal)} kcal al día hasta el ${fmtConDia(sumarDias(hoy, 13))}.`)}>{BOTONES_PAUSA[0]}</button>
          <button type="button" class="btn btn-peq plano" disabled={ocupado} onClick={() => hacer((m) => m.rechazarPausa(backend, atleta.id, hoy), null)}>{BOTONES_PAUSA[1]}</button>
        </div>
      </div>
    </section>
  );
}
