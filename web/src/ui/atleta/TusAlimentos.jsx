// (9/12/2026, nutricion, tanda 4; R7 y N3) Tus alimentos: la lista por grupos, con buscador. Un toque, «te gusta»; otro, «no lo
// comes»; otro, sin marcar. Hasta 15 que le gustan y 10 que no come. La propuesta de menu pone delante las recetas con lo
// primero y deja fuera las de lo segundo; el recetario tampoco se las ensena. Es un filtro de gustos, no un control de
// alergias, y lo dice. Se usa en el cuestionario de nutricion de FBE Esencial y, suelta, desde Comidas.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Hoja, Icono } from '../comunes.jsx';
import { GRUPOS_ALIMENTOS, alimentosDeGrupo, buscarAlimentos, tocarAlimento, estadoAlimento, limpiarAlimentos, MAX_SI, MAX_NO } from '../../logica/tus-alimentos.js';

import { perezoso } from '../perezoso.jsx';

const datos = () => import('../../datos/api-alimentos.js');
// (las ilustraciones de FBE Esencial llegan aparte: sin ellas, la lista sale igual)
const Arte = perezoso(() => import('./EsencialArte.jsx'), 'Arte', { mientras: null });
const ArteMini = perezoso(() => import('./EsencialArte.jsx'), 'ArteMini', { mientras: null });
export const AVISO_ALIMENTOS = 'No es un control de alergias: si tienes una alergia o una intolerancia, revisa siempre los ingredientes de la receta.';

// Lo suyo: { si, no, forma, elegido } (recordado entre visitas)
export function useAlimentos(atletaId) {
  const { backend } = useApp();
  return useCarga(() => (atletaId ? datos().then((m) => m.misAlimentos(backend, atletaId)) : Promise.resolve(null)), [atletaId], { recuerdo: `alimentos:${atletaId || ''}` });
}

const ESTADO = { si: 'te gusta', no: 'no lo comes' };
// valor: { si, no }; alCambiar({ si, no })
export function SelectorAlimentos({ valor, alCambiar, id = 'alim' }) {
  const [q, setQ] = useState('');
  const x = limpiarAlimentos(valor);
  const boton = (a) => {
    const e = estadoAlimento(x, a.id);
    return (
      <button type="button" key={a.id} class="alim-chip" data-alimento={a.id} data-estado={e || ''} aria-label={`${a.nombre}: ${ESTADO[e] || 'sin marcar'}`} onClick={() => alCambiar(tocarAlimento(x, a.id))}>
        {e && <Icono n={e === 'si' ? 'hecho' : 'cerrar'} />}<span>{a.nombre}</span>
      </button>
    );
  };
  const hallados = q.trim() ? buscarAlimentos(q) : null;
  return (
    <div class="pila alim-selector">
      <p class="mini secundario alim-cuenta" role="status">
        <span data-alim-si=""><Icono n="hecho" /> Te gustan: <strong class="num">{x.si.length}</strong> de {MAX_SI}</span>
        <span data-alim-no=""><Icono n="cerrar" /> No comes: <strong class="num">{x.no.length}</strong> de {MAX_NO}</span>
      </p>
      <div class="campo"><label class="sr" for={`${id}-buscar`}>Buscar un alimento</label>
        <input id={`${id}-buscar`} type="search" class="entrada" value={q} onInput={(e) => setQ(e.currentTarget.value)} placeholder="Buscar un alimento" autocomplete="off" /></div>
      {hallados ? (
        hallados.length ? <div class="alim-chips" role="group" aria-label="Alimentos encontrados">{hallados.map(boton)}</div> : <p class="peq secundario">No está en la lista. Lo que no comas y no esté aquí puedes escribirlo en «Ocultar lo que no comes», en el recetario.</p>
      ) : GRUPOS_ALIMENTOS.map(([g, titulo]) => (
        <section key={g} class="pila-s" aria-labelledby={`${id}-g-${g}`}>
          <div class="alim-grupo-cab"><ArteMini id={`esencial-grupo-${g}`} tamanos="56px" /><h3 class="etq" id={`${id}-g-${g}`}>{titulo}</h3></div>
          <div class="alim-chips" role="group" aria-labelledby={`${id}-g-${g}`}>{alimentosDeGrupo(g).map(boton)}</div>
        </section>
      ))}
    </div>
  );
}

// La hoja suelta (desde Comidas): elegir y guardar
export function HojaAlimentos({ atletaId, inicial = null, alCerrar, alGuardado = null }) {
  const { backend, aviso } = useApp();
  const [x, setX] = useState(() => limpiarAlimentos(inicial || {}));
  const [ocupado, una] = useUnaVez();
  const guardar = () => una(async () => {
    try {
      await datos().then((m) => m.guardarAlimentos(backend, atletaId, x));
      aviso('Guardado: el menú y el recetario ya lo tienen en cuenta', 'ok');
      alGuardado?.(x); alCerrar();
    } catch (e) { aviso(e?.message || 'No se ha podido guardar. Prueba otra vez.', 'error'); }
  });
  return (
    <Hoja titulo="Tus alimentos" alCerrar={alCerrar}>
      {/* (en su caja: suelta en la rejilla de la hoja, la franja no reserva su alto) */}
      <div><Arte id="esencial-nutri-alimentos" /></div>
      <p class="peq secundario">Toca una vez lo que te gusta y dos veces lo que no comes. Al proponerte el menú, la app pone delante las recetas con lo que te gusta y nunca te pone las que llevan lo que no comes; el recetario tampoco te las enseña.</p>
      <SelectorAlimentos valor={x} alCambiar={setX} id="hoja-alim" />
      <p class="mini terciario">{AVISO_ALIMENTOS}</p>
      <button type="button" class="btn btn-primario btn-grande" disabled={ocupado} onClick={guardar}>Guardar</button>
    </Hoja>
  );
}
