// (19/12/2026) Lo que Pelayo vio en el Apple Watch entrenando (con fotos): el pulso de tres cifras partido en dos líneas
// («11 ppm» y un «3» debajo), el descanso sin los kilos ni las repeticiones de la serie que viene, «Serie 4 de 4» sin
// «Hecha» al acabar el descanso con el móvil bloqueado (había que ir al iPhone para seguir), el entreno en Salud con 0 kcal
// y «1,2 kg» por 1,25 kg.
//   node test/reloj-1219.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// Un localStorage y un Capacitor de mentira
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const vivo = [];
const plugins = {
  FbeWidgets: {
    sesionVivo: async (e) => { vivo.push(['sesion', e]); return { ok: true }; },
    descansoEmpezar: async (e) => { vivo.push(['descanso', e]); return { ok: true }; },
    descansoTerminar: async () => { vivo.push(['fuera']); },
  },
};
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
globalThis.window = new EventTarget();

console.log('\n1 · El descanso lleva al reloj el plan desde la serie que viene (web)');
{
  const EC = await import('../web/src/ui/en-curso.js');
  const WA = await import('../web/src/ui/widgets-app.js');
  const ATL = 'atl-1', desde = Date.now() - 20 * 60000;
  // tras marcar la 2.ª de dominadas: lo que toca es la 3.ª (la primera del plan)
  const plan = [
    { m: 'dom:3', e: 'Dominadas neutras', s: 'Serie 3 de 4', kg: 1.25, reps: 8, d: 180 },
    { m: 'dom:4', e: 'Dominadas neutras', s: 'Serie 4 de 4', kg: 1.25, reps: 8, d: 120 },
    { m: 'pi:1', e: 'Press inclinado en máquina', s: 'Serie 1 de 3', kg: 40, reps: 10, d: 120 },
  ];
  const base = { id: 's1', nombre: 'Día 2: Torso', ejercicio: 'Dominadas neutras', siguiente: 'Serie 3 de 4: 1,25 kg × 8', hechas: 6, total: 20, desde,
    marca: 'dom:3', kg: 1.25, reps: 8, descansoSig: 180, unidad: 'kg', paso: 1, plan };
  await WA.seguirSesion(ATL);
  EC.guardarEnCurso(ATL, { ...base, descanso: { fin: Date.now() + 180000, total: 180 } });
  WA.descansoVivo({ fin: Date.now() + 180000, serie: 'Serie 3 de 4', ejercicio: 'Dominadas neutras', ahora: '1,25 kg × 8' });
  const d = vivo.filter((x) => x[0] === 'descanso').at(-1)?.[1];
  check(d && d.marca === 'dom:3' && Array.isArray(d.plan) && d.plan.length === 3 && d.plan[0].m === 'dom:3' && d.plan[0].kg === 1.25 && d.unidad === 'kg',
    'en el descanso, el plan entero desde la serie que viene (la 3.ª: 1,25 kg × 8) y la unidad');
  check(d.serie === 'Serie 3 de 4' && d.ahora === '1,25 kg × 8', 'y, como siempre, la serie y lo propuesto aparte (el reloj los junta si no hay plan)');
  // un descanso que enseña otra serie (no la del plan): sin plan (mejor que poner otra)
  WA.descansoVivo({ fin: Date.now() + 120000, serie: 'Serie 4 de 4', ejercicio: 'Dominadas neutras', ahora: '1,25 kg × 8' });
  const d2 = vivo.filter((x) => x[0] === 'descanso').at(-1)?.[1];
  check(d2 && !('plan' in d2) && !('marca' in d2), 'si el descanso enseña otra serie que la del plan, no lleva plan ni marca');
  EC.borrarEnCurso(ATL, 's1');
}

console.log('\n2 · El iPhone: el descanso del reloj con su plan y «Hecha» tras pasar solo (Swift)');
{
  const wp = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
  const des = wp.slice(wp.indexOf('@objc func descansoEmpezar'), wp.indexOf('@objc func sesionVivo'));
  check(/var v = vivoReloj\(call, modo: "descanso", fin: fin\)/.test(des) && /if marca != nil, let plan = call\.getArray\("plan"\) as\? \[\[String: Any\]\], !plan\.isEmpty/.test(des)
    && /v\["plan"\] = Array\(plan\.prefix\(30\)\)\.map\(RelojPuente\.limpiarPaso\)/.test(des) && /RelojPuente\.shared\.mandarVivo\(v\)/.test(des),
    'el descanso que manda la app lleva al reloj el plan (solo con serie que marcar)');
  const rp = leer('nativa/ios/App/App/RelojPuente.swift');
  const th = rp.slice(rp.indexOf('private func trasHecha'), rp.indexOf('private static func pasoDel'));
  check(/let resto: \[\[String: Any\]\] = i\.map \{ Array\(plan\.dropFirst\(\$0 \+ 1\)\) \} \?\? \[\]/.test(th) && /v\["plan"\] = resto/.test(th) && /v = Self\.en\(v, p\)/.test(th),
    'tras «Hecha» (reloj o pantalla bloqueada): el descanso lleva el plan desde la que viene; sin descanso (superserie), la siguiente ya');
  check(/self\?\.trasHecha\(marca: n\.userInfo\?\["marca"\] as\? String/.test(rp), 'desde la pantalla bloqueada, con la serie que se marcó');
  const h = rp.slice(rp.indexOf('private func hecha'), rp.indexOf('private func descanso('));
  check(/-> Bool/.test(h) && /guard let p = Self\.pasoDel\(v, marca\) else \{ return false \}/.test(h) && /return true/.test(h),
    '«Hecha» de una serie que el reloj puso solo tras el descanso (aquí aún era el descanso): se toma del plan');
  check(/if \(message\["accion"\] as\? String\) == "hecha"/.test(rp) && /c\["ok"\] = ok/.test(rp) && /DispatchQueue\.main\.sync/.test(rp),
    'y responde si la ha tomado (si la app se había cerrado y no sabe qué serie toca, el reloj sigue solo)');
  check(/case "saltar":[\s\S]{0,600}v\["fin"\] = Date\(\)\.timeIntervalSince1970/.test(rp), '«Saltar» desde el reloj acaba también el descanso de aquí');
  check(/static func textoPaso/.test(rp) && /String\(format: "%\.2f", r\)/.test(rp), 'la serie que viene, escrita como en el reloj («Serie 3 de 4 · 1,25 kg × 8»)');
}

console.log('\n3 · El reloj (Swift)');
{
  const rc = leer('nativa/ios/App/FBEReloj/RelojConexion.swift');
  const rv = leer('nativa/ios/App/FBEReloj/RelojVistas.swift');
  const ap = rc.slice(rc.indexOf('private func aplicar'), rc.indexOf('private func tacto'));
  check(/if let n = nueva, n\.modo == "descanso", let p = n\.plan\.first \{\s*if let f = n\.fin, f > Date\(\) \{ esperarDescanso\(p\) \} else \{ vivo = n\.en\(p\) \}/.test(ap),
    'al acabar el descanso, la serie que viene sale sola en el reloj, con su «Hecha», aunque el iPhone duerma');
  check(/if accion == "saltar", let v = vivo, v\.modo == "descanso", let p = v\.plan\.first \{ siguienteTras\?\.cancel\(\); vivo = v\.en\(p\) \}/.test(rc), '«Saltar» en el reloj: la siguiente, al momento');
  check(/if let i \{ n\.plan = Array\(v\.plan\.dropFirst\(i \+ 1\)\) \}/.test(rc), 'sin el iPhone, el plan del descanso también empieza en la serie que viene');
  check(/if \(r\["ok"\] as\? Bool\) == false \{ Task \{ @MainActor in self\.hechaSinIphone\(m\) \} \}/.test(rc), 'si el iPhone no ha podido tomar «Hecha», el reloj sigue solo y se la manda aparte');
  check(/static func luego\(_ v: SesionVivaReloj\) -> String\?/.test(rv) && /if let p = v\.plan\.first \{ return p\.texto \}/.test(rv) && /return "\\\(s\) · \\\(a\)"/.test(rv)
    && /if let siguiente = Self\.luego\(vivo\)/.test(rv), 'en el descanso, «Luego:» con los kilos y las repeticiones de la serie que viene');
  check(/for sep in \[" · ", ": "\]/.test(rv), '«Serie 2 de 4» sale encima de los kilos también como lo manda la app («Serie 2 de 4: 80 kg × 6»)');
  const pulso = rv.slice(rv.indexOf('@ViewBuilder private var contenido'), rv.indexOf('} else if entreno.activo'));
  check(/Text\("\\\(bpm\)"\)[\s\S]{0,200}\.lineLimit\(1\)\.minimumScaleFactor\(0\.5\)\.layoutPriority\(1\)/.test(pulso) && /Text\("ppm"\)[\s\S]{0,140}\.lineLimit\(1\)\.fixedSize\(\)/.test(pulso),
    'el pulso de tres cifras, en una línea (encoge antes que partirse)');
  check(/static func cifraKg/.test(rc) && /String\(format: "%\.2f", r\)/.test(rc) && /private func numero\(_ v: Double\) -> String \{ PasoReloj\.cifraKg\(v\) \}/.test(rv) && !/%\.1f/.test(rv),
    'los kilos con dos decimales: 1,25 (antes «1,2»)');
  check(/"ahora": "100 kg × 6"/.test(rc) && /"plan": \[\["m": "demo:4"/.test(rc), 'la captura del descanso, como llega de verdad (la serie, lo propuesto aparte y el plan)');
}

console.log('\n4 · Las calorías del entreno');
{
  const re = leer('nativa/ios/App/FBEReloj/RelojEntreno.swift');
  const rp = leer('nativa/ios/App/App/RelojPuente.swift');
  const sp = leer('nativa/ios/App/App/FbeSaludPlugin.swift');
  const ei = leer('nativa/ios/App/App/EntrenoIphone.swift');
  check(/forIdentifier: \.activeEnergyBurned\) \{ escribir\.insert\(kcal\)/.test(re) && /forIdentifier: \.basalEnergyBurned\) \{ escribir\.insert\(basal\)/.test(re), 'el reloj pide apuntar las calorías activas y las de reposo');
  check(/static var tiposEnergia: \[HKQuantityType\]/.test(rp) && /\.activeEnergyBurned\), HKQuantityType\.quantityType\(forIdentifier: \.basalEnergyBurned\)/.test(rp), 'las dos, en un sitio');
  const an = sp.slice(sp.indexOf('@objc func anillosPoner'), sp.indexOf('/// entrenoEmpezar'));
  check(/for t in RelojPuente\.tiposEnergia \{ escribir\.insert\(t\); leer\.insert\(t\) \}/.test(an), 'al activar «Tus sesiones en los anillos», el iPhone pide también las calorías (vale para el reloj)');
  check(/for t in RelojPuente\.tiposEnergia \{ escribir\.insert\(t\); leer\.insert\(t\) \}/.test(ei), 'el entreno del propio iPhone, también');
  const ab = rp.slice(rp.indexOf('private func abrirEnReloj'), rp.indexOf('/// (nativas 3) Los ajustes del reloj'));
  check(/Self\.anillos && Self\.tiposEnergia\.contains \{ salud\.authorizationStatus\(for: \$0\) == \.notDetermined \}/.test(ab) && /salud\.startWatchApp\(with: c\)/.test(ab),
    'quien lo activó antes: al empezar la sesión se piden una vez, y luego se abre el reloj');
  check(/Tus sesiones en los anillos», el entreno se guarda en tu Salud con su pulso y sus calorías/.test(leer('web/src/legal.js')), 'la política ya lo dice (con su pulso y sus calorías): no cambia');
  // (19/12/2026, 15:38, Pelayo: «Me vale el texto si») y el permiso de Salud del iPhone también lo dice
  check(/tus sesiones de entrenamiento \(con su pulso, sus calorías y su esfuerzo si activas «Tus sesiones en los anillos»\)/.test(leer('nativa/ios/App/App/Info.plist')), 'el permiso de Salud del iPhone nombra las calorías del entreno (texto aprobado)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
