// (19/12/2026) Las mejoras de comunidad del 19/12 (tanda A, sin migración): lo puro de cada una.
//   node test/comunidad-1219.test.mjs
import { mesesDeAnio, resumenAnioEquipo, datosCompartirAnioEquipo } from '../web/src/logica/anio-equipo.js';
import { palabrasClave, preguntasParecidas, hablaDeCuerpo, ritmoReto, pasosPrimeraSemana, textoPresentacion, diasFuera, resumenAusencia, preguntasPendientes, textoEspera, compararConstancia } from '../web/src/logica/comunidad-1219.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { comunidad1219, falta141, AVISO_141 } from '../web/src/datos/api-comunidad1219.js';
import { cosasDelMes, cuentaPorTipo, textoDiaCalendario, TIPOS_CALENDARIO } from '../web/src/logica/calendario-mes.js';
import { partesMadrid } from '../web/src/logica/fechas.js';
import { ofrecerResumen, textoHilo, leerResumenHilo, comentariosConTexto, INSTRUCCIONES_HILO, MIN_COMENTARIOS_RESUMEN } from '../web/src/logica/resumen-hilo.js';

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

// ---------------------------------------------------------------- (A2) «#sentadilla»: la etiqueta de un ejercicio, con su ficha
console.log('\n«#sentadilla» en el muro (logica/etiquetas.js)');
{
  const E = await import('../web/src/logica/etiquetas.js');
  const fichas = [{ id: 'f1', nombre: 'Press de banca con barra' }, { id: 'f2', nombre: 'Press inclinado con mancuernas' }, { id: 'f3', nombre: 'Sentadilla con barra alta' },
    { id: 'f4', nombre: 'Sentadilla goblet' }, { id: 'f5', nombre: 'Peso muerto rumano' }, { id: 'f6', nombre: 'Dominadas' }];
  check(E.claveEjercicio('Sentadilla con barra alta') === 'sentadillabarraalta' && E.etiquetaDe('Sentadilla con barra alta') === '#sentadilla-barra-alta' && E.etiquetaDe('Peso muerto rumano') === '#peso-muerto-rumano',
    'la etiqueta de una ficha: sin tildes, sin palabras vacías, con guiones');
  check(E.fichaDeEtiqueta('sentadilla', fichas)?.id === 'f3' && E.fichaDeEtiqueta('sentadilla-goblet', fichas)?.id === 'f4' && E.fichaDeEtiqueta('SentadillaGoblet', fichas)?.id === 'f4'
    && E.fichaDeEtiqueta('dominadas', fichas)?.id === 'f6' && E.fichaDeEtiqueta('pesomuerto', fichas)?.id === 'f5' && E.fichaDeEtiqueta('sentadillas', fichas)?.id === 'f3',
    'cada etiqueta, a su ficha: la que se llama igual o la primera que empieza así (y en plural)');
  check(E.fichaDeEtiqueta('se', fichas) === null && E.fichaDeEtiqueta('fbe', fichas) === null && E.fichaDeEtiqueta('sentadilla', []) === null, 'con menos de 3 letras, o sin ficha, ninguna');
  const t = E.trozosConEtiquetas('Hoy #sentadilla y #press-banca. Mira https://web.com/#sentadilla y #fbe, y a#dominadas', fichas);
  check(t.length === 5 && t[1].texto === '#sentadilla' && t[1].ficha.id === 'f3' && t[3].texto === '#press-banca' && t[3].ficha.id === 'f1' && t.map((x) => x.texto).join('') === 'Hoy #sentadilla y #press-banca. Mira https://web.com/#sentadilla y #fbe, y a#dominadas',
    'en un texto: las etiquetas con ficha enlazan; las de dentro de un enlace, las pegadas a una palabra y las que no tienen ficha, no; y el texto queda igual');
  check(E.trozosConEtiquetas('(#dominadas) ¿#sentadilla-?', fichas).filter((x) => x.ficha).map((x) => x.texto).join() === '#dominadas,#sentadilla', 'entre paréntesis, tras «¿» y sin el guion del final');
  check(E.hayEtiqueta('a #s') && !E.hayEtiqueta('web.com/#s') && !E.hayEtiqueta('sin nada'), 'saber si un texto lleva alguna (para no pedir las fichas si no)');
  const en = E.etiquetaEnCurso('Hoy toca #sent', 14);
  check(en?.inicio === 9 && en.consulta === 'sent' && E.etiquetaEnCurso('Hoy toca #sent y', 16) === null && E.etiquetaEnCurso('web.com/#se', 11) === null, 'mientras se escribe: la etiqueta a medias, justo antes del cursor');
  check(E.sugerenciasEtiqueta('sent', fichas).map((f) => f.id).join() === 'f3,f4' && E.sugerenciasEtiqueta('goblet', fichas).map((f) => f.id).join() === 'f4' && E.sugerenciasEtiqueta('s', fichas).length === 0
    && E.sugerenciasEtiqueta('pre', fichas, 1).length === 1, 'las fichas que se proponen: por el principio del nombre o de una palabra, con 2 letras o más y como mucho las que se pidan');
  const r = E.insertarEtiqueta('Hoy toca #sent con calma', en, 'Sentadilla con barra alta');
  check(r.texto === 'Hoy toca #sentadilla-barra-alta con calma' && r.cursor === 9 + '#sentadilla-barra-alta'.length + 1, 'al elegir una, se pone su etiqueta en lugar de lo escrito');
}

// ---------------------------------------------------------------- (A2 #45) El calendario del mes del coach
console.log('\nEl calendario del mes (logica/calendario-mes.js)');
{
  const eventos = [
    { id: 'e1', titulo: 'Quedada en el parque', empieza_en: '2026-12-20T09:00:00Z' },
    { id: 'e2', titulo: 'Del mes que viene', empieza_en: '2027-01-03T09:00:00Z' },
    // las 23:30 en UTC del 31 son ya el 1 de enero en Madrid: no es de diciembre
    { id: 'e3', titulo: 'Nochevieja', empieza_en: '2026-12-31T23:30:00Z' },
  ];
  const programados = [
    { id: 'p1', tipo: 'aviso', texto: 'Esta semana   descargamos: menos series y más técnica, que llega la Navidad y hay que llegar con ganas a enero', publicar_en: '2026-12-22T07:00:00Z' },
    { id: 'p2', tipo: 'encuesta', texto: '¿Quedada el 27?', publicar_en: '2026-12-20T17:15:00Z' },
    { id: 'p3', tipo: 'aviso', texto: 'Sin fecha', publicar_en: null },
  ];
  const retos = [
    { id: 'r1', titulo: 'Diciembre sin fallar', desde: '2026-12-01', hasta: '2026-12-31' },
    { id: 'r2', titulo: 'De noviembre', desde: '2026-11-03', hasta: '2026-12-02' },
    { id: 'r3', titulo: 'Un día', desde: '2026-12-20', hasta: '2026-12-20' },
  ];
  const competiciones = [{ id: 'c1', nombre: 'Ana L.', titulo: 'Campeonato de Madrid', deporte: 'powerlifting', fecha: '2026-12-20', lugar: 'Madrid' }];
  const cosas = cosasDelMes({ clave: '2026-12', eventos, programados, retos, competiciones, partes: partesMadrid, deporte: (k) => (k === 'powerlifting' ? 'Powerlifting' : 'Otro') });
  const de = (d) => cosas.filter((c) => c.fecha === d).map((c) => c.titulo);
  check(cosas.length === 8 && !cosas.some((c) => /mes que viene|Nochevieja|Sin fecha/.test(`${c.titulo} ${c.detalle}`)), 'solo lo del mes, en la fecha de Madrid (lo de enero, fuera; lo programado sin fecha, fuera)');
  check(JSON.stringify(de('2026-12-20')) === JSON.stringify(['Empieza el reto «Un día»', 'Compite Ana L.: Campeonato de Madrid', 'Quedada en el parque', 'Encuesta programada']),
    'en un día: primero lo que dura el día (el reto, la competición) y luego por hora (la quedada a las 10:00, la encuesta a las 18:15)');
  check(de('2026-12-01')[0] === 'Empieza el reto «Diciembre sin fallar»' && de('2026-12-31')[0] === 'Acaba el reto «Diciembre sin fallar»' && de('2026-12-02')[0] === 'Acaba el reto «De noviembre»'
    && cosas.filter((c) => c.x.id === 'r3').length === 1, 'los retos, el día que empiezan y el que acaban (si es el mismo, una vez; si empezó el mes anterior, solo cuando acaba)');
  const p1 = cosas.find((c) => c.clave === 'p-p1');
  check(p1.tipo === 'programado' && p1.titulo === 'Aviso programado' && p1.hora === '08:00' && p1.detalle.length <= 70 && p1.detalle.endsWith('…') && !/\s{2}/.test(p1.detalle),
    'lo programado: «Aviso programado», la hora a la que sale (en Madrid) y el principio del texto');
  check(cosas.find((c) => c.tipo === 'competicion').detalle === 'Powerlifting · Madrid', 'la competición, con el deporte y el sitio');
  const ley = cuentaPorTipo(cosas);
  check(JSON.stringify(ley.map((l) => [l.tipo, l.n])) === JSON.stringify([['evento', 1], ['programado', 2], ['reto', 4], ['competicion', 1]]) && ley[0].texto === TIPOS_CALENDARIO[0][1],
    'la leyenda: cuántas hay de cada tipo, en el orden de siempre');
  check(cuentaPorTipo(cosasDelMes({ clave: '2026-12', eventos: [eventos[0]], partes: partesMadrid })).length === 1, 'un atleta (solo eventos) no tiene leyenda que enseñar');
  check(textoDiaCalendario('2026-12-20', 4, true, (d) => `domingo ${Number(d.slice(8))}`) === 'domingo 20: 4 en el calendario (hoy)' && textoDiaCalendario('2026-12-21', 0, false, (d) => d) === '2026-12-21',
    'cada día, para los lectores de pantalla, con cuántas cosas tiene');
}

// ---------------------------------------------------------------- (A2 #11) El resumen de un hilo largo, en el iPhone
console.log('\nEl resumen de un hilo largo (logica/resumen-hilo.js)');
{
  const post = { id: 'p', autor: { nombre: 'Ana L.' }, texto: '¿Alguien más entrena a primera hora? A las 7 el gimnasio está vacío' };
  const com = (i, extra = {}) => ({ id: `c${i}`, autor: { nombre: i % 3 ? `Persona ${i}` : 'Pelayo', coach: !(i % 3) }, texto: `Comentario número ${i}, entreno a las ${6 + (i % 3)}`, creado_en: `2026-12-1${i % 10}T0${i % 10}:00:00Z`, ...extra });
  const siete = Array.from({ length: 7 }, (_, i) => com(i + 1));
  check(MIN_COMENTARIOS_RESUMEN === 8 && !ofrecerResumen(siete) && ofrecerResumen([...siete, com(8)]), 'se ofrece desde 8 comentarios con texto');
  check(!ofrecerResumen([...siete, com(8, { oculto: true })]) && !ofrecerResumen([...siete, com(8, { retenido: true })]) && !ofrecerResumen([...siete, com(8, { texto: '  ' })]),
    'los ocultos, los pendientes de revisión y los que no tienen texto (una pegatina, una foto) no cuentan');
  const ocho = [...siete, com(8)].reverse();
  const t = textoHilo(post, ocho);
  const lineas = t.split('\n');
  check(lineas[0].startsWith('Publicación de Ana L.: ¿Alguien más') && lineas.length === 9 && lineas.some((l) => l.startsWith('Coach: ')) && /Comentario número 1,/.test(lineas[1]),
    'el texto: la publicación y una línea por comentario, en orden, con «Coach» para el coach');
  const largo = Array.from({ length: 40 }, (_, i) => com(i + 1, { texto: `${'palabra '.repeat(30)}${i}`, creado_en: `2026-12-19T10:${String(i).padStart(2, '0')}:00Z` }));
  const tl = textoHilo(post, largo);
  check(tl.length <= 3700 && /\(antes hubo \d+ comentarios más\)/.test(tl) && tl.trim().endsWith('39'), 'un hilo muy largo: se queda con lo último y dice cuántos quedan fuera');
  const r = leerResumenHilo('idea: Varios entrenan a las 7 y el gimnasio está vacío\n- idea: El coach recomienda calentar más\nidea: Hay 12 personas a esa hora\nrespuesta: Sí, se puede cambiar el día\nrespuesta: otra', t);
  check(r && r.ideas.length === 2 && r.ideas[0].startsWith('Varios entrenan a las 7') && r.respuesta === 'Sí, se puede cambiar el día', 'lee las ideas y una respuesta; la que trae una cifra que no está en el hilo («12 personas»), fuera');
  check(leerResumenHilo('No sé', t) === null && leerResumenHilo('respuesta: algo', t) === null && leerResumenHilo('idea: Se habla de entrenar\nrespuesta: ninguna', t).respuesta === null,
    'sin ideas, nada; «respuesta: ninguna» no se enseña');
  check(/no des consejos ni diagnósticos/.test(INSTRUCCIONES_HILO) && /no añadas cifras/.test(INSTRUCCIONES_HILO), 'las instrucciones: solo lo escrito, sin consejos ni cifras inventadas');
  check(comentariosConTexto([com(2, { creado_en: '2026-12-19T12:00:00Z' }), com(1, { creado_en: '2026-12-19T11:00:00Z' })]).map((c) => c.id).join() === 'c1,c2', 'en orden de llegada');
}

// ---------------------------------------------------------------- (141) con la demo, que hace lo mismo que la migración
console.log('\nLa 141 en la app (con la demo)');
{
  const mensaje = async (fn) => { try { await fn(); return null; } catch (e) { return e.message; } };
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  const c = comunidad1219(api, b);
  const como = (quien) => b.auth.entrar(`${quien}@fbe.demo`, 'demo');
  await como('ruben');
  check((await c.con141()) === true, 'la sonda: la demo tiene la 141');
  const rub = api.uid();
  // Retos entre amigos
  const r = await c.crearRetoAmigos({ titulo: 'Entre amigos, 12 sesiones', tipo: 'meta', medida: 'sesiones', objetivo: 12 });
  check(/^[A-HJ-NP-Z2-9]{6}$/.test(r.codigo), `Rubén crea un reto entre amigos (código ${r.codigo})`);
  check(/objetivo/.test(await mensaje(() => c.crearRetoAmigos({ titulo: 'Sin objetivo', tipo: 'meta' }))), 'uno de meta común pide su objetivo');
  await como('carlos');
  const car = api.uid();
  check((await c.unirmeRetoAmigos(r.codigo.toLowerCase())) === r.id && /ningún reto en marcha/.test(await mensaje(() => c.unirmeRetoAmigos('ZZZZZZ'))), 'Carlos entra con el código');
  let mios = await c.retosAmigos();
  check(mios.length === 1 && mios[0].personas.length === 2 && mios[0].personas.every((x) => Number.isInteger(x.valor)) && mios[0].mio === false, 'y lo ve, con lo que lleva cada uno');
  // Temporada y llama
  const t = await c.temporada();
  check(t && t.filas.length >= 2 && t.filas.some((x) => x.yo) && t.filas.every((x) => Number.isInteger(x.semanas) && Number.isInteger(x.sesiones)) && Array.isArray(t.anterior.podio), 'la temporada: semanas completas y sesiones de cada uno, y el podio anterior');
  const ll = await c.llama();
  check(ll && ll.pct === 60 && Number.isInteger(ll.semanas) && /Solo el coach/.test(await mensaje(() => c.ajustarLlama(50))), 'la llama del equipo, y su porcentaje no lo cambia un atleta');
  // Mis personas
  await c.seguirPersona(rub, true, true);
  check((await c.misPersonas())[rub]?.avisar === true && /ya te sigues/.test(await mensaje(() => c.seguirPersona(car, true))), 'Carlos sigue de cerca a Rubén, con aviso');
  await c.seguirPersona(rub, false);
  check(Object.keys(await c.misPersonas()).length === 0, 'y deja de seguirle');
  // Gimnasio y estado
  await c.guardarGimnasio('  Gimnasio   Central ');
  await c.guardarEstado('viaje');
  await como('ruben');
  const fichas = await c.fichas();
  check(fichas[car]?.gimnasio === 'Gimnasio Central' && fichas[car]?.estado === 'viaje', 'Rubén ve el gimnasio y el estado de Carlos');
  // Competiciones
  const hoy = new Date().toISOString().slice(0, 10);
  const en20 = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  const comp = await c.guardarCompeticion({ titulo: 'Campeonato regional', deporte: 'powerlifting', fecha: en20, lugar: 'Madrid' });
  check(!!comp && /de hoy a dentro de un año/.test(await mensaje(() => c.guardarCompeticion({ titulo: 'Pasada', deporte: 'carrera', fecha: '2020-01-01' }))), 'Rubén apunta su competición');
  await como('carlos');
  check((await c.suerteCompeticion(comp, true)) === 1, 'Carlos le desea suerte');
  const comps = await c.competiciones();
  check(comps.length === 1 && comps[0].nombre === 'Rubén M.' && comps[0].suerte === 1 && comps[0].yo_suerte === true && comps[0].fecha > hoy, 'y el equipo la ve con sus cuentas');
  // Me ha servido
  const muro = await api.muro({ limite: 30 });
  const pregunta = muro.posts.find((p) => p.tema === 'pregunta');
  const comentarios = await b.select('comunidad_comentarios', { eq: { post_id: pregunta.id }, cols: 'id,autor_id' });
  const delCoach = comentarios.find((k) => k.autor_id !== car);
  check((await c.meHaServido(delCoach.id, true)) === 1 && (await c.servidoCuentas([delCoach.id]))[delCoach.id]?.mio === true, 'Carlos marca «Me ha servido» en la respuesta del coach');
  check((await c.ayudados(delCoach.autor_id)) === 1, 'y cuenta en a cuántas personas ha ayudado');
  // Un vídeo de técnica, en el muro
  await como('ruben');
  const rubAtleta = (await b.select('atletas', { eq: { perfil_id: rub }, cols: 'id' }))[0].id;
  const vids = (await b.select('archivos', { eq: { tipo: 'video_tecnica', atleta_id: rubAtleta }, cols: 'id,atleta_id,fecha,ruta' })).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
  const [vNuevo, vViejo] = vids;
  check((await c.videoCompartido(vNuevo.id)).post === null, 'el vídeo de Rubén, sin compartir todavía');
  const pv = await c.compartirVideo(vNuevo.id, '  Por fin sale  ');
  check(!!pv && (await c.videoCompartido(vNuevo.id)).post === pv && /ya está compartido/.test(await mensaje(() => c.compartirVideo(vNuevo.id))), 'Rubén comparte su vídeo en el equipo (una vez por vídeo)');
  await como('carlos');
  const deMuro = await c.videosDePosts((await api.muro({ limite: 40 })).posts.map((x) => x.id));
  const tec = deMuro[pv]?.tecnica;
  check(tec && /Sentadilla/.test(tec.ejercicio) && tec.nota === 3 && tec.puntos.length === 3 && tec.puntos.filter((k) => k.e === 'mal').length === 1 && tec.corregido === true
    && !/kg|tempo|reps/i.test(JSON.stringify(tec)), 'Carlos lo ve en el muro con la corrección (nota y puntos), sin kilos ni tempo');
  check(/^(blob:|https?:)/.test(String(await c.urlVideoDePost(pv))) && /Solo puedes compartir un vídeo de técnica tuyo/.test(await mensaje(() => c.compartirVideo(vViejo.id)))
    && /Solo el coach/.test(await mensaje(() => c.proponerVideo(vViejo.id))), 'puede reproducirlo; y ni comparte el de otro ni lo propone');
  await como('pelayo');
  check((await c.proponerVideo(vViejo.id)) === 'pendiente' && (await c.videoCompartido(vViejo.id)).propuesta === 'pendiente' && /ya está compartido/.test(await mensaje(() => c.proponerVideo(vNuevo.id))), 'el coach propone compartir otro vídeo de Rubén');
  await como('ruben');
  await c.responderVideo(vViejo.id, false);
  check((await c.videoCompartido(vViejo.id)).propuesta === 'rechazada' && (await c.videoCompartido(vViejo.id)).post === null, 'Rubén dice que no: no se comparte');
  await como('pelayo'); await c.proponerVideo(vViejo.id);
  await como('ruben');
  const pv2 = await c.responderVideo(vViejo.id, true, 'Mi primera semana, para que veáis el cambio');
  check(!!pv2 && (await c.videoCompartido(vViejo.id)).propuesta === 'aceptada' && (await c.videosDePosts([pv2]))[pv2]?.tecnica?.nota === 2, 'y a la segunda dice que sí: compartido, con su nota');
  await api.borrarDeComunidad({ id: pv });
  await como('carlos');
  check((await c.urlVideoDePost(pv)) === null && !(await c.videosDePosts([pv]))[pv], 'Rubén lo quita del equipo: Carlos deja de verlo al momento');
  // Salir
  await api.salirComunidad({ borrar: false });
  await como('ruben');
  mios = await c.retosAmigos();
  check(mios[0].personas.length === 1 && !(await c.fichas())[car], 'al salir Carlos: fuera del reto y sin su gimnasio a la vista');
  // La política 2026-12.67 y «Descargar mis datos»
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const secc = (t) => legal.PRIVACIDAD.find((x) => x[0] === t)?.[1] || '';
  {
    const ip = legal.PRIVACIDAD.find((x) => x[0] === 'La app de iPhone')?.[1] || '';
    check(/resumir un hilo largo de la comunidad \(con Apple Intelligence, solo con lo que ya ves en ese hilo; el resumen no se guarda\)/.test(ip)
      && PN.NOVEDADES_PRIVACIDAD[12][3] === '2026-12.68' && PN.NOVEDADES_PRIVACIDAD[12][2].length <= 260 && PN.novedadesDesde('2026-12.67', '2026-12.68').length === 1,
      '(A2 #11) la política 2026-12.68: el resumen de un hilo, en tu iPhone (y su novedad, corta)');
  }
  check(legal.VERSION_LEGAL === '2026-12.80' && legal.VERSION_LEGAL_SIN_141 === '2026-12.66' && await api.versionLegal() === '2026-12.80', 'con la 141, la política vigente (2026-12.69 desde el amigo invisible)');
  const sin141 = crearApi({ ...b, rpc: (f, a) => (f === 'comunidad_141' ? Promise.reject(new Error('Could not find the function public.comunidad_141 in the schema cache')) : b.rpc(f, a)) });
  check(await sin141.versionLegal() === '2026-12.66' && (await comunidad1219(sin141, b).con141()) === false, 'sin la 141, la base se queda en la 2026-12.66 y la app no enseña nada de la tanda');
  check(secc('Tus vídeos de técnica').startsWith('Tus vídeos de técnica siguen siendo privados: los veis tú y tu coach. Solo si tú decides compartir uno en el equipo')
    && secc('Tus vídeos de técnica').includes('nunca los kilos, el tempo ni lo que habéis hablado sobre el vídeo') && !secc('Tus vídeos de técnica').includes('nadie más. Si al enviar')
    && secc('La comunidad, a tu medida').includes('A quién sigues de cerca («Mis personas») solo lo ves tú.') && secc('La comunidad, a tu medida').includes('tu gimnasio y tu estado'),
    'la política dice que un vídeo solo se ve si se comparte (con la corrección, sin kilos) y lo demás que se ve solo si se elige');
  check(PN.NOVEDADES_PRIVACIDAD[13][3] === '2026-12.67' && PN.NOVEDADES_PRIVACIDAD[13][2].length <= 260 && PN.novedadesDesde('2026-12.66', '2026-12.67').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'su novedad en el aviso de privacidad, corta y con un título que no repite otro');
  await como('ruben');
  const d141 = await b.rpc('comunidad_mis_datos_141', {});
  check(d141.videos_compartidos.length === 1 && d141.videos_compartidos[0].lo_que_se_ve?.nota === 2 && d141.propuestas_de_compartir_video.length === 1 && d141.propuestas_de_compartir_video[0].estado === 'aceptada'
    && !/kg|tempo/i.test(JSON.stringify(d141.videos_compartidos)), '«Descargar mis datos» lleva los vídeos que ha compartido y las propuestas de su coach');
  // Sin la migración
  check(await mensaje(async () => falta141({ message: 'Could not find the function public.comunidad_reto_amigos_crear in the schema cache' })) === `${AVISO_141} (supabase/migraciones/141_comunidad_1219.sql).`
    && await mensaje(async () => falta141(new Error('Otra cosa'))) === 'Otra cosa', 'sin la 141 en la base, lo dice (y los demás errores, tal cual)');
}

// ---------------------------------------------------------------- (142) El amigo invisible, con la demo (como la migración)
console.log('\nEl amigo invisible de ánimos (la demo, como la 142)');
{
  const { FRASES_AMIGO, proximoLunes, empiezaValido, quedanHoy, AMIGO_INVISIBLE_VISIBLE, amigoInvisibleVisible } = await import('../web/src/logica/amigo-invisible.js');
  check(AMIGO_INVISIBLE_VISIBLE === false && amigoInvisibleVisible() === false, '(20/12) oculto hasta el año que viene');
  const { falta142, AVISO_142 } = await import('../web/src/datos/api-comunidad1219.js');
  check(FRASES_AMIGO.length === 8 && proximoLunes('2026-12-19') === '2026-12-21' && proximoLunes('2026-12-21') === '2026-12-28' && empiezaValido('2026-12-19', '2026-12-20') && !empiezaValido('2026-12-19', '2026-12-19')
    && !empiezaValido('2026-12-19', '2027-01-30') && quedanHoy({ mandados_hoy: 2 }) === 1, 'lo puro: las ocho frases, el lunes que viene y qué días valen para empezar');
  const sql = (await import('node:fs')).readFileSync(new URL('../supabase/migraciones/142_amigo_invisible.sql', import.meta.url), 'utf8');
  check(FRASES_AMIGO.every((f) => sql.includes(`'${f}'`)), 'las frases de la app son las mismas que las de la base');
  const b2 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api2 = crearApi(b2);
  const c2 = comunidad1219(api2, b2);
  const como2 = (quien) => b2.auth.entrar(`${quien}@fbe.demo`, 'demo');
  const { fechaMadrid, sumarDias } = await import('../web/src/logica/fechas.js');
  const hoy2 = fechaMadrid();
  const error = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
  await como2('ruben');
  check(/Solo el coach/.test(await error(() => c2.amigoOrganizar(sumarDias(hoy2, 2)))), 'un atleta no lo organiza');
  await como2('pelayo');
  check(await c2.con142() === true && await c2.amigo() === null, 'la demo tiene la 142; aún no hay ninguno');
  check(/entre mañana/.test(await error(() => c2.amigoOrganizar(hoy2))), 'que empiece entre mañana y dentro de un mes');
  const id = await c2.amigoOrganizar(sumarDias(hoy2, 2));
  const coach0 = await c2.amigo();
  check(!!id && coach0.estado === 'apuntarse' && coach0.coach === true && coach0.apuntados === 0 && /Ya hay/.test(await error(() => c2.amigoOrganizar(sumarDias(hoy2, 3)))), 'el coach lo organiza (uno a la vez)');
  for (const q of ['ruben', 'carlos', 'lucia']) { await como2(q); await c2.amigoApuntarme(id, true); await new Promise((r) => setTimeout(r, 30)); }
  const a0 = await c2.amigo();
  check(a0.apuntados === 3 && a0.yo_apuntado === true && a0.a_quien === null && a0.participantes === 0, `se apuntan (${a0.apuntados}); el sorteo, el primer día`);
  check(/no está en marcha/.test(await error(() => c2.amigoAnimar(1))), 'antes de empezar, no se anima');
  const directo = await b2.select('comunidad_amigo_parejas').then((r) => r.length, (e) => e.message);
  check(directo === 0 || /permiso|No tienes/i.test(String(directo)), 'nadie lee las tablas directamente (van por las funciones)');
  const legal2 = await import('../web/src/legal.js');
  const PN2 = await import('../web/src/logica/privacidad-novedades.js');
  const med = legal2.PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
  check(legal2.VERSION_LEGAL === '2026-12.80' && legal2.VERSION_LEGAL_SIN_142 === '2026-12.68' && await api2.versionLegal() === '2026-12.80'
    && /amigo invisible de ánimos que organiza tu coach/.test(med) && /nadie más lo sabe, ni tu coach/.test(med) && med.trim().endsWith('y después lo borra.') === med.trim().endsWith('y después lo borra.')
    && med.indexOf('amigo invisible') < med.indexOf('Todo esto va en «Descargar mis datos»')
    && PN2.NOVEDADES_PRIVACIDAD[11][3] === '2026-12.69' && PN2.NOVEDADES_PRIVACIDAD[11][2].length <= 260, '(142) la política 2026-12.69: el amigo invisible (y su novedad, corta)');
  const sin142 = crearApi({ ...b2, rpc: (f, a) => (f === 'comunidad_142' ? Promise.reject(new Error('Could not find the function public.comunidad_142 in the schema cache')) : b2.rpc(f, a)) });
  check(await sin142.versionLegal() === '2026-12.68', 'sin la 142, la base se queda en la 2026-12.68');
  await como2('pelayo');
  await c2.amigoCancelar(id);
  check((await c2.amigo()).estado === 'cancelada' && (await c2.amigo()).motivo === 'coach', 'el coach lo puede cancelar');
  check(/[Ee]sto aún no está disponible/.test(await (async () => { try { falta142({ message: 'Could not find the function public.comunidad_amigo in the schema cache' }); } catch (e) { return e.message; } return ''; })())
    && AVISO_142.includes('142'), 'sin la 142 en la base, lo dice');
}

// ---------------------------------------------------------------- (143) La pregunta del día, las gracias, el bingo, el pulso, los grupos y las horas
console.log('\nLa pregunta del día, las gracias, el bingo, el pulso, los grupos y las horas (la demo, como la 143)');
{
  const mensaje = async (fn) => { try { await fn(); return null; } catch (e) { return e.message; } };
  const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
  const L = await import('../web/src/logica/comunidad-143.js');
  const { falta143, AVISO_143 } = await import('../web/src/datos/api-comunidad1219.js');
  const sql = (await import('node:fs')).readFileSync(new URL('../supabase/migraciones/143_comunidad_rituales.sql', import.meta.url), 'utf8');
  check(L.PREGUNTAS_LIGERAS.length === 30 && L.PREGUNTAS_LIGERAS.every((q) => sql.includes(`'${q}'`)) && sql.includes(`'${L.PREGUNTA_LUNES}'`) && sql.includes(`'${L.PREGUNTA_VIERNES}'`)
    && L.BINGO.every(([id]) => sql.includes(`'${id}'`)), 'las preguntas y las casillas de la app son las de la base');
  check(L.preguntaDe('2026-12-21').tipo === 'lunes' && L.preguntaDe('2026-12-25').tipo === 'viernes' && L.preguntaDe('2026-12-22') === null
    && L.preguntaDe('2026-12-22', { ligera: true }).tipo === 'ligera' && L.preguntaDe('2026-12-21', { rituales: false, ligera: true }).tipo === 'ligera'
    && L.preguntaDe('2026-12-21', { propia: '¿Y hoy?' }).tipo === 'coach' && L.preguntaLigera('2026-01-05') === L.PREGUNTAS_LIGERAS[0] && L.preguntaLigera('2026-02-04') === L.PREGUNTAS_LIGERAS[0],
    'lo puro: el lunes y el viernes, los rituales; el resto, la ligera (una por día, en orden); la del coach manda');
  check(L.limpiarRespuesta('  hola   equipo ').texto === 'hola equipo' && !!L.limpiarRespuesta('x'.repeat(81)).error, 'una respuesta: una línea, hasta 80 letras');
  const orden = L.ordenBingo('2026-12-01');
  check(orden.length === 9 && new Set(orden).size === 9 && orden.join() === L.ordenBingo('2026-12-20').join() && orden.join() !== L.ordenBingo('2027-01-01').join()
    && L.lineasBingo(orden, [orden[0], orden[4], orden[8]]).n === 1 && L.lineasBingo(orden, orden).bingo && !L.lineasBingo(orden, orden.slice(1)).bingo,
    'el cartón: el mismo todo el mes, otro el siguiente; líneas y bingo');
  check(L.textoHorasPunta([0, 0, 0, 0, 0, 0, 0, 3, 1, ...Array(10).fill(0), 2, 0, 0, 0, 0]) === 'Las horas con más compañía: de 7:00 a 8:00 y de 19:00 a 20:00.'
    && L.textoHorasPunta(Array(24).fill(0)) === null && L.textoDiaPunta([1, 4, 2, 0, 0, 0, 0]) === 'El día con más gente, el martes.', 'las horas punta, en una frase');
  const b3 = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api3 = crearApi(b3);
  const c3 = comunidad1219(api3, b3);
  const como3 = (quien) => b3.auth.entrar(`${quien}@fbe.demo`, 'demo');
  await como3('ruben');
  check(await c3.con143() === true && await api3.versionLegal() === '2026-12.80', 'la demo tiene la 143 (y la política vigente)');
  let pd = await c3.preguntaDia();
  check(pd?.pregunta === '¿Qué vais a entrenar hoy?' && pd.tipo === 'coach' && pd.respuestas.length === 2 && !pd.respuestas.some((r) => r.yo), 'Rubén ve la pregunta de hoy (la del coach) y lo que han contestado Carlos y Lucía');
  await c3.responderPregunta('  Espalda   y bíceps ');
  pd = await c3.preguntaDia();
  check(pd.respuestas.length === 3 && pd.respuestas.find((r) => r.yo)?.texto === 'Espalda y bíceps', 'contesta en una línea');
  check(await mensaje(() => c3.responderPregunta('x'.repeat(81))) === 'La respuesta, en una línea: como mucho 80 letras', 'como mucho 80 letras');
  const personas = await api3.personasComunidad();
  const carlos = Object.entries(personas).find(([, p]) => p.nombre === 'Carlos V.')?.[0];
  check(await mensaje(() => c3.darGracias(carlos, 'ok')) === 'Cuenta por qué, entre 3 y 140 letras', 'las gracias: cuenta por qué');
  await c3.darGracias(carlos, 'por la idea de la quedada');
  let gr = await c3.gracias();
  check(gr.length === 3 && gr.some((g) => g.mia && g.para === carlos) && gr.some((g) => g.para_mi), 'da las gracias a Carlos y ve las de la semana (las suyas y las que le han dado)');
  const bg = await c3.bingo();
  check(bg.orden.length === 9 && ['pregunta', 'gracias'].every((k) => bg.hechas.includes(k)) && bg.equipo.personas >= 2, `el bingo se marca solo (${bg.hechas.join(', ')})`);
  let pu = await c3.pulso();
  check(pu.activo === true && pu.hecho === false, 'el pulso está en marcha y Rubén aún no ha contestado');
  await c3.votarPulso(4);
  check((await c3.pulso()).hecho === true && await mensaje(() => c3.votarPulso(5)) === 'Este mes ya has contestado', 'contesta una vez');
  const hs = await c3.horas();
  check(hs && typeof hs.personas === 'number', 'cuándo entrena el equipo (o «hacen falta 3»)');
  check(await c3.rituales() === null && await c3.grupos() === null && await c3.horas('muro') === null, 'lo del coach, no');
  await como3('carlos'); await c3.votarPulso(5);
  await como3('lucia'); await c3.votarPulso(3);
  await como3('pelayo');
  pu = await c3.pulso();
  check(pu.meses[0].n === 3 && pu.meses[0].media === 4 && pu.meses[0].reparto.join() === '0,0,1,1,1', 'el coach: con tres respuestas, la media y el reparto (nunca quién)');
  const rt = await c3.rituales();
  check(rt.rituales && rt.pregunta_dia && rt.pulso && rt.dias.length === 14 && rt.dias[0].tipo === 'coach', 'el coach ve los ajustes y las dos semanas que vienen');
  await c3.ponerPregunta(rt.dias[1].dia, '¿Qué música lleváis?');
  check((await c3.rituales()).dias[1].pregunta === '¿Qué música lleváis?', 'pone su pregunta para mañana');
  const gp = await c3.grupos();
  check(gp && gp.corredores >= 1, `cuántos hay en cada grupo (${JSON.stringify(gp)})`);
  await api3.publicarEnComunidad({ texto: 'Domingo, rodaje largo zz143', paraGrupo: 'corredores' });
  await como3('ruben');
  const muroR = await api3.muro({ limite: 40 });
  await como3('carlos');
  const muroC = await api3.muro({ limite: 40 });
  check(!muroR.posts.some((x) => x.texto === 'Domingo, rodaje largo zz143') && muroC.posts.some((x) => x.texto === 'Domingo, rodaje largo zz143' && x.para_grupo === 'corredores'),
    'un aviso para los corredores: Carlos (corredor) lo ve; Rubén, no');
  await como3('pelayo');
  const ev = await api3.guardarEvento({ titulo: 'Rodaje zz143', fecha: sumarDias(hoyISO(), 3), hora: '10:00', lugar: 'El Retiro' });
  check(await c3.repetirEvento(ev.id, 4) === 4, 'el coach repite un evento cuatro semanas más');
  const evs = (await api3.eventosComunidad()).filter((x) => x.titulo === 'Rodaje zz143');
  check(evs.length === 5 && new Set(evs.map((x) => x.serie_id)).size === 1, 'cinco eventos, la misma serie');
  check(await c3.cancelarSerie(evs[0].serie_id) === 5, 'y los cancela todos de una vez');
  await como3('ruben');
  const md = await b3.rpc('comunidad_mis_datos_143', {});
  check(md.pregunta_del_dia.length === 1 && md.gracias_dadas.length === 1 && md.gracias_recibidas.length === 1 && md.pulso_contestado.length === 1 && !JSON.stringify(md).includes('"nota"'),
    '«Descargar mis datos» lleva sus respuestas, sus gracias y qué meses contestó el pulso (no qué contestó)');
  const legal3 = await import('../web/src/legal.js');
  const PN3 = await import('../web/src/logica/privacidad-novedades.js');
  const med = legal3.PRIVACIDAD.find((x) => x[0] === 'La comunidad, a tu medida')?.[1] || '';
  check(legal3.VERSION_LEGAL === '2026-12.80' && legal3.VERSION_LEGAL_SIN_143 === '2026-12.69' && /pregunta del día/.test(med) && /no se guarda con tu nombre/.test(med)
    && med.indexOf('pulso') < med.indexOf('Todo esto va en «Descargar mis datos»') && PN3.NOVEDADES_PRIVACIDAD[10][3] === '2026-12.70' && PN3.NOVEDADES_PRIVACIDAD[10][2].length <= 260
    && new Set(PN3.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN3.NOVEDADES_PRIVACIDAD.length, '(143) la política 2026-12.70 (y su novedad, corta y con título propio)');
  const sin143 = crearApi({ ...b3, rpc: (f, a) => (f === 'comunidad_143' ? Promise.reject(new Error('Could not find the function public.comunidad_143 in the schema cache')) : b3.rpc(f, a)) });
  check(await sin143.versionLegal() === '2026-12.69', 'sin la 143, la base se queda en la 2026-12.69');
  check(await mensaje(async () => falta143({ message: 'Could not find the function public.comunidad_dar_gracias in the schema cache' })) === `${AVISO_143} (supabase/migraciones/143_comunidad_rituales.sql).`, 'sin la 143 en la base, lo dice');
}

console.log(`\n${ok} correctas, ${mal} fallos`);
process.exit(mal ? 1 : 0);
