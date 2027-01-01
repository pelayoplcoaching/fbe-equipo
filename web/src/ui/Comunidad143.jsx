// (143, 20/12/2026) La comunidad, tanda B2 (segunda parte): la pregunta del día y los rituales (en el muro), las gracias, el bingo
// del mes (en Retos), el pulso del equipo, publicar para un grupo, las quedadas que se repiten y las horas del equipo. Cada pieza
// pregunta primero si la base tiene la 143; sin ella, no sale nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, Avatar } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { fmtConDia, hoyISO, lunesDe } from '../logica/fechas.js';
import { hablaDeCuerpo } from '../logica/comunidad-1219.js';
import { ETIQUETA_PREGUNTA, MAX_RESPUESTA, limpiarRespuesta, BINGO_POR_ID, lineasBingo, PULSO_PREGUNTA, PULSO_NOTAS, PULSO_MINIMO,
  GRUPOS, textoParaGrupo, textoHorasPunta, textoDiaPunta } from '../logica/comunidad-143.js';

export function useCon143() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con143().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}
// Los nombres del equipo ({ [perfil_id]: { nombre, foto, coach } })
function usePersonas(dep = 0) {
  const { api } = useApp();
  return useCarga(() => api.personasComunidad().catch(() => ({})), [dep]).datos || {};
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const nombreMes = (iso) => MESES[Number(String(iso).slice(5, 7)) - 1] || '';
const veces = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

// ------------------------------------------------------------------ La pregunta del día (en el muro: el atleta contesta; el coach modera)
export function PreguntaDia({ coach = false, cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const [v, setV] = useState(0);
  const datos = useCarga(() => (con143 ? c19.preguntaDia() : Promise.resolve(null)), [con143, v, cambios]);
  const personas = usePersonas(v);
  const [texto, setTexto] = useState(null);
  const [quitar, setQuitar] = useState(null);
  const [ocupado, una] = useUnaVez();
  const q = datos.datos;
  if (!con143 || !q) return null;
  const mia = q.respuestas.find((r) => r.yo);
  const escribiendo = texto != null;
  const otras = q.respuestas.filter((r) => !r.yo);
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setTexto(null); setQuitar(null); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  const enviar = (ev) => {
    ev.preventDefault();
    const r = limpiarRespuesta(texto);
    if (r.error) { aviso(r.error, 'error'); return; }
    if (!r.texto) { setTexto(null); return; }
    hacer(() => c19.responderPregunta(r.texto), mia ? 'Respuesta cambiada' : 'Respuesta publicada en el equipo');
  };
  const cuerpo = escribiendo && hablaDeCuerpo(texto);
  return (
    <section class={`c43-pd c43-pd-${q.tipo}`} aria-labelledby="c43-pd-t">
      <div class="c43-pd-cab">
        <span class="c43-pd-sello" aria-hidden="true">{q.tipo === 'lunes' ? '🎯' : q.tipo === 'viernes' ? '🏆' : '❓'}</span>
        <div class="pila-xs">
          <span class="mini c43-pd-et">{ETIQUETA_PREGUNTA[q.tipo]}</span>
          <h2 id="c43-pd-t" class="c43-pd-q">{q.pregunta}</h2>
        </div>
      </div>
      {q.objetivo_lunes && <p class="c43-pd-objetivo peq"><Icono n="diana" class="ieq-16" /> Tu objetivo del lunes: «{q.objetivo_lunes}»</p>}
      {!coach && !escribiendo && (mia ? (
        <div class="c43-pd-mia">
          <span class="c43-pd-burbuja c43-yo"><span class="sr">Tu respuesta: </span>{mia.texto}</span>
          <span class="fila-envolver">
            <button type="button" class="btn-texto mini" onClick={() => setTexto(mia.texto)}>Cambiar</button>
            <button type="button" class="btn-texto mini peligro" disabled={ocupado} onClick={() => hacer(() => c19.responderPregunta(''), 'Respuesta quitada')}>Quitar</button>
          </span>
        </div>
      ) : (
        <button type="button" class="btn btn-peq c43-pd-abrir" onClick={() => setTexto('')}><Icono n="editar" /> Contestar en una línea</button>
      ))}
      {!coach && escribiendo && (
        <form class="c43-pd-form" onSubmit={enviar}>
          <label for="c43-pd-r" class="sr">Tu respuesta a «{q.pregunta}»</label>
          <input id="c43-pd-r" class="entrada" maxLength={MAX_RESPUESTA} autoFocus value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="En una línea" />
          <span class="mini terciario c43-pd-cuenta num" aria-hidden="true">{MAX_RESPUESTA - texto.length}</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq plano" onClick={() => setTexto(null)}>Cancelar</button>
            <button class="btn btn-peq btn-primario" disabled={ocupado || !texto.trim()}>{mia ? 'Guardar' : 'Contestar'}</button>
          </span>
          {cuerpo && <p class="mini c43-pd-aviso" role="status">El peso corporal y las calorías, mejor con tu coach: en el muro no se habla de eso.</p>}
          <p class="mini terciario">Lo ve el equipo, con tu nombre. Solo hoy.</p>
        </form>
      )}
      {otras.length > 0 ? (
        <ul class="c43-pd-mosaico" aria-label={veces(otras.length, 'respuesta', 'respuestas')}>
          {otras.map((r) => {
            const p = personas[r.perfil_id];
            const nombre = p?.nombre || 'Alguien del equipo';
            return (
              <li key={r.perfil_id} class="c43-pd-burbuja">
                <Avatar nombre={nombre} foto={p?.foto} clase="c43-pd-cara" />
                <span class="pila-xs"><span class="mini c43-pd-quien">{nombre}</span><span class="c43-pd-txt">{r.texto}</span></span>
                {coach && quitar !== r.perfil_id && <button type="button" class="btn btn-icono plano c43-pd-x" aria-label={`Quitar la respuesta de ${nombre}`} onClick={() => setQuitar(r.perfil_id)}><Icono n="cerrar" /></button>}
                {coach && quitar === r.perfil_id && (
                  <span class="fila-envolver c43-pd-confirma" role="group" aria-label={`¿Quitar la respuesta de ${nombre}?`}>
                    <button type="button" class="btn btn-peq" onClick={() => setQuitar(null)}>No</button>
                    <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => hacer(() => c19.quitarRespuesta(q.dia, r.perfil_id), 'Respuesta quitada')}>Quitarla</button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p class="mini terciario">{coach ? 'Aún no ha contestado nadie.' : mia ? 'Eres el primero en contestar.' : 'Aún no ha contestado nadie: estrénala.'}</p>}
    </section>
  );
}

// ------------------------------------------------------------------ Gracias (el atleta las da; el coach, si hace falta, las quita)
export function GraciasEquipo({ coach = false, cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const [v, setV] = useState(0);
  const lista = useCarga(() => (con143 ? c19.gracias() : Promise.resolve(null)), [con143, v, cambios]);
  const personas = usePersonas(v);
  const [dar, setDar] = useState(false);
  const [ocupado, una] = useUnaVez();
  if (!con143 || !lista.datos) return null;
  const lunes = lunesDe(hoyISO());
  const deEsta = (g) => g.creado_en && new Date(g.creado_en) >= new Date(`${lunes}T00:00:00`);
  const esta = lista.datos.filter(deEsta), pasada = lista.datos.filter((g) => !deEsta(g));
  const esLunes = new Date(`${hoyISO()}T12:00:00Z`).getUTCDay() === 1;
  const quitar = (g) => una(async () => { try { await c19.borrarGracias(g.id); aviso('Quitadas'); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  const nombre = (id) => personas[id]?.nombre || 'Alguien del equipo';
  const Fila = ({ g }) => (
    <li class={`c43-gr-item${g.para_mi ? ' c43-para-mi' : ''}`}>
      <span class="c43-gr-quien peq"><strong>{g.mia ? 'Tú' : nombre(g.de)}</strong> <span aria-hidden="true">→</span><span class="sr"> da las gracias a </span> <strong>{g.para_mi ? 'ti' : nombre(g.para)}</strong></span>
      <span class="c43-gr-txt">«{g.texto}»</span>
      {(g.mia || coach) && <button type="button" class="btn-texto mini peligro c43-gr-quitar" disabled={ocupado} onClick={() => quitar(g)}>Quitar</button>}
    </li>
  );
  const Grupo = ({ titulo, filas }) => filas.length > 0 && (
    <div class="pila-xs"><h3 class="mini c43-gr-sub">{titulo}</h3><ul class="c43-gr-lista">{filas.map((g) => <Fila key={g.id} g={g} />)}</ul></div>
  );
  const contenido = (
    <div class="pila-s c43-gracias">
      {!coach && <button type="button" class="btn btn-peq c43-gr-dar" onClick={() => setDar(true)}><span aria-hidden="true">🙏</span> Dar las gracias</button>}
      {!lista.datos.length && <p class="mini terciario">{coach ? 'Esta semana y la pasada, nadie ha dado las gracias todavía.' : '¿Alguien te ha echado una mano esta semana? Díselo delante de todos.'}</p>}
      {esLunes ? <><Grupo titulo="Las gracias de la semana pasada" filas={pasada} /><Grupo titulo="Esta semana" filas={esta} /></>
        : <><Grupo titulo="Esta semana" filas={esta} /><Grupo titulo="La semana pasada" filas={pasada} /></>}
      {dar && <HojaGracias personas={personas} alCerrar={() => setDar(false)} alDar={() => { setDar(false); setV((n) => n + 1); }} />}
    </div>
  );
  return coach ? (
    <section class="panel panel-pad pila-s" aria-labelledby="c43-gr-t"><h2 id="c43-gr-t" class="pr-t">🙏 Gracias</h2>{contenido}</section>
  ) : <PlegableEquipo id="gracias" titulo="Gracias" icono="estrella" cuenta=".c43-gr-item">{contenido}</PlegableEquipo>;
}

function HojaGracias({ personas, alCerrar, alDar }) {
  const { api, aviso } = useApp();
  const c19 = useComunidad1219();
  const yo = api.uid();
  const [para, setPara] = useState('');
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const opciones = Object.entries(personas).filter(([id]) => id !== yo).sort((a, b) => (b[1].coach ? 1 : 0) - (a[1].coach ? 1 : 0) || a[1].nombre.localeCompare(b[1].nombre));
  const t = texto.trim();
  const dar = (ev) => {
    ev.preventDefault();
    una(async () => { try { await c19.darGracias(para, t); aviso(`Gracias dadas: a ${personas[para]?.nombre || 'esa persona'} le llega un aviso`); alDar(); } catch (e) { aviso(e.message, 'error'); } });
  };
  return (
    <Hoja titulo="Dar las gracias" alCerrar={alCerrar}>
      <form class="pila" onSubmit={dar}>
        <LoboCom id="gracias" />
        <div class="campo"><label for="c43-gr-para">A quién</label>
          <select id="c43-gr-para" class="entrada" required value={para} onChange={(e) => setPara(e.currentTarget.value)}>
            <option value="">Elige a alguien</option>
            {opciones.map(([id, p]) => <option key={id} value={id}>{p.coach ? `${p.nombre} (coach)` : p.nombre}</option>)}
          </select></div>
        <div class="campo"><label for="c43-gr-txt">Por qué</label>
          <textarea id="c43-gr-txt" class="area" rows={3} maxLength={140} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Por ejemplo: por animarme a no saltarme la sesión del lunes" />
          <span class="mini terciario num">{140 - texto.length}</span></div>
        <p class="mini terciario">Lo ve el equipo, con tu nombre, esta semana y la siguiente. A quien se lo das le llega un aviso.</p>
        <button class="btn btn-primario" disabled={ocupado || !para || t.length < 3}>Dar las gracias</button>
      </form>
    </Hoja>
  );
}

// ------------------------------------------------------------------ El bingo del mes (en Retos)
export function BingoMes({ coach = false }) {
  const { api, aviso } = useApp();
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const datos = useCarga(() => (con143 ? c19.bingo() : Promise.resolve(null)), [con143]);
  const [contado, setContado] = useState(false);
  const [ocupado, una] = useUnaVez();
  const b = datos.datos;
  if (!con143 || !b) return null;
  const hechas = new Set(b.hechas || []);
  const { lineas, n, bingo } = lineasBingo(b.orden, b.hechas || []);
  const enLinea = new Set(lineas.flat());
  const mes = nombreMes(b.mes);
  const e = b.equipo || {};
  const contar = () => una(async () => {
    try { await api.publicarEnComunidad({ texto: `¡He completado el bingo de ${mes} del equipo! 🎉` }); setContado(true); aviso('Publicado en el equipo'); } catch (err) { aviso(err.message, 'error'); }
  });
  return (
    <section class={`c43-bingo${bingo ? ' c43-bingo-si' : ''}`} aria-labelledby="c43-bg-t">
      <div class="c43-bg-cab">
        <LoboCom id="bingo" peq alternativa={<span class="c43-bg-sello" aria-hidden="true">🎲</span>} />
        <div class="pila-xs">
          <h2 id="c43-bg-t" class="c43-bg-tit">Bingo de {mes}</h2>
          <span class="mini terciario">{coach ? 'Cada atleta tiene este cartón. Se marca solo con lo que hace; nadie apunta nada.' : 'Se marca solo con lo que haces. Tres en raya: línea; las nueve: bingo.'}</span>
        </div>
        {!coach && (bingo || n > 0) && <span class={`c43-bg-grito${bingo ? ' c43-grito-bingo' : ''}`} aria-live="polite">{bingo ? '¡Bingo!' : n === 1 ? '¡Línea!' : `¡${n} líneas!`}</span>}
      </div>
      <ol class="c43-bg-carton" aria-label={coach ? 'Las nueve casillas' : `Tu cartón: ${hechas.size} de 9`}>
        {b.orden.map((id, i) => {
          const c = BINGO_POR_ID[id] || { texto: id, icono: '·' };
          const h = !coach && hechas.has(id);
          return (
            <li key={id} class={`c43-bg-c${h ? ' c43-hecha' : ''}${h && enLinea.has(i) ? ' c43-en-linea' : ''}`}>
              <span class="c43-bg-ico" aria-hidden="true">{c.icono}</span>
              <span class="c43-bg-txt">{c.texto}</span>
              {h && <span class="c43-bg-marca" aria-hidden="true"><Icono n="hecho" /></span>}
              {!coach && <span class="sr">{h ? ': hecha' : ': por hacer'}</span>}
            </li>
          );
        })}
      </ol>
      <p class="mini terciario c43-bg-equipo">{e.personas ? `En el equipo, ${e.con_linea === 1 ? '1 persona tiene' : `${e.con_linea || 0} personas tienen`} línea y ${e.con_bingo === 1 ? '1 ha cantado' : `${e.con_bingo || 0} han cantado`} bingo.` : ''} Hasta el {fmtConDia(b.hasta)}.</p>
      {!coach && bingo && !contado && <button type="button" class="btn btn-peq btn-primario c43-bg-contar" disabled={ocupado} onClick={contar}>Contarlo en el muro</button>}
    </section>
  );
}

// ------------------------------------------------------------------ El pulso del equipo (el atleta contesta; el coach ve la media)
const CLAVE_PULSO = 'fbe-pulso-ahora-no:';
export function PulsoEquipo() {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const [v, setV] = useState(0);
  const datos = useCarga(() => (con143 ? c19.pulso() : Promise.resolve(null)), [con143, v]);
  const [oculto, setOculto] = useState(false);
  const [ocupado, una] = useUnaVez();
  const p = datos.datos;
  if (!con143 || !p?.activo || p.hecho || oculto) return null;
  let ahoraNo = false;
  try { ahoraNo = localStorage.getItem(CLAVE_PULSO + p.mes) === '1'; } catch { /* sin almacenamiento */ }
  if (ahoraNo) return null;
  const votar = (n) => una(async () => { try { await c19.votarPulso(n); aviso('Gracias: tu respuesta cuenta, sin tu nombre'); setV((x) => x + 1); } catch (e) { aviso(e.message, 'error'); } });
  const luego = () => { try { localStorage.setItem(CLAVE_PULSO + p.mes, '1'); } catch { /* sin almacenamiento */ } setOculto(true); };
  return (
    <section class="c43-pulso" aria-labelledby="c43-pu-t">
      <h2 id="c43-pu-t" class="c43-pu-q">{PULSO_PREGUNTA}</h2>
      <div class="c43-pu-notas" role="group" aria-label="Del 1 (nada a gusto) al 5 (muy a gusto)">
        {PULSO_NOTAS.map(([n, cara, t]) => (
          <button key={n} type="button" class="c43-pu-nota" disabled={ocupado} onClick={() => votar(n)} aria-label={`${n}: ${t}`}>
            <span class="c43-pu-cara" aria-hidden="true">{cara}</span><span class="mini c43-pu-et" aria-hidden="true">{t}</span>
          </button>
        ))}
      </div>
      <p class="mini terciario"><Icono n="privacidad" class="ieq-12" /> Es anónimo: tu coach solo ve la media del equipo, y solo cuando contestan al menos {PULSO_MINIMO}. Nunca quién ha contestado qué.</p>
      <button type="button" class="btn-texto mini c43-pu-luego" onClick={luego}>Ahora no</button>
    </section>
  );
}

function PulsoCoach({ activo }) {
  const c19 = useComunidad1219();
  const datos = useCarga(() => c19.pulso(), [activo]);
  const p = datos.datos;
  return (
    <div class="pila-s c43-pu-coach">
      {!activo && <p class="peq secundario">Apagado. Al encenderlo, a tus atletas les sale una vez al mes: «{PULSO_PREGUNTA}», del 1 al 5.</p>}
      {activo && p && (!p.meses.length ? <p class="peq secundario">Aún nadie ha contestado este mes.</p> : (
        <ul class="c43-pu-meses">
          {p.meses.map((m) => (
            <li key={m.mes} class="c43-pu-mes">
              <span class="c43-pu-mes-t"><strong>{nombreMes(m.mes)[0].toUpperCase()}{nombreMes(m.mes).slice(1)}</strong>{m.media != null && <span class="c43-pu-media num">{String(m.media).replace('.', ',')}<span class="mini"> de 5</span></span>}</span>
              <span class="mini terciario">{veces(m.n, 'respuesta', 'respuestas')}{m.media == null ? `: la media sale con ${PULSO_MINIMO} o más` : ''}</span>
              {m.reparto && (
                <span class="c43-pu-reparto" role="img" aria-label={PULSO_NOTAS.map(([n, , t], i) => `${t}: ${m.reparto[i]}`).join(', ')}>
                  {PULSO_NOTAS.map(([n, cara], i) => <span key={n} class={`c43-pu-seg c43-n${n}`} style={{ flexGrow: m.reparto[i] || 0 }} title={`${cara} ${m.reparto[i]}`} />)}
                </span>
              )}
            </li>
          ))}
        </ul>
      ))}
      <p class="mini terciario">Solo se guardan los recuentos de cada mes, no quién ha contestado qué.</p>
    </div>
  );
}

// ------------------------------------------------------------------ Las horas del equipo
function GraficaHoras({ horas }) {
  const max = Math.max(1, ...horas);
  return (
    <div class="c43-hr-graf" aria-hidden="true">
      {horas.map((n, h) => (
        <span key={h} class={`c43-hr-col${n === max ? ' c43-punta' : ''}`}>
          <span class="c43-hr-barra" style={{ '--h': n / max }} />
          {h % 6 === 0 && <span class="c43-hr-et num">{h}:00</span>}
        </span>
      ))}
    </div>
  );
}
export function HorasEquipo({ que = 'entreno', coach = false }) {
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const datos = useCarga(() => (con143 ? c19.horas(que) : Promise.resolve(null)), [con143, que]);
  const h = datos.datos;
  if (!con143 || !h) return null;
  const cuerpo = h.pocos ? <p class="peq secundario c43-hr-pocos">Hacen falta al menos 3 personas para enseñarlo.</p> : (
    <div class="pila-s">
      <GraficaHoras horas={h.horas} />
      <p class="peq c43-hr-texto">{textoHorasPunta(h.horas)} {textoDiaPunta(h.dias)}</p>
      {/* (la tabla dentro de un div.sr: una tabla no encoge a 1 px y desbordaba la página a 360-390 px) */}
      <div class="sr"><table><caption>{que === 'muro' ? 'Personas en el muro a cada hora' : 'Personas entrenando a cada hora'} (últimas 4 semanas)</caption>
        <tbody>{h.horas.map((n, i) => n > 0 && <tr key={i}><th scope="row">{i}:00</th><td>{n}</td></tr>)}</tbody></table></div>
    </div>
  );
  const nota = que === 'muro'
    ? 'Últimas 4 semanas, sin nombres: cuándo ven tus avisos, reaccionan o comentan. Si publicas un poco antes de esas horas, más gente lo verá al momento.'
    : 'Últimas 4 semanas, sin nombres: a qué hora registra series la gente del equipo, por si quieres coincidir. Quien no sale en el ranking no cuenta.';
  const contenido = <div class="pila-s c43-horas">{cuerpo}<p class="mini terciario">{nota}</p></div>;
  if (coach) return <section class="panel panel-pad pila-s" aria-labelledby={`c43-hr-${que}`}><h2 id={`c43-hr-${que}`} class="pr-t">{que === 'muro' ? '⏰ La mejor hora para publicar' : '⏰ Cuándo entrena el equipo'}</h2>{contenido}</section>;
  return <PlegableEquipo id="horas" titulo="Cuándo entrena el equipo" icono="reloj">{contenido}</PlegableEquipo>;
}

// ------------------------------------------------------------------ Lo del coach, en su Panel: rituales y pregunta del día, el pulso, las horas y las gracias
export function Panel143() {
  const con143 = useCon143();
  if (!con143) return null;
  return (
    <>
      <RitualesCoach />
      <HorasEquipo que="muro" coach />
      <HorasEquipo que="entreno" coach />
      <GraciasEquipo coach />
    </>
  );
}

function RitualesCoach() {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [v, setV] = useState(0);
  const datos = useCarga(() => c19.rituales(), [v]);
  const [editar, setEditar] = useState(null); // { dia, texto }
  const [todas, setTodas] = useState(false);
  const [ocupado, una] = useUnaVez();
  const r = datos.datos;
  if (!r) return null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setEditar(null); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  const interruptor = (id, k, t, sub) => (
    <label class="casilla c43-rt-casilla"><input id={id} type="checkbox" checked={!!r[k]} disabled={ocupado}
      onChange={(e) => { const on = e.currentTarget.checked; hacer(() => c19.ajustes143({ [k === 'pregunta_dia' ? 'preguntaDia' : k]: on }), null); }} />
      <span class="pila-xs"><span>{t}</span><span class="mini terciario">{sub}</span></span></label>
  );
  return (
    <>
      <section class="panel panel-pad pila-s c43-rituales" aria-labelledby="c43-rt-t">
        <h2 id="c43-rt-t" class="pr-t">❓ Rituales y pregunta del día</h2>
        {interruptor('c43-rt-rit', 'rituales', 'Rituales de la semana', 'El lunes, «¿Cuál es tu objetivo de esta semana?»; el viernes, «¿Cuál ha sido tu victoria de la semana?».')}
        {interruptor('c43-rt-pd', 'pregunta_dia', 'Pregunta del día los demás días', 'Una pregunta ligera de una lista, distinta cada día.')}
        <h3 class="mini c43-rt-sub">{todas ? 'Las próximas dos semanas' : 'Esta semana'}</h3>
        <ol class="c43-rt-dias">
          {(todas ? r.dias : r.dias.slice(0, 7)).map((d) => (
            <li key={d.dia} class={`c43-rt-dia${d.tipo ? ` t-${d.tipo}` : ' vacio'}`}>
              <span class="mini c43-rt-fecha">{fmtConDia(d.dia)}</span>
              {editar?.dia === d.dia ? (
                <form class="c43-rt-form" onSubmit={(ev) => { ev.preventDefault(); hacer(() => c19.ponerPregunta(d.dia, editar.texto), editar.texto.trim() ? 'Pregunta puesta para ese día' : null); }}>
                  <label class="sr" for={`c43-rt-${d.dia}`}>Tu pregunta para el {fmtConDia(d.dia)}</label>
                  <input id={`c43-rt-${d.dia}`} class="entrada entrada-peq" maxLength={140} autoFocus value={editar.texto} onInput={(e) => setEditar({ dia: d.dia, texto: e.currentTarget.value })} placeholder="¿…?" />
                  <span class="fila-envolver">
                    <button type="button" class="btn btn-peq plano" onClick={() => setEditar(null)}>Cancelar</button>
                    <button class="btn btn-peq btn-primario" disabled={ocupado || editar.texto.trim().length < 5}>Poner</button>
                  </span>
                </form>
              ) : (
                <>
                  <span class="peq c43-rt-q">{d.pregunta || <span class="terciario">Sin pregunta</span>}{d.tipo === 'coach' && <span class="chip chip-mini c43-rt-tuya">La tuya</span>}</span>
                  <span class="c43-rt-acc">
                    <button type="button" class="btn btn-icono plano" aria-label={`${d.tipo === 'coach' ? 'Cambiar tu pregunta' : 'Poner tu pregunta'} del ${fmtConDia(d.dia)}`} onClick={() => setEditar({ dia: d.dia, texto: d.tipo === 'coach' ? d.pregunta : '' })}><Icono n="editar" /></button>
                    {d.tipo === 'coach' && <button type="button" class="btn btn-icono plano peligro" aria-label={`Quitar la mía del ${fmtConDia(d.dia)}`} disabled={ocupado} onClick={() => hacer(() => c19.ponerPregunta(d.dia, ''), 'Quitada: vuelve la de siempre')}><Icono n="cerrar" /></button>}
                  </span>
                </>
              )}
            </li>
          ))}
        </ol>
        <button type="button" class="btn-texto mini c43-rt-mas" aria-expanded={todas ? 'true' : 'false'} onClick={() => setTodas(!todas)}>{todas ? 'Ver solo esta semana' : 'Ver las dos semanas'}</button>
        <p class="mini terciario">Las respuestas son de una línea y solo se ven ese día. Las ves todas y puedes quitar la que no deba estar.</p>
      </section>
      <section class="panel panel-pad pila-s" aria-labelledby="c43-pu-ct">
        <h2 id="c43-pu-ct" class="pr-t">💜 El pulso del equipo</h2>
        {interruptor('c43-rt-pu', 'pulso', 'Preguntarlo cada mes', 'Anónimo, del 1 al 5. La media sale con 3 respuestas o más.')}
        <PulsoCoach activo={r.pulso} />
      </section>
    </>
  );
}

// ------------------------------------------------------------------ Publicar para un grupo (el coach, en el compositor) y su chip
export function SelectorGrupo({ valor, alCambiar }) {
  const c19 = useComunidad1219();
  const con143 = useCon143();
  const g = useCarga(() => (con143 ? c19.grupos() : Promise.resolve(null)), [con143]).datos;
  if (!con143) return null;
  return (
    <span class="c43-grupo-elegir">
      <label for="c43-grupo" class="mini">Para</label>
      <select id="c43-grupo" class="entrada entrada-peq" value={valor || ''} onChange={(e) => alCambiar(e.currentTarget.value || null)}>
        <option value="">Todo el equipo</option>
        {GRUPOS.map(([k, t]) => <option key={k} value={k}>{g ? `${t} (${g[k] ?? 0})` : t}</option>)}
      </select>
    </span>
  );
}
export function ChipGrupo({ grupo }) {
  if (!grupo) return null;
  return <span class="chip chip-mini c43-chip-grupo"><Icono n="equipo" class="ieq-12" />{textoParaGrupo(grupo)}</span>;
}
export const AYUDA_GRUPO = 'Solo lo ven ellos (y les llega el aviso a ellos). Los demás, no.';
