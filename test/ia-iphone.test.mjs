// La IA del iPhone (13/12/2026): dictar la serie, pasar notas de voz a texto, el puente nativo (IA.swift) y que las notas
// de voz suenen con el iPhone en silencio.
//   node test/ia-iphone.test.mjs
import { readFileSync } from 'node:fs';
import { leerSerie, numerosEnCifras, cifrasDichas, leerRespuestaSerie, juntarSerie, instruccionesSerie, algoEntendido } from '../web/src/logica/ia-serie.js';
import { leerLineasComida, INSTRUCCIONES_FOTO } from '../web/src/logica/ia-comida.js';
import { pesosDeMarcas } from '../web/src/logica/siri.js';
import { marcasDeTexto, leerMarcasModelo, etiquetaMarca, textoSemana, leerResumen, INSTRUCCIONES_RESUMEN, INSTRUCCIONES_MARCAS } from '../web/src/logica/ia-coach.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Dictar la serie: el lector propio');
const casos = [
  ['ocho con cien', {}, { reps: 8, kg: 100 }],
  ['8 con 100, me sobraba una', {}, { reps: 8, kg: 100, rpe: 9 }],
  ['ochenta y dos y medio kilos, ocho repeticiones', {}, { reps: 8, kg: 82.5 }],
  ['cien por ocho, esfuerzo nueve', {}, { reps: 8, kg: 100, rpe: 9 }],
  ['he hecho doce repeticiones con ciento dos coma cinco', {}, { reps: 12, kg: 102.5 }],
  ['al fallo, seis con sesenta', {}, { reps: 6, kg: 60, rpe: 10 }],
  ['RPE 8,5, diez con 40', {}, { reps: 10, kg: 40, rpe: 8.5 }],
  ['100 kilos, 8', {}, { reps: 8, kg: 100 }],
  ['me quedaban dos', {}, { rpe: 8 }],
  ['veintidós con treinta', {}, { reps: 22, kg: 30 }],
  ['ciento veinte por tres', {}, { reps: 3, kg: 120 }],
  ['cuarenta segundos', { porTiempo: true }, { reps: 40 }],
  ['un minuto y diez segundos con veinte kilos', { porTiempo: true }, { reps: 70, kg: 20 }],
  ['doscientas veinte libras por cinco', { libras: true }, { reps: 5, kg: 220 }],
];
for (const [t, o, esperado] of casos) {
  const r = leerSerie(t, o);
  check(igual(r, esperado), `«${t}» → ${JSON.stringify(r)}`);
}
check(igual(leerSerie('siete'), {}), 'una cifra suelta sin más no se apunta (¿repeticiones o kilos?): no se adivina');
check(igual(leerSerie('hola qué tal'), {}) && !algoEntendido(leerSerie('hola qué tal')), 'lo que no es una serie no rellena nada');
check(igual(leerSerie('ocho con seiscientos'), { reps: 8 }), 'los kilos imposibles (600 kg) no se apuntan');
check(numerosEnCifras('ochenta y dos') === '82' && numerosEnCifras('ciento dos') === '102' && numerosEnCifras('82,5 kilos') === '82.5 kilos', 'las cifras dichas con palabras pasan a números («ochenta y dos», «ciento dos», «82,5»)');
check(igual(cifrasDichas('ocho, no, siete con cien'), [8, 7, 100]), 'se sabe qué cifras se han dicho');

console.log('\nDictar la serie: lo del modelo del iPhone');
const ins = instruccionesSerie({});
check(/repeticiones: N/.test(ins) && /kilos: N/.test(ins) && /esfuerzo: N/.test(ins) && /No inventes cifras/.test(ins), 'las instrucciones piden tres líneas fijas y nada inventado');
check(/segundos: N/.test(instruccionesSerie({ porTiempo: true })) && /libras: N/.test(instruccionesSerie({ libras: true })), 'y se adaptan a los ejercicios por tiempo y a las libras');
check(igual(leerRespuestaSerie('repeticiones: 7\nkilos: 100\nesfuerzo: ?'), { reps: 7, kg: 100 }), 'su respuesta se lee línea a línea (lo que no sabe, con «?», se queda vacío)');
check(igual(juntarSerie('ocho, no, siete con cien', leerRespuestaSerie('repeticiones: 7\nkilos: 100\nesfuerzo: ?'), leerSerie('ocho, no, siete con cien')), { reps: 7, kg: 100 }), 'si se corrige al hablar («ocho, no, siete»), vale lo que entiende el modelo');
check(igual(juntarSerie('ocho con cien', leerRespuestaSerie('repeticiones: 8\nkilos: 105\nesfuerzo: 9'), leerSerie('ocho con cien')), { reps: 8, kg: 100 }), 'una cifra que no se ha dicho (105 kg, esfuerzo 9) no vale: se queda lo dicho');
check(igual(juntarSerie('ocho con cien, me sobraban dos', leerRespuestaSerie('repeticiones: 8\nkilos: 100\nesfuerzo: 8'), {}), { reps: 8, kg: 100, rpe: 8 }), 'el esfuerzo vale si sale de lo dicho («me sobraban dos» → 8)');

console.log('\nEl coach: marcas del check-in');
const et = (t) => marcasDeTexto(t).map(etiquetaMarca);
check(igual(et('Esta semana me ha dolido bastante la rodilla al bajar escaleras'), ['Dolor: rodilla']), '«me ha dolido la rodilla» → «Dolor: rodilla»');
check(igual(et('Molestias en el hombro y la espalda, y he dormido fatal'), ['Dolor: hombro', 'Dolor: espalda', 'Duerme mal']), 'varias zonas y el sueño');
check(igual(et('Ya no me duele la rodilla, todo bien'), []), 'si dice que ya no le duele, no se marca');
check(igual(et('La semana que viene me voy de viaje y tengo turnos de noche'), ['Viaje', 'Cambio de horario']), 'viaje y turnos de noche');
check(igual(et('Todo genial, con ganas'), []), 'sin nada de eso, ninguna marca');
check(/Si dice que algo ya no le pasa, no lo pongas/.test(INSTRUCCIONES_MARCAS), 'el modelo tampoco marca lo que ya no le pasa');
check(igual(leerMarcasModelo('dolor | rodilla izquierda\nsueño | mal', 'me molesta la rodilla izquierda y duermo poco').map(etiquetaMarca), ['Dolor: rodilla', 'Duerme mal']), 'lo del modelo se lee y la zona se dice como en la app');
check(igual(leerMarcasModelo('dolor | tobillo', 'me duele la rodilla').map(etiquetaMarca), ['Dolor']), 'una zona que no ha escrito no se pone (queda «Dolor»)');

console.log('\nEl coach: su semana, resumida');
const x = { checkin: { notas: 'Me ha costado entrenar por el trabajo. ¿Puedo cambiar el press por mancuernas?' }, molestias: [{ zona: 'rodilla', intensidad: 2, notas: 'al bajar escaleras' }], sesiones: [{ nota_atleta: 'Hoy muy bien, 3 series más' }, { nota_atleta: '' }], mensajes: [{ texto: 'El jueves viajo a Bilbao' }] };
const tx = textoSemana(x, { nombreZona: { rodilla: 'Rodilla' } });
check(/check-in: «Me ha costado/.test(tx) && /Rodilla: «al bajar escaleras»/.test(tx) && /sesiones: «Hoy muy bien/.test(tx) && /mensajes sin leer: «El jueves viajo/.test(tx), 'se le pasa solo lo que ha escrito el atleta (check-in, molestias, notas de sesión y mensajes)');
check(textoSemana({ checkin: { notas: '  ' }, sesiones: [], mensajes: [] }) === null, 'sin nada escrito, no hay resumen (lo demás ya se ve en la revisión)');
const rs = leerResumen('resumen: Le ha costado entrenar por el trabajo.\nresumen: Hizo 3 series más un día.\nresumen: Dice que mejoró un 20 %.\nresponder: duda | Si puede cambiar el press por mancuernas\nresponder: viaje | El jueves viaja a Bilbao\nresponder: dolor | Rodilla al bajar escaleras', tx);
check(rs.resumen.length === 2 && !rs.resumen.some((f) => /20/.test(f)), 'una frase con una cifra que no está en lo escrito (20 %) se quita');
check(rs.responder.length === 3 && rs.responder[0].tipo === 'duda', 'lo que pide respuesta, con su tipo');
check(leerResumen('Hola, aquí tienes el resumen', tx) === null, 'una respuesta sin el formato no vale');
check(/no des consejos ni diagnósticos/.test(INSTRUCCIONES_RESUMEN) && /no añadas cifras/.test(INSTRUCCIONES_RESUMEN), 'el modelo no aconseja, no diagnostica y no añade cifras');
const det = leer('web/src/ui/coach/RevisionDetalle.jsx');
check(/perezoso\(\(\) => import\('\.\/IACoach\.jsx'\), 'ResumenSemanaIA'/.test(det) && /<MarcasCheckin texto=\{x\.checkin\.notas\}/.test(det), 'en la revisión semanal: el resumen arriba y las marcas bajo lo que escribe en el check-in');
const iac = leer('web/src/ui/coach/IACoach.jsx');
check(/!res && modelo !== 'si'/.test(iac) && /Resumir con tu iPhone/.test(iac), 'el resumen solo se ofrece en el iPhone con Apple Intelligence y se hace al tocar');

console.log('\nLa foto del plato (iOS 27)');
check(igual(leerLineasComida('pechuga de pollo | 150\n- arroz blanco cocido | 180 g\nbrócoli|90\nnada que ver\nagua | 0'), [{ nombre: 'pechuga de pollo', gramos: 150 }, { nombre: 'arroz blanco cocido', gramos: 180 }, { nombre: 'brócoli', gramos: 90 }]), 'lo que ve el modelo se lee como «Con tus palabras» (nombre | gramos; lo raro, fuera)');
check(/No pongas alimentos que no se vean/.test(INSTRUCCIONES_FOTO) && /nombre \| gramos/.test(INSTRUCCIONES_FOTO), 'el modelo solo dice lo que ve, con el mismo formato');
const prod = leer('web/src/ui/atleta/Productos.jsx');
check(/fotoIA && <label class="bnc-accion bnc-palabras" data-foto-plato/.test(prod) && /setFotoIA\(true\)/.test(prod) && /e\?\.fotos/.test(prod), '«Foto del plato» solo sale si el iPhone entiende fotos (iOS 27 con Apple Intelligence)');
check(/ponerEntendidos\(lista\)/.test(prod) && /buscarBasicos\(filas, a\.nombre, 1\)/.test(prod), 'cada alimento se busca entre los básicos: las cifras salen de ahí, no del modelo');
check(/Lo ha mirado tu iPhone, sin enviar nada/.test(prod), 'y se dice que lo ha mirado el iPhone, sin enviar nada');

console.log('\nSiri');
const atajos = leer('nativa/ios/App/App/Atajos.swift');
for (const i of ['CuantaProteina', 'ApuntarPeso', 'DescansoSiri']) check(new RegExp(`AppShortcut\\(intent: ${i}\\(\\)`).test(atajos), `«${i}» en Siri y Atajos`);
// (tercera tanda) saltar y alargar el descanso, en un solo atajo con las dos frases de siempre
check(/\.saltar: DisplayRepresentation\(title: "Salta el descanso", synonyms: \["Termina el descanso"/.test(atajos) && /\.mas30: DisplayRepresentation\(title: "Treinta segundos más"/.test(atajos) && /phrases: \["\\\(\\\.\$accion\) en \\\(\.applicationName\)"\]/.test(atajos), 'el descanso, en un solo atajo: «Salta el descanso» y «Treinta segundos más»');
check((atajos.match(/AppShortcut\(intent:/g) || []).length <= 10, 'como mucho diez órdenes (el límite de Apple)');
check(/requestValueDialog: IntentDialog\("¿Cuánto pesas hoy\?"\)/.test(atajos) && /kg >= 25, kg <= 300/.test(atajos), '«Apunta mi peso» pregunta cuánto y no acepta pesos imposibles');
check(/!e\.enSerie && e\.fin > Date\(\)/.test(atajos), 'saltar o alargar el descanso solo si hay uno en marcha');
check(igual(pesosDeMarcas([{ tipo: 'peso', id: '82.4', hecho: true, fecha: '2026-12-13' }, { tipo: 'peso', id: '82.1', hecho: true, fecha: '2026-12-13' }, { tipo: 'peso', id: '900', hecho: true, fecha: '2026-12-13' }, { tipo: 'cosa', id: 's:x', hecho: true, fecha: '2026-12-13' }], '2026-12-13'), [{ kg: 82.1, fecha: '2026-12-13' }]), 'el peso dicho a Siri se apunta al abrir la app (el último del día; los imposibles, no)');
check(/pesosDeMarcas\(marcas, fechaMadrid\(\)\)/.test(leer('web/src/ui/widgets-app.js')) && /api\.guardarPeso\(yo\.id, p\.fecha, p\.kg\)/.test(leer('web/src/ui/widgets-app.js')), 'y se guarda como el peso de ese día');

console.log('\nRecetas en el buscador del iPhone');
const extra = leer('web/src/ui/app-extra.js');
const { itemsRecetas, slugReceta } = await import('../web/src/ui/app-extra.js');
check(slugReceta('Pollo al curry con arroz basmati') === 'pollo-al-curry-con-arroz-basmati' && slugReceta('Crema de calabacín (sin lácteos)') === 'crema-de-calabacin-sin-lacteos', 'cada receta, con una dirección sin tildes ni símbolos');
const ir = itemsRecetas([{ titulo: 'Tortilla de patatas' }, { titulo: 'Tortilla de patatas' }, { titulo: '' }, { titulo: 'Lentejas estofadas', descripcion: 'Con verduras' }]);
check(ir.length === 2 && ir[0].ruta === '#recetas/tortilla-de-patatas' && ir[1].texto === 'Con verduras' && ir[1].claves[0] === 'Recetas', 'las recetas van al buscador (sin repetir ni vacías)');
check(/\[\.\.\.leerLista\(K_BASE\), \.\.\.leerLista\(K_RECETAS\)(, \.\.\.leerLista\(K_[A-Z]+\))*\]/.test(extra), 'el índice junta las pantallas y protocolos con las recetas (rehacerlo no borra lo otro)');
// (segunda tanda, 14/12/2026) también dentro de Comidas (quien lleva la nutrición): sus enlaces ya abren Comidas → Recetario
check(/!esCoach && \(enComidas \|\| !alAnadir\) && recetas\.length/.test(leer('web/src/ui/RecetarioEquipo.jsx')), 'se indexan al abrir el recetario (en su pestaña o dentro de Comidas; nunca para el coach ni al elegir una para el menú)');
check(/pedirBusqueda\('recetas', receta\[1\]\.replace\(\/-\/g, ' '\)\)/.test(leer('web/src/ui/widgets-app.js')), 'al tocar una en el buscador del iPhone, se abre Recetas con ella buscada');

console.log('\nAjustes: lo que hace tu iPhone');
const aj = leer('web/src/ui/Ajustes.jsx');
const hoja = leer('web/src/ui/HojaIAiPhone.jsx');
check(/enIphone && <FilaIos icono="estrella" titulo="Lo que hace tu iPhone"/.test(aj) && /perezoso\(\(\) => import\('\.\/HojaIAiPhone\.jsx'\)/.test(aj), 'en Ajustes, solo en la app de iPhone, «Lo que hace tu iPhone» (en su trozo)');
check(/Todo se queda en tu móvil: no se envía nada/.test(hoja) && /Activa Apple Intelligence en Ajustes del iPhone/.test(hoja) && /Necesita iOS 27/.test(hoja), 'dice qué se hace en el móvil y qué falta si algo no está (Apple Intelligence, iOS 27)');
// (segunda tanda) más «Busca una receta», solo con la app que ya la trae
check((hoja.match(/en FBE Equipo'/g) || []).length === 8 && /conRecetas \? \['Busca una receta en FBE Equipo'\] : \[\]/.test(hoja) && /conTercera \? \['Qué ceno hoy en FBE Equipo', 'Pregunta a FBE Equipo'\] : \[\]/.test(hoja) && /Siri no dice tu peso en voz alta/.test(hoja), 'y las órdenes de Siri (seis, «Busca una receta» y, en la tercera tanda, «¿Qué ceno?» y «Pregunta», con la app que las trae), con su aviso del peso');
check(/hayImagen\('ia-siri'\)/.test(hoja) && /'ia-en-tu-iphone' : 'ia-apagado'/.test(hoja), 'sus ilustraciones solo salen cuando existan');

console.log('\nLas 7 ilustraciones');
const man = JSON.parse(leer('web/src/datos/imagenes-trozos.json'));
const arranqueImg = JSON.parse(leer('web/src/datos/imagenes.json'));
const rutasUso = ['web/src/ui/HojaIAiPhone.jsx', 'web/src/ui/coach/IACoach.jsx', 'web/src/ui/atleta/DictarSerie.jsx', 'web/src/ui/atleta/Productos.jsx'];
const usos = rutasUso.map(leer).join('\n');
const IDS_IA = ['ia-en-tu-iphone', 'ia-dictar-serie', 'ia-foto-plato', 'ia-voz-texto', 'ia-resumen-semana', 'ia-siri', 'ia-apagado'];
for (const id of IDS_IA) {
  const x = man[id];
  check(!!x && Object.keys(x.archivos).join() === '240,480,720' && /^#[0-9a-f]{6}$/.test(x.color || '') && (usos.includes(`'${id}'`) || usos.includes(`"${id}"`)), `${id}: en tres tamaños, con su color y en su sitio`);
}
check(IDS_IA.every((id) => !(id in arranqueImg)) && rutasUso.every((r) => /import LISTA_TROZOS from '(\.\.\/)+datos\/imagenes-trozos\.json'/.test(leer(r)) && /anadirImagenes\(LISTA_TROZOS\)/.test(leer(r))),
  'su lista viaja con las pantallas que las usan (datos/imagenes-trozos.json), no con el arranque');
check(/fbe-dictar-serie-visto/.test(leer('web/src/ui/atleta/DictarSerie.jsx')) && /Dicta tu serie/.test(leer('web/src/ui/atleta/DictarSerie.jsx')), 'la primera vez que se dicta, cómo decirlo (con su ilustración); luego, directo');

console.log('\nLa política 2026-12.56');
const legalTxt = leer('web/src/legal.js');
check(/VERSION_LEGAL = '2026-12\.(5[6789]|[6-9]\d)'/.test(leer('web/src/legal-version.js')) && /pasar a texto y resumir las notas de voz que recibes \(con el reconocimiento de voz de Apple y con Apple Intelligence, en el propio iPhone; el texto y el resumen se guardan solo en tu móvil\)/.test(legalTxt), 'la política cuenta lo de la voz, en el propio iPhone');
check(/Si tu coach usa la app de iPhone, puede resumir en su móvil/.test(legalTxt) && /Siri no lo dice en voz alta/.test(legalTxt) && /las recetas del equipo( y las guías, las fichas de técnica y las palabras del glosario de Aprende)?\)/.test(legalTxt), 'y el resumen del coach, Siri y las recetas en el buscador');
check(/'La inteligencia de tu iPhone'/.test(leer('web/src/logica/privacidad-novedades.js')), 'con su novedad en el aviso');

console.log('\nEl puente nativo (IA.swift)');
const swift = leer('nativa/ios/App/App/IA.swift');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const proyecto = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
const plist = leer('nativa/ios/App/App/Info.plist');
check(/requiresOnDeviceRecognition = true/.test(swift) && (swift.match(/requiresOnDeviceRecognition = true/g) || []).length === 2 && /supportsOnDeviceRecognition/.test(swift), 'la voz se reconoce siempre en el propio iPhone (dictar y pasar a texto): si no sabe sin internet, no se ofrece');
check(/LanguageModelSession\(instructions: instrucciones\)/.test(swift) && /temperature: 0\.2/.test(swift), 'el modelo de Apple Intelligence recibe las instrucciones de la web (se afinan sin otra versión de la tienda)');
check(/#if compiler\(>=6\.4\) && canImport\(FoundationModels\)/.test(swift) && /Attachment\(imagen\)/.test(swift) && /iOS 27\.0/.test(swift), 'la foto, solo con el SDK de iOS 27 y en iOS 27 (con Xcode 26 ese trozo no se compila)');
check(/notifyOthersOnDeactivation/.test(swift) && /antes = \(sesion\.category/.test(swift), 'al acabar de escuchar, el audio vuelve a como estaba y la música de otras apps recupera su volumen');
for (const m of ['iaEstado', 'iaResponder', 'iaImagen', 'vozPermiso', 'vozEscuchar', 'vozParar', 'vozTranscribir']) check(plugin.includes(`CAPPluginMethod(name: "${m}"`) && plugin.includes(`@objc func ${m}(`), `FbeApp.${m}`);
check(/notifyListeners\("vozParcial"/.test(plugin), 'lo que va oyendo llega a la web («vozParcial»)');
check(/IA\.swift in Sources \*\/ = \{isa = PBXBuildFile/.test(proyecto) && /path = IA\.swift;/.test(proyecto) && (proyecto.match(/\/\* IA\.swift in Sources \*\//g) || []).length === 2, 'IA.swift está en el proyecto de Xcode (referencia, grupo y compilación)');
check(/NSSpeechRecognitionUsageDescription<\/key>\s*<string>[^<]*propio iPhone[^<]*<\/string>/.test(plist), 'el permiso de reconocimiento de voz explica que se hace en el propio iPhone');
const yml = leer('.github/workflows/ios.yml');
check(/mac: \[macos-15, xcode-27\]/.test(yml), 'la app se compila con Xcode 26 y con Xcode 27');

console.log('\nLa web');
const sesion = leer('web/src/ui/atleta/Sesion.jsx');
const dictarSerie = leer('web/src/ui/atleta/DictarSerie.jsx');
check(/perezoso\(\(\) => import\('\.\/DictarSerie\.jsx'\)/.test(sesion) && /<DictarSerie numero=\{activa\}/.test(sesion), '«Dictar la serie» va en su trozo y rellena la serie que toca');
check(!/guardar\(/.test(sesion.slice(sesion.indexOf('<DictarSerie'), sesion.indexOf('<DictarSerie') + 900)), 'no marca la serie sola: solo la rellena');
check(/estado\.voz === 'no'/.test(dictarSerie) && /return null/.test(dictarSerie), 'sin dictado posible, el botón no sale');
check(/pideModelo/.test(dictarSerie) && /juntarSerie/.test(dictarSerie), 'el modelo solo se usa si hace falta, y con sus cifras comprobadas');
const dictar = leer('web/src/ui/Dictar.jsx');
check(/enElIphone/.test(dictar) && /ia-iphone\.js/.test(dictar), '«Dictar» (notas y respuestas) usa en la app el dictado del propio iPhone');
const voz = leer('web/src/ui/chat/NotaVoz.jsx');
check(/sesionAudio\('playback'\)/.test(voz) && (voz.match(/sesionAudio\('auto'\)/g) || []).length >= 3, 'las notas de voz suenan con el iPhone en silencio y, al pararse, todo vuelve a lo de siempre');
check(/if \(mio \|\| !pluginNativo\('FbeApp'\)\?\.vozTranscribir\) return reproductor/.test(voz) && /TextoVoz/.test(voz), '«Pasar a texto» solo en las recibidas y solo en la app de iPhone');
const textoVoz = leer('web/src/ui/chat/TextoVoz.jsx') + leer('web/src/ui/chat/voz-textos.js');   // (audios, 21/12/2026: lo que se guarda, en voz-textos.js)
check(/fbe-transcripciones/.test(textoVoz) && /const MAX = 300/.test(textoVoz), 'el texto se guarda en el propio móvil (hasta 300 notas), no en la base');
const ia = leer('web/src/datos/ia-iphone.js');
check(/'audio\/mp4': 'm4a'/.test(ia) && !/webm/.test(ia), 'solo se intenta con los audios que el iPhone sabe leer (no los .webm de Chrome)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
