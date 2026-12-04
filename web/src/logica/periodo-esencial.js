// (4/12/2026, capítulo de periodización, entrega 4: FBE Esencial; frases y reglas aprobadas por Pelayo el 4/12/2026 a las
// 10:02) La descarga ofrecida a las ocho semanas (punto 4, decisión A, P: 'descarga_ofrecida', apagado), «¿Y ahora qué?» al
// acabar las 12 semanas (5), el final de las especializaciones (6) y la temporada con menos tiempo (7). Lo que hay que
// recordar va en esencial_arbol (123) con el prefijo 'periodo'. Lógica pura.
export const CLAVE_DESCARGA = 'periodo:descarga';
export const CLAVE_TEMPORADA = 'periodo:temporada';
export const CLAVE_ESPECIAL = 'periodo:especial';

// ---------- (4) La descarga ofrecida ----------
// A las ocho semanas seguidas de trabajo normal con la luz del esfuerzo en verde las tres últimas; nunca en su primer año. Si
// dice que no dos veces, la app no vuelve a ofrecerla en cuatro semanas.
export const OFRECER = { semanas: 8, verdes: 3, meses: 12, noes: 2, pausaSemanas: 4 };
export const textoOfrecer = (n) => `Llevas ${n} semanas seguidas apretando. Una semana suave ahora te deja listo para seguir subiendo.`;
export const BOTONES_OFRECER = ['Sí, la que viene suave', 'Sigo una semana más'];
export const TEXTO_ACEPTADA = 'La semana que viene, suave: una serie menos en cada ejercicio y con más margen. Después sigues donde lo dejaste.';
const dias = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / 864e5);
// semanas: las seguidas de trabajo normal; luces: la del esfuerzo de las últimas semanas (de la más reciente a la más
// antigua: 'verde' | 'ambar' | 'roja' | null); estado: lo guardado ({ noes: [fechas], hasta: fecha | null, aceptada: lunes })
export function tocaOfrecer({ semanas = 0, luces = [], mesesEntrenando = null, estado = null, hoy } = {}) {
  if (!(Number(mesesEntrenando) > OFRECER.meses) || Number(semanas) < OFRECER.semanas) return false;
  if ((luces || []).slice(0, OFRECER.verdes).filter((l) => l === 'verde').length < OFRECER.verdes) return false;
  if (estado?.hasta && hoy < estado.hasta) return false;
  if (estado?.aceptada && dias(estado.aceptada, hoy) < 7 * OFRECER.semanas) return false;
  // (con un «Sigo una semana más» esta semana, se vuelve a ofrecer la que viene)
  if ((estado?.noes || []).some((f) => lunesDe(f) === lunesDe(hoy))) return false;
  return true;
}
const lunesDe = (f) => { const t = Date.parse(`${String(f).slice(0, 10)}T12:00:00Z`); return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
export const lunesSiguiente = (hoy) => new Date(Date.parse(`${lunesDe(hoy)}T12:00:00Z`) + 7 * 864e5).toISOString().slice(0, 10);
// Las semanas seguidas de trabajo normal de su rutina, contando la de ahora: se cortan en una descarga, una semana suave
// (suaves: sus lunes), una semana hecha a menos de la mitad (salvo la de ahora, que está en marcha) o la primera semana de
// la rutina, que hace de descarga (no cuenta). semanas: las de su bloque; sesiones: { semana_id: [sesión] }
export function semanasSeguidas({ semanas = [], sesiones = {}, actualId = null, suaves = [] } = {}) {
  const ws = [...(semanas || [])].sort((a, b) => (b.numero ?? 0) - (a.numero ?? 0));
  const i = ws.findIndex((w) => w.id === actualId);
  if (i < 0) return 0;
  let n = 0;
  for (const w of ws.slice(i)) {
    if (w.foco === 'descarga' || (Number(w.numero) || 0) <= 1 || (suaves || []).includes(String(w.fecha_inicio || '').slice(0, 10))) break;
    const ss = (sesiones?.[w.id] || []).filter((x) => (x.tipo || 'fuerza') === 'fuerza');
    if (w.id !== actualId && ss.length && ss.filter((x) => x.completada).length * 2 < ss.length) break;
    n += 1;
  }
  return n;
}
// Lo que se guarda al contestar: «Sí» apunta el lunes de la semana suave; «No», la fecha (y con dos, cuatro semanas sin ofrecer)
export function trasOfrecer(estado = {}, { si, hoy, lunes = null } = {}) {
  if (si) return { aceptada: lunes || hoy, noes: [], hasta: null };
  const noes = [...(estado?.noes || []), hoy].slice(-OFRECER.noes);
  return { ...(estado || {}), noes, hasta: noes.length >= OFRECER.noes ? new Date(Date.parse(`${hoy}T12:00:00Z`) + OFRECER.pausaSemanas * 7 * 864e5).toISOString().slice(0, 10) : null };
}

// ---------- (5) «¿Y ahora qué?» al acabar las 12 semanas ----------
// suben / total: sus ejercicios principales que subieron en las últimas cuatro semanas; estancados: los que llevan tres
// semanas sin subir; siguiente: la rutina que le propone el recomendador ({ nombre, titulo })
export const SEMANAS_RUTINA = 12;
export function queAhora({ semanas = 0, rutina = '', suben = 0, total = 0, estancados = 0, siguiente = null, especial = false, novato = false } = {}) {
  if (novato || especial || Number(semanas) < SEMANAS_RUTINA) return null;
  const cab = `Has completado ${SEMANAS_RUTINA} semanas con ${rutina || 'esta rutina'}.`;
  if (Number(estancados) >= 3 && siguiente) return { tipo: 'cambiar', cabecera: cab, texto: `Te has frenado en ${estancados} ejercicios: buen momento para cambiar. Te propongo ${siguiente.titulo || siguiente.nombre}.`, boton: `Ver ${siguiente.titulo || siguiente.nombre}`, otra: 'Elegir otra' };
  if (Number(total) > 0 && Number(suben) * 2 >= Number(total)) return { tipo: 'seguir', cabecera: cab, texto: 'Sigues subiendo, y lo que funciona no se toca. Otro bloque con ella, empezando por una semana suave.', boton: 'Seguir con ella', otra: 'Elegir otra' };
  return null;
}

// ---------- (6) El final de las especializaciones ----------
export const SEMANAS_ESPECIAL = 8;
export const MAS_ESPECIAL = 2;
export function finEspecial({ esEspecial = false, semanas = 0, musculo = '', anterior = null, estado = null } = {}) {
  if (!esEspecial || Number(semanas) < SEMANAS_ESPECIAL + (Number(estado?.mas) || 0)) return null;
  return {
    texto: `Llevas ${Number(semanas)} semanas con la especialización de ${musculo || 'ese músculo'}. Ya ha hecho su trabajo: toca volver a una rutina equilibrada.`,
    botones: [anterior ? `Volver a ${anterior.titulo || anterior.nombre}` : 'Elegir una rutina equilibrada', 'Dos semanas más'],
  };
}

// ---------- (7) Una temporada con menos tiempo ----------
// De 1 a 16 semanas; esas semanas, el plan mínimo sin pedirlo cada lunes; al acabar, vuelve a su rutina con la vuelta suave
export const TEMPORADA = { minSemanas: 1, maxSemanas: 16 };
export const OPCION_TEMPORADA = 'Viene una temporada con menos tiempo';
export const PREGUNTA_TEMPORADA = '¿De cuándo a cuándo?';
const fecha = (f) => { const [y, m, d] = String(f).slice(0, 10).split('-'); return `${Number(d)}/${Number(m)}`; };
export const textoTemporadaPuesta = (desde, hasta) => `Del ${fecha(desde)} al ${fecha(hasta)}, plan mínimo: dos días cortos. Mantener cuesta mucho menos que ganar.`;
export const textoEnTemporada = (hasta) => `Temporada con menos tiempo, hasta el ${fecha(hasta)}.`;
export const BOTON_VOLVER_YA = 'Volver ya a mi rutina';
export const textoFinTemporada = (rutina) => `Se acabó la temporada corta. Vuelves a ${rutina || 'tu rutina'}, la primera semana con margen.`;
export function temporadaValida(desde, hasta, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(desde)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(hasta)) || hasta < desde || hasta < hoy) return false;
  const sem = Math.ceil((dias(desde, hasta) + 1) / 7);
  return sem >= TEMPORADA.minSemanas && sem <= TEMPORADA.maxSemanas;
}
export const enTemporada = (estado, hoy) => !!estado?.desde && !!estado?.hasta && !estado?.quitada && hoy >= String(estado.desde).slice(0, 10) && hoy <= String(estado.hasta).slice(0, 10);
export const temporadaAcabada = (estado, hoy) => !!estado?.hasta && !estado?.vista && (estado.quitada || hoy > String(estado.hasta).slice(0, 10));
