// (148) La comunidad, tanda B2 (sexta parte): compartir una guía o un protocolo, la guía y la receta de la semana y las fotos
// de la quedada. La base, en un Postgres local (PGlite), con quién puede qué.
// Uso: node test/comunidad-148.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219 } from '../web/src/datos/api-comunidad1219.js';
import * as L from '../web/src/logica/comunidad-148.js';
import * as legal from '../web/src/legal-version.js';
import * as PN from '../web/src/logica/privacidad-novedades.js';
import { PRIVACIDAD } from '../web/src/legal.js';
import { NOVEDADES } from '../web/src/novedades.js';
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid, aal = 'aal1') => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid, aal = 'aal1') => db.exec(`reset role; ${claims(uid, aal)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const r1 = async (sql, params = []) => (await q(sql, params))[0]?.r;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };
const VERSION = 'comunidad-2026-11-b', NORMAS = 'normas-2026-11';

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre] of [['ana', 'Ana López'], ['bea', 'Bea Ruiz'], ['carla', 'Carla Gil'], ['dani', 'Dani Sanz']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
}
await como(coach, 'aal2');
await q('update public.comunidad_ajustes set activa = true');
const { ana: A, bea: B, carla: C, dani: D } = P;
for (const [p, nombre] of [[A, 'Ana L.'], [B, 'Bea R.'], [C, 'Carla G.']]) {
  await como(p.u);
  await q('select public.comunidad_unirme($1, $2, $3)', [nombre, VERSION, NORMAS]);
}
await su();
const guia = (await q(`insert into public.guias (clave, titulo, subtitulo) values ('pectoral', 'Pectoral', 'Cómo crece y cómo entrenarlo') returning id`))[0].id;
const borrador = (await q(`insert into public.guias (clave, titulo, publicada) values ('borrador', 'Sin publicar', false) returning id`))[0].id;
const receta = (await q(`insert into public.recetas (nombre, kcal, proteina_g, minutos, para_todos) values ('Pollo al curry', 520, 42, 25, true) returning id`))[0].id;
const privada = (await q(`insert into public.recetas (nombre) values ('Solo para Ana') returning id`))[0].id;
const ruta = (p, n = 'foto0001') => `${p.a}/${n}.jpg`;

console.log('Compartir una guía o un protocolo');
await como(A.u);
const pg = await r1('select public.comunidad_compartir_guia($1) r', [guia]);
let fila = (await q('select tipo, texto, adjunto from public.comunidad_posts where id = $1', [pg]))[0];
check(fila.tipo === 'post' && fila.texto === null && fila.adjunto.tipo === 'guia' && fila.adjunto.titulo === 'Pectoral' && fila.adjunto.clave === 'pectoral' && fila.adjunto.subtitulo === 'Cómo crece y cómo entrenarlo',
  'Ana comparte una guía sin escribir nada: la tarjeta la pone la base');
check(/no está en Aprende/.test(await motivo('select public.comunidad_compartir_guia($1)', [borrador])), 'una guía sin publicar no se comparte');
const pp = await r1('select public.comunidad_compartir_protocolo($1, $2) r', ['luz-manana', 'Llevo una semana y duermo mejor']);
fila = (await q('select adjunto, texto from public.comunidad_posts where id = $1', [pp]))[0];
check(fila.adjunto.titulo === 'Luz natural por la mañana' && fila.texto === 'Llevo una semana y duermo mejor', 'y un protocolo, con unas palabras');
check(/no se comparte/.test(await motivo('select public.comunidad_compartir_protocolo($1)', ['alcohol'])), 'solo los seis protocolos que se comparten');
check(/se comparte desde la app/.test(await motivo(`insert into public.comunidad_posts (tipo, texto, adjunto) values ('post', 'hola', '{"tipo":"protocolo","id":"caminar","titulo":"Caminar cada día"}')`)),
  'a mano, desde la app, no se pega nada');
await q(`update public.comunidad_posts set texto = 'Os la recomiendo' where id = $1`, [pg]).catch(() => {});
await su();
check((await q('select adjunto from public.comunidad_posts where id = $1', [pg]))[0].adjunto.titulo === 'Pectoral', 'y lo pegado no se cambia');
await como(B.u);
check((await q('select adjunto from public.comunidad_posts where id in ($1, $2)', [pg, pp])).length === 2, 'Bea, del equipo, las ve en el muro');
await como(D.u);
check(/tienes que estar en la comunidad/.test(await motivo('select public.comunidad_compartir_guia($1)', [guia])), 'quien no está en la comunidad no comparte');
await como(coach, 'aal2');
check(/Escribe unas palabras/.test(await motivo('select public.comunidad_compartir_guia($1)', [guia])), 'el coach, que publica avisos, tiene que escribir algo');

console.log('\nLa guía de la semana');
await como(A.u);
check(/Solo el coach/.test(await motivo('select public.comunidad_guia_semana_poner($1, $2)', [guia, 'Para el pecho'])), 'un atleta no la elige');
await como(coach, 'aal2');
check(/entre 3 y 300/.test(await motivo('select public.comunidad_guia_semana_poner($1, $2)', [guia, ''])), 'el coach tiene que decir por qué');
const pgs = await r1('select public.comunidad_guia_semana_poner($1, $2) r', [guia, 'Esta semana hablamos del pecho: ¿qué ejercicio os funciona?']);
fila = (await q('select tipo, adjunto from public.comunidad_posts where id = $1', [pgs]))[0];
check(fila.tipo === 'aviso' && fila.adjunto.clave === 'pectoral', 'sale como aviso, con la tarjeta de la guía');
await como(B.u);
await q('insert into public.comunidad_comentarios (post_id, texto) values ($1, $2)', [pgs, 'A mí el press inclinado']);
let sem = await r1('select public.comunidad_semana() r');
check(sem.guia?.titulo === 'Pectoral' && sem.guia.post_id === pgs && Number(sem.guia.comentarios) === 1 && /hablamos del pecho/.test(sem.guia.texto) && sem.receta === null,
  'Bea la ve arriba: la guía, por qué y cuántos comentarios');
await como(D.u);
check((await r1('select public.comunidad_semana() r')) === null, 'quien no está en la comunidad, nada');

console.log('\nCocinamos la misma');
await como(A.u);
check(/Esta semana no hay receta/.test(await motivo('select public.comunidad_foto_receta_semana($1)', [ruta(A)])), 'sin receta de la semana, no hay foto');
await como(coach, 'aal2');
check(/no está en el recetario del equipo/.test(await motivo('select public.comunidad_receta_semana_poner($1)', [privada])), 'solo recetas del recetario del equipo');
await q('select public.comunidad_receta_semana_poner($1, $2)', [receta, 'La hacemos todos y subimos la foto']);
await como(A.u);
check(/no vale/.test(await motivo('select public.comunidad_foto_receta_semana($1)', [ruta(B)])), 'la foto, en su carpeta (no en la de otro)');
const fr = await r1('select public.comunidad_foto_receta_semana($1, $2) r', [ruta(A), 'Me ha salido picante']);
check(/Ya has subido/.test(await motivo('select public.comunidad_foto_receta_semana($1)', [ruta(A, 'foto0002')])), 'una foto por persona y semana');
sem = await r1('select public.comunidad_semana() r');
check(sem.receta?.nombre === 'Pollo al curry' && Number(sem.receta.hechas) === 1 && sem.receta.yo === true && Number(sem.receta.kcal) === 520, 'Ana ve la receta, que ya la ha hecho y que va 1');
await como(C.u);
let fotos = await q(`select clase, ref, post_id, nombre, yo from public.comunidad_fotos_148() where clase = 'receta'`);
check(fotos.length === 1 && fotos[0].nombre === 'Ana L.' && !fotos[0].yo && fotos[0].post_id === fr && fotos[0].ref === receta, 'Carla ve la foto de Ana');
check((await r1('select public.comunidad_semana() r')).receta.yo === false, 'y que ella aún no la ha hecho');
await como(coach, 'aal2');
check(/subir|atletas/.test(await motivo('select public.comunidad_foto_receta_semana($1)', ['coach/foto0001.jpg'])), 'el coach no sube foto de la receta');
await q('select public.comunidad_semana_quitar($1)', ['receta']);
await como(C.u);
check((await r1('select public.comunidad_semana() r')).receta === null, 'el coach la quita');

console.log('\nLas fotos de la quedada');
const evento = async (minutos, titulo = 'Rodaje del sábado') => {
  // (sin los disparadores, que no dejan crear un evento ya empezado)
  await su(); await db.exec('set session_replication_role = replica');
  const id = (await q(`insert into public.comunidad_eventos (titulo, empieza_en, lugar) values ($1, now() + make_interval(mins => $2), 'El Retiro') returning id`, [titulo, minutos]))[0].id;
  await db.exec('set session_replication_role = default');
  return id;
};
const futuro = await evento(60);
const pasado = await evento(-60, 'Quedada en el parque');
const viejo = await evento(-60 * 24 * 4, 'La de hace cuatro días');
await su();
for (const ev of [pasado, futuro]) await q('insert into public.comunidad_evento_asistentes (evento_id, perfil_id, atleta_id, va) values ($1, $2, $3, true)', [ev, A.u, A.a]);
await como(A.u);
check(/desde que empieza hasta tres días después/.test(await motivo('select public.comunidad_foto_quedada($1, $2)', [futuro, ruta(A, 'quedada01')])), 'antes de empezar, aún no');
await su(); await q('insert into public.comunidad_evento_asistentes (evento_id, perfil_id, atleta_id, va) values ($1, $2, $3, true)', [viejo, A.u, A.a]);
await como(A.u);
check(/tres días después/.test(await motivo('select public.comunidad_foto_quedada($1, $2)', [viejo, ruta(A, 'quedada01')])), 'pasados tres días, ya no');
const fq = await r1('select public.comunidad_foto_quedada($1, $2, $3) r', [pasado, ruta(A, 'quedada01'), '¡Qué bien lo pasamos!']);
await q('select public.comunidad_foto_quedada($1, $2)', [pasado, ruta(A, 'quedada02')]);
await q('select public.comunidad_foto_quedada($1, $2)', [pasado, ruta(A, 'quedada03')]);
check(/tres fotos tuyas/.test(await motivo('select public.comunidad_foto_quedada($1, $2)', [pasado, ruta(A, 'quedada04')])), 'tres fotos por persona y quedada');
await como(C.u);
check(/tres días después/.test(await motivo('select public.comunidad_foto_quedada($1, $2)', [pasado, ruta(C, 'quedada01')])), 'Carla, que no iba, no sube');
fotos = await q(`select ref, nombre from public.comunidad_fotos_148() where clase = 'quedada'`);
check(fotos.length === 3 && fotos.every((x) => x.ref === pasado && x.nombre === 'Ana L.'), 'pero ve el álbum de la quedada');
await como(coach, 'aal2');
const fqc = await r1('select public.comunidad_foto_quedada($1, $2, $3) r', [pasado, 'coach/quedada01.jpg', 'Gracias por venir']);
check((await q('select tipo from public.comunidad_posts where id = $1', [fqc]))[0].tipo === 'aviso', 'el coach también sube (como aviso)');
await q('select public.comunidad_moderar($1, null, true)', [fq]);
await como(C.u);
check((await q(`select post_id from public.comunidad_fotos_148() where clase = 'quedada'`)).every((x) => x.post_id !== fq), 'una foto oculta por el coach no sale en el álbum');

console.log('\nDescargar mis datos, salir y la sonda');
await como(A.u);
const datos = await r1('select public.comunidad_mis_datos_148() r');
check(datos.guias_y_protocolos_compartidos.length === 2 && datos.fotos_de_quedadas.length === 3 && datos.fotos_de_quedadas[0].evento === 'Quedada en el parque'
  && datos.recetas_de_la_semana_hechas[0].receta === 'Pollo al curry', '«Descargar mis datos» lleva lo que compartió y sus fotos');
await q('select public.comunidad_salir(true)');
await su();
check((await q('select * from public.comunidad_posts where autor_id = $1', [A.u])).length === 0, 'al salir borrando lo suyo, se van sus fotos y lo que compartió');
check((await r1('select public.comunidad_148() r')) === true, 'la sonda');

console.log('\nLo puro');
check(L.tarjetaAdjunto({ tipo: 'guia', guia_id: 'x', clave: 'pectoral', titulo: 'Pectoral', subtitulo: 'Empuje' }).enlace === '#aprende/guia/pectoral'
  && L.tarjetaAdjunto({ tipo: 'protocolo', id: 'caminar', titulo: 'Caminar cada día' }).enlace === '#protocolo/caminar'
  && L.tarjetaAdjunto({ tipo: 'protocolo', id: 'alcohol', titulo: 'Alcohol' }) === null && L.tarjetaAdjunto(null) === null, 'la tarjeta de lo pegado (y nada si el protocolo no se comparte)');
check(L.textoAdjunto({ tipo: 'guia', clave: 'core', titulo: 'Core' }) === 'Guía de Aprende: Core' && L.nombreProtocoloCompartir('luz-baja') === 'Luz baja por la noche' && L.nombreProtocoloCompartir('frio') === null, 'cómo se dice sin texto, y los nombres de los protocolos');
check(L.textoHechas(0) === 'Nadie la ha hecho aún esta semana: estrénala.' && L.textoHechas(1) === 'La ha hecho 1 persona.' && L.textoHechas(3) === 'La han hecho 3 personas.'
  && L.textoHechas(1, true) === 'La has hecho tú: la primera.' && L.textoHechas(2, true) === 'La has hecho tú y 1 persona más.' && L.textoHechas(4, true) === 'La has hecho tú y 3 personas más.', 'cuántos la han hecho');
check(L.porQueValido('Por esto') && !L.porQueValido('') && L.porQueValido('', false) && !L.porQueValido('ab') && !L.porQueValido('x'.repeat(301)), 'el porqué del coach: de 3 a 300 letras (obligatorio en la guía)');
const t0 = Date.parse('2026-12-21T10:00:00+01:00'), ev0 = { empieza_en: '2026-12-21T10:00:00+01:00' };
check(!L.fotosQuedadaAbiertas(ev0, { ahora: t0 - 60e3, voy: true }) && L.fotosQuedadaAbiertas(ev0, { ahora: t0 + 60e3, voy: true }) && !L.fotosQuedadaAbiertas(ev0, { ahora: t0 + 60e3 })
  && L.fotosQuedadaAbiertas(ev0, { ahora: t0 + 3 * 864e5 - 1, coach: true }) && !L.fotosQuedadaAbiertas(ev0, { ahora: t0 + 3 * 864e5 + 1, coach: true }) && !L.fotosQuedadaAbiertas({ ...ev0, cancelado_en: 'x' }, { ahora: t0 + 60e3, coach: true }),
  'las fotos de la quedada: desde que empieza hasta tres días después, solo quien iba, organiza o el coach');
check(L.fotosDe([{ clase: 'quedada', ref: 'a' }, { clase: 'receta', ref: 'a' }, { clase: 'quedada', ref: 'b' }], 'quedada', 'a').length === 1 && L.textoFotos(1) === '1 foto' && L.textoFotos(3) === '3 fotos', 'las fotos de cada cosa');

console.log('\nEn la demo y la app');
const b8 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api8 = crearApi(b8);
const c8 = comunidad1219(api8, b8);
const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
await b8.auth.entrar('pelayo@fbe.demo', 'demo');
check(await c8.con148() === true && await api8.versionLegal() === '2026-12.85', 'la demo tiene la 148 (y la política vigente)');
const guiaDemo = (await b8.select('guias', { eq: { clave: 'pectoral' } }))[0];
const recetaDemo = (await b8.select('recetas', { eq: { para_todos: true } }))[0];
check(/entre 3 y 300/.test(await error(() => c8.ponerGuiaSemana(guiaDemo.id, ''))), 'el coach tiene que decir por qué esa guía');
await c8.ponerGuiaSemana(guiaDemo.id, 'Esta semana, el pecho');
await c8.ponerRecetaSemana(recetaDemo.id, 'La hacemos todos');
await b8.auth.salir?.();
await b8.auth.entrar('carlos@fbe.demo', 'demo');
let s8 = await c8.semana148();
check(s8.guia.titulo === 'Pectoral' && s8.guia.texto === 'Esta semana, el pecho' && !!s8.guia.post_id && s8.receta.nombre === recetaDemo.nombre && s8.receta.hechas === 0 && s8.receta.yo === false, 'Carlos ve la guía y la receta de la semana');
const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
await c8.subirFotoReceta(blob, 'Riquísima');
s8 = await c8.semana148();
check(s8.receta.hechas === 1 && s8.receta.yo === true && /Ya has subido/.test(await error(() => c8.subirFotoReceta(blob))), 'sube su foto de la receta (una por semana)');
const fotos8 = await c8.fotos148();
check(fotos8.length === 1 && fotos8[0].clase === 'receta' && fotos8[0].yo && /\.jpg$/.test(fotos8[0].foto_ruta), 'y sale en las fotos de la receta');
const g8 = await c8.compartirGuia(guiaDemo.id, '');
const pr8 = await c8.compartirProtocolo('movilidad', 'Diez minutos, cada mañana');
const posts8 = await b8.select('comunidad_posts', { in: { id: [g8, pr8] } });
check(posts8.length === 2 && posts8.some((x) => x.adjunto?.tipo === 'guia' && x.texto === null) && posts8.some((x) => x.adjunto?.titulo === 'Diez minutos de movilidad'), 'comparte una guía (sin texto) y un protocolo');
check(/no se comparte/.test(await error(() => c8.compartirProtocolo('alcohol'))), 'un protocolo que no se comparte, no');
const ev8 = (await b8.select('comunidad_eventos', {}))[0]?.id || 'x';
check(/tres días después/.test(await error(() => c8.subirFotoQuedada(ev8, blob))), 'a una quedada que aún no ha empezado (o a la que no va), no sube fotos');
const exp = await api8.exportar((await api8.miAtleta()).id);
check(!!exp && (exp.comunidad?.recetas_de_la_semana_hechas?.length === 1 && exp.comunidad?.guias_y_protocolos_compartidos?.length === 2), '«Descargar mis datos» lo lleva');

console.log('\nLa política, las novedades y los estilos');
const med = PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
check(legal.VERSION_LEGAL >= '2026-12.74' && legal.VERSION_LEGAL_SIN_148 === '2026-12.73' && /el equipo ve su título con tu nombre/.test(med) && /en el muro y en su álbum/.test(med), 'la política: la 2026-12.74 (sin la 148, la 2026-12.73), con la frase nueva');
check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.74' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260 && PN.novedadesDesde('2026-12.73', '2026-12.74').length === 1, 'y su aviso corto');
check(NOVEDADES['0.349'].atleta.length <= 3 && [...NOVEDADES['0.349'].atleta, ...NOVEDADES['0.349'].coach].every((f) => f.length <= 140), 'las novedades de la 0.349: tres frases cortas');
const css = readFileSync(new URL('../web/src/comunidad-1219.css', import.meta.url), 'utf8').split('/* (148, 20/12/2026)')[1] || '';
const ui = readFileSync(new URL('../web/src/ui/Comunidad148.jsx', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/AlEquipo148.jsx', import.meta.url), 'utf8') + readFileSync(new URL('../web/src/ui/Protocolos.jsx', import.meta.url), 'utf8');
const c48 = [...new Set([...css.matchAll(/\.(c48-[a-z0-9-]+)/g)].map((m) => m[1]))];
check(c48.length >= 20 && c48.every((k) => ui.includes(k)) && !/[^\x00-\x7F]/.test(css), 'cada clase c48- se usa en su pantalla, y el CSS es solo ASCII');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
