// FBE Esencial (sin coach, tanda 3): el catálogo de rutinas para quien va por su cuenta. Lógica pura y datos: las 63
// plantillas de la base de Pelayo y las 20 de hipertrofia (2/12/2026), cada una con su nombre exacto, su imagen, sus días,
// su familia y su opción, dónde se hace y con qué, desde qué nivel y para quién; sus textos en llano, la criba del principio (quién necesita «Primeras 4 semanas»)
// y el algoritmo que, con el cuestionario y «Tus gustos», recomienda dos o tres. Los ejercicios de cada rutina no están
// aquí: los da la base (esencial_catalogo). Va en su trozo: solo lo cargan las pantallas que lo usan.
// (este bloque de datos lo escribe un guion a partir de la lista de plantillas de Pelayo del 25/11/2026)

import { nivelDe, enGimnasio } from './esencial-gustos.js';
export { nivelDe, GUSTOS, preguntasGustos, limpiarGustos, gustosCompletos, necesitaPrimeras } from './esencial-gustos.js';

// [nombre, imagen, días, familia, opción, dónde ('g' gimnasio · 'c' casa), material que pide, nivel mínimo (0-4), para quién]
const FILAS = [
  ["Primeras 4 semanas", "rutina-primeras-4-semanas", 2, "primeras", null, "g", [], 0, ["iniciacion"]],
  ["Novato 2 días · FBE Esencial", "rutina-novato-2d", 2, "novato", null, "g", [], 0, ["iniciacion", "general"]],
  ["Novato 3 días · FBE Esencial", "rutina-novato-3d", 3, "novato", null, "g", [], 0, ["iniciacion", "general"]],
  ["2 días · Full body · A · Barra y básicos", "rutina-2d-fullbody-a", 2, "fullbody", "A", "g", ["barra"], 2, ["general"]],
  ["2 días · Full body · B · Máquinas y mancuernas", "rutina-2d-fullbody-b", 2, "fullbody", "B", "g", [], 1, ["general"]],
  ["2 días · Full body · C · Énfasis glúteo y pierna", "rutina-2d-fullbody-c", 2, "fullbody", "C", "g", [], 1, ["gluteo"]],
  ["2 días · Full body en casa, sin material", "rutina-2d-casa", 2, "casa", null, "c", [], 0, ["general"]],
  ["2 días · De viaje (hotel, 25–30 minutos)", "rutina-2d-viaje", 2, "viaje", null, "c", [], 0, ["viaje", "poco_tiempo"]],
  ["2 días · Mantenimiento mínimo (40 minutos)", "rutina-2d-mantenimiento", 2, "mantenimiento", null, "g", [], 1, ["poco_tiempo"]],
  ["2 días · Complemento a otro deporte (pádel, fútbol)", "rutina-2d-otro-deporte", 2, "deporte", null, "g", [], 1, ["deporte"]],
  ["3 días · Full body · A · Barra y básicos", "rutina-3d-fullbody-a", 3, "fullbody", "A", "g", ["barra"], 2, ["general"]],
  ["3 días · Full body · B · Máquinas y mancuernas", "rutina-3d-fullbody-b", 3, "fullbody", "B", "g", [], 1, ["general"]],
  ["3 días · Full body · C · Énfasis glúteo y pierna", "rutina-3d-fullbody-c", 3, "fullbody", "C", "g", [], 1, ["gluteo"]],
  ["3 días · Full body A y B + torso · A · Barra y básicos", "rutina-3d-fullbody-torso-a", 3, "fullbody_torso", "A", "g", ["barra"], 2, ["general", "torso"]],
  ["3 días · Full body A y B + torso · B · Máquinas y mancuernas", "rutina-3d-fullbody-torso-b", 3, "fullbody_torso", "B", "g", [], 1, ["general", "torso"]],
  ["3 días · Full body A y B + torso · C · Énfasis glúteo y pierna", "rutina-3d-fullbody-torso-c", 3, "fullbody_torso", "C", "g", [], 1, ["gluteo"]],
  ["3 días · Pierna, torso y full body · A · Barra y básicos", "rutina-3d-pierna-torso-fb-a", 3, "pierna_torso_fb", "A", "g", ["barra"], 2, ["general"]],
  ["3 días · Pierna, torso y full body · B · Máquinas y mancuernas", "rutina-3d-pierna-torso-fb-b", 3, "pierna_torso_fb", "B", "g", [], 1, ["general"]],
  ["3 días · Pierna, torso y full body · C · Énfasis glúteo y pierna", "rutina-3d-pierna-torso-fb-c", 3, "pierna_torso_fb", "C", "g", [], 1, ["gluteo"]],
  ["3 días · Fuerza en básicos", "rutina-3d-basicos", 3, "basicos", null, "g", ["barra"], 2, ["fuerza"]],
  ["3 días · Calistenia básica", "rutina-3d-calistenia", 3, "calistenia", null, "c", ["dominadas"], 1, ["calistenia"]],
  ["3 días · Fuerza para corredores", "rutina-3d-corredores", 3, "corredores", null, "g", [], 1, ["correr"]],
  ["3 días · Full body con gomas", "rutina-3d-gomas", 3, "gomas", null, "c", ["gomas"], 0, ["general"]],
  ["3 días · Full body con mancuernas y banco", "rutina-3d-mancuernas", 3, "mancuernas", null, "c", ["mancuernas", "banco"], 0, ["general"]],
  ["3 días · Full body en casa, sin material", "rutina-3d-casa", 3, "casa", null, "c", [], 0, ["general"]],
  ["3 días · Full body en estiramiento", "rutina-3d-estiramiento", 3, "estiramiento", null, "g", [], 2, ["general"]],
  ["3 días · Iniciación en casa", "rutina-3d-iniciacion-casa", 3, "iniciacion_casa", null, "c", [], 0, ["iniciacion"]],
  ["3 días · Iniciación en gimnasio, solo máquinas", "rutina-3d-iniciacion-maquinas", 3, "iniciacion", null, "g", [], 0, ["iniciacion"]],
  ["3 días · Salud y mayores de 60", "rutina-3d-salud-60", 3, "salud", null, "g", [], 0, ["salud", "mayores"]],
  ["4 días · Torso-pierna · A · Barra y básicos", "rutina-4d-torso-pierna-a", 4, "torso_pierna", "A", "g", ["barra"], 2, ["general"]],
  ["4 días · Torso-pierna · B · Máquinas y mancuernas", "rutina-4d-torso-pierna-b", 4, "torso_pierna", "B", "g", [], 1, ["general"]],
  ["4 días · Torso-pierna · C · Énfasis glúteo y pierna", "rutina-4d-torso-pierna-c", 4, "torso_pierna", "C", "g", [], 1, ["gluteo"]],
  ["4 días · Pierna, empuje, tirón + full body · A · Barra y básicos", "rutina-4d-pet-fullbody-a", 4, "pet_fullbody", "A", "g", ["barra"], 2, ["general"]],
  ["4 días · Pierna, empuje, tirón + full body · B · Máquinas y mancuernas", "rutina-4d-pet-fullbody-b", 4, "pet_fullbody", "B", "g", [], 2, ["general"]],
  ["4 días · Pierna, empuje, tirón + full body · C · Énfasis glúteo y pierna", "rutina-4d-pet-fullbody-c", 4, "pet_fullbody", "C", "g", [], 2, ["gluteo"]],
  ["4 días · Empuje, tirón, pierna + torso · A · Barra y básicos", "rutina-4d-etp-torso-a", 4, "etp_torso", "A", "g", ["barra"], 2, ["general", "torso"]],
  ["4 días · Empuje, tirón, pierna + torso · B · Máquinas y mancuernas", "rutina-4d-etp-torso-b", 4, "etp_torso", "B", "g", [], 2, ["general", "torso"]],
  ["4 días · Empuje, tirón, pierna + torso · C · Énfasis glúteo y pierna", "rutina-4d-etp-torso-c", 4, "etp_torso", "C", "g", [], 2, ["gluteo"]],
  ["4 días · PHUL (fuerza e hipertrofia)", "rutina-4d-phul", 4, "phul", null, "g", [], 2, ["fuerza", "general"]],
  ["4 días · Anterior-posterior", "rutina-4d-anterior-posterior", 4, "ant_post", null, "g", [], 2, ["general"]],
  ["4 días · Full body de alta frecuencia", "rutina-4d-fullbody-frecuencia", 4, "fb_frecuencia", null, "g", [], 2, ["general"]],
  ["4 días · Fuerza en básicos con variantes", "rutina-4d-basicos-variantes", 4, "basicos", null, "g", ["barra"], 3, ["fuerza"]],
  ["4 días · Torso-pierna con gomas y peso corporal", "rutina-4d-gomas", 4, "gomas", null, "c", ["gomas"], 0, ["general"]],
  ["4 días · Torso-pierna con mancuernas y banco", "rutina-4d-mancuernas", 4, "mancuernas", null, "c", ["mancuernas", "banco"], 0, ["general"]],
  ["4 días · Especialización de espalda", "rutina-4d-esp-espalda", 4, "esp", null, "g", [], 2, ["especializacion", "torso"]],
  ["4 días · Especialización de pecho", "rutina-4d-esp-pecho", 4, "esp", null, "g", [], 2, ["especializacion", "torso"]],
  ["4 días · Especialización de hombro y brazos", "rutina-4d-esp-hombro-brazos", 4, "esp", null, "g", [], 2, ["especializacion", "torso"]],
  ["4 días · Especialización de pierna (cuádriceps e isquios)", "rutina-4d-esp-pierna", 4, "esp", null, "g", [], 2, ["especializacion", "gluteo"]],
  ["4 días · Especialización de glúteo", "rutina-4d-esp-gluteo", 4, "esp", null, "g", [], 2, ["especializacion", "gluteo"]],
  ["5 días · PPL + torso-pierna · A · Barra y básicos", "rutina-5d-ppl-tp-a", 5, "ppl_tp", "A", "g", ["barra"], 2, ["general"]],
  ["5 días · PPL + torso-pierna · B · Máquinas y mancuernas", "rutina-5d-ppl-tp-b", 5, "ppl_tp", "B", "g", [], 2, ["general"]],
  ["5 días · PPL + torso-pierna · C · Énfasis glúteo y pierna", "rutina-5d-ppl-tp-c", 5, "ppl_tp", "C", "g", [], 2, ["gluteo"]],
  ["5 días · PHAT · A · Barra y básicos", "rutina-5d-phat-a", 5, "phat", "A", "g", ["barra"], 3, ["general"]],
  ["5 días · PHAT · B · Máquinas y mancuernas", "rutina-5d-phat-b", 5, "phat", "B", "g", [], 3, ["general"]],
  ["5 días · PHAT · C · Énfasis glúteo y pierna", "rutina-5d-phat-c", 5, "phat", "C", "g", [], 3, ["gluteo"]],
  ["5 días · Density · A · Barra y básicos", "rutina-5d-density-a", 5, "density", "A", "g", ["barra"], 2, ["general"]],
  ["5 días · Density · B · Máquinas y mancuernas", "rutina-5d-density-b", 5, "density", "B", "g", [], 2, ["general"]],
  ["5 días · Density · C · Énfasis glúteo y pierna", "rutina-5d-density-c", 5, "density", "C", "g", [], 2, ["gluteo"]],
  ["5 días · Torso-pierna + full body", "rutina-5d-tp-fullbody", 5, "tp_fb", null, "g", [], 2, ["general"]],
  ["6 días · PPL ×2 · A · Barra y básicos", "rutina-6d-ppl2-a", 6, "ppl2", "A", "g", ["barra"], 3, ["general"]],
  ["6 días · PPL ×2 · B · Máquinas y mancuernas", "rutina-6d-ppl2-b", 6, "ppl2", "B", "g", [], 3, ["general"]],
  ["6 días · PPL ×2 · C · Énfasis glúteo y pierna", "rutina-6d-ppl2-c", 6, "ppl2", "C", "g", [], 3, ["gluteo"]],
  ["6 días · Arnold (pecho-espalda, hombro-brazos, pierna)", "rutina-6d-arnold", 6, "arnold", null, "g", [], 3, ["torso", "general"]],
  // (2/12/2026) Las 20 de hipertrofia: sus plantillas van en un SQL aparte (el repositorio es público) y su esfuerzo en FBE
  // Esencial, con la migración 118. Nivel mínimo, el de su rutina: primer año y exprés, desde unos meses; con experiencia,
  // un año o más (y con barra); avanzado, cinco años o más.
  ["2 días · Full body · Hipertrofia, primer año", "rutina-hip-2d-fb-inicio", 2, "hipertrofia", null, "g", [], 1, ["general", "musculo"]],
  ["2 días · Full body · Hipertrofia exprés", "rutina-hip-2d-fb-expres", 2, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["3 días · Full body · Hipertrofia, primer año", "rutina-hip-3d-fb-inicio", 3, "hipertrofia", null, "g", [], 1, ["general", "musculo"]],
  ["3 días · Full body · Hipertrofia, con experiencia", "rutina-hip-3d-fb-exp", 3, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["3 días · Full body · Hipertrofia exprés", "rutina-hip-3d-fb-expres", 3, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["4 días · Torso-pierna · Hipertrofia, primer año", "rutina-hip-4d-tp-inicio", 4, "hipertrofia", null, "g", [], 1, ["general", "musculo"]],
  ["4 días · Torso-pierna · Hipertrofia, con experiencia", "rutina-hip-4d-tp-exp", 4, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["4 días · Torso-pierna · Hipertrofia exprés", "rutina-hip-4d-tp-expres", 4, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["4 días · Full body · Hipertrofia, primer año", "rutina-hip-4d-fb-inicio", 4, "hipertrofia", null, "g", [], 1, ["general", "musculo"]],
  ["4 días · Full body · Hipertrofia, con experiencia", "rutina-hip-4d-fb-exp", 4, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["4 días · Full body · Hipertrofia exprés", "rutina-hip-4d-fb-expres", 4, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["5 días · Full body · Hipertrofia, avanzado", "rutina-hip-5d-fb-avanzado", 5, "hipertrofia", null, "g", ["barra"], 4, ["general", "musculo"]],
  ["5 días · Full body · Hipertrofia exprés", "rutina-hip-5d-fb-expres", 5, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["5 días · Torso-pierna + empuje, tirón, pierna · Hipertrofia, con experiencia", "rutina-hip-5d-tp-ppl-exp", 5, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["5 días · Torso-pierna + empuje, tirón, pierna · Hipertrofia exprés", "rutina-hip-5d-tp-ppl-expres", 5, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["6 días · Torso-pierna ×3 · Hipertrofia, con experiencia", "rutina-hip-6d-tp-exp", 6, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["6 días · Torso-pierna ×3 · Hipertrofia exprés", "rutina-hip-6d-tp-expres", 6, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
  ["6 días · Empuje, tirón, pierna ×2 · Hipertrofia, primer año", "rutina-hip-6d-ppl-inicio", 6, "hipertrofia", null, "g", [], 1, ["general", "musculo"]],
  ["6 días · Empuje, tirón, pierna ×2 · Hipertrofia, con experiencia", "rutina-hip-6d-ppl-exp", 6, "hipertrofia", null, "g", ["barra"], 2, ["general", "musculo"]],
  ["6 días · Empuje, tirón, pierna ×2 · Hipertrofia exprés", "rutina-hip-6d-ppl-expres", 6, "hipertrofia", null, "g", [], 1, ["general", "musculo", "poco_tiempo"]],
];

// La familia de cada reparto con opciones A, B y C: [título en llano, qué es]
const FAMILIAS = {
  fullbody: ["Cuerpo entero", "Todo el cuerpo en cada sesión, con al menos un día de descanso entre una y otra."],
  fullbody_torso: ["Cuerpo entero y un día de torso", "Dos días de cuerpo entero y un tercero de torso: pierna dos veces por semana y algo más de tren superior."],
  pierna_torso_fb: ["Pierna, torso y cuerpo entero", "Un día de pierna, uno de torso y uno de cuerpo entero: cada músculo, dos veces por semana en tres días."],
  torso_pierna: ["Torso y pierna", "Dos días de pierna y dos de torso, alternados: cada músculo, dos veces por semana."],
  pet_fullbody: ["Pierna, empuje, tirón y cuerpo entero", "Un día de pierna, uno de empuje y uno de tirón, y un cuarto de cuerpo entero, más corto, de recordatorio."],
  etp_torso: ["Empuje, tirón, pierna y torso", "Empuje, tirón y pierna, y un cuarto día de torso: para dar prioridad al tren superior."],
  ppl_tp: ["Empuje, tirón, pierna, torso y pierna", "Empuje, tirón y pierna en la primera mitad de la semana, y un torso y una segunda pierna en la segunda."],
  phat: ["Fuerza y volumen en cinco días (PHAT)", "Dos días pesados (torso y pierna), un descanso y tres días con más repeticiones: fuerza y volumen en la misma semana."],
  density: ["Superseries y descansos cortos (Density)", "Superseries de músculos opuestos con descansos cortos: más trabajo por minuto y sesiones de unos 50 minutos."],
  ppl2: ["Empuje, tirón y pierna, dos veces", "Empuje, tirón y pierna dos veces por semana, con ejercicios distintos en la segunda vuelta. Un día de descanso."],
  primeras: ['Primeras 4 semanas', 'Las cuatro semanas de la guía para empezar de cero: dos días, cinco ejercicios y una semana final de marcas.'],
  novato: ['Novato', 'La sesión que ya conoces de tus primeras semanas, subiendo kilos semana a semana.'],
};
// Las que van sueltas: nombre sin los días → [título en llano, qué es]
const SUELTAS = {
  "Complemento a otro deporte (pádel, fútbol)": ["Fuerza para tu otro deporte", "Dos días de fuerza para acompañar al pádel, al fútbol o a otro deporte de cambios de dirección: pierna, laterales, isquios y hombro."],
  "De viaje (hotel, 25–30 minutos)": ["De viaje", "Dos sesiones cortas de cuerpo entero, sin material, en 25-30 minutos: para no perder el hilo cuando estás fuera."],
  "Full body en casa, sin material": ["Cuerpo entero en casa, sin material", "Cuerpo entero en casa sin nada (como mucho, una silla y una mochila cargada). Si tienes una barra de dominadas, mejor."],
  "Mantenimiento mínimo (40 minutos)": ["Mantenimiento mínimo", "Dos sesiones de 40 minutos para épocas de poco tiempo: un ejercicio grande por movimiento y pocas series duras. Mantiene lo ganado."],
  "Calistenia básica": ["Calistenia básica", "Tres días con tu propio peso para dominar dominadas, fondos y la sentadilla a una pierna. Hace falta una barra y unas paralelas."],
  "Fuerza en básicos": ["Fuerza en los básicos", "Sentadilla, press banca y peso muerto, un día para cada uno, con los accesorios justos. Para subir tus marcas."],
  "Fuerza para corredores": ["Fuerza para corredores", "Tres días pensados para quien corre: una pierna cada vez, isquios y gemelo fuertes, cadera estable y lo justo de torso."],
  "Full body con gomas": ["Cuerpo entero con gomas", "Cuerpo entero solo con gomas (una larga y una minibanda)."],
  "Full body con mancuernas y banco": ["Cuerpo entero con mancuernas y banco", "Cuerpo entero con un par de mancuernas y un banco: lo que cabe en casa."],
  "Full body en estiramiento": ["Cuerpo entero en estiramiento", "Ejercicios que cargan el músculo estirado (sentadilla profunda, peso muerto rumano, press con mancuernas), bajando lento y con pausa abajo."],
  "Iniciación en casa": ["Iniciación en casa", "Para empezar en casa: movimientos sencillos y lejos del límite."],
  "Iniciación en gimnasio, solo máquinas": ["Iniciación en el gimnasio, solo máquinas", "Para empezar en el gimnasio solo con máquinas guiadas: fácil de aprender y de progresar."],
  "Salud y mayores de 60": ["Salud y mayores de 60", "Para ganar fuerza con seguridad: máquinas, levantarse de la silla con carga, agarre y equilibrio."],
  "Anterior-posterior": ["Delante y detrás", "La parte de delante del cuerpo un día y la de atrás otro, dos veces cada una: pierna y torso en todas las sesiones."],
  "Especialización de espalda": ["Especialización de espalda", "Tres días con la espalda como protagonista y el resto en mantenimiento. Para 6-8 semanas; después, vuelve a un reparto equilibrado."],
  "Especialización de glúteo": ["Especialización de glúteo", "Tres días de glúteo y pierna, desde todos los ángulos, y uno de torso. Para 6-8 semanas; después, vuelve a un reparto equilibrado."],
  "Especialización de hombro y brazos": ["Especialización de hombro y brazos", "Tres días con hombro y brazos como protagonistas y el resto en mantenimiento. Para 6-8 semanas; después, vuelve a un reparto equilibrado."],
  "Especialización de pecho": ["Especialización de pecho", "Tres días con el pecho como protagonista y el resto en mantenimiento. Para 6-8 semanas; después, vuelve a un reparto equilibrado."],
  "Especialización de pierna (cuádriceps e isquios)": ["Especialización de pierna", "Tres días de pierna (cuádriceps e isquios) y el torso en mantenimiento. Para 6-8 semanas; después, vuelve a un reparto equilibrado."],
  "Fuerza en básicos con variantes": ["Fuerza en los básicos, con variantes", "Cuatro días al estilo powerlifting: sentadilla y banca dos veces y peso muerto, cada uno con la variante que ataca su punto débil."],
  "Full body de alta frecuencia": ["Cuerpo entero, cuatro días", "Cuatro días de cuerpo entero con ejercicios distintos: cada músculo, muchas veces y pocas series cada vez."],
  "PHUL (fuerza e hipertrofia)": ["Fuerza y volumen en cuatro días (PHUL)", "Torso y pierna pesados al principio de la semana, y torso y pierna con más repeticiones al final."],
  "Torso-pierna con gomas y peso corporal": ["Torso y pierna con gomas", "Torso y pierna dos veces por semana con gomas y tu propio peso."],
  "Torso-pierna con mancuernas y banco": ["Torso y pierna con mancuernas y banco", "Torso y pierna dos veces por semana con mancuernas y un banco."],
  "Torso-pierna + full body": ["Torso, pierna y cuerpo entero", "Torso y pierna dos veces y un quinto día de cuerpo entero para repartir más series en la semana."],
  "Arnold (pecho-espalda, hombro-brazos, pierna)": ["Pecho y espalda, hombro y brazos, y pierna", "El reparto clásico: pecho y espalda, hombro y brazos, y pierna, dos veces por semana."],
};
// Las 20 de hipertrofia: nombre exacto → [título en llano («reparto · nivel»), qué es]
const HIPERTROFIA = {
  "2 días · Full body · Hipertrofia, primer año": ["Cuerpo entero para ganar músculo · Primer año", "Dos días de cuerpo entero, sobre todo con máquinas, en sesiones de 60-90 minutos: lo básico bien hecho para tu primer año ganando músculo."],
  "2 días · Full body · Hipertrofia exprés": ["Cuerpo entero para ganar músculo · Exprés: 45-60 minutos", "Dos días de cuerpo entero en 45-60 minutos, con superseries para que te cunda el tiempo: para ganar músculo cuando vas justo de tiempo."],
  "3 días · Full body · Hipertrofia, primer año": ["Cuerpo entero para ganar músculo · Primer año", "Tres días de cuerpo entero, sobre todo con máquinas, en sesiones de 60-90 minutos: cada músculo, tres veces por semana, en tu primer año ganando músculo."],
  "3 días · Full body · Hipertrofia, con experiencia": ["Cuerpo entero para ganar músculo · Con experiencia", "Tres días de cuerpo entero con sentadilla, press banca y peso muerto, en sesiones de 60-90 minutos: para seguir ganando músculo cuando ya llevas un tiempo entrenando."],
  "3 días · Full body · Hipertrofia exprés": ["Cuerpo entero para ganar músculo · Exprés: 45-60 minutos", "Tres días de cuerpo entero en 45-60 minutos, con superseries para que te cunda el tiempo: para ganar músculo cuando vas justo de tiempo."],
  "4 días · Torso-pierna · Hipertrofia, primer año": ["Torso y pierna para ganar músculo · Primer año", "Dos días de torso y dos de pierna, alternados y sobre todo con máquinas, en sesiones de 60-90 minutos: cada músculo, dos veces por semana, en tu primer año."],
  "4 días · Torso-pierna · Hipertrofia, con experiencia": ["Torso y pierna para ganar músculo · Con experiencia", "Dos días de torso y dos de pierna con sentadilla, press banca y peso muerto, en sesiones de 60-90 minutos: para seguir ganando músculo cuando ya llevas un tiempo entrenando."],
  "4 días · Torso-pierna · Hipertrofia exprés": ["Torso y pierna para ganar músculo · Exprés: 45-60 minutos", "Dos días de torso y dos de pierna en 45-60 minutos, con superseries para que te cunda el tiempo: cada músculo, dos veces por semana."],
  "4 días · Full body · Hipertrofia, primer año": ["Cuerpo entero para ganar músculo · Primer año", "Cuatro días de cuerpo entero, sobre todo con máquinas, en sesiones de 60-90 minutos: el trabajo de la semana repartido en más días, en tu primer año."],
  "4 días · Full body · Hipertrofia, con experiencia": ["Cuerpo entero para ganar músculo · Con experiencia", "Cuatro días de cuerpo entero con sentadilla, press banca y peso muerto, en sesiones de 60-90 minutos: el trabajo de la semana, más repartido."],
  "4 días · Full body · Hipertrofia exprés": ["Cuerpo entero para ganar músculo · Exprés: 45-60 minutos", "Cuatro días de cuerpo entero en 45-60 minutos, con superseries: el trabajo de la semana repartido en sesiones cortas."],
  "5 días · Full body · Hipertrofia, avanzado": ["Cuerpo entero para ganar músculo · Avanzado", "Cinco días de cuerpo entero con sentadilla, press banca y peso muerto, en sesiones de 60-90 minutos: para quien lleva muchos años entrenando y necesita más series repartidas en la semana."],
  "5 días · Full body · Hipertrofia exprés": ["Cuerpo entero para ganar músculo · Exprés: 45-60 minutos", "Cinco días de cuerpo entero en 45-60 minutos, con superseries: mucho trabajo a la semana en sesiones cortas."],
  "5 días · Torso-pierna + empuje, tirón, pierna · Hipertrofia, con experiencia": ["Torso, pierna, empuje y tirón para ganar músculo · Con experiencia", "Un día de torso y uno de pierna más pesados y, después, empuje, tirón y pierna con más repeticiones, en sesiones de 60-90 minutos."],
  "5 días · Torso-pierna + empuje, tirón, pierna · Hipertrofia exprés": ["Torso, pierna, empuje y tirón para ganar músculo · Exprés: 45-60 minutos", "Un día de torso y uno de pierna más pesados y, después, empuje, tirón y pierna con más repeticiones, en 45-60 minutos y con superseries."],
  "6 días · Torso-pierna ×3 · Hipertrofia, con experiencia": ["Torso y pierna, tres veces, para ganar músculo · Con experiencia", "Torso y pierna tres veces por semana: una vuelta pesada, otra de volumen y otra con muchas repeticiones, en sesiones de 60-90 minutos."],
  "6 días · Torso-pierna ×3 · Hipertrofia exprés": ["Torso y pierna, tres veces, para ganar músculo · Exprés: 45-60 minutos", "Torso y pierna tres veces por semana: una vuelta pesada, otra de volumen y otra con muchas repeticiones, en 45-60 minutos y con superseries."],
  "6 días · Empuje, tirón, pierna ×2 · Hipertrofia, primer año": ["Empuje, tirón y pierna, dos veces, para ganar músculo · Primer año", "Empuje, tirón y pierna dos veces por semana, sobre todo con máquinas: la primera vuelta más pesada y la segunda con más repeticiones, en sesiones de 60-90 minutos."],
  "6 días · Empuje, tirón, pierna ×2 · Hipertrofia, con experiencia": ["Empuje, tirón y pierna, dos veces, para ganar músculo · Con experiencia", "Empuje, tirón y pierna dos veces por semana con sentadilla, press banca y peso muerto: la primera vuelta más pesada y la segunda con más repeticiones, en sesiones de 60-90 minutos."],
  "6 días · Empuje, tirón, pierna ×2 · Hipertrofia exprés": ["Empuje, tirón y pierna, dos veces, para ganar músculo · Exprés: 45-60 minutos", "Empuje, tirón y pierna dos veces por semana en 45-60 minutos, con superseries: la primera vuelta más pesada y la segunda con más repeticiones."],
};
const OPCIONES = {
  A: ['Barra y básicos', 'Con barra: sentadilla, press banca y peso muerto como base. Para quien ya los domina.'],
  B: ['Máquinas y mancuernas', 'Con máquinas, poleas y mancuernas: fácil de aprender y de progresar.'],
  C: ['Énfasis glúteo y pierna', 'Con más series de glúteo y pierna que de torso: hip thrust, búlgara y abducciones.'],
};

export const NOMBRE_NIVEL = ['Para empezar', 'Desde unos meses entrenando', 'Con un año o más entrenando', 'Con tres años o más entrenando', 'Con cinco años o más entrenando'];

// Cada rutina, con su título y su texto en llano (sin «PHAT» ni «PPL» sin explicar)
export const RUTINAS = FILAS.map(([nombre, imagen, dias, familia, opcion, donde, material, nivel, para]) => {
  const [titulo, texto] = HIPERTROFIA[nombre] || SUELTAS[nombre.replace(/^\d d\u00edas \u00b7 /, '')] || FAMILIAS[familia];
  return {
    nombre, imagen, dias, familia, opcion, donde, material, nivel, para,
    titulo: opcion ? `${titulo} · ${OPCIONES[opcion][0]}` : familia === 'novato' ? `Novato, ${dias} días` : titulo,
    texto: opcion ? `${texto} ${OPCIONES[opcion][1]}` : familia === 'novato' && dias === 3 ? `${texto} Con un tercer día de alternativas.` : texto,
  };
});
export const rutinaDe = (nombre) => RUTINAS.find((r) => r.nombre === nombre) || null;
// Las de temporada (unas semanas y volver a la suya) y las que no se eligen (se llega a ellas por su camino)
export const DE_TEMPORADA = ['viaje', 'mantenimiento'];
const NO_ELEGIBLES = ['primeras'];
export const textoDias = (d) => `${d} días a la semana`;
export const textoMaterial = (r) => (r.donde === 'g' ? (r.opcion === 'A' || r.material.includes('barra') ? 'Gimnasio con barra y rack' : 'Gimnasio')
  : r.material.includes('dominadas') ? 'Barra de dominadas y paralelas' : r.material.includes('mancuernas') ? 'Mancuernas y banco' : r.material.includes('gomas') ? 'Gomas' : 'Sin material');

// ---------- (4/12/2026, capítulo de distribución y frecuencia, decisión A) El reparto, en el recomendador ----------
// Cuerpo entero de 4 y 5 días (los mismos músculos en días seguidos): detrás de torso y pierna hasta los tres años de
// experiencia. A partir de los 60: como mucho 4 días, y por delante las rutinas que dejan un día de descanso entre
// sesiones (las de 2 y 3 días). Y un aviso en las de 5 y 6 días a quien lleva menos de un año. Es orden y avisos: no se
// quita ninguna rutina ni se le cambia el nivel.
export const esCuerpoEnteroLargo = (r) => !!r && r.dias >= 4 && r.dias <= 5 && /^\d d\u00edas \u00b7 Full body( \u00b7 |$)/.test(r.nombre);
export const DIAS_MAYORES = 4;
export const AVISO_MUCHOS_DIAS = 'Al empezar, con dos o tres días se progresa muy bien. Deja esta para más adelante.';
export const AVISO_CUERPO_ENTERO = 'Entrenar todo el cuerpo tantos días pide experiencia. Antes, prueba torso y pierna de cuatro días.';
export const PORQUE_DESCANSO = 'Con un día de descanso entre sesiones, para recuperarte bien';

// ---------- El algoritmo: dos o tres rutinas recomendadas, cada una con su porqué ----------
// cuestionario: { experiencia, dias_semana, minutos_sesion, lugar, material, objetivos }; gustos: los de arriba;
// disponibles: los nombres que hay en el catálogo (null: todos); actual: la que lleva ahora (no se recomienda otra vez);
// trasPrimeras: acaba «Primeras 4 semanas» (la de novato de sus días va la primera: es su continuación).
// Devuelve [{ rutina, porque: [frases], nota }] (la primera, la recomendada) y nunca menos de dos.
// (3/12/2026, capítulo de selección) incompletas: los nombres de las que no cubren los seis movimientos básicos: para quien
// empieza bajan en la lista (las de casa, viaje u otro deporte van por su lado)
// (27/12/2026, los bloques) solo: (rutina) => ¿sirve para la meta de su bloque?; sin él, como siempre
export function recomendar({ cuestionario: c = {}, gustos: g = {}, disponibles = null, actual = null, trasPrimeras = false, incompletas = null, solo = null } = {}) {
  const n = nivelDe(c.experiencia);
  const gym = enGimnasio(c);
  const mat = Array.isArray(c.material) ? c.material : [];
  const objetivos = Array.isArray(c.objetivos) ? c.objetivos : c.objetivo ? [c.objetivo] : [];
  const hay = (r) => !disponibles || disponibles.includes(r.nombre);
  // Nivel con el que se elige: tras un parón largo o sin soltura con los movimientos, uno menos
  const nEfectivo = Math.max(1, n - (g.ahora === 'parado' || g.tecnica === 'no' ? 1 : 0));
  const tope = nEfectivo <= 1 ? 4 : nEfectivo === 2 ? 5 : 6;
  const pedidos = Math.min(Math.max(Math.round(Number(c.dias_semana)) || 3, 2), 6);
  const mayor = g.mayor === 'si';
  const dias = Math.min(pedidos, mayor ? Math.min(tope, DIAS_MAYORES) : tope);
  const conBarra = gym && g.barra === 'si' && n >= 2 && (!mat.length || mat.includes('barra'));
  // (las de novato son la continuación de «Primeras 4 semanas»: van aparte; las de corredores y de otro deporte, solo a
  // quien corre o lo hace)
  const puede = (r) => hay(r) && (!solo || solo(r)) && !NO_ELEGIBLES.includes(r.familia) && !DE_TEMPORADA.includes(r.familia) && r.nombre !== actual
    && r.familia !== 'novato' && (!r.para.includes('correr') || g.otro === 'correr') && (!r.para.includes('deporte') || g.otro === 'deporte')
    && r.nivel <= nEfectivo && (r.donde === 'g' ? gym && (!r.material.includes('barra') || conBarra) : !gym && r.material.every((m) => mat.includes(m)));
  const DE_SERIE = { 2: 'fullbody', 3: 'fullbody', 4: 'torso_pierna', 5: 'ppl_tp', 6: 'ppl2' };
  const opcion = g.prioridad === 'gluteo' ? 'C' : conBarra && (g.prioridad === 'fuerza' || n >= 3) ? 'A' : 'B';
  const puntos = (r) => {
    const porque = [];
    let p = 0;
    if (r.dias === dias) { p += 6; porque.push(dias === pedidos ? `Son los ${dias} días que tienes` : `Con tu experiencia, mejor ${dias} días que ${pedidos}`); } else p -= 3 * Math.abs(r.dias - dias);
    if (r.opcion && r.opcion === opcion) { p += 3; porque.push(opcion === 'C' ? 'Da prioridad a glúteo y pierna, como pides' : opcion === 'A' ? 'Dominas los básicos con barra' : 'Con máquinas y mancuernas: fácil de progresar'); }
    else if (r.opcion) porque.push(r.opcion === 'C' ? 'Con más trabajo de glúteo y pierna' : r.opcion === 'A' ? 'Con barra: sentadilla, press banca y peso muerto' : 'Con máquinas y mancuernas');
    if (r.familia === DE_SERIE[r.dias]) p += 2;
    // (lo suyo va primero aunque no sea de sus días: quien corre, quien hace otro deporte y quien tiene 60 o más)
    if (g.otro === 'correr' && r.para.includes('correr')) { p += 16; porque.unshift('Pensada para quien corre'); }
    if (g.otro === 'deporte' && r.para.includes('deporte')) { p += 16; porque.unshift('Acompaña a tu otro deporte sin cargarte de más'); }
    if ((g.mayor === 'si' || g.prioridad === 'salud') && r.para.includes('salud')) { p += g.mayor === 'si' ? 16 : 4; porque.unshift(g.mayor === 'si' ? 'Hecha para ganar fuerza con seguridad a partir de los 60' : 'Para ganar fuerza con seguridad'); }
    if (g.prioridad === 'fuerza' && r.para.includes('fuerza')) { p += 4; porque.push('Gira alrededor de tus marcas en los básicos'); }
    const masTorso = ['etp_torso', 'fullbody_torso'].includes(r.familia);
    if (g.prioridad === 'torso' && (masTorso || (r.para.includes('torso') && !r.para.includes('especializacion')))) { p += 3; porque.push('Con algo más de trabajo de torso'); }
    if (g.prioridad === 'gluteo' && masTorso) p -= 3;
    if (g.prioridad === 'gluteo' && r.para.includes('gluteo') && !r.opcion && !r.para.includes('especializacion')) p += 2;
    if (r.para.includes('especializacion')) p -= 6;   // (las especializaciones se eligen a mano, para unas semanas)
    // (capítulo de distribución y frecuencia) cuerpo entero de 4 y 5 días, detrás hasta los tres años de experiencia; y a
    // partir de los 60, por delante las que dejan un día de descanso entre sesiones (y nada de más de cuatro días)
    if (esCuerpoEnteroLargo(r) && n < 3) p -= 5;
    if (mayor) {
      if (r.dias <= 3) { p += 7; porque.unshift(PORQUE_DESCANSO); }
      if (r.dias > DIAS_MAYORES) p -= 12;
      if (esCuerpoEnteroLargo(r)) p -= 6;
    }
    if (nEfectivo <= 1 && incompletas?.has?.(r.nombre) && r.donde === 'g' && !r.para.includes('correr') && !r.para.includes('deporte')) p -= 4;
    // (2/12/2026) las de hipertrofia: para quien quiere ganar músculo (las exprés, si tiene poco tiempo; las de primer año,
    // no para quien lleva años)
    if (r.familia === 'hipertrofia') {
      if (objetivos.includes('musculo')) { p += 3; porque.push('Pensada para ganar músculo, como buscas'); }
      const min = Number(c.minutos_sesion) || 0;
      if (r.para.includes('poco_tiempo')) { if (min > 0 && min <= 60) { p += 2; porque.push('Sesiones de 45-60 minutos'); } else p -= 2; }
      else if (min > 0 && min <= 50) p -= 3;   // (las demás son de 60-90 minutos)
      if (r.nivel <= 1 && !r.para.includes('poco_tiempo') && n >= 3) p -= 3;
    }
    if (r.para.includes('iniciacion') && n >= 2) p -= 5;
    if (r.para.includes('iniciacion') && nEfectivo <= 1 && (g.tecnica === 'no' || g.ahora === 'parado')) { p += 3; porque.push('Para volver a coger el hilo sin prisa'); }
    if (Number(c.minutos_sesion) > 0 && Number(c.minutos_sesion) <= 45 && r.familia === 'density') { p += 2; porque.push('Sesiones más cortas, con descansos breves'); }
    if (!gym) porque.push(r.material.length ? `Con lo que tienes en casa: ${textoMaterial(r).toLowerCase()}` : 'Sin material: en casa o donde estés');
    if (!porque.length) porque.push(objetivos.includes('musculo') ? 'Un reparto equilibrado para ganar músculo' : 'Un reparto equilibrado para tu nivel');
    return { p, porque };
  };
  const todas = RUTINAS.filter(puede).map((r) => ({ rutina: r, ...puntos(r) })).sort((a, b) => b.p - a.p || a.rutina.dias - b.rutina.dias || a.rutina.nombre.localeCompare(b.rutina.nombre));
  // Variedad: no tres veces la misma familia (la misma con otra opción puede ir, una vez)
  const out = [];
  for (const x of todas) {
    if (out.length >= 3) break;
    const misma = out.filter((y) => y.rutina.familia === x.rutina.familia).length;
    if (misma >= (out.length < 2 ? 1 : 2) && todas.some((z) => !out.includes(z) && z.rutina.familia !== x.rutina.familia && (z.rutina.dias === dias || out.length >= 2) && z.p > -8)) continue;
    out.push(x);
  }
  // Nunca menos de dos: si no hay más que encajen, las de siempre de su sitio (aunque no sean de sus días)
  if (out.length < 2) {
    const reserva = RUTINAS.filter((r) => hay(r) && (!solo || solo(r)) && r.nombre !== actual && !out.some((y) => y.rutina === r) && !NO_ELEGIBLES.includes(r.familia) && !DE_TEMPORADA.includes(r.familia)
      && r.familia !== 'novato' && !r.para.includes('correr') && !r.para.includes('deporte')
      && (gym ? r.donde === 'g' && !r.material.length && r.nivel <= Math.max(1, nEfectivo) : r.donde === 'c' && !r.material.length))
      .sort((a, b) => Math.abs(a.dias - dias) - Math.abs(b.dias - dias) || a.nivel - b.nivel);
    for (const r of reserva) { if (out.length >= 2) break; out.push({ rutina: r, p: -99, porque: [gym ? 'Una opción segura para tu nivel' : 'Sin material: en casa o donde estés'] }); }
  }
  const lista = out.map(({ rutina, porque }) => ({ rutina, porque: porque.slice(0, 2), nota: rutina.dias !== pedidos ? `Es de ${rutina.dias} días: al elegirla, tus días pasan a ser ${rutina.dias}.` : null }));
  // (28/12/2026) en casa, no: la de novato es de gimnasio
  if (!trasPrimeras || !gym) return lista;
  // Tras «Primeras 4 semanas»: la de novato de sus días (2 o 3), la primera; después, dos de las de arriba
  const novato = RUTINAS.find((r) => r.familia === 'novato' && r.dias === (pedidos >= 3 ? 3 : 2) && hay(r) && r.nombre !== actual);
  return novato ? [{ rutina: novato, porque: ['La continuación de tus primeras semanas', 'Empiezas con los kilos de tus marcas'], nota: null }, ...lista.slice(0, 2)] : lista;
}

// ---------- Todo el catálogo: cada rutina con su aviso, si no es para él ----------
// → [{ rutina, aviso }] (aviso null: le encaja). Sin «Primeras 4 semanas» (a esa se llega por la criba).
export function catalogoPara({ cuestionario: c = {}, gustos: g = {}, disponibles = null, trasPrimeras = false } = {}) {
  const n = nivelDe(c.experiencia), gym = enGimnasio(c), mat = Array.isArray(c.material) ? c.material : [];
  return RUTINAS.filter((r) => (!disponibles || disponibles.includes(r.nombre)) && !NO_ELEGIBLES.includes(r.familia)).map((r) => {
    const avisos = [];
    if (r.familia === 'novato' && !trasPrimeras) avisos.push('Es la continuación de «Primeras 4 semanas»: sin haberlas hecho, mejor una de tus recomendadas.');
    if (r.nivel > Math.max(1, n)) avisos.push(`${NOMBRE_NIVEL[r.nivel]}: con menos, mejor una de las recomendadas.`);
    if (r.donde === 'g' && !gym) avisos.push('Es de gimnasio, y dijiste que entrenas en casa.');
    if (r.donde === 'c' && r.material.some((m) => !mat.includes(m)) && !gym) avisos.push(`Pide ${textoMaterial(r).toLowerCase()}.`);
    if (r.material.includes('barra') && gym && g.barra === 'no') avisos.push('Va con barra: sentadilla, press banca y peso muerto. Dijiste que aún no los dominas.');
    if (r.para.includes('especializacion')) avisos.push('Es para unas semanas (6-8), no para todo el año.');
    // (capítulo de distribución y frecuencia) las de 5 y 6 días con menos de un año, y el cuerpo entero de 4 y 5 con menos de tres
    // (solo en las que su nivel admite: las demás ya llevan el aviso de su nivel)
    if (r.nivel <= Math.max(1, n)) {
      if (r.dias >= 5 && n <= 1) avisos.push(AVISO_MUCHOS_DIAS);
      else if (esCuerpoEnteroLargo(r) && n < 3) avisos.push(AVISO_CUERPO_ENTERO);
    }
    return { rutina: r, aviso: avisos.length ? avisos.join(' ') : null };
  });
}

// ---------- Cuánto mantenerla ----------
// (Pelayo, 25/11) La misma rutina, al menos 12 semanas; antes, solo si se estanca (tres semanas sin subir: la app le pone
// la descarga y le ofrece elegir la siguiente). semanas: las que lleva con ella.
export const SEMANAS_RUTINA = 12;
// (3/12/2026, capítulo de selección: manda el libro) con uno o dos atascados, se cambia ese ejercicio (en su revisión de la
// semana); la rutina, con tres o más, o si se vuelve a atascar uno que ya cambió (estancado: true)
export const ESTANCADOS_PARA_CAMBIAR = 3;
// estancados: cuántos ejercicios llevan tres semanas con la misma pauta; descarga: esta semana es de descarga.
// puedeCambiar(…): ¿es buen momento? (para pedir o no la confirmación de «cambiar de todos modos»)
export const buenMomento = ({ semanas = 0, estancados = 0, estancado = false, descarga = false, temporada = false } = {}) => temporada || descarga || estancado || estancados >= ESTANCADOS_PARA_CAMBIAR || semanas >= SEMANAS_RUTINA;
export function consejoCambio({ semanas = 0, estancado = false, estancados = 0, descarga = false, temporada = false } = {}) {
  if (temporada) return 'Es una rutina de temporada: cuando acabe el viaje o la mala racha, vuelve a la tuya.';
  if (estancados >= ESTANCADOS_PARA_CAMBIAR) return `Llevas tres semanas sin subir en ${estancados} ejercicios: buen momento para cambiar de rutina. La primera semana de la nueva hace de descarga: empiezas con margen.`;
  // (3/12/2026) estancado: se ha vuelto a atascar un ejercicio que ya había cambiado
  if (estancado) return 'Llevas tres semanas sin subir en un ejercicio que ya habías cambiado: buen momento para cambiar de rutina. La primera semana de la nueva hace de descarga: empiezas con margen.';
  if (descarga && semanas >= 4) return 'Esta semana es de descarga: si quieres cambiar de rutina, es el mejor momento.';
  if (semanas >= SEMANAS_RUTINA) return `Llevas ${semanas} semanas con esta rutina: ya puedes cambiar si te apetece.`;
  return `Llevas ${semanas === 1 ? 'una semana' : `${semanas} semanas`} con esta rutina. Lo recomendable es mantenerla al menos ${SEMANAS_RUTINA}: los cambios frecuentes frenan el progreso.`;
}
