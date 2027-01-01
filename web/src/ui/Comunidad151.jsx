// (151, 20/12/2026) La comunidad, tanda B2 (novena parte): «Entrenamos a la vez». En Equipo, un plegable con los de hoy:
// abrir uno («Entreno hoy a las…»), sumarse y, mientras está en marcha, cuántas series lleva cada uno (solo cuántas) y
// chocar la mano. El coach, en su Panel, los ve y puede quitarlos. En la sesión, una tira aparte (ui/JuntosSesion151.jsx).
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { horaCorta, tituloJuntos, textoMiembros, companeros, completo, instanteHoy, horaPropuesta } from '../logica/comunidad-151.js';

export function useCon151() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con151().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}

export function EntrenamosALaVez({ coach = false, cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con151 = useCon151();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con151 ? c19.juntos() : Promise.resolve([])), [con151, v, cambios]);
  const [abrir, setAbrir] = useState(false);
  const [hora, setHora] = useState('');
  const [ocupado, una] = useUnaVez();
  const lista = d.datos || [];
  const enMarcha = lista.some((j) => j.en_marcha);
  // (mientras alguno está en marcha, las series se ponen al día cada minuto)
  useEffect(() => {
    if (!enMarcha) return undefined;
    const t = setInterval(() => setV((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, [enMarcha]);
  if (!con151 || (coach && !lista.length)) return null;
  const mio = lista.find((j) => j.mio);
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setV((n) => n + 1); } catch (err) { aviso(err.message, 'error'); } });
  const empezar = () => { setHora(horaPropuesta()); setAbrir(true); };
  const abrirlo = (e) => {
    e.preventDefault();
    const iso = instanteHoy(hora);
    if (!iso) { aviso('Una hora de ahora a dentro de doce horas', 'error'); return; }
    hacer(async () => { await c19.crearJuntos(iso); setAbrir(false); }, `Listo: el equipo ya ve que entrenas a las ${horaCorta(iso)}`);
  };
  const filas = (
    <>
      {lista.length > 0
        ? <ul class="c51-lista">{lista.map((j) => <FilaJuntos key={j.id} j={j} coach={coach} ocupado={ocupado} hacer={hacer} c19={c19} />)}</ul>
        : <p class="mini terciario c51-vacio">Hoy nadie ha dicho aún a qué hora entrena.</p>}
    </>
  );
  if (coach) {
    return (
      <section class="panel panel-pad pila-xs c51-coach" aria-labelledby="c51-coach-t">
        <h3 id="c51-coach-t" class="c51-coach-t">⏱️ Entrenan a la vez hoy</h3>
        {filas}
        <p class="mini terciario">Solo se ve cuántas series lleva cada uno mientras dura (de un cuarto de hora antes a tres horas después). Se borran a los dos días.</p>
      </section>
    );
  }
  return (
    <PlegableEquipo id="a-la-vez" titulo="Entrenamos a la vez" icono="reloj" abiertaDeEntrada={lista.some((j) => j.en_marcha && j.dentro)}>
      <LoboCom id="a-la-vez" apartado />
      <p class="peq secundario">Di a qué hora entrenas hoy y quien quiera se suma. Mientras dura, cada uno ve cuántas series lleva el otro (solo cuántas, nunca los kilos) y os podéis chocar la mano entre series.</p>
      {filas}
      {!mio && (abrir
        ? (
          <form class="fila c51-form" onSubmit={abrirlo}>
            <label class="fila c51-label">
              <span class="peq">Entreno hoy a las</span>
              <input type="time" class="c51-hora-in" value={hora} required onInput={(e) => setHora(e.currentTarget.value)} />
            </label>
            <button type="submit" class="btn btn-peq btn-primario" disabled={ocupado}>Abrirlo</button>
            <button type="button" class="btn-texto" onClick={() => setAbrir(false)}>Cancelar</button>
          </form>
        )
        : <button type="button" class="btn btn-peq c51-abrir" onClick={empezar}>Entreno hoy a las…</button>)}
    </PlegableEquipo>
  );
}

function FilaJuntos({ j, coach, ocupado, hacer, c19 }) {
  const gente = j.en_marcha && (j.dentro || coach) ? companeros(j) : [];
  return (
    <li class={j.en_marcha ? 'c51-fila c51-marcha' : 'c51-fila'}>
      <span class="c51-hora" aria-hidden="true">{horaCorta(j.empieza_en)}</span>
      <span class="pila-xs c51-texto">
        <strong class="c51-t">{tituloJuntos(j)}</strong>
        {j.en_marcha && <span class="chip c51-chip">En marcha</span>}
        <span class="peq secundario">{textoMiembros(j)}</span>
        {gente.length > 0 && (
          <ul class="c51-gente">
            {gente.map((m) => (
              <li key={m.perfil_id} class="c51-persona">
                <span class="peq c51-series">{m.texto}</span>
                {!coach && <button type="button" class="c51-mano" disabled={ocupado} aria-label={`Chocar la mano a ${m.nombre}`} onClick={() => hacer(() => c19.chocar(j.id, m.perfil_id), `Mano chocada con ${m.nombre} 👋`)}>👋</button>}
              </li>
            ))}
          </ul>
        )}
      </span>
      <span class="c51-botones">
        {coach || j.mio
          ? <button type="button" class="btn-texto c51-quitar" disabled={ocupado} onClick={() => hacer(() => c19.quitarJuntos(j.id), 'Quitado')}>Quitar</button>
          : j.dentro
            ? <button type="button" class="btn-texto c51-quitar" disabled={ocupado} onClick={() => hacer(() => c19.unirmeJuntos(j.id, false), 'Ya no vas')}>Ya no voy</button>
            : <button type="button" class="btn btn-peq btn-primario" disabled={ocupado || completo(j)} onClick={() => hacer(() => c19.unirmeJuntos(j.id, true), `Te has sumado: a las ${horaCorta(j.empieza_en)}`)}>{completo(j) ? 'Completo' : 'Me sumo'}</button>}
      </span>
    </li>
  );
}
