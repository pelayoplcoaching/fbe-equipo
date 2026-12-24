// La IA del iPhone, segunda tanda (14/12/2026): «Pregunta a tu historial», «¿Qué ceno?», la inteligencia visual y lo que hay
// en pantalla (Recetas.swift), y Siri para abrir una receta.
//   node test/ia-iphone-2.test.mjs
import { readFileSync } from 'node:fs';
import { leerPregunta, pareceDePregunta, periodoDe, queQuiere, ejercicioDe, responderHistorial, instruccionesHistorial, leerRespuestaHistorial } from '../web/src/logica/ia-historial.js';
import { tomaDeLaHora, recetasDeLaToma, leerDeseo, hayDeseo, aplicarDeseo, ordenarCenas, quedanDelDia, instruccionesCena, leerElegidas } from '../web/src/logica/que-ceno.js';
import { dialComida } from '../web/src/logica/tablero.js';
import { recetasParaElIphone, slugReceta } from '../web/src/ui/app-extra.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const HOY = '2026-12-14';

console.log('Pregunta a tu historial: el lector propio');
const EJ = [{ id: 'pm', nombre: 'Peso muerto', veces: 30 }, { id: 'pmr', nombre: 'Peso muerto rumano', veces: 12 }, { id: 'sq', nombre: 'Sentadilla trasera', veces: 40 }, { id: 'pb', nombre: 'Press banca', veces: 35 }, { id: 'dom', nombre: 'Dominadas', veces: 20 }, { id: 'pmil', nombre: 'Press militar con barra', veces: 10 }];
const lee = (q) => leerPregunta(q, { ejercicios: EJ, hoy: HOY });
let c = lee('¿Cuánto hice en peso muerto en octubre?');
check(c && c.ejercicio.id === 'pm' && c.otros[0]?.id === 'pmr' && igual([c.periodo.desde, c.periodo.hasta, c.periodo.etiqueta], ['2026-10-01', '2026-10-31', 'en octubre']) && c.que === 'mejor',
  '«¿Cuánto hice en peso muerto en octubre?»: el ejercicio entero (y el parecido para elegir), el mes y «lo más»');
c = lee('cuando hice sentadilla por ultima vez');
check(c && c.ejercicio.id === 'sq' && !c.periodo && c.que === 'ultima', 'sin tildes y con una palabra del nombre («sentadilla» → «Sentadilla trasera»): la última vez');
c = lee('cuantas veces entrene en noviembre');
check(c && !c.ejercicio && c.que === 'veces' && c.periodo.desde === '2026-11-01', 'sin ejercicio: cuántos días entrenó en noviembre');
check(lee('sentadilla') === null && lee('press') === null && lee('que tal') === null, 'una palabra suelta es una búsqueda, no una pregunta');
check(lee('mi record en banca')?.ejercicio.id === 'pb' && lee('mi record en banca').que === 'mejor', '«mi récord en banca» → Press banca, lo más');
check(lee('¿cuál es mi mejor marca en press?') === null && pareceDePregunta('¿cuál es mi mejor marca en press?'), '«press» solo no basta (lo llevan varios): se le puede preguntar al modelo');
check(periodoDe('en diciembre', HOY).hasta === HOY && periodoDe('en febrero', HOY).desde === '2026-02-01' && periodoDe('en marzo de 2025', HOY).desde === '2025-03-01', 'un mes de este año acaba hoy; un mes sin año que aún no ha llegado es del año pasado; con año, el suyo');
check(periodoDe('en abril', '2026-03-10').desde === '2025-04-01', 'en marzo, «en abril» es el del año pasado');
check(igual([periodoDe('la semana pasada', HOY).desde, periodoDe('la semana pasada', HOY).hasta], ['2026-12-07', '2026-12-13']) && periodoDe('esta semana', HOY).desde === '2026-12-14', 'esta semana y la pasada, de lunes a domingo');
check(periodoDe('el mes pasado', '2026-01-20').desde === '2025-12-01' && periodoDe('este año', HOY).desde === '2026-01-01' && periodoDe('el año pasado', HOY).etiqueta === 'en 2025', 'el mes pasado (también en enero) y los años');
check(periodoDe('en los ultimos 3 meses', HOY).etiqueta === 'en los últimos 3 meses' && periodoDe('en la ultima semana', HOY).etiqueta === 'en la última semana' && periodoDe('ultimos dos dias', HOY).desde === '2026-12-13', 'los últimos N días, semanas o meses');
check(queQuiere('cuantas series hice') === 'series' && queQuiere('volumen de sentadilla') === 'volumen' && queQuiere('cuanto levante') === 'mejor' && queQuiere('sentadilla en octubre') === 'resumen', 'qué quiere saber');
check(ejercicioDe('dominada', EJ)?.ejercicio.id === 'dom' && ejercicioDe('press militar', EJ)?.ejercicio.id === 'pmil', 'singular y plural, y las palabras que no son de relleno');

console.log('\nPregunta a tu historial: la respuesta sale de sus series');
const SERIES = [
  { ejercicio_id: 'pm', fecha: '2026-10-05', sesion_id: 's1', kg: 120, reps: 5, numero: 1 },
  { ejercicio_id: 'pm', fecha: '2026-10-05', sesion_id: 's1', kg: 130, reps: 3, numero: 2 },
  { ejercicio_id: 'pm', fecha: '2026-10-19', sesion_id: 's2', kg: 140, reps: 2, rpe: 9, numero: 1 },
  { ejercicio_id: 'pm', fecha: '2026-12-01', sesion_id: 's3', kg: 135, reps: 4, numero: 1 },
  { ejercicio_id: 'pm', fecha: '2026-12-01', sesion_id: 's3', kg: 135, reps: 5, numero: 2 },
  { ejercicio_id: 'sq', fecha: '2026-12-10', sesion_id: 's4', kg: 100, reps: 8, numero: 1 },
];
const SES = [{ fecha: '2026-11-03' }, { fecha: '2026-11-05' }, { fecha: '2026-12-01' }, { fecha: '2026-12-10' }];
const resp = (q) => responderHistorial(lee(q), { series: SERIES, sesiones: SES, hoy: HOY });
let r = resp('¿Cuánto hice en peso muerto en octubre?');
check(r.titulo === 'Peso muerto, en octubre' && r.lineas[0] === 'Lo más pesado: 140 kg × 2 (19 oct).' && /^1RM estimado: 154 kg \(con 140 kg × 2 el 19 oct\)\.$/.test(r.lineas[1]) && r.lineas[2] === '2 sesiones y 3 series.' && r.ejercicio.id === 'pm' && !r.vacio,
  `lo más pesado, el 1RM estimado (como la ficha: Epley con el esfuerzo) y las sesiones (${r.lineas.join(' / ')})`);
r = resp('cuando hice peso muerto por ultima vez');
check(r.lineas[0] === 'La última vez: el 1 dic (hace 13 días), con 135 kg × 5.', `la última vez, con su mejor serie de ese día (a igual peso, la de más repeticiones): ${r.lineas[0]}`);
r = resp('peso muerto en septiembre');
check(r.vacio && r.lineas[0] === 'No tienes series de peso muerto en septiembre.' && /^La última vez fue el 1 dic/.test(r.lineas[1]), 'sin series en ese periodo lo dice, y cuándo fue la última vez');
r = resp('cuantas veces entrene en noviembre');
check(r.titulo === 'Tus entrenos en noviembre' && r.lineas[0] === 'Entrenaste 2 días.', 'los días entrenados salen de sus sesiones y de sus series');
r = resp('volumen de peso muerto este año');
check(r.lineas[0] === 'Kilos movidos: 2.485 kg.' && r.lineas[1] === '3 sesiones y 5 series.', `los kilos movidos, con punto de miles (${r.lineas[0]})`);
check(!/\d/.test(instruccionesHistorial(EJ, HOY).replace(/Hoy es \d{4}-\d\d-\d\d\./, '').replace(/AAAA(-MM)?/g, '')), 'las instrucciones del modelo no llevan cifras (solo la fecha de hoy): no contesta, solo elige');

console.log('\nPregunta a tu historial: lo que dice el modelo');
const lm = (t) => leerRespuestaHistorial(t, { ejercicios: EJ, hoy: HOY });
check(lm('ejercicio: Press banca\nperiodo: 2026-10\nque: mejor')?.ejercicio.id === 'pb' && lm('ejercicio: Press banca\nperiodo: 2026-10\nque: mejor').periodo.etiqueta === 'en octubre' && lm('ejercicio: Press banca\nperiodo: 2026-10\nque: mejor').deModelo, 'un ejercicio de la lista, un mes y qué: vale');
check(lm('ejercicio: Curl martillo\nperiodo: siempre\nque: mejor') === null, 'un ejercicio que no ha hecho (inventado): no vale');
check(lm('ejercicio: ninguno\nperiodo: mes pasado\nque: veces')?.periodo.etiqueta === 'el mes pasado' && lm('ejercicio: Press banca\nperiodo: 2030\nque: mejor') === null && lm('ejercicio: Press banca\nperiodo: siempre\nque: dame 100 kg') === null, 'sin ejercicio, «veces»; un año que no ha llegado o un «que» raro: no');

console.log('\n¿Qué ceno?');
check(tomaDeLaHora(20) === 'cena' && tomaDeLaHora(1) === 'cena' && tomaDeLaHora(14) === 'comida' && tomaDeLaHora(9) === 'comida', 'a partir de las 17:00, la cena; si no, la comida');
const RS = [
  { id: 1, nombre: 'Salmón al horno con verduras', tomas: ['cena'], libro: { capitulo: 'Cenas' }, kcal: 520, proteina_g: 38, minutos: 25, ingredientes: [{ nombre: 'salmón' }, { nombre: 'calabacín' }] },
  { id: 2, nombre: 'Tortilla de espinacas', tomas: ['cena'], libro: { capitulo: 'Cenas' }, kcal: 380, proteina_g: 28, minutos: 10, ingredientes: [{ nombre: 'huevos' }, { nombre: 'espinacas' }, { nombre: 'cebolla' }] },
  { id: 3, nombre: 'Curry de pollo', tomas: ['comida'], libro: { capitulo: 'Comidas principales' }, kcal: 640, proteina_g: 45, minutos: 35, ingredientes: [{ nombre: 'pollo' }] },
  { id: 4, nombre: 'Brownie proteico', tomas: ['merienda', 'cena'], libro: { capitulo: 'Tu 20% en casa' }, kcal: 300, proteina_g: 20 },
  { id: 5, nombre: 'Merluza en papillote', tomas: ['cena'], libro: { capitulo: 'Cenas' }, kcal: 410, proteina_g: 40, minutos: 15, ingredientes: [{ nombre: 'merluza' }], etiquetas: ['Sin gluten'] },
  { id: 6, nombre: 'Gachas de avena', tomas: ['desayuno'], libro: { capitulo: 'Desayunos' }, kcal: 350, proteina_g: 25 },
];
const cenas = recetasDeLaToma(RS, 'cena');
check(igual(cenas.map((x) => x.id), [1, 2, 5]) && igual(recetasDeLaToma(RS, 'comida').map((x) => x.id), [3]), 'las cenas son las de su toma o su capítulo; nunca los caprichos del 20 % ni los desayunos');
check(igual(leerDeseo('algo rápido con pescado'), { rapida: true, variosDias: false, dietas: [], sin: [], con: ['pescado'], raras: [] }) && igual(leerDeseo('sin cebolla ni ajo').sin, ['cebolla', 'ajo']) && igual(leerDeseo('vegetariana para varios días').dietas, ['vegetariana']) && !hayDeseo(leerDeseo('')),
  'lo que pide: rápida, «sin X ni Y», dietas y palabras sueltas');
const ap = (t) => { const d = leerDeseo(t); return { ids: aplicarDeseo(cenas, d).map((x) => x.id), raras: d.raras }; };
check(igual(ap('rapido con pescado').ids, [5]) && igual(ap('sin cebolla').ids, [1, 5]) && igual(ap('sin horno').ids, [2, 5]) && igual(ap('sin gluten').ids, [5]),
  '«pescado» vale por salmón o merluza; «sin cebolla» y «sin horno» quitan las que lo llevan; las dietas, por su etiqueta');
check(igual(ap('caliente').ids, [1, 2, 5]) && igual(ap('caliente').raras, ['caliente']), 'lo que ninguna receta lleva («caliente») no filtra: se aparta para decirlo (o para el modelo)');
check(igual(ordenarCenas(cenas, { quedan: { kcal: 450, proteina: 40 } }).map((x) => x.id), [5, 2, 1]), 'con lo que le queda (450 kcal y 40 g): primero la que encaja (pasarse cuenta el doble)');
check(ordenarCenas(cenas, {}).map((x) => x.id)[0] === 5 && ordenarCenas(cenas, { favoritas: new Set([1]) }).map((x) => x.id)[0] === 1, 'sin plan, más proteína por kcal; sus favoritas, antes');
const obj = { kcal: 2200, proteina: 140 }, reg = { kcal: 1550, proteina_g: 98 };
const dc = dialComida(obj, reg);
check(igual(quedanDelDia(obj, reg), { kcal: dc.quedan, proteina: dc.proteina }) && quedanDelDia({ kcal: null }, reg) === null && quedanDelDia(obj, null).kcal === 2200, 'lo que le queda, con las mismas cuentas que el dial de Hoy (sin sacar tablero.js del arranque)');
check(igual(leerElegidas('Merluza en papillote\n- Tortilla de espinacas\nPizza inventada\nMerluza en papillote', cenas).map((x) => x.id), [5, 2]), 'del modelo, solo los nombres de la lista, sin repetir: no inventa recetas');
check(!/\d/.test(instruccionesCena(['A', 'B']).replace(/tres/, '')), 'las instrucciones no dan cifras');

console.log('\nLas recetas, para el iPhone (inteligencia visual, Siri y lo que hay en pantalla)');
const pi = recetasParaElIphone([{ nombre: 'Salmón al horno', kcal: 520.04, proteina_g: 38, ingredientes: [{ nombre: 'Salmón' }, { nombre: 'Patata' }], libro: { capitulo: 'Cenas' }, etiquetas: ['Sin gluten'] }, { nombre: 'Salmón al horno' }, { nombre: '' }]);
check(pi.length === 1 && pi[0].s === slugReceta('Salmón al horno') && pi[0].k === 520 && pi[0].g === 38 && pi[0].p === 'salmon al horno cenas sin gluten salmon patata' && igual(pi[0].i, ['Salmón', 'Patata']),
  'su dirección, el nombre, las palabras sin tildes y sus cifras por ración (sin repetir y sin las que no tienen nombre)');
check(!/atleta|notas?|peso|email|favorit/i.test(Object.keys(pi[0]).join(' ')), 'nada personal: solo la receta');
const extra = leer('web/src/ui/app-extra.js');
check(/P\.recetasVisual/.test(extra) && /huellaTexto/.test(extra) && /quitar\(K_VISUAL\)/.test(extra), 'se mandan al iPhone solo cuando cambian, y se borran al cerrar sesión');
const recEq = leer('web/src/ui/RecetarioEquipo.jsx');
check(/enComidas \|\| !alAnadir/.test(recEq) && /P\.pantallaReceta\(\{ s: m\.slugReceta\(abierta\.nombre\)/.test(recEq) && /P\.pantallaReceta\(\{\}\)/.test(recEq) && /<RecetarioEquipo atletaId=\{atleta\.id\} enComidas/.test(leer('web/src/ui/atleta/Comidas.jsx')),
  'también quien lleva la nutrición (el recetario dentro de Comidas); la receta abierta se dice al iPhone y, al cerrarla, ninguna');
const wa = leer('web/src/ui/widgets-app.js');
check(/x\.recetasEn\(\) === 'comidas'/.test(wa) && /localStorage\.setItem\('fbe-comidas-vista', '"equipo"'\)/.test(wa), 'una receta abierta desde fuera va a Comidas → Recetario si ahí está el recetario');

console.log('\nNativo: Recetas.swift');
const sw = leer('nativa/ios/App/App/Recetas.swift');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
const atajos = leer('nativa/ios/App/App/Atajos.swift');
check(/#if canImport\(VisualIntelligence\)[\s\S]*@available\(iOS 26\.0, \*\)\s*struct RecetasVisualQuery: IntentValueQuery[\s\S]*func values\(for input: SemanticContentDescriptor\) async throws -> \[RecetaApp\][\s\S]*#endif/.test(sw), 'la inteligencia visual, solo con iOS 26 (y si se compila con un Xcode que la tiene)');
check(/struct AbrirReceta: OpenIntent/.test(sw) && /fbeequipo:\/\/ir\/recetas\//.test(sw) && /requestValueDialog: IntentDialog\("¿Qué receta\?"\)/.test(sw), 'abrir una receta (la inteligencia visual, Siri): a su pantalla');
check(/struct RecetaApp: AppEntity/.test(sw) && /extension RecetaApp: Transferable/.test(sw) && /var texto: String \{\s*var t = nombre/.test(sw), 'la receta, entidad de la app y con su texto para el sistema (nombre, cifras e ingredientes)');
check(/if #available\(iOS 18\.2, \*\) \{\s*a\.appEntityIdentifier = EntityIdentifier\(for: RecetaApp\.self, identifier: slug\)/.test(sw) && /isEligibleForHandoff = false/.test(sw) && /isEligibleForSearch = false/.test(sw), 'lo que hay en pantalla (iOS 18.2): la receta abierta, sin Handoff ni búsquedas');
check(/"salmon": \["salmon"\]/.test(sw) && /"chicken": \["pollo"\]/.test(sw) && /static func parecidas\(etiquetas: \[String\], tope: Int = 10\)/.test(sw), 'las palabras en inglés de la inteligencia visual, a las de nuestras recetas; como mucho diez');
check(/Recetas\.swift in Sources \*\/ = \{isa = PBXBuildFile/.test(pbx) && pbx.split('\n').filter((l) => l.includes('Recetas.swift')).length === 4, 'Recetas.swift en el proyecto de Xcode');
for (const m of ['recetasVisual', 'pantallaReceta']) check(plugin.includes(`CAPPluginMethod(name: "${m}"`) && plugin.includes(`@objc func ${m}(`), `FbeApp.${m}`);
check(/func borrarIndice[\s\S]{0,200}AlmacenRecetas\.borrar\(\)/.test(plugin), 'al cerrar sesión se borran también las recetas guardadas en el iPhone');
check(/AppShortcut\(intent: AbrirReceta\(\)/.test(atajos) && (atajos.match(/AppShortcut\(intent:/g) || []).length <= 10, '«Busca una receta en FBE Equipo» en Siri (nueve órdenes; Apple deja diez)');
check(!/[^\x00-\x7F]/.test([...leer('web/src/logica/ia-historial.js').matchAll(/\/(?:\\.|[^\/\n])+\/[gimsuy]*/g)].filter((m) => !m[0].startsWith('//')).map((m) => m[0]).join('')), 'sin caracteres raros en las expresiones regulares (la compilación los rechaza)');

const hojaIA = leer('web/src/ui/HojaIAiPhone.jsx');
check(/!coach && fila\(true, 'Pregunta a tu historial'/.test(hojaIA) && /!coach && fila\(true, '¿Qué ceno\?'/.test(hojaIA) && /!coach && !conTercera && conRecetas && fila\(modelo === 'si', 'Recetas con una foto'/.test(hojaIA) && /pluginNativo\('FbeApp'\)\?\.recetasVisual/.test(hojaIA),
  '«Lo que hace tu iPhone» cuenta lo nuevo (las recetas con una foto, solo con la app que lo trae)');

console.log('\nLas 4 ilustraciones de la segunda tanda (14/12/2026, 8:25)');
const trozos = JSON.parse(leer('web/src/datos/imagenes-trozos.json'));
const arranqueImg = JSON.parse(leer('web/src/datos/imagenes.json'));
for (const id of ['ia-historial', 'ia-que-ceno', 'ia-recetas-foto', 'ia-con-tus-palabras']) {
  const x = trozos[id];
  check(!!x && Object.keys(x.archivos).join() === '240,480,720' && /^#[0-9a-f]{6}$/.test(x.color || '') && !(id in arranqueImg), `${id}: en tres tamaños, con su color, en la lista que viaja con sus pantallas`);
}
check(/<Imagen id="ia-historial" clase="ico-ilu"/.test(leer('web/src/ui/atleta/BuscadorTodo.jsx')) && /<div class="qc-ilu"><Imagen id="ia-que-ceno" clase="franja-ilu"/.test(leer('web/src/ui/atleta/QueCeno.jsx'))
  && ['ia-con-tus-palabras', 'ia-historial', 'ia-que-ceno', 'ia-recetas-foto'].every((id) => hojaIA.includes(`'${id}')}`)),
  'en su sitio: la respuesta del historial, arriba de «¿Qué ceno?» y en las filas de «Lo que hace tu iPhone»');

console.log('\nLa política 2026-12.57');
const legalTxt = leer('web/src/legal.js');
check(/VERSION_LEGAL = '2026-12\.(5[789]|[6-9]\d)'/.test(leer('web/src/legal-version.js')) && /el iPhone le pasa a la app unas palabras de lo que ve \(en inglés, como «salmon» o «salad»\)/.test(legalTxt) && /la foto no nos llega/.test(legalTxt) && /nunca le dice nada tuyo\./.test(legalTxt) && /que solo elige un ejercicio, un periodo o recetas de una lista/.test(legalTxt),
  'la política cuenta lo nuevo: las preguntas y «¿Qué ceno?», la inteligencia visual (sin la foto) y la receta en pantalla');
const PN = await import('../web/src/logica/privacidad-novedades.js');
check(PN.NOVEDADES_PRIVACIDAD[29][3] === '2026-12.57' && PN.NOVEDADES_PRIVACIDAD[29][2].length <= 260 && PN.novedadesDesde('2026-12.56', '2026-12.57').length === 1, 'con su novedad en el aviso, corta (solo lo nuevo para quien vio la 2026-12.56)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
