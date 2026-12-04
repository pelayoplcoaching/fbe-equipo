// (4/12/2026, capítulo de volumen, FBE Esencial) Lo que se mira antes de la escalera del atasco y «una serie menos»: reglas
// y frases aprobadas el 3/12/2026.
import { LINEA_PLAN_MINIMO, propuestaPlanMinimo } from '../web/src/logica/constancia.js';
import { esfuerzoSemana, textoLejos } from '../web/src/logica/esfuerzo-revision.js';
import { VOL_ARBOL, vinoPoco, recuperaMal, seSaltaMenos, pasoMenos, leFaltaApuntar, sabeHacerlo, seSaltaMas, vaPeor, mayoriaLejos,
  textoMenos, textoVuelve, textoApunta, preguntaTecnica, textoMas, textoPeor, lineaVolumen, BOTONES_VOLUMEN, BOTONES_TECNICA, LINEA_COME,
  claveMenos, clavePunto, claveTecnica, dejarComoEsta } from '../web/src/logica/arbol-volumen.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const CLAVE = /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/;

console.log('1. ¿Ha venido?');
check(vinoPoco(1, 3) && vinoPoco(2, 4) && !vinoPoco(2, 3) && !vinoPoco(3, 3) && vinoPoco(0, 2) && !vinoPoco(0, 0), 'se saltó la mitad o más de sus sesiones: esa semana no cuenta');

console.log('2. ¿Se recupera?');
check(recuperaMal({ llegaMal: true }) === 'llega_mal' && recuperaMal({ molestia: true }) === 'molestia' && recuperaMal({ checkin: { energia: 2, recuperacion: 4 } }) === 'checkin' && recuperaMal({ checkin: { energia: 4, recuperacion: 2 } }) === 'checkin', 'llega mal, molestia en la zona o check-in bajo de energía o de recuperación');
check(recuperaMal({ checkin: { energia: 3, recuperacion: 3 } }) === null && recuperaMal({}) === null && recuperaMal({ checkin: { energia: null, recuperacion: null } }) === null, 'si no, se recupera');
const C = { encendido: true, series: 3, semanaDelPlan: 9 };
check(seSaltaMenos(C) === null && seSaltaMenos({ ...C, encendido: false }) === 'apagado' && seSaltaMenos({ series: 3 }) === 'apagado', 'sale apagada: solo si está encendida');
check(seSaltaMenos({ ...C, series: 2 }) === 'dos_series' && seSaltaMenos({ ...C, semanaDelPlan: 4 }) === 'primeras_semanas' && seSaltaMenos({ ...C, semanaDelPlan: 5 }) === null && seSaltaMenos({ ...C, otroDelMusculo: true }) === 'otro_del_musculo' && seSaltaMenos({ ...C, porTiempo: true }) === 'por_tiempo',
  'nunca por debajo de dos series, ni en sus cuatro primeras semanas, ni en dos ejercicios del mismo músculo, ni en lo que va por tiempo');
{
  const L = '2026-12-07';
  const a = pasoMenos({ hoy: L, atascado: true, mal: 'llega_mal', ctx: C });
  check(a.accion === 'menos' && a.series === 2 && a.nuevo && a.estado.desde === L && a.estado.series_antes === 3, 'atascado y sin recuperarse: una serie menos desde esta semana');
  check(pasoMenos({ hoy: L, atascado: true, mal: null, ctx: C }).accion === null && pasoMenos({ hoy: L, atascado: false, mal: 'checkin', ctx: C }).accion === null && pasoMenos({ hoy: L, atascado: true, mal: 'checkin', ctx: { ...C, series: 2 } }).accion === null, 'si se recupera, si no está atascado o con dos series, nada');
  const otra = pasoMenos({ estado: a.estado, hoy: L, atascado: true, mal: 'llega_mal', ctx: C });
  check(otra.accion === 'menos' && otra.nuevo && otra.series === 2, 'al volver a calcular la misma semana, sale igual');
  const s2 = pasoMenos({ estado: a.estado, hoy: '2026-12-14', mal: null, ctx: C });
  check(s2.accion === 'sigue' && s2.series === 2 && !s2.nuevo && s2.estado.desde === L, 'la segunda semana sigue con una menos (aunque ya llegue bien)');
  const v = pasoMenos({ estado: a.estado, hoy: '2026-12-21', mal: null, ctx: C });
  check(v.accion === 'vuelve' && v.series === 3 && v.estado.volvio === '2026-12-21' && v.fin, 'a las dos semanas, si ya se recupera, vuelve a sus series');
  const v2 = pasoMenos({ estado: v.estado, hoy: '2026-12-21', atascado: true, mal: 'llega_mal', ctx: C });
  check(v2.accion === 'vuelve' && v2.series === 3, 'al volver a calcular esa semana, sale igual');
  const v3 = pasoMenos({ estado: v.estado, hoy: '2026-12-28', atascado: false, mal: null, ctx: C });
  check(v3.accion === null && v3.estado === null, 'y la semana siguiente ya no queda nada apuntado');
  const m = pasoMenos({ estado: a.estado, hoy: '2026-12-21', mal: 'checkin', ctx: C });
  check(m.accion === 'sigue' && m.series === 2 && m.estado.desde === '2026-12-21' && m.estado.veces === 2 && m.estado.series_antes === 3, 'si sigue sin recuperarse, otras dos semanas y se vuelve a mirar (nunca baja otra serie)');
  check(pasoMenos({ estado: m.estado, hoy: '2027-01-04', mal: null, ctx: C }).accion === 'vuelve', 'y vuelve cuando se recupera');
  check(pasoMenos({ estado: a.estado, hoy: '2026-12-21', mal: null, ctx: { encendido: false } }).accion === 'vuelve', 'aunque se apague después, quien iba con una menos recupera su serie');
  const no = dejarComoEsta(a.estado, L);
  const d1 = pasoMenos({ estado: no, hoy: L, atascado: true, mal: 'llega_mal', ctx: C }), d2 = pasoMenos({ estado: no, hoy: '2027-02-22', atascado: true, mal: 'llega_mal', ctx: C }), d3 = pasoMenos({ estado: no, hoy: '2027-03-01', atascado: false, mal: null, ctx: C });
  check(no.no === L && no.series_antes === 3 && d1.accion === 'deja' && d1.series === 3 && d2.accion === 'deja' && d3.accion === null && d3.estado === null, '«Prefiero dejarlo como está»: sus series de siempre y doce semanas sin proponérselo');
}

console.log('4 y 5. ¿Lo apunta? ¿Lo hace bien?');
check(leFaltaApuntar(2, 3) && leFaltaApuntar(0, 3) && !leFaltaApuntar(3, 3) && !leFaltaApuntar(4, 4) && leFaltaApuntar(2, 4) && !leFaltaApuntar(3, 4) && !leFaltaApuntar(0, 0), 'le falta un tercio o más de las series por apuntar');
check(sabeHacerlo({ si: true }) && !sabeHacerlo({ si: false }) && !sabeHacerlo(null), 'solo «Sí, siempre igual» salta el bajar más despacio');

console.log('6. Una serie más, por músculo');
check(seSaltaMas({ pautadas: 12, maximo: 12 }) === 'maximo_nivel' && seSaltaMas({ pautadas: 11, maximo: 12 }) === null && seSaltaMas({}) === null, 'sin pasar el máximo de su nivel para ese músculo');
check(seSaltaMas({ pautadas: 8, maximo: 12, punto: { desde: '2026-10-05' }, hoy: '2026-12-07' }) === 'su_punto' && seSaltaMas({ pautadas: 8, maximo: 12, punto: { desde: '2026-09-07' }, hoy: '2026-12-07' }) === null, 'ni en un músculo que ya encontró su punto, durante doce semanas');
check(seSaltaMas({ pautadas: 8, maximo: 12, lejos: true }) === 'aprieta_antes' && mayoriaLejos(6, 10) && !mayoriaLejos(5, 10) && !mayoriaLejos(0, 0), 'ni si la mayoría de sus series se quedan lejos: primero, apretar');
check(vaPeor({ llegaMal: true }) && vaPeor({ marcaAntes: { kg: 40, reps: 24 }, marcaAhora: { kg: 40, reps: 22 } }) && vaPeor({ marcaAntes: { kg: 40, reps: 24 }, marcaAhora: { kg: 37.5, reps: 30 } })
  && !vaPeor({ marcaAntes: { kg: 40, reps: 24 }, marcaAhora: { kg: 40, reps: 24 } }) && !vaPeor({ marcaAntes: { kg: 40, reps: 24 }, marcaAhora: { kg: 42.5, reps: 20 } }) && !vaPeor({}), 'si con más va peor: pierde repeticiones o empieza a llegar mal');
check(VOL_ARBOL.punto === 12 && VOL_ARBOL.dura === 2 && VOL_ARBOL.minSeries === 2 && VOL_ARBOL.sinMenosHasta === 4, 'los topes aprobados');

console.log('Las frases');
check(textoMenos('Press banca') === 'Llevas tres semanas igual en press banca y vienes llegando justo a tus sesiones. Estas dos semanas, una serie menos: primero recuperar.', 'una serie menos');
check(LINEA_COME === 'También ayuda llegar a tu proteína y no quedarte corto de comida estos días.' && textoVuelve('Press banca', 3) === 'Ya llegas mejor: press banca vuelve a sus 3 series.', 'come por debajo de su plan, y la vuelta');
check(textoApunta('Curl femoral') === 'En curl femoral te faltan series por apuntar. Apúntalas todas estas dos semanas y la app decide con datos.', 'le faltan series por apuntar');
check(preguntaTecnica('Remo en polea') === 'Antes de añadir trabajo: ¿haces remo en polea igual cada semana, con el mismo recorrido y sin impulso?' && BOTONES_TECNICA.join('|') === 'Sí, siempre igual|No siempre', 'la pregunta y sus dos respuestas');
check(textoMas('remo en polea', 'espalda') === 'Remo en polea sigue igual y todo lo demás está en su sitio. Estas dos semanas, una serie más: es un poco más de trabajo para espalda.', 'una serie más, con su músculo');
check(textoPeor(3) === 'Con una serie más ibas peor. Vuelves a 3: por ahora, ese es tu punto.' && BOTONES_VOLUMEN.join('|') === 'Vale|Prefiero dejarlo como está', 'si con más va peor, y los botones de las tarjetas');
check(lineaVolumen('menos', 'press banca') === 'Press banca: esta semana, una serie menos, para recuperar.' && lineaVolumen('otra', 'x') === null, 'la línea de su revisión');
check(textoLejos('Ana', 60) === 'Ana: 60 % de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo.' && LINEA_PLAN_MINIMO === 'Con pocas series, cada una cuenta más: acábalas cuando te sobre una o dos.', 'para el coach, y la línea del plan mínimo');
check(propuestaPlanMinimo([{ id: 'p', prioridad: 'alta', ejercicio: { nombre: 'Prensa', tipo: ['multiarticular'] } }])?.texto?.endsWith(`con 2 series. ${LINEA_PLAN_MINIMO}`) !== false, 'en la sesión del plan mínimo, su texto acaba con esa línea');
check(CLAVE.test(claveMenos('3f2c1a9e-aaaa-bbbb-cccc-1234567890ab')) && CLAVE.test(clavePunto('isquiotibiales')) && CLAVE.test(claveTecnica('3f2c1a9e-aaaa-bbbb-cccc-1234567890ab')), 'las claves caben en la tabla del árbol');

console.log('Volumen y esfuerzo, juntos (para el coach)');
{
  const S = (rpe, n) => Array.from({ length: n }, () => ({ fecha: '2026-12-08', reps: 10, rpe }));
  const e = esfuerzoSemana([...S(5, 7), ...S(8, 3)], '2026-12-07', { atleta: 'Ana López' });
  check(e.senales[0] === 'Ana: 70 % de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo.', 'en «Esfuerzo de la semana», si más de la mitad se quedan lejos');
  check(!esfuerzoSemana([...S(5, 5), ...S(8, 5)], '2026-12-07', { atleta: 'Ana' }).senales.some((x) => /se quedan lejos/.test(x)) && !esfuerzoSemana([...S(5, 4), ...S(8, 1)], '2026-12-07', { atleta: 'Ana' }).senales.some((x) => /se quedan lejos/.test(x)), 'con la mitad justa, o con muy pocas series apuntadas, no');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
