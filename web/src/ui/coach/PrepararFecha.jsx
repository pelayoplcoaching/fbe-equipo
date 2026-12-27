// (27/12/2026, encargo de Pelayo) «Preparar una fecha», en el plan del año de cada atleta: una competición de fuerza, un Hyrox o una
// oposición. La app cuenta las fases hacia atrás desde el día (se ven antes de guardar nada), dice qué toca en las dos últimas semanas con
// sus fechas, propone los tres intentos y lleva las marcas de cada prueba. El atleta ve sus fases y la fecha, como siempre; los intentos y
// las marcas le llegan si el coach se los manda por el chat.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Cargando, Segmentos } from '../comunes.jsx';
import { LineaFases } from '../LineaFases.jsx';
import { Imagen } from '../Imagen.jsx';
import { hoyISO, fmtCorta } from '../../logica/fechas.js';
import { errorClave, fechaCorta, masDias, semanasHasta } from '../../logica/plan-anual.js';
import { TIPOS_PRUEBA, NOMBRE_PRUEBA, caminoHasta, fraseCamino, choques, descargaFinal, rangoDias, FUENTES, LEVANTAMIENTOS, intentosDe, avisosIntentos, mensajeIntentos, SEMANAS_MARCA,
  UNIDADES, leerValor, valorTxt, comoVa } from '../../logica/preparar-fecha.js';
import { leerPrueba, guardarPrueba, crearCamino, basicosDe } from '../../datos/api-prueba.js';
import { HojaMandar } from './HojaMandar.jsx';

// (27/12/2026) su ilustración: la de la prueba que elige y la de cada apartado (sin ella, nada)
const FOTO = { fuerza: 'coach-fecha-fuerza', hyrox: 'coach-fecha-hibrida', oposicion: 'coach-fecha-oposicion' };
const Franja = ({ id }) => <Imagen id={id} clase="franja-ilu pq-franja" tamanos="(min-width: 700px) 600px, 92vw" />;
const coma = (x) => String(x).replace('.', ',');
const EJEMPLO = { fuerza: 'el campeonato', hyrox: 'Hyrox Madrid', oposicion: 'las físicas de bomberos' };
const primer = (n) => String(n || '').trim().split(/\s+/)[0];

// ---------------------------------------------------------------- crear el camino
export function HojaPreparar({ atleta, fases = [], clave = null, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const [tipo, setTipo] = useState('fuerza');
  const [elegido, setElegido] = useState(false);
  const [fecha, setFecha] = useState(clave?.fecha && clave.fecha > hoy ? clave.fecha : '');
  const [que, setQue] = useState(clave?.fecha > hoy ? clave.que || '' : '');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const camino = fecha ? caminoHasta(tipo, { fecha, hoy }) : null;
  const ch = camino ? choques(fases, camino.fases) : { acortar: [], quitar: [] };
  async function crear(e) {
    e.preventDefault();
    const err = errorClave({ fecha, que }) || (!camino ? 'La fecha tiene que ser de mañana en adelante.' : null);
    if (err) { setError(err); return; }
    setOcupado(true);
    try {
      await crearCamino(backend, atleta.id, { tipo, fecha, que, camino, fases, prueba: await leerPrueba(backend, atleta.id).catch(() => null) });
      aviso('Camino creado. Cambia fechas y notas a tu gusto.');
      alCerrar(true);
    } catch (x) { setError(x.message); setOcupado(false); }
  }
  return (
    <Hoja titulo="Preparar una fecha" alCerrar={() => alCerrar(false)} ancho={640}>
      <form class="pila" onSubmit={crear} data-preparar-fecha="">
        <Franja id={elegido || fecha ? FOTO[tipo] : 'coach-fecha'} />
        <Segmentos opciones={TIPOS_PRUEBA} valor={tipo} alCambiar={(v) => { if (v) { setTipo(v); setElegido(true); setError(null); } }} etiqueta="Qué prepara" />
        <div class="rejilla-campos">
          <div class="campo"><label for="pq-fecha">Qué día</label><input id="pq-fecha" class="entrada" type="date" required min={masDias(hoy, 1)} value={fecha} onInput={(e) => { setFecha(e.currentTarget.value); setError(null); }} /></div>
          <div class="campo"><label for="pq-que">Qué es (lo ve {primer(atleta.nombre) || 'el atleta'})</label><input id="pq-que" class="entrada" required maxLength={60} placeholder={EJEMPLO[tipo]} value={que} onInput={(e) => setQue(e.currentTarget.value)} /></div>
        </div>
        {camino ? (
          <>
            <p class="peq" role="status">{fraseCamino(camino, tipo)}</p>
            <LineaFases fases={camino.fases} />
            <ol class="plan-fases plan-previa" aria-label="Así quedaría">
              {camino.fases.map((f, i) => <li key={i} class={`plan-fase plan-${f.tipo}`}><strong>{f.nombre}</strong><span class="mini terciario">{f.semanas === 1 ? '1 semana' : `${f.semanas} semanas`}, del {fechaCorta(f.desde)} al {fechaCorta(f.hasta)}</span><span class="mini secundario">{f.nota}</span></li>)}
            </ol>
            {(ch.acortar.length > 0 || ch.quitar.length > 0) && (
              <p class="peq pq-choca"><Icono n="alerta" /> <span>Ya tiene fases en esas fechas. {[ch.acortar.length ? `${ch.acortar.map((x) => x.fase.nombre).join(', ')} acabará el ${fechaCorta(ch.acortar[0].hasta)}` : '', ch.quitar.length ? `${ch.quitar.map((f) => f.nombre).join(', ')} se ${ch.quitar.length === 1 ? 'cambia' : 'cambian'} por estas` : ''].filter(Boolean).join('. ')}.</span></p>
            )}
            <Fuentes tipo={tipo} />
          </>
        ) : <p class="peq secundario">Pon el día y verás el camino antes de guardar nada.</p>}
        {error && <p class="error" role="alert">{error}</p>}
        <button class="btn btn-primario btn-grande" disabled={ocupado}>{ocupado ? 'Creando…' : 'Crear el camino'}</button>
      </form>
    </Hoja>
  );
}
const Fuentes = ({ tipo }) => (
  <details class="qf-como"><summary>De dónde sale</summary>
    <ul class="pq-fuentes">{FUENTES[tipo].map(([t, doi]) => <li key={t} class="mini secundario">{t}{doi && <> <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer">doi {doi}</a></>}</li>)}</ul>
  </details>
);

// ---------------------------------------------------------------- en el plan del año: el botón de la fecha
export function BotonPrueba({ atleta, clave }) {
  const { backend } = useApp();
  const d = useCarga(() => leerPrueba(backend, atleta.id).catch(() => null), [atleta.id, clave?.fecha]);
  const [abierta, setAbierta] = useState(false);
  const p = d.datos;
  if (!p || !clave?.fecha || clave.fecha < hoyISO()) return null;
  const n = semanasHasta(clave.fecha, hoyISO());
  const cerca = n <= 3;
  const falta = p.tipo === 'fuerza' ? !p.lev : !(p.marcas || []).length;
  return (
    <>
      <p class="fila-envolver pq-boton">
        <button type="button" class={`btn btn-peq ${cerca ? 'btn-primario' : ''}`} data-prueba-abrir="" onClick={() => setAbierta(true)}><Icono n="bandera" /> {p.tipo === 'fuerza' ? 'Descarga final e intentos' : 'Descarga final y marcas'}</button>
        {falta && <span class="mini secundario">{p.tipo === 'fuerza' ? 'Intentos sin poner' : 'Marcas sin poner'}</span>}
      </p>
      {abierta && <HojaPrueba atleta={atleta} clave={clave} prueba={p} alCerrar={() => { setAbierta(false); d.recargar(true); }} />}
    </>
  );
}

export function HojaPrueba({ atleta, clave, prueba, alCerrar }) {
  const { backend, aviso } = useApp();
  const [p, setP] = useState(prueba);
  const [mandar, setMandar] = useState(null);   // el texto para el chat
  const hoy = hoyISO();
  // (se guarda solo, al cambiar algo; si no se puede, se dice)
  const guardar = async (x) => { setP(x); try { await guardarPrueba(backend, atleta.id, x); } catch (e) { aviso(e?.message || 'No se ha podido guardar', 'error'); } };
  const pasos = descargaFinal(p.tipo, clave.fecha);
  return (
    <Hoja titulo={clave.que.charAt(0).toUpperCase() + clave.que.slice(1)} alCerrar={alCerrar} ancho={640}>
      <div class="pila pq" data-hoja-prueba={p.tipo}>
        <p class="peq secundario">{NOMBRE_PRUEBA[p.tipo]}, el {fmtCorta(clave.fecha)}. Esto solo lo ves tú.</p>
        <section class="pila-s">
          <Franja id="coach-descarga-final" />
          <h3 class="h-panel">Las dos últimas semanas</h3>
          <ol class="pq-pasos">{pasos.map((x) => <li key={x.titulo} class={x.hasta < hoy ? 'pq-pasado' : x.desde <= hoy ? 'pq-ahora' : ''}><span class="mini num pq-dias">{rangoDias(x)}</span><span class="pila-xs"><strong>{x.titulo}{x.desde <= hoy && hoy <= x.hasta && <span class="chip morado pq-hoy">Ahora</span>}</strong><span class="peq secundario">{x.texto}</span></span></li>)}</ol>
          <p class="mini terciario">La app no cambia sus semanas: esto se lo programas tú.</p>
        </section>
        {p.tipo === 'fuerza' ? <Intentos atleta={atleta} p={p} guardar={guardar} alMandar={(lev) => setMandar(mensajeIntentos(lev, { nombre: atleta.nombre, que: clave.que }))} /> : <Marcas p={p} guardar={guardar} hoy={hoy} />}
        <Fuentes tipo={p.tipo} />
      </div>
      {mandar && <HojaMandar atletaId={atleta.id} titulo={`Mandárselos a ${primer(atleta.nombre)}`} texto={mandar} alCerrar={() => setMandar(null)} />}
    </Hoja>
  );
}

// ---------------------------------------------------------------- los intentos
function Intentos({ atleta, p, guardar, alMandar }) {
  const { api } = useApp();
  const m = useCarga(() => basicosDe(api, atleta.id, hoyISO()).catch(() => ({})), [atleta.id]);
  const lev = p.lev || {};
  if (!m.datos) return <Cargando texto="Mirando sus marcas" />;
  const poner = (k, x) => { const n = { ...lev }; if (x) n[k] = x; else delete n[k]; guardar({ ...p, lev: n }); };
  const hay = LEVANTAMIENTOS.some(([k]) => lev[k]);
  return (
    <section class="pila-s">
      <Franja id="coach-intentos" />
      <h3 class="h-panel">Los tres intentos</h3>
      <p class="peq secundario">Pon el objetivo, que es el tercero: el primero sale al 92 % y el segundo al 96 %, de 2,5 en 2,5 kg. Cambia lo que quieras.</p>
      <Segmentos opciones={[['hombre', 'Categoría masculina'], ['mujer', 'Categoría femenina']]} valor={p.sexo || null} alCambiar={(v) => guardar({ ...p, sexo: v || undefined })} etiqueta="Categoría" />
      {!p.sexo && <p class="mini secundario">Con la categoría puesta, aviso si un salto es grande.</p>}
      {LEVANTAMIENTOS.map(([k, t]) => <Lev key={k} k={k} t={t} x={lev[k]} marca={m.datos[k]} sexo={p.sexo} alPoner={(x) => poner(k, x)} />)}
      {hay && <button type="button" class="btn btn-peq qf-mas" onClick={() => alMandar(lev)}><Icono n="mensaje" /> Mandárselos por el chat</button>}
    </section>
  );
}
function Lev({ k, t, x, marca, sexo, alPoner }) {
  const [txt, setTxt] = useState(x ? coma(x.objetivo) : '');
  const [i, setI] = useState(x ? x.i.map(coma) : ['', '', '']);
  const num = (v) => { const n = Number(String(v).replace(',', '.')); return n > 0 && n < 1000 ? n : null; };
  const desde = (v) => { setTxt(v); const xs = intentosDe(num(v)); if (!xs) { if (!String(v).trim()) { setI(['', '', '']); if (x) alPoner(null); } return; } setI(xs.map(coma)); alPoner({ objetivo: xs[2], i: xs }); };
  const uno = (j, v) => { const n = i.map((y, q) => (q === j ? v : y)); setI(n); const xs = n.map(num); if (xs.every(Boolean)) alPoner({ objetivo: num(txt) || xs[2], i: xs }); };
  const avisos = avisosIntentos(k, i.map(num).map((y) => y || 0), sexo);
  const propuesta = marca ? Math.floor(marca.e1rm / 2.5) * 2.5 : null;
  return (
    <fieldset class="pq-lev"><legend>{t}</legend>
      {marca ? <p class="mini secundario num">1RM estimado: <b>{coma(marca.e1rm)} kg</b>, por {coma(marca.kg)} kg × {marca.reps}{marca.rpe != null ? ` a RPE ${coma(marca.rpe)}` : ''} el {fmtCorta(marca.fecha)} ({marca.ejercicio}).</p>
        : <p class="mini secundario">Sin marca en las {SEMANAS_MARCA} últimas semanas.</p>}
      {propuesta && !txt && <button type="button" class="btn btn-peq qf-mas" onClick={() => desde(coma(propuesta))}>Usar {coma(propuesta)} kg</button>}
      <div class="pq-kilos">
        <label><span class="mini secundario">Objetivo</span><input class="entrada num" inputMode="decimal" value={txt} aria-label={`${t}, objetivo en kilos`} onInput={(e) => desde(e.currentTarget.value)} /></label>
        {['1.º', '2.º', '3.º'].map((n, j) => <label key={n}><span class="mini secundario">{n}</span><input class="entrada num" inputMode="decimal" value={i[j]} aria-label={`${t}, ${n} intento en kilos`} onInput={(e) => uno(j, e.currentTarget.value)} /></label>)}
      </div>
      {avisos.map((a) => <p key={a} class="mini pq-aviso"><Icono n="alerta" /> {a}</p>)}
    </fieldset>
  );
}

// ---------------------------------------------------------------- las marcas de cada prueba
const nuevoId = () => globalThis.crypto?.randomUUID?.().slice(0, 8) || `m${Date.now()}`;
function Marcas({ p, guardar, hoy }) {
  const ms = p.marcas || [];
  const [nueva, setNueva] = useState(!ms.length);
  const cambiar = (id, c) => guardar({ ...p, marcas: ms.map((m) => (m.id === id ? { ...m, ...c } : m)) });
  return (
    <section class="pila-s">
      <Franja id="coach-marcas" />
      <h3 class="h-panel">Sus marcas</h3>
      <p class="peq secundario">{p.tipo === 'oposicion' ? 'Cada prueba, con la marca que pide la convocatoria y la que tiene hoy.' : 'Lo que quieras seguir: el tiempo total, el kilómetro, una estación.'}</p>
      {ms.length > 0 && <ul class="qf-lista">{ms.map((m) => <Marca key={m.id} m={m} hoy={hoy} alCambiar={(c) => cambiar(m.id, c)} alQuitar={() => guardar({ ...p, marcas: ms.filter((x) => x.id !== m.id) })} />)}</ul>}
      {nueva ? <NuevaMarca hoy={hoy} tipo={p.tipo} alPoner={(m) => { guardar({ ...p, marcas: [...ms, m] }); setNueva(false); }} alCerrar={ms.length ? () => setNueva(false) : null} />
        : <button type="button" class="btn btn-peq qf-mas" onClick={() => setNueva(true)}><Icono n="mas" /> Añadir una prueba</button>}
    </section>
  );
}
function Marca({ m, hoy, alCambiar, alQuitar }) {
  const [v, setV] = useState('');
  const [mal, setMal] = useState(false);
  const c = comoVa(m);
  const apuntar = (e) => { e.preventDefault(); const n = leerValor(v, m.unidad); if (n == null) { setMal(true); return; } alCambiar({ registros: [...(m.registros || []).filter((r) => r.f !== hoy), { f: hoy, v: n }] }); setV(''); setMal(false); };
  return (
    <li class="qf-comun pq-marca">
      <div class="pq-cab"><span class="pila-xs"><strong>{m.nombre}</strong><span class="mini secundario num">{[c.hoy ? `${valorTxt(c.hoy.v, m.unidad)} (${fmtCorta(c.hoy.f)})` : '', c.primera ? `empezó en ${valorTxt(c.primera.v, m.unidad)}` : '', m.meta != null ? `necesita ${valorTxt(m.meta, m.unidad)}` : ''].filter(Boolean).join(', ')}</span></span>
        <span class={`chip num ${c.lograda ? 'ok' : c.falta > 0 ? 'aviso' : ''}`}>{c.texto}</span></div>
      <form class="pq-apuntar" onSubmit={apuntar}>
        <input class="entrada num" value={v} placeholder={m.unidad === 'tiempo' ? 'min:seg' : ''} aria-label={`Marca nueva en ${m.nombre}`} aria-invalid={mal ? 'true' : undefined} onInput={(e) => { setV(e.currentTarget.value); setMal(false); }} />
        <button class="btn btn-peq" disabled={!v.trim()}>Apuntar hoy</button>
        <button type="button" class="btn-texto mini" aria-label={`Quitar ${m.nombre}`} onClick={alQuitar}>Quitar</button>
      </form>
      {mal && <p class="error mini" role="alert">{m.unidad === 'tiempo' ? 'Escríbelo como 3:45 o en segundos.' : 'Escribe solo el número.'}</p>}
    </li>
  );
}
function NuevaMarca({ hoy, tipo, alPoner, alCerrar }) {
  const [f, setF] = useState({ nombre: '', unidad: tipo === 'hyrox' ? 'tiempo' : 'reps', hoy: '', meta: '' });
  const [error, setError] = useState(null);
  const cambiar = (k) => (e) => { setF({ ...f, [k]: e.currentTarget.value }); setError(null); };
  const poner = (e) => {
    e.preventDefault();
    if (!f.nombre.trim()) { setError('Ponle un nombre.'); return; }
    const a = f.hoy.trim() ? leerValor(f.hoy, f.unidad) : null, b = f.meta.trim() ? leerValor(f.meta, f.unidad) : null;
    if ((f.hoy.trim() && a == null) || (f.meta.trim() && b == null)) { setError(f.unidad === 'tiempo' ? 'Los tiempos, como 3:45 o en segundos.' : 'En las marcas, solo el número.'); return; }
    alPoner({ id: nuevoId(), nombre: f.nombre.trim(), unidad: f.unidad, meta: b, registros: a == null ? [] : [{ f: hoy, v: a }] });
  };
  return (
    <form class="pila-s pq-nueva" onSubmit={poner}>
      <div class="rejilla-campos">
        <div class="campo"><label for="pm-nombre">Prueba</label><input id="pm-nombre" class="entrada" maxLength={60} placeholder={tipo === 'hyrox' ? 'Tiempo total' : 'Dominadas'} value={f.nombre} onInput={cambiar('nombre')} /></div>
        <div class="campo"><label for="pm-unidad">Se mide en</label><select id="pm-unidad" class="selector" value={f.unidad} onChange={cambiar('unidad')}>{UNIDADES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div class="campo"><label for="pm-hoy">Hoy tiene</label><input id="pm-hoy" class="entrada num" value={f.hoy} placeholder={f.unidad === 'tiempo' ? '3:45' : ''} onInput={cambiar('hoy')} /></div>
        <div class="campo"><label for="pm-meta">Necesita</label><input id="pm-meta" class="entrada num" value={f.meta} placeholder={f.unidad === 'tiempo' ? '3:30' : ''} onInput={cambiar('meta')} /></div>
      </div>
      {error && <p class="error" role="alert">{error}</p>}
      <span class="fila-envolver"><button class="btn btn-peq btn-primario">Añadir</button>{alCerrar && <button type="button" class="btn btn-peq" onClick={alCerrar}>Cancelar</button>}</span>
    </form>
  );
}
