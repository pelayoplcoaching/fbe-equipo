// La entrada de la sección «Motivación y concentración» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12, «Visto bueno a
// todo»; Doc «Protocolos FBE: el marco y el primero», sección «Motivación y concentración: la entrada y dos protocolos (págs.
// 481-561)»). No es un protocolo que se activa: cómo se aprende algo difícil (cinco pasos que llevan a los protocolos que ya
// hay), lo que sabemos (con su sello y su fuente), lo que se dice revisado, sus preguntas, cuándo consultar antes, para
// escuchar y sus fuentes. No se guarda nada.
// Fuera, a propósito: la nicotina como ayuda (va como dicho: no compensa), los fármacos y suplementos para rendir, la
// respiración rápida con apnea, los nombres de marcas, de expertos y del libro, y los datos de animales.
// Las fuentes, comprobadas en PubMed (o en su web oficial) el 9/12/2026.
import { protocolosDe } from './protocolos.js';

export const ENTRADA_MOT = 'Concentrarte en algo difícil cuesta a todo el mundo: esa incomodidad es normal y es parte de aprender. Aquí tienes cómo preparar un rato de concentración de verdad y cómo convertir lo que quieres en un plan que se cumple.';

// ---------------------------------------------------------------- las fuentes (cada una, una vez)
const DUNLOSKY = ['Dunlosky y cols., Psychol Sci Public Interest 2013', 'Diez técnicas de estudio, comparadas: ponerte a prueba y repartir el repaso, las mejores (revisión)', '10.1177/1529100612453266'];
const CHANG = ['Chang y cols., Brain Res 2012', 'Una sesión de ejercicio y la mente de después (metaanálisis de 79 estudios)', '10.1016/j.brainres.2012.02.068'];
const LUDYGA = ['Ludyga y cols., Psychophysiology 2016', 'Ejercicio aeróbico moderado y concentración, por edades (metaanálisis de 40 estudios)', '10.1111/psyp.12736'];
const NEWBURY = ['Newbury y cols., Psychol Bull 2021', 'No dormir antes o después de aprender y la memoria (metaanálisis)', '10.1037/bul0000348'];
const STOTHART = ['Stothart y cols., J Exp Psychol Hum Percept Perform 2015', 'Los avisos del móvil distraen aunque no los mires (experimento)', '10.1037/xhp0000100'];
const GOLLWITZER = ['Gollwitzer y Sheeran, Adv Exp Soc Psychol 2006', 'Planes «si pasa esto, haré esto» y metas cumplidas (metaanálisis de 94 estudios)', '10.1016/S0065-2601(06)38002-1'];
const BELANGER = ['Bélanger-Gravel y cols., Health Psychol Rev 2013', 'Planes «si pasa esto, haré esto» y actividad física (metaanálisis de 26 estudios)', '10.1080/17437199.2011.560095'];
const LALLY = ['Lally y cols., Eur J Soc Psychol 2010', 'Cuánto se tarda en coger un hábito (96 personas)', '10.1002/ejsp.674'];
const METCALFE = ['Metcalfe, Annu Rev Psychol 2017', 'Equivocarse al intentarlo, y corregirlo, ayuda a aprender (revisión)', '10.1146/annurev-psych-010416-044022'];
const PIETSCHNIG = ['Pietschnig y cols., Intelligence 2010', 'El «efecto Mozart», revisado (metaanálisis de 39 estudios)', '10.1016/j.intell.2010.03.001'];
const VASILEV = ['Vasilev y cols., Perspect Psychol Sci 2018', 'Ruido, voces y música al leer (metaanálisis de 65 estudios)', '10.1177/1745691617747398'];
const HAGGER = ['Hagger y cols., Perspect Psychol Sci 2016', 'La voluntad que se gasta, repetida en 23 laboratorios (2.141 personas)', '10.1177/1745691616652873'];
const VOHS = ['Vohs y cols., Psychol Sci 2021', 'La voluntad que se gasta, repetida en 36 laboratorios (3.531 personas)', '10.1177/0956797621989733'];
const INGENDOH = ['Ingendoh y cols., PLoS One 2023', 'Sonidos binaurales y actividad del cerebro (revisión sistemática de 14 estudios)', '10.1371/journal.pone.0286023'];
const GARCIA = ['Garcia-Argibay y cols., Psychol Res 2019', 'Sonidos binaurales, memoria y atención (metaanálisis de 22 estudios)', '10.1007/s00426-018-1066-8'];
const RUIZ = ['Ruiz Pardo y Minda, Acta Psychol 2022', 'El móvil en la mesa: al repetir el experimento, no restó (réplica)', '10.1016/j.actpsy.2022.103717'];
const BOTTGER = ['Böttger y cols., Behav Sci 2023', 'El móvil cerca y la mente (metaanálisis de 22 estudios)', '10.3390/bs13090751'];
const HEISHMAN = ['Heishman y cols., Psychopharmacology 2010', 'La nicotina y la atención en el laboratorio (metaanálisis de 41 estudios)', '10.1007/s00213-010-1848-1'];
const BENOWITZ = ['Benowitz, N Engl J Med 2010', 'Adicción a la nicotina (revisión)', '10.1056/NEJMra0809890'];
const BENOWITZ_CV = ['Benowitz y Burbank, Trends Cardiovasc Med 2016', 'La nicotina y el corazón (revisión)', '10.1016/j.tcm.2016.03.001'];
const ROBERTS = ['Roberts y cols., Eur Neuropsychopharmacol 2020', 'Fármacos para rendir en personas sanas: efectos pequeños (metaanálisis de 47 estudios)', '10.1016/j.euroneuro.2020.07.002'];
const ILIEVA = ['Ilieva y cols., J Cogn Neurosci 2015', 'Estimulantes de receta en personas sanas: efecto modesto (metaanálisis de 48 estudios)', '10.1162/jocn_a_00776'];
const EFSA = ['EFSA, EFSA Journal 2015', 'Cuánta cafeína es segura (opinión científica europea)', '10.2903/j.efsa.2015.4102'];
const AESAN = ['AESAN 2024', 'Recomendaciones de consumo de bebidas energéticas', 'https://www.aesan.gob.es/actualidad/campanyas-seguridad-alimentaria/recomendaciones_de_consumo_de_bebidas_energeticas'];
// las de las preguntas
const BASSO = ['Basso y cols., Behav Brain Res 2019', '13 minutos al día de meditación guiada mejoraron el ánimo, la atención y la memoria a las 8 semanas, no a las 4, frente a escuchar un pódcast (ensayo)', '10.1016/j.bbr.2018.08.023'];
const JAMES = ['James y Rogers, Psychopharmacology 2005', 'El café a diario: buena parte de lo que se nota es quitarse el bajón de no tomarlo (revisión)', '10.1007/s00213-005-0084-6'];
const CAMFIELD = ['Camfield y cols., Nutr Rev 2014', 'La teanina del té con cafeína y la atención de las horas siguientes (metaanálisis de 11 ensayos)', '10.1111/nure.12120'];
const LEE = ['Lee y cols., JAMA Netw Open 2021', 'La alfa-GPC y el ictus a 10 años (estudio de registros, 12 millones de personas)', '10.1001/jamanetworkopen.2021.36008'];
const BOYD = ['Boyd y cols., MMWR 2015', 'Ahogamientos por respirar rápido y aguantar la respiración bajo el agua', 'pmid:25996093'];

// ---------------------------------------------------------------- cómo se aprende algo difícil (cinco pasos, en orden)
// [id, título, texto, icono, ir: [[tipo, id, texto]]] (tipo 'protocolo' o 'seccion')
export const APRENDER = [
  ['despierta', 'Despierta el cuerpo', 'Llega despejado: duerme lo tuyo, sal a la luz o muévete un poco antes de empezar.', 'sol',
    [['protocolo', 'caminar', 'Caminar cada día'], ['protocolo', 'luz-manana', 'Luz natural por la mañana'], ['protocolo', 'descanso-guiado', 'Descanso guiado sin dormir']]],
  ['una', 'Una sola cosa', 'Elige una tarea, deja el móvil en otro sitio y quita los avisos. Distraerte es normal: date cuenta y vuelve.', 'enfoque',
    [['protocolo', 'concentracion', 'Un bloque de concentración'], ['protocolo', 'meditar', 'Meditar cinco minutos']]],
  ['mas-alla', 'Un poco más allá', 'Trabaja justo por encima de lo que ya dominas. Equivocarte al intentarlo de verdad es la señal de que estás aprendiendo.', 'progreso', []],
  ['prueba', 'Ponte a prueba', 'Al acabar, cierra los apuntes y saca de memoria lo principal: escríbelo, explícalo o hazte preguntas. Y vuelve a ello otro día.', 'documento', []],
  ['duerme', 'Duerme sobre ello', 'Lo que aprendes se asienta mientras duermes: dormir bien la noche de antes y la de después cuenta.', 'sueno',
    [['protocolo', 'horario-sueno', 'Horario fijo para dormir'], ['seccion', 'sueno', 'Sueño']]],
];
export const FUENTES_APRENDER = [DUNLOSKY, METCALFE, NEWBURY];

// ---------------------------------------------------------------- lo que sabemos (seis tarjetas que se abren)
export const SABEMOS_MOT = [
  { id: 'examen', titulo: 'Ponerte a prueba vale más que releer', img: 'mot-examen', icono: 'documento', sello: 'solida',
    texto: 'Una revisión de diez técnicas de estudio dio la nota más alta a dos: ponerte a prueba de memoria, sin mirar, y repartir el repaso en varios días. Releer y subrayar sacaron la más baja.',
    fuentes: [DUNLOSKY], ir: [['protocolo', 'concentracion', 'Un bloque de concentración']] },
  { id: 'mover', titulo: 'Moverte despeja la cabeza un rato', img: 'mot-mover', icono: 'pasos', sello: 'prometedora',
    texto: 'Juntando 79 estudios, una sesión de ejercicio mejoró un poco la atención y la memoria del rato siguiente. En otros 40, con ejercicio aeróbico moderado, se notó más en niños y en mayores. Es un efecto pequeño: suma, no hace milagros.',
    fuentes: [CHANG, LUDYGA], ir: [['protocolo', 'caminar', 'Caminar cada día']] },
  { id: 'dormir', titulo: 'Sin dormir, se aprende peor', img: 'mot-dormir', icono: 'sueno', sello: 'solida',
    texto: 'Juntando muchos estudios, pasar la noche sin dormir antes de aprender algo empeoró bastante lo que se recordaba después. Quedarse sin dormir la noche siguiente, algo menos.',
    fuentes: [NEWBURY], ir: [['protocolo', 'horario-sueno', 'Horario fijo para dormir']] },
  { id: 'aviso', titulo: 'Cada aviso te saca de la tarea', img: 'mot-aviso', icono: 'movil', sello: 'prometedora',
    texto: 'En una prueba de atención, recibir un aviso en el móvil, aunque no se mirara, hizo cometer más errores: casi tanto como usarlo.',
    fuentes: [STOTHART], ir: [['protocolo', 'concentracion', 'Un bloque de concentración']] },
  { id: 'plan', titulo: 'Un plan «si pasa esto, haré esto» ayuda a cumplir', img: 'mot-plan', icono: 'diana', sello: 'solida',
    texto: 'Juntando 94 estudios con más de 8.000 personas, decidir de antemano qué harás, cuándo y cómo ayudó a cumplir bastante más que solo proponérselo. Con el ejercicio, el efecto fue más pequeño, pero se mantuvo con el tiempo.',
    fuentes: [GOLLWITZER, BELANGER], ir: [['protocolo', 'meta-plan', 'Meta, obstáculo y plan']] },
  { id: 'habito', titulo: 'Un hábito tarda más de 21 días', img: 'mot-habito', icono: 'calendario', sello: 'prometedora',
    texto: 'En 96 personas que repitieron cada día algo nuevo, como beber agua con la comida o correr un rato antes de cenar, hacerlo sin pensar costó unos 66 días: entre 18 y 254, según la persona y lo que fuera. Saltarse un día suelto no cambió nada.',
    fuentes: [LALLY], ir: [['protocolo', 'meta-plan', 'Meta, obstáculo y plan']] },
];

// ---------------------------------------------------------------- lo que se dice, revisado
// [dicho, veredicto, por qué, fuente | lista de fuentes]
export const VEREDICTOS_MOT = { falso: ['Falso', 'alerta'], pruebas: ['Sin pruebas claras', 'aviso'], matiz: ['Con matiz', 'aviso'], nocompensa: ['No compensa', 'alerta'] };
export const DICHOS_MOT = [
  ['«Un hábito se coge en 21 días»', 'falso', 'Suele costar más y varía mucho: en un estudio, entre 18 y 254 días, unos 66 de media. Y fallar un día suelto no te hace empezar de cero.', LALLY],
  ['«Releer y subrayar es la mejor forma de estudiar»', 'falso', 'Es de lo que menos rinde. Funciona mucho mejor ponerte a prueba sin mirar y repasar en días distintos.', DUNLOSKY],
  ['«Poner música clásica a los niños los hace más listos»', 'falso', 'Juntando 39 estudios con más de 3.000 personas, la música clásica no hizo a nadie más listo: lo poco que se vio pasaba igual con otra música. Que la escuchen si les gusta, sin esperar más.', PIETSCHNIG],
  ['«Con música se concentra uno mejor»', 'matiz', 'Para leer o estudiar, lo mejor es el silencio: el ruido, las voces y la música distraen un poco, sobre todo las canciones con letra. Si pones algo, que sea sin letra.', VASILEV],
  ['«La fuerza de voluntad es un depósito que se gasta»', 'pruebas', 'Al repetir los experimentos que lo sostenían, en 23 laboratorios con 2.141 personas y después en 36 con 3.531, el efecto casi desapareció. Cansarte es real; que la voluntad se agote como un depósito, no está claro.', [HAGGER, VOHS]],
  ['«Los sonidos binaurales ponen tu cerebro en modo concentración»', 'pruebas', 'De 14 estudios que midieron la actividad del cerebro, 8 no vieron el cambio que se promete. Otros, pequeños y muy distintos entre sí, vieron alguna mejora en memoria y atención. Si te gustan, no hacen daño; no esperes milagros.', [INGENDOH, GARCIA]],
  ['«Con el móvil en la mesa, aunque no lo mires, rindes menos»', 'matiz', 'Un estudio famoso lo vio, pero al repetirlo tal cual no salió; juntando 22 estudios sale algo, pero muy desigual. Lo que sí está claro es que los avisos te sacan de la tarea: lejos y en silencio, mejor.', [RUIZ, BOTTGER, STOTHART]],
  ['«Un poco de nicotina, en chicle o en bolsita, ayuda a concentrarse aunque no fumes»', 'nocompensa', 'En el laboratorio mejora algo la atención, pero engancha mucho y sube el pulso y la tensión, peor aún si tienes algo de corazón. Si fumas y quieres dejarlo, los chicles y los parches son un tratamiento: con tu médico o tu farmacéutico.', [HEISHMAN, BENOWITZ, BENOWITZ_CV]],
  ['«Las pastillas para el TDAH o para no dormirse hacen rendir más a cualquiera»', 'nocompensa', 'En personas sanas mejoran poco y en pocas cosas, y la sensación de rendir más es mayor que la mejora. Tienen efectos secundarios (quitan sueño, ponen nervioso, aceleran el pulso) y pueden enganchar. Solo con receta y para lo que se recetan.', [ROBERTS, ILIEVA]],
  ['«Las bebidas energéticas te ponen a tope para estudiar o trabajar»', 'matiz', 'Lo que hacen lo hace su cafeína, a veces mucha por lata, y suelen llevar mucho azúcar. Cuenta esa cafeína en tu total del día. No se recomiendan a niños, en el embarazo ni en la lactancia.', [EFSA, AESAN]],
];

// ---------------------------------------------------------------- preguntas de la entrada: [pregunta, respuesta, ir]
// ir: lista de [tipo, id, texto] (tipo 'protocolo' o 'seccion'), o null
export const PREGUNTAS_MOT = [
  ['¿Por cuál empiezo?', 'Si lo que te cuesta es centrarte, por el bloque de concentración. Si lo que te cuesta es empezar o no dejarlo, por el plan.',
    [['protocolo', 'concentracion', 'Un bloque de concentración'], ['protocolo', 'meta-plan', 'Meta, obstáculo y plan']]],
  ['¿Cuánto rato me concentro?', 'Empieza por lo que aguantes y alarga poco a poco. Distraerte es normal: date cuenta y vuelve. Cuando notes que ya no rindes, para un momento: levántate, bebe agua o mira lejos.', null],
  ['¿Sirve meditar para concentrarse?', 'Algo, sí: en un ensayo, 13 minutos al día mejoraron la atención y la memoria a las ocho semanas, no antes. Es un entrenamiento: cuenta la constancia.',
    [['protocolo', 'meditar', 'Meditar cinco minutos']]],
  ['¿Me ayuda el café?', 'Te despierta, sobre todo si no estás acostumbrado. Si lo tomas a diario, buena parte de lo que notas es quitarte el bajón de no haberlo tomado. Sin pasarte, y con hora de cierre para no robarte sueño.',
    [['protocolo', 'cafe-cierre', 'Café con hora de cierre']]],
  ['¿Y los suplementos para la memoria o la concentración?', 'No hacen falta. La teanina del té, junto con cafeína, mejoró algo la atención en ensayos de pocas horas, y pesó más la cafeína. Y la alfa-GPC, una forma de colina, se asoció con más ictus en un estudio de 12 millones de personas: no prueba que sea la causa, pero mejor no.', null],
  ['¿Agua fría o respiraciones rápidas antes de ponerme?', 'El agua fría despierta, y aquí tienes cómo hacerla con cabeza. Respirar rápido y fuerte aguantando el aire, no: puedes perder el conocimiento sin aviso, y en el agua, ahogarte.',
    [['protocolo', 'frio', 'Agua fría a propósito']]],
  ['¿Y si me cuesta siempre, por mucho que lo intente?', 'Si llevas semanas sin poder centrarte, duermes mal, te notas sin ganas de nada o te cuesta más que antes, coméntalo con tu médico: a veces hay algo detrás que tiene tratamiento.', null],
];
export const FUENTES_PREGUNTAS = [BASSO, JAMES, CAMFIELD, LEE, BOYD];

// ---------------------------------------------------------------- cuándo consultar antes (para toda la sección)
// El del ánimo lleva el 024 (AYUDA.dano de logica/estres.js, con su enlace para llamar)
export const CONSULTAR_MOT = [
  'Roncas fuerte, te ven dejar de respirar por la noche o te levantas cansado aunque duermas tus horas: puede ser apnea del sueño, y quita concentración.',
  'Te cuesta concentrarte casi siempre, desde hace tiempo o cada vez más.',
  'Tomas medicación para el TDAH, la ansiedad, el ánimo o el sueño: no la cambies ni la dejes por tu cuenta.',
  'Tienes algo de corazón y quieres moverte fuerte antes de concentrarte: pregunta antes qué intensidad te conviene.',
];
export const CONSULTAR_ANIMO = 'Llevas semanas sin ganas de nada o muy desanimado: habla con tu médico.';

// Para escuchar: el vídeo de Pelayo del ejercicio y el cerebro (el del bloque de concentración) y el de la cafeína
export const ESCUCHAR_MOT = (() => {
  const vistos = new Set();
  const cafe = ['Soy médico y abuso de la cafeína: la verdad que nadie te cuenta', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=jjDj1QubAMM', 'video'];
  return [...protocolosDe('motivacion').flatMap((p) => p.escuchar || []), cafe].filter(([, , url]) => !vistos.has(url) && (vistos.add(url), true));
})();

// Las fuentes de la entrada (las de los pasos, las tarjetas, los dichos y las preguntas), sin repetir
export const fuentesDichoMot = (f) => (!f ? [] : Array.isArray(f[0]) ? f : [f]);
export const FUENTES_MOT = (() => {
  const todas = [...FUENTES_APRENDER, ...SABEMOS_MOT.flatMap((x) => x.fuentes), ...DICHOS_MOT.flatMap(([, , , f]) => fuentesDichoMot(f)), ...FUENTES_PREGUNTAS];
  const vistos = new Set();
  return todas.filter(([, , id]) => !vistos.has(id) && (vistos.add(id), true));
})();

// ---------------------------------------------------------------- tu plan por escrito (en la ficha de «Meta, obstáculo y plan»)
// Los cuatro huecos, en el orden de los pasos. Se guarda solo en este móvil (fbe-meta-plan:<atleta>), nunca en la base
export const PLAN_HUECOS = [
  ['deseo', 'Tu deseo', 'Por ejemplo: no saltarme ningún entrenamiento este mes'],
  ['resultado', 'Lo mejor de conseguirlo', '¿Cómo te sentirás? ¿Qué cambiará?'],
  ['obstaculo', 'Lo que te frena, dentro de ti', 'Un hábito, una excusa, el cansancio…'],
  ['plan', 'Tu plan: si pasa esto, haré esto', 'Si llego a casa sin ganas, me pongo la ropa y hago solo el calentamiento'],
];
export const CLAVE_PLAN = 'fbe-meta-plan';
export const clavePlan = (atletaId = null) => (atletaId ? `${CLAVE_PLAN}:${atletaId}` : CLAVE_PLAN);
const LARGO_HUECO = 400;
// Lo guardado, limpio: solo los cuatro huecos, como texto y sin pasarse de largo; si no hay nada escrito, null
export function planLimpio(x) {
  if (!x || typeof x !== 'object') return null;
  const out = {};
  for (const [k] of PLAN_HUECOS) out[k] = typeof x[k] === 'string' ? x[k].trim().slice(0, LARGO_HUECO) : '';
  if (!PLAN_HUECOS.some(([k]) => out[k])) return null;
  if (typeof x.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.fecha)) out.fecha = x.fecha;
  return out;
}
