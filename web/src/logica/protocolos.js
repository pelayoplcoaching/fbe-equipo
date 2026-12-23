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
  // (9/12/2026) con sus dos primeros protocolos, de concentrarte y de cumplir lo que te propones (antes, «Motivación y constancia»)
  { id: 'motivacion', titulo: 'Motivación y concentración', frase: 'Concentrarte y cumplir lo que te propones', img: 'protocolos-motivacion' },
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
// (2/12/2026) El vídeo de Pelayo del sueño, para los de Sueño que no tienen uno propio
const ESCUCHA_SUENO = ['No necesitas 8 horas de sueño ni ir al Gym: esto dice la ciencia', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=mPEMAS5oBFA', 'video'];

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
  // (27.º, 9/12/2026) Del capítulo de exponer la piel al sol se queda lo bien probado: el sol en la piel fabrica vitamina D y
  // basta con poco (Rhodes 2010); quemarse es lo que más daño hace (Dennis 2008, Green 2011). Cambia la dosis del libro
  // (20-30 minutos casi sin ropa y sin gorra): unos minutos según el índice UV y tu piel, la cara protegida y nunca hasta
  // ponerte rojo. Fuera los ratones, la crema de una empresa del autor y las bombillas. Va el segundo de la sección, entre la
  // luz de la mañana y la de la tarde (el orden del día). Propuesta en el Doc («Luz: la entrada y el sol en la piel»),
  // aprobada por Pelayo el 9/12 en el formulario («Sí, a todo»; el índice UV, con un botón a AEMET)
  {
    id: 'sol-piel', seccion: 'luz', titulo: 'Sol en la piel, sin quemarte', img: 'protocolo-sol-piel',
    corto: 'Brazos y piernas al sol, unos minutos',
    frase: 'Unos minutos de sol en los brazos y las piernas casi cada día: tu piel fabrica vitamina D. Mira el índice UV y no llegues nunca a ponerte rojo.',
    sello: 'prometedora', selloPor: 'Que el sol en la piel fabrica vitamina D está bien probado; que tomarlo alargue la vida viene de estudios de observación.',
    recordatorio: { pregunta: '¿A qué hora puedes salir un rato al sol?', defecto: '13:30', minutos: 0, nota: 'mira el índice UV' },
    // Sus ilustraciones (propuesta del 9/12/2026): la pareja de sombras en el paso 2, el monte en el paso 5 y la ventana en
    // «¿Vale tras el cristal de la ventana?». Si falta una, su sitio no sale
    apoyo: {
      pasos: { 1: [['protocolo-sol-sombra-larga', 'Sombra larga'], ['protocolo-sol-sombra-corta', 'Sombra corta']], 4: 'protocolo-sol-monte' },
      preguntas: { 2: 'protocolo-sol-cristal' },
    },
    pasos: [
      'Casi todos los días, deja que el sol te dé unos minutos en los brazos y las piernas: manga corta y pantalón corto o falda, lo que sea normal donde estés.',
      'Mira el índice UV de hoy en la app del tiempo o en AEMET. Con 3 o más, basta con unos minutos; con 6 o más, o entre las 12 y las 16 h en verano, muy pocos. Sin app, mira tu sombra: si es más corta que tú, el sol pega fuerte.',
      'Nunca hasta ponerte rojo (con piel oscura, hasta notarla caliente): eso ya es daño. Después, sombra, ropa o crema.',
      'La cara y el cuello ya reciben sol todo el año: para ellos, gorra o crema.',
      'Para un día largo al sol (playa, monte, un entreno largo): crema de protección alta en cantidad generosa, renovada cada dos horas y después del agua o del sudor, gafas de sol y sombra de 12 a 16 h.',
    ],
    porque: 'La luz del sol que llega a la piel, en concreto los rayos UVB, fabrica la vitamina D que necesitan tus huesos y tus músculos; con la comida sola cuesta llegar. Basta con poco: en el Reino Unido, con menos sol que en España, lo equivalente a 13 minutos de sol de verano a mediodía, tres veces por semana y en camiseta y pantalón corto, llevó a 9 de cada 10 personas de piel clara a un nivel suficiente. Ese mismo sol, de más, quema, envejece la piel y sube el riesgo de cáncer de piel, y el daño empieza antes de ponerte rojo. Por eso: poco rato y a menudo.',
    preguntas: [
      ['¿Cuántos minutos, exactamente?', 'Depende de tu piel, de la estación y de la hora. En verano a mediodía y con piel clara, pocos minutos; con piel oscura, bastante más. La regla: menos de lo que tardas en ponerte rojo.'],
      ['¿La crema me quita la vitamina D?', 'En la vida real, apenas: quien usa crema suele mantener su vitamina D (con las de protección muy alta está menos estudiado). Póntela cuando vayas a estar al sol más que unos minutos.'],
      ['¿Vale tras el cristal de la ventana?', 'Para la vitamina D, no: el cristal frena casi todo el UVB. Sí deja pasar parte del UVA, que envejece la piel.'],
      ['¿Y en invierno?', 'El sol de invierno es más débil y fabrica mucha menos vitamina D, sobre todo por la mañana y por la tarde. Sal igual, por la luz y el movimiento. Si te han visto la vitamina D baja, el suplemento lo decide tu médico.'],
      ['Tengo la piel oscura: ¿necesito más rato?', 'Sí: con el mismo sol, la piel oscura fabrica bastante menos vitamina D. Se quema menos, pero también se quema.'],
      ['¿Y el solárium?', 'No: sube el riesgo de melanoma, más cuanto antes empiezas, y no es la forma de tener vitamina D.'],
      ['¿Y si entreno fuera a mediodía?', 'Esos minutos ya cuentan. Si es más rato con el índice UV alto: crema que aguante el sudor, gorra y gafas. En verano, mejor a primera o última hora, también por el calor.'],
      ['¿Las cremas con filtros químicos alteran las hormonas?', 'En Europa cada filtro está regulado, con su límite. Si lo prefieres, las minerales (óxido de zinc o dióxido de titanio) son una buena opción. Lo que no conviene es dejar de protegerte.'],
    ],
    consulta: 'Consulta antes si has tenido cáncer de piel o tienes muchos lunares o alguno que cambia, si tienes una enfermedad que empeora con el sol (como el lupus) o si tomas medicación que da fotosensibilidad (algunos antibióticos, diuréticos o antiinflamatorios, la isotretinoína, el metotrexato o la amiodarona): con ella te quemas antes.',
    fuentes: [
      ['Rhodes y cols., J Invest Dermatol 2010', 'Sol de verano y vitamina D (120 personas)', '10.1038/jid.2009.417'],
      ['Farrar y cols., Am J Clin Nutr 2011', 'Con el mismo sol, menos vitamina D en piel oscura', '10.3945/ajcn.111.019976'],
      ['Holick, N Engl J Med 2007', 'Déficit de vitamina D (revisión)', '10.1056/NEJMra070553'],
      ['Neale y cols., Br J Dermatol 2019', 'La crema solar y la vitamina D (revisión sistemática)', '10.1111/bjd.17980'],
      ['Dennis y cols., Ann Epidemiol 2008', 'Quemaduras y melanoma a cualquier edad (metaanálisis)', '10.1016/j.annepidem.2008.04.006'],
      ['Green y cols., J Clin Oncol 2011', 'Crema solar a diario y melanoma (ensayo, 1.621 personas)', '10.1200/JCO.2010.28.7078'],
      ['Boniol y cols., BMJ 2012', 'Solárium y melanoma (metaanálisis)', '10.1136/bmj.e4757'],
      ['NICE 2016', 'Recomendaciones sobre los riesgos y los beneficios del sol (guía NG34)', 'https://www.nice.org.uk/guidance/NG34/chapter/recommendations'],
      ['EPA', 'Recomendaciones: la escala del índice UV y la regla de la sombra', 'https://www.epa.gov/sunsafety/uv-index-scale-1'],
      ['AEMPS 2019', 'Recomendaciones para tomar el sol de forma segura (decálogo)', 'https://www.sanidad.gob.es/gabinete/notasPrensa.do?id=4610'],
      ['AEMET', 'Recomendaciones y predicción del índice ultravioleta', 'https://www.aemet.es/es/eltiempo/prediccion/radiacionuv'],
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
      ['Chang y cols., J Physiol 2011', 'Tras tres días casi a oscuras, la misma luz mueve el reloj un 60-70 % más que con luz normal de casa (13 personas)', '10.1113/jphysiol.2010.201194'],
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
      ['Me acuesto y no me duermo, ¿qué hago?', 'Si llevas un buen rato dándole vueltas, levántate, haz algo tranquilo con poca luz y vuelve a la cama cuando te entre el sueño. Imaginar con detalle algo agradable, como un paseo que conoces bien, ayudó a dormirse antes en un estudio pequeño con personas con insomnio.'],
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
  // ---------------------------------------------------------------- (2/12/2026) los ocho que cierran Sueño
  // Propuesta en el Doc («Protocolos 5 a 12»), aprobada por Pelayo («Visto bueno a todo»). Agrupan los capítulos 5 a 15 del
  // libro: las dos temperaturas, suplementos con somníferos y alcohol con cannabis. Los que preguntan la hora de acostarse le
  // proponen la de «Horario fijo para dormir» o la de «Luz baja por la noche» si ya tiene uno (`comparte`, en orden)
  {
    id: 'fresco', seccion: 'sueno', titulo: 'Fresco para dormir', img: 'protocolo-fresco',
    corto: 'Cuarto fresco y ducha caliente antes',
    frase: 'Duerme en un cuarto fresco y date una ducha o un baño calientes una o dos horas antes de acostarte: para dormirte, tu cuerpo necesita bajar su temperatura, y así le ayudas.',
    sello: 'prometedora', selloPor: 'La ducha o el baño calientes antes de dormir tienen un metaanálisis detrás; la temperatura ideal del cuarto varía de una persona a otra.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:00', minutos: -90, nota: 'hora y media antes de acostarte', comparte: ['horario-sueno', 'luz-baja'] },
    // Sus ilustraciones (de Pelayo, 2/12/2026): la ducha (paso 1), los pies fuera de la colcha (paso 3) y la ropa en la silla
    // (en la de despertarse con frío)
    apoyo: { pasos: { 0: 'protocolo-fresco-ducha', 2: 'protocolo-fresco-pies' }, preguntas: { 4: 'protocolo-fresco-madrugada' } },
    pasos: [
      'Una o dos horas antes de acostarte, ducha o baño calientes (a gusto, sin quemarte), aunque sean 10 minutos.',
      'El dormitorio, fresco y ventilado. Muchas guías hablan de 18-20 °C; lo que cuenta es no pasar calor con tu ropa de cama.',
      'Ropa de cama que abrigue sin agobiar, de la que puedas sacar un pie o una mano si te da calor.',
      'Si tienes los pies fríos, unos calcetines suaves y sin apretar te ayudan a dormirte antes.',
      'Si te despiertas con frío de madrugada, ten a mano una sudadera o unos calcetines para volver a dormirte.',
    ],
    porque: 'Para dormirte, la temperatura de dentro de tu cuerpo tiene que bajar un poco, y lo hace soltando calor por las manos y los pies. Una ducha caliente lleva la sangre hacia la piel y, al salir, el cuerpo se enfría más deprisa: te entra antes el sueño. Un cuarto con calor hace lo contrario: te despiertas más y duermes menos profundo.',
    preguntas: [
      ['¿A cuántos grados pongo el dormitorio?', 'No hay una cifra para todos. Muchas guías hablan de 18-20 °C; en un estudio con mayores, en sus casas, durmieron mejor entre 20 y 25 °C. Lo importante es no pasar calor bajo las sábanas.'],
      ['¿Ducha o baño?', 'Los dos valen. Lo que se ha probado es agua caliente (unos 40 °C) una o dos horas antes de acostarte, desde 10 minutos.'],
      ['¿Y si me ducho justo antes de acostarme?', 'Ayuda menos: el cuerpo necesita un rato para enfriarse después. Si solo puedes entonces, que sea corta y templada.'],
      ['¿Calcetines sí o no?', 'Si tienes los pies fríos, sí: en un estudio, con calcetines se durmieron antes. Si te dan calor, fuera.'],
      ['¿Y si me despierto con frío de madrugada?', 'Es normal: de madrugada el cuerpo está en su punto más frío. Una sudadera o unos calcetines y vuelve a la cama. Si puedes programar la calefacción, que suba un poco antes de levantarte.'],
      ['¿Y en verano?', 'Ventila por la noche, persiana bajada de día, ropa de cama ligera y, si lo necesitas, un ventilador. La ducha templada antes de acostarte también ayuda.'],
      ['¿Y si en la cama somos dos con temperaturas distintas?', 'Un edredón para cada uno resuelve casi todo.'],
      ['¿Puedo entrenar por la noche?', 'Sí: entrenar por la tarde o por la noche no empeora el sueño. Solo un entreno muy intenso que acabe menos de una hora antes puede retrasarlo; una ducha caliente después ayuda.'],
    ],
    consulta: 'Consulta antes si tienes problemas de corazón, la tensión baja o te mareas con el calor, o estás embarazada (evita los baños muy calientes). Si tienes diabetes o poca sensibilidad en los pies, nada de bolsas de agua caliente ni mantas eléctricas en los pies.',
    escuchar: [ESCUCHA_SUENO],
    fuentes: [
      ['Haghayegh y cols., Sleep Med Rev 2019', 'Ducha o baño a 40-42,5 °C, 1-2 h antes y desde 10 minutos: se duermen antes y mejor (metaanálisis)', '10.1016/j.smrv.2019.04.008'],
      ['Kräuchi y cols., Nature 1999', 'Con los pies calientes, el sueño llega antes', '10.1038/43366'],
      ['Okamoto-Mizuno y Mizuno, J Physiol Anthropol 2012', 'Con ropa de cama, el calor despierta más y quita sueño profundo; el frío, mucho menos (revisión)', '10.1186/1880-6805-31-14'],
      ['Baniassadi y cols., Sci Total Environ 2023', 'Mayores en sus casas: durmieron mejor entre 20 y 25 °C', '10.1016/j.scitotenv.2023.165623'],
      ['Ko y Lee, J Physiol Anthropol 2018', 'En un cuarto fresco, con calcetines se durmieron 7,5 minutos antes (6 personas)', '10.1186/s40101-018-0172-z'],
      ['Raymann y cols., Brain 2008', 'Calentar un poco la piel hizo el sueño más profundo, sobre todo en mayores', '10.1093/brain/awm315'],
      ['Stutz y cols., Sports Med 2019', 'Entrenar por la tarde o por la noche no empeora el sueño (revisión)', '10.1007/s40279-018-1015-0'],
    ],
  },
  {
    id: 'siesta', seccion: 'sueno', titulo: 'Siesta corta', img: 'protocolo-siesta',
    corto: 'Unos 20 minutos, y no muy tarde',
    frase: 'Si necesitas una siesta, que sea corta (unos 20 minutos) y a primera hora de la tarde: te despeja sin dejarte aturdido ni quitarte el sueño de la noche.',
    sello: 'solida', selloPor: 'Las siestas cortas mejoran la atención en muchos estudios; la hora límite exacta no se ha estudiado.',
    recordatorio: { pregunta: '¿A qué hora sueles poder echarte la siesta?', defecto: '15:00', minutos: 0 },
    // Sus ilustraciones (de Pelayo, 2/12/2026): la pareja corta y larga (paso 4) y tumbado con las piernas en alto (en la de
    // no dormirse)
    apoyo: {
      pasos: { 3: [['protocolo-siesta-corta', 'Unos 20 minutos · Para espabilarte'], ['protocolo-siesta-larga', 'Hasta 90 minutos · Solo si has dormido muy poco']] },
      preguntas: { 1: 'protocolo-siesta-tumbado' },
    },
    pasos: [
      'Si después de comer te notas cansado, túmbate o recuéstate a primera hora de la tarde.',
      'Pon una alarma para dentro de unos 20-25 minutos (cuenta lo que tardas en dormirte).',
      'Al sonar, levántate: luz, agua y en marcha.',
      'Si la noche anterior dormiste muy poco, puede ser más larga, hasta hora y media. Nunca más.',
      'Si por la noche te cuesta dormirte, sáltatela y guarda el sueño para la noche. En su lugar, prueba el descanso guiado sin dormir.',
    ],
    porque: 'El cansancio se va acumulando mientras estás despierto, y a primera hora de la tarde casi todo el mundo nota un bajón. Una siesta corta quita parte de ese cansancio y mejora la atención y el ánimo durante unas horas. Si es corta, no llegas al sueño profundo: te despiertas despejado y te queda sueño para la noche. Si es larga o tardía, te puede aturdir al despertar y quitarte el sueño de la noche.',
    preguntas: [
      ['No echo siesta y duermo bien, ¿debería?', 'No. Si no estás cansado durante el día, no te hace falta.'],
      ['¿Y si no consigo dormirme?', 'Da igual: tumbarte 10-15 minutos con los ojos cerrados, tranquilo y sin móvil, también descansa. Si te resulta cómodo, sube las piernas a una silla o a un cojín.'],
      ['Me despierto peor que antes, ¿por qué?', 'Has dormido demasiado y te has despertado del sueño profundo. Acórtala: alarma a los 20 minutos.'],
      ['¿Cuál es la hora límite?', 'Depende de a qué hora te acuestes. Mejor a primera hora de la tarde; si ves que por la noche te cuesta dormirte, adelántala o quítala.'],
      ['Entreno por la tarde, ¿me ayuda?', 'Puede: en deportistas, la siesta mejoró el rendimiento, sobre todo si habían dormido poco. Deja un rato para despejarte antes de entrenar.'],
      ['¿Las siestas largas son malas?', 'Las de una hora o más casi a diario van con más diabetes y problemas metabólicos; hasta unos 40 minutos, no. Puede que sea porque esas personas duermen mal de noche: si siempre necesitas siestas largas, consúltalo.'],
      ['¿Sustituye a dormir bien?', 'No. Compensa una mala noche suelta; si la necesitas todos los días, revisa tu horario y cuántas horas duermes.'],
      ['¿Y si tengo insomnio?', 'Mejor no echarla: guarda el sueño para la noche. El descanso guiado sin dormir es una buena alternativa.'],
    ],
    consulta: 'Consulta antes si tienes mucho sueño de día aunque duermas tus horas, te quedas dormido sin querer (por ejemplo, conduciendo), roncas fuerte o te dicen que dejas de respirar dormido: puede haber un trastorno del sueño con tratamiento.',
    escuchar: [ESCUCHA_SUENO],
    fuentes: [
      ['Brooks y Lack, Sleep 2006', 'Tras dormir 5 horas, la siesta de 10-20 minutos despejó sin aturdir; la de 30, aturdidos al despertar (24 adultos)', '10.1093/sleep/29.6.831'],
      ['Dutheil y cols., Int J Environ Res Public Health 2021', 'La siesta mejora la atención (metaanálisis, 381 personas)', '10.3390/ijerph181910212'],
      ['Souabni y cols., Sports Med 2021', 'En deportistas, la siesta mejora el rendimiento, sobre todo si han dormido poco (revisión sistemática)', '10.1007/s40279-021-01482-1'],
      ['Yamada y cols., Sci Rep 2016', 'Siestas de una hora o más y diabetes; hasta unos 40 minutos, sin efecto (metaanálisis, 288.883 personas)', '10.1038/srep38075'],
      ['Edinger y cols., J Clin Sleep Med 2021', 'Tratamientos del insomnio sin fármacos (guía de la AASM)', '10.5664/jcsm.8986'],
    ],
  },
  {
    // (9/12/2026) también sale en Control del estrés (el mismo protocolo, con su misma racha): tambien
    id: 'descanso-guiado', seccion: 'sueno', tambien: ['estres'], titulo: 'Descanso guiado sin dormir', img: 'protocolo-descanso',
    corto: '10-20 minutos tumbado, soltando el cuerpo',
    frase: 'Túmbate 10-20 minutos, suelta el aire despacio y recorre el cuerpo con la atención, soltando cada parte: te ayuda a bajar revoluciones, a recargar después de una mala noche y a volver a dormirte si te desvelas.',
    sello: 'prometedora', selloPor: 'La relajación y la atención plena mejoran algo el sueño en ensayos; este formato concreto se ha estudiado poco.',
    recordatorio: { pregunta: '¿A qué hora te viene mejor?', defecto: '16:00', minutos: 0 },
    // Sus ilustraciones (de Pelayo, 2/12/2026): la respiración (paso 2), la luz que recorre el cuerpo (paso 3) y la noche (en la
    // de desvelarse)
    apoyo: { pasos: { 1: 'protocolo-descanso-respira', 2: 'protocolo-descanso-cuerpo' }, preguntas: { 2: 'protocolo-descanso-desvelo' } },
    pasos: [
      'Túmbate boca arriba en un sitio tranquilo, con los ojos cerrados. Si es de día, pon una alarma suave a los 10-20 minutos.',
      'Respira por la nariz y suelta el aire más despacio de lo que lo coges: por ejemplo, 4 segundos dentro y 6-8 fuera. Unas cuantas veces.',
      'Recorre el cuerpo con la atención, de los pies a la cabeza: nota cada parte y suéltala.',
      'Si te vienen pensamientos, déjalos pasar y vuelve a la respiración. Si te duermes, no pasa nada.',
      'Úsalo cuando te venga bien: tras una mala noche, a media tarde en vez de una siesta larga, antes de dormir o si te desvelas de madrugada.',
    ],
    porque: 'Soltar el aire despacio y relajar el cuerpo parte a parte pone el sistema nervioso en modo «descanso» y la cabeza se calma. Las técnicas de relajación y de atención plena forman parte del tratamiento del insomnio y en ensayos mejoran la calidad del sueño. No sustituye a dormir, pero es una forma de descansar que no te quita el sueño de la noche.',
    preguntas: [
      ['¿Es lo mismo que meditar?', 'Se parece, pero no tienes que concentrarte en nada difícil: solo respirar despacio y soltar el cuerpo. Se inspira en el yoga nidra, sin la parte espiritual.'],
      ['¿Y si me duermo?', 'No pasa nada. Si es de día y no quieres dormirte, hazlo sentado o pon la alarma.'],
      ['¿Sirve si me desvelo de madrugada?', 'Sí: es mejor que dar vueltas o mirar el móvil. Si al rato sigues muy despierto, levántate, haz algo tranquilo con poca luz y vuelve a la cama cuando te entre el sueño.'],
      ['¿Cuánto tiempo?', 'Diez minutos ya sirven; veinte es una buena medida. Si te apetece, más.'],
      ['¿Puedo usar una grabación?', 'Sí, cualquier relajación guiada o escáner corporal en español que te guste. Lo que cuenta es la respiración lenta y soltar el cuerpo.'],
      ['¿Sustituye a la siesta?', 'Es una alternativa: descansas sin aturdirte y sin quitarte sueño de la noche. Muy útil si por la noche te cuesta dormirte.'],
      ['¿Sirve para el estrés?', 'Sí, para bajar revoluciones en épocas de mucho lío: tumbarte 10-20 minutos soltando el aire despacio te ayuda a calmarte. Los ensayos de yoga nidra son pequeños, así que no se promete más.'],
      ['¿Cuándo se nota?', 'Muchas personas lo notan la primera vez; como cualquier habilidad, sale mejor con práctica.'],
    ],
    consulta: 'Consulta antes si relajarte con los ojos cerrados te trae recuerdos o sensaciones difíciles (por ejemplo, si has tenido ataques de pánico o un trauma): hazlo con los ojos abiertos o déjalo. Y si llevas tiempo durmiendo mal casi todas las noches, consúltalo: el insomnio tiene tratamiento.',
    escuchar: [ESCUCHA_SUENO],
    fuentes: [
      ['Edinger y cols., J Clin Sleep Med 2021', 'La relajación es parte del tratamiento del insomnio sin fármacos (guía de la AASM)', '10.5664/jcsm.8986'],
      ['Rusch y cols., Ann N Y Acad Sci 2019', 'La meditación mejora la calidad del sueño frente a dedicar ese rato a otra cosa (metaanálisis, 18 ensayos)', '10.1111/nyas.13996'],
      ['Ong y cols., Sleep 2014', 'En 54 personas con insomnio, la meditación redujo unos 44 minutos el tiempo despierto por la noche', '10.5665/sleep.4010'],
      ['Zaccaro y cols., Front Hum Neurosci 2018', 'Respirar despacio sube la variabilidad del pulso y relaja (revisión)', '10.3389/fnhum.2018.00353'],
    ],
  },
  {
    id: 'suplementos-sueno', seccion: 'sueno', titulo: 'Suplementos para dormir, uno a uno', img: 'protocolo-suplementos',
    corto: 'Uno solo, a prueba y mirando si te sirve',
    frase: 'Antes de tomar nada para dormir, cuida el horario, la luz y el café. Si quieres probar un suplemento, que sea uno solo, a la dosis más baja y unas semanas, mirando si de verdad te sirve. Las pastillas con receta, siempre con tu médico.',
    sello: 'debil', selloPor: 'Las guías no recomiendan ningún suplemento para el insomnio de siempre; la melatonina sí sirve para mover el reloj.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:00', minutos: -45, nota: 'tres cuartos de hora antes de acostarte', comparte: ['horario-sueno', 'luz-baja'] },
    // Sus ilustraciones (de Pelayo, 2/12/2026): uno solo de la fila (paso 2), la consulta (paso 5) y el kiwi y la cereza (en su
    // pregunta)
    apoyo: { pasos: { 1: 'protocolo-suplementos-uno', 4: 'protocolo-suplementos-receta' }, preguntas: { 4: 'protocolo-suplementos-kiwi' } },
    pasos: [
      'Primero lo básico, al menos dos semanas: horario fijo, luz por la mañana, luces bajas por la noche y café con hora de cierre.',
      'Si aun así quieres probar uno, elige uno solo. Si tomas medicación, coméntalo antes con tu médico o tu farmacéutico.',
      'A la dosis más baja, entre media hora y una hora antes de acostarte, y de una marca con control de calidad (si compites, con sello antidopaje).',
      'Pruébalo de dos a cuatro semanas, márcalo aquí cada noche y mira en «¿Me sirve?» si duermes mejor. Si no notas nada, déjalo.',
      'Las pastillas para dormir con receta, solo como te las paute tu médico: no las cambies ni las dejes de golpe, y nunca con alcohol.',
    ],
    porque: 'Los suplementos para dormir se venden mucho, pero cuando se prueban bien su efecto es pequeño o dudoso, y las guías no recomiendan ninguno para el insomnio de siempre. La excepción es la melatonina para mover el reloj: viajes con mucho cambio de hora o personas que se duermen muy tarde. Por eso, si pruebas uno, mejor como un experimento: uno solo, unas semanas y mirando tus datos. Y si llevas tiempo durmiendo mal, lo que más funciona no es una pastilla: es la terapia cognitivo-conductual del insomnio.',
    preguntas: [
      ['¿Cuál tiene más pruebas?', 'La melatonina, pero para mover el reloj (jet lag, si eres muy de noche), no tanto para dormir más: para dormirte, ayuda poco, unos 7 minutos. El magnesio, la valeriana, la teanina o la glicina tienen estudios pequeños y resultados modestos o dudosos.'],
      ['¿Cuánta melatonina?', 'Poca. Para el jet lag, entre 0,5 y 5 mg a la hora de acostarte en el destino, unos días. Si te duermes muy tarde, importa más la hora que la dosis: consúltalo, porque a mala hora te puede retrasar aún más.'],
      ['¿Y si la tomo mucho tiempo?', 'En los ensayos su efecto no se perdía con el uso. De su uso durante años se sabe poco: mejor por temporadas, y con tu médico si va a ser para mucho tiempo.'],
      ['¿Y el magnesio?', 'Puede ayudar algo si comes poco magnesio (pocas legumbres, frutos secos, verduras o integrales). En dos ensayos pequeños, con 55 mayores con insomnio, se dormían unos 17 minutos antes, pero son de poca calidad. Si tienes enfermedad del riñón, nada sin tu médico.'],
      ['¿Y el kiwi o el zumo de cereza?', 'Como alimentos, sin problema. En estudios pequeños, dos kiwis una hora antes de dormir durante un mes, o zumo de cereza ácida durante una semana, mejoraron algo el sueño. Si te apetece, prueba.'],
      ['¿Puedo mezclar varios?', 'Mejor no: si mezclas, no sabes cuál te funciona, y se suman los efectos y las interacciones.'],
      ['¿Las pastillas para dormir son malas?', 'Tienen su papel, unas semanas y con tu médico. Pero el efecto es pequeño (en mayores, unos 25 minutos más de sueño) y dan somnolencia al día siguiente, confusión y caídas, sobre todo con la edad. Nunca con alcohol, y no conduzcas si te notas dormido.'],
      ['¿Y el CBD?', 'Las pruebas son flojas: en un ensayo de 2024, 150 mg cada noche no mejoraron el insomnio frente a placebo. Lo cuento en «Sin alcohol ni cannabis para dormir».'],
    ],
    consulta: 'Consulta antes si estás embarazada o dando el pecho; tomas medicación (sobre todo anticoagulantes, antidepresivos, antiepilépticos, o para la tensión o el azúcar); tienes epilepsia o enfermedad del riñón o del hígado; roncas fuerte o te dicen que dejas de respirar dormido (los sedantes lo empeoran); o llevas más de tres meses durmiendo mal: el insomnio tiene tratamiento y conviene valorarlo.',
    escuchar: [
      ['6 suplementos que ya NO compro como médico', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=VuhvlDsYH1w', 'video'],
      ['Los 2 únicos suplementos que compro como médico', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=R2AHdLNdaOI', 'video'],
    ],
    fuentes: [
      ['Sateia y cols., J Clin Sleep Med 2017', 'Fármacos para el insomnio crónico: la guía de la AASM no recomienda melatonina ni valeriana para el insomnio', '10.5664/jcsm.6470'],
      ['Qaseem y cols., Ann Intern Med 2016', 'La terapia cognitivo-conductual, primer tratamiento del insomnio crónico (guía del ACP)', '10.7326/M15-2175'],
      ['Ferracioli-Oda y cols., PLoS One 2013', 'Melatonina: unos 7 minutos antes dormido y 8 más de sueño (metaanálisis, 1.683 personas)', '10.1371/journal.pone.0063773'],
      ['Auger y cols., J Clin Sleep Med 2015', 'La melatonina a su hora, para quien se duerme muy tarde (guía de la AASM)', '10.5664/jcsm.5100'],
      ['Mah y Pitre, BMC Complement Med Ther 2021', 'Magnesio en mayores con insomnio: unos 17 minutos antes dormidos en dos ensayos (55 personas), de poca calidad (metaanálisis)', '10.1186/s12906-021-03297-z'],
      ['Fernández-San-Martín y cols., Sleep Med 2010', 'Valeriana: mejora como la cuentan, pero no en lo medido (metaanálisis)', '10.1016/j.sleep.2009.12.009'],
      ['Lin y cols., Asia Pac J Clin Nutr 2011', 'Dos kiwis una hora antes de dormir, durante 4 semanas (24 adultos, sin grupo de comparación)', 'pmid:21669584'],
      ['Howatson y cols., Eur J Nutr 2012', 'Zumo de cereza ácida una semana, frente a placebo (20 personas)', '10.1007/s00394-011-0263-7'],
      ['Glass y cols., BMJ 2005', 'Somníferos en mayores de 60: unos 25 minutos más de sueño y casi 5 veces más confusión (metaanálisis)', '10.1136/bmj.38623.768588.47'],
      ['Maughan y cols., Br J Sports Med 2018', 'Suplementos en el deportista y riesgo de dar positivo por contaminación (consenso del COI)', '10.1136/bjsports-2018-099027'],
    ],
  },
  {
    id: 'cafe-cierre', seccion: 'sueno', titulo: 'Café con hora de cierre', img: 'protocolo-cafe',
    corto: 'Tu último café, 9 horas antes de acostarte',
    frase: 'Toma tu último café unas 9 horas antes de acostarte (13 si es un preentreno): la cafeína tarda muchas horas en irse y, aunque te duermas, duermes menos y peor.',
    sello: 'solida', selloPor: 'La cafeína quita sueño durante muchas horas en estudios y metaanálisis; lo sensible que eres a ella varía.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:00', minutos: -540, nota: 'nueve horas antes de acostarte: tu último café', comparte: ['horario-sueno', 'luz-baja'] },
    // Sus ilustraciones (de Pelayo, 2/12/2026): todo lo que lleva cafeína (paso 2), la infusión de la tarde (paso 4) y el reloj
    // de arena de granos (en «Por qué funciona»)
    apoyo: { pasos: { 1: 'protocolo-cafe-bebidas', 3: 'protocolo-cafe-tarde' }, porque: ['protocolo-cafe-reloj'] },
    pasos: [
      'Cuenta 9 horas hacia atrás desde tu hora de acostarte: esa es tu hora de cierre (si te acuestas a las 23:00, las 14:00).',
      'Vale para todo lo que lleva cafeína: café, té, mate, refrescos de cola, bebidas energéticas y preentrenos.',
      'Si tomas preentreno, cuenta 13 horas: suele llevar el doble de cafeína que un café. Si entrenas por la tarde, esos días elige uno sin cafeína.',
      'Después de tu hora de cierre, descafeinado o infusiones sin teína.',
      'Como mucho, unos 400 mg al día (unos 4 cafés) y 200 de una vez; si estás embarazada o das el pecho, 200 al día.',
    ],
    porque: 'La cafeína tapa la señal de cansancio que se va acumulando en el cerebro durante el día. Por eso te despeja, y por eso también te quita sueño: tarda muchas horas en irse del cuerpo. En un estudio con 12 personas, la cafeína de unos cuatro cafés, seis horas antes de acostarse, todavía quitó más de una hora de sueño sin que ellas lo notaran. Juntando 24 estudios, la cafeína restaba unos 45 minutos de sueño y lo hacía más ligero.',
    preguntas: [
      ['Yo me duermo bien aunque tome café por la tarde, ¿me afecta?', 'Puede ser que no lo notes, pero el sueño suele ser más ligero. Prueba dos semanas con tu hora de cierre y mira en «¿Me sirve?» si duermes mejor.'],
      ['¿El descafeinado cuenta?', 'Lleva muy poca cafeína: puedes tomarlo por la tarde.'],
      ['¿Y el té, el mate o el chocolate?', 'El té y el mate llevan cafeína (menos que el café): cuentan. El chocolate negro, poca, salvo en mucha cantidad.'],
      ['¿Es mejor retrasar el primer café de la mañana?', 'No hay estudios que lo demuestren. Tómalo cuando te venga bien, antes de tu hora de cierre.'],
      ['Entreno por la mañana, ¿café antes?', 'Sí: la cafeína mejora el rendimiento con unos 3 mg por kilo, una hora antes (unos 200 mg si pesas 70 kilos). Si entrenas por la tarde, cuidado: el preentreno de las siete te puede quitar sueño.'],
      ['¿Es malo el café?', 'No: hasta 3-4 al día van con más beneficio que daño. El problema es solo la hora.'],
      ['¿Por qué a unos les afecta más que a otros?', 'Por los genes y por cuánta tomas a diario, y también por algunos medicamentos. Si eres muy sensible, adelanta tu hora de cierre.'],
    ],
    consulta: 'Consulta antes si tienes arritmias, la tensión alta mal controlada, ansiedad o reflujo, o estás embarazada. Si tomas medicación, pregunta a tu médico o farmacéutico: algunos medicamentos hacen que la cafeína dure más.',
    escuchar: [['Soy médico y abuso de la cafeína: la verdad que nadie te cuenta', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=jjDj1QubAMM', 'video']],
    fuentes: [
      ['Gardiner y cols., Sleep Med Rev 2023', 'La cafeína resta unos 45 minutos de sueño; el café, al menos 8,8 h antes de acostarse y el preentreno, 13,2 h (metaanálisis, 24 estudios)', '10.1016/j.smrv.2023.101764'],
      ['Drake y cols., J Clin Sleep Med 2013', '400 mg de cafeína 0, 3 o 6 horas antes de acostarse: todos quitaron sueño', '10.5664/jcsm.3170'],
      ['EFSA, EFSA J 2015', 'Hasta 400 mg al día y 200 de una vez en adultos; 200 al día en el embarazo y la lactancia (opinión científica)', '10.2903/j.efsa.2015.4102'],
      ['Poole y cols., BMJ 2017', 'Tres o cuatro cafés al día, más beneficio que daño (revisión paraguas)', '10.1136/bmj.j5024'],
      ['Guest y cols., J Int Soc Sports Nutr 2021', 'Cafeína y rendimiento: 3-6 mg por kilo, una hora antes (posición de la ISSN)', '10.1186/s12970-020-00383-4'],
    ],
  },
  {
    id: 'alcohol-sueno', seccion: 'sueno', titulo: 'Sin alcohol ni cannabis para dormir', img: 'protocolo-alcohol',
    corto: 'Si bebes, poco y pronto; nunca para dormirte',
    frase: 'No uses alcohol ni cannabis para dormirte: con alcohol te duermes antes, pero duermes peor y recuperas menos; del cannabis no hay pruebas suficientes. Si bebes, que sea poco y lo más lejos posible de la hora de acostarte.',
    sello: 'solida', selloPor: 'El alcohol empeora el sueño en el laboratorio y en miles de personas, ya en poca cantidad; del cannabis hay menos estudios.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:00', minutos: -360, nota: 'seis horas antes de acostarte', comparte: ['horario-sueno', 'luz-baja'] },
    // Sus ilustraciones (de Pelayo, 2/12/2026): el agua en la mesa (paso 3) y la pareja tranquila y revuelta (en «Por qué
    // funciona»)
    apoyo: {
      pasos: { 2: 'protocolo-alcohol-agua' },
      porque: [[['protocolo-alcohol-tranquila', 'Sin alcohol · Sueño seguido'], ['protocolo-alcohol-revuelta', 'Con alcohol · Te duermes antes, duermes peor']]],
    },
    pasos: [
      'Nunca como ayuda para dormir: ni la copa de antes de acostarte ni un porro «para relajarte».',
      'Si bebes, que sea poco y pronto: cuanto más cerca de la cama y cuanta más cantidad, peor duermes.',
      'Alterna cada bebida con un vaso de agua, y bebe agua antes de acostarte.',
      'Una cena o una celebración de vez en cuando, disfrútala: lo que cuenta es lo habitual. Al día siguiente, vuelve a tu horario.',
      'Si fumas cannabis a menudo y lo dejas, es normal dormir peor las primeras noches: no es una señal de que lo necesites. Si te cuesta dejarlo, pide ayuda.',
    ],
    porque: 'El alcohol es un sedante: te ayuda a dormirte, pero según se va, el sueño de la segunda mitad de la noche se rompe y hay menos sueño REM, el que más cuenta para la memoria y el ánimo. Pasa ya con unas dos consumiciones, y empeora cuanto más bebes y más tarde. En miles de trabajadores con pulsómetro, el cuerpo recuperaba menos esa noche incluso con poco alcohol, también en los que hacían deporte. Con el cannabis los estudios son pocos, pequeños y casi todos en personas con otra enfermedad: bastantes ven mejoría, pero no bastan para recomendarlo, y al dejarlo se duerme peor.',
    preguntas: [
      ['¿Una copa de vino con la cena también?', 'Es poco, pero cuenta: incluso con poco alcohol el cuerpo recupera algo menos esa noche. Si te apetece, mejor con la comida que con la cena.'],
      ['¿Cuántas horas antes de acostarme?', 'Cuantas más, mejor. En un estudio, una cantidad moderada seis horas antes, con el alcohol ya fuera del aliento al acostarse, todavía empeoró el sueño.'],
      ['¿Importa qué bebida?', 'No: lo que cuenta es la cantidad de alcohol. El vino tinto no tiene beneficios demostrados que lo compensen.'],
      ['Solo bebo cuando salgo por la noche, ¿qué hago?', 'Algo de vez en cuando no es un problema. Esa noche, cena, alterna con agua y bebe agua antes de acostarte; al día siguiente, a tu hora y luz por la mañana. Y nunca conduzcas.'],
      ['¿Y el CBD?', 'Las pruebas son flojas: en un ensayo de 2024 con personas con insomnio, 150 mg cada noche dieron casi lo mismo que el placebo en el sueño, aunque se sentían algo mejor. Si compites, ojo: muchos productos llevan restos de THC, que está prohibido en competición.'],
      ['¿Y si el cannabis me ayuda a dormir?', 'Puede que te duermas antes: en varios estudios pasa. Pero son pequeños, en personas con otras enfermedades, y no se sabe qué ocurre a la larga. Y si lo tomas a menudo, al dejarlo las primeras noches cuestan más.'],
      ['¿Y el día después de beber, entreno?', 'Puedes, pero no esperes tu mejor sesión: has recuperado menos. Bebe agua y baja la intensidad si te notas mal.'],
    ],
    consulta: 'Consulta antes si bebes a diario o te cuesta parar cuando empiezas; necesitas alcohol o cannabis para dormir casi todas las noches; has tenido una psicosis o la ha tenido alguien de tu familia (el THC puede desencadenarla); o tomas medicación para dormir, para la ansiedad o para el dolor (con alcohol, es peligroso). Si quieres dejarlo y te cuesta, tu médico puede ayudarte.',
    escuchar: [['Cuánto alcohol es demasiado (médico internista explica)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=wqcMLc2v2WM', 'video']],
    fuentes: [
      ['Ebrahim y cols., Alcohol Clin Exp Res 2013', 'Con alcohol te duermes antes, pero la segunda mitad de la noche se interrumpe más (revisión)', '10.1111/acer.12006'],
      ['Gardiner y cols., Sleep Med Rev 2025', 'Con unas dos consumiciones ya baja el sueño REM, y empeora con más (metaanálisis, 27 estudios)', '10.1016/j.smrv.2024.102030'],
      ['Landolt y cols., J Clin Psychopharmacol 1996', 'Alcohol seis horas antes de acostarse, ya a cero al dormir: todavía empeoró el sueño (10 hombres)', '10.1097/00004714-199612000-00004'],
      ['Pietilä y cols., JMIR Ment Health 2018', 'La recuperación de las primeras horas de sueño bajó 9, 24 y 39 puntos con poco, moderado y mucho alcohol (4.098 trabajadores)', '10.2196/mental.9519'],
      ['Kuhathasan y cols., Exp Clin Psychopharmacol 2019', 'Cannabinoides y sueño: estudios pequeños y con el sueño como objetivo secundario (revisión)', '10.1037/pha0000285'],
      ['Bolla y cols., Sleep 2008', 'Al dejar el cannabis, menos sueño y menos profundo (17 consumidores)', '10.1093/sleep/31.6.901'],
      ['Narayan y cols., J Clin Sleep Med 2024', '150 mg de CBD cada noche, igual que placebo en el insomnio (ensayo, 30 personas)', '10.5664/jcsm.10998'],
    ],
  },
  {
    id: 'movil-fuera', seccion: 'sueno', titulo: 'El móvil, fuera del dormitorio', img: 'protocolo-pantallas',
    corto: 'El móvil, a cargar fuera; la última hora, sin pantallas',
    frase: 'Deja el móvil cargando fuera del dormitorio y pasa la última hora antes de dormir sin pantallas: la cama, para dormir. Te duermes antes y descansas mejor.',
    sello: 'prometedora', selloPor: 'La cama solo para dormir es parte del tratamiento del insomnio; lo del móvil se apoya en encuestas y en un ensayo pequeño.',
    recordatorio: { pregunta: '¿A qué hora te acuestas?', defecto: '23:00', minutos: -60, nota: 'una hora antes de acostarte', comparte: ['horario-sueno', 'luz-baja'] },
    // Sus ilustraciones (de Pelayo, 2/12/2026): el despertador de siempre (paso 2) y el dormitorio sin pantallas (en «Por qué
    // funciona»)
    apoyo: { pasos: { 1: 'protocolo-pantallas-despertador' }, porque: ['protocolo-pantallas-dormitorio'] },
    pasos: [
      'Elige un sitio para cargar el móvil fuera del dormitorio (la cocina, el salón, la entrada) y déjalo allí al irte a la cama.',
      'Para despertarte, un despertador de los de siempre.',
      'La última hora antes de dormir, sin móvil, tableta ni ordenador. Si usas alguno, que sea para algo tranquilo (música, un libro electrónico con poca luz), no redes, correo ni juegos.',
      'La tele, en el salón, no en el dormitorio.',
      'En la cama, solo dormir (y la intimidad). Si no te duermes, levántate un rato en vez de mirar el móvil.',
    ],
    porque: 'Tu cerebro aprende dónde se duerme. Si en la cama miras el móvil, contestas mensajes o ves series, la cama deja de ser el sitio de dormir y cuesta más desconectar; por eso «la cama, solo para dormir» es parte del tratamiento del insomnio. Lo que más molesta son los aparatos con los que interactúas (redes, juegos, correo): te activan justo cuando necesitas calmarte. Y con el móvil en la mesilla, cualquier aviso te despierta o te tienta.',
    preguntas: [
      ['Uso el móvil de despertador, ¿qué hago?', 'Un despertador sencillo cuesta poco y te quita la tentación. Si no, deja el móvil lejos de la cama y en modo «no molestar».'],
      ['¿Y si tengo que estar localizable por la noche?', 'Modo «no molestar» con excepción para esos contactos, y el móvil lejos de la cama y boca abajo.'],
      ['¿El libro electrónico también cuenta?', 'Molesta menos que el móvil porque no es interactivo, pero mejor con poca luz y lejos de la cara. El papel con una lámpara pequeña, aún mejor.'],
      ['¿Y la tele antes de dormir?', 'En el salón molesta menos que el móvil. Lo que conviene evitar es dormirte con ella puesta en el dormitorio.'],
      ['Me cuesta mucho, ¿por dónde empiezo?', 'Por media hora: en un estudio, dejar el móvil solo 30 minutos antes de dormir ya ayudó a dormirse antes y a dormir más. Luego ve ampliando.'],
      ['¿El modo noche o las gafas de luz azul lo arreglan?', 'No del todo: lo que cuenta es lo que haces con la pantalla y cuánta luz te da. Lo tienes en «Luz baja por la noche».'],
      ['¿Y si me despierto y miro la hora?', 'Mejor no: mirar el reloj da más vueltas a la cabeza. Gira el despertador hacia la pared.'],
    ],
    consulta: 'Consulta antes si llevas tiempo durmiendo mal casi todas las noches o te cuesta mucho soltar el móvil aunque quieras: el insomnio y el uso compulsivo del móvil tienen tratamiento.',
    escuchar: [ESCUCHA_SUENO],
    fuentes: [
      ['Edinger y cols., J Clin Sleep Med 2021', 'La cama solo para dormir, parte del tratamiento del insomnio sin fármacos (guía de la AASM)', '10.5664/jcsm.8986'],
      ['Gradisar y cols., J Clin Sleep Med 2013', 'Los aparatos interactivos en la hora antes de dormir van con más dificultad para dormirse; la tele, no (encuesta, 1.508 personas)', '10.5664/jcsm.3272'],
      ['Exelmans y Van den Bulck, Soc Sci Med 2016', 'El móvil en la cama con la luz apagada va con peor sueño y más cansancio (844 adultos)', '10.1016/j.socscimed.2015.11.037'],
      ['He y cols., PLoS One 2020', 'Sin móvil la media hora antes de dormir: se durmieron antes y durmieron más (ensayo, 38 jóvenes)', '10.1371/journal.pone.0228756'],
      ['Chang y cols., PNAS 2015', 'Leer en una tableta antes de dormir retrasa el sueño, frente a un libro de papel', '10.1073/pnas.1418490112'],
      ['Tang y cols., J Behav Ther Exp Psychiatry 2007', 'Mirar el reloj mientras intentas dormirte da más preocupación y cuesta más dormirse', '10.1016/j.jbtep.2005.07.004'],
    ],
  },
  {
    id: 'jet-lag', seccion: 'sueno', titulo: 'Viajes sin jet lag', img: 'protocolo-viaje',
    corto: 'Mueve tu reloj antes y vive con la hora de allí',
    frase: 'Si vas a cruzar varios husos horarios, empieza a mover tu reloj unos días antes y, al llegar, vive con el horario de allí: la luz a la hora que toca, y las comidas, el sueño y el entreno a la hora local.',
    sello: 'prometedora', selloPor: 'Mover el reloj antes de viajar y la melatonina para viajes largos al este tienen ensayos detrás; el resto son recomendaciones de expertos.',
    recordatorio: { pregunta: '¿A qué hora te levantas?', defecto: '07:00', minutos: 0, nota: 'al levantarte: tu luz' },
    // Sus ilustraciones (de Pelayo, 2/12/2026): la cena con la hora de allí (paso 3), la pareja este y oeste (paso 4) y las
    // gafas de sol (en la de la luz temprano)
    apoyo: {
      pasos: { 2: 'protocolo-viaje-cena', 3: [['protocolo-viaje-este', 'Hacia el este · Luz por la mañana'], ['protocolo-viaje-oeste', 'Hacia el oeste · Luz por la tarde']] },
      preguntas: { 5: 'protocolo-viaje-gafas' },
    },
    pasos: [
      'Si el viaje es corto (dos o tres días) o el cambio es de una o dos horas, quédate en tu horario de casa.',
      'Tres días antes, empieza a moverte. Hacia el este (por ejemplo, a Asia): cada día, acuéstate y levántate entre media hora y una hora antes, y sal a la luz nada más levantarte. Hacia el oeste (a América): al revés, más tarde cada día y con luz al final de la tarde.',
      'Al llegar, vive con el horario de allí: come, duerme y entrena a las horas locales, aunque no tengas hambre ni sueño.',
      'La luz, a la hora que te toca. Hacia el este, busca luz por la mañana; si has saltado seis horas o más, los dos primeros días evita la luz muy temprano (gafas de sol) y busca la de media mañana. Hacia el oeste, luz por la tarde.',
      'Si entrenas, hacia el este mejor por la mañana o a primera hora de la tarde (hora local); hacia el oeste, a última hora de la tarde.',
    ],
    porque: 'Tu reloj interno se queda unos días en la hora de casa y se mueve poco a poco. Lo que más lo mueve es la luz, pero según la hora: por la mañana lo adelanta y por la noche lo retrasa. Por eso ir hacia el este, que obliga a adelantarlo, cuesta más que ir hacia el oeste. Si empiezas a moverte antes de salir y al llegar te pones la luz, las comidas y el entreno a favor, llegas con parte del camino hecho.',
    preguntas: [
      ['¿Hacia dónde es más difícil?', 'Hacia el este (por ejemplo, de España a Asia): hay que adelantar el reloj, y eso cuesta más que retrasarlo. Hacia el oeste (a América) suele ser más fácil.'],
      ['¿Y la melatonina?', 'Para viajes de cinco o más husos, sobre todo hacia el este, entre 0,5 y 5 mg a la hora de acostarte en el destino, los primeros días, reduce el jet lag. Tomada a mala hora (por la mañana) puede empeorarlo. Si tomas medicación, consúltalo antes.'],
      ['¿Duermo en el avión?', 'Si llegas por la mañana, intenta dormir en el vuelo; si llegas por la noche, mejor aguantar despierto y dormir al llegar.'],
      ['¿Y el café?', 'Úsalo para estar despierto durante el día de allí, respetando tu hora de cierre con el horario local.'],
      ['¿Siesta al llegar?', 'Si no puedes más, corta (unos 20 minutos) y no muy tarde: una siesta larga retrasa la adaptación.'],
      ['¿Por qué evitar la luz muy temprano al ir al este?', 'Los primeros días tu reloj sigue en la hora de casa: esa luz le llega en plena noche y lo retrasa en vez de adelantarlo. A partir del tercer día, luz por la mañana sin miedo.'],
      ['¿Y si voy a competir?', 'Si puedes, llega con días de margen (más cuantos más husos cruces) y empieza a moverte antes de salir.'],
      ['¿Y al volver?', 'Lo mismo, al revés: la vuelta va en la dirección contraria.'],
    ],
    consulta: 'Consulta antes si tomas medicación a horas fijas (insulina, anticoagulantes, anticonceptivos, antiepilépticos): con el cambio de hora hay que ajustarla. Y si quieres tomar melatonina y tomas otra medicación o tienes epilepsia.',
    escuchar: ESCUCHA_RELOJ,
    fuentes: [
      ['Burgess y cols., J Biol Rhythms 2003', 'Adelantar el horario una hora al día durante 3 días, con luz al despertar, adelantó el reloj unas 2 horas (28 personas)', '10.1177/0748730403253585'],
      ['Eastman y Burgess, Sleep Med Clin 2009', 'Cómo viajar sin jet lag: moverse antes de salir', '10.1016/j.jsmc.2009.02.006'],
      ['Herxheimer y Petrie, Cochrane 2002', 'Melatonina a la hora de acostarse en el destino: menos jet lag con 5 o más husos (revisión Cochrane)', '10.1002/14651858.CD001520'],
      ['Khalsa y cols., J Physiol 2003', 'La luz fuerte adelanta o retrasa el reloj según la hora', '10.1113/jphysiol.2003.040477'],
      ['Youngstedt y cols., J Physiol 2019', 'El ejercicio a las 7:00 o entre las 13 y las 16 h adelanta el reloj; de 19 a 22 h lo retrasa (99 personas)', '10.1113/JP276943'],
      ['Waterhouse y cols., Lancet 2007', 'Jet lag: cómo afrontarlo (revisión)', '10.1016/S0140-6736(07)60529-7'],
      ['Sack, N Engl J Med 2010', 'El jet lag en la consulta (revisión clínica)', '10.1056/NEJMcp0909838'],
    ],
  },
  // (8/12/2026) El primero de Movimiento y entrenamiento (protocolo 13; aprobado por Pelayo: «Te doy visto bueno»). Las
  // metas de pasos, las de la web (Paluch 2022); subir y bajar los talones sentado, solo como pregunta (un laboratorio)
  {
    id: 'caminar', seccion: 'movimiento', titulo: 'Caminar cada día', img: 'protocolo-caminar',
    corto: 'Diez minutos de paseo tras comer',
    frase: 'Cuenta tus pasos y suma paseos cortos a tu día: después de comer, entre ratos sentado y yendo a donde ya ibas. A paso vivo, además, cuenta como cardio.',
    sello: 'solida', selloPor: 'Que más pasos al día se asocian con vivir más, y que caminar tras comer baja la subida del azúcar, está muy estudiado.',
    recordatorio: { pregunta: '¿A qué hora comes?', defecto: '14:30', minutos: 30, nota: 'tras comer: tu paseo' },
    // Sus ilustraciones (propuesta del 8/12/2026): la mesa tras comer (paso 2), la silla vacía (paso 3), las escaleras
    // (paso 4), la pareja de huellas (paso 5) y los talones bajo la mesa (en la de reuniones y vuelos)
    apoyo: {
      pasos: { 1: 'protocolo-caminar-comida', 2: 'protocolo-caminar-sentado', 3: 'protocolo-caminar-escaleras',
        4: [['protocolo-caminar-tranquilo', 'Paseo tranquilo · Suma salud'], ['protocolo-caminar-vivo', 'Paso vivo · Cuenta como cardio']] },
      preguntas: { 5: 'protocolo-caminar-talones' },
    },
    pasos: [
      'Mira cuántos pasos das ahora y sube poco a poco. Una buena meta: entre 8.000 y 10.000 al día si tienes menos de 60 años, y entre 6.000 y 8.000 si tienes 60 o más.',
      'Después de la comida principal, camina 10-15 minutos. Mejor si sales en la primera media hora.',
      'Si pasas mucho rato sentado, levántate cada 30-60 minutos y camina unos minutos.',
      'Mete los pasos en lo que ya haces: las llamadas, andando; las escaleras en vez del ascensor; bájate una parada antes.',
      'Cuando puedas, a paso vivo: unos 100 pasos por minuto (puedes hablar, pero no cantar). Así también cuenta como cardio.',
    ],
    porque: 'Caminar es el movimiento que más se puede repetir sin cansarte ni lesionarte. Cuantos más pasos das, menos riesgo de enfermedad del corazón, de diabetes, de demencia y de morir antes de tiempo, hasta un punto en que el beneficio se aplana: por eso no hacen falta 10.000. Y después de comer, los músculos que trabajan usan parte del azúcar que llega a la sangre, así que la subida es menor.',
    preguntas: [
      ['¿Tengo que llegar a 10.000?', 'No. Esa cifra nació de la publicidad de un podómetro, no de un estudio. El beneficio sube hasta unos 8.000-10.000 si tienes menos de 60 años y 6.000-8.000 si tienes más, y luego se aplana.'],
      ['¿Y si no llego todos los días?', 'También cuenta: en un estudio, llegar a 8.000 solo uno o dos días a la semana ya se asoció con vivir más.'],
      ['¿Caminar sustituye al cardio o a la fuerza?', 'A la fuerza, no: no mantiene el músculo. Al cardio, a paso vivo sí cuenta como moderado. Los pasos tranquilos suman salud, pero no te ponen en forma: es necesario, pero no basta.'],
      ['¿En cinta o fuera?', 'Para los pasos, igual. Fuera, y mejor en un parque, tiene un extra: en un estudio, 90 minutos en la naturaleza bajaron las vueltas a los problemas más que en una calle con tráfico.'],
      ['¿Nadar o la bici cuentan?', 'No dan pasos, pero sí son cardio: apúntalos como cardio.'],
      ['¿Y en reuniones o vuelos largos?', 'Levántate cuando puedas. Si no puedes, sube y baja los talones sentado: un laboratorio ha visto que ayuda con el azúcar, pero no sustituye a caminar.'],
      ['¿Una mesa para trabajar de pie?', 'Estar de pie no es caminar. Alterna, y levántate a andar de verdad cada rato. Si tienes una mesa con cinta para andar, cuenta como pasos.'],
      ['¿Cuenta el paseo del perro o ir a comprar?', 'Sí: todo paso cuenta.'],
    ],
    consulta: 'Consulta antes si te duele la pierna al caminar y se te pasa al pararte (puede ser un problema de circulación), notas dolor en el pecho o te falta el aire más de lo normal al andar, o tienes una lesión reciente de pie, tobillo o rodilla, o una operación reciente.',
    escuchar: [
      ['Cuántos pasos necesitas de verdad (y por qué no son 10.000)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=ld7J5pJd8Aw', 'video'],
      ['4 cosas que hacer después de cada comida para bajar el azúcar', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=DY3y0rTOQqc', 'video'],
    ],
    fuentes: [
      ['Paluch y cols., Lancet Public Health 2022', 'En 15 estudios (47.471 adultos), el riesgo de morir baja hasta unos 6.000-8.000 pasos con 60 o más y 8.000-10.000 con menos; después, se aplana (metaanálisis)', '10.1016/S2468-2667(21)00302-9'],
      ['Ding y cols., Lancet Public Health 2025', '7.000 pasos frente a 2.000: un 47 % menos de mortalidad, un 38 % menos de demencia y un 22 % menos de síntomas depresivos (revisión de 57 estudios; la mortalidad sale de 14)', '10.1016/S2468-2667(25)00164-1'],
      ['Paluch y cols., JAMA Netw Open 2021', 'Con 7.000 pasos o más, entre un 50 y un 70 % menos de mortalidad en 11 años (2.110 adultos de 38-50 años)', '10.1001/jamanetworkopen.2021.24516'],
      ['Inoue y cols., JAMA Netw Open 2023', 'Llegar a 8.000 pasos uno o dos días por semana ya se asoció con menos mortalidad (3.101 adultos)', '10.1001/jamanetworkopen.2023.5174'],
      ['Del Pozo Cruz y cols., JAMA Neurol 2022', 'Unos 9.800 pasos al día, la mitad de riesgo de demencia; con 3.800, un 25 % menos (78.430 adultos)', '10.1001/jamaneurol.2022.2672'],
      ['Master y cols., Nat Med 2022', 'Unos 8.200 pasos al día, menos obesidad, apnea del sueño, reflujo y depresión (6.042 personas)', '10.1038/s41591-022-02012-w'],
      ['Buffey y cols., Sports Med 2022', 'Caminar un poco tras comer baja la glucosa más que estar sentado o de pie (metaanálisis)', '10.1007/s40279-022-01649-4'],
      ['Engeroff y cols., Sports Med 2023', 'El ejercicio después de comer baja la subida del azúcar (metaanálisis)', '10.1007/s40279-022-01808-7'],
      ['Duran y cols., Med Sci Sports Exerc 2023', '5 minutos andando cada 30 minutos fue la única de cinco pautas que bajó el azúcar, y de las que más bajó la tensión (11 personas)', 'pmid:36728338'],
      ['Hamilton y cols., iScience 2022', 'Subir y bajar los talones sentado bajó la subida del azúcar (un solo laboratorio, pocos voluntarios)', '10.1016/j.isci.2022.104869'],
      ['Tudor-Locke y cols., Br J Sports Med 2018', 'Unos 100 pasos por minuto es intensidad moderada en adultos', '10.1136/bjsports-2017-097628'],
      ['Bratman y cols., Proc Natl Acad Sci U S A 2015', '90 minutos en un parque bajaron las vueltas a los problemas frente a una calle con tráfico (38 personas)', '10.1073/pnas.1510459112'],
    ],
  },
  // (8/12/2026) Movimiento, 14 a 16 (propuesta aprobada por Pelayo: «en los textos y frases les doy el OK»). Los tres cuentan
  // por semanas (semanal: la meta de cada semana, de lunes a domingo), no por días seguidos. La fuerza la programa Pelayo a
  // quien lleva entrenamiento: el 14 es para quien lleva solo la nutrición (con entrenamiento, la ficha se lee pero no se
  // activa; logica/protocolos.js, soloSinEntreno)
  {
    id: 'fuerza', seccion: 'movimiento', titulo: 'Fuerza bien hecha', img: 'protocolo-fuerza', semanal: 2, soloSinEntreno: true,
    corto: 'Calienta, apunta y busca un poco más',
    frase: 'Tu programa dice qué ejercicios, cuántas series y cuántas repeticiones. Esto es cómo hacer cada sesión para que rinda: calentar, acercarte al fallo sin pasarte, descansar lo que toca y sumar un poco cada semana.',
    sello: 'solida', selloPor: 'Que entrenar fuerza cada semana da músculo, fuerza y salud, y que progresar poco a poco es lo que hace avanzar, está muy estudiado.',
    recordatorio: { pregunta: '¿A qué hora sueles entrenar?', defecto: '18:00', minutos: -30, nota: 'hoy entrenas: calienta y apunta', dias: [1, 3, 5] },
    // Sus ilustraciones: la rampa (paso 1), la recámara (paso 2), el descanso (paso 3), el disco de más (paso 4) y los topes
    // (en la de probar tu máximo)
    apoyo: {
      pasos: { 0: 'protocolo-fuerza-rampa', 1: 'protocolo-fuerza-recamara', 2: 'protocolo-fuerza-descanso', 3: 'protocolo-fuerza-progresar' },
      preguntas: { 3: 'protocolo-fuerza-topes' },
    },
    pasos: [
      'Calienta 5 minutos con algo suave (bici, remo o andar rápido) y haz 1-3 series de aproximación en el primer ejercicio, lejos del fallo. Si entrenas con la app, te las calcula: toca «Aproximación» en el ejercicio.',
      'En las series de trabajo, acércate al fallo: para cuando te queden 0-3 repeticiones con buena técnica. Llegar al fallo, solo de vez en cuando y en ejercicios seguros (máquinas o ejercicios de un solo músculo).',
      'Descansa 2-3 minutos entre series de los ejercicios grandes (sentadilla, peso muerto, press, remo) y 1-2 en los pequeños. Si entrenas con la app, el temporizador te avisa.',
      'Busca un poco más que la última vez: una repetición más o, cuando llegues al tope de tu horquilla con buena técnica, algo más de peso. Las dos valen.',
      'Apunta cada serie y escucha las señales: si dos semanas seguidas no avanzas o llegas sin ganas, díselo a tu coach (en Esencial, la app ya lo vigila y te propone la descarga). Se descarga cuando hay señales, nunca por calendario.',
    ],
    porque: 'El músculo crece y se hace más fuerte cuando le pides un poco más de lo que ya sabe hacer y luego le das tiempo para recuperarse. Lo que más cuenta es el trabajo de la semana, hecho cerca del fallo y con buena técnica, y que suba poco a poco. Pasarte del fallo no añade músculo y sí cansancio, y las agujetas no miden nada. Y la fuerza también es salud: de media hora a una hora a la semana ya se asocia con menos enfermedad del corazón, cáncer y diabetes.',
    preguntas: [
      ['¿Tengo que llegar al fallo?', 'No. Quedándote a 0-3 repeticiones ganas casi lo mismo y te cansas menos. Al fallo, de vez en cuando y en ejercicios seguros.'],
      ['¿Cuántos días por semana?', 'Los que diga tu programa; si entrenas por tu cuenta, dos o más. Con el mismo trabajo, entrenar un músculo una, dos o tres veces por semana da un resultado parecido; repartirlo ayuda a hacer más series bien hechas.'],
      ['¿Y si no tengo agujetas?', 'No pasa nada: no dicen si el entrenamiento ha servido. Lo que lo dice es que, semana a semana, muevas un poco más.'],
      ['¿Tengo que probar mi máximo?', 'No hace falta: se estima con tus series (la app lo hace con las que apuntas en ella). Si quieres probarlo, con buen calentamiento, buena técnica y topes de seguridad o alguien que vigile.'],
      ['¿Qué como antes y después?', 'Lo que te siente bien; si comes antes, deja una hora. Lo que más cuenta es la proteína del día, y la app ya te calcula la tuya (entre 1,6 y 2,2 g por kilo). Comer en las horas siguientes ayuda, pero no hay una ventana mágica.'],
      ['¿Necesito suplementos?', 'No. Si quieres uno, la creatina monohidrato (3-5 g al día, a cualquier hora) es el que más pruebas tiene. La cafeína, unos 3 mg por kilo una hora antes, ayuda a rendir, pero por la tarde te quita sueño (mira «Café con hora de cierre»).'],
      ['Me duele una articulación en un ejercicio: ¿sigo?', 'El ardor del músculo al final de la serie es normal; el dolor en la articulación, agudo o que va a más, no. Para ese ejercicio hoy y cámbialo por otro que no moleste (si entrenas con la app, «Cambiar» te da una alternativa). Y cuéntaselo a tu coach.'],
      ['¿Puedo hacer cardio y deporte?', 'Sí: el cardio no frena el músculo ni la fuerza. Si te importa saltar o esprintar, sepáralos 3 horas o más.'],
    ],
    consulta: 'Consulta antes si tienes la tensión alta sin controlar, una enfermedad del corazón, una operación o lesión reciente o un dolor de espalda que baja por la pierna, o si estás embarazada y no entrenabas antes.',
    escuchar: [
      ['Los ÚNICOS 4 ejercicios que necesitas para ganar músculo a los 40', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=V_F0dKynTys', 'video'],
      ['Por qué tu entrenamiento deja de funcionar después de los 30', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=huO7o8Dusd8', 'video'],
    ],
    fuentes: [
      ['Momma y cols., Br J Sports Med 2022', '30-60 minutos de fuerza a la semana se asociaron con un 10-20 % menos de mortalidad, enfermedad del corazón y cáncer (metaanálisis de 16 estudios de seguimiento)', '10.1136/bjsports-2021-105061'],
      ['Schoenfeld y cols., J Sports Sci 2019', 'Con el mismo trabajo semanal, entrenar un músculo una, dos o tres veces da un crecimiento parecido (metaanálisis)', '10.1080/02640414.2018.1555906'],
      ['Schoenfeld y cols., Sports Med 2016', 'Dos días por músculo, más crecimiento que uno (metaanálisis de 10 estudios; el de 2019, con 25, ya no ve diferencia con el mismo trabajo)', '10.1007/s40279-016-0543-8'],
      ['Refalo y cols., Sports Med 2023', 'Al fallo o cerca, músculo parecido (metaanálisis)', '10.1007/s40279-022-01784-y'],
      ['Refalo y cols., J Sports Sci 2024', 'Al fallo o con repeticiones en la recámara, el mismo músculo en entrenados', '10.1080/02640414.2024.2321021'],
      ['Robinson y cols., Sports Med 2024', 'Cuanto más cerca del fallo, algo más de músculo; la fuerza apenas cambia (metarregresiones)', '10.1007/s40279-024-02069-2'],
      ['Plotkin y cols., PeerJ 2022', 'Subir el peso o subir las repeticiones dio resultados parecidos en 8 semanas', '10.7717/peerj.14142'],
      ['Schoenfeld y cols., J Sports Sci 2017', 'Más series a la semana, más músculo (metaanálisis)', '10.1080/02640414.2016.1210197'],
      ['Pelland y cols., Sports Med 2026', 'Más series, algo más de músculo y fuerza, cada vez menos (metarregresiones)', 'pmid:41343037'],
      ['Schoenfeld y cols., J Strength Cond Res 2016', '3 minutos de descanso entre series frente a 1: más fuerza y más músculo en hombres entrenados', 'pmid:26605807'],
      ['Damas y cols., J Physiol 2016', 'El daño muscular de las primeras semanas no se relacionó con lo que creció el músculo', '10.1113/JP272472'],
      ['Morton y cols., Br J Sports Med 2018', 'Por encima de unos 1,6 g de proteína por kilo al día no se vio más músculo (metaanálisis de 49 estudios)', '10.1136/bjsports-2017-097608'],
      ['Kreider y cols., J Int Soc Sports Nutr 2017', 'La creatina monohidrato, el suplemento con más pruebas para la fuerza: 3-5 g al día (posicionamiento de la ISSN)', 'pmid:28615996'],
      ['Guest y cols., J Int Soc Sports Nutr 2021', 'Cafeína, 3-6 mg por kilo antes de entrenar (posicionamiento de la ISSN)', 'pmid:33388079'],
      ['Coleman y cols., PeerJ 2024', 'Una semana sin entrenar a mitad de bloque: el mismo músculo y algo menos de fuerza', '10.7717/peerj.16777'],
      ['Schumann y cols., Sports Med 2022', 'El cardio no frena el músculo ni la fuerza máxima; solo un poco la explosividad en la misma sesión (metaanálisis de 43 estudios)', '10.1007/s40279-021-01587-7'],
    ],
  },
  {
    id: 'cardio', seccion: 'movimiento', titulo: 'Cardio en tres tiempos', img: 'protocolo-cardio', semanal: 3,
    corto: 'Cardio: suave, media o intensa',
    frase: 'Tres sesiones a la semana: una larga y suave, una media y una corta e intensa. Juntas cumplen de sobra lo que recomienda la OMS y te ponen en forma, que es de lo que más se asocia con vivir más.',
    sello: 'solida', selloPor: 'Que estar en forma se asocia con vivir más, y que los intervalos la suben algo más que el ritmo suave, está muy estudiado.',
    recordatorio: { pregunta: '¿A qué hora sueles hacer cardio?', defecto: '19:00', minutos: 0, nota: 'tu cardio de hoy', dias: [2, 4, 6] },
    // Sus ilustraciones: las tres sesiones en tira, con cómo hablas en cada una (paso 5), los dos corredores que hablan (en la
    // de la intensidad sin pulsómetro) y el reloj (en la de 220 menos la edad)
    apoyo: {
      tira: { paso: 4, etiqueta: 'Cómo hablas en cada una', imagenes: [['protocolo-cardio-suave', 'Larga y suave', 'Frases enteras'], ['protocolo-cardio-medio', 'Media', 'Frases cortas'], ['protocolo-cardio-intenso', 'Intensa', 'Palabras sueltas']] },
      preguntas: { 1: 'protocolo-cardio-hablar', 2: 'protocolo-cardio-pulso' },
    },
    pasos: [
      'Larga y suave, 30-60 minutos: andar rápido, bici, remo, nadar o correr suave, a un ritmo en el que puedes hablar con frases enteras (esfuerzo 3-4 de 10). Si empiezas, con 15-20 minutos basta.',
      'Media, 20-30 minutos: después de 5 minutos suaves, un ritmo en el que solo te salen frases cortas (esfuerzo 5-6 de 10).',
      'Corta e intensa: después de 10 minutos suaves, 4 tandas de 4 minutos fuerte (solo te salen palabras sueltas, esfuerzo 8-9 de 10) con 3 minutos suaves entre medias. Otra opción: de 6 a 10 tandas de 30-60 segundos fuerte, con el mismo tiempo suave entre medias.',
      'Repártelas en la semana como te encaje. Si tu plan ya trae cardio, sigue tu plan: estas sesiones son para los días que no lo trae. La intensa, mejor lejos del día de piernas.',
      'Guíate por cómo hablas y cómo te sientes, no por el pulso de una fórmula. Si has dormido mal, haz la suave o la media.',
    ],
    porque: 'Lo suave suma minutos sin cansarte y te ayuda a recuperarte. Lo intenso obliga al corazón a bombear más sangre en cada latido, y es lo que más sube tu forma en menos tiempo. Juntos te ponen en forma, y estar en forma es de lo que más se asocia con vivir más: en estudios con cientos de miles de personas, los menos en forma tenían cuatro o cinco veces más riesgo de morir que los más en forma. Y no frena el músculo que ganas con la fuerza.',
    preguntas: [
      ['¿Y la «zona 2»?', 'Es la sesión suave: suma y ayuda a recuperarte, pero no es mágica. Si tienes poco tiempo, lo intenso hace más.'],
      ['¿Cómo sé la intensidad sin pulsómetro?', 'Por cómo hablas: frases enteras, suave; frases cortas, media; palabras sueltas, intensa. Coincide bien con lo que mide un laboratorio.'],
      ['¿Sirve 220 menos la edad?', 'Poco: falla unos 10 latidos o más en muchas personas. Si quieres una cifra, mejor 208 − 0,7 × edad, y aun así guíate por cómo hablas. Si tomas betabloqueantes u otros medicamentos que bajan el pulso, el pulso no vale: usa el esfuerzo.'],
      ['¿Y si solo puedo hacer una?', 'Si ya tienes base, la intensa es la que más rinde por minuto. Si empiezas o vuelves de un parón, la suave, y ve subiendo.'],
      ['¿El cardio me quita músculo?', 'No: con fuerza y cardio en la misma semana, el músculo y la fuerza máxima crecen igual. Si te importa saltar o esprintar, sepáralos 3 horas o más.'],
      ['¿Cuenta caminar?', 'A paso vivo, sí: es una sesión suave (mira «Caminar cada día»).'],
      ['¿Cuenta el pádel o el fútbol?', 'Sí: según cómo hables durante el partido, es la media o la intensa.'],
      ['¿Y si me salto una?', 'Muévela a otro día o haz la que te dé tiempo. Lo que cuenta es la semana.'],
    ],
    consulta: 'Consulta antes si notas dolor u opresión en el pecho, mareo o falta de aire desproporcionada al esforzarte; tienes una enfermedad del corazón, la tensión alta sin controlar o diabetes con complicaciones; o tomas medicación para el corazón o la tensión. Con una enfermedad del corazón, los intervalos fuertes, solo con el visto bueno de tu cardiólogo.',
    escuchar: [
      ['La mentira de «220 menos tu edad» explicada por un médico', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=ZyGOIeDkmpE', 'video'],
      ['Tu frecuencia cardíaca no es la que crees (y así lo arreglas)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=xt68XU-lxTQ', 'video'],
    ],
    fuentes: [
      ['Mandsager y cols., JAMA Netw Open 2018', 'En 122.007 adultos con prueba de esfuerzo, los menos en forma tuvieron unas 5 veces más mortalidad que los más en forma', '10.1001/jamanetworkopen.2018.3605'],
      ['Kokkinos y cols., J Am Coll Cardiol 2022', 'En 750.302 veteranos, los menos en forma, unas 4 veces más riesgo de morir que los más en forma', '10.1016/j.jacc.2022.05.031'],
      ['Helgerud y cols., Med Sci Sports Exerc 2007', '4 tandas de 4 minutos al 90-95 % de la frecuencia máxima subieron la capacidad aeróbica más que el mismo trabajo a ritmo suave o medio (40 personas)', '10.1249/mss.0b013e3180304570'],
      ['Milanović y cols., Sports Med 2015', 'Los intervalos suben la capacidad aeróbica algo más que el ritmo continuo (metaanálisis)', '10.1007/s40279-015-0365-0'],
      ['Weston y cols., Br J Sports Med 2014', 'En pacientes con enfermedades del corazón y del metabolismo, los intervalos subieron la forma casi el doble que el ritmo moderado (metaanálisis)', '10.1136/bjsports-2013-092576'],
      ['Storoschuk y cols., Sports Med 2025', 'La «zona 2» no es la mejor intensidad para mejorar la forma ni las mitocondrias en la población general (revisión)', '10.1007/s40279-025-02261-y'],
      ['Tanaka y cols., J Am Coll Cardiol 2001', 'El pulso máximo según la edad: 208 − 0,7 × edad, con su margen de error', '10.1016/s0735-1097(00)01054-8'],
      ['Gulati y cols., Circulation 2010', 'El pulso máximo en mujeres, con su margen de error', '10.1161/CIRCULATIONAHA.110.939249'],
      ['Persinger y cols., Med Sci Sports Exerc 2004', 'La prueba del habla coincide con el umbral que mide un laboratorio', 'pmid:15354048'],
      ['Schumann y cols., Sports Med 2022', 'El cardio no frena el músculo ni la fuerza máxima (metaanálisis de 43 estudios)', '10.1007/s40279-021-01587-7'],
      ['Rognmo y cols., Circulation 2012', 'En rehabilitación cardiaca con control, el riesgo de los intervalos fue bajo, aunque mayor que el del ritmo moderado', '10.1161/CIRCULATIONAHA.112.123117'],
    ],
  },
  {
    id: 'movilidad', seccion: 'movimiento', titulo: 'Diez minutos de movilidad', img: 'protocolo-movilidad', semanal: 2,
    corto: 'Cuatro movimientos, diez minutos',
    frase: 'Cuatro movimientos para la cadera, la espalda y los hombros, de dos a cuatro días por semana. Te dan más recorrido para moverte y para entrenar. No previenen lesiones: eso lo hace la fuerza.',
    sello: 'solida', selloPor: 'Que estirar unos minutos a la semana da más recorrido está muy estudiado; que prevenga lesiones, no.',
    recordatorio: { pregunta: '¿A qué hora te viene bien?', defecto: '20:00', minutos: 0, nota: 'tu movilidad', dias: [2, 5] },
    // Sus ilustraciones: los cuatro movimientos (pasos 1-4) y la esterilla junto al rack (paso 5)
    apoyo: {
      pasos: { 0: 'protocolo-movilidad-sentadilla', 1: 'protocolo-movilidad-cadera', 2: 'protocolo-movilidad-hombros', 3: 'protocolo-movilidad-bisagra', 4: 'protocolo-movilidad-tras-sesion' },
    },
    pasos: [
      'Sentadilla profunda con giro: agáchate con los pies algo más abiertos que los hombros y los codos por dentro de las rodillas. Lleva un brazo al techo girando el pecho, aguanta 3-5 segundos y cambia de lado. 5 por lado.',
      'Delante de la cadera: rodilla de atrás en el suelo y el otro pie delante. Aprieta el glúteo de la pierna de atrás y lleva la cadera hacia delante hasta notar el estiramiento delante del muslo. 30 segundos, 2 por lado.',
      'Hombros y pecho: sentado en el suelo, con las manos detrás y los dedos hacia fuera, sube la cadera y abre el pecho. 10 segundos, 3 veces. Si te molesta la muñeca, con las manos en un banco.',
      'Bisagra de cadera sostenida: de pie, con las rodillas un poco dobladas, lleva la cadera atrás con la espalda recta y los brazos estirados al frente, hasta notar la parte de atrás de los muslos. 20-30 segundos, 3 veces.',
      'Hazlo cuando te venga bien: al terminar tu sesión, en un descanso o por la noche. Con 2 días a la semana empiezas bien; con 4 o más, ganas más recorrido.',
    ],
    porque: 'Aguantar un estiramiento unos segundos hace que el músculo tolere más recorrido y, con las semanas, el rango de movimiento aumenta. Cuanto más tiempo a la semana, más se nota. La fuerza en todo el recorrido consigue algo parecido, así que tu plan ya suma; estos diez minutos van a las zonas que más se acortan de estar sentado: la cadera, la espalda alta y los hombros.',
    preguntas: [
      ['¿Estirar previene lesiones?', 'No: en los ensayos, estirar no las previno. Lo que sí las reduce es entrenar fuerza.'],
      ['¿Antes o después de entrenar?', 'Mejor después o en otro momento. Antes, un estiramiento corto (menos de un minuto por músculo) apenas resta, sobre todo si después calientas.'],
      ['¿Tiene que doler?', 'No. Una tensión que se aguanta, sí; dolor, no. Respira y suelta.'],
      ['Si ya entreno fuerza, ¿me hace falta?', 'La fuerza en todo el recorrido ya mejora tu flexibilidad tanto como estirar. Estos diez minutos son un extra para la cadera, la espalda y los hombros.'],
      ['¿Cuánto tarda en notarse?', 'Unas semanas, con 2-4 días por semana.'],
      ['¿El yoga o el pilates cuentan?', 'Sí: cuentan como movilidad.'],
      ['No llego a la sentadilla profunda', 'Agárrate a algo delante de ti o pon un libro bajo los talones, y baja hasta donde llegues.'],
      ['¿Y si se me olvida?', 'Hazlo al terminar tu sesión de fuerza: así va pegado a algo que ya haces.'],
    ],
    consulta: 'Consulta antes si tienes una prótesis de cadera o de rodilla, una operación reciente, osteoporosis con fracturas, o un dolor que baja por la pierna o por el brazo. Con prótesis de cadera, hay posturas (la sentadilla profunda, girar la pierna hacia dentro) que tu traumatólogo puede pedirte que evites.',
    escuchar: [
      ['La otra mitad de la receta que casi nadie entrena (desde el minuto 10:15, la flexibilidad)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=TsgOF1Vm0fY', 'video'],
    ],
    fuentes: [
      ['Garber y cols., Med Sci Sports Exerc 2011', 'Flexibilidad al menos 2-3 días por semana, 10-30 segundos por estiramiento y unos 60 segundos por ejercicio (posicionamiento del ACSM)', 'pmid:21694556'],
      ['Thomas y cols., Int J Sports Med 2018', 'Al menos 5 minutos a la semana por zona, y más días, dan más rango de movimiento (revisión de 23 estudios)', '10.1055/s-0044-101146'],
      ['Afonso y cols., Healthcare (Basel) 2021', 'La fuerza mejora el rango de movimiento igual que estirar (metaanálisis de 11 ensayos)', '10.3390/healthcare9040427'],
      ['Alizadeh y cols., Sports Med 2023', 'La fuerza mejora el rango de movimiento, sin diferencia con estirar (metaanálisis de 55 estudios)', '10.1007/s40279-022-01804-x'],
      ['Morton y cols., J Strength Cond Res 2011', 'La fuerza en todo el recorrido mejoró la flexibilidad como el estiramiento estático (ensayo de 5 semanas)', '10.1519/JSC.0b013e31821624aa'],
      ['Lauersen y cols., Br J Sports Med 2014', 'Estirar no previno lesiones; entrenar fuerza, sí (metaanálisis de ensayos)', '10.1136/bjsports-2013-092538'],
      ['Behm y cols., Appl Physiol Nutr Metab 2016', 'Menos de 60 segundos de estiramiento por músculo antes de entrenar apenas restan (revisión)', '10.1139/apnm-2015-0235'],
    ],
  },
  // ------------------------------------------------------------------------------------------------ Control del estrés
  // (8/12/2026; aprobado por Pelayo el 8/12, «Visto bueno a todo») El suspiro que calma (págs. 282-288 del libro): uno a tres
  // suspiros en el momento (no se marca nada) y cinco minutos al día (lo que se marca). Sin migración ni privacidad nueva
  {
    id: 'suspiro', seccion: 'estres', titulo: 'El suspiro que calma', img: 'protocolo-suspiro',
    corto: 'Dos inspiraciones y suelta largo',
    frase: 'Dos inspiraciones por la nariz y una espiración larga por la boca. De uno a tres, cuando notes que se te disparan.',
    sello: 'prometedora', selloPor: 'Que soltar el aire despacio calma tiene base y un ensayo de un mes detrás; el efecto de un solo suspiro en el momento no se ha medido en ensayos.',
    recordatorio: { pregunta: '¿Cuándo te viene bien tu rato de cinco minutos?', defecto: '19:00', minutos: 0, nota: 'tus cinco minutos de suspiros' },
    // Sus ilustraciones: la pareja (dos veces por la nariz, suelta largo por la boca) en el paso 1, el escenario antes de
    // hablar (paso 3), el reloj de arena de los cinco minutos (paso 4) y la caja junto a la onda (pregunta 2)
    apoyo: {
      pasos: { 0: [['protocolo-suspiro-dos', 'Dos veces · Por la nariz'], ['protocolo-suspiro-largo', 'Suelta largo · Por la boca']], 2: 'protocolo-suspiro-momento', 3: 'protocolo-suspiro-cinco' },
      preguntas: { 1: 'protocolo-suspiro-caja' },
    },
    pasos: [
      'Coge aire por la nariz hasta llenar los pulmones (que se hinche la tripa). Sin soltarlo, mete un poco más con otra inspiración corta, también por la nariz.',
      'Suelta el aire despacio por la boca, hasta vaciar. Que la espiración dure más que las dos inspiraciones juntas.',
      'Con uno suele bastar; si no, hasta tres. Antes de hablar en público o de una conversación difícil, en un atasco, si llegas tarde o cuando notes que vas a contestar de más.',
      'Si quieres ir más allá: cinco minutos al día, un suspiro tras otro. Es lo que se marca cada día.',
      'Sin prisa: si notas mareo u hormigueo, vas demasiado rápido. Respira normal un momento y sigue más despacio.',
    ],
    porque: 'Al coger aire, el corazón se acelera un poco; al soltarlo, frena. Una espiración larga inclina el balancín hacia la calma. La segunda inspiración abre los alvéolos que se habían quedado cerrados, para que la espiración siguiente sea larga y suelte el dióxido de carbono que sobra. Tu cuerpo ya lo hace solo: suspiras cada pocos minutos sin darte cuenta, y más cuando estás tenso.',
    preguntas: [
      ['¿Por qué no «respira hondo»?', 'Coger aire acelera; lo que frena es soltarlo despacio.'],
      ['¿Y la respiración en caja (cuatro tiempos iguales)?', 'También vale: en un ensayo de un mes mejoró el ánimo casi lo mismo que el suspiro. Si te va mejor la caja, úsala.'],
      ['¿Por la nariz o por la boca?', 'Coges por la nariz, que llena mejor, y sueltas por la boca, que deja vaciar despacio. Con la nariz tapada, por la boca también sirve.'],
      ['¿Lo puedo hacer delante de gente?', 'Sí: con la boca casi cerrada, nadie lo nota.'],
      ['¿Me sirve si tengo asma o EPOC?', 'Sin forzar, suele ir bien. Si te falta el aire de verdad, usa tu inhalador de rescate y no esperes.'],
      ['¿Y respirar en una bolsa de papel?', 'Ya no se aconseja: puede bajar el oxígeno, y si la falta de aire no es por nervios (corazón, pulmón) es peligroso.'],
      ['¿Sustituye a mi tratamiento?', 'No. Ayuda en el momento; si tomas medicación o vas a terapia, sigue con ellas.'],
      ['¿Y si tengo ataques de pánico?', 'Puede ayudarte a bajar en el momento, pero los ataques de pánico tienen tratamiento: coméntalo con tu médico.'],
    ],
    consulta: 'Consulta antes si notas falta de aire, dolor en el pecho o palpitaciones que no se van al calmarte (llama al 112), si te mareas a menudo al respirar así, o si el estrés o la ansiedad te duran semanas y te quitan el sueño.',
    fuentes: [
      ['Balban y cols., Cell Rep Med 2023', 'Cinco minutos al día durante un mes: el suspiro cíclico mejoró más el ánimo y bajó más las respiraciones por minuto que meditar (ensayo)', '10.1016/j.xcrm.2022.100895'],
      ['Vlemincx y cols., Biol Psychol 2013', 'El suspiro reajusta la respiración y alivia la tensión (revisión)', '10.1016/j.biopsycho.2012.12.001'],
      ['Laborde y cols., Neurosci Biobehav Rev 2022', 'Respirar despacio sube la variabilidad del pulso (metaanálisis, 223 estudios)', '10.1016/j.neubiorev.2022.104711'],
      ['Fincham y cols., Sci Rep 2023', 'Respiración guiada y estrés (metaanálisis de 12 ensayos, 785 personas)', '10.1038/s41598-022-27247-y'],
      ['Callaham, Ann Emerg Med 1989', 'Respirar en una bolsa de papel puede bajar el oxígeno', 'pmid:2499228'],
    ],
  },
  // (9/12/2026) Agua fría a propósito (págs. 289-305 del libro): como experimento (evidencia débil, como los suplementos para
  // dormir), con dos reglas sólidas, la seguridad y nunca justo después de la fuerza. Cuenta por semanas (meta: 3 días).
  // Sin migración ni privacidad nueva
  {
    id: 'frio', seccion: 'estres', titulo: 'Agua fría a propósito', img: 'protocolo-frio', semanal: 3,
    corto: 'Entre 30 segundos y 3 minutos',
    frase: 'Unos segundos de agua fría elegidos por ti: notas el golpe, dejas que pase y sigues con tu día. Es un experimento: hazlo seguro, nunca justo después de entrenar fuerza, y mira si te sirve.',
    sello: 'debil', selloPor: 'Que el agua fría te pone en alerta es seguro; que eso te ayude con el estrés del día a día tiene pocos ensayos y con resultados mezclados. Va como experimento.',
    recordatorio: { pregunta: '¿A qué hora te duchas?', defecto: '07:30', minutos: 0, nota: 'al final de tu ducha', dias: [1, 3, 5] },
    // Sus ilustraciones: la pareja (ducha y bañera) en el paso 2, el golpe que pasa (paso 3), la fuerza aparte (paso 4) y la
    // orilla segura (pregunta 1)
    apoyo: {
      pasos: { 1: [['protocolo-frio-ducha', 'Ducha · Al final, de 30 a 90 s'], ['protocolo-frio-bano', 'Bañera · Entra despacio']], 2: 'protocolo-frio-ola', 3: 'protocolo-frio-pesas' },
      preguntas: { 0: 'protocolo-frio-orilla' },
    },
    pasos: [
      'Empieza por la ducha: al final de tu ducha de siempre, pasa al agua fría de 30 a 90 segundos, con todo el cuerpo y la cabeza bajo el chorro.',
      'Fría de verdad, sin pasarte: que te haga encoger los hombros y acelerar la respiración, pero que no te queme ni te dé dolor de cabeza. Si usas bañera o barreño, entra despacio, agarrado al borde y con la cabeza fuera; las manos, lo último.',
      'Al principio jadearás y querrás salir: es el golpe de frío, y pasa pronto. No lo pelees ni fuerces la respiración; fíjate en cómo pasas de «quiero salir» a «puedo con esto». A las pocas sesiones cuesta menos.',
      'Nunca justo después de entrenar fuerza, porque frena lo que ganas de músculo: hazlo antes de la sesión o en días sin fuerza. Después del cardio no hay problema.',
      'Entre 30 segundos y 3 minutos, de 3 a 7 días por semana, y márcalo aquí. A las tres semanas, mira en «¿Me sirve?» si duermes o llevas el estrés mejor. Si no notas nada o lo odias, déjalo: no es obligatorio.',
    ],
    porque: 'El agua fría pone el cuerpo en alerta en un segundo: se acelera el pulso, jadeas y sube la noradrenalina. Elegirlo tú, saber cuánto va a durar y quedarte mientras pasa es practicar estar en alerta sin perder el control. Y el cuerpo aprende: tras unas pocas sesiones, el golpe es más pequeño. Lo que no se sabe bien es si eso te ayuda con el estrés del día a día: hay pocos ensayos y con resultados mezclados. Por eso va como experimento: pruébalo unas semanas y mira tus datos.',
    preguntas: [
      ['¿Es seguro?', 'Con cabeza, sí. Entra poco a poco y nunca te tires de golpe ni de cabeza: el golpe de frío te hace jadear y, si estás bajo el agua, tragarla. En río, mar o lago, nunca solo y en un sitio que conozcas. Si notas dolor en el pecho, palpitaciones o te falta el aire y no se pasa, sal y llama al 112.'],
      ['¿Y respirar rápido y fuerte antes de entrar?', 'Nunca, ni antes ni dentro del agua, y no aguantes la respiración bajo el agua: puedes desmayarte sin aviso y ahogarte.'],
      ['¿Por qué no después de entrenar fuerza?', 'En ensayos, 10-15 minutos de agua fría tras cada sesión hicieron ganar menos músculo y, en el resumen de ocho estudios, también menos fuerza. Lo hacían justo al acabar y no se sabe cuánto hay que esperar, así que mejor antes de entrenar o en días sin fuerza. Tras el cardio, no se vio que frene la resistencia.'],
      ['¿Acelera el metabolismo o sirve para adelgazar?', 'Con 30 segundos o unos minutos de frío, no hay pruebas. Hay estudios pequeños con nadadores de invierno, pero esto no es para adelgazar.'],
      ['¿Ducha o bañera?', 'La ducha es lo más fácil y la que tiene el ensayo más grande. Si prefieres bañera o barreño, los estudios usan agua de 7 a 15 °C: empieza por lo más templado.'],
      ['¿Y si odio el frío?', 'No pasa nada: no es obligatorio. Para calmarte tienes el suspiro, y para despejarte, la luz de la mañana o caminar, que tienen más pruebas.'],
      ['¿Y el cortisol?', 'No te preocupes: si sube, es poco y se va pronto. En un estudio de una hora en agua a 14 °C ni siquiera subió.'],
      ['¿Sirve para la ansiedad o la depresión?', 'Hay casos y estudios pequeños, pero no es un tratamiento. Si lo pasas mal, coméntalo con tu médico y no dejes tu medicación.'],
    ],
    consulta: 'Consulta antes si tienes una enfermedad del corazón (infarto, angina, insuficiencia cardíaca o arritmias), la tensión alta sin controlar, te has desmayado alguna vez sin motivo o tienes epilepsia; se te ponen los dedos blancos o morados con el frío, o te salen ronchas con él; o estás embarazada. Si estás resfriado o con fiebre, déjalo para cuando estés bien.',
    fuentes: [
      ['Buijze y cols., PLoS One 2016', 'Ducha fría de 30, 60 o 90 segundos durante un mes: un 29 % menos de bajas, pero no menos días enfermo (ensayo, 3.018 personas)', '10.1371/journal.pone.0161749'],
      ['Cain y cols., PLoS One 2025', 'Agua fría y bienestar: menos estrés a las 12 horas y en ningún otro momento; el ánimo no cambió (metaanálisis, 11 ensayos)', '10.1371/journal.pone.0317615'],
      ['Kopplin y Rosenthal, Curr Psychol 2022', 'El frío solo no bajó de forma clara el estrés percibido (ensayo, 86 personas)', '10.1007/s12144-022-03739-y'],
      ['Šrámek y cols., Eur J Appl Physiol 2000', 'En agua a 14 °C subieron el pulso y la noradrenalina; el cortisol, no', '10.1007/s004210050065'],
      ['Tipton y cols., J Physiol 1998', 'Tras seis baños de 3 minutos, el golpe de frío ya era menor', '10.1111/j.1469-7793.1998.621be.x'],
      ['Tipton y cols., Exp Physiol 2017', 'Agua fría: riesgos y beneficios (revisión)', '10.1113/EP086283'],
      ['Shattock y Tipton, J Physiol 2012', 'Meter la cabeza en agua fría aguantando la respiración puede dar arritmias', '10.1113/jphysiol.2012.229864'],
      ['Boyd y cols., MMWR 2015', 'Ahogamientos por respirar rápido y aguantar la respiración bajo el agua', 'pmid:25996093'],
      ['Roberts y cols., J Physiol 2015', 'Agua fría tras cada sesión de fuerza: menos músculo y menos fuerza en 12 semanas (ensayo)', '10.1113/JP270570'],
      ['Fyfe y cols., J Appl Physiol 2019', 'Agua fría tras la fuerza: menos crecimiento de la fibra, misma fuerza (ensayo)', '10.1152/japplphysiol.00127.2019'],
      ['Malta y cols., Sports Med 2021', 'El agua fría habitual frena lo que se gana de fuerza, no de resistencia (metaanálisis, 8 estudios)', '10.1007/s40279-020-01362-0'],
      ['Esperland y cols., Int J Circumpolar Health 2022', 'Efectos del agua fría voluntaria en la salud: estudios pequeños, sin conclusiones claras (revisión)', '10.1080/22423982.2022.2111789'],
    ],
  },
  // (9/12/2026; aprobado por Pelayo el 9/12, «Te doy el visto bueno para publicar todo») Meditar cinco minutos (págs. 310-313
  // del libro): cada día, al despertar o cuando te venga bien. Sin migración ni privacidad nueva
  {
    id: 'meditar', seccion: 'estres', titulo: 'Meditar cinco minutos', img: 'protocolo-meditar',
    corto: 'Respira y vuelve cada vez que te vayas',
    frase: 'Cinco minutos al día, sentado o en la cama al despertar, con la atención en la respiración. Te irás a otras cosas: darte cuenta y volver es el ejercicio.',
    sello: 'prometedora', selloPor: 'Que meditar con regularidad baja el estrés y la ansiedad está bien estudiado; con solo cinco minutos al día, menos.',
    recordatorio: { pregunta: '¿A qué hora te levantas?', defecto: '07:00', minutos: 0, nota: 'tus cinco minutos' },
    // Sus ilustraciones: la pareja (en la cama, sentado) en el paso 1, la línea que se va y vuelve (paso 3) y las macetas que
    // crecen (paso 5)
    apoyo: {
      pasos: { 0: [['protocolo-meditar-cama', 'En la cama · Al despertar'], ['protocolo-meditar-silla', 'Sentado · Si te duermes']], 2: 'protocolo-meditar-vuelve', 4: 'protocolo-meditar-semanas' },
    },
    pasos: [
      'Al despertar, o cuando te venga bien, siéntate o quédate tumbado si no te vas a volver a dormir. Pon cinco minutos.',
      'Respira por la nariz, despacio y sin forzar, y lleva la atención al aire que entra y sale.',
      'Tu cabeza se irá a otras cosas: al día, a lo pendiente. Es normal. Cuando te des cuenta, vuelve a la respiración sin enfadarte: cada vuelta cuenta, ese es el ejercicio.',
      'Si te entran ganas de dejarlo antes de tiempo, quédate hasta el final: aguantar esa inquietud también es parte del entrenamiento.',
      'Hazlo cada día y márcalo aquí. Si te apetece, alarga a 10-15 minutos, que es lo que usan los estudios; se nota sobre todo a partir de unas ocho semanas.',
    ],
    porque: 'Meditar es entrenar la atención: notas lo que pasa en tu cuerpo (el pulso que se acelera, la tensión) sin reaccionar enseguida, y eso te deja elegir qué hacer. En ensayos, practicar con regularidad bajó la ansiedad, el estrés y el ánimo bajo. En uno, 13 minutos al día durante ocho semanas mejoraron el ánimo, la atención y la memoria frente a escuchar un pódcast; a las cuatro semanas aún no se notaba. Por eso lo importante es la constancia, no hacerlo perfecto.',
    preguntas: [
      ['¿Tengo que dejar la mente en blanco?', 'No: nadie lo consigue. Se trata de darte cuenta de que te has ido y volver.'],
      ['¿Por qué al despertar?', 'Porque así no tienes que buscar el rato luego. Pero cualquier hora vale: lo que cuenta es hacerlo cada día.'],
      ['¿Y si me duermo?', 'Siéntate en la cama o en una silla, con la espalda recta.'],
      ['¿Cinco minutos sirven?', 'Son un buen comienzo: en un ensayo, unos 38 minutos a la semana, algo más de cinco al día, ya bajaron el estrés en ocho semanas. Si te van bien, alarga poco a poco.'],
      ['¿Es lo mismo que el suspiro o el descanso guiado?', 'No. El suspiro es para calmarte en el momento; el descanso guiado, para recargar tumbado; esto entrena la atención. Se pueden combinar.'],
      ['¿Y si me pone más nervioso?', 'A una minoría le pasa, sobre todo al principio. Prueba con los ojos abiertos, más corto o empieza con unos suspiros. Si no mejora, déjalo y coméntalo con tu médico o tu psicólogo.'],
      ['¿Con una aplicación o una grabación?', 'Sí, la que te guste, o con «Hazlo conmigo» de aquí.'],
      ['¿Sustituye a mi tratamiento?', 'No. Si tomas medicación o vas a terapia, sigue con ellas.'],
    ],
    consulta: 'Consulta antes si tienes un trastorno de ansiedad o depresión que te cuesta llevar, has vivido un trauma reciente o has tenido alguna vez episodios psicóticos: meditar puede remover cosas, y conviene hacerlo acompañado.',
    fuentes: [
      ['Basso y cols., Behav Brain Res 2019', '13 minutos al día de meditación guiada mejoraron el ánimo, la atención y la memoria a las 8 semanas, no a las 4, frente a escuchar un pódcast (ensayo)', '10.1016/j.bbr.2018.08.023'],
      ['Huberty y cols., JMIR Mhealth Uhealth 2019', 'Unos 38 minutos a la semana con una aplicación de meditación, durante 8 semanas, bajaron el estrés (ensayo, 88 universitarios)', '10.2196/14273'],
      ['Goyal y cols., JAMA Intern Med 2014', 'Meditación y estrés: menos ansiedad, depresión y dolor (metaanálisis, 47 ensayos)', '10.1001/jamainternmed.2013.13018'],
      ['Hoge y cols., JAMA Psychiatry 2023', 'Ocho semanas de atención plena igualaron al escitalopram en trastornos de ansiedad (ensayo, 276 personas)', '10.1001/jamapsychiatry.2022.3679'],
      ['Farias y cols., Acta Psychiatr Scand 2020', 'Efectos no deseados de la meditación, sobre todo ansiedad: alrededor del 4 % en ensayos (revisión de 83 estudios)', '10.1111/acps.13225'],
    ],
  },
  // ------------------------------------------------------------------------------------------------ Alimentación
  // (9/12/2026) Págs. 380-418 del libro (siete protocolos). Aprobados por Pelayo el 9/12 en el formulario («Sí, a todo»; los
  // fermentados, como experimento propio con sello débil; los tres extras; el omega-3, solo si no se come pescado). Regla de
  // fondo: con plan de comida, manda el plan (ninguno toca calorías ni macros). Doc «Protocolos FBE: el marco y el primero»,
  // sección «Alimentación: la entrada y seis protocolos (págs. 338-418)», y el 26 debajo.
  {
    id: 'comida-real', seccion: 'alimentacion', titulo: 'Comida de verdad, casi siempre', img: 'protocolo-comida-real',
    corto: 'Ingredientes, no productos',
    frase: 'Que la base de lo que comes sean alimentos de un ingrediente, cocinados a tu manera; lo envasado y listo para comer, de vez en cuando.',
    sello: 'prometedora', selloPor: 'Que lo ultraprocesado hace comer de más lo mostró un ensayo muy controlado; lo de la salud a largo plazo viene de muchos estudios de observación que coinciden.',
    recordatorio: { pregunta: '¿A qué hora comes?', defecto: '14:30', minutos: -60, nota: 'una hora antes de comer: piensa tu plato', comparte: ['caminar', 'oliva'] },
    // La pareja (un ingrediente, listo para comer) en el paso 1, la etiqueta (paso 4) y el capricho casero (paso 5)
    apoyo: {
      pasos: { 0: [['protocolo-comida-real-ingrediente', 'Un ingrediente'], ['protocolo-comida-real-envasado', 'Listo para comer']], 3: 'protocolo-comida-real-etiqueta', 4: 'protocolo-comida-real-capricho' },
    },
    pasos: [
      'Compra ingredientes, no productos: carne, pescado, huevos, legumbres, verdura, fruta, arroz, patata, avena, pan de panadería, yogur natural, frutos secos y aceite de oliva. La verdura congelada y las conservas sencillas también valen.',
      'Cocina sencillo: plancha, horno, guiso o crudo, con especias, ajo, limón y sal. Hacer de más y guardar en táper te salva del plato preparado.',
      'Lo listo para comer, de vez en cuando: bollería, galletas, snacks de bolsa, platos preparados, embutidos y refrescos. Lo que junta harina, grasa y azúcar es lo que más hace comer de más.',
      'Mira la etiqueta: si la lista es larga, lleva cosas que no tendrías en tu cocina o el azúcar sale entre los primeros, es ultraprocesado. Ojo con salsas, aliños, pan de molde y yogures de sabores.',
      'Un capricho cabe: «casi siempre» no es «siempre». Mejor casero, sin culpa, y en la siguiente comida vuelves a lo de siempre.',
    ],
    porque: 'Lo ultraprocesado está hecho para entrar solo: blando, sabroso y con poca fibra y poca proteína para las calorías que trae. En un ensayo muy controlado, las mismas personas comieron unas 500 kcal más al día con comida ultraprocesada que con comida sin procesar, aunque se les ofrecía lo mismo en azúcar, grasa, sal y fibra, y ganaron casi un kilo en dos semanas; con la otra, lo perdieron. Y muchos estudios de observación lo ligan a más problemas de corazón, diabetes tipo 2, ansiedad y peor sueño.',
    preguntas: [
      ['¿Qué cuenta como ultraprocesado?', 'Lo que se fabrica con ingredientes de industria (jarabes, aceites refinados, aditivos) y viene listo para comer o calentar: bollería, galletas, cereales azucarados, snacks, refrescos, embutidos, platos preparados. El arroz o la patata cocidos, la verdura congelada, la legumbre de bote, el atún en lata o el yogur natural no lo son.'],
      ['¿Comer así es más caro?', 'No tiene por qué: legumbres, huevos, arroz, patata, fruta de temporada y verdura congelada están entre lo más barato del súper.'],
      ['¿El pan cuenta?', 'El de panadería (harina, agua, sal y levadura), sí, y mejor integral. El de molde suele llevar azúcar y aceites: mira la etiqueta.'],
      ['¿Y la proteína en polvo o las barritas?', 'La proteína en polvo es procesada, pero útil si no llegas con la comida. Muchas barritas son golosinas con proteína: mira el azúcar.'],
      ['¿Refrescos light o edulcorantes?', 'Mejor agua. Si eliges entre el refresco con azúcar y el light, el light. La OMS no los recomienda para controlar el peso a la larga.'],
      ['¿Y si la comida sencilla me sabe sosa?', 'El paladar se acostumbra. Mientras, especias, hierbas, ajo, limón y vinagre.'],
      ['¿Y si como fuera?', 'Plancha, guiso, pescado o ensalada; el pan, aparte, y empieza por la verdura y la proteína. Una comida fuera no rompe nada.'],
      ['¿Y los antojos de dulce?', 'Que no falten proteína y fibra en tus comidas, ten fruta a mano y no guardes en casa lo que no quieres comer. Si te apetece algo dulce, que sea un capricho elegido, no un picoteo.'],
    ],
    consulta: 'Consulta antes si tienes o has tenido un trastorno de la conducta alimentaria: dividir la comida en «buena» y «mala» puede no ayudarte; hazlo con tu equipo.',
    fuentes: [
      ['Hall y cols., Cell Metab 2019', 'Con comida ultraprocesada se comieron unas 500 kcal más al día que con comida sin procesar que ofrecía las mismas calorías y nutrientes (ensayo, 20 personas)', '10.1016/j.cmet.2019.05.008'],
      ['Lane y cols., BMJ 2024', 'Ultraprocesados y salud: corazón, diabetes tipo 2, ansiedad, sueño (revisión de metaanálisis)', '10.1136/bmj-2023-077310'],
      ['Monteiro y cols., Public Health Nutr 2019', 'Qué son los ultraprocesados y cómo reconocerlos (los grupos NOVA)', '10.1017/S1368980018003762'],
      ['OMS 2015', 'Ingesta de azúcares en adultos y niños: los libres, menos del 10 % de las calorías y mejor del 5 % (guía)', 'https://www.who.int/publications/i/item/9789241549028'],
      ['OMS 2023', 'Uso de edulcorantes: no se recomiendan para controlar el peso (guía)', 'https://www.who.int/publications/i/item/9789240073616'],
      ['AESAN 2022', 'Recomendaciones dietéticas sostenibles y de actividad física para la población española (guía)', 'https://www.aesan.gob.es/AECOSAN/web/noticias_y_actualizaciones/noticias/2022/recomendaciones_dieteticas.htm'],
    ],
  },
  {
    id: 'agua', seccion: 'alimentacion', titulo: 'Agua repartida en el día', img: 'protocolo-agua', habito: 'agua',
    corto: 'Un vaso al levantarte y agua a mano',
    frase: 'Agua a mano desde que te levantas, la mayor parte antes de la cena; en el entreno, repón lo que sudas, y por la noche, poca.',
    sello: 'prometedora', selloPor: 'Que deshidratarte te resta en el entreno y en la cabeza está bien estudiado; que beber más de lo que pide la sed mejore algo en gente sana, mucho menos.',
    recordatorio: { pregunta: '¿A qué hora te levantas?', defecto: '07:00', minutos: 0, nota: 'al levantarte: tu vaso de agua' },
    // El vaso al levantarte (paso 1), la botella a la vista (paso 2), la noche (paso 3) y el entreno (paso 4)
    apoyo: {
      pasos: { 0: 'protocolo-agua-manana', 1: 'protocolo-agua-botella', 2: 'protocolo-agua-noche', 3: 'protocolo-agua-entreno' },
    },
    pasos: [
      'Un vaso grande de agua al levantarte, antes o junto al café.',
      'Agua a la vista: una botella en la mesa, en el coche y en la bolsa del gimnasio. Beber un poco cada rato es más fácil que acordarte.',
      'Unos 1,5-2 litros de bebida al día para empezar (agua, y también café, té, leche o caldo); más con calor o si te mueves mucho. Casi todo antes de la cena; en las dos horas antes de acostarte, poca.',
      'En el entreno, llega bebido y, si dura más de una hora o hace calor, bebe a sorbos durante. Pésate antes y después: no pierdas más del 2 % de tu peso. Si sudas mucho, una pizca de sal en el agua o una bebida con sales.',
      'Guíate por tu cuerpo: la sed, la orina más oscura de lo normal o el dolor de cabeza piden agua; con la orina amarilla clara vas bien. Beber muy por encima de la sed tampoco es bueno.',
    ],
    porque: 'El agua regula tu temperatura, lleva los nutrientes y mantiene el volumen de la sangre. Perdiendo solo un 1-2 % del peso en agua, en estudios con gente joven empeoraron el ánimo, la concentración y el cansancio, y apareció dolor de cabeza; por encima del 2 %, rindes menos en el entreno, sobre todo con calor. Y como de noche los riñones fabrican menos orina, beber pronto y poco al final del día ayuda a no levantarte al baño.',
    preguntas: [
      ['¿El café y el té cuentan?', 'Sí: en quien lo toma a diario, cuatro cafés hidrataron igual que cuatro vasos de agua. Lo que no hidrata es el alcohol.'],
      ['¿Hay que beber ocho vasos?', 'No hay estudio detrás de esa cifra. La referencia europea es de unos 2 litros de agua al día en mujeres y 2,5 en hombres, contando la que traen los alimentos; con calor y entreno, más.'],
      ['¿Cómo sé si bebo poco?', 'La sed y el color de la orina son buenas pistas: amarilla clara, bien; oscura, bebe. Algunas vitaminas y medicinas la tiñen. En el entreno, lo que mejor lo dice es pesarte antes y después.'],
      ['¿Y si me levanto a orinar por la noche?', 'Bebe más por la mañana y por la tarde, poco después de cenar y a sorbos. Una vez por noche es normal; si te pasa más a menudo, coméntalo con tu médico: puede ser la próstata, la vejiga, el azúcar, el corazón o alguna medicina.'],
      ['¿Bebidas isotónicas?', 'Solo hacen falta en sesiones de más de una hora o con mucho calor. Para el resto, agua.'],
      ['¿Y la sal?', 'Si sudas mucho en sesiones largas o con calor, una pizca de sal en el agua repone lo que pierdes. Fuera de eso, casi todos tomamos sal de más. Si tienes la tensión alta, consulta.'],
      ['¿Y la sauna?', 'Pésate antes y después y repón ese peso con agua.'],
      ['¿Ayuda con las piedras del riñón?', 'Sí: a quien ya ha tenido, se le aconseja beber repartido a lo largo del día hasta orinar unos 2 litros diarios.'],
    ],
    consulta: 'Consulta antes si tienes insuficiencia cardíaca, cirrosis o una enfermedad del riñón, te han dicho que limites los líquidos o la sal, tomas diuréticos o litio, o alguna vez has tenido el sodio bajo.',
    fuentes: [
      ['EFSA 2010', 'Valores de referencia del agua: unos 2 litros al día en mujeres y 2,5 en hombres, contando la de la comida (guía europea)', '10.2903/j.efsa.2010.1459'],
      ['Sawka y cols. (ACSM), Med Sci Sports Exerc 2007', 'Ejercicio y reposición de líquidos: no perder más del 2 % del peso (posicionamiento)', '10.1249/mss.0b013e31802ca597'],
      ['Ganio y cols., Br J Nutr 2011', 'Deshidratación leve (1,6 % del peso): peor atención, memoria y ánimo en hombres (ensayo)', '10.1017/S0007114511002005'],
      ['Armstrong y cols., J Nutr 2012', 'Deshidratación leve (1,4 % del peso): peor ánimo, concentración y dolor de cabeza en mujeres (ensayo)', '10.3945/jn.111.142000'],
      ['Killer y cols., PLoS One 2014', 'Cuatro cafés al día hidrataron como el agua en quien lo toma a diario (ensayo, 50 hombres)', '10.1371/journal.pone.0084154'],
      ['Armstrong y cols., Int J Sport Nutr 1994', 'El color de la orina orienta sobre la hidratación', '10.1123/ijsn.4.3.265'],
      ['Qaseem y cols. (ACP), Ann Intern Med 2014', 'Prevenir las piedras del riñón: beber hasta orinar 2 litros al día (guía)', '10.7326/M13-2908'],
      ['Hew-Butler y cols., Clin J Sport Med 2015', 'El sodio bajo por beber de más en el deporte (consenso)', '10.1097/JSM.0000000000000221'],
    ],
  },
  {
    id: 'proteina', seccion: 'alimentacion', titulo: 'Proteína en cada comida', img: 'protocolo-proteina', habito: 'proteina',
    corto: 'Tu ración en cada comida',
    frase: 'Una buena ración de proteína en cada comida principal, de la que llena sin cargar de calorías. Con tu ración en cuatro comidas, llegas a lo que necesitas.',
    sello: 'solida', selloPor: 'Que más proteína, junto a la fuerza, da más músculo y sacia más tiene metaanálisis y ensayos detrás; repartirla en varias comidas se ha probado menos.',
    recordatorio: { pregunta: '¿A qué hora desayunas?', defecto: '08:00', minutos: 0, nota: 'en el desayuno: tu proteína' },
    // La pareja (te llena, parece proteína) en el paso 2, el orden en el plato (paso 4) y el desayuno (pregunta 6)
    apoyo: {
      pasos: { 1: [['protocolo-proteina-llena', 'Te llena'], ['protocolo-proteina-parece', 'Parece proteína']], 3: 'protocolo-proteina-orden' },
      preguntas: { 5: 'protocolo-proteina-desayuno' },
    },
    pasos: [
      'Tu ración en cada comida principal: la que marca tu plan o, sin plan, unos 0,4 g por kilo de tu peso. La app te dice la tuya.',
      'Elige la que llena sin cargar: pollo, pavo, pescado, marisco, carne magra, huevos y claras, yogur griego natural o queso fresco batido. De lo vegetal, legumbres, tofu, tempeh y seitán, que traen más calorías por gramo de proteína.',
      'Ojo con lo que parece proteína y es sobre todo grasa: frutos secos, sus cremas, quesos curados y embutidos. Están bien, pero no son tu ración.',
      'Empieza por la verdura y la proteína, y deja el pan, el arroz o la pasta para el final: te llenas antes y te sube menos el azúcar.',
      '¿No llegas? Un batido de proteína en polvo, a la hora que te venga bien. Ayuda, pero que no sea tu única fuente.',
    ],
    porque: 'La proteína es la materia prima del músculo: junto al entrenamiento de fuerza, más proteína dio más músculo y más fuerza, hasta unos 1,6 g por kilo y día de media (con los años y al perder grasa, algo más). Repartida en varias comidas, tu músculo la usa durante todo el día, y lo que pasa de 30 g no se tira: con 100 g de una vez, siguió fabricando músculo más de 12 horas. Además, es lo que más sacia: con proteína en cada comida te quedas más lleno.',
    preguntas: [
      ['¿Cuánta al día?', 'Si llevas plan, la de tu plan. Sin plan, tu ración en cuatro comidas te lleva a unos 1,6 g por kilo, lo que más se ha visto que suma. Con 40 años o más, o si estás perdiendo grasa, algo más.'],
      ['¿Me daña el riñón?', 'En riñones sanos, no: en 28 ensayos, comer más proteína no empeoró el riñón. Si tienes una enfermedad del riñón, la cantidad la decide tu médico.'],
      ['Soy vegetariano o vegano, ¿llego?', 'Sí: legumbres, tofu, tempeh, seitán, soja texturizada, lácteos y huevos si los tomas, y proteína vegetal en polvo. Combina a lo largo del día y suma algo más.'],
      ['¿Tiene que ser justo después de entrenar?', 'No: cuenta el día. Con una comida con proteína en las horas siguientes vas servido.'],
      ['¿Y antes de dormir?', 'Si te viene bien, sí: en un ensayo, unos 30 g antes de dormir sumaron más músculo y fuerza en 12 semanas. Un yogur griego o un vaso de leche valen.'],
      ['¿Y si no desayuno?', 'No pasa nada: en los ensayos, desayunar no ayudó a adelgazar. Reparte tu proteína en las comidas que hagas, que sean tres o más.'],
      ['¿Los huevos suben el colesterol?', 'En la mayoría, hasta un huevo al día no se asoció a más problemas de corazón. Si tienes el colesterol alto o diabetes, háblalo con tu médico.'],
      ['¿Y si tanta proteína me sienta mal o me llena demasiado?', 'Elige proteína con poca grasa, repártela mejor y, si sigue, cambia parte por hidratos sin procesar (arroz, patata, fruta) sin pasarte de tus calorías.'],
    ],
    consulta: 'Consulta antes si tienes una enfermedad del riñón (la cantidad de proteína la decide tu médico) o has tenido un trastorno de la conducta alimentaria.',
    escuchar: [['Estás comiendo menos proteína de la que crees (nuevos estudios)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=mM7urfzBtO4', 'video']],
    fuentes: [
      ['Morton y cols., Br J Sports Med 2018', 'Con fuerza, más proteína dio más músculo hasta unos 1,6 g por kilo y día (metaanálisis de 49 ensayos)', '10.1136/bjsports-2017-097608'],
      ['Schoenfeld y Aragon, J Int Soc Sports Nutr 2018', 'Cuánta proteína por comida: unos 0,4 g por kilo en cuatro comidas (revisión)', '10.1186/s12970-018-0215-1'],
      ['Trommelen y cols., Cell Rep Med 2023', 'Con 100 g de una vez, el músculo siguió fabricando más de 12 horas (ensayo)', '10.1016/j.xcrm.2023.101324'],
      ['Leidy y cols., Am J Clin Nutr 2015', 'La proteína, el hambre y el peso (revisión)', '10.3945/ajcn.114.084038'],
      ['Devries y cols., J Nutr 2018', 'Más proteína no empeoró el riñón en gente sana (metaanálisis de 28 ensayos)', '10.1093/jn/nxy197'],
      ['Bauer y cols., J Am Med Dir Assoc 2013', 'La proteína en mayores: algo más (posicionamiento)', '10.1016/j.jamda.2013.05.021'],
      ['Shukla y cols., Diabetes Care 2015', 'Verdura y proteína antes que los hidratos: menos subida de azúcar (ensayo, 11 personas con diabetes tipo 2)', '10.2337/dc15-0429'],
      ['Snijders y cols., J Nutr 2015', 'Unos 30 g de proteína antes de dormir sumaron músculo y fuerza en 12 semanas (ensayo)', '10.3945/jn.114.208371'],
      ['Sievert y cols., BMJ 2019', 'Desayunar no ayudó a adelgazar (metaanálisis de ensayos)', '10.1136/bmj.l42'],
      ['Drouin-Chartier y cols., BMJ 2020', 'Hasta un huevo al día y el corazón (tres cohortes y metaanálisis)', '10.1136/bmj.m513'],
    ],
  },
  {
    id: 'verdura', seccion: 'alimentacion', titulo: 'Medio plato de verdura y fruta entera', img: 'protocolo-verdura', habito: 'verdura',
    corto: 'Verdura en comida y cena, fruta entera',
    frase: 'Media comida y media cena de verdura, y la fruta, entera: son tu fibra, tus vitaminas y lo que más llena por menos calorías.',
    sello: 'solida', selloPor: 'Que más fibra, fruta y verdura van con menos enfermedad del corazón, diabetes y cáncer de colon lo dicen grandes metaanálisis; los ensayos confirman menos peso, tensión y colesterol.',
    recordatorio: { pregunta: '¿A qué hora cenas?', defecto: '21:00', minutos: -60, nota: 'una hora antes de cenar: medio plato de verdura' },
    // El medio plato (paso 1), la pareja (fruta entera, zumo) en el paso 2 y las legumbres (paso 3)
    apoyo: {
      pasos: { 0: 'protocolo-verdura-medio', 1: [['protocolo-verdura-fruta', 'Fruta entera'], ['protocolo-verdura-zumo', 'Zumo']], 2: 'protocolo-verdura-legumbres' },
    },
    pasos: [
      'Medio plato de verdura en la comida y en la cena: cruda, a la plancha, al horno, en crema o en guiso. La congelada y la de bolsa valen igual.',
      'Fruta entera, dos o tres al día o más, de postre o entre horas. El zumo no cuenta como fruta.',
      'Legumbres cuatro veces a la semana o más: lentejas, garbanzos, alubias; las de bote, enjuagadas.',
      'Algo verde cada día (espinacas, acelgas, brócoli, lechuga) y colores variados (tomate, pimiento, zanahoria, remolacha).',
      'Si ahora comes poca fibra, sube poco a poco y bebe agua: los gases del principio se pasan.',
    ],
    porque: 'La fruta y la verdura traen vitaminas, minerales y fibra. La fibra llena (ocupa sitio y vacía el estómago más despacio), alimenta a las bacterias del intestino y frena la subida del azúcar. En los grandes estudios, quienes comen más fibra (25-29 g al día o más) tienen un 15-30 % menos de mortalidad, infartos, ictus, diabetes tipo 2 y cáncer de colon, y los ensayos confirman menos peso, tensión y colesterol.',
    preguntas: [
      ['¿Cuánta fibra?', 'Al menos 25 g al día, y 30 o más está mejor. Medio plato de verdura en comida y cena, dos o tres frutas, legumbres varias veces por semana y pan o cereales integrales te llevan ahí.'],
      ['¿La fruta engorda por el azúcar?', 'Entera, no: en más de 130.000 personas, quienes comían más fruta ganaban menos peso con los años. El problema es el azúcar añadido y el zumo, no la manzana.'],
      ['¿Zumos y batidos?', 'El zumo, aunque sea natural, no es fruta: sin fibra, el azúcar entra de golpe y se asocia a más diabetes. El batido con la fruta entera es mejor, pero masticar llena más.'],
      ['¿Me da gases?', 'Sube poco a poco, deja las legumbres en remojo, enjuaga las de bote y bebe. Si tienes colon irritable y te sientan mal, hay dietas para eso: háblalo con tu médico.'],
      ['¿Congelada, de bote o de bolsa?', 'Valen. La congelada conserva bien las vitaminas y te ahorra tiempo.'],
      ['¿Fruta de postre o antes?', 'Da igual. Si de postre te sienta pesada, tómala sola o entre horas.'],
      ['¿Tomo magnesio?', 'Con verdura de hoja, legumbres y frutos secos, casi nadie lo necesita. Si te cuesta dormir, está en «Suplementos para dormir, uno a uno». Con una enfermedad del riñón, nada sin tu médico.'],
      ['¿Y los fermentados, como el yogur, el kéfir, el chucrut o el kimchi?', 'Tienen su propio protocolo, como experimento: «Un fermentado al día». Hay menos pruebas que para la fibra.'],
    ],
    consulta: 'Consulta antes si tomas anticoagulantes como el acenocumarol (Sintrom) o la warfarina: no dejes la verdura verde, pero cómela en cantidad parecida cada día y avisa si cambias mucho lo que comes. También si tienes una enfermedad del riñón con el potasio limitado, una enfermedad inflamatoria del intestino en brote o te han dicho que limites la fibra.',
    fuentes: [
      ['Reynolds y cols., Lancet 2019', 'Con 25-29 g de fibra al día, un 15-30 % menos de mortalidad, infartos, diabetes tipo 2 y cáncer de colon (metaanálisis)', '10.1016/S0140-6736(18)31809-9'],
      ['Aune y cols., Int J Epidemiol 2017', 'Fruta, verdura y mortalidad: beneficio hasta unos 800 g al día (metaanálisis de 95 estudios)', '10.1093/ije/dyw319'],
      ['EFSA 2010', 'Valores de referencia de hidratos y fibra: 25 g de fibra al día (guía europea)', '10.2903/j.efsa.2010.1462'],
      ['AESAN 2022', 'Recomendaciones dietéticas sostenibles: verdura, fruta y legumbres (guía)', 'https://www.aesan.gob.es/AECOSAN/web/noticias_y_actualizaciones/noticias/2022/recomendaciones_dieteticas.htm'],
      ['Bertoia y cols., PLoS Med 2015', 'Más fruta, menos kilos con los años (133.468 personas)', '10.1371/journal.pmed.1001878'],
      ['Muraki y cols., BMJ 2013', 'Fruta entera, menos diabetes tipo 2; el zumo, más (tres cohortes)', '10.1136/bmj.f5001'],
      ['Imamura y cols., BMJ 2015', 'Bebidas azucaradas, zumos y diabetes tipo 2 (metaanálisis)', '10.1136/bmj.h3576'],
    ],
  },
  {
    id: 'oliva', seccion: 'alimentacion', titulo: 'Aceite de oliva y grasas buenas', img: 'protocolo-oliva',
    corto: 'Oliva para cocinar y aliñar',
    frase: 'Aceite de oliva virgen extra para cocinar y aliñar, y frutos secos y aguacate a menudo; lo frito, la bollería y los embutidos, de vez en cuando.',
    sello: 'solida', selloPor: 'Un gran ensayo en España y una revisión de ensayos: con aceite de oliva y menos grasa saturada, menos problemas de corazón.',
    recordatorio: { pregunta: '¿A qué hora comes?', defecto: '14:30', minutos: -30, nota: 'media hora antes de comer: aceite de oliva', comparte: ['caminar', 'comida-real'] },
    // Los frutos secos (paso 2), la etiqueta (paso 4) y la pareja (plancha, fritura) en el paso 5
    apoyo: {
      pasos: { 1: 'protocolo-oliva-frutos', 3: 'protocolo-oliva-etiqueta', 4: [['protocolo-oliva-plancha', 'Plancha'], ['protocolo-oliva-fritura', 'Fritura']] },
    },
    pasos: [
      'Aceite de oliva virgen extra como grasa de casa, para cocinar y para aliñar. Con cuchara, no a chorro: tiene muchas calorías (si llevas plan, cuenta en tus gramos de grasa).',
      'Un puñado de frutos secos naturales, sin sal ni azúcar, varios días a la semana, y aceitunas o aguacate cuando te apetezcan.',
      'Poca grasa saturada: mantequilla, nata, embutidos, carnes grasas y bollería, de vez en cuando, no a diario.',
      'Las grasas trans, fuera: si la etiqueta dice «parcialmente hidrogenado», vuelve a la estantería.',
      'Más plancha, horno, vapor o guiso que fritura. Si fríes, con aceite de oliva.',
    ],
    porque: 'El aceite de oliva y los frutos secos son grasa insaturada, la que cuida tus arterias. En un gran ensayo en España con 7.447 personas con riesgo alto, la dieta mediterránea con aceite de oliva virgen extra o con frutos secos tuvo un 30 % menos de infartos, ictus y muertes del corazón que una dieta baja en grasa. Y en ensayos de varios años, comer menos grasa saturada bajó un 21 % los problemas del corazón, más cuanto más se redujo.',
    preguntas: [
      ['¿La grasa engorda?', 'Engorda comer más calorías de las que gastas, vengan de donde vengan. La grasa tiene más calorías por gramo: por eso el aceite va con cuchara. Pero no la quites: tu cuerpo la necesita, también para tus hormonas.'],
      ['¿El aceite de girasol o los de semillas son malos?', 'No hay pruebas de que sean tóxicos: cambiar grasa saturada por ellos se asocia a menos infartos. Aun así, el de oliva virgen extra es el primero de la lista.'],
      ['¿Puedo freír con aceite de oliva?', 'Sí: el virgen extra aguanta bien la sartén.'],
      ['¿Y la mantequilla o el aceite de coco?', 'Los dos son sobre todo grasa saturada. El de coco sube el colesterol malo frente a otros aceites: no es «saludable». Poco y de vez en cuando.'],
      ['¿Cuántos frutos secos?', 'Un puñado, unos 30 g, es una ración. Son sanos, pero tienen muchas calorías: si te cuesta parar, sírvete la ración y guarda la bolsa.'],
      ['¿Y la dieta keto?', 'No hace falta: con las mismas calorías no quemó más grasa que una dieta normal, y cuesta mucho mantenerla. Para algunas enfermedades, como ciertas epilepsias, es un tratamiento médico.'],
      ['¿Más grasa los días de entreno?', 'No. Tras un entreno duro lo que repones son los hidratos (arroz, patata, fruta), no la grasa.'],
      ['¿Y si tengo el colesterol alto?', 'Esto te ayuda, pero no sustituye a tu médico: el tratamiento lo decide él con tu analítica.'],
    ],
    consulta: 'Consulta antes si tienes el colesterol muy alto o hipercolesterolemia familiar, has tenido una pancreatitis o problemas de vesícula (la cantidad de grasa la marca tu médico) o alergia a los frutos secos.',
    escuchar: [['Grasa visceral: cómo medirla en casa y eliminarla para siempre', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=lupvpmTEgWE', 'video']],
    fuentes: [
      ['Estruch y cols., N Engl J Med 2018', 'Dieta mediterránea con aceite de oliva o frutos secos: un 30 % menos de infartos, ictus y muertes del corazón (ensayo PREDIMED, 7.447 personas)', '10.1056/NEJMoa1800389'],
      ['Hooper y cols., Cochrane Database Syst Rev 2020', 'Comer menos grasa saturada: un 21 % menos de problemas del corazón (15 ensayos)', '10.1002/14651858.CD011737.pub2'],
      ['OMS 2023', 'Grasas saturadas y trans en adultos y niños (guía)', 'https://www.who.int/publications/i/item/9789240073630'],
      ['Unión Europea 2019', 'Reglamento 2019/649: como mucho 2 g de grasas trans industriales por cada 100 g de grasa', 'https://eur-lex.europa.eu/eli/reg/2019/649/oj'],
      ['Farvid y cols., Circulation 2014', 'Ácido linoleico (aceites de semillas) y corazón (metaanálisis)', '10.1161/CIRCULATIONAHA.114.010236'],
      ['Neelakantan y cols., Circulation 2020', 'El aceite de coco sube el colesterol LDL frente a otros aceites (metaanálisis de 16 ensayos)', '10.1161/CIRCULATIONAHA.119.043052'],
      ['Hall y cols., Am J Clin Nutr 2016', 'Dieta keto con las mismas calorías: no quemó más grasa (17 hombres, en sala metabólica)', '10.3945/ajcn.116.133561'],
    ],
  },
  {
    id: 'pescado', seccion: 'alimentacion', titulo: 'Pescado azul dos veces por semana', img: 'protocolo-pescado', semanal: 2,
    corto: 'Dos comidas de pescado azul a la semana',
    frase: 'Sardinas, caballa, boquerones, salmón o bonito dos veces por semana: el omega-3 que tu cuerpo apenas fabrica, desde la comida.',
    sello: 'solida', selloPor: 'Lo recomiendan las guías del corazón por muchos estudios que coinciden; las cápsulas, en cambio, apenas suman en gente sana.',
    recordatorio: { pregunta: '¿A qué hora piensas qué vas a comer?', defecto: '12:00', minutos: 0, nota: 'hoy toca pescado azul', dias: [2, 5] },
    // Las latas (paso 1), la pareja (poco mercurio, mucho mercurio) en el paso 2 y el congelador (paso 4)
    apoyo: {
      pasos: { 0: 'protocolo-pescado-latas', 1: [['protocolo-pescado-poco', 'Poco mercurio'], ['protocolo-pescado-mucho', 'Mucho mercurio']], 3: 'protocolo-pescado-congelar' },
    },
    pasos: [
      'Dos comidas a la semana con pescado azul: sardina, caballa, boquerón, jurel, salmón, arenque o bonito. En lata también vale.',
      'Los de poco mercurio, cuando quieras; pez espada (emperador), tiburón (cazón, marrajo), atún rojo y lucio, de vez en cuando. En el embarazo, si lo buscas, en la lactancia y en niños de menos de 10 años, esos cuatro, nunca.',
      'El pescado blanco y el marisco también suman: lo ideal son tres o cuatro raciones de pescado a la semana, alternando blanco y azul.',
      'Si lo vas a comer crudo, marinado o en vinagre, congélalo antes al menos 5 días (por el anisakis). Bien cocinado, no hace falta.',
      'Si no comes pescado, nueces, lino o chía dan un omega-3 que el cuerpo aprovecha poco. El suplemento (de pescado, o de algas si eres vegano) está en tu lista de suplementos: háblalo con tu coach o tu médico.',
    ],
    porque: 'El omega-3 del pescado (EPA y DHA) forma parte del corazón y del cerebro, y tu cuerpo apenas lo fabrica: tiene que venir de la comida. Una o dos comidas de pescado a la semana se asocian a menos insuficiencia cardíaca, infarto, ictus y muerte súbita, sobre todo cuando sustituyen a otras menos sanas. Las cápsulas dan un beneficio pequeño y suben algo el riesgo de fibrilación auricular, más cuanta más dosis: mejor el pescado.',
    preguntas: [
      ['¿Y el mercurio?', 'Para la mayoría, comer pescado variado compensa de sobra. Lo que se limita son cuatro: pez espada, tiburón, atún rojo y lucio (y nada en el embarazo, la lactancia ni en niños pequeños). Sardina, caballa, boquerón, salmón o jurel tienen poco.'],
      ['¿El de lata vale?', 'Sí: sardinas, caballa y atún en lata son baratos y cómodos. Mejor al natural o en aceite de oliva, y ojo con la sal si tienes la tensión alta.'],
      ['¿Tomo un suplemento de omega-3?', 'Si comes pescado azul dos veces por semana, no hace falta. Si no, el de tu lista de suplementos; no subas la dosis por tu cuenta y coméntalo si tomas anticoagulantes.'],
      ['¿Algas o kril?', 'El de algas es la opción vegana. El de kril, ojo si tienes alergia al marisco.'],
      ['¿El salmón de piscifactoría vale?', 'Sí, también tiene omega-3.'],
      ['¿Ayuda con la depresión?', 'Algunos ensayos ven una mejoría pequeña con EPA añadido al tratamiento, pero no lo sustituye. Si estás pasando una mala racha, habla con tu médico.'],
      ['¿Y el anisakis?', 'Si lo vas a comer crudo, marinado o en vinagre (boquerones, ceviche, sushi), congélalo en casa al menos 5 días o cómpralo ya congelado. Bien cocinado, no hace falta.'],
      ['¿Y si no me gusta el pescado?', 'Prueba en lata, en tortilla, en ensalada o en paté casero de sardinas. Si aun así no, nueces y lino a diario y el suplemento de tu lista.'],
    ],
    consulta: 'Consulta antes si tomas anticoagulantes o tienes fibrilación auricular (antes de cualquier suplemento de omega-3), tienes alergia al pescado o al marisco, o estás embarazada (por la lista del mercurio).',
    fuentes: [
      ['Rimm y cols. (AHA), Circulation 2018', 'Una o dos comidas de pescado a la semana: menos insuficiencia cardíaca, infarto, ictus y muerte súbita (aviso científico)', '10.1161/CIR.0000000000000574'],
      ['Hu y cols., J Am Heart Assoc 2019', 'Suplementos de omega-3 y corazón: un beneficio pequeño (metaanálisis de 13 ensayos)', '10.1161/JAHA.119.013543'],
      ['Gencer y cols., Circulation 2021', 'Suplementos de omega-3 y fibrilación auricular: más riesgo, sobre todo por encima de 1 g al día (metaanálisis)', '10.1161/CIRCULATIONAHA.121.055654'],
      ['Liao y cols., Transl Psychiatry 2019', 'Omega-3 y depresión: una mejoría pequeña con EPA (metaanálisis de 26 ensayos)', '10.1038/s41398-019-0515-5'],
      ['AESAN', 'Recomendaciones de consumo de pescado por el mercurio', 'https://www.aesan.gob.es/actualidad/campanyas-seguridad-alimentaria/pescado_mercurio'],
      ['AESAN', 'Anisakis: congelar en casa al menos 5 días lo que vaya crudo o en vinagre', 'https://www.aesan.gob.es/es/actualidad/campanyas-seguridad-alimentaria/anisakis'],
    ],
  },
  {
    id: 'fermentados', seccion: 'alimentacion', titulo: 'Un fermentado al día', img: 'protocolo-fermentados',
    corto: 'Yogur, kéfir o verdura fermentada',
    frase: 'Yogur natural, kéfir, chucrut o kimchi sin azúcar añadido: un experimento para tu intestino. Empieza poco a poco y mira si te sienta bien.',
    sello: 'debil', selloPor: 'Un ensayo pequeño vio más variedad de bacterias en el intestino y menos inflamación; de enfermedades, faltan pruebas. Va como experimento.',
    recordatorio: { pregunta: '¿A qué hora meriendas?', defecto: '17:30', minutos: 0, nota: 'tu fermentado' },
    // El yogur para empezar (paso 1), la pareja (de nevera, de estantería) en el paso 2 y el tarro casero (pregunta 6)
    apoyo: {
      pasos: { 0: 'protocolo-fermentados-yogur', 1: [['protocolo-fermentados-nevera', 'De nevera'], ['protocolo-fermentados-estanteria', 'De estantería']] },
      preguntas: { 5: 'protocolo-fermentados-casero' },
    },
    pasos: [
      'Empieza por uno al día: un yogur natural o un vaso de kéfir sin azúcar. Si te sienta bien, añade verdura fermentada (chucrut, kimchi o encurtidos de nevera) en alguna comida.',
      'Que sean de nevera y sin azúcar añadido: los que se venden a temperatura ambiente suelen estar pasteurizados y ya no llevan bacterias vivas.',
      'Ojo con la sal: el chucrut, el kimchi, el miso y los encurtidos llevan bastante. Si tienes la tensión alta, poco.',
      'La kombucha, de vez en cuando: lleva algo de alcohol y a menudo azúcar. En el embarazo o si no tomas alcohol, mejor no.',
      'A las 3-4 semanas, «¿Me sirve?»: si te sienta bien y te gusta, sigue; si te hincha o te sienta mal, déjalo. No es obligatorio.',
    ],
    porque: 'Los fermentados llevan bacterias vivas y sustancias que salen de la fermentación. En un ensayo de diez semanas con 36 personas, la mitad fue subiendo los fermentados hasta unas seis raciones al día: aumentó la variedad de bacterias de su intestino y bajaron los marcadores de inflamación en la sangre. La otra mitad, con más fibra, no subió esa variedad. Es un ensayo pequeño, mide marcadores, no enfermedades, y usó más cantidad que la de aquí: por eso va como experimento.',
    preguntas: [
      ['¿Cuáles valen?', 'Yogur natural, kéfir, chucrut, kimchi, encurtidos fermentados de nevera, miso y tempeh. Que sean de nevera y sin azúcar añadido.'],
      ['¿El yogur de sabores vale?', 'Lleva mucho azúcar: mejor natural, y le añades fruta.'],
      ['¿Y los encurtidos en vinagre o el vinagre?', 'No llevan bacterias vivas: los que valen son los fermentados en salmuera, de nevera.'],
      ['¿Y la cerveza, el vino o el pan de masa madre?', 'Se fermentan, pero no traen bacterias vivas (el pan se hornea) y el alcohol no suma. No cuentan.'],
      ['¿Me pueden sentar mal?', 'Al principio pueden dar gases o hinchazón: empieza por poco. A algunas personas les sientan mal siempre (picores, dolor de cabeza, la cara roja): entonces, déjalos.'],
      ['¿Puedo hacerlos en casa?', 'Sí, con cuidado: sigue una receta fiable al pie de la letra y con todo limpio, porque se pueden contaminar.'],
      ['¿Y los probióticos en cápsulas?', 'Son otra cosa: aquí hablamos de comida. Si te los ha mandado tu médico, sigue con ellos.'],
      ['¿Y en el embarazo?', 'El yogur y el kéfir hechos con leche pasteurizada, sí; la kombucha, mejor no, por el alcohol; y nada casero sin garantías.'],
    ],
    consulta: 'Consulta antes si tienes las defensas muy bajas (quimioterapia, trasplante o tratamientos que bajan las defensas), la tensión alta (por la sal) o tomas un antidepresivo de los llamados IMAO (la verdura fermentada lleva tiramina).',
    fuentes: [
      ['Wastyk y cols., Cell 2021', 'Diez semanas con fermentados: más variedad de bacterias del intestino y menos inflamación; con fibra, la variedad no subió (ensayo, 36 personas)', '10.1016/j.cell.2021.06.019'],
    ],
  },
  // (28.º y 29.º, 9/12/2026) Motivación y concentración (págs. 481-561 del libro). Del primer protocolo del libro (ponerte en
  // alerta y concentrarte) se queda lo bien probado: una sola tarea, el móvil lejos y sin avisos (Stothart 2015), moverte
  // antes (Chang 2012, Ludyga 2016: efecto pequeño) y ponerte a prueba al acabar (Dunlosky 2013). Fuera la nicotina, los
  // fármacos y suplementos para rendir, la respiración rápida con apnea y los aparatos de marca. El segundo (meta, obstáculo y
  // plan) va casi entero, con su plan «si pasa esto, haré esto» por escrito (Gollwitzer y Sheeran 2006; Stadler 2009 y
  // 2010), y sin cambiar el plan de entrenamiento. Propuesta en el Doc («Motivación y concentración»), aprobada por Pelayo el
  // 9/12 («Visto bueno a todo»)
  {
    id: 'concentracion', seccion: 'motivacion', titulo: 'Un bloque de concentración', img: 'protocolo-concentracion',
    corto: 'Una sola tarea, el móvil fuera y repaso de memoria',
    frase: 'Un rato para una sola tarea difícil, con el móvil en otro sitio y sin avisos. Si te mueves antes, llegas más despejado; al acabar, repasa de memoria lo que has hecho o aprendido.',
    sello: 'prometedora', selloPor: 'Que ponerte a prueba ayuda a recordar está muy probado; lo del móvil y lo de moverte antes, con estudios de efecto pequeño.',
    recordatorio: { pregunta: '¿A qué hora empiezas tu bloque?', defecto: '09:00', minutos: -10, nota: 'diez minutos antes, para prepararte' },
    // Sus ilustraciones (propuesta del 9/12/2026): la pareja (móvil a mano, móvil fuera) en el paso 2, moverte antes en el
    // paso 3 y ponerte a prueba en el paso 5. Si falta una, su sitio no sale
    apoyo: {
      pasos: { 1: [['protocolo-concentracion-movil-cerca', 'Móvil a mano'], ['protocolo-concentracion-movil-fuera', 'Móvil fuera']], 2: 'protocolo-concentracion-mover', 4: 'protocolo-concentracion-prueba' },
    },
    pasos: [
      'Elige una sola tarea difícil y dale un rato entero, de media hora o más si puedes. Mejor menos rato y entero que mucho y a medias.',
      'Deja el móvil en otro cuarto o en un cajón, en silencio, y quita los avisos del ordenador. Ten a mano agua y lo que vayas a necesitar.',
      'Si puedes, muévete antes: un paseo rápido, la bici o subir unas escaleras. Sin acabar agotado.',
      'Cuando te distraigas, date cuenta y vuelve, sin enfadarte. Si te equivocas o te atascas, insiste un poco: justo ahí es donde se aprende.',
      'Al acabar, cierra todo y ponte a prueba: escribe de memoria lo principal, explícalo en voz alta o hazte preguntas. Y vuelve a repasarlo otro día.',
    ],
    porque: 'Concentrarse en algo difícil cuesta a todo el mundo, y cada aviso del móvil te saca de la tarea aunque no lo mires. Moverte antes despeja un poco durante un rato. Y lo que más ayuda a recordar es sacar lo aprendido de memoria y repasarlo en días distintos, mucho más que releer o subrayar.',
    preguntas: [
      ['¿Cuánto tiene que durar?', 'Lo que aguantes concentrado de verdad. Empieza por poco y alarga a medida que te cueste menos. Al principio, distraerse mucho es lo normal.'],
      ['¿Y si me distraigo cada dos minutos?', 'Es lo normal al principio. El ejercicio es darte cuenta y volver: cada vez que vuelves, cuenta.'],
      ['¿Puedo poner música?', 'Para leer o estudiar, mejor en silencio. Si pones algo, sin letra y bajito. Para las tareas mecánicas, lo que te guste.'],
      ['¿Y si necesito el móvil para trabajar?', 'Quita todos los avisos menos los imprescindibles, déjalo boca abajo y lejos de la mano, y ábrelo solo para lo que lo necesitas.'],
      ['¿Vale para cualquier cosa?', 'Para todo lo que pide cabeza: estudiar, trabajar, aprender un idioma o un instrumento. También para la técnica de un ejercicio: una cosa cada vez.'],
      ['¿Qué ejercicio hago antes?', 'El que te sea fácil: caminar rápido, ir en bici o subir escaleras. Sin acabar agotado.'],
      ['¿Por qué ponerme a prueba y no releer?', 'Porque al sacar algo de memoria lo afianzas, y además ves qué no sabes. Releer da sensación de saber, pero se queda menos.'],
      ['¿Y si un día no puedo?', 'No pasa nada: un día suelto no rompe nada. Mañana, otro bloque.'],
    ],
    consulta: 'Consulta antes si te cuesta concentrarte casi siempre o cada vez más, si roncas fuerte o te levantas cansado aunque duermas tus horas, o si tomas medicación para el TDAH, la ansiedad o el sueño: no la cambies por tu cuenta.',
    escuchar: [['La mentira del «músculo que cura el cerebro»', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=KyIo6GbctGM', 'video']],
    fuentes: [
      ['Stothart y cols., J Exp Psychol Hum Percept Perform 2015', 'Los avisos del móvil distraen aunque no los mires (experimento)', '10.1037/xhp0000100'],
      ['Chang y cols., Brain Res 2012', 'Una sesión de ejercicio y la mente de después (metaanálisis de 79 estudios)', '10.1016/j.brainres.2012.02.068'],
      ['Ludyga y cols., Psychophysiology 2016', 'Ejercicio aeróbico moderado y concentración, por edades (metaanálisis de 40 estudios)', '10.1111/psyp.12736'],
      ['Dunlosky y cols., Psychol Sci Public Interest 2013', 'Diez técnicas de estudio, comparadas: ponerte a prueba y repartir el repaso, las mejores (revisión)', '10.1177/1529100612453266'],
      ['Metcalfe, Annu Rev Psychol 2017', 'Equivocarse al intentarlo, y corregirlo, ayuda a aprender (revisión)', '10.1146/annurev-psych-010416-044022'],
      ['Vasilev y cols., Perspect Psychol Sci 2018', 'Ruido, voces y música al leer (metaanálisis de 65 estudios)', '10.1177/1745691617747398'],
      ['Lally y cols., Eur J Soc Psychol 2010', 'Cuánto se tarda en coger un hábito: fallar un día suelto no cambió nada (96 personas)', '10.1002/ejsp.674'],
    ],
  },
  {
    id: 'meta-plan', seccion: 'motivacion', titulo: 'Meta, obstáculo y plan', img: 'protocolo-meta-plan', semanal: 1,
    corto: 'Lo que quieres, lo que te frena y tu plan, por escrito',
    frase: 'Cinco minutos para escribir lo que quieres conseguir, lo mejor de lograrlo, lo que de verdad te frena y qué harás cuando aparezca. Repásalo cada semana.',
    sello: 'solida', selloPor: 'Los planes «si pasa esto, haré esto» ayudan a cumplir en muchos estudios; con el ejercicio, el efecto es más pequeño, pero dura.',
    recordatorio: { pregunta: '¿A qué hora te viene bien repasarlo?', defecto: '09:00', minutos: 0, nota: 'repasa tu plan', dias: [1] },
    // Lo que te frena (paso 3), la pareja (si pasa esto, haré esto) en el paso 4 y la libreta (paso 5)
    apoyo: {
      pasos: { 2: 'protocolo-meta-obstaculo', 3: [['protocolo-meta-si', 'Si pasa esto'], ['protocolo-meta-entonces', 'Haré esto']], 4: 'protocolo-meta-libreta' },
    },
    pasos: [
      'Tu deseo: algo que quieras de verdad y que dependa de ti, en pocas palabras. Por ejemplo, «no saltarme ningún entrenamiento este mes».',
      'Lo mejor de conseguirlo: imagínalo un momento y escríbelo. ¿Cómo te sentirás? ¿Qué cambiará?',
      'Lo que te frena, dentro de ti: un hábito, una excusa, el cansancio, la pereza. Piensa cuál es de verdad y cuándo suele aparecer.',
      'Tu plan: «Si pasa esto, haré esto». Por ejemplo, «Si llego a casa sin ganas, me pongo la ropa y hago solo el calentamiento». Que sea concreto y fácil.',
      'Escríbelo, en esta ficha o en papel, y repásalo una vez por semana o cuando flojees. Si no te funciona, cambia el plan, no la meta. Tu plan de entrenamiento no cambia: esto es para cumplirlo.',
    ],
    porque: 'Soñar solo con el resultado sienta bien, pero puede quitarte empuje. Lo que ayuda es ponerlo frente a lo que te frena y decidir de antemano qué harás cuando aparezca: llegado el momento, no tienes que pensarlo. En dos ensayos con mujeres de 30 a 50 años, aprender esto duplicó el ejercicio de los cuatro meses siguientes y mantuvo más fruta y verdura dos años después.',
    preguntas: [
      ['¿Qué meta pongo?', 'Una que quieras de verdad y que dependa de ti: entrenar sin saltarte sesiones, dormir mejor, comer más verdura, estudiar algo. Mejor una que muchas.'],
      ['¿Pensar en lo que me frena no es ser negativo?', 'Es lo que hace que funcione: soñar solo con lo bueno puede dejarte sin empuje; verlo junto al obstáculo te prepara.'],
      ['¿Y si lo que me frena es de fuera, como el trabajo?', 'Busca lo que sí depende de ti ante eso. Por ejemplo, «Si salgo tarde, voy directo al gimnasio sin pasar por casa».'],
      ['¿Cuántos planes hago?', 'Uno o dos para empezar, para lo que más te pesa. Mejor pocos y que los recuerdes.'],
      ['¿Tengo que escribirlo?', 'Sí: por escrito es más concreto y lo puedes repasar. Lo que escribes en esta ficha se queda solo en tu móvil.'],
      ['¿Cada cuánto lo repaso?', 'Una vez por semana, y siempre que notes que flojeas. Si no te funciona, cambia el plan, no la meta.'],
      ['¿Sirve para cualquier meta?', 'Para casi todo lo que depende de ti: moverte más, comer mejor, estudiar. Se ha probado con ejercicio, comida y estudio.'],
      ['¿Y si no lo cumplo?', 'No pasa nada: un día suelto no rompe un hábito. Mira qué pasó, ajusta el plan y sigue.'],
    ],
    consulta: 'Si llevas semanas sin ganas de nada, muy desanimado o sin disfrutar de lo que te gustaba, habla con tu médico antes que con un plan: puede ser algo más que falta de motivación. Si alguna vez piensas en hacerte daño, llama al 024.',
    fuentes: [
      ['Gollwitzer y Sheeran, Adv Exp Soc Psychol 2006', 'Planes «si pasa esto, haré esto» y metas cumplidas (metaanálisis de 94 estudios)', '10.1016/S0065-2601(06)38002-1'],
      ['Bélanger-Gravel y cols., Health Psychol Rev 2013', 'Planes «si pasa esto, haré esto» y actividad física (metaanálisis de 26 estudios)', '10.1080/17437199.2011.560095'],
      ['Wang y cols., Front Psychol 2021', 'Meta, obstáculo y plan, y metas cumplidas (metaanálisis de 21 estudios)', '10.3389/fpsyg.2021.565202'],
      ['Cross y Sheffield, Health Psychol Rev 2019', 'Pensar en la meta frente a lo que te frena, y hábitos de salud (metaanálisis)', '10.1080/17437199.2019.1594332'],
      ['Stadler y cols., Am J Prev Med 2009', 'Meta, obstáculo y plan: el doble de ejercicio en los cuatro meses siguientes (ensayo, 256 mujeres)', '10.1016/j.amepre.2008.09.021'],
      ['Stadler y cols., Health Psychol 2010', 'Meta, obstáculo y plan: más fruta y verdura dos años después (ensayo, 255 mujeres)', '10.1037/a0018644'],
      ['Kappes y Oettingen, J Exp Soc Psychol 2011', 'Soñar solo con lo bueno quita energía (cuatro experimentos)', '10.1016/j.jesp.2011.02.003'],
      ['Lally y cols., Eur J Soc Psychol 2010', 'Cuánto se tarda en coger un hábito: fallar un día suelto no cambió nada (96 personas)', '10.1002/ejsp.674'],
    ],
  },
];

export const protocoloPorId = (id, lista = PROTOCOLOS) => lista.find((p) => p.id === id) || null;
export const protocolosDe = (seccion, lista = PROTOCOLOS) => lista.filter((p) => p.seccion === seccion);
// (9/12/2026) los de otra sección que también salen en esta (el descanso guiado, también en Control del estrés)
export const protocolosTambien = (seccion, lista = PROTOCOLOS) => lista.filter((p) => p.seccion !== seccion && (p.tambien || []).includes(seccion));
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
  // (8/12/2026) los días que puso la sesión de su plan (el cardio del plan cuenta solo): no se desmarcan a mano
  const plan = new Set(hs.filter((h) => h.plan && !hs.some((o) => o.fecha === h.fecha && !o.plan)).map((h) => h.fecha));
  const semana = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(hoy, i - 6); return { fecha: f, hecho: hechos.has(f), pausa: enPausa(fila, f), plan: plan.has(f) }; });
  const deHoy = hs.find((h) => h.fecha === hoy && !h.plan) || null;
  // (117) la pausa (la última), los días del recordatorio y la nota de hoy
  const pausa = fila?.pausa_desde && fila?.pausa_hasta ? { desde: fila.pausa_desde, hasta: fila.pausa_hasta } : null;
  return { activo: !!fila, aviso: fila?.aviso_hora || null, desde: fila?.desde || null, hoy: hechos.has(hoy), semana, hechos7: semana.filter((d) => d.hecho).length,
    pausa, enPausa: enPausa(fila, hoy), dias: Array.isArray(fila?.aviso_dias) && fila.aviso_dias.length && fila.aviso_dias.length < 7 ? [...fila.aviso_dias].sort() : null,
    notaHoy: hs.find((h) => h.fecha === hoy)?.nota || null,
    // (8/12/2026) los de Movimiento: esta semana frente a su meta; el día puesto por el plan; el tipo y los minutos de hoy (128)
    semanal: semanaProtocolo(datos, id, hoy), planHoy: plan.has(hoy), cardioHoy: deHoy?.tipo ? { tipo: deHoy.tipo, minutos: deHoy.minutos } : null };
}
// (8/12/2026) Los de Movimiento cuentan por semanas, de lunes a domingo: su meta de la semana (0 en los demás)
export const metaSemanal = (id, lista = PROTOCOLOS) => Number(protocoloPorId(id, lista)?.semanal) || 0;
export const esSemanal = (p) => Number(p?.semanal) > 0;
// Esta semana (de lunes a hoy): cuántos días lo ha hecho frente a su meta; null si no es de los de por semanas
export function semanaProtocolo(datos, id, hoy) {
  const meta = metaSemanal(id);
  if (!meta) return null;
  const lun = lunesDe(hoy);
  const n = new Set((datos?.hechos || []).filter((h) => h.protocolo === id && h.fecha >= lun && h.fecha <= hoy).map((h) => h.fecha)).size;
  return { meta, hechos: n, cumplida: n >= meta, falta: Math.max(0, meta - n), lunes: lun };
}
export const textoSemanaProtocolo = (s) => (s ? `${s.hechos} de ${s.meta} esta semana` : null);
// ¿Le queda por hacer hoy? Los de por semanas no, si ya ha cumplido la semana o hoy no es uno de sus días
export function listoHoy(st, p, hoy) {
  if (st?.hoy) return true;
  if (!esSemanal(p)) return false;
  if (st?.semanal?.cumplida) return true;
  return !!(st?.dias && !st.dias.includes(diaIso(hoy)));
}
// La racha en días, para la llama y la frase de ánimo (una semana cumplida vale por siete días)
export const rachaEnDias = (rd) => (rd?.semanas ? rd.n * 7 : rd?.n || 0);
export const textoRacha = (rd) => (rd?.semanas ? `Racha de ${rd.n} ${rd.n === 1 ? 'semana' : 'semanas'}` : `Racha de ${rd?.n || 0} días`);
// (128) Marcar un día con el tipo y los minutos del cardio (para que se vea al momento)
export function conCardio(datos, id, fecha, tipo, minutos) {
  const hechos = (datos?.hechos || []).filter((h) => !(h.protocolo === id && h.fecha === fecha && !h.plan));
  const antes = (datos?.hechos || []).find((h) => h.protocolo === id && h.fecha === fecha && !h.plan);
  return { ...datos, hechos: [...hechos, { ...(antes?.nota ? { nota: antes.nota } : {}), protocolo: id, fecha, ...(tipo ? { tipo, minutos } : {}) }] };
}
// (8/12/2026) «Hazlo conmigo» de la movilidad: los cuatro movimientos de sus pasos 1-4, cada uno en tandas con su tiempo (los
// segundos de sus pasos: 3-5 s en cada giro, 30 s por lado, 10 s y 20-30 s) y unos segundos para colocarte entre tandas
export const MOVILIDAD_GUIADA = [
  { paso: 0, titulo: 'Sentadilla profunda con giro', img: 'protocolo-movilidad-sentadilla', pista: 'Codos por dentro de las rodillas. Brazo al techo girando el pecho, 3-5 segundos en cada giro.', tandas: [['Gira hacia la izquierda', 25], ['Gira hacia la derecha', 25]] },
  { paso: 1, titulo: 'Delante de la cadera', img: 'protocolo-movilidad-cadera', pista: 'Rodilla de atrás en el suelo. Aprieta el glúteo de esa pierna y lleva la cadera hacia delante.', tandas: [['Pierna izquierda atrás', 30], ['Pierna derecha atrás', 30], ['Pierna izquierda atrás', 30], ['Pierna derecha atrás', 30]] },
  { paso: 2, titulo: 'Hombros y pecho', img: 'protocolo-movilidad-hombros', pista: 'Manos detrás, dedos hacia fuera. Sube la cadera y abre el pecho.', tandas: [['Primera', 10], ['Segunda', 10], ['Tercera', 10]] },
  { paso: 3, titulo: 'Bisagra de cadera sostenida', img: 'protocolo-movilidad-bisagra', pista: 'Rodillas un poco dobladas, espalda recta, cadera atrás y brazos estirados al frente.', tandas: [['Primera', 25], ['Segunda', 25], ['Tercera', 25]] },
];
export const PAUSA_GUIADA = 8;
// Todas las tandas en fila: [{ mov, i, texto, s }] y lo que dura en total (con las pausas entre tandas), en minutos
export function tandasGuiadas(lista = MOVILIDAD_GUIADA) { return lista.flatMap((m, mi) => m.tandas.map(([texto, s], i) => ({ mov: mi, i, texto, s }))); }
export const minutosGuiada = (lista = MOVILIDAD_GUIADA) => { const t = tandasGuiadas(lista); return Math.round((t.reduce((a, x) => a + x.s, 0) + PAUSA_GUIADA * (t.length - 1)) / 60); };
// (8/12/2026) «Hazlo conmigo» del suspiro: cada suspiro, en tres tiempos (coge aire, un poco más, suéltalo despacio), con la
// espiración más larga que las dos inspiraciones juntas. «Ahora»: tres suspiros (unos 30 s, no marca nada); «Cinco minutos»:
// un suspiro tras otro (lo que se marca)
export const FASES_SUSPIRO = [['inspira', 'Coge aire por la nariz', 2.5], ['mas', 'Un poco más, por la nariz', 1], ['suelta', 'Suéltalo despacio por la boca', 5.5]];
export const segundosSuspiro = () => FASES_SUSPIRO.reduce((a, f) => a + f[2], 0);
export const MODOS_SUSPIRO = { ahora: { titulo: 'Ahora: tres suspiros', boton: 'Calma en 30 s' }, cinco: { titulo: 'Cinco minutos', boton: 'Cinco minutos' } };
export const ciclosSuspiro = (modo) => (modo === 'cinco' ? Math.round(300 / segundosSuspiro()) : 3);
// (9/12/2026) «Hazlo conmigo» del agua fría: cuánto rato (como mucho 3 minutos, el tope del protocolo) y qué te dice según
// el segundo en el que vas: entrar despacio, dejar pasar el jadeo (el golpe de frío, el primer medio minuto), respirar
// tranquilo y los últimos segundos. Menos de 30 segundos no se marca (es lo mínimo del protocolo)
export const DURACIONES_FRIO = [[30, '30 s'], [60, '1 min'], [90, '90 s'], [120, '2 min'], [180, '3 min']];
export const MINIMO_FRIO = 30;
export function consejoFrio(seg, total) {
  if (seg >= total) return 'Ya está: sal y sécate';
  if (total > 20 && total - seg <= 10) return 'Últimos segundos';
  if (seg >= 30) return 'El golpe ya pasa: respira tranquilo';
  if (seg >= 5) return 'Deja que pase el jadeo: no lo pelees';
  return 'Entra despacio';
}
export const textoRatoFrio = (s) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`);
// Si ese día ya hay una sesión de fuerza hecha (lo lee datos/api-protocolos.js con el protocolo activado)
export const AVISO_FRIO_FUERZA = 'Hoy ya has entrenado fuerza: el frío, mejor otro día o antes de tu próxima sesión.';
// (9/12/2026) «Hazlo conmigo» de «Meditar cinco minutos»: 5 o 10 minutos, con tres avisos suaves por el camino (a un cuarto, a
// la mitad y a tres cuartos) y lo que dice al empezar y al acabar
export const DURACIONES_MEDITAR = [[300, '5 min'], [600, '10 min']];
export const AVISOS_MEDITAR = ['Si te has ido, vuelve a la respiración', 'Nota el aire que entra y sale', 'Cada vuelta cuenta: vuelve sin enfadarte'];
export function avisoMeditar(seg, total) {
  if (seg >= total) return 'Hecho. Abre los ojos despacio';
  const i = Math.floor((seg / total) * 4);
  return i < 1 ? 'Lleva la atención a la respiración' : AVISOS_MEDITAR[i - 1];
}
// (128) El cardio: los tres tipos de sesión, sus minutos de partida y cuántos cuenta en la semana base (la intensa, doble)
export const TIPOS_CARDIO = [['suave', 'Suave', 'Frases enteras', 40], ['media', 'Media', 'Frases cortas', 25], ['intensa', 'Intensa', 'Palabras sueltas', 30]];
// (117) ¿ese día estaba en pausa?
export function enPausa(fila, fecha) { return !!(fila?.pausa_desde && fila?.pausa_hasta && fecha >= fila.pausa_desde && fecha <= fila.pausa_hasta); }
// Los activos, con su protocolo del catálogo (los que ya no estén en él no salen)
export function activosDe(datos, lista = PROTOCOLOS) {
  return (datos?.protocolos || []).filter((p) => p.activo !== false).map((p) => ({ fila: p, protocolo: protocoloPorId(p.protocolo, lista) })).filter((x) => x.protocolo);
}
// El cambio al marcar o desmarcar hoy (para que se vea al momento)
export function conHecho(datos, id, fecha, hecho) {
  // (8/12/2026) lo que puso la sesión de su plan se queda (no se desmarca a mano)
  const hechos = (datos?.hechos || []).filter((h) => !(h.protocolo === id && h.fecha === fecha && !h.plan));
  return { ...datos, hechos: hecho ? [...hechos, { protocolo: id, fecha }] : hechos };
}

// ---------------------------------------------------------------- (mejoras, 2/12/2026) 20 de funcionamiento
// Todas con lo que ya devuelve protocolos_de (sus marcas de las 5 últimas semanas): sin migración

// (F1) Su racha: los días que lo ha hecho, hasta hoy si ya lo ha marcado; si no, hasta ayer (hoy aún puede).
// (35, 2/12/2026) Flexible: un día suelto que se le pase no la rompe (uno por semana, de lunes a domingo, y nunca dos
// seguidos): fallar una vez no frena un hábito (Lally 2010). (36) Los días en pausa no cuentan ni la rompen. No mira antes de
// activarlo
export function rachaDetalle(datos, id, hoy, { flexible = true } = {}) {
  // (8/12/2026) los de por semanas: las semanas seguidas que ha cumplido su meta (la de hoy, si ya la ha cumplido)
  const meta = metaSemanal(id);
  if (meta) return rachaSemanas(datos, id, hoy, meta);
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
// Las semanas seguidas con su meta cumplida (hasta hoy); una semana con pausa que no llegó no la rompe; no mira antes de activarlo
function rachaSemanas(datos, id, hoy, meta) {
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || null;
  const cuenta = (l) => Array.from({ length: 7 }, (_, i) => sumarDias(l, i)).filter((f) => f <= hoy && hechos.has(f)).length;
  const conPausa = (l) => Array.from({ length: 7 }, (_, i) => sumarDias(l, i)).some((f) => enPausa(fila, f));
  const lun = lunesDe(hoy);
  let n = cuenta(lun) >= meta ? 1 : 0;
  for (let k = 0, w = sumarDias(lun, -7); k < 120; k++, w = sumarDias(w, -7)) {
    if (fila?.desde && sumarDias(w, 6) < fila.desde) break;
    if (cuenta(w) >= meta) { n++; continue; }
    if (conPausa(w)) continue;
    break;
  }
  return { n, comodines: 0, semanas: true };
}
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
  // (8/12/2026) los de por semanas: cada semana cuenta hasta su meta (la de hoy, solo lo que ya lleva)
  const meta = metaSemanal(id);
  if (meta) {
    let h = 0, t = 0;
    for (const sem of filas) {
      if (sem.every((x) => x.futuro || x.antes || x.pausa)) continue;
      const c = Math.min(meta, sem.filter((x) => x.hecho).length);
      h += c; t += sem.some((x) => x.fecha === hoy) ? c : meta;
    }
    return { semanas: filas, hechos: h, posibles: t, semanal: meta };
  }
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
    if (st.semanal) return { hechos: t.hechos + Math.min(st.semanal.hechos, st.semanal.meta), posibles: t.posibles + st.semanal.meta };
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
  if (metaSemanal(id)) return null;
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
// (8/12/2026) Los de por semanas: 2 y 4 semanas seguidas con su meta, una semana cumplida y tres a la vez
export const LOGROS_SEMANALES = [['semanas-2', '2 semanas seguidas', 'llama'], ['semanas-4', '4 semanas seguidas', 'trofeo'], ['semana', 'Semana cumplida', 'estrella'], ['tres', 'Tres a la vez', 'escudo']];
export function logrosDe(datos, id, hoy) {
  const meta = metaSemanal(id);
  if (meta) {
    const m = mejorRacha(datos, id), tres = activosDe(datos).length >= MAX_ACTIVOS;
    const ok = { 'semanas-2': m >= 2, 'semanas-4': m >= 4, semana: m >= 1, tres };
    return LOGROS_SEMANALES.map(([k, t, i]) => ({ id: k, titulo: t, icono: i, hecho: !!ok[k] }));
  }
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
    // (8/12/2026) los de por semanas, hasta su meta
    if (p.semanal && t) { h = Math.min(h, p.semanal); t = Math.min(t, p.semanal); }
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
export const MOMENTOS = { manana: ['Por la mañana', 'amanecer'], tarde: ['Por la tarde', 'sol'], noche: ['Por la noche', 'luna'], comida: ['Después de comer', 'receta'],
  // (8/12/2026) los de Movimiento: antes de entrenar, tus días de cardio y después de entrenar (con el icono de su pieza)
  entreno: ['Antes de entrenar', 'rayo'], cardio: ['Tus días de cardio', 'intervalos'], tras: ['Después de entrenar', 'movilidad'],
  // (8/12/2026) el de Control del estrés: cuando lo necesites
  ahora: ['Cuando lo necesites', 'viento'],
  // (9/12/2026) los de Alimentación: en cada comida, a lo largo del día y dos días a la semana
  comidas: ['En cada comida', 'receta'], dia: ['A lo largo del día', 'agua'], semana: ['Dos días a la semana', 'calendario'],
  // (9/12/2026) el sol en la piel: de día, al sol
  sol: ['De día, al sol', 'sol'],
  // (9/12/2026) los de Motivación y concentración: cuando trabajas o estudias, y una vez a la semana
  trabajo: ['Cuando trabajas o estudias', 'enfoque'], unasemana: ['Una vez a la semana', 'calendario'] };
// (68) La evidencia en tres rayas
export const RAYAS = { solida: 3, prometedora: 2, debil: 1 };
// Los activados que llevan 5 días sin marcar (para Revisar): con al menos 5 días activado y sin pausa
export function sinMarcar(equipo, hoy, dias = 5, lista = PROTOCOLOS) {
  const out = [];
  for (const at of equipo || []) {
    for (const f of at.protocolos || []) {
      const p = protocoloPorId(f.protocolo, lista);
      // (8/12/2026) los de por semanas, con una semana y un día sin marcar
      const dd = esSemanal(p) ? Math.max(dias, 8) : dias;
      if (!p || !f.desde || f.desde > sumarDias(hoy, -dd)) continue;
      const ventana = Array.from({ length: dd }, (_, i) => sumarDias(hoy, -i));
      if (ventana.some((d) => enPausa(f, d))) continue;
      if (!(at.hechos || []).some((h) => h.protocolo === f.protocolo && ventana.includes(h.fecha))) out.push({ atleta: at, protocolo: p });
    }
  }
  return out;
}

// ---------------------------------------------------------------- (2/12/2026) datos nuevos para las 100 de belleza
// (73) el momento del día, (72) cuánto lleva (de sus propios pasos) y (111) su cifra destacada (de sus fuentes)
const EXTRA = {
  'luz-manana': { momento: 'manana', dura: '5-30 min', cifra: ['10 veces', 'Dentro de casa suele haber al menos diez veces menos luz que fuera.', 'Brown 2022'] },
  'sol-piel': { momento: 'sol', dura: 'Sin ponerte rojo', cifra: ['13 minutos', 'Lo equivalente a 13 minutos de sol de verano a mediodía, tres veces por semana, llevó a 9 de cada 10 personas de piel clara a un nivel suficiente de vitamina D (Reino Unido).', 'Rhodes 2010'] },
  'luz-tarde': { momento: 'tarde', dura: '10-15 min', cifra: ['60-70 %', 'Tras tres días casi a oscuras, la misma luz movió el reloj interno un 60-70 % más que tras tres días con luz normal de casa.', 'Chang 2011'] },
  'horario-sueno': { momento: 'noche', dura: '7 h o más de sueño', cifra: ['20-48 %', 'En 60.977 personas con pulsera de actividad, quienes dormían a horas más regulares tenían entre un 20 y un 48 % menos riesgo de morir en los años siguientes.', 'Windred 2024'] },
  'luz-baja': { momento: 'noche', dura: '2-3 h antes de dormir', cifra: ['99 de 100', 'La luz normal de casa antes de dormir retrasó la melatonina en 99 de cada 100 personas.', 'Gooley 2011'] },
  // (2/12/2026) los ocho que cierran Sueño (frases aprobadas en el Doc)
  fresco: { momento: 'noche', dura: '10 min de ducha', cifra: ['10 min', 'Una ducha o un baño calientes de solo 10 minutos, una o dos horas antes de acostarse, ya acortaron el tiempo en dormirse.', 'Haghayegh 2019'] },
  siesta: { momento: 'tarde', dura: '20 min', cifra: ['10-20 min', 'Tras dormir solo 5 horas, una siesta de 10 a 20 minutos despejó sin aturdir; la de 30 dejó aturdidos al despertar.', 'Brooks 2006'] },
  'descanso-guiado': { momento: 'tarde', dura: '10-20 min', cifra: ['18 ensayos', 'En 18 ensayos con 1.654 personas, la meditación mejoró la calidad del sueño frente a dedicar ese rato a otra cosa.', 'Rusch 2019'] },
  'suplementos-sueno': { momento: 'noche', dura: '2-4 semanas de prueba', cifra: ['7 min', 'En 19 ensayos con 1.683 personas, la melatonina adelantó unos 7 minutos el dormirse: menos de lo que suele prometer la caja.', 'Ferracioli-Oda 2013'] },
  'cafe-cierre': { momento: 'tarde', dura: '9 h de margen', cifra: ['45 min', 'Juntando 24 estudios, la cafeína restó unos 45 minutos de sueño y lo hizo más ligero.', 'Gardiner 2023'] },
  'alcohol-sueno': { momento: 'tarde', dura: 'Cuanto antes, mejor', cifra: ['24 puntos', 'En 4.098 trabajadores con pulsómetro, una cantidad moderada de alcohol (unas tres consumiciones) quitó 24 puntos al porcentaje de recuperación de las primeras horas de sueño; con poco, 9 puntos.', 'Pietilä 2018'] },
  'movil-fuera': { momento: 'noche', dura: '1 h sin pantallas', cifra: ['30 min', 'En un ensayo con 38 jóvenes, dejar el móvil solo media hora antes de dormir, durante cuatro semanas, adelantó el dormirse y alargó el sueño.', 'He 2020'] },
  'jet-lag': { momento: 'manana', dura: '3 días antes', cifra: ['2 h', 'Adelantar el horario una hora al día durante tres días, con tres horas y media de luz fuerte al despertar, movió el reloj unas 2 horas; con la luz de casa, poco más de media.', 'Burgess 2003'] },
  // (8/12/2026) el primero de Movimiento
  caminar: { momento: 'comida', dura: '10-15 minutos', cifra: ['7.000', 'Frente a 2.000 pasos al día, 7.000 se asociaron con un 47 % menos de mortalidad.', 'Ding 2025, 14 estudios'] },
  // (8/12/2026) fuerza, cardio y movilidad
  fuerza: { momento: 'entreno', dura: 'Tu sesión', cifra: ['30-60 min', 'De fuerza a la semana se asociaron con un 10-20 % menos de mortalidad.', 'Momma 2022, 16 estudios'] },
  cardio: { momento: 'cardio', dura: '20-60 minutos', cifra: ['4 veces', 'Los menos en forma tuvieron cuatro veces más riesgo de morir que los más en forma.', 'Kokkinos 2022, 750.302 personas'] },
  movilidad: { momento: 'tras', dura: '10 minutos', cifra: ['5 min', 'A la semana por zona: lo mínimo con lo que se vio más recorrido.', 'Thomas 2018, 23 estudios'] },
  suspiro: { momento: 'ahora', dura: '30 segundos (o 5 minutos al día)', cifra: ['5 min', 'Cinco minutos al día de suspiros durante un mes mejoraron el ánimo más que cinco minutos de meditación.', 'Balban 2023'] },
  // (9/12/2026) el segundo de Control del estrés
  meditar: { momento: 'manana', dura: '5 minutos (o 10)', cifra: ['8 semanas', 'Trece minutos al día de meditación mejoraron el ánimo, la atención y la memoria a las ocho semanas; a las cuatro, aún no.', 'Basso 2019'] },
  frio: { momento: 'manana', dura: '30 segundos a 3 minutos', cifra: ['29 %', 'Un mes de 30 a 90 segundos de agua fría al final de la ducha: un 29 % menos de bajas en el trabajo, aunque no menos días enfermo.', 'Buijze 2016'] },
  // (9/12/2026) los de Alimentación
  'comida-real': { momento: 'comidas', dura: 'Casi siempre', cifra: ['500 kcal', 'Con comida ultraprocesada se comieron unas 500 kcal más al día sin darse cuenta que con comida sin procesar que ofrecía las mismas calorías y nutrientes.', 'Hall 2019'] },
  agua: { momento: 'dia', dura: 'Unos 1,5-2 litros', cifra: ['1-2 %', 'Perder solo un 1-2 % del peso en agua ya empeoró el ánimo, la concentración y el cansancio.', 'Ganio 2011; Armstrong 2012'] },
  proteina: { momento: 'comidas', dura: 'Desde el desayuno', cifra: ['1,6 g/kg', 'Con entrenamiento de fuerza, más proteína dio más músculo hasta unos 1,6 g por kilo y día de media.', 'Morton 2018'] },
  verdura: { momento: 'comidas', dura: 'Medio plato', cifra: ['25-29 g', 'Con 25-29 g de fibra al día, un 15-30 % menos de mortalidad, infartos, diabetes tipo 2 y cáncer de colon.', 'Reynolds 2019'] },
  oliva: { momento: 'comidas', dura: 'Para cocinar y aliñar', cifra: ['30 %', 'Con dieta mediterránea y aceite de oliva virgen extra, un 30 % menos de infartos, ictus y muertes del corazón (7.447 personas en España).', 'Estruch 2018'] },
  pescado: { momento: 'semana', dura: 'En lata también vale', cifra: ['1-2', 'Una o dos comidas de pescado a la semana se asocian a menos infarto, ictus y muerte súbita.', 'Rimm 2018'] },
  fermentados: { momento: 'tarde', dura: 'Uno al día', cifra: ['10 semanas', 'Diez semanas comiendo fermentados a diario, hasta unas seis raciones, subieron la variedad de bacterias del intestino y bajaron los marcadores de inflamación (18 personas).', 'Wastyk 2021'] },
  // (9/12/2026) los de Motivación y concentración
  concentracion: { momento: 'trabajo', dura: 'Media hora o más', cifra: ['Un aviso', 'Recibir un aviso en el móvil, aunque no se mirara, hizo cometer más errores en una prueba de atención: casi tanto como usarlo.', 'Stothart 2015'] },
  'meta-plan': { momento: 'unasemana', dura: 'Cinco minutos', cifra: ['94 estudios', 'Juntando 94 estudios con más de 8.000 personas, decidir de antemano «si pasa esto, haré esto» ayudó a cumplir bastante más que solo proponérselo.', 'Gollwitzer y Sheeran 2006'] },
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
  // (8/12/2026) los de por semanas no se cuentan aquí: no tocan cada día
  const act = activosDe(datos, lista).filter(({ protocolo: p }) => !esSemanal(p));
  if (act.length < 2) return 0;
  const hs = new Set((datos?.hechos || []).map((h) => `${h.protocolo}|${h.fecha}`));
  const todos = (f) => { const t = act.filter(({ fila }) => fila.desde && fila.desde <= f && !enPausa(fila, f)); return t.length >= 2 && t.every(({ protocolo: p }) => hs.has(`${p.id}|${f}`)); };
  let f = todos(hoy) ? hoy : sumarDias(hoy, -1), n = 0;
  while (todos(f) && n < 400) { n++; f = sumarDias(f, -1); }
  return n;
}
// (117) el año de una fuente y su tipo (revisión, consenso o estudio), de su cita y de lo que dice
export const anioFuente = (cita) => (/\b(19|20)\d{2}\b/.exec(cita) || [''])[0];
// (2/12/2026) El enlace de una fuente: su DOI o, si no tiene (pmid:NNN), su ficha de PubMed
// (9/12/2026) o una dirección web (la ficha de los NIH, que no está en PubMed)
export const enlaceFuente = (id) => (/^pmid:\d+$/.test(id) ? `https://pubmed.ncbi.nlm.nih.gov/${id.slice(5)}/` : /^https:\/\//.test(id) ? id : `https://doi.org/${id}`);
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
