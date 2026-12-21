// (App Store, 15/12/2026) La tanda de La travesía y Aprende para la versión del App Store (doc del proyecto
// «claude/propuesta-travesia-aprende-app-store.md»): la lógica de cada una y que lo nativo está enganchado.
//   node test/app-store-mas.test.mjs
import { readFileSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('Aprende: «Sigue donde lo dejaste», la letra y las marcas de la barra');
{
  const L = await import('../web/src/logica/lectura.js');
  let pd = L.apuntarPorDonde({}, 'sueno', { p: 0.4, s: 2, st: 'Higiene del sueño' }, 1000);
  pd = L.apuntarPorDonde(pd, 'deload', { p: 0.6, s: 'ideas', st: '' }, 2000);
  check(L.guiaParaSeguir(pd, { ahora: 3000 }).clave === 'deload', 'la última abierta, a medias');
  check(L.guiaParaSeguir(pd, { ahora: 3000, leidas: ['deload'] }).clave === 'sueno', 'si ya está leída, la anterior');
  check(L.guiaParaSeguir(pd, { ahora: 3000, claves: ['otra'] }) === null, 'solo de las que puede ver');
  check(L.guiaParaSeguir(L.apuntarPorDonde({}, 'x', { p: 0.99 }, 1), { ahora: 2 }) === null && L.guiaParaSeguir(L.apuntarPorDonde({}, 'x', { p: 0.01 }, 1), { ahora: 2 }) === null, 'ni sin empezar ni acabada');
  check(L.guiaParaSeguir(pd, { ahora: 1000 + 31 * 86400000 }) === null, 'ni de hace más de 30 días');
  let muchas = {}; for (let i = 0; i < 70; i++) muchas = L.apuntarPorDonde(muchas, `g${i}`, { p: 0.5 }, i);
  check(Object.keys(muchas).length === 60 && 'g69' in muchas && !('g0' in muchas), 'como mucho 60 guías, las más recientes');
  check(L.textoLlevas(0.404) === 'Llevas el 40 %' && L.textoLlevas(0.001) === 'Llevas el 1 %', '«Llevas el 40 %»');
  check(L.escalaLetra(2) === 1.6 && L.escalaLetra(0.5) === 0.85 && L.escalaLetra(1.234) === 1.25 && L.textoEscala(1.2) === 'Letra al 120 %', 'la letra, de 85 % a 160 %, a pasos de 5');
  check(JSON.stringify(L.marcasSecciones([0, 100, 103, 500, 995], 1000)) === '[0.1,0.5]', 'las marcas: ni la primera, ni las pegadas, ni al final');
  const g = leer('web/src/ui/Guias.jsx'), l = leer('web/src/ui/lectura.jsx'), css = leer('web/src/vista-b.css');
  check(g.includes('<BarraLectura raiz={raiz} clave={clave} recordar />') && l.includes("CLAVE_POR_DONDE = 'fbe-guias-por-donde'") && g.includes('<SeguirLeyendo'), 'el lector apunta por dónde va y Aprende lo ofrece arriba');
  check(css.includes('--letra-lectura: ui-serif, "New York"') && css.includes('calc(var(--letra-17) * var(--lec-escala, 1))') && l.includes("el.addEventListener('touchmove', mueve, { passive: false })"), 'la letra de lectura del iPhone y el pellizco');
  check(leer('web/src/guias.css').includes('@supports (animation-timeline: view())') && leer('web/src/guias.css').includes('.lec-portada:not(#n) { animation: lec-portada-funde') && !css.includes('@keyframes lec-portada') && g.includes('portada-guia lec-portada'), 'la portada se funde al bajar, solo donde se puede y sin «reducir movimiento»');
  check(g.includes('tg-con-aro') && leer('web/src/guias.css').includes('conic-gradient(var(--morado) calc(var(--p, 0) * 360deg)'), 'el aro de lo leído en cada portada');
}

console.log('Aprende: enlaces (buscador del iPhone y compartir) y el glosario');
{
  const R = { ...(await import('../web/src/logica/aprende-ruta.js')), ...(await import('../web/src/logica/aprende-indice.js')) };
  const { GLOSARIO } = await import('../web/src/logica/apuntes.js');
  check(JSON.stringify(R.rutaAprende('aprende/guia/sueno/2')) === JSON.stringify({ tipo: 'guia', valor: 'sueno', seccion: 2 }) && R.rutaAprende('#aprende/guia/sueno/ideas').seccion === 'ideas', 'una guía, con su sección');
  check(R.rutaAprende('aprende/guia/../x') === null && R.rutaAprende('aprende/ficha/<script>') === null && R.rutaAprende('aprende/buscar/a') === null && R.rutaAprende('hoy') === null, 'lo raro no vale');
  check(R.rutaAprende('aprende/buscar/Repetici%C3%B3n%20m%C3%A1xima').valor === 'Repetición máxima', 'una palabra con tildes y espacios');
  check(R.enlaceAprende('guia', 'sueno', { protocol: 'capacitor:' }) === 'https://atletas.fuerzabasadaenevidencia.com/#aprende/guia/sueno'
    && R.enlaceAprende('ficha', 'ab', { protocol: 'https:', origin: 'https://x.es', pathname: '/' }) === 'https://x.es/#aprende/ficha/ab', 'el enlace que se comparte: en la app, el de la web de los atletas');
  const it = R.itemsAprende({ guias: [{ clave: 'sueno', titulo: 'Sueño', subtitulo: 'Dormir mejor' }], glosario: GLOSARIO, fichas: [{ id: '0b8e5a43-1111-2222-3333-444455556666', nombre: 'Sentadilla' }] });
  check(it[0].ruta === '#aprende/guia/sueno' && it.some((x) => x.ruta === '#aprende/buscar/RIR') && it.at(-1).ruta === '#aprende/ficha/0b8e5a43-1111-2222-3333-444455556666' && it.every((x) => x.ruta.length < 120), 'al buscador del iPhone: guías, glosario y fichas');
  check(R.itemsAprende({ fichas: Array.from({ length: 400 }, (_, i) => ({ id: `f${i}`, nombre: `F${i}` })) }).length === 300, 'como mucho 300');
  check(R.glosarioBuscado(GLOSARIO, 'rir')[0][0] === 'RIR' && R.glosarioBuscado(GLOSARIO, 'r').length === 0, 'el glosario, en el buscador de Aprende');
  const W = await import('../web/src/ui/widgets-app.js');
  check(W.pantallaDeEnlace('fbeequipo://ir/aprende/guia/sueno') === '#aprende/guia/sueno' && W.pantallaDeEnlace('fbeequipo://ir/aprende/buscar/Repetici%25C3%25B3n') === '#aprende/buscar/Repetici%C3%B3n'
    && W.pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/#aprende/guia/sueno/2') === '#aprende/guia/sueno/2' && W.pantallaDeEnlace('fbeequipo://ir/hoy') === '#hoy' && W.pantallaDeEnlace('fbeequipo://travesia') === '#travesia', 'los abre la app (del buscador, de un enlace o del widget)');
  const ap = leer('web/src/ui/atleta/AtletaApp.jsx');
  check(ap.includes("if (ap && tabs.some(([t]) => t === 'aprende')) { apuntarAprende(ap); return 'aprende'; }") && ap.includes("if (h === 'travesia') { pedirAbrirTravesia(); return 'hoy'; }"), 'y la app va a Aprende (o a Tu travesía)');
  check(leer('web/src/ui/app-extra.js').includes('quitar(K_APRENDE)'), 'al cerrar sesión, fuera del buscador del iPhone');
}

console.log('La travesía: colores vivos, postal de fondo, etapa en la pantalla bloqueada y vibración');
{
  const P = await import('../web/src/ui/atleta/travesia-pinta.js');
  check(P.aP3('#808080') === 'color(display-p3 0.502 0.502 0.502)' && P.aP3('#000') === 'color(display-p3 0 0 0)', 'los grises y el negro no cambian');
  const oro = /display-p3 ([\d.]+) ([\d.]+) ([\d.]+)/.exec(P.aP3('#ffd700')).slice(1).map(Number);
  check(oro[2] < 0.2 && oro[0] > 0.98, `el oro, más saturado en P3 (${oro.join(' ')})`);
  check(P.aP3('rgba(120,90,255,0.5)').endsWith(' / 0.5)') && P.aP3('var(--x)') === 'var(--x)', 'con su transparencia; lo que no es un color, tal cual');
  const T = await import('../web/src/logica/travesia.js');
  check(T.textoEtapaVivo(312, 12) === '312 m · 12 estrellas' && T.textoEtapaVivo(1520, 1) === '1,5 km · 1 estrella' && T.textoEtapaVivo(80, 0) === '80 m', 'la etapa, en la tarjeta de la sesión en vivo');
  const tj = leer('web/src/ui/atleta/Travesia.jsx');
  check(tj.includes('ctx = contextoJuego(c)') && tj.includes("P.juegoPantalla({ completa: true })") && tj.includes('P.audioDeFuera()') && tj.includes("descansoEtapa?.({ texto: textoEtapaVivo"), 'el juego: P3, pantalla completa, sin pisar tu música y su etapa');
  check(leer('web/src/ui/atleta/TravesiaHoja.jsx').includes('postalComoFondo') && leer('web/src/ui/atleta/travesia-compartir.js').includes('export async function postalComoFondo'), 'la postal como fondo de pantalla');
  const H = await import('../web/src/ui/hapticos-nativo.js');
  check(['tv-estrella', 'tv-cae', 'tv-cuesta', 'tv-tropiezo', 'tv-meta', 'tv-dorada'].every((k) => H.RICOS[k]?.length) && H.RICOS['tv-cuesta'][0].d > 0 && H.RICOS['tv-estrella'][0].s > 0.9, 'cada vibración del juego, dibujada (la de la cuesta, un zumbido)');
  let llamada = null;
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeApp: { hapticoPatron: (x) => { llamada = x; return Promise.resolve(); } }, Haptics: { impact() {} } } };
  check(H.vibrarNativo(4, 'marcado', undefined, 'tv-estrella') === true && llamada?.fuerza === 1.6 && llamada.eventos === H.RICOS['tv-estrella'], 'con el motor del iPhone y la «Intensidad del tacto»');
  check(H.vibrarNativo(undefined, 'normal', null, 'sin-esto') === false, 'sin motor ni patrón, nada');
}

console.log('El widget «Tu travesía» y el repaso desde el aviso');
{
  const W = await import('../web/src/logica/widgets.js');
  const p = W.piezaTravesia({ total: 24600, estrellas: 186, semana: 1800, ruta: 'De Mieres a Madrid', anterior: 'Pola de Lena', siguiente: 'Puerto de Pajares', faltan: 13.44, tramo: 0.4833, reto: 'Coge 12 estrellas hoy', retoValor: 7, retoMeta: 12 });
  check(p.km === 24.6 && p.semana === 1.8 && p.desde === 'Pola de Lena' && p.hacia === 'Puerto de Pajares' && p.faltan === 13.4 && p.tramo === 0.48 && p.retoValor === 7 && p.retoHecho === false, 'la pieza del widget');
  check(W.piezaTravesia({ total: 0 }) === null && W.datosWidgets({ travesia: p }, { fecha: '2026-12-15' }).travesia === p, 'sin nada corrido, sin pieza; con ella, en los datos');
  const A = await import('../web/src/logica/apuntes-repaso.js');
  const g = A.tarjetaDeRepaso({ id: 'g:rir', tipo: 'glosario', titulo: 'RIR', texto: 'Repeticiones en recámara.' });
  check(g.q === '¿Qué es «RIR»?' && g.r === 'Repeticiones en recámara.' && A.tarjetaDeRepaso({ id: 'x', tipo: 'test', texto: 'a' }) === null && A.tarjetaDeRepaso({ id: 'c', tipo: 'clave', de: 'Sentadilla', texto: 'x' }).q === '¿Qué era lo clave en sentadilla?', 'la tarjeta del aviso: su pregunta y su respuesta');
  check(W.piezaRepaso({ id: 'g:rir', q: g.q, r: g.r, n: 4 }).n === 4 && W.piezaRepaso({ id: 'x' }) === null, 'la pieza del repaso');
  check(JSON.stringify(W.ordenesDeMarcas([{ tipo: 'repaso', id: 'g:rir', hecho: true, fecha: '2026-12-15' }], '2026-12-15')) === JSON.stringify([{ tipo: 'repaso', id: 'g:rir', hecho: true, fecha: '2026-12-15' }]), '«Lo sabía» desde el aviso, en las órdenes');
  const apns = await import('../supabase/functions/enviar-notificaciones/apns.js');
  const c = apns.cuerpoApns({ tipo: 'repaso', titulo: 'Tienes 3 apuntes por repasar', cuerpo: 'x', url: '#semana' });
  check(c.aps.category === 'fbe-repaso' && c.aps['mutable-content'] === 1, 'el servidor manda el repaso para la extensión del iPhone');
  check(leer('web/src/ui/widgets-app.js').includes("else if (o.tipo === 'repaso')") && leer('web/src/ui/atleta/ApuntesTarjeta.jsx').includes("w.ponerPieza('repaso', r.siguienteRepaso(atleta.id))"), 'la web deja el que toca y apunta lo contestado');
}

console.log('Lo nativo, enganchado');
{
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(['Juego.swift', 'Iconos.swift', 'TravesiaWidget.swift', 'NotificationViewController.swift'].every((f) => pbx.includes(`/* ${f} in Sources */`)), 'los archivos nuevos, en sus objetivos');
  check(pbx.includes('FBEAvisosContenido.appex in Embed Foundation Extensions') && pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.avisoscontenido;'), 'la extensión del aviso de repaso, dentro de la app');
  check(leer('.github/workflows/ios-testflight.yml').includes('com.fuerzabasadaenevidencia.equipo.avisoscontenido'), 'y firmada en TestFlight');
  const plist = leer('nativa/ios/App/FBEAvisosContenido/Info.plist');
  check(plist.includes('<string>fbe-repaso</string>') && plist.includes('com.apple.usernotifications.content-extension') && plist.includes('UNNotificationExtensionUserInteractionEnabled'), 'su categoría y que se puede tocar');
  const plug = leer('nativa/ios/App/App/FbeAppPlugin.swift'), juego = leer('nativa/ios/App/App/Juego.swift');
  check(['juegoPantalla', 'audioDeFuera', 'hapticoPatron', 'iconosEstado', 'iconoPoner'].every((m) => plug.includes(`CAPPluginMethod(name: "${m}"`)) && juego.includes('CHHapticEngine') && juego.includes('.mixWithOthers'), 'los métodos del juego y de los iconos');
  check(!leer('nativa/ios/App/App/ViewController.swift').includes('override var prefersHomeIndicatorAutoHidden') && leer('nativa/ios/App/App/ViewController.swift').includes('override var preferredScreenEdgesDeferringSystemGestures') && leer('web/src/ui/atleta/Travesia.jsx').includes("B?.hide?.({ bar: 'NavigationBar' })"), 'sin la raya de abajo mientras se juega (con SystemBars de Capacitor: su propiedad no se puede sustituir)');
  check(leer('nativa/ios/App/App/AvisosRouter.swift').includes('UNNotificationCategory(identifier: "fbe-repaso", actions: [sabia, noSabia]') && leer('nativa/ios/App/FBEAvisos/NotificationService.swift').includes('if tipo == "repaso", let t = AlmacenWidgets.datos()?.repaso'), 'el aviso de repaso: su tarjeta y sus botones');
  check(leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift').includes('TravesiaWidget()') && leer('nativa/ios/App/Compartido/WidgetsDatos.swift').includes('var travesia: Travesia? = nil'), 'el widget «Tu travesía»');
  check(leer('nativa/ios/App/Compartido/Descanso.swift').includes('var etapa: String? = nil') && leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift').includes('icono: "pawprint.fill"'), 'la etapa, en la sesión en vivo');
}

console.log('Lo que pesa al abrir');
{
  const tt = leer('web/src/ui/atleta/TravesiaTarjeta.jsx'), at = leer('web/src/ui/atleta/ApuntesTarjeta.jsx');
  check(!/from '\.\.\/widgets-app\.js'/.test(tt + at) && tt.includes("usePiezaWidget('travesia'") && at.includes("import('../apuntes-repaso.js')"), 'las tarjetas de Hoy piden lo del widget al vuelo (widgets-app.js no se carga al abrir)');
  check(!leer('web/src/logica/aprende-ruta.js').includes('itemsAprende') && !leer('web/src/logica/apuntes.js').includes('export function tarjetaDeRepaso') && !leer('web/src/ui/apuntes.js').includes('export function siguienteRepaso'), 'lo de Aprende y del repaso que no hace falta al abrir, en sus módulos');
}

check(leer('web/src/ui/apuntes-repaso.js').includes('`fbe-repaso-tarjetas-${atletaId}`') && !/fbe-apuntes-tarjetas/.test(leer('web/src/ui/apuntes-repaso.js')), 'las tarjetas del repaso no se guardan con el prefijo del estado de los apuntes (fbe-apuntes-)');

console.log('Los iconos del lobo');
{
  const { readdirSync, existsSync } = await import('node:fs');
  const cat = 'nativa/ios/App/App/Assets.xcassets';
  const hay = readdirSync(cat).filter((n) => /^AppIcon-Lobo-[a-z]+\.appiconset$/.test(n)).map((n) => n.replace('.appiconset', '')).sort();
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  const lineas = pbx.match(/ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "([^"]*)";/g) || [];
  check(hay.length ? lineas.length === 2 && lineas.every((l) => l === `ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "${hay.join(' ')}";`) : lineas.length === 0, `los iconos del catálogo, apuntados en el proyecto (${hay.length})`);
  check(hay.every((n) => existsSync(`${cat}/${n}.appiconset/icono.png`)), 'cada uno con su imagen');
  const { LOBOS } = await import('../web/src/logica/travesia-ruta.js');
  check(hay.every((n) => LOBOS.some((l) => `AppIcon-Lobo-${l.id}` === n && l.id !== 'tiza')) && leer('nativa/firma/iconos-lobo.py').includes("LOBOS = ['lavanda', 'rio', 'oro', 'nieve', 'noche', 'brasa']"), 'solo lobos de la travesía (el de tiza es el de siempre)');
}

console.log('La política 2026-12.63');
{
  const { VERSION_LEGAL } = await import('../web/src/legal-version.js');
  const { NOVEDADES_PRIVACIDAD } = await import('../web/src/logica/privacidad-novedades.js');
  const legal = await import('../web/src/legal.js');
  check(VERSION_LEGAL === '2026-12.84' && NOVEDADES_PRIVACIDAD[21][3] === '2026-12.63' && NOVEDADES_PRIVACIDAD[21][2].length <= 260, 'la versión y su novedad, corta');
  const t = JSON.stringify(legal);
  check(t.includes('las guías, las fichas de técnica y las palabras del glosario de Aprende') && t.includes('El aviso «Apuntes por repasar» puede enseñar en tu pantalla la pregunta de un apunte tuyo') && t.includes('El widget «Tu travesía»'), 'la política cuenta lo nuevo');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
