// (12/12/2026) La app del Apple Watch (nativa/ios/App/FBEReloj) y lo que la une al iPhone (RelojPuente). Comprobaciones
// del proyecto y del código: la compilación de verdad la hace el Mac de GitHub (.github/workflows/ios.yml).
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('El proyecto de Xcode');
const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
check(/\/\* FBEReloj \*\/ = \{\n\t\t\tisa = PBXNativeTarget;[\s\S]*?productType = "com.apple.product-type.application";/.test(pbx), 'un objetivo FBEReloj (app)');
check(pbx.includes('SDKROOT = watchos;') && pbx.includes('WATCHOS_DEPLOYMENT_TARGET = 10.0;') && pbx.includes('TARGETED_DEVICE_FAMILY = 4;'), 'de watchOS 10 o más');
check(pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.watchkitapp;'), 'con su identificador');
check(pbx.includes('dstPath = "$(CONTENTS_FOLDER_PATH)/Watch";') && /Embed Watch Content \*\/,\n\t\t\t\);/.test(pbx), 'incrustada en la app del iPhone (Embed Watch Content)');
for (const f of ['RelojApp.swift', 'RelojConexion.swift', 'RelojEntreno.swift', 'RelojVistas.swift', 'RelojPuente.swift']) check(pbx.includes(`/* ${f} in Sources */`), `compila ${f}`);
check((pbx.match(/WidgetsDatos\.swift in Sources \*\/ = \{/g) || []).length >= 4, 'y WidgetsDatos.swift (lo de hoy) también en el reloj');

console.log('La app del reloj');
const plist = leer('nativa/ios/App/FBEReloj/Info.plist');
check(plist.includes('<key>WKApplication</key>\n\t<true/>') && plist.includes('<string>com.fuerzabasadaenevidencia.equipo</string>') && plist.includes('<string>workout-processing</string>'), 'app de reloj, de FBE Equipo, que sigue en el entreno');
check(plist.includes('NSHealthShareUsageDescription') && plist.includes('NSHealthUpdateUsageDescription') && plist.includes('$(CURRENT_PROJECT_VERSION)'), 'sus textos de Salud y la misma versión que la app');
check(leer('nativa/ios/App/FBEReloj/FBEReloj.entitlements').includes('com.apple.developer.healthkit'), 'con Salud');
check(JSON.parse(leer('nativa/ios/App/FBEReloj/Assets.xcassets/AppIcon.appiconset/Contents.json')).images[0].platform === 'watchos', 'con su icono');
const ent = leer('nativa/ios/App/FBEReloj/RelojEntreno.swift'), con = leer('nativa/ios/App/FBEReloj/RelojConexion.swift'), vis = leer('nativa/ios/App/FBEReloj/RelojVistas.swift');
check(ent.includes('.traditionalStrengthTraining') && ent.includes('b.discardWorkout()') && ent.includes('>= 4'), 'entreno de fuerza para el pulso, que no se guarda (lo apunta el iPhone) y manda el pulso cada 4 s');
check(con.includes('WKInterfaceDevice.current().play(.notification)') && con.includes('if nueva == nil, antes != nil { EntrenoReloj.shared.terminar() }'), 'vibra al acabar el descanso y deja de medir al terminar la sesión en el iPhone');
check(vis.includes('mandarAccion("mas30")') && vis.includes('mandarAccion("saltar")') && vis.includes('Text(timerInterval:'), '«+30 s», «Saltar» y la cuenta atrás');

check(/#if DEBUG\n        if let i = CommandLine.arguments.firstIndex\(of: "-capturas"\)/.test(con) && con.includes('guard !demo, WCSession.isSupported()'), 'datos de ejemplo para las capturas, solo en las compilaciones de prueba');
check(leer('.github/workflows/ios-capturas-reloj.yml').includes('-capturas "$escena"'), 'las capturas del App Store, con el simulador del reloj');

console.log('El iPhone');
const pu = leer('nativa/ios/App/App/RelojPuente.swift'), wp = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift'), ap = leer('nativa/ios/App/App/FbeAppPlugin.swift');
check(wp.includes('RelojPuente.shared.mandarDatos(texto)') && /var v = vivoReloj\(call, modo: "descanso", fin: fin\)[\s\S]{0,900}RelojPuente\.shared\.mandarVivo\(v\)/.test(wp) && wp.includes('RelojPuente.shared.mandarVivo(nil)'), 'manda al reloj lo de hoy, la sesión y el descanso, y avisa al terminar');
check(pu.includes('startWatchApp(with: c)') && pu.includes('let empieza = vivo == nil && (v?["modo"] as? String) == "serie"'), 'abre el reloj en modo entreno al empezar una sesión (no con un descanso suelto)');
check(ap.includes('"nombre": "Apple Watch"') && pu.includes('bpm > 25, bpm < 250'), 'el pulso del reloj llega a la sesión como el de una banda');
check(pu.includes('Descanso.sumar(30)') && pu.includes('"accion": "saltar"'), '«+30 s» y «Saltar» del reloj, como en la pantalla bloqueada');
check(leer('nativa/ios/App/App/AppDelegate.swift').includes('RelojPuente.shared.activar()'), 'la conexión, desde el arranque');

console.log('Compilar y firmar');
const tf = leer('.github/workflows/ios-testflight.yml'), cmp = leer('.github/workflows/ios.yml');
check(tf.includes('com.fuerzabasadaenevidencia.equipo.watchkitapp:HEALTHKIT') && tf.includes('"$app"/Watch/*.app'), 'TestFlight: perfil del reloj con Salud y su firma comprobada');
check(!/xcodebuild -project[^\n]*-sdk iphonesimulator/.test(cmp) && cmp.includes('-downloadPlatform watchOS'), 'el simulador compila el reloj con su SDK (y lo descarga si falta)');
check(leer('nativa/firma/asc.mjs').includes("const [id, caps] = ext.split(':');"), 'asc.mjs activa las capacidades de cada extensión');

console.log('La política 2026-12.55 (aprobada el 12/12/2026) y «Traer de Salud», encendido');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const { CARDIO_DE_SALUD } = await import('../web/src/logica/cardio-salud.js');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'La app de iPhone')?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.83' && sec.includes('el pulso de una banda de pecho o del Apple Watch durante la sesión (solo se ve mientras entrenas; no nos llega)')
    && sec.includes('La app del Apple Watch recibe del iPhone la sesión del día y, mientras entrenas, el ejercicio, la serie y el descanso. Para medir el pulso abre un entreno de fuerza en Salud que, de entrada, se descarta al terminar.')
    && sec.includes('Si al terminar una sesión con cardio tocas «Traer de Salud», la app lee en tu iPhone los entrenos de ese día que otras apps han guardado en Salud y, del que elijas, apunta solo la modalidad, los minutos y los kilómetros, igual que si los escribieras tú. Si has dado tu consentimiento de salud, lee también el pulso de ese entreno y guarda solo el tiempo en cada zona, el pulso medio y el máximo, que ve tu coach; las pulsaciones una a una no nos llegan. No lee sus calorías.')
    && sec.includes('se apuntan en Salud como minutos de atención plena.') && sec.includes('nunca le dice nada tuyo.') && sec.includes('no sale de su móvil.') && sec.includes('Sin el iPhone cerca, el Apple Watch guarda las series que marcas y se las pasa al iPhone al volver a tenerlo cerca.') && sec.endsWith('para enseñarla en los avisos de tus mensajes. Se borra al cerrar sesión.'), '«La app de iPhone», con las frases aprobadas, tal cual');
  check(PN.NOVEDADES_PRIVACIDAD[28][3] === '2026-12.55' && PN.NOVEDADES_PRIVACIDAD[28][2].length <= 260 && PN.novedadesDesde('2026-12.54', '2026-12.55').length === 1,
    'su novedad en el aviso, corta (solo lo nuevo para quien vio la 2026-12.54)');
  check(CARDIO_DE_SALUD === true, '«Traer de Salud», encendido con la política que lo explica');
  check(leer('nativa/ios/App/App/Info.plist').includes('<string>FBE Equipo lee de Salud tus pasos, tu sueño, tu peso y tu pulso en reposo para que tu coach vea cómo vas sin que tengas que apuntarlo, los entrenos de cardio de otras apps y su pulso cuando tocas «Traer de Salud» (para ver el tiempo en cada zona), tu VO2max si activas «Tu forma cardio», los días de regla si activas «Tu ciclo», la perimenopausia o la menopausia si activas «Perimenopausia y menopausia» y, si lo pides en «Tu medicación y el ejercicio», los medicamentos que elijas, para reconocerlos con los nombres de Pauta Activa.</string>'),
    'el permiso de Salud del iPhone nombra los entrenos que lee «Traer de Salud» (texto aprobado el 12/12/2026, 08:57; con el VO2max y la regla, el 14/12/2026; con el pulso del cardio y la menopausia, 1.0.4, pendiente de su visto bueno)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
