// (12/12/2026) «Traer de Salud» al terminar una sesión de cardio (logica/cardio-salud.js, ui/atleta/CardioSalud.jsx)
import { readFileSync } from 'node:fs';
import { entrenosParaCardio, modalidadDeSalud, CARDIO_DE_SALUD } from '../web/src/logica/cardio-salud.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('La lógica');
const W = [
  { workoutType: 'running', duration: 1920, totalDistance: 5230, startDate: '2026-12-12T07:30:00+01:00', sourceName: 'Garmin Connect', sourceId: 'com.garmin.connect.mobile', platformId: 'a' },
  { workoutType: 'traditionalStrengthTraining', duration: 3600, startDate: '2026-12-12T18:00:00+01:00', sourceName: 'FBE Equipo', sourceId: 'com.fuerzabasadaenevidencia.equipo', platformId: 'b' },
  { workoutType: 'cycling', duration: 2700, startDate: '2026-12-12T19:00:00+01:00', sourceName: 'FBE Equipo', sourceId: 'com.fuerzabasadaenevidencia.equipo', platformId: 'c' },
  { workoutType: 'walking', duration: 2400, totalDistance: 0, startDate: '2026-12-12T12:00:00+01:00', sourceName: 'Apple Watch de Ana', sourceId: 'com.apple.health.X', platformId: 'd' },
  { workoutType: 'running', duration: 1800, startDate: '2026-12-11T23:30:00+01:00', sourceName: 'Strava', sourceId: 'com.strava.stravaride', platformId: 'e' },
  { workoutType: 'yoga', duration: 1800, startDate: '2026-12-12T09:00:00+01:00', sourceName: 'Apple Watch', platformId: 'f' },
  { workoutType: 'rowingMachine', duration: 20, startDate: '2026-12-12T10:00:00+01:00', sourceName: 'Apple Watch', platformId: 'g' },
];
const L = entrenosParaCardio(W, { fecha: '2026-12-12' });
check(L.length === 2 && L[0].id === 'a' && L[1].id === 'd', 'solo los de cardio de ese día (en Madrid), de otras apps y de al menos un minuto, por hora');
check(L[0].modalidad === 'carrera' && L[0].minutos === 32 && L[0].km === 5.2 && L[0].fuente === 'Garmin Connect' && L[0].hora === '07:30', 'carrera: 32 min, 5,2 km, de Garmin, a las 07:30');
check(L[1].modalidad === 'andar' && !('km' in L[1]), 'sin distancia, sin kilómetros');
check(!L.some((e) => 'fc' in e || 'kcal' in e || 'ini' in e), 'nada de pulso ni calorías');
check(modalidadDeSalud('swimmingPool') === 'nadar' && modalidadDeSalud('jumpRope') === 'cuerda' && modalidadDeSalud('elliptical') === 'eliptica' && modalidadDeSalud('traditionalStrengthTraining') === null, 'las modalidades de la app');
check(entrenosParaCardio(null).length === 0 && entrenosParaCardio([{}]).length === 0, 'sin datos, nada');

console.log('Apagado hasta el visto bueno');
const ses = leer('web/src/ui/atleta/Sesion.jsx');
check(CARDIO_DE_SALUD === false || /La app de iPhone[\s\S]*entrenos/.test(leer('web/src/legal.js')), 'apagado mientras la política no lo explique');
check(ses.includes("{CARDIO_DE_SALUD && esApp() && <TraerDeSalud fecha={fecha}") && ses.includes("perezoso(() => import('./CardioSalud.jsx'), 'TraerDeSalud'"), 'en «Terminar sesión», en su trozo y solo en la app');
const ui = leer('web/src/ui/atleta/CardioSalud.jsx');
check(ui.includes("requestAuthorization({ read: ['workouts'], write: [] })") && ui.includes('H.queryWorkouts('), 'pide solo leer los entrenos');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
