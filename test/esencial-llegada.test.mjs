// (La llegada a FBE Esencial, 16/12/2026; propuesta aprobada por Pelayo a las 07:30) Quien abre la app de iPhone sin cuenta:
// la portada, las cuatro preguntas (sin nada de salud), «Tu plan está listo» con el recomendador de siempre, la cuenta para
// guardar su plan (con «Continuar con Apple» y el código del correo), «Tu plan» arriba de los planes, «Ya eres de FBE
// Esencial», el cuestionario medio hecho, su rutina la primera y «Tu plan te espera». Uso: node test/esencial-llegada.test.mjs
import { readFileSync } from 'node:fs';
import {
  CLAVE_LLEGADA, PASOS_LLEGADA, VIDEO_BIENVENIDA, limpiarRespuestas, faltaEnPaso, respuestasCompletas, planDeLlegada, cuestionarioDeLlegada,
  datosDePlan, resumenPlan, leerLlegada, guardarLlegada, marcarLlegadaUsada, olvidarLlegada, llegadaPendiente,
} from '../web/src/logica/esencial-llegada.js';
import { recomendar, textoMaterial, rutinaDe } from '../web/src/logica/esencial-catalogo.js';
import { PASOS_ESENCIAL } from '../web/src/logica/cuestionario-inicial.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const almacen = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const gym = { objetivos: ['musculo'], experiencia: '1_3', dias_semana: 4, minutos_sesion: 60, lugar: 'gimnasio', material: [],
  gustos: { ahora: 'si', tecnica: 'si', barra: 'si', prioridad: 'equilibrado', otro: 'no', mayor: 'no' } };

console.log('Las preguntas: solo lo que vale y nada de salud');
{
  check(PASOS_LLEGADA.map(([k]) => k).join() === 'objetivo,tiempo,lugar,gustos', 'cuatro pasos: objetivo, tiempo, dónde y gustos');
  const campos = PASOS_LLEGADA.flatMap(([, , c]) => c);
  const salud = PASOS_ESENCIAL.filter(([k]) => k === 'salud' || k === 'lesiones').flatMap(([, , c]) => c);
  check(salud.length > 0 && !campos.some((c) => salud.includes(c)), 'ninguno de sus campos es de los pasos de salud ni de lesiones del cuestionario');
  const l = limpiarRespuestas({ ...gym, objetivos: ['musculo', 'inventado', 'musculo'], dias_semana: '4', minutos_sesion: 61, lugar: 'luna', activo: true, enfermedad: true, sintomas: ['mareo'], lesiones: [{ zona: 'rodilla' }] });
  check(l.objetivos.join() === 'musculo' && l.dias_semana === 4 && !('minutos_sesion' in l) && !('lugar' in l), 'cada campo, solo con una de sus opciones (sin repetidos)');
  check(!('activo' in l) && !('enfermedad' in l) && !('sintomas' in l) && !('lesiones' in l), 'lo de salud que llegue se tira');
  check(faltaEnPaso('objetivo', {}) && faltaEnPaso('tiempo', { experiencia: '1_3', dias_semana: 3 }) && faltaEnPaso('lugar', {}) && !faltaEnPaso('lugar', { lugar: 'casa' }),
    'cada paso dice qué le falta (las mismas frases que el cuestionario)');
  check(respuestasCompletas(limpiarRespuestas(gym)) && !respuestasCompletas(limpiarRespuestas({ ...gym, gustos: {} })), 'completas solo con sus gustos contestados');
}

console.log('Su plan: el recomendador de siempre');
{
  const p = planDeLlegada(gym, recomendar);
  const r1 = recomendar({ cuestionario: limpiarRespuestas(gym), gustos: limpiarRespuestas(gym).gustos })[0];
  check(p && !p.primeras && p.rutina === r1.rutina && p.porque.join() === r1.porque.join(), 'la primera de «Tus rutinas recomendadas», con su porqué');
  check(p.rutina.dias === 4 && /Torso y pierna/.test(p.rutina.titulo), 'con 4 días en el gimnasio y uno a tres años: torso y pierna');
  const novato = planDeLlegada({ ...gym, experiencia: 'ninguna', gustos: { ahora: 'no', tecnica: 'no', prioridad: 'equilibrado', otro: 'no', mayor: 'no' } }, recomendar);
  check(novato?.primeras === true, 'quien empieza de cero: «Primeras 4 semanas» (la misma criba que al elegir rutina)');
  check(planDeLlegada({ ...gym, gustos: {} }, recomendar) === null, 'sin todas las respuestas, ningún plan');
  const d = datosDePlan(p, textoMaterial);
  check(d.rutina === p.rutina.nombre && d.titulo === p.rutina.titulo && d.dias === 4 && d.sitio === 'Gimnasio', 'lo que se guarda: su nombre, su título, sus días y su sitio');
  check(resumenPlan(d) === `${p.rutina.titulo} · 4 días · Gimnasio` && resumenPlan(datosDePlan({ primeras: true })) === 'Primeras 4 semanas · 2 días' && resumenPlan(null) === '',
    'su plan en una línea');
  const c = cuestionarioDeLlegada(gym);
  check(c.objetivos[0] === 'musculo' && c.gustos.prioridad === 'equilibrado' && !('activo' in c) && !('completado_en' in c), 'a su cuestionario: lo contestado y sus gustos, sin salud y sin darlo por terminado');
}

console.log('En su iPhone');
{
  const ls = almacen();
  check(leerLlegada(ls) === null && !llegadaPendiente(leerLlegada(ls)), 'sin nada guardado, nada');
  guardarLlegada({ respuestas: gym, ...datosDePlan(planDeLlegada(gym, recomendar), textoMaterial), usada: false }, ls);
  const x = leerLlegada(ls);
  check(x.rutina && x.titulo && x.dias === 4 && llegadaPendiente(x), 'su plan visto y sin usar: «Tu plan te espera»');
  marcarLlegadaUsada(ls);
  check(!llegadaPendiente(leerLlegada(ls)) && leerLlegada(ls).rutina === x.rutina, 'al pasar a su cuestionario: ya no espera, pero se recuerda su rutina (para ponerla la primera)');
  ls.setItem(CLAVE_LLEGADA, '{"respuestas":{"activo":true},"rutina":"<b>x</b>","dias":99}');
  check(!llegadaPendiente(leerLlegada(ls)) && leerLlegada(ls).dias === null && !('activo' in leerLlegada(ls).respuestas), 'lo que no vale, fuera');
  ls.setItem(CLAVE_LLEGADA, 'no es json');
  check(leerLlegada(ls) === null, 'lo roto, como nada');
  olvidarLlegada(ls);
  check(!ls.m.has(CLAVE_LLEGADA), 'olvidar lo borra');
}

console.log('Las pantallas');
{
  const ll = leer('web/src/ui/EsencialLlegada.jsx');
  const en = leer('web/src/ui/Entrada.jsx');
  check(/export function PortadaEsencial/.test(ll) && /export function PreguntasLlegada/.test(ll) && /export function PlanListo/.test(ll), 'la portada, las preguntas y «Tu plan está listo», en su trozo');
  check(/perezoso\(\(\) => import\('\.\/EsencialLlegada\.jsx'\), 'PortadaEsencial'/.test(en), 'Entrada las carga al usarlas');
  check(/llegadaPosible = !enlace && !quien && conComprasApple\(\)/.test(en) && /compraAbiertaAhora\(\)\.then\(\(si\) => setVista/.test(en),
    'la portada solo en la app que trae la compra, abierta, sin invitación y sin nadie que ya entrara en este iPhone');
  check(/Ya tengo cuenta/.test(ll) && /Tengo una invitación/.test(ll) && /Médico internista y prescriptor de ejercicio físico/.test(ll), 'en la portada: quién está detrás, «Ya tengo cuenta» y «Tengo una invitación»');
  check(/instalar\/\$\{f\}/.test(ll) && /esencial-hoy\.webp/.test(ll), 'las tres cosas, con capturas reales de la app (las de la ficha de instalar)');
  check(/Las preguntas de salud van después, con tu permiso/.test(ll) && /lunesDeInicio\(fechaMadrid\(\)\)/.test(ll), 'su plan dice que la salud va después y el lunes en que empieza (el del servidor)');
  check(/guardarLlegada\(\{ respuestas, \.\.\.datosDePlan\(plan, textoMaterial\), usada: false \}\)/.test(ll), 'lo que ve se guarda en su iPhone');
  check(/Crea tu cuenta para guardar tu plan/.test(en) && /resumenPlan\(plan\)/.test(en), 'la cuenta, «para guardar tu plan», con su plan');
}

console.log('Entrar con Apple y el código del correo');
{
  const en = leer('web/src/ui/Entrada.jsx');
  const sb = leer('web/src/datos/backend-supabase.js');
  const mem = leer('web/src/datos/backend-memoria.js');
  const sw = leer('nativa/ios/App/App/Compras.swift');
  const pl = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  const ent = leer('nativa/ios/App/App/App.entitlements');
  const wf = leer('.github/workflows/ios-testflight.yml');
  const asc = leer('nativa/firma/asc.mjs');
  check(/signInWithIdToken\(\{ provider: 'apple', token, nonce \}\)/.test(sb) && /async entrarConApple\(/.test(mem), 'con el token de Apple y su nonce, a Supabase (y en la demo, una cuenta por token)');
  check(/verifyOtp\(\{ email: .*type: 'signup' \}\)/.test(sb) && /async verificarCodigo\(/.test(mem), 'el código del correo confirma la cuenta sin salir de la app');
  check(/conEntrarApple = \(\) => !!pluginNativo\('FbeApp'\)\?\.entrarConApple/.test(en) && /Continuar con Apple/.test(en), '«Continuar con Apple» solo con la app que lo trae');
  check(/if \(!consentimientos\(\)\) return;\s*setOcupado\('apple'\)/.test(en), 'antes de Apple, las mismas dos casillas que con el correo');
  check(/CLAVE_NOMBRE_APPLE/.test(en) && /api\?\.cambiarNombre\?\.\(n\)/.test(en), 'el nombre que da Apple va a su perfil antes de comprar (de él sale el de su ficha)');
  check(/autoComplete="one-time-code"/.test(en) && /Si en el correo hay un enlace en lugar de un código/.test(en), 'el código con autocompletar del iPhone; y, mientras el correo lleve el enlace, se sigue pudiendo usar');
  check(/CAPPluginMethod\(name: "entrarConApple"/.test(pl) && /@objc func entrarConApple/.test(sw) && /SHA256\.hash/.test(sw) && /requestedScopes = \[\.fullName, \.email\]/.test(sw),
    'en el iPhone: ASAuthorization con el SHA-256 del nonce, pidiendo nombre y correo');
  check(/com\.apple\.developer\.applesignin/.test(ent) && /APPLE_ID_AUTH/.test(wf) && /APPLE_ID_AUTH_APP_CONSENT/.test(asc), 'la capacidad: en los entitlements, en la compilación de TestFlight y al activarla en Apple');
}

console.log('Después de pagar');
{
  const co = leer('web/src/ui/EsencialCompra.jsx');
  const es = leer('web/src/ui/atleta/Esencial.jsx');
  const hoy = leer('web/src/ui/atleta/Hoy.jsx');
  const ru = leer('web/src/ui/atleta/EsencialRutinas.jsx');
  check(/Tu plan<\/span> <strong>\{resumenPlan\(tuPlan\)\}/.test(co) && /Tus preguntas de salud\./.test(co), 'los planes, con «Tu plan» arriba y «Qué pasa al suscribirte» a su medida');
  check(/Ya eres de FBE Esencial/.test(es) && /lanzarConfeti\(\{ vibracion: 'celebrar' \}\)/.test(es) && /Lo que te queda/.test(es), '«Ya eres de FBE Esencial», con confeti y lo que le queda');
  check(VIDEO_BIENVENIDA === null && /VIDEO_BIENVENIDA && <VideoYoutube/.test(es), 'el vídeo de Pelayo, solo cuando lo haya');
  check(/cuestionarioDeLlegada\(x\.respuestas\)/.test(hoy) && /l\.marcarLlegadaUsada\(\)/.test(hoy) && /cuestionario\.datos \|\| cuestionario\.error\) return/.test(hoy),
    'lo contestado pasa a su cuestionario solo si aún no tiene (y una vez)');
  check(/export function conSuPlan/.test(ru) && /La de tu plan/.test(ru) && /localStorage\.removeItem\(CLAVE_LLEGADA\)/.test(ru), 'al elegir rutina, la de su plan la primera y marcada; al elegirla, se olvida');
}

console.log('La rutina de su plan, delante');
{
  // (EsencialRutinas.jsx es JSX: aquí se prueba la función tal cual, sacada del archivo)
  const src = leer('web/src/ui/atleta/EsencialRutinas.jsx');
  const cuerpo = src.slice(src.indexOf('export function conSuPlan'), src.indexOf('\n}\n', src.indexOf('export function conSuPlan')) + 2);
  const fn = new Function('rutinaDe', `${cuerpo.replace('export function', 'return function')}`)(rutinaDe);
  const lista = recomendar({ cuestionario: limpiarRespuestas(gym), gustos: limpiarRespuestas(gym).gustos });
  const segunda = lista[1].rutina.nombre;
  check(fn(lista, [], segunda).lista[0].rutina.nombre === segunda && fn(lista, [], segunda).lista.length === lista.length, 'si está entre las recomendadas, sube la primera');
  check(fn(lista, [], null).lista === lista && fn(lista, [], lista[0].rutina.nombre).lista === lista, 'sin plan, o si ya es la primera, igual');
  const otra = rutinaDe('3 días · Full body con gomas');
  check(fn(lista, [{ rutina: otra, aviso: null }], otra.nombre).lista[0].rutina === otra && fn(lista, [{ rutina: otra, aviso: null }], otra.nombre).lista.length === 3, 'si no está pero le encaja, entra la primera');
  const r = fn(lista, [{ rutina: otra, aviso: 'No es para ti' }], otra.nombre);
  check(r.lista === lista && r.yaNo === otra, 'si ya no le encaja, se le dice');
}

console.log('Los estilos');
{
  const css = leer('web/src/alta.css');
  const b = css.slice(css.indexOf('/* (La llegada a FBE Esencial'));
  check(b.length > 1000 && /^[\x00-\x7F]*$/.test(b) && /@media \(prefers-reduced-motion: no-preference\) \{\s*\.lle-plan/.test(b) && (b.match(/animation:/g) || []).length === 2,
    'sus estilos: ASCII, y el único movimiento (al aparecer su plan), solo sin «reducir movimiento»');
  check(!/\.(rut|esc-captura|alta-mat-b|alta-dos-dias|objetivo-principal)\b/.test(leer('web/src/ui/EsencialLlegada.jsx').replace(/clase="objetivo-img"/, '')),
    'con clases propias (con las de otras pantallas, sus estilos se iban a lo que se descarga al abrir)');
}

console.log('La política y la versión');
{
  const lv = leer('web/src/legal-version.js');
  const lg = leer('web/src/legal.js');
  const pn = leer('web/src/logica/privacidad-novedades.js');
  check(/VERSION_LEGAL = '2026-12\.88'/.test(lv) && /2026-12\.64: «Antes de crear tu cuenta, y Entrar con Apple»/.test(lg) && /'2026-12\.64'\]/.test(pn), 'política 2026-12.64, con su novedad');
  check(/Esas respuestas se quedan en tu iPhone o en tu navegador y no se mandan a ningún sitio/.test(lg) && /tu correo \(o uno de reenvío de Apple/.test(lg), 'dice que las respuestas se quedan en el iPhone o en el navegador (27/12/2026, 6a) y qué da Apple');
  const pkg = JSON.parse(leer('package.json'));
  check(/^0\.(3[3-9][0-9]|[4-9][0-9]{2})\.\d+$/.test(pkg.version) && /node test\/esencial-llegada\.test\.mjs/.test(pkg.scripts.test), 'versión 0.330 o posterior y esta prueba en npm test');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
