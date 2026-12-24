// La IA del iPhone, tercera tanda (14/12/2026): contestar con tus frases, importar una rutina, el check-in hablando, la nota
// en limpio, preguntar a las guías y el pulido (hablar, Siri, «¿Qué ceno?» desde Hoy y las recetas con una foto).
//   node test/ia-iphone-3.test.mjs
import { readFileSync } from 'node:fs';
import { leerNumeros, soloLoDicho, puntos, cifrasDe } from '../web/src/logica/ia-texto.js';
import { candidatasRespuesta, textoParaElegir, leerElegidasRespuesta, INSTRUCCIONES_RESPUESTAS } from '../web/src/logica/ia-respuestas.js';
import { mensajeSinContestar } from '../web/src/logica/mensajes.js';
import { notaEnLimpio, merecePulir, INSTRUCCIONES_NOTA } from '../web/src/logica/ia-nota.js';
import { pareceDeGuias, parrafosDeGuias, candidatosGuias, leerParrafoElegido, textoParaGuias } from '../web/src/logica/ia-guias.js';
import { leerCheckinHablado, suenoDicho, pesoDicho, instruccionesCheckin } from '../web/src/logica/ia-checkin.js';
import { leerRutina, conBiblioteca, leerPauta, reconocer, textoPauta, pautaParaGuardar, leerEjercicioElegido } from '../web/src/logica/importar-rutina.js';
import { preguntaDeEnlace } from '../web/src/ui/buscar-pedido.js';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Lo común');
check(igual(leerNumeros('2, 5 y 2 otra vez; 9', 6), [2, 5]) && igual(leerNumeros('0', 6), []) && igual(leerNumeros('Ninguna', 6), []), 'los números del modelo: en orden, sin repetir y dentro de la lista (0 o nada: ninguno)');
check(soloLoDicho('Me ha costado la sentadilla.', 'eh pues me ha costado bastante la sentadilla') && !soloLoDicho('Me ha costado la sentadilla con 100 kg.', 'me ha costado la sentadilla') && !soloLoDicho('Deberías descansar más y dormir ocho horas.', 'me ha costado la sentadilla'),
  'lo que devuelve el modelo solo vale con palabras y cifras de lo que se le dio');
check(igual(cifrasDe('82,5 kg y 3x8'), ['82.5', '3', '8']) && puntos('¿cómo respiro en la sentadilla?', 'Respira hondo antes de bajar en la sentadilla') >= 2.5, 'las cifras (coma o punto) y las palabras en común (por su raíz)');

console.log('\nContestar con tus frases (coach)');
const R = Array.from({ length: 30 }, (_, i) => ({ id: `r${i}`, titulo: `Respuesta ${i}`, texto: `Texto ${i}` }));
R[25] = { id: 'rod', titulo: 'Dolor de rodilla', texto: 'Hola {nombre}, si te molesta la rodilla baja la carga y cuéntame.' };
const cands = candidatasRespuesta(R, 'Me duele la rodilla al bajar en la sentadilla');
check(cands.length === 20 && cands.some((r) => r.id === 'rod') && candidatasRespuesta(R.slice(0, 5), 'x').length === 5, 'al modelo, como mucho 20 de sus respuestas: primero las que comparten palabras con el mensaje');
check(/1\. Respuesta 0: Texto 0/.test(textoParaElegir('Hola', R.slice(0, 3))) && /Mensaje del atleta: «Hola»/.test(textoParaElegir('Hola', R.slice(0, 3))), 'el modelo ve el mensaje y la lista numerada (título y principio de cada una)');
check(igual(leerElegidasRespuesta('3, 1', R.slice(0, 5)).map((r) => r.id), ['r2', 'r0']) && !leerElegidasRespuesta('0', R.slice(0, 5)).length, 'de lo que contesta, sus respuestas (y ninguna si contesta 0)');
check(/Contesta solo con sus números/.test(INSTRUCCIONES_RESPUESTAS) && /como\s+mucho 3/.test(INSTRUCCIONES_RESPUESTAS), 'las instrucciones: solo números, como mucho tres');
check(mensajeSinContestar([{ autor: 'coach', texto: 'Hola' }, { autor: 'atleta', texto: '¿Subo peso en el press?' }]) === '¿Subo peso en el press?'
  && mensajeSinContestar([{ autor: 'atleta', texto: 'Hola' }, { autor: 'coach', texto: 'Dime' }]) === null && mensajeSinContestar([{ autor: 'atleta', texto: '¿Subo?' }, { autor: 'coach', texto: 'Buenos días', programado: true }]) === '¿Subo?' && mensajeSinContestar([{ autor: 'atleta', texto: 'x', eliminado_en: '2026' }]) === null,
  'solo sale si lo último es del atleta (y no eliminado)');
const chat = leer('web/src/ui/Chat.jsx'), hilo = leer('web/src/ui/Hilo.jsx'), tf = leer('web/src/ui/TusFrasesIA.jsx');
check(/perezoso\(\(\) => import\('\.\/TusFrasesIA\.jsx'\)/.test(chat) && /yo === 'coach' && pluginNativo\('FbeApp'\)\?\.iaResponder \? mensajeSinContestar\(vista\)/.test(chat) && /sinContestar && !texto && !editando && !adjuntos\.length/.test(chat),
  'en el chat: solo el coach, en la app de iPhone, con el cuadro vacío y algo del atleta sin contestar (en su propio trozo)');
check(/perezoso\(\(\) => import\('\.\/TusFrasesIA\.jsx'\)/.test(hilo) && /mensajeSinContestar\(lista\)/.test(hilo), 'y en los comentarios de una sesión o un vídeo');
check(/modelo !== 'si' \|\| !mensaje\) return null/.test(tf) && /rellenarHuecos\(t, datos\)/.test(tf) && /alElegir\(t\)/.test(tf) && !/enviar/i.test(tf.replace(/\/\/.*$/gm, '')), 'el texto es el suyo con sus huecos rellenos y va al cuadro: no se envía solo');

console.log('\nLa nota de la sesión, en limpio');
const dicha = 'eh pues hoy bien, bueno, la sentadilla me ha costado un poco al final, o sea las dos últimas series, y no me ha dolido la rodilla';
check(merecePulir(dicha) && !merecePulir('Bien'), 'solo con una nota con algo dentro');
check(notaEnLimpio('Hoy bien. La sentadilla me ha costado un poco al final, las dos últimas series, y no me ha dolido la rodilla.', dicha) === 'Hoy bien. La sentadilla me ha costado un poco al final, las dos últimas series, y no me ha dolido la rodilla.', 'sin muletillas y con su puntuación, se ofrece');
check(notaEnLimpio('Hoy bien. La sentadilla me ha costado un poco al final y me ha dolido la rodilla.', dicha) === null, 'si se pierde un «no», se queda la suya');
check(notaEnLimpio('Hoy bien con 120 kg en la sentadilla, y no me ha dolido la rodilla.', dicha) === null && notaEnLimpio('Gran sesión: sigue así y descansa bien esta noche, no te dolerá la rodilla.', dicha) === null, 'si añade cifras o palabras que no dijo, tampoco');
check(notaEnLimpio('Hoy bien.', dicha) === null, 'ni si quita lo que cuenta');
check(/No añadas nada que no diga/.test(INSTRUCCIONES_NOTA) && /no des consejos/.test(INSTRUCCIONES_NOTA), 'las instrucciones: no añadir nada, no aconsejar');
const ses = leer('web/src/ui/atleta/Sesion.jsx');
check(/setDictada\(true\)/.test(ses) && /dictada && pluginNativo\('FbeApp'\)\?\.iaResponder && <NotaEnLimpio texto=\{nota\} alUsar=\{setNota\} \/>/.test(ses), 'sale tras dictar la nota, en la app de iPhone; «Usar esta» la pone en el cuadro');

console.log('\nPregunta a las guías');
check(pareceDeGuias('¿Cómo respiro en la sentadilla?') && pareceDeGuias('cuanto descanso entre series') && !pareceDeGuias('¿Cuánto hice en sentadilla en octubre?') && !pareceDeGuias('sentadilla') && !pareceDeGuias('¿cuál es mi récord en press banca?'),
  'las preguntas para las guías («¿cómo…?», «¿cuánto descanso…?»), no las de su historial');
const GUIAS = [{ id: 'g1', clave: 'rutinas', titulo: 'Cómo se monta una rutina', contenido: { secciones: [{ titulo: 'Descansos', bloques: [{ t: 'p', x: 'Entre series de los básicos, **descansa de 2 a 3 minutos**; en los accesorios, de 60 a 90 segundos.' }] }, { titulo: 'Otra', bloques: [{ t: 'p', x: 'Un párrafo que no tiene nada que ver con lo que se pregunta aquí.' }] }] } }];
const FICHAS = [{ id: 'f1', guia_id: 'g1', nombre: 'Sentadilla trasera', ficha: { descripcion: 'La sentadilla trasera es el básico de pierna con la barra en la espalda.', pasos: ['Coge aire y aguántalo antes de bajar.', 'Baja controlando hasta la profundidad que domines.'] } }];
const ps = parrafosDeGuias(GUIAS, FICHAS);
check(ps.length === 4 && ps[0].texto.startsWith('Entre series de los básicos, descansa de 2 a 3 minutos') && ps.some((p) => p.tipo === 'ficha' && p.apartado === 'Cómo' && p.texto.includes('\n')), 'los párrafos: los de cada sección (sin las marcas de negrita) y cada parte de las fichas, enteros');
const cg = candidatosGuias(ps, '¿cómo respiro en la sentadilla?');
check(cg[0]?.tipo === 'ficha' && !cg.some((p) => p.apartado === 'Otra'), 'al modelo, solo los que comparten palabras con la pregunta (los del ejercicio primero)');
check(leerParrafoElegido('2', cg) === cg[1] && leerParrafoElegido('0', cg) === null && /Pregunta: «x»/.test(textoParaGuias('x', cg)), 'el modelo elige un número; lo que se enseña es el párrafo tal cual');
const bus = leer('web/src/ui/atleta/BuscadorTodo.jsx');
check(/const aGuias = modelo === 'si' && hay\('aprende'\) && pareceDeGuias\(texto\);\s+let consulta = aGuias \? null : local/.test(bus) && /const conGuias = !consulta && aGuias;/.test(bus) && /g\.publicada && !\(suyo && GUIAS_CON_COACH\.includes\(g\.clave\)\)/.test(bus), 'en «Buscar en la app», solo las guías publicadas que puede leer (sin las de la asesoría con coach, si va por su cuenta)');
check(/Tu iPhone ha elegido el párrafo; el texto es el de la guía, tal cual\./.test(bus) && /<LectorGuia clave=\{leyendo\.guia\.clave\} seccionInicial=\{leyendo\.seccion\} \/>/.test(bus) && /<HojaFichaGuia ficha=\{leyendo\.ficha\}/.test(bus), 'con el enlace a la guía (en su sección) o a la ficha');

console.log('\nEl check-in, hablando');
const dichoCk = 'Esta semana he dormido unas seis horas y media, bastante cansado la verdad, me peso 82,4. Con hambre por las tardes y el martes me dolió un poco el hombro en el press';
check(suenoDicho(dichoCk) === '6-7' && suenoDicho('duermo 8 horas') === '7-8' && suenoDicho('voy 8 horas al gimnasio') === null, 'las horas de sueño, solo si habla de dormir (con su tramo)');
check(pesoDicho(dichoCk) === 82.4 && pesoDicho('peso ochenta y dos con cuatro') === 82.4 && pesoDicho('peso 900') === null, 'el peso, solo si lo dice (y posible)');
const lc = leerCheckinHablado('energia: 2\nmotivacion: 4\nsaciedad: 2\nnotas: El martes me dolió un poco el hombro en el press.', dichoCk);
check(lc.f.energia === 2 && lc.f.saciedad === 2 && lc.f.motivacion == null && lc.f.horas_sueno === '6-7' && lc.peso === 82.4 && lc.f.notas === 'El martes me dolió un poco el hombro en el press.',
  'cada escala solo si ha hablado de ella (la motivación, que no dijo, no se pone)');
check(leerCheckinHablado('energia: 9\nnotas: Deberías bajar el volumen.', dichoCk).f.energia == null && leerCheckinHablado('notas: Deberías bajar el volumen esta semana.', dichoCk).f.notas == null, 'ni números fuera de la escala ni notas que no dijo');
check(leerCheckinHablado('saciedad: 2', dichoCk, { campos: ['energia'] }).f.saciedad == null && leerCheckinHablado('', dichoCk, { conPeso: false, conSueno: false }).rellenas.length === 0, 'solo las preguntas que tiene su check-in');
check(/energia \(su energía\): un número del 1 al 5: 1 Exhausto/.test(instruccionesCheckin(['energia'])) && !/saciedad/.test(instruccionesCheckin(['energia'])), 'las instrucciones, con las frases de cada escala');
const ck = leer('web/src/ui/atleta/Checkin.jsx'), ckh = leer('web/src/ui/atleta/CheckinHablado.jsx');
check(/!yaEnviado && paso === 0 && pluginNativo\('FbeApp'\)\?\.iaResponder/.test(ck) && /ir\(total\)/.test(ck.slice(ck.indexOf('<CheckinHablado'))) && /Has hablado de una molestia: márcala en su pregunta/.test(ck),
  'en la app de iPhone, al empezar; lleva al repaso (nada se envía solo) y avisa si habló de una molestia');
check(/pausa: 3/.test(ckh) && /Seguir hablando/.test(ckh) && /marcasDeTexto\(dicho\)/.test(ckh), 'se puede hablar en varias veces; las molestias, con el mismo lector que el coach');

console.log('\nImportar una rutina (coach)');
const BIB = [{ id: 'pb', nombre: 'Press banca' }, { id: 'rb', nombre: 'Remo con barra' }, { id: 'pm', nombre: 'Press militar sentado con mancuernas' }, { id: 'ht', nombre: 'Hip thrust' }, { id: 'pmr', nombre: 'Peso muerto rumano con barra RDL' }, { id: 'pmc', nombre: 'Peso muerto convencional' }];
const rut = conBiblioteca(leerRutina('Día 1 - Torso\nPress banca 4x6-8 RIR 2 descanso 3 min\nRemo con barra 4 x 8-10 @RPE 8 2\'\nPress militar sentado con mancuernas: 3 series de 10 a 12, descanso 90s\nDía 2 – Pierna\nHip thrust 4x10 tempo 2011\nPeso muerto 3x5\nNotas: calentar bien'), BIB);
check(rut.sesiones.length === 2 && rut.sesiones[0].nombre === 'Día 1 - Torso' && rut.sesiones[1].nombre === 'Día 2 – Pierna' && igual(rut.sinLeer, ['Notas: calentar bien']), 'las sesiones por sus cabeceras; lo que no entiende, aparte');
const [pb, rb, pm] = rut.sesiones[0].ejercicios;
check(pb.ejercicio_id === 'pb' && pb.series === 4 && pb.reps_min === 6 && pb.reps_max === 8 && pb.rir_objetivo === 2 && pb.descanso_seg === 180, '«Press banca 4x6-8 RIR 2 descanso 3 min»');
check(rb.ejercicio_id === 'rb' && rb.rpe_objetivo === 8 && rb.descanso_seg === 120 && pm.ejercicio_id === 'pm' && pm.series === 3 && pm.reps_min === 10 && pm.reps_max === 12 && pm.descanso_seg === 90, '«@RPE 8 2\'», «3 series de 10 a 12, descanso 90s»');
const [ht, pmu] = rut.sesiones[1].ejercicios;
check(ht.tempo === '2011' && ht.ejercicio_id === 'ht' && pmu.ejercicio_id === null && pmu.sugeridos[0]?.id === 'pmc', 'el tempo; y «Peso muerto», con dos parecidos, queda sin reconocer (para elegir, con los parecidos)');
check(reconocer('bench press', [{ id: 'pb', nombre: 'Press banca' }])?.id === 'pb' && reconocer('Sentadilla', BIB) === null, 'los nombres de fuera («bench press»); nada se adivina');
check(igual(leerRutina('Sentadilla trasera\n4x6\nLunes\nPeso muerto 3 x 5').sesiones.map((s) => s.ejercicios.map((x) => x.nombre)), [['Sentadilla trasera'], ['Peso muerto']]), 'el nombre en una línea y la pauta en la siguiente (tablas leídas de una foto)');
check(textoPauta(pb) === '4 × 6–8 · RIR 2 · 3 min' && igual(pautaParaGuardar(rb), { ejercicio_id: 'rb', series: 4, reps_min: 8, reps_max: 10, rpe_objetivo: 8, descanso_seg: 120, rir_objetivo: null }), 'lo que se guarda: solo lo dicho (con RPE, sin el RIR de serie)');
check(leerPauta('Curl 3×12–15 rest 1 min').reps_max === 15 && leerPauta('Curl 3x12').resto === 'Curl', 'con «×» y «–» también');
check(leerEjercicioElegido('2', [{ id: 'a' }, { id: 'b' }])?.id === 'b' && leerEjercicioElegido('0', [{ id: 'a' }]) === null, 'el modelo solo elige entre los parecidos');
const imp = leer('web/src/ui/coach/ImportarRutina.jsx'), ficha = leer('web/src/ui/coach/Ficha.jsx');
check(/origen === 'importar' && !importada && <ImportarRutina alListo=\{setImportada\} \/>/.test(ficha) && /ponerSesiones\(\{ api, backend \}, b\.id, importada\)/.test(ficha) && /sesionesPorSemana: importada\.length/.test(ficha), '«Importar» en «Nuevo bloque»: el bloque, en borrador, con las sesiones revisadas');
check(/Elegido por tu iPhone entre los parecidos: compruébalo\./.test(imp) && /Sin reconocer: elige uno/.test(imp) && /filter\(\(x\) => x\.ejercicio_id\)/.test(imp), 'lo elegido por el iPhone, marcado; lo que queda sin elegir no se añade');
check(/P\?\.leerEtiqueta/.test(imp) && /P\.leerTextoFoto\(\{ base64/.test(imp), 'de una hoja (el escáner de la app) o de una captura (el lector de texto del iPhone)');

console.log('\nEl pulido: hablar, Siri, «¿Qué ceno?» desde Hoy y las recetas con una foto');
check(/<Dictar etiqueta="Hablar" clase="bus-dictar"/.test(bus) && /<Dictar etiqueta="Hablar" clase="qc-dictar"/.test(leer('web/src/ui/atleta/QueCeno.jsx')), 'preguntar hablando en el buscador y en «¿Qué ceno?»');
check(preguntaDeEnlace('fbeequipo://ir/buscar?q=%C2%BFcu%C3%A1nto%20hice%20en%20sentadilla%3F') === '¿cuánto hice en sentadilla?' && preguntaDeEnlace('fbeequipo://ir/buscar?q=%3Cscript%3E') === 'script' && preguntaDeEnlace('fbeequipo://ir/hoy') === null,
  'la pregunta que llega de Siri, limpia');
check(pantallaDeEnlace('fbeequipo://ir/que-ceno') === null && /fbeequipo:\\\/\\\/ir\\\/que-ceno/.test(leer('web/src/ui/widgets-app.js')) && /pedirBusquedaApp\(q\)/.test(leer('web/src/ui/widgets-app.js')), 'los enlaces de Siri: «¿Qué ceno?» y la pregunta');
const atl = leer('web/src/ui/atleta/AtletaApp.jsx');
check(/if \(!esApp\(\)\) return undefined;/.test(atl) && /<BuscadorTodo key=\{buscando\?\.q \|\| "buscar"\} pregunta=\{buscando\?\.q \|\| null\}/.test(atl), 'la pregunta abre «Buscar en la app» y se pregunta sola (solo en la app)');
const atajos = leer('nativa/ios/App/App/Atajos.swift');
check((atajos.match(/AppShortcut\(intent:/g) || []).length === 10 && /AppShortcut\(intent: QueCenoHoy\(\)/.test(atajos) && /"Qué ceno hoy en \\\(\.applicationName\)"/.test(atajos) && /AppShortcut\(intent: PreguntarAFBE\(\)/.test(atajos) && /requestValueDialog: IntentDialog\("¿Qué quieres saber\?"\)/.test(atajos),
  'Siri: «¿Qué ceno hoy en FBE Equipo?» y «Pregunta a FBE Equipo» (diez órdenes, el límite de Apple)');
check(/fbeequipo:\/\/ir\/que-ceno/.test(atajos) && /fbeequipo:\/\/ir\/buscar\?q=/.test(atajos) && /static var openAppWhenRun: Bool = true/.test(atajos), 'las dos abren la app: la respuesta sale de la app, no de Siri');
const dh = leer('web/src/ui/atleta/DialesHojas.jsx'), rce = leer('web/src/ui/RecetarioEquipo.jsx'), qcp = leer('web/src/ui/que-ceno-pedido.js');
check(/m\.quedan > 0 && \(/.test(dh) && /pedirQueCeno\(\{ enComidas: true \}\)/.test(dh) && /useState\(\(\) => pideQueCeno && tomarQueCeno\(\)\)/.test(rce) && /Date\.now\(\) - t < 20000/.test(qcp), '«¿Qué ceno?» desde la comida de Hoy (si le quedan kcal): abre el recetario con la hoja (si lo pide en ese momento)');
check(/const conFoto = !esCoach && !!pluginNativo\('FbeApp'\)\?\.recetasDeFoto/.test(rce) && /Parecidas a tu foto/.test(rce) && /sin enviarla a ningún sitio/.test(rce), 'las recetas con una foto, en el recetario (solo en la app que lo trae)');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift'), recetas = leer('nativa/ios/App/App/Recetas.swift'), iaSwift = leer('nativa/ios/App/App/IA.swift');
check(/CAPPluginMethod\(name: "recetasDeFoto"/.test(plugin) && /CAPPluginMethod\(name: "leerTextoFoto"/.test(plugin) && /VNClassifyImageRequest\(\)/.test(recetas) && /ComidaNativa\.lineas\(de: img\)/.test(plugin), 'en el iPhone: Vision reconoce la foto (sin Apple Intelligence) y lee el texto de una captura');
check(/pausa: Double = 1\.6/.test(iaSwift) && /callarEn\(max\(1\.2, min\(pausa, 4\)\)\)/.test(iaSwift) && /pausa: call\.getDouble\("pausa"\) \?\? 1\.6/.test(plugin), 'el check-in hablado deja pausas más largas (en la app que lo trae; si no, se sigue hablando en varias veces)');

console.log('\n«Lo que hace tu iPhone» y la compilación');
const hojaIA = leer('web/src/ui/HojaIAiPhone.jsx');
check(['El check-in, hablando', 'Tu nota, en limpio', 'Pregunta a las guías', 'Contestar con tus frases', 'Importar una rutina'].every((t) => hojaIA.includes(`'${t}'`)) && /ilu && hayImagen\(ilu\) && <Imagen/.test(hojaIA), '«Lo que hace tu iPhone» cuenta lo nuevo (sus ilustraciones, cuando existan)');
for (const f of ['web/src/logica/ia-texto.js', 'web/src/logica/ia-respuestas.js', 'web/src/logica/ia-nota.js', 'web/src/logica/ia-guias.js', 'web/src/logica/ia-checkin.js', 'web/src/logica/importar-rutina.js', 'web/src/ui/buscar-pedido.js']) {
  check(!/[^\x00-\x7F]/.test([...leer(f).matchAll(/\/(?:\\.|[^\/\n])+\/[gimsuy]*/g)].filter((m) => !m[0].startsWith('//') && !m[0].startsWith('/ ')).map((m) => m[0]).join('')), `${f.split('/').pop()}: sin caracteres raros en las expresiones regulares`);
}

const trozos = JSON.parse(leer('web/src/datos/imagenes-trozos.json'));
const IDS3 = ['ia-checkin-voz', 'ia-nota-limpia', 'ia-guias', 'ia-frases-coach', 'ia-importar-rutina'];
check(IDS3.every((id) => trozos[id]?.proporcion?.join() === '1,1' && ['240', '480', '720'].every((w) => readFileSync(new URL(`../web/${trozos[id].archivos[w]}`, import.meta.url)).length > 500) && /^#[0-9a-f]{6}$/.test(trozos[id].color)),
  'las 5 ilustraciones nuevas, en tres tamaños y en la lista que viaja con sus pantallas (no con el arranque)');
check(IDS3.every((id) => hojaIA.includes(`'${id}')}`)) && /hayImagen\('ia-guias'\) && <Imagen id="ia-guias"/.test(bus), 'en sus filas de «Lo que hace tu iPhone» y, la de las guías, en la respuesta');

console.log('\nLa política 2026-12.58');
const legalTxt = leer('web/src/legal.js');
check(/VERSION_LEGAL = '2026-12\.(5[89]|[6-9]\d)'/.test(leer('web/src/legal-version.js')) && /contestar el check-in hablando \(lo que dices no se guarda: solo rellena las respuestas, que repasas antes de enviarlas\)/.test(legalTxt) && /las que encajan con lo que le escribes; no sale de su móvil\./.test(legalTxt),
  'la política cuenta lo nuevo: el check-in hablando, la nota, las guías, las recetas con una foto y las respuestas del coach');
const PN = await import('../web/src/logica/privacidad-novedades.js');
check(PN.NOVEDADES_PRIVACIDAD[28][3] === '2026-12.58' && PN.NOVEDADES_PRIVACIDAD[28][2].length <= 260 && PN.novedadesDesde('2026-12.57', '2026-12.58').length === 1, 'con su novedad en el aviso, corta');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
