// (23 y 24/12/2026, encargo de Pelayo) El cuestionario «Tu próximo bloque», a pantalla completa: portada, seis pasos con el lobo al
// lado y una barra que se carga, el resumen («Así lo recibe tu coach») y el envío. Cada paso se guarda al pasar al siguiente (y las
// marcas de los ejercicios, según se tocan). Lógica en logica/bloque-nuevo.js; las piezas, en BloquePiezas.jsx y BloqueEjercicios.jsx.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Segmentos, Cargando } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { imagenObjetivo, imagenMaterial, imagenEjercicio } from '../../logica/imagenes.js';
import COMUNES from '../../datos/biblioteca-generica.json';
import { hoyISO, diasEntre } from '../../logica/fechas.js';
import { OBJETIVOS, LUGARES, MINUTOS, ZONAS_LESION, LIMITA } from '../../logica/cuestionario.js';
import { MATERIAL_PERFIL } from '../../logica/material.js';
import { BLOQUE, PASOS, DIAS_SEMANA, VOLUMEN, MUSCULOS, MAX_PRIORIDAD, LARGO, empezado, falta, deLoQueSabe, conTodo, porMusculo, diasYMinutos, resumenDe, losQueQuiere } from '../../logica/bloque-nuevo.js';
import { guardarBloqueNuevo, guardarMarcas, loQueHaceAhora } from '../../datos/api-bloque-nuevo.js';
import { lanzarConfeti } from '../confeti.js';
import { vibrar } from '../hapticos.js';
import { Pantalla, Cielo, useAnimar, precargar, Lobo, hayLobo, BarraDiscos, SemanaDiscos, Tarjeta, CuerpoTocar, ConCoach, Pregunta } from './BloquePiezas.jsx';
import { Ejercicios, Bandeja } from './BloqueEjercicios.jsx';
import { conDia, EMPIEZA } from './BloqueNuevo.jsx';
import { CuerpoCromo } from './Cromo.jsx';
import { CualGimnasio } from '../Gimnasio.jsx';
export { HojaNuevo } from './BloqueListo.jsx';
export { HojaCromo } from './Cromo.jsx';

const NOMBRES_COMUNES = COMUNES.map((e) => e.nombre);
const ICONO_LUGAR = { gimnasio: 'biblioteca', gimnasio_basico: 'disco', casa: 'hoy', aire_libre: 'sol' };
const IMAGEN_LUGAR = { gimnasio: 'donde-gimnasio', casa: 'donde-casa' };
const ICONO_MATERIAL = { poleas: 'intercambiar', maquinas: 'ajustes', multipower: 'regla', rack: 'asa' };
const alternar = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);
const TITULO = 'Tu próximo bloque';

// cromo: ¿se le ofrece su cromo al acabar? (si aún no lo ha hecho)
export function HojaBloqueNuevo({ inicial, marcasIniciales, gimnasio = null, salud, cromo = false, alCerrar }) {
  const { api, backend, atleta } = useApp();
  // Lo que la app ya sabe de él, para no preguntarlo en blanco: su cuestionario, lo que hace ahora y la biblioteca
  const sabe = useCarga(async () => {
    const [c, ahora, ejercicios] = await Promise.all([
      api.cuestionario(atleta.id).catch(() => null), loQueHaceAhora(backend, atleta.id, hoyISO()).catch(() => ({ suyos: new Set(), dias: null })), api.biblioteca(),
    ]);
    return { c, ahora, ejercicios };
  }, [atleta.id]);
  // (lo ya enviado se abre por el resumen; lo que dejó a medias, por donde iba; la primera vez, por la portada)
  const [donde, setDonde] = useState(() => (!inicial?.enviado && !empezado(inicial) ? 'portada' : 'pasos'));   // 'portada' | 'pasos' | 'enviado' | 'cromo'
  const [cromoSinTitulo, setCromoSinTitulo] = useState(true);
  useEffect(() => { precargar(['cuest-fondo', 'cuest-dias-a', 'cuest-dias-b']); }, []);
  // (una sola hoja para todo: al pasar de la portada a los pasos y al envío no se cierra ni se vuelve a abrir)
  return (
    <Pantalla titulo={donde === 'cromo' ? 'Tu cromo' : TITULO} alCerrar={alCerrar} sinTitulo={donde === 'cromo' ? cromoSinTitulo : donde !== 'pasos'}>
      {donde === 'portada' ? <Portada alEmpezar={() => { vibrar('hecho'); setDonde('pasos'); }} />
        : donde === 'enviado' ? <Enviado alCerrar={() => (cromo ? setDonde('cromo') : alCerrar())} />
          : donde === 'cromo' ? <CuerpoCromo puerta alCerrar={alCerrar} alTitulo={setCromoSinTitulo} />
          : sabe.datos ? <Pasos inicial={inicial} marcasIniciales={marcasIniciales} gimnasio={gimnasio} sabe={sabe.datos} salud={salud} alEnviar={() => setDonde('enviado')} />
            : <div class="bqn-cuerpo-pantalla"><div class="bqn-panel"><div class="pila">{sabe.error ? <div class="error" role="alert">{sabe.error.message || 'No se ha podido abrir. Comprueba la conexión.'}</div> : <Cargando />}</div></div></div>}
    </Pantalla>
  );
}

function Portada({ alEmpezar }) {
  const escena = hayLobo('cuest-portada');
  return (
      <div class="bqn-portada" data-escena={escena ? '' : undefined}>
        {escena ? <Imagen id="cuest-portada" clase="bqn-escena" tamanos="(min-width: 700px) 620px, 100vw" prioridad /> : <><Lobo a="cuest-tarjeta" clase="bqn-grande" /><BarraDiscos n={0} etiqueta="Una barra sin discos: se carga con cada paso" /></>}
        <div class="bqn-portada-t">
          <h3 class="bqn-titulo">{TITULO}</h3>
          <p>Seis pasos y tu coach lo prepara a tu medida. Lo empiezas el lunes {EMPIEZA}.</p>
          <p class="peq">Se guarda solo: puedes dejarlo a medias.</p>
          <button type="button" class="btn btn-primario btn-grande" onClick={alEmpezar}>Empezar</button>
        </div>
      </div>
  );
}

function Pasos({ inicial, marcasIniciales, gimnasio, sabe, salud, alEnviar }) {
  const { api, backend, atleta } = useApp();
  const [d, setD] = useState(() => inicial || deLoQueSabe(sabe.c, sabe.ahora));
  const [marcas, setMarcas] = useState(marcasIniciales);
  const [gim, setGim] = useState(gimnasio);                                            // su gimnasio (se guarda aparte, al elegirlo)
  const [lesiones, setLesiones] = useState(() => sabe.c?.lesiones || []);
  const [paso, setPaso] = useState(() => (inicial && !inicial.enviado ? inicial.paso : 0));
  const [vista, setVista] = useState(() => (inicial?.enviado ? 'resumen' : 'pasos'));   // 'pasos' | 'resumen'
  const [cambiando, setCambiando] = useState(false);                                   // viene del resumen: al guardar, vuelve
  const [va, setVa] = useState(null);                                                  // hacia dónde se desliza: 'pasoDer' | 'pasoIzq'
  const [reaccion, setReaccion] = useState({});                                        // en qué pasos ha contestado algo
  const [musculo, setMusculo] = useState(null);                                        // el último que ha elegido
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const cabecera = useRef(null);
  const enPaso = useAnimar(va, `${vista}${paso}`);
  const [clave, titulo] = PASOS[paso];
  const ultimo = paso === PASOS.length - 1;
  const reacciona = () => setReaccion((x) => (x[clave] ? x : { ...x, [clave]: true }));
  const set = (k) => (v) => { setError(null); setD((x) => ({ ...x, [k]: v })); if (!['detalle', 'fecha_que', 'fecha', 'deporte', 'viajes', 'mas'].includes(k)) reacciona(); };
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
    setMarcas((x) => { const y = { ...x }; delete y[id]; if (m) y[id] = m; return y; });
    if (m === 'q') reacciona();
    porGuardar.current.set(g.grupo, [...g.primeros, ...g.resto].map((e) => e.id));
    clearTimeout(espera.current);
    espera.current = setTimeout(() => guardarLasMarcas().catch(() => {}), 900);
  };
  useEffect(() => () => { guardarLasMarcas().catch(() => {}); }, []);
  // De una vez, todos los que hace ahora (menos los que ya ha dicho que no); otra vez, se desmarcan
  const deAhora = grupos.flatMap((g) => [...g.primeros, ...g.resto].filter((e) => sabe.ahora.suyos.has(e.id) && !['n', 's'].includes(marcas[e.id])).map((e) => [g, e.id]));
  const sigueTodo = deAhora.length > 0 && deAhora.every(([, id]) => marcas[id] === 'q');
  const seguirConTodo = () => { for (const [g, id] of deAhora) marcar(g, id, sigueTodo ? null : 'q'); vibrar(sigueTodo ? 'elegir' : 'hecho'); };

  const alPrincipio = () => setTimeout(() => { const h = cabecera.current; if (!h) return; h.closest('.hoja-dialogo').scrollTop = 0; h.focus({ preventScroll: true }); }, 0);
  const irAPaso = (n) => { setVa(n > paso ? 'pasoDer' : 'pasoIzq'); setPaso(n); setVista('pasos'); setError(null); alPrincipio(); };
  const irAlResumen = () => { setVa('pasoDer'); setVista('resumen'); setCambiando(false); setError(null); alPrincipio(); };
  async function siguiente(e) {
    e.preventDefault();
    const m = falta(clave, d) || (clave === 'mas' && salud && lesiones.some((l) => !l.zona) ? 'Elige la zona de cada molestia (o quítala).' : null);
    if (m) { setError(m); vibrar('no'); return; }
    setGuardando(true); setError(null);
    try {
      if (clave === 'ejercicios') await guardarLasMarcas();
      // Las molestias van a su cuestionario, con el resto de sus datos de salud (solo con su consentimiento)
      if (clave === 'mas' && salud && JSON.stringify(lesiones) !== JSON.stringify(sabe.c?.lesiones || [])) await api.guardarCuestionario(atleta.id, { lesiones });
      setD(await guardarBloqueNuevo(backend, atleta.id, { ...d, paso: ultimo || cambiando ? PASOS.length - 1 : paso + 1 }));
      vibrar('hecho');
      if (ultimo || cambiando) irAlResumen(); else irAPaso(paso + 1);
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }
  async function enviar() {
    setGuardando(true); setError(null);
    try {
      await guardarLasMarcas();
      setD(await guardarBloqueNuevo(backend, atleta.id, { ...d, enviado: new Date().toISOString() }));
      lanzarConfeti({ vibracion: 'celebrar', momento: 'otros', discos: true });
      alEnviar();
    } catch (err) { setError(err.message); setGuardando(false); }
  }

  useEffect(() => { const s = PASOS[paso + 1]?.[0]; precargar(s ? [`cuest-${s}-a`, `cuest-${s}-b`] : ['cuest-enviado', 'cromo-puerta']); }, [paso]);
  const enResumen = vista === 'resumen';
  const contestado = reaccion[clave] && !falta(clave, d) && (clave !== 'ejercicios' || Object.values(marcas).includes('q'));
  const elLobo = enResumen ? ['cuest-mas-b'] : clave === 'musculos' && musculo && hayLobo(`cuest-${musculo}`) ? [`cuest-${musculo}`] : [`cuest-${clave}-a`, `cuest-${clave}-b`];
  const elegirMusculo = (v) => {
    const xs = d.priorizar || [], si = xs.includes(v);
    if (!si && xs.length >= MAX_PRIORIDAD) { vibrar('no'); return; }
    vibrar('elegir'); setError(null); reacciona(); setMusculo(si ? xs.find((y) => y !== v) || null : v);
    setD((x) => ({ ...x, priorizar: si ? xs.filter((y) => y !== v) : [...xs, v], quitar: x.quitar.filter((y) => y !== v) }));
  };
  return (
      <form class="bqn-cuerpo-pantalla" onSubmit={enResumen ? (e) => { e.preventDefault(); enviar(); } : siguiente} noValidate data-paso={enResumen ? 'resumen' : clave}>
        <div class="bqn-cabeza">
          <Cielo />
          <BarraDiscos n={enResumen ? PASOS.length : paso} etiqueta={enResumen ? 'Los seis pasos, hechos' : `Paso ${paso + 1} de ${PASOS.length}`} />
          <div class="bqn-cabeza-t">
            <span class="peq num">{enResumen ? 'Antes de enviarlo' : `Paso ${paso + 1} de ${PASOS.length}`}</span>
            <h3 class="bqn-titulo" ref={cabecera} tabIndex={-1}>{enResumen ? 'Así lo recibe tu coach' : titulo}</h3>
          </div>
          <Lobo key={elLobo[0]} a={elLobo[0]} b={elLobo[1]} si={contestado} />
        </div>

        <div class="bqn-panel">
          <div class="bqn-paso pila" key={enResumen ? 'resumen' : clave} ref={enPaso}>
            {enResumen && <Resumen d={{ ...d, gim }} marcas={marcas} grupos={grupos} molestias={salud ? lesiones.length : 0} alCambiar={(k) => { setCambiando(true); irAPaso(PASOS.findIndex(([x]) => x === k)); setVa('pasoIzq'); }} />}

            {!enResumen && clave === 'dias' && (
              <>
                <div class="campo"><span class="etq">¿Cuántos días a la semana vas a entrenar?</span>
                  <Segmentos etiqueta="Días a la semana" opciones={DIAS_SEMANA.map((n) => [n, String(n)])} valor={d.dias} alCambiar={set('dias')} /></div>
                <div class="campo"><span class="etq" id="bqn-cuales">¿Qué días te vienen bien?</span>
                  <SemanaDiscos id="bqn-cuales" valor={d.cuales} alCambiar={(v) => set('cuales')(alternar(d.cuales, v))} />
                  <span class="ayuda">Si te da igual, no marques ninguno.</span></div>
                <div class="campo"><span class="etq">¿Cuántos minutos por sesión?</span>
                  <Segmentos etiqueta="Minutos por sesión" opciones={MINUTOS.map((n) => [n, String(n), `${n} minutos`])} valor={d.minutos} alCambiar={set('minutos')} />
                  <span class="ayuda">Con el calentamiento incluido.</span></div>
                {diasYMinutos(d) && <p class="bqn-tu-semana num"><Icono n="calendario" />{diasYMinutos(d)}</p>}
              </>
            )}

            {!enResumen && clave === 'objetivo' && (
              <>
                <div class="campo"><span class="etq" id="bqn-obj">¿Qué quieres conseguir en este bloque?</span>
                  <div class="bqn-rejilla" role="group" aria-labelledby="bqn-obj">
                    {OBJETIVOS.map(([v, t]) => {
                      const i = d.objetivos.indexOf(v);
                      return <Tarjeta key={v} elegida={i >= 0} imagen={imagenObjetivo(v)} tamanos="96px" cinta={i === 0 ? 'Principal' : null} alTocar={() => set('objetivos')(alternar(d.objetivos, v))}>{t}</Tarjeta>;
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

            {!enResumen && clave === 'musculos' && (
              <>
                <div class="campo"><span class="etq" id="bqn-pri">¿Qué músculos quieres priorizar?</span>
                  <span class="ayuda">Uno o dos. Toca el cuerpo o elige abajo.</span>
                  <CuerpoTocar elegidos={d.priorizar || []} alTocar={(g) => MUSCULOS.some(([v]) => v === g) && elegirMusculo(g)} />
                  <div class="zonas elegir" role="group" aria-labelledby="bqn-pri">
                    {MUSCULOS.map(([v, t]) => {
                      const xs = d.priorizar || [], si = xs.includes(v);
                      return <button type="button" key={v} aria-pressed={si ? 'true' : 'false'} disabled={!si && xs.length >= MAX_PRIORIDAD} onClick={() => elegirMusculo(v)}>{t}</button>;
                    })}
                    <button type="button" aria-pressed={d.priorizar && !d.priorizar.length ? 'true' : 'false'} onClick={() => { setMusculo(null); set('priorizar')([]); }}>Ninguno en especial</button>
                  </div>
                  <span class="ayuda">El volumen total será parecido al que llevas ahora.</span></div>
                <div class="campo"><span class="etq" id="bqn-qui">¿Hay alguno al que le quitarías trabajo? (si quieres)</span>
                  <div class="zonas elegir" role="group" aria-labelledby="bqn-qui">
                    {MUSCULOS.filter(([v]) => !d.priorizar?.includes(v)).map(([v, t]) => {
                      const si = d.quitar.includes(v);
                      return <button type="button" key={v} aria-pressed={si ? 'true' : 'false'} disabled={!si && d.quitar.length >= MAX_PRIORIDAD} onClick={() => set('quitar')(alternar(d.quitar, v))}>{t}</button>;
                    })}
                  </div></div>
              </>
            )}

            {!enResumen && clave === 'lugar' && (
              <>
                <div class="campo"><span class="etq" id="bqn-lug">¿Dónde vas a entrenar?</span>
                  <div class="bqn-rejilla" role="group" aria-labelledby="bqn-lug">
                    {LUGARES.map(([v, t]) => <Tarjeta key={v} elegida={d.lugar === v} imagen={IMAGEN_LUGAR[v]} icono={ICONO_LUGAR[v]} tamanos="180px" clase="bqn-sitio" alTocar={() => set('lugar')(v)}>{t}</Tarjeta>)}
                  </div></div>
                {(d.lugar === 'gimnasio' || d.lugar === 'gimnasio_basico') && <CualGimnasio gim={gim} alCambiar={setGim} />}
                {d.lugar && !conTodo(d) && (
                  <div class="campo"><span class="etq" id="bqn-mat">¿Qué material tienes a mano?</span>
                    <div class="bqn-rejilla bqn-tres" role="group" aria-labelledby="bqn-mat">
                      {MATERIAL_PERFIL.map(([v, t]) => <Tarjeta key={v} elegida={d.material?.includes(v)} imagen={imagenMaterial(v)} icono={ICONO_MATERIAL[v]} tamanos="72px" clase="bqn-material" alTocar={() => set('material')(alternar(d.material || [], v))}>{t}</Tarjeta>)}
                      <Tarjeta elegida={!!d.material && !d.material.length} icono="cerrar" clase="bqn-material" alTocar={() => set('material')([])}>Nada</Tarjeta>
                    </div></div>
                )}
              </>
            )}

            {!enResumen && clave === 'ejercicios' && <Ejercicios grupos={grupos} suyos={sabe.ahora.suyos} marcas={marcas} marcar={marcar} d={d} sigueTodo={sigueTodo} seguirConTodo={seguirConTodo} hayDeAhora={deAhora.length > 0} />}

            {!enResumen && clave === 'mas' && (
              <>
                <div class="campo"><span class="etq" id="bqn-vol">¿Qué tal el volumen de ahora?</span>
                  {hayLobo('cuest-volumen-bien')
                    ? <div class="bqn-rejilla bqn-tres" role="group" aria-label="El volumen de ahora">{VOLUMEN.map(([v, t]) => <Tarjeta key={v} elegida={d.volumen === v} imagen={`cuest-volumen-${v}`} tamanos="110px" clase="bqn-volumen" alTocar={() => set('volumen')(v)}>{t}</Tarjeta>)}</div>
                    : <Segmentos etiqueta="El volumen de ahora" opciones={VOLUMEN} valor={d.volumen} alCambiar={set('volumen')} />}
                  <span class="ayuda">Las series que haces a la semana, en total.</span></div>
                {salud && <Molestias lesiones={lesiones} setLesiones={setLesiones} />}
                <ConCoach>
                  <Pregunta id="bqn-dep" texto="¿Haces otro deporte? (si quieres)">
                    <input id="bqn-dep" class="entrada" maxLength={LARGO.deporte} value={d.deporte} onInput={(e) => set('deporte')(e.currentTarget.value)} placeholder="Pádel los domingos, corro 2 días…" /></Pregunta>
                  <Pregunta id="bqn-via" texto="¿Algún viaje o semanas complicadas hasta abril? (si quieres)">
                    <input id="bqn-via" class="entrada" maxLength={LARGO.viajes} value={d.viajes} onInput={(e) => set('viajes')(e.currentTarget.value)} placeholder="La segunda semana de febrero, fuera…" /></Pregunta>
                  <Pregunta id="bqn-mas" texto="¿Algo más que quieras contarme? (si quieres)">
                    <textarea id="bqn-mas" class="area" maxLength={LARGO.mas} value={d.mas} onInput={(e) => set('mas')(e.currentTarget.value)} /></Pregunta>
                </ConCoach>
              </>
            )}
          </div>

          <div class="bqn-pie">
            {error && <div class="error" role="alert">{error}</div>}
            {!enResumen && clave === 'ejercicios' && <Bandeja grupos={grupos} marcas={marcas} />}
            <div class="fila">
              {!cambiando && (enResumen ? !d.enviado : paso > 0) && <button type="button" class="btn" disabled={guardando} onClick={() => irAPaso(enResumen ? PASOS.length - 1 : paso - 1)}>Atrás</button>}
              <button key={enResumen ? 'resumen' : `${paso}${cambiando}`} class="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : enResumen ? 'Enviar a tu coach' : cambiando ? 'Guardar' : 'Siguiente'}</button>
            </div>
          </div>
        </div>
      </form>
  );
}

function Molestias({ lesiones, setLesiones }) {
  return (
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
  );
}

// ---------- «Así lo recibe tu coach» ----------
const ICONO_PASO = { dias: 'calendario', objetivo: 'diana', musculos: 'perfil', lugar: 'ubicacion', ejercicios: 'biblioteca', mas: 'mensaje' };
function Resumen({ d, marcas, grupos, molestias, alCambiar }) {
  const quiere = losQueQuiere(grupos, marcas);
  return (
    <ul class="lista bqn-resumen">
      {resumenDe(d, { marcas, grupos, molestias }).map((x) => (
        <li key={x.paso}><button type="button" onClick={() => alCambiar(x.paso)}>
          <span class="bqn-ico"><Icono n={ICONO_PASO[x.paso]} /></span>
          <span class="bqn-resumen-t"><strong>{x.titulo}</strong>{x.lineas.map((l) => <span key={l} class="peq">{l}</span>)}
            {x.paso === 'ejercicios' && quiere.length > 0 && <span class="bqn-minis" aria-hidden="true">{quiere.slice(0, 7).map((e) => <Imagen key={e.id} id={imagenEjercicio(e)} tamanos="40px" />)}</span>}</span>
          <span class="btn-texto">Cambiar</span>
        </button></li>
      ))}
    </ul>
  );
}

// ---------- Enviado ----------
function Enviado({ alCerrar }) {
  const quedan = diasEntre(hoyISO(), BLOQUE.inicio);
  const titulo = useRef(null);
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  return (
      <div class="bqn-portada">
        <Cielo />
        <Lobo a="cuest-enviado" clase="bqn-grande" />
        <BarraDiscos n={PASOS.length} etiqueta="La barra, cargada" />
        <div class="bqn-portada-t">
          <h3 class="bqn-titulo" ref={titulo} tabIndex={-1}>¡Enviado!</h3>
          <p>Tu coach ya tiene tus respuestas. El {EMPIEZA} tendrás tu bloque nuevo en Hoy.</p>
          {quedan > 0 && <p class="bqn-quedan num">{quedan === 1 ? 'Falta 1 día' : `Faltan ${quedan} días`}</p>}
          {hoyISO() <= BLOQUE.cambia && <p class="peq">Puedes cambiarlas hasta el {conDia(BLOQUE.cambia)}.</p>}
          <button type="button" class="btn btn-primario btn-grande" onClick={alCerrar}>Hecho</button>
        </div>
      </div>
  );
}
