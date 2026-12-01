// Protocolos FBE (migración 115): la tarjeta de Hoy con los que tiene activados, para marcarlos con un toque (como los
// suplementos), y lo que comparten la pantalla de Protocolos y esta tarjeta: sus datos (useProtocolos, con el mismo
// recuerdo). Se carga aparte (Hoy la pide con perezoso): sin la 115 o sin ninguno activado, no sale nada.
// (mejoras, 2/12/2026) su toque al marcar, la celebración al acabar todos (F15), la hora de cada pendiente (F16), su racha
// y un anillo con los que lleva hoy
import { useApp, useCarga, Icono } from './comunes.jsx';
import { fechaMadrid } from '../logica/fechas.js';
import { leerProtocolos, marcarProtocolo } from '../datos/api-protocolos.js';
import { activosDe, estadoProtocolo, conHecho, rachaProtocolo, avisoDeHoy } from '../logica/protocolos.js';
import { apuntarProtocolo } from './protocolos-ir.js';
import { vibrar } from './hapticos.js';

// (mejoras) el tamaño y el color de cada icono, en el propio icono: así no hacen falta reglas que choquen con las de otros sitios
const ico = (t, c = null, mas = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}), ...mas });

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
  const lista = activos.map(({ protocolo: p }) => { const st = estadoProtocolo(d, p.id, hoy); return { p, hecho: st.hoy, aviso: st.aviso ? avisoDeHoy(st.aviso, p, hoy) : null, racha: rachaProtocolo(d, p.id, hoy) }; });
  const quedan = lista.filter((x) => !x.hecho).length;
  const marcar = ({ p, hecho }) => {
    // (F15) un toque al marcar y, si era el último que quedaba, la celebración
    const ultimo = !hecho && quedan === 1;
    vibrar(ultimo ? 'celebrar' : hecho ? 'elegir' : 'hecho', { sonido: false });
    return estado.alMomento((x) => conHecho(x, p.id, hoy, !hecho), () => marcarProtocolo(backend, p.id, !hecho, hoy))
      .then(() => { if (ultimo) aviso('¡Todos los de hoy, hechos!'); }).catch((e) => aviso(e.message, 'error'));
  };
  const f = lista.length ? (lista.length - quedan) / lista.length : 0;
  const ver = (id) => { apuntarProtocolo(id); irA?.('protocolos'); };
  return (
    <section class="panel panel-pad pila-s tarjeta-protocolos" aria-label="Tus protocolos" data-todos={quedan ? undefined : ''}>
      <div class="separa">
        <span class="prot-hoy-cab"><span class="prot-hoy-aro" style={`--f:${f}`} data-ok={quedan ? undefined : ''} aria-hidden="true"><Icono n="sol" style={ico(16, quedan ? 'morado' : 'ok', { gridArea: '1 / 1', position: 'relative' })} /></span><strong>Tus protocolos</strong></span>
        <span class={`chip ${quedan ? '' : 'ok'}`}>{quedan ? (quedan === 1 ? 'Te queda 1' : `Te quedan ${quedan}`) : 'Hecho por hoy'}</span>
      </div>
      <ul class="suplementos-lista">
        {lista.map((x) => (
          <li key={x.p.id} class="prot-hoy-fila">
            <button type="button" class="suplemento-fila" aria-pressed={x.hecho ? 'true' : 'false'} onClick={() => marcar(x)}>
              <span class="suplemento-marca prot-marca" aria-hidden="true">{x.hecho && <Icono n="hecho" />}</span>
              <span class="pila-xs"><span class="suplemento-nombre">{x.p.titulo}</span><span class="mini secundario">{x.p.corto}</span>
                {(x.racha >= 2 || (!x.hecho && x.aviso)) && <span class="prot-hoy-extra mini">
                  {!x.hecho && x.aviso && <span class="terciario"><Icono n="reloj" style={ico(12)} /> {`Aviso a las ${x.aviso}`}</span>}
                  {x.racha >= 2 && <span class="prot-hoy-racha"><Icono n="llama" style={ico(12, 'oro')} /> {`${x.racha} días seguidos`}</span>}</span>}</span>
            </button>
            <button type="button" class="btn-texto peq prot-hoy-ver" onClick={() => ver(x.p.id)} aria-label={`Ver «${x.p.titulo}»`}><Icono n="derecha" /></button>
          </li>
        ))}
      </ul>
      <button type="button" class="btn-texto peq" style="justify-self:start" onClick={() => ver(null)}>Ver todos los protocolos</button>
    </section>
  );
}
