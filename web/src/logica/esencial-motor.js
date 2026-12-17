// FBE Esencial (tanda 3): la propuesta del motor para la semana siguiente de quien va por su cuenta, lista para guardar.
// Lógica pura (sin base de datos); se carga solo cuando hace falta (con el motor entero). La usa api.prepararSemanaEsencial.
import { seriesCalibradas } from './calibracion.js';
import { puedeTecnicas, tecnicaArbol } from './tecnica-arbol.js';
import { proponerSemana, entradaDesdeBloque, pautasDeSemana, paraElMotor, leerGuardadas, notaDeSemana, claseParaNota, emparejar, saltoDe } from './motor/index.js';
import { reglasVueltaEsencial, segundaSemanaVuelta } from './constancia.js';
import { semanaDesdePropuesta, planchaDeLaSemana, planchaEnTope, estancado, kilosBajada, planchaBajada, ESTANCADO } from './esencial-semana.js';
import { num } from './calculos.js';
import { estadoZonas } from './dolor.js';
import { frenosSemana, notaFrenos, zonasAjustadas, textoFreno, textoVuelta, USO } from './dolor-sesion.js';
import { cargaDe } from './zonas-ejercicio.js';
import { consejoPreparacion } from './preparacion.js';
import { atascado, marcaDe, supera, pasoArbol, textoPaso, lineaRevision, claveEspera, esperaVencida } from './arbol.js';
import { vinoPoco, recuperaMal, pasoMenos, leFaltaApuntar, sabeHacerlo, seSaltaMas, vaPeor, mayoriaLejos, claveMenos, clavePunto, claveTecnica, VOL_ARBOL,
  textoMenos, textoVuelve, textoApunta, preguntaTecnica, textoMas, textoPeor, lineaVolumen, LINEA_COME } from './arbol-volumen.js';
import { pautadoPorGrupo, valorDeRango, rangoNivel, nivelVolumen, cuentaSerie, esGrande as esGrandeVol } from './volumen.js';
import { pesoPartida, rpeObjetivoDe, textoPartidaPorque } from './primer-dia.js';
import { cortosSemana, NOTA_CORTOS, textoVueltaCorto } from './descanso-corto.js';
import { seguidasDelMusculo, pasoSeparar, sesionParaSerie, claveSeparar, claveReparto, textoSeparar, textoEscalon, textoTecho } from './arbol-reparto.js';

// ---------- (v0.259, D9, P: 'descarga_senales') Una descarga por señales, si llega antes que la de su plantilla ----------
// Dos semanas seguidas (la que acaba y la anterior) con la mitad o más de sus sesiones contestadas en «regular» o «mal» (o
// día flojo o difícil de las tres preguntas) y las marcas cayendo: dos o más de sus ejercicios principales (los básicos, los
// multiarticulares o lo obligatorio) con la tendencia a la baja. (Qué es «las marcas cayendo», criterio de Claude.)
// → null o { bajan: [nombres] }
const d10 = (x) => String(x || '').slice(0, 10);
const restaDias = (iso, n) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); };
export function descargaPorSenales({ d, base, filas = [], ejercicios = {} }) {
  if (!base?.fecha_inicio || base.foco === 'descarga') return null;
  const antes = (d.semanas || []).find((w) => d10(w.fecha_inicio) === restaDias(d10(base.fecha_inicio), 7));
  if (!antes || antes.foco === 'descarga') return null;
  const flojas = (w) => {
    const xs = (d.sesiones?.[w.id] || []).filter((s) => s.completada && consejoPreparacion(s.preparacion));
    return xs.length > 0 && xs.filter((s) => consejoPreparacion(s.preparacion).nivel !== 'bien').length / xs.length >= 0.5;
  };
  if (!flojas(base) || !flojas(antes)) return null;
  const principal = (f) => { const t = ejercicios[f.ejercicio_id]?.tipo || []; return f.prioridad === 'alta' || t.includes('basico') || t.includes('multiarticular'); };
  const bajan = [...new Set((filas || []).filter((f) => principal(f) && f.tendencia === 'bajando').map((f) => f.ejercicio || ejercicios[f.ejercicio_id]?.nombre || ''))].filter(Boolean);
  return bajan.length >= 2 ? { bajan } : null;
}
export const notaDescargaSenales = (ds) => `Llevas dos semanas llegando regular o mal a tus sesiones y tus marcas bajan (${ds.bajan.map((n) => n.toLowerCase()).join(', ')}): esta semana toca descarga, antes de la que venía en tu plan.`;

// Lo que cambia en la plancha, para la nota: «5 segundos más: de 40 a 50» o «con peso: 5 kg encima y otra vez de 35 a 45
// segundos».
function frasePlancha(antes, nueva) {
  const kgA = Number(antes.carga_sugerida_kg) || 0, kgN = Number(nueva.carga_sugerida_kg) || 0;
  if (kgN > kgA) return `${kgA ? `${num(kgN - kgA)} kg más (${num(kgN)} kg)` : `con peso: ${num(kgN)} kg encima`} y otra vez de ${nueva.reps_min} a ${nueva.reps_max} segundos`;
  return `${nueva.reps_max - Number(antes.reps_max)} segundos más: de ${nueva.reps_min} a ${nueva.reps_max}`;
}
const unir = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// (Pelayo, 25/11) Las pautas de cada ejercicio en las semanas anteriores del bloque, de la más antigua a la semana hecha:
// { id de la pauta de la semana hecha: [pauta de hace 2 semanas, de hace 1, la de la semana hecha] } (solo las que hay)
function historiaDe(d, base, sesiones, pautas, n = ESTANCADO.semanas) {
  const previas = (d.semanas || []).filter((w) => w.bloque_id === base.bloque_id && w.numero < base.numero && w.programacion === 'programada')
    .sort((a, b) => b.numero - a.numero).slice(0, n - 1);
  const h = Object.fromEntries(pautas.map((p) => [p.id, [p]]));
  for (const w of previas) {   // (de la más reciente a la más antigua: cada una, delante)
    const prev = pautasDeSemana(d, w);
    const pares = emparejar(pautas, sesiones, prev.pautas, prev.sesiones);
    for (const p of pautas) if (pares[p.id] && h[p.id].length === base.numero - w.numero) h[p.id].unshift(pares[p.id]);
  }
  return h;
}

// (123, el árbol) Lo mismo, hasta seis semanas atrás y con la semana de cada pauta: [{ p, w }] (para saltar las que no cuentan)
function historiaLarga(d, base, sesiones, pautas, n = 6) {
  const previas = (d.semanas || []).filter((w) => w.bloque_id === base.bloque_id && w.numero < base.numero && w.programacion === 'programada')
    .sort((a, b) => b.numero - a.numero).slice(0, n - 1);
  const h = Object.fromEntries(pautas.map((p) => [p.id, [{ p, w: base }]]));
  for (const w of previas) {
    const prev = pautasDeSemana(d, w);
    const pares = emparejar(pautas, sesiones, prev.pautas, prev.sesiones);
    for (const p of pautas) if (pares[p.id] && h[p.id].length === base.numero - w.numero) h[p.id].unshift({ p: pares[p.id], w });
  }
  return h;
}
// ¿Cuenta esa semana para un atasco? No las de descarga, las suaves, las de vuelta de un parón (la anterior, sin ninguna
// sesión hecha), las que llegó regular o mal a la mitad o más de sus sesiones ni las que no hizo ese ejercicio
// (4/12/2026, capítulo de volumen) ni las que se saltó la mitad o más de sus sesiones (eso lo lleva la constancia). Con
// conMal, las que llegó mal sí cuentan: es lo que mira «¿se recupera?» antes de quitarle una serie
function semanaCuentaPara(d, w, p, suaves = [], { conMal = false } = {}) {
  if (!w || w.foco === 'descarga' || (suaves || []).includes(d10(w.fecha_inicio))) return false;
  const ses = d.sesiones?.[w.id] || [];
  if (vinoPoco(ses.filter((s) => s.completada).length, ses.length)) return false;
  const con = ses.filter((s) => s.completada && consejoPreparacion(s.preparacion));
  if (!conMal && con.length && con.filter((s) => consejoPreparacion(s.preparacion).nivel !== 'bien').length / con.length >= 0.5) return false;
  const antes = (d.semanas || []).find((x) => x.bloque_id === w.bloque_id && d10(x.fecha_inicio) === restaDias(d10(w.fecha_inicio), 7));
  if (antes && (d.sesiones?.[antes.id] || []).length && !(d.sesiones[antes.id] || []).some((s) => s.completada)) return false;
  return (d.series?.[p.id] || []).some((x) => Number(x.reps) > 0);
}

// (099) Cuántos ejercicios de esa semana llevan tres semanas con la misma pauta (sin conseguir subir): con dos o más, la
// app propone cambiar de rutina (Pelayo, 25/11: «salvo que se produzca un estancamiento durante 3 semanas»)
export function estancadosDe(d, base) {
  if (!d || !base) return 0;
  const { sesiones, pautas } = pautasDeSemana(d, base);
  const h = historiaDe(d, base, sesiones, pautas);
  return pautas.filter((p) => estancado(h[p.id])).length;
}
// (v0.247) …y cuáles son (sus ids, sin repetir)
export function estancadosIds(d, base) {
  if (!d || !base) return [];
  const { sesiones, pautas } = pautasDeSemana(d, base);
  const h = historiaDe(d, base, sesiones, pautas);
  return [...new Set(pautas.filter((p) => estancado(h[p.id])).map((p) => p.ejercicio_id))];
}

// d: api.bloqueCompleto del bloque de la semana hecha; base: esa semana; tipo: 'novato' (tras «Primeras 4 semanas») o
// 'siguiente'; ejercicios: { id: ejercicio }; atleta: su fila (nivel, volumen_objetivo, reglas_motor); checkins y
// molestias: las suyas.
// Devuelve { sesiones, nota, descarga, preguntas: [{ pauta_id, ejercicio_id, texto, series: [{ numero, kg, reps }] }] }.
// (v0.247, P: APAGADO hasta que Pelayo lo decida; sin `extras` no cambia nada) extras.molestiaFrena: con una molestia
// moderada o grave en la zona, los ejercicios que la cargan no suben de peso ni suman series (la regla `molestias` del
// motor, que de serie solo avisa; sumar repeticiones con el mismo peso, sí); extras.conservar ('suave' | 'duras'): tras una semana que pidió suave, o con sus dos últimas sesiones a 9 o
// más, la semana siguiente repite la carga tal cual (ni sube ni baja). Solo en una semana normal, fuera de las cuatro
// primeras.
// (v0.257, P: 'molestias_zona') extras.zonasDolor ({ registros, checkins, hoy }): el motor de molestias en la semana (M6 y el
// ámbar de M7, con la tabla de zonas de M8): con una zona en ámbar o rojo, o que va a peor, los ejercicios que la cargan no
// suben de carga ni de series; y lo que bajó por el ajuste de la mañana siguiente (M5) vuelve a lo de antes.
export const NOTA_CONSERVAR = {
  suave: 'La semana pasada la pediste suave: esta repites la carga de antes, sin subir ni bajar nada.',
  duras: 'Tus dos últimas sesiones fueron muy duras: esta semana repites la carga, sin subir, para recuperarte.',
  // (v0.260, C2, P: 'vuelta_esencial') después de más de 4 semanas parado, la vuelta dura dos semanas: la segunda repite la carga
  vuelta2: 'Segunda semana de tu vuelta: repites la carga de la semana pasada, sin subir. La que viene, la app vuelve a subir.',
};
const FRENO_CONSERVAR = { suave: 'suave', duras: 'dos_duras', vuelta2: 'vuelta_dos' };

// ---------- (3/12/2026, capítulo de esfuerzo, punto 13, P: 'limite_semana'; regla y frase aprobadas por Pelayo a las 15:03) ----------
// Demasiadas series al límite: si en la semana llevó al límite (un 10: no salía otra) un tercio de sus series o más, la
// siguiente no sube en los ejercicios en los que llegó; y con dos o más al límite en un ejercicio grande, tampoco en ese.
// No cuentan las que van por tiempo, su serie de referencia (es una serie al límite pedida) ni las de una técnica avanzada.
// pautas: [{ id, ejercicio_id }]; hechas: { [pauta_id]: [{ reps, rpe, sustituto_id }] }; referencias: ids de pauta con serie de referencia
export const LIMITE_SEMANA = { rpe: 10, parte: 1 / 3, grandes: 2 };
const esGrande = (ej) => (Array.isArray(ej?.tipo) ? ej.tipo : ej?.tipo ? [ej.tipo] : []).includes('basico');
export function frenoLimite({ pautas = [], hechas = {}, ejercicios = {}, referencias = [] } = {}) {
  const deRef = new Set(referencias || []);
  let total = 0, limite = 0;
  const por = {};
  for (const p of pautas || []) {
    const ej = ejercicios[p.ejercicio_id] || {};
    if (ej.por_tiempo) continue;
    const ss = (hechas[p.id] || []).filter((x) => Number(x.reps) > 0 && !x.sustituto_id);
    // (capítulo de técnicas avanzadas, punto 10) la serie con técnica va al límite a propósito: no cuenta aquí
    let n = ss.filter((x) => x.rpe != null && Number(x.rpe) >= LIMITE_SEMANA.rpe && !x.tecnica).length;
    if (n && deRef.has(p.id)) n -= 1;
    total += ss.length; limite += n;
    if (n) por[p.id] = n;
  }
  const muchas = total > 0 && limite / total >= LIMITE_SEMANA.parte - 1e-9;
  const frena = new Set((pautas || []).filter((p) => por[p.id] && (muchas || (esGrande(ejercicios[p.ejercicio_id]) && por[p.id] >= LIMITE_SEMANA.grandes))).map((p) => p.id));
  return { frena, total, limite };
}
// (la frase aprobada, «Esta semana llevaste… La que viene no subo…», dicha desde la semana nueva, que es donde se lee)
// ---------- (4/12/2026, capítulo de carga y repeticiones, punto 7, decisión C, P: 'peso_no_sale'; aprobado el 3/12) ----------
// Peso nuevo que no sale: la semana en que subió de peso, si su primera serie con el peso nuevo salió al límite (RPE 10) o se
// quedó 2 o más repeticiones por debajo del mínimo, la siguiente vuelve al peso anterior y busca una repetición más que la
// última vez con ese peso; cuando la consigue, el motor vuelve a subir como siempre. Sin esto, espera dos semanas por debajo.
// antes / ahora: la pauta de la semana anterior y la de la semana hecha; hechas: sus series de la semana hecha; hechasAntes:
// las de la anterior → null | { de, kg, motivo: 'limite' | 'corta', reps: [repeticiones a buscar, serie a serie] }
export const PESO_NO_SALE = { rpe: 10, porDebajo: 2 };
const kgPauta = (x) => Math.max(Number(x?.carga_sugerida_kg) || 0, ...(Array.isArray(x?.series_detalle) ? x.series_detalle.map((y) => Number(y?.kg) || 0) : []));
const ordenHechas = (ss) => [...(ss || [])].filter((x) => Number(x.reps) > 0 && !x.sustituto_id).sort((x, y) => (Number(x.numero) || 0) - (Number(y.numero) || 0));
export function pesoNoSale({ antes = null, ahora = null, hechas = [], hechasAntes = [] } = {}) {
  const kgA = kgPauta(antes), kgB = kgPauta(ahora);
  if (!(kgA > 0) || !(kgB > kgA)) return null;
  const primera = ordenHechas(hechas)[0];
  if (!primera || (Number(primera.kg) > 0 && Number(primera.kg) < kgB)) return null;   // (no llegó a probar el peso nuevo)
  const min = Array.isArray(ahora.series_detalle) && ahora.series_detalle[0]?.reps != null ? Number(ahora.series_detalle[0].reps) : ahora.reps_min != null ? Number(ahora.reps_min) : null;
  const limite = primera.rpe != null && Number(primera.rpe) >= PESO_NO_SALE.rpe;
  const corta = min != null && Number(primera.reps) <= min - PESO_NO_SALE.porDebajo;
  if (!limite && !corta) return null;
  return { de: kgB, kg: kgA, motivo: limite ? 'limite' : 'corta', reps: ordenHechas(hechasAntes).map((x) => Number(x.reps) + 1) };
}
export const textoPesoNoSale = (nombre, x) => `En ${String(nombre || 'este ejercicio').toLowerCase()}, con ${num(x.de, 2)} kg la primera serie ${x.motivo === 'limite' ? 'salió al límite' : 'se quedó corta'}: esta semana vuelves a ${num(x.kg, 2)} kg y buscas una repetición más; cuando la tengas, subimos otra vez.`;
export const notaLimite = (nombres = []) => `La semana pasada llevaste muchas series al límite: esta no subo en ${unir(nombres.map((n) => String(n).toLowerCase()))}, para que recuperes.`;
export function propuestaEsencial({ d: apuntado, base, tipo = 'siguiente', ejercicios = {}, atleta = {}, checkins = [], molestias = [], hoy, extras = null }) {
  // (3/12/2026, capítulo de esfuerzo, P: 'calibracion') con series de referencia, el motor lee lo apuntado con lo que le
  // sobraba de verdad (logica/calibracion.js): la de referencia, como sus repeticiones de siempre con su margen real; las
  // demás, con su calibración (tope, dos puntos). El motor y sus topes no cambian.
  const d = extras?.referencia ? { ...apuntado, series: seriesCalibradas(apuntado.series, extras.referencia) } : apuntado;
  const guardadas = paraElMotor(leerGuardadas(atleta?.reglas_motor ?? null));
  // (las reglas van por capas: la del atleta manda sobre las de FBE; si Pelayo ya le hubiera puesto la suya, se respeta)
  let suyas = extras?.molestiaFrena
    ? { ...guardadas, reglas: { ...guardadas.reglas, atleta: { ...(guardadas.reglas?.atleta || {}), molestias: guardadas.reglas?.atleta?.molestias ?? 'moderada' } } }
    : guardadas;
  // (v0.260, C2, P: 'vuelta_esencial') la vuelta tras un parón con la escala de Pelayo: desde 2 semanas parado, una serie menos
  // y un 10 % menos; desde más de 4, un 20 % menos (y la semana siguiente, otra de vuelta: repite la carga)
  if (extras?.vueltaEsencial) suyas = { ...suyas, reglas: reglasVueltaEsencial(suyas.reglas || {}) };
  const entrada = entradaDesdeBloque({
    d, base, destino: null, ejercicios, hoy, checkins, molestias, reglas: suyas.reglas,
    atleta: { nivel: atleta?.nivel ?? 'novato', perfil: suyas.perfil, volumen_objetivo: atleta?.volumen_objetivo ?? null, modalidad: 'por_su_cuenta' },
  });
  let r = proponerSemana(entrada);
  // (v0.259, D9) dos semanas llegando regular o mal y las marcas cayendo: esta semana, descarga (como si la semana viniera
  // marcada como descarga: la hace el motor con sus reglas de siempre)
  const ds = extras?.descargaSenales && tipo !== 'novato' && (r.semana?.tipo || 'normal') === 'normal'
    ? descargaPorSenales({ d, base, filas: r.filas || [], ejercicios }) : null;
  if (ds) r = proponerSemana(entradaDesdeBloque({ d, base, destino: { foco: 'descarga' }, ejercicios, hoy, checkins, molestias, reglas: suyas.reglas,
    atleta: { nivel: atleta?.nivel ?? 'novato', perfil: suyas.perfil, volumen_objetivo: atleta?.volumen_objetivo ?? null, modalidad: 'por_su_cuenta' } }));
  const descarga = r.semana?.tipo === 'descarga';
  const pares = Object.fromEntries((r.filas || []).map((f) => [f.pauta_id, f]));
  const { sesiones, pautas } = pautasDeSemana(d, base);
  const porSesion = {};
  for (const p of pautas) (porSesion[p.sesion_id] ||= []).push(p);
  // (la plancha sube con su regla solo en una semana normal: ni descarga, ni a medias, ni tras un parón)
  const normal = !descarga && (r.semana?.tipo || 'normal') === 'normal';
  const hechas = entrada.series || {};
  const soloKilos = tipo === 'novato';
  const conservar = extras?.conservar || (extras?.vueltaEsencial && !soloKilos && normal && segundaSemanaVuelta({ d, base }) ? 'vuelta2' : null);
  if (NOTA_CONSERVAR[conservar] && !soloKilos && normal) {
    const freno = FRENO_CONSERVAR[conservar] || 'dos_duras';
    const igual = semanaDesdePropuesta({ sesiones, pautas: porSesion, pares: {}, soloKilos, ejercicios, hechas, normal: false, alternativas: atleta?.esencial_alternativas || {} });
    const campos = (x) => ({ kg: x.carga_sugerida_kg != null ? Number(x.carga_sugerida_kg) : null, min: x.reps_min ?? null, max: x.reps_max ?? null, series: x.series ?? null });
    const porque = [];
    [...sesiones].sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0)).forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0)).forEach((p, j) => {
        const nueva = igual[i]?.pautas?.[j] || null;
        const ej = ejercicios[p.ejercicio_id] || {};
        porque.push({
          sesion: i, sesion_nombre: ses.nombre || '', ejercicio_id: p.ejercicio_id, nuevo_id: nueva?.ejercicio_id ?? null, nombre: ej.nombre || '', por_tiempo: !!ej.por_tiempo,
          tipo: 'mantener', diagnostico: pares[p.id]?.diagnostico || null, frenos: [freno], mal_dia: false, molestia: false, semana: 'normal', novato: false, estancado: false,
          hecho: [...(hechas[p.id] || [])].filter((x) => Number(x.reps) > 0 && !x.sustituto_id).sort((x, y) => (Number(x.numero) || 0) - (Number(y.numero) || 0))
            .map((x) => ({ kg: Number(x.kg) > 0 ? Number(x.kg) : null, reps: Number(x.reps), rpe: x.rpe != null ? Number(x.rpe) : null })),
          antes: campos(p), despues: nueva ? campos(nueva) : null,
        });
      });
    });
    return { sesiones: igual, nota: NOTA_CONSERVAR[conservar], descarga: false, preguntas: [], porque, semana: 'normal', conservada: conservar };
  }
  const semana = semanaDesdePropuesta({ sesiones, pautas: porSesion, pares, soloKilos, ejercicios, hechas, normal, alternativas: atleta?.esencial_alternativas || {} });
  // (Pelayo, 25/11) Si un ejercicio lleva tres semanas igual y el motor vuelve a proponer lo mismo: un 10 % menos para
  // volver a subir (solo en una semana normal y sin una posible errata por confirmar)
  const bajadas = [];
  // (123, capítulo de sobrecarga progresiva) con el árbol (extras.arbol), un orden al atascarse: bajar más despacio, una
  // serie más, la bajada del 10 % y, al final, cambiar el ejercicio. Sin él, como siempre: a las tres semanas, la bajada.
  // extras.arbol: { estados: { 'atasco:<ejercicio>': {…} }, lento, serie (encendidos), suaves: [lunes], dudas: [ids],
  //                 semanaDelPlan, mesesEntrenando, tecnica: { molestia } (con 'arbol_tecnica' encendido) }
  const A = extras?.arbol && !soloKilos && normal ? extras.arbol : null;
  // (capítulo de esfuerzo, punto 13, P: 'limite_semana') las series al límite de la semana hecha. Se mira antes del árbol:
  // si esta semana frena un ejercicio (no sube ni kilos ni series), la escalera se salta «una serie más» (logica/arbol.js)
  const fl = extras?.limiteSemana && !soloKilos && normal
    ? frenoLimite({ pautas, hechas, ejercicios, referencias: ((extras?.referencia?.referencias) || []).filter((x) => x && !x.ojo).map((x) => x.sesion_ejercicio_id) }) : null;
  const pasos = {};          // id de la pauta → su paso
  const cambiosArbol = {};   // clave → valor nuevo | null (lo que hay que guardar si esta semana se crea)
  if (A) {
    const n = (x) => (x == null || x === '' ? null : Number(x));
    const puedeTec = !!A.tecnica && puedeTecnicas({ mesesEntrenando: A.mesesEntrenando, semanaDelPlan: A.semanaDelPlan, molestia: !!A.tecnica.molestia });
    const larga = historiaLarga(d, base, sesiones, pautas);
    const lunesNuevo = restaDias(d10(base.fecha_inicio), -7);
    const ordenadas = [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    const porEj = new Map();
    ordenadas.forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        if (!nueva || nueva.ejercicio_id !== p.ejercicio_id || pares[p.id]?.tipo === 'pregunta') return;
        if (!porEj.has(p.ejercicio_id)) porEj.set(p.ejercicio_id, []);
        porEj.get(p.ejercicio_id).push({ p, nueva });
      });
    });
    const kgMax = (x) => Math.max(n(x.carga_sugerida_kg) ?? 0, ...(Array.isArray(x.series_detalle) ? x.series_detalle.map((y) => n(y.kg) ?? 0) : []));
    const hechoDe = (p) => (hechas[p.id] || []).filter((x) => Number(x.reps) > 0 && !x.sustituto_id);
    const semanasConEl = (id) => (d.semanas || []).filter((w) => w.bloque_id === base.bloque_id && w.numero <= base.numero && pautasDeSemana(d, w).pautas.some((x) => x.ejercicio_id === id)).length;
    // (una serie de más por sesión: las que ya la llevan de otras semanas)
    const conSerie = new Set();
    for (const [id, xs] of porEj) if (n(A.estados?.[`atasco:${id}`]?.series_antes) != null) for (const x of xs) conSerie.add(x.p.sesion_id);
    const llegaMal = (() => {
      const con = (d.sesiones?.[base.id] || []).filter((s) => s.completada && consejoPreparacion(s.preparacion));
      return con.length > 0 && con.filter((s) => consejoPreparacion(s.preparacion).nivel !== 'bien').length / con.length >= 0.5;
    })();
    // (4/12/2026, capítulo de volumen) lo que se mira antes de la escalera: si se recupera (una serie menos, P:
    // 'una_serie_menos'), si lo apunta y si lo hace bien; y la serie de más, por músculo (sin pasar el máximo de su nivel,
    // sin volver a un músculo que ya encontró su punto y sin añadir si la mayoría de sus series se quedan lejos)
    const grupoDe = (id) => (ejercicios[id]?.grupos_musculares || [])[0] || null;
    const ultimoCheckin = [...(entrada.contexto?.checkins || [])].sort((a, b) => String(a.semana_inicio).localeCompare(String(b.semana_inicio))).pop() || null;
    const conMenos = new Set();
    for (const [id] of porEj) if (n(A.estados?.[claveMenos(id)]?.series_antes) != null && !A.estados[claveMenos(id)].volvio && !A.estados[claveMenos(id)].no) conMenos.add(grupoDe(id));
    const pautado = pautadoPorGrupo(pautas, ejercicios);
    const nivelVol = nivelVolumen({ experiencia: A.experiencia ?? null, porSuCuenta: true });
    const lejos = (() => {
      let total = 0, lj = 0;
      for (const p of pautas) { const e = ejercicios[p.ejercicio_id] || {}; for (const x of hechoDe(p)) { total += 1; if (!cuentaSerie(x, { grande: esGrandeVol(e), porTiempo: !!e.por_tiempo })) lj += 1; } }
      return mayoriaLejos(lj, total);
    })();
    // (4/12/2026, capítulo de distribución y frecuencia, punto 12) el reparto en el árbol: las sesiones de la semana hecha
    // con su día y los músculos que cargan, y las series directas de cada músculo en cada sesión
    const conDia = (d.sesiones?.[base.id] || []).map((s) => ({ id: s.id, nombre: s.nombre || '', dia: s.fecha_realizada || s.dia_previsto || null }));
    // (para separar días cuenta lo que carga de verdad un músculo: los básicos y los multiarticulares; no los pequeños)
    const pesado = (e) => { const tp = Array.isArray(e?.tipo) ? e.tipo : e?.tipo ? [e.tipo] : []; return tp.includes('basico') || tp.includes('multiarticular'); };
    const durosBase = Object.fromEntries(conDia.map((s) => [s.id, [...new Set((porSesion[s.id] || []).filter((q) => (n(q.series) ?? 0) > 0 && pesado(ejercicios[q.ejercicio_id])).map((q) => grupoDe(q.ejercicio_id)).filter(Boolean))]]));
    const seriesDe = (sesionId, grupo) => (porSesion[sesionId] || []).reduce((k, q) => k + (grupoDe(q.ejercicio_id) === grupo ? (n(q.series) ?? 0) : 0), 0);
    const indiceDe = (sesionId) => ordenadas.findIndex((s) => s.id === sesionId);
    const separadas = new Set();
    const ponSeries = (nueva, k) => {
      if (n(nueva.series) == null || n(nueva.series) === k) return;
      nueva.series = k;
      if (Array.isArray(nueva.series_detalle) && nueva.series_detalle.length) {
        if (nueva.series_detalle.length > k) nueva.series_detalle = nueva.series_detalle.slice(0, k);
        while (nueva.series_detalle.length < k) { const ult = nueva.series_detalle[nueva.series_detalle.length - 1]; nueva.series_detalle = [...nueva.series_detalle, { ...ult, ...(ult.numero != null ? { numero: Number(ult.numero) + 1 } : {}) }]; }
      }
    };
    for (const [id, xs] of porEj) {
      const ej = ejercicios[id] || {};
      const clave = `atasco:${id}`;
      const guardado = A.estados?.[clave] || null;
      const estado = guardado && guardado.peldano >= 1 && guardado.peldano <= 4 ? guardado : null;
      const igual = xs.every(({ p, nueva }) => { const h = larga[p.id] || []; return atascado(h.map((y) => y.p), nueva, h.map((y) => semanaCuentaPara(d, y.w, y.p, A.suaves))); });
      // (con una serie añadida, la marca se compara con las mismas series que tenía al atascarse: si no, la serie de más
      // contaría como mejora, o su cansancio como empeorar)
      const deAntes = n(estado?.series_antes);
      const primeras = (ss) => (deAntes != null ? [...ss].sort((x, y) => (Number(x.numero) || 0) - (Number(y.numero) || 0)).slice(0, deAntes) : ss);
      const marcaAhora = xs.map(({ p }) => marcaDe(primeras(hechoDe(p)))).filter(Boolean).reduce((m, x) => (!m || supera(x, m) ? x : m), null);
      const g = grupoDe(id);
      const nom = ej.nombre || '';
      const di = (paso) => { for (const { p } of xs) pasos[p.id] = paso; };
      // (si con más va peor) con la serie añadida pierde repeticiones o empieza a llegar mal: se quita, y ese músculo ya
      // encontró su punto (doce semanas sin proponerle más). Con «una serie menos» encendida, además, dos semanas con una menos
      if (estado?.peldano === 2 && n(estado.series_antes) != null && d10(estado.desde) !== lunesNuevo && vaPeor({ marcaAntes: estado.marca, marcaAhora, llegaMal })) {
        const antes = n(estado.series_antes);
        const menos = A.menos === true && antes - 1 >= VOL_ARBOL.minSeries && !conMenos.has(g);
        for (const { nueva } of xs) if (n(nueva.series) > antes) ponSeries(nueva, antes);
        if (menos) { ponSeries(xs[0].nueva, antes - 1); cambiosArbol[claveMenos(id)] = { desde: lunesNuevo, series_antes: antes }; conMenos.add(g); }
        cambiosArbol[clave] = null;
        if (g) cambiosArbol[clavePunto(g)] = { desde: lunesNuevo, ejercicio: id, antes };
        di({ nombre: 'peor', peldano: null, nuevo: true, fin: true, texto: `${textoPeor(antes)}${menos ? ' Antes, dos semanas con una menos para recuperar.' : ''}`, linea: lineaVolumen('peor', nom) });
        continue;
      }
      // (esa decisión, al volver a calcular la misma semana para su revisión: el atasco ya no está apuntado, pero el punto sí)
      const pt = g ? A.estados?.[clavePunto(g)] : null;
      if (pt && d10(pt.desde) === lunesNuevo && pt.ejercicio === id && n(pt.antes) != null) {
        const conMenosYa = A.estados?.[claveMenos(id)] && d10(A.estados[claveMenos(id)].desde) === lunesNuevo;
        for (const { nueva } of xs) if (n(nueva.series) > n(pt.antes)) ponSeries(nueva, n(pt.antes));
        if (conMenosYa) { ponSeries(xs[0].nueva, n(pt.antes) - 1); conMenos.add(g); }
        di({ nombre: 'peor', peldano: null, nuevo: true, fin: true, texto: `${textoPeor(n(pt.antes))}${conMenosYa ? ' Antes, dos semanas con una menos para recuperar.' : ''}`, linea: lineaVolumen('peor', nom) });
        continue;
      }
      // (¿se recupera?) atascado contando también las semanas que llegó mal, o ya en la escalera, y sin recuperarse: una serie
      // menos en ese ejercicio (en su primera sesión de la semana) durante dos semanas, y la escalera espera
      const menosG = A.estados?.[claveMenos(id)] || null;
      const mal = recuperaMal({ llegaMal, checkin: ultimoCheckin, molestia: xs.some(({ p }) => (pares[p.id]?.avisos || []).some((x) => x.tipo === 'molestia')) });
      const igualConMal = !menosG && mal
        ? xs.every(({ p, nueva }) => { const h = larga[p.id] || []; return atascado(h.map((y) => y.p), nueva, h.map((y) => semanaCuentaPara(d, y.w, y.p, A.suaves, { conMal: true }))); }) : false;
      // (capítulo de distribución y frecuencia) antes de quitar nada: si las dos sesiones que cargan ese músculo van en días
      // seguidos, primero se le propone separarlas (dos semanas). Es una propuesta: no cambia su semana
      const sepG = A.estados?.[claveSeparar(id)] || null;
      const pareja = !sepG && igualConMal && !estado ? seguidasDelMusculo(conDia, durosBase, g) : null;
      const ps = pasoSeparar({ estado: sepG, hoy: lunesNuevo, toca: !!pareja });
      // (una sola tarjeta por pareja de sesiones: los demás ejercicios atascados de esos dos días esperan sin repetirla)
      const par = pareja ? `${pareja.a}|${pareja.b}` : null;
      const sepNuevo = ps.accion === 'separar' && !sepG ? { ...ps.estado, a: pareja.a, b: pareja.b, ...(separadas.has(par) ? { mudo: true } : {}) } : ps.estado;
      if (JSON.stringify(sepNuevo) !== JSON.stringify(sepG)) cambiosArbol[claveSeparar(id)] = sepNuevo;
      if (ps.accion === 'separar') {
        if (!sepNuevo.mudo) { separadas.add(par || `${sepNuevo.a}|${sepNuevo.b}`); di({ nombre: 'separar', peldano: null, nuevo: true, fin: false, texto: textoSeparar(nom, sepNuevo.a || '', sepNuevo.b || ''), linea: null }); }
        continue;
      }
      if (ps.accion === 'espera') continue;
      const igualBruto = A.menos === true && igualConMal;
      const pm = pasoMenos({ estado: menosG, hoy: lunesNuevo, atascado: igualBruto || (!!estado && !n(estado.series_antes)), mal,
        ctx: { encendido: A.menos === true, series: n(xs[0].p.series), porTiempo: !!ej.por_tiempo, semanaDelPlan: A.semanaDelPlan ?? null, otroDelMusculo: !menosG && conMenos.has(g) } });
      if (pm.accion) {
        if (pm.accion === 'vuelve' || pm.accion === 'deja') { if (n(xs[0].nueva.series) < pm.series) ponSeries(xs[0].nueva, pm.series); }
        else if (n(xs[0].nueva.series) > pm.series) ponSeries(xs[0].nueva, pm.series);
        if (JSON.stringify(pm.estado) !== JSON.stringify(menosG)) cambiosArbol[claveMenos(id)] = pm.estado;
        if (pm.accion === 'menos') di({ nombre: 'menos', peldano: null, nuevo: true, fin: false, texto: `${textoMenos(nom)}${A.comePoco ? ` ${LINEA_COME}` : ''}`, linea: lineaVolumen('menos', nom) });
        if (pm.accion === 'vuelve') di({ nombre: 'vuelve', peldano: null, nuevo: true, fin: true, texto: textoVuelve(nom, pm.series), linea: lineaVolumen('vuelve', nom) });
        if (pm.accion !== 'vuelve' && pm.accion !== 'deja') { conMenos.add(g); continue; }
      } else if (menosG) cambiosArbol[claveMenos(id)] = null;   // (ya volvió hace una semana o más: no queda nada que recordar)
      // (¿lo apunta?) a punto de entrar en la escalera con un tercio o más de las series de esa semana sin apuntar: la app no
      // decide; le pide que las apunte
      // (16/12/2026, Pelayo) las dudas esperan su serie de referencia como mucho dos semanas; después, como si no las hubiera
      const esperaG = A.estados?.[claveEspera(id)]?.desde || null;
      const dudas = (A.dudas || []).includes(id) && !esperaVencida(esperaG, lunesNuevo);
      if (!estado && igual && !dudas && !ej.por_tiempo && leFaltaApuntar(xs.reduce((k, { p }) => k + hechoDe(p).length, 0), xs.reduce((k, { p }) => k + (n(p.series) ?? 0), 0))) {
        di({ nombre: 'apunta', peldano: null, nuevo: true, fin: false, texto: textoApunta(nom), linea: lineaVolumen('apunta', nom) });
        continue;
      }
      // (¿lo hace bien?) lo que contestó en los últimos tres meses; y si toca una serie más para ese músculo
      const tec = A.estados?.[claveTecnica(id)] || null;
      const sabe = sabeHacerlo(tec) && (!tec.fecha || d10(tec.fecha) >= restaDias(lunesNuevo, 7 * VOL_ARBOL.punto));
      let masNo = g ? seSaltaMas({ pautadas: valorDeRango(g, pautado[g]), maximo: rangoNivel(g, nivelVol)[1], punto: A.estados?.[clavePunto(g)] || null, hoy: lunesNuevo, lejos }) : (lejos ? 'aprieta_antes' : null);
      // (capítulo de distribución y frecuencia) la serie de más va al día en que ese músculo tiene menos series, y nunca a una
      // sesión que con ella pase de 10: si no cabe en ninguna, no hay serie de más (y se le dice cuál es el paso siguiente)
      const destino = g ? sesionParaSerie(xs.map(({ p }) => ({ clave: p.sesion_id, series: seriesDe(p.sesion_id, g) }))) : xs[0].p.sesion_id;
      const sinSitio = !!g && destino == null;
      if (!masNo && sinSitio) masNo = 'sin_sitio';
      // (quien ya llevaba la serie de más de antes de este cambio la lleva en todas sus sesiones: se le quita igual)
      const antigua = n(estado?.series_antes) != null && n(estado?.sesion) == null;
      const blanco = n(estado?.sesion) != null ? xs.find(({ p }) => indiceDe(p.sesion_id) === n(estado.sesion)) || xs[0] : xs.find(({ p }) => p.sesion_id === destino) || xs[0];
      const conLaSerie = antigua ? xs : [blanco];
      const paso = pasoArbol({
        estado, hoy: lunesNuevo, atascado: igual, marcaAhora, subeKilos: xs.some(({ p, nueva }) => kgMax(nueva) > kgMax(p)), dudas, espera: esperaG,
        ctx: { porTiempo: !!ej.por_tiempo, series: antigua ? Math.max(0, ...xs.map(({ p }) => n(p.series) ?? 0)) : n(blanco.p.series) ?? 0, otraEnSesion: !estado?.series_antes && conSerie.has(blanco.p.sesion_id), llegaMal,
          semanaDelPlan: A.semanaDelPlan ?? null, semanasConEl: semanasConEl(id), basico: (ej.tipo || []).includes('basico'), mesesEntrenando: A.mesesEntrenando ?? null, lento: A.lento !== false, serie: A.serie === true, sabe, masNo,
          limite: !!fl && xs.some(({ p }) => fl.frena.has(p.id)),
          // (capítulo de técnicas avanzadas, punto 12, P: 'arbol_tecnica') el segundo peldaño, una técnica en la última serie
          tecnica: puedeTec ? tecnicaArbol(ej) : null },
      });
      if ((paso.espera || null) !== (esperaG ? String(esperaG).slice(0, 10) : null)) cambiosArbol[claveEspera(id)] = paso.espera ? { desde: paso.espera } : null;
      if (!paso.estado && !paso.accion && !paso.fin && !estado) continue;
      // vuelve a sus series de antes
      if (paso.quitaSerie != null) for (const { nueva } of conLaSerie) {
        if (n(nueva.series) > paso.quitaSerie) nueva.series = paso.quitaSerie;
        if (Array.isArray(nueva.series_detalle) && nueva.series_detalle.length > paso.quitaSerie) nueva.series_detalle = nueva.series_detalle.slice(0, paso.quitaSerie);
      }
      // una serie más (la semana en que empieza; la segunda ya la lleva su pauta)
      if (paso.accion === 'serie' && paso.nuevo && !antigua && n(paso.estado?.sesion) == null) paso.estado = { ...paso.estado, sesion: indiceDe(blanco.p.sesion_id) };
      if (paso.accion === 'serie' && paso.nuevo) for (const { p, nueva } of conLaSerie) {
        if (n(nueva.series) != null && n(nueva.series) <= (n(p.series) ?? 0)) nueva.series = (n(p.series) ?? n(nueva.series)) + 1;
        if (Array.isArray(nueva.series_detalle) && nueva.series_detalle.length && nueva.series_detalle.length < n(nueva.series)) {
          const ult = nueva.series_detalle[nueva.series_detalle.length - 1];
          nueva.series_detalle = [...nueva.series_detalle, { ...ult, ...(ult.numero != null ? { numero: Number(ult.numero) + 1 } : {}) }];
        }
        conSerie.add(p.sesion_id);
      }
      // la bajada del 10 % (la regla del 25/11, tal cual)
      if (paso.accion === 'baja' && paso.nuevo) for (const { p, nueva } of xs) {
        const cambio = ej.por_tiempo ? planchaBajada(p)
          : Number(p.carga_sugerida_kg) > 0 ? { carga_sugerida_kg: kilosBajada(p.carga_sugerida_kg, saltoDe(ej.nombre, p.carga_sugerida_kg, suyas.reglas)), series_detalle: null } : null;
        if (!cambio) continue;
        Object.assign(nueva, cambio);
        bajadas.push({ p, nueva, nombre: ej.nombre || '' });
      }
      // (capítulo de volumen) la serie de más dice para qué músculo es; y al empezar a bajar más despacio, antes, la pregunta
      const texto = paso.accion === 'serie' && g ? `${textoMas(nom, g)} Cuando vuelvas a subir de peso, vuelves a tus series de antes.` : paso.accion ? textoPaso(paso.accion, nom, { primero: !estado, tecnica: paso.estado?.tecnica || null }) : null;
      const pregunta = paso.accion === 'lento' && paso.nuevo && !tec ? preguntaTecnica(nom) : null;
      // (capítulo de distribución y frecuencia) tocaba una serie más y ya no cabe en ningún día: el paso siguiente es repartir
      // en un día más (la rutina del escalón siguiente) o, si no puede, saber que ese es su techo. Una vez por músculo
      let extra = null;
      const rg = g ? A.estados?.[claveReparto(g)] || null : null;
      if (A.serie === true && sinSitio && paso.nuevo && n(paso.peldano) >= 2 && (!rg || d10(rg.desde) === lunesNuevo)) {
        extra = A.escalon?.nombre ? { nombre: 'escalon', texto: textoEscalon(g, sesiones.length, A.escalon.nombre) } : { nombre: 'techo', texto: textoTecho(g, sesiones.length) };
        if (!rg) cambiosArbol[claveReparto(g)] = { desde: lunesNuevo };
      }
      for (const { p } of xs) pasos[p.id] = { nombre: paso.accion, peldano: paso.peldano, nuevo: paso.nuevo, fin: paso.fin, texto, ...(pregunta ? { pregunta } : {}), ...(extra ? { extra } : {}), linea: paso.nuevo ? lineaRevision(paso.accion, nom) : null };
      if (paso.fin || (estado && !paso.estado)) cambiosArbol[clave] = null;
      else if (paso.estado && JSON.stringify(paso.estado) !== JSON.stringify(estado)) cambiosArbol[clave] = paso.estado;
    }
  }
  if (!A && !soloKilos && normal) {
    const historia = historiaDe(d, base, sesiones, pautas);
    const ordenadas = [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    ordenadas.forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        if (!nueva || nueva.ejercicio_id !== p.ejercicio_id || pares[p.id]?.tipo === 'pregunta' || !estancado(historia[p.id], nueva)) return;
        const ej = ejercicios[p.ejercicio_id] || {};
        const cambio = ej.por_tiempo ? planchaBajada(p)
          : Number(p.carga_sugerida_kg) > 0 ? { carga_sugerida_kg: kilosBajada(p.carga_sugerida_kg, saltoDe(ej.nombre, p.carga_sugerida_kg, suyas.reglas)), series_detalle: null } : null;
        if (!cambio) return;
        Object.assign(nueva, cambio);
        bajadas.push({ p, nueva, nombre: ej.nombre || '' });
      });
    });
  }
  const bajado = new Set(bajadas.map((x) => x.p.id));
  // (v0.257, P: 'molestias_zona') El motor de molestias en la semana: lo que no sube por una zona (M6 y el ámbar de M7) y lo
  // que vuelve a lo de antes tras el ajuste de un día (M5). La alternativa en rojo va en la sesión: la semana no la cambia.
  const frenosZona = {};
  const zd = extras?.zonasDolor;
  if (zd?.hoy) {
    const estado = estadoZonas({ registros: zd.registros || [], checkins: zd.checkins || [], hoy: zd.hoy });
    const fz = frenosSemana({ estado, registros: zd.registros || [], checkins: zd.checkins || [], ejercicios, ids: [...new Set(pautas.map((p) => p.ejercicio_id))], hoy: zd.hoy });
    const hechasSemana = sesiones.filter((x) => x.completada && x.fecha_realizada).map((x) => ({ id: x.id, fecha: String(x.fecha_realizada).slice(0, 10), pautas: porSesion[x.id] || [] }));
    const ajustadas = [...zonasAjustadas({ registros: zd.registros || [], checkins: zd.checkins || [], sesiones: hechasSemana, ejercicios, hoy: zd.hoy })];
    const n = (x) => (x == null || x === '' ? null : Number(x));
    [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        if (!nueva || nueva.ejercicio_id !== p.ejercicio_id) return;
        const ej = ejercicios[p.ejercicio_id] || {};
        const f = fz[p.ejercicio_id] || null;
        const m5 = !bajado.has(p.id) ? ajustadas.find((z) => cargaDe(z, ej) >= USO.preguntaDesde) || null : null;
        if (!f && !m5) return;
        if (f) {
          if (n(p.carga_sugerida_kg) != null && n(nueva.carga_sugerida_kg) > n(p.carga_sugerida_kg)) nueva.carga_sugerida_kg = p.carga_sugerida_kg;
          if (!soloKilos && n(p.series) != null && n(nueva.series) > n(p.series)) nueva.series = p.series;
          if (ej.por_tiempo && n(p.reps_max) != null && n(nueva.reps_max) > n(p.reps_max)) { nueva.reps_min = p.reps_min; nueva.reps_max = p.reps_max; }
          if (Array.isArray(nueva.series_detalle) && Array.isArray(p.series_detalle)) {
            nueva.series_detalle = nueva.series_detalle.slice(0, soloKilos ? nueva.series_detalle.length : p.series_detalle.length)
              .map((x, k) => (n(p.series_detalle[k]?.kg) != null && n(x.kg) > n(p.series_detalle[k].kg) ? { ...x, kg: p.series_detalle[k].kg } : x));
          }
        }
        if (m5) {
          if (n(p.carga_sugerida_kg) != null && n(nueva.carga_sugerida_kg) != null && n(nueva.carga_sugerida_kg) < n(p.carga_sugerida_kg)) nueva.carga_sugerida_kg = p.carga_sugerida_kg;
          if (!soloKilos && n(p.series) != null && n(nueva.series) < n(p.series)) nueva.series = p.series;
        }
        frenosZona[p.id] = f || { zona: m5, motivo: 'manana' };
      });
    });
  }
  // (capítulo de esfuerzo, punto 13, P: 'limite_semana') demasiadas series al límite: en esos ejercicios, esta semana no sube
  // (ni kilos ni series; lo que ya frena una zona o baja por estancarse, con su motivo)
  const frenosLimite = new Set();
  if (fl) {
    const n = (x) => (x == null || x === '' ? null : Number(x));
    [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        if (!nueva || nueva.ejercicio_id !== p.ejercicio_id || !fl.frena.has(p.id) || bajado.has(p.id) || frenosZona[p.id]) return;
        // «no sube» es no pasar de lo que movió (o de lo pautado, si era más): nunca se le baja por esto
        const suyas = [...(hechas[p.id] || [])].filter((x) => Number(x.reps) > 0 && !x.sustituto_id).sort((x, y) => (Number(x.numero) || 0) - (Number(y.numero) || 0));
        const kgHecho = (k) => (k == null ? Math.max(0, ...suyas.map((x) => Number(x.kg) || 0)) : Number(suyas[k]?.kg) || 0);
        let tocado = false;
        const topeKg = Math.max(n(p.carga_sugerida_kg) ?? 0, kgHecho(null));
        if (topeKg > 0 && n(nueva.carga_sugerida_kg) > topeKg) { nueva.carga_sugerida_kg = topeKg; tocado = true; }
        if (n(p.series) != null && n(nueva.series) > n(p.series)) { nueva.series = p.series; tocado = true; }
        if (Array.isArray(nueva.series_detalle)) {
          const antes = JSON.stringify(nueva.series_detalle);
          const ps = Array.isArray(p.series_detalle) ? p.series_detalle : [];
          nueva.series_detalle = nueva.series_detalle.slice(0, n(p.series) ?? nueva.series_detalle.length).map((x, k) => {
            const tope = Math.max(n(ps[k]?.kg) ?? 0, kgHecho(k) || kgHecho(null));
            const reps = ps[k]?.reps ?? (suyas[k] ? Number(suyas[k].reps) : null);
            if (tope > 0 && n(x.kg) > tope) return { ...x, kg: tope, ...(reps != null ? { reps } : {}) };
            // (tampoco una repetición más con el mismo peso)
            const topeReps = Math.max(n(ps[k]?.reps) ?? 0, suyas[k] ? Number(suyas[k].reps) : 0);
            return topeReps > 0 && n(x.reps) > topeReps && !(n(x.kg) < kgHecho(k)) ? { ...x, reps: topeReps } : x;
          });
          if (JSON.stringify(nueva.series_detalle) !== antes) tocado = true;
        }
        if (tocado) frenosLimite.add(p.id);
      });
    });
  }
  // (capítulo de carga y repeticiones, punto 7, P: 'peso_no_sale') el peso nuevo que no sale: vuelve al anterior y busca una
  // repetición más (no en lo que ya baja por estancarse, frena una zona o frenan las series al límite)
  const vueltaPeso = {};
  if (extras?.pesoNoSale && !soloKilos && normal) {
    const h2 = historiaDe(d, base, sesiones, pautas, 2);
    const n = (x) => (x == null || x === '' ? null : Number(x));
    [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        const antes = (h2[p.id] || []).length === 2 ? h2[p.id][0] : null;
        if (!nueva || !antes || nueva.ejercicio_id !== p.ejercicio_id || bajado.has(p.id) || frenosZona[p.id] || frenosLimite.has(p.id) || ejercicios[p.ejercicio_id]?.por_tiempo) return;
        const x = pesoNoSale({ antes, ahora: p, hechas: hechas[p.id], hechasAntes: d.series?.[antes.id] || [] });
        if (!x || kgPauta(nueva) <= x.kg) return;   // (si el motor ya lo baja más, manda el motor)
        if (n(nueva.carga_sugerida_kg) != null) nueva.carga_sugerida_kg = x.kg;
        if (Array.isArray(nueva.series_detalle) && nueva.series_detalle.length) nueva.series_detalle = nueva.series_detalle.map((y, k) => ({ ...y, kg: x.kg, ...(x.reps[k] != null ? { reps: x.reps[k] } : {}) }));
        vueltaPeso[p.id] = { ...x, texto: textoPesoNoSale(ejercicios[p.ejercicio_id]?.nombre, x) };
      });
    });
  }
  // (capítulo de carga y repeticiones, punto 6, P: 'peso_partida') tras el primer día con un ejercicio (sin kilos pautados y
  // sin haberlo hecho antes en el bloque): la semana siguiente empieza con su peso de partida, el de la última serie que
  // cayó en su zona. Si ninguna cayó, lo de siempre
  const partidas = {};
  if (extras?.pesoPartida && !soloKilos && normal) {
    const antesEnBloque = (id) => (d.semanas || []).some((w) => w.bloque_id === base.bloque_id && Number(w.numero) < Number(base.numero) && pautasDeSemana(d, w).pautas.some((q) => q.ejercicio_id === id && (d.series?.[q.id] || []).some((x) => Number(x.reps) > 0)));
    [...sesiones].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((ses, i) => {
      [...(porSesion[ses.id] || [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).forEach((p, j) => {
        const nueva = semana[i]?.pautas?.[j];
        if (!nueva || nueva.ejercicio_id !== p.ejercicio_id || kgPauta(p) > 0 || ejercicios[p.ejercicio_id]?.por_tiempo || vueltaPeso[p.id] || frenosZona[p.id] || antesEnBloque(p.ejercicio_id)) return;
        const kg = pesoPartida(hechas[p.id] || [], { rpeObjetivo: rpeObjetivoDe(p), repsMin: p.reps_min ?? null });
        if (!kg) return;
        nueva.carga_sugerida_kg = kg;
        if (Array.isArray(nueva.series_detalle) && nueva.series_detalle.length) nueva.series_detalle = nueva.series_detalle.map((y) => ({ ...y, kg }));
        partidas[p.id] = kg;
      });
    });
  }
  // (capítulo de descansos, punto 12, P: 'sesiones_cortas') «Quiero sesiones más cortas»: 15 s menos cada semana en máquinas
  // y pequeños (hasta 1:00), o vuelta al de la semana anterior si perdió repeticiones con el mismo peso. No toca la pauta:
  // lo guarda en el árbol y la sesión lo usa. extras.cortos: { elegido, estados }
  let cortos = null;
  if (extras?.cortos && !soloKilos && normal) {
    const h2 = historiaDe(d, base, sesiones, pautas, 2);
    const vistos = new Set(), xs = [];
    for (const p of pautas) {
      if (vistos.has(p.ejercicio_id) || !ejercicios[p.ejercicio_id]) continue;
      vistos.add(p.ejercicio_id);
      const mismas = pautas.filter((q) => q.ejercicio_id === p.ejercicio_id);
      const previas = mismas.map((q) => ((h2[q.id] || []).length === 2 ? h2[q.id][0] : null)).filter(Boolean);
      xs.push({ ejercicio: { ...ejercicios[p.ejercicio_id], id: p.ejercicio_id }, descanso: p.descanso_seg, hechas: mismas.flatMap((q) => hechas[q.id] || []), antes: previas.flatMap((q) => d.series?.[q.id] || []) });
    }
    cortos = cortosSemana({ ejercicios: xs, estados: extras.cortos.estados || {}, elegido: !!extras.cortos.elegido });
  }
  // (v0.245) Los hechos de cada ejercicio, para «Tu revisión de la semana» y el «¿Por qué?» (logica/esencial-porque.js los
  // pone en palabras): lo que hizo, lo que tenía pautado, lo que le queda para la semana nueva y qué leyó el motor.
  const semanaTipo = descarga ? 'descarga' : r.semana?.tipo || 'normal';
  // (capítulo de esfuerzo) si en ese ejercicio hizo su serie de referencia, el «¿Por qué?» lo cuenta: lo que decía y lo que le sobraba
  const refDe = Object.fromEntries(((extras?.referencia?.referencias) || []).filter((x) => x && x.sesion_ejercicio_id && !x.ojo).map((x) => [x.sesion_ejercicio_id, { dicho: Number(x.dicho), real: Number(x.real), subir: x.subir === true }]));
  const porque = [];
  [...sesiones].sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0)).forEach((ses, i) => {
    [...(porSesion[ses.id] || [])].sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0)).forEach((p, j) => {
      const f = pares[p.id] || null;
      const nueva = semana[i]?.pautas?.[j] || null;
      const ej = ejercicios[p.ejercicio_id] || {};
      const campos = (x) => ({ kg: x.carga_sugerida_kg != null ? Number(x.carga_sugerida_kg) : null, min: x.reps_min ?? null, max: x.reps_max ?? null, series: x.series ?? null });
      porque.push({
        sesion: i, sesion_nombre: ses.nombre || '', ejercicio_id: p.ejercicio_id, nuevo_id: nueva?.ejercicio_id ?? null, nombre: ej.nombre || '', por_tiempo: !!ej.por_tiempo,
        tipo: f?.tipo || null, diagnostico: f?.diagnostico || null, frenos: [...(f?.frenos || []).map((x) => x.id), ...(frenosZona[p.id] ? ['molestia_zona'] : []), ...(frenosLimite.has(p.id) ? ['limite_semana'] : []), ...(vueltaPeso[p.id] ? ['peso_no_sale'] : []), ...(partidas[p.id] ? ['peso_partida'] : [])], mal_dia: !!f?.banderas?.malDia,
        molestia: (f?.avisos || []).some((x) => x.tipo === 'molestia') || !!frenosZona[p.id], semana: semanaTipo, novato: soloKilos, estancado: bajado.has(p.id),
        ...(frenosZona[p.id] ? { zona_dolor: { ...frenosZona[p.id], texto: frenosZona[p.id].motivo === 'manana' ? textoVuelta(frenosZona[p.id].zona) : textoFreno(frenosZona[p.id]) } } : {}),
        ...(refDe[p.id] ? { referencia: refDe[p.id] } : {}),
        ...(partidas[p.id] ? { peso_partida: { kg: partidas[p.id], texto: textoPartidaPorque(partidas[p.id]) } } : {}),
        ...(vueltaPeso[p.id] ? { peso_no_sale: { de: vueltaPeso[p.id].de, kg: vueltaPeso[p.id].kg, motivo: vueltaPeso[p.id].motivo } } : {}),
        ...(pasos[p.id] ? { paso: pasos[p.id] } : {}),
        // (17/12/2026) la semana 5 tras un parón: las series que quita la vuelta a la plantilla (las quita la base, 137)
        ...(nueva?.quitar_series ? { quita_series: nueva.quitar_series } : {}),
        hecho: [...(hechas[p.id] || [])].filter((x) => Number(x.reps) > 0 && !x.sustituto_id).sort((x, y) => (Number(x.numero) || 0) - (Number(y.numero) || 0))
          .map((x) => ({ kg: Number(x.kg) > 0 ? Number(x.kg) : null, reps: Number(x.reps), rpe: x.rpe != null ? Number(x.rpe) : null })),
        antes: campos(p), despues: nueva ? campos(nueva) : null,
      });
    });
  });
  const preguntas = (r.filas || []).filter((f) => f.tipo === 'pregunta' && f.pregunta)
    .map((f) => ({ pauta_id: f.pauta_id, sesion_id: f.sesion_id, ejercicio_id: f.ejercicio_id, texto: f.pregunta.texto, series: f.pregunta.series }));
  // La nota de la semana: lo que cambia (la de la plantilla de novato ya la pone la base si no hay nada que contar). Lo
  // que el motor diga de la plancha no vale (cuenta repeticiones): de ella se cuenta lo que hace su regla.
  if (soloKilos) return { sesiones: semana, nota: null, descarga, preguntas, porque, semana: semanaTipo };
  const tiempo = (id) => !!ejercicios[id]?.por_tiempo;
  const nombre = (p) => ejercicios[p.ejercicio_id]?.nombre || p.ejercicio_id;
  // (094) lo que pasa a su alternativa para siempre no se cuenta como si siguiera (es otro ejercicio, sin kilos)
  const alts = atleta?.esencial_alternativas || {};
  const cambiado = (id) => !!alts[id] && alts[id] !== id && !!ejercicios[alts[id]] && tiempo(alts[id]) === tiempo(id);
  const filasNota = (r.filas || []).filter((f) => !['pregunta', 'sin_tocar'].includes(f.tipo) && !tiempo(f.ejercicio_id) && !cambiado(f.ejercicio_id) && !bajado.has(f.pauta_id) && !frenosZona[f.pauta_id] && !frenosLimite.has(f.pauta_id) && !vueltaPeso[f.pauta_id])
    .map((f) => ({ ejercicio: f.ejercicio, clase: claseParaNota({ fila: f, propuesta: f.propuesta, hechas: entrada.series[f.pauta_id] }) })).filter((x) => x.clase);
  const sesionDe = Object.fromEntries(sesiones.map((s) => [s.id, s]));
  const planchas = pautas.filter((p) => tiempo(p.ejercicio_id) && !bajado.has(p.id) && !frenosZona[p.id]).map((p) => {
    const nueva = planchaDeLaSemana({ p, fila: pares[p.id], hechas: hechas[p.id], soloKilos, normal });
    return { p, frase: nueva ? frasePlancha(p, nueva) : null };
  });
  const cambian = planchas.filter((x) => x.frase);
  const nombres = (ps) => new Set(ps.map(nombre)).size;
  // (cuántos ejercicios distintos hay: los dos días son iguales; sin la plancha si se cuenta aparte)
  const total = nombres(pautas.filter((p) => !(cambian.length && tiempo(p.ejercicio_id)) && !cambiado(p.ejercicio_id)));
  let nota = notaDeSemana({ semana: semanaTipo, descarga: r.descarga?.tipo, total, filas: filasNota }) || null;
  if (cambian.length && nota) {
    // «En la plancha, …» (si no cambia en los dos días igual, se dice en cuál)
    const frases = [...new Set(cambian.map((x) => x.frase))];
    const dias = (fr) => cambian.filter((x) => x.frase === fr).map((x) => sesionDe[x.p.sesion_id]?.nombre).filter(Boolean);
    const todas = cambian.length === planchas.length && frases.length === 1;
    const texto = frases.map((fr) => `en la plancha${todas ? '' : ` (${unir(dias(fr))})`}, ${fr}`).join('; ');
    const RESTO = 'El resto, igual que la semana pasada.';
    if (nota.startsWith('Esta semana repites')) nota = `Esta semana, ${texto}. ${RESTO}`;
    else if (nota.endsWith(RESTO)) nota = `${nota.slice(0, -RESTO.length)}${texto.charAt(0).toUpperCase()}${texto.slice(1)}. ${RESTO}`;
    else nota = `${nota} ${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`;
  }
  // (25/11) Lo que baja por estancarse y la plancha en su tope de peso, al final de la nota
  const extra = [];
  const bajan = [...new Map(bajadas.map((x) => [x.nombre.toLowerCase(), x])).values()];
  if (bajan.length) {
    const kilos = bajan.filter((x) => x.nueva.carga_sugerida_kg != null && Number(x.p.carga_sugerida_kg) > 0 && !tiempo(x.p.ejercicio_id));
    const otros = bajan.filter((x) => !kilos.includes(x));
    if (kilos.length) extra.push(`En ${unir(kilos.map((x) => `${x.nombre.toLowerCase()} (de ${num(x.p.carga_sugerida_kg)} a ${num(x.nueva.carga_sugerida_kg)} kg)`))} bajas un poco el peso para volver a subir: llevabas tres semanas igual.`);
    if (otros.length) extra.push(`En ${unir(otros.map((x) => x.nombre.toLowerCase()))} bajas un poco para volver a subir: llevabas tres semanas igual.`);
  }
  // (v0.257) lo que no sube por una zona (lo del ajuste de un día no se cuenta: vuelve a lo de antes sin más)
  const porZona = Object.fromEntries(pautas.filter((p) => frenosZona[p.id] && frenosZona[p.id].motivo !== 'manana').map((p) => [p.ejercicio_id, frenosZona[p.id]]));
  if (Object.keys(porZona).length) extra.push(notaFrenos(porZona, ejercicios));
  // (123, el árbol) el paso nuevo de cada ejercicio atascado (la bajada ya lleva su frase; el cambio, su tarjeta)
  const lineasArbol = [...new Set(Object.values(pasos).filter((x) => x.linea && ['lento', 'serie', 'referencia', 'menos', 'vuelve', 'apunta', 'peor'].includes(x.nombre)).map((x) => x.linea))];
  if (lineasArbol.length) extra.push(lineasArbol.join(' '));
  // (capítulo de esfuerzo, punto 13) lo que no sube por las series al límite
  if (frenosLimite.size) extra.push(notaLimite([...new Set(pautas.filter((p) => frenosLimite.has(p.id)).map(nombre))]));
  // (capítulo de carga y repeticiones, punto 7) el peso nuevo que no salió (una frase por ejercicio)
  const vueltas = [...new Map(Object.values(vueltaPeso).map((x) => [x.texto, x])).values()];
  if (vueltas.length) extra.push(vueltas.map((x) => x.texto).join(' '));
  // (capítulo de descansos, punto 12) los descansos más cortos de esta semana y lo que vuelve a su descanso de antes
  if (cortos?.baja) extra.push(NOTA_CORTOS);
  if (cortos?.vueltas.length) extra.push(cortos.vueltas.map(textoVueltaCorto).join(' '));
  if (ds && descarga) extra.unshift(notaDescargaSenales(ds));
  if (pautas.some((p) => tiempo(p.ejercicio_id) && !bajado.has(p.id) && planchaEnTope(p, hechas[p.id]))) {
    extra.push('En la plancha ya llevas el peso máximo (20 kg): para que siga costando, prueba su versión difícil (codos más adelantados o un pie en el aire).');
  }
  if (extra.length) {
    const RESTO = 'El resto, igual que la semana pasada.';
    if (!nota) nota = `${extra.join(' ')} ${RESTO}`;
    else if (nota.startsWith('Esta semana repites')) nota = `${extra.join(' ')} ${RESTO}`;
    else if (nota.endsWith(RESTO)) nota = `${nota.slice(0, -RESTO.length)}${extra.join(' ')} ${RESTO}`;
    else nota = `${nota} ${extra.join(' ')}`;
  }
  return { sesiones: semana, nota, descarga, preguntas, porque, semana: semanaTipo, ...(A || cortos ? { arbol: { ...(A ? cambiosArbol : {}), ...(cortos?.cambios || {}) } } : {}) };
}
