// FBE Esencial (v0.244): las ilustraciones de sus tarjetas. Que cada hueco use una imagen del catálogo, que la lista de
// archivos no traiga nada de fuera de él y que los archivos existan (los huecos sin imagen todavía se quedan como estaban).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTE, ARTE_HERO, ARTE_CIERRE, ARTE_NUTRI, ARTE_REVISION, ARTE_COMIDA, ARTE_GRUPOS_ALIMENTOS, ARTE_BLOQUE, ARTE_POSTURA, arteLeccion, arteSemanaHecha } from '../web/src/logica/esencial-arte.js';
import { GRUPOS_ALIMENTOS } from '../web/src/logica/tus-alimentos.js';
import { ORDEN_BLOQUES } from '../web/src/logica/bloques-esencial.js';
import { POSTURAS } from '../web/src/logica/mayores-esencial.js';
import { NECESITAS_COMIDA } from '../web/src/logica/esencial-comida.js';
import { pasosNutricion } from '../web/src/logica/nutricion-cuestionario.js';
import { estadoEsencial } from '../web/src/logica/esencial-alta.js';
import { leccionDe } from '../web/src/logica/esencial-lecciones.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (r) => readFileSync(join(raiz, r), 'utf8');

console.log('El catálogo');
check(new Set(ARTE).size === ARTE.length && ARTE.length === 177 && ARTE.every((id) => /^esencial-[a-z0-9-]+$/.test(id)), `177 huecos, sin repetir (las treinta del 27/12/2026: la tensión, las analíticas, traer tus pesos, los bloques de 12 semanas, los 60, el plan para dos y el regalo; las cuatro del 18/12/2026: tu primer mes, tu año, tu grupo y el pago en pausa; la de «Ya eres de FBE Esencial», de la llegada del 16/12/2026; los diez de «Tus alimentos» y la propuesta de menú y el de la pausa de dieta, del 9/12/2026; el del capítulo de nutrición, los dos del capítulo de periodización, el del capítulo de técnicas avanzadas, los tres del capítulo de descansos, los tres del capítulo de carga, el de cambiar un ejercicio atascado y los dos de la serie de referencia, del 3/12/2026; 40 ilustraciones, la de «Elige tu rutina», que es la del poste de señales de sus rutinas, y (v0.253) las 10 del plan de comida, 4 de la revisión de 4 semanas, las 8 de la comida acompañada, las 12 de «¿Qué necesitas?», las 7 de antes de tu lunes, las 3 de tu revisión y tu trimestre y, v0.254, las agujetas, la vuelta, más herramientas y tu medicación, v0.255, las 13 de «Tus pruebas», v0.256, 3 del dolor, y v0.257, 3 más del dolor y 3 de tu medicación): ${ARTE.length}`);
// los estados de antes de empezar que pintan la tarjeta grande
const c0 = { completado_en: '2027-01-02', resultado: 'sin_valoracion', experiencia: 'ninguna' };
const estados = [
  estadoEsencial({ hoy: '2027-01-04' }), estadoEsencial({ cuestionario: { completado_en: '2027-01-02' }, hoy: '2027-01-04' }),
  estadoEsencial({ cuestionario: { ...c0, experiencia: '1_3' }, hoy: '2027-01-04', con099: true }),
  estadoEsencial({ cuestionario: { ...c0, resultado: 'valorar_antes' }, ficha: {}, hoy: '2027-01-04' }),
  estadoEsencial({ cuestionario: { ...c0, resultado: 'valorar_antes' }, ficha: { visto_bueno_pedido_en: '2027-01-03' }, hoy: '2027-01-04' }),
  estadoEsencial({ cuestionario: c0, hoy: '2027-01-04' }), estadoEsencial({ bloque: { fecha_inicio: '2027-01-11' }, hoy: '2027-01-04' }),
].map((e) => e?.tipo);
check(estados.join() === 'cuestionario,salud,rutina,visto_bueno,revision,preparando,espera' && estados.every((t) => ARTE.includes(ARTE_HERO[t])) && Object.keys(ARTE_HERO).length === 7,
  'la tarjeta grande de antes de empezar: cada uno de sus siete estados tiene su ilustración');
check([1, 2, 3, 4, 5, 6, 7, 8].every((n) => leccionDe(n) && ARTE.includes(arteLeccion(n))) && arteLeccion(0) === null && arteLeccion(9) === null && arteLeccion(null) === null,
  'cada una de las ocho lecciones tiene la suya (y fuera de ellas, ninguna)');
check([1, 2, 3, 4].every((n) => arteLeccion(n, true) === `esencial-casa-leccion-${n}` && ARTE.includes(arteLeccion(n, true))) && [5, 6, 7, 8].every((n) => arteLeccion(n, true) === arteLeccion(n)) && arteLeccion(9, true) === null,
  '(28/12/2026) y, en casa, las cuatro primeras, las de casa');
check(['pregunta', 'pasada', 'lista', 'pausa', 'repite'].every((t) => ARTE.includes(ARTE_CIERRE[t])), 'el cierre de la semana: la pregunta, lista, en pausa y repetida');
check(pasosNutricion(true).every(([k]) => ARTE.includes(ARTE_NUTRI[k])) && Object.keys(ARTE_NUTRI).length === pasosNutricion(true).length, '(v0.253) cada paso del cuestionario de nutrición tiene la suya');
check(['bien', 'recomposicion', 'baja', 'sube', 'suelo', 'profesional', 'simplificar', 'datos'].every((t) => ARTE.includes(ARTE_REVISION[t])), '(v0.253) y cada tipo de revisión de 4 semanas');
check(NECESITAS_COMIDA.every(([id]) => ARTE.includes(ARTE_COMIDA[id])) && Object.keys(ARTE_COMIDA).length === NECESITAS_COMIDA.length, '(v0.253) y cada hoja de comida de «¿Qué necesitas?»');
check(arteSemanaHecha(1) === 'esencial-semana-1-hecha' && arteSemanaHecha(4) === 'esencial-cuatro-semanas' && arteSemanaHecha(8) === 'esencial-cuatro-semanas' && arteSemanaHecha(12) === 'esencial-doce-semanas'
  && arteSemanaHecha(24) === 'esencial-doce-semanas' && arteSemanaHecha(2) === null && arteSemanaHecha(0) === null, '«Semana N hecha»: la primera, cada cuatro y cada doce');

check(ORDEN_BLOQUES.every((b) => ARTE.includes(ARTE_BLOQUE[b])) && POSTURAS.every((p) => ARTE.includes(ARTE_POSTURA[p.id])), '(27/12/2026) cada bloque de 12 semanas y cada postura del equilibrio, la suya');
console.log('\nLo que usan las pantallas');
const usados = new Set();
for (const f of ['Esencial.jsx', 'EsencialSesion.jsx', 'EsencialRutinas.jsx', 'EsencialPeriodo.jsx', 'EsencialDiasMas.jsx', 'Checkin.jsx', 'EsencialNutricionMotor.jsx', 'NutricionRevision.jsx', 'EsencialComidaMas.jsx', 'EsencialAyuda.jsx', 'EsencialVida.jsx', 'EsencialEspera.jsx', 'EsencialCerca.jsx', 'EsencialHerramientas.jsx', 'EsencialPruebas.jsx', 'EsencialDolor.jsx', 'EsencialDolorSesion.jsx', 'SerieReferencia.jsx', 'EsencialCortas.jsx', 'SesionTuya.jsx', 'EsencialTraerPesos.jsx', 'EsencialBloques.jsx', 'EsencialMayores.jsx', 'EsencialDos.jsx', '../TensionAnaliticas.jsx']) {
  // (solo las líneas que pintan una ilustración: <Arte …>, <ArteDuo …> o foto(…) de la bienvenida)
  for (const linea of lee(`web/src/ui/atleta/${f}`).split('\n').filter((l) => /<Arte|foto\('|arte: /.test(l))) {
    for (const m of linea.matchAll(/'(esencial-[a-z0-9-]+)'|"(esencial-[a-z0-9-]+)"/g)) usados.add(m[1] || m[2]);
  }
}
const deFuera = [...usados].filter((id) => !ARTE.includes(id));
check(deFuera.length === 0 && usados.size >= 15, `cada ilustración escrita en una pantalla está en el catálogo (${usados.size} escritas tal cual)${deFuera.length ? `: sobran ${deFuera.join(', ')}` : ''}`);
// (9/12/2026, tanda 4) «Tus alimentos» y la propuesta de menú viven fuera de las pantallas de arriba: la franja y las
// miniaturas de los grupos, en TusAlimentos.jsx (una por grupo, por su clave), y la del menú, en ui/RellenarSemana.jsx
const deAlimentos = lee('web/src/ui/atleta/TusAlimentos.jsx'), deRellenar = lee('web/src/ui/RellenarSemana.jsx');
check(/<Arte id="esencial-nutri-alimentos" \/>/.test(deAlimentos) && /<ArteMini id=\{`esencial-grupo-\$\{g\}`\}/.test(deAlimentos) && /<Arte id="esencial-nutri-menu" \/>/.test(deRellenar)
  && ARTE_GRUPOS_ALIMENTOS.join() === GRUPOS_ALIMENTOS.map(([g]) => `esencial-grupo-${g}`).join(), '«Tus alimentos» (la franja y una por grupo) y la propuesta de menú, con las suyas');
const porMapa = [...Object.values(ARTE_BLOQUE), ...Object.values(ARTE_POSTURA), 'esencial-nutri-alimentos', 'esencial-nutri-menu', ...(/<Arte id="esencial-nutri-pausa" \/>/.test(lee('web/src/ui/atleta/EsencialPausa.jsx')) ? ['esencial-nutri-pausa'] : []), ...ARTE_GRUPOS_ALIMENTOS, ...Object.values(ARTE_HERO), ...Object.values(ARTE_CIERRE), ...Object.values(ARTE_NUTRI), ...Object.values(ARTE_REVISION), ...Object.values(ARTE_COMIDA), ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => arteLeccion(n)), ...[1, 2, 3, 4].map((n) => arteLeccion(n, true)), ...[1, 4, 12].map(arteSemanaHecha)];
const sinSitio = ARTE.filter((id) => !usados.has(id) && !porMapa.includes(id));
check(sinSitio.length === 0, `y cada ilustración del catálogo tiene su sitio en la app${sinSitio.length ? `: sin sitio, ${sinSitio.join(', ')}` : ''}`);

console.log('\nLa lista de archivos');
const lista = JSON.parse(lee('web/src/datos/imagenes-esencial.json'));
const ids = Object.keys(lista);
check(ids.every((id) => ARTE.includes(id)), `no trae nada que no esté en el catálogo (${ids.length} de ${ARTE.length} colocadas)`);
const faltan = ids.flatMap((id) => Object.values(lista[id].archivos || {}).filter((a) => !existsSync(join(raiz, 'web', a))));
check(faltan.length === 0 && ids.every((id) => Object.keys(lista[id].archivos || {}).length === 3), 'cada una, con sus tres anchos, y los archivos están');
const enCarpeta = existsSync(join(raiz, 'web/imagenes/esencial')) ? readdirSync(join(raiz, 'web/imagenes/esencial')) : [];
const deLista = new Set(ids.flatMap((id) => Object.values(lista[id].archivos).map((a) => a.split('/').pop())));
check(enCarpeta.every((a) => deLista.has(a)), 'y en su carpeta no hay archivos sueltos (de una versión anterior de una imagen)');
const css = lee('web/src/esencial-arte.css').replace(/\/\*[\s\S]*?\*\//g, '');
check(!/[^\x00-\x7F]/.test(lee('web/src/esencial-arte.css')) && [...css.matchAll(/\.([a-z][a-z0-9-]*)/g)].every((m) => m[1].startsWith('esa-') || /^\d/.test(m[1])), 'sus estilos: solo ASCII y solo clases esa-*');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
