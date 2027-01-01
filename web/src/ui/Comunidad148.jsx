// (148, 20/12/2026) La comunidad, tanda B2 (sexta parte): compartir y cocinar juntos. En el muro: la tarjeta de una guía o de
// un protocolo compartidos, la marca de las fotos de una quedada o de la receta de la semana, y arriba «La guía de la semana» y
// «Cocinamos la misma». En cada evento ya empezado, el álbum de la quedada. En el Panel del coach, elegir lo de la semana.
// Sin la 148, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { useComunidad114 } from './ComunidadTanda2.jsx';
import { reducirFoto } from './FotoPerfil.jsx';
import { MAX_POST } from '../logica/comunidad.js';
import { tarjetaAdjunto, porQueValido, MAX_POR_QUE, textoComentarios, textoHechas, fotosQuedadaAbiertas, fotosDe, textoFotos, MAX_FOTOS_QUEDADA } from '../logica/comunidad-148.js';

export function useCon148() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con148().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}
// (las fotos de todos los eventos y de la receta, una vez cada pocos segundos aunque haya varias tarjetas)
let cache = null;
const fotos148 = (c19, v) => {
  if (!cache || cache.v !== v || Date.now() - cache.t > 5000) cache = { v, t: Date.now(), p: c19.fotos148().catch(() => []) };
  return cache.p;
};
const olvidarFotos = () => { cache = null; };

// Una foto del muro, en pequeño (o en grande, en su hoja)
function Foto148({ ruta, clase = 'c48-mini', alt = '' }) {
  const { api } = useApp();
  const url = useCarga(() => (ruta ? api.urlFotoComunidad(ruta).catch(() => null) : Promise.resolve(null)), [ruta]);
  return url.datos ? <img class={clase} src={url.datos} alt={alt} loading="lazy" /> : <span class={`${clase} c48-sin`} aria-hidden="true"><Icono n="imagen" /></span>;
}

// Las fotos en fila; al tocar una, en grande
function Tira({ fotos, etiqueta, alAbrir = null }) {
  const [vista, setVista] = useState(null);
  if (!fotos.length) return null;
  return (
    <>
      <ul class="lista c48-tira" aria-label={etiqueta}>
        {fotos.slice(0, 8).map((x) => (
          <li key={x.post_id}>
            <button type="button" class="c48-tira-b" aria-label={`Foto de ${x.yo ? 'ti' : x.nombre}`} onClick={() => setVista(x)}><Foto148 ruta={x.foto_ruta} /></button>
          </li>
        ))}
        {fotos.length > 8 && <li class="c48-mas mini">{`+${fotos.length - 8}`}</li>}
      </ul>
      {vista && (
        <Hoja titulo={vista.yo ? 'Tu foto' : `La foto de ${vista.nombre}`} alCerrar={() => setVista(null)}>
          <div class="pila">
            <Foto148 ruta={vista.foto_ruta} clase="c48-grande" alt={vista.yo ? 'Tu foto' : `La foto de ${vista.nombre}`} />
            {alAbrir && <button type="button" class="btn" onClick={() => { const id = vista.post_id; setVista(null); alAbrir(id); }}><Icono n="equipo" /> Ver la publicación</button>}
          </div>
        </Hoja>
      )}
    </>
  );
}

// Elegir una foto (de la cámara o del carrete), con unas palabras si quiere, y subirla
function HojaFoto148({ lobo = null, titulo, ayuda, ejemplo, alSubir, alCerrar }) {
  const { aviso } = useApp();
  const [foto, setFoto] = useState(null);
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const elegir = async (e) => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    try { const blob = await reducirFoto(f); setFoto({ blob, url: URL.createObjectURL(blob) }); } catch (err) { aviso(err.message, 'error'); }
  };
  const subir = (e) => {
    e.preventDefault();
    if (!foto) { aviso('Elige una foto', 'error'); return; }
    una(async () => { try { await alSubir(foto.blob, texto); alCerrar(); } catch (err) { aviso(err.message, 'error'); } });
  };
  return (
    <Hoja titulo={titulo} alCerrar={alCerrar}>
      <form class="pila" onSubmit={subir}>
        <p class="peq secundario">{ayuda}</p>
        {foto ? <img class="c48-grande" src={foto.url} alt="La foto que vas a subir" /> : lobo && <LoboCom id={lobo} />}
        <label class="btn c48-elegir"><Icono n="camara" /> {foto ? 'Cambiar la foto' : 'Elegir una foto'}
          <input type="file" accept="image/*" class="sr" onChange={elegir} /></label>
        <div class="campo"><label for="c48-texto">Unas palabras (si quieres)</label>
          <textarea id="c48-texto" class="area" rows={2} maxLength={MAX_POST} value={texto} placeholder={ejemplo} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <button class="btn btn-primario" disabled={ocupado || !foto}><Icono n="enviar" /> Compartir la foto</button>
      </form>
    </Hoja>
  );
}

// ---------- 1. Lo que lleva pegado una publicación ----------
export function TarjetaAdjunto({ post, coach = false }) {
  const t = tarjetaAdjunto(post?.adjunto);
  const [guia, setGuia] = useState(null);   // { HojaGuia }
  if (!t) return null;
  const abrir = async () => {
    if (t.tipo === 'protocolo') { location.hash = t.enlace; return; }
    try { const { HojaGuia } = await import('./Guias.jsx'); setGuia({ HojaGuia }); } catch { location.hash = t.enlace; }
  };
  return (
    <div class={t.tipo === 'guia' ? 'c48-adjunto c48-guia' : 'c48-adjunto c48-protocolo'}>
      <span class="c48-adj-ico" aria-hidden="true"><Icono n={t.tipo === 'guia' ? 'documento' : 'sol'} /></span>
      <span class="pila-xs c48-adj-texto">
        <span class="mini c48-adj-k">{t.etiqueta}</span>
        <strong class="c48-adj-t">{t.titulo}</strong>
        {t.sub && <span class="mini secundario">{t.sub}</span>}
      </span>
      {(t.tipo === 'guia' || !coach) && <button type="button" class="btn btn-peq c48-adj-b" onClick={(ev) => { ev.stopPropagation(); abrir(); }}>{t.tipo === 'guia' ? 'Abrir la guía' : 'Ver el protocolo'}</button>}
      {guia && <guia.HojaGuia guia={{ clave: t.clave, titulo: t.titulo }} alCerrar={() => setGuia(null)} />}
    </div>
  );
}
// La marca de una foto de una quedada o de la receta de la semana
export function MarcaFoto148({ post }) {
  if (post?.evento_id) return <span class="chip c48-marca"><Icono n="calendario" /> De una quedada del equipo</span>;
  if (post?.cocinada_id) return <span class="chip c48-marca c48-marca-receta"><Icono n="receta" /> Ha hecho la receta de la semana</span>;
  return null;
}

// ---------- 2. Arriba del muro: la guía de la semana y «Cocinamos la misma» ----------
export function SemanaEquipo({ coach = false, cambios = 0, alAbrir = null }) {
  const c19 = useComunidad1219();
  const con148 = useCon148();
  const [v, setV] = useState(0);
  const sem = useCarga(() => (con148 ? c19.semana148() : Promise.resolve(null)), [con148, cambios, v]);
  const fotos = useCarga(() => (con148 && sem.datos?.receta ? fotos148(c19, v) : Promise.resolve([])), [con148, sem.datos?.receta?.receta_id, v]);
  const s = sem.datos;
  if (!con148 || !s || (!s.guia && !s.receta)) return null;
  const recargar = () => { olvidarFotos(); setV((n) => n + 1); };
  return (
    <div class="c48-semana pila-s">
      {s.guia && <GuiaSemana g={s.guia} alAbrir={alAbrir} />}
      {s.receta && <RecetaSemana r={s.receta} coach={coach} fotos={fotosDe(fotos.datos || [], 'receta', s.receta.receta_id)} alAbrir={alAbrir} alCambiar={recargar} />}
    </div>
  );
}
function GuiaSemana({ g, alAbrir }) {
  const [guia, setGuia] = useState(null);
  const abrir = async () => { try { const { HojaGuia } = await import('./Guias.jsx'); setGuia({ HojaGuia }); } catch { location.hash = `#aprende/guia/${encodeURIComponent(g.clave)}`; } };
  return (
    <section class="c48-tarjeta c48-guia-sem" aria-labelledby="c48-gs-t">
      <div class="c48-cab">
        <span class="c48-sello" aria-hidden="true"><Icono n="documento" /></span>
        <span class="pila-xs"><span class="mini c48-k">La guía de la semana</span><strong id="c48-gs-t" class="c48-t">{g.titulo}</strong>
          {g.subtitulo && <span class="mini secundario">{g.subtitulo}</span>}</span>
      </div>
      {g.texto && <p class="peq c48-porque">{g.texto}</p>}
      <div class="fila c48-botones">
        <button type="button" class="btn btn-peq btn-primario" onClick={abrir}><Icono n="documento" /> Abrir la guía</button>
        {g.post_id && alAbrir && <button type="button" class="btn btn-peq" onClick={() => alAbrir(g.post_id)}><Icono n="mensaje" /> {textoComentarios(Number(g.comentarios) || 0)}</button>}
      </div>
      {guia && <guia.HojaGuia guia={{ clave: g.clave, titulo: g.titulo }} alCerrar={() => setGuia(null)} />}
    </section>
  );
}
function RecetaSemana({ r, coach, fotos, alAbrir, alCambiar }) {
  const { aviso } = useApp();
  const c = useComunidad114();
  const c19 = useComunidad1219();
  const foto = useCarga(() => c.fotoReceta(r.receta_id).catch(() => null), [r.receta_id]);
  const [hoja, setHoja] = useState(false);
  const cifras = [['kcal', r.kcal, 'kcal'], ['prot', r.proteina_g, 'g prot.'], ['min', r.minutos, 'min']].filter(([, x]) => x != null);
  return (
    <section class="c48-tarjeta c48-receta-sem" aria-labelledby="c48-rs-t">
      <div class="c48-cab c48-cab-receta">
        {foto.datos ? <img class="c48-receta-foto" src={foto.datos} alt="" loading="lazy" /> : <span class="c48-sello c48-sello-receta" aria-hidden="true"><Icono n="receta" /></span>}
        <span class="pila-xs"><span class="mini c48-k">Cocinamos la misma</span><strong id="c48-rs-t" class="c48-t">{r.nombre}</strong>
          {cifras.length > 0 && <span class="mini secundario num">{cifras.map(([k, x, u]) => `${String(Math.round(Number(x))).replace('.', ',')} ${u}`).join(' · ')}</span>}</span>
      </div>
      {r.texto && <p class="peq c48-porque">{r.texto}</p>}
      <p class="mini secundario c48-hechas">{textoHechas(Number(r.hechas) || 0, !!r.yo)}</p>
      <Tira fotos={fotos} etiqueta="Las fotos de quien la ha hecho" alAbrir={alAbrir} />
      {!coach && !r.yo && <button type="button" class="btn btn-peq btn-primario c48-hecha" onClick={() => setHoja(true)}><Icono n="camara" /> La he hecho</button>}
      {hoja && (
        <HojaFoto148 lobo="cocinamos" titulo="La he hecho" ayuda={`Sube una foto de tu «${r.nombre}»: la ve el equipo en el muro, con tu nombre. Una por semana.`} ejemplo="Me ha salido de diez"
          alSubir={async (blob, texto) => { await c19.subirFotoReceta(blob, texto); aviso('Foto compartida: el equipo ya la ve'); alCambiar(); }} alCerrar={() => setHoja(false)} />
      )}
    </section>
  );
}

// ---------- 3. El álbum de la quedada (en la tarjeta del evento) ----------
export function FotosQuedada({ e, coach = false, gestiona = false, alCambiar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con148 = useCon148();
  const [v, setV] = useState(0);
  const [hoja, setHoja] = useState(false);
  const empezado = !!e && Date.parse(e.empieza_en) <= Date.now();
  const datos = useCarga(() => (con148 && empezado ? fotos148(c19, v) : Promise.resolve(null)), [con148, empezado, v, e?.id]);
  if (!con148 || !empezado || !datos.datos) return null;
  const fotos = fotosDe(datos.datos, 'quedada', e.id);
  const mias = fotos.filter((x) => x.yo).length;
  const puede = fotosQuedadaAbiertas(e, { coach, organiza: gestiona, voy: e.miRespuesta === true }) && mias < MAX_FOTOS_QUEDADA;
  if (!fotos.length && !puede) return null;
  return (
    <div class="c48-album pila-xs">
      <span class="peq c48-album-t"><Icono n="camara" class="ieq-16" /> {fotos.length ? `Fotos de la quedada · ${textoFotos(fotos.length)}` : 'Fotos de la quedada'}</span>
      <Tira fotos={fotos} etiqueta="Fotos de la quedada" />
      {puede && <button type="button" class="btn btn-peq c48-anadir" onClick={() => setHoja(true)}><Icono n="mas" /> Añadir una foto</button>}
      {hoja && (
        <HojaFoto148 lobo="album" titulo="Una foto de la quedada" ayuda={`La ve el equipo en el muro y en el álbum de «${e.titulo}», con tu nombre. Hasta tres tuyas, hasta tres días después.`}
          ejemplo={coach ? 'Gracias por venir' : '¡Qué buena quedada!'}
          alSubir={async (blob, texto) => { await c19.subirFotoQuedada(e.id, blob, texto || (coach ? `Fotos de «${e.titulo}»` : '')); aviso('Foto subida al álbum de la quedada'); olvidarFotos(); setV((n) => n + 1); alCambiar?.(); }}
          alCerrar={() => setHoja(false)} />
      )}
    </div>
  );
}

// ---------- 4. El coach, en su Panel: lo de la semana ----------
export function Panel148() {
  const con148 = useCon148();
  if (!con148) return null;
  return <SemanaCoach />;
}
function SemanaCoach() {
  const { aviso, backend } = useApp();
  const c19 = useComunidad1219();
  const [v, setV] = useState(0);
  const sem = useCarga(() => c19.semana148(), [v]);
  const opciones = useCarga(async () => {
    const { listaGuias } = await import('../datos/guias.js');
    const [guias, recetas] = await Promise.all([listaGuias({ backend }).catch(() => []), backend.select('recetas', { eq: { para_todos: true }, cols: 'id,nombre', order: [['nombre', 'asc']] }).catch(() => [])]);
    return { guias: guias.filter((g) => g.publicada !== false), recetas };
  }, []);
  const [guia, setGuia] = useState('');
  const [porque, setPorque] = useState('');
  const [receta, setReceta] = useState('');
  const [palabras, setPalabras] = useState('');
  const [ocupado, una] = useUnaVez();
  const s = sem.datos;
  const o = opciones.datos;
  if (!s || !o) return null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); aviso(ok); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  const ponerGuia = (e) => {
    e.preventDefault();
    if (!guia) { aviso('Elige una guía', 'error'); return; }
    if (!porQueValido(porque)) { aviso(`Cuenta por qué esta guía, entre 3 y ${MAX_POR_QUE} letras`, 'error'); return; }
    hacer(async () => { await c19.ponerGuiaSemana(guia, porque); setGuia(''); setPorque(''); }, 'Guía de la semana puesta: sale arriba del muro y como aviso');
  };
  const ponerReceta = (e) => {
    e.preventDefault();
    if (!receta) { aviso('Elige una receta', 'error'); return; }
    if (!porQueValido(palabras, false)) { aviso(`Unas palabras, entre 3 y ${MAX_POR_QUE} letras`, 'error'); return; }
    hacer(async () => { await c19.ponerRecetaSemana(receta, palabras); setReceta(''); setPalabras(''); }, 'Receta de la semana puesta');
  };
  return (
    <section class="panel panel-pad pila c48-panel" aria-labelledby="c48-panel-t">
      <h3 id="c48-panel-t" class="c48-panel-t">📌 La semana del equipo</h3>
      <p class="mini terciario">Una guía para comentarla entre todos y una receta para que la cocine quien quiera y suba su foto. Valen hasta el domingo.</p>
      <div class="pila-s c48-panel-b">
        <strong class="peq">La guía de la semana</strong>
        {s.guia ? (
          <div class="fila c48-actual"><span class="peq">{`«${s.guia.titulo}»`}</span>
            <button type="button" class="btn-texto" disabled={ocupado} onClick={() => hacer(() => c19.quitarSemana('guia'), 'Quitada (su aviso sigue en el muro)')}>Quitar</button></div>
        ) : null}
        {o.guias.length ? (
          <form class="pila-s" onSubmit={ponerGuia}>
            <div class="campo"><label for="c48-guia">{s.guia ? 'Cambiarla por' : 'Qué guía'}</label>
              <select id="c48-guia" class="entrada" value={guia} onChange={(e) => setGuia(e.currentTarget.value)}>
                <option value="">Elige una guía</option>
                {o.guias.map((g) => <option key={g.id} value={g.id}>{g.titulo}</option>)}
              </select></div>
            <div class="campo"><label for="c48-porque">Por qué esta guía</label>
              <textarea id="c48-porque" class="area" rows={2} maxLength={MAX_POR_QUE} value={porque} placeholder="Esta semana hablamos del pecho: ¿qué ejercicio os funciona?" onInput={(e) => setPorque(e.currentTarget.value)} />
              <span class="ayuda">Sale arriba del muro y como aviso, para comentarla ahí.</span></div>
            <button class="btn btn-peq btn-primario" disabled={ocupado}>Ponerla</button>
          </form>
        ) : <p class="mini secundario">Aún no hay guías publicadas en Aprende.</p>}
      </div>
      <div class="pila-s c48-panel-b">
        <strong class="peq">Cocinamos la misma</strong>
        {s.receta ? (
          <div class="fila c48-actual"><span class="peq">{`«${s.receta.nombre}» · ${textoHechas(Number(s.receta.hechas) || 0)}`}</span>
            <button type="button" class="btn-texto" disabled={ocupado} onClick={() => hacer(() => c19.quitarSemana('receta'), 'Receta de la semana quitada')}>Quitar</button></div>
        ) : null}
        {o.recetas.length ? (
          <form class="pila-s" onSubmit={ponerReceta}>
            <div class="campo"><label for="c48-receta">{s.receta ? 'Cambiarla por' : 'Qué receta (del recetario del equipo)'}</label>
              <select id="c48-receta" class="entrada" value={receta} onChange={(e) => setReceta(e.currentTarget.value)}>
                <option value="">Elige una receta</option>
                {o.recetas.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select></div>
            <div class="campo"><label for="c48-palabras">Unas palabras (si quieres)</label>
              <textarea id="c48-palabras" class="area" rows={2} maxLength={MAX_POR_QUE} value={palabras} placeholder="La hacemos todos y subimos la foto" onInput={(e) => setPalabras(e.currentTarget.value)} /></div>
            <button class="btn btn-peq btn-primario" disabled={ocupado}>Ponerla</button>
          </form>
        ) : <p class="mini secundario">El recetario del equipo está vacío: marca alguna receta como «para todos».</p>}
      </div>
    </section>
  );
}
