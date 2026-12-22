// (22/12/2026) Belleza 958-965, «la tanda de ordenar», bloque 2: lo tuyo, lo primero (doc del proyecto «claude/propuesta-belleza-ordenar.md»).
import { readFileSync } from 'node:fs';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };

console.log('El recetario (958 a 960)');
{
  const rec = leer('web/src/ui/RecetarioEquipo.jsx'), css = leer('web/src/recetario-equipo.css'), com = leer('web/src/ui/ComidasComun.jsx');
  const cab = rec.slice(rec.indexOf('<div class="rce-busca">'), rec.indexOf('{deLaFoto?.length ?'));
  check(cab.length > 500 && !/class="btn-texto no-como-btn"/.test(cab), '(958) arriba, ningún enlace suelto: el buscador con sus botones y una fila de filtros');
  check(/<div class="rce-filtros">\s*\{!esCoach && atletaId && \(\s*<div class="rce-que">/.test(rec) && /data-que-ceno="" aria-label=\{[^}]*'¿Qué ceno\? Tres de tus recetas para hoy' : '¿Qué como\? Tres de tus recetas para hoy'\}/.test(rec),
    '(959) «¿Qué como?», el primero de la fila de filtros (con su frase entera para el lector de pantalla)');
  check(/class="selector-chips capitulos-equipo"/.test(cab) && !/>Todo<\/button>/.test(cab) && cab.indexOf('capitulos-equipo') < cab.lastIndexOf('</div>\n        {racion && ('), '(958) los capítulos, en la misma fila (tocar el elegido lo quita: sin «Todo»)');
  check(/data-alimentos-abrir=""/.test(cab) && /<Hoja titulo="Tus alimentos" alCerrar=\{\(\) => setVerAlimentos\(false\)\}>/.test(rec)
    && /data-tus-alimentos="" onClick=\{\(\) => \{ setVerAlimentos\(false\); setEditaAlimentos\(true\); \}\}/.test(rec) && /data-no-como="" onClick=\{\(\) => \{ setVerAlimentos\(false\); setEditaNoComo\(true\); \}\}/.test(rec),
    '(959) «Tus alimentos» y «Ocultar lo que no comes», en su hoja (el botón, junto al buscador)');
  check(/data-hay=\{noComo\.length \|\| textoAlimentos\(alimentos\.datos\) \? '' : undefined\}/.test(rec) && /\.rce-alimentos\[data-hay\]::after/.test(css) && /aria-label=\{noComo\.length \? `Tus alimentos\. No como: \$\{noComo\.join\(', '\)\}` : 'Tus alimentos'\}/.test(rec),
    '(959) y el botón avisa cuando hay algo puesto (un punto, y lo dice)');
  check(/class="tarjeta-receta tarjeta-equipo rce-t"/.test(rec) && /tamanos="\(min-width: 700px\) 160px, 40vw"/.test(rec) && /tamanos=\{tamanos \|\| \(grande \?/.test(com)
    && /\.rce-rejilla:not\(#n\) \{ grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 150px\), 1fr\)\)/.test(css) && /\.rce-t:not\(#n\) > :first-child \{ width: 100%; height: auto; min-height: 0; aspect-ratio: 4 \/ 3; \}/.test(css),
    '(960) las recetas, con la foto grande arriba: dos por fila en el móvil, y la foto de 480 (no la de 800)');
}

console.log('\nProtocolos y Aprende (963 y 964)');
{
  const prot = leer('web/src/ui/Protocolos.jsx'), pcss = leer('web/src/protocolos.css');
  check(/<div class="prot-cab">\s*<figure class="prot-portada prot-portada-inicio" data-cielo=\{cielo\}><Imagen id=\{imgPortada\} clase="prot-img" tamanos="96px" prioridad \/><\/figure>\s*<p class="secundario prot-intro"><span>Cada protocolo, revisado con los estudios: qué tiene base, cómo aplicarlo y cuándo te lo recuerda la app\.<\/span><\/p>/.test(prot)
    && /\.prot-cab:not\(#n\) \{ display: grid; grid-template-columns: 96px minmax\(0, 1fr\);/.test(pcss) && /\.prot-portada-inicio:not\(#n\) \{ aspect-ratio: 1; \}/.test(pcss),
    '(963) en Protocolos, la portada pequeña y al lado de su frase (la misma): la lista empieza arriba');
  const guias = leer('web/src/ui/Guias.jsx'), gcss = leer('web/src/guias.css');
  const { TODAS } = await import('../web/src/logica/conceptos.js');
  check(/<span class="mini secundario gui-idea">\{c\.idea \|\| \(c\.numero \? `Ficha \$\{c\.numero\}` : 'Para empezar'\)\}<\/span>/.test(guias) && /\.gui-idea \{ display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; \}/.test(gcss)
    && TODAS.every((c) => typeof c.idea === 'string' && c.idea.length > 20), '(964) en Aprende, cada ficha dice de qué va (su idea, en dos líneas como mucho) en vez de «Ficha 5»');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
