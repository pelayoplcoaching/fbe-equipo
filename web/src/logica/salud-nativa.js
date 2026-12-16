// (app de iPhone y, en la rama app-android, de Android con Health Connect) Salud sin atajos: lo que da el plugin de Salud
// (@capgo/capacitor-health), día a día, en el formato que
// espera la función integraciones/salud, el mismo que manda el atajo «FBE Salud» (logica/integraciones.js, limpiarSalud).
// Lógica pura: la prueba test/nativo.test.mjs. Lo que pide los permisos y manda los datos irá en ui/ (fase 1b, con TestFlight).
import { fechaMadrid, diasEntre, sumarDias } from './fechas.js';

// Los estados del sueño que cuentan como dormido (no «en la cama» ni «despierto»)
const DORMIDO = new Set(['asleep', 'asleepUnspecified', 'asleepCore', 'asleepDeep', 'asleepREM', 'core', 'deep', 'rem', 'light', 'sleeping']);

// pasos y pulso en reposo: queryAggregated por día (suma y media); vfc: readSamples (media del día, en ms); sueño:
// readSamples con su estado, solo lo dormido, sumado por noche y apuntado al día en que te despiertas. Si dan sueño el reloj
// y el iPhone a la vez, se queda el que más cuenta (sumarlos lo duplicaría, como pasaba con el atajo).
// (Android, rama app-android) Health Connect da el sueño por sesiones (con «hasStageData»), no por tramos con su estado como
// Salud del iPhone: una sesión con sus fases pasa a un tramo por fase (las de despierto no cuentan); una sin fases, entera
// como dormido (es lo único que dice la app que la apuntó). Lo del iPhone pasa tal cual.
export function tramosDeSueno(sueno = []) {
  const out = [];
  for (const s of Array.isArray(sueno) ? sueno : []) {
    if (!s || s.sleepState || !('hasStageData' in s)) { out.push(s); continue; }
    const origen = { sourceName: s.sourceName, sourceId: s.sourceId };
    const fases = Array.isArray(s.stages) ? s.stages : [];
    if (fases.length) for (const f of fases) out.push({ startDate: f?.startDate, endDate: f?.endDate, sleepState: String(f?.stage || ''), ...origen });
    else out.push({ startDate: s.startDate, endDate: s.endDate, sleepState: 'asleep', ...origen });
  }
  return out;
}

export function diasDesdeSalud({ pasos = [], fcReposo = [], vfc = [], sueno = [] } = {}) {
  const dias = new Map();
  const dia = (f) => { const d = dias.get(f) || { fecha: f }; dias.set(f, d); return d; };
  const fecha = (x) => { const t = Date.parse(x); return Number.isFinite(t) ? fechaMadrid(new Date(t)) : null; };
  for (const s of pasos) { const f = fecha(s?.startDate); if (f && Number.isFinite(s.value) && s.value >= 0) dia(f).pasos = Math.round(s.value); }
  for (const s of fcReposo) { const f = fecha(s?.startDate); if (f && Number.isFinite(s.value) && s.value > 0) dia(f).fc_reposo = Math.round(s.value); }
  const vfcDia = new Map();
  for (const s of vfc) { const f = fecha(s?.startDate); if (f && Number.isFinite(s.value) && s.value > 0) vfcDia.set(f, [...(vfcDia.get(f) || []), s.value]); }
  for (const [f, v] of vfcDia) dia(f).hrv = Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10;
  const noches = new Map();   // fecha → { origen: minutos }
  for (const s of tramosDeSueno(sueno)) {
    if (!s || !DORMIDO.has(String(s.sleepState || ''))) continue;
    const ini = Date.parse(s.startDate), fin = Date.parse(s.endDate), f = fecha(s.endDate);
    if (!f || !(fin > ini) || fin - ini > 16 * 3600000) continue;
    const porOrigen = noches.get(f) || {};
    const o = String(s.sourceId || s.sourceName || '?');
    porOrigen[o] = (porOrigen[o] || 0) + (fin - ini) / 60000;
    noches.set(f, porOrigen);
  }
  for (const [f, porOrigen] of noches) dia(f).sueno_min = Math.round(Math.max(...Object.values(porOrigen)));
  return [...dias.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// (Nativas, 14/12/2026: 10) El VO2max que calcula el Apple Watch (mL/kg·min), en los días que se mandan: el último de cada
// día. muestras: [{ t (ms), valor }] (FbeSalud.leerVO2max). Cambia la lista y la devuelve, del más reciente al más antiguo.
export function conVO2(lista = [], muestras = []) {
  const porDia = new Map();
  for (const m of [...(muestras || [])].sort((a, b) => Number(a?.t) - Number(b?.t))) {
    const v = Number(m?.valor), t = Number(m?.t);
    if (!Number.isFinite(t) || !(v >= 10 && v <= 90)) continue;
    porDia.set(fechaMadrid(new Date(t)), Math.round(v * 10) / 10);
  }
  return poner(lista, porDia, 'vo2max');
}

// (12) El día del ciclo, solo para quien lo activa: cuenta desde el último primer día de regla apuntado en Salud (el que
// Salud marca como inicio del ciclo o, si no lo marca, un día con regla sin regla en los 7 anteriores). Sin un inicio en los
// 60 días anteriores, nada. muestras: [{ t (ms), flujo (1 a 4: hay regla; 5: no), inicio }] (FbeSalud.leerCiclo).
// Devuelve un Map fecha → día (1 es el primer día de regla). Solo aritmética: la app no dice nada más con él.
export function diasDelCiclo(muestras = [], fechas = []) {
  const conRegla = [...new Set((muestras || []).filter((m) => Number(m?.flujo) >= 1 && Number(m?.flujo) <= 4 && Number.isFinite(Number(m?.t)))
    .map((m) => fechaMadrid(new Date(Number(m.t)))))].sort();
  const marcados = new Set((muestras || []).filter((m) => m?.inicio && Number.isFinite(Number(m?.t))).map((m) => fechaMadrid(new Date(Number(m.t)))));
  const hayRegla = new Set(conRegla);
  const inicios = conRegla.filter((f) => marcados.has(f) || ![1, 2, 3, 4, 5, 6, 7].some((k) => hayRegla.has(sumarDias(f, -k)))).sort();
  const r = new Map();
  for (const f of fechas || []) {
    const ini = inicios.filter((x) => x <= f).at(-1);
    if (!ini) continue;
    const d = diasEntre(ini, f) + 1;
    if (d >= 1 && d <= 60) r.set(f, d);
  }
  return r;
}
export function conCiclo(lista = [], muestras = [], fechas = []) {
  return poner(lista, diasDelCiclo(muestras, fechas), 'ciclo_dia');
}

// (1.0.4) La perimenopausia o la menopausia (FbeSalud.leerMenopausia: { estado: 'peri' | 'meno' | 'no' }), en el día de hoy
export function conMenopausia(lista = [], r = null, hoy = null) {
  if (!hoy || !['peri', 'meno', 'no'].includes(r?.estado)) return lista;
  return poner(lista, [[hoy, r.estado]], 'menopausia');
}

function poner(lista, porDia, k) {
  const dias = new Map((lista || []).map((d) => [d.fecha, d]));
  for (const [f, v] of porDia) {
    const d = dias.get(f) || { fecha: f };
    d[k] = v;
    dias.set(f, d);
  }
  const out = [...dias.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
  lista.splice(0, lista.length, ...out);
  return lista;
}
