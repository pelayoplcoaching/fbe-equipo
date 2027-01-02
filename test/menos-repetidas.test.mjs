// (2/1/2027) Menos lecturas repetidas. Visto en los registros de la base (24 h, la app del iPhone): unas 1.000 consultas
// al día se pedían dos veces. Cuatro causas, cada una con su arreglo:
//  1. preguntar cuánto puede durar una nota de voz (al abrir el chat) contaba como «se ha escrito algo»;
//  2. repetirle a la base, al abrir la app, el mismo token de avisos de siempre, también;
//  3. al marcar como leídos los mensajes de un chat, el aviso de ese mismo cambio hacía pedir la conversación otra vez;
//  4. la insignia de mensajes del coach se pedía una vez por cada aviso de una ráfaga.
// Sin navegador.   node test/menos-repetidas.test.mjs
import { readFileSync } from 'node:fs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { apuntarLeidos, ecoDeLeido, ECO_LEIDO_MS } from '../web/src/logica/chat.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');

console.log('Lo que no cambia nada no cuenta como «se ha escrito algo»');
{
  const b = crearBackendMemoria({ semilla: () => semillaDemo() });
  await b.iniciar();
  // (se cuentan las consultas y las llamadas que llegan a la base)
  const pedidas = [];
  const select = b.select.bind(b), rpc = b.rpc.bind(b);
  b.select = (t, f) => { pedidas.push(`s:${t}`); return select(t, f); };
  b.rpc = (n, a) => { pedidas.push(`r:${n}`); if (/^registrar_(iphone|android)_push$/.test(n)) return Promise.resolve(true); return rpc(n, a); };
  const api = crearApi(b);
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const atleta = await api.miAtleta();
  const ev = [];
  globalThis.window = { dispatchEvent: (e) => { ev.push(e.type); return true; }, addEventListener() {}, removeEventListener() {} };
  globalThis.Event ||= class { constructor(t) { this.type = t; } };
  globalThis.CustomEvent ||= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
  const avisos = async (fn) => { ev.length = 0; await fn(); await new Promise((r) => setTimeout(r, 15)); return ev.filter((x) => x === 'fbe-escritura' || x === 'fbe-cambio'); };
  const TOKEN = 'a'.repeat(64), OTRO = 'b'.repeat(64);

  const voz = await avisos(async () => { api._vozLim = null; await api.vozLimite(); });
  check(voz.length === 0 && pedidas.includes('r:voz_limite_seg'), 'preguntar cuánto puede durar una nota de voz: no avisa de que «se ha escrito algo»');

  const mismo = await avisos(() => api.registrarIphone(TOKEN, TOKEN, true));
  check(mismo.length === 0 && pedidas.filter((x) => x === 'r:registrar_iphone_push').length === 1, 'al abrir la app, repetir el mismo token de avisos del iPhone: tampoco (y llega a la base)');
  const mismoAndroid = await avisos(() => api.registrarAndroid(TOKEN, TOKEN, true));
  check(mismoAndroid.length === 0 && pedidas.includes('r:registrar_android_push'), 'y el de Android, igual');
  const dosVeces = pedidas.filter((x) => x === 'r:registrar_iphone_push').length;
  await api.registrarIphone(TOKEN, TOKEN, true); await api.registrarIphone(TOKEN, TOKEN, true);
  check(pedidas.filter((x) => x === 'r:registrar_iphone_push').length === dosVeces + 2, 'cada puesta al día llega a la base (no se comparte como una consulta)');

  const nuevo = await avisos(() => api.registrarIphone(OTRO, TOKEN, true));
  const activar = await avisos(() => api.registrarIphone(TOKEN, TOKEN));
  const primero = await avisos(() => api.registrarIphone(TOKEN, null, true));
  check(nuevo.includes('fbe-escritura') && activar.includes('fbe-escritura') && primero.includes('fbe-escritura'), 'un token nuevo, el primero de este móvil o activar los avisos a mano sí cuentan: las pantallas se ponen al día');

  // lo que importa: la ráfaga de consultas de abrir Hoy ya no se parte en dos
  const tareas = () => pedidas.filter((x) => x === 's:tareas').length;
  let antes = tareas();
  await api.tareas(atleta.id);
  await api.registrarIphone(TOKEN, TOKEN, true);
  api._vozLim = null; await api.vozLimite();
  await api.tareas(atleta.id);
  check(tareas() === antes + 1, 'la misma consulta, antes y después de esas dos llamadas: se pide una sola vez');
  await api.tareas(atleta.id);
  antes = tareas();
  await api.registrarIphone(OTRO, TOKEN, true);
  await api.tareas(atleta.id);
  check(tareas() === antes + 1, 'y con una escritura de verdad por medio, se vuelve a pedir (como siempre)');
  delete globalThis.window;
}

console.log('\nEl eco de «leído» no vuelve a pedir la conversación');
{
  const m = new Map();
  const T = 1000000;
  apuntarLeidos(m, ['a', 'b', 'c'], T);
  const local = { id: 'a', texto: 'Hola', editado_en: null, eliminado_en: null, leido_en: null };
  check(ecoDeLeido(m, { id: 'a', texto: 'Hola', editado_en: null, eliminado_en: null, leido_en: '2027-01-02T10:00:00Z' }, local, T + 300) === true, 'el aviso de que «a» está leído, recién marcado desde aquí: es eco');
  check(ecoDeLeido(m, { id: 'a', texto: 'Hola', leido_en: '2027-01-02T10:00:00Z' }, local, T + 900) === false, 'un segundo aviso del mismo mensaje ya no lo es (se recarga)');
  check(ecoDeLeido(m, { id: 'b', texto: 'Hola, corregido', editado_en: '2027-01-02T10:00:01Z', leido_en: '2027-01-02T10:00:00Z' }, { id: 'b', texto: 'Hola', editado_en: null }, T + 300) === false, 'si el mensaje ha cambiado en algo más (lo han editado): no es eco');
  check(ecoDeLeido(m, { id: 'b', texto: 'Hola', eliminado_en: '2027-01-02T10:00:01Z', leido_en: '2027-01-02T10:00:00Z' }, { id: 'b', texto: 'Hola', eliminado_en: null }, T + 300) === false, 'ni si lo han eliminado');
  check(ecoDeLeido(m, { id: 'z', texto: 'Nuevo', leido_en: null }, null, T + 300) === false && ecoDeLeido(m, { id: 'z', leido_en: '2027-01-02T10:00:00Z' }, null, T + 300) === false && ecoDeLeido(m, null, null, T) === false,
    'un mensaje nuevo, o uno que no se marcó desde aquí: no es eco');
  check(ecoDeLeido(m, { id: 'c', texto: 'x', leido_en: null }, { id: 'c', texto: 'x' }, T + 300) === false, 'un aviso del mismo mensaje que no lo trae como leído: no es eco');
  check(ecoDeLeido(m, { id: 'c', texto: 'x', leido_en: '2027-01-02T10:00:00Z' }, { id: 'c', texto: 'x' }, T + ECO_LEIDO_MS + 1) === false, 'pasado un minuto ya no se espera el eco');
  const chat = leer('ui/Chat.jsx');
  check(/if \(f && ecoDeLeido\(leidosAqui\.current, f, /.test(chat) && /apuntarLeidos\(leidosAqui\.current, ids\)/.test(chat) && /!leidosAqui\.current\.has\(c\.id\)/.test(chat) && /for \(const id of ids\) leidosAqui\.current\.delete\(id\)/.test(chat),
    'el chat apunta los que marca, no los marca dos veces, y si marcar falla los olvida para volver a intentarlo');
  check(/window\.addEventListener\('fbe-notificacion', pronto\)/.test(chat), 'una notificación sigue recargando el chat, como siempre');
}

console.log('\nLa insignia de mensajes del coach, una vez por ráfaga');
{
  const coach = leer('ui/coach/CoachApp.jsx');
  check(/const al = \(\) => \{ clearTimeout\(t\); t = setTimeout\(\(\) => sinLeer\.recargar\(true\), 250\); \};/.test(coach) && !/const al = \(\) => sinLeer\.recargar\(true\);/.test(coach), 'los avisos seguidos se juntan en una sola consulta (un cuarto de segundo)');
}

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
