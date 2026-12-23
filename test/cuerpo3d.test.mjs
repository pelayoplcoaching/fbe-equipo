// (23/12/2026) «Tu cuerpo en 3D» (punto 23 de «claude/propuesta-alto-nivel-fable.md»): el mapa muscular en una figura que se gira.
// Aquí, lo que no necesita navegador: el formato del archivo, la figura que va con la app, los colores y lo que tiene que
// seguir siendo verdad (su licencia, que no se baja al instalar, que nada se mueve solo). Lo que se ve y se toca: test/e2e-cuerpo3d.mjs.
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { leerFigura, leerColor, GRUPOS_3D } from '../web/src/ui/cuerpo3d.js';
import { GRUPOS } from '../web/src/logica/calculos.js';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };
const zz = (d) => ((d << 1) ^ (d >> 31)) & 0xffff;

console.log('El formato');
{
  // dos grupos: un tetraedro cada uno (el segundo, desplazado), a 1 mm por unidad
  const tetra = [[0, 0, 0], [100, 0, 0], [0, 100, 0], [0, 0, 100]], caras = [0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2];
  const g2 = tetra.map(([x, y, z]) => [x + 200, y, z + 900]);
  const cab = Buffer.alloc(24 + 16); cab.write('FB3D', 0, 'latin1'); cab[4] = 1; cab[5] = 2; cab.writeUInt16LE(13, 6);
  cab.writeFloatLE(-50, 8); cab.writeFloatLE(-20, 12); cab.writeFloatLE(0, 16); cab.writeFloatLE(1, 20);
  cab.writeUInt32LE(4, 24); cab.writeUInt32LE(4, 28); cab.writeUInt32LE(4, 32); cab.writeUInt32LE(4, 36);
  const partes = [cab];
  for (const vs of [tetra, g2]) {
    for (let k = 0; k < 3; k++) { const a = new Uint16Array(4); let ant = 0; vs.forEach((v, i) => { a[i] = zz(v[k] - ant); ant = v[k]; }); partes.push(Buffer.from(a.buffer)); }
    const a = new Uint16Array(12); let ant = 0; caras.forEach((v, i) => { a[i] = zz(v - ant); ant = v; }); partes.push(Buffer.from(a.buffer));
  }
  const b = Buffer.concat(partes);
  const f = leerFigura(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  check(f.grupos === 2 && f.pos.length === 24 && f.ind.length === 24 && [...f.gru].join('') === '00001111', 'dos grupos, con sus vértices y sus triángulos');
  check([...f.ind.subarray(12, 15)].join() === '4,6,5', 'los índices del segundo grupo, detrás de los del primero');
  // el alto entero mide 2 y queda centrado
  const zs = [...f.pos].filter((_, i) => i % 3 === 2);
  check(Math.abs(Math.max(...zs) - 1) < 1e-6 && Math.abs(Math.min(...zs) + 1) < 1e-6, 'la figura queda centrada y mide 2 de alto');
  check(Math.abs((f.pos[3] - f.pos[0]) - 100 * 2 / 1000) < 1e-6, 'y sin deformar: lo que medía 100 mm de ancho mide lo que toca');
  let unidad = true; for (let i = 0; i < f.nor.length; i += 3) if (Math.abs(Math.hypot(f.nor[i], f.nor[i + 1], f.nor[i + 2]) - 1) > 1e-4) unidad = false;
  check(unidad, 'cada vértice, con su normal');
  let tira = false; try { leerFigura(new ArrayBuffer(64)); } catch { tira = true; }
  check(tira, 'un archivo que no es la figura no se pinta');
}

console.log('La figura que va con la app');
{
  const ruta = new URL('../web/modelos/cuerpo3d-1.bin', import.meta.url);
  const gz = readFileSync(ruta), b = gunzipSync(gz);
  const f = leerFigura(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  check(statSync(ruta).size < 260 * 1024, `pesa menos de 260 KB (${Math.round(gz.length / 1024)} KB)`);
  check(f.grupos === 16 && GRUPOS_3D.length === 16, 'dieciséis grupos');
  check(GRUPOS.map(([g]) => g).join() === GRUPOS_3D.slice(0, 13).join(), 'los trece primeros, los del mapa de la app y en su orden');
  const tri = new Array(16).fill(0); for (let t = 0; t < f.ind.length; t += 3) tri[f.gru[f.ind[t]]]++;
  check(tri.every((n) => n > 300), `ninguno vacío (el que menos, ${Math.min(...tri)} triángulos)`);
  let mezcla = false; for (let t = 0; t < f.ind.length; t += 3) if (f.gru[f.ind[t]] !== f.gru[f.ind[t + 1]] || f.gru[f.ind[t]] !== f.gru[f.ind[t + 2]]) mezcla = true;
  check(!mezcla, 'ningún triángulo mezcla dos grupos');
  check(f.pos.length / 3 < 65536 && f.ind.length / 3 > 30000 && f.ind.length / 3 < 70000, `entra en un solo dibujo (${f.pos.length / 3} vértices, ${f.ind.length / 3} triángulos)`);
  // de pie y mirando al frente: más alta que ancha, y el pecho por delante de la espalda (el frente es -y)
  const media = (g, k) => { let s = 0, n = 0; for (let i = 0; i < f.gru.length; i++) if (f.gru[i] === g) { s += f.pos[i * 3 + k]; n++; } return s / n; };
  check(f.ancho < 1 && media(0, 1) < media(1, 1), 'de pie, con el pecho por delante de la espalda');
  check(media(9, 2) < media(3, 2) && media(3, 2) < media(0, 2), 'el gemelo, por debajo del cuádriceps, y este, por debajo del pecho');
}

console.log('Los colores');
{
  const c = (s) => leerColor(s).map((x) => Math.round(x * 1000) / 1000).join();
  check(c('rgb(84, 56, 216)') === '0.329,0.22,0.847,1', 'rgb()');
  check(c('rgba(0, 0, 0, 0.45)') === '0,0,0,0.45', 'rgba()');
  check(c('color(srgb 0.5 0.25 1 / 0.4)') === '0.5,0.25,1,0.4' && c('color(srgb 0.5 0.25 1)') === '0.5,0.25,1,1', 'color(srgb ...), que es lo que devuelve una mezcla');
  const comp = leer('web/src/ui/Cuerpo3D.jsx');
  check(/de\(`--mm-\$\{n\}`\)/.test(comp) && /de\('--hoja-2'\)/.test(comp) && /nivelSeries/.test(comp) && /NIVELES\.map/.test(comp), 'los mismos niveles, los mismos tokens y la misma leyenda que el mapa plano');
}

console.log('Lo que tiene que seguir siendo verdad');
{
  const visor = leer('web/src/ui/cuerpo3d.js'), comp = leer('web/src/ui/Cuerpo3D.jsx'), prog = leer('web/src/ui/atleta/Progreso.jsx'), build = leer('scripts/build.mjs'), lic = leer('web/licencias/bodyparts3d.txt');
  const CITA = 'BodyParts3D, \u00a9 The Database Center for Life Science licensed under CC Attribution 4.0 International';
  check(lic.includes(CITA) && comp.includes(CITA) && /Cambios hechos/.test(lic), 'la cita que pide la licencia, debajo de la figura y en licencias/, con lo que se ha cambiado');
  check(/copyFileSync\(join\(raiz, 'web\/modelos\/cuerpo3d-1\.bin'\)/.test(build) && /licencias\/bodyparts3d\.txt/.test(build) && /!f\.startsWith\('modelos\/'\)/.test(build), 'el archivo va con la app, pero no se baja al instalar');
  check(/const Cuerpo3D = perezoso\(\(\) => import\('\.\.\/Cuerpo3D\.jsx'\)/.test(prog) && !/from '\.\.\/Cuerpo3D\.jsx'/.test(prog), 'la figura va en su propio trozo: quien no la pide no la descarga');
  check(/__CUERPO3D__: JSON\.stringify\(demo \? null : 'modelos\/cuerpo3d-1\.bin'\)/.test(leer('scripts/opciones-build.mjs')) && /puede3D\(\) && !fallo3d/.test(prog), 'solo se ofrece donde se puede (ni en la demo de un archivo ni sin WebGL)');
  check(/leerPreferencia\('fbe-mapa-3d', false\) === true/.test(prog) && /guardarPreferencia\('fbe-mapa-3d', si\)/.test(prog), 'de serie, el mapa plano; la elección se queda en el dispositivo');
  check(/alFallar=\{\(\) => \{ setEn3d\(false\); setFallo3d\(true\); \}\}/.test(prog), 'si no se puede cargar, vuelve el mapa plano y se dice');
  // (0.370.0) la misma figura en el resumen de la sesión y en el informe del bloque: ui/MapaVista.jsx
  const vista = leer('web/src/ui/MapaVista.jsx'), ses = leer('web/src/ui/atleta/Sesion.jsx'), inf = leer('web/src/ui/InformeBloque.jsx'), sem = leer('web/src/ui/atleta/TuSemana.jsx');
  check(/<MapaVista series=\{resumen\.musculos\} etiqueta="Series por músculo de hoy" \/>/.test(ses) && /<MapaVista series=\{r\.musculos\}/.test(inf), 'también en el resumen de la sesión y en el informe del bloque');
  check(/const Cuerpo3D = perezoso\(\(\) => import\('\.\/Cuerpo3D\.jsx'\), 'Cuerpo3D', \{ mientras: \(\{ ruta, alFallar, \.\.\.plano \}\) => <MapaMuscular \{\.\.\.plano\} \/> \}\)/.test(vista) && !/from '\.\/Cuerpo3D\.jsx'/.test(vista), 'allí la figura sigue en su trozo y, mientras llega, se ve el plano (nada salta)');
  check(/puede3D\(\) && leerPreferencia\('fbe-mapa-3d', false\) === true/.test(vista) && /guardarPreferencia\('fbe-mapa-3d', si\)/.test(vista), 'una sola elección para todos los mapas, y de serie el plano');
  check(/alFallar=\{\(\) => \{ setEn3d\(false\); setFallo\(true\); \}\}/.test(vista) && /puede3D\(\) && !fallo &&/.test(vista) && vista.includes('No se ha podido cargar la figura en 3D.'), 'y si no se puede, vuelve el plano y se dice con la misma frase');
  check(!/Cuerpo3D|MapaVista/.test(sem) && /<MapaMuscular series=\{r\.musculos\}/.test(sem), '«Tu semana» se queda con el plano: es una historia que se pasa deslizando el dedo');
  check(!/setInterval|setTimeout/.test(visor) && (visor.match(/requestAnimationFrame/g) || []).length === 1 && /if \(!pedido && vivo\) pedido = requestAnimationFrame\(pintar\)/.test(visor), 'nada se mueve solo: se pinta una vez cuando cambia algo');
  check(/touch-action:pan-y/.test(comp) && /data-sin-deslizar/.test(comp) && /Math\.abs\(dx\) < Math\.abs\(dy\)/.test(comp), 'el dedo a los lados gira; arriba y abajo sigue moviendo la página, y no cambia de pestaña');
  check(/role="img"/.test(comp) && /tabIndex=\{0\}/.test(comp) && /ArrowLeft/.test(comp) && />Delante</.test(comp) && />Detrás</.test(comp), 'con teclado (flechas) y con dos botones, sin tener que arrastrar');
  check(/caches\.open\(CACHE\)/.test(visor) && /const CACHE = 'fbe-cuerpo3d-1'/.test(visor) && !/fbe-modelos-/.test(visor), 'una vez bajada, se queda en el móvil (y el service worker no la borra al actualizar)');
  check(/"test":[^\n]*node test\/cuerpo3d\.test\.mjs/.test(leer('package.json')), 'esta prueba va en npm test');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
