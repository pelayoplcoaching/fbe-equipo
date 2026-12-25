// Comer fuera, por cadenas (24/12/2026): las cifras son las de la tabla de cada cadena y cuadran; sin cifras a quien no cuenta kcal.
//   node test/cadenas-fuera.test.mjs
import { readFileSync } from 'node:fs';
import { CADENAS, cadenaDeTexto, cadenaPorId, pautaDeCadena } from '../web/src/logica/cadenas-fuera.js';
let ok = 0, fallos = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const todos = CADENAS.flatMap((c) => [...c.platos, ...c.acompanar].map((x) => [c.nombre, ...x]));

console.log('Las cadenas');
check(CADENAS.map((c) => c.nombre).join() === "McDonald's,Burger King,KFC,Subway,Five Guys,Telepizza" && new Set(CADENAS.map((c) => c.id)).size === 6, 'seis: las que publican su tabla de España');
check(CADENAS.every((c) => /^https:\/\/(www\.burgerking\.es|mcdonalds\.es|static\.kfc\.es|subwayspain\.com|www\.fiveguys\.es|statices\.telepizza\.com)\//.test(c.url) && /20\d\d$/.test(c.visto)), 'cada una, con su propia tabla y de cuándo es');
{
  // La energía sale de lo demás: 4 kcal por gramo de proteína y de hidrato y 9 de grasa (la fibra y los redondeos mueven un poco)
  const mal = todos.filter(([, , k, p, g, h]) => Math.abs(k - (4 * p + 4 * h + 9 * g)) > Math.max(12, k * 0.075));
  check(!mal.length, `las kcal de los ${todos.length} platos cuadran con su proteína, su grasa y sus hidratos ${mal.map((x) => x.slice(0, 3).join(' ')).join(' · ')}`);
}
check(CADENAS.every((c) => c.platos.length >= 5 && c.platos.every((x, i, xs) => !i || xs[i - 1][2] / xs[i - 1][1] >= x[2] / x[1] - 1e-3)), 'van delante los que más proteína llevan para lo que suman');

console.log('\nLo que se enseña');
const con = pautaDeCadena(cadenaPorId('mcdonalds'), { cifras: true, g: 35 }), sin = pautaDeCadena(cadenaPorId('mcdonalds'));
check(con.platos[1].nombre === 'Cuarto de Libra' && con.platos[1].proteina === 33 && con.platos[1].kcal === 547 && con.llega === 'Buscas unos 35 g de proteína en esta comida: llegas con el marcado.' && con.platos.filter((x) => x.llega).map((x) => x.nombre).join() === 'Cuarto de Libra' && /llegas con cualquiera\.$/.test(pautaDeCadena(cadenaPorId('mcdonalds'), { cifras: true, g: 14 }).llega), 'con su plan: la proteína, las kcal y con cuáles llega a lo que busca');
check(sin.platos.every((x) => x.kcal === undefined && x.proteina === undefined) && !sin.llega && !sin.por && CADENAS.every((c) => !/\d+ ?(kcal|g\b)/.test([JSON.stringify(pautaDeCadena(c).platos), pautaDeCadena(c).consejo, pautaDeCadena(c).fuente].join(' '))), 'sin contar kcal, ni una cifra de los platos');
check(/ningún plato llega solo/.test(pautaDeCadena(cadenaPorId('subway'), { cifras: true, g: 60 }).llega) && pautaDeCadena(cadenaPorId('telepizza'), { cifras: true, g: 30 }).llega === '' && /100 g/.test(pautaDeCadena(cadenaPorId('telepizza'), { cifras: true }).por), 'si ninguno llega, lo dice; y donde la tabla es por 100 g, no hace la cuenta');
check(cadenaDeTexto("McDonald's")?.id === 'mcdonalds' && cadenaDeTexto('mcdonalds con los niños')?.id === 'mcdonalds' && cadenaDeTexto('KFC')?.id === 'kfc' && cadenaDeTexto('Burger King')?.id === 'burgerking' && cadenaDeTexto('Five Guys, con Marta')?.id === 'fiveguys' && !cadenaDeTexto('Cena con amigos') && !cadenaDeTexto(''), 'al abrirla después, la cadena sale de lo que quedó escrito');
{
  const ui = readFileSync(new URL('../web/src/ui/ComerFuera.jsx', import.meta.url), 'utf8');
  check(/cifras: conKcal && !tca\.cargando && tca\.datos !== true/.test(ui), 'con antecedente de TCA (o mientras no se sabe), sin cifras');
}
console.log('\nLas fotos');
{
  const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url)), FOTOS = JSON.parse(lee('web/src/datos/cadenas-fotos.json')), LISTA = JSON.parse(lee('web/src/datos/imagenes-cadenas.json'));
  const platos = CADENAS.flatMap((c) => [...c.platos, ...c.acompanar].map((x) => `${c.id}|${x[0]}`)), con = Object.entries(FOTOS).flatMap(([c, xs]) => Object.keys(xs).map((n) => `${c}|${n}`));
  check(platos.slice().sort().join() === con.slice().sort().join(), `cada plato tiene la suya, y ninguna es de un plato que ya no está (${con.length})`);
  const usadas = new Set(Object.values(FOTOS).flatMap((x) => Object.values(x)));
  check([...usadas].every((id) => LISTA[id]?.proporcion.join() === '1,1' && Object.keys(LISTA[id].archivos).join() === '96,192') && Object.keys(LISTA).every((id) => usadas.has(id) || id === 'cadenas-cabecera'), `las ${usadas.size} fotos, cuadradas, a 96 y 192, y no sobra ninguna`);
  const ui = lee('web/src/ui/ComerFuera.jsx').toString();
  check(/Las fotos son orientativas\./.test(ui) && !/imagenes-cadenas|cadenas-fotos/.test(lee('web/src/main.jsx') + lee('web/src/datos/lista-imagenes.js')), 'dice que son orientativas, y viajan con la hoja, no al abrir la app');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`); process.exit(fallos ? 1 : 0);
