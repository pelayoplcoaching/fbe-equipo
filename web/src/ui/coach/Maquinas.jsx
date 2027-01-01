// (24/12/2026, encargo de Pelayo) El directorio de máquinas, en la biblioteca del coach: por tipo, con los ejercicios de su biblioteca que
// se hacen en cada una, y un buscador por nombre, marca o código. Solo lectura.
import { useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Cargando, Vacio } from '../comunes.jsx';
import { DibujoMaquina, HojaMaquina, Modelos } from '../Maquina.jsx';
import { HojaQueMaquina } from '../QueMaquina.jsx';
import { pluginNativo } from '../nativo.js';
import { buscarMaquinas, ejerciciosDe, porZonas } from '../../logica/maquinas.js';
import { cargarMaquinas } from '../../datos/api-maquinas.js';
import { vibrar } from '../hapticos.js';

const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MAX = 60;
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// alEjercicio(e, todos): abre su ficha de la biblioteca encima
export function Maquinas({ alEjercicio }) {
  const { api } = useApp();
  const c = useCarga(() => cargarMaquinas(), []), b = useCarga(() => api.biblioteca(), []);
  const [q, setQ] = useState('');
  const [marca, setMarca] = useState('');
  const [ver, setVer] = useState(null);           // { tipos, modelo }
  const [cual, setCual] = useState(false);        // «¿Qué máquina es esta?», con una foto a su nombre
  const x = c.datos, biblioteca = b.datos || null;
  const zonas = useMemo(() => (x ? porZonas(x, marca || null) : []), [x, marca]);
  const ejs = useMemo(() => new Map(zonas.flatMap((z) => z.tipos).map((t) => [t.clave, biblioteca ? ejerciciosDe(t.clave, biblioteca).length : null])), [zonas, biblioteca]);
  const buscando = q.trim().length > 1;
  const xs = useMemo(() => (x && buscando ? buscarMaquinas(x, q, { marca: marca || null }) : []), [x, q, marca]);
  const nombreDe = (k) => x.marcas.find((m) => m.clave === k)?.nombre;
  if (c.error) return <div class="error" role="alert">{c.error.message} <button type="button" class="btn btn-peq" onClick={() => c.recargar()}>Probar otra vez</button></div>;
  if (!x) return <Cargando texto="Bajando la lista" />;
  return (
    <div class="pila maq">
      <div class="maq-busca">
        <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" enterkeyhint="search" autocomplete="off" aria-label="Buscar máquina" placeholder="Nombre, marca o código" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
        <select class="entrada" aria-label="Marca" value={marca} onChange={(e) => setMarca(e.currentTarget.value)}><option value="">Las {x.marcas.length} marcas ({miles(x.maquinas.length)})</option>{x.marcas.map((m) => <option key={m.clave} value={m.clave}>{m.nombre} ({m.n})</option>)}</select>
      </div>
      {/* (el buscador de arriba ya vale para escribirlo: aquí solo hace falta en el iPhone, que lee la foto) */}
      {pluginNativo('FbeApp')?.leerTextoFoto && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setCual(true)}><Icono n="camara" /> ¿Qué máquina es esta?</button>}
      {buscando ? (
        <>
          <p class="peq secundario" role="status">{!xs.length ? 'No sale ninguna con esa búsqueda.' : xs.length > MAX ? `Salen ${MAX} de ${miles(xs.length)}. Escribe algo más.` : xs.length === 1 ? 'Sale una.' : `Salen ${xs.length}.`}</p>
          {xs.length > 0 ? <div class="panel"><Modelos xs={xs.slice(0, MAX)} suelta marcaDe={(y) => nombreDe(y.marca)} alVer={(y) => setVer({ tipos: y.tipos, modelo: y })} /></div>
            : <Vacio ilustracion="filtro" imagen="vacio-buscar" titulo="Ninguna máquina coincide">Prueba con el nombre en inglés, como viene en la máquina: «chest press», «hack squat».</Vacio>}
        </>
      ) : zonas.map((z) => (
        <section key={z.zona} class="seccion" aria-label={z.nombre}>
          <h2>{z.nombre}</h2>
          <ul class="maq-tipos">{z.tipos.map((t) => (
            <li key={t.clave}><button type="button" class="maq-tipo" data-tipo={t.clave} onClick={() => { vibrar('elegir'); setVer({ tipos: [t.clave] }); }}>
              <DibujoMaquina tipos={t.clave} clase="maq-dib" />
              <span><strong>{t.nombre}</strong><span class="peq secundario">{cuantos(t.n, 'modelo', 'modelos')}{ejs.get(t.clave) != null && (ejs.get(t.clave) ? `, ${cuantos(ejs.get(t.clave), 'ejercicio', 'ejercicios')}` : ', sin ejercicio en tu biblioteca')}</span></span>
            </button></li>
          ))}</ul>
        </section>
      ))}
      <p class="mini terciario">Los nombres son los de cada marca, de sus catálogos (diciembre de 2026). FBE no tiene relación con ninguna.</p>
      {cual && <HojaQueMaquina alCerrar={() => setCual(false)} alEjercicio={(e, todos) => alEjercicio(e, biblioteca || todos)} />}
      {ver && <HojaMaquina key={ver.modelo?.id || ver.tipos.join()} {...ver} ejercicios={biblioteca} alEjercicio={(e) => alEjercicio(e, biblioteca)} alCerrar={() => setVer(null)} />}
    </div>
  );
}
