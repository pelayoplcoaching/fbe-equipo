// (belleza 701-750, tanda N; v0.302) El emblema, por dentro: el lobo del icono nuevo, el mismo dentro de la app.
import { readFileSync } from 'node:fs';
import { LOBO, LOBO_ESENCIAL } from '../web/src/ui/marca-lobo.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

console.log('708 y 730 · El lobo de la cabecera, el del icono nuevo, y el de cada app');
{
  const esWebp = (d) => /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(d) && Buffer.from(d.split(',')[1], 'base64').subarray(0, 4).toString('latin1') === 'RIFF' && Buffer.from(d.split(',')[1], 'base64').subarray(8, 12).toString('latin1') === 'WEBP';
  check(esWebp(LOBO) && esWebp(LOBO_ESENCIAL) && LOBO !== LOBO_ESENCIAL, 'dos marcas, una por app, en WebP (FBE Equipo y FBE Esencial)');
  check(LOBO.length < 4600 && LOBO_ESENCIAL.length < 4600 && leer('web/src/ui/marca-lobo.js').length < 9000, `caben en el arranque: ${LOBO.length} y ${LOBO_ESENCIAL.length} caracteres (la de antes, una sola, eran 7.900)`);
  const gen = leer('scripts/marca-lobo.mjs');
  check(gen.includes("svg: icono({ tema, talla: 'mini' })") && gen.includes("import { icono } from './iconos.mjs';") && gen.includes('const LADO = 80, CALIDAD = 0.86;'),
    'salen del mismo dibujo que los iconos (la talla pequeña: la cabeza sola), a 80 px: no se hacen a mano');
  const com = leer('web/src/ui/comunes.jsx');
  check(com.includes("<img src={nombre === 'FBE Esencial' ? LOBO_ESENCIAL : LOBO} alt=\"\" width=\"28\" height=\"28\" aria-hidden=\"true\" />"), 'la cabecera de FBE Esencial lleva la suya; la de FBE Equipo y la del coach, la de FBE Equipo (y es un adorno: el nombre va al lado)');
}

console.log('701 y 702 · La luna de Hoy es la del emblema');
{
  const css = leer('web/src/belleza.css'), cielo = leer('web/src/ui/Cielo.jsx');
  check(css.includes('background: radial-gradient(circle at 60% 63%, var(--acento-900), var(--acento-950) 55%, var(--noche-0)); outline: var(--filo-fino) solid color-mix(in srgb, var(--blanco) 42%, transparent); }'),
    'un disco hondo, de noche (con el tono de tu acento), con su aro fino');
  check(css.includes('mask-image: radial-gradient(ellipse 56% 56% at calc(50% + var(--ilum) * var(--lado) * 104%) 50%, transparent 82%, var(--negro) 100%); }') && css.includes('-webkit-mask-image: radial-gradient(ellipse 56% 56% at calc(50% + var(--ilum) * var(--lado) * 104%) 50%')
    && cielo.includes("style={{ '--ilum': luna.ilum, '--lado': luna.creciente ? -1 : 1 }} data-ilum={luna.ilum}><b /></i>"),
    'el limbo de luz, solo en el lado iluminado: la fase de verdad, con la cuenta de siempre (--ilum y --lado)');
  check(css.includes('.cielo-luna.llena b { -webkit-mask-image: none; mask-image: none; }') && !css.includes('.cielo-luna::after') && !/\.cielo-luna b \{[^}]*translateX/.test(css),
    'con luna llena, el aro de luz entero; sin cráteres y sin la sombra de antes');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
