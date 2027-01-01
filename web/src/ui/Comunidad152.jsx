// (152, 20/12/2026) La comunidad, tanda B2 (décima parte): una semana de invitado (pedirla, el enlace y lo que decide el coach;
// la página del invitado va aparte, en ui/VistaInvitado.jsx) y los ayudantes (el coach los nombra; ellos ocultan lo que no deba
// estar y fijan comentarios útiles; el coach ve lo que hacen). Sin la 152, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { Interruptor } from './Ajustes.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { paraValido, estadoInvitacion, invitacionActual, puedePedir, textoCoachInvitacion, textoAyudantes, textoAccion, cuando, MAX_AYUDANTES } from '../logica/comunidad-152.js';

export function useCon152() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con152().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}

// ¿Soy ayudante? (una pregunta para todas las publicaciones de la pantalla, que se renueva cada minuto)
let cacheAyudante = null;
export function useSoyAyudante() {
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const r = useCarga(() => {
    if (!con152) return Promise.resolve(false);
    if (!cacheAyudante || Date.now() - cacheAyudante.t > 60000) cacheAyudante = { t: Date.now(), p: c19.ayudantePanel().then((x) => !!x?.ayudante).catch(() => false) };
    return cacheAyudante.p;
  }, [con152]);
  return r.datos === true;
}
export const olvidarAyudante = () => { cacheAyudante = null; };
// Fijar un comentario como ayudante
export function useAyudanteFijar() {
  const c19 = useComunidad1219();
  return (post, comentario) => c19.ayudanteFijarComentario(post, comentario);
}

const copiar = async (texto) => { try { await navigator.clipboard.writeText(texto); return true; } catch { return false; } };

// ---------- 1. Una semana de invitado (el atleta) ----------
export function InvitarAmigo({ cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con152 ? c19.invitados() : Promise.resolve(null)), [con152, v, cambios]);
  const [hoja, setHoja] = useState(false);
  const [para, setPara] = useState('');
  const [ocupado, una] = useUnaVez();
  if (!con152 || !Array.isArray(d.datos)) return null;
  const lista = d.datos;
  const i = invitacionActual(lista);
  const e = i ? estadoInvitacion(i) : null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setV((n) => n + 1); return true; } catch (err) { aviso(err.message, 'error'); return false; } });
  const pedir = (ev) => {
    ev.preventDefault();
    if (!paraValido(para)) { aviso('Su nombre, entre 2 y 40 letras', 'error'); return; }
    hacer(async () => { await c19.pedirInvitado(para); setHoja(false); setPara(''); }, 'Pedido: cuando tu coach lo apruebe, te llega un aviso');
  };
  const compartir = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'El equipo, por dentro', text: 'Te invito a ver una semana mi equipo de entrenamiento.', url: e.enlace }); return; } catch { /* lo cancela o no puede: se copia */ } }
    aviso((await copiar(e.enlace)) ? 'Enlace copiado' : 'No se ha podido copiar: mantén pulsado el enlace', 'info');
  };
  return (
    <PlegableEquipo id="invitado" titulo="Invita a alguien una semana" icono="enviar" abiertaDeEntrada={e?.tipo === 'vigente' && !i?.vistas}>
      <p class="peq secundario">Un amigo puede ver el equipo por dentro durante una semana, sin cuenta: los avisos de tu coach y lo que publica el equipo, sin nombres ni fotos de nadie. Solo mirar. Lo aprueba tu coach.</p>
      {e && (
        <div class={e.tipo === 'vigente' ? 'c52-inv c52-vigente' : e.tipo === 'pendiente' ? 'c52-inv c52-pendiente' : 'c52-inv'}>
          <strong class="c52-t">{e.titulo}</strong>
          <span class="peq secundario">{e.texto}</span>
          {e.enlace && <span class="mini c52-enlace">{e.enlace}</span>}
          <span class="fila c52-botones">
            {e.enlace && <button type="button" class="btn btn-peq btn-primario" onClick={compartir}><Icono n="compartir" /> Mandar el enlace</button>}
            {(e.tipo === 'pendiente' || e.tipo === 'vigente') && <button type="button" class="btn-texto c52-quitar" disabled={ocupado} onClick={() => hacer(() => c19.quitarInvitado(i.id), e.tipo === 'vigente' ? 'Quitada: el enlace ya no vale' : 'Quitada')}>Quitar</button>}
          </span>
        </div>
      )}
      {puedePedir(lista)
        ? <button type="button" class="btn btn-peq c52-pedir" onClick={() => setHoja(true)}>Invitar a alguien</button>
        : !e?.enlace && e?.tipo !== 'pendiente' && <p class="mini terciario">Como mucho tres invitaciones al mes.</p>}
      {hoja && (
        <Hoja titulo="Invitar a alguien una semana" alCerrar={() => setHoja(false)}>
          <form class="pila" onSubmit={pedir}>
            <LoboCom id="invitado" />
            <div class="campo">
              <label for="c52-para">Su nombre (para tu coach)</label>
              <input id="c52-para" class="entrada" maxLength={40} placeholder="Por ejemplo: Marta" value={para} onInput={(ev) => setPara(ev.currentTarget.value)} />
              <span class="ayuda">Tu coach lo aprueba (o no). Cuando lo apruebe, te llega un aviso con el enlace: vale siete días.</span>
            </div>
            <ul class="puntos peq secundario c52-ve">
              <li>Verá los avisos de tu coach y lo que publica el equipo, sin el nombre ni la foto de nadie.</li>
              <li>No verá las preguntas al coach, ni los entrenos, ni lo que va para un grupo, ni a quien no quiere que lo vean.</li>
              <li>No puede publicar, comentar ni reaccionar.</li>
            </ul>
            <button type="submit" class="btn btn-primario" disabled={ocupado || !paraValido(para)}>Pedírselo a mi coach</button>
          </form>
        </Hoja>
      )}
    </PlegableEquipo>
  );
}

// En los ajustes del equipo: «Que los invitados no vean lo que publico»
export function InterruptorSinInvitados() {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con152 ? c19.sinInvitados() : Promise.resolve(null)), [con152, v]);
  const [ocupado, una] = useUnaVez();
  if (!con152 || d.datos == null) return null;
  return (
    <Interruptor id="eq-sin-invitados" texto="Que los invitados no vean lo que publico" valor={!!d.datos} desactivado={ocupado}
      ayuda="Quien entra una semana con el enlace de un compañero ve lo que publica el equipo, sin nombres ni fotos. Con esto, lo tuyo no lo ve."
      alCambiar={(n) => una(async () => { try { await c19.ponerSinInvitados(n); aviso(n ? 'Los invitados ya no ven lo que publicas' : 'Los invitados vuelven a ver lo que publicas (sin tu nombre)'); setV((x) => x + 1); } catch (err) { aviso(err.message, 'error'); } })} />
  );
}

// ---------- 2. El coach, en su Panel: las invitaciones ----------
export function InvitadosCoach() {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con152 ? c19.invitados() : Promise.resolve(null)), [con152, v]);
  const [ocupado, una] = useUnaVez();
  if (!con152 || !Array.isArray(d.datos) || !d.datos.length) return null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); aviso(ok); setV((n) => n + 1); } catch (err) { aviso(err.message, 'error'); } });
  return (
    <section class="panel panel-pad pila-xs c52-coach" aria-labelledby="c52-inv-t">
      <h3 id="c52-inv-t" class="c52-coach-t">👋 Invitados de una semana</h3>
      <ul class="c52-lista">
        {d.datos.map((i) => (
          <li key={i.id} class={i.estado === 'pendiente' ? 'c52-fila c52-pend' : 'c52-fila'}>
            <span class="peq c52-texto">{textoCoachInvitacion(i)}</span>
            <span class="fila c52-botones">
              {i.estado === 'pendiente' ? (
                <>
                  <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => hacer(() => c19.decidirInvitado(i.id, true), `Aprobada: a ${i.de} le llega el enlace`)}>Aprobar</button>
                  <button type="button" class="btn-texto c52-quitar" disabled={ocupado} onClick={() => hacer(() => c19.decidirInvitado(i.id, false), 'No aprobada')}>No</button>
                </>
              ) : <button type="button" class="btn-texto c52-quitar" disabled={ocupado} onClick={() => hacer(() => c19.quitarInvitado(i.id), 'Quitada: el enlace ya no vale')}>Quitar</button>}
            </span>
          </li>
        ))}
      </ul>
      <p class="mini terciario">Con el enlace, una semana: los avisos y lo que publica el equipo, sin nombres ni fotos. Sin preguntas al coach, entrenos ni lo que va para un grupo.</p>
    </section>
  );
}

// ---------- 3. Los ayudantes ----------
// El coach: quiénes son, nombrar o quitar, y lo que han hecho
export function AyudantesCoach() {
  const { api, aviso } = useApp();
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con152 ? Promise.all([c19.ayudantes(), c19.ayudantePanel(), api.personasComunidad().catch(() => ({}))]) : Promise.resolve(null)), [con152, v]);
  const [elegido, setElegido] = useState('');
  const [ocupado, una] = useUnaVez();
  if (!con152 || !d.datos) return null;
  const [lista, panel, personas] = d.datos;
  const candidatos = Object.entries(personas || {}).filter(([id, p]) => !p.coach && !lista.some((a) => a.perfil_id === id)).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre));
  const hacer = (fn, ok) => una(async () => { try { await fn(); aviso(ok); setElegido(''); setV((n) => n + 1); } catch (err) { aviso(err.message, 'error'); } });
  const acciones = panel?.acciones || [];
  return (
    <section class="panel panel-pad pila-xs c52-coach" aria-labelledby="c52-ay-t">
      <h3 id="c52-ay-t" class="c52-coach-t">🛡️ Ayudantes</h3>
      <p class="mini terciario">Hasta dos atletas que te echan una mano: ocultan lo que no deba estar (no lo borran; lo tuyo, nunca) y fijan comentarios útiles. Te llega un aviso cuando ocultan algo.</p>
      {lista.length > 0 && (
        <ul class="c52-lista">
          {lista.map((a) => (
            <li key={a.perfil_id} class="c52-fila">
              <span class="peq c52-texto"><strong>{a.nombre}</strong></span>
              <button type="button" class="btn-texto c52-quitar" disabled={ocupado} onClick={() => hacer(() => c19.ponerAyudante(a.perfil_id, false), `${a.nombre} ya no es ayudante`)}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
      {lista.length < MAX_AYUDANTES && candidatos.length > 0 && (
        <form class="fila c52-nombrar" onSubmit={(e) => { e.preventDefault(); if (elegido) hacer(() => c19.ponerAyudante(elegido, true), `${personas[elegido]?.nombre} ya es ayudante: le llega un aviso`); }}>
          <label class="sr" for="c52-quien">Nombrar ayudante</label>
          <select id="c52-quien" class="entrada c52-select" value={elegido} onChange={(e) => setElegido(e.currentTarget.value)}>
            <option value="">Elige a alguien del equipo</option>
            {candidatos.map(([id, p]) => <option key={id} value={id}>{p.nombre}</option>)}
          </select>
          <button type="submit" class="btn btn-peq" disabled={ocupado || !elegido}>Nombrar</button>
        </form>
      )}
      {acciones.length > 0 && (
        <details class="c52-acciones">
          <summary class="peq">Lo que han hecho ({acciones.length})</summary>
          <ul class="c52-lista">
            {acciones.map((a) => (
              <li key={a.id} class="c52-accion">
                <span class="peq">{textoAccion(a)} · <span class="terciario">{cuando(a.en)}</span></span>
                {a.texto && <span class="mini secundario c52-cita">«{a.texto}»</span>}
                {a.post_id && <a class="mini c52-ver" href={`#equipo/${a.post_id}`}>Ver</a>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// El ayudante: lo que ha ocultado (para volver a mostrarlo)
export function PanelAyudante({ cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const [v, setV] = useState(0);
  const d = useCarga(() => (con152 ? c19.ayudantePanel() : Promise.resolve(null)), [con152, v, cambios]);
  const [ocupado, una] = useUnaVez();
  if (!con152 || !d.datos?.ayudante) return null;
  const ocultos = d.datos.ocultos || [];
  const mostrar = (o) => una(async () => {
    try {
      await (o.tipo === 'post' ? c19.ayudanteOcultar(o.post_id, false) : c19.ayudanteOcultarComentario(o.comentario_id, false));
      aviso('Vuelve a verse'); olvidarAyudante(); setV((n) => n + 1);
    } catch (err) { aviso(err.message, 'error'); }
  });
  return (
    <PlegableEquipo id="ayudante" titulo="Eres ayudante del equipo" icono="escudo">
      <LoboCom id="ayudante" apartado />
      <p class="peq secundario">En cada publicación o comentario de otro atleta tienes «Ocultar» y, en las publicaciones de atletas, puedes fijar un comentario útil. No borras nada. Tu coach ve lo que haces.</p>
      {ocultos.length > 0
        ? (
          <ul class="c52-lista">
            {ocultos.map((o) => (
              <li key={o.id} class="c52-fila">
                <span class="pila-xs c52-texto"><span class="peq">{o.tipo === 'post' ? 'Publicación' : 'Comentario'} de {o.autor} · <span class="terciario">{cuando(o.en)}</span></span>
                  {o.texto && <span class="mini secundario c52-cita">«{o.texto}»</span>}</span>
                <button type="button" class="btn-texto" disabled={ocupado} onClick={() => mostrar(o)}>Volver a mostrar</button>
              </li>
            ))}
          </ul>
        )
        : <p class="mini terciario">No tienes nada oculto.</p>}
    </PlegableEquipo>
  );
}

// Para todos: quiénes son (en «Qué se comparte»)
export function AyudantesEquipo() {
  const c19 = useComunidad1219();
  const con152 = useCon152();
  const d = useCarga(() => (con152 ? c19.ayudantes() : Promise.resolve([])), [con152]);
  const t = textoAyudantes(d.datos || []);
  if (!con152 || !t) return null;
  return <li class="c52-ayudantes">{t}. Pueden ocultar lo que no deba estar y fijar comentarios útiles; tu coach ve lo que hacen.</li>;
}

// En una publicación o un comentario: los botones del ayudante
export function BotonAyudantePost({ post, alCambiar, clase = 'btn' }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const soy = useSoyAyudante();
  const [ocupado, una] = useUnaVez();
  if (!soy || !post || post.mio || post.autor?.coach || post.oculta) return null;
  return (
    <button type="button" class={clase} disabled={ocupado} onClick={() => una(async () => {
      try { await c19.ayudanteOcultar(post.id, true); aviso('Oculta: tu coach lo ve y puede volver a mostrarla'); alCambiar?.(); } catch (err) { aviso(err.message, 'error'); }
    })}><Icono n="ojo" /> Ocultarla (ayudante)</button>
  );
}
export function BotonAyudanteComentario({ comentario, alCambiar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const soy = useSoyAyudante();
  const [ocupado, una] = useUnaVez();
  const c = comentario;
  if (!soy || !c || c.mio || c.autor?.coach || c.oculto) return null;
  return (
    <button type="button" class="btn-texto mini" disabled={ocupado} aria-label={`Ocultar el comentario de ${c.autor?.nombre || 'alguien'} (ayudante)`} onClick={() => una(async () => {
      try { await c19.ayudanteOcultarComentario(c.id, true); aviso('Comentario oculto: tu coach lo ve'); alCambiar?.(); } catch (err) { aviso(err.message, 'error'); }
    })}>Ocultar</button>
  );
}
