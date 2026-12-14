// (Belleza Excelsior, 12/12/2026) Lo que se siente, se ve moverse y se oye en lo nuevo de la app: que no se pierda.
//   node test/belleza-excelsior.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { mal++; console.log('  ✗ ' + m); } };
const lee = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const R = 'nativa/ios/App/';

console.log('\nEl reloj se siente');
{
  const c = lee(R + 'FBEReloj/RelojConexion.swift'), e = lee(R + 'FBEReloj/RelojEntreno.swift'), v = lee(R + 'FBEReloj/RelojVistas.swift');
  check(/case \(nil, \.some\): reloj\.play\(\.start\)/.test(c) && /case \(\.some, nil\): reloj\.play\(\.stop\)/.test(c), 'un toque al empezar la sesión y otro al acabar');
  check(/hb > ha/.test(c) && /reloj\.play\(\.success\)/.test(c) && /reloj\.play\(\.click\)/.test(c), 'serie apuntada: un toque; todas hechas: el de éxito');
  check(/accion == "mas30" \? \.directionUp : \.directionDown/.test(c), '«+30 s» y «Saltar» se distinguen sin mirar');
  check(/play\(\.failure\)/.test(e) && /if tacto \{ WKInterfaceDevice\.current\(\)\.play\(\.start\) \}/.test(e) && /if tacto \{ WKInterfaceDevice\.current\(\)\.play\(\.stop\) \}/.test(e), 'medir, dejar de medir y sin permiso, cada uno con su toque (sin repetir el de la sesión)');
  check(/historial = Array\(\(self\.historial \+ \[n\]\)\.suffix\(24\)\)/.test(e) && /historial = \[\]\n    \}/.test(e), 'la línea del pulso vive solo en memoria (24 lecturas) y se borra al acabar');
  check(/isLuminanceReduced/.test(v) && /Color\.black\.ignoresSafeArea\(\)/.test(v), 'con la muñeca bajada, fondo negro y sin resplandores');
  check(/accessibilityReduceMotion/.test(v) && /if tenue \|\| quieto \{\s*dibujo/.test(v), 'con «reducir movimiento», el corazón quieto');
  check(/\.task\(id: vivo\.fin\)/.test(v) && /fin\.addingTimeInterval\(-10\), fin/.test(v), 'la pantalla del reloj se pone al día a falta de 10 s y al acabar el descanso, sin esperar al iPhone');
}

console.log('\nLos widgets y la sesión en vivo');
{
  const d = lee(R + 'Compartido/Descanso.swift'), v = lee(R + 'FBEWidgets/DescansoVivo.swift'), s = lee(R + 'FBEWidgets/Estilo.swift');
  check(/staleDate: e\.enSerie \? nil : e\.fin/.test(d) && /#available\(iOS 16\.2, \*\)/.test(d) && /await a\.update\(using: e\)/.test(d), 'el descanso caduca al acabar (y en iOS 16.1 sigue como antes)');
  check(/ctx\.isStale && !ctx\.state\.enSerie/.test(v) && /acabado \? "checkmark" : "moon\.fill"/.test(v), 'acabado: la luna pasa a un check de oro');
  check(/if ctx\.state\.enSerie \{ SesionBloqueada/.test(v) && /Text\(estado\.inicio, style: \.timer\)/.test(v), 'lo de siempre sigue en su sitio');
  // (13/12/2026) con .contentTransition encima, Text(timerInterval:) se congelaba en la pantalla bloqueada (excelsior 484)
  const cuentas = [...v.matchAll(/Text\(timerInterval:[^\n]*\n((?:[^\n]*\n){0,8})/g)].map((m) => m[1].split(/\n\s*\}/)[0].replace(/\/\/[^\n]*/g, ''));
  check(cuentas.length >= 2 && cuentas.every((c) => !/contentTransition/.test(c)), 'la cuenta atrás de la pantalla bloqueada y de la isla corre sola: sin transición de contenido encima (la congelaba)');
  // (14/12/2026) y con degradado o sombra encima, también se quedaba quieta («2:00» con el anillo y la barra bajando)
  const cuerpo = (n) => (v.match(new RegExp(`\\nstruct ${n}: View \\{[\\s\\S]*?\\n\\}\\n`)) || [''])[0].replace(/\/\/[^\n]*/g, '');
  // desde la cifra que corre hasta el final de su vista (el check de oro de CuentaCompacta, quieto, sí lleva su sombra)
  const desde = (c, marca) => (c.includes(marca) ? c.slice(c.indexOf(marca)) : '');
  const relojes = [desde(cuerpo('Cuenta'), 'Text(timerInterval:'), desde(cuerpo('CuentaCompacta'), 'Text(timerInterval:'), desde(cuerpo('RelojSesion'), 'Group {')];
  check(relojes.every((c) => c && !/LinearGradient|\.shadow\(|contentTransition/.test(c)) && relojes.every((c) => /\.foregroundStyle\((acabado \? Paleta\.oro : Paleta\.blanco|Paleta\.oro|color)\)/.test(c)), 'las cifras que corren (descanso, isla y reloj de la sesión), de un color y sin degradado, sombra ni transición encima');
  check(/struct HaloCifra: View/.test(v) && /\.background\(alignment: \.trailing\) \{ HaloCifra/.test(v), 'el halo de la cuenta atrás va detrás, aparte');
  check(/showsWidgetContainerBackground/.test(s) && /sinFondoPrueba/.test(s), 'StandBy: los widgets saben que van sin fondo');
  check(/colorSchemeContrast/.test(s), '«Aumentar contraste» se nota en los widgets');
  check((s.match(/accessibilityHidden\(true\)/g) || []).length >= 4, 'los adornos no se leen con VoiceOver');
}

console.log('\nLa mira del escáner');
{
  const c = lee(R + 'App/Comida.swift');
  check(/final class MiraEscaner: UIView/.test(c) && /isUserInteractionEnabled = false/.test(c) && /isAccessibilityElement = false/.test(c), 'la mira solo se ve: no recibe toques ni la lee VoiceOver');
  check(/UIAccessibility\.isReduceMotionEnabled/.test(c), 'y su línea se queda quieta con «reducir movimiento»');
  check(/tacto\.prepare\(\)/.test(c) && /tacto\.notificationOccurred\(\.success\)/.test(c) && /!leyendo/.test(c), 'la vibración de «leído», preparada y una sola vez');
}

console.log('\nEn la app: toques y sonidos donde no había ninguno');
{
  const p = lee('web/src/ui/atleta/PulsoSesion.jsx'), s = lee('web/src/ui/atleta/CardioSalud.jsx'), c = lee('web/src/ui/atleta/Productos.jsx');
  check(/!vivo\.current\) \{ vivo\.current = true; vibrar\('hecho'\)/.test(p) && /if \(vivo\.current\) vibrar\('aviso'\)/.test(p), 'el pulso: al conectar, «hecho» una sola vez; al perder la señal, aviso');
  check(/vibrar\(bandas\.length \? 'toque' : 'no'\)/.test(p) && /Math\.abs\(n - antes\.current\) >= 2/.test(p), 'buscar bandas responde; la tendencia, solo con dos pulsaciones o más');
  check(!/bex-\$\{/.test(p), 'ninguna clase bex- se compone al vuelo (si no, las reglas de otras pantallas se quedan en el CSS común)');
  check(/vibrar\(hallados\.length \? 'elegir' : 'no'\)/.test(s) && /vibrar\('aviso'\)/.test(s) && /vibrar\('hecho'\); alElegir\(e\)/.test(s) && /aria-busy=\{cargando/.test(s), 'Traer de Salud: llega, no hay, falla y elegir, cada uno con lo suyo');
  check(/useEffect\(\(\) => \{ if \(error\) vibrar\('aviso'\); \}, \[error\]\)/.test(c), 'la comida: cualquier error se siente');
  check((c.match(/vibrar\('hecho'\)/g) || []).length >= 3 && !/navigator\.vibrate/.test(c), 'sumar da «hecho» y nada vibra saltándose el ajuste de vibración');
  check(/c\.style\.height = `\$\{Math\.min\(c\.scrollHeight \+ 2, 220\)\}px`/.test(c) && /requestSubmit/.test(c), 'el cuadro de la frase crece solo y se envía con Cmd o Ctrl + Intro');
  const css = lee('web/src/nativa-belleza.css');
  const exc = css.slice(css.indexOf('Belleza Excelsior 503-574'));
  const anim = [...exc.matchAll(/^(\s*)[^\n{}]*\{[^{}]*animation:[^{}]*\}/gm)].filter((m) => m[1] === '');
  check(anim.length === 0, 'todo lo que se mueve va dentro de «prefers-reduced-motion: no-preference»' + (anim.length ? ': ' + anim[0][0].slice(0, 80) : ''));
  check(!/[^\x00-\x7F]/.test(css), 'el CSS, solo ASCII');
  check(!/@keyframes/.test(exc), 'sin animaciones nuevas: usa las que ya tenía la app');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
