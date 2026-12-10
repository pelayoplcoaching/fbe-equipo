// (4/12/2026, capítulo de esfuerzo, punto 18) «Tu ojo, al corregir un vídeo»: cuántas le sobraban, según su coach.
import { PREGUNTA_SOBRABAN, OPCIONES_SOBRABAN, textoSobraban, dichoDeSerie, puedeOjo, filaOjo, lentitud, sugerenciaOjo, textoDosCifras, LENTA_POCO } from '../web/src/logica/ojo-coach.js';
import { calibracionDe } from '../web/src/logica/calibracion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const video = (serie = { numero: 2, reps: 10, rpe: 8, kg: 60 }, extra = {}) => ({ id: 'v1', atleta_id: 'a1', ejercicio: { id: 'e1', nombre: 'Prensa de piernas' }, sesion_ejercicio_id: 'p1', serie_numero: serie?.numero ?? null, serie, ...extra });

console.log('La pregunta');
check(PREGUNTA_SOBRABAN === '¿Cuántas le sobraban?' && OPCIONES_SOBRABAN.map(([, t]) => t).join('|') === '0|1|2|3|4 o más' && textoSobraban(4) === '4 o más' && textoSobraban(2) === '2' && textoSobraban(null) === '', 'la frase aprobada y sus cinco respuestas');
check(dichoDeSerie({ rpe: 8 }) === 2 && dichoDeSerie({ rpe: 8.5 }) === 1.5 && dichoDeSerie({ rpe: 10 }) === 0 && dichoDeSerie({ rpe: null }) === null && dichoDeSerie(null) === null, 'lo que apuntó él: 10 menos su RPE; sin esfuerzo apuntado, nada');
check(puedeOjo(video()) && !puedeOjo(video({ numero: 2, reps: 10, rpe: null })) && !puedeOjo(video(null)) && !puedeOjo(video(undefined, { sesion_ejercicio_id: null })) && !puedeOjo(video({ numero: 2, reps: 0, rpe: 8 })), 'solo en el vídeo de una serie hecha y con su esfuerzo apuntado');

console.log('Lo que se guarda');
{
  const f = filaOjo(video(), 4);
  check(f.atleta_id === 'a1' && f.ejercicio_id === 'e1' && f.sesion_ejercicio_id === 'p1' && f.numero === 2 && f.usuales === 10 && f.hechas === 10 && f.dicho === 2 && f.real === 4 && f.origen === 'coach', 'una serie de referencia vista por su coach: la serie, lo que dijo y lo que vio');
  check(filaOjo(video(), null) === null && filaOjo(video({ numero: 1, reps: 8, rpe: null }), 2) === null && filaOjo(video(), 9).real === 4, 'sin respuesta o sin esfuerzo apuntado, nada; como mucho, 4');
  const cal = calibracionDe([{ ...f, fecha: '2026-12-04', ojo: true }], { hoy: '2026-12-04' });
  check(cal.clave === 'corto2' && cal.ojo === true && calibracionDe([{ ...filaOjo(video(), 2), fecha: '2026-12-04' }], { hoy: '2026-12-04' }).clave === 'bien', 'y cuenta para su calibración como las demás (dijo 2 y su coach vio 4 o más: se queda corto unas 2)');
}

console.log('La sugerencia, con el tempo marcado');
{
  const reps = (subidas) => { let t = 0; return subidas.map((s) => { const r = [t, t + 2, t + 2 + s]; t += 4 + s; return r; }); };
  check(lentitud(reps([1, 1.1, 1.25])) === 25 && lentitud(reps([1])) === null && lentitud([]) === null && lentitud(reps([1, 2])) === 100, 'cuánto más lenta sube la última que la primera');
  check(sugerenciaOjo(reps([1, 1.1, 1.25])) === 'La última repetición, un 25 % más lenta que la primera: probablemente le sobraban varias.', 'si se frena poco, la frase aprobada');
  check(sugerenciaOjo(reps([1, 1, 1])) === 'La última repetición, tan rápida como la primera: probablemente le sobraban varias.' && sugerenciaOjo(reps([1, 0.9])) !== null, 'si no se frena nada, lo dice sin porcentaje');
  check(sugerenciaOjo(reps([1, 1.5])) === null && sugerenciaOjo(reps([1])) === null && LENTA_POCO === 30, 'si se frena más de un 30 % o no hay dos repeticiones marcadas, no sugiere nada');
}

console.log('Lo que ve el atleta');
check(textoDosCifras(2, 4) === 'Tú apuntaste que te sobraban 2; tu coach vio 4 o más.' && textoDosCifras(1.5, 1) === 'Tú apuntaste que te sobraban 1,5; tu coach vio 1.' && textoDosCifras(null, 2) === '' && textoDosCifras(2, null) === '', 'las dos cifras, con la frase aprobada');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
