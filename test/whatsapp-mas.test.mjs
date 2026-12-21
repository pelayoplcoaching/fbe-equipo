// (21/12/2026) El chat más como WhatsApp, tanda 1 (doc del proyecto «claude/propuesta-whatsapp-pegatinas.md», W1-W7):
// las pegatinas (catálogo, recientes y favoritas, buscar, sugerencias, la base con la 154 en PGlite, la API y la demo), las
// listas y citas del formato, los emojis animados y los dos toques.
// Uso: node test/whatsapp-mas.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

const P = await import('../web/src/logica/pegatinas.js');
const B = await import('../web/src/logica/pegatina-base.js');
const { tokensFormato, textoPlano } = await import('../web/src/logica/formato.js');
const { animEmoji, nuevoPendiente, conPendientes, reenviable } = await import('../web/src/logica/chat.js');
const { extractoCita, puedeEditar } = await import('../web/src/logica/mensajes.js');
const { MIGRACION_ULTIMA } = await import('../web/src/datos/migracion.js');

console.log('El catálogo de pegatinas');
check(P.PEGATINAS_FBE.length === 200 && P.GRUPOS_PEGATINA.length === 20, '200 pegatinas del lobo en 20 grupos');
check(P.PEGATINAS_FBE.every((p, i) => p.k === `p${String(i + 1).padStart(3, '0')}` && p.t && P.GRUPOS_PEGATINA.some((g) => g.k === p.g) && p.e), 'cada una con su clave (p001…p200), lo que pone, su grupo y sus emojis');
check(new Set(P.PEGATINAS_FBE.map((p) => p.t)).size === 200, 'ninguna repite lo que pone');
{
  const doc = readFileSync(new URL('../web/src/datos/pegatinas-catalogo.js', import.meta.url), 'utf8');
  const j = JSON.parse(doc.slice(doc.indexOf('/* CATALOGO */') + 14, doc.indexOf('/* FIN */')));
  check(j.pegatinas.length === 200, 'el catálogo se lee como JSON entre sus marcas (scripts/pegatinas.py lo usa para rotular)');
}
const VETADAS = /bikini|cerveza|alcohol|vino|kilo de m[aá]s|gord|flac|dieta|peso corporal|b[aá]scula/i;
check(P.PEGATINAS_FBE.every((p) => !VETADAS.test(p.t)), 'nada de marcas, alcohol, cuerpo, peso ni dieta en lo que ponen');
check(P.CLASICAS.length === 6 && P.CLASICAS.map((c) => c.t).join('|') === 'PR|A tope|Semana completa|Constancia|Vamos|Día de pierna', 'las seis clásicas de la Comunidad, con su texto');
check(P.pegatinaValida('p001') && P.pegatinaValida('p200') && !P.pegatinaValida('p201') && !P.pegatinaValida('p000') && P.pegatinaValida('c-pr') && !P.pegatinaValida('c-otra') && P.pegatinaValida('t4') && !P.pegatinaValida('t5') && !P.pegatinaValida(null),
  'qué clave vale (y existe)');
check(B.RE_PEGATINA.source === '^(p[0-9]{3}|c-[a-z_]{2,24}|t[1-4])$' && leer('supabase/migraciones/154_pegatinas_chat.sql').includes("pegatina ~ '^(p[0-9]{3}|c-[a-z_]{2,24}|t[1-4])$'"), 'la forma de la clave, igual en la app y en la base');
check(P.rotuloPegatina('p035') === '+2,5 kg' && P.rotuloPegatina('c-dia_pierna') === 'Día de pierna' && P.rotuloPegatina('t2', '  Hola  ') === 'Hola' && P.rotuloPegatina('x') === null, 'lo que pone cada una');
check(JSON.stringify(P.textoParaPegatina('  ¡Vamos,   Marta!  ')) === '{"texto":"¡Vamos, Marta!"}' && P.textoParaPegatina('').error && P.textoParaPegatina('a\nb\nc\nd').error && P.textoParaPegatina('x'.repeat(41)).error && P.textoParaPegatina('x'.repeat(40)).texto,
  'una de texto: sin espacios de más, de 1 a 40 letras y 3 líneas como mucho');

console.log('Buscar, sugerir, recientes y favoritas');
check(P.buscarPegatinas('pierna').map((p) => p.t).join('|') === 'Día de pierna|Pierna, siempre', 'por palabra (sin tildes ni signos)');
check(P.buscarPegatinas('cafe').length === 0 && P.buscarPegatinas('descanso').some((p) => p.t === 'El descanso también entrena') && P.buscarPegatinas('descanso').some((p) => p.g === 'descanso'), 'en lo que pone o en el nombre de su grupo');
check(P.buscarPegatinas('🎄').map((p) => p.t).join() === '¡Feliz Navidad!' && P.buscarPegatinas('💪').length >= 8, 'o por emoji');
check(P.sugerenciasPorEmoji('💪', P.PEGATINAS_FBE).length === 3 && P.sugerenciasPorEmoji('💪', []).map((p) => p.t).join() === 'Vamos', 'un emoji solo: hasta tres; sin imágenes aún, las clásicas');
check(P.sugerenciasPorEmoji('hola', P.PEGATINAS_FBE).length === 0 && P.sugerenciasPorEmoji('💪 hola', P.PEGATINAS_FBE).length === 0 && P.sugerenciasPorEmoji('', P.PEGATINAS_FBE).length === 0, 'con letras, nada');
check(P.conImagen({}).length === 0 && P.conImagen({ p001: {}, p035: {} }).map((p) => p.k).join() === 'p001,p035', 'en el panel, solo las del lobo que ya tienen imagen');
{
  const m = new Map(); const alm = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  P.apuntarRecientePeg(alm, 'u1', 'p001'); P.apuntarRecientePeg(alm, 'u1', 'c-pr'); P.apuntarRecientePeg(alm, 'u1', 'p001'); P.apuntarRecientePeg(alm, 'u1', 't1');
  check(P.leerRecientesPeg(alm, 'u1').join() === 'p001,c-pr' && P.leerRecientesPeg(alm, 'u2').length === 0, 'recientes: la última primero, sin repetir, sin las de texto, por cuenta');
  for (let i = 1; i <= 30; i++) P.apuntarRecientePeg(alm, 'u1', `p${String(i).padStart(3, '0')}`);
  check(P.leerRecientesPeg(alm, 'u1').length === P.MAX_RECIENTES_PEG, `como mucho ${P.MAX_RECIENTES_PEG}`);
  P.alternarFavoritaPeg(alm, 'u1', 'p010'); P.alternarFavoritaPeg(alm, 'u1', 'c-vamos');
  check(P.leerFavoritasPeg(alm, 'u1').join() === 'c-vamos,p010', 'favoritas: se añaden');
  P.alternarFavoritaPeg(alm, 'u1', 'p010');
  check(P.leerFavoritasPeg(alm, 'u1').join() === 'c-vamos' && P.alternarFavoritaPeg(alm, 'u1', 't1').join() === 'c-vamos', 'y se quitan; las de texto, nunca');
  m.set('fbe-peg-fav:u1', '["p999","<x>",3,"c-pr"]');
  check(P.leerFavoritasPeg(alm, 'u1').join() === 'c-pr', 'lo guardado raro se ignora');
}

console.log('En el chat (lógica)');
const pend = nuevoPendiente({ perfil: 'u', atletaId: 'a', autor: 'atleta', texto: '¡Vamos!', pegatina: 'p001' });
check(pend.pegatina === 'p001' && !('pegatina' in nuevoPendiente({ perfil: 'u', atletaId: 'a', autor: 'atleta', texto: 'x', pegatina: '<x>' })), 'la bandeja de salida guarda la pegatina (solo si tiene la forma)');
const mezcla = conPendientes([], [pend], { perfil: 'u', atletaId: 'a' });
check(mezcla[0].pegatina === 'p001' && mezcla[0].pendiente, 'y sale en el chat al momento, con su ⏱');
check(extractoCita({ texto: '¡Vamos!', pegatina: 'p001' }) === 'Pegatina: ¡Vamos!' && extractoCita({ texto: 'Hola', pegatina: 'x' }) === 'Hola' && extractoCita({ texto: '¡Vamos!', pegatina: 'p001', eliminado_en: 'x' }).startsWith('🚫'),
  'en una cita y en la lista: «Pegatina: …»');
const ahora = Date.now();
check(!puedeEditar({ autor: 'a', pegatina: 't1', texto: 'x', creado_en: new Date(ahora).toISOString() }, 'a', ahora) && puedeEditar({ autor: 'a', texto: 'x', creado_en: new Date(ahora).toISOString() }, 'a', ahora), 'una pegatina no se edita');
check(!reenviable({ id: 'm', autor: 'coach', texto: 'x', pegatina: 'p001' }, 'coach') && reenviable({ id: 'm', autor: 'coach', texto: 'x' }, 'coach'), 'ni se reenvía (llegaría como texto)');

console.log('Listas y citas (W5)');
const tk = tokensFormato('Hoy:\n- *sentadilla* 3x5\n* peso muerto\n1. calentar\n12. series\n> lo dijo el coach\nfin');
check(tk.map((x) => x.t).join() === 'texto,vineta,vineta,num,num,cita,texto' && tk[1].hijos[0].t === 'negrita' && tk[3].n === 1 && tk[4].n === 12, '«- », «* », «1. » y «> » al principio de una línea; dentro, el formato de siempre');
check(tokensFormato('5 - 3 = 2').length === 1 && tokensFormato('-1 grado')[0].t === 'texto' && tokensFormato('1.5 kg')[0].t === 'texto' && tokensFormato('->')[0].t === 'texto', 'en medio de una línea, o sin el espacio, no');
check(tokensFormato('- ')[0].t === 'texto' && tokensFormato('```\n- a\n```')[0].t === 'mono', 'una raya sola no es una lista; dentro de un ``` tampoco');
check(textoPlano('Hoy:\n- a\n- b\nfin') === 'Hoy:\na\nb\nfin' && textoPlano('hola\nqué tal') === 'hola\nqué tal' && textoPlano('- a') === 'a', 'sin las marcas, una línea por elemento (citas, vista previa, búsqueda)');
check(/x\.t === 'vineta' \|\| x\.t === 'num' \|\| x\.t === 'cita'/.test(leer('web/src/ui/Enlaces.jsx')) && /\.fmt-vineta[^{]*::before \{ content: "\\2022"/.test(leer('web/src/mensajes-a.css')), 'se pintan con su viñeta, su número o su raya');

console.log('Emojis animados (W4) y dos toques (W7)');
check(['❤️', '💪🏽', '👍', '🍎', 'hola', '😂😂'].map(animEmoji).join() === 'late,agita,sube,salta,,agita', 'cada emoji solo, con su movimiento');
{
  const css = leer('web/src/mensajes-a.css');
  const w4 = css.slice(css.indexOf('/* W4 emojis animados'));
  check(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.emo-late/.test(w4) && ['late', 'agita', 'sube'].every((k) => new RegExp(`@keyframes emo-${k} \\{[^\\n]*100%[^\\n]*\\}`).test(w4) || new RegExp(`@keyframes emo-${k} \\{ 0%, 100%`).test(w4)), 'solo sin «reducir movimiento», una vez, y acaban en su sitio');
  const chat = leer('web/src/ui/Chat.jsx');
  check(/emojis && nueva \? `burbuja-texto \$\{CLASE_ANIM\[animEmoji\(c\.texto\)\]/.test(chat), 'solo el que llega con el chat abierto');
  check(/e\?\.type === 'pointerup' && alDobleToque && !g\.activo && !g\.largo && !g\.control && g\.tipo !== 'mouse' && \(g\.mov \|\| 0\) < 10/.test(chat) && /ahora - d\.t < 320/.test(chat), 'dos toques: con el dedo, sin moverse ni mantener, fuera de un botón, en menos de un tercio de segundo');
  check(/leerAjustes\(\)\.dobleToque \?\? '💪'/.test(chat) && /=== e\) \{ vibrar\('chat-reaccion'/.test(chat), 'con tu emoji de Ajustes (💪 de serie); si ya era esa, se queda');
  check(/dobleToque: '💪'/.test(leer('web/src/ui/ajustes.js')) && /titulo="Dos toques en un mensaje"/.test(leer('web/src/ui/Ajustes.jsx')) && /if \(v !== null\) cambiar\('dobleToque', v\)/.test(leer('web/src/ui/Ajustes.jsx')), 'en Ajustes: 💪, ❤️, 👍, 🔥 o «No»');
  check(/x\.ultSeg = Math\.floor\(s\)/.test(leer('web/src/ui/chat/NotaVoz.jsx')) && !/x\.tic = Math\.floor/.test(leer('web/src/ui/chat/NotaVoz.jsx')), '(arreglo) la nota de voz ya no pierde su reloj a 10 s del final');
}

console.log('El panel y la burbuja');
{
  const chat = leer('web/src/ui/Chat.jsx');
  const pan = leer('web/src/ui/chat/Pegatinas.jsx');
  check(/api\.pegatinas154\?\.\(\)/.test(chat) && /con154 && !editando && vistaPanel === 'pegatinas' \? <PanelPegatinas/.test(chat), 'el panel de pegatinas, solo si la base tiene la 154 (y no al editar)');
  check(/salida\.encolar\(\{ atletaId, autor: yo, texto: t, respondeA: cita\?\.id \|\| null, pegatina: k \}\)/.test(chat), 'una pegatina sale por la bandeja de salida (con la cita, si la hay)');
  check(/soloEmojis\(texto\) === 1 && <SugerenciasPegatina/.test(chat), 'las sugerencias, con un emoji solo en el cuadro');
  check(/peg \? <DibujoPegatina k=\{c\.pegatina\} texto=\{c\.texto\}/.test(chat) && /const emojis = !peg &&/.test(chat), 'en el chat se pinta la pegatina (no el texto ni el emoji grande)');
  check(/'favorita-peg', 'estrella'/.test(chat), 'su menú: «Añadir a tus pegatinas favoritas»');
  check(/alt=\{`Pegatina: \$\{rotulo\}`\}/.test(pan) && /role="img" aria-label=\{`Pegatina: \$\{rotulo\}`\}/.test(pan) && /aria-label=\{`Mandar la pegatina «\$\{p\.t\}»/.test(pan), 'cada una con su nombre para VoiceOver');
  check(/role="tablist" aria-label="Grupos de pegatinas" onKeyDown=\{tecla\}/.test(pan), 'los grupos se recorren con las flechas');
  check(!/\.pegatina\b/.test(leer('web/src/mensajes-a.css')), 'sus estilos, con su propio prefijo (chp-)');
  check(existsSync(new URL('../web/src/datos/imagenes-pegatinas.json', import.meta.url)) && leer('scripts/build.mjs').includes("'imagenes-pegatinas.json'"), 'sus imágenes se copian con la construcción');
  check(/export function Pegatina\(/.test(leer('web/src/ui/pegatina-svg.jsx')) && /import \{ Pegatina, DIBUJOS \} from '\.\/pegatina-svg\.jsx'/.test(leer('web/src/ui/CelebracionEquipo.jsx')), 'las clásicas, compartidas con la Comunidad');
}

console.log('En la base (PGlite, 154)');
check(MIGRACION_ULTIMA >= 154, 'la app pide la 154 (o una posterior)');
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
await como(ana);
check((await q('select public.pegatinas_154() r'))[0].r === true, 'pegatinas_154() dice que está');
const p1 = (await q(`insert into public.comentarios (atleta_id, autor, texto, pegatina) values ($1, 'atleta', '¡Vamos!', 'p001') returning id, pegatina`, [atA]))[0];
check(p1.pegatina === 'p001', 'Ana manda una pegatina');
check(/comentarios_pegatina_valida/.test(await motivo(`insert into public.comentarios (atleta_id, autor, texto, pegatina) values ($1, 'atleta', 'x', 'p1000')`, [atA])), 'una clave sin la forma, no');
check(/entre 1 y 40 letras/.test(await motivo(`insert into public.comentarios (atleta_id, autor, texto, pegatina) values ($1, 'atleta', $2, 't1')`, [atA, 'x'.repeat(41)])), 'una de texto, de 40 letras como mucho');
check(/3 líneas/.test(await motivo(`insert into public.comentarios (atleta_id, autor, texto, pegatina) values ($1, 'atleta', $2, 't1')`, [atA, 'a\nb\nc\nd'])), 'y 3 líneas como mucho');
check((await q(`insert into public.comentarios (atleta_id, autor, texto, pegatina) values ($1, 'atleta', 'Hola\nMarta', 't3') returning pegatina`, [atA]))[0].pegatina === 't3', 'una de texto que cabe, sí');
check(/no se edita/.test(await motivo(`update public.comentarios set texto = 'Otra' where id = $1`, [p1.id])), 'no se edita');
check(/no se cambia/.test(await motivo(`update public.comentarios set pegatina = 'p002' where id = $1`, [p1.id])), 'ni se cambia por otra');
await como(coach);
check(/suelta en el chat/.test(await motivo(`insert into public.comentarios (atleta_id, autor, texto, pegatina, enviar_en) values ($1, 'coach', 'x', 'p001', now() + interval '1 day')`, [atA])), 'no se programa');
check((await q(`update public.comentarios set leido_en = now() where id = $1 returning leido_en`, [p1.id]))[0]?.leido_en != null, 'el coach la lee, como cualquier mensaje');
await como(ana);
const r = await motivo('select public.comentario_eliminar($1)', [p1.id]);
await su();
const tras = (await q('select pegatina, eliminado_en, texto from public.comentarios where id = $1', [p1.id]))[0];
check(r === '' ? tras.pegatina === null && tras.eliminado_en !== null : /comentario_eliminar/.test(r), `eliminada para todos, se va con el resto${r ? ` (${r.slice(0, 60)})` : ''}`);
check((await q(`select count(*)::int n from public.fbe_migraciones where numero = 154`))[0].n === 1, 'y queda apuntada');

console.log('La API y la demo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const atl = (await api.atletas())[0];
  check(await api.pegatinas154() === true, 'la demo tiene la 154');
  const m = await api.enviarMensaje(atl.id, { texto: '¡Vamos!', autor: 'coach', pegatina: 'p001', clienteId: '11111111-1111-4111-8111-111111111111' });
  check(m.pegatina === 'p001' && m.texto === '¡Vamos!', 'una pegatina entra con su clave y lo que pone');
  const t = await api.enviarMensaje(atl.id, { texto: '  Mañana,   pierna  ', autor: 'coach', pegatina: 't2' });
  check(t.pegatina === 't2' && t.texto === 'Mañana, pierna', 'una de texto, limpia');
  let e = ''; try { await api.enviarMensaje(atl.id, { texto: 'x', autor: 'coach', pegatina: 'p9999' }); } catch (x) { e = x.message; }
  check(/no existe/.test(e), 'una clave rara, no');
  e = ''; try { await api.editarMensaje(m.id, 'Otro'); } catch (x) { e = x.message; }
  check(/no se edita/.test(e), 'en la demo tampoco se edita');
  const sinPeg = (await api.enviarMensaje(atl.id, { texto: 'Hola', autor: 'coach' }));
  check(sinPeg.pegatina === null, 'un mensaje normal, sin pegatina');
  // sin la 154: la API manda el texto sin la clave (el panel no se ofrece, pero si algo llega, no se pierde)
  const sin = crearApi({ ...b, rpc: async (n, a) => { if (n === 'pegatinas_154') throw new Error('Could not find the function public.pegatinas_154'); return b.rpc(n, a); },
    insert: async (tb, filas) => { if (tb === 'comentarios' && filas.some((f) => 'pegatina' in f)) throw new Error('column "pegatina" of relation "comentarios" does not exist'); return b.insert(tb, filas); } });
  check(await sin.pegatinas154() === false, 'sin la 154, la app lo sabe');
  const m2 = await sin.enviarMensaje(atl.id, { texto: '¡Vamos!', autor: 'coach', pegatina: 'p001' });
  check(m2.texto === '¡Vamos!' && !m2.pegatina, 'y lo que se mande sale como texto');
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
