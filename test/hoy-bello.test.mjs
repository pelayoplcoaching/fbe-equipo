// (Hoy bello, 1094-1152, 13/12/2026) La pantalla de Hoy, apartado por apartado: su CSS va colgado de html.hbella (la
// marca de ui/atleta/HoyBella.jsx, un trozo aparte) para viajar con ese trozo y no engordar app.css.
//   node test/hoy-bello.test.mjs
import { readFileSync } from 'node:fs';
let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { mal++; console.log('  ✗ ' + m); } };
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const css = src('web/src/hoy-bello.css'), js = src('web/src/ui/atleta/HoyBella.jsx'), hoy = src('web/src/ui/atleta/Hoy.jsx'), main = src('web/src/main.jsx');
const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
const reglas = [...sinComentarios.matchAll(/([^{}@]+)\{[^{}]*\}/g)].map((m) => m[1].trim()).filter((s) => s && !/^(from|to|\d+%)$/.test(s));

console.log('\nLa hoja');
check([...css].every((c) => c.charCodeAt(0) < 128), 'solo ASCII');
check(reglas.length > 30 && reglas.every((s) => s.split(',').every((x) => x.trim().startsWith('.hbella ') && x.includes(':not(#h#h#h#h#h#h#h#h#h#h)'))), `todas sus reglas (${reglas.length}) cuelgan de .hbella y llevan su especificidad propia`);
check(!/@keyframes/.test(sinComentarios), 'sin @keyframes propios (se quedarían en app.css): usa los de la casa');
const fueraMov = sinComentarios.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
check(!/animation:|transition:/.test(fueraMov), 'lo que se mueve, solo dentro de «no reducir movimiento»');
check(!/transform:\s*(translate|scale)/.test(css), 'sin transform de mover o encoger (pisaría los centrados)');
check(main.includes("import './hoy-bello.css';") && hoy.includes("const HoyBella = perezoso(() => import('./HoyBella.jsx'), 'HoyBella', { mientras: null });") && hoy.includes('<HoyBella />'), 'se carga con Hoy, en su trozo');
check(js.includes("useMarcaPagina('hbella')") && /new MutationObserver\(pedir\)/.test(js) && js.includes('{ childList: true, subtree: true, characterData: true }'), 'la marca y el repaso cuando Hoy cambia (sin mirar atributos: los suyos no lo despiertan)');

console.log('\nLo que hace');
for (const [n, re] of [['1094', /--hb-p/], ['1098', /data-hb-hoy/], ['1105', /hasta las/], ['1121', /data-hb-recoge/], ['1128', /data-hb-pegada/], ['1133', /--hb-n/]]) check(re.test(js) && re.test(css), `${n}: lo apunta HoyBella.jsx y lo pinta la hoja`);
check(/\$\{hechos\.length\} hechas/.test(js) && /diaAbierto = true/.test(js) && /addEventListener\('click', abrirDia, true\)/.test(js), '1121 «2 hechas»: al tocarla se abren las demás (y no abre la primera)');
check(/\.hb-macros/.test(css) && src('web/src/ui/atleta/MenuHoy.jsx').includes("textoMacros(plato).split(' · ').map((t, i) => <span key={i}>{t}</span>)"), '1106 las cifras de la comida, cada una con su nombre y sin punto colgando');

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
