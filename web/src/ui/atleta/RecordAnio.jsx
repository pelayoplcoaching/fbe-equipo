// El récord del año (2/1/2027): en el resumen de la sesión, debajo de los récords de siempre. Se calcula con el historial, ya
// con el resumen a la vista (no lo retrasa) y solo desde febrero. Las reglas, en logica/record-anio.js.
import { Icono, useApp, useCarga } from '../comunes.jsx';
import { Escena } from '../Escena.jsx';
import { textoSerie } from '../../logica/calculos.js';
import { recordsDelAnio, cuentaElAnio, anioDe } from '../../logica/record-anio.js';
import { hoyISO } from '../../logica/fechas.js';

export function RecordAnio({ series, conSiempre = [], sesionId, fecha = null }) {
  const { api, atleta } = useApp();
  const dia = fecha || hoyISO();
  const d = useCarga(() => (cuentaElAnio(dia) && series?.length
    ? api.historial(atleta.id).then((h) => recordsDelAnio(series, h, { sesionId, conSiempre, hoy: dia })) : Promise.resolve([])), [sesionId]);
  const xs = d.datos || [];
  if (!xs.length) return null;
  return (
    <section class="seccion resumen-records resumen-anio" style={{ '--i': 6 }}>
      <h2>{xs.length === 1 ? `Tu mejor marca de ${anioDe(dia)}` : `${xs.length} mejores marcas de ${anioDe(dia)}`}</h2>
      <Escena id="record-anio" />
      <div class="panel">
        <ul class="lista">
          {xs.map((x) => (
            <li class="record" key={x.ejercicio_id}>
              <span class="ico"><Icono n="calendario" /></span>
              <span><strong>{x.nombre}</strong><br /><span class="peq secundario">{x.r.texto}</span></span>
              <span class="num peq">{textoSerie(x.s)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
