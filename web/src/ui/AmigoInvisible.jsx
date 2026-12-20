// (142, 19/12/2026) El amigo invisible de ánimos, en Equipo: el coach lo organiza (una semana); quien quiere se apunta hasta el día
// antes; el primer día la base sortea a quién anima cada uno; durante la semana, cada uno manda a quien le ha tocado ánimos de una
// lista (hasta 3 al día), que le llegan sin su nombre; al terminar, se descubre. El coach solo ve recuentos. Sin la 142, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono } from './comunes.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { fmtConDia, hoyISO, sumarDias } from '../logica/fechas.js';
import { amigoInvisibleVisible, FRASES_AMIGO, MIN_PERSONAS_AMIGO, proximoLunes, empiezaValido, quedanHoy, textoSemanaAmigo } from '../logica/amigo-invisible.js';

export function useCon142() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con142().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}

const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
const animos = (n) => `${n} ${n === 1 ? 'ánimo' : 'ánimos'}`;

// (20/12/2026) Oculto hasta el año que viene (AMIGO_INVISIBLE_VISIBLE en logica/amigo-invisible.js): sin pedir nada a la base
export function AmigoInvisible(props) {
  return amigoInvisibleVisible() ? <AmigoInvisibleDentro {...props} /> : null;
}

function AmigoInvisibleDentro({ coach = false }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con142 = useCon142();
  const [v, setV] = useState(0);
  const datos = useCarga(() => (con142 ? c19.amigo() : Promise.resolve(null)), [con142, v]);
  const [ocupado, una] = useUnaVez();
  if (!con142 || (datos.cargando && datos.datos == null)) return null;
  const a = datos.datos;
  const otra = () => setV((n) => n + 1);
  const hacer = (fn, texto) => una(async () => { try { await fn(); if (texto) aviso(texto); otra(); } catch (e) { aviso(e.message, 'error'); } });
  if (coach) return <AmigoCoach a={a} ocupado={ocupado} hacer={hacer} c19={c19} />;
  if (!a) return null;
  // Lo cancelado solo se le dice a quien se había apuntado
  if (a.estado === 'cancelada' && !a.yo_apuntado) return null;
  const semana = textoSemanaAmigo(a.empieza, a.acaba, fmtConDia);
  return (
    <section class={`c42-amigo c42-${a.estado}`} aria-labelledby="c42-t">
      <div class="c42-cab">
        <span class="c42-sello" aria-hidden="true">🎁</span>
        <h2 id="c42-t" class="c42-tit">Amigo invisible de ánimos</h2>
      </div>
      {a.estado === 'apuntarse' && (
        <div class="pila-s">
          <p class="peq">{`${semana[0].toUpperCase()}${semana.slice(1)}`}, a cada uno le toca alguien del equipo en secreto: le mandas ánimos durante la semana y al final se descubre quién era quién.</p>
          <p class="mini terciario">Te puedes apuntar hasta el {fmtConDia(sumarDias(a.empieza, -1))}. {a.apuntados === 1 ? '1 persona apuntada.' : `${personas(a.apuntados)} apuntadas.`}</p>
          {a.yo_apuntado ? (
            <div class="fila-envolver c42-acc">
              <span class="chip ok"><Icono n="hecho" /> Te has apuntado</span>
              <button type="button" class="btn btn-peq plano" disabled={ocupado} onClick={() => hacer(() => c19.amigoApuntarme(a.id, false), 'Ya no estás apuntado')}>Borrarme</button>
            </div>
          ) : (
            <button type="button" class="btn btn-peq c42-acc" disabled={ocupado} onClick={() => hacer(() => c19.amigoApuntarme(a.id, true), 'Apuntado al amigo invisible 🎁')}>Me apunto</button>
          )}
        </div>
      )}
      {a.estado === 'en_marcha' && !a.a_quien && <p class="peq">El amigo invisible está en marcha: {personas(a.participantes)} se animan en secreto hasta el {fmtConDia(a.acaba)}.</p>}
      {a.estado === 'en_marcha' && a.a_quien && <EnMarcha a={a} ocupado={ocupado} hacer={hacer} c19={c19} />}
      {a.estado === 'terminada' && (
        <div class="pila-s">
          {a.era && <p class="c42-era">Tu amigo invisible era <b>{a.era.nombre}</b></p>}
          {a.a_quien && <p class="peq">Tú animabas a {a.a_quien.nombre}{a.a_quien.nombre.endsWith('.') ? '' : '.'}</p>}
          <p class="mini terciario">{a.era || a.a_quien ? `Entre todos, ${animos(a.total_animos)}.` : `El amigo invisible ha terminado: entre todos, ${animos(a.total_animos)}.`}</p>
          {a.recibidos.length > 0 && <Recibidos a={a} titulo={`Lo que te mandó ${a.era ? a.era.nombre : 'tu amigo invisible'}`} />}
        </div>
      )}
      {a.estado === 'cancelada' && <p class="peq">{a.motivo === 'pocos' ? `Esta vez no ha salido: hacían falta al menos ${MIN_PERSONAS_AMIGO} personas.` : 'Tu coach ha cancelado el amigo invisible.'}</p>}
    </section>
  );
}

function EnMarcha({ a, ocupado, hacer, c19 }) {
  const quedan = quedanHoy(a);
  return (
    <div class="pila-s">
      <p class="c42-toca">Te ha tocado animar a <b>{a.a_quien.nombre}</b></p>
      <p class="mini terciario">Hasta el {fmtConDia(a.acaba)}. Mándale ánimos (hasta 3 al día): le llegan sin tu nombre.</p>
      <div class="c42-frases" role="group" aria-label={`Ánimos para ${a.a_quien.nombre}`}>
        {FRASES_AMIGO.map((f, i) => (
          <button key={i} type="button" class="c42-frase" disabled={ocupado || quedan === 0} onClick={() => hacer(() => c19.amigoAnimar(i), 'Ánimo mandado en secreto 🎁')}>{f}</button>
        ))}
      </div>
      <p class="mini terciario" aria-live="polite">{a.mandados ? `Le has mandado ${animos(a.mandados)}.` : 'Aún no le has mandado ninguno.'}{quedan === 0 ? ' Hoy ya no quedan: mañana, más.' : ''}</p>
      {a.recibidos.length ? <Recibidos a={a} titulo="Lo que te ha mandado tu amigo invisible" /> : <p class="mini terciario">Aún no te ha llegado nada de tu amigo invisible.</p>}
    </div>
  );
}

function Recibidos({ a, titulo }) {
  return (
    <div class="c42-rec pila-xs">
      <h3 class="c42-rec-t">{titulo}</h3>
      <ul class="c42-rec-l">
        {a.recibidos.map((r, i) => <li key={i}><span>{FRASES_AMIGO[r.frase]}</span> <span class="mini terciario">{fmtConDia(String(r.en).slice(0, 10))}</span></li>)}
      </ul>
    </div>
  );
}

function AmigoCoach({ a, ocupado, hacer, c19 }) {
  const hoy = hoyISO();
  const [dia, setDia] = useState(() => proximoLunes(hoy));
  const [cancelar, setCancelar] = useState(false);
  const puedeOtro = !a || a.estado === 'terminada' || a.estado === 'cancelada';
  return (
    <section class="c42-amigo c42-coach" aria-labelledby="c42-tc">
      <div class="c42-cab">
        <span class="c42-sello" aria-hidden="true">🎁</span>
        <h2 id="c42-tc" class="c42-tit">Amigo invisible de ánimos</h2>
      </div>
      {a && a.estado === 'apuntarse' && <p class="peq">{`${textoSemanaAmigo(a.empieza, a.acaba, fmtConDia)[0].toUpperCase()}${textoSemanaAmigo(a.empieza, a.acaba, fmtConDia).slice(1)}`}. Se apuntan hasta el {fmtConDia(sumarDias(a.empieza, -1))}: {a.apuntados === 1 ? 'va 1 persona' : `van ${personas(a.apuntados)}`}.</p>}
      {a && a.estado === 'en_marcha' && <p class="peq">En marcha hasta el {fmtConDia(a.acaba)}: {personas(a.participantes)} y {animos(a.total_animos)} hasta ahora.</p>}
      {a && a.estado === 'terminada' && <p class="peq">Terminado el {fmtConDia(a.acaba)}: {personas(a.participantes)} y {animos(a.total_animos)}.</p>}
      {a && a.estado === 'cancelada' && <p class="peq">{a.motivo === 'pocos' ? `No salió: hacían falta al menos ${MIN_PERSONAS_AMIGO} personas.` : 'Lo cancelaste.'}</p>}
      {a && (a.estado === 'apuntarse' || a.estado === 'en_marcha') && (!cancelar ? (
        <button type="button" class="btn btn-peq plano btn-peligro c42-acc" onClick={() => setCancelar(true)}>Cancelarlo</button>
      ) : (
        <div class="nota pila-s" role="group" aria-label="Cancelar el amigo invisible">
          <span class="peq">¿Cancelarlo? A quien se haya apuntado le llega un aviso.</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq" onClick={() => setCancelar(false)}>No</button>
            <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => { setCancelar(false); hacer(() => c19.amigoCancelar(a.id), 'Amigo invisible cancelado'); }}>Sí, cancelarlo</button>
          </span>
        </div>
      ))}
      {puedeOtro && (
        <form class="pila-s" onSubmit={(e) => { e.preventDefault(); if (empiezaValido(hoy, dia)) hacer(() => c19.amigoOrganizar(dia), 'Amigo invisible organizado: tus atletas ya se pueden apuntar'); }}>
          <p class="peq secundario">Una semana en la que cada atleta anima en secreto a otro del equipo. Se apuntan hasta el día antes; tú solo verás cuántos se apuntan y cuántos ánimos hay, nunca quién anima a quién.</p>
          <div class="campo"><label for="c42-dia">Empieza el</label>
            <input id="c42-dia" class="entrada" type="date" min={sumarDias(hoy, 1)} max={sumarDias(hoy, 30)} value={dia} onInput={(e) => setDia(e.currentTarget.value)} /></div>
          <button type="submit" class="btn btn-peq c42-acc" disabled={ocupado || !empiezaValido(hoy, dia)}>{a ? 'Organizar otro' : 'Organizarlo'}</button>
        </form>
      )}
    </section>
  );
}
