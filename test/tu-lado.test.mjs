// (v0.320.4, 12/12/2026) «Tu lado»: la belleza de los paneles del entrenador, en dos tandas (revisar, 585-755; programar,
// 785-885). Solo vista y sensación: ni un texto nuevo ni una regla de los motores. Esta prueba vigila lo que las hace
// frágiles: que cada mejora siga numerada y en su sitio, que sus estilos viajen con los del coach (el móvil de un atleta
// no los descarga), que dentro de la tabla de ejercicios no se toque el tamaño de nada y que los toques sigan puestos.
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const revisar = leer('web/src/coach-revisar.css'), programar = leer('web/src/coach-programar.css');
const numeros = (css, a, b, enCodigo) => {
  const ns = new Set([...css.matchAll(/\/\* \((\d{3})\)/g)].map((m) => Number(m[1])).filter((n) => n >= a && n <= b));
  for (const n of enCodigo) ns.add(n);
  return [...ns].sort((x, y) => x - y);
};
const seguidos = (l) => l.every((n, i) => i === 0 || n === l[i - 1] + 1);
// Las reglas de un archivo: [selector, cuerpo] (sin comentarios; las de dentro de un @media también)
const reglas = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]).filter(([s]) => !s.startsWith('@'));

console.log('Las dos tandas, numeradas');
const R = numeros(revisar, 585, 784, [707, 708, 709, 710, 711, 712]);
const P = numeros(programar, 785, 984, [853, 877, 878]);
check(R[0] === 585 && R.at(-1) === 755 && R.length === 171 && seguidos(R), `revisar: ${R.length} mejoras, de la ${R[0]} a la ${R.at(-1)}, sin huecos`);
check(P[0] === 785 && P.at(-1) === 885 && P.length === 101 && seguidos(P), `programar: ${P.length} mejoras, de la ${P[0]} a la ${P.at(-1)}, sin huecos`);
check(!/[^\x00-\x7F]/.test(revisar + programar), 'los dos archivos, solo en ASCII');
check(!/!important/.test(revisar + programar), 'y sin !important');
const main = leer('web/src/main.jsx');
check(main.indexOf("./nativa-belleza.css") < main.indexOf("./coach-revisar.css") && main.indexOf("./coach-revisar.css") < main.indexOf("./coach-programar.css") && main.indexOf("./coach-programar.css") < main.indexOf("./color-capa.css"), 'se cargan al final, antes de la capa de color');

console.log('\nViajan con los estilos del coach');
// Cada selector empieza por .app.coach o lleva una clase que solo usa el código del coach (las hojas van fuera de .app.coach)
const SOLO_COACH = ['tarjeta-revisar', 'revisar-uno', 'paleta-lista', 'cargas-sug', 'carga-sug', 'fb7-ses', 'elegir-fila', 'vista-sesion', 'vista-atleta', 'lista-ejemplo', 'fila-entre'];
const partir = (s) => { const o = []; let p = 0, ini = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') p++; else if (c === ')') p--; else if (c === ',' && p === 0) { o.push(s.slice(ini, i)); ini = i + 1; } } o.push(s.slice(ini)); return o.map((x) => x.trim()).filter(Boolean); };
const fuera = [...reglas(revisar), ...reglas(programar)].flatMap(([s]) => partir(s)).filter((s) => !s.startsWith('.app.coach') && !SOLO_COACH.some((c) => new RegExp(`^\\.${c}(?![A-Za-z0-9_-])`).test(s)));
check(fuera.length === 0, `todas las reglas son del coach${fuera.length ? `: sobran ${fuera.slice(0, 4).join(' | ')}` : ''}`);
// Las clases de las hojas, que de verdad solo estén en el código del coach (si alguna pasa al común, sus estilos irían al móvil del atleta)
const { readdirSync, statSync } = await import('node:fs');
const listar = (d) => readdirSync(d).flatMap((f) => { const r = `${d}/${f}`; return statSync(r).isDirectory() ? listar(r) : [r]; });
const raiz = new URL('../web/src/ui', import.meta.url).pathname;
const codigo = listar(raiz).filter((f) => /\.jsx?$/.test(f));
const usos = (c) => codigo.filter((f) => new RegExp(`(?<![A-Za-z0-9_-])${c}(?![A-Za-z0-9_-])`).test(readFileSync(f, 'utf8'))).map((f) => f.slice(raiz.length + 1));
// (ui/Tareas.jsx lleva la tarjeta de una tarea por revisar, que solo pinta «Revisar»: va en el trozo del coach)
for (const c of SOLO_COACH) { const u = usos(c); check(u.length > 0 && u.every((f) => f.startsWith('coach/') || f === 'Tareas.jsx'), `.${c} solo está en el código del coach (${u.join(', ') || 'en ningún sitio'})`); }
// Lo que más se toca responde en la mano, pero desde el código del coach: nombrar esas clases en ui/pulido.js llevaría sus estilos al común
const pulido = leer('web/src/ui/pulido.js');
check(!/contador-panel|grupo-revisar-cab|rev-filtro|equipo-hoy|semanas-tabs|plegar-sesion/.test(pulido), 'ui/pulido.js no nombra clases del coach');

console.log('\nLa tabla de ejercicios: solo pintura');
// Dentro de .tabla-pauta, ni anchos ni márgenes ni rellenos (allí un píxel desborda la página): salvo el recuadro de las series,
// la nota del atleta y las pastillas de los atajos, que son cajas propias dentro de su columna
const CAJAS = /fbe-series-caja|nota-atleta-coach|atajos-previa/;
const medidas = reglas(programar).filter(([s]) => /\.tabla-pauta/.test(s) && !CAJAS.test(s)).filter(([s, c]) => /(?:^|;)\s*(?:width|min-width|max-width|margin|margin-[a-z]+|padding|padding-[a-z]+|gap|display|grid-[a-z-]+|flex(?:-[a-z]+)?)\s*:/.test(c) && !/::before/.test(s));
check(medidas.length === 0, `ninguna regla cambia tamaños dentro de la tabla${medidas.length ? `: ${medidas.map(([s]) => s).slice(0, 3).join(' | ')}` : ''}`);
check(/\.tabla-pauta > tbody \{ counter-reset: cp-ej; \}/.test(programar) && /content: counter\(cp-ej\)/.test(programar), 'cada ejercicio lleva su número de orden (un contador de CSS: no cambia el texto del botón)');
check(/tr\[data-fila\]:focus-within > td \{ background-color: var\(--acento-a4\); \}/.test(programar) && /box-shadow: var\(--cp-filo\)/.test(programar), 'la fila que se edita, con su tinte y su filo');

console.log('\nEl marcado que usan');
const editor = leer('web/src/ui/coach/Editor.jsx');
check(/class="btn btn-peq cp-motor" onClick=\{\(\) => setSugerir\(true\)\}/.test(editor) && /class="btn btn-peq cp-motor" onClick=\{lanzarFbe\}/.test(editor), 'las dos herramientas del motor llevan cp-motor');
check(/cp-borrar-semana/.test(editor) && /class="peq secundario cp-borrador">Borrador: el atleta no verá esta semana hasta que la publiques\.<\/p>/.test(editor), 'borrar la semana y «Borrador», con su clase (y la frase, igual que estaba)');
check(/class="entrada cp-nombre-sesion" aria-label="Nombre de la sesión"/.test(editor) && /class="btn-texto cp-anadir-ej"/.test(editor) && /data-tipo=\{sesion\.tipo \|\| 'fuerza'\}/.test(editor), 'el nombre de la sesión, «Añadir ejercicio» y el tipo de sesión');
check(/semana\.programacion === 'programada' && <i class="cp-publicada" aria-hidden="true" \/>/.test(editor), 'la semana publicada lleva su visto (decorativo: el estado lo dice su pestaña)');
check(/class="btn-texto cp-extra"/.test(editor) && /class="btn-texto cp-extra"/.test(leer('web/src/ui/YouTube.jsx')), 'el cardio y el vídeo de la sesión, en su pastilla');
const semanal = leer('web/src/ui/coach/RevisionSemanal.jsx');
check((semanal.match(/class="cr-est" data-e=/g) || []).length === 3, 'la tabla de la revisión semanal marca el check-in, la molestia y la semana que viene');
const mas = leer('web/src/ui/coach/RevisarMas.jsx');
check(/class="cr-uno-avance" aria-hidden="true" style=\{`--cr-p:\$\{\(k \+ 1\) \/ items\.length\}`\}/.test(mas) && /class="cr-uno-item"/.test(mas), '«Uno a uno» lleva su barra de avance (decorativa: la cuenta ya se lee)');

console.log('\nLo que se siente');
const rev = leer('web/src/ui/coach/Revisar.jsx');
check(/if \(k === 'revisadas'\) vibrar\('hecho'\)/.test(rev), 'cada cosa revisada, en la mano');
check(/totalAntes\.current > 0 && t === 0\) \{ vibrar\('celebrar'\); sonarFBE\('logro'\); \}/.test(rev), 'la bandeja a cero se celebra (una vez: al pasar de algo a nada)');
check(/if \(j !== k\) vibrar\('elegir'\)/.test(mas), 'pasar de una a otra en «Uno a uno»');
check(/if \(c\.hecha === true\) vibrar\('hecho'\); else if \(c\.hecha === false\) vibrar\('elegir'\)/.test(semanal) && /setCierre\(true\); vibrar\('celebrar'\); sonarFBE\('logro'\)/.test(semanal), 'la revisión semanal: cada atleta y el final');
check(/vibrar\('hecho'\); alHablado\(true, k\)/.test(leer('web/src/ui/coach/RadarContacto.jsx')), '«Ya hablamos»');
check(/const celebrarPublicada = \(\) => \{ vibrar\('celebrar'\); sonarFBE\('logro'\); \}/.test(editor) && (editor.match(/celebrarPublicada\(\)/g) || []).length === 3, 'publicar una semana se celebra, por los tres caminos');
check(!/publicarSemana\([^)]*, false\)[^;]*celebrarPublicada/.test(editor), 'retirar una semana no se celebra');
check(/if \(ok\) vibrar\('hecho'\)/.test(editor), 'aplicar lo que propone el motor');
const arrastre = leer('web/src/ui/coach/arrastre.js');
check(/vibrar\('elegir'\)/.test(arrastre) && /destino !== indice\) \{ vibrar\('hecho', \{ sonido: false \}\); alSoltar\(indice, destino\); \}/.test(arrastre), 'coger y soltar al reordenar (soltar, sin sonido)');
const app = leer('web/src/ui/coach/CoachApp.jsx');
check(/const TOQUE = '\.contador-panel, \.grupo-revisar-cab, \.rev-filtro, \.equipo-hoy > button, \.semanas-tabs button, \.plegar-sesion'/.test(app) && /if \(el && !el\.disabled\) vibrar\('toque'\)/.test(app), 'lo que más se toca, con su toque, desde el código del coach');
// Todo movimiento nuevo va dentro de prefers-reduced-motion: no-preference (las transiciones cortas de color y sombra, no)
const fueraDeMov = (css) => { const sin = css.replace(/@media[^{]*prefers-reduced-motion: no-preference[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, ''); return (sin.match(/animation:/g) || []).length; };
check(fueraDeMov(revisar) === 0 && fueraDeMov(programar) === 0, 'ninguna animación fuera de prefers-reduced-motion: no-preference');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
