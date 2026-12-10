// Nutrición, tanda 2: la compra y la cocina (9/12/2026; visto bueno de Pelayo a las tandas el 9/12). La lista de la compra
// (qué días, «siempre tengo», añadir a mano, para cuántos y compartirla), «Tu tarde de táper», cocinar para más de uno y el
// menú en papel. Lógica pura y que la app lo tenga enchufado. Uso: node test/nutricion-compra.test.mjs
import { readFileSync } from 'node:fs';
import { listaCompra } from '../web/src/logica/comidas.js';
import { CLAVE_TENGO, CLAVE_CASA, claveMano, MAX_CASA, MAX_MANO, TOMAS_CASA, diasConMenu, diasDeSerie, deLosDias, limpiarCasa, entradasDeCasa, repartoDeCasa, limpiarTengo, alternarTengo,
  repartirLista, limpiarMano, anadirAMano, quitarDeMano, listaDeLaCasa, textoParaCompartir, textoPendiente, tardeDeTaper, textoVecesTaper, porQueTaper, menuEnPapel } from '../web/src/logica/compra.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');

const LUNES = '2026-12-14';
const R = [
  { id: 'curry', nombre: 'Pollo al curry', raciones: 1, kcal: 600, minutos: 35, libro: { batch: 'Sí' }, ingredientes: [{ nombre: 'Pechuga de pollo', cantidad: 150, unidad: 'g' }, { nombre: 'Arroz basmati', cantidad: 80, unidad: 'g' }, { nombre: 'Aceite de oliva', cantidad: 10, unidad: 'ml' }] },
  { id: 'lentejas', nombre: 'Lentejas con verduras', raciones: 4, kcal: 450, minutos: 50, libro: { batch: 'Sí (4 raciones)' }, ingredientes: [{ nombre: 'Lentejas', cantidad: 320, unidad: 'g' }, { nombre: 'Zanahoria', cantidad: 2, unidad: 'ud' }, { nombre: 'Aceite de oliva', cantidad: 20, unidad: 'ml' }] },
  { id: 'ensalada', nombre: 'Ensalada de garbanzos', raciones: 1, kcal: 400, minutos: 10, libro: { batch: 'Parcial' }, ingredientes: [{ nombre: 'Garbanzos cocidos', cantidad: 200, unidad: 'g' }] },
  { id: 'tostada', nombre: 'Tostadas con huevo', raciones: 1, kcal: 350, minutos: 8, libro: { batch: 'No' }, ingredientes: [{ nombre: 'Pan integral', cantidad: 60, unidad: 'g' }, { nombre: 'Huevos', cantidad: 2, unidad: 'ud' }] },
  { id: 'salmon', nombre: 'Salmón al horno', raciones: 1, kcal: 500, libro: { batch: 'No' }, ingredientes: [{ nombre: 'Salmón', cantidad: 150, unidad: 'g' }] },
];
const A = [{ receta_id: 'curry', factor: 1.2 }];
let n = 0;
const E = (fecha, toma, receta_id, extra = {}) => { const r = R.find((x) => x.id === receta_id); return { id: `e${++n}`, fecha, toma, receta_id, texto: r ? r.nombre : extra.texto, raciones: 1, orden: n, kcal: r ? r.kcal : null, proteina_g: r ? 30 : null, carbos_g: null, grasa_g: null, hecho: false, ...extra }; };
const ENT = [
  E('2026-12-14', 'desayuno', 'tostada'), E('2026-12-14', 'comida', 'curry'), E('2026-12-14', 'cena', 'salmon'),
  E('2026-12-15', 'desayuno', 'tostada'), E('2026-12-15', 'comida', 'lentejas'), E('2026-12-15', 'cena', 'ensalada'),
  E('2026-12-17', 'comida', 'curry'), E('2026-12-17', 'cena', 'lentejas'), E('2026-12-17', 'merienda', null, { texto: 'Fruta y yogur' }),
];

console.log('Qué días');
{
  check(diasConMenu(ENT, LUNES).join() === '2026-12-14,2026-12-15,2026-12-17' && diasConMenu([], LUNES).length === 0, 'los días de la semana con algo en el menú, en orden');
  check(diasDeSerie(ENT, LUNES, '2026-12-15').join() === '2026-12-15,2026-12-17' && diasDeSerie(ENT, LUNES, '2026-12-10').length === 3 && diasDeSerie(ENT, LUNES, '2026-12-25').length === 3 && diasDeSerie(ENT, LUNES, '2026-12-19').length === 0,
    'de serie: en la semana en curso, de hoy en adelante; en otra semana, todos');
  check(deLosDias(ENT, ['2026-12-17']).length === 3 && deLosDias(ENT, []).length === 0, 'y la lista sale solo de los días elegidos');
}

console.log('\nPara cuántos');
{
  check(limpiarCasa(3) === 3 && limpiarCasa(0) === 1 && limpiarCasa(99) === MAX_CASA && limpiarCasa('x') === 1 && limpiarCasa(2.4) === 2 && MAX_CASA === 6 && TOMAS_CASA.join() === 'comida,cena', 'de 1 a 6 personas; los demás comen de la olla en comida y cena');
  const para3 = entradasDeCasa(ENT, 3);
  const extra = para3.filter((e) => e.de_casa);
  check(entradasDeCasa(ENT, 1) === ENT && extra.length === 6 && extra.every((e) => e.raciones === 2 && e.factor_fijo === 1 && TOMAS_CASA.includes(e.toma) && e.receta_id) && para3.length === ENT.length + 6,
    'para 3: por cada comida y cena con receta, dos raciones más de la receta, sin el ajuste del atleta (el desayuno y lo escrito a mano, no)');
  const una = listaCompra(deLosDias(ENT, ['2026-12-14']), R, A), tres = listaCompra(entradasDeCasa(deLosDias(ENT, ['2026-12-14']), 3), R, A);
  const g = (l, clave) => l.items.find((i) => /pechuga/i.test(i.nombre))?.cantidad;
  check(g(una) === 180 && g(tres) === 480, `la pechuga del curry: 180 g para ella (×1,2) y 480 g para tres (180 + 2 × 150): ${g(una)} y ${g(tres)}`);
  const rep = repartoDeCasa(1.2, 3);
  check(rep.tuya === 1.2 && rep.otras === 2 && rep.total === 3.2 && repartoDeCasa(1, 1).total === 1 && repartoDeCasa(null, 0).total === 1 && repartoDeCasa(0.85, 2).total === 1.85, 'cocinando una receta para varios: la suya, ajustada; las demás, la ración de la receta');
}

console.log('\nSiempre tengo y a mano');
{
  const lista = listaCompra(ENT, R, A);
  const aceite = lista.items.find((i) => /aceite/i.test(i.nombre)).clave;
  check(limpiarTengo([aceite, aceite, '', null, ' sal ']).join() === `${aceite},sal` && alternarTengo([], aceite).join() === aceite && alternarTengo([aceite], aceite).length === 0 && limpiarTengo('x').length === 0, 'lo que siempre hay en casa: sin repetir, y se pone y se quita');
  const { comprar, enCasa } = repartirLista(lista, [aceite]);
  check(enCasa.length === 1 && enCasa[0].clave === aceite && comprar.length === lista.items.length - 1 && !comprar.some((i) => i.clave === aceite) && repartirLista(lista, []).comprar.length === lista.items.length, 'sale de lo que hay que comprar y se queda aparte');
  check(anadirAMano([], 'Papel de cocina, lavavajillas\n  café  ').join('|') === 'Papel de cocina|lavavajillas|café' && anadirAMano(['Café'], 'café, Pilas').join('|') === 'Café|Pilas' && quitarDeMano(['Café', 'Pilas'], 'Café').join() === 'Pilas'
    && limpiarMano(Array.from({ length: 60 }, (_, i) => `cosa ${i}`)).length === MAX_MANO && limpiarMano(['x'.repeat(200)])[0].length === 60 && claveMano(LUNES) === 'fbe-compra-mano-2026-12-14',
    'añadir a mano: varias cosas de una vez (comas o líneas), sin repetir, con tope, y por semana');
  const todo = listaDeLaCasa({ entradas: ENT, recetas: R, asignaciones: A, dias: ['2026-12-14', '2026-12-15'], casa: 2, tengo: [aceite], mano: ['Café'] });
  check(todo.comprar.length > 3 && todo.enCasa.length === 1 && todo.mano.join() === 'Café' && todo.libres.length === 0 && listaDeLaCasa({ entradas: ENT, recetas: R, asignaciones: A }).libres.join() === 'Fruta y yogur',
    'la lista entera: esos días, para los de casa, sin lo que siempre tiene y con lo añadido');
  const texto = textoParaCompartir(todo, { titulo: 'Lista de la compra, 14 a 20 dic', tachados: [todo.comprar[0].clave, 'mano:Café'], casa: 2 });
  check(texto.startsWith('Lista de la compra, 14 a 20 dic (para 2)\n') && !/aceite/i.test(texto) && /Además:\n☑ Café/.test(texto) && (texto.match(/☑/g) || []).length === 2 && /☐ /.test(texto) && /:\n/.test(texto),
    'en texto para compartirla: por secciones, con lo ya comprado marcado, lo añadido al final y sin lo que siempre tiene');
  check(textoPendiente(todo, []) === `${todo.comprar.length + 1} cosas por comprar` && textoPendiente(todo, [...todo.comprar.map((i) => i.clave), 'mano:Café']) === 'Todo comprado'
    && textoPendiente({ comprar: todo.comprar.slice(0, 1), mano: [] }, []) === '1 cosa por comprar' && textoPendiente({ comprar: [], mano: [] }, []) === '', 'y cuánto queda: «12 cosas por comprar», «Todo comprado»');
  check(CLAVE_TENGO === 'fbe-compra-tengo' && CLAVE_CASA === 'fbe-compra-casa', 'se guarda en el móvil, con sus claves');
}

console.log('\nTu tarde de táper');
{
  const t = tardeDeTaper(ENT, R);
  check(t.map((x) => x.id).join() === 'lentejas,curry,ensalada', `lo que conviene cocinar de una vez, de lo que más tarda a lo que menos (${t.map((x) => `${x.nombre} ${x.tiempo}`).join(', ')})`);
  check(!t.some((x) => x.id === 'tostada' || x.id === 'salmon'), 'no entran las que el recetario dice que no son para varios días, aunque se repitan (las tostadas de cada mañana)');
  const curry = t.find((x) => x.id === 'curry'), lentejas = t.find((x) => x.id === 'lentejas'), ens = t.find((x) => x.id === 'ensalada');
  check(curry.veces === 2 && curry.raciones === 2 && curry.dias.join() === '2026-12-14,2026-12-17' && curry.tipo === 'varios' && lentejas.tomas.join() === 'comida,cena' && ens.tipo === 'parte' && ens.veces === 1,
    'cada una: cuántas veces, cuántas raciones, qué días y por qué entra');
  check(porQueTaper(curry) === 'Para varios días' && porQueTaper(lentejas) === 'Para varios días (4 raciones)' && porQueTaper(ens) === 'Se adelanta en parte' && textoVecesTaper(curry) === '2 veces' && textoVecesTaper(ens) === '1 vez', 'con sus textos');
  const SUYAS = [{ id: 'guiso', nombre: 'Guiso de ternera', raciones: 1, kcal: 500, minutos: 90, ingredientes: [] }, { id: 'arroz', nombre: 'Arroz con verduras', raciones: 1, kcal: 400, libro: {}, ingredientes: [] }, { id: 'una', nombre: 'Merluza', raciones: 1, kcal: 300, ingredientes: [] }];
  const E2 = (fecha, toma, id) => ({ id: `s${fecha}${toma}`, fecha, toma, receta_id: id, texto: id, raciones: 1, orden: 1 });
  const rep = tardeDeTaper([E2('2026-12-14', 'comida', 'arroz'), E2('2026-12-15', 'comida', 'arroz'), E2('2026-12-14', 'cena', 'guiso'), E2('2026-12-16', 'cena', 'guiso'), E2('2026-12-17', 'cena', 'una')], SUYAS);
  check(rep.map((x) => `${x.id}:${x.tipo}`).join() === 'guiso:repite,arroz:repite' && porQueTaper(rep[0]) === 'La repites' && rep[1].minutos === null, 'de las que no dicen nada (las que pone el coach), las que se repiten (la que no dice su tiempo, al final)');
  const desayuno = tardeDeTaper([E2('2026-12-14', 'desayuno', 'arroz'), E2('2026-12-15', 'desayuno', 'arroz'), E2('2026-12-16', 'merienda', 'arroz')], SUYAS);
  check(desayuno.length === 0, 'un desayuno o una merienda que se repite no entra: se hace en el momento');
  const dosVeces = tardeDeTaper([E2('2026-12-14', 'comida', 'guiso'), E2('2026-12-16', 'cena', 'guiso')], [SUYAS[0], { ...SUYAS[0], libro: { batch: 'Sí (6 raciones)' } }]);
  check(dosVeces.length === 1 && dosVeces[0].tipo === 'varios' && porQueTaper(dosVeces[0]) === 'Para varios días (6 raciones)', 'si la receta viene dos veces (la del atleta y la del equipo), manda la que trae lo que dice el recetario');
  check(tardeDeTaper(ENT, R, { casa: 3 }).find((x) => x.id === 'curry').raciones === 6 && tardeDeTaper([], R).length === 0 && tardeDeTaper([E('2026-12-14', 'merienda', null, { texto: 'Fruta' })], R).length === 0,
    'con los de casa, sus raciones cuentan; sin recetas en el menú, nada');
}

console.log('\nEl menú en papel');
{
  const m = menuEnPapel(ENT, LUNES, ['desayuno', 'comida', 'merienda', 'cena']);
  check(m.length === 3 && m[0].fecha === '2026-12-14' && m[0].tomas.map((t) => t.nombre).join() === 'Desayuno,Comida,Cena' && m[0].tomas[1].lineas.join() === 'Pollo al curry' && m[0].total.kcal === 1450,
    'la semana en filas: solo los días con algo, las comidas en su orden y lo que suma cada día');
  check(m[2].tomas.map((t) => t.toma).join() === 'comida,merienda,cena' && m[2].tomas[1].lineas.join() === 'Fruta y yogur'
    && menuEnPapel([E('2026-12-14', 'comida', 'curry', { raciones: 1.5 })], LUNES, [])[0].tomas[0].lineas.join() === 'Pollo al curry (1,5 raciones)' && menuEnPapel([], LUNES, []).length === 0,
    'con lo escrito a mano y las raciones cuando no es una');
}

console.log('\nEnchufado en la app');
{
  const comun = src('ui/ComidasComun.jsx'), hojas = src('ui/CompraCocina.jsx'), equipo = src('ui/RecetarioEquipo.jsx'), css = src('productos.css'), comidas = src('logica/comidas.js');
  check(/const HojaCompra = perezoso\(\(\) => import\('\.\/CompraCocina\.jsx'\), 'HojaCompra'/.test(comun) && /'HojaTaper'/.test(comun) && /'HojaMenuPapel'/.test(comun) && !/function HojaCompra/.test(comun),
    'las tres hojas (la lista, la tarde de táper y la semana en papel), en su propio trozo: se piden al abrirlas');
  check(/hayTaper && <button class="btn" data-menu-taper=""/.test(comun) && /data-menu-papel=""/.test(comun) && /<HojaCompra entradas=\{entradas\} recetario=\{recetario\} lunes=\{lunes\} esCoach=\{esCoach\}/.test(comun),
    'en el menú de la semana: «Tarde de táper» (solo si hay algo que adelantar) y «En papel o PDF»');
  check(/const casa = esCoach \? 1 : limpiarCasa\(casaPref\), tengo = esCoach \? \[\] : limpiarTengo\(tengoPref\), mano = esCoach \? \[\] : limpiarMano\(manoPref\)/.test(hojas),
    'el coach, que mira la lista de otro, no le aplica lo de su móvil (para cuántos, lo que siempre tiene, lo añadido)');
  check(/navigator\.share\(\{ title: 'Lista de la compra', text: texto\(\) \}\)/.test(hojas) && /e\?\.name !== 'AbortError'/.test(hojas) && /Copiar la lista/.test(hojas),
    'se comparte con la hoja del móvil (si la cierra, no pasa nada) o se copia');
  check(/class="compra-item"/.test(hojas) && /class="btn-texto compra-recetas"/.test(hojas) && /class="compra-detalle"/.test(hojas) && /data-compra-tengo/.test(hojas) && /data-compra-mano/.test(hojas) && /data-compra-quedan/.test(hojas),
    'la lista sigue siendo la de antes (por secciones, «en 3 recetas»), con lo nuevo');
  check(/papel\.className = 'papel-imprimir'/.test(hojas) && /nodo\.cloneNode\(true\)/.test(hojas) && /window\.addEventListener\('afterprint', fin\)/.test(hojas) && /html\[data-imprimir-papel\] body > \*:not\(\.papel-imprimir\) \{ display: none !important; \}/.test(css),
    'la semana en papel se imprime sola en la página (una copia fuera de la hoja), y se recoge al acabar');
  check(/No se manda a nadie|no se manda a nadie/.test(hojas), 'y dice que se prepara en el móvil y no se manda a nadie');
  check(/usePreferencia\('fbe-receta-casa', false\)/.test(equipo) && /deCasa \? lineasIngredientes\(r, 1, reparto\.total\) : lineasIngredientes\(r, raciones, f\)/.test(equipo) && /data-receta-reparto/.test(equipo),
    'en la receta ajustada a su plan, con varias raciones: «Las demás son para otros de casa» (la suya ajustada y las otras, la de la receta)');
  check(/e\.factor_fijo \?\? factor\[r\.id\] \?\? factorDeEntrada\(e, r\) \?\? 1/.test(comidas), 'la lista de la compra respeta las raciones sin ajustar de los demás');
  check(/\.compra-chip:not\(#n\) \{ min-height: 44px; \}/.test(css) && /prefers-reduced-motion: reduce\) \{ \.compra-tengo/.test(css) && !/[^\x00-\x7F]/.test(css.slice(css.indexOf('(nutricion, tanda 2)'))), 'sus estilos: toques de 44 px, sin movimiento si no se quiere y en ASCII');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
