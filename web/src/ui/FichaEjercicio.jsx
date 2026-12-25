import { PictoEjercicio } from './Pictograma.jsx';
import { useState } from 'preact/hooks';
import { Pestanas, Siluetas, useApp, useCarga, Icono, Hoja, Segmentos, Grafica, Vacio, useSinCoach } from './comunes.jsx';
import { textoSerie, num, NOMBRE_GRUPO } from '../logica/calculos.js';
import { serieSemanal, recortarRango, metricasDe, tablaRecords, RANGOS } from '../logica/ejercicio.js';
import { sonarMelodia } from './sonido.js';
import { melodiaDe } from '../logica/sonido.js';
import { fmtCorta, hoyISO } from '../logica/fechas.js';
import { pesoNum, pesoTxt, etiquetaPeso, difVista } from '../logica/unidades.js';
import { BotonModelo } from './tecnica/Modelos.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { PosicionesEjercicio, dosPosiciones } from './PosicionesEjercicio.jsx';
import { imagenGrupo, imagenEjercicio } from '../logica/imagenes.js';
import { HojaCompartir } from './compartir-perezoso.jsx';
import { datosComparativa } from '../logica/compartir.js';
import { FichaFBE, HojaGuia } from './Guias.jsx';
import { fichaDeEjercicio } from '../datos/guias.js';
import { fichaConContenido } from '../logica/guias.js';
import { VideoYoutube } from './YouTube.jsx';
import { esYoutube } from '../logica/youtube.js';
import { queTrabaja } from '../logica/seleccion.js';
import { perezoso } from './perezoso.jsx';
const MaterialEjercicio = perezoso(() => import('./MaterialEjercicio.jsx'), 'MaterialEjercicio', { mientras: () => <Siluetas forma="lista" n={1} texto="Cargando el material" /> });

// Ficha de un ejercicio (como en Strong o Hevy): gráficas por semana con rango, récords de 1 a 12
// repeticiones (real frente a estimado), historial completo y la técnica si la hay.
export function FichaEjercicio({ atletaId, ejercicio, alCerrar, inicial = 'graficas', compartir = false }) {
  const sinCoach = useSinCoach();
  const { api, backend } = useApp();
  const h = useCarga(() => api.historialEjercicio(atletaId, ejercicio.id), [atletaId, ejercicio.id]);
  // (057) su ficha de técnica, si el coach se la ha puesto (de sus guías)
  const fbe = useCarga(() => fichaDeEjercicio({ backend }, ejercicio.id).catch(() => null), [ejercicio.id], { recuerdo: `ficha-fbe:${ejercicio.id}` });
  const conFicha = !!fbe.datos && fichaConContenido(fbe.datos.ficha);
  const d = h.datos;
  // (v0.59) y los vídeos modelo de tu coach (037)
  const modelos = useCarga(() => api.videosModelo([ejercicio.id]).catch(() => []), [ejercicio.id]);
  // (imágenes, ejercicios) la figura en el momento clave del ejercicio; tocarla la abre en grande
  const imgEj = hayImagen(imagenEjercicio(ejercicio)) ? imagenEjercicio(ejercicio) : null;
  // (24/12/2026) si ya tiene su segundo dibujo, se ve cómo empieza y cómo acaba la repetición
  const dos = imgEj ? dosPosiciones(imgEj) : null;
  const tecnica = !!(ejercicio.instrucciones || ejercicio.errores || ejercicio.video_url || modelos.datos?.length || conFicha || dos);
  const [vista, setVista] = useState(inicial);
  const pestanas = [['graficas', 'Gráficas'], ['records', 'Récords'], ['historial', 'Historial'], ...(tecnica ? [['tecnica', 'Técnica']] : []), ['material', 'Material']];
  // (imágenes) si el ejercicio llega sin sus grupos (desde la vitrina de récords), los de sus series
  const gruposEj = ejercicio.grupos_musculares?.length ? ejercicio.grupos_musculares : (d?.series?.find((s) => s.grupos?.length)?.grupos || []);
  const grupos = gruposEj.map((g) => NOMBRE_GRUPO[g]).filter(Boolean).join(', ');
  const [grande, setGrande] = useState(false);
  return (
    <Hoja titulo={ejercicio.nombre} alCerrar={alCerrar} ancho={680} medio clase="ficha-ejercicio">
      {/* v0.50: su pictograma (el patrón de movimiento) junto a los músculos */}
      {/* (imágenes) con grupo principal conocido, la cabecera oscura con la estatua de ese grupo a la derecha */}
      {imgEj ? (
        <div class="cab-ilu ficha-ej-cab ficha-ej-ilu ficha-ej-foto">
          <p><PictoEjercicio ejercicio={ejercicio} clase="picto-grande" /><span>{grupos}</span></p>
          <button type="button" class="ficha-ej-foto-btn" onClick={() => setGrande(true)} aria-label={`Ver la imagen de ${ejercicio.nombre} en grande`}>
            <Imagen key={imgEj} id={imgEj} clase="cab-ilu-img" tamanos="11rem" />
          </button>
        </div>
      ) : hayImagen(imagenGrupo(gruposEj)) ? (
        <div class="cab-ilu ficha-ej-cab ficha-ej-ilu">
          <p><PictoEjercicio ejercicio={ejercicio} clase="picto-grande" /><span>{grupos}</span></p>
          <Imagen key={imagenGrupo(gruposEj)} id={imagenGrupo(gruposEj)} clase="cab-ilu-img" tamanos="10rem" />
        </div>
      ) : <p class="ficha-ej-cab peq secundario"><PictoEjercicio ejercicio={ejercicio} clase="picto-grande" /><span>{grupos || 'Sin grupo muscular'}</span></p>}
      {grande && imgEj && (
        <Hoja titulo={ejercicio.nombre} alCerrar={() => setGrande(false)} ancho={560}>
          {dos ? <PosicionesEjercicio id={imgEj} /> : <Imagen id={imgEj} clase="ficha-ej-grande" tamanos="(min-width: 600px) 512px, 92vw" prioridad />}
          <p class="mini secundario">{dos ? '' : 'La posición clave del ejercicio. '}Para la técnica completa, el vídeo{ejercicio.video_url ? ' de la pestaña Técnica' : sinCoach ? ' del ejercicio' : ' de tu coach'}.</p>
        </Hoja>
      )}
      <QueTrabaja ejercicio={ejercicio} />
      <Pestanas opciones={pestanas} valor={vista} alCambiar={setVista} etiqueta="Ficha del ejercicio" clase="pestanas-ficha" idBase="fej" />
      <div class="pestana-panel" role="tabpanel" id="fej-panel" aria-labelledby={`fej-${vista}`} key={vista}>
        {vista === 'material' ? <MaterialEjercicio ejercicio={ejercicio} atletaId={atletaId} titulo={null} />
          : vista === 'tecnica' ? <Tecnica ejercicio={ejercicio} modelos={modelos.datos || []} fbe={conFicha ? fbe.datos : null} posiciones={dos ? imgEj : null} />
          : h.cargando && !d ? <Siluetas forma="grafica" texto="Cargando el ejercicio" />
            : !d?.sesiones.length ? <Vacio icono="historial" imagen="vacio-historial" titulo="Aún no hay series de este ejercicio" />
              : vista === 'graficas' ? <Graficas d={d} nombre={ejercicio.nombre} compartir={compartir} />
                : vista === 'records' ? <Records d={d} />
                  : <Historial d={d} />}
      </div>
    </Hoja>
  );
}

// (3/12/2026, capítulo de selección) «Qué trabaja»: su movimiento con los músculos principales y su tipo en llano, solos
// del nombre y de los grupos y el tipo de la biblioteca (logica/seleccion.js). Sin nada que decir, no sale.
function QueTrabaja({ ejercicio }) {
  const { movimiento, tipo } = queTrabaja(ejercicio);
  if (!movimiento && !tipo) return null;
  return (
    <div class="pila-s">
      {movimiento && <p class="peq"><strong>Qué trabaja.</strong> {movimiento}</p>}
      {tipo && <p class="peq secundario">{tipo}</p>}
    </div>
  );
}

function Graficas({ d, nombre, compartir = false }) {
  // (compartir, tanda 2) «antes y ahora»: el primer y el último punto de la gráfica, como tarjeta
  const [comparar, setComparar] = useState(false);
  const metricas = metricasDe(d.series);
  const [metrica, setMetrica] = useState(metricas[0].id);
  const [rango, setRango] = useState('6m');
  const m = metricas.find((x) => x.id === metrica) || metricas[0];
  const todos = serieSemanal(d.series, m.id);
  const puntos = recortarRango(todos, rango, hoyISO());
  const primero = puntos[0], ultimo = puntos[puntos.length - 1];
  const cambio = puntos.length > 1 && m.id !== 'volumen' && primero.valor > 0 ? Math.round(((ultimo.valor - primero.valor) / primero.valor) * 1000) / 10 : null;
  return (
    <div class="pila">
      {d.mejor && m.id === 'e1rm' && (
        <div class="cifra">
          <span class="v num">{pesoNum(d.mejor.valor, 1)}</span><span class="u">{etiquetaPeso()} de 1RM estimado (tu mejor)</span>
          <span class="chip chip-mejor num">{pesoNum(d.mejor.serie.kg, 2)} × {d.mejor.serie.reps}{d.mejor.serie.rpe ? ` @${num(d.mejor.serie.rpe)}` : ''}, {fmtCorta(d.mejor.fecha)}</span>
        </div>
      )}
      {metricas.length > 1 && <Segmentos opciones={metricas.map((x) => [x.id, x.corto || x.nombre, x.nombre])} valor={m.id} etiqueta="Qué ver" alCambiar={(v) => v && setMetrica(v)} clase="seg-compacto" />}
      {puntos.length > 1
        ? <Grafica records puntos={puntos.map((p) => ({ x: p.semana, y: m.unidad === 'kg' ? difVista(p.valor) : p.valor }))} unidad={m.unidad === 'kg' ? etiquetaPeso() : m.unidad} dec={m.dec} alto={170} etiqueta={`${m.nombre} por semana en ${nombre}`} />
        : <p class="peq secundario">{todos.length > 1 ? 'En este rango hay menos de dos semanas con datos: prueba uno más amplio.' : 'Con dos semanas de datos verás aquí la gráfica.'}</p>}
      <div class="separa" style="flex-wrap:wrap">
        <Segmentos opciones={RANGOS.map(([id, t]) => [id, t])} valor={rango} etiqueta="Rango" alCambiar={(v) => v && setRango(v)} clase="seg-compacto" />
        {cambio != null && <span class={`chip num ${cambio > 0 ? 'ok' : ''}`}>{cambio > 0 ? '+' : ''}{num(cambio, 1)} % en el rango</span>}
      </div>
      {/* (sonido 2, tanda 7) «Escuchar»: la línea hecha melodía (cada semana, una nota más alta o más baja según su valor) */}
      {puntos.length > 2 && <button type="button" class="btn btn-peq plano escuchar-progreso" style="justify-self:start" onClick={() => sonarMelodia(melodiaDe(puntos.map((p) => p.valor)))} aria-label={`Escuchar la evolución de ${m.nombre.toLowerCase()}: cada semana, una nota más alta cuanto más alto el valor`}><Icono n="altavoz" /> Escuchar</button>}
      {compartir && puntos.length > 1 && m.id !== 'volumen' && cambio > 0 && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setComparar(true)}><Icono n="compartir" /> Compartir antes y ahora</button>}
      {comparar && <HojaCompartir logro tipo="comparativa" titulo="Compartir antes y ahora" equipo={{ tema: 'logros' }}
        datos={datosComparativa({ nombre }, puntos.map((p) => ({ semana: p.semana, valor: m.unidad === 'kg' ? difVista(p.valor) : p.valor })), { unidad: m.unidad === 'kg' ? etiquetaPeso() : m.unidad, metrica: m.nombre })}
        alCerrar={() => setComparar(false)} />}
      <p class="mini terciario">{m.id === 'e1rm' ? 'Mejor 1RM estimado de cada semana (Epley con las repeticiones en recámara).' : m.id === 'carga' ? 'La carga más alta de cada semana, a cualquier número de repeticiones.' : m.id === 'volumen' ? 'Kilos totales de cada semana: carga × repeticiones de todas las series.' : 'Las repeticiones de la mejor serie de cada semana.'}</p>
    </div>
  );
}

function Records({ d }) {
  const filas = tablaRecords(d.series, d.mejor?.valor || null);
  if (!filas.length) return <p class="peq secundario">Sin series con carga todavía.</p>;
  return (
    <div class="pila-s">
      <div class="tabla-env" tabIndex={0} role="region" aria-label="Tus mejores series por repeticiones">
        <table class="tabla-simple tabla-records">
          <thead><tr><th>Reps</th><th>Tu mejor</th><th>Estimado</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.reps} class={f.real && f.estimado && f.real.kg >= f.estimado ? 'supera' : ''}>
                <th scope="row" class="num">{f.reps} RM</th>
                <td class="num">{f.real ? <><b>{pesoTxt(f.real.kg, 2)}</b><span class="mini terciario"> {fmtCorta(f.real.fecha)}{f.real.rpe ? `, @${num(f.real.rpe)}` : ''}</span></> : <span class="terciario">—</span>}</td>
                <td class="num secundario">{f.estimado ? pesoTxt(f.estimado, 1) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="mini terciario">«Tu mejor»: lo más pesado que has movido a exactamente esas repeticiones (con el RPE si lo apuntaste). «Estimado»: lo que saldría de tu mejor 1RM estimado yendo al fallo; en verde, donde ya lo igualas o superas.</p>
    </div>
  );
}

function Historial({ d }) {
  const [cuantas, setCuantas] = useState(15);
  return (
    <div class="pila-s">
      <ul class="lista historial">
        {d.sesiones.slice(0, cuantas).map((s) => (
          <li key={s.sesion_id || s.fecha} class="historial-fila">
            <span class="historial-fecha num">{(() => { const [dia, mes] = fmtCorta(s.fecha).split(' '); return <><b>{dia}</b> <i>{mes}</i></>; })()}</span>
            <span class="registro-serie">{s.series.map((x) => textoSerie(x)).join(', ')}</span>
            <span class="num peq">{s.record ? <span class="chip ok"><Icono n="trofeo" />{pesoNum(s.mejor, 1)}</span> : s.mejor ? pesoNum(s.mejor, 1) : '—'}</span>
          </li>
        ))}
      </ul>
      {d.sesiones.length > cuantas && <button class="btn btn-peq" style="justify-self:start" onClick={() => setCuantas(cuantas + 30)}>Ver más ({d.sesiones.length - cuantas})</button>}
      <p class="mini terciario">A la derecha, el 1RM estimado de la mejor serie de cada día; en dorado, cuando fue récord.</p>
    </div>
  );
}

function Tecnica({ ejercicio: e, modelos = [], fbe = null, posiciones = null }) {
  const sinCoach = useSinCoach();
  const [guia, setGuia] = useState(null);
  const yt = !!e.video_url && esYoutube(e.video_url);
  const parrafos = (t) => t.split(/\n{2,}/).map((p, i) => <p key={i} class="secundario" style="white-space:pre-line">{p}</p>);
  return (
    <div class="pila">
      {/* (057) el vídeo, arriba cuando hay ficha (la ficha es larga); después, la ficha de sus guías */}
      {/* (YouTube) el vídeo de técnica se ve aquí, con su tramo, cámara lenta y las marcas de tiempo de las notas */}
      {yt && <VideoYoutube url={e.video_url} titulo={`Técnica: ${e.nombre}`} notas={[e.instrucciones, e.errores].filter(Boolean).join('\n')} />}
      {posiciones && <PosicionesEjercicio id={posiciones} />}
      {fbe && (modelos.length > 0 || (e.video_url && !yt)) && (
        <div class="fila-envolver">
          {modelos.length > 0 && <BotonModelo ejercicio={e} modelos={modelos} clase="btn" />}
          {e.video_url && !yt && <a class="btn" href={e.video_url} target="_blank" rel="noopener"><Icono n="video" /> Ver el vídeo de técnica</a>}
        </div>
      )}
      {fbe && <FichaFBE ficha={fbe.ficha} guia={fbe.guia} alAbrirGuia={setGuia} />}
      {guia && <HojaGuia guia={guia} alCerrar={() => setGuia(null)} />}
      {e.rango_reps && !fbe && <p class="peq"><span class="terciario">Rango recomendado: </span>{e.rango_reps}</p>}
      {e.instrucciones && <section class="pila-s"><h3 class="peq">{fbe ? (sinCoach ? 'Notas de Pelayo' : 'Notas de tu coach') : 'Claves'}</h3>{parrafos(e.instrucciones)}</section>}
      {e.errores && <section class="pila-s"><h3 class="peq">Errores comunes</h3>{parrafos(e.errores)}</section>}
      {!fbe && modelos.length > 0 && <div><BotonModelo ejercicio={e} modelos={modelos} clase="btn" /></div>}
      {!fbe && e.video_url && !yt && <a class="btn" href={e.video_url} target="_blank" rel="noopener" style="justify-self:start"><Icono n="video" /> Ver el vídeo de técnica</a>}
    </div>
  );
}
