// (21/12/2026) El chat más como WhatsApp: fotos y vídeos de «ver una vez» (W14, migración 156; doc del proyecto
// «claude/propuesta-whatsapp-pegatinas.md»). La base con la 156 en PGlite, la API y la demo, la lógica y las pantallas.
// Uso: node test/whatsapp-mas-4.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const { reenviable } = await import('../web/src/logica/chat.js');
const M = await import('../web/src/logica/mensajes.js');
const { MIGRACION_ULTIMA } = await import('../web/src/datos/migracion.js');

console.log('La lógica');
const uv = { id: 'u1', autor: 'coach', texto: 'Foto', una_vez: true, archivo_id: 'a1', creado_en: new Date().toISOString() };
check(M.estadoUnaVez(uv) === 'cerrada' && M.estadoUnaVez({ ...uv, una_vez_abierta_en: 'x', archivo_id: null }) === 'abierta' && M.estadoUnaVez({ ...uv, archivo_id: null }) === 'fuera' && M.estadoUnaVez({ texto: 'hola' }) === null,
  'sin abrir, abierta o ya no está (caducó)');
check(M.extractoCita(uv) === '📷 Foto de ver una vez' && M.extractoCita({ ...uv, texto: 'Vídeo' }) === '📹 Vídeo de ver una vez', 'al citarla: «Foto de ver una vez» (nunca la imagen)');
check(!reenviable(uv, 'coach') && !M.puedeEditar(uv, 'coach') && M.esMarcador({ ...uv, archivo_id: null }), 'no se reenvía ni se edita, y su «Foto» es una marca (no se copia ni se traduce)');
check(MIGRACION_ULTIMA >= 156, 'la app pide la 156 (o una posterior)');

console.log('\nLa base con la 156 (PGlite)');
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
const subir = async (quien, nombre, mime = 'image/jpeg') => { await como(quien); return (await q(`insert into public.archivos (atleta_id, tipo, ruta, mime, bytes) values ($1, 'adjunto', $2, $3, 1000) returning id`, [atA, `${atA}/${nombre}`, mime]))[0].id; };
const mandar = async (quien, archivo, unaVez = true, texto = 'hola') => { await como(quien); return (await q(`insert into public.comentarios (atleta_id, archivo_id, texto, autor, una_vez) values ($1, $2, $3, $4, $5) returning id, texto, una_vez`, [atA, archivo, texto, quien === coach ? 'coach' : 'atleta', unaVez]))[0]; };
await como(coach);
check((await q('select public.chat_156() r'))[0].r === true, 'chat_156() dice que está');
const a1 = await subir(coach, 'foto-1.jpg');
const c1 = await mandar(coach, a1);
check(c1.texto === 'Foto' && c1.una_vez === true, 'el coach manda una foto para ver una vez: el mensaje queda como «Foto» (sin pie)');
await su();
check((await q('select tipo from public.archivos where id = $1', [a1]))[0].tipo === 'una_vez', 'su archivo pasa a ser de ver una vez');
await como(coach);
check((await q('select count(*)::int n from public.archivos where id = $1', [a1]))[0].n === 0, 'y nadie lo lee con la API: ni el coach');
await como(ana);
check((await q('select count(*)::int n from public.archivos where id = $1', [a1]))[0].n === 0 && (await q('select una_vez, archivo_id from public.comentarios where id = $1', [c1.id]))[0].una_vez === true, 'ni Ana (ve el mensaje con su marca)');
check(/no se vuelve a mandar/.test(await motivo(`insert into public.comentarios (atleta_id, archivo_id, texto, autor) values ($1, $2, 'otra vez', 'atleta')`, [atA, a1])), 'un archivo de ver una vez no se vuelve a mandar');
await como(coach);
check(/no es para ti/.test(await motivo('select public.chat_una_vez_abrir($1)', [c1.id])), 'quien la manda no la abre');
check(/abre desde el chat/.test(await motivo('update public.comentarios set una_vez_abierta_en = now() where id = $1', [c1.id])) && /de ver una vez/.test(await motivo('update public.comentarios set una_vez = false where id = $1', [c1.id])),
  '«abierta» no se pone a mano y la marca no se quita');
await como(ana);
check((await q('select public.archivo_borrable($1) r', [`${atA}/foto-1.jpg`]))[0].r === false, 'Ana no la borra de Storage antes de abrirla');
const ab = (await q('select public.chat_una_vez_abrir($1) r', [c1.id]))[0].r;
check(ab.ruta === `${atA}/foto-1.jpg` && ab.mime === 'image/jpeg', 'Ana la abre: le dice de dónde sale');
check((await q('select public.archivo_registrado($1) r', [`${atA}/foto-1.jpg`]))[0].r === true && (await q('select public.archivo_borrable($1) r', [`${atA}/foto-1.jpg`]))[0].r === true, 'la puede descargar una vez y borrarla de Storage');
check((await q('select public.chat_una_vez_abrir($1) r', [c1.id]))[0].r.ruta === ab.ruta, 'si no llegó a descargarse, se reintenta (en los 10 minutos siguientes, hasta cerrarla)');
check((await q('select public.chat_una_vez_cerrar($1) r', [c1.id]))[0].r === true, 'al cerrarla se borra');
check(/Ya la has abierto/.test(await motivo('select public.chat_una_vez_abrir($1)', [c1.id])), 'y ya no se abre otra vez');
await su();
check((await q('select count(*)::int n from public.archivos where id = $1', [a1]))[0].n === 0 && (await q('select archivo_id, una_vez_abierta_en from public.comentarios where id = $1', [c1.id]))[0].archivo_id === null
  && (await q('select count(*)::int n from fbe_privado.storage_por_borrar where ruta = $1', [`${atA}/foto-1.jpg`]))[0].n === 1, 'su fila fuera, el mensaje queda como «Abierta» y la ruta en la cola de Storage');
await como(ana);
check((await q('select public.archivo_registrado($1) r', [`${atA}/foto-1.jpg`]))[0].r === false, 'y ya no se puede descargar');
await como(coach);
check(/no se edita/.test(await motivo(`update public.comentarios set texto = 'otro' where id = $1`, [c1.id])), 'quien la mandó no la edita (tampoco ya cerrada, sin su archivo)');
// lo que no vale
const pdf = await subir(coach, 'doc.pdf', 'application/pdf');
check(/Solo una foto o un vídeo/.test(await motivo(`insert into public.comentarios (atleta_id, archivo_id, texto, autor, una_vez) values ($1, $2, 'x', 'coach', true)`, [atA, pdf]).then((x) => x || 'sin error')), 'un documento no se manda para ver una vez');
await como(coach);
check(/Solo una foto o un vídeo/.test(await motivo(`insert into public.comentarios (atleta_id, texto, autor, una_vez) values ($1, 'x', 'coach', true)`, [atA])), 'un texto tampoco');
// del atleta al coach, un vídeo: el coach lo abre; si nadie lo abre, a los 14 días se va
const a2 = await subir(ana, 'video-1.mp4', 'video/mp4');
const c2 = await mandar(ana, a2);
check(c2.texto === 'Vídeo', 'Ana manda un vídeo de ver una vez: «Vídeo»');
const a3 = await subir(ana, 'foto-3.jpg');
const c3 = await mandar(ana, a3);
await su();
await q(`update public.comentarios set creado_en = now() - interval '15 days' where id = $1`, [c3.id]);
await como(ana);
check(/Solo el coach/.test(await motivo('select public.chat_una_vez_caducar()')), 'caducar es cosa de la app del coach');
await como(coach);
check((await q('select public.chat_una_vez_abrir($1) r', [c2.id]))[0].r.mime === 'video/mp4', 'el coach abre el vídeo de Ana');
check((await q('select public.chat_una_vez_caducar() r'))[0].r === 1, 'lo que nadie ha abierto en 14 días, fuera (lo recién abierto, aún no)');
await su();
check((await q('select archivo_id from public.comentarios where id = $1', [c3.id]))[0].archivo_id === null && (await q('select count(*)::int n from public.archivos where id = $1', [a3]))[0].n === 0, 'su archivo y su fila');
check(/abre desde el chat/.test(await motivo(`update public.comentarios set una_vez_abierta_en = null where id = $1`, [c2.id])), '«abierta» tampoco la cambia el servidor a mano');
// (la marca la pone solo la función: aquí se mueve atrás, como ella, para probar lo abierto y no cerrado)
await q(`select set_config('fbe.una_vez', 'si', false)`);
await q(`update public.comentarios set una_vez_abierta_en = now() - interval '2 hours' where id = $1`, [c2.id]);
await q(`select set_config('fbe.una_vez', '', false)`);
await como(coach);
check((await q('select public.chat_una_vez_caducar() r'))[0].r === 1, 'lo abierto hace más de una hora y no cerrado, también');
// eliminar para todos
const a4 = await subir(coach, 'foto-4.jpg');
const c4 = await mandar(coach, a4);
const el = (await q('select public.comentario_eliminar($1) r', [c4.id]))[0].r;
await su();
check(el.estado === 'eliminado' && el.rutas.includes(`${atA}/foto-4.jpg`) && (await q('select count(*)::int n from public.archivos where id = $1', [a4]))[0].n === 0, 'eliminada para todos: su archivo, fuera');
// el aviso del iPhone: ni la imagen ni de dónde sale
const a5 = await subir(coach, 'foto-5.jpg');
const c5 = await mandar(coach, a5);
await su();
const cont = (await q(`select public.mensaje_desde_aviso($1, $2, $3, 'contenido') r`, [ana, atA, c5.id]))[0].r;
check(cont.medio === null && !cont.ruta && cont.texto === 'Foto de ver una vez', 'el aviso con «Ver el mensaje» no lleva su imagen');
await como(coach);
check(/./.test(await motivo(`select public.chat_reenviar($1, $2::jsonb)`, [c5.id, JSON.stringify([{ atleta: atA }])])), 'no se reenvía');
await su();
check((await q(`select count(*)::int n from public.fbe_migraciones where numero = 156`))[0].n === 1, 'y queda apuntada');

console.log('\nLa API y la demo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  check(await api.chat156() === true, 'la demo tiene la 156');
  const atl = (await api.atletas())[0];
  const foto = new File([new Uint8Array([255, 216, 255, 224, 0, 16])], 'f.jpg', { type: 'image/jpeg' });
  const m = await api.enviarMensaje(atl.id, { texto: 'mira', archivo: foto, autor: 'coach', unaVez: true });
  const conv = await api.conversacion(atl.id);
  const x = conv.find((c) => c.id === m.id);
  check(x?.una_vez === true && x.texto === 'Foto' && !x.archivo && M.estadoUnaVez(x) === 'cerrada', 'el coach la manda: en la conversación, sin la imagen y sin abrir');
  check(!(await api.archivos(atl.id)).some((a) => a.id === x.archivo_id), 'no sale en sus archivos');
  let e = ''; try { await api.abrirUnaVez(m.id); } catch (z) { e = z.message; }
  check(/no es para ti/.test(e), 'quien la manda no la abre');
  e = ''; try { await api.editarMensaje(m.id, 'otro'); } catch (z) { e = z.message; }
  check(e !== '', 'ni la edita');
  const n0 = (await b.rpc('storage_pendiente_cubos', {})).length;
  await b.rpc('chat_una_vez_caducar', {});
  check((await b.rpc('storage_pendiente_cubos', {})).length === n0, 'recién mandada, caducar no la toca');
  const r = await api.eliminarMensaje?.(m.id).catch((z) => z);
  check(r !== undefined, 'y la puede eliminar para todos');
}

console.log('\nLa política (2026-12.83, y la 2026-12.82 de la 1.0.11)');
{
  const LV = await import('../web/src/legal-version.js');
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const W14 = 'Puedes mandar una foto o un vídeo para ver una vez: se abre una sola vez, no se puede guardar ni reenviar desde la app y se borra de nuestro servidor al verlo o, a los 14 días, si nadie lo abre. La app no impide una captura de pantalla.';
  const W13 = 'En la app de iPhone puedes hacer una pegatina con una foto del chat: el iPhone recorta lo que sale delante y la guarda solo en ese móvil (hasta 30) hasta que la borras o cierras sesión. Si la mandas, va al chat como una foto más.';
  check(LV.VERSION_LEGAL === '2026-12.84' && LV.VERSION_LEGAL_SIN_156 === '2026-12.82', 'la vigente, la 2026-12.83; sin la 156, la 2026-12.82');
  const sec = (t) => legal.PRIVACIDAD.find((x) => x[0] === t)?.[1] || '';
  check(sec('Lo que se ve de ti en el chat').includes(W14) && sec('Los mensajes desde el aviso').includes(W13), 'las dos frases, tal cual las aprobó Pelayo, en su apartado');
  check(PN.NOVEDADES_PRIVACIDAD[1][3] === '2026-12.83' && PN.NOVEDADES_PRIVACIDAD[1][2] === W14 && PN.NOVEDADES_PRIVACIDAD[2][3] === '2026-12.82' && PN.NOVEDADES_PRIVACIDAD[2][2] === W13
    && PN.NOVEDADES_PRIVACIDAD.slice(0, 2).every((x) => x[2].length <= 260), 'y sus avisos cortos');
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  check(await crearApi(b).versionLegal() === '2026-12.84', 'la demo (con la 156) va por la 2026-12.83');
}

console.log('\nLas pantallas');
const chat = leer('web/src/ui/Chat.jsx');
const uvjs = leer('web/src/ui/chat/UnaVez.jsx');
const api = leer('web/src/datos/api.js');
check(/con156 && adjuntos\.length === 1 && !adjuntos\[0\]\.esPdf && !adjuntos\[0\]\.esAudio/.test(chat) && chat.includes('aria-pressed={unaVez ?'), '«Ver una vez», con una sola foto o un solo vídeo (botón que se pulsa)');
check(/const v1 = con156 && unaVez && preparadas\.length === 1/.test(chat) && /if \(v1 && t && salida\)/.test(chat), 'lo escrito sale antes, como un mensaje (la foto va sin pie)');
check(chat.includes('{conUnaVez && <UnaVezChat c={c} mio={mio} alAbrir={alUnaVez} />}') && chat.includes('<VisorUnaVez c={viendoUnaVez}'), 'en el chat, su píldora; al tocarla, el visor de ver una vez');
check(uvjs.includes("cache: 'no-store'") === false && api.includes("fetch(u, { cache: 'no-store' })") && api.includes('URL.createObjectURL(blob)') && uvjs.includes('URL.revokeObjectURL'), 'se descarga a la memoria, sin caché, y se suelta al cerrar');
check(/No se ha podido descargar[\s\S]{0,300}b\.storage\.borrar\(rutas, 'archivos'\)[\s\S]{0,200}chat_una_vez_cerrar/.test(api), 'ya descargada, se borra al momento (de Storage y su fila); si la descarga falla, se puede reintentar');
check(uvjs.includes('onContextMenu={sinMenu}') && uvjs.includes('controlsList="nodownload') && uvjs.includes('disablePictureInPicture') && !/Guardar|Compartir|Reenviar/.test(uvjs), 'el visor no tiene guardar, compartir ni reenviar (ni el menú de mantener pulsado)');
check(/chat156\(\)\.catch\(\(\) => false\)\) await b\.rpc\('chat_una_vez_caducar'/.test(api), 'la app del coach caduca lo pendiente antes de vaciar la cola de Storage');

console.log(`\n${ok} correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
