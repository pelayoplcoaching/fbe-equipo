// (21/12/2026) Lo de alto nivel, segunda tanda (doc «claude/propuesta-alto-nivel-fable.md», punto 17): las fotos de progreso
// alineadas y «Tus fotos, en vídeo». Las cuentas y las pantallas. Uso: node test/alto-nivel-2.test.mjs
import { readFileSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const A = await import('../web/src/logica/alinear-fotos.js');
const cerca = (a, b, m = 1) => Math.abs(a - b) <= m;
const persona = ({ hx, hy, cx, cy, tx = null, ty = null }) => {
  const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const pon = (i, x, y) => { p[i] = { x, y, visibility: 0.9 }; };
  pon(11, hx - 0.08, hy); pon(12, hx + 0.08, hy); pon(23, cx - 0.05, cy); pon(24, cx + 0.05, cy);
  if (tx != null) { pon(27, tx - 0.05, ty); pon(28, tx + 0.05, ty); }
  return p;
};
console.log('Las cuentas');
const marco = { ancho: 720, alto: 960 };
{
  const c1 = A.cuerpoDe(persona({ hx: 0.5, hy: 0.2, cx: 0.5, cy: 0.5, tx: 0.5, ty: 0.9 }), 900, 1200);
  const c2 = A.cuerpoDe(persona({ hx: 0.4, hy: 0.3, cx: 0.4, cy: 0.5, tx: 0.4, ty: 0.75 }), 1200, 1600);
  const [a, b] = A.ajustesFotos([c1, c2], marco);
  const h1 = A.punto(a, c1.hombros), h2 = A.punto(b, c2.hombros), t1 = A.punto(a, c1.tobillos), t2 = A.punto(b, c2.tobillos);
  check(cerca(h1.x, h2.x) && cerca(h1.y, h2.y) && cerca(t1.x, t2.x) && cerca(t1.y, t2.y), 'dos fotos hechas desde sitios distintos: los hombros y los tobillos caen en el mismo sitio');
  check(cerca(h1.x, 360) && h1.y > 0 && t1.y < marco.alto, 'centradas y enteras en el marco');
  const m = A.cuerpoDe(persona({ hx: 0.5, hy: 0.3, cx: 0.5, cy: 0.7 }), 900, 1200);
  const [x, y] = A.ajustesFotos([c1, m], marco);
  check(cerca(A.punto(x, c1.caderas).y, A.punto(y, m.caderas).y), 'si en una no se ven los pies, se encajan por las caderas en todas');
  const torcida = A.cuerpoDe(persona({ hx: 0.5, hy: 0.2, cx: 0.53, cy: 0.5 }), 1000, 1000);
  const [r] = A.ajustesFotos([torcida], marco);
  check(r.giro > 0 && r.giro < 0.14 && cerca(A.punto(r, torcida.hombros).x, A.punto(r, torcida.caderas).x), 'una foto algo torcida se endereza');
  const muy = A.cuerpoDe(persona({ hx: 0.5, hy: 0.2, cx: 0.6, cy: 0.5 }), 1000, 1000);
  check(A.ajustesFotos([muy], marco)[0].giro === 0, 'muy torcida, no se gira (solo se encuadra)');
  check(a.escala > 0 && Object.keys(a).sort().join() === 'escala,giro,x,y', 'la misma escala a lo alto que a lo ancho: no estira ni estrecha el cuerpo');
  const nadie = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  check(A.cuerpoDe(nadie, 900, 1200) === null && A.cuerpoDe(null, 900, 1200) === null && A.cuerpoDe(persona({ hx: 0.5, hy: 0.6, cx: 0.5, cy: 0.3 }), 900, 1200) === null && A.ajustesFotos([c1, null], marco) === null,
    'sin cuerpo (o del revés), no se inventa nada');
}
console.log('\nEl vídeo');
{
  const n = 4, en = (t) => A.momentoVideo(t, n);
  check(en(0).a === 0 && en(0).mezcla === 0 && en(1).a === 3 && en(1).mezcla === 0 && en(0.18).mezcla > 0 && en(0.18).b === 1, 'empieza en la primera, se funde con la siguiente y acaba en la última');
  let salta = false; for (let i = 1; i <= 500; i++) { const p = en((i - 1) / 500), q = en(i / 500); if (q.a < p.a || q.a - p.a > 1) salta = true; } check(!salta, 'sin saltarse ninguna');
  check(A.segundosVideo(4) === 6.5 && A.segundosVideo(2) < 5, 'dura poco: 4 fotos, 6,5 segundos');
  const r = A.repartir(Array.from({ length: 20 }, (_, i) => i));
  check(r.length === 8 && r[0] === 0 && r.at(-1) === 19 && new Set(r).size === 8 && A.repartir([1, 2]).length === 2, 'como mucho 8 fotos, repartidas, con la primera y la última');
}
console.log('\nLas pantallas');
{
  const cf = leer('web/src/ui/CompararFotos.jsx'), fa = leer('web/src/ui/fotos-alineadas.js');
  check(cf.includes('Alinear las dos') && cf.includes('Verlas como estaban') && cf.includes('aria-pressed={al ?'), '«Alinear las dos», y se puede deshacer');
  check(cf.includes("perfil?.rol !== 'coach'") && cf.includes('no se guarda en la app'), 'el vídeo, solo el atleta con sus fotos, y dice que no se guarda');
  check(!/api\.|insert\(|storage/.test(fa.replace(/\/\/.*$/gm, '')) && cf.includes('soltar?.()'), 'nada se sube ni se guarda: las imágenes viven en la memoria y se sueltan');
  check(cf.includes('No encuentro bien el cuerpo en la foto del'), 'si no encuentra el cuerpo, dice en qué foto');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
