// (24/12/2026, encargo de Pelayo) «Tu cromo»: la segunda parte del cuestionario, sobre él y sus gustos. Dieciséis preguntas, una por
// pantalla, todas opcionales; al final, su cromo. Lógica pura: las preguntas, lo que se guarda (en lo que la app recuerda de cada
// atleta, migración 123, clave 'cromo:mio'; sin migración propia) y lo que sale en el cromo y en las listas del coach.
// El apodo, el porqué, el cumpleaños y el tono no se guardan aquí: van a su sitio de siempre («Lo tuyo»).
export const CLAVE_CROMO = 'cromo:mio';

export const MUSICAS = [['rock', 'Rock'], ['metal', 'Metal'], ['pop', 'Pop'], ['indie', 'Indie'], ['regueton', 'Reguetón'], ['latina', 'Latina'], ['rap', 'Rap'], ['electronica', 'Electrónica'], ['flamenco', 'Flamenco'], ['clasica', 'Clásica'], ['podcast', 'Pódcast'], ['nada', 'Nada: los discos']];
export const RITMOS = [['madruga', 'De madrugar', 'cromo-madruga'], ['trasnocha', 'De trasnochar', 'cromo-trasnocha'], ['depende', 'Depende del día', null]];
export const AFICIONES = [['montana', 'Montaña'], ['viajar', 'Viajar'], ['series', 'Series y cine'], ['leer', 'Leer'], ['cocinar', 'Cocinar'], ['videojuegos', 'Videojuegos'], ['musica', 'Tocar música'], ['bailar', 'Bailar'], ['foto', 'Fotografía'], ['plantas', 'Plantas'], ['animales', 'Animales'], ['mios', 'Estar con los míos'], ['nada', 'No hacer nada']];
export const PLANES = [['quedada', 'Una quedada para entrenar'], ['comida', 'Una comida'], ['reto', 'Un reto entre todos'], ['carrera', 'Una carrera juntos'], ['directo', 'Una charla en directo'], ['mio', 'Prefiero ir a lo mío']];

// Las preguntas: su clave, su acto, el lobo que pregunta, lo que dice y qué campos contesta (con uno basta)
export const PREGUNTAS = [
  { k: 'apodo', acto: 'Tú', lobo: 'cromo-apodo', titulo: '¿Cómo te llaman tus amigos?', campos: ['apodo'] },
  { k: 'nacimiento', acto: 'Tú', lobo: 'cromo-cumple', titulo: '¿Qué día naciste?', campos: ['nacimiento'] },
  { k: 'ciudad', acto: 'Tú', lobo: 'cromo-ciudad', titulo: '¿En qué ciudad vives?', campos: ['ciudad'] },
  { k: 'oficio', acto: 'Tú', lobo: 'cromo-oficio', titulo: '¿A qué te dedicas?', campos: ['oficio'] },
  { k: 'plato', acto: 'Tu mesa', lobo: 'cromo-plato', titulo: '¿Cuál es tu plato favorito?', campos: ['plato'] },
  { k: 'no_plato', acto: 'Tu mesa', lobo: 'cromo-no-plato', titulo: '¿Qué comida no puedes ni ver?', campos: ['no_plato'] },
  { k: 'musica', acto: 'Tu música', lobo: 'cromo-musica', titulo: '¿Qué suena cuando entrenas?', campos: ['musica'] },
  { k: 'cancion', acto: 'Tu música', lobo: 'cromo-cancion', titulo: '¿Qué canción pones para la serie más dura?', campos: ['cancion'] },
  { k: 'ejercicio', acto: 'Tu entreno', lobo: 'cromo-ejercicio', titulo: '¿Qué ejercicio te encanta? ¿Y cuál te saltarías?', campos: ['ejercicio_si', 'ejercicio_no'] },
  { k: 'ritmo', acto: 'Tu entreno', lobo: 'cromo-madruga', titulo: '¿Eres de madrugar o de trasnochar?', campos: ['ritmo'] },
  { k: 'tono', acto: 'Tu entreno', lobo: 'cromo-tono', titulo: '¿Cómo prefieres que te hable la app?', campos: ['tono'] },
  { k: 'porque', acto: 'Tu entreno', lobo: 'cromo-porque', titulo: '¿Por qué entrenas?', campos: ['porque'] },
  { k: 'aficiones', acto: 'Fuera del gimnasio', lobo: 'cromo-aficiones', titulo: '¿Qué haces cuando no entrenas?', campos: ['aficiones'] },
  { k: 'secreto', acto: 'Fuera del gimnasio', lobo: 'cromo-secreto', titulo: 'Cuéntame algo que no sepa de ti', campos: ['secreto'] },
  { k: 'equipo', acto: 'El equipo', lobo: 'cromo-equipo', titulo: '¿Qué te apetece hacer con el equipo?', campos: ['equipo'] },
  { k: 'video', acto: 'El equipo', lobo: 'cromo-video', titulo: '¿De qué te gustaría que hiciera un vídeo?', campos: ['video'] },
];
// Lo que va a «Lo tuyo» (y no aquí)
export const DE_LO_TUYO = ['apodo', 'porque', 'tono'];
export const LARGO_CROMO = { apodo: 30, porque: 140, ciudad: 60, oficio: 80, plato: 60, plato_con: 200, no_plato: 60, cancion: 100, ejercicio_si: 60, ejercicio_no: 60, secreto: 240, video: 200 };
export const MAX_MUSICAS = 3;
export const MAX_AFICIONES = 5;

const varias = (lista, xs, max = 99) => [...new Set(Array.isArray(xs) ? xs : [])].filter((x) => lista.some(([k]) => k === x)).slice(0, max);
const texto = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const deVerdad = (f) => { const d = new Date(`${f}T12:00:00Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === f; };
// Una fecha de nacimiento que valga: de verdad, y de alguien de 14 a 110 años (hoy, en ISO)
export function nacimientoValido(f, hoy) {
  if (!FECHA.test(f || '') || !deVerdad(f) || !FECHA.test(hoy || '')) return false;
  const anios = Number(hoy.slice(0, 4)) - Number(f.slice(0, 4)) - (hoy.slice(5) < f.slice(5) ? 1 : 0);
  return anios >= 14 && anios <= 110;
}
export function limpiarCromo(d = {}) {
  const t = Object.fromEntries(Object.entries(LARGO_CROMO).filter(([k]) => !DE_LO_TUYO.includes(k)).map(([k, n]) => [k, texto(d?.[k], n)]));
  return {
    v: 1, ...t,
    nacimiento: FECHA.test(d?.nacimiento || '') && deVerdad(d.nacimiento) ? d.nacimiento : null,
    // el nombre con el que vio su receta (su apodo o su nombre de pila)
    plato_by: t.plato ? texto(d?.plato_by, 40) : '',
    // (solo con permiso, y solo si hay algo que enseñar)
    plato_firma: !!d?.plato_firma && !!t.plato, cancion_lista: !!d?.cancion_lista && !!t.cancion,
    musica: varias(MUSICAS, d?.musica, MAX_MUSICAS), ritmo: RITMOS.some(([k]) => k === d?.ritmo) ? d.ritmo : null,
    aficiones: varias(AFICIONES, d?.aficiones, MAX_AFICIONES), equipo: varias(PLANES, d?.equipo),
    paso: Math.max(0, Math.min(PREGUNTAS.length - 1, Math.round(Number(d?.paso)) || 0)),
    acabado: typeof d?.acabado === 'string' && Number.isFinite(Date.parse(d.acabado)) ? d.acabado : null,
  };
}
const lleno = (v) => (Array.isArray(v) ? v.length > 0 : !!v);
// ¿Ha contestado esta pregunta? d: lo del cromo; personal: lo de «Lo tuyo»
export const contestada = (p, d = {}, personal = null) => p.campos.some((c) => lleno(DE_LO_TUYO.includes(c) ? personal?.[c] : d?.[c]));
export const contestadas = (d, personal = null) => PREGUNTAS.map((p) => contestada(p, d, personal));
// null (ni lo ha abierto) | 'medias' | 'hecho'
export const estadoCromo = (d) => (d?.acabado ? 'hecho' : d && (d.paso > 0 || PREGUNTAS.some((p) => contestada(p, d))) ? 'medias' : null);

// Con mayúscula, como un nombre
const mayuscula = (t) => t.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
// «Hamburguesa con queso by Carlos»
export const recetaBy = (plato, nombre) => (texto(plato, LARGO_CROMO.plato) ? `${mayuscula(texto(plato, LARGO_CROMO.plato))} by ${texto(nombre, 40) || 'ti'}` : '');
const nombres = (lista, xs) => (xs || []).map((x) => (lista.find(([k]) => k === x) || [])[1]).filter(Boolean);
// Las líneas del cromo: [icono, texto]. Sin su oficio, su edad ni lo que le ha contado al coach: puede compartirlo
export function lineasCromo(d = {}) {
  return [
    d.plato && ['nutricion', mayuscula(d.plato)], d.cancion && ['musica', mayuscula(d.cancion)], d.ejercicio_si && ['rayo', mayuscula(d.ejercicio_si)],
    d.ritmo && [d.ritmo === 'trasnocha' ? 'luna' : 'sol', (RITMOS.find(([k]) => k === d.ritmo) || [])[1]], d.ciudad && ['ubicacion', mayuscula(d.ciudad)],
  ].filter(Boolean);
}

// ---------- Para el coach ----------
// Lo que ha contado uno, en filas: [título, texto]
export function filasCromo(d = {}) {
  return [
    ['Nació el', d.nacimiento ? d.nacimiento.split('-').reverse().map(Number).join('/') : ''], ['Vive en', d.ciudad], ['Se dedica a', d.oficio],
    ['Su plato favorito', [d.plato, d.plato_con && `con ${d.plato_con}`].filter(Boolean).join(', ') + (d.plato_firma ? ' (puede llevar su nombre)' : '')], ['No puede ni ver', d.no_plato],
    ['Entrena con', nombres(MUSICAS, d.musica).join(', ')], ['Su canción para la serie más dura', d.cancion ? `${d.cancion}${d.cancion_lista ? ' (para la lista del equipo)' : ''}` : ''],
    ['Le encanta', d.ejercicio_si], ['Se saltaría', d.ejercicio_no], ['Es', d.ritmo ? (RITMOS.find(([k]) => k === d.ritmo) || [])[1].toLowerCase() : ''],
    ['Cuando no entrena', nombres(AFICIONES, d.aficiones).join(', ')], ['Algo que no sabías', d.secreto], ['Con el equipo le apetece', nombres(PLANES, d.equipo).join(', ')], ['Haría un vídeo de', d.video],
  ].filter(([, t]) => t);
}
// Las listas de todos: xs = [{ nombre, d }] → { platos, canciones, videos, planes }
export function listasCromos(xs = []) {
  const con = (k) => xs.filter((x) => x.d?.[k]);
  return {
    platos: con('plato').map((x) => ({ nombre: x.nombre, plato: x.d.plato, con: x.d.plato_con || '', firma: x.d.plato_firma, titulo: recetaBy(x.d.plato, x.d.plato_by || x.nombre.split(' ')[0]) })),
    canciones: con('cancion').map((x) => ({ nombre: x.nombre, cancion: x.d.cancion, lista: x.d.cancion_lista })),
    videos: con('video').map((x) => ({ nombre: x.nombre, video: x.d.video })),
    planes: PLANES.map(([k, t]) => ({ k, t, quienes: xs.filter((x) => x.d?.equipo?.includes(k)).map((x) => x.nombre) })).filter((p) => p.quienes.length).sort((a, b) => b.quienes.length - a.quienes.length),
  };
}
