// FBE Esencial, 17/12/2026: que el atleta sepa siempre qué hace y por qué (tanda aprobada entera por Pelayo a las 09:33,
// con sus textos por adelantado). La lógica pura de logica/esencial-explica.js y dónde se usa cada pieza.
//   node test/esencial-explica.test.mjs
import { readFileSync } from 'node:fs';
import {
  SEMANAS_RUTINA, lineaSemana, textoConociendo, porqueEjercicio, explicaPauta, TEXTO_DISCOS, PISTA_CIFRAS, dondeEnSesion,
  trasLaSesion, AYUDA_PANTALLA, NO_ENCUENTRO, DUDAS_CON_BOTON, BOTON_DUDA, RESPUESTA_SIN_MAQUINA, textoCambio, momentoQueViene,
  ALGO_NO_CLARO, TITULO_NO_CLARO, PALABRAS_TECNICAS, claveBusqueda, repartoConsultas,
} from '../web/src/logica/esencial-explica.js';
import * as explica from '../web/src/logica/esencial-explica.js';
import { RESPUESTAS, AVISO_ABRE, LECCIONES_MOMENTO, NECESITAS } from '../web/src/logica/esencial-respuestas.js';
import { GRUPOS_SIN_COACH, POR_QUE_GRUPO as POR_QUE_AVISO } from '../web/src/logica/avisos-grupos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const ids = new Set(RESPUESTAS.map((r) => r.id));

console.log('\n1 · Una sola forma de contar las semanas (2)');
{
  check(SEMANAS_RUTINA === 12, 'una rutina dura 12 semanas');
  check(lineaSemana({ plan: 5, rutina: 1 }) === 'Semana 5 de tu plan · 1 de 12 con esta rutina', 'semana del plan y de la rutina, juntas y explicadas');
  check(lineaSemana({ plan: 3, rutina: 3 }) === 'Semana 3 de 12 con esta rutina', 'si coinciden, una sola cifra');
  check(lineaSemana({ plan: 2, rutina: 2, primeras: true }) === 'Semana 2 de tu plan', 'en las primeras 4 semanas, solo la del plan');
  check(lineaSemana({ plan: 20, rutina: 14 }).endsWith('la 14.ª con esta rutina'), 'pasada la 12, sin «14 de 12»');
  check(lineaSemana({}) === null, 'sin datos, nada');
  check(textoConociendo(1) === 'Semana 1 de 4: la app aprende con qué pesos vas', 'el aro de las primeras semanas dice lo que hace la app');
  check(textoConociendo(4).includes('guardamos tus marcas') && textoConociendo(9).startsWith('Semana 4 de 4'), 'la semana 4, las marcas (y nunca más de 4)');
}

console.log('\n2 · «¿Por qué este ejercicio?» (6)');
{
  const ej = { grupos_musculares: ['cuadriceps', 'gluteos', 'isquios'], tipo: ['multiarticular'] };
  const p = porqueEjercicio({ ejercicio: ej, prioridad: 'alta', orden: 0, total: 5 });
  check(/^Trabaja sobre todo /.test(p[0]) && p[0].includes(', y también '), 'los músculos que trabaja, en palabras');
  check(p.some((f) => f.includes('varias articulaciones')), 'qué es un multiarticular, sin la palabra');
  check(p.some((f) => f.includes('que no falte')), 'su prioridad, dicha como importancia');
  check(p.some((f) => f.includes('Va el primero')), 'por qué va el primero');
  const a = porqueEjercicio({ ejercicio: { grupos_musculares: ['biceps'], tipo: 'aislamiento' }, prioridad: 'muy_baja', orden: 4, total: 5 });
  check(a.some((f) => f.includes('Se centra en un músculo')) && a.some((f) => f.includes('lo primero que puedes dejar')) && !a.some((f) => f.includes('primero porque')), 'un aislamiento del final');
  check(porqueEjercicio({}).length === 0, 'sin ficha, nada inventado');
}

console.log('\n3 · Cada número de la pauta, explicado (7)');
{
  const x = explicaPauta({ series: 3, reps_min: 8, reps_max: 10, sobran: '2', descansoSeg: 120 });
  check(x.map((y) => y.id).join(',') === 'series,sobran,descanso', 'series, «te sobran» y descanso');
  check(x[0].cifra === '3 × 8–10' && x[0].texto.includes('entre 8 y 10') && x[0].texto.includes('sube un poco el peso'), 'el rango y cómo sube');
  check(x[1].cifra === 'Te sobran 2' && x[1].texto.includes('2 repeticiones más'), '«te sobran 2», en repeticiones');
  check(x[2].cifra === 'descanso 2:00' && x[2].texto.includes('Empieza a contar solo al marcar'), 'el descanso, en minutos');
  const t = explicaPauta({ series: 2, reps_min: 30, reps_max: 45, sobran: '1', porTiempo: true });
  check(t.length === 1 && t[0].cifra === '2 × 30–45 s', 'por tiempo: segundos y sin «te sobran»');
  check(explicaPauta({ series: 1, reps_min: 5, reps_max: 5, sobran: '0' })[1].cifra === 'Sin que te sobre ninguna', 'sin que sobre ninguna');
  check(TEXTO_DISCOS.includes('rojo') && !/prioridad/i.test(TEXTO_DISCOS), 'los discos de color, sin hablar de «prioridad»');
  check(PISTA_CIFRAS.startsWith('Toca'), 'la pista de las cifras de Hoy');
}

console.log('\n4 · Dónde estás dentro de la sesión (4) y qué pasa al terminar (5)');
{
  const ejs = [{ id: 'a', nombre: 'Sentadilla', series: 3 }, { id: 'b', nombre: 'Remo', series: 2 }];
  check(dondeEnSesion(ejs, {}) === 'Ejercicio 1 de 2 · serie 1 de 3 · después: remo', 'el primero, con lo que viene después');
  check(dondeEnSesion(ejs, { a: 3, b: 1 }) === 'Ejercicio 2 de 2 · serie 2 de 2 · el último', 'el último');
  check(dondeEnSesion(ejs, { a: 3, b: 2 }) === null && dondeEnSesion([ejs[0]], {}) === null, 'acabada o de un solo ejercicio, nada');
  const s = trasLaSesion({ proxima: 'Día 2', cuando: 'el jueves', alguna: true });
  check(s[0].includes('el lunes') && s[1].includes('lo repites') && s[2] === 'Tu próxima sesión: Día 2, el jueves.', 'qué hace la app con lo apuntado');
  check(trasLaSesion({ guia: true })[0].includes('semana 4'), 'en las semanas de la guía, para las marcas');
}

console.log('\n5 · La ayuda de cada pantalla (12) y «No encuentro mi respuesta» (13)');
{
  check(['hoy', 'semana', 'sesion', 'progreso', 'comida'].every((k) => AYUDA_PANTALLA[k]?.que && AYUDA_PANTALLA[k].puedes.length >= 2), 'las cinco pantallas, con qué es y qué puedes hacer');
  const sueltas = Object.values(AYUDA_PANTALLA).flatMap((a) => a.dudas).filter((d) => !ids.has(d));
  check(sueltas.length === 0, `cada duda de la ayuda existe en «Respuestas» (${sueltas.join(', ') || 'todas'})`);
  check(NO_ENCUENTRO.pregunta.includes('pregunta del mes') && NO_ENCUENTRO.duele.includes('Me duele algo'), 'la duda va a la pregunta del mes; el dolor, a «Me duele algo»');
  check(AVISO_ABRE.pregunta === 'directo' && AVISO_ABRE.molestia === 'molestia', '#hoy/pregunta y #hoy/molestia abren su sitio');
  const exp = leer('web/src/ui/atleta/EsencialExplica.jsx');
  check(exp.includes("ir('pregunta')") && exp.includes("ir('molestia')") && exp.includes('location.hash = `#hoy/${clave}`'), '«Mandar mi pregunta del mes» y «Me duele algo» llevan a su sitio en Hoy');
  check(!/mailto:/.test(exp) && exp.includes('CORREO_CONTACTO'), 'el correo, como texto (sin mailto)');
  for (const [f, pantalla] of [['Hoy', 'hoy'], ['Semana', 'semana'], ['Sesion', 'sesion'], ['Progreso', 'progreso'], ['Comidas', 'comida']]) {
    const src = leer(`web/src/ui/atleta/${f}.jsx`);
    check(src.includes(`<BotonAyuda pantalla="${pantalla}"`) && /perezoso\(\(\) => import\('\.\/EsencialExplica\.jsx'\), 'BotonAyuda'/.test(src), `el «?» en ${f}, en su trozo`);
  }
}

console.log('\n6 · Dudas con botón (14), cambios (15) y momentos (16)');
{
  check(DUDAS_CON_BOTON.every(([, id]) => ids.has(id) || id === 'sin-maquina'), 'las dudas nuevas tienen respuesta');
  check(BOTON_DUDA['sin-maquina'][0] === 'cambiar' && RESPUESTA_SIN_MAQUINA.includes('Cambiar este ejercicio'), '«No tengo esta máquina» abre «Cambiar»');
  check(textoCambio('ejercicio', { de: 'Prensa', a: 'Sentadilla goblet', desde: 'hoy' }) === 'Cambias prensa por sentadilla goblet: solo hoy.', 'el cambio dice desde cuándo');
  check(textoCambio('dias').includes('desde esta semana') && textoCambio('nada') === null, 'días y desconocido');
  check(momentoQueViene({ plan: 3, primeras: true })?.id === 'marcas' && momentoQueViene({ plan: 4, primeras: true })?.id === 'auto', 'antes de las marcas y del plan automático');
  check(momentoQueViene({ rutina: 11 })?.id === 'doce' && momentoQueViene({ rutina: 5 }) === null, 'antes de cumplir 12 semanas');
}

console.log('\n7 · Por qué llega cada aviso (17)');
{
  check(GRUPOS_SIN_COACH.every(([k]) => POR_QUE_AVISO[k]), 'cada grupo de avisos de FBE Esencial tiene su porqué');
  const n = leer('web/src/ui/NotificacionesHoja.jsx');
  check(/suyo && POR_QUE_GRUPO\[g\.k\]/.test(n), 'solo a quien va por su cuenta');
}

console.log('\n8 · Lo que se busca sin encontrar y lo que no queda claro (19-20)');
{
  check(ALGO_NO_CLARO.every(([, id]) => ids.has(id)), 'cada chip de «¿Algo no te ha quedado claro?» abre una respuesta');
  check(TITULO_NO_CLARO.sesion && TITULO_NO_CLARO.semana, 'tras la primera sesión y la segunda semana');
  check(claveBusqueda('¿Puedo cambiar la máquina?') === 'sin-puedo-cambiar-la-maquina', 'la búsqueda, sin tildes ni signos');
  check(claveBusqueda('no') === null && claveBusqueda('') === null, 'menos de tres letras, no se cuenta');
  const larga = claveBusqueda('a'.repeat(30) + ' ' + 'b'.repeat(40));
  check(/^[a-z0-9_-]{1,60}$/.test(larga) && !larga.endsWith('-'), 'cabe en la clave de esencial_contar_consulta');
  check(ALGO_NO_CLARO.every(([, id]) => /^[a-z0-9_-]{1,60}$/.test(`claro-${id}`)), 'las de «claro-» también');
  const r = repartoConsultas([['sobran', 9], ['sin-maquina-ocupada', 3], ['claro-que-peso', 4], ['sin-dieta', 1], ['claro-raro', 1]]);
  check(r.resto.length === 1 && r.resto[0][0] === 'sobran', 'las respuestas, aparte');
  check(r.sinEncontrar[0][0] === 'maquina ocupada' && r.sinEncontrar[0][1] === 3, 'lo buscado sin encontrar, legible y ordenado');
  check(r.noClaro[0][0] === 'Qué peso poner' && r.noClaro[1][0] === 'raro', 'lo que no queda claro, con su nombre');
  const rev = leer('web/src/ui/coach/EsencialRevisar.jsx');
  check(rev.includes('repartoConsultas(') && rev.includes('sin encontrar respuesta'), 'Pelayo lo ve en «Respuestas»');
  const ay = leer('web/src/ui/atleta/EsencialAyuda.jsx');
  check(ay.includes('claveBusqueda(q)') && ay.includes('<NoEncuentro'), 'la búsqueda sin resultados se cuenta y ofrece «No encuentro mi respuesta»');
}

console.log('\n9 · El lenguaje de FBE Esencial (18)');
{
  const re = new RegExp(`\\b(${PALABRAS_TECNICAS.join('|')})\\b`);
  const textos = [];
  const recoger = (v) => { if (typeof v === 'string') textos.push(v); else if (Array.isArray(v)) v.forEach(recoger); else if (v && typeof v === 'object') Object.values(v).forEach(recoger); };
  for (const [k, v] of Object.entries(explica)) if (k !== 'PALABRAS_TECNICAS') recoger(v);
  for (const r of RESPUESTAS) recoger([r.q, r.r]);
  recoger(LECCIONES_MOMENTO);
  recoger(NECESITAS);
  const malos = textos.filter((t) => re.test(t));
  check(malos.length === 0, `ningún texto de FBE Esencial usa palabras de entrenador sin explicar (${textos.length} textos)${malos.length ? ': ' + malos.slice(0, 3).join(' | ') : ''}`);
  const fila = leer('web/src/ui/atleta/FilaSerie.jsx');
  check(fila.includes('Cuántas te sobraban en la serie'), 'el campo «te sobran» se llama así, no «RPE»');
  const ses = leer('web/src/ui/atleta/Sesion.jsx');
  check(ses.includes('(el que elegiste)'), 'el descanso propio, sin «(tuyo)»');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
