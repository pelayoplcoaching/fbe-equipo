// (141) Un vídeo de técnica, en el muro del equipo: lo justo para la corrección del vídeo (ui/tecnica/CompartirEquipo.jsx), que
// va en otro trozo que Equipo. Sin dependencias, para no mezclar los dos trozos. El resto de la comunidad, en api-comunidad1219.js.
export function videoEquipo(b) {
  return {
    // Cómo está un vídeo: { post: id de su publicación o null, propuesta: 'pendiente' | 'aceptada' | 'rechazada' | null }
    async videoCompartido(archivoId) {
      const [posts, props] = await Promise.all([
        b.select('comunidad_posts', { eq: { video_archivo_id: archivoId }, cols: 'id', limit: 1 }).catch(() => []),
        b.select('comunidad_video_propuestas', { eq: { archivo_id: archivoId }, cols: 'archivo_id,estado', limit: 1 }).catch(() => []),
      ]);
      return { post: posts[0]?.id || null, propuesta: props[0]?.estado || null };
    },
    async compartirVideo(archivoId, texto = '') { return b.rpc('comunidad_compartir_video', { p_archivo: archivoId, p_texto: String(texto || '').trim() || null }); },
    async proponerVideo(archivoId) { return b.rpc('comunidad_video_proponer', { p_archivo: archivoId }); },
    async responderVideo(archivoId, si, texto = '') { return b.rpc('comunidad_video_responder', { p_archivo: archivoId, p_si: !!si, p_texto: String(texto || '').trim() || null }); },
  };
}
