// (10/12/2026, nutricion, suelta 10; migracion 129) Los recordatorios de nutricion que enciende cada atleta, en Ajustes ->
// Avisos: sus comidas, a la hora que elija para cada una, y pesarse, los dias y a la hora que elija (este, solo si la base
// dice que se le puede ofrecer). Sin la 129 no sale nada. En su propio trozo: lo pide la hoja de Notificaciones.
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga } from './comunes.jsx';
import { NOMBRE_TOMA } from '../logica/comidas.js';
import { DIAS_AVISO, limpiarAvisos, conComida, conPeso, alternarDiaPeso, tomasConAviso, horaValida } from '../logica/avisos-comida.js';

const datos = () => import('../datos/api-avisos-comida.js');

function Hora({ id, valor, etiqueta, alCambiar }) {
  const [v, setV] = useState(valor || '');
  useEffect(() => { setV(valor || ''); }, [valor]);
  return (
    <input id={id} type="time" class="entrada entrada-hora" step="300" value={v} aria-label={etiqueta}
      onInput={(e) => setV(e.currentTarget.value)} onChange={(e) => setV(e.currentTarget.value)}
      onBlur={() => { if (horaValida(v) && v !== valor) alCambiar(v); else if (!horaValida(v)) setV(valor || ''); }} />
  );
}

export function AvisosComida({ atleta }) {
  const { backend, aviso } = useApp();
  const d = useCarga(() => datos().then((m) => m.misAvisosComida(backend, atleta.id)).catch(() => null), [atleta.id]);
  if (!d.datos) return null;
  const { avisos, tomas, peso } = d.datos;
  const guardar = (nuevo) => d.alMomento((x) => (x ? { ...x, avisos: limpiarAvisos(nuevo) } : x), () => datos().then((m) => m.guardarAvisosComida(backend, atleta.id, nuevo)))
    .catch((e) => aviso(e.message, 'error'));
  return (
    <section class="pila-s" aria-labelledby="avc-t" data-avisos-comida="">
      <h3 class="sub-seccion" id="avc-t">Tus comidas, a su hora</h3>
      <div class="panel"><ul class="lista">
        {tomasConAviso(avisos, tomas).map((t) => {
          const h = avisos.comidas[t] || null;
          return (
            <li key={t} class="panel-pad avc-fila" data-aviso-comida={t}>
              <label for={`avc-${t}`}>{NOMBRE_TOMA[t]}</label>
              {h && <Hora id={`avc-h-${t}`} valor={h} etiqueta={`Hora del aviso de ${NOMBRE_TOMA[t].toLowerCase()}`} alCambiar={(x) => guardar(conComida(avisos, t, x))} />}
              <input id={`avc-${t}`} type="checkbox" role="switch" class="interruptor" checked={!!h} onChange={(e) => guardar(conComida(avisos, t, e.currentTarget.checked ? true : null))} />
            </li>
          );
        })}
      </ul></div>
      <p class="mini terciario">A esa hora te llega lo que tengas ese día en tu menú para esa comida, si aún no lo has marcado. Sin nada en el menú, no llega.</p>
      {(peso || avisos.peso) && (
        <>
          <div class="panel"><ul class="lista">
            <li class="panel-pad avc-fila" data-aviso-peso="">
              <label for="avc-peso">Pesarte</label>
              {avisos.peso && <Hora id="avc-h-peso" valor={avisos.peso.hora} etiqueta="Hora del aviso de pesarte" alCambiar={(x) => guardar(conPeso(avisos, { hora: x }))} />}
              <input id="avc-peso" type="checkbox" role="switch" class="interruptor" checked={!!avisos.peso} onChange={(e) => guardar(conPeso(avisos, e.currentTarget.checked ? {} : null))} />
            </li>
            {avisos.peso && (
              <li class="panel-pad">
                <div class="avc-dias" role="group" aria-label="Qué días te lo recuerda">
                  {DIAS_AVISO.map(([n, letra, nombre]) => (
                    <button type="button" key={n} class="avc-dia" data-dia-peso={n} aria-pressed={avisos.peso.dias.includes(n) ? 'true' : 'false'} aria-label={nombre} onClick={() => guardar(alternarDiaPeso(avisos, n))}>{letra}</button>
                  ))}
                </div>
              </li>
            )}
          </ul></div>
          <p class="mini terciario">Los días que elijas, si ese día aún no has apuntado tu peso.</p>
        </>
      )}
    </section>
  );
}
