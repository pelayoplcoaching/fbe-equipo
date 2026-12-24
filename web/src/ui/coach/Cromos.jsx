// (24/12/2026, encargo de Pelayo) Lo que cuentan los atletas en «Tu cromo» (logica/cromo.js), para el coach: en su ficha, lo suyo
// (CromoDeAtleta), y desde la tarjeta de los bloques, las listas de todos (HojaCromos): los platos para el recetario, las canciones,
// los vídeos que piden y lo que les apetece hacer juntos. Solo lectura.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Segmentos, Cargando, Icono } from '../comunes.jsx';
import { filasCromo, listasCromos } from '../../logica/cromo.js';
import { leerCromo, cromosDeTodos } from '../../datos/api-cromo.js';

export function CromoDeAtleta({ atletaId }) {
  const { backend } = useApp();
  const c = useCarga(() => leerCromo(backend, atletaId).catch(() => null), [atletaId]);
  const filas = c.datos ? filasCromo(c.datos) : [];
  if (!filas.length) return null;
  return (
    <section class="seccion lo-suyo" aria-label="Su cromo">
      <h2>Su cromo</h2>
      <div class="panel panel-pad"><dl class="lo-suyo-datos bqc-cromo">{filas.map(([t, v]) => <div key={t} class="bqc-cromo-fila"><dt>{t}</dt><dd>{v}</dd></div>)}</dl></div>
    </section>
  );
}

const VISTAS = [['platos', 'Platos'], ['canciones', 'Canciones'], ['videos', 'Vídeos'], ['planes', 'Equipo']];
const VACIO = { platos: 'Nadie ha contado su plato todavía.', canciones: 'Nadie ha contado su canción todavía.', videos: 'Nadie ha pedido un vídeo todavía.', planes: 'Nadie ha dicho qué le apetece todavía.' };
export function HojaCromos({ alCerrar }) {
  const { backend, aviso } = useApp();
  const c = useCarga(() => cromosDeTodos(backend), []);
  const [vista, setVista] = useState('platos');
  const l = c.datos ? listasCromos(c.datos) : null;
  const xs = l?.[vista] || [];
  const copiar = async () => {
    const t = vista === 'platos' ? xs.map((x) => `${x.titulo}${x.con ? ` (con ${x.con})` : ''}${x.firma ? '' : ' [sin permiso para su nombre]'}`) : vista === 'canciones' ? xs.map((x) => `${x.cancion} (${x.nombre})${x.lista ? '' : ' [no quiere que entre en la lista]'}`)
      : vista === 'videos' ? xs.map((x) => `${x.video} (${x.nombre})`) : xs.map((x) => `${x.t}: ${x.quienes.join(', ')}`);
    try { await navigator.clipboard.writeText(t.join('\n')); aviso('Copiado'); } catch { aviso('No se ha podido copiar', 'error'); }
  };
  return (
    <Hoja titulo="Lo que te cuentan" alCerrar={alCerrar}>
      <div class="pila">
        <Segmentos etiqueta="Qué ver" opciones={VISTAS} valor={vista} alCambiar={(v) => v && setVista(v)} />
        {c.error ? <div class="error" role="alert">{c.error.message}</div> : !l ? <Cargando /> : !xs.length ? <p class="peq secundario">{VACIO[vista]}</p> : (
          <>
            <ul class="lista bqc-lista">
              {vista === 'platos' && xs.map((x) => <li key={x.nombre} class="bqc-cuenta"><strong>{x.titulo}</strong><span class="peq secundario">{[x.nombre, x.con && `Con ${x.con}`, x.firma ? 'Puede llevar su nombre' : 'Sin permiso para su nombre'].filter(Boolean).join('. ')}</span></li>)}
              {vista === 'canciones' && xs.map((x) => <li key={x.nombre} class="bqc-cuenta"><strong>{x.cancion}</strong><span class="peq secundario">{x.nombre}{x.lista ? '' : '. No quiere que entre en la lista'}</span></li>)}
              {vista === 'videos' && xs.map((x) => <li key={x.nombre} class="bqc-cuenta"><strong>{x.video}</strong><span class="peq secundario">{x.nombre}</span></li>)}
              {vista === 'planes' && xs.map((x) => <li key={x.k} class="bqc-cuenta"><strong>{x.t} <span class="num">({x.quienes.length})</span></strong><span class="peq secundario">{x.quienes.join(', ')}</span></li>)}
            </ul>
            <button type="button" class="btn btn-peq" style="justify-self:start" onClick={copiar}><Icono n="copiar" /> Copiar la lista</button>
          </>
        )}
      </div>
    </Hoja>
  );
}
