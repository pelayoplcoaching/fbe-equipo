// (IA del iPhone, segunda tanda, 14/12/2026) «¿Qué ceno?» (o «¿Qué como?»), desde el recetario del equipo: tres de sus
// recetas que encajan con lo que le queda hoy (si su plan cuenta kcal) y con lo que pide. Elige, no inventa: las cifras son
// las de cada receta. En el iPhone con Apple Intelligence, lo que pide con sus palabras lo entiende el modelo, que solo
// elige nombres de la lista. Va aparte: se pide al tocar el botón.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, usePreferencia } from '../comunes.jsx';
import { pluginNativo } from '../nativo.js';
import { Dictar } from '../Dictar.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
anadirImagenes(LISTA_TROZOS);
import { hoyISO } from '../../logica/fechas.js';
import { num } from '../../logica/calculos.js';
import { textoTiempo } from '../../logica/recetario-equipo.js';
import { tomaDeLaHora, quedanDelDia, recetasDeLaToma, leerDeseo, aplicarDeseo, ordenarCenas, instruccionesCena, leerElegidas } from '../../logica/que-ceno.js';

// (21/12/2026) «Con lo que tengo»: escribe lo que hay en casa (o, en el iPhone con iOS 27, una foto de la nevera) y salen las que
// puede hacer y qué le falta de cada una (logica/lo-que-tengo.js)
import { leerTengo, recetasConLoQueTengo, textoFaltan, INSTRUCCIONES_NEVERA, PREGUNTA_NEVERA, leerNevera, MAX_TENGO } from '../../logica/lo-que-tengo.js';

const NADA = [];

// recetas: las suyas (sin lo que no come y con sus dietas); macros(r): { kcal, proteina_g } de la ración que ve; favoritas:
// Set de ids; conPlan: lleva la nutrición con su consentimiento (entonces se mira lo que le queda hoy); alAbrir(r); alCerrar()
export function QueCeno({ recetas = [], macros = (r) => r, favoritas = new Set(), conPlan = false, alAbrir, alCerrar }) {
  const { api, atleta } = useApp();
  const hoy = hoyISO();
  const [toma, setToma] = useState(() => tomaDeLaHora(new Date().getHours()));
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState(0);
  const [deIA, setDeIA] = useState(null);   // { texto, toma, elegidas: [ids] }
  const [modelo, setModelo] = useState(null);
  const [pensando, setPensando] = useState(false);
  const [conCasa, setConCasa] = useState(false);     // «Con lo que tengo»
  const [guardado, setTengo] = usePreferencia('fbe-lo-que-tengo', []);
  const tengo = useMemo(() => (Array.isArray(guardado) ? guardado.filter((x) => typeof x === 'string') : NADA), [guardado]);
  const [apunto, setApunto] = useState('');
  const [fotos, setFotos] = useState(false);
  const [mirando, setMirando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [dicho, setDicho] = useState(0);   // (IA del iPhone, tercera tanda) lo que pide, hablando
  const [elegido] = usePreferencia(`fbe-nut-dia-${hoy}`, null);
  // Lo que le queda hoy (como el dial de Hoy): solo si lleva la nutrición y su plan cuenta kcal
  const res = useCarga(() => (conPlan ? api.resumenNutricion(atleta.id, hoy, { entrenaHoy: elegido ? elegido === 'entreno' : null }).catch(() => null) : Promise.resolve(null)), [atleta.id, hoy, conPlan, elegido]);
  const quedan = useMemo(() => (res.datos?.objetivoHoy ? quedanDelDia(res.datos.objetivoHoy, res.datos.hoy || null) : null), [res.datos]);
  useEffect(() => {
    if (!pluginNativo('FbeApp')?.iaResponder) return undefined;
    let vivo = true;
    import('../../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo) { setModelo(e.modelo); setFotos(!!e.fotos && !!pluginNativo('FbeApp')?.iaImagen); } }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const deseo = useMemo(() => leerDeseo(texto), [texto]);
  const deLaToma = useMemo(() => recetasDeLaToma(recetas, toma), [recetas, toma]);
  const filtradas = useMemo(() => aplicarDeseo(deLaToma, deseo), [deLaToma, deseo]);
  const ordenadas = useMemo(() => ordenarCenas(filtradas, { macros, quedan, favoritas }), [filtradas, macros, quedan, favoritas]);
  const conIA = deIA && deIA.texto === texto.trim() && deIA.toma === toma;
  // (las de casa: entre todas las de esa comida, ordenadas antes por lo que le queda hoy)
  const deCasa = useMemo(() => (conCasa ? recetasConLoQueTengo(ordenarCenas(deLaToma, { macros, quedan, favoritas }), tengo) : []), [conCasa, tengo, deLaToma, macros, quedan, favoritas]);
  const faltan = useMemo(() => new Map(deCasa.map((x) => [x.r.id, x.faltan])), [deCasa]);
  const anadir = (l) => { const ya = new Set(tengo); setTengo([...tengo, ...l.filter((x) => !ya.has(x))].slice(0, MAX_TENGO)); setPagina(0); };
  const apuntar = (e) => { e?.preventDefault?.(); const l = leerTengo(apunto); if (l.length) { anadir(l); setApunto(''); setAviso(null); } };
  const mirarFoto = async (archivo) => {
    if (!archivo || mirando) return;
    setMirando(true); setAviso(null);
    try {
      const [{ fotoParaModelo }, ia] = await Promise.all([import('../../logica/ia-comida.js'), import('../../datos/ia-iphone.js')]);
      const l = leerNevera(await ia.responderConFoto(INSTRUCCIONES_NEVERA, PREGUNTA_NEVERA, await fotoParaModelo(archivo), { tope: 200 }));
      if (l.length) anadir(l); else setAviso('No he reconocido alimentos en la foto. Prueba con más luz o escríbelos.');
    } catch { setAviso('No he podido mirar la foto. Prueba otra vez.'); }
    setMirando(false);
  };
  const lista = conCasa ? deCasa.map((x) => x.r) : conIA ? deIA.elegidas.map((id) => deLaToma.find((r) => r.id === id)).filter(Boolean) : ordenadas;
  const vistas = lista.slice(pagina * 3, pagina * 3 + 3);
  useEffect(() => { setPagina(0); }, [texto, toma]);
  const raras = deseo.raras || [];
  const puedeIA = modelo === 'si' && raras.length > 0 && !conIA && filtradas.length > 0;
  const entender = async () => {
    if (!puedeIA || pensando) return;
    setPensando(true);
    const pedido = texto.trim(), base = ordenadas;
    try {
      const m = await import('../../datos/ia-iphone.js');
      const r = await m.responder(instruccionesCena(base.map((x) => x.nombre), toma), pedido, { tope: 120 });
      setDeIA({ texto: pedido, toma, elegidas: leerElegidas(r, base).map((x) => x.id) });
    } catch { setDeIA({ texto: pedido, toma, elegidas: [] }); }
    setPensando(false);
  };
  useEffect(() => { if (dicho && puedeIA) entender(); }, [dicho]);
  const cifras = (r) => {
    const m = macros(r) || {};
    const t = textoTiempo(r);
    return [m.kcal != null ? `${num(m.kcal, 0)} kcal` : null, m.proteina_g != null ? `${num(m.proteina_g, 0)} g de proteína` : null, t || null].filter(Boolean).join(' · ');
  };
  const titulo = toma === 'cena' ? '¿Qué ceno?' : '¿Qué como?';
  return (
    <Hoja titulo={titulo} alCerrar={alCerrar} clase="qc-hoja">
      <div class="pila qc-raiz">
        {hayImagen('ia-que-ceno') && <div class="qc-ilu"><Imagen id="ia-que-ceno" clase="franja-ilu" tamanos="128px" /></div>}
        <div class="selector-chips" role="group" aria-label="Para">
          {[['comida', 'Comida'], ['cena', 'Cena']].map(([t, n]) => <button type="button" key={t} aria-pressed={toma === t ? 'true' : 'false'} onClick={() => setToma(t)}>{n}</button>)}
        </div>
        {quedan && (
          <p class="peq qc-quedan" data-quedan={quedan.kcal}>
            {quedan.kcal > 0
              ? <>Hoy te quedan <strong class="num">{num(quedan.kcal, 0)} kcal</strong>{quedan.proteina > 0 ? <> y <strong class="num">{num(quedan.proteina, 0)} g</strong> de proteína</> : ''}.</>
              : 'Hoy ya llegas a las kcal de tu plan.'}
          </p>
        )}
        <div class="segmentos qc-modo" role="group" aria-label="Cómo elegir">
          <button type="button" aria-pressed={conCasa ? 'false' : 'true'} onClick={() => { setConCasa(false); setPagina(0); }}>Lo que me apetece</button>
          <button type="button" aria-pressed={conCasa ? 'true' : 'false'} onClick={() => { setConCasa(true); setPagina(0); }}>Con lo que tengo</button>
        </div>
        {conCasa && (
          <div class="pila-s qc-casa">
            <div class="qc-fila-q">
              <form class="buscador" onSubmit={apuntar}>
                <Icono n="mas" />
                <input class="entrada" type="text" enterkeyhint="done" maxLength={120} value={apunto} onInput={(e) => setApunto(e.currentTarget.value)} onBlur={apuntar}
                  placeholder="Pollo, calabacín, huevos…" aria-label="Lo que tienes en casa" />
              </form>
              <Dictar etiqueta="Hablar" clase="qc-dictar" alTexto={(t) => { const l = leerTengo(t); if (l.length) anadir(l); }} />
            </div>
            {fotos && (
              <label class="btn btn-peq qc-foto" aria-busy={mirando ? 'true' : undefined}><Icono n="camara" /> {mirando ? 'Mirando la foto…' : 'Foto de la nevera'}
                <input type="file" accept="image/*" class="sr" disabled={mirando} onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; mirarFoto(f); }} />
              </label>
            )}
            {aviso && <p class="peq secundario" role="status">{aviso}</p>}
            {tengo.length > 0 && (
              <ul class="qc-tengo" aria-label="Lo que tienes">
                {tengo.map((x) => <li key={x}><button type="button" class="qc-tengo-b" aria-label={`Quitar ${x}`} onClick={() => { setTengo(tengo.filter((y) => y !== x)); setPagina(0); }}>{x}<Icono n="cerrar" /></button></li>)}
                {tengo.length > 1 && <li><button type="button" class="btn-texto mini" onClick={() => setTengo([])}>Quitar todo</button></li>}
              </ul>
            )}
          </div>
        )}
        {!conCasa && <div class="qc-fila-q">
          <form class="buscador" onSubmit={(e) => { e.preventDefault(); entender(); }}>
            <Icono n="receta" />
            <input class="entrada" type="search" enterkeyhint="search" maxLength={80} value={texto} onInput={(e) => setTexto(e.currentTarget.value)}
              placeholder="¿Algo en concreto? Rápida, con pescado, sin horno…" aria-label="Lo que te apetece (opcional)" />
          </form>
          <Dictar etiqueta="Hablar" clase="qc-dictar" alTexto={(t) => { setTexto(t.replace(/[.\s]+$/, '').slice(0, 80)); setDicho((n) => n + 1); }} />
        </div>}
        {!conCasa && puedeIA && (
          <button type="button" class="btn btn-peq qc-ia" onClick={entender} disabled={pensando} aria-busy={pensando ? 'true' : undefined}>
            <Icono n="estrella" /> {pensando ? 'Leyendo lo que pides…' : 'Entenderlo con tu iPhone'}
          </button>
        )}
        {res.cargando && conPlan && !res.datos && <p class="mini terciario">Mirando lo que te queda hoy…</p>}
        {vistas.length > 0 ? (
          <ul class="panel lista qc-lista" aria-label="Recetas que encajan">
            {vistas.map((r) => (
              <li key={r.id}>
                <button type="button" class="qc-fila" data-receta={r.id} onClick={() => alAbrir(r)}>
                  <span class="pila-xs qc-texto"><span class="qc-nombre">{r.nombre}{favoritas.has(r.id) ? <span class="sr"> (favorita)</span> : null}</span><span class="mini secundario num">{cifras(r)}</span>{conCasa && <span class={`mini qc-falta ${faltan.get(r.id)?.length ? "" : "qc-todo"}`}>{textoFaltan(faltan.get(r.id) || [])}</span>}</span>
                  <Icono n="derecha" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p class="peq secundario" role="status">{conCasa ? (tengo.length ? `Con eso no da para ninguna de tus recetas de ${toma === 'cena' ? 'cenas' : 'comidas'}: apunta algo más.` : 'Apunta lo que tienes en casa y te digo qué puedes hacer y qué te falta.') : deLaToma.length ? `Ninguna de tus recetas encaja con «${texto.trim()}». Prueba con otra cosa o bórralo.` : `No hay recetas de ${toma === 'cena' ? 'cenas' : 'comidas'} en el recetario.`}</p>
        )}
        {lista.length > 3 && <button type="button" class="btn-texto qc-otras" onClick={() => setPagina((pagina + 1) % Math.ceil(lista.length / 3))}><Icono n="reiniciar" /> Otras tres</button>}
        {!conCasa && raras.length > 0 && !conIA && filtradas.length > 0 && <p class="mini terciario">No he encontrado «{raras.join(' ')}» en tus recetas: te enseño las que encajan con lo demás.</p>}
        {!conCasa && conIA && !lista.length && <p class="mini terciario">Tu iPhone no ha encontrado ninguna que encaje: borra lo que has escrito para ver las demás.</p>}
        <p class="mini terciario">{conCasa ? `Son recetas del equipo que llevan lo que tienes; el aceite, la sal y las especias no cuentan.${fotos ? ' La foto la mira tu iPhone: no se guarda ni sale de él.' : ''}` : conIA ? 'Tu iPhone ha elegido entre tus recetas lo que pides; las cifras son las de cada receta.' : quedan ? 'Elegidas de tus recetas por lo que te queda hoy y lo que pides.' : 'Elegidas de tus recetas: primero las que más proteína tienen para sus kcal.'}</p>
      </div>
    </Hoja>
  );
}
