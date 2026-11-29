// (app de iPhone, paso 1) La web dentro de la app de iPhone (Capacitor, carpeta nativa/): cómo sabe que va dentro, la
// vibración nativa y el aullido; en el navegador, nada cambia.
import { readFileSync, existsSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

console.log('Fuera de la app (el navegador), nada cambia');
{
  const { esApp, pluginNativo } = await import('../web/src/ui/nativo.js');
  check(!esApp() && pluginNativo('Haptics') === null, 'sin la carcasa, no es la app y no hay plugins');
  globalThis.Capacitor = { isNativePlatform: () => false, Plugins: { Haptics: {} } };
  check(!esApp() && pluginNativo('Haptics') === null, 'tampoco con Capacitor en la web (no nativo)');
}

console.log('Dentro de la app');
{
  const llamadas = [];
  const H = { impact: (o) => llamadas.push(['impacto', o.style]), notification: (o) => llamadas.push(['aviso', o.type]) };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { Haptics: H } };
  const { esApp, pluginNativo } = await import('../web/src/ui/nativo.js');
  check(esApp() && pluginNativo('Haptics') === H && pluginNativo('Nada') === null, 'sabe que va dentro y llega a sus plugins');
  const { comoInstalada } = await import('../web/src/ui/nativo.js');
  check(comoInstalada() && navigator.standalone === true, 'y se porta como instalada (sin avisos de «Añadir a la pantalla de inicio»)');
  const { golpes, vibrarNativo, fuerza } = await import('../web/src/ui/hapticos-nativo.js');
  const { PATRONES } = await import('../web/src/ui/hapticos.js');
  check(JSON.stringify(golpes(PATRONES.checkin)) === JSON.stringify([[0, 'MEDIUM'], [86, 'HEAVY']]), 'cada pulso del patrón, un golpe a su hora y con su fuerza (el check-in: dos)');
  check(golpes(PATRONES.toque)[0][1] === 'LIGHT' && golpes(PATRONES.serie)[0][1] === 'MEDIUM', 'el toque, suave; la serie, medio');
  check(fuerza(14, 'suave') === 0 && fuerza(14, 'marcado') === 2 && fuerza(8, 'suave') === 0 && fuerza(28, 'marcado') === 2, 'la «Intensidad del tacto» sube o baja la fuerza, sin salirse');
  vibrarNativo(PATRONES.error, 'normal', H); vibrarNativo(PATRONES.record, 'normal', H); vibrarNativo(PATRONES.toque, 'normal', H);
  check(JSON.stringify(llamadas) === JSON.stringify([['aviso', 'ERROR'], ['aviso', 'SUCCESS'], ['impacto', 'LIGHT']]), 'el error y el récord, con los avisos del sistema; el resto, golpes');
  delete globalThis.Capacitor;
}

console.log('Salud sin atajos (lo que manda la app, en el formato del atajo)');
{
  const { diasDesdeSalud } = await import('../web/src/logica/salud-nativa.js');
  const { limpiarSalud } = await import('../web/src/logica/integraciones.js');
  const h = (f, hh) => `${f}T${hh}:00+01:00`;
  const dias = diasDesdeSalud({
    pasos: [{ startDate: h('2026-11-27', '00:00'), value: 8432.4 }, { startDate: h('2026-11-28', '00:00'), value: 10210 }],
    fcReposo: [{ startDate: h('2026-11-28', '00:00'), value: 54.6 }],
    vfc: [{ startDate: h('2026-11-28', '03:00'), value: 40 }, { startDate: h('2026-11-28', '05:00'), value: 50 }],
    sueno: [
      { sleepState: 'asleepCore', startDate: h('2026-11-27', '23:30'), endDate: h('2026-11-28', '03:30'), sourceId: 'reloj' },
      { sleepState: 'asleepREM', startDate: h('2026-11-28', '03:30'), endDate: h('2026-11-28', '07:00'), sourceId: 'reloj' },
      { sleepState: 'inBed', startDate: h('2026-11-27', '23:00'), endDate: h('2026-11-28', '07:30'), sourceId: 'iphone' },
      { sleepState: 'asleep', startDate: h('2026-11-28', '00:00'), endDate: h('2026-11-28', '06:30'), sourceId: 'iphone' },
    ],
  });
  const d28 = dias.find((d) => d.fecha === '2026-11-28'), d27 = dias.find((d) => d.fecha === '2026-11-27');
  check(d27?.pasos === 8432 && d28?.pasos === 10210 && d28?.fc_reposo === 55 && d28?.hrv === 45, 'pasos y pulso en reposo por día; la VFC, la media del día');
  check(d28?.sueno_min === 450, 'el sueño: solo lo dormido, apuntado al día en que te despiertas y sin sumar el reloj y el iPhone (7 h 30 min)');
  const limpio = limpiarSalud({ dias }, '2026-11-29');
  check(limpio.length === 2 && limpio[0].fecha === '2026-11-28' && limpio[0].sueno_min === 450 && limpio[1].pasos === 8432, 'y la función lo entiende igual que lo del atajo (limpiarSalud)');
}

console.log('Cómo va enchufado');
{
  const hap = leer('web/src/ui/hapticos.js'), aul = leer('web/src/ui/aullido.js'), voz = leer('web/src/ui/aullido-voz.js'), aj = leer('web/src/ui/Ajustes.jsx');
  check(hap.includes("export const puedeVibrar = () => esApp() ||") && hap.includes("import('./hapticos-nativo.js')") && !/^import .*hapticos-nativo/m.test(hap),
    'vibrar usa lo nativo dentro de la app, y ese código va aparte (no pesa en el arranque de la web)');
  check(aul.includes('guardada: esApp() || !!navigator.serviceWorker?.controller'), 'el aullido sale también en la app (allí todo va dentro: siempre está guardada)');
  check(voz.includes("pluginNativo('NativeAudio')") && voz.includes('ignoreSilent: false') && voz.includes("assetPath: `public/${SONIDO}`"), 'y suena con el audio nativo, mezclado con la música y respetando el modo silencio');
  check(aj.includes('{(!esIOS() || esApp()) && <Interruptor id="aj-aullido"'), '«Aullido al abrir» sale en la app de iPhone (allí sí puede sonar al abrir)');
  const cfg = JSON.parse(leer('nativa/capacitor.config.json'));
  check(cfg.appId === 'com.fuerzabasadaenevidencia.equipo' && cfg.appName === 'FBE Equipo' && cfg.webDir === '../dist', 'la carcasa: su identificador, su nombre y la web de dist');
  check(existsSync(new URL('../nativa/ios/App/App.xcodeproj/project.pbxproj', import.meta.url)) && leer('nativa/ios/App/CapApp-SPM/Package.swift').includes('CapgoCapacitorHealth'), 'el proyecto de Xcode, con sus plugins por Swift Package Manager');
  const plist = leer('nativa/ios/App/App/Info.plist');
  check(['NSHealthShareUsageDescription', 'NSHealthUpdateUsageDescription', 'NSMicrophoneUsageDescription', 'NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription'].every((k) => plist.includes(`<key>${k}</key>`)) && plist.includes('<key>ITSAppUsesNonExemptEncryption</key>'),
    'los textos de los permisos (aprobados por Pelayo el 29/11) y sin cifrado propio que declarar');
  const wf = leer('.github/workflows/ios.yml');
  check(wf.includes('group: ios-${{ github.ref }}') && wf.includes('CODE_SIGNING_ALLOWED=NO') && !wf.includes('group: pages'), 'se compila en un Mac de GitHub, sin firmar, y nunca cancela la publicación de la web');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
