// (fluidez de los mensajes y del teclado, 20/12/2026) Lo que hacía ir a tirones el chat largo, que no vuelva: la lista que
// se repintaba en cada tecla, las animaciones que dejaban cientos de capas vivas, los selectores que recalculaban el chat
// entero al enviar y lo que repintaba en cada fotograma al desplazar. Y el teclado del sistema en la app de iPhone 1.0.9
// (teclado-nativo.js). Uso: node test/fluidez.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const src = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');
const chat = src('ui/Chat.jsx');
const css = (f) => src(f).replace(/\/\*[\s\S]*?\*\//g, '');

console.log('\nAl escribir, la lista no se vuelve a pintar');
const memo = chat.match(/const listaPintada = useMemo\(\(\) => ([\s\S]*?), \[([^\]]*)\]\);/);
check(!!memo && /grupos\.map\(/.test(memo[1]) && /gruposMosaico\(g\.items/.test(memo[1]), 'la lista de días y burbujas va memorizada (listaPintada)');
check(!!memo && !/\btexto\b/.test(memo[2]) && ['grupos', 'agrupado', 'porId', 'buscando', 'consulta', 'actualId', 'resaltada', 'seleccion', 'sep?.id', 'sinLeerDelOtro'].every((d) => memo[2].includes(d)),
  'y depende de lo que usan las burbujas, no de lo que se escribe');
check(/\) : listaPintada\}/.test(chat) && !/\) : grupos\.map\(\(g\) =>/.test(chat), 'y se pinta la memorizada');
check(/function PildoraDia\(\)/.test(chat) && /<PildoraDia \/>/.test(chat) && !/const \[pildora, setPildora\] = useState[\s\S]{0,400}export function Chat/.test(chat), 'la píldora del día tiene su propio estado (no repinta el chat al salir y al irse)');
check(/while \(a <= b\)/.test(chat.slice(chat.indexOf('function PildoraDia'))), 'y busca el día por mitades');

console.log('\nLa caja de escribir');
const aj = chat.slice(chat.indexOf('function ajustarAlto'), chat.indexOf('function useCambio'));
check(/_fbeMax/.test(aj) && /_fbeMaxClave !== clave/.test(aj), 'el tope de 6 líneas se mide una vez por tamaño de letra');
check(/const crece = /.test(aj) && /if \(crece\) \{\s*if \(el\.scrollHeight > el\.clientHeight/.test(aj), 'al escribir, el alto solo se toca si ya no cabe');
check(/classList\.toggle\('desborda'/.test(aj) && /\.chat-area\.desborda:focus/.test(src('mensajes-a.css')), 'el degradado de arriba, solo cuando hay más texto del que se ve');

const msjA = src('mensajes-a.css');
check(/\.chat-campo \.chat-area:focus \{ outline: none; box-shadow: none; \}/.test(src('estilos.css')), 'dentro de la pastilla, la caja no lleva su propio aro (asomaba como dos rayas a los lados)');
check(/\.chat-escribir \.btn-icono \{ width: 42px; height: 42px; \}\n\.chat-escribir \.btn-icono:not\(\.btn-primario\) \{ color: var\(--tinta-2\); \}/.test(src('estilos.css')), 'la flecha de enviar y el micro, claros sobre el morado');
check(/estrecho\(\) \? 'Escribe…'/.test(chat) && /enOrdenador\(\) \? `Escribe a \$\{primerNombre\}… \(«\/» para tus respuestas\)` : `Escribe a \$\{primerNombre\}…`/.test(chat),
  'el texto de ayuda cabe en una línea (el «/» de las respuestas, solo con teclado de ordenador; en pantallas estrechas, «Escribe…»)');

console.log('\nAnimaciones que no dejan capas vivas');
const todo = ['estilos.css', 'mensajes-a.css', 'diseno.css'].map(css).join('\n');
const reglas = todo.split('}').map((r) => r.trim());
const conBoth = (sel) => reglas.some((r) => { const [s, d] = r.split('{'); return d && sel.test(s) && /animation:[^;]*\bboth\b/.test(d); });
check(!conBoth(/\.visto\b/) && !conBoth(/\.burbuja-reacciones/) && !conBoth(/\.burbuja-estrella/) && !conBoth(/\.burbuja\.nueva/) && !conBoth(/\.chat-enviar/), 'ni ✓✓, ni reacciones, ni estrellas, ni la burbuja nueva, ni el botón de enviar se quedan rellenando («both»)');
check(!reglas.some((r) => { const [s, d] = r.split('{'); return d && /\.visto\.leido/.test(s) && /animation:/.test(d); }), 'el ✓✓ leído no salta (solo cambia de color)');
check(reglas.some((r) => /\.burbuja-reacciones\.salta/.test(r) && /animation:/.test(r)) && !reglas.some((r) => { const [s, d] = r.split('{'); return d && /\.burbuja-reacciones(?!\.salta)(?![\w-])/.test(s) && !/\.salta/.test(s) && /animation:\s*(?!none)/.test(d); }), 'la reacción solo salta con la clase «salta»');
check(/function useCambio\(valor\)/.test(chat) && /saltaReaccion = useCambio\(/.test(chat) && /burbuja-reacciones \$\{saltaReaccion \? 'salta' : ''\}/.test(chat) && /burbuja-estrella \$\{saltaEstrella \? 'salta' : ''\}/.test(chat), 'y «salta» solo si cambia con el chat abierto (no al abrirlo, en todas)');
check(/\.conversacion \.conv-n[^{]*\{ animation: reaccion-salta [^;]*backwards; \}/.test(msjA), 'el número de sin leer de la lista del coach, igual (y acaba en su tamaño)');
check(/@keyframes reaccion-salta \{ 0% \{ transform: scale\(\.4\); \} 70% \{ transform: scale\(1\.15\); \} 100% \{ transform: scale\(1\); \} \}/.test(src('estilos.css')) && !/@keyframes reaccion-salta/.test(src('diseno.css')) && /@keyframes reaccion-crece/.test(src('diseno.css')), 'su animación acaba en el tamaño normal (la de la comunidad, que acaba más grande, ya no se llama igual y no la pisa)');
check(/\.medio-chat-hueco \{[^}]*animation: sil-brillo 1\.4s ease-in-out 3;/.test(src('estilos.css')), 'el brillo de la foto que aún no ha llegado: tres pasadas y quieto');

console.log('\nAl desplazar y al enviar, nada recalcula el chat entero');
check(/html\.hay-chat-lista \.temporada-capa i \{ animation-play-state: paused; \}/.test(src('belleza.css')), 'la nieve de la temporada, quieta en el chat');
check(/html\.hay-chat-lista \.tabs-flota::after, html\.hay-chat-lista \.tabs-pildora::after \{ content: none; \}/.test(src('vista-c.css')), 'el reflejo ligado al desplazamiento, fuera en el chat');
check(/@property --chat-barra-alto\{syntax:'\*';inherits:false\}/.test(src('estilos.css')), 'el alto de la caja (--chat-barra-alto) no se hereda');
const todasCss = ['estilos.css', 'mensajes-a.css', 'diseno.css', 'visual.css', 'belleza.css', 'vista-c.css', 'pulido.css'].map(css).join('\n');
check(!/\.chat(?![\w-])[^{},]*:has\(/.test(todasCss) && /\.chat\.con-fijado \.chat-dia-flotante/.test(todasCss) && /\$\{vigente \? 'con-fijado' : ''\}/.test(chat), 'sin :has() en el chat (lo fijado, con la clase «con-fijado»)');
check(!/\[class\*="cifra"\] \.v/.test(css('visual.css')) && /:is\(\.num, \.marcador, \.v\) \{ font-variant-numeric: tabular-nums; \}/.test(css('visual.css')), 'sin «[class*="cifra"] .v» (cualquier cambio de clase recalculaba todo lo de dentro)');
check(/<div class="chat-flotantes" style="display:contents">[\s\S]*class=\{`chat-volver[\s\S]*class=\{`chat-abajo[\s\S]*<\/div>/.test(chat) && /class="chat-flotantes" style="display:contents"/.test(chat), '«⌄» y «Volver» van y vienen dentro de su caja');
check(/if \(!cambia && primeraVez === false\) return;/.test(chat), '--teclado solo se toca cuando cambia');

console.log('\nLas demás cajas de texto crecen con lo escrito');
{
  const { altoQueCabe } = await import('../web/src/ui/pulido.js');
  check(altoQueCabe({ scrollHeight: 200, clientHeight: 88, offsetHeight: 90 }, 320) === 202, 'si el texto no cabe, la caja crece hasta lo que ocupa (con su borde)');
  check(altoQueCabe({ scrollHeight: 900, clientHeight: 88, offsetHeight: 90 }, 320) === 320, 'hasta el 40 % de la pantalla; después, se desplaza dentro');
  check(altoQueCabe({ scrollHeight: 88, clientHeight: 88, offsetHeight: 90 }, 320) === null && altoQueCabe({ scrollHeight: 400, clientHeight: 318, offsetHeight: 320 }, 320) === null, 'si cabe, o si ya está en el tope, no se toca');
  const pul = src('ui/pulido.js');
  check(/instalarCajasQueCrecen\(d\);/.test(pul) && /fieldSizing === 'content'/.test(pul) && /data-alto-fijo/.test(pul) && /rows=\{1\} data-alto-fijo/.test(chat) && !/chat-area/.test(pul.replace(/\/\/.*$/gm, '')), 'en toda la app, menos la del chat (data-alto-fijo: tiene lo suyo), las que crecen solas (field-sizing) y las marcadas');
}

console.log('\nEl teclado del sistema (app de iPhone 1.0.9)');
const nativo = await import('../web/src/ui/teclado-nativo.js');
const crearDoc = () => {
  const attrs = new Map(), props = new Map();
  return { documentElement: { setAttribute: (k, v) => attrs.set(k, v), removeAttribute: (k) => attrs.delete(k), hasAttribute: (k) => attrs.has(k), style: { setProperty: (k, v) => props.set(k, v), getPropertyValue: (k) => props.get(k) } }, attrs, props };
};
const crearWin = () => { const evs = []; return { evs, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } }, dispatchEvent: (e) => evs.push(e) }; };
const crearPlugin = () => { const l = {}, llamadas = []; return { l, llamadas, addListener: (n, f) => { l[n] = f; return Promise.resolve({ remove() {} }); }, setResizeMode: (o) => { llamadas.push(['modo', o.mode]); return Promise.resolve(); }, setAccessoryBarVisible: (o) => { llamadas.push(['barra', o.isVisible]); return Promise.resolve(); } }; };
const conCapacitor = (plataforma, plugins) => { globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => plataforma, Plugins: plugins }; };
{
  nativo._reiniciarTecladoNativo();
  delete globalThis.Capacitor;
  const d = crearDoc(), w = crearWin();
  check(nativo.instalarTecladoNativo({ doc: d, win: w }) === false && nativo.tecladoNativo().activo === false, 'en el navegador (sin plugin), no hace nada');
}
{
  nativo._reiniciarTecladoNativo();
  const K = crearPlugin();
  conCapacitor('ios', { Keyboard: K });
  nativo.barraTeclado(false);   // (el chat lo pide antes de que arranque)
  const d = crearDoc(), w = crearWin();
  check(nativo.instalarTecladoNativo({ doc: d, win: w }) === true && nativo.tecladoNativo().activo, 'en la app de iPhone con el plugin, se activa');
  check(K.llamadas.some(([k, v]) => k === 'modo' && v === 'native'), 'la vista se encoge hasta el teclado (modo «native», puesto desde la web)');
  check(K.llamadas.some(([k, v]) => k === 'barra' && v === false), 'y lo que pidió el chat antes de arrancar (sin la barra de flechas) se aplica');
  K.l.keyboardWillShow({ keyboardHeight: 336.4 });
  check(d.attrs.has('data-teclado-sistema') && !d.attrs.has('data-teclado') && !d.props.has('--teclado') && nativo.tecladoNativo().abierto && nativo.tecladoNativo().alto === 336, 'al empezar a abrirse: data-teclado-sistema (y nada de data-teclado ni --teclado, que son de lo que tapa el teclado y del teclado de números)');
  check(w.evs.length === 1 && w.evs[0].type === 'fbe-teclado' && w.evs[0].detail.abierto === true, 'y avisa con «fbe-teclado» (el chat sigue abajo si lo estaba)');
  K.l.keyboardWillHide();
  check(!d.attrs.has('data-teclado-sistema') && !nativo.tecladoNativo().abierto && w.evs[1]?.detail.abierto === false, 'al empezar a cerrarse, fuera');
  nativo.barraTeclado(true);
  check(K.llamadas.at(-1)[0] === 'barra' && K.llamadas.at(-1)[1] === true, 'al salir del chat, la barra vuelve (los formularios la usan)');
  check(nativo.instalarTecladoNativo({ doc: d, win: w }) === true && Object.keys(K.l).length === 2, 'instalarlo dos veces no duplica nada');
  const volver = nativo.sinBarraTeclado();
  check(K.llamadas.at(-1)[1] === false, 'en un buscador, sin la barra de flechas');
  volver();
  check(K.llamadas.at(-1)[1] === true, 'y al cerrarlo, como estaba');
  nativo.barraTeclado(false); nativo.sinBarraTeclado()();
  check(K.llamadas.at(-1)[1] === false, 'con un chat debajo, sigue sin ella');
}
{
  nativo._reiniciarTecladoNativo();
  const K = crearPlugin();
  conCapacitor('android', { Keyboard: K });
  check(nativo.instalarTecladoNativo({ doc: crearDoc(), win: crearWin() }) === false && K.llamadas.length === 0, 'en Android, nada (sigue como estaba)');
}
delete globalThis.Capacitor;
check(/instalarTecladoNativo\(\)/.test(src('ui/app-arranque.js')), 'se instala al arrancar la app');
{
  // (22/12/2026) el anillo del foco, solo con un teclado de verdad
  const { instalarFoco } = await import('../web/src/ui/app-arranque.js');
  const at = new Set(), oye = {};
  instalarFoco({ documentElement: { setAttribute: (k) => at.add(k), removeAttribute: (k) => at.delete(k) }, addEventListener: (n, f) => { oye[n] = f; } });
  const nada = at.has('data-sin-teclas'); oye.keydown({ key: 'Escape', isTrusted: true }); oye.keydown({ key: 'Tab', isTrusted: false }); const sigue = at.has('data-sin-teclas');
  oye.keydown({ key: 'Tab', isTrusted: true }); const con = !at.has('data-sin-teclas'); oye.pointerdown();
  check(nada && sigue && con && at.has('data-sin-teclas') && /html\[data-sin-teclas\] :focus-visible:not\(input, textarea/.test(src('estilos.css')), 'en la app, el anillo del foco solo con Tab o flechas; al tocar la pantalla, fuera');
}
check(/:root\[data-teclado-sistema\] \.app \.tabs \{ display: none; \}/.test(src('estilos.css')) && /if \(e\?\.detail\?\.abierto\) \{ raizDoc\.style\.setProperty\('--teclado', '0px'\); raizDoc\.dataset\.teclado = ''; \}/.test(chat), 'con el teclado del sistema, el menú de abajo se esconde en toda la app y, en el chat, la caja va pegada abajo (data-teclado con --teclado a 0)');
check(/hasAttribute\('data-teclado-sistema'\)/.test(chat), 'y arrastrar el chat hacia abajo también lo cierra');
check(/window\.addEventListener\('fbe-teclado', alTeclado\)/.test(chat) && /barraTeclado\(false\)/.test(chat) && /barraTeclado\(true\)/.test(chat) && /if \(tecladoNativo\(\)\.activo\) \{/.test(chat), 'el chat: sin la barra, sigue abajo al abrirse y no pisa data-teclado');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
