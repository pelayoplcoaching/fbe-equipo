// (28/12/2026) El reloj Garmin en la app: a quién le sale, lo que se enseña, lo que se pide a la función y la página de vuelta.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { saleGarmin, filaGarmin, loQueTiene, garminDe, quienLoVe } from '../web/src/logica/garmin.js';
import { garminMio, garminEquipo, garminEntrar, garminQuitar, garminAlDia, garminAbrir } from '../web/src/datos/api-garmin.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log('  ✓', t); } else { fallos++; console.log('  ✗', t); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const falla = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

console.log('A quién le sale');
{
  check(saleGarmin('supabase') && !saleGarmin('demo', '?demo') && saleGarmin('demo', '?demo&garmin'), 'con cuentas de verdad lo dice la base; en la demo, con «&garmin»');
  const c = leer('web/src/ui/atleta/Conexiones.jsx');
  check(c.includes('entrena && garmin.datos && <FilaIos') && c.includes("perezoso(() => import('./Garmin.jsx')"), 'si la base dice que no, no hay fila; y su hoja se baja al abrirla');
  const n = (id) => ({ a: 'Ana', b: 'Bea', c: 'Carlos' })[id];
  check(/no le sale a nadie/.test(quienLoVe({ prueba: [] }, n)) && /solo le sale a Ana,/.test(quienLoVe({ prueba: ['a'] }, n)) && /Ana, Bea y Carlos,/.test(quienLoVe({ prueba: ['a', 'b', 'c'] }, n)) && /a todos/.test(quienLoVe({ para_todos: true, prueba: ['a'] }, n)), 'y a su coach se le dice en una frase');
}

console.log('Lo que se enseña');
{
  const ya = new Date().toISOString();
  check(filaGarmin(null).tono === '' && filaGarmin({ conectado: false }).detalle.includes('en el reloj'), 'sin conectar: qué es');
  check(filaGarmin({ conectado: true, estado: 'bien', ultimo: ya }).tono === 'ok' && /último envío/.test(filaGarmin({ conectado: true, estado: 'bien', ultimo: ya }).detalle), 'conectado: cuándo se mandó');
  check(filaGarmin({ conectado: true, estado: 'caducada' }).tono === 'aviso' && filaGarmin({ conectado: true, estado: 'sin_permiso' }).tono === 'aviso', 'con un problema: se avisa');
  check(loQueTiene({ enviados: 6, sin_dia: 1 }) === '5 sesiones en tu calendario de Garmin Connect. 1 sesión sin día: está en «Entrenamientos». Ponle día en tu plan y pasa al calendario.', 'las que tienen día y las que no');
  check(loQueTiene({ enviados: 2, sin_dia: 2 }).startsWith('2 sesiones sin día: están') && loQueTiene({ enviados: 1, sin_dia: 0 }) === '1 sesión en tu calendario de Garmin Connect.' && /no hay ninguna/.test(loQueTiene({ enviados: 0 })), 'en singular, en plural y sin ninguna');
  check(garminDe(null) === null && /volver a conectarlo/.test(garminDe({ estado: 'caducada' })) && /permiso/.test(garminDe({ estado: 'sin_permiso' })) && /Aún no/.test(garminDe({ estado: 'bien' })), 'para su coach, en una frase');
}

console.log('Lo que se pide');
{
  const pedido = [];
  const b = { modo: 'supabase', rpc: async (n) => { pedido.push(n); return n === 'garmin_mio' ? { conectado: false } : { prueba: [], conectados: { a: { estado: 'bien' } } }; }, funcion: async (n, c) => { pedido.push([n, c]); return c.accion === 'conectar' ? { url: 'https://connect.garmin.com/x?y=1' } : c.accion === 'al-dia' ? { estado: 'bien' } : { ok: true }; } };
  check((await garminMio(b)).conectado === false && (await garminEquipo(b)).conectados.a.estado === 'bien', 'cómo está lo suyo, y lo del equipo');
  check((await garminEntrar(b)).startsWith('https://connect.garmin.com/') && await garminAlDia(b, 'x') === 'bien' && (await garminQuitar(b)) === undefined, 'conectar, mandar ahora y desconectar');
  check(JSON.stringify(pedido.slice(2)) === '[["garmin",{"accion":"conectar"}],["garmin",{"accion":"al-dia","atleta":"x"}],["garmin",{"accion":"desconectar"}]]', 'sin nada más que lo que hace falta');
  check(await garminMio({ modo: 'supabase', rpc: async () => { throw new Error('schema cache'); } }) === null, 'sin la migración 161: no sale nada');
  let pide = null;
  await garminAbrir({ modo: 'supabase', rpc: async (n, a) => { pide = [n, a]; } }, null, true);
  check(JSON.stringify(pide) === '["garmin_abrir",{"p_atleta":null,"p_si":true}]', 'abrirlo a todos');
  check(/no se puede/.test(await falla(garminEntrar({ modo: 'supabase', funcion: async () => ({ url: 'https://otro.sitio/' }) }))), 'solo se abre la página de Garmin');
  const con = (status, error) => ({ modo: 'supabase', funcion: async () => { throw Object.assign(new Error('Edge Function returned a non-2xx status code'), { context: { status, json: async () => ({ error }) } }); } });
  check(await falla(garminQuitar(con(502, 'Garmin no contesta ahora. Prueba en un rato.'))) === 'Garmin no contesta ahora. Prueba en un rato.' && /^Ahora no se puede/.test(await falla(garminQuitar(con(500, 'Falta la configuración'))) || ''), 'si algo falla, se dice en español');
}

console.log('La página de vuelta');
{
  const h = leer('web/garmin/garmin.html');
  check(['si', 'no', 'tarde', 'otra', 'permiso', 'fallo'].every((x) => h.includes(`<section id="${x}">`)), 'dice qué ha pasado en los seis casos');
  check(!/<script/i.test(h) && h.includes("default-src 'none'") && h.includes('noindex') && h.includes('no-referrer'), 'sin guiones, sin buscadores y sin mandar de dónde viene');
  check(leer('scripts/build.mjs').includes("web/garmin/garmin.html"), 'se publica con la app');
}

console.log('En la política (los dos textos, aprobados por Pelayo el 28/12/2026 a las 15:54)');
{
  const { PRIVACIDAD } = await import('../web/src/legal.js');
  const { NOVEDADES_PRIVACIDAD } = await import('../web/src/logica/privacidad-novedades.js');
  check(PRIVACIDAD.find(([t]) => t === 'Garmin')[1] === 'Si conectas tu cuenta de Garmin, la app manda a Garmin Connect las sesiones de tu plan para que las sigas en tu reloj: las carreras (los tramos, los ritmos y los pulsos) y los entrenos de fuerza (los ejercicios, las series, las repeticiones, los kilos y los descansos). De tu cuenta de Garmin solo guardamos el permiso y el número que te identifica allí: no leemos tus actividades, tu pulso ni tu sueño. Puedes desconectarla cuando quieras: dejamos de mandarlas, quitamos las que te queden por hacer y borramos el permiso. Todo eso se guarda en nuestra base de datos (Supabase, en Frankfurt). No lo vendemos ni lo compartimos con nadie más.', 'el apartado «Garmin», tal cual');
  check(NOVEDADES_PRIVACIDAD[0][1] === 'Tu reloj Garmin' && NOVEDADES_PRIVACIDAD[0][2] === 'Si tienes un Garmin, podrás conectarlo para llevar en el reloj tus carreras y tus entrenos de fuerza. Lo iremos encendiendo poco a poco, y solo se manda tu plan si lo conectas tú.' && NOVEDADES_PRIVACIDAD[0][3] === '2026-12.90', 'y su aviso');
}

console.log('Lo confidencial, fuera');
{
  // La documentación de Garmin es confidencial y este repositorio es público: ninguna dirección suya que no sea su web de siempre
  const malos = [], ve = (d) => { for (const f of readdirSync(new URL(`../${d}/`, import.meta.url))) { const r = `${d}/${f}`; if (statSync(new URL(`../${r}`, import.meta.url)).isDirectory()) ve(r); else if (/\.(m?js|jsx|ts|sql|html|json|md)$/.test(f) && /https?:\/\/(?!connect\.garmin\.com)[a-z.-]*garmin\.com/.test(readFileSync(new URL(`../${r}`, import.meta.url), 'utf8'))) malos.push(r); } };
  for (const d of ['web/src', 'web/garmin', 'supabase', 'scripts']) ve(d);
  check(!malos.length, malos.length ? `con algo de la documentación: ${malos.join(', ')}` : 'ni en la app, ni en la base, ni en los guiones');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
