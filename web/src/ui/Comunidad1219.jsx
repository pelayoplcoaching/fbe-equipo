// La comunidad, tanda del 19/12/2026 (aprobada por Pelayo: «Ponte con todo», «Ponte con todas»): las piezas que no necesitan
// nada nuevo en la base. Va con Comunidad.jsx (su mismo trozo perezoso); lo puro, en logica/comunidad-1219.js, y lo que pide a
// la base, en datos/api-comunidad1219.js. Estilos: comunidad-1219.css (clases c19-…).
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, usePreferencia, Siluetas, Vacio, ErrorCaja } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { Interruptor } from './Interruptor.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import {
  preguntasParecidas, hablaDeCuerpo, ritmoReto, pasosPrimeraSemana, textoPresentacion, MAX_RESPUESTA_PRESENTACION, textoEspera,
  CLAVE_SIN_COMPARAR, DIAS_AUSENCIA,
} from '../logica/comunidad-1219.js';
import { cifrasMesEquipo } from '../logica/celebracion.js';
import { nombreMes } from '../logica/mes.js';
import { fmtConDia, hoyISO } from '../logica/fechas.js';
import { DIAS_BIENVENIDA, MAX_POST } from '../logica/comunidad.js';

const pl = (n, uno, varios) => (n === 1 ? uno : varios);

// ---------------------------------------------------------------- 1. Antes de preguntar, lo que ya está contestado
// Debajo del cuadro, con el tema «Pregunta para el coach»: las preguntas guardadas que se parecen a lo que escribes
export function PreguntasParecidas({ texto }) {
  const { api } = useApp();
  const lista = useCarga(() => api.preguntasEquipo().catch(() => []), [], { recuerdo: 'c19-preguntas-equipo' });
  const parecidas = useMemo(() => preguntasParecidas(texto, lista.datos || []), [texto, lista.datos]);
  if (!parecidas.length) return null;
  return (
    <section class="c19-parecidas pila-xs" aria-label="Puede que ya esté contestado">
      <span class="mini c19-parecidas-t"><Icono n="pregunta" class="c19-ico" /> Puede que ya esté contestado</span>
      <ul class="lista">
        {parecidas.map((q) => (
          <li key={q.id}>
            <details class="c19-parecida">
              <summary class="c19-par-s"><span>{q.pregunta}</span></summary>
              <p class="post-texto peq c19-par-r">{q.respuesta}</p>
            </details>
          </li>
        ))}
      </ul>
      <span class="mini terciario">Si no te sirve, pregunta igual.</span>
    </section>
  );
}

// ---------------------------------------------------------------- 2. Aviso antes de publicar: peso corporal o calorías
// No bloquea: avisa, y ofrece pasarlo a una pregunta para el coach
export function AvisoCuerpo({ texto, tuCoach = 'tu coach', alPreguntar = null }) {
  if (!hablaDeCuerpo(texto)) return null;
  return (
    <p class="nota peq c19-aviso-cuerpo" role="status">
      <span>El peso corporal y las calorías, mejor con {tuCoach}: en el muro no se habla de eso.</span>
      {alPreguntar && <button type="button" class="btn btn-peq" onClick={alPreguntar}>Pasarlo a «Pregunta para el coach»</button>}
    </p>
  );
}

// ---------------------------------------------------------------- 3. «A este ritmo…» (retos de equipo)
export function RitmoReto({ r, hoy, unidad = (n) => pl(n, 'sesión', 'sesiones') }) {
  const x = ritmoReto(r, hoy);
  if (!x) return null;
  return (
    <p class={`peq c19-ritmo${x.llega ? ' c19-llega' : ''}`}>
      <Icono n="progreso" class="c19-ico c19-ritmo-ico" />
      {x.llega
        ? <span>A este ritmo, el equipo llega el <strong>{fmtConDia(x.fecha)}</strong>.</span>
        : <span>A este ritmo no se llega a tiempo: harían falta <strong class="num">{x.alDia}</strong> {unidad(x.alDia)} al día entre todos.</span>}
    </p>
  );
}

// ---------------------------------------------------------------- 4. Tu primera semana en el equipo y tu presentación
// En los 7 primeros días: cuatro pasos con su progreso. Se quita al completarlos o con la ×
export function PrimeraSemana({ miembro, cambios = 0, alIr, alPublicar }) {
  const { api } = useApp();
  const c19 = useComunidad1219();
  const nuevo = !!miembro?.creado_en && Date.parse(miembro.creado_en) > Date.now() - DIAS_BIENVENIDA * 864e5;
  const [oculta, setOculta] = usePreferencia(`fbe-equipo-primera-semana:${api.uid() || ''}`, false);
  const [vuelta, setVuelta] = useState(0);
  const d = useCarga(() => (nuevo && !oculta ? c19.primeraSemana().catch(() => null) : Promise.resolve(null)), [cambios, vuelta, nuevo, oculta]);
  const [presentar, setPresentar] = useState(false);
  // (lo que se hace fuera de esta tarjeta —reaccionar, animar, decir la hora— se vuelve a mirar al volver a la pestaña)
  useEffect(() => {
    const otra = () => { if (document.visibilityState === 'visible') setVuelta((v) => v + 1); };
    window.addEventListener('focus', otra);
    return () => window.removeEventListener('focus', otra);
  }, []);
  if (!nuevo || oculta || !d.datos) return null;
  const { pasos, hechos, total } = pasosPrimeraSemana(d.datos);
  if (hechos === total) return null;
  const ir = (k) => { if (k === 'presentate') setPresentar(true); else alIr?.(k); };
  const siguiente = pasos.find((p) => !p.hecho)?.k;   // el primero que falta: su botón, resaltado
  return (
    <section class="panel panel-pad pila-s c19-primera" aria-labelledby="c19-primera-t">
      <div class="separa c19-cab">
        <span class="c19-sello c19-sello-primera" aria-hidden="true"><Icono n="bandera" class="c19-sello-i" /></span>
        <h2 id="c19-primera-t" class="c19-primera-t">Tu primera semana en el equipo</h2>
        <button type="button" class="btn btn-icono btn-peq plano" aria-label="Ocultar «Tu primera semana en el equipo»" onClick={() => setOculta(true)}><Icono n="cerrar" /></button>
      </div>
      <span class="c19-primera-barra" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={hechos} aria-label={`${hechos} de ${total} pasos`}>{pasos.map((p) => <span key={p.k} class={`c19-pb${p.hecho ? ' c19-pb-si' : ''}`} />)}</span>
      <ol class="lista c19-pasos">
        {pasos.map((p) => (
          <li key={p.k} class={`c19-paso${p.hecho ? ' c19-hecho' : ''}${p.k === siguiente ? ' c19-ahora' : ''}`}>
            <span class="c19-paso-ico" aria-hidden="true">{p.hecho ? <Icono n="hecho" class="c19-ico-s" /> : null}</span>
            <span class="pila-xs c19-paso-texto"><strong class="c19-paso-n">{p.titulo}{p.hecho && <span class="sr"> (hecho)</span>}</strong><span class="mini terciario">{p.texto}</span></span>
            {!p.hecho && <button type="button" class={`btn btn-peq${p.k === siguiente ? ' btn-primario' : ''}`} onClick={() => ir(p.k)} aria-label={`${p.k === 'presentate' ? 'Empezar' : 'Ir'}: ${p.titulo.toLowerCase()}`}>{p.k === 'presentate' ? 'Empezar' : 'Ir'}</button>}
          </li>
        ))}
      </ol>
      {presentar && <HojaPresentacion nombre={miembro.nombre} alCerrar={() => setPresentar(false)} alPublicar={() => { setPresentar(false); setVuelta((v) => v + 1); alPublicar?.(); }} />}
    </section>
  );
}

// La presentación guiada: tres preguntas cortas que se convierten en tu primera publicación (se puede retocar antes)
const PREGUNTAS_PRESENTACION = [
  ['entrena', '¿Qué entrenas?', 'Fuerza tres días por semana'],
  ['desde', '¿Desde cuándo?', 'Dos años, con parones'],
  ['busca', '¿Qué buscas en el equipo?', 'Compañía para no fallar'],
];
export function HojaPresentacion({ nombre = '', alCerrar, alPublicar }) {
  const { api, aviso } = useApp();
  const [r, setR] = useState({ entrena: '', desde: '', busca: '' });
  const [texto, setTexto] = useState(null);   // null: aún en las preguntas
  const [ocupado, una] = useUnaVez();
  const algo = Object.values(r).some((v) => v.trim());
  const publicar = () => una(async () => {
    try { await api.publicarEnComunidad({ texto, tema: 'charla' }); aviso('Publicado en el equipo: ya te conocen'); alPublicar?.(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <Hoja titulo="Preséntate al equipo" alCerrar={alCerrar}>
      {texto == null ? (
        <form class="pila" onSubmit={(e) => { e.preventDefault(); setTexto(textoPresentacion({ nombre, ...r })); }}>
          <LoboCom id="presentate" />
          <p class="peq secundario">Tres respuestas cortas y sale escrito. Lo ves antes de publicarlo.</p>
          {PREGUNTAS_PRESENTACION.map(([k, t, ej]) => (
            <div class="campo" key={k}><label for={`c19-pr-${k}`}>{t}</label>
              <input id={`c19-pr-${k}`} class="entrada" maxLength={MAX_RESPUESTA_PRESENTACION} placeholder={ej} value={r[k]} onInput={(e) => setR({ ...r, [k]: e.currentTarget.value })} /></div>
          ))}
          <p class="mini terciario">Nada de peso, salud ni medicación: eso, con el coach.</p>
          <button class="btn btn-primario" disabled={!algo}>Ver cómo queda</button>
        </form>
      ) : (
        <form class="pila" onSubmit={(e) => { e.preventDefault(); publicar(); }}>
          <div class="campo"><label for="c19-pr-texto">Tu presentación</label>
            <textarea id="c19-pr-texto" class="area" rows={5} maxLength={MAX_POST} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
          <div class="fila-envolver">
            <button type="button" class="btn" onClick={() => setTexto(null)}>Volver a las preguntas</button>
            <button class="btn btn-primario" disabled={ocupado || !texto.trim()}>{ocupado ? 'Publicando…' : 'Publicar en el muro'}</button>
          </div>
        </form>
      )}
    </Hoja>
  );
}

// ---------------------------------------------------------------- 5. «Mientras no estabas»
// La visita anterior de este móvil a Equipo (se apunta cada vez que se abre el muro). Con dos semanas o más fuera, lo importante.
// (la primera lectura de cada arranque de la app es la que vale: al cambiar de pestaña el muro se vuelve a montar)
const visitaAnterior = new Map();
function useVisitaAnterior(uid) {
  return useMemo(() => {
    const clave = `fbe-equipo-visita:${uid || ''}`;
    if (!visitaAnterior.has(clave)) {
      let v = null;
      try { v = localStorage.getItem(clave); localStorage.setItem(clave, new Date().toISOString()); } catch { /* */ }
      visitaAnterior.set(clave, v);
    }
    return visitaAnterior.get(clave);
  }, [uid]);
}
export function MientrasNoEstabas({ alVer = null }) {
  const { api } = useApp();
  const ultima = useVisitaAnterior(api.uid());
  const c19 = useComunidad1219();
  const d = useCarga(() => (ultima ? c19.ausencia(ultima).catch(() => null) : Promise.resolve(null)), [ultima]);
  const [cerrada, setCerrada] = useState(false);
  const x = d.datos;
  if (!x || x.vacio || cerrada) return null;
  const lineas = [
    x.avisos > 0 && [`${x.avisos} ${pl(x.avisos, 'aviso del coach', 'avisos del coach')}`, 'avisos', 'altavoz'],
    x.publicaciones > 0 && [`${x.publicaciones} ${pl(x.publicaciones, 'publicación del equipo', 'publicaciones del equipo')}`, 'todo', 'mensaje'],
    x.retos > 0 && [`${x.retos} ${pl(x.retos, 'reto nuevo', 'retos nuevos')} (en la pestaña Retos)`, null, 'diana'],
    x.quedadas > 0 && [`${x.quedadas} ${pl(x.quedadas, 'quedada por venir', 'quedadas por venir')}`, null, 'calendario'],
    x.nuevos > 0 && [`${x.nuevos} ${pl(x.nuevos, 'persona nueva en el equipo', 'personas nuevas en el equipo')}`, null, 'equipo'],
  ].filter(Boolean);
  return (
    <section class="panel panel-pad pila-s c19-ausencia" aria-labelledby="c19-ausencia-t">
      <div class="separa c19-cab">
        <span class="c19-sello c19-sello-ausencia" aria-hidden="true"><Icono n="reloj" class="c19-sello-i" /></span>
        <h2 id="c19-ausencia-t" class="c19-ausencia-t">Mientras no estabas</h2>
        <button type="button" class="btn btn-icono btn-peq plano" aria-label="Cerrar «Mientras no estabas»" onClick={() => setCerrada(true)}><Icono n="cerrar" /></button>
      </div>
      <p class="mini terciario">Hace {x.dias >= 2 * DIAS_AUSENCIA ? `${Math.floor(x.dias / 7)} semanas` : `${x.dias} días`} que no pasabas por aquí. Qué bien verte de vuelta.</p>
      <ul class="lista c19-ausencia-lista">
        {lineas.map(([t, a, ico]) => (
          <li key={t} class={`c19-aus-l c19-aus-${ico}`}><span class="c19-aus-i" aria-hidden="true"><Icono n={ico} class="c19-ico" /></span>{a && alVer ? <button type="button" class="btn-texto c19-aus-b" onClick={() => alVer(a)}>{t}<Icono n="derecha" class="c19-ico c19-aus-ir" /></button> : <span>{t}</span>}</li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- 6. Las preguntas que esperan al coach
// En el muro del coach: las preguntas sin respuesta suya, juntas; con las que llevan 24 h o más, marcadas
export function PreguntasPendientes({ cambios = 0, alAbrir }) {
  const c19 = useComunidad1219();
  const lista = useCarga(() => c19.preguntasPendientes().catch(() => null), [cambios]);
  const filas = lista.datos || [];
  if (!filas.length) return null;
  const tarde = filas.filter((x) => x.tarde).length;
  return (
    <section class="panel panel-pad pila-s c19-pendientes" aria-labelledby="c19-pendientes-t">
      <h2 id="c19-pendientes-t" class="c19-pendientes-t"><Icono n="pregunta" class="c19-ico" /> Preguntas por contestar <span class="chip num">{filas.length}</span></h2>
      {tarde > 0 && <p class="peq c19-tarde-linea">{tarde} {pl(tarde, 'lleva', 'llevan')} más de 24 horas sin tu respuesta.</p>}
      <ul class="lista c19-pendientes-lista">
        {filas.slice(0, 8).map((x) => (
          <li key={x.id} class={`c19-pend${x.tarde ? ' c19-tarde' : ''}`}>
            <span class="pila-xs c19-pend-texto">
              <span class="c19-pend-pregunta">{x.texto?.trim() || 'Nota de voz'}</span>
              <span class="mini terciario">{x.autor?.nombre || 'Alguien del equipo'} · {textoEspera(x.horas)}{x.comentarios ? ` · ${x.comentarios} ${pl(x.comentarios, 'comentario', 'comentarios')} del equipo` : ''}</span>
            </span>
            <button type="button" class="btn btn-peq" onClick={() => alAbrir(x.id)} aria-label={`Contestar a ${x.autor?.nombre || 'la pregunta'}`}>Contestar</button>
          </li>
        ))}
      </ul>
      {filas.length > 8 && <p class="mini terciario">Y {filas.length - 8} más.</p>}
    </section>
  );
}

// ---------------------------------------------------------------- 7. «Sin comparaciones»
// Un ajuste de este móvil: sin ranking y sin lo que llevan los demás en los retos
export function useSinComparar() {
  const [v, setV] = usePreferencia(CLAVE_SIN_COMPARAR, false);
  useEffect(() => {
    const otra = (e) => setV(!!e.detail);
    window.addEventListener('fbe-sin-comparar', otra);
    return () => window.removeEventListener('fbe-sin-comparar', otra);
  }, []);
  const cambiar = (nuevo) => { setV(nuevo); try { window.dispatchEvent(new CustomEvent('fbe-sin-comparar', { detail: !!nuevo })); } catch { /* */ } };
  return [!!v, cambiar];
}
export function InterruptorSinComparar() {
  const { aviso } = useApp();
  const [v, cambiar] = useSinComparar();
  return (
    <Interruptor id="eq-sin-comparar" texto="Sin comparaciones" valor={v}
      ayuda="No ves el ranking ni lo que llevan los demás en los retos: solo lo tuyo y lo del equipo entero. Es un ajuste de este móvil; los demás te siguen viendo como hasta ahora."
      alCambiar={(n) => { cambiar(n); aviso(n ? 'Sin comparaciones: ya no ves el ranking' : 'Vuelves a ver el ranking'); }} />
  );
}
// Lo que sale en Ranking en lugar de la lista
export function RankingSinComparar({ yo = null, textoRacha = (n) => `${n} semanas` }) {
  return (
    <section class="panel panel-pad pila-s c19-sin-comparar">
      <p class="peq c19-sc-l"><span class="c19-sello c19-sello-calma" aria-hidden="true"><Icono n="ojo" class="c19-sello-i" /></span><span>Tienes puesto «Sin comparaciones»: aquí no ves el ranking.</span></p>
      {yo && <p class="c19-mi-semana">Tu semana: <strong class="num">{yo.hechas} de {yo.previstas}</strong>{yo.racha ? <> · tu racha: <strong>{textoRacha(yo.racha)}</strong></> : null}</p>}
      <p class="mini terciario">Lo cambias en los ajustes del equipo (arriba, la rueda).</p>
    </section>
  );
}

// ---------------------------------------------------------------- 8. Las cifras del mes, todo el mes
// «<Mes> en el equipo» solo sale del 1 al 7 (el mes que acaba de terminar). El resto del mes, lo que va del mes en curso
export function MesEnCurso({ cambios = 0 }) {
  const { api } = useApp();
  const hoy = hoyISO();
  const toca = Number(hoy.slice(8, 10)) > 7;
  const r = useCarga(() => (toca ? api.mesEquipoComunidad(hoy.slice(0, 7)).catch(() => null) : Promise.resolve(null)), [cambios, toca], { recuerdo: toca ? `c19-mes-en-curso:${hoy.slice(0, 7)}` : null });
  const e = r.datos?.equipo;
  if (!toca || !e || !e.sesiones) return null;
  const cifras = cifrasMesEquipo(e).filter(([k]) => ['sesiones', 'semanas', 'records', 'retos'].includes(k));
  return (
    <section class="panel panel-pad mes-equipo c19-mes-curso" aria-labelledby="c19-mes-curso-t">
      <h2 id="c19-mes-curso-t" class="mes-equipo-t">Lo que va de {nombreMes(hoy.slice(0, 7))}, entre todos</h2>
      <dl class="mes-cifras">
        {cifras.map(([k, v, t]) => <div key={k} class={`mc-${k}`}><dt>{t}</dt><dd class="num">{v}</dd></div>)}
      </dl>
      <p class="mini terciario">Solo recuentos del equipo, sin nombres (sin quien no sale en el ranking).</p>
    </section>
  );
}

// ---------------------------------------------------------------- 9. Tú y otra persona: constancia y lo que tenéis en común
// En su perfil. Solo si los dos salís en el ranking y sin «Sin comparaciones»; nunca kilos ni salud
export function CompararConstancia({ perfilId, nombre, retos = [] }) {
  const c19 = useComunidad1219();
  const [sinComparar] = useSinComparar();
  const [abierta, setAbierta] = useState(false);
  const d = useCarga(() => (sinComparar ? Promise.resolve(null) : c19.comparar(perfilId, retos).catch(() => null)), [perfilId, sinComparar]);
  const x = d.datos;
  if (sinComparar || !x) return null;
  const comun = [...x.comun.insignias.map((i) => `${i.emoji} ${i.nombre}`), ...x.comun.retos.map((t) => `🏆 ${t}`)];
  return (
    <section class="pila-s c19-comparar" aria-label={`Tú y ${nombre}`}>
      {comun.length > 0 && (
        <div class="pila-xs">
          <h3 class="pe-sub">En común contigo</h3>
          <ul class="c19-comun">{comun.map((t) => <li key={t} class="chip">{t}</li>)}</ul>
        </div>
      )}
      <button type="button" class="btn" aria-expanded={abierta ? 'true' : 'false'} onClick={() => setAbierta(!abierta)}><Icono n="progreso" /> Comparar constancia</button>
      {abierta && (
        <div class="pila-xs">
          <table class="c19-tabla">
            <thead><tr><th scope="col"><span class="sr">Qué</span></th><th scope="col" class="c19-tu">Tú</th><th scope="col">{nombre}</th></tr></thead>
            <tbody>{x.filas.map(([t, a, b]) => <tr key={t}><th scope="row">{t}</th><td class="num c19-tu">{a}</td><td class="num">{b}</td></tr>)}</tbody>
          </table>
          <p class="mini terciario">Solo constancia: ni kilos ni nada de salud. Sale porque los dos estáis en el ranking.</p>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- 10. El canal de avisos del coach
// Una pestaña solo con lo que publica el coach (avisos y encuestas), sin el resto del muro; los fijados, arriba. Tarjeta: la
// tarjeta de publicación del muro (la pasa Comunidad.jsx). Cuántos han visto cada aviso ya lo ve el coach en su tarjeta (113).
const claveAvisos = (uid) => `fbe-equipo-avisos-visto:${uid || ''}`;
export function CanalAvisos({ Tarjeta, cambios = 0, tuCoach = 'tu coach' }) {
  const { api } = useApp();
  const [v, setV] = useState(0);
  const muro = useCarga(() => api.muro({ limite: 30, filtro: 'avisos' }), [cambios, v]);
  const posts = muro.datos?.posts || [];
  // (abierta la pestaña, lo que hay queda visto: el punto de la pestaña se apaga)
  useEffect(() => {
    const ultimo = posts.map((x) => x.creado_en).sort().at(-1);
    if (ultimo) { try { localStorage.setItem(claveAvisos(api.uid()), ultimo); } catch { /* */ } }
  }, [posts.length]);
  return (
    <div class="pila c19-avisos">
      <p class="peq secundario">Solo lo que publica {tuCoach}: los avisos, sin el resto del muro. Los fijados, arriba.</p>
      <ErrorCaja error={muro.error} reintentar={() => muro.recargar()} />
      {muro.cargando && !muro.datos ? <Siluetas forma="tarjetas" n={2} texto="Cargando los avisos" />
        : !posts.length ? <Vacio icono="campana" imagen="avisos-vacio" titulo="Aún no hay avisos">Cuando {tuCoach} publique uno, saldrá aquí y en el muro.</Vacio>
          : posts.map((post) => <Tarjeta key={post.id} post={post} personas={muro.datos.personas} alCambiar={() => setV((n) => n + 1)} />)}
    </div>
  );
}
// ¿Hay un aviso que este móvil aún no ha visto en la pestaña? (para su punto)
export function usePuntoAvisos({ vista, cambios = 0 }) {
  const { api } = useApp();
  const c19 = useComunidad1219();
  const ultimo = useCarga(() => c19.ultimoAviso().catch(() => null), [cambios, vista === 'avisos']);
  if (vista === 'avisos' || !ultimo.datos) return false;
  let visto = null;
  try { visto = localStorage.getItem(claveAvisos(api.uid())); } catch { /* */ }
  return !visto || ultimo.datos > visto;
}
