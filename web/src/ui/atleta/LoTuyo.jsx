// «Lo tuyo» (v0.104, migración 050): lo que el atleta elige para su app, en su perfil. Cómo quiere que le llamemos (la
// bienvenida y las celebraciones), su porqué (se lo recuerda la bienvenida al volver tras unos días sin entrenar), sus
// tres ejercicios (arriba en Progreso), su música (un botón en la portada de cada sesión) y su cumpleaños (día y mes:
// la app le felicita y su coach lo sabe). Todo opcional; lo ve su coach. Sin la 050, no sale.
import { HojaTrato, HojaCelebrar, HojaMeta, textoCelebrar } from './Trato.jsx';
import { cuentaMeta } from '../../logica/rumbo.js';
import { HojaFotoMotivacion, leerFotoMotivacion } from './Suyo.jsx';
import { HojaAgenda, HojaGuardias } from './Vida.jsx';
import { HojaManual, HojaOcultar, HojaCiclo, leerCiclo } from './Respeto.jsx';
import { textoManual, textoOcultar } from '../../logica/respeto.js';
import { hoyISO } from '../../logica/fechas.js';
import { GENEROS, TONOS } from '../../logica/trato.js';
import { leerAjustes } from '../ajustes.js';
import { useState } from 'preact/hooks';
import { perezoso } from '../perezoso.jsx';
import { useApp, useCarga, Hoja, Icono, GrupoIos, FilaIos } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
// (imágenes, 18/12/2026) el dibujo pequeño de arriba de cada hoja de «Lo tuyo»
const ILU_LO_TUYO = { apodo: 'perfil-nombre', porque: 'perfil-porque', favoritos: 'perfil-tres', musica: 'perfil-musica', cancion: 'perfil-cancion', cumple: 'perfil-cumple' };
import { LIMITES, limpiarPersonal, urlMusica, cumpleValido } from '../../logica/personal.js';
import { MESES_LARGOS } from '../../logica/mes.js';
import { conEntrenamiento } from '../../logica/nivel.js';
import { esPorSuCuenta, quienLee } from '../../logica/esencial.js';
import { esCancion } from '../../logica/musica.js';
import { FichaPrevia, useNombreLista, HojaListasMusica, HojaHimnos } from './Musica.jsx';

// (24/12/2026) «Tu cromo»: las preguntas sobre él y sus gustos, en el trozo del cuestionario del bloque (solo se baja al abrirlo)
const HojaCromo = perezoso(() => import('./BloqueCuestionario.jsx'), 'HojaCromo', { mientras: null });

// (24/12/2026) «Tu gimnasio»: buscarlo en el directorio y marcar qué hay (solo se baja al abrirlo)
const HojaTuGimnasio = perezoso(() => import('../Gimnasio.jsx'), 'HojaTuGimnasio', { mientras: null });

export const textoCumple = (p) => (p?.cumple_mes && p?.cumple_dia ? `${p.cumple_dia} de ${MESES_LARGOS[p.cumple_mes - 1]}` : null);

export function LoTuyo({ salud = false }) {
  const { api, backend, atleta, propio } = useApp();
  const delEquipo = !esPorSuCuenta(atleta) && !propio && conEntrenamiento(atleta);
  const gim = useCarga(() => (delEquipo ? import('../../datos/api-gimnasios.js').then((m) => m.leerGimnasio(backend, atleta.id)).then((d) => ({ d })).catch(() => ({ d: null })) : Promise.resolve({ d: null })), [atleta.id], { recuerdo: `mem:lo-tuyo-gim:${api.uid()}:${atleta.id}:${delEquipo ? 1 : 0}` });
  // (api.personal: undefined sin la 050; null sin nada guardado)
  const datos = useCarga(() => api.personal().then((p) => (p === undefined ? { sin: true } : { p: p || {} })).catch(() => ({ sin: true })), [atleta.id]);
  const [editar, setEditar] = useState(null);
  // (v0.129) el nombre de su lista y de su canción (su ficha de Spotify), no solo «Spotify»
  const nombreLista = useNombreLista(datos.datos?.p?.musica_url || null);
  const nombreCancion = useNombreLista(datos.datos?.p?.cancion_url || null);
  if (!datos.datos || datos.datos.sin) return null;
  const p = datos.datos.p;
  const entrena = conEntrenamiento(atleta);
  const nFav = p.favoritos?.length || 0;
  return (
    <GrupoIos titulo="Lo tuyo" id="grupo-lo-tuyo" pie={`Todo es opcional. Lo ve ${quienLee(atleta)}; nadie más.`}>
      {!esPorSuCuenta(atleta) && !propio && <FilaIos icono="cara" titulo="Tu cromo" detalle="Preguntas sobre ti y tus gustos" alTocar={() => setEditar('cromo')} etiqueta="Abrir tu cromo" />}
      {delEquipo && <FilaIos icono="ubicacion" titulo="Tu gimnasio" detalle={gim.datos?.d?.nombre || 'Búscalo y marca qué hay'} alTocar={() => setEditar('gimnasio')} etiqueta="Abrir tu gimnasio" />}
      <FilaIos icono="perfil" titulo="Cómo quieres que te llamemos" valor={p.apodo || 'Tu nombre'} alTocar={() => setEditar('apodo')} etiqueta="Cambiar cómo quieres que te llamemos" />
      <FilaIos icono="diana" titulo="Tu porqué" detalle={p.porque ? `«${p.porque}»` : 'Una frase tuya para los días que cuestan'} alTocar={() => setEditar('porque')} etiqueta="Escribir tu porqué" />
      {entrena && <FilaIos icono="estrella" titulo="Tus tres ejercicios" valor={nFav ? `${nFav} de 3` : 'Elegir'} alTocar={() => setEditar('favoritos')} etiqueta="Elegir tus tres ejercicios" />}
      {entrena && <FilaIos icono="altavoz" titulo="Tu música" valor={p.musica_url ? nombreLista : 'Añadir'} alTocar={() => setEditar('musica')} etiqueta="Poner el enlace a tu música" />}
      {entrena && <FilaIos icono="trofeo" titulo="Tu canción de récord" valor={p.cancion_url ? nombreCancion : 'Elegir'} alTocar={() => setEditar('cancion')} etiqueta="Elegir tu canción de récord" />}
      {/* (música 3) sus listas por momento y sus himnos */}
      {entrena && <FilaIos icono="altavoz" titulo="Tus listas por momento" valor={p.musica_listas?.length ? `${p.musica_listas.length} ${p.musica_listas.length === 1 ? 'lista' : 'listas'}` : 'Añadir'} alTocar={() => setEditar('listas')} etiqueta="Poner tus listas por momento" />}
      {entrena && <FilaIos icono="estrella" titulo="Tus himnos" valor={[p.himno_ultima_url, p.himno_vuelta_url].filter(Boolean).length ? `${[p.himno_ultima_url, p.himno_vuelta_url].filter(Boolean).length} de 2` : 'Elegir'} alTocar={() => setEditar('himnos')} etiqueta="Elegir tus himnos" />}
      <FilaIos icono="calendario" titulo="Tu cumpleaños" valor={textoCumple(p) || 'Añadir'} alTocar={() => setEditar('cumple')} etiqueta="Poner tu cumpleaños" />
      {/* (personalización 2) cómo te hablamos y qué celebrar */}
      <FilaIos icono="mensaje" titulo="Cómo te hablamos" valor={`${(GENEROS.find(([k]) => k === (p.genero || 'n')) || [])[1]} · ${(TONOS.find(([k]) => k === (p.tono || 'cercano')) || [])[1]}`} alTocar={() => setEditar('trato')} etiqueta="Elegir cómo te hablamos" />
      <FilaIos icono="bandera" titulo="Tu meta" valor={p.meta_nombre ? (cuentaMeta(p, hoyISO())?.texto || p.meta_nombre) : 'Añadir'} alTocar={() => setEditar('meta')} etiqueta="Poner tu meta" />
      <FilaIos icono="calendario" titulo="Lo que viene en tu vida" valor="Exámenes, viajes…" alTocar={() => setEditar('agenda')} etiqueta="Apuntar lo que viene en tu vida" />
      <FilaIos icono="reloj" titulo="Tus guardias o turnos" valor="Añadir" alTocar={() => setEditar('guardias')} etiqueta="Apuntar tus guardias o turnos" />
      {/* (FBE Esencial) su manual solo le sirve a un coach: quien va por su cuenta no lo tiene */}
      {!esPorSuCuenta(atleta) && <FilaIos icono="documento" titulo="Cómo me gusta que me entrenen" valor={textoManual(p) ? 'Escrito' : 'Añadir'} alTocar={() => setEditar('manual')} etiqueta="Escribir cómo te gusta que te entrenen" />}
      <FilaIos icono="ojo" titulo="Lo que no quieres ver" valor={textoOcultar(leerAjustes().ocultar)} alTocar={() => setEditar('ocultar')} etiqueta="Elegir lo que no quieres ver" />
      {salud && <FilaIos icono="calendario" titulo="Tu ciclo (opcional)" valor={leerCiclo(atleta.id).length ? 'En este móvil' : 'Añadir'} alTocar={() => setEditar('ciclo')} etiqueta="Apuntar tu ciclo" />}
      <FilaIos icono="camara" titulo="Tu foto de motivación" valor={leerFotoMotivacion(atleta.id) ? 'En este móvil' : 'Añadir'} alTocar={() => setEditar('foto')} etiqueta="Elegir tu foto de motivación" />
      <FilaIos icono="estrella" titulo="Qué celebrar" valor={textoCelebrar(leerAjustes().celebrar)} alTocar={() => setEditar('celebrar')} etiqueta="Elegir qué celebrar" />
      {editar === 'gimnasio' && <HojaTuGimnasio alCerrar={() => { setEditar(null); gim.recargar(true); }} />}
      {editar === 'cromo' && <HojaCromo alCerrar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar === 'trato' && <HojaTrato actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar === 'celebrar' && <HojaCelebrar alCerrar={() => setEditar(null)} />}
      {editar === 'foto' && <HojaFotoMotivacion alCerrar={() => setEditar(null)} />}
      {editar === 'agenda' && <HojaAgenda alCerrar={() => setEditar(null)} />}
      {editar === 'manual' && <HojaManual actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar === 'ocultar' && <HojaOcultar alCerrar={() => setEditar(null)} />}
      {editar === 'ciclo' && <HojaCiclo alCerrar={() => setEditar(null)} />}
      {editar === 'guardias' && <HojaGuardias alCerrar={() => setEditar(null)} />}
      {editar === 'listas' && <HojaListasMusica actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar === 'himnos' && <HojaHimnos actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar === 'meta' && <HojaMeta actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
      {editar && !['cromo', 'gimnasio', 'trato', 'celebrar', 'meta', 'foto', 'agenda', 'guardias', 'manual', 'ocultar', 'ciclo', 'listas', 'himnos'].includes(editar) && <HojaLoTuyo campo={editar} actual={p} alCerrar={() => setEditar(null)} alGuardar={() => { setEditar(null); datos.recargar(true); }} />}
    </GrupoIos>
  );
}

const TITULOS = { apodo: 'Cómo quieres que te llamemos', porque: 'Tu porqué', favoritos: 'Tus tres ejercicios', musica: 'Tu música', cancion: 'Tu canción de récord', cumple: 'Tu cumpleaños' };

function HojaLoTuyo({ campo, actual, alCerrar, alGuardar }) {
  const { api, atleta, aviso } = useApp();
  const [f, setF] = useState(() => ({ apodo: actual.apodo || '', porque: actual.porque || '', favoritos: [...(actual.favoritos || [])], musica_url: actual.musica_url || '', cancion_url: actual.cancion_url || '', cumple_mes: actual.cumple_mes || '', cumple_dia: actual.cumple_dia || '' }));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const ejercicios = useCarga(() => (campo === 'favoritos' ? api.progreso(atleta.id).then((r) => r.ejercicios || []).catch(() => []) : Promise.resolve([])), [campo]);
  const cambiar = (c) => { setF({ ...f, ...c }); setError(null); };
  const musicaMal = campo === 'musica' && f.musica_url.trim() && urlMusica(f.musica_url) === false;
  const cancionMal = campo === 'cancion' && f.cancion_url.trim() && !esCancion(f.cancion_url);
  const cumpleMal = campo === 'cumple' && (f.cumple_mes !== '' || f.cumple_dia !== '') && !cumpleValido(Number(f.cumple_mes), Number(f.cumple_dia));
  async function guardar(e) {
    e?.preventDefault();
    let limpio;
    try { limpio = limpiarPersonal({ ...actual, ...f }); } catch (err) { setError(err.message); return; }
    setGuardando(true);
    try { await api.guardarPersonal(limpio); aviso('Guardado'); alGuardar(); } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }
  const quitar = async (cambios) => {
    setGuardando(true);
    try { await api.guardarPersonal({ ...actual, ...cambios }); aviso('Quitado'); alGuardar(); } catch (err) { setError(err.message); } finally { setGuardando(false); }
  };
  return (
    <Hoja titulo={TITULOS[campo]} alCerrar={alCerrar}>
      <form class="pila lo-tuyo-form" onSubmit={guardar}>
        {ILU_LO_TUYO[campo] && <Imagen id={ILU_LO_TUYO[campo]} clase="lt-ilu" tamanos="72px" />}
        {campo === 'apodo' && (
          <div class="campo">
            <label for="lt-apodo">Tu nombre en la app</label>
            <input id="lt-apodo" class="entrada" maxLength={LIMITES.apodo} value={f.apodo} onInput={(e) => cambiar({ apodo: e.currentTarget.value })} placeholder={(atleta.nombre || '').split(' ')[0]} autoFocus />
            <span class="ayuda">Así te saluda la app cada día y en tus celebraciones. Vacío, tu nombre.</span>
          </div>
        )}
        {campo === 'porque' && (
          <div class="campo">
            <label for="lt-porque">¿Por qué entrenas?</label>
            <textarea id="lt-porque" class="entrada" rows={3} maxLength={LIMITES.porque} value={f.porque} onInput={(e) => cambiar({ porque: e.currentTarget.value })} placeholder="Por mis hijos. Para llegar bien a los 50. Porque me sienta bien." autoFocus />
            <span class="ayuda num">{f.porque.trim().length} / {LIMITES.porque}. La app te lo recuerda al volver tras unos días sin entrenar.</span>
          </div>
        )}
        {campo === 'favoritos' && (
          <fieldset class={`pila-s fb5-favs${f.favoritos.length >= LIMITES.favoritos ? ' fb5-favs-llenos' : ''}`}>
            <legend class="peq secundario">Los que más te importan: salen arriba en Progreso, con tu mejor marca.</legend>
            {ejercicios.cargando && !ejercicios.datos ? <p class="peq secundario">Cargando tus ejercicios…</p>
              : !(ejercicios.datos || []).length ? <p class="peq secundario">Cuando apuntes series con peso, aquí saldrán tus ejercicios.</p>
                : (ejercicios.datos || []).map((x) => {
                  const marcado = f.favoritos.includes(x.id);
                  return (
                    <label class="casilla" key={x.id} data-marcado={marcado ? '' : undefined}>
                      <input type="checkbox" checked={marcado} disabled={!marcado && f.favoritos.length >= LIMITES.favoritos}
                        onChange={() => cambiar({ favoritos: marcado ? f.favoritos.filter((i) => i !== x.id) : [...f.favoritos, x.id] })} />
                      <span>{x.nombre}</span>
                    </label>
                  );
                })}
            {/* (belleza 5.29) y tres puntos que se llenan */}
            <span class="ayuda num fb5-favs-n">{f.favoritos.length} de {LIMITES.favoritos}<span class="fb5-puntos" aria-hidden="true">{Array.from({ length: LIMITES.favoritos }, (_, i) => <i key={i} data-lleno={i < f.favoritos.length ? '' : undefined} />)}</span></span>
          </fieldset>
        )}
        {campo === 'musica' && (
          <div class="campo">
            <label for="lt-musica">Enlace a tu lista</label>
            <input id="lt-musica" class="entrada" type="url" inputMode="url" maxLength={LIMITES.musica} value={f.musica_url} onInput={(e) => cambiar({ musica_url: e.currentTarget.value })} placeholder="https://open.spotify.com/playlist/…" autoFocus aria-invalid={musicaMal ? 'true' : undefined} />
            <span class={musicaMal ? 'error-campo' : 'ayuda'}>{musicaMal ? 'Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal.' : 'En tu app de música: Compartir → Copiar enlace. Saldrá un botón para abrirla al empezar cada sesión.'}</span>
            {!musicaMal && <FichaPrevia url={f.musica_url} />}
          </div>
        )}
        {campo === 'cancion' && (
          <div class="campo">
            <label for="lt-cancion">Enlace a la canción</label>
            <input id="lt-cancion" class="entrada" type="url" inputMode="url" maxLength={LIMITES.musica} value={f.cancion_url} onInput={(e) => cambiar({ cancion_url: e.currentTarget.value })} placeholder="https://open.spotify.com/track/…" autoFocus aria-invalid={cancionMal ? 'true' : undefined} />
            <span class={cancionMal ? 'error-campo' : 'ayuda'}>{cancionMal ? 'Tiene que ser una canción (no una lista) de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal.' : 'La que te pondrías al batir un récord: en tu app de música, Compartir → Copiar enlace. Sale en el resumen cuando batas uno.'}</span>
            {!cancionMal && <FichaPrevia url={f.cancion_url} cancion />}
          </div>
        )}
        {campo === 'cumple' && (
          <div class="pila-s">
            <div class="rejilla-2">
              <div class="campo">
                <label for="lt-dia">Día</label>
                <select id="lt-dia" class="selector" value={f.cumple_dia} onChange={(e) => cambiar({ cumple_dia: e.currentTarget.value === '' ? '' : Number(e.currentTarget.value) })}>
                  <option value="">—</option>
                  {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
              <div class="campo">
                <label for="lt-mes">Mes</label>
                <select id="lt-mes" class="selector" value={f.cumple_mes} onChange={(e) => cambiar({ cumple_mes: e.currentTarget.value === '' ? '' : Number(e.currentTarget.value) })}>
                  <option value="">—</option>
                  {MESES_LARGOS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </select>
              </div>
            </div>
            <span class={cumpleMal ? 'error-campo' : 'ayuda'}>{cumpleMal ? 'Elige un día que exista en ese mes.' : esPorSuCuenta(atleta) ? 'Sin el año: ese día la app te felicita.' : 'Sin el año: ese día la app te felicita y tu coach lo sabe.'}</span>
          </div>
        )}
        {error && <p class="error" role="alert">{error}</p>}
        <button class="btn btn-primario btn-grande" disabled={guardando || musicaMal || cumpleMal || cancionMal}><Icono n="hecho" /> {guardando ? 'Guardando…' : 'Guardar'}</button>
        {campo === 'cumple' && actual.cumple_mes && <button type="button" class="btn plano" disabled={guardando} onClick={() => quitar({ cumple_mes: null, cumple_dia: null })}>Quitar mi cumpleaños</button>}
        {campo === 'cancion' && actual.cancion_url && <button type="button" class="btn plano" disabled={guardando} onClick={() => quitar({ cancion_url: null })}>Quitar la canción</button>}
        {campo === 'musica' && actual.musica_url && <button type="button" class="btn plano" disabled={guardando} onClick={() => quitar({ musica_url: null })}>Quitar el enlace</button>}
      </form>
    </Hoja>
  );
}
