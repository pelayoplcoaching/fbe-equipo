// (19/12/2026, análisis automático, puntos 2, 3 y 7) «Tu análisis»: en cuanto hay vídeo, los puntos del cuerpo de cada fotograma
// (el modelo «full», en este dispositivo), las repeticiones, su ritmo y, para quien va por su cuenta y para el coach, lo que
// está bien y una cosa a mejorar (logica/tecnica-auto.js). Se carga solo al haber un vídeo (import dinámico) y el modelo, aún
// más tarde. El vídeo no sale del dispositivo y el resultado no se guarda: queda en memoria (los últimos vídeos de esta
// sesión) para no repetirlo al cerrar y abrir.
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { useApp, Icono } from '../../comunes.jsx';
import { ponerCorrecciones, correccionesDe } from '../correcciones.js';
import { detectarPose, abrirVideo } from './procesar.js';
import { crearDetector, poseDisponible, hayPoseNativa } from './pose.js';
import { analizarSerie, conCorrecciones, textoResumen, textoReps, TEXTOS_AVISO } from '../../../logica/tecnica-auto.js';
import { resumenPose, limpiarAnalisis } from '../../../logica/analisis.js';
import Palanca from './Palanca.jsx';

// Lo ya analizado en esta sesión (clave: el vídeo y el ejercicio), los 6 últimos
const hechos = new Map();
const MAX_HECHOS = 6;
const recordar = (k, v) => { hechos.delete(k); hechos.set(k, v); while (hechos.size > MAX_HECHOS) hechos.delete(hechos.keys().next().value); };
export const olvidarAnalisisAuto = () => hechos.clear();

// Cada cuánto se mira un fotograma (15 por segundo: de sobra para contar y medir repeticiones, y la mitad de trabajo)
const PASO = 1 / 15;

// src: el vídeo (un enlace o blob:); fuente(): lo mismo, si aún no se sabe al pintar. modo: 'esencial' | 'coach' | 'atleta'.
// videoId: el del reproductor de la app (si lo hay), para marcar las repeticiones en su barra. alIr(t): ir a ese momento.
// (19/12/2026, puntos 6 y 8) guardado: el análisis que ya hay en la corrección (video_revisiones.analisis); alGuardar(a): solo
// el coach, para guardar en la corrección los ángulos de cada repetición (como «Guardar en la corrección» del análisis a mano)
export default function AnalisisAuto({ src = null, fuente = null, ejercicio = null, modo = 'esencial', videoId = null, alIr = null, titulo = null, guardado = null, alGuardar = null }) {
  const { modo: modoApp, aviso } = useApp();
  const demo = modoApp === 'demo';
  const idT = useId();
  // (el enlace del reproductor puede llegar un poco después: se mira cada medio segundo hasta que está)
  const [deFuente, setDeFuente] = useState(() => (!src && fuente ? fuente() || null : null));
  useEffect(() => {
    if (src || !fuente || deFuente) return undefined;
    const t = setInterval(() => { const x = fuente(); if (x) { setDeFuente(x); clearInterval(t); } }, 500);
    return () => clearInterval(t);
  }, [src, deFuente]);
  const origen = src || deFuente || null;
  const clave = origen ? `${origen}|${ejercicio?.nombre || ''}` : null;
  const [res, setRes] = useState(() => (clave ? hechos.get(clave) || null : null));
  const [fase, setFase] = useState(null); // null | 'descargando' | 'preparando' | 'analizando' | 'error'
  const [progreso, setProgreso] = useState(0);
  const [error, setError] = useState('');
  const [verMas, setVerMas] = useState(false);
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const control = useRef(null);
  // (en la demo, solo con los puntos de prueba: su vídeo de ejemplo es un dibujo y el modelo de verdad no encontraría a nadie)
  const [disponible] = useState(() => (demo ? typeof globalThis.__fbePosePrueba === 'function' : poseDisponible(false)));
  // (con «ahorro de datos» en el móvil, no se descarga el modelo sin pedirlo)
  // (en la app de iPhone con el modelo del propio iPhone, no hay nada que descargar)
  const ahorro = typeof navigator !== 'undefined' && navigator.connection?.saveData === true && !hayPoseNativa();
  const [pedido, setPedido] = useState(!ahorro);

  useEffect(() => {
    if (!disponible || !clave || !pedido) return undefined;
    const ya = hechos.get(clave);
    if (ya) { setRes(ya); return undefined; }
    let vivo = true;
    const ac = new AbortController();
    control.current = ac;
    let det = null;
    setRes(null); setError(''); setProgreso(0);
    (async () => {
      try {
        // Primero, que el vídeo se pueda leer (si no, no hace falta descargar el modelo)
        setFase('preparando');
        const prueba = await abrirVideo(origen, ac.signal);
        prueba.cerrar();
        if (!vivo) return;
        setFase(hayPoseNativa() ? 'preparando' : 'descargando');
        det = await crearDetector({ demo, complejidad: 1, alEstado: (e) => vivo && setFase(e === 'preparando' ? 'preparando' : 'descargando') });
        if (!vivo) return;
        setFase('analizando');
        const p = await detectarPose({ src: origen, t0: 0, t1: 1e9, detector: det, paso: PASO, alProgreso: (x) => vivo && setProgreso(x), senal: ac.signal });
        if (!vivo) return;
        const a = analizarSerie(p.fotos, { ejercicio, w: p.w, h: p.h });
        const salida = { ...a, fotos: p.fotos, w: p.w, h: p.h, recortado: !!p.recortado };
        recordar(clave, salida);
        setRes(salida);
        setFase(null);
      } catch (e) {
        if (!vivo || e?.name === 'AbortError') return;
        setError(e?.message || 'No se ha podido analizar el vídeo.');
        setFase('error');
      } finally { det?.cerrar(); }
    })();
    return () => { vivo = false; ac.abort(); det?.cerrar(); };
  }, [clave, disponible, pedido, intento]);

  // Las repeticiones, para las marcas «Rep 1…n» del reproductor (si el análisis a mano no ha puesto ya las suyas)
  useEffect(() => {
    if (!videoId || !res?.reps?.length) return undefined;
    if (correccionesDe(videoId).repsSesion) return undefined;
    const mias = res.reps.map((r) => ({ t: r.t, dc: r.subida }));
    ponerCorrecciones(videoId, 'repsSesion', mias);
    return () => { if (correccionesDe(videoId).repsSesion === mias) ponerCorrecciones(videoId, 'repsSesion', null); };
  }, [videoId, res]);

  if (!disponible || !origen) return null;
  const correcciones = conCorrecciones(modo);
  const cab = titulo || (modo === 'coach' ? 'Análisis automático' : 'Tu análisis');
  const enCurso = fase && fase !== 'error';
  const pct = Math.round(Math.max(0, Math.min(1, progreso)) * 100);
  const principal = res?.comprobaciones?.find((c) => c.id === res.principal) || null;
  const bien = (res?.comprobaciones || []).filter((c) => c.estado === 'bien');
  const otras = (res?.comprobaciones || []).filter((c) => c.estado === 'mejorar' && c !== principal);
  const repsMal = new Set(principal?.reps || []);
  // (puntos 6 y 8) lo que se guardaría en la corrección: los ángulos de cada repetición, de lado o a 45° (de frente no valen);
  // con la barra y la velocidad que ya hubiera guardadas a mano, tal cual
  const paraGuardar = (() => {
    if (!alGuardar || !res?.reps?.length || !res.fotos || !['lado', '45'].includes(res.vista)) return null;
    const pose = resumenPose(res.fotos, res.reps, res.lado, { w: res.w, h: res.h, codo: res.regla === 'banca' || res.regla === 'press_militar' });
    if (!pose.length) return null;
    const a = limpiarAnalisis({ barra: guardado?.barra || null, cal: guardado?.cal || null, reps: guardado?.reps || null, pose: { lado: res.lado, reps: pose } });
    return a?.pose ? a : null;
  })();
  const guardar = async () => {
    if (guardando || !paraGuardar) return;
    setGuardando(true);
    try { await alGuardar(paraGuardar); aviso('Análisis guardado en la corrección: tu atleta lo ve en su vídeo'); }
    catch (e) { aviso(e?.message || 'No se ha podido guardar', 'error'); } finally { setGuardando(false); }
  };
  return (
    <div class="aa-tarjeta panel-pad pila-s" role="group" aria-labelledby={idT}>
      <div class="separa aa-cab">
        <h3 id={idT} class="aa-tit">{cab}</h3>
        <span class="chip aviso experimental">Experimental</span>
      </div>
      {!pedido && (
        <div class="fila-envolver">
          <button type="button" class="btn btn-peq btn-primario" onClick={() => setPedido(true)}><Icono n="diana" /> Analizar mi serie</button>
          <span class="mini terciario">Tienes el ahorro de datos puesto: la primera vez descarga el modelo (unos 15 MB).</span>
        </div>
      )}
      {enCurso && (
        <div class="aa-progreso" role="status">
          <progress class="aa-barra" max="100" value={fase === 'analizando' ? pct : undefined} aria-label="Analizando tu serie" />
          <span class="mini num">{fase === 'analizando' ? `Analizando la serie… ${pct} %` : fase === 'preparando' ? 'Preparando el análisis…' : 'Preparando el análisis (la primera vez descarga unos 15 MB)…'}</span>
          <button type="button" class="btn btn-peq plano" onClick={() => { control.current?.abort(); setFase(null); setPedido(false); }}>Cancelar</button>
        </div>
      )}
      {fase === 'error' && (
        <div class="pila-xs">
          <p class="nota peq" role="alert">{error}</p>
          <div><button type="button" class="btn btn-peq" onClick={() => { setFase(null); setIntento((x) => x + 1); }}><Icono n="reiniciar" /> Probar otra vez</button></div>
        </div>
      )}
      {res && (
        <div class="pila-s" aria-live="polite">
          {res.reps.length > 0 && (
            <>
              <p class="aa-resumen">{textoResumen(res)}</p>
              <div class="aa-reps" role="group" aria-label="Ir a cada repetición">
                {res.reps.map((r) => (
                  <button key={r.n} type="button" class={`aa-rep num${repsMal.has(r.n) && correcciones ? ' aa-rep-mal' : ''}`} aria-label={`Repetición ${r.n}`} onClick={() => alIr?.(r.t[0])} disabled={!alIr}>{r.n}</button>
                ))}
              </div>
            </>
          )}
          {correcciones && principal && (
            <div class="aa-proxima">
              <p class="aa-et">Para la próxima</p>
              <p class="aa-texto">{principal.texto}</p>
              {principal.reps.length > 0 && principal.reps.length < res.reps.length && <p class="mini secundario">{textoReps(principal.reps)}.</p>}
            </div>
          )}
          {correcciones && bien.length > 0 && (
            <ul class="aa-bien">
              {bien.map((c) => <li key={c.id} class="aa-li aa-li-bien"><span class="aa-ico aa-ico-ok" aria-hidden="true"><Icono n="hecho" /></span> <span>{c.texto}</span></li>)}
            </ul>
          )}
          {correcciones && otras.length > 0 && (modo === 'coach' || verMas) && (
            <ul class="aa-otras">
              {otras.map((c) => <li key={c.id} class="aa-li"><span class="aa-ico aa-ico-mal" aria-hidden="true"><Icono n="alerta" /></span> <span>{c.texto}{c.reps.length && c.reps.length < res.reps.length ? ` (${textoReps(c.reps).toLowerCase()})` : ''}</span></li>)}
            </ul>
          )}
          {correcciones && otras.length > 0 && modo !== 'coach' && !verMas && (
            <button type="button" class="btn-texto aa-mas" onClick={() => setVerMas(true)}>{otras.length === 1 ? 'Ver otra cosa que he visto' : `Ver otras ${otras.length} cosas que he visto`}</button>
          )}
          {correcciones && res.reps.length > 0 && !principal && !otras.length && bien.length > 0 && <p class="peq aa-todo-bien">Nada que corregir en lo que puedo medir.</p>}
          {!correcciones && res.reps.length > 0 && <p class="mini secundario">La técnica te la corrige tu coach cuando vea tu vídeo.</p>}
          {/* (punto 7) la palanca: para todos (explica, no corrige), en la sentadilla, el peso muerto y el rumano */}
          {res.palanca && <Palanca palanca={res.palanca} origen={origen} w={res.w} h={res.h} alIr={alIr} />}
          {res.avisos.length > 0 && (
            <ul class="aa-avisos">
              {res.avisos.map((k) => TEXTOS_AVISO[k] && <li key={k} class="aa-li mini secundario"><span class="aa-ico aa-ico-aviso" aria-hidden="true"><Icono n="camara" /></span> {TEXTOS_AVISO[k]}</li>)}
            </ul>
          )}
          {res.recortado && <p class="mini terciario">Solo se analiza el primer minuto del vídeo.</p>}
          {/* (puntos 6 y 8) el coach lo deja en la corrección: su atleta lo ve en su vídeo y, vídeo a vídeo, en «Mi técnica» */}
          {alGuardar && res.reps.length > 0 && (guardado?.pose
            ? <p class="mini secundario aa-guardado"><span class="aa-ico aa-ico-ok" aria-hidden="true"><Icono n="hecho" /></span> Los ángulos de cada repetición ya están en la corrección.</p>
            : paraGuardar && (
              <div class="pila-xs">
                <div><button type="button" class="btn btn-peq" disabled={guardando} onClick={guardar}><Icono n="hecho" /> {guardando ? 'Guardando…' : 'Guardar en la corrección'}</button></div>
                <p class="mini terciario">Guarda los ángulos de cada repetición (nunca el vídeo ni los puntos del cuerpo): tu atleta los ve en su vídeo y en «Mi técnica», vídeo a vídeo.</p>
              </div>
            ))}
        </div>
      )}
      <p class="mini terciario">Se calcula en tu móvil: el vídeo no sale de aquí y no se guarda. Es una ayuda experimental; si algo no cuadra con lo que ves, fíate de lo que ves.</p>
    </div>
  );
}
