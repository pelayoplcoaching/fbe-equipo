// Las mejoras nativas de la app de iPhone (11/12/2026): la valoración en un buen momento, el buscador del iPhone
// (Spotlight), los minutos de atención plena en Salud, los enlaces de la web que abren la app (y el archivo de Apple que
// los permite), Siri y Atajos, el icono oscuro y tintado y el iPad.
//   node test/mejoras-nativas.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';
import { aasa } from '../scripts/aasa.mjs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// Un localStorage y un Capacitor de mentira
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const llamadas = [];
const plugins = {
  FbeApp: { pedirValoracion: async () => { llamadas.push('valorar'); return { ok: true }; }, indexar: async ({ items }) => { llamadas.push(['indexar', items.length]); return { indexados: items.length }; }, borrarIndice: async () => { llamadas.push('borrar'); return { ok: true }; } },
  FbeSalud: { guardarAtencionPlena: async (o) => { llamadas.push(['atencion', o.minutos]); return { ok: true }; } },
};
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
const X = await import('../web/src/ui/app-extra.js');
const DIA = 86400000, T0 = Date.UTC(2026, 11, 1, 10);

console.log('\n1 · La valoración, en un buen momento');
{
  X.marcarPrimeraVez(T0);
  check(!X.tocaValorar(T0 + 3 * DIA), 'la primera semana con la app, no se pide');
  check(X.tocaValorar(T0 + 8 * DIA), 'pasada la primera semana, sí');
  check(await X.pedirValoracionSiToca(T0 + 8 * DIA) === true && llamadas.includes('valorar'), 'la pide a Apple (FbeApp.pedirValoracion)');
  llamadas.length = 0;
  check(await X.pedirValoracionSiToca(T0 + 40 * DIA) === false && !llamadas.includes('valorar'), 'como mucho una vez cada 120 días');
  check(await X.pedirValoracionSiToca(T0 + 130 * DIA) === true, 'a los 120 días, otra vez');
  const fin = leer('web/src/ui/atleta/EscenaFinal.jsx');
  check(fin.includes('pedirValoracionSiToca') && /\(records \|\| semana\) && esApp\(\)/.test(fin), 'se pide al cerrar un récord o la semana completa, solo en la app');
}

console.log('\n2 · El buscador del iPhone (Spotlight)');
{
  const items = X.itemsBuscador({ pestanas: [['hoy', 'Hoy'], ['semana', 'Semana'], ['', 'nada']], protocolos: [{ id: 'meditar', titulo: 'Meditar', corto: 'Diez minutos' }, { id: 'x' }] });
  check(items.length === 3 && items[0].ruta === '#hoy' && items[2].ruta === '#protocolo/meditar' && items[2].texto === 'Diez minutos', 'las pantallas de cada uno y los protocolos (cada uno con su ficha)');
  llamadas.length = 0;
  check(await X.indexarBuscador({ pestanas: [['hoy', 'Hoy']] }, T0) === 1 && await X.indexarBuscador({ pestanas: [['hoy', 'Hoy']] }, T0 + 3600000) === 0, 'una vez al día como mucho (si no cambia lo que hay)');
  check(await X.indexarBuscador({ pestanas: [['hoy', 'Hoy'], ['comidas', 'Comidas']] }, T0 + 7200000) === 2, 'si cambian las pantallas, se vuelve a indexar');
  await X.borrarBuscador();
  check(llamadas.includes('borrar') && mem.get('fbe-indice') === undefined, 'al cerrar sesión se borra');
  check(leer('web/src/ui/App.jsx').includes('borrarBuscador()') && leer('web/src/ui/atleta/AtletaApp.jsx').includes('indexarBuscador('), 'la app indexa al entrar y borra al salir');
  const sw = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  check(sw.includes('CSSearchableIndex') && sw.includes('fbeequipo://ir/') && sw.includes('requestReview'), 'el plugin nativo indexa, abre cada resultado en su pantalla y pide la valoración');
  const sc = leer('nativa/ios/App/App/SceneDelegate.swift');
  check(sc.includes('CSSearchableItemActionType') && sc.includes('SceneDelegateProxy.shared.scene(scene, continue: userActivity)'), 'un resultado del buscador abre su pantalla; los enlaces de la web siguen yendo a Capacitor');
}

console.log('\n3 · Respirar y meditar, a Salud como minutos de atención plena');
{
  const ATL = 'a1';
  llamadas.length = 0;
  check(await X.atencionPlena('meditar', ATL, T0) === false && !llamadas.length, 'sin «Apuntar en Salud» encendido, nada');
  const { ponerApuntarSolo } = await import('../web/src/ui/salud-nativa.js');
  ponerApuntarSolo(ATL, true);
  check(await X.atencionPlena('meditar', ATL, T0) === true && llamadas.some((l) => l[0] === 'atencion' && l[1] === 5), 'con él, meditar apunta cinco minutos');
  check(await X.atencionPlena('meditar', ATL, T0 + 60000) === false, 'una vez al día por protocolo (desmarcar y volver a marcar no lo apunta dos veces)');
  check(await X.atencionPlena('descanso-guiado', ATL, T0) === true && llamadas.some((l) => l[0] === 'atencion' && l[1] === 10), 'el descanso guiado, diez');
  check(await X.atencionPlena('caminar', ATL, T0) === false, 'los protocolos que no son de respirar o meditar, nada');
  check(await X.atencionPlena('meditar', 'otro', T0 + DIA) === false, 'solo el atleta que lo encendió en este iPhone');
  const pl = leer('nativa/ios/App/App/FbeSaludPlugin.swift'), info = leer('nativa/ios/App/App/Info.plist');
  check(pl.includes('guardarAtencionPlena') && pl.includes('.mindfulSession'), 'el plugin de Salud guarda la sesión de atención plena');
  check(info.includes('minutos de atención plena'), 'el permiso de Salud lo dice');
  const tp = leer('web/src/ui/TarjetaProtocolos.jsx');
  check(tp.includes('atencionPlena') && tp.includes('esApp()'), 'al marcar el protocolo, en la app');
}

console.log('\n4 · Enlaces de la web que abren la app, y las contraseñas del Llavero');
{
  check(pantallaDeEnlace('fbeequipo://ir/hoy') === '#hoy' && pantallaDeEnlace('fbeequipo://ir/protocolo/meditar') === '#protocolo/meditar', 'el buscador abre fbeequipo://ir/<pantalla>');
  check(pantallaDeEnlace('fbeequipo://ir/hoy%22onload') === null && pantallaDeEnlace('fbeequipo://ir/a/b/c') === null, 'y nada raro');
  check(pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/#mensajes') === '#mensajes' && pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/') === '#hoy'
    && pantallaDeEnlace('https://atletas.fuerzabasadaenevidencia.com/#<script>') === '#hoy', 'un enlace de la web abre su pantalla (o Hoy)');
  check(pantallaDeEnlace('https://otra.com/#hoy') === null, 'los de otras webs, no');
  const a = aasa('ABCDE12345');
  const comp = a.applinks.details[0].components;
  check(a.applinks.details[0].appIDs[0] === 'ABCDE12345.com.fuerzabasadaenevidencia.equipo' && a.webcredentials.apps[0] === 'ABCDE12345.com.fuerzabasadaenevidencia.equipo', 'el archivo de Apple con la app y las contraseñas');
  check(comp.some((c) => c.exclude && c['#'] === '*access_token*') && comp.some((c) => c.exclude && c['#'] === '*type=recovery*') && comp.some((c) => c.exclude && c['/'] === '/app/*'), 'los enlaces de entrar y de cambiar la contraseña siguen en la web');
  check(comp.findIndex((c) => c['/'] === '/') > comp.findIndex((c) => c['/'] === '/modelos/*'), 'las exclusiones van antes que la página de la app');
  const ent = leer('nativa/ios/App/App/App.entitlements');
  check(ent.includes('applinks:atletas.fuerzabasadaenevidencia.com') && ent.includes('webcredentials:atletas.fuerzabasadaenevidencia.com'), 'la app lo pide (associated domains)');
  check(leer('.github/workflows/publicar.yml').includes('node scripts/aasa.mjs dist') && leer('.github/workflows/ios-testflight.yml').includes('ASSOCIATED_DOMAINS'), 'la publicación escribe el archivo y TestFlight activa la capacidad');
  check(leer('web/src/ui/Entrada.jsx').includes('id="acc-email" etiqueta="Email" icono="sobre" type="email" autoComplete="username"'), 'el email de entrar se marca como usuario (el Llavero lo rellena)');
}

console.log('\n5 · Siri, Atajos y el botón de acción');
{
  const at = leer('nativa/ios/App/App/Atajos.swift');
  check(at.includes('AppShortcutsProvider') && at.includes('AbrirSesionHoy') && at.includes('QueMeTocaHoy') && at.includes('ApuntarCosaHoy') && at.includes('EmpezarDescanso'), 'empezar la sesión, qué toca hoy, apuntar un suplemento o protocolo y empezar un descanso');
  check((at.match(/\\\(\.applicationName\)/g) || []).length >= 6, 'cada frase lleva el nombre de la app (lo pide Apple)');
  check(!/peso|kg/i.test(at), 'Siri no dice el peso');
  check(leer('nativa/ios/App/App/FbeWidgetsPlugin.swift').includes('updateAppShortcutParameters'), 'al cambiar lo de hoy, Siri se entera de las cosas que se pueden apuntar');
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(pbx.includes('Atajos.swift in Sources') && pbx.includes('FbeAppPlugin.swift in Sources'), 'los archivos nuevos están en el proyecto');
  check(leer('nativa/ios/App/App/ViewController.swift').includes('FbeAppPlugin()'), 'el plugin nuevo se registra');
}

console.log('\n6 · El icono oscuro y tintado, y el iPad');
{
  const c = JSON.parse(leer('nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json'));
  const ap = c.images.map((i) => i.appearances?.[0]?.value || 'claro');
  check(ap.includes('dark') && ap.includes('tinted') && c.images.every((i) => existsSync(new URL(`../nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/${i.filename}`, import.meta.url))), 'tres versiones del icono (normal, oscuro y tintado) y sus imágenes');
  const info = leer('nativa/ios/App/App/Info.plist');
  check(info.includes('UISupportedInterfaceOrientations~ipad') && /TARGETED_DEVICE_FAMILY = "1,2"/.test(leer('nativa/ios/App/App.xcodeproj/project.pbxproj')), 'sigue para iPad (quitarlo de una app publicada no se puede), en las cuatro orientaciones');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
