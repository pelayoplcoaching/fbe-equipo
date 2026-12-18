// (18/12/2026, tanda del fin de semana) La sesión en la pantalla bloqueada de Android: un aviso fijo con el reloj, lo que
// toca, las series y «Hecha» (o tres RPE), y en el descanso la cuenta atrás con «+30 s» y «Saltar», sin abrir la app
// (nativa/android/.../SesionAviso.kt y FbeSesionPlugin.kt). La web usa los mismos métodos que la tarjeta en vivo del iPhone.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };
const A = 'nativa/android/app/src/main/java/com/fuerzabasadaenevidencia/equipo/';
const av = leer(`${A}SesionAviso.kt`), pl = leer(`${A}FbeSesionPlugin.kt`), ma = leer(`${A}MainActivity.java`), mf = leer('nativa/android/app/src/main/AndroidManifest.xml');
const wa = leer('web/src/ui/widgets-app.js');

console.log('\n1 · La web');
check(wa.includes("const V = () => W() || (esAppAndroid() ? pluginNativo('FbeSesion') : null);"), 'en Android, la sesión en vivo va a FbeSesion (en el iPhone, a FbeWidgets, como siempre)');
const vivo = wa.slice(wa.indexOf('// ---------------------------------------------------------------- el descanso en vivo'), wa.indexOf('// ---------------------------------------------------------------- tocar un widget'));
check(!/\bW\(\)/.test(vivo) && (vivo.match(/\bV\(\)/g) || []).length >= 6, 'el descanso, la sesión, las series hechas fuera y los botones, todos por ese camino');
check(wa.includes('export const hayWidgets = () => !!W();') && wa.includes("const AUN_NO_EN_ANDROID") === false, 'los widgets siguen siendo solo del iPhone (FbeSesion no los enciende)');

console.log('\n2 · El aviso');
check(av.includes('NotificationManager.IMPORTANCE_LOW') && av.includes('.setSilent(true)') && av.includes('.setOngoing(true)') && av.includes('NotificationCompat.VISIBILITY_PUBLIC'), 'fijo, silencioso y entero en la pantalla bloqueada');
check(av.includes('"Sesión en curso"') && av.includes('"La sesión y el descanso en la pantalla bloqueada"'), 'su canal, «Sesión en curso»');
check(av.includes('"Ahora: $it"') && av.includes('"$hechas de $total series"') && av.includes('b.setProgress(total, min(hechas, total), false)') && av.includes('.setWhen(desde)'), 'entre descansos: el reloj de la sesión, «Ahora: …», la serie y «12 de 20 series» con su barra');
check(av.includes('.setContentTitle("Descanso")') && av.includes('.setChronometerCountDown(true)') && av.includes('"+30 s"') && av.includes('"Saltar"'), 'en el descanso: la cuenta atrás, «+30 s» y «Saltar»');
check(av.includes('b.addAction(0, "Hecha", boton(ctx, "hecha", 1))') && av.includes('"RPE ${textoRpe(v)}"') && av.includes('if (texto(e, "marca") != null && e.has("reps"))'), '«Hecha» o los tres RPE, solo con la serie sabida');
check(av.includes('val ini = min(max(c - 0.5, 6.0), 9.0)') && av.includes('listOf(ini, ini + 0.5, ini + 1.0)'), 'el pautado en medio y medio punto arriba y abajo, sin salir de 6 a 10');
// La misma cuenta en JS: con 8, 7,5 · 8 · 8,5; con 10, 9 · 9,5 · 10; con 6, 6 · 6,5 · 7
const tres = (o) => { if (!(o >= 6 && o <= 10)) return []; const c = Math.round(o * 2) / 2; const ini = Math.min(Math.max(c - 0.5, 6), 9); return [ini, ini + 0.5, ini + 1]; };
check(tres(8).join() === '7.5,8,8.5' && tres(10).join() === '9,9.5,10' && tres(6).join() === '6,6.5,7' && tres(7.7).join() === '7,7.5,8' && tres(11).length === 0, 'los tres botones: 8 → 7,5 · 8 · 8,5; 10 → 9 · 9,5 · 10; 6 → 6 · 6,5 · 7');
check(av.includes('abrir.data = Uri.parse("fbeequipo://sesion")'), 'al tocarlo, la sesión');
check(!/\bpeso\b/i.test(av.split('\n').filter((l) => !/^\s*(\*|\/\/|\/\*\*)/.test(l)).join('\n')), 'nada del peso corporal (solo lo dice un comentario)');

console.log('\n3 · Lo que se toca, sin abrir la app');
check(av.includes('class SesionReceptor : BroadcastReceiver()') && mf.includes('android:name=".SesionReceptor"') && mf.includes('android:exported="false"'), 'un receptor propio, no exportado');
check(av.includes('SesionAviso.anadirHecha(ctx, marca, rpe)') && av.includes('if (rpe != null && !rpe.isNaN() && rpe >= 6 && rpe <= 10) x.put("rpe", rpe)') && av.includes('max(0, l.length() - 30)'), '«Hecha» se apunta en una cola (con su RPE, de 6 a 10; como mucho 30 y de las últimas 6 horas)');
check(av.includes('fun trasHecha(') && av.includes('e.put("hechas", e.optInt("hechas", 0) + 1)') && av.includes('val fin = ahora + d * 1000.0'), 'y empieza el descanso de esa serie (una serie más)');
check(av.includes('max(fin, System.currentTimeMillis().toDouble()) + 30000.0') && av.includes('put("accion", "saltar")'), '«+30 s» y «Saltar» cambian la cuenta atrás');
check(pl.includes('@CapacitorPlugin(name = "FbeSesion")') && pl.includes('notifyListeners("descanso", d, true)') && ma.includes('registerPlugin(FbeSesionPlugin.class);'), 'con la app viva, se le avisa (evento «descanso»), como en el iPhone');
check(['sesionVivo', 'descansoEmpezar', 'descansoTerminar', 'seriesHechas', 'descansoEstado'].every((m) => pl.includes(`fun ${m}(call: PluginCall)`)), 'los mismos métodos que FbeWidgets');

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
