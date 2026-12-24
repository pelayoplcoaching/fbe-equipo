// (23/12/2026, encargo de Pelayo) «Bloques nuevos»: la tarjeta de Atletas y su hoja. La app prepara el bloque de cada uno con lo que
// ha contestado, lo que viene haciendo y las plantillas (logica/bloque-preparar.js); aquí se ve, se cambia de plantilla, se abre en
// el editor o se publica. Nada se guarda hasta que el coach lo abre en el editor (borrador) o lo publica. Solo la app del coach.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Cargando, Segmentos, useUnaVez } from '../comunes.jsx';
import { hoyISO, sumarDias, desdeISO, fmtCorta } from '../../logica/fechas.js';
import { BLOQUE, OBJETIVOS_NOMBRE, VOLUMEN } from '../../logica/bloque-nuevo.js';
import { prepararBloque, textoRpe } from '../../logica/bloque-preparar.js';
import { NOMBRE_GRUPO } from '../../logica/calculos.js';
import { nombre as nombreDe, LUGARES, MATERIAL } from '../../logica/cuestionario.js';
import DE_SIEMPRE from '../../datos/biblioteca-generica.json';
import { HojaCromos } from './Cromos.jsx';
import { leerParaPreparar, cuentaBloques, guardarBorrador, publicarBloque, activarLosQueEmpiezan } from '../../datos/api-bloque-preparar.js';

const EMPIEZA = `${desdeISO(BLOQUE.inicio).getDate()} de enero`;
const SALE = sumarDias(BLOQUE.abre, -4), DEJA = sumarDias(BLOQUE.inicio, 7);
const COMUNES = DE_SIEMPRE.map((e) => e.nombre);
const primer = (n) => String(n || '').trim().split(/\s+/)[0];
const cosas = (n) => `${n} ${n === 1 ? 'cosa' : 'cosas'} que mirar`;

export function TarjetaBloques({ alActivar }) {
  const { api, backend, aviso } = useApp();
  const demo = backend.modo === 'demo';
  const hoy = hoyISO();
  const sale = demo ? new URLSearchParams(location.search).has('bloque') : hoy >= SALE && hoy <= DEJA;
  const [abierta, setAbierta] = useState(false);
  const [cromo, setCromo] = useState(false);
  const c = useCarga(() => (sale ? cuentaBloques(backend) : Promise.resolve(null)).catch(() => null), [sale], { recuerdo: 'bloques-nuevos-cuenta' });
  // El lunes que empiezan, los publicados pasan a ser el bloque activo de cada uno (la primera vez que el coach abre la app)
  useEffect(() => {
    activarLosQueEmpiezan(api, backend, hoy).then((n) => { if (!n) return; alActivar?.(); aviso(n === 1 ? 'Hoy empieza un bloque nuevo: ya es el activo' : `Hoy empiezan ${n} bloques nuevos: ya son los activos`); }).catch(() => {});
  }, []);
  if (!sale || !c.datos?.total) return null;
  const { total, contestan, borradores, publicados, cromos } = c.datos;
  return (
    <>
      <section class="panel panel-pad bqc-tarjeta" aria-labelledby="bqc-t">
        <Icono n="plantillas" />
        <div class="pila-xs">
          <h2 id="bqc-t" class="h-panel">Bloques del {EMPIEZA}</h2>
          <span class="peq secundario">{[`${contestan} de ${total} han contestado`, borradores ? `${borradores} en borrador` : '', `${publicados} ${publicados === 1 ? 'publicado' : 'publicados'}`].filter(Boolean).join(' · ')}</span>
        </div>
        <button type="button" class="btn btn-peq btn-primario" onClick={() => setAbierta(true)}>Verlos</button>
        {cromos > 0 && <button type="button" class="btn-texto bqc-cromos" onClick={() => setCromo(true)}>{cromos === 1 ? 'Un atleta te cuenta cosas suyas' : `${cromos} atletas te cuentan cosas suyas`}</button>}
      </section>
      {cromo && <HojaCromos alCerrar={() => setCromo(false)} />}
      {abierta && <HojaBloques alCerrar={() => { setAbierta(false); c.recargar(true); }} />}
    </>
  );
}

const FILTROS = [['todos', 'Todos'], ['contestan', 'Han contestado'], ['faltan', 'Faltan'], ['mirar', 'Con algo que mirar'], ['publicados', 'Publicados']];
const ESTADO = { falta: ['Sin contestar', 'aviso'], listo: ['Contestado', ''], borrador: ['Borrador', 'morado'], publicado: ['Publicado', 'ok'] };
const estadoDe = (a) => (a.nuevo?.publicado ? 'publicado' : a.nuevo ? 'borrador' : a.respuestas?.enviado ? 'listo' : 'falta');

function HojaBloques({ alCerrar }) {
  const { api, backend, aviso } = useApp();
  const t = useCarga(() => leerParaPreparar(api, backend, hoyISO()), []);
  const [hechos, setHechos] = useState({});      // id → bloque preparado (null: no ha podido)
  const [modos, setModos] = useState({});        // id → lo que ha cambiado el coach (la plantilla, los accesorios)
  const [ver, setVer] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [confirmar, setConfirmar] = useState(false);
  const [avance, setAvance] = useState(null);    // { n, de } mientras publica varios
  const vivo = useRef(true);
  useEffect(() => () => { vivo.current = false; }, []);
  const [guardados, setGuardados] = useState({}); // id → { id, nombre, publicado } de lo guardado desde aquí
  const datos = t.datos;
  // modo: { elegida: la plantilla que ha escogido el coach, mantener: sin cambiarle los accesorios }
  const preparar = (a, modo = {}) => { try { return prepararBloque({ ...a, ejercicios: datos.ejercicios, usados: datos.usados, comunes: COMUNES, plantillas: datos.plantillas, ...modo }); } catch { return null; } };
  // De uno en uno, dejando respirar a la pantalla entre medias
  useEffect(() => {
    if (!datos) return undefined;
    let sigue = true;
    (async () => {
      for (const a of datos.atletas) {
        if (!sigue || !vivo.current) return;
        if (a.nuevo?.publicado) continue;
        const r = preparar(a, modos[a.id]);
        if (sigue && vivo.current) setHechos((x) => ({ ...x, [a.id]: r }));
        await new Promise((ok) => { setTimeout(ok, 0); });
      }
    })();
    return () => { sigue = false; };
  }, [datos]);
  if (!datos) return <Hoja titulo={`Bloques del ${EMPIEZA}`} alCerrar={alCerrar}>{t.error ? <div class="error" role="alert">{t.error.message}</div> : <Cargando texto="Leyendo lo de cada uno" />}</Hoja>;
  const atletas = datos.atletas.map((a) => (guardados[a.id] ? { ...a, nuevo: guardados[a.id] } : a));
  const avisosDe = (a) => (hechos[a.id]?.avisos || []).length;
  const pasa = { todos: () => true, contestan: (a) => !!a.respuestas?.enviado, faltan: (a) => !a.respuestas?.enviado, mirar: (a) => !a.nuevo?.publicado && avisosDe(a) > 0, publicados: (a) => a.nuevo?.publicado };
  const lista = atletas.filter(pasa[filtro]);
  const paraPublicar = atletas.filter((a) => !a.nuevo?.publicado && (a.nuevo || (a.respuestas?.enviado && hechos[a.id])));
  const poner = (id, nuevo) => setGuardados((x) => ({ ...x, [id]: nuevo }));
  // Guarda (si aún no está guardado) y publica: un borrador que el coach haya tocado se publica tal como está
  const publicar = async (a) => {
    let nuevo = a.nuevo;
    if (!nuevo) { const x = await guardarBorrador(api, backend, a, hechos[a.id]); nuevo = { id: x.id, nombre: x.nombre, publicado: false }; poner(a.id, nuevo); }
    await publicarBloque(api, backend, nuevo.id);
    poner(a.id, { ...nuevo, publicado: true });
  };
  async function publicarVarios() {
    setConfirmar(false);
    const xs = paraPublicar, mal = [];
    for (const [i, a] of xs.entries()) {
      setAvance({ n: i + 1, de: xs.length });
      try { await publicar(a); } catch (e) { mal.push(`${a.nombre}: ${e.message}`); }
    }
    setAvance(null);
    if (mal.length) aviso(`${xs.length - mal.length} publicados. No se ha podido con ${mal.join('; ')}`, 'error'); else aviso(`${xs.length} ${xs.length === 1 ? 'bloque publicado' : 'bloques publicados'}`);
  }
  const abierto = ver ? atletas.find((a) => a.id === ver) : null;
  const siguiente = abierto ? lista[(lista.findIndex((a) => a.id === ver) + 1) % Math.max(1, lista.length)] : null;
  const cuantos = Object.keys(hechos).length, porHacer = atletas.filter((a) => !a.nuevo?.publicado).length;
  return (
    <Hoja titulo={abierto ? abierto.nombre : `Bloques del ${EMPIEZA}`} alCerrar={abierto ? () => setVer(null) : alCerrar} ancho={860}>
      {abierto ? (
        <Detalle key={abierto.id} a={abierto} r={hechos[abierto.id]} datos={datos} publicar={publicar}
          alCambiar={(x) => { const m = { ...modos[abierto.id], ...x }; setModos((y) => ({ ...y, [abierto.id]: m })); setHechos((y) => ({ ...y, [abierto.id]: preparar(abierto, m) })); }}
          alGuardar={(n) => poner(abierto.id, n)} alVolver={() => setVer(null)} siguiente={siguiente && siguiente.id !== abierto.id ? () => setVer(siguiente.id) : null} />
      ) : (
        <div class="pila">
          <p class="peq secundario">La app prepara cada bloque con lo que ha contestado, lo que viene haciendo y tus plantillas. Nadie ve nada hasta que lo publiques; y publicado, cada uno sigue con su bloque de ahora hasta el lunes {EMPIEZA}.</p>
          <div class="selector-chips" role="group" aria-label="Filtrar">{FILTROS.map(([k, n]) => <button key={k} type="button" aria-pressed={filtro === k ? 'true' : 'false'} onClick={() => setFiltro(k)}>{n} ({atletas.filter(pasa[k]).length})</button>)}</div>
          {cuantos < porHacer && <p class="mini secundario" role="status">Preparando {cuantos} de {porHacer}…</p>}
          <ul class="lista bqc-lista">
            {lista.map((a) => {
              const r = hechos[a.id], [txt, tono] = ESTADO[estadoDe(a)], n = avisosDe(a);
              return (
                <li key={a.id}>
                  <button type="button" class="bqc-fila" onClick={() => setVer(a.id)} data-bloque-de={a.id}>
                    <span class="pila-xs">
                      <span class="fila-envolver"><strong>{a.nombre}</strong><span class={`chip ${tono}`}>{txt}</span></span>
                      <span class="mini secundario">{a.nuevo ? a.nuevo.nombre : r ? `${r.plantilla.nombre} · ${r.total.antes} → ${r.total.despues} series` : r === null ? 'No se ha podido preparar: hazlo a mano en su ficha' : 'Preparando…'}</span>
                    </span>
                    {!a.nuevo && n > 0 && <span class="chip aviso">{cosas(n)}</span>}
                    <Icono n="derecha" />
                  </button>
                </li>
              );
            })}
            {!lista.length && <li class="peq secundario">Nadie en esta lista.</li>}
          </ul>
          {avance ? <p class="peq" role="status">Publicando {avance.n} de {avance.de}…</p>
            : confirmar ? (
              <div class="panel panel-pad pila-s" role="group" aria-label="Confirmar">
                <strong>¿Publicar {paraPublicar.length === 1 ? 'este bloque' : `estos ${paraPublicar.length} bloques`}?</strong>
                <span class="peq secundario">{paraPublicar.map((a) => a.nombre).join(', ')}. Les llega un aviso de que ya lo tienen.</span>
                <div class="fila-envolver"><button type="button" class="btn btn-primario" onClick={publicarVarios}><Icono n="enviar" /> Publicar</button><button type="button" class="btn" onClick={() => setConfirmar(false)}>Aún no</button></div>
              </div>
            ) : <button type="button" class="btn btn-primario btn-grande" disabled={!paraPublicar.length || cuantos < porHacer} onClick={() => setConfirmar(true)}><Icono n="enviar" /> Publicar los que han contestado ({paraPublicar.length})</button>}
        </div>
      )}
    </Hoja>
  );
}

const Dato = ({ k, children }) => (children ? <><dt>{k}</dt><dd>{children}</dd></> : null);

function Detalle({ a, r, datos, publicar, alCambiar, alGuardar, alVolver, siguiente }) {
  const { api, backend, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const E = datos.ejercicios, d = a.respuestas?.enviado ? a.respuestas : null;
  const suyos = useMemo(() => new Set(a.semanas.flatMap((w) => w.sesiones.flatMap((s) => s.pautas.map((p) => p.ejercicio_id)))), [a]);
  const dias = r?.dias;
  const opciones = useMemo(() => {
    const xs = [...datos.plantillas].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es', { numeric: true }));
    return [['Las que mejor le van', [r?.plantilla, ...(r?.otras || [])].filter((x) => x?.id && x.id !== 'suya')], ['Todas', xs]];
  }, [datos, r]);
  const editar = () => una(async () => {
    try {
      let id = a.nuevo?.id;
      if (!id) { const x = await guardarBorrador(api, backend, a, r); id = x.id; alGuardar({ id, nombre: x.nombre, publicado: false }); }
      try { sessionStorage.setItem('fbe-ver-bloque', id); } catch { /* sin almacenamiento: se elige a mano */ }
      window.dispatchEvent(new CustomEvent('fbe-abrir-atleta', { detail: { atletaId: a.id, pestana: 'programa' } }));
    } catch (e) { aviso(e.message, 'error'); }
  });
  const lanzar = () => una(async () => { try { await publicar(a); aviso(`Publicado: ${primer(a.nombre)} lo empieza el lunes`); (siguiente || alVolver)(); } catch (e) { aviso(e.message, 'error'); } });
  const conPublicar = !a.nuevo?.publicado && (a.nuevo || r);
  return (
    <div class="pila bqc-detalle">
      <div class="separa">
        <button type="button" class="btn-texto" onClick={alVolver}><Icono n="atras" /> Todos</button>
        {siguiente && <button type="button" class="btn-texto" onClick={siguiente}>Siguiente <Icono n="derecha" /></button>}
      </div>
      {a.nuevo ? (
        <p class="nota"><Icono n={a.nuevo.publicado ? 'hecho' : 'editar'} /><span>{a.nuevo.publicado ? `«${a.nuevo.nombre}» está publicado. Lo empieza el lunes ${EMPIEZA}; para cambiarlo, ábrelo en el editor.` : `«${a.nuevo.nombre}» está guardado en borrador. Se publicará tal como lo dejes en el editor.`}</span></p>
      ) : !r ? <p class="nota aviso"><Icono n="alerta" /><span>Con lo que hay no se puede preparar solo: hazlo a mano en su ficha.</span></p> : (
        <>
          <div class="campo"><label for="bqc-pl">Plantilla</label>
            <select id="bqc-pl" class="entrada" value={r.plantilla.id} onChange={(e) => alCambiar({ elegida: e.currentTarget.value })}>
              {(r.plantilla.id === 'suya' || a.semanas.length > 0) && <option value="suya">Su bloque de ahora</option>}
              {opciones.map(([t, xs]) => <optgroup key={t} label={t}>{xs.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</optgroup>)}
            </select>
            <ul class="mini secundario bqc-porque">{r.porque.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          {a.semanas.length > 0 && (
            <div class="campo"><span class="etq">Accesorios</span>
              <Segmentos etiqueta="Accesorios" opciones={[['mitad', 'Cambiar la mitad'], ['igual', 'Dejar los suyos']]} valor={r.mantener ? 'igual' : 'mitad'} alCambiar={(v) => v && alCambiar({ mantener: v === 'igual' })} />
              <span class="ayuda">Los básicos que ya hace se quedan siempre, y lo que pide, también.</span></div>
          )}
          {r.avisos.length > 0 && <div class="panel panel-pad pila-xs bqc-avisos"><strong><Icono n="alerta" /> Conviene mirar</strong><ul class="peq">{r.avisos.map((x) => <li key={x.texto}>{x.texto}</li>)}</ul></div>}
          <section class="pila-s" aria-label="Primera semana">
            <h3 class="h-panel">Primera semana</h3>
            <div class="bqc-dias">
              {r.sesiones.map((s) => (
                <div key={s.nombre} class="panel panel-pad pila-s">
                  <div class="separa"><strong>{s.nombre}</strong><span class="mini secundario num">{s.series} series · unos {s.minutos} min</span></div>
                  <ol class="bqc-ejs">
                    {s.pautas.map((p) => (
                      <li key={p.ejercicio_id}>
                        <span>{p.superserie ? <span class="bqc-letra">{p.superserie}</span> : null}{E[p.ejercicio_id]?.nombre}{a.marcas[p.ejercicio_id] === 'q' ? <span class="chip morado bqc-marca">Lo pide</span> : !suyos.has(p.ejercicio_id) ? <span class="chip bqc-marca">Nuevo</span> : null}</span>
                        <span class="mini secundario num">{p.series} × {p.reps_min === p.reps_max ? p.reps_min : `${p.reps_min}-${p.reps_max}`}{p.rpe_objetivo ? ` · RPE ${textoRpe(p.rpe_objetivo)}` : ''}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            {r.sueltas?.length > 0 && <p class="mini secundario">Y sigue con: {r.sueltas.map((s) => s.nombre).join(', ')}.</p>}
          </section>
          <section class="pila-s" aria-label="Series por músculo">
            <h3 class="h-panel">Series por semana</h3>
            <table class="bqc-tabla"><thead><tr><th scope="col">Músculo</th><th scope="col">Ahora</th><th scope="col">Bloque nuevo</th></tr></thead>
              <tbody>{r.volumen.map((v) => <tr key={v.grupo} data-cambia={v.antes !== v.despues ? '' : undefined}><th scope="row">{v.nombre}</th><td class="num">{v.antes}</td><td class="num">{v.despues}</td></tr>)}</tbody>
              <tfoot><tr><th scope="row">Total</th><td class="num">{r.total.antes}</td><td class="num">{r.total.despues}</td></tr></tfoot></table>
            <p class="mini secundario">Cada serie cuenta en el músculo principal de su ejercicio. «Ahora» es la media de {r.semanasContadas === 1 ? 'su última semana normal' : `sus ${r.semanasContadas} últimas semanas normales`}.</p>
          </section>
        </>
      )}
      <section class="pila-s" aria-label="Lo que ha contestado">
        <h3 class="h-panel">Lo que ha contestado</h3>
        {!d ? <p class="peq secundario">Aún nada.</p> : (
          <dl class="resumen-cuestionario">
            <Dato k="Días">{d.dias} por semana, de {d.minutos} minutos{d.cuales.length ? ` (${d.cuales.join(', ')})` : ''}</Dato>
            <Dato k="Objetivo">{d.objetivos.map((x) => OBJETIVOS_NOMBRE[x]).join(', ')}{d.detalle ? `. «${d.detalle}»` : ''}</Dato>
            <Dato k="Quiere priorizar">{d.priorizar?.length ? d.priorizar.map((g) => NOMBRE_GRUPO[g]).join(' y ') : 'Ninguno en especial'}</Dato>
            <Dato k="Le quitaría trabajo a">{d.quitar.map((g) => NOMBRE_GRUPO[g]).join(' y ')}</Dato>
            <Dato k="Entrena en">{nombreDe(LUGARES, d.lugar)}{d.material?.length ? `: ${d.material.map((m) => nombreDe(MATERIAL, m)).join(', ').toLocaleLowerCase('es')}` : ''}</Dato>
            <Dato k="Su gimnasio">{a.gimnasio ? <>{[a.gimnasio.nombre, a.gimnasio.ciudad].filter(Boolean).join(', ')}{a.gimnasio.hay ? '' : '. Aún no ha marcado qué hay'}</> : null}</Dato>
            <Dato k="El volumen de ahora">{nombreDe(VOLUMEN, d.volumen)}</Dato>
            <Dato k="Una fecha">{d.fecha || d.fecha_que ? [d.fecha_que, d.fecha ? fmtCorta(d.fecha) : ''].filter(Boolean).join(', ') : null}</Dato>
            <Dato k="Otro deporte">{d.deporte}</Dato>
            <Dato k="Viajes">{d.viajes}</Dato>
            <Dato k="Algo más">{d.mas}</Dato>
          </dl>
        )}
      </section>
      <div class="fila-envolver hoja-pie-fijo">
        {conPublicar && <button type="button" class="btn btn-primario" disabled={ocupado} onClick={lanzar}><Icono n="enviar" /> Publicar</button>}
        {(a.nuevo || r) && <button type="button" class="btn" disabled={ocupado} onClick={editar}><Icono n="editar" /> Abrir en el editor</button>}
      </div>
      {dias && !a.nuevo ? <p class="mini terciario">Al publicarlo o abrirlo en el editor se crean sus {BLOQUE.semanas} semanas: la primera, con esto; las demás, vacías para programarlas con el motor.</p> : null}
    </div>
  );
}
