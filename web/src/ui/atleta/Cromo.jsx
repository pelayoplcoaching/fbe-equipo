// (24/12/2026, encargo de Pelayo) «Tu cromo»: la segunda parte del cuestionario del bloque nuevo, que sale por sorpresa al enviarlo
// (y siempre desde Perfil → «Lo tuyo»). Dieciséis preguntas sobre él y sus gustos, una por pantalla y todas opcionales, con el lobo;
// al final, su cromo, que puede compartir. Se guarda al pasar cada una. Lo ve solo su coach; el equipo, lo que él encienda.
// Lógica en logica/cromo.js. Va en el trozo del cuestionario (comparten la pantalla, el lobo y los estilos).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Segmentos, Cargando } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { Interruptor } from '../Interruptor.jsx';
import { perezoso } from '../perezoso.jsx';
import { hoyISO, sumarDias } from '../../logica/fechas.js';
import { TONOS } from '../../logica/trato.js';
import { nombreDePila } from '../../logica/bienvenida.js';
import { PREGUNTAS, MUSICAS, RITMOS, AFICIONES, PLANES, LARGO_CROMO, MAX_MUSICAS, MAX_AFICIONES, contestada, contestadas, estadoCromo, limpiarCromo, nacimientoValido, recetaBy, lineasCromo } from '../../logica/cromo.js';
import { leerCromo, guardarCromo } from '../../datos/api-cromo.js';
import { lanzarConfeti } from '../confeti.js';
import { vibrar } from '../hapticos.js';
import { Pantalla, Cielo, Lobo, Tarjeta, useAnimar, precargar } from './BloquePiezas.jsx';

const HojaCompartir = perezoso(() => import('../Compartir.jsx'), 'HojaCompartir', { mientras: null });
const PISTA = {
  apodo: 'Rafa, Nina, el Doctor…', ciudad: 'Madrid, Mieres, Lisboa…', oficio: 'Enfermera, bombero, opositor…', plato: 'Hamburguesa con queso', plato_con: 'La cebolla caramelizada, la salsa…', no_plato: 'Coliflor, cilantro, pepino…',
  cancion: 'La canción y quién la canta', ejercicio_si: 'Peso muerto, hip thrust…', ejercicio_no: 'Búlgaras, burpees…', porque: 'Por mis hijos. Para llegar bien a los 50. Porque me sienta bien.', secreto: 'Toco la batería, he vivido en Japón, me dan miedo las palomas…', video: 'Una duda, un mito, un ejercicio…',
};
const alternar = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);

// La hoja entera, para abrirlo suelto (Hoy y Perfil)
export function HojaCromo({ alCerrar }) {
  const [sin, setSin] = useState(false);
  return <Pantalla titulo="Tu cromo" alCerrar={alCerrar} sinTitulo={sin}><CuerpoCromo alCerrar={alCerrar} alTitulo={setSin} /></Pantalla>;
}

// puerta: sale primero el lobo asomado (al acabar el cuestionario del bloque). alTitulo(true): esta pantalla no lleva el título arriba
export function CuerpoCromo({ alCerrar, alTitulo, puerta = false }) {
  const { api, backend, atleta } = useApp();
  const c = useCarga(async () => {
    const [d, personal, cuest, miembro] = await Promise.all([leerCromo(backend, atleta.id), api.personal().catch(() => undefined), api.cuestionario(atleta.id).catch(() => null), api.miembroComunidad().catch(() => null)]);
    return { d, personal, nacimiento: cuest?.inicial?.nacimiento || null, equipo: miembro && 'cumple_equipo' in miembro && api.dentroDeComunidad(miembro) ? !!miembro.cumple_equipo : null };
  }, [atleta.id]);
  const [donde, setDonde] = useState(puerta ? 'puerta' : null);   // 'puerta' | 'preguntas' | 'cromo' (null: según lo que haya)
  const ver = donde || (c.datos ? (estadoCromo(c.datos.d) === 'hecho' ? 'cromo' : 'preguntas') : null);
  const [guardado, setGuardado] = useState(null);                 // { d, personal } tras contestar
  useEffect(() => { alTitulo?.(ver === 'puerta' || ver === 'cromo'); }, [ver]);
  useEffect(() => { precargar(['cromo-apodo', 'cromo-cumple']); }, []);
  if (ver === 'puerta') return <Puerta alEntrar={() => { vibrar('hecho'); setDonde('preguntas'); }} alCerrar={alCerrar} />;
  if (!c.datos) return <div class="bqn-cuerpo-pantalla"><div class="bqn-panel"><div class="pila">{c.error ? <div class="error" role="alert">{c.error.message || 'No se ha podido abrir. Comprueba la conexión.'}</div> : <Cargando />}</div></div></div>;
  const x = guardado || c.datos;
  if (ver === 'cromo') return <ElCromo d={x.d} personal={x.personal} alCerrar={alCerrar} alCambiar={() => setDonde('preguntas')} />;
  return <Preguntas {...c.datos} d0={x.d} personal0={x.personal} alAcabar={(n) => { setGuardado(n); setDonde('cromo'); lanzarConfeti({ vibracion: 'celebrar', momento: 'otros' }); }} />;
}

function Puerta({ alEntrar, alCerrar }) {
  const t = useRef(null);
  useEffect(() => { t.current?.focus({ preventScroll: true }); }, []);
  return (
    <div class="bqn-portada" data-paso="puerta">
      <Cielo />
      <Lobo a="cromo-puerta" clase="bqn-grande" />
      <div class="bqn-portada-t">
        <h3 class="bqn-titulo" ref={t} tabIndex={-1}>Psst… ¿tres minutos más?</h3>
        <p>Unas preguntas sobre ti, nada de series ni repeticiones. Al final te llevas tu cromo del equipo.</p>
        <button type="button" class="btn btn-primario btn-grande" onClick={alEntrar}>Venga</button>
        <button type="button" class="btn bqn-claro" onClick={alCerrar}>Otro día</button>
      </div>
    </div>
  );
}

function Preguntas({ d0, personal0, nacimiento, equipo: cumpleEquipo, alAcabar }) {
  const { api, backend, atleta } = useApp();
  const conPersonal = personal0 !== undefined;
  // (sin «Lo tuyo» en la base, sus preguntas no salen)
  const lista = PREGUNTAS.filter((q) => conPersonal || !['apodo', 'tono', 'porque'].includes(q.k));
  const [d, setD] = useState(() => limpiarCromo({ nacimiento, ...(d0 || {}), ...(d0?.nacimiento ? {} : { nacimiento }) }));
  const [p, setP] = useState(() => ({ apodo: personal0?.apodo || '', porque: personal0?.porque || '', tono: personal0?.tono || null }));
  const [cumple, setCumple] = useState(cumpleEquipo);
  const [n, setN] = useState(() => (d0?.acabado ? 0 : Math.min(d0?.paso || 0, lista.length - 1)));
  const [va, setVa] = useState(null);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const suyo = useRef(personal0 || {});          // lo último guardado en «Lo tuyo»
  const cumpleGuardado = useRef(cumpleEquipo);
  const titulo = useRef(null);
  const q = lista[n];
  const enPregunta = useAnimar(va, n);
  const ya = contestada(q, d, p);
  const ultima = n === lista.length - 1;
  const set = (k) => (v) => { setError(null); setD((x) => ({ ...x, [k]: v })); };
  const setMio = (k) => (v) => { setError(null); setP((x) => ({ ...x, [k]: v })); };
  const nombre = (p.apodo || '').trim() || nombreDePila(atleta.nombre);
  useEffect(() => { precargar([lista[n + 1]?.lobo, lista[n + 2]?.lobo, lista[n + 1]?.k === 'ritmo' && 'cromo-trasnocha', !lista[n + 2] && 'cromo-retrato'].filter(Boolean)); }, [n]);
  const irA = (m) => { setVa(m > n ? 'pasoDer' : 'pasoIzq'); setN(m); setError(null); setTimeout(() => { const h = titulo.current; if (!h) return; h.closest('.hoja-dialogo').scrollTop = 0; h.focus({ preventScroll: true }); }, 0); };

  async function siguiente(e) {
    e.preventDefault();
    if (q.k === 'nacimiento' && d.nacimiento && !nacimientoValido(d.nacimiento, hoyISO())) { setError('Revisa la fecha: ese día no puede ser.'); vibrar('no'); return; }
    setGuardando(true); setError(null);
    try {
      // Lo de «Lo tuyo», a su sitio de siempre (solo si cambia)
      const s = suyo.current, quiere = { apodo: p.apodo.trim() || null, porque: p.porque.trim() || null };
      const [, mes, dia] = (d.nacimiento || '').split('-').map(Number);
      if (q.k === 'nacimiento' && dia) Object.assign(quiere, { cumple_mes: mes, cumple_dia: dia });
      if (conPersonal && Object.entries(quiere).some(([k, v]) => (s[k] || null) !== v)) suyo.current = { ...s, ...((await api.guardarPersonal({ ...s, ...quiere })) || {}), ...quiere };
      if (conPersonal && q.k === 'tono' && p.tono && p.tono !== s.tono) { await api.guardarTrato({ tono: p.tono }); suyo.current = { ...suyo.current, tono: p.tono }; }
      if (q.k === 'nacimiento' && cumple !== null && cumple !== cumpleGuardado.current && dia) { await api.ajustesSociales({ cumple }); cumpleGuardado.current = cumple; }
      const limpio = await guardarCromo(backend, atleta.id, { ...d, plato_by: nombre, paso: ultima ? n : n + 1, acabado: ultima ? new Date().toISOString() : d.acabado });
      setD(limpio);
      vibrar(ya ? 'hecho' : 'elegir');
      if (ultima) alAcabar({ d: limpio, personal: suyo.current }); else irA(n + 1);
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }
  const campo = (k, etiqueta, { largo = false, mio = false } = {}) => {
    const v = (mio ? p : d)[k] || '', cambiar = (e) => (mio ? setMio : set)(k)(e.currentTarget.value), props = { id: `cro-${k}`, maxLength: LARGO_CROMO[k], value: v, onInput: cambiar, placeholder: PISTA[k] };
    return <div class="campo">{etiqueta && <label for={props.id}>{etiqueta}</label>}{largo ? <textarea class="area" rows={3} aria-label={etiqueta ? undefined : q.titulo} {...props} /> : <input class="entrada" autocomplete="off" aria-label={etiqueta ? undefined : q.titulo} {...props} />}</div>;
  };
  const chips = (k, opciones, max = 99) => (
    <div class="zonas elegir" role="group" aria-label={q.titulo}>
      {opciones.map(([v, t]) => { const si = d[k].includes(v); return <button type="button" key={v} aria-pressed={si ? 'true' : 'false'} disabled={!si && d[k].length >= max} onClick={() => { vibrar('elegir'); set(k)(alternar(d[k], v)); }}>{t}</button>; })}
    </div>
  );
  const hechas = contestadas(d, p);
  return (
    <form class="bqn-cuerpo-pantalla" onSubmit={siguiente} noValidate data-paso="cromo" data-pregunta={q.k}>
      <div class="bqn-cabeza">
        <Cielo />
        <div class="bqn-sobres" role="img" aria-label={`Pregunta ${n + 1} de ${lista.length}`}>{lista.map((x, i) => <i key={x.k} data-si={hechas[PREGUNTAS.indexOf(x)] ? '' : undefined} data-ahora={i === n ? '' : undefined} />)}</div>
        <div class="bqn-cabeza-t">
          <span class="peq">{q.acto}</span>
          <h3 class="bqn-titulo" ref={titulo} tabIndex={-1}>{q.titulo}</h3>
        </div>
        <Lobo key={q.k} a={q.k === 'ritmo' && d.ritmo === 'trasnocha' ? 'cromo-trasnocha' : q.lobo} si={ya} />
      </div>
      <div class="bqn-panel">
        <div class="bqn-paso pila" key={q.k} ref={enPregunta}>
          {q.k === 'apodo' && campo('apodo', null, { mio: true })}
          {q.k === 'nacimiento' && (
            <>
              <div class="campo"><input id="cro-nac" class="entrada" type="date" aria-label={q.titulo} min="1916-01-01" max={sumarDias(hoyISO(), -365 * 14)} value={d.nacimiento || ''} onInput={(e) => set('nacimiento')(e.currentTarget.value || null)} />
                <span class="ayuda">Ese día te felicitamos.</span></div>
              {cumple !== null && <ul class="lista panel"><Interruptor id="cro-cumple" texto="Que el equipo me felicite" ayuda="Solo ven el día y el mes." valor={cumple} alCambiar={setCumple} /></ul>}
            </>
          )}
          {q.k === 'ciudad' && campo('ciudad')}
          {q.k === 'oficio' && campo('oficio')}
          {q.k === 'plato' && (
            <>
              {campo('plato')}
              {campo('plato_con', '¿Qué no le puede faltar?')}
              {d.plato.trim() && <p class="bqn-receta" aria-live="polite"><span class="bqn-ico"><Icono n="receta" /></span><span><span class="mini">Recetario FBE</span><strong>{recetaBy(d.plato, nombre)}</strong></span></p>}
              <ul class="lista panel"><Interruptor id="cro-firma" texto="Que salga en el recetario con mi nombre" valor={d.plato_firma} desactivado={!d.plato.trim()} alCambiar={set('plato_firma')} /></ul>
            </>
          )}
          {q.k === 'no_plato' && <>{campo('no_plato')}<p class="peq secundario">Si es una alergia, cuéntaselo a tu coach por el chat.</p></>}
          {q.k === 'musica' && <>{chips('musica', MUSICAS, MAX_MUSICAS)}<p class="peq secundario">Hasta tres.</p></>}
          {q.k === 'cancion' && <>{campo('cancion')}<ul class="lista panel"><Interruptor id="cro-lista" texto="Que entre en la lista del equipo" valor={d.cancion_lista} desactivado={!d.cancion.trim()} alCambiar={set('cancion_lista')} /></ul></>}
          {q.k === 'ejercicio' && <>{campo('ejercicio_si', 'Me encanta')}{campo('ejercicio_no', 'Me lo saltaría')}</>}
          {q.k === 'ritmo' && <div class="bqn-rejilla bqn-tres" role="group" aria-label={q.titulo}>{RITMOS.map(([v, t, img]) => <Tarjeta key={v} elegida={d.ritmo === v} imagen={img} icono="reloj" tamanos="110px" clase="bqn-volumen" alTocar={() => set('ritmo')(d.ritmo === v ? null : v)}>{t}</Tarjeta>)}</div>}
          {q.k === 'tono' && <><Segmentos etiqueta={q.titulo} opciones={TONOS.map(([k, t]) => [k, t])} valor={p.tono} alCambiar={(v) => { if (v) setMio('tono')(v); }} /><p class="peq secundario">{(TONOS.find(([k]) => k === p.tono) || [])[2] || 'Puedes cambiarlo cuando quieras en Perfil.'}</p></>}
          {q.k === 'porque' && <>{campo('porque', null, { largo: true, mio: true })}<p class="peq secundario">La app te lo recuerda al volver tras unos días sin entrenar.</p></>}
          {q.k === 'aficiones' && <>{chips('aficiones', AFICIONES, MAX_AFICIONES)}<p class="peq secundario">Hasta cinco.</p></>}
          {q.k === 'secreto' && campo('secreto', null, { largo: true })}
          {q.k === 'equipo' && chips('equipo', PLANES)}
          {q.k === 'video' && campo('video', null, { largo: true })}
          <p class="mini terciario bqn-candado"><Icono n="candado" />{(q.k === 'nacimiento' ? cumple !== null : ['plato', 'cancion'].includes(q.k)) ? 'Lo ve solo tu coach. El equipo, lo que tú enciendas.' : 'Esto lo ve solo tu coach.'}</p>
        </div>
        <div class="bqn-pie">
          {error && <div class="error" role="alert">{error}</div>}
          <div class="fila">
            {n > 0 && <button type="button" class="btn" disabled={guardando} onClick={() => irA(n - 1)}>Atrás</button>}
            <button key={n} class={`btn ${ya || ultima ? 'btn-primario' : ''} bqn-seguir`} disabled={guardando}>{guardando ? 'Guardando…' : ultima ? 'Ver mi cromo' : ya ? 'Siguiente' : 'Saltar'}</button>
          </div>
        </div>
      </div>
    </form>
  );
}

// ---------- El cromo ----------
function ElCromo({ d, personal, alCerrar, alCambiar }) {
  const { atleta } = useApp();
  const [compartir, setCompartir] = useState(false);
  const titulo = useRef(null);
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  const nombre = personal?.apodo || nombreDePila(atleta.nombre), lineas = lineasCromo(d || {});
  return (
    <div class="bqn-portada" data-paso="cromo-hecho">
      <Cielo />
      <h3 class="bqn-titulo" ref={titulo} tabIndex={-1}>¡Aquí está tu cromo!</h3>
      <section class="bqn-cromo" aria-label={`El cromo de ${nombre}`}>
        <div class="bqn-cromo-dentro">
          <div class="bqn-cromo-cab"><span>FBE Equipo</span><span class="num">2027</span></div>
          <Imagen id="cromo-retrato" clase="bqn-cromo-lobo" tamanos="240px" inmediata />
          <strong class="bqn-cromo-nombre">{nombre}</strong>
          {lineas.length > 0 && <ul>{lineas.map(([i, t]) => <li key={i}><Icono n={i} /><span>{t}</span></li>)}</ul>}
        </div>
      </section>
      <div class="bqn-portada-t">
        <button type="button" class="btn btn-primario btn-grande" onClick={alCerrar}>Listo</button>
        <div class="fila">
          <button type="button" class="btn bqn-claro" onClick={() => setCompartir(true)}><Icono n="compartir" />Compartirlo</button>
          <button type="button" class="btn bqn-claro" onClick={alCambiar}>Cambiar</button>
        </div>
      </div>
      {compartir && <HojaCompartir titulo="Tu cromo" datos={{ nombre, fecha: hoyISO() }} tipo="cromo" nota="Solo lleva lo que ves: tu nombre y tus gustos." dibujar={() => import('./CromoDibujo.js').then((m) => m.dibujarCromo({ nombre, lineas }))} nombreArchivo="mi-cromo-fbe.png"
        alt={`El cromo de ${nombre}: ${lineas.map(([, t]) => t).join(', ')}`} alCerrar={() => setCompartir(false)} />}
    </div>
  );
}
