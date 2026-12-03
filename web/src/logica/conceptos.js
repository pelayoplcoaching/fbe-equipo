// «Entrenar con cabeza» (3/12/2026): el marco y las 13 fichas, con los textos aprobados por Pelayo el 3/12/2026 (Claude Doc
// «Entrenar con cabeza: textos de las 14 fichas»; «Cómo levantar el peso», «Elegir tus ejercicios» y «Cuánto apretar», del 3/12/2026). Textos propios y estudios originales: en la app no sale el libro del que
// salen los capítulos ni su autor. Las 69 imágenes (y la de la escala del esfuerzo, que sale en la sesión), en datos/imagenes-conceptos.json.
//   * En Aprende, para todos (FBE Equipo y FBE Esencial).
//   * En Hoy, «Lo de esta semana»: en FBE Equipo, las 9 primeras semanas de quien entra nuevo (SEMANAS_EQUIPO); en FBE
//     Esencial, una por semana después de sus 8 lecciones (o desde la semana 1 si no empezó con «Primeras 4 semanas»).
// Lo leído se guarda en conceptos_leidos (migración 119): el coach ve cuántas lleva.

// Las fuentes (todas en PubMed, comprobadas el 3/12/2026): clave → [cita, PMID]
export const FUENTES = {
  ahtiainen2003: ['Ahtiainen JP y cols. Eur J Appl Physiol. 2003;89(6):555-63', '12734759'],
  androulakis2020: ['Androulakis-Korakakis P y cols. Sports Med. 2020;50(4):751-65', '31797219'],
  barbosa2021: ['Barbosa-Netto S y cols. J Strength Cond Res. 2021;35(Suppl 1):S166-72', '29112055'],
  bell2023: ['Bell L y cols. Sports Med Open. 2023;9(1):87', '37730925'],
  bosquet2013: ['Bosquet L y cols. Scand J Med Sci Sports. 2013;23(3):e140-9', '23347054'],
  burke2011: ['Burke LE y cols. J Am Diet Assoc. 2011;111(1):92-102', '21185970'],
  costa2021: ['Costa BDV y cols. Int J Sports Med. 2021;42(9):803-11', '33440446'],
  damas2018: ['Damas F y cols. Eur J Appl Physiol. 2018;118(3):485-500', '29282529'],
  fonseca2014: ['Fonseca RM y cols. J Strength Cond Res. 2014;28(11):3085-92', '24832974'],
  fradkin2010: ['Fradkin AJ y cols. J Strength Cond Res. 2010;24(1):140-8', '19996770'],
  gardner2012: ['Gardner B y cols. Br J Gen Pract. 2012;62(605):664-6', '23211256'],
  hubal2005: ['Hubal MJ y cols. Med Sci Sports Exerc. 2005;37(6):964-72', '15947721'],
  iversen2021: ['Iversen VM y cols. Sports Med. 2021;51(10):2079-95', '34125411'],
  kassiano2023: ['Kassiano W y cols. J Strength Cond Res. 2023;37(5):1135-44', '36662126'],
  kaushal2015: ['Kaushal N, Rhodes RE. J Behav Med. 2015;38(4):652-63', '25851609'],
  keogh2017: ['Keogh JWL, Winwood PW. Sports Med. 2017;47(3):479-501', '27328853'],
  knowles2018: ['Knowles OE y cols. J Sci Med Sport. 2018;21(9):959-68', '29422383'],
  longland2016: ['Longland TM y cols. Am J Clin Nutr. 2016;103(3):738-46', '26817506'],
  macdougall1985: ['MacDougall JD y cols. J Appl Physiol. 1985;58(3):785-90', '3980383'],
  maeo2021: ['Maeo S y cols. Med Sci Sports Exerc. 2021;53(4):825-37', '33009197'],
  mcnamara2010: ['McNamara JM, Stearne DJ. J Strength Cond Res. 2010;24(1):17-22', '20042923'],
  milkman2014: ['Milkman KL y cols. Manage Sci. 2014;60(2):283-99', '25843979'],
  momma2022: ['Momma H y cols. Br J Sports Med. 2022;56(13):755-63', '35228201'],
  moran2017: ['Morán-Navarro R y cols. Eur J Appl Physiol. 2017;117(12):2387-99', '28965198'],
  morton2018: ['Morton RW y cols. Br J Sports Med. 2018;52(6):376-84', '28698222'],
  pedrosa2022: ['Pedrosa GF y cols. Eur J Sport Sci. 2022;22(8):1250-60', '33977835'],
  refalo2023: ['Refalo MC y cols. Sports Med. 2023;53(3):649-65', '36334240'],
  refalo2024: ['Refalo MC y cols. J Sports Sci. 2024;42(1):85-101', '38393985'],
  rhodes2015: ['Rhodes RE, Kates A. Ann Behav Med. 2015;49(5):715-31', '25921307'],
  roberts2015: ['Roberts LA y cols. J Physiol. 2015;593(18):4285-301', '26174323'],
  schoenfeld2015: ['Schoenfeld BJ y cols. Sports Med. 2015;45(4):577-85', '25601394'],
  schoenfeld2017: ['Schoenfeld BJ y cols. J Sports Sci. 2017;35(11):1073-82', '27433992'],
  schoenfeld2017b: ['Schoenfeld BJ y cols. J Strength Cond Res. 2017;31(9):2599-608', '28486337'],
  schoenfeld2019: ['Schoenfeld BJ y cols. J Sports Sci. 2019;37(11):1286-95', '30558493'],
  schwanbeck2020: ['Schwanbeck SR y cols. J Strength Cond Res. 2020;34(7):1851-9', '32358310'],
  silbernagel2007: ['Silbernagel KG y cols. Am J Sports Med. 2007;35(6):897-906', '17307888'],
  sirois2015: ['Sirois FM y cols. Health Psychol. 2015;34(6):661-9', '25243717'],
  teixeira2012: ['Teixeira PJ y cols. Int J Behav Nutr Phys Act. 2012;9:78', '22726453'],
  thomee1997: ['Thomeé R. Phys Ther. 1997;77(12):1690-703', '9413448'],
  watson2015: ['Watson NF y cols. Sleep. 2015;38(6):843-4', '26039963'],
};
export const urlPubmed = (pmid) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

// Tu etapa: por su experiencia del cuestionario (nunca → Empezando; menos de un año → Primer año; de 1 a 5 años → De 2 a 5
// años; más de 5 → Más de 5 años)
export const ETAPAS = [
  { id: 'empezando', titulo: 'Empezando', imagen: 'concepto-etapa-1', texto: 'Estás aprendiendo los gestos y casi todo lo que hagas te va a funcionar. Lo tuyo ahora: venir, aprender la técnica y subir poco a poco.' },
  { id: 'primer-ano', titulo: 'Primer año', imagen: 'concepto-etapa-2', texto: 'Es cuando más rápido se avanza: el peso sube casi cada semana. Lo tuyo ahora: aprovecharlo sin saltarte sesiones.' },
  { id: 'dos-cinco', titulo: 'De 2 a 5 años', imagen: 'concepto-etapa-3', texto: 'Se avanza más despacio y las mejoras se notan de mes en mes, no de semana en semana. Lo tuyo ahora: más series, semanas de descarga y paciencia.' },
  { id: 'mas-cinco', titulo: 'Más de 5 años', imagen: 'concepto-etapa-4', texto: 'Cada mejora cuesta y mantener ya es un logro. Lo tuyo ahora: afinar, cuidar la recuperación y disfrutarlo.' },
];
export function etapaDe(experiencia) {
  const i = { ninguna: 0, menos_1: 1, '1_3': 2, '3_5': 2, mas_5: 3 }[experiencia];
  return i == null ? null : ETAPAS[i];
}

// Cada ficha: { id, numero, titulo, imagen (la portada), idea, pasos: [{ texto, imagen? | pareja? }], porque: { texto, imagen? },
// pregunta: { p, r, imagen? }, fuentes: [claves de FUENTES] }. El marco lleva además su lista y las etapas.
export const MARCO = {
  id: 'marco', numero: 0, titulo: 'Lo que más pesa en tu progreso', imagen: 'concepto-lo-que-mas-pesa',
  idea: 'Lo que más pesa es entrenar semana tras semana y con esfuerzo; los detalles vienen después.',
  lista: [
    ['Constancia', 'entrenar todas las semanas, durante meses.'],
    ['Esfuerzo y progresión', 'series que cuesten de verdad y subir poco a poco el peso o las repeticiones.'],
    ['Suficientes series', 'a la semana para cada músculo.'],
    ['Buenos ejercicios, bien hechos', ''],
    ['Lo demás', 'el día exacto, el orden, la velocidad de cada repetición, los suplementos.'],
  ],
  porque: { texto: 'Cuantas más series semanales haces, más músculo ganas, de forma escalonada. Y llegar al fallo no da más músculo que quedarte cerca de él: el esfuerzo cuenta, sin pasarse.' },
  pregunta: { p: '¿Entonces los detalles no importan?', r: 'Importan, pero poco si falla lo de arriba. Cambiar de rutina cada mes no compensa saltarte una semana de cada tres.' },
  fuentes: ['schoenfeld2017', 'refalo2023'],
  etapaPorque: 'En un estudio pequeño de 21 semanas con el mismo entrenamiento, quienes no entrenaban ganaron un 21 % de fuerza y un 6 % de músculo en el muslo; quienes llevaban años entrenando, un 4 % de fuerza y nada de músculo.',
  etapaFuentes: ['ahtiainen2003'],
};

export const FICHAS = [
  {
    id: 'disfrutar', numero: 1, titulo: 'Un plan que te guste', imagen: 'concepto-disfrutar',
    idea: 'El mejor plan es el que vas a seguir, y se sigue mejor lo que te gusta.',
    pasos: [
      { imagen: 'concepto-disfrutar-elegir', texto: 'Si dos ejercicios trabajan lo mismo, elige el que te guste. Una kettlebell o unas mancuernas, una máquina o una barra: si cumplen la misma función, gana el que te apetezca hacer.' },
      { imagen: 'concepto-disfrutar-casa', texto: 'Entrena en un sitio en el que estés a gusto, aunque sea tu salón. Pon tu música y elige la hora que te venga bien.' },
    ],
    porque: { texto: 'Cómo te sientes mientras entrenas predice si vas a seguir haciéndolo. En una revisión de 24 estudios, sentirse mejor durante el ejercicio se asoció con más actividad física después; cómo te sentías al acabar, no.' },
    pregunta: { p: '¿Y si no me gusta ningún ejercicio?', r: 'Al principio es normal: casi todo cuesta hasta que te sale. Dale unas semanas. Si alguno no lo soportas, casi siempre hay otro que trabaja lo mismo y se puede cambiar.' },
    fuentes: ['rhodes2015'],
  },
  {
    id: 'minimo', numero: 2, titulo: 'Lo mínimo que funciona', imagen: 'concepto-minimo',
    idea: 'Cuando vas justo de tiempo, poco y bien elegido funciona.',
    pasos: [
      { imagen: 'concepto-minimo-grandes', texto: 'Primero, los ejercicios que mueven varias articulaciones: uno de pierna (sentadilla o prensa), uno de tirar (remo, jalón o dominadas) y uno de empujar (press o flexiones). Los de un solo músculo, si sobra tiempo.' },
      { imagen: 'concepto-minimo-dias', texto: 'Para empezar, con dos o tres días a la semana basta. Mejor dos días que mantienes que cuatro que acabas dejando.' },
    ],
    porque: { texto: 'Una revisión sobre cómo entrenar con poco tiempo aconseja justo eso: esos tres tipos de ejercicio y al menos 4 series a la semana por grupo muscular. Y en hombres que ya entrenaban, una sola serie por ejercicio, de una a tres veces por semana, bastó para ganar fuerza en 8 a 12 semanas, aunque menos que con más series.' },
    pregunta: { p: '¿Media hora sirve de algo?', r: 'Sí. Con tres o cuatro ejercicios grandes y series que cuesten, en media hora entrenas todo el cuerpo. El día que tengas más tiempo, añade series; el que tengas menos, haz al menos la primera de cada ejercicio.' },
    fuentes: ['iversen2021', 'androulakis2020'],
  },
  {
    id: 'seguro', numero: 3, titulo: 'Seguro y sin miedo', imagen: 'concepto-seguro',
    idea: 'Entrenar fuerza es seguro si subes poco a poco, y te protege también fuera del gimnasio.',
    pasos: [
      { texto: 'En sentadilla y press de banca, pon las barras de seguridad a la altura justa para que te recojan si no puedes subir.' },
      { texto: 'Sube el peso poco a poco. En los ejercicios grandes, acaba cada serie con una o dos repeticiones de margen.' },
      // (3/12/2026) dos pasos más, aprobados por Pelayo
      { imagen: 'concepto-seguro-bajada', texto: 'Baja el peso despacio y con control, sin dejarlo caer ni rebotar abajo.' },
      { imagen: 'concepto-seguro-recorrido', texto: 'Haz el recorrido completo que te permita tu cuerpo sin molestias, con el músculo bien estirado en la parte de abajo.' },
      { texto: 'Distingue molestia de dolor (lo explica la pregunta de abajo).' },
    ],
    porque: { imagen: 'concepto-seguro-vida', texto: 'Los deportes de pesas tienen pocas lesiones comparados con los de equipo; en culturismo, entre 0,24 y 1 lesión por cada 1.000 horas de entrenamiento. Y entrenar fuerza se asocia con un 10 a 17 % menos de riesgo de morir por cualquier causa, de enfermedad cardiovascular, de cáncer y de diabetes; lo más, con 30 a 60 minutos a la semana.' },
    pregunta: { imagen: 'concepto-seguro-alternativa', p: '¿Y si algo me duele al entrenar?', r: 'Una molestia que no pasa de 5 sobre 10, se va a la mañana siguiente y no empeora de semana en semana se puede tolerar. Si pasa de ahí, baja el peso, acorta el recorrido o cambia a un ejercicio parecido que no moleste. Dolor en el pecho, falta de aire que no cuadra con lo que haces o mareo: paras y lo consultas.' },
    fuentes: ['keogh2017', 'momma2022', 'thomee1997', 'silbernagel2007'],
  },
  {
    id: 'descarga', numero: 4, titulo: 'Cuándo bajar el ritmo', imagen: 'concepto-descarga',
    idea: 'De vez en cuando toca una semana más suave para quitarte el cansancio acumulado y volver con más fuerza.',
    pasos: [
      { imagen: 'concepto-descarga-senales', texto: 'Fíjate en las señales, sobre todo cuando se juntan varias durante una o dos semanas: el peso de siempre te cuesta más varias sesiones seguidas, un día libre no te quita el cansancio, duermes peor, se acumulan las molestias, no te apetece ir y estás más irritable.' },
      { imagen: 'concepto-descarga-semana', texto: 'Haz una semana más ligera (a veces, dos): la misma rutina, con la mitad de series y dejando tres o cuatro repeticiones de margen. Si tu plan ya trae una semana de descarga, sigue el plan; en FBE Equipo, si notas las señales antes, díselo a tu coach.' },
    ],
    porque: { texto: 'Hay poca investigación sobre las descargas; lo que hay es el acuerdo de entrenadores expertos en fuerza y físico, que las definen así: un periodo con menos carga para quitar la fatiga física y mental, recuperarse y llegar mejor a lo que viene.' },
    pregunta: { p: '¿Pierdo lo ganado en una semana suave?', r: 'No. Incluso dejando de entrenar del todo, la fuerza se mantiene casi igual durante unas tres o cuatro semanas. Una semana más ligera no te quita nada.' },
    fuentes: ['bell2023', 'bosquet2013'],
  },
  {
    id: 'recuperar', numero: 5, titulo: 'Recuperarte', imagen: 'concepto-recuperar',
    idea: 'El músculo crece mientras descansas: dormir y comer bien son parte del entrenamiento.',
    pasos: [
      { texto: 'Duerme siete horas o más casi todas las noches.' },
      { texto: 'Come proteína suficiente: alrededor de 1,6 g por kilo de peso al día, repartida en tus comidas.' },
      { texto: 'No todos los ejercicios cansan igual. Por eso una sentadilla pesada no se repite a tope dos días seguidos y un curl, sí puede.',
        pareja: [['concepto-recuperar-poco', 'Un ejercicio pequeño', 'Te recuperas antes'], ['concepto-recuperar-mucho', 'Uno grande y pesado', 'Necesita más días']] },
    ],
    porque: { texto: 'Varias noches seguidas durmiendo poco restan fuerza en los ejercicios grandes, como la sentadilla o el press. Y en 49 ensayos, tomar más proteína aumentó la fuerza y el músculo ganados al entrenar, hasta unos 1,6 g por kilo al día; por encima, ya no sumó más.' },
    pregunta: { imagen: 'concepto-recuperar-extras', p: '¿Y las saunas, los masajes o el hielo?', r: 'Pueden sentarte bien, pero no sustituyen a dormir y comer. Y el agua helada justo después de entrenar puede restar: en un ensayo, 10 minutos de agua fría tras cada sesión durante 12 semanas dieron menos fuerza y menos músculo que recuperarse en movimiento. Si te gusta el frío, mejor no justo al acabar de entrenar fuerza.' },
    fuentes: ['watson2015', 'knowles2018', 'morton2018', 'roberts2015'],
  },
  {
    id: 'calentar', numero: 6, titulo: 'Calentar en su justa medida', imagen: 'concepto-calentar',
    idea: 'Calentar ayuda, pero basta con calentar lo que vas a hacer, sin gastar media sesión en ello.',
    pasos: [
      { texto: 'Si llegas frío, cinco minutos de algo suave: bici, andar rápido o el primer ejercicio sin peso.' },
      { imagen: 'concepto-calentar-series', texto: 'En el primer ejercicio grande, haz series de aproximación: subiendo poco a poco hasta tu peso de trabajo, con pocas repeticiones para no cansarte. Por ejemplo, si vas a hacer 60 kg: la barra sola 8-10 veces, 30 kg 5 veces, 45 kg 3 veces, y empiezas.' },
      { texto: 'En los siguientes ejercicios, una serie más ligera suele bastar, sobre todo si trabajan los mismos músculos que el anterior.' },
    ],
    porque: { texto: 'En una revisión de 32 estudios, calentar mejoró el rendimiento en el 79 % de las medidas y casi nunca empeoró nada. Y para ahorrar tiempo, otra revisión aconseja limitarse a calentar el propio ejercicio.' },
    pregunta: { p: '¿Tengo que estirar antes de entrenar?', r: 'No hace falta para entrenar fuerza. Estira si quieres ganar flexibilidad o si te sienta bien, pero no es obligatorio antes de levantar.' },
    fuentes: ['fradkin2010', 'iversen2021'],
  },
  {
    id: 'ritmo', numero: 7, titulo: 'Cuánto puedes ganar, a buen ritmo', imagen: 'concepto-ritmo',
    idea: 'Al principio se avanza deprisa y luego cada vez más despacio; es normal y no significa que lo estés haciendo mal.',
    pasos: [
      { texto: 'Mide tu avance por meses, no por días. El primer año es cuando más se nota; después, cada mejora tarda más.' },
      { texto: 'No cambies de plan porque un mes no hayas notado nada. Lo que funciona se ve con tiempo, y la constancia gana a cualquier cambio.' },
    ],
    porque: { imagen: 'concepto-ritmo-curva', texto: 'El músculo responde mucho al principio y cada vez menos. En un estudio pequeño con el mismo plan durante 21 semanas, quienes empezaban ganaron músculo en el muslo y quienes llevaban años entrenando, prácticamente nada.' },
    pregunta: { imagen: 'concepto-ritmo-recomp', p: '¿Puedo ganar músculo y perder grasa a la vez?', r: 'Sí, sobre todo si empiezas, si vuelves de un parón o si tienes grasa que perder. En un ensayo de 4 semanas con mucha menos comida de la necesaria y entrenando seis días por semana, jóvenes que tomaban 2,4 g de proteína por kilo ganaron 1,2 kg de masa magra y perdieron 4,8 kg de grasa; con 1,2 g, no ganaron masa magra.' },
    fuentes: ['ahtiainen2003', 'longland2016'],
  },
  {
    id: 'compararte', numero: 8, titulo: 'Compárate contigo', imagen: 'concepto-compararte',
    idea: 'Cada uno parte de un sitio distinto y avanza a su ritmo; la única comparación que sirve es contigo mismo.',
    pasos: [
      { texto: 'Compárate con quien eras hace tres meses: tus registros, tus marcas, tus fotos.' },
      { texto: 'Celebra lo tuyo, aunque sea pequeño: una repetición más, 2,5 kg más, una semana sin faltar.' },
    ],
    porque: { imagen: 'concepto-compararte-arboles', texto: 'Con el mismo entrenamiento, cada cuerpo responde distinto. En un estudio con 585 personas que entrenaron el brazo 12 semanas con el mismo plan, el bíceps creció desde nada hasta un 59 %, y la fuerza, desde nada hasta más del triple.' },
    pregunta: { imagen: 'concepto-compararte-movil', p: '¿Y si me agobio viendo a otros en redes?', r: 'Lo que ves en redes es lo mejor de cada uno, con la mejor luz y a veces con filtros, y desde un punto de partida que no es el tuyo. Si te agobia, deja de seguir esas cuentas y mira tu registro.' },
    fuentes: ['hubal2005'],
  },
  {
    id: 'objetivos', numero: 9, titulo: 'Tu porqué y tus hábitos', imagen: 'concepto-objetivos',
    idea: 'Saber por qué entrenas te sostiene cuando faltan las ganas, y los hábitos de cada semana son lo que te lleva hasta ahí.',
    pasos: [
      { imagen: 'concepto-objetivos-arbol', texto: 'Tu porqué arriba, tus hábitos abajo. Escribe para qué entrenas tú (está en tu perfil, en «Tu porqué») y, debajo, lo que vas a hacer cada semana para conseguirlo.' },
      { texto: 'Ponte las dos, pero revisa cada semana la de proceso.',
        pareja: [['concepto-objetivos-resultado', 'Meta de resultado', 'Depende de muchas cosas, como perder 5 kg o levantar 100 kg'], ['concepto-objetivos-proceso', 'Meta de proceso', 'Depende de ti, como entrenar tres días, dormir siete horas o tomar proteína en cada comida']] },
    ],
    porque: { texto: 'En una revisión de 66 estudios, la motivación que nace de ti (porque te importa o porque te gusta) se asoció con más ejercicio que la que viene de fuera (por obligación o por culpa); y disfrutarlo fue lo que mejor predijo seguir a largo plazo.' },
    pregunta: { p: '¿Y si mi porqué es verme mejor?', r: 'Vale. Úsalo, y ve sumando otros que dependen de ti y se notan antes: sentirte más fuerte, dormir mejor, disfrutar entrenando.' },
    fuentes: ['teixeira2012'],
  },
  {
    id: 'avance', numero: 10, titulo: 'Cómo saber si avanzas', imagen: 'concepto-avance',
    idea: 'Si lo apuntas, lo ves; y lo que cuenta es la tendencia de varias semanas, no el día suelto.',
    pasos: [
      { texto: 'Apunta tus series en la app. Si con el tiempo suben el peso o las repeticiones, avanzas.' },
      { imagen: 'concepto-avance-tendencia', texto: 'El peso de un día sube y baja con el agua, la sal o lo que cenaste. Mira la media de la semana y cómo va en varias semanas.' },
      { imagen: 'concepto-avance-fotos', texto: 'Fotos en el mismo sitio, con la misma luz y a la misma hora, cada cuatro semanas. Y la cintura, cada dos semanas.' },
    ],
    porque: { texto: 'Registrar lo que haces ayuda a cambiarlo. En una revisión de 22 estudios sobre perder peso, apuntar lo que se comía, el ejercicio o el peso se asoció siempre con mejores resultados, aunque los estudios eran de calidad modesta.' },
    pregunta: { p: '¿Cada cuánto me peso?', r: 'Si te viene bien, a diario: por la mañana, después de ir al baño y antes de comer, y miras la media semanal. Si pesarte cada día te agobia, una o dos veces por semana bastan.' },
    fuentes: ['burke2011'],
  },
  {
    id: 'habitos', numero: 11, titulo: 'Hábitos que no dependen de las ganas', imagen: 'concepto-habitos',
    idea: 'Las ganas van y vienen; un hábito bien montado te lleva a entrenar aunque no te apetezca.',
    pasos: [
      { imagen: 'concepto-habitos-tentacion', texto: 'Junta algo que te apetece con algo que te cuesta: tu serie o tu pódcast favorito, solo mientras entrenas.' },
      { imagen: 'concepto-habitos-enlazar', texto: 'Engánchalo a algo que ya haces: «después del café, me pongo la ropa de entrenar» o «al salir del trabajo, voy directo al gimnasio».' },
      { imagen: 'concepto-habitos-entorno', texto: 'Prepáralo para que te cueste menos: la bolsa hecha la noche antes, junto a la puerta o en el coche.' },
    ],
    porque: { texto: 'En nuevos socios de un gimnasio, el hábito se asentó con al menos cuatro sesiones de ejercicio por semana durante seis semanas, y lo que más ayudó fue la constancia, que fuera sencillo, el entorno y que gustara. Y en un experimento, quienes solo podían escuchar sus audiolibros favoritos en el gimnasio fueron al principio un 51 % más que los demás, aunque el efecto bajó con las semanas.' },
    pregunta: { p: '¿Cuánto tarda en hacerse costumbre?', r: 'Depende de la persona: en un estudio fueron unos dos meses de media, con mucha diferencia entre unos y otros. Lo que más ayuda es hacerlo siempre en el mismo momento y en el mismo sitio.' },
    fuentes: ['kaushal2015', 'milkman2014', 'gardner2012'],
  },
  {
    id: 'flexible', numero: 12, titulo: 'Flexible, no rígido', imagen: 'concepto-flexible',
    idea: 'Un plan que se adapta a tu semana dura más que uno perfecto que se rompe al primer imprevisto.',
    pasos: [
      { imagen: 'concepto-flexible-dias', texto: 'Si no puedes el lunes, muévelo al martes. Lo que cuenta es hacer las sesiones de la semana, no el día exacto.' },
      { imagen: 'concepto-flexible-cambio', texto: 'Si la máquina está ocupada, cambia el orden o usa un ejercicio parecido.' },
      { texto: 'Si un día llegas con poco tiempo, haz los ejercicios principales y deja el resto.' },
    ],
    porque: { texto: 'Con las mismas series a la semana, repartirlas en más o menos días cambia poco el músculo que ganas. Y en un ensayo pequeño con principiantes, dejarles elegir cada día qué sesión hacer según cómo llegaban dio más fuerza de pierna que seguir un orden fijo.' },
    pregunta: { p: '¿Y si pierdo una semana entera?', r: 'No pasa nada: retoma donde lo dejaste, quizá con algo menos de peso los primeros días. En una semana la fuerza casi no cambia.' },
    fuentes: ['schoenfeld2019', 'mcnamara2010', 'bosquet2013'],
  },
  {
    id: 'dias-malos', numero: 13, titulo: 'Días malos, sin castigarte', imagen: 'concepto-dias-malos',
    idea: 'Todo el mundo tiene días malos; lo que cuenta es lo que haces la mayoría de los días, no uno suelto.',
    pasos: [
      { imagen: 'concepto-dias-malos-serie', texto: 'Empieza por tu calentamiento y ve serie a serie, sin pensar en toda la sesión. Muchas veces, a la tercera serie ya estás dentro.' },
      { texto: 'Si de verdad no hay energía, haz una versión corta: los ejercicios principales con menos series o con algo menos de peso. Una sesión floja vale más que ninguna.' },
      { texto: 'Háblate como le hablarías a un amigo: un mal día no borra semanas de trabajo.' },
    ],
    porque: { texto: 'Tratarte con amabilidad cuando fallas va de la mano de cuidarte más. En 15 grupos con más de 3.000 personas, quienes eran más comprensivos consigo mismos hacían más ejercicio, comían y dormían mejor y llevaban mejor el estrés; la relación era pequeña, pero se repitió en todos.' },
    pregunta: { imagen: 'concepto-dias-malos-saltar', p: '¿Y si un día me lo salto?', r: 'Vuelve en la siguiente sesión, sin intentar recuperarla de golpe. Saltarte una vez no estropea un hábito: se recupera enseguida.' },
    fuentes: ['sirois2015', 'gardner2012'],
  },
  {
    // (3/12/2026) Del capítulo de técnica; textos aprobados por Pelayo el 3/12/2026
    id: 'tecnica', numero: 14, titulo: 'Cómo levantar el peso', imagen: 'concepto-tecnica',
    idea: 'Cuatro detalles hacen que cada repetición cuente: bajar con control, el mismo recorrido siempre, sin impulso y respirando a tu favor.',
    pasos: [
      { imagen: 'concepto-tecnica-tempo', texto: 'Sube en un segundo, más o menos, y baja en uno a tres. No dejes caer el peso: la bajada también hace crecer el músculo.' },
      { imagen: 'concepto-tecnica-mismo-recorrido', texto: 'Haz siempre el mismo recorrido, pongas el peso que pongas. Si para subir de peso tienes que acortarlo, aún no toca subir.' },
      { imagen: 'concepto-tecnica-impulso', texto: 'Mueve el peso con el músculo que toca, sin balanceos ni rebotes. Si necesitas impulso, sobra peso.' },
      { imagen: 'concepto-tecnica-respira', texto: 'Coge aire al bajar y suéltalo al subir, en todas las repeticiones, también en las de calentamiento.' },
    ],
    porque: { imagen: 'concepto-tecnica-ejercicios', texto: 'Repeticiones de entre medio segundo y ocho segundos hacen crecer el músculo de forma parecida; las de más de diez segundos rinden menos. La bajada hace crecer el músculo al menos tanto como la subida. Y del recorrido, lo que más cuenta es la parte en la que el músculo está estirado: con el recorrido completo y una bajada controlada es difícil equivocarse.' },
    pregunta: { imagen: 'concepto-tecnica-presion', p: '¿Aguanto el aire en los ejercicios pesados?', r: 'Al empezar, no: respira como en el paso 4. Con experiencia, en sentadilla, peso muerto o press pesados, puedes coger aire hondo antes de bajar y soltarlo al pasar lo más duro de la subida; el tronco va más firme. Pero la tensión arterial sube mucho esos segundos: en levantadores con experiencia se han medido picos de 320/250 mmHg en la prensa de piernas. Si tienes la tensión alta o algo de corazón, respira normal y coméntalo antes con tu médico.' },
    fuentes: ['schoenfeld2015', 'schoenfeld2017b', 'kassiano2023', 'pedrosa2022', 'maeo2021', 'macdougall1985'],
  },
  {
    // (3/12/2026) Del capítulo de selección de ejercicios; textos aprobados por Pelayo el 3/12/2026 (13:26)
    id: 'elegir', numero: 15, titulo: 'Elegir tus ejercicios', imagen: 'concepto-elegir',
    idea: 'No hay ejercicios mágicos: con buena técnica, esfuerzo y series suficientes, cuenta más cubrir los movimientos básicos y mantenerlos que dar con el ejercicio perfecto.',
    pasos: [
      { imagen: 'concepto-elegir-seis', texto: 'Cubre los seis movimientos: una sentadilla o prensa, una bisagra de cadera (como el peso muerto rumano), un empuje hacia delante (press de pecho) y otro hacia arriba (press de hombros), un tirón hacia ti (remo) y otro desde arriba (jalón o dominadas). Si empiezas, apréndelos en tus primeros meses.' },
      { imagen: 'concepto-elegir-huecos', texto: 'Completa lo que esos seis no cargan bien: los isquios necesitan un ejercicio de doblar la rodilla (curl femoral) y los gemelos, el suyo. Si buscas músculo, añade el hombro por el lado y por detrás, y los brazos.' },
      { imagen: 'concepto-elegir-mantener', texto: 'Pocos ejercicios, mantenidos: mientras subas de peso o de repeticiones, no los cambies. Cuando uno lleve semanas atascado o te aburra, cambia ese, no todos.' },
      { imagen: 'concepto-elegir-sensaciones', texto: 'Elige lo que te sienta bien: entre dos ejercicios parecidos, el que notes más en el músculo, no te moleste y te deje subir poco a poco. Y no te obligues a los que detestas: hay alternativa para casi todo.' },
    ],
    porque: { imagen: 'concepto-elegir-variedad', texto: 'Con las mismas series, cambiar de ejercicio no hace crecer más el músculo en total, pero lo reparte mejor. Quienes solo hicieron sentadilla ganaron cuádriceps solo en parte de sus cabezas; con cuatro ejercicios, en todas. Con un ejercicio distinto cada día de la semana (y los mismos cada semana) crecieron las doce zonas medidas; repitiendo siempre los mismos, diez. Y las máquinas y los pesos libres hacen crecer el músculo de forma parecida.' },
    pregunta: { imagen: 'concepto-elegir-maquinas', p: '¿Máquinas o pesos libres?', r: 'Las dos valen para ganar músculo. Las máquinas se aprenden antes y se preparan rápido: van bien si tienes poco tiempo. Los pesos libres dan más variedad y sirven en casa. Lo normal es mezclarlas.' },
    fuentes: ['fonseca2014', 'costa2021', 'schwanbeck2020'],
  },
  {
    // (3/12/2026) Del capítulo de esfuerzo; textos aprobados por Pelayo el 3/12/2026 (15:03)
    id: 'esfuerzo', numero: 16, titulo: 'Cuánto apretar', imagen: 'concepto-esfuerzo',
    idea: 'Para que una serie cuente tiene que costar: acábala cuando te queden entre una y tres repeticiones de verdad. No hace falta llegar al fallo.',
    pasos: [
      { imagen: 'concepto-esfuerzo-reserva', texto: 'Una serie cuenta cuando acaba cerca de tu límite. Párala cuando notes que te quedarían una, dos o tres repeticiones bien hechas.' },
      { imagen: 'concepto-esfuerzo-lento', texto: 'Cerca del límite el peso sube más despacio aunque empujes igual de fuerte. Si la última repetición sube tan rápido como la primera, te sobraban más de las que crees.' },
      { imagen: 'concepto-esfuerzo-tipos', texto: 'En los grandes con barra, deja dos o tres. En máquinas y poleas, una o dos. En los pequeños, una. El límite, solo de vez en cuando y en la última serie.' },
      { imagen: 'concepto-esfuerzo-referencia', texto: 'Casi todos creemos estar más cerca del límite de lo que estamos. De vez en cuando, en una máquina y en la última serie, sigue hasta que no salga otra bien hecha: así sabes cuánto te sobraba de verdad.' },
    ],
    porque: { imagen: 'concepto-esfuerzo-fallo', texto: 'En un estudio, 160 hombres que ya entrenaban dijeron con qué peso hacían 10 repeticiones de press de banca; al pedirles todas las que pudieran, hicieron 16 de media. En otro, gente entrenada llevó una pierna al fallo y la otra con una o dos de margen: el músculo creció lo mismo. Y llegar siempre al fallo cansa más y pide más días de recuperación.' },
    pregunta: { imagen: 'concepto-esfuerzo-agujetas', p: '¿Si no acabo con agujetas o hinchado, no ha servido?', r: 'Sí ha servido. Las agujetas dicen que el ejercicio era nuevo o que hiciste mucho; la hinchazón se va en un rato. Ninguna de las dos mide lo que crece el músculo. Lo que cuenta es que las series acaben cerca de tu límite y que, con las semanas, puedas con más.' },
    fuentes: ['barbosa2021', 'refalo2024', 'moran2017', 'damas2018'],
  },
];
export const TODAS = [MARCO, ...FICHAS];
export const conceptoDe = (id) => TODAS.find((c) => c.id === id) || null;

// FBE Equipo: lo de cada una de las 9 primeras semanas (aprobado por Pelayo el 3/12/2026)
// (3/12/2026) «Cómo levantar el peso», en la semana 2 con «Calentar»; «Un plan que te guste» pasa a la 5 con «Recuperarte».
// «Elegir tus ejercicios», en la 3 con «Lo mínimo que funciona»; «Flexible, no rígido» pasa a la 8, que solo tenía una
// (3/12/2026, capítulo de esfuerzo) «Cuánto apretar», en la 4 con «Cómo saber si avanzas»; «Compárate contigo» pasa a una semana 9
export const SEMANAS_EQUIPO = [
  ['marco', 'seguro'], ['calentar', 'tecnica'], ['minimo', 'elegir'], ['avance', 'esfuerzo'],
  ['recuperar', 'disfrutar'], ['objetivos', 'habitos'], ['dias-malos', 'ritmo'], ['flexible', 'descarga'], ['compararte'],
];
// FBE Esencial, una por semana: el orden de siempre con «Cómo levantar el peso» justo después de «Seguro y sin miedo» y
// «Elegir tus ejercicios», justo después de «Calentar»
// (y «Cuánto apretar», justo después de «Cómo levantar el peso»)
export const ORDEN = ['marco', 'seguro', 'tecnica', 'esfuerzo', 'calentar', 'elegir', 'disfrutar', 'minimo', 'flexible', 'avance', 'compararte', 'recuperar', 'objetivos', 'habitos', 'dias-malos', 'ritmo', 'descarga'];

// En qué semana está desde su primer bloque (1, 2…; null sin bloque con fecha o antes de empezar)
export function semanaDesde(bloques = [], hoy = new Date().toISOString().slice(0, 10)) {
  const ini = (bloques || []).filter((b) => b && !b.es_plantilla && b.fecha_inicio).map((b) => b.fecha_inicio).sort()[0];
  if (!ini || hoy < ini) return null;
  return Math.floor((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${ini}T12:00:00Z`)) / (7 * 864e5)) + 1;
}
// Las fichas de su semana: FBE Equipo, de la 1 a la 8; FBE Esencial, una por semana tras sus lecciones (desde la 9 si empezó
// con «Primeras 4 semanas»; si no, desde la 1)
export function conceptosDeSemana(n, { esencial = false, conLecciones = false } = {}) {
  if (!n || n < 1) return [];
  if (!esencial) return (SEMANAS_EQUIPO[n - 1] || []).map(conceptoDe);
  const i = n - (conLecciones ? 9 : 1);
  return i >= 0 && i < ORDEN.length ? [conceptoDe(ORDEN[i])] : [];
}
// Desde cuándo es «nuevo» en FBE Equipo (quien empezó antes ve el aviso de Aprende una vez, sin la tarjeta semanal)
export const NUEVOS_DESDE = '2026-11-30';
