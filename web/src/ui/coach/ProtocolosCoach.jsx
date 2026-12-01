// Protocolos FBE (migración 115), en la ficha del atleta: los que tiene activados, su recordatorio y los días que los ha
// marcado esta semana. Solo para mirar: los activa y los marca cada atleta. Sin la 115 o sin ninguno, una línea o nada.
// (mejoras, 2/12/2026) su racha y sus 5 semanas (F17) y los que tuvo y quitó (F18), con lo que ya devuelve la base
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { fechaMadrid, fmtCorta } from '../../logica/fechas.js';
import { leerProtocolos } from '../../datos/api-protocolos.js';

import { activosDe, estadoProtocolo, textoRecordatorio, rachaProtocolo, historialProtocolo, protocoloPorId } from '../../logica/protocolos.js';

// (mejoras) el tamaño y el color del icono, en el propio icono
const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });

export function ProtocolosCoach({ atleta }) {
  const { backend } = useApp();
  const estado = useCarga(() => leerProtocolos(backend, { atleta: atleta.id, todos: true }).catch(() => null), [atleta.id]);
  const d = estado.datos;
  if (!d) return null;   // sin la 115, nada
  const hoy = fechaMadrid();
  const activos = activosDe(d);
  const antes = (d.protocolos || []).filter((x) => x.activo === false).map((x) => protocoloPorId(x.protocolo)).filter(Boolean);
  const nombre = (atleta.nombre || '').split(' ')[0] || 'El atleta';
  return (
    <section class="seccion protocolos-coach" aria-label="Protocolos">
      <h2>Protocolos</h2>
      {!activos.length ? <p class="peq secundario">{nombre} no tiene ninguno activado. Los activa cada atleta en Más → Protocolos.</p> : (
        <div class="panel"><ul class="lista">
          {activos.map(({ protocolo: p }) => {
            const st = estadoProtocolo(d, p.id, hoy);
            const racha = rachaProtocolo(d, p.id, hoy);
            const h = historialProtocolo(d, p.id, hoy);
            return (
              <li key={p.id} class="prot-coach-fila">
                <span class="pila-xs"><span class="nombre">{p.titulo}</span>
                  <span class="detalle">{[textoRecordatorio(st.aviso, p), st.desde ? `desde el ${fmtCorta(st.desde)}` : null].filter(Boolean).join(', ')}</span>
                  <span class="mini terciario prot-coach-mas">
                    {racha >= 2 && <span class="prot-coach-racha"><Icono n="llama" style={ico(12, 'oro')} /> {`${racha} días seguidos`}</span>}
                    {h.posibles > 7 && <span>{`5 semanas: ${h.hechos} de ${h.posibles} días`}</span>}
                  </span></span>
                <span class="suplemento-semana" aria-label={`Lo ha marcado ${st.hechos7} de los últimos 7 días`}>
                  {st.semana.map((x) => <span key={x.fecha} class="punto-dia" data-hecho={x.hecho ? '' : undefined} aria-hidden="true" />)}
                  <span class="mini num">{st.hechos7}/7</span>
                </span>
              </li>
            );
          })}
        </ul></div>
      )}
      {antes.length > 0 && <p class="mini secundario prot-coach-antes">{`También probó: ${antes.map((x) => x.titulo).join(', ')}.`}</p>}
      <p class="mini terciario">Solo lo ves: los activa, elige su recordatorio y los marca cada atleta.</p>
    </section>
  );
}
