// (25/12/2026) Lo que pesa cada barra: qué barra lleva cada ejercicio, los discos con la suya y las cifras de las marcas
import { KG_BARRA, barraDeEjercicio, claseDeBarra, conBarra, enVista, kgBarraValido } from '../web/src/logica/barras.js';
import { BARRAS, rango } from '../web/src/logica/barras-marcas.js';
import { aproximaciones, discosPorLado } from '../web/src/logica/calculos.js';
import { fijarUnidadPeso } from '../web/src/logica/unidades.js';
import { ahoraToca } from '../web/src/logica/ahora-toca.js';
let bien = 0, mal = 0; const check = (c, t) => { if (c) { bien++; console.log(`  ✓ ${t}`); } else { mal++; console.log(`  ✗ ${t}`); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check(claseDeBarra('Press banca') === 'olimpica' && claseDeBarra('Peso muerto rumano con barra RDL') === 'olimpica', 'press banca y rumano con barra: la olímpica');
check(claseDeBarra('Curl inverso con barra Z') === 'z' && claseDeBarra('Curl de bíceps con barra recta/Z de pie') === 'z', 'las de barra Z');
check(claseDeBarra('Farmer walk con trap bar') === 'hex' && claseDeBarra('Peso muerto con barra hexagonal') === 'hex', 'la hexagonal');
check(claseDeBarra('Sentadilla Safety bar') === 'safety' && claseDeBarra('Hatfield squat') === 'safety', 'la safety');
check(['Curl con mancuernas', 'Sentadilla en multipower', 'Buenos días en multipower/safety bar', 'Extensiones desde polea alta con barra V', 'Press en máquina', 'Remo landmine', ''].every((n) => claseDeBarra(n) === null), 'mancuernas, multipower, poleas y máquinas: ninguna');

check(igual(barraDeEjercicio('Press banca'), { clase: 'olimpica', kg: 20 }), 'sin decir nada, la olímpica es de 20');
check(barraDeEjercicio('Curl con barra Z').kg === null && barraDeEjercicio('Curl con mancuernas') === null, 'de la Z no se inventa el peso; y sin barra, nada');
const d = conBarra(null, 'Curl con barra Z', 12);
check(barraDeEjercicio('Curl con barra Z', d).kg === 12 && barraDeEjercicio('CURL con barra z', d).kg === 12 && barraDeEjercicio('Press francés con barra Z', d).kg === null, 'la que dice se recuerda para ese ejercicio y no para otro');
check(barraDeEjercicio('Press banca', { 'press banca': 900 }).kg === 20 && !kgBarraValido('20') && !kgBarraValido(null), 'un valor raro guardado no rompe nada');

check(igual(discosPorLado(32, 12), [10]) && discosPorLado(30, 12) === null && igual(discosPorLado(100), [25, 15]), 'los discos por lado, con la suya');
check(igual(aproximaciones(100, 5).map((x) => x.kg), [20, 40, 60, 75, 85]), 'con la de 20, las aproximaciones de siempre');
check(aproximaciones(42, 8, { barra: 12, paso: 2.5 }).every((x) => x.discos), 'con una de 12, solo cargas que se pueden montar');

const s = (n) => ({ id: 'a', series: 3, reps_min: 5, reps_max: 5, ejercicio: { nombre: n } });
const con = (n, kg, b) => ahoraToca({ ejercicios: [s(n)], propuestaDe: () => ({ kg, reps: 5 }), barraDe: () => b });
check(con('Curl', 32, 12).discos && con('Curl', 32, 12).barra === 12 && !con('Curl', 32, 0).discos && !con('Curl', 12, 12).discos, 'en el descanso, los discos solo con una barra que se sabe cuánto pesa');

check(BARRAS.every((b) => b.ejemplos.length && b.ejemplos.every((x) => /^https:\/\//.test(x.url) && x.kg >= b.de && x.kg <= b.a)), 'cada cifra lleva su página y está dentro de lo que se dice');
check(BARRAS.every((b) => Math.min(...b.ejemplos.map((x) => x.kg)) === b.de && Math.max(...b.ejemplos.map((x) => x.kg)) === b.a), 'el «de… a…» sale de los ejemplos, no de más');
check(rango(BARRAS.find((b) => b.clave === 'z')) === 'de 9,5 a 12 kg' && rango(BARRAS[0]) === '20 kg', 'y se escribe con coma');
check(Object.values(KG_BARRA).every((xs) => xs.length === 4 && xs.every(kgBarraValido)), 'cuatro pesos para elegir en cada una');

fijarUnidadPeso('lb');
check(enVista(20) === 45 && enVista(15) === 35 && enVista(25) === 55 && barraDeEjercicio('Press banca').kg === 45, 'en libras: 45, 35 y 55');
fijarUnidadPeso('kg');
console.log(`\n${bien} correctas, ${mal} fallidas`); if (mal) process.exit(1);
