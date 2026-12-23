// Movimiento y entrenamiento (8/12/2026; propuesta aprobada por Pelayo: Doc «Protocolos FBE: el marco y el primero»,
// sección «Movimiento y entrenamiento: la entrada de la sección y el protocolo 13»). La introducción del libro no es un
// protocolo que se activa: es la entrada de la sección. Tres bloques:
//  · «Tu semana base»: cuatro piezas (fuerza, cardio, caminar, movilidad) calculadas con lo que el atleta ya apunta esta
//    semana. Nunca cambian su plan: dicen qué pieza le falta. En FBE Equipo solo lo enseñan; en FBE Esencial, si falta
//    una, la app propone cómo completarla (la máxima FBE).
//  · «Lo que hace por ti»: seis tarjetas, cada una con su sello y su fuente.
//  · «El consejo clásico, revisado»: los consejos del entrenador de toda la vida, cada uno con su veredicto y su concepto
//    de «Entrenar con cabeza».
// Sin migración: sale de las sesiones (y su cardio), los hábitos y, solo con el permiso de datos de salud, los pasos de Salud.
import { sumarDias, lunesDe } from './fechas.js';
import { cardioHechoDe, esVigoroso } from './cardio.js';
import { cumpleHabito } from './habitos.js';
import { miles } from './celebracion.js';

export const ENTRADA = 'Tu fuerza la lleva tu plan. Esta sección suma lo que va alrededor (caminar, cardio y movilidad) para que tu semana esté completa.';
export const SEMANA_BASE_EXPLICA = 'Cuatro piezas que se calculan con lo que ya apuntas esta semana. Nunca cambian tu plan: te dicen qué pieza te falta.';
export const SIN_APUNTAR = 'Sin apuntar';
export const SEMANA_COMPLETA = 'Semana completa';

// Las cuatro piezas: su ilustración (cuadrada), su icono, qué mira, para completarla y de dónde sale
export const PIEZAS = [
  { id: 'fuerza', titulo: 'Fuerza', img: 'base-fuerza', icono: 'rayo', mira: 'Las sesiones de fuerza hechas (sin plan de entrenamiento, los días que marcas en «Fuerza bien hecha»)', meta: '2 días o más (o las que marque tu plan)', fuente: 'OMS 2020' },
  { id: 'cardio', titulo: 'Cardio', img: 'base-cardio', icono: 'intervalos', mira: 'Los minutos de cardio que apuntas (en tus sesiones o en «Cardio en tres tiempos»)', meta: '150 min moderados o 75 vigorosos (el vigoroso cuenta doble)', fuente: 'OMS 2020' },
  { id: 'caminar', titulo: 'Caminar', img: 'base-caminar', icono: 'pasos', mira: 'Tus pasos (el hábito Pasos o, con tu permiso de datos de salud, los de Salud)', meta: 'De media, 8.000-10.000 al día si tienes menos de 60 años; 6.000-8.000 con 60 o más', fuente: 'Paluch 2022' },
  { id: 'movilidad', titulo: 'Movilidad', img: 'base-movilidad', icono: 'movilidad', mira: 'El hábito de movilidad o los días que marcas en «Diez minutos de movilidad»', meta: '2 o 3 días de unos minutos', fuente: 'ACSM, Garber 2011' },
];
export const CARDIO_META = 150;
export const MOVILIDAD_META = 2;
// Paluch 2022: con 60 años o más, 6.000-8.000; con menos, 8.000-10.000 (los mismos que la web)
export const metaPasos = (edad) => (edad != null && edad >= 60 ? [6000, 8000] : [8000, 10000]);
export const textoMetaPasos = (edad) => { const [a, b] = metaPasos(edad); return `${miles(a)}-${miles(b)}`; };
// Vigoroso: la pauta a esfuerzo 7 o más (o zona 4-5) o su esfuerzo de la sesión de 7 o más (en cardio.js, que también lo usa
// el protocolo de cardio)
export { esVigoroso };

const enRango = (f, desde, hasta) => !!f && f >= desde && f <= hasta;
const esCardio = (s) => s?.tipo === 'cardio';
export const habitoPasos = (habitos = []) => (habitos || []).find((h) => h && h.activo !== false && (h.icono === 'pasos' || String(h.unidad || '').trim().toLowerCase() === 'pasos')) || null;
export const habitoMovilidad = (habitos = []) => (habitos || []).find((h) => h && h.activo !== false && (h.icono === 'movilidad' || /movilidad/i.test(h.nombre || ''))) || null;

// La semana base de la semana de `lunes` (hasta hoy, si es la de hoy). Todo lo que entra ya lo tiene la app:
//  · sesiones: las de sus bloques ([{ id, semana_id, tipo, completada, fecha_realizada, cardio, cardio_hecho, duracion_min, rpe_sesion }])
//  · semanas: [{ id, fecha_inicio }] (las programadas) y diasSemana (su objetivo de días, si lo tiene)
//  · habitos y registros ([{ habito_id, fecha, valor }]); salud: los días de Salud ([{ fecha, pasos }]) o null sin permiso
//  · edad: para la meta de pasos (sin ella, la de menos de 60)
//  · protocolos: lo que devuelve protocolos_de ({ protocolos, hechos }) o null: (8/12/2026) los días que marca en «Fuerza
//    bien hecha» (sin plan de entrenamiento), el cardio de «Cardio en tres tiempos» (con su tipo y sus minutos, 128; el del
//    plan ya está en las sesiones) y los días de «Diez minutos de movilidad» (con el hábito, los días de uno u otro)
// → { lunes, piezas: [{ id, titulo, texto, completa, sinApuntar, progreso, nota }], completas, todas, faltan: [ids] }
export function semanaBase({ lunes, hoy, sesiones = [], semanas = [], diasSemana = null, habitos = [], registros = [], salud = null, edad = null, protocolos = null } = {}) {
  const fin = sumarDias(lunes, 6);
  const hasta = hoy && hoy < fin ? hoy : fin;
  const hechas = (sesiones || []).filter((s) => s && s.completada && enRango(s.fecha_realizada, lunes, hasta));
  const marcas = (id) => ((protocolos && protocolos.hechos) || []).filter((h) => h && h.protocolo === id && !h.plan && enRango(h.fecha, lunes, hasta));
  const activo = (id) => ((protocolos && protocolos.protocolos) || []).some((x) => x && x.protocolo === id && x.activo !== false);

  // Fuerza: las sesiones que no son de cardio hechas esta semana, frente a las de su plan esta semana (o su objetivo de días)
  const deEstaSemana = new Set((semanas || []).filter((w) => w?.fecha_inicio && lunesDe(w.fecha_inicio) === lunes).map((w) => w.id));
  const previstas = (sesiones || []).filter((s) => s && deEstaSemana.has(s.semana_id) && !esCardio(s)).length;
  // (sin plan, los días que marca en «Fuerza bien hecha», que es para quien no lleva entrenamiento)
  const nP = previstas ? 0 : new Set(marcas('fuerza').map((h) => h.fecha)).size;
  const nF = hechas.filter((s) => !esCardio(s)).length + nP;
  const metaF = previstas || (Number(diasSemana) > 0 ? Number(diasSemana) : 0) || (activo('fuerza') ? 2 : 0);
  const fuerza = metaF
    ? { texto: `${nF} de ${metaF} ${metaF === 1 ? 'sesión' : 'sesiones'}`, completa: nF >= metaF, sinApuntar: false, progreso: Math.min(1, nF / metaF) }
    : nF
      ? { texto: `${nF} ${nF === 1 ? 'sesión' : 'sesiones'}`, completa: nF >= 2, sinApuntar: false, progreso: Math.min(1, nF / 2) }
      : { texto: SIN_APUNTAR, completa: false, sinApuntar: true, progreso: 0 };

  // Cardio: los minutos de lo hecho (cada sesión con su cardio apuntado); el vigoroso cuenta doble
  let mod = 0, vig = 0;
  for (const s of hechas) {
    const h = cardioHechoDe(s);
    if (!h || !(Number(h.minutos) > 0)) continue;
    if (esVigoroso(s)) vig += Number(h.minutos); else mod += Number(h.minutos);
  }
  // (8/12/2026, 128) y el de «Cardio en tres tiempos»: la intensa cuenta doble; sin minutos (sin la 128), solo las sesiones
  let sinMin = 0;
  for (const h of marcas('cardio')) {
    if (!(Number(h.minutos) > 0)) { sinMin++; continue; }
    if (h.tipo === 'intensa') vig += Number(h.minutos); else mod += Number(h.minutos);
  }
  const eq = Math.round(mod + 2 * vig);
  const cardio = mod + vig > 0
    ? { texto: `${eq} de ${CARDIO_META} min`, completa: eq >= CARDIO_META, sinApuntar: false, progreso: Math.min(1, eq / CARDIO_META), nota: vig > 0 ? 'El vigoroso cuenta doble' : null }
    : sinMin
      ? { texto: `${sinMin} ${sinMin === 1 ? 'sesión' : 'sesiones'}`, completa: sinMin >= 3, sinApuntar: false, progreso: Math.min(1, sinMin / 3) }
      : { texto: SIN_APUNTAR, completa: false, sinApuntar: true, progreso: 0 };

  // Caminar: la media de los días con pasos (del hábito Pasos; si no, de Salud)
  const hp = habitoPasos(habitos);
  let dias = hp ? (registros || []).filter((r) => r.habito_id === hp.id && enRango(r.fecha, lunes, hasta) && Number(r.valor) > 0).map((r) => Number(r.valor)) : [];
  let origen = dias.length ? 'habito' : null;
  if (!dias.length && Array.isArray(salud)) { dias = salud.filter((d) => enRango(d?.fecha, lunes, hasta) && Number(d.pasos) > 0).map((d) => Number(d.pasos)); origen = dias.length ? 'salud' : null; }
  const [lo] = metaPasos(edad);
  const media = dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : 0;
  const caminar = dias.length
    ? { texto: `${miles(media)} pasos de media`, completa: media >= lo, sinApuntar: false, progreso: Math.min(1, media / lo), media, origen, nota: `Tu meta, ${textoMetaPasos(edad)}` }
    : { texto: SIN_APUNTAR, completa: false, sinApuntar: true, progreso: 0, sinHabito: !hp };

  // Movilidad: los días que cumplió su hábito de movilidad
  // (8/12/2026) y los de «Diez minutos de movilidad»: conviven con el hábito (cuenta cada día una vez)
  const hm = habitoMovilidad(habitos);
  const diasM = new Set([...(hm ? (registros || []).filter((r) => r.habito_id === hm.id && enRango(r.fecha, lunes, hasta) && cumpleHabito(hm, r.valor)).map((r) => r.fecha) : []), ...marcas('movilidad').map((h) => h.fecha)]);
  const nM = diasM.size;
  const conM = !!hm || activo('movilidad') || nM > 0;
  const movilidad = conM
    ? { texto: nM > MOVILIDAD_META ? `${nM} días` : `${nM} de ${MOVILIDAD_META} días`, completa: nM >= MOVILIDAD_META, sinApuntar: false, progreso: Math.min(1, nM / MOVILIDAD_META), sinHabito: !hm && !activo('movilidad') }
    : { texto: SIN_APUNTAR, completa: false, sinApuntar: true, progreso: 0, sinHabito: true };

  const por = { fuerza, cardio, caminar, movilidad };
  const piezas = PIEZAS.map((p) => ({ id: p.id, titulo: p.titulo, img: p.img, icono: p.icono, nota: null, ...por[p.id] }));
  const completas = piezas.filter((p) => p.completa).length;
  return { lunes, edad, piezas, completas, todas: completas === piezas.length, faltan: piezas.filter((p) => !p.completa).map((p) => p.id) };
}

// «Fuerza · 2 de 3 sesiones»
export const textoPieza = (p) => `${p.titulo} · ${p.texto}`;

// (Esencial) si falta una, cómo completarla: la primera que falte de cardio, caminar y movilidad (la fuerza ya la lleva su plan)
export const PROPUESTAS = {
  cardio: 'Te falta cardio: un paseo a paso vivo de 20 minutos ya suma',
  caminar: 'Te faltan pasos: diez minutos de paseo después de comer ya suman',
  movilidad: 'Te falta movilidad: cinco minutos al terminar tu sesión ya suman',
};
export function propuestaEsencial(base) {
  if (!base || base.todas) return null;
  const id = ['cardio', 'caminar', 'movilidad'].find((k) => base.faltan.includes(k));
  return id ? { id, texto: PROPUESTAS[id] } : null;
}

// (Hoy, los lunes) la semana pasada en una línea. Solo cuenta lo que tiene con qué medirse: la fuerza con plan, el cardio
// (que siempre se puede apuntar) y los pasos y la movilidad si los apunta. null si no hay nada que decir
const NOMBRE_FALTA = { fuerza: 'fuerza', cardio: 'cardio', caminar: 'pasos', movilidad: 'movilidad' };
export function lineaLunes(base) {
  if (!base) return null;
  if (base.todas) return `Tu semana base: ${SEMANA_COMPLETA.toLowerCase()}`;
  const medibles = base.piezas.filter((p) => !p.sinApuntar || p.id === 'cardio');
  const faltan = medibles.filter((p) => !p.completa).map((p) => NOMBRE_FALTA[p.id]);
  if (!faltan.length) return null;
  const lista = faltan.length === 1 ? faltan[0] : `${faltan.slice(0, -1).join(', ')} y ${faltan.at(-1)}`;
  return `Tu semana base: te faltó ${lista}`;
}

// Las plantillas para que el atleta se ponga él mismo el hábito que le falta (habito_sugerido_activar, migración 054)
export function habitoParaPieza(id, edad = null) {
  if (id === 'caminar') return { nombre: 'Pasos', tipo: 'numero', objetivo: metaPasos(edad)[0], unidad: 'pasos', sentido: 'al_menos', dias: 7, icono: 'pasos' };
  if (id === 'movilidad') return { nombre: '10 min de movilidad', tipo: 'si_no', objetivo: null, unidad: null, sentido: 'al_menos', dias: 3, icono: 'movilidad' };
  return null;
}

// ---------------------------------------------------------------- «Lo que hace por ti»: seis tarjetas con su sello y su fuente
// fuentes: [cita, qué dice, DOI o pmid:NNN] (como las de los protocolos)
export const BENEFICIOS = [
  { id: 'memoria', titulo: 'Tu memoria', img: 'beneficio-memoria', icono: 'enfoque', sello: 'prometedora',
    texto: 'Moverte con regularidad cuida tu memoria: en un ensayo, un año caminando hizo crecer la zona del cerebro que la guarda. El efecto es pequeño y llega con la constancia.',
    fuentes: [['Erickson y cols., Proc Natl Acad Sci U S A 2011', 'Un año caminando hizo crecer el hipocampo un 2 % en 120 mayores, frente a estiramientos', '10.1073/pnas.1015950108'],
      ['Firth y cols., NeuroImage 2018', 'Juntando los ensayos, el volumen total no cambia, pero se frena la pérdida en el hipocampo izquierdo (metaanálisis)', 'pmid:29113943']] },
  { id: 'sueno', titulo: 'Tu sueño', img: 'beneficio-sueno', icono: 'sueno', sello: 'solida',
    texto: 'Quien hace ejercicio con regularidad duerme mejor. Entrenar por la tarde no estropea el sueño; solo lo muy intenso justo antes de acostarte puede retrasarlo.',
    fuentes: [['Kredlow y cols., J Behav Med 2015', 'El ejercicio regular mejora la calidad del sueño (metaanálisis)', 'pmid:25596964'],
      ['Stutz y cols., Sports Med 2019', 'Entrenar por la tarde no empeora el sueño; solo lo intenso que acaba menos de una hora antes de acostarse puede retrasarlo (metaanálisis)', 'pmid:30374942']] },
  { id: 'animo', titulo: 'Tu ánimo', img: 'beneficio-animo', icono: 'sol', sello: 'prometedora',
    texto: 'Caminar, correr, el yoga y la fuerza mejoran los síntomas de depresión, con un efecto parecido al de la terapia. Ayuda, pero no sustituye al tratamiento: si estás mal, pide ayuda.',
    fuentes: [['Noetel y cols., BMJ 2024', 'Caminar o correr, el yoga y la fuerza tienen efectos moderados en la depresión, parecidos a la terapia (metaanálisis en red; certeza baja)', '10.1136/bmj-2023-075847']] },
  { id: 'corazon', titulo: 'Tu corazón', img: 'beneficio-corazon', icono: 'llama', sello: 'solida',
    texto: 'Las personas activas tienen menos infartos y viven más. En quien ya tiene enfermedad del corazón, lo que más se asocia con vivir más es seguir activo, más que perder peso.',
    fuentes: [['Paffenbarger y cols., N Engl J Med 1986', 'Los más activos murieron menos (16.936 personas)', 'pmid:3945246'],
      ['Blair y cols., JAMA 1996', 'La baja forma física pesa tanto como los factores de riesgo clásicos', 'pmid:8667564'],
      ['Moholdt y cols., J Am Coll Cardiol 2018', 'En 3.307 personas con enfermedad coronaria, seguir activo se asoció con vivir más; perder peso, no', 'pmid:29519349']] },
  { id: 'azucar', titulo: 'Tu azúcar', img: 'beneficio-azucar', icono: 'nutricion', sello: 'solida',
    texto: 'Cada sesión, de cardio o de fuerza, ayuda a tus músculos a usar el azúcar de la sangre. Con constancia, mejora su control.',
    fuentes: [['Colberg y cols., Diabetes Care 2016', 'El cardio y la fuerza mejoran el control de la glucosa en la diabetes tipo 2 (posicionamiento de la ADA)', '10.2337/dc16-1728']] },
  { id: 'tarde', titulo: 'Nunca es tarde', img: 'beneficio-tarde', icono: 'reloj', sello: 'solida',
    texto: 'Empezar a los 50 o a los 60 también cuenta: en Suecia, los hombres que empezaron a moverse entre los 50 y los 60 tenían, diez años después, el mismo riesgo de morir que los que siempre lo habían hecho. Y la fuerza mejora incluso pasados los 85.',
    fuentes: [['Byberg y cols., BMJ 2009', 'Quienes empezaron a moverse entre los 50 y los 60 acabaron con la mortalidad de los siempre activos', '10.1136/bmj.b688'],
      ['Fiatarone y cols., N Engl J Med 1994', 'Con 87 años de media, la fuerza mejoró en 10 semanas (100 personas)', 'pmid:8190152'],
      ['Reimers y cols., J Aging Res 2012', 'Ser activo se asocia con entre 0,4 y 6,9 años más de vida (revisión)', '10.1155/2012/243958']] },
];

// ---------------------------------------------------------------- «El consejo clásico, revisado»
// [consejo, veredicto, por qué, concepto de «Entrenar con cabeza» (logica/conceptos.js), fuente]
export const VEREDICTOS = { si: ['Sí', 'ok'], opcional: ['Opcional', 'morado'], matiz: ['Con matiz', 'aviso'], cambia: ['Cambia', 'alerta'] };
export const CONSEJOS = [
  ['Empieza con 1-3 semanas de cargas ligeras para aprender la técnica', 'si', 'Es lo que hacen las «Primeras 4 semanas» de Esencial.', 'tecnica', null],
  ['Descansa una semana antes de empezar', 'opcional', 'No hace falta. Si vienes de entrenar mucho, una semana sin entrenar tampoco te quita fuerza.', 'descarga', ['Bosquet y cols., Scand J Med Sci Sports 2013', 'Dejar de entrenar unas semanas apenas quita fuerza (metaanálisis)', 'pmid:23347054']],
  ['Pocas series bastan; una por ejercicio', 'matiz', 'Una serie ya da resultado; más series dan algo más, cada vez menos.', 'volumen', ['Pelland y cols., Sports Med 2026', 'Más series, algo más de músculo y fuerza, cada vez menos (metaanálisis)', 'pmid:41343037']],
  ['De 6 a 12 repeticiones', 'matiz', 'De 5 a 30 repeticiones hacen crecer el músculo si llegas cerca del fallo; para la fuerza máxima, mejor cargas altas.', 'carga', ['Schoenfeld y cols., J Strength Cond Res 2017', 'Cargas altas y bajas, músculo parecido; fuerza, mejor con cargas altas (metaanálisis)', 'pmid:28834797']],
  ['Tres días por semana', 'cambia', 'Lo que cuenta es el trabajo de la semana: dos días bien hechos bastan.', 'reparto', ['Schoenfeld y cols., J Sports Sci 2019', 'Con el mismo trabajo, la frecuencia apenas cambia el resultado', 'pmid:30558493']],
  ['Una semana libre cada 10-16 semanas', 'cambia', 'Se descarga cuando hay señales, no por calendario. Una semana sin entrenar dio el mismo músculo y algo menos de fuerza.', 'descarga', ['Coleman y cols., PeerJ 2024', 'Una semana sin entrenar a mitad de bloque: mismo músculo, algo menos de fuerza', '10.7717/peerj.16777']],
  ['Sube poco a poco y apúntalo todo', 'si', 'La app lo hace por ti.', 'progresar', null],
  ['Todas las series al fallo, y más allá', 'cambia', 'Cerca del fallo da casi lo mismo con menos fatiga; pasarse no añade.', 'esfuerzo', ['Refalo y cols., Sports Med 2023', 'Al fallo o cerca, músculo parecido (metaanálisis)', '10.1007/s40279-022-01784-y']],
  ['Nada de charlar en el gimnasio', 'matiz', 'Lo que importa es descansar lo que toca, no estar callado.', 'pausas', null],
  ['Hombres y mujeres, los mismos principios', 'si', 'Ganan fuerza y músculo con el mismo entrenamiento.', 'marco', ['Refalo y cols., PeerJ 2025', 'Mujeres y hombres ganan músculo parecido con el mismo entrenamiento', '10.7717/peerj.19042']],
];

export const PREGUNTAS_ENTRADA = [
  ['Ya entreno con mi plan. ¿Tengo que hacer algo más?', 'La fuerza ya la lleva tu plan. Lo que suma es moverte el resto del día (los pasos) y, si tu plan no lo trae, algo de cardio. «Tu semana base» te dice qué te falta.'],
  ['¿Tres días o dos?', 'Dos días bien hechos bastan. Si tu plan marca tres, sigue tu plan.'],
  ['¿Hay que llegar al fallo?', 'Cerca, sí; más allá, no hace falta.'],
  ['¿Tengo que descansar una semana cada cierto tiempo?', 'Solo cuando lo piden las señales: cansancio que no se va, el rendimiento que baja, dolores que se repiten. Tu plan la mete cuando toca.'],
  ['¿Entrenar por la noche me quita el sueño?', 'En general, no. Solo lo muy intenso que acaba menos de una hora antes de acostarte puede retrasarlo.'],
  ['¿Cuánto cardio necesito?', '150 minutos a la semana a ritmo moderado (puedes hablar, pero no cantar) o 75 a ritmo vigoroso. Vale en ratos de cualquier duración.'],
  ['Tengo 60 años y nunca he entrenado. ¿Merece la pena?', 'Sí: es justo cuando más se nota. Empieza suave y, si tienes alguna enfermedad, consúltalo antes.'],
];
export const CONSULTA_ENTRADA = 'Consulta antes si notas dolor en el pecho, mareo o una falta de aire rara al hacer esfuerzo, o si tienes una enfermedad del corazón, del riñón o diabetes y vas a empezar a hacer ejercicio intenso.';

// Para escuchar: los vídeos de Pelayo (como el campo `escuchar` de los protocolos)
export const ESCUCHAR_ENTRADA = [
  ['La mentira del «músculo que cura el cerebro»', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=KyIo6GbctGM', 'video'],
  ['No necesitas entrenar perfecto para mejorar tu salud', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=srEyEaiMisE', 'video'],
  ['ACSM 2026: lo que de verdad importa en fuerza', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=CRb5YGOJxkI', 'video'],
  ['Si tienes más de 35 estás perdiendo músculo', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=MMxYuCIf630', 'video'],
  ['Lo que el ejercicio le hace de verdad a tu azúcar', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=2-2uJmOwLdg', 'video'],
  ['Prescripción de ejercicio', 'Vídeo de Pelayo · YouTube', 'https://www.youtube.com/watch?v=HBuBV33QeN0', 'video'],
];

// Las fuentes de la semana base y de la revisión médica (las de las tarjetas y los consejos van con ellos)
export const FUENTES_ENTRADA = [
  ['Bull y cols., Br J Sports Med 2020', 'Directrices de la OMS de actividad física: 150-300 min moderados o 75-150 vigorosos y fuerza 2 días o más', '10.1136/bjsports-2020-102955'],
  ['Garber y cols., Med Sci Sports Exerc 2011', 'Posicionamiento del ACSM: movilidad y flexibilidad 2-3 días por semana', 'pmid:21694556'],
  ['Paluch y cols., Lancet Public Health 2022', 'Pasos al día y mortalidad (metaanálisis de 15 estudios)', '10.1016/S2468-2667(21)00302-9'],
  ['Riebe y cols., Med Sci Sports Exerc 2015', 'Cuándo consultar al médico antes de hacer ejercicio (ACSM)', 'pmid:26473759'],
];

// Lunes de la semana pasada y de esta (para Hoy y para el coach)
export const lunesPasado = (hoy) => sumarDias(lunesDe(hoy), -7);
