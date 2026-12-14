// La tanda de diciembre (14/12/2026), antes de la nueva revisión de Apple: marcar la serie desde la pantalla bloqueada,
// apuntar desde el Apple Watch, los accesos rápidos del icono, escuchar guías y apuntes, los vídeos de técnica en segundo
// plano, la medicación de Salud y «Tu año» renovado.
//   node test/tanda-dic.test.mjs
import { readFileSync } from 'node:fs';
import { accesosDe, ponerAccesos } from '../web/src/ui/app-extra.js';
import { preguntaDeEnlace } from '../web/src/ui/buscar-pedido.js';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('3 · Los accesos rápidos del icono');
const atl = accesosDe('atleta', { pestanas: ['hoy', 'semana', 'checkin', 'progreso'], conPeso: true });
check(igual(atl.map((a) => a.id), ['sesion', 'checkin', 'peso', 'buscar']), 'atleta: Empezar la sesión, Check-in, Apuntar mi peso y Buscar en la app (cuatro, lo que deja el iPhone)');
check(igual(accesosDe('atleta', { pestanas: ['hoy', 'semana'], conPeso: false }).map((a) => a.id), ['sesion', 'buscar']), 'sin pestaña de check-in ni peso en la app (sin consentimiento de salud o con el peso oculto), no salen');
check(igual(accesosDe('coach').map((a) => a.url), ['fbeequipo://ir/revisar', 'fbeequipo://ir/mensajes', 'fbeequipo://ir/radar']), 'coach: Revisar, Mensajes y A quién escribir');
check([...atl, ...accesosDe('coach')].every((a) => /^fbeequipo:\/\/ir\/[a-z]+$/.test(a.url) && a.titulo.length <= 40 && /^[a-z0-9.]+$/.test(a.icono)), 'todos van a la propia app, con título corto e icono del iPhone');
check(['empezar', 'checkin', 'revisar', 'mensajes', 'radar'].every((r) => pantallaDeEnlace(`fbeequipo://ir/${r}`) === `#${r}`), 'cada uno abre su pantalla (las mismas direcciones de los widgets y Siri)');
check(preguntaDeEnlace('fbeequipo://ir/buscar') === '' && preguntaDeEnlace('fbeequipo://ir/buscar?q=sentadilla') === 'sentadilla' && preguntaDeEnlace('fbeequipo://ir/buscarx') === null,
  '«Buscar en la app» abre el buscador vacío; con pregunta (Siri), con ella');
// ponerAccesos: solo en la app, una vez por cambio
const puestos = [];
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeApp: { accesosRapidos: (o) => { puestos.push(o.items.length); return Promise.resolve({ puestos: o.items.length }); } } } };
ponerAccesos('atleta', { pestanas: ['hoy'], conPeso: false });
ponerAccesos('atleta', { pestanas: ['hoy'], conPeso: false });
ponerAccesos('atleta', { pestanas: ['hoy', 'checkin'], conPeso: false });
check(igual(puestos, [2, 3]), 'se mandan al iPhone solo cuando cambian');
delete globalThis.Capacitor;
const extra = leer('web/src/ui/app-extra.js'), atletaApp = leer('web/src/ui/atleta/AtletaApp.jsx'), coachApp = leer('web/src/ui/coach/CoachApp.jsx'), wapp = leer('web/src/ui/widgets-app.js');
check(/accesosPuestos = '';\s*try \{ await pluginNativo\('FbeApp'\)\?\.accesosRapidos\?\.\(\{ items: \[\] \}\)/.test(extra), 'al cerrar sesión se quitan (borrarBuscador)');
check(/c\.tipo === 'datos_salud'\) && !leerAjustes\(\)\.ocultar\?\.peso/.test(atletaApp) && /m\.ponerAccesos\('atleta', \{ pestanas: TABS\.map/.test(atletaApp) && /esApp\(\) && !propio && consentimientos\.datos/.test(atletaApp),
  'el atleta los pone al entrar (no en su modo propio del coach), con el peso solo si lo apunta');
check(/m\.ponerAccesos\('coach'\)/.test(coachApp), 'y el coach, los suyos');
check(/fbeequipo:\\\/\\\/ir\\\/peso\\\/\?\$/.test(wapp) && /m\.tocarEnHoy\('peso', \{\}\)/.test(wapp) && /export function tocarEnHoy/.test(leer('web/src/ui/atleta/barra-gestos.jsx')),
  '«Apuntar mi peso» va a Hoy y abre el campo del peso (como el atajo de la barra)');
const plug = leer('nativa/ios/App/App/FbeAppPlugin.swift'), escena = leer('nativa/ios/App/App/SceneDelegate.swift');
check(/CAPPluginMethod\(name: "accesosRapidos"/.test(plug) && /\.prefix\(4\)/.test(plug) && /url\.hasPrefix\("fbeequipo:\/\/"\)/.test(plug) && /UIApplication\.shared\.shortcutItems = items/.test(plug),
  'en el iPhone: como mucho cuatro y solo direcciones de la app');
check(/connectionOptions\.shortcutItem/.test(escena) && /performActionFor shortcutItem/.test(escena) && /FbeAppPlugin\.abrir\(url\)/.test(escena), 'con la app cerrada o abierta, el acceso lleva a su pantalla');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
