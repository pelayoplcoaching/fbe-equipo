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
  aragon2013: ['Aragon AA, Schoenfeld BJ. J Int Soc Sports Nutr. 2013;10(1):5', '23360586'],
  bell2023: ['Bell L y cols. Sports Med Open. 2023;9(1):87', '37730925'],
  bosquet2013: ['Bosquet L y cols. Scand J Med Sci Sports. 2013;23(3):e140-9', '23347054'],
  burke2011: ['Burke LE y cols. J Am Diet Assoc. 2011;111(1):92-102', '21185970'],
  coleman2024: ['Coleman M y cols. PeerJ. 2024;12:e16777', '38274324'],
  costa2021: ['Costa BDV y cols. Int J Sports Med. 2021;42(9):803-11', '33440446'],
  desouza2010: ['de Souza TP Jr y cols. J Strength Cond Res. 2010;24(7):1843-50', '20543741'],
  damas2018: ['Damas F y cols. Eur J Appl Physiol. 2018;118(3):485-500', '29282529'],
  fonseca2014: ['Fonseca RM y cols. J Strength Cond Res. 2014;28(11):3085-92', '24832974'],
  fradkin2010: ['Fradkin AJ y cols. J Strength Cond Res. 2010;24(1):140-8', '19996770'],
  gardner2012: ['Gardner B y cols. Br J Gen Pract. 2012;62(605):664-6', '23211256'],
  halperin2022: ['Halperin I y cols. Sports Med. 2022;52(2):377-90', '34542869'],
  hubal2005: ['Hubal MJ y cols. Med Sci Sports Exerc. 2005;37(6):964-72', '15947721'],
  iversen2021: ['Iversen VM y cols. Sports Med. 2021;51(10):2079-95', '34125411'],
  kassiano2023: ['Kassiano W y cols. J Strength Cond Res. 2023;37(5):1135-44', '36662126'],
  kaushal2015: ['Kaushal N, Rhodes RE. J Behav Med. 2015;38(4):652-63', '25851609'],
  keogh2017: ['Keogh JWL, Winwood PW. Sports Med. 2017;47(3):479-501', '27328853'],
  knowles2018: ['Knowles OE y cols. J Sci Med Sport. 2018;21(9):959-68', '29422383'],
  lasevicius2018: ['Lasevicius T y cols. Eur J Sport Sci. 2018;18(6):772-80', '29564973'],
  longland2016: ['Longland TM y cols. Am J Clin Nutr. 2016;103(3):738-46', '26817506'],
  macdougall1985: ['MacDougall JD y cols. J Appl Physiol. 1985;58(3):785-90', '3980383'],
  maeo2021: ['Maeo S y cols. Med Sci Sports Exerc. 2021;53(4):825-37', '33009197'],
  mcnamara2010: ['McNamara JM, Stearne DJ. J Strength Cond Res. 2010;24(1):17-22', '20042923'],
  milkman2014: ['Milkman KL y cols. Manage Sci. 2014;60(2):283-99', '25843979'],
  moesgaard2022: ['Moesgaard L y cols. Sports Med. 2022;52(7):1647-66', '35044672'],
  naharudin2020: ['Naharudin MN y cols. Br J Nutr. 2020;124(2):232-40', '32174286'],
  momma2022: ['Momma H y cols. Br J Sports Med. 2022;56(13):755-63', '35228201'],
  moran2017: ['Morán-Navarro R y cols. Eur J Appl Physiol. 2017;117(12):2387-99', '28965198'],
  morton2018: ['Morton RW y cols. Br J Sports Med. 2018;52(6):376-84', '28698222'],
  morton2016: ['Morton RW y cols. J Appl Physiol (1985). 2016;121(1):129-38', '27174923'],
  pedrosa2022: ['Pedrosa GF y cols. Eur J Sport Sci. 2022;22(8):1250-60', '33977835'],
  ratamess2007: ['Ratamess NA y cols. Eur J Appl Physiol. 2007;100(1):1-17', '17237951'],
  refalo2023: ['Refalo MC y cols. Sports Med. 2023;53(3):649-65', '36334240'],
  plotkin2022: ['Plotkin D y cols. PeerJ. 2022;10:e14142', '36199287'],
  refalo2024: ['Refalo MC y cols. J Sports Sci. 2024;42(1):85-101', '38393985'],
  rhodes2015: ['Rhodes RE, Kates A. Ann Behav Med. 2015;49(5):715-31', '25921307'],
  roberts2015: ['Roberts LA y cols. J Physiol. 2015;593(18):4285-301', '26174323'],
  scarpelli2022: ['Scarpelli MC y cols. J Strength Cond Res. 2022;36(4):1153-7', '32108724'],
  ramoscampo2024: ['Ramos-Campo DJ y cols. J Strength Cond Res. 2024;38(7):1330-40', '38595233'],
  schoenfeld2015: ['Schoenfeld BJ y cols. Sports Med. 2015;45(4):577-85', '25601394'],
  schoenfeld2016: ['Schoenfeld BJ y cols. J Strength Cond Res. 2016;30(7):1805-12', '26605807'],
  schoenfeld2017: ['Schoenfeld BJ y cols. J Sports Sci. 2017;35(11):1073-82', '27433992'],
  schoenfeld2017b: ['Schoenfeld BJ y cols. J Strength Cond Res. 2017;31(9):2599-608', '28486337'],
  schoenfeld2017c: ['Schoenfeld BJ y cols. J Strength Cond Res. 2017;31(12):3508-23', '28834797'],
  schoenfeld2019: ['Schoenfeld BJ y cols. J Sports Sci. 2019;37(11):1286-95', '30558493'],
  schwanbeck2020: ['Schwanbeck SR y cols. J Strength Cond Res. 2020;34(7):1851-9', '32358310'],
  silbernagel2007: ['Silbernagel KG y cols. Am J Sports Med. 2007;35(6):897-906', '17307888'],
  singer2024: ['Singer A y cols. Front Sports Act Living. 2024;6:1429789', '39205815'],
  sirois2015: ['Sirois FM y cols. Health Psychol. 2015;34(6):661-9', '25243717'],
  schumann2022: ['Schumann M y cols. Sports Med. 2022;52(3):601-12', '34757594'],
  sodal2023: ['Sødal LK y cols. Sports Med Open. 2023;9(1):66', '37523092'],
  teixeira2012: ['Teixeira PJ y cols. Int J Behav Nutr Phys Act. 2012;9:78', '22726453'],
  thomee1997: ['Thomeé R. Phys Ther. 1997;77(12):1690-703', '9413448'],
  tsartsapakis2026: ['Tsartsapakis I y cols. J Funct Morphol Kinesiol. 2026;11(1):80', '41718208'],
  watson2015: ['Watson NF y cols. Sleep. 2015;38(6):843-4', '26039963'],
  wolf2025: ['Wolf M y cols. PeerJ. 2025;13:e18904', '39959841'],
  zhang2025: ['Zhang X y cols. Sports Med. 2025;55(4):953-75', '39903375'],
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
      // (4/12/2026, capítulo de periodización, punto 2; frases aprobadas por Pelayo a las 10:02)
      { texto: 'Si no estás apretando, no la necesitas: antes de bajar el ritmo, mira si de verdad lo has subido.' },
      { texto: 'Suave no es parado. Una semana sin entrenar no estropea nada, pero cuesta más retomar el hábito: mejor ir y hacer menos.' },
      { texto: 'Puedes hacerla a tu aire: una o dos series menos en cada ejercicio, que te sobren tres o cuatro repeticiones y, si quieres, una variante más cómoda del ejercicio que más te pesa.' },
    ],
    porque: { texto: 'Hay poca investigación sobre las descargas; lo que hay es el acuerdo de entrenadores expertos en fuerza y físico, que las definen así: un periodo con menos carga para quitar la fatiga física y mental, recuperarse y llegar mejor a lo que viene.' },
    pregunta: { p: '¿Pierdo lo ganado en una semana suave?', r: 'No. Incluso dejando de entrenar del todo, la fuerza se mantiene casi igual durante unas tres o cuatro semanas. Una semana más ligera no te quita nada.' },
    fuentes: ['bell2023', 'bosquet2013', 'coleman2024'],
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
  {
    // (3/12/2026) Del capítulo de sobrecarga progresiva; textos aprobados por Pelayo el 3/12/2026 (17:08)
    id: 'progresar', numero: 17, titulo: 'Cómo progresar', imagen: 'concepto-progresar',
    idea: 'Progresar es hacer un poco más que la última vez con el mismo esfuerzo: primero repeticiones y, cuando llegues arriba, peso.',
    pasos: [
      { imagen: 'concepto-progresar-reps', texto: 'Tu plan te da un rango, por ejemplo de 8 a 12. Empieza abajo y suma repeticiones semana a semana. Cuando llegues arriba en tus series, sube el peso y vuelve a empezar desde abajo.' },
      { imagen: 'concepto-progresar-salto', texto: 'Si el siguiente peso es mucho más (de 7 a 9 kg en una mancuerna es casi un tercio más), gana antes más repeticiones: hasta 15 o incluso 20. Y una repetición más en una sola serie ya cuenta.' },
      { imagen: 'concepto-progresar-dias', texto: 'Habrá días en que todo pese más: el sueño, el trabajo, un resfriado que empieza. Un día peor no es ir hacia atrás. Lo que cuenta es la tendencia de varias semanas.' },
      { imagen: 'concepto-progresar-atasco', texto: 'Si un ejercicio lleva semanas sin moverse, hay un orden: baja más despacio, haz una serie más y, solo si nada funciona, cámbialo por otro parecido. Cambiar de ejercicios cada poco es lo que menos funciona.' },
    ],
    porque: { imagen: 'concepto-progresar-confusion', texto: 'El músculo no se «confunde»: se adapta a lo que le pides. Si repites las mismas repeticiones con el mismo peso, cada semana te cuestan menos y dejan de ser un estímulo. Por eso sirve cualquier forma de pedirle un poco más: en un estudio de ocho semanas con 43 personas entrenadas, subir repeticiones con el mismo peso hizo crecer el músculo igual que subir el peso.' },
    pregunta: { imagen: 'concepto-progresar-impulso', p: 'He subido de peso y hago menos repeticiones: ¿voy hacia atrás?', r: 'No: estás tomando impulso. Con más peso es normal volver a la parte baja del rango. En unas semanas harás con ese peso las repeticiones que hacías con el anterior, y eso es ser más fuerte.' },
    fuentes: ['plotkin2022'],
  },
  {
    // (3/12/2026) Del capítulo de volumen; textos aprobados por Pelayo el 3/12/2026 (19:38)
    id: 'volumen', numero: 18, titulo: 'Cuánto entrenar', imagen: 'concepto-volumen',
    idea: 'Lo que cuenta son las series que cuestan, por músculo y por semana. Con unas diez vas bien, y más no siempre es mejor.',
    pasos: [
      { imagen: 'concepto-volumen-cuentan', texto: 'Cuenta las series que acaban cerca de tu límite: cuando te sobran tres repeticiones o menos, o cuatro en los ejercicios grandes. Las de calentamiento no cuentan. Da igual que sean de 6 o de 20 repeticiones.' },
      { imagen: 'concepto-volumen-riego', texto: 'De ninguna a unas diez series por músculo a la semana, cada serie suma mucho. De diez a veinte, cada una suma menos. Por encima de veinte, a casi nadie le compensa: cansa más de lo que da.' },
      { imagen: 'concepto-volumen-musculos', texto: 'Espalda, glúteo, hombro y cuádriceps aguantan más trabajo; los isquios, menos. Los brazos ya trabajan en cada press y en cada remo, y los gemelos, en casi todo lo de pierna.' },
      { imagen: 'concepto-volumen-ajuste', texto: 'Si avanzas, no toques nada. Si te atascas, antes de añadir series mira si duermes bien, si aprietas lo que toca y si haces bien cada repetición. Si todo eso está, prueba un poco más. Si llegas siempre cansado o dolorido, prueba un poco menos.' },
    ],
    porque: { imagen: 'concepto-volumen-escalones', texto: 'En un análisis de 15 estudios, cada serie más a la semana por músculo se asoció a algo más de músculo: la relación es gradual, sin un número mágico. Y el punto bueno es personal: en un estudio con 16 personas entrenadas, subir un 20 % sobre lo que cada una ya hacía dio más músculo en ocho semanas que ponerles a todas 22 series.' },
    pregunta: { imagen: 'concepto-volumen-engranajes', p: 'Casi no hago series de bíceps ni de tríceps: ¿me van a crecer los brazos?', r: 'Sí, sobre todo al principio. Cada press trabaja el tríceps y cada remo o jalón, el bíceps: la app cuenta esas series a medias. Con el tiempo, si quieres más brazo, añade ejercicios solo para ellos.' },
    fuentes: ['schoenfeld2017', 'scarpelli2022'],
  },
  {
    // (3/12/2026) Del capítulo de distribución y frecuencia; textos aprobados por Pelayo el 3/12/2026 (20:35). El final de la
    // respuesta («la app empezará por ella») llega con la entrega 2, que es cuando la app lo hace
    id: 'reparto', numero: 19, titulo: 'Cómo repartir la semana', imagen: 'concepto-reparto',
    idea: 'No hay un reparto mejor que otro. Funciona el que te deja hacer tus series, apretando lo que toca, recuperado y sin fallar semanas.',
    pasos: [
      { imagen: 'concepto-reparto-cuatro', texto: 'Cuerpo entero, torso y pierna o un músculo cada día: todos sirven si llegas a tus series, aprietas, te recuperas y lo mantienes. El reparto solo es la forma de ordenar ese trabajo en los días que tienes.' },
      { imagen: 'concepto-reparto-dos-dias', texto: 'Las últimas series de una sesión muy larga salen peor: llegas cansado y la técnica se resiente. Si un músculo lleva más de unas diez series a la semana, repártelas en dos días.' },
      { imagen: 'concepto-reparto-descanso', texto: 'Un músculo necesita un par de días para estar listo otra vez, no una semana entera. Evita dos días seguidos de trabajo duro para el mismo músculo.' },
      { imagen: 'concepto-reparto-dias', texto: 'Al empezar, con dos o tres días de cuerpo entero se progresa muy bien. Si quieres más, cuatro de torso y pierna. Cinco o seis solo hacen falta cuando llevas años y necesitas más series de las que caben.' },
    ],
    porque: { imagen: 'concepto-reparto-balanza', texto: 'En un análisis de 25 estudios, entrenar un músculo una vez o varias a la semana dio el mismo crecimiento cuando las series eran las mismas. En otro, de 14 estudios con 392 personas, las rutinas de cuerpo entero y las divididas dieron la misma fuerza y el mismo músculo. Con más días, lo que cambia es que el trabajo cabe mejor.' },
    pregunta: { imagen: 'concepto-reparto-saltado', p: 'Me he saltado un día: ¿se me descuadra la semana?', r: 'No. Al músculo le da igual que sea lunes o jueves. Sigue con la sesión que tocaba y deja la última para la semana siguiente: la app te propondrá empezar por ella.' },
    fuentes: ['schoenfeld2019', 'ramoscampo2024'],
  },
  {
    // (3/12/2026) Del capítulo de carga y repeticiones; textos aprobados por Pelayo el 3/12/2026 (21:52)
    id: 'carga', numero: 20, titulo: 'Qué peso y cuántas repeticiones', imagen: 'concepto-carga',
    idea: 'Con pocas o con muchas repeticiones el músculo crece parecido, siempre que la serie acabe cerca de tu límite. Lo más práctico es moverte casi siempre entre 6 y 15.',
    pasos: [
      { imagen: 'concepto-carga-rango', texto: 'Los ejercicios grandes (sentadilla, press, peso muerto), de 6 a 10. Los pequeños y los de máquina o polea, de 10 a 15. Ahí se junta un peso que cuenta con poder calcular bien lo que te sobra.' },
      { imagen: 'concepto-carga-encontrar', texto: 'Para encontrar tu peso, empieza ligero y sube de serie en serie. Es el tuyo cuando acabas las repeticiones del plan y te sobran las que marca. No hace falta acertar a la primera.' },
      { imagen: 'concepto-carga-ajuste', texto: 'Ajusta sobre la marcha. Si la primera serie te ha costado bastante más de lo previsto, quita entre un 5 y un 10 %. Si te ha sobrado mucho, súbelo. El esfuerzo del plan es una zona, no una diana.' },
      { imagen: 'concepto-carga-extremos', texto: 'Las series muy largas (más de 15) cansan mucho y en ellas cuesta más saber cuánto te sobra; van bien en ejercicios pequeños o cuando una articulación se queja con más peso. Las muy cortas (menos de 6) sirven sobre todo para ganar fuerza máxima.' },
    ],
    porque: { imagen: 'concepto-carga-crece', texto: 'En un estudio de 12 semanas con 49 hombres entrenados, las series de 20 a 25 repeticiones hicieron crecer el músculo igual que las de 8 a 12, todas hasta el límite. Una revisión de 21 estudios encontró lo mismo: con cargas ligeras o pesadas el músculo crece parecido, pero la fuerza máxima sube más con las pesadas. Hay un suelo: con un peso muy ligero, el 20 % del máximo, el muslo creció menos de la mitad.' },
    pregunta: { imagen: 'concepto-carga-maximo', p: '¿Tengo que saber cuál es mi máximo a una repetición?', r: 'No. La app lo estima con las series que apuntas cada semana y lo ves en tu progreso. Probar tu máximo de verdad solo tiene sentido si compites o te hace ilusión, y siempre con alguien que te ayude.' },
    fuentes: ['morton2016', 'schoenfeld2017c', 'lasevicius2018', 'halperin2022'],
  },
  {
    // (3/12/2026) Del capítulo de descansos entre series; textos aprobados por Pelayo el 3/12/2026 (22:44)
    id: 'pausas', numero: 21, titulo: 'Cuánto descansar entre series', imagen: 'concepto-pausas',
    idea: 'Descansar poco no hace crecer más: te quita repeticiones en la serie siguiente. Descansa lo que necesites para que la próxima salga bien.',
    pasos: [
      { imagen: 'concepto-pausas-tipos', texto: 'Según el ejercicio. En los pequeños (curl, elevaciones laterales), de uno a dos minutos. En máquinas y ejercicios de varios músculos, de dos a tres. En los grandes con barra (sentadilla, press de banca, peso muerto), de tres a cinco.' },
      { imagen: 'concepto-pausas-reloj', texto: 'El reloj de la app es una guía. Si empiezas, síguelo: te ayuda a no correr y a no distraerte. Si un día necesitas más, alárgalo. Si la siguiente serie te sale igual de bien con menos, puedes acortarlo.' },
      { imagen: 'concepto-pausas-superserie', texto: 'Para ahorrar tiempo, junta dos ejercicios de músculos distintos y hazlos seguidos: mientras uno trabaja, el otro descansa. No juntes dos del mismo músculo ni metas ahí los grandes con barra.' },
      { imagen: 'concepto-pausas-ardor', texto: 'El ardor y el sudor no miden nada. En la sala de pesas buscas que cada serie cuente. Para gastar más o mejorar el fondo, el cardio, aparte.' },
    ],
    porque: { imagen: 'concepto-pausas-caida', texto: 'En un estudio con hombres entrenados, con descansos de un minuto o menos el peso y las repeticiones cayeron entre un 15 y un 55 % a lo largo de cinco series; con tres o cinco minutos se mantuvieron casi todas. En otro, de ocho semanas, descansar tres minutos dio más fuerza y más músculo en el muslo que descansar uno. Y una revisión de nueve estudios apunta a una pequeña ventaja de pasar del minuto, sin diferencias claras por encima del minuto y medio.' },
    pregunta: { imagen: 'concepto-pausas-tiempo', p: '¿Y si tengo poco tiempo?', r: 'Tienes dos salidas. Superseries de músculos distintos: en una revisión de 19 estudios dieron la misma fuerza y el mismo músculo en menos tiempo, aunque se hacen más duras. O acortar los descansos poco a poco: en un estudio de ocho semanas, bajarlos de dos minutos a treinta segundos de forma gradual dio el mismo resultado que mantenerlos.' },
    fuentes: ['ratamess2007', 'schoenfeld2016', 'singer2024', 'zhang2025', 'desouza2010'],
  },
  {
    // (3/12/2026) Del capítulo de técnicas avanzadas; textos aprobados por Pelayo el 3/12/2026 (23:07)
    id: 'avanzadas', numero: 22, titulo: 'Técnicas avanzadas: la guinda', imagen: 'concepto-avanzadas',
    idea: 'Alargar una serie más allá de su final no da más músculo que entrenar bien. Es un extra pequeño para quien ya lleva tiempo y progresa despacio.',
    pasos: [
      { imagen: 'concepto-avanzadas-quien', texto: 'Para quién. Si con lo básico sigues mejorando de mes en mes, no te hacen falta. Tienen sentido cuando llevas más de un año, la técnica te sale sola y un músculo o un ejercicio se te resiste.' },
      { imagen: 'concepto-avanzadas-donde', texto: 'Dónde. En la última serie de ese músculo y en ejercicios seguros: máquinas, poleas, mancuernas y ejercicios pequeños. Nunca en los grandes con barra.' },
      { imagen: 'concepto-avanzadas-cuales', texto: 'Cuáles. Parciales en estiramiento: cuando no sale otra completa, cuatro o cinco medias repeticiones desde abajo. Serie descendente: quita un 20-30 % y haz de tres a cinco más. Myo-reps: pausa de 15 a 20 segundos y de tres a cinco más, dos o tres veces.' },
      { imagen: 'concepto-avanzadas-cuanto', texto: 'Cuánto. Una técnica por músculo y sesión. Cansan mucho: si en la sesión siguiente te salen menos repeticiones, quítala. Nunca en semana de descarga ni con una molestia.' },
    ],
    porque: { imagen: 'concepto-avanzadas-estudios', texto: 'Una revisión de seis estudios con 142 personas no encontró diferencias de músculo entre las series descendentes y las normales, aunque algunas llevaron entre la mitad y un tercio del tiempo. Otra, de 23 estudios con gente que ya entrenaba, tampoco vio que las técnicas avanzadas, en conjunto, dieran más músculo. Y en un estudio de ocho semanas con 30 personas entrenadas, hacer la serie entera con medias repeticiones en la parte estirada dio el mismo músculo que el recorrido completo.' },
    pregunta: { imagen: 'concepto-avanzadas-impulso', p: '¿Y un poco de impulso al final?', r: 'Solo si ya dominas el ejercicio, y solo en jalones, remos, curl de bíceps y elevaciones laterales. Un balanceo pequeño para arrancar la repetición, bajando siempre con control, y solo en las dos o tres últimas. Si el músculo que buscas deja de ser el que trabaja, la serie ha terminado.' },
    fuentes: ['sodal2023', 'tsartsapakis2026', 'wolf2025'],
  },
  // (4/12/2026, capítulo de periodización, punto 1; textos aprobados por Pelayo el 4/12/2026 a las 10:02)
  {
    id: 'plan', numero: 23, titulo: 'El plan a meses vista', imagen: 'concepto-plan',
    idea: 'Entrenar bien es repetir semanas buenas. Un plan a meses vista solo las ordena: qué toca ahora, qué viene después y cuándo aflojar.',
    pasos: [
      { imagen: 'concepto-plan-escalas', texto: 'Piensa en tres tamaños. El año, o de aquí a una fecha que te importe, que se divide en etapas. El bloque, de uno a tres meses con un solo objetivo. Y la semana, que es donde entrenas. Cuanto más grande, menos detalle hace falta.' },
      { imagen: 'concepto-plan-bloque', texto: 'Un bloque son unas semanas en las que vas a más poco a poco (algo más de peso, una repetición, alguna serie) y, después, una semana suave. El siguiente empieza un poco por encima de donde empezó el anterior.' },
      { imagen: 'concepto-plan-fecha', texto: 'Si tienes una fecha (una prueba, un viaje, una boda), cuenta hacia atrás: primero la etapa larga de construir y, al final, la de afinar. Si lo que viene es una época con menos tiempo, aprovecha ahora y pasa después a lo mínimo que mantiene.' },
      { imagen: 'concepto-plan-primero', texto: 'Pon primero lo que más te importa: al principio de la semana, cuando estás más fresco, y al principio de la sesión. Lo demás se coloca alrededor.' },
    ],
    porque: { imagen: 'concepto-plan-porque', texto: 'Con las mismas series, quien organiza su entrenamiento por etapas gana algo más de fuerza que quien hace siempre lo mismo; en músculo no se ve diferencia. Por eso el plan va el último: ayuda, pero menos que entrenar lo suficiente, apretar y no faltar.' },
    pregunta: { imagen: 'concepto-plan-vida', p: 'Mi vida no es regular: ¿me sirve un plan?', r: 'Sí, si lo tratas como un mapa y no como un contrato. Mueve las fechas cuando haga falta y, en las épocas malas, baja a lo mínimo: mantener lo ganado cuesta mucho menos que ganarlo.' },
    fuentes: ['moesgaard2022'],
  },
  // (4/12/2026, capítulo de nutrición, cardio y suplementos, puntos 1 y 2; textos aprobados por Pelayo el 4/12/2026 a las 11:08)
  {
    id: 'comer', numero: 24, titulo: 'Comer para entrenar', imagen: 'concepto-comer',
    idea: 'No hace falta comer perfecto: hace falta acertar en dos o tres cosas y repetirlas.',
    pasos: [
      { imagen: 'concepto-comer-energia', texto: 'Manda la energía. Si comes más de lo que gastas durante semanas, ganas peso; si comes menos, lo pierdes. Para ganar músculo, un poco por encima; para perder grasa, un poco por debajo. Poco: los extremos se pagan.' },
      { imagen: 'concepto-comer-proteina', texto: 'Después, la proteína. Repartida en tres a cinco comidas, con una buena ración en cada una. Tu plan te dice cuánta; si no llevas plan, que no falte en ninguna comida.' },
      { imagen: 'concepto-comer-bascula', texto: 'La báscula baila. De un día para otro cambia el agua (la sal, los hidratos, el ciclo, el estrés), no la grasa. Pésate varios días y mira la media de la semana.' },
      { imagen: 'concepto-comer-flexible', texto: 'Sé flexible. Quedarte a 100 kcal de tu objetivo es clavarlo. Cuida las calorías y la proteína, y deja que lo demás se ajuste con comida de verdad: fruta, verdura, legumbre, pescado.' },
    ],
    porque: { imagen: 'concepto-comer-porque', texto: 'Las calorías y la proteína deciden casi todo lo que cambia tu cuerpo. El reparto entre hidratos y grasa, el número de comidas o la hora pesan mucho menos.' },
    pregunta: { imagen: 'concepto-comer-hora', p: '¿Tengo que comer justo después de entrenar?', r: 'No. Lo que cuenta es lo que comes en el día. Llega sin hambre y sin el estómago lleno, y come con normalidad después: con una comida dos o tres horas antes y otra en las horas siguientes vas servido.' },
    fuentes: ['morton2018', 'aragon2013', 'naharudin2020'],
  },
  {
    id: 'cardio', numero: 25, titulo: 'Cardio y suplementos, en su sitio', imagen: 'concepto-cardio',
    idea: 'Dos cosas que ayudan y que no son el centro: el cardio cuida tu salud y los suplementos rellenan huecos.',
    pasos: [
      { imagen: 'concepto-cardio-salud', texto: 'El cardio es salud, y no te quita músculo. Hecho con cabeza, no frena ni tu fuerza ni tu tamaño. Cuanto más sentado pases el día, más te conviene.' },
      { imagen: 'concepto-cardio-cuando', texto: 'Cuánto y cuándo. Suave (andar rápido, bici, elíptica), de dos a cinco ratos de media hora a una hora. Intenso, uno o dos a la semana y cortos. Mejor después de las pesas o en otro día; antes, solo diez minutos para calentar. Si bajan tu fuerza o tus ganas, quita cardio.' },
      { imagen: 'concepto-suplementos-lista', texto: 'La lista corta. Con respaldo de verdad hay tres: proteína en polvo (por comodidad), creatina (de 3 a 5 g al día, sin cargas ni descansos) y cafeína (poca, y no todos los días).' },
      { imagen: 'concepto-suplementos-seguro', texto: 'Un seguro, no un atajo. Un multivitamínico o un omega-3 solo tienen sentido si tu dieta deja huecos: no comes pescado, has quitado un grupo entero de alimentos o eres vegano. Con comida variada, no hacen falta.' },
    ],
    porque: { imagen: 'concepto-cardio-porque', texto: 'Sumar cardio a las pesas no reduce el músculo ni la fuerza máxima que ganas. Solo resta algo a los gestos explosivos, sobre todo si lo haces en la misma sesión.' },
    pregunta: { imagen: 'concepto-suplementos-pregunta', p: '¿Y por qué no está el que yo tomo?', r: 'Porque la lista de lo que funciona es corta. Si un suplemento no está aquí, o no hay pruebas suficientes o su efecto es demasiado pequeño para gastar en él. Antes que otro bote: dormir, comer y entrenar.' },
    fuentes: ['schumann2022'],
  },
];
// (capítulo de nutrición, punto 6) «Tu cardio, en una línea», al final de la ficha 25, con lo que contestó en su cuestionario de
// nutrición: trabajo sentado (y menos de 10.000 pasos), que le conviene; trabajo físico, que es opcional; si no, nada
export function lineaCardio({ trabajo = null, pasos = null } = {}) {
  if (trabajo === 'fisico') return 'Con un trabajo físico como el tuyo, el cardio extra es opcional.';
  if (trabajo === 'sentado' && !(Number(pasos) >= 10000)) return 'Con un trabajo sentado y los pasos que das, el cardio te conviene: empieza por dos ratos de media hora a la semana.';
  return null;
}
export const TODAS = [MARCO, ...FICHAS];
export const conceptoDe = (id) => TODAS.find((c) => c.id === id) || null;

// FBE Equipo: lo de cada una de las 9 primeras semanas (aprobado por Pelayo el 3/12/2026)
// (3/12/2026) «Cómo levantar el peso», en la semana 2 con «Calentar»; «Un plan que te guste» pasa a la 5 con «Recuperarte».
// «Elegir tus ejercicios», en la 3 con «Lo mínimo que funciona»; «Flexible, no rígido» pasa a la 8, que solo tenía una
// (3/12/2026, capítulo de esfuerzo) «Cuánto apretar», en la 4 con «Cómo saber si avanzas»; «Compárate contigo» pasa a una semana 9
// (3/12/2026, capítulo de sobrecarga progresiva) «Cómo progresar», en la 5 con «Recuperarte»; «Un plan que te guste» pasa a la 9
// (3/12/2026, capítulo de volumen) «Cuánto entrenar», en la 6 con «Objetivos»; «Hábitos» pasa a una semana 10
// (3/12/2026, capítulo de distribución) «Cómo repartir la semana», en la 7, detrás de «Cuánto entrenar»; «A buen ritmo» pasa a la 10
// (3/12/2026, capítulo de carga) «Qué peso y cuántas repeticiones», en la 8, la siguiente a «Cómo repartir la semana»; «Flexible» pasa a una semana 11
// (3/12/2026, capítulo de descansos) «Cuánto descansar entre series», en la 9, la siguiente a «Qué peso…»; «Un plan que te guste» pasa a la 11
// (3/12/2026, capítulo de técnicas avanzadas) «Técnicas avanzadas: la guinda», la última: en una semana 12, sola
// (4/12/2026, capítulo de periodización) «El plan a meses vista», detrás de ella, en la misma semana 12
export const SEMANAS_EQUIPO = [
  ['marco', 'seguro'], ['calentar', 'tecnica'], ['minimo', 'elegir'], ['avance', 'esfuerzo'],
  ['recuperar', 'progresar'], ['volumen', 'objetivos'], ['reparto', 'dias-malos'], ['carga', 'descarga'], ['pausas', 'compararte'], ['habitos', 'ritmo'], ['flexible', 'disfrutar'], ['avanzadas', 'plan'],
  // (capítulo de nutrición, cardio y suplementos) las dos últimas, en una semana 13
  ['comer', 'cardio'],
];
// FBE Esencial, una por semana: el orden de siempre con «Cómo levantar el peso» justo después de «Seguro y sin miedo» y
// «Elegir tus ejercicios», justo después de «Calentar»
// (y «Cuánto apretar», justo después de «Cómo levantar el peso»; y «Cómo progresar», después de «Cuánto apretar»)
export const ORDEN = ['marco', 'seguro', 'tecnica', 'esfuerzo', 'progresar', 'volumen', 'reparto', 'carga', 'pausas', 'calentar', 'elegir', 'disfrutar', 'minimo', 'flexible', 'avance', 'compararte', 'recuperar', 'objetivos', 'habitos', 'dias-malos', 'ritmo', 'descarga', 'avanzadas', 'plan', 'comer', 'cardio'];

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
