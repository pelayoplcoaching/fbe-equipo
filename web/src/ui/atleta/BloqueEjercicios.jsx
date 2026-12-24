// (24/12/2026, las 20 mejoras del cuestionario) El paso de los ejercicios de «Tu próximo bloque»: en cartas, de una en una y en
// grande (a la derecha, «Quiero»; a la izquierda, «No quiero»; o con sus botones), músculo a músculo, primero los prioritarios.
// Quien prefiera la lista de antes la tiene en un toque. Las marcas son las mismas en las dos (ui/atleta/BloqueCuestionario.jsx).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icono, Segmentos } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { PictoEjercicio } from '../Pictograma.jsx';
import { imagenEjercicio } from '../../logica/imagenes.js';
import { MARCAS, ordenMusculos, primeraSinMarcar, losQueQuiere, cuentaMarcas, textoMarcas } from '../../logica/bloque-nuevo.js';
import { vibrar } from '../hapticos.js';
import { sinMovimiento } from '../transiciones.js';
import { animar } from './BloquePiezas.jsx';

export function Ejercicios({ grupos, suyos, marcas, marcar, d, sigueTodo, seguirConTodo, hayDeAhora }) {
  const [vista, setVista] = useState('cartas');
  // (el orden se decide al entrar: no se le mueven los músculos mientras contesta)
  const orden = useMemo(() => ordenMusculos(grupos, d), []);
  const vivos = orden.map((g) => grupos.find((x) => x.grupo === g.grupo) || g);
  return (
    <>
      <p class="peq secundario">Marca los que te gustaría hacer, también los de ahora que quieras mantener, y los que no. Lo que dejes sin marcar lo decide tu coach.</p>
      <div class="fila bqn-modos">
        {hayDeAhora && <button type="button" class="btn btn-peq bqn-todos" aria-pressed={sigueTodo ? 'true' : 'false'} onClick={seguirConTodo}>{sigueTodo && <Icono n="hecho" />}Quiero seguir con todos los que hago ahora</button>}
        {vista === 'lista' && <button type="button" class="btn-texto" onClick={() => setVista('cartas')}>Verlos en cartas</button>}
      </div>
      {vista === 'cartas' ? <Cartas grupos={vivos} suyos={suyos} marcas={marcas} marcar={marcar} enLista={() => setVista('lista')} /> : <Lista grupos={vivos} suyos={suyos} marcas={marcas} marcar={marcar} prioriza={d.priorizar || []} />}
    </>
  );
}

// ---------- En cartas ----------
const SALE = { der: 'translateX(125%) rotate(14deg)', izq: 'translateX(-125%) rotate(-14deg)', arriba: 'translateY(-40%) scale(.5)' };
const UMBRAL = 76;   // px: a partir de aquí, al soltar, cuenta
function Cartas({ grupos, suyos, marcas, marcar, enLista }) {
  const [vistos, setVistos] = useState(() => new Set(grupos.filter((g) => g.primeros.length && primeraSinMarcar(g, marcas) < 0).map((g) => g.grupo)));
  const [cual, setCual] = useState(() => { const g = grupos.find((x) => !vistos.has(x.grupo)); return g ? { grupo: g.grupo, i: Math.max(0, primeraSinMarcar(g, marcas)) } : null; });
  const [pila, setPila] = useState([]);       // para deshacer: [{ grupo, i, id, antes }]
  const [sale, setSale] = useState(null);     // la carta que se va: { e, lado, x }
  const [lado, setLado] = useState(null);     // hacia dónde va el dedo
  const carta = useRef(null), dedo = useRef(null), tira = useRef(null);
  const g = cual && grupos.find((x) => x.grupo === cual.grupo);
  const e = g?.primeros[cual.i];

  // El músculo de ahora, a la vista en su tira (sin mover la página)
  useEffect(() => {
    const b = tira.current?.querySelector('[aria-pressed="true"]'), t = tira.current;
    if (b) t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: sinMovimiento() ? 'auto' : 'smooth' });
  }, [cual?.grupo]);

  const siguienteMusculo = (hechos) => {
    const desde = grupos.findIndex((x) => x.grupo === cual?.grupo);
    const otro = [...grupos.slice(desde + 1), ...grupos.slice(0, Math.max(0, desde))].find((x) => !hechos.has(x.grupo) && x.primeros.length);
    setCual(otro ? { grupo: otro.grupo, i: Math.max(0, primeraSinMarcar(otro, marcas)) } : null);
  };
  const cerrarMusculo = () => { const h = new Set([...vistos, g.grupo]); setVistos(h); vibrar('cierre'); siguienteMusculo(h); };
  const contestar = (m, x = 0) => {
    if (!e) return;
    setPila((p) => [...p.slice(-30), { ...cual, id: e.id, antes: marcas[e.id] || null }]);
    // (al repasar, tocar la que ya tenía la deja como estaba)
    marcar(g, e.id, m);
    setSale(sinMovimiento() ? null : { e, lado: m === 'q' ? 'der' : m ? 'izq' : 'arriba', x, n: Date.now() });
    setLado(null);
    if (cual.i + 1 < g.primeros.length) { vibrar(m === 'q' ? 'hecho' : 'elegir'); setCual({ ...cual, i: cual.i + 1 }); } else cerrarMusculo();
  };
  const deshacer = () => {
    const u = pila.at(-1); if (!u) return;
    const gr = grupos.find((x) => x.grupo === u.grupo);
    setPila(pila.slice(0, -1)); setSale(null);
    marcar(gr, u.id, u.antes);
    setVistos((v) => { const n = new Set(v); n.delete(u.grupo); return n; });
    setCual({ grupo: u.grupo, i: u.i });
    vibrar('elegir');
  };

  // El dedo: a los lados mueve la carta; arriba y abajo, la página (touch-action: pan-y)
  const poner = (x) => { if (carta.current) carta.current.style.transform = x ? `translateX(${x}px) rotate(${(x * 0.045).toFixed(2)}deg)` : ''; };
  const alBajar = (ev) => { if (ev.button > 0) return; dedo.current = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, va: false, dx: 0 }; };
  const alMover = (ev) => {
    const q = dedo.current; if (!q || q.id !== ev.pointerId) return;
    q.dx = ev.clientX - q.x;
    if (!q.va) { if (Math.abs(q.dx) < 8 || Math.abs(q.dx) < Math.abs(ev.clientY - q.y)) return; q.va = true; carta.current.dataset.coge = ''; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } }
    poner(q.dx);
    const l = q.dx > UMBRAL ? 'q' : q.dx < -UMBRAL ? 'n' : null;
    if (l !== lado) { setLado(l); if (l) vibrar('elegir'); }
  };
  const alSoltar = () => {
    const q = dedo.current; dedo.current = null;
    if (!q?.va) return;
    delete carta.current.dataset.coge;
    const m = q.dx > UMBRAL ? 'q' : q.dx < -UMBRAL ? 'n' : null;
    poner(0);
    if (m) contestar(m, q.dx); else setLado(null);
  };

  return (
    <div class="bqn-cartas" data-sin-deslizar="">
      <div class="bqn-tira" role="group" aria-label="Músculos" ref={tira}>
        {grupos.map((x) => (
          <button type="button" key={x.grupo} aria-pressed={x.grupo === cual?.grupo ? 'true' : 'false'} data-cerrado={vistos.has(x.grupo) ? '' : undefined}
            onClick={() => { setSale(null); setCual({ grupo: x.grupo, i: Math.max(0, primeraSinMarcar(x, marcas)) }); }}>{vistos.has(x.grupo) && <Icono n="hecho" />}{x.nombre}</button>
        ))}
      </div>
      {!e && <p class="bqn-fin" role="status">Ya los has visto todos. Toca un músculo si quieres repasarlo.</p>}
      {e && (
        <>
          <span class="sr" role="status">{e.nombre}. {g.nombre}, {cual.i + 1} de {g.primeros.length}</span>
          <div class="bqn-mazo">
            {g.primeros[cual.i + 1] && <Carta e={g.primeros[cual.i + 1]} clase="bqn-detras" />}
            <Carta key={e.id} e={e} refe={carta} lado={lado} ahora={suyos.has(e.id)} marca={marcas[e.id]} cuenta={`${g.nombre}, ${cual.i + 1} de ${g.primeros.length}`}
              gestos={{ onPointerDown: alBajar, onPointerMove: alMover, onPointerUp: alSoltar, onPointerCancel: alSoltar }} />
            {sale && <Carta key={sale.n} e={sale.e} clase="bqn-sale" va={sale.lado} lado={sale.lado === 'der' ? 'q' : sale.lado === 'izq' ? 'n' : null} x={sale.x} alAcabar={() => setSale(null)} />}
          </div>
          <div class="bqn-votos" role="group" aria-label="¿Lo quieres en tu bloque?">
            <button type="button" class="btn bqn-no" aria-pressed={marcas[e.id] === 'n' ? 'true' : 'false'} onClick={() => contestar('n')}><Icono n="cerrar" />No quiero</button>
            <button type="button" class="btn btn-primario bqn-si" aria-pressed={marcas[e.id] === 'q' ? 'true' : 'false'} onClick={() => contestar('q')}><Icono n="hecho" />Quiero</button>
          </div>
        </>
      )}
      <div class="separa bqn-otros">
        <button type="button" class="btn-texto" disabled={!pila.length} onClick={deshacer}>Deshacer</button>
        {e && <button type="button" class="btn-texto" aria-pressed={marcas[e.id] === 's' ? 'true' : 'false'} onClick={() => contestar('s')}>Sin material</button>}
        {e && <button type="button" class="btn-texto" onClick={() => contestar(null)}>Me da igual</button>}
      </div>
      <div class="separa bqn-otros">
        <button type="button" class="btn-texto" onClick={enLista}>Verlos en lista</button>
        {e && <button type="button" class="btn-texto" onClick={cerrarMusculo}>Siguiente músculo</button>}
      </div>
    </div>
  );
}

function Carta({ e, clase = '', refe = null, va = null, lado = null, ahora = false, marca = null, cuenta = null, x = 0, gestos = {}, alAcabar }) {
  const mia = useRef(null), ref = refe || mia;
  // La de ahora sube desde detrás; la que se va sigue el dedo hacia su lado
  useLayoutEffect(() => {
    if (refe) animar(ref.current, 'sube');
    if (!va) return;
    const a = animar(ref.current, null, { fotogramas: [{ transform: `translateX(${x}px)` }, { transform: SALE[va] }], dura: 260 });
    if (a) { a.onfinish = alAcabar; a.oncancel = alAcabar; } else alAcabar?.();
  }, []);
  return (
    <div class={`bqn-carta ${clase}`} ref={ref} data-lado={lado || undefined} aria-hidden="true" {...gestos}>
      <Imagen id={imagenEjercicio(e)} clase="bqn-carta-img" tamanos="340px" inmediata alternativa={<span class="bqn-carta-img bqn-picto"><PictoEjercicio ejercicio={e} /></span>} />
      <div class="bqn-carta-pie">
        {cuenta && <span class="mini num">{cuenta}</span>}
        <strong>{e.nombre}</strong>
        {(ahora || marca) && <span class="fila">{ahora && <span class="chip mini">Lo haces ahora</span>}{marca && <span class="chip mini">{Object.fromEntries(MARCAS)[marca]}</span>}</span>}
      </div>
      <span class="bqn-sello bqn-q" aria-hidden="true"><Icono n="hecho" /></span>
      <span class="bqn-sello bqn-n" aria-hidden="true"><Icono n="cerrar" /></span>
    </div>
  );
}

// ---------- En lista ----------
function Lista({ grupos, suyos, marcas, marcar, prioriza }) {
  const [abierto, setAbierto] = useState(() => grupos.find((g) => prioriza.includes(g.grupo))?.grupo || null);
  // (al marcar el último de un músculo se cierra solo y se abre el siguiente que falte)
  const alMarcar = (g, id, m) => {
    marcar(g, id, m);
    if (!m || g.primeros.some((e) => e.id !== id && !marcas[e.id])) return;
    const i = grupos.indexOf(g);
    vibrar('cierre');
    setAbierto([...grupos.slice(i + 1), ...grupos.slice(0, i)].find((x) => primeraSinMarcar(x, marcas) >= 0)?.grupo || null);
  };
  return <div class="pila-s">{grupos.map((g) => <Musculo key={g.grupo} g={g} suyos={suyos} marcas={marcas} marcar={alMarcar} prioriza={prioriza.includes(g.grupo)} abierto={abierto === g.grupo} abrir={(si) => setAbierto((x) => (si ? g.grupo : x === g.grupo ? null : x))} />)}</div>;
}
function Musculo({ g, suyos, marcas, marcar, prioriza, abierto, abrir }) {
  const [todos, setTodos] = useState(false);
  const n = textoMarcas(cuentaMarcas([...g.primeros, ...g.resto], marcas));
  const hecho = g.primeros.length > 0 && primeraSinMarcar(g, marcas) < 0;
  return (
    <details class="bqn-musculo" open={abierto} onToggle={(e) => { if (e.currentTarget.open !== abierto) abrir(e.currentTarget.open); }} data-grupo={g.grupo} data-cerrado={hecho ? '' : undefined}>
      <summary><strong>{hecho && <Icono n="hecho" />}{g.nombre}</strong><span class="peq secundario">{n || (prioriza ? 'Tu prioridad' : '')}</span></summary>
      {abierto && (
        <ul class="lista">
          {(todos ? [...g.primeros, ...g.resto] : g.primeros).map((e) => (
            <li key={e.id} class="bqn-ej" data-marca={marcas[e.id]}>
              <Imagen id={imagenEjercicio(e)} clase="miniatura-ej" tamanos="48px" alternativa={<PictoEjercicio ejercicio={e} />} />
              <span class="bqn-nombre">{e.nombre}{suyos.has(e.id) && <span class="chip mini">Lo haces ahora</span>}</span>
              <Segmentos etiqueta={e.nombre} opciones={MARCAS} valor={marcas[e.id] ?? null} alCambiar={(v) => marcar(g, e.id, v)} clase="bqn-marcas" />
            </li>
          ))}
          {!todos && g.resto.length > 0 && <li><button type="button" class="btn btn-peq" onClick={() => setTodos(true)}>Ver {g.resto.length === 1 ? 'uno más' : `${g.resto.length} más`}</button></li>}
        </ul>
      )}
    </details>
  );
}

// Los que quiere, en una fila que crece (con el botón de seguir, siempre a la vista)
export function Bandeja({ grupos, marcas }) {
  const xs = losQueQuiere(grupos, marcas);
  const antes = useRef(xs.length), fila = useRef(null);
  useEffect(() => { if (xs.length > antes.current) animar(fila.current?.lastElementChild, 'cae'); antes.current = xs.length; }, [xs.length]);
  if (!xs.length) return null;
  return (
    <div class="bqn-bandeja">
      <span class="bqn-minis" aria-hidden="true" ref={fila}>{xs.slice(-7).map((e) => <Imagen key={e.id} id={imagenEjercicio(e)} tamanos="40px" alternativa={<PictoEjercicio ejercicio={e} />} />)}</span>
      <span class="peq num" role="status">{xs.length} que quieres</span>
    </div>
  );
}
