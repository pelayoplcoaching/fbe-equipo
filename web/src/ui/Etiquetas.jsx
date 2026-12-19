// (19/12/2026, comunidad A2) «#sentadilla» en el muro y en los comentarios: la etiqueta de un ejercicio, como enlace a
// su ficha de técnica (las de las guías de Aprende; la hoja es la misma del buscador). La lógica, en logica/etiquetas.js.
// Las fichas se piden una vez, y solo si algún texto lleva «#» (o se empieza a escribir una etiqueta).
import { useState } from 'preact/hooks';
import { useApp, useCarga } from './comunes.jsx';
import { perezoso } from './perezoso.jsx';
import { todasLasFichas } from '../datos/guias.js';
import { hayEtiqueta, trozosConEtiquetas } from '../logica/etiquetas.js';

const HojaFichaGuia = perezoso(() => import('./Guias.jsx'), 'HojaFichaGuia', { mientras: null });

// Las fichas (ligeras: id y nombre), una vez por sesión; null mientras no hagan falta o no hayan llegado
let pedidas = null;
export function useFichasEtiquetas(hacen = true) {
  const { backend } = useApp();
  const r = useCarga(() => {
    if (!hacen) return Promise.resolve(null);
    pedidas ||= todasLasFichas({ backend }).catch(() => { pedidas = null; return []; });
    return pedidas;
  }, [hacen]);
  return r.datos || null;
}

// Un trozo de texto con sus etiquetas. Texto: el componente que pinta lo demás (con sus enlaces y el resaltado de la
// búsqueda); sin fichas o sin etiquetas, solo él.
export function TextoConEtiquetas({ texto, Texto }) {
  const { backend } = useApp();
  const fichas = useFichasEtiquetas(hayEtiqueta(texto));
  const [abierta, setAbierta] = useState(null);
  if (!fichas?.length) return <Texto texto={texto} />;
  const trozos = trozosConEtiquetas(texto, fichas);
  if (!trozos.some((t) => t.ficha)) return <Texto texto={texto} />;
  // la ficha entera (con su texto), al tocarla
  const abrir = async (f) => {
    const x = (await backend.select('fichas_ejercicio', { eq: { id: f.id } }).catch(() => []))[0];
    if (x) setAbierta(x);
  };
  return (
    <>
      {trozos.map((t, i) => (t.ficha
        ? <button key={i} type="button" class="c19-tag" onClick={() => abrir(t.ficha)} aria-label={`${t.texto}: ficha de técnica de ${t.ficha.nombre}`}>{t.texto}</button>
        : <Texto key={i} texto={t.texto} />))}
      {abierta && <HojaFichaGuia ficha={abierta} alCerrar={() => setAbierta(null)} />}
    </>
  );
}
