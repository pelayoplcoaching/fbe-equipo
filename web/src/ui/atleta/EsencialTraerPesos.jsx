// (27/12/2026, las seis mejoras de FBE Esencial, 6; clave 'traer_pesos', encendida para todos el 27/12) «Traer mis pesos de
// otra app», desde «Tus kilos de partida»: elige el archivo que exporta su otra app y ve, ejercicio a ejercicio de su rutina,
// qué hizo allí y qué peso le propone. Lo que es el mismo ejercicio y reciente sale marcado; lo dudoso, sin marcar. «Poner
// estos pesos» solo rellena la hoja de antes: guardarlos lo hace él allí. El archivo no sale del móvil. La lógica,
// en logica/importar-historial.js. En su trozo: solo lo descarga quien lo abre. Estilos: traer-pesos.css (tra-*).
import { useMemo, useRef, useState } from 'preact/hooks';
import { Hoja, Icono, Segmentos } from '../comunes.jsx';
import { Arte } from './EsencialArte.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { leerHistorial, porEjercicio, emparejar, textoDe, ERRORES, TOPE_BYTES } from '../../logica/importar-historial.js';

const kilos = (n) => `${String(n).replace('.', ',')} kg`;

// ejercicios: los de su primera semana [{ id, nombre }]; alPoner({ id: kg }): rellena «Tus kilos de partida»
export default function HojaTraerPesos({ ejercicios = [], alPoner, alCerrar }) {
  const [texto, setTexto] = useState(null);
  const [error, setError] = useState(null);
  const [leyendo, setLeyendo] = useState(false);
  const [unidad, setUnidad] = useState('kg');
  const [mancuernas, setMancuernas] = useState(null);   // 'una' | 'dos' | null (sin contestar: esos no se marcan)
  const [cambios, setCambios] = useState({});   // { ejercicioId: { de: nombre de allí, si: true | false } }
  const entrada = useRef(null);
  const leido = useMemo(() => (texto == null ? null : leerHistorial(texto, { unidad })), [texto, unidad]);
  const hechos = useMemo(() => (leido && !leido.error ? porEjercicio(leido.series, hoyISO(), { mancuernas: mancuernas || 'una' }) : []), [leido, mancuernas]);
  const pares = useMemo(() => emparejar(ejercicios, hechos), [ejercicios, hechos]);
  const filas = pares.map((p) => {
    const c = cambios[p.ejercicio.id];
    const de = c?.de ? hechos.find((h) => h.nombre === c.de) || p.de : p.de;
    const falta = !!de?.par && !mancuernas;
    return { ...p, de, falta, si: !!de && !falta && (c?.si ?? p.seguro) };
  });
  const preguntaPar = filas.some((x) => x.de?.par);
  const puestos = filas.filter((x) => x.si);
  const cambiar = (id, x) => setCambios((c) => ({ ...c, [id]: { ...c[id], ...x } }));

  async function elegido(ev) {
    const f = ev.currentTarget.files?.[0];
    ev.currentTarget.value = '';
    if (!f) return;
    setError(null); setCambios({}); setMancuernas(null);
    if (f.size > TOPE_BYTES) { setError(ERRORES.grande); return; }
    setLeyendo(true);
    try {
      const t = await f.text();
      const r = leerHistorial(t);
      if (r.error) { setTexto(null); setError(ERRORES[r.error]); } else setTexto(t);
    } catch { setTexto(null); setError(ERRORES.leer); } finally { setLeyendo(false); }
  }

  const boton = (t, primario) => (
    <button type="button" class={primario ? 'btn btn-primario' : 'btn'} disabled={leyendo} onClick={() => entrada.current?.click()}><Icono n="documento" /> {leyendo ? 'Leyendo…' : t}</button>
  );
  return (
    <Hoja titulo="Traer mis pesos de otra app" alCerrar={alCerrar}>
      <div class="pila tra-hoja" data-traer-pesos={leido && !leido.error ? 'lista' : 'archivo'}>
        <input ref={entrada} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain,text/tab-separated-values" hidden aria-label="El archivo de tu otra app" onChange={elegido} />
        {!leido || leido.error ? (
          <>
            <Arte id="esencial-traer-pesos" />
            <p>Si apuntabas tus entrenos en otra app, elige el archivo que exporta. Busco en él los ejercicios de tu rutina y te propongo con cuántos kilos empezar.</p>
            <p class="peq secundario">El archivo suele estar en los ajustes de esa app, en «Exportar datos» o «Export data». Elige el formato CSV y guárdalo en tu móvil.</p>
            <p class="peq secundario"><Icono n="escudo" width="16" height="16" /> El archivo se lee en tu móvil y no se manda a ningún sitio. Solo se guardan los kilos que tú confirmes.</p>
            {error && <p class="error" role="alert">{error}</p>}
            {boton('Elegir el archivo', true)}
          </>
        ) : (
          <>
            {/* (si además pregunta por las mancuernas, solo la de la pregunta: dos seguidas esconden la lista) */}
            {!preguntaPar && <Arte id={filas.some((x) => x.de) ? 'esencial-traer-pesos-lista' : 'esencial-traer-pesos-nada'} />}
            <p role="status">{puestos.length || filas.some((x) => x.de)
              ? `He encontrado ${filas.filter((x) => x.de).length} de los ${filas.length} ejercicios de tu rutina. Mira de dónde sale cada peso y marca los que quieras.`
              : 'No encuentro ninguno de los ejercicios de tu rutina en ese archivo. Puedes poner tus kilos a mano.'}</p>
            {leido.dudaUnidad && (
              <div class="campo"><span class="etq">El archivo no dice la unidad. ¿Cómo apuntabas el peso?</span>
                <Segmentos etiqueta="Unidad del archivo" opciones={[['kg', 'Kilos'], ['lb', 'Libras']]} valor={unidad} alCambiar={(v) => { if (v) setUnidad(v); }} /></div>
            )}
            {preguntaPar && (
              <div class="campo"><span class="etq">Con dos mancuernas, ¿qué peso apuntabas?</span>
                <Arte id="esencial-una-o-dos" />
                <Segmentos etiqueta="Peso con dos mancuernas" opciones={[['una', 'El de una'], ['dos', 'La suma']]} valor={mancuernas} alCambiar={(v) => { if (v) setMancuernas(v); }} />
                <span class="mini secundario">Aquí se apunta el de una.</span></div>
            )}
            <div class="tra-lista" role="list">
              {filas.map((x) => (
                <div key={x.ejercicio.id} role="listitem" class="tra-fila" data-traido={x.ejercicio.id}>
                  {x.de ? (
                    <>
                      <label class="casilla">
                        <input type="checkbox" checked={x.si} disabled={x.falta} onChange={(ev) => cambiar(x.ejercicio.id, { si: ev.currentTarget.checked })} />
                        <span><strong class="peq">{x.ejercicio.nombre}{x.falta ? '' : `: ${kilos(x.de.kg)}`}</strong></span>
                      </label>
                      <span class="mini secundario">De {textoDe(x.de)}.{x.falta ? ' Dime arriba qué peso apuntabas.' : ''}{x.de.viejo ? ' Es de hace más de tres meses: empieza con menos.' : !x.falta && !x.seguro && !cambios[x.ejercicio.id]?.de ? ' ¿Es el mismo ejercicio?' : ''}</span>
                    </>
                  ) : <span class="peq">{x.ejercicio.nombre} <span class="mini terciario">No lo encuentro: ponlo a mano.</span></span>}
                  {x.opciones.length > (x.de ? 1 : 0) && (
                    <select class="selector tra-cual" aria-label={`De qué ejercicio tuyo sale ${x.ejercicio.nombre}`} value={x.de?.nombre || ''} onChange={(ev) => { const v = ev.currentTarget.value; cambiar(x.ejercicio.id, v ? { de: v, si: true } : { de: null, si: false }); }}>
                      {!x.de && <option value="">Elegir de los tuyos</option>}
                      {x.opciones.map((h) => <option key={h.nombre} value={h.nombre}>{h.nombre}</option>)}
                    </select>
                  )}
                </div>
              ))}
            </div>
            <p class="mini terciario">Es el peso para unas diez repeticiones, redondeado hacia abajo. Las máquinas cambian de un gimnasio a otro: si no es la misma, empieza con menos.</p>
            <button type="button" class="btn btn-primario" disabled={!puestos.length} onClick={() => alPoner(Object.fromEntries(puestos.map((x) => [x.ejercicio.id, x.de.kg])))}>
              <Icono n="hecho" /> {puestos.length === 1 ? 'Poner este peso' : `Poner estos ${puestos.length} pesos`}</button>
            {boton('Elegir otro archivo', false)}
          </>
        )}
      </div>
    </Hoja>
  );
}
