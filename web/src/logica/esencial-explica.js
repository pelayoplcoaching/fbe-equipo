// (17/12/2026) FBE Esencial: que el atleta sepa siempre qué hace y por qué. Tanda aprobada entera por Pelayo a las 09:33,
// con sus textos por adelantado («Me parece bien todo según tu criterio…»); la propuesta, en el doc del proyecto
// «claude/propuesta-esencial-entender.md». Aquí, los textos y la lógica pura; las pantallas, en ui/atleta/EsencialExplica.jsx
// y en cada sitio que lo usa. Nada de salud nuevo: lo que dice cada texto sale de lo que la app ya hace y de las reglas ya
// aprobadas (las de progresión de «Tu plan, explicado», las prioridades de los ejercicios y los grupos musculares de su ficha).
// Lo comprueba test/esencial-explica.test.mjs.
import { NOMBRE_GRUPO } from './calculos.js';

// (2, 9, 10 y 11) Lo que se pinta al abrir (Hoy y su portada), aparte para que el arranque no cargue el resto de textos
export { SEMANAS_RUTINA, lineaSemana, textoConociendo, TEXTO_DISCOS, PISTA_CIFRAS } from './esencial-explica-corto.js';
import { SEMANAS_RUTINA } from './esencial-explica-corto.js';

// ---------- (6) «¿Por qué este ejercicio?» ----------
// Con lo que ya tiene la ficha del ejercicio (sus grupos musculares y si es multiarticular o de aislamiento), su prioridad
// en la sesión y su sitio en ella. Sin cifras ni nada de salud.
const PRIORIDAD_POR_QUE = {
  alta: 'Es de lo más importante de tu sesión: si vas justo de tiempo, que no falte.',
  media: 'Es muy importante en tu sesión: hazlo siempre que puedas.',
  baja: 'Es un complemento: si vas justo de tiempo, es de lo que puede caer.',
  muy_baja: 'Es lo primero que puedes dejar si no te da tiempo.',
};
const nombreGrupo = (g) => String(NOMBRE_GRUPO[g] || g || '').toLowerCase();
const listaY = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
export function porqueEjercicio({ ejercicio = null, prioridad = null, orden = null, total = null } = {}) {
  const ej = ejercicio || {};
  const gs = (ej.grupos_musculares || []).filter(Boolean);
  const tipo = Array.isArray(ej.tipo) ? ej.tipo : ej.tipo ? [ej.tipo] : [];
  const frases = [];
  if (gs.length) frases.push(gs.length === 1 ? `Trabaja sobre todo ${nombreGrupo(gs[0])}.` : `Trabaja sobre todo ${nombreGrupo(gs[0])}, y también ${listaY(gs.slice(1, 3).map(nombreGrupo))}.`);
  if (tipo.includes('multiarticular')) frases.push('Mueve varias articulaciones a la vez: trabajas varios músculos en un solo ejercicio.');
  else if (tipo.includes('aislamiento')) frases.push('Se centra en un músculo: completa lo que hacen los ejercicios grandes.');
  if (PRIORIDAD_POR_QUE[prioridad]) frases.push(PRIORIDAD_POR_QUE[prioridad]);
  if (Number(orden) === 0 && Number(total) > 1 && tipo.includes('multiarticular')) frases.push('Va el primero porque es cuando estás más fresco.');
  return frases;
}

// ---------- (7) Cada número de la pauta, explicado ----------
// series, reps_min, reps_max, rir (el «te sobran» de la pauta, en repeticiones que sobran), descansoSeg, porTiempo
const mmss = (s) => { const n = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
export function explicaPauta({ series = null, reps_min = null, reps_max = null, sobran = null, descansoSeg = null, porTiempo = false } = {}) {
  const out = [];
  const n = Number(series) || 0;
  const a = reps_min != null ? Number(reps_min) : null, b = reps_max != null ? Number(reps_max) : null;
  if (n > 0 && (a != null || b != null)) {
    const rango = a != null && b != null && a !== b ? `${a}–${b}` : String(b ?? a);
    const unaS = n === 1 ? 'Una serie' : `${n} series`;
    if (porTiempo) out.push({ id: 'series', cifra: `${n} × ${rango} s`, texto: `${unaS} de ${rango} segundos: aguanta ese tiempo en cada serie.` });
    else out.push({ id: 'series', cifra: `${n} × ${rango}`, texto: `${unaS} de ${rango} repeticiones${a != null && b != null && a !== b ? `: haz entre ${a} y ${b} en cada serie` : ''}. Cuando llegas al número de arriba en todas, la app te sube un poco el peso; si alguna no llega, repites.` });
  }
  if (sobran != null && String(sobran).trim() && !porTiempo) {
    const q = String(sobran).trim();
    out.push({ id: 'sobran', cifra: q === '0' ? 'Sin que te sobre ninguna' : `Te sobran ${q}`,
      texto: q === '0' ? 'Esta serie va hasta que no puedas hacer ni una repetición más con buena técnica.'
        : `Acaba la serie cuando aún podrías hacer ${q} repeticiones más con buena técnica. Así entrenas bien sin ir al límite, y la app sabe cuánto subirte.` });
  }
  if (Number(descansoSeg) > 0) out.push({ id: 'descanso', cifra: `descanso ${mmss(descansoSeg)}`, texto: `Descansa ${mmss(descansoSeg)} entre serie y serie: el tiempo para recuperar y hacer la siguiente igual de bien. Empieza a contar solo al marcar la serie.` });
  return out;
}

// ---------- (4) Dónde estás dentro de la sesión ----------
// ejercicios: [{ id, nombre, series }] en su orden de hoy; hechas: { [id]: n de series hechas }; → la línea o null
export function dondeEnSesion(ejercicios = [], hechas = {}) {
  const lista = (ejercicios || []).filter((e) => e && Number(e.series) > 0);
  if (lista.length < 2) return null;
  const i = lista.findIndex((e) => (Number(hechas?.[e.id]) || 0) < Number(e.series));
  if (i < 0) return null;
  const e = lista[i];
  const serie = Math.min(Number(e.series), (Number(hechas?.[e.id]) || 0) + 1);
  const sig = lista[i + 1];
  return `Ejercicio ${i + 1} de ${lista.length} · serie ${serie} de ${e.series}${sig ? ` · después: ${String(sig.nombre || '').toLowerCase()}` : ' · el último'}`;
}

// ---------- (5) Al terminar la sesión: qué pasa con lo que ha apuntado ----------
// guia: en las cuatro semanas de la guía la app aún no mueve nada (lo apuntado sirve para sus marcas de la semana 4)
export function trasLaSesion({ proxima = null, cuando = null, alguna = false, guia = false } = {}) {
  const t = [guia ? 'En tus cuatro primeras semanas el plan es el de la guía: lo que apuntas sirve para que, en la semana 4, la app guarde tus marcas.'
    : 'Lo que has apuntado hoy es lo que usa la app para prepararte la semana que viene: te la deja lista el lunes.'];
  if (alguna) t.push('Si alguna serie no llegó a lo que tocaba, la app no sube ese ejercicio: lo repites hasta que salga. Es lo normal.');
  if (proxima) t.push(`Tu próxima sesión: ${proxima}${cuando ? `, ${cuando}` : ''}.`);
  return t;
}

// ---------- (12) La ayuda de cada pantalla ----------
// { titulo, que, puedes: [frases], dudas: [ids de «Respuestas»] }
export const AYUDA_PANTALLA = {
  hoy: { titulo: 'Hoy', que: 'Lo que te toca hoy: tu sesión, si descansas y lo que tienes pendiente. Lo de arriba es lo importante; lo de abajo, detalle.',
    puedes: ['Empezar la sesión de hoy desde la tarjeta grande.', 'Tocar cualquier cifra para ver qué es.', 'Abrir «¿Qué necesitas?» si te vas de viaje, te duele algo o tienes poco tiempo.'],
    dudas: ['hoy-no', 'falle', 'poco-tiempo', 'como-sube'] },
  semana: { titulo: 'Semana', que: 'Tu bloque entero, semana a semana: lo que ya hiciste y lo que viene. Para entrenar, vuelve a Hoy.',
    puedes: ['Elegir qué día harás cada sesión.', 'Mirar las sesiones de las semanas que vienen.', 'Ver tu rutina y sus días.'],
    dudas: ['mis-dias', 'adelantar', 'domingo', 'repetir'] },
  sesion: { titulo: 'La sesión', que: 'Tus ejercicios de hoy, en orden. En cada serie apuntas los kilos, las repeticiones y cuántas te sobraban, y la marcas.',
    puedes: ['Tocar ✓ si has hecho justo lo que propone la app.', 'Abrir «¿Qué significan los números?» en cada ejercicio.', 'Cambiar un ejercicio si la máquina está ocupada, desde «Más».'],
    dudas: ['sobran', 'apuntar', 'que-peso', 'no-llego', 'descanso'] },
  progreso: { titulo: 'Progreso', que: 'Cómo vas: tus semanas, tus kilos en cada ejercicio y tus récords. Sale solo de lo que apuntas: no tienes que rellenar nada.',
    puedes: ['Ver tus semanas una a una.', 'Mirar cuánto ha subido cada ejercicio.', 'Ver tus logros.'],
    dudas: ['espejo', 'estancado', 'marcas', 'peso'] },
  comida: { titulo: 'Comida', que: 'Tu plan de comida y lo que llevas hoy. La app lo revisa con lo que apuntas y lo que pesas, y te dice cuándo cambia y por qué.',
    puedes: ['Apuntar lo que comes o marcar tu menú.', 'Ver lo que te queda hoy.', 'Preguntar qué hacer si comes fuera.'],
    dudas: ['peso'] },
};

// ---------- (13) «No encuentro mi respuesta» ----------
export const NO_ENCUENTRO = {
  titulo: 'No encuentro mi respuesta',
  pregunta: 'Mándasela a Pelayo como tu pregunta del mes: cada mes contesta las más votadas, y su respuesta queda aquí para todos.',
  mientras: 'Mientras tanto, sigue con lo de hoy como lo propone la app.',
  duele: 'Si te duele algo, no esperes: abre «Me duele algo» y la app te dice qué hacer con esa sesión.',
  falla: 'Si algo no funciona en la app, escríbelo aquí:',
};

// ---------- (14) «Dudas» en cada ejercicio, con un botón que lo resuelve ----------
// Las que se añaden a las de siempre (DUDAS_EJERCICIO): [texto, id de su respuesta («sin-maquina», la de aquí)]
export const DUDAS_CON_BOTON = [
  ['No tengo esta máquina', 'sin-maquina'],
  ['No me da tiempo', 'poco-tiempo'],
];
// Las que, además de la respuesta, llevan un botón que lo resuelve: id → [qué abre, su texto]
export const BOTON_DUDA = { 'sin-maquina': ['cambiar', 'Cambiar este ejercicio'], dolor: ['cambiar', 'Cambiar este ejercicio'] };
export const RESPUESTA_SIN_MAQUINA = 'Toca «Cambiar este ejercicio»: la app te propone otro que trabaja lo mismo con lo que tienes. Solo para hoy, o desde ahora, como prefieras.';

// ---------- (15) Cada cambio dice qué cambia y desde cuándo ----------
export function textoCambio(que, { de = null, a = null, desde = null } = {}) {
  if (que === 'ejercicio') return `Cambias ${de ? String(de).toLowerCase() : 'el ejercicio'} por ${a ? String(a).toLowerCase() : 'otro'}${desde === 'hoy' ? ': solo hoy' : ': desde ahora, en las semanas que vienen'}.`;
  if (que === 'dias') return 'Tus días cambian desde esta semana: cada sesión pasa al día que has elegido.';
  if (que === 'rutina') return 'Tu rutina cambia desde el lunes que viene. Lo que ya has hecho se queda en tu historial.';
  if (que === 'suave') return 'Esta semana va más suave: menos series y sin subir peso. La semana que viene vuelves a tu plan.';
  return null;
}

// ---------- (16) La semana antes de cada momento importante ----------
// plan: la semana de su plan; primeras: empezó con «Primeras 4 semanas»; rutina: la semana de su rutina
export function momentoQueViene({ plan = null, primeras = false, rutina = null } = {}) {
  const p = Number(plan) || 0, r = Number(rutina) || 0;
  if (primeras && p === 3) return { id: 'marcas', titulo: 'La semana que viene guardamos tus marcas', texto: 'En la semana 4, tu mejor serie en cada ejercicio queda como tu punto de partida. Apunta bien los kilos y las repeticiones de cada serie: de eso sale lo que la app te prepare después.' };
  if (primeras && p === 4) return { id: 'auto', titulo: 'Desde el lunes, la app te prepara cada semana', texto: 'Con tus marcas de esta semana, la app te prepara la siguiente: una repetición más o un poco más de peso. Cada lunes verás tu revisión: lo que cambia y por qué.' };
  if (!primeras && r === SEMANAS_RUTINA - 1) return { id: 'doce', titulo: 'La semana que viene cumples 12 semanas con esta rutina', texto: 'Es buen momento para repetir tus pruebas y ver cuánto has cambiado. Y, si te apetece, decidir si sigues con esta rutina o cambias.' };
  return null;
}

// (17) Por qué llega cada aviso: en logica/avisos-grupos.js (POR_QUE_GRUPO), que solo carga la hoja de Notificaciones

// ---------- (19) «¿Algo no te ha quedado claro?» ----------
// [texto, id de la respuesta]
export const ALGO_NO_CLARO = [
  ['Qué peso poner', 'que-peso'],
  ['Qué es «te sobran»', 'sobran'],
  ['Qué tengo que apuntar', 'apuntar'],
  ['Cuánto descansar', 'descanso'],
  ['Cómo sube la app el peso', 'como-sube'],
  ['Qué pasa si fallo una sesión', 'falle'],
];
export const TITULO_NO_CLARO = { sesion: 'Tu primera sesión, hecha. ¿Algo no te ha quedado claro?', semana: 'Tu primera semana, hecha. ¿Algo no te ha quedado claro?' };

// ---------- (18) El lenguaje de FBE Esencial ----------
// Palabras de entrenador que no deben salir sin explicar en las pantallas de quien va por su cuenta (la prueba las busca)
export const PALABRAS_TECNICAS = ['RPE', 'RIR', 'back-off', 'Back-off', 'top set', 'Serie top', 'toneladas', 'volumen', 'microciclo', 'mesociclo', 'peaking', 'Peaking'];

// ---------- (20) Lo que se busca sin encontrarlo y lo que no queda claro, para Pelayo ----------
// La búsqueda sin resultados se cuenta como «sin-<palabras>» (sin datos de nadie: solo el recuento de la semana, la misma
// función anónima de las respuestas) y los toques de «¿Algo no te ha quedado claro?», como «claro-<id>».
export function claveBusqueda(q) {
  const t = String(q || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/g, '');
  // (armada con join y no con `sin-${…}`: el reparto de estilos tomaría «sin-» por el principio de una clase y dejaría en
  // el común las de .sin-votar, .sin-cola…)
  return t.length >= 3 ? ['sin', t].join('-') : null;
}

// Reparte el recuento ([clave, n]) en lo que se busca sin encontrar, lo que no queda claro y el resto (las respuestas)
export function repartoConsultas(entradas = [], cuantas = 5) {
  const orden = (l) => l.sort((a, b) => b[1] - a[1]).slice(0, cuantas);
  const nombreClaro = new Map(ALGO_NO_CLARO.map(([t, id]) => [id, t]));
  const sinEncontrar = [];
  const noClaro = [];
  const resto = [];
  for (const [c, n] of entradas) {
    if (/^sin-/.test(c)) sinEncontrar.push([c.slice(4).replace(/-/g, ' '), n]);
    else if (/^claro-/.test(c)) noClaro.push([nombreClaro.get(c.slice(6)) || c.slice(6), n]);
    else resto.push([c, n]);
  }
  return { sinEncontrar: orden(sinEncontrar), noClaro: orden(noClaro), resto: orden(resto) };
}
