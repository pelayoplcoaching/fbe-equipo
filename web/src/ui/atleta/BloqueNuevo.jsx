// (23/12/2026, encargo de Pelayo) «Tu próximo bloque»: la tarjeta de Hoy y su cuestionario. Todos empiezan bloque nuevo a la vez;
// cada uno cuenta sus días, su objetivo, sus músculos, dónde entrena y, músculo a músculo, los ejercicios que quiere y los que
// no. Con eso la app le prepara el bloque a su coach, en borrador: lo publica él. Cada paso se guarda al pasar al siguiente (y
// las marcas de los ejercicios, según se tocan). Lógica en logica/bloque-nuevo.js; esta hoja, fuera del arranque.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Segmentos, Cargando } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { PictoEjercicio } from '../Pictograma.jsx';
import { CualGimnasio } from '../Gimnasio.jsx';
import { imagenEjercicio, imagenObjetivo, imagenPasoCuestionario, anadirImagenes } from '../../logica/imagenes.js';
import LISTA_CUESTIONARIO from '../../datos/imagenes-cuestionario.json';
import COMUNES from '../../datos/biblioteca-generica.json';
import { hoyISO, fmtCorta, desdeISO } from '../../logica/fechas.js';
import { OBJETIVOS, LUGARES, MINUTOS, ZONAS_LESION, LIMITA } from '../../logica/cuestionario.js';
import { DIAS } from '../../logica/cuestionario-inicial.js';
import { MATERIAL_PERFIL } from '../../logica/material.js';
import { BLOQUE, PASOS, DIAS_SEMANA, VOLUMEN, MARCAS, MUSCULOS, MAX_PRIORIDAD, LARGO, estado, empezado, falta, deLoQueSabe, conTodo, porMusculo, cuentaMarcas, textoMarcas } from '../../logica/bloque-nuevo.js';
import { leerBloqueNuevo, guardarBloqueNuevo, guardarMarcas, loQueHaceAhora, bloqueListo, sesionesDelNuevo } from '../../datos/api-bloque-nuevo.js';

anadirImagenes(LISTA_CUESTIONARIO);
const NOMBRES_COMUNES = COMUNES.map((e) => e.nombre);
const IMAGEN_PASO = { dias: 'tiempo', objetivo: 'objetivo', lugar: 'lugar', mas: 'tu' };
const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const conDia = (f) => `${DIA_LARGO[desdeISO(f).getDay()]} ${desdeISO(f).getDate()}`;
const EMPIEZA = `${desdeISO(BLOQUE.inicio).getDate()} de enero`;

// ---------- La tarjeta de Hoy ----------
export function TarjetaBloqueNuevo({ salud }) {
  const { backend, atleta } = useApp();
  // (en la demo solo sale con «&bloque» en la dirección, y entonces a cualquier fecha: para verlo antes de que llegue el día)
  const demo = backend.modo === 'demo', hoy = hoyISO();
  const sale = demo ? new URLSearchParams(location.search).has('bloque') : hoy >= BLOQUE.abre && hoy < BLOQUE.inicio;
  // (fuera de esas fechas no se pregunta nada a la base; dentro, al volver a Hoy se enseña lo recordado)
  const pide = (fn) => (sale ? fn().catch(() => null) : Promise.resolve(null));
  const r = useCarga(() => pide(() => leerBloqueNuevo(backend, atleta.id)), [atleta.id], { recuerdo: `bloque-nuevo:${atleta.id}` });
  const listo = useCarga(() => pide(() => bloqueListo(backend, atleta.id, hoy)), [atleta.id], { recuerdo: `bloque-listo:${atleta.id}` });
  const [viendo, setViendo] = useState(false);
  const [abierta, setAbierta] = useState(false);
  const d = r.datos;
  const como = sale && d ? estado(d.datos, demo ? BLOQUE.abre : hoy) : null;
  // Ya publicado: que lo vea antes de empezarlo (hasta ese lunes, en Hoy sigue el de ahora)
  if (sale && listo.datos && !abierta) {
    return (
      <>
        <section class="nota-coach tarjeta-cuestionario" aria-label="Tu bloque nuevo" data-bloque-nuevo="listo">
          <Icono n="hecho" />
          <div class="pila-s">
            <strong>Tu bloque nuevo está listo</strong>
            <span class="peq">Empieza el lunes {EMPIEZA}. Hasta entonces, sigue con el de ahora.</span>
            <button class="btn btn-peq btn-primario" style="justify-self:start" onClick={() => setViendo(true)}>Verlo</button>
          </div>
        </section>
        {viendo && <HojaNuevo bloque={listo.datos} alCerrar={() => setViendo(false)} />}
      </>
    );
  }
  if (!como && !abierta) return null;
  const enviado = como === 'enviado';
  return (
    <>
      <section class="nota-coach tarjeta-cuestionario" aria-label="Tu próximo bloque" data-bloque-nuevo={como}>
        <Icono n={enviado ? 'hecho' : 'plantillas'} />
        <div class="pila-s">
          <strong>{enviado ? 'Tu coach ya tiene tus respuestas' : `Tu próximo bloque empieza el ${EMPIEZA}`}</strong>
          <span class="peq">{enviado ? `El ${EMPIEZA} tendrás tu bloque nuevo en Hoy. Puedes cambiarlas hasta el ${conDia(BLOQUE.cambia)}.`
            : 'Cuéntale a tu coach cómo lo quieres y te lo prepara a tu medida. Son unos 5 minutos y puedes dejarlo a medias.'}</span>
          <button class={`btn btn-peq ${enviado ? '' : 'btn-primario'}`} style="justify-self:start" onClick={() => setAbierta(true)}>{enviado ? 'Ver o cambiar' : empezado(d?.datos) ? 'Seguir' : 'Empezar'}</button>
        </div>
      </section>
      {abierta && <HojaBloqueNuevo inicial={d?.datos} marcasIniciales={d?.marcas || {}} gimnasio={d?.gimnasio || null} salud={salud} alCerrar={() => { setAbierta(false); r.recargar(true); }} />}
    </>
  );
}

// Su primera semana, para leerla antes de que empiece
function HojaNuevo({ bloque, alCerrar }) {
  const { backend } = useApp();
  const s = useCarga(() => sesionesDelNuevo(backend, bloque.semana.id), [bloque.semana.id]);
  return (
    <Hoja titulo={bloque.nombre} alCerrar={alCerrar}>
      <div class="pila">
        {bloque.semana.nota_coach && <p class="peq secundario">{bloque.semana.nota_coach}</p>}
        {s.error ? <div class="error" role="alert">{s.error.message}</div> : !s.datos ? <Cargando /> : s.datos.map((x) => (
          <section key={x.id} class="panel panel-pad pila-s" aria-label={x.nombre}>
            <div class="separa"><strong>{x.nombre}</strong>{x.dia_previsto && <span class="mini secundario">{conDia(x.dia_previsto)}</span>}</div>
            <ul class="lista">{x.ejercicios.map((e) => <li key={e.id} class="separa bqn-linea"><span>{e.nombre}</span><span class="mini secundario num">{e.series} × {e.reps_min === e.reps_max ? e.reps_min : `${e.reps_min}-${e.reps_max}`}</span></li>)}</ul>
          </section>
        ))}
      </div>
    </Hoja>
  );
}

function Chips({ id, opciones, valor = [], alCambiar }) {
  return (
    <div class="zonas elegir" role="group" aria-labelledby={id}>
      {opciones.map(([v, t, aria]) => <button type="button" key={v} aria-label={aria} aria-pressed={valor.includes(v) ? 'true' : 'false'} onClick={() => alCambiar(v)}>{t}</button>)}
    </div>
  );
}
const alternar = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);

// ---------- El cuestionario ----------
function HojaBloqueNuevo({ inicial, marcasIniciales, gimnasio = null, salud, alCerrar }) {
  const { api, backend, atleta } = useApp();
  // Lo que la app ya sabe de él, para no preguntarlo en blanco: su cuestionario, lo que hace ahora y la biblioteca
  const sabe = useCarga(async () => {
    const [c, ahora, ejercicios] = await Promise.all([
      api.cuestionario(atleta.id).catch(() => null), loQueHaceAhora(backend, atleta.id, hoyISO()).catch(() => ({ suyos: new Set(), dias: null })), api.biblioteca(),
    ]);
    return { c, ahora, ejercicios };
  }, [atleta.id]);
  if (!sabe.datos) return <Hoja titulo="Tu próximo bloque" alCerrar={alCerrar}>{sabe.error ? <div class="error" role="alert">{sabe.error.message || 'No se ha podido abrir. Comprueba la conexión.'}</div> : <Cargando />}</Hoja>;
  return <Pasos inicial={inicial} marcasIniciales={marcasIniciales} gimnasio={gimnasio} sabe={sabe.datos} salud={salud} alCerrar={alCerrar} />;
}

function Pasos({ inicial, marcasIniciales, gimnasio, sabe, salud, alCerrar }) {
  const { api, backend, atleta } = useApp();
  const [d, setD] = useState(() => inicial || deLoQueSabe(sabe.c, sabe.ahora));
  const [marcas, setMarcas] = useState(marcasIniciales);
  const [gim, setGim] = useState(gimnasio);           // su gimnasio (se guarda aparte, al elegirlo)
  const [lesiones, setLesiones] = useState(() => sabe.c?.lesiones || []);
  const [paso, setPaso] = useState(() => (inicial && !inicial.enviado ? inicial.paso : 0));
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [final, setFinal] = useState(false);
  const cabecera = useRef(null);
  const [clave, titulo] = PASOS[paso];
  const ultimo = paso === PASOS.length - 1;
  const set = (k) => (v) => { setError(null); setD((x) => ({ ...x, [k]: v })); };
  const grupos = useMemo(() => porMusculo(sabe.ejercicios, { suyos: sabe.ahora.suyos, d: { ...d, gim }, comunes: NOMBRES_COMUNES, marcas: marcasIniciales }), [d.lugar, d.material, gim, sabe]);

  // Las marcas se guardan solas, músculo a músculo, un momento después de tocar (y al pasar de paso o al cerrar)
  const porGuardar = useRef(new Map());
  const espera = useRef(null);
  const suyas = useRef(marcas); suyas.current = marcas;
  const guardarLasMarcas = async () => {
    clearTimeout(espera.current);
    const gs = [...porGuardar.current.entries()]; porGuardar.current.clear();
    for (const [g, ids] of gs) {
      try { await guardarMarcas(backend, atleta.id, g, suyas.current, ids); } catch (e) { porGuardar.current.set(g, ids); throw e; }
    }
  };
  const marcar = (g, id, m) => {
    setMarcas((x) => { const y = { ...x }; if (m) y[id] = m; else delete y[id]; return y; });
    porGuardar.current.set(g.grupo, [...g.primeros, ...g.resto].map((e) => e.id));
    clearTimeout(espera.current);
    espera.current = setTimeout(() => guardarLasMarcas().catch(() => {}), 900);
  };
  useEffect(() => () => { guardarLasMarcas().catch(() => {}); }, []);
  // De una vez, todos los que hace ahora (menos los que ya ha dicho que no); otra vez, se desmarcan
  const deAhora = grupos.flatMap((g) => [...g.primeros, ...g.resto].filter((e) => sabe.ahora.suyos.has(e.id) && !['n', 's'].includes(marcas[e.id])).map((e) => [g, e.id]));
  const sigueTodo = deAhora.length > 0 && deAhora.every(([, id]) => marcas[id] === 'q');
  const seguirConTodo = () => { for (const [g, id] of deAhora) marcar(g, id, sigueTodo ? null : 'q'); };

  const irAPaso = (n) => { setPaso(n); setError(null); setTimeout(() => cabecera.current?.focus(), 0); };
  async function siguiente(e) {
    e.preventDefault();
    const m = falta(clave, d) || (clave === 'mas' && salud && lesiones.some((l) => !l.zona) ? 'Elige la zona de cada molestia (o quítala).' : null);
    if (m) { setError(m); return; }
    setGuardando(true); setError(null);
    try {
      if (clave === 'ejercicios') await guardarLasMarcas();
      // Las molestias van a su cuestionario, con el resto de sus datos de salud (solo con su consentimiento)
      if (clave === 'mas' && salud && JSON.stringify(lesiones) !== JSON.stringify(sabe.c?.lesiones || [])) await api.guardarCuestionario(atleta.id, { lesiones });
      const limpio = await guardarBloqueNuevo(backend, atleta.id, { ...d, paso: ultimo ? paso : paso + 1, enviado: ultimo ? new Date().toISOString() : d.enviado });
      setD(limpio);
      if (ultimo) setFinal(true); else irAPaso(paso + 1);
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }

  if (final) {
    return (
      <Hoja titulo="Enviado" alCerrar={alCerrar}>
        <div class="pila">
          <p>Tu coach ya tiene tus respuestas. El {EMPIEZA} tendrás tu bloque nuevo en Hoy.</p>
          {hoyISO() <= BLOQUE.cambia && <p class="peq secundario">Puedes cambiarlas hasta el {conDia(BLOQUE.cambia)}.</p>}
          <button class="btn btn-primario btn-grande" onClick={alCerrar}>Hecho</button>
        </div>
      </Hoja>
    );
  }
  const imagen = IMAGEN_PASO[clave] && imagenPasoCuestionario(IMAGEN_PASO[clave]);
  return (
    <Hoja titulo="Tu próximo bloque" alCerrar={alCerrar}>
      <form class="pila cuestionario" onSubmit={siguiente} noValidate data-paso={clave}>
        {imagen && hayImagen(imagen) && <Imagen id={imagen} clase="franja-ilu cuestionario-ilu" tamanos="(min-width: 720px) 640px, 100vw" />}
        <div class="pila-s">
          <div class="separa"><strong ref={cabecera} tabIndex={-1} style="outline:none">{titulo}</strong><span class="peq secundario num">Paso {paso + 1} de {PASOS.length}</span></div>
          <div class="progreso-barra" role="img" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}><span style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }} /></div>
        </div>

        {clave === 'dias' && (
          <>
            <div class="campo"><span class="etq">¿Cuántos días a la semana vas a entrenar?</span>
              <Segmentos etiqueta="Días a la semana" opciones={DIAS_SEMANA.map((n) => [n, String(n)])} valor={d.dias} alCambiar={set('dias')} /></div>
            <div class="campo"><span class="etq" id="bqn-cuales">¿Qué días te vienen bien?</span>
              <Chips id="bqn-cuales" opciones={DIAS.map(([k, t]) => [k, k, t])} valor={d.cuales} alCambiar={(v) => set('cuales')(alternar(d.cuales, v))} />
              <span class="ayuda">Si te da igual, no marques ninguno.</span></div>
            <div class="campo"><span class="etq">¿Cuántos minutos por sesión?</span>
              <Segmentos etiqueta="Minutos por sesión" opciones={MINUTOS.map((n) => [n, String(n), `${n} minutos`])} valor={d.minutos} alCambiar={set('minutos')} />
              <span class="ayuda">Con el calentamiento incluido.</span></div>
          </>
        )}

        {clave === 'objetivo' && (
          <>
            <div class="campo"><span class="etq" id="bqn-obj">¿Qué quieres conseguir en este bloque?</span>
              <div class="opciones" role="group" aria-labelledby="bqn-obj">
                {OBJETIVOS.map(([v, t]) => {
                  const i = d.objetivos.indexOf(v);
                  return (
                    <button type="button" key={v} aria-pressed={i >= 0 ? 'true' : 'false'} onClick={() => set('objetivos')(alternar(d.objetivos, v))}>
                      {hayImagen(imagenObjetivo(v)) && <Imagen id={imagenObjetivo(v)} clase="objetivo-img" tamanos="40px" />}<span class="bqn-objetivo">{t}{i === 0 && d.objetivos.length > 1 && <span class="chip morado mini">Principal</span>}</span>
                    </button>
                  );
                })}
              </div>
              <span class="ayuda">Marca todos los que quieras. El primero que marques es el principal.</span></div>
            <div class="campo"><label for="bqn-det">Cuéntalo con tus palabras (si quieres)</label>
              <textarea id="bqn-det" class="area" maxLength={LARGO.detalle} value={d.detalle} onInput={(e) => set('detalle')(e.currentTarget.value)} placeholder="Una marca, un ejercicio que se te resiste, cómo te quieres ver…" /></div>
            <div class="campo"><span class="etq">¿Hay una fecha que te importe? (si quieres)</span>
              <div class="fila-campos">
                <input class="entrada" aria-label="Qué es" maxLength={LARGO.fecha_que} value={d.fecha_que} onInput={(e) => set('fecha_que')(e.currentTarget.value)} placeholder="Una boda, una competición, un viaje…" />
                <input class="entrada" type="date" aria-label="La fecha" min={BLOQUE.inicio} value={d.fecha || ''} onInput={(e) => set('fecha')(e.currentTarget.value || null)} />
              </div></div>
          </>
        )}

        {clave === 'musculos' && (
          <>
            <div class="campo"><span class="etq" id="bqn-pri">¿Qué músculos quieres priorizar?</span>
              <div class="zonas elegir" role="group" aria-labelledby="bqn-pri">
                {MUSCULOS.map(([v, t]) => {
                  const xs = d.priorizar || [], si = xs.includes(v);
                  return <button type="button" key={v} aria-pressed={si ? 'true' : 'false'} disabled={!si && xs.length >= MAX_PRIORIDAD}
                    onClick={() => { setError(null); setD((x) => ({ ...x, priorizar: si ? xs.filter((y) => y !== v) : [...xs, v], quitar: x.quitar.filter((y) => y !== v) })); }}>{t}</button>;
                })}
                <button type="button" aria-pressed={d.priorizar && !d.priorizar.length ? 'true' : 'false'} onClick={() => set('priorizar')([])}>Ninguno en especial</button>
              </div>
              <span class="ayuda">Uno o dos. El volumen total será parecido al que llevas ahora.</span></div>
            <div class="campo"><span class="etq" id="bqn-qui">¿Hay alguno al que le quitarías trabajo? (si quieres)</span>
              <div class="zonas elegir" role="group" aria-labelledby="bqn-qui">
                {MUSCULOS.filter(([v]) => !d.priorizar?.includes(v)).map(([v, t]) => {
                  const si = d.quitar.includes(v);
                  return <button type="button" key={v} aria-pressed={si ? 'true' : 'false'} disabled={!si && d.quitar.length >= MAX_PRIORIDAD} onClick={() => set('quitar')(alternar(d.quitar, v))}>{t}</button>;
                })}
              </div></div>
          </>
        )}

        {clave === 'lugar' && (
          <>
            <div class="campo"><span class="etq" id="bqn-lug">¿Dónde vas a entrenar?</span>
              <div class="opciones" role="group" aria-labelledby="bqn-lug">
                {LUGARES.map(([v, t]) => <button type="button" key={v} aria-pressed={d.lugar === v ? 'true' : 'false'} onClick={() => set('lugar')(v)}>{t}</button>)}
              </div></div>
            {(d.lugar === 'gimnasio' || d.lugar === 'gimnasio_basico') && <CualGimnasio gim={gim} alCambiar={setGim} />}
            {d.lugar && !conTodo(d) && (
              <div class="campo"><span class="etq" id="bqn-mat">¿Qué material tienes a mano?</span>
                <div class="zonas elegir" role="group" aria-labelledby="bqn-mat">
                  {MATERIAL_PERFIL.map(([v, t]) => <button type="button" key={v} aria-pressed={d.material?.includes(v) ? 'true' : 'false'} onClick={() => set('material')(alternar(d.material || [], v))}>{t}</button>)}
                  <button type="button" aria-pressed={d.material && !d.material.length ? 'true' : 'false'} onClick={() => set('material')([])}>Nada</button>
                </div></div>
            )}
          </>
        )}

        {clave === 'ejercicios' && (
          <>
            <p class="peq secundario">Marca los que te gustaría hacer, también los de ahora que quieras mantener, y los que no. Lo que dejes sin marcar lo decide tu coach.</p>
            {deAhora.length > 0 && <button type="button" class="btn btn-peq bqn-todos" aria-pressed={sigueTodo ? 'true' : 'false'} onClick={seguirConTodo}>{sigueTodo && <Icono n="hecho" />}Quiero seguir con todos los que hago ahora</button>}
            <div class="pila-s">{grupos.map((g) => <Musculo key={g.grupo} g={g} suyos={sabe.ahora.suyos} marcas={marcas} marcar={marcar} prioriza={d.priorizar?.includes(g.grupo)} />)}</div>
          </>
        )}

        {clave === 'mas' && (
          <>
            <div class="campo"><span class="etq">¿Qué tal el volumen de ahora?</span>
              <Segmentos etiqueta="El volumen de ahora" opciones={VOLUMEN} valor={d.volumen} alCambiar={set('volumen')} />
              <span class="ayuda">Las series que haces a la semana, en total.</span></div>
            {salud && (
              <div class="campo"><span class="etq">¿Te molesta algo al entrenar?</span>
                {!lesiones.length && <span class="peq terciario">Nada. Si te molesta algo, añádelo.</span>}
                <div class="pila-s">
                  {lesiones.map((l, i) => {
                    const cambiar = (k, v) => setLesiones(lesiones.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                    return (
                      <div class="lesion" key={i}>
                        <div class="separa">
                          <select class="selector" aria-label={`Zona de la molestia ${i + 1}`} value={l.zona || ''} onChange={(e) => cambiar('zona', e.currentTarget.value || null)}>
                            <option value="">Elige la zona</option>
                            {ZONAS_LESION.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                          </select>
                          <button type="button" class="btn btn-icono plano" aria-label={`Quitar la molestia ${i + 1}`} onClick={() => setLesiones(lesiones.filter((_, j) => j !== i))}><Icono n="basura" /></button>
                        </div>
                        <Segmentos etiqueta={`Cuánto te limita la molestia ${i + 1}`} opciones={LIMITA.map((t, k) => [k, t])} valor={l.limita ?? 0} alCambiar={(v) => cambiar('limita', v ?? 0)} />
                        <input class="entrada" aria-label={`Nota de la molestia ${i + 1}`} maxLength={200} value={l.nota || ''} onInput={(e) => cambiar('nota', e.currentTarget.value)} placeholder="Qué movimientos te molestan…" />
                      </div>
                    );
                  })}
                </div>
                {lesiones.length < 10 && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setLesiones([...lesiones, { zona: null, limita: 0, nota: '' }])}><Icono n="mas" /> Añadir una molestia</button>}
              </div>
            )}
            <div class="campo"><label for="bqn-dep">¿Haces otro deporte? (si quieres)</label>
              <input id="bqn-dep" class="entrada" maxLength={LARGO.deporte} value={d.deporte} onInput={(e) => set('deporte')(e.currentTarget.value)} placeholder="Pádel los domingos, corro 2 días…" /></div>
            <div class="campo"><label for="bqn-via">¿Algún viaje o semanas complicadas hasta abril? (si quieres)</label>
              <input id="bqn-via" class="entrada" maxLength={LARGO.viajes} value={d.viajes} onInput={(e) => set('viajes')(e.currentTarget.value)} placeholder="La segunda semana de febrero, fuera…" /></div>
            <div class="campo"><label for="bqn-mas">¿Algo más que quieras contarle a tu coach? (si quieres)</label>
              <textarea id="bqn-mas" class="area" maxLength={LARGO.mas} value={d.mas} onInput={(e) => set('mas')(e.currentTarget.value)} /></div>
          </>
        )}

        {error && <div class="error" role="alert">{error}</div>}
        <div class="fila bqn-pie">
          {paso > 0 && <button type="button" class="btn" disabled={guardando} onClick={() => irAPaso(paso - 1)}>Atrás</button>}
          <button class="btn btn-primario" style="flex:1" disabled={guardando}>{guardando ? 'Guardando…' : ultimo ? 'Enviar a tu coach' : 'Siguiente'}</button>
        </div>
      </form>
    </Hoja>
  );
}

// ---------- Un músculo: sus ejercicios, cada uno con sus tres respuestas ----------
function Musculo({ g, suyos, marcas, marcar, prioriza }) {
  const [todos, setTodos] = useState(false);
  const [abierto, setAbierto] = useState(!!prioriza);
  const n = textoMarcas(cuentaMarcas([...g.primeros, ...g.resto], marcas));
  return (
    <details class="bqn-musculo" open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)} data-grupo={g.grupo}>
      <summary><strong>{g.nombre}</strong><span class="peq secundario">{n || (prioriza ? 'Tu prioridad' : '')}</span></summary>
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
