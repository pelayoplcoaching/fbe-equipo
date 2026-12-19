// (141) Un vídeo de técnica, en el muro del equipo: lo justo para la corrección del vídeo (ui/tecnica/CompartirEquipo.jsx), que
// va en otro trozo que Equipo. Sin dependencias, para no mezclar los dos trozos. El resto de la comunidad, en api-comunidad1219.js.
let sonda = null;
export function videoEquipo(b) {
  return {
    // ¿Tiene la base la 141? (true | false; null si no se ha podido saber: se vuelve a preguntar)
    async con141Video() {
      if (!sonda) {
        const pr = b.rpc('comunidad_141', {}).then((x) => x === true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m) ? false : null;
        });
        sonda = pr;
        pr.then((x) => { if (x == null && sonda === pr) sonda = null; });
      }
      return sonda;
    },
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
