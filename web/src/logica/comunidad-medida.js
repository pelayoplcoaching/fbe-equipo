// La comunidad a tu medida (migración 113; la primera tanda de 20 mejoras de funcionalidad, aprobada por Pelayo el 30/11/2026).
// Aparte de logica/comunidad.js, que la app lee al abrir: esto solo lo usan la pantalla Equipo y lo que va con ella
// (ui/ComunidadMedida.jsx, ui/Comunidad.jsx y datos/api-medida.js), así no viaja en el arranque.
// La frase que describe las fotos (para los lectores de pantalla), las normas propias del equipo, editar durante 15 minutos, fijar
// hasta 3 en el perfil y las notas de voz de hasta un minuto (como la migración 113)
export const MAX_ALT_FOTO = 300;
export const MAX_NORMAS_EQUIPO = 3000;
export const MINUTOS_EDITAR = 15;
export const MAX_FIJADAS_PERFIL = 3;
export const MAX_VOZ_COMUNIDAD = 60;
// (lo que admite el bucket «comunidad»: 600 KB; un minuto grabado en el móvil ocupa bastante menos)
export const MAX_BYTES_VOZ_COMUNIDAD = 614400;
export const TIPOS_EDITABLES = ['post', 'aviso', 'entreno', 'logro', 'momento'];
export const TIPOS_FIJABLES = ['post', 'entreno', 'logro', 'aniversario'];
// ¿Puedo editar esta publicación? (mía, de un tipo que se edita, ya publicada y en sus 15 minutos)
export function puedeEditar(post, ahora = Date.now()) {
  if (!post?.mio || !TIPOS_EDITABLES.includes(post.tipo) || post.oculta) return false;
  const desde = Math.max(Date.parse(post.creado_en) || 0, Date.parse(post.publicar_en || '') || 0);
  return desde <= ahora + 20000 && ahora - desde < MINUTOS_EDITAR * 60000;
}
// Los minutos que quedan para poder editarla (para «Editar · quedan 12 min»), o 0
export function minutosParaEditar(post, ahora = Date.now()) {
  if (!puedeEditar(post, ahora)) return 0;
  const desde = Math.max(Date.parse(post.creado_en) || 0, Date.parse(post.publicar_en || '') || 0);
  return Math.max(1, Math.ceil((MINUTOS_EDITAR * 60000 - (ahora - desde)) / 60000));
}
export const puedeFijarEnPerfil = (post) => !!post?.mio && TIPOS_FIJABLES.includes(post.tipo) && !post.oculta;
// Pausar la comunidad: una semana o un mes
export const PAUSAS = [[7, 'Una semana'], [30, 'Un mes']];
export const enPausa = (miembro, ahora = Date.now()) => (miembro?.pausa_hasta && Date.parse(miembro.pausa_hasta) > ahora ? miembro.pausa_hasta : null);
// Los avisos de la comunidad a tu medida
export const MODOS_AVISOS = [
  ['todo', 'Todo', 'Comentarios y reacciones en lo tuyo, menciones, respuestas y lo que sigues.'],
  ['menciones', 'Solo menciones y respuestas', 'Cuando te mencionan o responden a tu comentario, y los avisos de tu coach.'],
  ['nada', 'Nada', 'Ningún aviso del equipo. Lo verás todo al abrir Equipo.'],
];
// (114: y el resumen diario, si la base lo tiene)
export const modoAvisos = (miembro) => (MODOS_AVISOS.some(([k]) => k === miembro?.avisos) || miembro?.avisos === 'resumen' ? miembro.avisos : 'todo');
// Lo que sale en un comentario o una pregunta solo de voz (lo pone la base, para que todo lo demás siga teniendo texto)
export const TEXTOS_VOZ = ['Nota de voz', 'Pregunta en una nota de voz'];
export const soloVoz = (x) => !!x?.audio_ruta && TEXTOS_VOZ.includes(String(x.texto || '').trim());
// La ruta de una nota de voz en el bucket «comunidad»: <carpeta>/<aleatorio>.<extensión del tipo>
export function extensionVoz(mime = '') {
  const m = String(mime).toLowerCase();
  if (m.includes('webm')) return 'webm';
  if (m.includes('ogg')) return 'ogg';
  if (m.includes('mpeg')) return 'mp3';
  if (m.includes('aac')) return 'aac';
  return 'm4a';
}
// Un vídeo de YouTube en un aviso: su identificador (11 letras) y su título
export const videoValido = (v) => !!v && /^[A-Za-z0-9_-]{11}$/.test(String(v.id || '')) && String(v.titulo || '').trim().length >= 1 && String(v.titulo || '').trim().length <= 200;
// La participación (el panel del coach, solo con números): cómo se llama cada grupo
export const GRUPOS_PARTICIPACION = [['publican', 'Publican o comentan'], ['miran', 'Solo miran'], ['ausentes', 'Llevan dos semanas o más sin entrar']];
// «Lo han visto 5 de 8»
export const textoVistos = (v) => (v && v.de > 0 ? `Lo han visto ${v.vistos} de ${v.de}` : null);
// ¿Le faltan por aceptar las normas propias del equipo? (las vigentes son de después de las que aceptó). Las fechas se comparan
// como fechas: la base y la demo no las escriben igual
export function faltanNormasEquipo(miembro, comunidad) {
  const vigentes = Date.parse(comunidad?.normas_equipo_en || '');
  if (!miembro || !Number.isFinite(vigentes)) return false;
  const leidas = Date.parse(miembro.normas_equipo_leidas_en || '');
  return !(Number.isFinite(leidas) && leidas >= vigentes);
}
