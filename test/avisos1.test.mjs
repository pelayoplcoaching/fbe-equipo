// Avisos y sonidos, tanda 1 (el documento «Salud, notificaciones y sonidos: propuestas para la app de iPhone», 57-99): los
// grupos de la hoja de Notificaciones y sus ejemplos, «Tus avisos», los avisos que se quitan solos al abrir su pantalla,
// los hilos del iPhone por grupo, la onda de los sonidos del descanso y dónde va cada cosa.
//   node test/avisos1.test.mjs
import { readFileSync } from 'node:fs';
import * as G from '../web/src/logica/avisos-grupos.js';
import { picos, ondaDeNotas, NOTAS_SUAVE } from '../web/src/logica/onda.js';
import { tiposAtleta, TIPOS_COACH } from '../web/src/logica/notificaciones.js';
import { cuerpoApns, GRUPO_APNS } from '../supabase/functions/enviar-notificaciones/apns.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('\nLos grupos (71) y los ejemplos (72, 81)');
{
  const gs = G.enGrupos(tiposAtleta(false));
  check(gs.map((g) => g.k).join() === 'coach,entreno,recordatorios,equipo' || gs.map((g) => g.k).join() === 'coach,entreno,recordatorios', `el atleta: De tu coach, Entreno, Recordatorios (y Equipo si tiene comunidad): ${gs.map((g) => g.nombre).join(' · ')}`);
  const todos = gs.flatMap((g) => g.tipos.map(([t]) => t));
  check(todos.length === tiposAtleta(false).length && new Set(todos).size === todos.length, 'cada tipo, en un grupo y solo en uno (ninguno se pierde)');
  check(G.enGrupos([['respuesta', 'R', ''], ['raro', 'Raro', '']]).at(-1)?.k === 'otros', 'un tipo nuevo sin grupo sale en «Otros» (no desaparece)');
  check(G.enGrupos(tiposAtleta(true), { sinCoach: true })[0]?.nombre === 'De Pelayo y de la app', 'por su cuenta: «De Pelayo y de la app»');
  const gc = G.enGrupos(TIPOS_COACH, { coach: true });
  check(gc[0]?.k === 'atletas' && gc.flatMap((g) => g.tipos).length === TIPOS_COACH.length, 'el coach: «De tus atletas» con todos los suyos');
  check(G.ejemploAviso('respuesta', { coach: 'Pelayo' }).titulo === 'Pelayo te ha escrito' && G.ejemploAviso('respuesta', { coach: null }).titulo === 'Tu coach te ha escrito', 'el ejemplo lleva el nombre de su coach (o «Tu coach»)');
  check(G.lineaEjemplo('sesion_hoy') === 'Por ejemplo: «Hoy toca Pierna A»' && G.lineaEjemplo('no-existe') === null, 'la línea de ejemplo debajo de cada tipo');
  check([...tiposAtleta(false), ...TIPOS_COACH].every(([t]) => G.ejemploAviso(t)), 'todos los tipos tienen su ejemplo');
  check(tiposAtleta(true).every(([t]) => !/coach/i.test(JSON.stringify(G.ejemploAviso(t, { coach: 'Pelayo', sinCoach: true }) || ''))) && G.ejemploAviso('cuestionario', { sinCoach: true }) === null, 'por su cuenta, ningún ejemplo nombra a «tu coach»');
  check(G.grupoDeTipo('descanso') === 'entreno' && G.grupoDeTipo('mensaje') === 'atletas' && G.grupoDeTipo('raro') === 'fbe', 'el grupo de un tipo');
}

console.log('\nLos hilos del iPhone (59)');
{
  const grupos = Object.fromEntries([...G.GRUPOS_ATLETA, ...G.GRUPOS_COACH].flatMap(([k, , , ts]) => ts.map((t) => [t, k])));
  check(Object.keys(grupos).length === Object.keys(GRUPO_APNS).length && Object.entries(grupos).every(([t, k]) => GRUPO_APNS[t] === k), 'el servidor agrupa igual que la hoja (apns.js GRUPO_APNS = avisos-grupos.js)');
  const c = cuerpoApns({ id: 'n1', tipo: 'suplementos', titulo: 'Te toca: Creatina', cuerpo: '', url: '#hoy' });
  check(c.aps['thread-id'] === 'recordatorios' && c.tipo === 'suplementos' && c.url === '#hoy', 'un suplemento va al hilo de los recordatorios, con su tipo y su destino');
  check(cuerpoApns({ titulo: 'x' }).aps['thread-id'] === 'fbe', 'sin tipo, al hilo general');
  check(/JSON\.stringify\(\{ id: n\.id, tipo: n\.tipo, titulo/.test(leer('supabase/functions/enviar-notificaciones/envio.js')), 'los del navegador llevan también su tipo (el service worker junta los mensajes de un chat por él)');
}

console.log('\n«Tus avisos» (62, 83, 84)');
{
  const lista = [
    { id: 'a', tipo: 'respuesta', cuando: '2026-12-10T09:00:00Z' },
    { id: 'b', tipo: 'habitos', cuando: '2026-12-10T19:00:00Z' },
    { id: 'c', tipo: 'semana', cuando: '2026-12-08T07:00:00Z' },
    { id: 'd', tipo: 'checkin', cuando: '2026-11-01T07:00:00Z' },
  ];
  const d = G.avisosPorDia(lista, { visto: '2026-12-10T12:00:00Z', hoy: '2026-12-10', desde: '2026-11-11' });
  check(d.length === 2 && d[0].dia === '2026-12-10' && d[0].esHoy && d[0].avisos.map((x) => x.id).join() === 'b,a', 'por días, el más reciente primero (y dentro de cada día, el último arriba)');
  check(d[0].avisos[0].nuevo && !d[0].avisos[1].nuevo && !d[1].avisos[0].nuevo, 'nuevos: solo los que llegaron después de la última vez que los miró');
  check(!d.some((g) => g.avisos.some((x) => x.id === 'd')), 'los de hace más de 30 días no salen');
  check(d[0].avisos[0].grupo === 'recordatorios' && d[1].avisos[0].grupo === 'coach', 'cada uno con su grupo (su icono y su color)');
  check(G.avisosPorDia(lista, { visto: null, hoy: '2026-12-10' }).every((g) => g.avisos.every((x) => !x.nuevo)), 'la primera vez, ninguno marcado como nuevo');
}

console.log('\nLos avisos que se quitan solos (57)');
{
  check(G.destinoQueLimpia('#mensajes') === '#mensajes' && G.destinoQueLimpia('#semana') === '#semana' && G.destinoQueLimpia('#mensajes/0f8fad5b-d9cb-469f-a165-70867728950e') === '#mensajes/0f8fad5b-d9cb-469f-a165-70867728950e',
    'al abrir Mensajes, la semana o una conversación, se quitan los suyos');
  check(G.destinoQueLimpia('#hoy') === null && G.destinoQueLimpia('#hoy/rutina') === null && G.destinoQueLimpia('') === null && G.destinoQueLimpia('#mensajes/<x>') === null, 'Hoy no (ahí van los recordatorios de lo que aún falta) ni nada raro');
  const app = leer('web/src/ui/App.jsx');
  const re = /location\.hash\) \|\| !\/\^#\(([a-z|]+)\)\\b\//.exec(app) || /\/\^#\(([a-z|]+)\)\\b\/\.test\(location\.hash\)/.exec(app);
  check(re && re[1].split('|').sort().join() === [...G.RUTAS_QUE_LIMPIAN].sort().join(), 'App.jsx mira la misma lista antes de pedir el trozo');
  check(/import\('\.\/quitar-avisos\.js'\)/.test(app) && /addEventListener\('hashchange', limpiar\)/.test(app), 'se pide aparte, al cambiar de pantalla y al volver a la app');
  const sw = leer('web/sw.js'), qa = leer('web/src/ui/quitar-avisos.js');
  check(/e\.data\.tipo === 'quitar-avisos'/.test(sw) && /n\.data && n\.data\.url === url\) n\.close\(\)/.test(sw), 'en la web, el service worker cierra los que llevan a esa pantalla');
  check(/getDeliveredNotifications/.test(qa) && /removeDeliveredNotifications\(\{ notifications: fuera \}\)/.test(qa) && /postMessage\(\{ tipo: 'quitar-avisos', url: destino \}\)/.test(qa), 'en el iPhone, los del iPhone; en la web, se lo pide al service worker');
}

console.log('\nLa hoja, aparte (y lo que lleva)');
{
  const n = leer('web/src/ui/Notificaciones.jsx'), h = leer('web/src/ui/NotificacionesHoja.jsx');
  check(/perezoso\(\(\) => import\('\.\/NotificacionesHoja\.jsx'\), 'HojaNotificaciones'/.test(n) && !/function HojaNotificaciones/.test(n), 'la hoja va en su trozo (antes iba entera al abrir la app)');
  check(/esApp\(\) \? \/\^prompt\/\.test\(permisoAvisos\(\) \|\| ''\)/.test(n), '(65) la tarjeta de Hoy sale también en la app de iPhone (allí no hay window.Notification)');
  check(/ntf-tarjeta-ejemplos/.test(n) && /'Hoy toca Día 1', '¿Haces el check-in\?'/.test(n), '(65) con tres ejemplos de lo que llega');
  check(/enGrupos\(tipos, \{ coach, sinCoach: suyo \}\)/.test(h) && /function FilaTipo/.test(h) && /lineaEjemplo\(t/.test(h), '(71, 81) por grupos, con su ejemplo');
  check(/export function MaquetaAviso/.test(h) && /aria-expanded=\{ver \? 'true' : 'false'\}/.test(h), '(72) «Ver» enseña cómo llega en la pantalla bloqueada');
  check(/export function EsferaSilencio/.test(h) && /onPointerDown=\{empezar\(cual\)\}/.test(h) && /id="nt-desde"/.test(h) && /id="nt-hasta"/.test(h), '(73, 74) la esfera del «no molestar», que se arrastra, y las horas debajo');
  check(/ntf-campana-suena/.test(h) && /sonarFBE\('ui', \{\}, \{ forzar: true \}\)/.test(h), '(75) la campana suena una vez al activarlas');
  check(/PASOS_BLOQUEO/.test(h) && /class="ntf-pasos"/.test(h), '(76) bloqueadas, los pasos dibujados');
  check(/data-este=\{s\.endpoint === esta/.test(h) && /Este \{disp === 'iPhone'/.test(h), '(77) cada móvil con su icono y «Este móvil» delante');
  check(/setPrueba\(true\)/.test(h) && /La de prueba, en tu pantalla bloqueada/.test(h), '(78) la de prueba, también dentro de la app');
  check(/export function HojaTusAvisos/.test(h) && /api\.ultimasNotificaciones\(120\)/.test(h) && /CLAVE_VISTO = 'fbe-avisos-visto'/.test(h), '(62, 84) «Tus avisos», con los nuevos desde la última vez');
  check(/cols: 'id,tipo,titulo,cuerpo,url,/.test(leer('web/src/datos/api.js')), 'y cada uno lleva a su sitio (se lee también su destino)');
}

console.log('\nSonidos (91, 93, 94, 95)');
{
  const s = ondaDeNotas(NOTAS_SUAVE, 20);
  check(s.length === 20 && Math.max(...s) === 1 && s[0] === 1 && s[9] > 0.8 && s[19] < 0.1, 'el pitido suave: dos golpes que se apagan');
  const p = picos(Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i / 3) * (i < 2000 ? 1 : 0.25)), 8);
  check(p.length === 8 && p[0] === 1 && p[7] < 0.3, 'un sonido grabado: el pico de cada tramo, el más alto a 1');
  check(picos(null, 5).join() === '0,0,0,0,0' && ondaDeNotas([], 3).join() === '0,0,0', 'sin datos, plano (no falla)');
  const aj = leer('web/src/ui/Ajustes.jsx'), sv = leer('web/src/ui/SonidoVista.jsx'), ps = leer('web/src/ui/PruebaSonido.jsx');
  check(/<OndaSonido k=\{a\.sonidoDescanso\} toque=\{toque\} \/>/.test(aj) && /class="aj-probar-aro"/.test(aj), '(91) el sonido elegido con su onda, que avanza mientras suena, y el anillo de «Probar»');
  check(/<PerfilesSonido perfil=\{perfil\}/.test(aj) && /Imagen id=\{`sonido-perfil-\$\{k\}`\}/.test(sv) && /every\(\(k\) => hayImagen\(`sonido-perfil-\$\{k\}`\)\)/.test(sv) && /: <DibujoPerfil k=\{k\} \/>/.test(sv) && /role="group" aria-label="Cuánto suena la app"/.test(sv), '(93) los perfiles, como tarjetas con su ilustración (solo si están las tres; si no, sus ondas dibujadas)');
  check((aj.match(/<Volumen id=/g) || []).length === 2 && /alSoltar=\{\(\) => tocarSonido\(\)\}/.test(aj) && /--d:\$\{d\}/.test(sv), '(94) los volúmenes suenan al soltarlos y marcan el de serie');
  check(/class="ps-medidor"/.test(ps) && /if \(n\) setGolpe/.test(ps), '(95) «¿Se oye bien?» con su medidor');
  const css = leer('web/src/sonido.css');
  check(/prefers-reduced-motion: no-preference\) \{\n  \.aj-onda-avance/.test(css) && /prefers-reduced-motion: no-preference\) \{\n  \.aj-probar-aro circle/.test(css) && /prefers-reduced-motion: no-preference\) \{\n  \.ps-barra\.ps-on/.test(css), '(99) con «reducir movimiento», nada se anima');
}

console.log('\nSalud 43: en la revisión semanal');
{
  const r = leer('web/src/ui/coach/RevisionSemanal.jsx');
  check(/function SaludRevision\(\{ descanso \}\)/.test(r) && /f\.progreso\?\.descanso && <SaludRevision descanso=\{f\.progreso\.descanso\} \/>/.test(r) && /descanso\.sueno\?\.fuente === 'salud'/.test(r), 'en la fila de cada atleta, su semana de Salud con sus iconos (solo si el sueño o los pasos llegan del iPhone)');
}

console.log('\nLos estilos');
{
  const css = leer('web/src/notificaciones.css');
  check(!/[^\x00-\x7F]/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')) && !/infinite/.test(css) && /prefers-reduced-motion: no-preference/.test(css), 'en ASCII, nada que se mueva sin parar y lo que se mueve, solo sin «reducir movimiento»');
  const sinKf = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const sueltas = [...sinKf.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((x) => !x.startsWith('@') && !x.includes(':not(#n)'));
  check(sueltas.length === 0, `cada regla con :not(#n) (no se queda en el común)${sueltas.length ? `: ${sueltas.slice(0, 3)}` : ''}`);
  const main = leer('web/src/main.jsx');
  check(main.indexOf("'./notificaciones.css'") > main.indexOf("'./salud.css'") && main.indexOf("'./notificaciones.css'") < main.indexOf("'./imagenes.css'"), 'se carga pronto, detrás de salud.css');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
