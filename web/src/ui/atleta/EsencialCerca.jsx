// FBE Esencial (acompañamiento, tanda 5, v0.246): «que no entrenen solos». En su trozo (solo lo descarga quien va por su
// cuenta). En Hoy, arriba: el saludo del día, las agujetas del día después, la vuelta tras unos días sin entrenar y si baja
// el ritmo; abajo: el reto de la semana, «¿Te vas?» antes de las vacaciones, «¿Cómo vamos?», «Tu trimestre» y «Lo que la app
// ha hecho por ti». Lo que va con la voz de Pelayo (su nota de los lunes, el día a día de las dos primeras semanas) está
// apagado hasta que lo vea. Estilos: cerca.css (clases cer-*, escritas tal cual en el elemento al que se aplican).
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, TresLineas } from '../comunes.jsx';
import { escalaArrastrable } from '../arrastrar-escala.js';
import { NOMBRE_PRIMERAS_4, WEB_FBE } from '../../logica/esencial.js';
import { planEnCasa, sinGimnasio } from '../../logica/esencial-casa.js';
import { hoyISO } from '../../logica/fechas.js';
import { fechaLarga } from '../../logica/esencial-alta.js';
import { semanaDelPlan } from '../../logica/esencial-lecciones.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { saludoDe, AGUJETAS, agujetasDe, vueltaDe, ritmoDe, trimestreDe, TRIMESTRE_SIGUE, retoSemana, seVa, comoVamosToca, diarioDe, notaDelLunes, VOZ_PELAYO, DIA_A_DIA, diaADia, diaDelPlan, antesDePagar, TITULO_ANTES, lineaRenueva, tarjetaLlevas } from '../../logica/esencial-cerca.js';
// (1.0.5, punto 10) antes de pagar: su suscripción de Apple (cuándo se renueva) y el precio de su plan en la tienda
import { suscripcionVigente, resumenSuscripcion, precioRenovacion, diaMes, CLAVE_CAMBIO } from '../../logica/suscripcion-apple.js';
import { planes } from '../esencial-compra.js';
// (1.0.5, punto 6) su último aviso de la comunidad, también en Hoy (con la cara de los avisos de siempre; el texto, sin sus
// enlaces: importar ui/Enlaces.jsx engordaba lo que se descarga al abrir, y el aviso entero está en Equipo)
import { LOBO } from '../marca-lobo.js';
import * as datos from '../../datos/api-esencial.js';
import * as juntos from '../../datos/api-juntos.js';
import { contestadasNuevas, lineaGrupo, lineaSemanaGrupo } from '../../logica/juntos.js';
import { RetoInicio, OrlaGrupo } from './EsencialGrupo146.jsx';
import { perezoso } from '../perezoso.jsx';
// (F5) sus ilustraciones: «Tu trimestre» y «Lo que la app ha hecho por ti»
import { Arte, ArteMini, hayArte } from './EsencialArte.jsx';
// (v0.250, 117) «Tu trimestre», con la comida: el ritmo real del peso frente al previsto (quien lleva nutrición)
import { ritmoDelTrimestre } from '../../logica/esencial-comida.js';
import { planVigente } from '../../logica/nutricion.js';

const CentroRespuestas = perezoso(() => import('./EsencialAyuda.jsx'), 'CentroRespuestas', { mientras: null });
const HojaRutinas = perezoso(() => import('./EsencialRutinas.jsx'), 'HojaRutinas', { mientras: null });
// (27/12/2026, clave 'bloques') al acabar su bloque, el siguiente
const BloqueTrimestre = perezoso(() => import('./EsencialPeriodo.jsx'), 'BloqueTrimestre', { mientras: null });
// (seguimiento, 17/12/2026, punto 9) tu primer mes y tus 12 semanas, en una imagen para compartir (su dibujo, al pulsar)
const HojaCompartir = perezoso(() => import('../Compartir.jsx'), 'HojaCompartir', { mientras: null });
// (v0.247) «Me voy de viaje», con fechas, y sus marcas de antes y de ahora (ui/atleta/EsencialVida.jsx)
const AbrirViaje = perezoso(() => import('./EsencialVida.jsx'), 'AbrirViaje', { mientras: null });
const HojaMarcasAhora = perezoso(() => import('./EsencialVida.jsx'), 'HojaMarcasAhora', { mientras: null });
// (v0.255) «Tus pruebas»: la tarjeta cuando toca y su trozo en «Tu trimestre» (con la 108)
const TarjetaPruebas = perezoso(() => import('./EsencialPruebas.jsx'), 'TarjetaPruebas', { mientras: null });
// (17/12/2026) la misma tarjeta, para ponerla fuera de «Más cosas de hoy» (Esencial.jsx)
export function PruebasDeHoy({ p }) { return <TarjetaPruebas p={p} n={semanaDelPlan(p?.bloques, p?.actual?.fecha_inicio) || p?.actual?.numero || null} />; }
const PruebasTrimestre = perezoso(() => import('./EsencialPruebas.jsx'), 'PruebasTrimestre', { mientras: null });

function usePrevia() {
  const { modo } = useApp();
  try { return modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { return false; }
}
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
// Sus sesiones hechas de todos sus bloques (una vez por pantalla: lo comparten el saludo, las agujetas y la vuelta)
const useHechas = (p) => {
  const { backend, atleta } = useApp();
  const n = Object.values(p?.sesiones || {}).flat().filter((s) => s.completada).length;
  return useCarga(() => datos.hechas(backend, atleta.id).catch(() => []), [atleta.id, p?.bloque?.id, n], { recuerdo: `hechas-esencial:${atleta.id}` });
};

// ---------- Arriba, en Hoy: el saludo y lo que toca atender hoy ----------
// ---------- (1.0.5, punto 6) Tu último aviso de la comunidad, también en Hoy ----------
// Para quien no entra en Equipo: el último aviso de Pelayo de los últimos siete días, si no ha abierto Equipo desde que
// salió (lo que ya recuerda este móvil para «Nuevo», ui/comunidad-local.js) ni lo ha cerrado aquí. No cuenta como visto en
// la comunidad (eso apunta además su visita a Equipo).
function AvisoComunidad({ irA = null }) {
  const { api, backend, atleta } = useApp();
  const k = `fbe-aviso-com-fuera:${atleta.id}`;
  const [fuera, setFuera] = useState(() => leer(k));
  const a = useCarga(() => datos.ultimoAvisoComunidad(backend).catch(() => null), [atleta.id], { recuerdo: `aviso-com:${atleta.id}` });
  const x = a.datos;
  // (la clave de ui/comunidad-local.js, leída aquí sin importarlo: importarlo engordaba lo que se descarga al abrir)
  const visto = leer(`fbe-equipo-visto:${api?.uid?.() || ''}`);
  if (!x || fuera === x.id || (visto && String(x.creado_en) <= visto)) return null;
  return (
    <section class="aviso-coach cer-aviso-com" aria-label="Aviso de Pelayo en Equipo">
      <img class="aviso-lobo" src={LOBO} alt="" width="36" height="36" aria-hidden="true" />
      <div class="pila-xs">
        <span class="mini aviso-de">De Pelayo, en Equipo</span>
        <TresLineas como="div" clase="aviso-coach-texto"><span>{x.texto}</span></TresLineas>
        {irA && <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => irA('equipo')}>Ver en Equipo</button>}
      </div>
      <button class="btn btn-icono plano amb-aviso-x" onClick={() => { guardar(k, x.id); setFuera(x.id); }} aria-label="Ocultar el aviso"><Icono n="cerrar" /></button>
    </section>
  );
}

// (1.0.5, punto 5) Pelayo ha contestado preguntas del mes (o del directo): una vez, hasta que las lee o lo cierra
function RespuestasNuevas({ abrir }) {
  const { backend, atleta } = useApp();
  const k = `fbe-mes-visto:${atleta.id}`;
  const [visto, setVisto] = useState(() => leer(k));
  const pub = useCarga(() => datos.respuestasPublicas(backend).catch(() => []), [atleta.id], { recuerdo: `esencial-publicas:${atleta.id}` });
  const nuevas = contestadasNuevas(pub.datos || [], visto, hoyISO());
  if (!nuevas.length) return null;
  const ver = () => { const t = nuevas[0].respondida_en; guardar(k, t); setVisto(t); };
  return (
    <section class="aviso-coach cer-aviso-com" aria-label="Respuestas de Pelayo">
      <img class="aviso-lobo" src={LOBO} alt="" width="36" height="36" aria-hidden="true" />
      <div class="pila-xs">
        <span class="mini aviso-de">{nuevas.length === 1 ? 'Pelayo ha contestado una pregunta del mes' : `Pelayo ha contestado ${nuevas.length} preguntas del mes`}</span>
        <TresLineas como="div" clase="aviso-coach-texto"><span>{nuevas[0].pregunta}</span></TresLineas>
        <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => { ver(); abrir(`directo-${nuevas[0].id}`); }}>{nuevas.length === 1 ? 'Leerla' : 'Leerlas'}</button>
      </div>
      <button class="btn btn-icono plano amb-aviso-x" onClick={ver} aria-label="Ocultar el aviso"><Icono n="cerrar" /></button>
    </section>
  );
}

export function CercaArriba({ p, cuestionario = null, recargar, abrirSesion, irA = null }) {
  const { atleta } = useApp();
  const previa = usePrevia();
  const hoy = hoyISO();
  const hechas = useHechas(p);
  const [centro, setCentro] = useState(null);
  const [rutinas, setRutinas] = useState(false);
  const w = p?.actual || null;
  const ss = w ? (p.sesiones?.[w.id] || []) : [];
  // (23) las agujetas del día después: una vez por sesión, en este móvil
  const ag = hechas.datos ? agujetasDe({ hoy, hechas: hechas.datos }) : null;
  const kAg = `fbe-esencial-agujetas:${ag?.sesion}`;
  const [como, setComo] = useState(null);
  const [agFuera, setAgFuera] = useState(false);
  // (26) días sin entrenar y (27) si baja el ritmo («Sigo igual» lo quita cuatro semanas, en este móvil)
  const inicio = (p?.bloques || []).map((b) => b.fecha_inicio).filter(Boolean).sort()[0] || null;
  const vuelta = hechas.datos ? vueltaDe({ hoy, actual: w, ss, hechas: hechas.datos, inicio }) : null;
  const ritmo = !vuelta ? ritmoDe({ actual: w, semanas: p?.semanas || [], sesiones: p?.sesiones || {} }) : null;
  const kRitmo = `fbe-esencial-ritmo:${atleta.id}`;
  const [ritmoFuera, setRitmoFuera] = useState(() => (leer(kRitmo) || '') > hoy);
  const saludo = !vuelta ? saludoDe({ hoy, actual: w, semanas: p?.semanas || [], sesiones: p?.sesiones || {} }) : null;
  // (30 y 24, apagados) la nota de Pelayo de su semana y su día a día
  const n = semanaDelPlan(p?.bloques, w?.fecha_inicio);
  const casa = planEnCasa(p?.bloques);   // (28/12/2026) sus primeras semanas, en casa: sin lo del gimnasio
  const nota = encendido('notas_lunes', previa) ? (casa ? sinGimnasio(notaDelLunes(n)) || null : notaDelLunes(n)) : null;
  const voz = nota ? VOZ_PELAYO[n] || null : null;
  const dia = encendido('dia_a_dia', previa) && (p?.bloques || []).some((b) => b.nombre === NOMBRE_PRIMERAS_4) ? (casa ? sinGimnasio(diaADia(diaDelPlan({ hoy, inicio }))) || null : diaADia(diaDelPlan({ hoy, inicio }))) : null;
  if (!w || !p?.bloque) return null;
  const verAg = ag && !agFuera && (como || leer(kAg) !== '1');
  return (
    <>
      <AvisoComunidad irA={irA} />
      <RespuestasNuevas abrir={setCentro} />
      {saludo && (
        <div class="cer-saludo" data-tipo={saludo.tipo} role="note" aria-label="Hoy">
          <strong class="cer-saludo-t">{saludo.texto}</strong>
          {saludo.extra && <span class="cer-saludo-x peq secundario">{saludo.extra}</span>}
        </div>
      )}
      {nota && (
        <div class="cer-nota" role="note" aria-label="Una nota de Pelayo" data-aviso="info">
          <span class="cer-nota-t">{nota}</span>
          <span class="mini terciario">Pelayo · semana {n}{previa && !encendido('notas_lunes') ? ' · borrador, pendiente de su visto bueno' : ''}</span>
          {voz && <audio class="cer-nota-a" controls preload="none" src={voz} />}
        </div>
      )}
      {dia && <div class="cer-dia peq" role="note"><span class="cer-dia-i"><Icono n="calendario" width="18" height="18" /></span><span>{dia}{previa && !encendido('dia_a_dia') ? ' (borrador)' : ''}</span></div>}
      {verAg && (
        <section class="nota-coach cer-agujetas" data-cerca="agujetas" aria-label="¿Qué tal las agujetas?">
          <Arte id="esencial-agujetas" />
          <Icono n="pregunta" />
          <div class="pila-s">
            <strong>{ag.motivo === 'primera' ? 'Ayer, tu primera sesión. ¿Qué tal las agujetas?' : 'Ayer fue una sesión dura. ¿Qué tal las agujetas?'}</strong>
            <div class="fila-envolver" role="group" aria-label="Cómo estás hoy">
              {AGUJETAS.map(([id, t]) => <button type="button" key={id} class={como === id ? 'cer-op cer-op-si' : 'cer-op'} aria-pressed={como === id ? 'true' : 'false'} onClick={() => { setComo(id); guardar(kAg, '1'); }}>{t}</button>)}
            </div>
            {como && <span class="peq" role="status">{AGUJETAS.find((x) => x[0] === como)[2]}</span>}
            {como === 'muchas' && <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => setCentro('dolor')}>¿Y si me duele algo?</button>}
            {como && <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => setAgFuera(true)}>Vale</button>}
          </div>
        </section>
      )}
      {vuelta && (
        <section class="nota-coach cer-vuelta" data-cerca="vuelta" aria-label="Volvemos cuando quieras" data-aviso="pide" data-aviso-prio="10" data-aviso-nombre={vuelta.nunca ? 'Tu plan te está esperando' : `Llevas ${vuelta.dias} días sin entrenar`}>
          <Arte id="esencial-vuelta" />
          <Icono n="reiniciar" />
          <div class="pila-s">
            <strong>{vuelta.nunca ? 'Tu plan te está esperando' : `Llevas ${vuelta.dias} días sin entrenar`}</strong>
            <TresLineas>{vuelta.nunca ? 'La primera sesión es la más difícil. No hace falta que salga bien: hace falta que salga. Poco peso, apuntar lo que hagas y a casa.'
              : 'No hay nada que recuperar ni que compensar: se sigue donde tocaba. Haz solo la siguiente, sin prisa; si llevas tiempo parado, la app te prepara la vuelta con algo menos de carga.'}</TresLineas>
            <div class="fila-envolver">
              <button type="button" class="btn btn-primario btn-peq" onClick={() => abrirSesion?.(vuelta.sesion.id)}><Icono n="play" /> Hacer «{vuelta.sesion.nombre}»</button>
              <button type="button" class="btn btn-peq" onClick={() => setCentro('pausa')}>Ahora no puedo</button>
            </div>
          </div>
        </section>
      )}
      {/* (v0.260) con el plan mínimo encendido, lo ofrece la constancia (EsencialConstancia.jsx) en lugar de esta tarjeta */}
      {ritmo && !ritmoFuera && !encendido('plan_minimo', previa) && (
        <section class="nota-coach cer-ritmo" aria-label="¿Lo ajustamos?">
          <Icono n="calendario" />
          <div class="pila-s">
            <strong>¿Lo ajustamos para que encaje?</strong>
            <span class="peq">Estas dos semanas has hecho {ritmo.hechas} de {ritmo.total} sesiones. Muchas veces no es falta de ganas: es que el plan no cabe en la semana. Mejor un plan más corto que cumples que uno más largo que no.</span>
            <div class="fila-envolver">
              <button type="button" class="btn btn-primario btn-peq" onClick={() => setRutinas(true)}>Ver un plan más corto</button>
              <button type="button" class="btn btn-peq" onClick={() => { guardar(kRitmo, new Date(Date.parse(`${hoy}T12:00:00Z`) + 28 * 864e5).toISOString().slice(0, 10)); setRitmoFuera(true); }}>Sigo igual</button>
            </div>
            <span class="mini terciario">En «Tu rutina» tienes rutinas de dos días y una de mantenimiento mínimo para semanas complicadas.</span>
          </div>
        </section>
      )}
      {centro && <CentroRespuestas inicial={centro} alCerrar={() => setCentro(null)} />}
      {rutinas && <HojaRutinas p={p} cuestionario={cuestionario} alCerrar={() => setRutinas(false)} alCambiar={() => recargar?.()} />}
    </>
  );
}

// ---------- (39; migración 100) «¿Cómo vamos?» ----------
function ComoVamos({ momento, n, alEnviar }) {
  const { backend, atleta, aviso } = useApp();
  const [nota, setNota] = useState(null);
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const enviar = () => una(async () => {
    try {
      const r = await datos.anotar(backend, atleta.id, 'como_vamos', { texto: texto.trim() || null, datos: { nota, momento, semana: n } });
      if (r?.falta100) { aviso('Aún no se puede guardar: prueba dentro de unos días.', 'error'); return; }
      aviso('Gracias: lo lee Pelayo');
      alEnviar?.();
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="panel panel-pad pila-s cer-vamos" aria-labelledby="cer-vamos-t" data-aviso="pide" data-aviso-prio="60">
      <strong id="cer-vamos-t">{momento === 'mes' ? 'Un mes ya. ¿Cómo vamos?' : 'Tres meses. ¿Cómo vamos?'}</strong>
      <span class="peq secundario">Del 1 al 10, ¿qué nota le pones a FBE Esencial hasta ahora? Lo lee Pelayo, para mejorarlo.</span>
      <div class="cer-notas" role="group" aria-label="Tu nota, del 1 al 10" ref={escalaArrastrable}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => <button type="button" key={v} class={nota === v ? 'cer-n cer-n-si' : 'cer-n'} aria-pressed={nota === v ? 'true' : 'false'} onClick={() => setNota(v)}>{v}</button>)}
      </div>
      {nota != null && (
        <>
          <label class="pila-xs">
            <span class="peq">{nota >= 9 ? '¿Qué es lo que más te está sirviendo?' : '¿Qué echas de menos?'} <span class="terciario">(si quieres)</span></span>
            <textarea class="cer-area" rows="2" maxlength="600" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} />
          </label>
          <button type="button" class="btn btn-primario btn-peq" style="justify-self:start" disabled={ocupado} onClick={enviar}>Enviar</button>
        </>
      )}
    </section>
  );
}

// ---------- (29) «Tu trimestre» ----------
function HojaTrimestre({ p, cuestionario, alCerrar, recargar, titulo = 'Tu trimestre', arte = 'esencial-trimestre' }) {
  const { api, backend, atleta } = useApp();
  const d = useCarga(() => datos.trimestre(api, backend, atleta.id), [atleta.id]);
  const [rutinas, setRutinas] = useState(false);
  const [compartir, setCompartir] = useState(false);
  // (v0.248) con antecedente de un trastorno de la conducta alimentaria, sin el peso de antes y de ahora
  const tca = useCarga(() => (api.esencialTca ? api.esencialTca(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta.id]);
  const t = d.datos ? trimestreDe({ ...d.datos, cuerpo: !tca.cargando && tca.datos !== true ? d.datos.cuerpo : null }) : null;
  const conComida = atleta?.nutricion !== false;
  const planes = useCarga(() => (conComida ? api.planesNutricion(atleta.id).catch(() => []) : Promise.resolve([])), [atleta.id, conComida]);
  const ritmo = t && conComida && !tca.cargando && tca.datos !== true ? ritmoDelTrimestre(d.datos.cuerpo?.peso || null, planVigente(planes.datos || [], hoyISO())) : null;
  if (t && ritmo) t.cuerpo = [...t.cuerpo, ritmo];
  return (
    <Hoja titulo={titulo} alCerrar={alCerrar}>
      <div class="pila cer-trimestre" aria-busy={d.cargando ? 'true' : 'false'}>
        {/* (1.0.5, punto 10) «Tu primer mes» y «Tu año» llevan la suya; sin ella, la del trimestre */}
        <Arte id={hayArte(arte) ? arte : 'esencial-trimestre'} />
        {d.cargando && !t && <p class="peq secundario" role="status">Sumando tus semanas…</p>}
        {!d.cargando && !t && <p class="peq secundario">Aún no hay bastante que comparar: vuelve cuando lleves un par de semanas con tu rutina.</p>}
        {t && (
          <>
            <header class="pila-xs">
              <strong class="cer-tri-t" role="heading" aria-level="3">{t.titulo}</strong>
              <span class="peq secundario">{t.resumen}</span>
            </header>
            <ul class="cer-tri-l" aria-label="Cada ejercicio, de cómo empezaste a cómo vas">
              {t.lineas.map((l) => (
                <li key={l.nombre} class="cer-tri-f">
                  <span class="cer-tri-n">{l.nombre}</span>
                  <span class={l.sube ? 'cer-tri-x cer-tri-sube num peq' : 'cer-tri-x num peq'}>{l.texto}</span>
                </li>
              ))}
            </ul>
            <p class="mini terciario">Los kilos, de tu primera semana con esta rutina a la de ahora.</p>
            {/* (seguimiento, 17/12/2026) en una imagen: sesiones, semanas y lo que más ha subido (nunca el peso ni la cintura) */}
            {tarjetaLlevas(t) && (
              <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartirlo en una imagen</button>
            )}
            {t.cuerpo.length > 0 && (
              <ul class="cer-tri-l" aria-label="Tu punto de partida y cómo vas">
                {t.cuerpo.map((l) => (
                  <li key={l.nombre} class="cer-tri-f">
                    <span class="cer-tri-n">{l.nombre}</span>
                    <span class="cer-tri-x num peq">{l.texto}</span>
                  </li>
                ))}
              </ul>
            )}
            <PruebasTrimestre p={p} />
            <section class="pila-s" aria-labelledby="cer-sigue-t">
              <strong id="cer-sigue-t">Y ahora, ¿qué?</strong>
              <BloqueTrimestre p={p} cuestionario={cuestionario} recargar={recargar} siNo={TRIMESTRE_SIGUE.filter(([id]) => id !== 'programa').map(([id, titulo, texto]) => (
                <div key={id} class="cer-sigue">
                  <span class="pila-xs"><strong class="peq">{titulo}</strong><span class="peq secundario">{texto}</span></span>
                  {id === 'seguir' && <button type="button" class="btn btn-peq" onClick={alCerrar}>Sigo</button>}
                  {id === 'cambiar' && <button type="button" class="btn btn-peq" onClick={() => setRutinas(true)}>Ver rutinas</button>}
                </div>
              ))} />
              {TRIMESTRE_SIGUE.filter(([id]) => id === 'programa').map(([id, titulo, texto]) => (
                <div key={id} class="cer-sigue">
                  <span class="pila-xs"><strong class="peq">{titulo}</strong><span class="peq secundario">{texto}</span></span>
                  {id === 'programa' && <a class="btn btn-peq" href={`${WEB_FBE}/programas.html`} target="_blank" rel="noopener">Verlos</a>}
                </div>
              ))}
            </section>
          </>
        )}
      </div>
      {rutinas && <HojaRutinas p={p} cuestionario={cuestionario} alCerrar={() => setRutinas(false)} alCambiar={() => recargar?.()} />}
      {compartir && t && (() => {
        const c = tarjetaLlevas(t, { tipo: titulo === TITULO_ANTES.mes ? 'mes' : titulo === TITULO_ANTES.anio ? 'anio' : null });
        return <HojaCompartir titulo={c.titulo} datos={{ ...c, fecha: hoyISO() }} alt={`${c.titulo} con FBE Esencial: ${c.cifras.map(([v, k]) => `${v} ${k}`).join(' y ')}`}
          dibujar={() => import('./TarjetaLlevas.js').then((m) => m.dibujarLlevas(c))} nombreArchivo="fbe-esencial-lo-que-llevo.png" alCerrar={() => setCompartir(false)} />;
      })()}
    </Hoja>
  );
}

// ---------- (21) «Lo que la app ha hecho por ti» ----------
export function HojaDiario({ p, alCerrar }) {
  const filas = diarioDe({ bloques: p?.bloques || [], semanas: p?.semanas || [], sesiones: p?.sesiones || {}, hoy: hoyISO() });
  return (
    <Hoja titulo="Lo que la app ha hecho por ti" alCerrar={alCerrar}>
      <div class="pila cer-diario">
        <Arte id="esencial-app-hizo" />
        <p class="secundario">Cada decisión que la app ha tomado con tu plan, y por qué. La más reciente, primero.</p>
        {filas.length ? (
          <ol class="cer-diario-l">
            {filas.map((f, i) => (
              <li key={`${f.fecha}:${i}`} class="cer-diario-f">
                <span class="cer-diario-i"><Icono n={f.icono} width="18" height="18" /></span>
                <span class="pila-xs">
                  <span class="mini terciario">{fechaLarga(f.fecha)}</span>
                  <strong class="peq">{f.titulo}</strong>
                  <span class="peq secundario">{f.texto}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : <p class="peq secundario">Todavía no hay nada que contar: en cuanto la app te prepare tu primera semana, sale aquí.</p>}
        <p class="mini terciario">El porqué de cada ejercicio lo tienes en «Tu revisión de la semana».</p>
      </div>
    </Hoja>
  );
}

// ---------- (1.0.5, punto 10) Antes de pagar: «Tu primer mes» y «Tu año con FBE Esencial» ----------
// que: lo de antesDePagar; r: su suscripción de Apple | null
function AntesDePagar({ que, r, alVer, alCerrar }) {
  const { api, backend, atleta } = useApp();
  const d = useCarga(() => datos.trimestre(api, backend, atleta.id).catch(() => null), [atleta.id]);
  const precio = useCarga(() => (que.hasta && r ? planes().then((l) => precioRenovacion(l, r, leer(CLAVE_CAMBIO(atleta.id)))).catch(() => null) : Promise.resolve(null)), [que.clave]);
  const t = d.datos ? trimestreDe(d.datos) : null;
  const euros = precio.datos ? (() => { try { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: precio.datos.moneda }).format(precio.datos.importe); } catch { return null; } })() : null;
  const renueva = que.hasta && !precio.cargando ? lineaRenueva(diaMes(que.hasta, hoyISO()), euros) : null;
  return (
    <section class="nota-coach cer-tri cer-antes" aria-label={TITULO_ANTES[que.tipo]} data-aviso="info" data-antes={que.tipo}>
      <Icono n="progreso" />
      <div class="pila-s" aria-busy={d.cargando ? 'true' : 'false'}>
        <strong>{TITULO_ANTES[que.tipo]}</strong>
        <span class="peq">{t ? t.resumen : 'Lo que movías al empezar y lo que mueves ahora, ejercicio a ejercicio.'}</span>
        {renueva && <span class="peq secundario cer-antes-renueva">{renueva}</span>}
        <span class="fila-envolver">
          <button type="button" class="btn btn-primario btn-peq" onClick={alVer}>Ver lo que llevas</button>
          <button type="button" class="btn btn-peq plano" onClick={alCerrar}>Ahora no</button>
        </span>
      </div>
    </section>
  );
}

// ---------- Abajo, en Hoy: el reto de la semana, «¿Te vas?», «¿Cómo vamos?», su trimestre y el diario ----------
// pruebasFuera: la tarjeta de las pruebas va fuera, a la vista (17/12/2026: en las dos primeras semanas, lo de aquí va plegado
// en «Más cosas de hoy», y las pruebas de partida son de lo que toca en la primera)
export function CercaAbajo({ p, cuestionario = null, recargar, pruebasFuera = false }) {
  const { api, backend, atleta } = useApp();
  const hoy = hoyISO();
  const w = p?.actual || null;
  const ss = w ? (p.sesiones?.[w.id] || []) : [];
  const empezada = !!w && String(w.fecha_inicio || '').slice(0, 10) <= hoy;
  const equipo = useCarga(() => (empezada ? datos.equipoSemana(backend).catch(() => null) : Promise.resolve(null)), [atleta.id, empezada, ss.filter((s) => s.completada).length], { recuerdo: `equipo-esencial:${atleta.id}` });
  const n = semanaDelPlan(p?.bloques, w?.fecha_inicio) || w?.numero || null;
  const notas = useCarga(() => (n >= 4 ? datos.notas(backend, atleta.id, 'como_vamos').catch(() => null) : Promise.resolve(null)), [atleta.id, n >= 4]);
  const [hoja, setHoja] = useState(null);   // 'trimestre' | 'diario' | 'viaje' | 'marcas'
  const [tituloHoja, setTituloHoja] = useState(null);
  // (1.0.5, punto 10) antes de pagar: con Apple, por su día de renovación; si no (la web), en su semana 4
  const kAntes = `fbe-esencial-antes:${atleta.id}`;
  const [antesVisto, setAntesVisto] = useState(() => leer(kAntes));
  const susc = useCarga(() => (atleta.esencial_apple && api?.misSuscripcionesApple
    ? Promise.resolve(api.misSuscripcionesApple()).then((f) => resumenSuscripcion(suscripcionVigente(f || []), hoy)).catch(() => null) : Promise.resolve(null)), [atleta.id]);
  // (1.0.5, punto 12) su grupo de salida: cuántos han entrenado esta semana (solo cifras)
  const grupo = useCarga(() => (empezada ? juntos.miGrupo(backend).catch(() => null) : Promise.resolve(null)), [atleta.id, empezada, ss.filter((s) => s.completada).length], { recuerdo: `grupo-esencial:${atleta.id}` });
  const va = seVa(hoy);
  const kVa = `fbe-esencial-va:${atleta.id}:${va?.id}`;
  const [vaFuera, setVaFuera] = useState(false);
  if (!w || !p?.bloque || !empezada) return null;
  const reto = retoSemana({ ss, equipo: equipo.datos });
  const toca = Array.isArray(notas.datos) ? comoVamosToca({ n, notas: notas.datos }) : null;
  const verVa = va && !vaFuera && leer(kVa) !== '1';
  const trimestre = n >= 12 && n <= 14;
  const antes = !susc.cargando ? antesDePagar({ n, r: susc.datos || null, visto: antesVisto }) : null;
  const cerrarAntes = () => { guardar(kAntes, antes.clave); setAntesVisto(antes.clave); };
  return (
    <>
      {/* (análisis 8/12, 9) el reto solo sale cuando dice algo nuevo: conseguido, o cómo va el resto de FBE Esencial; si no,
          repetiría las sesiones que le quedan (ya están en la tarjeta de arriba y en su anillo) */}
      {reto && (reto.hecho || reto.gente) && (
        <section class={reto.hecho ? 'cer-reto cer-reto-ok' : 'cer-reto'} aria-label="El reto de la semana" data-aviso="info">
          <span class="cer-reto-i"><Icono n={reto.hecho ? 'trofeo' : 'bandera'} width="18" height="18" /></span>
          <span class="pila-xs">
            <strong class="peq">{reto.texto}</strong>
            {reto.gente && <span class="peq secundario">{reto.gente}</span>}
          </span>
          <span class="cer-reto-n num" aria-hidden="true">{reto.hechas}/{reto.total}</span>
        </section>
      )}
      {lineaGrupo(grupo.datos) && (
        <section class="cer-reto" aria-label="Tu grupo" data-aviso="info">
          {hayArte('esencial-grupo-salida') ? <ArteMini id="esencial-grupo-salida" /> : <span class="cer-reto-i"><Icono n="equipo" width="18" height="18" /></span>}
          <span class="pila-xs">
            <strong class="peq">{lineaGrupo(grupo.datos)}</strong>
            {lineaSemanaGrupo(grupo.datos, atleta?.esencial_inicio) && <span class="peq secundario">{lineaSemanaGrupo(grupo.datos, atleta?.esencial_inicio)}.</span>}
          </span>
        </section>
      )}
      {/* (146) del grupo de salida: «Tus cuatro primeras semanas» (de la 1 a la 5) y la orla (de la 13 a la 20) */}
      <RetoInicio dep={ss.filter((s) => s.completada).length} />
      <OrlaGrupo />
      {verVa && (
        <section class="nota-coach cer-va" aria-label="¿Te vas?" data-aviso="pide" data-aviso-prio="20" data-aviso-nombre={`¿Te vas ${va.cuando}?`}>
          <Icono n="calendario" />
          <div class="pila-s">
            <span class="peq"><strong>¿Te vas {va.cuando}?</strong> Mejor decidirlo ahora que improvisarlo: una semana en pausa, una rutina de viaje o seguir igual. Las tres valen.</span>
            <div class="fila-envolver">
              <button type="button" class="btn btn-primario btn-peq" onClick={() => setHoja('viaje')}>Sí: ver qué hago</button>
              <button type="button" class="btn btn-peq" onClick={() => { guardar(kVa, '1'); setVaFuera(true); }}>No, sigo igual</button>
            </div>
          </div>
        </section>
      )}
      {toca && <ComoVamos momento={toca} n={n} alEnviar={() => notas.recargar(true)} />}
      {!pruebasFuera && <TarjetaPruebas p={p} n={n} />}
      {antes && <AntesDePagar que={antes} r={susc.datos || null} alCerrar={cerrarAntes}
        alVer={() => { setTituloHoja({ titulo: TITULO_ANTES[antes.tipo], arte: antes.tipo === 'anio' ? 'esencial-anio' : 'esencial-primer-mes' }); setHoja('trimestre'); cerrarAntes(); }} />}
      {trimestre && (
        <section class="nota-coach cer-tri" aria-label="Tu trimestre" data-aviso="info">
          <Icono n="progreso" />
          <div class="pila-s">
            <strong>{n} semanas: tu trimestre</strong>
            <span class="peq">Lo que movías al empezar y lo que mueves ahora, ejercicio a ejercicio. Y qué toca: seguir, cambiar de rutina o dar un paso más.</span>
            <button type="button" class="btn btn-primario btn-peq" style="justify-self:start" onClick={() => setHoja('trimestre')}>Ver mi trimestre</button>
          </div>
        </section>
      )}
      <div class="cer-pie fac-grupo">
        <button type="button" class="btn-texto mini" onClick={() => setHoja('diario')}><Icono n="historial" /> Lo que la app ha hecho por ti</button>
        {!trimestre && n >= 3 && <button type="button" class="btn-texto mini" onClick={() => setHoja('trimestre')}><Icono n="progreso" /> Lo que llevas</button>}
        {n >= 6 && <button type="button" class="btn-texto mini" onClick={() => setHoja('marcas')}><Icono n="trofeo" /> Tus marcas, antes y ahora</button>}
      </div>
      {hoja === 'trimestre' && <HojaTrimestre p={p} cuestionario={cuestionario} recargar={recargar} titulo={tituloHoja?.titulo} arte={tituloHoja?.arte} alCerrar={() => { setHoja(null); setTituloHoja(null); }} />}
      {hoja === 'diario' && <HojaDiario p={p} alCerrar={() => setHoja(null)} />}
      {hoja === 'viaje' && <AbrirViaje alCerrar={() => setHoja(null)} alGuardar={() => { guardar(kVa, '1'); setVaFuera(true); }} />}
      {hoja === 'marcas' && <HojaMarcasAhora alCerrar={() => setHoja(null)} />}
    </>
  );
}
