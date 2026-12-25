// (24/12/2026, encargo de Pelayo) El directorio de gimnasios, en pantalla: buscar uno, su ficha (dirección, horario y lo que publica
// su web) y «Tu gimnasio», donde el atleta elige el suyo y, si quiere, marca en un minuto qué hay. Lo usan su perfil, el cuestionario
// del bloque y la app del coach. Nada de esto cambia su programación: su coach lo ve. Lógica en logica/gimnasios.js.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Segmentos, Cargando } from './comunes.jsx';
import { EQUIPO, GRUPOS_EQUIPO, KG_MANCUERNAS, LARGO_GIMNASIO, TIPO_GIMNASIO, buscarGimnasios, dondeEsta, enMapas, horarioLegible, loPublicado } from '../logica/gimnasios.js';
import { CUANTOS_GIMNASIOS, cargarGimnasios, gimnasioPorId, guardarGimnasio, leerGimnasio, masDelGimnasio } from '../datos/api-gimnasios.js';
import { hoyISO } from '../logica/fechas.js';
import { aCuanto, cercaDe, conPuntoFiable } from '../logica/cerca.js';
import { BotonCerca, textoCerca, useCerca } from './Cerca.jsx';
import { vibrar } from './hapticos.js';
import { perezoso } from './perezoso.jsx';
import { kilosVacio, tiposDeEquipo } from '../logica/maquinas.js';
import { cargarMaquinas } from '../datos/api-maquinas.js';
const HojaMaquina = perezoso(() => import('./Maquina.jsx'), 'HojaMaquina', { mientras: null });
const HojaQueMaquina = perezoso(() => import('./QueMaquina.jsx'), 'HojaQueMaquina', { mientras: null });
// (con este trozo: comparten los estilos, y aparte irían al arranque)
import { EntrenarFuera, HojaEntrenarFuera } from './EntrenarFuera.jsx';
export { EntrenarFuera, HojaEntrenarFuera };
const FichaEjercicio = perezoso(() => import('./FichaEjercicio.jsx'), 'FichaEjercicio', { mientras: null });

const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const enFrase = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const alternar = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);

// ---------- Buscar ----------
// alElegir(g): la ficha elegida. alNoEsta(texto): «no sale el mío». filtros: los de la cadena y la provincia (la app del coach)
export function BuscarGimnasio({ alElegir, alNoEsta = null, filtros = false, empieza = '', pie = null, mapa: Mapa = null }) {
  const lista = useCarga(() => cargarGimnasios(), []);
  const [q, setQ] = useState(empieza);
  const [cadena, setCadena] = useState('');
  const [provincia, setProvincia] = useState('');
  const campo = useRef(null);
  const x = lista.datos;
  // (con una cadena elegida, los de esa cadena en cada provincia)
  const cuentas = useMemo(() => { const n = (x?.provincias || []).map(() => 0); if (x && filtros) for (const g of x.g) if (!cadena || g.cadena === cadena) n[g.prov] += 1; return n; }, [x, cadena]);
  const cerca = useCerca({ alPedir: () => { setQ(''); setProvincia(''); } }), { donde } = cerca;
  const hay = donde || q.trim().length > 1 || cadena || provincia !== '';
  const xs = useMemo(() => (x && donde ? cercaDe(donde, conPuntoFiable(x.g), { vale: cadena ? (g) => g.cadena === cadena : null }) : x && hay ? buscarGimnasios(x, q, { max: 40, cadena: cadena || null, provincia: provincia === '' ? null : Number(provincia) }) : []), [x, q, cadena, provincia, donde]);
  useEffect(() => { if (!filtros) campo.current?.focus({ preventScroll: true }); }, []);
  // (lo que puso como su gimnasio en el equipo, ya escrito; si así no sale ninguno, en blanco)
  useEffect(() => { if (x && empieza && q === empieza && !buscarGimnasios(x, empieza, { max: 1 }).total) setQ(''); }, [x]);
  return (
    <div class="pila gim-buscar">
      <div class="buscador"><Icono n="buscar" />
        <input ref={campo} class="entrada" type="search" enterkeyhint="search" autocomplete="off" aria-label="Buscar gimnasio" placeholder="Nombre, ciudad o calle" value={q} onInput={(e) => { cerca.quitar(); setQ(e.currentTarget.value); }} /></div>
      <BotonCerca cerca={cerca} />
      {/* (Pelayo, 24/12: algunas atletas entrenan fuera de España) Escribirlo a mano, a la vista desde el principio y siempre en el mismo sitio */}
      {alNoEsta && <button type="button" class="btn-texto gim-todo gim-texto" onClick={() => alNoEsta(q.trim())}>No sale o es de otro país: lo escribo yo</button>}
      {filtros && x && (
        <div class="gim-filtros">
          <select class="entrada" aria-label="Cadena" value={cadena} onChange={(e) => setCadena(e.currentTarget.value)}>
            <option value="">Todas las cadenas</option>{Object.entries(x.cadenas).map(([k, [n, c]]) => <option key={k} value={k}>{n} ({c})</option>)}</select>
          <select class="entrada" aria-label="Provincia" value={provincia} onChange={(e) => { cerca.quitar(); setProvincia(e.currentTarget.value); }}>
            <option value="">Toda España</option>{x.provincias.map((p, i) => <option key={p} value={i}>{p} ({miles(cuentas[i])})</option>)}</select>
        </div>
      )}
      {Mapa && x && !donde && !q.trim() && (provincia === '' ? <Mapa provincias={x.provincias} cuentas={cuentas} alElegir={(i) => { vibrar('elegir'); setProvincia(String(i)); }} />
        : <button type="button" class="btn btn-peq gim-todo" onClick={() => setProvincia('')}>Volver al mapa</button>)}
      {lista.error ? <div class="error" role="alert">{lista.error.message} <button type="button" class="btn btn-peq" onClick={() => lista.recargar()}>Probar otra vez</button></div>
        : !x ? <Cargando texto="Bajando la lista" />
          : !hay ? <p class="peq secundario">{miles(CUANTOS_GIMNASIOS)} gimnasios de toda España. Escribe el nombre y la ciudad: «Basic-Fit Oviedo».</p>
            : (
              <>
                <p class="peq secundario" role="status">{donde ? <>{textoCerca(xs, 40)} Dónde estás no sale de tu móvil.</> : !xs.total ? 'No sale ninguno con esa búsqueda.' : xs.total > xs.length ? `Salen ${xs.length} de ${miles(xs.total)}. Añade la ciudad o la calle.` : xs.total === 1 ? 'Sale uno.' : `Salen ${xs.total}.`}</p>
                {xs.length > 0 && <ul class="lista gim-lista">{xs.map((g) => (
                  <li key={g.id}><button type="button" class="gim-fila" data-gim={g.id} onClick={() => { vibrar('elegir'); alElegir(g); }}>
                    <Icono n="ubicacion" /><span><strong>{g.nombre}</strong><span class="peq secundario">{g.m != null && `${aCuanto(g.m)} · `}{dondeEsta(g)}</span></span><Icono n="derecha" />
                  </button></li>
                ))}</ul>}
              </>
            )}
      {pie}
    </div>
  );
}

// ---------- La ficha ----------
export function DatosGimnasio({ g }) {
  const mas = useCarga(() => ('deCadena' in g ? Promise.resolve(g) : masDelGimnasio(g).catch(() => ({}))), [g.id]);
  const m = mas.datos || {}, horario = horarioLegible(m.h), publica = loPublicado(m.m), marcas = m.m?.marcas || m.deCadena?.marcas || [], cadena = loPublicado({ hay: (m.deCadena?.hay || []).filter((k) => !m.m?.hay?.includes(k)) });
  return (
    <div class="pila gim-datos">
      <p class="gim-donde"><Icono n="ubicacion" /><span>{dondeEsta(g) || g.municipio}</span></p>
      {TIPO_GIMNASIO[m.t] && <p><span class="chip">{TIPO_GIMNASIO[m.t]}</span></p>}
      {horario && <div><h3 class="gim-t">Horario</h3><dl class="gim-horario">{horario.map(([d, h]) => <div key={d}><dt>{d}</dt><dd>{h}</dd></div>)}</dl></div>}
      {(publica.length > 0 || cadena.length > 0 || marcas.length > 0) && (
        <div><h3 class="gim-t">Lo que sale en su web</h3>
          {publica.length > 0 && <ul class="gim-chips">{publica.map((t) => <li key={t} class="chip">{t}</li>)}</ul>}
          {cadena.length > 0 && <p class="peq secundario">{g.marca || 'La cadena'} dice que en todos sus clubes hay {enFrase(cadena.map((t) => t.toLowerCase()))}.</p>}
          {marcas.length > 0 && <p class="peq secundario">Marcas: {marcas.join(', ')}.</p>}</div>
      )}
      <div class="fila-envolver">
        <a class="btn btn-peq" href={enMapas(g)} target="_blank" rel="noopener">Fotos y opiniones en Google Maps</a>
        {m.w && <a class="btn btn-peq" href={m.w} target="_blank" rel="noopener">Su web</a>}
      </div>
      {horario && <p class="mini terciario">El horario puede cambiar en festivos: confírmalo con ellos.</p>}
    </div>
  );
}

// ---------- Qué hay allí ----------
export function QueHay({ valor, alCambiar, kg, alKg }) {
  const todos = EQUIPO.map(([k]) => k), completo = valor.length === todos.length;
  return (
    <div class="pila">
      <button type="button" class="btn btn-peq gim-todo" aria-pressed={completo ? 'true' : 'false'} onClick={() => { vibrar('elegir'); alCambiar(completo ? [] : todos); }}>{completo ? 'Desmarcar todo' : 'Hay de todo'}</button>
      {GRUPOS_EQUIPO.map(([g, t]) => (
        <div class="campo" key={g}><span class="etq" id={`equipo-${g}`}>{t}</span>
          <div class="zonas elegir" role="group" aria-labelledby={`equipo-${g}`}>
            {EQUIPO.filter(([, , x]) => x === g).map(([k, n]) => <button type="button" key={k} aria-pressed={valor.includes(k) ? 'true' : 'false'} onClick={() => { vibrar('elegir'); alCambiar(alternar(valor, k)); }}>{n}</button>)}
          </div></div>
      ))}
      <div class="campo"><span class="etq">¿Hasta cuántos kilos llegan las mancuernas? (si lo sabes)</span>
        <Segmentos etiqueta="Kilos de la mancuerna más pesada" opciones={KG_MANCUERNAS.map((n) => [n, String(n), `${n} kilos`])} valor={kg} alCambiar={alKg} /></div>
    </div>
  );
}

// ---------- «Tu gimnasio» ----------
const TITULO = { buscar: 'Busca tu gimnasio', ficha: 'Tu gimnasio', mano: 'Tu gimnasio', hay: '¿Qué hay en tu gimnasio?', mio: 'Tu gimnasio' };
// alCambiar(d): lo guardado cada vez (null si lo quita). Se abre por lo que haya: su gimnasio o el buscador
// deCamino: se abre desde otra pantalla (el cuestionario): al acabar de marcar se cierra sola
export function HojaTuGimnasio({ alCerrar, alCambiar = null, inicial = undefined, deCamino = false }) {
  const { api, backend, atleta, aviso } = useApp();
  const suyo = useCarga(async () => {
    const d = inicial !== undefined ? inicial : await leerGimnasio(backend, atleta.id);
    return { d, enEquipo: d ? '' : (await Promise.resolve(api.miembroComunidad?.()).catch(() => null))?.gimnasio || '' };
  }, [atleta.id]);
  const [vista, setVista] = useState(null);           // buscar | ficha | mano | hay | mio
  const [d, setD] = useState(null);                   // lo guardado
  const [elegido, setElegido] = useState(null);       // el que está mirando, antes de decir que es el suyo
  const [ultima, setUltima] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const titulo = useRef(null);
  const listo = !!suyo.datos;
  useEffect(() => { if (listo) { setD(suyo.datos.d); setVista(suyo.datos.d ? 'mio' : 'buscar'); } }, [listo]);
  useEffect(() => { if (vista && vista !== 'buscar') titulo.current?.focus({ preventScroll: true }); }, [vista]);
  const guardar = async (x, sigue) => {
    setGuardando(true); setError(null);
    try { const n = await guardarGimnasio(backend, atleta.id, x); setD(n); alCambiar?.(n); vibrar('hecho'); if (sigue === 'mio') { aviso('Guardado'); if (deCamino) { alCerrar(); return; } } setVista(sigue); } catch (e) { setError(e.message); } finally { setGuardando(false); }
  };
  const esMio = (g) => guardar({ id: g.id, nombre: g.nombre, ciudad: g.municipio || g.ciudad, hay: null }, 'hay');
  return (
    <Hoja titulo={TITULO[vista] || 'Tu gimnasio'} alCerrar={alCerrar}>
      <div class="pila gim-hoja" data-vista={vista || undefined}>
        {suyo.error ? <div class="error" role="alert">{suyo.error.message}</div> : !vista ? <Cargando /> : null}
        {error && <div class="error" role="alert">{error}</div>}
        {vista === 'buscar' && <BuscarGimnasio empieza={d ? '' : suyo.datos?.enEquipo || ''} alElegir={(g) => { setElegido(g); setVista('ficha'); }} alNoEsta={(q) => { setUltima(q); setVista('mano'); }} pie={<Fuentes />} />}
        {vista === 'ficha' && elegido && (
          <>
            <h3 class="gim-nombre" ref={titulo} tabIndex={-1}>{elegido.nombre}</h3>
            <DatosGimnasio g={elegido} />
            <button type="button" class="btn btn-primario btn-grande" disabled={guardando} onClick={() => esMio(elegido)}>Entreno aquí</button>
            <button type="button" class="btn" onClick={() => setVista('buscar')}>Buscar otro</button>
          </>
        )}
        {vista === 'mano' && <AMano nombre={ultima} guardando={guardando} alGuardar={(x) => guardar({ ...x, id: null, hay: null }, 'hay')} alVolver={() => setVista('buscar')} />}
        {vista === 'hay' && d && <Marcar d={d} guardando={guardando} titulo={titulo} alGuardar={(x) => guardar({ ...d, ...x, mirado: hoyISO() }, 'mio')} alDejar={() => (deCamino ? alCerrar() : setVista('mio'))} />}
        {vista === 'mio' && d && <ElMio d={d} titulo={titulo} alMarcar={() => setVista('hay')} alCambiar={() => setVista('buscar')} alQuitar={() => guardar(null, 'buscar')} alMaquinas={(maquinas) => guardar({ ...d, maquinas }, 'mio')} alHay={(hay, maquinas) => guardar({ ...d, hay, maquinas }, 'mio')} />}
      </div>
    </Hoja>
  );
}
const Fuentes = () => <p class="mini terciario">Datos de las webs de los gimnasios, Overture Maps y <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© los colaboradores de OpenStreetMap</a>.</p>;

function AMano({ nombre, guardando, alGuardar, alVolver }) {
  const [x, setX] = useState({ nombre, ciudad: '' });
  const [error, setError] = useState(null);
  return (
    <form class="pila" noValidate onSubmit={(e) => { e.preventDefault(); if (!x.nombre.trim()) { setError('Escribe cómo se llama.'); vibrar('no'); return; } alGuardar(x); }}>
      <div class="campo"><label for="gim-nom">Cómo se llama</label><input id="gim-nom" class="entrada" maxLength={LARGO_GIMNASIO.nombre} value={x.nombre} onInput={(e) => { setError(null); setX({ ...x, nombre: e.currentTarget.value }); }} aria-invalid={error ? 'true' : undefined} /></div>
      <div class="campo"><label for="gim-ciu">Ciudad (y país, si es fuera de España)</label><input id="gim-ciu" class="entrada" maxLength={LARGO_GIMNASIO.ciudad} value={x.ciudad} onInput={(e) => setX({ ...x, ciudad: e.currentTarget.value })} /></div>
      {error && <div class="error" role="alert">{error}</div>}
      <button type="submit" class="btn btn-primario btn-grande" disabled={guardando}>Guardar</button>
      <button type="button" class="btn" onClick={alVolver}>Volver a buscar</button>
    </form>
  );
}

function Marcar({ d, guardando, titulo, alGuardar, alDejar }) {
  const g = useCarga(() => (d.hay ? Promise.resolve(null) : gimnasioPorId(d.id).catch(() => null)), [d.id]);
  const [hay, setHay] = useState(d.hay || []);
  const [kg, setKg] = useState(d.mancuernas_kg);
  const [nota, setNota] = useState(d.nota || '');
  const tocado = useRef(!!d.hay);
  const [deSuWeb, setDeSuWeb] = useState(false);
  // Sin marcar todavía: empieza por lo que sale en la web del suyo o en la de su cadena
  useEffect(() => {
    if (!g.datos || tocado.current) return;
    const claves = EQUIPO.map(([k]) => k), xs = [...new Set([...(g.datos.m?.hay || []), ...(g.datos.deCadena?.hay || [])])].filter((k) => claves.includes(k));
    if (xs.length) { setHay(xs); setDeSuWeb(true); }
    if (KG_MANCUERNAS.includes(g.datos.m?.kg)) setKg(g.datos.m.kg);
  }, [g.datos]);
  return (
    <>
      <p ref={titulo} tabIndex={-1} class="gim-intro"><strong>{d.nombre}</strong><br />Marca lo que hay. Lo que dejes sin marcar, tu coach entiende que no está.</p>
      {deSuWeb && <p class="peq secundario">Hemos marcado lo que sale en su web. Quita lo que no esté.</p>}
      <QueHay valor={hay} alCambiar={(x) => { tocado.current = true; setHay(x); }} kg={kg} alKg={setKg} />
      <div class="campo"><label for="gim-nota">Algo más que tenga o que falte (si quieres)</label><textarea id="gim-nota" class="area" maxLength={LARGO_GIMNASIO.nota} value={nota} onInput={(e) => setNota(e.currentTarget.value)} placeholder="Solo hay un rack y siempre está ocupado…" /></div>
      <button type="button" class="btn btn-primario btn-grande" disabled={guardando} onClick={() => alGuardar({ hay, mancuernas_kg: kg, nota })}>Guardar</button>
      <button type="button" class="btn" onClick={alDejar}>Ahora no</button>
    </>
  );
}

function ElMio({ d, titulo, alMarcar, alCambiar, alQuitar, alMaquinas, alHay }) {
  const [fuera, setFuera] = useState(false);
  const g = useCarga(() => gimnasioPorId(d.id).catch(() => null), [d.id]);
  return (
    <>
      <h3 class="gim-nombre" ref={titulo} tabIndex={-1}>{d.nombre}</h3>
      {g.datos ? <DatosGimnasio g={g.datos} /> : d.ciudad ? <p class="gim-donde"><Icono n="ubicacion" /><span>{d.ciudad}</span></p> : null}
      <Resumen d={d} />
      <TusMaquinas d={d} alGuardar={alMaquinas} alHay={alHay} />
      <button type="button" class="btn btn-primario" onClick={alMarcar}>{d.hay ? 'Cambiar qué hay' : 'Marcar qué hay (un minuto)'}</button>
      <button type="button" class="btn" onClick={alCambiar}>Entreno en otro</button>
      <button type="button" class="btn" onClick={() => setFuera(true)}>Voy a estar fuera unos días</button>
      {fuera && <HojaEntrenarFuera alCerrar={() => setFuera(false)} />}
      <button type="button" class="btn-texto gim-todo gim-texto" onClick={alQuitar}>Quitar mi gimnasio</button>
    </>
  );
}
// (el directorio de máquinas) De lo que hay, qué se hace en cada una y cuál es exactamente (si quiere decirlo)
function TusMaquinas({ d, alGuardar, alHay }) {
  const { api, atleta } = useApp();
  const [abierta, setAbierta] = useState(null);       // la casilla: 'prensa'
  const [ficha, setFicha] = useState(null);           // un ejercicio
  const [cual, setCual] = useState(false);            // «¿Qué máquina es esta?»
  const suyas = EQUIPO.filter(([k]) => d.hay?.includes(k) && tiposDeEquipo(k).length), dichas = d.maquinas || {};
  const x = useCarga(() => (Object.keys(dichas).length ? cargarMaquinas().catch(() => null) : Promise.resolve(null)), [Object.keys(dichas).length > 0]);
  const b = useCarga(() => (abierta ? api.biblioteca().catch(() => []) : Promise.resolve(null)), [!!abierta]);
  // (25/12/2026) De la que tiene delante: su casilla (si no estaba marcada, se marca: la está viendo) y cuál es
  const casillaDe = (y) => EQUIPO.find(([k]) => tiposDeEquipo(k).some((t) => y.tipos.includes(t)))?.[0] || null;
  const esLaMia = (y, si) => { const k = casillaDe(y), { [k]: _, ...resto } = dichas; if (k) alHay(si && !d.hay.includes(k) ? [...d.hay, k] : d.hay, si ? { ...resto, [k]: y.id } : resto); };
  const laFoto = <><button type="button" class="btn btn-peq gim-todo" onClick={() => setCual(true)}><Icono n="camara" /> ¿Qué máquina es esta?</button>
    {cual && <HojaQueMaquina alCerrar={() => setCual(false)} alEjercicio={setFicha} {...(d.hay ? { elegidaDe: (y) => dichas[casillaDe(y)] || null, alElegir: esLaMia } : {})} />}
    {ficha && <FichaEjercicio atletaId={atleta.id} ejercicio={ficha} inicial="tecnica" alCerrar={() => setFicha(null)} />}</>;
  if (!suyas.length) return laFoto;
  return (
    <div><h3 class="gim-t">Tus máquinas</h3>
      <p class="peq secundario">Toca una para ver qué puedes hacer en ella. Si sabes cuál es, dilo: a tu coach le ayuda con los kilos.</p>
      <ul class="lista gim-lista">{suyas.map(([k, n]) => { const y = x.datos?.porId.get(dichas[k]); return (
        <li key={k}><button type="button" class="gim-fila gim-maq" data-casilla={k} onClick={() => { vibrar('elegir'); setAbierta(k); }}><span><strong>{n}</strong>{y && <span class="peq secundario">{x.datos.marcas.find((m) => m.clave === y.marca).nombre} {y.nombre}{y.vacio && `. Sin discos, ${kilosVacio(y)}`}</span>}</span><Icono n="derecha" /></button></li>); })}</ul>
      {abierta && <HojaMaquina tipos={tiposDeEquipo(abierta)} titulo={suyas.find(([k]) => k === abierta)?.[1]} ejercicios={b.datos} elegida={dichas[abierta] || null} alEjercicio={setFicha} alCerrar={() => setAbierta(null)}
        alElegir={(y) => { const { [abierta]: _, ...resto } = dichas; alGuardar(y ? { ...resto, [abierta]: y.id } : resto); setAbierta(null); }} />}
      {laFoto}
    </div>
  );
}
// Para el coach: las que ha dicho cuáles son
function MaquinasDichas({ d }) {
  const x = useCarga(() => cargarMaquinas().catch(() => null), []);
  const xs = EQUIPO.map(([k, n]) => [n, x.datos?.porId.get(d.maquinas[k])]).filter(([, y]) => y);
  return xs.length ? <div><h3 class="gim-t">Cuáles son</h3><ul class="gim-cuales">{xs.map(([n, y]) => <li key={n} class="peq">{n}: <a href={y.url} target="_blank" rel="noopener">{x.datos.marcas.find((m) => m.clave === y.marca).nombre} {y.nombre}</a>{y.vacio && `. Sin discos, ${kilosVacio(y)}`}</li>)}</ul></div> : null;
}
// Lo que ha marcado: qué hay y qué no
export function Resumen({ d, coach = false }) {
  if (!d?.hay) return <p class="peq secundario">{coach ? 'Aún no ha marcado qué hay.' : 'Marca qué hay y tu coach contará con ello al programarte.'}</p>;
  const si = EQUIPO.filter(([k]) => d.hay.includes(k)), no = EQUIPO.filter(([k]) => !d.hay.includes(k));
  return (
    <div class="pila gim-resumen">
      {si.length > 0 && <div><h3 class="gim-t">Hay</h3><ul class="gim-chips">{si.map(([k, n]) => <li key={k} class="chip">{n}</li>)}{d.mancuernas_kg && <li class="chip num">Mancuernas hasta {d.mancuernas_kg} kg</li>}</ul></div>}
      {no.length > 0 && <div><h3 class="gim-t">No hay</h3><p class="peq secundario">{no.map(([, n], i) => (i && n !== 'GHD' ? n.toLowerCase() : n)).join(', ')}.</p></div>}
      {coach && d.maquinas && <MaquinasDichas d={d} />}
      {d.nota && <p class="peq">«{d.nota}»</p>}
    </div>
  );
}

// En el cuestionario del bloque, al decir que entrena en un gimnasio: cuál es (si quiere). gim: lo guardado; alCambiar(d)
export function CualGimnasio({ gim, alCambiar }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <div class="campo gim-cual"><span class="etq">¿Cuál es tu gimnasio? (si quieres)</span>
      {gim ? (
        <button type="button" class="gim-fila gim-suyo" onClick={() => setAbierta(true)}>
          <Icono n="ubicacion" /><span><strong>{gim.nombre}</strong><span class="peq secundario">{[gim.ciudad, gim.hay ? 'Has marcado qué hay' : 'Falta marcar qué hay'].filter(Boolean).join('. ')}</span></span><span class="sr">. Cambiar</span><Icono n="derecha" />
        </button>
      ) : <button type="button" class="btn" onClick={() => setAbierta(true)}><Icono n="buscar" /> Buscar mi gimnasio</button>}
      <span class="ayuda">Así tu coach sabe con qué cuentas.{!gim && ' Si no está en la lista o es de fuera de España, lo escribes tú.'}</span>
      {abierta && <HojaTuGimnasio deCamino inicial={gim} alCambiar={alCambiar} alCerrar={() => setAbierta(false)} />}
    </div>
  );
}
