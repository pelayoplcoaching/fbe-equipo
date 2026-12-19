// (19/12/2026) Las mejoras de comunidad del 19/12 (tanda A, sin migración): lo puro de cada una.
//   node test/comunidad-1219.test.mjs
import { mesesDeAnio, resumenAnioEquipo, datosCompartirAnioEquipo } from '../web/src/logica/anio-equipo.js';
import { palabrasClave, preguntasParecidas, hablaDeCuerpo, ritmoReto, pasosPrimeraSemana, textoPresentacion, diasFuera, resumenAusencia, preguntasPendientes, textoEspera, compararConstancia } from '../web/src/logica/comunidad-1219.js';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };

console.log('\nEl año del equipo');
{
  check(mesesDeAnio(2026, '2026-12-19').length === 12 && mesesDeAnio(2026, '2026-03-02').join() === '2026-01,2026-02,2026-03', 'los meses del año hasta el de hoy');
  check(mesesDeAnio(2026, '2027-01-10').length === 12, 'en enero, el año anterior entero');
  const mes = (sesiones, extra = {}, yo = null) => ({ equipo: { sesiones, semanas_completas: 2, records: 1, retos: 0, reaccion: 'fuerza', racha: 3, miembros: 8, ...extra }, yo });
  const d = {
    porMes: [null, mes(10), mes(30, { reaccion: 'fuego', retos: 2 }, { sesiones: 5, records: 1, animos_dados: 2, animos_recibidos: 1 }), mes(20, { racha: 9, miembros: 11 }, { sesiones: 4, records: 0, animos_dados: 1, animos_recibidos: 0 })],
    eventos: [{ empieza_en: '2026-02-10T18:00:00Z' }, { empieza_en: '2026-03-10T18:00:00Z', cancelado_en: '2026-03-01T10:00:00Z' }, { empieza_en: '2026-06-10T18:00:00Z' }, { empieza_en: '2025-12-10T18:00:00Z' }],
    miembros: [{ creado_en: '2025-11-02T10:00:00Z' }, { creado_en: '2026-02-02T10:00:00Z' }, { creado_en: '2026-03-02T10:00:00Z', salido_en: '2026-03-20T10:00:00Z' }],
  };
  const r = resumenAnioEquipo(d, 2026, '2026-04-15');
  check(r.sesiones === 60 && r.semanas === 6 && r.records === 3 && r.retos === 2, 'suma las sesiones, las semanas completas, los récords y los retos de cada mes');
  check(r.porMes.join() === '0,10,30,20,0,0,0,0,0,0,0,0' && r.mesTop.mes === 'marzo' && r.mesTop.sesiones === 30, 'las sesiones mes a mes y el mejor mes');
  check(r.miembros === 11 && r.racha === 9, 'las personas y la racha, las del último mes con datos');
  check(r.reaccion.clave === 'fuerza' && r.reaccion.meses === 2, 'la reacción que más meses ha sido la más usada');
  check(r.quedadas === 1, 'las quedadas del año ya pasadas (sin las canceladas, las de otro año ni las futuras)');
  check(r.nuevos === 1, 'quién ha entrado este año y sigue dentro');
  check(r.yo.sesiones === 9 && r.yo.records === 1 && r.yo.animosDados === 3 && r.yo.animosRecibidos === 1, 'tu parte: tus sesiones, récords y ánimos');
  check(resumenAnioEquipo({ porMes: [mes(4)] }, 2026, '2026-01-20').yo === null, 'el coach no tiene «Tu parte»');
  check(resumenAnioEquipo({ porMes: [null, null] }, 2026, '2026-02-20').vacio === true, 'sin sesiones, vacío');
  const c = datosCompartirAnioEquipo(r);
  check(c.tipo === 'equipo' && c.etiqueta === 'El 2026 del equipo' && c.nombre === '11 personas' && c.cifra.v === '60' && c.lineas.length === 3, 'la tarjeta para compartir: personas, sesiones y tres líneas');
  check(!/Ana|Tom|\bkg\b|kilo/.test(JSON.stringify(c)) && !JSON.stringify(c).includes('"yo"'), 'sin nombres ni kilos, y sin lo tuyo');
}

console.log('\nAntes de preguntar, lo que ya está contestado');
{
  const faq = [
    { id: 1, pregunta: '¿Cuánta creatina tomo al día?', respuesta: 'r1' },
    { id: 2, pregunta: '¿Puedo entrenar con agujetas?', respuesta: 'r2' },
    { id: 3, pregunta: '¿Qué hago si me duele la rodilla en la sentadilla?', respuesta: 'r3' },
    { id: 4, pregunta: '¿Cuántos días descanso entre sesiones?', respuesta: 'r4' },
  ];
  check([...palabrasClave('¿Cuántas sesiones hago con las agujetas?')].join() === 'sesion,agujeta', 'las palabras que cuentan: sin tildes, sin relleno y en singular');
  check(preguntasParecidas('Hola, ¿la creatina se toma antes o después?', faq).map((q) => q.id).join() === '1', 'una palabra larga en común basta («creatina»)');
  check(preguntasParecidas('Me duele la rodilla al bajar en sentadilla', faq)[0].id === 3, 'dos palabras en común: la del dolor de rodilla en la sentadilla, la primera');
  check(preguntasParecidas('¿Puedo hacer más días?', faq).length === 0 && preguntasParecidas('creatina', faq).length === 0, 'una palabra corta suelta o un texto de menos de 12 letras: nada');
  check(preguntasParecidas('rodilla sentadilla agujetas creatina descanso sesiones', faq, 2).length === 2, 'como mucho, las que se pidan');
}

console.log('\nAviso antes de publicar: peso corporal o calorías');
{
  for (const t of ['He bajado 3 kilos este mes', 'Hoy la báscula marca menos', '¿Cuántas calorías coméis?', 'Estoy en déficit calórico', 'ya he perdido casi 5 kg', 'me sobran unos kilos de más', 'mi IMC es alto', 'voy por 1800 kcal', 'he subido de peso estas fiestas'])
    check(hablaDeCuerpo(t) === true, `avisa: «${t}»`);
  for (const t of ['Hoy 100 kg en sentadilla, récord', 'He subido el peso de la barra', 'Peso muerto con 80 kilos', 'Qué buena la receta de ayer', 'He subido 5 kg en press banca'])
    check(hablaDeCuerpo(t) === false, `no avisa: «${t}»`);
}

console.log('\n«A este ritmo…»');
{
  const r = { modo: 'equipo', medida: 'sesiones', desde: '2026-12-01', hasta: '2026-12-31', objetivo: 100, total: 40 };
  const a = ritmoReto(r, '2026-12-10');   // 40 en 10 días: 4 al día; faltan 60: 15 días → el 25
  check(a.fecha === '2026-12-25' && a.llega === true && a.faltan === 60, 'con 40 de 100 en diez días, se llega el 25 (antes del final)');
  const b = ritmoReto({ ...r, total: 10 }, '2026-12-10'); // 1 al día: faltan 90 → no llega; quedan 21 días: 5 al día
  check(b.llega === false && b.alDia === 5, 'con 10 de 100 no se llega: harían falta 5 al día');
  check(ritmoReto({ ...r, total: 100 }, '2026-12-10') === null && ritmoReto({ ...r, total: 0 }, '2026-12-10') === null, 'conseguido o sin nada todavía: nada');
  check(ritmoReto(r, '2026-12-01') === null && ritmoReto(r, '2027-01-02') === null && ritmoReto(r, '2026-11-30') === null, 'el primer día, antes de empezar o ya terminado: nada');
  check(ritmoReto({ ...r, modo: 'individual' }, '2026-12-10') === null && ritmoReto({ ...r, medida: 'semanas' }, '2026-12-10') === null, 'solo en los retos «Entre todos» de sesiones o de cardio');
}

console.log('\nTu primera semana y tu presentación');
{
  const p = pasosPrimeraSemana({ publicado: true, intencion: true });
  check(p.total === 4 && p.hechos === 2 && p.pasos.map((x) => x.k).join() === 'presentate,anima,reacciona,cuando' && p.pasos[0].hecho && !p.pasos[1].hecho, 'cuatro pasos, en su orden, con lo hecho');
  check(textoPresentacion({ nombre: 'Ana López', entrena: 'Fuerza tres días. ', desde: 'dos años', busca: 'Compañía para no fallar' }) === '¡Hola! Soy Ana y acabo de entrar en el equipo. Entreno fuerza tres días. Llevo dos años. Aquí busco compañía para no fallar.', 'las tres respuestas, hechas un texto');
  check(textoPresentacion({ entrena: 'correr' }) === '¡Hola! Acabo de entrar en el equipo. Entreno correr.', 'lo que falta no sale');
}

console.log('\nMientras no estabas');
{
  const ahora = Date.parse('2026-12-19T10:00:00Z');
  check(diasFuera('2026-12-01T10:00:00Z', ahora) === 18 && diasFuera(null, ahora) === null, 'los días desde la última visita');
  check(resumenAusencia({}, '2026-12-10T10:00:00Z', { ahora }) === null, 'con menos de dos semanas fuera, nada');
  const d = {
    posts: [
      { creado_en: '2026-12-05T10:00:00Z', tipo: 'aviso', autor: { coach: true } }, { creado_en: '2026-12-06T10:00:00Z', tipo: 'texto', autor: {} },
      { creado_en: '2026-12-07T10:00:00Z', tipo: 'texto', mio: true, autor: {} }, { creado_en: '2026-11-20T10:00:00Z', tipo: 'texto', autor: {} },
    ],
    retos: [{ creado_en: '2026-12-08T10:00:00Z', hasta: '2026-12-31' }, { creado_en: '2026-12-02T10:00:00Z', hasta: '2026-12-10' }],
    miembros: [{ creado_en: '2026-12-09T10:00:00Z', perfil_id: 'x' }, { creado_en: '2026-12-09T10:00:00Z', perfil_id: 'yo' }, { creado_en: '2026-12-09T10:00:00Z', perfil_id: 'z', salido_en: '2026-12-12T10:00:00Z' }],
    eventos: [{ creado_en: '2026-12-15T10:00:00Z', empieza_en: '2026-12-27T10:00:00Z' }, { creado_en: '2026-12-15T10:00:00Z', empieza_en: '2026-12-18T10:00:00Z' }],
  };
  const r = resumenAusencia(d, '2026-12-01T10:00:00Z', { ahora, hoy: '2026-12-19', yo: 'yo' });
  check(r.dias === 18 && r.avisos === 1 && r.publicaciones === 1 && r.retos === 1 && r.nuevos === 1 && r.quedadas === 1 && !r.vacio, 'avisos, publicaciones de los demás, retos que siguen, quién ha entrado y quedadas por venir');
  check(resumenAusencia({}, '2026-12-01T10:00:00Z', { ahora }).vacio === true, 'sin nada que contar, vacío');
}

console.log('\nLas preguntas que esperan al coach');
{
  const ahora = Date.parse('2026-12-19T10:00:00Z');
  const posts = [
    { id: 'a', texto: 'uno', creado_en: '2026-12-17T09:00:00Z', autor_id: 'ana' }, { id: 'b', texto: 'dos', creado_en: '2026-12-19T08:00:00Z', autor_id: 'tom' },
    { id: 'c', texto: 'tres', creado_en: '2026-12-18T09:00:00Z', autor_id: 'ana' }, { id: 'd', texto: 'oculta', creado_en: '2026-12-18T09:00:00Z', autor_id: 'ana', oculta: true },
  ];
  const com = [{ post_id: 'c', autor_id: 'coach' }, { post_id: 'a', autor_id: 'tom' }];
  const r = preguntasPendientes(posts, com, (id) => id === 'coach', ahora);
  check(r.map((x) => x.id).join() === 'a,b', 'las que no tienen respuesta del coach (aunque otro haya comentado), las más antiguas primero; sin las ocultas');
  check(r[0].tarde === true && r[0].comentarios === 1 && r[1].tarde === false && r[1].horas === 2, 'cuáles llevan 24 horas o más, y cuántos comentarios tienen');
  check(textoEspera(0) === 'hace un momento' && textoEspera(5) === 'hace 5 h' && textoEspera(49) === 'hace 2 días' && textoEspera(24) === 'hace 1 día', 'cuánto llevan esperando');
}

console.log('\nTú y otra persona');
{
  const ranking = [{ perfil_id: 'yo', yo: true, hechas: 3, previstas: 4, racha: 5 }, { perfil_id: 'ana', hechas: 2, previstas: 3, racha: 1 }, { perfil_id: 'tom', hechas: 0, previstas: 0, racha: 0 }];
  const ins = (c) => c.map((clave) => ({ clave, emoji: '🔥', nombre: clave, conseguida: true }));
  const r = compararConstancia({ ranking, otroId: 'ana', insYo: [...ins(['racha_4', 'retos_5']), { clave: 'x', conseguida: false }], insOtro: ins(['racha_4']), retosYo: ['Reto A', 'Reto B'], retosOtro: ['Reto B', 'Reto C'] });
  check(JSON.stringify(r.filas) === JSON.stringify([['Esta semana', '3 de 4', '2 de 3'], ['Racha', '5 semanas', '1 semana'], ['Insignias', '2', '1']]), 'la semana, la racha y las insignias de los dos');
  check(r.comun.insignias.length === 1 && r.comun.insignias[0].nombre === 'racha_4' && r.comun.retos.join() === 'Reto B', 'en común: las insignias y los retos que tenéis los dos');
  check(compararConstancia({ ranking, otroId: 'tom' }).filas[0][2] === 'Sin sesiones' && compararConstancia({ ranking, otroId: 'tom' }).filas[1][2] === 'Sin racha', 'sin sesiones esta semana o sin racha, lo dice');
  check(compararConstancia({ ranking, otroId: 'nadie' }) === null && compararConstancia({ ranking, otroId: 'ana', yoFuera: true }) === null && compararConstancia({ ranking: ranking.slice(1), otroId: 'ana' }) === null, 'si alguno de los dos no sale en el ranking, nada');
  check(!/kg|kilo|peso/i.test(JSON.stringify(r)), 'nunca kilos');
}

console.log(`\n${ok} correctas, ${mal} fallos`);
process.exit(mal ? 1 : 0);
