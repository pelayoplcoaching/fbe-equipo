// FBE Esencial (acompañamiento, tanda 4, v0.245): «Respuestas: todo explicado». En su trozo (solo lo descarga quien va por
// su cuenta): «Tu revisión de la semana» y el «¿Por qué?» de cada ejercicio (lo que decide el motor, en palabras:
// logica/esencial-porque.js), «Tu sesión, en claro» y «¿Cómo ha ido?» al terminar, «Lo de hoy» antes de empezar, el centro
// de respuestas con buscador, «¿Qué necesitas?» en Hoy, «Tu plan, explicado» con su camino y la pregunta para el directo.
// (v0.251) El directo está oculto (FBE Esencial no tiene directos) salvo que Pelayo lo encienda en su panel (conDirecto):
// mientras, si la duda no está, se pregunta en Equipo (con la comunidad abierta).
// Estilos: ayuda.css (clases ayu-*, escritas tal cual en el elemento al que se aplican, para que vayan con este trozo).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, Capa } from '../comunes.jsx';
import { useBarraDeNoche } from '../barra-color.js';
import { sinMovimiento } from '../transiciones.js';
import { BarraLectura } from '../lectura.jsx';
import { NOMBRE_PRIMERAS_4, WEB_FBE, CORREO_CONTACTO, nombreBloque } from '../../logica/esencial.js';
import { esApp, pluginNativo } from '../nativo.js';
import { hoyISO } from '../../logica/fechas.js';
import { fechaLarga, PORTAL_ESENCIAL, comoGestionar, TEXTOS_SUSCRIPCION } from '../../logica/esencial-alta.js';
import { semanaDelPlan } from '../../logica/esencial-lecciones.js';
import { nombreDias, diasDeSemana } from '../../logica/esencial-dias.js';
import { revisionDe, explicar, enClaro, resumenEnClaro, COMO_HA_IDO, respuestaComoHaIdo, loDeHoy, pesoEnContexto } from '../../logica/esencial-porque.js';
import { CATEGORIAS, MOTIVOS_BAJA, enTema, leccionMomento, respuestas, buscarRespuestas, PALABRAS, DUDAS_EJERCICIO, necesitasPara, DUDAS_PANTALLA, AVISO_ABRE, caminoDe, PLAN_EXPLICADO, LECCIONES_MOMENTO, momentoDe, encendido, checkinResponde, conDirecto, necesitasALaVista, contarUso } from '../../logica/esencial-respuestas.js';
import { hitoDe } from '../../logica/esencial-cerca.js';
import { progresionesDeSemana, destinoEntre, claveAhoraNo, ahoraNoVigente } from '../../logica/progresiones.js';
import { atascosDeSemana, textoAtasco, alternativaAtasco, claveAtascoNo } from '../../logica/seleccion.js';
import { pasosDeSemana, claveVale, enLento, TITULO_PASO, BOTONES_PASO, NOTA_LENTO } from '../../logica/arbol.js';
import { TITULO_LUCES, ORDEN_LUCES, NOMBRE_LUZ } from '../../logica/luces.js';
import { BOTONES_VOLUMEN, BOTONES_TECNICA, DICHO_DEJAR, DICHO_SABE, claveMenos, claveTecnica, dejarComoEsta } from '../../logica/arbol-volumen.js';
import { cargaDe } from '../../logica/zonas-ejercicio.js';
import { zonasDeCuestionario } from '../../logica/ficha-extras.js';
// (5/12/2026, belleza 4.44) las figuras de los dos ejercicios del siguiente paso
import { imagenEjercicio } from '../../logica/imagenes.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import * as datos from '../../datos/api-esencial.js';
import * as juntos from '../../datos/api-juntos.js';
import { suPreguntaDelMes, estadoPregunta, mesDe, nombreMes, mesSiguiente, textoVotos } from '../../logica/juntos.js';
import { perezoso } from '../perezoso.jsx';
import { NoEncuentro, PorqueEjercicio, QueSignifican } from './EsencialExplica.jsx';
import { DUDAS_CON_BOTON, BOTON_DUDA, RESPUESTA_SIN_MAQUINA, trasLaSesion, claveBusqueda, ALGO_NO_CLARO, TITULO_NO_CLARO } from '../../logica/esencial-explica.js';
import { sobran as sobranDe } from '../../logica/esencial.js';
// (v0.253) sus ilustraciones (F3): «¿Qué necesitas?», Respuestas, «Tu plan, explicado» y «Tu suscripción»
import { Arte } from './EsencialArte.jsx';
// (v0.250, tanda 9) la comida: lo que necesita saber esta parte (si tiene plan de comida y si tiene antecedente de TCA)
import { conNutricion } from '../../logica/nivel.js';
import { planVigente } from '../../logica/nutricion.js';
import { necesitasComida, respuestasComida, checkinComida } from '../../logica/esencial-comida.js';

// (4/12/2026, capítulo de periodización, punto 7) «Viene una temporada con menos tiempo»
const HojaTemporada = perezoso(() => import('./EsencialPeriodo.jsx'), 'HojaTemporada', { mientras: null });
const HojaTusDias = perezoso(() => import('./Esencial.jsx'), 'HojaTusDias', { mientras: null });
const HojaRutinas = perezoso(() => import('./EsencialRutinas.jsx'), 'HojaRutinas', { mientras: null });
const ComidaRevision = perezoso(() => import('./EsencialComidaMas.jsx'), 'ComidaRevision', { mientras: null });
// (v0.260, C9) en «Tu suscripción», lo que puede hacer antes de irse (ui/atleta/EsencialConstancia.jsx)
const AntesDeLaBaja = perezoso(() => import('./EsencialConstancia.jsx'), 'AntesDeLaBaja', { mientras: null });
const HojaComida = perezoso(() => import('./EsencialComidaMas.jsx'), 'HojaComida', { mientras: null });

// Lo apagado hasta que Pelayo lo vea (logica/esencial-respuestas.js: APAGADO) se enseña en la demo con «?previa=1»
function usePrevia() {
  const { modo } = useApp();
  try { return modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { return false; }
}
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
// (v0.250) Quien lleva nutrición: si tiene plan de comida en marcha, su plan y si tiene antecedente de TCA (null: sin nutrición)
function useComidaEsencial() {
  const { api, atleta } = useApp();
  const con = conNutricion(atleta);
  const r = useCarga(() => (con ? Promise.all([api.planesNutricion(atleta.id).catch(() => []), api.esencialTca ? api.esencialTca(atleta.id).catch(() => null) : null])
    .then(([planes, tca]) => ({ plan: planVigente(planes || [], hoyISO()) || null, tca: tca === true })) : Promise.resolve(null)), [atleta.id, con], { recuerdo: `esencial-comida:${atleta.id}` });
  return r.datos;
}

// ---------- (8) Las palabras, explicadas al tocarlas ----------
export function Palabras({ claves = ['sobran', 'serie', 'rango', 'descarga', 'marcas', 'progresion'] }) {
  const [k, setK] = useState(null);
  return (
    <div class="ayu-palabras">
      <span class="mini terciario">Palabras que salen aquí (toca una):</span>
      <div class="ayu-palabras-f" role="group" aria-label="Palabras explicadas">
        {claves.filter((c) => PALABRAS[c]).map((c) => (
          <button type="button" key={c} class="ayu-palabra" aria-pressed={k === c ? 'true' : 'false'} onClick={() => setK(k === c ? null : c)}>{PALABRAS[c][0]}</button>
        ))}
      </div>
      {k && <p class="ayu-def peq" role="status"><strong>{PALABRAS[k][0]}. </strong>{PALABRAS[k][1]}</p>}
    </div>
  );
}

// ---------- (15, P: apagado) El check-in contesta a cada cosa que marca ----------
export function CheckinResponde({ f }) {
  const previa = usePrevia();
  const comida = useComidaEsencial();
  const xs = [...(encendido('checkin_responde', previa) ? checkinResponde(f || {}) : []),
    // (v0.250, 113, P) al hambre y a la energía, si lleva nutrición
    ...(comida?.plan && encendido('checkin_comida', previa) ? checkinComida(f || {}, { plan: comida.plan, tca: comida.tca }) : [])];
  if (!xs.length) return null;
  return <ul class="ayu-checkin">{xs.map((t) => <li key={t} class="ayu-checkin-f peq"><span class="ayu-checkin-i"><Icono n="mensaje" width="18" height="18" /></span><span>{t}</span></li>)}</ul>;
}

// ---------- (6) El centro de respuestas ----------
// (v0.249, 94) cada respuesta que se abre suma una consulta (solo el recuento; una vez por respuesta y por visita)
const contadas = new Set();
function Respuesta({ x, abierta, alAccion }) {
  const { backend } = useApp();
  const [baja, setBaja] = useState(false);
  const etiqueta = { directo: conDirecto() ? 'Preguntar para el directo' : 'Mandar mi pregunta del mes', pausa: 'Ir a tu semana', dias: 'Cambiar mis días', revision: 'Ver mi revisión', rutina: 'Ver «Tu rutina»' }[x.ir];
  const contar = (ev) => {
    // (vista 275) al abrirse, la respuesta baja desde la pregunta (sin movimiento, tal cual)
    if (ev.currentTarget.open && !sinMovimiento()) { try { ev.currentTarget.querySelector('.ayu-p-r')?.animate([{ transform: 'translateY(-6px)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0 0 0 0)' }], { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' }); } catch { /* */ } }
    if (!ev.currentTarget.open || contadas.has(x.id) || x.directo) return;
    contadas.add(x.id);
    datos.contarConsulta(backend, x.id).catch(() => {});
  };
  return (
    <details class="ayu-p" open={abierta} data-id={x.id} onToggle={contar}>
      <summary class="ayu-p-q rsp-q">{x.q}</summary>
      <div class="ayu-p-r">
        <p class="peq">{x.r}</p>
        {x.pendiente && <p class="mini ayu-pendiente">Pendiente del visto bueno de Pelayo: solo se ve en esta vista previa.</p>}
        {x.directo && <p class="mini terciario">{conDirecto() ? 'Del directo del mes: lo contesta Pelayo.' : 'De la pregunta del mes: la contesta Pelayo.'}</p>}
        <div class="fila-envolver">
          {x.video && <a class="btn btn-peq" href={x.video} target="_blank" rel="noopener"><Icono n="video" /> Ver el vídeo de Pelayo</a>}
          {x.enlace && <a class="btn btn-peq" href={`${WEB_FBE}/${x.enlace[1]}`} target="_blank" rel="noopener"><Icono n="enlace" /> {x.enlace[0]}</a>}
          {x.portal && <button type="button" class="btn btn-peq" onClick={() => setBaja(true)}><Icono n="enlace" /> Tu suscripción</button>}
          {x.correo && <a class="btn btn-peq" href={`mailto:${CORREO_CONTACTO}`}><Icono n="mensaje" /> {CORREO_CONTACTO}</a>}
          {x.ir && etiqueta && alAccion && <button type="button" class="btn btn-peq" onClick={() => alAccion(x.ir)}>{etiqueta}</button>}
        </div>
      </div>
      {baja && <HojaBaja alCerrar={() => setBaja(false)} />}
    </details>
  );
}

const buscadas = new Set();
export function CentroRespuestas({ inicial = null, alCerrar, alAccion = null }) {
  const { api, backend, atleta } = useApp();
  const previa = usePrevia();
  // (v0.251) las dudas que Pelayo contesta y hace públicas: las del directo o (1.0.5, sin el directo) las de la pregunta del mes
  const directo = conDirecto();
  const publicas = useCarga(() => datos.respuestasPublicas(backend).catch(() => []), [], { recuerdo: `esencial-publicas:${atleta.id}` });
  const comida = useComidaEsencial();
  const todas = respuestas({ previa, publicas: publicas.datos || [], comida: comida?.plan ? respuestasComida({ tca: comida.tca }) : null });
  // (v0.251) sin el directo, si la duda no está: Equipo, la comunidad de la app (solo si Pelayo la tiene abierta)
  const equipo = useCarga(() => (directo ? Promise.resolve(false) : api.comunidad().then((c) => !!c?.activa).catch(() => false)), [directo], { recuerdo: directo ? null : 'esencial-equipo-abierto' });
  const aEquipo = () => { alCerrar?.(); try { location.hash = '#equipo'; } catch { /* */ } };
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(() => todas.find((x) => x.id === inicial)?.cat || null);
  const ref = useRef(null);
  useEffect(() => { if (inicial) ref.current?.querySelector('details[open]')?.scrollIntoView?.({ block: 'center' }); }, []);
  const buscando = q.trim().length >= 3;
  const lista = buscando ? buscarRespuestas(q, todas) : cat ? todas.filter((x) => enTema(x, cat)) : null;
  // (17/12/2026, «que sepa siempre qué hace», 20) lo que se busca sin encontrarlo, al recuento (solo las palabras, nunca quién),
  // cuando deja de escribir
  const sinNada = buscando && lista && !lista.length;
  useEffect(() => {
    if (!sinNada) return undefined;
    const t = setTimeout(() => { const c = claveBusqueda(q); if (c && !buscadas.has(c)) { buscadas.add(c); datos.contarConsulta(backend, c).catch(() => {}); } }, 1500);
    return () => clearTimeout(t);
  }, [sinNada ? q : '']);
  const cats = [...CATEGORIAS, ...(todas.some((x) => x.cat === 'comida') ? [['comida', 'La comida', 'nutricion']] : []), ...(todas.some((x) => x.directo) ? [['directo', directo ? 'Del directo del mes' : 'La pregunta del mes', 'mensaje']] : [])];
  return (
    <Hoja titulo="Respuestas" alCerrar={alCerrar}>
      <div class="pila ayu-centro" ref={ref}>
        <Arte id={inicial === 'poco-tiempo' ? 'esencial-poco-tiempo' : 'esencial-respuestas'} />
        <label class="ayu-buscar">
          <span class="ayu-buscar-t peq">Busca tu duda</span>
          <input type="search" class="entrada ayu-buscar-c" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="agujetas, descanso, viaje…" enterkeyhint="search" autocomplete="off" />
        </label>
        {!lista && (
          <ul class="ayu-cats" aria-label="Temas">
            {cats.map(([id, nombre, icono]) => (
              <li key={id}>
                <button type="button" class="ayu-cat" onClick={() => setCat(id)}>
                  <span class="ayu-cat-i"><Icono n={icono} width="18" height="18" /></span>
                  <span class="ayu-cat-n">{nombre}</span>
                  <span class="ayu-cat-c mini">{todas.filter((x) => enTema(x, id)).length}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {lista && !buscando && <button type="button" class="btn-texto ayu-volver" onClick={() => setCat(null)}><Icono n="atras" /> Todos los temas</button>}
        {lista && (lista.length
          ? <div class="ayu-lista" role="group" aria-label={buscando ? 'Resultados' : cats.find((c) => c[0] === cat)?.[1]}>{lista.map((x) => <Respuesta key={x.id} x={x} abierta={x.id === inicial || (buscando && lista.length === 1)} alAccion={alAccion} />)}</div>
          : <><p class="peq secundario" role="status">{directo ? 'No hay ninguna respuesta con esas palabras. Prueba con otra o mándala para el directo del mes.' : 'No hay ninguna respuesta con esas palabras. Prueba con otras.'}</p>
            {/* (17/12/2026, 13) y qué hacer si no está: sin callejones */}
            {!directo && <NoEncuentro alIr={alCerrar} />}</>)}
        {/* (17/12/2026) con «No encuentro mi respuesta» a la vista, el pie no lo repite */}
        {!(lista && !lista.length && !directo) && <p class="peq ayu-pie">
          <span class="ayu-pie-i"><Icono n="mensaje" width="18" height="18" /></span>
          <span>
            {directo
              ? <>{alAccion ? <>¿No está tu duda? <button type="button" class="btn-texto" onClick={() => alAccion('directo')}>Mándala para el directo del mes</button></> : '¿No está tu duda? Mándala para el directo del mes desde Hoy, en «¿Qué necesitas?».'}<br /></>
              : alAccion ? <>¿No está tu duda? <button type="button" class="btn-texto" onClick={() => alAccion('directo')}>Mándala como tu pregunta del mes</button>{equipo.datos === true ? <> o <button type="button" class="btn-texto" onClick={aEquipo}>pregúntala en Equipo</button>, la comunidad de la app</> : ''}.<br /></>
                : equipo.datos === true && <>¿No está tu duda? <button type="button" class="btn-texto" onClick={aEquipo}>Pregúntala en Equipo</button>, la comunidad de la app, o mándala como tu pregunta del mes desde Hoy, en «¿Qué necesitas?».<br /></>}
            Si algo falla en la app o en el cobro, escribe a <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>.
          </span>
        </p>}
      </div>
    </Hoja>
  );
}

// (19) Cada pantalla, con su «¿Dudas?»: abre el centro en su respuesta
export function Dudas({ de, texto = '¿Dudas?' }) {
  const [abierto, setAbierto] = useState(false);
  const id = DUDAS_PANTALLA[de] || null;
  return (
    <>
      <button type="button" class="btn-texto mini ayu-dudas" onClick={() => setAbierto(true)}><Icono n="pregunta" /> {texto}</button>
      {abierto && <CentroRespuestas inicial={id} alCerrar={() => setAbierto(false)} />}
    </>
  );
}

// El botón de Perfil (junto a las preguntas frecuentes de siempre): todas las respuestas
export function TodasLasRespuestas() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" class="btn ayu-todas" onClick={() => setAbierto(true)}><Icono n="buscar" /> Ver todas las respuestas</button>
      {abierto && <CentroRespuestas alCerrar={() => setAbierto(false)} />}
    </>
  );
}

// ---------- (17 y 18; migración 100) La pregunta para el directo del mes ----------
// (1.0.5, punto 5) sin el directo, la pregunta del mes
export function HojaDirecto(props) { return conDirecto() ? <HojaDirectoVivo {...props} /> : <HojaPreguntaMes {...props} />; }
function HojaDirectoVivo({ alCerrar }) {
  const { backend, atleta, aviso } = useApp();
  const mias = useCarga(() => datos.notas(backend, atleta.id, 'pregunta_directo'), [atleta.id]);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const sin100 = !mias.cargando && mias.datos === null;
  const enviar = () => una(async () => {
    setError(null);
    const t = texto.trim();
    if (t.length < 10) { setError('Cuéntalo con un poco más de detalle: así la respuesta te sirve.'); return; }
    try {
      const r = await datos.anotar(backend, atleta.id, 'pregunta_directo', { texto: t });
      if (r?.falta100) { setError('Aún no se pueden mandar preguntas desde aquí. Mientras tanto, escríbela al correo de contacto.'); return; }
      setTexto(''); aviso('Pregunta enviada para el directo del mes'); mias.recargar(true);
    } catch (e) { setError(/mes|tope|limite/i.test(e.message || '') ? 'Ya has mandado cinco preguntas este mes: las siguientes, el mes que viene.' : e.message); }
  });
  const quitar = (id) => una(async () => { try { await datos.quitarNota(backend, id); mias.recargar(true); } catch (e) { aviso(e.message, 'error'); } });
  return (
    <Hoja titulo="Pregunta para el directo" alCerrar={alCerrar}>
      <div class="pila ayu-directo">
        <p class="secundario">Una vez al mes, Pelayo contesta en directo las dudas de quienes vais por vuestra cuenta. Deja aquí la tuya: las ve juntas antes del directo. No es un chat: no hay respuesta uno a uno.</p>
        {sin100 ? <p class="peq ayu-def">Aún no se pueden mandar preguntas desde aquí. Mientras tanto, escríbela a <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>.</p> : (
          <>
            <label class="pila-xs">
              <span class="peq"><strong>Tu pregunta</strong></span>
              <textarea class="ayu-area" rows="4" maxlength="600" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Por ejemplo: en el peso muerto rumano noto más la espalda que la pierna, ¿qué miro?" />
              <span class="mini terciario">{texto.length} de 600. Nada de datos de salud: para eso, tu médico o una Puesta a punto.</span>
            </label>
            {error && <p class="error" role="alert">{error}</p>}
            <button type="button" class="btn btn-primario btn-grande" disabled={ocupado || !texto.trim()} onClick={enviar}><Icono n="enviar" /> Enviar</button>
          </>
        )}
        {(mias.datos || []).length > 0 && (
          <section class="pila-s" aria-labelledby="ayu-mias-t">
            <strong id="ayu-mias-t">Tus preguntas</strong>
            <ul class="ayu-mias">
              {mias.datos.map((n) => (
                <li key={n.id} class="ayu-mia">
                  <span class="peq">{n.texto}</span>
                  {n.respuesta ? <span class="peq ayu-mia-r"><strong>Pelayo: </strong>{n.respuesta}</span>
                    : <span class="mini terciario">Enviada el {fechaLarga(String(n.creada_en).slice(0, 10))}. <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => quitar(n.id)}>Quitar</button></span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Hoja>
  );
}

// ---------- (10 y 11) «Tu plan, explicado» y «Tu camino» ----------
export function HojaPlan({ p, alCerrar, alAccion = null }) {
  const { api, atleta } = useApp();
  const w = p?.actual || [...(p?.semanas || [])].sort((a, b) => a.numero - b.numero)[0] || null;
  const ss = w ? [...(p.sesiones?.[w.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)) : [];
  // Lo que dura cada sesión, de sus ejercicios (los de esta semana)
  const dur = useCarga(async () => {
    const out = {};
    for (const s of ss) {
      const d = await api.sesion(s.id, atleta.id).catch(() => null);
      const x = d ? loDeHoy({ ejercicios: d.ejercicios || [] }) : null;
      if (x) out[s.id] = x;
    }
    return out;
  }, [w?.id], { recuerdo: `plan-explicado:${atleta.id}:${w?.id}` });
  const primeras = (p?.bloques || []).some((b) => b?.nombre === NOMBRE_PRIMERAS_4);
  const n = semanaDelPlan(p?.bloques, w?.fecha_inicio) || w?.numero || null;
  const dias = diasDeSemana(ss);
  const camino = caminoDe({ n, primeras });
  return (
    <Hoja titulo="Tu plan, explicado" alCerrar={alCerrar}>
      <div class="pila ayu-plan">
        <Arte id="esencial-plan-explicado" />
        <section class="pila-s" aria-labelledby="ayu-plan-t">
          <strong id="ayu-plan-t">{nombreBloque(p?.bloque?.nombre) || 'Tu plan'}{n ? ` · semana ${n}` : ''}</strong>
          <p class="peq secundario">{ss.length === 1 ? 'Una sesión a la semana' : `${ss.length} sesiones a la semana`}{dias?.length ? `: ${nombreDias(dias)}` : ''}.</p>
          <ul class="ayu-sesiones">
            {ss.map((s) => (
              <li key={s.id} class="ayu-sesion">
                <span class="ayu-sesion-n">{s.nombre}</span>
                <span class="mini terciario">{dur.datos?.[s.id] ? `unos ${dur.datos[s.id].minutos} min · ${dur.datos[s.id].ejercicios} ejercicios` : ''}</span>
              </li>
            ))}
          </ul>
        </section>
        <dl class="ayu-reglas">
          {PLAN_EXPLICADO.map(([t, x]) => <div key={t} class="ayu-regla"><dt class="ayu-regla-t">{t}</dt><dd class="ayu-regla-x peq">{x}</dd></div>)}
        </dl>
        <section class="pila-s" aria-labelledby="ayu-camino-t">
          <strong id="ayu-camino-t">Tu camino</strong>
          <ol class="ayu-camino">
            {camino.map((c) => (
              <li key={c.titulo} class="ayu-paso" data-estado={c.estado} aria-current={c.estado === 'ahora' ? 'step' : undefined}>
                <span class="ayu-paso-m" data-estado={c.estado} aria-hidden="true">{c.estado === 'hecho' ? <Icono n="hecho" width="18" height="18" /> : null}</span>
                <span class="ayu-paso-c">
                  <span class="mini terciario">{c.cuando}{c.estado === 'ahora' ? ' · estás aquí' : ''}</span>
                  <strong class="peq">{c.titulo}</strong>
                  <span class="peq secundario">{c.texto}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
        <Palabras claves={['sobran', 'serie', 'rango', 'progresion', 'descarga', 'marcas']} />
        {alAccion && <button type="button" class="btn" onClick={() => alAccion('respuestas')}><Icono n="pregunta" /> Más respuestas</button>}
      </div>
    </Hoja>
  );
}

// ---------- (1, 9 y 13) «Tu revisión de la semana» ----------
const GRUPOS = [['sube', 'Lo que sube', 'arriba'], ['baja', 'Lo que baja, para volver a subir', 'abajo'], ['igual', 'Lo que se queda igual, y por qué', 'reiniciar'], ['otras', 'Lo demás', 'calendario']];
// (en la semana 5 todo sale de sus marcas; en una descarga o una vuelta, todo va con la semana)
const tituloOtras = (r) => (r.tipo === 'novato' ? 'Con qué empiezas' : r.semana === 'descarga' ? 'Esta semana, de descarga' : r.semana === 'vuelta' ? 'Esta semana, más suave' : 'Lo demás');
const claveLeida = (atletaId, semanaId) => `fbe-esencial-revision:${atletaId}:${semanaId}`;

export function HojaRevision({ semanaId = null, alCerrar }) {
  const { api, backend, atleta } = useApp();
  const previa = usePrevia();
  const [cual, setCual] = useState(semanaId);
  const d = useCarga(() => datos.revision(api, backend, atleta.id, cual ? { semanaId: cual } : {}), [atleta.id, cual]);
  const r = d.datos;
  // (16) su peso, en contexto (si lo apunta): la tendencia de las últimas semanas
  const pesos = useCarga(() => api.pesos(atleta.id, 45).catch(() => []), [atleta.id], { recuerdo: `pesos-revision:${atleta.id}` });
  const peso = pesoEnContexto(pesos.datos || [], hoyISO());
  useEffect(() => { if (r?.id) guardar(claveLeida(atleta.id, r.id), '1'); }, [r?.id]);
  const v = r ? revisionDe(r) : null;
  const momento = r && encendido('lecciones_momento', previa) ? leccionMomento(momentoDe(r)) : null;
  const texto = useRef(null);
  return (
    <Hoja titulo={r?.numero ? `Tu revisión\u00a0· semana ${r.numero}` : 'Tu revisión de la semana'} alCerrar={alCerrar}>
      <div class="pila ayu-revision" aria-busy={d.cargando ? 'true' : 'false'} ref={texto}>
        {/* (vista 271) la barra de lectura: lo leído y los minutos que quedan */}
        {v && <BarraLectura raiz={texto} clave={r.id} />}
        <Arte id="esencial-revision-semana" />
        {d.cargando && !r && <p class="peq secundario" role="status">Repasando tu semana…</p>}
        {d.error && <p class="error" role="alert">No se ha podido preparar tu revisión: {String(d.error.message || d.error)}</p>}
        {!d.cargando && !d.error && !r && <p class="peq secundario">Aún no hay nada que revisar: en cuanto tengas tu primera semana hecha, aquí verás qué cambia y por qué.</p>}
        {v && (
          <>
            <header class="ayu-rev-cab">
              <span class="mini terciario">Semana del {fechaLarga(r.inicio).replace(/^lunes /, '')}</span>
              <h3 class="ayu-rev-t">{v.titulo}</h3>
              {v.hiciste && r.tipo !== 'primera' && <p class="peq secundario">La semana pasada: {v.hiciste.charAt(0).toLowerCase()}{v.hiciste.slice(1)}</p>}
              {v.limite && <p class="peq secundario" data-rev-limite>{v.limite}</p>}
            </header>
            {r.tipo === 'primera' && <p class="peq">Es tu primera semana con esta rutina, así que no hay semana anterior con la que comparar. Los kilos que veas puestos salen de lo último que hiciste en ese ejercicio; donde no haya, busca tu peso como el primer día. La semana que viene, aquí tendrás qué cambia y por qué.</p>}
            {r.luces && <Luces r={r.luces} />}
            {momento && <aside class="ayu-momento"><strong class="peq">{momento[0]}</strong><span class="peq">{momento[1]}</span></aside>}
            {GRUPOS.map(([g, titulo, icono]) => v[g].length > 0 && (
              <section key={g} class="ayu-grupo" data-g={g} aria-label={g === 'otras' ? tituloOtras(r) : titulo}>
                <h4 class="ayu-grupo-t"><span class="ayu-grupo-i" data-g={g}><Icono n={icono} width="18" height="18" /></span>{g === 'otras' ? tituloOtras(r) : titulo}</h4>
                <ul class="ayu-filas">
                  {v[g].map((f) => (
                    <li key={`${f.nombre}:${f.dia || ''}`} class="ayu-fila">
                      <span class="ayu-fila-n">{f.nombre}{f.dia ? <span class="mini terciario"> · {f.dia}</span> : null}</span>
                      {f.queda && <span class="ayu-fila-q num peq">{f.queda}</span>}
                      <span class="ayu-fila-x peq secundario">{f.texto}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {r.tipo !== 'primera' && (!(r.anteriores || []).length || r.anteriores[0].id === r.id) && <SiguientePaso filas={r.porque || []} />}
            {r.tipo !== 'primera' && (!(r.anteriores || []).length || r.anteriores[0].id === r.id) && <Atascos filas={r.porque || []} inicio={r.inicio || ''} />}
            <aside class="ayu-foco" aria-label="Una sola cosa en la que fijarte">
              <span class="ayu-foco-i"><Icono n="diana" width="18" height="18" /></span>
              <span class="pila-xs"><strong class="peq">Esta semana, una sola cosa</strong><span class="peq">{v.foco}</span></span>
            </aside>
            {peso && <aside class="ayu-peso" aria-label="Tu peso, en contexto"><span class="ayu-peso-i"><Icono n="bascula" width="18" height="18" /></span><span class="pila-xs"><strong class="peq">Tu peso, en contexto</strong><span class="peq secundario">{peso.texto}</span></span></aside>}
            {conNutricion(atleta) && <ComidaRevision />}
            <p class="mini terciario">Esta revisión la escribe la app con lo que apuntaste y las reglas de progresión de Pelayo. No la ha leído nadie: FBE Esencial va sin seguimiento personal.</p>
            <Palabras claves={r.semana === 'descarga' ? ['descarga', 'sobran', 'serie', 'rango'] : ['sobran', 'serie', 'rango', 'progresion', 'descarga']} />
            {(r.anteriores || []).length > 1 && (
              <label class="ayu-otras peq">
                <span>Otras semanas: </span>
                <select class="ayu-otras-c" value={r.id} onChange={(e) => setCual(e.currentTarget.value)}>
                  {r.anteriores.map((w) => <option key={w.id} value={w.id}>Semana {w.numero}</option>)}
                </select>
              </label>
            )}
          </>
        )}
        {/* (v0.250, 101) la comida de la semana: debajo de su peso o, sin revisión de entreno todavía, aquí */}
        {!v && conNutricion(atleta) && !d.cargando && <ComidaRevision />}
      </div>
    </Hoja>
  );
}

// ---------- (3/12/2026, motor 4) «Tu siguiente paso»: lo que ya pide un ejercicio más difícil (o uno más fácil) ----------
// Lo propone con lo que hizo la semana (logica/progresiones.js): «Cambiar» lo deja cambiado para siempre si el destino es
// una de sus alternativas (como «Cambiar un ejercicio»); si no, puede probarlo en la sesión con «Cambiar». «Ahora no» lo
// calla cuatro semanas en este móvil. La app nunca lo cambia sola.
function SiguientePaso({ filas = [] }) {
  const { api, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const [callados, setCallados] = useState({});
  const [hechos, setHechos] = useState({});
  const [ocupado, una] = useUnaVez();
  const todas = progresionesDeSemana(filas).filter((p) => !callados[p.ejercicio_id + p.clave] && !ahoraNoVigente(leer(claveAhoraNo(atleta.id, p.ejercicio_id, p.clave)), hoy));
  const ids = todas.map((p) => p.ejercicio_id).join();
  const alts = useCarga(async () => {
    if (!todas.length) return {};
    const ejs = await api.ejerciciosPorIds(todas.map((p) => p.ejercicio_id)).catch(() => []);
    const altIds = [...new Set((ejs || []).flatMap((e) => e.alternativas || []))];
    const lista = altIds.length ? await api.ejerciciosPorIds(altIds).catch(() => []) : [];
    const porId = Object.fromEntries((lista || []).map((x) => [x.id, x]));
    return Object.fromEntries((ejs || []).map((e) => [e.id, (e.alternativas || []).map((id) => porId[id]).filter(Boolean)]));
  }, [ids]);
  if (!todas.length) return null;
  const callar = (p) => { guardar(claveAhoraNo(atleta.id, p.ejercicio_id, p.clave), hoy); setCallados((x) => ({ ...x, [p.ejercicio_id + p.clave]: true })); };
  const cambiar = (p, alt) => una(async () => {
    try {
      await api.esencialAlternativa(p.ejercicio_id, alt.id);
      setHechos((x) => ({ ...x, [p.ejercicio_id + p.clave]: alt.nombre }));
      aviso(`Hecho: tus próximas sesiones ya vienen con ${alt.nombre.toLowerCase()}`, 'ok');
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="ayu-grupo fb7-paso" data-g="sube" aria-label="Tu siguiente paso">
      <h4 class="ayu-grupo-t"><span class="ayu-grupo-i" data-g="sube"><Icono n="arriba" width="18" height="18" /></span>Tu siguiente paso</h4>
      <ul class="ayu-filas">
        {todas.map((p) => {
          const k = p.ejercicio_id + p.clave;
          const alt = destinoEntre(p, alts.datos?.[p.ejercicio_id] || []);
          return (
            <li key={k} class="ayu-fila ayu-paso-fila">
              <span class="ayu-fila-n">{p.nombre}</span>
              {/* (belleza 4.44) el de ahora y el siguiente, con sus figuras y una flecha */}
              {alt && !hechos[k] && (
                <span class="fb4-paso-de-a" aria-hidden="true">
                  <span class="fb4-paso-ej">{hayImagen(imagenEjercicio({ id: p.ejercicio_id, nombre: p.nombre })) ? <Imagen id={imagenEjercicio({ id: p.ejercicio_id, nombre: p.nombre })} clase="fb4-paso-fig" tamanos="3.5rem" /> : <span class="fb4-paso-fig vacia"><Icono n="pasos" /></span>}<span class="mini">{p.nombre}</span></span>
                  <Icono n="derecha" class="fb4-paso-flecha" />
                  <span class="fb4-paso-ej">{hayImagen(imagenEjercicio(alt)) ? <Imagen id={imagenEjercicio(alt)} clase="fb4-paso-fig" tamanos="3.5rem" /> : <span class="fb4-paso-fig vacia"><Icono n="pasos" /></span>}<span class="mini">{alt.nombre}</span></span>
                </span>
              )}
              <span class="ayu-fila-x peq secundario">{p.texto}</span>
              {hechos[k]
                ? <span class="peq" role="status">{`Cambiado por ${hechos[k].toLowerCase()}.`}</span>
                : (
                  <span class="fila-envolver ayu-paso-b">
                    {alt
                      ? <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => cambiar(p, alt)}><Icono n="intercambiar" />{`Cambiar por ${alt.nombre.toLowerCase()}`}</button>
                      : !alts.cargando && <span class="mini terciario fb7-probar"><Icono n="intercambiar" />Puedes probarlo en tu próxima sesión desde «Cambiar».</span>}
                    <button type="button" class="btn btn-peq btn-texto" onClick={() => callar(p)}>Ahora no</button>
                  </span>
                )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- (4/12/2026, capítulo de distribución y frecuencia, punto 7) «Tu semana, en cuatro luces» ----------
// Constancia, recuperación, esfuerzo y series de la semana hecha: verdes o ámbar (no hay rojo, ni nota), y una sola frase:
// lo primero que arreglar. El color nunca va solo: cada luz dice «bien» o «a mejorar» a quien no ve el color.
const ICONO_LUZ_AT = { constancia: 'calendario', recuperacion: 'sueno', esfuerzo: 'rayo', series: 'ordenar' };
function Luces({ r }) {
  return (
    <section class="ayu-grupo ayu-luces" aria-label={TITULO_LUCES} data-luces={ORDEN_LUCES.map((k) => r.luces[k][0]).join('')}>
      <h4 class="ayu-grupo-t">{TITULO_LUCES}</h4>
      {/* (5/12/2026, belleza 9.24) con el mismo icono que las del coach, y las que tocan arreglar, primero */}
      <p class="fila-envolver fb9-luces">
        {ORDEN_LUCES.map((k) => <span key={k} class={`chip ${r.luces[k] === 'verde' ? 'ok' : 'aviso'}`} data-luz={k}><Icono n={ICONO_LUZ_AT[k]} />{NOMBRE_LUZ[k]}<span class="sr">: {r.luces[k] === 'verde' ? 'bien' : 'a mejorar'}</span></span>)}
      </p>
      <p class="peq" data-luces-frase="">{r.frase}</p>
    </section>
  );
}

// ---------- (3/12/2026, migración 123, el árbol) Al atascarse: primero su siguiente paso; el cambio, al final ----------
// Con el árbol, un ejercicio atascado no va directo a la bajada ni al cambio: dos semanas bajando despacio, después (si
// está encendido) dos con una serie más, la bajada del 10 % y, por último, cambiarlo. Aquí, la tarjeta del paso que empieza
// esta semana, con sus dos salidas: «Vale» (visto) y «Prefiero cambiarlo» (le ofrece ya el cambio, como al final).
// (4/12/2026, capítulo de volumen) Antes de bajar más despacio, la pregunta («¿lo haces igual cada semana?»): «Sí, siempre
// igual» se guarda y esa semana ya no baja más despacio (la siguiente, el paso que toque); «No siempre», se guarda y sigue
// con su tarjeta. Y la de «una serie menos» lleva «Prefiero dejarlo como está»: vuelve a sus series la semana siguiente.
function Atascos({ filas = [], inicio = '' }) {
  const { atleta, backend, aviso } = useApp();
  const [vale, setVale] = useState({});
  const [quiere, setQuiere] = useState([]);
  const [dicho, setDicho] = useState({});     // id → 'si' | 'no' (lo que acaba de contestar a la pregunta)
  const [fuera, setFuera] = useState([]);     // los que ha dejado como estaban
  const [ocupado, una] = useUnaVez();
  const pasos = pasosDeSemana(filas).filter((x) => !quiere.includes(x.ejercicio_id) && !fuera.includes(x.ejercicio_id));
  const visto = (x) => !!vale[x.ejercicio_id] || (!!inicio && leer(claveVale(atleta.id, x.ejercicio_id)) === inicio);
  const ok = (x) => { guardar(claveVale(atleta.id, x.ejercicio_id), inicio); setVale((v) => ({ ...v, [x.ejercicio_id]: true })); };
  const contestar = (x, si) => una(async () => {
    try {
      const R = await import('../../datos/api-arbol.js');
      await R.guardarArbol(backend, atleta.id, claveTecnica(x.ejercicio_id), { si, fecha: inicio || hoyISO() });
      if (si) {
        const e = (await R.estadosArbol(backend, atleta.id, 'atasco'))[R.claveAtasco(x.ejercicio_id)];
        if (e) await R.guardarArbol(backend, atleta.id, R.claveAtasco(x.ejercicio_id), { ...e, sabe: true });
      }
      setDicho((d) => ({ ...d, [x.ejercicio_id]: si ? 'si' : 'no' }));
    } catch (e) { aviso(e?.message || 'No se ha podido guardar', 'error'); }
  });
  const dejar = (x) => una(async () => {
    try {
      const R = await import('../../datos/api-arbol.js');
      const e = (await R.estadosArbol(backend, atleta.id, 'menos'))[claveMenos(x.ejercicio_id)];
      await R.guardarArbol(backend, atleta.id, claveMenos(x.ejercicio_id), dejarComoEsta(e, inicio || hoyISO()));
      setFuera((f) => [...f, x.ejercicio_id]);
      aviso(DICHO_DEJAR);
    } catch (e) { aviso(e?.message || 'No se ha podido guardar', 'error'); }
  });
  return (
    <>
      {pasos.map((x) => {
        const pregunta = x.pregunta && !dicho[x.ejercicio_id] ? x.pregunta : null;
        // (5/12/2026, belleza 7.18) «fb7-paso» y no «ayu-paso»: esa es la de los pasos de «Tu camino» (una columna de 28 px
        // para el círculo), y aquí montaba el título encima del texto y partía el nombre palabra a palabra
        return (
          <section key={x.ejercicio_id} class="ayu-grupo fb7-paso" data-g="igual" data-visto={!pregunta && dicho[x.ejercicio_id] !== 'si' && visto(x) ? '' : undefined} aria-label={TITULO_PASO(x.nombre)} data-paso={x.paso}>
            <h4 class="ayu-grupo-t"><span class="ayu-grupo-i" data-g="igual"><Icono n="reiniciar" width="18" height="18" /></span>{TITULO_PASO(x.nombre)}</h4>
            {pregunta ? (
              <>
                <p class="peq" data-paso-pregunta="">{pregunta}</p>
                {/* (7/12/2026, belleza) con su clave: si no, al contestar, «Prefiero cambiarlo» heredaba el botón de «No
                    siempre» con su ✓ de recién pulsado y salía un momento como un ✓ suelto, sin texto */}
                <span key="pregunta" class="fila-envolver ayu-paso-b">
                  <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => contestar(x, true)}>{BOTONES_TECNICA[0]}</button>
                  <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => contestar(x, false)}>{BOTONES_TECNICA[1]}</button>
                </span>
              </>
            ) : dicho[x.ejercicio_id] === 'si' ? <p class="peq" data-paso-sabe="">{DICHO_SABE}</p> : (
              <>
                {/* (capítulo de técnicas avanzadas, punto 12) la técnica en la última serie, con su dibujo */}
                {x.paso === 'tecnica' && <Arte id="esencial-tecnica-ultima" />}
                <p class="peq">{x.texto}</p>
                {!visto(x) && (
                  <span key="paso" class="fila-envolver ayu-paso-b">
                    <button type="button" class="btn btn-peq" onClick={() => ok(x)}>{x.dejable ? BOTONES_VOLUMEN[0] : BOTONES_PASO[0]}</button>
                    {x.cambiable && <button type="button" class="btn btn-peq btn-texto" onClick={() => setQuiere((q) => [...q, x.ejercicio_id])}>{BOTONES_PASO[1]}</button>}
                    {x.dejable && <button type="button" class="btn btn-peq btn-texto" disabled={ocupado} onClick={() => dejar(x)}>{BOTONES_VOLUMEN[1]}</button>}
                  </span>
                )}
              </>
            )}
          </section>
        );
      })}
      <AtascoUno filas={filas} tambien={quiere} />
    </>
  );
}

// ---------- (3/12/2026, capítulo de selección) Un ejercicio atascado: cambiar ese, no la rutina ----------
// Con uno o dos atascados tres semanas, propone cambiar cada uno por otro del mismo movimiento (de sus alternativas, que no
// evite y que menos cargue sus zonas de lesión). Con tres o más, o si se atasca uno ya cambiado, nada aquí: lo que toca es
// cambiar de rutina (lo dice «Tu rutina»). «Cambiar» lo deja cambiado para siempre, como «Cambiar un ejercicio»; «Ahora
// no» lo calla cuatro semanas. La app nunca lo cambia sola.
function AtascoUno({ filas = [], tambien = [] }) {
  const { api, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const [callados, setCallados] = useState({});
  const [hechos, setHechos] = useState({});
  const [ocupado, una] = useUnaVez();
  const conPaso = progresionesDeSemana(filas).map((p) => p.ejercicio_id);
  const { cambiar: todos } = atascosDeSemana(filas, atleta?.esencial_alternativas || {}, conPaso, tambien);
  // (lo que ha pedido él con «Prefiero cambiarlo» sale aunque antes dijera «Ahora no»)
  const lista = todos.filter((x) => !callados[x.ejercicio_id] && (tambien.includes(x.ejercicio_id) || !ahoraNoVigente(leer(claveAtascoNo(atleta.id, x.ejercicio_id)), hoy)));
  const ids = lista.map((x) => x.ejercicio_id).join();
  const alts = useCarga(async () => {
    if (!lista.length) return {};
    const [ejs, personal, cuestionario] = await Promise.all([
      api.ejerciciosPorIds(lista.map((x) => x.ejercicio_id)).catch(() => []),
      api.personal().catch(() => null),
      api.cuestionario(atleta.id).catch(() => null),
    ]);
    const altIds = [...new Set((ejs || []).flatMap((e) => e.alternativas || []))];
    const porId = Object.fromEntries(((altIds.length ? await api.ejerciciosPorIds(altIds).catch(() => []) : []) || []).map((x) => [x.id, x]));
    const evitados = Object.fromEntries((personal?.evitados || []).map((x) => [x.ejercicio_id, true]));
    const zonas = zonasDeCuestionario(cuestionario);
    const carga = (a) => Math.max(0, ...zonas.map((z) => cargaDe(z, a)));
    return Object.fromEntries((ejs || []).map((e) => [e.id, alternativaAtasco(e, (e.alternativas || []).map((id) => porId[id]).filter(Boolean), { evitados, carga })]));
  }, [ids]);
  const conAlternativa = lista.filter((x) => alts.datos?.[x.ejercicio_id] || hechos[x.ejercicio_id] || (alts.datos && tambien.includes(x.ejercicio_id)));
  if (!conAlternativa.length) return null;
  const callar = (x) => { guardar(claveAtascoNo(atleta.id, x.ejercicio_id), hoy); setCallados((c) => ({ ...c, [x.ejercicio_id]: true })); };
  const cambiar = (x, alt) => una(async () => {
    try {
      await api.esencialAlternativa(x.ejercicio_id, alt.id);
      setHechos((h) => ({ ...h, [x.ejercicio_id]: alt.nombre }));
      aviso(`Hecho: tus próximas sesiones ya vienen con ${alt.nombre.toLowerCase()}`, 'ok');
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="ayu-grupo fb7-paso" data-g="cambio" aria-label="Un ejercicio atascado">
      <Arte id="esencial-cambiar-uno" />
      <ul class="ayu-filas">
        {conAlternativa.map((x) => {
          const alt = alts.datos?.[x.ejercicio_id];
          return (
            <li key={x.ejercicio_id} class="ayu-fila ayu-paso-fila">
              <span class="ayu-fila-x peq">{textoAtasco(x.nombre)}</span>
              {hechos[x.ejercicio_id]
                ? <span class="peq" role="status">{`Cambiado por ${hechos[x.ejercicio_id].toLowerCase()}.`}</span>
                : !alt ? <span class="mini terciario fb7-probar"><Icono n="intercambiar" />Puedes probarlo en tu próxima sesión desde «Cambiar».</span> : (
                  <span class="fila-envolver ayu-paso-b">
                    <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => cambiar(x, alt)}><Icono n="intercambiar" />{`Cambiar por ${alt.nombre.toLowerCase()}`}</button>
                    <button type="button" class="btn btn-peq btn-texto" onClick={() => callar(x)}>Ahora no</button>
                  </span>
                )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- (belleza 306) Tu revisión, también como historia ----------
// Tres tarjetas antes de la hoja entera: lo que hiciste, lo que cambia y en qué fijarte, con «Leer entera» al final. Los
// textos son los de la revisión (revisionDe), tal cual: aquí solo se reparten. Sin el peso ni la comida (van en la hoja).
// Si no hay revisión que contar (la primera semana con la rutina, o no carga), se abre la hoja de siempre.
const ICONO_GRUPO = { sube: 'arriba', baja: 'abajo', igual: 'reiniciar', otras: 'calendario' };
// Los gestos de las historias (mantener pulsado la para; deslizar hacia abajo la cierra y, de lado, pasa), como
// useHistoriaTacto (ui/historia-tacto.js), aquí mismo: importar aquel desde este trozo partiría el arranque en un archivo más
// (belleza 334) y la pausa, también con el botón de arriba a la izquierda y con la barra espaciadora (como las demás)
function barraRev(el, si) {
  const b = el?.querySelector('.historia-barras .corre i');
  if (!b) return;
  if (si) { b.style.animationPlayState = 'paused'; return; }
  b.style.animationPlayState = ''; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
}
function useTacto(caja, o) {
  const [pausa, setPausa] = useState(false);
  const vivo = useRef(null);
  vivo.current = { ...o, setPausa };
  const alternar = () => setPausa((x) => { barraRev(caja.current, !x); return !x; });
  useEffect(() => {
    let quitar = null, fuera = false;
    import('./historia-gestos.js').then((m) => { if (!fuera) quitar = m.instalarHistoria(caja.current, () => vivo.current); }).catch(() => { /* sin gestos: tocar sigue valiendo */ });
    const tecla = (e) => {
      if (e.key !== ' ' || document.querySelectorAll('[aria-modal="true"]').length > 1 || e.target?.closest?.('button, a, input, select, textarea')) return;
      e.preventDefault();
      setPausa((x) => { barraRev(caja.current, !x); return !x; });
    };
    document.addEventListener('keydown', tecla);
    return () => { fuera = true; quitar?.(); document.removeEventListener('keydown', tecla); };
  }, []);
  return [pausa, alternar];
}
export function HistoriaRevision(props) { return <Capa><HistoriaRevisionPantalla {...props} /></Capa>; }
function HistoriaRevisionPantalla({ semanaId = null, n = null, alEntera, alCerrar }) {
  useBarraDeNoche();
  const { api, backend, atleta } = useApp();
  const d = useCarga(() => datos.revision(api, backend, atleta.id, semanaId ? { semanaId } : {}), [atleta.id, semanaId]);
  const r = d.datos;
  const v = r && r.tipo !== 'primera' ? revisionDe(r) : null;
  // sin nada que contar en tres tarjetas, la hoja de siempre
  useEffect(() => { if (!d.cargando && (d.error || !v)) alEntera(); }, [d.cargando, !!v, !!d.error]);
  useEffect(() => { if (r?.id) guardar(claveLeida(atleta.id, r.id), '1'); }, [r?.id]);
  const filas = v ? GRUPOS.flatMap(([g]) => (v[g] || []).map((f) => ({ ...f, g }))) : [];
  const semana = n || r?.numero;
  const pantallas = v ? [
    { id: 'hiciste', render: () => (
      <>
        <span class="historia-etq">{semana ? `Tu revisión\u00a0· semana ${semana}` : 'Tu revisión de la semana'}</span>
        <h2>Lo que hiciste</h2>
        <p class="historia-texto">{v.hiciste || 'La semana pasada no apuntaste sesiones: esta semana, lo de tu plan, sin prisa.'}</p>
        {v.limite && <p class="historia-texto" data-rev-limite>{v.limite}</p>}
      </>
    ) },
    { id: 'cambia', render: () => (
      <>
        <span class="historia-etq">Lo que cambia</span>
        <h2>{v.titulo}</h2>
        {filas.length > 0 && (
          <ul class="historia-lista rvh-lista">
            {filas.slice(0, 4).map((f) => <li key={`${f.g}:${f.nombre}:${f.dia || ''}`}><Icono n={ICONO_GRUPO[f.g]} /><span><strong>{f.nombre}</strong>{f.dia ? <span class="rvh-dia"> · {f.dia}</span> : null}<br />{f.texto}</span></li>)}
          </ul>
        )}
        {filas.length > 4 && <p class="historia-texto">y {filas.length - 4} más en la revisión entera</p>}
      </>
    ) },
    { id: 'foco', render: () => (
      <>
        <span class="historia-etq">Esta semana, una sola cosa</span>
        <h2>En qué fijarte</h2>
        <p class="historia-texto rvh-foco">{v.foco}</p>
      </>
    ) },
  ] : [];
  const [i, setI] = useState(0);
  const caja = useRef(null);
  const quieto = sinMovimiento();
  const ultima = i === pantallas.length - 1;
  const ir = (k) => setI((x) => Math.max(0, Math.min(pantallas.length - 1, x + k)));
  const [pausa, alternarPausa] = useTacto(caja, { i, n: pantallas.length, ir, alCerrar });
  // Avanza sola cada 9 s (hay que leer), como las demás historias: no con movimiento reducido, ni en la última, ni en pausa
  useEffect(() => {
    if (!pantallas.length || quieto || ultima || pausa) return undefined;
    const t = setTimeout(() => ir(1), 9000);
    return () => clearTimeout(t);
  }, [i, pausa, pantallas.length]);
  useEffect(() => {
    caja.current?.focus();
    const tecla = (e) => { if (document.querySelectorAll('[aria-modal="true"]').length > 1) return; if (e.key === 'Escape') alCerrar(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  const p = pantallas[i];
  return (
    <div class="historia historia-rev" role="dialog" aria-modal="true" aria-label={semana ? `Tu revisión de la semana ${semana}` : 'Tu revisión de la semana'} ref={caja} tabIndex={-1} aria-busy={d.cargando ? 'true' : 'false'}>
      <div class="historia-barras" aria-hidden="true">
        {pantallas.map((x, k) => <span key={x.id} class={k < i ? 'vista' : k === i ? `actual ${quieto ? '' : 'corre rvh-corre'}` : ''}><i /></span>)}
      </div>
      <button class="btn btn-icono plano historia-cerrar" onClick={alCerrar} aria-label="Cerrar tu revisión"><Icono n="cerrar" /></button>
      {!quieto && p && <button type="button" class="btn btn-icono plano historia-cerrar" style="right:auto;left:max(var(--esp-12),env(safe-area-inset-left,0px))" aria-label={pausa ? 'Seguir la historia' : 'Pausar la historia'} onClick={alternarPausa}><Icono n={pausa ? 'play' : 'pausa'} /></button>}
      {p ? (
        <div class="historia-pantalla" key={p.id} aria-live="polite">
          {p.render()}
          {ultima && <button class="btn btn-grande historia-fin" onClick={alEntera}><Icono n="documento" /> Leer entera</button>}
        </div>
      ) : <div class="historia-pantalla"><p class="historia-texto" role="status">Repasando tu semana…</p></div>}
      {p && <button class="historia-zona anterior" onClick={() => ir(-1)} disabled={i === 0} aria-label="Tarjeta anterior" />}
      {p && <button class="historia-zona siguiente" onClick={() => (ultima ? alEntera() : ir(1))} aria-label={ultima ? 'Leer la revisión entera' : 'Tarjeta siguiente'} />}
    </div>
  );
}

// La tarjeta de Hoy: desde la segunda semana de su plan (o la primera de su plan de novato), mientras no la haya leído;
// leída, queda en una línea. abrir: se abre sola (un aviso que lleva a ella).
// (belleza 306) «Leer mi revisión» la abre primero como historia de tres tarjetas; la línea de «ya leída», la hoja entera.
export function TarjetaRevision({ p, abrir = false }) {
  const { atleta } = useApp();
  const w = p?.actual || null;
  const [hoja, setHoja] = useState(false);
  const [historia, setHistoria] = useState(false);
  const [leida, setLeida] = useState(() => !!w && leer(claveLeida(atleta.id, w.id)) === '1');
  useEffect(() => { if (abrir && w) setHoja(true); }, [abrir, w?.id]);
  if (!w || !p?.bloque) return null;
  const hoy = hoyISO();
  const empezada = String(w.fecha_inicio || '').slice(0, 10) <= hoy;
  const previas = (p.semanas || []).some((x) => x.bloque_id === p.bloque.id && x.numero < w.numero) || (/^Novato \d/.test(p.bloque.nombre || '') && (p.bloques || []).some((b) => b.nombre === NOMBRE_PRIMERAS_4));
  if (!empezada || !previas) return hoja ? <HojaRevision semanaId={w.id} alCerrar={() => setHoja(false)} /> : null;
  const n = semanaDelPlan(p.bloques, String(w.fecha_inicio).slice(0, 10)) || w.numero;
  const cerrar = () => { setHoja(false); setHistoria(false); setLeida(true); };
  return (
    <>
      {leida ? <p class="ayu-rev-linea fac-grupo"><button type="button" class="btn-texto mini" onClick={() => setHoja(true)}><Icono n="documento" /> Tu revisión de la semana {n}</button></p> : (
        <section class="nota-coach ayu-rev-tarjeta" aria-label="Tu revisión de la semana" data-aviso="info" data-aviso-cima="">
          <Icono n="documento" />
          <div class="pila-s">
            <strong>Tu revisión de la semana {n}</strong>
            <span class="peq">Lo que hiciste la semana pasada, lo que cambia en esta y por qué, ejercicio a ejercicio. Y una sola cosa en la que fijarte.</span>
            <button type="button" class="btn btn-primario btn-peq" style="justify-self:start" onClick={() => setHistoria(true)}>Leer mi revisión</button>
          </div>
        </section>
      )}
      {historia && !hoja && <HistoriaRevision semanaId={w.id} n={n} alEntera={() => { setHistoria(false); setHoja(true); }} alCerrar={cerrar} />}
      {hoja && <HojaRevision semanaId={w.id} alCerrar={cerrar} />}
    </>
  );
}

// ---------- (2 y 5) En cada ejercicio de la sesión: «¿Por qué?» y «Dudas» ----------
// pauta: la fila del ejercicio en la sesión ({ id, carga_sugerida_kg, … }); sesionId: la sesión
// (123, el árbol) lo que el árbol recuerda de sus atascos: se pide una vez (y se renueva a los diez minutos), no por ejercicio
let ARBOL_SUYO = null;
const atascosSuyos = (backend, atletaId) => {
  if (!ARBOL_SUYO || ARBOL_SUYO.id !== atletaId || Date.now() - ARBOL_SUYO.t > 6e5) {
    ARBOL_SUYO = { id: atletaId, t: Date.now(), p: import('../../datos/api-arbol.js').then((m) => m.estadosArbol(backend, atletaId, 'atasco')).catch(() => ({})) };
  }
  return ARBOL_SUYO.p;
};
// (17/12/2026, «que sepa siempre qué hace», 6, 7 y 14) alHoja: abre una herramienta del ejercicio («cambiar»); descansoSeg y
// porTiempo, los de la tarjeta (para «¿Qué significan los números?»)
export function AyudaEjercicio({ pauta, sesionId, alHoja = null, descansoSeg = null, porTiempo = false }) {
  const { api, backend, atleta } = useApp();
  const arbol = useCarga(() => atascosSuyos(backend, atleta.id), [atleta.id]);
  const lento = enLento(arbol.datos?.[`atasco:${pauta?.ejercicio_id}`], hoyISO());
  const [ver, setVer] = useState(null);   // 'porque' | 'dudas' | (17/12/2026) 'numeros'
  const [duda, setDuda] = useState(null);
  const [centro, setCentro] = useState(null);
  const rev = useCarga(() => (ver === 'porque' && sesionId ? datos.revision(api, backend, atleta.id, { sesionId }) : Promise.resolve(null)), [ver === 'porque', sesionId]);
  const h = (rev.datos?.porque || []).find((x) => x.pauta_id === pauta?.id) || null;
  const x = h ? explicar(h) : null;
  const todas = respuestas();
  return (
    <div class="ayu-ej">
      {lento && <p class="ayu-ej-x peq fb7-lento" data-arbol-lento><Icono n="reloj" /><span>{NOTA_LENTO}</span></p>}
      <div class="ayu-ej-b fb7-ej-b">
        <button type="button" class="btn-texto mini" aria-expanded={ver === 'porque' ? 'true' : 'false'} onClick={() => setVer(ver === 'porque' ? null : 'porque')}><Icono n="pregunta" /> ¿Por qué esto?</button>
        <button type="button" class="btn-texto mini" aria-expanded={ver === 'dudas' ? 'true' : 'false'} onClick={() => setVer(ver === 'dudas' ? null : 'dudas')}><Icono n="mensaje" /> Dudas</button>
        <button type="button" class="btn-texto mini" aria-expanded={ver === 'numeros' ? 'true' : 'false'} onClick={() => setVer(ver === 'numeros' ? null : 'numeros')}><Icono n="documento" /> ¿Qué significan los números?</button>
      </div>
      {/* (17/12/2026, 7) cada número de la pauta: qué es y por qué ese número */}
      {ver === 'numeros' && <QueSignifican pauta={pauta} sobran={pauta?.rir_objetivo != null ? sobranDe(Number(pauta.rir_objetivo)) : null} descansoSeg={descansoSeg} porTiempo={porTiempo} />}
      {ver === 'porque' && h?.frenos?.includes('peso_no_sale') && <Arte id="esencial-peso-anterior" />}
      {/* (17/12/2026, 6) para qué está en su plan (de su ficha y su prioridad) y, si la app ha cambiado algo, por qué */}
      {ver === 'porque' && <PorqueEjercicio pauta={pauta} />}
      {ver === 'porque' && (rev.cargando && !rev.datos ? <p class="ayu-ej-x peq" role="status">Un momento…</p>
        : x ? <p class="ayu-ej-x peq" role="status"><strong>Lo que cambia esta semana: </strong>{x.texto}</p>
          : rev.datos?.tipo === 'primera' && pauta?.carga_sugerida_kg != null ? <p class="ayu-ej-x peq" role="status">Es tu primera semana con esta rutina: los kilos que ves puestos salen de lo último que hiciste en este ejercicio.</p>
            : null)}
      {ver === 'dudas' && (
        <div class="ayu-ej-d">
          <div class="fila-envolver" role="group" aria-label="Dudas con este ejercicio">
            {DUDAS_EJERCICIO.map(([t, id]) => <button type="button" key={id} class="ayu-palabra" aria-pressed={duda === id ? 'true' : 'false'} onClick={() => setDuda(duda === id ? null : id)}>{t}</button>)}
            {/* (17/12/2026, 14) y dos más, que se resuelven con un botón */}
            {DUDAS_CON_BOTON.map(([t, id]) => <button type="button" key={id} class="ayu-palabra" aria-pressed={duda === id ? 'true' : 'false'} onClick={() => setDuda(duda === id ? null : id)}>{t}</button>)}
          </div>
          {duda && (
            <p class="ayu-ej-x peq" role="status">{duda === 'sin-maquina' ? RESPUESTA_SIN_MAQUINA : todas.find((r) => r.id === duda)?.r}
              {BOTON_DUDA[duda] && alHoja && <> <button type="button" class="btn btn-peq" data-duda-boton={duda} onClick={() => alHoja(BOTON_DUDA[duda][0])}><Icono n="intercambiar" /> {BOTON_DUDA[duda][1]}</button></>}
              {' '}<button type="button" class="btn-texto mini" onClick={() => setCentro(duda === 'sin-maquina' ? 'material' : duda)}>Más respuestas</button></p>
          )}
        </div>
      )}
      {centro && <CentroRespuestas inicial={centro} alCerrar={() => setCentro(null)} />}
    </div>
  );
}

// ---------- (12) «Lo de hoy, en 20 segundos» (en la portada de la sesión, antes de empezar) ----------
export function LoDeHoy({ sesion, ejercicios = [] }) {
  const { api, backend, atleta } = useApp();
  const rev = useCarga(() => (sesion?.id ? datos.revision(api, backend, atleta.id, { sesionId: sesion.id }).catch(() => null) : Promise.resolve(null)), [sesion?.id]);
  const filas = rev.datos?.porque || [];
  // (lo que cambia, de lo que ya se sabe de su semana: cada ejercicio de hoy con su «hecho»)
  const cambia = ejercicios.map((e) => { const h = filas.find((f) => f.pauta_id === e.id); const x = h ? explicar(h) : null; return x && ['sube', 'reps', 'serie', 'baja'].includes(x.clase) ? `${e.ejercicio?.nombre}: ${x.corto.charAt(0).toLowerCase()}${x.corto.slice(1)}` : null; }).filter(Boolean);
  const d = loDeHoy({ ejercicios });
  if (!d) return null;
  return (
    <section class="ayu-hoy" aria-labelledby="ayu-hoy-t">
      <strong id="ayu-hoy-t" class="peq">Lo de hoy, en 20 segundos</strong>
      <ul class="ayu-hoy-l peq">
        <li class="ayu-hoy-f"><span class="ayu-hoy-i"><Icono n="reloj" width="18" height="18" /></span><span>Unos {d.minutos} minutos: {d.ejercicios} {d.ejercicios === 1 ? 'ejercicio' : 'ejercicios'}, {d.series} series.</span></li>
        {d.importante && <li class="ayu-hoy-f"><span class="ayu-hoy-i"><Icono n="diana" width="18" height="18" /></span><span>Lo importante: {d.importante}. Si vas justo de tiempo, que no falte.</span></li>}
        {cambia.length > 0 && <li class="ayu-hoy-f"><span class="ayu-hoy-i"><Icono n="arriba" width="18" height="18" /></span><span>Cambia desde la última vez: {cambia.slice(0, 3).join('; ')}{cambia.length > 3 ? ` y ${cambia.length - 3} más` : ''}.</span></li>}
        {d.sinKilos > 0 && <li class="ayu-hoy-f"><span class="ayu-hoy-i"><Icono n="pregunta" width="18" height="18" /></span><span>{d.sinKilos === 1 ? 'Un ejercicio va' : `${d.sinKilos} ejercicios van`} sin kilos puestos: empieza con poco y busca el peso con el que te sobren las que marca.</span></li>}
      </ul>
    </section>
  );
}

// ---------- (3 y 4) Al terminar: «Tu sesión, en claro» y «¿Cómo ha ido?» ----------
export function TrasLaSesion({ sesion, enCola = false }) {
  const previaAlarma = usePrevia();
  const { api, backend, atleta } = useApp();
  const claro = useCarga(() => (enCola || !sesion?.id ? Promise.resolve(null) : datos.sesionEnClaro(api, backend, atleta.id, sesion.id).catch(() => null)), [sesion?.id, enCola]);
  // (v0.246, 28) sus hitos: la sesión 10, la 25, la 50 y la 100
  const cuantas = useCarga(() => (enCola || !sesion?.id ? Promise.resolve(null) : datos.hechas(backend, atleta.id).then((x) => x.length).catch(() => null)), [sesion?.id, enCola]);
  const hito = hitoDe(cuantas.datos);
  const k = `fbe-esencial-como:${sesion?.id}`;
  const [como, setComo] = useState(() => leer(k));
  const [centro, setCentro] = useState(null);
  const elegir = (id) => { setComo(id); guardar(k, id); };
  const filas = (claro.datos?.filas || []).map((h) => ({ h, x: enClaro(h) })).filter((f) => f.x);
  const guia = !!claro.datos?.guia;
  // (en las cuatro semanas de la guía, la app aún no mueve nada: se cuenta cómo fue, sin «la app hará…»)
  const texto = (x) => (guia ? x.hecho : x.texto);
  return (
    <section class="panel panel-pad pila-s ayu-tras" aria-labelledby="ayu-tras-t">
      {hito && <div class="ayu-hito" role="status"><span class="ayu-hito-i"><Icono n="trofeo" width="18" height="18" /></span><span class="peq">{hito}</span></div>}
      {/* (17/12/2026, «que sepa siempre qué hace», 5) qué pasa ahora con lo que ha apuntado */}
      {!enCola && claro.datos && <p class="peq exp-tras" data-tras-sesion="">{trasLaSesion({ guia })[0]}</p>}
      <strong id="ayu-tras-t">¿Cómo ha ido?</strong>
      <div class="fila-envolver" role="group" aria-label="Cómo ha ido la sesión">
        {COMO_HA_IDO.map(([id, t]) => <button type="button" key={id} class="ayu-palabra" aria-pressed={como === id ? 'true' : 'false'} onClick={() => elegir(id)}>{t}</button>)}
      </div>
      {como && <p class="ayu-def peq" role="status">{respuestaComoHaIdo(como)}{como === 'molestia' && <> <button type="button" class="btn-texto mini" onClick={() => setCentro('dolor')}>¿Y si me duele algo?</button></>}</p>}
      {/* (v0.247, apagado) la señal de alarma: «para y consulta» */}
      {encendido('alarma', previaAlarma) && <Alarma />}
      {/* (17/12/2026, 19) tras su primera sesión: «¿Algo no te ha quedado claro?» */}
      {!enCola && cuantas.datos === 1 && <AlgoNoClaro momento="sesion" />}
      {filas.length > 0 && (
        <details class="ayu-claro">
          <summary class="ayu-claro-t"><strong class="peq">Tu sesión, en claro</strong><span class="peq secundario"> · {resumenEnClaro(filas.map((f) => f.x))}</span></summary>
          <ul class="ayu-claro-l">
            {filas.map(({ h, x }) => (
              <li key={`${h.ejercicio_id}:${h.sesion}`} class="ayu-claro-f" data-estado={x.estado}>
                <span class="ayu-claro-i" data-estado={x.estado}><Icono n={x.icono} width="18" height="18" /></span>
                <span class="pila-xs"><strong class="peq">{h.nombre}</strong><span class="peq secundario">{texto(x)}</span></span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {centro && <CentroRespuestas inicial={centro} alCerrar={() => setCentro(null)} />}
    </section>
  );
}

// (v0.247) Las hojas de la vida real (ui/atleta/EsencialVida.jsx), que se abren desde «¿Qué necesitas?»
const AbrirViaje = perezoso(() => import('./EsencialVida.jsx'), 'AbrirViaje', { mientras: null });
const AbrirObjetivo = perezoso(() => import('./EsencialVida.jsx'), 'AbrirObjetivo', { mientras: null });
const AbrirSuave = perezoso(() => import('./EsencialVida.jsx'), 'AbrirSuave', { mientras: null });
// (v0.256) «Me duele algo», con el motor de molestias: de 0 a 10 con el semáforo y las zonas del cuestionario de lesiones
const HojaMolestia = perezoso(() => import('./EsencialDolor.jsx'), 'HojaMolestia', { mientras: null });
const HojaSitio = perezoso(() => import('./EsencialVida.jsx'), 'HojaSitio', { mientras: null });
const HojaEjercicios = perezoso(() => import('./EsencialVida.jsx'), 'HojaEjercicios', { mientras: null });
const HojaEnfermo = perezoso(() => import('./EsencialVida.jsx'), 'HojaEnfermo', { mientras: null });
// (v0.254) «Más herramientas» (las de la web) y «Mi medicación y el ejercicio» (con los nombres de Pauta Activa)
const HojaHerramientas = perezoso(() => import('./EsencialHerramientas.jsx'), 'HojaHerramientas', { mientras: null });
const HojaMedicacion = perezoso(() => import('./EsencialHerramientas.jsx'), 'HojaMedicacion', { mientras: null });
// (v0.255) «Mis pruebas» (con la 108)
const HojaPruebas = perezoso(() => import('./EsencialPruebas.jsx'), 'HojaPruebas', { mientras: null });
const Alarma = perezoso(() => import('./EsencialVida.jsx'), 'Alarma', { mientras: null });

// ---------- (7 y 14) «¿Qué necesitas?» en Hoy, y lo que abre cada aviso ----------
// Y si la app se abre desde un aviso (#hoy/<clave>, migración 100), se abre lo que anuncia.
const claveAviso = () => { try { return /^#hoy\/([a-z_]{2,20})$/.exec(location.hash)?.[1] || null; } catch { return null; } };
// (v0.246) si la app se abrió en frío desde el aviso, la clave la guardó AtletaApp (la dirección ya es «#hoy»): se usa una vez
const avisoGuardado = () => { try { const k = sessionStorage.getItem('fbe-hoy-aviso'); sessionStorage.removeItem('fbe-hoy-aviso'); return /^[a-z_]{2,20}$/.test(k || '') ? k : null; } catch { return null; } };
// ---------- (1.0.5, punto 5; migración 134) La pregunta del mes ----------
// Una al mes por persona. Pelayo publica algunas, escritas por él y sin el nombre de quien preguntó, para que las voten
// los demás de FBE Esencial; contesta las tres más votadas y quedan en «Respuestas».
function HojaPreguntaMes({ alCerrar, alRespuestas = null }) {
  const { backend, atleta, aviso } = useApp();
  const hoy = hoyISO(), mes = mesDe(hoy);
  const mias = useCarga(() => datos.notas(backend, atleta.id, 'pregunta_directo'), [atleta.id]);
  const votacion = useCarga(() => juntos.preguntasVotacion(backend).catch(() => null), [atleta.id]);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const sin100 = !mias.cargando && mias.datos === null;
  const suya = suPreguntaDelMes(mias.datos, hoy);
  const estado = suya ? estadoPregunta(suya) : null;
  const lista = votacion.datos || [];
  const enviar = () => una(async () => {
    setError(null);
    const t = texto.trim();
    if (t.length < 10) { setError('Cuéntalo con un poco más de detalle: así la respuesta te sirve.'); return; }
    try {
      const r = await datos.anotar(backend, atleta.id, 'pregunta_directo', { texto: t });
      if (r?.falta100) { setError('Aún no se pueden mandar preguntas desde aquí. Mientras tanto, escríbela al correo de contacto.'); return; }
      setTexto(''); aviso('Pregunta enviada'); mias.recargar(true);
    } catch (e) { setError(e.message); }
  });
  const quitar = (id) => una(async () => { try { await datos.quitarNota(backend, id); mias.recargar(true); } catch (e) { aviso(e.message, 'error'); } });
  const votarla = (x) => una(async () => { try { await juntos.votar(backend, x.id, !x.mia); votacion.recargar(true); } catch (e) { aviso(e.message, 'error'); votacion.recargar(true); } });
  return (
    <Hoja titulo="La pregunta del mes" alCerrar={alCerrar}>
      <div class="pila ayu-directo">
        <Imagen id="esencial-pregunta-mes" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
        <p class="secundario">Si no encuentras tu duda en Respuestas, mándasela a Pelayo: una pregunta al mes. Pelayo publica algunas, escritas por él y sin tu nombre, para que las votéis quienes vais por vuestra cuenta. Cada mes contesta las tres más votadas, y quedan en Respuestas para todos. No es un chat: no hay respuesta uno a uno.</p>
        {sin100 ? <p class="peq ayu-def">Aún no se pueden mandar preguntas desde aquí. Mientras tanto, escríbela a <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>.</p>
          : suya ? (
            <section class="pila-s" aria-labelledby="ayu-mia-t">
              <strong id="ayu-mia-t">Tu pregunta de {nombreMes(mes)}</strong>
              <span class="peq">{suya.texto}</span>
              <span class="mini terciario">
                {estado === 'contestada' ? <>Pelayo la ha contestado: está en Respuestas.{alRespuestas && <> <button type="button" class="btn-texto mini" onClick={() => alRespuestas(`directo-${suya.id}`)}>Leerla</button></>}</>
                  : estado === 'votacion' ? 'Pelayo la ha publicado para votar: la tienes abajo, como la ha escrito él.'
                    : <>Enviada el {fechaLarga(String(suya.creada_en).slice(0, 10))}. Si Pelayo la publica para votar, la verás abajo, escrita por él y sin tu nombre. <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => quitar(suya.id)}>Quitar</button></>}
              </span>
              <span class="mini terciario">La siguiente, en {nombreMes(mesSiguiente(mes))}.</span>
            </section>
          ) : (
            <>
              <label class="pila-xs">
                <span class="peq"><strong>Tu pregunta de {nombreMes(mes)}</strong></span>
                <textarea class="ayu-area" rows="4" maxlength="600" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Por ejemplo: en el peso muerto rumano noto más la espalda que la pierna, ¿qué miro?" />
                <span class="mini terciario">{texto.length} de 600. Nada de datos de salud: para eso, tu médico o una Puesta a punto.</span>
              </label>
              {error && <p class="error" role="alert">{error}</p>}
              <button type="button" class="btn btn-primario btn-grande" disabled={ocupado || !texto.trim()} onClick={enviar}><Icono n="enviar" /> Enviar</button>
            </>
          )}
        {lista.length > 0 && (
          <section class="pila-s" aria-labelledby="ayu-votar-t">
            <strong id="ayu-votar-t">Para votar en {nombreMes(mes)}</strong>
            <span class="mini terciario">Vota las que también te interesan. Puedes votar todas las que quieras.</span>
            <ul class="ayu-mias">
              {lista.map((x) => (
                <li key={x.id} class="ayu-mia">
                  <span class="peq">{x.pregunta}</span>
                  <span class="mini terciario" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    {textoVotos(x.votos)}
                    {x.propia ? <strong>· La tuya</strong>
                      : <button type="button" class={x.mia ? 'btn btn-peq btn-primario' : 'btn btn-peq'} aria-pressed={x.mia ? 'true' : 'false'} disabled={ocupado} onClick={() => votarla(x)}>{x.mia ? 'Votada' : 'Votar'}</button>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Hoja>
  );
}

const CLAVE_NEC_TODAS = 'fbe-nec-todas', CLAVE_NEC_USOS = 'fbe-nec-usos';
const leerUsosNec = () => { try { return JSON.parse(localStorage.getItem(CLAVE_NEC_USOS) || '{}') || {}; } catch { return {}; } };
export function QueNecesitas({ p, cuestionario = null, recargarPrograma }) {
  const { backend, atleta } = useApp();
  const [abrir, setAbrir] = useState(() => { const g = avisoGuardado(); return claveAviso() || g; });
  useEffect(() => {
    const oir = () => { const k = claveAviso(); if (k) setAbrir(k); };
    window.addEventListener('hashchange', oir);
    return () => window.removeEventListener('hashchange', oir);
  }, []);
  const previa = usePrevia();
  // { tipo: 'respuestas' | 'plan' | 'dias' | 'rutina' | 'directo' | 'revision' | (v0.247) 'viaje' | 'molestia' | 'sitio' | 'ejercicios' | 'objetivo' | 'enfermo' | 'suave'
  //   | (v0.254) 'herramientas' | 'medicacion' | (v0.255) 'pruebas', id? }
  const [hoja, setHoja] = useState(null);
  const hay100 = useCarga(() => datos.notas(backend, atleta.id, 'pregunta_directo').then((x) => x !== null).catch(() => false), [atleta.id], { recuerdo: `esencial-100:${atleta.id}` });
  const accion = (a) => {
    if (a === 'pausa' || a === 'cierre') { setHoja(null); try { document.querySelector('[data-cierre]')?.scrollIntoView({ block: 'center' }); } catch { /* */ } return; }
    // (v0.246) los avisos de las agujetas y de los días sin entrenar llevan a su tarjeta, arriba en Hoy
    // (v0.250) el aviso «¿Te pesas esta semana?» abre «¿Cuándo me peso?»
    if (a === 'pesarme') { setHoja({ tipo: 'comida', id: 'pesarme' }); return; }
    if (a === 'agujetas' || a === 'vuelta' || a === 'viajando') {
      setHoja(null);
      try { document.querySelector(a === 'agujetas' ? '[data-cerca="agujetas"]' : a === 'vuelta' ? '[data-cerca="vuelta"]' : '[data-vida="viaje"]')?.scrollIntoView({ block: 'center' }); } catch { /* */ }
      return;
    }
    setHoja({ tipo: a });
  };
  useEffect(() => {
    const a = abrir && AVISO_ABRE[abrir];
    if (!a || !(p?.bloque || a === 'rutina' || a === 'pesarme' || a === 'directo' || a === 'respuestas')) return;
    accion(a);
    setAbrir(null);
    try { history.replaceState(history.state, '', '#hoy'); } catch { /* */ }
  }, [abrir, !!p?.bloque]);
  const tocar = (que) => { const [tipo, id] = que.split(':'); if (tipo === 'respuesta') setHoja({ tipo: 'respuestas', id }); else accion(id); };
  const conPlan = !!p?.bloque;
  // (v0.254) «Mi medicación y el ejercicio», a quien dijo en sus preguntas de salud que toma medicación a diario
  const conMedicacion = Array.isArray(cuestionario?.otras) && cuestionario.otras.includes('medicacion');
  // (v0.255) «Mis pruebas», con la 108 (donde se guardan)
  const hay108 = useCarga(() => import('../../datos/api-pruebas.js').then((m) => m.hay108(backend)).catch(() => false), [atleta.id], { recuerdo: `esencial-108:${atleta.id}` });
  const opciones = necesitasPara({ con100: hay100.datos === true, conPlan, previa, conMedicacion, con108: hay108.datos === true });
  // (v0.250, 103) las de comida, a quien tiene su plan de comida (lo apagado, solo en la vista previa)
  const comida = useComidaEsencial();
  const deComida = necesitasComida({ conPlan: !!comida?.plan, tca: !!comida?.tca, encendido: (k) => encendido(k, previa) });
  const cerrar = () => setHoja(null);
  // (vista 259) recogida: cuatro a la vista (las que más usa y, siempre, «Me duele algo») y «Ver todas», que se queda
  // como lo deje. Las cuentas se miran al abrir Hoy: los botones no cambian de sitio mientras está delante
  const [todas, setTodas] = useState(() => { try { return localStorage.getItem(CLAVE_NEC_TODAS) === '1'; } catch { return false; } });
  const usos0 = useRef(null);
  if (!usos0.current) usos0.current = leerUsosNec();
  const ids = [...opciones.map(([id]) => id), ...deComida.map(([id]) => `c-${id}`), 'otra'];
  const vista = todas ? ids : necesitasALaVista(ids, usos0.current);
  const usar = (id) => { try { localStorage.setItem(CLAVE_NEC_USOS, JSON.stringify(contarUso(leerUsosNec(), id))); } catch { /* sin almacenamiento */ } };
  const verTodas = (si) => { setTodas(si); try { if (si) localStorage.setItem(CLAVE_NEC_TODAS, '1'); else localStorage.removeItem(CLAVE_NEC_TODAS); } catch { /* */ } };
  return (
    <section class="panel panel-pad pila-s ayu-necesitas" aria-labelledby="ayu-nec-t">
      <Arte id="esencial-necesitas" />
      <strong id="ayu-nec-t">¿Qué necesitas?</strong>
      <div class="ayu-nec-f">
        {opciones.filter(([id]) => vista.includes(id)).map(([id, t, icono, que]) => <button type="button" key={id} class="ayu-nec" onClick={() => { usar(id); tocar(que); }}><span class="ayu-nec-i"><Icono n={icono} width="18" height="18" /></span><span class="ayu-nec-t">{t}</span></button>)}
        {deComida.filter(([id]) => vista.includes(`c-${id}`)).map(([id, t, icono]) => <button type="button" key={`c-${id}`} class="ayu-nec" data-comida={id} onClick={() => setHoja({ tipo: 'comida', id })}><span class="ayu-nec-i"><Icono n={icono} width="18" height="18" /></span><span class="ayu-nec-t">{t}</span></button>)}
        {vista.includes('otra') && <button type="button" class="ayu-nec" onClick={() => setHoja({ tipo: 'respuestas' })}><span class="ayu-nec-i"><Icono n="buscar" width="18" height="18" /></span><span class="ayu-nec-t">Otra cosa</span></button>}
      </div>
      {(todas ? necesitasALaVista(ids, usos0.current).length < ids.length : vista.length < ids.length) && (
        <button type="button" class="btn-texto ayu-nec-ver" aria-expanded={todas ? 'true' : 'false'} onClick={() => verTodas(!todas)}>{todas ? 'Ver menos' : `Ver todas (${ids.length})`}<Icono n="abajo" /></button>
      )}
      {hoja?.tipo === 'respuestas' && <CentroRespuestas inicial={hoja.id || null} alCerrar={cerrar} alAccion={accion} />}
      {hoja?.tipo === 'plan' && <HojaPlan p={p} alCerrar={cerrar} alAccion={accion} />}
      {hoja?.tipo === 'dias' && <HojaTusDias p={p} cuestionario={cuestionario} alCerrar={cerrar} alGuardar={() => recargarPrograma?.()} />}
      {hoja?.tipo === 'rutina' && <HojaRutinas p={p} cuestionario={cuestionario} alCerrar={cerrar} alCambiar={() => recargarPrograma?.()} />}
      {hoja?.tipo === 'directo' && <HojaDirecto alCerrar={cerrar} alRespuestas={(id) => setHoja({ tipo: 'respuestas', id })} />}
      {hoja?.tipo === 'revision' && <HojaRevision alCerrar={cerrar} />}
      {hoja?.tipo === 'viaje' && <AbrirViaje alCerrar={cerrar} />}
      {hoja?.tipo === 'molestia' && <HojaMolestia alCerrar={cerrar} alAccion={accion} />}
      {hoja?.tipo === 'sitio' && <HojaSitio alCerrar={cerrar} alAccion={accion} />}
      {hoja?.tipo === 'ejercicios' && <HojaEjercicios alCerrar={cerrar} alCambiar={() => recargarPrograma?.()} />}
      {hoja?.tipo === 'objetivo' && <AbrirObjetivo alCerrar={cerrar} />}
      {hoja?.tipo === 'enfermo' && <HojaEnfermo alCerrar={cerrar} alAccion={accion} />}
      {hoja?.tipo === 'suave' && <AbrirSuave alCerrar={cerrar} />}
      {hoja?.tipo === 'temporada' && <HojaTemporada alCerrar={cerrar} alGuardar={() => recargarPrograma?.()} />}
      {hoja?.tipo === 'comida' && <HojaComida que={hoja.id} alCerrar={cerrar} />}
      {hoja?.tipo === 'herramientas' && <HojaHerramientas cuestionario={cuestionario} alCerrar={cerrar} alMedicacion={() => setHoja({ tipo: 'medicacion' })} />}
      {hoja?.tipo === 'medicacion' && <HojaMedicacion cuestionario={cuestionario} alCerrar={cerrar} />}
      {hoja?.tipo === 'pruebas' && <HojaPruebas p={p} alCerrar={cerrar} />}
    </section>
  );
}

const BajaDos = perezoso(() => import('./EsencialDos.jsx'), 'BajaDos', { mientras: null });
// ---------- (v0.249, 92) «¿Por qué te vas?»: antes de ir a su suscripción, si quiere, el motivo (opcional) ----------
export function HojaBaja({ alCerrar }) {
  const { backend, atleta, aviso } = useApp();
  const gestion = comoGestionar({ apple: !!atleta?.esencial_apple, enLaApp: esApp(), conCompras: !!pluginNativo('FbeApp')?.comprasProductos });
  const previaBaja = usePrevia();
  const [motivo, setMotivo] = useState(null);
  const [texto, setTexto] = useState('');
  const [dicho, setDicho] = useState(false);
  const [ocupado, una] = useUnaVez();
  const decir = () => una(async () => {
    try { const r = await datos.apuntarBaja(backend, atleta.id, { motivo, texto: motivo === 'otro' ? texto : null }); if (r) { setDicho(true); aviso('Gracias: Pelayo lo leerá'); } }
    catch { setDicho(true); }
  });
  return (
    <Hoja titulo="Tu suscripción" alCerrar={alCerrar}>
      <div class="pila ayu-baja">
        <Arte id="esencial-suscripcion" />
        {/* (158) quien va en el plan para dos de otra persona, o de regalo, no tiene una suscripción que cambiar */}
        <BajaDos>
        <p class="secundario">{gestion.startsWith('apple') ? TEXTOS_SUSCRIPCION.apple : 'Desde tu suscripción puedes cambiar la tarjeta o darte de baja, con el correo con el que reservaste. Sigues dentro hasta el final del periodo pagado.'}</p>
        {/* (v0.260, C9) antes de irse: una pausa, el plan mínimo o una rutina que encaje mejor */}
        {encendido('antes_baja', previaBaja) && <AntesDeLaBaja alCerrar={alCerrar} />}
        {!dicho && (
          <>
            <strong class="peq">Si te vas, ¿nos dices por qué? Es opcional y ayuda a mejorar.</strong>
            <div class="ayu-baja-ops" role="group" aria-label="El motivo">
              {MOTIVOS_BAJA.map(([k, t]) => <button type="button" key={k} class={motivo === k ? 'ayu-baja-op ayu-baja-op-si' : 'ayu-baja-op'} aria-pressed={motivo === k ? 'true' : 'false'} onClick={() => setMotivo(k)}>{t}</button>)}
            </div>
            {motivo === 'otro' && <textarea class="ayu-baja-area" rows={3} maxLength={300} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Cuéntanoslo en una frase (sin datos de salud)" aria-label="El motivo, en una frase" />}
            {motivo && <div class="fila-envolver"><button type="button" class="btn btn-peq" disabled={ocupado} onClick={decir}>Enviarlo</button></div>}
          </>
        )}
        {dicho && <p class="peq" role="status">Gracias por decírnoslo.</p>}
        {/* (16/12/2026) el portal de Stripe, solo en la web; en las apps de tienda, sin enlaces a otro cobro (logica/esencial.js, comoGestionar) */}
        {gestion === 'stripe' && <a class="btn btn-primario" href={PORTAL_ESENCIAL} target="_blank" rel="noopener"><Icono n="enlace" /> Ir a mi suscripción</a>}
        {gestion === 'apple' && <button type="button" class="btn btn-primario" onClick={() => import('../esencial-compra.js').then((m) => m.gestionar()).catch(() => {})}><Icono n="ajustes" /> {TEXTOS_SUSCRIPCION.appleBoton}</button>}
        {gestion === 'apple-fuera' && <p class="peq susc-donde" data-gestion="apple-fuera">{TEXTOS_SUSCRIPCION.appleFuera}</p>}
        {gestion === 'web' && <p class="peq susc-donde" data-gestion="web">{TEXTOS_SUSCRIPCION.webAntes} <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a> {TEXTOS_SUSCRIPCION.webDespues}</p>}
        </BajaDos>
      </div>
    </Hoja>
  );
}

// ---------- (19 y 20) «¿Algo no te ha quedado claro?» ----------
// momento: 'sesion' (tras la primera) o 'semana' (tras la primera semana). Cada toque abre su respuesta y suma uno a su
// recuento («claro-<id>», como lo que se abre en Respuestas: solo el recuento, nunca quién); Pelayo lo ve en su panel.
export function AlgoNoClaro({ momento = 'sesion' }) {
  const { atleta, backend } = useApp();
  const k = `fbe-esencial-claro:${atleta.id}:${momento}`;
  const [fuera, setFuera] = useState(() => { try { return localStorage.getItem(k) === '1'; } catch { return false; } });
  const [centro, setCentro] = useState(null);
  if (fuera) return null;
  const tocar = (id) => { setCentro(id); datos.contarConsulta(backend, ['claro', id].join('-')).catch(() => {}); };
  const listo = () => { try { localStorage.setItem(k, '1'); } catch { /* sin almacenamiento */ } setFuera(true); };
  return (
    <section class="panel panel-pad pila-s exp-claro" aria-labelledby={`exp-claro-t-${momento}`} data-algo-no-claro={momento}>
      <strong id={`exp-claro-t-${momento}`}>{TITULO_NO_CLARO[momento] || TITULO_NO_CLARO.sesion}</strong>
      <div class="fila-envolver" role="group" aria-label="Lo que no te ha quedado claro">
        {ALGO_NO_CLARO.map(([t, id]) => <button type="button" key={id} class="exp-claro-b" onClick={() => tocar(id)}>{t}</button>)}
      </div>
      <button type="button" class="btn-texto mini" style="justify-self:start" onClick={listo}><Icono n="hecho" /> Todo claro</button>
      {centro && <CentroRespuestas inicial={centro} alCerrar={() => setCentro(null)} />}
    </section>
  );
}
