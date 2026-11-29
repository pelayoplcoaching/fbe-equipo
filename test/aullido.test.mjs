// (v0.305) El aullido del lobo en la portada: cuándo toca, su línea de tiempo, los fotogramas y cómo va enchufado
// (la prueba de punta a punta, con la portada de verdad, en test/e2e-aullido.mjs).
import { readFileSync, statSync } from 'node:fs';
import { AULLIDO, debeAullar, planAullido, duracionAullido } from '../web/src/logica/aullido.js';
import { FOTOGRAMAS } from '../web/src/ui/aullido-fotogramas.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const cerca = (a, b) => Math.abs(a - b) < 1e-9;

console.log('Cuándo aúlla');
{
  const base = { guardada: true, t: 1.0 };
  check(debeAullar(base), 'la primera vez del día, con la app guardada en el móvil y a tiempo: aúlla');
  check(!debeAullar({ ...base, corta: true }), 'con la portada corta (ya se abrió hoy, o se viene de un aviso o un enlace), no');
  check(!debeAullar({ ...base, quieto: true }) && !debeAullar({ ...base, ligero: true }), 'con «reducir movimiento» o con el modo ligero (o un móvil lento), no');
  check(!debeAullar({ ...base, oculta: true }), 'con la página sin verse, no');
  check(!debeAullar({ ...base, guardada: false }), 'la primera vez en este móvil (la app aún no está guardada), no');
  check(!debeAullar({ ...base, t: AULLIDO.tarde + 0.01 }) && debeAullar({ ...base, t: AULLIDO.tarde }), `si la app llega tarde (más de ${AULLIDO.tarde} s), no: no se espera más`);
  check(!debeAullar({ ...base, automatico: true }) && debeAullar({ automatico: true, probar: true }), 'en un navegador de pruebas, solo si la prueba lo pide (y entonces aunque no esté guardada)');
  check(!debeAullar({ automatico: true, probar: true, corta: true }), 'pero ni la prueba lo saca en la portada corta');
}

console.log('La línea de tiempo (la de la vista previa aprobada)');
{
  check(AULLIDO.fps === 24 && AULLIDO.sube === 10 && AULLIDO.sostener === 0.55 && AULLIDO.bajaConVoz === 1.72 && AULLIDO.baja.join() === '8,7,6,5,4,3,1,0', 'sube en 10 fotogramas a 24 por segundo, aguanta 0,55 s y baja en 8 hasta el emblema');
  for (const conVoz of [false, true]) {
    const p = planAullido({ conVoz });
    const fotos = p.filter((x) => x[1] === 'f');
    const tiempos = p.map((x) => x[0]);
    const subida = fotos.slice(0, 10).map((x) => x[2]).join();
    const bajar = p.find((x) => x[1] === 'aulla' && x[2] === 0)[0];
    const fin = p[p.length - 1];
    check(tiempos.every((t, i) => i === 0 || t >= tiempos[i - 1]) && subida === '1,2,3,4,5,6,7,8,9,10' && cerca(fotos[0][0], 1 / 24) && cerca(fotos[9][0], 10 / 24),
      `${conVoz ? 'con' : 'sin'} sonido: en orden, del 1 al 10, uno cada 1/24 s`);
    check(fotos.slice(10).map((x) => x[2]).join() === '8,7,6,5,4,3,1,0' && fin[1] === 'fin' && cerca(fin[0], bajar + 8 / 24) && fotos[fotos.length - 1][0] <= fin[0],
      `${conVoz ? 'con' : 'sin'} sonido: baja hasta el 0 (el propio LOBO_D) y solo entonces la portada se puede ir`);
    const ondas = p.find((x) => x[1] === 'ondas')[0], aulla = p.find((x) => x[1] === 'aulla' && x[2] === 1)[0];
    check(cerca(ondas, 10 / 24) && cerca(aulla, 9 / 24), `${conVoz ? 'con' : 'sin'} sonido: se eleva y le brillan los ojos un fotograma antes de llegar arriba, y entonces salen las ondas`);
  }
  check(cerca(duracionAullido(false), 10 / 24 + 0.55 + 8 / 24) && duracionAullido(false) < 1.31, `sin sonido dura ${duracionAullido(false).toFixed(2)} s (el segundo y pico que se aprobó)`);
  check(cerca(duracionAullido(true), AULLIDO.voz + 1.72 + 8 / 24) && duracionAullido(true) < 2.4, `con sonido, ${duracionAullido(true).toFixed(2)} s: aguanta arriba mientras dura la voz`);
  check(AULLIDO.voz > 6 / 24 && AULLIDO.voz < 7 / 24, 'la voz arranca entre el fotograma 6 y el 7, cuando se abre la boca');
}

console.log('Los fotogramas');
{
  const RUTA = /^(M\d+ \d+(l[-\d ]+)?z)+$/;
  const pares = (d) => d.split('M').slice(1).every((t) => (t.match(/-?\d+/g) || []).length % 2 === 0);
  const dentro = ([x, y]) => x >= 150 && x <= 1104 && y >= 82 && y <= 1174;
  check(Array.isArray(FOTOGRAMAS) && FOTOGRAMAS.length === AULLIDO.sube, `${FOTOGRAMAS.length} fotogramas, del 1 al 10 (el 0 es LOBO_D, que no cambia)`);
  check(FOTOGRAMAS.every((f) => [f.d, f.oi, f.od].every((d) => typeof d === 'string' && RUTA.test(d) && pares(d))),
    'cada uno es un trazado compacto (M absoluta, luego l en relativo, z), solo con enteros y por parejas');
  check(FOTOGRAMAS.every((f) => (f.d.match(/M/g) || []).length >= 10 && f.oi.length > 20 && f.od.length > 20), 'con el contorno y las manchas (igual que LOBO_D) y los dos ojos de oro');
  check(FOTOGRAMAS.every((f) => dentro(f.gi) && dentro(f.gd) && f.gi[0] < 627 && f.gd[0] > 627 && Math.abs(f.gi[1] - f.gd[1]) <= 3), 'los brillos de los ojos, dentro del lobo, uno a cada lado y casi a la misma altura');
  const peso = statSync(new URL('../web/src/ui/aullido-fotogramas.js', import.meta.url)).size;
  check(peso < 140000, `pesan ${Math.round(peso / 1024)} KB sin comprimir (van en su propio trozo, no en el arranque)`);
  const fuente = leer('web/src/ui/aullido-fotogramas.js');
  check(!/[^\x00-\x7f]/.test(fuente.split('\n').filter((l) => !l.startsWith('//')).join('\n')), 'los datos, solo con letras sencillas');
}

console.log('El sonido');
{
  const mp3 = readFileSync(new URL('../web/sonidos/aullido.mp3', import.meta.url));
  const cab = mp3.subarray(0, 3).toString('latin1');
  check((cab === 'ID3' || (mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0)) && mp3.length > 20000 && mp3.length < 60000, `un MP3 de ${Math.round(mp3.length / 1024)} KB (hecho por nosotros, sin grabaciones de nadie)`);
  check(leer('scripts/build.mjs').includes("copyFileSync(join(raiz, 'web/sonidos/aullido.mp3'), join(salida, 'sonidos/aullido.mp3'));"), 'la app lo lleva (y queda guardado con lo demás)');
}

console.log('Cómo va enchufado');
{
  const main = leer('web/src/main.jsx'), portada = leer('web/src/ui/portada.js'), ui = leer('web/src/ui/aullido.js');
  const escena = leer('web/src/ui/aullido-escena.js'), voz = leer('web/src/ui/aullido-voz.js');
  const ajustes = leer('web/src/ui/ajustes.js'), pantalla = leer('web/src/ui/Ajustes.jsx'), nov = leer('web/src/novedades.js');
  check(main.includes("import { aullarSiToca } from './ui/aullido.js';") && main.includes('\navanzarPortada(0.45);\n// (v0.305)') && main.includes('\naullarSiToca();\n'), 'empieza en cuanto llega la app, antes de nada más');
  check(portada.includes('rematando.then(esperarAullido).then(() => quitarYa());'), 'la portada espera a que el lobo vuelva a ser el emblema antes de irse');
  check(ui.includes("import('./aullido-escena.js')") && escena.includes("import { FOTOGRAMAS } from './aullido-fotogramas.js';") && !/^import .*aullido-(escena|fotogramas|voz)/m.test(ui + main + portada),
    'la escena y sus fotogramas se piden solo si aúlla (su propio trozo): en el arranque solo va quién decide');
  check(!/^import .*sonido\.js/m.test(ui) && escena.includes("import { prepararVoz, sonar } from './aullido-voz.js';"), 'el sonido, también aparte: el arranque no pesa más');
  check(ui.includes("leer('fbe-probar-aullido')") && ui.includes('const automatico = !!navigator.webdriver;'), 'en las pruebas automáticas, solo si lo piden');
  check(escena.includes("portada.addEventListener('pointerdown', cortar, true);") && escena.includes("apuntar('#fbe-lobo');"), 'un toque lo corta y la portada vuelve a apuntar al lobo de siempre');
  check(escena.includes("enSvg(defs, 'path', { id: 'fbe-aullido', pathLength: '1', d: '' })") && !/getElementById\('fbe-lobo'\)/.test(escena + ui) && !/fbe-lobo[^']*'\)?\.setAttribute/.test(escena),
    'la cabeza va en un trazado suyo: #fbe-lobo no se toca nunca (lo leen la bienvenida, el carné o la escena final)');
  check(ui.includes('LLEGA_S = 1.9') && ui.includes("escena.then((m) => (m ? m.aullar(portada, conVoz) : null))"), 'si la escena no llega a tiempo (la primera vez tras actualizar), ese día no aúlla y la portada no espera');
  check(voz.includes('enSilencio(a)') && voz.includes("c.state !== 'running'"), 'el sonido respeta el horario sin sonidos y solo suena si el navegador deja (en iPhone, sin un toque, no)');
  check(ui.includes('TOPE_MS = 6000') && ui.includes('Promise.race(['), 'la portada nunca espera más de 6 s, pase lo que pase');
  check(ajustes.includes('  aullido: false,\n') && ajustes.includes('a.aullido = a.aullido === true;'), '«Aullido al abrir», apagado de serie');
  check(pantalla.includes('{(!esIOS() || esApp()) && <Interruptor id="aj-aullido"') && pantalla.includes("if (v) { prepararAudio(); import('./aullido-voz.js').then((m) => m.sonarAullido())"), 'el interruptor no sale en Safari del iPhone (allí no puede sonar al abrir), sí en la app, y al encenderlo suena una vez');
  check(nov.includes("'0.305': {") && nov.includes('el lobo de la portada levanta la cabeza y aúlla'), 'y sale en Novedades');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
