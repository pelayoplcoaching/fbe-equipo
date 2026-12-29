// El cuestionario del bloque nuevo (logica/bloque-nuevo.js y datos/api-bloque-nuevo.js): cuándo sale, qué se guarda y qué ejercicios enseña.
import { BLOQUE, claveBloque, claveEjercicios, PASOS, MUSCULOS, MAX_POR_MUSCULO, limpiar, falta, estado, empezado, deLoQueSabe, paraGuardarMarcas, leerMarcas, porMusculo, PRIMEROS, cuentaMarcas, textoMarcas, puedeHacer } from '../web/src/logica/bloque-nuevo.js';
import { ordenMusculos, primeraSinMarcar, losQueQuiere, resumenDe, diasYMinutos } from '../web/src/logica/bloque-nuevo.js';
import { leerBloqueNuevo, guardarBloqueNuevo, guardarMarcas, loQueHaceAhora } from '../web/src/datos/api-bloque-nuevo.js';
import { readFileSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  \u2713', m); } else { fallos++; console.log('  \u2717', m); } };
const dia = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();

console.log('Las fechas');
check(dia(BLOQUE.inicio) === 1 && dia(BLOQUE.abre) === 1 && dia(BLOQUE.cambia) === 4, 'empieza un lunes; el cuestionario sale el lunes de antes y se puede cambiar hasta el jueves');
{ const fin = new Date(`${BLOQUE.inicio}T12:00:00Z`); fin.setUTCDate(fin.getUTCDate() + BLOQUE.semanas * 7 - 1); check(fin.toISOString().slice(0, 10) === '2027-04-25', `dieciséis semanas: acaba el ${fin.toISOString().slice(0, 10)}`); }
check(estado(null, '2026-12-27') === null && estado(null, BLOQUE.abre) === 'pendiente' && estado(null, BLOQUE.cierra) === 'pendiente' && estado(null, '2027-01-03') === null, 'sin contestar, sale del lunes 28 al sábado 2');
{ const e = { enviado: '2026-12-28T10:00:00Z' }; check(estado(e, '2026-12-28') === 'enviado' && estado(e, BLOQUE.cambia) === 'enviado' && estado(e, '2027-01-01') === null, 'enviado, se puede cambiar hasta el jueves 31 y luego desaparece'); }
check(empezado({ paso: 2 }) && !empezado({ paso: 0 }) && !empezado({ paso: 5, enviado: 'x' }) && !empezado(null), '«Seguir», solo a quien lo dejó a medias');

console.log('\nLo que se guarda');
const CLAVE = /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/;   // (la regla de la base, migración 123)
check([claveBloque(), ...MUSCULOS.map(([g]) => claveEjercicios(g))].every((k) => CLAVE.test(k)), 'las claves valen para la base');
const lleno = limpiar({ dias: 4, cuales: ['V', 'L', 'Z'], minutos: 60, objetivos: ['musculo', 'nada', 'fuerza'], detalle: 'á'.repeat(2000), fecha_que: 'ñ'.repeat(500), fecha: '2027-03-01', priorizar: ['gluteo', 'espalda', 'biceps'], quitar: ['gluteo', 'gemelo'], lugar: 'casa', material: ['mancuernas', 'cohete'], volumen: 'mas', deporte: 'ñ'.repeat(900), viajes: 'ñ'.repeat(900), mas: 'ñ'.repeat(2000), paso: 99, enviado: '2026-12-28T10:00:00.000Z' });
check(lleno.cuales.join() === 'L,V' && lleno.objetivos.join() === 'musculo,fuerza' && lleno.priorizar.join() === 'gluteo,espalda' && lleno.quitar.join() === 'gemelo' && lleno.material.join() === 'mancuernas' && lleno.paso === PASOS.length - 1, 'solo lo que vale: dos prioridades como mucho, y lo que prioriza no se quita');
check(Buffer.byteLength(JSON.stringify(lleno)) <= 4000, `con todos los textos al máximo cabe en la base (${Buffer.byteLength(JSON.stringify(lleno))} de 4000 bytes)`);
check(limpiar({}).priorizar === null && limpiar({ priorizar: [] }).priorizar.length === 0 && limpiar({}).material === null, 'sin contestar no es lo mismo que «ninguno»');
const ids = Array.from({ length: 120 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
const muchas = paraGuardarMarcas(Object.fromEntries(ids.map((i) => [i, 'q'])), ids);
check(muchas.q.length === MAX_POR_MUSCULO && Buffer.byteLength(JSON.stringify(muchas)) <= 4000, `y las marcas de un músculo, también (${Buffer.byteLength(JSON.stringify(muchas))} bytes con ${MAX_POR_MUSCULO})`);
check(paraGuardarMarcas({ x: 'q' }, ['a']) === null, 'sin marcas en ese músculo, no se guarda nada');

console.log('\nLo que se pide y lo que no');
check(!!falta('dias', limpiar({})) && !falta('dias', limpiar({ dias: 3, minutos: 60 })) && !!falta('dias', limpiar({ dias: 4, minutos: 60, cuales: ['L', 'X'] })), 'días y minutos; y si marca los días, que le salgan las cuentas');
check(!!falta('musculos', limpiar({})) && !falta('musculos', limpiar({ priorizar: [] })), '«Ninguno en especial» es una respuesta');
check(!falta('lugar', limpiar({ lugar: 'gimnasio' })) && !!falta('lugar', limpiar({ lugar: 'casa' })) && !falta('lugar', limpiar({ lugar: 'casa', material: [] })), 'el material, solo a quien no va a un gimnasio completo');
check(falta('ejercicios', limpiar({})) === null, 'los ejercicios no obligan a nada');
{ const d = deLoQueSabe({ dias_semana: 7, minutos_sesion: 60, objetivos: ['fuerza'], lugar: 'gimnasio', inicial: { dias: ['L', 'X'], meta_que: 'Boda', meta_fecha: '2026-06-01' } }, { dias: 4 });
  check(d.dias === 4 && d.minutos === 60 && d.objetivos[0] === 'fuerza' && d.lugar === 'gimnasio' && d.fecha === null && d.priorizar === null, 'sale relleno con lo que ya se sabe (sus días de ahora mandan; una fecha pasada, no)'); }

console.log('\nLos ejercicios de cada músculo');
const BIB = ['biblioteca-generica', 'biblioteca-ampliacion'].flatMap((f) => JSON.parse(readFileSync(new URL(`../web/src/datos/${f}.json`, import.meta.url)))).map((e, i) => ({ ...e, id: `e${i}` }));
const com = BIB.slice(0, 148).map((e) => e.nombre), id = (n) => BIB.find((e) => e.nombre === n).id;
{ const suyos = new Set([id('Remo gironda'), id('Floor press con mancuernas')]); const g = porMusculo(BIB, { suyos, d: { lugar: 'gimnasio' }, comunes: com });
  const esp = g.find((x) => x.grupo === 'espalda'), pec = g.find((x) => x.grupo === 'pectoral');
  check(g.length === 10 && esp.primeros[0].nombre === 'Remo gironda' && pec.primeros[0].nombre === 'Floor press con mancuernas', 'los diez músculos, y primero lo que ya hace');
  check(pec.primeros[1].nombre === 'Press banca' && pec.primeros.length === PRIMEROS && pec.primeros.length + pec.resto.length === BIB.filter((e) => e.grupos_musculares?.[0] === 'pectoral').length, 'después los de siempre; diez a la vista y el resto, en «Ver más»');
  check(g.every((x) => x.primeros.concat(x.resto).every((e) => e.grupos_musculares[0] === x.grupo)), 'cada uno, en su músculo'); }
{ const d = limpiar({ lugar: 'casa', material: ['mancuernas'] }); const g = porMusculo(BIB, { d, comunes: com, marcas: { [id('Press banca')]: 'n' } }).find((x) => x.grupo === 'pectoral');
  check(g.primeros.every((e) => puedeHacer(e, d) || e.nombre === 'Press banca') && g.primeros.some((e) => e.nombre === 'Press banca'), 'en casa, los que puede hacer con lo que tiene (y lo que ya marcó no se esconde)');
  check(textoMarcas(cuentaMarcas(g.primeros, { [id('Press banca')]: 'n', [g.primeros[0].id]: 'q' })) === '1 que quieres, 1 que no', '«1 que quieres, 1 que no»'); }

console.log('\nContra la base');
{ const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js'); const { semillaDemo } = await import('../web/src/datos/semilla-demo.js'); const { hoyISO } = await import('../web/src/logica/fechas.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(hoyISO()), persistir: false });
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const ana = (await b.select('atletas', {}))[0], ahora = await loQueHaceAhora(b, ana.id, hoyISO());
  check(ahora.dias >= 2 && ahora.suyos.size >= 5, `lo que hace ahora: ${ahora.dias} días y ${ahora.suyos.size} ejercicios`);
  check((await leerBloqueNuevo(b, ana.id)).datos === null, 'antes de empezar, nada');
  const [uno, dos] = [...ahora.suyos];
  await guardarMarcas(b, ana.id, 'espalda', { [uno]: 'q', [dos]: 's' }, [uno, dos]); await guardarBloqueNuevo(b, ana.id, { dias: 4, minutos: 60, paso: 2 });
  const x = await leerBloqueNuevo(b, ana.id);
  check(x.datos.dias === 4 && x.datos.paso === 2 && x.marcas[uno] === 'q' && x.marcas[dos] === 's', 'se guarda por pasos y se vuelve a leer');
  await guardarMarcas(b, ana.id, 'espalda', {}, [uno, dos]); check(!Object.keys((await leerBloqueNuevo(b, ana.id)).marcas).length, 'quitar las marcas también se guarda');
  await b.auth.salir?.(); await b.auth.entrar('pelayo@fbe.demo', 'demo').catch(() => b.auth.entrar('coach@fbe.demo', 'demo'));
  check((await leerBloqueNuevo(b, ana.id)).datos?.dias === 4, 'el coach lo lee');
  await b.auth.salir?.(); await b.auth.entrar('carlos@fbe.demo', 'demo');
  check((await leerBloqueNuevo(b, ana.id)).datos === null, 'y otro atleta, no'); }
console.log('\nEl cuestionario por dentro (24/12/2026)');
{ const e = (id) => ({ id, nombre: id }), gs = [{ grupo: 'pectoral', primeros: [e('banca'), e('fondos')], resto: [e('raro')] }, { grupo: 'espalda', primeros: [e('remo')], resto: [] }, { grupo: 'gluteo', primeros: [e('hip')], resto: [] }];
  check(ordenMusculos(gs, { priorizar: ['gluteo'], quitar: ['pectoral'] }).map((g) => g.grupo).join() === 'gluteo,espalda,pectoral' && ordenMusculos(gs, null).map((g) => g.grupo).join() === 'pectoral,espalda,gluteo', 'los ejercicios se preguntan por sus músculos prioritarios primero, y los que menos quiere, al final');
  check(primeraSinMarcar(gs[0], { banca: 'q' }) === 1 && primeraSinMarcar(gs[1], { remo: 'n' }) === -1, 'cada músculo sigue por la primera carta sin contestar');
  check(losQueQuiere(gs, { remo: 'q', banca: 'n', raro: 'q', otro: 'q' }).map((x) => x.id).join() === 'remo,raro', 'los que quiere, en el orden en que los marca');
  const d = limpiar({ dias: 3, minutos: 75, cuales: ['L', 'X', 'V'], objetivos: ['fuerza', 'musculo'], priorizar: ['espalda'], quitar: ['gemelo'], lugar: 'casa', material: ['mancuernas', 'gomas'], volumen: 'bien' });
  const r = Object.fromEntries(resumenDe(d, { marcas: { remo: 'q', banca: 'n' }, grupos: gs, molestias: 1 }).map((x) => [x.paso, x.lineas.join(' | ')]));
  check(Object.keys(r).join() === PASOS.map(([k]) => k).join() && r.dias === '3 días, 75 minutos | lunes, miércoles y viernes' && r.objetivo === 'Ganar fuerza y ganar músculo' && r.musculos === 'Prioridad: espalda | Menos trabajo: gemelo', `«Así lo recibe tu coach», una línea por paso [${r.dias}]`);
  check(r.lugar === 'En casa | Mancuernas y gomas' && r.ejercicios === '1 que quieres, 1 que no' && r.mas === 'El volumen, bien | Una molestia', 'con el sitio, el material, los ejercicios y cómo viene');
  const v = resumenDe(limpiar({ priorizar: [], lugar: 'gimnasio' })); check(v[2].lineas.join() === 'Ninguno en especial' && v[4].lineas.join() === 'Los elige tu coach' && diasYMinutos({}) === '', 'lo que no marca también se dice, sin huecos raros'); }

console.log('En la política: Claude, para preparar el bloque y las recetas (frase aprobada por Pelayo el 29/12/2026 a las 17:44)');
{ const { PRIVACIDAD, VERSION_LEGAL } = await import('../web/src/legal.js'), PN = await import('../web/src/logica/privacidad-novedades.js');
  const frase = 'Para preparar tu bloque y tus recetas, tu coach puede apoyarse en Claude, una herramienta de inteligencia artificial de Anthropic. Recibe tus respuestas del cuestionario, tus entrenos y tu plato favorito, nunca tus datos de salud.';
  check(VERSION_LEGAL === '2026-12.91' && PRIVACIDAD.find(([t]) => t === 'Quién más los ve')[1].endsWith(frase), 'en «Quién más los ve», tal cual');
  const nov = PN.novedadesDesde('2026-12.90', '2026-12.91');
  check(nov.length === 1 && nov[0][2] === frase && frase.length <= 260, 'y en el aviso corto, la misma, una vez'); }

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
