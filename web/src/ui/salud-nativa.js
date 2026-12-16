// (app de iPhone; en la rama app-android, también Android con Health Connect) Salud sin atajos. Con el permiso de Salud, la app lee tus pasos, tu sueño, tu pulso en reposo y tu
// variabilidad (HRV) y los manda a la misma función que el atajo «FBE Salud» (integraciones/salud), en el mismo formato
// (logica/salud-nativa.js). La clave personal se crea al conectar y se queda solo en este móvil y para este atleta (si en
// el mismo iPhone entra otra cuenta, no se usa). Como la del atajo, deja de valer si se crea otra.
//   · Al conectar, los últimos 60 días (salud 5: así su media sale bien desde el primer día; la función acepta 31 por
//     envío, así que van en dos); después, cada vez que se abre la app (como mucho, cada 2 horas), los últimos 7.
//   · (salud 20) «Pausar el envío»: en pausa, al abrir la app no se manda nada (lo que ya llegó se queda).
//   · (salud 26) De dónde llega cada dato (iPhone, Apple Watch, otra app): se apunta en este móvil al mandar, no se envía.
//   · (salud 11) El peso que apunta en la app se guarda también en Salud (una vez por día), si Salud está conectada aquí.
//   · (salud 12) «Apuntar cada sesión al terminar»: preferencia de este móvil y de esta cuenta.
//   · Los entrenos van a Salud con el plugin propio de la app (FbeSalud, nativa/ios/App/App/FbeSaludPlugin.swift), que
//     también pide los permisos de lectura, para que salga una sola hoja de permisos.
// Fuera de la app no hace nada: en la web siguen los atajos. Se pide aparte (import()), solo en la app.
import { pluginNativo, esAppAndroid } from './nativo.js';
import { diasDesdeSalud, conVO2, conCiclo, conMenopausia } from '../logica/salud-nativa.js';
import { fechaMadrid, sumarDias } from '../logica/fechas.js';
import { urlFuncion } from '../logica/integraciones.js';

const CLAVE = 'fbe-salud-nativa';   // { atleta, enlace, ultima }
export const LEE = ['steps', 'sleep', 'restingHeartRate', 'heartRateVariability'];
export const CADA_MS = 2 * 3600000;
const DIA_MS = 86400000;

const leer = (atleta) => {
  try { const d = JSON.parse(localStorage.getItem(CLAVE) || 'null'); return d && typeof d.enlace === 'string' && atleta && d.atleta === atleta ? d : null; } catch { return null; }
};
const guardar = (d) => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin guardar: la próxima vez se conecta otra vez */ } };
export const saludNativaConectada = (atleta) => !!leer(atleta);
export const ultimoEnvioNativo = (atleta) => leer(atleta)?.ultima || null;
export function olvidarSaludNativa() { try { localStorage.removeItem(CLAVE); } catch { /* */ } }

export async function saludNativaDisponible() {
  const H = pluginNativo('Health');
  if (!H) return false;
  try { return !!(await H.isAvailable())?.available; } catch { return false; }
}

// Una sola hoja de permisos: leer los cuatro datos y apuntar entrenos (con el plugin de la app; si faltara, el de Salud).
// (Android) En Health Connect, también el permiso de leer lo de antes de 30 días (si no, los 60 días de al conectar se
// quedarían en 30); si el móvil no lo tiene, el plugin lo salta.
async function pedirPermisos() {
  const E = pluginNativo('FbeSalud');
  if (E) return E.pedirPermisos({ leer: LEE, entrenos: true });
  const H = pluginNativo('Health');
  if (!H) throw new Error(noDisponible());
  return H.requestAuthorization(esAppAndroid() ? { read: LEE, write: [], requestHistoryAccess: true } : { read: LEE, write: [] });
}
// Dónde se cambian los permisos que se dieron (Salud no deja que la app los vea ni los cambie)
export const PERMISOS_SALUD = 'en la app Salud, toca tu foto → Apps y servicios → FBE Equipo';
// (Android, rama app-android) La hoja de Salud con Health Connect: su nombre, dónde se cambian los permisos y el móvil en
// vez del iPhone (SaludApp.jsx). Textos aprobados por Pelayo.
export const PERMISOS_HEALTH_CONNECT = 'en Health Connect → Permisos de las apps → FBE Equipo';
export const textosSalud = (android = esAppAndroid()) => (android
  ? { n: 'Health Connect', hoja: 'Health Connect', movil: 'móvil', permisos: PERMISOS_HEALTH_CONNECT }
  : { n: 'Salud', hoja: 'Salud del iPhone', movil: 'iPhone', permisos: PERMISOS_SALUD });
export const cambiaMovil = (texto, android = esAppAndroid()) => (android ? String(texto || '').replace(/iPhone/g, 'móvil') : texto);
// (Android) sin Health Connect (Android 13 o anterior sin instalarla), se dice dónde está
export const noDisponible = () => (esAppAndroid() ? 'Health Connect no está en este móvil: instálala desde Google Play y vuelve' : 'Salud no está disponible en este móvil');
// (Android) Abrir Health Connect (los permisos de la app se cambian allí)
export async function abrirHealthConnect() { try { await pluginNativo('Health')?.openHealthConnectSettings?.(); return true; } catch { return false; } }

// Conectar: permisos, clave nueva (la del atajo, si había, deja de valer) y los últimos 14 días.
// Devuelve { dias } (los que han salido) o { dias: 0, error } si se conectó pero no se pudo mandar nada.
export async function conectarSaludNativa(api, atleta) {
  if (!api.urlIntegraciones() || !atleta) throw new Error('En la demo no se conecta Salud de verdad');
  if (!(await saludNativaDisponible())) throw new Error(noDisponible());
  await pedirPermisos();
  const enlace = await api.crearIntegracion('salud');
  guardar({ atleta, enlace, ultima: null });
  try { return await sincronizarSaludNativa(api, atleta, { dias: 60, forzar: true }); } catch (e) { return { dias: 0, error: e.message }; }
}

// El primer instante de hace n días (a las 00:00 de este móvil): así el primer día va entero y no se manda a medias
export function desdeDias(n, ahora = new Date()) {
  const d = new Date(ahora.getTime());
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (n - 1));
  return d;
}

// Lee los últimos días y los manda. Devuelve { dias } (cuántos días han salido) o null si no está conectada aquí.
// Si la clave ya no vale (se creó otra), se olvida: la hoja vuelve a enseñar «Conectar con Salud».
export async function sincronizarSaludNativa(api, atleta, { dias = 7, ahora = new Date(), forzar = false } = {}) {
  const d = leer(atleta);
  const base = api.urlIntegraciones();
  const H = pluginNativo('Health'), Http = pluginNativo('CapacitorHttp');
  if (!d || !base || !H || !Http) return null;
  if (d.pausa && !forzar) return { dias: 0, pausa: true };
  const ini = desdeDias(dias, ahora), fin = ahora.toISOString();
  // (el sueño, desde la tarde de la víspera: la noche que acaba el primer día empieza el día anterior)
  const iniSueno = new Date(ini.getTime() - DIA_MS / 2).toISOString();
  const desde = ini.toISOString();
  const muestras = (p) => Promise.resolve(p).then((r) => r?.samples || []).catch(() => []);
  const [pasos, fcReposo, vfc, sueno] = await Promise.all([
    muestras(H.queryAggregated({ dataType: 'steps', startDate: desde, endDate: fin, bucket: 'day', aggregation: 'sum' })),
    muestras(H.queryAggregated({ dataType: 'restingHeartRate', startDate: desde, endDate: fin, bucket: 'day', aggregation: 'average' })),
    muestras(H.readSamples({ dataType: 'heartRateVariability', startDate: desde, endDate: fin, limit: 2000 })),
    muestras(H.readSamples({ dataType: 'sleep', startDate: iniSueno, endDate: fin, limit: 5000 })),
  ]);
  const lista = diasDesdeSalud({ pasos, fcReposo, vfc, sueno });
  // (nativas 10 y 12) lo que se activa en «Tu iPhone y tu reloj»: el VO2max y, solo para quien lo pide, el día del ciclo
  const ex = extrasSalud(atleta);
  const E = pluginNativo('FbeSalud');
  if (ex.vo2 && E?.leerVO2max) conVO2(lista, (await Promise.resolve(E.leerVO2max({ desde })).catch(() => null))?.lista || []);
  if (ex.ciclo && E?.leerCiclo) {
    const hoy = fechaMadrid(ahora);
    const fechas = Array.from({ length: dias }, (_, i) => sumarDias(hoy, -i));
    conCiclo(lista, (await Promise.resolve(E.leerCiclo({ desde: desdeDias(dias + 70, ahora).toISOString() })).catch(() => null))?.lista || [], fechas);
    // (Pelayo, 14/12/2026: «según tu criterio») el de hoy, para la línea de «Tu día» en Hoy (solo en este móvil)
    const deHoy = lista.find((x) => x.fecha === hoy)?.ciclo_dia ?? null;
    ponerCicloHoy(atleta, deHoy ? { f: hoy, d: deHoy } : null);
  }
  // (1.0.4) la perimenopausia o la menopausia que apunta en Salud (iOS 27), solo si lo activa
  if (ex.meno && E?.leerMenopausia) conMenopausia(lista, await Promise.resolve(E.leerMenopausia()).catch(() => null), fechaMadrid(ahora));
  // (salud 26) de dónde llega cada dato: los nombres de origen de lo que se ha leído (sueño y HRV traen el suyo en cada
  // muestra; de los pasos y el pulso, una lectura corta solo para eso). Se queda en este móvil.
  const fuentes = await fuentesDe(H, { desde, fin, vfc, sueno }).catch(() => d.fuentes || {});
  // (con el HTTP de la app, como el atajo: la función no responde a páginas web; la clave, en su cabecera, no en la
  // dirección, para que no quede en los registros). La función acepta 31 días por envío: de 30 en 30.
  for (let i = 0; i < lista.length; i += 30) {
    let r;
    try {
      r = await Http.request({ method: 'POST', url: `${urlFuncion(base)}/salud`, headers: { 'Content-Type': 'application/json', 'x-fbe-enlace': d.enlace }, data: { dias: lista.slice(i, i + 30) }, connectTimeout: 15000, readTimeout: 20000 });
    } catch { throw new Error('Sin conexión: se mandará la próxima vez que abras la app'); }
    const datos = typeof r?.data === 'string' ? (() => { try { return JSON.parse(r.data); } catch { return null; } })() : r?.data;
    if (r?.status === 401) { olvidarSaludNativa(); throw new Error('Tu clave de Salud ya no vale (se creó otra): vuelve a conectar'); }
    if (!(r?.status >= 200 && r.status < 300) || datos?.ok === false) throw new Error(datos?.mensaje || 'No se han podido mandar los datos de Salud');
  }
  guardar({ ...leer(atleta), ultima: ahora.toISOString(), fuentes });
  return { dias: lista.length };
}

// Al abrir la app (y al volver a ella): si está conectada aquí y hace más de 2 horas del último envío. Sin avisos: si
// falla, se vuelve a probar la próxima vez.
export function sincronizarSiToca(api, atleta, ahora = new Date()) {
  // (nativas 11) las calorías y la proteína apuntadas, a Salud (si lo ha activado; no necesita la conexión con el coach)
  comidaASalud(api, atleta, { ahora }).catch(() => {});
  const d = leer(atleta);
  if (!d) return Promise.resolve(null);
  const ultima = Date.parse(d.ultima || '');
  if (Number.isFinite(ultima) && ahora.getTime() - ultima < CADA_MS && ahora.getTime() >= ultima) return Promise.resolve(null);
  return sincronizarSaludNativa(api, atleta, { ahora }).catch(() => null);
}

// Los nombres de origen («iPhone de Ana», «Apple Watch de Ana», «Zepp»…), sin repetir: { pasos, sueno_min, fc_reposo, hrv }
const ORIGEN = (s) => String(s?.sourceName || s?.source?.name || '').trim();
async function fuentesDe(H, { desde, fin, vfc = [], sueno = [] }) {
  const nombres = (xs) => [...new Set((xs || []).map(ORIGEN).filter(Boolean))].slice(0, 4);
  const corta = (dataType) => Promise.resolve(H.readSamples({ dataType, startDate: desde, endDate: fin, limit: 40 })).then((r) => r?.samples || []).catch(() => []);
  const [pasos, fc] = await Promise.all([corta('steps'), corta('restingHeartRate')]);
  return { pasos: nombres(pasos), sueno_min: nombres(sueno), fc_reposo: nombres(fc), hrv: nombres(vfc) };
}
export const fuentesSalud = (atleta) => leer(atleta)?.fuentes || {};

// (salud 20) Pausar o reanudar el envío desde este móvil
export const saludEnPausa = (atleta) => !!leer(atleta)?.pausa;
export function pausarSalud(atleta, si = true) { const d = leer(atleta); if (d) guardar({ ...d, pausa: !!si }); }

// (salud 12) «Apuntar cada sesión al terminar»: de este móvil y de esta cuenta
const CLAVE_SOLO = 'fbe-salud-solo';
export const apuntarSolo = (atleta) => { try { return !!atleta && localStorage.getItem(CLAVE_SOLO) === String(atleta); } catch { return false; } };
export function ponerApuntarSolo(atleta, si) { try { if (si && atleta) localStorage.setItem(CLAVE_SOLO, String(atleta)); else localStorage.removeItem(CLAVE_SOLO); } catch { /* */ } }

// (salud 11) El peso, también en Salud: si Salud está conectada aquí para este atleta, una vez por día (si lo corrige
// ese mismo día, en Salud se queda el primero: Salud no deja cambiar lo que ya se apuntó desde otra app sin borrarlo).
// La primera vez, el iPhone pide permiso para apuntar el peso.
const CLAVE_PESOS = 'fbe-salud-pesos';
export async function pesoASalud(atleta, fecha, kg) {
  const H = pluginNativo('Health');
  const n = Number(kg);
  if (!H || !leer(atleta) || !(n > 20 && n < 400) || !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) return false;
  let hechos = {};
  try { hechos = JSON.parse(localStorage.getItem(CLAVE_PESOS) || '{}') || {}; } catch { /* */ }
  if (hechos[fecha]) return false;
  await H.requestAuthorization({ read: [], write: ['weight'] });
  const cuando = new Date(`${fecha}T08:00:00`);
  await H.saveSample({ dataType: 'weight', value: Math.round(n * 10) / 10, unit: 'kilogram', startDate: cuando.toISOString(), endDate: cuando.toISOString() });
  hechos[fecha] = n;
  const ultimos = Object.keys(hechos).sort().slice(-60);
  try { localStorage.setItem(CLAVE_PESOS, JSON.stringify(Object.fromEntries(ultimos.map((f) => [f, hechos[f]])))); } catch { /* */ }
  return true;
}

// (Android) Lo mismo en Health Connect, con el plugin propio de la app también en Android (FbeSaludPlugin.kt)
// «Apuntar en Salud» al terminar la sesión: el entreno con su duración (de fuerza, de flexibilidad o el cardio que
// sea; los tipos, los de logica/integraciones.js, tipoSalud). Si aún no hay permiso, lo pide el plugin.
export async function guardarEntrenoEnSalud({ nombre = '', minutos = 60, tipo = 'fuerza', fin = new Date() } = {}) {
  const E = pluginNativo('FbeSalud');
  if (!E) throw new Error(noDisponible());
  const min = Math.max(1, Math.min(600, Math.round(Number(minutos) || 60)));
  const finD = fin instanceof Date ? fin : new Date(fin);
  const inicio = new Date(finD.getTime() - min * 60000);
  const r = await E.guardarEntreno({ nombre: String(nombre || '').slice(0, 80), tipo: String(tipo || 'fuerza'), inicio: inicio.toISOString(), fin: finD.toISOString() });
  return { ...(r || {}), inicio: inicio.toISOString(), fin: finD.toISOString() };
}

// (nativas 3) El esfuerzo de la sesión (1-10) como «esfuerzo» del entreno de Salud que coincide con ella (iOS 18). Sin
// avisos: si no se puede, se queda sin él.
export async function esfuerzoEnSalud({ inicio, fin, rpe }) {
  const E = pluginNativo('FbeSalud');
  const n = Math.round(Number(rpe));
  if (!E?.esfuerzoEntreno || !(n >= 1 && n <= 10) || !inicio || !fin) return false;
  try { return !!(await E.esfuerzoEntreno({ inicio, fin, rpe: n }))?.ok; } catch { return false; }
}

// Los entrenos ya apuntados en Salud desde este móvil (para no apuntarlos dos veces)
const CLAVE_ENTRENOS = 'fbe-salud-entrenos';
export function entrenoEnSalud(id) {
  try { return (JSON.parse(localStorage.getItem(CLAVE_ENTRENOS) || '[]') || []).includes(String(id)); } catch { return false; }
}
export function marcarEntrenoEnSalud(id) {
  try {
    const l = (JSON.parse(localStorage.getItem(CLAVE_ENTRENOS) || '[]') || []).filter((x) => x !== String(id));
    localStorage.setItem(CLAVE_ENTRENOS, JSON.stringify([String(id), ...l].slice(0, 60)));
  } catch { /* */ }
}

// (Nativas, 14/12/2026: 10, 11 y 12) Lo que se activa en Ajustes → «Tu iPhone y tu reloj», de este móvil y de esta cuenta:
// vo2 (la forma cardio del Apple Watch, a tu coach con lo demás de Salud), comida (las calorías y la proteína apuntadas, a
// Salud) y ciclo (el día del ciclo, a tu coach; solo si lo activas); (1.0.4) y meno (la perimenopausia o la menopausia)
const CLAVE_EXTRA = 'fbe-salud-extra';
export function extrasSalud(atleta) {
  try { const d = JSON.parse(localStorage.getItem(CLAVE_EXTRA) || 'null'); return d && atleta && d.atleta === atleta ? d : { atleta }; } catch { return { atleta }; }
}
export function ponerExtraSalud(atleta, k, v) {
  const d = { ...extrasSalud(atleta), atleta, [k]: !!v };
  // (al quitar «Tu ciclo», tampoco queda el de hoy en este móvil)
  if (k === 'ciclo' && !v) delete d.ciclo_hoy;
  try { localStorage.setItem(CLAVE_EXTRA, JSON.stringify(d)); } catch { /* */ }
  return d;
}
// El día del ciclo de hoy ({ f: fecha de Madrid, d: día }), para Hoy; lo lee cicloDeHoy (logica/ciclo-hoy.js)
function ponerCicloHoy(atleta, c) {
  const d = { ...extrasSalud(atleta), atleta };
  if (c) d.ciclo_hoy = c; else delete d.ciclo_hoy;
  try { localStorage.setItem(CLAVE_EXTRA, JSON.stringify(d)); } catch { /* */ }
}

// (11) Los últimos días apuntados (kcal y proteína) a Salud: lo de la app sustituye a lo que puso antes ese día
const CLAVE_COMIDA = 'fbe-salud-comida';   // { fecha: 'kcal/proteina' } lo ya escrito, para no repetir
export async function comidaASalud(api, atleta, { dias = 3, ahora = new Date() } = {}) {
  const E = pluginNativo('FbeSalud');
  if (!E?.escribirComida || !atleta || !extrasSalud(atleta).comida || !api?.registrosNutricion) return 0;
  const desde = sumarDias(fechaMadrid(ahora), -(dias - 1));
  const filas = await api.registrosNutricion(atleta, desde).catch(() => []);
  let hechos = {};
  try { hechos = JSON.parse(localStorage.getItem(CLAVE_COMIDA) || '{}') || {}; } catch { hechos = {}; }
  let n = 0;
  for (const f of filas || []) {
    const kcal = Number(f?.kcal), prot = Number(f?.proteina_g);
    if (!f?.fecha || (!Number.isFinite(kcal) && !Number.isFinite(prot))) continue;
    const firma = `${Number.isFinite(kcal) ? Math.round(kcal) : ''}/${Number.isFinite(prot) ? Math.round(prot) : ''}`;
    if (hechos[f.fecha] === firma) continue;
    const r = await Promise.resolve(E.escribirComida({ fecha: f.fecha, ...(Number.isFinite(kcal) ? { kcal } : {}), ...(Number.isFinite(prot) ? { proteina: prot } : {}) })).catch(() => null);
    if (r?.ok) { hechos[f.fecha] = firma; n++; }
  }
  const ultimos = Object.keys(hechos).sort().slice(-30);
  try { localStorage.setItem(CLAVE_COMIDA, JSON.stringify(Object.fromEntries(ultimos.map((k) => [k, hechos[k]])))); } catch { /* */ }
  return n;
}

// (Pelayo, 14/12/2026: «según tu criterio») El ánimo del check-in, a Salud como estado de ánimo (iOS 18), si lo ha activado
// en «Tu iPhone y tu reloj». Uno por check-in: si cambia la respuesta de esa semana, se sustituye el que puso la app.
const CLAVE_ANIMO = 'fbe-salud-animo';   // { lunes: { v, t } } lo ya escrito (t: cuándo, para quitarlo si cambia)
export async function animoASalud(atleta, lunes, valor) {
  const E = pluginNativo('FbeSalud');
  const v = Number(valor);
  if (!E?.escribirAnimo || !atleta || !lunes || !extrasSalud(atleta).animo || !Number.isInteger(v) || v < 1 || v > 5) return false;
  let hechos = {};
  try { hechos = JSON.parse(localStorage.getItem(CLAVE_ANIMO) || '{}') || {}; } catch { /* */ }
  const antes = hechos[lunes];
  if (antes?.v === v) return false;
  const r = await Promise.resolve(E.escribirAnimo({ valor: v, ...(Number.isFinite(Number(antes?.t)) ? { antes: Number(antes.t) } : {}) })).catch(() => null);
  if (!r?.ok) return false;
  hechos[lunes] = { v, t: Number(r.t) || Date.now() };
  const ultimos = Object.keys(hechos).sort().slice(-12);
  try { localStorage.setItem(CLAVE_ANIMO, JSON.stringify(Object.fromEntries(ultimos.map((k) => [k, hechos[k]])))); } catch { /* */ }
  return true;
}
