// El directorio de máquinas (24/12/2026): de qué tipo es cada una por su nombre (scripts/maquinas/tipos.mjs), la lista publicada
// (web/maquinas/), el buscador y qué ejercicios de la biblioteca se hacen en ellas (logica/maquinas.js).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { tiposDe } from '../scripts/maquinas/tipos.mjs';
import { TIPOS_MAQUINA, ZONAS_MAQUINA, abrirMaquinas, buscarMaquinas, deUnCarro, ejerciciosDe, imagenMaquina, kilosVacio, porZonas, tipoMaquina, tiposDeEquipo } from '../web/src/logica/maquinas.js';
import { EQUIPO, conLoDeOtros, limpiarGimnasio } from '../web/src/logica/gimnasios.js';
import { anadirImagenes, cargarListaImagenes, IMAGENES } from '../web/src/logica/imagenes.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  \u2713', m); } else { fallos++; console.log('  \u2717', m); } };
const raiz = new URL('..', import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(`${raiz}${f}`, 'utf8'));
await cargarListaImagenes(); const DIBUJOS = json('web/src/datos/imagenes-maquinas.json'); anadirImagenes(DIBUJOS);

console.log('De qué tipo es, por su nombre');
const t = (n, o) => tiposDe(n, o).join('+');
check(t('Super Pendulum Squat') === 'pendulo' && t('Pendulum Hack Squat') === 'pendulo' && t('Super Calf Hack') === 'gemelo_prensa' && t('Hack Squat') === 'hack' && t('Reverse V-Squat') === 'vsquat' && t('Belt Squat / Step-Up') === 'belt', 'sin confundir las que se parecen');
check(t('Leg Press', { carga: 'placas' }) === 'prensa_sentado' && t('Leg Press', { carga: 'discos' }) === 'prensa' && t('Super Horizontal Leg Press Dual System', { carga: 'discos' }) === 'prensa_sentado' && t('Vertical Leg Press', { carga: 'discos' }) === 'prensa_vertical' && t('Leg Press 45º') === 'prensa', 'las prensas, por cómo se cargan y su postura');
check(t('Leg Extension / Leg Curl') === 'legext+curl_pierna' && t('Seated Leg Curl / Extension') === 'legext+curl_sentado' && t('Hip Abductor / Adductor') === 'abductora+aductora' && t('Lat Pulldown / Seated Row') === 'jalon+remo_polea' && t('Pec Fly / Rear Delt') === 'contractora+inversa' && t('Butterfly Reverse') === 'inversa', 'las dobles son de dos tipos');
check(['Olympic Flat Bench', 'Power Rack', 'Triceps Rope', 'PU Dumbbell 20 Kg', '220 CROSSFIT BAR / BLACK 20KG', 'Barbell Rack', 'Cable Station Stirrup Handle', 'Rueda abdominal', 'Sissy Squat', 'Roman Chair'].every((n) => !t(n)), 'ni bancos, ni racks, ni peso libre, ni accesorios');

check(t('Glute Trainer') === 'hipthrust' && t('Glute Press') === 'patada', 'la «Glute Trainer» es de hip thrust (se ve en su foto)');

console.log('\nLa lista publicada');
const V = json('web/src/datos/maquinas-version.json'), archivo = json(`web/maquinas/lista-${V.v}.json`), x = abrirMaquinas(archivo);
check(archivo.m.find((y) => y[0] === 'matrix-g7-s22')?.[4] === 'contractora inversa', 'la contractora Ultra de Matrix vale también para el hombro posterior (se ve en su foto)');
check(archivo.m.find((y) => y[0] === 'hammer-plate-loaded-super-squat-press')?.[4] === 'prensa', 'la Super Squat Press de Hammer es una prensa: respaldo y dos plataformas para los pies (se ve en su foto)');
check(archivo.m.find((y) => y[0] === 'matrix-mg-pl36')?.[4] === 'remo remo_t', 'el Lever Row de Matrix vale para el remo con apoyo y para el remo en T (se ve en su foto)');
check(archivo.m.find((y) => y[0] === 'lifefitness-plate-loaded-calf-raise')?.[4] === 'gemelo_sentado' && archivo.m.find((y) => y[0] === 'technogym-mg45')?.[4] === 'gemelo_prensa', 'las de gemelo cuyo nombre no dice la postura, por su foto: la de discos de Life Fitness, sentado; la Pure Strength de Technogym, en prensa');
check(['matrix-g7-s42', 'lifefitness-insignia-series-triceps-press'].every((c) => archivo.m.find((y) => y[0] === c)?.[4] === 'fondos') && archivo.m.find((y) => y[0] === 'hammer-plate-loaded-abdominal-oblique-crunch')?.[4] === 'crunch', 'las «Triceps Press» que en su foto se empujan hacia abajo, con los fondos; y el crunch oblicuo de Hammer, con el abdomen');
check(archivo.m.find((y) => y[0] === 'matrix-g3-s22')?.[4] === 'contractora inversa' && archivo.m.find((y) => y[0] === 'matrix-vs-s401')?.[4] === 'poleas', 'la Rear Delt Fly Aura de Matrix vale también para aperturas (su pegatina), y la Bicep / Tricep Versa es una columna de poleas');
check(archivo.m.find((y) => y[0] === 'precor-dpl0561')?.[4] === 'curl_pie' && archivo.m.find((y) => y[0] === 'precor-dpl0616')?.[4] === 'gemelo_sentado', 'las dos de Precor Discovery cuyo nombre no dice la postura, por su foto: el femoral, arrodillado, y el gemelo, sentado');
check(['technogym-mnic', 'technogym-artis-leg-curl'].every((k) => archivo.m.find((y) => y[0] === k)?.[4] === 'curl_sentado'), 'los femorales de Technogym cuyo nombre no dice la postura son sentados (se ve en su foto)');
check(x.maquinas.length === V.n && V.n > 1200 && x.marcas.length === 10 && x.marcas.every((m) => m.n >= 50), `${V.n} máquinas de diez marcas`);
check(readdirSync(`${raiz}web/maquinas`).filter((f) => f.startsWith('lista-')).length === 1, 'una sola versión de la lista');
check(new Set(x.maquinas.map((y) => y.id)).size === V.n && x.maquinas.every((y) => /^[a-z0-9][a-z0-9-]{2,60}$/.test(y.id) && y.nombre && y.tipos.every(tipoMaquina) && y.url.startsWith('https://')), 'cada una con su clave, su tipo y la página de su marca');
const conFoto = x.maquinas.filter((y) => y.foto), hay = (d) => new Set(readdirSync(`${raiz}web/maquinas/fotos/${d}`).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)));
check(conFoto.length === Object.keys(archivo.fotos).length && conFoto.length >= 9 && conFoto.every((y) => y.foto.length > 2 && hay('').has(y.id) && hay('mini').has(y.id)) && hay('').size === conFoto.length && hay('mini').size === conFoto.length, `${conFoto.length} con foto: la grande, la pequeña y de quién es`);
check([...hay('')].every((k) => statSync(`${raiz}web/maquinas/fotos/${k}.webp`).size < 90e3 && statSync(`${raiz}web/maquinas/fotos/mini/${k}.webp`).size < 14e3), 'y ligeras');
check(!/<|&[a-z]+;|®|™/.test(JSON.stringify(archivo.m)), 'nombres limpios');
const zonas = porZonas(x), enPantalla = zonas.flatMap((z) => z.tipos.map((k) => k.clave));
check(enPantalla.length === TIPOS_MAQUINA.length && zonas.length === ZONAS_MAQUINA.length && porZonas(x, 'technogym').flatMap((z) => z.tipos).every((k) => x.maquinas.some((y) => y.marca === 'technogym' && y.tipos.includes(k.clave))), 'todos los tipos tienen alguna, y por marca salen los suyos');

console.log('\nLo que pesa sin discos');
{
  const filas = readFileSync(`${raiz}scripts/maquinas/en-vacio.txt`, 'utf8').split('\n').filter((l) => l.trim() && l[0] !== '#').map((l) => l.split('|').map((v) => v.trim())), con = x.maquinas.filter((y) => y.vacio);
  // (los kilos son los que escribe la marca, que a veces redondea: a medio kilo de sus libras)
  const mal = filas.filter(([, kg, lb]) => { const k = kg.split('-').map(Number), l = lb.split('-').map(Number); return k.length !== l.length || k.some((v, i) => Math.abs(v - l[i] * 0.45359) > 0.6); });
  check(filas.length === con.length && filas.every(([k]) => x.porId.get(k)?.vacio) && !mal.length, `${con.length} máquinas, y sus kilos cuadran con las libras de su ficha${mal.length ? `: ${mal.map((v) => v[0]).join(', ')}` : ''}`);
  check(con.every((y) => ['hammer', 'lifefitness', 'matrix', 'precor', 'nautilus'].includes(y.marca) && y.carga !== 'Placas' && y.vacio.a <= 80), 'solo de las marcas que lo publican, y ninguna de placas');
  const de = (k) => kilosVacio(x.porId.get(k));
  check(de('matrix-mg-pl71') === '47,6 kg' && de('hammer-plate-loaded-iso-lateral-row') === '5,4 kg por brazo' && de('hammer-plate-loaded-belt-squat') === 'de 28 a 34 kg' && de('panatta-1fw087') === '', 'dicho en claro: el total, por brazo o entre dos');
  check(deUnCarro(x.porId.get('hammer-plate-loaded-hack-squat')) && !deUnCarro(x.porId.get('hammer-plate-loaded-iso-lateral-row')) && !deUnCarro(x.porId.get('matrix-mg-pl71')), 'y donde el carro es uno solo y la marca lo da por brazo, se avisa');
}

console.log('\nEl buscador');
const b = (q, o) => buscarMaquinas(x, q, o);
check(b('panatta hack').length > 3 && b('panatta hack').every((y) => y.marca === 'panatta') && b('1FW087').length === 1 && b('PRENSA technogym').every((y) => /Leg Press/.test(y.nombre) || y.tipos.includes('gemelo_prensa')) && b('jalon', { marca: 'bh' }).length > 2, 'por marca, nombre, código y como se dice aquí');
check(b('femoral hammer').some((y) => /Leg Curl/.test(y.nombre)) && b('smith matrix').length > 1 && b('hammer strength').length === x.marcas[0].n && b('zzzz').length === 0 && b('').length === V.n, 'femoral, smith y la marca entera');

console.log('\nCon la biblioteca');
const lista = [...json('web/src/datos/biblioteca-generica.json'), ...[].concat(json('web/src/datos/biblioteca-ampliacion.json').ejercicios || json('web/src/datos/biblioteca-ampliacion.json'))].map((e, i) => ({ ...e, id: `x${i}` }));
const de = (k) => ejerciciosDe(k, lista).map((e) => e.nombre);
check(de('hack').join() === 'Hack squat,Platz sq en Multipower/hack' && de('pendulo').join() === 'Pendulum squat' && de('belt').join() === 'Belt squat' && de('legext').join() === 'Leg extensions,Leg extensions unilateral' && de('press_pecho').join() === 'Press plano en máquina' && de('asistidas').length === 2, 'los ejercicios que se hacen en cada una');
check(de('smith').length > 15 && de('smith').every((n) => /multipower|MP\/|split squat|banca|Platz|safety/i.test(n)), `en el multipower, los suyos [${de('smith').length}]`);
check(de('poleas').length > 40 && de('poleas').every((n) => /polea|jal[oó]n|gironda|cable|face pull|pallof|katana|bayesian|Pull over|bíceps en polea|MP\//i.test(n)), `en las poleas, los suyos [${de('poleas').length}]`);
check(ejerciciosDe(['prensa', 'prensa_sentado'], lista).length === de('prensa').length && ejerciciosDe('hack', lista.map((e) => ({ ...e, activo: false }))).length === 0 && ejerciciosDe('otra', lista).length === 0 && TIPOS_MAQUINA.filter(([k]) => !ejerciciosDe(k, lista).length).map(([k]) => k).join() === 'otra', 'sin repetir, sin los ocultos y ninguna máquina sin ejercicios');
const deMaquina = lista.filter((e) => /en m[aá]quina/i.test(e.nombre) && !/remo al ment/i.test(e.nombre)), sin = deMaquina.filter((e) => !TIPOS_MAQUINA.some(([k]) => ejerciciosDe(k, [e]).length));
check(deMaquina.length > 20 && sin.length === 0, `todos los ejercicios «en máquina» tienen la suya${sin.length ? `: faltan ${sin.map((e) => e.nombre).join(', ')}` : ` [${deMaquina.length}]`}`);
const imgs = TIPOS_MAQUINA.flatMap((k) => k[4]), malas = [...new Set(imgs)].filter((i) => !IMAGENES.includes(i));
check(!malas.length, `las ilustraciones existen${malas.length ? `: ${malas.join(', ')}` : ''}`);
check(imagenMaquina('hack') === 'cua-hack-squat' && imagenMaquina('pendulo') === 'cua-pendulum-squat' && imagenMaquina('viking') === 'del-viking-press' && imagenMaquina('vsquat') === 'maq-vsquat' && imagenMaquina(['prensa', 'prensa_sentado']) === 'cua-prensa' && Object.keys(DIBUJOS).length === 7 && Object.keys(DIBUJOS).every((d) => TIPOS_MAQUINA.some(([k]) => imagenMaquina(k) === d)), 'los dibujos nuevos, cada uno en su tipo');
check(TIPOS_MAQUINA.filter(([k]) => !imagenMaquina(k)).map(([k]) => k).join() === 'curl_pierna,gemelo,otra', 'y sin dibujo, solo donde no se sabe la postura');

console.log('\nEn «Tu gimnasio»');
check(EQUIPO.filter(([, , g]) => g === 'guiado').every(([k]) => tiposDeEquipo(k).length) && tiposDeEquipo('prensa').join() === 'prensa,prensa_sentado,prensa_vertical' && !tiposDeEquipo('kettlebells').length, 'cada máquina de la lista del gimnasio tiene sus modelos');
const g = limpiarGimnasio({ id: 'a-1', nombre: 'Central', hay: ['prensa', 'poleas'], mirado: '2026-12-28', maquinas: { prensa: 'hammer-plate-loaded-linear-leg-press', hack: 'panatta-1fw087', poleas: '<b>' } });
check(JSON.stringify(g.maquinas) === '{"prensa":"hammer-plate-loaded-linear-leg-press"}' && !('maquinas' in limpiarGimnasio({ nombre: 'Central', hay: ['prensa'] })) && limpiarGimnasio(limpiarGimnasio(g)).maquinas.prensa === g.maquinas.prensa, 'guarda cuál es la suya, solo de lo que hay');
check(conLoDeOtros(limpiarGimnasio({ id: 'a-1', nombre: 'Central' }), [g]).maquinas.prensa === g.maquinas.prensa, 'y vale lo que diga otro que entrena allí');
const llena = limpiarGimnasio({ id: 'a'.repeat(40), nombre: 'ñ'.repeat(200), ciudad: 'ñ'.repeat(200), hay: EQUIPO.map(([k]) => k), mancuernas_kg: 60, nota: 'ñ'.repeat(900), mirado: '2026-12-28', maquinas: Object.fromEntries(EQUIPO.map(([k]) => [k, 'a'.repeat(60)])) });
check(Buffer.byteLength(JSON.stringify(llena)) < 3600, `cabe en la base (4.000) [${Buffer.byteLength(JSON.stringify(llena))}]`);

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
