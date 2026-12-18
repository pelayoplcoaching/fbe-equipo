// (v0.288 y v0.289) La entrada (belleza 351-500), tanda G: el primer fotograma; el lobo, la noche y la salida. Aquí, lo puro (las imágenes de
// arranque de iOS, la portada tal como va escrita en la página, la barra de carga, el color de la barra del sistema, qué
// app es) y que cada pieza está en su sitio; en el navegador, la parte principal de test/e2e.test.mjs.
//   node test/entrada.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PANTALLAS_IOS, pngLiso } from '../scripts/arranque-ios.mjs';
import { estiloPortada, marcadoPortada, spriteLobo, FONDO_PORTADA } from '../scripts/portada.mjs';
import { LOBO_D } from '../web/src/ui/lobo-trazo.js';
import { mezclaColor, rematarLobo } from '../web/src/ui/portada.js';
import { appDe } from '../web/src/ui/app-movil.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const raiz = (r) => new URL(`../${r}`, import.meta.url);
const leer = (r) => readFileSync(raiz(r), 'utf8');
const veces = (t, x) => t.split(x).length - 1;

console.log('351 · iPhone y iPad instalados: la noche desde el toque');
{
  const claves = PANTALLAS_IOS.map(([w, h, d]) => `${w}x${h}@${d}`);
  check(PANTALLAS_IOS.length >= 19 && new Set(claves).size === claves.length && PANTALLAS_IOS.every(([w, h, d]) => w < h && (d === 2 || d === 3)), `una por pantalla (${PANTALLAS_IOS.length}), en vertical y sin repetir`);
  const pix = new Set(PANTALLAS_IOS.flatMap(([w, h, d, a]) => [`${w * d}x${h * d}`, ...(a ? [`${h * d}x${w * d}`] : [])]));
  check(pix.size === PANTALLAS_IOS.length + PANTALLAS_IOS.filter((x) => x[3]).length, 'ningún tamaño en píxeles pisa a otro (cada una, su archivo)');
  check(PANTALLAS_IOS.filter((x) => x[3]).every(([w]) => w >= 744) && PANTALLAS_IOS.filter((x) => !x[3]).every(([w]) => w < 744), 'las tabletas, también apaisadas');
  const png = pngLiso(1170, 2532, FONDO_PORTADA);
  const firma = png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const trozos = []; for (let i = 8; i < png.length;) { const n = png.readUInt32BE(i); trozos.push([png.toString('ascii', i + 4, i + 8), png.subarray(i + 8, i + 8 + n)]); i += 12 + n; }
  const de = (t) => trozos.find((x) => x[0] === t)?.[1];
  check(firma && trozos.map((x) => x[0]).join(',') === 'IHDR,PLTE,IDAT,IEND' && de('IHDR').readUInt32BE(0) === 1170 && de('IHDR').readUInt32BE(4) === 2532 && de('IHDR')[8] === 8 && de('IHDR')[9] === 3, 'un PNG de verdad, de su tamaño exacto');
  const puntos = inflateSync(de('IDAT'));
  check([...de('PLTE')].join(',') === '30,21,72' && puntos.length === (1 + 1170) * 2532 && puntos.every((b) => b === 0), 'liso, del color de la noche de la portada');
  check(png.length < 6000, `y casi no pesa (${png.length} bytes)`);
  let mal = 0; try { pngLiso(0, 10, '#000000'); } catch { mal++; } try { pngLiso(10, 10, 'morado'); } catch { mal++; }
  check(mal === 2, 'con medidas o color que no valen, no escribe nada');
  const b = leer('scripts/build.mjs');
  check(b.includes('apple-touch-startup-image') && b.includes('pngLiso(an, al, FONDO_PORTADA)') && /soloInstalar = \(f\) => f\.startsWith\('arranque\/'\) \|\| f\.startsWith\('instalar\/'\)/.test(b), 'se hacen al construir, con su enlace en la página, y no se guardan para usar sin conexión');
}

console.log('353 a 357 · Lo que pide el móvil al instalar');
{
  const b = leer('scripts/build.mjs');
  const iconos = ['icono-maskable-512.png', 'lobo-mono-512.png', 'esencial.svg', 'esencial-180.png', 'esencial-192.png', 'esencial-512.png', 'esencial-maskable-512.png',
    'atajo-sesion-192.png', 'atajo-checkin-192.png', 'atajo-mensajes-192.png', 'atajo-revisar-192.png', 'atajo-e-sesion-192.png', 'atajo-e-semana-192.png', 'atajo-e-progreso-192.png'];
  check(iconos.every((n) => existsSync(raiz(`web/iconos/${n}`)) && b.includes(`'${n}'`)), 'cada icono nuevo está en web/iconos/ y se copia');
  const medida = (n) => { const f = readFileSync(raiz(`web/iconos/${n}`)); return `${f.readUInt32BE(16)}x${f.readUInt32BE(20)}`; };
  check(iconos.filter((n) => n.endsWith('.png')).every((n) => medida(n) === `${/-(\d+)\.png$/.exec(n)[1]}x${/-(\d+)\.png$/.exec(n)[1]}`), 'y mide lo que dice su nombre');
  check(['equipo', 'esencial'].every((a) => ['hoy', 'sesion', 'progreso'].every((x) => existsSync(raiz(`web/instalar/${a}-${x}.webp`)))), 'tres capturas por app para la ficha de instalar de Android');
  check(b.includes("'manifest-esencial.webmanifest'") && b.includes("name: 'FBE Esencial', short_name: 'FBE Esencial'") && !/\bid:\s*'/.test(b.slice(b.indexOf('Dos manifiestos'), b.indexOf('// config.js y sw.js'))), 'FBE Esencial, con su manifiesto (y los dos sin id: es la misma app instalada)');
  check(b.includes("'maskable')") && b.includes("'monochrome')") && !b.includes("'any maskable'"), 'el icono con zona segura y el de un color, aparte del normal');
  check(veces(b, "atajo('") === 7 && iconos.filter((n) => n.startsWith('atajo-')).every((n) => veces(b, `'${n}')`) === 1), 'cada atajo, con su dibujo');
  const m = leer('web/src/ui/app-movil.js');
  check(appDe(true) === 'esencial' && appDe(false) === 'equipo' && m.includes("'fbe-app'") && !/nombre|email|atleta\./.test(m.replace(/\/\/.*$/gm, '').replace(/\/\*.*?\*\//g, '')), 'en el móvil solo se apunta qué app es (nada de la cuenta)');
  check(leer('web/src/ui/App.jsx').includes("apuntarApp(appDe(estado.fase === 'atleta' && esPorSuCuenta(estado.atleta)), { recordar: backend.modo !== 'demo' })"), 'se apunta al entrar (en la demo, no)');
}

console.log('361 y 362 · La portada se pinta antes que nada, y cada app con su nombre');
{
  const a = leer('web/arranque.js');
  const sinCom = a.replace(/^\s*\/\/.*$/gm, '');
  check(!/=>|\bconst\b|\blet\b|`|\?\.|\?\?|\bimport\b|\bclass\b/.test(sinCom), 'el archivo de arranque, sin sintaxis moderna (vale en cualquier navegador)');
  check(/l\.media = 'print'/.test(a) && /l\.media = 'all'/.test(a) && a.includes('w.__fbeEstilos = new Promise') && a.includes('w.setTimeout(fin, 10000)'), 'pone los estilos sin frenar el primer pintado, y avisa cuando están');
  check(a.includes("leer('fbe-app')") && a.includes("setAttribute('data-app', 'esencial')") && a.includes("d.title = 'FBE Esencial'") && a.includes("'manifest-esencial.webmanifest'") && a.includes("'esencial-180.png'"), 'y dice qué app es antes de pintar: nombre, pestaña, manifiesto e icono');
  const app = (q, guardada) => (/[?&]demo=esencial(&|$)/.test(q) || /[?&]plan=esencial(&|$)/.test(q) ? 'esencial' : /[?&]demo(=|&|$)/.test(q) ? 'equipo' : guardada);
  check(a.includes('/[?&]demo=esencial(&|$)/') && a.includes('/[?&]plan=esencial(&|$)/') && a.includes('/[?&]demo(=|&|$)/')
    && app('?demo=esencial', 'equipo') === 'esencial' && app('?codigo=FBE-1&plan=esencial', null) === 'esencial' && app('?demo', 'esencial') === 'equipo' && app('?demo&paleta', 'esencial') === 'equipo' && app('', 'esencial') === 'esencial' && app('?plan=esencialx', null) === null,
    'por la demo, por la invitación o por la última cuenta de este móvil');
  const h = leer('web/index.html');
  const pos = (x) => h.indexOf(x);
  check(pos('rel="preload" href="app.css') > 0 && !/rel="stylesheet"/.test(h) && pos('<!--PORTADA-ESTILO-->') < pos('<script src="arranque.js') && pos('<script src="arranque.js') < pos('<script src="config.js') && !/<script(?![^>]*\bsrc=)/.test(h),
    'la página precarga los estilos (no los enlaza) y el arranque va en su archivo, delante de todo (sin guiones escritos dentro)');
  const e = leer('web/src/ui/estilos-app.js');
  check(e.includes('globalThis.__fbeEstilos') && e.includes('pre.after(l)') && veces(leer('web/src/main.jsx'), 'estilosApp()') === 2 && leer('web/src/main.jsx').indexOf('await estilosApp();') < leer('web/src/main.jsx').indexOf('render(<App'),
    'la app espera a sus estilos antes de montar nada (y si el arranque no llegó, los pone ella)');
  const b = leer('scripts/build.mjs');
  check(b.includes("f === 'arranque.js' ? `${f}?v=${version}`") && b.includes("for (const f of ['sw.js', 'config.js', 'arranque.js']) soloAscii"), 'el arranque se guarda para abrir sin cobertura, con su versión, y va en ASCII');
  check(veces(marcadoPortada, 'FBE Equipo') === 2 && veces(marcadoPortada, 'FBE Esencial') === 2 && veces(marcadoPortada, 'class="pn-equipo"') + veces(marcadoPortada, ' pn-equipo"') === 2 && !marcadoPortada.includes('aria-label'),
    'los dos nombres van escritos (a la vista y para el lector) y se enseña el de su app');
  const css = estiloPortada();
  check(css.includes('#portada .pn-esencial,html[data-app=esencial] #portada .pn-equipo{display:none}') && css.includes('html[data-app=esencial] #portada .pn-esencial{display:revert}'), 'eligiendo con <html data-app>');
  check(!/[^\x00-\x7f]/.test(marcadoPortada) && !/[^\x00-\x7f]/.test(css), 'la portada, en ASCII (la demo es una página sin juego de caracteres)');
}

console.log('351 y 352 · Del icono a la portada, sin salto');
{
  const css = estiloPortada();
  check(css.includes(`html.hay-portada{background:${FONDO_PORTADA}}`) && new RegExp(`#portada\\{[^}]*background:${FONDO_PORTADA};`).test(css), 'el primer fotograma es la noche lisa (la de la imagen de arranque y la del manifiesto)');
  check(/#portada \.portada-halo\{[^}]*z-index:-1[^}]*radial-gradient[^}]*animation:portada-halo \.5s/.test(css) && css.includes('@keyframes portada-halo{from{opacity:0}}') && marcadoPortada.includes('<span class="portada-halo" aria-hidden="true"></span>'),
    'y la luz de detrás del lobo llega encima, en medio segundo');
  check(/prefers-reduced-motion:reduce\)\{[^@]*#portada \.portada-halo\{animation:none\}|prefers-reduced-motion:reduce\)\{[^@]*#portada \.portada-halo[^{]*\{animation:none\}/.test(css), 'con «reducir movimiento», puesta desde el principio');
  check(leer('scripts/build.mjs').includes('background_color: FONDO_PORTADA, theme_color: FONDO_PORTADA'), 'Android arranca en ese mismo color');
}

console.log('364 a 366 · La barra de carga dice la verdad y el lobo termina su gesto');
{
  const css = estiloPortada();
  check(/#portada \.portada-carga\{[^}]*visibility:hidden;animation:portada-ver 0s \.5s forwards\}/.test(css), 'la barra solo aparece si la carga pasa de medio segundo');
  check(css.includes('transform:scaleX(var(--carga,.3))') && css.includes('#portada[data-carga] .portada-carga span{animation:none}') && !/portada-carga [^;}]*infinite/.test(css), 'avanza con --carga (ya no va y viene sin fin)');
  const m = leer('web/src/main.jsx'); const p = leer('web/src/ui/portada.js');
  const tramos = [m.indexOf('avanzarPortada(0.45)'), m.indexOf('await backend.iniciar('), m.indexOf('avanzarPortada(0.65)')];
  check(tramos.every((x) => x > 0) && tramos[0] < tramos[1] && tramos[1] < tramos[2] && p.includes('avanzarPortada(0.85)') && p.includes('avanzarPortada(1)'), 'por tramos de verdad: el código, la cuenta, tu día, y llena al entrar');
  check(/Math\.max\(Number\(el\.style\.getPropertyValue\('--carga'\)\) \|\| 0/.test(p), 'y nunca hacia atrás');
  check(/INSTANTE_MS = 150/.test(p) && /REMATE_MS = 160;/.test(p) && p.includes("if (t < INSTANTE_MS) { quitarYa({ sinSalida: true }); return; }"), 'si todo estaba listo antes de 150 ms, sin portada');
}
// el lobo acaba su gesto: animaciones de mentira
const anim = (nombre, fin, ahora, estado = 'running') => ({ animationName: nombre, playState: estado, currentTime: ahora, effect: { getComputedTiming: () => ({ endTime: fin }) }, ritmo: 1, updatePlaybackRate(r) { this.ritmo = r; }, finish() { this.playState = 'finished'; } });
{
  const a = [anim('portada-traza', 850, 250), anim('portada-rellena', 950, 250), anim('portada-estrellas', Infinity, 100), anim('portada-carga', 2600, 100)];
  const el = { getAnimations: () => a };
  const t0 = Date.now();
  const espera = await rematarLobo(el, 300);
  const tardo = Date.now() - t0;
  check(espera === 300 && tardo >= 280 && tardo < 600 && Math.abs(a[0].ritmo - 700 / 300) < 0.01 && a[1].ritmo === a[0].ritmo && a[2].ritmo === 1 && a[3].ritmo === 1 && a[0].playState === 'finished' && a[1].playState === 'finished' && a[2].playState === 'running', `a mitad del dibujo, el trazo se acelera y acaba en su plazo (aquí, 300 ms: ${tardo} ms; ni las estrellas ni la barra se tocan); en la app, 160 ms como mucho`);
  const b = [anim('portada-traza', 850, 700), anim('portada-rellena', 950, 800)];
  const t1 = Date.now(); const e2 = await rematarLobo({ getAnimations: () => b }, 300);
  check(e2 === 150 && Date.now() - t1 < 400 && b[0].ritmo === 1, 'si le falta menos, a su paso');
  const c = [anim('portada-traza', 850, 850, 'finished')];
  check(await rematarLobo({ getAnimations: () => c }) === 0 && await rematarLobo({}) === 0 && await rematarLobo({ getAnimations: () => { throw new Error('x'); } }) === 0, 'y si ya acabó (o no hay animaciones), no se espera nada');
}

console.log('358 · La barra del sistema, de la noche al color de la app');
check(mezclaColor('#1E1548', '#EEEEF2', 0) === '#1e1548' && mezclaColor('#1E1548', '#EEEEF2', 1) === '#eeeef2' && mezclaColor('#000000', '#ffffff', 0.5) === '#808080', 'en pasos intermedios');
check(mezclaColor('#1E1548', 'tomato', 0.5) === 'tomato' && mezclaColor('#000000', '#ffffff', 7) === '#ffffff' && mezclaColor('#000000', '#ffffff', -1) === '#000000', 'con un color que no entiende, el de destino; y sin pasarse');
{
  const p = leer('web/src/ui/portada.js');
  check(p.includes("el.dataset.sale = ''") && p.includes('fundirBarra()') && p.includes("if (quieto() || !aRgb(destino) || !aRgb(desde) || typeof requestAnimationFrame !== 'function') { tc.remove(); return; }"), 'solo al salir la portada; con «reducir movimiento», de una vez');
}

console.log('363 · Mientras se ve la portada, la app adelanta trabajo');
{
  const a = leer('web/src/ui/adelanto.js'); const m = leer('web/src/main.jsx');
  check(m.includes('listaImagenes.then(() => { adelantarBienvenida(); })') && m.indexOf('adelantarBienvenida();') < m.indexOf('await backend.iniciar('), 'el fondo de la bienvenida de esta hora se pide antes de resolver la cuenta');
  check(a.includes('navigator.connection?.saveData') && a.includes("localStorage.getItem('fbe-ultimo-rol') === 'coach'") && a.includes('imagenBienvenida(ahora.getHours(), hoyISO(ahora), { vertical })'), 'no con el ahorro de datos, ni en el móvil del coach');
}

console.log('367 y 368 · El trazado del lobo, una sola vez; y sin salto de letra');
{
  check(veces(spriteLobo, LOBO_D) === 1 && veces(marcadoPortada, LOBO_D) === 1 && veces(marcadoPortada, 'href="#fbe-lobo"') === 5 && spriteLobo.includes('pathLength="1"'), 'la portada dibuja el lobo con el trazado que ya va en la página (v0.297: cinco usos del mismo trazado: el trazo, la cabeza, su sombra, el pelo y el recorte de los ojos)');
  const css = estiloPortada({ fuente: "@font-face{font-family:'Archivo Variable';font-display:block;src:url(x)}" });
  check(css.startsWith("<style>\n@font-face{font-family:'Archivo Variable';font-display:block") && leer('scripts/build.mjs').includes(".replace('font-display:swap', 'font-display:block')") && leer('web/index.html').includes('rel="preload" href="fonts/archivo-latin.woff2"'),
    'la portada lleva su letra y la espera (ya se precarga): el nombre no cambia de letra a media portada');
}

// ---------------------------------------------------------------------------------------------------------------------
// (v0.289) Tanda G, segunda parte: el lobo y la noche (369 a 380), la salida (382, 383 y 386) y la portada corta (388)
// El archivo de arranque, en un navegador de mentira: qué decide con cada fecha, hora y lo que haya guardado
function arrancar({ fecha, guardado = {}, busqueda = '', almohadilla = '', automatico = false, azar = 0.5 } = {}) {
  const attrs = {}, estilo = {}, almacen = { ...guardado };
  const document = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, style: { setProperty: (k, v) => { estilo[k] = v; } } }, querySelector: () => null, createElement: () => ({ setAttribute() {} }), title: '' };
  const window = { localStorage: { getItem: (k) => (k in almacen ? almacen[k] : null), setItem: (k, v) => { almacen[k] = String(v); } }, location: { search: busqueda, hash: almohadilla }, Promise, setTimeout: () => 0, navigator: { webdriver: automatico } };
  const RealDate = Date;
  const FakeDate = class extends RealDate { constructor(...a) { super(...(a.length ? a : [fecha])); } static now() { return new RealDate(fecha).getTime(); } };
  const FakeMath = Object.create(Math); FakeMath.random = () => azar;
  new Function('document', 'window', 'Date', 'Math', leer('web/arranque.js'))(document, window, FakeDate, FakeMath);
  return { attrs, estilo, almacen };
}
const { momentoDelDia, faseLuna, temporadaDe, SOL_MADRID } = await import('../web/src/logica/cielo.js');
const { ESTACIONES } = await import('../web/src/logica/imagenes.js');
const { ACENTOS } = await import('../web/src/logica/acentos.js');
const { LUPUS, estrellasLupus, OJOS_LOBO } = await import('../scripts/portada.mjs');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

console.log('372 · El cielo de tu hora, decidido antes de pintar');
{
  let mal = [];
  for (let mes = 0; mes < 12; mes++) for (let h = 0; h < 24; h += 0.5) {
    const d = new Date(2026, mes, 15, Math.floor(h), (h % 1) * 60);
    const a = arrancar({ fecha: d }).attrs['data-cielo'];
    if (a !== momentoDelDia(h, iso(d))) mal.push(`${mes + 1}/${h}: ${a}`);
  }
  check(mal.length === 0 && SOL_MADRID.length === 12, `el mismo momento que el cielo de Hoy, a cualquier hora de cualquier mes ${mal.slice(0, 3).join(' ')}`);
  const css = estiloPortada();
  check(['amanecer', 'dia', 'atardecer'].every((m) => css.includes(`html[data-cielo=${m}] #portada .portada-halo{background:radial-gradient(`)) && css.includes('html[data-cielo=dia] #portada .portada-lupus,html[data-cielo=dia] #portada::after{display:none}'),
    'amanecer (rosado desde abajo), día (luz fría desde arriba, sin estrellas) y atardecer (naranja a la derecha), como una luz encima de la noche');
  check(new RegExp(`#portada\\{[^}]*background:${FONDO_PORTADA};`).test(css), 'la noche de base no cambia: del icono a la portada sigue sin salto');
}

console.log('371 · La luna, con su fase de verdad');
{
  let mal = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(2026, 10, 1 + i, 23, 0);
    const a = arrancar({ fecha: d }); const f = faseLuna(d.getTime());
    if (Number(a.estilo['--luna-ilum']) !== Math.round(f.ilum * 100) / 100 || a.estilo['--luna-lado'] !== (f.creciente ? '-1' : '1') || (a.attrs['data-luna'] === 'llena') !== (f.ilum > 0.96)) mal++;
  }
  check(mal === 0, 'la misma luna que el cielo de Hoy, sesenta noches seguidas');
  const css = estiloPortada();
  check(css.includes('html[data-cielo=noche] #portada .portada-luna b{-webkit-mask-image:radial-gradient(ellipse 56% 56% at calc(50% + var(--luna-ilum,1)*var(--luna-lado,1)*104%) 50%,transparent 82%,#000 100%)') && css.includes('html[data-luna=llena] #portada .portada-luna b{-webkit-mask-image:none;mask-image:none}'),
    'la fase recorta el disco (solo de noche); llena, entera y con más resplandor');
}

console.log('373 a 375 · La constelación del Lobo, la estrella fugaz y la estación');
{
  const e = estrellasLupus();
  const de = (n) => e.find((x) => x.n === n);
  check(LUPUS.length === 16 && e.length === 16 && e.every((x) => x.x >= 6 && x.x <= 94 && x.y >= 6 && x.y <= 94) && new Set(e.map((x) => `${x.x},${x.y}`)).size === 16, 'dieciséis estrellas, cada una en su sitio y dentro de su caja');
  check(de('alfa').r === 2.6 && de('mu').r === 1.5 && de('eta').x < de('alfa').x && de('iota').x > de('alfa').x && de('ji').y < de('zeta').y && de('zeta').y === Math.max(...e.map((x) => x.y)),
    'como se ve en el cielo: el norte arriba, el este a la izquierda y las más brillantes, más grandes');
  const css = estiloPortada();
  check(veces(css.slice(css.indexOf('#portada .portada-lupus{'), css.indexOf('#portada::after{')), 'radial-gradient(') === 16 && marcadoPortada.includes('<i class="portada-lupus"></i>'), 'van dibujadas en la portada (sin imágenes)');
  const noche = new Date(2026, 5, 10, 2, 0);
  check('data-fugaz' in arrancar({ fecha: noche, azar: 0.05 }).attrs && !('data-fugaz' in arrancar({ fecha: noche, azar: 0.5 }).attrs) && !('data-fugaz' in arrancar({ fecha: new Date(2026, 5, 10, 12, 0), azar: 0.05 }).attrs),
    'una estrella fugaz, una de cada diez veces y solo de noche');
  let malE = [];
  for (let mes = 0; mes < 12; mes++) for (const dia of [1, 6, 7, 19, 20, 28]) {
    const d = new Date(2026, mes, dia, 12, 0);
    const a = arrancar({ fecha: d }).attrs['data-estacion'] || '';
    const esperada = temporadaDe(iso(d)) || (ESTACIONES[mes] === 'otono' ? 'otono' : '');
    if (a !== esperada) malE.push(`${dia}/${mes + 1}: ${a}`);
  }
  check(malE.length === 0, `la estación de la app: Navidad e invierno (copos) y otoño (dos hojas); en primavera y verano, nada ${malE.slice(0, 3).join(' ')}`);
  check(veces(marcadoPortada, 'class="portada-e') === 7 && veces(marcadoPortada, 'class="portada-e hoja"') === 2 && /@keyframes portada-cae\{from\{transform:translateY\(-12vh\)\}\}/.test(css) && !/portada-(cae|hoja|fugaz) [^;}]*infinite/.test(css),
    'caen una vez y se quedan quietos');
}

console.log('369, 370 y 376 a 379 · El lobo despierta, la luz de tu acento y las letras');
{
  const css = estiloPortada();
  check(OJOS_LOBO.length === 2 && veces(marcadoPortada, 'class="portada-ojo"') === 2 && /#portada \.portada-ojo\{[^}]*animation:portada-ojo \.7s ease-out 1s both\}/.test(css) && css.includes('@keyframes portada-ojo{0%{opacity:0}35%{opacity:.95}100%{opacity:0}}'),
    'los ojos se encienden un instante al acabar de dibujarse (y se apagan solos)');
  check(!/portada-(traza|rellena|lobo)\$/.test('portada-ojo') && leer('web/src/ui/portada.js').includes('/^portada-(traza|rellena|lobo)$/'), 'sin alargar la entrada: lo que se espera es el dibujo, no los ojos');
  check(css.includes('@keyframes portada-rellena{from{opacity:0;clip-path:inset(0 0 100% 0)}'), 'el relleno baja como una luz, de arriba abajo');
  const luz = (a) => { const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); const c = h(a.claro.morado), o = h(a.oscuro.morado); return c.map((v, i) => Math.round((v + o[i]) / 2)).join(','); };
  const fallan = ACENTOS.filter((a) => a.id !== 'morado').filter((a) => arrancar({ fecha: new Date(2026, 5, 10, 12, 0), guardado: { 'fbe-ajustes': JSON.stringify({ acento: a.id }) } }).estilo['--portada-luz'] !== luz(a)).map((a) => a.id);
  check(fallan.length === 0 && ACENTOS.length === 11 && !('--portada-luz' in arrancar({ fecha: new Date(2026, 5, 10, 12, 0), guardado: { 'fbe-ajustes': '{"acento":"morado"}' } }).estilo)
    && !('--portada-luz' in arrancar({ fecha: new Date(2026, 5, 10, 12, 0), guardado: { 'fbe-ajustes': '{"acento":"constructor"}' } }).estilo) && 'data-cielo' in arrancar({ fecha: new Date(2026, 5, 10, 12, 0), guardado: { 'fbe-ajustes': '{roto' } }).attrs,
    `la luz de detrás del lobo, del color de tu acento (los once; con ajustes rotos, la de siempre) ${fallan.join(' ')}`);
  check(css.includes('rgba(var(--portada-luz,96,68,228),.5)') && css.includes('#portada .portada-grano{') && marcadoPortada.includes('class="portada-grano"'), 'y con el grano de la casa encima');
  const entradas = ['portada-nombre', 'portada-filo', 'portada-palabra'].map((k) => css.slice(css.indexOf(`@keyframes ${k}{`), css.indexOf('}}', css.indexOf(`@keyframes ${k}{`))));
  check(entradas.every((k) => k.length > 20 && !k.includes('opacity')) && css.includes('@keyframes portada-nombre{from{font-stretch:62%;') && css.includes('@keyframes portada-filo{from{transform:scaleX(0)}}') && veces(marcadoPortada.slice(marcadoPortada.indexOf('class="portada-lema"'), marcadoPortada.indexOf('class="portada-pie"')), '<span>') === 3,
    'el nombre se abre de la letra estrecha a la ancha, el filo se dibuja del centro a los lados y el lema entra palabra a palabra (ninguno cambiando la opacidad)');
  const quieto = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
  check(['.portada-lupus', '.portada-luna', '.portada-halo', '.portada-e', '.portada-lobo-relleno', '.portada-nombre', '.portada-filo', '.portada-lema span', '.portada-firma'].every((k) => quieto.includes(k)) && quieto.includes('#portada .portada-lobo-trazo,#portada .portada-ojo,#portada .portada-fugaz{display:none!important}'),
    'con «reducir movimiento», todo quieto y entero desde el principio');
  check(veces(css, 'infinite') === 2, 'lo único que no para mientras carga son las estrellas (como antes)');
}

console.log('380 y 388 · La firma, solo la primera vez del día; después, la portada corta');
{
  const d = new Date(2026, 10, 28, 9, 0);
  const primera = arrancar({ fecha: d });
  check(!('data-portada' in primera.attrs) && primera.almacen['fbe-portada-dia'] === '2026-11-28', 'la primera vez del día, la portada entera (y se apunta el día, solo eso)');
  check(arrancar({ fecha: d, guardado: primera.almacen }).attrs['data-portada'] === 'corta' && !('data-portada' in arrancar({ fecha: new Date(2026, 10, 29, 9, 0), guardado: primera.almacen }).attrs), 'si vuelves el mismo día, corta; al día siguiente, entera otra vez');
  check(arrancar({ fecha: d, almohadilla: '#mensajes/0a1b' }).attrs['data-portada'] === 'corta' && arrancar({ fecha: d, busqueda: '?accion=sesion', almohadilla: '#hoy' }).attrs['data-portada'] === 'corta' && !('data-portada' in arrancar({ fecha: d, almohadilla: '#hoy' }).attrs) && !('data-portada' in arrancar({ fecha: d, busqueda: '?demo' }).attrs),
    'y también si vienes de un aviso o de un atajo');
  check(!('data-fugaz' in arrancar({ fecha: new Date(2026, 5, 10, 2, 0), guardado: { 'fbe-portada-dia': '2026-06-10' }, azar: 0.01 }).attrs), 'en la corta, sin estrella fugaz');
  const css = estiloPortada();
  check(/html\[data-portada=corta\] #portada \.portada-nombre,[^{]*\.portada-firma-2,[^{]*\{display:none!important\}/.test(css) && css.includes('html[data-portada=corta] #portada .portada-lobo{animation-duration:.26s}') && !/data-portada=corta\] #portada \.portada-lobo\{[^}]*width/.test(css) && css.includes('html[data-portada=corta] #portada .portada-lobo-relleno{animation:none}'),
    'solo el lobo (a su tamaño de siempre: Pelayo lo vio pequeño) y la noche: sin nombre, lema ni firma, y sin dibujo que esperar');
  check(arrancar({ fecha: d, guardado: { 'fbe-probar-portada': '{"corta":true}' } }).attrs['data-portada'] !== 'corta' && arrancar({ fecha: d, guardado: { 'fbe-probar-portada': '{"corta":true,"cielo":"dia"}' }, automatico: true }).attrs['data-cielo'] === 'dia',
    'lo de las pruebas solo vale en un navegador automático');
}

console.log('382, 383 y 386 · La salida: la portada se abre y el lobo viaja siempre');
{
  const css = estiloPortada(); const p = leer('web/src/ui/portada.js');
  check(css.includes('@property --portada-r{syntax:"<length>";inherits:false;initial-value:0px}') && /#portada\.abre\{[^}]*mask-image:radial-gradient\(circle at var\(--ox,50%\) var\(--oy,40%\),transparent var\(--portada-r\)[^}]*animation:portada-abre \.3s/.test(css) && css.includes('@keyframes portada-abre{to{--portada-r:var(--portada-rmax,150vmax)}}'),
    'un círculo crece desde la luna y deja ver la app, en 300 ms');
  check(p.includes("if (puedeAbrirse() && !document.querySelector('[data-bv]')) {") && estiloPortada().includes('#portada.abre .portada-lupus,#portada.abre::after,#portada.fuera .portada-lupus,#portada.fuera::after{animation:none}'),
    'sobre la bienvenida del d\u00eda, que es la misma noche, la portada se funde (no hay nada que abrir); y al salir, sus estrellas se paran');
  check(p.includes("typeof CSS.registerProperty === 'function' && !document.documentElement.hasAttribute('data-ligero')") && p.includes("el.classList.add('fuera')") && /if \(sinSalida \|\| quieto\(\) \|\| document\.visibilityState === 'hidden'\)/.test(p),
    'donde no se puede (o en un móvil lento), el fundido de siempre; con «reducir movimiento», un corte');
  check(p.includes("const DESTINOS = '[data-bv-marca] svg, .marca img';") && !p.includes('startViewTransition') && !leer('web/src/diseno.css').includes('vt-lobo') && p.includes("copia.animate(["),
    'el lobo vuela al que haya debajo (la bienvenida, la cabecera de Hoy o la de entrar), sin transiciones de vista');
  check(p.includes("const fondo = document.querySelector('[data-bv] > img');") && p.includes('if (fondo && !fondo.complete)') && /const tope = setTimeout\(acabar, TOPE_MS\);/.test(p), 'y la portada espera al fondo de la bienvenida (con su tope de siempre)');
}
// el vuelo, con elementos de mentira
{
  const { volarLobo } = await import('../web/src/ui/portada.js');
  const quitados = []; let animado = null;
  const copia = { style: {}, removeAttribute() {}, setAttribute() {}, querySelectorAll: () => [], remove() { quitados.push('copia'); }, animate(k, o) { animado = { k, o }; return { finished: new Promise(() => {}) }; } };
  const lobo = { style: {}, getBoundingClientRect: () => ({ left: 67, top: 190, width: 256, height: 293 }), animate() {}, cloneNode: () => copia };
  const destino = { style: { visibility: '' }, getBoundingClientRect: () => ({ left: 16, top: 12, width: 28, height: 28 }) };
  const cuerpo = []; globalThis.document = { body: { appendChild: (x) => cuerpo.push(x) } };
  const a = volarLobo(lobo, destino, 40);
  const fin = animado?.k?.[2]?.transform || '';
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/.exec(fin);
  const k = Number(m?.[3]), x = Number(m?.[1]), y = Number(m?.[2]);
  check(!!a && cuerpo.length === 1 && lobo.style.visibility === 'hidden' && destino.style.visibility === 'hidden' && copia.style.position === 'fixed' && Math.abs(k - 28 / 293) < 0.001
    && Math.abs((67 + x) + (256 * k) / 2 - 30) < 0.5 && Math.abs((190 + y) + (293 * k) / 2 - 26) < 0.5,
    'la copia sale de donde está el lobo y aterriza centrada y entera en su destino');
  await new Promise((r) => setTimeout(r, 300));
  check(destino.style.visibility === '' && quitados.length === 1, 'al llegar, el lobo de destino vuelve a verse y la copia se quita (aunque la animación no avise)');
  check(volarLobo({ getBoundingClientRect: () => ({ width: 0 }) }, destino) === null && volarLobo({}, {}) === null, 'sin medidas, no vuela (y no rompe nada)');
  delete globalThis.document;
}

// ---------------------------------------------------------------------------------------------------------------------
// (v0.290) Tanda G, tercera parte: en horizontal, tableta y ordenador (359 y 360), los días señalados (381), el móvil
// lento (394), contraste (396), el lector (397) y los plegables (398)
console.log('359 y 360 · En horizontal, en tableta y en el ordenador');
{
  const css = estiloPortada();
  const lado = css.slice(css.indexOf('@media (orientation:landscape) and (max-height:560px){'));
  check(lado.startsWith('@media (orientation:landscape)') && lado.includes('#portada .portada-centro{margin-top:0;grid-template-columns:auto auto;') && lado.includes('#portada .portada-noche{grid-row:1 / span 3}') && lado.includes('env(safe-area-inset-left,0px)'),
    'en horizontal, el lobo a un lado y el nombre al otro (y nada bajo la muesca)');
  check(css.includes('@media (min-width:700px) and (min-height:820px){#portada .portada-lobo{width:min(320px,44vw,36vh)}') && css.includes('@media (min-width:1000px) and (min-height:640px){#portada{grid-template-rows:auto auto;align-content:center;'),
    'en tableta, el lobo más grande; en el ordenador, el pie más cerca');
  check(css.includes('@media (horizontal-viewport-segments:2){#portada{right:auto;width:env(viewport-segment-width 0 0,100%)}}'), 'en un plegable abierto, en la mitad que se ve');
}

console.log('381 · Los días señalados, con su dorado');
{
  const dorado = (fecha, guardado = {}) => arrancar({ fecha, guardado }).attrs['data-dia'] === 'dorado';
  check(dorado(new Date(2026, 11, 24, 10, 0)) && dorado(new Date(2026, 11, 25, 10, 0)) && dorado(new Date(2027, 0, 1, 10, 0)) && !dorado(new Date(2026, 11, 26, 10, 0)) && !dorado(new Date(2026, 10, 28, 10, 0)), 'Nochebuena, Navidad y Año Nuevo');
  check(dorado(new Date(2026, 4, 9, 10, 0), { 'fbe-portada-cumple': '05-09' }) && !dorado(new Date(2026, 4, 10, 10, 0), { 'fbe-portada-cumple': '05-09' })
    && dorado(new Date(2027, 1, 28, 10, 0), { 'fbe-portada-cumple': '02-29' }) && !dorado(new Date(2028, 1, 28, 10, 0), { 'fbe-portada-cumple': '02-29' }) && dorado(new Date(2028, 1, 29, 10, 0), { 'fbe-portada-cumple': '02-29' }),
    'y tu cumpleaños (quien nació un 29 de febrero, el 28 los años que no son bisiestos, como en la bienvenida)');
  const { apuntarCumple, olvidarPortada } = await import('../web/src/ui/app-movil.js');
  const almacen = {};
  globalThis.localStorage = { getItem: (k) => (k in almacen ? almacen[k] : null), setItem: (k, v) => { almacen[k] = String(v); }, removeItem: (k) => { delete almacen[k]; } };
  apuntarCumple({ cumple_mes: 5, cumple_dia: 9 }); const uno = almacen['fbe-portada-cumple'];
  apuntarCumple({ cumple_mes: null, cumple_dia: null }); const dos = 'fbe-portada-cumple' in almacen;
  apuntarCumple({ cumple_mes: 12, cumple_dia: 31 }); olvidarPortada(); const tres = 'fbe-portada-cumple' in almacen;
  delete globalThis.localStorage;
  check(uno === '05-09' && !dos && !tres && Object.keys(almacen).length === 0, 'en el móvil, solo el día y el mes (nunca el año); se quita si lo borras y al cerrar sesión');
  check(leer('web/src/ui/BienvenidaDia.jsx').includes('if (conPersonal && extra.datos) apuntarCumple(personal);') && /salir: async \(\) => \{[^}]*olvidarPortada\(\);/.test(leer('web/src/ui/App.jsx')), 'lo apunta la bienvenida al conocerlo y lo borra «Cerrar sesión»');
  const css = estiloPortada();
  check(css.includes('html[data-dia=dorado] #portada .portada-luna b{box-shadow:inset 0 0 0 1.5px rgba(233,212,154,.75)}') && css.includes('html[data-dia=dorado] #portada .portada-lupus,html[data-dia=dorado] #portada::after{filter:'), 'el filo de la luna, su resplandor y las estrellas, en dorado');
}

console.log('394 a 397 · El móvil lento, el contraste y el lector');
{
  const d = new Date(2026, 10, 28, 23, 0);
  const ligero = (guardado) => 'data-ligero' in arrancar({ fecha: d, guardado }).attrs;
  const { lentoVigente, ligeroActivo } = await import('../web/src/logica/ligero.js');
  const casos = [[{ ligero: 'si' }, null], [{ ligero: 'no' }, { lento: true, desde: '2026-11-20' }], [{ ligero: 'auto' }, { lento: true, desde: '2026-11-20' }], [{}, { lento: true, desde: '2026-10-01' }], [{}, { lento: true, desde: '2026-10-30' }], [{}, null], [null, { lento: true, desde: '2026-11-28' }], [{ ligero: 'auto' }, { lento: false, desde: '2026-11-20' }]];
  const mal = casos.filter(([aj, lento]) => ligero({ ...(aj ? { 'fbe-ajustes': JSON.stringify(aj) } : {}), ...(lento ? { 'fbe-lento': JSON.stringify(lento) } : {}) }) !== ligeroActivo(aj?.ligero, lentoVigente(lento, '2026-11-28')));
  check(mal.length === 0, `en un móvil lento, desde el primer fotograma (la misma cuenta que Ajustes: «Siempre», o automático con el móvil apuntado hace menos de 30 días) ${JSON.stringify(mal).slice(0, 120)}`);
  const css = estiloPortada();
  check(css.includes('html[data-ligero] #portada .portada-lupus,html[data-ligero] #portada::after{animation:none;opacity:.7}') && css.includes('html[data-ligero] #portada .portada-lobo{filter:none}') && css.includes('html[data-ligero] #portada .portada-luna{box-shadow:none}'),
    'sin estrellas que titilan ni sombras grandes');
  check(css.includes('@media (prefers-contrast:more){#portada .portada-lema{color:#fff}#portada .portada-firma,#portada .portada-firma-2{color:#fff}'), 'con «más contraste», el lema y la firma en blanco');
  check(veces(marcadoPortada, '<span class="portada-largo">') === 2 && css.includes('html[data-portada=corta] #portada .portada-largo{display:none!important}') && /<p class="solo-lector pn-esencial">Abriendo FBE Esencial\.<span/.test(marcadoPortada),
    'al lector, el nombre de su app; en la portada corta, solo eso');
}

console.log('389 a 393 · Cuando algo va lento o mal');
{
  const css = estiloPortada();
  const d = new Date(2026, 10, 28, 10, 0);
  check(marcadoPortada.includes('<div class="portada-ficha portada-lento"><p>Est&aacute; tardando m&aacute;s de lo normal</p><div class="portada-botones"><a class="portada-b" href="">Volver a cargar</a><a class="portada-b portada-b2 portada-copia" href="./?sinred=1">Abrir sin conexi&oacute;n</a></div></div>')
    && css.includes('#portada .portada-lento{visibility:hidden;animation:portada-lento 0s 8s forwards}') && /#portada \.portada-b\{[^}]*min-height:44px/.test(css),
    'si tarda (8 s), una ficha con «Volver a cargar» y «Abrir sin conexión» (son enlaces: valen aunque el código no haya llegado)');
  check(css.includes('html:not([data-copia]) #portada .portada-copia,') && leer('web/arranque.js').includes("if (w.navigator && w.navigator.serviceWorker && w.navigator.serviceWorker.controller) r.setAttribute('data-copia', '');"),
    '«Abrir sin conexión», solo si hay copia guardada');
  const sw = leer('web/sw.js'); const m = leer('web/src/main.jsx'); const b = leer('web/src/datos/backend-supabase.js');
  check(sw.includes("if (e.request.mode === 'navigate' && url.searchParams.has('sinred')) return guardada;") && sw.indexOf("url.searchParams.has('sinred')") > sw.indexOf('if (!guardada) return red;'),
    'y abre la página guardada sin esperar a la red (si no la hay, la de la red, como siempre)');
  check(m.includes("await backend.iniciar({ sinEspera: pedidoSinRed || navigator.onLine === false });") && m.includes("u.searchParams.delete('sinred'); history.replaceState(history.state, '', u);")
    && b.includes('async iniciar({ sinEspera = false } = {}) {') && b.includes('const r = await sesionCon(sinEspera ? ESPERA_SIN_RED_MS : guardada ? ESPERA_CON_GUARDADA_MS : ESPERA_SESION_MS);') && /ESPERA_SIN_RED_MS = 300;/.test(b) && /ESPERA_SESION_MS = 2500;/.test(b),
    'sin cobertura (o al pedirlo), la app no espera a renovar la sesión: entra con lo guardado');
  // (rendimiento, 18/12/2026) con una sesión guardada, tampoco: si hay que renovarla, se entra ya con ella (provisional)
  check(/ESPERA_CON_GUARDADA_MS = 150;/.test(b) && b.includes('const guardada = !conEnlace && sesionGuardada(sb.auth.storageKey);')
    && b.includes("/access_token=|type=recovery|[?&]code=/.test(location.href)") && b.includes("if (!sesion && error?.name === 'AuthRetryableFetchError' && !conEnlace) {"),
    'con la sesión guardada, la app no espera a renovarla al abrir (salvo al llegar de un enlace con la sesión en la dirección)');
  const sinRed = arrancar({ fecha: d });
  check(!('data-red' in sinRed.attrs) && marcadoPortada.includes('Sin conexi&oacute;n &middot; abriendo con lo guardado</p>') && css.includes('html[data-red=no] #portada .portada-sinred,') && leer('web/arranque.js').includes("if (w.navigator && w.navigator.onLine === false) r.setAttribute('data-red', 'no');"),
    'sin cobertura al abrir, la portada lo dice con su icono');
  check(marcadoPortada.includes('<p class="portada-aviso portada-nueva">Poni&eacute;ndote al d&iacute;a&hellip;</p>') && leer('web/arranque.js').includes("r.setAttribute('data-portada', 'corta'); r.setAttribute('data-nueva', '');") && leer('web/src/ui/actualizar-suave.js').includes("const NOCHE = '#1E1548';"),
    'al volver de «Actualizar», la portada corta dice que se está poniendo al día (y la pantalla se va a la misma noche lisa)');
  check(marcadoPortada.includes('<div class="portada-ficha portada-fallo"><p>No se ha podido abrir la app</p><p class="portada-detalle"></p>') && css.includes('html[data-fallo] #portada .portada-fallo{display:block}')
    && m.includes("if (detalle) { detalle.textContent = String(e?.message || e).slice(0, 300); document.documentElement.setAttribute('data-fallo', ''); return; }"),
    'si la app no puede arrancar, lo dice la portada, con «Volver a cargar» (y el detalle, como texto)');
  const api = leer('web/src/datos/api.js'); const app = leer('web/src/ui/App.jsx');
  check(api.includes("if (e?.sinConexion && !sinRedAhora()) avisarServidor(true);") && api.includes('redFlojaHasta = 0; avisarServidor(false);') && app.includes("window.addEventListener('fbe-servidor', oir);")
    && app.includes('<span>No llegamos al servidor. Puedes seguir con lo guardado en este móvil.</span>'),
    'con red pero sin llegar al servidor, la banda de arriba lo dice; al primer dato que llega, se quita');
  check(leer('scripts/build.mjs').includes("description: 'Tu plan de fuerza y el registro de cada serie.',"), 'y FBE Esencial, con su descripción en la ficha de instalar');
}

// ============================================================ Tanda H: la bienvenida de cada día (v0.291 y v0.292)
console.log('\n449 · La bienvenida, en su trozo (y sus estilos con ella)');
{
  const b = leer('web/src/ui/Bienvenida.jsx'); const d = leer('web/src/ui/BienvenidaDia.jsx'); const css = leer('web/src/inicio.css'); const a = leer('web/src/ui/adelanto.js');
  check(b.includes("export const Bienvenida = perezoso(() => import('./BienvenidaDia.jsx'), 'BienvenidaDia', { mientras: <EsperaBienvenida /> });") && /export function BienvenidaDia\(/.test(d) && !/import .* from '\.\/BienvenidaDia\.jsx'/.test(b),
    'la pantalla se carga aparte; al abrir solo va cuándo toca y lo que se guarda en el móvil');
  check(b.includes('<div class="bdia-espera siluetas" aria-hidden="true" />') && b.includes("window.dispatchEvent(new Event('fbe-siluetas-fuera'))") && /\.bdia-espera \{[^}]*background: var\(--tinta-noche\)/.test(css),
    'mientras llega, la misma noche de la portada (que la espera, como a las siluetas)');
  check(a.includes('if (!bienvenidaVistaHoy(hoyISO(ahora))) Bienvenida.precargar?.();') && /export function bienvenidaVistaHoy\(/.test(a), 'se pide mientras se ve la portada, si hoy aún no se ha visto en este móvil');
  const fuera = ['estilos.css', 'diseno.css', 'imagenes.css', 'personal.css', 'belleza.css'].flatMap((f) => (leer(`web/src/${f}`).replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\.bdia[^{}]*\{/g) || []).map((x) => `${f}: ${x.trim().slice(0, 50)}`));
  check(fuera.length === 0, `sus reglas de siempre ya no están repartidas por otras hojas${fuera.length ? `: ${fuera.slice(0, 3).join(' | ')}` : ''}`);
  const reglas = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}@]+\{/g) || [];
  const partirSel = (x) => { const out = []; let n = 0, i0 = 0; for (let i = 0; i < x.length; i++) { const c = x[i]; if (c === '(') n++; else if (c === ')') n--; else if (c === ',' && !n) { out.push(x.slice(i0, i)); i0 = i + 1; } } out.push(x.slice(i0)); return out; };
  const sinSubir = reglas.map((x) => x.trim()).filter((x) => /\.bdia(?![\w-]*-espera)/.test(x) && !/^(from|to|\d+%)/.test(x)).filter((x) => partirSel(x).some((sel) => /\.bdia/.test(sel) && !sel.includes(':not(#n):not(#n):not(#n)')));
  check(sinSubir.length === 0, `y en inicio.css todas llevan :not(#n) tres veces, para viajar con su trozo${sinSubir.length ? `: ${sinSubir.slice(0, 3).join(' | ')}` : ''}`);
  check(!/[^\x00-\x7F]/.test(css) && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/:not\(#n\)/g, '')) && !/infinite/.test(css.slice(css.indexOf('(v0.291) Lo primero que se ve'))) && leer('web/src/main.jsx').includes("import './inicio.css';"),
    'su hoja: solo ASCII, sin colores a mano y, en lo nuevo, nada que se mueva sin parar');
  const p = leer('web/src/ui/portada.js'); const arranque = [p, b, a, leer('web/src/ui/atleta/Hoy.jsx')].join('\n');
  check(!/bdia-(?!espera)/.test(arranque.replace(/\/\/[^\n]*/g, '')) && d.includes('data-bv=""') && d.includes('data-bv-marca=""'), 'en el código del arranque no salen sus clases (la portada la busca por sus atributos)');
  check(!/import [^\n]*bienvenida-panel\.js/.test(leer('web/src/ui/atleta/Hoy.jsx')) && d.includes("from '../logica/bienvenida-panel.js'") && !leer('web/src/logica/bienvenida.js').includes('panelBienvenida('),
    'y el panel se calcula en ese trozo, no al abrir la app');
}

console.log('\n401-437 · Lo primero que se ve, lo de hoy, el botón y la salida');
{
  const d = leer('web/src/ui/BienvenidaDia.jsx'); const css = leer('web/src/inicio.css'); const h = leer('web/src/ui/atleta/Hoy.jsx'); const im = leer('web/src/logica/imagenes.js');
  check(h.split("marca={esPorSuCuenta(atleta) ? 'FBE Esencial' : 'FBE Equipo'}").length === 3 && d.includes('</svg>{marca}</span>'), '(401) cada app con su nombre arriba');
  check(im.includes("const deMovil = id.replace('bienvenida-', 'bienvenida-v-');") && d.includes("const [vertical] = useState(() => typeof window !== 'undefined' && window.innerHeight >= window.innerWidth);") && d.includes('{!enVertical && hayImagen(idFondo) && <LuzDelDia'),
    '(404) en vertical, la escena del día entera (sin la luz de encima); apaisado, la de siempre');
  const lista = JSON.parse(leer('web/src/datos/imagenes.json'));
  const ids = new Set((Array.isArray(lista) ? lista : Object.values(lista)).map((x) => x.id || x[0]).filter(Boolean).concat(Array.isArray(lista) ? [] : Object.keys(lista)));
  const faltan = ['manana', 'tarde', 'noche'].flatMap((m) => ['otono', 'invierno', 'primavera', 'verano'].map((e) => `bienvenida-v-${m}-${e}`)).filter((id) => !ids.has(id));
  check(faltan.length === 0, `las doce escenas verticales están en la lista${faltan.length ? ` (faltan ${faltan.join(', ')})` : ''}`);
  check(/@keyframes ini-asienta \{ from \{ transform: scale\(1\.07\); \} \}/.test(css) && css.includes('animation: ini-asienta var(--mov-pausado) var(--curva-llega) both;'), '(405) el fondo se asienta una vez');
  check(css.includes('backdrop-filter: var(--vidrio-filtro)') && css.includes('@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {') && css.includes('--ini-cristal:'), '(407) las fichas, con el cristal de la casa; sólidas con «reducir transparencia» o «más contraste»');
  check(d.includes("const aLaSesion = listo && rol === 'atleta' && !!alEmpezarSesion && datos?.estado === 'entreno' && !!panel?.sesion?.titulo;") && d.includes('`Empezar ${panel.sesion.titulo}`') && d.includes('>Ver mi día</button>')
    && h.includes("alEmpezarSesion={e.tipo === 'entreno' && siguiente?.id && !(esPorSuCuenta(atleta) && p?.bloque?.fecha_inicio > hoy) ? () => abrirSesion(siguiente.id) : null}"),
    '(429) si hoy toca, «Empezar <sesión>» va directo a ella y debajo queda «Ver mi día» (nunca antes del lunes de su plan)');
  check(d.includes("if (sinMovimiento()) { despues(); return; }") && d.includes('setTimeout(despues, TELON_MS);') && /@keyframes ini-telon \{ from \{ transform: translate3d\(0, var\(--ini-desde, 0px\), 0\); \} to \{ transform: translate3d\(0, -104%, 0\); \} \}/.test(css), '(433) la salida, como un telón; con «reducir movimiento», un corte');
  check(/function viajeDelLobo\(bienvenida\)/.test(d) && /function viajeDeLaFicha\(bienvenida\)/.test(d) && d.includes("titulo.textContent.trim() !== h2.textContent.trim()") && d.includes('setTimeout(fin, TELON_MS + 400);'),
    '(409 y 434) el lobo y el nombre de la sesión viajan a Hoy (el nombre, solo si es la misma sesión) y siempre se retiran');
  check(d.includes('{conPanel && panel.animo && <p class="bdia-animo ini-motivo">') && d.indexOf('ini-motivo') < d.indexOf('<button ref={boton} class="bdia-empezar"'), '(415) el motivo, encima del botón');
  check(h.includes("const turnoHito = useTurnoCelebracion(!!hito && !verRacha && !verDia);") && h.includes("const cerrarBienvenida = () => { if (hitoDentro.current && !abrirHitoDeDia.current && hito) hitoVisto(); cerrarDia(); };") && d.includes('<span class="bdia-sobre">Nuevo hito</span>'),
    '(436 y 437) el hito de hoy va dentro de la bienvenida (su ficha lo abre) y nunca sale encima');
  check(d.includes("{marca === 'FBE Esencial' ? 'Pelayo' : 'Tu coach'}") && d.includes('<span class="ini-cita-t">{porque}</span>') && /\.ini-cita-t::before \{ content: "\\AB";/.test(css), '(426 y 427) lo de tu coach, en su burbuja (en FBE Esencial, «Pelayo»); tu porqué, como una cita');
  check(d.includes("lanzarConfeti({ vibracion: 'celebrar', momento: 'otros' })"), '(423) en tu cumpleaños, un confeti (si lo quieres celebrar)');
}

console.log('\n431-448 · El gesto, a tu medida y el coach (v0.293)');
{
  const d = leer('web/src/ui/BienvenidaDia.jsx'); const b = leer('web/src/ui/Bienvenida.jsx'); const css = leer('web/src/inicio.css'); const h = leer('web/src/ui/atleta/Hoy.jsx');
  const son = await import('../web/src/logica/sonido.js');
  check(d.includes("const tocar = () => { vibrar('elegir', { sonido: false }); sonarFBE('entrar'); };") && son.SONIDOS.entrar.interfaz === true && son.SONIDOS.entrar.notas().length === 2 && son.SONIDOS.entrar.notas().every(([f, , dura]) => f < 520 && dura < 0.5),
    '(431) al tocar, un toque en la mano y, solo con «Sonidos de la interfaz», la firma de la app: dos notas graves, medio segundo');
  check(d.includes("if (saliendo || soloBotones() || e.pointerType === 'mouse' || !e.isPrimary || window.innerHeight - e.clientY < 28) return;") && d.includes("const entra = e.type === 'pointerup' && (-d.dy > window.innerHeight * 0.2 || d.v < -0.55);")
    && d.includes('data-sin-deslizar=""') && css.includes('.bdia:not(#n):not(#n):not(#n), .bdia-cuerpo:not(#n):not(#n):not(#n) { touch-action: none; }'),
    '(432) deslizar hacia arriba también entra (ni desde el borde de abajo, ni con «Solo botones»); si no llega, vuelve');
  check(d.includes("r.dataset.llegaHoy = ''") && css.includes('html[data-llega-hoy] .hero-dia { animation: ini-llega') && css.includes('.bdia:not(#n):not(#n):not(#n)::after { content: ""; position: absolute; top: 100%;'), '(435 y 444) Hoy llega por tiempos mientras el telón sube, y la noche se deshace bajo su borde');
  const aj = await import('../web/src/ui/ajustes.js');
  check(aj.normalizarAjustes({}).bienvenida === 'siempre' && aj.normalizarAjustes({ bienvenida: 'algo' }).bienvenida === 'algo' && aj.normalizarAjustes({ bienvenida: 'x' }).bienvenida === 'siempre' && aj.normalizarAjustes({}).bienvenidaPortada === false
    && b.includes("decidida.current = !toca || modo === 'nunca' ? false : deFuera ? 'franja' : modo === 'algo' ? 'espera' : true;") && leer('web/src/ui/Ajustes.jsx').includes("const OPCIONES_BIENVENIDA = [['siempre', 'Siempre'], ['algo', 'A veces'], ['nunca', 'Nunca']];"),
    '(438) «Bienvenida del día»: siempre (de serie), a veces o nunca');
  check(h.includes("masDia.resolver(!!hito || estreno || e.tipo === 'semana' || !c.algunaVez || (c.ultimoDia ? diasEntre(c.ultimoDia, hoy) >= 4 : true)") && b.includes('if (!hayAlgo && uid) guardar(claveVista(uid), hoyISO());'),
    'en «A veces», solo con algo que contar (un hito, un estreno, la semana completa, la vuelta, un récord o tu cumpleaños); si no, hoy ya no sale');
  check(d.includes("ajuste('bienvenidaPortada') ? imagenPortadaPerfil(leerPreferencia('fbe-portada-perfil', 'noche')) : null") && d.includes('const enVertical = !suya && vertical'), '(439) tu portada, de fondo de tu bienvenida, si lo pides (apagado de serie)');
  const con = (o) => arrancar({ fecha: new Date(2026, 10, 28, 10, 0), ...o }).attrs;
  check('data-de-fuera' in con({ busqueda: '?accion=sesion' }) && 'data-de-fuera' in con({ almohadilla: '#mensajes' }) && !('data-de-fuera' in con({})) && !('data-de-fuera' in con({ almohadilla: '#hoy' })) && !('data-de-fuera' in con({ almohadilla: '#atletas' }))
    && h.includes('{masDia.franja && <FranjaSaludo nombre={atleta.nombre} alAcabar={cerrarDia} />}') && /\.ini-franja\.ini-franja-fuera \{ grid-template-rows: 0fr; \}/.test(css),
    '(441) de un aviso, de un atajo o de un enlace: sin bienvenida; el saludo espera en Hoy, en una franja que se recoge sola');
  check(css.includes('@media (min-width: 900px) and (min-aspect-ratio: 1/1) {') && css.includes('grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);'), '(443) en horizontal, en tableta y en el ordenador, dos columnas');
  check(leer('web/src/ui/coach/CoachApp.jsx').includes("const t = { revisar: 'revisar', mensajes: 'mensajes', hoy: 'atletas', atencion: 'atletas' }[id]; if (t) ir({ tab: t });") && d.includes('class="ini-cifra-b" aria-label={'), '(448) en la del coach, cada ficha se toca y lleva a su cola');
  check(d.includes('{c.conociendo && <AroCuatro n={c.valor} />}') && h.includes('conociendo: !propio && esPorSuCuenta(atleta) && p.bloque?.nombre === NOMBRE_PRIMERAS_4 && semana.numero <= 4'), '(424) en las cuatro primeras semanas de FBE Esencial, su aro de cuatro tramos');
}

console.log('\n451-470 · La puerta y activar la cuenta (v0.294)');
{
  const e = leer('web/src/ui/Entrada.jsx'); const pz = leer('web/src/ui/Puerta.jsx'); const css = leer('web/src/puerta.css'); const app = leer('web/src/ui/App.jsx');
  const q = leer('web/src/ui/quien-entro.js'); const mv = leer('web/src/ui/app-movil.js');
  check(e.includes("const idPuerta = vista === 'activar' ? 'puerta-gimnasio' : 'puerta-lobo';") && e.includes('<Imagen key={idPuerta} id={idPuerta} clase="pta-fondo"') && css.includes('.pta-fondo:not(#n):not(#n):not(#n) { position: fixed; inset: 0;')
    && ['puerta-lobo', 'puerta-gimnasio', 'correo-enviado'].every((id) => leer('web/src/datos/imagenes.json').includes(`"${id}": {`)), '(451) la noche, a toda pantalla (el lobo bajo la luna; al activar, la puerta del gimnasio), con sus imágenes');
  check(e.includes("const nombre = esencial ? 'FBE Esencial' : 'FBE Equipo';") && e.includes('<div class="pta-marca"><Marca nombre={nombre} /></div>') && e.includes("{esencial ? 'Tu plan de fuerza y el registro de cada serie.' : 'Tu programa y el registro de cada serie.'}"), '(453) cada puerta, con su nombre y su frase');
  check(veces(e, '<Marco vista=') === 5 && e.includes('<Marco vista="vincular" esencial>\n        <PlanesEsencial ') && e.includes('function Marco({ vista = \'entrar\', esencial = false, alEnviar = null, fondoDeSiempre = false, children })'), 'las pantallas de la puerta (entrar, vincular, los planes de FBE Esencial en la app de iPhone, la contraseña nueva y el código), en el mismo marco');
  check(pz.includes('<label for={id} class="pta-etq">{etiqueta}</label>') && pz.includes('<span class="pta-ico" aria-hidden="true"><Trazo n={icono} /></span>') && css.includes('.pta-marco:focus-within > .pta-etq:not(#n):not(#n):not(#n), .pta-marco[data-lleno] > .pta-etq:not(#n):not(#n):not(#n) { transform: translateY(calc(-50% - var(--esp-12))) scale(.76);')
    && css.includes('.pta-entrada:-webkit-autofill ~ .pta-etq') && css.includes('.pta-entrada:autofill ~ .pta-etq'), '(454) los campos, con su icono y la etiqueta que sube al escribir, al entrar en el campo o cuando el móvil lo rellena solo');
  check(q.includes("const CLAVE_EMAIL = 'fbe-ultimo-email', CLAVE_PILA = 'fbe-ultimo-nombre';") && veces(q, 'localStorage.setItem(') === 2 && app.includes("if (backend.modo !== 'demo') apuntarQuien(backend.auth.sesion()?.user.email, estado.perfil?.nombre);")
    && app.includes('olvidarPortada(); olvidarQuien();') && leer('web/src/ui/atleta/PerfilMas.jsx').includes('try { olvidarQuien(); await backend.auth.salirEnTodos(); }'), '(455) el email y el nombre de pila de quien entró, y nada más: se apuntan al entrar (nunca en la demo) y se borran al cerrar sesión');
  check(e.includes("<h1>{deVuelta ? 'Vuelve a entrar' : 'Entra en tu cuenta'}</h1>") && e.includes("emailInicial={email || (deVuelta ? quien.email : '')} alCursorEnClave={deVuelta}") && e.includes('useEffect(() => { if (enfocar) { try { campo.current?.focus({ preventScroll: true }); }'), '(464) con la sesión caducada: «Vuelve a entrar», tu email ya puesto y el cursor en la contraseña');
  check(e.includes('<span class="pta-llena" aria-hidden="true" />') && e.includes("{hecho ? <Icono n=\"hecho\" /> : <span class=\"pta-entrar-t\">{ocupado ? 'Entrando…' : 'Entrar'}</span>}") && e.includes("c.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));")
    && e.includes("el.value = el.type === 'password' || de[i]?.autocomplete === 'current-password' ? ") && e.includes(".repeat(Math.min(largo, 24)) : String(de[i]?.value || '');") && e.includes('if (!caja || quieto()) return null;') && css.includes('@keyframes pta-baja { to { transform: translateY(112%); } }'),
    '(456) «Entrar» se llena y se vuelve ✓; la hoja baja en una copia sin identificadores ni contraseña (con «reducir movimiento», no hay copia)');
  check(e.includes("if (noSonLasClaves(err)) { setFallo((n) => n + 1); vibrar('aviso'); }") && e.includes("const noSonLasClaves = (err) => err?.codigo === 'invalid_credentials' ||") && pz.includes("el.classList.add('pta-tiembla');") && !/setPassword\(''\)/.test(e), '(457) si la contraseña no es (y no por otra cosa): tiembla, un toque en la mano y lo escrito se queda');
  check(e.includes("<Icono key={ver ? 'abierto' : 'cerrado'} n={ver ? 'ojo' : 'ojo-abierto'} />") && e.includes('class="ayuda alta-mayus pta-pastilla" role="status"') && css.includes('.pta-ojo-vivo > svg:not(#n):not(#n):not(#n) { animation: pta-parpadea'), '(458) el ojo, con su gesto, y el aviso de las mayúsculas, en pastilla');
  check(e.includes("<h1>{hecho ? 'Revisa tu correo' : 'Recupera tu contraseña'}</h1>") && e.includes('<Reenviar alReenviar={() => backend.auth.recuperar(email.trim())} />') && pz.includes("{espera > 0 ? `Reenviar el enlace (${espera} s)` : 'Reenviar el enlace'}") && pz.includes("style={espera > 0 ? { '--pta-queda': String(espera / segundos) } : undefined}")
    // (16/12/2026, la llegada a FBE Esencial: y el «Revisa tu correo» con el código, con su dibujo y sus dos pasos)
    && veces(e, '<DibujoCorreo />') === 3 && veces(e, '<li><Icono n=') === 5, '(459) «Revisa tu correo»: su dibujo, los pasos uno debajo de otro y «Reenviar el enlace» con su cuenta atrás');
  check(pz.includes('<span class="pta-diez" aria-hidden="true" data-ok={hechos >= 10 ? \'\' : undefined}>') && e.includes("{nueva && <DiezPuntos n={valor.length} />}{ayuda}") && css.includes('.pta-punto:not(#n):not(#n):not(#n) { box-sizing: border-box;') && css.includes('.pta-punto-si:not(#n):not(#n):not(#n) { border-color: var(--morado); background: var(--morado); }'), '(460) el requisito de la contraseña nueva se va marcando: el punto vacío es un aro y el lleno, un disco');
  check(e.includes('<Casillas id="sp-codigo" valor={codigo} alCambiar={(v) => setCodigo(v.replace(/\\D/g, \'\').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code"') && pz.includes('<span class="pta-casillas-fila" aria-hidden="true">') && css.includes('.pta-casillas-campo:not(#n):not(#n):not(#n) { position: absolute; inset: 0;'), '(461) el código de dos pasos, en seis casillas grandes sobre un solo campo de verdad (el que rellena el móvil y recibe lo pegado)');
  check(css.includes('@media (min-width: 900px) and (min-aspect-ratio: 1/1) {') && css.includes('.pta-fondo:not(#n):not(#n):not(#n) { right: 50%; width: 50%; object-position: 50% 8%; transform-origin: 100% 20%; }'), '(462) en el ordenador, dos mitades');
  check(e.includes('<span class="pta-cinta">Demo</span>') && pz.includes('<button class="persona pta-persona" onClick={alEntrar}>') && pz.includes("style={{ '--av': `var(--av-${avatarDe(nombre)})` }}"), '(463) la demo: su cinta y cada persona en su ficha, con el avatar de su color');
  check(mv.includes("t.className = 'pta-cae';") && app.includes('salir: async () => { caeLaNoche();') && css.includes('@media (prefers-reduced-motion: reduce) { .pta-cae:not(#n):not(#n):not(#n) { display: none; } }'), '(465) al cerrar sesión, la noche cae y vuelve la puerta (con «reducir movimiento», no)');
  const { formaDelCodigo } = await import('../web/src/ui/entrada-codigo.js');
  check(formaDelCodigo('fbe marta 7k3pq') === 'FBE-MARTA-7K3PQ' && formaDelCodigo('fbemarta7k3pq') === 'FBE-MARTA-7K3PQ' && formaDelCodigo('fbem') === 'FBE-M' && formaDelCodigo('fbe-') === 'FBE-' && formaDelCodigo('xyz12') === 'XYZ12' && formaDelCodigo('fbe-marta', false) === 'FBE-MARTA' && formaDelCodigo('fbem', false) === 'FBEM'
    && e.includes('{vale && <span class="pta-vale" aria-hidden="true"><Icono n="hecho" /></span>}'), '(466) el código de la invitación se pone solo en su forma (mayúsculas y guiones) al escribirlo al final o al pegarlo; al completarlo, su ✓ dorado');
  check(e.includes("const hola = conCodigo && nombreDicho ? nombreDePila(nombreDicho) : '';") && e.includes('{hola && <p class="pta-hola" role="status">Hola, {hola}</p>}') && e.includes('onBlur={() => setNombreDicho(f.nombre.trim())}'), '(467) «Hola, Marta», con el nombre que escribes (la app no pregunta a nadie por tu código antes de crear la cuenta)');
  check(e.includes("const PASOS_ACTIVAR = ['Código', 'Contraseña', 'Listo'];") && e.includes('const hechos = confirmar ? 3 : conCuenta && f.privacidad ? 3 : conCuenta ? 2 : conCodigo ? 1 : 0;') && e.includes("<div class=\"pila\" style={alto ? { minHeight: `${alto}px` } : undefined}>"), '(468) los pasos de activar, en tres tramos; y «Revisa tu correo» guarda el alto del formulario');
  check(e.includes('{esencial && <p class="lema pta-encuentras">Tu plan de fuerza y el registro de cada serie.</p>}'), '(469) con el enlace de FBE Esencial, lo que vas a encontrar, en una línea');
  check(e.includes("{fallido?.estado === 'usado' && <button type=\"button\" class=\"btn btn-peq\" onClick={salir}><Icono n=\"salir\" /> Cerrar sesión</button>}") && e.includes("{fallido?.esencial && fallido?.estado === 'caducado' && <a class=\"btn btn-peq\" href={`mailto:${CORREO_CONTACTO}`}>")
    && e.includes("case 'usado': return 'Ese código ya se usó para activar una cuenta. Si fuiste tú, cierra la sesión y entra con el email con el que la activaste.';"), '(470) si el código no vale o está usado: qué ha pasado y, al lado, lo que se puede hacer');
  check(!/[^\x00-\x7f]/.test(css) && veces(css, 'box-shadow:') === 2 && !/font-size:\s*[0-9.]/.test(css), 'los estilos de la puerta: solo ASCII, sin sombras ni tamaños de letra a mano');
}

console.log('\n471-492 · La primera vez, llegar de fuera y los detalles (v0.295)');
{
  const b = leer('web/src/ui/atleta/Bienvenida.jsx'); const pv = leer('web/src/ui/atleta/PrimeraVez.jsx'); const css = leer('web/src/primera.css'); const h = leer('web/src/ui/atleta/Hoy.jsx');
  const e = leer('web/src/ui/Entrada.jsx'); const d = leer('web/src/ui/BienvenidaDia.jsx'); const ini = leer('web/src/inicio.css'); const aa = leer('web/src/ui/atleta/AtletaApp.jsx'); const app = leer('web/src/ui/App.jsx');
  check(b.includes("export const Bienvenida = perezoso(() => import('./PrimeraVez.jsx'), 'Bienvenida', { mientras });") && b.includes("export const Pantallas = perezoso(() => import('./PrimeraVez.jsx'), 'Pantallas', { mientras });") && !b.includes('const DIBUJOS') && pv.includes('const DIBUJOS = {')
    && b.includes('return <div class="bienvenida prm-espera" role="dialog" aria-modal="true" aria-busy="true" aria-label="Cargando" />;') && b.includes("const tecla = (e) => { if (e.key === 'Escape') alTerminar?.(); };") && b.includes('const mientras = (p) => <Espera alTerminar={p.alTerminar} />;')
    && leer('web/src/ui/atleta/Hoy.jsx').includes("const pidePrimera = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-primera') === '1'; } catch { return true; } };"),
    'las pantallas de la primera vez (se ven una vez en la vida de una cuenta), en su trozo; mientras llega, la misma noche, que ya es una ventana (con nombre propio, «Cargando», para que por el de la bienvenida se encuentre la de verdad; Escape la salta); y en las pruebas, «Tu primera sesión te espera» solo si se pide');
  check(e.includes("if (document.querySelector('[data-bv], .bienvenida') || (!vieja?.isConnected && document.querySelector('.acceso-caja'))) return true;") && e.includes('return Date.now() - desde >= (nuevoAqui ? 900 : 150);'), '(471) de la puerta al «Hola, Inés», sin fotograma de Hoy: la noche espera a la bienvenida (un instante; 0,9 s como mucho en un móvil nuevo)');
  check(pv.includes("const conFoto = clave ? hayImagen(imagenPrimerosPasos(clave)) : p.dibujo?.type === Imagen;") && pv.includes("<div class={`bienvenida-dibujo ${conFoto ? 'con-foto prm-sangre' : 'prm-ficha'}`}>") && css.includes('-webkit-mask-image: linear-gradient(var(--oklab,) 180deg, var(--tinta) 68%, transparent); mask-image: linear-gradient(var(--oklab,) 180deg, var(--tinta) 68%, transparent);')
    && css.includes('.prm .prm-ficha:not(#n):not(#n):not(#n) { padding: var(--esp-12); border: var(--filo-fino) solid color-mix(in srgb, var(--blanco) 16%, transparent);'), '(472) los dibujos, a sangre (también los de FBE Esencial, que iban en un marco blanco); el de línea, de noche y en cristal');
  check(pv.includes("if (soloBotones() || e.pointerType === 'mouse' || !e.isPrimary || e.target.closest?.('button, a, input, select, textarea, label')) return;") && pv.includes('g.dx = borde ? dx * 0.3 : dx;') && pv.includes("el.classList.add('prm-vuelve');") && pv.includes('data-sin-deslizar=""')
    && pv.includes("{ultima ? 'Empezar' : 'Siguiente'}"), '(473) los pasos se pasan con el dedo, con rebote en los extremos (nunca con «Solo botones» ni empezando en un botón); el botón pasa de «Siguiente» a «Empezar»');
  check(css.includes('.prm .prm-cuerpo:not(#n):not(#n):not(#n) > * { animation: prm-entra var(--mov-lento) var(--curva-llega) both; }') && css.includes('@keyframes prm-entra { from { transform: translateX(var(--esp-32)); } }') && !/@keyframes prm-[a-z-]+ \{[^}]*opacity/.test(css), '(474) cada paso entra por tiempos, desplazándose (nunca por opacidad)');
  check(css.includes('min-width: calc(var(--esp-40) + var(--esp-4)); min-height: calc(var(--esp-40) + var(--esp-4));') && pv.includes('<button class="btn-texto bienvenida-saltar prm-saltar" onClick={alTerminar}>Saltar</button>'), '(475) «Saltar», a la vista pero discreto, con 44 px de toque');
  check(pv.includes('aria-label="Tu primera sesión te espera"') && pv.includes('<h2>Tu primera sesión te espera</h2>') && pv.includes('<Icono n="play" /> Empezar {sesion.titulo}</button>') && pv.includes('<button class="btn-texto prm-ver" onClick={alVer}>Ver mi día</button>') && pv.includes("lanzarConfeti({ vibracion: 'celebrar', momento: 'otros' })")
    && h.includes("alTerminar={() => { setBienvenidaVista(true); if (pidePrimera()) setVerPrimera(true); }}") && h.includes("{alVerPrimera && (e.tipo === 'entreno' && siguiente?.id && !esPorSuCuenta(atleta) ? ("), '(476) al acabar (si hoy hay sesión): «Tu primera sesión te espera», su ficha, un confeti y el botón que lleva a ella');
  check(leer('web/src/ui/atleta/Esencial.jsx').includes("if (tipoAntes.current === 'preparando' && e?.tipo && e.tipo !== 'preparando' && bloque) { setEstrena(true);") && css.includes('.hero-dia.prm-destapa:not(#n):not(#n):not(#n) { animation: prm-destapa var(--mov-pausado) var(--curva-llega) both; }'), '(477) en FBE Esencial, cuando la app acaba de preparar el plan, su ficha se destapa');
  check(app.includes("localStorage.setItem('fbe-instalada-nueva', '1');") && aa.includes("aviso('Ya está en tu móvil');") && aa.includes("localStorage.removeItem('fbe-instalada-nueva');"), '(479) la primera vez que se entra con la app ya instalada: «Ya está en tu móvil», una vez');
  const DN = await import('../web/src/ui/donde.js');
  check(DN.MINUTOS_DONDE === 15 && aa.includes('if (d && (!h || h === d.tab)) { vuelta.y = d.y; return d.tab; }') && aa.includes("!document.documentElement.hasAttribute('data-de-fuera') && !/[?&]accion=/.test(location.search)") && aa.includes("if ((e.type === 'pagehide' || document.visibilityState === 'hidden') && !dondeAhora.current.sesion) apuntarDonde(dondeAhora.current.tab, window.scrollY, undefined, atleta.id);") && aa.includes('tabInicial(TABS, propio ? null : vuelta.current, atleta.id)')
    && aa.includes("const pideDonde = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-donde') === '1'; } catch { return true; } };") && aa.includes("typeof document !== 'undefined' && pideDonde() &&")
    && app.includes('olvidarQuien(); olvidarDonde();'), '(484) volver donde estabas (antes de 15 minutos): la pestaña y la altura; de un aviso o de un atajo, a lo que ibas; con una sesión abierta no se apunta; se olvida al cerrar sesión');
  check(d.includes("const saludo = cumple ? '¡Feliz cumpleaños,' : cuantoTiempo ? 'Cuánto tiempo,' :") && d.includes("const mensajeVisible = cuantoTiempo ? 'Qué bien verte de vuelta. Tu plan te espera donde lo dejaste.' :") && d.includes('{cuantoTiempo && <Imagen id="cuanto-tiempo" clase="ini-tiempo"')
    && d.includes('? { ...paraPanel, ultimoDia: null, haceMucho: true, primeraVez: false, record: null } : paraPanel;') && leer('web/src/datos/imagenes.json').includes('"cuanto-tiempo": {'), '(486) tras un mes o más sin abrir: «Cuánto tiempo, Ana», su dibujo, lo que te espera y ninguna cifra');
  check(d.includes('const aniversario = anios && alVerAnio ? { texto: fraseAniosEnFBE(anios),') && d.includes('<button type="button" class="ini-anio-b" onClick={aniversario.alVer}>Ver tu año <Icono n="derecha" /></button>') && h.includes("sessionStorage.setItem('fbe-perfil-ir', 'estadisticas');")
    && leer('web/src/ui/atleta/PerfilSocial.jsx').includes("return v === 'estadisticas' ? v : 'resumen';"), '(487) el día del aniversario: su ficha dorada y «Ver tu año», que lleva a «Tu año», en tu perfil');
  check(d.includes("l.classList.add('ini-lobo-luz'); vibrar('elegir');") && ini.includes('@keyframes ini-lobo-luz {'), '(490) el lobo de la bienvenida responde: al tocarlo, se enciende un instante');
  check(d.includes("data-tarde={horaDelMovil() >= 22 || horaDelMovil() < 6 ? '' : undefined}") && ini.includes('.bdia[data-tarde] .bdia-fondo:not(#n):not(#n):not(#n) { filter: brightness(.8) saturate(.92); }') && ini.includes(':root[data-calida] .bdia .bdia-fondo:not(#n):not(#n):not(#n) { filter: brightness(.78) sepia(.22) saturate(.95); }'), '(492) de 22:00 a 6:00, la bienvenida con menos luz; con «Luz cálida de noche», cálida');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(css) && !/box-shadow:\s*(?!none)\S/.test(css), 'los estilos de la primera vez: solo ASCII, sin sombras ni tamaños de letra a mano');
}

console.log('\n493-500 · El remate de la tanda I (v0.296)');
{
  const g = leer('web/src/ui/HojaGestos.jsx'); const e = leer('web/src/ui/Entrada.jsx'); const t = leer('test/e2e.test.mjs'); const ll = leer('test/e2e-llegadas.mjs');
  const { NOVEDADES } = await import(raiz('web/src/novedades.js'));
  check(g.includes("['arriba', 'La bienvenida del día', 'Desliza hacia arriba para entrar. O toca «Empezar».'],") && g.includes("['derecha', 'La primera vez', 'Desliza de lado para pasar de paso. O «Siguiente».'],") && g.includes("['luna', 'El lobo', 'En la bienvenida, tócalo y se enciende un instante.'],"),
    '(498) «Gestos» recoge los de la entrada: deslizar hacia arriba en la bienvenida, pasar la primera vez con el dedo (cada uno con su botón) y tocar al lobo');
  const frases = NOVEDADES['0.296']?.atleta || [];
  check(frases.length === 1 && frases[0].length <= 140 && /^En Ajustes/.test(frases[0]) && !NOVEDADES['0.296'].coach, `(498) «Novedades» lo cuenta en una frase, empezando por su sitio (${frases[0]?.length} caracteres)`);
  check(t.includes("if (parte('v0.296: las llegadas')) try {") && ['En frío', 'La bienvenida del día y la vuelta', 'Desde un aviso y desde el atajo', 'Con la app guardada y sin red', 'La primera vez', 'El coach'].every((x) => ll.includes(`// ---------- ${x}`)),
    '(496) cada llegada tiene su prueba de punta a punta: en frío, la bienvenida y la vuelta, desde un aviso y desde el atajo, con la app guardada y sin red, la primera vez y el coach');
  check(e.includes("if (nombre) el.setAttribute('aria-label', nombre);") && e.includes("c.setAttribute('inert', '');") && e.includes("t.setAttribute('aria-hidden', 'true');"),
    'la copia de la hoja que baja al entrar: inerte, oculta al lector y con el nombre de cada campo (sin su identificador, la etiqueta ya no lo nombra)');
  const m = leer('web/src/ui/marca-pagina.js'); const d = leer('web/src/ui/BienvenidaDia.jsx'); const ini = leer('web/src/inicio.css');
  check(m.includes("const TAPAN = ['hay-velo', 'hay-tapa', 'hay-bienvenida'];") && m.includes("closest?.('.capa, [data-bv]')") && !m.includes("'.capa, .bdia'") && d.includes("useMarcaPagina('hay-bienvenida');"),
    '(495) con la bienvenida encima, lo que late en Hoy se para (y lo suyo no: se mira por su atributo, sin nombrar su clase en el arranque)');
  check(leer('web/src/diseno.css').includes('html.hay-bienvenida .banda-conexion.sin-red svg { animation-play-state: paused; }'), '(495) y el icono de «Sin conexión», también');
  check(/\.bdia \.ini-tiempo:not\(#n\):not\(#n\):not\(#n\) \{[^}]*margin-top: var\(--esp-8\);/.test(ini), '(495) el dibujo de «Cuánto tiempo», con su aire encima');
}

console.log('\nv0.297 · El logo definitivo: los iconos y el emblema de la carga');
{
  const { icono, pestana, ARCHIVOS, PESTANAS, GLIFOS } = await import('../scripts/iconos.mjs');
  const { readFileSync, existsSync } = await import('node:fs');
  const medida = (f) => { const b = readFileSync(raiz(`web/iconos/${f}`)); return b.subarray(1, 4).toString() === 'PNG' ? b.readUInt32BE(16) : 0; };
  check(ARCHIVOS.length === 15 && ARCHIVOS.every(([f, px]) => existsSync(raiz(`web/iconos/${f}`)) && medida(f) === px) && ARCHIVOS.filter(([f]) => f.startsWith('atajo-')).length === 7 && Object.keys(GLIFOS).length === 6,
    'los quince PNG salen de un solo guion (el icono de las dos apps, el de Android y los siete atajos), cada uno a su medida');
  check(PESTANAS.every(([f, o]) => leer(`web/iconos/${f}`) === pestana(o)) && veces(pestana(), LOBO_D) === 1 && !pestana().includes('<filter') && pestana().length < 14000,
    'el de la pestaña (icono.svg y esencial.svg): la cabeza sola, con el trazado una vez, sin filtros y ligero');
  const svg = icono({ tema: 'equipo' }), es = icono({ tema: 'esencial' });
  check(veces(svg, 'cx="512" cy="512.0" r="420.0"') > 3 && svg.replace(/id="q\d+/g, '').length === es.replace(/id="q\d+/g, '').length && svg !== es,
    'la luna, centrada en el icono y al 82 % de su ancho; FBE Esencial sale de la misma geometría (solo cambian los colores)');
  check(icono({ zona: 0.84 }).includes('r="352.8"') && icono({ glifo: 'sesion', talla: 'pequena' }).includes(GLIFOS.sesion) && !/<g fill="url\(#q\d+w\)">/.test(icono({ glifo: 'sesion', talla: 'pequena' })) && /<g fill="url\(#q\d+w\)">/.test(icono()),
    'en Android, la luna dentro del círculo que siempre se ve; los atajos, la misma luna con su dibujo en vez del lobo');
  const b = leer('scripts/build.mjs'); const css = estiloPortada();
  check(!b.includes("icono('icono.svg'") && !b.includes("icono('esencial.svg'") && b.includes("icono('icono-512.png', '512x512', 'any'), icono('icono-maskable-512.png', '512x512', 'maskable')"),
    'los .svg (la pestaña) ya no van en la lista de iconos del móvil');
  check(OJOS_LOBO[0][0] === 487.5 && OJOS_LOBO[1][0] === 767.5 && OJOS_LOBO.every((o) => o[1] === 585.5) && veces(marcadoPortada, 'fill="url(#pl-i)"') === 2 && marcadoPortada.includes('<use href="#fbe-lobo" fill="url(#pl-o)"/>') && marcadoPortada.includes('<clipPath id="pl-c"><use href="#fbe-lobo" clip-rule="evenodd"/></clipPath>'),
    'en la carga, la cabeza es un cuerpo sólido (el mismo trazado, sin huecos) y cada ojo va en su cuenca, recortado por el dibujo');
  check(css.includes('#portada .portada-luna{position:absolute;left:50%;top:45.97%;width:132.4%;') && css.includes('#portada .portada-luna b{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle closest-side,transparent 90.5%,') && css.includes('#portada .portada-luna::after{content:"";position:absolute;inset:-7%;')
    && css.includes('@media (max-height:620px){#portada .portada-luna::after{display:none}}') && css.includes('html[data-ligero] #portada .portada-lobo-sombra{display:none}'),
    'la luna de la carga: centrada en la mirada, con su limbo de luz (que sigue la fase), su corona fina (fuera en pantallas bajas) y sin la sombra del pelo en los móviles lentos');
  const { NOVEDADES } = await import(raiz('web/src/novedades.js'));
  const fr = NOVEDADES['0.297']?.atleta || [];
  check(fr.length === 3 && fr.every((x) => x.length <= 140) && /^En el móvil/.test(fr[0]) && /^Al abrir la app/.test(fr[1]) && /^En el iPhone/.test(fr[2]) && /No hace falta/.test(fr[2]),
    '«Novedades» lo cuenta en tres frases; la del iPhone no pide quitar la app (se perdería lo guardado en ese móvil)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
