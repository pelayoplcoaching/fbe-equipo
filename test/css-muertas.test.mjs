// (v0.362.3) La poda de estilos al montar la app (scripts/css-muertas.mjs): quita solo lo que nunca llega a verse.
//   Suelta:  node test/css-muertas.test.mjs
import { sinMuertas, trozos, partir } from '../scripts/css-muertas.mjs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  \u2713', m); } else { fallos++; console.log('  \u2717', m); } };
const da = (css) => sinMuertas(css).css;
console.log('Los estilos que nunca se ven');

check(da('.a{color:red;top:0}.b{top:1px}.a{color:blue}') === '.a{top:0}.b{top:1px}.a{color:blue}', 'la misma propiedad del mismo selector, más abajo: la primera sobra');
check(da('.a{color:red}.a{color:blue}') === '.a{color:blue}', 'y si la regla se queda vacía, se va entera');
check(da('.a,.b{color:red}.a{color:blue}') === '.a,.b{color:red}.a{color:blue}' && da('.a,.b{color:red}.b{color:tan}.a{color:blue}') === '.b{color:tan}.a{color:blue}', 'en una lista, solo si los dos están pisados');
check(da('.a{color:red}@media (min-width:9px){.a{color:blue}}') === '.a{color:red}@media (min-width:9px){.a{color:blue}}', 'lo que pisa un @media se queda: no siempre vale');
check(da('@media (min-width:9px){.a{color:blue}}.a{color:red}') === '.a{color:red}', 'lo de dentro de un @media que luego pisa una regla de fuera, sobra');
check(da('@media (min-width:9px){.a{color:blue}}@media (min-width:9px){.a{color:red}}@media print{.a{color:tan}}') === '@media (min-width:9px){.a{color:red}}@media print{.a{color:tan}}', 'dentro del mismo @media, igual; de otro, no');
check(da('.a{color:red!important}.a{color:blue}') === '.a{color:red!important}.a{color:blue}' && da('.a{color:red!important}.a{color:blue!important}') === '.a{color:blue!important}', 'una con !important solo la quita otra con !important');
check(da('.a{height:9px}.a{height:100dvh}') === '.a{height:9px}.a{height:100dvh}', 'si la que pisa usa algo que un navegador puede no entender, la primera se queda de red');
check(da('.a{height:100vh;height:100dvh}') === '.a{height:100vh;height:100dvh}', 'dos seguidas en la misma regla (una de red de la otra) no se tocan');
check(da('.a{color:red}.a,.b::-webkit-x{color:blue}') === '.a{color:red}.a,.b::-webkit-x{color:blue}', 'una lista con algo de un solo navegador puede no valer entera: no quita nada');
check(da('.a{background:url("a;}.b{")}.a{color:red}') === '.a{background:url("a;}.b{")}.a{color:red}', 'las comillas y los paréntesis se respetan');
check(da('@keyframes k{from{top:0}to{top:1px}}@font-face{font-family:x;src:url(a)}@keyframes k{from{top:0}to{top:2px}}').split('@keyframes').length === 3, 'los movimientos y las letras no se tocan');
check(da('@import "a.css";.a{color:red}') === '@import "a.css";.a{color:red}' && trozos('.a{b:c}').length === 1 && partir('a(b,c),d', ',').length === 2, 'lo suelto se queda y las listas se parten bien');

console.log(`${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
