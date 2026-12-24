// (24/12/2026) Cada ejercicio, unido al sitio donde entrena (logica/alli.js), y los ajustes de cada máquina (logica/ajustes-maquina.js)
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { cargarListaImagenes, imagenEjercicio } from '../web/src/logica/imagenes.js';
import { pideAlli, pideEnCasa, faltaEn, avisoSitio, porSitio } from '../web/src/logica/alli.js';
import { pideAlGimnasio, avisoAlli, esPocoComun, EQUIPO } from '../web/src/logica/gimnasios.js';
import { adaptarSesion, materialNecesario } from '../web/src/logica/material.js';
import { TIPOS_MAQUINA } from '../web/src/logica/maquinas.js';
import { puedeHacer } from '../web/src/logica/bloque-nuevo.js';
import { CAMPOS_AJUSTE, MAX_SITIOS, ajusteEn, camposDe, claveAjustes, conAjuste, datosAjuste, enOtrosSitios, limpiarAjuste, sitioDe, textoAjuste } from '../web/src/logica/ajustes-maquina.js';
let ok = 0, mal = 0; const check = (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
await cargarListaImagenes(); const L = json('web/src/datos/material-ejercicios.json'), E = [...json('web/src/datos/biblioteca-generica.json'), ...json('web/src/datos/biblioteca-ampliacion.json')];
const e = (n) => { const x = E.find((y) => y.nombre === n); if (!x) throw new Error(`No está «${n}»`); return x; }, pide = (n) => pideAlli(e(n), L).map((o) => [...o].sort().join('+')).sort().join('|');
const TODO = EQUIPO.map(([k]) => k), gim = (...no) => ({ tipo: 'gimnasio', hay: TODO.filter((k) => !no.includes(k)) });

console.log('\nQué pide cada ejercicio a un gimnasio');
check(pide('Pendulum squat') === 'pendulo' && pide('Hack squat') === 'hack' && pide('Leg curl sentado') === 'curl_sentado' && pide('Abducciones en máquina') === 'abductora' && pide('Press inclinado en máquina') === 'press', 'cada máquina, su casilla');
check(pide('Rack pull con barra') === 'rack' && pide('Press inclinado con barra') === '' && pide('Press banca') === '' && pide('Curl martillo con mancuernas') === '', 'una barra en alto pide un rack; en un banco de press, no');
check(pide('Gemelo en prensa unilateral') === 'gemelo|prensa' && pide('Buenos días en multipower/safety bar') === 'multipower|rack+safety', 'con varias maneras, vale una');
check(pide('Remo en T') === '' && pide('Leg curl de pie en máquina/polea baja') === '' && pide('Viking press') === '' && pide('Tibial en máquina') === '', 'si no se sabe, o se puede hacer sin ella, no pide nada');
const claves = new Set(TODO); check(E.every((x) => pideAlli(x, L).every((o) => o.length && o.every((k) => claves.has(k)))) && E.every((x) => pideAlli(x, null).join() === pideAlGimnasio(x.nombre).join()), `en los ${E.length}, solo casillas de «Tu gimnasio»; y sin la lista, por su nombre`);

console.log('\nLo que le falta allí');
check(faltaEn(e('Pendulum squat'), L, gim('pendulo')) === 'péndulo' && faltaEn(e('Gemelo en prensa unilateral'), L, gim('gemelo')) === '' && faltaEn(e('Gemelo en prensa unilateral'), L, gim('gemelo', 'prensa')) === 'prensa o máquina de gemelo', 'dice qué, y solo si no hay otra manera');
check(faltaEn(e('Pendulum squat'), L, { tipo: 'gimnasio', hay: null }) === '' && faltaEn(e('Pendulum squat'), L, null) === '', 'sin haber marcado qué hay, nada');
check(avisoSitio(e('Pendulum squat'), L, gim('pendulo')) === 'En tu gimnasio no hay péndulo' && avisoSitio(e('Pendulum squat'), L, gim('pendulo'), { coach: true }) === 'En su gimnasio no ha marcado péndulo', 'al atleta y al coach, cada uno con lo suyo');
const casa = { tipo: 'casa', material: ['mancuernas', 'gomas', 'banco'] };
check(avisoSitio(e('Face pull'), L, casa) === 'En casa no tienes poleas' && avisoSitio(e('Press banca'), L, casa) === 'En casa no tienes barra y discos' && avisoSitio(e('Curl martillo con mancuernas'), L, { ...casa, tipo: 'viaje' }) === '' && avisoSitio(e('Hack squat'), L, { ...casa, tipo: 'viaje' }) === 'De viaje no tienes máquinas', 'en casa y de viaje, con su material');
const xs = ['Pendulum squat', 'Hack squat', 'Belt squat', 'Prensa (miscelánea)'].map(e), o = porSitio(xs, L, gim('pendulo', 'belt'));
check(o.map((x) => x.x.nombre).join() === 'Hack squat,Prensa (miscelánea),Pendulum squat,Belt squat' && o.map((x) => !!x.falta).join() === 'false,false,true,true' && porSitio(xs, L, null).map((x) => x.x.nombre).join() === xs.map((x) => x.nombre).join(), 'primero los que puede hacer, sin cambiar el orden entre ellos; sin sitio, como estaban');
const porId = { a: { ...e('Pendulum squat'), id: 'a' }, b: { ...e('Hack squat'), id: 'b' } }, base = { ...e('Belt squat'), alternativas: ['a', 'b'] }, g = { nombre: 'X', hay: TODO.filter((k) => !['belt', 'pendulo'].includes(k)) };
check(avisoAlli(base, porId, g, (x) => pideAlli(x, L)) === 'En su gimnasio no ha marcado belt squat. Allí sí puede: Hack squat.' && avisoAlli(base, porId, g) === avisoAlli(base, porId, g, (x) => pideAlli(x, L)), 'el aviso del editor, el de siempre');

console.log('\n«¿Dónde entrenas hoy?»');
const nuevos = E.filter((x) => materialNecesario(x.nombre) == null).map((x) => x.nombre); check(nuevos.length >= 5 && E.filter((x) => pideEnCasa(x, L) == null).length === 0, `sabe el material de los ${nuevos.length} que no lo dicen en su nombre`);
check(E.filter((x) => materialNecesario(x.nombre)).every((x) => JSON.stringify(pideEnCasa(x, L)) === JSON.stringify(materialNecesario(x.nombre))), 'y de los demás, lo mismo que antes');
check(JSON.stringify(materialNecesario('Leg swing en polea baja')) === '[["poleas"]]' && JSON.stringify(materialNecesario('Swing con kettlebell')) === '[["kettlebells"]]', 'un «leg swing» no es con kettlebell');
const ses = [{ id: 1, ejercicio: e('Hiperextensiones en banco horizontal'), alternativas: [{ ...e('Superman'), activo: true }] }];
check(!adaptarSesion(ses, casa.material).cambios[1] && adaptarSesion(ses, casa.material, { pide: (x) => pideEnCasa(x, L) }).cambios[1]?.nombre === 'Superman', 'así cambia también los que antes dejaba sin saber');

console.log('\nLas máquinas poco comunes');
const DIEZ = TIPOS_MAQUINA.filter(([k]) => ['zancada', 'press_declinado', 'viking', 'encogimientos', 'pesomuerto', 'tibial', 'torso', 'cuello', 'antebrazo', 'jammer'].includes(k)).map(([, , , , i]) => i[0]);
const raros = E.filter((x) => esPocoComun(x.nombre)); check(raros.length === 10 && new Set(DIEZ).size === 10 && DIEZ.every((k) => L[k] === 'M') && raros.map(imagenEjercicio).sort().join() === [...DIEZ].sort().join(), `son diez: ${raros.map((x) => x.nombre).join(', ')}`);
check(raros.every((x) => !puedeHacer(x, { lugar: 'gimnasio' })) && puedeHacer(e('Hack squat'), { lugar: 'gimnasio' }), 'el bloque de enero no los estrena por su cuenta');
check(raros.every((x) => materialNecesario(x.nombre)?.flat().includes('maquinas')), 'y en casa se sabe que piden máquina');

console.log('\nLos ajustes: qué se apunta');
const c = (n) => camposDe(e(n), L).join();
check(c('Prensa (miscelánea)') === 'respaldo,tope,pies' && c('Leg extensions') === 'asiento,respaldo,rodillo,tope' && c('Press plano en máquina') === 'asiento,respaldo,tope,agarre' && c('Remo con apoyo en el pecho en máquina') === 'asiento,apoyo,agarre', 'en cada máquina, lo suyo');
check(c('Face pull') === 'altura,agarre' && c('Press banca') === 'barra,agarre' && c('Press inclinado con mancuernas') === 'banco' && c('Sentadilla barra alta') === 'barra,topes', 'en la polea, el banco y el rack, también');
check(c('Flexiones') === '' && c('Curl martillo con mancuernas') === '' && camposDe({ nombre: 'Un ejercicio cualquiera' }, L).length === 0, 'donde no hay nada que ajustar, nada');
const deM = E.filter((x) => L[imagenEjercicio(x)].split(';')[0].split('|').includes('M')); check(deM.length >= 56 && deM.every((x) => camposDe(x, L).length >= 2), `ninguna máquina sin los suyos [${deM.length}]`);
check(E.every((x) => camposDe(x, L).length <= 5), 'cinco casillas como mucho');

console.log('\nLos ajustes: dónde se guardan');
const A = sitioDe('gimnasio', { id: 'basicfit-oviedo', nombre: 'Basic-Fit Oviedo' }), M = sitioDe('gimnasio', { id: null, nombre: 'Gym Ñu', ciudad: 'Lisboa' }), S = sitioDe('gimnasio', null);
check(A.clave === 'basicfit-oviedo' && M.clave === 'mano:gym nu|lisboa' && S.clave === 'gimnasio' && sitioDe('casa', { nombre: 'x' }).clave === 'casa', 'por gimnasio (también el escrito a mano), en casa y de viaje');
let v = conAjuste(null, S, { asiento: ' 4 ', respaldo: '' }); check(textoAjuste(ajusteEn(v, S)) === 'asiento 4' && ajusteEn(v, A).asiento === '4' && ajusteEn(v, sitioDe('casa')) === null, 'lo de antes de decir cuál es su gimnasio vale en el suyo, no en casa');
v = conAjuste(v, A, { asiento: '5', respaldo: '2', otro: 'cojín detrás' }); check(textoAjuste(ajusteEn(v, A)) === 'asiento 5, respaldo 2, cojín detrás' && !v.gimnasio && JSON.stringify(datosAjuste(ajusteEn(v, A))) === '[["Asiento","5"],["Respaldo","2"]]', 'y al cambiarlo pasa a ser de este');
v = conAjuste(v, M, { asiento: '7' }); check(ajusteEn(v, M).asiento === '7' && ajusteEn(v, A).asiento === '5' && enOtrosSitios(v, M).map((x) => `${x.nombre}: ${x.texto}`).join() === 'En Basic-Fit Oviedo: asiento 5, respaldo 2, cojín detrás', 'en otro gimnasio, otros; y recuerda los demás');
check(ajusteEn(conAjuste(v, M, {}), M) === null && conAjuste(conAjuste(v, M, {}), A, {}) === null, 'vacío, se quita');
check(limpiarAjuste({ asiento: 'x'.repeat(50), otro: 'ñ'.repeat(500), raro: 1 }).asiento.length === 14 && !('raro' in limpiarAjuste({ asiento: 1, raro: 1 })) && limpiarAjuste({ otro: '  ' }) === null, 'solo lo suyo y corto');
let lleno = null; for (let i = 0; i < 20; i++) lleno = conAjuste(lleno, { clave: `g${i}`.padEnd(41, 'x'), nombre: 'ñ'.repeat(80) }, Object.fromEntries([...CAMPOS_AJUSTE.slice(0, 5).map(([k]) => [k, 'ñ'.repeat(14)]), ['otro', 'ñ'.repeat(80)]]));
const bytes = Buffer.byteLength(JSON.stringify(lleno)); check(Object.keys(lleno).length === MAX_SITIOS && lleno['g19'.padEnd(41, 'x')], `seis sitios como mucho, los últimos [${bytes} bytes con todo al máximo]`);
check(bytes < 4000 && /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(claveAjustes('ad44831b-0bec-46e5-a503-f77e1ef2ed9a')), 'cabe en la base (4.000) y su clave vale');

console.log('\nSin cobertura');
{
  // (empaquetado, porque lee listas en JSON)
  const salida = join(mkdtempSync(join(tmpdir(), 'fbe-aj-')), 'a.mjs'); await esbuild.build({ entryPoints: [new URL('../web/src/datos/api-ajustes.js', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'silent' });
  const { alliDe, apuntarAjustes, guardarAjustes } = await import(salida), { crearCola } = await import('../web/src/datos/cola.js'), { crearCopia } = await import('../web/src/datos/copia.js');
  const caja = new Map(); globalThis.localStorage = { getItem: (k) => caja.get(k) ?? null, setItem: (k, x) => caja.set(k, x), removeItem: (k) => caja.delete(k) };
  const filas = new Map(); let red = true; const sinRed = () => Object.assign(new Error('Sin conexión'), { sinConexion: true });
  const b = { auth: { sesion: () => ({ user: { id: 'yo' } }) }, async select(t, q) { if (!red) throw sinRed(); return [...filas.values()].filter((f) => !q?.eq || f.atleta_id === q.eq.atleta_id); }, async upsert(t, xs) { if (!red) throw sinRed(); for (const x of xs) filas.set(x.clave, x); }, async delete(t, q) { if (!red) throw sinRed(); filas.delete(q.eq.clave); } };
  const alm = new Map(), movil = crearCopia({ almacen: { leer: async (k) => alm.get(k), guardar: async (k, x) => { alm.set(k, x); }, borrar: async (k) => { alm.delete(k); } }, estaCerrada: () => false });
  const cola = crearCola({}, { mas: { ajustes: (op) => guardarAjustes(b, op.atletaId, op.datos.ejercicio_id, op.datos.sitio, op.datos.d) } }); cola.fijarAtleta('ana');
  const lee = () => alliDe(b, 'ana', { cola, movil });
  await apuntarAjustes({ backend: b, cola }, 'ana', 'e1', A, { asiento: '4' }); check(textoAjuste(ajusteEn((await lee()).ajustes.e1, A)) === 'asiento 4' && filas.has('ajustes:e1'), 'con cobertura, se guarda al momento');
  await new Promise((r) => { setTimeout(r, 20); }); red = false; await new Promise((r) => { setTimeout(r, 3100); });
  check(textoAjuste(ajusteEn((await lee()).ajustes.e1, A)) === 'asiento 4', 'sin ella, salen los que ya tenía');
  const r = await apuntarAjustes({ backend: b, cola }, 'ana', 'e2', A, { respaldo: '3' }); check(r.enCola && textoAjuste(ajusteEn((await lee()).ajustes.e2, A)) === 'respaldo 3' && !filas.has('ajustes:e2'), 'lo que apunta espera en el móvil y ya se ve');
  red = true; await cola.vaciar(); check(filas.has('ajustes:e2') && cola.pendientes() === 0, 'y al volver la cobertura, se envía');
  let otra = 0; await alliDe(b, 'otro', { cola, movil: { leer: async () => { otra += 1; return null; }, guardar: async () => { otra += 1; } } }); check(otra === 0, 'lo de otro atleta (el coach mirando) no se guarda en el móvil');
}
console.log(`\n${ok} correctas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
