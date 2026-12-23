// La entrada de la sección «Luz» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12 en el formulario, «Sí, a todo»; Doc
// «Protocolos FBE: el marco y el primero», sección «Luz: la entrada y el sol en la piel (págs. 421-479)»). No es un protocolo
// que se activa: tu día de luz (con tus horas, el amanecer y la puesta de sol de hoy y lo que toca ahora), lo que sabemos (con
// su sello y su fuente), lo que se dice revisado, cuándo consultar antes, sus preguntas y sus fuentes. Las horas de los tramos,
// las del consenso de expertos (Brown 2022): la primera hora tras levantarte, mucha luz; las tres antes de acostarte, poca; para
// dormir, a oscuras. La luz roja va como dicho y pregunta, no como protocolo (decisión de Pelayo).
// Sin nombres del libro ni de su autor; las fuentes, comprobadas en PubMed el 9/12/2026.
import { protocolosDe } from './protocolos.js';

export const ENTRADA_LUZ = 'Mucha luz de día, poca por la noche y oscuridad para dormir: así se pone en hora tu reloj interno. No hace falta comprar nada: basta con salir y con bajar las luces a tiempo.';

// ---------------------------------------------------------------- tu día de luz
// Las horas de entrada (las de los protocolos de luz y de sueño: 7:00 y 23:30)
export const HORAS_LUZ = { levantar: '07:00', acostar: '23:30' };
const aMin = (h) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null);
const aHora = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const horaValida = (h) => aMin(h) != null;

// Los cuatro tramos: [id, título, icono, protocolos a los que lleva] ('amanecer': el sol saliendo, dibujado en la entrada)
export const TRAMOS_LUZ = [
  ['primera', 'Tu primera hora', 'amanecer', ['luz-manana']],
  ['dia', 'De día', 'sol', ['sol-piel', 'luz-tarde']],
  ['baja', 'Tus últimas horas', 'luna', ['luz-baja']],
  ['dormir', 'A dormir', 'sueno', []],
];
const BAJA_MIN = 180;   // desde tres horas antes de acostarte (Brown 2022: «al menos tres horas antes»)

// Tu día, de que te levantas a que te vuelves a levantar: cada tramo con su desde y su hasta («HH:MM»), su parte del día (para
// la barra), su texto; el amanecer, la puesta de sol y ahora, en su sitio de la barra (0 a 1); y lo que toca ahora.
// levantar y acostar, «HH:MM» (si te acuestas pasada la medianoche, cuenta para el día que empieza); amanecer y atardecer,
// los de hoy en Madrid (solMadrid); ahora, la hora de Madrid. Con una hora que no vale, null.
export function diaDeLuz({ levantar, acostar, amanecer = null, atardecer = null, ahora = null } = {}) {
  const w = aMin(levantar), b0 = aMin(acostar);
  if (w == null || b0 == null || w === b0) return null;
  const b = b0 > w ? b0 : b0 + 1440;
  const finPrimera = Math.min(w + 60, b);
  const desdeBaja = Math.max(finPrimera, b - BAJA_MIN);
  const s = aMin(amanecer), a = aMin(atardecer);
  // dónde cae una hora del día en tu día (de 0, al levantarte, a 1, al día siguiente)
  const enDia = (m) => (m == null ? null : (((m - w) % 1440) + 1440) % 1440);
  const frac = (m) => (m == null ? null : enDia(m) / 1440);
  // te levantas antes de que amanezca (el sol sale cuando ya estás despierto, antes de tus últimas horas); el sol se pone
  // después de tu primera hora y antes de acostarte
  const antesDeAmanecer = s != null && enDia(s) > 0 && enDia(s) < desdeBaja - w;
  const conSol = a != null && enDia(a) > finPrimera - w && enDia(a) < b - w;
  const textos = {
    primera: antesDeAmanecer ? `Hoy amanece a las ${amanecer}: enciende las luces y sal en cuanto haya luz.` : 'Luz fuerte: sal fuera.',
    dia: `Cuanta más luz, mejor: junto a una ventana y fuera cuando puedas.${conSol ? ` Hoy se pone el sol a las ${atardecer}: antes, unos minutos fuera.` : ''}`,
    baja: 'Luz baja y cálida, y pantallas al mínimo.',
    dormir: 'A oscuras.',
  };
  const lim = { primera: [w, finPrimera], dia: [finPrimera, desdeBaja], baja: [desdeBaja, b], dormir: [b, w + 1440] };
  const tramos = TRAMOS_LUZ.map(([id, titulo, icono, protocolos]) => ({
    id, titulo, icono, protocolos, desde: aHora(lim[id][0]), hasta: aHora(lim[id][1]), parte: (lim[id][1] - lim[id][0]) / 1440, texto: textos[id],
  })).filter((t) => t.parte > 0);
  // lo que toca ahora
  let deAhora = null;
  const n = aMin(ahora);
  if (n != null) {
    const r = enDia(n) + w;
    const t = tramos.find((x) => r >= lim[x.id][0] && r < lim[x.id][1]) || tramos[tramos.length - 1];
    // aún no ha salido el sol (y sale con el día ya empezado) o ya se ha puesto (antes de acostarte)
    const aunSinSol = antesDeAmanecer && enDia(n) < enDia(s);
    const yaSinSol = a != null && enDia(a) < b - w && enDia(n) >= enDia(a);
    const texto = t.id === 'primera' ? (aunSinSol ? 'Tu primera hora: enciende las luces y sal en cuanto haya luz.' : 'Tu primera hora: luz fuerte, sal fuera.')
      : t.id === 'dia' ? (aunSinSol ? `Hoy amanece a las ${amanecer}: enciende las luces y sal en cuanto haya luz.`
        : yaSinSol ? `Ya es de noche: a las ${aHora(desdeBaja)}, baja las luces.` : 'Luz de día: si puedes, sal un rato.')
        : t.id === 'baja' ? 'Luz baja: apaga la del techo y deja las pantallas.' : 'A dormir: a oscuras.';
    deAhora = { id: t.id, texto };
  }
  return { tramos, amanecer: frac(s), atardecer: frac(a), ahora: frac(n), deAhora, levantar: aHora(w), acostar: aHora(b0) };
}

// ---------------------------------------------------------------- lo que sabemos (seis tarjetas que se abren)
export const SABEMOS_LUZ = [
  { id: 'dia-noche', titulo: 'Días con luz y noches oscuras', img: 'luz-dia-noche', icono: 'sol', sello: 'prometedora',
    texto: 'En el Reino Unido, 88.905 personas llevaron una semana un sensor de luz en la muñeca. En ocho años, las de noches más luminosas murieron hasta un 34 % más, y las de días más luminosos, hasta un 34 % menos. Es de observación, pero muy grande, y va en la dirección de los ensayos.',
    fuentes: [['Windred y cols., PNAS 2024', 'Días más luminosos, noches más oscuras y salud (88.905 personas)', '10.1073/pnas.2405924121']] },
  { id: 'cabeza', titulo: 'La luz también pesa en la cabeza', img: 'luz-cabeza', icono: 'enfoque', sello: 'prometedora',
    texto: 'En 86.772 personas del mismo estudio, más luz por la noche iba con más depresión, ansiedad y otros problemas de salud mental; más luz de día, con menos depresión. Cada una por su lado.',
    fuentes: [['Burns y cols., Nat Ment Health 2023', 'Luz de día y de noche y salud mental (86.772 personas)', '10.1038/s44220-023-00135-8']] },
  { id: 'dormir-luz', titulo: 'Dormir con luz pasa factura', img: 'luz-dormir-luz', icono: 'sueno', sello: 'prometedora',
    texto: 'En adultos sanos, una sola noche durmiendo con la luz del techo encendida, moderada (100 lux), subió el pulso durante el sueño y la resistencia a la insulina a la mañana siguiente.',
    fuentes: [['Mason y cols., PNAS 2022', 'Una noche con luz y el metabolismo (adultos sanos)', '10.1073/pnas.2113290119']],
    ir: [['protocolo', 'luz-baja', 'Luz baja por la noche']] },
  { id: 'invierno', titulo: 'La luz intensa, contra la depresión de invierno', img: 'luz-lampara', icono: 'sol', sello: 'solida',
    texto: 'En 19 ensayos, la luz intensa mejoró la depresión de invierno más que una luz tenue o de mentira. Es un tratamiento: con tu médico.',
    fuentes: [['Pjrek y cols., Psychother Psychosom 2020', 'Luz intensa en la depresión de invierno (metaanálisis de 19 ensayos)', '10.1159/000502891']],
    ir: [['protocolo', 'luz-manana', 'Luz natural por la mañana']] },
  { id: 'vitamina-d', titulo: 'El sol en la piel fabrica vitamina D', img: 'luz-vitamina-d', icono: 'sol', sello: 'solida',
    texto: 'Lo equivalente a 13 minutos de sol de verano a mediodía, tres veces por semana y en camiseta y pantalón corto, llevó a 9 de cada 10 personas de piel clara a un nivel suficiente de vitamina D (Reino Unido).',
    fuentes: [['Rhodes y cols., J Invest Dermatol 2010', 'Sol de verano y vitamina D (120 personas)', '10.1038/jid.2009.417']],
    ir: [['protocolo', 'sol-piel', 'Sol en la piel, sin quemarte']] },
  { id: 'quemarse', titulo: 'Quemarse es lo que más daño hace', img: 'luz-crema', icono: 'escudo', sello: 'solida',
    texto: 'Cada quemadura sube el riesgo de melanoma, a cualquier edad. Y en un ensayo con 1.621 adultos, la crema solar a diario redujo los melanomas invasivos de los diez años siguientes.',
    fuentes: [['Dennis y cols., Ann Epidemiol 2008', 'Quemaduras y melanoma a cualquier edad (metaanálisis)', '10.1016/j.annepidem.2008.04.006'],
      ['Green y cols., J Clin Oncol 2011', 'Crema solar a diario y melanoma (ensayo, 1.621 personas)', '10.1200/JCO.2010.28.7078']],
    ir: [['protocolo', 'sol-piel', 'Sol en la piel, sin quemarte']] },
];

// ---------------------------------------------------------------- lo que se dice, revisado
// [dicho, veredicto, por qué, fuente | lista de fuentes]
export const VEREDICTOS_LUZ = { falso: ['Falso', 'alerta'], vida: ['Falso en la vida real', 'alerta'], pruebas: ['Sin pruebas claras', 'aviso'], matiz: ['Con matiz', 'aviso'] };
const BROWN = ['Brown y cols., PLoS Biol 2022', 'Recomendaciones de luz de día, tarde y noche (consenso de expertos)', '10.1371/journal.pbio.3001571'];
const TERMAN = ['Terman y Terman, CNS Spectr 2005', 'Cómo se usa la lámpara de luz intensa y sus efectos secundarios (revisión)', '10.1017/s1092852900019611'];
export const DICHOS_LUZ = [
  ['«Por la ventana me da la luz igual»', 'falso', 'El cristal frena mucha luz y casi todo el UVB, el que fabrica la vitamina D. Junto a la ventana, mejor que al fondo del cuarto; fuera, mucho más.',
    [['Holick, N Engl J Med 2007', 'Déficit de vitamina D (revisión)', '10.1056/NEJMra070553'], BROWN]],
  ['«Si está nublado, no merece la pena salir»', 'falso', 'Fuera hay mucha más luz que dentro aunque esté gris: ese día, más rato.', BROWN],
  ['«Hay que mirar al sol al amanecer o al atardecer»', 'falso', 'Mirarlo puede quemar la retina, aunque esté bajo y parezca suave. Basta con estar fuera, de cara al cielo.',
    ['Jourieh, Oman J Ophthalmol 2024', 'Lesión de la retina por mirar al sol (revisión)', '10.4103/ojo.ojo_248_23']],
  ['«Una lámpara de luz intensa por la tarde te da energía»', 'falso', 'Por la tarde-noche retrasa tu reloj y te quita sueño. La lámpara, si la usas, por la mañana.',
    [['Khalsa y cols., J Physiol 2003', 'La luz fuerte adelanta o retrasa el reloj según la hora', '10.1113/jphysiol.2003.040477'], TERMAN]],
  ['«Las gafas que filtran la luz azul arreglan el sueño»', 'pruebas', 'En los ensayos no mejoran el sueño de forma clara. Lo que funciona es bajar las luces.',
    ['Singh y cols., Cochrane 2023', 'Gafas que filtran la luz azul: sin pruebas claras sobre el sueño', '10.1002/14651858.CD013244.pub2']],
  ['«El modo noche del móvil basta»', 'matiz', 'Por sí solo cambió poco el sueño. Cuenta más bajar el brillo, alejar la pantalla o dejarla.',
    ['Duraccio y cols., Sleep Health 2021', 'El modo noche del móvil, por sí solo, no cambió el sueño', '10.1016/j.sleh.2021.03.005']],
  ['«Con crema solar no fabricas vitamina D»', 'vida', 'Quien usa crema suele mantener su vitamina D: no es motivo para no ponérsela.',
    ['Neale y cols., Br J Dermatol 2019', 'La crema solar y la vitamina D (revisión sistemática)', '10.1111/bjd.17980']],
  ['«El solárium prepara la piel y da vitamina D»', 'falso', 'Sube el riesgo de melanoma, más si empiezas antes de los 35 años.',
    ['Boniol y cols., BMJ 2012', 'Solárium y melanoma (metaanálisis)', '10.1136/bmj.e4757']],
  ['«Evitar el sol del todo es lo más sano»', 'matiz', 'En Suecia, las mujeres que evitaban el sol vivieron menos (29.518 mujeres, 20 años), pero quien sale más también se mueve más: no prueba que sea el sol. Lo sensato, un poco cada día y sin quemarte.',
    ['Lindqvist y cols., J Intern Med 2014', 'Evitar el sol y la mortalidad (29.518 mujeres, 20 años)', '10.1111/joim.12251']],
  ['«La luz roja en casa da energía y mejora la piel, la vista y el azúcar»', 'matiz', 'Tiene usos médicos con aparatos y dosis concretos, como prevenir las llagas de la boca en algunos tratamientos del cáncer. Lo de la vista o el azúcar son estudios pequeños. Los aparatos de casa varían mucho, y mirar luces rojas intensas ha dañado la retina.',
    [['Zadik y cols. (MASCC/ISOO), Support Care Cancer 2019', 'Luz para prevenir las llagas de la boca en el tratamiento del cáncer (guía)', '10.1007/s00520-019-04890-2'],
      ['Shinhmar y cols., J Gerontol A Biol Sci Med Sci 2020', 'Luz roja y vista a partir de los 40 (estudio pequeño)', '10.1093/gerona/glaa155'],
      ['Powner y Jeffery, J Biophotonics 2024', 'Luz roja y azúcar tras una bebida dulce (estudio pequeño)', '10.1002/jbio.202300521'],
      ['Liu y cols., JAMA Ophthalmol 2023', 'Daño en la retina con un láser de luz roja (caso)', '10.1001/jamaophthalmol.2023.1548']]],
];

// ---------------------------------------------------------------- cuándo consultar antes (para toda la sección)
export const CONSULTAR_LUZ = [
  'Trastorno bipolar: la luz intensa, sobre todo la de una lámpara, puede traer una fase de euforia.',
  'Una enfermedad de los ojos o de la retina. Y si ves mal o te has caído alguna vez, por la noche deja luz para ver el suelo.',
  'Medicación que da fotosensibilidad (algunos antibióticos, diuréticos y antiinflamatorios, la isotretinoína, el metotrexato o la amiodarona): con ella te quemas antes.',
  'Has tenido cáncer de piel, tienes muchos lunares o alguno que cambia.',
  'Una enfermedad que empeora con el sol, como el lupus.',
  'Trabajas a turnos o duermes mal casi todas las noches: esto ayuda, pero no sustituye una valoración.',
];

// ---------------------------------------------------------------- preguntas de la entrada: [pregunta, respuesta, ir]
// ir: [tipo, id, texto]; tipo 'protocolo'
export const PREGUNTAS_LUZ = [
  ['¿Por cuál empiezo?', 'Por la luz de la mañana: es la que más pone en hora tu reloj. Después, luz baja por la noche.', ['protocolo', 'luz-manana', 'Luz natural por la mañana']],
  ['¿Tengo que comprar algo?', 'No. Lo que más cuenta es salir de día y bajar las luces de noche: ni gafas especiales, ni bombillas, ni paneles.', null],
  ['¿Y una lámpara de luz intensa?', 'No hace falta, pero en invierno ayuda si madrugas. Por la mañana, de frente, a la distancia que diga el aparato y unos 30 minutos; nunca por la noche. Con trastorno bipolar o una enfermedad de la retina, consulta antes.', null],
  ['¿Y los paneles de luz roja?', 'No hacen falta. Tienen usos médicos concretos; para lo demás, las pruebas son pequeñas. Si usas uno, con los ojos cerrados o protegidos, y nada de láseres.', null],
  ['¿Y si trabajo a turnos?', 'Esto está pensado para quien duerme de noche. Con turnos, la luz se organiza de otra manera: háblalo con tu médico.', null],
  ['¿Y en invierno, si salgo y vuelvo de noche?', 'Sal a mediodía, aunque sean diez minutos, y trabaja junto a una ventana.', null],
];

// Para escuchar: los pódcast y el vídeo que ya llevan los protocolos de luz, sin repetir
export const ESCUCHAR_LUZ = (() => {
  const vistos = new Set();
  return protocolosDe('luz').flatMap((p) => p.escuchar || []).filter(([, , url]) => !vistos.has(url) && (vistos.add(url), true));
})();

// Las fuentes de la entrada (las de las tarjetas y los dichos, más la del día de luz y la de la lámpara), sin repetir
export const fuentesDichoLuz = (f) => (!f ? [] : Array.isArray(f[0]) ? f : [f]);
export const FUENTES_DIA = [BROWN];
export const FUENTES_LUZ = (() => {
  const todas = [...SABEMOS_LUZ.flatMap((x) => x.fuentes), ...DICHOS_LUZ.flatMap(([, , , f]) => fuentesDichoLuz(f)), ...FUENTES_DIA, TERMAN];
  const vistos = new Set();
  return todas.filter(([, , id]) => !vistos.has(id) && (vistos.add(id), true));
})();

// El botón del índice UV de hoy (en la ficha de «Sol en la piel»): la predicción de AEMET, fuera de la app
export const AEMET_UV = 'https://www.aemet.es/es/eltiempo/prediccion/radiacionuv';
