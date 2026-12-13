// La IA del iPhone (13/12/2026): dictar la serie, pasar notas de voz a texto, el puente nativo (IA.swift) y que las notas
// de voz suenen con el iPhone en silencio.
//   node test/ia-iphone.test.mjs
import { readFileSync } from 'node:fs';
import { leerSerie, numerosEnCifras, cifrasDichas, leerRespuestaSerie, juntarSerie, instruccionesSerie, algoEntendido } from '../web/src/logica/ia-serie.js';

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
const textoVoz = leer('web/src/ui/chat/TextoVoz.jsx');
check(/fbe-transcripciones/.test(textoVoz) && /const MAX = 300/.test(textoVoz), 'el texto se guarda en el propio móvil (hasta 300 notas), no en la base');
const ia = leer('web/src/datos/ia-iphone.js');
check(/'audio\/mp4': 'm4a'/.test(ia) && !/webm/.test(ia), 'solo se intenta con los audios que el iPhone sabe leer (no los .webm de Chrome)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
