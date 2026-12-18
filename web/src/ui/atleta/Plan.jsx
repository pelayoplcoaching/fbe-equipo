// Plan de la semana: qué día piensa hacer el atleta cada sesión (como en TrainingPeaks o Future) y
// «Añadir a mi calendario», que crea los eventos con aviso en el móvil sin necesitar notificaciones.
import { useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja, Segmentos, usePreferencia, Reserva, descargar as descargarArchivo } from '../comunes.jsx';
import { semanaTipo, repartirComoSiempre, textoDias } from '../../logica/personal.js';
import { useIntegraciones } from './cargas-hoy.js';
import { perezoso } from '../perezoso.jsx';
// (18/12/2026) La hoja del calendario, en su trozo (se abre al tocar): las conexiones no se cargan al abrir la app
const HojaSuscripcion = perezoso(() => import('./Conexiones.jsx'), 'HojaSuscripcion', { mientras: null });
import { HojaCompartir } from '../compartir-perezoso.jsx';
import { datosPlanSemana } from '../../logica/compartir.js';
import { diaPrevistoValido, cuandoDia, repartir, calendarioICS, LETRAS_DIA } from '../../logica/plan.js';
import { sumarDias, hoyISO, desdeISO, fmtConDia, rangoSemana } from '../../logica/fechas.js';
import { NOMBRE_TIPO_SESION, NOMBRE_INTENCION } from '../../logica/calculos.js';

const NOMBRES_DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Guarda el día (o lo quita) pasando por la cola: sin cobertura se envía al volver
export function usePlanificar(alCambiar) {
  const { cola, atleta, aviso } = useApp();
  return async (sesion, dia) => {
    try {
      const r = await cola.enviar({ tipo: 'sesion', datos: { id: sesion.id, cambios: { dia_previsto: dia || null } }, atletaId: atleta.id });
      alCambiar?.({ ...sesion, dia_previsto: dia || null });
      if (r?.enCola) aviso('Sin conexión: el plan se guardará al volver la cobertura');
    } catch (e) { aviso(e.message, 'error'); }
  };
}

// Tira de la semana: siete días con lo previsto en cada uno
export function TiraSemana({ semana, sesiones, hoy = hoyISO(), alTocar }) {
  if (!semana?.fecha_inicio) return null;
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(semana.fecha_inicio, i));
  // (belleza 183) con todos los días puestos, los de descanso llevan su aro (sin plan, no se sabe cuáles lo son)
  const planHecho = sesiones.length > 0 && sesiones.every((s) => s.completada || diaPrevistoValido(s, semana));
  return (
    <div class="tira-semana" role="list" aria-label={`Plan de la semana del ${rangoSemana(semana.fecha_inicio)}`}>
      {dias.map((d, i) => {
        const delDia = sesiones.filter((s) => (s.completada ? s.fecha_realizada === d : diaPrevistoValido(s, semana) === d));
        const texto = delDia.length ? delDia.map((s) => `${s.nombre}${s.completada ? ' (hecha)' : ''}`).join(', ') : 'descanso';
        return (
          <div role="listitem" key={d} data-d={d} class={`tira-dia ${d === hoy ? 'hoy' : ''} ${d < hoy ? 'pasado' : ''}`} aria-label={`${NOMBRES_DIA[i]} ${desdeISO(d).getDate()}: ${texto}`}>
            <span class="tira-letra" aria-hidden="true">{LETRAS_DIA[i]}</span>
            <span class="tira-num num" aria-hidden="true">{desdeISO(d).getDate()}</span>
            <span class="tira-ses">
              {planHecho && !delDia.length && <i class="tira-descanso" aria-hidden="true" />}
              {delDia.map((s) => {
                const sigla = s.completada ? <Icono n="hecho" /> : s.nombre.split(' ').map((p) => p[0]).join('').slice(0, 3);
                // Las pendientes se pueden tocar (y alcanzar con el teclado) para cambiarles el día
                return alTocar && !s.completada
                  ? <button type="button" key={s.id} data-ses={s.id} class="tira-chip" aria-label={`${sigla}: cambiar el día de ${s.nombre}`} onClick={() => alTocar(s)}>{sigla}</button>
                  : <span key={s.id} data-ses={s.id} class={`tira-chip ${s.completada ? 'hecha' : ''}`} aria-hidden="true">{sigla}</span>;
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// El plan editable: la tira y, debajo, cada sesión con su día
// soloTira: la tira, las sesiones sin día y las acciones (en Semana, donde debajo ya está la lista de sesiones)
export function PlanSemana({ semana, sesiones, alCambiar, compacto = false, soloTira = false }) {
  const [eligiendo, setEligiendo] = useState(null);
  // (compartir, tanda 2) la semana como tarjeta, para el grupo o para el equipo
  const [compartirSemana, setCompartirSemana] = useState(false);
  const [calendario, setCalendario] = useState(false);
  const guardarDia = usePlanificar(alCambiar);
  // (tacto 229 y 230) la ficha vuela desde donde estaba («Sin día», su fila o su día de antes) hasta su día de la tira
  const raiz = useRef(null);
  const planificar = async (s, d) => {
    const desde = d ? raiz.current?.querySelector(`[data-ses="${s.id}"]`)?.getBoundingClientRect() : null;
    await guardarDia(s, d);
    if (desde) import('./vuelo-plan.js').then((m) => m.volarAlDia(raiz.current, s.id, d, desde)).catch(() => { /* sin vuelo: ya está en su día */ });
  };
  const hoy = hoyISO();
  const pendientes = sesiones.filter((s) => !s.completada);
  const sinDia = pendientes.filter((s) => !diaPrevistoValido(s, semana));
  const conDia = pendientes.filter((s) => diaPrevistoValido(s, semana));
  const fin = semana?.fecha_inicio ? sumarDias(semana.fecha_inicio, 6) : null;
  // (v0.104) su semana tipo: los días que suele entrenar (de su historial), para dejar el plan relleno de un toque
  const { api, backend, atleta, propio } = useApp();
  // (capítulo de distribución) «Repartir por mí» mira los músculos de cada sesión: no pone en días seguidos dos que cargan
  // lo mismo si hay otra forma; y si las pone así el atleta, una línea se lo dice. Mientras llega (o si falla), lo de siempre
  const huella = sesiones.map((s) => s.id + (s.completada ? s.fecha_realizada : s.dia_previsto)).join();
  const conMusculos = useCarga(() => (pendientes.length && semana?.fecha_inicio ? import('../../datos/api-reparto.js').then((m) => m.planConMusculos({ backend }, sesiones, semana, hoy)).catch(() => null) : Promise.resolve(null)), [huella]);
  const propuesta = conMusculos.datos?.propuesta || repartir(sesiones, semana, hoy);
  const seguidas = conMusculos.datos?.aviso;
  const historial = useCarga(() => (sinDia.length && !propio && atleta?.id ? api.historial(atleta.id).catch(() => []) : Promise.resolve([])), [atleta?.id, sinDia.length > 0]);
  const diasTipo = historial.datos?.length ? semanaTipo(historial.datos.map((x) => x.fecha), hoy) : [];
  const ocupados = sesiones.flatMap((x) => (x.completada ? [x.fecha_realizada] : [diaPrevistoValido(x, semana)])).filter(Boolean);
  const comoSiempre = diasTipo.length && semana?.fecha_inicio ? repartirComoSiempre({ sinDia, ocupados, lunes: semana.fecha_inicio, desde: semana.fecha_inicio, hasta: fin, hoy, dias: diasTipo }) : {};
  if (!semana?.fecha_inicio || (fin && fin < hoy)) return null;
  return (
    <div class="panel panel-pad pila plan-semana" ref={raiz}>
      <TiraSemana semana={semana} sesiones={sesiones} hoy={hoy} alTocar={(s) => setEligiendo(s)} />
      {soloTira ? (
        sinDia.length > 0 && (
          <div class="plan-sin-dia">
            <span class="peq secundario">Sin día:</span>
            {sinDia.map((s) => <button key={s.id} data-ses={s.id} class="btn btn-peq plano sin-dia" onClick={() => setEligiendo(s)} aria-label={`Elegir el día de ${s.nombre}`}><Icono n="calendario" />{s.nombre}</button>)}
          </div>
        )
      ) : (
      <ul class="plan-lista">
        {sesiones.map((s) => {
          const d = diaPrevistoValido(s, semana);
          return (
            <li key={s.id} class={s.completada ? 'hecha' : ''}>
              <span class="pila-xs">
                <span class="nombre">{s.nombre}</span>
                <span class="mini terciario">{s.completada ? `Hecha ${cuandoDia(s.fecha_realizada, hoy)}` : s.tipo && s.tipo !== 'fuerza' ? NOMBRE_TIPO_SESION[s.tipo] : NOMBRE_INTENCION[s.intencion] || 'Pendiente'}</span>
              </span>
              {s.completada ? <span class="chip ok"><Icono n="hecho" />Hecha</span> : (
                <button data-ses={d ? undefined : s.id} class={`btn btn-peq ${d ? '' : 'plano sin-dia'}`} onClick={() => setEligiendo(s)} aria-label={d ? `${s.nombre}: prevista ${cuandoDia(d, hoy)}. Cambiar el día` : `Elegir el día de ${s.nombre}`}>
                  <Icono n="calendario" />{d ? cuandoDia(d, hoy).replace(/^el /, '').replace(/^./, (c) => c.toUpperCase()) : 'Elegir día'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      )}
      {/* (capítulo de distribución) dos sesiones que cargan lo mismo, en días seguidos: se dice, sin impedirlo */}
      {/* (llegan un momento después que el plan: con su hueco guardado, para que lo de debajo no se mueva al cargar) */}
      <Reserva id="plan-reparto" cargando={conMusculos.cargando && !conMusculos.datos}>
        {seguidas && <p class="peq secundario plan-seguidas" role="status">{seguidas.texto}</p>}
        {conMusculos.datos?.texto && <p class="mini terciario plan-reparto">{conMusculos.datos.texto}</p>}
      </Reserva>
      <div class="fila-envolver">
        {sinDia.length > 0 && Object.keys(comoSiempre).length > 0 && (
          <button class="btn btn-peq btn-primario como-siempre" onClick={async () => { for (const s2 of sinDia) if (comoSiempre[s2.id]) await planificar(s2, comoSiempre[s2.id]); }}
            aria-label={`Como siempre: ${textoDias(diasTipo)}`}>
            <Icono n="calendario" /> Como siempre: {textoDias(diasTipo)}
          </button>
        )}
        {sinDia.length > 0 && Object.keys(propuesta).length > 0 && (
          <button class="btn btn-peq" onClick={async () => { for (const s of sinDia) if (propuesta[s.id]) await planificar(s, propuesta[s.id]); }}>
            <Icono n="rayo" /> Repartir por mí
          </button>
        )}
        {/* (belleza B77, v0.286) calendario y compartir, dos botones redondos de icono a la derecha (antes, dos filas) */}
        {conDia.length > 0 && (
          <span class="pln-icos">
            <button type="button" class="btn btn-icono plano pln-ico" onClick={() => setCalendario(true)} aria-label="Añadir a mi calendario" title="Añadir a mi calendario"><Icono n="calendario" /></button>
            <button type="button" class="btn btn-icono plano pln-ico" onClick={() => setCompartirSemana(true)} aria-label="Compartir mi semana" title="Compartir mi semana"><Icono n="compartir" /></button>
          </span>
        )}
      </div>
      {compartirSemana && <HojaCompartir logro tipo="plan" titulo="Compartir mi semana" datos={datosPlanSemana(semana, sesiones, hoy)} equipo={{ tema: 'general' }} alCerrar={() => setCompartirSemana(false)} />}
      {!compacto && (conDia.length > 0
        ? <p class="mini terciario">Toca una sesión de la tira para cambiarle el día.</p>
        : sinDia.length > 0 && <p class="peq secundario">Elige qué día harás cada sesión: Hoy te dirá qué toca y cuándo descansas.</p>)}
      {eligiendo && <HojaDia sesion={eligiendo} semana={semana} sesiones={sesiones} alCerrar={() => setEligiendo(null)}
        alElegir={async (d) => { const s = eligiendo; setEligiendo(null); await planificar(s, d); }} />}
      {calendario && <HojaCalendario semana={semana} sesiones={conDia} alCerrar={() => setCalendario(false)} />}
    </div>
  );
}

function HojaDia({ sesion, semana, sesiones, alCerrar, alElegir }) {
  const hoy = hoyISO();
  const actual = diaPrevistoValido(sesion, semana);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(semana.fecha_inicio, i));
  return (
    <Hoja titulo={`¿Qué día harás ${sesion.nombre}?`} alCerrar={alCerrar}>
      <div class="elegir-dia" role="group" aria-label="Día de la semana">
        {dias.map((d, i) => {
          const otras = sesiones.filter((s) => s.id !== sesion.id && (s.completada ? s.fecha_realizada === d : diaPrevistoValido(s, semana) === d));
          return (
            <button key={d} type="button" aria-pressed={actual === d ? 'true' : 'false'} class={`${d === hoy ? 'hoy' : ''} ${d < hoy ? 'pasado' : ''}`} onClick={() => alElegir(d)}>
              <span class="dia-nombre">{NOMBRES_DIA[i]}{d === hoy ? ', hoy' : ''}</span>
              <span class="num dia-fecha">{desdeISO(d).getDate()}</span>
              <span class="mini terciario">{otras.length ? otras.map((s) => s.nombre).join(', ') : ''}</span>
            </button>
          );
        })}
      </div>
      {actual && <button class="btn plano" onClick={() => alElegir(null)}>Sin día fijo</button>}
    </Hoja>
  );
}

// Descarga un .ics con las sesiones previstas: el móvil lo abre en su calendario y avisa a la hora elegida
function HojaCalendario({ semana, sesiones, alCerrar }) {
  const { modo } = useApp();
  const [hora, setHora] = usePreferencia('fbe-plan-hora', '18:00');
  const [aviso, setAviso] = usePreferencia('fbe-plan-aviso', 30);
  const [minutos, setMinutos] = usePreferencia('fbe-plan-minutos', 75);
  const ics = () => calendarioICS(sesiones.map((s) => ({ id: s.id, dia: diaPrevistoValido(s, semana), nombre: s.nombre, descripcion: s.dinamica || '' })),
    { hora, minutos, avisoMin: aviso, url: typeof location !== 'undefined' ? location.origin + location.pathname : '' });
  const descargar = () => {
    descargarArchivo(`entrenos-${semana.fecha_inicio}.ics`, ics(), 'text/calendar;charset=utf-8');
  };
  // (v0.105) mejor aún: suscribirse, y el calendario cambia solo cuando cambia el plan (con la 051)
  const integ = useIntegraciones();
  const [suscribir, setSuscribir] = useState(false);
  const conSuscripcion = integ.datos && !integ.datos.sin;
  return (
    <Hoja titulo="Añadir a mi calendario" alCerrar={alCerrar}>
      {conSuscripcion && (
        <div class="nota pila-s plan-suscripcion">
          <strong>{integ.datos.calendario?.activo ? 'Ya estás suscrito' : 'Mejor: que se actualice solo'}</strong>
          <span class="peq secundario">{integ.datos.calendario?.activo ? 'Tu calendario recibe solo los cambios del plan. No hace falta descargar nada.' : 'Suscríbete una vez y, cada vez que cambie el plan, tu calendario cambia solo.'}</span>
          <button type="button" class="btn btn-primario" onClick={() => setSuscribir(true)}><Icono n="calendario" /> {integ.datos.calendario?.activo ? 'Ver la suscripción' : 'Suscribirme'}</button>
        </div>
      )}
      {suscribir && <HojaSuscripcion estado={integ.datos} alCerrar={() => { setSuscribir(false); integ.recargar(true); }} />}
      <p class="peq secundario">{conSuscripcion ? 'O descárgalo una vez: s' : 'S'}e crea un evento por sesión ({sesiones.map((s) => `${s.nombre}, ${fmtConDia(diaPrevistoValido(s, semana))}`).join('; ')}) con un aviso antes. Si cambias el plan, vuelve a añadirlo (si tu calendario lo duplica, borra el evento antiguo).</p>
      <div class="campo">
        <label for="plan-hora">Hora a la que sueles entrenar</label>
        <input id="plan-hora" class="entrada" type="time" value={hora} onInput={(e) => setHora(e.currentTarget.value || '18:00')} />
      </div>
      <div class="campo">
        <span class="etq" id="plan-dur">Duración</span>
        <Segmentos etiqueta="Duración" valor={minutos} alCambiar={(v) => setMinutos(v ?? 75)} opciones={[[45, '45 min'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30']]} />
      </div>
      <div class="campo">
        <span class="etq">Aviso</span>
        <Segmentos etiqueta="Aviso" valor={aviso} alCambiar={(v) => setAviso(v ?? 30)} opciones={[[15, '15 min antes'], [30, '30 min'], [60, '1 h'], [120, '2 h']]} />
      </div>
      <button class="btn btn-primario btn-grande" onClick={descargar}><Icono n="calendario" /> Descargar el calendario</button>
      <p class="mini terciario">{modo === 'demo' ? 'En la demo, el navegador puede bloquear la descarga. ' : ''}En el iPhone se abre en Calendario: toca «Añadir todo». En Android, ábrelo con Google Calendar.</p>
    </Hoja>
  );
}
