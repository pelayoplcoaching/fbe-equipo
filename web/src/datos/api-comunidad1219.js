// La comunidad, tanda del 19/12/2026 (aprobada por Pelayo a las 15:49 y a las 15:52: «Ponte con todo», «Ponte con todas»):
// lo que piden las piezas nuevas de Equipo que no necesitan nada nuevo en la base. Va aparte de datos/api.js, que se carga al
// abrir la app: la pantalla lo usa con comunidad1219(api, backend) (useComunidad1219, en ui/Comunidad1219.jsx).
import { hoyISO } from '../logica/fechas.js';
import { deNEnN } from './api.js';
import { videoEquipo } from './api-video-equipo.js';
import { mesesDeAnio, resumenAnioEquipo } from '../logica/anio-equipo.js';
import { preguntasPendientes, resumenAusencia, compararConstancia } from '../logica/comunidad-1219.js';

const hechas = new WeakMap();
export function comunidad1219(api, b) {
  let f = hechas.get(api);
  if (!f) { f = crear(api, b); hechas.set(api, f); }
  return f;
}

// Sin la migración 141, el error de la base se traduce; cualquier otro, tal cual
export const AVISO_141 = 'Esto aún no está disponible: falta poner al día la base (migración 141)';
export const falta141 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(reto[s]?_amigos[a-z_]*|temporada|llama[a-z_]*|seguir_persona|mi_gimnasio|mi_estado|fichas|competicion[a-z_]*|servido[a-z_]*|ayudados|compartir_video|video_[a-z_]*|141)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_141} (supabase/migraciones/141_comunidad_1219.sql).`);
  }
  throw e;
};
// (142) Igual, para el amigo invisible
export const AVISO_142 = 'Esto aún no está disponible: falta poner al día la base (migración 142)';
export const falta142 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(amigo[a-z_]*|142)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_142} (supabase/migraciones/142_amigo_invisible.sql).`);
  }
  throw e;
};
// (143) Igual, para la pregunta del día, las gracias, el bingo, las quedadas que se repiten, el pulso, los grupos y las horas
export const AVISO_143 = 'Esto aún no está disponible: falta poner al día la base (migración 143)';
export const falta143 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(pregunta_[a-z_]*|rituales|ajustes_143|dar_gracias|gracias_[a-z_]*|bingo|evento_repetir|serie_cancelar|pulso_[a-z_]*|grupos|horas|143)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_143} (supabase/migraciones/143_comunidad_rituales.sql).`);
  }
  throw e;
};
// (145) Igual, para los mensajes por el camino y los clubes
export const AVISO_145 = 'Esto aún no está disponible: falta poner al día la base (migración 145)';
export const falta145 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(reto_mensaje[a-z_]*|club[a-z_]*|145)|protocolo/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|column|columna|PGRST20[245]|42883|42P01|42703/i.test(m)) {
    throw new Error(`${AVISO_145} (supabase/migraciones/145_comunidad_clubes.sql).`);
  }
  throw e;
};
// (147) Igual, para las quedadas de verdad
export const AVISO_147 = 'Esto aún no está disponible: falta poner al día la base (migración 147)';
export const falta147 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(evento_(carrera|ritmo|codigo|estuve)|eventos_(ritmos|presentes)|147)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_147} (supabase/migraciones/147_comunidad_quedadas.sql).`);
  }
  throw e;
};
// (148) Igual, para compartir una guía o un protocolo, la semana del equipo y las fotos
export const AVISO_148 = 'Esto aún no está disponible: falta poner al día la base (migración 148)';
export const falta148 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(compartir_(guia|protocolo)|guia_semana_poner|receta_semana_poner|semana_quitar|semana|foto_(receta_semana|quedada)|fotos_148|148)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_148} (supabase/migraciones/148_comunidad_compartir.sql).`);
  }
  throw e;
};
// (149) Igual, para los compromisos públicos y «Sé de esto»
export const AVISO_149 = 'Esto aún no está disponible: falta poner al día la base (migración 149)';
export const falta149 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(compromiso(s|_poner|_cumplido|_quitar|_animar)|se_de(_poner)?|149)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_149} (supabase/migraciones/149_comunidad_personas.sql).`);
  }
  throw e;
};
// (150) Igual, para la pareja del mes y la cápsula del tiempo
export const AVISO_150 = 'Esto aún no está disponible: falta poner al día la base (migración 150)';
export const falta150 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(pareja(_apuntarme|_saludar)?|capsula(_poner)?|150)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_150} (supabase/migraciones/150_comunidad_pareja_capsula.sql).`);
  }
  throw e;
};
// (151) Igual, para «Entrenamos a la vez»
export const AVISO_151 = 'Esto aún no está disponible: falta poner al día la base (migración 151)';
export const falta151 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(juntos(_crear|_quitar|_unirme|_chocar|_choques_mios)?|151)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_151} (supabase/migraciones/151_comunidad_a_la_vez.sql).`);
  }
  throw e;
};
// (152) Igual, para la semana de invitado y los ayudantes
export const AVISO_152 = 'Esto aún no está disponible: falta poner al día la base (migración 152)';
export const falta152 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(invitado(s|_pedir|_decidir|_quitar|_ver)?|sin_invitados(_poner)?|ayudante(s|_poner|_ocultar|_ocultar_comentario|_fijar_comentario|_panel)?|152)/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST20[245]|42883|42P01/i.test(m)) {
    throw new Error(`${AVISO_152} (supabase/migraciones/152_comunidad_invitados_ayudantes.sql).`);
  }
  throw e;
};
// (un nombre de archivo al azar, como el de las fotos del muro)
const aleatorio148 = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 10);
export const ESTADOS_MIEMBRO = [['viaje', '✈️', 'De viaje'], ['guardias', '🏥', 'De guardias'], ['examenes', '📚', 'De exámenes'], ['trabajo', '💼', 'Mucho trabajo'],
  ['familia', '🏠', 'Con la familia'], ['vacaciones', '🏖️', 'De vacaciones'], ['a_tope', '⚡', 'A tope']];
export const DEPORTES_COMPETICION = [['powerlifting', 'Powerlifting'], ['halterofilia', 'Halterofilia'], ['carrera', 'Carrera'], ['trail', 'Trail'], ['triatlon', 'Triatlón'],
  ['ciclismo', 'Ciclismo'], ['natacion', 'Natación'], ['crossfit', 'CrossFit'], ['hyrox', 'Hyrox'], ['otro', 'Otro']];

function crear(api, b) {
  // (148) subir una foto pegada a una quedada o a la receta de la semana
  const subir148 = async (alta, blob) => {
    if (!blob) throw new Error('Elige una foto');
    const yo = await api.perfil();
    const carpeta = yo?.rol === 'coach' ? 'coach' : (await api.miAtleta().catch(() => null))?.id;
    if (!carpeta) throw new Error('Para compartir tienes que estar en la comunidad');
    const ruta = `${carpeta}/${aleatorio148()}.jpg`;
    const id = await alta(ruta).catch(falta148);
    try { await b.storage.subir(ruta, blob, 'image/jpeg', { bucket: 'comunidad' }); } catch (e) { await b.delete('comunidad_posts', { eq: { id } }).catch(() => {}); throw e; }
    return id;
  };
  const f = {
    // ¿Tiene la base la 141? (true | false; null si no se ha podido saber: se vuelve a preguntar). La pregunta, en api.js
    async con141() { return api.comunidad141(); },
    // ---- (141) Retos entre amigos
    async retosAmigos() { return (await b.rpc('comunidad_retos_amigos', {}).catch(() => null)) || []; },
    async crearRetoAmigos({ titulo, tipo = 'meta', medida = 'sesiones', objetivo = null, desde = null, hasta = null }) {
      return b.rpc('comunidad_reto_amigos_crear', { p_titulo: String(titulo || '').trim(), p_tipo: tipo, p_medida: medida, p_objetivo: tipo === 'meta' ? Number(objetivo) || null : null, p_desde: desde, p_hasta: hasta }).catch(falta141);
    },
    async unirmeRetoAmigos(codigo) { return b.rpc('comunidad_reto_amigos_unirme', { p_codigo: String(codigo || '').trim().toUpperCase() }).catch(falta141); },
    async salirRetoAmigos(id) { return b.rpc('comunidad_reto_amigos_salir', { p_reto: id }).catch(falta141); },
    // ---- (141) Temporadas y la llama
    async temporada(dia = null) { return b.rpc('comunidad_temporada', { p_dia: dia }).catch(() => null); },
    async llama() { return b.rpc('comunidad_llama', {}).catch(() => null); },
    async ajustarLlama(pct) { return b.rpc('comunidad_llama_ajustar', { p_pct: Number(pct) }).catch(falta141); },
    // ---- (141) «Mis personas»: a quién sigo ({ [perfil_id]: { avisar } })
    async misPersonas() {
      const filas = await b.select('comunidad_seguidos', { eq: { quien: api.uid() }, cols: 'a_quien,avisar' }).catch(() => []);
      return Object.fromEntries(filas.map((x) => [x.a_quien, { avisar: !!x.avisar }]));
    },
    async seguirPersona(perfilId, seguir, avisar = false) { return b.rpc('comunidad_seguir_persona', { p_perfil: perfilId, p_seguir: !!seguir, p_avisar: !!avisar }).catch(falta141); },
    // ---- (141) El gimnasio y el estado de cada uno ({ [perfil_id]: { gimnasio, estado, estado_hasta } })
    async fichas() {
      const filas = (await b.rpc('comunidad_fichas', {}).catch(() => [])) || [];
      return Object.fromEntries(filas.map((x) => [x.perfil_id, x]));
    },
    async guardarGimnasio(nombre) { return b.rpc('comunidad_mi_gimnasio', { p_gimnasio: String(nombre || '').trim() || null }).catch(falta141); },
    async guardarEstado(estado, hasta = null) { return b.rpc('comunidad_mi_estado', { p_estado: estado || null, p_hasta: estado ? hasta || null : null }).catch(falta141); },
    // ---- (141) Competiciones
    async competiciones() { return (await b.rpc('comunidad_competiciones', {}).catch(() => null)) || []; },
    async guardarCompeticion({ id = null, titulo, deporte = 'otro', fecha, lugar = '' }) {
      return b.rpc('comunidad_competicion_guardar', { p_id: id, p_titulo: String(titulo || '').trim(), p_deporte: deporte, p_fecha: fecha, p_lugar: String(lugar || '').trim() || null }).catch(falta141);
    },
    async resultadoCompeticion(id, resultado) { return b.rpc('comunidad_competicion_resultado', { p_id: id, p_resultado: String(resultado || '').trim() || null }).catch(falta141); },
    async borrarCompeticion(id) { return b.rpc('comunidad_competicion_borrar', { p_id: id }).catch(falta141); },
    async suerteCompeticion(id, si) { return b.rpc('comunidad_competicion_suerte', { p_id: id, p_si: !!si }).catch(falta141); },
    // ---- (141) «Me ha servido» ({ [comentario_id]: { n, mio } }) y a cuántas personas ha ayudado alguien
    async servidoCuentas(ids = []) {
      if (!ids.length) return {};
      const filas = (await b.rpc('comunidad_servido_cuentas', { p_comentarios: ids.slice(0, 300) }).catch(() => [])) || [];
      return Object.fromEntries(filas.map((x) => [x.comentario_id, { n: x.n, mio: !!x.mio }]));
    },
    async meHaServido(comentarioId, si) { return b.rpc('comunidad_servido', { p_comentario: comentarioId, p_si: !!si }).catch(falta141); },
    async ayudados(perfilId) { return (await b.rpc('comunidad_ayudados', { p_perfil: perfilId }).catch(() => 0)) || 0; },
    // ---- (141) Los vídeos de técnica, en el muro
    // Compartir, proponer y responder (y cómo está un vídeo): en api-video-equipo.js, que también usa la corrección del vídeo
    ...videoEquipo(b),
    // Las publicaciones con vídeo de una lista: { [post_id]: { tecnica } }
    async videosDePosts(ids = []) {
      if (!ids.length) return {};
      const filas = await b.select('comunidad_posts', { in: { id: ids.slice(0, 100) }, cols: 'id,video_archivo_id,tecnica' }).catch(() => []);
      return Object.fromEntries(filas.filter((x) => x.video_archivo_id).map((x) => [x.id, { tecnica: x.tecnica || {} }]));
    },
    // El enlace temporal del vídeo de una publicación que veo (null si ya no se ve)
    async urlVideoDePost(postId) {
      const ruta = await b.rpc('comunidad_video_ruta', { p_post: postId }).catch(() => null);
      return ruta ? api.urlArchivo(ruta, { tipo: 'video_tecnica' }).catch(() => null) : null;
    },
    // «El año del equipo» (logica/anio-equipo.js): los «<Mes> en el equipo» del año sumados (comunidad_mes_equipo, 045), las
    // quedadas y quién ha entrado. Sin la 045 (o sin nada que contar), null
    async anioEquipo(anio, hoy = hoyISO()) {
      const meses = mesesDeAnio(anio, hoy);
      const [porMes, eventos, miembros] = await Promise.all([
        // (2/1/2027) de tres en tres: los doce a la vez ocupaban la base más de un segundo y el muro esperaba detrás
        deNEnN(meses, 3, (m) => api.mesEquipoComunidad(m)),
        api.eventosComunidad({ desde: `${anio}-01-01T00:00:00.000Z` }).catch(() => null),
        api.miembrosComunidad(),
      ]);
      if (!porMes.some((x) => x?.equipo)) return null;
      return resumenAnioEquipo({ porMes, eventos, miembros }, anio, hoy);
    },
    // Las preguntas para el coach de los últimos 30 días que aún no tienen respuesta suya (logica/comunidad-1219.js), con
    // quién pregunta. Sin la 043 (los temas), null
    async preguntasPendientes() {
      const desde = new Date(Date.now() - 30 * 864e5).toISOString();
      let posts;
      try { posts = await b.select('comunidad_posts', { eq: { tema: 'pregunta' }, gte: { creado_en: desde }, cols: 'id,autor_id,texto,creado_en,oculta', order: [['creado_en', 'desc']], limit: 60 }); } catch { return null; }
      if (!posts.length) return [];
      const [comentarios, personas] = await Promise.all([
        b.select('comunidad_comentarios', { in: { post_id: posts.map((x) => x.id) }, cols: 'id,post_id,autor_id' }).catch(() => []),
        api.personasComunidad(),
      ]);
      return preguntasPendientes(posts.filter((x) => personas[x.autor_id]), comentarios, (id) => !!personas[id]?.coach)
        .map((x) => ({ ...x, autor: personas[x.autor_id] }));
    },
    // Tu primera semana en el equipo: qué pasos llevas (logica/comunidad-1219.js). Cada cosa, de lo que ya hay
    async primeraSemana() {
      const yo = api.uid();
      const [mios, reacciones, animos, intenciones] = await Promise.all([
        b.select('comunidad_posts', { eq: { autor_id: yo, tipo: 'post' }, cols: 'id', limit: 1 }).catch(() => []),
        b.select('comunidad_reacciones', { eq: { autor_id: yo }, cols: 'post_id', limit: 1 }).catch(() => []),
        api.animosComunidad().catch(() => null),
        api.intencionesComunidad().catch(() => []),
      ]);
      return { publicado: mios.length > 0, reaccionado: reacciones.length > 0, animado: (animos?.mandados?.size || 0) > 0, intencion: (intenciones || []).some((x) => x.soy_yo) };
    },
    // Tú y otra persona (logica/comunidad-1219.js): la semana, la racha y las insignias de los dos, y lo que tenéis en común.
    // retosOtro: los títulos de sus retos conseguidos (los trae su perfil). null si alguno de los dos no sale en el ranking
    async comparar(otroId, retosOtro = []) {
      const yo = api.uid();
      const [ranking, miembro, insignias, retos] = await Promise.all([
        api.rankingComunidad(), api.miembroComunidad(), api.insigniasComunidad().catch(() => ({})), api.retosComunidad().catch(() => []),
      ]);
      return compararConstancia({ ranking, otroId, yoFuera: !!miembro?.sin_ranking, insYo: insignias[yo] || [], insOtro: insignias[otroId] || [],
        retosYo: retos.filter((r) => r.conseguido).map((r) => r.titulo), retosOtro });
    },
    // Cuándo se publicó el último aviso del coach que ya se ve (para el punto de la pestaña «Avisos»); sin ninguno, null
    async ultimoAviso() {
      const filas = await b.select('comunidad_posts', { eq: { tipo: 'aviso' }, cols: 'id,creado_en', order: [['creado_en', 'desc']], limit: 3 }).catch(() => []);
      return filas.find((x) => Date.parse(x.creado_en) <= Date.now() + 20000)?.creado_en || null;
    },
    // «Mientras no estabas»: lo que ha pasado desde la última visita (ultima: ISO). Con menos de dos semanas fuera, null
    async ausencia(ultima, hoy = hoyISO()) {
      if (!resumenAusencia({}, ultima)) return null;
      const yo = api.uid();
      const [posts, retos, miembros, eventos, personas] = await Promise.all([
        b.select('comunidad_posts', { gte: { creado_en: ultima }, cols: 'id,autor_id,creado_en,tipo', order: [['creado_en', 'desc']], limit: 200 }).catch(() => []),
        b.select('comunidad_retos', { gte: { creado_en: ultima }, cols: 'id,creado_en,hasta' }).catch(() => []),
        api.miembrosComunidad(),
        b.select('comunidad_eventos', { gte: { creado_en: ultima }, cols: 'id,creado_en,empieza_en,cancelado_en' }).catch(() => []),
        api.personasComunidad(),
      ]);
      return resumenAusencia({
        posts: posts.filter((x) => x.tipo !== 'momento' && personas[x.autor_id]).map((x) => ({ ...x, mio: x.autor_id === yo, autor: personas[x.autor_id] })),
        retos, miembros, eventos,
      }, ultima, { hoy, yo });
    },
    // ---- (142) El amigo invisible de ánimos
    async con142() { return api.comunidad142(); },
    // Lo que ve cada uno de la ronda de ahora (o null): { id, empieza, acaba, estado, motivo, coach, apuntados, yo_apuntado, participantes,
    // total_animos, a_quien, era, mandados, mandados_hoy, recibidos: [{ frase, en }] }
    async amigo() { return (await b.rpc('comunidad_amigo', {}).catch(() => null)) || null; },
    async amigoOrganizar(empieza) { return b.rpc('comunidad_amigo_organizar', { p_empieza: empieza }).catch(falta142); },
    async amigoCancelar(id) { return b.rpc('comunidad_amigo_cancelar', { p_ronda: id }).catch(falta142); },
    async amigoApuntarme(id, si = true) { return b.rpc('comunidad_amigo_apuntarme', { p_ronda: id, p_si: !!si }).catch(falta142); },
    async amigoAnimar(frase) { return b.rpc('comunidad_amigo_animar', { p_frase: frase }).catch(falta142); },
    // ---- (143) La pregunta del día y los rituales
    async con143() { return api.comunidad143(); },
    // La de hoy, con sus respuestas: { dia, pregunta, tipo, respuestas: [{ perfil_id, texto, creado_en, yo }], objetivo_lunes } (o null)
    async preguntaDia() { return (await b.rpc('comunidad_pregunta_dia', {}).catch(() => null)) || null; },
    async responderPregunta(texto) { return b.rpc('comunidad_pregunta_responder', { p_texto: String(texto ?? '') }).catch(falta143); },
    async quitarRespuesta(dia, perfilId) { return b.rpc('comunidad_pregunta_quitar', { p_dia: dia, p_perfil: perfilId }).catch(falta143); },
    async ponerPregunta(dia, pregunta) { return b.rpc('comunidad_pregunta_poner', { p_dia: dia, p_pregunta: String(pregunta ?? '') }).catch(falta143); },
    // El coach: { rituales, pregunta_dia, pulso, dias: [{ dia, pregunta, tipo }] } (o null)
    async rituales() { return (await b.rpc('comunidad_rituales', {}).catch(() => null)) || null; },
    async ajustes143({ rituales = null, preguntaDia = null, pulso = null } = {}) {
      return b.rpc('comunidad_ajustes_143', { p_rituales: rituales, p_pregunta_dia: preguntaDia, p_pulso: pulso }).catch(falta143);
    },
    // ---- (143) Gracias: [{ id, de, para, texto, creado_en, mia, para_mi }] de esta semana y la pasada
    async gracias() { return (await b.rpc('comunidad_gracias_lista', {}).catch(() => null)) || []; },
    async darGracias(para, texto) { return b.rpc('comunidad_dar_gracias', { p_para: para, p_texto: String(texto ?? '').trim() }).catch(falta143); },
    async borrarGracias(id) { return b.rpc('comunidad_gracias_borrar', { p_id: id }).catch(falta143); },
    // ---- (143) El bingo del mes: { mes, hasta, orden, hechas, equipo: { personas, con_linea, con_bingo } } (o null)
    async bingo() { return (await b.rpc('comunidad_bingo', {}).catch(() => null)) || null; },
    // ---- (143) Quedadas que se repiten (el coach)
    async repetirEvento(id, semanas) { return b.rpc('comunidad_evento_repetir', { p_evento: id, p_semanas: Number(semanas) }).catch(falta143); },
    async cancelarSerie(serieId) { return b.rpc('comunidad_serie_cancelar', { p_serie: serieId }).catch(falta143); },
    // ---- (143) El pulso: el atleta { activo, mes, hecho }; el coach { activo, personas, meses: [{ mes, n, media, reparto }] }
    async pulso() { return (await b.rpc('comunidad_pulso_estado', {}).catch(() => null)) || null; },
    async votarPulso(nota) { return b.rpc('comunidad_pulso_votar', { p_nota: Number(nota) }).catch(falta143); },
    // ---- (143) Cuántos hay en cada grupo (el coach): { corredores, nuevos, esencial }
    async grupos() { return (await b.rpc('comunidad_grupos', {}).catch(() => null)) || null; },
    // ---- (143) Las horas del equipo: { personas, horas: [24], dias: [7] } o { personas, pocos: true }. que: 'entreno' | 'muro' (el coach)
    async horas(que = 'entreno') { return (await b.rpc('comunidad_horas', { p_que: que }).catch(() => null)) || null; },
    // ---- (145) Los mensajes por el camino: [{ reto_id, porcentaje, texto (null si aún no lo has abierto), abierto }]
    async con145() { return api.comunidad145(); },
    async mensajesRetos() { return (await b.rpc('comunidad_reto_mensajes', {}).catch(() => null)) || []; },
    async ponerMensajeReto(retoId, porcentaje, texto) { return b.rpc('comunidad_reto_mensaje_poner', { p_reto: retoId, p_porcentaje: Number(porcentaje), p_texto: String(texto ?? '') }).catch(falta145); },
    // ---- (145) Los clubes de hitos: [{ id, titulo, tipo, meta, n, personas: [{ perfil_id, nombre, desde }], mio, mi_valor }]
    async clubes() { return (await b.rpc('comunidad_clubes', {}).catch(() => null)) || []; },
    async crearClub({ titulo, tipo, meta = null }) { return b.rpc('comunidad_club_crear', { p_titulo: String(titulo ?? '').trim(), p_tipo: tipo, p_meta: tipo === 'propio' ? null : Number(meta) }).catch(falta145); },
    async borrarClub(id) { return b.rpc('comunidad_club_borrar', { p_club: id }).catch(falta145); },
    async entrarClub(id) { return b.rpc('comunidad_club_entrar', { p_club: id }).catch(falta145); },
    async salirClub(id, perfilId = null) { return b.rpc('comunidad_club_salir', { p_club: id, p_perfil: perfilId }).catch(falta145); },
    // ---- (147) Quedadas de verdad: las salidas de carrera (ritmos) y quién estuvo (con el código)
    async con147() { return api.comunidad147(); },
    async carreraEvento(id, km, ritmos) { return b.rpc('comunidad_evento_carrera', { p_evento: id, p_km: km == null ? null : Number(km), p_ritmos: ritmos || null }).catch(falta147); },
    async ritmoEvento(id, ritmo) { return b.rpc('comunidad_evento_ritmo', { p_evento: id, p_ritmo: ritmo || null }).catch(falta147); },
    // { ritmos: [{ evento_id, ritmo, perfil_id, nombre }], presentes: [{ evento_id, perfil_id, nombre, yo }] }
    async eventos147() {
      const [ritmos, presentes] = await Promise.all([b.rpc('comunidad_eventos_ritmos', {}).catch(() => null), b.rpc('comunidad_eventos_presentes', {}).catch(() => null)]);
      return { ritmos: ritmos || [], presentes: presentes || [] };
    },
    // El código (solo quien organiza, y solo desde media hora antes hasta seis horas después) o null
    async codigoEvento(id) { return b.rpc('comunidad_evento_codigo', { p_evento: id }).catch(falta147); },
    // → 'ok' | 'ya' | 'mal' | 'tope' | 'cerrado'
    async estuveEvento(id, codigo) { return b.rpc('comunidad_evento_estuve', { p_evento: id, p_codigo: String(codigo ?? '') }).catch(falta147); },
    // ---- (148) Compartir una guía o un protocolo, la guía y la receta de la semana y las fotos (de la quedada y de la receta)
    async con148() { return api.comunidad148(); },
    async compartirGuia(id, texto = '') { return b.rpc('comunidad_compartir_guia', { p_guia: id, p_texto: String(texto ?? '').trim() || null }).catch(falta148); },
    async compartirProtocolo(id, texto = '') { return b.rpc('comunidad_compartir_protocolo', { p_protocolo: id, p_texto: String(texto ?? '').trim() || null }).catch(falta148); },
    // { lunes, guia: { guia_id, clave, titulo, subtitulo, texto, post_id, comentarios } | null, receta: { receta_id, nombre, kcal…, texto, hechas, yo } | null }
    async semana148() { return b.rpc('comunidad_semana', {}).catch(() => null); },
    async ponerGuiaSemana(id, texto) { return b.rpc('comunidad_guia_semana_poner', { p_guia: id, p_texto: String(texto ?? '').trim() }).catch(falta148); },
    async ponerRecetaSemana(id, texto = '') { return b.rpc('comunidad_receta_semana_poner', { p_receta: id, p_texto: String(texto ?? '').trim() || null }).catch(falta148); },
    async quitarSemana(tipo) { return b.rpc('comunidad_semana_quitar', { p_tipo: tipo }).catch(falta148); },
    // [{ clase: 'quedada' | 'receta', ref, post_id, foto_ruta, nombre, yo, en }]
    async fotos148() { return (await b.rpc('comunidad_fotos_148', {}).catch(() => null)) || []; },
    // Primero la publicación (la base comprueba quién y cuándo) y después la foto, a la ruta que se le ha dado; si la foto no
    // sube, la publicación se borra
    async subirFotoQuedada(eventoId, blob, texto = '') { return subir148((ruta) => b.rpc('comunidad_foto_quedada', { p_evento: eventoId, p_ruta: ruta, p_texto: String(texto ?? '').trim() || null }), blob); },
    async subirFotoReceta(blob, texto = '') { return subir148((ruta) => b.rpc('comunidad_foto_receta_semana', { p_ruta: ruta, p_texto: String(texto ?? '').trim() || null }), blob); },
    // ---- (149) Compromisos públicos y «Sé de esto»
    async con149() { return api.comunidad149(); },
    // [{ id, perfil_id, nombre, texto, fecha, cumplido_en, animos, animado, mio }]
    async compromisos() { return (await b.rpc('comunidad_compromisos', {}).catch(() => null)) || []; },
    async ponerCompromiso(texto, fecha) { return b.rpc('comunidad_compromiso_poner', { p_texto: String(texto ?? '').trim(), p_fecha: fecha }).catch(falta149); },
    async cumplirCompromiso(id) { return b.rpc('comunidad_compromiso_cumplido', { p_id: id }).catch(falta149); },
    async quitarCompromiso(id) { return b.rpc('comunidad_compromiso_quitar', { p_id: id }).catch(falta149); },
    async animarCompromiso(id, si = true) { return b.rpc('comunidad_compromiso_animar', { p_id: id, p_si: !!si }).catch(falta149); },
    // [{ perfil_id, nombre, temas, yo }]
    async seDe() { return (await b.rpc('comunidad_se_de', {}).catch(() => null)) || []; },
    async ponerSeDe(temas) { return b.rpc('comunidad_se_de_poner', { p_temas: temas || [] }).catch(falta149); },
    // ---- (150) La pareja del mes y la cápsula del tiempo
    async con150() { return api.comunidad150(); },
    // { apuntado, mes, tengo, pareja: { perfil_id, nombre } | null, saludada, me_saluda } (el coach: { coach, apuntados, parejas })
    async pareja() { return b.rpc('comunidad_pareja', {}).catch(() => null); },
    async apuntarmePareja(si) { return b.rpc('comunidad_pareja_apuntarme', { p_si: !!si }).catch(falta150); },
    async saludarPareja() { return b.rpc('comunidad_pareja_saludar', {}).catch(falta150); },
    // { anio, escribir, abierta, hay, texto, escrita_en }
    async capsula() { return b.rpc('comunidad_capsula', {}).catch(() => null); },
    async ponerCapsula(texto) { return b.rpc('comunidad_capsula_poner', { p_texto: String(texto ?? '').trim() }).catch(falta150); },
    // ---- (151) Entrenamos a la vez
    async con151() { return api.comunidad151(); },
    // [{ id, creado_por, nombre, empieza_en, en_marcha, mio, dentro, miembros: [{ perfil_id, nombre, yo, series }] }]
    async juntos() { return (await b.rpc('comunidad_juntos', {}).catch(() => null)) || []; },
    async crearJuntos(empieza) { return b.rpc('comunidad_juntos_crear', { p_empieza: empieza }).catch(falta151); },
    async quitarJuntos(id) { return b.rpc('comunidad_juntos_quitar', { p_sala: id }).catch(falta151); },
    async unirmeJuntos(id, si = true) { return b.rpc('comunidad_juntos_unirme', { p_sala: id, p_si: !!si }).catch(falta151); },
    async chocar(id, para) { return b.rpc('comunidad_juntos_chocar', { p_sala: id, p_para: para }).catch(falta151); },
    // [{ id, nombre, en }]: los que me han llegado desde un momento
    async choquesMios(desde) { return (await b.rpc('comunidad_juntos_choques_mios', { p_desde: desde || null }).catch(() => null)) || []; },
    // ---- (152) Una semana de invitado y los ayudantes
    async con152() { return api.comunidad152(); },
    // el atleta: [{ id, para, estado, pedida_en, caduca_en, vistas, vigente, token }]; el coach: [{ id, para, estado, de, pedida_en, caduca_en, vistas, vigente }]
    async invitados() { return (await b.rpc('comunidad_invitados', {}).catch(() => null)) || []; },
    async pedirInvitado(para) { return b.rpc('comunidad_invitado_pedir', { p_para: String(para ?? '').trim() }).catch(falta152); },
    async decidirInvitado(id, si) { return b.rpc('comunidad_invitado_decidir', { p_id: id, p_si: !!si }).catch(falta152); },
    async quitarInvitado(id) { return b.rpc('comunidad_invitado_quitar', { p_id: id }).catch(falta152); },
    async sinInvitados() { return (await b.rpc('comunidad_sin_invitados', {}).catch(() => false)) === true; },
    async ponerSinInvitados(si) { return b.rpc('comunidad_sin_invitados_poner', { p_si: !!si }).catch(falta152); },
    // (sin sesión) lo que ve el invitado con su enlace: null si no vale
    async invitadoVer(token) { return b.rpc('comunidad_invitado_ver', { p_token: token }); },
    // [{ perfil_id, nombre, yo }]
    async ayudantes() { return (await b.rpc('comunidad_ayudantes', {}).catch(() => null)) || []; },
    async ponerAyudante(perfil, si) { return b.rpc('comunidad_ayudante_poner', { p_perfil: perfil, p_si: !!si }).catch(falta152); },
    async ayudanteOcultar(post, si = true) { return b.rpc('comunidad_ayudante_ocultar', { p_post: post, p_si: !!si }).catch(falta152); },
    async ayudanteOcultarComentario(id, si = true) { return b.rpc('comunidad_ayudante_ocultar_comentario', { p_comentario: id, p_si: !!si }).catch(falta152); },
    async ayudanteFijarComentario(post, comentario) { return b.rpc('comunidad_ayudante_fijar_comentario', { p_post: post, p_comentario: comentario || null }).catch(falta152); },
    // el ayudante: { ayudante, ocultos }; el coach: { coach, acciones }
    async ayudantePanel() { return b.rpc('comunidad_ayudante_panel', {}).catch(() => null); },
  };
  return f;
}
