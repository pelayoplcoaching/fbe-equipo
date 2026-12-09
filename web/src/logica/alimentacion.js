// La entrada de la sección «Alimentación» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12 en el formulario, «Sí, a
// todo»; Doc «Protocolos FBE: el marco y el primero», sección «Alimentación: la entrada y seis protocolos (págs. 338-418)»).
// No es un protocolo que se activa: tu plato (con tu ración de proteína), lo que sabemos (con su sello y su fuente), lo que se
// dice revisado, cuándo consultar antes, sus preguntas y sus fuentes. Regla de fondo: si llevas plan de comida, tu plan manda;
// nada de aquí cambia calorías ni macros. Las cifras, las de la app: la ración de proteína por comida del plan (sin plan,
// 0,4 g por kilo, la regla R21 de logica/nutricion-motor.js) y la fibra de 25 g (EFSA).
// Sin nombres del libro ni de su autor; las fuentes, comprobadas en PubMed el 9/12/2026.
// La ración por comida sin plan: 0,4 g por kilo (la regla R21; la misma cifra que PROTEINA_TOMA de logica/nutricion-motor.js, que
// no se importa para no arrastrar el motor a este trozo: lo comprueba la prueba)
export const PROTEINA_TOMA = 0.4;

export const ENTRADA_ALIMENTACION = 'No hace falta comer perfecto: unos pocos hábitos, repetidos cada día, hacen casi todo el trabajo. Si llevas plan de comida, tu plan manda: esto te ayuda a cumplirlo.';
export const PLAN_MANDA = 'Si llevas plan de comida, tu plan manda: el plato te ayuda a cumplirlo.';

// ---------------------------------------------------------------- tu ración de proteína
// La de tu plan (la que guarda Esencial, proteina_toma_g; si solo trae el total, el total entre tus comidas, como el motor:
// nunca por debajo de 0,4 g por kilo si sabemos tu peso); sin plan, 0,4 g por kilo de tu último peso. Redondeada a 5 g.
// Devuelve { g, de: 'plan' | 'peso' } o null si no hay de dónde sacarla.
const r5 = (x) => Math.round(x / 5) * 5;
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export function racionProteina({ plan = null, kg = null, tomas = null } = {}) {
  const peso = num(kg) > 0 ? num(kg) : null;
  const porPeso = peso ? r5(PROTEINA_TOMA * peso) : null;
  const toma = num(plan?.proteina_toma_g);
  if (toma > 0) return { g: r5(toma), de: 'plan' };
  const total = num(plan?.proteina_g);
  if (total > 0) {
    const n = num(tomas) >= 2 && num(tomas) <= 6 ? num(tomas) : 4;
    return { g: Math.max(r5(total / n), porPeso || 0), de: 'plan' };
  }
  return porPeso ? { g: porPeso, de: 'peso' } : null;
}
// «Tu ración: 35 g de proteína» (sin peso, «una ración generosa»), con de dónde sale debajo
export const textoRacion = (r) => (r ? `${r.g} g de proteína` : 'una ración generosa');
export const notaRacion = (r) => (!r ? 'En cada comida. Con tu peso apuntado, sale en gramos: 0,4 g por kilo.' : r.de === 'plan' ? 'En cada comida: la de tu plan de comida.' : 'En cada comida: 0,4 g por kilo, con tu último peso.');

// ---------------------------------------------------------------- tu plato
// Dos versiones (un día normal y uno de entreno duro). partes: [id, fracción del plato, título, texto, protocolo]
export const PLATOS = {
  normal: {
    titulo: 'Un día normal', img: 'alimentacion-plato',
    partes: [
      ['verdura', 0.5, 'Medio plato de verdura', 'Cruda, al horno, en crema o en guiso.', 'verdura'],
      ['proteina', 0.25, 'Un cuarto de proteína', null, 'proteina'],
      ['hidratos', 0.25, 'Un cuarto de hidratos sin procesar', 'Arroz, patata, legumbre o pan de verdad.', 'comida-real'],
    ],
  },
  entreno: {
    titulo: 'Día de entreno duro', img: 'alimentacion-plato-entreno',
    partes: [
      ['verdura', 0.4, 'Algo menos de verdura', 'Que siga habiendo, cruda o cocinada.', 'verdura'],
      ['proteina', 0.25, 'Un cuarto de proteína', null, 'proteina'],
      ['hidratos', 0.35, 'Algo más de hidratos sin procesar', 'Arroz, patata, legumbre o pan de verdad: reponen lo que has gastado.', 'comida-real'],
    ],
  },
};
// Lo que va junto al plato, en los dos días
export const JUNTO_AL_PLATO = [['oliva', 'Aceite de oliva para cocinar y aliñar'], ['agua', 'Agua para beber'], ['verdura', 'Fruta de postre o entre horas']];
// Las fuentes del plato: el reparto, la ración y más hidratos los días de entreno duro
export const FUENTES_PLATO = [
  ['AESAN 2022', 'Recomendaciones dietéticas sostenibles y de actividad física para la población española (guía)', 'https://www.aesan.gob.es/AECOSAN/web/noticias_y_actualizaciones/noticias/2022/recomendaciones_dieteticas.htm'],
  ['Schoenfeld y Aragon, J Int Soc Sports Nutr 2018', 'Cuánta proteína por comida (revisión)', '10.1186/s12970-018-0215-1'],
  ['Thomas y cols., Med Sci Sports Exerc 2016', 'Nutrición y rendimiento deportivo (posicionamiento)', 'pmid:26891166'],
];

// ---------------------------------------------------------------- lo que sabemos (seis tarjetas que se abren)
export const SABEMOS_ALI = [
  { id: 'calorias', titulo: 'Para el peso, mandan las calorías', img: 'ali-calorias', icono: 'bascula', sello: 'solida',
    texto: 'En un año, una dieta baja en grasa y otra baja en hidratos adelgazaron lo mismo (609 personas). Los fármacos para adelgazar funcionan por lo mismo: quitan el hambre y se come menos. Lo que comes decide cuánta hambre pasas y tu salud.',
    fuentes: [['Gardner y cols., JAMA 2018', 'Baja en grasa frente a baja en hidratos durante un año (ensayo DIETFITS, 609 personas)', '10.1001/jama.2018.0245']] },
  { id: 'proteina', titulo: 'La proteína sacia y cuida el músculo', img: 'ali-proteina', icono: 'proteina', sello: 'solida',
    texto: 'Junto a la fuerza, más proteína dio más músculo y fuerza, hasta unos 1,6 g por kilo y día de media. Y es lo que más sacia.',
    fuentes: [['Morton y cols., Br J Sports Med 2018', 'Proteína y entrenamiento de fuerza (metaanálisis de 49 ensayos)', '10.1136/bjsports-2017-097608'],
      ['Leidy y cols., Am J Clin Nutr 2015', 'La proteína, el hambre y el peso (revisión)', '10.3945/ajcn.114.084038']],
    ir: [['protocolo', 'proteina', 'Proteína en cada comida']] },
  { id: 'ultraprocesados', titulo: 'Lo ultraprocesado hace comer de más', img: 'ali-ultraprocesados', icono: 'alerta', sello: 'prometedora',
    texto: 'En un ensayo muy controlado, con comida ultraprocesada comieron unas 500 kcal más al día sin darse cuenta y ganaron casi un kilo en dos semanas. Los estudios de observación lo ligan a más problemas de corazón, diabetes y ansiedad.',
    fuentes: [['Hall y cols., Cell Metab 2019', 'Comida ultraprocesada y comer de más (ensayo, 20 personas)', '10.1016/j.cmet.2019.05.008'],
      ['Lane y cols., BMJ 2024', 'Ultraprocesados y salud (revisión de metaanálisis)', '10.1136/bmj-2023-077310']],
    ir: [['protocolo', 'comida-real', 'Comida de verdad, casi siempre']] },
  { id: 'fibra', titulo: 'La fibra, cuanta más, mejor', img: 'ali-fibra', icono: 'verdura', sello: 'solida',
    texto: 'Con 25-29 g de fibra al día, un 15-30 % menos de mortalidad, infartos, ictus, diabetes tipo 2 y cáncer de colon; más aún parece mejor.',
    fuentes: [['Reynolds y cols., Lancet 2019', 'Calidad de los hidratos, fibra y salud (metaanálisis)', '10.1016/S0140-6736(18)31809-9']],
    ir: [['protocolo', 'verdura', 'Medio plato de verdura y fruta entera']] },
  { id: 'oliva', titulo: 'Aceite de oliva y frutos secos cuidan el corazón', img: 'ali-oliva', icono: 'escudo', sello: 'solida',
    texto: 'En España, 7.447 personas con riesgo alto: con dieta mediterránea y aceite de oliva virgen extra o frutos secos, un 30 % menos de infartos, ictus y muertes del corazón que con una dieta baja en grasa.',
    fuentes: [['Estruch y cols., N Engl J Med 2018', 'Dieta mediterránea con aceite de oliva o frutos secos (ensayo PREDIMED, 7.447 personas)', '10.1056/NEJMoa1800389']],
    ir: [['protocolo', 'oliva', 'Aceite de oliva y grasas buenas']] },
  { id: 'cabeza', titulo: 'Lo que comes también pesa en la cabeza', img: 'ali-cabeza', icono: 'enfoque', sello: 'prometedora',
    texto: 'En personas con depresión, mejorar la dieta con ayuda de una dietista, junto a su tratamiento, mejoró el ánimo más que el apoyo social en 12 semanas (67 personas). Es un ensayo pequeño: ayuda, no sustituye al tratamiento.',
    fuentes: [['Jacka y cols., BMC Med 2017', 'Mejorar la dieta en la depresión (ensayo SMILES, 67 personas)', '10.1186/s12916-017-0791-y']] },
];

// ---------------------------------------------------------------- lo que se dice, revisado
// [dicho, veredicto, por qué, fuente | lista de fuentes]
export const VEREDICTOS_ALI = { falso: ['Falso', 'alerta'], sano: ['Falso en riñones sanos', 'alerta'], matiz: ['Con matiz', 'aviso'] };
export const DICHOS_ALI = [
  ['«Solo aprovechas 30 g de proteína por comida»', 'falso', 'Tu cuerpo la aprovecha casi toda: con 100 g de una vez, el músculo siguió fabricando más de 12 horas. Repartirla ayuda, pero no se tira.',
    ['Trommelen y cols., Cell Rep Med 2023', '100 g de proteína de una vez', '10.1016/j.xcrm.2023.101324']],
  ['«Mucha proteína daña el riñón»', 'sano', 'En 28 ensayos con gente sana, más proteína no empeoró el riñón. Si tienes enfermedad del riñón, la cantidad la decide tu médico.',
    [['Devries y cols., J Nutr 2018', 'Más proteína y el riñón en gente sana (metaanálisis de 28 ensayos)', '10.1093/jn/nxy197'], ['Ikizler y cols. (KDOQI), Am J Kidney Dis 2020', 'Nutrición en la enfermedad renal crónica (guía)', '10.1053/j.ajkd.2020.05.006']]],
  ['«Comer cinco veces al día acelera el metabolismo»', 'falso', 'Con las mismas calorías, gastas lo mismo en tres comidas que en seis. Come las veces que te vengan bien.',
    ['Bellisle y cols., Br J Nutr 1997', 'Cuántas comidas al día y el gasto (revisión)', '10.1079/bjn19970104']],
  ['«El ayuno intermitente adelgaza más»', 'matiz', 'Con las mismas calorías, comer en ocho horas adelgazó igual que repartirlas en el día (un año, 139 personas). Funciona si te ayuda a comer menos, no por la hora.',
    ['Liu y cols., N Engl J Med 2022', 'Comer en ocho horas frente a contar calorías (ensayo de un año, 139 personas)', '10.1056/NEJMoa2114833']],
  ['«Los hidratos engordan»', 'matiz', 'Engorda comer más de lo que gastas: en un año, bajar hidratos o bajar grasa adelgazó lo mismo. Lo que hace comer de más es la harina, la grasa y el azúcar juntos de lo ultraprocesado.',
    ['Gardner y cols., JAMA 2018', 'Baja en grasa frente a baja en hidratos durante un año (ensayo DIETFITS, 609 personas)', '10.1001/jama.2018.0245']],
  ['«A partir de los 30, el metabolismo se hunde»', 'falso', 'A igualdad de músculo, lo que gasta el cuerpo se mantiene de los 20 a los 60 años. Lo que baja antes es cuánto te mueves y cuánto músculo tienes.',
    ['Pontzer y cols., Science 2021', 'Lo que gasta el cuerpo a lo largo de la vida', '10.1126/science.abe5017']],
  ['«Hay que beber ocho vasos de agua al día»', 'matiz', 'No hay estudio detrás de los ocho vasos. La referencia europea: unos 2 litros de agua al día en mujeres y 2,5 en hombres, contando la de la comida; con calor y entreno, más.',
    [['Valtin, Am J Physiol Regul Integr Comp Physiol 2002', '¿Ocho vasos de agua al día? (revisión)', '10.1152/ajpregu.00365.2002'], ['EFSA, EFSA Journal 2010', 'Valores de referencia del agua (guía europea)', '10.2903/j.efsa.2010.1459']]],
  ['«El café deshidrata»', 'falso', 'En quien lo toma a diario, cuatro cafés hidrataron igual que cuatro vasos de agua.',
    ['Killer y cols., PLoS One 2014', 'El café no deshidrata (ensayo, 50 hombres)', '10.1371/journal.pone.0084154']],
  ['«El zumo natural es como comer fruta»', 'falso', 'La fruta entera se asocia a menos diabetes; el zumo, a más. Sin fibra, el azúcar entra de golpe.',
    [['Muraki y cols., BMJ 2013', 'Fruta entera, zumo y diabetes tipo 2 (tres cohortes)', '10.1136/bmj.f5001'], ['Imamura y cols., BMJ 2015', 'Bebidas azucaradas, zumos y diabetes tipo 2 (metaanálisis)', '10.1136/bmj.h3576']]],
  ['«Los aceites de semillas son tóxicos»', 'falso', 'No hay pruebas de eso: cambiar grasa saturada por ellos se asocia a menos infartos. Aun así, el de oliva virgen extra es el primero de la lista.',
    ['Farvid y cols., Circulation 2014', 'Ácido linoleico (aceites de semillas) y corazón (metaanálisis)', '10.1161/CIRCULATIONAHA.114.010236']],
];

// ---------------------------------------------------------------- cuándo consultar antes (para toda la sección)
export const CONSULTAR_ALI = [
  'Si tienes o has tenido un trastorno de la conducta alimentaria (anorexia, bulimia, atracones): háblalo con tu equipo antes de seguir pautas de comida; contar, pesar o dividir la comida en «buena» y «mala» puede hacerte daño.',
  'Enfermedad del riñón: la proteína, el potasio y el agua los marca tu médico.',
  'Diabetes con insulina u otras pastillas que bajan el azúcar: si cambias mucho lo que comes, puede bajarte demasiado; avísale.',
  'Anticoagulantes como el acenocumarol (Sintrom) o la warfarina: no quites la verdura verde, pero cómela en cantidad parecida cada día.',
  'Insuficiencia cardíaca, cirrosis o si te han dicho que limites los líquidos o la sal.',
  'Embarazo: pescado sí, pero sin los de mucho mercurio, y nada crudo sin congelar.',
];

// ---------------------------------------------------------------- preguntas de la entrada: [pregunta, respuesta, ir]
// ir: [tipo, id, texto]; tipo 'protocolo', 'seccion' o 'pantalla' (otra pestaña de la app: 'suplementos')
export const PREGUNTAS_ALI = [
  ['¿Y si llevo plan de comida?', 'Tu plan manda. Estos hábitos te ayudan a cumplirlo: no cambian tus calorías ni tus macros.', null],
  ['¿Tengo que contar calorías?', 'Para estos hábitos, no. Si quieres cambiar tu peso, las calorías mandan: para eso está tu plan.', null],
  ['¿A qué hora como?', 'A horas parecidas cada día y sin picar por obligación. La última comida, dos o tres horas antes de acostarte: cenar justo antes da más ardor y peor sueño. Tras un entreno duro, una comida con proteína e hidratos en las horas siguientes.', null],
  ['¿Y los suplementos?', 'Tienes la lista corta en la app, con lo que sirve de cada uno, cuánto y cuándo.', ['pantalla', 'suplementos', 'Ver la lista de suplementos']],
  ['¿Y el alcohol?', 'Cuenta en tus calorías (unas 100 por bebida) y empeora el sueño: cuanto menos, mejor.', ['protocolo', 'alcohol-sueno', 'Sin alcohol ni cannabis para dormir']],
  ['¿Y si como fuera o viajo?', 'Plancha, guiso, pescado o ensalada, y empieza por la verdura y la proteína. Una comida fuera no rompe nada.', null],
];

// Para escuchar (vídeos de Pelayo): [título, de quién y dónde, enlace, tipo]
export const ESCUCHAR_ALI = [
  ['Deja de obsesionarte con la báscula (haz esto mejor)', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=mu9V_Dqa-QA', 'video'],
  ['Antes de probar el Ozempic mira este vídeo', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=OGkpWToqQhA', 'video'],
];

// Las fuentes de la entrada (las de las tarjetas y los dichos, más las del plato y las preguntas), sin repetir
export const FUENTES_ALI = (() => {
  const todas = [
    ...SABEMOS_ALI.flatMap((x) => x.fuentes),
    ...DICHOS_ALI.flatMap(([, , , f]) => (Array.isArray(f[0]) ? f : [f])),
    ...FUENTES_PLATO,
    ['Fujiwara y cols., Am J Gastroenterol 2005', 'Cenar cerca de acostarse y el reflujo (estudio de casos y controles)', 'pmid:16393212'],
  ];
  const vistos = new Set();
  return todas.filter(([, , id]) => !vistos.has(id) && (vistos.add(id), true));
})();
// Una fuente o una lista de fuentes (los dichos llevan una u otra)
export const fuentesDichoAli = (f) => (!f ? [] : Array.isArray(f[0]) ? f : [f]);

// ---------------------------------------------------------------- «¿Es ultraprocesado?» (grupos NOVA de Open Food Facts)
export const NOVA = {
  1: ['Sin procesar o poco procesado', 'Como sale de la naturaleza o casi: fruta, verdura, carne, pescado, huevos, legumbre, leche, arroz.', 'ok'],
  2: ['Ingrediente de cocina', 'Aceite, mantequilla, sal, azúcar o vinagre: para cocinar, no para comer solo.', 'morado'],
  3: ['Procesado', 'Un alimento con algo de sal, azúcar o aceite: conservas, quesos, pan de panadería, frutos secos tostados con sal.', 'aviso'],
  4: ['Ultraprocesado', 'Hecho con ingredientes de industria y listo para comer: de vez en cuando.', 'alerta'],
};
export function textoNova(n) {
  const k = Number(n);
  return NOVA[k] ? { grupo: k, titulo: NOVA[k][0], texto: NOVA[k][1], tono: NOVA[k][2] } : null;
}
// Sin grupo en Open Food Facts: el paso 4 de «Comida de verdad, casi siempre»
export const SIN_NOVA = 'Open Food Facts aún no lo ha clasificado. Mira la etiqueta: si la lista es larga, lleva cosas que no tendrías en tu cocina o el azúcar sale entre los primeros, es ultraprocesado.';
