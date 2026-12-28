// (27/12/2026, las seis mejoras de FBE Esencial, 5) El plan para dos y el regalo: el QR de la tarjeta, lo que lleva su enlace, lo que
// se dice en cada momento, la demo (que hace lo mismo que la 158) y lo que ve Pelayo en la ficha.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { codigoQR, trazoQR } from '../web/src/logica/qr.js';
import { enlaceTarjeta, leerTarjeta, mensajeRegalo, textoMeses, fechaConAnio, TEXTOS_TARJETA } from '../web/src/logica/regalo.js';
import { avisoDos, avisoRegalo, mensajeDos, resultadoCodigo, ultimoDia, TEXTOS_DOS, TEXTOS_REGALO } from '../web/src/logica/dos-esencial.js';
import { RPC_DOS, rpcDos, masMeses } from '../web/src/datos/demo-dos.js';
import { finDeRegalo, textoRegalo, leerRegalo } from '../web/src/datos/baja-esencial.js';
import { APAGADO } from '../web/src/logica/esencial-respuestas.js';
import { sumarDias, lunesDe } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('El QR de la tarjeta');
{
  const huella = (t) => { const m = codigoQR(t); return `${m.length}:${createHash('sha256').update(m.map((f) => f.map(Number).join('')).join('')).digest('hex').slice(0, 16)}`; };
  // (27/12/2026) estos dos se leyeron con un lector de verdad (OpenCV), y uno de cada versión de la 1 a la 10
  check(huella('hola') === '21:13b14a70ebd14eb2', 'el más pequeño, igual que el que se leyó');
  check(huella('https://atletas.fuerzabasadaenevidencia.com/?codigo=FBE-ABCDE-23456&plan=esencial') === '37:12f1d14dca339508', 'el de un enlace de la app, igual que el que se leyó');
  const m = codigoQR('hola');
  check(m.length === 21 && m.every((f) => f.length === 21) && trazoQR(m).startsWith('M0 0h1v1h-1z'), 'cuadrado, y se dibuja con un solo trazo');
  let largo = false; try { codigoQR('x'.repeat(214)); } catch { largo = true; }
  check(codigoQR('x'.repeat(213)).length === 57 && largo, 'hasta 213 letras; más, lo dice');
}

console.log('\nLa tarjeta y el correo del regalo');
{
  const r = { codigo: 'FBE-ABCDE-23456', meses: 3, para: 'Papá', de: 'Ana López', caduca: '2027-12-27' };
  const e = enlaceTarjeta('https://a.test/?x=1', r), u = new URL(e);
  check(u.pathname === '/regalo.html' && !u.search && u.hash.includes('FBE-ABCDE-23456'), 'el enlace de la tarjeta: todo va detrás de la almohadilla, que no sale del navegador');
  const l = leerTarjeta(u.hash);
  check(l.codigo === r.codigo && l.meses === 3 && l.para === 'Papá' && l.de === 'Ana' && l.hasta === '2027-12-27', 'y se lee igual (de quien lo regala, solo el nombre de pila)');
  check(leerTarjeta('#codigo=FBE-ABCDE-23456&meses=5') === null && leerTarjeta('#codigo=<script>&meses=3') === null && leerTarjeta('') === null, 'sin un código con su forma o con otros meses, nada');
  check(TEXTOS_TARJETA.titulo({}) === 'Un regalo para ti' && TEXTOS_TARJETA.de({}) === '' && TEXTOS_TARJETA.que({ meses: 12 }) === 'Un año de FBE Esencial', 'sin nombres también vale');
  const c = mensajeRegalo({ codigo: r.codigo, meses: 12, nombre: null, para: null, caduca: null }, 'https://a.test/');
  check(c.parrafos[0] === 'Hola. Gracias por regalar FBE Esencial: un año.' && c.parrafos.some((x) => x.startsWith('Para usarlo') && x.includes('El año cuenta desde ese lunes')), 'el correo, sin nombres y con el año');
  check(textoMeses(3) === '3 meses' && fechaConAnio('2027-03-01') === '1 de marzo de 2027', 'los meses y la fecha con su año');
  const pag = leer('web/regalo/regalo.html'), js = leer('web/regalo/pagina.js');
  check(/default-src 'none'/.test(pag) && /noindex/.test(pag) && /no-referrer/.test(pag) && !/innerHTML/.test(js), 'la página de la tarjeta no carga nada de fuera, no sale en buscadores y escribe solo texto');
  check(/web\/regalo\/regalo\.html/.test(leer('scripts/build.mjs')), 'y se publica con la app');
}

console.log('\nQué se dice en cada momento');
{
  check(avisoDos(null) === null && avisoDos({ soy: 'titular', estado: 'sin' }) === 'invitar' && avisoDos({ soy: 'titular', estado: 'invitada' }) === 'esperando' && avisoDos({ soy: 'titular', estado: 'caducada' }) === 'caducada'
    && avisoDos({ soy: 'titular', estado: 'dentro' }) === null && avisoDos({ soy: 'segunda', estado: 'dentro' }) === null, 'el plan para dos avisa hasta que la otra persona está dentro');
  const r = { meses: 3, inicio: '2027-01-04', hasta: '2027-04-04', de: 'Ana', acabado: false };
  check(avisoRegalo(r, '2027-01-01') === 'empieza' && avisoRegalo(r, '2027-01-10') === 'empieza' && avisoRegalo(r, '2027-01-11') === null && avisoRegalo(r, '2027-03-13') === null && avisoRegalo(r, '2027-03-14') === 'acaba'
    && avisoRegalo({ ...r, acabado: true }, '2027-04-05') === 'acabado' && avisoRegalo(null, '2027-01-01') === null, 'el regalo: al empezar, tres semanas antes de acabar y al acabar');
  check(ultimoDia(r) === '2027-04-03' && TEXTOS_REGALO.dura(r) === '3 meses de FBE Esencial, hasta el 3 de abril de 2027. No se renueva y no se te cobra nada.', 'el último día es el de antes de que acabe');
  const m = mensajeDos({ nombre: 'Marta Ruiz', codigo: 'FBE-ABCDE-23456', caduca: '2027-01-18', inicio: '2027-01-11' }, 'https://a.test/');
  check(m.startsWith('Hola, Marta.') && m.includes('https://a.test/?codigo=FBE-ABCDE-23456&plan=esencial') && m.includes('hasta el lunes 18 de enero') && m.includes('Empiezas el lunes 11 de enero'), 'el mensaje para la otra persona: su enlace, hasta cuándo vale y cuándo empieza');
  check(resultadoCodigo({ ok: true, que: 'dos', otra: true }).ojo.includes('dos veces') && resultadoCodigo({ ok: true, que: 'dos', otra: false }).ojo === null && /3 de abril de 2027/.test(resultadoCodigo({ ok: true, que: 'regalo', hasta: '2027-04-04' }).texto)
    && resultadoCodigo({ ok: false, error: 'seguimiento' }).ok === false && /no vale/.test(resultadoCodigo(null).texto), 'al usar un código: qué ha pasado y, si sigue pagando lo suyo, que lo sepa');
  const todo = JSON.stringify([Object.values(TEXTOS_DOS), Object.values(TEXTOS_REGALO)].flat().map((x) => (typeof x === 'function' ? x({ ...r, otra: 'Marta Ruiz', caduca: '2027-01-18', estado: 'dentro' }) : x)));
  check(!/\u2014|undefined|null|NaN/.test(todo) && !/€/.test(todo), 'ninguna frase sale a medias, ni con precios (se compra en la web)');
  check(!APAGADO.has('dos_regalo'), 'encendido (Pelayo, 27/12/2026)');
}

console.log('\nLa demo hace lo mismo que la base');
{
  const hoy = '2027-01-06', db = { atletas: [], stripe_suscripciones: [], regalos: [], invitaciones: [], rachas: [], rachas_miembros: [], apple_suscripciones: [] };
  let n = 0; const uuid = () => `abcdef${++n}xyzw234`;
  const tabla = (t) => (db[t] ||= []);
  const insertar = (t, f) => { const x = { id: uuid(), ...f }; tabla(t).push(x); return x; };
  const yo = (id) => ({ tabla, insertar, borrar: (t, i) => { db[t] = tabla(t).filter((x) => x.id !== i); }, persistirYa() {}, yo: id, uid: `u-${id}`, uuid, hoy, sumar: sumarDias, lunesDe });
  db.atletas.push({ id: 'a', perfil_id: 'u-a', nombre: 'Ana López', estado: 'activo', modalidad: 'por_su_cuenta', nutricion: false }, { id: 'b', perfil_id: 'u-b', nombre: 'Beto', estado: 'baja', modalidad: 'por_su_cuenta' });
  db.stripe_suscripciones.push({ id: 's', atleta_id: 'a', plan: 'dos', estado: 'activa', segunda_id: null });
  check(RPC_DOS.length === 6 && rpcDos('esencial_dos', {}, yo('a')).estado === 'sin' && rpcDos('esencial_dos', {}, yo('b')) === null, 'quien paga ve que falta la otra persona; los demás, nada');
  const i = rpcDos('esencial_dos_invitar', { p_nombre: ' Beto ' }, yo('a'));
  check(/^FBE-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(i.codigo) && i.inicio === '2027-01-11' && i.caduca === '2027-01-20' && rpcDos('esencial_dos', {}, yo('a')).estado === 'invitada', 'invita: código, lunes y hasta cuándo vale');
  check(rpcDos('esencial_usar_codigo', { p_codigo: i.codigo }, yo('a')).error === 'propio' && rpcDos('esencial_usar_codigo', { p_codigo: i.codigo, p_mirar: true }, yo('b')).ok && db.stripe_suscripciones[0].segunda_id !== 'b', 'su propio código, no; y mirar si vale no lo usa');
  const u = rpcDos('esencial_usar_codigo', { p_codigo: i.codigo }, yo('b'));
  check(u.ok && u.que === 'dos' && db.atletas.length === 2 && db.atletas[1].estado === 'activo', 'quien ya tenía cuenta se une con la suya, y la ficha vacía desaparece');
  check(rpcDos('esencial_dos', {}, yo('b')).otra === 'Ana' && db.rachas_miembros.length === 2, 'con las dos dentro, su racha');
  check(rpcDos('esencial_dos_separar', {}, yo('b')) === true && db.atletas[1].estado === 'baja' && rpcDos('esencial_dos', {}, yo('a')).estado === 'sin', 'y se puede separar');
  db.atletas.push({ id: 'v', perfil_id: null, nombre: 'Regalo', estado: 'invitado', modalidad: 'por_su_cuenta' });
  db.regalos.push({ id: 'r', atleta_id: 'v', meses: 3, comprador_nombre: 'Ana López' });
  db.invitaciones.push({ atleta_id: 'v', codigo: 'FBE-RRRRR-22222', caduca_en: '2099-01-01T00:00:00Z' });
  const g = rpcDos('esencial_usar_codigo', { p_codigo: 'fbe rrrrr 22222' }, yo('b'));
  check(g.que === 'regalo' && g.hasta === '2027-04-11' && rpcDos('mi_regalo', {}, yo('b')).de === 'Ana', 'un regalo en la cuenta que ya tenía: desde el lunes, y de quién es');
  db.regalos[0].hasta = hoy;
  check(rpcDos('mi_regalo', {}, yo('b')).acabado === true && db.atletas.find((x) => x.id === 'b').estado === 'baja', 'al acabar, de baja');
  check(masMeses('2027-11-30', 3) === '2028-02-29' && masMeses('2027-01-04', 12) === '2028-01-04', 'los meses, como los cuenta la base (el 30 de noviembre más tres, el último de febrero)');
}

console.log('\nEn la app de iPhone, sin «Tengo un código» (norma 3.1.1 de Apple)');
{
  const dosUi = (await import('node:fs')).readFileSync(new URL('../web/src/ui/atleta/EsencialDos.jsx', import.meta.url), 'utf8');
  check(/const conCodigo = plataformaApp\(\) !== 'ios';/.test(dosUi) && /\{conCodigo && <FilaIos icono="candado" titulo="Tengo un código"/.test(dosUi) && (dosUi.match(/titulo="Tengo un código"/g) || []).length === 1, 'la fila del código, en el navegador y en Android');
}

console.log('\nEn la ficha, lo ve Pelayo');
{
  const g = [{ canjeado_en: 'x', hasta: '2027-04-05', acabado_en: null, devuelto_en: null }];
  check(finDeRegalo(g, [], [], '2027-01-10') === '2027-04-04' && finDeRegalo(g, [{ estado: 'activa', baja_al_final: false }], [], '2027-01-10') === null && finDeRegalo(g, [{ estado: 'activa', baja_al_final: true }], [], '2027-01-10') === '2027-04-04'
    && finDeRegalo([{ ...g[0], canjeado_en: null }], [], [], '2027-01-10') === null, 'de regalo hasta su último día, si no tiene otra cosa que siga');
  check(textoRegalo('2027-04-04', '2027-01-10') === 'De regalo hasta el 4 de abril', 'la frase');
  check(await leerRegalo({ select: async () => { throw Object.assign(new Error("Could not find the table 'public.regalos'"), { code: 'PGRST205' }); } }, { id: 'a', modalidad: 'por_su_cuenta' }) === null, 'sin la 158, nada');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
