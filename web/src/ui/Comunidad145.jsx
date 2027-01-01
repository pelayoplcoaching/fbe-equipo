// (145, 20/12/2026) La comunidad, tanda B2 (tercera parte): en el formulario del reto, los retos de un protocolo y de vídeos
// de técnica; en cada reto, los mensajes por el camino; y, en Retos, los clubes de hitos. Cada pieza pregunta primero si la
// base tiene la 145; sin ella, no sale nada (y el formulario no ofrece lo nuevo).
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PROTOCOLOS_RETO, nombreProtocolo, PUNTOS_MENSAJE, textoPunto, textoCerrado, mensajesDe, MAX_MENSAJE,
  TIPOS_CLUB, META_CLUB, MAX_CLUBES, PLANTILLAS_CLUB, cifraClub, comoSeEntra, faltaClub, nombresClub, textoMiembrosClub } from '../logica/comunidad-145.js';

export function useCon145() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con145().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}
// Los mensajes de todos los retos (una sola vez para la pestaña Retos)
export function useMensajesRetos(dep = 0) {
  const c19 = useComunidad1219();
  const con145 = useCon145();
  const r = useCarga(() => (con145 ? c19.mensajesRetos() : Promise.resolve([])), [con145, dep]);
  return { lista: r.datos || [], recargar: () => r.recargar(true) };
}

// ------------------------------------------------------------------ En el formulario del reto: qué protocolo
export function ProtocoloReto({ valor, alCambiar }) {
  return (
    <div class="campo">
      <label for="reto-protocolo">Qué protocolo</label>
      <select id="reto-protocolo" class="entrada" value={valor || PROTOCOLOS_RETO[0]} onChange={(e) => alCambiar(e.currentTarget.value)}>
        {PROTOCOLOS_RETO.map((id) => <option key={id} value={id}>{nombreProtocolo(id)}</option>)}
      </select>
      <span class="ayuda">Cuenta los días que cada uno lo marca en Protocolos (lo tiene que tener activado). Solo los que se pueden compartir: nada de alimentación, sueño ni estrés.</span>
    </div>
  );
}

// ------------------------------------------------------------------ En cada reto: los mensajes por el camino
export function MensajesReto({ r, lista, coach = false, alCambiar }) {
  const [editar, setEditar] = useState(false);
  const mios = mensajesDe(lista, r.id);
  if (!coach && !mios.length) return null;
  return (
    <div class="c45-msj pila-xs">
      {mios.length > 0 && (
        <ol class="lista c45-msj-lista" aria-label="Mensajes por el camino">
          {mios.map((m) => {
            const visto = coach || m.abierto;
            return (
              <li key={m.porcentaje} class={`c45-msj-m${visto ? '' : ' c45-cerrado'}`}>
                <span class="c45-msj-punto num" aria-hidden="true">{m.porcentaje} %</span>
                {visto
                  ? <span class="pila-xs"><span class="mini terciario">{coach ? textoPunto(m.porcentaje) : `${textoPunto(m.porcentaje)}, tu coach te dice`}</span><span class="peq c45-msj-texto">{m.texto}</span></span>
                  : <span class="peq secundario"><Icono n="candado" class="ieq-16" /> {textoCerrado(m.porcentaje)}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {coach && <button type="button" class="btn btn-peq c45-msj-btn" onClick={() => setEditar(true)}><Icono n="mensaje" /> {mios.length ? 'Cambiar los mensajes por el camino' : 'Mensajes por el camino'}</button>}
      {editar && <HojaMensajes r={r} mios={mios} alCerrar={() => setEditar(false)} alGuardar={() => { setEditar(false); alCambiar?.(); }} />}
    </div>
  );
}

function HojaMensajes({ r, mios, alCerrar, alGuardar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [t, setT] = useState(() => Object.fromEntries(PUNTOS_MENSAJE.map((p) => [p, mios.find((m) => m.porcentaje === p)?.texto || ''])));
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        for (const p of PUNTOS_MENSAJE) {
          const antes = mios.find((m) => m.porcentaje === p)?.texto || '';
          if (t[p].trim() !== antes) await c19.ponerMensajeReto(r.id, p, t[p]);
        }
        aviso('Mensajes guardados');
        alGuardar();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  const quien = r.modo === 'equipo' ? 'Cuando el equipo llegue a ese punto, lo verá todo el equipo.' : r.modo === 'equipos' ? 'Cada uno lo verá cuando su equipo llegue a ese punto.' : 'Cada uno lo verá cuando llegue a ese punto con lo suyo.';
  return (
    <Hoja titulo="Mensajes por el camino" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <LoboCom id="mensaje-camino" />
        <p class="peq secundario">{`Hasta tres mensajes para «${r.titulo}». ${quien} Antes, solo verán que hay un mensaje esperando.`}</p>
        {PUNTOS_MENSAJE.map((p) => (
          <div class="campo" key={p}>
            <label for={`c45-msj-${p}`}>{textoPunto(p)} ({p} %)</label>
            <textarea id={`c45-msj-${p}`} class="area" maxLength={MAX_MENSAJE} value={t[p]} onInput={(e) => setT({ ...t, [p]: e.currentTarget.value })}
              placeholder={p === 25 ? 'Por ejemplo: ¡Ya habéis arrancado! Lo difícil es empezar.' : p === 50 ? 'Por ejemplo: Mitad del camino. Seguid así.' : 'Por ejemplo: Ya se ve la meta.'} />
          </div>
        ))}
        <span class="ayuda">Déjalo vacío para quitarlo.</span>
        <button class="btn btn-primario" disabled={ocupado}>Guardar los mensajes</button>
      </form>
    </Hoja>
  );
}

// ------------------------------------------------------------------ Clubes de hitos (en Retos)
export function ClubesEquipo({ coach = false, cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con145 = useCon145();
  const [v, setV] = useState(0);
  const datos = useCarga(() => (con145 ? c19.clubes() : Promise.resolve([])), [con145, v, cambios]);
  const [nuevo, setNuevo] = useState(false);
  const [ver, setVer] = useState(null); // club abierto (la lista entera)
  const [ocupado, una] = useUnaVez();
  if (!con145) return null;
  const lista = datos.datos || [];
  if (!coach && !lista.length) return null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  return (
    <section class="c45-clubes pila-s" aria-labelledby="c45-clubes-t">
      <div class="separa">
        <h2 id="c45-clubes-t" class="c45-t"><span aria-hidden="true">🏅</span> Clubes</h2>
        {coach && lista.length < MAX_CLUBES && <button type="button" class="btn btn-peq" onClick={() => setNuevo(true)}><Icono n="mas" /> Nuevo club</button>}
      </div>
      <p class="mini terciario">{coach ? 'Hitos del equipo. Los de sesiones, semanas o tiempo se llenan solos; en los propios, cada uno dice si lo ha conseguido.' : 'Hitos del equipo: algunos se llenan solos y en otros entras tú cuando lo consigues.'}</p>
      {!lista.length ? <p class="peq secundario c45-vacio">Crea el primero: «Primera dominada», «100 sesiones», «Un año en el equipo»…</p> : (
        <ul class="lista c45-lista">
          {lista.map((c) => (
            <li key={c.id} class={`c45-club${c.mio ? ' c45-mio' : ''}`}>
              <div class="separa c45-club-cab">
                <span class="pila-xs">
                  <strong class="c45-club-t">{c.titulo}</strong>
                  <span class="mini terciario">{comoSeEntra(c)}</span>
                </span>
                <span class="chip c45-n">{textoMiembrosClub(c.n)}</span>
              </div>
              {c.n > 0 && <button type="button" class="c45-nombres peq" onClick={() => setVer(c)}>{nombresClub(c.personas)}<span class="sr">: ver la lista de «{c.titulo}»</span></button>}
              {!coach && c.tipo !== 'propio' && faltaClub(c) && <span class={`mini ${c.mio ? 'c45-dentro' : 'secundario'}`}>{c.mio && <Icono n="hecho" class="ieq-16" />} {faltaClub(c)}</span>}
              <div class="fila c45-acciones">
                {!coach && c.tipo === 'propio' && (c.mio
                  ? <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => hacer(() => c19.salirClub(c.id), `Has salido de «${c.titulo}»`)}>Salir del club</button>
                  : <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => hacer(() => c19.entrarClub(c.id), `¡Bienvenido a «${c.titulo}»!`)}>Lo he conseguido</button>)}
                {coach && <BorrarClub c={c} alBorrar={() => hacer(() => c19.borrarClub(c.id), 'Club borrado')} ocupado={ocupado} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {nuevo && <HojaClub alCerrar={() => setNuevo(false)} alGuardar={() => { setNuevo(false); setV((n) => n + 1); }} />}
      {ver && <HojaMiembrosClub c={ver} coach={coach} alCerrar={() => setVer(null)} alSacar={(pid, nombre) => { const c = ver; setVer(null); hacer(() => c19.salirClub(c.id, pid), `${nombre} ya no está en «${c.titulo}»`); }} />}
    </section>
  );
}

function BorrarClub({ c, alBorrar, ocupado }) {
  const [seguro, setSeguro] = useState(false);
  if (!seguro) return <button type="button" class="btn btn-peq" onClick={() => setSeguro(true)}><Icono n="basura" /> Borrar</button>;
  return (
    <span class="fila-envolver"><span class="peq">{`¿Borrar «${c.titulo}»?`}</span>
      <button type="button" class="btn btn-peq" onClick={() => setSeguro(false)}>No</button>
      <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={alBorrar}>Sí, borrarlo</button></span>
  );
}

function HojaMiembrosClub({ c, coach, alCerrar, alSacar }) {
  return (
    <Hoja titulo={c.titulo} alCerrar={alCerrar}>
      <div class="pila-s">
        <LoboCom id="club" />
        <p class="peq secundario">{comoSeEntra(c)}</p>
        <ul class="lista c45-miembros">
          {c.personas.map((x) => (
            <li key={x.perfil_id} class="separa">
              <span>{x.nombre}</span>
              {coach && c.tipo === 'propio' && <button type="button" class="btn btn-peq" onClick={() => alSacar(x.perfil_id, x.nombre)}>Sacar del club</button>}
            </li>
          ))}
        </ul>
        {c.tipo !== 'propio' && <p class="mini terciario">Quien ha elegido no salir en el ranking no sale aquí (solo se ve él).</p>}
      </div>
    </Hoja>
  );
}

function HojaClub({ alCerrar, alGuardar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [f, setF] = useState({ titulo: '', tipo: 'propio', meta: 100 });
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => {
    e.preventDefault();
    una(async () => { try { await c19.crearClub(f); aviso(`Club «${f.titulo.trim()}» creado`); alGuardar(); } catch (err) { aviso(err.message, 'error'); } });
  };
  const etiquetaMeta = { sesiones: 'Sesiones para entrar', semanas: 'Semanas completas para entrar', meses: 'Meses en el equipo para entrar' }[f.tipo];
  return (
    <Hoja titulo="Nuevo club" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <LoboCom id="club" />
        <div class="campo">
          <span class="etiqueta" id="c45-pl-t">Ideas de un toque</span>
          <div class="plantillas-reto" role="group" aria-labelledby="c45-pl-t">
            {PLANTILLAS_CLUB.map((p) => <button key={p.titulo} type="button" class="chip-filtro" onClick={() => setF({ titulo: p.titulo, tipo: p.tipo, meta: p.meta ?? f.meta })}>{p.titulo}</button>)}
          </div>
        </div>
        <div class="campo"><label for="c45-club-t">Nombre del club</label><input id="c45-club-t" class="entrada" maxLength={60} required value={f.titulo} onInput={(e) => setF({ ...f, titulo: e.currentTarget.value })} placeholder="Primera dominada" /></div>
        <div class="campo">
          <span class="etiqueta" id="c45-tipo-t">Cómo se entra</span>
          <div class="segmentos c45-tipos" role="group" aria-labelledby="c45-tipo-t">
            {TIPOS_CLUB.map(([k, t]) => <button key={k} type="button" aria-pressed={f.tipo === k ? 'true' : 'false'} onClick={() => setF({ ...f, tipo: k, meta: k === 'propio' ? f.meta : Math.min(Number(f.meta) || 1, META_CLUB[k]) })}>{t}</button>)}
          </div>
        </div>
        {f.tipo !== 'propio' && (
          <div class="campo"><label for="c45-club-meta">{etiquetaMeta}</label>
            <input id="c45-club-meta" type="number" inputMode="numeric" min="1" max={META_CLUB[f.tipo]} class="entrada entrada-num" required value={f.meta} onInput={(e) => setF({ ...f, meta: e.currentTarget.value })} /></div>
        )}
        <p class="mini terciario">{f.tipo === 'propio'
          ? 'Cada uno entra cuando dice que lo ha conseguido, y sale con su nombre. Puedes sacar a quien no deba estar.'
          : `Entra solo quien llega a ${cifraClub(f.tipo, Number(f.meta) || 1)}${f.tipo === 'meses' ? ' en el equipo' : ''}. Quien ha elegido no salir en el ranking no sale.`}</p>
        <button class="btn btn-primario" disabled={ocupado}>Crear el club</button>
      </form>
    </Hoja>
  );
}
