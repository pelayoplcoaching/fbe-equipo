// (24/12/2026, encargo de Pelayo) Los gimnasios, en la app del coach. En la ficha de cada atleta, dónde entrena y qué hay allí
// (GimnasioDeAtleta). En la biblioteca, los de todos sus atletas y el directorio de España, con su mapa por provincias. Solo lectura:
// lo que hay lo marca quien entrena allí.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Segmentos, Cargando, Hoja, Vacio } from '../comunes.jsx';
import { EntrenarFuera } from '../EntrenarFuera.jsx';
import { BuscarGimnasio, DatosGimnasio, Resumen } from '../Gimnasio.jsx';
import { gimnasioPorId, gimnasiosDeTodos, gimnasioParaCoach } from '../../datos/api-gimnasios.js';
import { NOMBRE_EQUIPO, EQUIPO, porGimnasio } from '../../logica/gimnasios.js';
import { fmtCorta } from '../../logica/fechas.js';
import MAPA from '../../datos/mapa-provincias.json';

export function GimnasioDeAtleta({ atletaId }) {
  const { backend } = useApp();
  const c = useCarga(() => gimnasioParaCoach(backend, atletaId).then((d) => ({ d })).catch(() => ({ d: null })), [atletaId]);
  const [abierto, setAbierto] = useState(false);
  const d = c.datos?.d;
  if (!d) return null;
  return (
    <section class="seccion lo-suyo" aria-label="Su gimnasio">
      <h2>Su gimnasio</h2>
      <div class="panel panel-pad pila">
        <div><strong>{d.nombre}</strong>{d.ciudad && <p class="peq secundario">{d.ciudad}</p>}</div>
        <Resumen d={d} coach />
        {d.mirado && <p class="mini terciario">{d.deOtro ? 'Lo marcó otro atleta que entrena allí, el' : 'Marcado el'} {fmtCorta(d.mirado)}.</p>}
        {d.id && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setAbierto(true)}><Icono n="ubicacion" /> Dirección y horario</button>}
      </div>
      {abierto && <HojaGimnasio id={d.id} nombre={d.nombre} alCerrar={() => setAbierto(false)} />}
    </section>
  );
}

// La ficha de uno del directorio, con quién entrena allí
function HojaGimnasio({ id, nombre, g = null, quienes = [], alCerrar }) {
  const c = useCarga(() => (g ? Promise.resolve(g) : gimnasioPorId(id)), [id]);
  return (
    <Hoja titulo={nombre} alCerrar={alCerrar}>
      <div class="pila">
        {c.error ? <div class="error" role="alert">{c.error.message}</div> : c.cargando && !c.datos ? <Cargando /> : c.datos ? <DatosGimnasio g={c.datos} /> : <p class="peq secundario">Ya no sale en el directorio.</p>}
        {quienes.length > 0 && <p class="peq"><strong>Entrenan aquí:</strong> {quienes.join(', ')}.</p>}
      </div>
    </Hoja>
  );
}

// Cuántos hay en cada provincia; al tocar una, los suyos. Quien no usa el dedo tiene lo mismo, con el número, en el desplegable
const TRAMOS = [[1, 'Menos de 50'], [50, 'De 50 a 99'], [100, 'De 100 a 199'], [200, 'De 200 a 399'], [400, '400 o más']];
const POCOS = [[1, '1 o 2'], [3, 'De 3 a 5'], [6, 'De 6 a 10'], [11, 'De 11 a 20'], [21, 'Más de 20']];
function MapaProvincias({ provincias, cuentas, alElegir }) {
  const max = Math.max(...cuentas), T = max > 100 ? TRAMOS : POCOS, tramo = (n) => T.filter(([d]) => n >= d).length;
  return (
    <div class="gim-mapa">
      <svg viewBox={`0 0 ${MAPA.ancho} ${MAPA.alto}`} role="img" aria-label={`Gimnasios por provincia. La que más tiene, ${provincias[cuentas.indexOf(max)]}: ${max}`}>
        {provincias.map((p, i) => <path key={p} d={MAPA.provincias[p]} data-n={tramo(cuentas[i])} onClick={() => alElegir(i)}><title>{p}: {cuentas[i]}</title></path>)}
      </svg>
      <ul class="gim-leyenda mini secundario" aria-hidden="true">{T.map(([d, t], i) => <li key={d}><span data-n={i + 1} />{t}</li>)}</ul>
    </div>
  );
}

// (la barra de arriba ya dice «Gimnasios»)
const VISTAS = [['suyos', 'Los de tus atletas'], ['todos', 'Directorio'], ['fuera', 'Parques y pistas']];
export function Gimnasios() {
  const { backend } = useApp();
  const c = useCarga(() => gimnasiosDeTodos(backend), []);
  const [vista, setVista] = useState('suyos');
  const [ver, setVer] = useState(null);               // { id, nombre, g, quienes }
  const lista = c.datos ? porGimnasio(c.datos) : [];
  const faltan = (c.datos || []).filter((x) => !x.d);
  const de = Object.fromEntries(lista.filter((g) => g.id).map((g) => [g.id, g.quienes]));
  return (
    <div class="pila">
      <Segmentos etiqueta="Qué gimnasios" opciones={VISTAS} valor={vista} alCambiar={(v) => v && setVista(v)} />
      {vista === 'todos' ? <div class="panel panel-pad"><BuscarGimnasio filtros mapa={MapaProvincias} alElegir={(g) => setVer({ id: g.id, nombre: g.nombre, g, quienes: de[g.id] || [] })} /></div>
        : vista === 'fuera' ? <div class="panel panel-pad"><EntrenarFuera inicial="parques" solo={['parques', 'pistas']} /></div>
        : c.error ? <div class="error" role="alert">{c.error.message}</div> : !c.datos ? <Cargando />
          : !lista.length ? <Vacio icono="ubicacion" titulo="Nadie ha dicho todavía dónde entrena">Lo eligen en su perfil, en «Tu gimnasio», y en el cuestionario del bloque.</Vacio>
            : (
              <>
                <ul class="pila gim-de">{lista.map((g) => <UnGimnasio key={g.clave} g={g} alVer={g.id ? () => setVer({ id: g.id, nombre: g.nombre, quienes: g.quienes }) : null} />)}</ul>
                {faltan.length > 0 && <p class="peq secundario">Aún no lo {faltan.length === 1 ? 'ha dicho' : 'han dicho'}: {faltan.map((x) => x.nombre).join(', ')}.</p>}
              </>
            )}
      {ver && <HojaGimnasio {...ver} alCerrar={() => setVer(null)} />}
    </div>
  );
}

// Uno con sus atletas y lo que han marcado entre todos: lo que hay según la mayoría; lo que no coincide, aparte
function UnGimnasio({ g, alVer }) {
  const no = g.mirado ? EQUIPO.filter(([k]) => !g.hay[k]).map(([k, n]) => (k === 'ghd' ? n : n.toLowerCase())) : [];
  const dudas = g.mirado > 1 ? Object.entries(g.hay).filter(([, n]) => n < g.mirado).map(([k]) => (k === 'ghd' ? 'GHD' : NOMBRE_EQUIPO[k].toLowerCase())) : [];
  return (
    <li class="panel panel-pad pila">
      <div class="gim-cab"><div><strong>{g.nombre}</strong><p class="peq secundario">{g.ciudad}</p></div>{alVer && <button type="button" class="btn btn-peq" onClick={alVer} aria-label={`Ver ficha de ${g.nombre}`}>Ver ficha</button>}</div>
      <p class="peq">{g.quienes.join(', ')}</p>
      {!g.mirado ? <p class="peq secundario">Nadie ha marcado aún qué hay.</p>
        : no.length ? <p class="peq secundario">No hay {no.join(', ')}.</p> : <p class="peq secundario">Hay de todo.</p>}
      {dudas.length > 0 && <p class="peq secundario">No coinciden en: {dudas.join(', ')}.</p>}
    </li>
  );
}
