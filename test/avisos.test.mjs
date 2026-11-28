// (belleza 751-800, tanda O; v0.302) Cuando no hay nada, tarda o falla. Pruebas sin navegador.
import { readFileSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const app = leer('web/src/ui/App.jsx'), css = leer('web/src/avisos.css');

console.log('783 · «Deshacer», con su cuenta atrás');
{
  check(app.includes('export const TOAST_ACCION_MS = 6000;') && app.includes('const ms = toast.accion ? TOAST_ACCION_MS :') && app.includes("style={toast.accion ? { '--av-ms': `${TOAST_ACCION_MS}ms` } : undefined}") && app.includes("${toast.accion ? ' av-cuenta' : ''}"),
    'el aviso que lleva botón dura lo mismo que cuenta su filo: un solo número para los dos');
  check(css.includes('animation: av-cuenta var(--av-ms, 6s) linear both;') && css.includes('@keyframes av-cuenta { to { transform: scaleX(0); } }') && /@media \(prefers-reduced-motion: no-preference\) \{ \.toast\.av-cuenta/.test(css) && !/infinite/.test(css),
    'el filo se vacía una vez, a ritmo constante; con «reducir movimiento», se queda entero y quieto');
}

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*-?[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom),
    'avisos.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano');
  check(leer('web/src/main.jsx').includes("import './avisos.css';"), 'y va con los demás estilos de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
