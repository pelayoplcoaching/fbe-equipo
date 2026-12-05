// (5/12/2026) Belleza por capítulos: lo poco de lógica que lleva (solo para pintar). node test/belleza-capitulos.test.mjs
import { grupoDeMusculo, musculosDeTexto, seriesDeFicha, ZONA_GRUPO, nivelDeExperiencia, filaEsSuya, partirError } from '../web/src/logica/musculos-texto.js';
import { ZONAS_MOLESTIA } from '../web/src/logica/ficha-extras.js';
import { GRUPOS } from '../web/src/logica/calculos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Capítulo 4 · Técnica: los músculos de una ficha, con su grupo');
check(grupoDeMusculo('Pectoral mayor') === 'pectoral' && grupoDeMusculo('tríceps') === 'triceps' && grupoDeMusculo('Deltoides anterior') === 'deltoides', 'pectoral, tríceps y deltoides');
check(grupoDeMusculo('Bíceps femoral') === 'isquiotibiales' && grupoDeMusculo('bíceps') === 'biceps', '«bíceps femoral» es isquiotibial; el bíceps solo, bíceps');
check(grupoDeMusculo('Glúteo mayor') === 'gluteo' && grupoDeMusculo('cuádriceps') === 'cuadriceps' && grupoDeMusculo('Erectores (lumbar)') === 'lumbares', 'glúteo, cuádriceps y lumbares (con o sin tilde)');
check(grupoDeMusculo('Algo raro') === null, 'lo que no conoce, sin grupo (sale sin punto de color)');
const ms = musculosDeTexto('Pectoral mayor, tríceps y deltoides');
check(ms.length === 3 && ms.map((m) => m.grupo).join() === 'pectoral,triceps,deltoides' && ms[0].texto === 'Pectoral mayor', 'parte la lista por comas y por «y», con el texto tal cual');
const s = seriesDeFicha('Cuádriceps, glúteo', 'Isquiotibiales');
check(s.cuadriceps > s.isquiotibiales && s.gluteo === s.cuadriceps && Object.keys(s).length === 3, 'el mapa: los principales a tope y los secundarios a medias');
check(Object.values(seriesDeFicha('', '')).length === 0, 'sin músculos, nada que pintar');
const grupos = new Set(GRUPOS.map(([g]) => g));
check(ZONAS_MOLESTIA.every((z) => grupos.has(ZONA_GRUPO[z])), `cada zona de molestia tiene un grupo del mapa que la dibuja (${ZONAS_MOLESTIA.length})`);
check(nivelDeExperiencia('ninguna') === 'principiante' && nivelDeExperiencia('1_3') === 'intermedio' && nivelDeExperiencia('mas_5') === 'avanzado' && nivelDeExperiencia(null) === null, 'su experiencia, en el nivel de la ficha');
check(filaEsSuya('Fuerza', ['fuerza']) && filaEsSuya('Hipertrofia', ['musculo']) && !filaEsSuya('Resistencia muscular', ['fuerza']) && !filaEsSuya('Fuerza', []), 'su fila de la tabla, por su objetivo');
const e = partirError('**Codos en cruz**: carga el hombro. Llévalos a media altura.');
check(e.error === '**Codos en cruz**' && e.explica === 'carga el hombro. Llévalos a media altura.', 'un error de la ficha, partido en el error y lo que explica');
check(partirError('**Despegar el glúteo** del banco al empujar.').explica === '', 'sin dos puntos, todo arriba');

// (5/12/2026) Un color que no existe deja la letra del color de su fondo: «Empezar por ella» salió en blanco sobre blanco
// por un `var(--noche)` (que solo existe, como medida, en la pantalla de entrada). Cada variable que usan los estilos de los
// capítulos sin valor de reserva tiene que estar definida para toda la app (en :root), en la propia hoja o desde el código.
console.log('Los estilos de los capítulos: ninguna variable que no exista');
{
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../web/src/', import.meta.url);
  const hojas = readdirSync(dir).filter((f) => f.endsWith('.css'));
  const limpia = (f) => readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const definidas = new Set();
  for (const f of hojas) for (const m of limpia(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (f !== 'capitulos.css' && !/:root\b/.test(m[1])) continue;
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:/g)) definidas.add(d[1]);
  }
  const codigo = (function leer(d) {
    return readdirSync(d, { withFileTypes: true }).map((e) => e.isDirectory() ? leer(new URL(`${e.name}/`, d)) : /\.jsx?$/.test(e.name) ? readFileSync(new URL(e.name, d), 'utf8') : '').join('\n');
  })(dir);
  const DE_SU_CAJA = new Set(['--nota']);   // la pone su caja ([data-nota]), no :root
  const usadas = new Set([...limpia('capitulos.css').matchAll(/var\((--[\w-]+)\s*\)/g)].map((m) => m[1]));
  const sinDefinir = [...usadas].filter((t) => !definidas.has(t) && !DE_SU_CAJA.has(t) && !codigo.includes(`'${t}'`) && !codigo.includes(`"${t}"`));
  check(usadas.size > 40 && sinDefinir.length === 0, `las ${usadas.size} variables que usa capitulos.css existen para toda la app${sinDefinir.length ? ` (faltan: ${sinDefinir.join(', ')})` : ''}`);
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
