// «El año del equipo» (19/12/2026; logica/anio-equipo.js): el año de la comunidad en una historia, con las mismas piezas y
// estilos que «Tu año en FBE» y «Tu año como coach». En diciembre y enero: una tarjeta arriba del muro hasta que se abre o se
// quita, y una fila en Ranking mientras toque. Solo recuentos del equipo; lo tuyo («Tu parte») solo lo ves tú y no se comparte.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Capa, PortadaHistoria, usePreferencia } from './comunes.jsx';
import { useHistoriaTacto, BotonPausa } from './historia-tacto.js';
import { HojaCompartir } from './compartir-perezoso.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { imagenCelebracion } from '../logica/imagenes.js';
import { anioParaResumen } from '../logica/anio.js';
import { datosCompartirAnioEquipo } from '../logica/anio-equipo.js';
import { comunidad1219 } from '../datos/api-comunidad1219.js';
import { miles } from '../logica/celebracion.js';
import { hoyISO } from '../logica/fechas.js';

const pl = (n, uno, varios) => (n === 1 ? uno : varios);
// Con menos, no hay año que contar
const MINIMO = 10;

// Las funciones de esta tanda (datos/api-comunidad1219.js: van con la pantalla Equipo, no en el arranque)
export function useComunidad1219() {
  const { api, backend } = useApp();
  return useMemo(() => comunidad1219(api, backend), [api, backend]);
}
function useAnioEquipo(anio) {
  const c19 = useComunidad1219();
  return useCarga(() => (anio ? c19.anioEquipo(anio, hoyISO()).catch(() => null) : Promise.resolve(null)), [anio], { recuerdo: anio ? `anio-equipo:${anio}` : null });
}
const titular = (x) => `${miles(x.sesiones)} sesiones entre todos${x.records ? `, ${miles(x.records)} ${pl(x.records, 'récord', 'récords')}` : ''}`;

// Arriba del muro (diciembre y enero), hasta que se abre o se quita
export function TarjetaAnioEquipo() {
  const anio = anioParaResumen(hoyISO());
  const [visto, setVisto] = usePreferencia('fbe-anio-equipo-visto', null);
  const [abierta, setAbierta] = useState(false);
  const r = useAnioEquipo(anio && (visto !== anio || abierta) ? anio : null);
  if (!anio || (visto === anio && !abierta) || !r.datos || r.datos.vacio || r.datos.sesiones < MINIMO) return null;
  const x = r.datos;
  return (
    <>
      <section class="tarjeta-semana tarjeta-mes tarjeta-anio" aria-label={`El ${anio} del equipo`}>
        <button class="tarjeta-semana-abrir" onClick={() => { setAbierta(true); setVisto(anio); }}>
          <PortadaHistoria tono="mes" />
          <span class="pila-xs">
            <span class="mini">El {anio} del equipo</span>
            <strong>{titular(x)}</strong>
            <span class="mini">Toca para verlo</span>
          </span>
          <Icono n="play" />
        </button>
        <button class="btn btn-icono plano tarjeta-semana-quitar" onClick={() => setVisto(anio)} aria-label={`Ocultar el ${anio} del equipo`}><Icono n="cerrar" /></button>
      </section>
      {abierta && <HistoriaAnioEquipo resumen={x} alCerrar={() => setAbierta(false)} />}
    </>
  );
}

// En Ranking, mientras toque (diciembre y enero)
export function FilaAnioEquipo() {
  const anio = anioParaResumen(hoyISO());
  const r = useAnioEquipo(anio);
  const [abierta, setAbierta] = useState(false);
  if (!anio || !r.datos || r.datos.vacio || r.datos.sesiones < MINIMO) return null;
  return (
    <section class="panel" aria-label={`El ${anio} del equipo`}>
      <button class="fila-semana c19-fila-anio" onClick={() => setAbierta(true)}>
        <span class="pila-xs">
          <strong>El {anio} del equipo</strong>
          <span class="peq secundario">{titular(r.datos)}</span>
        </span>
        <PortadaHistoria tono="mes peq" />
      </button>
      {abierta && <HistoriaAnioEquipo resumen={r.datos} alCerrar={() => setAbierta(false)} />}
    </section>
  );
}

export function HistoriaAnioEquipo(props) { return <Capa><HistoriaPantalla {...props} /></Capa>; }
function HistoriaPantalla({ resumen: r, alCerrar }) {
  const siguiente = r.anio + 1;
  const maxMes = Math.max(1, ...r.porMes);
  const yo = r.yo && (r.yo.sesiones || r.yo.animosDados || r.yo.animosRecibidos) ? r.yo : null;
  const pantallas = [
    { id: 'portada', render: () => (
      <>
        <span class="historia-etq">El {r.anio} del equipo</span>
        <h2>Este ha sido el año del equipo<small>Lo que habéis hecho entre todos</small></h2>
        {r.miembros > 0 && <p class="historia-cifra num">{r.miembros}<small>{pl(r.miembros, 'persona en el equipo', 'personas en el equipo')}</small></p>}
        {r.nuevos > 0 && <p class="historia-texto">{r.nuevos} {pl(r.nuevos, 'ha entrado este año', 'han entrado este año')}.</p>}
      </>
    ) },
    { id: 'sesiones', render: () => (
      <>
        <span class="historia-etq">Entre todos</span>
        <p class="historia-cifra num">{miles(r.sesiones)}<small>{pl(r.sesiones, 'sesión', 'sesiones')}</small></p>
        {r.mesTop && <p class="historia-texto">El mejor mes, {r.mesTop.mes}: {miles(r.mesTop.sesiones)} {pl(r.mesTop.sesiones, 'sesión', 'sesiones')}.</p>}
        <div class="c19-barras" role="img" aria-label={`Sesiones del equipo por mes: ${r.porMes.join(', ')}`}>
          {r.porMes.map((n, i) => <span key={i} class={`c19-bm${n ? ' c19-si' : ''}`} style={{ '--h': `${Math.round((n / maxMes) * 100)}%` }}><i class="c19-bm-i" /><b class="c19-bm-b" aria-hidden="true">{'EFMAMJJASOND'[i]}</b></span>)}
        </div>
      </>
    ) },
    ...(r.semanas ? [{ id: 'semanas', render: () => (
      <>
        <span class="historia-etq">Constancia</span>
        <p class="historia-cifra num">{miles(r.semanas)}<small>{pl(r.semanas, 'semana completa', 'semanas completas')}</small></p>
        {r.racha > 1 && <p class="historia-texto">La racha más larga del equipo ahora mismo: {r.racha} semanas seguidas.</p>}
      </>
    ) }] : []),
    ...(r.records ? [{ id: 'records', render: () => (
      <>
        <span class="historia-etq">Récords compartidos</span>
        <p class="historia-cifra num">{miles(r.records)}<small>{pl(r.records, 'récord', 'récords')}</small></p>
        <p class="historia-texto">Cada uno, celebrado en el muro.</p>
      </>
    ) }] : []),
    ...(r.retos || r.quedadas ? [{ id: 'juntos', render: () => (
      <>
        <span class="historia-etq">Juntos</span>
        {r.retos > 0
          ? <p class="historia-cifra num">{r.retos}<small>{pl(r.retos, 'reto conseguido', 'retos conseguidos')}</small></p>
          : <p class="historia-cifra num">{r.quedadas}<small>{pl(r.quedadas, 'quedada', 'quedadas')}</small></p>}
        {r.retos > 0 && r.quedadas > 0 && <p class="historia-texto">Y {r.quedadas} {pl(r.quedadas, 'quedada', 'quedadas')} para veros en persona.</p>}
      </>
    ) }] : []),
    ...(r.reaccion ? [{ id: 'reaccion', render: () => (
      <>
        <span class="historia-etq">Vuestra reacción</span>
        <p class="historia-cifra"><span aria-hidden="true">{r.reaccion.emoji}</span><small>{r.reaccion.nombre}</small></p>
        <p class="historia-texto">La más usada en {r.reaccion.meses} {pl(r.reaccion.meses, 'mes', 'meses')} del año.</p>
      </>
    ) }] : []),
    ...(yo ? [{ id: 'tu-parte', render: () => (
      <>
        <span class="historia-etq">Tu parte (solo la ves tú)</span>
        <p class="historia-cifra num">{miles(yo.sesiones)}<small>{pl(yo.sesiones, 'sesión tuya', 'sesiones tuyas')}</small></p>
        <ul class="c19-frente">
          {[['Récords compartidos', yo.records], ['Ánimos que has dado', yo.animosDados], ['Ánimos que has recibido', yo.animosRecibidos]].filter(([, n]) => n > 0).map(([t, n]) => (
            <li key={t} class="c19-fr"><span>{t}</span><span class="num"><strong class="c19-fr-n">{n}</strong></span></li>
          ))}
        </ul>
      </>
    ) }] : []),
  ];
  const [i, setI] = useState(0);
  const [compartir, setCompartir] = useState(false);
  const quieto = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const ultima = i === pantallas.length - 1;
  const ir = (d) => setI((x) => Math.max(0, Math.min(pantallas.length - 1, x + d)));
  const caja = useRef(null);
  const [pausa, alternarPausa] = useHistoriaTacto(caja, { i, n: pantallas.length, ir, alCerrar, parada: compartir });
  useEffect(() => {
    if (quieto || ultima || compartir || pausa) return undefined;
    const t = setTimeout(() => ir(1), 7000);
    return () => clearTimeout(t);
  }, [i, compartir, pausa]);
  useEffect(() => {
    caja.current?.focus();
    const tecla = (e) => {
      if (document.querySelectorAll('[aria-modal="true"]').length > 1) return;
      if (e.key === 'Escape') alCerrar(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  const fondo = imagenCelebracion('bloque');
  return (
    <div class={`historia historia-mes historia-anio ${hayImagen(fondo) ? 'con-fondo' : ''}`} role="dialog" aria-modal="true" aria-label={`El ${r.anio} del equipo`} ref={caja} tabIndex={-1}>
      <Imagen id={fondo} clase="historia-fondo" tamanos="150vh" prioridad />
      <div class="historia-barras" aria-hidden="true">
        {pantallas.map((p, k) => <span key={p.id} class={k < i ? 'vista' : k === i ? `actual ${quieto ? '' : 'corre'}` : ''}><i /></span>)}
      </div>
      <p class="sr" aria-live="polite">Pantalla {i + 1} de {pantallas.length}</p>
      <button class="btn btn-icono plano historia-cerrar" onClick={alCerrar} aria-label="Cerrar el año del equipo"><Icono n="cerrar" /></button>
      {!quieto && <BotonPausa pausa={pausa} alternar={alternarPausa} />}
      <div class="historia-pantalla" key={pantallas[i].id} aria-live="polite">
        {pantallas[i].render()}
        {ultima && (
          <div class="historia-fin-botones">
            <button class="btn btn-grande historia-fin" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartir</button>
            <button class="btn btn-grande historia-fin-2" onClick={alCerrar}>A por {siguiente}</button>
          </div>
        )}
      </div>
      <button class="historia-zona anterior" onClick={() => ir(-1)} disabled={i === 0} aria-label="Pantalla anterior" />
      <button class="historia-zona siguiente" onClick={() => (ultima ? alCerrar() : ir(1))} aria-label={ultima ? 'Cerrar el año del equipo' : 'Pantalla siguiente'} />
      {compartir && <HojaCompartir logro tipo="equipo" titulo={`Compartir el ${r.anio} del equipo`} datos={datosCompartirAnioEquipo(r)} nota="Solo lleva los recuentos del equipo: ningún nombre, y nada de peso ni salud." alCerrar={() => setCompartir(false)} />}
    </div>
  );
}
