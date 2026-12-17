// «Tu semana base» (8/12/2026; logica/semana-base.js la cuenta y datos/api-semana-base.js la lee): las cuatro piezas de
// la semana (fuerza, cardio, caminar y movilidad). La enseñan la entrada de Movimiento (Protocolos), la línea de los lunes
// en Hoy (la semana pasada) y la ficha del atleta en el coach. Nunca cambia su plan: solo dice qué pieza falta.
import { useApp, useCarga, Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { fechaMadrid, lunesDe, sumarDias } from '../logica/fechas.js';
import { SEMANA_COMPLETA, SEMANA_BASE_EXPLICA, lineaLunes } from '../logica/semana-base.js';
import { apuntarProtocolo } from './protocolos-ir.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });

// La semana base de un atleta (la de esta semana, o la pasada con pasada = true); { datos, cargando, recargar }
// (14/12/2026) recordada como lo demás de Hoy: los lunes, ir y volver a Hoy enseguida no la vuelve a pedir entera
export function useSemanaBase({ atletaId, salud = false, pasada = false }) {
  const { backend, api } = useApp();
  const hoy = fechaMadrid();
  const lunes = pasada ? sumarDias(lunesDe(hoy), -7) : lunesDe(hoy);
  return useCarga(() => (atletaId
    ? import('../datos/api-semana-base.js').then((m) => m.leerSemanaBase(backend, api, { atleta: atletaId, lunes, hoy, salud })).catch(() => null)
    : Promise.resolve(null)), [atletaId, lunes, salud], { recuerdo: atletaId ? `semana-base:${atletaId}:${lunes}:${salud ? 1 : 0}` : null });
}

// Las cuatro piezas. compacta: en el coach (sin ilustraciones, en una fila)
export function PiezasSemanaBase({ base, compacta = false }) {
  if (!base) return null;
  return (
    <ul class={`smb-piezas${compacta ? ' smb-compacta' : ''}`} aria-label="Las cuatro piezas de la semana">
      {base.piezas.map((p) => (
        <li key={p.id} class="smb-pieza" data-pieza={p.id} data-completa={p.completa ? '' : undefined} data-sin={p.sinApuntar ? '' : undefined}>
          <span class="smb-pieza-img" aria-hidden="true">
            {!compacta && hayImagen(p.img) ? <Imagen id={p.img} clase="smb-img" tamanos="96px" /> : <Icono n={p.icono} style={ico(compacta ? 16 : 20)} />}
          </span>
          <span class="smb-pieza-txt">
            <strong class="smb-pieza-t">{p.titulo}</strong>
            <span class="peq smb-pieza-v">{p.texto}</span>
            {p.nota && !compacta && <span class="mini terciario smb-pieza-nota">{p.nota}</span>}
          </span>
          {!p.sinApuntar && <span class="smb-barra" style={`--f:${p.progreso}`} aria-hidden="true" />}
          {p.completa && <span class="smb-ok" role="img" aria-label="Completa"><Icono n="hecho" style={ico(14)} /></span>}
        </li>
      ))}
    </ul>
  );
}

// La cabecera del bloque: «Tu semana base» y, con las cuatro, «Semana completa»
export function CabeceraSemanaBase({ base, titulo = 'Tu semana base', nivel = 2 }) {
  const H = nivel === 3 ? 'h3' : 'h2';
  return (
    <div class="separa smb-cab">
      <H class="etq prot-h smb-h"><Icono n="calendario" style={ico(16, 'morado')} /> {titulo}</H>
      {base?.todas && <span class="chip ok smb-completa"><Icono n="hecho" style={ico(14)} /> {SEMANA_COMPLETA}</span>}
    </div>
  );
}

// (Hoy, los lunes) la semana pasada en una línea, con su enlace a la sección Movimiento. Nada si no hay nada que decir
export function LineaSemanaBase({ irA, salud = false }) {
  const { atleta } = useApp();
  const base = useSemanaBase({ atletaId: atleta?.id, salud, pasada: true });
  const t = lineaLunes(base.datos);
  if (!t) return null;
  const ver = () => { apuntarProtocolo('seccion:movimiento'); irA?.('protocolos'); };
  return (
    <button type="button" class="panel smb-lunes" data-completa={base.datos?.todas ? '' : undefined} onClick={ver}>
      <span class="smb-lunes-ico" aria-hidden="true"><Icono n={base.datos?.todas ? 'hecho' : 'calendario'} style={ico(16)} /></span>
      <span class="pila-xs"><strong class="peq">{t}</strong><span class="mini secundario">Fuerza, cardio, pasos y movilidad de la semana pasada</span></span>
      <Icono n="derecha" style={ico(16, 'tinta-3')} />
    </button>
  );
}

// (seguimiento, 17/12/2026, punto 7) En Progreso → Resumen: tu semana base de esta semana (fuerza, cardio, caminar y
// movilidad, OMS 2020 y Paluch 2022), con su enlace a Movimiento para completarla. Hasta ahora solo salía en Protocolos y,
// los lunes, la de la semana pasada en Hoy. Nada si no se puede leer.
export function SemanaBaseProgreso({ irA, salud = false }) {
  const { atleta } = useApp();
  const base = useSemanaBase({ atletaId: atleta?.id, salud });
  const b = base.datos;
  if (!b) return null;
  const ver = () => { apuntarProtocolo('seccion:movimiento'); irA?.('protocolos'); };
  return (
    <section class="seccion smb-progreso" aria-label="Tu semana base">
      <CabeceraSemanaBase base={b} titulo="Tu semana base" />
      <div class="panel panel-pad pila-s">
        <p class="mini secundario">{SEMANA_BASE_EXPLICA}</p>
        <PiezasSemanaBase base={b} />
        {irA && !b.todas && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={ver}><Icono n="diana" style={ico(16)} /> Cómo completarla</button>}
      </div>
    </section>
  );
}
