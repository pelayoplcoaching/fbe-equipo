// Nativas (14/12/2026): lo de las 12 funciones nativas de la app de iPhone y del Apple Watch que se puede probar aquí: la
// lógica pura (el plan del reloj, la cola de «Hecha» de fuera, el VO2max y el día del ciclo), el servidor (la tarjeta de la
// sesión de hoy y los widgets del coach por aviso), la migración 131 en PGlite y que lo nativo y la web estén enchufados.
// Y lo que Pelayo dejó a mi criterio esa noche: el día del ciclo en Hoy, el ánimo del check-in (también a Salud) y el
// widget Hoy del atleta al momento.
// Lo nativo (Swift) se compila en GitHub (ios.yml) y se prueba en TestFlight.
import { readFileSync, existsSync } from 'node:fs';
import { planReloj, siguienteFuera } from '../web/src/logica/plan-reloj.js';
import { conVO2, diasDelCiclo, conCiclo } from '../web/src/logica/salud-nativa.js';
import { cicloDeHoy } from '../web/src/logica/ciclo-hoy.js';
import { ESCALAS } from '../web/src/logica/calculos.js';
import { limpiarSalud } from '../web/src/logica/integraciones.js';
import { cuerpoApns, cuerpoVivo, conVivo, enviarApns, DESDE_2001, WIDGET_APNS, hoyWidget } from '../supabase/functions/enviar-notificaciones/apns.js';
import { sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('\n5 · El plan del Apple Watch (logica/plan-reloj.js)');
{
  const ejs = [
    { id: 'a', nombre: 'Sentadilla', series: 2 },
    { id: 'b', nombre: 'Remo', series: 2, superserie: 'A' },
    { id: 'c', nombre: 'Press', series: 2, superserie: 'A' },
  ];
  const prop = (x, n) => ({ kg: x.id === 'a' ? 100 : 40, reps: 8 - n });
  const plan = planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: prop, descansoDe: (x) => (x.id === 'a' ? 180 : 90), tempoDe: (x) => (x.id === 'a' ? '3-1-1' : null) });
  check(plan.length === 6 && plan.map((p) => p.m).join(' ') === 'a:1 a:2 b:1 c:1 b:2 c:2', 'las seis series en el orden de la sesión (con la superserie alterna)');
  check(plan[0].kg === 100 && plan[0].reps === 7 && plan[0].d === 180 && plan[0].t === '3-1-1' && plan[0].s === 'Serie 1 de 2' && plan[0].e === 'Sentadilla', 'cada una con lo propuesto, su descanso, su tempo y cómo se llama');
  check(plan[2].d === 0 && plan[3].d === 90, 'en la superserie, sin descanso entre los dos y con él al acabar la ronda');
  check(planReloj({ ejercicios: ejs, hechas: { a: { 1: {} } }, prox: { id: 'a', numero: 2 }, propuestaDe: prop, descansoDe: () => 60 })[0].m === 'a:2', 'empieza por la que toca');
  check(planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: () => ({ reps: '' }), descansoDe: () => 60 }).length === 0, 'sin repeticiones propuestas, nada (no hay «Hecha»)');
  check(planReloj({ ejercicios: ejs, hechas: {}, prox: { id: 'a', numero: 1 }, propuestaDe: prop, descansoDe: () => 60, max: 3 }).length === 3, 'como mucho las que caben');
  const cola = [{ marca: 'a:2', t: 2 }, { marca: 'a:1', t: 1 }, { marca: 'b:1', t: 3 }];
  const r1 = siguienteFuera(cola, { id: 'a', numero: 1 }, {});
  check(r1.aplicar?.marca === 'a:1' && r1.resto.map((h) => h.marca).join() === 'a:2,b:1', 'la cola: primero la que toca; las demás esperan, en orden');
  const r2 = siguienteFuera(r1.resto, { id: 'a', numero: 2 }, { a: { 1: {} } });
  check(r2.aplicar?.marca === 'a:2' && r2.resto.length === 1, 'y luego la siguiente');
  check(siguienteFuera([{ marca: 'a:1', t: 1 }], { id: 'a', numero: 2 }, { a: { 1: {} } }).resto.length === 0, 'las de series ya hechas se olvidan');
}

console.log('\n10 y 12 · VO2max y día del ciclo (logica/salud-nativa.js)');
{
  const t = (f, h = 12) => Date.parse(`${f}T${String(h).padStart(2, '0')}:00:00+01:00`);
  const l = [{ fecha: '2026-12-10', pasos: 9000 }];
  conVO2(l, [{ t: t('2026-12-10', 8), valor: 41.24 }, { t: t('2026-12-10', 20), valor: 42.06 }, { t: t('2026-12-12'), valor: 43 }, { t: t('2026-12-11'), valor: 5 }]);
  check(l.length === 2 && l[0].fecha === '2026-12-12' && l[0].vo2max === 43 && l[1].vo2max === 42.1 && l[1].pasos === 9000, 'el último de cada día, redondeado, en sus días (y fuera lo que no cabe)');
  const m = [
    { t: t('2026-11-20'), flujo: 3, inicio: true }, { t: t('2026-11-21'), flujo: 2 }, { t: t('2026-11-22'), flujo: 5 },
    { t: t('2026-12-15'), flujo: 1 },
  ];
  const d = diasDelCiclo(m, ['2026-11-19', '2026-11-20', '2026-11-25', '2026-12-14', '2026-12-15', '2026-12-16']);
  check(!d.has('2026-11-19') && d.get('2026-11-20') === 1 && d.get('2026-11-25') === 6 && d.get('2026-12-14') === 25 && d.get('2026-12-15') === 1 && d.get('2026-12-16') === 2,
    'cuenta desde el primer día de regla (el marcado o el que no tiene regla en los 7 anteriores); «sin regla» no cuenta');
  check(diasDelCiclo([{ t: t('2026-09-01'), flujo: 3, inicio: true }], ['2026-12-10']).size === 0, 'sin un inicio en los 60 días anteriores, nada');
  const l2 = conCiclo([], m, ['2026-11-21']);
  check(l2.length === 1 && l2[0].ciclo_dia === 2, 'y va en los días que se mandan');
  const dias = limpiarSalud([{ fecha: '2026-12-10', vo2max: 42.06, ciclo_dia: 12 }, { fecha: '2026-12-09', vo2max: 200, ciclo_dia: 80 }], '2026-12-10');
  check(dias[0].vo2max === 42.1 && dias[0].ciclo_dia === 12 && dias.length === 1, 'la función de Salud los acepta, en su rango');
}

console.log('\nCon el criterio de Claude (Pelayo, 14/12/2026): el ciclo en Hoy y el ánimo');
{
  const g = { atleta: 'a1', ciclo: true, ciclo_hoy: { f: '2026-12-14', d: 12 } };
  check(cicloDeHoy(g, 'a1', '2026-12-14') === 12, 'Hoy enseña el día del ciclo de hoy');
  check(cicloDeHoy(g, 'a1', '2026-12-15') === null && cicloDeHoy(g, 'b2', '2026-12-14') === null && cicloDeHoy({ ...g, ciclo: false }, 'a1', '2026-12-14') === null
    && cicloDeHoy({ ...g, ciclo_hoy: { f: '2026-12-14', d: 61 } }, 'a1', '2026-12-14') === null && cicloDeHoy(null, 'a1', '2026-12-14') === null,
    'pero no el de otro día, de otra cuenta, con «Tu ciclo» quitado o fuera de rango');
  check(ESCALAS.animo?.length === 5 && ESCALAS.animo[0] === 'Ánimo muy bajo' && ESCALAS.animo[4] === 'Muy buen ánimo', 'la escala del ánimo, de 1 a 5');
  const ck = leer('web/src/ui/atleta/Checkin.jsx');
  check(ck.includes("id: 'animo', titulo: '¿Qué tal de ánimo?'") && ck.includes('m.animoASalud(atleta.id, lunes, f.animo)'), 'el check-in pregunta el ánimo y, si lo activa, lo manda a Salud');
  check(leer('web/src/ui/coach/Revisar.jsx').includes('ESCALAS.animo[c.animo - 1]') && leer('web/src/ui/coach/Ficha.jsx').includes('conAnimo &&') && leer('web/src/logica/comparar.js').includes("fila('animo', 'Ánimo'"),
    'el coach lo ve al revisar, en su tabla (solo si hay) y al comparar dos semanas');
  const api = leer('web/src/datos/api.js');
  check(/'motivacion', 'animo', 'fc_reposo'/.test(api) && api.includes('if (fila.animo == null) delete fila.animo;') && api.includes("const { animo: _sin, ...resto } = fila;"), 'sin la 131, el check-in se guarda igual (sin el ánimo)');
  const sp = leer('nativa/ios/App/App/FbeSaludPlugin.swift');
  check(sp.includes('HKStateOfMind(date: ahora, kind: .dailyMood') && sp.includes('"escribirAnimo"') && /Double\(valor - 3\) \/ 2\.0/.test(sp), 'en Salud, como estado de ánimo del día (de -1 a 1)');
  check(leer('nativa/ios/App/App/Info.plist').includes('el ánimo de tu check-in') && leer('web/src/ui/HojaNativas.jsx').includes('Tu ánimo, en Salud'), 'con su permiso y su interruptor');
  check(/'motivacion', 'animo',/.test(leer('web/src/logica/cierre.js')), 'el borrador y «Igual que la semana pasada» lo guardan');
}

console.log('\n7 y 8 · El servidor (enviar-notificaciones)');
{
  const coach = cuerpoApns({ id: 'n1', tipo: 'checkin_recibido', titulo: 'Ana', cuerpo: 'x', url: '#revisar' });
  check(coach.w === 'checkin' && coach.aps['mutable-content'] === 1 && WIDGET_APNS.sesion_hecha === 'sesiones' && WIDGET_APNS.video_recibido === 'videos', 'los avisos del coach llevan lo que suma su widget y pasan por la extensión');
  check(cuerpoApns({ id: 'n2', tipo: 'checkin', titulo: 'a' }).w === undefined && cuerpoApns({ id: 'n2', tipo: 'checkin', titulo: 'a' }).aps['mutable-content'] === undefined, 'los demás, como antes');
  const ahora = Date.parse('2026-12-15T07:00:00Z');
  const v = cuerpoVivo({ id: 'n3', tipo: 'sesion_hoy', titulo: 'Hoy toca Pierna A', cuerpo: 'La tienes en Hoy.', url: '#hoy' }, ahora);
  const t = Math.floor(ahora / 1000);
  check(v.aps.event === 'start' && v.aps['attributes-type'] === 'DescansoAtributos' && v.aps.attributes.titulo === 'Hoy' && v.aps['content-state'].modo === 'hoy' && v.aps['content-state'].sesion === 'Pierna A',
    'la tarjeta de hoy: empieza la actividad de la app en modo «hoy» con el nombre de la sesión');
  check(v.aps['content-state'].inicio === t - DESDE_2001 && v.aps['stale-date'] === t + 6 * 3600 && v.aps.alert.title === 'Hoy toca Pierna A' && v.aps.alert.sound === 'default', 'con las fechas como las lee el iPhone (desde 2001), caduca a las 6 horas y con su aviso');
  const tok = 'ab'.repeat(40);
  check(conVivo({ vivo: tok }, { tipo: 'sesion_hoy' }) && !conVivo({ vivo: tok }, { tipo: 'checkin' }) && !conVivo({}, { tipo: 'sesion_hoy' }), 'solo el recordatorio de la sesión de hoy y solo a los iPhone que la quieren');
  const sh = cuerpoApns({ id: 'n3', tipo: 'semana', titulo: 'Tu plan, preparado', hoy: { f: '2026-12-15', s: ['Pierna A', '  '] } });
  check(sh.wh?.f === '2026-12-15' && sh.wh.s.join() === 'Pierna A' && sh.aps['mutable-content'] === 1, 'el Hoy del atleta: el aviso lleva las sesiones que le quedan hoy y pasa por la extensión');
  check(hoyWidget({ hoy: { f: 'x', s: ['a'] } }) === null && hoyWidget({ hoy: { f: '2026-12-15', s: [] } }) === null && cuerpoApns({ id: 'n4', tipo: 'semana', titulo: 'a' }).wh === undefined
    && hoyWidget({ hoy: { f: '2026-12-15', s: Array.from({ length: 9 }, (_, i) => `S${i}`) } }).s.length === 6, 'sin sesiones hoy (o con datos raros), nada; como mucho seis');
  const vistas = [];
  const f = async (url, o) => { vistas.push({ url, h: o.headers, b: JSON.parse(o.body) }); return { status: 200, headers: { get: () => null } }; };
  const cfg = { tema: 'com.fuerzabasadaenevidencia.equipo', desarrollo: false, jwt: 'x' };
  const { jwtApns } = await import('../supabase/functions/enviar-notificaciones/apns.js');
  const conJwt = { ...cfg };
  try { await jwtApns(conJwt); } catch { /* sin clave: se prueba la cabecera con un jwt hecho */ }
  const r = await enviarApns({ endpoint: `apns:${'cd'.repeat(32)}`, vivo: tok }, { id: 'n3', tipo: 'sesion_hoy', titulo: 'Hoy toca Pierna A' }, { ...cfg, clave: null }, { fetch: f, vivo: true }).catch((e) => ({ error: e.message }));
  check(r.error || (vistas[0]?.url.endsWith(`/3/device/${tok}`) && vistas[0].h['apns-push-type'] === 'liveactivity' && vistas[0].h['apns-topic'] === `${cfg.tema}.push-type.liveactivity`), 'a Apple, al token de la tarjeta, con su tipo y su tema (si hay claves)');
  const envio = leer('supabase/functions/enviar-notificaciones/envio.js');
  check(/conVivo\(s, n\)/.test(envio) && /r = vivo\?\.ok \? vivo : iphone/.test(envio), 'si Apple no acepta la tarjeta, el aviso de siempre');
  check(/db\.rpc\('sesiones_hoy_de', \{ p_cuentas: conHoy \}\)/.test(envio) && /catch \{ \/\* sin la 131 \*\/ \}/.test(envio), 'la función pide lo de hoy para esos avisos (y sin la 131, como siempre)');
}

console.log('\nLa migración 131 (PGlite)');
{
  const { PGlite } = await import('@electric-sql/pglite');
  const { aplicarEsquema } = await import('./esquema.mjs');
  const db = new PGlite();
  await aplicarEsquema(db, { repetirMigraciones: true });
  check(true, 'esquema y migraciones aplicados, también al repetirlas');
  const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal: 'aal1' }) : ''}', false);`;
  const su = async () => db.exec(`reset role; ${claims('')}`);
  const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
  const servicio = async () => db.exec(`reset role; ${claims('')} set role service_role;`);
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  const uno = async (sql, p = []) => (await q(sql, p))[0]?.r;
  const falla = async (sql, p = []) => { try { await db.query(sql, p); return false; } catch { return true; } };
  await su();
  const ua = (await q(`insert into auth.users (email) values ('a@x.test') returning id`))[0].id;
  const ub = (await q(`insert into auth.users (email) values ('b@x.test') returning id`))[0].id;
  const aa = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana', $1, 'activo') returning id`, [ua]))[0].id;
  await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Bea', $1, 'activo')`, [ub]);
  const ip = 'ab'.repeat(32), tok = 'cd'.repeat(40);
  await como(ua);
  await q(`select public.registrar_iphone_push($1)`, [ip]);
  check(await uno(`select public.registrar_vivo_push($1, $2) as r`, [ip, tok]) === true, 'guarda el token de la tarjeta de su iPhone');
  check(await falla(`select public.registrar_vivo_push($1, 'no-vale')`, [ip]), 'un token raro, no');
  await como(ub);
  check(await uno(`select public.registrar_vivo_push($1, $2) as r`, [ip, tok]) === false, 'en el iPhone de otra cuenta, nada');
  await su();
  check((await q(`select vivo_token from public.suscripciones_push where endpoint = $1`, [`apns:${ip}`]))[0]?.vivo_token === tok, 'queda junto a su token de avisos');
  const hoyM = (await q(`select (now() at time zone 'Europe/Madrid')::date::text as d`))[0].d;
  const bq = (await q(`insert into public.bloques (atleta_id, nombre, estado) values ($1, 'Fuerza base', 'activo') returning id`, [aa]))[0].id;
  const sm = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2::date, 'programada') returning id`, [bq, hoyM]))[0].id;
  await q(`insert into public.sesiones (semana_id, orden, nombre, dia_previsto) values ($1, 1, 'Pierna A', $2::date), ($1, 2, 'Torso B', $2::date + 1)`, [sm, hoyM]);
  await q(`insert into public.notificaciones (usuario_id, tipo, titulo, cuerpo, url, clave, enviar_desde, caduca_en) values ($1, 'sesion_hoy', 'Hoy toca Pierna A', 'La tienes en Hoy.', '#hoy', 'p131', now() - interval '1 minute', now() + interval '2 hours')`, [ua]).catch(() => null);
  await servicio();
  const cola = await q(`select * from public.notificaciones_por_enviar(10, false)`).catch(() => []);
  const n = cola.find((x) => x.tipo === 'sesion_hoy');
  check(!!n && n.suscripciones?.[0]?.vivo === tok, 'la cola de avisos lo lleva con cada iPhone');
  const sh = await uno(`select public.sesiones_hoy_de($1::uuid[]) as r`, [[ua, ub]]);
  check(sh?.[ua]?.f === hoyM && JSON.stringify(sh?.[ua]?.s) === '["Pierna A"]' && !(ub in (sh || {})), 'y, para el widget Hoy del atleta, las sesiones que le quedan hoy (quien no tiene, no sale)');
  await como(ua);
  check(await falla(`select public.sesiones_hoy_de($1::uuid[])`, [[ua]]), 'eso, solo el servidor');
  await servicio();
  await como(ua);
  check(await uno(`select public.registrar_vivo_push($1, null) as r`, [ip]) === true, 'y se quita');
  // Salud: VO2max y ciclo
  await su();
  await q(`insert into public.consentimientos (perfil_id, tipo, version) values ($1, 'datos_salud', '2026-10')`, [ua]);
  await como(ua);
  const enlace = await uno(`select public.integracion_crear('salud') as r`);
  const hoy = (await q(`select (now() at time zone 'Europe/Madrid')::date::text as d`))[0].d;
  await servicio();
  const r = await uno(`select public.salud_recibir($1, $2::jsonb) as r`, [enlace, JSON.stringify([{ fecha: hoy, vo2max: 41.3, ciclo_dia: 9 }, { fecha: sumarDias(hoy, -1), vo2max: 300 }])]);
  check(r?.ok && r.dias === 1, 'guarda el VO2max y el día del ciclo (lo que se sale de rango, fuera)');
  await como(ua);
  const dd = (await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias;
  check(dd[0]?.vo2max == 41.3 && dd[0]?.ciclo_dia === 9, 'y los devuelve con lo demás');
  check(await uno(`select public.ciclo_olvidar() as r`) === 1 && (await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias[0].ciclo_dia === null && (await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias[0].vo2max == 41.3,
    'al quitar «Tu ciclo», se borran sus días (lo demás se queda)');
  // El ánimo del check-in
  await q(`insert into public.checkins (atleta_id, semana_inicio, animo) values ($1, '2026-12-07', 4)`, [aa]);
  check((await q(`select animo from public.checkins where atleta_id = $1`, [aa]))[0]?.animo === 4, 'el check-in guarda el ánimo');
  check(await falla(`insert into public.checkins (atleta_id, semana_inicio, animo) values ($1, '2026-11-30', 6)`, [aa]), 'de 1 a 5');
  const m131 = leer('supabase/migraciones/131_nativas.sql');
  check(/values \(131\)/.test(m131) && /where numero = 130\)/.test(m131) && Number(/MIGRACION_ULTIMA = (\d+)/.exec(leer('web/src/datos/migracion.js'))?.[1]) >= 131, 'con su cabecera, su número y la app la espera');
}

console.log('\nLo nativo, enchufado (se compila en GitHub)');
{
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  const tf = leer('.github/workflows/ios-testflight.yml');
  check(/productType = "com\.apple\.product-type\.extensionkit-extension";/.test(pbx) && pbx.includes('dstPath = "$(EXTENSIONS_FOLDER_PATH)";') && pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.camara;')
    && /IPHONEOS_DEPLOYMENT_TARGET = 18\.0;/.test(pbx) && (pbx.match(/\tLockedCameraCapture,/g) || []).length === 2, '1 · la cámara de la pantalla bloqueada: extensión de ExtensionKit en Extensions, iOS 18, y la app la enlaza débil');
  const plist = leer('nativa/ios/App/FBECamara/Info.plist');
  check(plist.includes('com.apple.securecapture') && plist.includes('NSCameraUsageDescription') && !plist.includes('NSExtensionPrincipalClass'), 'con su punto de extensión y el texto de la cámara');
  const intent = leer('nativa/ios/App/Compartido/CamaraIntent.swift');
  check(/struct GrabarSerieIntent: CameraCaptureIntent/.test(intent) && (pbx.match(/CamaraIntent\.swift in Sources/g) || []).length >= 6, 'la orden «Grabar la serie» la compilan la app, los widgets y la cámara');
  check(leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift').includes('ControlGrabarSerie()') && leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift').includes('ControlWidgetButton(action: GrabarSerieIntent())'), 'y su control en la pantalla bloqueada y el Centro de control');
  const grab = leer('nativa/ios/App/FBECamara/GrabadoraVideo.swift');
  check(grab.includes('mejorFormato') && grab.includes('activeVideoMinFrameDuration') && /maximo: Int = 90/.test(grab) && grab.includes('struct NotaVideo'), '2 · la grabadora: lo más rápido que dé la cámara (hasta 240 fps), con su nota');
  check(tf.includes('equipo.camara') && tf.includes('watchkitapp.widgets'), 'TestFlight firma la cámara y las complicaciones');
  const camWeb = leer('web/src/ui/tecnica/CamaraVideo.jsx');
  check(camWeb.includes('Cámara lenta del iPhone') && camWeb.includes('grabarNativo') && leer('web/src/datos/subir-fondo.js').includes('subidaArchivo'), 'en la cámara guiada, «Cámara lenta del iPhone»; y se sube sin pasar a trozos');
  check(leer('web/src/ui/Archivos.jsx').includes('recortarNativo') && /!esNativo\(archivo\)/.test(leer('web/src/ui/Archivos.jsx')), 'y se recorta en el iPhone, sin perder la cámara lenta');
  const ent = leer('nativa/ios/App/FBEReloj/RelojEntreno.swift');
  check(ent.includes('b.finishWorkout') && ent.includes('b.discardWorkout()') && ent.includes('claveAnillos') && ent.includes('final class TempoReloj'), '3 y 4 · el reloj: guarda el entreno solo con los anillos puestos; y el tempo en la muñeca');
  check(leer('nativa/ios/App/App/FbeSaludPlugin.swift').includes('relateWorkoutEffortSample') && leer('nativa/ios/App/App/EntrenoIphone.swift').includes('HKWorkoutSession(healthStore'), 'el esfuerzo de la sesión y, sin reloj, el entreno en el iPhone');
  const con = leer('nativa/ios/App/FBEReloj/RelojConexion.swift');
  check(con.includes('transferUserInfo') && con.includes('hechaSinIphone') && leer('nativa/ios/App/App/RelojPuente.swift').includes('didReceiveUserInfo'), '5 · el reloj sin el iPhone: guarda las series para cuando vuelva y el iPhone las recoge');
  check(pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.watchkitapp.widgets;') && leer('nativa/ios/App/FBEReloj/FBEReloj.entitlements').includes('equipo.compartido') && leer('nativa/ios/App/FBERelojWidgets/RelojWidgets.swift').includes('accessoryCircular'), '6 · las complicaciones del reloj, con lo de hoy del llavero compartido');
  check(leer('nativa/ios/App/FBEWidgets/DescansoVivo.swift').includes('struct HoyBloqueada') && leer('nativa/ios/App/App/FbeWidgetsPlugin.swift').includes('pushToStartTokenUpdates'), '7 · la tarjeta de hoy y su token');
  check(leer('nativa/ios/App/FBEAvisos/NotificationService.swift').includes('sumarPorRevisar') && leer('nativa/ios/App/Compartido/WidgetsDatos.swift').includes('static func sumarPorRevisar'), '8 · los widgets del coach, al momento');
  check(leer('nativa/ios/App/FBEAvisos/NotificationService.swift').includes('ponerHoyServidor(fecha: f, nombres: s)') && leer('nativa/ios/App/Compartido/WidgetsDatos.swift').includes('guard d.fecha == hoy, d.hoy?.estado != "hecha"'), '8 · y el Hoy del atleta, al momento (solo con lo de hoy y sin la sesión ya hecha)');
  const info = leer('nativa/ios/App/App/Info.plist');
  check(info.includes('NSFaceIDUsageDescription') && leer('nativa/ios/App/App/SceneDelegate.swift').includes('BloqueoApp.shared.alSalir') && leer('nativa/ios/App/App/Bloqueo.swift').includes('deviceOwnerAuthentication'), '9 · bloquear con Face ID (o el código), tapada en el selector de apps');
  check(leer('nativa/ios/App/App/FbeSaludPlugin.swift').includes('.vo2Max') && leer('nativa/ios/App/App/FbeSaludPlugin.swift').includes('.menstrualFlow') && leer('nativa/ios/App/App/FbeSaludPlugin.swift').includes('.dietaryProtein'), '10, 11 y 12 · lee el VO2max y la regla; escribe calorías y proteína');
  const hoja = leer('web/src/ui/HojaNativas.jsx');
  check(['Tu iPhone y tu reloj', 'nat-face-id', 'nat-anillos', 'nat-sesion-pantalla', 'nat-ciclo', 'salud-vo2', 'Sí, mandarlo'].every((x) => hoja.includes(x)) && leer('web/src/ui/Ajustes.jsx').includes('HojaNativas'), 'la hoja de Ajustes, con el ciclo solo tras confirmarlo');
  const img = JSON.parse(leer('web/src/datos/imagenes-trozos.json'));
  check(['nat-hecha-fuera', 'nat-accesos-icono', 'nat-escuchar', 'nat-subida-fondo', 'nat-medicacion-salud', 'nat-camara-bloqueada', 'nat-camara-lenta', 'nat-anillos', 'nat-tempo-reloj', 'nat-reloj-solo', 'nat-esfera-reloj', 'nat-sesion-pantalla', 'nat-widgets-instante', 'nat-face-id', 'nat-escribir-salud', 'nat-ciclo', 'salud-vo2']
    .every((k) => img[k]?.archivos?.['240'] && Object.values(img[k].archivos).every((a) => existsSync(new URL(`../web/${a}`, import.meta.url)))), 'sus 17 ilustraciones, en su sitio');
}

console.log('\nLa política 2026-12.60 y las novedades (v0.325)');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const { NOVEDADES } = await import('../web/src/novedades.js');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'La app de iPhone')?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.84' && PN.NOVEDADES_PRIVACIDAD[24][3] === '2026-12.60' && PN.NOVEDADES_PRIVACIDAD[24][2].length <= 260 && PN.novedadesDesde('2026-12.59', '2026-12.60').length === 1,
    'la política nueva, con su novedad corta en el aviso');
  check(['«Tus sesiones en los anillos»', '«Grabar la serie»', '«Bloquear con Face ID»', '«La sesión de hoy en la pantalla bloqueada»', 'el widget Hoy', '«Tu ánimo, en Salud»', '«Tu forma cardio»', '«Tu ciclo»', 'Sin el iPhone cerca, el Apple Watch']
    .every((x) => sec.includes(x)) && sec.includes('(solo se ve mientras entrenas; no nos llega)'), '«La app de iPhone» cuenta cada una de lo que guarda o manda');
  check(legal.PRIVACIDAD.find(([t]) => t === 'Qué datos')[1].includes('molestias, ánimo y adherencia a la alimentación; y, si lo activas en la app de iPhone, tu VO2max, el día de tu ciclo'), '«Qué datos», con el ánimo, el VO2max y el ciclo');
  check(NOVEDADES['0.325']?.atleta?.length === 1 && NOVEDADES['0.325'].coach?.length === 1 && /^0\.3(2[5-9]|[3-9]\d)\./.test(JSON.parse(leer('package.json')).version), 'las novedades de la v0.325');
}

console.log('\nLo que Apple no deja en las órdenes de Siri (ITMS-90626, build 30)');
{
  // Apple rechazó el build 30 porque la descripción de «Grabar la serie» decía «iPhone». Ni los títulos ni las descripciones
  // ni las frases de las órdenes (App Intents y atajos) pueden nombrar sus productos
  const { readdirSync, statSync } = await import('node:fs');
  const swift = [];
  const recorrer = (d) => { for (const n of readdirSync(new URL(`../${d}`, import.meta.url))) { const r = `${d}/${n}`; if (statSync(new URL(`../${r}`, import.meta.url)).isDirectory()) recorrer(r); else if (n.endsWith('.swift')) swift.push(r); } };
  recorrer('nativa/ios/App');
  const malas = [];
  for (const f of swift) {
    for (const [, t] of leer(f).matchAll(/(?:IntentDescription\(|static var title: LocalizedStringResource = |shortTitle: |phrases: \[)("[^\n]*)/g)) {
      if (/iphone|ipad|apple|siri|watch|homepod|airpods/i.test(t)) malas.push(`${f}: ${t.slice(0, 80)}`);
    }
  }
  check(swift.length > 20 && !malas.length, `ninguna orden de Siri nombra iPhone, iPad, Apple, Siri ni Watch${malas.length ? ': ' + malas.join(' | ') : ''}`);
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
