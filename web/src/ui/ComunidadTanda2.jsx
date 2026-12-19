// La comunidad, segunda tanda (migración 114; aprobada por Pelayo el 30/11/2026, documento «Comunidad: segunda tanda»): lo que
// cada uno elige no ver (temas, palabras, personas silenciadas y las tarjetas de arriba de Equipo), el enlace a una publicación,
// destacar (el coach), «A mí también», las respuestas rápidas del coach, proponer un reto y las propuestas que le llegan al coach,
// la lista de espera de una quedada, la receta compartida y la llegada desde un enlace o un aviso. Va con Comunidad.jsx (su
// mismo trozo perezoso). Sin la 114 en la base, lo que la necesita no sale.
import { createContext } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Avatar, Hoja, Cargando, cuando } from './comunes.jsx';
import { Interruptor } from './Interruptor.jsx';
import { comunidad114 } from '../datos/api-comunidad114.js';
import {
  TEMAS_OCULTABLES, MAX_PALABRAS, MAX_LETRAS_PALABRA, TARJETAS_EQUIPO, limpiarPalabra, filtrarMuro, nuevoParaTi, enlaceCompartible,
  retoPropuestoValido, MAX_TITULO_RETO, MAX_DESCRIPCION_RETO, trozosConEnlaces, trozosResaltados, SUGERENCIAS_BUSCAR,
} from '../logica/comunidad114.js';
import { nombreTema, MAX_COMENTARIO } from '../logica/comunidad.js';
import { CLAVE_IR, enMemoria } from './comunidad-local.js';
import { num } from '../logica/calculos.js';
// (2) La publicación que la app apuntó al llegar de un enlace o un aviso (apuntarIrAPost, en ui/comunidad-local.js): se recoge una vez
function tomarIrAPost() {
  let v = null;
  try { v = sessionStorage.getItem(CLAVE_IR); if (v) sessionStorage.removeItem(CLAVE_IR); } catch { /* */ }
  if (!v && enMemoria.has(CLAVE_IR)) { v = enMemoria.get(CLAVE_IR); enMemoria.delete(CLAVE_IR); }
  return v;
}
// (belleza 20 y 21) el abanico de reacciones y su contador van con las reacciones de las publicaciones (CelebracionEquipo.jsx)
export { usePulsarLargo, AbanicoReacciones, Cuenta } from './CelebracionEquipo.jsx';

// Las funciones de la segunda tanda (datos/api-comunidad114.js: van con esta pantalla, no en el arranque)
export function useComunidad114() {
  const { api, backend } = useApp();
  return useMemo(() => comunidad114(api, backend), [api, backend]);
}
// ¿Tiene la base la 114? (null mientras se sabe)
export function useCon114() {
  const { api } = useApp();
  const r = useCarga(() => api.comunidad114().catch(() => false), []);
  return r.datos == null ? null : r.datos === true;
}
// (FBE Esencial) quien va por su cuenta no tiene «tu coach»: en el equipo, quien lo lleva es Pelayo
const useTuCoach = () => { const { atleta } = useApp(); return atleta?.modalidad === 'por_su_cuenta' ? ['Pelayo', 'Pelayo'] : ['tu coach', 'Tu coach']; };
// Al silenciar o quitar el silencio, Equipo se vuelve a leer (lo mismo que al bloquear)
const avisarCambios = () => { try { window.dispatchEvent(new Event('fbe-equipo-bloqueos')); } catch { /* */ } };

// ---------------------------------------------------------------- 1, 3, 18 y 19. Lo que no ves en el muro
// A quién he silenciado (solo yo lo sé). activo: el atleta dentro (el coach no silencia a nadie así)
export function useSilenciados(activo, cambios = 0) {
  const c = useComunidad114();
  const r = useCarga(() => (activo ? c.silenciados({ forzar: true }).catch(() => []) : Promise.resolve([])), [activo, cambios]);
  return r.datos || [];
}
// El muro con lo que cada uno oculta y, en «Nuevo para ti», solo lo de los demás desde la última visita. Devuelve { posts, ocultas }
export function postsParaVer(posts, { coach = false, miembro = null, silenciados = [], filtro = 'todo', visto = null, todo = false }) {
  const base = filtro === 'nuevo' ? nuevoParaTi(posts, visto) : posts;
  if (coach || todo || ['mio', 'guardados'].includes(filtro)) return { posts: base, ocultas: 0 };
  // (los temas que no quieres ver no salen en «Todo» ni en «Nuevo para ti»; en su propio filtro, sí)
  const m = ['todo', 'nuevo'].includes(filtro) ? miembro : { ...(miembro || {}), temas_ocultos: [] };
  return filtrarMuro(base, { miembro: m, silenciados });
}
// «3 publicaciones ocultas por lo que has elegido no ver», con «Verlas» (y, viéndolas, «Volver a ocultarlas»)
export function LineaOcultas({ n, viendo = false, alCambiar }) {
  if (!n && !viendo) return null;
  return (
    <p class="mini terciario muro-ocultas fila-envolver" role="status">
      <span><Icono n="ojo" class="ieq-14" /> {viendo ? 'Estás viendo también lo que has elegido no ver.' : `${n === 1 ? '1 publicación oculta' : `${n} publicaciones ocultas`} por lo que has elegido no ver.`}</span>
      <button type="button" class="btn-texto mini" onClick={alCambiar}>{viendo ? 'Volver a ocultarlas' : 'Verlas'}</button>
    </p>
  );
}

// En los ajustes del equipo: los temas que no quieres ver, las palabras silenciadas y las tarjetas de arriba de Equipo
export function AjustesLoQueVes({ miembro, alCambiar }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [tc] = useTuCoach();
  const [ocupado, una] = useUnaVez();
  const [palabra, setPalabra] = useState('');
  const temas = miembro?.temas_ocultos || [];
  const palabras = miembro?.palabras_silenciadas || [];
  const tarjetas = miembro?.tarjetas_ocultas || [];
  const guardar = (cambios, texto) => una(async () => {
    try { await c.guardarFiltros(cambios); if (texto) aviso(texto); await alCambiar?.(); } catch (e) { aviso(e.message, 'error'); }
  });
  const anadir = (e) => {
    e.preventDefault();
    const v = limpiarPalabra(palabra);
    if (!v) { aviso(`De 2 a ${MAX_LETRAS_PALABRA} letras.`, 'error'); return; }
    if (palabras.includes(v)) { setPalabra(''); return; }
    if (palabras.length >= MAX_PALABRAS) { aviso(`Hasta ${MAX_PALABRAS} palabras.`, 'error'); return; }
    setPalabra('');
    guardar({ palabras: [...palabras, v] }, `Ya no verás publicaciones con «${v}»`);
  };
  return (
    <section class="pila-s lo-que-ves" aria-labelledby="eq-loquever-t">
      <h3 id="eq-loquever-t" class="pe-sub">Lo que ves en Equipo</h3>
      <p class="mini terciario">Solo cambia lo que ves tú: nadie lo sabe. Los avisos de {tc} se ven siempre.</p>
      <div class="pila-xs">
        <span class="etiqueta" id="eq-temas-t">Temas que no quieres ver en el muro</span>
        <div class="fila-envolver lqv-temas" role="group" aria-labelledby="eq-temas-t">
          {TEMAS_OCULTABLES.map((k) => {
            const fuera = temas.includes(k);
            return (
              <button key={k} type="button" class="chip-filtro lqv-tema" data-tema={k} aria-pressed={fuera ? 'true' : 'false'} disabled={ocupado}
                onClick={() => guardar({ temas: fuera ? temas.filter((x) => x !== k) : [...temas, k] }, fuera ? `Vuelves a ver «${nombreTema(k)}»` : `Ya no ves «${nombreTema(k)}» en el muro`)}>
                {fuera && <Icono n="ojo" class="ieq-14" />}{nombreTema(k)}
              </button>
            );
          })}
        </div>
        <span class="mini terciario">Marcados, no salen en «Todo» (en su filtro, sí).</span>
      </div>
      <form class="pila-xs" onSubmit={anadir}>
        <label for="eq-palabra" class="etiqueta">Palabras silenciadas</label>
        <span class="fila lqv-palabra">
          <input id="eq-palabra" class="entrada entrada-peq" maxLength={MAX_LETRAS_PALABRA} value={palabra} placeholder="Por ejemplo: ayuno" onInput={(e) => setPalabra(e.currentTarget.value)} />
          <button class="btn btn-peq" disabled={ocupado || !palabra.trim()}><Icono n="mas" /> Añadir</button>
        </span>
        {palabras.length > 0 ? (
          <ul class="fila-envolver lqv-palabras" aria-label="Tus palabras silenciadas">
            {palabras.map((w) => (
              <li key={w} class="chip lqv-chip">{w}
                <button type="button" class="lqv-quitar" aria-label={`Quitar «${w}»`} disabled={ocupado} onClick={() => guardar({ palabras: palabras.filter((x) => x !== w) }, `Vuelves a ver lo que lleva «${w}»`)}><Icono n="cerrar" class="ieq-14" /></button>
              </li>
            ))}
          </ul>
        ) : <span class="mini terciario">No ves las publicaciones que las llevan (la palabra entera, con o sin tildes).</span>}
      </form>
      <div class="pila-xs">
        <span class="etiqueta" id="eq-tarjetas-t">Arriba de Equipo</span>
        <div class="panel"><ul class="lista" aria-labelledby="eq-tarjetas-t">
          {TARJETAS_EQUIPO.map(([k, t]) => (
            <Interruptor key={k} id={`eq-tarjeta-${k}`} texto={t} valor={!tarjetas.includes(k)} desactivado={ocupado}
              alCambiar={(v) => guardar({ tarjetas: v ? tarjetas.filter((x) => x !== k) : [...tarjetas, k] }, v ? `«${t}» vuelve a salir` : `«${t}» ya no sale`)} />
          ))}
        </ul></div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- 3. Silenciar a alguien (sin bloquearle)
export function HojaSilenciarPersona({ perfilId, nombre, alCerrar, alHecho = null }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [ocupado, una] = useUnaVez();
  return (
    <Hoja titulo={`Silenciar a ${nombre}`} alCerrar={alCerrar}>
      <div class="pila">
        <ul class="puntos secundario">
          <li>Dejas de ver en el muro lo que publica.</li>
          <li>No se le avisa: podéis seguir comentando, mencionándoos y mandándoos ánimo.</li>
          <li>Lo quitas cuando quieras en su perfil o en los ajustes del equipo.</li>
        </ul>
        <div class="fila-envolver">
          <button type="button" class="btn" onClick={alCerrar}>Cancelar</button>
          <button type="button" class="btn btn-primario" disabled={ocupado} onClick={() => una(async () => {
            try {
              await c.silenciarPersona(perfilId, true);
              aviso(`Ya no verás lo que publica ${nombre}`, 'ok', { texto: 'Deshacer', fn: async () => { await c.silenciarPersona(perfilId, false).catch(() => {}); avisarCambios(); } });
              avisarCambios(); alHecho?.(); alCerrar();
            } catch (e) { aviso(e.message, 'error'); }
          })}><Icono n="silencio" /> Silenciar</button>
        </div>
      </div>
    </Hoja>
  );
}
// En el perfil de alguien: «Silenciar» o, si ya lo está, «Quitar el silencio»
export function BotonSilencioPerfil({ perfilId, nombre }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const lista = useCarga(() => c.silenciados({ forzar: true }).catch(() => []), [perfilId]);
  const [hoja, setHoja] = useState(false);
  const [ocupado, una] = useUnaVez();
  if (!lista.datos) return null;
  const silenciado = lista.datos.some((x) => x.a_quien === perfilId);
  return silenciado ? (
    <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => una(async () => {
      try { await c.silenciarPersona(perfilId, false); aviso(`Vuelves a ver lo que publica ${nombre}`); avisarCambios(); await lista.recargar(true); } catch (e) { aviso(e.message, 'error'); }
    })}><Icono n="silencio" /> Quitar el silencio</button>
  ) : (
    <>
      <button type="button" class="btn btn-peq plano" onClick={() => setHoja(true)}><Icono n="silencio" /> Silenciar</button>
      {hoja && <HojaSilenciarPersona perfilId={perfilId} nombre={nombre} alCerrar={() => setHoja(false)} alHecho={() => lista.recargar(true)} />}
    </>
  );
}
// En los ajustes del equipo: a quién has silenciado, con «Quitar el silencio»
export function PersonasSilenciadas() {
  const { api, aviso } = useApp();
  const c = useComunidad114();
  const lista = useCarga(async () => {
    const [s, personas] = await Promise.all([c.silenciados({ forzar: true }), api.personasComunidad().catch(() => ({}))]);
    return s.map((x) => ({ ...x, nombre: personas[x.a_quien]?.nombre || 'Alguien del equipo', foto: personas[x.a_quien]?.foto || null }));
  }, []);
  const [ocupado, una] = useUnaVez();
  if (!lista.datos?.length) return null;
  return (
    <section class="pila-s bloq-lista" aria-labelledby="eq-silenciadas-t">
      <h3 id="eq-silenciadas-t" class="pe-sub">Personas silenciadas</h3>
      <div class="panel"><ul class="lista">
        {lista.datos.map((x) => (
          <li key={x.a_quien} class="panel-pad fila bloq-fila">
            <Avatar nombre={x.nombre} foto={x.foto} clase="peq" />
            <span class="pila-xs bloq-texto"><strong class="peq">{x.nombre}</strong><span class="mini terciario">Silenciada {cuando(x.creado_en)}</span></span>
            <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => una(async () => {
              try { await c.silenciarPersona(x.a_quien, false); aviso(`Vuelves a ver lo que publica ${x.nombre}`); avisarCambios(); await lista.recargar(true); } catch (e) { aviso(e.message, 'error'); }
            })}>Quitar el silencio</button>
          </li>
        ))}
      </ul></div>
    </section>
  );
}

// ---------------------------------------------------------------- 2. Copiar el enlace de una publicación
export async function copiarEnlacePost(id, aviso) {
  const url = enlaceCompartible(id);
  try {
    await navigator.clipboard.writeText(url);
    aviso('Enlace copiado: al abrirlo, la app va a esta publicación');
  } catch { aviso(`No se ha podido copiar. El enlace: ${url}`, 'error'); }
}
// En el muro: la publicación del enlace, cuando llega. Si está en lo cargado, se va a ella y se resalta; si no, alAbrir(id) (la
// hoja de sus comentarios, con la publicación en pequeño arriba). Devuelve el id resaltado (un momento)
export function useIrAPost({ caja, posts, alAbrir, alVer = null }) {
  const [resaltada, setResaltada] = useState(null);
  const [pedida, setPedida] = useState(() => tomarIrAPost());
  useEffect(() => {
    const al = () => { const v = tomarIrAPost(); if (v) { setPedida(v); alVer?.(); } };
    window.addEventListener('fbe-equipo-ir', al);
    return () => window.removeEventListener('fbe-equipo-ir', al);
  }, []);
  useLayoutEffect(() => {
    if (!pedida || !posts) return;
    const id = pedida;
    setPedida(null);
    const el = caja.current?.querySelector(`[data-post-id="${id}"]`);
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
      setResaltada(id);
    } else alAbrir?.(id);
  }, [pedida, posts]);
  useEffect(() => { if (!resaltada) return undefined; const t = setTimeout(() => setResaltada(null), 2600); return () => clearTimeout(t); }, [resaltada]);
  return resaltada;
}

// ---------------------------------------------------------------- 15. Destacar la publicación de un atleta (el coach)
// (lo de un atleta: el muro no trae atleta_id; si no lo tiene, la base lo dice)
export const puedeDestacar = (post) => !!post?.con114 && !post.autor?.coach && ['post', 'entreno', 'logro', 'receta'].includes(post.tipo) && !post.oculta && !post.retenida;
export function CintaDestacada() {
  const [, Tc] = useTuCoach();
  return <p class="post-destacada-cinta mini"><Icono n="estrella" class="ieq-14" /> {Tc === 'Pelayo' ? 'Pelayo la ha destacado hoy' : 'Tu coach la ha destacado hoy'}</p>;
}

// ---------------------------------------------------------------- 13. «A mí también» en las preguntas al coach
// cuenta: { n, mio } (o nada). El autor y el coach ven cuántos; los demás, además, el botón
export function AMiTambien({ post, coach, cuenta = null, alCambiar }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [ocupado, una] = useUnaVez();
  const [local, setLocal] = useState(null);
  useEffect(() => setLocal(null), [cuenta?.n, cuenta?.mio]);
  const n = local ? local.n : cuenta?.n || 0;
  const mio = local ? local.mio : !!cuenta?.mio;
  if (coach || post.mio) {
    if (!n) return null;
    return <p class="mini amt-cuenta"><Icono n="equipo" class="ieq-14" /> {n === 1 ? '1 persona más tiene esta duda' : `${n} personas más tienen esta duda`}</p>;
  }
  return (
    <button type="button" class={`btn btn-peq plano amt-boton${mio ? ' mio' : ''}`} aria-pressed={mio ? 'true' : 'false'} disabled={ocupado}
      onClick={() => una(async () => {
        try { const v = await c.amiTambien(post.id, !mio); setLocal({ n: Number(v) || 0, mio: !mio }); if (!mio) aviso(`Hecho: ${post.autor?.coach ? 'lo verá' : 'tu coach verá'} que la duda se repite`); alCambiar?.(); } catch (e) { aviso(e.message, 'error'); }
      })}>
      <Icono n={mio ? 'hecho' : 'mas'} /> A mí también{n > 0 && <span class="num amt-n"> · {n}</span>}
    </button>
  );
}
// Las cuentas de «A mí también» de las preguntas del muro: { [post]: { n, mio } }
export function useCuentasAMiTambien(posts, activo) {
  const c = useComunidad114();
  const ids = (posts || []).filter((p) => p.tema === 'pregunta' && !p.esEvento).map((p) => p.id);
  const clave = ids.join(',');
  const r = useCarga(() => (activo && ids.length ? c.cuentasAmiTambien(ids).catch(() => ({})) : Promise.resolve({})), [clave, activo]);
  return r.datos || {};
}

// ---------------------------------------------------------------- 14. Respuestas rápidas del coach en los comentarios
// Sus plantillas, a un toque: rellenan el comentario (o la respuesta) para cambiarlo antes de enviarlo
export function RespuestasRapidas({ alUsar }) {
  const { api } = useApp();
  const lista = useCarga(() => api.plantillasComunidad().catch(() => null), []);
  const filas = (lista.datos || []).filter((x) => String(x.texto || '').trim());
  if (!filas.length) return null;
  return (
    <div class="respuestas-rapidas" role="group" aria-label="Respuestas rápidas (tus plantillas)">
      <span class="mini terciario rr-t"><Icono n="plantillas" class="ieq-12" /> Respuestas rápidas</span>
      <div class="rr-lista">
        {filas.slice(0, 12).map((x) => (
          <button key={x.id} type="button" class="chip-filtro rr-chip" title={x.texto} onClick={() => alUsar(String(x.texto).slice(0, MAX_COMENTARIO))}>
            {String(x.texto).length > 38 ? `${String(x.texto).slice(0, 36).trim()}…` : x.texto}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 12. Proponer un reto (los atletas) y las propuestas (el coach)
export function HojaProponerReto({ alCerrar, alPropuesto = null }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [tc] = useTuCoach();
  const [f, setF] = useState({ titulo: '', descripcion: '', objetivo: 8, dias: 14 });
  const [ocupado, una] = useUnaVez();
  const problema = retoPropuestoValido(f);
  const enviar = (e) => {
    e.preventDefault();
    if (problema) { aviso(problema, 'error'); return; }
    una(async () => {
      try { await c.proponerReto(f); aviso(`Propuesta enviada: ${tc} decide si sale`); alPropuesto?.(); alCerrar(); } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Proponer un reto" alCerrar={alCerrar}>
      <form class="pila" onSubmit={enviar}>
        <p class="secundario peq">Si a {tc} le gusta, lo saca para todo el equipo (puede cambiarle las fechas o el objetivo). Una propuesta a la vez.</p>
        <div class="campo"><label for="pr-titulo">Título</label>
          <input id="pr-titulo" class="entrada" maxLength={MAX_TITULO_RETO} required value={f.titulo} placeholder="Diciembre sin fallar" onInput={(e) => setF({ ...f, titulo: e.currentTarget.value })} /></div>
        <div class="campo"><label for="pr-desc">Por qué te gusta (opcional)</label>
          <textarea id="pr-desc" class="area" rows={2} maxLength={MAX_DESCRIPCION_RETO} value={f.descripcion} onInput={(e) => setF({ ...f, descripcion: e.currentTarget.value })} /></div>
        <div class="fila-envolver">
          <div class="campo"><label for="pr-obj">Sesiones para conseguirlo</label>
            <input id="pr-obj" type="number" inputMode="numeric" min="1" max="100" class="entrada entrada-num" required value={f.objetivo} onInput={(e) => setF({ ...f, objetivo: e.currentTarget.value })} /></div>
          <div class="campo"><label for="pr-dias">Cuántos días dura</label>
            <input id="pr-dias" type="number" inputMode="numeric" min="3" max="90" class="entrada entrada-num" required value={f.dias} onInput={(e) => setF({ ...f, dias: e.currentTarget.value })} /></div>
        </div>
        <button class="btn btn-primario" disabled={ocupado || !!problema}><Icono n="enviar" /> Enviar la propuesta</button>
      </form>
    </Hoja>
  );
}
// El atleta: su propuesta pendiente (con «Retirarla») o el botón para proponer uno
export function ProponerReto({ cambios = 0 }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [tc] = useTuCoach();
  const [vuelta, setVuelta] = useState(0);
  const mias = useCarga(() => c.propuestasReto().catch(() => []), [cambios, vuelta]);
  const [hoja, setHoja] = useState(false);
  const [ocupado, una] = useUnaVez();
  if (!mias.datos) return null;
  const pendiente = mias.datos.find((x) => x.estado === 'pendiente');
  return (
    <div class="proponer-reto">
      {pendiente ? (
        <p class="nota peq fila-envolver pr-pendiente"><span><Icono n="reloj" class="ieq-14" /> Tu propuesta «{pendiente.titulo}» espera a {tc}.</span>
          <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => una(async () => {
            try { await c.retirarPropuestaReto(pendiente.id); aviso('Propuesta retirada'); setVuelta((v) => v + 1); } catch (e) { aviso(e.message, 'error'); }
          })}>Retirarla</button></p>
      ) : <button type="button" class="btn btn-peq plano c19-proponer" onClick={() => setHoja(true)}><Icono n="diana" /> Proponer un reto</button>}
      {hoja && <HojaProponerReto alCerrar={() => setHoja(false)} alPropuesto={() => setVuelta((v) => v + 1)} />}
    </div>
  );
}
// El coach: las propuestas que esperan, con «Sacarlo» (abre el formulario del reto relleno) y «Descartar».
// alSacar(propuesta): el formulario del reto; al guardarlo, quien lo usa llama a resolverPropuestaReto(id, reto)
export function PropuestasRetoCoach({ cambios = 0, alSacar }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const [vuelta, setVuelta] = useState(0);
  const lista = useCarga(() => c.propuestasReto({ pendientes: true }).catch(() => []), [cambios, vuelta]);
  const [ocupado, una] = useUnaVez();
  if (!lista.datos?.length) return null;
  return (
    <section class="panel panel-pad pila-s propuestas-reto" aria-labelledby="eq-propuestas-t">
      <h2 id="eq-propuestas-t" class="pr-t"><Icono n="diana" /> Retos propuestos por el equipo</h2>
      <ul class="lista">
        {lista.datos.map((x) => (
          <li key={x.id} class="pila-xs prp-item">
            <span class="fila prp-quien"><Avatar nombre={x.autor.nombre} foto={x.autor.foto} clase="mini" /><span class="mini terciario">{x.autor.nombre} · {cuando(x.creado_en)}</span></span>
            <strong class="prp-titulo">{x.titulo}</strong>
            <span class="mini secundario">{x.objetivo} {x.objetivo === 1 ? 'sesión' : 'sesiones'} en {x.dias} días</span>
            {x.descripcion && <p class="peq post-texto">{x.descripcion}</p>}
            <span class="fila-envolver">
              <button type="button" class="btn btn-peq btn-primario" onClick={() => alSacar(x, () => setVuelta((v) => v + 1))}><Icono n="hecho" /> Sacarlo</button>
              <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => una(async () => {
                try { await c.resolverPropuestaReto(x.id, null); aviso('Propuesta descartada (no se le avisa)'); setVuelta((v) => v + 1); } catch (e) { aviso(e.message, 'error'); }
              })}>Descartar</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- 10. La lista de espera de una quedada llena
// En la tarjeta del evento, cuando no quedan plazas y no vas: apuntarte a la lista (con tu puesto) o salir de ella
export function EsperaEvento({ e, alCambiar = null }) {
  const { api, aviso } = useApp();
  const c = useComunidad114();
  const yo = api.uid();
  const [vuelta, setVuelta] = useState(0);
  const lista = useCarga(() => c.esperaEvento(e.id).catch(() => []), [e.id, vuelta, e.van?.length]);
  const [ocupado, una] = useUnaVez();
  if (!lista.datos) return null;
  const puesto = lista.datos.findIndex((x) => x.perfil_id === yo) + 1;
  const esperan = lista.datos.length;
  const hacer = (si) => una(async () => {
    try {
      const v = await c.esperarEvento(e.id, si);
      aviso(si ? `Estás en la lista de espera (${v}.º). Si alguien deja su plaza, entras tú y te avisamos` : 'Has salido de la lista de espera');
      setVuelta((x) => x + 1); await alCambiar?.();
    } catch (err) { aviso(err.message, 'error'); }
  });
  return puesto ? (
    <span class="fila-envolver ev-espera">
      <span class="chip chip-mini ev-espera-chip"><Icono n="reloj" class="ieq-14" /> {puesto}.º en la lista de espera</span>
      <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => hacer(false)}>Salir de la lista</button>
    </span>
  ) : (
    <span class="fila-envolver ev-espera">
      <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => hacer(true)}><Icono n="reloj" class="ieq-14" /> Apuntarme a la lista de espera</button>
      {esperan > 0 && <span class="mini terciario">{esperan === 1 ? '1 espera' : `${esperan} esperan`}</span>}
    </span>
  );
}

// ---------------------------------------------------------------- 20. La receta compartida, en el muro
// El nombre y los macros (de cuando se compartió) y la foto pequeña, si sigue en el recetario
export function TarjetaReceta({ post }) {
  const c = useComunidad114();
  const r = post.resumen || {};
  const foto = useCarga(() => (post.receta_id ? c.fotoReceta(post.receta_id).catch(() => null) : Promise.resolve(null)), [post.receta_id]);
  const cifras = [['kcal', r.kcal, 'kcal', 0], ['proteina', r.proteina_g, 'g prot.', 1], ['carbos', r.carbos_g, 'g hidr.', 1], ['grasa', r.grasa_g, 'g grasa', 1]].filter(([, v]) => v != null);
  return (
    <div class="tarjeta-receta-post" aria-label={`Receta: ${r.nombre || 'del recetario'}`}>
      {foto.datos ? <img class="trp-foto" src={foto.datos} alt="" loading="lazy" /> : <span class="trp-foto trp-sin" aria-hidden="true"><Icono n="receta" class="ieq-28" /></span>}
      <span class="pila-xs trp-texto">
        <span class="mini le-k">Receta del recetario</span>
        <strong class="trp-nombre">{r.nombre || 'Receta'}</strong>
        {cifras.length > 0 && (
          <span class="trp-cifras num">{cifras.map(([k, v, u, d]) => <span key={k} class={`trp-c trp-${k}`}><b>{num(v, d)}</b> {u}</span>)}</span>
        )}
        {(r.minutos || r.raciones) && <span class="mini terciario">{[r.minutos ? `${r.minutos} min` : null, r.raciones ? `${r.raciones} ${r.raciones === 1 ? 'ración' : 'raciones'}` : null].filter(Boolean).join(' · ')}</span>}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- Belleza 6 y 34. Los enlaces de una publicación y lo buscado
// Lo que se está buscando en el muro (lo pone el muro), para resaltarlo en los textos
export const ResaltarCtx = createContext('');
const Resaltado = ({ texto, busca }) => {
  if (!busca) return texto;
  const trozos = trozosResaltados(texto, busca);
  return trozos.length === 1 && typeof trozos[0] === 'string' ? texto : trozos.map((t, i) => (typeof t === 'string' ? t : <mark key={i} class="resalta-busca">{t.m}</mark>));
};
// Un trozo de texto con sus enlaces tocables y el dominio en una pastilla (lo demás, tal cual, con lo buscado resaltado)
export function TextoConEnlaces({ texto }) {
  const busca = useContext(ResaltarCtx);
  const trozos = trozosConEnlaces(texto);
  if (trozos.length === 1 && typeof trozos[0] === 'string') return <Resaltado texto={texto} busca={busca} />;
  return trozos.map((t, i) => (typeof t === 'string' ? <Resaltado key={i} texto={t} busca={busca} /> : (
    <a key={i} href={t.url} target="_blank" rel="noopener noreferrer" class="post-enlace"><span class="post-enlace-dominio">{t.dominio}</span><span class="sr"> (abre fuera de la app)</span></a>
  )));
}
// Belleza 35: con el buscador vacío, lo último que has buscado (en este móvil) y unas sugerencias
const claveBuscadas = (uid) => `fbe-equipo-buscadas:${uid || ''}`;
export function apuntarBusqueda(uid, t) {
  const v = String(t || '').trim();
  if (v.length < 2) return;
  try { const l = JSON.parse(localStorage.getItem(claveBuscadas(uid)) || '[]'); localStorage.setItem(claveBuscadas(uid), JSON.stringify([v, ...l.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 5))); } catch { /* sin almacenamiento */ }
}
export function BusquedasSugeridas({ alElegir }) {
  const { api } = useApp();
  const lista = useMemo(() => {
    let mias = [];
    try { mias = JSON.parse(localStorage.getItem(claveBuscadas(api.uid())) || '[]'); } catch { /* */ }
    return { mias: Array.isArray(mias) ? mias.slice(0, 4) : [], otras: SUGERENCIAS_BUSCAR.filter((x) => !mias.some((m) => String(m).toLowerCase() === x.toLowerCase())).slice(0, 4) };
  }, []);
  return (
    <div class="busquedas-sugeridas" role="group" aria-label="Búsquedas sugeridas">
      {lista.mias.map((t) => <button key={`m${t}`} type="button" class="chip-filtro bs-chip bs-mia" onClick={() => alElegir(t)}><Icono n="historial" class="ieq-14 bs-ico" />{t}</button>)}
      {lista.otras.map((t) => <button key={`o${t}`} type="button" class="chip-filtro bs-chip" onClick={() => alElegir(t)}><Icono n="buscar" class="ieq-14 bs-ico" />{t}</button>)}
    </div>
  );
}

// ---------------------------------------------------------------- Belleza 15 y 16. La hoja de comentarios
// La publicación, en pequeño, arriba de sus comentarios
export function PostMini({ post }) {
  const texto = post.texto && !(post.audio_ruta && /nota de voz/i.test(post.texto))
    ? post.texto : post.tipo === 'entreno' ? post.resumen?.nombre : post.tipo === 'logro' ? post.resumen?.titulo : post.tipo === 'receta' ? post.resumen?.nombre : post.foto_ruta ? 'Una foto' : '';
  return (
    <div class="post-mini" data-tema={post.tema || undefined}>
      <Avatar nombre={post.autor?.nombre || ''} foto={post.autor?.foto || null} clase="mini" />
      <span class="pila-xs pm-texto">
        <span class="mini terciario">{post.autor?.nombre || 'Alguien del equipo'} · {cuando(post.creado_en)}</span>
        {texto && <span class="peq pm-frase">{String(texto).slice(0, 160)}{String(texto).length > 160 ? '…' : ''}</span>}
      </span>
    </div>
  );
}
// Mientras llegan los comentarios: burbujas grises con su cara
export function EsqueletoComentarios() {
  return (
    <ul class="lista esqueleto-comentarios" aria-busy="true" aria-label="Cargando los comentarios">
      {[68, 44, 82].map((w, i) => (
        <li key={i} class="ec-fila"><span class="ec-cara" /><span class="ec-burbuja" style={{ '--w': `${w}%` }} /></li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- Belleza 43. Tus emojis más usados, a un toque
const CLAVE_EMOJIS = (uid) => `fbe-emojis-equipo:${uid || ''}`;
const DE_ENTRADA = ['💪', '🔥', '👏', '❤\ufe0f', '🙌', '😂'];
const RE_EMOJI = /\p{Extended_Pictographic}(\u200d\p{Extended_Pictographic}|\ufe0f)*/gu;
export function apuntarEmojis(uid, texto) {
  const usados = String(texto || '').match(RE_EMOJI);
  if (!usados?.length) return;
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE_EMOJIS(uid)) || '{}');
    for (const e of usados) c[e] = (c[e] || 0) + 1;
    const top = Object.fromEntries(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 24));
    localStorage.setItem(CLAVE_EMOJIS(uid), JSON.stringify(top));
  } catch { /* sin almacenamiento */ }
}
export function EmojisRapidos({ alElegir }) {
  const { api } = useApp();
  const lista = useMemo(() => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CLAVE_EMOJIS(api.uid())) || '{}'); } catch { /* */ }
    const mios = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([e]) => e);
    return [...new Set([...mios, ...DE_ENTRADA])].slice(0, 6);
  }, []);
  return (
    <div class="emoji-rapidos" role="group" aria-label="Tus emojis más usados">
      {lista.map((e) => <button key={e} type="button" class="er-emoji" aria-label={`Añadir ${e}`} onMouseDown={(ev) => ev.preventDefault()} onClick={() => alElegir(e)}>{e}</button>)}
    </div>
  );
}

// ---------------------------------------------------------------- Belleza 36. Un punto en las pestañas de Equipo con algo nuevo
// Un reto o una pregunta del equipo de después de la última vez que abriste su pestaña (en este móvil; la primera vez, desde que
// entraste). Devuelve punto(k)
const clavePestana = (uid, k) => `fbe-equipo-pestana:${uid || ''}:${k}`;
export function usePuntosPestanas({ vista, desde = null, cambios = 0 }) {
  const { api } = useApp();
  const c = useComunidad114();
  const uid = api.uid();
  const nov = useCarga(() => c.novedadesPestanas().catch(() => null), [cambios]);
  const leer = (k) => { try { return localStorage.getItem(clavePestana(uid, k)); } catch { return null; } };
  const [vistas, setVistas] = useState(() => ({ retos: leer('retos'), preguntas: leer('preguntas') }));
  useEffect(() => {
    if (vista !== 'retos' && vista !== 'preguntas') return;
    const t = new Date().toISOString();
    try { localStorage.setItem(clavePestana(uid, vista), t); } catch { /* sin almacenamiento */ }
    setVistas((v) => ({ ...v, [vista]: t }));
  }, [vista]);
  return (k) => k !== vista && !!nov.datos?.[k] && nov.datos[k] > (vistas[k] || desde || '');
}
