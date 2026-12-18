// (18/12/2026) El RPE desde la pantalla bloqueada y la isla del iPhone (Pelayo: «que se pueda marcar ahí el RPE para pasar a
// la siguiente serie sin tener que desbloquear la pantalla»): si la serie pide RPE, en lugar de «Hecha», cinco botones con el
// pautado en medio (en oro), de medio en medio; un toque marca la serie con ese RPE y empieza el descanso. Sin RPE, «Hecha».
import { readFileSync } from 'node:fs';
import { rpesBloqueo, rpeReloj, rpeDeFuera, RPE_TECLADO } from '../web/src/logica/teclado.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Los cinco botones');
check(igual(rpesBloqueo(8), [7, 7.5, 8, 8.5, 9]), 'con 8 pautado: 7 · 7,5 · 8 · 8,5 · 9 (el pautado, en medio)');
check(igual(rpesBloqueo(7.5), [6.5, 7, 7.5, 8, 8.5]), 'con 7,5: de 6,5 a 8,5');
check(igual(rpesBloqueo(10), [8, 8.5, 9, 9.5, 10]) && igual(rpesBloqueo(9.5), [8, 8.5, 9, 9.5, 10]), 'arriba no pasa de 10 (con 10 o 9,5: de 8 a 10)');
check(igual(rpesBloqueo(6), [6, 6.5, 7, 7.5, 8]) && igual(rpesBloqueo(6.5), [6, 6.5, 7, 7.5, 8]), 'abajo no baja de 6');
check(igual(rpesBloqueo(8.2), [7, 7.5, 8, 8.5, 9]) && igual(rpesBloqueo(8.3), [7.5, 8, 8.5, 9, 9.5]), 'un pautado con decimales va al medio punto más cercano');
check(igual(rpesBloqueo(null), []) && igual(rpesBloqueo(''), []) && igual(rpesBloqueo(5), []) && igual(rpesBloqueo(11), []) && igual(rpesBloqueo('x'), []), 'sin pautado (o fuera de 6 a 10), ninguno: sale «Hecha»');
check(RPE_TECLADO.every((o) => rpesBloqueo(o).length === 5 && rpesBloqueo(o).every((v) => RPE_TECLADO.includes(v) && rpeDeFuera(v) === v)),
  'para cualquier pautado, cinco botones, todos RPE que la sesión acepta al apuntarlos (rpeDeFuera)');
check([[{ rpe_objetivo: 8 }, null], [{ rir_objetivo: 2 }, null], [{}, { rpe: 9 }]].every(([se, p]) => rpesBloqueo(rpeReloj(se, p)).includes(rpeReloj(se, p))) && rpeReloj({}, null) === null,
  'el pautado es el mismo que estrena la corona del reloj (rpeReloj: RPE, RIR o lo propuesto); sin ninguno, nada');

console.log('En el iPhone (Swift)');
const des = leer('nativa/ios/App/Compartido/Descanso.swift');
const vivo = leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift');
const plugin = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
const capturas = leer('nativa/capturas/Capturas.swift');
check(/var rpe: Double\? = nil/.test(des.slice(des.indexOf('struct ContentState'), des.indexOf('var enSerie'))), 'la tarjeta en vivo sabe el RPE pautado de la serie que toca (opcional: las de antes siguen valiendo)');
check(/let ini = min\(max\(c - 1, 6\), 8\)/.test(des) && /\[0, 0\.5, 1, 1\.5, 2\]\.map \{ ini \+ \$0 \}/.test(des) && /\(objetivo \* 2\)\.rounded\(\) \/ 2/.test(des),
  'RPEBloqueo cuenta los cinco igual que rpesBloqueo');
check(/String\(Int\(v\)\) : String\(Int\(v\.rounded\(\.down\)\)\) \+ ",5"/.test(des), 'y los escribe a la española: «8» y «7,5»');
const intento = des.slice(des.indexOf('struct SerieHechaRPE'), des.indexOf('struct DescansoSaltar'));
check(/@available\(iOS 17\.0, \*\)\nstruct SerieHechaRPE: LiveActivityIntent/.test(des) && des.indexOf('struct SerieHechaRPE') > des.indexOf('#if canImport(AppIntents) && canImport(ActivityKit)'),
  '«Hecha con RPE» es una acción de la actividad en vivo: corre en la app sin desbloquear (iOS 17)');
check(/@Parameter\(title: "RPE", default: 8\) var rpe: Double/.test(intento) && /init\(rpe: Double\) \{ self\.rpe = rpe \}/.test(intento), 'lleva el RPE del botón tocado');
check(/SeriesHechas\.anadir\(marca: marca, rpe: rpe\)/.test(intento) && /Descanso\.trasHecha\(marca: marca, rpe: rpe\)/.test(intento) && /SeriesHechas\.avisar\(x, fin: fin\)/.test(intento),
  'y hace lo mismo que «Hecha» (la serie a la cola de la sesión, el descanso empieza, aviso a la web y al reloj), con el RPE');
check(/estado\.rpe = marca == nil \? nil : \(call\.getDouble\("rpeBloqueo"\) \?\? call\.getDouble\("rpe"\)\)\.flatMap \{ RPEBloqueo\.centro\(\$0\) \}/.test(plugin),
  'la sesión le pasa el de la pantalla bloqueada (18/12/2026: siempre, con o sin pautado; el del reloj sigue aparte) solo si hay serie que marcar');
const botones = vivo.slice(vivo.indexOf('struct BotonesRPE'), vivo.indexOf('struct SesionBloqueada'));
check(/ForEach\(RPEBloqueo\.opciones\(objetivo\)/.test(botones) && /Button\(intent: SerieHechaRPE\(rpe: v\)\)/.test(botones), 'BotonesRPE: un botón por cada uno de los cinco');
check(/pautado \? \[Paleta\.oro, Paleta\.oroHondo\]/.test(botones) && /frame\(height: 34\)/.test(botones), 'el pautado en oro, y del mismo alto que «Hecha» (la tarjeta no crece)');
check(/accessibilityLabel\("Hecha con RPE \\\(RPEBloqueo\.texto\(v\)\)" \+ \(pautado \? ", el pautado" : ""\)\)/.test(botones), 'con VoiceOver: «Hecha con RPE 7,5» (y cuál es el pautado)');
check(/isLuminanceReduced/.test(botones), 'con la pantalla atenuada, bajan de tono como los demás botones');
const bloq = vivo.slice(vivo.indexOf('struct SesionBloqueada'), vivo.indexOf('struct HoyBloqueada'));
const isla = vivo.slice(vivo.indexOf('struct IslaAbajoSesion'), vivo.indexOf('struct BotonHecha'));
for (const [nombre, t] of [['pantalla bloqueada', bloq], ['isla dinámica', isla]]) {
  check(/if estado\.marca != nil \{\s*if let r = estado\.rpe \{ BotonesRPE\(objetivo: r\)/.test(t) && /\} else \{ BotonHecha\(\)/.test(t), `${nombre}: con RPE pautado, los cinco botones; sin él, «Hecha»`);
}
check(/sesionRPE\.rpe = 8/.test(capturas) && /SesionBloqueada\(estado: sesionRPE\)/.test(capturas) && /IslaSesionPrueba\(estado: sesionRPE\)/.test(capturas), 'las capturas de los widgets la pintan (pantalla bloqueada e isla)');

console.log('La web ya lo apunta');
const w = leer('web/src/ui/widgets-app.js');
const ses = leer('web/src/ui/atleta/Sesion.jsx');
check(/if \(Number\.isFinite\(x\.rpe\) && x\.rpe >= 6 && x\.rpe <= 10\) e\.rpe = x\.rpe;/.test(w), 'la sesión manda el pautado al iPhone (el mismo de la corona del reloj)');
check(/guardar\(x, numero, \{ kg, reps, rpe: rpeDeFuera\(h\.rpe\) \}/.test(ses), 'y al recoger lo marcado fuera, apunta su RPE');

console.log('\nCon el móvil bloqueado (Pelayo, 18/12/2026: «en el widget no sale el RPE»)');
{
  const PB = await import('../web/src/logica/plan-bloqueo.js');
  const plan = [
    { m: 'a:3', e: 'Leg extensions', s: 'Serie 3 de 5', reps: 8, d: 90, kg: 130, r: 8 },
    { m: 'a:4', e: 'Leg extensions', s: 'Serie 4 de 5', reps: 8, d: 90, kg: 62.5 },
    { m: 'b:1', e: 'Curl femoral', s: 'Serie top', reps: 10, d: 0 },
  ];
  const x = { marca: 'a:3', reps: 8, kg: 130, ejercicio: 'Leg extensions', siguiente: 'Serie 3 de 5: 130 kg × 8', descansoSig: 90, rpe: 8, unidad: 'kg', plan, desde: 1000 };
  check(igual(PB.siguienteBloqueo(x, { serie: 'Serie 3 de 5', ejercicio: 'Leg extensions' }), { marca: 'a:3', descanso: 90, rpe: 8 }), 'el descanso lleva la serie que viene: su marca, el descanso de detrás y el RPE pautado');
  check(igual(PB.siguienteBloqueo({ ...x, rpe: undefined }, { serie: 'Serie 3 de 5' }), { marca: 'a:3', descanso: 90 }), 'sin RPE pautado, solo la marca (al acabar saldrá «Hecha»)');
  check(PB.siguienteBloqueo(x, { serie: 'Serie 4 de 5' }) === null && PB.siguienteBloqueo(x, { ejercicio: 'Sentadilla' }) === null, 'si el descanso enseña otra serie u otro ejercicio, nada (mejor «+30 s» que marcar otra serie)');
  check(PB.siguienteBloqueo({ ...x, plan: undefined }, { serie: 'Serie 3 de 5' }) !== null && PB.siguienteBloqueo({ ...x, plan: undefined }, { serie: 'Serie 2 de 5' }) === null, 'sin plan, lo compara con lo que dice la píldora');
  check(PB.siguienteBloqueo({ ...x, plan: [{ ...plan[0], s: 'Serie top' }] }, { serie: 'Serie top' }) !== null, 'con «Serie top» o «Back-off», también (el nombre del plan es el del descanso)');
  check(PB.siguienteBloqueo(null) === null && PB.siguienteBloqueo({ ...x, marca: '' }) === null && PB.siguienteBloqueo({ ...x, reps: undefined }) === null, 'sin serie que marcar, nada (como «Hecha»)');
  check(PB.siguienteBloqueo({ ...x, descansoSig: 5000 }).descanso === 900 && PB.siguienteBloqueo({ ...x, rpe: 12 }).rpe === undefined, 'el descanso, como mucho 15 minutos; un RPE fuera de 6 a 10 no va');
  const pasos = PB.pasosBloqueo(plan, 'kg');
  check(pasos.length === 3 && igual(pasos[0], { m: 'a:3', e: 'Leg extensions', s: 'Serie 3 de 5', d: 90, c: '130 kg × 8', r: 8 }) && pasos[1].c === '62,5 kg × 8' && !('r' in pasos[1]) && pasos[2].c === '10 repeticiones' && pasos[2].d === 0,
    'las series que vienen, con lo que enseña la tarjeta: «130 kg × 8», «62,5 kg × 8», «10 repeticiones»');
  check(PB.cargaBloqueo(135, 8, 'lb') === '135 lb × 8' && PB.cargaBloqueo(220.5, 5, 'lb') === '220,5 lb × 5' && PB.cargaBloqueo(0, 12) === '12 repeticiones', 'en libras igual que la app; sin kilos, las repeticiones');
  check(igual(PB.pasosBloqueo(null), []) && PB.pasosBloqueo([{ m: '' }, plan[0]]).length === 0 && PB.pasosBloqueo(Array.from({ length: 40 }, (_, i) => ({ ...plan[0], m: `a:${i}` }))).length === PB.MAX_PASOS_BLOQUEO, 'sin plan, ninguna; como mucho las mismas que el reloj');

  // La web se lo manda al iPhone al empezar el descanso
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const vivoW = [];
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeWidgets: {
    sesionVivo: async (e) => { vivoW.push(['sesion', e]); return { ok: true }; },
    descansoEmpezar: async (e) => { vivoW.push(['descanso', e]); return { ok: true }; },
    descansoTerminar: async () => { vivoW.push(['fuera']); },
  } } };
  globalThis.window = globalThis.window || new EventTarget();
  const EC = await import('../web/src/ui/en-curso.js');
  const WA = await import('../web/src/ui/widgets-app.js');
  const ATL = 'atl-rpe';
  await WA.seguirSesion(ATL);
  const base = { id: 's9', nombre: 'Pierna B', hechas: 2, total: 10, desde: 1000, paso: 2.5, ...x };
  EC.guardarEnCurso(ATL, base);
  const sv = vivoW.filter((v) => v[0] === 'sesion').at(-1);
  check(!!sv && sv[1].pasos?.length === 3 && sv[1].pasos[0].c === '130 kg × 8', 'la sesión en vivo lleva las series que vienen (tras marcar una en la pantalla bloqueada, la siguiente sale sola)');
  EC.guardarEnCurso(ATL, { ...base, descanso: { fin: Date.now() + 90000, total: 90 } });
  WA.descansoVivo({ fin: Date.now() + 90000, serie: 'Serie 3 de 5', ejercicio: 'Leg extensions', ahora: '130 kg × 8' });
  const d = vivoW.at(-1);
  check(d?.[0] === 'descanso' && d[1].marca === 'a:3' && d[1].descanso === 90 && d[1].rpe === 8 && d[1].pasos?.length === 3 && d[1].desde === 1000 && d[1].serie === 'Serie 3 de 5',
    'al empezar el descanso, la web le pasa la serie que viene (marca, descanso de detrás, RPE), las de después y cuándo empezó la sesión');
  WA.descansoVivo({ fin: Date.now() + 90000, serie: 'Serie 4 de 5', ejercicio: 'Leg extensions', ahora: '130 kg × 8' });
  check(vivoW.at(-1)[0] === 'descanso' && !('marca' in vivoW.at(-1)[1]) && !('pasos' in vivoW.at(-1)[1]), 'si no cuadra con la serie del descanso, el descanso de siempre («+30 s» y «Saltar»)');
  EC.borrarEnCurso(ATL, 's9');
}
{
  const des2 = leer('nativa/ios/App/Compartido/Descanso.swift');
  const vivo2 = leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift');
  const plugin2 = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
  const capt2 = leer('nativa/capturas/Capturas.swift');
  const emp = plugin2.slice(plugin2.indexOf('@objc func descansoEmpezar'), plugin2.indexOf('@objc func sesionVivo'));
  check(/if let marca \{\s*estado\.marca = marca\s*estado\.descanso = call\.getInt\("descanso"\)\.map \{ min\(max\(0, \$0\), 900\) \}\s*estado\.rpe = call\.getDouble\("rpe"\)\.flatMap \{ RPEBloqueo\.centro\(\$0\) \}/.test(emp),
    'en el iPhone, el descanso guarda la serie que viene (marca, descanso de detrás y RPE pautado)');
  check(/PasosBloqueo\.guardar\(marca == nil \? nil : call\.getArray\("pasos"\) as\? \[\[String: Any\]\], desde: fecha\(call, "desde"\)\)/.test(emp)
    && (plugin2.match(/PasosBloqueo\.guardar\(/g) || []).length === 2 && /PasosBloqueo\.olvidar\(\)/.test(plugin2.slice(plugin2.indexOf('@objc func descansoTerminar'))),
    'y las series que vienen (en el descanso y en la sesión); al terminar la sesión, se olvidan');
  const bd = vivo2.slice(vivo2.indexOf('struct BotonesDescanso'), vivo2.indexOf('struct DescansoBloqueada'));
  check(/@Environment\(\\\.descansoAcabado\) private var acabado/.test(bd) && /if acabado, estado\.marca != nil \{\s*if let r = estado\.rpe \{ BotonesRPE\(objetivo: r\) \} else \{ BotonHecha\(\) \}\s*\} else \{\s*Botones\(\)/.test(bd),
    'al acabar el descanso (lo sabe el sistema aunque la app duerma), los botones de la serie que viene: RPE o «Hecha»; mientras corre, «+30 s» y «Saltar»');
  const dbq = vivo2.slice(vivo2.indexOf('struct DescansoBloqueada'), vivo2.indexOf('// MARK: (mejoras nativas'));
  const iab = vivo2.slice(vivo2.indexOf('struct IslaAbajo: View'), vivo2.indexOf('/// (18/12/2026) Los botones del descanso'));
  check(/BotonesDescanso\(estado: estado\)\.padding\(\.top, 4\)/.test(dbq) && !/\bBotones\(\)/.test(dbq) && /BotonesDescanso\(estado: estado\)/.test(iab) && !/\bBotones\(\)/.test(iab), 'en la pantalla bloqueada y en la isla');
  const th = des2.slice(des2.indexOf('static func trasHecha'), des2.indexOf('private static func ponerSerie'));
  check(/guard e\.enSerie \|\| \(!e\.esHoy && e\.fin <= ahora\.addingTimeInterval\(1\)\) else \{ return nil \}/.test(th) && /let sig = PasosBloqueo\.tras\(marca\)/.test(th) && /if let sig \{ ponerSerie\(&e, sig, enSerie: false, tras: marca, rpe: rpe\) \}/.test(th),
    'un toque desde el descanso acabado marca la serie; el descanso nuevo ya lleva la siguiente (y al acabar, otra vez sus botones)');
  check(/e\.modo = "serie"; e\.inicio = desde; e\.fin = desde\s*ponerSerie\(&e, sig, enSerie: true, tras: marca, rpe: rpe\)/.test(th), 'sin descanso detrás (superserie), pasa a la siguiente en la tarjeta de la sesión');
  check(/static func saltar\(\) async/.test(des2) && /await Descanso\.saltar\(\)/.test(des2.slice(des2.indexOf('struct DescansoSaltar'))) && /a\.contentState\.marca != nil,\s*let desde = PasosBloqueo\.desde else \{ await terminar\(\); return \}/.test(des2),
    '«Saltar» con la serie que viene: pasa a esa serie con sus botones; sin ella, se quita como siempre');
  check(/static func tras\(_ marca: String\) -> Paso\?/.test(des2) && /6 \* 3600/.test(des2.slice(des2.indexOf('enum PasosBloqueo'), des2.indexOf('enum RPEBloqueo'))) && /UserDefaults\.standard\.set\(g, forKey: clave\)/.test(des2),
    'las series que vienen se guardan en el iPhone (aunque la app se cierre) y caducan a las seis horas');
  check(/descansoRPE\.rpe = 8/.test(capt2) && /DescansoBloqueada\(estado: descansoRPE\)[^\n]*descansoAcabado, true/.test(capt2) && /IslaPrueba\(estado: descansoRPE\)\.environment\(\\\.descansoAcabado, true\)/.test(capt2), 'las capturas de los widgets lo pintan');
}

console.log('\nEl RPE, siempre (Pelayo, 18/12/2026, 22:16: «Sí, siempre»)');
{
  const PB = await import('../web/src/logica/plan-bloqueo.js');
  check(PB.rpeParaBloqueo(8.5) === 8.5 && PB.rpeParaBloqueo(7.3) === 7.5, 'con RPE pautado, el pautado en medio (como hasta ahora)');
  check(PB.rpeParaBloqueo(null, { 1: { rpe: 9 }, 2: { rpe: 8.5 } }, 3) === 8.5 && PB.rpeParaBloqueo(null, { 1: { rpe: 7 }, 3: { rpe: 9 } }, 3) === 7,
    'sin pautado, alrededor del RPE de la serie anterior de ese ejercicio hoy');
  check(PB.rpeParaBloqueo(null, {}, 1) === 8 && PB.rpeParaBloqueo(null, { 1: { rpe: null } }, 2) === 8 && PB.rpeParaBloqueo(null, { 1: { rpe: 11 } }, 2) === 10, 'si no hay ninguno, alrededor de 8 (y nunca fuera de 6 a 10)');
  check(PB.siguienteBloqueo({ marca: 'a:2', reps: 8, rpeBloqueo: 8 }).rpe === 8 && PB.siguienteBloqueo({ marca: 'a:2', reps: 8, rpe: 9, rpeBloqueo: 9 }).rpe === 9, 'el descanso lleva el de la pantalla bloqueada, también sin pautado');
  const ses2 = leer('web/src/ui/atleta/Sesion.jsx');
  check(/paraHecha\.rpeBloqueo = rpeParaBloqueo\(rr, hechas\[pe\.id\], prox\.numero\)/.test(ses2) && /if \(rr != null\) paraHecha\.rpe = rr;/.test(ses2), 'la sesión lo calcula para cada serie; el del reloj (rpe) sigue siendo solo el pautado');
  check(/e\.rpeBloqueo = x\.rpeBloqueo/.test(leer('web/src/ui/widgets-app.js')), 'y se lo manda al iPhone');
  const d3 = leer('nativa/ios/App/Compartido/Descanso.swift');
  check(/e\.rpe = RPEBloqueo\.centro\(p\.rpe \?\? \(mismo \? rpe : nil\) \?\? 8\)/.test(d3), 'al encadenar series en el iPhone: el pautado, o el que se acaba de tocar en ese ejercicio, o 8 (nunca «Hecha» sola)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
