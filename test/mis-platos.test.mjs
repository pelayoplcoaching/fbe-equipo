// Nutrición, suelta 9: «Tus platos» (10/12/2026; visto bueno de Pelayo a las tandas el 9/12). Lo que el atleta come a menudo
// y no es una receta, guardado con su nombre y sus cifras para ponerlo en el menú de un toque; lo que lleva, en la lista de
// la compra. Lógica pura, lo que se guarda en la base y que la app lo tenga enchufado. Uso: node test/mis-platos.test.mjs
import { readFileSync } from 'node:fs';
import { MAX_PLATOS, LARGO_NOMBRE, LARGO_NOTA, LINEAS_NOTA, TOPES_PLATO, clavePlato, nuevoIdPlato, normalPlato, limpiarNota, lineasDeNota, limpiarPlato, errorDePlato, valorDePlato, platoDeValor,
  platosDe, platoPorNombre, platosPara, datosDeMenu, platoDeEntrada, tieneCifras, textoCifrasPlato, textoCuentaPlatos, platosEnElMenu } from '../web/src/logica/mis-platos.js';
import { entradaMenu, totalesDia } from '../web/src/logica/comidas.js';
import { textoParaCompartir, textoPendiente, clavePlatoCompra } from '../web/src/logica/compra.js';
import { misPlatos, guardarPlato, borrarPlato } from '../web/src/datos/api-platos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Un plato: lo que se guarda');
{
  const p = limpiarPlato({ nombre: '  Avena   con plátano ', kcal: '450', proteina_g: 32.44, carbos_g: '55,5', grasa_g: null, nota: ' 60 g de copos de avena \n\n 1 plátano\n' });
  check(p.nombre === 'Avena con plátano' && p.kcal === 450 && p.proteina_g === 32.4 && p.carbos_g === 55.5 && p.grasa_g === null && p.id === null,
    'el nombre sin espacios de más y las cifras con un decimal (la coma vale); lo que no sabe, en blanco');
  check(p.nota === '60 g de copos de avena\n1 plátano' && igual(lineasDeNota(p.nota), ['60 g de copos de avena', '1 plátano']), '«Qué lleva»: una cosa por línea, sin líneas vacías');
  check(limpiarPlato({ nombre: '   ' }) === null && limpiarPlato({ nombre: '​' }) === null && limpiarPlato(null) === null, 'sin nombre (o con uno que no se ve) no hay plato');
  check(limpiarPlato({ nombre: 'x'.repeat(200) }).nombre.length === LARGO_NOMBRE && limpiarNota('a\n'.repeat(40)).split('\n').length === LINEAS_NOTA && limpiarNota('b'.repeat(900)).length === LARGO_NOTA,
    `el nombre, hasta ${LARGO_NOMBRE} letras; lo que lleva, hasta ${LINEAS_NOTA} líneas y ${LARGO_NOTA} letras`);
  const raro = limpiarPlato({ nombre: 'Raro', kcal: -5, proteina_g: TOPES_PLATO.proteina_g + 1, carbos_g: 'muchos', grasa_g: TOPES_PLATO.grasa_g });
  check(raro.kcal === null && raro.proteina_g === null && raro.carbos_g === null && raro.grasa_g === TOPES_PLATO.grasa_g, 'una cifra imposible (negativa, de más o que no es un número) se queda en blanco; el tope vale');
  check(tieneCifras(p) && !tieneCifras(limpiarPlato({ nombre: 'Solo nombre' })) && textoCifrasPlato(p) === '450 kcal · P 32 · H 56' && textoCifrasPlato(limpiarPlato({ nombre: 'Solo nombre' })) === '',
    'sus cifras en una línea, como en el resto del menú y solo las que tiene («450 kcal · P 32 · H 56»)');
  check(textoCuentaPlatos(0) === 'Lo que comes a menudo, con sus cifras' && textoCuentaPlatos(1) === 'Un plato guardado' && textoCuentaPlatos(7) === '7 platos guardados', 'cuántos tiene, dicho en claro');
}

console.log('\nEn la base: una fila por plato');
{
  const id = nuevoIdPlato();
  let i = 0; const fijo = nuevoIdPlato(() => ((i++ % 36) + 0.5) / 36);
  check(/^[a-z0-9]{12}$/.test(id) && fijo === 'abcdefghijkl' && /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(clavePlato(id)), 'cada plato, con su clave («plato:<id>»), de las que admite el árbol');
  const v = valorDePlato({ nombre: 'Bocadillo de tortilla', kcal: 520, proteina_g: 24, nota: '' });
  check(igual(v, { n: 'Bocadillo de tortilla', k: 520, p: 24 }) && valorDePlato({ nombre: '' }) === null, 'se guarda corto y solo con lo que tiene');
  const grande = valorDePlato({ nombre: 'ñ'.repeat(LARGO_NOMBRE), kcal: 4999.9, proteina_g: 499.9, carbos_g: 999.9, grasa_g: 499.9, nota: 'ñ'.repeat(LARGO_NOTA) });
  check(Buffer.byteLength(JSON.stringify(grande), 'utf8') < 3000, 'el plato más grande posible cabe de sobra en su fila (tope de 4.000)');
  const p = platoDeValor(clavePlato('abc123def456'), { n: 'Bocadillo de tortilla', k: 520, p: 24, i: '1 barra de pan\n2 huevos' });
  check(p.id === 'abc123def456' && p.nombre === 'Bocadillo de tortilla' && p.kcal === 520 && p.carbos_g === null && p.nota === '1 barra de pan\n2 huevos', 'y vuelve entero');
  check(platoDeValor('comida:pausa', { n: 'x' }) === null && platoDeValor('plato:AB', { n: 'x' }) === null && platoDeValor(clavePlato('abc123def456'), { k: 3 }) === null && platoDeValor(clavePlato('abc123def456'), null) === null,
    'lo que no es un plato (otra clave, un id raro, sin nombre) no sale');
  const xs = platosDe({ 'plato:zzzzzzzzzzzz': { n: 'Yogur con nueces' }, 'comida:pausa': { desde: '2026-12-01' }, 'plato:aaaaaaaaaaaa': { n: 'Ávena con plátano', k: 450 }, 'plato:bbbbbbbbbbbb': { n: 'bocadillo' } });
  check(igual(xs.map((x) => x.nombre), ['Ávena con plátano', 'bocadillo', 'Yogur con nueces']), 'sus platos, por orden alfabético (sin contar mayúsculas ni tildes) y sin lo demás del árbol');
}

console.log('\nLo que no deja guardar');
{
  const xs = [limpiarPlato({ id: 'aaaaaaaaaaaa', nombre: 'Avena con plátano' }), limpiarPlato({ id: 'bbbbbbbbbbbb', nombre: 'Bocadillo' })];
  check(errorDePlato({ nombre: ' ' }, xs) === 'Ponle un nombre al plato.', 'sin nombre');
  check(errorDePlato({ nombre: 'AVENA  con platano' }, xs) === 'Ya tienes un plato con ese nombre.' && errorDePlato({ id: 'aaaaaaaaaaaa', nombre: 'Avena con plátano', kcal: 400 }, xs) === null,
    'dos con el mismo nombre (aunque cambien las mayúsculas o las tildes); cambiar el propio, sí');
  const lleno = Array.from({ length: MAX_PLATOS }, (_, i) => limpiarPlato({ id: `p${String(i).padStart(11, '0')}`, nombre: `Plato ${i}` }));
  check(/hasta 40 platos/.test(errorDePlato({ nombre: 'Uno más' }, lleno)) && errorDePlato({ id: lleno[3].id, nombre: 'Plato 3 cambiado' }, lleno) === null, `más de ${MAX_PLATOS}; cambiar uno de los que hay, sí`);
  check(normalPlato('  Ávena   CON Plátano ') === 'avena con platano' && platoPorNombre(xs, 'avena con platano')?.id === 'aaaaaaaaaaaa' && platoPorNombre(xs, '') === null && platoPorNombre(xs, 'Otra cosa') === null,
    'un plato se reconoce por su nombre, se escriba como se escriba');
}

console.log('\nAl añadir a una comida');
{
  const xs = [limpiarPlato({ id: 'aaaaaaaaaaaa', nombre: 'Avena con plátano', kcal: 450, proteina_g: 32, carbos_g: 55, grasa_g: 9 }), limpiarPlato({ id: 'bbbbbbbbbbbb', nombre: 'Bocadillo de tortilla', kcal: 520 }), limpiarPlato({ id: 'cccccccccccc', nombre: 'Yogur con nueces' })];
  const ya = [{ receta_id: null, texto: 'avena con plátano' }, { receta_id: 'r1', texto: 'Yogur con nueces' }];
  check(igual(platosPara(xs, { yaPuesto: ya }).map((p) => p.id), ['bbbbbbbbbbbb', 'cccccccccccc']), 'se ofrecen los que no están ya en esa comida (una receta con el mismo nombre no cuenta)');
  check(igual(platosPara(xs, { texto: 'TORTI' }).map((p) => p.id), ['bbbbbbbbbbbb']) && platosPara(xs).length === 3 && platosPara([], { yaPuesto: ya }).length === 0, 'y, buscando, los que llevan lo escrito');
  const d = datosDeMenu(xs[0], { fecha: '2026-12-14', toma: 'desayuno' });
  const fila = entradaMenu(d);
  check(fila.texto === 'Avena con plátano' && fila.receta_id === null && fila.raciones === 1 && fila.kcal === 450 && fila.proteina_g === 32 && fila.carbos_g === 55 && fila.grasa_g === 9 && fila.hecho === false,
    'se apunta en el menú con su nombre y sus cuatro cifras');
  const doble = entradaMenu(datosDeMenu(xs[0], { fecha: '2026-12-14', toma: 'desayuno', raciones: 1.5 }));
  check(doble.raciones === 1.5 && doble.kcal === 675 && doble.proteina_g === 48 && doble.carbos_g === 82.5 && doble.grasa_g === 13.5, 'con ración y media, sus cifras por ración y media');
  const sin = entradaMenu(datosDeMenu(xs[2], { fecha: '2026-12-14', toma: 'merienda' }));
  check(sin.kcal === null && sin.proteina_g === null && totalesDia([{ ...fila, hecho: true }, sin], true).kcal === 450, 'un plato sin cifras se apunta sin ellas (y no suma al día)');
}

console.log('\nDe lo escrito en el menú, a plato');
{
  const e = { receta_id: null, texto: 'Tortilla francesa con pan', raciones: 2, kcal: 700, proteina_g: 40, carbos_g: null, grasa_g: 30.5 };
  const p = platoDeEntrada(e);
  check(p.nombre === 'Tortilla francesa con pan' && p.kcal === 350 && p.proteina_g === 20 && p.carbos_g === null && p.grasa_g === 15.3 && p.id === null, 'se guarda por ración (lo del menú iba por dos)');
  check(platoDeEntrada({ ...e, receta_id: 'r1' }) === null && platoDeEntrada({ ...e, fuera: true }) === null && platoDeEntrada({ ...e, texto: '  ' }) === null && platoDeEntrada(null) === null,
    'una receta, una comida fuera o algo sin nombre no se guardan como plato');
}

console.log('\nEn la lista de la compra');
{
  const xs = [limpiarPlato({ id: 'aaaaaaaaaaaa', nombre: 'Avena con plátano', nota: '60 g de copos de avena\n1 plátano' }), limpiarPlato({ id: 'bbbbbbbbbbbb', nombre: 'Bocadillo', nota: '' }),
    limpiarPlato({ id: 'cccccccccccc', nombre: 'Yogur con nueces', nota: '1 yogur natural' })];
  const menu = [{ receta_id: null, texto: 'Avena con plátano' }, { receta_id: null, texto: 'avena con platano' }, { receta_id: null, texto: 'Bocadillo' }, { receta_id: 'r9', texto: 'Yogur con nueces' }, { receta_id: null, texto: 'Sobras' }];
  const g = platosEnElMenu(menu, xs);
  check(g.length === 1 && g[0].plato.id === 'aaaaaaaaaaaa' && g[0].veces === 2 && igual(g[0].lineas, ['60 g de copos de avena', '1 plátano']),
    'salen los platos del menú que dicen lo que llevan, con las veces (sin los que no lo dicen, sin las recetas y sin lo escrito suelto)');
  check(platosEnElMenu([], xs).length === 0 && platosEnElMenu(menu, []).length === 0, 'sin menú o sin platos, nada');
  const k = clavePlatoCompra('aaaaaaaaaaaa', '1 plátano');
  check(textoPendiente({ comprar: [{ clave: 'arroz' }], mano: ['café'] }, [k], g) === '3 cosas por comprar' && textoPendiente({ comprar: [], mano: [] }, [k, clavePlatoCompra('aaaaaaaaaaaa', '60 g de copos de avena')], g) === 'Todo comprado'
    && textoPendiente({ comprar: [{ clave: 'arroz' }], mano: [] }, []) === '1 cosa por comprar', 'sus líneas cuentan en lo que queda por comprar, y se tachan como las demás');
  const t = textoParaCompartir({ comprar: [], libres: ['Sobras'], mano: [] }, { tachados: [k], platos: g });
  check(/\nAvena con plátano \(2 veces\):\n☐ 60 g de copos de avena\n☑ 1 plátano\n/.test(t) && /Sin receta:\n☐ Sobras$/.test(t) && !/Avena/.test(textoParaCompartir({ comprar: [], libres: [], mano: [] })),
    'y van en la lista que se comparte, con su plato delante');
}

console.log('\nContra la base (el árbol, 123)');
{
  // una base de mentira con lo justo: select, upsert y delete de esencial_arbol
  const base = (con = true) => {
    const filas = [];
    return {
      filas,
      async select(t, { eq = {} } = {}) { if (!con) { const e = new Error('relation "esencial_arbol" does not exist'); e.code = '42P01'; throw e; } return filas.filter((f) => Object.entries(eq).every(([k, v]) => f[k] === v)); },
      async upsert(t, xs) { for (const x of xs) { const i = filas.findIndex((f) => f.atleta_id === x.atleta_id && f.clave === x.clave); if (i >= 0) filas[i] = x; else filas.push(x); } return xs; },
      async delete(t, { eq }) { for (let i = filas.length - 1; i >= 0; i--) if (Object.entries(eq).every(([k, v]) => filas[i][k] === v)) filas.splice(i, 1); },
    };
  };
  const b = base();
  b.filas.push({ atleta_id: 'ana', clave: 'comida:pausa', valor: { no: '2026-12-01' } }, { atleta_id: 'otro', clave: 'plato:zzzzzzzzzzzz', valor: { n: 'De otro' } });
  check(igual(await misPlatos(b, 'ana'), []) && (await misPlatos(b, null)) === null, 'al empezar, ninguno (lo demás del árbol y lo de otros no cuenta)');
  const uno = await guardarPlato(b, 'ana', { nombre: 'Avena con plátano', kcal: 450, proteina_g: 32 });
  const dos = await guardarPlato(b, 'ana', { nombre: 'Bocadillo de tortilla', kcal: 520, nota: '1 barra de pan\n2 huevos' });
  check(/^[a-z0-9]{12}$/.test(uno.id) && uno.id !== dos.id && igual((await misPlatos(b, 'ana')).map((p) => p.nombre), ['Avena con plátano', 'Bocadillo de tortilla'])
    && igual(b.filas.find((f) => f.clave === clavePlato(dos.id)).valor, { n: 'Bocadillo de tortilla', k: 520, i: '1 barra de pan\n2 huevos' }), 'guardar dos: cada uno en su fila, con su id');
  await guardarPlato(b, 'ana', { ...uno, kcal: 480 });
  check((await misPlatos(b, 'ana')).length === 2 && (await misPlatos(b, 'ana'))[0].kcal === 480, 'cambiar uno no hace otro');
  const repetido = await guardarPlato(b, 'ana', { nombre: 'avena con platano' }).then(() => null, (e) => e.message);
  const vacio = await guardarPlato(b, 'ana', { nombre: '' }).then(() => null, (e) => e.message);
  check(repetido === 'Ya tienes un plato con ese nombre.' && vacio === 'Ponle un nombre al plato.' && (await misPlatos(b, 'ana')).length === 2, 'no deja dos con el mismo nombre ni uno sin nombre');
  await borrarPlato(b, 'ana', uno.id);
  check(igual((await misPlatos(b, 'ana')).map((p) => p.id), [dos.id]) && b.filas.some((f) => f.clave === 'comida:pausa') && b.filas.some((f) => f.atleta_id === 'otro'), 'quitar uno deja lo demás como estaba');
  const sin = base(false);
  const noDeja = await guardarPlato(sin, 'ana', { nombre: 'Avena' }).then(() => null, (e) => e.message);
  check((await misPlatos(sin, 'ana')) === null && noDeja === 'Aún no se pueden guardar platos.', 'sin la migración 123, no hay platos y no se ofrecen');
}

console.log('\nEnchufado en la app');
{
  const comun = src('ui/ComidasComun.jsx'), mis = src('ui/MisPlatos.jsx'), compra = src('ui/CompraCocina.jsx'), css = src('productos.css'), logica = src('logica/mis-platos.js'), api = src('datos/api-platos.js');
  check(/perezoso\(\(\) => import\('\.\/MisPlatos\.jsx'\), 'PlatosAlAnadir'/.test(comun) && /perezoso\(\(\) => import\('\.\/MisPlatos\.jsx'\), 'HojaPlatos'/.test(comun) && /perezoso\(\(\) => import\('\.\/MisPlatos\.jsx'\), 'GuardarComoPlato'/.test(comun)
    && !/from '\.\/MisPlatos\.jsx'/.test(comun), 'sus pantallas van en su propio trozo: se piden al abrirlas');
  check(/import\('\.\.\/datos\/api-platos\.js'\)\.then\(\(m\) => m\.misPlatos\(backend, atletaId\)\)\.catch\(\(\) => null\)/.test(comun) && /const hayPlatos = Array\.isArray\(platos\.datos\)/.test(comun)
    && /\{hayPlatos && <button class="btn plano" data-menu-platos=""/.test(comun), 'el menú de la semana carga sus platos y, si la base los tiene, enseña «Tus platos»');
  check(/\{platos && platos\.length > 0 && <PlatosAlAnadir /.test(comun) && /data-plato-guardar=""/.test(comun) && /m\.guardarPlato\(backend, atletaId, \{ nombre: texto, kcal, proteina_g: prot \}\)/.test(comun),
    'al añadir a una comida: sus platos de un toque y, en lo escrito, «Guardarlo en tus platos»');
  check(/<GuardarComoPlato e=\{e\} platos=\{platos\}/.test(comun) && /if \(!p \|\| e\.con_foto \|\| platoPorNombre\(platos, p\.nombre\)\) return null;/.test(mis), 'en algo ya escrito en el menú, guardarlo como plato (si aún no lo es)');
  check(/api\.apuntarMenu\(atletaId, datosDeMenu\(p, \{ fecha, toma \}\)\)/.test(mis) && /data-plato-nuevo=""/.test(mis) && /data-plato-quitar-si=""/.test(mis) && /Lo que ya está en el menú no cambia\./.test(mis),
    'la hoja: ponerlos, uno nuevo, cambiarlo y quitarlo (con su «sí», y sin tocar el menú)');
  check(/Las cifras son de una ración y las pones tú/.test(mis) && !/kcal\s*=|calcul|estim/i.test(logica.replace(/\/\/.*$/gm, '')), 'las cifras las pone él: la app no las calcula ni las propone');
  check(/platos=\{susPlatos\}/.test(comun) && /platosEnElMenu\(deLosDias\(entradas, dias\), platos\)/.test(compra) && /data-compra-platos=""/.test(compra) && /textoPendiente\(lista, tachados, dePlatos\)/.test(compra)
    && /platos: dePlatos/.test(compra), 'la lista de la compra enseña lo que llevan, lo cuenta y lo comparte');
  check(/\.mip-opcion:not\(#n\) \{/.test(css) && /\.mip-guardar:not\(#n\) \{ min-height: 44px;/.test(css) && !/[^\x00-\x7F]/.test(css.slice(css.indexOf('(10/12/2026, nutricion, suelta 9)'))), 'sus estilos, con clases propias y en ASCII');
  check(!/[^\x00-\x7F]/.test(logica.split('\n').filter((l) => /\/[^/\s][^/]*\/[gimsuy]*[.,;)\s]/.test(l) && /replace|test|exec|split/.test(l)).join('\n')) && /hay123/.test(api), 'sin letras raras dentro de las expresiones regulares (el build las pide en ASCII)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
