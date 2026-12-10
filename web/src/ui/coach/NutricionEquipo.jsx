// (9/12/2026, nutricion, tanda 5: para el coach) «Nutrición del equipo»: de un vistazo, quién no tiene plan, quién pide
// cambiar una receta, quién apunta poco y quién no se pesa; y de cada uno, su plan y cómo va esta semana. Se abre desde
// «Más de la lista»; al tocar a alguien, su ficha en Nutrición. En su propio trozo. La lógica, en logica/nutricion-equipo.js.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Avatar, Icono, Siluetas, ErrorCaja, Vacio } from '../comunes.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { ESTADOS_NUTRI, NOMBRE_ESTADO_NUTRI, conNutricionDeCoach, cuentaNutricion, textoPlanEquipo, textoApuntado, textoPesadas, textoCambios } from '../../logica/nutricion-equipo.js';

const CHIP = { sin_plan: 'alerta', cambio: 'aviso', poco: 'aviso', sin_peso: 'info', bien: 'ok' };

export function HojaNutricionEquipo({ filas = [], abrir, alCerrar }) {
  const { backend } = useApp();
  const hoy = hoyISO();
  const quienes = conNutricionDeCoach(filas);
  const d = useCarga(() => import('../../datos/nutricion-equipo.js').then((m) => m.nutricionDelEquipo(backend, quienes, hoy)), [quienes.map((q) => q.atleta_id).join()]);
  const [solo, setSolo] = useState(null);
  const todas = d.datos || [];
  const cuenta = cuentaNutricion(todas);
  const lista = solo ? todas.filter((f) => f.estado === solo) : todas;
  return (
    <Hoja titulo="Nutrición del equipo" alCerrar={alCerrar} ancho>
      {!quienes.length ? <Vacio icono="nutricion" imagen="coach-nutricion" titulo="Nadie lleva la nutrición contigo todavía" />
        : d.error ? <ErrorCaja error={d.error} reintentar={() => d.recargar(true)} />
        : !d.datos ? <Siluetas forma="lista" n={5} texto="Mirando la nutrición del equipo" /> : (
          <div class="pila">
            <p class="peq secundario" style={{ margin: 0 }}>Los últimos 7 días de quien lleva la nutrición contigo. Delante, quien necesita algo.</p>
            <div class="fila-envolver nutri-eq-filtros" role="group" aria-label="Ver solo">
              {ESTADOS_NUTRI.filter((e) => cuenta[e] > 0).map((e) => (
                <button type="button" key={e} class="alim-chip compra-chip" data-nutri-filtro={e} data-estado={solo === e ? 'si' : ''} aria-pressed={solo === e ? 'true' : 'false'} onClick={() => setSolo(solo === e ? null : e)}>
                  <span>{NOMBRE_ESTADO_NUTRI[e]}</span><span class="num terciario">{cuenta[e]}</span>
                </button>
              ))}
            </div>
            <ul class="nutri-equipo" data-nutri-equipo="">
              {lista.map((f) => (
                <li key={f.atleta_id}>
                  <button type="button" class="nutri-eq-fila" data-nutri-atleta={f.atleta_id} data-estado={f.estado} onClick={() => { alCerrar(); abrir(f.atleta_id, 'nutricion'); }}>
                    <Avatar nombre={f.nombre} foto={f.foto} />
                    <span class="pila-xs nutri-eq-datos">
                      <span class="nutri-eq-cab"><strong>{f.nombre}</strong><span class={`chip mini ${CHIP[f.estado]}`}>{NOMBRE_ESTADO_NUTRI[f.estado]}</span></span>
                      {f.plan ? (
                        <>
                          <span class="mini secundario num">{textoPlanEquipo(f)}</span>
                          <span class="mini secundario num">Apuntado: {textoApuntado(f)}</span>
                          <span class="mini terciario num">{[textoPesadas(f), textoCambios(f)].filter(Boolean).join(' · ')}</span>
                        </>
                      ) : <span class="mini secundario">Todavía no le has puesto plan de nutrición.</span>}
                    </span>
                    <Icono n="derecha" />
                  </button>
                </li>
              ))}
            </ul>
            <p class="mini terciario">«Apunta poco»: menos de 3 días de 7. «No se pesa»: más de 10 días sin peso. La primera semana de plan no cuenta.</p>
          </div>
        )}
    </Hoja>
  );
}
