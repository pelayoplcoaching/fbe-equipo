// La vuelta a la nutrición (9/12/2026; visto bueno de Pelayo a las tandas: «doy visto bueno a todo»). Tanda 0, puesta a punto
// (las fotos del recetario del equipo por partes; las dietas van en recetario-equipo.test.mjs), y tanda 1, unir lo que hay:
// el menú apunta solo, «Cámbiamela», «Lo que sueles poner» y «No como…». Lógica pura y que la app lo tenga enchufado.
// Uso: node test/nutricion-vuelta.test.mjs
import { readFileSync } from 'node:fs';
import { menuAlDia, aplicarMenuAlDia, esLoDelMenu, textoMenuAlDia, notaMenuAlDia } from '../web/src/logica/menu-al-dia.js';
import { parecidas, textoDiferencia } from '../web/src/logica/cambiamela.js';
import { frecuentesDe, textoVeces, filaRepetida, SEMANAS_FRECUENTES } from '../web/src/logica/menu-frecuentes.js';
import { limpiarNoComo, variantesPalabra, llevaAlgo, sinLoQueNoCome, filtrarRecetas, MAX_NO_COMO } from '../web/src/logica/recetario-equipo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');

console.log('El menú apunta solo');
{
  const D = '2026-12-09';
  const E = [
    { fecha: D, toma: 'desayuno', hecho: true, kcal: 500.4, proteina_g: 30.2, carbos_g: 50, grasa_g: 15 },
    { fecha: D, toma: 'comida', hecho: true, kcal: 700, proteina_g: 45.6, carbos_g: 80, grasa_g: 20 },
    { fecha: D, toma: 'merienda', hecho: true, kcal: null, proteina_g: null, texto: 'Foto del plato', con_foto: true },
    { fecha: D, toma: 'cena', hecho: false, kcal: 600, proteina_g: 40 },
    { fecha: '2026-12-08', toma: 'cena', hecho: true, kcal: 900, proteina_g: 60 },
  ];
  const x = menuAlDia(E, D);
  check(x.hechas === 3 && x.conCifras === 2 && x.sinCifras === 1 && x.pendientes === 1 && x.m.kcal === 1200 && x.m.proteina_g === 76 && x.m.carbos_g === 130 && x.m.grasa_g === 35,
    'suma lo marcado como comido ese día, redondeado: lo que no está hecho y lo de otros días no cuenta');
  check(menuAlDia(E, '2026-12-10') === null && menuAlDia([E[2], E[3]], D) === null && menuAlDia([], D) === null && menuAlDia(null, D) === null,
    'sin nada comido con cifras, no ofrece nada');
  const f = { kcal: null, proteina_g: null, carbos_g: 12, grasa_g: null, fibra_g: 20, completo: true, nota: 'cumple' };
  const a = aplicarMenuAlDia(f, x, ['kcal', 'proteina_g']);
  check(a.kcal === 1200 && a.proteina_g === 76 && a.carbos_g === 12 && a.fibra_g === 20 && a.nota === 'cumple' && a.completo === false && f.kcal === null,
    'pone solo los campos que se ven (la fibra y la nota no se tocan) y, con una comida sin cifras, deja marcado que falta algo');
  const todo = aplicarMenuAlDia(f, menuAlDia(E.slice(0, 2), D), ['kcal', 'proteina_g', 'carbos_g', 'grasa_g']);
  check(todo.carbos_g === 130 && todo.grasa_g === 35 && todo.completo === true && aplicarMenuAlDia(f, null) === f, 'con macros, los cuatro; si todo trae cifras, el día queda completo');
  check(esLoDelMenu(a, x) && !esLoDelMenu({ kcal: 1150, proteina_g: 76 }, x) && !esLoDelMenu({ kcal: 1200, proteina_g: null }, x) && !esLoDelMenu(a, null),
    'sabe si lo apuntado ya es lo del menú (para no ofrecerlo otra vez)');
  check(textoMenuAlDia(x) === '2 comidas hechas: 1200 kcal · P 76' && textoMenuAlDia(x, true) === '2 comidas hechas: 1200 kcal · P 76 · H 130 · G 35' && textoMenuAlDia(menuAlDia([E[0]], D)) === '1 comida hecha: 500 kcal · P 30' && textoMenuAlDia(null) === '',
    'lo dice en una línea, con o sin hidratos y grasa');
  check(/Otra comida hecha no trae cifras/.test(notaMenuAlDia(x)) && /Te queda 1 comida/.test(notaMenuAlDia(x)) && notaMenuAlDia(menuAlDia(E.slice(0, 2), D)) === '', 'y avisa de lo que no entra y de lo que queda por marcar');
}

console.log('«Cámbiamela»');
{
  const R = (id, kcal, p, factor = 1) => ({ id: `a${id}`, receta_id: id, toma: 'comida', factor, receta: { id, nombre: `Receta ${id}`, kcal, proteina_g: p } });
  const C = [R(1, 500, 40), R(2, 520, 30), R(3, 480, 41), R(4, 900, 60), R(5, 250, 20, 2), R(6, null, 10), R(3, 480, 41), R(7, 505, null)];
  const x = parecidas({ kcal: 500, proteina_g: 40, receta_id: 1 }, C, { excluir: [4] });
  check(x.map((o) => o.a.receta_id).join() === '5,7,3,2' && x[0].dk === 0 && x[0].dp === 0 && x[0].m.kcal === 500 && x[2].dk === -20 && x[2].dp === 1 && x[1].dp === null,
    'las de esa comida, de la más parecida a la menos (con su factor): sin la que tenía, sin las ya puestas ese día, sin repetir y sin las que no traen kcal');
  check(parecidas({ kcal: null, proteina_g: 40 }, C).length === 0 && parecidas({ kcal: 500 }, []).length === 0 && parecidas({ kcal: 500 }, C)[0].dp === null, 'sin kcal en la comida, no hay con qué comparar; sin proteína, se compara solo por kcal');
  const igualKcal = parecidas({ kcal: 500, proteina_g: 40 }, [R(8, 500, 20), R(9, 500, 38)]);
  check(igualKcal[0].a.receta_id === 9, 'a igualdad de kcal, gana la que conserva la proteína');
  check(textoDiferencia({ dk: 40, dp: -3 }) === '+40 kcal · −3 g de proteína' && textoDiferencia({ dk: 0, dp: 0 }) === 'Mismas kcal y misma proteína' && textoDiferencia({ dk: 0, dp: 2 }) === 'Mismas kcal · +2 g de proteína'
    && textoDiferencia({ dk: -20, dp: 0 }) === '−20 kcal · misma proteína' && textoDiferencia({ dk: 10, dp: null }) === '+10 kcal' && textoDiferencia({}) === '', 'lo que cambia, dicho en claro');
}

console.log('«Lo que sueles poner»');
{
  const E = [
    { fecha: '2026-12-08', toma: 'cena', texto: 'Tortilla', receta_id: 'r1', raciones: 1, kcal: 300 }, { fecha: '2026-12-01', toma: 'cena', texto: 'Tortilla', receta_id: 'r1', raciones: 1.5, kcal: 450 },
    { fecha: '2026-12-05', toma: 'cena', texto: 'Sopa  de fideos', kcal: 200 }, { fecha: '2026-12-03', toma: 'cena', texto: 'sopa de Fídeos', kcal: 210 }, { fecha: '2026-11-28', toma: 'cena', texto: 'Sopa de fideos', kcal: 210 },
    { fecha: '2026-12-02', toma: 'cena', texto: 'Pizza', fuera: true }, { fecha: '2026-12-06', toma: 'cena', texto: 'Pizza', fuera: true },
    { fecha: '2026-12-04', toma: 'cena', texto: 'Salmón' }, { fecha: '2026-12-07', toma: 'comida', texto: 'Arroz' }, { fecha: '2026-12-06', toma: 'comida', texto: 'Arroz' },
    { fecha: '2026-12-09', toma: 'cena', texto: 'Lo de hoy' }, { fecha: '2026-12-07', toma: 'cena', texto: 'Foto', con_foto: true }, { fecha: '2026-12-06', toma: 'cena', texto: 'Foto', con_foto: true },
  ];
  const f = frecuentesDe(E, 'cena', { fecha: '2026-12-09' });
  check(f.length === 2 && f[0].e.texto === 'Tortilla' && f[0].ayer && f[0].veces === 2 && f[0].e.fecha === '2026-12-08' && f[1].veces === 3 && f[1].e.fecha === '2026-12-05' && !f[1].ayer,
    'lo de ayer en esa comida, primero; después lo repetido dos veces o más (sin tildes ni mayúsculas), con su última vez');
  check(textoVeces(f[0]) === 'Ayer · 2 veces' && textoVeces(f[1]) === '3 veces' && textoVeces({ ayer: true, veces: 1 }) === 'Ayer' && SEMANAS_FRECUENTES === 4, 'dice cuántas veces');
  check(frecuentesDe(E, 'cena', { fecha: '2026-12-09', yaPuesto: [{ receta_id: 'r1' }] }).map((g) => g.e.texto).join() === 'Sopa  de fideos' && frecuentesDe(E, 'comida', { fecha: '2026-12-08' })[0].e.texto === 'Arroz'
    && frecuentesDe(E, 'desayuno', { fecha: '2026-12-09' }).length === 0 && frecuentesDe(E, null, {}).length === 0 && frecuentesDe(E, 'cena', { fecha: '2026-12-09', n: 1 }).length === 1,
    'lo que ya está puesto no se repite; lo de comer fuera, lo de una foto, lo de hoy y lo de otras comidas no cuentan');
  const r = filaRepetida(E[1], { fecha: '2026-12-09', toma: 'cena', conReceta: true }), t = filaRepetida(E[1], { fecha: '2026-12-09', toma: 'cena' });
  check(r.receta_id === 'r1' && r.raciones === 1.5 && r.kcal === 450 && r.hecho === false && r.fecha === '2026-12-09' && t.receta_id === null && t.texto === 'Tortilla', 'se vuelve a poner con sus raciones y sus cifras, sin marcar; si la receta ya no es suya, como texto');
}

console.log('«No como…»');
{
  const R = [
    { id: 1, nombre: 'Ensalada de nueces', ingredientes: [{ nombre: 'Nueces' }, { nombre: 'Lechuga' }] }, { id: 2, nombre: 'Gambas al ajillo', ingredientes: [{ nombre: 'Gamba pelada' }, { nombre: 'Ajo' }] },
    { id: 3, nombre: 'Pollo salteado', ingredientes: [{ nombre: 'Champiñón laminado' }, { nombre: 'Pollo' }] }, { id: 4, nombre: 'Bocadillo de atún', ingredientes: [{ nombre: 'Atún al natural' }] },
    { id: 5, nombre: 'Pan de semillas', ingredientes: [{ nombre: 'Harina' }, { nombre: 'Ajonjolí' }] }, { id: 6, nombre: 'Sin ingredientes' },
  ];
  check(limpiarNoComo(' Nuez, GAMBAS ;ab, champiñones\nnuez').join('|') === 'nuez|gambas|champiñones' && limpiarNoComo(['Atún', 'atun', '']).join() === 'atún' && limpiarNoComo(null).length === 0
    && limpiarNoComo(Array.from({ length: 20 }, (_, i) => `cosa${i}`)).length === MAX_NO_COMO, 'las palabras, limpias: en minúsculas, sin repetir (tampoco por la tilde), de tres letras o más y hasta doce');
  check(variantesPalabra('nuez').includes('nueces') && variantesPalabra('nueces').includes('nuez') && variantesPalabra('gambas').includes('gamba') && variantesPalabra('champiñones').includes('champinon') && variantesPalabra('atún').includes('atun'),
    'cada una, en singular y en plural, sin tildes');
  const ids = (p) => sinLoQueNoCome(R, p).map((r) => r.id).join();
  check(ids(['nuez']) === '2,3,4,5,6' && ids(['gambas', 'champiñones']) === '1,4,5,6' && ids(['ATUN']) === '1,2,3,5,6' && ids([]) === '1,2,3,4,5,6', 'oculta las recetas que la llevan en el nombre o en los ingredientes');
  check(ids(['ajo']) === '1,3,4,5,6' && !llevaAlgo(R[4], ['ajo']) && llevaAlgo(R[1], ['ajo']) && !llevaAlgo(R[0], []), 'la palabra entera: «ajo» no oculta el «ajonjolí»');
  check(filtrarRecetas(R, { noComo: ['pollo'], texto: 'laminado' }).length === 0 && filtrarRecetas(R, { noComo: ['pollo'] }).length === 5, 'y se junta con la búsqueda y los demás filtros');
}

console.log('En la demo (lo que guarda y lo que lee)');
{
  globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const ana = (await b.select('atletas', {})).find((a) => a.nombre.startsWith('Ana'));
  const hoy = new Date().toISOString().slice(0, 10);
  const antes = await api.menuEntre(ana.id, '2000-01-01', '2100-01-01');
  const nueva = await api.repetirMenu(ana.id, filaRepetida({ texto: 'Sobras del lunes', raciones: 1.5, kcal: 420, proteina_g: 30 }, { fecha: hoy, toma: 'cena' }));
  const despues = await api.menuEntre(ana.id, hoy, hoy);
  check(Array.isArray(antes) && nueva?.id && nueva.atleta_id === ana.id && nueva.hecho === false && despues.some((e) => e.texto === 'Sobras del lunes' && Number(e.raciones) === 1.5 && e.kcal === 420 && !('id' in e)),
    'el menú entre dos fechas (solo lo que hace falta) y volver a poner algo de entonces');
  let falla = false;
  try { await api.repetirMenu(ana.id, { texto: '', fecha: hoy, toma: 'cena' }); } catch { falla = true; }
  check(falla, 'sin texto, no se repite nada');
}

console.log('La app lo tiene enchufado');
{
  const hojas = src('ui/atleta/NutricionHojas.jsx'), hoyN = src('ui/atleta/Nutricion.jsx'), menuHoy = src('ui/atleta/MenuHoy.jsx'), comidas = src('ui/ComidasComun.jsx'), rec = src('ui/RecetarioEquipo.jsx'), fotos = src('ui/fotos-equipo.js');
  check(/Usar lo de tu menú/.test(hojas) && /menuAlDia\(menu\.datos/.test(hojas) && /conMenu = false/.test(hojas) && !/apuntarNutricion\([^)]*delMenu/.test(hojas), '«Usar lo de tu menú» en la hoja de apuntar: lo pone, no lo guarda solo');
  check(/EVENTO_APUNTAR_MENU/.test(hoyN) && /decirNutricionHoy/.test(hoyN) && /Apuntar el día con tu menú/.test(menuHoy) && /nutricionHoy\.cuenta && !nutricionHoy\.apuntado/.test(menuHoy), 'en Hoy, «Apuntar el día con tu menú» solo si el plan cuenta kcal y el día no está apuntado');
  check(/Cambiarla por otra parecida/.test(comidas) && /!e\.hecho && !e\.fuera && e\.kcal != null/.test(comidas) && /api\.apuntarMenu\([\s\S]{0,160}await api\.borrarMenu\(e\.id\)/.test(comidas), '«Cámbiamela»: solo en lo que no está comido y tiene kcal; primero pone la nueva y luego quita la vieja');
  check(/Lo que sueles poner/.test(comidas) && /api\.menuEntre\(/.test(comidas) && /api\.repetirMenu\(/.test(comidas), '«Lo que sueles poner» al añadir a una comida');
  check(/No es un control de alergias/.test(rec) && /fbe-no-como/.test(rec) && /fbe-no-como/.test(comidas) && /esCoach \? \[\] : limpiarNoComo/.test(rec), '«No como…» dice lo que es (gustos, no alergias), se guarda en el móvil y también vale para «Cámbiamela»');
  check(/IntersectionObserver/.test(fotos) && /TANDA = 24/.test(fotos) && /useFotoEquipo\(casa \|\| !fotosCasaListas\(\) \? null : r\.id/.test(rec) && !/fotosRecetarioEquipo\(/.test(rec) && /espera=\{!casa && estado === 'espera'\}/.test(rec),
    'las fotos del recetario del equipo, por partes: cada tarjeta la suya al acercarse, de 24 en 24, con un hueco neutro mientras llega');
  const css = src('productos.css') + src('recetario-equipo.css');
  const mio = css.slice(css.indexOf('(9/12/2026, nutricion: puesta a punto)'));
  check(/\.dietas-equipo:not\(#n\)/.test(css) && /\.receta-foto\.vacia\.espera:not\(#n\)/.test(css) && /\.nut-menu:not\(#n\)/.test(css) && /\.cambiamela-dif:not\(#n\)/.test(css) && !/[^\x00-\x7F]/.test(mio.replace(/\/\*[\s\S]*?\*\//g, '')), 'sus estilos, con las reglas de la casa');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
