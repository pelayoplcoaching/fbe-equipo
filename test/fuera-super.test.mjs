// (25/12/2026) Las cuatro ideas: el súper, «¿Qué máquina es esta?» y entrenar fuera de casa (las barras, en barras.test.mjs)
import { readFileSync, readdirSync } from 'node:fs';
import { momentoDe, pautaDeSuper, superDeTexto, superPorId } from '../web/src/logica/super-fuera.js';
import { buscarPorRotulo, marcaDeTexto } from '../web/src/logica/que-maquina.js';
import { abrirMaquinas } from '../web/src/logica/maquinas.js';
import { abrirFuera, buscarFuera, dondeFuera, enMapaFuera, queTiene, tituloFuera } from '../web/src/logica/fuera-gimnasio.js';
import { aCuanto, cercaDe, conPuntoFiable, metrosEntre } from '../web/src/logica/cerca.js';
let ok = 0, fallos = 0; const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const R = new URL('../', import.meta.url), lee = (f) => readFileSync(new URL(f, R), 'utf8');

console.log('El súper');
const S = JSON.parse(lee('web/src/datos/super.json')), todos = S.supers.flatMap((s) => s.xs.map((x) => [s.nombre, ...x]));
check(S.supers.map((s) => s.nombre).join() === 'Mercadona,Carrefour,Lidl,Dia,Eroski,Consum,Alcampo,Aldi,Ahorramás' && S.supers.every((s) => s.xs.length >= 10) && /^\d{2}\/\d{2}\/20\d\d$/.test(S.visto), `nueve supermercados y ${todos.length} productos, con la fecha`);
{
  const mal = todos.filter(([, , , , k, p, g, h]) => Math.abs(k - (4 * p + 9 * g + 4 * h)) > Math.max(12, k * 0.14));
  check(!mal.length, `las kcal cuadran con la proteína, la grasa y los hidratos ${mal.map((x) => x.slice(0, 2).join(' ')).join(' · ')}`);
}
check(todos.every(([, , r, g, k, p, , , c, cod]) => r && g >= 30 && g <= 350 && (p * 4) / k >= 0.2 && /^[dmc]+v?$/.test(c) && /^\d{8,13}$/.test(cod)), 'todos llevan proteína de verdad (una quinta parte de lo que suman, o más), su ración y su código');
check(S.supers.every((s) => s.xs.every((x, i, xs) => !i || xs[i - 1][4] / xs[i - 1][3] >= x[4] / x[3] - 1e-3) && new Set(s.xs.map((x) => x[8])).size === s.xs.length), 'van delante los que más proteína llevan para lo que suman, sin repetir');
check(S.supers.every((s) => ['d', 'm', 'c'].every((c) => s.xs.filter((x) => x[7].includes(c)).length >= 3 && s.juntos.find(([k]) => k === c)[1].every((i) => s.xs[i][7].includes(c))) && s.xs.some((x) => x[7].includes('c') && x[7].includes('v'))), 'para cada momento hay dónde elegir y una propuesta con cosas de ese momento; y para cenar, algo sin carne');
const lista = lee('scripts/super/elegidos.txt').split('\n').filter((l) => /^\d/.test(l));
check(lista.length === todos.length && lista.every((l) => S.supers.some((s) => s.xs.some((x) => x[8] === l.split('|')[0].trim() && x[0] === l.split('|')[1].trim()))), 'lo elegido a mano es lo que hay en la app');
const M = superPorId(S.supers, 'mercadona'), con = pautaDeSuper(M, { momento: 'c', cifras: true, g: 35, visto: S.visto }), sin = pautaDeSuper(M, { momento: 'c', visto: S.visto });
check(con.juntos.cosas[0].nombre === 'Tiras de pollo al horno' && con.juntos.proteina === 49 && con.juntos.llega && con.xs.find((x) => x.nombre === 'Pechuga de pavo').proteina === 20 && !con.xs.find((x) => x.nombre === 'Pechuga de pavo').llega, 'con cifras: las de la ración, y cuáles llegan a la proteína que busca');
check(S.supers.every((s) => ['d', 'm', 'c'].every((c) => { const p = pautaDeSuper(s, { momento: c, visto: S.visto }); return p.juntos.kcal === undefined && p.xs.every((x) => x.kcal === undefined && x.proteina === undefined) && !/kcal/.test(JSON.stringify(p)); })) && /Elegidos con las cifras/.test(sin.fuente), 'a quien no cuenta kcal o ha tenido un TCA, ninguna cifra');
check(superDeTexto(S.supers, 'Mercadona')?.id === 'mercadona' && superDeTexto(S.supers, 'lidl de la esquina')?.id === 'lidl' && superDeTexto(S.supers, 'Dia')?.id === 'dia' && !superDeTexto(S.supers, 'día de fiesta') && !superDeTexto(S.supers, 'cena con amigos') && !superDeTexto(S.supers, ''), 'lo apuntado con el nombre del súper lo recuerda, y «día de fiesta» no es un súper');
check(momentoDe('desayuno') === 'd' && momentoDe('merienda') === 'm' && momentoDe('cena') === 'c', 'cada comida del día, con lo suyo');
{
  const ui = lee('web/src/ui/ComerFuera.jsx');
  check((ui.match(/conKcal && !tca\.cargando && tca\.datos !== true/g) || []).length === 2 && /openfoodfacts\.org/.test(ui) && !/super\.json/.test(lee('web/src/main.jsx')), 'por la misma puerta que las cadenas, y dice de dónde salen');
}

{
  const con = readdirSync(new URL('web/super/', R)).map((f) => f.replace('.webp', '')), sin = JSON.parse(lee('web/src/datos/super-sin-foto.json')), codigos = new Set(todos.map((x) => x[9]));
  const pesan = con.map((c) => readFileSync(new URL(`web/super/${c}.webp`, R)).length);
  check([...codigos].every((c) => con.includes(c) !== sin.includes(c)) && con.every((c) => codigos.has(c)) && con.length > 130, `cada producto con su foto (${con.length}) o apuntado como que no la tiene (${sin.length})`);
  check(pesan.every((n) => n < 16000) && pesan.reduce((a, b) => a + b) < 1e6, 'y ligeras: menos de 1 MB entre todas');
  const ui = lee('web/src/ui/ComerFuera.jsx');
  check(/by-sa\/3\.0/.test(ui) && /by-sa\/3\.0/.test(lee('web/licencias/super.txt')) && !/images\.openfoodfacts/.test(ui), 'con su licencia a la vista, y van en la app: no se piden a Open Food Facts');
}

console.log('\n¿Qué máquina es esta?');
const x = abrirMaquinas(JSON.parse(lee(`web/maquinas/${readdirSync(new URL('web/maquinas/', R)).filter((f) => /^lista-/.test(f)).sort().at(-1)}`))), ids = (...l) => buscarPorRotulo(x, l).modelos.map((y) => y.nombre);
check(marcaDeTexto('TECHNOGYM low row') === 'technogym' && marcaDeTexto('TECHN0GYM') === 'technogym' && marcaDeTexto('Life Fitness') === 'lifefitness' && marcaDeTexto('Hammer Strength') === 'hammer' && marcaDeTexto('low row') === null, 'reconoce la marca, también con una «o» leída como cero');
check(ids('TECHNOGYM', 'LOW ROW').every((n) => /row/i.test(n)) && ids('TECHNOGYM', 'LOW ROW').length >= 4, 'sin la serie, salen los de todas las series de esa marca');
{ const r = buscarPorRotulo(x, ['SRX57']); check(r.seguro && r.modelos[0].nombre === 'Hack Squat' && r.modelos[0].marca === 'bodytone', 'con el código a la vista, ese y ninguno más'); }
check(ids('LifeFitness', 'Leg Extensian').every((n) => /leg extension/i.test(n)) && ids('LifeFitness', 'Leg Extensian').length > 0, 'una letra mal leída no lo estropea');
check(!ids('Matrix', 'Hip Adductor').slice(0, 1).some((n) => /abduct/i.test(n) && !/adduct/i.test(n)), 'aductora y abductora no se confunden');
check(!ids('hola que tal').length && !ids('').length && !buscarPorRotulo(x, null).modelos.length, 'si no dice nada de una máquina, no se inventa ninguna');
{
  const N = Object.fromEntries(x.marcas.map((m) => [m.clave, m.nombre])), no = x.maquinas.filter((y) => !buscarPorRotulo(x, [N[y.marca], y.nombre]).modelos.includes(y));
  check(!no.length, `las ${x.maquinas.length} máquinas salen con su marca y su nombre ${no.slice(0, 3).map((y) => y.nombre).join(', ')}`);
  const ui = lee('web/src/ui/QueMaquina.jsx');
  check(/P\.leerTextoFoto/.test(ui) && /ni se guarda ni nos llega/.test(ui) && /leer con la cámara la etiqueta de un envase o el nombre de una máquina/.test(lee('web/src/legal.js')) && !/api\.\w*subir|upload/i.test(ui), 'la foto se lee en el iPhone y no se sube, y la política lo dice');
}

console.log('\nEntrenar fuera de casa');
const V = JSON.parse(lee('web/src/datos/gimnasios-version.json')), fs = readdirSync(new URL('web/gimnasios/', R)).filter((f) => /^fuera-/.test(f)), F = abrirFuera(JSON.parse(lee(`web/gimnasios/fuera-${V.fuera}.json`)));
check(fs.length === 1 && F.sitios.length > 4000 && F.sitios.every((s) => 'bep'.includes(s.clase) && s.municipio && s.provincia && s.lat > 27 && s.lat < 44 && s.lon > -19 && s.lon < 5), `${F.sitios.length} sitios, todos en España y en su municipio`);
check(!F.sitios.some((s) => /armada|militar|velodromo|crossfit|pilates|undefined|null/i.test(s.nombre)), 'sin cuarteles, velódromos ni gimnasios de pago');
{
  const xs = buscarFuera(F, 'Gijon', ['b', 'e']), p = buscarFuera(F, 'madrid', ['p'], { max: 5 }), ma = buscarFuera(F, 'Salamanca', ['b', 'e']);
  check(xs.length > 3 && xs[0].municipio === 'Gijón' && p.length === 5 && p.total > 40 && p.every((s) => s.municipio === 'Madrid' && s.entera), 'se busca sin tildes; primero lo del municipio escrito y las pistas con la vuelta entera');
  check(ma[0].clase === 'b' && ma.conBarras > 0 && queTiene(ma[0]).includes('Barras'), 'delante, los que tienen barras seguro');
  check(!buscarFuera(F, 'xyzxyz', ['b']).length && !buscarFuera(F, '', ['b']).length, 'sin nada que buscar, nada');
  check(tituloFuera({ nombre: '', calle: 'Calle Mayor', clase: 'e' }) === 'Calle Mayor' && tituloFuera({ nombre: '', calle: 'Calle Mayor', clase: 'p' }) === 'Pista de atletismo' && dondeFuera({ nombre: '', calle: 'Calle Mayor', clase: 'e', municipio: 'Mieres', provincia: 'Asturias' }) === 'Mieres (Asturias)' && dondeFuera({ nombre: 'Parque', calle: 'Calle Mayor', clase: 'e', municipio: 'Madrid', provincia: 'Madrid' }) === 'Calle Mayor, Madrid', 'el que no tiene nombre, por su calle');
  check(enMapaFuera({ lat: 43.1, lon: -5.7 }) === 'https://www.google.com/maps/search/?api=1&query=43.1,-5.7' && !/geolocation/.test(lee('web/src/ui/EntrenarFuera.jsx')) && /colaboradores de OpenStreetMap/.test(lee('web/src/ui/EntrenarFuera.jsx')), 'se abre en el mapa y dice de quién son los datos');
}
{
  const sol = { lat: 40.4169, lon: -3.7035 }, giralda = { lat: 37.3861, lon: -5.9926 };
  const b = cercaDe(sol, F.sitios, { max: 10, vale: (s) => s.clase === 'b' }), nada = cercaDe({ lat: 48.85, lon: 2.35 }, F.sitios);
  check(Math.abs(metrosEntre(sol, giralda) - 390000) < 6000 && b.length === 10 && b.total > 10 && b.every((s, i) => s.clase === 'b' && (!i || s.m >= b[i - 1].m)), '«Cerca de mí»: por distancia, y de Madrid a Sevilla, 390 km en línea recta');
  check(!nada.length && nada.total === 0 && !cercaDe(sol, [{ nombre: 'sin sitio en el mapa', lat: null, lon: null }]).length, 'desde París no hay nada cerca, y lo que no tiene sitio en el mapa no sale');
  check(aCuanto(12) === 'a 50 m' && aCuanto(326) === 'a 350 m' && aCuanto(990) === 'a 1 km' && aCuanto(1234) === 'a 1,2 km' && aCuanto(2010) === 'a 2 km' && aCuanto(23400) === 'a 23 km', 'dicho en metros o en kilómetros');
  const { abrirIndice } = await import('../web/src/logica/gimnasios.js'), I = abrirIndice(JSON.parse(lee(`web/gimnasios/buscar-${V.v}.json`))), bien = conPuntoFiable(I.g), t0 = performance.now(); conPuntoFiable(I.g); const ms = performance.now() - t0;
  const fuera = I.g.filter((g) => g.lat && !bien.includes(g)), del = cercaDe(sol, bien, { max: 5 });
  check(fuera.length > 80 && fuera.length < 200 && fuera.some((g) => g.nombre === 'CrossFit Valdemoro') && !del.some((g) => /Valdemoro/.test(g.nombre)) && del[0].m < 300 && ms < 400, `los que tienen el punto en otro sitio (${fuera.length}) no salen por distancia (${Math.round(ms)} ms)`);
  const l = lee('web/src/legal.js'), n = lee('web/src/logica/privacidad-novedades.js'), ce = lee('web/src/ui/Cerca.jsx') + lee('web/src/logica/cerca.js');
  check(/Si tocas «Cerca de mí»/.test(l) && /Si tocas «Cerca de mí»/.test(n) && !/no usa tu ubicación/.test(l + n) && !/localStorage|guardarPreferencia|api\.|fetch/.test(ce), 'la política lo cuenta y es verdad: ni se guarda ni se manda');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`); process.exit(fallos ? 1 : 0);
