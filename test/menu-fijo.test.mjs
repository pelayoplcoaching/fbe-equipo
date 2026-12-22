// (arreglo 12/12/2026) El menú de abajo y la caja del chat ya no se quedan a media pantalla en el iPhone: si lo visible
// acaba por debajo de lo fijo (pasa a veces al cerrarse el teclado mientras se desplaza), se recoloca.
//   node test/menu-fijo.test.mjs
import { readFileSync } from 'node:fs';
import { desfaseVisible } from '../web/src/ui/pulido.js';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { mal++; console.log('  ✗ ' + m); } };
const src = (f) => readFileSync(new URL('../web/src/' + f, import.meta.url), 'utf8');

console.log('\nCuánto se ha quedado lo visible por debajo');
check(desfaseVisible({ offsetTop: 0, height: 800, scale: 1 }, 800) === 0, 'todo en su sitio: 0');
check(desfaseVisible({ offsetTop: 0, height: 800, scale: 1 }, 464) === 336, 'la página se quedó con el alto del teclado: lo que falta (336)');
check(desfaseVisible({ offsetTop: 336, height: 800, scale: 1 }, 800) === 336, 'o lo visible se quedó bajado: lo mismo');
check(desfaseVisible({ offsetTop: 40, height: 800, scale: 1 }, 800) === 0, 'el rebote al llegar al final (menos de 80 px) no cuenta');
check(desfaseVisible({ offsetTop: 0, height: 464, scale: 1 }, 800) === 0, 'con el teclado abierto, nada (eso lo lleva --teclado)');
check(desfaseVisible({ offsetTop: 300, height: 400, scale: 2 }, 800) === 0, 'con un pellizco, nada');
check(desfaseVisible(null, 800) === 0, 'sin visualViewport, nada');

console.log('\nLo que hace la app');
const p = src('ui/pulido.js');
check(/vigilarAjuste/.test(p) && /setTimeout\(revisarAjuste, 350\)/.test(p) && /addEventListener\('scroll', \(\) => \{ ultimoScroll = Date\.now\(\); vigilarAjuste\(\); \}/.test(p) && /'focusout'/.test(p), 'lo vigila al desplazarse, al cerrarse el teclado y al cambiar lo visible, y espera un momento (no es el rebote)');
check(/window\.scrollTo\(window\.scrollX, Math\.max\(0, y - 1\)\); window\.scrollTo\(window\.scrollX, y\)/.test(p) && /empujon\(\);\s*requestAnimationFrame/.test(p), 'primero un toque al desplazamiento, para que WebKit lo recoloque');
check(/el\.tagName === 'TEXTAREA'/.test(p) && /'focusout'[\s\S]{0,400}escribe\(d\.activeElement\)[\s\S]{0,200}ultimoScroll < 200/.test(p), 'y al cerrarse el teclado (también el del chat), el toque, sin frenar un desplazamiento en marcha');
check(/setProperty\('--vv-ajuste'/.test(p) && /removeAttribute\('data-vv-ajuste'\)/.test(p), 'si sigue, --vv-ajuste; y en cuanto se arregla, se quita');
const e = src('estilos.css');
check(/html\[data-vv-ajuste\] \.tabs \{ bottom: calc\(0px - var\(--vv-ajuste/.test(e) && /html\[data-vv-ajuste\] \.tabs-flota\.tabs-flota \{ bottom: calc\(var\(--tabs-abajo\) - var\(--vv-ajuste/.test(src('ambas-a.css')), 'el menú de abajo (también el flotante) baja eso');
check(/html\[data-vv-ajuste\]:not\(\[data-teclado\]\) \.chat-barra/.test(e) && /html\[data-vv-ajuste\]:not\(\[data-teclado\]\) \.chat-abajo/.test(e), 'y la caja del chat y su flecha (nunca con el teclado abierto)');

// (13/12/2026) Con el teclado abierto en la app de iPhone, lo visible mide como «bajado» (336 px): no hay que tocar nada.
// Antes, la caja del chat bajaba esos 336 px y se quedaba detrás del teclado (no se veía lo que se escribía)
check(/const escribe = [^\n]+\n\s*const revisarAjuste/.test(p) && /revisarAjuste = \(\) => \{\s*tAjuste = null;\s*if \(escribe\(d\.activeElement\) \|\| !desfaseVisible/.test(p)
  && /vigilarAjuste = \(\) => \{\s*clearTimeout\(tAjuste\);\s*if \(escribe\(d\.activeElement\) \|\| !desfaseVisible/.test(p)
  && /addEventListener\('focusin', \(e\) => \{ if \(escribe\(e\.target\)\) \{ clearTimeout\(tAjuste\); tAjuste = null; ponerAjuste\(0\); \} \}\)/.test(p),
  'con el teclado abierto (un campo activo), nunca se baja nada: la caja del chat sigue encima del teclado');

// (13/12/2026) En la app de iPhone, la banda del modo atleta («Programarlo», «Salir») quedaba detrás de la franja de la hora
// (body::before, por encima de lo demás): baja lo que ocupa esa franja
check(/\.banda-modo-atleta \{ max-width: var\(--ancho-atleta\); margin: calc\(var\(--esp-10\) \+ env\(safe-area-inset-top, 0px\)\) auto 0;/.test(e), 'la banda del modo atleta, debajo de la franja de la hora del iPhone (se ve «Programarlo»)');

// (arreglo 17/12/2026, lo vio Victoria) la cabecera pegada no baja a tapar lo primero de cada pantalla en el iPhone en vertical
console.log('\nLa cabecera, debajo de la franja de la hora');
{
  const est = src('estilos.css');
  // (22/12/2026) menos los 12 px de arriba de .contenido: empieza justo donde se pega, sin franja en medio (en el navegador, test/e2e-hora.mjs)
  check(/\.contenido > \.cabecera:first-child \{ margin-top: max\(0px, env\(safe-area-inset-top, 0px\) - var\(--esp-12\)\); \}/.test(est) && /\.contenido \{[^}]*padding-block: var\(--esp-12\) /.test(est) && /\.cabecera \{\n  position: sticky; top: env\(safe-area-inset-top, 0px\);/.test(est),
    'con la cabecera pegada a la franja de la hora, su sitio empieza ya debajo de ella (si no, bajaba 47 px y tapaba lo primero de cada pantalla)');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
