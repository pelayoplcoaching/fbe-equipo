// (1.0.5, puntos 5, 12 y 13) Las cuentas y los textos de la pregunta del mes, el grupo de salida y la racha compartida
// (logica/juntos.js), y que sus pantallas están donde tienen que estar. La base, en esencial-134.test.mjs.
import { readFileSync } from 'node:fs';
import * as J from '../web/src/logica/juntos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');

console.log('La pregunta del mes');
check(J.mesDe('2026-12-16') === '2026-12' && J.mesDe('2026-11-30T23:30:00Z') === '2026-12' && J.mesDe('2026-07-31T22:30:00Z') === '2026-08' && J.mesDe(null) === '',
  'el mes, en Madrid (las 23:30 UTC del 30 de noviembre ya son diciembre)');
check(J.nombreMes('2026-01') === 'enero' && J.nombreMes('2026-12') === 'diciembre' && J.mesAnterior('2027-01') === '2026-12' && J.mesSiguiente('2026-12') === '2027-01' && J.mesSiguiente('2026-03') === '2026-04',
  'nombres de los meses, el anterior y el siguiente (con el cambio de año)');
const notas = [{ id: 'b', creada_en: '2026-12-02T10:00:00Z' }, { id: 'a', creada_en: '2026-11-20T10:00:00Z' }];
check(J.suPreguntaDelMes(notas, '2026-12-16')?.id === 'b' && J.suPreguntaDelMes(notas, '2027-01-03') === null && J.suPreguntaDelMes(null, '2026-12-16') === null, 'la suya de este mes (una al mes)');
check(J.estadoPregunta({}) === 'pendiente' && J.estadoPregunta({ en_votacion: true }) === 'votacion' && J.estadoPregunta({ en_votacion: true, respuesta: 'x' }) === 'contestada', 'pendiente, en votación o contestada');
const L = [
  { id: 1, en_votacion: true, votos: 3, creada_en: '2026-11-05T10:00:00Z' }, { id: 2, en_votacion: true, votos: 5, creada_en: '2026-11-07T10:00:00Z' },
  { id: 3, en_votacion: true, votos: 3, creada_en: '2026-11-02T10:00:00Z' }, { id: 4, en_votacion: true, votos: 9, creada_en: '2026-11-03T10:00:00Z', respondida_en: '2026-12-01T10:00:00Z' },
  { id: 5, en_votacion: false, votos: 0, creada_en: '2026-11-04T10:00:00Z' }, { id: 6, en_votacion: true, votos: 1, creada_en: '2026-11-09T10:00:00Z' },
  { id: 7, en_votacion: true, votos: 20, creada_en: '2026-12-01T10:00:00Z' },
];
check(J.masVotadas(L, '2026-11').map((x) => x.id).join() === '2,3,1', 'las tres más votadas de noviembre, sin contestar ni publicar aparte; a igualdad, la que llegó antes');
check(J.videoValido('https://www.youtube.com/watch?v=abc_12-3') && J.videoValido('https://youtu.be/abc') && J.videoValido('https://m.youtube.com/shorts/x1')
  && !J.videoValido('http://youtube.com/watch?v=a') && !J.videoValido('https://ejemplo.com/v') && !J.videoValido('https://youtube.com/<script>') && !J.videoValido(`https://youtu.be/${'a'.repeat(200)}`), 'el vídeo, solo un enlace de YouTube (lo mismo que la base)');
const P = [{ id: 'n', pregunta: 'Nueva', respuesta: 'Sí', respondida_en: '2026-12-15T09:00:00Z' }, { id: 'v', pregunta: 'Vieja', respuesta: 'No', respondida_en: '2026-11-01T09:00:00Z' }, { id: 's', pregunta: 'Sin contestar', respuesta: null, respondida_en: null }];
check(J.contestadasNuevas(P, '2026-12-01T00:00:00Z').map((x) => x.id).join() === 'n' && J.contestadasNuevas(P, '2026-12-15T09:00:00Z').length === 0, 'el aviso de Hoy: lo contestado después de lo último que vio');
check(J.contestadasNuevas(P, null, '2026-12-16').map((x) => x.id).join() === 'n' && J.contestadasNuevas(P, null, '2027-01-10').length === 0, 'la primera vez, solo lo de las dos últimas semanas (no lo viejo)');
check(J.textoVotos(1) === '1 voto' && J.textoVotos(0) === '0 votos' && J.textoVotos('4') === '4 votos', 'los votos, en singular o plural');

console.log('\nEl grupo de salida');
check(J.lineaGrupo(null) === null && J.lineaGrupo({ personas: 2, entrenado: 1 }) === null, 'con menos de tres, nada');
check(J.lineaGrupo({ personas: 9, entrenado: 4 }) === 'De tu grupo, 4 de 9 ya han entrenado esta semana.' && J.lineaGrupo({ personas: 5, entrenado: 0 }) === 'Nadie de tu grupo ha entrenado aún esta semana. Sois 5.',
  'cuántos han entrenado esta semana, solo cifras');
check(J.lineaSemanaGrupo({ lunes: '2027-01-11', semana: 3 }) === 'Semana 3 para los del lunes 11 de enero' && J.lineaSemanaGrupo(null) === '', '«Semana 3 para los del lunes 11 de enero»');

console.log('\nLa racha compartida');
check(J.limpiarCodigo(' ab-c 234 ') === 'ABC234' && J.codigoValido('ABC234') && !J.codigoValido('ABC1O4') && !J.codigoValido('ABC23') && !J.codigoValido(null), 'el código: seis, en mayúsculas, sin O, 0, I ni 1');
check(J.enlaceRacha('https://atletas.fuerzabasadaenevidencia.com/', 'ABC234') === 'https://atletas.fuerzabasadaenevidencia.com/#hoy/racha-ABC234'
  && J.codigoDeEnlace('#hoy/racha-abc234') === 'ABC234' && J.codigoDeEnlace('hoy/racha-ABC234') === 'ABC234' && J.codigoDeEnlace('#hoy/agujetas') === null && J.codigoDeEnlace('#hoy/racha-ABC') === null,
  'el enlace de invitación lleva a Hoy («#hoy/racha-<código>»), y se lee de vuelta');
check(J.textoSemanas(1) === '1 semana seguida' && J.textoSemanas(4) === '4 semanas seguidas', 'semanas seguidas');
const r = { miembros: [{ id: 'a', yo: true, cumplida: true }, { id: 'b', cumplida: false, nombre: 'Berta' }, { id: 'c', cumplida: true }] };
check(!J.todosCumplen(r) && J.lesFalta(r).map((m) => m.id).join() === 'b' && J.todosCumplen({ miembros: [{ cumplida: true }] }) && !J.todosCumplen({ miembros: [] }), 'quién falta esta semana (sin contarse una misma)');
check(Object.keys(J.RESULTADO_UNIRSE).sort().join() === 'llena,no,ok,tope,ya' && J.RESULTADO_TOQUE.ok('Berta') === 'Le has dado un toque a Berta.' && J.RESULTADO_TOQUE.silencio('Berta') === 'Berta tiene los toques apagados.',
  'lo que se dice tras unirse o dar un toque (los mismos casos que devuelve la base)');

console.log('\nSus pantallas');
const hoy = leer('ui/atleta/Hoy.jsx'), perfil = leer('ui/atleta/Perfil.jsx'), cerca = leer('ui/atleta/EsencialCerca.jsx'), ayuda = leer('ui/atleta/EsencialAyuda.jsx'), com = leer('ui/Comunidad.jsx'), coach = leer('ui/coach/EsencialPreguntas.jsx');
check(/perezoso\(\(\) => import\('\.\/RachaCompartida\.jsx'\), 'RachaHoy'/.test(hoy) && /<RachaHoy \/>/.test(hoy) && /import\('\.\/RachaCompartida\.jsx'\), 'FilaRacha'/.test(perfil) && /<FilaRacha \/>/.test(perfil),
  'la racha, en Hoy (para todos) y en Perfil, en su propio trozo');
check(/<RespuestasNuevas abrir=\{setCentro\} \/>/.test(cerca) && /juntos\.miGrupo\(backend\)/.test(cerca) && /lineaGrupo\(grupo\.datos\)/.test(cerca), 'en el Hoy de FBE Esencial: el aviso de las respuestas nuevas y la línea de su grupo');
check(/function HojaPreguntaMes/.test(ayuda) && /conDirecto\(\) \? <HojaDirectoVivo/.test(ayuda) && /Ver el vídeo de Pelayo/.test(ayuda), 'sin el directo, «La pregunta del mes» (votar incluido) y el vídeo en la respuesta');
check(/data-filtro="grupo"/.test(com) && /autores: filtro === 'grupo'/.test(com), 'en Equipo, el filtro «Mi grupo»');
check(/function PreguntasMes/.test(coach) && /publicarParaVotar/.test(coach) && /contestarPreguntaMes/.test(coach), 'en el panel del coach, publicar para votar y contestar las más votadas');
check(!/api-juntos/.test(leer('datos/api.js')), 'lo de la base va en su propio archivo, fuera de lo que se descarga al abrir');

console.log('\nLa política 2026-12.65');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const sec = legal.PRIVACIDAD.find((x) => x[0] === 'FBE Esencial: la pregunta del mes, tu grupo y la racha compartida');
  const apple = legal.PRIVACIDAD.find((x) => x[0] === 'Antes de crear tu cuenta, y Entrar con Apple');
  check(legal.VERSION_LEGAL === '2026-12.76' && !!sec && /nadie ve quién ha votado qué, ni siquiera Pelayo/.test(sec[1]) && /solo cifras/.test(sec[1]) && /nunca tus kilos, tus sesiones ni nada de salud/.test(sec[1])
    && /retirarlo cuando borras tu cuenta/.test(apple[1]), 'la política: el apartado nuevo (pregunta, grupo y racha) y el permiso de Apple');
  check(PN.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.65' && PN.NOVEDADES_PRIVACIDAD[11][2].length <= 260, 'y su novedad, corta');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
