// (27/12/2026, encargo de Pelayo) «Qué le ha funcionado», en el informe del bloque que ve el coach: de cada ejercicio, cuánto ha cambiado
// su 1RM estimado y con cuántas series a la semana; y de cada músculo, este bloque al lado de los de antes. Y lo mismo de todo el equipo
// (Atletas, «Más»). Solo lo ve él; al atleta le llega si se lo manda, por el chat y con sus palabras. Siempre con «Orienta, no demuestra».
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Cargando, Vacio } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { NOMBRE_GRUPO } from '../../logica/calculos.js';
import { ORIENTA, MIN_SEMANAS, UMBRAL, MIN_ATLETAS, fraseFunciona, porMusculo, cambioTxt, seriesTxt, mensajeFunciona, delEquipo } from '../../logica/que-funciona.js';
import { funcionaDe, funcionaEquipo } from '../../datos/api-que-funciona.js';
import { HojaMandar } from './HojaMandar.jsx';

const CLASE = { sube: ['arriba', 'ok', 'sube'], igual: ['menos', '', 'parecido'], baja: ['abajo', 'aviso', 'baja'] };
const coma = (x) => String(x).replace('.', ',');

function Cambio({ e }) {
  if (e.cambio == null) return <span class="mini terciario qf-nada">{e.reps != null ? `${e.reps > 0 ? '+' : e.reps < 0 ? '−' : ''}${coma(Math.abs(e.reps))} rep.` : 'faltan semanas'}</span>;
  const [icono, tono, dice] = CLASE[e.clase];
  return <span class={`chip num ${tono}`}><Icono n={icono} /><span class="sr">{dice}, </span>{cambioTxt(e.cambio)}</span>;
}
const detalle = (e) => [seriesTxt(e.series), e.rpe != null ? `RPE ${coma(e.rpe)}` : 'sin RPE', `${e.semanas} ${e.semanas === 1 ? 'semana' : 'semanas'}`].join(' · ');

function Lista({ ejercicios }) {
  const [todos, setTodos] = useState(false);
  const xs = todos ? ejercicios : ejercicios.slice(0, 8);
  return (
    <>
      <ul class="qf-lista">
        {xs.map((e) => <li key={e.ejercicio_id}><span class="pila-xs"><strong>{e.nombre}</strong><span class="mini secundario num">{detalle(e)}</span></span><Cambio e={e} /></li>)}
      </ul>
      {ejercicios.length > 8 && <button type="button" class="btn-texto mini qf-mas" aria-expanded={todos ? 'true' : 'false'} onClick={() => setTodos(!todos)}>{todos ? 'Ver menos' : `Ver los ${ejercicios.length}`}</button>}
    </>
  );
}

function PorMusculo({ filas }) {
  if (!filas.length) return null;
  const cols = [...new Map(filas.flatMap((f) => f.bloques).map((b) => [b.id, b.numero])).entries()].slice(0, 4);
  return (
    <section class="pila-s">
      <h4 class="peq">Por músculo: series a la semana y cuánto ha cambiado</h4>
      <div class="qf-tabla-env" tabIndex={0} role="group" aria-label="Por músculo, este bloque y los de antes">
        <table class="qf-tabla num">
          <thead><tr><th scope="col">Músculo</th>{cols.map(([id, n], i) => <th key={id} scope="col">{i === 0 ? 'Este' : n ? `Bloque ${n}` : 'Antes'}</th>)}</tr></thead>
          <tbody>{filas.map((f) => (
            <tr key={f.grupo}><th scope="row">{NOMBRE_GRUPO[f.grupo] || f.grupo}</th>
              {cols.map(([id]) => { const b = f.bloques.find((x) => x.id === id); return <td key={id}>{b ? <><b>{coma(b.series)}</b> <span class={b.clase === 'sube' ? 'qf-ok' : b.clase === 'baja' ? 'qf-mal' : 'secundario'}>{cambioTxt(b.cambio)}</span></> : <span class="terciario">sin datos</span>}</td>; })}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

const Orienta = () => (
  <div class="pila-xs">
    <p class="peq qf-orienta"><Icono n="pregunta" /> <span>{ORIENTA}</span></p>
    <details class="qf-como"><summary>Cómo se calcula</summary>
      <p class="mini secundario">Se compara la media de sus dos primeras semanas con la de las dos últimas, con la mejor serie de cada semana pasada a 1RM estimado. Las semanas de descarga no cuentan. Sube con un {UMBRAL} % o más: al repetir una prueba de 1RM, el resultado ya varía un 4,2 % (mediana de 32 estudios, <a href="https://doi.org/10.1186/s40798-020-00260-z" target="_blank" rel="noopener noreferrer">doi 10.1186/s40798-020-00260-z</a>). Hacen falta {MIN_SEMANAS} semanas con marca. Quien lleva años entrenando sube menos en un bloque: mira también la cifra.</p>
    </details>
  </div>
);

export function QueFunciona({ atletaId, bloqueId, terminado = false }) {
  const { api, backend } = useApp();
  const d = useCarga(() => funcionaDe(api, backend, atletaId).catch(() => []), [atletaId]);
  const at = useCarga(() => api.ficha(atletaId).then((x) => x?.atleta?.nombre || '').catch(() => ''), [atletaId]);
  const [mandar, setMandar] = useState(false);
  const i = (d.datos || []).findIndex((x) => x.id === bloqueId);
  if (i < 0) return null;
  const este = d.datos[i], { r } = este;
  const hayAlgo = r.ejercicios.some((e) => e.cambio != null || e.reps != null);
  if (!hayAlgo && !terminado) return null;
  const nombre = at.datos || '';
  return (
    <section class="pila-s qf" data-que-funciona="">
      {terminado && <Imagen id={hayAlgo ? 'coach-que-funciona' : 'coach-funciona-vacio'} clase="franja-ilu qf-franja" tamanos="(min-width: 720px) 640px, 92vw" />}
      <h3>{terminado ? 'Qué le ha funcionado' : 'Qué le está funcionando'}</h3>
      <p class="peq">{fraseFunciona(r)}</p>
      {hayAlgo && (
        <>
          <Lista ejercicios={r.ejercicios} />
          <PorMusculo filas={porMusculo(d.datos.slice(i))} />
          <Orienta />
          {terminado && <button type="button" class="btn btn-peq qf-mas" onClick={() => setMandar(true)}><Icono n="mensaje" /> Mandarle un resumen</button>}
        </>
      )}
      {mandar && <HojaMandar atletaId={atletaId} titulo={`Un resumen para ${nombre.split(' ')[0] || 'tu atleta'}`} texto={mensajeFunciona(r, { nombre, bloque: este.numero })} alCerrar={() => setMandar(false)} />}
    </section>
  );
}

// El equipo entero: los ejercicios que comparten tres atletas o más, y cada uno por separado
export function HojaEquipoFunciona({ alCerrar, abrir }) {
  const { api, backend } = useApp();
  const [avance, setAvance] = useState(null);
  const d = useCarga(() => funcionaEquipo(api, backend, { alAvanzar: (n, de) => setAvance([n, de]) }), []);
  const [busca, setBusca] = useState('');
  const [abierto, setAbierto] = useState(null);
  const xs = d.datos || [];
  const comunes = delEquipo(xs).filter((e) => !busca.trim() || e.nombre.toLowerCase().includes(busca.trim().toLowerCase()));
  return (
    <Hoja titulo="Qué ha funcionado en el equipo" alCerrar={alCerrar} ancho={720}>
      {d.error ? <div class="error" role="alert">{d.error.message}</div> : !d.datos ? <Cargando texto={avance ? `Mirando los bloques (${avance[0]} de ${avance[1]})` : 'Mirando los bloques'} />
        : !xs.length ? <Vacio imagen="coach-funciona-vacio" ancha titulo="Aún no hay bloques con datos suficientes">Hacen falta {MIN_SEMANAS} semanas con marca en el mismo ejercicio.</Vacio> : (
          <div class="pila qf">
            <Imagen id="coach-funciona-equipo" clase="franja-ilu qf-franja" tamanos="(min-width: 720px) 640px, 92vw" />
            <p class="peq secundario">El último bloque de {xs.length === 1 ? '1 atleta' : `${xs.length} atletas`}. Salen los ejercicios que comparten {MIN_ATLETAS} o más.</p>
            <Orienta />
            {comunes.length > 0 || busca ? (
              <>
                <label class="campo"><span class="peq secundario">Buscar un ejercicio</span><input class="entrada" type="search" value={busca} onInput={(e) => setBusca(e.currentTarget.value)} /></label>
                <ul class="qf-lista">
                  {comunes.map((e) => (
                    <li key={e.nombre} class="qf-comun">
                      <button type="button" class="qf-abrir" aria-expanded={abierto === e.nombre ? 'true' : 'false'} onClick={() => setAbierto(abierto === e.nombre ? null : e.nombre)}>
                        <span class="pila-xs"><strong>{e.nombre}</strong><span class="mini secundario num">{e.suben > 0 && e.suben < e.n && e.seriesSuben !== e.seriesResto ? `Suben con ${coma(e.seriesSuben)} series a la semana; los demás, con ${coma(e.seriesResto)}` : `Con ${coma(e.suben ? e.seriesSuben : e.seriesResto)} series a la semana`}</span></span>
                        <span class="qf-de num"><b>{e.suben} de {e.n}</b> suben<br /><span class="mini secundario">mediana {cambioTxt(e.mediana)}</span></span>
                      </button>
                      {abierto === e.nombre && <ul class="qf-dentro">{e.atletas.map((a) => <li key={a.atleta_id} class="peq num"><button type="button" class="btn-texto qf-nombre" onClick={() => { alCerrar(); abrir(a.atleta_id, 'seguimiento'); }}>{a.nombre}</button> <span class="secundario">{coma(a.series)} series</span> <Cambio e={a} /></li>)}</ul>}
                    </li>
                  ))}
                </ul>
                {!comunes.length && <p class="peq secundario">Ningún ejercicio con ese nombre.</p>}
              </>
            ) : <p class="peq secundario">Ningún ejercicio lo comparten {MIN_ATLETAS} atletas con datos suficientes.</p>}
            <section class="pila-s"><h3 class="h-panel">Uno a uno</h3>
              <ul class="qf-lista">{xs.map((x) => <li key={x.atleta_id}><span class="pila-xs"><strong>{x.nombre}</strong><span class="mini secundario">{x.bloque.numero ? `Bloque ${x.bloque.numero}` : x.bloque.nombre}{x.bloque.terminado ? '' : ', en marcha'}. {fraseFunciona(x.r)}</span></span><button type="button" class="btn-texto mini" aria-label={`Abrir a ${x.nombre}`} onClick={() => { alCerrar(); abrir(x.atleta_id, 'seguimiento'); }}>Abrir</button></li>)}</ul>
            </section>
          </div>
        )}
    </Hoja>
  );
}
