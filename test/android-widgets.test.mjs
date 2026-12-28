// (28/12/2026) Los widgets de Android: «Hoy», «Lo de hoy» y «Tu semana» (nativa/android/.../FbeWidgets.kt y
// FbeWidgetsPlugin.kt), con los datos que ya deja la web para los del iPhone (logica/widgets.js, ui/widgets-app.js).
// Cómo se ven y si se marcan de verdad se mira en el emulador (scripts/android-probar.mjs).
//   node test/android-widgets.test.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import * as L from '../web/src/logica/widgets.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const A = 'nativa/android/app/src/main';
const J = `${A}/java/com/fuerzabasadaenevidencia/equipo`;
const kt = leer(`${J}/FbeWidgets.kt`), pl = leer(`${J}/FbeWidgetsPlugin.kt`);

console.log('Lo que se les deja: solo lo suyo');
{
  const todo = L.datosWidgets({
    hoy: L.piezaHoy({ hoy: '2026-12-28', tipo: 'entreno', nombre: 'Pierna A', minutos: 55, ejercicios: 6, pautas: [{ nombre: 'Sentadilla', series: 4, reps_min: 6 }], semanaN: 3, bloque: 'Fuerza base' }),
    semana: L.piezaSemana({ hoy: '2026-12-28', diasHechos: [], diasPrevistos: ['2026-12-28'], hechas: 1, total: 4, racha: 3 }),
    s: L.piezaSuplementos([{ id: 'a1', nombre: 'Creatina', tomado: true, aviso: '08:30' }]), p: L.piezaProtocolos([{ p: { id: 'luz', titulo: 'Luz por la mañana' }, hecho: false, listo: true }]),
    llegas: L.piezaLlegas({ sueno: '7 h 10', frase: 'Pulso alto' }), menu: L.piezaMenu({ deHoy: [{ id: 1, toma: 'comida', texto: 'Lentejas', hecho: false }], tomaAhora: 'comida' }),
    chat: L.piezaChat({ sinLeer: 2, ultimo: '2026-12-28T08:00:00Z', nombre: 'Pelayo' }), equipo: L.piezaEquipo({ entrenan: [{ nombre: 'Carlos V.' }] }),
    revisar: L.piezaRevisar({ total: 3 }), escribir: L.piezaEscribir([{ atleta_id: 'x', nombre: 'Marta', motivo: 'Lleva 6 días' }]),
    manana: L.piezaManana({ fecha: '2026-12-29', tipo: 'descanso' }),
  }, { fecha: '2026-12-28' });
  const d = L.soloAndroid(todo);
  check(Object.keys(d).sort().join() === 'falta,fecha,hoy,manana,rol,semana,t,v', 'el día, la sesión, lo de hoy, la semana y lo de mañana');
  check(!/7 h 10|Pulso|Lentejas|Pelayo|Carlos|Marta|Sentadilla|08:30/.test(JSON.stringify(d)), 'ni el sueño, ni el menú, ni los mensajes, ni nombres de nadie, ni las horas de los avisos');
  check(d.falta.length === 2 && d.falta[0].id === 's:a1' && d.falta[0].hecho === true && Object.keys(d.falta[1]).sort().join() === 'hecho,id,txt', 'cada casilla: cuál es, su nombre y si está hecha');
  check(d.manana.fecha === '2026-12-29' && d.manana.hoy.estado === 'descanso' && d.manana.falta[0].hecho === false, 'lo de mañana, con las casillas sin marcar');
  check(JSON.stringify(L.soloAndroid(L.datosWidgets({}, { fecha: '2026-12-28' }))).includes('"fecha":"2026-12-28"'), 'sin nada, no se rompe');
  // cada dato que lee Android lo manda la web
  const claves = new Set();
  const recorrer = (x) => { if (Array.isArray(x)) x.forEach(recorrer); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { claves.add(k); recorrer(v); } };
  recorrer(d);
  const leidas = [...kt.matchAll(/(?:txt\(\w+, |opt(?:String|Int|Boolean|JSONArray|JSONObject)\(|isNull\()"([a-z]+)"/g)].map((m) => m[1]);
  const deMarca = new Set(['fecha', 'id', 'hecho']);
  const raras = [...new Set(leidas)].filter((k) => !claves.has(k) && !deMarca.has(k));
  check(leidas.length > 12 && !raras.length, `Android lee los nombres que manda la web${raras.length ? ` (no existen: ${raras.join(', ')})` : ''}`);
}

console.log('En la web');
{
  const w = leer('web/src/ui/widgets-app.js');
  check(/const A = \(\) => \(esAppAndroid\(\) \? pluginNativo\('FbeWidgetsAndroid'\) : null\);/.test(w) && /const D = \(\) => W\(\) \|\| A\(\);/.test(w), 'el plugin de Android, con su nombre, solo en Android');
  check(/W\(\) \? datos : L\.soloAndroid\(datos\)/.test(w) && /D\(\)\?\.borrar\?\.\(\)/.test(w) && /export async function marcasDeWidgets\(\) \{\n  const P = D\(\);/.test(w), 'guarda solo lo suyo, lo borra al cerrar sesión y recoge lo marcado');
  check(/const V = \(\) => W\(\) \|\| \(esAppAndroid\(\) \? pluginNativo\('FbeSesion'\) : null\);/.test(w), 'el aviso de la sesión de Android sigue con su plugin');
  const h = leer('web/src/ui/HojaWidgetsAndroid.jsx'), aj = leer('web/src/ui/Ajustes.jsx');
  check(/pluginNativo\('FbeWidgetsAndroid'\) && <FilaIos icono="movil" titulo="Widgets"/.test(aj) && /perezoso\(\(\) => import\('\.\/HojaWidgetsAndroid\.jsx'\)/.test(aj), 'en Ajustes, «Widgets», solo con una compilación que los traiga');
  check(/const enIphone = esApp\(\) && !esAppAndroid\(\);/.test(aj) && (aj.match(/\{enIphone && <FilaIos/g) || []).length === 2, 'y lo del iPhone, solo en el iPhone');
  const en = [...h.matchAll(/^  \['([a-z]+)', '/gm)].map((m) => m[1]);
  check(en.join() === 'hoy,lodehoy,semana' && en.every((x) => kt.includes(`"${x}" to Widget`)), 'los tres que se pueden poner existen en Android');
}

console.log('En Android');
{
  const man = leer(`${A}/AndroidManifest.xml`), ma = leer(`${J}/MainActivity.java`);
  check(ma.includes('registerPlugin(FbeWidgetsPlugin.class);') && /@CapacitorPlugin\(name = "FbeWidgetsAndroid"\)/.test(pl) && ['guardar', 'recoger', 'borrar', 'estado', 'poner'].every((f) => new RegExp(`@PluginMethod\\s+fun ${f}\\(`).test(pl)), 'el plugin, registrado y con sus cinco órdenes');
  for (const [c, n] of [['WidgetHoy', 'hoy'], ['WidgetLoDeHoy', 'lodehoy'], ['WidgetSemana', 'semana']]) {
    const r = man.split(`android:name=".${c}"`)[1]?.split('</receiver>')[0] || '';
    check(/android:exported="false"/.test(r) && r.includes('APPWIDGET_UPDATE') && r.includes(`@xml/widget_${n}`) && existsSync(new URL(`../${A}/res/xml/widget_${n}.xml`, import.meta.url))
      && existsSync(new URL(`../${A}/res/drawable-nodpi/widget_${n}_muestra.png`, import.meta.url)), `«${n}»: en el manifiesto, cerrado a otras apps, con su ficha y su muestra`);
  }
  check(/android:name="\.WidgetsReceptor"\s+android:exported="false"/.test(man), 'lo que se toca en ellos no lo puede mandar otra app');
  check(/noBackupFilesDir/.test(kt) && !/getSharedPreferences/.test(kt), 'los datos se quedan en el móvil, fuera de las copias de seguridad');
  check(!/\bpeso\b(?! corporal ni)|\bkg\b/.test(kt.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')) && !/FLAG_MUTABLE/.test(kt), 'sin el peso, y con los toques cerrados (inmutables)');
  // Los colores: ninguno suelto, y todos con su versión de noche
  const colores = (f) => new Set([...leer(f).matchAll(/<color name="(w_[a-z_]+)"/g)].map((m) => m[1]));
  const dia = colores(`${A}/res/values/widgets.xml`), noche = colores(`${A}/res/values-night/widgets.xml`);
  const iguales = new Set(['w_oro', 'w_oro_hondo', 'w_sobre_oro', 'w_blanco']);
  check([...noche].every((x) => dia.has(x)) && [...dia].every((x) => noche.has(x) || iguales.has(x)), 'cada color, de día y de noche (el botón dorado, igual en los dos)');
  const res = ['layout', 'drawable', 'xml'].flatMap((c) => readdirSync(new URL(`../${A}/res/${c}/`, import.meta.url)).filter((f) => /^w(idget)?_/.test(f)).map((f) => leer(`${A}/res/${c}/${f}`))).join('\n');
  check(!/#[0-9A-Fa-f]{6}/.test(res) && !/setTextColor|getColor/.test(kt), 'los dibujos y las pantallas usan esos colores: cambian solos al pasar el móvil a oscuro');
  const usados = [...res.matchAll(/@color\/(w_[a-z_]+)/g)].map((m) => m[1]);
  check(usados.length > 20 && usados.every((x) => dia.has(x)), 'y todos existen');
  // RemoteViews solo admite unas pocas piezas: una que no lo sea deja el widget en blanco
  const piezas = new Set([...res.matchAll(/<([A-Z][A-Za-z]+)[\s>]/g)].map((m) => m[1]));
  check([...piezas].every((x) => ['LinearLayout', 'FrameLayout', 'TextView', 'ImageView', 'ProgressBar'].includes(x)), `solo piezas que Android admite en un widget (${[...piezas].join(', ')})`);
  const ids = new Set([...res.matchAll(/@\+id\/(w_[a-z0-9_]+)/g)].map((m) => m[1]));
  const pedidos = [...new Set([...kt.matchAll(/R\.id\.(w_[a-z0-9_]+)/g)].map((m) => m[1]))];
  check(pedidos.length > 15 && pedidos.every((x) => ids.has(x)), `cada pieza que rellena el código está en su pantalla${pedidos.filter((x) => !ids.has(x)).join(', ')}`);
  const dib = [...new Set([...kt.matchAll(/R\.(layout|drawable)\.([a-z0-9_]+)/g)].map((m) => `${m[1]}/${m[2]}.xml`))];
  check(dib.every((f) => existsSync(new URL(`../${A}/res/${f}`, import.meta.url))), 'y cada dibujo y pantalla existe');
  check(existsSync(new URL('../nativa/android/app/src/debug/java/com/fuerzabasadaenevidencia/equipo/PruebaWidgetsActivity.kt', import.meta.url)) && !man.includes('PruebaWidgets'), 'la pantalla de prueba, solo en la compilación de prueba');
}

console.log('En la política (frases aprobadas por Pelayo el 28/12/2026 a las 10:55)');
{
  const legal = await import('../web/src/legal.js');
  const de = (t) => legal.PRIVACIDAD.find(([x]) => x === t)?.[1] || '';
  check(de('La app de Android').endsWith('Para los widgets, la app deja en tu móvil tu sesión de hoy, lo que llevas de la semana y los nombres de tus suplementos y protocolos. No salen de él y se borran al cerrar sesión.'), 'los widgets, al final de «La app de Android»');
  check(de('Garmin') === 'Si conectas tu cuenta de Garmin, la app manda a tu calendario de Garmin Connect las carreras de tu plan (los tramos, los ritmos y los pulsos) para que las sigas en tu reloj. No leemos nada de tu cuenta de Garmin. Puedes desconectarla cuando quieras: dejamos de mandarlas y borramos el permiso. El permiso se guarda en nuestra base de datos (Supabase, en Frankfurt). No lo vendemos ni lo compartimos con nadie más.', 'y «Garmin», tal cual');
}

console.log('«Cerca de mí», también en Android');
{
  const man = leer(`${A}/AndroidManifest.xml`);
  check(/ACCESS_COARSE_LOCATION" \/>/.test(man) && /ACCESS_FINE_LOCATION" \/>/.test(man) && !/BACKGROUND_LOCATION/.test(man), 'el permiso de la ubicación, solo con la app abierta');
  check(/hardware\.location"\s+android:required="false"/.test(man), 'y la app se puede instalar en móviles sin GPS');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
