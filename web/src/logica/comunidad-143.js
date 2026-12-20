// (143) La comunidad, tanda B2 (segunda parte; Pelayo, 19/12/2026, 15:52: «Ponte con todas»; 20/12, 10:38: «Ponte de momento con
// la uno y la 2»): lo puro de la pregunta del día y los rituales, el bingo del mes, el pulso, los grupos y las horas del equipo.
// Las preguntas y las casillas son las mismas que pone la migración 143 (supabase/migraciones/143_comunidad_rituales.sql).

export const PREGUNTA_LUNES = '¿Cuál es tu objetivo de esta semana?';
export const PREGUNTA_VIERNES = '¿Cuál ha sido tu victoria de la semana?';
export const MAX_RESPUESTA = 80;
export const PREGUNTAS_LIGERAS = [
  '¿Cuál es tu ejercicio favorito?', '¿Qué canción te pone a tope para entrenar?', '¿Mañana, tarde o noche: cuándo entrenas mejor?',
  '¿Qué ejercicio te costaba al principio y ahora te sale?', '¿Qué te hizo empezar a entrenar?', '¿Un consejo para quien empieza?',
  '¿Qué ejercicio no te gusta pero haces igual?', '¿Qué es lo que más te gusta de tu gimnasio?', '¿Un pódcast o una lista para entrenar?',
  '¿Qué te ayuda a no saltarte una sesión?', '¿Tu mejor momento entrenando este año?', '¿Qué deporte te gustaría probar?',
  '¿Qué haces para descansar bien?', '¿Un truco para organizar las comidas de la semana?', '¿Qué ejercicio quieres dominar este año?',
  '¿Entrenas con música, con pódcast o en silencio?', '¿Qué te dirías a ti hace un año?', '¿Qué es lo primero que haces al llegar al gimnasio?',
  '¿Qué te motiva los días que no te apetece?', '¿Qué llevas siempre en la bolsa del gimnasio?', '¿Qué meta pequeña tienes para este mes?',
  '¿Qué movilidad o estiramiento no te saltas?', '¿Qué has aprendido de tu técnica últimamente?', '¿Una receta fácil que repites?',
  '¿Cuál es tu día favorito para entrenar?', '¿Qué celebras de esta semana?', '¿Con quién te gustaría entrenar un día?',
  '¿Qué hábito pequeño te ha cambiado más?', '¿Qué te gustaría aprender del equipo?', '¿Cómo te premias después de una buena semana?',
];

const DIA_MS = 864e5;
const diasDesde = (iso, base) => Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${base}T12:00:00Z`)) / DIA_MS);
// Día de la semana de una fecha ISO: 1 lunes … 7 domingo
export const diaSemana = (iso) => ((new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;

// La ligera de un día (como fbe_privado.comunidad_pregunta_ligera: una por día, en orden, desde el lunes 5 de enero de 2026)
export function preguntaLigera(iso) {
  const n = PREGUNTAS_LIGERAS.length;
  return PREGUNTAS_LIGERAS[((diasDesde(iso, '2026-01-05') % n) + n) % n];
}

// La pregunta de un día (como fbe_privado.comunidad_pregunta_de): { pregunta, tipo } o null
export function preguntaDe(iso, { propia = null, rituales = true, ligera = false } = {}) {
  if (propia) return { pregunta: propia, tipo: 'coach' };
  const d = diaSemana(iso);
  if (rituales !== false && d === 1) return { pregunta: PREGUNTA_LUNES, tipo: 'lunes' };
  if (rituales !== false && d === 5) return { pregunta: PREGUNTA_VIERNES, tipo: 'viernes' };
  if (ligera) return { pregunta: preguntaLigera(iso), tipo: 'ligera' };
  return null;
}

// Lo que dice arriba de la pregunta, según de qué tipo sea
export const ETIQUETA_PREGUNTA = { lunes: 'El ritual del lunes', viernes: 'El ritual del viernes', ligera: 'La pregunta del día', coach: 'La pregunta del día' };

// Una respuesta: una línea (espacios recogidos), como mucho 80 letras. → { texto } o { error }
export function limpiarRespuesta(t) {
  const texto = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (texto.length > MAX_RESPUESTA) return { error: `La respuesta, en una línea: como mucho ${MAX_RESPUESTA} letras` };
  return { texto };
}

// ---- El bingo del mes: nueve casillas que se marcan solas
export const BINGO = [
  ['manana', 'Entrena antes de las 10 de la mañana', '🌅'],
  ['semana', 'Completa una semana de tu plan', '✅'],
  ['finde', 'Entrena un sábado o un domingo', '📅'],
  ['animar', 'Anima a tres compañeros', '🙌'],
  ['publicar', 'Publica en el muro', '✍️'],
  ['reaccionar', 'Reacciona a cinco publicaciones', '💪'],
  ['comentar', 'Comenta la publicación de alguien', '💬'],
  ['pregunta', 'Contesta una pregunta del día', '❓'],
  ['gracias', 'Da las gracias a alguien', '🙏'],
];
export const BINGO_POR_ID = Object.fromEntries(BINGO.map(([id, texto, icono]) => [id, { id, texto, icono }]));
export const LINEAS_BINGO = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// El orden del cartón de un mes en la demo (en la base lo pone la 143; aquí basta con que sea siempre el mismo para ese mes)
export function ordenBingo(mes) {
  const clave = String(mes).slice(0, 7);
  const h = (s) => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  return BINGO.map(([id]) => id).sort((a, b) => h(a + clave) - h(b + clave) || a.localeCompare(b));
}

// Las líneas hechas de un cartón (orden: los nueve ids; hechas: los hechos) → { lineas: [índices de cada línea], n, bingo }
export function lineasBingo(orden = [], hechas = []) {
  const h = new Set(hechas || []);
  const lineas = LINEAS_BINGO.filter((l) => l.every((i) => h.has(orden[i])));
  return { lineas, n: lineas.length, bingo: orden.length === 9 && orden.every((id) => h.has(id)) };
}

// ---- El pulso del equipo
export const PULSO_PREGUNTA = '¿Cómo de a gusto estás en el equipo este mes?';
export const PULSO_NOTAS = [[1, '😣', 'Nada a gusto'], [2, '😕', 'Poco'], [3, '😐', 'Normal'], [4, '🙂', 'A gusto'], [5, '😄', 'Muy a gusto']];
export const PULSO_MINIMO = 3;

// ---- Publicar para un grupo
export const GRUPOS = [['corredores', 'Corredores', 'los que tienen la carrera'], ['nuevos', 'Nuevos', 'entraron en el último mes'], ['esencial', 'FBE Esencial', 'los que van por su cuenta']];
export const NOMBRE_GRUPO = Object.fromEntries(GRUPOS.map(([k, t]) => [k, t]));
export const textoParaGrupo = (g) => ({ corredores: 'Para los corredores', nuevos: 'Para los nuevos', esencial: 'Para FBE Esencial' }[g] || '');

// ---- Las horas del equipo
const tramo = (h) => `de ${h}:00 a ${(h + 1) % 24}:00`;
// Las (hasta dos) horas con más gente, de mayor a menor: [{ h, n }]. Sin datos, []
export function horasPunta(horas = [], max = 2) {
  return (horas || []).map((n, h) => ({ h, n: Number(n) || 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.h - b.h).slice(0, max);
}
// «Las horas con más compañía: de 7:00 a 8:00 y de 19:00 a 20:00.» (o null)
export function textoHorasPunta(horas = []) {
  const p = horasPunta(horas);
  if (!p.length) return null;
  return `${p.length === 1 ? 'La hora con más compañía' : 'Las horas con más compañía'}: ${p.map((x) => tramo(x.h)).join(' y ')}.`;
}
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
// «El día con más gente, el martes.» (o null)
export function textoDiaPunta(dias = []) {
  const m = Math.max(0, ...(dias || []).map((n) => Number(n) || 0));
  if (!m) return null;
  return `El día con más gente, el ${DIAS[(dias || []).findIndex((n) => Number(n) === m)]}.`;
}
