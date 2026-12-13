// Los widgets de la app de iPhone (logica/widgets.js, ui/widgets-app.js y la extensión nativa/ios/App/FBEWidgets): lo que
// enseña cada uno, que en la pantalla bloqueada no salga nada de salud ni el peso, lo marcado desde los widgets y los
// enlaces que abren la app en su sitio.
//   node test/widgets.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import * as W from '../web/src/logica/widgets.js';
import { pantallaDeEnlace, anclaDeEnlace } from '../web/src/ui/widgets-app.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('\n1 · «Hoy»');
{
  const pautas = [{ nombre: 'Sentadilla', series: 4, reps_min: 6, reps_max: 6 }, { nombre: 'Peso muerto rumano', series: 3, reps_min: 8, reps_max: 10 }, { nombre: 'Movilidad', series: 0 }];
  const h = W.piezaHoy({ hoy: '2026-12-10', tipo: 'entreno', nombre: 'Pierna A', minutos: 55, ejercicios: 6, pautas, semanaN: 3, bloque: 'Fuerza base' });
  check(h.dia === 'jueves 10' && h.estado === 'entreno' && h.titulo === 'Pierna A' && h.detalle === '55 min · 6 ejercicios' && h.sub === 'semana 3 de Fuerza base', `la sesión de hoy, como en la maqueta (${h.dia} · ${h.titulo} · ${h.detalle} · ${h.sub})`);
  check(h.ejercicios.length === 2 && h.ejercicios[0].p === '4 × 6' && h.ejercicios[1].p === '3 × 8–10', 'los ejercicios con sus series y repeticiones (sin los que no tienen series)');
  check(W.piezaHoy({ hoy: '2026-12-10', tipo: 'descanso' }).titulo === 'Hoy descansas' && W.piezaHoy({ hoy: '2026-12-10', tipo: 'hecha', hechaHoy: 'Pierna A' }).titulo === '¡Sesión hecha!'
    && W.piezaHoy({ hoy: '2026-12-10', tipo: 'semana' }).titulo === '¡Semana completa!' && W.piezaHoy({ hoy: '2026-12-10', tipo: 'semana', todoHecho: true }).titulo === '¡Todo hecho!',
    'los otros días, con los mismos títulos que la tarjeta de Hoy');
  check(W.piezaHoy({ hoy: '2026-12-10', tipo: 'sin_semana' }) === null && W.piezaHoy({ hoy: '2026-12-10', tipo: 'entreno' }) === null, 'sin plan, o sin sesión que nombrar, nada (el widget dice que abras la app)');
  check(W.piezaHoy({ hoy: '2026-12-10', tipo: 'entreno', nombre: 'Pierna A', minutos: 0, ejercicios: 1 }).detalle === '1 ejercicio', 'un ejercicio, en singular; sin minutos, no se inventan');
  check(W.diaCorto('2026-12-13') === 'domingo 13' && W.diaCorto('raro') === null, 'el día, sin depender de la zona del móvil');
}

console.log('\n3 · «Tu semana»');
{
  const s = W.piezaSemana({ hoy: '2026-12-10', diasHechos: ['2026-12-07', '2026-12-09', '2026-12-01'], diasPrevistos: ['2026-12-12'], hechas: 2, total: 4, racha: 7 });
  check(s.dias.map((d) => d.e).join() === 'hecho,no,hecho,hoy,no,prog,no' && s.dias.map((d) => d.l).join('') === 'LMXJVSD', `los siete días: hecho, hoy (oro) y programado (${s.dias.map((d) => d.e).join(' ')})`);
  check(s.hechas === 2 && s.total === 4 && s.racha === 7, '2 de 4 y 7 semanas seguidas');
  check(W.piezaSemana({ hoy: '2026-12-10', hechas: 0, total: 0 }) === null, 'sin sesiones esta semana, nada');
  check(W.piezaSemana({ hoy: '2026-12-10', hechas: 5, total: 4 }).hechas === 4, 'nunca más hechas que las que tocan');
}

console.log('\n2 · «Lo de hoy»');
{
  const s = W.piezaSuplementos([{ id: 'a1', nombre: 'Creatina', tomado: true }, { id: 'b2', nombre: 'Vitamina D', tomado: false }, { id: null, nombre: 'Rara' }]);
  const p = W.piezaProtocolos([
    { p: { id: 'luz-manana', titulo: 'Luz natural por la mañana' }, st: {}, hecho: false, listo: false },
    { p: { id: 'cardio', titulo: 'Cardio' }, st: {}, hecho: false },
    { p: { id: 'agua', titulo: 'Agua repartida en el día' }, st: { planHoy: true }, hecho: true },
    { p: { id: 'semanal', titulo: 'Dos veces por semana' }, st: {}, hecho: false, listo: true },
  ]);
  check(s.map((x) => x.id).join() === 's:a1,s:b2' && s[0].hecho && !s[1].hecho, 'los suplementos, con su tipo delante y si están tomados');
  check(p.map((x) => x.id).join() === 'p:luz-manana,p:semanal' && p[1].hecho, 'los protocolos, sin el cardio (pide tipo y minutos) ni lo que marcó la sesión del plan; los ya cumplidos esta semana, hechos');
  const d = W.datosWidgets({ s, p }, { fecha: '2026-12-10' });
  check(d.falta.length === 4 && d.falta[0].id === 's:a1', 'juntos: primero los suplementos, luego los protocolos');
}

console.log('\n5 · «Menú de hoy»');
{
  const deHoy = [{ id: 1, toma: 'desayuno', texto: 'Avena', hecho: true, proteina_g: 20 }, { id: 2, toma: 'comida', texto: 'Arroz con pollo y verduras', hecho: false, proteina_g: 42 }, { id: 3, toma: 'cena', texto: 'Tortilla', hecho: false, proteina_g: 30 }];
  const nombres = { desayuno: 'Desayuno', comida: 'Comida', cena: 'Cena' };
  const m = W.piezaMenu({ deHoy, tomaAhora: 'comida', nombres, objetivo: 130 });
  check(m.id === '2' && m.cab === 'Ahora toca · comida' && m.plato === 'Arroz con pollo y verduras' && m.cifra === '42 g de proteína' && m.llevas === '20 g' && m.de === 'de 130 g hoy', `la comida de ahora y lo que llevas (${m.cab} · ${m.cifra} · ${m.llevas} ${m.de})`);
  check(W.piezaMenu({ deHoy, tomaAhora: 'desayuno', nombres, objetivo: 130 }).cab === 'Lo siguiente · comida', 'si la de esta hora ya está comida, la siguiente');
  const sin = W.piezaMenu({ deHoy, tomaAhora: 'comida', nombres, objetivo: null });
  check(sin.cifra === null && sin.llevas === null && sin.plato, 'con un plan «sin contar», sin ninguna cifra (solo el plato)');
  check(W.piezaMenu({ deHoy: [] }) === null && W.piezaMenu({ deHoy: deHoy.map((e) => ({ ...e, hecho: true })), objetivo: 130 }).plato === null, 'sin menú, nada; todo comido, sin plato que proponer');
}

console.log('\n4 · «Cómo llegas hoy» y lo del coach');
{
  check(JSON.stringify(W.piezaLlegas({ sueno: '7 h 32 min', frase: 'Tu HRV y tu pulso en reposo están en tu media.', nivel: 'bien' })) === JSON.stringify({ sueno: '7 h 32 min', frase: 'Tu HRV y tu pulso en reposo están en tu media.', nivel: 'bien' }) && W.piezaLlegas({}) === null,
    'el sueño y la frase; sin nada, nada');
  const r = W.piezaRevisar({ total: 9, sesiones: [1, 2, 3, 4], checkins: 3, archivos: [1, 2] }, { hechas: 2, total: 6 });
  check(r.total === 9 && r.sesiones === 4 && r.checkin === 3 && r.videos === 2 && r.semanalHechas === 2 && r.semanalTotal === 6, '«Por revisar»: 9 (4 sesiones · 3 check-in · 2 vídeos), con listas o ya contadas');
  const e = W.piezaEscribir([{ atleta_id: 'a', nombre: 'Ana López', motivo: '9 días sin saber de ti' }, { atleta_id: 'b', nombre: 'Rubén Martín', motivo: 'molestias en el check-in' }, { atleta_id: 'c', nombre: 'Luis', motivo: 'récord' }, { atleta_id: 'd', nombre: 'Otra', motivo: 'x' }]);
  check(e.length === 3 && e[0].ini === 'AL' && e[0].nombre === 'Ana' && e[1].ini === 'RM', '«A quién escribir»: los tres primeros, con iniciales y nombre de pila');
  const c = W.datosWidgets({ revisar: r, escribir: e }, { fecha: '2026-12-10' });
  check(c.rol === 'coach' && c.coach.revisar.total === 9 && !c.hoy && !c.falta, 'el coach lleva lo suyo');
  const c2 = W.datosWidgets({ hoy: { titulo: 'Torso B' }, revisar: r }, { fecha: '2026-12-10' });
  check(c2.rol === 'coach' && c2.coach.revisar && c2.hoy?.titulo === 'Torso B', 'y, si entrena con su ficha (modo atleta), también lo suyo de atleta');
}

console.log('\nLo marcado desde los widgets');
{
  const o = W.ordenesDeMarcas([
    { tipo: 'cosa', id: 's:a1', hecho: true, fecha: '2026-12-10' },
    { tipo: 'cosa', id: 's:a1', hecho: false, fecha: '2026-12-10' },
    { tipo: 'cosa', id: 'p:luz-manana', hecho: true, fecha: '2026-12-09' },
    { tipo: 'comida', id: '42', hecho: true, fecha: '2026-12-10' },
    { tipo: 'cosa', id: 'p:viejo', hecho: true, fecha: '2026-12-01' },
    { tipo: 'cosa', id: 'raro', hecho: true, fecha: '2026-12-10' },
  ], '2026-12-10');
  check(o.length === 3 && o.find((x) => x.tipo === 'suplemento').hecho === false, 'la última marca de cada cosa manda');
  check(o.some((x) => x.tipo === 'protocolo' && x.id === 'luz-manana' && x.fecha === '2026-12-09') && o.some((x) => x.tipo === 'comida' && x.id === '42'), 'el protocolo con su día y la comida, también');
  check(!o.some((x) => x.id === 'viejo' || x.id === 'raro'), 'lo de hace más de dos días, o lo que no se entiende, no se apunta');
}

console.log('\nLos enlaces de los widgets');
{
  check(pantallaDeEnlace('fbeequipo://sesion') === '#sesion' && pantallaDeEnlace('fbeequipo://comidas') === '#comidas' && pantallaDeEnlace('fbeequipo://revisar') === '#revisar' && pantallaDeEnlace('fbeequipo://atletas') === '#radar', 'cada widget abre su pantalla');
  // (13/12/2026) cada widget, a su sitio exacto: «Hoy» y la sesión en vivo, a la sesión de hoy (sin cambiar la que ya esté abierta);
  // «Cómo llegas» y «Lo de hoy», a su tarjeta dentro de Hoy
  check(anclaDeEnlace('fbeequipo://llegas') === 'llegas' && anclaDeEnlace('fbeequipo://hoy') === 'lodehoy' && pantallaDeEnlace('fbeequipo://llegas') === '#hoy'
    && anclaDeEnlace('fbeequipo://semana') === null && anclaDeEnlace('fbeequipo://mensajes/0b5a3c2e-1111-2222-3333-444455556666') === null && anclaDeEnlace('x') === null, '«Cómo llegas» y «Lo de hoy» bajan hasta su tarjeta');
  {
    const app = readFileSync(new URL('../web/src/ui/atleta/AtletaApp.jsx', import.meta.url), 'utf8');
    check(app.includes("if (h === 'sesion') { if (!sesionAbierta.current) { accion.current = 'sesion'; setPideSesion((n) => n + 1); } setTab('hoy'); ponerRuta('#hoy'); return; }") && app.includes('sesionAbierta.current = sesionId;'),
      '«Hoy» abre la sesión que toca y, con una ya abierta, se queda en ella');
    const marcas = ['atleta/Conocerte.jsx', 'atleta/Suplementos.jsx', 'TarjetaProtocolos.jsx'].map((f) => readFileSync(new URL(`../web/src/ui/${f}`, import.meta.url), 'utf8'));
    check(/data-widget="llegas"/.test(marcas[0]) && /data-widget="lodehoy suplementos"/.test(marcas[1]) && /data-widget="lodehoy protocolos"/.test(marcas[2]), 'las tarjetas llevan su marca (un atributo: sus estilos no cambian de trozo)');
    // (13/12/2026, remate) cada casilla de «Lo de hoy», a su tarjeta; el menú, a la comida que toca; «Por revisar», con su filtro
    check(anclaDeEnlace('fbeequipo://suplementos') === 'suplementos' && anclaDeEnlace('fbeequipo://protocolos') === 'protocolos' && pantallaDeEnlace('fbeequipo://protocolos') === '#hoy'
      && anclaDeEnlace('fbeequipo://ir/comidas/cena') === 'toma-cena' && anclaDeEnlace('fbeequipo://ir/comidas/media_manana') === 'toma-media_manana' && pantallaDeEnlace('fbeequipo://ir/comidas/cena') === '#comidas/cena'
      && anclaDeEnlace('fbeequipo://ir/comidas/<x>') === null && pantallaDeEnlace('fbeequipo://ir/revisar/sesiones') === '#revisar/sesiones' && pantallaDeEnlace('fbeequipo://ir/revision') === '#revision',
      '«Lo de hoy», «Menú de hoy» y «Por revisar»: cada parte, a su sitio');
    const wa = readFileSync(new URL('../web/src/ui/widgets-app.js', import.meta.url), 'utf8');
    const menu = readFileSync(new URL('../web/src/ui/atleta/MenuHoy.jsx', import.meta.url), 'utf8');
    const coach = readFileSync(new URL('../web/src/ui/coach/CoachApp.jsx', import.meta.url), 'utf8');
    const rev = readFileSync(new URL('../web/src/ui/coach/Revisar.jsx', import.meta.url), 'utf8');
    check(wa.includes('[data-widget~="${a}"]') && menu.includes('data-widget={`toma-${x}`}') && app.includes("h.startsWith('comidas/')")
      && coach.includes("h.startsWith('revisar/')") && coach.includes('pedirFiltroRevisar(h.slice(8))') && rev.includes("useState(() => tomarFiltroRevisar() || 'todo')") && rev.includes("addEventListener('fbe-filtro-revisar'"),
      'la app recoge esos enlaces: la comida en Comidas y el filtro de la bandeja (también con ella abierta)');
    const { pedirFiltroRevisar, tomarFiltroRevisar } = await import('../web/src/ui/coach/revisar-filtro.js');
    pedirFiltroRevisar('inventado'); const a = tomarFiltroRevisar(); pedirFiltroRevisar('Videos'); const b = tomarFiltroRevisar(); const c = tomarFiltroRevisar();
    check(a === null && b === 'videos' && c === null, 'el filtro pedido: solo uno que existe, y se toma una vez');
  }
  check(pantallaDeEnlace('fbeequipo://mensajes/0b5a3c2e-1111-2222-3333-444455556666') === '#mensajes/0b5a3c2e-1111-2222-3333-444455556666' && pantallaDeEnlace('fbeequipo://otra') === null && pantallaDeEnlace('https://x.com') === null, 'el chat de un atleta; lo demás, nada');
}

console.log('\nLa extensión (nativa/ios/App/FBEWidgets)');
{
  const dir = 'nativa/ios/App/FBEWidgets/';
  const swift = readdirSync(new URL(`../${dir}`, import.meta.url)).filter((f) => f.endsWith('.swift')).map((f) => leer(dir + f)).join('\n');
  const datos = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
  // Las claves que manda la web y las que lee Swift, las mismas
  const d = W.datosWidgets({ hoy: W.piezaHoy({ hoy: '2026-12-10', tipo: 'entreno', nombre: 'A', pautas: [{ nombre: 'x', series: 1, reps_min: 1 }] }), semana: W.piezaSemana({ hoy: '2026-12-10', hechas: 1, total: 2 }),
    s: [{ id: 's:1', txt: 'C', hecho: false }], llegas: W.piezaLlegas({ sueno: '7 h' }), menu: W.piezaMenu({ deHoy: [{ id: 1, toma: 'comida', texto: 't', hecho: false }], tomaAhora: 'comida' }) }, { fecha: '2026-12-10' });
  const claves = new Set();
  const recorrer = (x) => { if (Array.isArray(x)) x.forEach(recorrer); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { claves.add(k); recorrer(v); } };
  recorrer(d);
  const faltan = [...claves].filter((k) => !new RegExp(`\\bvar ${k}\\b`).test(datos));
  check(!faltan.length, `cada dato que manda la web lo entiende la extensión${faltan.length ? ` (faltan: ${faltan.join(', ')})` : ''}`);
  // La pantalla bloqueada: ni salud ni peso
  const bloqueada = swift.split('private var bloqueada')[1]?.split('\n    }\n')[0] || '';
  const circular = swift.split('private var circular')[1]?.split('\n    }\n')[0] || '';
  check(bloqueada && circular && !/llegas|sueno|frase|\bpeso\b|\bkg\b/.test(bloqueada + circular), 'en la pantalla bloqueada solo la sesión, la semana y la racha: nada de salud ni el peso');
  check(!/peso|\bkg\b/.test(leer('web/src/logica/widgets.js').replace(/\/\/.*$/gm, '')), 'el peso no sale en ningún widget');
  check(/\.accessoryRectangular/.test(swift) && /\.accessoryCircular/.test(swift) && /ActivityConfiguration\(for: DescansoAtributos\.self\)/.test(swift) && /ControlWidget/.test(swift), 'pantalla bloqueada, descanso en vivo y controles del Centro de control');
  check(/containerBackground\(for: \.widget\)/.test(swift) && /widgetAccentable/.test(swift), 'con el fondo de iOS 17 y las partes que se tiñen en el modo tintado');
  check(/kSecAttrAccessibleAfterFirstUnlock/.test(datos) && leer('nativa/ios/App/FBEWidgets/FBEWidgets.entitlements').includes('com.fuerzabasadaenevidencia.equipo.compartido') && leer('nativa/ios/App/App/App.entitlements').includes('com.fuerzabasadaenevidencia.equipo.compartido'),
    'la app y la extensión comparten un grupo del llavero (sin identificadores nuevos en la cuenta)');
  const plist = leer('nativa/ios/App/App/Info.plist');
  check(plist.includes('<string>fbeequipo</string>') && plist.includes('NSSupportsLiveActivities'), 'la app abre los enlaces fbeequipo:// y puede enseñar el descanso en vivo');
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(pbx.includes('FBEWidgets.appex') && pbx.includes('com.fuerzabasadaenevidencia.equipo.widgets') && pbx.includes('dstSubfolderSpec = 13') && pbx.includes('IPHONEOS_DEPLOYMENT_TARGET = 17.0'), 'el proyecto lleva la extensión (iOS 17), incrustada en la app');
  check(leer('nativa/ios/App/App/ViewController.swift').includes('FbeWidgetsPlugin()') && leer('web/src/ui/atleta/sesion-comun.jsx').includes("m.descansoVivo("), 'el plugin se registra y la sesión manda el descanso');
}

console.log('\nRemate de los widgets (13/12/2026)');
{
  const dir = 'nativa/ios/App/FBEWidgets/';
  const at = leer(dir + 'AtletaWidgets.swift'), co = leer(dir + 'CoachWidgets.swift'), pr = leer(dir + 'Proveedor.swift'), hoy = leer(dir + 'HoyWidget.swift');
  const cap = leer('nativa/capturas/Capturas.swift');
  const fam = (txt, desc) => { const i = txt.indexOf(desc); return i < 0 ? '' : txt.slice(i, txt.indexOf(')', txt.indexOf('supportedFamilies', i)) + 1); };
  check(/\.systemSmall, \.systemMedium, \.accessoryCircular, \.accessoryRectangular, \.accessoryInline/.test(fam(at, 'Tus suplementos y protocolos'))
    && /\.systemLarge/.test(fam(at, 'Lo que llevas hecho esta semana')) && /\.accessoryCircular, \.accessoryRectangular/.test(fam(at, 'Tu sueño, tu pulso'))
    && /\.systemSmall, \.systemMedium, \.accessoryRectangular/.test(fam(at, 'Lo que toca comer')) && /\.accessoryCircular, \.accessoryRectangular, \.accessoryInline/.test(fam(co, 'sesiones, check-in y vídeos'))
    && /\.systemSmall, \.systemMedium/.test(fam(co, 'los atletas a los que conviene')), 'tamaños nuevos: pequeños, grande y en la pantalla bloqueada');
  check(at.includes('Link(destination: Enlace.url(c.id.hasPrefix("s:") ? "suplementos" : "protocolos"))') && at.includes('Button(intent: MarcarCosa(id: c.id, hecho: !c.hecho))')
    && at.includes('Enlace.url("ir/comidas/\\(t)")') && co.includes('Enlace.url("ir/revisar/\\(t.filtro)")') && co.includes('Enlace.url("ir/revision")')
    && at.includes('Link(destination: Enlace.url("sesion")) { tarjeta }') && co.includes('Enlace.url("mensajes/\\($0.id)")'),
    'cada parte abre su sitio: la casilla marca y su nombre abre la tarjeta; la comida, el tipo por revisar, la sesión de hoy');
  // los filtros de Swift, los mismos que acepta la web
  check(['sesiones', 'checkins', 'videos'].every((f) => co.includes(`filtro: "${f}"`) && leer('web/src/ui/coach/revisar-filtro.js').includes(`'${f}'`)), 'los filtros del widget existen en la bandeja');
  check(pr.includes('enum RelevanciaHora') && pr.includes('[("desayuno", 5, 11), ("media_manana", 11, 13), ("comida", 13, 16), ("merienda", 16, 20), ("cena", 20, 23)]')
    && leer('web/src/logica/comidas.js').includes("[['desayuno', 5, 11], ['media_manana', 11, 13], ['comida', 13, 16], ['merienda', 16, 20], ['cena', 20, 23]]")
    && ['hoy', 'loDeHoy', 'semana', 'llegas', 'menu'].every((t) => (at + hoy).includes(`ProveedorFBE(tipo: .${t})`)) && ['revisar', 'escribir'].every((t) => co.includes(`ProveedorCoach(tipo: .${t})`)),
    'el montón inteligente sube cada widget a su hora (las franjas de las comidas, las mismas que la web)');
  check(['2-lo-de-hoy-bloqueada', '3-semana-grande', '4-llegas-bloqueada', '5-menu-bloqueada', '7-revisar-bloqueada'].every((h) => cap.includes(`("${h}"`)) && cap.includes('EscribirVista(e: uno)'), 'las capturas pintan los tamaños nuevos');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
