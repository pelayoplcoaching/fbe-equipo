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

console.log('\nProgreso (961 y 962)');
{
  const prog = leer('web/src/ui/atleta/Progreso.jsx'), logros = leer('web/src/ui/Logros.jsx'), cssJ = leer('web/src/ambas-j.css'), base = leer('web/src/estilos.css'), pv = leer('web/src/progreso-visual.css'), dedos = leer('web/src/ui/grafica-dedos.js');
  check(/const cabSec = \(sub, cab, cifra\) => \(arriba \? <CabeceraProgreso sub=\{sub\} cab=\{cab\}>\{cifra \|\| null\}<\/CabeceraProgreso> : <div class="seccion-cab">\{cab\}<\/div>\);/.test(prog)
    && /\{cabSec\('fuerza', <><h2>Fuerza \(1RM estimado\)<\/h2>/.test(prog) && /\{cabSec\('cuerpo', <><h2>Peso corporal<\/h2>/.test(prog) && (prog.match(/\{!arriba && cifra[FP]\}/g) || []).length === 2,
    '(961) en Progreso, el título y la cifra de Fuerza y del peso van en la cabecera de su pestaña (en la ficha del coach, donde estaban)');
  check(/<VistaProgreso atletaId=\{atleta\.id\} programa=\{programa\.datos\}[^>]* arriba \/>/.test(prog) && (prog.match(/<VistaProgreso /g) || []).length === 1 && !/<VistaProgreso [^>]* arriba/.test(leer('web/src/ui/coach/Ficha.jsx') + leer('web/src/ui/coach/SeguimientoPiezas.jsx')),
    '(961) solo en la pantalla del atleta');
  check(/\{entrena && sub === 'resumen' && <CabeceraProgreso sub=\{sub\} \/>\}/.test(prog) && /<Logros salud=\{salud\} cab=\{\(t, n, de\) => <CabeceraProgreso sub="logros" cab=\{t\}>\{n != null \? <div class="cifra amb-cab-prog-v"><span class="v num">\{n\}<\/span><span class="u num">de \{de\} medallas<\/span><\/div> : null\}<\/CabeceraProgreso>\} \/>/.test(prog)
    && /if \(!lista\) return cab \? cab\(titulo\) : null;/.test(logros) && /\{cab \? cab\(titulo, medallas, total\) : <div class="seccion-cab">/.test(logros),
    '(961) una sola cabecera por pestaña: la de Logros lleva la cuenta de medallas (y sale desde el principio, antes de que lleguen)');
  check(/<div class="amb-cab-prog" aria-hidden=\{cab \? undefined : 'true'\}>/.test(prog) && /\{children \|\| <span class="amb-cab-prog-t" aria-hidden="true">\{texto\}<\/span>\}/.test(prog),
    '(961) con título deja de ser un adorno (el lector de pantalla la lee); sin cifra, el rótulo de siempre');
  check(/\.amb-cab-prog:not\(#n\) \{[^}]*min-height: 7\.5rem; display: grid;[^}]*background: var\(--hero\); color: var\(--sobre-hero\); \}/.test(cssJ) && !/aspect-ratio: 5 \/ 2/.test(cssJ)
    && /\.amb-cab-prog-v:not\(#n\) \{ --cifra-u: var\(--sobre-hero-2\); \}/.test(cssJ) && /\.cifra \.u \{ color: var\(--cifra-u, var\(--tinta-2\)\); font-weight: 600; \}/.test(base),
    '(961) la cabecera mide lo que lleva dentro, y lo que acompaña a la cifra se lee sobre la noche');
  check(/cifra: caja\.closest\('\.panel'\)\?\.querySelector\('\.cifra'\) \|\| caja\.closest\('section'\)\?\.querySelector\('\.amb-cab-prog-v'\) \|\| null/.test(dedos), '(961) y al leer la gráfica con el dedo, la cifra de la cabecera sigue al dedo');
  check(/const ALTO_ARRIBA = 200;/.test(prog) && /graficaFuerza\(arriba \? ALTO_ARRIBA : undefined\)/.test(prog) && /graficaPeso\(arriba \? ALTO_ARRIBA : undefined\)/.test(prog), '(962) la gráfica de la cabecera, más alta (200; en la ficha del coach, como estaba)');
  check(/\{arriba \? <><div class="fac-grupo prg-fila">\{btnComparar\}\{btnHistorial\}<\/div>\{notaF\}<\/> : <>\{btnHistorial\}\{notaF\}<\/>\}/.test(prog) && /\{!arriba && btnComparar\}/.test(prog)
    && !/\.prg-fila/.test(pv) && /\.fac-grupo:not\(#n\):not\(#n\) > \.btn-texto \{/.test(leer('web/src/vista-a.css')),
    '(962 y 971) «Comparar ejercicios» y el historial, juntos y debajo de la gráfica, en filas con su icono y su flecha (no enlaces sueltos); «Cómo se calcula», debajo');
}

console.log('\nSemana (965)');
{
  const sem = leer('web/src/ui/atleta/Semana.jsx'), base = leer('web/src/estilos.css');
  check(!/Semana anterior|Semana siguiente|class="semana-nav"/.test(sem) && /<div class="semanas-tabs" role="group" aria-label="Semanas del bloque"/.test(sem) && /const gesto = useDeslizar\(irA,/.test(sem),
    '(965) una sola manera de cambiar de semana con botones: las fichas S1, S2… (y el gesto de deslizar los días); sin flechas junto al título');
  check(!/\.semana-nav[ {]/.test(base) && /\.semana-nav-titulo \{ display: grid; gap: 1px; min-width: 0; \}/.test(base), '(965) y el título de la semana, a la izquierda, como los demás');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
