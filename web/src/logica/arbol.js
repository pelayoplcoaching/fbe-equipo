// (3/12/2026, capítulo de sobrecarga progresiva, entrega 2; reglas, decisiones A, B y E y frases aprobadas por Pelayo el
// 3/12/2026 a las 17:08) El árbol al atascarse, de la herramienta más barata a la más cara. Lógica pura, probada en
// test/arbol.test.mjs. FBE Esencial lo aplica; en FBE Equipo solo se propone. En la app no sale el libro ni su autor.
//
// Un atasco: tres semanas seguidas, de las que cuentan, con la misma pauta en un ejercicio y el motor proponiendo otra vez
// lo mismo. No cuentan las de descarga, las suaves, las de vuelta de un parón ni las que llegó mal a la mitad o más de sus
// sesiones. Con dudas sobre su esfuerzo (su calibración dice que se queda corto, o salta una señal) no es un atasco:
// primero, una serie de referencia. (16/12/2026, Pelayo, 13:05) Se espera como mucho dos semanas: si en ese tiempo no la
// hace, la escalera sigue como si no hubiera dudas; y la frase de «antes, una serie de referencia» sale solo la primera.
//
// La escalera (cada peldaño dura dos semanas; si en ese tiempo supera la marca que tenía, el atasco se acaba):
//   1. lento:   mismo peso y repeticiones, bajando en tres segundos las dos últimas de cada serie
//   2. serie:   una serie más (se quita sola al volver a subir de peso o si empieza a llegar mal)
//   3. baja:    un 10 % menos para volver a subir (la regla del 25/11, tal cual)
//   4. cambiar: por otro del mismo movimiento
import { estancado } from './esencial-semana.js';

export const ARBOL = { dura: 2, maxSeries: 4, sinSerieHasta: 12, minSemanasCambio: 8, mesesBasicos: 6, esperaRef: 2 };
export const PELDANOS = ['lento', 'serie', 'baja', 'cambiar'];   // el peldaño n es PELDANOS[n - 1]
const DIA = 864e5;
const semanasEntre = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / (7 * DIA));
const d10 = (x) => String(x || '').slice(0, 10);
const n0 = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));

// ---------- Las semanas que cuentan ----------
// tipo: el de la semana para el motor ('normal' | 'descarga' | 'vuelta' | 'repetir' | 'mantenimiento'); suave: la pidió
// suave; mal: llegó regular o mal a la mitad o más de sus sesiones
export const semanaCuenta = ({ tipo = 'normal', suave = false, mal = false } = {}) => (tipo || 'normal') === 'normal' && !suave && !mal;
// historia: sus pautas de ese ejercicio, de la más antigua a la semana hecha; cuentan: para cada una, si su semana cuenta
// (sin dato, cuenta). propuesta: lo que el motor propone para la semana nueva
export function atascado(historia = [], propuesta = null, cuentan = []) {
  return estancado((historia || []).filter((_, i) => cuentan[i] !== false), propuesta);
}

// ---------- La marca ----------
// hecho: [{ kg, reps }] de la semana → { kg: el peso más alto, reps: las repeticiones sumadas con ese peso }
export function marcaDe(hecho = []) {
  const ss = (hecho || []).filter((x) => x && Number(x.reps) > 0);
  if (!ss.length) return null;
  const kg = Math.max(...ss.map((x) => Number(x.kg) || 0));
  return { kg, reps: ss.filter((x) => (Number(x.kg) || 0) === kg).reduce((n, x) => n + Number(x.reps), 0) };
}
export const supera = (a, b) => !!a && !!b && (a.kg > b.kg + 1e-9 || (Math.abs(a.kg - b.kg) < 1e-9 && a.reps > b.reps));

// ---------- Qué peldaños se saltan ----------
// ctx: { porTiempo, series, otraEnSesion (otro ejercicio de esa sesión ya lleva una serie añadida), llegaMal, semanaDelPlan,
//        semanasConEl, basico, mesesEntrenando, lento (encendido), serie (encendido) }
//        sabe (dijo que lo hace siempre igual), masNo (motivo por el que no toca una serie más para ese músculo),
//        limite (esta semana lo frena «demasiadas series al límite»: no sube ni kilos ni series) }
// → null (se puede) o el motivo
export function seSalta(peldano, ctx = {}) {
  const c = ctx || {};
  // (capítulo de volumen) si ya dijo que lo hace siempre igual, bajar más despacio no le aporta: se salta
  if (peldano === 1) return c.porTiempo ? 'por_tiempo' : c.lento === false ? 'apagado' : c.sabe ? 'sabe' : null;
  if (peldano === 2) {
    // (capítulo de técnicas avanzadas, punto 12, P: 'arbol_tecnica') a quien puede y en un ejercicio pequeño o de máquina, el
    // segundo peldaño es una técnica en la última serie en vez de una serie más (no añade series: no le aplican sus topes)
    // (16/12/2026, visto bueno de Pelayo a las 13:41) con demasiadas series al límite esa semana no se le sube nada: ni una
    // serie más ni una técnica que aprieta más; la escalera pasa al peldaño siguiente
    if (c.tecnica) return c.porTiempo ? 'por_tiempo' : c.llegaMal ? 'llega_mal' : c.limite ? 'limite' : null;
    if (c.serie === false) return 'apagado';
    if (c.limite) return 'limite';
    if (c.porTiempo) return 'por_tiempo';
    if ((n0(c.series) ?? 0) >= ARBOL.maxSeries) return 'cuatro_series';
    if (c.otraEnSesion) return 'otra_en_sesion';
    if (c.llegaMal) return 'llega_mal';
    if (n0(c.semanaDelPlan) != null && c.semanaDelPlan <= ARBOL.sinSerieHasta) return 'primeras_semanas';
    // (capítulo de volumen) ni por encima del máximo de su nivel para ese músculo, ni en un músculo que ya encontró su punto,
    // ni si la mayoría de sus series se quedan lejos (logica/arbol-volumen.js, seSaltaMas)
    if (c.masNo) return c.masNo;
    return null;
  }
  if (peldano === 3) return null;
  if (peldano === 4) {
    if (n0(c.semanasConEl) != null && c.semanasConEl < ARBOL.minSemanasCambio) return 'pocas_semanas';
    if (c.basico && n0(c.mesesEntrenando) != null && c.mesesEntrenando < ARBOL.mesesBasicos) return 'basico_empezando';
    return null;
  }
  return 'no_existe';
}
const desde = (n, ctx) => { for (let k = n; k <= 4; k++) if (!seSalta(k, ctx)) return k; return null; };
// el nombre del peldaño (el segundo, con técnica, se llama 'tecnica')
const nombreDe = (e) => (e?.peldano === 2 && e.tecnica ? 'tecnica' : PELDANOS[(e?.peldano || 0) - 1] || null);

// ---------- La espera de la serie de referencia ----------
// Se guarda aparte del atasco ('espera_ref:<ejercicio>' → { desde: el lunes en que se propuso por primera vez }), para que
// lo demás que mira si hay un atasco guardado no la confunda con un peldaño.
export const claveEspera = (ejercicioId) => `espera_ref:${ejercicioId}`;
// ¿Ya ha esperado sus dos semanas? (espera: el lunes en que empezó; hoy: el lunes de la semana que se prepara)
export const esperaVencida = (espera, hoy) => !!espera && !!hoy && semanasEntre(espera, hoy) >= ARBOL.esperaRef;

// ---------- El paso de esta semana ----------
// estado: lo guardado de ese ejercicio ({ peldano, desde: lunes en que empezó ese peldaño, series_antes, marca }) | null
// hoy: el lunes de la semana que se prepara; atascado: tres semanas iguales (de las que cuentan) y el motor repite;
// marcaAhora: la de la semana hecha; subeKilos: el motor propone más peso; dudas: hay dudas sobre su esfuerzo;
// espera: el lunes en que empezó a esperar su serie de referencia (lo guardado en claveEspera) | null
// → { estado: el que hay que guardar (null: nada o se acabó), peldano, nombre: 'lento' | …, nuevo: empieza esta semana,
//     accion: lo que la app hace esta semana ('lento' | 'serie' | 'baja' | 'cambiar' | 'referencia' | null),
//     quitaSerie: vuelve a sus series de antes (número) | null, fin: el atasco se ha acabado,
//     espera: el lunes de la espera que hay que guardar (null: ninguna, o se quita) }
export function pasoArbol({ estado = null, hoy, atascado: igual = false, marcaAhora = null, subeKilos = false, dudas = false, espera = null, ctx = {} } = {}) {
  const nada = { estado: null, peldano: null, nombre: null, nuevo: false, accion: null, quitaSerie: null, fin: false, espera: null };
  const con = (e, mas = {}) => ({ ...nada, estado: e, peldano: e.peldano, nombre: nombreDe(e), ...mas });
  // (capítulo de técnicas avanzadas) el segundo peldaño, con técnica: { peldano: 2, tecnica, series_antes: null }
  const empieza = (k, e0) => (k === 2 && ctx?.tecnica ? { ...e0, series_antes: null, tecnica: ctx.tecnica } : e0);
  if (!estado || !(estado.peldano >= 1 && estado.peldano <= 4)) {
    if (!igual) return nada;
    // con dudas, antes la serie de referencia; como mucho dos semanas (es «nueva» solo la semana en que se propone)
    if (dudas && !esperaVencida(espera, hoy)) {
      const desdeRef = espera ? d10(espera) : d10(hoy);
      return { ...nada, accion: 'referencia', nuevo: desdeRef === d10(hoy), espera: desdeRef };
    }
    const k = desde(1, ctx);
    const e = empieza(k, { peldano: k, desde: hoy, series_antes: k === 2 ? n0(ctx.series) : null, marca: marcaAhora || null });
    return con(e, { nuevo: true, accion: nombreDe(e) });
  }
  // (el peldaño empezó esta misma semana: es la decisión ya tomada; al volver a calcularla para enseñarla, sale igual)
  // (capítulo de volumen) en su primer peldaño contestó «Sí, siempre igual»: esta semana ya no baja más despacio y la que
  // viene pasa al siguiente
  const sabe = estado.peldano === 1 && (estado.sabe === true || ctx.sabe === true);
  if (String(estado.desde).slice(0, 10) === String(hoy).slice(0, 10)) return con({ ...estado }, sabe && estado.sabe === true ? {} : { nuevo: true, accion: nombreDe(estado) });
  const antes = n0(estado.series_antes);
  // superó la marca con la que se atascó: se acabó (y vuelve a sus series de antes)
  if (estado.marca && marcaAhora && supera(marcaAhora, estado.marca)) return { ...nada, fin: true, quitaSerie: antes };
  // la serie de más se quita sola si empieza a llegar mal (y el atasco se deja: esas semanas no cuentan) o al volver a subir de peso
  if (antes != null && ctx.llegaMal) return { ...nada, fin: true, quitaSerie: antes };
  let e = { ...estado };
  let quitaSerie = null;
  if (antes != null && subeKilos) { quitaSerie = antes; e = { ...e, series_antes: null }; }
  const lleva = semanasEntre(estado.desde, hoy);
  if (lleva < ARBOL.dura && !sabe) {
    // sigue en su peldaño: lento y la serie de más duran las dos semanas; la bajada y el cambio se hacen una vez
    const sigue = estado.peldano <= 2 && !(estado.peldano === 2 && quitaSerie != null) ? nombreDe(estado) : null;
    return con(e, { accion: sigue, quitaSerie });
  }
  // pasadas sus dos semanas sin superar la marca: al siguiente que no se salte. Tras la bajada, solo si vuelve a atascarse
  if (estado.peldano === 3 && !igual) return con(e, { quitaSerie });
  if (estado.peldano === 4) return con(e, { accion: igual ? 'cambiar' : null, quitaSerie });
  const k = desde(estado.peldano + 1, ctx);
  if (k == null) return con(e, { quitaSerie });   // (tras la bajada, el cambio aún no toca: como hoy)
  const nuevo = empieza(k, { peldano: k, desde: hoy, series_antes: k === 2 ? n0(ctx.series) : e.series_antes, marca: estado.marca || marcaAhora || null });
  return con(nuevo, { nuevo: true, accion: nombreDe(nuevo), quitaSerie });
}

// ---------- Las frases ----------
const minus = (s) => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);
const mayus = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
export const TITULO_PASO = (ejercicio) => `El siguiente paso en ${minus(ejercicio)}`;
export const BOTONES_PASO = ['Vale', 'Prefiero cambiarlo'];
// primero: es el primer peldaño de este atasco (viene de «tres semanas igual»); si no, «sigue igual»
const NOMBRE_TECNICA_ARBOL = { parciales: 'parciales en estiramiento', 'serie-descendente': 'serie descendente' };
export function textoPaso(nombre, ejercicio, { primero = true, tecnica = null } = {}) {
  const ej = minus(ejercicio);
  if (nombre === 'lento') return `Llevas tres semanas igual en ${ej}. Estas dos semanas, mismo peso y mismas repeticiones, pero baja en tres segundos las dos últimas de cada serie.`;
  if (nombre === 'serie') return `${primero ? `Llevas tres semanas igual en ${ej}` : `${mayus(ejercicio)} sigue igual`}. Estas dos semanas, una serie más. Cuando vuelvas a subir de peso, vuelves a tus series de antes.`;
  if (nombre === 'referencia') return `Antes de darlo por atascado, vamos a comprobar cuánto te sobra: hoy, serie de referencia en ${ej}.`;
  // (capítulo de técnicas avanzadas, punto 12; frase aprobada el 3/12/2026)
  if (nombre === 'tecnica') return `Llevas tres semanas igual en ${ej}. Estas dos semanas, en la última serie, ${NOMBRE_TECNICA_ARBOL[tecnica] || 'una técnica'}.`;
  return null;   // (la bajada y el cambio llevan su texto de siempre)
}
export const LO_QUE_TOCA = { lento: 'baja más despacio', serie: 'una serie más', tecnica: 'una técnica en la última serie', baja: 'un poco menos de peso para volver a subir', cambiar: 'toca cambiarlo', referencia: 'antes, una serie de referencia' };
export const lineaRevision = (nombre, ejercicio) => (LO_QUE_TOCA[nombre] ? `Tercera semana igual en ${minus(ejercicio)}: esta semana, ${LO_QUE_TOCA[nombre]}.` : null);
// La nota que lleva el ejercicio las dos semanas que baja más despacio
export const NOTA_LENTO = 'Estas dos semanas, baja en tres segundos las dos últimas repeticiones de cada serie.';

// ---------- En «Tu revisión de la semana» y en la sesión ----------
// filas: las de la revisión ([{ ejercicio_id, nombre, paso: { nombre, nuevo, texto } }]) → los pasos que empiezan esta semana
// y llevan su tarjeta («El siguiente paso en…»): uno por ejercicio. La bajada y el cambio no: llevan lo suyo de siempre.
export function pasosDeSemana(filas = []) {
  const vistos = new Map();
  for (const f of filas || []) {
    const p = f?.paso;
    if (!p || !f.ejercicio_id || vistos.has(f.ejercicio_id) || (!p.texto && !p.extra?.texto)) continue;
    if ((p.nombre === 'lento' || p.nombre === 'serie' || p.nombre === 'tecnica') && p.nuevo) vistos.set(f.ejercicio_id, { ejercicio_id: f.ejercicio_id, nombre: f.nombre || 'Ejercicio', paso: p.nombre, texto: p.texto, cambiable: true, ...(p.pregunta ? { pregunta: p.pregunta } : {}) });
    // (capítulo de volumen) una serie menos (con su «Prefiero dejarlo como está»), la vuelta, las series sin apuntar y «con más ibas peor»
    else if (['menos', 'vuelve', 'apunta', 'peor', 'separar'].includes(p.nombre) && p.nuevo) vistos.set(f.ejercicio_id, { ejercicio_id: f.ejercicio_id, nombre: f.nombre || 'Ejercicio', paso: p.nombre, texto: p.texto, cambiable: false, ...(p.nombre === 'menos' ? { dejable: true } : {}) });
    // (16/12/2026) la serie de referencia, solo la semana en que se propone (después, la espera sigue sin repetir la tarjeta)
    else if (p.nombre === 'referencia' && p.nuevo) vistos.set(f.ejercicio_id, { ejercicio_id: f.ejercicio_id, nombre: f.nombre || 'Ejercicio', paso: p.nombre, texto: p.texto, cambiable: false });
    // (capítulo de distribución y frecuencia) además de su paso: ya no caben más series en sus días (el escalón siguiente o su techo)
    if (p.extra?.texto && !vistos.has(`${f.ejercicio_id}:reparto`)) vistos.set(`${f.ejercicio_id}:reparto`, { ejercicio_id: `${f.ejercicio_id}:reparto`, nombre: f.nombre || 'Ejercicio', paso: p.extra.nombre, texto: p.extra.texto, cambiable: false });
  }
  return [...vistos.values()];
}
// «Vale»: la tarjeta de esa semana ya está vista (se guarda el lunes de la revisión)
export const claveVale = (atletaId, ejercicioId) => `fbe-arbol-vale:${atletaId}:${ejercicioId}`;
// En la sesión: ¿está ese ejercicio en sus dos semanas de bajar despacio? (estado: lo guardado; hoy: el día de la sesión)
export function enLento(estado, hoy) {
  if (!estado || estado.peldano !== 1 || !estado.desde || !hoy || estado.sabe === true) return false;
  const d = String(estado.desde).slice(0, 10), h = String(hoy).slice(0, 10);
  return h >= d && (Date.parse(`${h}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`)) / DIA < 7 * ARBOL.dura;
}
