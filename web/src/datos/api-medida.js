// La comunidad a tu medida (migración 113; la primera tanda de 20 mejoras de funcionalidad, aprobada por Pelayo el 30/11/2026): lo
// que hace cada botón nuevo de Equipo (bloquear, editar lo tuyo, seguir una publicación, pausar, los avisos a tu medida, fijar en
// tu perfil, las normas del equipo, cuántos han visto los avisos del coach y la participación, solo con números) y lo que preparan
// las notas de voz, la frase de las fotos y los vídeos del canal al publicar o comentar.
// Va aparte de datos/api.js, que se carga al abrir la app: la pantalla lo usa con medida(api, backend) (useMedida, en
// ui/ComunidadMedida.jsx) y api.js solo lo pide al publicar o comentar con una nota de voz, la frase de las fotos o un vídeo del
// canal. Sin la 113 en la base, cada función lo dice (falta113) o devuelve vacío.
import { COLS_POST_053, COLS_POST_113 } from './api.js';
import { MAX_POST, MAX_MENCIONES } from '../logica/comunidad.js';
import { MAX_ALT_FOTO, MAX_NORMAS_EQUIPO, MAX_VOZ_COMUNIDAD, MAX_BYTES_VOZ_COMUNIDAD, extensionVoz, videoValido } from '../logica/comunidad-medida.js';

// Sin la migración 113, el error de la base se traduce; cualquier otro, tal cual
export const AVISO_113 = 'Esto aún no está disponible: falta poner al día la base (migración 113)';
export const falta113 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(bloque[a-z_]*|desbloquear|mis_bloqueos|editar_post|seguir|seguimientos|pausar|avisos_modo|fijar_en_perfil|normas_equipo[a-z_]*|visto[s]?|lecturas|participacion|mis_datos_113|113)|editado_en|foto_alt|video_id|video_titulo|audio_ruta|audio_seg|fijada_perfil_en|pausa_hasta|normas_equipo/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|column|columna|PGRST20[245]|42883|42703|42P01/i.test(m)) {
    throw new Error(`${AVISO_113} (supabase/migraciones/113_comunidad_a_tu_medida.sql).`);
  }
  throw e;
};

const aleatorio = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 10);
const hechas = new WeakMap();

// Las funciones de una api (las mismas cada vez que se piden)
export function medida(api, b) {
  let f = hechas.get(api);
  if (!f) { f = crear(api, b); hechas.set(api, f); }
  return f;
}

function crear(api, b) {
  const f = {
    // Bloquear a alguien del equipo (dejáis de veros lo que publicáis y no os podéis mencionar ni mandar ánimo) y desbloquearle
    async bloquearEnComunidad(perfilId) {
      await b.rpc('comunidad_bloquear', { p_perfil: perfilId }).catch(falta113);
      api._bloqueados = null;
    },
    async desbloquearEnComunidad(perfilId) {
      await b.rpc('comunidad_desbloquear', { p_perfil: perfilId }).catch(falta113);
      api._bloqueados = null;
    },
    // A quién he bloqueado: [{ perfil_id, nombre, foto, desde }] (sin la 113, []). Se recuerda un minuto (lo usa el muro para no
    // proponer a quien has bloqueado al mencionar)
    async bloqueadosComunidad({ forzar = false } = {}) {
      if (!forzar && api._bloqueados && Date.now() - api._bloqueados.en < 60000) return api._bloqueados.lista;
      if ((await api.comunidad113()) !== true) return [];
      const lista = (await b.rpc('comunidad_mis_bloqueos', {}).catch(() => null)) || [];
      api._bloqueados = { en: Date.now(), lista };
      return lista;
    },
    // Editar una publicación mía durante sus 15 minutos (el texto, sus menciones y la frase de las fotos)
    async editarEnComunidad(postId, { texto = '', menciones = [], alt = null } = {}) {
      const t = String(texto || '').trim();
      if (t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      const a = String(alt || '').trim();
      if (a.length > MAX_ALT_FOTO) throw new Error(`La frase de la foto, hasta ${MAX_ALT_FOTO} letras.`);
      return b.rpc('comunidad_editar_post', { p_post: postId, p_texto: t, p_menciones: [...new Set(menciones || [])].slice(0, MAX_MENCIONES), p_alt: a || null }).catch(falta113);
    },
    // Seguir una publicación (true), dejar de seguirla (false) o dejarla como al principio (null). Devuelve lo que queda
    async seguirEnComunidad(postId, sigue) {
      return b.rpc('comunidad_seguir', { p_post: postId, p_sigue: sigue == null ? null : !!sigue }).catch(falta113);
    },
    // Pausar la comunidad unos días (null la quita): devuelve hasta cuándo
    async pausarComunidad(dias) {
      return b.rpc('comunidad_pausar', { p_dias: dias == null ? null : Math.round(Number(dias)) }).catch(falta113);
    },
    // Qué avisos de la comunidad te llegan: 'todo', 'menciones', 'resumen' (con la 114) o 'nada'
    async avisosComunidad(modo) {
      return b.rpc('comunidad_avisos_modo', { p_modo: modo }).catch(falta113);
    },
    // Fijar (o soltar) una publicación mía en mi perfil del equipo (hasta 3)
    async fijarEnMiPerfil(postId, fijar = true) {
      return b.rpc('comunidad_fijar_en_perfil', { p_post: postId, p_fijar: !!fijar }).catch(falta113);
    },
    // Las fijadas en el perfil de alguien (las que se ven), de la más reciente a la más antigua
    async fijadasDePerfil(perfilId) {
      if ((await api.comunidad113()) !== true) return [];
      return b.select('comunidad_posts', { eq: { autor_id: perfilId }, nonulo: ['fijada_perfil_en'], order: [['fijada_perfil_en', 'desc']], limit: 3,
        cols: `${COLS_POST_053}${COLS_POST_113}` }).catch(() => []);
    },
    // Las normas propias del equipo: el coach las escribe (vacías: sin normas propias); cada atleta las acepta
    async guardarNormasEquipo(texto) {
      const t = String(texto || '').trim();
      if (t.length > MAX_NORMAS_EQUIPO) throw new Error(`Las normas, hasta ${MAX_NORMAS_EQUIPO} letras.`);
      return b.rpc('comunidad_normas_equipo_guardar', { p_texto: t || null }).catch(falta113);
    },
    async aceptarNormasEquipo() {
      return b.rpc('comunidad_normas_equipo_aceptar', {}).catch(falta113);
    },
    // Al abrir Equipo: apunta la visita y los avisos del coach que se ven (sin la 113 o sin red, nada)
    async marcarVistosComunidad(ids = []) {
      if ((await api.comunidad113()) !== true) return 0;
      return (await b.rpc('comunidad_visto', { p_posts: [...new Set(ids)].slice(0, 50) }).catch(() => 0)) || 0;
    },
    // (coach) Cuántos han visto un aviso suyo: { vistos, de } (solo los números, sin nombres: decisión de Pelayo, 30/11/2026)
    async vistosDeAviso(postId) {
      return b.rpc('comunidad_vistos', { p_post: postId }).catch(falta113);
    },
    // (coach) La participación de las últimas 4 semanas, solo los números: { miembros, publican, miran, ausentes, publicaciones,
    // comentarios, reacciones }
    async participacionComunidad() {
      return (await b.rpc('comunidad_participacion', {}).catch(falta113)) || null;
    },
    // Dónde va una nota de voz de la comunidad: <carpeta>/<aleatorio>.<extensión> (la carpeta, la de su ficha o «coach»). Lleva
    // consigo cómo subirla (subir(deshacer), después de registrar lo suyo) y cómo se traduce el error de la base (falta)
    async rutaVozComunidad({ blob, segundos } = {}) {
      if ((await api.comunidad113()) !== true) throw new Error(`Las notas de voz en el equipo: ${AVISO_113.toLowerCase()}.`);
      if (!blob?.size) throw new Error('La nota de voz está vacía.');
      if (blob.size > MAX_BYTES_VOZ_COMUNIDAD) throw new Error('La nota de voz es demasiado larga.');
      const seg = Math.max(1, Math.min(MAX_VOZ_COMUNIDAD, Math.round(Number(segundos) || 0)));
      const yo = await api.perfil();
      const carpeta = yo?.rol === 'coach' ? 'coach' : (await api.miAtleta())?.id;
      if (!carpeta) throw new Error('No se ha podido guardar la nota de voz.');
      const mime = String(blob.type || 'audio/mp4').split(';')[0];
      const audio = { ruta: `${carpeta}/${aleatorio()}.${extensionVoz(mime)}`, seg, blob, mime, falta: falta113 };
      audio.subir = (deshacer) => f.subirVozComunidad(audio, deshacer);
      return audio;
    },
    // La sube después de registrar su publicación o su comentario (Storage solo acepta los ya registrados); si falla, deshacer
    async subirVozComunidad(audio, deshacer) {
      try { await b.storage.subir(audio.ruta, audio.blob, audio.mime, { bucket: 'comunidad' }); } catch (e) {
        await Promise.resolve(deshacer?.()).catch(() => {});
        throw e;
      }
    },
    // Al publicar: la frase de las fotos, un vídeo del canal (el coach, en un aviso) o la nota de voz de una pregunta al coach.
    // Devuelve { con113, audio, campos, falta } (campos: lo que lleva la fila de la publicación; falta: traduce el error de la base)
    async prepararPublicacion({ alt = null, video = null, voz = null, coach = false, tema = null, conFotos = false } = {}) {
      if (voz && (coach || tema !== 'pregunta')) throw new Error('La nota de voz va en las preguntas al coach.');
      if (video && (!coach || !videoValido(video))) throw new Error('Ese vídeo no se puede compartir.');
      const a = String(alt || '').trim();
      if (a.length > MAX_ALT_FOTO) throw new Error(`La frase de la foto, hasta ${MAX_ALT_FOTO} letras.`);
      const audio = voz ? await f.rutaVozComunidad(voz) : null;
      const con113 = (!!video || !!audio || (!!a && conFotos)) && (await api.comunidad113()) === true;
      if ((video || audio) && !con113) throw new Error(`Esto: ${AVISO_113.toLowerCase()}.`);
      const campos = {
        ...(con113 && a && conFotos ? { foto_alt: a } : {}), ...(con113 && video ? { video_id: video.id, video_titulo: String(video.titulo).trim() } : {}),
        ...(audio ? { audio_ruta: audio.ruta, audio_seg: audio.seg } : {}),
      };
      return { con113, audio, campos, falta: falta113 };
    },
  };
  return f;
}
