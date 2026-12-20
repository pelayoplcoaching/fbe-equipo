// (1.0.5, puntos 5, 12 y 13; migración 134) La pregunta del mes, el grupo de salida y la racha compartida: lo que se pide
// a la base. Fuera del arranque: lo importan solo sus pantallas. b: el backend. Sin la 134: null (o [], o false), y la
// pantalla no enseña lo que no puede hacer.
const falta = (e) => /esencial_votos|esencial_preguntas_votacion|esencial_votar|esencial_mi_grupo|esencial_reto_inicio|esencial_orla|mis_rachas|racha_|rachas|en_votacion|respuesta_video/.test(`${e?.message || ''}`)
  && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883|42703|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);
const o = (vacio) => (e) => { if (falta(e)) return vacio; throw e; };

// ---------- La pregunta del mes ----------
// Las de este mes que Pelayo ha publicado para votar: [{ id, pregunta, votos, mia, propia }] | null (sin la 134, o si no
// va por su cuenta)
export const preguntasVotacion = (b) => b.rpc('esencial_preguntas_votacion', {}).then((x) => (Array.isArray(x) ? x : null)).catch(o(null));
// Votarla (si) o quitar su voto → cuántos votos lleva
export const votar = (b, id, si = true) => b.rpc('esencial_votar', { p_pregunta: id, p_si: !!si });

// (el panel del coach) Las preguntas de este mes y del anterior, con el nombre de quien preguntó y sus votos
export async function preguntasMes(b, { desde }) {
  try {
    const filas = await b.select('esencial_notas', { eq: { tipo: 'pregunta_directo' }, gte: { creada_en: `${desde}T00:00:00+02:00` }, order: [['creada_en', 'desc']] });
    if (!filas.length) return [];
    const ids = filas.map((f) => f.id);
    const [at, votos] = await Promise.all([
      b.select('atletas', { in: { id: [...new Set(filas.map((f) => f.atleta_id))] }, cols: 'id,nombre' }),
      b.select('esencial_votos', { in: { pregunta_id: ids }, cols: 'pregunta_id' }),
    ]);
    const nombre = Object.fromEntries(at.map((a) => [a.id, a.nombre]));
    const cuenta = {};
    for (const v of votos) cuenta[v.pregunta_id] = (cuenta[v.pregunta_id] || 0) + 1;
    return filas.map((f) => ({ ...f, nombre: nombre[f.atleta_id] || '', votos: cuenta[f.id] || 0 }));
  } catch (e) { if (falta(e)) return null; throw e; }
}
// (el coach) Publicarla para votar, con la pregunta escrita por él (sin datos personales); o quitarla de la votación
export const publicarParaVotar = (b, id, pregunta) => b.update('esencial_notas', { en_votacion: true, pregunta_publica: String(pregunta || '').trim() || null }, { eq: { id } });
export const quitarDeVotacion = (b, id) => b.update('esencial_notas', { en_votacion: false }, { eq: { id } });
// (el coach) Contestarla: queda en «Respuestas» para todos, con su vídeo si lo pone
export function contestarPreguntaMes(b, id, { respuesta, pregunta, video = null }) {
  const r = String(respuesta || '').trim(), p = String(pregunta || '').trim(), v = String(video || '').trim();
  return b.update('esencial_notas', { respuesta: r || null, respondida_en: r ? new Date().toISOString() : null, pregunta_publica: p || null,
    publica: !!(r && p), respuesta_video: r && v ? v : null }, { eq: { id } });
}

// ---------- El grupo de salida ----------
// { lunes, semana, personas, entrenado, autores } | null
export const miGrupo = (b) => b.rpc('esencial_mi_grupo', {}).catch(o(null));
// (146) «Tus cuatro primeras semanas»: { lunes, semana, mias: ['si'|'no'|'pausa'|null × 4], personas, al_dia } | null (de la semana 1 a la 5)
export const retoInicio = (b) => b.rpc('esencial_reto_inicio', {}).catch(o(null));
// (146) La orla del grupo: { lunes, empezasteis, llegasteis, sesiones, semanas, con_nombre, nombres } | null (de la semana 13 a la 20)
export const orla = (b) => b.rpc('esencial_orla', {}).catch(o(null));
export const orlaNombre = (b, si) => b.rpc('esencial_orla_nombre', { p_si: !!si });

// ---------- La racha compartida ----------
// [{ id, codigo, semanas, miembros: [{ id, nombre, yo, cumplida, toque, silencio }] }] | null (sin la 134)
export const misRachas = (b) => b.rpc('mis_rachas', {}).then((x) => x || []).catch(o(null));
export const crearRacha = (b) => b.rpc('racha_crear', {});
// → 'ok' | 'ya' | 'llena' | 'no' | 'tope'
export const unirseRacha = (b, codigo) => b.rpc('racha_unirse', { p_codigo: codigo });
export const salirRacha = (b, id) => b.rpc('racha_salir', { p_racha: id });
export const silencioRacha = (b, id, si) => b.rpc('racha_silencio', { p_racha: id, p_si: !!si });
// → 'ok' | 'ya' | 'cumplida' | 'silencio' | 'no'
export const toqueRacha = (b, id, para) => b.rpc('racha_toque', { p_racha: id, p_para: para });
