// (25/12/2026, encargo de Pelayo) «Entrenar fuera de casa»: de vacaciones o de viaje, qué hay en un pueblo o una ciudad: gimnasios (el
// directorio), parques con barras y aparatos, y pistas de atletismo para las series. Se busca por el nombre del sitio o con «Cerca de
// mí» (Cerca.jsx). Cada uno se abre en el mapa. Lógica en logica/fuera-gimnasio.js y logica/gimnasios.js.
import { useMemo, useState } from 'preact/hooks';
import { useCarga, Hoja, Icono, Segmentos, Cargando } from './comunes.jsx';
import { DatosGimnasio } from './Gimnasio.jsx';
import { buscarGimnasios, dondeEsta } from '../logica/gimnasios.js';
import { buscarFuera, dondeFuera, enMapaFuera, queTiene, tituloFuera } from '../logica/fuera-gimnasio.js';
import { aCuanto, cercaDe, conPuntoFiable } from '../logica/cerca.js';
import { cargarFuera, cargarGimnasios } from '../datos/api-gimnasios.js';
import { BotonCerca, textoCerca, useCerca } from './Cerca.jsx';
import { vibrar } from './hapticos.js';

const QUE = [['gimnasios', 'Gimnasios'], ['parques', 'Parques'], ['pistas', 'Pistas']];
const MAX = 40, miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const PIDE = {
  gimnasios: 'Escribe la ciudad o el pueblo donde vas a estar.',
  parques: 'Escribe la ciudad, el barrio o el parque. Delante salen los que tienen barras seguro.',
  pistas: 'Para las series. Escribe la ciudad o el pueblo donde vas a estar.',
};

// inicial: por dónde empieza (desde la carrera, las pistas)
// solo: cuáles enseña (en la app del coach, los gimnasios ya están al lado)
export const HojaEntrenarFuera = ({ alCerrar, inicial }) => <Hoja titulo="Entrenar fuera de casa" alCerrar={alCerrar}><EntrenarFuera inicial={inicial} /></Hoja>;
export function EntrenarFuera({ inicial = 'gimnasios', solo = null }) {
  const [que, setQue] = useState(inicial);
  const [q, setQ] = useState('');
  const [gim, setGim] = useState(null);
  const g = useCarga(() => (que === 'gimnasios' ? cargarGimnasios() : Promise.resolve(null)), [que === 'gimnasios']), f = useCarga(() => (que === 'gimnasios' ? Promise.resolve(null) : cargarFuera()), [que === 'gimnasios']);
  const cerca = useCerca({ alPedir: () => setQ('') }), { donde } = cerca;
  const c = que === 'gimnasios' ? g : f, hay = !!donde || q.trim().length > 1;
  const xs = useMemo(() => (!c.datos || !hay ? [] : donde ? cercaDe(donde, que === 'gimnasios' ? conPuntoFiable(c.datos.g) : c.datos.sitios, { max: MAX, vale: que === 'gimnasios' ? null : (s) => (s.clase === 'p') === (que === 'pistas') }) : que === 'gimnasios' ? buscarGimnasios(c.datos, q, { max: MAX }) : buscarFuera(c.datos, q, que === 'pistas' ? ['p'] : ['b', 'e'], { max: MAX })), [c.datos, q, que, donde]);
  if (gim) return (
    <div class="pila">
      <h3 class="gim-nombre">{gim.nombre}</h3>
      <DatosGimnasio g={gim} />
      <button type="button" class="btn" onClick={() => setGim(null)}>Volver a la lista</button>
    </div>
  );
  return (
    <div class="pila gim-buscar gim-fuera">
      <Segmentos etiqueta="Qué buscas" opciones={solo ? QUE.filter(([k]) => solo.includes(k)) : QUE} valor={que} alCambiar={(v) => { if (v) { vibrar('elegir'); setQue(v); } }} />
      <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" enterkeyhint="search" autocomplete="off" aria-label="Dónde" placeholder="Salamanca, Gijón, Benidorm…" value={q} onInput={(e) => { cerca.quitar(); setQ(e.currentTarget.value); }} /></div>
      <BotonCerca cerca={cerca} />
      {c.error ? <div class="error" role="alert">{c.error.message} <button type="button" class="btn btn-peq" onClick={() => c.recargar()}>Probar otra vez</button></div>
        : !c.datos ? <Cargando texto="Bajando la lista" />
          : !hay ? <p class="peq secundario">{PIDE[que]}</p>
            : (
              <>
                <p class="peq secundario" role="status">{donde ? textoCerca(xs, MAX) : !xs.total ? 'No sale nada con esa búsqueda.' : xs.total > xs.length ? `Salen ${xs.length} de ${miles(xs.total)}. Añade el barrio, el parque o la calle.` : xs.total === 1 ? 'Sale uno.' : `Salen ${xs.total}.`}</p>
                {xs.length > 0 && <ul class="lista gim-lista">{xs.map((x) => (que === 'gimnasios' ? (
                  <li key={x.id}><button type="button" class="gim-fila" data-gim={x.id} onClick={() => { vibrar('elegir'); setGim(x); }}>
                    <Icono n="ubicacion" /><span><strong>{x.nombre}</strong><span class="peq secundario">{x.m != null && `${aCuanto(x.m)} · `}{dondeEsta(x)}</span></span><Icono n="derecha" /></button></li>
                ) : (
                  <li key={`${x.lat},${x.lon}`}><a class="gim-fila" data-fuera={x.clase} href={enMapaFuera(x)} target="_blank" rel="noopener">
                    <Icono n="ubicacion" /><span><strong>{tituloFuera(x)}</strong><span class="peq secundario">{x.m != null && `${aCuanto(x.m)} · `}{dondeFuera(x)}</span>{queTiene(x).length > 0 && <span class="gim-tiene">{queTiene(x).map((t) => <span key={t} class="chip">{t}</span>)}</span>}</span><span class="sr">Abrir en el mapa</span><Icono n="derecha" /></a></li>
                )))}</ul>}
              </>
            )}
      {que === 'parques' && <p class="mini terciario">Los que no llevan «Barras» tienen aparatos, pero el mapa no dice cuáles. Pueden faltar sitios.</p>}
      {que === 'pistas' && <p class="mini terciario">Antes de ir, mira si se puede entrar: muchas son municipales y tienen horario. Pueden faltar pistas.</p>}
      <p class="mini terciario">Ni lo que escribes ni dónde estás salen de tu móvil. Al tocar un sitio se abre el mapa. {que === 'gimnasios' ? 'Datos de las webs de los gimnasios, Overture Maps y ' : 'Datos de '}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© los colaboradores de OpenStreetMap</a>.</p>
    </div>
  );
}
