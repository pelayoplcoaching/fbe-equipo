// (rendimiento, 18/12/2026) El descanso, ligero: al marcar una serie el temporizador ya no obliga al navegador a recalcular y
// colocar la página entera (si el móvil está tumbado se lee una vez y se guarda; el ancho de la pastilla, después de pintar),
// y los aros pequeños (la pastilla del descanso y la de «Sesión en curso») avanzan sin transición: animados sin parar, tenían
// al móvil recalculando y repintando en cada fotograma de todo el descanso.
//   node test/descanso-ligero.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const sinComentariosCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

console.log('Al montar el temporizador, nada que obligue a colocar la página');
const dg = lee('web/src/ui/atleta/DescansoGrande.jsx');
const usoTumbado = dg.slice(dg.indexOf('export function useTumbado'), dg.indexOf('// (209) Al cambiar lo que dice'));
check(/useState\(tumbado\)/.test(usoTumbado) && !/matchMedia|innerWidth|leerTumbado\(\)/.test(usoTumbado), 'useTumbado toma lo guardado: ni el ancho de la ventana ni «¿es táctil?» al montar');
check(/let tumbadoAhora = null;/.test(dg) && /addEventListener\?\.\('change', releerTumbado\)/.test(dg) && /addEventListener\('resize', releerTumbado\)/.test(dg), 'y lo guardado se pone al día al girar el móvil o cambiar el tamaño');
const forma = dg.slice(dg.indexOf('export function useForma'), dg.indexOf('// (208) La luz del borde'));
const primera = forma.indexOf('if (ancho.current == null)');
check(primera > 0 && primera < forma.indexOf('const w = el.getBoundingClientRect().width;') && /requestAnimationFrame\(\(\) => \{ t = setTimeout\(/.test(forma),
  'la pastilla se mide la primera vez después de pintar, no al montarse (justo al marcar la serie)');

console.log('Los aros pequeños, sin animarse en cada fotograma');
const c = sinComentariosCss(lee('web/src/sesion-bella-c.css'));
const reglaPastilla = (c.match(/\.sbella \[class~="pildora-descanso"\] \.arco:not\(#s#s#s#s#s#s#s#s#s#s\) \{[^}]*\}/) || [''])[0];
check(reglaPastilla && /transition: stroke var\(--mov-pausado\) linear;/.test(reglaPastilla) && !/stroke-dashoffset/.test(reglaPastilla), 'la pastilla del descanso: su arco cambia de color suave, pero avanza sin transición');
const css = (f) => sinComentariosCss(lee(`web/src/${f}`));
const enCursoDiseno = [...css('diseno.css').matchAll(/\.encurso-anillo \.arco \{([^}]*)\}/g)].map((m) => m[1].trim());
check(enCursoDiseno.at(-1) === 'transition: none;', '«Sesión en curso»: su aro, sin transición');
const main = lee('web/src/main.jsx');
check(main.indexOf("import './estilos.css';") > 0 && main.indexOf("import './diseno.css';") > main.indexOf("import './estilos.css';"), 'y gana a la de estilos.css (diseno.css se carga después)');
check(!/\.encurso-anillo \.arco[^{]*\{[^}]*stroke-dashoffset[^}]*\}/.test(css('diseno.css')), 'en diseno.css no queda ninguna transición del aro de «en curso»');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
