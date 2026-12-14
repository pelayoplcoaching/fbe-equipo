// La tanda de diciembre (14/12/2026), antes de la nueva revisión de Apple: marcar la serie desde la pantalla bloqueada,
// apuntar desde el Apple Watch, los accesos rápidos del icono, escuchar guías y apuntes, los vídeos de técnica en segundo
// plano, la medicación de Salud y «Tu año» renovado.
//   node test/tanda-dic.test.mjs
import { readFileSync } from 'node:fs';
import { accesosDe, ponerAccesos } from '../web/src/ui/app-extra.js';
import { preguntaDeEnlace } from '../web/src/ui/buscar-pedido.js';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';
import { resumenAnio } from '../web/src/logica/anio.js';
import { frenteAnio, tipoDeAtleta } from '../web/src/logica/anio-mas.js';
import { cartaAnio, CARTAS } from '../web/src/logica/historia-cartas.js';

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

console.log('\n9 · «Tu año», renovado');
// Dos años: 2025 con 2 sesiones a la semana las 20 primeras semanas; 2026 con 3 de 3 todas las semanas
const lunes = (y, w) => new Date(Date.UTC(y, 0, 5 + 7 * w)).toISOString().slice(0, 10);
const ses = [], ser = [];
for (let w = 0; w < 50; w++) {
  for (const y of [2025, 2026]) {
    const l = lunes(y, w), n = y === 2025 ? (w < 20 ? 2 : 0) : 3;
    for (let k = 0; k < 3; k++) ses.push({ semana_lunes: l, completada: k < n, fecha_realizada: k < n ? lunes(y, w).slice(0, 8) + String(Number(l.slice(8)) + k).padStart(2, '0') : null });
  }
}
const d = { series: ser, sesiones: ses };
const r26 = resumenAnio(d, 2026, '2026-12-14');
const fr = frenteAnio(d, r26);
check(fr && fr.anio === 2025 && fr.tramo && fr.hasta === '2025-12-14', 'frente al año anterior, hasta el mismo día (en diciembre el año aún no ha acabado)');
check(fr.filas[0].id === 'sesiones' && fr.filas[0].antes === 40 && fr.filas[0].ahora === r26.sesiones && fr.filas[0].dif === r26.sesiones - 40, 'sesiones de un año y de otro, y la diferencia');
check(frenteAnio({ series: [], sesiones: ses.filter((x) => x.semana_lunes >= '2026') }, r26) === null, 'sin un año anterior con al menos 4 sesiones, no sale');
check(!frenteAnio(d, resumenAnio(d, 2026, '2027-01-10')).tramo, 'en enero, el año entero frente al año entero');
const tc = tipoDeAtleta(r26);
check(tc?.id === 'constancia' && tc.titulo === 'Constante' && /^Completaste \d+ de tus \d+ semanas con plan\.$/.test(tc.texto), 'tres de cada cuatro semanas completas (y 8 o más): «Constante», con sus semanas');
check(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 10, records: 14, progreso: null, tonelaje: 1e5, series: 900 })?.id === 'fuerza'
  && /^14 récords\.$/.test(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 10, records: 14, progreso: null, tonelaje: 1e5, series: 900 }).texto), '12 récords o más (o +10 % en un ejercicio): «De fuerza»');
check(tipoDeAtleta({ sesiones: 50, semanasConPlan: 40, semanasCompletas: 32, records: 40, progreso: null, tonelaje: 1e5, series: 900 })?.id === 'fuerza', 'si cumple dos, el que más pasa de su marca');
const tv = tipoDeAtleta({ sesiones: 20, semanasConPlan: 30, semanasCompletas: 5, records: 3, progreso: { pct: 4, ejercicio: 'X' }, tonelaje: 123456, series: 410 });
check(tv?.id === 'volumen' && tv.texto === '123,5 toneladas en 410 series.', 'si no, «De volumen», con lo que ha movido');
check(tipoDeAtleta({ sesiones: 3 }) === null, 'con menos de 4 sesiones, sin tipo');
const rr = { ...r26, frente: fr, tipo: tc };
check(CARTAS.anio.includes('frente') && CARTAS.anio.includes('tipo') && cartaAnio(rr, 'frente')?.cifra?.v === `+${fr.filas[0].dif}` && cartaAnio(rr, 'tipo')?.nombre === 'Constante' && cartaAnio(r26, 'frente') === null,
  'los dos capítulos nuevos se comparten de uno en uno, como los demás');
const tuAnio = leer('web/src/ui/atleta/TuAnioHistoria.jsx'), tarjetaAnio = leer('web/src/ui/atleta/TuAnio.jsx');
check(/frente: frenteAnio\(d, r\), tipo: tipoDeAtleta\(r\)/.test(tarjetaAnio) && /import \{ HistoriaAnio \} from '\.\/TuAnioHistoria\.jsx'/.test(tarjetaAnio) && /id: 'frente'/.test(tuAnio) && /id: 'tipo'/.test(tuAnio),
  'en la historia: «Frente a 2025» y «Tu tipo de atleta»');
check(/const conCoach = !propio && !esPorSuCuenta\(atleta\) && atleta\?\.estado !== 'baja'/.test(tuAnio) && /conCoach && objetivos\.datos \? \[\{ id: 'objetivos'/.test(tuAnio) && /<HojaObjetivos salud=\{salud\}/.test(tuAnio),
  'y, con coach, «Mis objetivos para 2027», que abre el cuestionario de objetivos');
check(/parada: compartir \|\| !!carta \|\| verObjetivos/.test(tuAnio) && /<TarjetaAnio salud=\{salud\} \/>/.test(leer('web/src/ui/atleta/Hoy.jsx')) && /<FilaTuAnio salud=\{salud\} \/>/.test(leer('web/src/ui/atleta/Progreso.jsx')),
  'con el cuestionario abierto la historia se para; Hoy y Progreso le pasan si apunta datos de salud (para ofrecer el peso)');
check(/\.anio-objetivos \{[^}]*pointer-events: auto;/.test(leer('web/src/personal.css')), 'el botón de los objetivos se puede tocar (las zonas de pasar de pantalla van encima del resto)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
