import { PictoEjercicio } from '../Pictograma.jsx';
import { useEffect, useRef, useState } from 'preact/hooks';
import { GuiasCoach, ElegirFicha } from '../Guias.jsx';
import { CabeceraGrande, useUnaVez, Pestanas, Siluetas, useApp, useCarga, Icono, Cargando, Hoja, Vacio, usePreferencia } from '../comunes.jsx';
import { BandaDemo } from '../App.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenGrupo, imagenEjercicio } from '../../logica/imagenes.js';
import { GRUPOS, NOMBRE_GRUPO, conPrincipal, TIPOS_EJERCICIO, CATEGORIAS_RECURSO, NOMBRE_CATEGORIA } from '../../logica/calculos.js';
import { FAQ } from '../../datos/faq.js';
// (belleza 5.42) los grupos musculares por zonas, en el orden de siempre dentro de cada una
const ZONAS_GRUPOS = [['pectoral', 'espalda', 'deltoides', 'biceps', 'triceps', 'antebrazo'], ['cuadriceps', 'gluteo', 'isquiotibiales', 'aductores', 'gemelo'], ['abdominales', 'lumbares']];
import { RecetasBiblioteca } from './ComidasCoach.jsx';
import { HojaTecnica } from '../tecnica/Frases.jsx';
import { CampoVideo } from '../YouTube.jsx';
import { perezoso } from '../perezoso.jsx';
// (24/12/2026) el directorio de gimnasios de España y dónde entrena cada atleta
const Maquinas = perezoso(() => import('./Maquinas.jsx'), 'Maquinas', { mientras: () => <Cargando /> });
const Gimnasios = perezoso(() => import('./Gimnasios.jsx'), 'Gimnasios', { mientras: () => <Cargando /> });
const MaterialEjercicio = perezoso(() => import('../MaterialEjercicio.jsx'), 'MaterialEjercicio', { mientras: null });
import { CanalYoutubeCoach, MasVistosEquipo } from '../Videos.jsx';
import { esYoutube, textoDirecto, enlaceParaGuardar } from '../../logica/youtube.js';
import { fechaMadrid, sumarDias, instanteMadrid } from '../../logica/fechas.js';

const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Biblioteca({ peticion = null } = {}) {
  const [vista, setVista] = useState(peticion?.vista || 'ejercicios');
  const [ficha, setFicha] = useState(null);          // un ejercicio abierto desde una máquina: { e, todos }
  useEffect(() => { if (peticion) setVista(peticion.vista || 'ejercicios'); }, [peticion?.id]);
  return (
    <div class="contenido coach">
      <CabeceraGrande>
        <div class="titulo"><h1>Biblioteca</h1><div class="sub">{vista === 'ejercicios' ? 'Ejercicios, técnica y alternativas' : vista === 'recetas' ? 'Tus recetas, con su foto, macros e ingredientes' : vista === 'guias' ? 'Tus guías por grupo muscular y la ficha de cada ejercicio' : vista === 'gimnasios' ? 'Dónde entrena cada uno y qué hay allí' : vista === 'maquinas' ? 'Las de cada marca y qué se hace en ellas' : 'Guías, enlaces y preguntas frecuentes para tus atletas'}</div></div>
      </CabeceraGrande>
      <BandaDemo />
      <Pestanas opciones={[['ejercicios', 'Ejercicios'], ['recetas', 'Recetas'], ['guias', 'Guías'], ['gimnasios', 'Gimnasios'], ['maquinas', 'Máquinas'], ['recursos', 'Recursos']]} valor={vista} alCambiar={setVista} etiqueta="Biblioteca" idBase="bib" />
      <div class="pestana-panel" role="tabpanel" id="bib-panel" aria-labelledby={`bib-${vista}`} key={vista}>
        {vista === 'ejercicios' ? <Ejercicios peticion={peticion} /> : vista === 'recetas' ? <RecetasBiblioteca /> : vista === 'guias' ? <GuiasCoach /> : vista === 'gimnasios' ? <Gimnasios /> : vista === 'maquinas' ? <Maquinas alEjercicio={(e, todos) => setFicha({ e, todos })} /> : <Recursos />}
      </div>
      {ficha && <EditarEjercicio ejercicio={ficha.e} todos={ficha.todos} porId={Object.fromEntries(ficha.todos.map((x) => [x.id, x]))} alCerrar={() => setFicha(null)} />}
    </div>
  );
}

function Ejercicios({ peticion = null }) {
  const { api } = useApp();
  const lista = useCarga(() => api.biblioteca(), []);
  const [q, setQ] = useState('');
  const [grupo, setGrupo] = useState(null);
  const [editar, setEditar] = useState(null);
  const todos = lista.datos || [];
  const porId = Object.fromEntries(todos.map((e) => [e.id, e]));
  // La búsqueda rápida puede pedir abrir un ejercicio (o uno nuevo) en cuanto llegue la lista
  const atendida = useRef(null);
  useEffect(() => {
    if (!peticion?.ejercicioId || atendida.current === peticion.id || !lista.datos) return;
    atendida.current = peticion.id;
    if (peticion.ejercicioId === 'nuevo') setEditar({});
    else if (porId[peticion.ejercicioId]) setEditar(porId[peticion.ejercicioId]);
  }, [peticion?.id, lista.datos]);
  const vista = todos.filter((e) => (!grupo || e.grupos_musculares?.[0] === grupo) && (!q || normal(e.nombre).includes(normal(q))));
  return (
    <>
      <div class="separa">
        <div class="buscador" style="flex:1"><Icono n="buscar" /><input class="entrada" type="search" aria-label="Buscar ejercicio" placeholder={`Buscar en ${todos.length} ejercicios`} value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
        <button class="btn btn-primario" onClick={() => setEditar({})}><Icono n="mas" /><span class="solo-ancho">Nuevo ejercicio</span><span class="sr">Nuevo ejercicio</span></button>
      </div>
      <div class="selector-chips" role="group" aria-label="Grupo muscular principal">
        <button aria-pressed={!grupo ? 'true' : 'false'} onClick={() => setGrupo(null)}>Todos</button>
        {GRUPOS.map(([g, n]) => <button key={g} aria-pressed={grupo === g ? 'true' : 'false'} onClick={() => setGrupo(g)}>{n}</button>)}
      </div>
      {/* (imágenes) con un grupo elegido, su estatua y cuántos ejercicios tiene */}
      {grupo && lista.datos && hayImagen(imagenGrupo(grupo)) && (
        <div class="cab-ilu biblioteca-grupo-ilu">
          <p><strong>{NOMBRE_GRUPO[grupo]}</strong><span>{vista.length === 1 ? '1 ejercicio' : `${vista.length} ejercicios`}{q ? ' con esa búsqueda' : ' como grupo principal'}</span></p>
          <Imagen key={grupo} id={imagenGrupo(grupo)} clase="cab-ilu-img" tamanos="12rem" />
        </div>
      )}
      {lista.cargando && !lista.datos ? <Siluetas forma="lista" n={8} texto="Cargando la biblioteca" /> : (
        <div class="panel"><ul class="lista lista-larga">
          {vista.map((e) => (
            <li key={e.id}>
              <button class="dia fila-biblioteca" onClick={() => setEditar(e)}>
                {/* (imágenes, ejercicios) su figura en miniatura; sin ella, el pictograma del patrón */}
                <Imagen id={imagenEjercicio(e)} clase="miniatura-ej" tamanos="48px" alternativa={<PictoEjercicio ejercicio={e} />} />
                <span>
                  <span class="nombre" style={e.activo === false ? 'color:var(--tinta-3)' : ''}>{e.nombre}{e.activo === false ? ' (oculto)' : ''}</span><br />
                  <span class="detalle" data-g={(e.grupos_musculares || [])[0] || undefined}>{(e.grupos_musculares || []).map((g) => NOMBRE_GRUPO[g]).join(', ') || 'Sin grupo'}{(e.alternativas || []).length ? `; ${e.alternativas.length} alternativa${e.alternativas.length > 1 ? 's' : ''}` : ''}</span>
                </span>
                {e.video_url ? <Icono n="video" width="20" height="20" titulo="Tiene vídeo" /> : <span />}
              </button>
            </li>
          ))}
          {!vista.length && <li><Vacio ilustracion="filtro" imagen="vacio-buscar" titulo="Ningún ejercicio coincide" accion={<button class="btn btn-peq" onClick={() => { setQ(''); setGrupo(null); }}>Ver todos</button>}>Prueba con otro nombre o con otro grupo muscular.</Vacio></li>}
        </ul></div>
      )}
      {editar && <EditarEjercicio ejercicio={editar} todos={todos} porId={porId} alCerrar={(cambio) => { setEditar(null); if (cambio) lista.recargar(true); }} />}
    </>
  );
}

function EditarEjercicio({ ejercicio, todos, porId, alCerrar }) {
  const [tecnica, setTecnica] = useState(false);
  const { api, aviso } = useApp();
  const nuevo = !ejercicio.id;
  const [f, setF] = useState({
    nombre: ejercicio.nombre || '', grupos: ejercicio.grupos_musculares || [], tipo: ejercicio.tipo || [], rango_reps: ejercicio.rango_reps || '',
    video_url: ejercicio.video_url || '', instrucciones: ejercicio.instrucciones || '', errores: ejercicio.errores || '',
    alternativas: (ejercicio.alternativas || []).filter((id) => porId[id]), activo: ejercicio.activo !== false,
    por_tiempo: !!ejercicio.por_tiempo,
  });
  // (091) «Se mide en segundos» (la plancha): solo si la base tiene la columna (con la 091)
  const con091 = useCarga(() => api.esencial091().catch(() => null), []);
  const [buscar, setBuscar] = useState('');
  const alternar = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const candidatos = buscar.trim() ? todos.filter((e) => e.id !== ejercicio.id && !f.alternativas.includes(e.id) && normal(e.nombre).includes(normal(buscar))).slice(0, 8) : [];
  const [ocupado, una] = useUnaVez();
  function guardar(e) { e.preventDefault(); una(guardarYa); }
  async function guardarYa() {
    const fila = {
      nombre: f.nombre.trim(), grupos_musculares: f.grupos, tipo: f.tipo, rango_reps: f.rango_reps.trim() || null,
      video_url: f.video_url.trim() || null, instrucciones: f.instrucciones.trim() || null, errores: f.errores.trim() || null,
      alternativas: f.alternativas, activo: f.activo,
      ...(con091.datos === true ? { por_tiempo: f.por_tiempo } : {}),
    };
    try {
      if (nuevo) await api.crear('ejercicios', fila); else await api.actualizar('ejercicios', ejercicio.id, fila);
      aviso(nuevo ? 'Ejercicio creado' : 'Ejercicio guardado'); alCerrar(true);
    } catch (err) { aviso(err.message, 'error'); }
  }
  return (
    <Hoja titulo={nuevo ? 'Nuevo ejercicio' : 'Editar ejercicio'} alCerrar={() => alCerrar(false)} ancho={680}>
      <form class="pila" onSubmit={guardar}>
        <div class="campo"><label for="ej-nombre">Nombre</label><input id="ej-nombre" class="entrada" required value={f.nombre} onInput={(e) => setF({ ...f, nombre: e.currentTarget.value })} /></div>
        {!nuevo && <MaterialEjercicio ejercicio={ejercicio} />}
        <div class="campo">
          <span class="etq">Grupos musculares</span>
          <span class="ayuda">El principal cuenta 1 serie; cada secundario, media. Marca de secundario solo un músculo que mueva su articulación con carga (el tríceps en un press), no uno que solo estabiliza (el glúteo en un remo).</span>
          {/* (5/12/2026, belleza 5.42 y 5.43) por zonas (tren superior, tren inferior y tronco), y el principal con su estrella */}
          <div class="fb5-zonas">
            {ZONAS_GRUPOS.map((zona, z) => (
              <div class="fila-envolver" key={z}>
                {GRUPOS.filter(([g]) => zona.includes(g)).map(([g, n]) => {
                  const i = f.grupos.indexOf(g);
                  return <button type="button" key={g} data-g={g} class={`chip ${i === 0 ? 'morado' : ''}`} style="min-height:36px;cursor:pointer" aria-pressed={i >= 0 ? 'true' : 'false'} onClick={() => alternar('grupos', g)}>{i >= 0 && <Icono n={i === 0 ? 'estrella' : 'hecho'} />}{n}</button>;
                })}
              </div>
            ))}
          </div>
          {f.grupos.length > 1 && (
            <label class="fila fb4-principal" style="gap:8px;align-items:center;margin-top:6px">
              <span class="peq">Principal:</span>
              <select class="selector" aria-label="Grupo muscular principal" value={f.grupos[0]} onChange={(e) => setF({ ...f, grupos: conPrincipal(f.grupos, e.currentTarget.value) })}>
                {f.grupos.map((g) => <option key={g} value={g}>{NOMBRE_GRUPO[g]}</option>)}
              </select>
              <span class="mini terciario">cuenta 1 serie; {f.grupos.slice(1).map((g) => NOMBRE_GRUPO[g]).join(', ')}, media</span>
            </label>
          )}
        </div>
        <div class="rejilla-campos">
          <div class="campo">
            <span class="etq">Tipo</span>
            <div class="fila-envolver">
              {TIPOS_EJERCICIO.map(([t, n]) => <button type="button" key={t} class="chip" style="min-height:36px;cursor:pointer" aria-pressed={f.tipo.includes(t) ? 'true' : 'false'} onClick={() => alternar('tipo', t)}>{f.tipo.includes(t) && <Icono n="hecho" />}{n}</button>)}
            </div>
            <span class="ayuda">En los básicos, el atleta ve las series de aproximación.</span>
          </div>
          <div class="campo"><label for="ej-rango">Rango recomendado</label><input id="ej-rango" class="entrada" value={f.rango_reps} placeholder="Fuerza 1–5, hipertrofia 6–12" onInput={(e) => setF({ ...f, rango_reps: e.currentTarget.value })} /></div>
        </div>
        <div class="campo">
          <span class="etq">Alternativas equivalentes</span>
          <span class="ayuda">Las que el atleta puede elegir con «Cambiar» si la máquina está ocupada.</span>
          {f.alternativas.length > 0 && (
            <div class="fila-envolver">
              {f.alternativas.map((id) => <button type="button" key={id} class="chip morado fb5-alt-chip" style="min-height:34px;cursor:pointer" onClick={() => alternar('alternativas', id)} aria-label={`Quitar ${porId[id]?.nombre}`}>{porId[id] && <PictoEjercicio ejercicio={porId[id]} clase="fb5-picto-alt" />}{porId[id]?.nombre}<Icono n="cerrar" /></button>)}
            </div>
          )}
          <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" aria-label="Buscar una alternativa" placeholder="Añadir alternativa" value={buscar} onInput={(e) => setBuscar(e.currentTarget.value)} /></div>
          {candidatos.length > 0 && (
            <div class="lista-elegir">
              {candidatos.map((e) => (
                <button type="button" key={e.id} onClick={() => { alternar('alternativas', e.id); setBuscar(''); }}>
                  <span style="font-weight:600">{e.nombre}</span><span class="mini terciario">{(e.grupos_musculares || []).map((g) => NOMBRE_GRUPO[g]).join(', ')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <CampoVideo id="ej-video" valor={f.video_url} alCambiar={(x) => setF((g) => ({ ...g, video_url: x }))} />
        <div class="campo"><label for="ej-inst">Claves de la técnica</label><textarea id="ej-inst" class="area" style="min-height:140px" value={f.instrucciones} onInput={(e) => setF({ ...f, instrucciones: e.currentTarget.value })} /></div>
        <div class="campo"><label for="ej-err">Errores comunes</label><textarea id="ej-err" class="area" style="min-height:100px" value={f.errores} onInput={(e) => setF({ ...f, errores: e.currentTarget.value })} /></div>
        {con091.datos === true && <label class="casilla"><input type="checkbox" checked={f.por_tiempo} onChange={(e) => setF({ ...f, por_tiempo: e.currentTarget.checked })} /><span>Se mide en segundos (como la plancha): la pauta va en segundos y el atleta apunta segundos, no repeticiones</span></label>}
        {!nuevo && <label class="casilla"><input type="checkbox" checked={!f.activo} onChange={(e) => setF({ ...f, activo: !e.currentTarget.checked })} /><span>Ocultar al elegir ejercicios (se mantiene en los programas que ya lo usan)</span></label>}
        <button class="btn btn-primario btn-grande" disabled={ocupado}>Guardar</button>
      </form>
      {/* (057) su ficha de técnica, de las guías: aparte del formulario, se guarda al elegirla */}
      {!nuevo && ejercicio.id && <ElegirFicha ejercicio={ejercicio} />}
      {/* v0.59: la técnica del ejercicio (puntos clave, frases y vídeo modelo), aparte del formulario: se guarda al momento */}
      {!nuevo && ejercicio.id && <button type="button" class="btn" style="justify-self:start" onClick={() => setTecnica(true)} aria-haspopup="dialog"><Icono n="video" /> Puntos clave, frases y vídeo modelo</button>}
      {tecnica && <HojaTecnica ejercicio={ejercicio} inicial="modelo" alCerrar={() => setTecnica(false)} />}
    </Hoja>
  );
}

// Recursos para los atletas: guías, enlaces y preguntas frecuentes (para todos o para uno en concreto)
function Recursos() {
  const { api, aviso } = useApp();
  const lista = useCarga(() => api.recursos(), []);
  const atletas = useCarga(() => api.atletas(), []);
  const [editar, setEditar] = useState(null);
  const [cargando, setCargando] = useState(false);
  const todos = lista.datos || [];
  const nombreAtleta = (id) => (atletas.datos || []).find((a) => a.id === id)?.nombre;
  const hayFaq = todos.some((r) => r.categoria === 'faq');
  // Las de la app que aún no tiene (al actualizar la app llegan preguntas nuevas: se ofrecen sin tocar las suyas)
  const [descartadas, setDescartadas] = usePreferencia('fbe-faq-descartadas', []);
  const faltan = FAQ.map((x, i) => [...x, i]).filter(([t]) => !todos.some((r) => r.categoria === 'faq' && r.titulo === t) && !(hayFaq && descartadas.includes(t)));
  return (
    <>
      <div class="separa" style="flex-wrap:wrap">
        <p class="peq secundario" style="flex:1;min-width:220px">Tus atletas los ven en su Perfil, en «Guías y recursos». Sustituyen a las páginas de FAQ y recursos de Notion.</p>
        <button class="btn btn-primario" onClick={() => setEditar({})}><Icono n="mas" /> Nuevo recurso</button>
      </div>
      {/* (YouTube) su canal (sus vídeos en «Aprende») y lo que más ven sus atletas */}
      <CanalYoutubeCoach alCambiarRecursos={() => lista.recargar(true)} />
      <MasVistosEquipo />
      {faltan.length > 0 && lista.datos && (
        <div class="panel panel-pad separa" style="flex-wrap:wrap">
          {!hayFaq
            ? <span class="peq" style="flex:1;min-width:220px"><strong>Preguntas frecuentes de la app.</strong> {FAQ.length} respuestas sobre cómo se usa: los colores de los discos, el RPE, cambiar un ejercicio, entrenar sin cobertura… Luego puedes editarlas.</span>
            : <span class="peq" style="flex:1;min-width:220px"><strong>{faltan.length === 1 ? 'Una pregunta frecuente nueva' : `${faltan.length} preguntas frecuentes nuevas`} de la app:</strong> {faltan.map(([t]) => `«${t}»`).join(', ')}. Las tuyas no cambian.</span>}
          <button class="btn btn-peq" disabled={cargando} onClick={async () => {
            setCargando(true);
            try { for (const [titulo, descripcion, i] of faltan) await api.crear('recursos', { titulo, descripcion, categoria: 'faq', orden: i + 1 }); lista.recargar(true); aviso(hayFaq ? 'Preguntas nuevas añadidas' : 'Preguntas frecuentes añadidas'); }
            catch (e) { aviso(e.message, 'error'); } finally { setCargando(false); }
          }}>{hayFaq ? 'Añadir' : 'Añadirlas'}</button>
          {hayFaq && <button class="btn btn-peq plano" onClick={() => setDescartadas([...descartadas, ...faltan.map(([t]) => t)])}>No, gracias</button>}
        </div>
      )}
      {lista.cargando && !lista.datos ? <Cargando /> : !todos.length ? <div class="panel"><Vacio ilustracion="biblioteca" imagen="biblioteca-vacio" icono="biblioteca" titulo="Sin recursos todavía">Una guía de alimentación, un enlace a un vídeo, cómo medir la cintura…</Vacio></div> : (
        CATEGORIAS_RECURSO.map(([c, t]) => [c, t, todos.filter((r) => r.categoria === c)]).filter(([, , xs]) => xs.length).map(([c, t, xs]) => (
          <section class="seccion" key={c}>
            <h2>{t}</h2>
            <div class="panel"><ul class="lista">
              {xs.map((r) => (
                <li key={r.id}>
                  <button class="respuesta" onClick={() => setEditar(r)}>
                    <span><span class="nombre">{r.titulo}</span>{r.destacado && <span class="chip ok"><Icono n="estrella" />Vídeo de la semana</span>}{r.directo_en && <span class="chip morado">Directo {textoDirecto(r.directo_en)}</span>}{r.atleta_id && <span class="chip morado">Solo {nombreAtleta(r.atleta_id)?.split(' ')[0] || 'un atleta'}</span>}<br /><span class="detalle">{r.url || (r.descripcion ? r.descripcion.slice(0, 110) + (r.descripcion.length > 110 ? '…' : '') : '')}</span></span>
                    <Icono n="editar" />
                  </button>
                </li>
              ))}
            </ul></div>
          </section>
        ))
      )}
      {editar && <EditarRecurso recurso={editar} atletas={atletas.datos || []} alCerrar={(cambio) => { setEditar(null); if (cambio) lista.recargar(true); }} />}
    </>
  );
}

function EditarRecurso({ recurso, atletas, alCerrar }) {
  const { api, aviso } = useApp();
  const nuevo = !recurso.id;
  const dirIni = recurso.directo_en ? new Date(recurso.directo_en) : null;
  const local = (d) => (d ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d).replace(' ', 'T') : '');
  const [f, setF] = useState({ titulo: recurso.titulo || '', categoria: recurso.categoria || 'general', descripcion: recurso.descripcion || '', url: recurso.url || '', atleta_id: recurso.atleta_id || '', orden: recurso.orden ?? 0,
    destacado: !!recurso.destacado, directo: !!recurso.directo_en, directo_en: local(dirIni) || `${sumarDias(fechaMadrid(), 1)}T19:00`, avisar: !recurso.directo_en });
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.value });
  const [ocupado, una] = useUnaVez();
  function guardar(e) { e.preventDefault(); una(guardarYa); }
  async function guardarYa() {
    const fila = { titulo: f.titulo.trim(), categoria: f.categoria, descripcion: f.descripcion.trim() || null, url: (esYoutube(f.url.trim()) ? enlaceParaGuardar(f.url) : f.url.trim()) || null, atleta_id: f.atleta_id || null, orden: Number(f.orden) || 0 };
    // (059) el vídeo de la semana (uno solo: se quita del anterior) y los directos; solo con un enlace de YouTube
    const yt = esYoutube(fila.url);
    const directoEn = yt && f.directo && f.directo_en ? instanteMadrid(f.directo_en.slice(0, 10), f.directo_en.slice(11, 16)) : null;
    if (yt || recurso.destacado || recurso.directo_en) Object.assign(fila, { destacado: yt && f.destacado && !fila.atleta_id, directo_en: directoEn });
    try {
      // (al integrarla) el anterior se quita después de guardar este (si este falla, el vídeo de la semana sigue siendo el de antes);
      // mientras, este se guarda sin marcar y se marca al final
      const marcar = fila.destacado && !recurso.destacado;
      const anteriores = marcar ? (await api.recursos()).filter((x) => x.destacado && x.id !== recurso.id) : [];
      const guardada = nuevo ? await api.crear('recursos', { ...fila, ...(marcar ? { destacado: false } : {}) }) : await api.actualizar('recursos', recurso.id, marcar ? { ...fila, destacado: false } : fila);
      if (marcar) {
        for (const r of anteriores) await api.actualizar('recursos', r.id, { destacado: false });
        const id = nuevo ? (Array.isArray(guardada) ? guardada[0]?.id : guardada?.id) : recurso.id;
        if (id) await api.actualizar('recursos', id, { destacado: true });
      }
      // Un directo nuevo (o cambiado de hora), con aviso: un aviso del coach (llega como notificación) hasta ese día
      if (directoEn && f.avisar && directoEn !== recurso.directo_en) {
        await api.guardarAviso({ texto: `Directo ${textoDirecto(directoEn)}: «${fila.titulo}». Lo verás en Hoy.`.slice(0, 600), atleta_id: fila.atleta_id, desde: fechaMadrid(), hasta: fechaMadrid(new Date(directoEn)), enviarEn: null }).catch(() => null);
      }
      aviso('Recurso guardado'); alCerrar(true);
    } catch (err) { aviso(err.message, 'error'); }
  }
  return (
    <Hoja titulo={nuevo ? 'Nuevo recurso' : 'Editar recurso'} alCerrar={() => alCerrar(false)}>
      <form class="pila" onSubmit={guardar}>
        <div class="campo"><label for="rc-titulo">{f.categoria === 'faq' ? 'Pregunta' : 'Título'}</label><input id="rc-titulo" class="entrada" required value={f.titulo} onInput={cambiar('titulo')} /></div>
        <div class="rejilla-campos">
          <div class="campo"><label for="rc-cat">Categoría</label>
            <select id="rc-cat" class="selector" value={f.categoria} onChange={cambiar('categoria')}>{CATEGORIAS_RECURSO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
          <div class="campo"><label for="rc-at">Para</label>
            <select id="rc-at" class="selector" value={f.atleta_id} onChange={cambiar('atleta_id')}>
              <option value="">Todos los atletas</option>
              {atletas.filter((a) => a.estado !== 'baja').map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select></div>
        </div>
        <div class="campo"><label for="rc-desc">{f.categoria === 'faq' ? 'Respuesta' : 'Descripción'}</label><textarea id="rc-desc" class="area" value={f.descripcion} onInput={cambiar('descripcion')} /></div>
        <CampoVideo id="rc-url" etiqueta="Enlace (opcional)" valor={f.url} alCambiar={(x) => setF((g) => ({ ...g, url: x }))} ayuda="Un PDF, tu página de Notion o un vídeo de YouTube (se verá dentro de la app)." />
        {esYoutube(f.url) && (
          <div class="pila-s">
            {!f.atleta_id && <label class="casilla"><input type="checkbox" checked={f.destacado} onChange={(e) => setF({ ...f, destacado: e.currentTarget.checked })} /><span>Vídeo de la semana: sale en Hoy de todos tus atletas (quita el anterior)</span></label>}
            <label class="casilla"><input type="checkbox" checked={f.directo} onChange={(e) => setF({ ...f, directo: e.currentTarget.checked })} /><span>Es un directo</span></label>
            {f.directo && (
              <>
                <div class="campo"><label for="rc-directo">Día y hora (hora de Madrid)</label><input id="rc-directo" class="entrada" type="datetime-local" value={f.directo_en} onInput={cambiar('directo_en')} /></div>
                <label class="casilla"><input type="checkbox" checked={f.avisar} onChange={(e) => setF({ ...f, avisar: e.currentTarget.checked })} /><span>Avisar a {f.atleta_id ? 'este atleta' : 'tus atletas'} (un aviso con notificación, hasta ese día)</span></label>
                <span class="ayuda">Sale en Hoy desde el día antes y, a su hora, se ve dentro de la app.</span>
              </>
            )}
          </div>
        )}
        <div class="campo"><label for="rc-orden">Orden dentro de su categoría</label><input id="rc-orden" class="entrada" inputMode="numeric" value={f.orden} onInput={cambiar('orden')} /></div>
        <button class="btn btn-primario btn-grande" disabled={ocupado}>Guardar</button>
        {!nuevo && <button type="button" class="btn btn-peligro" onClick={async () => { await api.borrar('recursos', recurso.id); aviso('Recurso borrado'); alCerrar(true); }}><Icono n="basura" /> Borrar</button>}
      </form>
    </Hoja>
  );
}

export { NOMBRE_CATEGORIA };
