// (app de iPhone y, en la rama app-android, de Android con Health Connect) Salud sin atajos: lo que da el plugin de Salud
// (@capgo/capacitor-health), día a día, en el formato que
// espera la función integraciones/salud, el mismo que manda el atajo «FBE Salud» (logica/integraciones.js, limpiarSalud).
// Lógica pura: la prueba test/nativo.test.mjs. Lo que pide los permisos y manda los datos irá en ui/ (fase 1b, con TestFlight).
import { fechaMadrid } from './fechas.js';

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
