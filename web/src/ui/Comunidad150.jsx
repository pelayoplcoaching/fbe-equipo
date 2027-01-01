// (150, 20/12/2026) La comunidad, tanda B2 (octava parte): la pareja del mes (plegable en Equipo; el coach, en su Panel, solo
// cuántos) y la cápsula del tiempo (en enero y febrero se escribe; el 1 de diciembre se abre). Sin la 150, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { estadoPareja, textoParejasCoach, vistaCapsula, capsulaValida, MAX_CAPSULA } from '../logica/comunidad-150.js';

export function useCon150() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con150().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}

// ---------- 1. La pareja del mes ----------
export function ParejaMes({ cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con150 = useCon150();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con150 ? c19.pareja() : Promise.resolve(null)), [con150, v, cambios]);
  const [ocupado, una] = useUnaVez();
  const p = d.datos;
  if (!con150 || !p || p.coach) return null;
  const e = estadoPareja(p);
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setV((n) => n + 1); } catch (err) { aviso(err.message, 'error'); } });
  return (
    <PlegableEquipo id="pareja" titulo="La pareja del mes" icono="equipo" abiertaDeEntrada={!!p.pareja && !p.saludada}>
      <LoboCom id="pareja-mes" apartado />
      <div class={p.pareja ? 'c50-pareja c50-con' : 'c50-pareja'}>
        {p.pareja && <span class="c50-cara" aria-hidden="true">{p.pareja.nombre.split(' ').map((x) => x[0]).join('').slice(0, 2)}</span>}
        <span class="pila-xs c50-texto">
          <strong class="c50-t">{p.pareja ? p.pareja.nombre : e.titulo}</strong>
          {p.pareja && <span class="mini c50-k">{e.titulo}</span>}
          <span class="peq secundario">{e.texto}</span>
        </span>
      </div>
      <div class="fila c50-botones">
        {p.pareja && (p.saludada
          ? <span class="chip c50-saludada"><Icono n="hecho" /> Saludada</span>
          : <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => hacer(() => c19.saludarPareja(), `Saludo mandado a ${p.pareja.nombre} 👋`)}>Saludar 👋</button>)}
        {p.apuntado
          ? <button type="button" class="btn-texto c50-borrarme" disabled={ocupado} onClick={() => hacer(() => c19.apuntarmePareja(false), 'Ya no estás apuntado a la pareja del mes')}>Borrarme</button>
          : <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => hacer(() => c19.apuntarmePareja(true), 'Apuntado: tu pareja sale al empezar el mes')}>Me apunto</button>}
      </div>
      <p class="mini terciario">Solo vosotros dos sabéis quién es vuestra pareja; tu coach solo ve cuántos os apuntáis.</p>
    </PlegableEquipo>
  );
}
// El coach, en su Panel: cuántos
export function ParejaCoach() {
  const c19 = useComunidad1219();
  const con150 = useCon150();
  const d = useCarga(() => (con150 ? c19.pareja() : Promise.resolve(null)), [con150]);
  if (!con150 || !d.datos?.coach) return null;
  return (
    <section class="panel panel-pad pila-xs c50-coach" aria-labelledby="c50-coach-t">
      <h3 id="c50-coach-t" class="c50-coach-t">👋 La pareja del mes</h3>
      <p class="peq">{textoParejasCoach(d.datos)}</p>
      <p class="mini terciario">Las parejas salen al azar al empezar cada mes, entre quienes se apuntan. No ves quién va con quién.</p>
    </section>
  );
}

// ---------- 2. La cápsula del tiempo ----------
// donde: 'arriba' (escribirla y, en diciembre, abierta) o 'filas' (cerrada, plegada con lo demás)
export function CapsulaTiempo({ donde = 'arriba' }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con150 = useCon150();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con150 ? c19.capsula() : Promise.resolve(null)), [con150, v]);
  const [texto, setTexto] = useState(null);
  const [ocupado, una] = useUnaVez();
  const c = d.datos;
  const vista = vistaCapsula(c);
  if (!con150 || !vista || (donde === 'filas') !== (vista === 'cerrada')) return null;
  if (vista === 'cerrada') {
    return (
      <PlegableEquipo id="capsula" titulo="Tu cápsula del tiempo" icono="candado">
        <p class="peq secundario">La escribiste para el diciembre de {c.anio}. Se abre el 1 de diciembre: hasta entonces, cerrada.</p>
      </PlegableEquipo>
    );
  }
  if (vista === 'abierta') {
    return (
      <section class="c50-capsula c50-abierta" aria-labelledby="c50-cap-t">
        <LoboCom id="capsula-abierta" />
        <span class="mini c50-k">Tu cápsula del tiempo se ha abierto</span>
        <strong id="c50-cap-t" class="c50-t">Lo que te escribiste a principios de año</strong>
        <p class="c50-carta">{c.texto}</p>
      </section>
    );
  }
  const valor = texto ?? c.texto ?? '';
  const guardar = (e) => {
    e.preventDefault();
    if (!capsulaValida(valor)) { aviso(`Tu mensaje, entre 3 y ${MAX_CAPSULA.toLocaleString('es-ES')} letras`, 'error'); return; }
    una(async () => { try { await c19.ponerCapsula(valor); aviso('Cápsula guardada: se abre el 1 de diciembre'); setTexto(null); setV((n) => n + 1); } catch (err) { aviso(err.message, 'error'); } });
  };
  return (
    <section class="c50-capsula" aria-labelledby="c50-cap-t">
      <LoboCom id="capsula" />
      <span class="mini c50-k">Cápsula del tiempo</span>
      <strong id="c50-cap-t" class="c50-t">Escribe a tu yo de diciembre</strong>
      <p class="peq secundario">Qué quieres haber conseguido, cómo estás ahora, lo que sea. Se abre el 1 de diciembre y solo lo lees tú (tampoco tu coach).</p>
      <form class="pila-s" onSubmit={guardar}>
        <label class="sr" for="c50-texto">Tu mensaje</label>
        <textarea id="c50-texto" class="area" rows={4} maxLength={MAX_CAPSULA} value={valor} placeholder="Hola, yo de diciembre: ¿has hecho ya tu primera dominada?" onInput={(e) => setTexto(e.currentTarget.value)} />
        {c.hay && <span class="mini terciario">Guardada. La puedes cambiar hasta el 28 de febrero.</span>}
        <button class="btn btn-peq btn-primario c50-guardar" disabled={ocupado || (c.hay && valor.trim() === String(c.texto || '').trim())}>{c.hay ? 'Guardar los cambios' : 'Guardar la cápsula'}</button>
      </form>
    </section>
  );
}
