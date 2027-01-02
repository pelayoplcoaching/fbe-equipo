// La comunidad, segunda tanda (migración 114; aprobada por Pelayo el 30/11/2026, documento «Comunidad: segunda tanda»): lo que
// hace cada botón nuevo de Equipo. Ocultar temas y palabras y elegir las tarjetas de arriba, silenciar a alguien, editar un
// comentario, sus reacciones y el fijado, la lista de espera de una quedada, proponer un reto (y que el coach lo saque), «A mí
// también», destacar una publicación, compartir una receta y la foto de un comentario.
// Va aparte de datos/api.js, que se carga al abrir la app: la pantalla lo usa con comunidad114(api, backend) (useComunidad114,
// en ui/ComunidadTanda2.jsx) y api.js solo lo pide al comentar con una foto o con alguna encuesta anónima en el muro. Sin la 114
// en la base, cada función lo dice (falta114) o devuelve vacío.
import { MAX_COMENTARIO, MAX_MENCIONES } from '../logica/comunidad.js';
import { TEMAS_OCULTABLES, MAX_PALABRAS, REACCIONES_COMENTARIO, retoPropuestoValido } from '../logica/comunidad114.js';

// Sin la migración 114, el error de la base se traduce; cualquier otro, tal cual
export const AVISO_114 = 'Esto aún no está disponible: falta poner al día la base (migración 114)';
export const falta114 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(mis_filtros|silencia(r_persona|dos)|editar_comentario|reaccionar_comentario|fijar_comentario|encuesta_cuentas|evento_esper[a-z]*|reto[s]?_propue[a-z_]*|reto_proponer|amitambien[a-z_]*|destacar_post|compartir_receta|mis_datos_114|114)|temas_ocultos|palabras_silenciadas|tarjetas_ocultas|comentario_fijado|destacada_hasta|receta_id|foto_ruta|editado_en/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|column|columna|PGRST20[245]|42883|42703|42P01/i.test(m)) {
    throw new Error(`${AVISO_114} (supabase/migraciones/114_comunidad_segunda_tanda.sql).`);
  }
  throw e;
};

const aleatorio = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 10);
const hechas = new WeakMap();

// Las funciones de una api (las mismas cada vez que se piden)
export function comunidad114(api, b) {
  let f = hechas.get(api);
  if (!f) { f = crear(api, b); hechas.set(api, f); }
  return f;
}

function crear(api, b) {
  const con114 = async () => (await api.comunidad114()) === true;
  const f = {
    // Lo que oculto: temas, palabras y tarjetas de arriba (null: esa lista sin cambiar). Devuelve las tres
    async guardarFiltros({ temas = null, palabras = null, tarjetas = null } = {}) {
      if (temas && temas.some((t) => !TEMAS_OCULTABLES.includes(t))) throw new Error('Ese tema no se puede ocultar.');
      if (palabras && palabras.length > MAX_PALABRAS) throw new Error(`Hasta ${MAX_PALABRAS} palabras.`);
      return b.rpc('comunidad_mis_filtros', { p_temas: temas, p_palabras: palabras, p_tarjetas: tarjetas }).catch(falta114);
    },
    // Silenciar a alguien (dejas de ver lo que publica; no se entera) o quitarle el silencio
    async silenciarPersona(perfilId, silenciar = true) {
      const r = await b.rpc('comunidad_silenciar_persona', { p_perfil: perfilId, p_silenciar: !!silenciar }).catch(falta114);
      api._silenciados = null;
      return r;
    },
    // A quién he silenciado: [{ a_quien, creado_en }] (sin la 114, []). Se recuerda un minuto (lo usa el muro)
    async silenciados({ forzar = false } = {}) {
      if (!forzar && api._silenciados && Date.now() - api._silenciados.en < 60000) return api._silenciados.lista;
      if (!(await con114())) return [];
      const lista = (await b.select('comunidad_silenciados', { cols: 'a_quien,creado_en', order: [['creado_en', 'desc']] }).catch(() => null)) || [];
      api._silenciados = { en: Date.now(), lista };
      return lista;
    },
    // Editar un comentario mío en sus 15 minutos
    async editarComentario(id, texto, menciones = []) {
      const t = String(texto || '').trim();
      if (t.length > MAX_COMENTARIO) throw new Error(`Hasta ${MAX_COMENTARIO} letras.`);
      return b.rpc('comunidad_editar_comentario', { p_comentario: id, p_texto: t, p_menciones: [...new Set(menciones || [])].slice(0, MAX_MENCIONES) }).catch(falta114);
    },
    // Una de las cuatro reacciones a un comentario (la misma otra vez la quita). Devuelve la que queda (o null)
    async reaccionarComentario(id, tipo) {
      if (!REACCIONES_COMENTARIO.some(([k]) => k === tipo)) throw new Error('Esa reacción no existe.');
      return b.rpc('comunidad_reaccionar_comentario', { p_comentario: id, p_tipo: tipo }).catch(falta114);
    },
    // Fijar un comentario arriba del hilo (null lo suelta): quien publicó, o el coach
    async fijarComentario(postId, comentarioId) {
      return b.rpc('comunidad_fijar_comentario', { p_post: postId, p_comentario: comentarioId || null }).catch(falta114);
    },
    // Cuántos votos tiene cada opción de unas encuestas (para las anónimas): { [post]: { conteos: {opcion: n}, personas } }
    async cuentasEncuestas(postIds = []) {
      const ids = [...new Set(postIds)].slice(0, 100);
      if (!ids.length || !(await con114())) return {};
      const filas = (await b.rpc('comunidad_encuesta_cuentas', { p_posts: ids }).catch(() => null)) || [];
      const out = {};
      for (const x of filas) {
        const o = (out[x.post_id] ||= { conteos: {}, personas: 0 });
        o.conteos[x.opcion] = x.votos;
        o.personas = Math.max(o.personas, x.personas || 0);
      }
      return out;
    },
    // La lista de espera de una quedada llena: apuntarme (devuelve mi puesto) o salir (null)
    async esperarEvento(eventoId, esperar = true) {
      return b.rpc('comunidad_evento_esperar', { p_evento: eventoId, p_esperar: !!esperar }).catch(falta114);
    },
    // Quién espera en una quedada, por orden: [{ perfil_id, creado_en }] (sin la 114, [])
    async esperaEvento(eventoId) {
      if (!(await con114())) return [];
      return (await b.select('comunidad_evento_espera', { eq: { evento_id: eventoId }, cols: 'perfil_id,creado_en', order: [['creado_en', 'asc'], ['perfil_id', 'asc']] }).catch(() => null)) || [];
    },
    // Proponer un reto al coach (una pendiente a la vez, tres al mes)
    async proponerReto({ titulo, descripcion = '', objetivo = 8, dias = 14 } = {}) {
      const e = retoPropuestoValido({ titulo, descripcion, objetivo, dias });
      if (e) throw new Error(e);
      return b.rpc('comunidad_reto_proponer', { p_titulo: String(titulo).trim(), p_descripcion: String(descripcion || '').trim() || null, p_objetivo: Number(objetivo), p_dias: Number(dias) }).catch(falta114);
    },
    async retirarPropuestaReto(id) {
      return b.rpc('comunidad_reto_propuesta_retirar', { p_id: id }).catch(falta114);
    },
    // Mis propuestas (las últimas) o, para el coach, las pendientes del equipo, con quién las propone
    async propuestasReto({ pendientes = false } = {}) {
      if (!(await con114())) return [];
      const filas = (await b.select('comunidad_retos_propuestas', { ...(pendientes ? { eq: { estado: 'pendiente' } } : {}), order: [['creado_en', 'desc']], limit: 30 }).catch(() => null)) || [];
      if (!filas.length) return [];
      const personas = await api.personasComunidad().catch(() => ({}));
      return filas.map((x) => ({ ...x, autor: personas[x.perfil_id] || { nombre: 'Alguien del equipo', foto: null } }));
    },
    // (coach) Sacarla con el reto que ha creado a partir de ella, o descartarla (retoId null)
    async resolverPropuestaReto(id, retoId = null) {
      return b.rpc('comunidad_reto_propuesta_resolver', { p_id: id, p_reto: retoId || null }).catch(falta114);
    },
    // «A mí también» en una pregunta al coach: devuelve cuántos lo tienen
    async amiTambien(postId, si = true) {
      return b.rpc('comunidad_amitambien', { p_post: postId, p_si: !!si }).catch(falta114);
    },
    // Cuántos tiene cada pregunta y si la tengo yo: { [post]: { n, mio } }
    async cuentasAmiTambien(postIds = []) {
      const ids = [...new Set(postIds)].slice(0, 100);
      if (!ids.length || !(await con114())) return {};
      const filas = (await b.rpc('comunidad_amitambien_cuentas', { p_posts: ids }).catch(() => null)) || [];
      return Object.fromEntries(filas.map((x) => [x.post_id, { n: x.n, mio: !!x.mio }]));
    },
    // (coach) Destacar la publicación de un atleta hoy, arriba del muro (una a la vez), o quitarlo
    async destacarPost(postId, destacar = true) {
      return b.rpc('comunidad_destacar_post', { p_post: postId, p_destacar: !!destacar }).catch(falta114);
    },
    // Compartir una receta del recetario del equipo en el muro, con unas palabras opcionales
    async compartirReceta(recetaId, texto = '') {
      const t = String(texto || '').trim();
      return b.rpc('comunidad_compartir_receta', { p_receta: recetaId, p_texto: t || null }).catch(falta114);
    },
    // La foto pequeña de la receta de una publicación (si se sigue viendo en el recetario)
    async fotoReceta(recetaId) {
      if (!recetaId) return null;
      const [r] = (await b.select('recetas', { eq: { id: recetaId }, cols: 'foto_mini' }).catch(() => [])) || [];
      return r?.foto_mini || null;
    },
    // (belleza 36) Lo más reciente de los retos y de las preguntas del equipo (para el punto de sus pestañas): { retos, preguntas }
    async novedadesPestanas() {
      const [r, q] = await Promise.all([
        b.select('comunidad_retos', { cols: 'id,creado_en', order: [['creado_en', 'desc']], limit: 1 }).catch(() => []),
        b.select('comunidad_preguntas', { cols: 'id,creado_en', order: [['creado_en', 'desc']], limit: 1 }).catch(() => []),
      ]);
      return { retos: r?.[0]?.creado_en || null, preguntas: q?.[0]?.creado_en || null };
    },
    // (belleza 50) ¿Cuántas publicaciones de los demás hay después de «desde» (la más reciente del muro)? Una consulta pequeña
    // (solo id y fecha, como mucho 10), para la pastilla «Hay publicaciones nuevas» mientras se mira el muro
    async nuevasDesde(desde) {
      if (!desde) return 0;
      const yo = api.uid();
      const filas = (await b.select('comunidad_posts', { gte: { creado_en: desde }, cols: 'id,autor_id,creado_en,tipo', order: [['creado_en', 'desc']], limit: 10 }).catch(() => [])) || [];
      return filas.filter((x) => x.creado_en > desde && x.autor_id !== yo && x.tipo !== 'momento' && Date.parse(x.creado_en) <= Date.now() + 20000).length;
    },
    // (15) El muro con lo que el coach ha destacado hoy arriba (lo llama api.muro, en «Todo» y sin búsqueda): una como mucho
    // (2/1/2027) se pide a la vez que la lista (destacadaDeHoy), no después: una espera menos al abrir Equipo
    destacadaDeHoy: (cols) => b.select('comunidad_posts', { gte: { destacada_hasta: new Date().toISOString() }, cols, limit: 1 }).catch(() => []),
    async conDestacada(lista, pedida) {
      const d = await pedida;
      return [...d.map((x) => ({ ...x, destacada: true })), ...lista.filter((x) => !d.some((y) => y.id === x.id))];
    },
    // (6) Las reacciones de un comentario (las filas de comunidad_comentario_reacciones con su tipo) por tipo, con los nombres, y la mía
    reaccionesComentario(filas, yo, nombre) {
      return { reacciones: filas.reduce((o, r) => { (o[r.tipo || 'fuerza'] ||= []).push(nombre(r.autor_id)); return o; }, {}), miReaccion: filas.find((r) => r.autor_id === yo)?.tipo || null };
    },
    // Un comentario con su foto (lo llama api.comentarEnComunidad; texto y menciones ya revisados): como la nota de voz, primero se
    // registra el comentario y después se sube la foto (Storage solo acepta las ya registradas); si la subida falla, se quita
    async comentarConFoto(postId, texto, menciones, respondeA, blob) {
      if (!(await con114())) throw new Error(`Las fotos en los comentarios: ${AVISO_114.toLowerCase()}.`);
      if (!blob?.size) throw new Error('La foto está vacía.');
      const yo = await api.perfil();
      const carpeta = yo?.rol === 'coach' ? 'coach' : (await api.miAtleta())?.id;
      if (!carpeta) throw new Error('No se ha podido guardar la foto.');
      const ruta = `${carpeta}/${aleatorio()}.jpg`;
      const [fila] = await b.insert('comunidad_comentarios', [{ post_id: postId, texto: texto || 'Foto', ...(menciones?.length ? { menciones } : {}),
        ...(respondeA ? { responde_a: respondeA } : {}), foto_ruta: ruta }]).catch(falta114);
      try { await b.storage.subir(ruta, blob, 'image/jpeg', { bucket: 'comunidad' }); } catch (e) {
        await b.delete('comunidad_comentarios', { eq: { id: fila.id } }).catch(() => {});
        throw e;
      }
      return fila;
    },
  };
  return f;
}
