// El recetario del equipo (migración 055): las recetas que el coach deja a la vista de todos sus atletas, por
// capítulos, con buscador, filtros de un toque y las que cada uno se guarda. Quien solo entrena las consulta; quien
// lleva la nutrición puede además apuntarlas en su menú (alAnadir) y, si su plan tiene kcal, las ve ajustadas a él
// (ajuste: receta → { factor, toma, kcalToma } | null). El coach lo ve igual, sin guardar ni apuntar.
import { Imagen } from './Imagen.jsx';
import { useEffect, useState, useMemo, useRef } from 'preact/hooks';
import { tomarBusqueda, EVENTO_BUSCA } from './busqueda-pedida.js';
import { pluginNativo } from './nativo.js';
import { IndiceLateral } from './IndiceLateral.jsx';
import { useApp, useCarga, useUnaVez, Icono, Hoja, Vacio, Paso, Siluetas, ErrorCaja, usePreferencia, usePorTramos } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { FotoReceta } from './ComidasComun.jsx';
import { useFotoCasa, fotosCasaListas, cargarFotosCasa } from './fotos-casa.js';
import { useAlimentos, HojaAlimentos } from './atleta/TusAlimentos.jsx';
import { recetasParaTi, textoAlimentos } from '../logica/tus-alimentos.js';
import { Ingredientes, PasoConTiempos, PastillaCocina, ModoCocina, FotoGuardable, estrellaSalta } from './Cocina.jsx';
import { vibrar } from './hapticos.js';
import { conTransicion } from './transiciones.js';
import { COLOR_MACRO } from './NutricionComun.jsx';
import { textoMacros, macrosDe, ordenarTomas, NOMBRE_TOMA } from '../logica/comidas.js';
import { porCapitulos, tresParaEmpezar, capitulos, filtrarRecetas, FILTROS, textoTiempo, textoBatch, lineasIngredientes, pasosDe, resumenRecetario, capituloDe, bloqueDe, recetasConProteina, dietasDe, limpiarDietas, limpiarNoComo, sinLoQueNoCome } from '../logica/recetario-equipo.js';
import { recetarioEquipo, guardarFavoritaEquipo } from '../datos/recetario-equipo.js';
import { repartoDeCasa } from '../logica/compra.js';
import { useFotoEquipo, fotoEquipo } from './fotos-equipo.js';
import { num } from '../logica/calculos.js';
import { BotonCompartirReceta } from './CompartirReceta.jsx';
import { perezoso } from './perezoso.jsx';
import { tomarQueCeno, EVENTO_QUE_CENO } from './que-ceno-pedido.js';
// (IA del iPhone, segunda tanda, 14/12/2026) «¿Qué ceno?»: tres de sus recetas que encajan con lo que le queda hoy
const QueCeno = perezoso(() => import('./atleta/QueCeno.jsx'), 'QueCeno', { mientras: null });

// Los datos del recetario, recordados entre visitas (y compartidos por Comidas y la pestaña Recetas)
export function useRecetarioEquipo(atletaId = null) {
  const { backend, api } = useApp();
  // (fotos de la casa) su lista se pide a la vez que el recetario: cuando llegan las recetas, ya se sabe cuál lleva la suya
  useEffect(() => { cargarFotosCasa(); }, []);
  return useCarga(() => recetarioEquipo({ backend }, atletaId), [atletaId], { recuerdo: `recetario-equipo:${api.uid()}:${atletaId || 'coach'}` });
}

function TarjetaEquipo({ r, favorita, alAbrir, ajuste = null }) {
  const { backend, api } = useApp();
  // (9/12/2026) su miniatura, pedida al acercarse a la pantalla (fotos-equipo.js); mientras llega, un hueco neutro
  // (9/12/2026, fotos de la casa) la que ya tiene la suya de la casa no pide la de la base; y hasta saber cuáles la tienen
  // (su lista llega aparte, una vez), no se pide ninguna
  const casa = useFotoCasa(r.nombre);
  const [verla, foto, estado] = useFotoEquipo(casa || !fotosCasaListas() ? null : r.id, { backend, uid: api.uid() });
  const tiempo = textoTiempo(r);
  const aj = ajuste ? ajuste(r) : null;
  // (belleza 186 y B99) la proteína, en su pastilla (y fuera de la línea de macros, para no decirla dos veces)
  const m = macrosDe(r, aj?.factor || 1);
  const conProt = m?.proteina_g != null;
  return (
    <button type="button" class="tarjeta-receta tarjeta-equipo rce-t" data-receta={r.id} onClick={(ev) => alAbrir(r, ev.currentTarget)}
      // (tacto 223) al mantenerla pulsada se asoma: su foto en grande, lo que es y sus macros
      data-asoma="suyo" ref={(el) => { verla.current = el; if (el) el.__asoma = () => ({ titulo: r.nombre, foto: el.querySelector('img')?.currentSrc || null, sub: [tiempo, r.libro?.dificultad].filter(Boolean).join(' · '),
        lineas: [m && ['Por ración', textoMacros(m, true)], r.libro?.descripcion && [String(r.libro.descripcion).slice(0, 140), '']].filter(Boolean), mas: 0, pie: '' }); }}>
      {/* (orden 960) la foto, grande y arriba: a 40vw el móvil pide la de 480 (la de 800 pesaría el doble para lo mismo) */}
      <FotoReceta receta={r} src={foto} espera={!casa && estado === 'espera'} toma={ordenarTomas(r.tomas || [])[0] || null} tamanos="(min-width: 700px) 160px, 40vw" />
      <span class="pila-xs tarjeta-receta-texto">
        <span class="nombre rce-nombre">{favorita && <Icono n="estrella" class="favorita" titulo="Guardada" />}{r.nombre}</span>
        <span class="mini secundario num rce-macros">{textoMacros(conProt ? { ...m, proteina_g: null } : m, true) || (conProt ? '' : 'Sin macros')}{aj && aj.factor !== 1 && <span class="terciario"> · para ti</span>}</span>
        <span class="fila-chips">
          {conProt && <span class="chip amb-prot num"><b>{num(m.proteina_g, 0)} g</b>prot.</span>}
          {tiempo && <span class="chip"><Icono n="reloj" />{tiempo}</span>}
          {r.libro?.dificultad && <span class="chip">{r.libro.dificultad}</span>}
        </span>
      </span>
    </button>
  );
}

function Bloque({ capitulo, bloque, recetas, favoritas, alAbrir, reinicio, ajuste }) {
  const tramos = usePorTramos(recetas.length, { tramo: 12, reinicio, clave: `recetario-equipo-${capitulo}-${bloque}`, nombre: 'recetas más' });
  return (
    <div class="pila-s">
      {bloque && <h3 class="bloque-equipo">{bloque}</h3>}
      <div class="rejilla-recetas rce-rejilla">{recetas.slice(0, tramos.hasta).map((r) => <TarjetaEquipo key={r.id} r={r} favorita={favoritas.has(r.id)} alAbrir={alAbrir} ajuste={ajuste} />)}</div>
      {tramos.mas}
    </div>
  );
}

export function RecetarioEquipo({ atletaId = null, alAnadir = null, esCoach = false, ajuste = null, enComidas = false }) {
  const { backend, api, atleta: yo } = useApp();
  const datos = useRecetarioEquipo(atletaId);
  // (9/12/2026) Las miniaturas, por partes: cada tarjeta pide la suya al acercarse a la pantalla (fotos-equipo.js)
  // (tacto 243) si llega del buscador de «Más», con ese texto ya puesto
  const [texto, setTexto] = useState(() => tomarBusqueda('recetas'));
  // (9/12/2026) desde «Proteína en cada comida» de Protocolos («Recetas con tu ración»): las que llegan a tu ración, de más a menos
  const [racion, setRacion] = useState(() => Number(tomarBusqueda('recetas-proteina')) || null);
  useEffect(() => {
    const al = (e) => { if (e.detail === 'recetas') setTexto(tomarBusqueda('recetas')); if (e.detail === 'recetas-proteina') setRacion(Number(tomarBusqueda('recetas-proteina')) || null); };
    window.addEventListener(EVENTO_BUSCA, al);
    return () => window.removeEventListener(EVENTO_BUSCA, al);
  }, []);
  const [filtro, setFiltro] = usePreferencia('fbe-recetario-equipo-filtro', 'todas');
  // (9/12/2026) las dietas, de un toque y recordadas (quien es vegano lo marca una vez)
  const [dietasPref, setDietas] = usePreferencia('fbe-recetario-equipo-dietas', []);
  const [capitulo, setCapitulo] = useState(null);
  const [abierta, setAbierta] = useState(null);
  // (tacto 212) la foto de la tarjeta crece hasta ser la cabecera de la receta, y vuelve a su sitio al cerrar
  const abrir = (r, tarjeta) => conTransicion(() => setAbierta({ ...r, foto_mini: fotoEquipo(r.id) || r.foto_mini || null }), 'morph', [{ nombre: 'vt-viaje', desde: tarjeta?.querySelector('.receta-foto'), hasta: '.receta-equipo .receta-foto.grande' }]);
  const cerrar = () => { const id = abierta?.id; conTransicion(() => setAbierta(null), 'morph', [{ nombre: 'vt-viaje', desde: document.querySelector('.receta-equipo .receta-foto.grande'), hasta: `[data-receta="${id}"] .receta-foto` }]); };
  const recetas = useMemo(() => datos.datos?.recetas || [], [datos.datos]);
  // (IA del iPhone, 13/12/2026) en la app de iPhone, las recetas también se encuentran desde el buscador del iPhone
  // (segunda tanda, 14/12/2026) también dentro de Comidas (enComidas), y para la inteligencia visual y Siri
  useEffect(() => { if (!esCoach && (enComidas || !alAnadir) && recetas.length && pluginNativo('FbeApp')) import('./app-extra.js').then((m) => m.indexarRecetas(recetas, { enComidas })).catch(() => {}); }, [recetas]);
  // (segunda tanda) la receta abierta, para que el iPhone sepa qué hay en pantalla (la Siri nueva); al cerrarla, ninguna
  useEffect(() => {
    const P = pluginNativo('FbeApp');
    if (esCoach || !P?.pantallaReceta) return undefined;
    if (abierta) import('./app-extra.js').then((m) => P.pantallaReceta({ s: m.slugReceta(abierta.nombre), n: String(abierta.nombre || '') })).catch(() => {});
    else Promise.resolve(P.pantallaReceta({})).catch(() => {});
    return undefined;
  }, [abierta?.id]);
  useEffect(() => () => { const P = pluginNativo('FbeApp'); if (P?.pantallaReceta) Promise.resolve(P.pantallaReceta({})).catch(() => {}); }, []);
  const favoritas = useMemo(() => new Set(datos.datos?.favoritas || []), [datos.datos]);
  const caps = useMemo(() => capitulos(recetas), [recetas]);
  const filtros = esCoach ? FILTROS.filter(([f]) => f !== 'favoritas') : FILTROS;
  const elFiltro = filtros.some(([f]) => f === filtro) ? filtro : 'todas';
  const lasDietas = useMemo(() => dietasDe(recetas), [recetas]);
  const dietas = useMemo(() => limpiarDietas(dietasPref).filter((d) => lasDietas.some(([x]) => x === d)), [dietasPref, lasDietas]);
  const cambiarDieta = (d) => setDietas(dietas.includes(d) ? dietas.filter((x) => x !== d) : [...dietas, d]);
  // (9/12/2026, unir lo que hay) «No como…»: las palabras que escribe ocultan las recetas que las llevan (en este móvil)
  const [noComoPref, setNoComo] = usePreferencia('fbe-no-como', []);
  const noComo = useMemo(() => (esCoach ? [] : limpiarNoComo(noComoPref)), [noComoPref, esCoach]);
  const [editaNoComo, setEditaNoComo] = useState(false);
  const [verAlimentos, setVerAlimentos] = useState(false);   // (orden 959) la hoja con «Tus alimentos» y «Ocultar lo que no comes»
  // (IA del iPhone, tercera tanda) también pedido desde Hoy o por Siri (ui/que-ceno-pedido.js)
  const pideQueCeno = !esCoach && !!atletaId && (enComidas || !alAnadir);
  // (IA del iPhone, tercera tanda) buscar recetas con una foto: el iPhone reconoce lo que hay (sin Apple Intelligence) y
  // la app enseña las recetas del equipo parecidas. Solo en la app de iPhone que lo trae.
  const conFoto = !esCoach && !!pluginNativo('FbeApp')?.recetasDeFoto;
  const [deFoto, setDeFoto] = useState(null);       // { ids } | { nada: true }
  const [mirandoFoto, setMirandoFoto] = useState(false);
  const fotoRef = useRef(null);
  const [queCeno, setQueCeno] = useState(() => pideQueCeno && tomarQueCeno());
  useEffect(() => {
    if (!pideQueCeno) return undefined;
    const al = () => { if (tomarQueCeno()) setQueCeno(true); };
    window.addEventListener(EVENTO_QUE_CENO, al);
    return () => window.removeEventListener(EVENTO_QUE_CENO, al);
  }, [pideQueCeno]);
  // (9/12/2026, tanda 4) «Tus alimentos»: lo que marcó que no come (aquí o en su cuestionario) y su forma de comer también
  // ocultan recetas. Solo para el atleta (el coach, y quien mira el recetario sin ser atleta, lo ven entero)
  const alimentos = useAlimentos(esCoach ? null : atletaId);
  const [editaAlimentos, setEditaAlimentos] = useState(false);
  const mias = useMemo(() => (alimentos.datos ? recetasParaTi(recetas, { no: alimentos.datos.no, forma: alimentos.datos.forma }) : recetas), [recetas, alimentos.datos]);
  const ocultas = useMemo(() => recetas.length - (noComo.length ? sinLoQueNoCome(mias, noComo).length : mias.length), [recetas, mias, noComo]);
  const filtradas = useMemo(() => filtrarRecetas(mias, { filtro: elFiltro, capitulo, texto, favoritas, dietas, noComo }), [mias, elFiltro, capitulo, texto, favoritas, dietas, noComo]);
  // (con tu ración, la proteína de la ración que se ve: la ajustada a ti, si la hay)
  const vistas = useMemo(() => (racion ? recetasConProteina(filtradas, racion, (r) => macrosDe(r, (ajuste && ajuste(r)?.factor) || 1)?.proteina_g) : filtradas), [filtradas, racion, ajuste]);
  const grupos = useMemo(() => (racion ? [] : porCapitulos(vistas)), [vistas, racion]);
  // (orden 955) con «Favoritas» vacío (sin búsqueda ni más filtros), tres recetas del recetario para empezar
  const favVacio = !racion && !vistas.length && elFiltro === 'favoritas' && !texto && !capitulo && !dietas.length;
  const paraEmpezar = useMemo(() => (favVacio ? tresParaEmpezar(noComo.length ? sinLoQueNoCome(mias, noComo) : mias) : []), [favVacio, mias, noComo]);
  const reinicio = `${elFiltro}|${capitulo || ''}|${texto}|${racion || ''}|${dietas.join()}|${noComo.join()}|${mias.length}`;
  if (!datos.datos) return datos.error ? <ErrorCaja error={datos.error} reintentar={() => datos.recargar(true)} /> : <Siluetas forma="tarjetas" n={4} texto="Cargando el recetario" />;
  if (!recetas.length) {
    return <div class="panel"><Vacio ilustracion="recetas" imagen="vacio-recetas" titulo="El recetario está vacío">{esCoach ? 'Marca una receta como «Para todo el equipo» y la verán aquí todos tus atletas.' : yo?.modalidad === 'por_su_cuenta' ? 'Cuando haya recetas para todo el equipo, las verás aquí.' : 'Cuando tu coach añada recetas para todo el equipo, las verás aquí.'}</Vacio></div>;
  }
  const buscarPorFoto = async (archivo) => {
    if (!archivo) return;
    setMirandoFoto(true);
    try {
      const [{ fotoParaModelo }, x] = await Promise.all([import('../logica/ia-comida.js'), import('./app-extra.js')]);
      const r = await pluginNativo('FbeApp').recetasDeFoto({ base64: await fotoParaModelo(archivo, { lado: 768 }) });
      const porSlug = new Map(filtrarRecetas(mias, { dietas, noComo }).map((y) => [x.slugReceta(y.nombre), y]));
      const ids = (Array.isArray(r?.recetas) ? r.recetas : []).map((s) => porSlug.get(s)?.id).filter(Boolean);
      setDeFoto(ids.length ? { ids } : { nada: true });
    } catch { setDeFoto({ nada: true }); }
    setMirandoFoto(false);
  };
  const deLaFoto = deFoto?.ids ? deFoto.ids.map((id) => mias.find((r) => r.id === id)).filter(Boolean) : null;
  const marcar = (r, si) => datos.alMomento(
    (d) => ({ ...d, favoritas: si ? [...new Set([...d.favoritas, r.id])] : d.favoritas.filter((id) => id !== r.id) }),
    () => guardarFavoritaEquipo({ backend }, atletaId, r.id, si),
  );
  return (
    <div class="pila recetario-equipo">
      <ErrorCaja error={datos.error} reintentar={() => datos.recargar(true)} />
      <div class="pila-s">
        {/* (orden 958 y 959, 22/12/2026) de once filas antes de la primera receta a tres: el buscador (con la foto y «Tus alimentos»
            a su lado), una sola fila de filtros que se desliza y la cuenta. Antes, cada acceso era una línea de texto suelta */}
        <div class="rce-busca">
          <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" maxLength={60} value={texto} onInput={(e) => setTexto(e.currentTarget.value)}
            placeholder="Buscar por nombre o ingrediente" aria-label="Buscar en el recetario" /></div>
          {conFoto && (
            <>
              <button type="button" class="btn btn-icono plano" data-receta-foto="" disabled={mirandoFoto} aria-busy={mirandoFoto ? 'true' : undefined} aria-label={mirandoFoto ? 'Mirando la foto…' : 'Buscar con una foto: tus recetas parecidas'} onClick={() => fotoRef.current?.click()}>
                <Icono n="camara" />
              </button>
              <input ref={fotoRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; buscarPorFoto(f); }} />
            </>
          )}
          {!esCoach && (
            <button type="button" class="btn btn-icono plano rce-alimentos" data-alimentos-abrir="" data-hay={noComo.length || textoAlimentos(alimentos.datos) ? '' : undefined} aria-haspopup="dialog"
              aria-label={noComo.length ? `Tus alimentos. No como: ${noComo.join(', ')}` : 'Tus alimentos'} onClick={() => setVerAlimentos(true)}>
              <Icono n="receta" />
            </button>
          )}
        </div>
        {deFoto?.nada && <p class="peq secundario" role="status">No he encontrado recetas parecidas a esa foto. <button type="button" class="btn-texto mini" onClick={() => setDeFoto(null)}>Vale</button></p>}
        {/* (10/12/2026, belleza) los filtros y las dietas, en una sola fila que se desliza */}
        <div class="rce-filtros">
        {!esCoach && atletaId && (
          <div class="rce-que">
            <button type="button" class="rce-que-btn" data-que-ceno="" aria-label={new Date().getHours() >= 17 || new Date().getHours() < 4 ? '¿Qué ceno? Tres de tus recetas para hoy' : '¿Qué como? Tres de tus recetas para hoy'} onClick={() => setQueCeno(true)}>
              <Icono n="estrella" /> {new Date().getHours() >= 17 || new Date().getHours() < 4 ? '¿Qué ceno?' : '¿Qué como?'}
            </button>
          </div>
        )}
        <div class="selector-chips" role="group" aria-label="Filtrar las recetas">
          {filtros.map(([f, t]) => <button type="button" key={f} aria-pressed={elFiltro === f ? 'true' : 'false'} onClick={() => setFiltro(f)}>{f === 'favoritas' ? `${t}${favoritas.size ? ` (${favoritas.size})` : ''}` : t}</button>)}
        </div>
        {lasDietas.length > 0 && (
          <div class="selector-chips dietas-equipo" role="group" aria-label="Dieta">
            {lasDietas.map(([d, t, n]) => <button type="button" key={d} data-dieta={d} aria-pressed={dietas.includes(d) ? 'true' : 'false'} onClick={() => cambiarDieta(d)}>{t} <span class="num terciario">{n}</span></button>)}
          </div>
        )}
        {/* (los capítulos, en la misma fila: tocar el elegido lo quita, así que «Todo» sobra) */}
        {caps.length > 1 && (
          <div class="selector-chips capitulos-equipo" role="group" aria-label="Capítulo">
            {caps.map((c) => <button type="button" key={c.capitulo} aria-pressed={capitulo === c.capitulo ? 'true' : 'false'} onClick={() => setCapitulo(capitulo === c.capitulo ? null : c.capitulo)}>{c.capitulo} <span class="num terciario">{c.n}</span></button>)}
          </div>
        )}
        </div>
        {racion && (
          <div class="rec-racion" role="note">
            <span class="rec-racion-ico" aria-hidden="true"><Icono n="proteina" /></span>
            <span class="pila-xs"><strong>{`Con tu ración: ${racion} g de proteína o más`}</strong><span class="mini secundario">De más a menos proteína por ración.</span></span>
            <button type="button" class="btn btn-peq plano" onClick={() => setRacion(null)}>Ver todas</button>
          </div>
        )}
        <p class="mini terciario" role="status">{!racion && vistas.length === recetas.length ? resumenRecetario(recetas) : vistas.length === 1 ? '1 receta' : `${vistas.length} recetas`}{ocultas > 0 ? ` · ${ocultas === 1 ? '1 oculta' : `${ocultas} ocultas`} por lo que no comes` : ''}</p>
      </div>
      {deLaFoto?.length ? (
        <section class="seccion" aria-labelledby="cap-foto">
          <div class="seccion-cab"><h2 id="cap-foto">Parecidas a tu foto</h2><button type="button" class="btn btn-peq plano" onClick={() => setDeFoto(null)}>Ver todas</button></div>
          <p class="mini terciario">Las ha elegido tu iPhone por lo que se ve en la foto, sin enviarla a ningún sitio.</p>
          <Bloque capitulo="foto" bloque={null} recetas={deLaFoto} favoritas={favoritas} alAbrir={abrir} reinicio={`foto|${deFoto.ids.join()}`} ajuste={ajuste} />
        </section>
      ) : !vistas.length && racion ? (
        <div class="panel"><Vacio icono="proteina" imagen="vacio-recetas" titulo="Ninguna llega a tu ración" accion={<button type="button" class="btn" onClick={() => setRacion(null)}>Ver todas</button>}>
          {elFiltro !== 'todas' || capitulo || texto || dietas.length ? 'Prueba a quitar algún filtro o la búsqueda.' : 'Ninguna receta del recetario llega aún a tu ración. Puedes ver todas y elegir la que más se acerque.'}
        </Vacio></div>
      ) : racion ? (
        <section class="seccion" aria-labelledby="cap-racion">
          <div class="seccion-cab"><h2 id="cap-racion">Con tu ración</h2><span class="mini terciario">{vistas.length === 1 ? '1 receta' : `${vistas.length} recetas`}</span></div>
          <Bloque capitulo="racion" bloque={null} recetas={vistas} favoritas={favoritas} alAbrir={abrir} reinicio={reinicio} ajuste={ajuste} />
        </section>
      ) : !vistas.length ? (
        <div class="panel"><Vacio icono={elFiltro === 'favoritas' && !texto ? 'estrella' : 'buscar'} imagen={elFiltro === 'favoritas' && !texto ? 'vacio-favoritas' : 'vacio-buscar'} titulo={elFiltro === 'favoritas' && !texto && !capitulo ? 'Aún no has guardado ninguna' : 'Nada con eso'}
          accion={elFiltro === 'favoritas' && !texto && !capitulo && !dietas.length ? null : (
            // (belleza 754) el vacío de un filtro o de una búsqueda ofrece quitarlo allí mismo
            <button type="button" class="btn" onClick={() => { setTexto(''); setCapitulo(null); setFiltro('todas'); setDietas([]); }}>{elFiltro !== 'todas' || capitulo || dietas.length ? 'Quitar los filtros' : 'Quitar la búsqueda'}</button>
          )}>
          {elFiltro === 'favoritas' && !texto && !capitulo ? 'Abre una receta y toca «Guardar» para tenerla aquí a mano.' : 'Prueba con otra palabra o quita algún filtro.'}
        </Vacio></div>
      ) : grupos.map((c) => (
        <section class="seccion" key={c.capitulo} aria-labelledby={`cap-${c.capitulo}`}>
          <div class="seccion-cab"><h2 id={`cap-${c.capitulo}`}>{c.capitulo}</h2><span class="mini terciario">{c.n === 1 ? '1 receta' : `${c.n} recetas`}</span></div>
          <div class="pila">
            {c.bloques.map((b) => <Bloque key={b.bloque} capitulo={c.capitulo} bloque={b.bloque} recetas={b.recetas} favoritas={favoritas} alAbrir={abrir} reinicio={reinicio} ajuste={ajuste} />)}
          </div>
        </section>
      ))}
      {paraEmpezar.length > 0 && (
        <section class="seccion" aria-labelledby="cap-empezar">
          <div class="seccion-cab"><h2 id="cap-empezar">Tres para empezar</h2></div>
          <Bloque capitulo="empezar" bloque={null} recetas={paraEmpezar} favoritas={favoritas} alAbrir={abrir} reinicio={reinicio} ajuste={ajuste} />
        </section>
      )}
      {/* (tacto 242) con la lista entera a la vista, el índice lateral de sus capítulos */}
      {!esCoach && !abierta && grupos.length >= 3 && <IndiceLateral items={grupos.map((c) => ({ id: `cap-${c.capitulo}`, texto: c.capitulo }))} />}
      {editaNoComo && <HojaNoComo valor={noComo} alGuardar={setNoComo} alCerrar={() => setEditaNoComo(false)} />}
      {queCeno && <QueCeno recetas={filtrarRecetas(mias, { dietas, noComo })} macros={(r) => macrosDe(r, (ajuste && ajuste(r)?.factor) || 1)} favoritas={favoritas} conPlan={!!ajuste}
        alAbrir={(r) => { setQueCeno(false); abrir(r, null); }} alCerrar={() => setQueCeno(false)} />}
      {/* (orden 959) «Tus alimentos» y «Ocultar lo que no comes», en su hoja (el botón, junto al buscador) */}
      {verAlimentos && (
        <Hoja titulo="Tus alimentos" alCerrar={() => setVerAlimentos(false)}>
          <div class="pila">
            {atletaId && alimentos.datos && (
              <button type="button" class="btn-texto no-como-btn" data-tus-alimentos="" onClick={() => { setVerAlimentos(false); setEditaAlimentos(true); }}>
                <Icono n="receta" /> <span>{textoAlimentos(alimentos.datos) ? `Tus alimentos: ${textoAlimentos(alimentos.datos)}` : 'Tus alimentos: lo que te gusta y lo que no comes'}</span>
              </button>
            )}
            <button type="button" class="btn-texto no-como-btn" data-no-como="" onClick={() => { setVerAlimentos(false); setEditaNoComo(true); }}>
              <Icono n="ajustes" /> <span>{noComo.length ? `No como: ${noComo.join(', ')}` : 'Ocultar lo que no comes'}</span>
            </button>
          </div>
        </Hoja>
      )}
      {editaAlimentos && <HojaAlimentos atletaId={atletaId} inicial={alimentos.datos} alCerrar={() => setEditaAlimentos(false)} alGuardado={() => alimentos.recargar(true)} />}
      {abierta && <HojaRecetaEquipo r={abierta} favorita={favoritas.has(abierta.id)} esCoach={esCoach} alCerrar={cerrar} ajuste={ajuste ? ajuste(abierta) : null}
        alMarcar={atletaId && !esCoach ? (si) => marcar(abierta, si) : null}
        alAnadir={alAnadir ? (raciones, factor) => { const r = abierta; setAbierta(null); alAnadir(r, raciones, factor); } : null} />}
    </div>
  );
}

// (9/12/2026, unir lo que hay) «Lo que no comes»: unas palabras, separadas por comas. Es un filtro de gustos, y lo dice
function HojaNoComo({ valor, alGuardar, alCerrar }) {
  const [texto, setTexto] = useState(valor.join(', '));
  const lista = limpiarNoComo(texto);
  return (
    <Hoja titulo="Lo que no comes" alCerrar={alCerrar}>
      <Escena id="comida-no-como" />
      <p class="peq secundario">Escribe los alimentos que no quieres ver, separados por comas. Las recetas que los lleven en el nombre o en los ingredientes dejan de salir en el recetario.</p>
      <div class="campo"><label for="no-como">Alimentos</label>
        <input id="no-como" class="entrada" maxLength={240} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="champiñones, atún, picante" autocomplete="off" /></div>
      {lista.length > 0 && <div class="fila-chips" data-no-como-lista="">{lista.map((p) => <span class="chip" key={p}>{p}</span>)}</div>}
      <p class="mini terciario">Se busca cada palabra tal cual, en singular y en plural. No es un control de alergias: si tienes una alergia o una intolerancia, revisa siempre los ingredientes de la receta. Se guarda solo en este móvil.</p>
      <button type="button" class="btn btn-primario btn-grande" onClick={() => { alGuardar(lista); alCerrar(); }}>Guardar</button>
      {valor.length > 0 && <button type="button" class="btn plano" onClick={() => { alGuardar([]); alCerrar(); }}>Quitar el filtro</button>}
    </Hoja>
  );
}

// Una receta del recetario, entera: la entrada, sus etiquetas, los macros por ración, los ingredientes para las
// raciones que se cocinen (con sus medidas caseras), los pasos numerados y las notas.
// ajuste ({ factor, toma, kcalToma } o, desde el menú, { factor, desdeMenu }): la ración a la medida del atleta, que
// puede ver también la original. alAnadir(raciones, factor).
export function HojaRecetaEquipo({ r: breve, favorita = false, esCoach = false, alCerrar, alMarcar = null, alAnadir = null, ajuste = null }) {
  const { api, aviso, atleta: yo } = useApp();
  // La foto grande (si la tiene) llega aparte; lo demás ya está. (9/12/2026) Se pide siempre: su miniatura puede no haber
  // llegado todavía (ahora van por partes), y la receta sin foto no trae nada
  // (fotos de la casa) la que lleva foto de la casa no pide la grande a la base
  const casa = useFotoCasa(breve.nombre);
  const completa = useCarga(() => (casa ? Promise.resolve(null) : api.receta(breve.id).catch(() => null)), [breve.id, casa]);
  const r = completa.datos ? { ...breve, foto: completa.datos.foto || null, foto_mini: breve.foto_mini || completa.datos.foto_mini || null } : breve;
  const l = r.libro || {};
  const base = Number(r.raciones || 1);
  const [raciones, setRaciones] = useState(base);
  const [ocupado, una] = useUnaVez();
  const hayAjuste = !!ajuste && ajuste.factor !== 1;
  const [ajustada, setAjustada] = useState(true);
  const f = hayAjuste && ajustada ? ajuste.factor : 1;
  const m = macrosDe(r, f, 1);
  const tiempo = textoTiempo(r);
  // (9/12/2026, tanda 2: cocinar para más de uno) con la receta ajustada a su plan y varias raciones, las demás pueden ser
  // para otros de casa: la suya va ajustada y las otras, la ración de la receta (se recuerda en el móvil)
  const [paraOtros, setParaOtros] = usePreferencia('fbe-receta-casa', false);
  const deCasa = !esCoach && f !== 1 && raciones > 1 && !!paraOtros;
  const reparto = repartoDeCasa(f, raciones);
  const lineas = deCasa ? lineasIngredientes(r, 1, reparto.total) : lineasIngredientes(r, raciones, f);
  const pasos = pasosDe(r);
  // (tacto 240) al guardarla, la estrella salta con tres chispas y su toque
  const estrella = useRef(null);
  const marcar = () => una(async () => {
    if (!favorita) { estrellaSalta(estrella.current); vibrar('hecho'); }
    try { await alMarcar(!favorita); aviso(favorita ? 'Ya no está guardada' : 'Guardada en tus favoritas'); } catch (e) { aviso(e.message, 'error'); }
  });
  // (tacto 238) el modo cocina: un paso por pantalla
  const [cocina, setCocina] = useState(false);
  return (
    <Hoja titulo={r.nombre} alCerrar={alCerrar} ancho>
      <div class="pila receta-detalle receta-equipo">
        {/* (tacto 240) dos toques en la foto también la guardan */}
        {(casa || r.foto || r.foto_mini) && <FotoGuardable puede={!esCoach && !!alMarcar && !favorita && !ocupado} alGuardar={marcar}><FotoReceta receta={r} grande /></FotoGuardable>}
        <p class="mini terciario receta-equipo-donde">{[capituloDe(r), bloqueDe(r)].filter(Boolean).join(' · ')}</p>
        {l.descripcion && <p class="receta-equipo-entrada">{l.descripcion}</p>}
        <div class="fila-chips">
          {tiempo && <span class="chip"><Icono n="reloj" />{tiempo}</span>}
          {l.dificultad && <span class="chip">{l.dificultad}</span>}
          {textoBatch(r) && <span class="chip">{textoBatch(r)}</span>}
          {l.objetivo && l.objetivo !== 'Todos' && <span class="chip morado">{l.objetivo}</span>}
          {l.rendimiento && <span class="chip">Sale: {l.rendimiento}</span>}
        </div>
        <div class="panel panel-pad pila-s">
          <div class="cifras-receta num" aria-label={`Por ración: ${textoMacros(m)}`}>
            <span><b>{m.kcal == null ? '—' : num(m.kcal, 0)}</b><span class="mini terciario">kcal</span></span>
            <span style={{ '--c': COLOR_MACRO.proteina }}><b>{m.proteina_g == null ? '—' : num(m.proteina_g, 1)}</b><span class="mini terciario">g prot.</span></span>
            <span style={{ '--c': COLOR_MACRO.carbos }}><b>{m.carbos_g == null ? '—' : num(m.carbos_g, 1)}</b><span class="mini terciario">g hidr.</span></span>
            <span style={{ '--c': COLOR_MACRO.grasa }}><b>{m.grasa_g == null ? '—' : num(m.grasa_g, 1)}</b><span class="mini terciario">g grasa</span></span>
          </div>
          <p class="mini terciario">{l.porcion || (base > 1 ? `Por ración: la receta da para ${base} raciones.` : 'Por ración.')}</p>
          {hayAjuste && ajustada && (
            <p class="mini secundario ajuste-receta"><Icono n="nutricion" /> {ajuste.desdeMenu ? `Ajustada a tu plan, como la apuntaste: ×${num(ajuste.factor, 2)} de la receta.`
              : `Ajustada a tu plan: tu ${NOMBRE_TOMA[ajuste.toma].toLowerCase()} ronda las ${num(ajuste.kcalToma, 0)} kcal, así que la ración va ×${num(ajuste.factor, 2)}.`}</p>
          )}
          {hayAjuste && <button type="button" class="btn btn-peq plano" aria-pressed={ajustada ? 'false' : 'true'} onClick={() => setAjustada(!ajustada)}>{ajustada ? 'Ver la receta original' : 'Ajustarla a tu plan'}</button>}
        </div>
        {lineas.length > 0 && (
          <section class="pila-s">
            <h3 class="etq">Ingredientes{f !== 1 ? ', a tu medida' : ''}</h3>
            <div class="separa">
              <span class="peq">{raciones === 1 ? 'Para una ración' : `Para ${num(raciones, 0)} raciones`}</span>
              <div style="max-width:150px"><Paso valor={raciones} paso={1} min={1} max={20} dec={0} etiqueta="raciones que cocinas" alCambiar={(v) => v && setRaciones(v)} /></div>
            </div>
            {!esCoach && f !== 1 && raciones > 1 && (
              <label class="casilla receta-casa" data-receta-casa=""><input type="checkbox" checked={!!paraOtros} onChange={() => setParaOtros(!paraOtros)} />
                <span class="peq">Las demás son para otros de casa{deCasa && <span class="mini secundario receta-reparto" data-receta-reparto=""> · tu parte, una ración ×{num(f, 2)}; {reparto.otras === 1 ? 'la otra' : `las otras ${reparto.otras}`}, la de la receta</span>}</span>
              </label>
            )}
            {/* (tacto 237 y 241) se tachan al tocarlos (lo que ya tienes) y sus cantidades ruedan al cambiar las raciones */}
            <Ingredientes receta={r.id} lineas={lineas} />
            <p class="mini terciario coc-pista">Toca lo que ya tienes en casa para tacharlo.</p>
          </section>
        )}
        {pasos.length > 0 && (
          <section class="pila-s">
            <h3 class="etq">Preparación</h3>
            {/* (tacto 239) los tiempos se tocan: «10 minutos» arranca su temporizador */}
            <ol class="pasos-receta">{pasos.map((p, k) => <li key={k}><span class="coc-paso-t"><PasoConTiempos texto={p} receta={r.id} nombre={r.nombre} /></span></li>)}</ol>
            <button type="button" class="btn coc-cocinar" onClick={() => setCocina(true)}><Icono n="ampliar" /> Modo cocina</button>
          </section>
        )}
        {l.encaje && <section class="pila-s"><h3 class="etq etq-con-ilu"><Imagen id="receta-encaja" clase="ico-ilu" tamanos="44px" />Cómo encaja en tu día</h3><p class="peq">{l.encaje}</p></section>}
        {l.nota && <div class="nota-coach"><Icono n="mensaje" /><div><strong>{esCoach ? 'Tu nota: ' : yo?.modalidad === 'por_su_cuenta' ? 'Nota: ' : 'Nota de tu coach: '}</strong>{l.nota}</div></div>}
        {!esCoach && (alAnadir || alMarcar) && (
          <div class="pila-s">
            {alAnadir && <button class="btn btn-primario btn-grande" onClick={() => alAnadir(1, f)}><Icono n="calendario" /> Añadir a tu menú{f !== 1 ? ' (a tu medida)' : ''}</button>}
            {alMarcar && (
              <button ref={estrella} class="btn coc-guardar" aria-pressed={favorita ? 'true' : 'false'} disabled={ocupado} onClick={marcar}>
                <Icono n="estrella" class={favorita ? 'favorita' : ''} /> {favorita ? 'Guardada' : 'Guardar'}
              </button>
            )}
          </div>
        )}
        {/* (114) compartirla en el muro del equipo (quien está dentro) */}
        {!esCoach && <BotonCompartirReceta receta={r} />}
        <PastillaCocina />
      </div>
      {cocina && <ModoCocina receta={r.id} nombre={r.nombre} pasos={pasos} lineas={lineas} alCerrar={() => setCocina(false)} />}
    </Hoja>
  );
}
