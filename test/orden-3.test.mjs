// (22/12/2026) Belleza 966-974, «la tanda de ordenar», bloque 3: menos voces a la vez (doc del proyecto «claude/propuesta-belleza-ordenar.md»).
import { readFileSync } from 'node:fs';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };

console.log('Hoy, una sola barra (966)');
{
  const css = leer('web/src/ambas-a.css');
  const i = css.indexOf('/* (orden 966'), tramo = css.slice(i, css.indexOf('/* -- A6'));
  check(i > 0 && /@media \(max-width: 1099\.98px\) \{\s*html\.hay-a-mano:not\(\[data-barra-cristal\]\) \.hoy-a-mano\.hoy-a-mano \{ bottom: calc\(var\(--tabs-hueco\) - var\(--vv-ajuste, 0px\)\); border-radius: var\(--r-24\) var\(--r-24\) 0 0; transform-origin: 50% calc\(100% \+ var\(--tabs-alto\)\); \}/.test(tramo)
    && /html\.hay-a-mano:not\(\[data-barra-cristal\]\) \.tabs-flota\.tabs-flota \{ border-radius: 0 0 var\(--r-24\) var\(--r-24\); \}/.test(tramo),
    '(966) «Tu sesión» va pegada a la barra de pestañas (sin hueco) y las dos, con las esquinas de una sola tarjeta');
  check(/@media \(prefers-reduced-motion: no-preference\) \{\s*@supports \(animation-timeline: scroll\(\)\) \{\s*html\.hay-a-mano:not\(\[data-barra-cristal\]\) \.hoy-a-mano\.hoy-a-mano \{ animation: hoy-a-mano-sube \.28s cubic-bezier\(\.2, \.8, \.2, 1\) both, amb-tabs-baja linear both; animation-timeline: auto, scroll\(root\); animation-range: normal, 0 6rem; \}/.test(tramo),
    '(966) y se encoge con ella al bajar, desde el mismo punto (ligado al desplazamiento: nada se mueve solo; con «reducir movimiento», nada)');
  check(/max-width: 1099\.98px/.test(tramo) && /min-width: 1100px/.test(leer('web/src/capitulos.css')) && (tramo.match(/:not\(\[data-barra-cristal\]\)/g) || []).length === 3,
    '(966) en el ordenador (el menú va a la izquierda) y con la barra de cristal del iPhone, como estaba');
}

console.log('\nHoy, tres niveles y no más (967)');
{
  const css = leer('web/src/hoy-bello.css');
  const H = ':not\\(#h#h#h#h#h#h#h#h#h#h\\)';
  check(new RegExp(`\\.hbella \\.tramo-pila:has\\(\\.plegable-hoy\\):not\\(:has\\(\\.plegable-hoy\\[open\\]\\)\\)${H} \\{ gap: 0; overflow: clip; border-radius: var\\(--r\\); background: var\\(--hoja\\); box-shadow: var\\(--sombra\\); \\}`).test(css)
    && new RegExp(`> \\.reserva-plegable > \\.plegable-hoy > summary${H} \\{ min-height: 3\\.5rem; border-top: var\\(--filo-fino\\) solid var\\(--linea\\); border-radius: 0; background: none; box-shadow: none;`).test(css)
    && !/\.tramo-pila > \.plegable-hoy/.test(css),
    '(967) «El detalle de hoy», con todo plegado: una sola tarjeta y cada fila, una línea de ella (a través de su reserva: las reglas de antes no la veían)');
  check(new RegExp(`\\.hbella \\.a-medida-hoy${H}, \\.hbella \\.conceptos-semana:not\\(\\[data-cima\\]\\)${H}, \\.hbella \\.nota-coach\\[aria-label="Nuevo en Aprende"\\]:not\\(\\[data-cima\\]\\)${H} \\{ background: none; box-shadow: none; border-radius: 0;`).test(css)
    && /aria-label="Nuevo en Aprende" data-aviso="info"/.test(leer('web/src/ui/Conceptos.jsx')) && /class="nota-coach conceptos-semana"/.test(leer('web/src/ui/Conceptos.jsx')),
    '(967) lo demás, callado: la frase del día de tu coach y los dos avisos de Aprende van sin caja propia (la de encima de la pila de avisos conserva la suya)');
}

console.log('\nLas pistas de la primera vez (968)');
{
  const com = leer('web/src/ui/comunes.jsx');
  // (22/12/2026, tras fallar tacto 231 y 244 en la nube) no se quita en el momento: lo de debajo subía bajo el dedo
  check(/export const pistaHecha = \(id\) => \{ const k = `fbe-pista-\$\{id\}`; if \(pistasVivas\[id\] && !leerPreferencia\(k\)\) guardarPreferencia\(k, true\); \};/.test(com) && /pistasVivas\[id\] = !vista;\n  if \(vista\) return null;/.test(com) && !/pistasVivas\[id\]\?\.\(/.test(com),
    '(968) una pista no vuelve cuando haces lo que explica: pistaHecha(id) la apunta sin quitarla de la pantalla en el momento (y si no ha salido, no hace nada)');
  // Las ocho, con el texto que aprobó Pelayo el 22/12/2026 a las 16:21 («Me valen todas») y dónde se van solas
  const PISTAS = [
    ['ui/atleta/Hoy.jsx', 'tu-dia', 'Esta lista es lo que te toca hoy. Lo demás es detalle.', /const ir = \(x\) => \{\n    pistaHecha\('tu-dia'\);/],
    ['ui/atleta/Semana.jsx', 'semana', 'Tu bloque entero. Para entrenar, vuelve a Hoy y toca «Empezar».', /export function Semana\(\{ programa, abrirSesion, noLeidos[\s\S]*\{ pistaHecha\('semana'\); setDir\(d\); setElegida\(p\.semanas\[j\]\.id\); \}[\s\S]*onClick=\{\(\) => \{ pistaHecha\('semana'\); setDir\(i > idx \? 1 : -1\); setElegida\(s\.id\); \}\}/],
    ['ui/atleta/Sesion.jsx', 'sesion', 'Apunta los kilos y las repeticiones de cada serie y márcala como hecha: el descanso arranca solo. El esfuerzo (RPE) va del 6 al 10: 10 es que no podías hacer ni una más; 8, que te quedaban dos.', null],
    ['ui/atleta/Sesion.jsx', 'deslizar-serie', 'Desliza una serie a la derecha para marcarla como hecha.', null],
    ['ui/atleta/Progreso.jsx', 'progreso', 'Esto se rellena solo con lo que apuntas en tus sesiones y en el check-in.', /usePestanasDeslizables\(SUBS_PROGRESO, sub, \(s\) => \{ pistaHecha\('progreso'\); setSub\(s\); \}\);/],
    ['ui/atleta/Progreso.jsx', 'progreso-nutricion', 'Sale de lo que apuntas en Hoy y en el check-in.', /useEffect\(\(\) => \(\) => pistaHecha\('progreso-nutricion'\), \[\]\);/],
    ['ui/atleta/Comidas.jsx', 'menu-semana', 'Elige qué comes cada día; al final tienes la lista de la compra.', null],
    ['ui/atleta/Checkin.jsx', 'checkin', 'Un minuto a la semana. No hace falta rellenarlo todo.', /const set = \(k\) => \(v\) => \{ pistaHecha\('checkin'\); setF\(/],
  ];
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [f, id, texto, hecha] of PISTAS) {
    const src = leer(`web/src/${f}`);
    check(new RegExp(`<Pista id="${id}"[^>]*>${esc(texto)}</Pista>`).test(src) && (!hecha || hecha.test(src)), `(968) la pista «${id}»: «${texto.slice(0, 60)}${texto.length > 60 ? '…' : ''}»${hecha ? ', y ya no vuelve' : ''}`);
  }
  const fila = leer('web/src/ui/atleta/FilaSerie.jsx'), comidas = leer('web/src/ui/ComidasComun.jsx');
  check(/comprometer\(c\);\n    pistaHecha\('sesion'\);/.test(fila) && /cerrar\(\);\n    guardarPreferencia\('fbe-pista-deslizar-serie', true\);[^\n]*\n    marcar\(\);/.test(fila), '(968) las dos de la sesión ya no vuelven: al marcar tu primera serie y al deslizar una');
  check(/await api\.apuntarMenu\(atletaId, \{ fecha, toma, \.\.\.datos \}\); pistaHecha\('menu-semana'\);/.test(comidas), '(968) y la del menú, al elegir tu primera comida');
  // Ninguna pista nueva sin pasar por aquí: son estas ocho (y dos de gesto)
  const { readdirSync, statSync } = await import('node:fs');
  const listar = (d) => readdirSync(d).flatMap((x) => (statSync(`${d}/${x}`).isDirectory() ? listar(`${d}/${x}`) : [`${d}/${x}`]));
  const ui = new URL('../web/src/ui', import.meta.url).pathname;
  const todas = listar(ui).filter((x) => x.endsWith('.jsx')).flatMap((x) => [...readFileSync(x, 'utf8').matchAll(/<Pista id="([^"]+)"/g)].map((m) => m[1])).sort();
  check(todas.join() === PISTAS.map((x) => x[1]).sort().join(), `(968) las pistas de la primera vez son estas ocho (${todas.join(', ')})`);
}

console.log('\nLas sesiones de Semana (974)');
{
  const base = leer('web/src/estilos.css'), hoy = leer('web/src/ui/atleta/Hoy.jsx');
  check(/\.dia-chips \{ font-size: var\(--letra-13\); line-height: 1\.35; color: var\(--tinta-2\); \}/.test(base) && /\.dia-chips > :nth-last-child\(n\+3\)::after \{ content: " \\B7  "; color: var\(--tinta-3\); \}/.test(base)
    && /\.dia-chips > :nth-last-child\(2\)::after \{ content: "\\2003  "; \}/.test(base) && /\.dia-chips > :last-child \{ white-space: nowrap; \}/.test(base) && !/\.chip-(musculo|min)[ ,{:>.]/.test(base),
    '(974) en cada sesión, lo que trabaja y lo que dura van en una línea de texto (sin una ficha con borde por músculo): de tres filas de cajas a dos');
  check(/<span class="chip-min num">\{resumen\.minutos \? `unos \$\{resumen\.minutos\} min` : `\$\{resumen\.ejercicios\} ejercicios`\}<\/span>/.test(hoy) && /<span class="dia-pictos">/.test(hoy), '(974) con los mismos datos (los aparatos, los músculos y los minutos); el reloj de los minutos, fuera');
}

console.log('\nLa sesión, la primera serie más cerca (969)');
{
  // (22/12/2026, 21:30: «Me fío de tu criterio, aplica lo que consideres») De lo que se dibujó en el boceto se pone lo que
  // mejora: «¿Dónde entrenas hoy?» en una fila cuando es el gimnasio. La frase del coach y la línea de cómo hacer cada
  // repetición se quedan antes de la primera serie: están pensadas para leerse antes de hacerla
  const jsx = leer('web/src/ui/atleta/DondeEntrenas.jsx'), css = leer('web/src/ambas-b.css'), ses = leer('web/src/ui/atleta/Sesion.jsx');
  check(/<section class=\{`panel panel-pad donde-entrenas pila-s\$\{lugar === 'gimnasio' \? ' donde-fila' : ''\}`\} aria-labelledby="donde-entrenas">/.test(jsx) && /<strong id="donde-entrenas">¿Dónde entrenas hoy\?<\/strong>/.test(jsx) && /<FranjaLugar id=\{imagenLugar\(lugar\)\} \/>/.test(jsx),
    '(969) «¿Dónde entrenas hoy?», en el gimnasio, va en una fila («donde-fila»): conserva su dibujo y su pregunta (para el lector de pantalla)');
  const i = css.indexOf('/* (orden 969'), tramo = css.slice(i, css.indexOf('}\n}', i) + 3);
  const R = ':root:not\\(\\[data-letra\\]\\) \\.donde-fila\\.donde-fila';
  check(i > 0 && /^@media \(min-width: 390px\) \{/m.test(tramo) && new RegExp(`${R}:has\\(> \\.franja-pegada\\) \\{ grid-template-columns: 2\\.75rem minmax\\(0, 1fr\\); \\}`).test(tramo)
    && new RegExp(`${R} > \\.franja-pegada \\+ \\.separa \\+ \\* \\{ grid-column: 2; grid-row: 1; \\}`).test(tramo) && new RegExp(`${R} > \\.separa \\{ position: absolute;[^}]*clip-path: inset\\(50%\\);`).test(tramo),
    '(969) el dibujo del sitio y las tres opciones, en la misma fila; solo desde 390 px y con la letra normal (si no, como estaba)');
  check((tramo.match(/:root:not\(\[data-letra\]\)/g) || []).length === 5 && !/display: none/.test(tramo), '(969) la pregunta no se quita: se recoge (sigue nombrando la tarjeta) y con la letra grande vuelve a verse');
  // lo de dentro del ejercicio, en su orden: la frase del coach y cómo hacer cada repetición, antes de las series
  const cuerpo = ses.slice(ses.indexOf('function Ejercicio('));
  check(cuerpo.indexOf('<PistaProgresar') > 0 && cuerpo.indexOf('<PistaProgresar') < cuerpo.indexOf('class="series-cab zd-cab"') && !/\.ejercicio-cuerpo > \.(cita-coach|pista-progresar)[^{]*\{[^}]*order:/.test(css + leer('web/src/diseno.css')),
    '(969) dentro del ejercicio no se mueve nada: cómo hacer cada repetición sigue antes de la primera serie');
}

console.log('\nLas etiquetas en mayúsculas (973)');
{
  const base = leer('web/src/estilos.css'), guias = leer('web/src/guias.css'), yt = leer('web/src/youtube.css');
  const regla = (css, sel) => (css.match(new RegExp(`(^|\\n)${sel.replace(/[.,]/g, '\\$&')} \\{[^}]*\\}`)) || [''])[0];
  const rotulos = [regla(base, '.t-sobre'), regla(base, '.destacado-sobre'), regla(guias, '.mito-semana-k'), regla(yt, '.video-semana-k, .directo-k')];
  check(rotulos.every((r) => r.length > 20 && !/uppercase|letter-spacing/.test(r) && /font-size: var\(--letra-13\)/.test(r)),
    '(973) los rótulos de encima de un título («El mito de la semana», «Récords», «Tonelaje», «Directo hoy»…), como se escriben: sin mayúsculas forzadas ni letras separadas');
  check(/\.grupo-ios > h2 \{[^}]*text-transform: uppercase/.test(base) && /h3\.bloque-equipo \{[^}]*text-transform: uppercase/.test(leer('web/src/recetario-equipo.css')), '(973) las mayúsculas se quedan donde ordenan una lista: los grupos de Ajustes y los bloques del recetario');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
