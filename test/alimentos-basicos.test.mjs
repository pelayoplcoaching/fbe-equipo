// (10/12/2026, nutrición, tanda 6, mejora 13) Los alimentos básicos, sin envase, del buscador de «Apuntar la nutrición»:
// la lista (generada de la tabla de la USDA y, lo que ella no tiene, de la francesa Ciqual y la española BEDCA, por scripts/alimentos-basicos.py),
// la búsqueda y la forma de producto.
import { readFileSync } from 'node:fs';
import * as B from '../web/src/logica/alimentos-basicos.js';
import { ALIMENTOS_BASICOS as L, GRUPOS_BASICOS as G, FUENTE_BASICOS as F, FUENTES_BASICOS as FF } from '../web/src/datos/alimentos-basicos.js';
import { macrosDeCantidad, cantidadInicial, textoPor100, conReciente, recientesValidos } from '../web/src/logica/alimentos.js';

let bien = 0, mal = 0;
const check = (c, t) => { if (c) { bien++; console.log(`  ✓ ${t}`); } else { mal++; console.log(`  ✗ ${t}`); } };
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('La lista');
{
  const grupos = G.map((g) => g[0]);
  const malas = L.filter((f) => !B.filaBasicaValida(f, grupos));
  check(L.length >= 120 && L.length <= 200 && malas.length === 0, `${L.length} alimentos, cada uno con el id de su tabla, su grupo, su nombre y sus cifras por 100 g en orden${malas.length ? `: ${malas.slice(0, 3).map((f) => f?.[2]).join(', ')}` : ''}`);
  check(new Set(L.map((f) => `${f[11] || 'usda'}:${f[0]}`)).size === L.length && new Set(L.map((f) => B.limpioBasico(f[2]))).size === L.length, 'sin alimentos ni nombres repetidos');
  check(grupos.length === 10 && grupos.every((g) => L.some((f) => f[1] === g)) && G.every((g) => g[1].length > 3), `diez grupos, todos con algo (${G.map((g) => `${g[1]} ${L.filter((f) => f[1] === g[0]).length}`).join(' · ')})`);
  check(F.nombre === 'USDA FoodData Central' && /^https:\/\/fdc\.nal\.usda\.gov\//.test(F.url) && /GENERADO por scripts\/alimentos-basicos\.py/.test(lee('web/src/datos/alimentos-basicos.js')), 'la fuente va dicha (USDA FoodData Central) y el archivo es generado, no escrito a mano');
  // la selección y la lista dicen lo mismo: los mismos id, en el mismo orden, con el mismo nombre y la misma ración
  const tsv = lee('scripts/alimentos-basicos.tsv').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('\t'));
  check(tsv.length === L.length && tsv.every((c, i) => c[0] === (L[i][11] ? `${L[i][11]}:${L[i][0]}` : String(L[i][0])) && c[1] === L[i][1] && c[2].trim() === L[i][2] && (c[4] ? Number(c[4]) === L[i][8] && c[5].trim() === L[i][9] : L[i][8] === null && L[i][9] === null)),
    'la lista sale de la selección (scripts/alimentos-basicos.tsv): mismos alimentos, de la misma tabla, con sus nombres y raciones');
  const guion = lee('scripts/alimentos-basicos.py');
  check(/no es una racion que de la USDA/.test(guion) && /le falta algun valor en \{dice\[fuente\]\}/.test(guion) && /no da raciones/.test(guion) && !/kcal\s*=\s*\d/.test(guion), 'el guion que la genera no lleva cifras: las lee de la tabla y se para si una ración no es de la USDA');
  // (v0.316) lo que la USDA no tiene sale de la tabla francesa, y se dice: pocos, sin ración (esa tabla no las da), citados como pide
  const fr = L.filter((f) => f[11] === 'ciqual');
  check(fr.length >= 2 && fr.length <= 12 && fr.every((f) => f[8] === null && f[9] === null) && ['Jamón serrano', 'Merluza en crudo'].every((n) => fr.some((f) => f[2] === n))
    && FF.usda === F && FF.ciqual.cita === 'Anses. 2025. Ciqual French food composition table' && FF.ciqual.licencia === 'CC BY 4.0' && /zenodo\.17550133$/.test(FF.ciqual.doi)
    && /zenodo\.17550133/.test(guion) && /def cifra_ciqual/.test(guion),
    `${fr.length} alimentos que la USDA no tiene salen de la tabla Ciqual (${fr.map((f) => f[2]).join(', ')}), sin ración y con su cita`);
  // (0.371.1) y su licencia, en licencias/ como las demás: la cita, el enlace a la licencia y lo que se ha cambiado
  const licFr = lee('web/licencias/ciqual.txt');
  check(licFr.includes(FF.ciqual.cita) && licFr.includes('10.5281/zenodo.17550133') && licFr.includes('https://creativecommons.org/licenses/by/4.0/') && /Cambios hechos/.test(licFr) && fr.every((f) => licFr.includes(String(f[0])))
    && /licencias\/ciqual\.txt/.test(lee('scripts/build.mjs')), 'la licencia de la tabla francesa va con la app');
  // (v0.317; Pelayo, 10/12: «los ponemos») el manchego y el de Burgos, que no están en ninguna de esas dos, de la tabla española: solo esos, y citada
  const es = L.filter((f) => f[11] === 'bedca');
  check(es.map((f) => f[2]).sort().join() === 'Queso fresco de Burgos,Queso manchego' && es.every((f) => f[8] === null && f[9] === null && f[1] === 'lacteos')
    && FF.bedca.cita === 'AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)' && /^https:\/\/www\.bedca\.net\//.test(FF.bedca.url)
    && /KJ_A_KCAL_BEDCA = 0\.24/.test(guion) && /def leer_bedca/.test(guion) && L.filter((f) => f.length === 12).length === fr.length + es.length,
    'el queso manchego y el fresco de Burgos salen de la tabla española (BEDCA), sin ración y con su cita; ningún otro alimento es de ella');
  // sin marcas ni nombres propios en lo que se ve
  check(!L.some((f) => /ralston|kellogg|nestle|danone|hacendado|bimbo/i.test(f[2])), 'los nombres, sin marcas');
}

console.log('La forma de producto');
{
  const fila = L.find((f) => f[2] === 'Plátano');
  const p = B.productoBasico(fila);
  check(!!p && p.codigo === `usda:${fila[0]}` && p.basico === true && p.unidad === 'g' && p.nombre === 'Plátano' && p.por100.kcal === fila[3] && p.por100.proteina_g === fila[4] && p.por100.carbos_g === fila[5] && p.por100.grasa_g === fila[6] && p.imagen === null,
    'una fila pasa a tener la forma de un producto del escáner, con sus cifras por 100 g');
  const m = macrosDeCantidad(p, p.racion_g);
  check(p.racion_g === fila[8] && cantidadInicial(p) === fila[8] && m.kcal === Math.round(fila[3] * fila[8] / 100) && B.textoRacionBasico(p) === `${fila[9]} (${fila[8]} g)` && /^Por 100 g: \d+ kcal · P /.test(textoPor100(p)),
    `con su ración de la USDA («${B.textoRacionBasico(p)}»: ${m.kcal} kcal), y la hoja le propone esa cantidad`);
  const sin = B.productoBasico(L.find((f) => f[8] === null));
  check(sin.racion_g === null && cantidadInicial(sin) === 100 && B.textoRacionBasico(sin) === '', 'el que no tiene ración empieza en 100 g');
  check(B.esBasico(p) && !B.esBasico({ codigo: '2000000000039', por100: {} }) && B.urlBasico(p) === `https://fdc.nal.usda.gov/food-details/${fila[0]}/nutrients` && B.urlBasico({ codigo: '84' }) === null, 'se distingue de un producto envasado, y enlaza a su ficha en la USDA');
  const rec = recientesValidos(JSON.parse(JSON.stringify(conReciente([], p, 150))));
  check(rec.length === 1 && rec[0].ultima_g === 150 && B.esBasico(rec[0]) && B.urlBasico(rec[0]) === B.urlBasico(p), 'queda entre los últimos sumados, con su última cantidad, y sigue siendo un básico al volver a abrir la app');
  // (v0.316) uno de la tabla francesa: su código y su ficha dicen de dónde es, y sigue siéndolo al volver a abrir la app
  const fr = B.productoBasico(L.find((f) => f[2] === 'Jamón serrano'));
  const recFr = recientesValidos(JSON.parse(JSON.stringify(conReciente([], fr, 40))));
  check(fr.codigo === 'ciqual:28845' && fr.fdc === null && B.esBasico(fr) && B.tablaBasico(fr) === 'ciqual' && B.fuenteBasico(fr) === 'la tabla Ciqual (Anses, 2025)' && B.urlBasico(fr) === 'https://ciqual.anses.fr/'
    && fr.racion_g === null && cantidadInicial(fr) === 100 && B.tablaBasico(recFr[0]) === 'ciqual' && B.fuenteBasico(recFr[0]) === B.fuenteBasico(fr),
    'el jamón serrano es de la tabla francesa: su ficha lo dice y enlaza a ella');
  const man = B.productoBasico(L.find((f) => f[2] === 'Queso manchego'));
  check(man.codigo === 'bedca:2508' && man.fdc === null && B.esBasico(man) && B.tablaBasico(man) === 'bedca' && B.fuenteBasico(man) === 'la tabla española BEDCA (AESAN)' && B.urlBasico(man) === 'https://www.bedca.net/' && cantidadInicial(man) === 100,
    'el queso manchego es de la tabla española: su ficha lo dice y enlaza a ella');
  check(B.tablaBasico(p) === 'usda' && B.fuenteBasico(p) === 'USDA FoodData Central' && B.tablaBasico({ codigo: 'otra:12' }) === null && B.fuenteBasico({ codigo: '84' }) === null && B.urlBasico({ codigo: 'ciqual:0' }) === null,
    'los demás siguen siendo de la USDA, y un código de otra cosa no tiene tabla');
  check(B.filaBasicaValida([1, 'carnes', 'Prueba', 100, 10, 0, 5, 0, null, null, [], 'ciqual'], ['carnes']) && B.filaBasicaValida([1, 'carnes', 'Prueba', 100, 10, 0, 5, 0, null, null, [], 'bedca'], ['carnes']) && !B.filaBasicaValida([1, 'carnes', 'Prueba', 100, 10, 0, 5, 0, null, null, [], 'otra'], ['carnes'])
    && !B.filaBasicaValida([1, 'carnes', 'Prueba', 100, 10, 0, 5, 0, 30, '1 loncha', [], 'ciqual'], ['carnes']), 'una fila de otra tabla que no sea esas tres, o de la francesa con ración, no vale');
  check(B.productoBasico(null) === null && B.productoBasico([1, 'x']) === null && B.productoBasico(['x', 'frutas', '', 1, 1, 1, 1, 1]) === null, 'una fila rota no da producto');
}

console.log('La búsqueda');
{
  const n = (t, max) => B.buscarBasicos(L, t, max).map((p) => p.nombre);
  check(n('').length === 0 && n('a').length === 0 && n('   ').length === 0 && B.buscarBasicos(null, 'arroz').length === 0, 'con menos de dos letras (o sin lista), nada');
  check(n('platano')[0] === 'Plátano' && n('PLÁTANO')[0] === 'Plátano' && n('banana')[0] === 'Plátano', 'sin tildes ni mayúsculas, y por sus otros nombres («banana»)');
  const arroz = n('arroz');
  check(arroz.length >= 4 && arroz.every((x) => /^Arroz/.test(x)) && arroz[0] === 'Arroz blanco cocido', `«arroz»: primero los que empiezan así, en el orden de la lista (${arroz.join(', ')})`);
  const pollo = n('pollo');
  check(pollo.length >= 4 && pollo.every((x) => /pollo/i.test(x)), `«pollo» saca la pechuga y el muslo (${pollo.join(', ')})`);
  check(n('pechuga plancha').join() === 'Pechuga de pollo a la plancha' && n('arroz integral cocido').join() === 'Arroz integral cocido', 'varias palabras: tienen que estar todas');
  check(n('yog').length === 4 && n('yogur griego').length === 2, 'por el principio de una palabra («yog»)');
  check(n('serrano')[0] === 'Jamón serrano' && n('jamon curado')[0] === 'Jamón serrano' && n('merluza')[0] === 'Merluza en crudo' && n('queso batido')[0] === 'Queso fresco batido desnatado (0 %)' && n('manchego')[0] === 'Queso manchego' && n('burgos')[0] === 'Queso fresco de Burgos' && n('queso fresco').includes('Queso fresco de Burgos') && n('queso fresco').includes('Queso fresco batido desnatado (0 %)'),
    'los de las otras dos tablas se buscan igual («serrano», «merluza», «queso batido», «manchego», «burgos»)');
  check(n('xyzzy').length === 0 && n('arroz', 2).length === 2 && B.buscarBasicos(L, 'a', 5).length === 0 && n('de').length <= B.MAX_BASICOS, 'lo que no está no sale, y como mucho los que se piden');
  check(B.limpioBasico('  Jamón  COCIDO (10 %) ') === 'jamon cocido 10 %' && B.limpioBasico(null) === '', 'el texto se limpia igual en la lista y en lo escrito');
}

console.log('En la pantalla');
{
  const ui = lee('web/src/ui/atleta/Productos.jsx'), hoja = lee('web/src/ui/atleta/NutricionHojas.jsx');
  check(/import\('\.\.\/\.\.\/datos\/alimentos-basicos\.js'\)/.test(ui) && !/from '\.\.\/\.\.\/datos\/alimentos-basicos\.js'/.test(ui), 'la lista se pide al abrir el buscador (no viaja al abrir la app)');
  check(/data-basicos=""/.test(ui) && /Alimentos básicos/.test(ui) && /data-basico-fuente=""/.test(ui) && /Valores medios de <a href=\{urlBasico\(producto\)\}[^>]*>\{fuenteBasico\(producto\)\}<\/a>/.test(ui), 'los básicos salen en su sección al escribir, y su ficha dice de dónde son los valores');
  check(/data-sumar-alimento=""/.test(hoja) && /Buscar un alimento/.test(hoja) && /inicio=\{producto === 'buscar' \? 'buscar' : 'inicio'\}/.test(hoja) && /Sumar un producto \(código de barras\)/.test(hoja), 'en «Apuntar la nutrición», «Buscar un alimento» junto al escáner');
}

// (11/12/2026) Las fotos de los básicos: una por alimento (140: los que se ven igual comparten foto, como las tres leches,
// los yogures, los garbanzos cocidos y de bote o el atún al natural y en aceite), hechas en tres tandas (arte/prompts/alimentos-basicos-tanda-1..3.md)
console.log('Las fotos');
{
  const FOTOS = JSON.parse(lee('web/src/datos/basicos-fotos.json')), LISTA = JSON.parse(lee('web/src/datos/imagenes-basicos.json'));
  const codigos = new Set(L.map((f) => `${f[11] || 'usda'}:${f[0]}`));
  check(Object.keys(FOTOS).length === L.length && Object.keys(FOTOS).every((c) => codigos.has(c)), `cada alimento de la lista tiene su foto asignada (${Object.keys(FOTOS).length}), por el código de su tabla`);
  const ids = new Set(Object.values(FOTOS));
  const malas = Object.entries(LISTA).filter(([id, x]) => !ids.has(id) || String(x.proporcion) !== '1,1' || Object.keys(x.archivos).join() !== '96,192,360' || !/^#[0-9a-f]{6}$/.test(x.color)
    || Object.entries(x.archivos).some(([w, f]) => f !== `imagenes/basicos/${id}-${w}.${f.split('.')[1]}.webp` || !readFileSync(new URL(`../web/${f}`, import.meta.url)).length));
  check(Object.keys(LISTA).length === ids.size && malas.length === 0, `están las ${ids.size} fotos, cuadradas, en tres tamaños, con su color y su archivo${malas.length ? `: ${malas.slice(0, 3).map((m) => m[0]).join(', ')}` : ''}`);
  check(/'imagenes-basicos\.json'/.test(lee('scripts/build.mjs')), 'y sus archivos entran en lo que se publica');
  const ui = lee('web/src/ui/atleta/Productos.jsx');
  check(/anadirImagenes\(LISTA_BASICOS\)/.test(ui) && (ui.match(/<Imagen id=\{fotoDe\(/g) || []).length === 3 && !/imagenes-basicos|basicos-fotos/.test(lee('web/src/main.jsx') + lee('web/src/datos/lista-imagenes.js')),
    'salen en la lista del buscador, en «Con tus palabras» y en la ficha, y viajan con el buscador (no al abrir la app)');
}

console.log(`\n${bien} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
