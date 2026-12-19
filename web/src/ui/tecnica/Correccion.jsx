// La corrección de un vídeo de técnica (v0.57, migración 035). El coach: la nota de técnica (1 a 5), los puntos clave
// del ejercicio (✓ bien, ✗ a corregir, – no se ve; cada uno con su momento si quiere), el tempo de cada repetición
// (marcando la bajada, abajo y el final de la subida mientras avanza fotograma a fotograma), su voz sobre el vídeo (hasta
// un minuto, al ritmo del vídeo) y mandar el fotograma con su dibujo al chat. El atleta la ve ordenada, oye la voz al
// reproducir el vídeo, puede medir su tempo (solo en su móvil) y «Grabar de nuevo con la corrección».
// v0.58: y el análisis automático (experimental): el coach lo hace aquí (con o sin la 035/036; guardarlo, con la 036) y
// el atleta ve el guardado y puede analizar su barra en su móvil.
// v0.60: «Grabar la revisión» (el coach: lo que hace en el reproductor y su voz, al hilo del vídeo), «Exportar con
// correcciones» (el coach y el atleta, en su móvil) y los dos ángulos de la serie.
import { CompartirVideoEquipo } from './CompartirEquipo.jsx';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { VideoYoutube } from '../YouTube.jsx';
import { esYoutube } from '../../logica/youtube.js';
import { useApp, useCarga, Icono, Hoja } from '../comunes.jsx';
import { reproductorDe, textoMomento } from '../Video.jsx';
import { ponerCorrecciones, useCorrecciones } from './correcciones.js';
import { useGrabadora, ReproductorVoz, AyudaMicro } from '../chat/NotaVoz.jsx';
import { textoContador } from '../../logica/notasVoz.js';
import { AVISO_035 } from '../../datos/api.js';
import { SubirArchivo, CompararVideos } from '../Archivos.jsx';
import { AnalisisVideo, AnalisisAutoVideo } from './Analisis.jsx';
import { AutoevaluacionCoach, AutoevaluacionAtleta } from './Autoevaluacion.jsx';
import { RecordatoriosCoach } from './Recordatorios.jsx';
import { HojaTecnica } from './Frases.jsx';
import { porQueMejor, fallosTipicos } from '../../logica/correccion.js';
import { fichaDeEjercicio } from '../../datos/guias.js';
import { erroresDeFicha } from '../../logica/guias.js';
import { fmtCorta } from '../../logica/fechas.js';
import { PREGUNTA_SOBRABAN, OPCIONES_SOBRABAN, puedeOjo, dichoDeSerie, sugerenciaOjo, textoDosCifras, textoSobraban } from '../../logica/ojo-coach.js';
import { GrabarRevision, puedeGrabarRevision } from './GrabarRevision.jsx';
import { BotonExportar } from './Exportar.jsx';
import { AngulosVideo } from './DosAngulos.jsx';
import { AVISO_038 } from '../../datos/api.js';
import {
  ESTADOS_PUNTO, NOMBRE_PUNTUACION, checklistSugerido, resumenChecklist, FASES_TEMPO, repsDeMarcas, tablaTempo, textoSegundos, marcaTempoValida, PASOS_ESTADO, limpiarPlantilla, MAX_PUNTOS,
} from '../../logica/tecnica.js';

// Enviado → Visto → Corregido
export function EstadoVideo({ estado }) {
  if (!estado) return null;
  const i = PASOS_ESTADO.findIndex(([k]) => k === estado.estado);
  return (
    <ol class="estado-video" aria-label={`Estado del vídeo: ${estado.texto}`}>
      {PASOS_ESTADO.map(([k, txt], j) => (
        <li key={k} class={j < i ? 'hecho' : j === i ? 'actual' : ''} aria-current={j === i ? 'step' : undefined}>
          <span class="estado-video-punto" aria-hidden="true">{j <= i ? <Icono n="hecho" /> : null}</span>
          <span class="mini">{j === i ? estado.texto : txt}</span>
        </li>
      ))}
    </ol>
  );
}

// La corrección de un vídeo: editable para el coach, ordenada para el atleta
export function PanelCorreccion({ video, esCoach = false, nombreAtleta = 'Atleta', alCambiar }) {
  const { api } = useApp();
  const con035 = useCarga(() => api.video035().catch(() => false), []);
  const rev = useCarga(() => api.revisionVideo(video.id).catch(() => null), [video.id]);
  useEffect(() => { if (!rev.cargando) ponerCorrecciones(video.id, 'revision', rev.datos || null); }, [rev.datos, rev.cargando, video.id]);
  // (v0.59, 037) Las marcas de repetición a mano del coach: las guardadas y cómo guardarlas (sin la 037, solo en pantalla)
  const { aviso } = useApp();
  useEffect(() => {
    if (!esCoach) return undefined;
    let vivo = true;
    (async () => {
      if (!(await api.video037().catch(() => false)) || !vivo) return;
      ponerCorrecciones(video.id, 'repsManual', await api.repsManual(video.id).catch(() => []));
      ponerCorrecciones(video.id, 'guardarRepsManual', async (lista) => {
        ponerCorrecciones(video.id, 'repsManual', lista);
        try { await api.guardarRepsManual(video, lista); } catch (e) { aviso(e.message, 'error'); }
      });
    })();
    return () => { vivo = false; ponerCorrecciones(video.id, 'guardarRepsManual', null); };
  }, [video.id, esCoach]);
  if (con035.cargando && con035.datos == null) return null;
  const recargar = async () => { await rev.recargar(true); alCambiar?.(); };
  if (!con035.datos) return (
    <>
      {esCoach && <p class="mini terciario">La nota, los puntos clave, el tempo y la voz sobre el vídeo: {AVISO_035}.</p>}
      <AutoDeVideo video={video} esCoach={esCoach} revision={null} alGuardado={recargar} />
      <AnalisisVideo video={video} esCoach={esCoach} revision={null} alGuardado={recargar} />
    </>
  );
  if (rev.cargando && !rev.datos) return null;
  return (
    <>
      {esCoach
        ? <CorregirVideo video={video} revision={rev.datos} nombreAtleta={nombreAtleta} alGuardar={recargar} />
        : <VerCorreccion video={video} revision={rev.datos} />}
      <div class="fila-envolver tanda-b">
        <BotonExportar video={video} revision={rev.datos} esCoach={esCoach} />
        <AngulosVideo video={video} esCoach={esCoach} revision={rev.datos} alCambiar={alCambiar} />
      </div>
      {/* (141) el vídeo, en el muro del equipo: lo comparte el atleta, o el coach se lo propone */}
      <CompartirVideoEquipo video={video} esCoach={esCoach} />
      <AutoDeVideo video={video} esCoach={esCoach} revision={rev.datos} alGuardado={recargar} />
      <AnalisisVideo video={video} esCoach={esCoach} revision={rev.datos} alGuardado={recargar} />
    </>
  );
}

// (19/12/2026, análisis automático) «Tu análisis» del vídeo, solo: el coach lo ve todo; el atleta (FBE Equipo), en su propio
// vídeo, lo medido (las repeticiones y su ritmo): la técnica se la corrige su coach
function AutoDeVideo({ video, esCoach, revision = null, alGuardado = null }) {
  const { atleta, api } = useApp();
  if (!esCoach && !(atleta && atleta.id === video.atleta_id)) return null;
  // (19/12/2026, puntos 6 y 8) el coach puede dejar los ángulos de cada repetición en la corrección
  const alGuardar = esCoach ? async (a) => { await api.guardarAnalisis(video, a); await alGuardado?.(); } : null;
  return <AnalisisAutoVideo fuente={() => reproductorDe(video.id)?.fuente() || null} ejercicio={video.ejercicio || null} modo={esCoach ? 'coach' : 'atleta'} videoId={video.id} alIr={(t) => reproductorDe(video.id)?.ir(t)}
    guardado={revision?.analisis || null} alGuardar={alGuardar} />;
}

// ---------------------------------------------------------------- el coach
function CorregirVideo({ video, revision, nombreAtleta, alGuardar }) {
  const { api, aviso, backend } = useApp();
  const ej = video.ejercicio || null;
  const plantilla = useCarga(() => (ej?.id ? api.plantillaTecnica(ej.id).catch(() => null) : Promise.resolve(null)), [ej?.id]);
  const base = useMemo(() => (revision?.checklist?.puntos?.length ? revision.checklist.puntos
    : (plantilla.datos || checklistSugerido(ej?.nombre || '', ej?.grupos_musculares || [], ej?.tipo || [])).map((t) => ({ t, e: null }))), [revision?.checklist, plantilla.datos, ej?.id]);
  const [puntos, setPuntos] = useState(base);
  // (5/12/2026, belleza 4.35) el fallo que se acaba de añadir entra con un movimiento corto
  const [recien, setRecien] = useState(null);
  useEffect(() => { setPuntos(base); }, [base]);
  // (3/12/2026, técnica 7) los fallos típicos de un toque: los comunes de su patrón y los errores de su ficha
  const fbe = useCarga(() => (ej?.id ? fichaDeEjercicio({ backend }, ej.id).catch(() => null) : Promise.resolve(null)), [ej?.id]);
  const fallos = fallosTipicos({ nombre: ej?.nombre, grupos: ej?.grupos_musculares, tipo: ej?.tipo }, fbe.datos ? erroresDeFicha(fbe.datos.ficha).map((e) => e.titulo) : [], puntos.map((p) => p.t), MAX_PUNTOS - puntos.length);
  const [nota, setNota] = useState(revision?.puntuacion ?? null);
  useEffect(() => { setNota(revision?.puntuacion ?? null); }, [revision?.puntuacion]);
  const [marcas, setMarcas] = useState(() => (revision?.tempo?.reps || []).flat());
  useEffect(() => { setMarcas((revision?.tempo?.reps || []).flat()); }, [revision?.tempo]);
  const [editarLista, setEditarLista] = useState(false); // false | 'puntos' | 'frases' | 'modelo'
  const [ocupado, setOcupado] = useState(false);
  const primer = (nombreAtleta || 'Atleta').split(' ')[0];
  // (4/12/2026, capítulo de esfuerzo, punto 18) «¿Cuántas le sobraban?»: lo que ve su coach en la serie del vídeo. Solo si
  // el vídeo es de una serie con su esfuerzo apuntado y la base tiene la 122. Cuenta para su calibración.
  const ojoPuede = puedeOjo(video);
  const ojoGuardado = useCarga(() => (ojoPuede ? import('../../datos/api-referencia.js').then(async (m) => ((await m.hay122(backend)) ? { fila: await m.ojoDe(backend, video.sesion_ejercicio_id, video.serie.numero) } : null)).catch(() => null) : Promise.resolve(null)), [video.id]);
  const ojoAntes = ojoGuardado.datos?.fila ? Math.min(4, Number(ojoGuardado.datos.fila.real)) : null;
  const [ojo, setOjo] = useState(null);
  useEffect(() => { setOjo(ojoAntes); }, [ojoAntes]);
  // (v0.59) lo que nota el atleta (su valoración al enviarlo)
  const auto = useCarga(() => api.autoevaluacion(video.id).catch(() => null), [video.id]);
  const rep = () => reproductorDe(video.id);
  const cambiado = nota !== (revision?.puntuacion ?? null) || JSON.stringify(puntos.filter((p) => p.e)) !== JSON.stringify(revision?.checklist?.puntos || [])
    || JSON.stringify(repsDeMarcas(marcas).reps) !== JSON.stringify(revision?.tempo?.reps || []) || (!!ojoGuardado.datos && ojo !== ojoAntes);
  async function guardar() {
    if (ocupado) return;
    setOcupado(true);
    try {
      const { reps } = repsDeMarcas(marcas);
      await api.guardarRevision(video, { puntuacion: nota, checklist: puntos.filter((p) => p.e), tempo: reps.length ? { reps } : null });
      if (ojoGuardado.datos && ojo !== ojoAntes) { await (await import('../../datos/api-referencia.js')).ponerOjo({ backend }, video, ojo); ojoGuardado.recargar(true); }
      aviso(revision?.corregido_el ? 'Corrección guardada' : `Corrección guardada: a ${primer} le llega un aviso`);
      await alGuardar?.();
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  const ponerPunto = (i, c) => setPuntos((ps) => ps.map((p, j) => (j === i ? { ...p, ...c } : p)));
  return (
    <section class="correccion panel-pad pila-s" aria-label="Corregir el vídeo">
      <div class="correccion-cab separa"><h3 class="fbA4-cab"><Icono n="video" width="18" height="18" />Corrección</h3>{revision?.corregido_el ? <span class="chip ok mini"><Icono n="hecho" />Corregido</span> : null}</div>
      <AutoevaluacionCoach auto={auto.datos} nombreAtleta={nombreAtleta} puntuacion={nota} rpeSerie={video.serie?.rpe ?? null} />
      <div class="campo">
        <span class="etq" id={`nota-${video.id}`}>Nota de técnica</span>
        <div class="segmentos correccion-nota" role="group" aria-labelledby={`nota-${video.id}`}>
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={nota === n ? 'true' : 'false'} aria-label={`${n} de 5: ${NOMBRE_PUNTUACION[n]}`} onClick={() => setNota(nota === n ? null : n)}>{n}</button>)}
        </div>
        <span class="ayuda">{nota ? <><b>{nota}/5</b>: {NOMBRE_PUNTUACION[nota]}</> : 'Sin nota (es opcional).'} {primer} ve cómo evoluciona su nota en cada ejercicio.</span>
      </div>
      <div class="campo">
        <div class="separa"><span class="etq">Puntos clave{ej ? ` de ${ej.nombre}` : ''}</span>
          {ej?.id && <span class="fila-envolver fbA4-listas"><button type="button" class="btn-texto mini" onClick={() => setEditarLista('puntos')}><Icono n="editar" /> Cambiar la lista</button>
            <button type="button" class="btn-texto mini" onClick={() => setEditarLista('frases')} aria-haspopup="dialog">Frases y vídeo modelo</button></span>}</div>
        <ul class="lista-puntos">
          {puntos.map((p, i) => (
            <li key={`${i}-${p.t}`} class={`punto-clave ${p.e || ''}${recien === p.t ? ' fb4-recien' : ''}`}>
              <span class="punto-texto peq">{p.t}{Number.isFinite(p.s) ? <button type="button" class="marca-tiempo num" onClick={() => rep()?.ir(p.s)} aria-label={`Ir al ${textoMomento(p.s, true)} del vídeo`}>{textoMomento(p.s, true)}</button> : null}</span>
              <span class="punto-botones" role="group" aria-label={p.t}>
                {ESTADOS_PUNTO.map(([k, s, nombre]) => (
                  <button key={k} type="button" class={`punto-${k}`} aria-pressed={p.e === k ? 'true' : 'false'} aria-label={nombre} title={nombre} onClick={() => ponerPunto(i, { e: p.e === k ? null : k })}>{s}</button>
                ))}
                <button type="button" class="btn-icono plano punto-momento" aria-label={Number.isFinite(p.s) ? 'Quitar el momento' : 'Marcar este momento del vídeo'} title="Este momento"
                  onClick={() => ponerPunto(i, Number.isFinite(p.s) ? { s: undefined } : { s: Math.round((rep()?.ahora() || 0) * 10) / 10, e: p.e || 'mal' })}><Icono n={Number.isFinite(p.s) ? 'cerrar' : 'reloj'} /></button>
              </span>
            </li>
          ))}
        </ul>
        <span class="ayuda">Solo van los que marques. El reloj apunta el momento en que está el vídeo (sale como marca en la barra).</span>
        {fallos.length > 0 && (
          <div class="fila-envolver fallos-tipicos fb4-fallos" role="group" aria-label="Fallos típicos: añadir a la lista como a corregir">
            <span class="mini terciario">Fallos típicos:</span>
            {fallos.map((f) => (
              <button key={f.t} type="button" class="chip-frase" title={f.de === 'ficha' ? 'Error típico de tu ficha de este ejercicio' : undefined} aria-label={`Añadir a corregir: ${f.t}${f.de === 'ficha' ? ' (error típico de tu ficha)' : ''}`}
                onClick={() => { const s = Math.round((rep()?.ahora() || 0) * 10) / 10; setRecien(f.t); setPuntos((ps) => (ps.length >= MAX_PUNTOS ? ps : [...ps, { t: f.t, e: 'mal', ...(s > 0 ? { s } : {}) }])); }}>{f.t}</button>
            ))}
          </div>
        )}
      </div>
      <MarcarTempo video={video} marcas={marcas} setMarcas={setMarcas} />
      {ojoGuardado.datos && (
        <div class="campo" data-ojo-coach="">
          <span class="etq" id={`ojo-${video.id}`}>{PREGUNTA_SOBRABAN}</span>
          <div class="segmentos correccion-nota fb6-ojo" role="group" aria-labelledby={`ojo-${video.id}`}>
            {OPCIONES_SOBRABAN.map(([n, txt]) => <button key={n} data-sobran={n} data-dicho={dichoDeSerie(video.serie) != null && Math.min(4, Math.round(dichoDeSerie(video.serie))) === n ? '' : undefined} type="button" aria-pressed={ojo === n ? 'true' : 'false'} onClick={() => setOjo(ojo === n ? null : n)}>{txt}</button>)}
          </div>
          <span class="ayuda">{primer} apuntó que le sobraban {textoSobraban(dichoDeSerie(video.serie))}. Verá las dos cifras, y la tuya afina cómo lee la app su esfuerzo. Es opcional.</span>
          {sugerenciaOjo(repsDeMarcas(marcas).reps) && <span class="ayuda fb6-sug" data-ojo-sugerencia="" role="status"><Icono n="reloj" />{sugerenciaOjo(repsDeMarcas(marcas).reps)}</span>}
        </div>
      )}
      <div class="fila-envolver">
        <button type="button" class="btn btn-primario" disabled={ocupado || !cambiado} onClick={guardar}><Icono n="hecho" /> {ocupado ? 'Guardando…' : 'Guardar la corrección'}</button>
        <ExportarFotograma video={video} nombreAtleta={primer} />
      </div>
      <GrabarLaRevision video={video} nombreAtleta={nombreAtleta} alEnviado={alGuardar} />
      <VozSobreVideo video={video} revision={revision} alGuardar={alGuardar} />
      <RecordatoriosCoach video={video} ejercicio={ej} nombreAtleta={nombreAtleta} puntosMal={puntos.filter((p) => p.e === 'mal')} />
      <CompararCon video={video} esCoach />
      {editarLista && ej?.id && <HojaTecnica ejercicio={ej} inicial={editarLista} puntos={editarLista === 'puntos' ? puntos.map((p) => p.t) : null} alCerrar={() => setEditarLista(false)}
        alGuardarPuntos={(ps) => { setPuntos(ps.map((t) => puntos.find((p) => p.t === t) || { t, e: null })); plantilla.recargar(true); setEditarLista(false); }} />}
    </section>
  );
}

// El tempo: tres marcas por repetición (empieza la bajada, abajo, arriba) en el momento en que está el vídeo
export function MarcarTempo({ video, marcas, setMarcas, local = false }) {
  const rep = () => reproductorDe(video.id);
  const [aviso, setAviso] = useState('');
  const { reps, aMedias } = repsDeMarcas(marcas);
  const tabla = tablaTempo({ reps });
  const fase = marcas.length % 3;
  const marcar = () => {
    const t = Math.round((rep()?.ahora() || 0) * 100) / 100;
    if (!marcaTempoValida(marcas, t, rep()?.duracion?.() || null)) { setAviso('Avanza el vídeo: cada marca va después de la anterior.'); return; }
    setAviso('');
    setMarcas([...marcas, t]);
  };
  return (
    <div class="campo tempo-marcar">
      <span class="etq">Tempo por repetición{local ? ' (solo en tu móvil)' : ''}</span>
      <div class="fila-envolver">
        <button type="button" class="btn btn-peq" onClick={marcar}><Icono n="reloj" /> {FASES_TEMPO[fase]} (rep. {reps.length + 1})</button>
        <button type="button" class="btn btn-peq fb4-tempo-b" disabled={!marcas.length} onClick={() => setMarcas(marcas.slice(0, -1))}><Icono n="deshacer" /> Deshacer la marca</button>
        {marcas.length > 0 && <button type="button" class="btn btn-peq fb4-tempo-b" onClick={() => setMarcas([])}><Icono n="basura" /> Borrar el tempo</button>}
      </div>
      <span class="ayuda" role="status">{aviso || (aMedias.length ? `Repetición ${reps.length + 1}: ${aMedias.length} de 3 marcas.` : 'Para el vídeo en cada momento con los fotogramas y marca.')}</span>
      {tabla.reps.length > 0 && <TablaTempo tabla={tabla} />}
    </div>
  );
}
export function TablaTempo({ tabla }) {
  // (5/12/2026, belleza 4.38) una barra bajo cada cifra, a escala con la más larga: el ritmo, de un vistazo
  const tope = Math.max(0.1, ...tabla.reps.flatMap((r) => [Number(r.bajada) || 0, Number(r.subida) || 0]));
  const pct = (x) => Math.round(Math.min(100, ((Number(x) || 0) / tope) * 100));
  return (
    <table class="tabla-tempo">
      <caption class="sr">Tempo de cada repetición, en segundos</caption>
      <thead><tr><th scope="col">Rep.</th><th scope="col">Bajada</th><th scope="col">Subida</th></tr></thead>
      <tbody>
        {tabla.reps.map((r) => <tr key={r.n}><th scope="row" class="num">{r.n}</th><td class="num fb4-tb" style={{ '--p': `${pct(r.bajada)}%` }}>{textoSegundos(r.bajada)}</td><td class="num fb4-tb fb4-tb-s" style={{ '--p': `${pct(r.subida)}%` }}>{textoSegundos(r.subida)}</td></tr>)}
        {tabla.reps.length > 1 && <tr class="media"><th scope="row">Media</th><td class="num">{textoSegundos(tabla.media.bajada)}</td><td class="num">{textoSegundos(tabla.media.subida)}</td></tr>}
      </tbody>
    </table>
  );
}

// v0.60 (1): «Grabar la revisión» (solo si este navegador puede grabar un lienzo con sonido; con la 038)
function GrabarLaRevision({ video, nombreAtleta, alEnviado }) {
  const { api } = useApp();
  const con038 = useCarga(() => api.video038().catch(() => null), []);
  const [abierta, setAbierta] = useState(false);
  if (!puedeGrabarRevision()) return null;
  return (
    <div class="campo grabar-la-revision">
      <span class="etq">Grabar la revisión</span>
      {con038.datos === false ? <span class="ayuda">{AVISO_038}.</span> : (
        <div class="fila-envolver">
          <button type="button" class="btn btn-peq" onClick={() => setAbierta(true)} aria-haspopup="dialog"><Icono n="video" /> Grabar la revisión</button>
          <span class="ayuda">Lo que haces en el vídeo y tu voz (si quieres, con tu cara), hasta 3 min: le llega en el hilo.</span>
        </div>
      )}
      {abierta && <GrabarRevision video={video} nombreAtleta={nombreAtleta} alCerrar={() => setAbierta(false)} alEnviado={alEnviado} />}
    </div>
  );
}

// La voz del coach sobre el vídeo: graba desde donde está el vídeo y lo reproduce a la vez (a 1×), hasta un minuto
function VozSobreVideo({ video, revision, alGuardar }) {
  const { api, aviso } = useApp();
  const [inicio, setInicio] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const g = useGrabadora({ alError: (m) => aviso(m, 'error'), alAviso: (m) => aviso(m), alAyuda: () => setAyuda(true) });
  const rep = () => reproductorDe(video.id);
  useEffect(() => {
    if (g.estado === 'grabando') { const r = rep(); r?.velocidad?.(1); r?.reproducir(); }
    if (g.estado === 'revisar' || g.estado === 'nada') rep()?.pausar();
  }, [g.estado]);
  const empezar = () => { const r = rep(); setInicio(Math.round((r?.ahora() || 0) * 100) / 100); r?.pausar(); g.empezar({ manos: true }); };
  const guardar = async () => {
    if (ocupado || !g.grabado) return;
    setOcupado(true);
    try { await api.guardarVozVideo(video, g.grabado.blob, { inicio, seg: g.grabado.seg, onda: g.grabado.onda }); g.descartar(); aviso('Voz guardada: la oirá al reproducir el vídeo'); await alGuardar?.(); }
    catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  };
  const quitar = async () => { setOcupado(true); try { await api.quitarVozVideo(video); aviso('Voz quitada'); await alGuardar?.(); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); } };
  const tiene = !!revision?.voz_archivo_id;
  return (
    <div class="campo voz-video">
      <span class="etq">Tu voz sobre el vídeo</span>
      {ayuda && <AyudaMicro alCerrar={() => setAyuda(false)} />}
      {g.estado === 'grabando' || g.estado === 'pidiendo' ? (
        <div class="fila-envolver voz-video-grabando" role="group" aria-label="Grabando tu voz sobre el vídeo">
          <span class="chat-grabando-punto" aria-hidden="true" />
          <span class="num" role="timer">{g.estado === 'pidiendo' ? 'Abriendo el micro…' : textoContador(g.seg, g.limite)}</span>
          <button type="button" class="btn btn-peq btn-primario" onClick={() => g.parar()}><Icono n="parar" /> Parar</button>
          <button type="button" class="btn btn-peq plano" onClick={g.cancelar}>Cancelar</button>
        </div>
      ) : g.estado === 'revisar' && g.grabado ? (
        <div class="pila-s">
          <VozPrevia grabado={g.grabado} />
          <span class="ayuda">Empieza en el {textoMomento(inicio, true)} del vídeo.</span>
          <div class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={guardar}><Icono n="hecho" /> {tiene ? 'Cambiar la voz por esta' : 'Guardar la voz'}</button>
            <button type="button" class="btn btn-peq plano" onClick={g.descartar}>Descartar</button>
          </div>
        </div>
      ) : (
        <div class="fila-envolver">
          <button type="button" class="btn btn-peq" onClick={empezar}><Icono n="micro" /> {tiene ? 'Grabarla otra vez desde aquí' : 'Grabar desde aquí'}</button>
          {tiene && <button type="button" class="btn btn-peq plano" disabled={ocupado} onClick={quitar}><Icono n="basura" /> Quitar la voz</button>}
          <span class="ayuda">{tiene ? `Empieza en el ${textoMomento(Number(revision.voz_inicio) || 0, true)} (es la marca del micro).` : 'El vídeo se reproduce mientras hablas (hasta un minuto); tu atleta lo oirá a su ritmo.'}</span>
        </div>
      )}
    </div>
  );
}
function VozPrevia({ grabado }) {
  const [url, setUrl] = useState(null);
  useEffect(() => { const u = URL.createObjectURL(grabado.blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [grabado]);
  return url ? <ReproductorVoz url={url} duracion={grabado.seg} onda={grabado.onda} propio compacto /> : null;
}

// El fotograma con su dibujo, como foto en el chat del atleta (o guardarlo)
function ExportarFotograma({ video, nombreAtleta }) {
  const { api, aviso } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    setOcupado(true);
    try {
      const blob = await reproductorDe(video.id)?.fotograma();
      if (!blob) throw new Error('El vídeo aún no está listo');
      await api.enviarFotograma(video, blob, { texto: `En el ${textoMomento(reproductorDe(video.id)?.ahora() || 0, true)} de tu vídeo` });
      aviso(`Fotograma enviado al chat de ${nombreAtleta}`);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  };
  const guardar = async () => {
    try {
      const blob = await reproductorDe(video.id)?.fotograma();
      if (!blob) return;
      const f = new File([blob], 'fotograma.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }).catch(() => {}); return; }
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'fotograma.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
    } catch (e) { aviso(e.message, 'error'); }
  };
  return (
    <>
      <button type="button" class="btn btn-peq" disabled={ocupado} onClick={enviar}><Icono n="imagen" /> {ocupado ? 'Enviando…' : 'Fotograma al chat'}</button>
      <button type="button" class="btn btn-peq plano" onClick={guardar}><Icono n="descargar" /> Guardar la imagen</button>
    </>
  );
}

// (5/12/2026, belleza 6.39) Las dos cifras lado a lado, sobre la escala de 0 a «4 o más» (lo mismo que dice la frase)
function DosCifras({ dicho, real }) {
  if (dicho == null || real == null) return null;
  const pos = (n) => `${Math.min(4, Math.max(0, Number(n))) * 25}%`;
  return (
    <div class="fb6-dos" aria-hidden="true">
      <span class="fb6-dos-c"><b class="num">{String(dicho).replace('.', ',')}</b><small>Tú</small></span>
      <span class="fb6-dos-esc"><i data-q="tu" style={{ '--x': pos(dicho) }} /><i data-q="coach" style={{ '--x': pos(real) }} /></span>
      <span class="fb6-dos-c"><b class="num">{textoSobraban(real)}</b><small>Tu coach</small></span>
    </div>
  );
}

// ---------------------------------------------------------------- el atleta
function VerCorreccion({ video, revision }) {
  const corr = useCorrecciones(video.id);
  // (4/12/2026, capítulo de esfuerzo, punto 18) las dos cifras: lo que apuntó él y lo que vio su coach
  const { backend } = useApp();
  const ojoVisto = useCarga(() => (puedeOjo(video) ? import('../../datos/api-referencia.js').then((m) => m.ojoDe(backend, video.sesion_ejercicio_id, video.serie.numero)).catch(() => null) : Promise.resolve(null)), [video.id, revision?.corregido_el || null]);
  const dosCifras = ojoVisto.datos ? textoDosCifras(ojoVisto.datos.dicho, ojoVisto.datos.real) : '';
  const [tempo, setTempo] = useState(false);
  const [marcas, setMarcas] = useState([]);
  const rep = () => reproductorDe(video.id);
  const r = revision;
  const ps = r?.checklist?.puntos || [];
  const res = resumenChecklist(r?.checklist);
  const tabla = tablaTempo(r?.tempo);
  const delCoach = (corr.comentarios || []).filter((c) => c.autor === 'coach' && !c.eliminado_en);
  const corregido = !!r?.corregido_el || delCoach.length > 0;
  // Lo que se lleva a la cámara al grabar de nuevo: lo marcado para corregir (o lo que dijo tu coach)
  const puntosRepetir = ps.filter((p) => p.e === 'mal').map((p) => p.t);
  const paraRepetir = puntosRepetir.length ? puntosRepetir : delCoach.slice(-2).map((c) => (c.texto.length > 120 ? `${c.texto.slice(0, 117)}…` : c.texto));
  return (
    <section class="correccion panel-pad pila-s" aria-label="La corrección de tu coach">
      {/* las dos cifras, también si su coach solo ha dejado eso (sin nota ni puntos todavía) */}
      {!r?.corregido_el && dosCifras && <p class="peq" data-dos-cifras="">{dosCifras}</p>}
      {!r?.corregido_el && dosCifras && <DosCifras dicho={ojoVisto.datos.dicho} real={ojoVisto.datos.real} />}
      {r?.corregido_el && (
        <>
          <h3>La corrección de tu coach</h3>
          {r.puntuacion != null && <p class="correccion-nota-ver" data-nota={r.puntuacion}><span class="num nota-grande">{r.puntuacion}<span class="terciario">/5</span></span> <span class="peq">Técnica: {NOMBRE_PUNTUACION[r.puntuacion].toLowerCase()}</span></p>}
          {dosCifras && <p class="peq" data-dos-cifras="">{dosCifras}</p>}
          {dosCifras && <DosCifras dicho={ojoVisto.datos.dicho} real={ojoVisto.datos.real} />}
          {ps.length > 0 && (
            <>
              <p class="mini secundario">{res.bien} bien{res.mal ? `, ${res.mal} a corregir` : ''}{res.na ? `, ${res.na} no se ven` : ''}</p>
              <ul class="lista-puntos ver">
                {ps.map((p, i) => (
                  <li key={i} class={`punto-clave ${p.e}`}>
                    <span class={`punto-icono punto-${p.e}`} aria-hidden="true">{ESTADOS_PUNTO.find(([k]) => k === p.e)?.[1]}</span>
                    <span class="peq"><span class="sr">{ESTADOS_PUNTO.find(([k]) => k === p.e)?.[2]}: </span>{p.t}</span>
                    {Number.isFinite(p.s) && <button type="button" class="marca-tiempo num" onClick={() => rep()?.ir(p.s)} aria-label={`Ir al ${textoMomento(p.s, true)} del vídeo`}>{textoMomento(p.s, true)}</button>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tabla.reps.length > 0 && (<><span class="etq">Tu tempo</span><TablaTempo tabla={tabla} /></>)}
          {r.voz_archivo_id && <p class="mini secundario"><Icono n="micro" /> Tu coach te habla sobre el vídeo: dale a ▶ y lo oirás a su ritmo (si lo pausas, se pausa).</p>}
        </>
      )}
      <AutoevaluacionAtleta video={video} rpeSerie={video.serie?.rpe ?? null} />
      <CompararCon video={video} />
      <div class="fila-envolver">
        {corregido && <RepetirVideo video={video} puntos={paraRepetir} />}
        <button type="button" class="btn btn-peq plano" aria-expanded={tempo ? 'true' : 'false'} onClick={() => setTempo(!tempo)}><Icono n="reloj" /> Medir tu tempo</button>
      </div>
      {tempo && <MarcarTempo video={video} marcas={marcas} setMarcas={setMarcas} local />}
    </section>
  );
}

// «Grabar de nuevo con la corrección»: la cámara guiada con lo corregido a la vista; se envía como repetición del original
function RepetirVideo({ video, puntos }) {
  const { atleta } = useApp();
  if (!atleta || atleta.id !== video.atleta_id) return null;
  const ej = video.ejercicio || null;
  return (
    <SubirArchivo atletaId={atleta.id} ejercicioId={ej?.id || video.ejercicio_id || null} ejercicio={ej} titulo={`Repetir: ${ej?.nombre || 'vídeo de técnica'}`}
      etiqueta="Grabar de nuevo con la corrección" clase="btn btn-peq btn-primario" repiteDe={video.id} puntos={puntos} directoACamara
      alSubir={() => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('fbe-video-repetido')); }} />
  );
}

// (YouTube) Su vídeo encima y el de técnica de YouTube debajo, cada uno con su velocidad (los dos a cámara lenta)
function CompararConReferencia({ video, url, nombre, esCoach = false, alCerrar }) {
  const { api } = useApp();
  const [src, setSrc] = useState(null);
  const [vel, setVel] = useState(0.5);
  const ref = useRef(null);
  useEffect(() => { let vivo = true; api.urlArchivo(video.ruta).then((u) => vivo && setSrc(u)).catch(() => {}); return () => { vivo = false; }; }, [video.id]);
  useEffect(() => { if (ref.current) ref.current.playbackRate = vel; }, [vel, src]);
  return (
    <Hoja titulo={`${nombre}: ${esCoach ? 'su vídeo' : 'tu vídeo'} y la referencia`} alCerrar={alCerrar} ancho>
      <div class="pila comparar-referencia">
        <section class="pila-s" aria-label={esCoach ? 'Su vídeo' : 'Tu vídeo'}>
          <h3 class="mini terciario">{esCoach ? 'Su vídeo' : 'Tu vídeo'}</h3>
          {src ? <video ref={ref} class="comparar-referencia-video" src={src} controls playsInline muted loop preload="metadata" /> : <div class="yt-marco yt-sin"><span class="peq">Cargando el vídeo…</span></div>}
          <div class="selector-chips" role="group" aria-label={`Velocidad de ${esCoach ? 'su' : 'tu'} vídeo`}>
            {[1, 0.5, 0.25].map((x) => <button type="button" key={x} aria-pressed={vel === x ? 'true' : 'false'} onClick={() => setVel(x)}>{String(x).replace('.', ',')}×</button>)}
          </div>
        </section>
        <section class="pila-s" aria-label="La técnica de referencia">
          <h3 class="mini terciario">La técnica de referencia</h3>
          <VideoYoutube url={url} titulo={`Técnica: ${nombre}`} />
        </section>
      </div>
    </Hoja>
  );
}

// v0.59 (6 y 7): «Comparar con su mejor» (el de mejor nota de ese ejercicio entre sus vídeos corregidos; después, la mejor
// velocidad guardada; después, el más reciente) y «Comparar con el vídeo modelo» del coach. El atleta, con los suyos.
function CompararCon({ video, esCoach = false }) {
  const { api } = useApp();
  const ej = video.ejercicio || null;
  const mejor = useCarga(() => api.mejorVideoDe(video).catch(() => null), [video.id]);
  const modelos = useCarga(() => (ej?.id ? api.videosModelo([ej.id]).catch(() => []) : Promise.resolve([])), [ej?.id]);
  const [comparar, setComparar] = useState(null); // 'mejor' | 'modelo'
  const m = mejor.datos;
  const hayModelo = (modelos.datos || []).length > 0;
  // (YouTube) el vídeo de técnica del ejercicio (el de la biblioteca), al lado del suyo
  const refYt = ej?.video_url && esYoutube(ej.video_url) ? ej.video_url : null;
  if (!m && !hayModelo && !refYt) return null;
  const nombre = (v) => (v.id === video.id ? 'Este vídeo' : v.id === m?.id ? (esCoach ? 'Su mejor' : 'Tu mejor') : v.ejercicio?.nombre || 'Vídeo');
  return (
    <div class="fila-envolver comparar-con">
      {m && <button type="button" class="btn btn-peq" onClick={() => setComparar('mejor')} aria-haspopup="dialog"><Icono n="duplicar" /> {esCoach ? 'Comparar con su mejor' : 'Comparar con tu mejor'} <span class="terciario num">({fmtCorta(m.fecha)}{porQueMejor(m) ? ` · ${porQueMejor(m)}` : ''})</span></button>}
      {hayModelo && <button type="button" class="btn btn-peq" onClick={() => setComparar('modelo')} aria-haspopup="dialog"><Icono n="video" /> Comparar con el vídeo modelo</button>}
      {comparar === 'mejor' && m && <CompararVideos videos={[m, video]} nombreDe={nombre} inicialA={video.id} inicialB={m.id} alCerrar={() => setComparar(null)} />}
      {refYt && <button type="button" class="btn btn-peq" onClick={() => setComparar('referencia')} aria-haspopup="dialog"><Icono n="video" /> Comparar con la técnica de referencia</button>}
      {comparar === 'modelo' && <CompararVideos videos={[video]} nombreDe={nombre} inicialA={video.id} inicialB="modelo" alCerrar={() => setComparar(null)} />}
      {comparar === 'referencia' && refYt && <CompararConReferencia video={video} url={refYt} nombre={ej?.nombre || 'Ejercicio'} esCoach={esCoach} alCerrar={() => setComparar(null)} />}
    </div>
  );
}
