// (Android, 17/12/2026) Los botones de los avisos en Android, como en el iPhone: «Responder», «Hecho», «Me lo he comido» y
// «Empezar». El servidor los manda solo con «data» (fcm.js, en test/fcm.test.mjs); la app los pinta con sus botones
// (FbeAvisosService.kt), cada botón abre la app y la web hace lo demás (datos/avisos-app.js, ui/widgets-app.js y
// logica/avisos-botones.js, el mismo cálculo que MarcasDeAviso del iPhone).
// Uso: node test/android-botones.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { marcasDeAviso, nombreDeAviso, horaMadrid } from '../web/src/logica/avisos-botones.js';
import { datosWidgets, piezaSuplementos, piezaProtocolos, piezaMenu, ordenesDeMarcas } from '../web/src/logica/widgets.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('Qué marca cada botón (lo mismo que el iPhone)');
{
  check(nombreDeAviso('Te toca: Creatina') === 'Creatina' && nombreDeAviso('Te toca: Avena con yogur y 2 más') === 'Avena con yogur' && nombreDeAviso('Te tocan 3 suplementos') === null && nombreDeAviso('Te toca: ') === null,
    'el nombre del aviso: «Te toca: Creatina» → «Creatina»; «… y 2 más» fuera; sin «Te toca:», ninguno');
  check(horaMadrid(Date.parse('2026-12-17T07:30:00Z')) === '08:30' && horaMadrid(Date.parse('2026-07-17T06:05:00Z')) === '08:05', 'la hora de Madrid (en invierno y en verano)');
  const hoy = '2026-12-17';
  const s = piezaSuplementos([
    { id: 'a1', nombre: 'Creatina', tomado: false, aviso: '08:30' },
    { id: 'a2', nombre: 'Vitamina D', tomado: false, aviso: '08:30' },
    { id: 'a3', nombre: 'Magnesio', tomado: false, aviso: '22:00' },
    { id: 'a4', nombre: 'Omega 3', tomado: true, aviso: '08:30' },
  ]);
  const p = piezaProtocolos([{ p: { id: 'respira', titulo: 'Respiración 4-7-8' }, nombre: 'Respiración 4-7-8', hecho: false, aviso: '21:00' }]);
  const datos = datosWidgets({ s, p }, { fecha: hoy });
  const ids = (m) => m.map((x) => `${x.tipo}:${x.id}`).sort().join(',');
  check(ids(marcasDeAviso({ tipo: 'suplementos', titulo: 'Te toca: Creatina', datos, hoy })) === 'cosa:s:a1', '«Te toca: Creatina» marca la creatina, y solo ella');
  check(ids(marcasDeAviso({ tipo: 'suplementos', titulo: 'Te tocan 2 suplementos', llegada: Date.parse('2026-12-17T07:30:00Z'), datos, hoy })) === 'cosa:s:a1,cosa:s:a2',
    '«Te tocan 2 suplementos» (a las 08:30): los dos de esa hora que faltan (no el de la noche ni el ya tomado)');
  check(ids(marcasDeAviso({ tipo: 'protocolos', titulo: 'Te toca: Respiración 4-7-8', datos, hoy })) === 'cosa:p:respira' && !marcasDeAviso({ tipo: 'protocolos', titulo: 'Te tocan 2 protocolos', datos, hoy }).length,
    'un protocolo por su nombre; sin nombre, ninguno (como en el iPhone)');
  check(!marcasDeAviso({ tipo: 'suplementos', titulo: 'Te toca: Creatina', datos, hoy: '2026-12-18' }).length && !marcasDeAviso({ tipo: 'suplementos', titulo: 'Te toca: Creatina', datos: null, hoy }).length,
    'con lo de otro día, o sin nada, no marca nada (y la app lleva a Hoy para marcarlo allí)');
  const menu = piezaMenu({ deHoy: [
    { id: 11, toma: 'comida', texto: 'Lentejas con verduras', hecho: false, proteina_g: 25 },
    { id: 12, toma: 'comida', texto: 'Yogur', hecho: false, proteina_g: 10 },
    { id: 13, toma: 'cena', texto: 'Tortilla', hecho: false, proteina_g: 20 },
  ], tomaAhora: 'comida', objetivo: 120 });
  const dm = datosWidgets({ menu }, { fecha: hoy });
  check(ids(marcasDeAviso({ tipo: 'nutricion', titulo: 'Te toca: Lentejas con verduras y 1 más', datos: dm, hoy })) === 'comida:11,comida:12',
    '«Me lo he comido»: todos los platos de esa comida (no los de la cena)');
  const ordenes = ordenesDeMarcas(marcasDeAviso({ tipo: 'suplementos', titulo: 'Te toca: Creatina', datos, hoy }).map((m) => ({ ...m, hecho: true, fecha: hoy })), hoy);
  check(ordenes.length === 1 && ordenes[0].tipo === 'suplemento' && ordenes[0].id === 'a1' && ordenes[0].hecho, 'y se apunta como lo marcado en los widgets del iPhone (las mismas órdenes)');
  // (las mismas reglas que el iPhone: si cambian allí, aquí también)
  const swift = leer('nativa/ios/App/App/AvisosRouter.swift');
  check(/let largo = tipo == "suplementos" \? 40 : 60/.test(swift) && /addingTimeInterval\(120\)/.test(swift) && /igual\(\$0\.t, n, 60\)/.test(swift),
    'con los mismos cortes que el iPhone (40 y 60 letras, y los avisos de hace 2 minutos)');
}

console.log('La web: el botón tocado llega como un toque');
{
  const av = leer('web/src/datos/avisos-app.js');
  check(/a\?\.actionId === 'tap' && datos\.fbe_accion \? String\(datos\.fbe_accion\) : a\?\.actionId/.test(av) && /a\?\.inputValue \?\? datos\.fbe_texto/.test(av) && /a\?\.notification\?\.title \|\| datos\.titulo/.test(av),
    'el botón, de «fbe_accion»; lo escrito en «Responder», de «fbe_texto»; el título, de «titulo»');
  check(/\(accion === 'fbe-hecho' \|\| accion === 'fbe-comido'\) && esAppAndroid\(\)[\s\S]{0,600}marcarDesdeAviso\(\{ tipo: datos\.tipo, titulo \}\)/.test(av), 'en Android, «Hecho» y «Me lo he comido» lleva a su sitio y lo apunta la app');
  const w = leer('web/src/ui/widgets-app.js');
  check(/const guarda = \(\) => !!W\(\) \|\| esAppAndroid\(\);/.test(w) && /export function ponerPieza\(nombre, valor\) \{\n  if \(!guarda\(\)\) return;/.test(w) && /if \(D\(\) && quien && !temporizador\)/.test(w),
    'en Android las piezas de los widgets se guardan (en memoria); solo se mandan si la compilación trae widgets');
  check(/export async function marcarDesdeAviso/.test(w) && /async function apuntarMarcas\(marcas, \{ api, backend \}\)/.test(w), 'marcarDesdeAviso apunta igual que los widgets (apuntarMarcas)');
}

console.log('La app de Android');
{
  const A = 'nativa/android/app/src/main';
  const kt = leer(`${A}/java/com/fuerzabasadaenevidencia/equipo/FbeAvisosService.kt`);
  check(/class FbeAvisosService : FirebaseMessagingService\(\)/.test(kt) && /message\.notification == null && !message\.data\["cat"\]\.isNullOrEmpty\(\)/.test(kt)
    && /alPlugin\("sendRemoteMessage"/.test(kt) && /alPlugin\("onNewToken"/.test(kt) && /PushNotificationsPlugin/.test(kt),
    'el servicio pinta los avisos con botones (solo «data» y «cat») y le pasa todo al plugin de avisos, también el token');
  check(/"fbe-mensaje" -> listOf\(Triple\("fbe-responder", "Responder", true\)\)/.test(kt) && /"fbe-hecho" -> listOf\(Triple\("fbe-hecho", "Hecho", false\)\)/.test(kt)
    && /"fbe-comida" -> listOf\(Triple\("fbe-comido", "Me lo he comido", false\)\)/.test(kt) && /"fbe-sesion" -> listOf\(Triple\("fbe-empezar", "Empezar", false\)\)/.test(kt),
    'los cuatro botones, con los mismos nombres y textos que el iPhone');
  check(/RemoteInput\.Builder\(TEXTO\)/.test(kt) && /PendingIntent\.FLAG_MUTABLE/.test(kt) && /putExtra\("google\.message_id", idMensaje\)/.test(kt) && /i\.putExtra\(ACCION, accion\)/.test(kt),
    '«Responder» con su caja para escribir; cada botón abre la app con «google.message_id» (el plugin lo pasa a la web) y el botón tocado');
  check(/R\.drawable\.ic_stat_fbe/.test(kt) && ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'].every((d) => existsSync(new URL(`../${A}/res/drawable-${d}/ic_stat_fbe.png`, import.meta.url))),
    'con el lobo blanco de icono pequeño, en todas las densidades');
  const ma = leer(`${A}/java/com/fuerzabasadaenevidencia/equipo/MainActivity.java`);
  check(/protected void onNewIntent\(Intent intent\) \{\s*AvisosConBotones\.prepararIntento\(this, intent\);\s*super\.onNewIntent\(intent\);/.test(ma),
    'MainActivity: lo escrito y el aviso, antes de que Capacitor lo pase a la web');
  const man = leer(`${A}/AndroidManifest.xml`);
  check(/android:name="\.FbeAvisosService"[\s\S]{0,200}com\.google\.firebase\.MESSAGING_EVENT/.test(man) && /com\.capacitorjs\.plugins\.pushnotifications\.MessagingService"\s*tools:node="remove"/.test(man)
    && /default_notification_icon"\s*android:resource="@drawable\/ic_stat_fbe"/.test(man),
    'el manifiesto: este servicio en lugar del del plugin, y el icono de todos los avisos');
  check(/implementation 'com\.google\.firebase:firebase-messaging:25\.0\.1'/.test(leer('nativa/android/app/build.gradle')) && JSON.parse(leer('nativa/package.json')).dependencies['@capacitor/push-notifications'] === '8.1.3',
    'Firebase en la app, con la versión del plugin de avisos (8.1.3 trae la 25.0.1)');
  const cfg = JSON.parse(leer('nativa/capacitor.config.json'));
  check(cfg.plugins?.LocalNotifications?.smallIcon === 'ic_stat_fbe', 'y el aviso del final del descanso, con el mismo icono');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
