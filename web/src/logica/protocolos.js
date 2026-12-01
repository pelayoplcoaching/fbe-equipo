// Protocolos FBE (propuesta del 1/12/2026, Claude Doc «Protocolos FBE: el marco y el primero»): hábitos con evidencia que
// cada atleta puede activar, con su recordatorio según el protocolo y su «Hecho» en Hoy (migración 115).
// Salen de los tipos del libro de protocolos que lee Pelayo, pasados por la evidencia y escritos con nuestras palabras (sin
// el nombre del autor ni textos del libro). Seis secciones de los diez tipos: Relaciones, Creatividad y Aprendizaje se
// quedan fuera (se salen de FBE) y el microbioma va dentro de Alimentación.
//
// Cada protocolo: su sección, su ilustración, la frase (y una corta, para la tarjeta de Hoy), el sello de la evidencia, cómo hacerlo, por qué funciona, sus
// preguntas, cuándo consultar antes, sus fuentes y su recordatorio. Las secciones sin protocolos salen con «Pronto».
// La pestaña se ve con algún protocolo (logica/protocolos-ver.js, HAY_PROTOCOLOS, aparte para que esto no vaya al arranque).

export const IMG_PORTADA = 'protocolos';
export const IMG_PRONTO = 'protocolos-pronto';

export const SECCIONES_PROTOCOLOS = [
  { id: 'sueno', titulo: 'Sueño', frase: 'Dormir mejor para recuperar mejor', img: 'protocolos-sueno' },
  { id: 'luz', titulo: 'Luz', frase: 'La luz del día ordena tu reloj', img: 'protocolos-luz' },
  { id: 'estres', titulo: 'Control del estrés', frase: 'Bajar revoluciones cuando lo necesitas', img: 'protocolos-estres' },
  { id: 'movimiento', titulo: 'Movimiento y entrenamiento', frase: 'Lo que suma a lo que ya entrenas', img: 'protocolos-movimiento' },
  { id: 'alimentacion', titulo: 'Alimentación', frase: 'Hábitos que valen con o sin plan de comida', img: 'protocolos-alimentacion' },
  { id: 'motivacion', titulo: 'Motivación y constancia', frase: 'Ponértelo fácil para no fallar', img: 'protocolos-motivacion' },
];

// Las del marco, para lo que llegue después («¿Me sirve?») y lo que ya se usa (el recordatorio y el «Hecho»)
export const IMG_MARCO = { recordatorio: 'protocolos-recordatorio', hecho: 'protocolos-hecho', meSirve: 'protocolos-me-sirve' };

export const SELLOS = {
  solida: ['Evidencia sólida', 'ok'],
  prometedora: ['Evidencia prometedora', 'morado'],
  debil: ['Evidencia débil', 'aviso'],
};

// Como mucho, a la vez (lo mismo que la migración 115)
export const MAX_ACTIVOS = 3;

// Los protocolos aprobados (texto aprobado por Pelayo: documento «Protocolos FBE: el marco y el primero»)
// (1/12/2026) Para escuchar mientras entrenas (idea de una atleta; candidatos aprobados por Pelayo): [título, de quién y dónde,
// enlace, 'podcast' | 'video']. Se abren fuera de la app
const ESCUCHA_RELOJ = [
  ['Mejorando el sueño y poniendo en hora nuestro reloj biológico', 'Pódcast · Fitness Revolucionario, con el cronobiólogo Juan Antonio Madrid · iVoox', 'https://www.ivoox.com/episodio-174-mejorando-sueno-poniendo-en-audios-mp3_rf_34066950_1.html', 'podcast'],
  ['España, un país que duerme mal', 'Pódcast · El podcast de Jana Fernández, con Juan Antonio Madrid · Spotify', 'https://open.spotify.com/episode/1HK2JWBFI97GRFuJgvF00i', 'podcast'],
];

export const PROTOCOLOS = [
  {
    id: 'luz-manana', seccion: 'luz', titulo: 'Luz natural por la mañana', img: 'protocolo-luz-manana',
    corto: 'Unos minutos fuera, en la primera hora tras levantarte',
    frase: 'Sal fuera en la primera hora después de levantarte: la luz del día pone en hora tu reloj interno y te ayuda a dormir mejor por la noche.',
    sello: 'solida', selloPor: 'La luz de la mañana adelanta el reloj interno; los minutos son orientativos.',
    recordatorio: { pregunta: '¿A qué hora te levantas?', defecto: '07:00', minutos: 30, trasAmanecer: true },
    // Las ilustraciones de apoyo (1/12/2026, de Pelayo; propuesta en el Doc): cuánto rato según el cielo (en el paso 2, con sus
    // minutos, que pone la app: las imágenes no llevan números), moverse mientras (paso 3), el reloj interno y fuera o tras el
    // cristal (en «Por qué funciona») y madrugar (en su pregunta). Si falta una imagen, su sitio no sale.
    apoyo: {
      tira: { paso: 1, imagenes: [['protocolo-luz-sol', 'Con sol', '5-10 min'], ['protocolo-luz-nublado', 'Nublado', 'Unos 15 min'], ['protocolo-luz-encapotado', 'Muy encapotado', '30 min o más']] },
      pasos: { 2: 'protocolo-luz-paseo' },
      porque: ['protocolo-luz-reloj', 'protocolo-luz-ventana'],
      preguntas: { 0: 'protocolo-luz-madrugar' },
    },
    pasos: [
      'En la primera hora tras levantarte, sal fuera. Cuanto antes, mejor.',
      'Unos 5-10 minutos si hace sol, unos 15 si está nublado y 30 o más si está muy encapotado.',
      'No hace falta estar quieto: camina, ve andando al trabajo, saca al perro o tómate el café fuera. Y sumas pasos.',
      'Con la cara al cielo abierto. Nunca mires al sol directamente: si deslumbra, aparta la vista.',
      'Las gafas graduadas y las lentillas valen. Esos minutos, si puedes, sin gafas de sol.',
    ],
    porque: 'Tu reloj interno dura algo más de 24 horas y se pone en hora cada día con la luz que entra por los ojos. La luz fuerte de la mañana lo adelanta: estás más despierto de día y por la noche te entra el sueño a una hora más razonable. Dentro de casa suele haber al menos diez veces menos luz que fuera, incluso nublado.',
    preguntas: [
      ['¿Y si me levanto antes de que amanezca?', 'Enciende las luces de casa al levantarte y sal en cuanto haya luz; de camino al trabajo cuenta. En invierno puede ayudar una lámpara de luz intensa (10.000 lux), pero no es necesaria.'],
      ['¿Sirve si está nublado?', 'Sí: fuera hay mucha más luz que dentro aunque esté gris. Ese día, más rato.'],
      ['¿Vale a través de la ventana o del coche?', 'Mucho menos. Mejor que nada, pero si puedes, sal.'],
      ['¿Puedo llevar gafas o lentillas?', 'Sí. Las de sol, mejor quítatelas esos minutos, salvo que te las haya indicado tu oftalmólogo.'],
      ['¿Me puede dañar los ojos o la piel?', 'Por la mañana el sol pega mucho menos que al mediodía. No mires al sol directamente.'],
      ['¿Tengo que ver el amanecer?', 'No. Lo que cuenta es la luz de la primera hora después de levantarte.'],
      ['¿Y si un día no puedo?', 'No pasa nada: tu reloj depende de lo que haces varios días seguidos, no de uno.'],
      ['¿Cuenta si entreno fuera por la mañana?', 'Sí, y suma dos veces: luz y movimiento.'],
    ],
    consulta: 'Consulta antes si tienes trastorno bipolar o una enfermedad de la retina, o si tomas medicación que da fotosensibilidad (por la piel, sobre todo en verano). Lo mismo si vas a usar una lámpara de luz intensa.',
    escuchar: ESCUCHA_RELOJ,
    fuentes: [
      ['Brown y cols., PLoS Biol 2022', 'Recomendaciones de luz de día, tarde y noche (consenso de expertos)', '10.1371/journal.pbio.3001571'],
      ['Khalsa y cols., J Physiol 2003', 'La luz fuerte adelanta o retrasa el reloj según la hora', '10.1113/jphysiol.2003.040477'],
      ['Wright y cols., Curr Biol 2013', 'El reloj interno con solo luz natural', '10.1016/j.cub.2013.06.039'],
      ['Stothard y cols., Curr Biol 2017', 'Un fin de semana de luz natural adelanta el reloj', '10.1016/j.cub.2016.12.041'],
      ['Figueiro y cols., Sleep Health 2017', 'Más luz por la mañana y mejor sueño en oficinistas', '10.1016/j.sleh.2017.03.005'],
      ['Windred y cols., PNAS 2024', 'Días más luminosos, noches más oscuras y salud (88.905 personas)', '10.1073/pnas.2405924121'],
    ],
  },
  // (2.º, 1/12/2026) Del capítulo de la luz al final de la tarde se queda lo que tiene base: más luz de día hace que la de la
  // noche frene menos la melatonina. Fuera: la hora exacta de la puesta de sol, los «dos osciladores», los 15 segundos de
  // luz y mirar al sol. Su recordatorio, a la hora que elige para salir, pero no después de media hora antes de que se ponga
  // el sol en Madrid (migración 116)
  {
    id: 'luz-tarde', seccion: 'luz', titulo: 'Luz de día por la tarde', img: 'protocolo-luz-tarde',
    corto: 'Unos minutos fuera antes de que se haga de noche',
    frase: 'Sal un rato fuera por la tarde, antes de que anochezca: cuanta más luz de día recibes, menos te afecta al sueño la luz de casa y de las pantallas por la noche.',
    sello: 'prometedora', selloPor: 'En el laboratorio, más luz de día hace que la de la noche frene menos la melatonina; la hora de la puesta de sol no se ha probado.',
    recordatorio: { pregunta: '¿A qué hora sueles poder salir por la tarde?', defecto: '17:00', minutos: 0, antesAtardecer: true },
    // Sus ilustraciones (de Pelayo, 1/12/2026): de día y de noche en «Por qué funciona», el balcón en el paso 3, la plaza en
    // invierno en «¿Y si a esa hora estoy trabajando?» y, en «¿Sustituye a la de la mañana?», las dos luces juntas
    apoyo: {
      porque: ['protocolo-luz-tarde-noche'],
      pasos: { 2: 'protocolo-luz-tarde-balcon' },
      preguntas: { 0: 'protocolo-luz-tarde-invierno', 4: [['protocolo-luz-sol', 'Por la mañana'], ['protocolo-luz-atardecer', 'Por la tarde']] },
    },
    pasos: [
      'Por la tarde, sal fuera un rato antes de que anochezca. Si puedes, en la última hora de luz.',
      'Unos 10-15 minutos; más si está nublado.',
      'Vale cualquier excusa: volver andando del trabajo, una vuelta a la manzana, el balcón o la terraza. Y si entrenas fuera, mejor.',
      'Con la cara al cielo abierto. No mires al sol, aunque esté bajo y parezca suave.',
      'Esos minutos, si puedes, sin gafas de sol (las graduadas y las lentillas valen).',
    ],
    porque: 'Lo que la luz te hace por la noche depende de la que has recibido durante el día. Si pasas la jornada dentro, con poca luz, tus ojos se vuelven más sensibles y la luz de casa y de las pantallas frena más la melatonina, la hormona que te prepara para dormir. Con más luz de día, ese efecto es menor. La tarde es un buen momento para sumarla, sobre todo si la mañana se te escapa o trabajas en interior.',
    preguntas: [
      ['¿Y si a esa hora estoy trabajando?', 'Sal en algún momento de la tarde, aunque sea una vuelta a la manzana o unos minutos al balcón. En invierno, aprovecha el descanso de la comida.'],
      ['¿Tengo que ver la puesta de sol?', 'No. Basta con estar fuera con luz de día. Verla es un extra.'],
      ['¿Sirve si está nublado?', 'Sí: fuera hay mucha más luz que dentro aunque esté gris. Ese día, más rato.'],
      ['¿Puedo mirar al sol si está bajo?', 'No. Al atardecer parece suave, pero mirarlo puede dañar la retina. Basta con estar fuera, de cara al cielo.'],
      ['¿Sustituye a la luz de la mañana?', 'No, se suman. La de la mañana pone en hora tu reloj; la de la tarde suma luz de día y hace que la de la noche te afecte menos.'],
      ['¿Entonces ya puedo usar el móvil por la noche sin problema?', 'Ayuda, pero no lo arregla todo. Por la noche, cuanta menos luz, mejor: baja las luces y deja las pantallas un rato antes de dormir.'],
      ['¿Cuenta si entreno fuera por la tarde?', 'Sí, y suma dos veces: luz y movimiento.'],
      ['¿Y si un día no puedo?', 'No pasa nada: cuenta la luz que recibes varios días seguidos.'],
    ],
    consulta: 'Consulta antes si tienes trastorno bipolar o una enfermedad de la retina, o si tomas medicación que da fotosensibilidad (por la piel, sobre todo en verano).',
    escuchar: ESCUCHA_RELOJ,
    fuentes: [
      ['Hébert y cols., J Pineal Res 2002', 'Una semana con más luz de día y la luz de la noche frena menos la melatonina (12 personas)', '10.1034/j.1600-079x.2002.01885.x'],
      ['Smith y cols., J Clin Endocrinol Metab 2004', 'Tres días con muy poca luz de día y la de la noche la frena más (8 personas)', '10.1210/jc.2003-032100'],
      ['Chang y cols., J Physiol 2011', 'Con poca luz previa, la misma luz mueve el reloj un 60-70 % más', '10.1113/jphysiol.2010.201194'],
      ['Kozaki y cols., J Physiol Anthropol 2015', 'Tres horas de luz intensa por la mañana y la luz de la noche ya no frena la melatonina (12 hombres)', '10.1186/s40101-015-0067-1'],
      ['Brown y cols., PLoS Biol 2022', 'Recomendaciones de luz de día, tarde y noche (consenso de expertos)', '10.1371/journal.pbio.3001571'],
    ],
  },
  // (3.º, 1/12/2026) Del capítulo de evitar la luz fuerte antes de dormir se queda lo mejor probado: la luz normal de casa por
  // la noche retrasa la melatonina. Cambia la hora (dos o tres horas antes, como pide el consenso, y no una) y fuera las
  // bombillas especiales, las marcas, lo de los ratones (ánimo, dopamina, habénula), los 15 segundos y lo de los niños. Su
  // recordatorio, dos horas antes de la hora de acostarse que elige (sin migración: la misma columna de la hora)
  {
    id: 'luz-baja', seccion: 'luz', titulo: 'Luz baja por la noche', img: 'protocolo-luz-baja',
    corto: 'Luces bajas y menos pantalla antes de dormir',
    frase: 'En las horas antes de acostarte, baja las luces de casa y el brillo de las pantallas: la luz de la noche retrasa la melatonina y te quita sueño.',
    sello: 'solida', selloPor: 'En el laboratorio, la luz de la noche retrasa la melatonina y el sueño; cuánto te cambia en casa varía de una persona a otra.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:30', minutos: -120, nota: 'dos horas antes de acostarte' },
    // Sus ilustraciones (de Pelayo, 1/12/2026): de la luz del techo a oscuras (en el paso 1), la mesilla con el móvil boca
    // abajo (paso 3), el pasillo con la luz de enchufe (en la del baño) y la vuelta del entreno (en la de entrenar)
    apoyo: {
      tira: { paso: 0, etiqueta: 'De más luz a menos', imagenes: [['protocolo-luz-baja-techo', 'Luz de techo, blanca', 'La que más frena'], ['protocolo-luz-baja-lampara', 'Lámpara baja, cálida', 'Mejor'], ['protocolo-luz-baja-oscuro', 'Al dormir', 'A oscuras']] },
      pasos: { 2: 'protocolo-luz-baja-movil' },
      preguntas: { 6: 'protocolo-luz-baja-pasillo', 7: 'protocolo-luz-baja-entreno' },
    },
    pasos: [
      'Dos o tres horas antes de acostarte, baja las luces de casa: apaga la del techo y quédate con lámparas bajas, de luz cálida.',
      'La luz justa para ver y moverte con seguridad. Cuanta menos, mejor.',
      'Pantallas con el brillo al mínimo y lejos de la cara. La última hora, mejor sin ellas.',
      'Si lees antes de dormir, mejor en papel, con una lámpara pequeña.',
      'El dormitorio, lo más oscuro que puedas. Si te levantas por la noche, una luz pequeña y tenue, a ras del suelo, en vez de la del techo.',
    ],
    porque: 'Por la noche, tus ojos son muy sensibles a la luz. La luz normal de una casa basta para retrasar la melatonina, la hormona que te prepara para dormir: te entra el sueño más tarde y tu reloj interno se va retrasando. A algunas personas les afecta incluso con muy poca luz. Lo que más cuenta es cuánta luz te llega a los ojos: que sea cálida ayuda, pero una luz cálida muy fuerte también frena la melatonina.',
    preguntas: [
      ['¿Cuánto antes tengo que bajar las luces?', 'Lo ideal, dos o tres horas antes de acostarte. Si te cuesta, empieza por la última hora y ve adelantándolo.'],
      ['¿Sirve el modo noche del móvil?', 'Por sí solo, poco. Lo que más cuenta es bajar el brillo y alejar la pantalla, o dejarla.'],
      ['¿Y las gafas que filtran la luz azul?', 'No hay pruebas claras de que mejoren el sueño. Si las usas, que no sea en vez de bajar las luces, y nunca para conducir de noche.'],
      ['¿Tengo que cambiar las bombillas?', 'No hace falta: basta con apagar la del techo y usar lámparas bajas. Si cambias alguna, mejor de luz cálida y que se pueda regular.'],
      ['¿Y la tele?', 'Molesta menos que el móvil o la tableta porque está más lejos, pero también suma. Baja el brillo y no te duermas con ella puesta.'],
      ['¿Y si salgo a cenar o al cine?', 'Disfrútalo. Cuenta lo que haces casi todas las noches, no una.'],
      ['¿Y para ir al baño de noche?', 'Una luz pequeña y tenue (de enchufe o con sensor, a ras del suelo) basta para ver por dónde pisas. Encender la del techo te espabila más.'],
      ['¿Puedo entrenar por la noche?', 'Sí: entrenar por la tarde o por la noche no empeora el sueño. Solo un entreno muy intenso que acabe menos de una hora antes de acostarte puede retrasarlo un poco. Al volver a casa, luces bajas.'],
    ],
    consulta: 'Consulta antes si ves mal, tienes problemas de equilibrio o te has caído alguna vez: no te quedes a oscuras, deja luz suficiente para ver el suelo. Y si trabajas a turnos o duermes mal casi todas las noches, consúltalo: esto ayuda, pero no sustituye una valoración.',
    escuchar: [
      ['Hicimos la luz y perdimos la noche', 'Pódcast · El podcast de Jana Fernández, con el catedrático de Fisiología Emilio Sánchez Barceló · iVoox', 'https://www.ivoox.com/276-hicimos-luz-perdimos-la-audios-mp3_rf_160143428_1.html', 'podcast'],
      ['No necesitas 8 horas de sueño ni ir al Gym: esto dice la ciencia', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=mPEMAS5oBFA', 'video'],
    ],
    fuentes: [
      ['Gooley y cols., J Clin Endocrinol Metab 2011', 'La luz normal de casa antes de dormir retrasa la melatonina y la acorta unos 90 minutos (116 personas)', '10.1210/jc.2010-2098'],
      ['Chang y cols., PNAS 2015', 'Leer en una tableta antes de dormir: cuesta más dormirse y se retrasa el reloj, frente a un libro de papel', '10.1073/pnas.1418490112'],
      ['Phillips y cols., PNAS 2019', 'Muy poca luz por la noche ya frena la melatonina, con mucha diferencia entre personas (55 personas)', '10.1073/pnas.1901824116'],
      ['Cain y cols., Sci Rep 2020', 'En casas reales, casi la mitad tiene luz de sobra para frenar la melatonina a la mitad', '10.1038/s41598-020-75622-4'],
      ['Brown y cols., PLoS Biol 2022', 'Recomendaciones de luz de día, tarde y noche (consenso de expertos)', '10.1371/journal.pbio.3001571'],
      ['Stutz y cols., Sports Med 2019', 'Entrenar por la tarde o por la noche no empeora el sueño (revisión)', '10.1007/s40279-018-1015-0'],
      ['Singh y cols., Cochrane 2023', 'Gafas que filtran la luz azul: sin pruebas claras sobre el sueño', '10.1002/14651858.CD013244.pub2'],
      ['Duraccio y cols., Sleep Health 2021', 'El modo noche del móvil, por sí solo, no cambió el sueño', '10.1016/j.sleh.2021.03.005'],
    ],
  },
];

export const protocoloPorId = (id, lista = PROTOCOLOS) => lista.find((p) => p.id === id) || null;
export const protocolosDe = (seccion, lista = PROTOCOLOS) => lista.filter((p) => p.seccion === seccion);
export const hayProtocolos = (lista = PROTOCOLOS) => lista.length > 0;
export function resumenSeccion(seccion, lista = PROTOCOLOS) {
  const n = protocolosDe(seccion, lista).length;
  return n ? `${n} ${n === 1 ? 'protocolo' : 'protocolos'}` : 'Pronto';
}

// La hora del recordatorio a partir de la que pregunta el protocolo («07:00» + 30 min → «07:30»), entre las 5:00 y las 23:30
const aMin = (h) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null);
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// (3.º) Con minutos negativos (la luz baja: dos horas antes de acostarse) da la vuelta a la medianoche: si te acuestas a la
// 1:00, a las 23:00; si sale de madrugada, a las 23:30 (o a las 5:00 si te acuestas entre las 5 y las 7), siempre antes de
// acostarte. Las 5:00 y las 23:30 son los límites de la base (migración 115)
const MIN_AV = 5 * 60, MAX_AV = 23 * 60 + 30;
export function horaRecordatorio(hora, protocolo) {
  const m = aMin(hora);
  if (m == null) return null;
  const d = protocolo?.recordatorio?.minutos || 0;
  if (d >= 0) return aHora(Math.min(MAX_AV, Math.max(MIN_AV, m + d)));
  const r = (m + d + 1440) % 1440;
  return aHora(r > MAX_AV ? MAX_AV : r >= MIN_AV ? r : m >= MIN_AV ? MIN_AV : MAX_AV);
}
// Y al revés, para enseñar la hora de levantarse (o de acostarse) que corresponde a un recordatorio guardado
export function horaDePregunta(aviso, protocolo) {
  const m = aMin(aviso);
  if (m == null) return null;
  const d = protocolo?.recordatorio?.minutos || 0;
  return aHora(d >= 0 ? Math.max(0, m - d) : (m - d) % 1440);
}
export const textoRecordatorio = (aviso, protocolo) => (!aviso ? 'Sin recordatorio'
  : `Recordatorio a las ${aviso}${protocolo?.recordatorio?.trasAmanecer ? ' (o al amanecer, si aún es de noche)'
    : protocolo?.recordatorio?.antesAtardecer ? ' (o antes, si para entonces ya se ha puesto el sol)'
      : protocolo?.recordatorio?.nota ? ` (${protocolo.recordatorio.nota})` : ''}`);

// El amanecer y la puesta de sol en Madrid un día («AAAA-MM-DD» → «HH:MM», hora de Madrid): la misma cuenta que
// fbe_privado.amanecer_madrid y atardecer_madrid (migraciones 115 y 116), para enseñar a qué hora llegará el recordatorio
const LAT = 40.4168, LON = -3.7038, RAD = Math.PI / 180;
export function solMadrid(iso, cual = 'atardecer') {
  const [a, m, d] = String(iso || '').split('-').map(Number);
  if (!a || !m || !d) return null;
  const doy = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 864e5) + 1;
  const y = 2 * Math.PI / 365 * (doy - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(y) - 0.032077 * Math.sin(y) - 0.014615 * Math.cos(2 * y) - 0.040849 * Math.sin(2 * y));
  const de = 0.006918 - 0.399912 * Math.cos(y) + 0.070257 * Math.sin(y) - 0.006758 * Math.cos(2 * y) + 0.000907 * Math.sin(2 * y)
    - 0.002697 * Math.cos(3 * y) + 0.00148 * Math.sin(3 * y);
  const ha = Math.acos(Math.cos(90.833 * RAD) / (Math.cos(LAT * RAD) * Math.cos(de)) - Math.tan(LAT * RAD) * Math.tan(de)) / RAD;
  const min = Math.round(720 - 4 * (cual === 'amanecer' ? LON + ha : LON - ha) - eq);
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(Date.UTC(a, m - 1, d) + min * 6e4));
}
// A qué hora le llegará hoy (lo mismo que hace la base): la de la luz por la mañana, no antes del amanecer; la de la tarde,
// no después de media hora antes de que se ponga el sol
export function avisoDeHoy(aviso, protocolo, hoy) {
  const m = aMin(aviso);
  if (m == null) return null;
  const r = protocolo?.recordatorio || {};
  if (r.trasAmanecer) return aHora(Math.max(m, aMin(solMadrid(hoy, 'amanecer')) ?? m));
  if (r.antesAtardecer) { const s = aMin(solMadrid(hoy, 'atardecer')); return s == null ? aviso : aHora(Math.min(m, s - 30)); }
  return aviso;
}

// Lo suyo (lo que devuelve protocolos_de) de un protocolo: si lo tiene activo, su aviso, si lo ha hecho hoy y sus 7 días
function sumarDias(iso, d) { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); }
export function estadoProtocolo(datos, id, hoy) {
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || null;
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const semana = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(hoy, i - 6); return { fecha: f, hecho: hechos.has(f) }; });
  return { activo: !!fila, aviso: fila?.aviso_hora || null, desde: fila?.desde || null, hoy: hechos.has(hoy), semana, hechos7: semana.filter((d) => d.hecho).length };
}
// Los activos, con su protocolo del catálogo (los que ya no estén en él no salen)
export function activosDe(datos, lista = PROTOCOLOS) {
  return (datos?.protocolos || []).filter((p) => p.activo !== false).map((p) => ({ fila: p, protocolo: protocoloPorId(p.protocolo, lista) })).filter((x) => x.protocolo);
}
// El cambio al marcar o desmarcar hoy (para que se vea al momento)
export function conHecho(datos, id, fecha, hecho) {
  const hechos = (datos?.hechos || []).filter((h) => !(h.protocolo === id && h.fecha === fecha));
  return { ...datos, hechos: hecho ? [...hechos, { protocolo: id, fecha }] : hechos };
}

// ---------------------------------------------------------------- (mejoras, 2/12/2026) 20 de funcionamiento
// Todas con lo que ya devuelve protocolos_de (sus marcas de las 5 últimas semanas): sin migración

// (F1) Cuántos días seguidos lo lleva: hasta hoy si ya lo ha marcado; si no, hasta ayer (hoy aún puede)
export function rachaProtocolo(datos, id, hoy) {
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  let d = hechos.has(hoy) ? hoy : sumarDias(hoy, -1), n = 0;
  while (hechos.has(d) && n < 400) { n++; d = sumarDias(d, -1); }
  return n;
}
// (F2) Sus últimas semanas, de lunes a domingo (la última, la de hoy): cada día, si lo hizo, si aún no ha llegado o si es
// de antes de activarlo; y cuántos de los posibles
const lunesDe = (iso) => { const w = new Date(`${iso}T12:00:00Z`).getUTCDay(); return sumarDias(iso, -((w + 6) % 7)); };
export function historialProtocolo(datos, id, hoy, semanas = 5) {
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const desde = ((datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || {}).desde || null;
  const ini = sumarDias(lunesDe(hoy), -7 * (semanas - 1));
  const filas = Array.from({ length: semanas }, (_, s) => Array.from({ length: 7 }, (_, i) => {
    const f = sumarDias(ini, s * 7 + i);
    return { fecha: f, hecho: hechos.has(f), futuro: f > hoy, antes: !!desde && f < desde };
  }));
  const dias = filas.flat().filter((x) => !x.futuro && !x.antes);
  return { semanas: filas, hechos: dias.filter((x) => x.hecho).length, posibles: dias.length };
}
// (F3) Qué días se pueden marcar o desmarcar a mano: los de la última semana (como la base), y no antes de activarlo
export function sePuedeMarcar(fecha, hoy, desde = null) { return fecha <= hoy && fecha >= sumarDias(hoy, -6) && (!desde || fecha >= desde); }
// (F6) Cuándo le llega el próximo recordatorio: hoy, si aún no ha pasado la hora y no lo ha marcado; si no, mañana.
// ahora: «HH:MM» de Madrid
export function proximoAviso(st, protocolo, hoy, ahora) {
  if (!st?.activo || !st.aviso) return null;
  const h = avisoDeHoy(st.aviso, protocolo, hoy);
  if (!st.hoy && h && (aMin(ahora) ?? 0) < aMin(h)) return { cuando: 'hoy', hora: h };
  const m = sumarDias(hoy, 1);
  return { cuando: 'mañana', hora: avisoDeHoy(st.aviso, protocolo, m) };
}
export const textoProximo = (x) => (x ? `Próximo recordatorio: ${x.cuando} a las ${x.hora}` : null);
// (F12) Horas a mano en la hoja de activar: la de siempre, media hora antes y media y una hora después
export function atajosHora(protocolo) {
  const m = aMin(protocolo?.recordatorio?.defecto);
  if (m == null) return [];
  return [-30, 0, 30, 60].map((d) => aHora((m + d + 1440) % 1440));
}
// (F13) Lo que se comparte: su nombre, su frase y cómo hacerlo
export const textoCompartir = (p) => [p.titulo, '', p.frase, '', 'Cómo hacerlo:', ...p.pasos.map((x, i) => `${i + 1}. ${x}`), '', 'Protocolos FBE · Fuerza Basada en Evidencia'].join('\n');
// (F14) Esta semana, entre todos los activos: los días marcados de los posibles (desde que activó cada uno)
export function resumenSemana(datos, hoy, lista = PROTOCOLOS) {
  return activosDe(datos, lista).reduce((t, { protocolo: p, fila }) => {
    const st = estadoProtocolo(datos, p.id, hoy);
    const posibles = st.semana.filter((d) => !fila.desde || d.fecha >= fila.desde).length;
    return { hechos: t.hechos + st.semana.filter((d) => d.hecho && (!fila.desde || d.fecha >= fila.desde)).length, posibles: t.posibles + posibles };
  }, { hechos: 0, posibles: 0 });
}
// (F10) El siguiente de su sección (da la vuelta); null si es el único
export function siguienteProtocolo(p, lista = PROTOCOLOS) {
  const l = protocolosDe(p.seccion, lista);
  if (l.length < 2) return null;
  return l[(l.findIndex((x) => x.id === p.id) + 1) % l.length];
}
// (F20) Por dónde empezar si no tiene ninguno: el primero con evidencia sólida
export const primerProtocolo = (lista = PROTOCOLOS) => lista.find((p) => p.sello === 'solida') || lista[0] || null;
// (F19) Los que aún no ha abierto llevan «Nuevo» (en este móvil)
export const CLAVE_VISTOS = 'fbe-protocolos-vistos';
export function protocolosVistos(leer = (k) => localStorage.getItem(k)) { try { return new Set(JSON.parse(leer(CLAVE_VISTOS) || '[]')); } catch { return new Set(); } }
export function apuntarVisto(id, leer = (k) => localStorage.getItem(k), guardar = (k, v) => localStorage.setItem(k, v)) {
  try { const s = protocolosVistos(leer); if (!s.has(id)) { s.add(id); guardar(CLAVE_VISTOS, JSON.stringify([...s])); } } catch { /* sin almacenamiento */ }
}
// (F7) Si los recordatorios no le van a llegar: los avisos de protocolos apagados en Ajustes o las notificaciones
// bloqueadas en el móvil
export function avisoRecordatorios({ prefs = null, permiso = 'default' } = {}) {
  if (prefs?.desactivados?.includes('protocolos')) return 'apagados';
  if (permiso === 'denied') return 'bloqueadas';
  return null;
}
// (F5) Al llegar al máximo: los que podría cambiar por este
export const llenoDe = (datos, id, lista = PROTOCOLOS) => { const a = activosDe(datos, lista); return a.length >= MAX_ACTIVOS && !a.some((x) => x.protocolo.id === id) ? a.map((x) => x.protocolo) : null; };
