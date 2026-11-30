// (113) La comunidad a tu medida en la app: la lógica (logica/comunidad-medida.js) y lo que hace cada botón (datos/api-medida.js),
// con la demo (que hace lo mismo que la migración 113: test/comunidad-113.test.mjs lo prueba en la base).
//   node test/comunidad-medida.test.mjs
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { medida, falta113, AVISO_113 } from '../web/src/datos/api-medida.js';
import * as L from '../web/src/logica/comunidad-medida.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lanza = async (fn) => { try { await fn(); return false; } catch { return true; } };
const mensaje = async (fn) => { try { await fn(); return null; } catch (e) { return e.message; } };

console.log('La lógica');
{
  const ahora = Date.parse('2026-11-30T10:00:00Z');
  const p = (min, extra = {}) => ({ mio: true, tipo: 'post', creado_en: new Date(ahora - min * 60000).toISOString(), ...extra });
  check(L.puedeEditar(p(1), ahora) && L.puedeEditar(p(14.9), ahora) && !L.puedeEditar(p(15.1), ahora), 'lo tuyo se edita durante 15 minutos');
  check(!L.puedeEditar(p(1, { mio: false }), ahora) && !L.puedeEditar(p(1, { tipo: 'encuesta' }), ahora) && !L.puedeEditar(p(1, { oculta: true }), ahora), 'solo lo tuyo, que no sea una encuesta ni esté oculto');
  check(L.minutosParaEditar(p(3), ahora) === 12 && L.minutosParaEditar(p(14.5), ahora) === 1 && L.minutosParaEditar(p(20), ahora) === 0, 'los minutos que quedan para editar (12, 1 y 0)');
  check(L.puedeEditar(p(60, { publicar_en: new Date(ahora - 5 * 60000).toISOString() }), ahora), 'lo programado, desde que sale');
  check(L.puedeFijarEnPerfil({ mio: true, tipo: 'logro' }) && !L.puedeFijarEnPerfil({ mio: true, tipo: 'encuesta' }) && !L.puedeFijarEnPerfil({ mio: false, tipo: 'post' }), 'fijar en el perfil: lo tuyo (publicación, entreno, logro o aniversario)');
  check(!!L.enPausa({ pausa_hasta: new Date(ahora + 864e5).toISOString() }, ahora) && !L.enPausa({ pausa_hasta: new Date(ahora - 1).toISOString() }, ahora) && !L.enPausa(null, ahora), 'en pausa hasta su fecha');
  check(L.modoAvisos({ avisos: 'menciones' }) === 'menciones' && L.modoAvisos({ avisos: 'raro' }) === 'todo' && L.modoAvisos(null) === 'todo', 'los avisos: lo guardado o «todo»');
  check(L.soloVoz({ audio_ruta: 'a/b.m4a', texto: 'Nota de voz' }) && L.soloVoz({ audio_ruta: 'a/b.m4a', texto: 'Pregunta en una nota de voz' }) && !L.soloVoz({ audio_ruta: 'a/b.m4a', texto: 'Hola' }) && !L.soloVoz({ texto: 'Nota de voz' }),
    'solo voz: el texto que pone la base, con su audio');
  check(L.extensionVoz('audio/webm;codecs=opus') === 'webm' && L.extensionVoz('audio/mp4') === 'm4a' && L.extensionVoz('audio/ogg') === 'ogg' && L.extensionVoz('audio/mpeg') === 'mp3' && L.extensionVoz('audio/aac') === 'aac' && L.extensionVoz('') === 'm4a',
    'la extensión de cada tipo de audio (las que admite el bucket)');
  check(L.videoValido({ id: 'dQw4w9WgXcQ', titulo: 'Un vídeo' }) && !L.videoValido({ id: 'corto', titulo: 'x' }) && !L.videoValido({ id: 'dQw4w9WgXcQ', titulo: ' ' }), 'un vídeo del canal: 11 letras y su título');
  check(L.textoVistos({ vistos: 5, de: 8 }) === 'Lo han visto 5 de 8' && L.textoVistos({ vistos: 0, de: 0 }) === null && L.textoVistos(null) === null, '«Lo han visto 5 de 8»: solo números');
  check(L.GRUPOS_PARTICIPACION.map(([k]) => k).join() === 'publican,miran,ausentes', 'los grupos de la participación, los mismos que da la base');
  const iso = '2026-11-30T09:00:00.000Z', pg = '2026-11-30T09:00:00.123456+00:00';
  check(L.faltanNormasEquipo({}, { normas_equipo_en: iso }) && !L.faltanNormasEquipo({ normas_equipo_leidas_en: pg }, { normas_equipo_en: iso })
    && L.faltanNormasEquipo({ normas_equipo_leidas_en: '2026-11-30T08:59:59Z' }, { normas_equipo_en: pg }) && !L.faltanNormasEquipo({}, {}) && !L.faltanNormasEquipo(null, { normas_equipo_en: iso }),
    'las normas del equipo faltan si son de después de las aceptadas (con las fechas de la base o de la demo)');
  check(await lanza(() => Promise.reject(falta113(new Error('Could not find the function public.comunidad_bloquear in the schema cache')))) && (await mensaje(() => falta113(new Error('Could not find the function public.comunidad_bloquear in the schema cache')))).startsWith(AVISO_113),
    'sin la 113 en la base, el error dice que falta la migración');
  check((await mensaje(() => falta113(new Error('Con esta persona no se puede')))) === 'Con esta persona no se puede', 'cualquier otro error, tal cual');
}

console.log('\nCon la demo: Ana entra en el equipo');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
const m = medida(api, b);
check(medida(api, b) === m, 'las funciones de una api, las mismas cada vez');
await b.auth.entrar('ana@fbe.demo', 'demo');
await api.entrarComunidad('Ana L.');
const yoAna = api.uid();
const muro0 = await api.muro();
const deRuben = muro0.posts.find((x) => x.autor.nombre === 'Rubén M.');
const rubenId = deRuben.autor_id;
const coachId = muro0.posts.find((x) => x.autor.coach).autor_id;
const pAna = await api.publicarEnComunidad({ texto: 'Hola, equipo' });

console.log('\n1. Bloquear');
{
  check(/coach/.test(await mensaje(() => m.bloquearEnComunidad(coachId))), 'al coach no se le puede bloquear');
  check(/ti/.test(await mensaje(() => m.bloquearEnComunidad(yoAna))), 'ni a uno mismo');
  await m.bloquearEnComunidad(rubenId);
  const bl = await m.bloqueadosComunidad({ forzar: true });
  check(bl.length === 1 && bl[0].perfil_id === rubenId && bl[0].nombre === 'Rubén M.' && !!bl[0].desde, 'Ana bloquea a Rubén: sale en su lista, con su nombre y desde cuándo');
  check(!(await api.muro()).posts.some((x) => x.autor_id === rubenId), 'Ana deja de ver lo de Rubén en el muro');
  check(await lanza(() => api.comentarEnComunidad(deRuben.id, '¡Bien!')), 'y no puede comentar lo suyo');
  await b.auth.entrar('ruben@fbe.demo', 'demo');
  check(!(await api.muro()).posts.some((x) => x.autor_id === yoAna), 'Rubén tampoco ve lo de Ana (y no se le avisa)');
  check(await lanza(() => api.comentarEnComunidad(pAna.id, 'Hola')), 'ni puede comentar lo de Ana');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  await m.desbloquearEnComunidad(rubenId);
  check((await m.bloqueadosComunidad({ forzar: true })).length === 0 && (await api.muro()).posts.some((x) => x.autor_id === rubenId), 'al desbloquear, vuelve a verlo todo');
}

console.log('\n2. Editar lo tuyo (15 minutos)');
{
  await m.editarEnComunidad(pAna.id, { texto: 'Hola, equipo. ¡A por la semana!' });
  const ed = (await api.muro()).posts.find((x) => x.id === pAna.id);
  check(ed.texto === 'Hola, equipo. ¡A por la semana!' && !!ed.editado_en, 'Ana edita su publicación: sale con la marca de editada');
  check(await lanza(() => m.editarEnComunidad(deRuben.id, { texto: 'No es mío' })), 'lo de otro no se edita');
  const real = Date.now;
  Date.now = () => real() + 16 * 60000;
  try { check(/15 minutos/.test(await mensaje(() => m.editarEnComunidad(pAna.id, { texto: 'Tarde' }))), 'pasados los 15 minutos, ya no'); } finally { Date.now = real; }
  check(await lanza(() => m.editarEnComunidad(pAna.id, { texto: 'x'.repeat(2001) })), 'con el mismo límite de letras que al publicar');
}

console.log('\n4 y 5. Seguir una publicación (o dejar de seguirla)');
{
  const sigo = async () => (await api.muro()).posts.find((x) => x.id === deRuben.id)?.sigo;
  check((await sigo()) === null, 'al principio, como siempre');
  await m.seguirEnComunidad(deRuben.id, true);
  check((await sigo()) === true, 'Ana sigue la publicación de Rubén');
  await m.seguirEnComunidad(deRuben.id, false);
  check((await sigo()) === false, 'y la deja de seguir (no recibe sus avisos)');
  await m.seguirEnComunidad(deRuben.id, null);
  check((await sigo()) === null, 'o la deja como al principio');
}

console.log('\n6 y 7. Pausar y los avisos a tu medida');
{
  await m.pausarComunidad(7);
  const mi = await api.miembroComunidad();
  check(!!L.enPausa(mi) && Math.abs(Date.parse(mi.pausa_hasta) - Date.now() - 7 * 864e5) < 60000, 'en pausa una semana');
  check((await api.novedadesComunidad(null)) === 0, 'sin números en la pestaña mientras dura');
  await m.pausarComunidad(null);
  check(!L.enPausa(await api.miembroComunidad()), 'y se quita');
  check(await lanza(() => m.pausarComunidad(200)), 'como mucho 90 días');
  await m.avisosComunidad('menciones');
  check(L.modoAvisos(await api.miembroComunidad()) === 'menciones', 'solo menciones y respuestas');
  await m.avisosComunidad('nada');
  check(L.modoAvisos(await api.miembroComunidad()) === 'nada', 'o nada');
  check(await lanza(() => m.avisosComunidad('algunos')), 'solo las tres opciones');
  await m.avisosComunidad('todo');
}

console.log('\n16. Tus mejores momentos (hasta 3 en tu perfil)');
{
  const otras = [];
  for (const t of ['Una', 'Dos', 'Tres']) otras.push(await api.publicarEnComunidad({ texto: t }));
  await m.fijarEnMiPerfil(pAna.id, true);
  await m.fijarEnMiPerfil(otras[0].id, true);
  await m.fijarEnMiPerfil(otras[1].id, true);
  check(/3/.test(await mensaje(() => m.fijarEnMiPerfil(otras[2].id, true))), 'como mucho 3');
  const fij = await m.fijadasDePerfil(yoAna);
  check(fij.length === 3 && fij.some((x) => x.id === pAna.id), 'salen en su perfil');
  await m.fijarEnMiPerfil(pAna.id, false);
  check((await m.fijadasDePerfil(yoAna)).length === 2, 'y se sueltan');
  check(await lanza(() => m.fijarEnMiPerfil(deRuben.id, true)), 'solo lo tuyo');
}

console.log('\n15. Las normas del equipo');
{
  check(await lanza(() => m.guardarNormasEquipo('Las mías')), 'solo las escribe el coach');
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  await m.guardarNormasEquipo('Los domingos no hay avisos.\n\nLas fotos, sin más gente en el espejo.');
  check((await api.comunidad()).normas_equipo.startsWith('Los domingos'), 'el coach las escribe');
  check(await lanza(() => m.guardarNormasEquipo('x'.repeat(3001))), 'hasta 3.000 letras');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  check(L.faltanNormasEquipo(await api.miembroComunidad(), await api.comunidad()), 'a Ana le faltan por aceptar');
  await m.aceptarNormasEquipo();
  check(!L.faltanNormasEquipo(await api.miembroComunidad(), await api.comunidad()), 'las acepta');
  await new Promise((r) => setTimeout(r, 5));
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  await m.guardarNormasEquipo('Los domingos no hay avisos.');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  check(L.faltanNormasEquipo(await api.miembroComunidad(), await api.comunidad()), 'si cambian, otra vez');
  await m.aceptarNormasEquipo();
}

console.log('\n11 y 12. Cuántos han visto los avisos del coach y la participación (solo números)');
{
  const aviso = (await api.muro()).posts.find((x) => x.tipo === 'aviso' && x.autor.coach);
  check((await m.marcarVistosComunidad([])) === 0 && !!(await api.miembroComunidad()).ultima_visita, 'al abrir el muro se apunta la visita, aunque no haya avisos nuevos');
  check((await m.marcarVistosComunidad([aviso.id, pAna.id, deRuben.id])) === 1, 'al verlo Ana, se apunta (solo los avisos y encuestas del coach)');
  check((await m.marcarVistosComunidad([aviso.id])) === 0, 'una vez');
  check(await lanza(() => m.vistosDeAviso(aviso.id)) && await lanza(() => m.participacionComunidad()), 'los números son solo para el coach');
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const v = await m.vistosDeAviso(aviso.id);
  check(v && Object.keys(v).sort().join() === 'de,vistos' && v.vistos >= 1 && v.de >= v.vistos, `«Lo han visto ${v?.vistos} de ${v?.de}»: sin nombres`);
  const part = await m.participacionComunidad();
  check(part && Object.keys(part).sort().join() === 'ausentes,comentarios,miembros,miran,publicaciones,publican,reacciones' && Object.values(part).every((x) => Number.isInteger(x)),
    'la participación: solo números, sin nombres');
  check(part.publican + part.miran + part.ausentes === part.miembros && part.publican >= 1, `cada uno en un grupo (${part.publican} publican, ${part.miran} miran, ${part.ausentes} sin entrar, de ${part.miembros})`);
}

console.log('\n9. Notas de voz en los comentarios');
{
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const voz = { blob: new Blob([new Uint8Array(2048)], { type: 'audio/webm;codecs=opus' }), segundos: 12.4 };
  const c = await api.comentarEnComunidad(deRuben.id, '', [], null, voz);
  check(/^[0-9a-f-]+\/[0-9a-z]+\.webm$/.test(c.audio_ruta) && c.audio_seg === 12 && c.texto === 'Nota de voz', 'Ana comenta con una nota de voz (12 s, en su carpeta)');
  const lista = await api.comentariosComunidad(deRuben.id);
  const suya = lista.find((x) => x.id === c.id);
  check(suya?.audio_ruta === c.audio_ruta && L.soloVoz(suya), 'sale en los comentarios, solo con su audio');
  check(await lanza(() => api.comentarEnComunidad(deRuben.id, '', [], null, { blob: new Blob([new Uint8Array(700000)], { type: 'audio/mp4' }), segundos: 60 })), 'una nota de más de 600 KB no se sube');
  check(await lanza(() => api.comentarEnComunidad(deRuben.id, '', [], null, { blob: new Blob([], { type: 'audio/mp4' }), segundos: 3 })), 'ni una vacía');
  await api.borrarComentarioComunidad(c.id, c.audio_ruta);
  check(!(await api.comentariosComunidad(deRuben.id)).some((x) => x.id === c.id), 'y se borra con su audio');
}

console.log('\n10 y 17. Un vídeo del canal (el coach) y la frase de las fotos');
{
  check(/vídeo/i.test(await mensaje(() => api.publicarEnComunidad({ texto: 'Mira', video: { id: 'dQw4w9WgXcQ', titulo: 'Un vídeo' } }))), 'un atleta no comparte vídeos del canal');
  check(/voz/i.test(await mensaje(() => api.publicarEnComunidad({ texto: 'Hola', voz: { blob: new Blob([new Uint8Array(10)], { type: 'audio/mp4' }), segundos: 2 } }))), 'la nota de voz, solo en una pregunta al coach');
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const av = await api.publicarEnComunidad({ texto: 'El vídeo de esta semana', video: { id: 'dQw4w9WgXcQ', titulo: 'La sentadilla, paso a paso' } });
  const enMuro = (await api.muro()).posts.find((x) => x.id === av.id);
  check(enMuro?.video_id === 'dQw4w9WgXcQ' && enMuro.video_titulo === 'La sentadilla, paso a paso', 'el coach comparte un vídeo de su canal en un aviso');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const foto = new Blob([new Uint8Array(1024)], { type: 'image/jpeg' });
  const conAlt = await api.publicarEnComunidad({ texto: 'Mi primera sentadilla con barra', fotos: [foto], alt: 'Ana en la sentadilla, con la barra a la espalda' });
  check((await api.muro()).posts.find((x) => x.id === conAlt.id)?.foto_alt === 'Ana en la sentadilla, con la barra a la espalda', 'la frase que describe la foto se guarda con ella');
  const sinFoto = await api.publicarEnComunidad({ texto: 'Sin foto', alt: 'No hay foto' });
  check(!(await api.muro()).posts.find((x) => x.id === sinFoto.id)?.foto_alt, 'sin foto, no hay frase');
  check(await lanza(() => api.publicarEnComunidad({ texto: 'x', fotos: [foto], alt: 'x'.repeat(301) })), 'la frase, hasta 300 letras');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
