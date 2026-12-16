// (1.0.5, punto 9; migración 136) La carrera para quien va por su cuenta (FBE Esencial): preparar su plan de 5 o 10 km (2
// días a la semana, con las reglas del asistente del coach), su salida de esta semana con el semáforo y apuntarla, y dejar
// el plan. Y, en FBE Equipo, pedirle a Pelayo un plan. Fuera del arranque: se carga al abrir cada cosa. Apagado hasta
// después del lanzamiento (ver logica/carrera-esencial.js).
import { useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Segmentos, Icono, IcoIos, Hoja, Siluetas, ErrorCaja, FilaIos } from '../comunes.jsx';
import { Macrociclo } from '../CarreraComun.jsx';
import { DetalleCarreraSesion, leerSemaforo, olvidarSemaforo } from './Carrera.jsx';
import { fmtConDia, fmtCorta, hoyISO, lunesDe, sumarDias } from '../../logica/fechas.js';
import { num } from '../../logica/calculos.js';
import { textoCardio } from '../../logica/cardio.js';
import { resultadoCribado } from '../../logica/cuestionario.js';
import { textoSemanaPlan } from '../../logica/carrera-plan.js';
import {
  planEsencial, paraGuardar, fechaPorDefecto, loQueCorre, saludParaCorrer, salidaQueToca, tituloSalida, cuandoSalida, limpiarSalida,
  limpiarPeticion, textoPeticion, peticionQueEnsenar, diasValidos, DISTANCIAS_ESENCIAL, NIVELES_ESENCIAL, NIVELES_PETICION, NOMBRE_DIA,
  DIAS_DE_SERIE, PEDIR_CARRERA, CLAVE_CARRERA_ESENCIAL, TEXTOS_CARRERA as T,
} from '../../logica/carrera-esencial.js';
import * as CE from '../../datos/api-carrera-esencial.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { conCarrera } from '../../logica/carrera.js';
import { conEntrenamiento } from '../../logica/nivel.js';

const v = (x) => (x == null ? '' : String(x).replace('.', ','));
const leer = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return String(x ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
const DIA_CORTO = { 1: 'L', 2: 'M', 3: 'X', 4: 'J', 5: 'V', 6: 'S', 7: 'D' };
// Los avisos del asistente (escritos para el coach), dichos a él
const PARA_TI = [
  ['Corre menos de 2 km por cada día que puede correr', 'Corres menos de 2 km por cada día que puedes correr'],
  ['Si viene de no correr, márcalo como «Empieza».', 'Si no corres nada, elige «Empiezo».'],
  ['Sin km apuntados las últimas semanas', 'Sin kilómetros las últimas semanas'],
  ['hasta entonces, que siga con lo que hace.', 'hasta entonces, sigue con lo que haces.'],
  ['y conviene un objetivo prudente', 'y conviene ir sin prisa'],
];
const paraTi = (t) => PARA_TI.reduce((x, [a, b]) => x.replace(a, b), String(t || ''));

// En la demo, con «?previa=1», se ve lo apagado (para que Pelayo lo revise en su sitio)
const usePrevia = () => { const { modo } = useApp(); try { return modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { return false; } };

// ---------------------------------------------------------------- la fila de Perfil (sin plan de carrera)
// FBE Esencial: «Prepara un 5 o un 10 km» (con 'carrera_esencial' encendida); FBE Equipo: «Pedir un plan de carrera» (con
// PEDIR_CARRERA)
export function FilaCarrera() {
  const { atleta } = useApp();
  const previa = usePrevia();
  const [abierta, setAbierta] = useState(false);
  const suyo = esPorSuCuenta(atleta);
  if (!atleta || conCarrera(atleta) || !conEntrenamiento(atleta)) return null;
  if (suyo ? !encendido(CLAVE_CARRERA_ESENCIAL, previa) : !(PEDIR_CARRERA || previa)) return null;
  const [titulo, detalle] = suyo ? T.filaEsencial : T.filaEquipo;
  return (
    <>
      <FilaIos icono="pasos" titulo={titulo} detalle={detalle} alTocar={() => setAbierta(true)} />
      {abierta && (suyo ? <PrepararCarrera alCerrar={() => setAbierta(false)} /> : <PedirCarrera alCerrar={() => setAbierta(false)} />)}
    </>
  );
}

// ---------------------------------------------------------------- FBE Esencial: preparar su plan
export function PrepararCarrera({ alCerrar }) {
  const { api, backend, aviso, atleta, releerAtleta } = useApp();
  const hoy = hoyISO();
  const base = useCarga(async () => {
    const [c136, cuest, carrera] = await Promise.all([CE.con136(backend), api.cuestionario(atleta.id).catch(() => null), api.carrera(atleta.id).catch(() => null)]);
    return { c136, cuest, hechas: carrera?.hechas || [] };
  }, [atleta.id]);
  return (
    <Hoja titulo={T.tituloEsencial} alCerrar={() => alCerrar(false)} clase="hoja-preparar-carrera">
      {base.error ? <ErrorCaja error={base.error} reintentar={base.recargar} /> : !base.datos ? <Siluetas forma="tarjetas" n={2} texto="Preparando" />
        : <FormPreparar d={base.datos} hoy={hoy} atleta={atleta} alHecho={async () => { aviso(T.hecho); await releerAtleta?.(); alCerrar(true); }} api={api} backend={backend} />}
    </Hoja>
  );
}

function FormPreparar({ d, hoy, atleta, alHecho, backend }) {
  const corre = useMemo(() => loQueCorre(d.hechas, hoy), []);
  const c = d.cuest;
  const salud = saludParaCorrer({ resultado: c ? resultadoCribado({ activo: c.activo, enfermedad: c.enfermedad, sintomas: c.sintomas || [] }) : null, vistoBueno: atleta.visto_bueno_en || null });
  const [f, setF] = useState(() => ({ km: 10, fecha: '', propia: false, kmAhora: corre ? v(corre.kmAhora) : '', larga: corre?.largaAhora ? v(corre.largaAhora) : '',
    nivel: corre?.nivel || 'empieza', prudente: false, dias: [...DIAS_DE_SERIE] }));
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const datos = { km: f.km, kmAhora: leer(f.kmAhora) ?? 0, largaAhora: leer(f.larga), nivel: f.nivel, prudente: f.prudente, sinZ5: salud.sinZ5, dias: f.dias, hoy };
  const clave = JSON.stringify([datos, f.propia ? f.fecha : null]);
  const { plan, propuesta } = useMemo(() => {
    const prop = fechaPorDefecto(datos);
    return { propuesta: prop, plan: planEsencial({ ...datos, fecha: f.propia && f.fecha ? f.fecha : prop }) };
  }, [clave]);
  const ok = plan && !plan.error;
  const viable = ok && plan.viable?.ok;
  const marcarDia = (d0) => {
    const ya = f.dias.includes(d0);
    const nuevos = ya ? f.dias.filter((x) => x !== d0) : [...f.dias, d0].slice(-2);
    setF({ ...f, dias: nuevos });
  };
  const dosDias = diasValidos(f.dias).join() === [...new Set(f.dias)].sort((a, b) => a - b).join();
  const empezar = () => una(async () => {
    try {
      await CE.empezarPlan(backend, paraGuardar(plan, { prudente: f.prudente }));
      setError(null);
      await alHecho();
    } catch (e) { setError(e.message); }
  });
  if (d.c136 === false) return <p class="peq secundario">Aún no se puede preparar desde aquí: falta poner al día la app por dentro.</p>;
  if (!salud.puede) return <div class="pila-s"><p class="peq aviso-texto" role="status"><Icono n="alerta" /> {salud.texto}</p></div>;
  return (
    <div class="pila prep-carrera">
      {error && <div class="error" role="alert">{error}</div>}
      <p class="peq secundario">{T.introEsencial}</p>
      <div class="campo"><span class="etq">Tu carrera</span>
        <Segmentos etiqueta="La distancia" valor={f.km} opciones={DISTANCIAS_ESENCIAL} alCambiar={(x) => x && setF({ ...f, km: x })} /></div>
      <label class="campo"><span class="etq">El día de tu carrera</span>
        <input class="entrada" type="date" min={sumarDias(hoy, 7)} value={f.propia && f.fecha ? f.fecha : propuesta || ''} onInput={(e) => setF({ ...f, fecha: e.currentTarget.value, propia: !!e.currentTarget.value })} />
        <span class="ayuda">{f.propia ? <>Tu fecha. <button type="button" class="enlace" onClick={() => setF({ ...f, fecha: '', propia: false })}>Usar la que propone la app</button></> : 'Si no tienes una apuntada, la app te propone la primera a la que llegas bien.'}</span></label>
      <div class="rejilla-campos">
        <label class="campo"><span class="etq">Km que corres a la semana</span><input class="entrada num" inputMode="decimal" placeholder="0" value={f.kmAhora} onInput={(e) => setF({ ...f, kmAhora: e.currentTarget.value })} /></label>
        <label class="campo"><span class="etq">Tu salida más larga del último mes (km)</span><input class="entrada num" inputMode="decimal" placeholder="0" value={f.larga} onInput={(e) => setF({ ...f, larga: e.currentTarget.value })} /></label>
      </div>
      {corre && <span class="ayuda">Lo que has apuntado las 4 últimas semanas: {num(corre.kmAhora, corre.kmAhora % 1 ? 1 : 0)} km de media.</span>}
      <div class="campo"><span class="etq">Cómo vas corriendo</span>
        <Segmentos etiqueta="Cómo vas corriendo" valor={f.nivel} opciones={NIVELES_ESENCIAL.map(([k, t]) => [k, t])} alCambiar={(x) => x && setF({ ...f, nivel: x })} />
        <span class="ayuda">{(NIVELES_ESENCIAL.find(([k]) => k === f.nivel) || [])[2]}</span></div>
      <label class="campo campo-check"><input type="checkbox" checked={f.prudente} onChange={(e) => setF({ ...f, prudente: e.currentTarget.checked })} />
        <span class="peq">Tengo más de 60 años o vuelvo de una lesión <span class="mini terciario">(un plan más prudente: más semanas y una más suave cada tres)</span></span></label>
      <div class="campo"><span class="etq">Tus dos días de correr</span>
        <div class="segmentos prep-dias" role="group" aria-label="Tus dos días de correr">
          {[1, 2, 3, 4, 5, 6, 7].map((d0) => <button key={d0} type="button" aria-pressed={f.dias.includes(d0) ? 'true' : 'false'} aria-label={NOMBRE_DIA[d0]} onClick={() => marcarDia(d0)}>{DIA_CORTO[d0]}</button>)}
        </div>
        <span class="ayuda">{dosDias ? `${NOMBRE_DIA[f.dias[0]]} y ${NOMBRE_DIA[f.dias[1]].toLowerCase()}: si puedes, con un día sin correr entre medias.` : 'Elige dos.'}</span></div>
      <section class="panel-sub pila-s prep-res" aria-live="polite" aria-label="Tu plan">
        {!ok ? <p class="peq secundario">{plan?.error || 'Elige tu carrera.'}</p> : <>
          <p class="peq"><strong>{plan.semanas.length} semanas</strong>, del {fmtCorta(plan.semanas[0].lunes)} a tu carrera ({fmtConDia(plan.fecha)}).</p>
          <Macrociclo perfil={{ plan_inicio: plan.semanas[0].lunes, fases: plan.fases }} hoy={hoy} />
          {!viable && plan.viable && <div class="pila-xs" role="alert"><strong class="peq"><Icono n="alerta" /> Con esa fecha no llegas bien</strong>
            <span class="peq">{plan.viable.texto} {propuesta && propuesta !== plan.fecha ? `La app te propone el ${fmtConDia(propuesta)}.` : ''}</span></div>}
          {plan.avisos.filter((a) => !a.includes('visto bueno médico')).map((a) => <p key={a} class="mini secundario"><Icono n="alerta" width="14" height="14" /> {paraTi(a)}</p>)}
          {salud.texto && <p class="mini aviso-texto">{salud.texto}</p>}
          <p class="mini terciario">{T.zonas}</p>
          <details>
            <summary class="peq">Ver las {plan.semanas.length} semanas</summary>
            <ol class="prep-semanas">{plan.semanas.map((s, i) => <li key={s.lunes}><span class="mini terciario num">S{i + 1}</span> <span class="peq"><strong>{fmtCorta(s.lunes)}</strong> · {s.etiqueta || s.fase}</span> <span class="mini terciario">{textoSemanaPlan(s)}</span></li>)}</ol>
          </details>
        </>}
      </section>
      <div class="fila-envolver">
        <button type="button" class="btn btn-primario" disabled={!ok || !viable || !dosDias || ocupado} onClick={empezar}>{ocupado ? 'Guardando…' : T.empezar}</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- FBE Esencial: su salida (en Hoy, bajo «Tu carrera»)
export function SalidaEsencial({ d, recargar }) {
  const hoy = hoyISO();
  const [abierta, setAbierta] = useState(null);
  const s = salidaQueToca(d?.semanas || [], d?.hechas || [], hoy);
  if (!s) return null;
  const pauta = { modalidad: 'carrera', ...s.s };
  return (
    <>
      <button type="button" class="panel tarjeta-carrera-hoy tarjeta-salida" onClick={() => setAbierta(s)}>
        <IcoIos n="pasos" />
        <span class="pila-xs" style="min-width:0;flex:1">
          <span class="peq secundario">{s.hoy ? T.salidaHoy : `${T.proxima} · ${cuandoSalida(s.fecha, hoy).toLowerCase()}`}</span>
          <strong>{tituloSalida(s.s)}</strong>
          {textoCardio(pauta) && <span class="mini terciario">{textoCardio(pauta)}</span>}
        </span>
        <Icono n="derecha" />
      </button>
      {abierta && <HojaSalida salida={abierta} alCerrar={(hecha) => { setAbierta(null); if (hecha) recargar?.(); }} />}
    </>
  );
}

function HojaSalida({ salida, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const { titulo, dia, ...resto } = salida.s;
  const pauta = { modalidad: 'carrera', ...resto };
  const id = `esencial-${lunesDe(hoy)}-${salida.i}`;
  const [f, setF] = useState({ minutos: '', seg: '', km: '', fc_media: '', dolor: '' });
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.value });
  const apuntar = (e) => {
    e.preventDefault();
    const { hecho, error: err } = limpiarSalida({ ...f, semaforo: leerSemaforo(id) });
    if (err) { setError(err); return; }
    una(async () => {
      try {
        await CE.apuntarSalida(backend, salida.i, hecho);
        olvidarSemaforo(id);
        aviso(T.apuntada);
        alCerrar(true);
      } catch (x) { setError(x.message); }
    });
  };
  return (
    <Hoja titulo={tituloSalida(salida.s)} alCerrar={() => alCerrar(false)} clase="hoja-salida">
      <div class="pila">
        <p class="peq secundario">{salida.hoy ? 'Hoy' : cuandoSalida(salida.fecha, hoy)}{textoCardio(pauta) ? ` · ${textoCardio(pauta)}` : ''}</p>
        {salida.s.nota && <p class="peq">{salida.s.nota}</p>}
        <DetalleCarreraSesion pauta={pauta} sesionId={id} />
        <form class="pila-s panel-sub salida-apuntar" onSubmit={apuntar} aria-labelledby="sal-apuntar">
          <h3 id="sal-apuntar" class="h-panel">{T.apuntar}</h3>
          {error && <div class="error" role="alert">{error}</div>}
          {!salida.hoy && <p class="mini terciario">Es la de {salida.fecha ? fmtConDia(salida.fecha) : 'esta semana'}: si sales hoy, apúntala igual.</p>}
          <div class="rejilla-campos">
            <label class="campo"><span class="etq">Minutos</span><input class="entrada num" inputMode="numeric" required value={f.minutos} onInput={cambiar('minutos')} /></label>
            <label class="campo"><span class="etq">Segundos</span><input class="entrada num" inputMode="numeric" placeholder="0" value={f.seg} onInput={cambiar('seg')} /></label>
            <label class="campo"><span class="etq">Km</span><input class="entrada num" inputMode="decimal" value={f.km} onInput={cambiar('km')} /></label>
            <label class="campo"><span class="etq">Pulso medio (opcional)</span><input class="entrada num" inputMode="numeric" value={f.fc_media} onInput={cambiar('fc_media')} /></label>
          </div>
          <label class="campo"><span class="etq">¿Te ha dolido algo? De 0 (nada) a 10 (opcional)</span><input class="entrada num" inputMode="numeric" value={f.dolor} onInput={cambiar('dolor')} /></label>
          <div class="fila-envolver"><button class="btn btn-primario" disabled={ocupado}>{ocupado ? 'Apuntando…' : T.apuntar}</button></div>
        </form>
      </div>
    </Hoja>
  );
}

// ---------------------------------------------------------------- FBE Esencial: dejar el plan (al final de «Tu carrera»)
export function DejarCarrera({ alDejar }) {
  const { backend, aviso, releerAtleta } = useApp();
  const [seguro, setSeguro] = useState(false);
  const [ocupado, una] = useUnaVez();
  const dejar = () => una(async () => {
    try { await CE.dejarPlan(backend); aviso(T.dejado); await releerAtleta?.(); alDejar?.(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="pila-s dejar-carrera">
      {!seguro ? <button type="button" class="btn btn-peq" onClick={() => setSeguro(true)}>{T.dejar}</button> : <>
        <p class="peq">{T.dejarConfirma}</p>
        <div class="fila-envolver">
          <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={dejar}>{ocupado ? 'Quitando…' : T.dejar}</button>
          <button type="button" class="btn btn-peq" onClick={() => setSeguro(false)}>Cancelar</button>
        </div>
      </>}
    </section>
  );
}

// ---------------------------------------------------------------- FBE Equipo: pedir un plan
export function PedirCarrera({ alCerrar }) {
  const { backend, atleta } = useApp();
  const lista = useCarga(() => CE.misPeticiones(backend, atleta.id), [atleta.id]);
  return (
    <Hoja titulo={T.pedirTitulo} alCerrar={alCerrar} clase="hoja-pedir-carrera">
      {lista.error ? <ErrorCaja error={lista.error} reintentar={lista.recargar} /> : lista.cargando && lista.datos == null ? <Siluetas forma="tarjetas" n={1} texto="Cargando" />
        : lista.datos === null ? <p class="peq secundario">Aún no se puede pedir desde aquí: falta poner al día la app por dentro.</p>
          : <FormPedir lista={lista.datos} recargar={() => lista.recargar(true)} />}
    </Hoja>
  );
}

function FormPedir({ lista, recargar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const actual = peticionQueEnsenar(lista, hoy);
  const [f, setF] = useState({ km: 10, fecha: '', dias: 2, kmAhora: '', larga: '', nivel: 'empieza', nota: '' });
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.value });
  const pedir = (e) => {
    e.preventDefault();
    const { peticion, error: err } = limpiarPeticion(f, hoy);
    if (err) { setError(err); return; }
    una(async () => {
      try { await CE.pedirPlan(backend, peticion); setError(null); aviso(T.pedido); recargar(); } catch (x) { setError(x.message); }
    });
  };
  const anular = () => una(async () => { try { await CE.anularPeticion(backend, actual.id); recargar(); } catch (x) { setError(x.message); } });
  if (actual?.estado === 'pendiente') {
    return (
      <div class="pila-s">
        <p class="peq"><Icono n="reloj" /> {T.pendiente}</p>
        <p class="peq secundario">{textoPeticion(actual, { suya: true })}</p>
        {actual.nota && <p class="mini terciario">«{actual.nota}»</p>}
        {error && <div class="error" role="alert">{error}</div>}
        <div class="fila-envolver"><button type="button" class="btn btn-peq" disabled={ocupado} onClick={anular}>{T.anular}</button></div>
      </div>
    );
  }
  return (
    <form class="pila pedir-carrera" onSubmit={pedir}>
      {actual?.estado === 'rechazada' && <p class="peq aviso-texto" role="status">{T.rechazada}{actual.respuesta ? ` «${actual.respuesta}»` : ''}</p>}
      {error && <div class="error" role="alert">{error}</div>}
      <p class="peq secundario">{T.pedirIntro}</p>
      <div class="campo"><span class="etq">Tu carrera</span>
        <Segmentos etiqueta="La distancia" valor={f.km} opciones={DISTANCIAS_ESENCIAL} alCambiar={(x) => x && setF({ ...f, km: x })} /></div>
      <label class="campo"><span class="etq">El día de tu carrera (si la tienes)</span>
        <input class="entrada" type="date" min={sumarDias(hoy, 7)} value={f.fecha} onInput={cambiar('fecha')} /></label>
      <div class="campo"><span class="etq">Días que puedes correr</span>
        <Segmentos etiqueta="Días que puedes correr" valor={f.dias} opciones={[2, 3, 4, 5, 6].map((x) => [x, String(x)])} alCambiar={(x) => x && setF({ ...f, dias: x })} /></div>
      <div class="rejilla-campos">
        <label class="campo"><span class="etq">Km que corres a la semana</span><input class="entrada num" inputMode="decimal" placeholder="0" value={f.kmAhora} onInput={cambiar('kmAhora')} /></label>
        <label class="campo"><span class="etq">Tu salida más larga del último mes (km)</span><input class="entrada num" inputMode="decimal" placeholder="0" value={f.larga} onInput={cambiar('larga')} /></label>
      </div>
      <div class="campo"><span class="etq">Cómo vas corriendo</span>
        <Segmentos etiqueta="Cómo vas corriendo" valor={f.nivel} opciones={NIVELES_PETICION} alCambiar={(x) => x && setF({ ...f, nivel: x })} /></div>
      <label class="campo"><span class="etq">Algo más que deba saber (opcional)</span>
        <textarea class="entrada" rows={3} maxLength={500} value={f.nota} onInput={cambiar('nota')} /></label>
      <div class="fila-envolver"><button class="btn btn-primario" disabled={ocupado}>{ocupado ? 'Mandando…' : T.pedir}</button></div>
    </form>
  );
}
