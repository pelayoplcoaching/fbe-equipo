// Cuestionario inicial del atleta: objetivo, experiencia y tiempo, dónde entrena y con qué, su salud (cribado
// previo al ejercicio de la ACSM, 2015) y lesiones. Cada paso se guarda al pasar al siguiente.
// (3/12/2026) En FBE Equipo, el completo (nueve pasos, aprobado por Pelayo): además, tú, tu fuerza ahora, tus medidas de
// partida (al peso y las medidas de siempre) y tu alimentación. Quien va por su cuenta sigue con los cinco de siempre.
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Segmentos, cuando, IcoIos } from '../comunes.jsx';
import { OBJETIVOS, EXPERIENCIA, LUGARES, MATERIAL, SINTOMAS, otrasDe, ZONAS_LESION, LIMITA, MINUTOS, MENSAJE_ATLETA, conSalud, pendiente, objetivosDe } from '../../logica/cuestionario.js';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../../legal-version.js';
import { esPorSuCuenta, WEB_FBE } from '../../logica/esencial.js';
import { conNutricion } from '../../logica/nivel.js';
import { MENSAJE_ESENCIAL } from '../../logica/esencial-alta.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenPasoCuestionario, imagenObjetivo, anadirImagenes } from '../../logica/imagenes.js';
// (3/12/2026) Las franjas de sus pasos (nueve con las de FBE Equipo) viajan con la hoja (datos/imagenes-cuestionario.json), no
// con el arranque
import LISTA_CUESTIONARIO from '../../datos/imagenes-cuestionario.json';
import { PASOS_ESENCIAL, pasosEquipo, PASOS_SALUD, faltaEquipo, numero, SEXOS, TRABAJOS, HORARIOS, PASOS_DIA, SUENO, CALIDAD_SUENO, ESTRES, ENTRENA_AHORA,
  COMO_ENTRENO, DIAS, HORAS, BASICOS, FAMILIA, TABACO, ALCOHOL, METODOS_GRASA, COMIDAS, SUPLEMENTOS, FORMA_COMER, DONDE_COME, COCINA, FUERA, PICOTEO, AGUA,
  PERIMETROS } from '../../logica/cuestionario-inicial.js';
import { hoyISO } from '../../logica/fechas.js';
import { NuevaFoto } from './CamaraGuiada.jsx';

anadirImagenes(LISTA_CUESTIONARIO);

const SI_NO = [[true, 'Sí'], [false, 'No']];

// (alta, 24) El material, con un dibujo para quien no sabe los nombres
const DIBUJO_MATERIAL = {
  barra: 'M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8',
  rack: 'M5 3v18M19 3v18M5 9h14M5 15h14M3 21h4M17 21h4',
  banco: 'M3 11h18M6 11v7M18 11v7M8 8h8',
  mancuernas: 'M6 8v8M18 8v8M3.5 10v4M20.5 10v4M6 12h12',
  kettlebells: 'M9 8.5a3 3 0 0 1 6 0M7.5 9h9M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z',
  poleas: 'M5 3h14M12 3v3M12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 10v8M9 18h6',
  maquinas: 'M5 21V4h4v17M9 8h7l3 4M9 15h8M3 21h18',
  gomas: 'M7 6c-3 3-3 9 0 12M17 6c3 3 3 9 0 12M7 6c3-2 7-2 10 0M7 18c3 2 7 2 10 0',
  dominadas: 'M3 4h18M7 4v4M17 4v4M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 12v5M9 21l3-4 3 4',
  cardio: 'M6 17.5a3 3 0 1 0 0 .01M18 17.5a3 3 0 1 0 0 .01M6 17.5 9.5 11h5l3.5 6.5M9.5 11l-1-3H6.5M14.5 11l1.5-3h2',
};
const DibujoMaterial = ({ v }) => (DIBUJO_MATERIAL[v]
  ? <svg class="alta-mat" viewBox="0 0 24 24" aria-hidden="true"><path d={DIBUJO_MATERIAL[v]} /></svg> : null);

// (alta, 23) Por qué se pregunta cada cosa (a quien va por su cuenta: aquí no hay un coach que lo lea)
const POR_QUE = {
  objetivo: 'Para saber qué buscas. Tu plan del primer mes es el mismo; lo que quieras conseguir te ayuda a medir cómo vas.',
  tiempo: 'Con tu experiencia y tus días, la app elige tu plan: si nunca has entrenado fuerza, empiezas con las cuatro semanas de la guía.',
  lugar: 'Para que tu plan lleve ejercicios que puedas hacer donde entrenas y con lo que tienes a mano.',
  salud: 'Son las que dicen si conviene que te vea un médico antes de empezar. Solo las usa la app para eso.',
  lesiones: 'Para tenerlo en cuenta desde el principio. Si algo te molesta al entrenar, apúntalo también en la sesión.',
};

// (alta, 22) El primer paso que le falta (para seguir donde lo dejó). En FBE Equipo, por su clave en sus pasos.
function pasoPendiente(c, salud, pasos) {
  if (!c || c.completado_en) return 0;
  const en = (k) => Math.max(0, pasos.findIndex(([x]) => x === k));
  if (!objetivosDe(c).length) return 0;
  const equipo = pasos.length > 5;
  if (equipo && !(c.inicial?.nacimiento && c.inicial?.sexo && c.inicial?.altura)) return en('tu');
  if (!c.experiencia || !c.dias_semana || !c.minutos_sesion) return en('tiempo');
  if (!c.lugar) return en('lugar');
  if (salud && (c.activo == null || c.enfermedad == null || c.sintomas == null || c.otras == null)) return en('salud');
  return equipo ? en(salud ? 'medidas' : 'comida') : en('lesiones');
}
const NIVEL = { sin_valoracion: 'ok', valorar_antes_vigoroso: 'aviso', valorar_antes: 'aviso', parar_y_valorar: 'alerta' };

// «hoy, 9:30», «ayer, 9:30» o «el 3 sep»
export const fechaCuando = (iso) => { const t = cuando(iso); return /^\d/.test(t) ? `el ${t}` : t; };

export { pendiente };

// Opciones grandes (una sola elegida)
function Opciones({ opciones, valor, alCambiar, etiqueta }) {
  return (
    <div class="opciones" role="group" aria-label={etiqueta}>
      {opciones.map(([v, t]) => <button type="button" key={v} aria-pressed={valor === v ? 'true' : 'false'} onClick={() => alCambiar(valor === v ? null : v)}>{t}</button>)}
    </div>
  );
}

// (3/12/2026) Varias de una lista, como el material (null = ninguna marcada)
function Chips({ id, opciones, valor, alCambiar }) {
  const lista = valor || [];
  return (
    <div class="zonas elegir" role="group" aria-labelledby={id}>
      {opciones.map(([v, t, aria]) => (
        <button type="button" key={v} aria-label={aria} aria-pressed={lista.includes(v) ? 'true' : 'false'}
          onClick={() => { const r = lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]; alCambiar(r.length ? r : null); }}>{t}</button>
      ))}
    </div>
  );
}

// Casillas de una lista, con «Ninguna» (null = sin responder; [] = ninguna)
function Marcar({ id, opciones, valor, alCambiar }) {
  const lista = valor || [];
  return (
    <div class="lista-marcar" role="group" aria-labelledby={id}>
      {opciones.map(([v, t]) => (
        <label class="casilla" key={v}>
          <input type="checkbox" checked={lista.includes(v)} onChange={(e) => { const r = e.currentTarget.checked ? [...lista, v] : lista.filter((x) => x !== v); alCambiar(r.length ? r : null); }} />
          <span>{t}</span>
        </label>
      ))}
      <label class="casilla ninguna">
        <input type="checkbox" checked={Array.isArray(valor) && !valor.length} onChange={(e) => alCambiar(e.currentTarget.checked ? [] : null)} />
        <span>Ninguna de estas</span>
      </label>
    </div>
  );
}

// desde: el paso por el que se abre (FBE Esencial: «Completar la parte de salud» abre en Tu salud)
export function HojaCuestionario({ inicial, salud, darConsentimiento, alCerrar, alGuardar, desde = null }) {
  const { api, atleta } = useApp();
  const pasosDe = (exp) => (esPorSuCuenta(atleta) ? PASOS_ESENCIAL : pasosEquipo(exp));
  // (alta, 22) si lo dejó a medias, sigue donde lo dejó
  const [paso, setPaso] = useState(() => { const ps = pasosDe(inicial?.experiencia); return desde ? Math.max(0, ps.findIndex(([k]) => k === desde)) : pasoPendiente(inicial, salud, ps); });
  const retoma = !desde && !!inicial && !inicial.completado_en && pasoPendiente(inicial, salud, pasosDe(inicial?.experiencia)) > 0;
  const [guardado, setGuardado] = useState(false);
  // (FBE Esencial) quien va por su cuenta: sin coach que lo lea; con él, la app le prepara su plan. (alta, 21) Y más corto:
  // sin lo que solo lee un coach (cuéntalo con tus palabras, otro deporte, la nota de cada lesión, y las alergias si no
  // lleva nutrición)
  const suyo = esPorSuCuenta(atleta);
  const conAlergias = !suyo || conNutricion(atleta);
  // (120) «Tengo la tensión alta», solo si la base ya la admite
  const con120 = useCarga(() => api.tension120().catch(() => null), []);
  const mensaje = (r) => (suyo ? MENSAJE_ESENCIAL : MENSAJE_ATLETA)[r];
  const [f, setF] = useState(() => ({ material: [], ...(inicial || {}), objetivos: objetivosDe(inicial), inicial: { ...(inicial?.inicial || {}) }, salud_extra: { ...(inicial?.salud_extra || {}) } }));
  // (3/12/2026) FBE Equipo: las medidas de partida (van a pesos y medidas; si ya apuntó algo hoy, sale relleno) y sus fotos
  const VACIAS = { peso: '', cintura_cm: '', ...Object.fromEntries(PERIMETROS.map(([k]) => [k, ''])) };
  const [med, setMed] = useState(VACIAS);
  const [haciendoFoto, setHaciendoFoto] = useState(false);
  const [fotos, setFotos] = useState(0);
  useEffect(() => {
    if (suyo || !salud) return;
    let vivo = true;
    Promise.all([api.pesos(atleta.id, 14).catch(() => []), api.medidas(atleta.id).catch(() => [])]).then(([ps, ms]) => {
      if (!vivo) return;
      const hoy = hoyISO(), p = (ps || []).find((x) => x.fecha === hoy), m = (ms || []).find((x) => x.fecha === hoy);
      const txt = (v) => (v == null || v === '' ? '' : String(Number(v)).replace('.', ','));
      setMed((x) => ({ peso: x.peso || txt(p?.kg), ...Object.fromEntries(Object.keys(VACIAS).filter((k) => k !== 'peso').map((k) => [k, x[k] || txt(m?.[k])])) }));
    });
    return () => { vivo = false; };
  }, [salud]);
  const i = f.inicial || {};
  const sx = f.salud_extra || {};
  const setI = (k) => (v) => setF((x) => ({ ...x, inicial: { ...(x.inicial || {}), [k]: v } }));
  const setS = (k) => (v) => setF((x) => ({ ...x, salud_extra: { ...(x.salud_extra || {}), [k]: v } }));
  const PASOS = pasosDe(f.experiencia);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [final, setFinal] = useState(null);
  // La recomendación en cuanto se guarda lo de salud (no hace falta llegar al final para verla)
  const [tras, setTras] = useState(null);
  const [dando, setDando] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const [clave, titulo, campos] = PASOS[paso] || [];
  const deSalud = PASOS_SALUD.includes(clave);
  const ultimo = paso === PASOS.length - 1;

  function falta() {
    if (clave === 'objetivo' && !f.objetivos?.length) return 'Elige al menos un objetivo.';
    if (clave === 'tiempo' && (!f.experiencia || !f.dias_semana || !f.minutos_sesion)) return 'Dinos tu experiencia, cuántos días puedes entrenar y cuánto tiempo.';
    if (clave === 'lugar' && !f.lugar) return 'Elige dónde vas a entrenar.';
    if (clave === 'salud' && salud && (f.activo == null || f.enfermedad == null || f.sintomas == null || f.otras == null)) return 'Responde las cuatro preguntas. Si no te pasa nada de una lista, marca «Ninguna de estas».';
    if (clave === 'lesiones' && salud && (f.lesiones || []).some((l) => !l.zona)) return 'Elige la zona de cada lesión (o quítala).';
    if (clave === 'lesiones' && salud && (sx.lesiones_pasadas || []).some((l) => !l.zona)) return 'Elige la zona de cada lesión de antes (o quítala).';
    if (!suyo) return faltaEquipo(clave, f, { salud, medidas: med });
    return null;
  }

  async function siguiente(e) {
    e.preventDefault();
    setError(null);
    const m = falta();
    if (m) { setError(m); return; }
    // Sin consentimiento, lo de salud no se manda (y el paso se salta); el trastorno de la conducta alimentaria, solo con
    // consentimiento y si lleva nutrición
    const aGuardar = deSalud && !salud ? [] : campos.filter((k) => k !== 'tca' || (salud && conNutricion(atleta) && f.tca != null));
    if (!aGuardar.length && !ultimo) { setPaso(paso + 1); return; }
    const datos = Object.fromEntries(aGuardar.map((k) => [k, k === 'lesiones' ? f.lesiones || [] : f[k] ?? null]));
    setGuardando(true);
    try {
      // (3/12/2026) Las medidas de partida, al peso y las medidas de siempre (del día de hoy)
      if (clave === 'medidas' && salud) {
        const kg = numero(med.peso, 25, 350, 2);
        if (kg != null) await api.guardarPeso(atleta.id, hoyISO(), kg);
        const ms = Object.fromEntries(Object.keys(VACIAS).filter((k) => k !== 'peso').map((k) => [k, numero(med[k], 20, 250, 1)]).filter(([, v]) => v != null));
        if (Object.keys(ms).length) await api.guardarMedidas(atleta.id, hoyISO(), ms);
      }
      const fila = await api.guardarCuestionario(atleta.id, datos, { completar: ultimo });
      // (3/12/2026) Su «por qué ahora», también como «Tu porqué» del perfil (si aún no tiene uno)
      if (clave === 'objetivo' && !suyo && i.porque?.trim()) {
        api.personal().then((pe) => (pe !== undefined && !pe?.porque ? api.guardarPersonal({ ...(pe || {}), porque: i.porque.trim().slice(0, 140) }) : null)).catch(() => null);
      }
      alGuardar?.(fila);  // lo de fuera se pone al día en cada paso (si cierra a medias, al volver ve lo guardado)
      if (clave === 'salud') setTras(fila.resultado && fila.resultado !== 'sin_valoracion' ? fila.resultado : null);
      setGuardado(true);
      if (ultimo) setFinal(fila); else setPaso(paso + 1);
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }

  if (final) {
    return (
      <Hoja titulo="Cuestionario enviado" alCerrar={alCerrar}>
        <div class="pila">
          {final.resultado ? (
            <div class={`resultado-cribado ${NIVEL[final.resultado]}`} role="status">
              <Icono n={final.resultado === 'sin_valoracion' ? 'hecho' : 'alerta'} />
              <p>{mensaje(final.resultado)}</p>
            </div>
          ) : (
            <p>{suyo ? 'Te falta la parte de salud: sin ella, la app no puede prepararte tu plan. Cuando des el consentimiento de datos de salud, complétala desde Hoy o desde Perfil.'
              : 'Tu coach ya tiene tus respuestas. Te falta la parte de salud: cuando des el consentimiento de datos de salud, complétala desde Perfil.'}</p>
          )}
          {suyo && final.resultado === 'sin_valoracion' && <p>Con tus respuestas, la app te prepara tu plan: lo verás en Hoy.</p>}
          {suyo && final.resultado && final.resultado !== 'sin_valoracion' && <QueHacerVistoBueno />}
          {!suyo && sx.sin_cinta && <p class="peq">Cuando tengas una cinta métrica, apunta tu cintura: te lo recordamos en Hoy.</p>}
          <p class="peq secundario">Si algo cambia (una lesión, una medicación nueva, un embarazo…), actualízalo desde Perfil{suyo ? '.' : ': tu coach lo verá.'}</p>
          <button class="btn btn-primario btn-grande" onClick={alCerrar}>Hecho</button>
        </div>
      </Hoja>
    );
  }

  return (
    <Hoja titulo="Tu cuestionario inicial" alCerrar={alCerrar}>
      {haciendoFoto && <NuevaFoto fotos={[]} alCerrar={() => setHaciendoFoto(false)} alSubir={() => { setHaciendoFoto(false); setFotos((n) => n + 1); }} />}
      <form class="pila cuestionario" onSubmit={siguiente} noValidate>
        {hayImagen(imagenPasoCuestionario(clave)) && <Imagen id={imagenPasoCuestionario(clave)} clase="franja-ilu cuestionario-ilu" tamanos="(min-width: 720px) 640px, 100vw" />}
        <div class="pila-s">
          <div class="separa"><strong>{clave === 'lesiones' && !conAlergias ? 'Lesiones' : titulo}</strong><span class="peq secundario num">Paso {paso + 1} de {PASOS.length}</span></div>
          <div class="progreso-barra" role="img" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}><span style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }} /></div>
          {(guardado || retoma) && <span class="peq alta-guardado" role="status"><Icono n="hecho" width="14" height="14" /> {guardado ? 'Guardado. Si lo cierras, sigues aquí la próxima vez.' : 'Sigues donde lo dejaste: lo de antes ya está guardado.'}</span>}
          {suyo && POR_QUE[clave] && <p class="peq secundario alta-porque">{POR_QUE[clave]}</p>}
        </div>

        {clave === 'objetivo' && (
          <>
            <div class="campo"><span class="etq" id="cu-obj">¿Qué quieres conseguir?</span>
              <div class="opciones" role="group" aria-labelledby="cu-obj">
                {OBJETIVOS.map(([v, t]) => {
                  const lista = f.objetivos || [];
                  const i = lista.indexOf(v);
                  return (
                    <button type="button" key={v} aria-pressed={i >= 0 ? 'true' : 'false'}
                      onClick={() => set('objetivos')(i >= 0 ? lista.filter((x) => x !== v) : [...lista, v])}>
                      {hayImagen(imagenObjetivo(v)) && <Imagen id={imagenObjetivo(v)} clase="objetivo-img" tamanos="40px" />}{t}{i === 0 && lista.length > 1 && <span class="chip morado mini objetivo-principal">Principal</span>}
                    </button>
                  );
                })}
              </div>
              <span class="ayuda">Marca todos los que quieras. El primero que marques es el principal.</span></div>
            {!suyo && <div class="campo"><label for="cu-obj-det">Cuéntalo con tus palabras (si quieres)</label>
              <textarea id="cu-obj-det" class="area" maxLength={600} value={f.objetivo_detalle || ''} onInput={(e) => set('objetivo_detalle')(e.currentTarget.value)}
                placeholder="Una marca, una fecha, una prueba, cómo te quieres sentir…" /></div>}
            {!suyo && (
              <>
                <div class="campo"><span class="etq" id="cu-meta">¿Hay una fecha que te importe? (si quieres)</span>
                  <div class="fila-campos">
                    <input class="entrada" aria-label="Qué es" maxLength={120} value={i.meta_que || ''} onInput={(e) => setI('meta_que')(e.currentTarget.value)} placeholder="Una boda, una competición, un viaje…" />
                    <input class="entrada" type="date" aria-label="La fecha" value={i.meta_fecha || ''} onInput={(e) => setI('meta_fecha')(e.currentTarget.value || null)} />
                  </div></div>
                <div class="campo"><label for="cu-porque">¿Por qué ahora? (si quieres)</label>
                  <input id="cu-porque" class="entrada" maxLength={140} value={i.porque || ''} onInput={(e) => setI('porque')(e.currentTarget.value)} placeholder="Lo que te ha hecho dar el paso" />
                  <span class="ayuda">Se guarda también como «Tu porqué» en tu perfil.</span></div>
              </>
            )}
          </>
        )}

        {clave === 'tu' && (
          <>
            <div class="fila-campos">
              <div class="campo"><label for="cu-nac">Fecha de nacimiento</label>
                <input id="cu-nac" class="entrada" type="date" max={hoyISO()} value={i.nacimiento || ''} onInput={(e) => setI('nacimiento')(e.currentTarget.value || null)} /></div>
              <div class="campo"><label for="cu-alt">Altura (cm)</label>
                <input id="cu-alt" class="entrada" inputMode="numeric" maxLength={3} value={i.altura ?? ''} onInput={(e) => setI('altura')(e.currentTarget.value)} placeholder="172" /></div>
            </div>
            <div class="campo"><span class="etq">Sexo</span>
              <Segmentos etiqueta="Sexo" opciones={SEXOS} valor={i.sexo ?? null} alCambiar={setI('sexo')} />
              <span class="ayuda">Lo usan las cifras de fuerza por edad y sexo, la nutrición y las pruebas.</span></div>
            <div class="campo"><label for="cu-prof">¿A qué te dedicas? (si quieres)</label>
              <input id="cu-prof" class="entrada" maxLength={80} value={i.profesion || ''} onInput={(e) => setI('profesion')(e.currentTarget.value)} /></div>
            <div class="campo"><span class="etq">¿Cómo es tu trabajo?</span>
              <Opciones etiqueta="Cómo es tu trabajo" opciones={TRABAJOS} valor={i.trabajo ?? null} alCambiar={setI('trabajo')} /></div>
            <div class="campo"><span class="etq">¿Cómo es tu horario?</span>
              <Opciones etiqueta="Cómo es tu horario" opciones={HORARIOS} valor={i.horario ?? null} alCambiar={setI('horario')} /></div>
            <div class="campo"><span class="etq">¿Cuántos pasos das al día?</span>
              <Opciones etiqueta="Pasos al día" opciones={PASOS_DIA} valor={i.pasos ?? null} alCambiar={setI('pasos')} /></div>
            <div class="campo"><span class="etq">¿Cuántas horas duermes?</span>
              <Segmentos etiqueta="Horas de sueño" opciones={SUENO} valor={i.sueno ?? null} alCambiar={setI('sueno')} /></div>
            <div class="campo"><span class="etq">¿Qué tal duermes?</span>
              <Segmentos etiqueta="Qué tal duermes" opciones={CALIDAD_SUENO} valor={i.sueno_calidad ?? null} alCambiar={setI('sueno_calidad')} /></div>
            <div class="campo"><span class="etq">¿Cuánto estrés llevas últimamente?</span>
              <Segmentos etiqueta="Estrés últimamente" opciones={ESTRES} valor={i.estres ?? null} alCambiar={setI('estres')} /></div>
          </>
        )}

        {clave === 'tiempo' && (
          <>
            <div class="campo"><span class="etq">¿Cuánto tiempo llevas entrenando fuerza?</span>
              <Opciones etiqueta="Experiencia entrenando fuerza" opciones={EXPERIENCIA} valor={f.experiencia ?? null} alCambiar={set('experiencia')} /></div>
            {!suyo && f.experiencia && f.experiencia !== 'ninguna' && (
              <>
                <div class="campo"><span class="etq">¿Entrenas ahora?</span>
                  <Opciones etiqueta="Entrenas ahora" opciones={ENTRENA_AHORA} valor={i.entrena_ahora ?? null} alCambiar={setI('entrena_ahora')} /></div>
                <div class="campo"><span class="etq" id="cu-como">¿Cómo has entrenado hasta ahora?</span>
                  <Chips id="cu-como" opciones={COMO_ENTRENO} valor={i.como} alCambiar={setI('como')} />
                  <input class="entrada" aria-label="Qué rutina seguías" maxLength={300} value={i.rutina_previa || ''} onInput={(e) => setI('rutina_previa')(e.currentTarget.value)} placeholder="¿Qué rutina seguías? (si quieres)" /></div>
              </>
            )}
            <div class="campo"><span class="etq">¿Cuántos días a la semana puedes entrenar?</span>
              <Segmentos etiqueta="Días a la semana" opciones={[1, 2, 3, 4, 5, 6, 7].map((n) => [n, String(n)])} valor={f.dias_semana ?? null} alCambiar={set('dias_semana')} />
              {suyo && f.experiencia === 'ninguna' && f.dias_semana > 2 && (
                <span class="nota alta-dos-dias" role="note">Empiezas con dos días, como en la guía: es lo que mejor funciona el primer mes. Desde la semana 5 puedes pasar a tres desde Hoy.</span>
              )}</div>
            {!suyo && (
              <>
                <div class="campo"><span class="etq" id="cu-dias">¿Qué días te vienen bien?</span>
                  <Chips id="cu-dias" opciones={DIAS.map(([k, t]) => [k, k, t])} valor={i.dias} alCambiar={setI('dias')} /></div>
                <div class="campo"><span class="etq">¿A qué hora sueles poder?</span>
                  <Segmentos etiqueta="A qué hora sueles poder" opciones={HORAS} valor={i.hora ?? null} alCambiar={setI('hora')} /></div>
              </>
            )}
            <div class="campo"><span class="etq">¿Cuántos minutos por sesión?</span>
              <Segmentos etiqueta="Minutos por sesión" opciones={MINUTOS.map((n) => [n, String(n), `${n} minutos`])} valor={f.minutos_sesion ?? null} alCambiar={set('minutos_sesion')} />
              <span class="ayuda">Con el calentamiento incluido.</span></div>
            {!suyo && <div class="campo"><label for="cu-dep">¿Haces otro deporte? (si quieres)</label>
              <input id="cu-dep" class="entrada" maxLength={200} value={f.otros_deportes || ''} onInput={(e) => set('otros_deportes')(e.currentTarget.value)} placeholder="Pádel los domingos, corro 2 días…" /></div>}
          </>
        )}

        {clave === 'lugar' && (
          <>
            <div class="campo"><span class="etq">¿Dónde vas a entrenar?</span>
              <Opciones etiqueta="Dónde vas a entrenar" opciones={LUGARES} valor={f.lugar ?? null} alCambiar={set('lugar')} /></div>
            <div class="campo"><span class="etq" id="cu-mat">¿Qué material tienes a mano?</span>
              <div class="zonas elegir" role="group" aria-labelledby="cu-mat">
                {MATERIAL.map(([v, t]) => (
                  <button type="button" key={v} class="alta-mat-b" aria-pressed={f.material?.includes(v) ? 'true' : 'false'}
                    onClick={() => set('material')(f.material?.includes(v) ? f.material.filter((x) => x !== v) : [...(f.material || []), v])}><DibujoMaterial v={v} />{t}</button>
                ))}
              </div>
              <span class="ayuda">Marca todo lo que puedas usar. Así {suyo ? 'tu plan lleva' : 'tu coach elige'} ejercicios que puedas hacer.</span></div>
            {!suyo && ['casa', 'gimnasio_basico'].includes(f.lugar) && (
              <div class="campo"><label for="cu-manc">¿Hasta cuántos kilos llegan tus mancuernas o kettlebells?</label>
                <input id="cu-manc" class="entrada" inputMode="decimal" maxLength={5} value={i.mancuernas_max ?? ''} onInput={(e) => setI('mancuernas_max')(e.currentTarget.value)} placeholder="Por ejemplo, 20" /></div>
            )}
          </>
        )}

        {clave === 'fuerza' && (
          <>
            <p class="peq secundario">Todo es opcional. Tu mejor serie de las últimas semanas, en kilos y repeticiones: con ella, tu coach puede poner tus primeras cargas sin una semana de tanteo.</p>
            {BASICOS.map(([k, t]) => {
              const x = i.series?.[k] || {};
              const cambiar = (c, v) => setI('series')({ ...(i.series || {}), [k]: { ...x, [c]: v } });
              return (
                <div class="campo" key={k}><span class="etq">{t}</span>
                  <div class="fila-campos">
                    <input class="entrada" inputMode="decimal" maxLength={6} disabled={!!x.no} aria-label={k === 'dominadas' ? 'Dominadas: lastre en kilos (0 si sin nada)' : `${t}: kilos`}
                      value={x.kg ?? ''} onInput={(e) => cambiar('kg', e.currentTarget.value)} placeholder={k === 'dominadas' ? 'Lastre (kg)' : 'Kilos'} />
                    <input class="entrada" inputMode="numeric" maxLength={2} disabled={!!x.no} aria-label={`${t}: repeticiones`}
                      value={x.reps ?? ''} onInput={(e) => cambiar('reps', e.currentTarget.value)} placeholder="Repeticiones" />
                  </div>
                  <div class="fila-envolver">
                    <label class="casilla"><input type="checkbox" checked={!!x.no} onChange={(e) => cambiar('no', e.currentTarget.checked)} /><span>No lo hago</span></label>
                    {k === 'dominadas' && <label class="casilla"><input type="checkbox" checked={!!x.goma} disabled={!!x.no} onChange={(e) => cambiar('goma', e.currentTarget.checked)} /><span>Con goma</span></label>}
                  </div></div>
              );
            })}
            <div class="campo"><label for="cu-gus">¿Qué ejercicios te gustan?</label>
              <input id="cu-gus" class="entrada" maxLength={300} value={i.gustan || ''} onInput={(e) => setI('gustan')(e.currentTarget.value)} /></div>
            <div class="campo"><label for="cu-nogus">¿Hay alguno que no soportes o que te moleste?</label>
              <input id="cu-nogus" class="entrada" maxLength={300} value={i.no_gustan || ''} onInput={(e) => setI('no_gustan')(e.currentTarget.value)} /></div>
          </>
        )}

        {deSalud && !salud && (
          <div class="panel panel-pad pila-s">
            <p>Esta parte es sobre tu salud: para responderla hace falta tu consentimiento de datos de salud.</p>
            <p class="peq secundario">{TEXTO_CONSENTIMIENTO_SALUD}{suyo ? ' En FBE Esencial, «mi coach» es Pelayo Fernández Cidón (FBE), que responde de tus datos.' : ''}</p>
            <button type="button" class="btn btn-primario" disabled={dando} onClick={async () => { setDando(true); try { await darConsentimiento(); } catch (err) { setError(err.message); } finally { setDando(false); } }}>Dar consentimiento</button>
            <span class="peq terciario">{suyo ? 'Sin esta parte, la app no puede prepararte tu plan.' : 'O sigue sin responderla: tu coach verá el resto.'}</span>
          </div>
        )}

        {clave === 'salud' && salud && (
          <>
            <p class="peq secundario">Son las preguntas que recomienda el American College of Sports Medicine para saber si conviene que te vea un médico antes de empezar o de subir la intensidad. No sustituyen a una consulta médica.</p>
            <div class="campo"><span class="etq">¿Haces ejercicio de forma regular desde hace al menos 3 meses?</span>
              <Segmentos etiqueta="Ejercicio regular desde hace 3 meses" opciones={SI_NO} valor={f.activo ?? null} alCambiar={set('activo')} />
              <span class="ayuda">Ejercicio planificado: al menos 3 días a la semana, 30 minutos o más, con un esfuerzo en el que respiras más rápido pero aún puedes hablar.</span></div>
            <div class="campo"><span class="etq">¿Te ha diagnosticado un médico alguna enfermedad del corazón o de las arterias, diabetes o una enfermedad del riñón?</span>
              <Segmentos etiqueta="Enfermedad diagnosticada" opciones={SI_NO} valor={f.enfermedad ?? null} alCambiar={set('enfermedad')} />
              <span class="ayuda">Por ejemplo: infarto, angina, arritmia, insuficiencia cardiaca, ictus, enfermedad arterial de las piernas, diabetes tipo 1 o 2, insuficiencia renal. La tensión alta o el colesterol, solos, no cuentan aquí (si tomas medicación, dilo más abajo).</span></div>
            {f.enfermedad && (
              <div class="campo"><label for="cu-enf">¿Cuál?</label>
                <input id="cu-enf" class="entrada" maxLength={300} value={f.enfermedad_detalle || ''} onInput={(e) => set('enfermedad_detalle')(e.currentTarget.value)} /></div>
            )}
            <div class="campo"><span class="etq" id="cu-sint">¿Has notado alguna de estas cosas, en reposo o al esforzarte?</span>
              <Marcar id="cu-sint" opciones={SINTOMAS} valor={f.sintomas ?? null} alCambiar={set('sintomas')} /></div>
            {f.sintomas?.length > 0 && (
              <div class="nota-coach alerta-suave" role="note"><Icono n="alerta" /><div>Si ahora mismo tienes dolor en el pecho o te falta mucho el aire, llama al 112. Si no, sigue: al terminar te decimos qué hacer.</div></div>
            )}
            <div class="campo"><span class="etq" id="cu-otras">¿Te pasa alguna de estas?</span>
              <Marcar id="cu-otras" opciones={otrasDe(con120.datos === true || (f.otras || []).includes('tension_alta'))} valor={f.otras ?? null} alCambiar={set('otras')} /></div>
            {f.otras?.includes('medicacion') && (
              <div class="campo"><label for="cu-med">¿Qué medicación y para qué?</label>
                <input id="cu-med" class="entrada" maxLength={300} value={f.medicacion_detalle || ''} onInput={(e) => set('medicacion_detalle')(e.currentTarget.value)} placeholder="Nombre, dosis y para qué la tomas" /></div>
            )}
            {!suyo && (
              <>
                <div class="campo"><span class="etq">Operaciones de antes, de cualquier fecha (si has tenido)</span>
                  <div class="pila-s">
                    {(sx.cirugias || []).map((c, k) => {
                      const cambiar = (cl, v) => setS('cirugias')(sx.cirugias.map((y, j) => (j === k ? { ...y, [cl]: v } : y)));
                      return (
                        <div class="fila-campos" key={k}>
                          <input class="entrada" aria-label={`Operación ${k + 1}: cuál`} maxLength={120} value={c.que || ''} onInput={(e) => cambiar('que', e.currentTarget.value)} placeholder="Cuál" />
                          <div class="separa">
                            <input class="entrada" inputMode="numeric" aria-label={`Operación ${k + 1}: año`} maxLength={4} value={c.anio ?? ''} onInput={(e) => cambiar('anio', e.currentTarget.value)} placeholder="Año" />
                            <button type="button" class="btn btn-icono plano" aria-label={`Quitar la operación ${k + 1}`} onClick={() => setS('cirugias')(sx.cirugias.filter((_, j) => j !== k))}><Icono n="basura" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {(sx.cirugias || []).length < 10 && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setS('cirugias')([...(sx.cirugias || []), { que: '', anio: '' }])}><Icono n="mas" /> Añadir una operación</button>}</div>
                <div class="campo"><span class="etq">¿A tu padre, tu madre o un hermano le dio un infarto o murió de repente antes de los 55 años (hombres) o de los 65 (mujeres)?</span>
                  <Segmentos etiqueta="Infarto o muerte súbita en la familia" opciones={FAMILIA} valor={sx.familia_cv ?? null} alCambiar={setS('familia_cv')} /></div>
                <div class="campo"><label for="cu-fam">Otras enfermedades en tu familia que quieras contarnos (si quieres)</label>
                  <input id="cu-fam" class="entrada" maxLength={300} value={sx.familia_otras || ''} onInput={(e) => setS('familia_otras')(e.currentTarget.value)} /></div>
                <div class="campo"><span class="etq">¿Fumas o vapeas?</span>
                  <Segmentos etiqueta="Fumas o vapeas" opciones={TABACO} valor={sx.tabaco ?? null} alCambiar={setS('tabaco')} /></div>
                <div class="campo"><span class="etq">¿Cuántos días a la semana bebes alcohol?</span>
                  <Segmentos etiqueta="Días a la semana con alcohol" opciones={ALCOHOL} valor={sx.alcohol ?? null} alCambiar={setS('alcohol')} /></div>
              </>
            )}
          </>
        )}

        {clave === 'lesiones' && tras && (
          <div class={`resultado-cribado ${NIVEL[tras]}`} role="status"><Icono n="alerta" /><p>{mensaje(tras)}</p></div>
        )}

        {clave === 'lesiones' && salud && (
          <>
            <div class="campo"><span class="etq">{suyo ? '¿Tienes alguna lesión o molestia?' : '¿Tienes alguna lesión o molestia que tu coach deba conocer?'}</span>
              {!(f.lesiones || []).length && <span class="peq terciario">Ninguna. Si tienes alguna, añádela.</span>}
              <div class="pila-s">
                {(f.lesiones || []).map((l, i) => {
                  const cambiar = (k, v) => set('lesiones')(f.lesiones.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                  return (
                    <div class="lesion" key={i}>
                      <div class="separa">
                        <select class="selector" aria-label={`Zona de la lesión ${i + 1}`} value={l.zona || ''} onChange={(e) => cambiar('zona', e.currentTarget.value || null)}>
                          <option value="">Elige la zona</option>
                          {ZONAS_LESION.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                        </select>
                        <button type="button" class="btn btn-icono plano" aria-label={`Quitar la lesión ${i + 1}`} onClick={() => set('lesiones')(f.lesiones.filter((_, j) => j !== i))}><Icono n="basura" /></button>
                      </div>
                      <Segmentos etiqueta={`Cuánto te limita la lesión ${i + 1}`} opciones={LIMITA.map((t, k) => [k, t])} valor={l.limita ?? 0} alCambiar={(v) => cambiar('limita', v ?? 0)} />
                      {!suyo && <input class="entrada" aria-label={`Nota de la lesión ${i + 1}`} maxLength={200} value={l.nota || ''} onInput={(e) => cambiar('nota', e.currentTarget.value)} placeholder="Qué pasó, qué movimientos te molestan…" />}
                    </div>
                  );
                })}
              </div>
              {(f.lesiones || []).length < 10 && (
                <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => set('lesiones')([...(f.lesiones || []), { zona: null, limita: 0, nota: '' }])}><Icono n="mas" /> Añadir una lesión o molestia</button>
              )}
            </div>
            {!suyo && (
              <>
                <div class="campo"><span class="etq">Lesiones de antes, ya curadas (si has tenido)</span>
                  <div class="pila-s">
                    {(sx.lesiones_pasadas || []).map((l, k) => {
                      const cambiar = (cl, v) => setS('lesiones_pasadas')(sx.lesiones_pasadas.map((y, j) => (j === k ? { ...y, [cl]: v } : y)));
                      return (
                        <div class="lesion" key={k}>
                          <div class="separa">
                            <select class="selector" aria-label={`Zona de la lesión de antes ${k + 1}`} value={l.zona || ''} onChange={(e) => cambiar('zona', e.currentTarget.value || null)}>
                              <option value="">Elige la zona</option>
                              {ZONAS_LESION.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                            </select>
                            <button type="button" class="btn btn-icono plano" aria-label={`Quitar la lesión de antes ${k + 1}`} onClick={() => setS('lesiones_pasadas')(sx.lesiones_pasadas.filter((_, j) => j !== k))}><Icono n="basura" /></button>
                          </div>
                          <div class="fila-campos">
                            <input class="entrada" inputMode="numeric" maxLength={4} aria-label={`Año de la lesión de antes ${k + 1}`} value={l.anio ?? ''} onInput={(e) => cambiar('anio', e.currentTarget.value)} placeholder="Año" />
                            <label class="casilla"><input type="checkbox" checked={!!l.paro} onChange={(e) => cambiar('paro', e.currentTarget.checked)} /><span>Me hizo dejar de entrenar más de un mes</span></label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {(sx.lesiones_pasadas || []).length < 10 && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setS('lesiones_pasadas')([...(sx.lesiones_pasadas || []), { zona: null, anio: '', paro: false }])}><Icono n="mas" /> Añadir una lesión de antes</button>}</div>
                <div class="campo"><span class="etq">¿Te está tratando alguien ahora (médico, fisio)?</span>
                  <Segmentos etiqueta="Te está tratando alguien ahora" opciones={SI_NO} valor={sx.tratando ?? null} alCambiar={setS('tratando')} />
                  {sx.tratando && <input class="entrada" aria-label="Qué te ha dicho" maxLength={300} value={sx.tratamiento || ''} onInput={(e) => setS('tratamiento')(e.currentTarget.value)} placeholder="¿Qué te ha dicho? (si quieres)" />}</div>
              </>
            )}
            {conAlergias && <div class="campo"><label for="cu-ale">Alergias o intolerancias alimentarias (si tienes)</label>
              <input id="cu-ale" class="entrada" maxLength={300} value={f.alergias || ''} onInput={(e) => set('alergias')(e.currentTarget.value)} placeholder="Lactosa, frutos secos…" /></div>}
          </>
        )}

        {clave === 'medidas' && salud && (
          <>
            <div class="fila-campos">
              <div class="campo"><label for="cu-peso">Peso de hoy (kg)</label>
                <input id="cu-peso" class="entrada" inputMode="decimal" maxLength={6} value={med.peso} onInput={(e) => { const v = e.currentTarget.value; setMed((x) => ({ ...x, peso: v })); }} placeholder="72,5" /></div>
              <div class="campo"><label for="cu-cin">Cintura (cm)</label>
                <input id="cu-cin" class="entrada" inputMode="decimal" maxLength={5} disabled={!!sx.sin_cinta} value={med.cintura_cm} onInput={(e) => { const v = e.currentTarget.value; setMed((x) => ({ ...x, cintura_cm: v })); }} placeholder="84" /></div>
            </div>
            <span class="ayuda">El peso, mejor por la mañana, después de ir al baño y antes de comer. La cintura, a medio camino entre la última costilla y la parte de arriba del hueso de la cadera, al final de soltar el aire.</span>
            <label class="casilla"><input type="checkbox" checked={!!sx.sin_cinta} onChange={(e) => setS('sin_cinta')(e.currentTarget.checked || null)} /><span>No tengo cinta ahora</span></label>
            <div class="campo"><span class="etq">Otras medidas (si quieres)</span>
              <div class="rejilla-campos">
                {PERIMETROS.map(([k, t]) => (
                  <div class="campo" key={k}><label for={`cu-${k}`}>{t} (cm)</label>
                    <input id={`cu-${k}`} class="entrada" inputMode="decimal" maxLength={5} value={med[k]} onInput={(e) => { const v = e.currentTarget.value; setMed((x) => ({ ...x, [k]: v })); }} /></div>
                ))}
              </div></div>
            <div class="campo"><label for="cu-grasa">Porcentaje de grasa, si lo sabes</label>
              <input id="cu-grasa" class="entrada" inputMode="decimal" maxLength={4} value={sx.grasa ?? ''} onInput={(e) => setS('grasa')(e.currentTarget.value)} placeholder="18" />
              {sx.grasa != null && sx.grasa !== '' && <Segmentos etiqueta="Cómo se midió la grasa" opciones={METODOS_GRASA} valor={sx.grasa_metodo ?? null} alCambiar={setS('grasa_metodo')} />}</div>
            <div class="campo"><span class="etq">Fotos de partida (si quieres)</span>
              <span class="ayuda">De frente, de perfil y de espalda, con la cámara guiada. Solo las veis tú y tu coach.</span>
              <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setHaciendoFoto(true)}><Icono n="camara" /> {fotos ? `Hacer otra (${fotos} ${fotos === 1 ? 'hecha' : 'hechas'})` : 'Hacer las fotos'}</button></div>
          </>
        )}

        {clave === 'comida' && (
          <>
            <div class="campo"><span class="etq">¿Cuántas comidas haces al día?</span>
              <Segmentos etiqueta="Comidas al día" opciones={COMIDAS} valor={i.comidas ?? null} alCambiar={setI('comidas')} /></div>
            <div class="campo"><span class="etq" id="cu-sup">¿Tomas algún suplemento?</span>
              <Chips id="cu-sup" opciones={SUPLEMENTOS} valor={i.suplementos} alCambiar={setI('suplementos')} />
              {(i.suplementos || []).includes('otro') && <input class="entrada" aria-label="Qué otro suplemento" maxLength={120} value={i.suplementos_otro || ''} onInput={(e) => setI('suplementos_otro')(e.currentTarget.value)} placeholder="¿Cuál?" />}</div>
            <div class="campo"><span class="etq">¿Sigues alguna forma de comer?</span>
              <Opciones etiqueta="Forma de comer" opciones={FORMA_COMER} valor={i.forma ?? null} alCambiar={setI('forma')} />
              {i.forma === 'otra' && <input class="entrada" aria-label="Qué forma de comer" maxLength={80} value={i.forma_otra || ''} onInput={(e) => setI('forma_otra')(e.currentTarget.value)} placeholder="¿Cuál?" />}</div>
            {conNutricion(atleta) && (
              <>
                <div class="campo"><span class="etq">¿Dónde comes entre semana?</span>
                  <Opciones etiqueta="Dónde comes entre semana" opciones={DONDE_COME} valor={i.donde_come ?? null} alCambiar={setI('donde_come')} /></div>
                <div class="campo"><span class="etq">¿Quién cocina en casa?</span>
                  <Segmentos etiqueta="Quién cocina en casa" opciones={COCINA} valor={i.cocina ?? null} alCambiar={setI('cocina')} /></div>
                <div class="campo"><label for="cu-horas">¿A qué horas sueles comer? (si quieres)</label>
                  <input id="cu-horas" class="entrada" maxLength={120} value={i.horas || ''} onInput={(e) => setI('horas')(e.currentTarget.value)} placeholder="Desayuno a las 7, comida a las 14…" /></div>
                <div class="campo"><span class="etq">¿Cuántas veces a la semana comes fuera o pides comida?</span>
                  <Segmentos etiqueta="Veces a la semana que comes fuera" opciones={FUERA} valor={i.fuera ?? null} alCambiar={setI('fuera')} /></div>
                <div class="campo"><span class="etq">¿Picas entre horas?</span>
                  <Segmentos etiqueta="Picas entre horas" opciones={PICOTEO} valor={i.picoteo ?? null} alCambiar={setI('picoteo')} /></div>
                <div class="campo"><span class="etq">¿Cuánta agua bebes al día?</span>
                  <Segmentos etiqueta="Agua al día" opciones={AGUA} valor={i.agua ?? null} alCambiar={setI('agua')} /></div>
                <div class="campo"><label for="cu-nocome">Alimentos que no te gustan o no comes (si quieres)</label>
                  <input id="cu-nocome" class="entrada" maxLength={300} value={i.no_come || ''} onInput={(e) => setI('no_come')(e.currentTarget.value)} /></div>
                {salud && <div class="campo"><span class="etq">¿Tienes o has tenido un trastorno de la conducta alimentaria?</span>
                  <Segmentos etiqueta="Trastorno de la conducta alimentaria" opciones={SI_NO} valor={f.tca ?? null} alCambiar={set('tca')} />
                  <span class="ayuda">Anorexia, bulimia, atracones u otro. Es un dato de salud: solo lo veis tú y tu coach.</span></div>}
              </>
            )}
          </>
        )}

        {error && <div class="error" role="alert">{error}</div>}
        <div class="fila-botones">
          {paso > 0 && <button type="button" class="btn" onClick={() => { setError(null); setPaso(paso - 1); }}><Icono n="atras" /> Atrás</button>}
          <button class="btn btn-primario btn-grande" disabled={guardando}>{guardando ? 'Guardando…' : ultimo ? (suyo ? 'Enviar' : 'Enviar a tu coach') : 'Siguiente'}</button>
        </div>
      </form>
    </Hoja>
  );
}

// (alta, 26) Tras un cribado que pide valoración: con calma y qué hacer exactamente
export function QueHacerVistoBueno() {
  return (
    <div class="pila-s alta-que-hacer">
      <p class="peq secundario">No es un diagnóstico: es la prudencia que recomienda el American College of Sports Medicine antes de empezar a entrenar.</p>
      <strong>Qué hacer ahora</strong>
      <ol class="alta-pasos-vb">
        <li>Pide cita con tu médico de cabecera y cuéntale que vas a empezar a entrenar fuerza dos días a la semana.</li>
        <li>O haz una <a href={`${WEB_FBE}/puesta-a-punto.html`} target="_blank" rel="noopener">Puesta a punto con Pelayo</a>, médico internista.</li>
        <li>Cuando tengas el visto bueno, márcalo en Hoy: Pelayo lo confirma y la app te prepara tu plan.</li>
      </ol>
    </div>
  );
}

// (v0.208) La tarjeta de Hoy, en CuestionarioTarjeta.jsx (la hoja del cuestionario se carga al abrirla)
export { TarjetaCuestionario } from './CuestionarioTarjeta.jsx';

// Fila de Perfil
export function FilaCuestionario({ salud, recargarConsentimientos }) {
  const { api, atleta, aviso } = useApp();
  const c = useCarga(() => api.cuestionario(atleta.id).catch(() => null), [atleta.id]);
  const [abierto, setAbierto] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const d = c.datos;
  return (
    <li class="panel-pad pila-s">
      <div class="separa">
        <div class="fila-ios-izq"><IcoIos n="pregunta" tono={!d?.completado_en || pendiente(d) ? 'aviso' : ''} /><div><div>Tu cuestionario inicial</div>
          <div class="peq terciario">{d?.completado_en ? `Enviado ${fechaCuando(d.completado_en)}${pendiente(d) ? (esPorSuCuenta(atleta) ? '. Toca actualizarlo' : '. Tu coach te pide que lo actualices') : ''}` : d ? 'Empezado, sin enviar' : 'Sin rellenar'}</div></div></div>
        <button class={`btn btn-peq ${!d?.completado_en || pendiente(d) ? 'btn-primario' : ''}`} disabled={c.cargando && !d} onClick={() => setAbierto(true)}>{d?.completado_en ? 'Revisar' : d ? 'Seguir' : 'Rellenar'}</button>
      </div>
      {/* Sin consentimiento de salud (por ejemplo, tras retirarlo), lo de salud que ya estaba se puede borrar */}
      {!salud && conSalud(d) && (!borrar
        ? <button class="btn-texto peq" style="justify-self:start" onClick={() => setBorrar(true)}>Borrar mis respuestas de salud</button>
        : <div class="nota pila-s"><span>Se borra lo que contaste de tu salud, lesiones y alergias.{esPorSuCuenta(atleta) ? ' La app dejará de tenerlo en cuenta.' : ' Tu coach dejará de verlo.'}</span>
            <span class="fila"><button class="btn btn-peq" onClick={() => setBorrar(false)}>Cancelar</button>
              <button class="btn btn-peq btn-peligro" onClick={async () => { try { await api.borrarSaludCuestionario(atleta.id); setBorrar(false); c.recargar(true); aviso('Respuestas de salud borradas'); } catch (e) { aviso(e.message, 'error'); } }}>Borrar</button></span></div>)}
      {abierto && (
        <HojaCuestionario inicial={d} salud={salud} darConsentimiento={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos(); }}
          alCerrar={() => setAbierto(false)} alGuardar={() => c.recargar(true)} />
      )}
    </li>
  );
}
