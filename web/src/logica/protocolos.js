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
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:30', minutos: -120, nota: 'dos horas antes de acostarte', comparte: 'horario-sueno' },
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
  // (4.º, 2/12/2026) El primero de Sueño: acostarse y levantarse a horas parecidas, con al menos siete horas de sueño.
  // Recordatorio media hora antes de la hora de acostarse que elige (23:00 → 22:30); si ya tiene «Luz baja por la noche», le
  // propone la misma hora de acostarse (`comparte`)
  {
    id: 'horario-sueno', seccion: 'sueno', titulo: 'Horario fijo para dormir', img: 'protocolo-horario',
    corto: 'Misma hora para acostarte y levantarte',
    frase: 'Acuéstate y levántate a horas parecidas todos los días, también el fin de semana, y date tiempo para dormir al menos siete horas: un horario regular pone en hora tu reloj interno y te hace dormir mejor.',
    sello: 'solida', selloPor: 'Los expertos recomiendan siete horas o más y a horas regulares, y en estudios muy grandes va con mejor salud; ajustarlo a tu cronotipo se ha probado menos.',
    recordatorio: { pregunta: '¿A qué hora quieres acostarte?', defecto: '23:00', minutos: -30, nota: 'media hora antes de acostarte', comparte: 'luz-baja' },
    // Sus ilustraciones (de Pelayo, 2/12/2026): los siete despertadores (en el paso 3), la alondra y el búho (en la del
    // cronotipo), el despertador de cara a la pared (en la de despertarse) y el paseo imaginado (en la de no dormirse)
    apoyo: {
      pasos: { 2: 'protocolo-horario-semana' },
      preguntas: { 2: 'protocolo-horario-alondra-buho', 4: 'protocolo-horario-reloj', 6: 'protocolo-horario-paseo' },
    },
    pasos: [
      'Elige tu hora de levantarte: la que puedas cumplir casi todos los días, también el fin de semana.',
      'Cuenta hacia atrás: tu hora de acostarte es la que te deja al menos 7 horas de sueño. Si tardas en dormirte, suma ese rato.',
      'Cúmplelas casi todos los días, con media hora de margen arriba o abajo. No hace falta que sea perfecto.',
      'Pruébalo dos semanas. Si te levantas descansado sin pelearte con el despertador, ese es tu horario; si no, muévelo media hora y vuelve a probar.',
      'Si quieres adelantarlo, hazlo poco a poco (15-30 minutos cada pocos días): sal a la luz nada más levantarte y baja las luces por la noche.',
    ],
    porque: 'Tu reloj interno se pone en hora con lo que se repite cada día: la luz, el sueño, las comidas. Si te acuestas y te levantas a horas muy distintas, el reloj no sabe a qué atenerse: te entra el sueño más tarde y duermes peor, como un pequeño jet lag cada semana. En estudios muy grandes, quien duerme a horas regulares tiene mejor salud, y los expertos recomiendan a los adultos al menos siete horas de sueño. Cada persona tiene su tendencia, más de mañana o más de noche, pero la mayoría está en medio, y la luz y los horarios pesan más de lo que parece.',
    preguntas: [
      ['¿Y el fin de semana?', 'Intenta no levantarte más de una hora después de lo habitual. Si entre semana duermes poco, recuperar algo el fin de semana ayuda, pero lo mejor es dormir lo suficiente todos los días.'],
      ['¿Y si una noche trasnocho?', 'Disfrútalo: una noche suelta no estropea nada. Al día siguiente, levántate como mucho una hora más tarde, sal a la luz por la mañana y esa noche vuelve a tu hora. Si lo necesitas, una siesta corta (menos de media hora) y no muy tarde.'],
      ['¿Cómo sé si soy de mañana o de noche?', 'Fíjate a qué hora te despiertas sin despertador cuando llevas varios días descansando, por ejemplo en vacaciones. La mayoría está en medio. Tus genes cuentan, pero la luz y tus horarios pesan mucho.'],
      ['Soy muy de noche, ¿me puedo adelantar?', 'Sí, poco a poco. En un estudio, personas muy de noche adelantaron su horario unas dos horas levantándose antes, saliendo a la luz por la mañana, comiendo a horas fijas y cuidando el café de la tarde. Además, tenían menos estrés y mejor ánimo.'],
      ['¿Y si me despierto por la noche?', 'Es normal despertarse alguna vez, por ejemplo para ir al baño. No mires la hora: mirar el reloj da más vueltas a la cabeza y cuesta más volver a dormirse. Y mejor una luz pequeña que la del techo.'],
      ['¿Por qué me espabilo justo antes de mi hora de dormir?', 'Es normal: en las horas antes de tu hora habitual hay una franja en la que cuesta más dormirse. Pasa sola. Luces bajas, algo tranquilo y a la cama a tu hora.'],
      ['Me acuesto y no me duermo, ¿qué hago?', 'Si llevas un buen rato dándole vueltas, levántate, haz algo tranquilo con poca luz y vuelve a la cama cuando te entre el sueño. Imaginar con detalle algo agradable, como un paseo que conoces bien, ayuda más que contar ovejas.'],
      ['¿Con los años se duerme menos?', 'Un poco: el sueño se hace algo más corto y más ligero, con más despertares. Lo importante sigue siendo la regularidad y levantarte descansado.'],
    ],
    consulta: 'Consulta antes si trabajas a turnos o de noche, roncas fuerte o te dicen que dejas de respirar dormido, tienes mucho sueño de día aunque duermas tus horas, o llevas tiempo durmiendo mal casi todas las noches: puede haber un trastorno del sueño con tratamiento. Si tomas algo para dormir, no lo cambies sin hablar con tu médico.',
    escuchar: [
      ['La privación de sueño influye muchísimo en el aprendizaje y el rendimiento', 'Vídeo · Juan Antonio Madrid, cronobiólogo, en «Aprendemos juntos» (BBVA) · YouTube', 'https://www.youtube.com/watch?v=L9BQ1PnMZzo', 'video'],
      ['No necesitas 8 horas de sueño ni ir al Gym: esto dice la ciencia', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=mPEMAS5oBFA', 'video'],
    ],
    fuentes: [
      ['Watson y cols., Sleep 2015', 'Los adultos, al menos siete horas de sueño (consenso de la AASM y la SRS)', '10.5665/sleep.4716'],
      ['Hirshkowitz y cols., Sleep Health 2015', 'Las horas de sueño recomendadas para cada edad: de siete a nueve en adultos (National Sleep Foundation)', '10.1016/j.sleh.2014.12.010'],
      ['Sletten y cols., Sleep Health 2023', 'Dormir a horas regulares importa para la salud, la seguridad y el rendimiento (consenso de expertos)', '10.1016/j.sleh.2023.07.016'],
      ['Windred y cols., Sleep 2024', 'Con pulsera, los más regulares tenían entre un 20 y un 48 % menos riesgo de morir; la regularidad predecía mejor que las horas (60.977 personas)', '10.1093/sleep/zsad253'],
      ['Phillips y cols., Sci Rep 2017', 'Con horarios irregulares, el reloj interno va más tarde y las notas son peores (61 universitarios)', '10.1038/s41598-017-03171-4'],
      ['Jones y cols., Nat Commun 2019', 'La genética del cronotipo: entre los extremos, los genes mueven la hora de dormir unos 25 minutos (697.828 personas)', '10.1038/s41467-018-08259-7'],
      ['Facer-Childs y cols., Sleep Med 2019', 'Personas muy de noche adelantaron unas dos horas su horario, con menos estrés y mejor ánimo', '10.1016/j.sleep.2019.05.001'],
      ['Tang y cols., J Behav Ther Exp Psychiatry 2007', 'Mirar el reloj mientras intentas dormirte da más preocupación y cuesta más dormirse', '10.1016/j.jbtep.2005.07.004'],
      ['Harvey y Payne, Behav Res Ther 2002', 'Imaginar con detalle una escena agradable acortó lo que tardaban en dormirse (41 personas con insomnio)', '10.1016/s0005-7967(01)00012-2'],
      ['Strogatz y cols., Am J Physiol 1987', 'Hay franjas del día en las que casi nadie se duerme; una, justo antes de la hora habitual de dormir', '10.1152/ajpregu.1987.253.1.R172'],
      ['Edinger y cols., J Clin Sleep Med 2021', 'Levantarse si no te duermes es parte del tratamiento del insomnio que recomienda la AASM (guía)', '10.5664/jcsm.8986'],
      ['Ohayon y cols., Sleep 2004', 'Con la edad se duerme algo menos y más ligero (metaanálisis, 3.577 personas)', '10.1093/sleep/27.7.1255'],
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
  const hs = (datos?.hechos || []).filter((h) => h.protocolo === id);
  const hechos = new Set(hs.map((h) => h.fecha));
  const semana = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(hoy, i - 6); return { fecha: f, hecho: hechos.has(f), pausa: enPausa(fila, f) }; });
  // (117) la pausa (la última), los días del recordatorio y la nota de hoy
  const pausa = fila?.pausa_desde && fila?.pausa_hasta ? { desde: fila.pausa_desde, hasta: fila.pausa_hasta } : null;
  return { activo: !!fila, aviso: fila?.aviso_hora || null, desde: fila?.desde || null, hoy: hechos.has(hoy), semana, hechos7: semana.filter((d) => d.hecho).length,
    pausa, enPausa: enPausa(fila, hoy), dias: Array.isArray(fila?.aviso_dias) && fila.aviso_dias.length && fila.aviso_dias.length < 7 ? [...fila.aviso_dias].sort() : null,
    notaHoy: hs.find((h) => h.fecha === hoy)?.nota || null };
}
// (117) ¿ese día estaba en pausa?
export function enPausa(fila, fecha) { return !!(fila?.pausa_desde && fila?.pausa_hasta && fecha >= fila.pausa_desde && fecha <= fila.pausa_hasta); }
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

// (F1) Su racha: los días que lo ha hecho, hasta hoy si ya lo ha marcado; si no, hasta ayer (hoy aún puede).
// (35, 2/12/2026) Flexible: un día suelto que se le pase no la rompe (uno por semana, de lunes a domingo, y nunca dos
// seguidos): fallar una vez no frena un hábito (Lally 2010). (36) Los días en pausa no cuentan ni la rompen. No mira antes de
// activarlo
export function rachaDetalle(datos, id, hoy, { flexible = true } = {}) {
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || null;
  let d = hechos.has(hoy) ? hoy : sumarDias(hoy, -1), n = 0, comodines = 0, fallo = false;
  const usadas = new Set();
  for (let k = 0; k < 800; k++, d = sumarDias(d, -1)) {
    if (fila?.desde && d < fila.desde) break;
    if (enPausa(fila, d)) continue;
    if (hechos.has(d)) { n++; fallo = false; continue; }
    const semana = lunesDe(d);
    if (!flexible || fallo || usadas.has(semana)) break;
    usadas.add(semana); fallo = true; comodines++;
  }
  // (el comodín del principio, sin nada hecho antes, no cuenta)
  return { n, comodines: n ? comodines - (fallo ? 1 : 0) : 0 };
}
export const rachaProtocolo = (datos, id, hoy, op) => rachaDetalle(datos, id, hoy, op).n;
// (F2) Sus últimas semanas, de lunes a domingo (la última, la de hoy): cada día, si lo hizo, si aún no ha llegado o si es
// de antes de activarlo; y cuántos de los posibles
function lunesDe(iso) { const w = new Date(`${iso}T12:00:00Z`).getUTCDay(); return sumarDias(iso, -((w + 6) % 7)); }
export function historialProtocolo(datos, id, hoy, semanas = 5) {
  const hs = (datos?.hechos || []).filter((h) => h.protocolo === id);
  const hechos = new Set(hs.map((h) => h.fecha)), notas = new Map(hs.filter((h) => h.nota).map((h) => [h.fecha, h.nota]));
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || {};
  const desde = fila.desde || null;
  const ini = sumarDias(lunesDe(hoy), -7 * (semanas - 1));
  let seguidos = 0;
  const filas = Array.from({ length: semanas }, (_, s) => Array.from({ length: 7 }, (_, i) => {
    const f = sumarDias(ini, s * 7 + i);
    const hecho = hechos.has(f);
    // (95) la intensidad: cuántos lleva seguidos ese día (1, 2-3, 4-6, 7 o más)
    seguidos = hecho ? seguidos + 1 : 0;
    return { fecha: f, hecho, futuro: f > hoy, antes: !!desde && f < desde && !hecho, pausa: enPausa(fila, f), nota: notas.get(f) || null,
      nivel: !hecho ? 0 : seguidos >= 7 ? 4 : seguidos >= 4 ? 3 : seguidos >= 2 ? 2 : 1 };
  }));
  const dias = filas.flat().filter((x) => !x.futuro && !x.antes && !x.pausa);
  return { semanas: filas, hechos: dias.filter((x) => x.hecho).length, posibles: dias.length };
}
// (F3) Qué días se pueden marcar o desmarcar a mano: los de la última semana (como la base), y no antes de activarlo
export function sePuedeMarcar(fecha, hoy, desde = null) { return fecha <= hoy && fecha >= sumarDias(hoy, -6) && (!desde || fecha >= desde); }
// (F6) Cuándo le llega el próximo recordatorio: hoy, si aún no ha pasado la hora y no lo ha marcado; si no, mañana.
// ahora: «HH:MM» de Madrid
export function proximoAviso(st, protocolo, hoy, ahora) {
  if (!st?.activo || !st.aviso) return null;
  // (117) ni los días en pausa ni los que no ha elegido: el primero que toque, en las dos semanas siguientes
  const toca = (f) => !(st.pausa && f >= st.pausa.desde && f <= st.pausa.hasta) && (!st.dias || st.dias.includes(diaIso(f)));
  const h = avisoDeHoy(st.aviso, protocolo, hoy);
  if (!st.hoy && h && toca(hoy) && (aMin(ahora) ?? 0) < aMin(h)) return { cuando: 'hoy', hora: h, fecha: hoy };
  for (let i = 1; i <= 70; i++) {
    const f = sumarDias(hoy, i);
    if (toca(f)) return { cuando: i === 1 ? 'mañana' : `el ${DIAS_LARGOS[diaIso(f) - 1]} ${Number(f.slice(8))}`, hora: avisoDeHoy(st.aviso, protocolo, f), fecha: f };
  }
  return null;
}
// (100) Lo que falta para el próximo, en horas y minutos («en 2 h 15 min»); null si es otro día
export function faltaPara(x, hoy, ahora) {
  if (!x || x.fecha !== hoy) return null;
  const m = aMin(x.hora) - (aMin(ahora) ?? 0);
  if (!(m > 0)) return null;
  return m < 60 ? `en ${m} min` : `en ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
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


// ---------------------------------------------------------------- (2/12/2026) otras 20 de funcionamiento (21-40)
// 1 = lunes ... 7 = domingo (como la base)
export function diaIso(iso) { const w = new Date(`${iso}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; }
export const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DIAS_LETRA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
// (37) Los días del recordatorio, dichos: «de lunes a viernes», «los fines de semana», «lunes, miércoles y viernes»
export function textoDias(dias) {
  if (!dias?.length || dias.length === 7) return null;
  const d = [...dias].sort((a, b) => a - b);
  if (d.join() === '1,2,3,4,5') return 'de lunes a viernes';
  if (d.join() === '6,7') return 'los fines de semana';
  const n = d.map((x) => DIAS_LARGOS[x - 1]);
  return n.length === 1 ? `los ${n[0]}${/s$/.test(n[0]) ? '' : 's'}` : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
}
// El recordatorio, con sus días y su pausa («Recordatorio a las 21:30 (…), de lunes a viernes»; «En pausa hasta el 12 dic»)
export function textoAviso(st, protocolo, hoy) {
  if (st?.enPausa) return textoPausa(st.pausa);
  const t = textoRecordatorio(st?.aviso, protocolo), d = st?.aviso ? textoDias(st.dias) : null;
  return d ? `${t}, ${d}` : t;
}
const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
export const fechaCorta = (iso) => `${Number(iso.slice(8))} ${MESES_C[Number(iso.slice(5, 7)) - 1]}`;
// (36) En pausa: el día que vuelve (el siguiente al último de la pausa)
export const textoPausa = (pausa) => `En pausa: vuelve el ${fechaCorta(sumarDias(pausa.hasta, 1))}`;
// (36) Las pausas que se ofrecen: hasta mañana, una semana o dos (o un día que elija, como mucho 60)
export const PAUSAS = [[1, 'Hasta mañana'], [7, 'Una semana'], [14, 'Dos semanas']];

// (21) Buscar: sin tildes, en el título, la frase, los pasos y las preguntas; y los filtros (sello y «Solo los activados»)
export const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function buscarProtocolos(q, { sello = null, activos = null } = {}, lista = PROTOCOLOS) {
  const palabras = llano(q).split(/\s+/).filter((x) => x.length > 1);
  return lista.filter((p) => (!sello || p.sello === sello) && (!activos || activos.has(p.id))
    && palabras.every((w) => llano([p.titulo, p.frase, p.corto, ...p.pasos, ...p.preguntas.flat()].join(' ')).includes(w)));
}
// (26) Su día flojo: el día de la semana que menos lo marca (con al menos 3 de cada uno y 30 puntos por debajo del mejor)
export function diaFlojo(datos, id, hoy) {
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false);
  if (!fila?.desde) return null;
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const c = Array.from({ length: 7 }, () => [0, 0]);
  for (let f = sumarDias(hoy, -1); f >= fila.desde && f >= sumarDias(hoy, -84); f = sumarDias(f, -1)) {
    if (enPausa(fila, f)) continue;
    const k = diaIso(f) - 1; c[k][1]++; if (hechos.has(f)) c[k][0]++;
  }
  if (c.some(([, t]) => t < 3)) return null;
  const tasa = c.map(([h, t]) => h / t), peor = tasa.indexOf(Math.min(...tasa)), mejor = Math.max(...tasa);
  if (mejor - tasa[peor] < 0.3) return null;
  return { dia: peor + 1, hechos: c[peor][0], total: c[peor][1], texto: `Los ${DIAS_LARGOS[peor]}${/s$/.test(DIAS_LARGOS[peor]) ? '' : 's'} lo marcas menos (${c[peor][0]} de ${c[peor][1]})` };
}
// (27) Sus logros en un protocolo: 7, 21 y 66 días de racha (la mejor desde que lo activó), una semana entera y tres a la vez.
// Lo de los 66 días: la mediana que tardó un hábito en hacerse automático (Lally 2010)
export const LOGROS = [['racha-7', '7 días', 'llama'], ['racha-21', '21 días', 'llama'], ['racha-66', '66 días: ya es un hábito', 'trofeo'], ['semana', 'Semana perfecta', 'estrella'], ['tres', 'Tres a la vez', 'escudo']];
export function mejorRacha(datos, id) {
  const hs = [...new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha))].sort();
  let mejor = 0;
  for (const f of hs) { const r = rachaDetalle(datos, id, f).n; if (r > mejor) mejor = r; }
  return mejor;
}
export function logrosDe(datos, id, hoy) {
  const m = mejorRacha(datos, id), hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const semana = [...hechos].some((f) => diaIso(f) === 1 && Array.from({ length: 7 }, (_, i) => sumarDias(f, i)).every((x) => hechos.has(x) && x <= hoy));
  const tres = activosDe(datos).length >= MAX_ACTIVOS;
  const ok = { 'racha-7': m >= 7, 'racha-21': m >= 21, 'racha-66': m >= 66, semana, tres };
  return LOGROS.map(([k, t, i]) => ({ id: k, titulo: t, icono: i, hecho: !!ok[k] }));
}
// Los logros que aún no le hemos dicho (en este móvil): se apuntan al decirlos
export const CLAVE_LOGROS = 'fbe-protocolos-logros';
export function logrosNuevos(datos, id, hoy, leer = (k) => localStorage.getItem(k), guardar = (k, v) => localStorage.setItem(k, v)) {
  try {
    const vistos = new Set(JSON.parse(leer(CLAVE_LOGROS) || '[]'));
    const nuevos = logrosDe(datos, id, hoy).filter((l) => l.hecho && l.id !== 'tres' && !vistos.has(`${id}:${l.id}`));
    if (nuevos.length) guardar(CLAVE_LOGROS, JSON.stringify([...vistos, ...nuevos.map((l) => `${id}:${l.id}`)]));
    return nuevos;
  } catch { return []; }
}
// (28) El resumen del lunes: la semana pasada, entre todos (los días posibles, desde que activó cada uno y sin pausas) y el mejor
export function resumenSemanaPasada(datos, hoy, lista = PROTOCOLOS) {
  const lun = sumarDias(lunesDe(hoy), -7);
  let hechos = 0, posibles = 0, mejor = null;
  for (const { protocolo: p, fila } of activosDe(datos, lista)) {
    const hs = new Set((datos?.hechos || []).filter((h) => h.protocolo === p.id).map((h) => h.fecha));
    let h = 0, t = 0;
    for (let i = 0; i < 7; i++) { const f = sumarDias(lun, i); if ((fila.desde && f < fila.desde) || enPausa(fila, f)) continue; t++; if (hs.has(f)) h++; }
    hechos += h; posibles += t;
    if (t && (!mejor || h / t > mejor.f)) mejor = { p, f: h / t, h, t };
  }
  return posibles ? { lunes: lun, hechos, posibles, mejor: mejor && mejor.h ? mejor.p : null } : null;
}
// (29) El recordatorio para el calendario del móvil (.ics): cada día (o los que eligió) a su hora, con aviso
export function icsProtocolo(p, st, hoy) {
  if (!st?.aviso) return null;
  const [hh, mm] = st.aviso.split(':');
  const ini = `${hoy.replace(/-/g, '')}T${hh}${mm}00`;
  const fin = `${hoy.replace(/-/g, '')}T${hh}${String(Math.min(59, Number(mm) + 15)).padStart(2, '0')}00`;
  const byday = st.dias ? `;BYDAY=${st.dias.map((d) => ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][d - 1]).join(',')}` : '';
  const esc = (t) => String(t).replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FBE Coaching//Protocolos FBE//ES', 'BEGIN:VEVENT', `UID:fbe-protocolo-${p.id}@fbe-atletas`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}`, `DTSTART;TZID=Europe/Madrid:${ini}`, `DTEND;TZID=Europe/Madrid:${fin}`,
    `RRULE:FREQ=${st.dias ? 'WEEKLY' : 'DAILY'}${byday}`, `SUMMARY:${esc(p.titulo)}`, `DESCRIPTION:${esc(p.corto)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Te toca: ${p.titulo}`)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
// (24) El enlace directo a un protocolo (abre la app en su ficha) y cómo se lee de la dirección
export const enlaceProtocolo = (id, base = typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '') => `${base}#protocolo/${id}`;
export function protocoloDeRuta(hash) { const m = /^#?protocolo\/([a-z][a-z0-9-]{1,40})$/.exec(String(hash || '')); return m && protocoloPorId(m[1]) ? m[1] : null; }
// (23) El mensaje del coach que recomienda un protocolo (por el chat, con su enlace)
export const textoRecomendar = (p, base) => `Te recomiendo el protocolo «${p.titulo}»: ${p.corto.charAt(0).toLowerCase()}${p.corto.slice(1)}. Lo tienes aquí: ${enlaceProtocolo(p.id, base)}`;
// (31) «Lo quiero probar», en este móvil
export const CLAVE_PROBAR = 'fbe-protocolos-probar';
export function paraProbar(leer = (k) => localStorage.getItem(k)) { try { return JSON.parse(leer(CLAVE_PROBAR) || '[]').filter((id) => protocoloPorId(id)); } catch { return []; } }
export function alternarProbar(id, leer = (k) => localStorage.getItem(k), guardar = (k, v) => localStorage.setItem(k, v)) {
  try { const l = paraProbar(leer); const n = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; guardar(CLAVE_PROBAR, JSON.stringify(n)); return n; } catch { return []; }
}
// (22) ¿Me sirve? El sueño y la energía de sus check-ins (horas_sueno, energia 1-5): las 4 semanas de antes de activarlo frente
// a las de después. Solo con al menos uno antes y dos después. No dice que sea por el protocolo: le ayuda a mirarlo
const HORAS = { '<5': 4.5, '5-6': 5.5, '6-7': 6.5, '7-8': 7.5, '>8': 8.5 };
export function meSirve(checkins, desde) {
  if (!desde || !checkins?.length) return null;
  const lun = lunesDe(desde), antes = checkins.filter((c) => c.semana_inicio < lun && c.semana_inicio >= sumarDias(lun, -28)), despues = checkins.filter((c) => c.semana_inicio >= lun);
  if (antes.length < 1 || despues.length < 2) return null;
  const media = (l, f) => { const v = l.map(f).filter((x) => Number.isFinite(x)); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
  const sueno = [media(antes, (c) => HORAS[c.horas_sueno]), media(despues, (c) => HORAS[c.horas_sueno])];
  const energia = [media(antes, (c) => Number(c.energia) || NaN), media(despues, (c) => Number(c.energia) || NaN)];
  const filas = [];
  if (sueno.every((x) => x != null)) filas.push({ id: 'sueno', titulo: 'Sueño', antes: sueno[0], despues: sueno[1], unidad: 'h' });
  if (energia.every((x) => x != null)) filas.push({ id: 'energia', titulo: 'Energía', antes: energia[0], despues: energia[1], unidad: 'de 5' });
  return filas.length ? { filas, semanasAntes: antes.length, semanasDespues: despues.length } : null;
}
// (32) Lo marcado sin conexión: se guarda en este móvil y se envía al volver la red
export const CLAVE_COLA = 'fbe-protocolos-cola';
export function leerCola(leer = (k) => localStorage.getItem(k)) { try { return JSON.parse(leer(CLAVE_COLA) || '[]'); } catch { return []; } }
export function ponerEnCola(m, leer = (k) => localStorage.getItem(k), guardar = (k, v) => localStorage.setItem(k, v)) {
  try { const l = leerCola(leer).filter((x) => !(x.id === m.id && x.fecha === m.fecha)); guardar(CLAVE_COLA, JSON.stringify([...l, m])); } catch { /* sin almacenamiento */ }
}
export const conCola = (datos, cola = leerCola()) => (datos ? cola.reduce((d, m) => conHecho(d, m.id, m.fecha, m.hecho), datos) : datos);
export const esFalloDeRed = (e) => (typeof navigator !== 'undefined' && navigator.onLine === false) || e instanceof TypeError || /failed to fetch|networkerror|network request failed|load failed|sin conexi/i.test(String(e?.message || ''));
// (106) Una frase de ánimo según la racha
export function animoRacha(n) {
  if (n >= 66) return 'Ya es un hábito';
  if (n >= 21) return 'Ya es parte de tu día';
  if (n >= 7) return 'Vas en racha';
  if (n >= 3) return 'Vas cogiendo ritmo';
  return n >= 1 ? 'Buen comienzo' : null;
}
// (88) Se lee en N minutos (unas 200 palabras por minuto)
export const minutosLectura = (p) => Math.max(1, Math.round([p.frase, ...p.pasos, p.porque, ...p.preguntas.flat(), p.consulta].join(' ').split(/\s+/).length / 200));
// (110, 111) Los de luz llevan su esquema del día; cada uno, su cifra destacada (de sus fuentes)
// (73) El momento del día de cada protocolo y (72) cuánto lleva: en el catálogo (momento, dura)
export const MOMENTOS = { manana: ['Por la mañana', 'amanecer'], tarde: ['Por la tarde', 'sol'], noche: ['Por la noche', 'luna'] };
// (68) La evidencia en tres rayas
export const RAYAS = { solida: 3, prometedora: 2, debil: 1 };
// Los activados que llevan 5 días sin marcar (para Revisar): con al menos 5 días activado y sin pausa
export function sinMarcar(equipo, hoy, dias = 5, lista = PROTOCOLOS) {
  const out = [];
  for (const at of equipo || []) {
    for (const f of at.protocolos || []) {
      const p = protocoloPorId(f.protocolo, lista);
      if (!p || !f.desde || f.desde > sumarDias(hoy, -dias)) continue;
      const ventana = Array.from({ length: dias }, (_, i) => sumarDias(hoy, -i));
      if (ventana.some((d) => enPausa(f, d))) continue;
      if (!(at.hechos || []).some((h) => h.protocolo === f.protocolo && ventana.includes(h.fecha))) out.push({ atleta: at, protocolo: p });
    }
  }
  return out;
}

// ---------------------------------------------------------------- (2/12/2026) datos nuevos para las 100 de belleza
// (73) el momento del día, (72) cuánto lleva (de sus propios pasos) y (111) su cifra destacada (de sus fuentes)
const EXTRA = {
  'luz-manana': { momento: 'manana', dura: '5-30 min', cifra: ['10 veces', 'Dentro de casa suele haber al menos diez veces menos luz que fuera, incluso nublado.', 'Brown 2022'] },
  'luz-tarde': { momento: 'tarde', dura: '10-15 min', cifra: ['60-70 %', 'Con poca luz durante el día, la misma luz mueve el reloj interno un 60-70 % más.', 'Chang 2011'] },
  'horario-sueno': { momento: 'noche', dura: '7 h o más de sueño', cifra: ['20-48 %', 'En 60.977 personas con pulsera de actividad, quienes dormían a horas más regulares tenían entre un 20 y un 48 % menos riesgo de morir en los años siguientes.', 'Windred 2024'] },
  'luz-baja': { momento: 'noche', dura: '2-3 h antes de dormir', cifra: ['99 de 100', 'La luz normal de casa antes de dormir retrasó la melatonina en 99 de cada 100 personas.', 'Gooley 2011'] },
};
for (const p of PROTOCOLOS) Object.assign(p, EXTRA[p.id] || {});
// (82) qué quiere decir cada sello
export const ESCALA_SELLOS = [
  ['solida', 'Estudios en personas, bien hechos, que apuntan a lo mismo.'],
  ['prometedora', 'Hay estudios a favor, pero pocos, pequeños o de pocos días.'],
  ['debil', 'Poca evidencia: va solo como orientación.'],
];
// (51, 62, 105, 133) el cielo según la hora (en Madrid): de noche hasta las 6, de mañana hasta las 13, de tarde hasta las 20:30
export function cieloDe(hora) { const m = aMin(hora) ?? 720; return m < 360 || m >= 1230 ? 'noche' : m < 780 ? 'manana' : 'tarde'; }
// (52) la ilustración de la portada según la hora; sin la de esa hora, la de siempre
export const IMG_CIELO = { manana: 'protocolos-manana', tarde: 'protocolos-tarde', noche: 'protocolos-noche' };
// (124) el anterior de su sección, dando la vuelta
export function anteriorProtocolo(p, lista = PROTOCOLOS) {
  const l = protocolosDe(p.seccion, lista);
  if (l.length < 2) return null;
  return l[(l.findIndex((x) => x.id === p.id) - 1 + l.length) % l.length];
}
// (91) el tamaño de la llama según la racha: 1, 3, 7, 21 y 66
export const nivelLlama = (n) => (n >= 66 ? 5 : n >= 21 ? 4 : n >= 7 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
// (99) los últimos 7 días frente a los 7 de antes (los posibles: desde que lo activó y sin pausas)
export function frenteSemanaPasada(datos, id, hoy) {
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false);
  if (!fila?.desde || fila.desde > sumarDias(hoy, -7)) return null;
  const hs = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const cuenta = (a) => Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -a - i)).filter((f) => hs.has(f)).length;
  const d = cuenta(0) - cuenta(7);
  return { d, texto: d === 0 ? 'Igual que la semana pasada' : `${d > 0 ? '+' : '−'}${Math.abs(d)} ${Math.abs(d) === 1 ? 'día' : 'días'} frente a la semana pasada` };
}
// (138) cuántos días seguidos ha hecho todos los que tenía activos ese día (sin contar hoy si aún le queda alguno)
export function rachaTodos(datos, hoy, lista = PROTOCOLOS) {
  const act = activosDe(datos, lista);
  if (act.length < 2) return 0;
  const hs = new Set((datos?.hechos || []).map((h) => `${h.protocolo}|${h.fecha}`));
  const todos = (f) => { const t = act.filter(({ fila }) => fila.desde && fila.desde <= f && !enPausa(fila, f)); return t.length >= 2 && t.every(({ protocolo: p }) => hs.has(`${p.id}|${f}`)); };
  let f = todos(hoy) ? hoy : sumarDias(hoy, -1), n = 0;
  while (todos(f) && n < 400) { n++; f = sumarDias(f, -1); }
  return n;
}
// (117) el año de una fuente y su tipo (revisión, consenso o estudio), de su cita y de lo que dice
export const anioFuente = (cita) => (/\b(19|20)\d{2}\b/.exec(cita) || [''])[0];
export const tipoFuente = (cita, que) => (/revisi|cochrane|metaan/i.test(`${cita} ${que}`) ? 'revision' : /recomendaci|consenso/i.test(`${cita} ${que}`) ? 'consenso' : 'estudio');
export const TIPOS_FUENTE = { revision: ['Revisión', 'documento'], consenso: ['Consenso', 'equipo'], estudio: ['Estudio', 'enfoque'] };
// (108) las cifras de un paso, sueltas para ponerlas en negrita: «Unos 5-10 minutos» → ['Unos ', ['5-10 minutos'], '']
export function trozosConCifras(t) {
  const out = []; let i = 0;
  for (const m of String(t).matchAll(/\d+(?:[.,]\d+)?(?:\s?-\s?\d+(?:[.,]\d+)?)?(?:\s?(?:minutos|minuto|min|horas|hora|h|%|lux)\b|\s?%)?/g)) {
    if (m.index > i) out.push(t.slice(i, m.index));
    out.push([m[0]]); i = m.index + m[0].length;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
}
// (109) un icono para cada paso, según de qué va
export function iconoPaso(t) {
  const s = llano(t);
  if (/pantalla|movil|brillo/.test(s)) return 'movil';
  if (/dormitorio|oscur|dormir|acostarte/.test(s)) return 'luna';
  if (/camina|andando|perro|vuelta|entrenas|pasos/.test(s)) return 'pasos';
  if (/gafas|lentillas/.test(s)) return 'ojo';
  if (/minutos|hora|rato/.test(s)) return 'reloj';
  if (/papel|lees/.test(s)) return 'documento';
  if (/sol|cielo|luz|fuera|lampara/.test(s)) return 'sol';
  return 'pasos';
}
