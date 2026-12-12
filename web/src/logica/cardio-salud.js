// (12/12/2026) «Traer de Salud»: al terminar una sesión de cardio en la app de iPhone, los entrenos de ese día que guardó en
// Salud otra app (el Apple Watch, Garmin, Strava, Polar, Coros…) para rellenar con uno la modalidad, los minutos y los
// kilómetros. Solo esos tres datos, y solo si el atleta elige uno; nada de pulso ni calorías. Los de la propia app (los que
// apunta al terminar cada sesión) no salen. Lógica pura: la prueba test/cardio-salud.test.mjs.
// ENCENDIDO el 12/12/2026 con el visto bueno de Pelayo a la política 2026-12.55, que lo explica (CARDIO_DE_SALUD).
import { fechaMadrid } from './fechas.js';

export const CARDIO_DE_SALUD = true;

// El tipo de entreno de Salud (el plugin de Salud de la app, @capgo/capacitor-health) → la modalidad de cardio de la app
// (logica/cardio.js, MODALIDADES). Los de fuerza, movilidad o mente no son cardio: no salen.
const MODALIDAD = {
  running: 'carrera', runningTreadmill: 'carrera', trackAndField: 'carrera', wheelchairRunPace: 'carrera',
  walking: 'andar', hiking: 'andar', wheelchairWalkPace: 'andar', snowshoeing: 'andar',
  cycling: 'bici', bikingStationary: 'bici', handCycling: 'bici',
  elliptical: 'eliptica',
  rowing: 'remo', rowingMachine: 'remo', paddleSports: 'remo', paddling: 'remo',
  swimming: 'nadar', swimmingPool: 'nadar', swimmingOpenWater: 'nadar',
  jumpRope: 'cuerda',
  mixedCardio: 'otro', highIntensityIntervalTraining: 'otro', stairClimbing: 'otro', stairs: 'otro', stairClimbingMachine: 'otro',
  stepTraining: 'otro', crossTraining: 'otro', cardioDance: 'otro', socialDance: 'otro', dance: 'otro', dancing: 'otro',
  crossCountrySkiing: 'otro', skatingSports: 'otro', skating: 'otro', boxing: 'otro', kickboxing: 'otro', bootCamp: 'otro',
  fitnessGaming: 'otro', burpee: 'otro', jumpingJack: 'otro',
};
export const modalidadDeSalud = (tipo) => MODALIDAD[tipo] || null;

const BUNDLE_PROPIO = 'com.fuerzabasadaenevidencia.equipo';
// la hora de inicio, en Madrid (como el día)
const HORA = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false });

// workouts: lo que da queryWorkouts; fecha: el día de la sesión (AAAA-MM-DD, Madrid).
// → [{ id, modalidad, minutos, km?, fuente, hora }], por hora de inicio
export function entrenosParaCardio(workouts, { fecha } = {}) {
  const out = [];
  for (const w of Array.isArray(workouts) ? workouts : []) {
    const modalidad = modalidadDeSalud(w?.workoutType);
    const ini = Date.parse(w?.startDate);
    if (!modalidad || !Number.isFinite(ini)) continue;
    if (fecha && fechaMadrid(new Date(ini)) !== fecha) continue;
    if (String(w.sourceId || '').startsWith(BUNDLE_PROPIO)) continue;
    const minutos = Math.round(Number(w.duration) / 60);
    if (!(minutos >= 1 && minutos <= 600)) continue;
    const e = { id: String(w.platformId || `${w.startDate}|${w.workoutType}`), modalidad, minutos, fuente: String(w.sourceName || '').slice(0, 40) || null, ini };
    const km = Math.round((Number(w.totalDistance) / 1000) * 10) / 10;
    if (km > 0 && km <= 200) e.km = km;
    e.hora = HORA.format(new Date(ini));
    out.push(e);
  }
  return out.sort((a, b) => a.ini - b.ini).map(({ ini, ...e }) => e);
}
