// (3/12/2026, capítulo de sobrecarga progresiva, entrega 1) «¿Estoy progresando?», a la vista: el estado de un ejercicio
// (en su tarjeta de la sesión y en Progreso) y la línea de antes de empezarlo (que hoy sube de peso, o cómo hacer cada
// repetición). Las reglas, en logica/progresar.js. Las dos apps.
import { useEffect } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { fichaDeEjercicio } from '../../datos/guias.js';
import { fichaParaLeer } from '../../logica/guias.js';
import { tipoDe } from '../../logica/seleccion.js';
import { hoyISO } from '../../logica/fechas.js';
import { estadoProgreso, subeDePesoHoy, pistaEjecucion, clavePista, vistasDe, trasVerla, pideIntencion, piensaMovimiento, LINEA_IMPULSO } from '../../logica/progresar.js';

const ICONO = { subiendo: 'arriba', impulso: 'reiniciar', igual: 'menos', atascado: 'reloj' };
const TONO = { subiendo: 'ok', impulso: 'info', igual: '', atascado: 'aviso' };
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: puede salir alguna vez más */ } };

// El estado, en una pastilla. e: lo de estadoProgreso()
export function ChipEstado({ e }) {
  if (!e) return null;
  const cuanto = e.estado === 'atascado' ? `, ${e.semanas} semanas sin mejorar tu marca` : e.estado === 'igual' && e.semanas ? `, ${e.semanas} semanas con la misma marca` : '';
  return <span class={`chip chip-estado ${TONO[e.estado]}`} data-estado={e.estado} aria-label={`Cómo vas en este ejercicio: ${e.texto.toLowerCase()}${cuanto}`}><Icono n={ICONO[e.estado]} />{e.texto}</span>;
}

// En Progreso, junto a la gráfica de fuerza de un ejercicio: su estado (del historial guardado en el móvil)
// atletaId: de quién es (en la ficha del coach no hay «atleta» en la app: se le pasa el de la ficha)
export function EstadoEjercicio({ ejercicioId, atletaId = null }) {
  const { api, atleta } = useApp();
  const id = atletaId || atleta?.id || null;
  const hoy = hoyISO();
  const r = useCarga(() => (ejercicioId && id ? api.historialEjercicio(id, ejercicioId).then((x) => estadoProgreso(x?.series || [], { hoy })).catch(() => null) : Promise.resolve(null)), [id, ejercicioId], { recuerdo: `estado-ej:${id}:${ejercicioId}` });
  if (!r.datos) return null;
  return <p class="mini estado-ejercicio"><ChipEstado e={r.datos} />{r.datos.estado === 'impulso' && <span>{LINEA_IMPULSO}</span>}</p>;
}

// En la tarjeta del ejercicio, antes de su primera serie (como mucho una línea): que hoy sube de peso, o cómo hacer cada
// repetición (la indicación de su ficha en los pequeños; subir con intención o pensar en el movimiento en los grandes).
//   ej: el ejercicio que hace; pauta: la suya; kgHoy: el peso que le propone hoy; ultimas: lo de la última vez
export function PistaProgresar({ ej, pauta, kgHoy = null, ultimas = null, sesionId }) {
  const { atleta, backend, propio } = useApp();
  const sube = subeDePesoHoy({ kgHoy, antes: ultimas?.series || [] });
  const conFicha = !sube && !!ej?.id && !ej.por_tiempo && tipoDe(ej) !== 'basico';
  const fbe = useCarga(() => (conFicha ? fichaDeEjercicio({ backend }, ej.id).catch(() => null) : Promise.resolve(null)), [ej?.id, conFicha], { recuerdo: conFicha ? `ficha-fbe:${ej.id}` : null });
  const atencion = fbe.datos ? fichaParaLeer(fbe.datos.ficha).atencion : '';
  const k = (clave) => clavePista(clave, { atletaId: atleta?.id, ejercicioId: ej?.id });
  const vistas = { atencion: vistasDe(leer(k('atencion')), sesionId), intencion: vistasDe(leer(k('intencion')), sesionId), movimiento: vistasDe(leer(k('movimiento')), sesionId) };
  const esperando = conFicha && fbe.cargando && !fbe.datos && (pideIntencion(ej) || piensaMovimiento(ej, pauta));
  const p = sube || esperando ? null : pistaEjecucion({ ejercicio: ej, pauta, atencion, vistas });
  // se cuenta al verla (una vez por sesión y ejercicio)
  useEffect(() => { if (p && atleta?.id && sesionId) guardar(k(p.clave), trasVerla(leer(k(p.clave)), sesionId)); }, [p?.clave, ej?.id, sesionId]);
  if (!atleta?.id || propio || !ej) return null;
  if (sube) return <p class="pista-progresar" data-pista="impulso"><Icono n="arriba" /><span>{LINEA_IMPULSO}</span></p>;
  if (!p) return null;
  return <p class="pista-progresar" data-pista={p.clave}><Icono n={p.clave === 'atencion' ? 'diana' : 'rayo'} /><span>{p.titulo && <strong>{p.titulo}. </strong>}{p.texto}</span></p>;
}
