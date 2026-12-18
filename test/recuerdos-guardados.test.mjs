// (rendimiento, 18/12/2026) Lo recordado, también al volver a abrir la app el mismo día (web/src/ui/recuerdos-guardados.js):
// solo con el guardado activo (la app del atleta), solo lo del mismo día y de la misma versión, sin pisar lo que ya esté en
// memoria, olvidado (y guardado ya) al escribir algo, y sin romperse con algo que no se puede guardar.
//   node test/recuerdos-guardados.test.mjs
import { crearGuardado, recuerdosQueValen, recuerdosAGuardar, llevaFirma, MAX_GUARDADOS, CLAVE_GUARDADOS, FIRMA_VALE_MS } from '../web/src/ui/recuerdos-guardados.js';
import { crearCopia } from '../web/src/datos/copia.js';
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// Un almacén en memoria con la forma del de datos/copia.js (y la copia de verdad encima, para que caduque igual)
function almacenMemoria({ fallaCon = null } = {}) {
  const m = new Map();
  return {
    m,
    leer: async (k) => m.get(k),
    guardar: async (k, v) => {
      if (fallaCon && JSON.stringify(v, (_, x) => (typeof x === 'function' ? '__f__' : x)).includes('__f__')) throw new Error('DataCloneError');
      m.set(k, structuredClone(v));
    },
    borrar: async (k) => { m.delete(k); },
    todo: async () => [...m],
  };
}
// Esperas a mano: «esperar» apunta la función y se lanza con correr()
function reloj() {
  const pend = [];
  return { esperar: (f) => { pend.push(f); return pend.length; }, cancelar: () => { pend.length = 0; }, correr: () => { const fs = pend.splice(0); fs.forEach((f) => f()); }, cuantas: () => pend.length };
}
const nuevo = ({ dia = '2026-12-18', almacenOpc = {}, version = '0.336.3' } = {}) => {
  const base = almacenMemoria(almacenOpc);
  const almacen = crearCopia({ almacen: base, estaCerrada: () => false });
  const mapa = new Map();
  const r = reloj();
  let hoy = dia;
  const g = crearGuardado({ mapa, almacen, hoy: () => hoy, esperar: r.esperar, cancelar: r.cancelar });
  g.configurar({ version });
  return { g, mapa, base, almacen, r, cambiarDia: (d) => { hoy = d; } };
};
// Lo que haría comunes.jsx al recordar
const recordar = ({ g, mapa }, k, v) => { mapa.delete(k); mapa.set(k, v); g.recordado(k); };

console.log('Lo que vale al abrir');
const reg = { v: '1', e: [['a', '2026-12-18', { x: 1 }], ['b', '2026-12-17', { x: 2 }], ['c', '2026-12-18', null], ['', '2026-12-18', 1], 'mal'] };
check(JSON.stringify(recuerdosQueValen(reg, { version: '1', dia: '2026-12-18' })) === JSON.stringify([['a', '2026-12-18', { x: 1 }]]), 'solo lo de hoy, con datos y bien formado');
check(recuerdosQueValen(reg, { version: '2', dia: '2026-12-18' }).length === 0, 'lo de otra versión de la app, nada');
check(recuerdosQueValen(null, { version: '1', dia: '2026-12-18' }).length === 0 && recuerdosQueValen({ v: '1', e: 'x' }, { version: '1', dia: 'x' }).length === 0, 'lo mal guardado, nada');
check(recuerdosQueValen({ v: '', e: [] }, { version: '', dia: 'x' }).length === 0, 'sin versión, nada');
const mapa0 = new Map(Array.from({ length: 80 }, (_, i) => [`k${i}`, i]));
const g0 = new Set([...mapa0.keys()].filter((k) => k !== 'k79'));
const d0 = new Map([...mapa0.keys()].map((k) => [k, 'd']));
const sel = recuerdosAGuardar(mapa0, g0, d0);
check(sel.length === MAX_GUARDADOS && sel[sel.length - 1][0] === 'k78' && sel[0][0] === `k${78 - MAX_GUARDADOS + 1}`, `se guardan los ${MAX_GUARDADOS} últimos usados, solo los marcados`);

console.log('Lo que lleva direcciones firmadas (fotos y audios, valen una hora)');
const firmada = 'https://x.supabase.co/storage/v1/object/sign/portadas/a.webp?token=abc';
check(llevaFirma({ foto: firmada }) && llevaFirma([{ a: { b: firmada } }]) && llevaFirma(firmada) && !llevaFirma({ foto: 'data:image/webp;base64,xx' }) && !llevaFirma(3) && !llevaFirma(null), 'se reconocen las direcciones firmadas, también dentro de listas');
const T = 1_800_000_000_000;
const regF = { v: '1', e: [['f1', 'd', { foto: firmada }, T - FIRMA_VALE_MS + 60000, true], ['f2', 'd', { foto: firmada }, T - FIRMA_VALE_MS - 60000, true], ['f3', 'd', { foto: firmada }, null, true], ['n', 'd', { a: 1 }, T - 10 * FIRMA_VALE_MS, false]] };
check(recuerdosQueValen(regF, { version: '1', dia: 'd', ahora: T }).map((x) => x[0]).join() === 'f1,n', 'con direcciones firmadas, solo si se cargó hace menos de 45 minutos (lo demás, aunque sea de por la mañana)');
{
  const mapa = new Map([['f', { foto: firmada }], ['n', { a: 1 }]]);
  const sel = recuerdosAGuardar(mapa, new Set(['f', 'n']), new Map([['f', 'd'], ['n', 'd']]), MAX_GUARDADOS, new Map([['f', T], ['n', T - 5]]));
  check(sel.length === 2 && sel[0][3] === T && sel[0][4] === true && sel[1][3] === T - 5 && sel[1][4] === false, 'al guardar, cada cosa con cuándo se cargó y si lleva direcciones firmadas');
}

console.log('Sin activar (el coach, o antes de entrar), no se guarda nada');
{
  const t = nuevo();
  recordar(t, 'tu-dia:1', { comidas: 2 });
  check(t.r.cuantas() === 0 && t.base.m.size === 0, 'recordar sin activar no programa nada');
  await t.g.guardarYa();
  check(t.base.m.size === 0, 'ni guardando a mano');
}

console.log('Activado: se guarda al rato, y al abrir otra vez se trae');
{
  const t = nuevo();
  const dejar = t.g.activar('u1');
  recordar(t, 'tu-dia:1', { comidas: 2 });
  recordar(t, 'constancia:1', [1, 2, 3]);
  check(t.r.cuantas() === 1, 'una sola espera para varias cosas recordadas seguidas');
  check(t.base.m.size === 0, 'no se guarda al momento');
  t.r.correr();
  await t.g.guardarYa();
  const x = t.base.m.get(`u1|${CLAVE_GUARDADOS}`);
  check(!!x && x.datos.v === '0.336.3' && x.datos.e.length === 2, 'guardado con la versión y las dos entradas');
  // Al volver a abrir (otra memoria, el mismo almacén)
  const mapa2 = new Map([['tu-dia:1', { comidas: 5, nuevo: true }]]);
  const g2 = crearGuardado({ mapa: mapa2, almacen: t.almacen, hoy: () => '2026-12-18', esperar: () => 0, cancelar: () => {} });
  g2.configurar({ version: '0.336.3' });
  const n = await g2.precargar('u1');
  check(n === 1 && mapa2.get('constancia:1')?.length === 3, 'al abrir se trae lo guardado');
  check(mapa2.get('tu-dia:1')?.nuevo === true, 'sin pisar lo que ya estaba en memoria');
  check((await g2.precargar('otra')) === 0, 'lo de otra cuenta, nada');
  const g3 = crearGuardado({ mapa: new Map(), almacen: t.almacen, hoy: () => '2026-12-19', esperar: () => 0, cancelar: () => {} });
  g3.configurar({ version: '0.336.3' });
  check((await g3.precargar('u1')) === 0, 'al día siguiente, nada (se carga como siempre)');
  const g4 = crearGuardado({ mapa: new Map(), almacen: t.almacen, hoy: () => '2026-12-18', esperar: () => 0, cancelar: () => {} });
  g4.configurar({ version: '0.337.0' });
  check((await g4.precargar('u1')) === 0, 'tras actualizar la app, nada');
  const g5 = crearGuardado({ mapa: new Map(), almacen: t.almacen, hoy: () => '2026-12-18', esperar: () => 0, cancelar: () => {} });
  g5.configurar({ version: '0.336.3', permitido: false });
  check((await g5.precargar('u1')) === 0, 'sin permiso (la demo, si no se pide), nada');
  let escrituras = 0;
  const mapa6 = new Map();
  const g6 = crearGuardado({ mapa: mapa6, almacen: { leer: async (u, k) => { escrituras++; return t.almacen.leer(u, k); }, guardar: async () => true }, hoy: () => '2026-12-18', esperar: () => 0, cancelar: () => {} });
  g6.configurar({ version: '0.336.3' });
  check((await g6.precargar('u1', { marca: () => escrituras })) === 0 && mapa6.size === 0, 'si se escribe algo mientras se lee, lo leído no vale');
  dejar();
}

console.log('Cada entrada vale el día en que se cargó');
{
  const t = nuevo({ dia: '2026-12-17' });
  t.g.activar('u1');
  recordar(t, 'tu-dia:1', { ayer: true });
  t.cambiarDia('2026-12-18');
  recordar(t, 'constancia:1', { hoy: true });
  await t.g.guardarYa();
  const mapa2 = new Map();
  const g2 = crearGuardado({ mapa: mapa2, almacen: t.almacen, hoy: () => '2026-12-18', esperar: () => 0, cancelar: () => {} });
  g2.configurar({ version: '0.336.3' });
  await g2.precargar('u1');
  check(mapa2.has('constancia:1') && !mapa2.has('tu-dia:1'), 'lo cargado antes de medianoche no sale por la mañana aunque se guardara después');
}

console.log('Al escribir algo: se olvida todo y se guarda ya');
{
  const t = nuevo();
  t.g.activar('u1');
  recordar(t, 'sesion-hoy:1:s1', { hecha: false });
  await t.g.guardarYa();
  check(t.base.m.get(`u1|${CLAVE_GUARDADOS}`).datos.e.length === 1, 'antes, guardada la sesión de hoy');
  t.mapa.clear();
  t.g.olvidado();
  await t.g.guardarYa();
  check(t.base.m.get(`u1|${CLAVE_GUARDADOS}`).datos.e.length === 0, 'tras escribir, lo guardado se vacía sin esperar (si el móvil cierra la app, no sale lo de antes)');
  recordar(t, 'sesion-hoy:1:s1', { hecha: true });
  t.r.correr();
  await t.g.guardarYa();
  check(t.base.m.get(`u1|${CLAVE_GUARDADOS}`).datos.e[0][2].hecha === true, 'lo vuelto a cargar se guarda después');
}

console.log('Lo traído al abrir se sigue guardando aunque no se vuelva a esa pantalla');
{
  const t = nuevo();
  t.g.activar('u1');
  recordar(t, 'progreso:1', { mucho: 1 });
  recordar(t, 'tu-dia:1', { a: 1 });
  await t.g.guardarYa();
  const mapa2 = new Map();
  const r2 = reloj();
  const g2 = crearGuardado({ mapa: mapa2, almacen: t.almacen, hoy: () => '2026-12-18', esperar: r2.esperar, cancelar: r2.cancelar });
  g2.configurar({ version: '0.336.3' });
  await g2.precargar('u1');
  g2.activar('u1');
  mapa2.delete('tu-dia:1'); mapa2.set('tu-dia:1', { a: 2 }); g2.recordado('tu-dia:1');
  r2.correr();
  await g2.guardarYa();
  const e = t.base.m.get(`u1|${CLAVE_GUARDADOS}`).datos.e;
  check(e.length === 2 && e.find(([k]) => k === 'progreso:1') && e.find(([k]) => k === 'tu-dia:1')[2].a === 2, 'se guarda lo traído y lo nuevo');
}

console.log('Algo que no se puede guardar (una función) no rompe lo demás');
{
  const t = nuevo({ almacenOpc: { fallaCon: true } });
  t.g.activar('u1');
  recordar(t, 'bien:1', { a: 1 });
  recordar(t, 'mal:1', { f: () => 1 });
  await t.g.guardarYa();
  const x = t.base.m.get(`u1|${CLAVE_GUARDADOS}`);
  check(!!x && x.datos.e.length === 1 && x.datos.e[0][0] === 'bien:1', 'se guarda lo que se puede');
  check(!t.g.estado().guardables.includes('mal:1'), 'y lo que no, ya no se intenta');
}

console.log('Al dejar la app del atleta: lo pendiente se guarda y ya no se guarda más');
{
  const t = nuevo();
  const dejar = t.g.activar('u1');
  recordar(t, 'a:1', 1);
  dejar();
  await t.g.guardarYa();
  check(t.base.m.get(`u1|${CLAVE_GUARDADOS}`)?.datos.e.length === 1, 'lo pendiente, guardado al dejarla');
  recordar(t, 'b:1', 2);
  await t.g.guardarYa();
  check(t.base.m.get(`u1|${CLAVE_GUARDADOS}`).datos.e.length === 1, 'lo recordado después (el panel del coach), no');
}

console.log('Dónde se usa');
const comunes = lee('web/src/ui/comunes.jsx');
const main = lee('web/src/main.jsx');
const atletaApp = lee('web/src/ui/atleta/AtletaApp.jsx');
check(/const recordar = \(clave, datos\) => \{[\s\S]{0,400}guardado\.recordado\(clave\);/.test(comunes), 'comunes.jsx: recordar avisa al guardado');
check(/export function olvidarRecuerdos\(\) \{[^}]*guardado\.olvidado\(\);/.test(comunes), 'comunes.jsx: olvidar lo vacía');
check(/configurarRecuerdosGuardados\(\{ version: String\(__APP_VERSION__\), permitido: conSupabase \|\| recuerdosDemo \}\)/.test(main), 'main.jsx: con la versión de la app; en la demo, solo si se pide');
check(main.indexOf('precargarRecuerdos(') > 0 && main.indexOf('await Promise.race([precarga') > main.indexOf('precargarRecuerdos(') && main.indexOf('await Promise.race([precarga') < main.indexOf('render(<App'), 'main.jsx: se trae antes de pintar, sin esperar más de 300 ms');
check(/useLayoutEffect\(\(\) => \(propio \? undefined : activarRecuerdosGuardados\(api\.uid\(\)\)\), \[propio, api\]\)/.test(atletaApp), 'AtletaApp: activo en la app del atleta, nunca en el modo atleta del coach');

console.log(`\n${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
