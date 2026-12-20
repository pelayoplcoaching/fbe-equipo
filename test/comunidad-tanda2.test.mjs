// (114) La segunda tanda de la comunidad en la app: la lógica (logica/comunidad114.js), lo que hace cada botón
// (datos/api-comunidad114.js) y lo que cambia en datos/api.js (el muro, los comentarios, las encuestas), con la demo (que hace
// lo mismo que la migración 114: test/comunidad-114.test.mjs lo prueba en la base).
//   node test/comunidad-tanda2.test.mjs
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad114, falta114, AVISO_114 } from '../web/src/datos/api-comunidad114.js';
import { medida } from '../web/src/datos/api-medida.js';
import { apuntarIrAPost, CLAVE_IR, enMemoria } from '../web/src/ui/comunidad-local.js';
import { modoAvisos } from '../web/src/logica/comunidad-medida.js';
import { mezclarEventos } from '../web/src/logica/comunidad.js';
import * as L from '../web/src/logica/comunidad114.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lanza = async (fn) => { try { await fn(); return false; } catch { return true; } };
const mensaje = async (fn) => { try { await fn(); return null; } catch (e) { return e.message; } };
const UUID = '0b6c3c1e-6a43-4c4e-9a59-3f1d2c7b8e10';

console.log('La lógica');
{
  check(L.limpiarPalabra('  Peso   Muerto ') === 'peso muerto' && L.limpiarPalabra('a') === null && L.limpiarPalabra('x'.repeat(41)) === null, 'una palabra silenciada: en minúsculas, de 2 a 40 letras');
  check(L.llevaPalabra('Hoy he comido mucha PROTEÍNA', ['proteina']) && !L.llevaPalabra('Batidos de proteínas', ['proteina']) && L.llevaPalabra('El peso muerto, mal', ['peso muerto']),
    'las palabras, enteras y sin distinguir tildes ni mayúsculas');
  const posts = [
    { id: 1, tema: 'charla', autor_id: 'r', autor: {}, texto: 'Hola' },
    { id: 2, tema: 'charla', autor_id: 'c', autor: { coach: true }, texto: 'Aviso' },
    { id: 3, tema: 'logros', autor_id: 'r', autor: {}, texto: 'Récord de proteína' },
    { id: 4, tema: 'charla', mio: true, autor: {}, texto: 'Lo mío' },
    { id: 5, tema: 'charla', autor_id: 'r', autor: {}, fijada: true, texto: 'Fijada' },
    { id: 6, tema: 'charla', autor_id: 'r', autor: {}, destacada: true, texto: 'Destacada' },
  ];
  const t = L.filtrarMuro(posts, { miembro: { temas_ocultos: ['charla'] } });
  check(t.posts.map((p) => p.id).join() === '2,3,4,5,6' && t.ocultas === 1, 'ocultar un tema: nunca lo del coach, lo tuyo, lo fijado ni lo destacado');
  check(L.filtrarMuro(posts, { miembro: { palabras_silenciadas: ['proteina'] } }).posts.every((p) => p.id !== 3), 'las palabras silenciadas también ocultan');
  const s = L.filtrarMuro(posts, { silenciados: [{ a_quien: 'r' }] });
  check(s.posts.map((p) => p.id).join() === '2,4,5,6' && s.ocultas === 2, 'a quien silencias deja de salir (menos lo fijado y lo destacado)');
  check(L.filtrarMuro(posts, {}).ocultas === 0 && L.filtrarMuro(posts, {}).posts === posts, 'sin nada oculto, el muro tal cual');
  check(!L.tarjetaVisible({ tarjetas_ocultas: ['cumples'] }, 'cumples') && L.tarjetaVisible({ tarjetas_ocultas: ['cumples'] }, 'momentos') && L.tarjetaVisible(null, 'momentos'), 'las tarjetas de arriba que quitas');
  check(L.REACCIONES_COMENTARIO.map(([k]) => k).join() === 'fuerza,fuego,aplauso,corazon', 'las cuatro reacciones de un comentario, las de la base');
  check(L.soloFoto({ foto_ruta: 'a/b.jpg', texto: 'Foto' }) && !L.soloFoto({ foto_ruta: 'a/b.jpg', texto: 'Mira' }) && !L.soloFoto({ texto: 'Foto' }), 'un comentario que es solo una foto');
  check(L.fijadoPrimero([{ id: 'a' }, { id: 'b', respuestas: [{ id: 'c' }] }], 'c').map((x) => x.id).join() === 'b,a' && L.fijadoPrimero([{ id: 'a' }], null)[0].id === 'a', 'el fijado arriba, con su hilo entero');
  check(L.retoPropuestoValido({ titulo: '', objetivo: 8, dias: 14 }) === 'Ponle un título al reto.' && L.retoPropuestoValido({ titulo: 'Cien sentadillas', objetivo: 8, dias: 14 }) === null
    && !!L.retoPropuestoValido({ titulo: 'x', objetivo: 0, dias: 14 }) && !!L.retoPropuestoValido({ titulo: 'x', objetivo: 8, dias: 2 }) && !!L.retoPropuestoValido({ titulo: 'x'.repeat(81), objetivo: 8, dias: 14 }),
    'proponer un reto: título, de 1 a 100 sesiones y de 3 a 90 días');
  check(L.postDeRuta(`#equipo/${UUID}`) === UUID && L.postDeRuta('#equipo/nada') === null && L.postDeRuta('#equipo') === null, 'la publicación de una dirección (#equipo/<id>)');
  check(L.enlaceCompartible(UUID, { protocol: 'https:', origin: 'https://atletas.ejemplo.com', pathname: '/' }) === `https://atletas.ejemplo.com/#equipo/${UUID}`
    && L.enlaceCompartible(UUID, { protocol: 'capacitor:', origin: 'capacitor://localhost', pathname: '/' }) === `${L.WEB_ATLETAS}#equipo/${UUID}`, 'el enlace que se copia (en la app del iPhone, el de la web)');
  check(L.nuevoParaTi([{ creado_en: '2026-11-30T10:00:00Z' }, { creado_en: '2026-11-30T08:00:00Z' }, { creado_en: '2026-11-30T11:00:00Z', mio: true }, { creado_en: '2026-11-30T12:00:00Z', esEvento: true }], '2026-11-30T09:00:00Z').length === 1
    && L.nuevoParaTi([{ creado_en: '2026-11-30T10:00:00Z' }], null).length === 0, '«Nuevo para ti»: lo de los demás desde tu última visita');
  const mes = L.mesCalendario(2026, 10, [{ empieza_en: '2026-11-05T17:00:00Z' }]);
  check(mes.length === 6 && mes[0].slice(0, 6).every((c) => c.dia === null) && mes[0][6].dia === '2026-11-01' && mes.flat().find((c) => c.dia === '2026-11-05').eventos.length === 1,
    'el calendario de noviembre de 2026: empieza en domingo, seis semanas, el evento en su día');
  const MODOS = [['todo'], ['menciones'], ['nada']];
  check(L.modosConResumen(MODOS, true).map(([k]) => k).join() === 'todo,resumen,menciones,nada' && L.modosConResumen(MODOS, false) === MODOS, 'el resumen diario, detrás de «Todo» (si la base lo tiene)');
  check(modoAvisos({ avisos: 'resumen' }) === 'resumen', 'y se guarda como modo de avisos');
  const jueves = new Date(2026, 11, 3, 12).getTime();
  const dia = (d, h = 10) => new Date(2026, 11, d, h).toISOString();
  check(L.grupoDia(dia(3), jueves) === 'hoy' && L.grupoDia(dia(2), jueves) === 'ayer' && L.grupoDia(dia(1), jueves) === 'semana' && L.grupoDia(new Date(2026, 10, 30, 9).toISOString(), jueves) === 'semana'
    && L.grupoDia(new Date(2026, 10, 29, 9).toISOString(), jueves) === 'antes', 'hoy, ayer, esta semana (desde el lunes) y antes');
  const seps = L.separadoresDia([{ fijada: true, creado_en: dia(1) }, { creado_en: dia(3, 11) }, { creado_en: dia(3, 9) }, { creado_en: dia(2) }, { creado_en: dia(1) }], jueves);
  check(JSON.stringify(seps) === '{"1":"hoy","3":"ayer","4":"semana"}', 'los separadores, sin contar lo fijado');
  const ev = [{ id: 'e', creado_en: '2026-11-30T12:00:00Z', empieza_en: new Date(Date.now() + 864e5).toISOString() }];
  const mez = mezclarEventos([{ id: 'd', destacada: true, creado_en: '2026-11-01T10:00:00Z' }, { id: 'f', fijada: true, creado_en: '2026-11-02T10:00:00Z' }, { id: 'n', creado_en: '2026-11-30T11:00:00Z' }], ev);
  check(mez.map((x) => x.id).join() === 'd,f,e,n', 'con los eventos en el muro, lo destacado y lo fijado siguen arriba (aunque sean más antiguos)');
  check(L.saludoHora(9) === 'Buenos días' && L.saludoHora(15) === 'Buenas tardes' && L.saludoHora(22) === 'Buenas noches' && L.saludoHora(3) === 'Buenas noches', 'el saludo según la hora');
  check(L.fraseSola({ tipo: 'post', texto: 'Hoy, récord en sentadilla' }) && !L.fraseSola({ tipo: 'post', texto: 'Una\nDos' }) && !L.fraseSola({ tipo: 'post', texto: 'Hola', foto_ruta: 'x' })
    && !L.fraseSola({ tipo: 'post', texto: 'x'.repeat(91) }) && !L.fraseSola({ tipo: 'logro', texto: 'Hola' }), 'una frase sola: una línea corta, sin fotos');
  const tr = L.trozosConEnlaces('Mira https://www.youtube.com/watch?v=abc. Genial');
  check(tr.length === 3 && tr[1].url === 'https://www.youtube.com/watch?v=abc' && tr[1].dominio === 'youtube.com' && tr[2] === '. Genial', 'los enlaces de un texto, con su dominio (sin el punto final)');
  check(L.trozosConEnlaces('Sin enlaces').join() === 'Sin enlaces' && L.trozosConEnlaces('javascript:alert(1)').every((x) => typeof x === 'string'), 'solo http y https');
  check(L.meMenciona({ menciones: ['yo'] }, 'yo') && !L.meMenciona({ menciones: ['yo'], mio: true }, 'yo') && !L.meMenciona({ menciones: [] }, 'yo'), '«Te menciona», en lo de otro');
  const hoyUtc = new Date().toISOString().slice(0, 10);
  check(L.diasParaEvento({ empieza_en: new Date(Date.now() + 3 * 864e5).toISOString() }, hoyUtc, (x) => x.slice(0, 10)) === 3 && L.diasParaEvento({ empieza_en: new Date(Date.now() - 1000).toISOString() }, hoyUtc, (x) => x.slice(0, 10)) === null,
    'cuántos días faltan para un evento (ninguno si ya ha empezado)');
  check(L.textoFaltan(0) === 'Hoy' && L.textoFaltan(1) === 'Mañana' && L.textoFaltan(3) === 'Faltan 3 días' && L.textoFaltan(31) === null && L.textoFaltan(null) === null, '«Hoy», «Mañana» y «Faltan 3 días» (hasta 30)');
  check(L.retoNuevo({ desde: '2026-11-29' }, '2026-11-30') && !L.retoNuevo({ desde: '2026-11-28' }, '2026-11-30') && !L.retoNuevo({ desde: '2026-12-01' }, '2026-11-30'), 'un reto nuevo, sus dos primeros días');
  check(L.cuadritosRacha(3).length === 12 && L.cuadritosRacha(3).filter(Boolean).length === 3 && L.cuadritosRacha(3)[11] && !L.cuadritosRacha(3)[8] && L.cuadritosRacha(40).every(Boolean) && !L.cuadritosRacha(0).some(Boolean),
    'la racha en doce cuadritos (los últimos, encendidos)');
  const rs = L.trozosResaltados('Peso muerto rumano', 'MUÉRTO');
  check(rs.length === 3 && rs[0] === 'Peso ' && rs[1].m === 'muerto' && rs[2] === ' rumano', 'lo buscado, resaltado sin distinguir tildes ni mayúsculas');
  check(L.trozosResaltados('Sentadilla', 'x').join() === 'Sentadilla' && L.trozosResaltados('Sentadilla', 's').join() === 'Sentadilla', 'con menos de dos letras, nada');
  check(L.SUGERENCIAS_BUSCAR.length === 4 && Object.keys(L.ICONO_FILTRO).includes('todo') && Object.keys(L.ICONO_FILTRO).includes('nuevo'), 'las sugerencias de búsqueda y los iconos de los filtros');
  check(apuntarIrAPost(`#equipo/${UUID}`) && enMemoria.get(CLAVE_IR) === UUID && !apuntarIrAPost('#equipo') && !apuntarIrAPost('#equipo/nada'), 'la app apunta la publicación de un enlace al abrir (sin almacenamiento, en memoria)');
  check((await mensaje(() => falta114(new Error('Could not find the function public.comunidad_mis_filtros in the schema cache')))).startsWith(AVISO_114), 'sin la 114 en la base, el error dice que falta la migración');
  check((await mensaje(() => falta114(new Error('Esa pregunta ya no está')))) === 'Esa pregunta ya no está', 'cualquier otro error, tal cual');
}

console.log('\nCon la demo: Ana entra en el equipo');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
const c = comunidad114(api, b);
check(comunidad114(api, b) === c, 'las funciones de una api, las mismas cada vez');
const como = (quien) => b.auth.entrar(`${quien}@fbe.demo`, 'demo');
await como('ana');
await api.entrarComunidad('Ana L.');
check((await api.comunidad114()) === true, 'la demo tiene la 114');
const yoAna = api.uid();
const muro0 = await api.muro();
check(muro0.con114 === true && muro0.posts.every((p) => p.con114 === true), 'el muro lo sabe');
const deRuben = muro0.posts.find((x) => x.autor.nombre === 'Rubén M.');
const rubenId = deRuben.autor_id;
const coachId = muro0.posts.find((x) => x.autor.coach).autor_id;
const pAna = await api.publicarEnComunidad({ texto: 'Hoy, pierna' });

console.log('\n1, 16 y 18. Lo que cada uno elige no ver');
{
  const r = await c.guardarFiltros({ temas: ['charla'], palabras: ['Proteína ', 'peso muerto'] });
  check(r.temas_ocultos.join() === 'charla' && r.palabras_silenciadas.join() === 'peso muerto,proteína', 'Ana oculta «Charla» y dos palabras (en minúsculas)');
  const mi = await api.miembroComunidad();
  const { posts } = L.filtrarMuro((await api.muro()).posts, { miembro: mi });
  check(!posts.some((p) => p.tema === 'charla' && !p.mio && !p.autor.coach && !p.fijada && !p.destacada) && posts.some((p) => p.id === pAna.id), 'en su muro ya no sale la charla de los demás (lo suyo, sí)');
  check(/tema/.test(await mensaje(() => c.guardarFiltros({ temas: ['avisos'] }))), 'los avisos del coach no se pueden ocultar');
  check(await lanza(() => c.guardarFiltros({ palabras: Array.from({ length: 31 }, (_, i) => `palabra${i}`) })), 'hasta 30 palabras');
  await c.guardarFiltros({ tarjetas: ['cumples'] });
  check(!L.tarjetaVisible(await api.miembroComunidad(), 'cumples'), 'y quita los cumpleaños de arriba');
  await c.guardarFiltros({ temas: [], palabras: [], tarjetas: [] });
  check((await api.miembroComunidad()).temas_ocultos.length === 0, 'y lo vuelve a ver todo');
}

console.log('\n3. Silenciar a alguien (sin bloquearle)');
{
  check(await c.silenciarPersona(rubenId, true) === true, 'Ana silencia a Rubén');
  const sil = await c.silenciados({ forzar: true });
  check(sil.length === 1 && sil[0].a_quien === rubenId, 'sale en su lista');
  check(!L.filtrarMuro((await api.muro()).posts, { silenciados: sil }).posts.some((p) => p.autor_id === rubenId && !p.fijada && !p.destacada), 'y deja de ver lo suyo');
  check(!!(await api.comentarEnComunidad(deRuben.id, 'Te silencio, pero comento').catch(() => null)), 'pero no es un bloqueo: puede seguir comentando lo suyo');
  check(/coach/.test(await mensaje(() => c.silenciarPersona(coachId, true))), 'al coach no se le silencia');
  check(await lanza(() => c.silenciarPersona(yoAna, true)), 'ni a uno mismo');
  await c.silenciarPersona(rubenId, false);
  check((await c.silenciados({ forzar: true })).length === 0, 'y se quita');
}

console.log('\n2. El muro de una sola publicación (la de un enlace o un aviso)');
{
  const uno = await api.muro({ id: deRuben.id, limite: 1 });
  check(uno.posts.length === 1 && uno.posts[0].id === deRuben.id, 'muro({ id }) trae solo esa');
}

console.log('\n4, 6 y 7. Los comentarios: editar, reacciones y el fijado');
{
  const k = await api.comentarEnComunidad(deRuben.id, 'Muy bien');
  await c.editarComentario(k.id, 'Muy bien, Rubén');
  const ed = (await api.comentariosComunidad(deRuben.id)).find((x) => x.id === k.id);
  check(ed.texto === 'Muy bien, Rubén' && !!ed.editado_en && ed.con114 === true, 'Ana edita su comentario: sale como editado');
  const real = Date.now;
  Date.now = () => real() + 16 * 60000;
  try { check(/15 minutos/.test(await mensaje(() => c.editarComentario(k.id, 'Tarde'))), 'pasados los 15 minutos, ya no'); } finally { Date.now = real; }
  await como('ruben');
  check(await lanza(() => c.editarComentario(k.id, 'No es mío')), 'lo de otro no se edita');
  check(await c.reaccionarComentario(k.id, 'fuego') === 'fuego', 'Rubén reacciona con 🔥');
  await como('ana');
  let v = (await api.comentariosComunidad(deRuben.id)).find((x) => x.id === k.id);
  check(v.reacciones?.fuego?.includes('Rubén M.') && !v.fuerza.includes('Rubén M.') && v.miReaccion === null, 'Ana la ve (y no cuenta como 💪)');
  await como('ruben');
  check(await c.reaccionarComentario(k.id, 'fuego') === null && await c.reaccionarComentario(k.id, 'corazon') === 'corazon', 'la misma otra vez la quita; otra la cambia');
  check(/no existe/.test(await mensaje(() => c.reaccionarComentario(k.id, 'risa'))), 'solo las cuatro');
  v = (await api.comentariosComunidad(deRuben.id)).find((x) => x.id === k.id);
  check(v.miReaccion === 'corazon' && v.reacciones.corazon?.length === 1 && !v.reacciones.fuego, 'Rubén ve la suya');
  await c.fijarComentario(deRuben.id, k.id);
  check((await api.muro({ id: deRuben.id })).posts[0].comentario_fijado === k.id, 'Rubén fija el comentario de Ana arriba del hilo');
  await como('ana');
  check(/quien ha publicado/.test(await mensaje(() => c.fijarComentario(deRuben.id, null))), 'Ana no lo puede soltar (no es su publicación)');
  await como('pelayo');
  await c.fijarComentario(deRuben.id, null);
  check((await api.muro({ id: deRuben.id })).posts[0].comentario_fijado === null, 'el coach, sí');
}

console.log('\n5. Comentar con una foto');
{
  await como('ana');
  const foto = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' });
  const k = await api.comentarEnComunidad(deRuben.id, '', [], null, null, foto);
  const v = (await api.comentariosComunidad(deRuben.id)).find((x) => x.id === k.id);
  check(!!v.foto_ruta && v.texto === 'Foto' && L.soloFoto(v), 'Ana comenta solo con una foto (sin texto, la base pone «Foto»)');
  check(await lanza(() => api.comentarEnComunidad(deRuben.id, '', [], null, null, new Blob([], { type: 'image/jpeg' }))), 'una foto vacía, no');
  await api.borrarComentarioComunidad(k.id, null, v.foto_ruta);
  check(!(await api.comentariosComunidad(deRuben.id)).some((x) => x.id === k.id), 'y lo borra (con su foto)');
}

console.log('\n8 y 9. Encuestas anónimas y de varias respuestas');
{
  const enc = await api.publicarEnComunidad({ encuesta: { pregunta: '¿Qué entrenáis mañana?', opciones: ['Pierna', 'Espalda', 'Descanso'], anonima: true, varias: true } });
  await como('ruben');
  await api.votarEncuesta(enc.id, 0);
  await api.votarEncuesta(enc.id, 1);
  let r = (await api.muro({ id: enc.id })).posts[0].resultados;
  check(r.varias && r.anonima && r.misVotos.join() === '0,1', 'Rubén marca dos respuestas');
  await como('ana');
  r = (await api.muro({ id: enc.id })).posts[0].resultados;
  check(r.conteos.join() === '1,1,0' && r.personas === 1 && r.porcentajes.join() === '100,100,0', 'Ana ve los números (el % es de las personas que han votado)');
  check(r.quien.every((q) => q.length === 0) && r.misVotos.length === 0, 'pero no quién ha votado qué');
  await api.votarEncuesta(enc.id, 2);
  r = (await api.muro({ id: enc.id })).posts[0].resultados;
  check(r.misVotos.join() === '2' && r.personas === 2 && r.conteos.join() === '1,1,1', 'Ana vota la suya');
  await como('ruben');
  await api.votarEncuesta(enc.id, 1);
  check((await api.muro({ id: enc.id })).posts[0].resultados.misVotos.join() === '0', 'marcar otra vez la desmarca');
  await como('ana');
}

console.log('\n10 y 11. La lista de espera y el calendario');
{
  await como('pelayo');
  const fecha = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
  const ev = await api.guardarEvento({ titulo: 'Quedada pequeña', fecha, hora: '18:00', lugar: 'El Retiro', plazas: 1 });
  await como('ruben');
  await api.responderEvento(ev.id, true);
  await como('ana');
  check(await c.esperarEvento(ev.id, true) === 1, 'la quedada está llena: Ana se apunta a la lista de espera (la primera)');
  check((await c.esperaEvento(ev.id)).map((w) => w.perfil_id).join() === yoAna, 'sale en la lista');
  await como('ruben');
  await api.responderEvento(ev.id, false);
  await como('ana');
  const mia = (await api.eventosComunidad()).find((e) => e.id === ev.id);
  check(mia.miRespuesta === true && (await c.esperaEvento(ev.id)).length === 0, 'Rubén deja la plaza: es para Ana, que sale de la lista');
  await api.responderEvento(ev.id, false);
  check(/plazas/.test(await mensaje(() => c.esperarEvento(ev.id, true))), 'con plazas libres no hay lista de espera');
  const desde = `${fecha.slice(0, 8)}01T00:00:00.000Z`;
  check((await api.eventosComunidad({ desde })).some((e) => e.id === ev.id), 'el calendario lee el mes entero');
}

console.log('\n12. Proponer un reto');
{
  const id = await c.proponerReto({ titulo: 'Cien sentadillas', objetivo: 8, dias: 14 });
  check((await c.propuestasReto()).some((p) => p.id === id && p.estado === 'pendiente'), 'Ana propone un reto');
  check(/esperando/.test(await mensaje(() => c.proponerReto({ titulo: 'Otro', objetivo: 8, dias: 14 }))), 'una pendiente a la vez');
  check(await lanza(() => c.proponerReto({ titulo: '', objetivo: 8, dias: 14 })), 'con su título');
  await como('pelayo');
  const pend = await c.propuestasReto({ pendientes: true });
  check(pend.some((p) => p.id === id && p.autor.nombre === 'Ana L.'), 'el coach la ve, con quién la propone');
  const hoy = new Date().toISOString().slice(0, 10), fin = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const reto = await api.guardarReto({ titulo: 'Cien sentadillas', desde: hoy, hasta: fin, objetivo: 8 });
  check(await c.resolverPropuestaReto(id, reto.id) === 'aprobada', 'y la saca con el reto que ha creado');
  await como('ana');
  check((await c.propuestasReto()).find((p) => p.id === id).estado === 'aprobada', 'Ana ve que su propuesta ha salido');
  check((await c.novedadesPestanas()).retos != null, 'y la pestaña de los retos tiene algo nuevo');
}

console.log('\n13. «A mí también» en una pregunta al coach');
{
  await como('ruben');
  const q = await api.publicarEnComunidad({ texto: '¿Cuántas series por semana para empezar?', tema: 'pregunta' });
  check(/tu pregunta/i.test(await mensaje(() => c.amiTambien(q.id, true))), 'en la propia, no');
  await como('ana');
  check(await c.amiTambien(q.id, true) === 1, 'Ana también tiene la duda');
  check(JSON.stringify((await c.cuentasAmiTambien([q.id]))[q.id]) === '{"n":1,"mio":true}', 'una persona más, y es ella');
  await como('ruben');
  check((await c.cuentasAmiTambien([q.id]))[q.id]?.mio === false, 'Rubén ve que alguien más la tiene (no quién)');
  await como('ana');
  check(await c.amiTambien(q.id, false) === 0, 'y se puede quitar');
}

console.log('\n15. Destacar la publicación de un atleta');
{
  await como('pelayo');
  check(!!(await c.destacarPost(pAna.id, true)), 'el coach destaca lo de Ana');
  await como('ana');
  let m = await api.muro();
  check(m.posts[0].id === pAna.id && m.posts[0].destacada === true && m.posts.filter((p) => p.id === pAna.id).length === 1, 'sale arriba del muro (una vez)');
  check(!(await api.muro({ filtro: 'mio' })).posts.some((p) => p.destacada), 'solo en «Todo»');
  check(/coach/.test(await mensaje(() => c.destacarPost(deRuben.id, true))), 'destacar es cosa del coach');
  await como('pelayo');
  await c.destacarPost(deRuben.id, true);
  await como('ana');
  m = await api.muro();
  check(m.posts[0].id === deRuben.id && !m.posts.find((p) => p.id === pAna.id).destacada, 'una a la vez');
  await como('pelayo');
  await c.destacarPost(deRuben.id, false);
  await como('ana');
  check(!(await api.muro()).posts.some((p) => p.destacada), 'y se quita');
}

console.log('\n17. El resumen diario');
{
  await medida(api, b).avisosComunidad('resumen');
  check(modoAvisos(await api.miembroComunidad()) === 'resumen', 'Ana elige un resumen al día');
  await medida(api, b).avisosComunidad('todo');
}

console.log('\n20. Compartir una receta del recetario del equipo');
{
  const [receta] = await b.select('recetas', { eq: { para_todos: true }, cols: 'id,nombre', limit: 1 });
  const id = await c.compartirReceta(receta.id, 'La hago los domingos');
  const p = (await api.muro({ id })).posts[0];
  check(p.tipo === 'receta' && p.receta_id === receta.id && p.resumen?.nombre === receta.nombre && p.texto === 'La hago los domingos', 'sale en el muro con su nombre, sus macros y unas palabras');
  check(/recetario del equipo/.test(await mensaje(() => c.compartirReceta(UUID))), 'solo las del recetario del equipo');
}

console.log('\nBelleza 50. «Hay publicaciones nuevas»');
{
  const desde = new Date().toISOString();
  await new Promise((r) => setTimeout(r, 5));
  await como('ruben');
  await api.publicarEnComunidad({ texto: 'Una nueva' });
  await como('ana');
  await api.publicarEnComunidad({ texto: 'Y una mía' });
  check(await c.nuevasDesde(desde) === 1, 'cuenta las de los demás (no las propias)');
  check(await c.nuevasDesde(null) === 0, 'sin fecha, ninguna');
}

console.log('\nTus datos');
{
  const yo = await api.miAtleta();
  await c.silenciarPersona(rubenId, true);
  const out = await api.exportar(yo.id);
  const k = out.comunidad || {};
  check(!!k.lo_que_ocultas && Array.isArray(k.silenciados) && k.silenciados.length === 1 && Array.isArray(k.a_mi_tambien) && Array.isArray(k.listas_de_espera) && k.retos_propuestos?.length === 1,
    'lo que ocultas, a quién silencias, tus «A mí también», tus listas de espera y tus retos propuestos van con tus datos');
}

console.log('\nLa política de privacidad (2026-12.48, solo con la 114)');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'La comunidad, a tu medida')?.[1] || '';
  check(legal.VERSION_LEGAL_SIN_115 === '2026-12.48' && legal.VERSION_LEGAL_SIN_114 === '2026-12.47' && await api.versionLegal() === legal.VERSION_LEGAL, 'con la 114 (y la 115 de después, en la demo), la vigente; sin la 115, la 2026-12.48');
  // una base con la 113 pero sin la 114 (la demo, sin comunidad_114())
  const sin = crearApi({ ...b, rpc: (f, a) => (f === 'comunidad_114' ? Promise.reject(new Error('Could not find the function public.comunidad_114 in the schema cache')) : b.rpc(f, a)) });
  check(await sin.comunidad113() === true && await sin.comunidad114() === false && await sin.versionLegal() === '2026-12.47', 'sin la 114, la 2026-12.47');
  check(/Si lo usas, guardamos también: los temas y las palabras que eliges no ver en el muro/.test(sec) && /a quién silencias \(lo sabes tú y nadie más, ni siquiera tu coach/.test(sec)
    && /«A mí también» \(tu coach solo ve cuántas personas tienen esa duda\)/.test(sec) && /tus listas de espera en las quedadas/.test(sec) && /los retos que propones \(tu coach los ve con tu nombre\)/.test(sec)
    && /en la app nadie ve quién ha votado qué, ni siquiera tu coach/.test(sec) && /La foto de un comentario se guarda como las demás/.test(sec), 'en «La comunidad, a tu medida», el párrafo de la 114');
  check((sec.match(/Todo esto va en «Descargar mis datos»/g) || []).length === 1 && sec.endsWith('hasta mandártelo por la tarde, y después lo borra.'),
    'un solo «Todo esto va en «Descargar mis datos»» y, detrás, el resumen del día (sus cuentas no se descargan: se borran al mandarlo)');
  check(PN.NOVEDADES_PRIVACIDAD[25][3] === '2026-12.48' && PN.NOVEDADES_PRIVACIDAD[25][2].length <= 260 && PN.novedadesDesde('2026-12.47', '2026-12.48').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'su novedad en el aviso, corta y con un título que no repite otro');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
