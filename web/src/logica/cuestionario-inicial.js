// Cuestionario inicial completo de FBE Equipo (3/12/2026, textos aprobados por Pelayo): las preguntas nuevas, cómo se
// limpian (lo mismo que comprueba la migración 119), qué falta en cada paso, lo que ve el coach en la ficha inicial y las
// plantillas que encajan (solo una sugerencia: la app no programa nada por su cuenta). Quien va por su cuenta (FBE
// Esencial) sigue con el cuestionario corto de siempre.
// (las zonas, las de ZONAS_LESION de cuestionario.js: aquí solo sus claves, para no importarse el uno al otro)
const ZONAS = ['cuello', 'hombro', 'codo', 'muneca_mano', 'espalda_alta', 'zona_lumbar', 'cadera', 'rodilla', 'tobillo_pie', 'otra'];
import { textoVisible } from './texto.js';

// ------------------------------------------------------------ las opciones
export const TRABAJOS = [['sentado', 'Sentado casi todo el día'], ['de_pie', 'De pie o andando buena parte del día'], ['fisico', 'Físico: cargas, obra, campo']];
export const HORARIOS = [['manana', 'Fijo de mañana'], ['tarde', 'Fijo de tarde'], ['turnos', 'Turnos o guardias'], ['noches', 'Noches'], ['cambia', 'Cambia mucho']];
export const PASOS_DIA = [['menos_5000', 'Menos de 5.000'], ['5000_7499', 'De 5.000 a 7.499'], ['7500_9999', 'De 7.500 a 9.999'], ['10000', '10.000 o más'], ['no_se', 'No lo sé']];
export const SUENO = [['menos_6', 'Menos de 6'], ['6', '6'], ['7', '7'], ['8', '8'], ['9_mas', '9 o más']];
export const CALIDAD_SUENO = [['bien', 'Bien'], ['regular', 'Regular'], ['mal', 'Mal']];
export const ESTRES = [['poco', 'Poco'], ['normal', 'Normal'], ['mucho', 'Mucho']];
export const ENTRENA_AHORA = [['si', 'Sí, con regularidad'], ['menos_6m', 'Lo dejé hace menos de 6 meses'], ['mas_6m', 'Lo dejé hace más de 6 meses']];
export const COMO_ENTRENO = [['solo', 'Por mi cuenta'], ['entrenador', 'Con entrenador'], ['clases', 'Clases dirigidas'], ['crossfit', 'CrossFit'], ['powerlifting', 'Powerlifting o halterofilia'], ['otro', 'Otro']];
export const DIAS = [['L', 'Lunes'], ['M', 'Martes'], ['X', 'Miércoles'], ['J', 'Jueves'], ['V', 'Viernes'], ['S', 'Sábado'], ['D', 'Domingo']];
export const HORAS = [['temprano', 'Temprano'], ['mediodia', 'Mediodía'], ['tarde', 'Tarde'], ['noche', 'Noche'], ['cambia', 'Cambia']];
export const BASICOS = [['sentadilla', 'Sentadilla'], ['banca', 'Press de banca'], ['muerto', 'Peso muerto'], ['dominadas', 'Dominadas']];
export const FAMILIA = [['si', 'Sí'], ['no', 'No'], ['no_se', 'No lo sé']];
export const TABACO = [['nunca', 'Nunca'], ['dejado', 'Lo dejé'], ['si', 'Sí']];
export const ALCOHOL = [['0', 'Ninguno'], ['menos_1', 'Menos de uno'], ['1_2', '1 o 2'], ['3_4', '3 o 4'], ['5_mas', '5 o más']];
export const METODOS_GRASA = [['dexa', 'DEXA'], ['bioimpedancia', 'Bioimpedancia'], ['pliegues', 'Pliegues']];
export const COMIDAS = [['2', '2'], ['3', '3'], ['4', '4'], ['5_mas', '5 o más']];
export const SUPLEMENTOS = [['creatina', 'Creatina'], ['proteina', 'Proteína en polvo'], ['cafeina', 'Cafeína o preentreno'], ['vitamina_d', 'Vitamina D'], ['otro', 'Otro']];
export const FORMA_COMER = [['ninguna', 'Ninguna en especial'], ['vegetariana', 'Vegetariana'], ['vegana', 'Vegana'], ['sin_gluten', 'Sin gluten'], ['otra', 'Otra']];
export const DONDE_COME = [['casa', 'En casa'], ['taper', 'Táper en el trabajo'], ['menu', 'Menú o restaurante'], ['comedor', 'Comedor']];
export const COCINA = [['yo', 'Yo'], ['otra', 'Otra persona'], ['medias', 'A medias'], ['casi_no', 'Casi no cocino']];
export const FUERA = [['0_1', '0 o 1'], ['2_3', '2 o 3'], ['4_mas', '4 o más']];
export const PICOTEO = [['casi_nunca', 'Casi nunca'], ['a_veces', 'A veces'], ['a_menudo', 'A menudo']];
export const AGUA = [['menos_1', 'Menos de 1 litro'], ['1_2', 'De 1 a 2 litros'], ['mas_2', 'Más de 2 litros']];
export const SEXOS = [['h', 'Hombre'], ['m', 'Mujer']];
// Las medidas de partida (las columnas de la tabla medidas)
export const PERIMETROS = [['cadera_cm', 'Cadera'], ['pecho_cm', 'Pecho'], ['brazo_cm', 'Brazo'], ['muslo_cm', 'Muslo'], ['pantorrilla_cm', 'Pantorrilla']];

// ------------------------------------------------------------ los pasos
// Quien va por su cuenta: los cinco de siempre. FBE Equipo: nueve (Tu fuerza ahora, solo si ya ha entrenado).
export const PASOS_ESENCIAL = [
  ['objetivo', 'Tus objetivos', ['objetivos', 'objetivo_detalle']],
  ['tiempo', 'Experiencia y tiempo', ['experiencia', 'dias_semana', 'minutos_sesion', 'otros_deportes']],
  ['lugar', 'Dónde y con qué', ['lugar', 'material']],
  ['salud', 'Tu salud', ['activo', 'enfermedad', 'enfermedad_detalle', 'sintomas', 'otras', 'medicacion_detalle']],
  ['lesiones', 'Lesiones y alergias', ['lesiones', 'alergias']],
];
export function pasosEquipo(experiencia = null) {
  return [
    ['objetivo', 'Tus objetivos', ['objetivos', 'objetivo_detalle', 'inicial']],
    ['tu', 'Tú', ['inicial']],
    ['tiempo', 'Experiencia y tiempo', ['experiencia', 'dias_semana', 'minutos_sesion', 'otros_deportes', 'inicial']],
    ['lugar', 'Dónde y con qué', ['lugar', 'material', 'inicial']],
    ...(experiencia === 'ninguna' ? [] : [['fuerza', 'Tu fuerza ahora', ['inicial']]]),
    ['salud', 'Tu salud', ['activo', 'enfermedad', 'enfermedad_detalle', 'sintomas', 'otras', 'medicacion_detalle', 'salud_extra']],
    ['lesiones', 'Lesiones y alergias', ['lesiones', 'alergias', 'salud_extra']],
    ['medidas', 'Tus medidas de partida', ['salud_extra']],
    ['comida', 'Tu alimentación', ['inicial', 'tca']],
  ];
}
// Los pasos que son de salud (sin consentimiento, no se responden)
export const PASOS_SALUD = ['salud', 'lesiones', 'medidas'];

// ------------------------------------------------------------ edad e IMC
export function edadDe(nacimiento, hoy = new Date().toISOString().slice(0, 10)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(nacimiento || ''))) return null;
  const [a, m, d] = nacimiento.split('-').map(Number);
  const [ha, hm, hd] = hoy.split('-').map(Number);
  const e = ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
  return e >= 0 && e < 120 ? e : null;
}
export const coma = (x, dec = 1) => String(Math.round(x * 10 ** dec) / 10 ** dec).replace('.', ',');
export const imcDe = (kg, cm) => (kg > 0 && cm > 0 ? Math.round((kg / (cm / 100) ** 2) * 10) / 10 : null);

// ------------------------------------------------------------ limpiar (lo mismo que la 119)
const texto = (v, max) => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return s && textoVisible(s) ? s.slice(0, max) : null; };
const una = (v, lista) => (lista.some(([k]) => k === v) ? v : null);
const varias = (v, lista) => { const r = [...new Set((Array.isArray(v) ? v : []).filter((x) => lista.some(([k]) => k === x)))]; return r.length ? r : null; };
export const numero = (v, min, max, dec = 1) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 10 ** dec) / 10 ** dec;
};
export const fechaValida = (v) => {
  const s = String(v || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '1900-01-01' && s <= '2100-12-31' ? s : null;
};
const sinNulos = (o) => { const r = Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)); return Object.keys(r).length ? r : null; };

export function limpiarSeries(s) {
  if (!s || typeof s !== 'object') return null;
  const out = {};
  for (const [k] of BASICOS) {
    const x = s[k];
    if (!x || typeof x !== 'object') continue;
    if (x.no) { out[k] = { no: true }; continue; }
    const kg = numero(x.kg, 0, 500, 2), reps = numero(x.reps, 1, 50, 0);
    if (kg == null && reps == null) continue;
    out[k] = sinNulos({ kg, reps, goma: k === 'dominadas' && x.goma ? true : null });
  }
  return Object.keys(out).length ? out : null;
}

export function limpiarInicial(d) {
  if (!d || typeof d !== 'object') return null;
  return sinNulos({
    meta_fecha: fechaValida(d.meta_fecha), meta_que: texto(d.meta_que, 120), porque: texto(d.porque, 140),
    nacimiento: fechaValida(d.nacimiento), sexo: una(d.sexo, SEXOS), altura: numero(d.altura, 100, 250, 0),
    profesion: texto(d.profesion, 80), trabajo: una(d.trabajo, TRABAJOS), horario: una(d.horario, HORARIOS), pasos: una(d.pasos, PASOS_DIA),
    sueno: una(d.sueno, SUENO), sueno_calidad: una(d.sueno_calidad, CALIDAD_SUENO), estres: una(d.estres, ESTRES),
    entrena_ahora: una(d.entrena_ahora, ENTRENA_AHORA), como: varias(d.como, COMO_ENTRENO), rutina_previa: texto(d.rutina_previa, 300),
    dias: varias(d.dias, DIAS), hora: una(d.hora, HORAS), mancuernas_max: numero(d.mancuernas_max, 0, 150, 1),
    series: limpiarSeries(d.series), gustan: texto(d.gustan, 300), no_gustan: texto(d.no_gustan, 300),
    comidas: una(d.comidas, COMIDAS), suplementos: varias(d.suplementos, SUPLEMENTOS), suplementos_otro: (d.suplementos || []).includes('otro') ? texto(d.suplementos_otro, 120) : null,
    forma: una(d.forma, FORMA_COMER), forma_otra: d.forma === 'otra' ? texto(d.forma_otra, 80) : null,
    donde_come: una(d.donde_come, DONDE_COME), cocina: una(d.cocina, COCINA), horas: texto(d.horas, 120), fuera: una(d.fuera, FUERA),
    picoteo: una(d.picoteo, PICOTEO), agua: una(d.agua, AGUA), no_come: texto(d.no_come, 300),
  });
}

const anio = (v) => numero(v, 1930, 2100, 0);
export function limpiarSaludExtra(d) {
  if (!d || typeof d !== 'object') return null;
  const cirugias = (Array.isArray(d.cirugias) ? d.cirugias : []).map((c) => sinNulos({ que: texto(c?.que, 120), anio: anio(c?.anio) })).filter((c) => c?.que).slice(0, 10);
  const pasadas = (Array.isArray(d.lesiones_pasadas) ? d.lesiones_pasadas : []).filter((l) => ZONAS.includes(l?.zona))
    .map((l) => sinNulos({ zona: l.zona, anio: anio(l.anio), paro: typeof l.paro === 'boolean' ? l.paro : null })).slice(0, 10);
  return sinNulos({
    cirugias: cirugias.length ? cirugias : null, familia_cv: una(d.familia_cv, FAMILIA), familia_otras: texto(d.familia_otras, 300),
    tabaco: una(d.tabaco, TABACO), alcohol: una(d.alcohol, ALCOHOL), lesiones_pasadas: pasadas.length ? pasadas : null,
    tratando: typeof d.tratando === 'boolean' ? d.tratando : null, tratamiento: d.tratando ? texto(d.tratamiento, 300) : null,
    grasa: numero(d.grasa, 3, 70, 1), grasa_metodo: d.grasa != null && d.grasa !== '' ? una(d.grasa_metodo, METODOS_GRASA) : null,
    sin_cinta: d.sin_cinta ? true : null,
  });
}

// ------------------------------------------------------------ qué falta en cada paso (FBE Equipo)
// m: { peso, cintura } de la hoja (las medidas de partida no van en el cuestionario)
export function faltaEquipo(clave, f, { salud = true, medidas = {} } = {}) {
  const i = f.inicial || {};
  if (clave === 'tu') {
    if (!fechaValida(i.nacimiento) || edadDe(i.nacimiento) == null || edadDe(i.nacimiento) < 14) return 'Pon tu fecha de nacimiento.';
    if (!una(i.sexo, SEXOS)) return 'Elige hombre o mujer.';
    if (numero(i.altura, 100, 250, 0) == null) return 'Pon tu altura en centímetros (por ejemplo, 172).';
  }
  if (clave === 'medidas' && salud) {
    if (numero(medidas.peso, 25, 350) == null) return 'Pon tu peso de hoy en kilos (por ejemplo, 72,5).';
    if (!f.salud_extra?.sin_cinta && numero(medidas.cintura_cm, 40, 250) == null) return 'Pon tu cintura en centímetros, o marca «No tengo cinta ahora».';
  }
  return null;
}

// ¿Tiene ya lo nuevo? (para que el coach sepa si ese atleta rellenó la versión completa)
export const tieneCompleto = (c) => !!(c?.inicial?.nacimiento && c?.inicial?.altura);

// ------------------------------------------------------------ lo que acepta la base (la 119; lo usa la base en memoria)
const OPC_INICIAL = { sexo: SEXOS, trabajo: TRABAJOS, horario: HORARIOS, pasos: PASOS_DIA, sueno: SUENO, sueno_calidad: CALIDAD_SUENO, estres: ESTRES,
  entrena_ahora: ENTRENA_AHORA, hora: HORAS, comidas: COMIDAS, forma: FORMA_COMER, donde_come: DONDE_COME, cocina: COCINA, fuera: FUERA, picoteo: PICOTEO, agua: AGUA };
const LISTAS_INICIAL = { como: COMO_ENTRENO, dias: DIAS, suplementos: SUPLEMENTOS };
const TEXTOS_INICIAL = { meta_que: 120, porque: 300, profesion: 80, rutina_previa: 300, gustan: 300, no_gustan: 300, suplementos_otro: 120, forma_otra: 80, horas: 120, no_come: 300 };
const esObjeto = (j) => !!j && typeof j === 'object' && !Array.isArray(j);
const textoOk = (v, max) => typeof v === 'string' && v.length <= max && textoVisible(v);
const entre = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const enLista = (v, lista) => typeof v === 'string' && lista.some(([k]) => k === v);
export function seriesValidas(j) {
  return esObjeto(j) && Object.entries(j).every(([k, x]) => BASICOS.some(([b]) => b === k) && esObjeto(x)
    && Object.keys(x).every((c) => ['kg', 'reps', 'no', 'goma'].includes(c))
    && (!('no' in x) || typeof x.no === 'boolean') && (!('goma' in x) || typeof x.goma === 'boolean')
    && (!('kg' in x) || entre(x.kg, 0, 500)) && (!('reps' in x) || (entre(x.reps, 1, 50) && Number.isInteger(x.reps))));
}
export function inicialValido(j) {
  if (j == null) return true;
  if (!esObjeto(j) || JSON.stringify(j).length > 7000) return false;
  return Object.entries(j).every(([k, v]) => {
    if (v == null) return true;
    if (k in TEXTOS_INICIAL) return textoOk(v, TEXTOS_INICIAL[k]);
    if (k in OPC_INICIAL) return enLista(v, OPC_INICIAL[k]);
    if (k in LISTAS_INICIAL) return Array.isArray(v) && v.length <= 10 && v.every((x) => enLista(x, LISTAS_INICIAL[k]));
    if (k === 'meta_fecha' || k === 'nacimiento') return fechaValida(v) === v;
    if (k === 'altura') return entre(v, 100, 250);
    if (k === 'mancuernas_max') return entre(v, 0, 150);
    if (k === 'series') return seriesValidas(v);
    return false;
  });
}
const anioOk = (v) => v == null || (entre(v, 1930, 2100) && Number.isInteger(v));
export function saludExtraValida(j) {
  if (j == null) return true;
  if (!esObjeto(j) || JSON.stringify(j).length > 7000) return false;
  const OPC = { familia_cv: FAMILIA, tabaco: TABACO, alcohol: ALCOHOL, grasa_metodo: METODOS_GRASA };
  return Object.entries(j).every(([k, v]) => {
    if (v == null) return true;
    if (k in OPC) return enLista(v, OPC[k]);
    if (k === 'familia_otras' || k === 'tratamiento') return textoOk(v, 300);
    if (k === 'tratando' || k === 'sin_cinta') return typeof v === 'boolean';
    if (k === 'grasa') return entre(v, 3, 70);
    if (k === 'cirugias') return Array.isArray(v) && v.length <= 10 && v.every((x) => esObjeto(x) && Object.keys(x).every((c) => ['que', 'anio'].includes(c))
      && typeof x.que === 'string' && x.que.length >= 1 && x.que.length <= 120 && textoVisible(x.que) && anioOk(x.anio));
    if (k === 'lesiones_pasadas') return Array.isArray(v) && v.length <= 10 && v.every((x) => esObjeto(x) && Object.keys(x).every((c) => ['zona', 'anio', 'paro'].includes(c))
      && ZONAS.includes(x.zona) && (x.paro == null || typeof x.paro === 'boolean') && anioOk(x.anio));
    return false;
  });
}
