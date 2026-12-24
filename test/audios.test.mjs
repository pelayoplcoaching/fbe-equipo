// (21/12/2026) La tanda de los audios (doc del proyecto «claude/propuesta-audios.md», migración 157): notas de voz de hasta
// tres minutos, su texto y su resumen en el iPhone (A1), resumir las que no has escuchado (A3), buscar en lo transcrito (A4),
// saltar 10 segundos (A5) y responder a un momento de una nota (A8). La lógica, la base con la 157 en PGlite, la API y la demo,
// la política y las pantallas.
// Uso: node test/audios.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

// localStorage de mentira (voz-textos.js guarda ahí el texto y el resumen)
const almacen = new Map();
globalThis.localStorage = { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k), clear: () => almacen.clear() };

console.log('La lógica');
const R = await import('../web/src/logica/resumenVoz.js');
const V = await import('../web/src/logica/notasVoz.js');
const M = await import('../web/src/logica/mensajes.js');
const { MIGRACION_ULTIMA } = await import('../web/src/datos/migracion.js');
check(V.LIMITE_VOZ_SEG === 180 && V.MAX_VOZ_BYTES === 4.5 * 1048576 && V.limiteVoz(180) === 180 && V.limiteVoz(120) === 120 && V.limiteVoz(600) === 180 && V.textoLimite(180) === '3 minutos',
  'tres minutos (si la base lo dice; con la 081 sola, dos) y 4,5 MB');
check(MIGRACION_ULTIMA >= 157, 'la app pide la 157 (o una posterior)');
const larga = Array.from({ length: 31 }, (_, i) => `palabra${i}`).join(' ');
check(R.contarPalabras('  hola   qué tal ') === 3 && R.contarPalabras('') === 0 && R.contarPalabras(null) === 0 && !R.pideResumen('Voy mañana a las siete') && R.pideResumen(larga),
  'una nota corta (hasta 30 palabras) no se resume: su texto ya lo dice');
check(R.limpiarResumen('Resumen: «Le duele la rodilla al bajar.»') === 'Le duele la rodilla al bajar.' && R.limpiarResumen('  En resumen -  "Va bien"  ') === 'Va bien' && R.limpiarResumen('') === ''
  && R.limpiarResumen('a '.repeat(400)).length <= R.MAX_RESUMEN && R.limpiarResumen('a '.repeat(400)).endsWith('…'), 'lo que devuelve el modelo, limpio (sin «Resumen:», sin comillas, con tope)');
check(/no inventes nada/.test(R.INSTRUCCIONES_RESUMEN) && /no des consejos/.test(R.INSTRUCCIONES_RESUMEN) && /dolor o molestias/.test(R.INSTRUCCIONES_RESUMEN) && /tres frases cortas como mucho/.test(R.INSTRUCCIONES_VARIAS),
  'al modelo se le pide solo lo que se dice, lo importante primero (dolor, entreno, dudas, horarios) y sin consejos');
const tv = R.textoVarias([{ texto: 'Hoy  bien', seg: 45 }, { texto: '' }, { texto: 'Me duele', seg: 125 }]);
check(tv === 'Nota 1 (0:45): Hoy bien\n\nNota 3 (2:05): Me duele' && R.textoVarias([{ texto: 'x'.repeat(7000) }]) === '', 'varias juntas: «Nota 1 (0:45): …», en orden y con tope');
const nota = (id, extra = {}) => ({ id, autor: 'atleta', texto: 'Nota de voz', creado_en: `2026-12-21T10:0${id}:00Z`, archivo: { id: `a${id}`, tipo: 'audio', mime: 'audio/webm' }, ...extra });
const msgs = [nota(3), nota(1), nota(2, { escuchado_en: 'x' }), nota(4, { autor: 'coach' }), nota(5, { eliminado_en: 'x' }), nota(6, { pendiente: true }), { id: 7, autor: 'atleta', texto: 'hola', creado_en: '2026-12-21T10:07:00Z' }];
check(R.vocesSinEscuchar(msgs, 'coach').map((c) => c.id).join() === '1,3' && R.esNotaVoz(nota(1)) && !R.esNotaVoz(msgs[6]) && !R.esNotaVoz(nota(5, { eliminado_en: 'x' })),
  'las notas de la otra parte sin escuchar, de la más antigua a la más reciente (ni las tuyas, ni las eliminadas, ni las que salen)');
const busca = [{ id: 'v', texto: 'Nota de voz', archivo: { id: 'av' } }, { id: 't', texto: 'La rodilla, mejor' }, { id: 'e', texto: 'Nota de voz', eliminado_en: 'x', archivo: { id: 'ae' } }];
const enVoz = (c) => (c.archivo ? { av: 'me molesta la rodilla al bajar', ae: 'rodilla' }[c.archivo.id] : null);
check(M.coincidencias(busca, 'rodilla').join() === 't' && M.coincidencias(busca, 'rodilla', enVoz).join() === 'v,t', 'el buscador del chat encuentra lo dicho en una nota de voz ya pasada a texto (nunca en una eliminada)');

console.log('\nEl texto y el resumen, solo en este móvil');
const T = await import('../web/src/ui/chat/voz-textos.js');
check(T.claveVoz({ id: 'a1', ruta: 'x' }) === 'a1' && T.claveVoz({ ruta: 'r/audio-1.webm' }) === 'r/audio-1.webm' && T.claveVoz(null) === null, 'cada nota, por su archivo');
T.guardarTexto('a1', 'Me duele la rodilla');
T.guardarResumen('a1', 'Le duele la rodilla.');
check(T.transcripcionDe('a1') === 'Me duele la rodilla' && T.resumenDe('a1') === 'Le duele la rodilla.' && T.transcripcionDe('a2') === null && JSON.parse(almacen.get('fbe-transcripciones')).a1.f > 0,
  'se guardan juntos en «fbe-transcripciones»');
for (let i = 0; i < 305; i++) T.guardarTexto(`n${i}`, 'x');
check(Object.keys(JSON.parse(almacen.get('fbe-transcripciones'))).length === 300, 'como mucho las 300 últimas');
T.olvidarTextosVoz();
check(!almacen.has('fbe-transcripciones') && T.transcripcionDe('n304') === null, 'al cerrar sesión, fuera');
check(T.resumirSolo() === false, '«Resumir las notas de voz al abrir el chat», apagado de serie');

console.log('\nLa base con la 157 (PGlite)');
const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const ana = await usuario('ana@x.test');
await su();
const atA = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana', $1, 'activo') returning id`, [ana]))[0].id;
let n = 0;
const audio = async (quien, seg, bytes = 30000) => { await como(quien); return q(`insert into public.archivos (atleta_id, tipo, ruta, mime, bytes, duracion_seg) values ($1, 'audio', $2, 'audio/webm', $3, $4) returning id`, [atA, `${atA}/audio-2026-12-21-${++n}.webm`, bytes, seg]).then((r) => r[0].id); };
const mandar = async (quien, campos) => { await como(quien); const k = Object.keys(campos); return (await q(`insert into public.comentarios (atleta_id, autor, ${k.join(', ')}) values ($1, $2, ${k.map((_, i) => `$${i + 3}`).join(', ')}) returning id, responde_a, responde_seg`, [atA, quien === coach ? 'coach' : 'atleta', ...k.map((x) => campos[x])]))[0]; };
await como(ana);
check((await q('select public.voz_157() r'))[0].r === true && (await q('select public.voz_limite_seg() n'))[0].n === 180, 'voz_157() dice que está y voz_limite_seg() = 180');
await su();
check(Number((await q(`select file_size_limit from storage.buckets where id = 'voz'`))[0].file_size_limit) === 4718592, 'el bucket «voz» admite 4,5 MB por nota');
const a1 = await audio(ana, 181, 4718592);
check(!!a1, 'Ana registra una nota de 3:01 (los tres minutos y un margen) de 4,5 MB');
check(/archivos_audio_valido/.test(await motivo(`insert into public.archivos (atleta_id, tipo, ruta, mime, bytes, duracion_seg) values ($1, 'audio', $2, 'audio/webm', 1000, 182)`, [atA, `${atA}/audio-x-182.webm`]))
  && /archivos_audio_valido/.test(await motivo(`insert into public.archivos (atleta_id, tipo, ruta, mime, bytes, duracion_seg) values ($1, 'audio', $2, 'audio/webm', 4718593, 60)`, [atA, `${atA}/audio-x-big.webm`])),
  'de más de 3:01 o de más de 4,5 MB, no');
const v1 = await mandar(ana, { texto: 'Nota de voz', archivo_id: a1 });
const t1 = await mandar(ana, { texto: 'hola' });
const r1 = await mandar(coach, { texto: 'Sobre lo de la rodilla', responde_a: v1.id, responde_seg: 83 });
check(r1.responde_a === v1.id && r1.responde_seg === 83, 'el coach responde al minuto 1:23 de la nota de voz: se guarda el momento');
check((await mandar(coach, { texto: 'vale', responde_a: t1.id, responde_seg: 10 })).responde_seg === null, 'a un mensaje que no es una nota de voz, sin momento');
check((await mandar(coach, { texto: 'suelto', responde_seg: 10 })).responde_seg === null, 'sin cita, sin momento');
check(/comentarios_responde_seg_valido/.test(await motivo(`insert into public.comentarios (atleta_id, autor, texto, responde_a, responde_seg) values ($1, 'coach', 'x', $2, 700)`, [atA, v1.id])), 'un momento de más de 10 minutos, no');
await como(coach);
check(/no se cambia/.test(await motivo('update public.comentarios set responde_seg = 5 where id = $1', [r1.id])), 'el momento no se cambia después');
check((await motivo(`update public.comentarios set texto = 'Sobre lo de tu rodilla' where id = $1`, [r1.id])) === '' && (await q('select responde_seg from public.comentarios where id = $1', [r1.id]))[0].responde_seg === 83, 'al editar el texto, se queda');
await como(ana);
check((await q('select responde_seg from public.comentarios where id = $1', [r1.id]))[0]?.responde_seg === 83, 'Ana ve el momento');
await como(coach);
check((await q('select public.comentario_eliminar($1) r', [r1.id]))[0].r?.estado === 'eliminado', 'y el coach lo puede eliminar para todos');
await su();
check((await q(`select count(*)::int n from public.fbe_migraciones where numero = 157`))[0].n === 1, 'y queda apuntada');
check((await q(`select prosecdef from pg_proc where proname = 'comentario_responde_seg'`))[0]?.prosecdef === false, 'el disparador no salta permisos (no es security definer)');

console.log('\nLa API y la demo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  check(await api.voz157() === true && await api.vozLimite() === 180, 'la demo tiene la 157: tres minutos');
  const atl = (await api.atletas())[0];
  const nv = await api.enviarMensaje(atl.id, { archivo: new File([new Uint8Array(900)], 'n.webm', { type: 'audio/webm' }), autor: 'coach', duracion_seg: 179.6 });
  const conv0 = await api.conversacion(atl.id);
  check(conv0.find((c) => c.id === nv.id)?.archivo?.duracion_seg === 180, 'una nota de 2:59,6 se guarda como 3:00');
  let e = ''; try { await api.enviarMensaje(atl.id, { archivo: new File([new Uint8Array(4718593)], 'g.webm', { type: 'audio/webm' }), autor: 'coach', duracion_seg: 60 }); } catch (z) { e = z.message; }
  check(/4,5 MB/.test(e), 'de más de 4,5 MB, la app lo dice antes de subirla');
  const resp = await api.enviarMensaje(atl.id, { texto: 'A ese momento', autor: 'coach', respondeA: nv.id, respondeSeg: 42 });
  const txt = await api.enviarMensaje(atl.id, { texto: 'hola', autor: 'coach' });
  const resp2 = await api.enviarMensaje(atl.id, { texto: 'otra', autor: 'coach', respondeA: txt.id, respondeSeg: 42 });
  const conv = await api.conversacion(atl.id);
  check(conv.find((c) => c.id === resp.id)?.responde_seg === 42 && (conv.find((c) => c.id === resp2.id)?.responde_seg ?? null) === null, 'responder a un momento: se guarda en la nota de voz, no en un texto');
  e = ''; try { await b.update('comentarios', { responde_seg: 1 }, { eq: { id: resp.id } }); } catch (z) { e = z.message; }
  check(e !== '', 'y no se cambia después');
  check(await api.versionLegal() === '2026-12.88', 'la política de la demo (con la 157): la vigente, la 2026-12.88');
  const sin157 = crearApi({ ...b, url: 'https://sin-157.test', auth: b.auth, storage: b.storage, select: b.select.bind(b), update: b.update.bind(b), delete: b.delete.bind(b), upsert: b.upsert.bind(b), insert: b.insert.bind(b),
    rpc: async (nombre, a) => { if (nombre === 'voz_157') { const z = new Error('Could not find the function public.voz_157 without parameters in the schema cache'); z.code = 'PGRST202'; throw z; } return b.rpc(nombre, a); } });
  // (otra dirección: lo que ya se sabe de la demo, la vigente y sus sondas, se recuerda por base)
  check(await sin157.voz157() === false && await sin157.versionLegal() === '2026-12.83', 'sin la 157, la 2026-12.83');
}

console.log('\nLa política y las novedades');
{
  const LV = await import('../web/src/legal-version.js');
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const { NOVEDADES } = await import('../web/src/novedades.js');
  const sec = (t) => legal.PRIVACIDAD.find((x) => x[0] === t)?.[1] || '';
  check(LV.VERSION_LEGAL === '2026-12.88' && LV.VERSION_LEGAL_SIN_157 === '2026-12.83' && LV.VERSION_LEGAL_SIN_156 === '2026-12.82', 'la vigente, la 2026-12.85; sin la 157, la 2026-12.83');
  check(sec('Lo que se ve de ti en el chat').includes('Las notas de voz (de hasta tres minutos) solo se graban') && !/dos minutos/.test(sec('Lo que se ve de ti en el chat')), '«Las notas de voz (de hasta tres minutos)», tal cual');
  check(sec('La app de iPhone').includes('pasar a texto y resumir las notas de voz que recibes (con el reconocimiento de voz de Apple y con Apple Intelligence, en el propio iPhone; el texto y el resumen se guardan solo en tu móvil)'),
    'en la app de iPhone, pasar a texto y resumir, tal cual lo aprobó Pelayo');
  const [nov85, nov] = ['2026-12.85', '2026-12.84'].map((v) => PN.NOVEDADES_PRIVACIDAD.find((x) => x[3] === v));
  check(nov[3] === '2026-12.84' && nov[2] === 'Notas de voz de hasta tres minutos y, en el iPhone, su texto y un resumen, hechos en el propio móvil.' && nov[2].length <= 260, 'y su aviso corto, tal cual');
  // (iPhone 1.0.12) la 2026-12.85, sin migración: subtítulos, tus ejercicios en el iPhone y contar las repeticiones
  check(sec('La app de iPhone').includes('Los subtítulos de los vídeos y de las notas de vídeo de tu coach los hace tu iPhone: el sonido no sale de él para eso. Se guardan en el móvil y se borran al cerrar sesión. Para el widget «Tu ejercicio», Siri y el buscador del iPhone, la app deja en tu móvil los nombres de tus ejercicios, tu mejor serie, tu 1RM estimado y la última vez que los hiciste; también se borran al cerrar sesión. Y si enciendes «Contar las repeticiones», se cuentan en el móvil mientras grabas: solo se guarda el número que tú confirmas.'),
    'la 2026-12.85: subtítulos, tus ejercicios en el iPhone y contar las repeticiones, tal cual lo aprobó Pelayo');
  check(nov85[3] === '2026-12.85' && nov85[1] === 'Subtítulos y tus ejercicios, en tu iPhone' && nov85[2] === 'Los subtítulos de los vídeos de tu coach los hace tu iPhone, y tus ejercicios se guardan en él para el widget, Siri y el buscador. Nada de eso sale del móvil y se borra al cerrar sesión.'
    && nov85[2].length <= 260 && PN.novedadesDesde('2026-12.84', '2026-12.85').length === 1, 'y su aviso corto, una vez, tal cual');
  const n360 = NOVEDADES['0.360'];
  check(!!n360 && n360.atleta.length <= 3 && n360.coach.length <= 3 && [...n360.atleta, ...n360.coach].every((x) => x.length <= 140) && /3 minutos/.test(n360.atleta.join(' ')), 'las novedades de la 0.360 (cortas)');
  check(/^0\.(3[6-9]|[4-9]\d)\d?\.\d+$/.test(JSON.parse(leer('package.json')).version) && /node test\/audios\.test\.mjs/.test(JSON.parse(leer('package.json')).scripts.test), 'la versión y esta prueba en npm test');
}

console.log('\nLas pantallas');
{
  const chat = leer('web/src/ui/Chat.jsx');
  const tv = leer('web/src/ui/chat/TextoVoz.jsx');
  const nv = leer('web/src/ui/chat/NotaVoz.jsx');
  const vg = leer('web/src/ui/chat/voz-global.js');
  const aj = leer('web/src/ui/Ajustes.jsx');
  const app = leer('web/src/ui/App.jsx');
  const css = leer('web/src/mensajes-a.css');
  check(tv.includes('Pasar a texto y resumir') && tv.includes('Ver el texto entero') && tv.includes('Ver el resumen') && tv.includes('export function ResumenVoces'), 'TextoVoz: «Pasar a texto y resumir», el resumen y el texto entero');
  check(/Resumir las \$\{[^}]+\} notas de voz sin escuchar/.test(tv) && tv.includes('No cuenta como escucharlas'), 'resumir las notas sin escuchar (y no cuenta como escucharlas)');
  check(chat.includes('vocesSinEscuchar(') && /<ResumenVoces /.test(chat) && /coincidencias\([^)]*enVoz\)/.test(chat), 'en el chat: el resumen de las no escuchadas y el buscador en lo transcrito');
  check(chat.includes('Responder en ${mmssVoz(enSeg)}') && chat.includes("'fbe-voz-desde'") && chat.includes('respondeSeg: cita?._seg ?? null') && chat.includes('· en ${mmssVoz(c.responde_seg)}'),
    'responder en 1:23: en el menú, al enviar, en la cita y, al tocarla, la nota suena desde ahí');
  check(nv.includes('voz-saltos') && nv.includes("'seekbackward'") && nv.includes("'seekforward'") && nv.includes('export const posicionVoz') && nv.includes("'fbe-voz-desde'"), 'NotaVoz: −10 y +10 (también desde la pantalla bloqueada) y empezar desde un segundo');
  check(vg.includes('cht2-mini-voz-s') && css.includes('.voz-salto') && css.includes('.cht2-mini-voz-s') && css.includes('.vt-caja'), 'la barra de la nota que suena, con −10 y +10, y sus estilos');
  check(aj.includes('aj-resumir-voz') && aj.includes('Resumir las notas de voz al abrir el chat') && /vozTranscribir/.test(aj), 'el ajuste, solo en la app de iPhone');
  check((app.match(/olvidarTextosVoz\(\)/g) || []).length >= 2, 'al cerrar sesión se borran el texto y los resúmenes');
  check(!/[^\x00-\x7f]/.test(css.slice(css.indexOf('.vt-caja'))), 'el CSS nuevo, solo ASCII');
}

console.log(`\n${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
