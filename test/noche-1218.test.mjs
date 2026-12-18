// (18/12/2026, noche) Lo de después de las tandas, puntos 1-4 (visto bueno de Pelayo a las 21:29: «1, 2, 3 y 4»). Aquí, lo
// que se prueba sin navegador:
//   2 y 4 · Hoy entero antes: con los datos de los móviles de verdad (Cuenta → «Cómo va la app»), ver Hoy entero tarda 4,2 s
//   lo normal, y la base contesta en 40-280 ms: lo que pesa son las consultas en fila (cada una, ~250 ms de ida y vuelta).
//   El árbol de FBE Esencial se lee una vez para todas las tarjetas y sin preguntar antes si está la 123; los planes de
//   nutrición con sus días de más y su pausa, a la vez que lo demás.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Una base de mentira que cuenta las consultas y tarda un poco en contestar
function base({ con123 = true } = {}) {
  const filas = [{ atleta_id: 'a1', clave: 'comida:pausa', valor: { desde: '2026-12-01' } }, { atleta_id: 'a1', clave: 'descanso:x', valor: { n: 1 } }, { atleta_id: 'a2', clave: 'atasco:e1', valor: { v: 2 } }];
  const b = { consultas: [], escrituras: 0, yo: 'u1' };
  b.auth = { sesion: () => ({ user: { id: b.yo } }) };
  const falta = () => Object.assign(new Error('relation "public.esencial_arbol" does not exist'), { code: '42P01' });
  b.select = async (t, f = {}) => {
    b.consultas.push(f.limit ? 'sonda' : `leer:${f.eq?.atleta_id}`);
    await espera(20);
    if (!con123) throw falta();
    return filas.filter((x) => !f.eq?.atleta_id || x.atleta_id === f.eq.atleta_id).map((x) => ({ ...x, valor: { ...x.valor } }));
  };
  b.upsert = async (t, xs) => {
    await espera(10); b.escrituras++;
    for (const x of xs) { const i = filas.findIndex((y) => y.atleta_id === x.atleta_id && y.clave === x.clave); if (i >= 0) filas[i] = x; else filas.push(x); }
    return xs;
  };
  b.delete = async (t, f) => { await espera(10); b.escrituras++; const i = filas.findIndex((y) => y.atleta_id === f.eq.atleta_id && y.clave === f.eq.clave); if (i >= 0) filas.splice(i, 1); };
  return b;
}

console.log('\n2 y 4 · El árbol de FBE Esencial, una lectura para todas las tarjetas');
{
  const A = await import('../web/src/datos/api-arbol.js');
  const b = base();
  const [x, y, z] = await Promise.all([A.estadosArbol(b, 'a1', 'comida'), A.estadosArbol(b, 'a1', 'descanso'), A.estadosArbol(b, 'a1')]);
  check(b.consultas.length === 1 && b.consultas[0] === 'leer:a1', 'tres tarjetas a la vez: una sola consulta, y sin la sonda de la 123 (antes, sonda y tres lecturas)');
  check(JSON.stringify(Object.keys(x)) === '["comida:pausa"]' && JSON.stringify(Object.keys(y)) === '["descanso:x"]' && Object.keys(z).length === 2, 'cada una recibe solo lo de su prefijo (o todo, sin prefijo)');
  x['comida:pausa'].desde = 'cambiado';
  check((await A.estadosArbol(b, 'a1', 'comida'))['comida:pausa'].desde === '2026-12-01' && b.consultas.length === 1, 'lo leído se comparte unos segundos, pero cada una recibe su copia (tocar una no cambia a las demás)');
  await A.estadosArbol(b, 'a2');
  check(b.consultas.at(-1) === 'leer:a2' && b.consultas.length === 2, 'otro atleta, su propia lectura');
  check(await A.guardarArbol(b, 'a1', 'comida:dias_mas', { dias: [3] }) === true && b.escrituras === 1, 'guardar sigue igual');
  const tras = await A.estadosArbol(b, 'a1', 'comida');
  check(b.consultas.at(-1) === 'leer:a1' && tras['comida:dias_mas']?.dias?.[0] === 3, 'y después de guardar se vuelve a leer: se ve lo nuevo al momento');
  check(await A.hay123(b) === true && !b.consultas.includes('sonda'), 'tras una lectura que funciona ya se sabe que está la 123 (sin sonda)');
  const n = b.consultas.length;
  b.yo = 'u2';
  await A.estadosArbol(b, 'a1');
  check(b.consultas.length === n + 1, 'con otra sesión en el mismo móvil, no se usa lo leído por la anterior (otros permisos)');
  const api = Object.create(b);
  await A.estadosArbol(api, 'a1');
  check(b.consultas.length === n + 1, 'la copia que usa la api comparte lo leído con la base de verdad');
  await A.guardarArbol(api, 'a1', 'comida:x', { a: 1 });
  await A.estadosArbol(b, 'a1');
  check(b.consultas.length === n + 2, 'y lo que guarda una se ve al leer desde la otra');
}
{
  const A = await import('../web/src/datos/api-arbol.js');
  const b = base({ con123: false });
  const r = await A.estadosArbol(b, 'a1', 'comida');
  check(JSON.stringify(r) === '{}' && await A.guardarArbol(b, 'a1', 'comida:x', { a: 1 }) === false && b.escrituras === 0, 'sin la 123: vacío y no guarda nada, como antes');
  const b2 = base();
  const [h1, h2, h3] = await Promise.all([A.hay123(b2), A.hay123(b2), A.hay123(b2)]);
  check(h1 && h2 && h3 && b2.consultas.filter((c) => c === 'sonda').length === 1, 'si varias preguntan a la vez si está la 123, una sola sonda');
}
{
  const P = await import('../web/src/datos/api-pausa.js');
  const D = await import('../web/src/datos/api-dias-mas.js');
  const b = base();
  const [e, m] = await Promise.all([P.estadoPausa(b, 'a1'), D.eleccionDiasMas(b, 'a1')]);
  check(e?.desde === '2026-12-01' && m === null && b.consultas.length === 1, 'la pausa de dieta y los días de más, de la misma lectura (antes: sonda y dos lecturas)');
  check(await P.estadoPausa(base({ con123: false }), 'a1') === null && await D.eleccionDiasMas(base({ con123: false }), 'a1') === null, 'sin la 123, nada (como antes)');
}
{
  const api = leer('web/src/datos/api.js');
  const r = api.slice(api.indexOf('async resumenNutricion('), api.indexOf('async resumenNutricion(') + 2200);
  check(/api\.planesNutricion\(atletaId\)\.then\(conAjustes\)/.test(r) && r.indexOf('conAjustes') < r.indexOf('Promise.all(['), 'los planes de nutrición, con sus días de más y su pausa, a la vez que los registros, los pesos y los días de entreno');
}

console.log('\n1 · Ensayo general de FBE Esencial: el aniversario, desde su lunes de inicio');
{
  const C = await import('../web/src/logica/celebracion.js');
  const lucia = { fecha_alta: '2026-12-18', esencial_inicio: '2027-01-11' };
  check(C.inicioEnFBE(lucia) === '2027-01-11', 'se apunta el 18 de diciembre y su tanda empieza el 11 de enero: cuenta desde el 11');
  check(C.aniversarioDe(C.inicioEnFBE(lucia), '2027-01-18') === null && C.aniversarioDe(C.inicioEnFBE(lucia), '2027-02-11')?.meses === 1,
    'el 18 de enero (una semana entrenando) no sale «1 mes que entrenas con FBE»; sale el 11 de febrero');
  check(C.inicioEnFBE({ fecha_alta: '2026-03-02' }) === '2026-03-02' && C.inicioEnFBE({ fecha_alta: '2026-05-04', esencial_inicio: '2026-04-27' }) === '2026-05-04' && C.inicioEnFBE({}) === null,
    'en FBE Equipo (o si su inicio fue antes del alta), el alta, como siempre');
  check(/aniversarioDe\(desde, hoy\)/.test(leer('web/src/ui/Celebracion.jsx')) && /fechaAlta: desde/.test(leer('web/src/ui/Celebracion.jsx')), 'la tarjeta de Hoy usa esa fecha (también para «En este tiempo, N sesiones»)');
}

{
  const { retoDelMes } = await import('../web/src/logica/compania.js');
  const { sumarDias } = await import('../web/src/logica/fechas.js');
  // tres sesiones a la semana (lunes, miércoles y viernes) desde el 11 de enero, sin día flojo
  const entrenos = [];
  for (let f = '2027-01-11'; f < '2027-02-01'; f = sumarDias(f, 1)) { const d = (new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7; if ([0, 2, 4].includes(d)) entrenos.push({ fecha: f }); }
  const feb = retoDelMes({ entrenos, hoy: '2027-02-08' });
  check(feb?.tipo === 'sesiones' && feb.objetivo === 13, `el reto de febrero, con tres a la semana: 13 sesiones (antes 14; en febrero caben 12 de su plan) (${feb?.objetivo})`);
}

console.log('\nLo que dejó a mi criterio (Pelayo, 22:29: «me ciño a tu criterio en las dos cosas»)');
{
  const J = await import('../web/src/logica/juntos.js');
  const g = { lunes: '2026-12-14', semana: 9, personas: 7, entrenado: 0 };
  check(J.lineaSemanaGrupo(g, '2027-01-11') === '' && J.lineaSemanaGrupo(g, '2026-12-14').startsWith('Semana 9 para los del'), 'si su grupo es el de una tanda anterior, no se dice «Semana 9» (ella va por la suya); con su misma tanda, sí');
  check(J.lineaSemanaGrupo(g).startsWith('Semana 9'), 'sin saber su inicio, como antes');
  const cerca = leer('web/src/ui/atleta/EsencialCerca.jsx'), com = leer('web/src/ui/Comunidad.jsx');
  check(/lineaSemanaGrupo\(grupo\.datos, atleta\?\.esencial_inicio\) && <span/.test(cerca) && /\[lineaSemanaGrupo\(grupo\.datos, atleta\?\.esencial_inicio\), `Sois \$\{grupo\.datos\.personas\}; aquí salen los que están en Equipo`\]\.filter\(Boolean\)\.join\('\. '\)/.test(com),
    'en Hoy y en Equipo («Mi grupo»): sin esa frase, lo demás sigue igual (sin un punto suelto)');
  const { retoDelMes } = await import('../web/src/logica/compania.js');
  const { sumarDias } = await import('../web/src/logica/fechas.js');
  const entrenos = [];
  for (let f = '2027-01-11'; f < '2027-02-01'; f = sumarDias(f, 1)) { const d = (new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7; if ([0, 2, 4].includes(d)) entrenos.push({ fecha: f }); }
  const e = retoDelMes({ entrenos, hoy: '2027-02-08', esencial: true });
  check(e?.objetivo === 12 && e.titulo === 'Todas tus sesiones de febrero' && /todas tus sesiones \(12\)/.test(e.texto), `en FBE Esencial, el reto de sesiones es hacerlas todas: en febrero, con tres a la semana, 12 (${e?.titulo})`);
  check(retoDelMes({ entrenos, hoy: '2027-02-08', esencial: true, diasPlan: 2 })?.objetivo === 8, 'con los días que pidió (2), los de su plan: 8');
  check(retoDelMes({ entrenos, hoy: '2027-02-08' })?.titulo === '13 sesiones en febrero', 'en FBE Equipo, «una más que tu media», como siempre');
  check(/esencial: atleta\?\.modalidad === 'por_su_cuenta', diasPlan: atleta\?\.esencial_dias \?\? null/.test(leer('web/src/ui/atleta/Compania.jsx')), 'la tarjeta de Hoy se lo pasa');
}

console.log('\nWidgets: solo vale lo último de cada pieza');
{
  // Con la bandeja del coach más rápida, el «nada» del primer pintado y «Por revisar» esperaban a la vez a widgets-app.js y
  // a veces llegaban al revés (e2e de los widgets, parte 176)
  const nat = leer('web/src/ui/nativo.js');
  check(/ultimaPieza\.set\(nombre, k\);\s*import\('\.\/widgets-app\.js'\)\.then\(\(m\) => \{ if \(ultimaPieza\.get\(nombre\) === k\) m\.ponerPieza\(nombre, JSON\.parse\(k\)\); \}\)/.test(nat),
    'usePiezaWidget solo manda lo último de cada pieza, aunque los envíos lleguen desordenados');
  const nombres = [...readFileSync(join(raiz, 'web/src/ui/coach/CoachApp.jsx'), 'utf8').matchAll(/usePiezaWidget\('([a-z]+)'/g)].map((m) => m[1]);
  check(nombres.includes('revisar'), 'y el coach manda «Por revisar» con ese hook');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
