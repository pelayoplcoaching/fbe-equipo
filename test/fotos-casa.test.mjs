// Las fotos de la casa del recetario (9/12/2026; Pelayo eligió el estilo B, foto realista de la casa, y las va mandando por
// tandas). Lógica pura (el nombre en limpio y qué foto lleva cada receta), que los datos cuadren con los archivos y que la
// app lo tenga enchufado. Uso: node test/fotos-casa.test.mjs
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { claveReceta, idFotoCasa } from '../web/src/logica/fotos-casa.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const raiz = new URL('..', import.meta.url);
const src = (r) => readFileSync(new URL(`web/src/${r}`, raiz), 'utf8');
const LISTA = JSON.parse(src('datos/imagenes-casa.json'));
const NOMBRES = JSON.parse(src('datos/fotos-casa.json'));

console.log('El nombre de la receta, en limpio');
check(claveReceta('  Huevos turcos con yogur (çilbir) ') === 'huevos turcos con yogur cilbir' && claveReceta('Arroz, atún y HUEVO') === 'arroz atun y huevo',
  'sin tildes, en minúsculas, sin signos y con un solo espacio');
check(claveReceta(null) === '' && claveReceta('') === '' && idFotoCasa(NOMBRES, null) === null && idFotoCasa(null, 'Tortilla') === null && idFotoCasa({}, 'Tortilla') === null,
  'sin nombre o sin lista, ninguna (la receta sigue con su foto)');
check(idFotoCasa({ 'tortilla de patata': 'f005' }, 'Tortilla de patata') === 'casa-f005' && idFotoCasa({ 'tortilla de patata': 'f005' }, 'TORTILLA  de patata.') === 'casa-f005'
  && idFotoCasa({ 'tortilla de patata': 'f005' }, 'Tortilla de patata y cebolla') === null, 'la foto va con el nombre entero de la receta: otra receta parecida no la hereda');

check(idFotoCasa(NOMBRES, 'Heura al estilo fajita con arroz y alubias') === 'casa-f200' && idFotoCasa(NOMBRES, 'Tiras vegetales al estilo fajita con arroz y alubias') === 'casa-f200',
  '(17/12/2026) la receta renombrada sin marca («Tiras vegetales al estilo fajita…») tiene su foto, también mientras la base aún tenga el nombre de antes');
check(idFotoCasa(NOMBRES, 'Hamburguesa de heura al plato con ensalada') === 'casa-f373' && idFotoCasa(NOMBRES, 'Hamburguesa vegetal al plato con ensalada') === 'casa-f373',
  '(17/12/2026) y la «Hamburguesa vegetal al plato con ensalada», igual');
check(!Object.keys(NOMBRES).some((k) => /\bheura\b/.test(k)), 'ninguna foto lleva ya la marca en el nombre de su receta');

console.log('\nLos datos y los archivos');
const ids = Object.keys(LISTA);
const numeros = Object.values(NOMBRES);
check(ids.length > 0 && ids.every((id) => /^casa-f\d{3}$/.test(id)) && numeros.length === ids.length && new Set(numeros).size === numeros.length
  && numeros.every((n) => LISTA[`casa-${n}`]), `cada foto va a una receta y cada receta a una foto (${ids.length})`);
check(Object.keys(NOMBRES).every((k) => k === claveReceta(k) && k.length >= 3), 'los nombres están guardados ya en limpio');
const orden = new Map(readFileSync(new URL('scripts/fotos-casa-orden.tsv', raiz), 'utf8').split('\n').filter(Boolean).map((l) => { const p = l.split('\t'); return [p[0], p[3]]; }));
check(Object.entries(NOMBRES).every(([k, n]) => claveReceta(orden.get(n)) === k), 'y son los de la lista de recetas (scripts/fotos-casa-orden.tsv)');
const archivos = ids.flatMap((id) => Object.entries(LISTA[id].archivos).map(([a, f]) => ({ id, a: Number(a), f })));
check(ids.every((id) => LISTA[id].proporcion.join(':') === '4:3' && Object.keys(LISTA[id].archivos).join() === '240,480,800' && /^#[0-9a-f]{6}$/.test(LISTA[id].color)),
  'cada una en 4:3 (el hueco de la foto), en tres anchos y con su color de fondo');
check(archivos.every((x) => new RegExp(`^imagenes/casa/${x.id}-${x.a}\\.[0-9a-f]{8}\\.webp$`).test(x.f) && existsSync(new URL(`web/${x.f}`, raiz))), 'los archivos existen, con su huella en el nombre');
const pesos = archivos.map((x) => ({ ...x, kb: statSync(new URL(`web/${x.f}`, raiz)).size / 1024 }));
const tope = { 240: 14, 480: 40, 800: 90 };
check(pesos.every((x) => x.kb <= tope[x.a] + 0.5), `ninguna pesa de más (la mayor de 800: ${Math.round(Math.max(0, ...pesos.filter((x) => x.a === 800).map((x) => x.kb)))} KB)`);
const enDisco = readdirSync(new URL('web/imagenes/casa/', raiz)).filter((f) => f.endsWith('.webp'));
check(enDisco.length === archivos.length, `en la carpeta no sobra ninguna (${enDisco.length} archivos)`);

console.log('\nEnchufado en la app');
const comun = src('ui/ComidasComun.jsx'), equipo = src('ui/RecetarioEquipo.jsx'), casa = src('ui/fotos-casa.js'), coach = src('ui/coach/ComidasCoach.jsx');
check(/const casa = useFotoCasa\(sinCasa \? null : receta\?\.nombre\);/.test(comun) && /<Imagen id=\{casa\} clase=\{`receta-foto de-casa \$\{grande \? 'grande' : ''\}`\}[^\n]*alternativa=\{suya\} \/>/.test(comun),
  'la foto de una receta: la de la casa si la tiene, y si no carga, la que tenía');
check(/cargando \|\|= import\('\.\.\/datos\/lista-fotos-casa\.js'\)/.test(casa) && !/lista-fotos-casa|imagenes-casa\.json|fotos-casa\.json/.test(src('main.jsx') + src('datos/lista-imagenes.js')),
  'su lista llega aparte, la primera vez que hace falta (no va en el arranque)');
check(/\.catch\(\(\) => \{ nombres = \{\};/.test(casa), 'y si no llega, se sigue con las fotos de siempre');
check(/useFotoEquipo\(casa \|\| !fotosCasaListas\(\) \? null : r\.id,/.test(equipo) && /casa \? Promise\.resolve\(null\) : api\.receta\(breve\.id\)/.test(equipo),
  'la receta con foto de la casa no pide su foto a la base (ni la miniatura ni la grande)');
check(/<FotoReceta receta=\{f\} grande src=\{f\.foto \|\| null\} sinCasa \/>\s*<AvisoFotoCasa nombre=\{f\.nombre\} \/>/.test(coach), 'el coach, al editarla, ve la foto que subió y el aviso de que lleva la de la casa');
check(/'imagenes-casa\.json'(?:, '[a-z-]+\.json')*\]\.flatMap/.test(readFileSync(new URL('scripts/build.mjs', raiz), 'utf8')), 'y sus archivos entran en lo que se publica');
check(/:where\(img\.receta-foto\[data-imagen\]\) \{ height: auto; \}/.test(src('estilos.css')), 'una imagen de la app en el hueco de la foto no se estira (su alto lo da su proporción)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
