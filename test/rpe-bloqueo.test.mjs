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
check(/SeriesHechas\.anadir\(marca: marca, rpe: rpe\)/.test(intento) && /Descanso\.trasHecha\(marca: marca\)/.test(intento) && /SeriesHechas\.avisar\(x, fin: fin\)/.test(intento),
  'y hace lo mismo que «Hecha» (la serie a la cola de la sesión, el descanso empieza, aviso a la web y al reloj), con el RPE');
check(/estado\.rpe = marca == nil \? nil : call\.getDouble\("rpe"\)\.flatMap \{ RPEBloqueo\.centro\(\$0\) \}/.test(plugin), 'la sesión le pasa el pautado (el mismo que al reloj) solo si hay serie que marcar');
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

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
