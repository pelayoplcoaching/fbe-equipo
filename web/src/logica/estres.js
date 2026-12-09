// La entrada de la sección «Control del estrés» de Protocolos (8/12/2026; aprobada por Pelayo el 8/12, «Visto bueno a todo»;
// Doc «Protocolos FBE: el marco y el primero», sección «Control del estrés: la entrada de la sección y el protocolo 17»).
// No es un protocolo que se activa: tu balancín (dónde estás ahora y qué hacer), qué lo mueve, lo que sabemos del estrés (con
// su sello y su fuente), los dichos revisados, sus preguntas, cuándo pedir ayuda y sus fuentes. No se guarda nada.
// Sin nombres del libro ni de su autor; las fuentes, comprobadas en PubMed el 8/12/2026.

export const ENTRADA_ESTRES = 'El estrés es la misma respuesta para todo: cambia de grado, no de tipo. Un rato de estrés te ayuda; semanas de estrés pasan factura. Aquí tienes cómo bajarlo cuando sube y qué lo mueve.';

// Tu balancín: de la calma a la alerta. ang = la inclinación del dibujo (grados; 0, nivelado). «Dormido» sale en la escala,
// pero no se elige (si estás mirando la app, no estás dormido). accion: 'suspiro' (abre «Hazlo conmigo», tres suspiros) o
// una lista de protocolos a los que ir; ayuda: añade la nota de cuándo pedir ayuda
export const BALANCIN = [
  { id: 'dormido', titulo: 'Dormido', ang: -18, elegible: false, frase: 'Lo más bajo de la escala.' },
  { id: 'adormilado', titulo: 'Adormilado', ang: -11, frase: 'Te falta un empujón: la luz del día, unos pasos o un poco de agua fría te despiertan.', ir: [['luz-manana', 'Luz natural por la mañana'], ['caminar', 'Caminar cada día'], ['frio', 'Agua fría a propósito']] },
  { id: 'calma', titulo: 'En calma y despierto', ang: 0, frase: 'El mejor punto para casi todo: concentrarte, entrenar, decidir.' },
  { id: 'energia', titulo: 'Alerta y con energía', ang: 5, frase: 'Bien para entrenar o para una tarea que pide empuje.' },
  { id: 'leve', titulo: 'Estrés leve', ang: 10, frase: 'Un poco de más. Uno o dos suspiros lo bajan.', accion: 'suspiro' },
  { id: 'intenso', titulo: 'Estrés intenso', ang: 15, frase: 'Estás arriba. Tres suspiros, despacio. Si te pasa a menudo, coméntalo con tu médico.', accion: 'suspiro' },
  { id: 'panico', titulo: 'Pánico', ang: 20, frase: 'Lo más alto. Suspira despacio y alarga la espiración.', accion: 'suspiro', ayuda: true },
];
export const ELEGIBLES = BALANCIN.filter((x) => x.elegible !== false);
export const puntoBalancin = (id) => BALANCIN.find((x) => x.id === id) || null;

// Qué mueve tu balancín: cuatro tarjetas cuadradas. ir: [tipo, id, texto] (tipo 'seccion' o 'protocolo')
export const MUEVE = [
  { id: 'reloj', titulo: 'El reloj del día', img: 'estres-reloj', icono: 'sol',
    texto: 'Por la mañana tira hacia la alerta y por la noche hacia la calma. Dormir a horas fijas y la luz del día lo ordenan.',
    ir: [['seccion', 'sueno', 'Sueño'], ['seccion', 'luz', 'Luz']] },
  { id: 'sentidos', titulo: 'Lo que notas', img: 'estres-sentidos', icono: 'ojo',
    texto: 'Hambre, sed, cansancio, dolor, ruido o mucha luz suben la alerta.', ir: [] },
  { id: 'tomas', titulo: 'Lo que tomas', img: 'estres-tomas', icono: 'receta',
    texto: 'El café sube la alerta; el alcohol primero te sube y luego te tumba.',
    ir: [['protocolo', 'cafe-cierre', 'Café con hora de cierre'], ['protocolo', 'alcohol-sueno', 'Sin alcohol ni cannabis para dormir']] },
  { id: 'respiracion', titulo: 'Tu respiración', img: 'estres-respiracion', icono: 'viento',
    texto: 'El único mando directo: puedes manejarla cuando quieras. Soltar el aire despacio frena.',
    ir: [['protocolo', 'suspiro', 'El suspiro que calma']] },
];

// Lo que sabemos del estrés: seis tarjetas que se abren, con su sello y su fuente
export const SABEMOS = [
  { id: 'rato', titulo: 'Un rato, sí; semanas, no', img: 'estres-rato', icono: 'reloj', sello: 'solida',
    texto: 'El estrés de unas horas es útil. El que dura semanas y te quita el sueño pasa factura: con estrés en el trabajo, un 23 % más de infarto.',
    fuentes: [['Kivimäki y cols., Lancet 2012', 'Estrés laboral e infarto en 197.473 personas: un 23 % más de riesgo', '10.1016/S0140-6736(12)60994-5']] },
  { id: 'creencia', titulo: 'Lo que crees cuenta', img: 'estres-creencia', icono: 'enfoque', sello: 'prometedora',
    texto: 'Con mucho estrés, creer que te está dañando se asoció con un 43 % más de mortalidad. Es un estudio de observación: no prueba la causa, pero da que pensar.',
    fuentes: [['Keller y cols., Health Psychol 2012', 'Creer que el estrés te daña y mortalidad en 28.753 personas (estudio de observación)', '10.1037/a0026743']] },
  { id: 'respirar', titulo: 'Respirar con método baja el estrés', img: 'estres-respirar', icono: 'viento', sello: 'prometedora',
    texto: 'En doce ensayos con 785 personas, respirar con método bajó el estrés, la ansiedad y los síntomas de depresión. El efecto es pequeño o moderado.',
    fuentes: [['Fincham y cols., Sci Rep 2023', 'Respiración guiada y estrés (metaanálisis de 12 ensayos, 785 personas)', '10.1038/s41598-022-27247-y']] },
  { id: 'freno', titulo: 'Respirar despacio activa el freno', img: 'estres-freno', icono: 'pausa', sello: 'solida',
    texto: 'Respirar despacio sube la variabilidad del pulso, la señal del freno del cuerpo: mientras lo haces, justo después y tras semanas de práctica.',
    fuentes: [['Laborde y cols., Neurosci Biobehav Rev 2022', 'Respirar despacio sube la variabilidad del pulso (metaanálisis, 223 estudios)', '10.1016/j.neubiorev.2022.104711']] },
  { id: 'meditar', titulo: 'Meditar ayuda', img: 'estres-meditar', icono: 'sueno', sello: 'solida',
    texto: 'En 47 ensayos, meditar bajó la ansiedad, la depresión y el dolor. Ocho semanas de un curso de atención plena igualaron al escitalopram en trastornos de ansiedad.',
    fuentes: [['Goyal y cols., JAMA Intern Med 2014', 'Meditación y estrés (47 ensayos, 3.515 personas)', '10.1001/jamainternmed.2013.13018'],
      ['Hoge y cols., JAMA Psychiatry 2023', 'Ocho semanas de atención plena frente a escitalopram en trastornos de ansiedad (276 personas)', '10.1001/jamapsychiatry.2022.3679']] },
  { id: 'moverte', titulo: 'Moverte es de lo que más ayuda', img: 'estres-moverte', icono: 'pasos', sello: 'solida',
    texto: 'La actividad física baja la ansiedad y el malestar con un efecto medio, en gente sana y en gente con enfermedades.',
    fuentes: [['Singh y cols., Br J Sports Med 2023', 'Actividad física, depresión, ansiedad y malestar (97 revisiones, 128.119 personas)', '10.1136/bjsports-2022-106195']],
    ir: [['seccion', 'movimiento', 'Movimiento y entrenamiento']] },
];

// Dichos revisados: [dicho, veredicto, por qué, fuente | null]
export const VEREDICTOS_DICHO = { cambia: ['Cambia', 'alerta'], nobasta: ['No basta', 'aviso'], matiz: ['Con matiz', 'aviso'] };
export const DICHOS = [
  ['«Respira hondo»', 'cambia', 'Coger aire acelera; lo que frena es soltarlo despacio.', null],
  ['«Tranquilízate»', 'nobasta', 'La adrenalina no se va queriendo: hay que hacer algo con el cuerpo, como el suspiro.', null],
  ['«Tú puedes»', 'matiz', 'Hablarte con ánimo ayuda en lo que eliges, como un entreno o un examen; ante un golpe que no eliges, no basta.', ['Hatzigeorgiadis y cols., Perspect Psychol Sci 2011', 'Hablarte a ti mismo y rendimiento en el deporte (32 estudios)', '10.1177/1745691611413136']],
  ['«Esto también pasará»', 'matiz', 'Es verdad, pero en ese momento no ayuda.', null],
  ['«Respira en una bolsa»', 'cambia', 'Ya no se aconseja: puede bajar el oxígeno.', ['Callaham, Ann Emerg Med 1989', 'Riesgos de respirar en una bolsa de papel', 'pmid:2499228']],
  ['«La respiración en caja»', 'matiz', 'También calma; en un ensayo de un mes, el suspiro mejoró algo más el ánimo.', ['Balban y cols., Cell Rep Med 2023', 'Cinco minutos al día durante un mes: suspiro, caja, hiperventilación y meditación', '10.1016/j.xcrm.2022.100895']],
];

// Cuándo pedir ayuda (al final de la entrada y en el punto «Pánico» del balancín)
export const AYUDA = {
  texto: 'Si el estrés o la ansiedad te duran semanas, te quitan el sueño o tienes ataques de pánico, coméntalo con tu médico.',
  // [antes, número, después]: el número va como enlace para llamar con un toque
  urgente: ['Si notas dolor en el pecho o falta de aire que no se va al calmarte, llama al ', '112', ': puede no ser estrés.'],
  dano: ['Si alguna vez piensas en hacerte daño, llama al ', '024', '.'],
};

export const PREGUNTAS_ESTRES = [
  ['¿El estrés es malo?', 'Un rato, no: te pone a punto para lo que tienes delante. Semanas seguidas, sí: te quitan el sueño y pasan factura.'],
  ['¿Por qué sigo nervioso si ya pasó?', 'La respuesta al estrés sube en segundos y baja en minutos. Aunque sepas que ya pasó, el cuerpo tarda en calmarse. El suspiro acorta ese rato.'],
  ['¿Me sirve entrenar?', 'Sí: moverte es de lo que más baja la ansiedad y el malestar. Mira la sección de Movimiento.'],
  ['¿Y la manzanilla o la tila?', 'Hay poca prueba en personas. Si te gustan y te sientan bien, adelante, pero no esperes que te calmen como el suspiro.'],
  ['¿Y la medicación para la ansiedad?', 'Eso es cosa de tu médico. La app no la toca: si la tomas, sigue con ella.'],
];

export const FUENTES_ESTRES = [
  ['Balban y cols., Cell Rep Med 2023', 'Ensayo de un mes, cinco minutos al día: suspiro cíclico, respiración en caja, hiperventilación cíclica y meditación', '10.1016/j.xcrm.2022.100895'],
  ['Fincham y cols., Sci Rep 2023', 'Respiración guiada y estrés (metaanálisis de 12 ensayos, 785 personas)', '10.1038/s41598-022-27247-y'],
  ['Laborde y cols., Neurosci Biobehav Rev 2022', 'Respirar despacio sube la variabilidad del pulso (metaanálisis, 223 estudios)', '10.1016/j.neubiorev.2022.104711'],
  ['Kivimäki y cols., Lancet 2012', 'Estrés laboral e infarto (197.473 personas)', '10.1016/S0140-6736(12)60994-5'],
  ['Keller y cols., Health Psychol 2012', 'Creer que el estrés te daña y mortalidad (28.753 personas)', '10.1037/a0026743'],
  ['Goyal y cols., JAMA Intern Med 2014', 'Meditación y estrés (47 ensayos, 3.515 personas)', '10.1001/jamainternmed.2013.13018'],
  ['Hoge y cols., JAMA Psychiatry 2023', 'Atención plena frente a escitalopram en trastornos de ansiedad', '10.1001/jamapsychiatry.2022.3679'],
  ['Singh y cols., Br J Sports Med 2023', 'Actividad física, depresión, ansiedad y malestar (97 revisiones)', '10.1136/bjsports-2022-106195'],
  ['Hatzigeorgiadis y cols., Perspect Psychol Sci 2011', 'Hablarte a ti mismo y rendimiento en el deporte (32 estudios)', '10.1177/1745691611413136'],
  ['Callaham, Ann Emerg Med 1989', 'Riesgos de respirar en una bolsa de papel', 'pmid:2499228'],
];
