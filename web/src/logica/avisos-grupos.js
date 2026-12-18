// (avisos 1) Los tipos de notificación ordenados en grupos (71) y un ejemplo de cada uno, con los textos reales que manda
// el servidor (sacados de las migraciones: 030, 010, 111, 129, 077, 117 y 114), para la vista previa de la pantalla
// bloqueada (72) y la línea de ejemplo debajo de cada tipo (81). Lógica pura (test/avisos1.test.mjs). Se carga solo con
// la hoja de Notificaciones. El servidor agrupa los avisos del iPhone igual (supabase/functions/enviar-notificaciones/
// apns.js, GRUPO_APNS: la prueba comprueba que coinciden).

// [clave, nombre, icono, tipos]
export const GRUPOS_ATLETA = [
  ['coach', 'De tu coach', 'mensaje', ['respuesta', 'semana', 'aviso', 'cuestionario', 'tarea']],
  ['entreno', 'Entreno', 'reloj', ['sesion_hoy', 'descanso']],
  ['recordatorios', 'Recordatorios', 'campana', ['checkin', 'habitos', 'nutricion', 'suplementos', 'protocolos', 'repaso']],
  ['equipo', 'Equipo', 'equipo', ['comunidad']],
];
// Quien va por su cuenta (FBE Esencial): lo «de tu coach» son los de Pelayo y lo que le prepara la app
export const GRUPOS_SIN_COACH = GRUPOS_ATLETA.map((g) => (g[0] === 'coach' ? ['coach', 'De Pelayo y de la app', g[2], g[3]] : g));
export const GRUPOS_COACH = [
  ['atletas', 'De tus atletas', 'atletas', ['mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'tarea_hecha', 'esencial_lunes']],
  ['equipo', 'Equipo', 'equipo', ['comunidad']],
];

// (17/12/2026, FBE Esencial, «que sepa siempre qué hace», 17) para qué sirve cada grupo, a quien va por su cuenta
export const POR_QUE_GRUPO = {
  entreno: 'La mañana que te toca sesión y el final del descanso, para no tener que mirar el reloj.',
  recordatorios: 'Tus suplementos, tu check-in y tus hábitos, a la hora que elegiste.',
  coach: 'Lo que te deja Pelayo (sus avisos y su respuesta a la pregunta del mes) y tu semana nueva cuando ya está lista.',
  equipo: 'Lo que pasa en la comunidad, si la usas.',
};

// El grupo de un tipo (el del iPhone: los avisos del mismo grupo salen juntos)
export function grupoDeTipo(tipo) {
  for (const [k, , , ts] of [...GRUPOS_ATLETA, ...GRUPOS_COACH]) if (ts.includes(tipo)) return k;
  return 'fbe';
}

// Los tipos que tiene (lista de [tipo, nombre, ayuda] de logica/notificaciones.js), repartidos en sus grupos y en ese
// orden; los grupos sin ninguno no salen
export function enGrupos(tipos = [], { coach = false, sinCoach = false } = {}) {
  const grupos = coach ? GRUPOS_COACH : sinCoach ? GRUPOS_SIN_COACH : GRUPOS_ATLETA;
  const por = new Map(tipos.map((t) => [t[0], t]));
  const usados = new Set();
  const out = grupos.map(([k, nombre, icono, ts]) => {
    const lista = ts.filter((t) => por.has(t)).map((t) => { usados.add(t); return por.get(t); });
    return { k, nombre, icono, tipos: lista };
  }).filter((g) => g.tipos.length);
  const sueltos = tipos.filter((t) => !usados.has(t[0]));
  if (sueltos.length) out.push({ k: 'otros', nombre: 'Otros', icono: 'campana', tipos: sueltos });
  return out;
}

// Un ejemplo de cada aviso, con el texto que manda el servidor ({coach}: el nombre corto del coach)
const EJEMPLOS = {
  respuesta: ['{coach} te ha escrito', 'Mensaje nuevo'],
  semana: ['Tu semana ya está lista', 'Semana 3 de Fuerza base'],
  aviso: ['Aviso de {coach}', 'Tócalo para leerlo en la app.'],
  cuestionario: ['Tu coach te pide que actualices tu cuestionario', ''],
  tarea: ['{coach} te ha puesto una tarea', 'Para hoy: la tienes en Tu día.'],
  sesion_hoy: ['Hoy toca Pierna A', 'La tienes en Hoy.'],
  descanso: ['¡Vamos! Descanso terminado', 'Ahora: Press banca · 80 kg × 6'],
  checkin: ['¿Haces el check-in?', 'El de esta semana aún está pendiente.'],
  habitos: ['Te quedan 2 hábitos de hoy', 'Apúntalo en Hoy antes de que acabe el día.'],
  nutricion: ['Te toca: Tostada con aguacate y huevo', 'Lo tienes en tu menú de hoy. Márcalo cuando te lo comas.'],
  suplementos: ['Te toca: Creatina', 'Márcalo en Hoy cuando lo tomes.'],
  protocolos: ['Te toca: Luz al despertar', 'Márcalo en Hoy cuando lo hagas.'],
  repaso: ['Tienes 3 apuntes por repasar', 'Un par de minutos y no se te olvidan. Están en Semana, en «Tus apuntes».'],
  comunidad: ['Rubén ha reaccionado a tu publicación', ''],
  mensaje: ['Ana te ha escrito', 'En Pierna A'],
  checkin_recibido: ['Ana ha enviado su check-in', 'Semana del 8 de diciembre'],
  video_recibido: ['Ana ha subido un vídeo', 'Sentadilla'],
  sesion_hecha: ['Ana ha terminado Pierna A', 'Ya puedes revisarla.'],
  cuestionario_recibido: ['Ana ha completado su cuestionario', ''],
  tarea_hecha: ['Ana ha hecho su tarea', 'La tienes en Revisar.'],
  esencial_lunes: ['Tu lunes de FBE Esencial', 'La semana pasada entrenaron 18 de 24. Altas: 2. Bajas: 1 (precio).'],
};
// Quien va por su cuenta no tiene coach: los ejemplos cuyo texto nombra a «tu coach» no se le enseñan
const NOMBRAN_AL_COACH = new Set(['cuestionario']);
// { titulo, cuerpo } del ejemplo de un tipo (o null si no hay)
export function ejemploAviso(tipo, { coach = 'Pelayo', sinCoach = false } = {}) {
  const e = EJEMPLOS[tipo];
  if (!e || (sinCoach && NOMBRAN_AL_COACH.has(tipo))) return null;
  const pon = (s) => s.replace(/\{coach\}/g, coach || 'Tu coach');
  return { titulo: pon(e[0]), cuerpo: pon(e[1]) };
}
// La línea de ejemplo debajo de cada tipo: «Por ejemplo: “Hoy toca Pierna A”»
export const lineaEjemplo = (tipo, opts) => { const e = ejemploAviso(tipo, opts); return e ? `Por ejemplo: «${e.titulo}»` : null; };

// «Tus avisos»: los de los últimos días, agrupados por día (el más reciente primero) y marcados los nuevos desde la última
// vez que los miró (visto: instante ISO o null)
// (desde: el primer día que se enseña, «AAAA-MM-DD»; los de antes no salen)
export function avisosPorDia(lista = [], { visto = null, hoy, desde = null } = {}) {
  const dia = (iso) => String(iso || '').slice(0, 10);
  const grupos = new Map();
  for (const n of [...lista].sort((a, b) => String(b.cuando).localeCompare(String(a.cuando)))) {
    const d = dia(n.cuando);
    if (!d || (desde && d < desde)) continue;
    if (!grupos.has(d)) grupos.set(d, []);
    grupos.get(d).push({ ...n, nuevo: !!visto && String(n.cuando) > String(visto), grupo: grupoDeTipo(n.tipo) });
  }
  return [...grupos].map(([d, ns]) => ({ dia: d, esHoy: d === hoy, avisos: ns }));
}

// (57) Las pantallas que, al abrirlas, dan por vistos sus avisos y los quitan de la pantalla bloqueada (ui/quitar-avisos.js;
// Hoy no: ahí van los recordatorios de lo que aún falta). App.jsx mira la misma lista antes de pedir ese trozo.
export const RUTAS_QUE_LIMPIAN = ['mensajes', 'semana', 'checkin', 'equipo', 'revisar', 'progreso', 'videos', 'atletas'];
// El destino que se limpia al estar en una dirección («#mensajes», «#mensajes/<atleta>»…), o null
export function destinoQueLimpia(hash) {
  const m = /^#([a-z]+)(\/[0-9a-z@.-]+)?$/.exec(String(hash || ''));
  return m && RUTAS_QUE_LIMPIAN.includes(m[1]) ? m[0] : null;
}
