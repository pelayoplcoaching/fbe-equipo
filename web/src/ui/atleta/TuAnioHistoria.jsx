// «Tu año en FBE», la historia (v0.104; en su archivo desde la tanda de diciembre, 14/12/2026, que le añade «Frente a
// 2025», tu tipo de atleta y tus objetivos del año siguiente). La tarjeta de Hoy y la fila de Progreso, en
// ui/atleta/TuAnio.jsx. Solo entrenamiento: nada de peso, medidas, nutrición, hábitos ni datos de salud.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, Icono, Capa } from '../comunes.jsx';
import { useHistoriaTacto, BotonPausa } from '../historia-tacto.js';
import { HojaCompartir } from '../compartir-perezoso.jsx';
import { datosCompartirAnio } from '../../logica/anio.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { useObjetivosPropuestos, HojaObjetivos } from './ObjetivosTuyos.jsx';
import { nombreSaludo } from '../../logica/personal.js';
import { num } from '../../logica/calculos.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenCelebracion } from '../../logica/imagenes.js';
import { usePersonal } from './Personal.jsx';
import { useFicha, LoQueMasTeAcompana } from './Musica.jsx';
import { aperturasDe } from '../../logica/musica.js';
import { pesoTxt, pesoNum } from '../../logica/unidades.js';

const toneladas = (kg) => num(Math.round(kg / 100) / 10, 1);
const horas = (min) => (min >= 60 ? `${Math.round(min / 60)} horas` : `${min} minutos`);
// (tanda de diciembre) «Frente a 2025»
const MESES_DE = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaMes = (f) => `${Number(String(f).slice(8, 10))} de ${MESES_DE[Number(String(f).slice(5, 7)) - 1]}`;
const cifraFila = (f, v) => (f.id === 'tonelaje' ? num(v, 1) : String(v));
function difTexto(f) {
  if (!f.dif) return 'Las mismas sesiones que el año pasado';
  const n = Math.abs(f.dif);
  return `${n} ${n === 1 ? 'sesión' : 'sesiones'} ${f.dif > 0 ? 'más' : 'menos'} que el año pasado`;
}

export function HistoriaAnio(props) { return <Capa><HistoriaAnioPantalla {...props} /></Capa>; }
function HistoriaAnioPantalla({ resumen: r, salud = false, alCerrar }) {
  const { atleta, propio } = useApp();
  // (tanda de diciembre) «Para 2027»: el cuestionario de objetivos, a su coach (no en Esencial por su cuenta ni de baja)
  const conCoach = !propio && !esPorSuCuenta(atleta) && atleta?.estado !== 'baja';
  const objetivos = useObjetivosPropuestos();
  const [verObjetivos, setVerObjetivos] = useState(false);
  const siguiente = r.anio + 1;
  const pendientesObj = (objetivos.datos?.propuestas || []).filter((x) => x.estado === 'pendiente').length;
  const personal = usePersonal();
  const nombre = nombreSaludo(personal.datos, atleta?.nombre);
  const maxMes = Math.max(1, ...r.porMes);
  // (v0.104) su música: cuántas veces la abrió desde una sesión este año y su canción de récord
  const veces = aperturasDe(personal.datos?.musica_aperturas, String(r.anio));
  const cancion = useFicha(personal.datos?.cancion_url || null);
  const pantallas = [
    { id: 'portada', render: () => (
      <>
        <span class="historia-etq">Tu {r.anio} en FBE</span>
        <h2>{nombre ? `${nombre}, ` : ''}este ha sido tu año<small>{r.primerDia ? 'Lo que has construido, sesión a sesión' : ''}</small></h2>
        <p class="historia-cifra num">{r.sesiones}<small>{r.sesiones === 1 ? 'sesión' : 'sesiones'}</small></p>
        <p class="historia-texto">{r.dias} {r.dias === 1 ? 'día' : 'días'} entrenando{r.minutos ? `, unas ${horas(r.minutos)}` : ''}.</p>
      </>
    ), comp: true },
    { id: 'volumen', render: () => (
      <>
        <span class="historia-etq">Has movido</span>
        <p class="historia-cifra num">{toneladas(r.tonelaje)}<small>toneladas</small></p>
        <p class="historia-texto">en {r.series} series</p>
      </>
    ), comp: true },
    { id: 'meses', render: () => (
      <>
        <span class="historia-etq">Mes a mes</span>
        {r.mesTop && <h2>Tu mejor mes, {r.mesTop.mes}<small>{r.mesTop.sesiones} {r.mesTop.sesiones === 1 ? 'sesión' : 'sesiones'}</small></h2>}
        <div class="anio-barras" role="img" aria-label={`Sesiones por mes: ${r.porMes.join(', ')}`}>
          {r.porMes.map((n, i) => <span key={i} class={n ? 'si' : ''} style={{ '--h': `${Math.round((n / maxMes) * 100)}%` }}><i /><b aria-hidden="true">{'EFMAMJJASOND'[i]}</b></span>)}
        </div>
      </>
    ), comp: !!r.mesTop },
    { id: 'records', render: () => (
      <>
        <span class="historia-etq">Récords</span>
        <p class="historia-cifra num">{r.records}<small>{r.records === 1 ? 'récord' : 'récords'}</small></p>
        <p class="historia-texto">{r.ejerciciosConRecord ? `en ${r.ejerciciosConRecord} ${r.ejerciciosConRecord === 1 ? 'ejercicio' : 'ejercicios'}` : 'Los récords llegan de sumar semanas: el año que viene, más.'}</p>
      </>
    ), comp: r.records > 0 },
    ...(r.progreso ? [{ id: 'progreso', render: () => (
      <>
        <span class="historia-etq">Lo que más ha subido</span>
        <h2>{r.progreso.ejercicio}</h2>
        <p class="historia-cifra num">+{num(r.progreso.pct, 1)}<small>% de 1RM estimado</small></p>
        <p class="historia-texto num">De {pesoNum(r.progreso.antes, 1)} a {pesoTxt(r.progreso.ahora, 1)}.</p>
      </>
    ), comp: true }] : []),
    { id: 'racha', render: () => (
      <>
        <span class="historia-etq">Tu mejor racha</span>
        <p class="historia-cifra num">{r.mejorRacha}<small>{r.mejorRacha === 1 ? 'semana completa' : 'semanas completas seguidas'}</small></p>
        <p class="historia-texto">{r.semanasCompletas} {r.semanasCompletas === 1 ? 'semana' : 'semanas'} con todo lo previsto hecho.</p>
      </>
    ), comp: r.mejorRacha > 0 },
    ...(veces > 0 || cancion.datos?.titulo ? [{ id: 'musica', render: () => (
      <>
        <span class="historia-etq">Tu música</span>
        {veces > 0 ? <p class="historia-cifra num">{veces}<small>{veces === 1 ? 'sesión con tu música' : 'sesiones con tu música'}</small></p> : <h2>Con banda sonora</h2>}
        {cancion.datos?.titulo && <p class="historia-texto">Y la canción de tus récords: <strong>{cancion.datos.titulo}</strong>.</p>}
        <LoQueMasTeAcompana desde={`${r.anio}-01`} hasta={`${r.anio}-12`} />
      </>
    ) }] : []),
    ...(r.cardio?.sesiones ? [{ id: 'cardio', render: () => (
      <>
        <span class="historia-etq">Cardio</span>
        <p class="historia-cifra num">{r.cardio.minutos}<small>minutos</small></p>
        <p class="historia-texto">{r.cardio.km ? `${num(r.cardio.km, 1)} km en ` : 'En '}{r.cardio.sesiones} {r.cardio.sesiones === 1 ? 'sesión' : 'sesiones'}</p>
      </>
    ), comp: true }] : []),
    // (tanda de diciembre) frente al año anterior (hasta el mismo día), tu tipo de atleta y tus objetivos para el siguiente
    ...(r.frente ? [{ id: 'frente', render: () => (
      <>
        <span class="historia-etq">Frente a {r.frente.anio}</span>
        <h2>{difTexto(r.frente.filas[0])}<small>{r.frente.tramo ? `Hasta el ${diaMes(r.hasta)} de cada año` : 'El año entero'}</small></h2>
        <ul class="anio-frente">
          {r.frente.filas.map((f) => (
            <li key={f.id} class={f.dif > 0 ? 'anio-sube' : f.dif < 0 ? 'anio-baja' : ''}>
              <span>{f.etq}</span>
              <span class="num"><small>{cifraFila(f, f.antes)}</small><Icono n="derecha" /><strong>{cifraFila(f, f.ahora)}</strong></span>
            </li>
          ))}
        </ul>
      </>
    ), comp: true }] : []),
    ...(r.tipo ? [{ id: 'tipo', render: () => (
      <>
        <span class="historia-etq">Tu tipo de atleta en {r.anio}</span>
        <Icono n={{ constancia: 'llama', fuerza: 'trofeo', volumen: 'progreso' }[r.tipo.id] || 'hecho'} class="anio-tipo-ico" />
        <h2>{r.tipo.titulo}</h2>
        <p class="historia-texto">{r.tipo.texto}</p>
      </>
    ), comp: true }] : []),
    ...(conCoach && objetivos.datos ? [{ id: 'objetivos', render: () => (
      <>
        <span class="historia-etq">Para {siguiente}</span>
        <h2>¿A por qué vas en {siguiente}?<small>Cuéntaselo a tu coach: una marca, tu peso, una carrera o lo que tú quieras. Es un minuto.</small></h2>
        <button class="btn btn-grande btn-primario anio-objetivos" onClick={() => setVerObjetivos(true)}><Icono n="diana" /> Mis objetivos para {siguiente}</button>
      </>
    ) }] : []),
  ];
  const [i, setI] = useState(0);
  const [compartir, setCompartir] = useState(false);
  // (belleza 304) la tarjeta que se está compartiendo, tal cual
  const [carta, setCarta] = useState(null);
  const quieto = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const ultima = i === pantallas.length - 1;
  const ir = (d) => setI((x) => Math.max(0, Math.min(pantallas.length - 1, x + d)));
  const caja = useRef(null);
  // (tacto 226-228) mantener pulsado la para; deslizar hacia abajo la cierra y, de lado, pasa de tarjeta
  const [pausa, alternarPausa] = useHistoriaTacto(caja, { i, n: pantallas.length, ir, alCerrar, parada: compartir || !!carta || verObjetivos });
  useEffect(() => {
    if (quieto || ultima || compartir || carta || pausa || verObjetivos) return undefined;
    const t = setTimeout(() => ir(1), 7000);
    return () => clearTimeout(t);
  }, [i, compartir, carta, pausa, verObjetivos]);
  const abrirCarta = (id) => import('../../logica/historia-cartas.js').then((m) => { const c = m.cartaAnio(r, id); if (c) setCarta(c); }).catch(() => {});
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
    <div class={`historia historia-mes historia-anio ${hayImagen(fondo) ? 'con-fondo' : ''}`} role="dialog" aria-modal="true" aria-label={`Tu ${r.anio} en FBE`} ref={caja} tabIndex={-1}>
      <Imagen id={fondo} clase="historia-fondo" tamanos="150vh" prioridad />
      <div class="historia-barras" aria-hidden="true">
        {pantallas.map((p, k) => <span key={p.id} class={k < i ? 'vista' : k === i ? `actual ${quieto ? '' : 'corre'}` : ''}><i /></span>)}
      </div>
      <p class="sr" aria-live="polite">Pantalla {i + 1} de {pantallas.length}</p>
      <button class="btn btn-icono plano historia-cerrar" onClick={alCerrar} aria-label="Cerrar tu año"><Icono n="cerrar" /></button>
      {!quieto && <BotonPausa pausa={pausa} alternar={alternarPausa} />}
      {pantallas[i].comp && <button type="button" class="btn btn-icono plano historia-cerrar historia-comp" onClick={() => abrirCarta(pantallas[i].id)} aria-label="Compartir esta tarjeta"><Icono n="compartir" /></button>}
      <div class="historia-pantalla" key={pantallas[i].id} aria-live="polite">
        {pantallas[i].render()}
        {ultima && (
          <div class="historia-fin-botones">
            <button class="btn btn-grande historia-fin" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartir</button>
            <button class="btn btn-grande historia-fin-2" onClick={alCerrar}>A por el siguiente</button>
          </div>
        )}
      </div>
      <button class="historia-zona anterior" onClick={() => ir(-1)} disabled={i === 0} aria-label="Pantalla anterior" />
      <button class="historia-zona siguiente" onClick={() => (ultima ? alCerrar() : ir(1))} aria-label={ultima ? 'Cerrar tu año' : 'Pantalla siguiente'} />
      {verObjetivos && <HojaObjetivos salud={salud} otraVez={!!objetivos.datos?.contestado_en} pendientes={pendientesObj} alCerrar={() => setVerObjetivos(false)} alEnviar={() => objetivos.recargar(true)} />}
      {carta && <HojaCompartir logro tipo={carta.tipo} titulo="Compartir esta tarjeta" datos={carta} equipo={{ tema: 'logros' }} alCerrar={() => setCarta(null)} />}
      {compartir && <HojaCompartir tipo="anio" equipo={{ tema: 'logros' }} datos={datosCompartirAnio(r)} titulo={`Compartir tu ${r.anio}`} alCerrar={() => setCompartir(false)}
        alt={`Mi ${r.anio} en FBE: ${r.sesiones} sesiones, ${r.dias} días entrenando, ${toneladas(r.tonelaje)} toneladas`}
        nota="Solo lleva tus sesiones, los días entrenados, las series, el tonelaje, los récords, tu racha y el cardio: nada de peso, medidas, nutrición, hábitos ni datos de salud." />}
    </div>
  );
}
