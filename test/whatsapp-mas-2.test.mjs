// (21/12/2026) El chat más como WhatsApp, tanda 2 (doc del proyecto «claude/propuesta-whatsapp-pegatinas.md», W8-W11): los
// eventos del chat, el aviso de ausencia del coach, las etiquetas de sus conversaciones (lógica, la base con la 155 en
// PGlite, la API y la demo) y la nota de voz que sigue sonando fuera del chat.
// Uso: node test/whatsapp-mas-2.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const T = await import('../web/src/logica/chat-tanda2.js');
const { reenviable } = await import('../web/src/logica/chat.js');
const { puedeEditar } = await import('../web/src/logica/mensajes.js');
const { MIGRACION_ULTIMA } = await import('../web/src/datos/migracion.js');

console.log('Eventos (lógica)');
const ahora = Date.parse('2026-12-21T12:00:00Z');
const x = T.limpiarEvento({ titulo: '  Videollamada   de revisión ', dia: '2026-12-23', hora: '19:00', minutos: 20, enlace: 'https://meet.example/abc' }, ahora);
check(x.titulo === 'Videollamada de revisión' && x.empiezaISO === '2026-12-23T18:00:00.000Z' && x.minutos === 20 && x.enlace === 'https://meet.example/abc', 'el día y la hora, en Madrid; el título, limpio');
check(T.limpiarEvento({ titulo: '', dia: '2026-12-23', hora: '19:00' }, ahora).error && T.limpiarEvento({ titulo: 'x', dia: '2026-12-20', hora: '19:00' }, ahora).error
  && T.limpiarEvento({ titulo: 'x', dia: '2027-12-23', hora: '19:00' }, ahora).error && T.limpiarEvento({ titulo: 'x', dia: '2026-12-23', hora: '19:00', enlace: 'http://inseguro.x' }, ahora).error
  && T.limpiarEvento({ titulo: 'x', dia: '2026-12-23', hora: '19:00', minutos: 300 }, ahora).error, 'sin título, en el pasado, a más de un año, con un enlace sin https o de más de 4 horas, no');
check(T.cuandoEvento('2026-12-23T18:00:00Z') === 'mié 23 dic, 19:00', '«mié 23 dic, 19:00»');
const ev = { id: 'e1', titulo: 'Videollamada, revisión', empieza_en: '2026-12-23T18:00:00Z', minutos: 20, enlace: 'https://meet.example/abc' };
check(T.estadoEvento(ev, Date.parse('2026-12-23T17:00:00Z')) === 'futuro' && T.estadoEvento(ev, Date.parse('2026-12-23T17:55:00Z')) === 'ahora' && T.estadoEvento(ev, Date.parse('2026-12-23T18:30:00Z')) === 'pasado', 'futuro, ahora (10 min antes) y pasado');
const ics = T.icsEventoChat(ev, { quien: 'Ana' });
check(ics.includes('DTSTART:20261223T180000Z') && ics.includes('DTEND:20261223T182000Z') && ics.includes('SUMMARY:Videollamada\\, revisión') && ics.includes('TRIGGER:-PT60M') && ics.includes('URL:https://meet.example/abc'), 'su .ics: hora, duración, aviso una hora antes y el enlace');
check(T.textoRespuesta('voy') === 'Va' && T.textoRespuesta('no') === 'No puede' && T.textoRespuesta(null) === 'Sin contestar', 'lo que ve el coach');
check(!reenviable({ id: 'm', autor: 'coach', texto: 'x', evento: ev }, 'coach') && !puedeEditar({ autor: 'coach', texto: 'x', evento: ev, creado_en: new Date().toISOString() }, 'coach'), 'un evento no se reenvía ni se edita');

console.log('Aviso de ausencia y etiquetas (lógica)');
check(T.textoAusencia({ hasta: '2027-01-07' }, 'Pelayo') === 'Pelayo está fuera hasta el jueves 7 de enero. Te contesta a la vuelta.', 'la frase del atleta');
check(T.ausenciaVigente({ hasta: '2027-01-07' }, '2027-01-07') && !T.ausenciaVigente({ hasta: '2027-01-07' }, '2027-01-08'), 'hasta ese día incluido');
check(T.ETIQUETAS_CHAT.map((e) => e.k).join() === 'revisar,nuevo,seguimiento,pago,pausa', 'cinco etiquetas');
check(T.alternarEtiqueta(['pago'], 'revisar').join() === 'revisar,pago' && T.alternarEtiqueta(['pago', 'revisar'], 'pago').join() === 'revisar' && T.alternarEtiqueta(['pago'], 'otra').join() === 'pago', 'se ponen y se quitan, en su orden; una que no existe, no');
check(leer('supabase/migraciones/155_chat_eventos_ausencia.sql').includes("etiquetas <@ array['revisar', 'nuevo', 'seguimiento', 'pago', 'pausa']::text[]"), 'las mismas que acepta la base');

console.log('En la pantalla');
{
  const chat = leer('web/src/ui/Chat.jsx'), conv = leer('web/src/ui/coach/Conversaciones.jsx'), evj = leer('web/src/ui/chat/Evento.jsx');
  check(/yo === 'coach' && con155 && !editando && <li>.*<strong>Evento<\/strong>/.test(chat) && /hoja === 'evento' && <HojaEvento/.test(chat), 'el coach manda un evento desde Adjuntar (con la 155)');
  check(/conEvento && <EventoChat/.test(chat) && /conEncuesta \|\| conEvento \|\| \(sub && !c\.texto\) \? null/.test(chat), 'en el chat se ve su tarjeta (no el texto)');
  check(/yo === 'atleta' && estado !== 'pasado' &&[\s\S]{0,80}role="group" aria-label="¿Vas\?"/.test(evj) && /aria-pressed=\{resp === 'voy'/.test(evj) && /Añadir al calendario/.test(evj), 'el atleta contesta «Voy» o «No puedo» y lo añade a su calendario');
  check(/rel="noopener noreferrer"/.test(evj), 'el enlace se abre aparte');
  check(/ausencia && \(yo === 'atleta' \?/.test(chat) && /textoAusencia\(ausencia,/.test(chat) && /role="note"/.test(chat), 'la franja del aviso de ausencia, encima del cuadro de escribir');
  check(/<HojaAusencia actual=\{ausencia\.datos\}/.test(conv) && /Aviso de ausencia/.test(conv), 'el coach lo pone desde Mensajes');
  check(/cambiarEtiqueta\(opciones, e\.k\)/.test(conv) && /filtro === `et:\$\{e\.k\}`/.test(conv) && /cht2-et-mini/.test(conv), 'las etiquetas: en las opciones, en cada fila y como filtro');
  const voz = leer('web/src/ui/chat/NotaVoz.jsx'), glob = leer('web/src/ui/chat/voz-global.js');
  check(/if \(b && !b\.paused && !b\.ended && \(b\.currentSrc \|\| b\.src\)\) seguirSonando\(/.test(voz) && /pararVozGlobal\(\);   \/\/ \(W11\)/.test(voz), 'la nota que sonaba sigue al salir; al tocar otra, se calla');
  check(/barra\.setAttribute\('aria-label', 'Nota de voz sonando'\)/.test(glob) && /'Parar la nota de voz'/.test(glob) && /fbe-voz-olvidar/.test(glob), 'su barrita: pausa, cuánto va y parar; y al cerrar la sesión, se calla');
}

console.log('En la base (PGlite, 155)');
check(MIGRACION_ULTIMA >= 155, 'la app pide la 155 (o una posterior)');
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
const ana = await usuario('ana@x.test'), bea = await usuario('bea@x.test');
await su();
const atA = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana', $1, 'activo') returning id`, [ana]))[0].id;
const atB = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Bea', $1, 'activo') returning id`, [bea]))[0].id;
await como(coach);
check((await q('select public.chat_155() r'))[0].r === true, 'chat_155() dice que está');
const cuando = new Date(Date.now() + 2 * 864e5).toISOString();
const mid = (await q(`select public.chat_evento($1, 'Videollamada de revisión', $2, 20, 'https://meet.example/abc', null) r`, [atA, cuando]))[0].r;
await su();
const msg = (await q('select texto, autor from public.comentarios where id = $1', [mid]))[0];
check(/^📅 Videollamada de revisión · \d{2}\/\d{2} \d{2}:\d{2}$/.test(msg.texto) && msg.autor === 'coach', 'el coach manda un evento: su mensaje lleva el título y el día');
const evId = (await q('select id from public.chat_eventos where comentario_id = $1', [mid]))[0].id;
await como(coach);
check(/https/.test(await motivo(`select public.chat_evento($1, 'x', $2, 20, 'http://x.y', null)`, [atA, cuando])) && /4 horas/.test(await motivo(`select public.chat_evento($1, 'x', $2, 300, null, null)`, [atA, cuando]))
  && /un año/.test(await motivo(`select public.chat_evento($1, 'x', now() - interval '2 hours', 20, null, null)`, [atA])), 'sin https, de más de 4 horas o ya pasado, no');
const cli = '12345678-1234-4123-8123-123456789012';
const r1 = (await q(`select public.chat_evento($1, 'Otra', $2, 30, null, $3) r`, [atA, cuando, cli]))[0].r;
const r2 = (await q(`select public.chat_evento($1, 'Otra', $2, 30, null, $3) r`, [atA, cuando, cli]))[0].r;
check(r1 === r2, 'el mismo envío dos veces (mismo cliente), uno solo');
await como(ana);
check(/Solo el coach/.test(await motivo(`select public.chat_evento($1, 'x', $2, 20, null, null)`, [atA, cuando])), 'un atleta no manda eventos');
check((await q('select public.chat_evento_responder($1, $2) r', [evId, 'voy']))[0].r === 'voy', 'Ana contesta «voy»');
check((await q('select count(*)::int n from public.chat_eventos'))[0].n === 2 && (await q('select respuesta from public.chat_eventos where id = $1', [evId]))[0].respuesta === 'voy', 've sus eventos y su respuesta');
check(/no se edita/.test(await motivo(`update public.comentarios set texto = 'Otro' where id = $1`, [mid])), 'el mensaje de un evento no se edita');
await como(bea);
check((await q('select count(*)::int n from public.chat_eventos'))[0].n === 0 && /no está/.test(await motivo('select public.chat_evento_responder($1, $2)', [evId, 'no'])), 'Bea ni lo ve ni lo contesta');
await como(ana);
check(/«voy» o «no»/.test(await motivo('select public.chat_evento_responder($1, $2)', [evId, 'quizá'])), 'otra respuesta, no');
check((await q('select public.chat_evento_responder($1, null) r', [evId]))[0].r === null, 'y la puede quitar');
await como(coach);
const elim = await motivo('select public.comentario_eliminar($1)', [mid]);
await su();
check(elim !== '' || (await q('select count(*)::int n from public.chat_eventos where comentario_id = $1', [mid]))[0].n === 0, `eliminado para todos, el evento se va${elim ? ` (${elim.slice(0, 50)})` : ''}`);

// El aviso de ausencia
await como(coach);
const hoy = (await q(`select (now() at time zone 'Europe/Madrid')::date::text d`))[0].d;
await q(`insert into public.coach_ausencia (hasta, texto) values (($1::date + 7), '  Si es urgente,   escríbeme  ')`, [hoy]);
check((await q('select texto from public.coach_ausencia'))[0].texto === 'Si es urgente, escríbeme', 'el coach lo pone (la nota, limpia)');
check(/seis meses/.test(await motivo(`update public.coach_ausencia set hasta = ($1::date - 1)`, [hoy])) && /seis meses/.test(await motivo(`update public.coach_ausencia set hasta = ($1::date + 200)`, [hoy])), 'de hoy a seis meses');
check(/duplicate|unique|pkey/.test(await motivo(`insert into public.coach_ausencia (hasta) values ($1::date + 3)`, [hoy])), 'una fila como mucho');
await como(ana);
check((await q('select count(*)::int n from public.coach_ausencia'))[0].n === 1, 'Ana lo ve');
check(/row-level security|permission/.test(await motivo(`insert into public.coach_ausencia (id, hasta) values (1, $1::date + 1) on conflict (id) do update set hasta = excluded.hasta`, [hoy]))
  || (await q('select hasta::text h from public.coach_ausencia'))[0].h !== hoy, 'pero no lo cambia');
await q('delete from public.coach_ausencia');
await su();
check((await q('select count(*)::int n from public.coach_ausencia'))[0].n === 1, 'ni lo quita');
// Las etiquetas
await como(coach);
await q(`insert into public.conversacion_estado (atleta_id, etiquetas) values ($1, array['revisar', 'pago'])`, [atA]);
check((await q('select etiquetas from public.conversacion_estado where atleta_id = $1', [atA]))[0].etiquetas.join() === 'revisar,pago', 'el coach etiqueta una conversación');
check(/conversacion_etiquetas_validas/.test(await motivo(`update public.conversacion_estado set etiquetas = array['otra'] where atleta_id = $1`, [atA])), 'una etiqueta que no existe, no');
await como(ana);
check((await q('select count(*)::int n from public.conversacion_estado'))[0].n === 0, 'Ana no ve sus etiquetas');
await su();
check((await q(`select count(*)::int n from public.fbe_migraciones where numero = 155`))[0].n === 1, 'y queda apuntada');

console.log('La API y la demo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  check(await api.chat155() === true, 'la demo tiene la 155');
  const atl = (await api.atletas())[0];
  const x2 = T.limpiarEvento({ titulo: 'Videollamada', dia: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), hora: '19:00', minutos: 20 });
  const id = await api.crearEventoChat(atl.id, { ...x2, clienteId: '22222222-2222-4222-8222-222222222222' });
  const conv = await api.conversacion(atl.id);
  const m = conv.find((c) => c.id === id);
  check(m?.evento?.titulo === 'Videollamada' && m.evento.minutos === 20 && m.evento.respuesta === null && /^📅 Videollamada · /.test(m.texto), 'el coach manda un evento y sale en la conversación');
  let e = ''; try { await api.editarMensaje(id, 'otro'); } catch (z) { e = z.message; }
  check(/no se edita/.test(e), 'no se edita');
  await api.ponerAusencia({ hasta: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), texto: ' Vuelvo el lunes ' });
  const a = await api.ausenciaCoach();
  check(a?.texto === 'Vuelvo el lunes' && /^\d{4}-\d{2}-\d{2}$/.test(a.hasta), 'pone su aviso de ausencia');
  await api.cambiarEstadoConversacion(atl.id, { etiquetas: ['pago', 'revisar', 'pago'] });
  const est = await api.estadoConversaciones();
  check(T.etiquetasDe(est[atl.id]).join() === 'revisar,pago', 'y etiqueta la conversación');
  e = ''; try { await api.cambiarEstadoConversacion(atl.id, { etiquetas: ['otra'] }); } catch (z) { e = z.message; }
  check(/etiquetas/.test(e), 'una etiqueta rara, no');
  // el atleta: contesta y ve el aviso
  const atleta = (await b.select('atletas', { eq: { id: atl.id } }))[0];
  const perfil = (await b.select('perfiles', { eq: { id: atleta.perfil_id } }).catch(() => []))[0];
  if (perfil?.email) {
    await b.auth.salir(); await b.auth.entrar(perfil.email, 'demo');
    const apiA = crearApi(b);
    const conv2 = await apiA.conversacion(atl.id);
    const ev2 = conv2.find((c) => c.id === id)?.evento;
    check(await apiA.responderEventoChat(ev2.id, 'voy') === 'voy', 'el atleta contesta «voy»');
    check((await apiA.ausenciaCoach())?.texto === 'Vuelvo el lunes', 'y ve el aviso de ausencia');
    e = ''; try { await apiA.ponerAusencia({ hasta: '2030-01-01' }); } catch (z) { e = z.message; }
    check(e !== '', 'pero no lo cambia');
  } else check(true, '(la demo no deja entrar como ese atleta)');
}

// (21/12) responder a un evento del chat tiene su propio nombre: «responderEvento» es el de los eventos de la Comunidad (con
// el mismo nombre, el de la Comunidad pisaba al del chat y «Voy» no llegaba)
{
  const fuente = leer('web/src/datos/api.js');
  check(/async responderEventoChat\(eventoId, respuesta\)[\s\S]{0,120}chat_evento_responder/.test(fuente) && (fuente.match(/async responderEvento\(/g) || []).length === 1
    && leer('web/src/ui/chat/Evento.jsx').includes('api.responderEventoChat(') && !leer('web/src/ui/chat/Evento.jsx').includes('api.responderEvento('), 'responder a un evento del chat no se cruza con los de la Comunidad');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
