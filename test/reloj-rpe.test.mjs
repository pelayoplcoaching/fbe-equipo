// El Apple Watch, 16/12/2026 (visto bueno de Pelayo, 18:27): (1) el RPE desde el reloj: si la serie lo pide (como en el
// móvil), tras «Hecha» el reloj pregunta «¿Qué RPE?» con la corona (de 6 a 10, de medio en medio) y «Saltar»; (2) el reloj
// recibe la sesión desde «Empezar» en el iPhone, sin esperar a apuntar la primera serie en el móvil.
//   node test/reloj-rpe.test.mjs
import { readFileSync } from 'node:fs';
import { rpeReloj, rpeDeFuera, RPE_TECLADO } from '../web/src/logica/teclado.js';
import { planReloj } from '../web/src/logica/plan-reloj.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// Un localStorage y un Capacitor de mentira (como en test/mejoras-nativas.test.mjs)
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const vivo = [];
const plugins = {
  FbeWidgets: {
    sesionVivo: async (e) => { vivo.push(['sesion', e]); return { ok: true }; },
    descansoEmpezar: async (e) => { vivo.push(['descanso', e]); return { ok: true }; },
    descansoTerminar: async () => { vivo.push(['fuera']); },
  },
  FbeSalud: { entrenoEmpezar: async (o) => { vivo.push(['entreno', o.nombre]); return { ok: true }; } },
};
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
globalThis.window = new EventTarget();

console.log('\n1 · El RPE con el que empieza la corona');
{
  check(rpeReloj({}, { reps: 8 }) === null && rpeReloj(null) === null, 'si la serie no pide RPE (ni RPE ni RIR en la pauta), no hay pautado');
  check(rpeReloj({ rpe_objetivo: 8 }) === 8 && rpeReloj({ rpe_objetivo: '7.5' }) === 7.5, 'con RPE objetivo, empieza en ese');
  check(rpeReloj({ rir_objetivo: 2 }) === 8 && rpeReloj({ rir_objetivo: 1 }) === 9, 'con RIR objetivo, en 10 menos el RIR');
  check(rpeReloj({ rpe_objetivo: 7 }, { rpe: 8.5 }) === 8.5 && rpeReloj({}, { rpe: 9 }) === 9, 'el de lo propuesto para esa serie manda (y con él también lo pide)');
  check(rpeReloj({ rpe_objetivo: 5 }) === 6 && rpeReloj({ rir_objetivo: -1 }) === 10 && rpeReloj({ rpe_objetivo: 7.3 }) === 7.5, 'dentro de la escala: de 6 a 10, de medio en medio');
  check(rpeReloj({ rpe_objetivo: 'alto' }) === 8, 'si no se entiende el objetivo, en 8');
  check(RPE_TECLADO.every((v) => rpeDeFuera(v) === v) && rpeDeFuera(11) === '' && rpeDeFuera(5.9) === '' && rpeDeFuera(10.1) === '' && rpeDeFuera('') === '' && rpeDeFuera('alto') === '' && rpeDeFuera(null) === '' && rpeDeFuera(undefined) === '', 'lo que llega del reloj solo se apunta si es de la escala (si no, sin RPE)');
  // (26/12/2026, vídeo de Pelayo) con la corona aún girando llegaba 7,96: no se pierde, es un 8
  check(rpeDeFuera(7.96) === 8 && rpeDeFuera(7.58) === 7.5 && rpeDeFuera(7.06) === 7 && rpeDeFuera(9.99) === 10 && rpeDeFuera(6.01) === 6, 'si llega a medio girar, el punto de la escala más cercano');
}

console.log('\n2 · Las series que se lleva el reloj, con su RPE');
{
  const ejs = [{ id: 'a', nombre: 'Sentadilla', series: 2, rpe_objetivo: 8 }, { id: 'b', nombre: 'Curl', series: 1 }];
  const plan = planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: () => ({ kg: 80, reps: 6 }), descansoDe: () => 120, rpeDe: (x, k, pr) => rpeReloj(x, pr) });
  check(plan.length === 3 && plan[0].r === 8 && plan[1].r === 8 && !('r' in plan[2]), 'cada serie lleva el RPE si lo pide (la del curl, sin él)');
  // (23/12/2026, Pelayo) el reloj lo pregunta en todas: sin pautado, empieza en el de la serie anterior de ese ejercicio o en 8
  const { rpeParaBloqueo, pasosBloqueo } = await import('../web/src/logica/plan-bloqueo.js');
  const hechasB = { b: { 1: { rpe: 9 } } }, ejs2 = [ejs[0], { ...ejs[1], series: 3 }];
  const todas = planReloj({ ejercicios: ejs2, hechas: hechasB, prox: { id: 'a', numero: 1 }, propuestaDe: () => ({ kg: 80, reps: 6 }), descansoDe: () => 120, rpeDe: (x, k, pr) => rpeReloj(x, pr), rpeSin: (x, k) => rpeParaBloqueo(null, hechasB[x.id], k) });
  check(todas.length === 4 && todas.every((x) => x.r >= 6 && x.r <= 10) && todas[0].r === 8 && !todas[0].l && todas[2].r === 9 && todas[2].l === 1, 'en todas las series: las que no lo piden, desde el de la serie anterior de ese ejercicio');
  check(planReloj({ ejercicios: ejs2, hechas: {}, prox: { id: 'b', numero: 1 }, propuestaDe: () => ({ reps: 6 }), descansoDe: () => 60, rpeSin: (x, k) => rpeParaBloqueo(null, {}, k) })[0].r === 8, 'y en 8 si es la primera');
  const pb = pasosBloqueo(todas);
  check(pb[0].r === 8 && !('r' in pb[2]), 'la pantalla bloqueada sigue como estaba: sin pautado, sus botones van alrededor del último que se tocó');
  check(!('r' in planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: () => ({ reps: 6 }), descansoDe: () => 60 })[0]), 'sin rpeDe (como antes), sin RPE');
  check(planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: () => ({ reps: 6 }), descansoDe: () => 60, rpeDe: () => { throw new Error('x'); } }).length === 3, 'si falla, el plan sigue igual');
}

console.log('\n3 · El reloj desde «Empezar» (sin series todavía)');
{
  const EC = await import('../web/src/ui/en-curso.js');
  const WA = await import('../web/src/ui/widgets-app.js');
  const ATL = 'atl-1';
  await WA.seguirSesion(ATL);
  check(!vivo.length, 'sin empezar, nada');
  const base = { id: 's1', nombre: 'Pierna A', ejercicio: 'Sentadilla', siguiente: 'Serie 1 de 4: 80 kg × 6', hechas: 0, total: 20, desde: null, marca: 'a:1', reps: 6, kg: 80, unidad: 'kg', paso: 2.5, descansoSig: 120, rpe: 8 };
  const t0 = Date.now();
  WA.sesionEmpezada(ATL, base, 's1');
  await new Promise((r) => setTimeout(r, 10));
  const u = vivo.find((x) => x[0] === 'sesion');
  check(!!u && u[1].sesion === 'Pierna A' && u[1].hechas === 0 && u[1].marca === 'a:1' && u[1].reps === 6 && u[1].kg === 80, 'al pulsar «Empezar», la sesión va al reloj y a la pantalla bloqueada con la primera serie lista para «Hecha»');
  check(u?.[1].rpe === 8, 'con el RPE con el que empieza la corona (la serie lo pide)');
  check(u?.[1].desde >= t0 && u[1].desde <= Date.now(), 'el reloj de la sesión cuenta desde «Empezar»');
  check(vivo.some((x) => x[0] === 'entreno'), 'y empieza el entreno (como antes con la primera serie)');
  check(!EC.leerEnCurso(ATL), 'la píldora «Sesión en curso» sigue saliendo solo desde la primera serie (no se guarda nada)');
  const n = vivo.length;
  WA.sesionEmpezada(ATL, base, 's1');
  check(vivo.length === n, 'lo mismo otra vez, no se repite');
  // La primera serie: la toma «Sesión en curso», sin quitarla entre medias (el reloj no corta el entreno)
  EC.guardarEnCurso(ATL, { ...base, marca: 'a:2', siguiente: 'Serie 2 de 4: 80 kg × 6', hechas: 1, desde: Date.now() });
  const tras = vivo.slice(n);
  check(!tras.some((x) => x[0] === 'fuera') && tras.at(-1)?.[0] === 'sesion' && tras.at(-1)[1].hechas === 1 && tras.at(-1)[1].marca === 'a:2', 'tras la primera serie sigue sin cortes, con la serie siguiente');
  check(tras.at(-1)?.[1].desde === u[1].desde, 'y el reloj de la sesión sigue contando desde «Empezar» (no vuelve a cero)');
  check(vivo.filter((x) => x[0] === 'entreno').length === 1, 'el entreno no se empieza dos veces');
  EC.borrarEnCurso(ATL, 's1');
  WA.sesionEmpezada(ATL, null, 's1');
  check(vivo.at(-1)[0] === 'fuera', 'al terminar la sesión, se quita');
  // Empezada y sin ninguna serie: se quita al terminarla…
  vivo.length = 0;
  WA.sesionEmpezada(ATL, { ...base, id: 's2', nombre: 'Torso A' }, 's2');
  check(vivo.at(-1)?.[0] === 'sesion' && vivo.at(-1)[1].sesion === 'Torso A', 'otra sesión empezada, al reloj');
  WA.sesionEmpezada(ATL, null, 's2');
  check(vivo.at(-1)?.[0] === 'fuera', 'terminada sin series: se quita');
  // …y a las dos horas sin ninguna serie
  vivo.length = 0;
  const ahora = Date.now;
  WA.sesionEmpezada(ATL, { ...base, id: 's3', nombre: 'Pierna B' }, 's3');
  Date.now = () => ahora() + WA.ESPERA_EMPEZADA + 5000;
  WA.sesionEmpezada(ATL, null, 'otra');   // (cualquier repaso: no es la suya, pero se mira si sigue vigente)
  EC.guardarEnCurso(ATL, { id: 'x', nombre: 'x', hechas: 0 });   // (no vale: hechas 0; solo dispara el repaso)
  window.dispatchEvent(new Event(EC.EVENTO_EN_CURSO));
  Date.now = ahora;
  check(vivo.at(-1)?.[0] === 'fuera', 'empezada y sin ninguna serie en dos horas: se quita (el reloj no se queda con el entreno abierto)');
}

console.log('\n4 · La sesión de la app');
{
  const ses = leer('web/src/ui/atleta/Sesion.jsx');
  check(ses.includes("(todas.length > 0 || (empezada && esApp()))") && ses.includes('if (todas.length > 0) enCurso.current = x; else empezadaReloj.current = x;'), 'desde «Empezar» (solo en la app) se prepara lo del reloj; la píldora, desde la primera serie');
  check(ses.includes('m.sesionEmpezada(atleta.id, r, id)') && ses.includes('det.datos.sesion?.completada'), 'se lo pasa al reloj y lo quita al terminarla');
  check(ses.includes('paraHecha.rpe = paraHecha.rpeBloqueo = rpeParaBloqueo(rpeReloj(pe, prop), hechas[pe.id], prox.numero);') && ses.includes('rpeDe: (x, k, pr) => rpeReloj(x, pr), rpeSin: (x, k) => rpeParaBloqueo(null, hechas[x.id], k)'), 'la serie que toca y las que vienen, siempre con su RPE (el pautado, el de la anterior o 8)');
  check(ses.includes('guardar(x, numero, { kg, reps, rpe: rpeDeFuera(h.rpe) }, { desde: Number(h.t) });'), 'la serie marcada en el reloj se apunta con el RPE elegido');
}

console.log('\n5 · El iPhone y el reloj (compilación nueva)');
{
  const wp = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift'), pu = leer('nativa/ios/App/App/RelojPuente.swift'), de = leer('nativa/ios/App/Compartido/Descanso.swift');
  const rc = leer('nativa/ios/App/FBEReloj/RelojConexion.swift'), rv = leer('nativa/ios/App/FBEReloj/RelojVistas.swift');
  check(/if let r = call\.getDouble\("rpe"\), r >= 6, r <= 10 \{ v\["rpe"\] = r \}/.test(wp) && /p\["r"\] = r/.test(pu), 'el iPhone pasa al reloj el RPE de la serie y el de cada una de las que vienen');
  check(/rpe: m\["rpe"\] as\? Double\)/.test(pu) && /rpe: userInfo\["rpe"\] as\? Double\)/.test(pu) && /if let rpe, rpe >= 6, rpe <= 10 \{ x\["rpe"\] = rpe \}/.test(de), 'y guarda el que llega del reloj (con o sin el iPhone a mano)');
  check(/var rpe: Double\?/.test(rc) && /v\.rpe = p\.r/.test(rc) && /func mandarHecha\(marca: String, kg: Double\?, reps: Int, rpe: Double\? = nil\)/.test(rc) && /if let rpe \{ m\["rpe"\] = rpe \}/.test(rc), 'el reloj lo lee, lo sigue en las series de después y lo manda con «Hecha»');
  check(rv.includes('Text("¿Qué RPE?")') && rv.includes('Text("Saltar")') && /\.digitalCrownRotation\(corona\(\$rpeCorona, \$rpe, paso: 0\.5, desde: 6, hasta: 10\), from: 6, through: 10, by: 0\.5/.test(rv), '«¿Qué RPE?» con la corona, de 6 a 10 de medio en medio, y «Saltar» (textos aprobados)');
  check(/if let r = vivo\.rpe \{/.test(rv) && rv.includes('mandar(m, rpe: rpe)') && rv.includes('mandar(m, rpe: nil)') && rv.includes('.accessibilityLabel("Hecha")'), 'si le llega un RPE (desde el 23/12, en todas); el check la apunta con él y «Saltar», sin él');
  check(rv.includes('import WatchKit') && rv.includes('.accessibilityAdjustableAction'), 'con VoiceOver, también se cambia (arriba y abajo)');
  check(rv.includes('lector.scrollTo(SerieHechaReloj.idRpe, anchor: .bottom)') && rv.includes('.id(Self.idRpe)'), 'al abrirse, la pantalla baja hasta tenerla entera a la vista (con el check y «Saltar»)');
  check(leer('.github/workflows/ios-capturas-reloj.yml').includes('for escena in hoy descanso serie hecha vacio rpe lista pulso; do') && rc.includes('case "rpe":'), 'una captura de repaso con la pregunta abierta');
}

console.log('\n6 · Mientras gira la corona, solo los puntos que se pueden marcar (26/12/2026)');
{
  const rv = leer('nativa/ios/App/FBEReloj/RelojVistas.swift'), rc = leer('nativa/ios/App/FBEReloj/RelojConexion.swift');
  // (el cálculo del reloj, tal cual está escrito en Swift, pasado a JavaScript)
  const cuerpo = rc.match(/static func fijar\(_ v: Double, antes: Double, paso: Double, desde: Double, hasta: Double\) -> Double \{\n([\s\S]*?)\n    \}/)?.[1] || 'return NaN';
  const js = cuerpo.replace(/guard (.+?), (.+?) else \{ return antes \}/, 'if (!($1 && $2)) return antes;').replace(/let (\w+) = \((.+)\)\.rounded\(\)/, 'const $1 = Math.sign($2) * Math.round(Math.abs($2));')
    .replace(/\b(abs|min|max)\(/g, 'Math.$1(').replace(/Math\.Math\./g, 'Math.');
  const fijar = new Function('v', 'antes', 'paso', 'desde', 'hasta', js);
  // girar: de un valor a otro en muchos pasitos, como la corona, y todo lo que se ha visto por el camino
  const girar = (de, a, paso, desde, hasta) => { let f = de; const vistos = [f]; for (let k = 1; k <= 400; k++) { f = fijar(de + ((a - de) * k) / 400, f, paso, desde, hasta); if (f !== vistos[vistos.length - 1]) vistos.push(f); } return vistos; };
  check(girar(7.5, 10, 0.5, 6, 10).join() === '7.5,8,8.5,9,9.5,10' && girar(8, 6, 0.5, 6, 10).join() === '8,7.5,7,6.5,6', 'el RPE pasa de medio en medio, sin nada entre medias');
  check(girar(12, 8, 1, 0, 100).join() === '12,11,10,9,8' && girar(60, 65, 2.5, 0, 1000).join() === '60,62.5,65', 'las repeticiones, de una en una, y los kilos, de disco en disco');
  check(girar(16, 20, 2.5, 0, 1000).join() === '16,17.5,20' && girar(16, 12, 2.5, 0, 1000).join() === '16,15,12.5', 'con unos kilos fuera de la escala (16), nunca salta hacia el lado contrario');
  check(fijar(16.4, 16, 2.5, 0, 1000) === 16 && fijar(8.2, 8, 0.5, 6, 10) === 8, 'un roce de la corona no cambia nada');
  check(fijar(10.4, 9.5, 0.5, 6, 10) === 10 && fijar(5.2, 6.5, 0.5, 6, 10) === 6 && fijar(9, 8, 0, 6, 10) === 8, 'y no se sale de la escala');
  check((rv.match(/\.digitalCrownRotation\(/g) || []).length === 2 && !/digitalCrownRotation\([^\n]*\?\s*\$kg\b/.test(rv) && /corona\(\$kgCorona, \$kg, paso: paso/.test(rv) && /corona\(\$repsCorona, \$reps, paso: 1/.test(rv), 'ninguna cifra va atada directamente a la corona (ni los kilos ni las repeticiones)');
  check(/cifra\(numero\(kg\)/.test(rv) && /Text\(numero\(rpe\)\)/.test(rv) && /mandar\(m, rpe: rpe\)/.test(rv) && /kg: conKg \? kg : nil, reps: Int\(reps\), rpe: rpe\)/.test(rv), 'lo que se enseña y lo que se manda es lo fijado');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
