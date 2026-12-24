// Protocolos FBE (1/12/2026): las seis secciones (logica/protocolos.js), sus ilustraciones en datos/imagenes-trozos.json,
// cuándo se ve la pestaña (con algún protocolo, para todos; si no, solo en la demo abierta con #protocolos), el primero
// (la luz natural por la mañana), sus cuentas (la hora del recordatorio, su semana) y activarlo y marcarlo en la demo.
//   node test/protocolos.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import { verProtocolos, CLAVE_PREVIA, HAY_PROTOCOLOS } from '../web/src/logica/protocolos-ver.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('Las secciones');
{
  const ids = P.SECCIONES_PROTOCOLOS.map((s) => s.id);
  check(ids.join(',') === 'sueno,luz,estres,movimiento,alimentacion,motivacion', 'seis, en su orden: sueño, luz, estrés, movimiento, alimentación y motivación');
  check(P.SECCIONES_PROTOCOLOS.every((s) => s.titulo && s.frase && s.frase.length <= 50), 'cada una con su título y una frase corta');
  check(!P.SECCIONES_PROTOCOLOS.some((s) => /relaci|creativ|aprendiz|microbio/i.test(s.titulo)), 'sin Relaciones, Creatividad ni Aprendizaje, y el microbioma sin sección propia');
  check(P.PROTOCOLOS.length === 29 && P.resumenSeccion('luz') === '4 protocolos' && P.resumenSeccion('sueno') === '9 protocolos' && P.resumenSeccion('movimiento') === '4 protocolos'
    && P.resumenSeccion('estres') === '3 protocolos' && P.resumenSeccion('alimentacion') === '7 protocolos' && P.resumenSeccion('motivacion') === '2 protocolos' && P.hayProtocolos() && new Set(P.PROTOCOLOS.map((p) => p.id)).size === 29,
    'de momento, veintinueve (cuatro en Luz, nueve en Sueño, tres en Control del estrés, cuatro en Movimiento, siete en Alimentación y dos en Motivación y concentración)');
  const uno = [{ id: 'luz-manana', seccion: 'luz', titulo: 'Luz natural por la mañana' }];
  check(P.resumenSeccion('luz', uno) === '1 protocolo' && P.resumenSeccion('sueno', uno) === 'Pronto' && P.resumenSeccion('luz', [...uno, { ...uno[0], id: 'x' }]) === '2 protocolos',
    'con protocolos, cuántos hay en cada una');
}

console.log('\nSus ilustraciones');
{
  const lista = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const ids = [P.IMG_PORTADA, P.IMG_PRONTO, ...P.SECCIONES_PROTOCOLOS.map((s) => s.img), ...Object.values(P.IMG_MARCO), 'protocolo-luz-manana'];
  check(ids.length === 12 && ids.every((id) => lista[id]?.proporcion.join(':') === '16:9' && ['240', '720', '1080'].every((a) => lista[id].archivos[a]?.startsWith('imagenes/protocolos/'))),
    'las doce de Pelayo, apaisadas, a 240, 720 y 1080, en imagenes/protocolos');
  check(Object.values(P.IMG_CIELO).every((id) => lista[id]?.proporcion.join(':') === '16:9' && ['240', '720', '1080'].every((a) => lista[id].archivos[a]?.startsWith('imagenes/protocolos/'))),
    '(52) y las tres de la portada según la hora: amanecer, tarde y noche');
  check(lee('web/src/ui/Protocolos.jsx').includes("import LISTA_TROZOS from '../datos/imagenes-trozos.json'"), 'su lista viaja con la pantalla (se carga aparte), no con el arranque');
}

console.log('\nCuándo se ve la pestaña');
{
  const guardado = new Map();
  const guardar = (k, v) => guardado.set(k, v), leer = (k) => guardado.get(k) ?? null;
  check(verProtocolos({ demo: false, hash: '#protocolos', guardar, leer, hay: false }) === false && guardado.size === 0, 'un atleta de verdad no la ve (aunque abra #protocolos) mientras no haya protocolos');
  check(verProtocolos({ demo: true, hash: '', guardar, leer, hay: false }) === false, 'en la demo tampoco, salvo que se abra con #protocolos');
  check(verProtocolos({ demo: true, hash: '#protocolos', guardar, leer, hay: false }) === true && guardado.get(CLAVE_PREVIA) === '1', 'con #protocolos en la demo, sí, y lo recuerda');
  check(verProtocolos({ demo: true, hash: '#hoy', guardar, leer, hay: false }) === true, 'después, en la demo, sigue a mano');
  check(verProtocolos({ demo: true, hash: '#protocolos', guardar: () => { throw new Error('sin almacenamiento'); }, leer: () => { throw new Error('x'); }, hay: false }) === true
    && verProtocolos({ demo: true, hash: '', leer: () => { throw new Error('x'); }, hay: false }) === false, 'sin almacenamiento en el navegador, no se rompe');
  check(verProtocolos({ demo: false, hay: true }) === true && verProtocolos() === true, 'con un protocolo aprobado (ya lo hay), la ven todos');
  check(HAY_PROTOCOLOS === P.hayProtocolos(), 'el interruptor del arranque va a la par con el catálogo');
  const app = lee('web/src/ui/atleta/AtletaApp.jsx');
  check(app.includes("['protocolos', 'Protocolos', 'sol']") && app.includes("(t !== 'protocolos' || protocolos)") && app.includes("{tab === 'protocolos' && <Protocolos salud={salud} pestanas={TABS.map(([t]) => t)} irA={irAPestana} />}"),
    'en la app: su pestaña (detrás de Aprende, en «Más» en el móvil), filtrada y con su pantalla');
}

console.log('\nEl primero: luz natural por la mañana');
{
  const p = P.protocoloPorId('luz-manana');
  check(p && p.seccion === 'luz' && p.img === 'protocolo-luz-manana' && P.SELLOS[p.sello]?.[0] === 'Evidencia sólida', 'en Luz, con su ilustración y el sello de evidencia sólida');
  check(p.pasos.length === 5 && p.preguntas.length === 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.porque.length > 100 && p.consulta.includes('bipolar'),
    'cómo hacerlo (5 pasos), por qué funciona, 8 preguntas frecuentes y cuándo consultar antes');
  check(p.fuentes.length === 6 && p.fuentes.every(([c, q, d]) => /\d{4}/.test(c) && q && /^10\.\d{4,}\//.test(d)), 'seis fuentes, cada una con su año, qué dice y su DOI');
  check(p.corto && p.corto.length <= 60 && p.titulo.length <= 60 && p.frase.length <= 200, 'textos que caben (la frase corta en Hoy; el nombre, en la base)');
  const todo = JSON.stringify(p).toLowerCase();
  check(!/huberman|andrew|cortisol|gorra|bombilla|incandescente|mira(r)? (al|hacia el) sol/.test(todo), 'sin el nombre del autor del libro ni lo que se descartó (cortisol, gorra, bombilla roja, mirar al sol)');
  check(p.recordatorio.pregunta === '¿A qué hora te levantas?' && p.recordatorio.defecto === '07:00' && p.recordatorio.minutos === 30 && p.recordatorio.trasAmanecer, 'el recordatorio: media hora después de levantarte, nunca antes de que amanezca');
  check(P.horaRecordatorio('07:00', p) === '07:30' && P.horaRecordatorio('04:00', p) === '05:00' && P.horaRecordatorio('23:45', p) === '23:30' && P.horaRecordatorio('7:00', p) === null && P.horaRecordatorio('', p) === null,
    'la hora del recordatorio: +30 min, entre las 5:00 y las 23:30, y nada si la hora no vale');
  check(P.horaDePregunta('07:30', p) === '07:00' && P.horaDePregunta(null, p) === null, 'y al revés, la hora de levantarse de un recordatorio guardado');
  check(P.textoRecordatorio('07:30', p) === 'Recordatorio a las 07:30 (o al amanecer, si aún es de noche)' && P.textoRecordatorio(null, p) === 'Sin recordatorio', 'cómo se dice el recordatorio');
  const L = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const ap = p.apoyo;
  const ids = [...ap.tira.imagenes.map(([i]) => i), ...Object.values(ap.pasos), ...ap.porque, ...Object.values(ap.preguntas)];
  check(ids.length === 7 && ids.every((i) => L[i]?.archivos && Object.keys(L[i].archivos).length === 3) && ap.tira.imagenes.every(([i]) => L[i].proporcion.join() === '1,1')
    && ['protocolo-luz-paseo', 'protocolo-luz-reloj', 'protocolo-luz-ventana', 'protocolo-luz-madrugar'].every((i) => L[i].proporcion.join() === '16,9'),
    'sus 7 ilustraciones de apoyo, en la lista (las tres del cielo, cuadradas; las demás, apaisadas)');
  check(ap.tira.paso === 1 && ap.tira.imagenes.map(([, c, r]) => `${c}: ${r}`).join(' · ') === 'Con sol: 5-10 min · Nublado: Unos 15 min · Muy encapotado: 30 min o más' && /5-10 minutos si hace sol, unos 15 si está nublado y 30 o más/.test(p.pasos[1])
    && ap.pasos[2] && /No hace falta estar quieto/.test(p.pasos[2]) && /antes de que amanezca/.test(p.preguntas[0][0]),
    'cada una en su sitio: la tira en el paso 2 (con los mismos minutos que dice el paso), el paseo en el 3 y madrugar en su pregunta');
  check(P.IMG_MARCO.recordatorio && L[P.IMG_MARCO.recordatorio] && L[P.IMG_MARCO.hecho], 'y las del marco (recordatorio y hecho), que ya estaban');
  const HOY = '2026-12-01';
  const datos = { protocolos: [{ protocolo: 'luz-manana', aviso_hora: '07:30', activo: true, desde: '2026-11-20' }, { protocolo: 'ya-no-esta', activo: true }],
    hechos: [{ protocolo: 'luz-manana', fecha: '2026-11-25' }, { protocolo: 'luz-manana', fecha: '2026-11-30' }, { protocolo: 'luz-manana', fecha: '2026-11-24' }, { protocolo: 'otro', fecha: HOY }] };
  const st = P.estadoProtocolo(datos, 'luz-manana', HOY);
  check(st.activo && st.aviso === '07:30' && st.desde === '2026-11-20' && !st.hoy && st.semana.length === 7 && st.semana[0].fecha === '2026-11-25' && st.semana[6].fecha === HOY && st.hechos7 === 2,
    'su estado: activo, su aviso, si lo hizo hoy y su semana (los 7 últimos días, hoy el último)');
  check(!P.estadoProtocolo(datos, 'sueno-horario', HOY).activo && P.activosDe(datos).map((x) => x.protocolo.id).join() === 'luz-manana', 'los activos, solo los que están en el catálogo');
  const con = P.conHecho(datos, 'luz-manana', HOY, true);
  check(P.estadoProtocolo(con, 'luz-manana', HOY).hoy && P.estadoProtocolo(P.conHecho(con, 'luz-manana', HOY, true), 'luz-manana', HOY).hechos7 === 3
    && !P.estadoProtocolo(P.conHecho(con, 'luz-manana', HOY, false), 'luz-manana', HOY).hoy && datos.hechos.length === 4, 'marcar y desmarcar hoy (dos veces da lo mismo; no toca lo que había)');
}

console.log('\nEl segundo: luz de día por la tarde');
{
  const p = P.protocoloPorId('luz-tarde');
  const L = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  check(p && p.seccion === 'luz' && P.SELLOS[p.sello]?.[0] === 'Evidencia prometedora' && /no se ha probado/.test(p.selloPor), 'en Luz, con el sello de evidencia prometedora (la hora de la puesta de sol no se ha probado)');
  check(p.pasos.length === 5 && p.preguntas.length === 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.porque.length > 100 && p.consulta.includes('bipolar')
    && p.fuentes.length === 5 && p.fuentes.every(([c, q, d]) => /\d{4}/.test(c) && q && /^10\.\d{4,}\//.test(d)), 'cómo hacerlo, por qué, 8 preguntas, cuándo consultar y 5 fuentes con su DOI');
  check(p.corto.length <= 60 && p.titulo.length <= 60 && p.frase.length <= 200, 'textos que caben');
  check(!/huberman|andrew|oscilador|15 segundos|quince segundos|gorra|sombrero|mira el sol|en direcci[oó]n al sol/i.test(JSON.stringify(p)), 'sin el nombre del autor ni lo que se descartó (osciladores, 15 segundos, mirar al sol, la gorra)');
  check(/No mires al sol/.test(p.pasos[3]) && /dañar la retina/.test(p.preguntas[3][1]), 'y con lo de no mirar al sol, aunque esté bajo');
  check(p.recordatorio.antesAtardecer && !p.recordatorio.trasAmanecer && p.recordatorio.defecto === '17:00' && P.horaRecordatorio('17:00', p) === '17:00', 'su recordatorio: a la hora que elige para salir por la tarde (17:00 de entrada)');
  check(P.avisoDeHoy('18:30', p, '2026-12-21') === '17:21' && P.avisoDeHoy('18:30', p, '2027-06-21') === '18:30' && P.avisoDeHoy('07:30', P.protocoloPorId('luz-manana'), '2026-12-21') === '08:34',
    'a qué hora le llega hoy: en invierno, media hora antes de que se ponga el sol; en verano, a su hora (y la de la mañana, no antes del amanecer)');
  check(P.textoRecordatorio('17:00', p) === 'Recordatorio a las 17:00 (o antes, si para entonces ya se ha puesto el sol)', 'cómo se dice su recordatorio');
  const ap = p.apoyo, ids = [p.img, ...ap.porque, ...Object.values(ap.pasos), ap.preguntas[0], ...ap.preguntas[4].map(([i]) => i)];
  check(ids.length === 6 && ids.every((i) => L[i]?.archivos) && L['protocolo-luz-tarde-noche'].proporcion.join() === '4,3' && L['protocolo-luz-atardecer'].proporcion.join() === '1,1'
    && ap.preguntas[4].map(([, t]) => t).join() === 'Por la mañana,Por la tarde' && /Sustituye a la luz de la mañana/.test(p.preguntas[4][0]),
    'sus ilustraciones, en la lista (y en «¿Sustituye a la de la mañana?», la mañana y la tarde juntas)');
}

console.log('\nEl tercero: luz baja por la noche');
{
  const p = P.protocoloPorId('luz-baja');
  const L = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  check(p && p.seccion === 'luz' && P.SELLOS[p.sello]?.[0] === 'Evidencia sólida' && /varía de una persona a otra/.test(p.selloPor), 'en Luz, con el sello de evidencia sólida (cuánto cambia en casa varía de una persona a otra)');
  check(p.pasos.length === 5 && p.preguntas.length === 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.porque.length > 100 && /equilibrio/.test(p.consulta)
    && p.fuentes.length === 8 && p.fuentes.every(([c, q, d]) => /\d{4}/.test(c) && q && /^10\.\d{4,}\//.test(d)) && new Set(p.fuentes.map(([, , d]) => d)).size === 8,
    'cómo hacerlo, por qué, 8 preguntas, cuándo consultar (sin quedarse a oscuras si hay riesgo de caídas) y 8 fuentes con su DOI');
  check(p.corto.length <= 60 && p.titulo.length <= 60 && p.frase.length <= 200, 'textos que caben');
  check(!/huberman|andrew|hab[eé]nula|dopamina|mitocondri|cortisol|segundos|beb[eé]|ni[nñ]os|bombillas? roja|[aá]mbar|bon charge|roka|ra optics|saunaspace/i.test(JSON.stringify(p)),
    'sin el nombre del autor ni lo que se descartó (habénula, dopamina, cortisol, 15 segundos, niños, bombillas rojas, marcas)');
  check(/[Dd]os o tres horas/.test(p.pasos[0]) && /nunca para conducir/.test(p.preguntas[2][1]) && /en papel/.test(p.pasos[3]), 'dos o tres horas antes, las gafas nunca para conducir y leer en papel');
  const r = p.recordatorio;
  check(r.pregunta === '¿A qué hora te acuestas?' && r.defecto === '23:30' && r.minutos === -120 && !r.trasAmanecer && !r.antesAtardecer, 'su recordatorio: dos horas antes de acostarte (23:30 de entrada)');
  check(P.horaRecordatorio('23:30', p) === '21:30' && P.horaRecordatorio('01:00', p) === '23:00' && P.horaRecordatorio('01:45', p) === '23:30' && P.horaRecordatorio('02:30', p) === '23:30'
    && P.horaRecordatorio('06:00', p) === '05:00' && P.horaRecordatorio('08:00', p) === '06:00' && P.horaRecordatorio('7:00', p) === null,
    'la hora: da la vuelta a la medianoche y nunca pasa de las 23:30 ni baja de las 5:00, siempre antes de acostarse');
  check(P.horaDePregunta('21:30', p) === '23:30' && P.horaDePregunta('23:00', p) === '01:00' && P.horaDePregunta('07:30', P.protocoloPorId('luz-manana')) === '07:00',
    'y al revés, la hora de acostarse de un recordatorio guardado (la de la mañana, igual que antes)');
  check(P.textoRecordatorio('21:30', p) === 'Recordatorio a las 21:30 (dos horas antes de acostarte)' && P.avisoDeHoy('21:30', p, '2026-12-21') === '21:30', 'cómo se dice, y llega a su hora (ni amanecer ni atardecer)');
  const ap = p.apoyo, ids = [p.img, ...ap.tira.imagenes.map(([i]) => i), ...Object.values(ap.pasos), ...Object.values(ap.preguntas)];
  check(ids.length === 7 && ids.every((i) => L[i]?.archivos && Object.keys(L[i].archivos).length === 3) && ap.tira.imagenes.every(([i]) => L[i].proporcion.join() === '1,1')
    && [p.img, ap.pasos[2], ap.preguntas[6], ap.preguntas[7]].every((i) => L[i].proporcion.join() === '16,9'), 'sus 7 ilustraciones, en la lista (las tres de la tira, cuadradas)');
  check(ap.tira.paso === 0 && ap.tira.etiqueta && ap.tira.imagenes.map(([, a, b]) => `${a}: ${b}`).join(' · ') === 'Luz de techo, blanca: La que más frena · Lámpara baja, cálida: Mejor · Al dormir: A oscuras'
    && /Pantallas/.test(p.pasos[2]) && /baño/.test(p.preguntas[6][0]) && /entrenar/.test(p.preguntas[7][0]), 'cada una en su sitio: la tira en el paso 1, el móvil en el 3, el pasillo en la del baño y el entreno en la suya');
}

console.log('\nEl cuarto: horario fijo para dormir');
{
  const p = P.protocoloPorId('horario-sueno');
  const L = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  check(p && p.seccion === 'sueno' && P.protocolosDe('sueno')[0] === p && P.SELLOS[p.sello]?.[0] === 'Evidencia sólida' && /cronotipo se ha probado menos/.test(p.selloPor), 'en Sueño (el primero), con el sello de evidencia sólida (lo del cronotipo, probado menos)');
  check(p.pasos.length === 5 && p.preguntas.length === 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.porque.length > 100 && /turnos/.test(p.consulta) && /respirar/.test(p.consulta)
    && p.fuentes.length === 12 && p.fuentes.every(([c, q, d]) => /\d{4}/.test(c) && q && /^10\.\d{4,}\//.test(d)) && new Set(p.fuentes.map(([, , d]) => d)).size === 12,
    'cómo hacerlo, por qué, 8 preguntas, cuándo consultar (turnos, ronquidos y apneas) y 12 fuentes con su DOI');
  check(p.corto.length <= 60 && p.titulo.length <= 60 && p.frase.length <= 210, 'textos que caben');
  check(!/huberman|andrew|20:30|21:00|tercio|33 ?%|hormona del crecimiento|ATP|PGO|bizco|glinf|ni[nñ]os|adolescent|cortisol/i.test(JSON.stringify(p)),
    'sin el nombre del autor ni lo que se descartó (acostarse a las 20:30, los tres tercios, la hormona del crecimiento, las fases, el truco de los ojos, niños)');
  check(/al menos 7 horas/.test(p.pasos[1]) && /media hora de margen/.test(p.pasos[2]) && /dos semanas/.test(p.pasos[3]) && /No mires la hora/.test(p.preguntas[4][1]) && /Imaginar con detalle algo agradable/.test(p.preguntas[6][1]),
    'al menos siete horas, media hora de margen, probarlo dos semanas, no mirar la hora e imaginar algo agradable');
  const r = p.recordatorio;
  check(r.pregunta === '¿A qué hora quieres acostarte?' && r.defecto === '23:00' && r.minutos === -30 && r.comparte === 'luz-baja' && P.protocoloPorId('luz-baja').recordatorio.comparte === 'horario-sueno',
    'su recordatorio: media hora antes de acostarte (23:00 de entrada), y comparte la hora de acostarse con la luz baja');
  check(P.horaRecordatorio('23:00', p) === '22:30' && P.horaRecordatorio('00:30', p) === '23:30' && P.horaDePregunta('22:30', p) === '23:00' && P.textoRecordatorio('22:30', p) === 'Recordatorio a las 22:30 (media hora antes de acostarte)'
    && P.horaDePregunta('21:30', P.protocoloPorId('luz-baja')) === '23:30', 'la hora y cómo se dice; y la de acostarse que propone a partir de la luz baja (21:30 → 23:30)');
  const ap = p.apoyo, ids = [p.img, ...Object.values(ap.pasos), ...Object.values(ap.preguntas)];
  check(ids.length === 5 && ids.every((i) => L[i]?.archivos && Object.keys(L[i].archivos).length === 3 && L[i].proporcion.join() === '16,9'), 'sus 5 ilustraciones, en la lista (apaisadas)');
  check(/Cúmplelas/.test(p.pasos[2]) && /mañana o de noche/.test(p.preguntas[2][0]) && /despierto por la noche/.test(p.preguntas[4][0]) && /no me duermo/.test(p.preguntas[6][0]),
    'cada una en su sitio: los despertadores en el paso 3, la alondra y el búho en la del cronotipo, el despertador de cara a la pared y el paseo imaginado');
  check(p.momento === 'noche' && p.dura === '7 h o más de sueño' && p.cifra[0] === '20-48 %' && p.cifra[2] === 'Windred 2024' && p.escuchar.length === 2, 'su momento, lo que lleva, su cifra (Windred 2024) y dos vídeos para escuchar');
  check(lee('web/src/ui/Protocolos.jsx').includes('r.comparte') && lee('web/src/ui/Protocolos.jsx').includes('Te proponemos la misma hora de acostarte'), 'en la hoja de activar, propone la hora de acostarse que ya dio en el otro');
}

console.log('\nLos ocho que cierran Sueño (5 a 12)');
{
  const ids = ['fresco', 'siesta', 'descanso-guiado', 'suplementos-sueno', 'cafe-cierre', 'alcohol-sueno', 'movil-fuera', 'jet-lag'];
  const L = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const ps = ids.map((id) => P.protocoloPorId(id));
  check(ps.every((p) => p && p.seccion === 'sueno') && P.protocolosDe('sueno').map((p) => p.id).join() === ['horario-sueno', ...ids].join(), 'los ocho, en Sueño y en su orden, detrás del horario');
  const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d);
  check(ps.every((p) => p.pasos.length === 5 && p.preguntas.length >= 7 && p.preguntas.length <= 8 && p.preguntas.every(([q, r]) => q.endsWith('?') && r.length > 20) && p.porque.length > 100 && p.consulta.startsWith('Consulta antes si')
    && p.fuentes.length >= 4 && p.fuentes.every(([c, q, d]) => /\d{4}/.test(c) && q && fuenteOk(d)) && new Set(p.fuentes.map(([, , d]) => d)).size === p.fuentes.length),
  'cada uno: 5 pasos, 7 u 8 preguntas, por qué, cuándo consultar y sus fuentes (DOI, o PubMed si no tiene)');
  check(ps.every((p) => p.corto.length <= 60 && p.titulo.length <= 40 && p.frase.length <= 240 && P.SELLOS[p.sello] && p.selloPor.length <= 160), 'textos que caben y su sello');
  check(ps.map((p) => p.sello).join() === 'prometedora,solida,prometedora,debil,solida,solida,prometedora,prometedora', 'los sellos aprobados (suplementos, débil)');
  check(!/huberman|andrew|eight sleep|mate[ií]na|aqu?a ?true|verilux|carex|roka|nsdr|ag1|agz|zolpidem.*rat/i.test(JSON.stringify(ps)), 'sin el autor, sus marcas ni su nombre para el descanso (NSDR)');
  check(P.enlaceFuente('pmid:21669584') === 'https://pubmed.ncbi.nlm.nih.gov/21669584/' && P.enlaceFuente('10.1038/43366') === 'https://doi.org/10.1038/43366'
    && lee('web/src/ui/Protocolos.jsx').includes('href={enlaceFuente(doi)}'), 'la fuente sin DOI (el kiwi) enlaza a PubMed');
  // Los recordatorios: casi todos, a partir de la hora de acostarse
  const t = (id, h) => P.textoRecordatorio(P.horaRecordatorio(h, P.protocoloPorId(id)), P.protocoloPorId(id));
  check(t('fresco', '23:00') === 'Recordatorio a las 21:30 (hora y media antes de acostarte)' && t('suplementos-sueno', '23:00') === 'Recordatorio a las 22:15 (tres cuartos de hora antes de acostarte)'
    && t('cafe-cierre', '23:00') === 'Recordatorio a las 14:00 (nueve horas antes de acostarte: tu último café)' && t('alcohol-sueno', '23:00') === 'Recordatorio a las 17:00 (seis horas antes de acostarte)'
    && t('movil-fuera', '23:00') === 'Recordatorio a las 22:00 (una hora antes de acostarte)' && t('siesta', '15:00') === 'Recordatorio a las 15:00' && t('descanso-guiado', '16:00') === 'Recordatorio a las 16:00'
    && t('jet-lag', '07:00') === 'Recordatorio a las 07:00 (al levantarte: tu luz)', 'sus recordatorios, con la hora y cómo se dicen (las frases aprobadas)');
  check(P.horaRecordatorio('00:30', P.protocoloPorId('cafe-cierre')) === '15:30' && P.horaDePregunta('14:00', P.protocoloPorId('cafe-cierre')) === '23:00', 'el café, también si te acuestas pasada la medianoche, y al revés');
  check(['fresco', 'suplementos-sueno', 'cafe-cierre', 'alcohol-sueno', 'movil-fuera'].every((id) => P.protocoloPorId(id).recordatorio.comparte.join() === 'horario-sueno,luz-baja')
    && lee('web/src/ui/Protocolos.jsx').includes('[].concat(r.comparte)'), 'los de la hora de acostarse proponen la del horario o la de la luz baja (el primero que tengas)');
  // Sus ilustraciones: la portada y las de apoyo; las parejas, cuadradas
  const deApoyo = (ap) => Object.values(ap || {}).flatMap((v) => (Array.isArray(v) ? v : Object.values(v))).flatMap((v) => (Array.isArray(v) ? v.map(([i]) => i) : [v]));
  const todas = ps.flatMap((p) => [p.img, ...deApoyo(p.apoyo)]);
  check(todas.length === 32 && new Set(todas).size === 32, 'las 32 ilustraciones previstas (portada y apoyo de cada uno), sin repetir');
  const pares = ['protocolo-siesta-corta', 'protocolo-siesta-larga', 'protocolo-alcohol-tranquila', 'protocolo-alcohol-revuelta', 'protocolo-viaje-este', 'protocolo-viaje-oeste'];
  check(todas.filter((i) => L[i]).every((i) => Object.keys(L[i].archivos).length === 3 && L[i].proporcion.join() === (pares.includes(i) ? '1,1' : '16,9')), 'las que ya están en la lista, con sus tres tamaños (las parejas, cuadradas)');
  check(todas.every((i) => L[i]), 'y están todas en la lista');
  check(ps.every((p) => p.momento && p.dura && p.cifra?.length === 3) && P.protocoloPorId('cafe-cierre').cifra[2] === 'Gardiner 2023' && P.protocoloPorId('alcohol-sueno').cifra[2] === 'Pietilä 2018',
    'su momento, lo que lleva y su cifra destacada');
  check(P.protocoloPorId('cafe-cierre').escuchar[0][2].endsWith('jjDj1QubAMM') && P.protocoloPorId('alcohol-sueno').escuchar[0][2].endsWith('wqcMLc2v2WM') && P.protocoloPorId('suplementos-sueno').escuchar.length === 2
    && P.protocoloPorId('jet-lag').escuchar === P.protocoloPorId('luz-manana').escuchar, 'para escuchar: los vídeos de Pelayo del café, el alcohol y los suplementos; los de Juan Antonio Madrid para viajar');
}

console.log('\nPara escuchar mientras entrenas');
{
  const ok = (l) => Array.isArray(l) && l.length >= 1 && l.length <= 2 && l.every(([t, de, url, tipo]) => t && de && /^https:\/\/(www\.youtube\.com\/watch\?v=[\w-]{11}|open\.spotify\.com\/episode\/\w+|www\.ivoox\.com\/[\w-]+\.html)$/.test(url) && ['podcast', 'video'].includes(tipo));
  // (8/12/2026) el suspiro y (9/12/2026) el agua fría, sin vídeos por ahora (Pelayo no tiene uno de estrés, respiración o
  // frío; del autor del libro, ninguno)
  // (9/12/2026) de Alimentación, solo la proteína y el aceite de oliva tienen vídeo de Pelayo
  const sinVideo = ['sol-piel', 'suspiro', 'frio', 'meditar', 'comida-real', 'agua', 'verdura', 'pescado', 'fermentados', 'meta-plan'];
  check(P.PROTOCOLOS.every((p) => (sinVideo.includes(p.id) ? !p.escuchar : ok(p.escuchar))), 'cada protocolo, con uno o dos enlaces (YouTube, Spotify o iVoox) y su tipo (el sol en la piel, el suspiro, el agua fría, la meditación, cinco de Alimentación y meta, obstáculo y plan, sin vídeos por ahora)');
  check(P.protocoloPorId('luz-manana').escuchar === P.protocoloPorId('luz-tarde').escuchar && P.protocoloPorId('luz-manana').escuchar.every(([, de]) => /Juan Antonio Madrid/.test(de)),
    'los de la mañana y la tarde, los dos de Juan Antonio Madrid (cronobiología)');
  const n = P.protocoloPorId('luz-baja').escuchar;
  check(/Hicimos la luz/.test(n[0][0]) && n[1][2] === 'https://www.youtube.com/watch?v=mPEMAS5oBFA' && n[1][3] === 'video' && /Vídeo de Pelayo/.test(n[1][1]), 'el de la noche: la luz artificial (Sánchez Barceló) y el vídeo de Pelayo sobre el sueño');
  check(!/huberman/i.test(JSON.stringify(P.PROTOCOLOS.map((p) => p.escuchar))), 'ninguno del autor del libro');
  const jsx = lee('web/src/ui/Protocolos.jsx');
  check(jsx.includes('Para escuchar mientras entrenas') && jsx.includes('rel="noopener noreferrer"') && jsx.includes('Se abren fuera de la app.'), 'en la ficha, su apartado, con enlaces que se abren fuera');
}

console.log('\nLas 20 mejoras de funcionamiento (2/12/2026)');
{
  const H = '2026-12-02';
  const d = { protocolos: [{ protocolo: 'luz-manana', activo: true, desde: '2026-11-25', aviso_hora: '07:30' }, { protocolo: 'luz-tarde', activo: true, desde: '2026-12-01', aviso_hora: '17:00' }],
    hechos: ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map((fecha) => ({ protocolo: 'luz-manana', fecha })).concat([{ protocolo: 'luz-tarde', fecha: '2026-12-01' }]) };
  check(P.rachaProtocolo(d, 'luz-manana', H) === 4 && P.rachaProtocolo(d, 'luz-manana', '2026-12-03') === 4 && P.rachaProtocolo(d, 'luz-manana', '2026-12-04', { flexible: false }) === 0 && P.rachaProtocolo(d, 'luz-tarde', H) === 1
    && P.rachaProtocolo(d, 'luz-manana', '2026-12-05') === 0,
    '(F1) la racha: los días seguidos hasta hoy (o hasta ayer, si hoy aún no lo ha marcado); dos fallos seguidos la cortan');
  const h = P.historialProtocolo(d, 'luz-manana', H);
  check(h.semanas.length === 5 && h.semanas.every((x) => x.length === 7) && h.semanas[4][0].fecha === '2026-11-30' && h.semanas[0][0].fecha === '2026-11-02' && h.hechos === 4 && h.posibles === 8
    && h.semanas[4][2].hecho && h.semanas[4][3].futuro && h.semanas[3][1].antes, '(F2) sus 5 semanas, de lunes a domingo: lo hecho, lo que aún no ha llegado y lo de antes de activarlo (4 de 8 días)');
  check(P.sePuedeMarcar(H, H) && P.sePuedeMarcar('2026-11-26', H) && !P.sePuedeMarcar('2026-11-25', H) && !P.sePuedeMarcar('2026-12-03', H) && !P.sePuedeMarcar('2026-11-30', H, '2026-12-01'),
    '(F3) se marca a mano lo de la última semana (como la base) y nunca antes de activarlo');
  const pm = P.protocoloPorId('luz-manana'), pb = P.protocoloPorId('luz-baja');
  const st = (hoy, aviso = '21:30') => ({ activo: true, aviso, hoy });
  check(P.proximoAviso(st(false), pb, H, '20:00').cuando === 'hoy' && P.proximoAviso(st(false), pb, H, '22:00').cuando === 'mañana' && P.proximoAviso(st(true), pb, H, '08:00').cuando === 'mañana'
    && P.proximoAviso(st(false, '07:30'), pm, '2026-12-21', '06:00').hora === '08:34' && P.proximoAviso({ activo: true, aviso: null }, pb, H, '08:00') === null
    && P.textoProximo({ cuando: 'hoy', hora: '21:30' }) === 'Próximo recordatorio: hoy a las 21:30', '(F6) el próximo recordatorio: hoy si aún no ha pasado y no lo ha marcado; si no, mañana (con el amanecer)');
  check(P.avisoRecordatorios({ prefs: { desactivados: ['protocolos'] } }) === 'apagados' && P.avisoRecordatorios({ prefs: { desactivados: [] }, permiso: 'denied' }) === 'bloqueadas' && P.avisoRecordatorios({ prefs: { desactivados: [] }, permiso: 'granted' }) === null,
    '(F7) si no le va a llegar: los avisos de protocolos apagados o las notificaciones bloqueadas');
  check(P.atajosHora(pm).join() === '06:30,07:00,07:30,08:00' && P.atajosHora(pb).join() === '23:00,23:30,00:00,00:30', '(F12) las horas rápidas: media hora antes, la de siempre y media y una hora después');
  const t = P.textoCompartir(pb);
  check(t.startsWith('Luz baja por la noche\n\n') && t.includes('Cómo hacerlo:\n1. Dos o tres horas') && t.includes('5. El dormitorio') && !/huberman/i.test(t), '(F13) lo que se comparte: su nombre, su frase y sus pasos');
  check(JSON.stringify(P.resumenSemana(d, H)) === JSON.stringify({ hechos: 5, posibles: 9 }), '(F14) su semana entre todos: los días marcados de los posibles, desde que activó cada uno');
  check(P.siguienteProtocolo(pm).id === 'sol-piel' && P.siguienteProtocolo(P.protocoloPorId('sol-piel')).id === 'luz-tarde' && P.siguienteProtocolo(pb).id === 'luz-manana' && P.siguienteProtocolo(pm, [pm]) === null, '(F10) el siguiente de su sección, dando la vuelta');
  check(P.primerProtocolo().id === 'luz-manana', '(F20) por dónde empezar: el primero con evidencia sólida');
  const mem = new Map();
  const leer = (k) => mem.get(k) ?? null, guardar = (k, v) => mem.set(k, v);
  P.apuntarVisto('luz-baja', leer, guardar); P.apuntarVisto('luz-baja', leer, guardar);
  check(P.protocolosVistos(leer).has('luz-baja') && P.protocolosVistos(leer).size === 1 && P.protocolosVistos(() => { throw new Error('x'); }).size === 0, '(F19) «Nuevo» hasta que lo abre (en el móvil; sin almacenamiento, no se rompe)');
  const tres = { protocolos: ['luz-manana', 'luz-tarde', 'luz-baja'].map((protocolo) => ({ protocolo, activo: true })), hechos: [] };
  check(P.llenoDe(d, 'luz-baja') === null && P.llenoDe(tres, 'luz-baja') === null && P.llenoDe(tres, 'otro').length === 3, '(F5) al llegar a 3, los que puede cambiar por el nuevo');
  const jsx = lee('web/src/ui/Protocolos.jsx'), hoy = lee('web/src/ui/TarjetaProtocolos.jsx'), coach = lee('web/src/ui/coach/ProtocolosCoach.jsx');
  check(jsx.includes("useAtras(!!sec,") && jsx.includes("texto: 'Deshacer'") && jsx.includes('navigator.share') && jsx.includes("aviso('Copiado: pégalo donde quieras')") && jsx.includes('Abrir todas')
    && jsx.includes('Cambiar uno por este') && jsx.includes('Por dónde empezar') && jsx.includes('Tus últimas 5 semanas') && jsx.includes("hecho ? 'hecho' : 'elegir'"),
    'en la ficha: «atrás», deshacer, compartir, abrir todas, cambiar uno por otro, por dónde empezar, sus 5 semanas y su toque');
  check(hoy.includes("vibrar(ultimo ? 'celebrar'") && hoy.includes('¡Todos los de hoy, hechos!') && hoy.includes('Aviso a las') && coach.includes('todos: true') && coach.includes('También probó:'),
    '(F15, F16) en Hoy, la celebración y la hora de cada pendiente; (F17, F18) el coach ve su racha, sus 5 semanas y lo que probó');
  const css = lee('web/src/protocolos.css');
  const vs = new Set((css.slice(css.indexOf('MEJORAS (2/12/2026)')).match(/\bV(\d+)\b/g) || []).map((x) => Number(x.slice(1))));
  check(Array.from({ length: 50 }, (_, i) => i + 1).every((n) => vs.has(n)) && !/prot-[a-z-]+-i:not/.test(css) && !/@keyframes prot-/.test(css), 'las 50 de belleza, en su bloque (los iconos, con su tamaño en el propio icono; sin animaciones nuevas en el común)');
}

console.log('\nOtras 20 de funcionamiento (21-40) y 100 de belleza (51-150), 2/12/2026');
{
  const H = '2026-12-02';   // miércoles
  const mem = () => { const m = new Map(); return [(k) => m.get(k) ?? null, (k, v) => m.set(k, v)]; };
  check(P.textoDias([1, 2, 3, 4, 5]) === 'de lunes a viernes' && P.textoDias([6, 7]) === 'los fines de semana' && P.textoDias([3]) === 'los miércoles' && P.textoDias([1, 3, 5]) === 'lunes, miércoles y viernes'
    && P.textoDias([1, 2, 3, 4, 5, 6, 7]) === null && P.textoDias(null) === null, '(37) los días del recordatorio, dichos');
  const pb = P.protocoloPorId('luz-baja');
  const pausado = { activo: true, aviso: '21:30', hoy: false, pausa: { desde: H, hasta: '2026-12-05' }, enPausa: true, dias: [1, 2, 3, 4, 5] };
  check(P.textoAviso(pausado, pb, H) === 'En pausa: vuelve el 6 dic' && P.textoAviso({ aviso: '21:30', dias: [1, 2, 3, 4, 5] }, pb, H) === 'Recordatorio a las 21:30 (dos horas antes de acostarte), de lunes a viernes'
    && JSON.stringify(P.proximoAviso(pausado, pb, H, '08:00')) === JSON.stringify({ cuando: 'el lunes 7', hora: '21:30', fecha: '2026-12-07' }),
    '(36, 37) en pausa dice cuándo vuelve; el próximo recordatorio se salta la pausa y los días que no ha elegido');
  check(P.faltaPara({ fecha: H, hora: '21:30' }, H, '19:15') === 'en 2 h 15 min' && P.faltaPara({ fecha: H, hora: '21:30' }, H, '21:00') === 'en 30 min' && P.faltaPara({ fecha: '2026-12-03', hora: '07:30' }, H, '21:00') === null,
    '(100) lo que falta para el próximo, si es hoy');
  // (35) la racha flexible y la pausa
  const conDias = (fs, extra = {}) => ({ protocolos: [{ protocolo: 'luz-baja', activo: true, desde: '2026-11-20', ...extra }], hechos: fs.map((fecha) => ({ protocolo: 'luz-baja', fecha })) });
  const seguidos = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'];
  check(P.rachaDetalle(conDias(seguidos), 'luz-baja', H).n === 4 && JSON.stringify(P.rachaDetalle(conDias(['2026-11-29', '2026-11-30', '2026-12-02']), 'luz-baja', H)) === JSON.stringify({ n: 3, comodines: 1 })
    && P.rachaDetalle(conDias(['2026-11-28', '2026-11-29', '2026-12-02']), 'luz-baja', H).n === 1
    && P.rachaDetalle(conDias(['2026-11-28', '2026-11-29', '2026-12-02'], { pausa_desde: '2026-11-30', pausa_hasta: '2026-12-01' }), 'luz-baja', H).n === 3,
    '(35, 36) la racha: un día suelto por semana no la rompe, dos seguidos sí, y los días en pausa no cuentan');
  check(P.buscarProtocolos('pantallas').map((x) => x.id).join() === 'luz-tarde,luz-baja,movil-fuera' && P.buscarProtocolos('MAÑANA').some((x) => x.id === 'luz-manana') && P.buscarProtocolos('', { sello: 'prometedora' }).map((x) => x.id).join() === 'sol-piel,luz-tarde,fresco,descanso-guiado,movil-fuera,jet-lag,suspiro,meditar,comida-real,agua,concentracion'
    && P.buscarProtocolos('', { activos: new Set(['luz-baja']) }).length === 1 && P.buscarProtocolos('xyzzy').length === 0, '(21) buscar sin tildes ni mayúsculas, en título, pasos y preguntas; filtros por sello y «solo los activados»');
  // (26) el día flojo: los domingos nunca, el resto siempre
  const doce = Array.from({ length: 84 }, (_, i) => { const d = new Date(Date.UTC(2026, 11, 1) - i * 864e5).toISOString().slice(0, 10); return d; }).filter((f) => new Date(`${f}T12:00:00Z`).getUTCDay() !== 0);
  const flojo = P.diaFlojo(conDias(doce, { desde: '2026-09-01' }), 'luz-baja', H);
  check(flojo?.dia === 7 && /^Los domingos lo marcas menos \(0 de \d+\)$/.test(flojo.texto) && P.diaFlojo(conDias(seguidos), 'luz-baja', H) === null, '(26) el día de la semana que se le escapa (solo con datos de sobra)');
  const [lee2, pon2] = mem();
  const veintiuno = conDias(Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 11, 2) - i * 864e5).toISOString().slice(0, 10)), { desde: '2026-11-01' });
  const l = P.logrosDe(veintiuno, 'luz-baja', H);
  const n1 = P.logrosNuevos(veintiuno, 'luz-baja', H, lee2, pon2), n2 = P.logrosNuevos(veintiuno, 'luz-baja', H, lee2, pon2);
  check(l.filter((x) => x.hecho).map((x) => x.id).join() === 'racha-7,racha-21,semana' && n1.map((x) => x.id).join() === 'racha-7,racha-21,semana' && n2.length === 0 && P.LOGROS.length === 5,
    '(27) logros: 7, 21 y 66 días, semana perfecta y tres a la vez; cada uno se dice una vez');
  const tresAct = { protocolos: ['luz-manana', 'luz-tarde', 'luz-baja'].map((protocolo) => ({ protocolo, activo: true, desde: '2026-11-16' })),
    hechos: [...['2026-11-23', '2026-11-24', '2026-11-25'].map((fecha) => ({ protocolo: 'luz-baja', fecha })), { protocolo: 'luz-manana', fecha: '2026-11-24' }] };
  const lunes = P.resumenSemanaPasada(tresAct, '2026-11-30');
  check(lunes.hechos === 4 && lunes.posibles === 21 && lunes.mejor.id === 'luz-baja' && P.resumenSemanaPasada({ protocolos: [], hechos: [] }, H) === null, '(28) el resumen del lunes: la semana pasada entre todos y el mejor');
  check(P.rachaTodos({ ...tresAct, hechos: ['2026-11-30', '2026-12-01'].flatMap((fecha) => ['luz-manana', 'luz-tarde', 'luz-baja'].map((protocolo) => ({ protocolo, fecha }))) }, H) === 2, '(138) los días seguidos haciendo todos');
  const ics = P.icsProtocolo(pb, { aviso: '21:30', dias: [1, 3] }, H);
  check(/DTSTART;TZID=Europe\/Madrid:20261202T213000/.test(ics) && /RRULE:FREQ=WEEKLY;BYDAY=MO,WE/.test(ics) && /BEGIN:VALARM/.test(ics) && /\r\n$/.test(ics) && /RRULE:FREQ=DAILY\r\n/.test(P.icsProtocolo(pb, { aviso: '21:30' }, H))
    && P.icsProtocolo(pb, { aviso: null }, H) === null, '(29) el recordatorio para el calendario del móvil (.ics), cada día o los que eligió');
  check(P.enlaceProtocolo('luz-baja', 'https://app.fbe/') === 'https://app.fbe/#protocolo/luz-baja' && P.protocoloDeRuta('#protocolo/luz-baja') === 'luz-baja' && P.protocoloDeRuta('#protocolo/no-existe') === null
    && P.textoRecomendar(pb, 'https://app.fbe/') === 'Te recomiendo el protocolo «Luz baja por la noche»: luces bajas y menos pantalla antes de dormir. Lo tienes aquí: https://app.fbe/#protocolo/luz-baja',
    '(23, 24) el enlace directo a cada protocolo y el mensaje del coach que lo recomienda');
  const [lee3, pon3] = mem();
  check(P.alternarProbar('luz-baja', lee3, pon3).join() === 'luz-baja' && P.paraProbar(lee3).join() === 'luz-baja' && P.alternarProbar('luz-baja', lee3, pon3).length === 0 && P.paraProbar(() => { throw new Error('x'); }).length === 0,
    '(31) «Lo quiero probar», en el móvil (y sin almacenamiento no se rompe)');
  const ck = [{ semana_inicio: '2026-11-16', horas_sueno: '6-7', energia: 3 }, { semana_inicio: '2026-11-30', horas_sueno: '7-8', energia: 4 }, { semana_inicio: '2026-12-07', horas_sueno: '7-8', energia: 3 }];
  const ms = P.meSirve(ck, '2026-12-01');
  check(ms.filas[0].antes === 6.5 && ms.filas[0].despues === 7.5 && ms.filas[1].despues === 3.5 && P.meSirve(ck.slice(0, 2), '2026-12-01') === null && P.meSirve([], '2026-12-01') === null,
    '(22) ¿Me sirve?: el sueño y la energía de sus check-ins, antes y después (solo con datos de los dos lados)');
  const [lee4, pon4] = mem();
  P.ponerEnCola({ id: 'luz-baja', fecha: H, hecho: true }, lee4, pon4); P.ponerEnCola({ id: 'luz-baja', fecha: H, hecho: false }, lee4, pon4);
  const cola = P.leerCola(lee4);
  check(cola.length === 1 && cola[0].hecho === false && P.conCola({ protocolos: [], hechos: [{ protocolo: 'luz-baja', fecha: H }] }, cola).hechos.length === 0 && P.esFalloDeRed(new TypeError('Failed to fetch')) && !P.esFalloDeRed(new Error('Solo se anota')),
    '(32) lo marcado sin conexión se guarda en el móvil (lo último que hizo con cada día) y se ve encima de lo de la base');
  check(P.animoRacha(1) === 'Buen comienzo' && P.animoRacha(7) === 'Vas en racha' && P.animoRacha(66) === 'Ya es un hábito' && P.animoRacha(0) === null && P.nivelLlama(21) === 4 && P.nivelLlama(2) === 1,
    '(106, 91) la frase de ánimo y el tamaño de la llama según la racha');
  check(P.PROTOCOLOS.every((x) => x.momento && x.dura && x.cifra?.length === 3 && P.MOMENTOS[x.momento]) && P.PROTOCOLOS.every((x) => P.minutosLectura(x) >= 1 && P.minutosLectura(x) <= 5)
    && P.cieloDe('07:00') === 'manana' && P.cieloDe('16:00') === 'tarde' && P.cieloDe('22:00') === 'noche' && P.cieloDe('04:00') === 'noche', '(72, 73, 88, 111, 51) momento, cuánto lleva, su cifra, lo que se tarda en leer y el cielo según la hora');
  check(P.anteriorProtocolo(P.protocoloPorId('luz-manana')).id === 'luz-baja' && P.anioFuente('Gooley JJ 2011') === '2011' && P.tipoFuente('Singh S. (revisión Cochrane)', '') === 'revision' && P.tipoFuente('Brown TM', 'Recomendaciones de luz') === 'consenso'
    && JSON.stringify(P.trozosConCifras('Unos 10-15 minutos; más')) === JSON.stringify(['Unos ', ['10-15 minutos'], '; más']) && P.iconoPaso('Pantallas con el brillo al mínimo') === 'movil',
    '(124, 117, 108, 109) el anterior, el año y el tipo de cada fuente, las cifras de los pasos y su icono');
  const equipo = [{ atleta_id: 'a', nombre: 'Ana', protocolos: [{ protocolo: 'luz-baja', activo: true, desde: '2026-11-20' }], hechos: [{ protocolo: 'luz-baja', fecha: '2026-11-26' }] },
    { atleta_id: 'b', nombre: 'Bea', protocolos: [{ protocolo: 'luz-baja', activo: true, desde: '2026-11-20', pausa_desde: '2026-11-30', pausa_hasta: '2026-12-04' }], hechos: [] },
    { atleta_id: 'c', nombre: 'Carlos', protocolos: [{ protocolo: 'luz-baja', activo: true, desde: '2026-11-30' }], hechos: [] }];
  check(P.sinMarcar(equipo, H).map((x) => x.atleta.nombre).join() === 'Ana', '(40) en Revisar: los que llevan 5 días sin marcar (ni los que están en pausa ni los recién activados)');
  // En las pantallas
  const jsx = lee('web/src/ui/Protocolos.jsx'), hoy = lee('web/src/ui/TarjetaProtocolos.jsx'), coach = lee('web/src/ui/coach/ProtocolosCoach.jsx'), rev = lee('web/src/ui/coach/ProtocolosRevisar.jsx');
  check(jsx.includes('alPedirProtocolo') && lee('web/src/ui/atleta/AtletaApp.jsx').includes("h.startsWith('protocolo/')") && lee('web/src/ui/Enlaces.jsx').includes('Abrir el protocolo en la app')
    && coach.includes('textoRecomendar') && rev.includes('sinMarcar') && lee('web/src/ui/coach/Revisar.jsx').includes("import('./ProtocolosRevisar.jsx')") && hoy.includes('marcarConCola') && hoy.includes('vaciarCola')
    && jsx.includes('hablar(t, { forzar: true })') && jsx.includes('aria-live="polite"') && jsx.includes(`'Elige uno y léelo'`) && jsx.includes('pausarProtocolo') && jsx.includes('diasProtocolo') && jsx.includes('notaProtocolo'),
    '(21-40) en la app: el enlace directo, abrirlo desde el chat, recomendar, Revisar aparte, sin conexión, escuchar, el lector de pantalla, el primer uso, pausar, los días y la nota');
  // Cada mejora, con su número en el código (comentarios de las pantallas y del CSS)
  const comentarios = [jsx, hoy, coach, rev, lee('web/src/protocolos.css')].join('\n').match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g).join(' ');
  const nums = new Set((comentarios.match(/\b\d{2,3}\b/g) || []).map(Number));
  const faltan = Array.from({ length: 130 }, (_, i) => i + 21).filter((n) => !(n > 40 && n < 51) && !nums.has(n));
  const css = lee('web/src/protocolos.css');
  check(!faltan.length && !/@keyframes prot-/.test(css) && !/\bsvg\s*\{/.test(css.slice(css.indexOf('OTRAS MEJORAS'))), `cada una de las 120, con su número en el código; sin animaciones nuevas${faltan.length ? ` (faltan: ${faltan.join(', ')})` : ''}`);
}

console.log('\nEn la demo: activarlo, marcarlo, quitarlo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const A = await import('../web/src/datos/api-protocolos.js');
  const { fechaMadrid, sumarDias } = await import('../web/src/logica/fechas.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  const lanza = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
  const p = P.protocoloPorId('luz-manana');
  const hoy = fechaMadrid();
  await b.auth.entrar('ivan@fbe.demo', 'demo');
  check(await b.rpc('protocolos_115') === true && JSON.stringify(await A.leerProtocolos(b)) === '{"protocolos":[],"hechos":[]}', 'la demo tiene la 115 y, de entrada, nada activado');
  const r = await A.activarProtocolo(b, p, P.horaRecordatorio('07:00', p));
  check(r.protocolo === 'luz-manana' && r.nombre === 'Luz natural por la mañana' && r.aviso_hora === '07:30' && r.tras_amanecer === true, 'lo activa con su recordatorio (7:30, esperando al amanecer)');
  await A.marcarProtocolo(b, 'luz-manana', true, hoy);
  await A.marcarProtocolo(b, 'luz-manana', true, sumarDias(hoy, -2));
  let d = await A.leerProtocolos(b);
  check(P.estadoProtocolo(d, 'luz-manana', hoy).hoy && P.estadoProtocolo(d, 'luz-manana', hoy).hechos7 === 2, 'marca hoy y anteayer');
  check((await lanza(() => A.marcarProtocolo(b, 'luz-manana', true, sumarDias(hoy, -7)))).includes('última semana') && (await lanza(() => A.marcarProtocolo(b, 'sueno-horario', true, hoy))).includes('no lo tienes activado'),
    'más atrás de una semana, no; uno sin activar, tampoco');
  await A.activarProtocolo(b, p, null);
  d = await A.leerProtocolos(b);
  check(d.protocolos[0].aviso_hora === null && d.protocolos.length === 1, 'sin recordatorio: se queda activado (para marcarlo en Hoy)');
  await A.activarProtocolo(b, { id: 'b-uno', titulo: 'Uno' }, null); await A.activarProtocolo(b, { id: 'b-dos', titulo: 'Dos' }, null);
  check((await lanza(() => A.activarProtocolo(b, { id: 'b-tres', titulo: 'Tres' }, null))).includes('Como mucho, 3'), 'como mucho 3 a la vez');
  await A.quitarProtocolo(b, 'b-uno'); await A.quitarProtocolo(b, 'b-dos');
  const rt = await A.activarProtocolo(b, P.protocoloPorId('luz-tarde'), '18:30');
  check(rt.antes_atardecer === true && rt.tras_amanecer === false && rt.aviso_hora === '18:30', 'la de la tarde: su recordatorio no pasa de antes de la puesta de sol (migración 116)');
  const sin116 = { ...b, rpc: (f, a) => (f === 'protocolo_activar' && a.p_atardecer !== undefined ? Promise.reject(new Error('Could not find the function public.protocolo_activar(p_amanecer, p_atardecer, p_hora, p_nombre, p_protocolo) in the schema cache')) : b.rpc(f, a)) };
  check((await lanza(() => A.activarProtocolo(sin116, P.protocoloPorId('luz-tarde'), '18:30'))).includes('migración 116') && (await A.activarProtocolo(sin116, p, '07:30')).aviso_hora === '07:30',
    'sin la 116, la de la tarde dice qué falta (la de la mañana, igual que siempre)');
  await A.quitarProtocolo(b, 'luz-tarde');
  await b.auth.salir();
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const ivan = (await api.atletas()).find((a) => /Iván/.test(a.nombre));
  d = await A.leerProtocolos(b, { atleta: ivan.id });
  check(d.protocolos.length === 1 && d.hechos.length === 2, 'el coach ve lo de Iván (lo que tiene activado y los días)');
  check((await lanza(() => A.activarProtocolo(b, p, '08:00'))).includes('cada atleta') && (await lanza(() => A.leerProtocolos(b))).includes('no existe'), 'pero no activa nada por él (y tiene que decir de quién)');
  const copia = await b.rpc('copia_privada');
  check(copia.protocolos_atleta.length === 4 && copia.protocolos_hechos.length === 2, 'va en la copia completa del coach (la parte privada)');
  check(await lanza(() => b.select('protocolos_atleta', {})) !== '' && await lanza(() => b.insert('protocolos_hechos', [{ atleta_id: ivan.id, protocolo: 'luz-manana', fecha: hoy }])) !== '', 'las tablas, solo por sus funciones');
  // Avisos: en una base sin la 115, «protocolos» apagado no se puede guardar; se guarda lo demás (y con la 115, entero)
  await b.auth.salir(); await b.auth.entrar('ivan@fbe.demo', 'demo');
  const conTipos = (ts) => ({ ...b, upsert: (t, f, c) => (t === 'preferencias_notificaciones' && f.desactivados.some((x) => !ts.includes(x))
    ? Promise.reject(Object.assign(new Error('new row violates check constraint "preferencias_notificaciones_validas"'), { code: '23514' })) : b.upsert(t, f, c)) });
  const base = ['habitos', 'nutricion', 'sesion_hecha'];
  const g115 = await crearApi(b).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'protocolos'] });
  const g077 = await crearApi(conTipos([...base, 'repaso', 'suplementos'])).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'protocolos', 'suplementos'] });
  const g064 = await crearApi(conTipos([...base, 'repaso'])).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'protocolos', 'suplementos', 'repaso'] });
  check(g115.desactivados.join() === 'habitos,protocolos' && g077.desactivados.join() === 'habitos,suplementos' && g064.desactivados.join() === 'habitos,repaso'
    && (await crearApi(conTipos(base)).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'repaso'] })).desactivados.join() === 'habitos'
    && (await lanza(() => crearApi(conTipos(['nutricion'])).guardarPreferenciasNotificaciones({ desactivados: ['habitos'] }))).includes('preferencias_notificaciones_validas'),
    'apagar «Tus protocolos» en Avisos: con la 115 se guarda; sin ella, se guarda lo demás (y sin la 077 o la 064, lo mismo con los suyos; otro fallo, se dice)');
  const g140 = await crearApi(b).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'esencial_lunes'] });
  const g139 = await crearApi(conTipos([...base, 'repaso', 'suplementos', 'protocolos'])).guardarPreferenciasNotificaciones({ desactivados: ['habitos', 'esencial_lunes'] });
  check(g140.desactivados.join() === 'habitos,esencial_lunes' && g139.desactivados.join() === 'habitos',
    '(140) apagar «FBE Esencial» (el lunes del coach): con la 140 se guarda; sin ella, se guarda lo demás');
  await b.auth.salir(); await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const sin = { ...b, rpc: (f, a) => (/^protocolos?_/.test(f) ? Promise.reject(new Error(`Could not find the function public.${f} in the schema cache`)) : b.rpc(f, a)) };
  check(await A.leerProtocolos(sin) === null && (await lanza(() => A.activarProtocolo(sin, p, '07:30'))).includes('migración 115'), 'sin la 115 en la base: no se enseña nada, y al tocar se dice qué falta');
}

console.log('\nLa política de privacidad (2026-12.49, solo con la 115)');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  await b.auth.entrar('ivan@fbe.demo', 'demo');
  check(legal.VERSION_LEGAL === '2026-12.88' && legal.VERSION_LEGAL_SIN_120 === '2026-12.51' && legal.VERSION_LEGAL_SIN_119 === '2026-12.50' && legal.VERSION_LEGAL_SIN_117 === '2026-12.49' && legal.VERSION_LEGAL_SIN_115 === '2026-12.48' && await crearApi(b).versionLegal() === '2026-12.88', 'con la 117 (y la 119 y la 120), la 2026-12.57');
  const sin117 = crearApi({ ...b, rpc: (f, a) => (f === 'protocolos_117' ? Promise.reject(new Error('Could not find the function public.protocolos_117 in the schema cache')) : b.rpc(f, a)) });
  check(await sin117.versionLegal() === '2026-12.49', 'con la 115 pero sin la 117, la 2026-12.49');
  const sin = crearApi({ ...b, rpc: (f, a) => (f === 'protocolos_115' ? Promise.reject(new Error('Could not find the function public.protocolos_115 in the schema cache')) : b.rpc(f, a)) });
  check(await sin.versionLegal() === '2026-12.48', 'sin la 115, la 2026-12.48');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'Tus protocolos')?.[1] || '';
  const i = legal.PRIVACIDAD.findIndex(([t]) => t === 'Tus protocolos');
  check(sec.startsWith('En «Protocolos» puedes activar, si quieres, hábitos con evidencia (como salir a la luz por la mañana).') && /la hora del recordatorio que elijas y qué días quieres que te llegue \(el aviso se puede apagar en Ajustes → Avisos\)/.test(sec) && /si lo pausas, desde y hasta qué día/.test(sec) && /una nota corta a un día marcado/.test(sec)
    && /Lo ves tú y tu coach, nadie más\./.test(sec) && /Al quitar uno se guarda sin recordatorio/.test(sec) && sec.endsWith('Va en «Descargar mis datos» y se borra con tu ficha.') && legal.PRIVACIDAD[i - 1][0] === 'Tus suplementos',
    '«Tus protocolos», el párrafo aprobado, detrás de «Tus suplementos»');
  check(PN.NOVEDADES_PRIVACIDAD[38][3] === '2026-12.49' && PN.NOVEDADES_PRIVACIDAD[38][1] === 'Tus protocolos' && PN.NOVEDADES_PRIVACIDAD[38][2].length <= 260 && PN.novedadesDesde('2026-12.48', '2026-12.49').length === 1
    && PN.NOVEDADES_PRIVACIDAD[37][3] === '2026-12.50' && PN.NOVEDADES_PRIVACIDAD[37][2].length <= 260 && PN.novedadesDesde('2026-12.49', '2026-12.50').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'su novedad en el aviso, corta y con un título que no repite otro');
}

console.log('\nEn la app');
{
  const hoy = lee('web/src/ui/atleta/Hoy.jsx'), ficha = lee('web/src/ui/coach/Ficha.jsx'), N = await import('../web/src/logica/notificaciones.js');
  check((hoy.match(/<TarjetaProtocolos irA=\{irA\} \/>/g) || []).length === 2 && hoy.includes("perezoso(() => import('../TarjetaProtocolos.jsx')"), 'la tarjeta de Hoy (se carga aparte), en los dos sitios de los suplementos');
  check(ficha.includes('<ProtocolosCoach atleta={atleta} />'), 'y en la ficha del coach, para mirar');
  const app = lee('web/src/ui/atleta/AtletaApp.jsx');
  check(/const PESTANAS_PROPIO = \[.*\['protocolos', 'Protocolos', 'sol'\]\];/.test(app) && !/!propio && !verBienvenida && <TarjetaProtocolos/.test(hoy),
    'el coach, en su modo atleta, también: la pestaña Protocolos y su tarjeta en Hoy');
  check(N.TIPOS_ATLETA.some(([t]) => t === 'protocolos') && N.RECORDATORIOS.includes('protocolos'), 'su aviso se puede apagar en Ajustes → Avisos');
  const sql = lee('supabase/migraciones/115_protocolos.sql');
  check(/'protocolos'/.test(sql.slice(sql.indexOf('notificaciones_validas'))) && sql.includes("'protocolos_atleta', coalesce("), 'la 115 conoce el aviso «protocolos» y mete sus tablas en la copia privada');
}

console.log('\nLa cafeína, sin consejos que choquen (0.371.1)');
{
  // (23/12/2026, revisando la cita de la EFSA) «Café con hora de cierre» decía «200 de una vez» y, más abajo, «3-6 mg por kilo»:
  // con 80 kg, de 240 a 480. Y faltaba la lactancia. Los consejos van a unos 3 mg por kilo (los 200 mg de una vez de la EFSA);
  // las líneas de la fuente siguen diciendo lo que dice cada estudio.
  const cafe = P.protocoloPorId('cafe-cierre');
  const consejos = P.PROTOCOLOS.flatMap((p) => [...(p.pasos || []), ...(p.preguntas || []).map((q) => q[1])]).filter((x) => /cafe[ií]na|caf[eé]s/i.test(x));
  check(consejos.length > 5 && !consejos.some((x) => /3-6 mg/.test(x)) && consejos.filter((x) => /unos 3 mg por kilo/.test(x)).length === 2, 'ningún consejo pasa de unos 3 mg por kilo de una vez');
  check(cafe.pasos.some((x) => x === 'Como mucho, unos 400 mg al día (unos 4 cafés) y 200 de una vez; si estás embarazada o das el pecho, 200 al día.'), 'el tope del embarazo vale también para la lactancia');
  const f = (d) => cafe.fuentes.find((x) => x[2] === d)?.[1] || '';
  check(/en el embarazo y la lactancia/.test(f('10.2903/j.efsa.2015.4102')) && /3-6 mg por kilo/.test(f('10.1186/s12970-020-00383-4')), 'y cada fuente dice lo que dice su estudio');
}

console.log('\nCada frase, lo que dice su estudio (0.371.2)');
{
  // (23/12/2026) Los 241 estudios con DOI, comparados uno a uno con la frase que los cita (claude/fuentes-doi-comprobadas.md del
  // proyecto). 33 frases no cuadraban del todo; Pelayo aprobó las nuevas el 23/12 a las 14:43. Aquí, que las viejas no vuelvan.
  const L = await import('../web/src/logica/luz.js'), E = await import('../web/src/logica/estres.js'), S = await import('../web/src/logica/semana-base.js');
  const todo = JSON.stringify([P, L, E, S].map((m) => Object.values(m).filter((v) => typeof v !== 'function')));
  const viejas = ['mejora poco o nada', 'comes menos sin propon', 'en dosis altas, suben', 'un café muy cargado', 'preentreno o bebidas energéticas, cuenta', 'Con poca luz durante el día, la misma', 'bajó un 24 %',
    'inflamación en la sangre (36 personas)', '9 de cada 10 personas a un nivel', '151 personas', 'una luz tenue de techo', 'contar ovejas', 'baja el pulso', 'mezclar ritmo suave', 'sin igualar el trabajo', '10 minutos al día con una aplicación',
    'metaanálisis de 57 estudios', 'Ding 2025, 57', 'luz intensa por la mañana mejor', 'un entreno o un examen', 'Lo que pasa factura es que esté alto', 'acabaron viviendo como', 'el suspiro mejoró algo más', 'no mejoraron el sueño frente',
    'quien usa crema mantiene', 'Quien usa crema mantiene', 'la misma comida sin procesar', 'mejor si es pronto', 'calcetines finos', 'Que la proteína repartida', 'más luz de día, con menos.', 'Con 2 días a la semana cumples'];
  const vuelven = viejas.filter((x) => todo.includes(x));
  check(vuelven.length === 0, `ninguna de las frases que no cuadraban con su estudio${vuelven.length ? `: ${vuelven.join(' | ')}` : ''}`);
  const cifra = (id) => P.protocoloPorId(id).cifra;
  check(cifra('alcohol-sueno')[0] === '24 puntos' && /con poco, 9 puntos/.test(cifra('alcohol-sueno')[1]), 'el alcohol quita puntos de un porcentaje, no un tanto por ciento');
  check(/piel clara/.test(cifra('sol-piel')[1]) && /piel clara/.test(L.SABEMOS_LUZ.find((x) => x.id === 'vitamina-d').texto), 'los 13 minutos de sol, para quien se midieron');
  check(/hasta unas seis raciones/.test(cifra('fermentados')[1]) && /usó más cantidad que la de aquí/.test(P.protocoloPorId('fermentados').porque), 'los fermentados dicen cuánto se comió en el ensayo');
  check(/más cuanta más dosis/.test(P.protocoloPorId('pescado').porque), 'el riesgo de fibrilación del omega-3 no es solo de las dosis altas');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
