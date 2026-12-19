// «Tu año en FBE» (v0.104): el año entero en una historia, como «Tu mes». En diciembre, el año en curso; en enero, el
// que acaba de terminar. En Hoy, una tarjeta hasta que la abre o la quita (una vez por año, en este móvil); en Progreso,
// siempre que toque. Solo entrenamiento: nada de peso, medidas, nutrición, hábitos ni datos de salud.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, PortadaHistoria, usePreferencia } from '../comunes.jsx';
import { viajeHistoria } from './TuSemana.jsx';
import { HistoriaAnio } from './TuAnioHistoria.jsx';
import { anioParaResumen, resumenAnio } from '../../logica/anio.js';
import { frenteAnio, tipoDeAtleta } from '../../logica/anio-mas.js';
import { num } from '../../logica/calculos.js';
import { hoyISO } from '../../logica/fechas.js';

const toneladas = (kg) => num(Math.round(kg / 100) / 10, 1);
// (tanda de diciembre) la historia, en su archivo (ui/atleta/TuAnioHistoria.jsx). Va con el arranque, como antes: probado
// en su propio trozo, el reparto de esbuild partía el arranque en seis archivos más y pesaba más comprimido

function useResumenAnio(anio) {
  const { api, atleta } = useApp();
  // (tanda de diciembre) con el año anterior al lado (los mismos datos: api.datosMes trae toda la historia) y su tipo de
  // atleta (logica/anio-mas.js)
  return useCarga(() => (anio ? api.datosMes(atleta.id, { salud: false, nutricion: false, desde: `${anio}-01-01` })
    .then((d) => { const r = resumenAnio(d, anio, hoyISO()); return { ...r, frente: frenteAnio(d, r), tipo: tipoDeAtleta(r) }; }).catch(() => null) : Promise.resolve(null)),
    [atleta.id, anio], { recuerdo: anio ? `tu-anio:${atleta.id}:${anio}` : null });
}

// En Hoy (diciembre y enero), hasta que la abre o la quita
export function TarjetaAnio({ salud = false }) {
  const anio = anioParaResumen(hoyISO());
  const [visto, setVisto] = usePreferencia('fbe-tu-anio-visto', null);
  const [abierta, setAbierta] = useState(false);
  // (19/12/2026) abierta, se sigue teniendo aunque ya cuente como vista: si no, al tocarla se apuntaba como vista, dejaba de
  // tener datos y la historia se cerraba sola nada más abrirse
  const r = useResumenAnio(anio && (visto !== anio || abierta) ? anio : null);
  if (!anio || (visto === anio && !abierta) || !r.datos || r.datos.vacio || r.datos.sesiones < 4) return null;
  return (
    <>
      <section class="tarjeta-semana tarjeta-mes tarjeta-anio" aria-label={`Tu ${anio} en FBE`}>
        <button class="tarjeta-semana-abrir" onClick={(ev) => viajeHistoria(() => { setAbierta(true); setVisto(anio); }, ev.currentTarget)}>
          <PortadaHistoria tono="mes" />
          <span class="pila-xs">
            <span class="mini">Tu {anio} en FBE</span>
            <strong>{r.datos.sesiones} sesiones, {toneladas(r.datos.tonelaje)} toneladas{r.datos.records ? `, ${r.datos.records} récords` : ''}</strong>
            <span class="mini">Toca para verlo</span>
          </span>
          <Icono n="play" />
        </button>
        <button class="btn btn-icono plano tarjeta-semana-quitar" onClick={() => setVisto(anio)} aria-label={`Ocultar tu ${anio}`}><Icono n="cerrar" /></button>
      </section>
      {abierta && <HistoriaAnio resumen={r.datos} salud={salud} alCerrar={() => setAbierta(false)} />}
    </>
  );
}

// En Progreso: «Tu año», mientras toque
export function FilaTuAnio({ salud = false }) {
  const anio = anioParaResumen(hoyISO());
  const r = useResumenAnio(anio);
  const [abierta, setAbierta] = useState(false);
  if (!anio || !r.datos || r.datos.vacio) return null;
  return (
    <section class="seccion">
      <h2>Tu año</h2>
      <div class="panel">
        <button class="fila-semana fila-anio" onClick={() => setAbierta(true)}>
          <span class="pila-xs">
            <strong>Tu {anio} en FBE</strong>
            <span class="peq secundario">{r.datos.sesiones} sesiones, {r.datos.dias} días entrenando{r.datos.records ? `, ${r.datos.records} récords` : ''}</span>
          </span>
          <PortadaHistoria tono="mes peq" />
        </button>
      </div>
      {abierta && <HistoriaAnio resumen={r.datos} salud={salud} alCerrar={() => setAbierta(false)} />}
    </section>
  );
}

