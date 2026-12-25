// «Sesión bella» (12/12/2026): las dos tandas de belleza de las sesiones de entrenamiento del atleta (886-1024; la 890, la 895, la 917, la 978, la 985 y la 1001 se quedaron fuera al comprobarlas).
// Solo diseño y sensación: lo que se vigila aquí es que sus estilos viajen con el trozo de la sesión (el CSS común no
// crece), que no empaten con nadie, que no muevan nada sin permiso y que el toque nuevo no se lleve estilos al común.
//   node test/sesion-bella.test.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const a = leer('web/src/sesion-bella-a.css'), b = leer('web/src/sesion-bella-b.css'), c = leer('web/src/sesion-bella-c.css');
const DIEZ = ':not(#s#s#s#s#s#s#s#s#s#s)';
const partir = (s) => { const o = []; let p = 0, ini = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(' || c === '[') p++; else if (c === ')' || c === ']') p--; else if (c === ',' && p === 0) { o.push(s.slice(ini, i)); ini = i + 1; } } o.push(s.slice(ini)); return o.map((x) => x.trim()).filter(Boolean); };
// [selector, cuerpo, dentroDeMovimiento] de cada regla (un nivel de @media como mucho)
function reglas(css) {
  const out = [];
  const s = sinComentarios(css);
  let i = 0;
  const bloque = (hasta, mov) => {
    while (i < s.length) {
      const ll = s.indexOf('{', i), ci = s.indexOf('}', i);
      if (ci >= 0 && (ll < 0 || ci < ll)) { i = ci + 1; if (hasta) return; continue; }
      if (ll < 0) return;
      const pre = s.slice(i, ll).trim();
      i = ll + 1;
      if (pre.startsWith('@media')) bloque(true, mov || /prefers-reduced-motion:\s*no-preference/.test(pre));
      else { const f = s.indexOf('}', i); out.push([pre, s.slice(i, f).trim(), mov]); i = f + 1; }
    }
  };
  bloque(false, false);
  return out;
}
const ra = reglas(a), rb = reglas(b), rc = reglas(c), todas = [...ra, ...rb, ...rc];

console.log('\nViajan con el trozo de la sesión');
check(ra.length >= 49 && rb.length >= 70 && rc.length >= 70, `las tres hojas tienen sus reglas (${ra.length}, ${rb.length} y ${rc.length})`);
const sels = todas.flatMap(([s]) => partir(s));
check(sels.every((s) => s.startsWith('.sbella ')), `todos los selectores cuelgan de html.sbella${sels.some((s) => !s.startsWith('.sbella ')) ? `: ${sels.filter((s) => !s.startsWith('.sbella ')).slice(0, 3).join(' | ')}` : ''}`);
check(sels.every((s) => s.split(DIEZ).length === 2), 'y cada uno lleva, una vez, la especificidad de diez (no empata con ninguna regla de antes)');
const otros = readdirSync(new URL('../web/src/', import.meta.url)).filter((f) => f.endsWith('.css') && !f.startsWith('sesion-bella-'));
check(otros.every((f) => !leer(`web/src/${f}`).includes('#s#s#s#s#s#s#s#s#s#s')), 'esa especificidad no la usa ninguna otra hoja');
// Las clases del descanso, la calculadora y la ficha son de otros trozos: con punto, la regla tendría dos dueños y se
// quedaría en app.css (scripts/css-coach.mjs); van como [class~="…"], que no cuenta
const OTRAS = ['ct-raiz', 'ct-acc', 'ct-cerrar', 'ct-etq', 'ct-pie', 'ct-cuenta', 'ct-barra', 'ct-cifra', 'ct-abrir', 'calc-cifra', 'discos-ayuda', 'fb4-indice', 'tabla-rpe', 'pildora-descanso', 'pista-progresar', 'ahora-carga', 'ahora-por', 'ahora-meta', 'ahora-nombre', 'ahora-toca', 'respira-boton'];
const conPunto = sels.filter((s) => OTRAS.some((c) => new RegExp(`\\.${c}(?![A-Za-z0-9_-])`).test(s)));
check(conPunto.length === 0, `las clases de otros trozos van como atributo${conPunto.length ? `: ${conPunto.slice(0, 3).join(' | ')}` : ''}`);
const raiz = new URL('../web/src/ui', import.meta.url).pathname;
const listar = (d) => readdirSync(d).flatMap((f) => { const r = `${d}/${f}`; return statSync(r).isDirectory() ? listar(r) : [r]; });
const conMarca = listar(raiz).filter((f) => /\.jsx?$/.test(f) && /(?<![A-Za-z0-9_-])sbella(?![A-Za-z0-9_-])/.test(readFileSync(f, 'utf8'))).map((f) => f.slice(raiz.length + 1));
check(conMarca.length === 1 && conMarca[0] === 'atleta/Sesion.jsx', `la marca «sbella» solo la nombra la sesión (${conMarca.join(', ')})`);
const sesion = leer('web/src/ui/atleta/Sesion.jsx');
check(/useMarcaPagina\('sbella'\);/.test(sesion), 'y la pone mientras hay sesión a la vista (portada, series, descanso, hojas y resumen)');
const main = leer('web/src/main.jsx');
check(main.indexOf("import './sesion-bella-a.css';") > main.indexOf("import './coach-programar.css';") && main.indexOf("import './sesion-bella-b.css';") > main.indexOf("import './sesion-bella-a.css';") && main.indexOf("import './sesion-bella-c.css';") > main.indexOf("import './sesion-bella-b.css';") && main.indexOf("import './sesion-bella-c.css';") < main.indexOf("import './color-capa.css';"), 'las tres hojas se cargan al final, en orden, antes de la capa de color');

console.log('\nSolo diseño');
check([a, b, c].every((x) => [...x].every((k) => k.charCodeAt(0) < 128)), 'solo ASCII');
check(todas.every(([, c]) => !/content\s*:\s*["'][^"']*[A-Za-z]{2}/.test(c)), 'ni un texto nuevo (ningún «content» con palabras)');
const fuera = todas.filter(([, c, mov]) => !mov && /(?:^|;)\s*(?:transition|animation)(?:-[a-z]+)?\s*:/.test(c));
check(fuera.length === 0, `ninguna transición ni animación fuera de prefers-reduced-motion: no-preference${fuera.length ? `: ${fuera.slice(0, 3).map((r) => r[0]).join(' | ')}` : ''}`);
check(todas.every(([, c]) => !/animation\s*:[^;]*infinite/.test(c)), 'nada se mueve sin parar');
// Lo que ya tenía su transición o su animación a propósito no se pisa
check(/\.serie \.hecho-btn:not\(\[data-sj-vacia\]\)/.test(a) && !/\.hecho-btn:not\(#s/.test(a), 'el visto que se vacía al mantenerlo pulsado (513) conserva su transición');
// Lo que se hunde al pulsar usa «scale» y «translate», que se suman a lo que ya tenga cada pieza: con «transform» se
// pisaba su colocación (la pastilla del descanso, centrada con translateX(-50%), saltaba media pastilla a la derecha al
// pulsarla; lo cazó la prueba de punta a punta)
const conTransform = todas.filter(([s, cu]) => /(?:^|;)\s*transform\s*:/.test(cu));
check(conTransform.length === 0, `ningún «transform» (pisaría la colocación de cada pieza)${conTransform.length ? `: ${conTransform.slice(0, 3).map((r) => r[0]).join(' | ')}` : ''}`);
check(/\[class~="pildora-descanso"\]:not\(#s[^{]*:active \{ scale: \.97; \}/.test(a), 'la pastilla del descanso se hunde sin moverse de su sitio');
check(!/\.celda[^{]*\{[^}]*transition/.test(a) && !/\.rpe-boton[^{]*\{[^}]*transition/.test(a), 'las casillas y el RPE conservan la suya');

console.log('\nLos fallos que ya estaban');
check(/\.sbella \.teclado-serie:not\(#s[^{]*\{ grid-template-columns: minmax\(0, 1fr\); \}/.test(a) && /\.teclado-titulo[^{]*\{ flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; \}/.test(a), '(935-936) el teclado del RPE ya no se sale con un título largo');
check(/\.calentamiento > summary[^{]*\{ min-height: 44px;/.test(b) && /\.paso > button[^{]*\{ min-width: 44px; min-height: 44px; \}/.test(b), '(938, 987) lo que medía menos de un dedo llega a 44 px');

console.log('\nLo que se siente');
const toques = /const TOQUES_SESION = '([^']+)';/.exec(sesion)?.[1] || '';
check(toques.split(',').length === 4 && /vibrar\('toque'\)/.test(sesion.slice(sesion.indexOf('const alTocar = (ev)'), sesion.indexOf('const alTocar = (ev)') + 200)), 'plegar un ejercicio, el vídeo, los intervalos y las filas de «Más» dan su toque');
check(!OTRAS.some((c) => toques.includes(c)) && !/temporizador|ct-/.test(toques), 'sin nombrar clases de otros trozos (sus estilos se irían al CSS común)');

console.log('\nEl descanso (tanda 3)');
const comun = leer('web/src/ui/atleta/sesion-comun.jsx'), grande = leer('web/src/ui/atleta/DescansoGrande.jsx');
check((comun.match(/data-sd-diez=\{quedan > 0 && segundo <= 10 && !pausado \? '' : undefined\}/g) || []).length === 2 && /data-sd-pausa=\{pausado && quedan > 0 \? '' : undefined\}/.test(comun), 'la tarjeta y la pastilla saben cuándo quedan diez segundos y cuándo están en pausa');
check(/data-sd-diez=\{quedan > 0 && Math\.ceil\(quedan\) <= 10 && !pausado/.test(grande) && /data-sd-pausa=/.test(grande), 'y el reloj a pantalla completa');
check(/\[class~="pildora-descanso"\]:not\(#s[^{]*\{ width: max-content; \}/.test(c), '(1057) la pastilla mide lo que su texto: «Te toca: Back-off 1 · 14 kg × 10» ya no se corta');
check(/\.fin [^{]*\.cuenta:not\(#s[^{]*\{ font-size: min\(calc\(var\(--letra-22\) \* 2\), 11vw\); \}/.test(c), '(1037) «¡Vamos!» cabe dentro del aro');
check(/\.fin\.en-enfoque [^{]*\.cuenta:not\(#s[^{]*\{ font-size: clamp\(1\.5rem, 8vw, 2rem\); \}/.test(c), 'y en el del modo enfoque, que es más pequeño (9,5 rem)');
check(/const cambiarRespira = \(\) => \{ const v = !respira; vibrar\('elegir'\);/.test(comun) && /const jugar = \(\) => \{ vibrar\('toque'\);/.test(comun) && /const aprender = \(\) => \{ vibrar\('toque'\);/.test(comun) && (comun.match(/vibrar\('toque'\); alCambiar\(null\);/g) || []).length === 2 && /const cerrarCartel = \(\) => \{ vibrar\('toque'\);/.test(comun), 'Respira, Jugar, Aprender, Saltar y salir del reloj grande, en la mano');

console.log('\nLa cuenta');
const nums = (x) => new Set([...x.matchAll(/\((\d{3,4})(?:-(\d{3,4}))?\)/g)].flatMap((m) => { const d = Number(m[1]), h = Number(m[2] || m[1]); return Array.from({ length: h - d + 1 }, (_, k) => d + k); }).filter((n) => n >= 886 && n <= 1100));
const na = nums(a), nb = nums(b);
const nc = nums(c);
check(na.size >= 49 && Math.min(...na) === 886, `tanda 1: ${na.size} mejoras numeradas, desde la 886`);
check(nb.size >= 76 && [...nb].every((n) => !na.has(n)), `tanda 2: ${nb.size} mejoras numeradas, sin repetir número`);
check(nc.size >= 70 && Math.min(...nc) === 1021 && [...nc].every((n) => !na.has(n) && !nb.has(n)), `tanda 3 (el descanso): ${nc.size} mejoras numeradas, desde la 1021`);

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
