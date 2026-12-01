// Protocolos FBE (migración 115), en la ficha del atleta: los que tiene activados, su recordatorio y los días que los ha
// marcado esta semana. Solo para mirar: los activa y los marca cada atleta. Sin la 115 o sin ninguno, una línea o nada.
import { useApp, useCarga } from '../comunes.jsx';
import { fechaMadrid, fmtCorta } from '../../logica/fechas.js';
import { leerProtocolos } from '../../datos/api-protocolos.js';
import { activosDe, estadoProtocolo, textoRecordatorio } from '../../logica/protocolos.js';

export function ProtocolosCoach({ atleta }) {
  const { backend } = useApp();
  const estado = useCarga(() => leerProtocolos(backend, { atleta: atleta.id }).catch(() => null), [atleta.id]);
  const d = estado.datos;
  if (!d) return null;   // sin la 115, nada
  const hoy = fechaMadrid();
  const activos = activosDe(d);
  const nombre = (atleta.nombre || '').split(' ')[0] || 'El atleta';
  return (
    <section class="seccion protocolos-coach" aria-label="Protocolos">
      <h2>Protocolos</h2>
      {!activos.length ? <p class="peq secundario">{nombre} no tiene ninguno activado. Los activa cada atleta en Más → Protocolos.</p> : (
        <div class="panel"><ul class="lista">
          {activos.map(({ fila, protocolo: p }) => {
            const st = estadoProtocolo(d, p.id, hoy);
            return (
              <li key={p.id} class="prot-coach-fila">
                <span><span class="nombre">{p.titulo}</span><br />
                  <span class="detalle">{[textoRecordatorio(st.aviso, p), st.desde ? `desde el ${fmtCorta(st.desde)}` : null].filter(Boolean).join(', ')}</span></span>
                <span class="suplemento-semana" aria-label={`Lo ha marcado ${st.hechos7} de los últimos 7 días`}>
                  {st.semana.map((x) => <span key={x.fecha} class="punto-dia" data-hecho={x.hecho ? '' : undefined} aria-hidden="true" />)}
                  <span class="mini num">{st.hechos7}/7</span>
                </span>
              </li>
            );
          })}
        </ul></div>
      )}
      <p class="mini terciario">Solo lo ves: los activa, elige su recordatorio y los marca cada atleta.</p>
    </section>
  );
}
