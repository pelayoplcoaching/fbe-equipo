// (La llegada a FBE Esencial, 16/12/2026; propuesta aprobada por Pelayo a las 07:30, «Ponte con todos», y sus textos a las
// 09:25, «Visto bueno a los textos») Lo que ve quien abre
// la app de iPhone por primera vez, sin cuenta, cuando FBE Esencial ya se puede comprar: la portada (qué es, quién está
// detrás y «Empezar»), cuatro preguntas (las del cuestionario de FBE Esencial que no son de salud, y sus gustos) y «Tu plan
// está listo» (la rutina que le recomienda el algoritmo de siempre, su porqué y su lunes). Después, la cuenta y la compra
// (Entrada.jsx y EsencialCompra.jsx). Sus respuestas se quedan en su iPhone (logica/esencial-llegada.js) hasta que crea la
// cuenta y paga. Lo de salud no se pregunta aquí: se pide después, con su consentimiento. Va en su trozo: solo lo descarga
// quien llega así.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, Segmentos } from './comunes.jsx';
import { vibrar } from './hapticos.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { DibujoMaterial } from './dibujo-material.jsx';
import { OBJETIVOS, EXPERIENCIA, LUGARES, MATERIAL, MINUTOS } from '../logica/cuestionario.js';
import { recomendar, textoMaterial } from '../logica/esencial-catalogo.js';
import { PASOS_LLEGADA, faltaEnPaso, preguntasDeGustos, planDeLlegada, limpiarRespuestas, datosDePlan, llegadaPendiente, guardarLlegada } from '../logica/esencial-llegada.js';
import { EN_TU_CASA } from '../logica/esencial-casa.js';
import { lunesDeInicio } from '../logica/compras-apple.js';
import { inicioEnWeb, TEXTO_GUARDADO } from '../logica/plan-navegador.js';
import { fechaMadrid } from '../logica/fechas.js';
import { fechaLarga } from '../logica/esencial-alta.js';
import { imagenPasoCuestionario, imagenObjetivo, anadirImagenes } from '../logica/imagenes.js';
import IMAGENES_RUTINAS from '../datos/imagenes-rutinas.json';
import LISTA_CUESTIONARIO from '../datos/imagenes-cuestionario.json';

// (las ilustraciones de las rutinas y de los pasos del cuestionario viajan con este trozo, como con sus pantallas)
anadirImagenes(IMAGENES_RUTINAS);
anadirImagenes(LISTA_CUESTIONARIO);

const ico = (n, t = 16) => <Icono n={n} width={t} height={t} />;
// Las tres cosas que se lleva, con una captura real de la app (la demo, sin datos de nadie: las de la ficha de instalar).
// Los textos son los de los niveles de la pantalla de los planes (EsencialCompra.jsx).
const TRES = [
  ['esencial-hoy.webp', 'Tu plan', 'Plantilla según tu objetivo, tus días, tu material y tu nivel.'],
  ['esencial-sesion.webp', 'Cada semana, la siguiente', 'Con mis reglas de progresión y los cuatro frenos.'],
  ['esencial-progreso.webp', 'Tu progreso', 'Tus récords, la comunidad, las guías y las respuestas a las dudas frecuentes.'],
];
const inicioPlan = () => lunesDeInicio(fechaMadrid());
// La ilustración de una rutina (la suya o la de su familia), como en «Tus rutinas recomendadas»
const idImagenRutina = (r) => (r && hayImagen(r.imagen) ? r.imagen : r && hayImagen(`rutinas-${r.familia}`) ? `rutinas-${r.familia}` : null);

// ---------- La portada ----------
// llegada: lo guardado en su iPhone (si ya vio su plan y no compró: «Tu plan te espera»)
export function PortadaEsencial({ llegada = null, alEmpezar, alSeguir, alEntrar, alActivar }) {
  const espera = llegadaPendiente(llegada);
  const inicio = inicioPlan();
  return (
    <section class="pila lle-portada" aria-labelledby="lle-t">
      {espera && (
        <div class="lle-espera" role="group" aria-labelledby="lle-espera-t">
          <span class="lle-sello">{ico('estrella', 14)} Tu plan te espera</span>
          <strong id="lle-espera-t" class="lle-espera-t">{llegada.titulo}</strong>
          <span class="peq lle-espera-d">{[llegada.dias ? `${llegada.dias} días a la semana` : null, llegada.sitio, inicio ? `empiezas el ${fechaLarga(inicio)}` : null].filter(Boolean).join(' · ')}</span>
          <button type="button" class="btn btn-primario btn-grande" onClick={() => { vibrar('toque'); alSeguir(); }}>Seguir con mi plan</button>
          <button type="button" class="btn-texto" onClick={alEmpezar}>Volver a contestar las preguntas</button>
        </div>
      )}
      <div class="pila-s">
        <h1 id="lle-t">FBE Esencial</h1>
        <p class="lema">Entrena por tu cuenta, con mis reglas de progresión.</p>
      </div>
      <ul class="lle-tres">
        {TRES.map(([f, t, d]) => (
          <li class="lle-tres-l" key={f}>
            <img class="lle-tres-img" src={`instalar/${f}`} alt="" width="780" height="1688" decoding="async" />
            <span class="lle-tres-txt"><strong>{t}</strong><span class="peq secundario">{d}</span></span>
          </li>
        ))}
      </ul>
      <p class="lle-quien">
        <span class="avatar lle-quien-a" aria-hidden="true">P</span>
        <span class="lle-quien-t"><strong>Pelayo Fernández Cidón</strong><span class="peq secundario">Médico internista y prescriptor de ejercicio físico</span></span>
      </p>
      {!espera && <button type="button" class="btn btn-primario btn-grande lle-empezar" onClick={() => { vibrar('toque'); alEmpezar(); }}>Empezar</button>}
      <span class="fila-envolver lle-mas">
        <button type="button" class="btn-texto" onClick={alEntrar}>Ya tengo cuenta</button>
        <button type="button" class="btn-texto" onClick={alActivar}>Tengo una invitación</button>
      </span>
    </section>
  );
}

// ---------- Las cuatro preguntas ----------
const ETIQUETAS_PASOS = ['Objetivo', 'Tiempo', 'Dónde', 'Gustos'];
// (la barra de pasos de la puerta, con clases propias: con la de Puerta.jsx, su código pasaba a un trozo compartido y sus
// estilos al arranque)
function Pasos({ pasos, hechos }) {
  return (
    <ol class="lle-pasos" aria-label={`Paso ${Math.min(pasos.length, hechos + 1)} de ${pasos.length}`}>
      {pasos.map((p, i) => (
        <li key={p} class={i < hechos ? 'lle-paso lle-paso-si' : i === hechos ? 'lle-paso lle-paso-aqui' : 'lle-paso'} aria-current={i === hechos ? 'step' : undefined}>
          <span class="lle-paso-b" aria-hidden="true" />
          <span>{p}</span>
        </li>
      ))}
    </ol>
  );
}
function Opciones({ opciones, valor, alCambiar, etiqueta }) {
  return (
    <div class="opciones" role="group" aria-label={etiqueta}>
      {opciones.map(([v, t]) => <button type="button" key={v} aria-pressed={valor === v ? 'true' : 'false'} onClick={() => alCambiar(valor === v ? null : v)}>{t}</button>)}
    </div>
  );
}
// inicial: lo que ya contestó (si vuelve a las preguntas); alListo(respuestas); alVolver: a la portada
export function PreguntasLlegada({ inicial = null, alListo, alVolver }) {
  const [r, setR] = useState(() => ({ material: [], ...(inicial || {}) }));
  const [i, setI] = useState(0);
  const [error, setError] = useState(null);
  const cima = useRef(null);
  const [clave, titulo] = PASOS_LLEGADA[i];
  const ultimo = i === PASOS_LLEGADA.length - 1;
  const set = (k) => (v) => { setError(null); setR((x) => ({ ...x, [k]: v })); };
  // (al cambiar de paso, arriba del todo)
  const primero = useRef(true);
  useEffect(() => {
    if (primero.current) { primero.current = false; return; }
    try { window.scrollTo(0, 0); } catch { /* */ }
    cima.current?.focus?.({ preventScroll: true });
  }, [i]);
  function siguiente(e) {
    e.preventDefault();
    const limpias = limpiarRespuestas(r);
    const falta = faltaEnPaso(clave, limpias);
    if (falta) { setError(falta); vibrar('aviso'); return; }
    vibrar('toque');
    if (ultimo) alListo(limpias); else { setError(null); setI(i + 1); }
  }
  const atras = () => { setError(null); if (i === 0) alVolver(); else setI(i - 1); };
  const ilu = clave === 'gustos' ? 'rutinas-gustos' : imagenPasoCuestionario(clave);
  const lista = r.objetivos || [];
  return (
    <form class="pila lle-preguntas" onSubmit={siguiente} noValidate data-paso={clave}>
      <Pasos pasos={ETIQUETAS_PASOS} hechos={i} />
      {ilu && hayImagen(ilu) && <span class="lle-franja"><Imagen id={ilu} clase="lle-franja-img" tamanos="(min-width: 700px) 480px, 92vw" inmediata /></span>}
      <div class="pila-s">
        <h1 tabIndex={-1} ref={cima}>{titulo}</h1>
        {i === 0 && <p class="lema">Cuatro preguntas rápidas. Con ellas, la app elige tu rutina.</p>}
      </div>
      {clave === 'objetivo' && (
        <div class="campo"><span class="etq" id="lle-obj">¿Qué quieres conseguir?</span>
          <div class="opciones" role="group" aria-labelledby="lle-obj">
            {OBJETIVOS.map(([v, t]) => {
              const k = lista.indexOf(v);
              return (
                <button type="button" key={v} aria-pressed={k >= 0 ? 'true' : 'false'} onClick={() => set('objetivos')(k >= 0 ? lista.filter((x) => x !== v) : [...lista, v])}>
                  {hayImagen(imagenObjetivo(v)) && <Imagen id={imagenObjetivo(v)} clase="objetivo-img" tamanos="40px" />}{t}{k === 0 && lista.length > 1 && <span class="chip morado mini lle-obj-principal">Principal</span>}
                </button>
              );
            })}
          </div>
          <span class="ayuda">Marca todos los que quieras. El primero que marques es el principal.</span></div>
      )}
      {clave === 'tiempo' && (
        <>
          <div class="campo"><span class="etq">¿Cuánto tiempo llevas entrenando fuerza?</span>
            <Opciones etiqueta="Experiencia entrenando fuerza" opciones={EXPERIENCIA} valor={r.experiencia ?? null} alCambiar={set('experiencia')} /></div>
          <div class="campo"><span class="etq">¿Cuántos días a la semana puedes entrenar?</span>
            <Segmentos etiqueta="Días a la semana" opciones={[1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)])} valor={r.dias_semana ?? null} alCambiar={set('dias_semana')} />
            {r.experiencia === 'ninguna' && r.dias_semana > 2 && (
              <span class="nota lle-nota-dias" role="note">Empiezas con dos días, como en la guía: es lo que mejor funciona el primer mes. Desde la semana 5 puedes pasar a tres desde Hoy.</span>
            )}</div>
          <div class="campo"><span class="etq">¿Cuántos minutos por sesión?</span>
            <Segmentos etiqueta="Minutos por sesión" opciones={MINUTOS.map((n) => [n, String(n), `${n} minutos`])} valor={r.minutos_sesion ?? null} alCambiar={set('minutos_sesion')} />
            <span class="ayuda">Con el calentamiento incluido.</span></div>
        </>
      )}
      {clave === 'lugar' && (
        <>
          <div class="campo"><span class="etq">¿Dónde vas a entrenar?</span>
            <Opciones etiqueta="Dónde vas a entrenar" opciones={LUGARES} valor={r.lugar ?? null} alCambiar={set('lugar')} /></div>
          <div class="campo"><span class="etq" id="lle-mat">¿Qué material tienes a mano?</span>
            <div class="zonas elegir" role="group" aria-labelledby="lle-mat">
              {MATERIAL.map(([v, t]) => (
                <button type="button" key={v} class="lle-mat-b" aria-pressed={r.material?.includes(v) ? 'true' : 'false'}
                  onClick={() => set('material')(r.material?.includes(v) ? r.material.filter((x) => x !== v) : [...(r.material || []), v])}><DibujoMaterial v={v} />{t}</button>
              ))}
            </div>
            <span class="ayuda">Marca todo lo que puedas usar. Así tu plan lleva ejercicios que puedas hacer.</span></div>
        </>
      )}
      {clave === 'gustos' && preguntasDeGustos(r).map((q) => (
        <fieldset class="lle-pregunta" key={q.id}>
          <legend class="lle-leyenda">{q.titulo}</legend>
          <div class="opciones" role="group" aria-label={q.titulo}>
            {q.opciones.map(([v, t]) => <button type="button" key={v} aria-pressed={r.gustos?.[q.id] === v ? 'true' : 'false'} onClick={() => set('gustos')({ ...(r.gustos || {}), [q.id]: v })}>{t}</button>)}
          </div>
        </fieldset>
      ))}
      {error && <p class="error" role="alert">{error}</p>}
      <div class="fila-envolver lle-botones">
        <button type="button" class="btn" onClick={atras}><Icono n="atras" /> Atrás</button>
        <button class="btn btn-primario btn-grande">{ultimo ? 'Ver mi plan' : 'Siguiente'}</button>
      </div>
    </form>
  );
}

// ---------- «Tu plan está listo» ----------
// Lo que hará la app cada semana (las frases de la bienvenida y de los niveles de FBE Esencial)
const CADA_SEMANA = [
  ['hoy', 'Te prepara la sesión de cada día, con el vídeo de cada ejercicio.'],
  ['editar', 'Apuntas cada serie: kilos, repeticiones y cuántas te sobraban.'],
  ['progreso', 'Con eso, te prepara la semana siguiente, con mis reglas de progresión y los cuatro frenos.'],
];
// respuestas: las de las preguntas; alCuenta: crear la cuenta; alCambiar: volver a las preguntas; reserva: (27/12/2026, en el
// navegador) la página donde se reserva, en lugar de crear la cuenta aquí
export function PlanListo({ respuestas, alCuenta, alCambiar, reserva = null }) {
  const [plan] = useState(() => planDeLlegada(respuestas, recomendar));
  const inicio = reserva ? inicioEnWeb(fechaMadrid()) : inicioPlan();
  // (lo que ha visto se guarda en su iPhone: para «Tu plan te espera», la cabecera de los planes y, al pagar, su cuestionario
  // y su rutina)
  useEffect(() => { if (plan) guardarLlegada({ respuestas, ...datosDePlan(plan, textoMaterial), usada: false }); }, []);
  useEffect(() => { vibrar('hecho'); }, []);
  if (!plan) {
    return (
      <section class="pila lle-plan" aria-labelledby="lle-plan-t">
        <h1 id="lle-plan-t">Tu plan</h1>
        <p class="nota" role="alert">Con estas respuestas no encuentro una rutina que te encaje. Cambia alguna y vuelve a probar.</p>
        <button type="button" class="btn btn-primario btn-grande" onClick={alCambiar}>Cambiar mis respuestas</button>
      </section>
    );
  }
  const r = plan.primeras ? null : plan.rutina;
  const id = r ? idImagenRutina(r) : hayImagen('rutina-primeras-4-semanas') ? 'rutina-primeras-4-semanas' : null;
  const [a, b] = r ? (() => { const k = r.titulo.indexOf(' · '); return k < 0 ? [r.titulo, null] : [r.titulo.slice(0, k), r.titulo.slice(k + 3)]; })() : ['Primeras 4 semanas', null];
  return (
    <section class="pila lle-plan" aria-labelledby="lle-plan-t">
      <div class="pila-s">
        <span class="lle-sello">{ico('hecho', 14)} Tu plan está listo</span>
        <h1 id="lle-plan-t">Esta es tu rutina</h1>
      </div>
      <article class="lle-rutina" aria-label={r ? r.titulo : 'Primeras 4 semanas'}>
        {id ? <span class="lle-rutina-img"><Imagen id={id} clase="lle-rut-img" tamanos="(min-width: 700px) 440px, 86vw" inmediata /></span>
          : <span class="lle-rutina-img lle-rutina-sin" aria-hidden="true"><b class="num">{r ? r.dias : 2}</b> días</span>}
        <div class="lle-rutina-cuerpo pila-s">
          <h2 class="lle-rutina-t">{a}{b && <span class="lle-rutina-op">{b}</span>}</h2>
          <span class="lle-etiquetas">
            <span class="chip num">{ico('calendario', 14)}{r ? r.dias : 2} días</span>
            {(r || plan.casa) && <span class="chip">{ico('ubicacion', 14)}{r ? textoMaterial(r) : 'En casa'}</span>}
            {inicio && <span class="chip">{ico('bandera', 14)}Empiezas el {fechaLarga(inicio)}</span>}
          </span>
          {r ? <p class="peq secundario">{r.texto}</p> : (
            <>
              <p class="peq">Con lo que nos cuentas, lo mejor es empezar por las cuatro semanas de la guía: dos días, cinco ejercicios y una semana final de marcas. Así coges la técnica y el hábito sin prisa.</p>
              {plan.casa && <p class="peq">{EN_TU_CASA}</p>}
              <p class="peq secundario">Al llegar a la semana 4 eliges con qué rutina sigues: la app te recomendará dos o tres.</p>
            </>
          )}
          {r && plan.porque.length > 0 && <ul class="lle-porque">{plan.porque.map((x) => <li class="lle-porque-l" key={x}><span class="lle-i lle-i-ok">{ico('hecho')}</span>{x}</li>)}</ul>}
          {r && plan.nota && <p class="peq lle-nota"><span class="lle-i lle-i-av">{ico('calendario')}</span>{plan.nota}</p>}
        </div>
      </article>
      <section class="lle-semana" aria-labelledby="lle-semana-t">
        <h2 id="lle-semana-t" class="lle-semana-t">Lo que hará la app cada semana</h2>
        <div class="lle-semana-c">
          <figure class="lle-semana-f">
            <img src="instalar/esencial-sesion.webp" alt="Una sesión en la app (ejemplo)" width="780" height="1688" decoding="async" />
            <figcaption class="mini terciario">Una sesión (ejemplo)</figcaption>
          </figure>
          <ol class="lle-semana-l">{CADA_SEMANA.map(([n, t]) => <li key={n}><span class="lle-semana-i">{ico(n, 18)}</span><span>{t}</span></li>)}</ol>
        </div>
      </section>
      <p class="peq secundario lle-salud"><span class="lle-tu-plan-i"><Icono n="escudo" width="16" height="16" /></span> Las preguntas de salud van después, con tu permiso. Si con ellas cambia algo, la app te lo dice.</p>
      {reserva ? (
        <>
          {hayImagen('esencial-plan-guardado') && <span class="lle-franja"><Imagen id="esencial-plan-guardado" clase="lle-franja-img" tamanos="(min-width: 700px) 480px, 92vw" /></span>}
          <a class="btn btn-primario btn-grande" href={reserva}>Ver FBE Esencial y reservar</a>
          <p class="mini terciario">{TEXTO_GUARDADO}</p>
        </>
      ) : <button type="button" class="btn btn-primario btn-grande" onClick={() => { vibrar('toque'); alCuenta(); }}>Crear mi cuenta y guardar mi plan</button>}
      <button type="button" class="btn-texto" onClick={alCambiar}><Icono n="atras" /> Cambiar mis respuestas</button>
    </section>
  );
}
