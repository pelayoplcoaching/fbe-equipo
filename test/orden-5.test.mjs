// (22/12/2026) Belleza 979-981, «la tanda de ordenar», bloque 5: el cristal (doc del proyecto «claude/propuesta-belleza-ordenar.md»).
// De las tres, solo trae cambios la 981 (la barra del coach, flotante en el móvil). La 979 (canto y brillo de las barras) se probó
// y no mejoraba al verla; la 980 (velo parejo bajo la cabecera) ya estaba (el vidrio de la cabecera y su velo de 16 px al despegar).
import { readFileSync } from 'node:fs';
import { repartirPestanas, PREFERIDAS_COACH } from '../web/src/logica/pestanas.js';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };

console.log('La barra del coach, como la del atleta (981)');
{
  const coach = leer('web/src/ui/coach/CoachApp.jsx'), css = leer('web/src/ambas-a.css'), mas = leer('web/src/ui/BarraMas.jsx');
  check(/<nav class=\{`tabs\$\{estrecha \? ' tabs-flota' : ''\}`\} aria-label="Secciones">/.test(coach) && /useMarcaPagina\('barra-flota', estrecha\);/.test(coach),
    '(981) en el móvil, la barra del coach lleva «tabs-flota» (la cápsula de cristal del atleta) y avisa a <html> para dejar su hueco');
  check(/const estrecha = useEstrecha\(\);/.test(coach) && /export function useEstrecha\(px = 699\)/.test(mas), '(981) solo en estrecho (hasta 699 px): de 700 en adelante sigue pegada abajo y, desde 900, es el menú de la izquierda');
  // En estrecho nunca pasa de cinco (cuatro y «Más»): es lo que cabe en la cápsula y lo que enseña la barra de cristal del iPhone
  const nueve = ['atletas', 'revisar', 'revision', 'mensajes', 'programar', 'biblioteca', 'plantillas', 'equipo', 'cuenta'].map((t) => [t, t, t]);
  const r = repartirPestanas(nueve, PREFERIDAS_COACH, { estrecha: true });
  check(r.barra.length === 4 && r.mas.length === 5 && repartirPestanas(nueve, PREFERIDAS_COACH, { estrecha: false }).barra.length === 9, `(981) en estrecho, cuatro pestañas y «Más» (${r.barra.map((x) => x[0]).join(', ')}); en ancho, todas`);
  check(/if \(botones\.length < 2 \|\| botones\.length > 5\) return null;/.test(leer('web/src/ui/barra-cristal.js')) && /html\[data-barra-cristal\] \.tabs-flota\.tabs-flota \{ opacity: 0; animation: none; \}/.test(css),
    '(981) con la barra de cristal del iPhone encendida, la de la web se esconde igual que la del atleta (y la del iPhone enseña hasta cinco)');
  // La cápsula es la misma regla para los dos: nada propio del coach que mantener
  check(/\.tabs-flota\.tabs-flota \{\s*left: 50%; right: auto; bottom: var\(--tabs-abajo\); width: var\(--tabs-ancho\); height: var\(--tabs-alto\); translate: -50% 0;/.test(css) && !/\.app\.coach \.tabs-flota/.test(css),
    '(981) la cápsula es la misma regla para los dos (ambas-a.css): sin estilos aparte para la del coach');
  check(/prefers-reduced-transparency: reduce\), \(prefers-contrast: more\) \{\s*\.tabs-flota\.tabs-flota \{ box-shadow: none !important; outline: var\(--filo-fino\) solid var\(--linea\); \}/.test(css),
    '(981) con «reducir transparencia» o «más contraste», opaca y con su filo (como la del atleta)');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
