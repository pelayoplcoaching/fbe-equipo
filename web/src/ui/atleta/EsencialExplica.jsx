// (17/12/2026) FBE Esencial: que el atleta sepa siempre qué hace y por qué. Tanda aprobada por Pelayo a las 09:33 (doc del
// proyecto «claude/propuesta-esencial-entender.md»). Las piezas que se ven; los textos y la lógica, en
// logica/esencial-explica.js. Va en su trozo (se pide al usarlo).
//   · (12) BotonAyuda: el «?» de la cabecera de cada pantalla, con su ayuda.
//   · (13) NoEncuentro: «No encuentro mi respuesta», sin callejones (también en Respuestas, cuando no hay nada).
//   · (6 y 7) PorqueEjercicio y QueSignifican: dentro de la ayuda de cada ejercicio de la sesión.
//   · (16) MomentoQueViene: la semana antes de cada momento importante, en Hoy.
//   · (19 y 20) AlgoNoClaro va en ui/atleta/EsencialAyuda.jsx, junto al centro de respuestas que abre.
// Este trozo no pide el de las respuestas (lo piden Semana, Progreso y Comidas: si lo pidiera, cada una arrastraría todo lo
// de la ayuda y sus estilos irían al común): «Buscar en todas las respuestas» abre el centro que le pase la pantalla (la
// sesión) o, si no, el de Hoy (#hoy/respuestas).
import { useState } from 'preact/hooks';
import { useApp, Icono, Hoja } from '../comunes.jsx';
import { CORREO_CONTACTO } from '../../logica/esencial.js';
import { respuestas } from '../../logica/esencial-respuestas.js';
import { AYUDA_PANTALLA, NO_ENCUENTRO, porqueEjercicio, explicaPauta, momentoQueViene } from '../../logica/esencial-explica.js';
export { claveBusqueda } from '../../logica/esencial-explica.js';


const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
// Abre en Hoy lo que hace falta (la pregunta del mes, «Me duele algo»): Hoy lo recoge (AVISO_ABRE, ui/atleta/EsencialAyuda.jsx)
const abrirEnHoy = (clave) => { try { location.hash = `#hoy/${clave}`; } catch { /* */ } };

// ---------- (12) El «?» de cada pantalla ----------
// Centro: el centro de respuestas de la pantalla, si ya lo tiene a mano (la sesión); si no, «Buscar» lleva al de Hoy
export function BotonAyuda({ pantalla, Centro = null }) {
  const [abierta, setAbierta] = useState(false);
  const a = AYUDA_PANTALLA[pantalla];
  if (!a) return null;
  return (
    <>
      <button type="button" class="btn btn-icono plano exp-ayuda-b" aria-label={`Ayuda: ${a.titulo}`} data-ayuda={pantalla} onClick={() => setAbierta(true)}><Icono n="pregunta" /></button>
      {abierta && <HojaAyuda pantalla={pantalla} Centro={Centro} alCerrar={() => setAbierta(false)} />}
    </>
  );
}

export function HojaAyuda({ pantalla, Centro = null, alCerrar }) {
  const a = AYUDA_PANTALLA[pantalla];
  const [centro, setCentro] = useState(false);
  const todas = respuestas();
  const dudas = (a?.dudas || []).map((id) => todas.find((x) => x.id === id)).filter(Boolean);
  if (!a) return null;
  return (
    <Hoja titulo={`Ayuda: ${a.titulo}`} alCerrar={alCerrar}>
      <div class="pila exp-ayuda">
        <p class="peq">{a.que}</p>
        <section class="pila-s" aria-labelledby="exp-puedes-t">
          <strong id="exp-puedes-t" class="peq">Aquí puedes</strong>
          <ul class="exp-lista">{a.puedes.map((t) => <li key={t} class="peq">{t}</li>)}</ul>
        </section>
        {dudas.length > 0 && (
          <section class="pila-s" aria-labelledby="exp-dudas-t">
            <strong id="exp-dudas-t" class="peq">Lo que más se pregunta aquí</strong>
            {dudas.map((x) => (
              <details key={x.id} class="exp-duda" data-id={x.id}>
                <summary class="exp-duda-q peq">{x.q}</summary>
                <p class="peq secundario exp-duda-r">{x.r}</p>
              </details>
            ))}
          </section>
        )}
        <button type="button" class="btn" onClick={() => { if (Centro) setCentro(true); else { alCerrar(); abrirEnHoy('respuestas'); } }}><Icono n="buscar" /> Buscar en todas las respuestas</button>
        <NoEncuentro alIr={alCerrar} />
      </div>
      {centro && Centro && <Centro alCerrar={() => setCentro(false)} />}
    </Hoja>
  );
}

// ---------- (13) «No encuentro mi respuesta» ----------
// alIr: se cierra lo que haya abierto antes de ir a Hoy
export function NoEncuentro({ alIr = null }) {
  const ir = (clave) => { alIr?.(); abrirEnHoy(clave); };
  return (
    <section class="pila-s exp-no" aria-labelledby="exp-no-t" data-no-encuentro="">
      <strong id="exp-no-t" class="peq"><Icono n="mensaje" width="16" height="16" /> {NO_ENCUENTRO.titulo}</strong>
      <p class="peq">{NO_ENCUENTRO.pregunta}</p>
      <button type="button" class="btn btn-peq btn-primario exp-no-b" onClick={() => ir('pregunta')}>Mandar mi pregunta del mes</button>
      <p class="peq secundario">{NO_ENCUENTRO.mientras} {NO_ENCUENTRO.duele}</p>
      <button type="button" class="btn btn-peq exp-no-b" onClick={() => ir('molestia')}><Icono n="alerta" /> Me duele algo</button>
      <p class="peq secundario">{NO_ENCUENTRO.falla} <span class="exp-correo" translate="no">{CORREO_CONTACTO}</span></p>
    </section>
  );
}

// ---------- (6) «¿Por qué este ejercicio?» ----------
export function PorqueEjercicio({ pauta, ejercicio = null, orden = null, total = null }) {
  const frases = porqueEjercicio({ ejercicio: ejercicio || pauta?.ejercicio, prioridad: pauta?.prioridad, orden, total });
  if (!frases.length) return null;
  return (
    <div class="exp-porque pila-xs" data-porque-ejercicio="">
      <strong class="peq">Para qué está en tu plan</strong>
      {frases.map((t) => <p key={t} class="peq">{t}</p>)}
    </div>
  );
}

// ---------- (7) Cada número de la pauta, explicado ----------
export function QueSignifican({ pauta, sobran = null, descansoSeg = null, porTiempo = false }) {
  const filas = explicaPauta({ series: pauta?.series, reps_min: pauta?.reps_min, reps_max: pauta?.reps_max, sobran, descansoSeg: descansoSeg ?? pauta?.descanso_seg ?? null, porTiempo });
  if (!filas.length) return null;
  return (
    <dl class="exp-numeros" data-que-significan="">
      {filas.map((f) => (
        <div key={f.id} class="exp-numero">
          <dt class="exp-numero-c num">{f.cifra}</dt>
          <dd class="exp-numero-t peq">{f.texto}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------- (16) La semana antes de cada momento importante ----------
// plan, primeras, rutina: los de su semana de ahora; se quita con «Entendido» (una vez por momento)
export function MomentoQueViene({ plan = null, primeras = false, rutina = null }) {
  const { atleta } = useApp();
  const m = momentoQueViene({ plan, primeras, rutina });
  const k = m ? `fbe-esencial-momento:${atleta.id}:${m.id}` : null;
  const [visto, setVisto] = useState(() => !k || leer(k) === '1');
  if (!m || visto) return null;
  return (
    <section class="nota-coach exp-momento" aria-labelledby="exp-momento-t" data-momento={m.id}>
      <Icono n="calendario" />
      <div class="pila-s">
        <strong id="exp-momento-t">{m.titulo}</strong>
        <span class="peq">{m.texto}</span>
        <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => { guardar(k, '1'); setVisto(true); }}>Entendido</button>
      </div>
    </section>
  );
}
