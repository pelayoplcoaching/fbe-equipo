// (mensajes con la app oficial, 20/12/2026) Lo puro de la tanda de mensajes: el mosaico de fotos, los mensajes con efecto,
// «Recuérdamelo», el resumen de lo que no has leído, «Volver» tras saltar, los tramos de la lista del coach y los toques.
// Uso: node test/mensajes-app.test.mjs
import { readFileSync } from 'node:fs';
import * as L from '../web/src/logica/chat-mas.js';
import { PATRONES } from '../web/src/ui/hapticos.js';
import { RICOS } from '../web/src/ui/hapticos-nativo.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const src = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');

console.log('\nEl mosaico de fotos (B32)');
const t0 = Date.parse('2026-12-20T10:00:00Z');
const foto = (id, autor, s, extra = {}) => ({ id, autor, creado_en: new Date(t0 + s * 1000).toISOString(), archivo: { tipo: 'adjunto', mime: 'image/jpeg' }, foto: true, ...extra });
const texto = (id, autor, s) => ({ id, autor, creado_en: new Date(t0 + s * 1000).toISOString(), texto: 'hola' });
const esFoto = (c) => !!c.foto;
let g = L.gruposMosaico([foto('a', 'atleta', 0), foto('b', 'atleta', 20), foto('c', 'atleta', 40), texto('d', 'coach', 60)], esFoto);
check(g.length === 2 && g[0].tipo === 'mosaico' && g[0].cs.map((c) => c.id).join() === 'a,b,c' && g[1].tipo === 'uno', 'tres fotos seguidas del mismo, en un mosaico; el texto, aparte');
g = L.gruposMosaico([foto('a', 'atleta', 0), foto('b', 'coach', 10)], esFoto);
check(g.every((x) => x.tipo === 'uno'), 'de dos personas distintas, no se juntan');
g = L.gruposMosaico([foto('a', 'atleta', 0), foto('b', 'atleta', 400)], esFoto);
check(g.every((x) => x.tipo === 'uno'), 'con más de 3 minutos entre una y otra, tampoco');
g = L.gruposMosaico([foto('a', 'atleta', 0), foto('b', 'atleta', 10, { responde_a: 'x' }), foto('c', 'atleta', 20)], esFoto);
check(g.every((x) => x.tipo === 'uno'), 'una foto que responde a otro mensaje corta el mosaico');
g = L.gruposMosaico([foto('a', 'atleta', 0), foto('b', 'atleta', 10), foto('c', 'atleta', 20)], esFoto, new Set(['b']));
check(g[0].tipo === 'uno' && g[1].tipo === 'mosaico' && g[1].cs[0].id === 'b', 'el separador «sin leer» corta (y empieza otro)');
g = L.gruposMosaico([foto('a', 'atleta', 0, { pendiente: true }), foto('b', 'atleta', 10, { pendiente: true })], esFoto);
check(g.every((x) => x.tipo === 'uno'), 'lo que aún se está enviando, suelto');
check(L.gruposMosaico([], esFoto).length === 0 && L.gruposMosaico([texto('a', 'coach', 0)], esFoto)[0].c.id === 'a', 'vacío y un solo texto');

console.log('\nLos mensajes con efecto (B29)');
check(L.efectoDe({ texto: '¡Enhorabuena por el récord!' }) === 'confeti' && L.efectoDe({ texto: 'Felicidades 🎉' }) === 'confeti' && L.efectoDe({ texto: '🥳' }) === 'confeti', '«enhorabuena», «felicidades», 🎉 y 🥳');
check(L.efectoDe({ texto: 'Hoy toca pierna' }) === null && L.efectoDe({ texto: 'Felicidades', eliminado_en: 'x' }) === null && L.efectoDe({ texto: '🎉', programado: true }) === null && L.efectoDe(null) === null, 'lo demás, lo eliminado y lo programado, sin efecto');

console.log('\n«Recuérdamelo» (F31)');
const h10 = L.horasRecordar(new Date(2026, 11, 20, 10, 15));
check(h10.map((x) => x.k).join() === 'hora,tarde,manana' && h10[1].en.getHours() === 18 && h10[2].en.getDate() === 21 && h10[2].en.getHours() === 9, 'por la mañana: en 1 hora, esta tarde a las 18:00 y mañana a las 9:00');
const h18 = L.horasRecordar(new Date(2026, 11, 20, 18, 5));
check(h18.map((x) => x.k).join() === 'hora,noche,manana' && h18[1].en.getHours() === 21, 'a las 18:05: esta noche a las 21:00');
check(L.horasRecordar(new Date(2026, 11, 20, 22, 0)).map((x) => x.k).join() === 'hora,manana', 'a las 22:00: en 1 hora y mañana');
check(L.horasRecordar(new Date(2026, 11, 31, 22, 0))[1].en.getFullYear() === 2027, 'el 31 de diciembre, «mañana» es el año que viene');
check(L.textoRecordar({ texto: 'Mañana te paso la rutina nueva' }) === 'Recuerda: Mañana te paso la rutina nueva' && L.textoRecordar({ archivo: {} }) === 'Recuerda: un archivo del chat'
  && L.textoRecordar({ texto: 'x'.repeat(200) }).length <= 'Recuerda: '.length + 90, 'lo que dice el recordatorio (corto)');
let lista = [];
for (let i = 0; i < 60; i++) lista = L.ponerRecordatorio(lista, { id: `m${i}`, en: 1000 + i });
check(lista.length === L.MAX_RECORDAR && lista[0].id === 'm0', 'como mucho 50, los más próximos');
lista = L.ponerRecordatorio([{ id: 'a', en: 5 }], { id: 'a', en: 9 });
check(lista.length === 1 && lista[0].en === 9, 'el mismo mensaje otra vez: se cambia la hora');
check(L.vencidos([{ id: 'a', en: 5 }, { id: 'b', en: 50 }], 10).map((x) => x.id).join() === 'a' && L.pendientes([{ id: 'a', en: 5 }, { id: 'b', en: 50 }], 10).map((x) => x.id).join() === 'b', 'los que han llegado y los que no');
const ids = new Set(Array.from({ length: 500 }, (_, i) => L.idAviso(`id-${i}`)));
check(ids.size === 500 && [...ids].every((n) => Number.isInteger(n) && n >= 20000 && n < 2 ** 31), 'el número de cada aviso del móvil: entero, distinto y por encima de los de la app');

console.log('\nEl resumen de lo que no has leído (F30)');
const sl = (t, s = 0) => ({ autor: 'atleta', texto: t, creado_en: new Date(t0 + s * 1000).toISOString() });
check(!L.ofrecerResumenChat([sl('a'), sl('b'), sl('c'), sl('d')]) && L.ofrecerResumenChat([sl('a'), sl('b'), sl('c'), sl('d'), sl('e')]), 'desde 5 mensajes con texto');
check(!L.ofrecerResumenChat([sl('a'), sl('b'), sl('c'), sl('d'), sl('📷 Foto')]), 'los de solo una foto no cuentan');
const tx = L.textoChatSinLeer([sl('Me duele la rodilla izquierda', 2), sl('Hice 3 series de 8', 1)], 'Ana');
check(tx === 'Ana: Hice 3 series de 8\nAna: Me duele la rodilla izquierda', 'el texto que ve el modelo: en orden y con su nombre');
const r = L.leerResumenChat('idea: Hizo 3 series de 8\nidea: Hizo 5 series de 10\npide: que le cambies la rodilla\nidea: Le duele la rodilla', tx);
check(r && r.ideas.length === 2 && !r.ideas.some((x) => x.includes('5 series')) && r.pide === 'que le cambies la rodilla', 'una frase con cifras que no están en sus mensajes, fuera');
check(L.leerResumenChat('pide: nada', tx) === null && L.leerResumenChat('idea: Algo\npide: no pide nada', tx).pide === null, 'sin ideas, nada; «no pide nada», sin «Te pide»');
check(/no añadas cifras/.test(L.INSTRUCCIONES_CHAT) && /no des consejos ni diagnósticos/.test(L.INSTRUCCIONES_CHAT), 'las instrucciones: solo lo escrito, sin consejos ni cifras');

console.log('\n«Volver a donde estabas» (B48)');
check(L.saltoLargo(5000, 1000, 800) && !L.saltoLargo(1000, 1300, 800) && !L.saltoLargo(NaN, 10, 800), 'solo tras un salto de más de una pantalla');

console.log('\nLos tramos de la lista del coach (B74)');
{
  const { tramoConversacion } = L;
  const hoy = new Date(2026, 11, 20, 12);
  const f = (d) => ({ sinLeer: 0, estado: {}, ultimo: { creado_en: new Date(2026, 11, d, 9).toISOString() } });
  check(tramoConversacion({ ...f(20), estado: { fijada_en: 'x' } }, hoy) === 'Fijadas' && tramoConversacion({ ...f(20), sinLeer: 2 }, hoy) === 'Sin leer'
    && tramoConversacion(f(20), hoy) === 'Hoy' && tramoConversacion(f(19), hoy) === 'Ayer' && tramoConversacion(f(15), hoy) === 'Esta semana' && tramoConversacion(f(2), hoy) === 'Antes', 'fijadas, sin leer, hoy, ayer, esta semana y antes');
}

console.log('\nLos toques del chat (B57-B59, B66)');
const nombres = ['chat-enviar', 'chat-llega', 'chat-reaccion', 'chat-borrar', 'chat-tic', 'chat-fin-nota'];
check(nombres.every((n) => PATRONES[n] != null && Array.isArray(RICOS[n]) && RICOS[n].every((e) => e.t >= 0 && e.i > 0 && e.i <= 1 && e.s >= 0 && e.s <= 1)), 'cada uno con su patrón (y el del motor de vibración del iPhone)');
const chat = src('ui/Chat.jsx');
check(/vibrar\('chat-enviar'/.test(chat) && /vibrar\('chat-llega'/.test(chat) && /vibrar\('chat-reaccion'/.test(chat) && /vibrar\('chat-borrar'/.test(chat), 'el chat los usa al enviar, al llegar, al reaccionar y al borrar');
check(/vibrar\('chat-tic'\)/.test(src('ui/chat/NotaVoz.jsx')) && /tocar\('chat-fin-nota'/.test(src('ui/chat/NotaVoz.jsx')) && !/navigator\.vibrate\?\.\(ms\)/.test(src('ui/chat/NotaVoz.jsx')), 'la nota de voz: tic en los diez últimos segundos y un toque al acabar de escucharla (con la vibración de la casa)');

console.log('\nEn la pantalla');
check(/gruposMosaico\(g\.items/.test(chat) && /chat-escribe-burbuja/.test(chat) && /chat-volver/.test(chat) && /ResumenSinLeer/.test(chat) && /Recuérdamelo/.test(chat), 'el chat: mosaico, «escribiendo» abajo, «Volver», el resumen y «Recuérdamelo»');
check(/localNotificationActionPerformed/.test(src('datos/avisos-app.js')) && /fbe-ir-mensaje/.test(src('datos/avisos-app.js')), 'el aviso de «Recuérdamelo» (y uno con su mensaje) lleva a ese mensaje');
const css = src('mensajes-a.css');
check(!/[^\x00-\x7f]/.test(css) && !/#[0-9a-f]{3,6}\b/i.test(css), 'los estilos nuevos: solo ASCII y colores por tokens');
const anims = css.match(/animation:[^;]+/g) || [];
check(anims.filter((a) => /infinite/.test(a)).length <= 2 && /msj-respira 1\.2s ease-in-out infinite/.test(css) && /msj-aro 1\.4s ease-in-out infinite/.test(css), 'lo único que se repite es «escribiendo…» (solo mientras escribe)');

console.log('La llave del móvil (escribir desde Siri o «Compartir»)');
{
  const almacen = new Map();
  globalThis.localStorage = { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) };
  let puesta = null, quitada = 0;
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp: { ponerLlave: async (x) => { puesta = x; return { ok: true }; }, quitarLlave: async () => { quitada++; } } } };
  const { renovarLlave } = await import('../web/src/ui/app-extra.js');
  let pedidas = 0;
  const api = { llaveMovil: async (a) => { pedidas++; return { llave: `m.x.${a}.-.1.f`, dias: 30, url: 'https://x.supabase.co/functions/v1/animar-aviso' }; } };
  const t0 = Date.parse('2026-12-21T10:00:00Z');
  check(await renovarLlave({ api, atleta: 'a1', ahora: t0 }) === true && puesta?.llave === 'm.x.a1.-.1.f' && puesta.dias === 30 && /animar-aviso$/.test(puesta.url), 'con la app nueva, pide la llave con tu sesión y la guarda en el móvil');
  check(await renovarLlave({ api, atleta: 'a1', ahora: t0 + 3 * 864e5 }) === false && pedidas === 1, 'no la vuelve a pedir en la misma semana');
  check(await renovarLlave({ api, atleta: 'a1', ahora: t0 + 8 * 864e5 }) === true && pedidas === 2, 'a la semana, la renueva (dura 30 días)');
  const { olvidarWidgetsApp } = await import('../web/src/ui/nativo.js');
  olvidarWidgetsApp();
  await new Promise((r) => setTimeout(r, 20));
  check(quitada === 1 && !almacen.has('fbe-llave-movil'), 'al salir de la cuenta, la llave se quita del móvil');
  globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp: {} } };
  almacen.clear();
  check(await renovarLlave({ api, atleta: 'a1', ahora: t0 }) === false && pedidas === 2, 'con una app anterior (sin dónde guardarla), ni se pide');
  globalThis.Capacitor = undefined;
  check(await renovarLlave({ api, atleta: 'a1', ahora: t0 }) === false, 'en el navegador, nada');
  const { crearApi } = await import('../web/src/datos/api.js');
  const cuerpos = [];
  const apiR = crearApi({ modo: 'supabase', funcion: async (n, c) => { cuerpos.push([n, c]); return { llave: 'm.p.a.-.9.f', dias: 30, url: 'https://x/functions/v1/animar-aviso' }; } });
  const r = await apiR.llaveMovil('a1');
  check(r?.llave === 'm.p.a.-.9.f' && cuerpos[0][0] === 'animar-aviso' && cuerpos[0][1].accion === 'llave' && cuerpos[0][1].atleta === 'a1', 'la pide a «animar-aviso» con la conversación');
  const apiMal = crearApi({ modo: 'supabase', funcion: async () => ({ error: 'No autorizado' }) });
  check(await apiMal.llaveMovil() === null && await crearApi({ modo: 'demo' }).llaveMovil() === null, 'sin llave válida (o sin funciones, en la demo), null');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
