// (22/12/2026) Belleza 975-978, «la tanda de ordenar», bloque 4: cifras y gráficas con presencia (doc del proyecto
// «claude/propuesta-belleza-ordenar.md»). La 976 (todas las gráficas, hermanas) no trae cambios: al medirlas ya compartían
// ejes, marca del último valor y de récord; el alto distinto (200 la principal de cada pestaña, 150 las de debajo) es a propósito.
import { readFileSync } from 'node:fs';
import { cifraVistazo } from '../web/src/logica/vistazo.js';
import { lineasSemanaCheckin } from '../web/src/logica/cierre.js';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };
const MARCADOR = 'font-stretch: var\\(--ancho-marcador\\)';

console.log('La misma cifra, la misma letra (975)');
{
  const per = leer('web/src/personal.css'), est = leer('web/src/estilos.css');
  check(new RegExp(`\\.cifra-objetivo-v > \\.num \\{ ${MARCADOR}; font-weight: var\\(--cifra-peso\\); letter-spacing: var\\(--cifra-tr\\); \\}`).test(per)
    && /\.cifra-objetivo-v \{ margin: var\(--esp-2\) 0; font-size: var\(--cifra-l\); line-height: 1\.05; \}/.test(per) && !/\.cifra-objetivo-v \{[^}]*--ancho-titulo/.test(per),
    '(975) la cifra de tu objetivo (Resumen) lleva la letra de las demás cifras grandes: la del marcador, no la ancha de los títulos');
  check(new RegExp(`\\.kcal-dia-cifras b \\{ font-size: var\\(--letra-24\\); font-weight: var\\(--cifra-peso\\); ${MARCADOR}; letter-spacing: var\\(--cifra-tr\\); font-variant-numeric: tabular-nums;`).test(est),
    '(975) y las calorías de hoy, la misma que los tres anillos de debajo');
  // La cifra grande de datos es una: quien quiera otra letra para una cifra, que pase por aquí
  check(/\.cifra \.v \{ font-size: var\(--cifra-l\); font-stretch: var\(--ancho-marcador\); font-weight: var\(--cifra-peso\);/.test(est), '(975) la de referencia sigue siendo «.cifra .v» (estilos.css)');
}

console.log('\nAl pasar el dedo, cambia la cifra de arriba y no sale un globo aparte (977)');
{
  const js = leer('web/src/ui/grafica-dedos.js'), css = leer('web/src/tacto-b.css');
  check(/if \(c\.contains\(document\.elementFromPoint\(r\.left \+ 4, r\.top \+ r\.height \/ 2\)\)\) g\.tactil\.classList\.add\('gdd-uno'\);/.test(js) && /g\.tit\.remove\(\); g\.tit = null; g\.tactil\.classList\.remove\('gdd-uno'\);/.test(js),
    '(977) con el titular a la vista, la gráfica se marca «gdd-uno» mientras dura el dedo (si la cifra queda fuera de la pantalla, no)');
  check(/\.gdd-uno:not\(#n\):not\(#n\) > :not\(svg\) \{ visibility: hidden; \}/.test(css), '(977) y entonces el globo no se ve: queda la guía sobre el punto');
  check(/if \(e\.pointerType === 'mouse'\) return;/.test(js), '(977) con el ratón no cambia nada: el globo sigue saliendo');
}

console.log('\nEl check-in, «Tu semana de un vistazo» (978)');
{
  const r = { sesiones: { previstas: 3, hechas: 2, rpe_sesion: 8, toneladas: 8.5, series: 36 }, peso: { kg: 61.7, fecha: '2026-12-22' } };
  const lineas = lineasSemanaCheckin(r);
  const cifras = lineas.map(cifraVistazo);
  check(lineas.length === 4 && cifras.every(Boolean), `(978) cada frase del vistazo se parte en su cifra y su pie (${lineas.length} de ${lineas.length})`);
  check(JSON.stringify(cifras[0]) === '{"v":"2","u":"de 3","pie":"sesiones hechas"}' && JSON.stringify(cifras[1]) === '{"v":"8","u":"","pie":"esfuerzo medio"}'
    && JSON.stringify(cifras[2]) === '{"v":"8,5","u":"t","pie":"en 36 series"}' && cifras[3].v === '61,7' && cifras[3].u === 'kg' && /^último peso, 22 dic/.test(cifras[3].pie),
    `(978) «2 de 3 · sesiones hechas», «8 · esfuerzo medio», «8,5 t · en 36 series» y «61,7 kg · ${cifras[3]?.pie}»`);
  // Sin frases nuevas: las palabras de cada cifra salen de su frase (la que ya había), solo cambia el orden
  const palabras = (t) => t.toLowerCase().replace(/[:(),]/g, ' ').split(/\s+/).filter(Boolean);
  check(lineas.every((t, i) => palabras(`${cifras[i].u} ${cifras[i].pie}`).every((w) => w === 't' || palabras(t).includes(w))), '(978) sin palabras nuevas: las de cada cifra son las de su frase (y «t» por «toneladas», como en Progreso)');
  const sueltas = lineasSemanaCheckin({ sesiones: { previstas: 0, hechas: 1 } }).concat(lineasSemanaCheckin({ sesiones: { previstas: 0, hechas: 0 } }));
  check(cifraVistazo(sueltas[0])?.pie === 'sesión hecha' && cifraVistazo(sueltas[1]) === null && cifraVistazo(null) === null, '(978) «1 · sesión hecha»; y lo que no es una cifra («Sin sesiones esta semana») se queda como frase');
  const jsx = leer('web/src/ui/atleta/Checkin.jsx'), css = leer('web/src/ambas-c.css');
  check(/<li key=\{t\} class="ck-vc"><span class="sr">\{t\}<\/span><span aria-hidden="true"><span class="ck-vc-n">\{c\.v\}<\/span>\{c\.u && <span class="ck-vc-u">\{c\.u\}<\/span>\}<\/span><span class="ck-vc-pie" aria-hidden="true">\{c\.pie\}<\/span><\/li>/.test(jsx)
    && /: <li key=\{t\} class="peq ck-vc-frase">\{t\}<\/li>;/.test(jsx), '(978) cada cifra con su unidad y su pie; la frase entera, para el lector de pantalla');
  check(new RegExp(`\\.ck-vc-n \\{ font-size: var\\(--cifra-m\\); ${MARCADOR}; font-weight: var\\(--cifra-peso\\);`).test(css) && !/\.ck-vc[^{]*\{[^}]*(background|border|box-shadow)/.test(css) && !/ck-vl/.test(css + jsx),
    '(978) con la letra de las cifras y sin caja (ni fondo ni filo); de las fichas grises no queda nada');
  check(/import \{ cifraVistazo \} from '\.\.\/\.\.\/logica\/vistazo\.js';/.test(jsx) && !/vistazo\.js/.test(leer('web/src/logica/cierre.js')) && !/[^\x00-\x7f]/.test(leer('web/src/logica/vistazo.js').split('\n').filter((l) => /^\s*\[\//.test(l)).map((l) => l.slice(0, l.indexOf('/, '))).join('')),
    '(978) el troceo viaja con el check-in (no pesa al abrir la app) y sus expresiones regulares van en ASCII');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
