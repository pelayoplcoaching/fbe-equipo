// «Tu año como coach» (19/12/2026; logica/anio-coach.js): el año del coach en una historia, como «Tu año en FBE» de los
// atletas (ui/atleta/TuAnioHistoria.jsx, mismas piezas y estilos). En diciembre y enero: una tarjeta arriba del panel hasta
// que la abre o la quita, y siempre que toque, una fila en Cuenta. Solo recuentos; al compartir, ningún nombre.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Capa, PortadaHistoria, usePreferencia } from '../comunes.jsx';
import { useHistoriaTacto, BotonPausa } from '../historia-tacto.js';
import { HojaCompartir } from '../compartir-perezoso.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenCelebracion } from '../../logica/imagenes.js';
import { anioParaResumen } from '../../logica/anio.js';
import { datosCompartirAnioCoach } from '../../logica/anio-coach.js';
import { hoyISO } from '../../logica/fechas.js';

const pl = (n, uno, varios) => (n === 1 ? uno : varios);

function useAnioCoach(anio) {
  const { api } = useApp();
  return useCarga(() => (anio ? api.anioCoach(anio, hoyISO()).catch(() => null) : Promise.resolve(null)), [anio], { recuerdo: anio ? `tu-anio-coach:${anio}` : null });
}

// Arriba del panel (diciembre y enero), hasta que la abre o la quita
export function TarjetaAnioCoach() {
  const anio = anioParaResumen(hoyISO());
  const [visto, setVisto] = usePreferencia('fbe-tu-anio-coach-visto', null);
  const [abierta, setAbierta] = useState(false);
  // (abierta, se sigue teniendo aunque ya cuente como vista)
  const r = useAnioCoach(anio && (visto !== anio || abierta) ? anio : null);
  if (!anio || (visto === anio && !abierta) || !r.datos || r.datos.vacio || r.datos.hechas < 4) return null;
  const x = r.datos;
  return (
    <>
      <section class="tarjeta-semana tarjeta-mes tarjeta-anio" aria-label={`Tu ${anio} como coach`}>
        <button class="tarjeta-semana-abrir" onClick={() => { setAbierta(true); setVisto(anio); }}>
          <PortadaHistoria tono="mes" />
          <span class="pila-xs">
            <span class="mini">Tu {anio} como coach</span>
            <strong>{x.atletas} {pl(x.atletas, 'atleta', 'atletas')}, {x.hechas} sesiones{x.records ? `, ${x.records} ${pl(x.records, 'récord', 'récords')}` : ''}</strong>
            <span class="mini">Toca para verlo</span>
          </span>
          <Icono n="play" />
        </button>
        <button class="btn btn-icono plano tarjeta-semana-quitar" onClick={() => setVisto(anio)} aria-label={`Ocultar tu ${anio} como coach`}><Icono n="cerrar" /></button>
      </section>
      {abierta && <HistoriaAnioCoach resumen={x} alCerrar={() => setAbierta(false)} />}
    </>
  );
}

// En Cuenta, mientras toque (diciembre y enero)
export function FilaAnioCoach() {
  const anio = anioParaResumen(hoyISO());
  const r = useAnioCoach(anio);
  const [abierta, setAbierta] = useState(false);
  if (!anio || !r.datos || r.datos.vacio) return null;
  return (
    <section class="seccion">
      <h2>Tu año</h2>
      <div class="panel">
        <button class="fila-semana fila-anio" onClick={() => setAbierta(true)}>
          <span class="pila-xs">
            <strong>Tu {anio} como coach</strong>
            <span class="peq secundario">{r.datos.atletas} {pl(r.datos.atletas, 'atleta', 'atletas')}, {r.datos.hechas} sesiones de tu equipo</span>
          </span>
          <PortadaHistoria tono="mes peq" />
        </button>
      </div>
      {abierta && <HistoriaAnioCoach resumen={r.datos} alCerrar={() => setAbierta(false)} />}
    </section>
  );
}

export function HistoriaAnioCoach(props) { return <Capa><HistoriaPantalla {...props} /></Capa>; }
function HistoriaPantalla({ resumen: r, alCerrar }) {
  const { perfil } = useApp();
  const nombre = (perfil?.nombre || '').split(' ')[0];
  const siguiente = r.anio + 1;
  const maxMes = Math.max(1, ...r.porMes);
  const rv = r.revisadas;
  const pantallas = [
    { id: 'portada', render: () => (
      <>
        <span class="historia-etq">Tu {r.anio} como coach</span>
        <h2>{nombre ? `${nombre}, ` : ''}este ha sido tu año<small>Lo que has acompañado, semana a semana</small></h2>
        <p class="historia-cifra num">{r.atletas}<small>{pl(r.atletas, 'atleta entrenando contigo', 'atletas entrenando contigo')}</small></p>
        {r.altas > 0 && <p class="historia-texto">{r.altas} {pl(r.altas, 'empezó contigo este año', 'empezaron contigo este año')}.</p>}
      </>
    ) },
    ...(r.programadas.sesiones ? [{ id: 'programado', render: () => (
      <>
        <span class="historia-etq">Has programado</span>
        <p class="historia-cifra num">{r.programadas.sesiones}<small>{pl(r.programadas.sesiones, 'sesión', 'sesiones')}</small></p>
        <p class="historia-texto">en {r.programadas.semanas} {pl(r.programadas.semanas, 'semana de entrenamiento', 'semanas de entrenamiento')}.</p>
      </>
    ) }] : []),
    { id: 'entrenado', render: () => (
      <>
        <span class="historia-etq">Tu equipo ha entrenado</span>
        <p class="historia-cifra num">{r.hechas}<small>{pl(r.hechas, 'sesión', 'sesiones')}</small></p>
        {r.mesTop && <p class="historia-texto">Su mejor mes, {r.mesTop.mes}: {r.mesTop.sesiones} {pl(r.mesTop.sesiones, 'sesión', 'sesiones')}.</p>}
        <div class="anio-barras" role="img" aria-label={`Sesiones del equipo por mes: ${r.porMes.join(', ')}`}>
          {r.porMes.map((n, i) => <span key={i} class={n ? 'si' : ''} style={{ '--h': `${Math.round((n / maxMes) * 100)}%` }}><i /><b aria-hidden="true">{'EFMAMJJASOND'[i]}</b></span>)}
        </div>
      </>
    ) },
    ...(r.totalRevisadas ? [{ id: 'revisado', render: () => (
      <>
        <span class="historia-etq">Has revisado</span>
        <p class="historia-cifra num">{r.totalRevisadas}<small>{pl(r.totalRevisadas, 'revisión', 'revisiones')}</small></p>
        <ul class="anio-frente">
          {[['Sesiones', rv.sesiones], ['Check-ins', rv.checkins], ['Vídeos de técnica', rv.videos], ['Tareas', rv.tareas]].filter(([, n]) => n > 0).map(([t, n]) => (
            <li key={t}><span>{t}</span><span class="num"><strong>{n}</strong></span></li>
          ))}
        </ul>
      </>
    ) }] : []),
    ...(r.records ? [{ id: 'records', render: () => (
      <>
        <span class="historia-etq">Récords de tu equipo</span>
        <p class="historia-cifra num">{r.records}<small>{pl(r.records, 'récord', 'récords')}</small></p>
        <p class="historia-texto">en {r.ejerciciosConRecord} {pl(r.ejerciciosConRecord, 'ejercicio', 'ejercicios distintos')}.</p>
      </>
    ) }] : []),
    ...(r.mensajes ? [{ id: 'mensajes', render: () => (
      <>
        <span class="historia-etq">Has escrito</span>
        <p class="historia-cifra num">{r.mensajes}<small>{pl(r.mensajes, 'mensaje a tus atletas', 'mensajes a tus atletas')}</small></p>
      </>
    ) }] : []),
    ...(r.esencial ? [{ id: 'esencial', render: () => (
      <>
        <span class="historia-etq">FBE Esencial</span>
        <p class="historia-cifra num">{r.esencial}<small>{pl(r.esencial, 'persona empezó', 'personas empezaron')}</small></p>
        <p class="historia-texto">a entrenar por su cuenta con FBE Esencial.</p>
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
    <div class={`historia historia-mes historia-anio ${hayImagen(fondo) ? 'con-fondo' : ''}`} role="dialog" aria-modal="true" aria-label={`Tu ${r.anio} como coach`} ref={caja} tabIndex={-1}>
      <Imagen id={fondo} clase="historia-fondo" tamanos="150vh" prioridad />
      <div class="historia-barras" aria-hidden="true">
        {pantallas.map((p, k) => <span key={p.id} class={k < i ? 'vista' : k === i ? `actual ${quieto ? '' : 'corre'}` : ''}><i /></span>)}
      </div>
      <p class="sr" aria-live="polite">Pantalla {i + 1} de {pantallas.length}</p>
      <button class="btn btn-icono plano historia-cerrar" onClick={alCerrar} aria-label="Cerrar tu año"><Icono n="cerrar" /></button>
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
      <button class="historia-zona siguiente" onClick={() => (ultima ? alCerrar() : ir(1))} aria-label={ultima ? 'Cerrar tu año' : 'Pantalla siguiente'} />
      {compartir && <HojaCompartir logro tipo="equipo" titulo={`Compartir tu ${r.anio} como coach`} datos={datosCompartirAnioCoach(r)} nota="Solo lleva los recuentos del año: ningún nombre de atleta." alCerrar={() => setCompartir(false)} />}
    </div>
  );
}
