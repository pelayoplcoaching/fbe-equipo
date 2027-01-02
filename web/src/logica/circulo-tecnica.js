// Los vídeos que cierran el círculo (2/1/2027, aprobado por Pelayo: «Ponte con 1,2,3 y 4»). Al ver un vídeo, el coach dice con un
// toque cómo va lo que corrigió la vez anterior (corregido, mejor o sigue igual) y, si es el primero de ese ejercicio, si está
// bien o hay que corregirlo. Con eso el atleta sabe qué merece la pena grabar hoy y qué ya hace bien. Por qué: de 292 vídeos en
// 28 días, 258 eran de un ejercicio que ese atleta ya había mandado en esos mismos días. Sin lo que dice el coach no se dice
// nada: la app no juzga la técnica. Todo puro.
import { diasEntre, hoyISO } from './fechas.js';

// Lo que guarda la base (migración 165, video_revisiones.estado)
export const ESTADOS = ['corregido', 'mejor', 'igual', 'bien', 'corregir'];
export const CERRADOS = ['corregido', 'bien'];
export const NOMBRE_ESTADO = { corregido: 'Corregido', mejor: 'Mejor', igual: 'Sigue igual', bien: 'Está bien', corregir: 'Por corregir' };
export const estadoValido = (e) => ESTADOS.includes(e);
export const cerrado = (e) => CERRADOS.includes(e);
// Los que se ofrecen: si quedaba algo de la vez anterior ({ texto, estado }), cómo va eso; si es el primero o la última vez ya
// estaba bien, si lo sigue estando
export const estadosPara = (previo) => (previo?.texto && !cerrado(previo.estado) ? ['corregido', 'mejor', 'igual'] : ['bien', 'corregir']);

// Lo que le dijo, para citarlo: en una línea, sin los momentos del vídeo («[0:12]») y sin citas dentro de citas (si la vez
// anterior ya era «Sigue igual que la última vez: «…»», lo de dentro)
export const MAX_CITA = 180;
export function citaDe(texto) {
  let t = String(texto || '').replace(/\[?\b\d{1,2}:\d{2}(?:[.,]\d+)?\b\]?/g, ' ').replace(/\s+/g, ' ').trim();
  const dentro = /(?:\u00faltima vez|lo mismo): \u00ab([^\u00bb]+)\u00bb/.exec(t);
  if (dentro) t = dentro[1].trim();
  const xs = [...t];
  return xs.length > MAX_CITA ? `${xs.slice(0, MAX_CITA - 1).join('').trimEnd()}\u2026` : t;
}
// La respuesta ya escrita de cada estado: solo es un punto de partida, el coach la cambia o la borra antes de enviarla
export function textoDe(estado, antes = '') {
  const c = citaDe(antes);
  if (estado === 'corregido') return 'Corregido, muy bien. No hace falta que me lo grabes cada semana.';
  if (estado === 'bien') return 'Está bien. No hace falta que me lo grabes cada semana.';
  if (estado === 'mejor') return c ? `Mejor que la \u00faltima vez. Sigue con lo mismo: \u00ab${c}\u00bb` : 'Mejor que la última vez.';
  if (estado === 'igual') return c ? `Sigue igual que la \u00faltima vez: \u00ab${c}\u00bb` : 'Sigue igual que la última vez.';
  return '';
}
// ¿Lo escrito es una de esas respuestas, sin tocar? (al cambiar de estado, se cambia por la otra; lo escrito a mano, no)
export const esDeFabrica = (texto, antes = '') => { const t = String(texto || '').trim(); return !t || ESTADOS.some((e) => textoDe(e, antes) === t); };

// Cuántos vídeos seguidos lleva igual, contando este. previos: los anteriores, del más nuevo al más antiguo ({ estado })
export function vecesIgual(estado, previos = []) {
  if (estado !== 'igual') return 0;
  let n = 1;
  for (const p of previos) { if (p.estado !== 'igual') break; n++; }
  return n;
}
export const AVISO_IGUAL = 3;

// ---------- lo que ve el atleta ----------
export const DIAS_REPASO = 28;
// ¿Grabo hoy este ejercicio? ultimo: su último vídeo de ese ejercicio ({ fecha, estado }) o null; nuevo: nunca lo ha hecho;
// graba: ha mandado algún vídeo en los últimos 60 días (a quien no usa los vídeos no se le pide nada)
// → 'pendiente' | 'repaso' | 'nuevo' | 'bien' | null
export function queGrabar({ ultimo = null, nuevo = false, graba = false, hoy = hoyISO() } = {}) {
  if (!ultimo) return nuevo && graba ? 'nuevo' : null;
  if (!estadoValido(ultimo.estado)) return null;
  if (!cerrado(ultimo.estado)) return 'pendiente';
  return diasEntre(ultimo.fecha, hoy) >= DIAS_REPASO ? 'repaso' : 'bien';
}
export const TEXTO_GRABAR = {
  pendiente: 'Grábalo hoy: quedaba algo por corregir.',
  repaso: 'Grábalo hoy: hace un mes que tu coach no lo ve.',
  nuevo: 'Ejercicio nuevo: grábalo para que tu coach lo vea.',
  bien: 'No hace falta que lo grabes hoy: ya lo haces bien.',
};
export const tocaGrabar = (q) => !!q && q !== 'bien';

// La sesión entera: lo que quedaba por corregir, siempre; con eso, los que hace tiempo que no ve y un ejercicio nuevo hasta
// llegar a MAX_GRABAR en total (grabar cuesta tiempo entre series). → { ejercicio_id: { que, texto } }
export const MAX_GRABAR = 3;
export function grabarEnSesion({ ejercicios = [], de = {}, graba = false, hoy = hoyISO() } = {}) {
  const out = {}, q = ejercicios.map((e) => [e.id, queGrabar({ ultimo: de[e.id] || null, nuevo: !!e.nuevo, graba, hoy })]);
  let n = 0, nuevos = 0;
  for (const tipo of ['pendiente', 'repaso', 'nuevo', 'bien']) for (const [id, que] of q) {
    if (que !== tipo || out[id] || ((tipo === 'repaso' || tipo === 'nuevo') && n >= MAX_GRABAR) || (tipo === 'nuevo' && nuevos)) continue;
    out[id] = { que, texto: TEXTO_GRABAR[que], toca: tocaGrabar(que) };
    if (tipo !== 'bien') n++;
    if (tipo === 'nuevo') nuevos++;
  }
  return out;
}

// «Mi técnica»: cuántos ejercicios tiene cerrados y cuántos abiertos, por su último vídeo con estado.
// grupos: [{ nombre, videos: [{ fecha, revision: { estado } }] }], cada uno del más nuevo al más antiguo
export function resumenCirculo(grupos = []) {
  const bien = [], abiertos = [];
  for (const g of grupos) {
    const e = g.videos?.find((v) => estadoValido(v.revision?.estado))?.revision.estado;
    if (e) (cerrado(e) ? bien : abiertos).push(g.nombre);
  }
  return { bien, abiertos };
}
