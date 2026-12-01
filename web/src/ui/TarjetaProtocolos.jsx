// Protocolos FBE (migración 115): la tarjeta de Hoy con los que tiene activados, para marcarlos con un toque (como los
// suplementos), y lo que comparten la pantalla de Protocolos y esta tarjeta: sus datos (useProtocolos, con el mismo
// recuerdo). Se carga aparte (Hoy la pide con perezoso): sin la 115 o sin ninguno activado, no sale nada.
import { useApp, useCarga, Icono } from './comunes.jsx';
import { fechaMadrid } from '../logica/fechas.js';
import { leerProtocolos, marcarProtocolo } from '../datos/api-protocolos.js';
import { activosDe, estadoProtocolo, conHecho } from '../logica/protocolos.js';
import { apuntarProtocolo } from './protocolos-ir.js';

// Lo suyo (null sin la 115). El coach en modo atleta pide los de su propia ficha (la base le pide el atleta)
export function useProtocolos() {
  const { backend, atleta, propio } = useApp();
  return useCarga(() => leerProtocolos(backend, { atleta: propio ? atleta?.id : null }), [atleta?.id, propio], { recuerdo: `protocolos:${atleta?.id}` });
}

export function TarjetaProtocolos({ irA }) {
  const { backend, aviso, atleta } = useApp();
  const estado = useProtocolos();
  const d = estado.datos;
  if (!d || atleta?.estado === 'baja') return null;
  const activos = activosDe(d);
  if (!activos.length) return null;
  const hoy = fechaMadrid();
  const lista = activos.map(({ protocolo: p }) => ({ p, hecho: estadoProtocolo(d, p.id, hoy).hoy }));
  const quedan = lista.filter((x) => !x.hecho).length;
  const marcar = ({ p, hecho }) => estado.alMomento((x) => conHecho(x, p.id, hoy, !hecho), () => marcarProtocolo(backend, p.id, !hecho, hoy)).catch((e) => aviso(e.message, 'error'));
  const ver = (id) => { apuntarProtocolo(id); irA?.('protocolos'); };
  return (
    <section class="panel panel-pad pila-s tarjeta-protocolos" aria-label="Tus protocolos">
      <div class="separa">
        <strong>Tus protocolos</strong>
        <span class={`chip ${quedan ? '' : 'ok'}`}>{quedan ? (quedan === 1 ? 'Te queda 1' : `Te quedan ${quedan}`) : 'Hecho por hoy'}</span>
      </div>
      <ul class="suplementos-lista">
        {lista.map((x) => (
          <li key={x.p.id} class="prot-hoy-fila">
            <button type="button" class="suplemento-fila" aria-pressed={x.hecho ? 'true' : 'false'} onClick={() => marcar(x)}>
              <span class="suplemento-marca" aria-hidden="true">{x.hecho && <Icono n="hecho" />}</span>
              <span class="pila-xs"><span class="suplemento-nombre">{x.p.titulo}</span><span class="mini secundario">{x.p.corto}</span></span>
            </button>
            <button type="button" class="btn-texto peq prot-hoy-ver" onClick={() => ver(x.p.id)} aria-label={`Ver «${x.p.titulo}»`}><Icono n="derecha" /></button>
          </li>
        ))}
      </ul>
      <button type="button" class="btn-texto peq" style="justify-self:start" onClick={() => ver(null)}>Ver todos los protocolos</button>
    </section>
  );
}
