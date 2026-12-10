// (4/12/2026, capítulo de volumen, punto 11) «Series por músculo de cada rutina»: el informe de las rutinas del catálogo de
// FBE Esencial frente a los rangos del nivel al que va cada una. Solo lo ve el coach, cuando lo pide; no cambia nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Cargando, ErrorCaja, Icono } from '../comunes.jsx';
import { num } from '../../logica/calculos.js';
import { ConCifras, LeyendaReps } from '../cifras.jsx';
import { informeCatalogo, seSalen, resumenInforme, csvInforme, tituloInforme } from '../../logica/catalogo-volumen.js';

export function InformeCatalogo() {
  const [abierto, setAbierto] = useState(false);
  return (
    <section class="pila-s alta-sin" aria-labelledby="cat-vol-t" data-catalogo-volumen="">
      <div class="separa">
        <h2 id="cat-vol-t" class="etq">Las rutinas, músculo a músculo</h2>
        <button type="button" class="btn-texto peq" onClick={() => setAbierto(true)}>Ver el informe</button>
      </div>
      <p class="mini terciario">Las series semanales de cada músculo en cada rutina del catálogo, frente a lo habitual para el nivel al que va dirigida, y cómo las reparte en la semana.</p>
      {abierto && <HojaInforme alCerrar={() => setAbierto(false)} />}
    </section>
  );
}

function HojaInforme({ alCerrar }) {
  const { api, backend, aviso } = useApp();
  const [todas, setTodas] = useState(false);
  const d = useCarga(async () => {
    const [E, C, biblioteca] = await Promise.all([import('../../datos/api-esencial.js'), import('../../logica/esencial-catalogo.js'), api.biblioteca()]);
    return informeCatalogo({ catalogo: await E.catalogo(backend), biblioteca, rutinas: C.RUTINAS });
  }, []);
  const filas = d.datos || [];
  const ver = todas ? filas : seSalen(filas);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(csvInforme(filas)); aviso('Copiado: pégalo en una hoja de cálculo'); }
    catch { aviso('No se ha podido copiar', 'error'); }
  };
  return (
    <Hoja titulo={tituloInforme} alCerrar={alCerrar} ancho={720}>
      {d.cargando ? <Cargando texto="Leyendo las rutinas" /> : d.error ? <ErrorCaja error={d.error} /> : (
        <div class="pila" data-catalogo-informe="">
          <p class="peq fb8-resumen"><Icono n="alerta" /><strong>{resumenInforme(filas)}</strong></p>
          <p class="mini terciario fb8-explica">Cuenta como en el editor: el músculo principal de cada ejercicio, entero, y los demás, a medias; en bíceps y tríceps, las series directas. Quedarse por debajo del mínimo no es un aviso: muchas rutinas cortas lo hacen a propósito. Del reparto: cuántas veces por semana toca cada músculo, cuántas series de un músculo caen como mucho en un día y si dos días seguidos llevan un ejercicio grande del mismo músculo. De las repeticiones: qué parte de las series va de 1 a 5, de 6 a 15 y de más de 15 (en las de fuerza se espera más de la mitad por debajo de 6). De los descansos: los que quedan por debajo de 1:00 en los pequeños, 1:30 en los de varios músculos y 2:00 en los grandes con barra, y las superseries con dos del mismo músculo. La app no cambia ninguna rutina.</p>
          {filas.length > 0 && (
            <div class="fila-envolver">
              <button type="button" class="btn btn-peq fb8-todas" aria-pressed={todas ? 'true' : 'false'} onClick={() => setTodas(!todas)}>{todas ? 'Solo las que se salen' : `Ver todas (${filas.length})`}</button>
              <button type="button" class="btn btn-peq" onClick={copiar}><Icono n="copiar" />Copiar la tabla</button>
            </div>
          )}
          {ver.map((f) => (
            <div key={f.nombre} class="panel panel-pad pila-xs" data-rutina={f.nombre}>
              <strong class="peq">{f.nombre}</strong>
              <span class="mini secundario fb8-nivel" data-nivel={f.nivel || undefined}>Nivel: {f.nombreNivel}</span>
              {f.reparto && <span class="mini secundario fb9-plant" data-rutina-reparto=""><Icono n="calendario" /><ConCifras texto={f.reparto} /></span>}
              {f.reps && <span class="mini secundario" data-rutina-reps=""><LeyendaReps texto={f.reps} />{f.fuerza ? <>{' '}<span class="chip fb10-fz">(rutina de fuerza)</span></> : ''}</span>}
              {/* (belleza 8.38) la misma cuenta, en la barra de tres tramos del editor */}
              {f.reps && f.repsPct && <span class="fb10-reps" aria-hidden="true">{[['bajas', f.repsPct.bajas], ['medias', f.repsPct.medias], ['altas', f.repsPct.altas]].filter(([, p]) => p > 0).map(([k, p]) => <i key={k} data-k={k} style={{ flexGrow: p }} />)}</span>}
              {[...f.avisos, ...(f.avisosReparto || []), ...(f.avisosReps || []), ...(f.descansos || []), ...(f.tecnicas || [])].map((t) => <p key={t} class="mini"><span class="chip aviso">{t}</span></p>)}
              {(f.notas || []).map((t) => <p key={t} class="mini secundario">{t}</p>)}
              <div class="vol-chips">
                {f.musculos.map((m) => (
                  <span key={m.grupo} data-g={m.grupo} class={`vol-chip vol-${m.estado}`} title={m.estado === 'bajo' ? 'Por debajo del rango' : m.estado === 'alto' ? 'Por encima del rango' : 'Dentro del rango'}>
                    {m.nombre} <strong>{num(m.n)}</strong><span class="mini">{m.rango[0]}–{m.rango[1]}</span>
                  </span>
                ))}
              </div>
              {f.sinFicha.length > 0 && <p class="mini terciario">Sin contar (no están en la biblioteca con ese nombre): {f.sinFicha.join(', ')}.</p>}
            </div>
          ))}
        </div>
      )}
    </Hoja>
  );
}
