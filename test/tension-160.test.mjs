// (27/12/2026) «Tu tensión y tus analíticas» (migración 160): apuntar, verlas junto al entreno y la hoja para su médico. Lo más importante:
// que la app no interpreta nada (con otros números dice lo mismo, palabra por palabra) y que solo lo ve quien toca. La lógica, el PDF, la
// base de verdad (PGlite, con sus permisos) y la demo.
//   node test/tension-160.test.mjs
import { readFileSync } from 'node:fs';
import * as T from '../web/src/logica/tension.js';
import * as A from '../web/src/datos/api-tension.js';
import { pdfDeImagenes } from '../web/src/ui/hoja-medico.js';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias } from '../web/src/logica/fechas.js';
import { VERSION_LEGAL, VERSION_LEGAL_SIN_160 } from '../web/src/legal-version.js';
import { PRIVACIDAD } from '../web/src/legal.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const almacen = new Map();
globalThis.localStorage ||= { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) };
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const H = '2026-12-27';

console.log('Apuntar');
{
  const t = (d) => T.tomaLimpia({ fecha: H, sistolica: '128', diastolica: '79', ...d }, H);
  check(t({ hora: '08:10:00', pulso: '61', nota: '  al   levantarme ' }).fila.hora === '08:10' && t({ pulso: '61' }).fila.pulso === 61 && t({ nota: '  al   levantarme ' }).fila.nota === 'al levantarme' && t({}).fila.pulso === null, 'una toma, con su hora, su pulso y su nota (los tres, si quiere)');
  check(/120 y 80/.test(t({ sistolica: '12', diastolica: '8' }).error) && /primero/.test(t({ sistolica: '79', diastolica: '128' }).error) && /errata/.test(t({ sistolica: '1280'.slice(0, 3), diastolica: '9' }).error) && /Faltan/.test(t({ diastolica: '' }).error)
    && /enteros/.test(t({ sistolica: '12,8' }).error) && /pulso/.test(t({ pulso: '610' }).error), 'las erratas se cazan: en centímetros, al revés, imposible, a medias');
  check(!!t({ fecha: '2026-12-28' }).error && !!t({ fecha: 'ayer' }).error && !!t({ fecha: '2020-01-05' }).fila, 'el día, hoy o antes');
  check(!!t({ sistolica: '250', diastolica: '140' }).fila && !!t({ sistolica: '70', diastolica: '40' }).fila && t({ sistolica: '250', diastolica: '140' }).error === undefined, 'una cifra posible entra, sea la que sea, y no dice nada');
  const a = T.analiticaLimpia({ fecha: H, valores: [...T.filasDeGrupo('colesterol'), { n: ' Glucosa ', v: ' 92 ', u: 'mg/dL', r: '74-106' }, { n: 'Anticuerpos', v: 'negativo', u: '', r: '' }], nota: '' }, H);
  check(a.fila.valores.length === 2 && a.fila.valores[0].n === 'Glucosa' && a.fila.valores[0].r === '74-106' && !('u' in a.fila.valores[1]) && a.fila.valores[1].v === 'negativo' && a.fila.nota === null, 'una analítica: lo que escribe, tal cual (también «negativo»); lo que deja vacío no se guarda');
  check(!!T.analiticaLimpia({ fecha: H, valores: T.filasDeGrupo('azucar') }, H).error && /nombre/.test(T.analiticaLimpia({ fecha: H, valores: [{ n: '', v: '4' }] }, H).error) && T.GRUPOS_ANALITICA.every(([k]) => T.filasDeGrupo(k).length && T.filasDeGrupo(k).every((f) => f.n && f.u && f.r === '' && f.v === '')), 'los grupos solo ponen nombres y unidades: ningún rango nuestro');
}

console.log('\nJunto al entreno, y sin interpretar nada');
const ses = [{ fecha: '2026-12-20', nombre: 'Torso A' }, { fecha: '2026-12-18', nombre: 'Pierna' }, { fecha: '2026-12-08', nombre: 'Torso B' }, { fecha: '2026-11-03', nombre: 'Torso A' }];
const datos = (f) => ({ hoy: H, nombre: 'Ana', sesiones: ses, pruebas: [{ nombre: 'Silla', valor: '14 veces', fecha: '2026-12-01' }],
  tomas: [{ id: 1, fecha: '2026-12-20', hora: '08:10:00', sistolica: f(128), diastolica: f(79), pulso: f(61), nota: 'en casa' }, { id: 2, fecha: '2026-12-13', hora: null, sistolica: f(131), diastolica: f(82), pulso: null, nota: null }],
  analiticas: [{ id: 3, fecha: '2026-12-10', valores: [{ n: 'Glucosa', v: String(f(92)), u: 'mg/dL', r: '74-106' }, { n: 'CK', v: String(f(340)), u: 'U/L' }], nota: 'en ayunas' }] });
{
  check(T.entrenoDeEseDia('2026-12-20', ses).join() === 'Torso A' && T.entrenoDeEseDia('2026-12-21', ses).length === 0, 'de cada toma, qué entrenó ese día');
  check(T.entrenoAntes('2026-12-22', ses) === 'En las 2 semanas de antes, 3 sesiones; la última, 2 días antes.' && /ese mismo día/.test(T.entrenoAntes('2026-12-20', ses)) && /el día antes/.test(T.entrenoAntes('2026-12-21', ses)) && /no hay sesiones/.test(T.entrenoAntes('2026-12-07', [{ fecha: '2026-11-03' }]))
    && T.entrenoAntes('2026-10-01', ses) === null, 'de cada analítica, cuánto entrenó antes (y si aún no usaba la app, nada: no se sabe)');
  const s = T.porSemanas(ses, '2026-12-07', H);
  check(s.length === 3 && s.map((x) => x.n).join() === '1,2,0', 'las sesiones, por semanas');
  const g = T.grafica(datos((x) => x).tomas, { desde: '2026-10-05', hasta: H });
  check(g.puntos.length === 2 && g.min <= 74 && g.max >= 131 && g.puntos[0].fecha === '2026-12-13' && g.puntos.every((p) => p.x > 0 && p.x < 1) && g.marcas[0] === g.min && g.marcas.at(-1) === g.max, 'la gráfica sale de sus cifras');
  // Lo que de verdad importa: con otros números, el mismo texto
  const mudo = (t) => t.replace(/\d+/g, '#');
  const uno = T.textoHoja(T.hojaMedico(datos((x) => x))), dos = T.textoHoja(T.hojaMedico(datos((x) => x + 60)));
  check(uno !== dos && mudo(uno) === mudo(dos), 'con la tensión, el azúcar y la CK mucho más altos, la hoja dice lo mismo palabra por palabra');
  const pantalla = readFileSync(new URL('../web/src/ui/TensionAnaliticas.jsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../web/src/tension.css', import.meta.url), 'utf8'), pdf = readFileSync(new URL('../web/src/ui/hoja-medico.js', import.meta.url), 'utf8');
  const prohibido = /hipertens|elevad|\bnormal|óptim|descompens|media de|promedio|--ok|--aviso|--alerta|texto-aviso/i;
  check(!prohibido.test(pantalla.replace(/^\/\/.*$/gm, '')) && !prohibido.test(css) && !prohibido.test(pdf.replace(/^\/\/.*$/gm, '')) && !prohibido.test(uno), 'ni en la pantalla, ni en los estilos, ni en el PDF hay «normal», medias ni colores de bien o mal');
  check(!/sistolica\s*[<>]|diastolica\s*[<>]|\.v\s*[<>]/.test(pantalla + pdf), 'y ninguna cuenta mira si una cifra pasa de otra');
  check(uno.includes('20/12/2026, 08:10: 128/79; pulso 61; ese día entrené: Torso A; en casa') && uno.includes('- Glucosa: 92 mg/dL (rango del laboratorio: 74-106)') && uno.includes('- CK: 340 U/L') && uno.includes('Nombre: Ana') && uno.includes('- Silla: 14 veces (01/12/2026)') && uno.endsWith(T.PIE_HOJA), 'la hoja lleva lo suyo: tensión, analíticas, entreno y pruebas');
  check(T.hojaMedico({ hoy: H }) === null && T.textoHoja(null) === '' && !/Entreno/.test(T.textoHoja(T.hojaMedico({ ...datos((x) => x), sesiones: null }))), 'sin nada no hay hoja; a quien solo lleva nutrición, sin entreno');
  const muchas = Array.from({ length: 55 }, (_, i) => ({ id: i, fecha: sumarDias(H, -i), sistolica: 120, diastolica: 80 }));
  check(T.hojaMedico({ hoy: H, tomas: muchas }).bloques[0].filas.length === 40 && /15 más/.test(T.textoHoja(T.hojaMedico({ hoy: H, tomas: muchas }))), 'con muchas tomas, las 40 últimas, y lo dice');
  const an = [{ id: 'a', fecha: '2026-12-10', valores: [{ n: 'Ferritina', v: '40', u: 'ng/mL' }] }, { id: 'b', fecha: '2026-06-10', valores: [{ n: 'FERRITINA', v: '22', u: 'ng/mL' }] }];
  check(T.conAnterior(an[0], an)[0].antes.v === '22 ng/mL' && T.conAnterior(an[1], an)[0].antes === null, 'al lado de cada valor, el de la vez anterior (sin decir si sube o baja)');
}

console.log('\nEl PDF');
{
  const jpg = new Uint8Array([255, 216, 255, 217]);
  const p = pdfDeImagenes([{ jpeg: jpg, w: 10, h: 14 }, { jpeg: jpg, w: 10, h: 14 }]), t = Buffer.from(p).toString('latin1');
  const xref = Number(/startxref\n(\d+)/.exec(t)[1]);
  check(t.startsWith('%PDF-1.4') && t.trimEnd().endsWith('%%EOF') && t.slice(xref, xref + 4) === 'xref' && /\/Count 2/.test(t) && (t.match(/\/DCTDecode/g) || []).length === 2, 'dos páginas en A4, con su índice bien puesto');
  const sitios = [...t.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  check(sitios.length === 9 && sitios.every((n, i) => t.slice(n).startsWith(`${i + 1} 0 obj`)), 'y cada pieza, donde dice el índice');
}

console.log('\nLa base');
const db = await crearPglite(), b = crearBackendPglite(db), api = crearApi(b);
const su = async (sql, p = []) => { await db.exec('reset role;'); return (await db.query(sql, p)).rows; };
const CLAVE = 'clave-de-prueba', hoy = hoyISO();
await b.auth.registrar('coach160@test.com', CLAVE, 'Pelayo');
await su("update perfiles set rol = 'coach' where id = (select id from auth.users where email = 'coach160@test.com')");
await b.auth.entrar('coach160@test.com', CLAVE);
const ana = await api.crearAtleta({ nombre: 'Ana Prueba' }), beto = await api.crearAtleta({ nombre: 'Beto Prueba' });
for (const [quien, a] of [['ana', ana], ['beto', beto]]) {
  await b.auth.registrar(`${quien}160@test.com`, CLAVE, quien);
  await su(`update atletas set perfil_id = (select id from auth.users where email = $2), estado = 'activo' where id = $1`, [a.id, `${quien}160@test.com`]);
}
const como = (q) => b.auth.entrar(`${q}160@test.com`, CLAVE);
{
  await como('ana');
  check((await A.hay160(b)) === true && (await A.leerApuntes(b, ana.id)).permiso === null, 'la base ya la tiene y, de entrada, nadie tiene permiso dado');
  const toma = T.tomaLimpia({ fecha: hoy, hora: '08:00', sistolica: '128', diastolica: '79', pulso: '61' }, hoy).fila;
  check(!!(await falla(() => A.guardarApunte(b, ana.id, 'toma', toma))), 'sin su permiso no se guarda nada');
  await A.darPermiso(b, ana.id, false);
  await A.guardarApunte(b, ana.id, 'toma', toma);
  await A.guardarApunte(b, ana.id, 'analitica', T.analiticaLimpia({ fecha: hoy, valores: [{ n: 'Glucosa', v: '92', u: 'mg/dL' }] }, hoy).fila);
  let d = await A.leerApuntes(b, ana.id);
  check(d.permiso.version === T.VERSION_PERMISO && d.permiso.ve_coach === false && d.tomas.length === 1 && d.tomas[0].sistolica === 128 && T.horaTxt(d.tomas[0]) === '08:00' && d.analiticas[0].valores[0].v === '92', 'con él, sí; y su coach, de entrada, no lo ve');
  await A.guardarApunte(b, ana.id, 'toma', { ...toma, sistolica: 126 }, d.tomas[0].id);
  check((await A.leerApuntes(b, ana.id)).tomas[0].sistolica === 126, 'se puede corregir');
  check(!!(await falla(() => A.guardarApunte(b, ana.id, 'toma', { ...toma, sistolica: 60, diastolica: 90 }))) && !!(await falla(() => A.guardarApunte(b, ana.id, 'analitica', { fecha: hoy, valores: [], nota: null }))) && !!(await falla(() => A.guardarApunte(b, ana.id, 'analitica', { fecha: hoy, valores: { n: 1 }, nota: null }))), 'la base tampoco deja pasar lo imposible');
  await como('coach');
  check((await A.leerApuntes(b, ana.id)).permiso === null && !(await b.select('tension_tomas', {})).length && !(await b.select('analiticas', {})).length, 'el coach no ve nada');
  check(!!(await falla(() => A.darPermiso(b, ana.id, true))) && !!(await falla(() => A.guardarApunte(b, ana.id, 'toma', toma))), 'ni puede darse permiso ni apuntar por ella');
  await A.ensenarAlCoach(b, ana.id, true).catch(() => null);
  await como('ana');
  check((await A.leerApuntes(b, ana.id)).permiso.ve_coach === false, 'ni encenderlo él');
  await A.ensenarAlCoach(b, ana.id, true);
  await como('coach');
  d = await A.leerApuntes(b, ana.id);
  check(d.permiso?.ve_coach === true && d.tomas.length === 1 && d.analiticas.length === 1, 'cuando ella lo enciende, lo ve');
  await A.borrarApunte(b, ana.id, 'toma', d.tomas[0].id).catch(() => null);
  await A.retirarPermiso(b, ana.id).catch(() => null);
  await como('beto');
  check((await A.leerApuntes(b, ana.id)).permiso === null && !(await b.select('tension_tomas', {})).length && !!(await falla(() => A.guardarApunte(b, ana.id, 'toma', toma))), 'otro atleta, nada, ni leer ni escribir');
  await como('ana');
  d = await A.leerApuntes(b, ana.id);
  check(d.tomas.length === 1 && d.analiticas.length === 1, 'y el coach no ha podido borrar nada');
  const suyo = await api.exportar(ana.id);
  check((suyo.tension_tomas?.length === 1 && suyo.analiticas?.length === 1 && suyo.apuntes_permiso?.length === 1), 'va en «Descargar mis datos»');
  await su("update atletas set estado = 'baja' where id = $1", [ana.id]);
  await como('ana');
  check(/baja/.test((await falla(() => A.guardarApunte(b, ana.id, 'toma', toma)))?.message || '') && (await A.leerApuntes(b, ana.id)).tomas.length === 1, 'de baja, lo ve, pero no apunta');
  await A.retirarPermiso(b, ana.id);
  check((await su('select (select count(*) from tension_tomas)::int t, (select count(*) from analiticas)::int a, (select count(*) from apuntes_permiso)::int p'))[0].t === 0, 'al retirar el permiso se borra todo, también de baja');
  const pr = (await su(`select has_table_privilege('anon', 'public.tension_tomas', 'select') a, has_table_privilege('anon', 'public.analiticas', 'select') c, has_function_privilege('anon', 'public.tension_puede(uuid)', 'execute') d, has_function_privilege('anon', 'public.tension_160()', 'execute') e`))[0];
  check(!pr.a && !pr.c && !pr.d && !pr.e, 'sin sesión, nada');
  await su("update atletas set estado = 'activo' where id = $1", [ana.id]);
  await como('ana'); await A.darPermiso(b, ana.id, false); await A.guardarApunte(b, ana.id, 'toma', toma);
  await db.exec('reset role;');
  await db.exec('delete from public.fbe_migraciones where numero > 160');
  await db.exec(readFileSync(new URL('../supabase/migraciones/160_tension_y_analiticas.sql', import.meta.url), 'utf8'));
  check((await su('select count(*)::int n from tension_tomas'))[0].n === 1, 'repetir la migración no borra nada');
  await su('delete from atletas where id = $1', [ana.id]);
  check((await su('select count(*)::int n from tension_tomas'))[0].n === 0 && (await su('select count(*)::int n from apuntes_permiso'))[0].n === 0, 'al borrar a la atleta, se va con ella');
}

console.log('\nLa demo y la política');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  {
    const m = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
    await m.auth.entrar('ana@fbe.demo', 'demo');
    const yo = (await m.select('atletas', {}))[0], toma = T.tomaLimpia({ fecha: hoy, sistolica: '128', diastolica: '79' }, hoy).fila;
    check((await A.hay160(m)) && !!(await falla(() => A.guardarApunte(m, yo.id, 'toma', toma))), 'la demo, igual: sin permiso, nada');
    await A.darPermiso(m, yo.id, false); await A.guardarApunte(m, yo.id, 'toma', toma);
    check((await A.sesionesDesde(m, yo.id, sumarDias(hoy, -60))).every((s) => s.fecha && s.nombre != null) && (await A.sesionesDesde(m, yo.id, sumarDias(hoy, -60))).length > 3, 'con sus sesiones hechas');
    await m.auth.entrar('pelayo@fbe.demo', 'demo');
    check((await A.leerApuntes(m, yo.id)).permiso === null, 'el coach no lo ve hasta que ella lo enciende');
    await m.auth.entrar('ana@fbe.demo', 'demo'); await A.ensenarAlCoach(m, yo.id, true); await m.auth.entrar('pelayo@fbe.demo', 'demo');
    check((await A.leerApuntes(m, yo.id)).tomas.length === 1, 'y entonces sí');
    await m.auth.entrar('ana@fbe.demo', 'demo'); await A.retirarPermiso(m, yo.id);
    check(!(await m.select('tension_tomas', {})).length, 'y al retirarlo se borra');
  }
  const sec = PRIVACIDAD.find(([t]) => t === 'Tu tensión y tus analíticas');
  check(!!sec && /consentimiento explícito solo para esto/.test(sec[1]) && /no lo interpreta/.test(sec[1]) && /solo si lo enciendes/.test(sec[1]) && VERSION_LEGAL === '2026-12.91' && VERSION_LEGAL_SIN_160 === '2026-12.88', 'la política lo cuenta (2026-12.89; sin la 160, la 2026-12.88)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
