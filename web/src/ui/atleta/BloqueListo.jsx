// (24/12/2026, mejora 20) «Abrir mi bloque»: el bloque ya publicado, antes de que empiece. Un cofre y, debajo, las sesiones de su
// primera semana, que se descubren una detrás de otra (se destapan; el texto no se funde). Se abre desde su tarjeta de Hoy.
import { useApp, useCarga, Cargando } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { imagenEjercicio } from '../../logica/imagenes.js';
import { sesionesDelNuevo } from '../../datos/api-bloque-nuevo.js';
import { Pantalla, Cielo, Lobo, useAnimar } from './BloquePiezas.jsx';
import { conDia, EMPIEZA } from './BloqueNuevo.jsx';

export function HojaNuevo({ bloque, alCerrar }) {
  const { backend } = useApp();
  const s = useCarga(() => sesionesDelNuevo(backend, bloque.semana.id), [bloque.semana.id]);
  return (
    <Pantalla titulo="Tu bloque nuevo" alCerrar={alCerrar}>
      <div class="bqn-cuerpo-pantalla">
        <div class="bqn-cabeza">
          <Cielo />
          <div class="bqn-cabeza-t"><span class="peq">Empieza el lunes {EMPIEZA}</span><h3 class="bqn-titulo">{bloque.nombre}</h3></div>
          <Lobo a="cuest-listo" />
        </div>
        <div class="bqn-panel"><div class="pila">
          {bloque.semana.nota_coach && <p class="peq secundario">{bloque.semana.nota_coach}</p>}
          {s.error ? <div class="error" role="alert">{s.error.message}</div> : !s.datos ? <Cargando /> : s.datos.map((x, i) => (
            <Sesion key={x.id} nombre={x.nombre} i={i}>
              <div class="separa"><strong>{x.nombre}</strong>{x.dia_previsto && <span class="mini secundario">{conDia(x.dia_previsto)}</span>}</div>
              <ul class="lista">{x.ejercicios.map((e) => (
                <li key={e.id} class="bqn-linea"><Imagen id={imagenEjercicio({ id: e.ejercicio_id, nombre: e.nombre })} clase="miniatura-ej" tamanos="48px" alternativa={<span class="miniatura-ej" />} /><span>{e.nombre}</span>
                  <span class="mini secundario num">{e.series} × {e.reps_min === e.reps_max ? e.reps_min : `${e.reps_min}-${e.reps_max}`}</span></li>
              ))}</ul>
            </Sesion>
          ))}
        </div></div>
      </div>
    </Pantalla>
  );
}
function Sesion({ nombre, i, children }) {
  const ref = useAnimar('destapa', null, { retraso: 200 + i * 120 });
  return <section class="bqn-sesion" aria-label={nombre} ref={ref}>{children}</section>;
}
