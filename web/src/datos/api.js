// Funciones de la app sobre cualquier backend (Supabase o demo). Toda la lógica vive aquí, una sola vez.
import { hoyISO, lunesDe, sumarDias, aISO, rangoSemana, diasEntre, fechaMadrid, instanteMadrid } from '../logica/fechas.js';
import { semanasCompletas, resumenPautas } from '../logica/diseno.js';
import { tonelajePorDia } from '../logica/destacados.js';
import { resumenAtleta, semanaActual, e1rmPorSemana, seriesPorGrupo, resumenEjercicio, seriesACsv, mejoresMarcas, vitrina, racha, mapaCalor, cargaSemanal, cambioCarga, eventosRecord, resumenSemanal, num, tendenciaPeso, ritmoPeso, limpiarDetalle, agregadosDetalle, e1rm } from '../logica/calculos.js';
import { rachaMaxima, calcularLogros } from '../logica/logros.js';
import { informeBloque, cumplimiento } from '../logica/informe.js';
import { resumenAnterior, diasConRecord } from '../logica/progreso-visual-2.js';
import { progresoObjetivo, progresoPeso, mejorReciente } from '../logica/objetivos.js';
import { limpiarPropuesta, objetivoDePropuesta, tipoDeObjetivo } from '../logica/objetivos-atleta.js';
import { limpiarSuplemento, horaValida } from '../logica/suplementos.js';
import { limpiarPausa, semanaEnPausa, pausaVigente } from '../logica/pausas.js';
import { limpiarPersonal, MOMENTO_VALIDO, LIMITES, urlMusica } from '../logica/personal.js';
import { claveValida } from '../logica/musica.js';
import { ID_APUNTE, ENLACE_NOVEDAD } from '../logica/apuntes.js';
import { ID_ENVIO } from '../logica/travesia.js';
import { URL_ATAJO, limpiarTelefono } from '../logica/integraciones.js';
import { resumenHabito, cumplimientoHabitos } from '../logica/habitos.js';
import { progresarPauta, opcionesDe } from '../logica/progresion.js';
import { resumenCobros, cobradoEnMes, sumarMeses } from '../logica/cobros.js';
import { planVigente, planSiguiente, objetivoDelDia, semanaNutricion, gastoAdaptativo, gastoPorSemanas, ajusteNutricion, avisosNutricion } from '../logica/nutricion.js';
import { conDefecto, preferenciasValidas } from '../logica/notificaciones.js';
import { chispaPeso, chispaSesiones } from '../logica/visual.js';
import { limpiarCuestionario, avisoCuestionario, SIN_SALUD } from '../logica/cuestionario.js';
import { APARTADOS_CHECKIN, preguntasDe, respuestasDe } from '../logica/preguntas.js';
import { dibujoValido } from '../logica/dibujo.js';
import { tuDia } from '../logica/dia.js';
import { cardioHechoValido, cardioValido, cardioPorSemana, textoCardioHecho, NOMBRE_MODALIDAD, CLAVES_HECHO_013, solo013 } from '../logica/cardio.js';
import { limpiarPerfil as limpiarPerfilCarrera, limpiarEvento as limpiarEventoCarrera, limpiarSemana as limpiarSemanaCarrera, limpiarRevision as limpiarRevisionCarrera, sesionDesdePlan, leerTiempo } from '../logica/carrera.js';
import { pendiente as cuestionarioPendiente } from '../logica/cuestionario.js';
import { revisarVariante, varianteSinMaterial } from '../logica/variantes.js';
import { limpiarReceta, recetarioPorToma, tomasDe, ordenarTomas, entradaMenu, copiarMenu, cambiarRaciones } from '../logica/comidas.js';
import { fotoValida, MAX_FOTO, MAX_MINI, TEXTO_FOTO, TEXTO_FUERA } from '../logica/platos.js';
import { VERSION_NORMAS } from './normas-comunidad.js';
import { limpiarTarea, limpiarRespuesta } from '../logica/tareas.js';
import { compararCheckins } from '../logica/comparar.js';
import { vistaBloque } from '../logica/bloque.js';
import { resumenMes, sumarMes, mesAnterior } from '../logica/mes.js';
import { panelNegocio } from '../logica/negocio.js';
import { normal as normalTexto } from '../logica/busqueda.js';
import { palabrasMovimiento } from '../logica/variantes.js';
import { esTemporal } from './cola.js';
import { leerNotaEjercicio, escribirNotaEjercicio, notasPorEjercicio, porProgramar as quienFalta } from '../logica/editor-notas.js';
import { leerPendiente, pendientesPorAtleta } from '../logica/radar/pendientes.js';
import { medir } from '../rendimiento.js';
import { copia as copiaDelMovil } from './copia.js';
import { CLAVES_COPIA, sesionesAPreparar, sesionConCola, menuConCola, registrosHabitoConCola, pesosConCola } from '../logica/sin-red.js';
import { textoVisible } from '../logica/texto.js';
import { emojiValido } from '../logica/emojis.js';
import { VERSION_LEGAL, VERSION_LEGAL_SIN_135, VERSION_LEGAL_SIN_128, VERSION_LEGAL_SIN_120, VERSION_LEGAL_SIN_119, VERSION_LEGAL_SIN_117, VERSION_LEGAL_SIN_115, VERSION_LEGAL_SIN_114, VERSION_LEGAL_SIN_113, VERSION_LEGAL_SIN_109, VERSION_LEGAL_SIN_108, VERSION_LEGAL_SIN_107, VERSION_LEGAL_SIN_105, VERSION_LEGAL_SIN_094, VERSION_LEGAL_SIN_093, VERSION_LEGAL_SIN_091, VERSION_LEGAL_SIN_089, VERSION_LEGAL_SIN_080, VERSION_LEGAL_SIN_079, VERSION_LEGAL_SIN_078, VERSION_LEGAL_SIN_077, VERSION_LEGAL_SIN_076, VERSION_LEGAL_SIN_043, VERSION_LEGAL_SIN_044, VERSION_LEGAL_SIN_045, VERSION_LEGAL_SIN_050, VERSION_LEGAL_SIN_MUSICA, VERSION_LEGAL_SIN_051, VERSION_LEGAL_SIN_053, VERSION_LEGAL_SIN_054, VERSION_LEGAL_SIN_055, VERSION_LEGAL_SIN_056, VERSION_LEGAL_SIN_058, VERSION_LEGAL_SIN_059, VERSION_LEGAL_SIN_060, VERSION_LEGAL_SIN_061, VERSION_LEGAL_SIN_062, VERSION_LEGAL_SIN_063, VERSION_LEGAL_SIN_065, VERSION_LEGAL_SIN_066, VERSION_LEGAL_SIN_070, VERSION_LEGAL_SIN_072, VERSION_LEGAL_SIN_073 } from '../legal-version.js';
import { limpiarMomento, pegatinaValida, hitosDe, momentoVigente, ordenarMomentos } from '../logica/celebracion.js';
import { diasInvitacion } from '../logica/esencial.js';
import { formatoVersion, versionMayor, clavePrivacidadLocal, compararVersiones, versionSinRevision } from '../logica/privacidad.js';
import { limpiarEncuesta as limpiarEncuestaChat } from '../logica/encuestas.js';
import { tipoAudio, MAX_VOZ_BYTES, duracionGuardada, ondaValida, limiteVoz, LIMITE_VOZ_SIN_081 } from '../logica/notasVoz.js';
import { limpiarNombre, recordsDeEquipo, MAX_POST, MAX_COMENTARIO, MAX_MOTIVO, MAX_MENCIONES, RETO_MAX, limpiarEncuesta, resultadosEncuesta, retoConseguido, nuevosParaBienvenida, retoMaximo, insigniasDe, MAX_FOTOS, fotosDe, busquedaValida,
  eventoValido, programadoValido, MAX_PLANTILLAS, MAX_MOTIVO_DESTACADO, palabrasDeTexto, MAX_PALABRAS } from '../logica/comunidad.js';
import { compartieronHoy } from '../logica/tablero.js';
import { semanasObjetivo, paraRacha, semanaEnCurso, diasSemanaValido, semanaDelMicrociclo, esCarrera, carrerasDeLaSemana } from '../logica/semana-natural.js';
import { resumenCorredor } from '../logica/carrera-avisos.js';
import { limpiarManana } from '../logica/carrera-salud.js';
import { REACCIONES_CHAT, siguienteReaccion, medioDe } from '../logica/mensajes.js';
import { paraGuardarPropio, imagenValida, CLAVES_HUECO } from '../logica/a-medida.js';
import { planDifusion, planReenvio, nombreSeguroPdf, PDF_MAX_MB, hastaFijado, fijadoVigente, hastaSilencio, silenciado } from '../logica/chat.js';
import { textoSerieVideo, serieValida, puntuacionValida, checklistValido, limpiarChecklist, tempoValido, plantillaValida, limpiarPlantilla, estadoVideo, tecnicaPorEjercicio } from '../logica/tecnica.js';
import { limpiarTextoRecordatorio, textoRecordatorioValido, recordatorioValido, sugerenciasRecordatorio, frasesPara, fraseValida, limpiarTextoFrase, frasesSugeridas, limpiarAutoevaluacion, autoevaluacionValida, mejorVideo, estadisticasRevision as estadisticasCola } from '../logica/correccion.js';
import { repsManualValidas } from '../logica/repeticiones.js';
import { tipoBase, tipoRespuestaValido, duracionRespuesta, MAX_BYTES_RESPUESTA, MAX_SEG_RESPUESTA } from '../logica/composicion.js';
import { dosAngulosValido, limitarDesfase, fpsGuardado } from '../logica/angulos.js';
import { umbralValido } from '../logica/cargaVelocidad.js';
import { informeMes, mesValido, textoTarjetaInforme, leerTarjetaInforme, textoMes } from '../logica/informeTecnica.js';
import { limpiarResumen, esResumenSesion, ordenEnSesion } from '../logica/sesionVideos.js';
import { AMPLIAR, ambitoDe, derivar, cubre, esCompleta, idsDe } from './lecturas.js';
import { TABLAS_COPIA, TABLAS_OPCIONALES } from './copia-tablas.js';
import { migracionesQueFaltan } from './migracion.js';
import { esApp } from '../ui/nativo.js';

export const VERSION_CONSENTIMIENTO = '2026-10';
// El texto que se acepta al entrar en la comunidad: como public.comunidad_version() (027; cambió en la 029, v0.47:
// racha, perfil del equipo, votos, ánimos y menciones). Si cambia, cada uno vuelve a aceptarlo.
export const VERSION_COMUNIDAD = 'comunidad-2026-11-b';
export { VERSION_NORMAS };

const porId = (filas) => Object.fromEntries(filas.map((f) => [f.id, f]));
const agrupar = (filas, col) => filas.reduce((m, f) => ((m[f[col]] ||= []).push(f), m), {});
// v0.56 (034): las notas de voz van en su propio bucket de Storage («voz»: 3 MB y solo audio); lo demás, en «archivos».
// Por su tipo si se sabe; si no, por su ruta (la de una nota de voz es siempre <atleta>/audio-…, lo pide la base)
export const cuboDe = (ruta, tipo = null) => (tipo ? (tipo === 'audio' ? 'voz' : 'archivos') : /^[^/]+\/audio-[^/]+$/.test(String(ruta || '')) ? 'voz' : 'archivos');
const porCampo = (filas, col) => Object.fromEntries(filas.map((f) => [f[col], f]));
const unicos = (xs) => [...new Set(xs.filter((x) => x != null))];
// (v0.207) fn sobre cada elemento, como mucho n a la vez (para lo que se pide atleta por atleta: ni uno detrás de
// otro, que con muchos tardaba segundos, ni todos de golpe)
export async function deNEnN(xs, n, fn) {
  const lista = [...(xs || [])];
  const out = new Array(lista.length);
  let i = 0;
  const obrero = async () => { while (i < lista.length) { const k = i++; out[k] = await fn(lista[k], k); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, lista.length)) }, obrero));
  return out;
}
// Las menciones de una publicación o un comentario, con el nombre de quien se ve (las de quien ya no está, fuera)
const mencionadosDe = (ids, personas) => (ids || []).filter((id) => personas[id]).map((id) => ({ perfil_id: id, nombre: personas[id].nombre }));
// Servicio y nivel (v0.22) sin la migración 018 en la base: un aviso que diga qué falta, no el error técnico
const falta020 = (e) => {
  const m = e?.message || '';
  if (/\b(pagos|cobros_atletas)\b/.test(m) && /schema cache|does not exist|no existe/i.test(m)) {
    throw new Error(`Para el control de cobros falta ejecutar la migración 020 en Supabase (supabase/migraciones/020_cobros.sql). Detalle: ${m}`);
  }
  if (/\b(pagos|cobros_atletas)\b/.test(m) && /permission denied|permiso denegado/i.test(m)) {
    throw new Error(`La base no deja leer los cobros (permisos de la migración 020). Detalle: ${m}`);
  }
  throw e;
};
// Comidas (v0.26) sin la migración 022 en la base
const TABLAS_022 = /\b(recetas|recetas_atleta|comidas_atleta|menu_comidas|entrenamiento)\b/;
const falta022 = (e) => {
  const m = e?.message || '';
  if (TABLAS_022.test(m) && /schema cache|does not exist|no existe|column|columna/i.test(m)) {
    throw new Error(`Para las recetas, el menú y el servicio «solo nutrición» falta ejecutar la migración 022 en Supabase (supabase/migraciones/022_comidas.sql). Detalle: ${m}`);
  }
  throw e;
};
// Días sin una comida (v0.27) sin la migración 023
const falta023 = (e) => {
  const m = e?.message || '';
  if (/\b(menu_dias|opcional|variante)\b/.test(m) && /schema cache|does not exist|no existe|column|columna/i.test(m)) {
    throw new Error(`Para los días sin una comida («hoy sin merienda») falta ejecutar la migración 023 en Supabase (supabase/migraciones/023_dia_sin_toma.sql). Detalle: ${m}`);
  }
  throw e;
};
const falta024 = (e) => {
  const m = e?.message || '';
  if (/series_detalle/.test(m) && /schema cache|does not exist|no existe|column|columna/i.test(m)) {
    throw new Error(`Para pautar serie a serie falta ejecutar la migración 024 en Supabase (supabase/migraciones/024_series_detalle.sql). Detalle: ${m}`);
  }
  throw e;
};
const falta026 = (e) => {
  const m = e?.message || '';
  if (/peso_frecuencia/.test(m) && /schema cache|does not exist|no existe|column|columna/i.test(m)) {
    throw new Error(`Para pedir el peso una vez a la semana falta ejecutar la migración 026 en Supabase (supabase/migraciones/026_peso_semanal.sql). Detalle: ${m}`);
  }
  throw e;
};
// Días de entreno por semana (v0.53) sin la migración 031 en la base
const falta031 = (e) => {
  const m = e?.message || '';
  if (/dias_semana/.test(m) && /schema cache|does not exist|no existe|column|columna/i.test(m)) {
    throw new Error(`Para los días de entreno por semana falta ejecutar la migración 031 en Supabase (supabase/migraciones/031_dias_semana.sql). Detalle: ${m}`);
  }
  throw e;
};
// (pulido 3) Sin la migración 048 (las listas ligeras), la app lo pide como antes: no es un error
// (pulido 4, migración 049) ¿El error es que la base aún no tiene las funciones del rendimiento?
// (050) sin la migración de la personalización, no hay nada de eso (y no se rompe nada)
// (personalización 3) sin la 069: la agenda y el manual no están
const falta069 = (e) => /agenda_(lista|guardar|borrar|responder)|personal_manual_guardar|PGRST202|42883|could not find|schema cache/i.test(`${e?.message || ''} ${e?.code || ''}`);
const avisarAgenda = () => { try { globalThis.dispatchEvent?.(new Event('fbe-agenda')); } catch { /* */ } };
// (071) las cuatro frases del coach que necesitan la 071
const FRASES_071 = ['saludo', 'mitad_sesion', 'a_por_record', 'ultimo_ejercicio'];
// (072) la música 3: sin ella, lo nuevo no sale (las lecturas devuelven vacío; lo que guarda avisa)
const AVISO_072 = 'Esto aún no está disponible: hay que poner al día la base (migración «música 3», supabase/migraciones/072_musica_3.sql)';
const falta072 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
  return /personal_musica_guardar|musica_(abierta_lista|de_sesiones|mas_abierta|copiar|biblioteca|coach_uso|reto_guardar)|comunidad_(cancion_guardar|canciones|reto_musical|reto_cancion|reto_votar|listas_companeros|companero_lista)|PGRST202|42883/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST202|42883/i.test(m);
};
// (073) el perfil 4: lo que evita, su material, el rincón de ánimo y la foto de portada
// (078) sin la migración de las pausas, la app no las ofrece
// (080) «A su medida»: sin la migración, la app no lo ofrece
const AVISO_080 = 'Esto aún no está disponible: hay que poner al día la base (migración 080, supabase/migraciones/080_a_medida.sql)';
const falta080 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''} ${e?.codigo || ''}`;
  return /atletas_imagenes|a_medida_imagen_(poner|quitar)|'propio' column|column[^.]*\bpropio\b|PGRST202|PGRST204|PGRST205|42883|42703|42P01/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|column|columna|PGRST20[245]|42883|42703|42P01/i.test(m);
};
// (079) sin la migración de la foto del plato y comer fuera, la app no las ofrece
const AVISO_079 = 'Esto aún no está disponible: hay que poner al día la base (migración 079, supabase/migraciones/079_platos.sql)';
const falta079 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''} ${e?.codigo || ''}`;
  return /menu_fotos|plato_foto_(guardar|quitar)|platos_limpiar|'fuera' column|column[^.]*\bfuera\b|con_foto|PGRST202|PGRST204|PGRST205|42883|42703|42P01/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|column|columna|PGRST20[245]|42883|42703|42P01/i.test(m);
};
const AVISO_078 = 'Esto aún no está disponible: hay que poner al día la base (migración 078, supabase/migraciones/078_pausas.sql)';
const falta078 = (e) => /pausas/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST205|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);
// (077) sin la migración de los suplementos, la app no los ofrece
const AVISO_077 = 'Esto aún no está disponible: hay que poner al día la base (migración 077, supabase/migraciones/077_suplementos.sql)';
const falta077 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
  return /suplementos_de|suplemento_(guardar|quitar|aviso|tomar)|PGRST202|42883/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST202|42883/i.test(m);
};
// (076) sin la migración de los objetivos del atleta, la app no ofrece el cuestionario ni las propuestas
const AVISO_076 = 'Esto aún no está disponible: hay que poner al día la base (migración 076, supabase/migraciones/076_objetivos_atleta.sql)';
const falta076 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
  return /objetivos_propuestas_(mias|pendientes)|objetivos_proponer|objetivo_propuesta_(retirar|resolver)|PGRST202|42883/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|PGRST202|42883/i.test(m);
};
const AVISO_073 = 'Esto aún no está disponible: hay que poner al día la base (migración «perfil 4», supabase/migraciones/073_perfil_4.sql)';
const falta073 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
  return /personal_perfil4_guardar|animo_(mios|fijar)|portada_(de|poner|quitar)|portadas|PGRST202|42883/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible|could not find|bucket not found|PGRST202|42883/i.test(m);
};
const AVISO_071 = 'Para grabar esta frase falta ejecutar la migración 071 en Supabase (supabase/migraciones/071_voces_coach_2.sql).';
const AVISO_070 = 'Esto aún no está disponible: hay que poner al día la base (migración 070, supabase/migraciones/070_personal_voz.sql)';
const AVISO_069 = 'Esto aún no está disponible: tu coach tiene que poner al día la base (migración 069, supabase/migraciones/069_personal_vida.sql)';
const falta050 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /personal_(mio|guardar|atletas|musica_abierta)|mensajes?_coach|musica_(coach|para)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible/i.test(m);
};
// (051) sin la migración de las integraciones, la app no ofrece nada de eso
const falta051 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /integraciones_mias|integracion_(crear|quitar)|calendario_opciones|salud_diaria_de|atajos?_(lista|guardar)|contactos|contacto_guardar|contacto_mio|copia_privada/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible/i.test(m);
};
const AVISO_051 = 'Esto aún no está disponible: falta poner al día la base (migración 051)';
// (053) sin la migración social, la app no ofrece nada de eso: el error de la base se traduce; cualquier otro, tal cual
export const AVISO_053 = 'Esto aún no está disponible: falta poner al día la base (migración 053)';
// (113) Las columnas nuevas de una publicación
export const COLS_POST_113 = ',editado_en,foto_alt,video_id,video_titulo,audio_ruta,audio_seg,fijada_perfil_en';
// (113) Lo de los botones nuevos de Equipo va aparte (datos/api-medida.js, lo usa la pantalla con medida(api, backend)): aquí solo se
// pide al publicar o comentar con una nota de voz, la frase de las fotos o un vídeo del canal
const medida113 = async (api, b) => (await import('./api-medida.js')).medida(api, b);
// (114) la segunda tanda: lo de sus botones va en datos/api-comunidad114.js (aquí solo se pide con la pantalla Equipo abierta, que ya
// lo trae: lo destacado y las cuentas de las encuestas anónimas del muro, las reacciones de los comentarios y comentar con una foto)
export const COLS_POST_114 = ',comentario_fijado,destacada_hasta,receta_id';
const c114 = async (api, b) => (await import('./api-comunidad114.js')).comunidad114(api, b);
const falta053 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  if (/comunidad_(social_ajustes|cumples|duelo[a-z_]*|intencion[a-z_]*|apadrinar|padrino[a-z_]*|votar_companero|companero_semana|huella|sin_entrenar)|cita_post_id|creado_por|cumple_equipo|ver_ausencia/.test(m)
    && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|no disponible|PGRST20/i.test(m)) {
    throw new Error(`${AVISO_053} (supabase/migraciones/053_social.sql).`);
  }
  throw e;
};
// (058) sin la migración del modo reloj, la app no lo ofrece
const falta058 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /reloj_(mio|crear|unidad|quitar)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible/i.test(m);
};
const AVISO_058 = 'Esto aún no está disponible: falta poner al día la base (migración 058)';
const falta049 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /rendimiento_(apuntar|resumen|borrar)/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible/i.test(m);
};
const falta048 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`;
  return /conversaciones_resumen|ultimas_series|biblioteca_huella|historial_huella/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|no disponible/i.test(m);
};
// La comunidad (v0.43) sin la migración 027
const falta027 = (e) => {
  const m = e?.message || '';
  if (/comunidad_/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n/i.test(m)) {
    throw new Error(`Para la comunidad del equipo falta ejecutar la migración 027 en Supabase (supabase/migraciones/027_comunidad.sql). Detalle: ${m}`);
  }
  throw e;
};
// Las mejoras de la comunidad (v0.47) sin la migración 029
const falta029 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|menciones|encuesta|reto_id|modo/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna/i.test(m)) {
    throw new Error(`Para esta versión de la comunidad del equipo falta ejecutar la migración 029 en Supabase (supabase/migraciones/029_comunidad_mejoras.sql). Detalle: ${m}`);
  }
  throw e;
};
// La primera tanda de mejoras de la comunidad (v0.69) sin la migración 041
export const AVISO_041 = 'Disponible tras la migración 041';
const falta041 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|responde_a|ver_entrenando/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|PGRST20/i.test(m)) {
    throw new Error(`${AVISO_041} en Supabase (supabase/migraciones/041_comunidad_animo.sql).`);
  }
  throw e;
};
// La segunda tanda de mejoras de la comunidad (v0.70) sin la migración 042
export const AVISO_042 = 'Disponible tras la migración 042';
const falta042 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|medida|equipos|cardio_en_retos/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|PGRST20/i.test(m)) {
    throw new Error(`${AVISO_042} en Supabase (supabase/migraciones/042_comunidad_constancia.sql).`);
  }
  throw e;
};
// La tercera tanda de mejoras de la comunidad (v0.71) sin la migración 043
export const AVISO_043 = 'Disponible tras la migración 043';
const falta043 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|tema|fotos|mejor_comentario/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|PGRST20/i.test(m)) {
    throw new Error(`${AVISO_043} en Supabase (supabase/migraciones/043_comunidad_conversacion.sql).`);
  }
  throw e;
};
// La cuarta tanda de mejoras de la comunidad (v0.72) sin la migración 044
export const AVISO_044 = 'Disponible tras la migración 044';
const falta044 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|publicar_en|retenid|silenciado_hasta/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|relation|PGRST20/i.test(m)) {
    throw new Error(`${AVISO_044} en Supabase (supabase/migraciones/044_comunidad_coach.sql).`);
  }
  throw e;
};
// La quinta tanda de mejoras de la comunidad (v0.73) sin la migración 045
export const AVISO_045 = 'Disponible tras la migración 045';
const falta045 = (e) => {
  const m = e?.message || '';
  if (/comunidad_|pegatina|momento|reaccion|reacciones_validas|posts_validos/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|relation|check constraint|PGRST20|23514/i.test(m)) {
    throw new Error(`${AVISO_045} en Supabase (supabase/migraciones/045_comunidad_momentos.sql).`);
  }
  throw e;
};
// Tareas, mensajes programados y el bloque entero (v0.48) sin la migración 030
const falta030 = (e) => {
  const m = e?.message || '';
  if (/\b(tareas|tareas_plantillas|tarea_completar|enviar_en|bloque_semanas|baja_en)\b/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|PGRST20/i.test(m)) {
    throw new Error(`Para las tareas, los mensajes programados y el bloque entero falta ejecutar la migración 030 en Supabase (supabase/migraciones/030_tareas_y_programados.sql). Detalle: ${m}`);
  }
  throw e;
};
// ¿Un mensaje o un aviso programado que aún no ha salido?
const programado = (x) => !!x?.enviar_en && Date.parse(x.enviar_en) > Date.now();
// El chat como WhatsApp (v0.54) sin la migración 032 en la base
const falta032 = (e) => {
  const m = e?.message || '';
  if (/\b(responde_a|editado_en|eliminado_en|comentario_reacciones|comentario_destacados|conversacion_estado|presencia|presencia_marcar|comentario_eliminar|chat_buscar)\b/.test(m) && /schema cache|does not exist|no existe|function|funci\u00f3n|column|columna|PGRST20/i.test(m)) {
    throw new Error(`Para responder, reaccionar, editar o eliminar mensajes falta ejecutar la migración 032 en Supabase (supabase/migraciones/032_chat_whatsapp.sql). Detalle: ${m}`);
  }
  throw e;
};
// El chat, aún más como WhatsApp (v0.55) sin la migración 033: lo de antes sigue igual; lo nuevo lo dice
const AVISO_033 = 'Para esto falta ejecutar la migración 033 en Supabase (supabase/migraciones/033_chat_mas_whatsapp.sql)';
const falta033 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  // Solo lo que de verdad falta (una tabla, una función o una columna de la 033; o el tipo «documento», que antes de la
  // 033 no deja pasar archivos_tipo_check). Un valor rechazado (un nombre de lista vacío, uno repetido…) es otra cosa.
  const falta = /\b(cliente_id|reenviado|entregado_en|marcar_entregados|conversacion_fijado|chat_silencios|listas_difusion|listas_difusion_miembros|chat_reenviar|chat_difundir|paginas|subido_por|nombre_coach)\b/.test(m)
    && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m);
  if (falta || (/\barchivos_tipo_check\b/.test(m) && /check constraint|23514/i.test(m))) {
    throw new Error(`${AVISO_033}. Detalle: ${e?.message || e}`);
  }
  throw e;
};
// v0.56 sin la migración 034: notas de voz, encuestas, «escuchado» y otras reacciones dicen qué falta
const AVISO_034 = 'Para esto falta ejecutar la migración 034 en Supabase (supabase/migraciones/034_chat_voz_y_encuestas.sql)';
const falta034 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  const falta = /\b(escuchado_en|onda|encuestas_chat|encuesta_votos|chat_encuesta|encuesta_votar|marcar_escuchado)\b/.test(m)
    && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m);
  if (falta || (/\b(archivos_tipo_check|comentario_reacciones_emoji_valido)\b/.test(m) && /check constraint|23514/i.test(m))) throw new Error(`${AVISO_034}. Detalle: ${e?.message || e}`);
  throw e;
};
// (v0.56) La versión de la política vista, en este móvil (por cuenta): solo lo que falta en la base
const almacenNavegador = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const leerPrivacidadLocal = (id) => { try { return almacenNavegador()?.getItem(clavePrivacidadLocal(id)) || null; } catch { return null; } };
const guardarPrivacidadLocal = (id, v) => { try { almacenNavegador()?.setItem(clavePrivacidadLocal(id), v); } catch { /* */ } };
// v0.57 sin la migración 035: los vídeos se ven y se envían como siempre; lo nuevo (la serie, repetir, la corrección, las
// listas de puntos clave, «Visto» y la limpieza) dice qué falta
export const AVISO_035 = 'Disponible tras la migración 035 (supabase/migraciones/035_videos_tecnica.sql)';
const falta035 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  if (/\b(serie_numero|repite_de|derivado_de|video_revisiones|video_correcciones|tecnica_plantillas|video_visto|videos_limpieza|videos_limpiar)\b/.test(m)
    && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m)) throw new Error(`${AVISO_035}. Detalle: ${e?.message || e}`);
  throw e;
};
// v0.58 sin la migración 036: el análisis automático de un vídeo funciona igual (en el móvil del coach), pero no se guarda
export const AVISO_036 = 'Disponible tras la migración 036';
const falta036 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  if (/\banalisis\b/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m)) throw new Error(`${AVISO_036} (supabase/migraciones/036_videos_analisis.sql). Detalle: ${e?.message || e}`);
  throw e;
};
// v0.59 sin la migración 037: los vídeos funcionan como en la v0.58; lo nuevo (recordatorios, frases, vídeos modelo, la
// valoración del atleta y las marcas de repetición guardadas) dice qué falta
export const AVISO_037 = 'Disponible tras la migración 037';
const falta037 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  if (/\b(recordatorios_tecnica|recordatorios_activos|frases_correccion|videos_modelo|videos_modelo_de|video_autoevaluacion|reps_manual)\b/.test(m)
    && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m)) throw new Error(`${AVISO_037} (supabase/migraciones/037_videos_tanda_a.sql). Detalle: ${e?.message || e}`);
  throw e;
};
// v0.60 sin la migración 038: lo de antes, igual; las respuestas en vídeo del hilo, los dos ángulos (enlazarlos y su
// desfase) y el ritmo de la cámara lenta dicen qué falta. Exportar y difuminar la cara (en el móvil) no la necesitan.
export const AVISO_038 = 'Disponible tras la migración 038';
const falta038 = (e) => {
  const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
  if (/\b(video_respuesta_id|angulo_de|fps_captura|dos_angulos)\b/.test(m)
    && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m)) throw new Error(`${AVISO_038} (supabase/migraciones/038_videos_tanda_b1.sql). Detalle: ${e?.message || e}`);
  throw e;
};
// (v0.61) La 039: la velocidad mínima de cada ejercicio (para el 1RM estimado por la velocidad)
export const AVISO_039 = 'Disponible tras la migración 039';
const falta039 = (e) => {
  const m = `${e?.message || ''} ${e?.code || ''}`;
  if (/umbral/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42883|42703/i.test(m)) throw new Error(`${AVISO_039} (supabase/migraciones/039_videos_tanda_b2.sql). Detalle: ${e?.message || e}`);
  throw e;
};
const sinCliente033 = (e) => /cliente_id/.test(e?.message || '') && /schema cache|does not exist|no existe|column|columna|PGRST20/i.test(e?.message || '');
const duplicado = (e) => /duplicate|23505|Ya existe un registro igual/i.test(`${e?.codigo || e?.code || ''} ${e?.message || ''}`);
// La función de entrar sin la migración 028 (sin el parámetro de las normas)
const sinNormas = (e) => /comunidad_unirme/.test(`${e?.message || ''}`) && /p_normas|schema cache|does not exist|no existe|PGRST202/i.test(`${e?.message || ''} ${e?.code || ''}`);
// (v0.133) Lo de carrera sin la migración 056
const AVISO_056 = 'Para la carrera falta ejecutar la migración 056 en Supabase (supabase/migraciones/056_carrera.sql).';
const falta056 = (e) => {
  const m = `${e?.message || ''} ${e?.code || ''}`;
  if (/carrera/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42703/i.test(m)) throw new Error(`${AVISO_056} Detalle: ${e?.message || e}`);
  throw e;
};
// (091) FBE Esencial: sin la migración, ni las columnas ni las funciones
const falta091 = (e) => /esencial_|modalidad|esencial_inicio|visto_bueno/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883|42703/i.test(`${e?.message || ''} ${e?.code || ''}`);
// (FBE Esencial, tanda 3) ¿Falta la función de la 092 (la semana siguiente de quien va por su cuenta)?
const falta096 = (e) => /esencial_cambiar_dias|esencial_dias/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883|42703/i.test(`${e?.message || ''} ${e?.code || ''}`);
const falta097 = (e) => /invitacion_estado|esencial_alta_estado/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`);
const falta094 = (e) => /esencial_alternativa/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`);
const falta093 = (e) => /esencial_(plan|ajuste)_comida/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`);
const falta098 = (e) => /esencial_cerrar_semana/.test(`${e?.message || ''}`) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`);
// (v0.225) ¿Falta la función de la 088 (la carrera de la semana desde la base)? En la demo tampoco está: lo hace la app
const falta088 = (e) => {
  const m = `${e?.message || ''} ${e?.code || ''} ${e?.codigo || ''}`;
  return /carrera_al_dia/.test(m) && /schema cache|does not exist|no existe|could not find|no disponible|PGRST20[0-9]|42883/i.test(m);
};
// (059) Lo de YouTube sin la migración 059
// (060) Lo de los descansos sin la migración 060
const AVISO_060 = 'Para esto falta ejecutar la migración 060 en Supabase (supabase/migraciones/060_descansos.sql).';
const falta060 = (e) => {
  const m = `${e?.message || ''} ${e?.code || ''}`;
  if (/novedades|travesia|apuntes_vistos|apuntar_apunte/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42703|42883/i.test(m)) throw new Error(`${AVISO_060} Detalle: ${e?.message || e}`);
  throw e;
};
const AVISO_059 = 'Para esto falta ejecutar la migración 059 en Supabase (supabase/migraciones/059_youtube.sql).';
const falta059 = (e) => {
  const m = `${e?.message || ''} ${e?.code || ''}`;
  if (/youtube|videos_vistos|destacado|directo_en|video_url|video_titulo/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42703/i.test(m)) throw new Error(`${AVISO_059} Detalle: ${e?.message || e}`);
  throw e;
};
const falta018 = (e) => {
  if (/\b(nivel|nutricion)\b/.test(e?.message || '') && /column|columna|schema cache/i.test(e?.message || '')) {
    throw new Error('Para elegir servicio y nivel falta ejecutar la migración 018 en Supabase (supabase/migraciones/018_servicio_y_nivel.sql).');
  }
  throw e;
};
// Día local (en España, no en UTC) de una marca de tiempo; una fecha sin hora se deja tal cual
const fechaDe = (iso) => {
  if (!iso) return null;
  const t = String(iso);
  if (t.length <= 10) return t;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? t.slice(0, 10) : aISO(d);
};
const nuevoUuid = () => globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); });
const aleatorio = () => (globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 10);

// Semanas que cuentan para la racha y el cumplimiento: las publicadas de bloques no cancelados; si dos bloques
// publican la misma semana (el nuevo empezó antes de acabar el viejo), manda la del bloque más reciente.
function semanasQueCuentan(semanas, bloques) {
  const bl = Object.fromEntries(bloques.map((x) => [x.id, x]));
  const reciente = (x) => [x.fecha_inicio || '', String(x.numero || 0).padStart(4, '0')].join('|');
  const elegida = new Map();
  for (const w of semanas) {
    const x = bl[w.bloque_id];
    if (!x || x.estado === 'cancelado' || (w.programacion && w.programacion !== 'programada') || !w.fecha_inicio) continue;
    const k = `${x.atleta_id || ''}|${lunesDe(w.fecha_inicio)}`;
    const otra = elegida.get(k);
    if (!otra || reciente(bl[otra.bloque_id]) < reciente(x)) elegida.set(k, w);
  }
  const quedan = new Set(elegida.values());
  return semanas.filter((w) => quedan.has(w));
}
// «Mixto» es un foco de bloque, no de semana (la base no lo admite en semanas)
const focoSemana = (f) => (f === 'mixto' ? null : f ?? null);
const COLS_BLOQUE = 'id,atleta_id,estado,fecha_inicio,numero';
// El bloque «actual» de un atleta (lo que ve y lo que sale en el panel): el activo o ajustado; si no hay, el
// planificado más reciente
function bloqueActual(bloques) {
  const orden = [...bloques].sort((x, y) => ((x.fecha_inicio || '') === (y.fecha_inicio || '') ? (y.numero || 0) - (x.numero || 0) : (x.fecha_inicio || '') < (y.fecha_inicio || '') ? 1 : -1));
  return orden.find((x) => ['activo', 'ajustado'].includes(x.estado)) || orden.find((x) => x.estado === 'planificado') || null;
}

// Campos que se copian al duplicar prescripción
// (v0.185) la plantilla donde viven las sesiones guardadas
export const NOMBRE_GUARDADAS = 'Sesiones guardadas';
const CAMPOS_SE = ['ejercicio_id', 'orden', 'superserie', 'prioridad', 'series', 'reps_min', 'reps_max',
  'rir_objetivo', 'rpe_objetivo', 'carga_sugerida_kg', 'descanso_seg', 'tempo', 'notas_coach', 'variante', 'backoff_pct', 'series_detalle'];

// Lo que la app lee de una publicación del muro (sin la ficha ni la sesión de su autor)
const COLS_POST = 'id,autor_id,tipo,texto,foto_ruta,resumen,fijada,oculta,creado_en,menciones,encuesta,reto_id';
// Los filtros del muro (v0.47), en la propia consulta: así «Ver más» sigue funcionando
const FILTRO_MURO = { entrenos: { in: { tipo: ['entreno'] } }, logros: { in: { tipo: ['logro'] } }, avisos: { in: { tipo: ['aviso', 'encuesta'] } } };
// (v0.71, 043) Con los temas: cada publicación lleva el suyo (los logros, logros; los avisos y las encuestas, avisos)
const COLS_POST_043 = `${COLS_POST},tema,fotos,mejor_comentario`;
// (v0.72, 044) Y si está programada (publicar_en) o retenida por las palabras filtradas
const COLS_POST_044 = `${COLS_POST_043},publicar_en,retenida`;
// (053) la publicación que cita
export const COLS_POST_053 = `${COLS_POST_044},cita_post_id`;
const FILTRO_MURO_043 = { entrenos: { in: { tipo: ['entreno'] } }, logros: { in: { tema: ['logros'] } }, avisos: { in: { tema: ['avisos'] } },
  tecnica: { in: { tema: ['tecnica'] } }, charla: { in: { tema: ['charla'] } }, preguntas: { in: { tema: ['pregunta'] } } };
// Las recetas sin la foto grande (para las listas: la miniatura basta)
const COLS_RECETA = 'id,nombre,tomas,raciones,kcal,proteina_g,carbos_g,grasa_g,ingredientes,preparacion,minutos,etiquetas,foto_mini,creada_en,actualizada_en';
// (pulido 2.4) y sin la miniatura (unos 14 kB por receta: el 85 % de lo que pesa un recetario): las miniaturas se piden
// aparte y se recuerdan mientras la receta no cambie (recetasConMini)
const COLS_RECETA_SIN_MINI = COLS_RECETA.replace(',foto_mini', '');

// Qué columna marca la revisión del coach en cada cosa revisable
const REVISION = { sesion: ['sesiones', 'revisada_en'], checkin: ['checkins', 'revisado_en'], archivo: ['archivos', 'revisado_en'], tarea: ['tareas', 'revisada_en'] };

export const LIMITE_ARCHIVO_MB = 200;
// Foto de perfil: tamaño máximo del texto base64 (como la base, perfiles_foto_valida)
export const FOTO_MAX = 80000;
// (pulido 2.1) y la miniatura para las listas (128 px: unos 6 KB)
export const FOTO_MINI_MAX = 16000;

// Funciones de la base que solo consultan (no cambian nada): no invalidan lo que las pantallas recuerdan. Si falta
// alguna, solo pasa que esa pantalla vuelve a cargar en vez de salir al momento
// (v0.160) las de la 072 que solo leen: musica_de_sesiones, musica_mas_abierta, musica_biblioteca, musica_coach_uso, comunidad_canciones,
// comunidad_reto_musical y comunidad_listas_companeros (si contaran como escritura, lo recordado de Hoy se olvidaría)
// (073) animo_mios y portada_de solo leen
const RPC_DE_CONSULTA = new Set(['platos_limpiar' /* (079) la limpieza de fotos caducadas no cambia nada de lo que se ve: no vacía lo recordado */, 'marcar_entregados' /* (v0.208) los «entregado» de los mensajes que te han llegado: en este móvil no cambia nada de lo que se ve (al abrir, vaciaba lo recordado) */, 'suplementos_de', 'protocolos_de', 'protocolos_115', 'protocolos_117', 'protocolos_128', 'protocolos_equipo' /* (115, 117, 128) los protocolos FBE: solo consultan */, 'android_135', 'nutricion_avisos_129', 'constancia_111', 'carrera_136' /* (135, 129, 111, 136) solo dicen si está su migración (era «android_131»: al renumerarse la 135, la pregunta contaba como escritura y olvidaba lo recordado de Hoy) */, 'objetivos_propuestas_mias', 'objetivos_propuestas_pendientes', 'animo_mios', 'portada_de', 'musica_mia', 'musica_de_sesiones', 'musica_mas_abierta', 'musica_biblioteca', 'musica_coach_uso', 'comunidad_canciones', 'comunidad_reto_musical', 'comunidad_listas_companeros', 'mi_cobro', 'agenda_lista', 'comunidad_afines', 'nombre_coach', 'foto_coach', 'recordatorios_activos', 'videos_modelo_de', 'video_correcciones', 'umbrales_velocidad_de',
  'storage_pendiente', 'storage_pendiente_cubos', 'chat_buscar', 'chat_privado_disponible', 'bloque_semanas', 'registrar_error', 'presencia_marcar',
  'comunidad_version', 'comunidad_nuevos', 'comunidad_companeros', 'comunidad_buscar', 'comunidad_panel', 'comunidad_personas', 'comunidad_perfil', 'comunidad_ranking',
  'comunidad_rachas', 'comunidad_insignias', 'comunidad_hitos', 'comunidad_mis_datos', 'comunidad_mes_equipo', 'comunidad_resumen_semana', 'comunidad_retos_totales',
  'comunidad_retos_progreso', 'comunidad_retos_equipos', 'comunidad_sesiones_recientes', 'comunidad_entrenando_ahora', 'comunidad_personas', 'foto_grande_de', 'conversaciones_resumen', 'ultimas_series', 'biblioteca_huella', 'historial_huella', 'rendimiento_apuntar', 'rendimiento_resumen', 'personal_mio', 'personal_atletas', 'mensajes_coach', 'musica_coach_lista', 'musica_para',
  'integraciones_mias', 'salud_diaria_de', 'atajos_lista', 'contactos',
  // (053) lo social que solo se lee
  'comunidad_cumples', 'comunidad_duelos_mios', 'comunidad_intenciones', 'comunidad_padrinos_lista', 'comunidad_companero_semana', 'comunidad_huella', 'comunidad_sin_entrenar',
  // (054) las sesiones abiertas y la semana de un vistazo solo se leen
  'sesiones_abiertas', 'atleta_resumen_semana',
  // (058) el modo reloj
  'reloj_mio',
  // (065) la liga, los duelos y lo del equipo en apuntes solo se leen
  'apuntes_liga', 'apuntes_duelos_mios', 'apuntes_dominio_equipo', 'apuntes_participacion',
  // (113) lo de la comunidad a tu medida que solo se lee; y comunidad_visto, que apunta qué avisos del coach se han visto (no cambia
  // nada de lo que se ve: si contara como escritura, cada vez que se abre Equipo se olvidaría lo recordado)
  'comunidad_113', 'comunidad_mis_bloqueos', 'comunidad_vistos', 'comunidad_participacion', 'comunidad_mis_datos_113', 'comunidad_visto',
  // (114) las de la segunda tanda que solo leen
  'comunidad_114', 'comunidad_mis_datos_114', 'comunidad_encuesta_cuentas', 'comunidad_amitambien_cuentas',
  // (120) la pregunta de si está la 120 (¿vale «tension_alta»?) solo comprueba: si contara como escritura, lo recordado de
  // Hoy (los diales) se olvidaría al abrir la app y, al volver, se moverían (como pasó con la 066, v0.155)
  'cuestionario_otras_validas']);
// ¿Esta llamada al backend cambia algo? Todo lo que no es leer, salvo las funciones de consulta (y el latido de
// presencia, que se manda cada minuto y no cambia nada que se enseñe; cambiar si se me ve en línea, sí cuenta)
// (v0.155) la pregunta de si está la 066 (personal_ajustes_guardar sin datos: contesta «Faltan los datos» sin escribir
// nada) tampoco cuenta: si contara, lo recordado de Hoy (los diales) se olvidaría al abrir la app y, al volver, se moverían
const esSondeo = (m, a) => m === 'rpc' && a[0] === 'personal_ajustes_guardar' && a[1]?.p_datos == null;
const esEscritura = (m, a) => (m !== 'rpc' || !RPC_DE_CONSULTA.has(a[0]) || (a[0] === 'presencia_marcar' && !!a[1] && Object.keys(a[1]).length > 0)) && !esSondeo(m, a);

// (v0.207, rendimiento) Lo que solo hace falta en algunas pantallas (la lista de Atletas del coach, «A quién escribir»,
// Registro y Actividad) se carga al usarlo, no al abrir la app
const logicaPanelAtletas = () => import('../logica/panel-atletas.js');
const logicaAjustesRadar = () => import('../logica/radar/ajustes.js');
const logicaBorradorRadar = () => import('../logica/radar/borrador.js');
const logicaActividad = () => import('../logica/registro-actividad.js');
// (v0.208) y lo de Revisar y la Revisión semanal (solo el coach), y comprobar un análisis de vídeo al guardarlo
const logicaRevision = () => import('../logica/revision.js');
const logicaRevisar = () => import('../logica/revisar.js');
const logicaProgresoRevision = () => import('../logica/progreso-revision.js');
const logicaAnalisis = () => import('../logica/analisis.js');

// opciones.cubrir: false apaga lo de la v0.208 (las lecturas que se cubren, datos/lecturas.js, y las funciones de consulta
// compartidas): para pruebas que cuentan las consultas de una función concreta (el historial que baja solo lo reciente),
// sin que la anterior le sirva lo que pide
// (rendimiento, 18/12/2026) Para preguntar a la vez si la base tiene cada migración (api.versionLegal): true solo si contesta
// true (sondaSi) o algo (sondaHay); si falla, false
const sondaSi = (f) => Promise.resolve().then(f).then((x) => x === true, () => false);
const sondaHay = (f) => Promise.resolve().then(f).then((x) => !!x, () => false);
// (rendimiento, 18/12/2026) Y cuando sale la vigente (están todas: una migración ejecutada no se deshace), se recuerda en el
// móvil para esa base y esa versión, y al volver a abrir la app no se pregunta nada (antes, una docena de consultas en cada
// apertura: las que no se llaman nombre_NNN). Con otra, se vuelve a mirar cada vez, para notar en cuanto se ejecuta la que
// falta; con una versión nueva de la política, también.
const claveLegal = (b) => `fbe-legal:${b?.modo || 'otro'}:${b?.url || ''}`;
const legalRecordada = (b) => { try { return localStorage.getItem(claveLegal(b)); } catch { return null; } };
const recordarLegal = (b, v) => { try { localStorage.setItem(claveLegal(b), v); } catch { /* sin almacenamiento: se pregunta cada vez */ } };
export function crearApi(backend, opciones = {}) {
  // Cualquier escritura invalida lo que se haya guardado en memoria (el historial compartido, abajo)
  let generacion = 0;
  let personalMemo = null, mensajesMemo = null, personalAtletasMemo = null;  // (050) lo de personal_mio, mensajes_coach y personal_atletas, un minuto
  let contactosMemo = null;  // (051) los teléfonos de los atletas, un minuto
  const huecosMemo = new Map(), imagenesMemo = new Map();  // (080) «A su medida»: qué imágenes tiene cada atleta (diez minutos) y las imágenes
  let musicaMemo = new Map();  // (050) lo de musica_para y musica_coach_lista, un minuto
  let olvidarFotos = () => {};   // (se define más abajo, con el recuerdo de las fotos de perfil)
  const b = Object.create(backend);
  // Notificaciones: después de algo que avisa a otra persona (un comentario, un aviso, un check-in, una semana
  // publicada, una sesión terminada), se pide al servidor que envíe ya lo que haya en la cola, para que llegue
  // al momento y no en el siguiente minuto. Una sola llamada por ráfaga; si falla, el programador lo envía igual.
  let temporizadorEnvio = null;
  const empujar = (ms = 1500) => {
    if (typeof backend.funcion !== 'function') return;
    clearTimeout(temporizadorEnvio);
    temporizadorEnvio = setTimeout(() => { Promise.resolve().then(() => backend.funcion('enviar-notificaciones')).catch(() => {}); }, ms);
  };
  const avisa = (m, t, c) => ((m === 'insert' || m === 'upsert') && ['comentarios', 'avisos', 'checkins', 'semanas', 'comunidad_posts', 'comunidad_comentarios', 'tareas', 'video_revisiones'].includes(t))
    || (m === 'update' && t === 'video_revisiones')
    || (m === 'rpc' && ['comunidad_reaccionar', 'comunidad_avisar_coach', 'comunidad_animar', 'tarea_completar'].includes(t))
    || (m === 'update' && ((t === 'semanas' && c?.programacion === 'programada') || (t === 'sesiones' && c?.completada === true) || (t === 'avisos' && 'texto' in (c || {}))));
  // (pulido 2.2) Lecturas idénticas, compartidas. Al abrir una pantalla, varias piezas piden lo mismo por separado (la
  // ficha del atleta, sus bloques, su plan…): una de cada tres consultas era repetida. Si se pide una lectura igual a
  // otra que está en marcha, o que acabó hace menos de COMPARTIR_MS, y entre medias no se ha escrito nada desde aquí,
  // se reutiliza su respuesta (cada uno recibe sus propias filas, copiadas). Un error no se comparte más allá de quien
  // ya lo esperaba, y nada sobrevive a una escritura ni a un cambio de cuenta.
  const COMPARTIR_MS = 2000;
  const lecturas = new Map();   // clave → { gen, p, pendiente, t }
  // (se llama al backend en el momento, no a una copia de su función: las pruebas la envuelven para contar consultas)
  // (pulido 4) Cuánto tarda la base en contestar una consulta y en guardar algo, y cuántas fallan por la conexión
  // (rendimiento.js: se resume en el dispositivo y el coach lo ve en Cuenta). Solo se mira; lo que se devuelve no cambia
  const ahoraMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cronometrar = (nombre, r) => {
    const t0 = ahoraMs();
    Promise.resolve(r).then(() => medir(nombre, ahoraMs() - t0), (e) => { if (e?.sinConexion) medir('sin-red', ahoraMs() - t0); });
    return r;
  };
  const leer = (...a) => cronometrar('consulta', backend.select(...a));
  // Las escrituras hechas directamente con el backend (algunas pantallas lo usan sin pasar por la API) también cuentan
  // como «se ha escrito algo»: si no, una lectura compartida podría enseñar lo de antes de ese cambio
  // Tampoco sobrevive a un cambio en la sesión: entrar, salir o pasar el segundo paso cambia lo que la base deja ver
  // con la misma cuenta (un coach sin el segundo paso no ve nada; justo después de pasarlo, todo)
  try { backend.auth?.alCambiar?.(() => { generacion++; }); } catch { /* */ }
  // (pulido 2.6) Cuántas cosas se están guardando ahora mismo (escrituras, subidas de archivos, entrar o salir): se
  // avisa con «fbe-guardando» (detail: cuántas) para que el botón que se acaba de pulsar enseñe que está en ello
  // (ui/pulido.js). No cambia nada de lo que se guarda ni cuándo.
  let guardando = 0;
  const enVuelo = (r) => {
    if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return r;
    const avisar = (d) => { guardando = Math.max(0, guardando + d); try { window.dispatchEvent(new CustomEvent('fbe-guardando', { detail: guardando })); } catch { /* */ } };
    avisar(1);
    Promise.resolve(r).then(() => avisar(-1), () => avisar(-1));
    return r;
  };
  for (const caja of [backend.auth, backend.auth?.mfa]) {
    for (const k of Object.keys(caja || {})) {
      if (typeof caja[k] !== 'function' || k === 'sesion' || k === 'alCambiar') continue;
      // (v0.208) preguntar el nivel de la sesión o los factores del segundo paso no cambia lo que se ve: no vacía lo recordado
      // (al abrir, cada vez se tiraban las lecturas compartidas de la ráfaga de Hoy)
      if (caja === backend.auth?.mfa && (k === 'nivel' || k === 'factores')) continue;
      const directo = caja[k].bind(caja);
      caja[k] = (...a) => { const r = directo(...a); Promise.resolve(r).then(() => { generacion++; }, () => { generacion++; }); return enVuelo(r); };
    }
  }
  // Ni a nada que pida datos frescos a propósito: llega un mensaje o una notificación, se vuelve a la app, vuelve la
  // conexión o se tira para recargar. Compartir es solo para la ráfaga de consultas de abrir una pantalla
  if (typeof window !== 'undefined' && window.addEventListener) {
    const fresco = () => { generacion++; };
    // (v0.208) «fbe-copia» ya no: avisa de que llegó de la base lo que se enseñaba de la copia del móvil, y lo compartido
    // también viene de la base (de hace unos segundos). Al recargar la app, cada aviso vaciaba lo recordado y Hoy repetía
    // sus consultas hasta cuatro veces
    for (const ev of ['fbe-mensaje', 'fbe-notificacion', 'fbe-recargar', 'fbe-hilo', 'fbe-salida-enviado', 'online', 'focus', 'pageshow']) window.addEventListener(ev, fresco);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', fresco);
  }
  // (sql: solo lo tiene el backend de las pruebas, que escribe con él por debajo de la app)
  for (const m of ['insert', 'update', 'upsert', 'delete', 'rpc', 'sql']) {
    if (typeof backend[m] !== 'function') continue;
    const directo = backend[m].bind(backend);
    backend[m] = (...a) => {
      // (las que apuntan el propio rendimiento no se miden: cada envío dejaría algo nuevo que enviar)
      if (!esEscritura(m, a)) return m === 'rpc' && /^rendimiento_/.test(a[0]) ? directo(...a) : cronometrar('consulta', directo(...a));
      generacion++;
      const r = enVuelo(cronometrar('guardar', directo(...a)));
      // (pulido 3.4) también lo que se escribe directo en el backend (algunas pantallas lo usan así) avisa a las pantallas
      // de que lo recordado ya no vale; menos marcar como leídos los mensajes que se están viendo (pasa solo al abrir un chat)
      if (typeof window !== 'undefined' && !(m === 'update' && a[0] === 'comentarios' && Object.keys(a[1] || {}).join() === 'leido_en')) {
        const avisar = () => { try { window.dispatchEvent(new Event('fbe-escritura')); } catch { /* */ } };
        avisar();
        Promise.resolve(r).then(avisar, avisar);
      }
      return r;
    };
  }
  if (typeof backend.storage?.subir === 'function') { const subir = backend.storage.subir.bind(backend.storage); backend.storage.subir = (...a) => enVuelo(subir(...a)); }
  const copiarFilas = (r) => (Array.isArray(r) ? r.map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? { ...x } : x)) : r);
  // (v0.208, rendimiento) Lecturas que se cubren (datos/lecturas.js): de unas pocas tablas pequeñas, todo el ámbito (las
  // pesadas del atleta, sus bloques, las semanas de esos bloques…) una vez, y cada consulta sale de ahí. Vale lo mismo que
  // las lecturas compartidas (mientras no se escriba nada desde aquí ni se vuelva a la app) y unos segundos más, lo que
  // dura abrir una pantalla. Si la de todo el ámbito falla, cada una se pide como siempre.
  const AMPLIA_MS = 5000;
  const amplias = new Map();   // clave → { gen, p, pendiente, t }
  const vale = (x) => x && x.gen === generacion && (x.pendiente || Date.now() - x.t < AMPLIA_MS);
  const apuntarAmplia = (clave, quien, ambito, p) => {
    if (amplias.size > 60) for (const [k, x] of amplias) if (!x.pendiente && (x.gen !== generacion || Date.now() - x.t >= AMPLIA_MS)) amplias.delete(k);
    const e = { gen: generacion, pendiente: true, t: 0, p: null, quien, ambito, filas: null };
    e.p = p.then((r) => { e.pendiente = false; e.t = Date.now(); e.filas = Array.isArray(r) ? r : null; return r; }, (err) => { if (amplias.get(clave) === e) amplias.delete(clave); throw err; });
    // (si falla, cada una se pide como siempre y la que pidió el ámbito entero ya recoge su error: este, sin nadie que lo
    // espere, no tiene que salir como «sin recoger»; sin conexión salía el aviso «Sin conexión: no se ha podido hacer»)
    e.p.catch(() => {});
    amplias.set(clave, e);
    return e;
  };
  // → promesa de las filas, o null si esta lectura no sale de un ámbito (se pide como siempre)
  const ampliada = (t, f) => {
    if (opciones.cubrir === false) return null;
    const quien = uid() || '';
    const a = ambitoDe(t, f);
    if (!a) {
      // (las pedidas por su identificador: si ya están todas en un ámbito pedido, salen de ahí; las sesiones de hoy, de las de
      // la semana)
      const ids = idsDe(t, f);
      if (!ids) return null;
      const porId = new Map();
      for (const x of amplias.values()) if (x.quien === quien && vale(x) && !x.pendiente && x.ambito.tabla === t && x.filas) for (const fila of x.filas) if (fila?.id != null) porId.set(String(fila.id), fila);
      if (!ids.every((id) => porId.has(id))) return null;
      return Promise.resolve(derivar(ids.map((id) => porId.get(id)), f));
    }
    const clave = `${quien}|${a.clave}`;
    let e = amplias.get(clave);
    // (o uno más grande que ya lo tenga dentro: las sesiones de las semanas de un bloque, en las de todos sus bloques)
    if (!vale(e)) for (const x of amplias.values()) if (x.quien === quien && vale(x) && cubre(x.ambito, a)) { e = x; break; }
    // La de todo el ámbito (el historial entero, todas las pesadas), si no está ya: se pide como siempre y lo demás sale de ella
    if (!vale(e) && esCompleta(t, f)) {
      const cruda = compartidaCruda(t, f);
      apuntarAmplia(clave, quien, a, cruda);
      return cruda.then(copiarFilas);
    }
    if (!vale(e)) {
      // (las que pueden ser grandes, nunca enteras por esto)
      if (!AMPLIAR[t]) return null;
      let pedida;
      try { pedida = Promise.resolve(leer(t, a.amplio)); } catch (err) { pedida = Promise.reject(err); }
      e = apuntarAmplia(clave, quien, a, pedida);
    }
    return e.p.then((filas) => derivar(filas, f), () => null);
  };
  b.select = (t, f, ...resto) => {
    if (resto.length) return leer(t, f, ...resto);
    const amp = ampliada(t, f);
    if (amp) return amp.then((r) => (r ? r : compartida(t, f)));
    return compartida(t, f);
  };
  const compartida = (t, f) => compartidaCruda(t, f).then(copiarFilas);
  const compartidaCruda = (t, f) => {
    let clave;
    try { clave = `${uid() || ''}|${t}|${JSON.stringify(f || {})}`; } catch { return Promise.resolve(leer(t, f)); }
    const ya = lecturas.get(clave);
    if (ya && ya.gen === generacion && (ya.pendiente || Date.now() - ya.t < COMPARTIR_MS)) return ya.p;
    if (lecturas.size > 150) for (const [k, e] of lecturas) if (!e.pendiente && Date.now() - e.t >= COMPARTIR_MS) lecturas.delete(k);
    const e = { gen: generacion, pendiente: true, t: 0, p: null };
    let pedida;
    try { pedida = Promise.resolve(leer(t, f)); } catch (err) { pedida = Promise.reject(err); }
    e.p = pedida.then((r) => { e.pendiente = false; e.t = Date.now(); return r; }, (err) => { if (lecturas.get(clave) === e) lecturas.delete(clave); throw err; });
    lecturas.set(clave, e);
    return e.p;
  };
  // (v0.208) Las funciones que solo consultan, también compartidas: la misma con lo mismo, a la vez o hace menos de
  // COMPARTIR_MS (al abrir Hoy, la agenda se pedía tres veces). Las que hacen algo aunque no cambien lo que se ve
  // (apuntar el rendimiento o un error, marcar presencia, limpiar fotos, los «entregado»), cada vez.
  const rpcsCompartidas = new Map();
  const NO_COMPARTIR = /^(rendimiento_|registrar_error$|presencia_marcar$|platos_limpiar$|marcar_entregados$)/;
  const rpcCompartida = (f, a) => {
    let clave;
    try { clave = `${uid() || ''}|${a[0]}|${JSON.stringify(a[1] ?? null)}`; } catch { return f(...a); }
    const ya = rpcsCompartidas.get(clave);
    if (ya && ya.gen === generacion && (ya.pendiente || Date.now() - ya.t < COMPARTIR_MS)) return ya.p.then((r) => (Array.isArray(r) ? copiarFilas(r) : r && typeof r === 'object' ? JSON.parse(JSON.stringify(r)) : r));
    if (rpcsCompartidas.size > 100) for (const [k, e] of rpcsCompartidas) if (!e.pendiente && Date.now() - e.t >= COMPARTIR_MS) rpcsCompartidas.delete(k);
    const e = { gen: generacion, pendiente: true, t: 0, p: null };
    let pedida;
    try { pedida = Promise.resolve(f(...a)); } catch (err) { pedida = Promise.reject(err); }
    e.p = pedida.then((r) => { e.pendiente = false; e.t = Date.now(); return r; }, (err) => { if (rpcsCompartidas.get(clave) === e) rpcsCompartidas.delete(clave); throw err; });
    rpcsCompartidas.set(clave, e);
    return e.p.then((r) => (Array.isArray(r) ? copiarFilas(r) : r && typeof r === 'object' ? JSON.parse(JSON.stringify(r)) : r));
  };
  for (const m of ['insert', 'update', 'upsert', 'delete', 'rpc']) {
    const f = (...a) => backend[m](...a);   // (ya cuenta la escritura, arriba)
    b[m] = (...a) => {
      if (m === 'rpc' && opciones.cubrir !== false && a.length <= 2 && typeof a[0] === 'string' && !esEscritura(m, a) && !NO_COMPARTIR.test(a[0])) return rpcCompartida(f, a);
      const r = f(...a);
      if (avisa(m, a[0], a[1])) Promise.resolve(r).then(() => empujar(), () => {});
      // (pulido 4) Lo que las pantallas recuerdan para enseñarlo al volver (useCarga, «recuerdo») deja de valer en
      // cuanto se escribe algo desde aquí: lo que acabas de cambiar nunca se enseña como estaba antes. Se avisa al
      // pedirlo y al acabar (por lo que se estuviera cargando mientras). Las funciones que solo consultan no cuentan
      // (pulido 2.1) un perfil que cambia, o quién está dentro del equipo: las fotos recordadas dejan de valer
      if (a[0] === 'perfiles' || (m === 'rpc' && /^comunidad_(unirme|salir|expulsar|ajustar)$/.test(a[0]))) Promise.resolve(r).then(() => olvidarFotos(), () => olvidarFotos());
      // (ni marcar como leídos los mensajes que se están viendo: pasa solo al abrir un chat)
      const soloLeido = m === 'update' && a[0] === 'comentarios' && Object.keys(a[1] || {}).join() === 'leido_en';
      if (typeof window !== 'undefined' && !soloLeido && esEscritura(m, a)) {
        const avisar = () => { try { window.dispatchEvent(new Event('fbe-escritura')); } catch { /* */ } };
        avisar();
        Promise.resolve(r).then(avisar, avisar);
      }
      // Las pantallas que resumen varias cosas («Tu día») se ponen al día tras cualquier escritura
      // (pulido 3.4: las funciones que solo consultan no avisan; antes, cada una hacía recargar «Tu día», las tareas y
      // la insignia de mensajes sin que hubiera cambiado nada)
      if (typeof window !== 'undefined' && esEscritura(m, a)) Promise.resolve(r).then(() => window.dispatchEvent(new Event('fbe-cambio')), () => {});
      return r;
    };
  }
  // (pulido 3, migración 048) ¿Están las funciones de las listas ligeras? Se sabe al primer intento (null: aún no)
  let con048 = null;
  let con049 = null;   // (pulido 4) lo mismo para las funciones del rendimiento
  const CLAVE_HISTORIAL = (atletaId) => `historial:${atletaId}`;
  // (v0.212, rendimiento) Cada copia del historial lleva, escondida (con un símbolo: no sale en JSON ni en las copias),
  // la lista de la que sale; así los récords de toda la historia (eventosDe) se calculan una vez por historial pedido y
  // no en cada función que los usa al abrir una pantalla (en Hoy, los logros, el informe del bloque y la semana pasada;
  // en Progreso, varias). Se calculan con la lista de la que sale (nadie toca su copia antes de pedirlos)
  const BASE_HISTORIAL = Symbol('historial');
  const copiaHistorial = (base) => { const c = base.map((s) => ({ ...s })); Object.defineProperty(c, BASE_HISTORIAL, { value: base }); return c; };
  const eventosMemo = new WeakMap();
  const eventosDe = (series) => {
    const base = series?.[BASE_HISTORIAL];
    if (!base) return eventosRecord(series);
    let r = eventosMemo.get(base);
    if (!r) { r = eventosRecord(base); eventosMemo.set(base, r); }
    return r;
  };
  const historialesGuardados = new Map();   // «cuenta:atleta» → { corte, huella, filas } (los últimos que se han visto)
  // De quién hay historial guardado en este dispositivo: una nota a mano (localStorage) para no abrir la base del
  // navegador cuando no hay nada que leer (la primera vez, eso solo retrasaría lo que se va a pedir de todos modos)
  const NOTA_HISTORIAL = 'fbe-historial-hay', NOTA_BIBLIOTECA = 'fbe-biblioteca-hay';
  const notaHistorial = () => { try { const x = JSON.parse(localStorage.getItem(NOTA_HISTORIAL) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
  const apuntarHistorial = (k) => { try { localStorage.setItem(NOTA_HISTORIAL, JSON.stringify([k, ...notaHistorial().filter((x) => x !== k)].slice(0, 80))); } catch { /* sin almacenamiento */ } };
  const guardandoHistorial = new Map();   // «cuenta:atleta» → lo que se está guardando (para no pedir entero dos veces seguidas)
  const CLAVE_BIBLIOTECA = 'biblioteca';
  let bibliotecaGuardada = null;   // { de: cuenta, huella, filas }
  async function ultimasSeries(ids) {
    if (con048 !== false) {
      try { const r = await b.rpc('ultimas_series', { p_atletas: ids }); con048 = true; return (r || []).map((x) => [x]); } catch (e) { if (!falta048(e)) throw e; con048 = false; }
    }
    return Promise.all(ids.map((id) => b.select('series', { eq: { atleta_id: id }, order: [['registrada_en', 'desc']], limit: 1, cols: 'atleta_id,registrada_en' })));
  }
  // El historial completo lo piden a la vez varias partes de una pantalla (gráficas, récords, actividad…):
  // se descarga una vez y se reparte, mientras no haya escrituras y durante unos segundos como mucho
  const historiales = new Map();
  const uid = () => b.auth.sesion()?.user?.id || null;

  // Como mucho 15 preguntas activas solo para un atleta y 10 para todos (un check-in que se rellena en un minuto)
  const CUPO_PREGUNTAS = { atleta: 15, todos: 10 };
  async function comprobarCupoPreguntas(atletaId) {
    const activas = await b.select('preguntas_checkin', atletaId ? { eq: { atleta_id: atletaId, activa: true }, cols: 'id' } : { eq: { activa: true }, nulo: ['atleta_id'], cols: 'id' });
    const cupo = atletaId ? CUPO_PREGUNTAS.atleta : CUPO_PREGUNTAS.todos;
    if (activas.length >= cupo) throw new Error(`Ya hay ${cupo} preguntas activas ${atletaId ? 'solo para este atleta' : 'para todos'}: archiva alguna antes de añadir otra`);
  }

  // v0.53: su objetivo de días de entreno por semana (migración 031), o null (automático: cada semana del programa).
  // Se lee la ficha entera: sin la 031 en la base no hay columna y vale null (todo como antes)
  async function diasSemanaDe(atletaId) {
    const [a] = await b.select('atletas', { eq: { id: atletaId }, limit: 1 }).catch(() => []);
    return diasSemanaValido(a?.dias_semana);
  }
  // (v0.218) El objetivo de días y si su carrera va por calendario (microciclos y plan de carrera): { diasSemana, carril }
  async function ritmoDe(atletaId) {
    const [a] = await b.select('atletas', { eq: { id: atletaId }, limit: 1 }).catch(() => []);
    const diasSemana = diasSemanaValido(a?.dias_semana);
    return { diasSemana, carril: !!diasSemana && !!a?.carrera && a?.entrenamiento !== false };
  }

  // v0.53: para el panel, lo semanal de los atletas con objetivo de días por semana: { [atleta_id]: { diasSemana, actual,
  // chispa (6 semanas), cumplimiento (4 últimas acabadas) } }. Solo consulta las sesiones de esos atletas.
  async function semanasNaturalesPanel(atletas, { todosBloques, todasSemanas, hoy }) {
    const conObjetivo = atletas.filter((a) => diasSemanaValido(a.dias_semana));
    if (!conObjetivo.length) return {};
    const ids = new Set(conObjetivo.map((a) => a.id));
    const bloques = todosBloques.filter((x) => ids.has(x.atleta_id));
    const cuentan = semanasQueCuentan(todasSemanas.filter((w) => bloques.some((x) => x.id === w.bloque_id)), bloques);
    const sesiones = cuentan.length ? await b.select('sesiones', { in: { semana_id: cuentan.map((w) => w.id) }, cols: 'id,semana_id,completada,fecha_realizada,orden' }) : [];
    const blo = porId(bloques), semPorId = porId(cuentan);
    const lunesHoy = lunesDe(hoy), desde4 = sumarDias(lunesHoy, -28);
    const out = {};
    const tocaban = {};
    for (const a of conObjetivo) {
      const misSemanas = cuentan.filter((w) => blo[w.bloque_id]?.atleta_id === a.id);
      const mias = new Set(misSemanas.map((w) => w.id));
      const misSesiones = sesiones.filter((x) => mias.has(x.semana_id));
      const diasSemana = diasSemanaValido(a.dias_semana);
      const lista = semanasObjetivo({ diasSemana, sesiones: misSesiones, semanas: misSemanas, hoy });
      const de = (l) => lista.find((x) => x.lunes === l) || null;
      const chispa = Array.from({ length: 6 }, (_, i) => {
        const l = sumarDias(lunesHoy, -7 * (5 - i));
        const w = de(l);
        return { lunes: l, hechas: w ? w.hechas : 0, total: w ? w.objetivo : 0 };
      });
      const cuatro = lista.filter((x) => x.lunes >= desde4 && x.lunes < lunesHoy);
      const faltan = cuatro.reduce((t, x) => t + Math.max(0, x.objetivo - x.hechas), 0);
      const orden = (x) => { const w = semPorId[x.semana_id]; return [blo[w.bloque_id]?.fecha_inicio || '', String(w.numero ?? 0).padStart(4, '0'), String(x.orden ?? 0).padStart(4, '0')].join('|'); };
      const hechas4 = misSesiones.filter((x) => x.completada && x.fecha_realizada >= desde4 && x.fecha_realizada < lunesHoy);
      const siguientes = misSesiones.filter((x) => !x.completada).sort((x, y) => (orden(x) < orden(y) ? -1 : 1)).slice(0, faltan);
      tocaban[a.id] = [...hechas4, ...siguientes].map((x) => ({ ...x, semana_lunes: sumarDias(lunesHoy, -7) }));
      const sesH = cuatro.reduce((t, x) => t + Math.min(x.hechas, x.objetivo), 0), sesT = cuatro.reduce((t, x) => t + x.objetivo, 0);
      out[a.id] = { diasSemana, actual: semanaEnCurso(lista, hoy), chispa, sesiones4: { hechas: sesH, total: sesT, pct: sesT ? Math.round((sesH / sesT) * 100) : null } };
    }
    const todas = Object.values(tocaban).flat();
    const pautas = todas.length ? await b.select('sesion_ejercicios', { in: { sesion_id: todas.map((x) => x.id) }, cols: 'id,sesion_id,series,rpe_objetivo,rir_objetivo' }) : [];
    const series = pautas.length ? await b.select('series', { in: { sesion_ejercicio_id: pautas.map((x) => x.id) }, cols: 'sesion_ejercicio_id,reps,rpe,rir', limit: 20000 }) : [];
    for (const a of conObjetivo) {
      const ses = tocaban[a.id];
      const o = out[a.id];
      if (!ses.length) { o.cumplimiento = null; continue; }
      const idsS = new Set(ses.map((x) => x.id));
      const p = pautas.filter((x) => idsS.has(x.sesion_id));
      const idsP = new Set(p.map((x) => x.id));
      const c = cumplimiento({ sesiones: ses, pautas: p, series: series.filter((x) => idsP.has(x.sesion_ejercicio_id)) }, hoy);
      o.cumplimiento = { ...c, sesiones: o.sesiones4 };
    }
    return out;
  }

  // (pulido 2.1) Las fotos de perfil van dentro de la fila del perfil y viajaban enteras en cada lista (29 fotos, 1,6 MB
  // cada vez). Ahora se piden una vez y se recuerdan un rato en memoria: las de los atletas del coach, la del coach para
  // sus atletas y las de la gente del equipo. Se olvidan al cambiar de cuenta y al cambiar cualquier perfil desde aquí.
  // (Con la migración 047, además, lo que viaja en «foto» es una miniatura y la grande se pide solo al ampliarla.)
  const FOTOS_VALEN = 10 * 60 * 1000;
  const sinFotos = () => ({ de: uid(), mapa: new Map(), cuando: new Map(), gordas: new Set(), coach: undefined, coachT: 0, personas: null, personasT: 0, fuera: new Set(), grandes: new Map() });
  let fotos = null;
  const misFotos = () => { if (!fotos || fotos.de !== uid()) fotos = sinFotos(); return fotos; };
  olvidarFotos = () => { fotos = null; };
  // Una foto «gorda» es la de siempre (384 px) aún en «foto»: pendiente de aligerar
  const FOTO_GORDA = 20000;
  // (v0.207) los atletas del coach ya, y sus fotos por detrás (quien solo necesita saber quiénes son, como la lista
  // de atletas para pedir lo de cada uno, no espera a las fotos: una espera menos al abrir la app)
  async function atletasYFotos() {
    const yo = uid();
    const atletas = (await b.select('atletas', { order: [['nombre', 'asc']] })).filter((a) => !yo || a.perfil_id !== yo);
    const ids = unicos(atletas.map((a) => a.perfil_id).filter(Boolean));
    return { atletas, fotosP: ids.length ? fotosDePerfiles(ids) : null };
  }
  const conFotoDe = (a, deCada) => ({ ...a, foto: (a.perfil_id && deCada.get(a.perfil_id)) || null });
  async function fotosDePerfiles(ids) {
    const f = misFotos(), ahora = Date.now();
    const faltan = ids.filter((id) => !(ahora - (f.cuando.get(id) || 0) < FOTOS_VALEN));
    if (faltan.length) {
      const filas = await b.select('perfiles', { in: { id: faltan }, cols: 'id,foto' }).catch(() => null);
      // (si la consulta falla no se apunta nada: se vuelve a pedir la próxima vez)
      if (filas && fotos === f) {
        const P = porId(filas);
        for (const id of faltan) {
          const foto = P[id]?.foto || null;
          f.mapa.set(id, foto); f.cuando.set(id, ahora);
          if (foto && foto.length > FOTO_GORDA) f.gordas.add(id); else f.gordas.delete(id);
        }
      } else if (filas) return new Map(filas.map((x) => [x.id, x.foto || null]));
    }
    return f.mapa;
  }
  // (pulido 2.4) Las recetas de una lista, con su miniatura. La miniatura de cada receta se pide una vez y se recuerda
  // en memoria mientras la receta no cambie (su «actualizada_en»): un recetario de 80 recetas pesaba 1,4 MB cada vez
  // que se abría Comidas (y Hoy lo pedía en cada visita); ahora, la primera vez de la sesión.
  // Además se guardan en el dispositivo (con la copia de la semana: por cuenta, se borra al cerrar la sesión), para que
  // tampoco haya que bajarlas la primera vez que se abre Comidas cada día.
  const minis = new Map();   // id de receta → { v: actualizada_en, foto_mini }
  let minisDe = null, minisLeidas = null;
  const CLAVE_MINIS = 'minis-recetas';
  const traerMinis = () => {
    const yo = uid();
    if (minisDe !== yo) { minis.clear(); minisDe = yo; minisLeidas = null; }
    return (minisLeidas ||= (async () => {
      try {
        const x = yo ? await copiaDelMovil().leer(yo, CLAVE_MINIS) : null;
        if (minisDe === yo && Array.isArray(x?.datos)) for (const [id, m] of x.datos) if (!minis.has(id) && m && typeof m === 'object') minis.set(id, m);
      } catch { /* sin copia, se piden */ }
    })());
  };
  async function recetasConMini(filtro) {
    const [filas] = await Promise.all([b.select('recetas', { ...filtro, cols: COLS_RECETA_SIN_MINI }), traerMinis()]);
    const alDia = (r) => { const m = minis.get(r.id); return !!m && m.v === (r.actualizada_en || null); };
    const faltan = filas.filter((r) => !alDia(r)).map((r) => r.id);
    if (faltan.length) {
      const fotos = await b.select('recetas', { in: { id: faltan }, cols: 'id,foto_mini' }).catch(() => null);
      if (fotos) {
        const F = porId(fotos);
        if (minis.size > 900) for (const k of [...minis.keys()].slice(0, 300)) minis.delete(k);
        for (const r of filas) if (!alDia(r)) minis.set(r.id, { v: r.actualizada_en || null, foto_mini: F[r.id]?.foto_mini || null });
        const yo = uid();
        if (yo && minisDe === yo) copiaDelMovil().guardar(yo, CLAVE_MINIS, [...minis]).catch(() => {});
      }
    }
    return filas.map((r) => ({ ...r, foto_mini: alDia(r) ? minis.get(r.id).foto_mini : null }));
  }
  const fotoValida = (x, max) => typeof x === 'string' && x.length <= max && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
  const falta047 = (e) => /foto_grande/.test(`${e?.message || ''} ${e?.details || ''} ${e?.hint || ''}`);

  // (v0.208) La etapa del día de La travesía que no se pudo mandar (sin conexión): la mejor de hoy, en este móvil y por cuenta
  const claveEtapa = (id) => `fbe-etapa-pendiente:${id}`;
  const leerEtapaPendiente = (id) => {
    if (!id) return null;
    try { const x = JSON.parse(localStorage.getItem(claveEtapa(id)) || 'null'); return x && /^\d{4}-\d{2}-\d{2}$/.test(x.dia) && Number.isFinite(x.metros) ? x : null; } catch { return null; }
  };
  const borrarEtapaPendiente = (id) => { try { localStorage.removeItem(claveEtapa(id)); } catch { /* */ } };
  const guardarEtapaPendiente = ({ metros, estrellas, rastro }) => {
    const id = uid();
    if (!id || !Number.isFinite(Number(metros))) return;
    const dia = fechaMadrid(), ya = leerEtapaPendiente(id);
    if (ya && ya.dia === dia && ya.metros >= Number(metros)) return;
    try { localStorage.setItem(claveEtapa(id), JSON.stringify({ dia, metros: Math.round(Number(metros)), estrellas: Math.round(Number(estrellas) || 0), rastro: Array.isArray(rastro) ? rastro.slice(0, 480) : null })); } catch { /* sin sitio: se pierde, como antes */ }
  };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => { api.enviarEtapaPendiente().catch(() => {}); });

  // (v0.210) Las últimas 800 series del atleta con sus pautas (para «la última vez» de cada ejercicio, ultimasPorEjercicio)
  // y los últimos mensajes del coach (para «lo que te dijo», dichoPorCoach): solo dependen del atleta, así que la sesión
  // los pide nada más empezar, a la vez que lo demás
  const recientesParaUltimas = async (atletaId) => {
    const recientes = await b.select('series', { eq: { atleta_id: atletaId }, order: [['registrada_en', 'desc']], limit: 800 });
    const pautas = recientes.length ? porId(await b.select('sesion_ejercicios', { in: { id: unicos(recientes.map((s) => s.sesion_ejercicio_id)) } })) : {};
    return { recientes, pautas };
  };
  // (v0.210) Una consulta que se pide antes de saber si hará falta (para no esperarla luego): si al final no se usa o la
  // pantalla falla antes, su error no queda sin recoger (lo que sí se espera sigue fallando como siempre)
  const callar = (p) => { Promise.resolve(p).catch(() => {}); return p; };
  const comentariosDelCoach = (atletaId) => b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, order: [['creado_en', 'desc']], limit: 300, cols: 'id,texto,creado_en,sesion_id,archivo_id,enviar_en' });

  // (113 y 114) ¿Está esa migración de la comunidad? Su función contesta true; si no está, false; si falla la red, null (y se vuelve
  // a preguntar la próxima vez). Una pregunta por api (api._v113, api._v114)
  const sondaComunidad = (n) => {
    const k = `_v${n}`;
    if (!api[k]) {
      const pr = (async () => {
        try { return (await b.rpc(`comunidad_${n}`, {})) === true; } catch (e) {
          return /comunidad_11[34]|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`) ? false : null;
        }
      })();
      api[k] = pr;
      pr.then((x) => { if (x == null && api[k] === pr) api[k] = null; });
    }
    return api[k];
  };
  const api = {
    backend: b,
    uid,

    // ------------------------------------------------------------ sesión y perfil
    async perfil() {
      const id = uid();
      if (!id) return null;
      return (await b.select('perfiles', { eq: { id } }))[0] || null;
    },
    // Foto de perfil propia (v0.19): una imagen ya recortada y comprimida (data:image/jpeg;base64,…) o null para quitarla
    async cambiarFoto(foto, mini = null) {
      if (foto != null && (typeof foto !== 'string' || foto.length > FOTO_MAX || !/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(foto))) {
        throw new Error('La foto no es válida. Prueba con otra (JPEG o PNG).');
      }
      // (pulido 2.1, migración 047) con miniatura: en «foto» va la miniatura y la de siempre pasa a «foto_grande». Sin la
      // 047 (o sin miniatura), como antes: la de siempre en «foto»
      if (foto && mini != null && !fotoValida(mini, FOTO_MINI_MAX)) throw new Error('La foto no es válida. Prueba con otra (JPEG o PNG).');
      const como047 = foto ? (mini ? { foto: mini, foto_grande: foto } : null) : { foto: null, foto_grande: null };
      if (como047) {
        try { return (await b.update('perfiles', como047, { eq: { id: uid() } }))[0] || null; } catch (e) { if (!falta047(e)) throw e; }
      }
      return (await b.update('perfiles', { foto: foto || null }, { eq: { id: uid() } }))[0] || null;
    },
    // La foto de alguien en grande (al ampliarla). Sin perfilId, la del coach. Sin la 047, null (se enseña la que hay)
    async fotoGrande(perfilId = null) {
      const f = misFotos(), clave = perfilId || 'coach';
      if (f.grandes.has(clave)) return f.grandes.get(clave);
      const g = (await b.rpc('foto_grande_de', perfilId ? { p_perfil: perfilId } : {}).catch(() => null)) || null;
      if (fotos === f && g) f.grandes.set(clave, g);
      return g;
    },
    // Los perfiles cuya «foto» aún es la de siempre (sin aligerar): el coach, los de todos; un atleta, el suyo. Sin la
    // 047, null (no hay dónde guardar la grande: no se toca nada)
    async fotosPorAligerar() {
      const filas = await b.select('perfiles', { nulo: ['foto_grande'], nonulo: ['foto'], cols: 'id,foto' }).catch(() => null);
      if (!filas) return null;
      // (y las que una versión antigua de la app haya vuelto a guardar enteras: se ven al pedir las de la lista)
      const f = misFotos();
      const mas = [...f.gordas].filter((id) => !filas.some((x) => x.id === id) && f.mapa.get(id)).map((id) => ({ id, foto: f.mapa.get(id) }));
      return [...filas, ...mas].filter((x) => fotoValida(x.foto, FOTO_MAX));
    },
    async guardarFotoLigera(perfilId, mini, grande) {
      if (!fotoValida(mini, FOTO_MINI_MAX) || !fotoValida(grande, FOTO_MAX)) throw new Error('La foto no es válida.');
      // (revisión de la 047) en la base, solo si la foto sigue siendo la que se leyó (si la quitó o la cambió, nada)
      if (b.modo === 'demo') return (await b.update('perfiles', { foto: mini, foto_grande: grande }, { eq: { id: perfilId } }))[0] || null;
      return b.rpc('aligerar_foto', { p_perfil: perfilId, p_mini: mini, p_grande: grande });
    },
    // El nombre propio (el coach: el que ven sus atletas en el chat y en las notificaciones)
    async cambiarNombre(nombre) {
      const n = String(nombre || '').trim().replace(/\s+/g, ' ');
      if (!n || n.length > 60) throw new Error('Escribe un nombre (hasta 60 letras).');
      return (await b.update('perfiles', { nombre: n }, { eq: { id: uid() } }))[0] || null;
    },
    // Registro de errores (v0.21): lo apunta la base a nombre de quien tiene la sesión; en la demo, nada
    async registrarError({ mensaje, pantalla = null, detalle = null, version = null, navegador = null }) {
      if (b.modo === 'demo' || !uid()) return;
      await b.rpc('registrar_error', { p_mensaje: mensaje, p_pantalla: pantalla, p_detalle: detalle, p_version: version, p_navegador: navegador });
    },
    // Los errores de los últimos días, con el nombre de quien los tuvo (solo el coach)
    async erroresApp({ limite = 200 } = {}) {
      const [errores, perfiles, atletas] = await Promise.all([
        b.select('errores_app', { order: [['creado_en', 'desc']], limit: limite }),
        b.select('perfiles', { cols: 'id,nombre,rol' }).catch(() => []),
        b.select('atletas', { cols: 'perfil_id,nombre' }).catch(() => []),
      ]);
      const P = porId(perfiles);
      const nombreDe = (id) => atletas.find((a) => a.perfil_id === id)?.nombre || (P[id]?.rol === 'coach' ? 'Tú' : P[id]?.nombre) || 'Alguien';
      return errores.map((e) => ({ ...e, quien: nombreDe(e.perfil_id) }));
    },
    async borrarErroresApp() {
      return b.delete('errores_app', { gte: { creado_en: '2000-01-01' } });
    },
    // (pulido 4) Cómo va la app en cada dispositivo (rendimiento.js): el resumen del día de este dispositivo, a la base.
    // Devuelve si se guardó. Sin la migración 049 no se guarda nada (y no se vuelve a intentar hasta abrir la app otra vez)
    async apuntarRendimiento({ dia, dispositivo, version = '', entorno = {}, datos = {} }) {
      if (!uid() || con049 === false) return false;
      try {
        await b.rpc('rendimiento_apuntar', { p_dispositivo: dispositivo, p_dia: dia, p_version: version, p_entorno: entorno, p_datos: datos });
        con049 = true;
        return true;
      } catch (e) { if (falta049(e)) con049 = false; return false; }
    },
    // Lo de todos los dispositivos en los últimos días (solo el coach), sin nombres: una fila por dispositivo y día.
    // null si falta la migración 049
    async rendimientoEquipo(dias = 14) {
      try { return (await b.rpc('rendimiento_resumen', { p_dias: dias })) || []; } catch (e) { if (falta049(e)) return null; throw e; }
    },
    async borrarRendimiento() { return b.rpc('rendimiento_borrar'); },
    // ------------------------------------------------------------ personalización (v0.104, migración 050)
    // Lo que el atleta elige (apodo, porqué, sus tres ejercicios, su música y su cumpleaños): null si no hay nada;
    // undefined sin la 050 (así «Lo tuyo» no sale). Se recuerda un minuto por cuenta (lo piden la bienvenida, la portada y Progreso).
    async personal() {
      const k = uid();
      if (personalMemo && personalMemo.k === k && Date.now() - personalMemo.t < 60000) return personalMemo.p;
      const p = b.rpc('personal_mio', {}).then((r) => r || null).catch((e) => { if (falta050(e)) return undefined; throw e; });
      personalMemo = { k, t: Date.now(), p };
      p.catch(() => { if (personalMemo?.p === p) personalMemo = null; });
      return p;
    },
    async guardarPersonal(datos) {
      const limpio = limpiarPersonal(datos);
      try {
        const r = await b.rpc('personal_guardar', { p_datos: limpio });
        personalMemo = { k: uid(), t: Date.now(), p: Promise.resolve(r || null) };
        return r || null;
      } catch (e) { if (falta050(e)) throw new Error('Esto aún no está disponible: tu coach tiene que poner al día la app'); throw e; }
    },
    // (personalización 3, tanda 9) las fechas en que le escribió el coach (los últimos 150 días), para «lo que le hace volver»
    async fechasMensajesCoach(atletaId) {
      const desde = sumarDias(hoyISO(), -150);
      const r = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, gte: { creado_en: `${desde}T00:00:00` }, order: [['creado_en', 'desc']], limit: 300, cols: 'creado_en,eliminado_en' }).catch(() => []);
      return r.filter((c) => !c.eliminado_en).map((c) => String(c.creado_en).slice(0, 10));
    },
    // (personalización 3, tanda 8; migración 070) la voz del coach en sus mensajes y el compañero afín
    async subirVozCoach(archivo, tipo = 'audio/webm') {
      const ext = /wav/.test(tipo) ? 'wav' : /ogg/.test(tipo) ? 'ogg' : /mp4|m4a/.test(tipo) ? 'm4a' : /mpeg|mp3/.test(tipo) ? 'mp3' : /aac/.test(tipo) ? 'aac' : 'webm';
      const ruta = `voz/${crypto.randomUUID()}.${ext}`;
      await b.storage.subir(ruta, archivo, tipo.split(';')[0], { bucket: 'coach-voz' }).catch((e) => {
        if (/bucket|not found|no existe/i.test(`${e?.message || ''}`)) throw new Error(AVISO_070);
        throw e;
      });
      return ruta;
    },
    async guardarAudioMensaje(momento, ruta, segundos) {
      try { await b.rpc('mensaje_coach_audio', { p_momento: momento, p_ruta: ruta, p_segundos: ruta ? Math.max(1, Math.min(120, Math.round(segundos || 1))) : null }); mensajesMemo = null; }
      catch (e) { if (/mensaje_coach_audio|PGRST202|42883|could not find|schema cache/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error(AVISO_070); throw e; }
    },
    // (v0.157) urlVozMensaje: urlVozCoach ya es la de las frases del coach (068, «voces-coach»)
    async urlVozMensaje(ruta) { return ruta ? b.storage.url(ruta, 3600, 'coach-voz') : null; },
    async afinesComunidad() { try { return (await b.rpc('comunidad_afines', {})) ?? null; } catch { return null; } },
    async buscoCompanero(si) {
      try { return await b.rpc('comunidad_busco_companero', { p_si: !!si }); }
      catch (e) { if (/comunidad_busco_companero|PGRST202|42883|could not find|schema cache/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error(AVISO_070); throw e; }
    },
    // (personalización 3, tanda 7) sus molestias del check-in (las últimas 100 semanas-zona), para su informe
    async molestiasAtleta(atletaId) {
      return b.select('molestias', { eq: { atleta_id: atletaId }, order: [['semana_inicio', 'desc']], limit: 100 });
    },
    // (personalización 3, tanda 6) lo obligatorio (prioridad alta) de unas sesiones: [{ sesion_id, nombre }]
    async obligatoriosDe(sesionIds = []) {
      if (!sesionIds.length) return [];
      const ses = await b.select('sesion_ejercicios', { in: { sesion_id: sesionIds }, order: [['orden', 'asc']] });
      const altas = ses.filter((x) => x.prioridad === 'alta');
      if (!altas.length) return [];
      const ej = porId(await b.select('ejercicios', { in: { id: unicos(altas.map((x) => x.ejercicio_id)) }, cols: 'id,nombre' }));
      return altas.map((x) => ({ sesion_id: x.sesion_id, nombre: ej[x.ejercicio_id]?.nombre || 'Ejercicio' }));
    },
    // (personalización 3; migración 069) su agenda de vida y su manual de instrucciones
    async agenda(atletaId = null, { desde = null, hasta = null } = {}) {
      try { return (await b.rpc('agenda_lista', { p_atleta: atletaId, p_desde: desde, p_hasta: hasta })) || []; } catch (e) { if (falta069(e)) return null; throw e; }
    },
    async guardarAgenda(atletaId, datos) {
      try { const r = await b.rpc('agenda_guardar', { p_atleta: atletaId, p_datos: datos }); avisarAgenda(); return r; } catch (e) { if (falta069(e)) throw new Error(AVISO_069); throw e; }
    },
    async borrarAgenda(id) {
      try { await b.rpc('agenda_borrar', { p_id: id }); avisarAgenda(); } catch (e) { if (falta069(e)) throw new Error(AVISO_069); throw e; }
    },
    async responderAgenda(id, respuesta, nota = null) {
      try { const r = await b.rpc('agenda_responder', { p_id: id, p_respuesta: respuesta, p_nota: nota }); avisarAgenda(); return r; } catch (e) { if (falta069(e)) throw new Error(AVISO_069); throw e; }
    },
    async guardarManual(datos) {
      try {
        const r = await b.rpc('personal_manual_guardar', { p_datos: datos });
        personalMemo = { k: uid(), t: Date.now(), p: Promise.resolve(r || null) };
        try { globalThis.dispatchEvent?.(new Event('fbe-personal')); } catch { /* */ }
        return r;
      } catch (e) { if (falta069(e)) throw new Error(AVISO_069); throw e; }
    },
    // (personalización 2, migración 066) cómo le hablamos (género y tono) y su meta con fecha: solo esas claves
    async guardarTrato(datos) {
      const permitidas = ['genero', 'tono', 'meta_nombre', 'meta_fecha', 'meta_cifra', 'meta_unidad'];
      const limpio = Object.fromEntries(Object.entries(datos || {}).filter(([k]) => permitidas.includes(k)).map(([k, v]) => [k, v === '' || v === undefined ? null : v]));
      try {
        const r = await b.rpc('personal_ajustes_guardar', { p_datos: limpio });
        personalMemo = { k: uid(), t: Date.now(), p: Promise.resolve(r || null) };
        // (personalización 2) que lo vean ya Hoy, la portada y la bienvenida
        try { globalThis.dispatchEvent?.(new Event('fbe-personal')); } catch { /* */ }
        return r || null;
      } catch (e) {
        if (falta050(e) || /personal_ajustes_guardar|PGRST202|42883|could not find|schema cache/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error('Esto aún no está disponible: tu coach tiene que poner al día la app (migración 066)');
        throw e;
      }
    },
    // Lo de cada atleta, para el coach ([{ atleta_id, apodo, porque, favoritos, musica_url, cumple_mes, cumple_dia }])
    async personalAtletas() {
      // (se recuerda un minuto, como los mensajes del coach: la lista de Atletas lo pide cada vez que se vuelve a ella)
      const k = uid();
      if (personalAtletasMemo && personalAtletasMemo.k === k && Date.now() - personalAtletasMemo.t < 60000) return personalAtletasMemo.p;
      const p = b.rpc('personal_atletas', {}).then((r) => r || []).catch((e) => { if (falta050(e)) return []; throw e; });
      personalAtletasMemo = { k, t: Date.now(), p };
      p.catch(() => { if (personalAtletasMemo?.p === p) personalAtletasMemo = null; });
      return p;
    },
    // Los mensajes del coach para cada momento ([{ momento, texto }]); se recuerdan un minuto
    async mensajesCoach() {
      const k = uid();
      if (mensajesMemo && mensajesMemo.k === k && Date.now() - mensajesMemo.t < 60000) return mensajesMemo.p;
      const p = b.rpc('mensajes_coach', {}).then((r) => (Array.isArray(r) ? r : [])).catch((e) => { if (falta050(e)) return []; throw e; });
      mensajesMemo = { k, t: Date.now(), p };
      p.catch(() => { if (mensajesMemo?.p === p) mensajesMemo = null; });
      return p;
    },
    async guardarMensajeCoach(momento, texto) {
      if (!MOMENTO_VALIDO.has(momento)) throw new Error('Momento no válido');
      const t = String(texto ?? '').trim();
      if (t.length > LIMITES.mensaje) throw new Error(`Como mucho ${LIMITES.mensaje} caracteres`);
      try { await b.rpc('mensaje_coach_guardar', { p_momento: momento, p_texto: t }); } catch (e) {
        // (v0.155) un momento nuevo (066/067) en una base que aún no lo tiene: que lo diga claro
        if (/Momento no v\u00e1lido|mensajes_coach_momento_check|check constraint/i.test(`${e?.message || ''}`)) throw new Error('Este momento aún no está disponible: falta ejecutar en Supabase las migraciones 066 y 067');
        if (falta050(e)) throw new Error('Esto aún no está disponible: falta poner al día la base (migración 050)'); throw e; }
      mensajesMemo = null;
    },
    // La música (050): cada vez que abre su música desde una sesión suma una al mes (para «Tu mes» y «Tu año»)
    async musicaAbierta() {
      try { await b.rpc('personal_musica_abierta', {}); personalMemo = null; } catch { /* sin la 050 o sin conexión: no se cuenta */ }
    },
    // Lo que el coach enlazó para esa sesión: lo general y lo de esa sesión y ese bloque ({ clave: url }; sin la 050, {})
    async musicaPara(sesionId = null, bloqueId = null) {
      const k = `${uid()}:${sesionId || ''}:${bloqueId || ''}`;
      const ya = musicaMemo.get(k);
      if (ya && Date.now() - ya.t < 60000) return ya.p;
      const p = b.rpc('musica_para', { p_sesion: sesionId || null, p_bloque: bloqueId || null }).then((r) => (r && typeof r === 'object' ? r : {})).catch((e) => { if (falta050(e)) return {}; throw e; });
      musicaMemo.set(k, { t: Date.now(), p });
      p.catch(() => musicaMemo.delete(k));
      return p;
    },
    // Todo lo enlazado (solo el coach); sin la 050, null
    async musicaCoach() {
      const k = `${uid()}:lista`;
      const ya = musicaMemo.get(k);
      if (ya && Date.now() - ya.t < 60000) return ya.p;
      const p = b.rpc('musica_coach_lista', {}).then((r) => (r && typeof r === 'object' ? r : {})).catch((e) => { if (falta050(e)) return null; throw e; });
      musicaMemo.set(k, { t: Date.now(), p });
      p.catch(() => musicaMemo.delete(k));
      return p;
    },
    async guardarMusicaCoach(clave, url) {
      if (!claveValida(clave)) throw new Error('No se puede enlazar ahí');
      const u = String(url ?? '').trim();
      if (u && !urlMusica(u)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      try { await b.rpc('musica_coach_guardar', { p_clave: clave, p_url: u ? urlMusica(u) : '' }); } catch (e) {
        // (072) las claves nuevas (fases, test, pódcast) necesitan la 072
        if (/^(fase:|test$|podcast$)/.test(clave) && /musica_coach_valida|Clave no v/i.test(`${e?.message || ''}`)) throw new Error(AVISO_072);
        if (falta050(e)) throw new Error('Esto aún no está disponible: falta poner al día la base (migración 050)'); throw e;
      }
      musicaMemo = new Map();
    },
    // ------------------------------------------------------------ (música 3, migración 072)
    // Sus listas con etiqueta y sus himnos (solo esas claves; lo demás de lo suyo no se toca)
    async guardarMusicaPersonal(datos) {
      const limpio = {};
      if ('musica_listas' in datos) limpio.musica_listas = (datos.musica_listas || []).map((l) => ({ url: urlMusica(l.url) || '', etiqueta: l.etiqueta }));
      for (const k of ['himno_ultima_url', 'himno_vuelta_url']) if (k in datos) limpio[k] = String(datos[k] ?? '').trim() ? urlMusica(datos[k]) || String(datos[k]).trim() : null;
      try {
        const r = await b.rpc('personal_musica_guardar', { p_datos: limpio });
        personalMemo = { k: uid(), t: Date.now(), p: Promise.resolve(r || null) };
        try { globalThis.dispatchEvent?.(new Event('fbe-personal')); } catch { /* */ }
        return r || null;
      } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // ------------------------------------------------------------ (perfil 4, migración 073)
    // Lo que evita (con su motivo) y su material de casa y de viaje: solo esas claves; lo demás de lo suyo no se toca
    async guardarPerfil4(datos) {
      const limpio = {};
      if ('evitados' in datos) limpio.evitados = (datos.evitados || []).map((x) => ({ ejercicio_id: x.ejercicio_id, motivo: x.motivo }));
      if ('material' in datos) {
        const m = datos.material || {};
        limpio.material = {};
        for (const l of ['casa', 'viaje']) if (Array.isArray(m[l])) limpio.material[l] = [...new Set(m[l])];
        if (m.mancuernas_kg != null && m.mancuernas_kg !== '') limpio.material.mancuernas_kg = Number(m.mancuernas_kg);
      }
      try {
        let r;
        try { r = await b.rpc('personal_perfil4_guardar', { p_datos: limpio }); } catch (e) {
          // (3/12/2026) sin la 121, la base no conoce «No lo noto»: se guarda como «No me gusta»
          if (!/con su motivo/i.test(`${e?.message || ''}`) || !(limpio.evitados || []).some((x) => x.motivo === 'no_noto')) throw e;
          r = await b.rpc('personal_perfil4_guardar', { p_datos: { ...limpio, evitados: limpio.evitados.map((x) => (x.motivo === 'no_noto' ? { ...x, motivo: 'gusto' } : x)) } });
        }
        personalMemo = { k: uid(), t: Date.now(), p: Promise.resolve(r || null) };
        personalAtletasMemo = null;
        try { globalThis.dispatchEvent?.(new Event('fbe-personal')); } catch { /* */ }
        return r || null;
      } catch (e) { if (falta073(e)) throw new Error(AVISO_073); throw e; }
    },
    // Su rincón de ánimo (solo él): [{ id, tipo, ref_id, texto, autor, creado_en, fijado_en }]; sin la 073, null
    async animoMios() {
      try { const r = await b.rpc('animo_mios', {}); return Array.isArray(r) ? r : []; } catch (e) { if (falta073(e)) return null; throw e; }
    },
    // Fijar (o soltar) un mensaje: 'chat' (de su coach) o 'comunidad' (un comentario de un compañero en una publicación suya)
    async fijarAnimo(tipo, id, fijar = true) {
      try { return await b.rpc('animo_fijar', { p_tipo: tipo, p_id: id, p_fijar: !!fijar }); } catch (e) { if (falta073(e)) throw new Error(AVISO_073); throw e; }
    },
    // La foto de portada de un perfil (sin perfil, la propia): su dirección, o null; sin la 073, undefined
    async portadaFoto(perfilId = null) {
      let ruta;
      try { ruta = await b.rpc('portada_de', perfilId ? { p_perfil: perfilId } : {}); } catch (e) { if (falta073(e)) return undefined; throw e; }
      if (Array.isArray(ruta)) ruta = ruta[0]?.portada_de ?? ruta[0] ?? null;
      if (!ruta || typeof ruta !== 'string') return null;
      return b.storage.url(ruta, 3600, 'portadas').catch(() => null);
    },
    // Pone su portada: la sube a su carpeta del bucket «portadas» (JPEG ya recortado) y la apunta; la anterior se encola
    async ponerPortadaFoto(blob) {
      if (!blob || blob.size > 614400 || !/^image\/(jpeg|webp)$/.test(blob.type || '')) throw new Error('La foto no es válida. Prueba con otra.');
      const ruta = `${uid()}/${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
      try { await b.storage.subir(ruta, blob, blob.type, { bucket: 'portadas' }); } catch (e) { if (falta073(e)) throw new Error(AVISO_073); throw e; }
      try { await b.rpc('portada_poner', { p_ruta: ruta }); } catch (e) {
        await b.storage.borrar([ruta], 'portadas').catch(() => {});
        if (falta073(e)) throw new Error(AVISO_073); throw e;
      }
      return b.storage.url(ruta, 3600, 'portadas').catch(() => null);
    },
    async quitarPortadaFoto() {
      try { await b.rpc('portada_quitar', {}); } catch (e) { if (falta073(e)) throw new Error(AVISO_073); throw e; }
    },
    // Abre una música desde la app (en una sesión, si se sabe): para «Lo batiste con…» y «Lo que más te acompaña»
    async musicaAbiertaLista(url, sesionId = null) {
      const u = urlMusica(url);
      if (!u) return;
      try { await b.rpc('musica_abierta_lista', { p_url: u, p_sesion: sesionId || null }); } catch { /* sin la 072 o sin conexión: no se apunta */ }
    },
    // La música de unas sesiones ({ sesion_id: url }); sin la 072, {}
    async musicaDeSesiones(ids) {
      const l = unicos((ids || []).filter(Boolean)).slice(0, 400);
      if (!l.length) return {};
      try { const r = await b.rpc('musica_de_sesiones', { p_ids: l }); return r && typeof r === 'object' ? r : {}; } catch (e) { if (falta072(e)) return {}; throw e; }
    },
    // Lo que más abre en esos meses ([{ url, n }]); sin la 072, []
    async musicaMasAbierta(desde, hasta, atletaId = null, limite = 5) {
      try { const r = await b.rpc('musica_mas_abierta', { p_desde: desde, p_hasta: hasta, p_atleta: atletaId || null, p_limite: limite }); return Array.isArray(r) ? r : []; } catch (e) { if (falta072(e)) return []; throw e; }
    },
    // (coach) la música de las sesiones y del bloque viaja al copiarlos; sin la 072, nada (no corta la copia)
    async copiarMusica(pares = [], bloqueDe = null, bloqueA = null) {
      if (!pares.length && !(bloqueDe && bloqueA)) return 0;
      try { const n = await b.rpc('musica_copiar', { p_pares: pares, p_bloque_de: bloqueDe, p_bloque_a: bloqueA }); musicaMemo = new Map(); return n || 0; } catch { return 0; }
    },
    async bibliotecaMusica() {
      try { const r = await b.rpc('musica_biblioteca', {}); return Array.isArray(r) ? r : []; } catch (e) { if (falta072(e)) return null; throw e; }
    },
    async guardarBibliotecaMusica(d) {
      try { return await b.rpc('musica_biblioteca_guardar', { p_datos: { ...d, url: urlMusica(d.url) || String(d.url || '').trim() } }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    async borrarBibliotecaMusica(id) {
      try { await b.rpc('musica_biblioteca_borrar', { p_id: id }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // (coach) qué música funciona desde un mes («AAAA-MM»): { listas: [{ url, n, atletas }], sesiones, con_musica }; sin la 072, null
    async usoMusicaCoach(desde) {
      try { return await b.rpc('musica_coach_uso', { p_desde: desde }); } catch (e) { if (falta072(e)) return null; throw e; }
    },
    // Lo que suena en el equipo; sin la 072, null (no sale)
    async cancionesEquipo() {
      try { const r = await b.rpc('comunidad_canciones', {}); return Array.isArray(r) ? r : []; } catch (e) { if (falta072(e)) return null; throw e; }
    },
    async guardarCancionEquipo(url) {
      const u = String(url ?? '').trim();
      if (u && !urlMusica(u)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      try { await b.rpc('comunidad_cancion_guardar', { p_url: u ? urlMusica(u) : null }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // El reto musical de este mes (o null: sin reto, o sin la 072)
    async retoMusical() {
      try { return (await b.rpc('comunidad_reto_musical', {})) || null; } catch (e) { if (falta072(e)) return null; throw e; }
    },
    async guardarRetoMusical(mes, tema) {
      try { await b.rpc('musica_reto_guardar', { p_mes: mes, p_tema: tema ?? '' }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    async cancionRetoMusical(url) {
      const u = String(url ?? '').trim();
      if (u && !urlMusica(u)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      try { await b.rpc('comunidad_reto_cancion', { p_url: u ? urlMusica(u) : null }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    async votarRetoMusical(perfilId) {
      try { await b.rpc('comunidad_reto_votar', { p_perfil: perfilId || null }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // Las listas de sus parejas de racha ([{ id, otro, url }]); sin la 072, []
    async listasCompaneros() {
      try { const r = await b.rpc('comunidad_listas_companeros', {}); return Array.isArray(r) ? r : []; } catch (e) { if (falta072(e)) return []; throw e; }
    },
    async guardarListaCompanero(id, url) {
      const u = String(url ?? '').trim();
      if (u && !urlMusica(u)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      try { await b.rpc('comunidad_companero_lista', { p_id: id, p_url: u ? urlMusica(u) : null }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // ------------------------------------------------------------ la parte social del equipo (tanda «social», migración 053)
    // ¿Está la 053? true / false / null (no se sabe: un corte). Como comunidad041
    async comunidad053() {
      if (!api._v053) {
        const pr = (async () => {
          try { await b.rpc('comunidad_companero_semana', {}); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/comunidad_companero_semana|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return false;
            return null;
          }
        })();
        api._v053 = pr;
        pr.then((x) => { if (x == null && api._v053 === pr) api._v053 = null; });
      }
      return api._v053;
    },
    // (113) ¿Está la 113 (la comunidad a tu medida)? true / false / null (no se sabe: un corte). Sonda: comunidad_113(), que no hace nada
    async comunidad113() { return sondaComunidad(113); },
    // (114) ¿Está la 114 (la segunda tanda de la comunidad)? Como la de la 113
    async comunidad114() { return sondaComunidad(114); },
    // Mis ajustes sociales: { cumple, ausencia } → { cumple_equipo, ver_ausencia }
    async ajustesSociales({ cumple = null, ausencia = null } = {}) {
      return b.rpc('comunidad_social_ajustes', { p_cumple: cumple, p_ausencia: ausencia }).catch(falta053);
    },
    // Los cumpleaños de hoy en el equipo (de quien lo enciende). [] sin la 053
    async cumplesComunidad() {
      return (await b.rpc('comunidad_cumples', {}).catch(() => [])) || [];
    },
    // Quién ha dicho cuándo entrena (hoy y mañana); [] sin la 053
    async intencionesComunidad() {
      return ((await b.rpc('comunidad_intenciones', {}).catch(() => [])) || []).map((x) => ({ ...x, hora: x.hora ? String(x.hora).slice(0, 5) : null }));
    },
    // «Hoy entreno a las…»: { fecha, hora, nota } (null: quitarlo)
    async decirIntencion(i) {
      if (!i) { await b.rpc('comunidad_intencion', { p_fecha: null, p_hora: null, p_nota: null }).catch(falta053); return null; }
      const r = await b.rpc('comunidad_intencion', { p_fecha: i.fecha, p_hora: i.hora || null, p_nota: String(i.nota || '').trim() || null }).catch(falta053);
      return r ? { ...r, hora: r.hora ? String(r.hora).slice(0, 5) : null } : null;
    },
    // Los duelos: míos (o todos, el coach)
    async duelosMios(todos = false) {
      return (await b.rpc('comunidad_duelos_mios', { p_todos: !!todos }).catch(() => [])) || [];
    },
    async proponerDuelo(perfilId, proxima = false) { return b.rpc('comunidad_duelo_proponer', { p_para: perfilId, p_proxima: !!proxima }).catch(falta053); },
    async responderDuelo(id, acepta) { return b.rpc('comunidad_duelo_responder', { p_id: id, p_acepta: !!acepta }).catch(falta053); },
    async retirarDuelo(id) { return b.rpc('comunidad_duelo_retirar', { p_id: id }).catch(falta053); },
    // Los padrinos: { puedo, vigentes: [...], sin_padrino: [...] } (null sin la 053)
    async padrinosComunidad() {
      return (await b.rpc('comunidad_padrinos_lista', {}).catch(() => null)) || null;
    },
    async apadrinar(perfilId) { return b.rpc('comunidad_apadrinar', { p_nuevo: perfilId }).catch(falta053); },
    async quitarPadrino(perfilId = null) { return b.rpc('comunidad_padrino_quitar', { p_nuevo: perfilId }).catch(falta053); },
    // El compañero de la semana: { semana, elegidos, mi_voto, votos, mis_veces } (null sin la 053)
    async companeroSemana() {
      return (await b.rpc('comunidad_companero_semana', {}).catch(() => null)) || null;
    },
    async votarCompanero(perfilId) { return b.rpc('comunidad_votar_companero', { p_para: perfilId }).catch(falta053); },
    // La huella en el equipo (la mía o la de alguien de dentro); null sin la 053
    async huellaComunidad(perfilId = null) {
      return (await b.rpc('comunidad_huella', perfilId ? { p_perfil: perfilId } : {}).catch(() => null)) || null;
    },
    // Quién lleva 5 días o más sin entrenar (de quien lo enciende); [] sin la 053
    async sinEntrenarComunidad() {
      return (await b.rpc('comunidad_sin_entrenar', {}).catch(() => [])) || [];
    },
    // Las fotos del muro para el álbum (hasta 300 publicaciones con foto, las más recientes); [] si no se ve
    async fotosAlbum() {
      const con043 = (await api.comunidad043()) === true;
      const filas = await b.select('comunidad_posts', { neq: { tipo: 'momento' }, order: [['creado_en', 'desc']], limit: 300, cols: con043 ? 'id,autor_id,tipo,creado_en,foto_ruta,fotos' : 'id,autor_id,tipo,creado_en,foto_ruta' }).catch(() => []);
      const conFoto = filas.filter((x) => x.foto_ruta || (Array.isArray(x.fotos) && x.fotos.length));
      if (!conFoto.length) return [];
      const personas = await api.personasComunidad();
      return conFoto.map((x) => ({ ...x, autor: personas[x.autor_id] || { nombre: 'Alguien del equipo' }, fotos: fotosDe(x) }));
    },

    // (v0.133) ¿Está la 055 (el recetario del equipo)? Sonda: recetas_favoritas (cada uno lee las suyas; el coach, todas)
    async recetario055() {
      if (!api._v055) {
        const pr = b.select('recetas_favoritas', { cols: 'receta_id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v055 = pr;
        pr.then((x) => { if (x == null && api._v055 === pr) api._v055 = null; });
      }
      return api._v055;
    },
    // (3/12/2026) ¿Está la 119 (el cuestionario completo de FBE Equipo y lo leído de «Entrenar con cabeza»)? Sonda:
    // conceptos_leidos (cada uno lee las suyas; el coach, todas)
    async equipo119() {
      if (!api._v119) {
        const pr = b.select('conceptos_leidos', { cols: 'concepto', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v119 = pr;
        pr.then((x) => { if (x == null && api._v119 === pr) api._v119 = null; });
      }
      return api._v119;
    },
    // (3/12/2026) ¿Está la 120 («Tengo la tensión alta» en las preguntas de salud)? Sonda: cuestionario_otras_validas, que
    // puede llamar cualquiera con sesión
    async tension120() {
      if (!api._v120) {
        const pr = b.rpc('cuestionario_otras_validas', { p_otras: ['tension_alta'] }).then((r) => r === true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883|42P01/i.test(m) ? false : null;
        });
        api._v120 = pr;
        pr.then((x) => { if (x == null && api._v120 === pr) api._v120 = null; });
      }
      return api._v120;
    },
    // ------------------------------------------------------------ la carrera (v0.133, migración 056)
    // ¿Está la 056? true / false / null (no se sabe). Sonda: carrera_recetas (el atleta la lee vacía, sin error)
    // (v0.141) ¿Tiene la base el modo reloj (058)? reloj_mio existe (aunque sea coach: entonces da null)
    async reloj058() {
      if (!api._v058) {
        const pr = api.reloj().then((r) => r !== undefined).catch(() => null);
        api._v058 = pr;
        pr.then((x) => { if (x == null && api._v058 === pr) api._v058 = null; });
      }
      return api._v058;
    },
    async carrera056() {
      if (!api._v056) {
        const pr = b.select('carrera_recetas', { cols: 'id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v056 = pr;
        pr.then((x) => { if (x == null && api._v056 === pr) api._v056 = null; });
      }
      return api._v056;
    },
    // Todo lo de carrera de un atleta: su perfil (zonas y plan), sus carreras, las semanas del plan y las revisiones
    async carrera(atletaId) {
      if ((await api.carrera056().catch(() => null)) === false) return { falta056: true, perfil: null, eventos: [], semanas: [], revisiones: [] };
      const [perfil, eventos, semanas, revisiones] = await Promise.all([
        b.select('carrera_atleta', { eq: { atleta_id: atletaId } }).then((x) => x[0] || null),
        b.select('carrera_eventos', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }),
        b.select('carrera_semanas', { eq: { atleta_id: atletaId }, order: [['lunes', 'asc']] }),
        b.select('carrera_revisiones', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }),
      ]).catch(falta056);
      // Lo hecho de carrera desde que empezó el plan (o las 12 últimas semanas): para los km de cada semana y su registro
      const hoy = hoyISO();
      const desde = [perfil?.plan_inicio, semanas[0]?.lunes, sumarDias(lunesDe(hoy), -7 * 11)].filter(Boolean).sort()[0];
      let hechas = [];
      try {
        const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
        const ws = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
        hechas = ws.length ? (await b.select('sesiones', { in: { semana_id: ws.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde },
          cols: 'id,nombre,tipo,fecha_realizada,completada,cardio,cardio_hecho,rpe_sesion,nota_atleta' }))
          .filter((x) => cardioHechoValido(x.cardio_hecho) && x.cardio_hecho.modalidad === 'carrera')
          .sort((x, y) => (x.fecha_realizada < y.fecha_realizada ? 1 : -1)) : [];
      } catch { hechas = []; }
      // (v0.218) si su carrera va por calendario (microciclos): el editor lo dice en lugar de «Añadir las sesiones de carrera»
      const { carril } = await ritmoDe(atletaId).catch(() => ({ carril: false }));
      // (v0.228, 089) sus mañanas siguientes de las 8 últimas semanas (sin la 089, ninguna; falta089 lo dice)
      const v089 = await api.carrera089().catch(() => null);
      const mananas = v089 ? await b.select('carrera_mananas', { eq: { atleta_id: atletaId }, gte: { fecha: sumarDias(hoy, -56) }, order: [['fecha', 'desc']] }).catch(() => []) : [];
      return { perfil, eventos, semanas, revisiones, hechas, carril, mananas, falta089: v089 === false };
    },
    async guardarCarreraPerfil(atletaId, datos) {
      const { perfil, error } = limpiarPerfilCarrera(datos);
      if (error) throw new Error(error);
      return (await b.upsert('carrera_atleta', [{ ...perfil, atleta_id: atletaId }], 'atleta_id').catch(falta056))[0];
    },
    // (v0.228, 089) ¿Está la 089 (la ficha de salud para correr y la mañana siguiente)?
    // (v0.232) ¿Está la 091 (FBE Esencial)? La columna modalidad de atletas (cualquiera con sesión ve, al menos, la suya)
    async esencial091() {
      if (!api._v091) {
        const pr = b.select('atletas', { cols: 'id,modalidad', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /modalidad|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42703/i.test(m) ? false : null;
        });
        api._v091 = pr;
        pr.then((x) => { if (x == null && api._v091 === pr) api._v091 = null; });
      }
      return api._v091;
    },
    // (v0.234) ¿Está la 093 (la comida de FBE Esencial)? La columna tca de cuestionarios (el atleta ve el suyo; el coach, todos)
    async esencial093() {
      if (!api._v093) {
        const pr = b.select('cuestionarios', { cols: 'atleta_id,tca', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /tca|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42703/i.test(m) ? false : null;
        });
        api._v093 = pr;
        pr.then((x) => { if (x == null && api._v093 === pr) api._v093 = null; });
      }
      return api._v093;
    },
    async carrera089() {
      if (!api._v089) {
        const pr = b.select('carrera_mananas', { cols: 'id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v089 = pr;
        pr.then((x) => { if (x == null && api._v089 === pr) api._v089 = null; });
      }
      return api._v089;
    },
    // (v0.228, R44) La ficha de salud para correr (solo la cambia el coach). Sin el consentimiento de salud del atleta, la base
    // no la guarda: { fila, sinConsentimiento }
    async guardarCarreraSalud(atletaId, datos = {}) {
      if ((await api.carrera089().catch(() => null)) === false) throw new Error('Falta la migración 089 en la base: pídesela a quien la lleva.');
      const fecha = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? x : null);
      const fila = { atleta_id: atletaId, salud_riesgo: datos.salud_riesgo === true, salud_visto_bueno: datos.salud_riesgo === true ? fecha(datos.salud_visto_bueno) : null,
        farmaco_pulso: datos.farmaco_pulso === true, farmaco_cambio: datos.farmaco_pulso === true ? fecha(datos.farmaco_cambio) : null, prudente: datos.prudente === true };
      const r = (await b.upsert('carrera_atleta', [fila], 'atleta_id'))[0] || null;
      const sinConsentimiento = !!r && (fila.salud_riesgo || fila.farmaco_pulso || fila.prudente) && r.salud_riesgo == null && r.farmaco_pulso == null && r.prudente == null;
      return { fila: r, sinConsentimiento };
    },
    // (v0.228, R45) La mañana siguiente, la del propio atleta (una por mañana: si ya la tiene, se cambia)
    async guardarManana(atletaId, datos = {}) {
      const { manana, error } = limpiarManana(datos);
      if (error) throw new Error(error);
      return (await b.upsert('carrera_mananas', [{ ...manana, atleta_id: atletaId }], 'atleta_id,fecha'))[0] || null;
    },
    async guardarCarreraEvento(atletaId, datos, id = null) {
      const { evento, error } = limpiarEventoCarrera(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('carrera_eventos', evento, { eq: { id } }).catch(falta056))[0];
      return (await b.insert('carrera_eventos', [{ ...evento, atleta_id: atletaId }]).catch(falta056))[0];
    },
    async borrarCarreraEvento(id) { return b.delete('carrera_eventos', { eq: { id } }).catch(falta056); },
    // (v0.230, 090) El resultado de una carrera que ya ha sido: el atleta, de las suyas (hasta 60 días después); el coach, de
    // cualquiera. resultado: «1:52:30» o «48:10» (vacío, lo quita). Sin la 090: { falta090: true }
    async ponerResultadoCarrera(eventoId, { resultado = '', nota = '' } = {}) {
      const txt = String(resultado ?? '').trim();
      const seg = txt ? leerTiempo(txt) : null;
      if (txt && !seg) throw new Error('El tiempo se escribe como 1:52:30 o 48:10.');
      try {
        return await b.rpc('carrera_resultado_poner', { p_evento: eventoId, p_seg: seg, p_nota: String(nota ?? '').trim().slice(0, 500) || null });
      } catch (e) {
        const m = `${e?.message || ''} ${e?.code || ''}`;
        if (/carrera_resultado_poner/.test(m) && /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return { falta090: true };
        throw e;
      }
    },
    // (v0.218) si es la semana en curso y su carrera va por calendario, lo que tiene puesto se pone al día con el plan
    async guardarCarreraSemana(atletaId, datos) {
      const { semana, error } = limpiarSemanaCarrera(datos);
      if (error) throw new Error(error);
      const r = (await b.upsert('carrera_semanas', [{ ...semana, atleta_id: atletaId }], 'atleta_id,lunes').catch(falta056))[0];
      if (semana.lunes === lunesDe(hoyISO())) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    // (v0.221) Muchas semanas a la vez (el asistente de plan, «Rehacer desde aquí», «Repetir esta semana»): se limpian como
    // una a una y van en una sola escritura; con borrarDesde, las que ya tenía desde ese lunes y no están en la lista se
    // quitan (el plan nuevo las sustituye). Si entre ellas está la semana en curso, lo de esa semana se pone al día.
    async guardarSemanasCarrera(atletaId, lista = [], { borrarDesde = null } = {}) {
      const limpias = [];
      for (const x of lista) {
        const { semana, error } = limpiarSemanaCarrera(x);
        if (error) throw new Error(`Semana del ${x?.lunes || '?'}: ${error}`);
        limpias.push({ ...semana, atleta_id: atletaId });
      }
      if (!limpias.length && !borrarDesde) return [];
      const lunesNuevos = new Set(limpias.map((s) => s.lunes));
      if (borrarDesde) {
        const tenia = await b.select('carrera_semanas', { eq: { atleta_id: atletaId }, gte: { lunes: lunesDe(borrarDesde) }, cols: 'lunes' }).catch(falta056);
        const fuera = tenia.map((s) => s.lunes).filter((l) => !lunesNuevos.has(l));
        if (fuera.length) await b.delete('carrera_semanas', { eq: { atleta_id: atletaId }, in: { lunes: fuera } }).catch(falta056);
      }
      const r = limpias.length ? await b.upsert('carrera_semanas', limpias, 'atleta_id,lunes').catch(falta056) : [];
      const esta = lunesDe(hoyISO());
      if (lunesNuevos.has(esta) || (borrarDesde && lunesDe(borrarDesde) <= esta)) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    // (v0.222) El panel de corredores: de cada atleta con la carrera encendida, lo de esta semana frente a su plan, sus
    // semáforos, su próxima carrera y sus avisos (logica/carrera-avisos.js). Todo de una vez, con lo de las 4 últimas semanas.
    async panelCorredores() {
      if ((await api.carrera056().catch(() => null)) === false) return [];
      const yo = uid();
      const atletas = (await b.select('atletas', { eq: { carrera: true }, order: [['nombre', 'asc']] })).filter((a) => a.entrenamiento !== false && (!yo || a.perfil_id !== yo));
      if (!atletas.length) return [];
      const ids = atletas.map((a) => a.id);
      const hoy = hoyISO();
      const desde = sumarDias(lunesDe(hoy), -21);
      const [semanas, eventos, bloques, mananas] = await Promise.all([
        b.select('carrera_semanas', { in: { atleta_id: ids }, gte: { lunes: desde } }).catch(() => []),
        b.select('carrera_eventos', { in: { atleta_id: ids }, gte: { fecha: hoy } }).catch(() => []),
        b.select('bloques', { in: { atleta_id: ids }, eq: { es_plantilla: false }, cols: 'id,atleta_id' }).catch(() => []),
        // (v0.228, 089) las mañanas siguientes de las dos últimas semanas (para sus avisos)
        api.carrera089().catch(() => null).then((v) => (v ? b.select('carrera_mananas', { in: { atleta_id: ids }, gte: { fecha: sumarDias(hoy, -14) } }).catch(() => []) : [])),
      ]);
      const ws = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id' }).catch(() => []) : [];
      const ses = ws.length ? await b.select('sesiones', { in: { semana_id: ws.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde }, cols: 'id,semana_id,fecha_realizada,completada,cardio,cardio_hecho' }).catch(() => []) : [];
      const deBloque = new Map(bloques.map((x) => [x.id, x.atleta_id]));
      const deSemana = new Map(ws.map((w) => [w.id, deBloque.get(w.bloque_id)]));
      return atletas.map((a) => ({
        atleta: { id: a.id, nombre: a.nombre },
        ...resumenCorredor({ semanas: semanas.filter((s) => s.atleta_id === a.id), eventos: eventos.filter((e) => e.atleta_id === a.id), hoy, mananas: mananas.filter((m) => m.atleta_id === a.id),
          hechas: ses.filter((s) => deSemana.get(s.semana_id) === a.id && cardioHechoValido(s.cardio_hecho) && s.cardio_hecho.modalidad === 'carrera') }),
      }));
    },
    async borrarCarreraSemana(atletaId, lunes) {
      const r = await b.delete('carrera_semanas', { eq: { atleta_id: atletaId, lunes } }).catch(falta056);
      if (lunes === lunesDe(hoyISO())) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    async guardarCarreraRevision(atletaId, datos, id = null) {
      const { revision, error } = limpiarRevisionCarrera(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('carrera_revisiones', revision, { eq: { id } }).catch(falta056))[0];
      return (await b.insert('carrera_revisiones', [{ ...revision, atleta_id: atletaId }]).catch(falta056))[0];
    },
    async borrarCarreraRevision(id) { return b.delete('carrera_revisiones', { eq: { id } }).catch(falta056); },
    // La biblioteca de sesiones de calidad del coach
    async carreraRecetas() { return b.select('carrera_recetas', { order: [['orden', 'asc'], ['nombre', 'asc']] }).catch(falta056); },
    async guardarCarreraReceta({ nombre, pauta }, id = null) {
      const n = String(nombre ?? '').trim().slice(0, 80);
      if (!n) throw new Error('Ponle nombre a la sesión de la biblioteca.');
      if (!pauta || !cardioValido(pauta) || !Array.isArray(pauta.partes) || !pauta.partes.length) throw new Error('Para guardarla en la biblioteca, la sesión necesita sus partes.');
      try {
        if (id) return (await b.update('carrera_recetas', { nombre: n, pauta }, { eq: { id } }))[0];
        const ult = await b.select('carrera_recetas', { cols: 'orden', order: [['orden', 'desc']], limit: 1 });
        return (await b.insert('carrera_recetas', [{ nombre: n, pauta, orden: (ult[0]?.orden || 0) + 1 }]))[0];
      } catch (e) {
        if (duplicado(e)) throw new Error(`Ya tienes en la biblioteca una sesión que se llama «${n}». Cámbiale el nombre.`);
        return falta056(e);
      }
    },
    async borrarCarreraReceta(id) { return b.delete('carrera_recetas', { eq: { id } }).catch(falta056); },
    // Pasa a una semana de entreno las sesiones de carrera previstas en el plan para ese lunes (las de descanso, no).
    // Devuelve cuántas ha añadido. Las que ya estén (mismo nombre y de cardio) no se repiten.
    async anadirCarreraASemana(semanaId, items = []) {
      const [semana] = await b.select('semanas', { eq: { id: semanaId } });
      if (!semana) throw new Error('No encuentro esa semana.');
      const ya = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'desc']] });
      let orden = ya[0]?.orden || 0;
      // El día previsto, del lunes de esa semana; solo si cae dentro de la semana (como la 008: de su inicio a 6 días después)
      const lunes = semana.fecha_inicio ? lunesDe(semana.fecha_inicio) : null;
      const diaDe = (d) => { if (!lunes || !d) return null; const x = sumarDias(lunes, d - 1); return x >= semana.fecha_inicio && x <= sumarDias(semana.fecha_inicio, 6) ? x : null; };
      const nombres = new Set(ya.filter((x) => x.tipo === 'cardio').map((x) => x.nombre));
      const filas = [];
      for (const it of items) {
        const s = sesionDesdePlan(it);
        if (!s || nombres.has(s.nombre)) continue;
        nombres.add(s.nombre);
        orden++;
        filas.push({ semana_id: semanaId, orden, nombre: s.nombre, tipo: 'cardio', cardio: s.cardio, ...(s.dinamica ? { dinamica: s.dinamica } : {}),
          ...(diaDe(s.dia) ? { dia_previsto: diaDe(s.dia) } : {}) });
      }
      if (filas.length) await b.insert('sesiones', filas).catch(falta056);
      return filas.length;
    },
    // v0.218: «la carrera va por calendario» (quien va por microciclos y tiene plan de carrera). Pone las carreras de esta
    // semana de su plan dentro del microciclo que está haciendo. Si ese microciclo tiene la fecha de una semana anterior,
    // antes le quita las carreras de semanas pasadas que no hizo (en su plan queda que no las hizo), a las hechas les quita
    // el día previsto (para que no se muevan con la semana: siguen contando por el día que las hizo) y pasa el microciclo a
    // esta semana, y las semanas que vienen detrás, a las siguientes. Si va por delante del calendario, van a la semana
    // publicada con la fecha de esta. Lo que ya esté puesto esta semana (en cualquier semana publicada) no se repite.
    // refrescar: el plan de esta semana ha cambiado: se quitan las pendientes de esta semana y se ponen las del plan (las
    // hechas no se tocan). Lo llama la app del coach (al abrir, al guardar la semana del plan y al publicar): el atleta no
    // puede crear sesiones. Devuelve { puestas, quitadas, movida, semana } o { motivo } si no hace nada.
    // (v0.225, 088) Con la migración 088 lo hace la base (carrera_al_dia), la misma función que llama el móvil del atleta al
    // abrirse: así su semana se coloca aunque el coach no abra la app, y las dos no se pisan. Sin ella (o con otro día que el
    // de hoy de Madrid, o con «local», en las pruebas), aquí, como desde la v0.218.
    async carreraAlDia(atletaId, { hoy = hoyISO(), refrescar = false, local = false } = {}) {
      if (!local && hoy === hoyISO() && hoy === fechaMadrid() && api._v088 !== false) {
        try {
          const r = await b.rpc('carrera_al_dia', { p_atleta: atletaId, p_refrescar: !!refrescar });
          api._v088 = true;
          return r;
        } catch (e) {
          if (!falta088(e)) throw e;
          api._v088 = false;
        }
      }
      const { carril } = await ritmoDe(atletaId);
      if (!carril) return { motivo: 'no-aplica' };
      const lunes = lunesDe(hoy);
      const [plan] = await b.select('carrera_semanas', { eq: { atleta_id: atletaId, lunes } }).catch(() => []);
      const items = (plan?.sesiones || []).map((it) => { const s = sesionDesdePlan(it); return s ? { ...s, fecha: s.dia ? sumarDias(lunes, s.dia - 1) : null } : null; }).filter(Boolean);
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, order: [['fecha_inicio', 'desc'], ['numero', 'desc']] });
      const bloque = bloqueActual(bloques) || bloques[0] || null;
      if (!bloque) return { motivo: 'sin-bloque' };
      const semanas = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']] });
      const publicadas = semanas.filter((w) => w.programacion === 'programada');
      if (!publicadas.length) return { motivo: 'sin-publicar' };
      let sesiones = agrupar(await b.select('sesiones', { in: { semana_id: publicadas.map((w) => w.id) }, order: [['orden', 'asc']] }), 'semana_id');
      // El microciclo en curso: el primero publicado con fuerza pendiente; si no queda, el último publicado
      const actual = semanaDelMicrociclo(publicadas, sesiones, publicadas[publicadas.length - 1], { sinCarrera: true });
      let destino = actual, quitadas = 0, movida = false;
      // Sin carreras en su plan esta semana, nada se mueve (al refrescar, solo se quitan las pendientes de esta semana)
      if (!items.length) {
        if (!refrescar) return { motivo: 'sin-carreras' };
        const pendientes = carrerasDeLaSemana({ semanas: publicadas, sesiones }, hoy).map((x) => x.sesion).filter((s) => !s.completada);
        const conMensajes = pendientes.length ? new Set((await b.select('comentarios', { in: { sesion_id: pendientes.map((s) => s.id) }, cols: 'sesion_id' }).catch(() => [])).map((c) => c.sesion_id)) : new Set();
        const fuera = pendientes.filter((s) => !conMensajes.has(s.id));
        if (fuera.length) await b.delete('sesiones', { in: { id: fuera.map((s) => s.id) } });
        return { puestas: 0, quitadas: fuera.length, movida: false, semana: null };
      }
      if (!actual.fecha_inicio || lunesDe(actual.fecha_inicio) < lunes) {
        const suyas = sesiones[actual.id] || [];
        // (en una semana con fecha anterior no puede haber carreras de esta: su día previsto tiene que caer dentro)
        const viejas = suyas.filter((s) => esCarrera(s) && !s.completada);
        if (viejas.length) {
          // A la semana publicada de antes (por número), sin día: desde Semana se pueden apuntar aún y no se mueven con esta
          // (y sus mensajes, si los hay, siguen ahí). Sin ninguna antes, se quitan las que no tengan mensajes.
          const previa = publicadas.filter((w) => (w.numero ?? 0) < (actual.numero ?? 0)).pop() || null;
          if (previa) {
            let o = Math.max(0, ...(sesiones[previa.id] || []).map((s) => s.orden || 0));
            for (const s of viejas) await b.update('sesiones', { semana_id: previa.id, orden: ++o, dia_previsto: null }, { eq: { id: s.id } });
            sesiones[previa.id] = [...(sesiones[previa.id] || []), ...viejas.map((s) => ({ ...s, semana_id: previa.id, dia_previsto: null }))];
          } else {
            const conMensajes = new Set((await b.select('comentarios', { in: { sesion_id: viejas.map((s) => s.id) }, cols: 'sesion_id' }).catch(() => [])).map((c) => c.sesion_id));
            const sin = viejas.filter((s) => !conMensajes.has(s.id));
            if (sin.length) await b.delete('sesiones', { in: { id: sin.map((s) => s.id) } });
          }
          quitadas = viejas.length;
        }
        const hechas = suyas.filter((s) => esCarrera(s) && s.completada && s.dia_previsto);
        if (hechas.length) await b.update('sesiones', { dia_previsto: null }, { in: { id: hechas.map((s) => s.id) } });
        sesiones[actual.id] = suyas.filter((s) => !viejas.includes(s)).map((s) => (hechas.includes(s) ? { ...s, dia_previsto: null } : s));
        await b.update('semanas', { fecha_inicio: lunes }, { eq: { id: actual.id } });
        actual.fecha_inicio = lunes;
        movida = true;
        // Las de detrás, a las semanas siguientes (solo hacia delante: nunca a una fecha anterior a la que tienen)
        for (const w of semanas.filter((x) => (x.numero ?? 0) > (actual.numero ?? 0))) {
          const f = sumarDias(lunes, 7 * ((w.numero ?? 0) - (actual.numero ?? 0)));
          if (!w.fecha_inicio || w.fecha_inicio < f) { await b.update('semanas', { fecha_inicio: f }, { eq: { id: w.id } }); w.fecha_inicio = f; }
        }
      } else if (lunesDe(actual.fecha_inicio) > lunes) {
        // Va por delante del calendario (se publicó el siguiente con la fecha de la semana que viene): a la publicada con
        // la fecha de esta; si no hay ninguna, el microciclo en curso pasa a esta semana (hacia atrás, solo él)
        destino = publicadas.find((w) => w.fecha_inicio && lunesDe(w.fecha_inicio) === lunes) || null;
        if (!destino) {
          await b.update('semanas', { fecha_inicio: lunes }, { eq: { id: actual.id } });
          actual.fecha_inicio = lunes;
          movida = true;
          destino = actual;
        }
      }
      // (v0.225) Si se ha movido el microciclo, lo que hay ahora en la base: los triggers mueven con su semana el día previsto
      // de lo que va en ella, y una pendiente con mensajes se queda donde estaba; así no se repite ni choca nada (como la 088)
      if (movida) sesiones = agrupar(await b.select('sesiones', { in: { semana_id: publicadas.map((w) => w.id) }, order: [['orden', 'asc']] }), 'semana_id');
      // Lo que ya está puesto esta semana: las pendientes, por su fecha; las hechas, por el día que las hizo
      const deEsta = carrerasDeLaSemana({ semanas: publicadas, sesiones }, hoy).map((x) => x.sesion);
      let fuera = [];
      if (refrescar) {
        // (las que tienen mensajes se quedan: borrar la sesión se llevaría sus mensajes del chat)
        const pendientes = deEsta.filter((s) => !s.completada);
        const conMensajes = pendientes.length ? new Set((await b.select('comentarios', { in: { sesion_id: pendientes.map((s) => s.id) }, cols: 'sesion_id' }).catch(() => [])).map((c) => c.sesion_id)) : new Set();
        fuera = pendientes.filter((s) => !conMensajes.has(s.id));
        if (fuera.length) {
          await b.delete('sesiones', { in: { id: fuera.map((s) => s.id) } });
          quitadas += fuera.length;
          for (const w of publicadas) sesiones[w.id] = (sesiones[w.id] || []).filter((s) => !fuera.includes(s));
        }
      }
      // Cada carrera del plan, con su pareja ya puesta (mismo nombre y día; si no, mismo nombre), una vez cada una
      const libres = deEsta.filter((s) => !fuera.includes(s));
      const pareja = (it) => {
        const i = libres.findIndex((s) => s.nombre === it.nombre && (it.fecha ? String(s.dia_previsto || s.fecha_realizada || '').slice(0, 10) === it.fecha : true));
        const j = i >= 0 ? i : libres.findIndex((s) => s.nombre === it.nombre);
        if (j < 0) return false;
        libres.splice(j, 1);
        return true;
      };
      const faltan = items.filter((it) => !pareja(it));
      if (!faltan.length) return { puestas: 0, quitadas, movida, semana: destino.numero ?? null };
      const enDestino = sesiones[destino.id] || [];
      let orden = Math.max(0, ...enDestino.map((s) => s.orden || 0));
      const dentro = (f) => !!f && !!destino.fecha_inicio && f >= destino.fecha_inicio && f <= sumarDias(destino.fecha_inicio, 6);
      const filas = faltan.map((it) => ({ semana_id: destino.id, orden: ++orden, nombre: it.nombre, tipo: 'cardio', cardio: it.cardio,
        ...(it.dinamica ? { dinamica: it.dinamica } : {}), ...(dentro(it.fecha) ? { dia_previsto: it.fecha } : {}) }));
      await b.insert('sesiones', filas).catch(falta056);
      return { puestas: filas.length, quitadas, movida, semana: destino.numero ?? null };
    },
    // (v0.225, 088) El móvil del atleta, al abrirse: su carrera de esta semana, si le va por calendario (lo decide la base).
    // Sin la 088, null (lo sigue haciendo la app del coach al abrirla).
    async miCarreraAlDia() {
      if (api._v088 === false) return null;
      try {
        const r = await b.rpc('carrera_al_dia', {});
        api._v088 = true;
        return r;
      } catch (e) {
        if (!falta088(e)) throw e;
        api._v088 = false;
        return null;
      }
    },
    // Lo mismo para todos los atletas a los que les va la carrera por calendario (la app del coach, al abrir)
    async carrerasAlDia({ hoy = hoyISO() } = {}) {
      const atletas = (await b.select('atletas', { eq: { carrera: true } }).catch(() => [])).filter((a) => diasSemanaValido(a.dias_semana));
      const out = {};
      for (const a of atletas) {
        try { out[a.id] = await api.carreraAlDia(a.id, { hoy }); } catch (e) { out[a.id] = { motivo: 'error', error: String(e?.message || e) }; }
      }
      return out;
    },

    // ------------------------------------------------------------ el cierre de la sesión y lo que el coach necesita (tanda «cierre», migración 054)
    // ¿Está la 054? true / false / null (no se sabe). Sonda: sesiones_abiertas (devuelve una lista, vacía si no hay)
    async cierre054() {
      if (!api._v054) {
        const pr = (async () => {
          try { await b.rpc('sesiones_abiertas', {}); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/sesiones_abiertas|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return false;
            return null;
          }
        })();
        api._v054 = pr;
        pr.then((x) => { if (x == null && api._v054 === pr) api._v054 = null; });
      }
      return api._v054;
    },
    // Las sesiones con series y sin terminar (últimos 14 días): el coach, de todos o de uno; el atleta, las suyas. [] sin la 054
    async sesionesAbiertas(atletaId = null) {
      return (await b.rpc('sesiones_abiertas', atletaId ? { p_atleta: atletaId } : {}).catch(() => [])) || [];
    },
    // La semana de un atleta de un vistazo (atleta_resumen_semana); null sin la 054 o sin permiso
    async resumenSemanaAtleta(atletaId, lunes = null) {
      if (!atletaId) return null;
      return (await b.rpc('atleta_resumen_semana', { p_atleta: atletaId, ...(lunes ? { p_lunes: lunes } : {}) }).catch(() => null)) || null;
    },
    // El atleta activa un hábito sugerido (de logica/cierre.js: HABITOS_SUGERIDOS)
    async activarHabitoSugerido(h) {
      const r = await b.rpc('habito_sugerido_activar', { p_nombre: h.nombre, p_tipo: h.tipo, p_objetivo: h.objetivo ?? null, p_unidad: h.unidad ?? null, p_sentido: h.sentido || 'al_menos', p_dias: h.dias || 7, p_icono: h.icono || 'libre' })
        .catch((e) => { if (/habito_sugerido_activar|schema cache|does not exist|could not find/i.test(`${e?.message || ''}`)) throw new Error('Para activar hábitos sugeridos falta poner al día la base (migración 054).'); throw e; });
      return r;
    },
    // El coach marca si el objetivo del bloque se consiguió (null: sin decidir)
    async objetivoLogrado(bloqueId, valor) {
      return (await b.update('bloques', { objetivo_logrado: valor }, { eq: { id: bloqueId } }).catch((e) => { if (/objetivo_logrado/.test(`${e?.message || ''}`)) throw new Error('Falta poner al día la base (migración 054).'); throw e; }))[0];
    },
    // El esfuerzo de la sesión en un toque (sin terminarla): como marcarSesion, por la cola
    async esfuerzoSesion(sesionId, rpe) {
      return api.marcarSesion(sesionId, { rpe_sesion: rpe == null ? null : Number(rpe) });
    },

    // ------------------------------------------------------------ integraciones (v0.105, migración 051)
    // La dirección de la función «integraciones» (la de Supabase, o integracionesUrl en config.js); en la demo, null
    urlIntegraciones() {
      if (b.modo === 'demo' || typeof window === 'undefined') return null;
      const c = window.FBE_CONFIG || {};
      return c.integracionesUrl || c.supabaseUrl || null;
    },
    // Qué tiene conectado el atleta ({ salud, calendario, atajos }); sin la 051, undefined
    async integraciones() {
      try { return (await b.rpc('integraciones_mias', {})) || null; } catch (e) { if (falta051(e)) return undefined; throw e; }
    },
    // Crea su enlace personal (el anterior deja de valer) y lo devuelve una sola vez
    async crearIntegracion(tipo, opciones = null) {
      if (!['salud', 'calendario'].includes(tipo)) throw new Error('Tipo no válido');
      try { return await b.rpc('integracion_crear', { p_tipo: tipo, p_opciones: opciones }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
    },
    async opcionesCalendario(opciones) {
      try { return await b.rpc('calendario_opciones', { p_opciones: opciones }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
    },
    async quitarIntegracion(tipo, borrar = false) {
      try { await b.rpc('integracion_quitar', { p_tipo: tipo, p_borrar: !!borrar }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
    },
    // Lo que llegó de Salud ({ conectada, ultimo, dias: [{ fecha, pasos, sueno_min, fc_reposo, hrv, peso_kg }] }); sin la 051, null
    async saludDiaria(atletaId, desde = null, hasta = null) {
      if (!atletaId) return null;
      try { return (await b.rpc('salud_diaria_de', { p_atleta: atletaId, p_desde: desde, p_hasta: hasta })) || null; } catch (e) { if (falta051(e)) return null; throw e; }
    },
    // Los atajos del coach ({ salud, entreno }: enlaces de iCloud); sin la 051, null
    async atajos() {
      try { return (await b.rpc('atajos_lista', {})) || {}; } catch (e) { if (falta051(e)) return null; throw e; }
    },
    async guardarAtajo(clave, url) {
      const u = String(url ?? '').trim();
      if (u && !URL_ATAJO.test(u)) throw new Error('Tiene que ser el enlace de iCloud del atajo (https://www.icloud.com/shortcuts/…)');
      try { await b.rpc('atajo_guardar', { p_clave: clave, p_url: u }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
    },
    // El teléfono de cada atleta ({ atleta_id: teléfono }), solo el coach; sin la 051, null
    // (se recuerdan un minuto, como los cumpleaños: la lista de Atletas y «A quién escribir» los piden cada vez)
    async contactos() {
      const k = uid();
      if (contactosMemo && contactosMemo.k === k && Date.now() - contactosMemo.t < 60000) return contactosMemo.p;
      const p = b.rpc('contactos', {}).then((r) => r || {}).catch((e) => { if (falta051(e)) return null; throw e; });
      contactosMemo = { k, t: Date.now(), p };
      p.catch(() => { if (contactosMemo?.p === p) contactosMemo = null; });
      return p;
    },
    // ------------------------------------------------------------ modo reloj (migración 058)
    // El modo reloj del atleta ({ activo, desde, ultimo, unidad, atajo }); sin la 058, undefined
    async reloj() {
      try { return (await b.rpc('reloj_mio', {})) || null; } catch (e) { if (falta058(e)) return undefined; throw e; }
    },
    // Crea su clave (la anterior deja de valer) y la devuelve una sola vez
    async crearReloj(unidad = 'kg') {
      try { return await b.rpc('reloj_crear', { p_unidad: unidad === 'lb' ? 'lb' : 'kg' }); } catch (e) { if (falta058(e)) throw new Error(AVISO_058); throw e; }
    },
    async unidadReloj(unidad) {
      try { await b.rpc('reloj_unidad', { p_unidad: unidad === 'lb' ? 'lb' : 'kg' }); } catch (e) { if (falta058(e)) throw new Error(AVISO_058); throw e; }
    },
    async quitarReloj() {
      try { await b.rpc('reloj_quitar', {}); } catch (e) { if (falta058(e)) throw new Error(AVISO_058); throw e; }
    },
    async guardarContacto(atletaId, telefono) {
      const t = limpiarTelefono(telefono);
      try { await b.rpc('contacto_guardar', { p_atleta: atletaId, p_telefono: t }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
      contactosMemo = null;
    },
    // La foto del coach, para el chat del atleta (la base solo deja ver eso del perfil del coach)
    // v0.55: el nombre corto del coach («Info del contacto» del atleta); sin la 033, null
    async nombreCoach() {
      return (await b.rpc('nombre_coach', {}).catch(() => null)) || null;
    },
    async fotoCoach() {
      const f = misFotos();
      if (f.coach !== undefined && Date.now() - f.coachT < FOTOS_VALEN) return f.coach;
      const foto = await b.rpc('foto_coach', {}).then((x) => x || null, () => undefined);
      if (foto === undefined) return null;   // (no se ha podido pedir: no se recuerda)
      if (fotos === f) { f.coach = foto; f.coachT = Date.now(); }
      return foto;
    },
    async miAtleta() {
      const id = uid();
      if (!id) return null;
      return (await b.select('atletas', { eq: { perfil_id: id }, limit: 1 }))[0] || null;
    },
    // Modo atleta del coach (v0.37): su propia ficha de atleta, vinculada a su cuenta (como la de un atleta a la suya),
    // para programarse y entrenar con la app sin otra cuenta. Solo entrenamiento.
    async crearAtletaPropio() {
      const ya = await api.miAtleta();
      if (ya) return ya;
      const yo = await api.perfil();
      if (yo?.rol !== 'coach') throw new Error('Solo el coach tiene modo atleta');
      const fila = { nombre: yo.nombre || 'Yo', perfil_id: yo.id, estado: 'activo', nutricion: false };
      const creada = (await b.insert('atletas', [fila]).catch(falta018).catch(falta022))[0];
      // Sus datos son suyos: al crearla deja constancia de sus consentimientos (sin ellos, la base no guarda
      // cómo llega a cada sesión: sueño, energía y molestias)
      const tiene = new Set((await api.consentimientos()).filter((c) => !c.revocado_en).map((c) => c.tipo));
      const faltan = ['privacidad', 'datos_salud'].filter((t) => !tiene.has(t));
      if (faltan.length) await api.darConsentimientos(faltan);
      return creada;
    },
    async canjearCodigo(codigo) {
      return b.rpc('canjear_invitacion', { p_codigo: codigo });
    },
    async consentimientos() {
      return b.select('consentimientos', { eq: { perfil_id: uid() }, order: [['aceptado_en', 'desc']] });
    },
    async tieneConsentimientoSalud() {
      const c = await api.consentimientos();
      return c.some((x) => x.tipo === 'datos_salud' && !x.revocado_en);
    },
    async darConsentimientos(tipos = ['privacidad', 'datos_salud']) {
      const r = await b.insert('consentimientos', tipos.map((tipo) => ({ perfil_id: uid(), tipo, version: VERSION_CONSENTIMIENTO })));
      // (v0.56) quien acepta la política ahora la acepta en su versión actual: no le sale el aviso de novedades
      if (tipos.includes('privacidad')) await api.marcarPrivacidadVista(await api.versionLegal());
      return r;
    },
    // (v0.56) El aviso de privacidad, una vez por versión: cuál ha visto esta cuenta. En la base (034, la misma en todos
    // sus móviles); antes de la 034 o sin conexión, lo de este móvil. Si este móvil sabe de una más nueva que la base
    // (se vio sin la 034 o sin red), se le pasa a la base sin decir nada.
    // (v0.59) La versión de la política vigente para esta base: la de legal.js (2026-12.1) si la base tiene la 037 (que admite
    // revisiones, «AAAA-MM.n»); sin la 037 (la app se publica antes de que Pelayo la ejecute) o si no se sabe, la del mes
    // (2026-12), exactamente como antes: así la base no rechaza lo visto y el aviso no vuelve a salir en cada visita.
    // (v0.71) La 2026-12.10 (revisión de dos cifras) solo con la 043; con la 037 pero sin la 043 (o si no se sabe), la 2026-12.9,
    // la más nueva que admite esa base
    // (v0.72) La 2026-12.11 solo con la 044 (lo que describe: eventos, programados, el panel, el atleta de la semana y la
    // moderación); con la 043 pero sin la 044, la 2026-12.10
    // (rendimiento, 18/12/2026) Todas las preguntas («¿está la migración tal?») salen a la vez y se miran en el mismo orden de
    // siempre: vale la primera que falte. Antes iban una detrás de otra, unas 45 al abrir la app: con 250 ms cada consulta, unos
    // 10 segundos en los que el aviso de privacidad (y, detrás de él, las novedades) no sabía si salir
    async versionLegal() {
      if (versionSinRevision(VERSION_LEGAL) === VERSION_LEGAL || legalRecordada(backend) === VERSION_LEGAL) return VERSION_LEGAL;
      const si = sondaSi, hay = sondaHay, ap = import('./api-protocolos.js').catch(() => null);
      const pasos = [
        [si(() => api.video037()), versionSinRevision(VERSION_LEGAL)],
        [si(() => api.comunidad043()), VERSION_LEGAL_SIN_043],
        [si(() => api.comunidad044()), VERSION_LEGAL_SIN_044],
        // (v0.73) la 2026-12.12 solo con la 045 (los aniversarios, el mes en el equipo, los hitos, las reacciones y pegatinas y
        // los momentos de 24 horas); con la 044 pero sin la 045, la 2026-12.11
        // (v0.95) con la 045, la 2026-12.13 (cómo va la app: se mide en el móvil aunque falte la 049, que solo hace falta para mandarlo)
        [si(() => api.comunidad045()), VERSION_LEGAL_SIN_045],
        // (v0.104) la 2026-12.14 solo con la 050 (lo que eliges para tu app); con la 045 pero sin la 050, la 2026-12.13
        [si(() => api.personal050()), VERSION_LEGAL_SIN_050],
        // (v0.107) la 2026-12.15 solo con la 050 ampliada (tu música); con la de la v0.104, la 2026-12.14
        [si(() => api.musica050()), VERSION_LEGAL_SIN_MUSICA],
        // (v0.110) la 2026-12.16 solo con la 051 (Salud del iPhone, calendario y WhatsApp); sin ella, la 2026-12.15
        [si(() => api.integraciones051()), VERSION_LEGAL_SIN_051],
        // (v0.117) la 2026-12.17 solo con la 053 (lo social del equipo); con la 051 pero sin la 053, la 2026-12.16
        [si(() => api.comunidad053()), VERSION_LEGAL_SIN_053],
        // (054) el cierre de las sesiones
        [si(() => api.cierre054()), VERSION_LEGAL_SIN_054],
        // (v0.133) el recetario del equipo (055) y la carrera (056); (v0.135) con la 056, la 2026-12.21 (el escáner de productos, sin migración)
        [si(() => api.recetario055()), VERSION_LEGAL_SIN_055],
        [si(() => api.carrera056()), VERSION_LEGAL_SIN_056],
        // (v0.141) el modo reloj (058): con la 056 pero sin la 058, la 2026-12.21
        [si(() => api.reloj058()), VERSION_LEGAL_SIN_058],
        // (v0.145) los vídeos de YouTube (059): con la 058 pero sin la 059, la 2026-12.23
        [si(() => api.youtube059()), VERSION_LEGAL_SIN_059],
        // (v0.148) los descansos (060): con la 059 pero sin la 060, la 2026-12.24
        [si(() => api.descansos060()), VERSION_LEGAL_SIN_060],
        // (v0.149) la clasificación de La travesía y los apuntes del coach (061): con la 060 pero sin la 061, la 2026-12.25
        [si(() => api.descansos061()), VERSION_LEGAL_SIN_061],
        // (v0.152) lo de La travesía en la base (062): con la 061 pero sin la 062, la 2026-12.26
        [si(() => api.travesia062()), VERSION_LEGAL_SIN_062],
        // (v0.153) el rastro, la liga, el reto y la fiesta (063): con la 062 pero sin la 063, la 2026-12.27
        [si(() => api.travesia063()), VERSION_LEGAL_SIN_063],
        // (v0.154) los apuntes con los demás (064 y 065): con la 063 pero sin la 065, la 2026-12.28
        [si(() => api.apuntes065()), VERSION_LEGAL_SIN_065],
        // (v0.155) cómo le hablamos y su meta (066): con la 065 pero sin la 066, la 2026-12.29
        [si(() => api.personal066()), VERSION_LEGAL_SIN_066],
        // (v0.157) la agenda, el manual, la voz del coach y «Busco compañero» (069 y 070): con la 066 pero sin la 070, la 2026-12.30
        [si(() => api.personal070()), VERSION_LEGAL_SIN_070],
        // (v0.160) la música 3 (072): con la 070 pero sin la 072, la 2026-12.31
        [si(() => api.musica072()), VERSION_LEGAL_SIN_072],
        // (v0.167) el perfil 4 (073): con la 072 pero sin la 073, la 2026-12.32
        [si(() => api.perfil073()), VERSION_LEGAL_SIN_073],
        // (v0.173) los objetivos que propone el atleta (076): con la 073 pero sin la 076, la 2026-12.33
        [si(() => api.objetivos076()), VERSION_LEGAL_SIN_076],
        // (v0.174) los suplementos (077): con la 076 pero sin la 077, la 2026-12.34
        [si(() => api.suplementos077()), VERSION_LEGAL_SIN_077],
        // (v0.175) la pausa de la asesoría (078): con la 077 pero sin la 078, la 2026-12.35
        [si(() => api.pausas078()), VERSION_LEGAL_SIN_078],
        // (v0.174) la foto del plato y comer fuera (079): con la 078 pero sin la 079, la 2026-12.36
        [si(() => api.platosDisponibles()), VERSION_LEGAL_SIN_079],
        // (v0.176) «A su medida» (080): con la 079 pero sin la 080, la 2026-12.37
        [si(() => api.aMedida080()), VERSION_LEGAL_SIN_080],
        // (v0.228) la carrera con tu salud (089): con la 080 pero sin la 089, la 2026-12.38
        [si(() => api.carrera089()), VERSION_LEGAL_SIN_089],
        // (v0.232) FBE Esencial (091): con la 089 pero sin la 091, la 2026-12.39
        [si(() => api.esencial091()), VERSION_LEGAL_SIN_091],
        // (v0.234) la comida de FBE Esencial (093): con la 091 pero sin la 093, la 2026-12.40
        [si(() => api.esencial093()), VERSION_LEGAL_SIN_093],
        // (v0.235) lo del piloto de FBE Esencial (094): con la 093 pero sin la 094, la 2026-12.41
        [si(() => api.esencial094()), VERSION_LEGAL_SIN_094],
        // (v0.252) el cuestionario de nutrición (105, en su trozo): con la 094 pero sin la 105, la 2026-12.42
        [hay(() => import('./api-nutricion.js').then((m) => m.hay105(b))), VERSION_LEGAL_SIN_105],
        // (v0.254) tu medicación confirmada (107, en su trozo): con la 105 pero sin la 107, la 2026-12.43
        [hay(() => import('./api-medicacion.js').then((m) => m.hay107(b))), VERSION_LEGAL_SIN_107],
        // (v0.255) tus pruebas (108, en su trozo): con la 107 pero sin la 108, la 2026-12.44
        [hay(() => import('./api-pruebas.js').then((m) => m.hay108(b))), VERSION_LEGAL_SIN_108],
        // (v0.256) tus molestias (109, en su trozo): con la 108 pero sin la 109, la 2026-12.45
        [hay(() => import('./api-dolor.js').then((m) => m.hay109(b))), VERSION_LEGAL_SIN_109],
        // (113) la comunidad a tu medida: con la 109 pero sin la 113, la 2026-12.46
        [si(() => api.comunidad113()), VERSION_LEGAL_SIN_113],
        // (114) la segunda tanda de la comunidad: con la 113 pero sin la 114, la 2026-12.47
        [si(() => api.comunidad114()), VERSION_LEGAL_SIN_114],
        // (115) los protocolos FBE (en su trozo): con la 114 pero sin la 115, la 2026-12.48
        [hay(() => ap.then((m) => m.hay115(b))), VERSION_LEGAL_SIN_115],
        // (117) la pausa, los días y la nota de los protocolos: con la 115 pero sin la 117, la 2026-12.49
        [hay(() => ap.then((m) => m.hay117(b))), VERSION_LEGAL_SIN_117],
        // (119) el cuestionario completo de FBE Equipo: con la 117 pero sin la 119, la 2026-12.50
        [si(() => api.equipo119()), VERSION_LEGAL_SIN_119],
        // (120) «Tengo la tensión alta»: con la 119 pero sin la 120, la 2026-12.51
        [si(() => api.tension120()), VERSION_LEGAL_SIN_120],
        // (128) el tipo y los minutos del cardio de los protocolos: con la 120 pero sin la 128, la 2026-12.52
        [hay(() => ap.then((m) => m.hay128(b))), VERSION_LEGAL_SIN_128],
        // (135, rama app-android) la app de Android (avisos por Google y Health Connect): sin la 135, la 2026-12.65
        [si(() => api.android135()), VERSION_LEGAL_SIN_135],
      ];
      for (const [pr, sin] of pasos) if (!(await pr)) return sin;
      recordarLegal(backend, VERSION_LEGAL);
      return VERSION_LEGAL;
    },
    // (v0.110) ¿Está la 051? integraciones_mias() la puede llamar cualquiera con sesión (sin ficha de atleta, null)
    async integraciones051() {
      if (!api._v051) {
        const pr = b.rpc('integraciones_mias', {}).then(() => true).catch((e) => (falta051(e) ? false : null));
        api._v051 = pr;
        pr.then((x) => { if (x == null && api._v051 === pr) api._v051 = null; });
      }
      return api._v051;
    },
    // (v0.107) ¿Está la 050 ampliada (la música)? musica_para() la puede llamar cualquiera con sesión
    async musica050() {
      if (!api._vMusica) {
        const pr = b.rpc('musica_para', { p_sesion: null, p_bloque: null }).then(() => true).catch((e) => (falta050(e) ? false : null));
        api._vMusica = pr;
        pr.then((x) => { if (x == null && api._vMusica === pr) api._vMusica = null; });
      }
      return api._vMusica;
    },
    // (v0.104) ¿Está la 050? true / false / null (no se sabe: un corte). mensajes_coach() la puede llamar cualquiera con sesión
    async personal050() {
      if (!api._v050) {
        const pr = b.rpc('mensajes_coach', {}).then(() => true).catch((e) => (falta050(e) ? false : null));
        api._v050 = pr;
        pr.then((x) => { if (x == null && api._v050 === pr) api._v050 = null; });
      }
      return api._v050;
    },
    async privacidadVista() {
      const id = uid();
      if (!id) return { version: null, enBase: false };
      const local = leerPrivacidadLocal(id);
      const filas = await b.select('privacidad_vista', { eq: { usuario_id: id }, cols: 'version', limit: 1 }).catch(() => null);
      const enBase = filas ? filas[0]?.version || null : null;
      if (filas && formatoVersion(local) && (!enBase || compararVersiones(local, enBase) > 0)) {
        // (lo de este móvil, a la base; sin la 037, sin su revisión, que la base no la admite)
        // (y nunca una más nueva que la que admite esta base: sin la 043, como mucho la 2026-12.9)
        const admitida = await api.versionLegal();
        const subir = versionSinRevision(admitida) === admitida ? versionSinRevision(local) : versionMayor(local, admitida) === local ? admitida : local;
        if (!enBase || compararVersiones(subir, enBase) > 0) api.marcarPrivacidadVista(subir).catch(() => {});
      }
      return { version: versionMayor(enBase, local), enBase: !!filas };
    },
    async marcarPrivacidadVista(version) {
      const id = uid();
      if (version === undefined) version = await api.versionLegal();
      if (!id || !formatoVersion(version)) return false;
      // (en este móvil, solo versiones que la app conoce: nunca una «del futuro» que tape los avisos que vengan)
      if (compararVersiones(version, VERSION_LEGAL) <= 0) guardarPrivacidadLocal(id, version);
      try { await b.upsert('privacidad_vista', [{ usuario_id: id, version }], 'usuario_id'); return true; } catch { return false; }
    },
    // El coach, en la ficha: qué versión ha visto ese atleta (null: ninguna o sin la 034)
    async privacidadVistaDe(perfilId) {
      if (!perfilId) return null;
      return (await b.select('privacidad_vista', { eq: { usuario_id: perfilId }, cols: 'version,vista_en', limit: 1 }).catch(() => []))[0] || null;
    },
    async revocarConsentimiento(id) {
      return b.update('consentimientos', { revocado_en: new Date().toISOString() }, { eq: { id } });
    },

    // ------------------------------------------------------------ notificaciones (de la cuenta que ha entrado)
    async preferenciasNotificaciones() {
      return conDefecto((await b.select('preferencias_notificaciones', { eq: { usuario_id: uid() } }))[0]);
    },
    async guardarPreferenciasNotificaciones(p) {
      const v = conDefecto(p);
      const fila = {
        usuario_id: uid(), desactivados: [...new Set(v.desactivados)], hora_manana: v.hora_manana, hora_tarde: v.hora_tarde,
        dia_checkin: v.dia_checkin, silencio_desde: v.silencio_desde || null, silencio_hasta: v.silencio_hasta || null, email: v.email,
      };
      if (!preferenciasValidas(fila)) throw new Error('Revisa las horas: la de la mañana, de 5:00 a 12:00; la de la tarde, de 12:00 a 23:30; y el «no molestar», con principio y final distintos.');
      // (064, 077, 115, 140) sin esas migraciones, la base aún no conoce los avisos «repaso», «suplementos», «protocolos» o
      // «esencial_lunes» (el del coach): se guarda lo demás (primero sin el más nuevo; solo si sigue sin valer, también sin el anterior)
      const NUEVOS = ['esencial_lunes', 'protocolos', 'suplementos', 'repaso'];
      let filas, quitar = [];
      for (;;) {
        try { filas = await b.upsert('preferencias_notificaciones', { ...fila, desactivados: fila.desactivados.filter((t) => !quitar.includes(t)) }, 'usuario_id'); break; } catch (e) {
          const t = NUEVOS.find((x) => !quitar.includes(x) && (quitar.length || fila.desactivados.some((y) => NUEVOS.includes(y))));
          if (!t || !/preferencias_notificaciones_validas|23514/.test(`${e?.message || ''} ${e?.code || ''}`)) throw e;
          quitar = [...quitar, t];
        }
      }
      return conDefecto(filas[0]);
    },
    async suscripcionesPush() {
      return b.select('suscripciones_push', { eq: { usuario_id: uid() }, cols: 'id,endpoint,dispositivo,creada_en,usada_en,fallos,ultimo_error', order: [['creada_en', 'desc']] });
    },
    async registrarSuscripcion({ endpoint, p256dh, auth, dispositivo = null, vapid = null }) {
      return b.rpc('registrar_suscripcion_push', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_dispositivo: dispositivo, p_vapid: vapid });
    },
    // Pone al día la de este navegador (si el navegador la renovó); false si ya no está (se quitó desde otro móvil)
    async actualizarSuscripcion({ anterior, endpoint, p256dh, auth, vapid = null }) {
      return b.rpc('actualizar_suscripcion_push', { p_anterior: anterior, p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_vapid: vapid });
    },
    // (112) la app de iPhone: su token de Apple (anterior: el que tenía, si ha cambiado)
    async registrarIphone(token, anterior = null) {
      return b.rpc('registrar_iphone_push', { p_token: token, p_anterior: anterior, p_dispositivo: 'iPhone · app' });
    },
    // (135, rama app-android; era la 131 hasta que main usó ese número) la app de Android: su token de Google (FCM)
    // (135) ¿Está la 135? android_135() la puede llamar cualquiera con sesión: true; sin la 135, false
    async android135() {
      if (!api._v135) api._v135 = b.rpc('android_135', {}).then((r) => r === true).catch(() => false);
      return api._v135;
    },
    async registrarAndroid(token, anterior = null) {
      return b.rpc('registrar_android_push', { p_token: token, p_anterior: anterior, p_dispositivo: 'Android · app' });
    },
    // (nativas 7, migración 131) el token de la tarjeta en vivo de este iPhone (null: quitarla)
    async registrarVivo(iphone, token = null) {
      return b.rpc('registrar_vivo_push', { p_iphone: iphone, p_token: token });
    },
    // (nativas 12, migración 131) quien desactiva «Tu ciclo»: se borran sus días del ciclo
    async cicloOlvidar() {
      return b.rpc('ciclo_olvidar', {});
    },
    // (1.0.4, migración 132) quien desactiva «Perimenopausia y menopausia»: se borra
    async menopausiaOlvidar() {
      return b.rpc('menopausia_olvidar', {});
    },
    async borrarSuscripcion(endpoint) {
      await b.delete('suscripciones_push', { eq: { endpoint, usuario_id: uid() } });
    },
    async quitarDispositivo(id) {
      await b.delete('suscripciones_push', { eq: { id, usuario_id: uid() } });
    },
    // 'ok' (y se envía ya), 'sin_canal' (ni móvil ni email) o 'espera' (ya se mandó una este minuto)
    async probarNotificacion() {
      const r = await b.rpc('probar_notificacion', {});
      if (r === 'ok') empujar(0);
      return r;
    },
    // v0.39 (migración 025): el aviso al móvil del fin del descanso, por si la app no está delante cuando acaba.
    // Nunca falla hacia fuera (sin la 025, en la demo o sin conexión, simplemente no hay aviso).
    async programarDescanso(fin, despues = '') {
      // (app de iPhone) un aviso del propio móvil (datos/avisos-app.js): llega bloqueado y sin conexión
      if (esApp()) return (await import('./avisos-app.js')).programarDescanso(api, fin, despues);
      try { return await b.rpc('programar_descanso', { p_fin: new Date(fin).toISOString(), p_despues: String(despues || '').slice(0, 150) || null }); } catch { return null; }
    },
    async cancelarDescanso() {
      if (esApp()) { await (await import('./avisos-app.js')).cancelarDescanso(); return; }
      try { await b.rpc('cancelar_descanso', {}); } catch { /* sin aviso que anular */ }
    },
    async ultimasNotificaciones(n = 10) {
      return b.select('notificaciones', { eq: { usuario_id: uid() }, cols: 'id,tipo,titulo,cuerpo,url,creado_en,enviar_desde,estado,canal,enviada_en,error', order: [['creado_en', 'desc']], limit: n });
    },

    // ------------------------------------------------------------ atleta: programa
    // Bloque actual con sus semanas visibles y sus sesiones. soloProgramadas=false para el coach.
    // v0.53: a quien va por microciclos (objetivo de días por semana), la semana «actual» es la del microciclo que le toca
    // (la primera publicada con algo pendiente, aunque por fechas ya hubiera pasado): sigue el orden del programa
    // (v0.218) carril: su carrera va por calendario (microciclos y plan de carrera): el microciclo se acaba con la fuerza
    async programa(atletaId, { soloProgramadas = true, bloqueId = null } = {}) {
      const [bloques, { diasSemana, carril }] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, order: [['fecha_inicio', 'desc'], ['numero', 'desc']] }),
        ritmoDe(atletaId),
      ]);
      const bloque = bloqueId ? bloques.find((x) => x.id === bloqueId) : bloqueActual(bloques) || bloques[0] || null;
      if (!bloque) return { bloques, bloque: null, semanas: [], sesiones: {}, actual: null, diasSemana, carril };
      const filtroSemanas = { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']] };
      if (soloProgramadas) filtroSemanas.eq.programacion = 'programada';
      const semanas = await b.select('semanas', filtroSemanas);
      const sesiones = agrupar(await b.select('sesiones', { in: { semana_id: semanas.map((s) => s.id) }, order: [['orden', 'asc']] }), 'semana_id');
      const porFecha = semanaActual(semanas);
      const actual = diasSemana ? semanaDelMicrociclo(semanas.filter((w) => w.programacion === 'programada'), sesiones, porFecha, { sinCarrera: carril }) : porFecha;
      return { bloques, bloque, semanas, sesiones, actual, diasSemana, carril };
    },

    // (FBE Esencial) Sus marcas: las de la semana de marcas (la 4 de «Primeras 4 semanas», `semanas.marcas`, que llega con la
    // migración de la tanda 2) del bloque más reciente que la tenga, con la mejor serie de cada ejercicio. null si no hay
    // semana de marcas (sin esa columna, nunca) o aún no ha apuntado nada en ella.
    async marcasEsencial(atletaId) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id,nombre,fecha_inicio' });
      if (!bloques.length) return null;
      const semanas = await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) } });
      const semana = semanas.filter((w) => w.marcas === true).sort((x, y) => String(y.fecha_inicio).localeCompare(String(x.fecha_inicio)))[0];
      if (!semana) return null;
      const sesiones = await b.select('sesiones', { eq: { semana_id: semana.id }, order: [['orden', 'asc']] });
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) } }) : [];
      const series = pautas.length ? await b.select('series', { in: { sesion_ejercicio_id: pautas.map((x) => x.id) } }) : [];
      if (!series.length) return null;
      const ids = unicos([...pautas.map((x) => x.ejercicio_id), ...series.map((x) => x.sustituto_id).filter(Boolean)]);
      const ejercicios = porId(await b.select('ejercicios', { in: { id: ids }, cols: 'id,nombre,por_tiempo' }).catch(() => b.select('ejercicios', { in: { id: ids }, cols: 'id,nombre' })));
      return {
        semana, bloque: bloques.find((x) => x.id === semana.bloque_id) || null,
        completa: sesiones.length > 0 && sesiones.every((x) => x.completada), hechas: sesiones.filter((x) => x.completada).length, sesiones: sesiones.length,
        marcas: (await import('../logica/esencial-alta.js')).marcasDeSemana({ pautas, series, ejercicios }),
      };
    },

    // v0.50: las cifras de la cabecera del perfil, sin el historial de entrenamientos entero: cuántas sesiones ha
    // terminado (solo sus identificadores) y cuántos récords ha batido (los mismos de la vitrina, de su historial)
    async cuantasSesionesHechas(atletaId) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
      if (!semanas.length) return 0;
      return (await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true }, cols: 'id' })).length;
    },
    async cuantosRecords(atletaId) {
      return eventosDe(await api.historial(atletaId)).eventos.length;
    },
    // v0.50: lo que trae cada sesión de una semana (para sus tarjetas en Semana): cuántos ejercicios y series, los
    // minutos estimados y los músculos que más trabaja. Solo lee la pauta y los grupos de cada ejercicio.
    async pautasSemana(sesionIds = []) {
      const ids = unicos(sesionIds || []);
      if (!ids.length) return {};
      const pautas = await b.select('sesion_ejercicios', { in: { sesion_id: ids }, order: [['orden', 'asc']], cols: 'id,sesion_id,ejercicio_id,orden,series,descanso_seg,superserie' });
      const ejercicios = pautas.length ? porId(await b.select('ejercicios', { in: { id: unicos(pautas.map((x) => x.ejercicio_id)) }, cols: 'id,nombre,grupos_musculares' })) : {};
      const porSesion = agrupar(pautas.map((x) => ({ ...x, ejercicio: ejercicios[x.ejercicio_id] || null })), 'sesion_id');
      return Object.fromEntries(ids.map((id) => [id, resumenPautas(porSesion[id] || [])]));
    },

    // Una sesión con su prescripción, las series ya hechas, lo que hizo la última vez en cada ejercicio
    // y las alternativas equivalentes de cada uno (con su propia «última vez», por si cambia).
    async sesion(sesionId, atletaId) {
      // (v0.210, rendimiento) Lo que no depende de nada se pide a la vez nada más empezar: la sesión, sus ejercicios, la ficha,
      // las notas, las últimas series (para «la última vez») y los mensajes del coach (para «lo que te dijo»). Antes eran seis
      // o siete esperas a la base una detrás de otra; ahora, tres. (Lo que se pide antes de saber si hace falta no deja errores
      // sin recoger: si la sesión no existe, se descarta.)
      const sesionP = b.select('sesiones', { eq: { id: sesionId } });
      const pautadosP = callar(b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']] }));
      const atletaP = callar(b.select('atletas', { eq: { id: atletaId } }));
      const notasP = callar(api.notasEjercicio(atletaId));
      const recientesP = callar(recientesParaUltimas(atletaId));
      const comentP = callar(comentariosDelCoach(atletaId));
      const [sesion] = await sesionP;
      if (!sesion) throw new Error('No se encuentra la sesión.');
      const pautados = await pautadosP;
      const [[semana], [atleta], base, hechasLista] = await Promise.all([
        b.select('semanas', { eq: { id: sesion.semana_id } }),
        atletaP,
        b.select('ejercicios', { in: { id: unicos(pautados.map((p) => p.ejercicio_id)) } }).then(porId),
        b.select('series', { in: { sesion_ejercicio_id: pautados.map((p) => p.id) }, order: [['numero', 'asc']] }),
      ]);
      const extraIds = unicos([...Object.values(base).flatMap((e) => e.alternativas || []), ...hechasLista.map((s) => s.sustituto_id)]).filter((id) => !base[id]);
      const extra = extraIds.length ? porId(await b.select('ejercicios', { in: { id: extraIds } })) : {};
      const todos = { ...base, ...extra };
      const hechas = agrupar(hechasLista, 'sesion_ejercicio_id');
      const [ultimas, notas, coach] = await Promise.all([
        api.ultimasPorEjercicio(atletaId, unicos([...pautados.map((p) => p.ejercicio_id), ...extraIds]), sesionId, null, recientesP),
        notasP,
        // v0.48: lo que le dijo el coach de cada ejercicio en vídeos y sesiones anteriores (si falla, la sesión sigue)
        api.dichoPorCoach(atletaId, unicos([...pautados.map((p) => p.ejercicio_id), ...extraIds]), sesionId, todos, comentP).catch(() => ({})),
      ]);
      return {
        notas,
        coach,
        sesion,
        semana: semana || null,
        progresionAuto: atleta?.progresion_auto !== false,
        ejercicios: pautados.map((p) => {
          const ejercicio = todos[p.ejercicio_id] || { id: p.ejercicio_id, nombre: 'Ejercicio', grupos_musculares: [], alternativas: [] };
          return {
            ...p,
            ejercicio,
            alternativas: (ejercicio.alternativas || []).map((id) => todos[id]).filter((e) => e && e.activo !== false),
            hechas: hechas[p.id] || [],
            ultimas: ultimas[p.ejercicio_id] || null,
          };
        }),
        ejerciciosPorId: todos,
        ultimas,
      };
    },

    // Notas fijadas del atleta por ejercicio: { ejercicio_id: { id, texto, actualizado_en } }
    async notasEjercicio(atletaId) {
      const filas = await b.select('notas_ejercicio', { eq: { atleta_id: atletaId } }).catch(() => []);
      return Object.fromEntries(filas.map((n) => [n.ejercicio_id, n]));
    },
    // Guarda (o borra, si queda vacía) la nota de un ejercicio
    async guardarNotaEjercicio(atletaId, ejercicioId, texto) {
      const t = String(texto || '').trim().slice(0, 500);
      if (!t) { await b.delete('notas_ejercicio', { eq: { atleta_id: atletaId, ejercicio_id: ejercicioId } }); return null; }
      return (await b.upsert('notas_ejercicio', [{ atleta_id: atletaId, ejercicio_id: ejercicioId, texto: t }], 'atleta_id,ejercicio_id'))[0];
    },
    // Respuestas guardadas del coach
    async respuestasGuardadas() {
      return b.select('respuestas_guardadas', { order: [['orden', 'asc'], ['creado_en', 'asc']] });
    },

    // Para cada ejercicio, las series de la última sesión anterior en que lo hizo (también como alternativa):
    // { ejercicio_id: { sesion_id, fecha, series, pauta } }. pauta es lo que tenía pautado aquella vez (si era el pautado).
    // hasta (ISO, opcional): solo series registradas antes (el editor del coach mira «la última vez» antes de una semana)
    // (v0.210) previas: las últimas series ya pedidas (recientesParaUltimas), si quien llama las ha pedido antes
    async ultimasPorEjercicio(atletaId, ejercicioIds, excluirSesionId, hasta = null, previas = null) {
      if (!ejercicioIds.length) return {};
      const res = {};
      // excluirSesionId: una sesión o varias (el editor del coach quita las de la semana que está mirando)
      const fuera = new Set([].concat(excluirSesionId || []));
      const tope = hasta ? new Date(hasta) : null; // «hasta» sin zona = hora local (lunes a las 0:00 en España)
      const repasar = (series, pautas) => {
        for (const s of series) {
          const p = pautas[s.sesion_ejercicio_id];
          if (!p || fuera.has(p.sesion_id) || (tope && new Date(s.registrada_en) >= tope)) continue;
          const ef = s.sustituto_id || p.ejercicio_id;
          if (!ejercicioIds.includes(ef)) continue;
          const r = res[ef];
          if (!r) {
            res[ef] = {
              sesion_id: p.sesion_id, fecha: fechaDe(s.registrada_en), series: [s],
              pauta: s.sustituto_id ? null : { carga_sugerida_kg: p.carga_sugerida_kg, reps_min: p.reps_min, reps_max: p.reps_max },
            };
          } else if (r.sesion_id === p.sesion_id && !r.series.some((x) => x.id === s.id)) r.series.push(s);
        }
      };
      // Lo normal: está entre sus últimas 800 series
      const { recientes, pautas: pautasRecientes } = await (previas || recientesParaUltimas(atletaId));
      if (!recientes.length) return {};
      repasar(recientes, pautasRecientes);
      // Si no (un ejercicio que no hace desde hace meses), se busca solo ese
      const faltan = recientes.length >= 800 ? ejercicioIds.filter((id) => !res[id]) : [];
      if (faltan.length) {
        const pautasEj = await b.select('sesion_ejercicios', { in: { ejercicio_id: faltan } });
        const [conPauta, comoAlternativa] = await Promise.all([
          pautasEj.length ? b.select('series', { eq: { atleta_id: atletaId }, in: { sesion_ejercicio_id: pautasEj.map((x) => x.id) }, order: [['registrada_en', 'desc']], limit: 400 }) : [],
          b.select('series', { eq: { atleta_id: atletaId }, in: { sustituto_id: faltan }, order: [['registrada_en', 'desc']], limit: 200 }),
        ]);
        const viejas = [...conPauta, ...comoAlternativa].sort((a, c) => (a.registrada_en < c.registrada_en ? 1 : -1));
        const pautas = { ...porId(pautasEj), ...porId(await b.select('sesion_ejercicios', { in: { id: unicos(comoAlternativa.map((s) => s.sesion_ejercicio_id)) } })) };
        repasar(viejas, pautas);
      }
      // La fecha es la del día en que hizo la sesión (si se apuntó otro día, la que eligió)
      const sesiones = porId(await b.select('sesiones', { in: { id: unicos(Object.values(res).map((r) => r.sesion_id)) }, cols: 'id,fecha_realizada' }));
      for (const r of Object.values(res)) {
        r.series.sort((a, c) => a.numero - c.numero);
        if (sesiones[r.sesion_id]?.fecha_realizada) r.fecha = sesiones[r.sesion_id].fecha_realizada;
      }
      return res;
    },

    // registrada_en: cuándo se hizo la serie (la primera vez que se marcó). Corregirla después o enviarla
    // desde la cola sin conexión no cambia esa hora; si no viene, ahora. Nunca en el futuro.
    async guardarSerie({ sesion_ejercicio_id, numero, kg, reps, rpe = null, rir = null, nota = null, sustituto_id = null, registrada_en = null }, atletaId) {
      const t = registrada_en ? Date.parse(registrada_en) : NaN;
      const cuando = Number.isNaN(t) || t > Date.now() + 60000 ? new Date().toISOString() : new Date(t).toISOString();
      const fila = { sesion_ejercicio_id, numero, kg, reps, rpe, rir, nota, sustituto_id, atleta_id: atletaId, registrada_en: cuando };
      return (await b.upsert('series', [fila], 'sesion_ejercicio_id,numero'))[0];
    },
    async borrarSerie(sesionEjercicioId, numero) {
      return b.delete('series', { eq: { sesion_ejercicio_id: sesionEjercicioId, numero } });
    },
    async marcarSesion(sesionId, cambios) {
      const permitidos = ['completada', 'fecha_realizada', 'nota_atleta', 'rpe_sesion', 'duracion_min', 'dia_previsto', 'cardio_hecho'];
      if ('cardio_hecho' in cambios && cambios.cardio_hecho != null && !cardioHechoValido(cambios.cardio_hecho)) throw new Error('Revisa lo que has apuntado de cardio: modalidad y minutos enteros; los kilómetros, de 0,1 a 200');
      const limpio = Object.fromEntries(Object.entries(cambios).filter(([k]) => permitidos.includes(k)));
      // (v0.133) Sin la 056, lo hecho de cardio solo con lo que entiende la 013 (modalidad, minutos y km)
      if (limpio.cardio_hecho && Object.keys(limpio.cardio_hecho).some((k) => !CLAVES_HECHO_013.includes(k)) && (await api.carrera056().catch(() => null)) === false) {
        limpio.cardio_hecho = solo013(limpio.cardio_hecho, CLAVES_HECHO_013);
      }
      try {
        return (await b.update('sesiones', limpio, { eq: { id: sesionId } }))[0];
      } catch (e) {
        // (1.0.4) Sin la 132, la base no entiende las zonas de pulso: se guarda lo demás, sin ellas
        if (limpio.cardio_hecho?.zonas && /cardio_hecho_valido|23514/.test(`${e?.message || ''} ${e?.code || ''}`)) {
          const { zonas, ...resto } = limpio.cardio_hecho;
          return (await b.update('sesiones', { ...limpio, cardio_hecho: resto }, { eq: { id: sesionId } }))[0];
        }
        throw e;
      }
    },

    // ------------------------------------------------------------ hábitos diarios
    async habitos(atletaId, { todos = false } = {}) {
      const filas = await b.select('habitos', { eq: { atleta_id: atletaId }, order: [['orden', 'asc'], ['creado_en', 'asc']] });
      return todos ? filas : filas.filter((h) => h.activo !== false);
    },
    async registrosHabitos(atletaId, desde, hasta = null) {
      const f = { eq: { atleta_id: atletaId }, gte: { fecha: desde }, order: [['fecha', 'asc']] };
      if (hasta) f.lte = { fecha: hasta };
      return b.select('registros_habito', f);
    },
    // Apunta (o corrige) lo de un día; null lo borra
    async apuntarHabito(habitoId, fecha, valor) {
      if (valor == null) { await b.delete('registros_habito', { eq: { habito_id: habitoId, fecha } }); return null; }
      return (await b.upsert('registros_habito', [{ habito_id: habitoId, fecha, valor }], 'habito_id,fecha'))[0];
    },
    // Cada hábito activo con su día de hoy, su semana, sus rachas y su cumplimiento. Se cargan 10 semanas; si
    // una racha llega hasta el principio de lo cargado, se cargan de ese hábito hasta 400 días para contarla
    // entera (uno a uno, para no pasar del máximo de filas por consulta)
    async resumenHabitos(atletaId, hoy = hoyISO(), { todos = false } = {}) {
      const habitos = await api.habitos(atletaId, { todos });
      if (!habitos.length) return [];
      const por = agrupar(await api.registrosHabitos(atletaId, sumarDias(hoy, -70)), 'habito_id');
      return Promise.all(habitos.map(async (h) => {
        const r = resumenHabito(h, por[h.id] || [], hoy);
        if (r.rachaDias < 70 && r.rachaSemanas < 9) return r;
        const largos = await b.select('registros_habito', { eq: { habito_id: h.id }, gte: { fecha: sumarDias(hoy, -400) }, order: [['fecha', 'asc']] });
        return resumenHabito(h, largos, hoy);
      }));
    },
    async guardarHabito(atletaId, fila, id = null) {
      const campos = ['nombre', 'tipo', 'objetivo', 'unidad', 'sentido', 'dias_semana', 'icono', 'orden', 'activo'];
      const limpio = Object.fromEntries(campos.filter((c) => c in fila).map((c) => [c, fila[c]]));
      if (limpio.tipo === 'si_no') { limpio.objetivo = null; limpio.unidad = null; limpio.sentido = 'al_menos'; }
      if (id) return (await b.update('habitos', limpio, { eq: { id } }))[0];
      const actuales = await api.habitos(atletaId);
      return (await b.insert('habitos', [{ ...limpio, atleta_id: atletaId, orden: limpio.orden ?? Math.min(99, actuales.length) }]))[0];
    },
    // Quitar un hábito: si ya tiene días apuntados, se archiva (no se pierde lo hecho); si no, se borra
    async quitarHabito(id) {
      const hay = await b.select('registros_habito', { eq: { habito_id: id }, cols: 'id', limit: 1 });
      if (hay.length) return { archivado: true, habito: (await b.update('habitos', { activo: false }, { eq: { id } }))[0] };
      await b.delete('habitos', { eq: { id } });
      return { archivado: false };
    },

    // ------------------------------------------------------------ nutrición
    async planesNutricion(atletaId) {
      return b.select('planes_nutricion', { eq: { atleta_id: atletaId }, order: [['desde', 'asc']] });
    },
    // Un plan vale desde una fecha; si ya hay uno ese mismo día, se sustituye (es la misma versión, corregida)
    async guardarPlanNutricion(atletaId, fila) {
      const cifras = ['kcal', 'proteina_g', 'carbos_g', 'grasa_g', 'fibra_g', 'kcal_descanso', 'carbos_descanso_g', 'grasa_descanso_g'];
      const campos = ['desde', 'modo', 'fase', 'ritmo_pct', ...cifras, 'pautas', 'motivo'];
      const limpio = Object.fromEntries(campos.map((c) => [c, fila[c] === '' || fila[c] === undefined ? null : fila[c]]));
      if (limpio.modo === 'sin_contar') for (const c of cifras) limpio[c] = null;
      if (limpio.modo === 'kcal_proteina') for (const c of ['carbos_g', 'grasa_g', 'carbos_descanso_g', 'grasa_descanso_g']) limpio[c] = null;
      // Sin kcal de descanso no hay día de descanso: sus hidratos y grasa sobran
      if (limpio.kcal_descanso == null) { limpio.carbos_descanso_g = null; limpio.grasa_descanso_g = null; }
      for (const c of ['pautas', 'motivo']) if (limpio[c] != null) limpio[c] = String(limpio[c]).trim() || null;
      return (await b.upsert('planes_nutricion', [{ ...limpio, atleta_id: atletaId }], 'atleta_id,desde'))[0];
    },
    async borrarPlanNutricion(id) {
      return b.delete('planes_nutricion', { eq: { id } });
    },
    async registrosNutricion(atletaId, desde, hasta = null) {
      const f = { eq: { atleta_id: atletaId }, gte: { fecha: desde }, order: [['fecha', 'asc']] };
      if (hasta) f.lte = { fecha: hasta };
      return b.select('registros_nutricion', f);
    },
    // Apunta (o corrige) un día; null lo borra
    async apuntarNutricion(atletaId, fecha, datos) {
      if (datos == null) { await b.delete('registros_nutricion', { eq: { atleta_id: atletaId, fecha } }); return null; }
      const campos = ['kcal', 'proteina_g', 'carbos_g', 'grasa_g', 'fibra_g', 'completo', 'cumplido', 'nota'];
      const fila = { atleta_id: atletaId, fecha };
      for (const c of campos) if (c in datos) fila[c] = datos[c] === '' || datos[c] === undefined ? null : datos[c];
      if (typeof fila.nota === 'string') fila.nota = fila.nota.trim() || null;
      return (await b.upsert('registros_nutricion', [fila], 'atleta_id,fecha'))[0];
    },
    // Días en que entrenó (sesiones hechas) o tiene una sesión prevista, desde una fecha: para saber qué
    // objetivo tocaba (con día de descanso propio, cambia)
    async diasDeEntreno(atletaId, desde, hoy = hoyISO()) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, gte: { fecha_inicio: sumarDias(desde, -7) }, cols: 'id' }) : [];
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, cols: 'completada,fecha_realizada,dia_previsto' }) : [];
      const out = new Set();
      for (const x of sesiones) {
        // Una sesión prevista para un día que ya pasó y no se hizo no lo convierte en día de entreno
        const f = x.completada ? x.fecha_realizada : x.dia_previsto && x.dia_previsto >= hoy ? x.dia_previsto : null;
        if (f && f >= desde) out.add(f);
      }
      return out;
    },
    // Todo lo de nutrición de un atleta a una fecha: planes, 9 semanas de registros y pesos, la semana en curso y
    // las tres anteriores, el gasto adaptativo (y su evolución) y el ajuste para el ritmo del plan.
    // entrenaHoy: lo sabe la pantalla de Hoy (sesión de hoy prevista o hecha) aunque aún no esté en la base.
    // entrenaHoy: true o false si la pantalla lo sabe (sesión de hoy, o lo que elige el atleta); null, lo de la base.
    async resumenNutricion(atletaId, hoy = hoyISO(), { entrenaHoy = null } = {}) {
      // 12 semanas: las 8 de la gráfica del gasto, cada una con sus 28 días detrás
      const desde = sumarDias(lunesDe(hoy), -84);
      const [planes0, registros, pesos, entrenos] = await Promise.all([
        api.planesNutricion(atletaId),
        api.registrosNutricion(atletaId, desde),
        b.select('pesos', { eq: { atleta_id: atletaId }, gte: { fecha: desde }, order: [['fecha', 'asc']] }).catch(() => []),
        api.diasDeEntreno(atletaId, desde, hoy).catch(() => new Set()),
      ]);
      if (entrenaHoy === true) entrenos.add(hoy);
      if (entrenaHoy === false) entrenos.delete(hoy);
      // (capítulo de nutrición, punto 5) con un plan para perder, los días de más que eligió (o le puso su coach)
      const planes1 = planVigente(planes0, hoy)?.fase === 'perder' ? await import('./api-dias-mas.js').then((m) => m.planesConDiasMas(b, atletaId, planes0)).catch(() => planes0) : planes0;
      // (9/12/2026) y su pausa de dieta, si la está haciendo o la hizo: esos días tocaba su mantenimiento
      const planes = planVigente(planes1, hoy)?.fase === 'perder' ? await import('./api-pausa.js').then((m) => m.planesConPausa(b, atletaId, planes1, hoy)).catch(() => planes1) : planes1;
      const plan = planVigente(planes, hoy);
      const siguiente = planSiguiente(planes, hoy);
      const datos = { registros, pesos };
      // Las kcal que tocaban cada día (para descartar del gasto los días que parecen a medias)
      const objetivoDe = (f) => objetivoDelDia(planVigente(planes, f), entrenos.has(f), f)?.kcal ?? null;
      const gasto = gastoAdaptativo(datos, hoy, { objetivoDe });
      const tend = tendenciaPeso(pesos);
      const pesoKg = tend.length ? tend[tend.length - 1].tendencia : null;
      // Días de entreno a la semana: los de las últimas 4 semanas, divididos por las semanas que de verdad hay
      // datos (quien empezó hace dos semanas no entrena la mitad); si no hay, 4
      const recientes = [...entrenos].filter((f) => f > sumarDias(hoy, -28) && f <= hoy).sort();
      const semanasCubiertas = recientes.length ? Math.max(1, Math.min(4, Math.ceil((diasEntre(recientes[0], hoy) + 1) / 7))) : 4;
      const diasEntreno = recientes.length ? Math.max(1, Math.min(7, Math.round(recientes.length / semanasCubiertas))) : 4;
      const lunes = lunesDe(hoy);
      return {
        planes, plan, siguiente, registros, pesos, entrenos,
        hoy: registros.find((r) => r.fecha === hoy) || null,
        objetivoHoy: objetivoDelDia(plan, entrenos.has(hoy), hoy),
        semana: semanaNutricion({ registros, planes, entrenos }, lunes, hoy),
        anteriores: [1, 2, 3].map((i) => semanaNutricion({ registros, planes, entrenos }, sumarDias(lunes, -7 * i), hoy)),
        gasto, gastoSemanas: gastoPorSemanas(datos, hoy, 8, { objetivoDe }),
        pesoKg, ritmo: ritmoPeso(tend), diasEntreno,
        // Si ya hay una versión preparada para más adelante, el ajuste se calcula sobre ella (así, al aplicarlo,
        // deja de proponerse lo mismo)
        ajuste: ajusteNutricion({ plan: siguiente || plan, gasto, pesoKg, diasEntreno }),
      };
    },

    // ------------------------------------------------------------ comidas (v0.26, migración 022)
    // Tu recetario (coach): todas las recetas, sin la foto grande, y a cuántos atletas tiene asignada cada una
    async recetas() {
      const [recetas, asignadas] = await Promise.all([
        recetasConMini({ order: [['nombre', 'asc']] }).catch(falta022),
        b.select('recetas_atleta', { cols: 'id,receta_id,atleta_id,toma' }).catch(() => []),
      ]);
      const A = agrupar(asignadas, 'receta_id');
      return recetas.map((r) => ({ ...r, atletas: unicos((A[r.id] || []).map((x) => x.atleta_id)).length }));
    },
    // Una receta con su foto grande
    async receta(id) {
      return (await b.select('recetas', { eq: { id } }).catch(falta022))[0] || null;
    },
    async guardarReceta(datos, id = null) {
      const { fila, error } = limpiarReceta(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('recetas', fila, { eq: { id } }).catch(falta022))[0];
      return (await b.insert('recetas', [fila]).catch(falta022))[0];
    },
    async borrarReceta(id) {
      return b.delete('recetas', { eq: { id } });
    },
    // Copia de una receta (para cambiarle algo a un atleta sin tocar la original)
    async duplicarReceta(id) {
      const r = await api.receta(id);
      if (!r) throw new Error('No se encuentra la receta.');
      // (055) la copia no hereda el «para todo el equipo» (es para cambiarle algo a alguien)
      const { id: _i, creada_en: _c, actualizada_en: _a, para_todos: _p, ...resto } = r;
      return (await b.insert('recetas', [{ ...resto, nombre: `${r.nombre} (copia)`.slice(0, 80) }]))[0];
    },
    // El recetario de un atleta (lo ve él y su coach): sus comidas del día, sus asignaciones y las recetas, por toma
    async recetario(atletaId) {
      const [asignaciones, comidas] = await Promise.all([
        b.select('recetas_atleta', { eq: { atleta_id: atletaId }, order: [['orden', 'asc']] }).catch(falta022),
        b.select('comidas_atleta', { eq: { atleta_id: atletaId } }).catch(() => []),
      ]);
      const recetas = asignaciones.length ? await recetasConMini({ in: { id: unicos(asignaciones.map((a) => a.receta_id)) } }) : [];
      const tomas = tomasDe(comidas[0]);
      const porToma = recetarioPorToma(asignaciones, recetas);
      // Tomas con recetas que no están entre sus comidas (p. ej. le asignaste una merienda y él quitó la merienda)
      const conRecetas = ordenarTomas(Object.keys(porToma));
      // La comida que algunos días no hace (v0.27), si sigue entre sus comidas
      const opcional = comidas[0]?.opcional && tomas.includes(comidas[0].opcional) && tomas.length >= 2 ? comidas[0].opcional : null;
      return { tomas, opcional, eligio: !!comidas[0], conRecetas, porToma, asignaciones, recetas, cambios: asignaciones.filter((a) => a.cambio_pedido_en).length };
    },
    // (pulido 2.4) Lo que «Tu menú de hoy» necesita del recetario, sin bajarlo: qué comidas hace y si tiene recetas
    async recetarioDeHoy(atletaId) {
      const [asignaciones, comidas] = await Promise.all([
        b.select('recetas_atleta', { eq: { atleta_id: atletaId }, cols: 'id,receta_id,toma' }).catch(falta022),
        b.select('comidas_atleta', { eq: { atleta_id: atletaId } }).catch(() => []),
      ]);
      return { tomas: tomasDe(comidas[0]), asignaciones };
    },
    // Cuántas comidas hace al día (las elige el atleta o el coach). opcional (solo el coach; undefined = no se
    // toca): la que algunos días no hace
    async guardarComidas(atletaId, tomas, opcional) {
      const xs = ordenarTomas(tomas);
      if (!xs.length) throw new Error('Elige al menos una comida.');
      const fila = { atleta_id: atletaId, tomas: xs };
      if (opcional !== undefined) fila.opcional = opcional && xs.includes(opcional) && xs.length >= 2 ? opcional : null;
      return (await b.upsert('comidas_atleta', [fila], 'atleta_id').catch(falta022).catch(falta023))[0];
    },
    // Coach: poner una receta en su recetario (en una o varias tomas). Si ya la tiene en esa toma, se deja como
    // está (su factor y tu nota no se pierden: se cambian desde la asignación)
    async asignarReceta(atletaId, recetaId, tomas, { factor = 1, nota = null, variante = null } = {}) {
      const lista = Array.isArray(tomas) ? tomas : [tomas];
      if (!lista.length) throw new Error('Elige en qué comida va.');
      // (para el mismo tipo de día: con días sin una comida, puede estar una vez para cada tipo)
      const ya = new Set((await b.select('recetas_atleta', { eq: { atleta_id: atletaId, receta_id: recetaId } }).catch(falta022))
        .filter((x) => (x.variante || null) === (variante || null)).map((x) => x.toma));
      const filas = lista.filter((toma) => !ya.has(toma)).map((toma) => ({ atleta_id: atletaId, receta_id: recetaId, toma, factor: Number(factor) || 1, nota: nota?.trim() || null,
        ...(variante ? { variante } : {}) }));
      if (!filas.length) return [];
      return b.insert('recetas_atleta', filas).catch(falta022).catch(falta023);
    },
    async cambiarAsignacion(id, cambios) {
      const c = {};
      for (const k of ['factor', 'nota', 'orden', 'toma', 'variante']) if (k in cambios) c[k] = cambios[k] === '' ? null : cambios[k];
      if ('nota' in c && typeof c.nota === 'string') c.nota = c.nota.trim() || null;
      return (await b.update('recetas_atleta', c, { eq: { id } }).catch(falta023))[0];
    },
    async quitarReceta(asignacionId) {
      return b.delete('recetas_atleta', { eq: { id: asignacionId } });
    },
    // Atleta: favorita, y pedir (o retirar) que se la cambien
    async recetaFavorita(asignacionId, favorita) {
      return (await b.update('recetas_atleta', { favorita: !!favorita }, { eq: { id: asignacionId } }))[0];
    },
    async pedirCambioReceta(asignacionId, nota = null) {
      const t = nota == null ? null : String(nota).trim().slice(0, 300) || null;
      return (await b.update('recetas_atleta', nota === false ? { cambio_pedido_en: null, cambio_nota: null } : { cambio_pedido_en: new Date().toISOString(), cambio_nota: t }, { eq: { id: asignacionId } }))[0];
    },
    // Coach: dar por resuelta la petición
    async resolverCambioReceta(asignacionId) {
      return (await b.update('recetas_atleta', { cambio_pedido_en: null, cambio_nota: null }, { eq: { id: asignacionId } }))[0];
    },
    // El menú de una semana (de lunes a domingo)
    async menuSemana(atletaId, lunes) {
      return b.select('menu_comidas', { eq: { atleta_id: atletaId }, gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) }, order: [['fecha', 'asc'], ['orden', 'asc']] }).catch(falta022);
    },
    // (9/12/2026, nutrición: unir lo que hay) su menú entre dos fechas (para «Lo que sueles poner») y volver a poner algo de entonces
    async menuEntre(atletaId, desde, hasta) {
      return b.select('menu_comidas', { eq: { atleta_id: atletaId }, gte: { fecha: desde }, lte: { fecha: hasta }, cols: 'fecha,toma,receta_id,texto,raciones,kcal,proteina_g,carbos_g,grasa_g,fuera,con_foto', order: [['fecha', 'asc']] })
        // (sin la 079, la base no tiene «fuera» ni «con_foto»)
        .catch(() => b.select('menu_comidas', { eq: { atleta_id: atletaId }, gte: { fecha: desde }, lte: { fecha: hasta }, cols: 'fecha,toma,receta_id,texto,raciones,kcal,proteina_g,carbos_g,grasa_g', order: [['fecha', 'asc']] }).catch(falta022));
    },
    async repetirMenu(atletaId, fila) {
      if (!fila?.texto || !fila.fecha || !fila.toma) throw new Error('No se ha podido repetir esa comida.');
      return (await b.insert('menu_comidas', [{ ...fila, atleta_id: atletaId }]).catch(falta022))[0];
    },
    // Los días de una semana en que no hace su comida opcional (v0.27): ['2026-11-03', …]. Sin la 023, ninguno
    async diasSin(atletaId, lunes) {
      return (await b.select('menu_dias', { eq: { atleta_id: atletaId }, gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) }, cols: 'fecha' })
        .catch((e) => { if (/menu_dias/.test(e?.message || '') && /schema cache|does not exist|no existe/i.test(e?.message || '')) return []; throw e; })).map((x) => x.fecha);
    },
    async marcarDiaSin(atletaId, fecha, sin) {
      // (insert y no upsert: el atleta no tiene permiso de cambiar filas, solo de crearlas y borrarlas)
      if (sin) return (await b.insert('menu_dias', [{ atleta_id: atletaId, fecha }]).catch((e) => { if (/duplicate|23505|ya existe/i.test(`${e?.message} ${e?.code}`)) return [{ atleta_id: atletaId, fecha }]; return falta023(e); }))[0];
      return b.delete('menu_dias', { eq: { atleta_id: atletaId, fecha } });
    },
    // Apuntar en el menú una receta del recetario ({ asignacion }) o un texto ({ texto, macros })
    async apuntarMenu(atletaId, datos) {
      const fila = entradaMenu(datos);
      if (!fila) throw new Error('Escribe qué vas a comer.');
      return (await b.insert('menu_comidas', [{ ...fila, atleta_id: atletaId }]).catch(falta022))[0];
    },
    async cambiarMenu(entrada, cambios) {
      const c = { ...cambios };
      if ('raciones' in c) Object.assign(c, cambiarRaciones(entrada, c.raciones));
      if ('texto' in c) { c.texto = String(c.texto || '').trim().slice(0, 120); if (!c.texto) throw new Error('Escribe qué vas a comer.'); }
      return (await b.update('menu_comidas', c, { eq: { id: entrada.id } }))[0];
    },
    async borrarMenu(id) {
      return b.delete('menu_comidas', { eq: { id } });
    },
    // ------------------------------------------------------------ la foto del plato y comer fuera (v0.174, migración 079)
    // ¿Está la migración? (para no ofrecer lo que la base aún no tiene). null: no se ha podido saber
    async platosDisponibles() {
      if (!api._v079) {
        const pr = b.select('menu_fotos', { limit: 1, cols: 'entrada_id' }).then(() => true).catch((e) => (falta079(e) ? false : null));
        api._v079 = pr;
        // Una vez por sesión, la limpieza de las fotos de más de 30 días (no depende de que la base tenga pg_cron)
        pr.then((x) => { if (x === true) b.rpc('platos_limpiar', {}).catch(() => {}); });
        pr.then((x) => { if (x == null && api._v079 === pr) api._v079 = null; });
      }
      return api._v079;
    },
    // La foto de una comida: de una que ya está en el menú (entrada) o de una nueva ({ fecha, toma, texto }). Queda hecha.
    async guardarFotoPlato(atletaId, { entrada = null, fecha = null, toma = null, texto = null, foto, mini }) {
      if (!fotoValida(foto, MAX_FOTO) || !fotoValida(mini, MAX_MINI)) throw new Error('No se ha podido preparar la foto. Prueba con otra.');
      // Sin entrada, la comida se apunta en la misma llamada que la foto: o las dos cosas o ninguna
      const fila = entrada ? null : entradaMenu({ fecha, toma, texto: String(texto || '').trim() || TEXTO_FOTO });
      if (!entrada && !fila) throw new Error('Ese texto no vale.');
      let id;
      try {
        id = await b.rpc('plato_foto_guardar', entrada ? { p_entrada: entrada.id, p_foto: foto, p_mini: mini }
          : { p_entrada: null, p_foto: foto, p_mini: mini, p_fecha: fila.fecha, p_toma: fila.toma, p_texto: fila.texto });
      } catch (err) { if (falta079(err)) throw new Error(AVISO_079); throw err; }
      return { ...(entrada || { ...fila, atleta_id: atletaId }), id: entrada?.id || id, hecho: true, con_foto: true };
    },
    async quitarFotoPlato(entradaId) {
      try { await b.rpc('plato_foto_quitar', { p_entrada: entradaId }); } catch (e) { if (falta079(e)) throw new Error(AVISO_079); throw e; }
    },
    // Las miniaturas de las fotos de unos días (la semana del menú): [{ entrada_id, fecha, mini }]
    async fotosPlatos(atletaId, desde, hasta) {
      try { return await b.select('menu_fotos', { eq: { atleta_id: atletaId }, gte: { fecha: desde }, lte: { fecha: hasta }, cols: 'entrada_id,fecha,mini,creado_en', order: [['fecha', 'asc'], ['creado_en', 'asc']] }); }
      catch (e) { if (falta079(e)) return []; throw e; }
    },
    // La foto entera de una comida (null si ya no se guarda)
    // (coach) cuántas fotos de platos ha subido cada atleta en una semana: { atleta_id: n }
    async platosDeLaSemana(lunes) {
      try {
        const out = {};
        for (const f of await b.select('menu_fotos', { gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) }, cols: 'atleta_id' })) out[f.atleta_id] = (out[f.atleta_id] || 0) + 1;
        return out;
      } catch (e) { if (falta079(e)) return {}; throw e; }
    },
    async fotoPlato(entradaId) {
      try { return (await b.select('menu_fotos', { eq: { entrada_id: entradaId }, cols: 'entrada_id,foto,creado_en', limit: 1 }))[0] || null; }
      catch (e) { if (falta079(e)) return null; throw e; }
    },
    // ------------------------------------------------------------ «A su medida» (migración 080)
    // Lo que el coach le escribe a ese atleta (frases por momento, las de sus ejercicios y sus márgenes de peso): va en
    // su ficha (atletas.propio). Vacío, se queda en null y el atleta ve lo de siempre. Devuelve lo guardado.
    async guardarPropio(atletaId, propio) {
      const valor = paraGuardarPropio(propio);
      // (la base admite 40 kB; con todas las frases al tope y llenas de tildes se podría pasar)
      if (valor && new TextEncoder().encode(JSON.stringify(valor)).length > 38000) throw new Error('Son demasiadas frases (o demasiado largas) para guardarlas todas: quita alguna.');
      try { await b.update('atletas', { propio: valor }, { eq: { id: atletaId } }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      return valor;
    },
    // ¿Está la 080? (para la versión de la política). null: no se ha podido saber
    async aMedida080() {
      if (!api._v080) {
        const pr = b.select('atletas_imagenes', { limit: 1, cols: 'hueco' }).then(() => true).catch((e) => (falta080(e) ? false : null));
        api._v080 = pr;
        pr.then((x) => { if (x == null && api._v080 === pr) api._v080 = null; });
      }
      return api._v080;
    },
    // Qué huecos de imagen tiene puestos un atleta: { perfil: 'cuándo', … }. Sin la 080, null (y no se ofrece).
    // Se recuerda mientras la app está abierta (el coach, al cambiarlas, lo vacía).
    async huecosPropios(atletaId) {
      if (!atletaId) return {};
      const ya = huecosMemo.get(atletaId);
      if (ya && Date.now() - ya.t < 600000) return ya.pr;
      const pr = b.select('atletas_imagenes', { eq: { atleta_id: atletaId }, cols: 'hueco,actualizada_en' })
        .then((l) => Object.fromEntries((l || []).filter((x) => CLAVES_HUECO.includes(x.hueco)).map((x) => [x.hueco, x.actualizada_en])))
        .catch((e) => { huecosMemo.delete(atletaId); if (falta080(e)) return null; throw e; });
      huecosMemo.set(atletaId, { t: Date.now(), pr });
      return pr;
    },
    // La imagen de un hueco (data URL), o null. Solo se pide si ese hueco está puesto; se recuerda mientras la app está abierta.
    async imagenPropia(atletaId, hueco) {
      const huecos = await api.huecosPropios(atletaId).catch(() => null);
      if (!huecos?.[hueco]) return null;
      const k = `${atletaId}:${hueco}:${huecos[hueco]}`;
      if (imagenesMemo.has(k)) return imagenesMemo.get(k);
      const pr = b.select('atletas_imagenes', { eq: { atleta_id: atletaId, hueco }, cols: 'imagen' })
        .then((l) => (imagenValida(l?.[0]?.imagen) ? l[0].imagen : null)).catch(() => { imagenesMemo.delete(k); return null; });
      imagenesMemo.set(k, pr);
      return pr;
    },
    // (coach) pone o cambia la imagen de un hueco (ya reducida, como data URL) y la quita
    async ponerImagenPropia(atletaId, hueco, imagen) {
      if (!CLAVES_HUECO.includes(hueco)) throw new Error('Ese hueco no vale.');
      if (!imagenValida(imagen)) throw new Error('Esa imagen no vale: tiene que ser una foto o un dibujo (JPEG o WebP) y no pesar demasiado.');
      try { await b.rpc('a_medida_imagen_poner', { p_atleta: atletaId, p_hueco: hueco, p_imagen: imagen }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      huecosMemo.delete(atletaId);
    },
    async quitarImagenPropia(atletaId, hueco) {
      try { await b.rpc('a_medida_imagen_quitar', { p_atleta: atletaId, p_hueco: hueco }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      huecosMemo.delete(atletaId);
    },
    // Comer fuera: esa comida la hace fuera de casa y cuenta como hecha
    async apuntarFuera(atletaId, { fecha, toma, texto = null, hecho = true }) {
      const fila = entradaMenu({ fecha, toma, texto: String(texto || '').trim() || TEXTO_FUERA });
      if (!fila) throw new Error('Ese texto no vale.');
      try { return (await b.insert('menu_comidas', [{ ...fila, atleta_id: atletaId, fuera: true, hecho: hecho !== false }]))[0]; }
      catch (e) { if (falta079(e)) throw new Error(AVISO_079); return falta022(e); }
    },
    // Copiar el menú de una semana a otra (lo que ya hubiera en la de destino se queda)
    async copiarMenuSemana(atletaId, lunesOrigen, lunesDestino) {
      const [origen, destino, asignadas, delEquipo] = await Promise.all([api.menuSemana(atletaId, lunesOrigen), api.menuSemana(atletaId, lunesDestino),
        b.select('recetas_atleta', { eq: { atleta_id: atletaId }, cols: 'receta_id' }).catch(falta022),
        // (055) y las del recetario del equipo, que también se pueden poner en el menú
        b.select('recetas', { eq: { para_todos: true }, cols: 'id' }).then((x) => x.map((r) => ({ receta_id: r.id }))).catch(() => [])]);
      // Una receta que ya no está en su recetario se copia como texto (la base no deja ponerla); lo que ya está
      // en la semana de destino no se duplica (al darle dos veces, por ejemplo)
      const enRecetario = new Set([...asignadas, ...delEquipo].map((x) => x.receta_id));
      const yaEsta = new Set(destino.map((e) => `${e.fecha}|${e.toma}|${e.texto}`));
      const filas = copiarMenu(origen, lunesOrigen, lunesDestino)
        .filter((f) => !yaEsta.has(`${f.fecha}|${f.toma}|${f.texto}`))
        .map((f) => ({ ...f, receta_id: f.receta_id && enRecetario.has(f.receta_id) ? f.receta_id : null, atleta_id: atletaId }));
      // Y los días sin su comida opcional, igual
      const [sinO, sinD] = await Promise.all([api.diasSin(atletaId, lunesOrigen), api.diasSin(atletaId, lunesDestino)]);
      const dias = sinO.map((f) => sumarDias(lunesDestino, diasEntre(lunesOrigen, f))).filter((f) => !sinD.includes(f));
      for (const fecha of dias) await api.marcarDiaSin(atletaId, fecha, true); // uno a uno: si alguno ya estaba, los demás se copian igual
      if (!filas.length) return [];
      return b.insert('menu_comidas', filas);
    },
    // Vaciar una semana del menú
    async vaciarMenuSemana(atletaId, lunes) {
      await b.delete('menu_dias', { eq: { atleta_id: atletaId }, gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) } })
        .catch((e) => { if (!(/menu_dias/.test(e?.message || '') && /schema cache|does not exist|no existe/i.test(e?.message || ''))) throw e; });
      return b.delete('menu_comidas', { eq: { atleta_id: atletaId }, gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) } });
    },

    // ------------------------------------------------------------ plan de la semana
    // El día que el atleta piensa hacer una sesión (null = sin día). Pasa por la cola si no hay conexión.
    async planificarSesion(sesionId, dia) {
      return (await b.update('sesiones', { dia_previsto: dia || null }, { eq: { id: sesionId } }))[0];
    },

    // ------------------------------------------------------------ atleta: check-in
    // Con lo que le pregunta su coach: los apartados (null = todos) y sus preguntas
    async checkin(atletaId, lunes) {
      const [checkin] = await b.select('checkins', { eq: { atleta_id: atletaId, semana_inicio: lunes } });
      const [molestias, pesos, medidas, atleta, preguntas, anterior, molestiasAnterior] = await Promise.all([
        b.select('molestias', { eq: { atleta_id: atletaId, semana_inicio: lunes } }),
        b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'desc']], limit: 2 }),
        b.select('medidas', { eq: { atleta_id: atletaId }, order: [['fecha', 'desc']], limit: 2 }),
        // Toda la fila (sin nombrar columnas: así funciona también sin la migración 018)
        b.select('atletas', { eq: { id: atletaId } }).then((x) => x[0] || null).catch(() => null),
        api.preguntasCheckin(atletaId).catch(() => []),
        // (054) el de la semana anterior, para «igual que la semana pasada»
        b.select('checkins', { eq: { atleta_id: atletaId, semana_inicio: sumarDias(lunes, -7) } }).then((x) => x[0] || null).catch(() => null),
        // (personalización 3) las molestias de la semana anterior, para preguntarle cómo siguen
        b.select('molestias', { eq: { atleta_id: atletaId, semana_inicio: sumarDias(lunes, -7) } }).catch(() => []),
      ]);
      return { checkin: checkin || null, molestias, pesos, medidas, apartados: atleta?.checkin_apartados ?? null, nutricion: atleta?.nutricion !== false, preguntas, anterior, molestiasAnterior };
    },
    // (v0.256, 109) escala10: quien va por su cuenta apunta sus molestias de 0 a 10, con las zonas del cuestionario de
    // lesiones; se guarda el valor y, con él, la intensidad de siempre (0, 1-2 leve, 3-5 moderada, 6-10 grave)
    async guardarCheckin(atletaId, lunes, datos, molestias = {}, pesoKg = null, { escala10 = false } = {}) {
      const campos = ['horas_sueno', 'energia', 'recuperacion', 'motivacion', 'animo', 'fc_reposo', 'hrv', 'adherencia_desayuno',
        'adherencia_comida', 'adherencia_merienda', 'adherencia_cena', 'calorias_media', 'pasos_media', 'saciedad',
        'satisfaccion_dieta', 'notas'];
      const fila = { atleta_id: atletaId, semana_inicio: lunes };
      for (const c of campos) fila[c] = datos[c] === '' || datos[c] === undefined ? null : datos[c];
      // (131, nativas) sin ánimo, la fila no lo nombra; y si la base aún no tiene la columna, se guarda lo demás
      if (fila.animo == null) delete fila.animo;
      // Las respuestas a las preguntas del coach ({ id de la pregunta: valor }); si no vienen, no se tocan
      if ('respuestas' in datos) fila.respuestas = datos.respuestas && Object.keys(datos.respuestas).length ? datos.respuestas : null;
      let guardado;
      try {
        [guardado] = await b.upsert('checkins', [fila], 'atleta_id,semana_inicio');
      } catch (e) {
        if (!('animo' in fila) || !/\banimo\b/.test(`${e?.message || ''} ${e?.details || ''}`)) throw e;
        const { animo: _sin, ...resto } = fila;
        [guardado] = await b.upsert('checkins', [resto], 'atleta_id,semana_inicio');
      }
      const conDolor = Object.entries(molestias).filter(([, v]) => Number(v) > 0);
      if (conDolor.length) {
        const i10 = (v) => (v <= 2 ? 1 : v <= 5 ? 2 : 3);
        await b.upsert('molestias', conDolor.map(([zona, v]) => (escala10 ? { atleta_id: atletaId, semana_inicio: lunes, zona, valor: Number(v), intensidad: i10(Number(v)) }
          : { atleta_id: atletaId, semana_inicio: lunes, zona, intensidad: Number(v) })), 'atleta_id,semana_inicio,zona');
      }
      const sinDolor = Object.entries(molestias).filter(([, v]) => Number(v) === 0).map(([z]) => z);
      if (sinDolor.length) await b.delete('molestias', { eq: { atleta_id: atletaId, semana_inicio: lunes }, in: { zona: sinDolor } });
      if (pesoKg) await api.guardarPeso(atletaId, hoyISO(), pesoKg);
      return guardado;
    },
    // ------------------------------------------------------------ check-in a medida
    // Las preguntas del coach para ese atleta: las suyas y las de todos, en orden (archivadas, si se piden)
    async preguntasCheckin(atletaId, { archivadas = false } = {}) {
      const [suyas, todos] = await Promise.all([
        b.select('preguntas_checkin', { eq: { atleta_id: atletaId } }),
        b.select('preguntas_checkin', { nulo: ['atleta_id'] }),
      ]);
      return preguntasDe([...suyas, ...todos], atletaId, { archivadas });
    },
    // Crea o cambia una pregunta (atleta_id null = para todos). La unidad solo va en las de número y las
    // etiquetas, en las de escala.
    async guardarPregunta(fila, id = null) {
      const t = (v) => { const x = String(v ?? '').replace(/\s+/g, ' ').trim(); return x || null; };
      const tipo = fila.tipo || 'escala';
      const limpio = {
        texto: t(fila.texto), tipo,
        unidad: tipo === 'numero' ? t(fila.unidad) : null,
        ayuda: t(fila.ayuda),
        etiqueta_min: tipo === 'escala' ? t(fila.etiqueta_min) : null,
        etiqueta_max: tipo === 'escala' ? t(fila.etiqueta_max) : null,
      };
      if (!limpio.texto) throw new Error('Escribe la pregunta');
      if (!id) await comprobarCupoPreguntas(fila.atleta_id || null);
      if (id) {
        if ('atleta_id' in fila) limpio.atleta_id = fila.atleta_id || null;
        if ('activa' in fila) limpio.activa = !!fila.activa;
        return (await b.update('preguntas_checkin', limpio, { eq: { id } }))[0];
      }
      // Al final de las que ya tiene
      const ya = fila.atleta_id ? await api.preguntasCheckin(fila.atleta_id, { archivadas: true }) : await b.select('preguntas_checkin', { nulo: ['atleta_id'] });
      const orden = Math.min(99, ya.reduce((m, p) => Math.max(m, (p.orden ?? 0) + 1), 0));
      return (await b.insert('preguntas_checkin', [{ ...limpio, atleta_id: fila.atleta_id || null, orden }]))[0];
    },
    // Quitar una pregunta: si ya tiene respuestas, se archiva (para no perderlas); si no, se borra. La base no
    // deja borrar una con respuestas: si alguien la responde justo ahora, se archiva igual.
    async quitarPregunta(id) {
      const [p] = await b.select('preguntas_checkin', { eq: { id } });
      if (!p) return { archivado: false };
      const archivar = async () => ({ archivado: true, pregunta: (await b.update('preguntas_checkin', { activa: false }, { eq: { id } }))[0] });
      const checkins = await b.select('checkins', { ...(p.atleta_id ? { eq: { atleta_id: p.atleta_id } } : {}), cols: 'id,respuestas' });
      if (checkins.some((c) => c.respuestas && id in c.respuestas)) return archivar();
      try { await b.delete('preguntas_checkin', { eq: { id } }); } catch (e) { if (/para no perderlas/.test(e.message || '')) return archivar(); throw e; }
      return { archivado: false };
    },
    async recuperarPregunta(id) {
      const [p] = await b.select('preguntas_checkin', { eq: { id } });
      if (p && p.activa === false) await comprobarCupoPreguntas(p.atleta_id ?? null);
      return (await b.update('preguntas_checkin', { activa: true }, { eq: { id } }))[0];
    },
    // El peso: 'diario' (en «Tu día», de entrada) o 'semanal' (en el check-in). Migración 026.
    async guardarFrecuenciaPeso(atletaId, frecuencia) {
      if (!['diario', 'semanal'].includes(frecuencia)) throw new Error('El peso va a diario o una vez a la semana');
      return (await b.update('atletas', { peso_frecuencia: frecuencia }, { eq: { id: atletaId } }).catch(falta026))[0];
    },
    // Qué apartados del check-in se le preguntan (null o todos = todos)
    async guardarApartadosCheckin(atletaId, lista) {
      const validos = lista == null ? null : APARTADOS_CHECKIN.map(([k]) => k).filter((k) => lista.includes(k));
      const valor = validos == null || validos.length === APARTADOS_CHECKIN.length ? null : validos;
      return (await b.update('atletas', { checkin_apartados: valor }, { eq: { id: atletaId } }))[0];
    },

    // ------------------------------------------------------------ cuestionario inicial
    async cuestionario(atletaId) {
      return (await b.select('cuestionarios', { eq: { atleta_id: atletaId } }))[0] || null;
    },
    // Guarda lo que venga (se puede ir paso a paso); completar lo da por terminado (la fecha la pone la base)
    async guardarCuestionario(atletaId, datos, { completar = false } = {}) {
      const fila = { atleta_id: atletaId, ...limpiarCuestionario(datos) };
      // (3/12/2026) lo nuevo del cuestionario completo de FBE Equipo (su limpieza se carga solo al guardarlo)
      if ('inicial' in datos || 'salud_extra' in datos) {
        const ci = await import('../logica/cuestionario-inicial.js');
        if ('inicial' in datos) fila.inicial = ci.limpiarInicial(datos.inicial);
        if ('salud_extra' in datos) fila.salud_extra = ci.limpiarSaludExtra(datos.salud_extra);
      }
      if (completar) fila.completado_en = new Date().toISOString();
      try {
        return (await b.upsert('cuestionarios', [fila], 'atleta_id'))[0];
      } catch (e) {
        // (120) Una base sin la 120 no admite «Tengo la tensión alta» (la app no la pregunta sin ella): se guarda lo demás
        if (Array.isArray(fila.otras) && fila.otras.includes('tension_alta') && /cuestionarios_valido/.test(String(e?.message || ''))) {
          return api.guardarCuestionario(atletaId, { ...datos, otras: fila.otras.filter((o) => o !== 'tension_alta') }, { completar });
        }
        // (119) Una base sin la 119 aún no tiene lo nuevo del cuestionario completo: se guarda lo demás (y lo nuevo, nada)
        if (('inicial' in fila || 'salud_extra' in fila) && /inicial|salud_extra/.test(String(e?.message || ''))) {
          const { inicial, salud_extra: se, ...sin } = fila;
          return (await b.upsert('cuestionarios', [sin], 'atleta_id'))[0];
        }
        // Una base sin la migración 016 aún no tiene «objetivos»: se guarda el principal, como antes
        // (y una sin la 099, «gustos»: se guarda lo demás)
        if ('gustos' in fila && /gustos/.test(String(e?.message || ''))) { const { gustos, ...sin } = fila; return (await b.upsert('cuestionarios', [sin], 'atleta_id'))[0]; }
        if (!('objetivos' in fila) || !/objetivos/.test(String(e?.message || ''))) throw e;
        const { objetivos, ...sinLista } = fila;
        return (await b.upsert('cuestionarios', [sinLista], 'atleta_id'))[0];
      }
    },
    // (3/12/2026, 119) la ficha inicial y lo leído de «Entrenar con cabeza», en datos/api-equipo.js (se carga al usarlo)
    async medidasDePartida(atletaId, fecha = null) { return (await import('./api-equipo.js')).medidasDePartida(b, atletaId, fecha); },
    async conceptosLeidos(atletaId) { return (await import('./api-equipo.js')).conceptosLeidos(b, atletaId); },
    async marcarConcepto(atletaId, concepto, leido = true) { return (await import('./api-equipo.js')).marcarConcepto(b, atletaId, concepto, leido); },
    // El coach le pide que lo rellene (o que lo actualice): le llega un aviso y lo ve en Hoy
    async pedirCuestionario(atletaId) {
      return (await b.upsert('cuestionarios', [{ atleta_id: atletaId, pedido_en: new Date().toISOString() }], 'atleta_id'))[0];
    },
    async revisarCuestionario(id, revisado = true) {
      return (await b.update('cuestionarios', { revisado_en: revisado ? new Date().toISOString() : null }, { eq: { id } }))[0];
    },
    async borrarCuestionario(id) {
      return b.delete('cuestionarios', { eq: { id } });
    },
    // Borra solo lo de salud (también sin consentimiento: por ejemplo, después de retirarlo)
    async borrarSaludCuestionario(atletaId) {
      const fila = (await b.update('cuestionarios', { ...SIN_SALUD }, { eq: { atleta_id: atletaId } }).catch((e) => {
        // (sin la 119, no hay salud_extra que borrar)
        if (!/salud_extra/.test(String(e?.message || ''))) throw e;
        const { salud_extra: _, ...sin } = SIN_SALUD;
        return b.update('cuestionarios', sin, { eq: { atleta_id: atletaId } });
      }))[0] || null;
      // (v0.254, 107) y su lista de medicación confirmada (sin la 107, no hay nada que borrar)
      await b.delete('medicacion_atleta', { eq: { atleta_id: atletaId } }).catch(() => null);
      return fila;
    },

    // Pesos de los últimos días (para la tendencia), del más antiguo al más reciente
    async pesos(atletaId, dias = 120) {
      return b.select('pesos', { eq: { atleta_id: atletaId }, gte: { fecha: sumarDias(hoyISO(), -dias) }, order: [['fecha', 'asc']] });
    },
    async guardarPeso(atletaId, fecha, kg) {
      const r = (await b.upsert('pesos', [{ atleta_id: atletaId, fecha, kg: Number(kg) }], 'atleta_id,fecha'))[0];
      // (salud 11) en la app de iPhone, también a Salud (App.jsx lo escucha)
      try { globalThis.dispatchEvent?.(new CustomEvent('fbe-peso', { detail: { atletaId, fecha, kg: Number(kg) } })); } catch { /* */ }
      return r;
    },
    async medidas(atletaId) {
      return b.select('medidas', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] });
    },
    // Solo cambia las medidas que vienen (apuntar el pecho no borra la cintura que ya estaba de ese día);
    // una medida vacía ('') sí se borra
    async guardarMedidas(atletaId, fecha, datos) {
      const fila = { atleta_id: atletaId, fecha };
      for (const k of ['cintura_cm', 'cadera_cm', 'pecho_cm', 'brazo_cm', 'muslo_cm', 'pantorrilla_cm', 'notas']) {
        if (datos[k] !== undefined) fila[k] = datos[k] === '' ? null : datos[k];
      }
      return (await b.upsert('medidas', [fila], 'atleta_id,fecha'))[0];
    },

    // ------------------------------------------------------------ progreso (atleta y coach)
    // Todas las series del atleta con su fecha y el ejercicio con el que se hicieron (la alternativa, si cambió).
    async historial(atletaId) {
      const clave = `${uid()}:${atletaId}`;  // por usuario: con otra sesión, otra respuesta (y otros permisos)
      const ya = historiales.get(clave);
      if (ya && ya.gen === generacion && Date.now() - ya.t < 4000) return copiaHistorial(await ya.p);
      const p = api.historialSinCompartir(atletaId);
      const entrada = { gen: generacion, t: Date.now(), p };
      // (v0.207) se recuerdan los de varios atletas (antes, solo el último): Revisar pide los de varios a la vez y cada
      // uno borraba el del anterior. Los viejos (más de 4 s o de antes de una escritura) se van solos al pedir otro
      for (const [k, v] of historiales) if (v.gen !== generacion || Date.now() - v.t >= 4000) historiales.delete(k);
      historiales.delete(clave);
      historiales.set(clave, entrada);
      for (const k of [...historiales.keys()].slice(0, Math.max(0, historiales.size - 8))) historiales.delete(k);
      p.catch(() => { if (historiales.get(clave) === entrada) historiales.delete(clave); });
      return copiaHistorial(await p);
    },
    // (pulido 3.1) El historial ya no se baja entero en cada visita. Lo antiguo (las series anteriores a un «corte»)
    // se guarda en el dispositivo, con la copia de siempre (por cuenta, se borra al cerrar la sesión), y cada vez se
    // pregunta a la base por su huella (migración 048: una respuesta de unas letras). Si es la de lo guardado, solo
    // se piden las series desde el corte; si no (se cambió o se borró algo antiguo), se baja todo otra vez. El corte
    // se va adelantando solo. Sin la migración, se baja entero como hasta ahora (ya sin las columnas que no se usan).
    async historialSinCompartir(atletaId) {
      const yo = uid();
      let g = null, desdeCorte = null;
      const k = `${yo}:${atletaId}`;
      if (guardandoHistorial.has(k)) await guardandoHistorial.get(k);
      if (yo && atletaId && con048 !== false) {
        g = historialesGuardados.get(k) || (notaHistorial().includes(k) ? (await copiaDelMovil().leer(yo, CLAVE_HISTORIAL(atletaId)).catch(() => null))?.datos : null) || null;
        if (g && !(typeof g.corte === 'string' && typeof g.huella === 'string' && Array.isArray(g.filas))) g = null;
        if (g) {
          // (v0.207) la huella y lo nuevo desde el corte se piden a la vez: casi siempre cuadra y lo nuevo ya está aquí
          // (una espera menos por atleta); si no cuadra, lo pedido no se usa y se baja todo, como antes
          desdeCorte = b.select('series', { eq: { atleta_id: atletaId }, gte: { registrada_en: g.corte }, order: [['registrada_en', 'asc']] });
          desdeCorte.catch(() => {});
          try { if ((await b.rpc('historial_huella', { p_atleta: atletaId, p_antes: g.corte })) === g.huella) con048 = true; else g = null; } catch (e) { if (!falta048(e)) throw e; con048 = false; g = null; }
        }
      }
      // Lo nuevo (o todo): las series con, de su pauta, la sesión y el ejercicio, y el día de la sesión
      // (todas: el adaptador de Supabase pagina de 1000 en 1000; con un tope, a los pocos años se perderían las más nuevas)
      const series = await (g && desdeCorte ? desdeCorte : b.select('series', { eq: { atleta_id: atletaId }, order: [['registrada_en', 'asc']] }));
      const pautas = porId(series.length ? await b.select('sesion_ejercicios', { in: { id: unicos(series.map((s) => s.sesion_ejercicio_id)) }, cols: 'id,sesion_id,ejercicio_id' }) : []);
      const sesIds = unicos(Object.values(pautas).map((p) => p.sesion_id));
      // Los nombres de los ejercicios, siempre de ahora (son pocos y pueden cambiar). (v0.207) a la vez que los días de
      // las sesiones: los dos salen ya de las pautas
      const ejIds = unicos([...(g ? g.filas : []).flatMap((s) => [s._pautado, s.sustituto_id]), ...series.flatMap((s) => [pautas[s.sesion_ejercicio_id]?.ejercicio_id || null, s.sustituto_id])]);
      const [sesiones, ejercicios] = await Promise.all([
        sesIds.length ? b.select('sesiones', { in: { id: sesIds }, cols: 'id,fecha_realizada' }).then(porId) : {},
        ejIds.length ? b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,grupos_musculares' }).then(porId) : {},
      ]);
      const nuevas = series.map((s) => { const p = pautas[s.sesion_ejercicio_id] || {}; return { ...s, _sesion: p.sesion_id || null, _pautado: p.ejercicio_id || null, _dia: sesiones[p.sesion_id]?.fecha_realizada || null }; });
      const todas = g ? [...g.filas, ...nuevas] : nuevas;
      // Adelantar el corte: la primera vez, cuando lo nuevo ya es mucho o cuando el corte se queda viejo. Lo de la última
      // semana se pide siempre (es lo que se corrige); lo anterior queda guardado con la huella que da la base ahora
      if (yo && atletaId && con048 !== false && todas.length && (!g || nuevas.length > 250 || Date.now() - Date.parse(g.corte) > 21 * 86400000)) {
        const corte = new Date(Date.now() - 7 * 86400000).toISOString();
        const antiguas = todas.filter((s) => Date.parse(s.registrada_en) < Date.parse(corte));
        // (sin esperar: lo que se va a enseñar ya está; guardar para la próxima vez no tiene por qué retrasarlo)
        const guardar = (async () => {
          try {
            const huella = await b.rpc('historial_huella', { p_atleta: atletaId, p_antes: corte });
            con048 = true;
            // (solo si cuadra con lo que hay aquí: si alguien registró o borró algo entre medias, ya se guardará a la siguiente)
            if (uid() === yo && Number(String(huella).split(':')[0]) === antiguas.length) {
              const nuevo = { corte, huella, filas: antiguas };
              historialesGuardados.delete(k);
              historialesGuardados.set(k, nuevo);
              for (const x of [...historialesGuardados.keys()].slice(0, Math.max(0, historialesGuardados.size - 6))) historialesGuardados.delete(x);
              if (await copiaDelMovil().guardar(yo, CLAVE_HISTORIAL(atletaId), nuevo).catch(() => false)) apuntarHistorial(k);
            }
          } catch (e) { if (falta048(e)) con048 = false; }
        })().finally(() => { if (guardandoHistorial.get(k) === guardar) guardandoHistorial.delete(k); });
        guardandoHistorial.set(k, guardar);
      } else if (g && yo) historialesGuardados.set(k, g);
      return todas.map(({ _sesion, _pautado, _dia, ...s }) => {
        const ef = s.sustituto_id || _pautado;
        const e = ejercicios[ef] || {};
        return {
          ...s,
          fecha: _dia || fechaDe(s.registrada_en),
          sesion_id: _sesion,
          ejercicio_id: ef, ejercicio: e.nombre, grupos: e.grupos_musculares || [],
          sustituto: !!s.sustituto_id, pautado: ejercicios[_pautado]?.nombre || null,
        };
      });
    },
    // Constancia a lo largo de todos sus bloques: racha de semanas completas y días entrenados (12 semanas)
    // v0.53: con objetivo de días por semana (microciclos), por semanas de lunes a domingo con ese objetivo
    // (semanasObjetivo); sin él, lo de siempre. «actual»: la semana de hoy ({ lunes, objetivo, hechas, completa } o null)
    async constancia(atletaId, hoy = hoyISO()) {
      // (v0.210, rendimiento) las series de las últimas 11 semanas y las pausas no dependen del programa: se piden a la vez
      // que él (antes, cinco esperas a la base una detrás de otra; ahora, tres)
      const desde = sumarDias(lunesDe(hoy), -7 * 11);
      const seriesP = callar(b.select('series', { eq: { atleta_id: atletaId }, gte: { registrada_en: desde }, cols: 'registrada_en', limit: 10000 }));
      const pausasP = api.pausas(atletaId).catch(() => []);
      const [bloques, diasSemana] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: COLS_BLOQUE }),
        diasSemanaDe(atletaId),
      ]);
      const semanas = bloques.length ? semanasQueCuentan(await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' } }), bloques) : [];
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) } }) : [];
      const series = await seriesP;
      const objetivo = semanasObjetivo({ diasSemana, sesiones, semanas, hoy });
      // (v0.175, 078) una semana de pausa sin completar cuenta como una sin nada programado: ni suma ni rompe la racha,
      // tampoco en el calendario de la racha ni en la racha más larga (que salen de esta lista)
      const pausas = await pausasP;
      const lista = paraRacha(objetivo).map((w) => (pausas.length && w.hechas < w.total && semanaEnPausa(pausas, w.fecha_inicio) ? { ...w, total: 0, hechas: 0, pausa: true } : w));
      const dias = {};
      for (const x of series) { const d = aISO(new Date(x.registrada_en)); dias[d] = (dias[d] || 0) + 1; }
      for (const x of sesiones) if (x.completada && x.fecha_realizada >= desde && !dias[x.fecha_realizada]) dias[x.fecha_realizada] = 1;
      // (v0.49: el calendario de Progreso sale de sesionesHechas; aquí solo hace falta la cuenta de días)
      const diasEntrenados = mapaCalor(dias, hoy).flatMap((w) => w.dias).filter((d) => d.nivel > 0).length;
      // v0.50: también cuántas semanas completas lleva en total (la cabecera de su perfil)
      // v0.52: y cada semana (lunes, programadas y hechas), para el calendario de la pantalla de la racha
      // v0.68 (la bienvenida): el último día que entrenó (de las últimas 11 semanas) y si ha entrenado alguna vez
      const ultimoDia = Object.keys(dias).filter((d) => d <= hoy).sort().at(-1) || null;
      const algunaVez = !!ultimoDia || sesiones.some((x) => x.completada);
      return { racha: racha(lista, hoy), pausas, diasEntrenados, semanasCompletas: semanasCompletas(lista, hoy), semanas: lista,
        diasSemana, actual: semanaEnCurso(objetivo, hoy), ultimoDia, algunaVez };
    },
    // Cardio hecho por semana (minutos, km y sesiones) en las últimas n semanas, para la gráfica de Progreso
    async cardioSemanas(atletaId, n = 8, hoy = hoyISO()) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      if (!bloques.length) return [];
      const semanas = await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' });
      const desde = sumarDias(lunesDe(hoy), -7 * (n - 1));
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde } }) : [];
      const lunes = Array.from({ length: n }, (_, i) => sumarDias(desde, 7 * i));
      return cardioPorSemana(sesiones, lunes);
    },

    // «Tu día»: lo que le toca hoy en una lista (sesión, hábitos, nutrición, peso, check-in, cuestionario). El programa
    // y el check-in de la semana ya los tiene la pantalla; el resto se consulta aquí (solo lo que aplica).
    // pesoDiario (v0.40, migración 026): con el peso semanal no sale «Tu peso» (se lo pide el check-in)
    async tuDia(atletaId, { programa = null, checkin = null, salud = true, nutricion: conNut = true, entrenamiento = true, pesoDiario = true, hoy = hoyISO() } = {}) {
      const semana = entrenamiento ? programa?.actual || null : null;
      const sesiones = semana ? programa.sesiones[semana.id] || [] : null;
      // (v0.210) el menú de hoy, también a la vez (antes se pedía al final, en otra espera)
      const [pesos, habitos, nutricion, cuestionario, tareas, menuHoy] = await Promise.all([
        salud && pesoDiario ? b.select('pesos', { eq: { atleta_id: atletaId, fecha: hoy }, cols: 'id', limit: 1 }).catch(() => null) : null,
        salud ? api.resumenHabitos(atletaId, hoy).catch(() => []) : [],
        salud && conNut ? api.planesNutricion(atletaId).then(async (planes) => {
          const plan = planVigente(planes, hoy);
          if (!plan) return null;
          const [r] = await api.registrosNutricion(atletaId, hoy, hoy);
          return { plan, hoy: r || null };
        }).catch(() => null) : null,
        api.cuestionario(atletaId).catch(() => null),
        api.tareas(atletaId),
        // Su menú de hoy (v0.26), si lo ha organizado
        salud && conNut ? b.select('menu_comidas', { eq: { atleta_id: atletaId, fecha: hoy }, cols: 'id,hecho' }).catch(() => []) : [],
      ]);
      return tuDia({
        menu: menuHoy.length ? { total: menuHoy.length, hechas: menuHoy.filter((x) => x.hecho).length } : null,
        semana, sesiones,
        pesoHoy: salud && pesos ? pesos.length > 0 : null,
        habitos: salud ? habitos : null,
        nutricion,
        checkin: salud && checkin !== null ? { hecho: !!checkin?.checkin, pendiente: !checkin?.checkin } : null,
        cuestionario: { pendiente: cuestionarioPendiente(cuestionario) },
        tareas,
      }, hoy);
    },
    // Primeros pasos de un atleta nuevo: ¿ha hecho ya una sesión, apuntado su peso, enviado un check-in?
    // esencial: (alta, 37) también si tiene los avisos activados (en algún móvil o por correo) y su plan de comida
    async primerosPasos(atletaId, { esencial = false } = {}) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
      const [ses, pes, ck, cu, subs, prefs, comida] = await Promise.all([
        semanas.length ? b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true }, cols: 'id', limit: 1 }) : [],
        b.select('pesos', { eq: { atleta_id: atletaId }, cols: 'id', limit: 1 }),
        b.select('checkins', { eq: { atleta_id: atletaId }, cols: 'id', limit: 1 }),
        b.select('cuestionarios', { eq: { atleta_id: atletaId }, cols: 'id,completado_en,salud_extra', limit: 1 }).catch(() => b.select('cuestionarios', { eq: { atleta_id: atletaId }, cols: 'id,completado_en', limit: 1 })).catch(() => []),
        esencial ? b.select('suscripciones_push', { eq: { usuario_id: uid() }, cols: 'id', limit: 1 }).catch(() => []) : [],
        esencial ? b.select('preferencias_notificaciones', { eq: { usuario_id: uid() }, cols: 'email', limit: 1 }).catch(() => []) : [],
        esencial ? b.select('planes_nutricion', { eq: { atleta_id: atletaId }, cols: 'id', limit: 1 }).catch(() => []) : [],
      ]);
      // (3/12/2026) Si al rellenar el cuestionario no tenía cinta: ¿ya ha apuntado su cintura?
      const sinCinta = !esencial && !!cu[0]?.salud_extra?.sin_cinta
        && !(await b.select('medidas', { eq: { atleta_id: atletaId }, nonulo: ['cintura_cm'], cols: 'id', limit: 1 }).catch(() => [])).length;
      return { sesion: ses.length > 0, peso: pes.length > 0, checkin: ck.length > 0, cuestionario: !!cu[0]?.completado_en, sinCinta,
        ...(esencial ? { avisos: subs.length > 0 || !!prefs[0]?.email, comida: comida.length > 0 } : {}) };
    },
    // (alta, 28) Ejercicios de la biblioteca por su nombre (la semana 1 de la guía antes de tener plan: su vídeo y su técnica)
    async ejerciciosPorNombre(nombres = []) {
      const n = unicos(nombres.filter(Boolean));
      return n.length ? b.select('ejercicios', { in: { nombre: n } }) : [];
    },
    // v0.49: sesiones hechas, ligeras (sin el historial entero): desde una fecha (el calendario de 16 semanas) o las de
    // un nombre (la última vez que hizo esa sesión, para el resumen), de la más reciente a la más antigua y con sus
    // series y tonelaje (solo de esas sesiones). limite: cuántas como mucho.
    async sesionesHechas(atletaId, { desde = null, nombre = null, limite = null } = {}) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
      if (!semanas.length) return [];
      const filtro = { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true, ...(nombre ? { nombre } : {}) }, order: [['fecha_realizada', 'desc']],
        cols: 'id,nombre,tipo,fecha_realizada,duracion_min,cardio_hecho', ...(desde ? { gte: { fecha_realizada: desde } } : {}), ...(limite ? { limit: limite } : {}) };
      const sesiones = (await b.select('sesiones', filtro)).filter((x) => x.fecha_realizada);
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'id,sesion_id' }) : [];
      const series = pautas.length ? await b.select('series', { in: { sesion_ejercicio_id: pautas.map((x) => x.id) }, cols: 'sesion_ejercicio_id,kg,reps', limit: 20000 }) : [];
      const sesionDe = Object.fromEntries(pautas.map((x) => [x.id, x.sesion_id]));
      const porSesion = agrupar(series.filter((x) => Number(x.reps) > 0).map((x) => ({ ...x, sesion_id: sesionDe[x.sesion_ejercicio_id] })), 'sesion_id');
      return sesiones.map((x) => {
        const ss = porSesion[x.id] || [];
        return { id: x.id, nombre: x.nombre, tipo: x.tipo, fecha: x.fecha_realizada, duracion_min: x.duracion_min, cardio_hecho: x.cardio_hecho || null,
          series: ss.length, tonelaje: ss.reduce((t, s2) => t + (Number(s2.kg) || 0) * (Number(s2.reps) || 0), 0) };
      });
    },
    // Historial de entrenamientos: sesiones hechas de todos sus bloques, de la más reciente a la más antigua,
    // con sus cifras (series, tonelaje, récords, músculos principales)
    async entrenamientos(atletaId) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id,numero,nombre' });
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,numero' }) : [];
      const [sesiones, series] = await Promise.all([
        semanas.length ? b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, eq: { completada: true } }) : [],
        api.historial(atletaId),
      ]);
      const sem = porId(semanas), blo = porId(bloques);
      const porSesion = agrupar(series.filter((x) => x.sesion_id), 'sesion_id');
      const recordsPorSesion = {}, conRecord = new Set();
      for (const e of eventosDe(series).eventos) { if (e.sesion_id) recordsPorSesion[e.sesion_id] = (recordsPorSesion[e.sesion_id] || 0) + 1; if (e.serie_id != null) conRecord.add(e.serie_id); }
      return sesiones.map((x) => {
        const ss = (porSesion[x.id] || []).filter((s) => Number(s.reps) > 0);
        const musc = {};
        for (const s of ss) (s.grupos || []).forEach((g, i) => { musc[g] = (musc[g] || 0) + (i === 0 ? 1 : 0.5); });
        const w = sem[x.semana_id], bl = w ? blo[w.bloque_id] : null;
        return {
          id: x.id, nombre: x.nombre, tipo: x.tipo, fecha: x.fecha_realizada || fechaDe(ss[0]?.registrada_en), duracion_min: x.duracion_min, rpe_sesion: x.rpe_sesion, cardio_hecho: x.cardio_hecho || null,
          series: ss.length, tonelaje: ss.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0),
          records: recordsPorSesion[x.id] || 0,
          musculos: Object.entries(musc).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([g]) => g),
          bloque: bl ? { id: bl.id, numero: bl.numero, nombre: bl.nombre } : null, semana: w?.numero ?? null,
          // v0.116 (el perfil): las series por grupo, la hora de la primera serie y los ejercicios que hizo
          grupos: musc, inicio: ss.reduce((m, s) => (s.registrada_en && (!m || s.registrada_en < m) ? s.registrada_en : m), null),
          ejercicios: [...new Map(ss.filter((s) => s.ejercicio_id).map((s) => [s.ejercicio_id, { id: s.ejercicio_id, nombre: s.ejercicio }])).values()],
          // (vista 263) su huella: por ejercicio, una cifra por serie (su esfuerzo redondeado, 0 sin él, y 100 más si fue récord)
          huella: [...ss.reduce((m, s) => m.set(s.ejercicio_id || s.ejercicio, [...(m.get(s.ejercicio_id || s.ejercicio) || []), Math.round(Number(s.rpe) || 0) + (conRecord.has(s.id) ? 100 : 0)]), new Map()).values()],
        };
      }).sort((a, c) => ((a.fecha || '') < (c.fecha || '') ? 1 : -1));
    },
    // «Tu semana»: resumen de las últimas n semanas cerradas (las vacías no salen), de la más reciente a la más antigua
    async resumenesSemanales(atletaId, n = 4, hoy = hoyISO()) {
      // (v0.210, rendimiento) el historial y los pesos no dependen del programa: a la vez que él (antes, cinco esperas a la
      // base una detrás de otra; ahora, tres)
      const historialP = callar(api.historial(atletaId));
      const pesosP = api.pesos(atletaId, 7 * (n + 4)).catch(() => []);
      const [bloques, diasSemana] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: COLS_BLOQUE }),
        diasSemanaDe(atletaId),
      ]);
      const todas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' } }) : [];
      const semanas = semanasQueCuentan(todas, bloques);
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) } }) : [];
      const [series, pesos] = await Promise.all([historialP, pesosP]);
      const lunesDeSemana = Object.fromEntries(semanas.map((w) => [w.id, w.fecha_inicio ? lunesDe(w.fecha_inicio) : null]));
      const conLunes = sesiones.map((x) => ({ ...x, semana_lunes: lunesDeSemana[x.semana_id] }));
      // v0.53: con objetivo de días por semana, cada semana natural con su objetivo (la completa, la de su objetivo)
      const objetivo = semanasObjetivo({ diasSemana, sesiones, semanas, hoy });
      const listaRacha = paraRacha(objetivo);
      const { eventos } = eventosDe(series);
      const lunesHoy = lunesDe(hoy);
      return Array.from({ length: n }, (_, i) => {
        const lunes = sumarDias(lunesHoy, -7 * (i + 1));
        const r = { ...resumenSemanal({ series, sesiones: conLunes, pesos }, lunes, { eventos }), racha: racha(listaRacha, sumarDias(lunes, 6)) };
        if (diasSemana) {
          const w = objetivo.find((x) => x.lunes === lunes);
          r.sesiones = { hechas: r.sesiones.hechas, total: Math.max(w?.objetivo || 0, r.sesiones.hechas), completa: !!w?.completa };
          r.objetivoSemanal = diasSemana;
        }
        return r;
      }).filter((r) => !r.vacia);
    },
    // Actividad de un atleta (para el coach): lo que ha hecho en los últimos días, de lo más reciente a lo más antiguo.
    // [{ tipo, fecha, cuando, titulo, detalle, icono, pestana, aviso }]
    async actividad(atletaId, dias = 45, hoy = hoyISO()) {
      const { horaDe, paronesDe, textoDia, textoParon, detalleParon } = await logicaActividad();
      const desde = sumarDias(hoy, -dias);
      const [entrenos, series, checkins, pesos, archivos, comentarios] = await Promise.all([
        api.entrenamientos(atletaId),
        api.historial(atletaId),
        b.select('checkins', { eq: { atleta_id: atletaId }, gte: { semana_inicio: sumarDias(desde, -7) } }).catch(() => []),
        // (v0.206) 4 semanas más de pesos, para la tendencia de cada pesada
        b.select('pesos', { eq: { atleta_id: atletaId }, gte: { fecha: sumarDias(desde, -28) }, order: [['fecha', 'asc']] }).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId }, gte: { fecha: desde } }),
        b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'atleta' }, gte: { creado_en: `${desde}T00:00:00` } }).then((xs) => xs.filter((c) => !c.eliminado_en)),
      ]);
      // (v0.66) las sesiones a las que ya le has dicho «Bien hecho» (o le has escrito algo en su hilo)
      // (v0.206) y todo lo que le has escrito tú (para «Lo mío también»)
      const tuyos = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, gte: { creado_en: `${desde}T00:00:00` } })
        .then((xs) => xs.filter((c) => !c.eliminado_en && !programado(c))).catch(() => []);
      const conTuyo = new Set(tuyos.filter((c) => c.sesion_id).map((c) => c.sesion_id));
      const recordsPorSesion = {};
      for (const e of eventosDe(series).eventos) if (e.sesion_id) (recordsPorSesion[e.sesion_id] ||= []).push(e);
      const ev = [];
      // (v0.205) cada cosa con su hora de verdad (si la hay), su clave (para «Nuevo») y a qué lleva al tocarla (foco)
      for (const x of entrenos.filter((e) => e.fecha && e.fecha >= desde)) {
        const rec = recordsPorSesion[x.id] || [];
        const hora = horaDe(x.inicio);
        ev.push({ tipo: 'sesion', fecha: x.fecha, cuando: x.inicio && hora ? x.inicio : `${x.fecha}T20:00`, hora, clave: `s:${x.id}`, icono: 'hoy', pestana: 'registro', foco: { sesionId: x.id, bloqueId: x.bloque?.id || null },
          sesionId: x.id, nombreSesion: x.nombre, comentada: conTuyo.has(x.id), ejercicios: (x.ejercicios || []).map((e) => e.nombre),
          titulo: `Hizo ${x.nombre}`, detalle: [x.series ? `${x.series} series` : null, x.tonelaje ? `${num(Math.round(x.tonelaje / 100) / 10, 1)} t` : null, cardioHechoValido(x.cardio_hecho) ? `${NOMBRE_MODALIDAD[x.cardio_hecho.modalidad].toLowerCase()}: ${textoCardioHecho(x.cardio_hecho)}` : x.duracion_min ? `${x.duracion_min} min` : null, x.rpe_sesion ? `esfuerzo ${num(x.rpe_sesion)}/10` : null].filter(Boolean).join(', ') });
        for (const r of rec) ev.push({ tipo: 'record', fecha: x.fecha, cuando: x.inicio && hora ? new Date(Date.parse(x.inicio) - 1000).toISOString() : `${x.fecha}T19:59`, clave: `r:${x.id}:${r.ejercicio_id}`, icono: 'trofeo', pestana: 'registro', foco: { sesionId: x.id, bloqueId: x.bloque?.id || null },
          sesionId: x.id, ejercicio: r.ejercicio, ejercicios: [r.ejercicio], titulo: `Récord en ${r.ejercicio}`, detalle: r.record.texto });
      }
      for (const c of checkins) {
        // Se cuenta el día en que lo envió (como muy tarde, el lunes siguiente a su semana)
        const f = [fechaDe(c.creado_en), sumarDias(c.semana_inicio, 7)].filter(Boolean).sort()[0];
        if (f < desde) continue;
        ev.push({ tipo: 'checkin', fecha: f, cuando: c.creado_en || `${f}T09:00`, hora: horaDe(c.creado_en), clave: `c:${c.id}`, checkinId: c.id, foco: { checkinId: c.id }, icono: 'checkin', pestana: 'seguimiento', titulo: `Envió su check-in (${rangoSemana(c.semana_inicio)})`,
          detalle: [c.energia ? `energía ${c.energia}/5` : null, c.motivacion ? `motivación ${c.motivacion}/5` : null, c.horas_sueno ? `sueño ${c.horas_sueno.replace('-', '–')} h` : null].filter(Boolean).join(', '), aviso: (c.energia && c.energia <= 2) || (c.motivacion && c.motivacion <= 2) });
      }
      // Pesos: uno por semana (la última pesada), para no llenar la lista. (v0.206) con su tendencia, lo que cambió en la
      // semana y las pesadas de esa semana (su minilínea)
      const tendPeso = Object.fromEntries(tendenciaPeso(pesos).map((p) => [p.fecha, p.tendencia]));
      const porSemana = {};
      for (const p of pesos) (porSemana[lunesDe(p.fecha)] ||= []).push(p);
      for (const [lunes, lista] of Object.entries(porSemana)) {
        const u = lista[lista.length - 1];
        if (u.fecha < desde) continue;
        const antes = [...pesos].reverse().find((p) => p.fecha < lunes);
        const t = tendPeso[u.fecha], t0 = antes ? tendPeso[antes.fecha] : null;
        const cambio = t != null && t0 != null ? Math.round((t - t0) * 10) / 10 : null;
        ev.push({ tipo: 'peso', fecha: u.fecha, cuando: u.creado_en && horaDe(u.creado_en) ? u.creado_en : `${u.fecha}T08:00`, hora: horaDe(u.creado_en), clave: `p:${u.fecha}`, icono: 'bascula', pestana: 'seguimiento', titulo: `Se pesó: ${num(Number(u.kg))} kg`,
          detalle: [t != null ? `tendencia ${num(t)} kg${cambio != null ? ` (${cambio > 0 ? '+' : cambio < 0 ? '−' : '±'}${num(Math.abs(cambio))} en la semana)` : ''}` : null, lista.length > 1 ? `${lista.length} pesadas esa semana` : null].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()),
          kg: Number(u.kg), tendencia: t ?? null, cambioSemana: cambio, semanaKg: lista.map((p) => Number(p.kg)) });
      }
      for (const a of archivos) ev.push({ tipo: a.tipo === 'foto_progreso' ? 'foto' : 'video', fecha: fechaDe(a.creado_en) || a.fecha, cuando: a.creado_en || `${a.fecha}T19:00`, hora: horaDe(a.creado_en), clave: `a:${a.id}`, foco: { archivoId: a.id }, icono: a.tipo === 'foto_progreso' ? 'camara' : 'video', pestana: 'videos',
        archivo: a,
        titulo: a.tipo === 'foto_progreso' ? 'Subió una foto de progreso' : 'Envió un vídeo de técnica', detalle: a.nota_atleta || '', aviso: !a.revisado_en });
      for (const c of comentarios) ev.push({ tipo: 'mensaje', fecha: fechaDe(c.creado_en), cuando: c.creado_en, hora: horaDe(c.creado_en), clave: `m:${c.id}`, icono: 'mensaje', pestana: c.sesion_id ? 'registro' : c.checkin_id ? 'seguimiento' : c.archivo_id ? 'videos' : 'mensajes',
        foco: c.sesion_id ? { sesionId: c.sesion_id } : c.checkin_id ? { checkinId: c.checkin_id } : c.archivo_id ? { archivoId: c.archivo_id } : null,
        comentarioId: c.id, hilo: { sesionId: c.sesion_id || null, checkinId: c.checkin_id || null, archivoId: c.archivo_id || null }, texto: c.texto,
        titulo: 'Te escribió', detalle: `«${c.texto.length > 140 ? `${c.texto.slice(0, 140)}…` : c.texto}»` });
      // (v0.206) lo tuyo (sale solo con «Lo mío también»): lo que le has escrito, en el hilo que sea o en su chat
      for (const c of tuyos) {
        const f = fechaDe(c.enviar_en && c.enviar_en > c.creado_en ? c.enviar_en : c.creado_en);
        if (!f || f < desde || f > hoy) continue;
        const kudos = /^(\u{1F4AA}|\u{1F525}|\u{1F44F}|\u{1F64C}|\u{1F3C6})/u.test(c.texto || '');
        ev.push({ tipo: 'mio', mio: true, fecha: f, cuando: c.creado_en, hora: horaDe(c.creado_en), clave: `t:${c.id}`, icono: kudos ? 'estrella' : 'enviar', pestana: c.sesion_id ? 'registro' : c.checkin_id ? 'seguimiento' : c.archivo_id ? 'videos' : 'mensajes',
          foco: c.sesion_id ? { sesionId: c.sesion_id } : c.checkin_id ? { checkinId: c.checkin_id } : c.archivo_id ? { archivoId: c.archivo_id } : null,
          titulo: kudos ? 'Le felicitaste' : c.sesion_id ? 'Le escribiste en una sesión' : c.checkin_id ? 'Le escribiste en su check-in' : c.archivo_id ? 'Le escribiste en un vídeo' : 'Le escribiste',
          detalle: c.texto ? `«${c.texto.length > 140 ? `${c.texto.slice(0, 140)}…` : c.texto}»` : 'Nota de voz o archivo' });
      }
      // (v0.205) lo que no hizo: las sesiones de semanas ya pasadas que quedaron sin hacer (no a quien va por microciclos, que
      // sigue su orden, ni en una semana de pausa) y los días seguidos sin entrenar
      const [extra, diasSemana, pausas] = await Promise.all([
        api.extraActividad(atletaId, desde, hoy).catch(() => ({})),
        diasSemanaDe(atletaId).catch(() => null),
        api.pausas(atletaId).catch(() => []),
      ]);
      const lunesHoy = lunesDe(hoy);
      if (!diasSemana) {
        for (const x of extra.sinHacer || []) {
          if (!x.lunes || x.lunes >= lunesHoy || sumarDias(x.lunes, 6) < desde || (pausas.length && semanaEnPausa(pausas, x.lunes))) continue;
          const f = sumarDias(x.lunes, 6);
          ev.push({ tipo: 'saltada', fecha: f, cuando: `${f}T23:30`, clave: `x:${x.id}`, icono: 'alerta', pestana: 'registro', foco: { bloqueId: x.bloqueId || null }, titulo: `No hizo ${x.nombre}`, detalle: `Semana del ${rangoSemana(x.lunes)}`, aviso: true });
        }
      }
      for (const pr of paronesDe(entrenos.map((e) => e.fecha), hoy, { desde })) {
        if (pausas.length && semanaEnPausa(pausas, lunesDe(pr.desde))) continue;
        ev.push({ tipo: 'paron', fecha: pr.hasta, cuando: `${pr.hasta}T12:00`, clave: `z:${pr.desde}`, icono: 'pausa', pestana: 'registro', titulo: textoParon(pr), detalle: detalleParon(pr), aviso: pr.sigue && pr.dias >= 7 });
      }
      // Su día: hábitos, comidas, fotos de plato, suplementos y lo de Salud (una línea por día)
      for (const [f, d] of Object.entries(extra.dias || {})) {
        if (f < desde || f > hoy) continue;
        const t = textoDia(d);
        if (t) ev.push({ tipo: 'dia', fecha: f, cuando: `${f}T22:00`, clave: `d:${f}`, icono: 'nutricion', pestana: d.kcal != null || d.cumplido != null || d.fotos ? 'nutricion' : 'seguimiento', titulo: 'Su día', detalle: t.charAt(0).toUpperCase() + t.slice(1) });
      }
      // Los objetivos que te propone (con la 076)
      for (const o of extra.propuestas || []) {
        const f = fechaDe(o.creado_en);
        if (!f || f < desde) continue;
        ev.push({ tipo: 'objetivo', fecha: f, cuando: o.creado_en, hora: horaDe(o.creado_en), clave: `o:${o.id}`, icono: 'diana', pestana: 'objetivos', titulo: 'Te propuso un objetivo', detalle: o.titulo || o.texto || o.descripcion || '' });
      }
      // Por día (lo más reciente primero) y, dentro del día, por hora
      return ev.filter((e) => e.fecha >= desde).sort((x, y) => (`${x.fecha}|${x.cuando}` < `${y.fecha}|${y.cuando}` ? 1 : -1));
    },
    // (v0.205) lo que la actividad suma de su día a día (cada cosa con su permiso; lo que falle o no esté, fuera) y las
    // sesiones de sus semanas publicadas que no hizo
    async extraActividad(atletaId, desde, hoy = hoyISO()) {
      const { diasDeAtleta } = await logicaActividad();
      const [habitos, registrosHabito, nutricion, fotos, sup, salud, propuestas, bloques] = await Promise.all([
        b.select('habitos', { eq: { atleta_id: atletaId } }).catch(() => []),
        api.registrosHabitos(atletaId, desde, hoy).catch(() => []),
        api.registrosNutricion(atletaId, desde, hoy).catch(() => []),
        api.fotosPlatos(atletaId, desde, hoy).catch(() => []),
        api.suplementos(atletaId, { desde }).catch(() => null),
        api.saludDiaria(atletaId, desde, hoy).catch(() => null),
        api.propuestasPendientes(atletaId).catch(() => []),
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' }).catch(() => []),
      ]);
      let sinHacer = [];
      if (bloques.length) {
        const semanas = await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' }, gte: { fecha_inicio: sumarDias(desde, -7) }, cols: 'id,bloque_id,fecha_inicio' }).catch(() => []);
        const W = porId(semanas);
        const ses = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, eq: { completada: false }, cols: 'id,semana_id,nombre,tipo' }).catch(() => []) : [];
        sinHacer = ses.map((x) => ({ id: x.id, nombre: x.nombre, lunes: W[x.semana_id]?.fecha_inicio ? lunesDe(W[x.semana_id].fecha_inicio) : null, bloqueId: W[x.semana_id]?.bloque_id || null }));
      }
      return {
        dias: diasDeAtleta({ habitos, registrosHabito, nutricion, fotos, tomas: sup?.tomas || [], salud: salud?.dias || [] }, desde),
        propuestas: propuestas || [],
        sinHacer,
      };
    },
    // Avisos del coach en vigor para este atleta (los generales y los suyos), del más reciente al más antiguo
    async avisos(atletaId, hoy = hoyISO(), { esencial = false } = {}) {
      const [generales, suyos] = await Promise.all([
        b.select('avisos', { nulo: ['atleta_id'], lte: { desde: hoy } }),
        b.select('avisos', { eq: { atleta_id: atletaId }, lte: { desde: hoy } }),
      ]);
      // (094) los de un grupo, solo a ese grupo: los de FBE Esencial o los que llevan seguimiento
      const deSuGrupo = (a) => !a.grupo || a.grupo === (esencial ? 'esencial' : 'seguimiento');
      return [...generales.filter(deSuGrupo), ...suyos].filter((a) => !a.hasta || a.hasta >= hoy).sort((x, y) => (x.creado_en < y.creado_en ? 1 : -1));
    },
    // Coach: todos sus avisos (la hoja separa los caducados, que se pueden borrar)
    async avisosCoach() {
      return (await b.select('avisos', { order: [['desde', 'asc'], ['creado_en', 'asc']] })).map((a) => ({ ...a, programado: programado(a) }));
    },
    // Coach: publicar un aviso o cambiarlo; enviarEn (v0.48): a esa hora (desde ese día) y no antes
    async guardarAviso({ texto, atleta_id = null, grupo = null, desde = hoyISO(), hasta = null, enviarEn = null }, id = null) {
      const t = String(texto || '').trim();
      if (!t || t.length > 600) throw new Error('El aviso, de 1 a 600 letras');
      if (grupo && !['seguimiento', 'esencial'].includes(grupo)) throw new Error('Ese grupo no existe');
      const fila = { texto: t, atleta_id: grupo ? null : atleta_id || null, desde, hasta: hasta || null, ...(grupo ? { grupo } : {}) };
      if (enviarEn) {
        const cuando = Date.parse(enviarEn);
        if (!Number.isFinite(cuando) || cuando <= Date.now() + 60000) throw new Error('Elige una hora que aún no haya pasado');
        if (cuando > Date.now() + 90 * 864e5) throw new Error('Un aviso se programa como mucho a 90 días vista');
        fila.enviar_en = new Date(cuando).toISOString();
        fila.desde = fechaMadrid(new Date(cuando));
        if (fila.hasta && fila.hasta < fila.desde) throw new Error('La fecha de fin es anterior a la de salida');
      } else if (id) fila.enviar_en = null;
      // (094) sin la 094, un aviso para un grupo no se puede guardar (sí los de siempre)
      const sinGrupo = (e) => { if (grupo && /grupo|schema cache|42703|PGRST20[0-9]/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error('Para mandar un aviso solo a un grupo falta la migración 094.'); return falta030(e); };
      if (id) return (await b.update('avisos', fila, { eq: { id } }).catch(sinGrupo))[0];
      return (await b.insert('avisos', [fila]).catch(sinGrupo))[0];
    },
    // «¿Cómo llegas hoy?» (datos de salud: la base exige el consentimiento)
    async guardarPreparacion(sesionId, preparacion) {
      return (await b.update('sesiones', { preparacion }, { eq: { id: sesionId } }))[0];
    },
    // Informes de sus bloques (los que tienen semanas publicadas), del más reciente al más antiguo
    // v0.53: a quien va por microciclos (objetivo de días por semana), el cumplimiento de lo hecho (las fechas de sus
    // semanas no dicen qué tocaba ya)
    // (v0.211, rendimiento) reciente: para Hoy, que solo enseña el informe de un bloque acabado hace como mucho
    // `reciente` días (y no el que ya vio, `salvo`). Antes de pedir el historial entero, las sesiones, las pautas y los
    // pesos, se mira con los bloques y sus semanas si hay alguno así; casi siempre no, y no se pide nada más (con dos
    // años de historial, abrir Hoy se ahorraba unos 700 ms en un móvil lento). Si lo hay, se calculan todos como siempre
    // (el de antes hace falta para comparar)
    async informes(atletaId, { salud = true, hoy = hoyISO(), reciente = null, salvo = null } = {}) {
      const soloReciente = Number.isFinite(reciente);
      // (v0.210, rendimiento) el historial y los pesos no dependen del programa: se piden a la vez que él (antes, seis
      // esperas a la base una detrás de otra; ahora, cuatro)
      let historialP = null, pesosP = null;
      const pedirResto = () => {
        historialP ||= callar(api.historial(atletaId));
        pesosP ||= salud ? b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }).catch(() => []) : Promise.resolve([]);
      };
      if (!soloReciente) pedirResto();
      const [bloques, diasSemana] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false } }),
        diasSemanaDe(atletaId),
      ]);
      if (!bloques.length) return [];
      const semanas = await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' } });
      if (!semanas.length) return [];
      if (soloReciente) {
        // (el fin, como en informeBloque: el domingo de su última semana con fecha, por número)
        const porBloque = agrupar(semanas, 'bloque_id');
        const hay = bloques.some((bl) => {
          if (salvo && bl.id === salvo) return false;
          const ws = (porBloque[bl.id] || []).filter((w) => w.fecha_inicio).sort((x, y) => x.numero - y.numero);
          if (!ws.length) return false;
          const fin = sumarDias(lunesDe(ws[ws.length - 1].fecha_inicio), 6);
          return fin < hoy && diasEntre(fin, hoy) <= reciente;
        });
        if (!hay) return [];
        pedirResto();
      }
      const sesiones = await b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) } });
      const [pautas, series, pesos] = await Promise.all([
        sesiones.length ? b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) } }) : [],
        historialP,
        pesosP,
      ]);
      const { eventos } = eventosDe(series);
      const semPorBloque = agrupar(semanas, 'bloque_id');
      return bloques.filter((bl) => semPorBloque[bl.id]?.length)
        .map((bl) => informeBloque({ bloque: bl, semanas: semPorBloque[bl.id], sesiones, pautas, series, eventos, pesos, soloHechas: !!diasSemana }, hoy))
        .filter(Boolean)
        .sort((x, y) => (x.inicio < y.inicio ? 1 : -1))
        // (v0.204) cada uno con lo del bloque de antes (el siguiente de la lista), para compararlo
        .map((r, i, todos) => ({ ...r, anterior: resumenAnterior(todos.slice(i + 1).find((x) => !x.vacio)) }));
    },
    // Logros: cuentas de toda su historia (sesiones, racha más larga, toneladas, récords, vídeos, check-ins y días con peso)
    async logros(atletaId, { salud = true, hoy = hoyISO() } = {}) {
      // (v0.210, rendimiento) lo que no depende del programa (historial, vídeos, check-ins y pesos), a la vez que él
      const historialP = callar(api.historial(atletaId));
      const videosP = callar(b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'video_tecnica' }, cols: 'id' }));
      const checkinsP = salud ? b.select('checkins', { eq: { atleta_id: atletaId }, cols: 'id' }).catch(() => []) : [];
      const pesosP = salud ? b.select('pesos', { eq: { atleta_id: atletaId }, cols: 'fecha' }).catch(() => []) : [];
      // (FBE Esencial) quien va por su cuenta, sin las medallas que dependen de un coach (sin la 091, nadie va por su cuenta)
      const sinCoachP = b.select('atletas', { eq: { id: atletaId }, cols: 'id,modalidad' }).then((x) => x[0]?.modalidad === 'por_su_cuenta').catch(() => false);
      const [bloques, diasSemana] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: COLS_BLOQUE }),
        diasSemanaDe(atletaId),
      ]);
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' }, cols: 'id,bloque_id,fecha_inicio,programacion' }) : [];
      const cuentan = semanasQueCuentan(semanas, bloques);
      const [sesiones, series, videos, checkins, pesos] = await Promise.all([
        semanas.length ? b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) }, cols: 'id,semana_id,completada,fecha_realizada' }) : [],
        historialP, videosP, checkinsP, pesosP,
      ]);
      // v0.53: «Semanas completas», con su objetivo de días por semana si lo tiene
      const listaRacha = paraRacha(semanasObjetivo({ diasSemana, sesiones, semanas: cuentan, hoy }));
      const hechas = series.filter((s) => Number(s.reps) > 0);
      const cuentas = {
        sesiones: sesiones.filter((x) => x.completada).length,
        racha: rachaMaxima(listaRacha, hoy),
        toneladas: Math.floor(hechas.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0) / 1000),
        records: eventosDe(series).eventos.length,
        videos: videos.length,
        checkins: checkins.length,
        peso: new Set(pesos.map((p) => p.fecha)).size,
      };
      return { cuentas, lista: calcularLogros(cuentas, { salud, sinCoach: await sinCoachP }) };
    },
    // Carga de entrenamiento (RPE de sesión × minutos) de las últimas semanas, en todos sus bloques
    async carga(atletaId, semanas = 8, hoy = hoyISO()) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      const sem = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id' }) : [];
      const desde = sumarDias(lunesDe(hoy), -7 * semanas);
      const sesiones = sem.length ? await b.select('sesiones', { in: { semana_id: sem.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde } }) : [];
      const lista = cargaSemanal(sesiones, hoy, semanas);
      return { semanas: lista, cambio: cambioCarga(lista) };
    },
    // v0.51: las sesiones terminadas de las últimas semanas, para el dial «Carga» de Hoy: solo las columnas de la carga,
    // y con los bloques que Hoy ya tiene (del programa), dos consultas en vez de tres. Las semanas, con margen (una
    // sesión atrasada se puede hacer semanas después de la suya).
    async cargaHoy(atletaId, { bloques = null, hoy = hoyISO(), semanas = 5 } = {}) {
      const ids = bloques?.length ? bloques.map((x) => x.id || x) : (await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' })).map((x) => x.id);
      const desde = sumarDias(lunesDe(hoy), -7 * semanas);
      const sem = ids.length ? await b.select('semanas', { in: { bloque_id: ids }, gte: { fecha_inicio: sumarDias(desde, -56) }, cols: 'id' }) : [];
      if (!sem.length) return [];
      const filas = await b.select('sesiones', { in: { semana_id: sem.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde }, cols: 'id,completada,fecha_realizada,rpe_sesion,duracion_min' });
      return filas.map((x) => ({ id: x.id, completada: x.completada, fecha_realizada: x.fecha_realizada, rpe_sesion: x.rpe_sesion, duracion_min: x.duracion_min }));
    },
    // Mejores marcas de cada ejercicio sin contar una sesión (la que se está haciendo), para detectar récords en directo
    async marcasPrevias(atletaId, sesionId = null) {
      const todas = await api.historial(atletaId);
      return mejoresMarcas(todas.filter((s) => !sesionId || s.sesion_id !== sesionId));
    },
    async vitrina(atletaId) {
      return vitrina(await api.historial(atletaId));
    },
    async historialEjercicio(atletaId, ejercicioId) {
      const todas = await api.historial(atletaId);
      const lista = todas.filter((s) => s.ejercicio_id === ejercicioId);
      return { ...resumenEjercicio(lista), series: lista };
    },
    async progreso(atletaId) {
      const [series, pesos, checkins, medidas, [ficha]] = await Promise.all([
        api.historial(atletaId),
        b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }),
        b.select('checkins', { eq: { atleta_id: atletaId }, order: [['semana_inicio', 'asc']] }),
        b.select('medidas', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }),
        b.select('atletas', { eq: { id: atletaId }, cols: 'volumen_objetivo' }),
      ]);
      const porEjercicio = agrupar(series.filter((s) => s.ejercicio_id), 'ejercicio_id');
      const ejercicios = Object.entries(porEjercicio).map(([id, ss]) => {
        const puntos = e1rmPorSemana(ss);
        // (imágenes) con sus grupos, para que su ficha diga los músculos (y lleve la estatua del principal)
        return { id, nombre: ss[0].ejercicio, grupos_musculares: ss[0].grupos || [], puntos, series: ss.length, mejor: Math.max(0, ...puntos.map((p) => p.valor)) };
      }).filter((e) => e.puntos.length).sort((a, c) => c.series - a.series);
      const lunes = lunesDe(hoyISO());
      const er = eventosDe(series);
      return {
        // v0.52: los kilos movidos de cada día (para la gráfica del tonelaje y los destacados), del mismo historial
        // (v0.204) y los días con récord (para el mapa de constancia)
        pesos, checkins, ejercicios, medidas, vitrina: vitrina(series, undefined, undefined, er), diasRecord: diasConRecord(er.eventos), volumenObjetivo: ficha?.volumen_objetivo || null, tonelaje: tonelajePorDia(series),
        volumen: { estaSemana: seriesPorGrupo(series, lunes), anterior: seriesPorGrupo(series, sumarDias(lunes, -7)) },
      };
    },
    async marcas(atletaId) {
      const marcas = await b.select('marcas', { eq: { atleta_id: atletaId }, order: [['fecha', 'desc']] });
      const ej = porId(await b.select('ejercicios', { in: { id: unicos(marcas.map((m) => m.ejercicio_id)) } }));
      return marcas.map((m) => ({ ...m, ejercicio: ej[m.ejercicio_id]?.nombre || 'Ejercicio' }));
    },
    async guardarMarca({ atleta_id, ejercicio_id, fecha = hoyISO(), kg, reps = 1, tipo = 'test', notas = null }) {
      return (await b.insert('marcas', [{ atleta_id, ejercicio_id, fecha, kg, reps, tipo, notas }]))[0];
    },
    async borrarMarca(id) { return b.delete('marcas', { eq: { id } }); },
    // Objetivos; los enlazados a un ejercicio traen su progreso calculado (auto) y el nombre del ejercicio
    async objetivos(atletaId, hoy = hoyISO()) {
      const lista = await b.select('objetivos', { eq: { atleta_id: atletaId }, order: [['fecha_limite', 'asc']] });
      const enlazados = lista.filter((o) => o.ejercicio_id);
      // (076) los de peso corporal: su progreso y su previsión salen de su tendencia de peso
      const dePeso = lista.filter((o) => !o.ejercicio_id && tipoDeObjetivo(o) === 'peso' && o.peso_objetivo != null);
      if (!enlazados.length && !dePeso.length) return lista;
      const [series, ejercicios, pesos] = await Promise.all([
        enlazados.length ? api.historial(atletaId) : [],
        enlazados.length ? b.select('ejercicios', { in: { id: unicos(enlazados.map((o) => o.ejercicio_id)) }, cols: 'id,nombre' }).then(porId) : {},
        dePeso.length ? b.select('pesos', { eq: { atleta_id: atletaId }, gte: { fecha: sumarDias(hoy, -400) }, order: [['fecha', 'asc']] }).catch(() => []) : [],
      ]);
      return lista.map((o) => (o.ejercicio_id ? { ...o, ejercicio: ejercicios[o.ejercicio_id]?.nombre || null, auto: progresoObjetivo(o, series, hoy) }
        : dePeso.includes(o) ? { ...o, autoPeso: progresoPeso(o, pesos, hoy) } : o));
    },
    // ------------------------------------------------------------ los objetivos que propone el atleta (migración 076)
    // ¿Está la 076? true / false / null (no se sabe: un corte). Si la función está, contesta o dice que no es para él
    async objetivos076() {
      if (!api._v076) {
        const pr = b.rpc('objetivos_propuestas_mias', { p_todo: false }).then(() => true).catch((e) => (falta076(e) ? false : /42501|Solo el atleta/i.test(`${e?.message || ''} ${e?.code || ''}`) ? true : null));
        api._v076 = pr;
        pr.then((x) => { if (x == null && api._v076 === pr) api._v076 = null; });
      }
      return api._v076;
    },
    // El atleta: { contestado_en, propuestas } (null sin la 076). Con todo: true, también las contestadas hace tiempo
    async objetivosPropuestos({ todo = false } = {}) {
      try { return (await b.rpc('objetivos_propuestas_mias', { p_todo: todo })) || { contestado_en: null, propuestas: [] }; } catch (e) { if (falta076(e)) return null; throw e; }
    },
    // Contesta el cuestionario: de 0 a 5 propuestas del formulario (ninguna: sigue con los mismos)
    async proponerObjetivos(lista = []) {
      const limpias = [];
      for (const x of lista) { const r = limpiarPropuesta(x); if (r.error) throw new Error(r.error); limpias.push(r.datos); }
      try { return await b.rpc('objetivos_proponer', { p_propuestas: limpias }); } catch (e) { if (falta076(e)) throw new Error(AVISO_076); throw e; }
    },
    async retirarPropuesta(id) {
      try { await b.rpc('objetivo_propuesta_retirar', { p_id: id }); } catch (e) { if (falta076(e)) throw new Error(AVISO_076); throw e; }
    },
    // El coach: las que esperan (de todos o de un atleta); sin la 076, ninguna
    async propuestasPendientes(atletaId = null) {
      try { return (await b.rpc('objetivos_propuestas_pendientes', { p_atleta: atletaId })) || []; } catch (e) { if (falta076(e)) return []; throw e; }
    },
    // El coach acepta una propuesta: crea el objetivo (con lo que haya ajustado en `cambios`) y la da por aceptada.
    // En los de fuerza y de peso, el punto de partida es el de hoy (su 1RM estimado o su tendencia de peso)
    async aceptarPropuesta(p, cambios = {}, nota = null, hoy = hoyISO()) {
      const fila = { ...objetivoDePropuesta(p), ...cambios, atleta_id: p.atleta_id };
      if (fila.tipo === 'fuerza' && fila.ejercicio_id) fila.e1rm_inicio = await api.e1rmActual(p.atleta_id, fila.ejercicio_id, hoy).catch(() => null);
      if (fila.tipo === 'peso') fila.peso_inicio = await api.tendenciaPesoActual(p.atleta_id, hoy).catch(() => null);
      const creado = await api.crear('objetivos', fila);
      try { await b.rpc('objetivo_propuesta_resolver', { p_id: p.id, p_aceptar: true, p_objetivo: creado.id, p_nota: nota || null }); }
      catch (e) {
        // (revisión) si la respuesta se perdió pero la base sí la aceptó, el objetivo se queda; solo se deshace si sigue esperando
        const sigue = await api.propuestasPendientes(p.atleta_id).then((l) => l.some((x) => x.id === p.id)).catch(() => null);
        if (sigue === false) return creado;
        if (sigue === true) await api.borrar('objetivos', creado.id).catch(() => {});
        if (falta076(e)) throw new Error(AVISO_076);
        throw e;
      }
      return creado;
    },
    async descartarPropuesta(id, nota = null) {
      try { return await b.rpc('objetivo_propuesta_resolver', { p_id: id, p_aceptar: false, p_objetivo: null, p_nota: nota || null }); } catch (e) { if (falta076(e)) throw new Error(AVISO_076); throw e; }
    },
    // ------------------------------------------------------------ las pausas de la asesoría (migración 078)
    // Las de un atleta, por fecha (el atleta, las suyas); sin la 078, ninguna
    async pausas(atletaId) {
      try { return await b.select('pausas', { eq: { atleta_id: atletaId }, order: [['desde', 'asc']] }); } catch (e) { if (falta078(e)) return []; throw e; }
    },
    // ¿Está la 078? true / false / null
    async pausas078() {
      if (!api._v078) {
        const pr = b.select('pausas', { limit: 1, cols: 'id' }).then(() => true).catch((e) => (falta078(e) ? false : null));
        api._v078 = pr;
        pr.then((x) => { if (x == null && api._v078 === pr) api._v078 = null; });
      }
      return api._v078;
    },
    // El coach la pone (sin id) o la cambia
    async guardarPausa(atletaId, datos) {
      const r = limpiarPausa(datos);
      if (r.error) throw new Error(r.error);
      try { return datos.id ? await api.actualizar('pausas', datos.id, r.datos) : await api.crear('pausas', { ...r.datos, atleta_id: atletaId }); }
      catch (e) { if (falta078(e)) throw new Error(AVISO_078); throw e; }
    },
    async quitarPausa(id) { return api.borrar('pausas', id); },
    // ------------------------------------------------------------ los suplementos (migración 077)
    // ¿Está la 077? true / false / null (no se sabe: un corte)
    async suplementos077() {
      if (!api._v077) {
        const pr = b.rpc('suplementos_de', { p_atleta: null, p_desde: null, p_todos: false }).then(() => true)
          .catch((e) => (falta077(e) ? false : /42501|22023|Solo el atleta|no existe/i.test(`${e?.message || ''} ${e?.code || ''}`) ? true : null));
        api._v077 = pr;
        pr.then((x) => { if (x == null && api._v077 === pr) api._v077 = null; });
      }
      return api._v077;
    },
    // { suplementos, tomas } de un atleta (el atleta, los suyos: atletaId null); null sin la 077
    async suplementos(atletaId = null, { desde = null, todos = false } = {}) {
      try { return (await b.rpc('suplementos_de', { p_atleta: atletaId, p_desde: desde, p_todos: todos })) || { suplementos: [], tomas: [] }; } catch (e) { if (falta077(e)) return null; throw e; }
    },
    async guardarSuplemento(atletaId, datos) {
      const r = limpiarSuplemento(datos);
      if (r.error) throw new Error(r.error);
      try { return await b.rpc('suplemento_guardar', { p_atleta: atletaId, p_datos: r.datos }); } catch (e) { if (falta077(e)) throw new Error(AVISO_077); throw e; }
    },
    async quitarSuplemento(id) {
      try { await b.rpc('suplemento_quitar', { p_id: id }); } catch (e) { if (falta077(e)) throw new Error(AVISO_077); throw e; }
    },
    // El aviso al móvil: su hora («HH:MM») o null para quitarlo
    async avisoSuplemento(id, hora = null) {
      if (hora != null && !horaValida(hora)) throw new Error('La hora del aviso, entre las 5:00 y las 23:30.');
      try { return await b.rpc('suplemento_aviso', { p_id: id, p_hora: hora }); } catch (e) { if (falta077(e)) throw new Error(AVISO_077); throw e; }
    },
    async tomarSuplemento(id, fecha, hecho = true) {
      try { await b.rpc('suplemento_tomar', { p_id: id, p_fecha: fecha, p_hecho: hecho }); } catch (e) { if (falta077(e)) throw new Error(AVISO_077); throw e; }
    },
    // Su tendencia de peso de ahora (si se ha pesado en los últimos 14 días), para medir desde ahí un objetivo de peso
    async tendenciaPesoActual(atletaId, hoy = hoyISO()) {
      const pesos = await b.select('pesos', { eq: { atleta_id: atletaId }, gte: { fecha: sumarDias(hoy, -120) }, order: [['fecha', 'asc']] });
      const a = progresoPeso({ peso_objetivo: 1 }, pesos, hoy)?.actual;
      return a != null ? a : null;
    },
    // Al enlazar un objetivo: su mejor 1RM estimado de ahora, para medir el progreso desde ahí
    async e1rmActual(atletaId, ejercicioId, hoy = hoyISO()) {
      const series = (await api.historial(atletaId)).filter((s) => s.ejercicio_id === ejercicioId);
      const v = mejorReciente(series, hoy);
      return v ? Math.round(v * 10) / 10 : null;
    },

    // ------------------------------------------------------------ comentarios
    // Hilo de una sesión, un check-in o un archivo (o los generales del atleta si no se indica ninguno).
    async comentarios({ atletaId = null, sesionId = null, checkinId = null, archivoId = null }) {
      const eq = {};
      if (sesionId) eq.sesion_id = sesionId;
      else if (checkinId) eq.checkin_id = checkinId;
      else if (archivoId) eq.archivo_id = archivoId;
      else Object.assign(eq, { atleta_id: atletaId, sesion_id: null, checkin_id: null, archivo_id: null });
      return b.select('comentarios', { eq, order: [['creado_en', 'asc']] });
    },
    // dibujo: líneas y ángulos sobre un fotograma del vídeo ({ t, formas }), solo en comentarios de un vídeo
    // respondeA (v0.54): el mensaje que cita (de la misma conversación y del mismo hilo; lo comprueba la base)
    // clienteId (v0.55): el id que pone el móvil (el de la bandeja de salida); si ese mensaje ya entró (un reintento sin
    // cobertura cuya respuesta no llegó), devuelve el que ya está, sin repetirlo. Sin la 033, se envía sin él.
    // videoRespuestaId (v0.60, 038): el vídeo de una respuesta en el hilo de un vídeo (ver responderConVideo)
    // resumenSesion (v0.61, 039): el resumen de una sesión (uno por sesión, lo marca y lo comprueba la base)
    // v0.66: «Bien hecho» del coach a un entreno terminado, con un toque: un mensaje en el hilo de esa sesión (le llega el aviso
    // de siempre de un comentario del coach)
    async felicitar(atletaId, sesionId, nombreSesion = '') {
      return api.comentar({ atletaId, sesionId, autor: 'coach', texto: `💪 ¡Bien hecho${nombreSesion ? ` en ${nombreSesion}` : ''}! He visto tu entreno.` });
    },
    async comentar({ atletaId, sesionId = null, checkinId = null, archivoId = null, texto, autor, dibujo = null, respondeA = null, clienteId = null, videoRespuestaId = null, resumenSesion = false }) {
      const fila = { atleta_id: atletaId, sesion_id: sesionId, checkin_id: checkinId, archivo_id: archivoId, texto: texto.trim(), autor };
      if (videoRespuestaId) fila.video_respuesta_id = videoRespuestaId;
      if (resumenSesion) fila.resumen_sesion = true;
      if (archivoId && dibujo) {
        if (!dibujoValido(dibujo)) throw new Error('El dibujo no tiene la forma que toca');
        fila.dibujo = dibujo;
      }
      if (respondeA) fila.responde_a = respondeA;
      if (clienteId) fila.cliente_id = clienteId;
      const insertar = (f) => b.insert('comentarios', [f]).catch(respondeA ? falta032 : videoRespuestaId ? falta038 : resumenSesion ? falta039 : (e) => { throw e; });
      try {
        return (await insertar(fila))[0];
      } catch (e) {
        if (clienteId && duplicado(e)) {
          const [ya] = await b.select('comentarios', { eq: { atleta_id: atletaId, cliente_id: clienteId, autor: autor === 'coach' ? 'coach' : 'atleta' } }).catch(() => []);
          if (ya) return ya;
        }
        if (clienteId && sinCliente033(e)) { const { cliente_id, ...sin } = fila; return (await insertar(sin))[0]; }
        throw e;
      }
    },
    async marcarLeidos(ids) {
      if (!ids.length) return [];
      return b.update('comentarios', { leido_en: new Date().toISOString() }, { in: { id: ids } });
    },
    // Lo que le ha escrito el coach y aún no ha leído
    async noLeidos(atletaId) {
      // (v0.54) lo que el coach eliminó ya no cuenta. (v0.55) Lo que llega, entregado (✓✓ gris para el coach)
      const filas = (await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, nulo: ['leido_en'], order: [['creado_en', 'desc']] })).filter((c) => !c.eliminado_en);
      if (filas.some((c) => !c.entregado_en)) api.marcarEntregados().catch(() => {});
      return filas;
    },
    // Un comentario es «un mensaje del chat» si va suelto o si lleva un adjunto del chat (lo marca la base);
    // lo demás es una respuesta pegada a una sesión, un check-in o un vídeo del diario
    esMensaje(c) { return !!c && (!!c.adjunto || (!c.sesion_id && !c.checkin_id && !c.archivo_id)); },
    // El chat (v0.18): todos los mensajes con un atleta en un solo hilo, con su contexto (sesión, check-in o vídeo)
    // y el archivo si lo hay. Los más antiguos primero.
    // v0.54: cada mensaje, además, con sus reacciones ([{ usuario_id, emoji }]), si lo he destacado yo, qué lleva
    // (medio: 'foto' | 'video' | 'archivo') y si se editó o se eliminó. Sin la migración 032, sin reacciones ni destacados.
    // (personalización 2, tanda 4) cuándo le escribió el coach por última vez (para «Para hablarle»); null si nunca
    async ultimoDelCoach(atletaId) {
      const [c] = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, order: [['creado_en', 'desc']], limit: 5, cols: 'creado_en,eliminado_en' }).catch(() => []);
      return c?.creado_en || null;
    },
    async conversacion(atletaId, { limite = 400 } = {}) {
      const todos = await b.select('comentarios', { eq: { atleta_id: atletaId }, order: [['creado_en', 'desc']], limit: limite });
      const mensajes = todos.reverse();
      // (v0.55) lo de la otra parte que acaba de llegar, entregado
      if (mensajes.some((c) => c.entregado_en === null && !c.eliminado_en)) api.marcarEntregados().catch(() => {});
      const sesIds = unicos(mensajes.map((c) => c.sesion_id).filter(Boolean));
      const arcIds = unicos(mensajes.map((c) => c.archivo_id).filter(Boolean));
      const ids = mensajes.map((c) => c.id);
      const [sesiones, archivos, reacciones, destacados, encuestas] = await Promise.all([
        sesIds.length ? b.select('sesiones', { in: { id: sesIds }, cols: 'id,nombre,semana_id' }).catch(() => []) : [],
        arcIds.length ? b.select('archivos', { in: { id: arcIds } }).catch(() => []) : [],
        ids.length ? b.select('comentario_reacciones', { in: { comentario_id: ids }, cols: 'comentario_id,usuario_id,emoji' }).catch(() => []) : [],
        ids.length && uid() ? b.select('comentario_destacados', { in: { comentario_id: ids }, eq: { usuario_id: uid() }, cols: 'comentario_id' }).catch(() => []) : [],
        // (v0.56) las encuestas y su voto (sin la 034, ninguna)
        ids.length ? b.select('encuestas_chat', { in: { comentario_id: ids } }).catch(() => []) : [],
      ]);
      const votos = encuestas.length ? porCampo(await b.select('encuesta_votos', { in: { encuesta_id: encuestas.map((e) => e.id) } }).catch(() => []), 'encuesta_id') : {};
      const E = porCampo(encuestas, 'comentario_id');
      const S = porId(sesiones), A = porId(archivos), R = agrupar(reacciones, 'comentario_id'), D = new Set(destacados.map((x) => x.comentario_id));
      const vistos = new Set();
      return mensajes.map((c) => {
        const archivo = c.archivo_id ? A[c.archivo_id] || null : null;
        // El vídeo o la foto se enseña en el primer mensaje de su hilo (que no se haya eliminado); los siguientes solo
        // llevan la etiqueta
        const conMedio = !!archivo && !vistos.has(archivo.id) && !c.eliminado_en;
        if (archivo && conMedio) vistos.add(archivo.id);
        const contexto = c.sesion_id ? { tipo: 'sesion', id: c.sesion_id, nombre: S[c.sesion_id]?.nombre || 'una sesión' }
          : c.checkin_id ? { tipo: 'checkin', id: c.checkin_id, nombre: 'check-in' }
          : archivo ? { tipo: 'archivo', id: archivo.id, nombre: archivo.tipo === 'adjunto' || archivo.tipo === 'documento' ? null : /^video/.test(archivo.mime || '') || archivo.tipo === 'video_tecnica' ? 'vídeo' : 'foto' }
          : null;
        const medio = archivo ? medioDe({ archivo }) : null;
        return { ...c, contexto, archivo: conMedio ? archivo : null, archivoId: archivo?.id || null, medio, programado: programado(c), fotograma: !!archivo?.derivado_de,
          reacciones: c.eliminado_en ? [] : (R[c.id] || []).map(({ usuario_id, emoji }) => ({ usuario_id, emoji })), destacado: D.has(c.id),
          encuesta: E[c.id] && !c.eliminado_en ? { id: E[c.id].id, pregunta: E[c.id].pregunta, opciones: E[c.id].opciones, multiple: E[c.id].multiple, voto: votos[E[c.id].id]?.opciones || null, votado_en: votos[E[c.id].id]?.votado_en || null } : null };
      });
    },
    // v0.54: responder, reaccionar, editar, eliminar para todos y destacar (migración 032)
    // Reaccionar: la misma la quita; otra la cambia. Devuelve la que queda (o null). Una por persona y mensaje.
    async reaccionarMensaje(comentarioId, emoji) {
      // (v0.56) cualquier emoji (cada uno elige los suyos); sin la 034, solo los seis de siempre
      if (!emojiValido(emoji)) throw new Error('Esa reacción no es un emoji');
      if (!REACCIONES_CHAT.includes(emoji)) await api.exigir034();
      const yo = uid();
      const [mia] = await b.select('comentario_reacciones', { eq: { comentario_id: comentarioId, usuario_id: yo }, cols: 'emoji' }).catch(falta032);
      const queda = siguienteReaccion(mia?.emoji || null, emoji);
      if (!queda) await b.delete('comentario_reacciones', { eq: { comentario_id: comentarioId, usuario_id: yo } });
      else if (mia) await b.update('comentario_reacciones', { emoji: queda }, { eq: { comentario_id: comentarioId, usuario_id: yo } });
      else await b.insert('comentario_reacciones', [{ comentario_id: comentarioId, emoji: queda }]).catch(falta032).catch(falta034);
      return queda;
    },
    async editarMensaje(id, texto) {
      const t = String(texto || '').trim();
      if (!t) throw new Error('Escribe el mensaje');
      if (t.length > 4000) throw new Error('Un mensaje, hasta 4000 letras');
      const r = (await b.update('comentarios', { texto: t }, { eq: { id } }).catch(falta032))[0];
      if (!r) throw new Error('Ese mensaje ya no se puede editar');
      return r;
    },
    // Eliminar para todos lo propio (48 horas); un programado del coach que aún no ha salido se cancela. Si llevaba una
    // foto o un vídeo del chat, la base lo quita de su tabla (desde ahí nadie más que el coach lo ve) y lo pone en la cola
    // de Storage. El coach lo borra de Storage al momento (y, si falla, se reintenta desde la cola); lo de un atleta lo
    // borra la app del coach desde la cola (Storage no le deja borrar lo que ya no tiene su fila).
    // Devuelve { estado: 'eliminado' | 'cancelado', almacenamiento: 'nada' | 'borrado' | 'pendiente' }
    async eliminarMensaje(c) {
      const r = await b.rpc('comentario_eliminar', { p_comentario: c.id || c }).catch(falta032);
      const rutas = Array.isArray(r?.rutas) ? r.rutas.filter((x) => typeof x === 'string' && x) : [];
      let almacenamiento = 'nada';
      const coach = await api.esCoachAhora();
      if (rutas.length) almacenamiento = coach ? await api.borrarDeStorage(rutas.map((ruta) => ({ ruta, bucket: cuboDe(ruta, c?.archivo?.ruta === ruta ? c.archivo.tipo : null) }))) : 'pendiente';
      if (coach) api.limpiarAlmacenamiento().catch(() => {});
      return { estado: r?.estado || 'eliminado', almacenamiento };
    },
    // ¿La sesión es la del coach? (para la cola de Storage)
    async esCoachAhora() {
      if (!uid()) return false;
      const [p] = await b.select('perfiles', { eq: { id: uid() }, cols: 'rol' }).catch(() => []);
      return p?.rol === 'coach';
    },
    // El coach borra de Storage y lo quita de la cola: 'borrado' o, si Storage falla, 'pendiente' (se reintenta al
    // abrir la app y tras el siguiente borrado)
    // (v0.56) rutas: textos o { ruta, bucket } (cada una de su bucket)
    async borrarDeStorage(rutas) {
      const items = rutas.map((x) => (typeof x === 'string' ? { ruta: x, bucket: cuboDe(x) } : x));
      try {
        // (v0.73) y las fotos de los momentos que caducan (bucket «comunidad», 045)
        // (v0.73, 045) la cola va por bucket y ruta: se quita de la de cada bucket (sin la 045, todas las de esas rutas)
        // (065, revisión) y los audios de los apuntes del coach (bucket «apuntes»)
        for (const cubo of ['archivos', 'voz', 'comunidad', 'apuntes', 'coach-voz', 'portadas']) {
          const rs = items.filter((x) => x.bucket === cubo).map((x) => x.ruta);
          if (!rs.length) continue;
          await b.storage.borrar(rs, cubo);
          await b.rpc('storage_borrado_cubo', { p_bucket: cubo, p_rutas: rs }).catch(() => b.rpc('storage_borrado', { p_rutas: rs }).catch(() => {}));
        }
        return 'borrado';
      } catch { return 'pendiente'; }
    },
    // La cola de Storage (lo que ya no tiene su fila en archivos): la vacía el coach. Devuelve cuántas rutas ha quitado.
    async limpiarAlmacenamiento() {
      if (!(await api.esCoachAhora())) return 0;
      let rutas;
      // (v0.56) con su bucket (la 034); sin ella, todo es de «archivos»
      try { rutas = (await b.rpc('storage_pendiente_cubos', { p_limite: 200 }) || []).filter((x) => x?.ruta).map((x) => ({ ruta: x.ruta, bucket: ['voz', 'comunidad', 'apuntes', 'coach-voz', 'portadas'].includes(x.bucket) ? x.bucket : 'archivos' })); }
      catch {
        try { rutas = await b.rpc('storage_pendiente', { p_limite: 200 }); } catch { return 0; }
        rutas = (rutas || []).map((x) => (typeof x === 'string' ? x : x?.storage_pendiente || x?.r || null)).filter(Boolean).map((ruta) => ({ ruta, bucket: 'archivos' }));
      }
      if (!rutas.length) return 0;
      return (await api.borrarDeStorage(rutas)) === 'borrado' ? rutas.length : 0;
    },
    async destacar(comentarioId, si = true) {
      if (si) {
        await b.insert('comentario_destacados', [{ comentario_id: comentarioId }]).catch((e) => {
          if (/duplicate|23505|Ya existe/i.test(`${e?.codigo || ''} ${e?.message || ''}`)) return null;
          return falta032(e);
        });
      } else await b.delete('comentario_destacados', { eq: { comentario_id: comentarioId, usuario_id: uid() } });
      return si;
    },
    // Mis destacados de una conversación (los más recientes primero), con su mensaje
    async destacados(atletaId) {
      const mios = await b.select('comentario_destacados', { eq: { usuario_id: uid() }, order: [['creado_en', 'desc']] }).catch(() => []);
      if (!mios.length) return [];
      const msgs = porId(await b.select('comentarios', { in: { id: mios.map((x) => x.comentario_id) }, eq: { atleta_id: atletaId } }));
      return mios.filter((x) => msgs[x.comentario_id]).map((x) => ({ ...msgs[x.comentario_id], destacado_en: x.creado_en }));
    },
    // Buscar en los mensajes de todas las conversaciones (el coach)
    async buscarMensajes(texto, limite = 40) {
      const t = String(texto || '').trim();
      if (t.length < 2) return [];
      return (await b.rpc('chat_buscar', { p_texto: t.slice(0, 100), p_limite: limite }).catch(falta032)) || [];
    },
    // El estado de las conversaciones del coach: { [atleta_id]: { fijada_en, archivada_en, no_leida } }
    async estadoConversaciones() {
      const filas = await b.select('conversacion_estado', {}).catch(() => []);
      return Object.fromEntries(filas.map((x) => [x.atleta_id, x]));
    },
    // cambios: { fijada?: bool, archivada?: bool, noLeida?: bool }
    async cambiarEstadoConversacion(atletaId, cambios = {}) {
      const fila = { atleta_id: atletaId };
      if ('fijada' in cambios) fila.fijada_en = cambios.fijada ? new Date().toISOString() : null;
      if ('archivada' in cambios) fila.archivada_en = cambios.archivada ? new Date().toISOString() : null;
      if ('noLeida' in cambios) fila.no_leida = !!cambios.noLeida;
      return (await b.upsert('conversacion_estado', [fila], 'atleta_id').catch(falta032))[0];
    },
    // La última conexión: la mía (y si la enseño) y la de la otra parte (el coach, la de un atleta; un atleta, la de su
    // coach). Sin la 032 (o si alguien la oculta), null.
    async marcarPresencia(visible = null) {
      return b.rpc('presencia_marcar', visible == null ? {} : { p_visible: !!visible }).catch(visible == null ? () => null : falta032);
    },
    async miPresencia() {
      const yo = uid();
      if (!yo) return { visible: true, ultima_conexion: null };
      const [x] = await b.select('presencia', { eq: { usuario_id: yo } }).catch(() => []);
      return { visible: x ? x.visible !== false : true, ultima_conexion: x?.ultima_conexion || null };
    },
    async ultimaConexion(usuarioId = null) {
      const yo = uid();
      const filas = await b.select('presencia', usuarioId ? { eq: { usuario_id: usuarioId } } : { neq: { usuario_id: yo } }).catch(() => []);
      const x = filas.find((f) => f.usuario_id !== yo && f.visible !== false);
      return x?.ultima_conexion || null;
    },
    // «escribiendo…» y «en línea» (el canal privado de la conversación); null si este backend no los tiene
    canalChat(atletaId, oyente) {
      return typeof b.canalChat === 'function' ? b.canalChat(atletaId, oyente) : null;
    },
    reiniciarChats() { if (typeof b.reiniciarChats === 'function') b.reiniciarChats(); },

    // ------------------------------------------------------------ v0.55: el chat, aún más como WhatsApp (migración 033)
    // ¿Tiene la base la 033? Lo nuevo (fijar, silenciar, difusión, reenviar, documentos) lo pregunta antes; sin ella, lo
    // de antes funciona igual y lo nuevo dice qué falta. (Un fallo de la red no se recuerda: se vuelve a preguntar.)
    async chat033() {
      if (!api._c033) {
        api._c033 = b.select('conversacion_fijado', { limit: 1, cols: 'atleta_id' }).then(() => true, (e) => {
          const falta = /conversacion_fijado|schema cache|does not exist|no existe|relation|PGRST20/i.test(e?.message || '');
          if (!falta) api._c033 = null;
          return !falta;
        });
      }
      return api._c033;
    },
    async exigir033() { if (!(await api.chat033())) throw new Error(AVISO_033); },
    // v0.56: ¿tiene la base la 034? (notas de voz, encuestas, «escuchado», reacciones a elegir)
    async chat034() {
      if (!api._c034) {
        api._c034 = b.select('encuestas_chat', { limit: 1, cols: 'id' }).then(() => true, (e) => {
          const falta = /encuestas_chat|schema cache|does not exist|no existe|relation|PGRST20/i.test(e?.message || '');
          if (!falta) api._c034 = null;
          return !falta;
        });
      }
      return api._c034;
    },
    async exigir034() { if (!(await api.chat034())) throw new Error(AVISO_034); },
    // (v0.179, 081) cuánto puede durar una nota de voz en esta base: dos minutos con la 081; sin ella, el minuto de siempre.
    // Si la pregunta falla por otra cosa (sin red), el minuto ahora y se vuelve a preguntar la próxima vez.
    async vozLimite() {
      if (typeof backend.rpc !== 'function') return LIMITE_VOZ_SIN_081;
      if (!api._vozLim) {
        const pr = backend.rpc('voz_limite_seg', {}).then((n) => limiteVoz(n), (e) => {
          const falta = /PGRST202|42883|could not find the function|function .*voz_limite_seg.* does not exist/i.test(`${e?.message || ''} ${e?.code || ''}`);
          if (!falta && api._vozLim === pr) api._vozLim = null;
          return LIMITE_VOZ_SIN_081;
        });
        api._vozLim = pr;
      }
      return api._vozLim;
    },
    // «Escuchado» (el micro azul): quien recibe una nota de voz la reproduce. Sin la 034, o con «en línea» apagado, nada.
    async marcarEscuchado(comentarioId) {
      if (!comentarioId || typeof backend.rpc !== 'function') return null;
      try { return await backend.rpc('marcar_escuchado', { p_comentario: comentarioId }); } catch { return null; }
    },
    // Una encuesta (el coach) en el chat de un atleta o en el de cada uno de una lista de difusión. envio: lo de este
    // envío (su id, el mismo al reintentar: no sale dos veces). Devuelve { enviados, saltados }.
    async crearEncuestaChat({ atletaId = null, listaId = null, pregunta, opciones, multiple = false, envio = {} }) {
      await api.exigir034();
      const e = limpiarEncuestaChat({ pregunta, opciones, multiple });
      if (!e.ok) throw new Error(e.error);
      envio.cliente ||= nuevoUuid();
      const r = await b.rpc('chat_encuesta', { p_atleta: atletaId, p_lista: listaId, p_pregunta: e.pregunta, p_opciones: e.opciones, p_multiple: e.multiple, p_cliente: envio.cliente }).catch(falta034);
      return { enviados: Number(r?.enviados) || 0, saltados: Number(r?.saltados) || 0 };
    },
    // El voto del atleta (o quitarlo, con ninguna). Devuelve el que queda
    async votarEncuestaChat(encuestaId, opciones = []) {
      return (await b.rpc('encuesta_votar', { p_encuesta: encuestaId, p_opciones: opciones }).catch(falta034)) || null;
    },
    // Ir a una fecha: cuántos mensajes hay desde ese día (para cargar hasta ahí)
    async mensajesDesde(atletaId, desdeISO) {
      return (await b.select('comentarios', { eq: { atleta_id: atletaId }, gte: { creado_en: desdeISO }, cols: 'id' })).length;
    },
    // «Entregado» (✓✓ gris): lo dirigido a mí que mi app acaba de descargar. Directo al backend (no es «un cambio» de
    // la pantalla) y como mucho cada 8 segundos; sin la 033, nada.
    async marcarEntregados({ ya = false } = {}) {
      if (!uid() || typeof backend.rpc !== 'function') return 0;
      if (!ya && Date.now() - (api._entregados || 0) < 8000) {
        // (lo que llegue dentro de esos 8 segundos, al acabar)
        if (!api._entregadosLuego) api._entregadosLuego = setTimeout(() => { api._entregadosLuego = null; api.marcarEntregados({ ya: true }).catch(() => {}); }, 8000);
        return 0;
      }
      api._entregados = Date.now();
      try { return Number(await backend.rpc('marcar_entregados', {})) || 0; } catch { return 0; }
    },
    // El mensaje fijado de una conversación (con su mensaje), o null (si caducó, se eliminó o no hay)
    async fijado(atletaId) {
      const [f] = await b.select('conversacion_fijado', { eq: { atleta_id: atletaId } }).catch(() => []);
      if (!fijadoVigente(f)) return null;
      const [c] = await b.select('comentarios', { eq: { id: f.comentario_id } }).catch(() => []);
      if (!c || c.eliminado_en) return null;
      return { ...f, mensaje: c };
    },
    // duracion: '24h' | '7d' | '30d' (como WhatsApp). Uno por conversación: fijar otro sustituye al anterior.
    async fijarMensaje(atletaId, comentarioId, duracion = '7d') {
      await api.exigir033();
      return (await b.upsert('conversacion_fijado', [{ atleta_id: atletaId, comentario_id: comentarioId, hasta: hastaFijado(duracion) }], 'atleta_id').catch(falta033))[0];
    },
    async desfijarMensaje(atletaId) { await b.delete('conversacion_fijado', { eq: { atleta_id: atletaId } }).catch(falta033); },
    // Mis conversaciones silenciadas: { [atleta_id]: { hasta } } (solo las que siguen silenciadas)
    async silencios() {
      const filas = await b.select('chat_silencios', { eq: { usuario_id: uid() } }).catch(() => []);
      return Object.fromEntries(filas.filter((x) => silenciado(x)).map((x) => [x.atleta_id, x]));
    },
    // opcion: '8h' | 'semana' | 'siempre'; null la vuelve a activar
    async silenciar(atletaId, opcion) {
      if (opcion == null) { await b.delete('chat_silencios', { eq: { usuario_id: uid(), atleta_id: atletaId } }).catch(falta033); return null; }
      await api.exigir033();
      return (await b.upsert('chat_silencios', [{ usuario_id: uid(), atleta_id: atletaId, hasta: hastaSilencio(opcion) }], 'usuario_id,atleta_id').catch(falta033))[0];
    },
    // Las listas de difusión (solo el coach): [{ id, nombre, miembros: [atleta_id] }]
    async listasDifusion() {
      const [listas, miembros] = await Promise.all([
        b.select('listas_difusion', { order: [['nombre', 'asc']] }).catch(falta033),
        b.select('listas_difusion_miembros', {}).catch(falta033),
      ]);
      const M = agrupar(miembros, 'lista_id');
      return listas.map((l) => ({ ...l, miembros: (M[l.id] || []).map((m) => m.atleta_id) }));
    },
    async guardarListaDifusion({ id = null, nombre, miembros = [] }) {
      await api.exigir033();
      const n = String(nombre || '').replace(/\s+/g, ' ').trim();
      if (!n || !textoVisible(n)) throw new Error('Ponle un nombre a la lista');
      if (n.length > 40) throw new Error('El nombre, hasta 40 letras');
      const ids = [...new Set(miembros)];
      if (ids.length > 256) throw new Error('Una lista, como mucho 256 atletas');
      const lista = id ? (await b.update('listas_difusion', { nombre: n }, { eq: { id } }).catch(falta033))[0] : (await b.insert('listas_difusion', [{ nombre: n }]).catch((e) => {
        if (duplicado(e)) throw new Error('Ya tienes una lista con ese nombre');
        return falta033(e);
      }))[0];
      if (!lista) throw new Error('Esa lista ya no está');
      const antes = id ? (await b.select('listas_difusion_miembros', { eq: { lista_id: lista.id } })).map((m) => m.atleta_id) : [];
      const quitar = antes.filter((x) => !ids.includes(x));
      const poner = ids.filter((x) => !antes.includes(x));
      if (quitar.length) await b.delete('listas_difusion_miembros', { eq: { lista_id: lista.id }, in: { atleta_id: quitar } });
      if (poner.length) await b.insert('listas_difusion_miembros', poner.map((atleta_id) => ({ lista_id: lista.id, atleta_id })));
      return { ...lista, miembros: ids };
    },
    async borrarListaDifusion(id) { await b.delete('listas_difusion', { eq: { id } }).catch(falta033); },
    // Una copia de una foto, un vídeo o un documento del chat en la carpeta de otro atleta (el coach): primero su fila en
    // archivos (con lo que la base comprueba) y después la copia en Storage, con los permisos del coach. Así ese atleta
    // solo ve su copia (lo de la carpeta del otro sigue sin poder verlo).
    async copiarArchivoA(archivo, atletaId) {
      // (v0.57) el fotograma de un vídeo de un atleta es solo suyo (la base tampoco lo deja)
      if (archivo?.derivado_de) throw new Error('Un fotograma del vídeo de un atleta es solo suyo: no se reenvía');
      const ext = (/\.([a-z0-9]{1,5})$/i.exec(archivo.ruta || '') || [])[1]?.toLowerCase() || 'bin';
      const esImagen = /^image\//.test(archivo.mime || '');
      const dia = hoyISO();
      const ruta = archivo.tipo === 'documento' ? `${atletaId}/documento-${dia}-${aleatorio()}.pdf` : archivo.tipo === 'audio' ? `${atletaId}/audio-${dia}-${aleatorio()}.${ext}`
        : `${atletaId}/${esImagen ? 'adjunto' : 'adjunto-video'}-${dia}-${aleatorio()}.${ext}`;
      const poster_ruta = archivo.poster_ruta ? `${ruta}.jpg` : null;
      const [fila] = await b.insert('archivos', [{
        atleta_id: atletaId, tipo: archivo.tipo === 'documento' || archivo.tipo === 'audio' ? archivo.tipo : 'adjunto', ruta, mime: archivo.mime || null, bytes: archivo.bytes ?? null, fecha: dia,
        ...(archivo.duracion_seg != null ? { duracion_seg: archivo.duracion_seg } : {}), ...(poster_ruta ? { poster_ruta } : {}),
        ...(archivo.tipo === 'documento' ? { nombre: archivo.nombre || 'documento.pdf', ...(archivo.paginas ? { paginas: archivo.paginas } : {}) } : {}),
        ...(archivo.tipo === 'audio' && ondaValida(archivo.onda) ? { onda: archivo.onda } : {}),
      }]).catch(falta033);
      try { await b.storage.copiar(archivo.ruta, ruta, cuboDe(archivo.ruta, archivo.tipo)); } catch (e) { await b.delete('archivos', { eq: { id: fila.id } }).catch(() => {}); throw e; }
      if (poster_ruta) await b.storage.copiar(archivo.poster_ruta, poster_ruta).catch(async () => { await b.update('archivos', { poster_ruta: null }, { eq: { id: fila.id } }).catch(() => {}); fila.poster_ruta = null; });
      return fila;
    },
    // Reenviar (el coach) un mensaje suyo a varios atletas. Con archivo, cada uno recibe su copia. Todo en una función de
    // la base (chat_reenviar: comprueba, limita y lo crea todo de una vez).
    // envio: lo de este «Reenviar» (lo guarda la pantalla y lo vuelve a pasar al reintentar): el cliente_id de cada atleta
    // (el mismo en cada intento: la base no lo repite) y las copias ya hechas. Si la respuesta se pierde (sin cobertura)
    // las copias se quedan (puede que ya lleven su mensaje); si la base lo rechaza, se retiran las que no lo llevan.
    // Devuelve { enviados, saltados (de baja), fallidos (no se pudo copiar el archivo) }
    async reenviar(c, atletaIds, envio = {}) {
      await api.exigir033();
      envio.clientes ||= {};
      envio.copias ||= {};
      const { destinos, saltados, demasiados } = planReenvio(atletaIds, await api.atletas());
      if (demasiados) throw new Error('Se reenvía a 50 atletas como mucho');
      if (!destinos.length) throw new Error(saltados ? 'Están de baja: no se les puede reenviar' : 'Elige a quién reenviarlo');
      for (const id of destinos) envio.clientes[id] ||= nuevoUuid();
      // Lo que ya entró en un intento anterior (cuya respuesta se perdió) no se vuelve a mandar
      const yaEstan = await api.yaEnviados(destinos.map((id) => envio.clientes[id]));
      const faltan = destinos.filter((id) => !yaEstan.has(envio.clientes[id]));
      if (!faltan.length) return { enviados: destinos.length, saltados, fallidos: 0 };
      const archivo = c.archivo_id ? (await b.select('archivos', { eq: { id: c.archivo_id } }))[0] || null : null;
      if (c.archivo_id && !archivo) throw new Error('Ese archivo ya no está');
      const lista = [];
      let fallidos = 0;
      for (const atletaId of faltan) {
        let copia = null;
        if (archivo) {
          copia = envio.copias[atletaId] || null;
          if (!copia) {
            try { copia = await api.copiarArchivoA(archivo, atletaId); envio.copias[atletaId] = copia; } catch (e) { if (/033/.test(e?.message || '') || esTemporal(e)) throw e; fallidos++; continue; }
          }
        }
        lista.push({ atleta: atletaId, archivo: copia?.id || null, cliente: envio.clientes[atletaId], copia });
      }
      if (!lista.length) throw new Error('No se ha podido copiar el archivo: vuelve a intentarlo');
      try {
        const r = await b.rpc('chat_reenviar', { p_comentario: c.id, p_destinos: lista.map(({ atleta, archivo: a, cliente }) => ({ atleta, archivo: a, cliente })) }).catch(falta033);
        envio.copias = {};
        return { enviados: (destinos.length - faltan.length) + (Array.isArray(r) ? r.length : lista.length), saltados, fallidos };
      } catch (e) {
        await api.retirarCopias(lista.map((x) => ({ copia: x.copia, cliente: x.cliente, atleta: x.atleta })), e, (x) => { delete envio.copias[x.atleta]; });
        throw e;
      }
    },
    // ¿Cuáles de estos cliente_id (del coach) ya están en la base? (un reintento no repite lo que sí entró)
    async yaEnviados(clientes = []) {
      const ids = clientes.filter(Boolean);
      if (!ids.length) return new Set();
      const filas = await b.select('comentarios', { in: { cliente_id: ids }, eq: { autor: 'coach' }, cols: 'id,atleta_id,cliente_id' });
      return new Set(filas.map((x) => x.cliente_id));
    },
    // Tras un fallo de reenviar o difundir: sin cobertura (o sin sesión) no se toca nada (la base puede haberlo creado
    // y borrar la copia vaciaría su mensaje); si la base lo rechazó, se retiran las copias que no lleven ningún mensaje
    // (lo comprueba antes; si no puede comprobarlo, tampoco las toca).
    async retirarCopias(items, error, alRetirar = () => {}) {
      const conCopia = items.filter((x) => x.copia);
      if (!conCopia.length || esTemporal(error)) return;
      let usadas;
      try {
        const ids = conCopia.map((x) => x.copia.id);
        usadas = new Set((await b.select('comentarios', { in: { archivo_id: ids }, cols: 'id,archivo_id' })).map((x) => x.archivo_id));
      } catch { return; }
      for (const x of conCopia) {
        if (usadas.has(x.copia.id)) continue;
        await api.borrarArchivo(x.copia).then(() => alRetirar(x)).catch(() => {});
      }
    },
    // Una difusión (el coach): el mismo mensaje a cada miembro de la lista, en su chat. Con archivo: se sube una vez (a la
    // carpeta del primero) y se copia a la de cada uno; los mensajes los crea la base de una vez (chat_difundir: todos o
    // ninguno, sin repetir con el mismo id, y saltándose a los de baja). Devuelve { enviados, saltados }.
    // envio: lo de este envío (lo guarda la pantalla para reintentar): su cliente_id (el mismo en cada intento) y lo ya
    // subido. Si ya entró (la respuesta se perdió), no se repite; sin cobertura, lo subido se queda para el reintento.
    async difundir({ listaId, texto = '', archivo = null, enviarEn = null, paginas = null, poster = null, duracion_seg = null, envio = {} }) {
      await api.exigir033();
      const t = String(texto || '').trim();
      if (!t && !archivo) throw new Error('Escribe el mensaje');
      if (t.length > 4000) throw new Error('Un mensaje, hasta 4000 letras');
      if (archivo && enviarEn) throw new Error('Los mensajes con foto, vídeo o documento no se pueden programar');
      if (enviarEn) {
        const cuando = Date.parse(enviarEn);
        if (!Number.isFinite(cuando) || cuando <= Date.now() + 60000) throw new Error('Elige una hora que aún no haya pasado');
        if (cuando > Date.now() + 90 * 864e5) throw new Error('Un mensaje se programa como mucho a 90 días vista');
      }
      envio.cliente ||= nuevoUuid();
      envio.subidas ||= {};
      const [miembros, atletas] = await Promise.all([b.select('listas_difusion_miembros', { eq: { lista_id: listaId } }).catch(falta033), api.atletas()]);
      const { destinos, saltados } = planDifusion(miembros, atletas);
      if (!destinos.length) throw new Error(saltados ? 'Todos los de esta lista están de baja' : 'Esta lista no tiene a nadie');
      // ¿Ya salió en un intento anterior (y se perdió la respuesta)?
      const ya = await b.select('comentarios', { eq: { cliente_id: envio.cliente, autor: 'coach' }, cols: 'id,atleta_id' });
      if (ya.length) { envio.subidas = {}; return { enviados: ya.length, saltados }; }
      const subidas = [];
      try {
        if (archivo) {
          const esPdf = archivo.type === 'application/pdf';
          if (esPdf && archivo.size > PDF_MAX_MB * 1024 * 1024) throw new Error(`El PDF pesa más de ${PDF_MAX_MB} MB`);
          let primera = envio.subidas[destinos[0]] || null;
          if (!primera) {
            primera = await api.subirArchivo(destinos[0], archivo, { tipo: esPdf ? 'documento' : 'adjunto', poster: esPdf ? null : poster, duracion_seg: esPdf ? null : duracion_seg, ...(esPdf ? { nombre: archivo.name, paginas } : {}) });
            envio.subidas[destinos[0]] = primera;
          }
          subidas.push(primera);
          for (const id of destinos.slice(1)) {
            let x = envio.subidas[id] || null;
            if (!x) { x = await api.copiarArchivoA(primera, id); envio.subidas[id] = x; }
            subidas.push(x);
          }
        }
        const r = await b.rpc('chat_difundir', { p_lista: listaId, p_texto: t, p_enviar_en: enviarEn ? new Date(Date.parse(enviarEn)).toISOString() : null,
          p_destinos: subidas.length ? subidas.map((a) => ({ atleta: a.atleta_id, archivo: a.id })) : null, p_cliente: envio.cliente }).catch(falta033);
        envio.subidas = {};
        return { enviados: Number(r?.enviados) || 0, saltados: Number(r?.saltados) || saltados };
      } catch (e) {
        await api.retirarCopias(Object.entries(envio.subidas).map(([atleta, copia]) => ({ atleta, copia })), e, (x) => { delete envio.subidas[x.atleta]; });
        throw e;
      }
    },
    // Un enlace para guardar el archivo (la persona lo pide: «Guardar»), con su nombre
    async urlDescarga(ruta, nombre = null) { return b.storage.url(ruta, 600, 'archivos', { descargar: nombre || String(ruta).split('/').pop() }); },
    // El coach: una conversación por atleta, con el último mensaje y cuántos tiene sin leer; las que tienen
    // algo sin leer primero, luego por el último mensaje
    // (v0.54) con el estado de cada una (fijada, archivada, «no leída»), qué lleva el último (foto o vídeo) y sin contar
    // lo eliminado como sin leer. El orden fino (las fijadas arriba) lo pone la pantalla (ordenarConversaciones).
    async conversaciones() {
      const COLS = 'id,atleta_id,autor,texto,creado_en,leido_en,sesion_id,checkin_id,archivo_id,enviar_en';
      // (pulido 3) Con la migración 048, la base da el resumen de cada conversación (el último mensaje, los no leídos y
      // los programados de cada atleta: unos 10 kB). Sin ella, como antes: los últimos 2.000 mensajes con su texto,
      // contados aquí (y, pasados los 2.000, quien lleve tiempo sin escribir sale sin su último mensaje)
      const resumida = async () => {
        if (con048 === false) return null;
        try {
          const filas = await b.rpc('conversaciones_resumen');
          con048 = true;
          return Object.fromEntries((filas || []).map((f) => [f.atleta_id, { ultimo: f.ultimo || null, sinLeer: Number(f.sin_leer) || 0, programados: Number(f.programados) || 0 }]));
        } catch (e) { if (!falta048(e)) throw e; con048 = false; return null; }
      };
      const contada = async () => {
        const comentarios = await b.select('comentarios', { order: [['creado_en', 'desc']], limit: 2000, cols: `${COLS},adjunto,eliminado_en,editado_en,entregado_en` })
          .catch(() => b.select('comentarios', { order: [['creado_en', 'desc']], limit: 2000, cols: `${COLS},adjunto,eliminado_en,editado_en` }))
          .catch(() => b.select('comentarios', { order: [['creado_en', 'desc']], limit: 2000, cols: COLS }))
          .catch(() => b.select('comentarios', { order: [['creado_en', 'desc']], limit: 2000, cols: 'id,atleta_id,autor,texto,creado_en,leido_en,sesion_id,checkin_id,archivo_id' }));
        // (v0.48) El último mensaje es el último que ya ha salido; los programados se cuentan aparte
        const p = {};
        for (const c of comentarios) {
          const x = (p[c.atleta_id] ||= { ultimo: null, sinLeer: 0, programados: 0 });
          if (programado(c)) { x.programados++; continue; }
          x.ultimo ||= c;
          if (c.autor === 'atleta' && !c.leido_en && !c.eliminado_en) x.sinLeer++;
        }
        return p;
      };
      const [atletas, por, estado] = await Promise.all([
        api.atletas(),
        resumida().then((r) => r || contada()),
        api.estadoConversaciones(),
      ]);
      // Qué lleva el último de cada uno (foto, vídeo o archivo)
      const arcIds = unicos(Object.values(por).map((x) => x.ultimo?.archivo_id));
      const A = arcIds.length ? porId(await b.select('archivos', { in: { id: arcIds }, cols: 'id,tipo,mime' }).catch(() => [])) : {};
      for (const x of Object.values(por)) if (x.ultimo?.archivo_id && A[x.ultimo.archivo_id]) x.ultimo = { ...x.ultimo, medio: medioDe({ archivo: A[x.ultimo.archivo_id] }) };
      return atletas.filter((a) => a.estado !== 'baja' || por[a.id]).map((a) => ({ atleta: a, ultimo: por[a.id]?.ultimo || null, sinLeer: por[a.id]?.sinLeer || 0, programados: por[a.id]?.programados || 0, estado: estado[a.id] || null }))
        .sort((x, y) => (y.sinLeer > 0) - (x.sinLeer > 0) || String(y.ultimo?.creado_en || '').localeCompare(String(x.ultimo?.creado_en || '')) || x.atleta.nombre.localeCompare(y.atleta.nombre));
    },
    // Cuántos mensajes de atletas tiene el coach sin leer (la insignia de Mensajes); lo eliminado no cuenta
    async mensajesSinLeer() {
      const filas = await b.select('comentarios', { eq: { autor: 'atleta' }, nulo: ['leido_en'], cols: 'id,eliminado_en,entregado_en' })
        .catch(() => b.select('comentarios', { eq: { autor: 'atleta' }, nulo: ['leido_en'], cols: 'id,eliminado_en' }))
        .catch(() => b.select('comentarios', { eq: { autor: 'atleta' }, nulo: ['leido_en'], cols: 'id' }));
      // (v0.55) lo que llega a la app del coach queda entregado (✓✓ gris para el atleta)
      if (filas.some((c) => !c.eliminado_en && c.entregado_en === null)) api.marcarEntregados().catch(() => {});
      return filas.filter((c) => !c.eliminado_en).length;
    },
    // Enviar desde el chat: texto, o una foto o un vídeo con texto (adjunto). Si el vídeo es de técnica
    // (enDiario), se guarda como tal: entra en su diario y en tu bandeja de vídeos, con su propio hilo.
    // enviarEn (v0.48): un mensaje del coach programado para esa hora (solo texto); hasta entonces el atleta no lo ve
    // respondeA (v0.54): el mensaje que cita (con foto o vídeo, el primero de varios lo lleva)
    // clienteId (v0.55): el id del móvil (sin repetir al reintentar). Un PDF (v0.55, migración 033) va como documento del
    // chat, con su nombre (saneado) y sus páginas (si se saben); la ruta la genera la app.
    async enviarMensaje(atletaId, { texto = '', archivo = null, autor, enDiario = false, poster = null, duracion_seg = null, enviarEn = null, respondeA = null, clienteId = null, paginas = null, onda = null, alProgreso = null, senal = null, derivado_de = null }) {
      const t = String(texto || '').trim();
      if (enviarEn) {
        if (archivo) throw new Error('Los mensajes con foto o vídeo no se pueden programar');
        if (!t) throw new Error('Escribe el mensaje');
        const cuando = Date.parse(enviarEn);
        if (!Number.isFinite(cuando) || cuando <= Date.now() + 60000) throw new Error('Elige una hora que aún no haya pasado');
        if (cuando > Date.now() + 90 * 864e5) throw new Error('Un mensaje se programa como mucho a 90 días vista');
        return (await b.insert('comentarios', [{ atleta_id: atletaId, sesion_id: null, checkin_id: null, archivo_id: null, texto: t, autor, enviar_en: new Date(cuando).toISOString(), ...(respondeA ? { responde_a: respondeA } : {}) }]).catch(falta030).catch(falta032))[0];
      }
      if (!archivo) return api.comentar({ atletaId, texto: t, autor, respondeA, clienteId });
      const esPdf = archivo.type === 'application/pdf';
      const esVideo = /^video\//.test(archivo.type || '');
      // (v0.56) una nota de voz: hasta dos minutos (081; sin ella, uno) y 3 MB, sin pie
      const esAudio = /^audio\//.test(archivo.type || '');
      if (esPdf && archivo.size > PDF_MAX_MB * 1024 * 1024) throw new Error(`El PDF pesa más de ${PDF_MAX_MB} MB`);
      if (esPdf) await api.exigir033();
      if (esAudio) {
        await api.exigir034();
        if (!tipoAudio(archivo.type)) throw new Error('Ese audio no se puede enviar');
        if (archivo.size > MAX_VOZ_BYTES) throw new Error('La nota de voz pesa demasiado (más de 3 MB)');
      }
      const tipo = esPdf ? 'documento' : esAudio ? 'audio' : enDiario ? (esVideo ? 'video_tecnica' : 'foto_progreso') : 'adjunto';
      const delChat = tipo === 'adjunto' || tipo === 'documento' || tipo === 'audio';
      const fila = await api.subirArchivo(atletaId, archivo, { tipo, nota_atleta: enDiario && t ? t.slice(0, 500) : null, poster: esPdf || esAudio ? null : poster,
        duracion_seg: esPdf ? null : esAudio ? duracionGuardada(duracion_seg, await api.vozLimite()) : duracion_seg, alProgreso, senal,
        ...(esPdf ? { nombre: nombreSeguroPdf(archivo.name), paginas } : {}), ...(esAudio && ondaValida(onda) ? { onda } : {}),
        ...(derivado_de && tipo === 'adjunto' && /^image\//.test(archivo.type || '') ? { derivado_de } : {}) });
      // (v0.56) «Cancelar» justo cuando acababa de subirse: no sale (y su archivo se retira)
      if (senal?.cancelada) { if (delChat) await api.borrarArchivo(fila).catch(() => {}); const e = new Error('Cancelado'); e.cancelado = true; throw e; }
      try {
        return await api.comentar({ atletaId, archivoId: fila.id, texto: esAudio ? 'Nota de voz' : t || (esPdf ? 'Documento' : esVideo ? 'Vídeo' : 'Foto'), autor, respondeA: delChat ? respondeA : null, clienteId });
      } catch (e) {
        // Sin su mensaje, un adjunto no es nada: se retira (un vídeo del diario se queda, ya está en el diario)
        if (delChat) await api.borrarArchivo(fila).catch(() => {});
        throw e;
      }
    },
    // Cambiar un mensaje programado antes de que salga (texto y hora); enviarEn null lo manda ya
    async reprogramarMensaje(id, { texto, enviarEn = undefined } = {}) {
      const c = {};
      if (texto !== undefined) { const t = String(texto || '').trim(); if (!t) throw new Error('Escribe el mensaje'); c.texto = t; }
      if (enviarEn !== undefined) {
        if (enviarEn === null) c.enviar_en = null;
        else {
          const cuando = Date.parse(enviarEn);
          if (!Number.isFinite(cuando) || cuando <= Date.now() + 60000) throw new Error('Elige una hora que aún no haya pasado');
          if (cuando > Date.now() + 90 * 864e5) throw new Error('Un mensaje se programa como mucho a 90 días vista');
          c.enviar_en = new Date(cuando).toISOString();
        }
      }
      // (v0.54) solo mientras sigue programado: uno que ya ha salido se edita como cualquier mensaje (en sus 15 minutos)
      const r = (await b.update('comentarios', c, { eq: { id }, gte: { enviar_en: new Date().toISOString() } }).catch(falta030))[0];
      if (!r) throw new Error('Ese mensaje ya ha salido (o ya no está): no se puede cambiar');
      return r;
    },
    // ------------------------------------------------------------ vídeos y fotos (Storage privado)
    async archivos(atletaId, tipo = null) {
      const eq = { atleta_id: atletaId };
      if (tipo) eq.tipo = tipo;
      // Los adjuntos del chat no son vídeos de técnica ni fotos de progreso: solo salen si se piden
      // (v0.55) ni los documentos del chat
      return (await b.select('archivos', { eq, ...(tipo ? {} : { neq: { tipo: 'adjunto' } }), order: [['fecha', 'desc'], ['creado_en', 'desc']] })).filter((a) => tipo || (a.tipo !== 'documento' && a.tipo !== 'audio'));
    },
    // v0.41: cuántos vídeos de técnica ha enviado el atleta de cada ejercicio de una sesión (el aviso «Vídeo enviado»)
    async videosSesion(atletaId, seIds) {
      if (!seIds.length) return {};
      const filas = await b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'video_tecnica' }, in: { sesion_ejercicio_id: seIds } });
      const n = {};
      for (const a of filas) n[a.sesion_ejercicio_id] = (n[a.sesion_ejercicio_id] || 0) + 1;
      return n;
    },
    // El diario de entrenamiento: vídeos y fotos (sin adjuntos) con lo que hace falta para la cuadrícula:
    // el ejercicio, si el coach ha contestado y cuántos comentarios tiene cada uno
    async diario(atletaId) {
      const [archivos, comentarios] = await Promise.all([
        api.archivos(atletaId),
        b.select('comentarios', { eq: { atleta_id: atletaId }, nonulo: ['archivo_id'], cols: 'archivo_id,autor,creado_en' }).catch(() => []),
      ]);
      const seIds = unicos(archivos.filter((a) => !a.ejercicio_id && a.sesion_ejercicio_id).map((a) => a.sesion_ejercicio_id));
      const pautas = seIds.length ? await b.select('sesion_ejercicios', { in: { id: seIds }, cols: 'id,ejercicio_id' }).catch(() => []) : [];
      const ejIds = unicos([...archivos.map((a) => a.ejercicio_id), ...pautas.map((p) => p.ejercicio_id)].filter(Boolean));
      const ejercicios = porId(ejIds.length ? await b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,grupos_musculares,tipo,video_url' }) : []);
      const pautaPorId = porId(pautas);
      const porArchivo = {};
      for (const c of comentarios) { const x = (porArchivo[c.archivo_id] ||= { n: 0, coach: false }); x.n++; if (c.autor === 'coach') x.coach = true; }
      // (v0.57) la corrección de cada vídeo y la serie que se ve en él (sin la 035, sin ellas)
      const extra = await api.extrasVideos(archivos);
      return archivos.map((a) => {
        const ejId = a.ejercicio_id || pautaPorId[a.sesion_ejercicio_id]?.ejercicio_id || null;
        const revision = extra.revisiones[a.id] || null;
        return { ...a, ejercicio: ejId ? ejercicios[ejId] || null : null, comentarios: porArchivo[a.id]?.n || 0, respondido: !!porArchivo[a.id]?.coach,
          revision, serie: extra.series[a.id] || null, estado: a.tipo === 'video_tecnica' ? estadoVideo({ revision, respondido: !!porArchivo[a.id]?.coach }) : null };
      });
    },
    // Lo que el atleta puede cambiar de un archivo suyo (el coach, también): pie, ejercicio y destacado
    async editarArchivo(id, { nota_atleta, ejercicio_id, destacado } = {}) {
      const c = {};
      if (nota_atleta !== undefined) c.nota_atleta = nota_atleta;
      if (ejercicio_id !== undefined) c.ejercicio_id = ejercicio_id;
      if (destacado !== undefined) c.destacado = !!destacado;
      return (await b.update('archivos', c, { eq: { id } }))[0];
    },
    // (v0.57) Lo que ocupa todo, sin más (para el aviso del panel: una consulta de una columna)
    async bytesUsados() {
      return (await b.select('archivos', { cols: 'bytes' }).catch(() => [])).reduce((t, a) => t + (Number(a.bytes) || 0), 0);
    },
    // Espacio ocupado en Storage, por atleta (para que el coach sepa por dónde va el plan)
    async espacioUsado() {
      const [archivos, atletas] = await Promise.all([b.select('archivos', { cols: 'atleta_id,bytes,tipo' }), api.atletas()]);
      const por = {};
      for (const a of archivos) { const x = (por[a.atleta_id] ||= { bytes: 0, n: 0 }); x.bytes += Number(a.bytes) || 0; x.n++; }
      const lista = atletas.map((a) => ({ atleta: a, bytes: por[a.id]?.bytes || 0, n: por[a.id]?.n || 0 })).sort((x, y) => y.bytes - x.bytes);
      return { total: lista.reduce((t, x) => t + x.bytes, 0), archivos: archivos.length, lista };
    },
    // poster: miniatura (Blob JPEG) de un vídeo, generada en el móvil; duracion_seg: su duración
    // alProgreso(0…1) de la subida; fecha: la del día en que se grabó (un vídeo que se queda pendiente sin cobertura
    // y se envía al día siguiente conserva su día)
    // La ruta de un archivo nuevo (se puede pedir antes para guardarla con un envío pendiente: reintentarlo usa la misma)
    rutaArchivo(atletaId, archivo, { tipo, fecha = null } = {}) {
      const ext = String(archivo.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)
        || String(archivo.type || '').split('/')[1] || 'bin';
      const esImagen = /^image\//.test(archivo.type || '') || tipo === 'foto_progreso';
      const dia = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= hoyISO() ? fecha : hoyISO();
      // (v0.55) un documento, siempre .pdf: la ruta nunca sale de su nombre
      if (tipo === 'documento') return `${atletaId}/documento-${dia}-${aleatorio()}.pdf`;
      // (v0.56) una nota de voz, con la extensión de su formato (nunca la del nombre)
      if (tipo === 'audio') return `${atletaId}/audio-${dia}-${aleatorio()}.${tipoAudio(archivo.type)?.ext || 'webm'}`;
      return `${atletaId}/${tipo === 'adjunto' ? (esImagen ? 'adjunto' : 'adjunto-video') : esImagen ? 'foto' : 'video'}-${dia}-${aleatorio()}.${ext}`;
    },
    // alProgreso(0…1) de la subida; fecha: la del día en que se grabó (un vídeo que se queda pendiente sin cobertura
    // y se envía al día siguiente conserva su día). ruta: la de un intento anterior (v0.33): reintentar es seguro,
    // se reutiliza el registro si ya se hizo y, si el archivo llegó entero aunque no la respuesta, no se sube dos veces.
    // (v0.57, 035) serie_numero: la serie del ejercicio de la sesión que se ve en el vídeo; repite_de: el vídeo corregido que
    // se graba de nuevo. Sin la 035, el vídeo sale igual, sin ellos. urlSubida / alUrlSubida: la dirección de la subida por
    // trozos (TUS), para seguir por donde iba si se corta o se cierra la app.
    async subirArchivo(atletaId, archivo, { tipo, sesion_ejercicio_id = null, ejercicio_id = null, nota_atleta = null, pose = null, poster = null, duracion_seg = null, fecha = null, alProgreso = null, senal = null, ruta: rutaDada = null, nombre = null, paginas = null, onda = null,
      serie_numero = null, repite_de = null, urlSubida = null, alUrlSubida = null, derivado_de = null, autoevaluacion = null, angulo_de = null, fps_captura = null }) {
      if (archivo.size > LIMITE_ARCHIVO_MB * 1024 * 1024) throw new Error(`El archivo pesa más de ${LIMITE_ARCHIVO_MB} MB. Graba solo la serie (unos 30 segundos) o recórtalo.`);
      const esImagen = /^image\//.test(archivo.type || '') || tipo === 'foto_progreso';
      const ruta = rutaDada || api.rutaArchivo(atletaId, archivo, { tipo, fecha });
      const dia = (/-(\d{4}-\d{2}-\d{2})-/.exec(ruta) || [])[1] || hoyISO();
      const poster_ruta = poster && !esImagen ? `${ruta}.jpg` : null;
      const dur = Number.isFinite(Number(duracion_seg)) && duracion_seg >= 0 ? Math.min(3600, Math.round(Number(duracion_seg))) : null;
      // Primero se registra (la base comprueba consentimiento, ruta y límite diario) y después se sube:
      // Storage solo acepta archivos ya registrados.
      let fila = rutaDada ? (await b.select('archivos', { eq: { ruta } }))[0] : null;
      const enlaces = tipo === 'video_tecnica' && (serie_numero || repite_de) && await api.video035()
        ? { ...(serie_numero && sesion_ejercicio_id && serieValida(Number(serie_numero)) ? { serie_numero: Number(serie_numero) } : {}), ...(repite_de ? { repite_de } : {}) } : {};
      // (v0.60, 038) el otro ángulo de la misma serie y el ritmo de la cámara lenta; sin la 038, el vídeo sale igual, sin ellos
      const extras038 = tipo === 'video_tecnica' && (angulo_de || fpsGuardado(fps_captura)) && (await api.video038()) !== false
        ? { ...(angulo_de ? { angulo_de } : {}), ...(fpsGuardado(fps_captura) ? { fps_captura: fpsGuardado(fps_captura) } : {}) } : {};
      if (!fila) {
        const registrar = (extras) => b.insert('archivos', [{
          atleta_id: atletaId, tipo, ruta, sesion_ejercicio_id, ejercicio_id, nota_atleta,
          mime: (tipo === 'audio' ? tipoAudio(archivo.type)?.tipo : archivo.type) || null, bytes: archivo.size ?? null, fecha: dia,
          ...(tipo === 'foto_progreso' && pose ? { pose } : {}),
          ...(poster_ruta ? { poster_ruta } : {}), ...(dur != null ? { duracion_seg: dur } : {}),
          ...(tipo === 'documento' ? { nombre: nombreSeguroPdf(nombre || archivo.name), ...(Number.isInteger(paginas) && paginas >= 1 && paginas <= 5000 ? { paginas } : {}) } : {}),
          ...(tipo === 'audio' && ondaValida(onda) ? { onda } : {}),
          ...enlaces, ...extras, ...(derivado_de && tipo === 'adjunto' ? { derivado_de } : {}),
        }]).catch(tipo === 'documento' ? falta033 : tipo === 'audio' ? falta034 : Object.keys(extras).length ? falta038 : Object.keys(enlaces).length || derivado_de ? falta035 : (e) => { throw e; });
        try { [fila] = await registrar(extras038); }
        catch (e) {
          // (v0.60, L4) Un envío que esperaba en el móvil y su otro ángulo ya no está (o ya tiene pareja): sale igual, sin el
          // enlace, y se dice (si no, cada reintento fallaría igual)
          const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
          if (!extras038.angulo_de || !/23503|23514|42501|foreign key|clave ajena|otro \u00e1ngulo|angulo/i.test(m)) throw e;
          const { angulo_de: _sin, ...resto } = extras038;
          [fila] = await registrar(resto);
          fila.anguloPerdido = true;
        }
      }
      try {
        if (senal?.cancelada) { const e = new Error('Cancelado'); e.cancelado = true; throw e; }
        await b.storage.subir(ruta, archivo, (tipo === 'audio' ? tipoAudio(archivo.type)?.tipo : archivo.type) || 'application/octet-stream', { alProgreso, senal, bucket: cuboDe(ruta, tipo), urlSubida, alUrlSubida });
      } catch (e) {
        // Sin cobertura, el registro se queda: el siguiente intento (con la misma ruta) lo reutiliza
        if (!e?.sinConexion) await b.delete('archivos', { eq: { id: fila.id } }).catch(() => {});
        e.ruta = ruta;
        throw e;
      }
      // La miniatura es un extra: si falla, el vídeo queda igualmente (la cuadrícula enseña el primer fotograma)
      if (poster_ruta) await b.storage.subir(poster_ruta, poster, 'image/jpeg').catch(async () => { await b.update('archivos', { poster_ruta: null }, { eq: { id: fila.id } }).catch(() => {}); fila.poster_ruta = null; });
      // (v0.59, 037) la valoración del atleta («¿Cómo la has notado?»), ya limpia; si no se puede guardar, el vídeo sale igual
      if (autoevaluacion && tipo === 'video_tecnica') {
        try { fila.autoevaluacion = await api.guardarAutoevaluacion(fila, autoevaluacion, { limpia: true }); } catch (e) { fila.autoevaluacionError = e?.message || String(e); }
      }
      return fila;
    },
    // Un envío pendiente que se descarta: su registro (si llegó a hacerse) no debe quedar sin archivo
    async descartarSubida(ruta) {
      if (ruta) await b.delete('archivos', { eq: { ruta } }).catch(() => {});
    },
    async urlArchivo(ruta, { tipo = null } = {}) { return b.storage.url(ruta, 3600, cuboDe(ruta, tipo)); },
    // (v0.54) Primero de Storage (mientras tiene su fila: el atleta solo puede borrar ahí lo que tiene fila y puede borrar)
    // y después la fila; lo que no se haya podido borrar de Storage queda en la cola (lo pone la base) y lo vacía el coach.
    // Devuelve 'borrado' | 'pendiente'.
    async borrarArchivo(archivo) {
      const rutas = [archivo.ruta, ...(archivo.poster_ruta ? [archivo.poster_ruta] : [])];
      let hechas = null;
      try { hechas = await b.storage.borrar(rutas, cuboDe(archivo.ruta, archivo.tipo)); } catch { hechas = null; }
      await b.delete('archivos', { eq: { id: archivo.id } });
      const coach = await api.esCoachAhora();
      if (coach) { if (hechas) await b.rpc('storage_borrado', { p_rutas: rutas }).catch(() => {}); api.limpiarAlmacenamiento().catch(() => {}); }
      return hechas ? 'borrado' : 'pendiente';
    },

    // ------------------------------------------------------------ v0.57: los vídeos de técnica (migración 035)
    // ¿Tiene la base la 035? (la serie, repetir, la corrección, las listas de puntos clave, «Visto» y la limpieza)
    async video035() {
      if (!api._v035) {
        api._v035 = b.select('video_revisiones', { limit: 1, cols: 'archivo_id' }).then(() => true, (e) => {
          const falta = /video_revisiones|schema cache|does not exist|no existe|relation|PGRST20/i.test(e?.message || '');
          if (!falta) api._v035 = null;
          return !falta;
        });
      }
      return api._v035;
    },
    async exigir035() { if (!(await api.video035())) throw new Error(AVISO_035); },
    // (v0.58) ¿Tiene la base la 036? (guardar el análisis automático en la corrección). El atleta no lee la tabla, pero si
    // la columna existe la consulta no falla (le sale vacía). true, false o, si no se sabe (sin conexión, un error que no es
    // «falta la columna»), null: no se recuerda y se vuelve a mirar la próxima vez (revisión de seguridad v0.58).
    async video036() {
      if (!api._v036) {
        const pr = (async () => {
          if (!(await api.video035())) return false;
          try { await b.select('video_revisiones', { limit: 1, cols: 'analisis' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/\banalisis\b/.test(m) && /schema cache|does not exist|no existe|could not find|column|columna|PGRST20[0-9]|42703/i.test(m)) return false;
            return null;
          }
        })();
        api._v036 = pr;
        pr.then((x) => { if (x == null && api._v036 === pr) api._v036 = null; });
      }
      return api._v036;
    },
    // El coach guarda en la corrección el análisis de un vídeo (o lo quita con null). Devuelve la corrección.
    async guardarAnalisis(video, analisis) {
      const { analisisValido } = await logicaAnalisis();
      // (si no se sabe si está la 036, se intenta: el error que dé, el de verdad)
      if ((await api.video036()) === false) throw new Error(AVISO_036);
      const dur = Number.isFinite(video?.duracion_seg) ? video.duracion_seg : null;
      if (analisis != null && !analisisValido(analisis, dur)) throw new Error('El análisis no tiene la forma que toca (o se sale del vídeo)');
      await b.upsert('video_revisiones', [{ archivo_id: video.id, atleta_id: video.atleta_id, analisis: analisis ?? null }], 'archivo_id').catch(falta036);
      return api.revisionVideo(video.id);
    },
    // La corrección de varios vídeos y la serie que se ve en cada uno: { revisiones: { id: fila }, series: { id: { texto, kg, reps, rpe, numero } } }
    async extrasVideos(archivos) {
      const vids = (archivos || []).filter((a) => a.tipo === 'video_tecnica');
      if (!vids.length || !(await api.video035())) return { revisiones: {}, series: {} };
      const conSerie = vids.filter((a) => a.serie_numero && a.sesion_ejercicio_id);
      const [revs, series] = await Promise.all([
        api.correccionesDe(vids.map((a) => a.id)).catch(() => []),
        conSerie.length ? b.select('series', { in: { sesion_ejercicio_id: unicos(conSerie.map((a) => a.sesion_ejercicio_id)) }, cols: 'sesion_ejercicio_id,numero,kg,reps,rpe' }).catch(() => []) : [],
      ]);
      const out = { revisiones: porCampo(revs, 'archivo_id'), series: {} };
      for (const a of conSerie) {
        const s = series.find((x) => x.sesion_ejercicio_id === a.sesion_ejercicio_id && Number(x.numero) === Number(a.serie_numero));
        out.series[a.id] = { numero: a.serie_numero, texto: s ? textoSerieVideo(s) : null, kg: s?.kg ?? null, reps: s?.reps ?? null, rpe: s?.rpe ?? null };
      }
      return out;
    },
    // La corrección de unos vídeos como la lee la app (la base: video_correcciones). Sin ninguna hora: de «Visto» y de
    // «Corregido», solo el día (visto_el, corregido_el). El atleta no puede leer la tabla (lleva las horas, del coach).
    async correccionesDe(ids) {
      const todos = unicos(ids || []);
      const out = [];
      for (let i = 0; i < todos.length; i += 1000) out.push(...((await b.rpc('video_correcciones', { p_archivos: todos.slice(i, i + 1000) })) || []));
      return out;
    },
    // La corrección de un vídeo (o null), con su voz ({ ruta, duracion_seg, onda }) si la lleva
    async revisionVideo(archivoId) {
      if (!archivoId || !(await api.video035())) return null;
      const [r] = await api.correccionesDe([archivoId]).catch(() => []);
      if (!r) return null;
      const [voz] = r.voz_archivo_id ? await b.select('archivos', { eq: { id: r.voz_archivo_id }, cols: 'id,ruta,duracion_seg,onda,tipo' }).catch(() => []) : [];
      return { ...r, voz: voz || null };
    },
    // El coach: la nota (1-5), los puntos clave revisados y el tempo (lo que venga; null lo quita). Devuelve la corrección.
    async guardarRevision(video, { puntuacion, checklist, tempo } = {}) {
      await api.exigir035();
      const fila = { archivo_id: video.id, atleta_id: video.atleta_id };
      if (puntuacion !== undefined) { if (!puntuacionValida(puntuacion)) throw new Error('La nota de técnica va de 1 a 5'); fila.puntuacion = puntuacion; }
      if (checklist !== undefined) {
        const c = Array.isArray(checklist) ? limpiarChecklist(checklist) : checklist;
        if (c != null && !checklistValido(c)) throw new Error('Los puntos clave no tienen la forma que toca');
        fila.checklist = c;
      }
      if (tempo !== undefined) {
        if (tempo != null && !tempoValido(tempo, Number.isFinite(video.duracion_seg) ? video.duracion_seg : null)) throw new Error('El tempo tiene que ir en orden y dentro del vídeo');
        fila.tempo = tempo;
      }
      await b.upsert('video_revisiones', [fila], 'archivo_id').catch(falta035);
      return api.revisionVideo(video.id);
    },
    // «Visto por tu coach»: al abrir el vídeo (solo el coach; el día, nunca la hora). Sin la 035, nada.
    async marcarVideoVisto(archivoId) {
      if (!archivoId || !(await api.video035()) || !(await api.esCoachAhora())) return null;
      try { return await b.rpc('video_visto', { p_archivo: archivoId }); } catch { return null; }
    },
    // La voz del coach sobre el vídeo (una nota de voz de hasta un minuto, en el bucket «voz»): empieza en «inicio» (s del
    // vídeo). Si ya había una, la base retira la de antes. Devuelve la corrección.
    async guardarVozVideo(video, audio, { inicio = 0, seg, onda = null } = {}) {
      await api.exigir035();
      if (!tipoAudio(audio?.type)) throw new Error('Ese audio no se puede enviar');
      if (audio.size > MAX_VOZ_BYTES) throw new Error('La voz pesa demasiado (más de 3 MB)');
      const archivo = audio instanceof File ? audio : new File([audio], `voz.${tipoAudio(audio.type).ext}`, { type: audio.type });
      const fila = await api.subirArchivo(video.atleta_id, archivo, { tipo: 'audio', duracion_seg: duracionGuardada(seg, LIMITE_VOZ_SIN_081), onda: ondaValida(onda) ? onda : null });
      try {
        await b.upsert('video_revisiones', [{ archivo_id: video.id, atleta_id: video.atleta_id, voz_archivo_id: fila.id, voz_inicio: Math.round(Math.max(0, Number(inicio) || 0) * 100) / 100 }], 'archivo_id').catch(falta035);
      } catch (e) { await api.borrarArchivo(fila).catch(() => {}); throw e; }
      api.limpiarAlmacenamiento().catch(() => {});
      return api.revisionVideo(video.id);
    },
    async quitarVozVideo(video) {
      await api.exigir035();
      await b.update('video_revisiones', { voz_archivo_id: null }, { eq: { archivo_id: video.id } }).catch(falta035);
      api.limpiarAlmacenamiento().catch(() => {});
      return api.revisionVideo(video.id);
    },
    // Las listas de puntos clave de cada ejercicio (solo el coach). null si no tiene (o sin la 035)
    async plantillaTecnica(ejercicioId) {
      if (!ejercicioId || !(await api.video035())) return null;
      const [x] = await b.select('tecnica_plantillas', { eq: { ejercicio_id: ejercicioId } }).catch(() => []);
      return x?.puntos || null;
    },
    async guardarPlantillaTecnica(ejercicioId, puntos) {
      await api.exigir035();
      const ps = limpiarPlantilla(puntos);
      if (!plantillaValida(ps)) throw new Error('Una lista lleva de 1 a 15 puntos, de hasta 120 letras');
      await b.upsert('tecnica_plantillas', [{ ejercicio_id: ejercicioId, puntos: ps }], 'ejercicio_id').catch(falta035);
      return ps;
    },
    async borrarPlantillaTecnica(ejercicioId) {
      await api.exigir035();
      await b.delete('tecnica_plantillas', { eq: { ejercicio_id: ejercicioId } }).catch(falta035);
    },
    // Un archivo por su id (el original de una repetición) y las repeticiones de un vídeo
    async archivo(id) { if (!id) return null; const [a] = await b.select('archivos', { eq: { id } }).catch(() => []); return a || null; },
    async repeticionesDe(id) {
      if (!id || !(await api.video035())) return [];
      return b.select('archivos', { eq: { repite_de: id }, order: [['creado_en', 'asc']] }).catch(() => []);
    },
    // «Mi técnica»: los vídeos de un atleta por ejercicio, con sus notas
    async miTecnica(atletaId) {
      return tecnicaPorEjercicio((await api.diario(atletaId)).filter((a) => a.tipo === 'video_tecnica'));
    },
    // Un vídeo de técnica con lo que hace falta para verlo solo (el enlace de un aviso): ejercicio, serie, corrección
    async videoTecnica(archivoId) {
      const [a] = await b.select('archivos', { eq: { id: archivoId } }).catch(() => []);
      if (!a || a.tipo !== 'video_tecnica') return null;
      const lista = await api.diario(a.atleta_id).catch(() => []);
      return lista.find((x) => x.id === a.id) || { ...a, ejercicio: null, revision: null, serie: null, estado: estadoVideo({}) };
    },
    // Limpieza (el coach): lo que se borraría ({ n, bytes, lista: [{ id, atleta, fecha, bytes }] }) y borrarlo
    async limpiezaVideos({ meses, dias = 30 }) {
      await api.exigir035();
      const r = await b.rpc('videos_limpieza', { p_meses: meses, p_dias: dias }).catch(falta035);
      const A = porId(await api.atletas().catch(() => []));
      const lista = (r?.lista || []).map((x) => ({ ...x, atleta: A[x.atleta_id] || null }));
      // La base enseña (y borra) como mucho 300 de una vez, los más antiguos: lo que se borra ahora es «lote»
      return { n: Number(r?.n) || 0, bytes: Number(r?.bytes) || 0, lista, lote: { n: lista.length, bytes: lista.reduce((t, x) => t + (Number(x.bytes) || 0), 0) } };
    },
    async borrarVideosViejos({ meses, dias = 30, ids }) {
      await api.exigir035();
      let n = 0, bytes = 0;
      for (let i = 0; i < ids.length; i += 300) {
        const r = await b.rpc('videos_limpiar', { p_meses: meses, p_dias: dias, p_ids: ids.slice(i, i + 300) }).catch(falta035);
        n += Number(r?.n) || 0; bytes += Number(r?.bytes) || 0;
      }
      const quitados = await api.limpiarAlmacenamiento().catch(() => 0);
      return { n, bytes, almacenamiento: quitados >= 0 ? 'borrado' : 'pendiente' };
    },
    // Un fotograma de un vídeo con su dibujo, como foto en el chat de ese atleta. Lleva de qué vídeo sale (derivado_de, que
    // comprueba la base): es solo de ese atleta, como su vídeo; ni se reenvía ni se difunde. Sin la 035, no se manda.
    async enviarFotograma(video, blob, { texto = '' } = {}) {
      await api.exigir035();
      const f = new File([blob], `fotograma-${hoyISO()}.jpg`, { type: 'image/jpeg' });
      return api.enviarMensaje(video.atleta_id, { archivo: f, texto, autor: 'coach', derivado_de: video.id });
    },

    // ------------------------------------------------------------ v0.59: los vídeos de técnica, tanda A (migración 037)
    // ¿Tiene la base la 037? true, false o, si no se sabe (sin conexión), null: no se recuerda y se vuelve a mirar
    async video037() {
      if (!api._v037) {
        const pr = (async () => {
          try { await b.select('video_autoevaluacion', { limit: 1, cols: 'archivo_id' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/video_autoevaluacion|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v037 = pr;
        pr.then((x) => { if (x == null && api._v037 === pr) api._v037 = null; });
      }
      return api._v037;
    },
    async exigir037() { if ((await api.video037()) === false) throw new Error(AVISO_037); },

    // 14. Recordatorios de técnica: los activos de un atleta (el atleta, los suyos; sin horas) y, para el coach, todos
    async recordatoriosActivos(atletaId) {
      if (!atletaId || !(await api.video037())) return [];
      return (await b.rpc('recordatorios_activos', { p_atleta: atletaId }).catch(() => [])) || [];
    },
    async recordatoriosCoach(atletaId, ejercicioId = null) {
      if (!atletaId || !(await api.video037())) return [];
      return b.select('recordatorios_tecnica', { eq: { atleta_id: atletaId, ...(ejercicioId ? { ejercicio_id: ejercicioId } : {}) }, order: [['activo', 'desc'], ['creado_en', 'desc']] }).catch(() => []);
    },
    // El coach fija uno (hasta 140 letras; con su vídeo y su momento, si quiere). Como mucho 3 activos por ejercicio.
    async fijarRecordatorio({ atletaId, ejercicioId, texto, archivoId = null, segundo = null }) {
      await api.exigir037();
      const fila = { atleta_id: atletaId, ejercicio_id: ejercicioId, texto: limpiarTextoRecordatorio(texto), archivo_id: archivoId || null,
        segundo: archivoId && Number.isFinite(Number(segundo)) && segundo !== null ? Math.round(Math.min(3600, Math.max(0, Number(segundo))) * 10) / 10 : null, activo: true };
      if (!recordatorioValido(fila)) throw new Error('Un recordatorio lleva de 1 a 140 letras');
      return (await b.insert('recordatorios_tecnica', [fila]).catch(falta037))[0];
    },
    async editarRecordatorio(id, { texto, activo } = {}) {
      await api.exigir037();
      const c = {};
      if (texto !== undefined) { c.texto = limpiarTextoRecordatorio(texto); if (!textoRecordatorioValido(c.texto)) throw new Error('Un recordatorio lleva de 1 a 140 letras'); }
      if (activo !== undefined) c.activo = !!activo;
      return (await b.update('recordatorios_tecnica', c, { eq: { id } }).catch(falta037))[0] || null;
    },
    async borrarRecordatorio(id) { await api.exigir037(); await b.delete('recordatorios_tecnica', { eq: { id } }).catch(falta037); },
    // Lo que se propone fijar: los ✗ del último vídeo corregido de ese ejercicio (sin los que ya son recordatorios)
    async sugerenciasRecordatorio(atletaId, ejercicioId) {
      if (!atletaId || !ejercicioId) return [];
      const [videos, activos] = await Promise.all([api.diario(atletaId).catch(() => []), api.recordatoriosActivos(atletaId)]);
      return sugerenciasRecordatorio(videos, ejercicioId, activos.filter((r) => r.ejercicio_id === ejercicioId));
    },

    // 4. Frases de corrección (solo el coach): las de un ejercicio y las de todos
    async frasesCorreccion(ejercicioId = null) {
      if (!(await api.video037())) return [];
      const filas = await b.select('frases_correccion', { order: [['orden', 'asc'], ['creado_en', 'asc']] }).catch(() => []);
      return frasesPara(filas, ejercicioId);
    },
    async guardarFrase({ id = null, ejercicioId = null, texto, dibujo = null, orden = 0 }) {
      await api.exigir037();
      const fila = { ejercicio_id: ejercicioId || null, texto: limpiarTextoFrase(texto), dibujo: dibujo ?? null, orden: Number.isInteger(orden) ? Math.max(0, Math.min(999, orden)) : 0 };
      if (!fraseValida(fila)) throw new Error('Una frase lleva de 1 a 140 letras (y, si quieres, un dibujo)');
      if (id) return (await b.update('frases_correccion', { texto: fila.texto, dibujo: fila.dibujo, orden: fila.orden }, { eq: { id } }).catch(falta037))[0] || null;
      return (await b.insert('frases_correccion', [fila]).catch(falta037))[0];
    },
    async borrarFrase(id) { await api.exigir037(); await b.delete('frases_correccion', { eq: { id } }).catch(falta037); },
    // Las sugeridas de un ejercicio, a la base (para cambiarlas o borrarlas como las tuyas)
    async guardarFrasesSugeridas(ejercicio) {
      await api.exigir037();
      const ya = (await api.frasesCorreccion(ejercicio.id)).filter((f) => f.ejercicio_id === ejercicio.id).map((f) => f.texto);
      const nuevas = frasesSugeridas(ejercicio.nombre, ejercicio.grupos_musculares || [], ejercicio.tipo || []).filter((t) => !ya.includes(t));
      if (nuevas.length) await b.insert('frases_correccion', nuevas.map((texto, i) => ({ ejercicio_id: ejercicio.id, texto, dibujo: null, orden: ya.length + i }))).catch(falta037);
      return api.frasesCorreccion(ejercicio.id);
    },

    // 6. Vídeos modelo del coach: los de unos ejercicios (el coach y sus atletas; sin horas) y su enlace
    async videosModelo(ejercicioIds) {
      const ids = unicos(ejercicioIds || []);
      if (!ids.length || !(await api.video037())) return [];
      const out = [];
      for (let i = 0; i < ids.length; i += 200) out.push(...((await b.rpc('videos_modelo_de', { p_ejercicios: ids.slice(i, i + 200) }).catch(() => [])) || []));
      return out;
    },
    rutaModelo(ejercicioId, archivo) {
      const t = String(archivo?.type || '');
      const ext = /quicktime/.test(t) ? 'mov' : /webm/.test(t) ? 'webm' : 'mp4';
      return `modelos/${ejercicioId}/modelo-${aleatorio()}${aleatorio()}.${ext}`;
    },
    async urlModelo(m) { return b.storage.url(m.ruta, 3600, 'archivos'); },
    // Primero se registra (la base comprueba la ruta y que no haya más de 6) y después se sube; si la subida falla, el
    // registro se quita
    async subirVideoModelo(ejercicio, archivo, { angulo = null, poster = null, duracion_seg = null, alProgreso = null, senal = null } = {}) {
      await api.exigir037();
      if (!/^video\/(mp4|quicktime|webm)/.test(archivo?.type || '')) throw new Error('Elige un vídeo (MP4, MOV o WebM)');
      if (archivo.size > LIMITE_ARCHIVO_MB * 1024 * 1024) throw new Error(`El vídeo pesa más de ${LIMITE_ARCHIVO_MB} MB: recórtalo`);
      const ruta = api.rutaModelo(ejercicio.id, archivo);
      const dur = Number.isFinite(Number(duracion_seg)) && duracion_seg != null ? Math.min(600, Math.max(0, Math.round(Number(duracion_seg)))) : null;
      const actuales = await api.videosModelo([ejercicio.id]);
      const [fila] = await b.insert('videos_modelo', [{ ejercicio_id: ejercicio.id, ruta, poster_ruta: poster ? `${ruta}.jpg` : null, duracion_seg: dur,
        mime: String(archivo.type).split(';')[0], bytes: archivo.size, angulo: angulo ? limpiarTextoFrase(angulo).slice(0, 40) : null, orden: actuales.length }]).catch(falta037);
      try {
        await b.storage.subir(ruta, archivo, String(archivo.type).split(';')[0], { alProgreso, senal, bucket: 'archivos' });
      } catch (e) { await b.delete('videos_modelo', { eq: { id: fila.id } }).catch(() => {}); api.limpiarAlmacenamiento().catch(() => {}); throw e; }
      if (fila.poster_ruta) await b.storage.subir(fila.poster_ruta, poster, 'image/jpeg', { bucket: 'archivos' }).catch(async () => { await b.update('videos_modelo', { poster_ruta: null }, { eq: { id: fila.id } }).catch(() => {}); fila.poster_ruta = null; });
      return fila;
    },
    async editarVideoModelo(id, { angulo, orden } = {}) {
      await api.exigir037();
      const c = {};
      if (angulo !== undefined) c.angulo = angulo ? limpiarTextoFrase(angulo).slice(0, 40) : null;
      if (orden !== undefined) c.orden = orden;
      return (await b.update('videos_modelo', c, { eq: { id } }).catch(falta037))[0] || null;
    },
    // Al borrarlo, sus archivos van a la cola de Storage (la base) y la app del coach la vacía
    async borrarVideoModelo(m) {
      await api.exigir037();
      await b.delete('videos_modelo', { eq: { id: m.id } }).catch(falta037);
      const quitados = await api.limpiarAlmacenamiento().catch(() => 0);
      return quitados > 0 ? 'borrado' : 'pendiente';
    },

    // 7. «Comparar con su mejor»: de sus vídeos de ese ejercicio ya corregidos, el de mejor nota (después, la mejor
    // velocidad guardada; después, el más reciente). Por el diario (el atleta, solo los suyos)
    async mejorVideoDe(video) {
      if (!video?.atleta_id || video.tipo !== 'video_tecnica') return null;
      const lista = await api.diario(video.atleta_id).catch(() => []);
      const yo = lista.find((x) => x.id === video.id) || video;
      return mejorVideo(lista, { ...yo, ejercicio: yo.ejercicio || video.ejercicio || null });
    },

    // 12. La valoración del atleta antes de enviar un vídeo (la suya; el coach la lee)
    async autoevaluacion(archivoId) {
      if (!archivoId || !(await api.video037())) return null;
      const [x] = await b.select('video_autoevaluacion', { eq: { archivo_id: archivoId } }).catch(() => []);
      return x || null;
    },
    async autoevaluaciones(ids) {
      const todos = unicos(ids || []);
      if (!todos.length || !(await api.video037())) return {};
      return porCampo(await b.select('video_autoevaluacion', { in: { archivo_id: todos } }).catch(() => []), 'archivo_id');
    },
    // datos: { rpe, nota, molestia, zona } (lo de la molestia, solo con salud: si no, se quita aquí y la base lo exige).
    // Sin nada que contar, se quita. Devuelve la guardada (o null).
    async guardarAutoevaluacion(archivo, datos, { salud = false, limpia = false } = {}) {
      await api.exigir037();
      const f = limpia ? datos : limpiarAutoevaluacion(datos || {}, { salud });
      if (!f) { await b.delete('video_autoevaluacion', { eq: { archivo_id: archivo.id } }).catch(falta037); return null; }
      if (!autoevaluacionValida(f)) throw new Error('La valoración no tiene la forma que toca');
      return (await b.upsert('video_autoevaluacion', [{ archivo_id: archivo.id, atleta_id: archivo.atleta_id, ...f }], 'archivo_id').catch(falta037))[0] || null;
    },

    // 15. Las marcas de repetición a mano (el coach; en la corrección): [segundos] o []
    async repsManual(archivoId) {
      if (!archivoId || !(await api.video037()) || !(await api.esCoachAhora())) return [];
      const [x] = await b.select('video_revisiones', { eq: { archivo_id: archivoId }, cols: 'archivo_id,reps_manual' }).catch(() => []);
      return x?.reps_manual?.t || [];
    },
    async guardarRepsManual(video, lista) {
      await api.exigir037();
      const t = [...(lista || [])].filter((x) => Number.isFinite(x)).map((x) => Math.round(x * 100) / 100).sort((a, b2) => a - b2);
      const reps = t.length ? { t } : null;
      if (reps && !repsManualValidas(reps, Number.isFinite(video?.duracion_seg) ? video.duracion_seg : null)) throw new Error('Las marcas tienen que ir en orden y dentro del vídeo (como mucho 30)');
      await b.upsert('video_revisiones', [{ archivo_id: video.id, atleta_id: video.atleta_id, reps_manual: reps }], 'archivo_id').catch(falta037);
      return t;
    },

    // ------------------------------------------------------------ v0.60: los vídeos de técnica, tanda B (migración 038)
    // ¿Tiene la base la 038? true, false o, si no se sabe (sin conexión), null: no se recuerda y se vuelve a mirar
    async video038() {
      if (!api._v038) {
        const pr = (async () => {
          try { await b.select('comentarios', { limit: 1, cols: 'id,video_respuesta_id' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/video_respuesta_id|schema cache|does not exist|no existe|could not find|column|columna|PGRST20[0-9]|42703/i.test(m)) return false;
            return null;
          }
        })();
        api._v038 = pr;
        pr.then((x) => { if (x == null && api._v038 === pr) api._v038 = null; });
      }
      return api._v038;
    },
    async exigir038() { if ((await api.video038()) === false) throw new Error(AVISO_038); },

    // 1 y 2. Una respuesta en vídeo en el hilo de un vídeo de técnica: «Grabar la revisión» del coach (hasta 3 min) o la
    // cámara de delante (hasta 1 min, el coach o el atleta). Se sube como un archivo del chat (con sus reglas) y se manda en
    // el hilo; si el mensaje no sale, el vídeo se retira. senal/alProgreso, como al subir cualquier archivo.
    async responderConVideo(video, blob, { autor, seg, texto = '', poster = null, alProgreso = null, senal = null } = {}) {
      await api.exigir038();
      const quien = autor === 'coach' ? 'coach' : 'atleta';
      const tipo = tipoBase(blob?.type);
      if (!tipoRespuestaValido(tipo)) throw new Error('Ese vídeo no se puede enviar (tiene que ser MP4 o WebM)');
      if (!(blob.size > 0)) throw new Error('El vídeo ha salido vacío: grábalo otra vez');
      if (blob.size > MAX_BYTES_RESPUESTA) throw new Error('El vídeo pesa demasiado (más de 100 MB)');
      if (!(Number(seg) > 0) || Number(seg) > MAX_SEG_RESPUESTA[quien] + 0.5) throw new Error(quien === 'coach' ? 'Como mucho 3 minutos' : 'Como mucho un minuto');
      const f = blob instanceof File && blob.type === tipo ? blob : new File([blob], `respuesta.${tipo === 'video/webm' ? 'webm' : 'mp4'}`, { type: tipo });
      const fila = await api.subirArchivo(video.atleta_id, f, { tipo: 'adjunto', duracion_seg: duracionRespuesta(seg, quien), poster, alProgreso, senal });
      if (senal?.cancelada) { await api.borrarArchivo(fila).catch(() => {}); const e = new Error('Cancelado'); e.cancelado = true; throw e; }
      try {
        return await api.comentar({ atletaId: video.atleta_id, archivoId: video.id, texto: String(texto || '').trim() || (quien === 'coach' && seg > 61 ? 'Revisión grabada' : 'Vídeo'), autor: quien, videoRespuestaId: fila.id });
      } catch (e) { await api.borrarArchivo(fila).catch(() => {}); throw e; }
    },
    // Los vídeos de las respuestas de un hilo: { comentarioId: archivo }
    async videosDeRespuestas(comentarios) {
      const ids = unicos((comentarios || []).map((c) => c.video_respuesta_id));
      if (!ids.length) return {};
      const A = porId(await b.select('archivos', { in: { id: ids } }).catch(() => []));
      return Object.fromEntries((comentarios || []).filter((c) => c.video_respuesta_id && A[c.video_respuesta_id]).map((c) => [c.id, A[c.video_respuesta_id]]));
    },

    // 9. Dos ángulos de la misma serie: enlazar uno con otro (o quitarlo), la pareja de un vídeo y el desfase (el coach, en
    // la corrección; el atleta lo lee con ella)
    async enlazarAngulo(video, otroId) {
      await api.exigir038();
      if (!otroId || otroId === video.id) throw new Error('Elige otro vídeo');
      return (await b.update('archivos', { angulo_de: otroId }, { eq: { id: video.id } }).catch(falta038))[0] || null;
    },
    async desenlazarAngulo(video) {
      await api.exigir038();
      const pareja = await api.parejaAngulo(video);
      const fila = video.angulo_de ? video : pareja?.angulo_de === video.id ? pareja : null;
      if (fila) await b.update('archivos', { angulo_de: null }, { eq: { id: fila.id } }).catch(falta038);
      return true;
    },
    async parejaAngulo(video) {
      if (!video?.id || (await api.video038()) === false) return null;
      const filas = await b.select('archivos', { eq: { angulo_de: video.id }, limit: 1 }).catch(() => []);
      if (filas[0]) return filas[0];
      const [yo] = await b.select('archivos', { eq: { id: video.id }, cols: 'id,angulo_de' }).catch(() => []);
      return yo?.angulo_de ? api.archivo(yo.angulo_de) : null;
    },
    // Los vídeos de técnica del atleta que pueden ser su otro ángulo (sin pareja; los de esa misma serie, primero)
    async candidatosAngulo(video) {
      const todos = (await b.select('archivos', { eq: { atleta_id: video.atleta_id, tipo: 'video_tecnica' }, order: [['fecha', 'desc'], ['creado_en', 'desc']], limit: 60 }).catch(() => []));
      const enlazados = new Set(todos.flatMap((a) => (a.angulo_de ? [a.id, a.angulo_de] : [])));
      const misma = (a) => !!video.sesion_ejercicio_id && a.sesion_ejercicio_id === video.sesion_ejercicio_id && (a.serie_numero ?? null) === (video.serie_numero ?? null);
      return todos.filter((a) => a.id !== video.id && !enlazados.has(a.id)).sort((a, b2) => Number(misma(b2)) - Number(misma(a)));
    },
    async guardarDesfase(video, otroId, desfase) {
      await api.exigir038();
      const j = otroId == null ? null : { con: otroId, desfase: limitarDesfase(desfase) };
      if (j && !dosAngulosValido(j)) throw new Error('El desfase va de −2 a +2 segundos');
      await b.upsert('video_revisiones', [{ archivo_id: video.id, atleta_id: video.atleta_id, dos_angulos: j }], 'archivo_id').catch(falta038);
      return j;
    },

    // ------------------------------------------------------------ v0.61: los vídeos de técnica, tanda B (segunda mitad)
    // 5. «Revisar la sesión»: lo que hace falta para revisar los vídeos de una sesión seguidos (la sesión, sus ejercicios
    // en orden con sus series y si ya se le mandó el resumen) y mandarle ese resumen, una vez, en el hilo de la sesión
    // (avisa una vez, sin el texto, como cualquier respuesta del coach en una sesión)
    async sesionParaRevisar(sesionId) {
      const [s] = await b.select('sesiones', { eq: { id: sesionId }, cols: 'id,nombre,fecha_realizada,semana_id,completada' }).catch(() => []);
      if (!s) return null;
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']], cols: 'id,ejercicio_id,orden,series' }).catch(() => []);
      const [series, ejercicios, coment] = await Promise.all([
        pautas.length ? b.select('series', { in: { sesion_ejercicio_id: pautas.map((p) => p.id) }, order: [['numero', 'asc']], cols: 'sesion_ejercicio_id,numero,kg,reps,rpe,rir' }).catch(() => []) : [],
        pautas.length ? b.select('ejercicios', { in: { id: unicos(pautas.map((p) => p.ejercicio_id)) }, cols: 'id,nombre' }).catch(() => []) : [],
        api.resumenesDeSesion(sesionId),
      ]);
      const EJ = porId(ejercicios), S = agrupar(series, 'sesion_ejercicio_id');
      return { sesion: s, pautas: pautas.map((p) => ({ ...p, ejercicio: EJ[p.ejercicio_id] || null, hechas: S[p.id] || [] })), resumen: coment[0] || null };
    },
    // (revisión M2) El resumen de una sesión: con la 039, el que marca la base (uno por sesión, sin depender del texto); sin
    // ella, como antes, el comentario del coach en esa sesión que empieza por «Resumen de la sesión»
    async resumenesDeSesion(sesionId) {
      const marca = (await api.video039().catch(() => null)) === true;
      const filas = await b.select('comentarios', { eq: { sesion_id: sesionId, autor: 'coach', ...(marca ? { resumen_sesion: true } : {}) }, cols: `id,texto,autor,sesion_id,eliminado_en,creado_en${marca ? ',resumen_sesion' : ''}` }).catch(() => []);
      return filas.filter((c) => !c.eliminado_en && (marca ? c.resumen_sesion === true : esResumenSesion(c)));
    },
    async enviarResumenSesion({ atletaId, sesionId, texto }) {
      const t = limpiarResumen(texto);
      if (!t) throw new Error('Escribe el resumen (hasta 4000 letras)');
      const marca = (await api.video039().catch(() => null)) === true;
      if ((await api.resumenesDeSesion(sesionId)).length) throw new Error('Ya le has mandado el resumen de esta sesión: lo tiene en el hilo de la sesión');
      try {
        return await api.comentar({ atletaId, sesionId, texto: t, autor: 'coach', resumenSesion: marca });
      } catch (e) {
        if (duplicado(e) || /Ya le has mandado el resumen/.test(e?.message || '')) throw new Error('Ya le has mandado el resumen de esta sesión: lo tiene en el hilo de la sesión');
        throw e;
      }
    },

    // 16. El perfil carga–velocidad: la velocidad mínima de cada ejercicio (039; el coach la cambia, todos la leen sin
    // horas). Sin la 039, ninguna (la app usa la de serie de cada ejercicio). { ejercicio_id: m/s }
    async video039() {
      if (!api._v039) {
        const pr = (async () => {
          try { await b.select('umbrales_velocidad', { limit: 1, cols: 'ejercicio_id' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/umbrales_velocidad|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v039 = pr;
        pr.then((x) => { if (x == null && api._v039 === pr) api._v039 = null; });
      }
      return api._v039;
    },
    async exigir039() { if ((await api.video039()) === false) throw new Error(AVISO_039); },
    // ------------------------------------------------------------ v0.67: «Revisión semanal» (coach)
    // ¿Está la 040 (la tabla de las revisiones)? true / false / null (no se sabe: un corte)
    async revision040() {
      if (!api._v040) {
        const pr = (async () => {
          try { await b.select('revisiones_semanales', { limit: 1, cols: 'atleta_id' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/revisiones_semanales|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v040 = pr;
        pr.then((x) => { if (x == null && api._v040 === pr) api._v040 = null; });
      }
      return api._v040;
    },
    // Todos los atletas activos para la revisión de la semana (la del lunes de hoy): su resumen (foto, sesiones de la semana,
    // check-in, molestias), cuántos vídeos tiene sin revisar y cuántos mensajes sin leer, y la revisión de esta semana y la
    // nota de la anterior (con la 040; sin ella, revisiones: false)
    async revisionSemanal(hoy = fechaMadrid()) {
      const lunes = lunesDe(hoy), anterior = sumarDias(lunes, -7);
      // (v0.191) las 8 últimas semanas: la de ahora, la anterior y el historial de notas de cada uno
      const lunes8 = Array.from({ length: 8 }, (_, i) => sumarDias(lunes, -7 * i));
      // (v0.207) todo lo que no sale de la lista de atletas se pide a la vez que ella (antes, tres esperas más detrás)
      const con040P = api.revision040().catch(() => null);
      const [resumenes, sinLeer, videos, con040, revs, escritosCoach, con082] = await Promise.all([
        // (FBE Esencial) sin quienes van por su cuenta: no tienen revisión semanal del coach
        api.resumenes(hoy).then((xs) => xs.filter((r) => r.modalidad !== 'por_su_cuenta')),
        b.select('comentarios', { eq: { autor: 'atleta' }, nulo: ['leido_en'], cols: 'atleta_id,eliminado_en' }).then((xs) => xs.filter((c) => !c.eliminado_en)).catch(() => []),
        // (054: antes buscaba el tipo «video», que no existe: los vídeos sin revisar nunca salían en la revisión)
        b.select('archivos', { eq: { tipo: 'video_tecnica' }, nulo: ['revisado_en'], cols: 'atleta_id' }).catch(() => []),
        con040P,
        con040P.then((c) => (c ? b.select('revisiones_semanales', { in: { lunes: lunes8 } }).catch(() => []) : [])),
        // (v0.192) lo que el coach le ha escrito esta semana (para «Repaso enviado») y si está la 082
        b.select('comentarios', { eq: { autor: 'coach' }, gte: { creado_en: `${lunes}T00:00:00` }, cols: 'atleta_id,eliminado_en' }).then((xs) => xs.filter((c) => !c.eliminado_en)).catch(() => []),
        con040P.then((c) => (c ? api.revision082().catch(() => null) : null)),
      ]);
      const contar = (xs) => xs.reduce((m, x) => { m[x.atleta_id] = (m[x.atleta_id] || 0) + 1; return m; }, {});
      const L = contar(sinLeer), V = contar(videos);
      // (v0.191) cómo está la semana que viene de cada uno (publicada, en borrador o sin programar); si falla, sin ese dato
      // (v0.192) y el objetivo de su bloque. Los dos salen de la lista: a la vez
      const [bloquesObj, proximas] = await Promise.all([
        (async () => { const ids = unicos(resumenes.map((r) => r.bloque?.id).filter(Boolean)); return ids.length ? b.select('bloques', { in: { id: ids }, cols: 'id,objetivo' }).catch(() => []) : []; })(),
        api.proximaSemanaDe(resumenes.filter((r) => r.bloque?.id).map((r) => ({ atleta_id: r.atleta_id, bloque_id: r.bloque.id })), lunes).catch(() => ({})),
      ]);
      const E = contar(escritosCoach), OBJ = Object.fromEntries(bloquesObj.map((x) => [x.id, x.objetivo || null]));
      const R = {};
      for (const r of revs) (R[r.atleta_id] ||= {})[r.lunes] = r;
      const filas = resumenes.filter((r) => r.estado !== 'baja').map((r) => {
        const esta = R[r.atleta_id]?.[lunes] || null, pasada = R[r.atleta_id]?.[anterior] || null;
        return {
          atleta_id: r.atleta_id, nombre: r.nombre, foto: r.foto, estado: r.estado, servicio: r.servicio,
          sesiones: r.sesiones || { completadas: 0, total: 0 },
          checkin: !!(r.checkin && r.checkin.semana >= anterior),
          molestia: r.maxMolestia || 0,
          videos: V[r.atleta_id] || 0,
          mensajes: L[r.atleta_id] || 0,
          peso: r.peso || null, ultimaSesion: r.ultimaSesion || null, alertas: r.alertas || [],
          hecha: !!esta?.hecha, nota: esta?.nota || '', notaAnterior: pasada?.nota || '',
          // (v0.191)
          pausa: r.pausa ? { hasta: r.pausa.hasta || null, motivo: r.pausa.motivo || null } : null,
          proxima: r.servicio === 'nutricion' || r.estado === 'pausado' ? null : proximas[r.atleta_id] ?? null,
          diasNutricion: r.diasNutricion ?? null, habitos: r.habitos?.pct ?? null,
          historial: lunes8.map((l) => R[r.atleta_id]?.[l]).filter(Boolean).map((x) => ({ lunes: x.lunes, hecha: !!x.hecha, nota: x.nota || '' })),
          // (v0.192)
          estadoRevision: esta?.estado || null, escritos: E[r.atleta_id] || 0,
          bloque: r.bloque ? { ...r.bloque, objetivo: OBJ[r.bloque.id] || null } : null, semana: r.semana || null,
          chispa: r.chispas?.sesiones || null,
          // solo si debe algo: 'retrasado' | 'pendiente' | 'vencido' (sin importes)
          cobro: ['retrasado', 'pendiente', 'vencido'].includes(r.cobro?.estado) ? r.cobro.estado : null,
        };
      });
      return { lunes, revisiones: con040 === true, con082: con082 === true, filas };
    },
    // ¿Está la 082 (los ajustes de la revisión y «a medias»)? true / false / null (no se sabe: un corte). Como revision040
    async revision082() {
      if (!api._v082) {
        const pr = (async () => {
          try { await b.select('revision_ajustes', { limit: 1, cols: 'usuario_id' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/revision_ajustes|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v082 = pr;
        pr.then((x) => { if (x == null && api._v082 === pr) api._v082 = null; });
      }
      return api._v082;
    },
    // (v0.192, 082) los ajustes de la revisión del coach (sus frases, su orden, cómo la ve): la fila, o null si aún no
    // hay nada guardado; undefined si falta la 082 (se quedan en el aparato)
    async revisionAjustes() {
      if ((await api.revision082()) !== true) return undefined;
      const [x] = await b.select('revision_ajustes', { limit: 1 });
      return x ? { frases: x.frases || [], orden: x.orden || [], modo: x.modo || null, vista: x.vista || null } : null;
    },
    async guardarRevisionAjustes(ajustes) {
      const { ajustesParaGuardar } = await logicaRevision();
      if ((await api.revision082()) !== true) return false;
      await b.upsert('revision_ajustes', [ajustesParaGuardar(ajustes)], 'usuario_id');
      return true;
    },
    // (v0.191) { atleta_id: 'publicada' | 'borrador' | 'sin' | null } de la semana siguiente a `lunes`
    async proximaSemanaDe(filas, lunes) {
      const { estadoProxima } = await logicaRevision();
      const ids = unicos((filas || []).map((x) => x.bloque_id).filter(Boolean));
      if (!ids.length) return {};
      const semanas = agrupar(await b.select('semanas', { in: { bloque_id: ids }, cols: 'id,bloque_id,fecha_inicio,programacion' }), 'bloque_id');
      return Object.fromEntries(filas.map((x) => [x.atleta_id, estadoProxima(semanas[x.bloque_id] || [], lunes)]));
    },
    // (v0.191) una semana pasada, solo para verla: quién quedó revisado y con qué nota
    async revisionDeSemana(lunes) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lunes))) throw new Error('Esa semana no vale');
      const [atletas, revs] = await Promise.all([api.atletas(), b.select('revisiones_semanales', { eq: { lunes } }).catch(() => [])]);
      const R = Object.fromEntries(revs.map((r) => [r.atleta_id, r]));
      return { lunes, filas: atletas.filter((a) => a.estado !== 'baja' || R[a.id]).map((a) => ({ atleta_id: a.id, nombre: a.nombre, foto: a.foto || null, hecha: !!R[a.id]?.hecha, nota: R[a.id]?.nota || '' }))
        .sort((x, y) => String(x.nombre).localeCompare(String(y.nombre), 'es')) };
    },
    // (v0.191) la última nota de la revisión de un atleta (para tenerla delante al programar): { lunes, nota } o null
    async notaDeRevision(atletaId) {
      if (!atletaId || (await api.revision040().catch(() => null)) === false) return null;
      const filas = await b.select('revisiones_semanales', { eq: { atleta_id: atletaId }, order: [['lunes', 'desc']], limit: 6 }).catch(() => []);
      const x = filas.find((r) => String(r.nota || '').trim());
      return x ? { lunes: x.lunes, nota: String(x.nota).trim() } : null;
    },
    // (v0.191) todo lo de un atleta en la semana, para revisarlo sin salir: su check-in (el de esta semana o, si aún no
    // lo ha enviado, el de la pasada) con el anterior, sus sesiones una a una, récords y parones, lo que escribió y el
    // resumen de la semana. Nada nuevo: lo mismo que el coach ya ve en la ficha
    async detalleRevision(atletaId, lunes) {
      const { progresoSemana, comentariosSemana, compararSemanas, quedoCorto, carreraDeLaSemana } = await logicaRevision();
      const [ck0, series, bloques, resumen] = await Promise.all([
        api.checkin(atletaId, lunes).catch(() => null),
        api.historial(atletaId).catch(() => []),
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' }).catch(() => []),
        api.resumenSemanaAtleta(atletaId).catch(() => null),
      ]);
      let ck = ck0, deEsta = !!ck0?.checkin;
      if (!deEsta) { ck = await api.checkin(atletaId, sumarDias(lunes, -7)).catch(() => null); }
      const fin = sumarDias(lunes, 6);
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,fecha_inicio,programacion,numero,foco' }).catch(() => []) : [];
      const todas = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id,semana_id,nombre,tipo,orden,completada,fecha_realizada,duracion_min,rpe_sesion,nota_atleta,cardio_hecho' }).catch(() => []) : [];
      const deLaSemana = new Set(semanas.filter((w) => w.programacion === 'programada' && w.fecha_inicio && lunesDe(w.fecha_inicio) === lunes).map((w) => w.id));
      // (4/12/2026, capítulo de periodización, punto 12) las semanas seguidas sin descarga de su bloque, hasta esta
      const baseSem = semanas.find((w) => deLaSemana.has(w.id)) || null;
      const sinDescargaP = baseSem ? import('../logica/periodo-equipo.js').then((m) => m.semanasSinDescarga({ semanas: semanas.filter((w) => w.bloque_id === baseSem.bloque_id), sesiones: agrupar(todas, 'semana_id') }, baseSem)).catch(() => null) : Promise.resolve(null);
      const cuenta = {};
      for (const x of series) if (x.sesion_id && Number(x.reps) > 0) cuenta[x.sesion_id] = (cuenta[x.sesion_id] || 0) + 1;
      const hechas = todas.filter((x) => x.completada && x.fecha_realizada && x.fecha_realizada >= lunes && x.fecha_realizada <= fin);
      const pendientes = todas.filter((x) => !x.completada && deLaSemana.has(x.semana_id));
      // (v0.192) las pautas de las sesiones hechas (para ver dónde se quedó corto), sus mensajes sin leer, sus vídeos sin
      // revisar, cuántas fotos de progreso ha subido (no se cargan aquí) y, si corre, lo previsto de carrera
      // (su esfuerzo de la semana: se va pidiendo a la vez que lo demás)
      const esfuerzoP = import('./api-esfuerzo.js').then((m) => m.preparar(b, atletaId));
      esfuerzoP.catch(() => {});
      const [pautasSem, sinLeer, videos, fotos, atleta] = await Promise.all([
        hechas.length ? b.select('sesion_ejercicios', { in: { sesion_id: hechas.map((x) => x.id) }, cols: 'id,sesion_id,series,reps_min,reps_max' }).catch(() => []) : [],
        b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'atleta' }, nulo: ['leido_en'], order: [['creado_en', 'asc']], limit: 30 }).then((xs) => xs.filter((c) => !c.eliminado_en)).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'video_tecnica' }, nulo: ['revisado_en'], order: [['creado_en', 'asc']], limit: 12 }).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'foto_progreso' }, gte: { fecha: lunes }, cols: 'id,fecha' }).then((xs) => xs.filter((x) => x.fecha <= fin).length).catch(() => 0),
        b.select('atletas', { eq: { id: atletaId } }).then((x) => x[0] || null).catch(() => null),
      ]);
      // (v0.193) las notas de voz que aún no ha escuchado el coach (para oírlas en la tarjeta)
      const idsAudio = unicos(sinLeer.map((c) => c.archivo_id).filter(Boolean));
      const audios = idsAudio.length ? (await b.select('archivos', { in: { id: idsAudio } }).catch(() => [])).filter((a) => a.tipo === 'audio') : [];
      const mensajeDeAudio = Object.fromEntries(sinLeer.filter((c) => c.archivo_id).map((c) => [c.archivo_id, c]));
      const ejDeVideo = videos.length ? porId(await b.select('ejercicios', { in: { id: unicos(videos.map((v) => v.ejercicio_id).filter(Boolean)) }, cols: 'id,nombre' }).catch(() => [])) : {};
      const planCarrera = atleta?.carrera ? await b.select('carrera_semanas', { eq: { atleta_id: atletaId, lunes } }).then((x) => x[0] || null).catch(() => null) : null;
      const sesiones = [...hechas.sort((x, y) => (x.fecha_realizada < y.fecha_realizada ? -1 : 1)), ...pendientes.sort((x, y) => (x.orden || 0) - (y.orden || 0))]
        .map((x) => ({ id: x.id, nombre: x.nombre, tipo: x.tipo, completada: !!x.completada, fecha: x.fecha_realizada || null, duracion_min: x.duracion_min ?? null, rpe_sesion: x.rpe_sesion ?? null,
          nota_atleta: x.nota_atleta || '', cardio_hecho: x.cardio_hecho || null, series: cuenta[x.id] || 0 }));
      return {
        lunes, checkin: ck?.checkin || null, checkinDeEstaSemana: deEsta, anterior: ck?.anterior || null, molestias: ck?.checkin ? ck.molestias || [] : [],
        sesiones, progreso: progresoSemana(series, lunes), comentarios: comentariosSemana(sesiones, series, lunes), resumen,
        // (v0.192)
        comparacion: compararSemanas(series, lunes), cortos: quedoCorto(series, pautasSem, lunes),
        // (4/12/2026, capítulo de esfuerzo, punto 19) su esfuerzo de la semana (datos/api-esfuerzo.js, fuera del arranque)
        esfuerzo: await esfuerzoP.then((f) => f(series, lunes, atleta?.nombre)).catch(() => null),
        sinDescarga: await sinDescargaP,
        mensajes: sinLeer.filter((c) => String(c.texto || '').trim() || c.archivo_id).map((c) => ({ id: c.id, texto: String(c.texto || '').trim(), adjunto: !!c.archivo_id, creado_en: c.creado_en })),
        videos: videos.map((v) => ({ id: v.id, poster_ruta: v.poster_ruta || null, ejercicio: ejDeVideo[v.ejercicio_id]?.nombre || null, fecha: v.fecha || null, duracion_seg: v.duracion_seg ?? null, nota_atleta: v.nota_atleta || '' })),
        fotos, carrera: atleta?.carrera ? carreraDeLaSemana(sesiones, planCarrera) : null,
        // (v0.193)
        checkinId: ck?.checkin?.id || null,
        audios: audios.map((a) => ({ id: a.id, ruta: a.ruta, duracion_seg: a.duracion_seg ?? null, onda: a.onda || null, mime: a.mime || null, comentario_id: mensajeDeAudio[a.id]?.id || null, creado_en: mensajeDeAudio[a.id]?.creado_en || a.creado_en })),
        atleta: atleta ? { id: atleta.id, nivel: atleta.nivel || null, volumen_objetivo: atleta.volumen_objetivo ?? null, carrera: !!atleta.carrera, entrenamiento: atleta.entrenamiento !== false, perfil_id: atleta.perfil_id || null } : null,
      };
    },
    // (v0.194) el progreso de cada atleta para la revisión: peso, medidas, comida y descanso comparados con las semanas
    // anteriores, con su semáforo. Una consulta por tabla para todo el equipo (y la de Salud del iPhone, una por atleta).
    // filas: las de revisionSemanal. Devuelve { atleta_id: progreso } (de logica/progreso-revision.js)
    async progresoEquipo(filas, lunes, hoy = null) {
      const { progresoAtleta } = await logicaProgresoRevision();
      const xs = (filas || []).filter((f) => f?.atleta_id);
      const ids = xs.map((f) => f.atleta_id);
      if (!ids.length) return {};
      const fin = sumarDias(lunes, 6), desde = sumarDias(lunes, -63);
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const idsBloque = unicos(xs.map((f) => f.bloque?.id).filter(Boolean));
      const [pesos, medidas, objetivos, planes, registros, menu, checkins, habitos, bloques, salud] = await Promise.all([
        sel('pesos', { in: { atleta_id: ids }, gte: { fecha: desde }, lte: { fecha: fin }, order: [['fecha', 'asc']], cols: 'atleta_id,fecha,kg' }),
        sel('medidas', { in: { atleta_id: ids }, order: [['fecha', 'asc']] }),
        sel('objetivos', { in: { atleta_id: ids, estado: ['no_iniciado', 'en_curso'] } }).then((o) => o.filter((x) => x.tipo === 'peso' && x.peso_objetivo != null)),
        sel('planes_nutricion', { in: { atleta_id: ids }, lte: { desde: fin }, order: [['desde', 'asc']], cols: 'atleta_id,desde,fase,ritmo_pct,kcal,modo' }),
        sel('registros_nutricion', { in: { atleta_id: ids }, gte: { fecha: sumarDias(lunes, -7) }, lte: { fecha: fin }, cols: 'atleta_id,fecha,kcal,completo,cumplido' }),
        sel('menu_comidas', { in: { atleta_id: ids }, gte: { fecha: sumarDias(lunes, -7) }, lte: { fecha: fin }, cols: 'atleta_id,fecha,hecho' }),
        sel('checkins', { in: { atleta_id: ids }, gte: { semana_inicio: desde }, order: [['semana_inicio', 'asc']] }),
        sel('habitos', { in: { atleta_id: ids }, cols: 'atleta_id,icono,unidad,objetivo,activo' }),
        idsBloque.length ? sel('bloques', { in: { id: idsBloque }, cols: 'id,fecha_inicio' }) : [],
        // Salud del iPhone: solo de quien lo tiene conectado (y con su consentimiento); si no, null
        Promise.all(xs.map((f) => api.saludDiaria(f.atleta_id, sumarDias(lunes, -35), fin).catch(() => null))),
      ]);
      const G = (lista) => agrupar(lista, 'atleta_id');
      const P = G(pesos), M = G(medidas), O = G(objetivos), PL = G(planes), R = G(registros), MN = G(menu), C = G(checkins), H = G(habitos);
      const BI = Object.fromEntries(bloques.map((x) => [x.id, x.fecha_inicio || null]));
      const out = {};
      xs.forEach((f, i) => {
        const id = f.atleta_id;
        const obj = (O[id] || []).sort((a, z) => String(z.creado_en || '').localeCompare(String(a.creado_en || '')))[0] || null;
        const plan = (PL[id] || []).filter((x) => x.desde <= fin).pop() || null;
        const habPasos = (H[id] || []).find((h) => h.activo !== false && (h.icono === 'pasos' || h.unidad === 'pasos'));
        const sl = Array.isArray(salud[i]) ? salud[i] : Array.isArray(salud[i]?.dias) ? salud[i].dias : null;
        out[id] = progresoAtleta({
          pesos: P[id] || [], medidas: M[id] || [], objetivo: obj, plan, registros: R[id] || [], menu: MN[id] || [], checkins: C[id] || [],
          salud: sl, pasosObjetivo: habPasos?.objetivo != null ? Number(habPasos.objetivo) : null,
          bloqueInicio: f.bloque?.id ? BI[f.bloque.id] || null : null, nutricion: f.servicio !== 'entrenamiento',
        }, { lunes, hoy: hoy || hoyISO(), nombre: f.nombre });
      });
      return out;
    },
    // (v0.193) lo último que se han dicho (para tenerlo delante al revisar): los n últimos mensajes ya enviados
    async ultimosMensajes(atletaId, n = 3) {
      const filas = await b.select('comentarios', { eq: { atleta_id: atletaId }, order: [['creado_en', 'desc']], limit: Math.max(12, n * 2) }).catch(() => []);
      const ahora = Date.now();
      const ms = filas.filter((c) => !c.eliminado_en && (!c.enviar_en || Date.parse(c.enviar_en) <= ahora)).slice(0, n).reverse();
      const ids = unicos(ms.map((c) => c.archivo_id).filter(Boolean));
      const AR = ids.length ? porId(await b.select('archivos', { in: { id: ids } }).catch(() => [])) : {};
      return ms.map((c) => {
        const a = AR[c.archivo_id];
        return { id: c.id, autor: c.autor, texto: String(c.texto || '').trim(), adjunto: !!c.archivo_id, creado_en: c.creado_en, sinLeer: c.autor === 'atleta' && !c.leido_en,
          audio: a?.tipo === 'audio' ? { id: a.id, ruta: a.ruta, duracion_seg: a.duracion_seg ?? null, onda: a.onda || null, mime: a.mime || null } : null };
      });
    },
    // (v0.193) el vídeo anterior de ese mismo ejercicio (para compararlo con el nuevo), o null
    async videoAnterior(video) {
      if (!video?.atleta_id || !video?.ejercicio_id) return null;
      const filas = await b.select('archivos', { eq: { atleta_id: video.atleta_id, ejercicio_id: video.ejercicio_id, tipo: 'video_tecnica' }, order: [['creado_en', 'desc']], limit: 12 }).catch(() => []);
      return filas.find((x) => x.id !== video.id && x.creado_en < video.creado_en) || null;
    },
    // (v0.193, opcional) al dar a un atleta por revisado, dar también por revisado lo suyo que espera en «Revisar»
    // (sesiones, check-ins y vídeos). Devuelve lo marcado, para poder deshacerlo: [{ tipo, id }]
    async revisarLoDe(atletaId) {
      const bj = await api.bandeja();
      const suyo = (xs) => (xs || []).filter((x) => (x.atleta?.id || x.atleta_id) === atletaId);
      const lista = [...suyo(bj.sesiones).map((x) => ({ tipo: 'sesion', id: x.id })), ...suyo(bj.checkins).map((x) => ({ tipo: 'checkin', id: x.id })), ...suyo(bj.archivos).map((x) => ({ tipo: 'archivo', id: x.id }))];
      const hechos = [];
      for (const x of lista) { try { await api.marcarRevisado(x.tipo, x.id); hechos.push(x); } catch { /* lo que no se pueda, se queda en «Revisar» */ } }
      return hechos;
    },
    async deshacerRevisados(lista) {
      for (const x of lista || []) { try { await api.marcarRevisado(x.tipo, x.id, false); } catch { /* */ } }
    },
    // (v0.195) Revisar: de cada atleta, en qué semana del bloque va y cuándo le contestaste por última vez.
    // { atleta_id: { semana, total, bloque, bloqueId, ultima } } (ultima: instante o null si nunca)
    async contextoRevisar(ids, hoy = hoyISO()) {
      const { semanaDelBloque } = await logicaRevisar();
      const xs = unicos(ids || []);
      if (!xs.length) return {};
      const [bloques, coment] = await Promise.all([
        b.select('bloques', { in: { atleta_id: xs }, eq: { es_plantilla: false }, cols: 'id,atleta_id,nombre,fecha_inicio,creado_en' }).catch(() => []),
        b.select('comentarios', { in: { atleta_id: xs }, eq: { autor: 'coach' }, order: [['creado_en', 'desc']], limit: 600, cols: 'atleta_id,creado_en,enviar_en,eliminado_en' }).catch(() => []),
      ]);
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,numero,fecha_inicio,programacion' }).catch(() => []) : [];
      const B = agrupar(bloques, 'atleta_id');
      const ahora = Date.now();
      const ultima = {};
      for (const c of coment) if (!c.eliminado_en && (!c.enviar_en || Date.parse(c.enviar_en) <= ahora) && !(c.atleta_id in ultima)) ultima[c.atleta_id] = c.creado_en;
      const out = {};
      for (const id of xs) {
        const bs = B[id] || [];
        const ids2 = new Set(bs.map((x) => x.id));
        const s = semanaDelBloque(bs, semanas.filter((w) => ids2.has(w.bloque_id)), hoy);
        out[id] = { semana: s?.semana ?? null, total: s?.total ?? null, bloque: s?.bloque || null, bloqueId: s?.bloqueId || null, ultima: ultima[id] || null };
      }
      return out;
    },
    // (v0.195) Revisar: los récords y lo que bajó de cada sesión por revisar (con su historial). { sesion_id: { records, bajas } }
    async marcasSesiones(sesiones) {
      const { marcasSesion, principalSesion, pasosSesion, atascosSesion } = await logicaRevisar();
      const xs = (sesiones || []).filter((s) => s?.id && (s.atleta?.id || s.atleta_id));
      const porAtleta = agrupar(xs.map((s) => ({ ...s, _a: s.atleta?.id || s.atleta_id })), '_a');
      const out = {};
      // (v0.207) de cuatro en cuatro atletas (antes, uno detrás de otro: con diez en la bandeja, Revisar tardaba segundos)
      await deNEnN(Object.entries(porAtleta), 4, async ([atletaId, lista]) => {
        const series = await api.historial(atletaId).catch(() => null);
        if (!series) return;
        // (3/12/2026, motor 4) y el siguiente paso de lo que lo pide (la plancha que ya aguanta, la goblet que no da para más…)
        // (3/12/2026, capítulo de selección) y lo que lleva tres semanas sin mejorar
        for (const s of lista) {
          const pasos = pasosSesion(series, s);
          out[s.id] = { ...marcasSesion(series, s), principal: principalSesion(series, s), pasos, atascos: atascosSesion(series, s).filter((x) => !pasos.some((p) => p.ejercicio_id === x.ejercicio_id)),
            volumen: s.fecha_realizada ? seriesPorGrupo(series, lunesDe(s.fecha_realizada)) : null };
        }
      });
      return out;
    },
    // (v0.196, 083) ¿Está la tabla de lo apartado y fijado en «Revisar»? true / false (sin la 083) / null (no se sabe)
    async revisar083() {
      if (!api._v083) {
        const pr = (async () => {
          try { await b.select('revisar_apartados', { limit: 1, cols: 'clave' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/revisar_apartados|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v083 = pr;
        pr.then((x) => { if (x == null && api._v083 === pr) api._v083 = null; });
      }
      return api._v083;
    },
    // (v0.196, 083) lo apartado y fijado del coach: { clave: { hasta, fijada } }, o null sin la 083 (entonces, en el aparato).
    // Lo que ya volvió (y no está fijado) se borra de paso
    async apartadosRevisar(hoy = fechaMadrid()) {
      const { mapaApartados } = await logicaRevisar();
      if ((await api.revisar083()) !== true) return null;
      const con084 = (await api.revisar084()) === true;
      const filas = await b.select('revisar_apartados', { cols: con084 ? 'clave,hasta,fijada,etiqueta' : 'clave,hasta,fijada' });
      const { mapa, viejas } = mapaApartados(filas, hoy);
      if (viejas.length) b.delete('revisar_apartados', { in: { clave: viejas } }).catch(() => {});
      return mapa;
    },
    // (v0.196, 083) apartar una tarjeta hasta un día y/o fijarla arriba (sin nada, se quita). false sin la 083
    async guardarApartado(clave, { hasta = null, fijada = false, etiqueta = null } = {}) {
      const { limpiarEtiqueta } = await logicaRevisar();
      if ((await api.revisar083()) !== true) return false;
      const et = etiqueta ? limpiarEtiqueta(etiqueta) : null;
      if (et && (await api.revisar084()) !== true) throw new Error('Para guardar etiquetas falta ejecutar la migración 084 en Supabase (supabase/migraciones/084_revisar_etiquetas_urgente.sql).');
      await b.delete('revisar_apartados', { eq: { clave } });
      if (hasta || fijada || et) await b.insert('revisar_apartados', [{ usuario_id: uid(), clave, hasta: hasta || null, fijada: !!fijada, ...(et ? { etiqueta: et } : {}) }]);
      return true;
    },
    // (v0.197, 084) ¿Están las etiquetas en «Revisar»? true / false / null
    // (v0.198, 085) ¿Está la lista de Atletas a tu gusto en la base? true / false / null (no se sabe: sin conexión)
    async panel085() {
      if (!api._v085) {
        const pr = (async () => {
          // (v0.210) las dos a la vez (antes, una detrás de otra)
          try { await Promise.all([b.select('atletas_panel', { limit: 1, cols: 'atleta_id' }), b.select('panel_ajustes', { limit: 1, cols: 'usuario_id' })]); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/atletas_panel|panel_ajustes|schema cache|does not exist|no existe|relation|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v085 = pr;
        pr.then((x) => { if (x == null && api._v085 === pr) api._v085 = null; });
      }
      return api._v085;
    },
    // (v0.198, 085) Lo del coach en la lista de Atletas: { atletas: { id: { fijado, etiquetas, nota } }, ajustes } o
    // undefined si falta la 085 (entonces se queda en el aparato)
    async panelAtletas() {
      if ((await api.panel085()) !== true) return undefined;
      const [filas, aj, { limpiarPanelAtleta, limpiarAjustesPanel }] = await Promise.all([b.select('atletas_panel', {}), b.select('panel_ajustes', { limit: 1 }), logicaPanelAtletas()]);
      const atletas = {};
      for (const f of filas) { const l = limpiarPanelAtleta(f); if (l) atletas[f.atleta_id] = l; }
      return { atletas, ajustes: limpiarAjustesPanel(aj[0]?.datos) };
    },
    // Lo de un atleta (fijado, etiquetas, nota): si no queda nada, se borra su fila
    async guardarPanelAtleta(atletaId, x) {
      const { limpiarPanelAtleta } = await logicaPanelAtletas();
      if ((await api.panel085()) !== true) throw new Error('Para guardarlo igual en el móvil y en el ordenador falta ejecutar la migración 085 en Supabase (supabase/migraciones/085_atletas_a_tu_gusto.sql).');
      const fila = limpiarPanelAtleta(x);
      if (!fila) { await b.delete('atletas_panel', { eq: { atleta_id: atletaId } }); return null; }
      await b.upsert('atletas_panel', [{ usuario_id: uid(), atleta_id: atletaId, ...fila }], 'usuario_id,atleta_id');
      return fila;
    },
    async guardarPanelAjustes(datos) {
      const { limpiarAjustesPanel } = await logicaPanelAtletas();
      if ((await api.panel085()) !== true) return false;
      await b.upsert('panel_ajustes', [{ usuario_id: uid(), datos: limpiarAjustesPanel(datos) }], 'usuario_id');
      return true;
    },
    // (v0.201, 086) ¿Está la 086 (las respuestas guardadas con su situación y tu manera de escribir en «A quién
    // escribir»)? true / false / null (no se sabe: sin conexión)
    async radar086() {
      if (!api._v086) {
        const pr = (async () => {
          try { await Promise.all([b.select('radar_ajustes', { limit: 1, cols: 'usuario_id' }), b.select('respuestas_guardadas', { limit: 1, cols: 'id,situacion' })]); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/radar_ajustes|situacion|schema cache|does not exist|no existe|relation|column|could not find|PGRST20[0-9]|42P01|42703/i.test(m)) return false;
            return null;
          }
        })();
        api._v086 = pr;
        pr.then((x) => { if (x == null && api._v086 === pr) api._v086 = null; });
      }
      return api._v086;
    },
    // Tu manera de escribir en los borradores ({ saludo, apodo, cierre, emoji, corto }); undefined sin la 086 (entonces
    // se queda en el aparato)
    async estiloRadar() {
      if ((await api.radar086()) !== true) return undefined;
      const [[x], { limpiarEstilo }] = await Promise.all([b.select('radar_ajustes', { limit: 1 }), logicaBorradorRadar()]);
      return limpiarEstilo(x?.datos?.estilo);
    },
    async guardarEstiloRadar(estilo) {
      const { limpiarEstilo } = await logicaBorradorRadar();
      if ((await api.radar086()) !== true) return false;
      const [x] = await b.select('radar_ajustes', { limit: 1 }).catch(() => []);
      const datos = { ...(x?.datos && typeof x.datos === 'object' ? x.datos : {}), estilo: limpiarEstilo(estilo) };
      await b.upsert('radar_ajustes', [{ usuario_id: uid(), datos }], 'usuario_id');
      return true;
    },
    // (v0.202) Todo lo tuyo de «A quién escribir» (limpiarAjustesRadar): undefined sin la 086
    async radarAjustes() {
      if ((await api.radar086()) !== true) return undefined;
      const [[x], { limpiarAjustesRadar }] = await Promise.all([b.select('radar_ajustes', { limit: 1 }), logicaAjustesRadar()]);
      return limpiarAjustesRadar(x?.datos);
    },
    // Cambiar parte (por ejemplo { objetivos }): se lee lo que hay y se guarda junto. → lo guardado, o false sin la 086
    async guardarRadarAjustes(cambios = {}) {
      const { limpiarAjustesRadar } = await logicaAjustesRadar();
      if ((await api.radar086()) !== true) return false;
      const [x] = await b.select('radar_ajustes', { limit: 1 }).catch(() => []);
      const datos = limpiarAjustesRadar({ ...(x?.datos && typeof x.datos === 'object' ? x.datos : {}), ...cambios });
      await b.upsert('radar_ajustes', [{ usuario_id: uid(), datos }], 'usuario_id');
      return datos;
    },
    // Guardar una respuesta tuya (desde el chat o desde «A quién escribir»), con su situación si la base la tiene
    async crearRespuesta({ titulo, texto, situacion = null, orden = 0 }) {
      const fila = { titulo: String(titulo || '').trim().slice(0, 80), texto: String(texto || '').trim().slice(0, 4000), orden };
      if (situacion && (await api.radar086()) === true) fila.situacion = String(situacion).slice(0, 40);
      return api.crear('respuestas_guardadas', fila);
    },
    // (v0.199) Hoy toca: de cada atleta con semana en curso, la sesión prevista hoy o hecha hoy → { id: { hecha, nombre } }
    async hoyTocaEquipo(filas, hoy = hoyISO()) {
      const xs = (filas || []).filter((f) => f?.semana_id);
      if (!xs.length) return {};
      const { hoyTocaDe } = await logicaPanelAtletas();
      const ses = agrupar(await b.select('sesiones', { in: { semana_id: unicos(xs.map((f) => f.semana_id)) }, cols: 'id,semana_id,nombre,dia_previsto,completada,fecha_realizada' }).catch(() => []), 'semana_id');
      const out = {};
      for (const f of xs) { const h = hoyTocaDe(ses[f.semana_id] || [], hoy); if (h) out[f.atleta_id] = h; }
      return out;
    },
    // (v0.199) Para el próximo hito: su cumpleaños (con la 050) y sus carreras de las próximas semanas (con la 056)
    async hitosEquipo(ids, hoy = hoyISO()) {
      if (!ids?.length) return { cumples: {}, carreras: {} };
      const [personal, carreras] = await Promise.all([
        api.personalAtletas().catch(() => []),
        b.select('carrera_eventos', { in: { atleta_id: ids }, gte: { fecha: hoy }, lte: { fecha: sumarDias(hoy, 21) }, cols: 'atleta_id,nombre,fecha,decision', order: [['fecha', 'asc']] }).catch(() => []),
      ]);
      const cumples = {};
      for (const p of personal || []) if (p?.atleta_id && p.cumple_mes && p.cumple_dia) cumples[p.atleta_id] = { mes: p.cumple_mes, dia: p.cumple_dia };
      return { cumples, carreras: agrupar((carreras || []).filter((e) => e.decision !== 'no'), 'atleta_id') };
    },
    // (v0.199) Preparar la semana que viene de varios a la vez, en borrador (lo mismo que «Preparar las siguientes» desde
    // su última semana; respeta los candados; no publica nada). → [{ atleta_id, estado: 'hecha'|'ya'|'sin_bloque'|'error', numero, error }]
    async prepararSiguienteVarios(ids, progresion = {}, hoy = hoyISO()) {
      const out = [];
      const siguiente = sumarDias(lunesDe(hoy), 7);
      for (const id of ids || []) {
        try {
          const candidatos = await b.select('bloques', { eq: { atleta_id: id, es_plantilla: false }, in: { estado: ['activo', 'ajustado', 'planificado'] } });
          const bl = bloqueActual(candidatos);
          if (!bl) { out.push({ atleta_id: id, estado: 'sin_bloque' }); continue; }
          const semanas = await b.select('semanas', { eq: { bloque_id: bl.id }, order: [['numero', 'asc']] });
          if (!semanas.length) { out.push({ atleta_id: id, estado: 'sin_bloque' }); continue; }
          if (semanas.some((w) => w.fecha_inicio && lunesDe(w.fecha_inicio) >= siguiente)) { out.push({ atleta_id: id, estado: 'ya' }); continue; }
          const origen = semanas[semanas.length - 1];
          const notas = await api.notasDeEjercicio(id).catch(() => ({}));
          const fijos = Object.entries(notas || {}).filter(([, x]) => x?.fijado).map(([k]) => k);
          const [nueva] = await api.prepararSemanas(origen.id, { n: 1, kg: progresion.kg ?? 'salto', rpe: progresion.rpe ?? 0, rir: 0, reps: progresion.reps ?? 0, fijos });
          out.push({ atleta_id: id, estado: 'hecha', numero: nueva?.numero ?? null });
        } catch (e) { out.push({ atleta_id: id, estado: 'error', error: e?.message || 'No se ha podido' }); }
      }
      return out;
    },
    async revisar084() {
      if (!api._v084) {
        const pr = (async () => {
          if ((await api.revisar083()) !== true) return false;
          try { await b.select('revisar_apartados', { limit: 1, cols: 'etiqueta' }); return true; }
          catch (e) {
            const m = `${e?.message || ''} ${e?.codigo || e?.code || ''}`;
            if (/etiqueta|schema cache|does not exist|no existe|column|could not find|PGRST20[0-9]|42703/i.test(m)) return false;
            return null;
          }
        })();
        api._v084 = pr;
        pr.then((x) => { if (x == null && api._v084 === pr) api._v084 = null; });
      }
      return api._v084;
    },
    // (v0.197) los avisos de patrón de cada atleta: energía baja varias semanas, la misma molestia que vuelve y sesiones
    // de semanas ya pasadas que se quedaron sin hacer. { atleta_id: [{ clave, nivel, texto }] }
    async patronesRevisar(ids, hoy = fechaMadrid()) {
      const { patronesAtleta } = await logicaRevisar();
      const xs = unicos(ids || []);
      if (!xs.length) return {};
      const desde = sumarDias(lunesDe(hoy), -28), esteLunes = lunesDe(hoy);
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [cks, mols, bloques] = await Promise.all([
        sel('checkins', { in: { atleta_id: xs }, gte: { semana_inicio: desde }, cols: 'atleta_id,semana_inicio,energia,recuperacion' }),
        sel('molestias', { in: { atleta_id: xs }, gte: { semana_inicio: desde }, cols: 'atleta_id,semana_inicio,zona,intensidad' }),
        sel('bloques', { in: { atleta_id: xs }, eq: { es_plantilla: false }, cols: 'id,atleta_id' }),
      ]);
      const semanas = bloques.length ? (await sel('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, gte: { fecha_inicio: sumarDias(esteLunes, -21) }, cols: 'id,bloque_id,fecha_inicio,programacion' }))
        .filter((w) => w.programacion === 'programada' && w.fecha_inicio && lunesDe(w.fecha_inicio) < esteLunes) : [];
      const pend = semanas.length ? await sel('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, eq: { completada: false }, cols: 'id,semana_id,nombre,tipo' }) : [];
      const W = porId(semanas), BA = Object.fromEntries(bloques.map((x) => [x.id, x.atleta_id]));
      const C = agrupar(cks, 'atleta_id'), M = agrupar(mols, 'atleta_id');
      const S = {};
      for (const x of pend) { const w = W[x.semana_id]; const a = w && BA[w.bloque_id]; if (a) (S[a] ||= []).push({ nombre: x.nombre || 'Sesión', lunes: lunesDe(w.fecha_inicio) }); }
      return Object.fromEntries(xs.map((id) => [id, patronesAtleta({ checkins: C[id] || [], molestias: M[id] || [], saltadas: S[id] || [] })]));
    },
    // (v0.197) en su próxima sesión con ese ejercicio (sin hacer, de esta semana en adelante), sube o baja la carga.
    // Devuelve { sesion, semana, antes, despues } o null si no hay ninguna por delante
    async ajustarProxima(atletaId, ejercicioId, deltaKg, hoy = fechaMadrid()) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      if (!bloques.length) return null;
      const semanas = (await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,numero,fecha_inicio,programacion' }))
        .filter((w) => !w.fecha_inicio || lunesDe(w.fecha_inicio) >= lunesDe(hoy));
      if (!semanas.length) return null;
      const sesiones = await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, eq: { completada: false }, cols: 'id,semana_id,nombre,orden' });
      if (!sesiones.length) return null;
      const pautas = await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, eq: { ejercicio_id: ejercicioId } });
      if (!pautas.length) return null;
      const W = porId(semanas), SE = porId(sesiones);
      const clave = (p) => { const se = SE[p.sesion_id], w = W[se?.semana_id]; return [w?.fecha_inicio || '9999', w?.numero ?? 999, se?.orden ?? 999, p.orden ?? 999]; };
      const p = [...pautas].sort((a, z) => { const x = clave(a), y = clave(z); for (let i = 0; i < 4; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return 0; })[0];
      const redondear = (v) => Math.max(0, Math.round(v * 4) / 4);
      let antes, despues;
      if (Array.isArray(p.series_detalle) && p.series_detalle.some((x) => Number(x.kg) > 0)) {
        antes = Math.max(...p.series_detalle.map((x) => Number(x.kg) || 0));
        await api.guardarDetalle(p.id, p.series_detalle.map((x) => (Number(x.kg) > 0 ? { ...x, kg: redondear(Number(x.kg) + deltaKg) } : x)));
        despues = redondear(antes + deltaKg);
      } else {
        let base = Number(p.carga_sugerida_kg) || null;
        if (base == null) {
          const ult = (await api.ultimasPorEjercicio(atletaId, [ejercicioId], null).catch(() => ({})))[ejercicioId];
          base = ult ? Math.max(0, ...ult.series.map((x) => Number(x.kg) || 0)) || null : null;
        }
        if (base == null) throw new Error('No sé con qué carga empezar: ponla a mano en su programa.');
        antes = base;
        despues = redondear(base + deltaKg);
        await b.update('sesion_ejercicios', { carga_sugerida_kg: despues }, { eq: { id: p.id } });
      }
      const se = SE[p.sesion_id];
      return { sesion: se?.nombre || 'Sesión', semana: W[se?.semana_id]?.numero ?? null, antes, despues };
    },

    // (v0.196) una nota para la revisión semanal de esta semana (se suma a la que haya)
    async notaParaRevision(atletaId, texto, hoy = fechaMadrid()) {
      const { notaConMas } = await logicaRevisar();
      const lunes = lunesDe(hoy);
      const [fila] = await b.select('revisiones_semanales', { eq: { atleta_id: atletaId, lunes } }).catch(() => []);
      return api.marcarRevision(atletaId, lunes, { nota: notaConMas(fila?.nota, texto) });
    },
    // (v0.196) tus tiempos en «Revisar», de todo (30 días): de que llega a que lo das por revisado (o lo contestas)
    // { sesiones, checkins, videos, mensajes, todo: { mediana, p90, n }, semana }
    async tiemposRevisar({ ahora = Date.now() } = {}) {
      const { tiemposDe } = await logicaRevisar();
      const desde = new Date(ahora - 30 * 864e5).toISOString();
      const lunes = new Date(`${lunesDe(hoyISO(new Date(ahora)))}T00:00:00`).toISOString();
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [ses, cks, arcs, msgs] = await Promise.all([
        sel('sesiones', { gte: { revisada_en: desde }, cols: 'id,fecha_realizada,revisada_en' }),
        sel('checkins', { gte: { revisado_en: desde }, cols: 'id,creado_en,revisado_en' }),
        sel('archivos', { gte: { revisado_en: desde }, eq: { tipo: 'video_tecnica' }, cols: 'id,creado_en,revisado_en' }),
        sel('comentarios', { eq: { autor: 'atleta' }, gte: { leido_en: desde }, cols: 'id,creado_en,leido_en' }),
      ]);
      const P = {
        sesiones: ses.filter((x) => x.fecha_realizada).map((x) => ({ llega: x.fecha_realizada, hecho: x.revisada_en })),
        checkins: cks.filter((x) => x.creado_en).map((x) => ({ llega: x.creado_en, hecho: x.revisado_en })),
        videos: arcs.map((x) => ({ llega: x.creado_en, hecho: x.revisado_en })),
        mensajes: msgs.map((x) => ({ llega: x.creado_en, hecho: x.leido_en })),
      };
      const out = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, tiemposDe(v)]));
      out.todo = tiemposDe(Object.values(P).flat());
      out.semana = [...ses.map((x) => x.revisada_en), ...cks.map((x) => x.revisado_en), ...arcs.map((x) => x.revisado_en)].filter((x) => x && x >= lunes).length;
      return out;
    },
    // (v0.196) la foto de progreso anterior a esta, del mismo atleta (o null)
    async fotoAnterior(foto) {
      if (!foto?.atleta_id) return null;
      const filas = await b.select('archivos', { eq: { atleta_id: foto.atleta_id, tipo: 'foto_progreso' }, order: [['creado_en', 'desc']], limit: 12 }).catch(() => []);
      return filas.find((x) => x.id !== foto.id && x.creado_en < foto.creado_en) || null;
    },
    // (v0.195) Revisar: lo que has dado por revisado hoy (para devolverlo a pendiente si fue sin querer).
    // [{ tipo, id, atleta, titulo, revisado_en }], lo último primero
    async revisadosHoy(hoy = hoyISO(), dias = 1) {
      const desde = new Date(`${sumarDias(hoy, 1 - Math.max(1, dias))}T00:00:00`).toISOString();
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [ses, cks, arcs, tars, atletas] = await Promise.all([
        sel('sesiones', { gte: { revisada_en: desde }, cols: 'id,semana_id,nombre,fecha_realizada,revisada_en' }),
        sel('checkins', { gte: { revisado_en: desde }, cols: 'id,atleta_id,semana_inicio,revisado_en' }),
        sel('archivos', { gte: { revisado_en: desde }, cols: 'id,atleta_id,tipo,ejercicio_id,fecha,revisado_en' }).then((xs) => xs.filter((a) => a.tipo === 'video_tecnica' || a.tipo === 'foto_progreso')),
        sel('tareas', { gte: { revisada_en: desde }, cols: 'id,atleta_id,titulo,revisada_en' }),
        api.atletas().catch(() => []),
      ]);
      const A = porId(atletas);
      const W = ses.length ? porId(await sel('semanas', { in: { id: unicos(ses.map((x) => x.semana_id)) }, cols: 'id,bloque_id' })) : {};
      const BL = Object.keys(W).length ? porId(await sel('bloques', { in: { id: unicos(Object.values(W).map((w) => w.bloque_id)) }, cols: 'id,atleta_id' })) : {};
      const EJ = arcs.some((a) => a.ejercicio_id) ? porId(await sel('ejercicios', { in: { id: unicos(arcs.map((a) => a.ejercicio_id).filter(Boolean)) }, cols: 'id,nombre' })) : {};
      const out = [
        ...ses.map((x) => ({ tipo: 'sesion', id: x.id, atleta: A[BL[W[x.semana_id]?.bloque_id]?.atleta_id] || null, titulo: x.nombre || 'Sesión', revisado_en: x.revisada_en })),
        ...cks.map((x) => ({ tipo: 'checkin', id: x.id, atleta: A[x.atleta_id] || null, titulo: 'Check-in', revisado_en: x.revisado_en })),
        ...arcs.map((x) => ({ tipo: 'archivo', id: x.id, atleta: A[x.atleta_id] || null, titulo: x.tipo === 'foto_progreso' ? 'Foto de progreso' : EJ[x.ejercicio_id]?.nombre ? `Vídeo: ${EJ[x.ejercicio_id].nombre}` : 'Vídeo de técnica', revisado_en: x.revisado_en })),
        ...tars.map((x) => ({ tipo: 'tarea', id: x.id, atleta: A[x.atleta_id] || null, titulo: x.titulo ? `Tarea: ${x.titulo}` : 'Tarea', revisado_en: x.revisado_en || x.revisada_en })),
      ].filter((x) => x.atleta);
      // (v0.197) si ha leído lo último que le contestaste ahí (sesión, check-in o vídeo): true, false o null si no contestaste
      const col = { sesion: 'sesion_id', checkin: 'checkin_id', archivo: 'archivo_id' };
      const resp = await Promise.all(Object.entries(col).map(([t, c]) => {
        const ids = out.filter((x) => x.tipo === t).map((x) => x.id);
        return ids.length ? sel('comentarios', { in: { [c]: ids }, eq: { autor: 'coach' }, order: [['creado_en', 'desc']], cols: `${c},leido_en,eliminado_en` }) : [];
      }));
      const leido = {};
      Object.keys(col).forEach((t, i) => { for (const r of resp[i]) { const k = `${t}:${r[col[t]]}`; if (!(k in leido) && !r.eliminado_en) leido[k] = !!r.leido_en; } });
      for (const x of out) x.leido = leido[`${x.tipo}:${x.id}`] ?? null;
      return out.sort((a, z) => String(z.revisado_en || '').localeCompare(String(a.revisado_en || '')));
    },
    async marcarRevision(atletaId, lunes, cambios) {
      if ((await api.revision040()) === false) throw new Error('Para guardar la revisión semanal falta ejecutar la migración 040 en Supabase (supabase/migraciones/040_revision_semanal.sql).');
      const fila = { atleta_id: atletaId, lunes };
      if ('hecha' in cambios) fila.hecha = !!cambios.hecha;
      // (v0.192, 082) «a medias»: esperando su respuesta o falta programarle (null: nada)
      if ('estado' in cambios) {
        if (cambios.estado != null && !['esperando', 'programar'].includes(cambios.estado)) throw new Error('Ese estado no vale');
        if ((await api.revision082()) !== true) throw new Error('Para dejar una revisión «a medias» falta ejecutar la migración 082 en Supabase (supabase/migraciones/082_revision_a_medias.sql).');
        fila.estado = cambios.estado || null;
      }
      if ('nota' in cambios) {
        const nota = String(cambios.nota ?? '').trim();
        if ([...nota].length > 500) throw new Error('La nota, como mucho 500 caracteres');
        fila.nota = nota || null;
      }
      return (await b.upsert('revisiones_semanales', [fila], 'atleta_id,lunes'))[0];
    },
    async umbralesVelocidad(ejercicioIds = []) {
      const ids = unicos((ejercicioIds || []).filter(Boolean)).slice(0, 200);
      if (!ids.length || !(await api.video039())) return {};
      const filas = (await b.rpc('umbrales_velocidad_de', { p_ejercicios: ids }).catch(() => [])) || [];
      return Object.fromEntries(filas.filter((x) => umbralValido(Number(x.vmin))).map((x) => [x.ejercicio_id, Number(x.vmin)]));
    },
    // El coach la cambia (null: vuelve a la de serie)
    async guardarUmbralVelocidad(ejercicioId, vmin) {
      await api.exigir039();
      if (!ejercicioId) throw new Error('Falta el ejercicio');
      if (vmin == null) { await b.delete('umbrales_velocidad', { eq: { ejercicio_id: ejercicioId } }).catch(falta039); return null; }
      const v = Number(vmin);
      if (!umbralValido(v)) throw new Error('La velocidad mínima va de 0,05 a 1 m/s (con 3 decimales como mucho)');
      const [f] = await b.upsert('umbrales_velocidad', [{ ejercicio_id: ejercicioId, vmin: v }], 'ejercicio_id').catch(falta039);
      return f ? Number(f.vmin) : v;
    },
    // Lo que hace falta para el perfil de un ejercicio: la velocidad mínima propia (si la hay) y sus series (para comparar
    // con el 1RM por repeticiones y RPE)
    async datosPerfilVelocidad(atletaId, ejercicioId) {
      const [umbrales, hist] = await Promise.all([
        api.umbralesVelocidad([ejercicioId]).catch(() => ({})),
        api.historialEjercicio(atletaId, ejercicioId).catch(() => ({ series: [] })),
      ]);
      return { umbrales, series: hist.series || [], con039: (await api.video039().catch(() => null)) !== false };
    },

    // 17. El informe del mes (en el móvil, con lo que ya hay) y mandárselo al atleta: un mensaje del chat que la app enseña
    // como una tarjeta («Tu informe de técnica de octubre de 2026», con «Ver el informe»); avisa una vez, sin el texto
    async informeTecnica(atletaId, mes) {
      if (!mesValido(mes)) throw new Error('Ese mes no vale');
      const videos = (await api.diario(atletaId)).filter((a) => a.tipo === 'video_tecnica');
      const ejIds = unicos(videos.map((v) => v.ejercicio?.id).filter(Boolean));
      const [recordatorios, umbrales] = await Promise.all([api.recordatoriosActivos(atletaId).catch(() => []), api.umbralesVelocidad(ejIds).catch(() => ({}))]);
      return { informe: informeMes(videos, { mes, recordatorios, umbrales }), videos };
    },
    async informeEnviado(atletaId, mes) {
      const t = textoTarjetaInforme(mes);
      if (!t) return false;
      const filas = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach', texto: t }, cols: 'id,texto,autor,atleta_id,sesion_id,checkin_id,archivo_id,adjunto,eliminado_en' }).catch(() => []);
      return filas.some((c) => leerTarjetaInforme(c) === mes);
    },
    async enviarInformeTecnica(atletaId, mes) {
      const t = textoTarjetaInforme(mes);
      if (!t) throw new Error('Ese mes no vale');
      if (await api.informeEnviado(atletaId, mes)) throw new Error(`Ya le has mandado el informe de ${textoMes(mes)}: lo tiene en el chat`);
      return api.comentar({ atletaId, texto: t, autor: 'coach' });
    },

    // 18. Los tiempos de la cola (el coach): de lo que llega a lo primero entre «Revisado» (o una respuesta) y la
    // corrección. Los de los últimos 30 días, los de esta semana y el que más espera.
    async estadisticasRevision({ ahora = Date.now() } = {}) {
      const desde = new Date(ahora - 120 * 864e5).toISOString();
      const atletas = porId(await api.atletas().catch(() => []));
      const [recientes, pendientes] = await Promise.all([
        b.select('archivos', { eq: { tipo: 'video_tecnica' }, gte: { creado_en: desde }, cols: 'id,atleta_id,creado_en,revisado_en' }).catch(() => []),
        b.select('archivos', { eq: { tipo: 'video_tecnica' }, nulo: ['revisado_en'], cols: 'id,atleta_id,creado_en,revisado_en' }).catch(() => []),
      ]);
      const vids = Object.values(porId([...recientes, ...pendientes])).filter((v) => atletas[v.atleta_id]);
      const revs = (await api.video035().catch(() => false)) && vids.length
        ? porCampo((await Promise.all(Array.from({ length: Math.ceil(vids.length / 200) }, (_, i) => b.select('video_revisiones', { in: { archivo_id: vids.slice(i * 200, i * 200 + 200).map((v) => v.id) }, cols: 'archivo_id,corregido_en' }).catch(() => [])))).flat(), 'archivo_id') : {};
      return estadisticasCola(vids.map((v) => ({ ...v, corregido_en: revs[v.id]?.corregido_en || null })), { ahora });
    },

    // ------------------------------------------------------------ v0.48: lo que le dijo el coach de cada ejercicio
    // De vídeos de técnica de ese ejercicio y de los comentarios del coach en sesiones anteriores que lo nombran
    // (en una sesión en que lo hizo). { ejercicio_id: { lista: [{ texto, fecha, donde, archivoId|sesionId }], total } }
    // (v0.210) comentP: los mensajes del coach ya pedidos (comentariosDelCoach), si quien llama los ha pedido antes
    async dichoPorCoach(atletaId, ejercicioIds, excluirSesionId = null, ejerciciosPorId = {}, comentP = null) {
      if (!ejercicioIds?.length) return {};
      const coment = await (comentP || comentariosDelCoach(atletaId));
      const delCoach = coment.filter((c) => !programado(c) && c.texto !== 'Se eliminó este mensaje');
      if (!delCoach.length) return {};
      const arcIds = unicos(delCoach.map((c) => c.archivo_id));
      const sesIds = unicos(delCoach.map((c) => c.sesion_id)).filter((id) => id !== excluirSesionId);
      const [archivos, pautasSes, sesiones] = await Promise.all([
        arcIds.length ? b.select('archivos', { in: { id: arcIds }, cols: 'id,tipo,ejercicio_id,sesion_ejercicio_id,fecha' }) : [],
        sesIds.length ? b.select('sesion_ejercicios', { in: { sesion_id: sesIds }, cols: 'id,sesion_id,ejercicio_id' }) : [],
        sesIds.length ? b.select('sesiones', { in: { id: sesIds }, cols: 'id,nombre,fecha_realizada' }) : [],
      ]);
      // El ejercicio de cada vídeo (el suyo o el de la pauta con que se subió)
      const pautaVid = unicos(archivos.filter((a) => !a.ejercicio_id && a.sesion_ejercicio_id).map((a) => a.sesion_ejercicio_id));
      const pv = pautaVid.length ? porId(await b.select('sesion_ejercicios', { in: { id: pautaVid }, cols: 'id,ejercicio_id' })) : {};
      const A = porId(archivos), S = porId(sesiones), P = agrupar(pautasSes, 'sesion_id');
      // Faltan nombres (solo se pasan los de la sesión): se piden
      const sinNombre = ejercicioIds.filter((id) => !ejerciciosPorId[id]);
      const nombres = { ...ejerciciosPorId, ...(sinNombre.length ? porId(await b.select('ejercicios', { in: { id: sinNombre }, cols: 'id,nombre' })) : {}) };
      const out = {};
      const poner = (ej, x) => { if (!ejercicioIds.includes(ej)) return; (out[ej] ||= { lista: [], total: 0 }).lista.push(x); };
      for (const c of delCoach) {
        if (c.archivo_id) {
          const a = A[c.archivo_id];
          if (!a || a.tipo !== 'video_tecnica') continue;
          const ej = a.ejercicio_id || pv[a.sesion_ejercicio_id]?.ejercicio_id;
          if (ej) poner(ej, { texto: c.texto, fecha: fechaDe(c.creado_en), donde: `En tu vídeo del ${a.fecha ? a.fecha.slice(8, 10).replace(/^0/, '') + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(a.fecha.slice(5, 7)) - 1] : ''}`.trim(), archivoId: a.id });
        } else if (c.sesion_id && S[c.sesion_id]) {
          // Que lo nombre: el nombre entero o, si en esa sesión es el único que empieza así, su primera palabra
          const texto = normalTexto(c.texto);
          const enSesion = unicos((P[c.sesion_id] || []).map((p) => p.ejercicio_id));
          for (const ej of enSesion) {
            const nombre = nombres[ej]?.nombre;
            if (!nombre) continue;
            const pal = palabrasMovimiento(nombre);
            const otros = enSesion.filter((x) => x !== ej).map((x) => palabrasMovimiento(nombres[x]?.nombre || ''));
            const corto = pal[0] && pal[0].length >= 5 && !otros.some((o) => o[0] === pal[0]) ? pal[0] : pal.slice(0, 2).join(' ');
            const n = normalTexto(nombre).replace(/\s*\(.*?\)\s*/g, ' ').trim();
            if (texto.includes(n) || (corto && new RegExp(`(^|[^a-z0-9])${corto}`).test(texto))) {
              poner(ej, { texto: c.texto, fecha: S[c.sesion_id].fecha_realizada || fechaDe(c.creado_en), donde: `En ${S[c.sesion_id].nombre}`, sesionId: c.sesion_id });
            }
          }
        }
      }
      for (const x of Object.values(out)) { x.total = x.lista.length; x.lista = x.lista.slice(0, 3); }
      return out;
    },

    // ------------------------------------------------------------ tareas puntuales (v0.48, migración 030)
    // Las de un atleta, de la más reciente a la más antigua (sin la 030, ninguna)
    async tareas(atletaId) {
      return b.select('tareas', { eq: { atleta_id: atletaId }, order: [['fecha', 'desc'], ['creada_en', 'desc']], limit: 200 }).catch(() => []);
    },
    // El coach pone (o corrige) una tarea
    async ponerTarea(atletaId, datos, id = null) {
      const fila = limpiarTarea(datos);
      if (id) return (await b.update('tareas', fila, { eq: { id } }).catch(falta030))[0];
      return (await b.insert('tareas', [{ atleta_id: atletaId, ...fila }]).catch(falta030))[0];
    },
    async borrarTarea(id) { return b.delete('tareas', { eq: { id } }); },
    // El atleta la marca hecha (con su respuesta, y la foto o el vídeo con que la hizo), o lo deshace
    async completarTarea(id, { hecha = true, respuesta = null, archivoId = null } = {}) {
      return b.rpc('tarea_completar', { p_tarea: id, p_hecha: !!hecha, p_respuesta: hecha ? limpiarRespuesta(respuesta) : null, p_archivo: hecha ? archivoId : null }).catch(falta030);
    },
    async plantillasTareas() {
      return b.select('tareas_plantillas', { order: [['orden', 'asc'], ['creada_en', 'asc']] }).catch(() => []);
    },
    async guardarPlantillaTarea(datos) {
      const { fecha, ...fila } = limpiarTarea({ ...datos, fecha: hoyISO() });
      return (await b.insert('tareas_plantillas', [fila]).catch(falta030))[0];
    },
    async borrarPlantillaTarea(id) { return b.delete('tareas_plantillas', { eq: { id } }); },

    // ------------------------------------------------------------ comparar dos check-ins (v0.48)
    async compararCheckins(atletaId, idA, idB) {
      const [checkins, pesos, medidas, molestias, preguntas, fotos] = await Promise.all([
        b.select('checkins', { in: { id: [idA, idB] } }),
        b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }).catch(() => []),
        b.select('medidas', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }).catch(() => []),
        b.select('molestias', { eq: { atleta_id: atletaId } }).catch(() => []),
        api.preguntasCheckin(atletaId, { archivadas: true }).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'foto_progreso' }, order: [['fecha', 'asc']] }).catch(() => []),
      ]);
      const a = checkins.find((c) => c.id === idA), c2 = checkins.find((c) => c.id === idB);
      if (!a || !c2) throw new Error('No se encuentran esos check-ins');
      return compararCheckins(a, c2, { pesos, medidas, molestias, preguntas: porId(preguntas), fotos });
    },

    // ------------------------------------------------------------ tu bloque entero (v0.48)
    // El bloque actual con todas sus semanas: las publicadas con sus sesiones y las que no, solo «por publicar»
    async tuBloque(atletaId, { bloqueId = null } = {}) {
      const p = await api.programa(atletaId, { bloqueId });
      if (!p.bloque) return null;
      const todas = await b.rpc('bloque_semanas', { p_bloque: p.bloque.id }).catch(() => null);
      const sesIds = Object.values(p.sesiones).flat().map((x) => x.id);
      const pautas = sesIds.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesIds }, cols: 'id,sesion_id,ejercicio_id,prioridad,carga_sugerida_kg,series_detalle,series' }) : [];
      const principales = pautas.filter((x) => x.prioridad === 'alta');
      const [series, ejercicios] = await Promise.all([
        principales.length ? b.select('series', { in: { sesion_ejercicio_id: principales.map((x) => x.id) }, cols: 'sesion_ejercicio_id,kg,reps,sustituto_id' }) : [],
        principales.length ? b.select('ejercicios', { in: { id: unicos(principales.map((x) => x.ejercicio_id)) }, cols: 'id,nombre' }).then(porId) : {},
      ]);
      return vistaBloque({ bloque: p.bloque, todas: Array.isArray(todas) ? todas : null, semanas: p.semanas, sesiones: p.sesiones, pautas: principales, series, ejercicios });
    },

    // ------------------------------------------------------------ tu mes (v0.48)
    // Lo que se necesita para resumir los meses, una sola vez
    async datosMes(atletaId, { salud = true, nutricion: conNut = true, desde = null, hoy = hoyISO() } = {}) {
      const [bloques, diasSemana] = await Promise.all([
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: COLS_BLOQUE }),
        diasSemanaDe(atletaId),
      ]);
      const todas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, eq: { programacion: 'programada' } }) : [];
      const semanas = semanasQueCuentan(todas, bloques);
      const L = Object.fromEntries(semanas.map((w) => [w.id, w.fecha_inicio ? lunesDe(w.fecha_inicio) : null]));
      const [sesiones, series, habitos, planes, registros] = await Promise.all([
        semanas.length ? b.select('sesiones', { in: { semana_id: semanas.map((x) => x.id) } }) : [],
        api.historial(atletaId),
        salud ? b.select('habitos', { eq: { atleta_id: atletaId } }).catch(() => []) : [],
        salud && conNut ? api.planesNutricion(atletaId).catch(() => []) : [],
        salud && conNut ? b.select('registros_nutricion', { eq: { atleta_id: atletaId }, ...(desde ? { gte: { fecha: desde } } : {}) }).catch(() => []) : [],
      ]);
      const regsHab = habitos.length ? await b.select('registros_habito', { in: { habito_id: habitos.map((h) => h.id) }, ...(desde ? { gte: { fecha: desde } } : {}) }).catch(() => []) : [];
      const RH = agrupar(regsHab, 'habito_id');
      return {
        series, sesiones: sesiones.map((x) => ({ ...x, semana_lunes: L[x.semana_id] })),
        habitos: habitos.map((h) => ({ habito: h, registros: RH[h.id] || [] })),
        nutricion: salud && conNut ? { planes, registros } : null,
        entrenos: new Set(sesiones.filter((x) => x.completada && x.fecha_realizada).map((x) => x.fecha_realizada)),
        // v0.53: con objetivo de días por semana, sus semanas naturales (las previstas, las completas y la racha del mes)
        ...(diasSemana ? { semanasNaturales: semanasObjetivo({ diasSemana, sesiones, semanas, hoy }) } : {}),
      };
    },
    async resumenMes(atletaId, mes = mesAnterior(), { salud = true, nutricion: conNut = true, entrenamiento = true } = {}) {
      const d = await api.datosMes(atletaId, { salud, nutricion: conNut, desde: `${mes}-01` });
      return resumenMes(d, mes, { salud, conNutricion: conNut, conEntrenamiento: entrenamiento });
    },
    // Los últimos meses acabados con algo (para Progreso y la ficha), del más reciente al más antiguo
    async resumenesMensuales(atletaId, { n = 6, salud = true, nutricion: conNut = true, entrenamiento = true } = {}) {
      const ultimo = mesAnterior();
      const d = await api.datosMes(atletaId, { salud, nutricion: conNut, desde: `${sumarMes(ultimo, -(n - 1))}-01` });
      return Array.from({ length: n }, (_, i) => resumenMes(d, sumarMes(ultimo, -i), { salud, conNutricion: conNut, conEntrenamiento: entrenamiento })).filter((r) => !r.vacio);
    },

    // ------------------------------------------------------------ panel de negocio (v0.48, solo el coach)
    async panelNegocio(hoy = hoyISO()) {
      const [atletas, acuerdos, pagos, resumenes] = await Promise.all([
        api.atletas(),
        b.select('cobros_atletas', {}).catch(falta020),
        b.select('pagos', {}).catch(falta020),
        api.resumenes(hoy).catch(() => []),
      ]);
      const activos = new Set(atletas.filter((a) => a.estado === 'activo').map((a) => a.id));
      const constancia = resumenes.filter((r) => activos.has(r.atleta_id) && r.cumplimiento?.sesiones?.total > 0).map((r) => r.cumplimiento.sesiones.pct);
      return panelNegocio({ atletas, acuerdos, pagos, constancia }, hoy);
    },

    // ------------------------------------------------------------ recursos
    async recursos() {
      return b.select('recursos', { order: [['orden', 'asc'], ['creado_en', 'asc']] });
    },

    // ------------------------------------------------------------ Los descansos (migración 060)
    // Sin la 060 todo esto no falla: lo del atleta se queda en su móvil (como antes) y las novedades salen vacías.
    // Las novedades publicadas (el atleta) o todas (el coach), la última primero
    async novedades() {
      const filas = await b.select('novedades', { order: [['creada_en', 'desc']], limit: 60 }).catch(() => []);
      return filas.sort((x, y) => String(y.publicada_en || y.creada_en).localeCompare(String(x.publicada_en || x.creada_en)));
    },
    // (coach) guardar una novedad: { id?, titulo, texto, fuente, enlace, publicada }
    async guardarNovedad(n) {
      const limpio = (v, max) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t ? [...t].slice(0, max).join('') : null; };
      const fila = { titulo: limpio(n.titulo, 90), texto: limpio(n.texto, 500), fuente: limpio(n.fuente, 200), enlace: limpio(n.enlace, 300)?.replace(/^https:\/\//i, 'https://') ?? null, publicada: !!n.publicada };
      if (!fila.titulo || !fila.texto) throw new Error('La novedad necesita un título y un texto');
      // (como la base, 060: https, un dominio y, si acaso, ruta, ?consulta o #ancla; sin espacios)
      if (fila.enlace && !ENLACE_NOVEDAD.test(fila.enlace)) throw new Error('El enlace tiene que empezar por https:// y no llevar espacios');
      // (tanda 4, migración 061) un apunte suelto del coach (tipo 'apunte'), quizá de un ejercicio; sin la 061 la base no
      // tiene esas columnas: la novedad se guarda como siempre y el apunte suelto pide la migración
      const suelto = n.tipo === 'apunte', pregunta = n.tipo === 'pregunta';
      // (apuntes, tanda A, 064) una pregunta del coach: opciones, la buena y el porqué de cada mala (vacío si no lo escribe)
      const extra = pregunta ? { opciones: n.opciones, correcta: n.correcta, explicaciones: (n.explicaciones || []).some((x) => String(x || '').trim()) ? n.explicaciones.map((x) => String(x || '').trim()) : null }
        : n.tipo ? { opciones: null, correcta: null, explicaciones: null } : {};
      // (apuntes, tanda D, 065) su audio-píldora: { ruta, segundos } (o null para quitarla); sin decir nada, no se toca
      const audio = n.audio !== undefined ? { audio_ruta: n.audio?.ruta || null, audio_segundos: n.audio?.ruta ? Math.max(1, Math.min(300, Math.round(n.audio.segundos || 1))) : null } : {};
      const con061Base = n.tipo ? { ...fila, tipo: pregunta ? 'pregunta' : suelto ? 'apunte' : 'novedad', ejercicio_id: suelto || pregunta ? n.ejercicio_id || null : null, ...extra } : fila;
      const con061Audio = Object.keys(audio).length ? { ...con061Base, ...audio } : con061Base;
      const guardarBase = (f) => (n.id ? b.update('novedades', f, { eq: { id: n.id } }) : b.insert('novedades', [f]));
      const guardar = (f) => guardarBase(f).catch((e) => {
        // (sin la 065: el audio lo pide; lo demás se guarda sin él)
        if (!('audio_ruta' in f) || !/audio_ruta|audio_segundos/.test(`${e?.message || ''}`)) throw e;
        if (f.audio_ruta) throw new Error('Para el audio falta ejecutar en Supabase la migración 065 (supabase/migraciones/065_apuntes_social.sql).');
        const { audio_ruta, audio_segundos, ...resto } = f;
        return guardarBase(resto);
      });
      const con061 = con061Audio;
      const falta = (e) => /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42703/i.test(`${e?.message || ''} ${e?.code || ''}`);
      const sin064 = (f) => { const { opciones, correcta, explicaciones, ...resto } = f; return resto; };
      const [r] = await guardar(con061).catch((e) => {
        const m = `${e?.message || ''} ${e?.code || ''}`;
        if (con061 === fila || !falta(e)) return falta060(e);
        // (sin la 064: la pregunta la pide; lo demás se guarda sin sus columnas)
        if (/opciones|correcta|explicaciones/.test(m)) {
          if (pregunta) throw new Error('Para las preguntas falta ejecutar en Supabase la migración 064 (supabase/migraciones/064_apuntes_repaso.sql).');
          return guardar(sin064(con061)).catch((e2) => {
            if (!falta(e2) || !/tipo|ejercicio_id/.test(`${e2?.message || ''}`)) return falta060(e2);
            if (suelto) throw new Error('Para los apuntes sueltos falta ejecutar en Supabase la migración 061 (supabase/migraciones/061_descansos_2.sql).');
            return guardar(fila).catch(falta060);
          });
        }
        if (/tipo|ejercicio_id/.test(m)) {
          if (pregunta) throw new Error('Para las preguntas falta ejecutar en Supabase la migración 064 (supabase/migraciones/064_apuntes_repaso.sql).');
          if (suelto) throw new Error('Para los apuntes sueltos falta ejecutar en Supabase la migración 061 (supabase/migraciones/061_descansos_2.sql).');
          return guardar(fila).catch(falta060);
        }
        return falta060(e);
      });
      return r;
    },
    async borrarNovedad(id) { await b.delete('novedades', { eq: { id } }).catch(falta060); },
    // (apuntes, tanda D, 065) la audio-píldora del coach: se sube al bucket privado «apuntes» y se oye con un enlace firmado
    async subirAudioApunte(archivo, tipo = 'audio/webm') {
      const ext = /wav/.test(tipo) ? 'wav' : /ogg/.test(tipo) ? 'ogg' : /mp4|m4a/.test(tipo) ? 'm4a' : /mpeg|mp3/.test(tipo) ? 'mp3' : /aac/.test(tipo) ? 'aac' : 'webm';
      const ruta = `audio/${crypto.randomUUID()}.${ext}`;
      await b.storage.subir(ruta, archivo, tipo.split(';')[0], { bucket: 'apuntes' }).catch((e) => {
        if (/bucket|not found|no existe/i.test(`${e?.message || ''}`)) throw new Error('Para el audio falta ejecutar en Supabase la migración 065 (supabase/migraciones/065_apuntes_social.sql).');
        throw e;
      });
      return ruta;
    },
    async urlAudioApunte(ruta) { return ruta ? b.storage.url(ruta, 3600, 'apuntes') : null; },
    // (apuntes, tanda D, 065) los puntos de la semana (se queda el mayor), la liga de la comunidad y los duelos
    async sumarApuntesSemana(semana, puntos, apuntes) {
      if (api._sin065 || !uid()) return false;
      try { await b.rpc('apuntes_semana_sumar', { p_semana: semana, p_puntos: Math.max(0, Math.min(20000, Math.round(puntos))), p_apuntes: Math.max(0, Math.min(2000, Math.round(apuntes))) }); return true; }
      catch (e) { if (/apuntes_semana_sumar|schema cache|does not exist|no existe|PGRST202/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin065 = true; return false; }
    },
    async ligaApuntes() { if (api._sin065) return null; try { return (await b.rpc('apuntes_liga', {})) || null; } catch { return null; } },
    async duelosApuntes() { if (api._sin065) return []; try { return (await b.rpc('apuntes_duelos_mios', {})) || []; } catch { return []; } },
    async retarDueloApuntes(para, semilla) { return b.rpc('apuntes_duelo_retar', { p_para: para, p_semilla: semilla }); },
    async contestarDueloApuntes(id, aciertos) { return b.rpc('apuntes_duelo_contestar', { p_id: id, p_aciertos: aciertos }); },
    // (coach) cómo va el equipo en apuntes: por apunte (cuántos, caja media, cuántos lo dominan) y por semana; solo cuentas
    async dominioEquipoApuntes() { try { return (await b.rpc('apuntes_dominio_equipo', {})) || []; } catch { return null; } },
    async participacionApuntes() { try { return (await b.rpc('apuntes_participacion', {})) || []; } catch { return null; } },
    // (atleta) suma lo jugado en La travesía: { metros, estrellas, etapas, mejor }. true si se subió; false si no se pudo
    // (sin red o sin la 060: se queda en el móvil y se reintenta)
    // Con x.id (uuid), un envío repetido no se suma dos veces
    async sumarTravesia(x) {
      if (!(x?.metros > 0) || api._sin060 || !uid()) return false;
      try {
        await b.rpc('sumar_travesia', { p_metros: Math.round(x.metros), p_estrellas: Math.round(x.estrellas || 0), p_etapas: Math.max(1, Math.round(x.etapas || 1)), p_mejor: x.mejor != null ? Math.round(x.mejor) : null, p_envio: ID_ENVIO.test(String(x.id || '')) ? x.id : null });
        return true;
      } catch (e) {
        if (/sumar_travesia|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin060 = true;
        return false;
      }
    },
    // (061) La manada en la travesía: { semana, filas: [{ nombre, metros, estrellas, mejor, yo, hoy }], equipo: { mes, metros,
    // miembros } }, o null (fuera de la comunidad, sin red o sin la 061)
    async travesiaManada() {
      if (api._sin061 || !uid()) return null;
      try { return (await b.rpc('travesia_manada', {})) || null; } catch (e) {
        if (/travesia_manada|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin061 = true;
        return null;
      }
    },
    // (062) El rango, las misiones y los logros: sube lo del móvil y devuelve cómo queda junto con lo de la base (o null:
    // sin red, sin ficha o sin la 062; entonces todo sigue en el móvil)
    async guardarPerfilTravesia(m) {
      if (api._sin062 || !uid() || !m) return null;
      try {
        const datos = { p_rango: m.rango, p_hechas: m.hechas, p_activas: m.activas, p_logros: m.logros, p_potenciadores: m.potenciadores || [] };
        // (063) con las rutas elegidas y las doradas; si la base aún no tiene la 063, sin ellas
        if (!api._sin063) {
          try { return (await b.rpc('guardar_travesia_perfil', { ...datos, p_rutas: m.rutas || [], p_doradas: m.doradas || 0 })) || null; } catch (e) {
            if (!/guardar_travesia_perfil|schema cache|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw e;
            api._sin063 = true;
          }
        }
        return (await b.rpc('guardar_travesia_perfil', datos)) || null;
      } catch (e) {
        if (/guardar_travesia_perfil|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin062 = true;
        return null;
      }
    },
    // (062) La etapa del día: apunta un intento ({ dia, metros, estrellas, intentos }) y la clasificación de hoy ({ dia,
    // filas: [{ nombre, metros, yo }] }, o null fuera de la comunidad)
    // (063) con el rastro de ese intento (para el fantasma de los compañeros); si la base aún no tiene la 063, sin él
    // (v0.208) Sin conexión, el resultado no se pierde: se guarda en el móvil (el mejor del día) y se manda al volver la red
    // (enviarEtapaPendiente: al volver la conexión y la próxima vez que se abra la app). Solo vale el mismo día de Madrid:
    // la base lo cuenta como intento de hoy, y mañana ya no sería de hoy.
    async etapaDelDia(metros, estrellas = 0, rastro = null) {
      try { return await api.etapaDelDiaYa(metros, estrellas, rastro); } catch (e) {
        if (!esTemporal(e) && !(typeof navigator !== 'undefined' && navigator.onLine === false)) throw e;
        guardarEtapaPendiente({ metros, estrellas, rastro });
        return null;
      }
    },
    async enviarEtapaPendiente() {
      const id = uid();
      const p = leerEtapaPendiente(id);
      if (!p) return false;
      if (p.dia !== fechaMadrid()) { borrarEtapaPendiente(id); return false; }
      try { await api.etapaDelDiaYa(p.metros, p.estrellas, p.rastro, { lanzar: true }); borrarEtapaPendiente(id); return true; } catch { return false; }
    },
    async etapaDelDiaYa(metros, estrellas = 0, rastro = null, { lanzar = true } = {}) {
      if (api._sin062 || !uid()) return null;
      const datos = { p_metros: Math.round(metros), p_estrellas: Math.round(estrellas) };
      if (Array.isArray(rastro) && rastro.length && !api._sin063) {
        try { return (await b.rpc('sumar_etapa_del_dia', { ...datos, p_rastro: rastro })) || null; } catch (e) {
          if (lanzar && (esTemporal(e) || (typeof navigator !== 'undefined' && navigator.onLine === false))) throw e;
          if (!/sumar_etapa_del_dia|schema cache|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) return null;
          api._sin063 = true;
        }
      }
      try { return (await b.rpc('sumar_etapa_del_dia', datos)) || null; } catch (e) {
        if (/sumar_etapa_del_dia|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin062 = true;
        // (v0.208) sin conexión, a quien lo pidió (etapaDelDia lo guarda para luego); lo demás, como antes
        if (lanzar && (esTemporal(e) || (typeof navigator !== 'undefined' && navigator.onLine === false))) throw e;
        return null;
      }
    },
    async clasifEtapaDelDia() {
      if (api._sin062 || !uid()) return null;
      try { return (await b.rpc('travesia_dia_clasif', {})) || null; } catch (e) {
        if (/travesia_dia_clasif|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin062 = true;
        return null;
      }
    },
    // (062) Aullar a un compañero de la clasificación (su «perfil», el de la comunidad); y los aullidos que me han llegado
    async aullar(perfil) {
      if (!perfil) throw new Error('¿A quién?');
      try { await b.rpc('travesia_aullar', { p_perfil: perfil }); return true; } catch (e) {
        const m = `${e?.message || ''} ${e?.code || ''}`;
        if (/travesia_aullar|schema cache|could not find|PGRST20[0-9]|42883/i.test(m)) throw new Error('Para aullar falta ejecutar la migración 062 en Supabase (supabase/migraciones/062_travesia_top.sql).');
        throw e;
      }
    },
    // (063) El fantasma de un compañero en la etapa del día ({ nombre, metros, rastro } o null), mi liga de la semana
    // ({ semana, nivel, grupo: [{ nombre, metros, yo }] } o { fuera: true }), y el reto del coach con la fiesta del mes
    // ({ semana, reto: { metros, texto, hecho } | null, fiesta: { mes, dia } | null }). Sin la 063 o fuera, null.
    async fantasmaDelDia() { return api._rpc063('travesia_dia_fantasma'); },
    async ligaTravesia() { return api._rpc063('travesia_liga'); },
    async equipoTravesia() { return api._rpc063('travesia_equipo'); },
    async _rpc063(nombre) {
      if (api._sin063 || !uid()) return null;
      try { return (await b.rpc(nombre, {})) || null; } catch (e) {
        if (new RegExp(`${nombre}|schema cache|does not exist|could not find|PGRST20[0-9]|42883`, 'i').test(`${e?.message || ''} ${e?.code || ''}`)) api._sin063 = true;
        return null;
      }
    },
    // (coach, 063) El reto de esta semana para el equipo en La travesía (metros 0: se quita)
    async ponerRetoTravesia(metros, texto = '') {
      try { await b.rpc('travesia_poner_reto', { p_metros: Math.round(Number(metros) || 0), p_texto: String(texto || '').slice(0, 80) }); return true; } catch (e) {
        const m = `${e?.message || ''} ${e?.code || ''}`;
        if (/travesia_poner_reto|schema cache|could not find|PGRST20[0-9]|42883/i.test(m)) throw new Error('Para el reto de La travesía falta ejecutar la migración 063 en Supabase (supabase/migraciones/063_travesia_remate.sql).');
        throw e;
      }
    },
    // (068, sonido) Las frases del coach, con su voz: [{ clave, ruta, duracion_ms }] (vacío sin la 068), su audio (una
    // dirección firmada) y, el coach, grabarlas o quitarlas (el audio va a su bucket privado «voces-coach»)
    // (revisión) sin la 068 devuelve null (la Cuenta del coach lo avisa); sin red u otro error, []
    async vocesCoach() {
      if (api._sin068) return null;
      if (!uid()) return [];
      try { return await b.select('voces_coach', { order: [['clave', 'asc']] }); } catch (e) {
        if (/schema cache|does not exist|could not find|PGRST20[0-9]|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`)) { api._sin068 = true; return null; }
        return [];
      }
    },
    async urlVozCoach(ruta) { return b.storage.url(ruta, 3600, 'voces-coach'); },
    async guardarVozCoach(clave, audio, duracionMs = 0) {
      const tipo = String(audio?.type || '').split(';')[0];
      const ext = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/aac': 'aac' }[tipo];
      if (!ext) throw new Error('Este navegador graba en un formato que no se puede guardar');
      const ruta = `voces/${clave}-${(globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`)}.${ext}`;
      try { await b.storage.subir(ruta, audio, tipo, { bucket: 'voces-coach' }); } catch (e) {
        if (/bucket|not found|404/i.test(`${e?.message || ''} ${e?.statusCode || ''}`)) throw new Error('Para grabar tus frases falta ejecutar la migración 068 en Supabase (supabase/migraciones/068_voces_coach.sql).');
        // (071, revisión) con la 068 sola, Storage no deja subir las cuatro frases nuevas (su nombre no está en la política)
        if (/row-level security|violates row-level|403|unauthorized/i.test(`${e?.message || ''} ${e?.statusCode || ''}`) && FRASES_071.includes(clave)) throw new Error(AVISO_071);
        throw e;
      }
      let antes = null;
      try { antes = await b.rpc('voces_coach_guardar', { p_clave: clave, p_ruta: ruta, p_duracion_ms: Math.round(duracionMs) }); } catch (e) {
        // (revisión) si la respuesta se perdió pero la base sí la guardó, el audio nuevo se queda: solo se borra si la frase
        // no apunta a él (si no se puede comprobar, se deja: un audio de más no se oye; uno de menos deja la frase muda)
        const fila = await b.select('voces_coach', { eq: { clave } }).then((r) => r?.[0] || null, () => undefined);
        if (fila !== undefined && fila?.ruta !== ruta) await b.storage.borrar([ruta], 'voces-coach').catch(() => {});
        else if (fila?.ruta === ruta) return ruta;
        if (/voces_coach_guardar|schema cache|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error('Para grabar tus frases falta ejecutar la migración 068 en Supabase (supabase/migraciones/068_voces_coach.sql).');
        // (071) las cuatro frases nuevas, en una base que solo tiene la 068
        if (/voces_coach_valida|23514/i.test(`${e?.message || ''} ${e?.code || ''}`) && FRASES_071.includes(clave)) throw new Error(AVISO_071);
        throw e;
      }
      if (antes) await b.storage.borrar([antes], 'voces-coach').catch(() => {});
      return ruta;
    },
    async quitarVozCoach(clave) {
      const ruta = await b.rpc('voces_coach_quitar', { p_clave: clave });
      if (ruta) await b.storage.borrar([ruta], 'voces-coach').catch(() => {});
      return true;
    },
    async aullidosRecibidos() {
      if (api._sin062 || !uid()) return [];
      try { const r = await b.rpc('travesia_aullidos_recibidos', {}); return Array.isArray(r) ? r : []; } catch (e) {
        if (/travesia_aullidos_recibidos|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin062 = true;
        return [];
      }
    },
    // Lo recorrido por un atleta, por semanas (la última primero)
    async travesiaDe(atletaId) {
      return b.select('travesia_semanas', { eq: { atleta_id: atletaId }, order: [['semana', 'desc']], limit: 520 }).catch(() => []);
    },
    // (atleta) apunta un apunte visto (sabia: true, false o null). true si se subió; 'rechazado' si la base no lo admite
    // (no se reintenta); false si no se pudo (sin red o sin la 060)
    // (apuntes, tanda A, 064) repaso: { caja, proxima } del repaso espaciado; sin la 064 se sube como antes (sin ellos)
    async apuntarApunte(id, sabia = null, repaso = null) {
      if (!id || api._sin060 || !uid()) return false;
      if (!ID_APUNTE.test(String(id))) return 'rechazado';
      const base = { p_apunte: id, p_sabia: typeof sabia === 'boolean' ? sabia : null };
      if (repaso && Number.isInteger(repaso.caja) && /^\d{4}-\d{2}-\d{2}$/.test(repaso.proxima || '') && !api._sin064) {
        // (revisión) una fecha ya pasada se manda como hoy (la base la admitiría igual)
        const hoyM = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
        const proxima = repaso.proxima < hoyM ? hoyM : repaso.proxima;
        try { await b.rpc('apuntar_apunte', { ...base, p_caja: repaso.caja, p_proxima: proxima }); return true; } catch (e) {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/22023|Ese no es un apunte/.test(m) && !/caja|fecha de repaso/.test(m)) return 'rechazado';
          if (/p_caja|p_proxima|PGRST202|42883|could not find|schema cache/i.test(m)) api._sin064 = true;
          else if (/caja|fecha de repaso/.test(m)) { /* (fuera de rango: se sube sin el repaso) */ } else return false;
        }
      }
      try { await b.rpc('apuntar_apunte', base); return true; } catch (e) {
        const m = `${e?.message || ''} ${e?.code || ''}`;
        // (revisión) lo que la base no admite (22023, o una fila que no cumple su regla, 23514) sale de la cola: nunca la atasca
        if (/22023|23514|check constraint|Ese no es un apunte/.test(m)) return 'rechazado';
        if (/apuntar_apunte|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(m)) api._sin060 = true;
        return false;
      }
    },
    // Los apuntes que ha visto un atleta
    // (tanda 4, coach) lo que sus atletas no sabían: [{ apunte, atleta_id, sabia: false }] (para contar; nunca se enseña quién)
    // (061) «Lo que más se falla»: [{ apunte, atletas }], solo cuentas (nunca quién) y de dos atletas en adelante
    async apuntesFallados() {
      if (api._sin061) return [];
      try { const r = await b.rpc('apuntes_fallados', { p_limite: 300 }); return Array.isArray(r) ? r : []; } catch (e) {
        if (/apuntes_fallados|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sin061 = true;
        return [];
      }
    },
    async apuntesVistos(atletaId) {
      return b.select('apuntes_vistos', { eq: { atleta_id: atletaId }, limit: 3000 }).catch(() => []);
    },

    // ------------------------------------------------------------ YouTube (migración 059)
    // ¿Está la 059? true / false / null (no se sabe). Sonda: youtube_canal (cualquiera con sesión la lee, quizá vacía)
    // (v0.148) ¿Está la 060 (los descansos)? Para la versión de la política (como youtube059)
    async descansos060() {
      if (!api._v060) {
        const pr = b.select('novedades', { cols: 'id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v060 = pr;
        pr.then((x) => { if (x == null && api._v060 === pr) api._v060 = null; });
      }
      return api._v060;
    },
    // (v0.167) ¿Está la 073? Sonda de consulta: portada_de() (sin la 073, la función no existe)
    async perfil073() {
      if (!api._v073) {
        const pr = b.rpc('portada_de', {}).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          return /PGRST202|42883|could not find|schema cache|does not exist/i.test(m) ? false : null;
        });
        api._v073 = pr;
        pr.then((x) => { if (x == null && api._v073 === pr) api._v073 = null; });
      }
      return api._v073;
    },
    // (v0.160) ¿Está la 072? Sonda de consulta: musica_de_sesiones('{}') (sin la 072, la función no existe)
    async musica072() {
      if (!api._v072) {
        const pr = b.rpc('musica_de_sesiones', { p_ids: [] }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          return /PGRST202|42883|could not find|schema cache|does not exist/i.test(m) ? false : null;
        });
        api._v072 = pr;
        pr.then((x) => { if (x == null && api._v072 === pr) api._v072 = null; });
      }
      return api._v072;
    },
    // (v0.157) ¿Está la 070? Sonda de consulta: comunidad_afines() (sin la 070, la función no existe; fuera de la comunidad, null)
    async personal070() {
      if (!api._v070) {
        const pr = b.rpc('comunidad_afines', {}).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          return /PGRST202|42883|could not find|schema cache|does not exist/i.test(m) ? false : null;
        });
        api._v070 = pr;
        pr.then((x) => { if (x == null && api._v070 === pr) api._v070 = null; });
      }
      return api._v070;
    },
    // (v0.155) ¿Está la 066? Sonda sin escribir nada: personal_ajustes_guardar con datos vacíos (con la 066, avisa de que
    // faltan los datos, o de que solo el atleta guarda lo suyo; sin ella, la función no existe)
    async personal066() {
      if (!api._v066) {
        const pr = b.rpc('personal_ajustes_guardar', { p_datos: null }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/PGRST202|42883|could not find|schema cache|does not exist/i.test(m)) return false;
          return /Faltan los datos|Solo el atleta|de baja|42501|P0001/i.test(m) ? true : null;
        });
        api._v066 = pr;
        pr.then((x) => { if (x == null && api._v066 === pr) api._v066 = null; });
      }
      return api._v066;
    },
    // (v0.154) ¿Está la 065? Sonda: la tabla apuntes_semanas (sin la 065 no existe)
    async apuntes065() {
      if (!api._v065) {
        const pr = b.select('apuntes_semanas', { cols: 'atleta_id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /apuntes_semanas|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v065 = pr;
        pr.then((x) => { if (x == null && api._v065 === pr) api._v065 = null; });
      }
      return api._v065;
    },
    // (v0.153) ¿Está la 063? Sonda: la tabla travesia_liga (sin la 063 no existe)
    async travesia063() {
      if (!api._v063) {
        const pr = b.select('travesia_liga', { cols: 'atleta_id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /travesia_liga|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v063 = pr;
        pr.then((x) => { if (x == null && api._v063 === pr) api._v063 = null; });
      }
      return api._v063;
    },
    // (v0.152) ¿Está la 062? Sonda: la tabla travesia_perfil (sin la 062 no existe)
    async travesia062() {
      if (!api._v062) {
        const pr = b.select('travesia_perfil', { cols: 'atleta_id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /travesia_perfil|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v062 = pr;
        pr.then((x) => { if (x == null && api._v062 === pr) api._v062 = null; });
      }
      return api._v062;
    },
    // (v0.149) ¿Está la 061? Sonda: la columna novedades.tipo (sin la 061 no existe)
    async descansos061() {
      if (!api._v061) {
        const pr = b.select('novedades', { cols: 'tipo', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /tipo|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01|42703/i.test(m) ? false : null;
        });
        api._v061 = pr;
        pr.then((x) => { if (x == null && api._v061 === pr) api._v061 = null; });
      }
      return api._v061;
    },
    async youtube059() {
      if (!api._v059) {
        const pr = b.select('youtube_canal', { cols: 'id', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m) ? false : null;
        });
        api._v059 = pr;
        pr.then((x) => { if (x == null && api._v059 === pr) api._v059 = null; });
      }
      return api._v059;
    },
    // Lo que ha visto el atleta con la sesión abierta ({ video, titulo, segundos, completo }); el coach no apunta nada.
    // Sin la 059, nada (y no se vuelve a intentar en esta sesión).
    async apuntarVistaVideo(x) {
      if (!x?.video || api._sinVistas || !uid()) return null;
      try {
        return await b.rpc('apuntar_video_visto', { p_video: x.video, p_titulo: x.titulo || null, p_segundos: Math.round(x.segundos || 0), p_completo: !!x.completo });
      } catch (e) {
        if (/apuntar_video_visto|schema cache|does not exist|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) api._sinVistas = true;
        return null;
      }
    },
    // Los vídeos que ha visto un atleta (el coach, de cualquiera; el atleta, los suyos), lo último primero
    async videosVistos(atletaId) {
      return b.select('videos_vistos', { eq: { atleta_id: atletaId }, order: [['ultima_vez', 'desc']], limit: 200 }).catch(() => []);
    },
    // Todo lo visto (el coach: los más vistos del equipo)
    async videosVistosEquipo() {
      return b.select('videos_vistos', { order: [['ultima_vez', 'desc']], limit: 5000 }).catch(() => []);
    },
    // El canal de YouTube del coach (null si no hay, o sin la 059)
    async canalYoutube() {
      return (await b.select('youtube_canal', { limit: 1 }).catch(() => []))[0] || null;
    },
    async guardarCanalYoutube({ canal, activo = true }) {
      const c = String(canal || '').trim();
      if (!c) { await b.delete('youtube_canal', { eq: { id: true } }).catch(falta059); api._canalVideos = null; return null; }
      const [r] = await b.upsert('youtube_canal', [{ id: true, canal: c, activo: !!activo, actualizado_en: new Date().toISOString() }], 'id').catch(falta059);
      api._canalVideos = null;
      return r || null;
    },
    // Los últimos vídeos del canal (función youtube-canal): { canal, videos } o null (sin canal, sin función o sin red).
    // Se recuerdan 10 min en esta sesión.
    async videosCanal({ forzar = false } = {}) {
      if (!forzar && api._canalVideos && Date.now() - api._canalVideos.en < 600000) return api._canalVideos.datos;
      if (typeof b.funcion !== 'function') return null;
      const datos = await b.funcion('youtube-canal', {}).catch(() => null);
      const ok = datos && Array.isArray(datos.videos) ? { canal: datos.canal || null, videos: datos.videos.filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v?.id || '')).slice(0, 15) } : null;
      api._canalVideos = { en: Date.now(), datos: ok };
      return ok;
    },

    // ------------------------------------------------------------ comunidad del equipo (v0.43, migración 027)
    // Si está abierta. Sin la 027 en la base, no existe (la pestaña no sale y nada falla).
    async comunidad() {
      try {
        // (113) y las normas propias del equipo (las escribe el coach); sin la 113, sin ellas
        const [a] = await b.select('comunidad_ajustes', { cols: 'activa,normas_equipo,normas_equipo_en' }).catch(() => b.select('comunidad_ajustes', { cols: 'activa' }));
        return { disponible: true, activa: !!a?.activa, ...(a?.normas_equipo ? { normas_equipo: a.normas_equipo, normas_equipo_en: a.normas_equipo_en } : {}) };
      } catch { return { disponible: false, activa: false }; }
    },
    // El coach la abre o la cierra (Cuenta → Comunidad)
    async abrirComunidad(activa) {
      const r = await b.update('comunidad_ajustes', { activa: !!activa }, { eq: { id: true } }).catch(falta027);
      if (!r?.length) throw new Error('No se ha podido cambiar: solo el coach puede abrir o cerrar la comunidad.');
      return { disponible: true, activa: !!r[0].activa };
    },
    // La fila de quien ha entrado (null si nunca ha entrado; con salido_en si ha salido)
    async miembroComunidad() {
      const id = uid();
      if (!id) return null;
      return (await b.select('comunidad_miembros', { eq: { perfil_id: id } }).catch(() => []))[0] || null;
    },
    // Los que han entrado (el coach: para Cuenta)
    async miembrosComunidad() {
      return b.select('comunidad_miembros', { order: [['nombre', 'asc']] }).catch(() => []);
    },
    // Entrar (o volver, o aceptar lo nuevo) con el texto y las normas vigentes (v0.44). Sin la migración 028 en la
    // base, la función aún no recibe las normas: se entra como en la v0.43 (la app las enseña igual antes de entrar)
    async entrarComunidad(nombre) {
      const p = { p_nombre: limpiarNombre(nombre), p_version: VERSION_COMUNIDAD };
      await b.rpc('comunidad_unirme', { ...p, p_normas: VERSION_NORMAS }).catch(async (e) => {
        // (v0.47) La base aún con el texto de antes: falta la 029
        if (/no es el vigente/.test(e?.message || '')) {
          const enLaBase = await b.rpc('comunidad_version', {}).catch(() => null);
          if (enLaBase && enLaBase !== VERSION_COMUNIDAD) throw new Error('Para entrar con lo que se comparte ahora falta ejecutar la migración 029 en Supabase (supabase/migraciones/029_comunidad_mejoras.sql).');
        }
        if (!sinNormas(e)) throw e;
        return b.rpc('comunidad_unirme', p).catch(falta027);
      });
      return api.miembroComunidad();
    },
    // ¿Está dentro de verdad? (sin haber salido ni haber sido sacado, con el texto y las normas vigentes)
    dentroDeComunidad(m) {
      return !!m && !m.salido_en && !m.bloqueado && m.version === VERSION_COMUNIDAD && !api.faltanNormas(m);
    },
    // ¿Le faltan por leer las normas vigentes? (sin la migración 028 no hay columna: entonces, no)
    faltanNormas(miembro) {
      return !!miembro && 'normas_version' in miembro && miembro.normas_version !== VERSION_NORMAS;
    },
    // Salir: lo suyo deja de verse; con borrar, además se borra (y sus fotos de Storage)
    async salirComunidad({ borrar = false } = {}) {
      const fotos = await b.rpc('comunidad_salir', { p_borrar: !!borrar });
      if (fotos?.length) await b.storage.borrar(fotos, 'comunidad').catch(() => {});
      return api.miembroComunidad();
    },
    async ajustesComunidad({ nombre = null, sinRanking = null } = {}) {
      await b.rpc('comunidad_ajustar', { p_nombre: nombre == null ? null : limpiarNombre(nombre), p_sin_ranking: sinRanking });
      return api.miembroComunidad();
    },
    // Quién se ve (el coach y los que están dentro): perfil_id → { nombre, foto, coach }
    // (pulido 2.1) se recuerdan un rato (traen la foto de cada uno). con: perfiles que tienen que estar; si falta alguno
    // (alguien que acaba de entrar), se vuelven a pedir
    async personasComunidad({ con = null } = {}) {
      const f = misFotos();
      // (quien ya se buscó y no está —alguien que salió del equipo— no hace que se pidan otra vez)
      const vale = f.personas && Date.now() - f.personasT < FOTOS_VALEN && !(con || []).some((id) => id && !f.personas[id] && !f.fuera.has(id));
      if (vale) return f.personas;
      // (v0.208) si es porque ha escrito alguien que no estaba, de la base de verdad: no lo compartido de hace un momento
      const filas = await ((con || []).length ? backend.rpc('comunidad_personas', {}) : b.rpc('comunidad_personas', {})).catch(() => null);
      const personas = Object.fromEntries((filas || []).map((x) => [x.perfil_id, { nombre: x.nombre, foto: x.foto || null, coach: !!x.coach }]));
      if (filas && fotos === f) {
        f.personas = personas; f.personasT = Date.now(); f.fuera = new Set();
        for (const id of con || []) if (id && !personas[id]) f.fuera.add(id);
      }
      return personas;
    },
    // El muro: los avisos fijados arriba y después lo más nuevo, de `limite` en `limite` (antes: el creado_en del
    // último que ya se ve). Cada publicación con su autor, sus reacciones (con quién), cuántos comentarios y la mía.
    // v0.47: con un filtro (todo, entrenos, logros, avisos —también las encuestas— o lo mío), en la propia
    // consulta; las menciones (con su nombre) y, en las encuestas, sus resultados con los votos que se ven.
    // v0.71 (043): cada publicación con su tema, sus fotos (varias), su mejor respuesta y si la he guardado; los filtros de
    // los temas, «Guardados» y una búsqueda (buscar: por el texto y el nombre, en la base, con la misma paginación). Sin la
    // 043, como antes (con043: false).
    // (114) id: solo esa publicación (la de un enlace o un aviso), con todo lo suyo
    async muro({ limite = 20, antes = null, filtro = 'todo', buscar = '', id = null, autores = null } = {}) {
      const yo = uid();
      const con043 = (await api.comunidad043()) === true;
      // (v0.72, 044) con la publicación programada y la retenida; al coach, lo programado no le sale en el muro (sale en
      // «Programados»): su creado_en es su hora, así que basta con no pedir lo de después de ahora (con un margen)
      const con044 = con043 && (await api.comunidad044()) === true;
      // (v0.73, 045) las reacciones nuevas y las pegatinas
      const con045 = con044 && (await api.comunidad045()) === true;
      // (social, 053) la cita de otra publicación
      const con053 = con045 && (await api.comunidad053()) === true;
      // (113) editado, la frase de las fotos, el vídeo del canal, la nota de voz de una pregunta y si está fijada en el perfil
      const con113 = con053 && (await api.comunidad113()) === true;
      // (114) el comentario fijado, lo destacado y la receta compartida
      const con114 = con113 && (await api.comunidad114()) === true;
      const cols = con114 ? `${COLS_POST_053}${COLS_POST_113}${COLS_POST_114}` : con113 ? `${COLS_POST_053}${COLS_POST_113}` : con053 ? COLS_POST_053 : con044 ? COLS_POST_044 : con043 ? COLS_POST_043 : COLS_POST;
      const tope = con044 ? new Date(Date.now() + 20000).toISOString() : null;
      let f = id ? { eq: { id } } : autores ? { in: { autor_id: autores } } : filtro === 'mio' ? { eq: { autor_id: yo } } : (con043 ? FILTRO_MURO_043 : FILTRO_MURO)[filtro] || {};
      if (!id && con043 && filtro === 'guardados') {
        const g = await b.select('comunidad_guardados', { eq: { perfil_id: yo }, cols: 'post_id' }).catch(() => []);
        f = { in: { id: g.map((x) => x.post_id) } };
      }
      // (v0.73, 045) los momentos de 24 horas van en su tira, no en el muro
      f = { ...f, neq: { ...(f.neq || {}), tipo: 'momento' } };
      const busca = !id && con043 && busquedaValida(buscar);
      let fijadas, sueltas, personas, hayMas;
      if (busca) {
        // (la base da los que coinciden, de limite en limite; después se leen como siempre, con el filtro encima)
        const halladas = (await b.rpc('comunidad_buscar', { p_texto: String(buscar).trim(), p_limite: limite + 1, p_antes: antes }).catch(falta043)) || [];
        hayMas = halladas.length > limite;
        const ids = halladas.slice(0, limite).map((x) => x.id);
        const inIds = f.in?.id ? ids.filter((x) => f.in.id.includes(x)) : ids;
        [sueltas, personas] = await Promise.all([
          b.select('comunidad_posts', { ...f, in: { ...(f.in || {}), id: inIds }, order: [['creado_en', 'desc']], cols }),
          api.personasComunidad(),
        ]);
        fijadas = [];
      } else {
        [fijadas, sueltas, personas] = await Promise.all([
          antes ? [] : b.select('comunidad_posts', { ...f, eq: { ...(f.eq || {}), fijada: true }, order: [['creado_en', 'desc']], limit: 20, cols, ...(tope ? { lte: { creado_en: tope } } : {}) }),
          b.select('comunidad_posts', { ...f, eq: { ...(f.eq || {}), fijada: false }, order: [['creado_en', 'desc']], limit: limite + 1, cols,
            ...(antes || tope ? { lte: { creado_en: antes && (!tope || antes < tope) ? antes : tope } } : {}) }),
          api.personasComunidad(),
        ]).catch(falta029);
      }
      if ([...(fijadas || []), ...(sueltas || [])].some((x) => x.autor_id && !personas[x.autor_id])) personas = await api.personasComunidad({ con: [...(fijadas || []), ...(sueltas || [])].map((x) => x.autor_id) });
      const resto = busca ? sueltas : sueltas.filter((x) => !antes || x.creado_en < antes);
      if (!busca) hayMas = resto.length > limite;
      // (114) lo que el coach ha destacado hoy, arriba (en «Todo», sin búsqueda)
      const lista = [...fijadas, ...resto.slice(0, limite)];
      const posts = con114 && !id && !antes && !busca && filtro === 'todo' ? await (await c114(api, b)).conDestacada(lista, cols) : lista;
      const ids = posts.map((x) => x.id);
      const encuestas = posts.filter((x) => x.tipo === 'encuesta').map((x) => x.id);
      const [reacciones, comentarios, votos, guardados, seguidas] = ids.length ? await Promise.all([
        b.select('comunidad_reacciones', { in: { post_id: ids }, cols: 'post_id,autor_id,tipo' }),
        b.select('comunidad_comentarios', { in: { post_id: ids }, cols: 'id,post_id,autor_id' }),
        encuestas.length ? b.select('comunidad_votos', { in: { post_id: encuestas }, cols: 'post_id,autor_id,opcion' }) : [],
        con043 ? b.select('comunidad_guardados', { eq: { perfil_id: yo }, in: { post_id: ids }, cols: 'post_id' }).catch(() => []) : [],
        // (113) las que sigo o he dejado de seguir
        con113 ? b.select('comunidad_seguimientos', { eq: { perfil_id: yo }, in: { post_id: ids }, cols: 'post_id,sigue' }).catch(() => []) : [],
      ]) : [[], [], [], [], []];
      const R = agrupar(reacciones, 'post_id');
      const C = agrupar(comentarios, 'post_id');
      const V = agrupar(votos, 'post_id');
      const G = new Set(guardados.map((x) => x.post_id));
      const S = Object.fromEntries((seguidas || []).map((x) => [x.post_id, !!x.sigue]));
      // (114) de las encuestas anónimas, cada uno solo ve su voto: los números, aparte
      const anonimas = con114 ? posts.filter((x) => x.tipo === 'encuesta' && x.encuesta?.anonima).map((x) => x.id) : [];
      const cuentas = anonimas.length ? await (await c114(api, b)).cuentasEncuestas(anonimas).catch(() => ({})) : {};
      const autorDe = (id) => personas[id] || { nombre: 'Alguien del equipo', foto: null, coach: false };
      // (053) las publicaciones citadas (si ya no se ven, la cita sale como «ya no está»)
      const citadas = {};
      const idsCita = [...new Set(posts.map((x) => x.cita_post_id).filter(Boolean))];
      if (idsCita.length) {
        const filas = await b.select('comunidad_posts', { in: { id: idsCita }, cols: COLS_POST_044 }).catch(() => []);
        for (const c of filas) citadas[c.id] = { ...c, autor: autorDe(c.autor_id), fotos: fotosDe(c) };
      }
      return {
        personas,
        hayMas,
        con043,
        con044,
        con045,
        con053,
        con113,
        con114,
        posts: posts.filter((x) => !(x.publicar_en && Date.parse(x.publicar_en) > Date.now() + 20000) && x.tipo !== 'momento').map((x) => {
          const rs = R[x.id] || [];
          const porTipo = {};
          for (const r of rs) (porTipo[r.tipo] ||= []).push(autorDe(r.autor_id).nombre);
          const mejor = x.mejor_comentario ? (C[x.id] || []).find((c) => c.id === x.mejor_comentario) : null;
          return {
            ...x, autor: autorDe(x.autor_id), mio: x.autor_id === yo, reacciones: porTipo, miReaccion: rs.find((r) => r.autor_id === yo)?.tipo || null, comentarios: (C[x.id] || []).length,
            mencionados: mencionadosDe(x.menciones, personas), con043, con044, con045, con053, con113, con114, fotos: fotosDe(x), guardado: G.has(x.id), retenida: !!x.retenida,
            // (113) si la sigo (true), la he dejado de seguir (false) o como al principio (null)
            sigo: x.id in S ? S[x.id] : null,
            // (la mejor respuesta, si se ve; en una pregunta, si es del coach: «Respondida por el coach»)
            mejor_comentario: mejor ? mejor.id : null, respondidaCoach: !!mejor && x.tema === 'pregunta' && !!personas[mejor.autor_id]?.coach,
            ...(x.tipo === 'encuesta' ? { resultados: resultadosEncuesta(x.encuesta, V[x.id] || [], yo, (id) => autorDe(id).nombre, cuentas[x.id] || null) } : {}),
            ...(x.cita_post_id ? { cita: citadas[x.cita_post_id] || { id: x.cita_post_id, borrada: true } } : {}),
          };
        }),
      };
    },
    // Publicaciones nuevas de los demás desde una fecha (la insignia de Equipo; solo si está dentro)
    async novedadesComunidad(desde) {
      const m = await api.miembroComunidad();
      if (!api.dentroDeComunidad(m)) return 0;
      // (113) con la comunidad en pausa, ni números en la pestaña
      if (m?.pausa_hasta && Date.parse(m.pausa_hasta) > Date.now()) return 0;
      const filas = await b.select('comunidad_posts', { ...(desde ? { gte: { creado_en: desde } } : {}), neq: { autor_id: uid() }, cols: 'id,creado_en', order: [['creado_en', 'desc']], limit: 100 }).catch(() => []);
      return filas.filter((x) => !desde || x.creado_en > desde).length;
    },
    // Publicar: un atleta, texto y una foto opcional (un JPEG ya reducido en el móvil); el coach, un aviso (que puede
    // fijar arriba). Primero se registra y después se sube la foto (Storage solo acepta las ya registradas).
    // v0.47: con menciones (perfil_id de quien se ve, como mucho 5: la base deja solo las válidas) y, el coach, una
    // encuesta ({ pregunta, opciones, cierre }) en lugar del aviso
    // v0.71 (043): con su tema (sin él, el de entrada que pone la base) y hasta 4 fotos (fotos: varios JPEG ya reducidos; foto
    // sigue valiendo para una). Sin la 043, sin tema y con una foto como mucho.
    // v0.72 (044): el coach puede programarlo (publicarEn: ISO; hasta entonces solo lo ve él)
    // (113) alt: la frase que describe las fotos; video: { id, titulo } de un vídeo del canal (el coach, en un aviso); voz: { blob,
    // segundos } una nota de voz en una pregunta al coach (se registra y después se sube, como las fotos)
    // (belleza 41, segunda tanda) alSubir(hechas, total): cómo va la subida de las fotos (para su barra)
    async publicarEnComunidad({ texto = '', foto = null, fotos = [], tema = null, fijada = false, menciones = [], encuesta = null, publicarEn = null, citaPostId = null, alt = null, video = null, voz = null, alSubir = null } = {}) {
      const yo = await api.perfil();
      const coach = yo?.rol === 'coach';
      const m = { menciones: [...new Set(menciones || [])].slice(0, MAX_MENCIONES) };
      const prog = {};
      if (publicarEn) {
        if (!coach) throw new Error('Solo el coach programa publicaciones.');
        if ((await api.comunidad044()) !== true) throw new Error(`Programar: ${AVISO_044.toLowerCase()}.`);
        if (!programadoValido(publicarEn)) throw new Error('Elige una hora más adelante (como mucho a 90 días).');
        prog.publicar_en = publicarEn;
      }
      if (encuesta) {
        // (053) también los atletas, una al día (lo comprueba la base)
        if (!coach && (await api.comunidad053()) !== true) throw new Error(`Las encuestas de los atletas: ${AVISO_053.toLowerCase()}.`);
        const e = limpiarEncuesta(encuesta);
        if (e.error) throw new Error(e.error);
        if ((e.encuesta.anonima || e.encuesta.varias) && (await api.comunidad114()) !== true) throw new Error('Las encuestas anónimas o de varias respuestas: falta poner al día la base (migración 114).');
        return (await b.insert('comunidad_posts', [{ tipo: 'encuesta', texto: e.pregunta, encuesta: e.encuesta, ...(coach && fijada ? { fijada: true } : {}), ...m, ...prog }]).catch(prog.publicar_en ? falta044 : coach ? falta029 : falta053))[0];
      }
      // (053) citar otra publicación: con texto, sin fotos
      const cita = citaPostId && !coach ? { cita_post_id: citaPostId } : {};
      if (citaPostId && !String(texto || '').trim()) throw new Error('Al citar, escribe algo.');
      const blobs = [...(foto ? [foto] : []), ...(fotos || [])].filter(Boolean);
      if (blobs.length > MAX_FOTOS) throw new Error(`Hasta ${MAX_FOTOS} fotos por publicación.`);
      const con043 = (await api.comunidad043()) === true;
      if (blobs.length > 1 && !con043) throw new Error(`Varias fotos: ${AVISO_043.toLowerCase()} (de momento, una).`);
      const t = String(texto || '').trim();
      if (t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      // (113) la frase de las fotos, un vídeo del canal (el coach) o la nota de voz de una pregunta: lo prepara datos/api-medida.js
      const x113 = alt || video || voz ? await (await medida113(api, b)).prepararPublicacion({ alt, video, voz, coach, tema, conFotos: blobs.length > 0 }) : null;
      const audio = x113?.audio || null;
      if (!t && !(blobs.length && !coach) && !audio) throw new Error(coach ? 'Escribe el aviso.' : 'Escribe algo o elige una foto.');
      let rutas = [];
      if (blobs.length) {
        const atleta = coach ? null : await api.miAtleta();
        rutas = blobs.map(() => (coach ? `coach/${aleatorio()}.jpg` : `${atleta.id}/${aleatorio()}.jpg`));
      }
      const fila = { tipo: coach ? 'aviso' : 'post', texto: t || (audio ? 'Pregunta en una nota de voz' : null), foto_ruta: rutas[0] || null, ...(coach && fijada ? { fijada: true } : {}), ...(m.menciones.length ? m : {}),
        ...(con043 && tema ? { tema } : {}), ...(rutas.length > 1 ? { fotos: rutas } : {}), ...prog, ...cita, ...(x113?.campos || {}) };
      const [post] = await b.insert('comunidad_posts', [fila]).catch(x113?.con113 ? x113.falta : cita.cita_post_id ? falta053 : prog.publicar_en ? falta044 : con043 ? falta043 : falta027);
      if (audio) await audio.subir(() => b.delete('comunidad_posts', { eq: { id: post.id } }));
      if (blobs.length) {
        const subidas = [];
        try {
          alSubir?.(0, blobs.length);
          for (let i = 0; i < blobs.length; i++) { await b.storage.subir(rutas[i], blobs[i], 'image/jpeg', { bucket: 'comunidad' }); subidas.push(rutas[i]); alSubir?.(i + 1, blobs.length); }
        } catch (e) {
          await b.delete('comunidad_posts', { eq: { id: post.id } }).catch(() => {});
          if (subidas.length) await b.storage.borrar(subidas, 'comunidad').catch(() => {});
          throw e;
        }
      }
      return post;
    },
    // Fijar y ocultar: solo el coach, con sus funciones (la app no puede cambiar publicaciones ni comentarios)
    async fijarEnComunidad(id, fijada = true) {
      return b.rpc('comunidad_moderar', { p_post: id, p_fijada: !!fijada, p_oculta: null });
    },
    async ocultarEnComunidad(id, oculta = true) {
      return b.rpc('comunidad_moderar', { p_post: id, p_fijada: null, p_oculta: !!oculta });
    },
    // Borrar: la publicación y después su foto (la base no deja borrar una foto que aún use una publicación o un
    // aviso abierto al coach: entonces se queda hasta que el coach lo resuelva)
    async borrarDeComunidad(post) {
      await b.delete('comunidad_posts', { eq: { id: post.id } });
      // (113) y su nota de voz (la de una pregunta), del mismo bucket
      const rutas = [...fotosDe(post), post.audio_ruta].filter(Boolean);
      if (rutas.length) await b.storage.borrar(rutas, 'comunidad').catch(() => {});
    },
    // Las fotos del muro, con enlaces que caducan en 5 minutos (la pantalla los pide al abrirla)
    async urlFotoComunidad(ruta) { return b.storage.url(ruta, 300, 'comunidad'); },
    // Una reacción (fuerza, fuego, aplauso): la misma otra vez la quita; otra la cambia. Devuelve la que queda.
    async reaccionar(postId, tipo) {
      return b.rpc('comunidad_reaccionar', { p_post: postId, p_tipo: tipo });
    },
    // v0.69 (041): con a qué comentario responde (responde_a) y sus 💪 (cuántos, de quién y si está el mío). Sin la 041,
    // como antes (responder y 💪 dicen que faltan: con041 = false)
    async comentariosComunidad(postId) {
      const COLS = 'id,post_id,autor_id,texto,oculto,creado_en,menciones';
      // (v0.72, 044) y si está retenido por las palabras filtradas; (v0.73, 045) y si es una pegatina
      const con044 = (await api.comunidad044()) === true;
      const con045 = con044 && (await api.comunidad045()) === true;
      // (113) y su nota de voz
      const con113 = con045 && (await api.comunidad113()) === true;
      // (114) y si está editado, su foto y las cuatro reacciones
      const con114 = con113 && (await api.comunidad114()) === true;
      const [filas041, personas] = await Promise.all([
        b.select('comunidad_comentarios', { eq: { post_id: postId }, order: [['creado_en', 'asc']], cols: `${COLS},responde_a${con044 ? ',retenido' : ''}${con045 ? ',pegatina' : ''}${con113 ? ',audio_ruta,audio_seg' : ''}${con114 ? ',editado_en,foto_ruta' : ''}` }).catch(() => null),
        api.personasComunidad(),
      ]);
      const con041 = !!filas041;
      const filas = filas041 || await b.select('comunidad_comentarios', { eq: { post_id: postId }, order: [['creado_en', 'asc']], cols: COLS }).catch(falta029);
      const yo = uid();
      const ids = filas.map((c) => c.id);
      const reac = con041 && ids.length ? await b.select('comunidad_comentario_reacciones', { in: { comentario_id: ids }, cols: `comentario_id,autor_id${con114 ? ',tipo' : ''}` }).catch(() => []) : [];
      const r114 = con114 ? await c114(api, b) : null;
      const R = agrupar(reac, 'comentario_id');
      const nombre = (id) => personas[id]?.nombre || 'Alguien del equipo';
      return filas.map((c) => ({
        ...c, responde_a: c.responde_a || null, con041, retenido: !!c.retenido, pegatina: c.pegatina || null, con045, con113, audio_ruta: c.audio_ruta || null, audio_seg: c.audio_seg || null,
        autor: personas[c.autor_id] || { nombre: 'Alguien del equipo', foto: null, coach: false }, mio: c.autor_id === yo, mencionados: mencionadosDe(c.menciones, personas),
        fuerza: (R[c.id] || []).filter((r) => (r.tipo || 'fuerza') === 'fuerza').map((r) => nombre(r.autor_id)), miFuerza: (R[c.id] || []).some((r) => r.autor_id === yo && (r.tipo || 'fuerza') === 'fuerza'),
        con114, editado_en: c.editado_en || null, foto_ruta: c.foto_ruta || null,
        ...(r114 ? r114.reaccionesComentario(R[c.id] || [], yo, nombre) : {}),
      }));
    },
    // respondeA (v0.69, 041): el comentario al que responde (la base lo cuelga del primero si es una respuesta)
    // (113) voz: { blob, segundos } una nota de voz de hasta un minuto (con o sin texto): primero se registra el comentario y después
    // se sube el audio (Storage solo acepta los ya registrados); si la subida falla, el comentario se quita
    // (114) foto: un Blob JPEG (ya reducido): como la nota de voz, se registra el comentario y después se sube (datos/api-comunidad114.js)
    async comentarEnComunidad(postId, texto, menciones = [], respondeA = null, voz = null, foto = null) {
      const t = String(texto || '').trim();
      if (!t && !voz && !foto) throw new Error('Escribe el comentario.');
      if (t.length > MAX_COMENTARIO) throw new Error(`Hasta ${MAX_COMENTARIO} letras.`);
      const m = [...new Set(menciones || [])].slice(0, MAX_MENCIONES);
      if (foto && !voz) return (await c114(api, b)).comentarConFoto(postId, t, m, respondeA, foto);
      const audio = voz ? await (await medida113(api, b)).rutaVozComunidad(voz) : null;
      const [fila] = await b.insert('comunidad_comentarios', [{ post_id: postId, texto: t || (audio ? 'Nota de voz' : t), ...(m.length ? { menciones: m } : {}), ...(respondeA ? { responde_a: respondeA } : {}),
        ...(audio ? { audio_ruta: audio.ruta, audio_seg: audio.seg } : {}) }])
        .catch(audio ? audio.falta : respondeA ? falta041 : falta029).catch(falta029);
      if (audio) await audio.subir(() => b.delete('comunidad_comentarios', { eq: { id: fila.id } }));
      return fila;
    },
    // (v0.73, 045) Una pegatina de FBE como comentario (la base pone su texto); también como respuesta
    async pegatinaEnComunidad(postId, pegatina, respondeA = null) {
      if (!pegatinaValida(pegatina)) throw new Error('Esa pegatina no existe.');
      return (await b.insert('comunidad_comentarios', [{ post_id: postId, texto: pegatina, pegatina, ...(respondeA ? { responde_a: respondeA } : {}) }]).catch(falta045))[0];
    },
    // 💪 a un comentario (v0.69, 041): otra vez lo quita. Devuelve si queda puesto
    async reaccionarComentario(comentarioId) {
      return b.rpc('comunidad_reaccionar_comentario', { p_comentario: comentarioId }).catch(falta041);
    },
    // Votar en una encuesta (v0.47): votar otra opción cambia el voto, hasta el cierre
    async votarEncuesta(postId, opcion) {
      return b.rpc('comunidad_votar', { p_post: postId, p_opcion: Number(opcion) }).catch(falta029);
    },
    // (113) con su nota de voz, si la lleva (se borra de Storage después del comentario: antes, la base no deja)
    async borrarComentarioComunidad(id, audioRuta = null, fotoRuta = null) {
      const r = await b.delete('comunidad_comentarios', { eq: { id } });
      const rutas = [audioRuta, fotoRuta].filter(Boolean);
      if (rutas.length) await b.storage.borrar(rutas, 'comunidad').catch(() => {});
      return r;
    },
    async ocultarComentarioComunidad(id, oculto = true) {
      return b.rpc('comunidad_moderar_comentario', { p_comentario: id, p_oculto: !!oculto });
    },
    // «Avisar al coach» de una publicación o de un comentario
    async avisarAlCoach({ postId = null, comentarioId = null, motivo = '' } = {}) {
      const m = String(motivo || '').trim();
      if (m.length > MAX_MOTIVO) throw new Error(`El motivo, hasta ${MAX_MOTIVO} letras.`);
      return b.rpc('comunidad_avisar_coach', { p_post: postId, p_comentario: comentarioId, p_motivo: m || null });
    },
    // Los avisos sin resolver (el coach, en Revisar), con lo avisado y quién avisa. Si su autor lo ha borrado,
    // sale igual con la copia que guardó la base al avisar (borrado: true)
    async reportesComunidad() {
      const reps = await b.select('comunidad_reportes', { nulo: ['resuelto_en'], order: [['creado_en', 'desc']] }).catch(() => []);
      if (!reps.length) return [];
      const [posts, comentarios, miembros, personas] = await Promise.all([
        b.select('comunidad_posts', { in: { id: unicos(reps.map((r) => r.post_id)) } }),
        b.select('comunidad_comentarios', { in: { id: unicos(reps.map((r) => r.comentario_id)) } }),
        b.select('comunidad_miembros', { cols: 'perfil_id,nombre,salido_en,atleta_id' }).catch(() => []),
        api.personasComunidad(),
      ]);
      const P = porId(posts), C = porId(comentarios);
      // (113) para silenciar a su autor y escribir a quien avisó desde el propio aviso
      const atletaDe = (id) => (id ? miembros.find((m) => m.perfil_id === id)?.atleta_id || null : null);
      const nombreDe = (id) => personas[id]?.nombre || miembros.find((m) => m.perfil_id === id)?.nombre || null;
      return reps.map((r) => {
        const post = r.post_id ? P[r.post_id] || null : null;
        const comentario = r.comentario_id ? C[r.comentario_id] || null : null;
        const borrado = r.de_comentario ? !comentario : !post;
        const texto = borrado ? r.copia_texto : r.de_comentario ? comentario.texto
          : post.tipo === 'entreno' ? ['Entreno compartido', post.resumen?.nombre, post.texto].filter(Boolean).join(': ')
            : post.tipo === 'logro' ? ['Logro', post.resumen?.titulo, post.texto].filter(Boolean).join(': ') : post.texto;
        return {
          ...r, post, comentario, borrado, texto: texto || (r.copia_foto ? 'Una foto' : ''), foto: r.copia_foto || null,
          // (v0.71, 043) todas las fotos que guardó la base al avisar (las de varias, en copia_fotos)
          fotos: r.copia_fotos?.length ? r.copia_fotos : r.copia_foto ? [r.copia_foto] : [],
          quienAvisa: nombreDe(r.autor_id) || 'Alguien del equipo',
          autor: nombreDe(r.copia_autor_id) || r.copia_autor_nombre || 'Alguien del equipo',
          avisaAtletaId: atletaDe(r.autor_id), autorPerfilId: r.copia_autor_id || null, autorAtletaId: atletaDe(r.copia_autor_id),
        };
      });
    },
    // Darlo por resuelto. Si lo avisado ya no está, su foto (que la base guardaba para el coach) se borra
    async resolverReporte(r) {
      const id = typeof r === 'object' ? r.id : r;
      const fila = (await b.update('comunidad_reportes', { resuelto_en: new Date().toISOString() }, { eq: { id } }))[0] || null;
      let copias = [...new Set([fila?.copia_foto, ...(fila?.copia_fotos || [])].filter(Boolean))];
      // (v0.73, revisión) no la que guarda otro aviso abierto (dos avisos de un mismo momento: se borra al resolver el último)
      // (114) ni el de un comentario con foto que ya se ha borrado (su publicación sigue, pero la foto ya no la usa nadie)
      if (copias.length && (!fila.post_id || (fila.de_comentario && !fila.comentario_id))) {
        const abiertos = await b.select('comunidad_reportes', { nulo: ['resuelto_en'], cols: 'id,copia_foto,copia_fotos' }).catch(() => null);
        copias = abiertos ? copias.filter((r) => !abiertos.some((k) => k.id !== id && (k.copia_foto === r || (k.copia_fotos || []).includes(r)))) : [];
        if (copias.length) await b.storage.borrar(copias, 'comunidad').catch(() => {});
      }
      return fila;
    },
    // El coach saca a alguien de la comunidad (y no le deja volver) o le vuelve a admitir
    async expulsarDeComunidad(atletaId, bloquear = true) {
      return b.rpc('comunidad_expulsar', { p_atleta: atletaId, p_bloquear: !!bloquear });
    },
    // Retos (del coach) con el progreso de cada miembro (solo recuentos), los más recientes primero
    // v0.47: cada reto con su modo (individual o de equipo) y, en los de equipo, el total de todos (sin quien no sale
    // en el ranking); y si lo he conseguido (conseguido) y ya lo he compartido (compartido)
    async retosComunidad() {
      const [retos, progreso, totales, personas, miembro, logros, equipos] = await Promise.all([
        b.select('comunidad_retos', { order: [['hasta', 'desc'], ['desde', 'desc']] }),
        b.rpc('comunidad_retos_progreso', {}).catch(() => []),
        b.rpc('comunidad_retos_totales', {}).catch(() => []),
        api.personasComunidad(),
        api.miembroComunidad(),
        b.select('comunidad_posts', { eq: { tipo: 'logro', autor_id: uid() }, cols: 'id,reto_id' }).catch(() => []),
        // v0.70 (042): los dos equipos de cada reto por equipos (sin la 042, ninguno)
        b.rpc('comunidad_retos_equipos', {}).catch(() => []),
      ]);
      const E = agrupar(equipos || [], 'reto_id');
      const G = agrupar(progreso || [], 'reto_id');
      const T = Object.fromEntries((totales || []).map((x) => [x.reto_id, x.total]));
      // (como la base: desde la última vez que entró o volvió, en Madrid)
      const entrada = miembro?.entrado_en || miembro?.creado_en;
      const desde = entrada ? fechaMadrid(new Date(entrada)) : null;
      const compartidos = new Set(logros.map((x) => x.reto_id).filter(Boolean));
      return retos.map((r) => {
        const filas = G[r.id] || [];
        const yo = filas.find((x) => x.yo);
        const reto = {
          ...r, modo: r.modo || 'individual', medida: r.medida || 'sesiones', total: T[r.id] ?? 0,
          progreso: filas.map((x) => ({ ...x, foto: personas[x.perfil_id]?.foto || null }))
            .sort((a, b2) => b2.hechas - a.hechas || String(a.nombre).localeCompare(String(b2.nombre), 'es')),
          // (v0.70) por equipos: [{ equipo, nombre, total, personas, mio }], el 0 y el 1
          equiposReto: (E[r.id] || []).sort((a, b2) => a.equipo - b2.equipo).map((x) => ({ ...x, personas: x.personas || [], mio: (x.personas || []).includes(uid()) })),
        };
        const miEquipo = reto.equiposReto.find((x) => x.mio);
        reto.conseguido = !!yo && retoConseguido(reto, { hechas: yo.hechas, total: reto.total, desde, totalEquipo: miEquipo ? miEquipo.total : null });
        reto.compartido = compartidos.has(r.id);
        return reto;
      });
    },
    // Los retos conseguidos que aún no ha compartido (para celebrarlos)
    async logrosComunidad() {
      return (await api.retosComunidad()).filter((r) => r.conseguido && !r.compartido);
    },
    // Compartir un logro en el muro (la tarjeta la hace la base, que comprueba que está conseguido; una vez por reto)
    async compartirLogro(retoId, texto = '') {
      const t = String(texto || '').trim();
      if (t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      return b.rpc('comunidad_compartir_logro', { p_reto: retoId, p_texto: t || null }).catch(falta029);
    },
    // v0.70 (042): medida (sesiones, cardio o semanas), el modo «equipos» con los nombres de los dos equipos (equipos) y su
    // reparto ({ a: [perfil_id], b: [perfil_id] }). Sin la 042, como antes (solo sesiones, cada uno o entre todos).
    async guardarReto({ titulo, descripcion = null, desde, hasta, objetivo, modo = 'individual', medida = 'sesiones', equipos = null, reparto = null }, id = null) {
      const con042 = await api.comunidad042();
      const fila = { titulo: String(titulo || '').trim(), descripcion: String(descripcion || '').trim() || null, desde, hasta, objetivo: Number(objetivo), modo };
      if (!con042 && (medida !== 'sesiones' || modo === 'equipos')) throw new Error(`${AVISO_042} en Supabase (supabase/migraciones/042_comunidad_constancia.sql).`);
      if (con042) Object.assign(fila, { medida, equipos: modo === 'equipos' ? (equipos || []).map((t) => limpiarNombre(t)) : null });
      const max = con042 ? retoMaximo(modo, medida) : RETO_MAX[modo];
      if (!max) throw new Error('El reto: cada uno, entre todos o por equipos.');
      if (!fila.titulo) throw new Error('Ponle un título al reto.');
      if (!desde || !hasta || hasta < desde) throw new Error('El final del reto, el mismo día que el principio o después.');
      const unidad = { sesiones: 'sesiones', cardio: 'minutos de cardio', semanas: 'semanas completas' }[medida] || 'sesiones';
      if (!Number.isInteger(fila.objetivo) || fila.objetivo < 1 || fila.objetivo > max) throw new Error(`El objetivo, de 1 a ${max} ${unidad}${modo === 'equipo' ? ' entre todo el equipo' : modo === 'equipos' ? ' por equipo' : ''}.`);
      if (modo === 'equipos') {
        const [x, y] = fila.equipos;
        if (fila.equipos.length !== 2 || !x || !y || x.length > 30 || y.length > 30 || x.toLowerCase() === y.toLowerCase()) throw new Error('Ponle a cada equipo un nombre distinto (hasta 30 letras).');
        if (!reparto?.a?.length || !reparto?.b?.length) throw new Error('Pon al menos a una persona en cada equipo.');
      }
      const sinModo = (e) => { if (/modo/.test(e?.message || '')) return falta029(e); throw e; };
      const guardado = id ? (await b.update('comunidad_retos', fila, { eq: { id } }).catch(sinModo))[0] : (await b.insert('comunidad_retos', [fila]).catch(sinModo).catch(falta027))[0];
      if (modo === 'equipos' && guardado?.id) await b.rpc('comunidad_reto_equipos_guardar', { p_reto: guardado.id, p_equipo_a: reparto.a, p_equipo_b: reparto.b }).catch(falta042);
      return guardado;
    },
    // (v0.70, el coach) El reparto de un reto por equipos: { a: [perfil_id], b: [perfil_id] }
    async equiposDeReto(retoId) {
      const filas = await b.select('comunidad_reto_equipos', { eq: { reto_id: retoId }, cols: 'perfil_id,equipo' }).catch(() => []);
      return { a: filas.filter((x) => x.equipo === 0).map((x) => x.perfil_id), b: filas.filter((x) => x.equipo === 1).map((x) => x.perfil_id) };
    },
    // (v0.70, el coach) Para repartir los equipos igualados: las sesiones de las últimas 4 semanas de cada uno de dentro
    async recientesComunidad() {
      return (await b.rpc('comunidad_sesiones_recientes', {}).catch(falta042)) || [];
    },
    async borrarReto(id) { return b.delete('comunidad_retos', { eq: { id } }); },
    // Ranking de constancia de esta semana (solo recuentos)
    // v0.47: con la racha de cada uno (sin la 029, 0)
    async rankingComunidad() {
      const [filas, personas, rachas] = await Promise.all([b.rpc('comunidad_ranking', {}), api.personasComunidad(), api.rachasComunidad().catch(() => ({}))]);
      return (filas || []).map((x) => ({ ...x, foto: personas[x.perfil_id]?.foto || null, racha: rachas[x.perfil_id]?.racha || 0 }));
    },
    // v0.51: quién ha compartido un entreno hoy (hora de Madrid), para el aro de su foto. Solo los entrenos del muro que
    // ya se ven (los mismos permisos por fila): nada que no se comparta ya. Una consulta pequeña, de las últimas 30 h.
    async compartieronHoyComunidad() {
      const desde = new Date(Date.now() - 30 * 3600e3).toISOString();
      const [filas, personas] = await Promise.all([
        b.select('comunidad_posts', { eq: { tipo: 'entreno' }, gte: { creado_en: desde }, order: [['creado_en', 'desc']], cols: 'autor_id,tipo,creado_en,oculta', limit: 200 }).catch(() => []),
        api.personasComunidad(),
      ]);
      // Solo quien está dentro ahora (el coach también ve lo de quien ya ha salido)
      return new Set([...compartieronHoy(filas, fechaMadrid())].filter((id) => personas[id]));
    },
    // Rachas de semanas completas (v0.47): perfil_id → { racha, semana_completa, yo }
    async rachasComunidad() {
      const filas = await b.rpc('comunidad_rachas', {});
      return Object.fromEntries((filas || []).map((x) => [x.perfil_id, { racha: x.racha, semana_completa: !!x.semana_completa, yo: !!x.yo }]));
    },
    // El resumen de la semana del equipo (v0.47): solo recuentos; null sin la 029 o fuera
    async resumenSemanaComunidad() {
      const filas = await b.rpc('comunidad_resumen_semana', {}).catch(() => null);
      return (Array.isArray(filas) ? filas[0] : filas) || null;
    },
    // El perfil de alguien del equipo (v0.47): lo que da comunidad_perfil(), sus últimas publicaciones que se ven
    // (5) y si ya le he mandado ánimo esta semana
    async perfilComunidad(perfilId) {
      const lunesM = lunesDe(hoyISO());
      const [filas, posts, animo, personas, conFoto] = await Promise.all([
        b.rpc('comunidad_perfil', { p_perfil: perfilId }).catch(falta029),
        b.select('comunidad_posts', { eq: { autor_id: perfilId }, neq: { tipo: 'momento' }, order: [['creado_en', 'desc']], limit: 5, cols: COLS_POST }).catch(() => []),
        b.select('comunidad_animos', { eq: { de: uid(), para: perfilId, semana: lunesM }, cols: 'semana' }).catch(() => []),
        api.personasComunidad(),
        // v0.114: la galería de su perfil (las fotos de sus últimas publicaciones que se ven, hasta 9)
        b.select('comunidad_posts', { eq: { autor_id: perfilId }, neq: { tipo: 'momento' }, order: [['creado_en', 'desc']], limit: 40, cols: 'id,foto_ruta,creado_en' }).catch(() => []),
      ]);
      const p = (Array.isArray(filas) ? filas[0] : filas) || null;
      if (!p) return null;
      const fotos = conFoto.filter((x) => x.foto_ruta && Date.parse(x.creado_en) <= Date.now() + 20000).slice(0, 9).map((x) => ({ id: x.id, ruta: x.foto_ruta }));
      // (v0.72, 044) el coach ve si está silenciado (la fila del miembro solo la ven él y el coach)
      const silencio = p.coach || p.yo ? null : (await b.select('comunidad_miembros', { eq: { perfil_id: perfilId }, cols: 'silenciado_hasta,sin_ranking' }).catch(() => []))[0] || null;
      return { ...p, posts: posts.filter((x) => Date.parse(x.creado_en) <= Date.now() + 20000 && x.tipo !== 'momento').map((x) => ({ ...x, mencionados: mencionadosDe(x.menciones, personas) })), animado: animo.length > 0,
        silenciado_hasta: silencio?.silenciado_hasta || null, sin_ranking: !!silencio?.sin_ranking, fotos };
    },
    // Mandar ánimo 🙌 a alguien del equipo (v0.47): uno por persona y semana
    async animar(perfilId, texto = '') {
      const t = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      // (053) con unas palabras; sin la 053 (o sin texto), como siempre
      if (t && (await api.comunidad053()) === true) return b.rpc('comunidad_animar', { p_perfil: perfilId, p_texto: t }).catch(falta053);
      return b.rpc('comunidad_animar', { p_perfil: perfilId }).catch(falta029);
    },
    animarComunidad(perfilId, texto = '') { return api.animar(perfilId, texto); },
    // Los ánimos de esta semana: quién me ha animado (nombres) y a quién he animado yo (perfil_id)
    async animosComunidad() {
      const yo = uid();
      const lunesM = lunesDe(hoyISO());
      const [filas, personas] = await Promise.all([
        b.select('comunidad_animos', { eq: { semana: lunesM }, cols: 'de,para,creado_en,texto', order: [['creado_en', 'asc']] }).catch(() => b.select('comunidad_animos', { eq: { semana: lunesM }, cols: 'de,para,creado_en', order: [['creado_en', 'asc']] }).catch(() => [])),
        api.personasComunidad(),
      ]);
      return {
        recibidos: filas.filter((x) => x.para === yo && personas[x.de]).map((x) => ({ perfil_id: x.de, nombre: personas[x.de].nombre, texto: x.texto || null })),
        mandados: new Set(filas.filter((x) => x.de === yo).map((x) => x.para)),
      };
    },
    // Compartir con el equipo la sesión terminada: la tarjeta (y sus récords) la hace la base con lo registrado
    async compartirEnEquipo(sesionId, { texto = '', kilos = false } = {}) {
      const t = String(texto || '').trim();
      if (t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      return b.rpc('comunidad_compartir_sesion', { p_sesion: sesionId, p_texto: t || null, p_kilos: !!kilos });
    },
    // Los récords que pondrá la base en la tarjeta (para la vista previa): ejercicio_id con récord
    async recordsParaEquipo(atletaId, sesionId) {
      return recordsDeEquipo(await api.historial(atletaId), sesionId);
    },
    // ------------------------------------------------------------ v0.69 (migración 041)
    // ¿Está la 041? true / false / null (no se sabe: un corte). Como revision040
    async comunidad041() {
      if (!api._v041) {
        const pr = (async () => {
          try { await b.rpc('comunidad_nuevos', {}); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/comunidad_nuevos|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return false;
            return null;
          }
        })();
        api._v041 = pr;
        pr.then((x) => { if (x == null && api._v041 === pr) api._v041 = null; });
      }
      return api._v041;
    },
    // Los nuevos (los 7 días después de entrar por primera vez), con si ya les he dado la bienvenida. Sin la 041, ninguno
    async nuevosComunidad() {
      const filas = await b.rpc('comunidad_nuevos', {}).catch(() => []);
      const personas = filas?.length ? await api.personasComunidad() : {};
      return nuevosParaBienvenida((filas || []).map((x) => ({ ...x, foto: x.foto || personas[x.perfil_id]?.foto || null, bienvenida: !!x.bienvenida })), uid());
    },
    async darBienvenida(perfilId) {
      return b.rpc('comunidad_dar_bienvenida', { p_perfil: perfilId }).catch(falta041);
    },
    // Quién me ha dado la bienvenida (nombres; solo de quien sigue dentro)
    async bienvenidasRecibidas() {
      const yo = uid();
      if (!yo) return [];
      const [filas, personas] = await Promise.all([
        b.select('comunidad_bienvenidas', { eq: { para: yo }, cols: 'de,creado_en', order: [['creado_en', 'asc']] }).catch(() => []),
        api.personasComunidad(),
      ]);
      return filas.filter((x) => personas[x.de]).map((x) => ({ perfil_id: x.de, nombre: personas[x.de].nombre }));
    },
    // Quién está entrenando ahora (solo quien lo ha encendido; sin horas). null sin la 041 (no sale nada)
    async entrenandoAhora() {
      try { return (await b.rpc('comunidad_entrenando_ahora', {})) || []; } catch { return null; }
    },
    // «Que el equipo vea cuándo estoy entrenando»
    async verEntrenandoComunidad(visible) {
      await b.rpc('comunidad_entrenando_visible', { p_visible: !!visible }).catch(falta041);
      return api.miembroComunidad();
    },
    // ------------------------------------------------------------ v0.70 (migración 042)
    // ¿Está la 042? true / false / null (no se sabe: un corte). Como comunidad041
    async comunidad042() {
      if (!api._v042) {
        const pr = (async () => {
          try { await b.rpc('comunidad_companeros', {}); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/comunidad_companeros|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return false;
            return null;
          }
        })();
        api._v042 = pr;
        pr.then((x) => { if (x == null && api._v042 === pr) api._v042 = null; });
      }
      return api._v042;
    },
    // ------------------------------------------------------------ v0.71 (migración 043)
    // ¿Está la 043? true / false / null (no se sabe: un corte). Como comunidad042
    async comunidad043() {
      if (!api._v043) {
        const pr = (async () => {
          try { await b.rpc('comunidad_buscar', { p_texto: '' }); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/comunidad_buscar|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42883/i.test(m)) return false;
            return null;
          }
        })();
        api._v043 = pr;
        pr.then((x) => { if (x == null && api._v043 === pr) api._v043 = null; });
      }
      return api._v043;
    },
    // Guardar (o dejar de guardar) una publicación: solo lo ve quien la guarda, en todos sus móviles. Devuelve cómo queda
    async guardarPost(postId, guardar = true) {
      return b.rpc('comunidad_guardar', { p_post: postId, p_guardar: !!guardar }).catch(falta043);
    },
    // La mejor respuesta de una publicación (comentarioId null: la quita). Solo quien la publicó o el coach
    async mejorRespuesta(postId, comentarioId) {
      return b.rpc('comunidad_mejor_respuesta', { p_post: postId, p_comentario: comentarioId || null }).catch(falta043);
    },
    // Las preguntas del equipo (preguntas frecuentes que guarda el coach): las más nuevas primero. null sin la 043
    async preguntasEquipo() {
      try { return await b.select('comunidad_preguntas', { order: [['creado_en', 'desc']], cols: 'id,post_id,comentario_id,pregunta,respuesta,creado_en,actualizado_en' }); } catch { return null; }
    },
    // El coach guarda una pregunta (y su respuesta en ella) como pregunta frecuente; pregunta y respuesta, retocadas (si no, las
    // de la publicación y el comentario)
    async guardarPreguntaFrecuente({ postId, comentarioId, pregunta = '', respuesta = '' } = {}) {
      const p = String(pregunta || '').trim(), r = String(respuesta || '').trim();
      if (p.length > MAX_POST || r.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      return b.rpc('comunidad_guardar_pregunta', { p_post: postId, p_comentario: comentarioId, p_pregunta: p || null, p_respuesta: r || null }).catch(falta043);
    },
    async borrarPreguntaFrecuente(id) {
      return b.delete('comunidad_preguntas', { eq: { id } }).catch(falta043);
    },
    // Los compañeros de racha de alguien (sin perfilId, los míos, también las invitaciones pendientes): [{ id, perfil_id, nombre,
    // foto, estado, invito, racha, mi_semana, su_semana }]. null sin la 042.
    async companerosComunidad(perfilId = null) {
      let filas;
      try { filas = await b.rpc('comunidad_companeros', perfilId ? { p_perfil: perfilId } : {}); } catch { return null; }
      const personas = filas?.length ? await api.personasComunidad() : {};
      return (filas || []).map((x) => ({ ...x, foto: x.foto || personas[x.perfil_id]?.foto || null }));
    },
    async invitarCompanero(perfilId) {
      return b.rpc('comunidad_invitar_companero', { p_perfil: perfilId }).catch(falta042);
    },
    async responderCompanero(id, aceptar) {
      return b.rpc('comunidad_responder_companero', { p_id: id, p_aceptar: !!aceptar }).catch(falta042);
    },
    async dejarCompanero(id) {
      return b.rpc('comunidad_dejar_companero', { p_id: id }).catch(falta042);
    },
    // Las insignias: perfil_id → [{ clave, emoji, nombre, como, meta, valor, conseguida }] (de los demás, solo las conseguidas
    // vienen de la base; las que faltan salen sin progreso). Sin perfilId, de todos los que se ven. {} sin la 042.
    async insigniasComunidad(perfilId = null) {
      const filas = await b.rpc('comunidad_insignias', perfilId ? { p_perfil: perfilId } : {}).catch(() => []);
      return Object.fromEntries(Object.entries(agrupar(filas || [], 'perfil_id')).map(([k, v]) => [k, insigniasDe(v)]));
    },
    // «Contar mis minutos de cardio en los retos» (apagado de entrada)
    async cardioEnRetos(contar) {
      await b.rpc('comunidad_cardio_en_retos', { p_contar: !!contar }).catch(falta042);
      return api.miembroComunidad();
    },
    async sesionCompartida(sesionId) {
      return (await b.select('comunidad_posts', { eq: { sesion_id: sesionId }, cols: 'id', limit: 1 }).catch(() => [])).length > 0;
    },
    // ------------------------------------------------------------ v0.72 (migración 044): para ti como coach
    // ¿Está la 044? true / false / null (no se sabe: un corte). Con una lectura que puede hacer cualquiera (sin la tabla, falla)
    async comunidad044() {
      if (!api._v044) {
        const pr = (async () => {
          try { await b.select('comunidad_eventos', { cols: 'id', limit: 1 }); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/comunidad_eventos|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42P01/i.test(m)) return false;
            return null;
          }
        })();
        api._v044 = pr;
        pr.then((x) => { if (x == null && api._v044 === pr) api._v044 = null; });
      }
      return api._v044;
    },
    // Los eventos de la última semana y los que vienen (los cancelados también: salen como tales), cada uno con quién va (los
    // nombres, como en las reacciones: de quien se ve), cuántos no van y mi respuesta (true, false o null). null sin la 044.
    // (114) desde: otra fecha de inicio (ISO; el calendario del equipo lee el mes entero)
    async eventosComunidad({ desde = null } = {}) {
      let eventos;
      try {
        eventos = await b.select('comunidad_eventos', { gte: { empieza_en: desde || new Date(Date.now() - 7 * 864e5).toISOString() }, order: [['empieza_en', 'asc']] });
      } catch { return null; }
      if (!eventos.length) return [];
      const yo = uid();
      const [filas, personas] = await Promise.all([
        b.select('comunidad_evento_asistentes', { in: { evento_id: eventos.map((e) => e.id) }, cols: 'evento_id,perfil_id,va,creado_en', order: [['creado_en', 'asc']] }).catch(() => []),
        api.personasComunidad(),
      ]);
      const A = agrupar(filas.filter((x) => personas[x.perfil_id]), 'evento_id');
      return eventos.map((e) => {
        const r = A[e.id] || [];
        const van = r.filter((x) => x.va);
        const mia = r.find((x) => x.perfil_id === yo);
        // (053) propuestaPor: quién la propuso (si es de un atleta y sigue dentro); mia: la propuse yo
        return { ...e, van: van.map((x) => personas[x.perfil_id].nombre), vanIds: van.map((x) => x.perfil_id), noVan: r.filter((x) => !x.va).map((x) => personas[x.perfil_id].nombre), miRespuesta: mia ? !!mia.va : null,
          propuestaPor: e.creado_por ? personas[e.creado_por]?.nombre || 'Alguien del equipo' : null, mia: !!e.creado_por && e.creado_por === yo };
      });
    },
    // «Me apunto» (true), «No voy» (false) o quitar mi respuesta (null)
    async responderEvento(eventoId, va) {
      return b.rpc('comunidad_evento_responder', { p_evento: eventoId, p_va: va == null ? null : !!va }).catch(falta044);
    },
    // El coach crea o cambia un evento: { titulo, fecha, hora (de Madrid), lugar, descripcion, plazas }. (053) Un atleta propone
    // una quedada igual (la base la firma con creado_por; hasta 30 plazas y 3 abiertas)
    async guardarEvento({ titulo, fecha, hora, lugar, descripcion = '', plazas = null }, id = null) {
      const problema = eventoValido({ titulo, lugar, descripcion, plazas });
      if (problema) throw new Error(`${problema}.`);
      const empieza = instanteMadrid(fecha, hora);
      if (!empieza) throw new Error('Elige el día y la hora.');
      if (Date.parse(empieza) <= Date.now() && !id) throw new Error('El evento, más adelante (esa hora ya ha pasado).');
      const coach = (await api.perfil())?.rol === 'coach';
      if (!coach && plazas !== '' && plazas != null && Number(plazas) > 30) throw new Error('Una quedada, hasta 30 plazas.');
      const fila = { titulo: String(titulo).trim(), empieza_en: empieza, lugar: String(lugar).trim(), descripcion: String(descripcion || '').trim() || null,
        plazas: plazas === '' || plazas == null ? null : Number(plazas), ...(coach || id ? {} : { creado_por: uid() }) };
      const r = id ? await b.update('comunidad_eventos', fila, { eq: { id } }).catch(coach ? falta044 : falta053) : await b.insert('comunidad_eventos', [fila]).catch(coach ? falta044 : falta053);
      if (!r?.length) throw new Error('No se ha podido guardar el evento.');
      return r[0];
    },
    // Cancelarlo (a quien va le llega un aviso; se queda como «Cancelado»)
    async cancelarEvento(id) {
      const r = await b.update('comunidad_eventos', { cancelado_en: new Date().toISOString() }, { eq: { id } }).catch(falta044);
      if (!r?.length) throw new Error('No se ha podido cancelar el evento.');
      return r[0];
    },
    // Lo programado del coach (avisos y encuestas que aún no han salido), lo más cercano primero
    async programadosComunidad() {
      return b.select('comunidad_posts', { gte: { publicar_en: new Date().toISOString() }, order: [['publicar_en', 'asc']], cols: COLS_POST_044 }).catch(() => []);
    },
    // Cambiar lo programado: el texto y la hora (publicarEn null: se publica ya). Devuelve la hora a la que sale
    async cambiarProgramado(id, { texto = null, publicarEn = null } = {}) {
      const t = texto == null ? null : String(texto).trim();
      if (t != null && t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      if (publicarEn && !programadoValido(publicarEn)) throw new Error('Elige una hora más adelante (como mucho a 90 días).');
      return b.rpc('comunidad_programado_cambiar', { p_post: id, p_texto: t || null, p_publicar_en: publicarEn || null }).catch(falta044);
    },
    // Las plantillas de avisos del coach (como mucho 30), las más nuevas primero. null sin la 044
    async plantillasComunidad() {
      try { return await b.select('comunidad_plantillas', { order: [['creado_en', 'desc']] }); } catch { return null; }
    },
    async guardarPlantilla(texto) {
      const t = String(texto || '').trim();
      if (!t) throw new Error('Escribe el aviso antes de guardarlo como plantilla.');
      if (t.length > MAX_POST) throw new Error(`Hasta ${MAX_POST} letras.`);
      const ya = (await api.plantillasComunidad()) || [];
      if (ya.length >= MAX_PLANTILLAS) throw new Error(`Como mucho ${MAX_PLANTILLAS} plantillas: borra alguna antes.`);
      return (await b.insert('comunidad_plantillas', [{ texto: t }]).catch(falta044))[0];
    },
    async borrarPlantilla(id) {
      return b.delete('comunidad_plantillas', { eq: { id } }).catch(falta044);
    },
    // El panel de la comunidad (el coach): recuentos de las 4 últimas semanas y quién falta. null sin la 044
    async panelComunidad() {
      try { return await b.rpc('comunidad_panel', {}); } catch (e) { if (/coach/.test(e?.message || '')) throw e; return null; }
    },
    // El atleta de la semana: { actual: { id, perfil_id, nombre, foto, motivo, desde, hasta } | null, historial: [...] (el coach) }.
    // null sin la 044
    async destacadoComunidad() {
      let filas;
      try { filas = await b.select('comunidad_destacados', { order: [['desde', 'desc']], limit: 20 }); } catch { return null; }
      const personas = filas.length ? await api.personasComunidad() : {};
      const ahora = Date.now();
      const con = (d) => ({ ...d, nombre: personas[d.perfil_id]?.nombre || 'Alguien que ya no está', foto: personas[d.perfil_id]?.foto || null, dentro: !!personas[d.perfil_id] });
      const lista = filas.map(con);
      return { actual: lista.find((d) => d.dentro && Date.parse(d.desde) <= ahora && Date.parse(d.hasta) > ahora) || null, historial: lista };
    },
    async destacarAtleta(perfilId, motivo) {
      const m = String(motivo || '').replace(/\s+/g, ' ').trim();
      if (!m || m.length > MAX_MOTIVO_DESTACADO) throw new Error(`Escribe por qué, en una línea (hasta ${MAX_MOTIVO_DESTACADO} letras).`);
      return b.rpc('comunidad_destacar', { p_perfil: perfilId, p_motivo: m }).catch(falta044);
    },
    async quitarDestacado() {
      return b.rpc('comunidad_destacado_quitar', {}).catch(falta044);
    },
    // Moderación (el coach): silenciar (horas: 24, 168; 0 lo quita), las palabras filtradas y el modo lento, y lo retenido
    async silenciarComunidad(perfilId, horas) {
      return b.rpc('comunidad_silenciar', { p_perfil: perfilId, p_horas: Number(horas) || 0 }).catch(falta044);
    },
    async moderacionComunidad() {
      try { return (await b.select('comunidad_moderacion', {}))[0] || { palabras: [], lento_min: 0 }; } catch { return null; }
    },
    async guardarModeracion({ palabras = '', lento = 0 } = {}) {
      const lista = Array.isArray(palabras) ? palabras : palabrasDeTexto(palabras);
      if (lista.length > MAX_PALABRAS) throw new Error(`Hasta ${MAX_PALABRAS} palabras.`);
      await b.rpc('comunidad_moderacion_guardar', { p_palabras: lista, p_lento: Number(lento) || 0 }).catch(falta044);
      return api.moderacionComunidad();
    },
    // Lo retenido por las palabras filtradas (publicaciones y comentarios), con quién lo ha escrito, lo más nuevo primero
    async retenidosComunidad() {
      const [posts, comentarios, personas] = await Promise.all([
        b.select('comunidad_posts', { eq: { retenida: true }, order: [['creado_en', 'desc']], cols: COLS_POST_044 }).catch(() => []),
        b.select('comunidad_comentarios', { eq: { retenido: true }, order: [['creado_en', 'desc']], cols: 'id,post_id,autor_id,texto,creado_en' }).catch(() => []),
        api.personasComunidad(),
      ]);
      const nombre = (id) => personas[id]?.nombre || 'Alguien del equipo';
      return [...posts.map((x) => ({ ...x, clase: 'post', autor: nombre(x.autor_id) })), ...comentarios.map((c) => ({ ...c, clase: 'comentario', autor: nombre(c.autor_id) }))]
        .sort((a, c) => (a.creado_en < c.creado_en ? 1 : -1));
    },
    async aprobarComunidad({ postId = null, comentarioId = null } = {}) {
      return b.rpc('comunidad_aprobar', { p_post: postId, p_comentario: comentarioId }).catch(falta044);
    },
    // Los silenciados ahora (el coach)
    async silenciadosComunidad() {
      return (await b.select('comunidad_miembros', { gte: { silenciado_hasta: new Date().toISOString() }, cols: 'perfil_id,nombre,silenciado_hasta', order: [['silenciado_hasta', 'asc']] }).catch(() => []));
    },

    // ------------------------------------------------------------ v0.73 (migración 045): momentos y celebración
    // ¿Está la 045? true / false / null (no se sabe: un corte). Con una lectura que puede hacer cualquiera (sin la columna, falla)
    async comunidad045() {
      if (!api._v045) {
        const pr = (async () => {
          try { await b.select('comunidad_comentarios', { cols: 'id,pegatina', limit: 1 }); return true; } catch (e) {
            const m = `${e?.message || ''} ${e?.code || ''}`;
            if (/pegatina|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42703/i.test(m)) return false;
            return null;
          }
        })();
        api._v045 = pr;
        pr.then((x) => { if (x == null && api._v045 === pr) api._v045 = null; });
      }
      return api._v045;
    },
    // Los momentos de las últimas 24 horas (la base no da los de antes), el mío primero, cada uno con su autor, sus reacciones (con
    // quién) y la mía. null sin la 045
    async momentosComunidad() {
      if ((await api.comunidad045().catch(() => null)) !== true) return null;
      const yo = uid();
      const desde = new Date(Date.now() - 24 * 3600e3).toISOString();
      const [filas, personas] = await Promise.all([
        b.select('comunidad_posts', { eq: { tipo: 'momento' }, gte: { creado_en: desde }, order: [['creado_en', 'desc']], limit: 60, cols: COLS_POST_044 }).catch(() => []),
        api.personasComunidad(),
      ]);
      const lista = filas.filter((x) => momentoVigente(x) && !x.oculta && (personas[x.autor_id] || x.autor_id === yo));
      const reac = lista.length ? await b.select('comunidad_reacciones', { in: { post_id: lista.map((x) => x.id) }, cols: 'post_id,autor_id,tipo' }).catch(() => []) : [];
      const R = agrupar(reac, 'post_id');
      const autorDe = (id) => personas[id] || { nombre: 'Alguien del equipo', foto: null, coach: false };
      return ordenarMomentos(lista, yo).map((x) => {
        const rs = R[x.id] || [];
        const porTipo = {};
        for (const r of rs) (porTipo[r.tipo] ||= []).push(autorDe(r.autor_id).nombre);
        return { ...x, autor: autorDe(x.autor_id), mio: x.autor_id === yo, reacciones: porTipo, miReaccion: rs.find((r) => r.autor_id === yo)?.tipo || null, retenida: !!x.retenida };
      });
    },
    // Publicar un momento: una foto (ya reducida) y una línea opcional (hasta 140). Lo comprueba la base (moderación incluida)
    async publicarMomento({ foto, texto = '' } = {}) {
      if (!foto) throw new Error('Elige una foto.');
      const l = limpiarMomento(texto);
      if (l.error) throw new Error(l.error);
      const yo = await api.perfil();
      const coach = yo?.rol === 'coach';
      const atleta = coach ? null : await api.miAtleta();
      const ruta = coach ? `coach/${aleatorio()}.jpg` : `${atleta.id}/${aleatorio()}.jpg`;
      const [post] = await b.insert('comunidad_posts', [{ tipo: 'momento', texto: l.texto, foto_ruta: ruta }]).catch(falta045);
      try { await b.storage.subir(ruta, foto, 'image/jpeg', { bucket: 'comunidad' }); } catch (e) {
        await b.delete('comunidad_posts', { eq: { id: post.id } }).catch(() => {});
        throw e;
      }
      return post;
    },
    // «<Mes> en el equipo»: { mes, equipo: { sesiones, semanas_completas, records, retos, reaccion, racha, miembros }, yo: {…} | null }.
    // mes: AAAA-MM (sin él, el pasado). null sin la 045
    async mesEquipoComunidad(mes = null) {
      try { return (await b.rpc('comunidad_mes_equipo', { p_mes: mes ? `${mes}-01` : null })) || null; } catch { return null; }
    },
    // Los hitos del equipo (como hitosDe): [{ clave, medida, meta, valor, alcanzado, titulo }]. null sin la 045
    async hitosComunidad() {
      let filas;
      try { filas = await b.rpc('comunidad_hitos', {}); } catch { return null; }
      const v = {};
      for (const x of filas || []) v[x.medida] = x.valor;
      return hitosDe(v);
    },

    // ------------------------------------------------------------ exportaciones
    async exportar(atletaId) {
      const [atleta] = await b.select('atletas', { eq: { id: atletaId } });
      const perfilId = atleta?.perfil_id || null;
      const out = {
        exportado_en: new Date().toISOString(),
        perfil: perfilId ? (await b.select('perfiles', { eq: { id: perfilId } }))[0] || null : null,
        consentimientos: perfilId ? await b.select('consentimientos', { eq: { perfil_id: perfilId } }) : [],
        atletas: atleta ? [atleta] : [],
      };
      // notas_coach: solo las ve el coach (si exporta el atleta, salen vacías)
      // Los cobros no van aquí (es el archivo que se le da al atleta): están en la copia completa del coach
      for (const t of ['bloques', 'series', 'pesos', 'checkins', 'molestias', 'notas_coach', 'medidas', 'marcas', 'objetivos', 'comentarios', 'archivos', 'notas_ejercicio', 'avisos', 'recursos', 'habitos', 'registros_habito', 'planes_nutricion', 'registros_nutricion', 'cuestionarios']) {
        out[t] = await b.select(t, { eq: { atleta_id: atletaId } });
      }
      // (v0.48) Los mensajes y avisos programados que aún no han salido no son suyos todavía; sus tareas, sí
      out.comentarios = out.comentarios.filter((c) => !programado(c));
      out.avisos = out.avisos.filter((a) => !programado(a));
      out.tareas = await b.select('tareas', { eq: { atleta_id: atletaId } }).catch(() => []);
      // (059) los vídeos de YouTube que ha visto en la app
      out.videos_vistos = await b.select('videos_vistos', { eq: { atleta_id: atletaId } }).catch(() => []);
      // (060) lo que ha recorrido en La travesía y los apuntes que ha visto
      for (const t of ['travesia_semanas', 'apuntes_vistos']) out[t] = await b.select(t, { eq: { atleta_id: atletaId } }).catch(() => []);
      // (062) el rango, las misiones y los logros de La travesía, y sus etapas del día
      // (063) y sus ligas de las últimas semanas
      for (const t of ['travesia_perfil', 'travesia_dia', 'travesia_liga']) out[t] = await b.select(t, { eq: { atleta_id: atletaId } }).catch(() => []);
      // (062, revisión) los aullidos que ha mandado (a quién, por su ficha, y qué día); los recibidos, con su nombre en el equipo
      out.travesia_aullidos_mandados = await b.select('travesia_aullidos', { cols: 'para_atleta_id,dia,creado_en', eq: { atleta_id: atletaId } }).catch(() => []);
      out.travesia_aullidos_recibidos = perfilId && perfilId === uid() ? (await b.rpc('travesia_aullidos_recibidos').catch(() => [])) || [] : [];
      // (065, revisión) sus puntos de apuntes por semanas y sus duelos (los suyos, con el rival por su nombre en el equipo)
      out.apuntes_semanas = await b.select('apuntes_semanas', { eq: { atleta_id: atletaId } }).catch(() => []);
      out.apuntes_duelos = perfilId && perfilId === uid() ? (await b.rpc('apuntes_duelos_mios').catch(() => [])) || [] : [];
      // (v0.157, 069) su agenda de vida, entera (el manual va con «personal»)
      out.agenda_vida = (await api.agenda(perfilId && perfilId === uid() ? null : atletaId, { desde: '2000-01-01', hasta: '2100-01-01' }).catch(() => [])) || [];
      // (v0.173, 076) lo que ha propuesto como objetivo (y cuándo contestó el cuestionario); solo el propio atleta
      if (perfilId && perfilId === uid()) out.objetivos_propuestos = (await api.objetivosPropuestos({ todo: true }).catch(() => null)) || null;
      // (v0.175, 078) las pausas de su asesoría
      out.pausas = await api.pausas(atletaId).catch(() => []);
      // (v0.174, 077) sus suplementos (también los archivados) y los días que los tomó
      out.suplementos = (await api.suplementos(perfilId && perfilId === uid() ? null : atletaId, { desde: '2000-01-01', todos: true }).catch(() => null)) || null;
      // (115) los protocolos FBE que activó (también los que quitó) y los días que los marcó
      out.protocolos = (await b.rpc('protocolos_de', { p_atleta: perfilId && perfilId === uid() ? null : atletaId, p_desde: '2000-01-01', p_todos: true }).catch(() => null)) || null;
      // (072) la música que abrió en cada sesión y lo que más abre (desde siempre)
      out.musica_abierta = (await api.musicaMasAbierta('2000-01', '2100-12', perfilId && perfilId === uid() ? null : atletaId, 2000).catch(() => [])) || [];
      // (v0.160, 072) la música de cada sesión y las aperturas por mes; y, si es suya, la lista que comparte con sus parejas de racha
      // (v0.167, 073) su rincón de ánimo (solo suyo) y su foto de portada (dónde está)
      if (perfilId && perfilId === uid()) { out.animo_fijados = (await api.animoMios?.().catch(() => null)) || []; out.portada = (await b.rpc('portada_de', {}).catch(() => null)) || null; }
      out.musica_de_sesiones_y_meses = (await b.rpc('musica_mia', { p_atleta: perfilId && perfilId === uid() ? null : atletaId }).catch(() => null)) || null;
      out.listas_companeros = perfilId && perfilId === uid() ? (await b.rpc('comunidad_listas_companeros').catch(() => [])) || [] : [];
      // (v0.133, 056) lo de carrera: sus zonas y su plan, sus carreras, las semanas del plan y las revisiones; (v0.228, 089) y
      // sus mañanas siguientes
      // (v0.254, 107) y su lista de medicación confirmada; (1.0.5, 136) y sus peticiones de un plan de carrera
      for (const t of ['carrera_atleta', 'carrera_eventos', 'carrera_semanas', 'carrera_revisiones', 'carrera_mananas', 'carrera_peticiones', 'esencial_notas', 'nutricion_perfiles', 'nutricion_revisiones', 'medicacion_atleta', 'pruebas_fisicas', 'dolor_registros']) out[t] = await b.select(t, { eq: { atleta_id: atletaId } }).catch(() => []);
      // (v0.104, 050) lo que eligió para su app (apodo, porqué, ejercicios, música y cumpleaños)
      // (personal() es siempre lo de quien está dentro: solo vale si exporta lo suyo; el coach, con lo de cada atleta)
      out.personal = perfilId && perfilId === uid()
        ? (await api.personal().catch(() => null)) ?? null
        : ((await api.personalAtletas().catch(() => [])).find((x) => x.atleta_id === atletaId) || null);
      // (v0.105, 051) lo que llegó de Salud del iPhone (los 400 últimos días)
      out.salud_diaria = (await api.saludDiaria(atletaId, '2020-01-01', sumarDias(hoyISO(), 1)).catch(() => null))?.dias || [];
      // (058) el modo reloj: si lo tiene, desde cuándo, la última vez, su unidad, la sesión elegida y lo saltado (la clave, nunca)
      if (perfilId && perfilId === uid()) {
        const rl = await api.reloj().catch(() => null);
        out.reloj = rl ? { activo: rl.activo, desde: rl.desde, ultimo: rl.ultimo, unidad: rl.unidad, sesion_id: rl.sesion_id ?? null, saltados: rl.saltados ?? [] } : null;
      }
      // (revisión) lo suyo de las integraciones: desde cuándo tiene conectado cada cosa, su calendario y su teléfono
      if (perfilId && perfilId === uid()) {
        out.integraciones = (await b.rpc('integraciones_mias', {}).catch(() => null)) || null;
        if (out.integraciones) delete out.integraciones.atajos;
        out.telefono = (await b.rpc('contacto_mio', {}).catch(() => null)) || null;
      } else out.telefono = (await api.contactos().catch(() => ({})))?.[atletaId] || null;
      // (v0.57) la corrección de sus vídeos de técnica (con días, como la ve en la app; sin la 035, ninguna)
      const vids = out.archivos.filter((a) => a.tipo === 'video_tecnica').map((a) => a.id);
      out.video_correcciones = vids.length && await api.video035().catch(() => false) ? await api.correccionesDe(vids).catch(() => []) : [];
      // (v0.59, 037) su valoración de cada vídeo y los recordatorios de técnica activos (sin horas, como los ve)
      out.video_autoevaluacion = vids.length ? Object.values(await api.autoevaluaciones(vids).catch(() => ({}))) : [];
      out.recordatorios_tecnica = await api.recordatoriosActivos(atletaId).catch(() => []);
      // (v0.54) sus reacciones y sus destacados en el chat (los destacados solo los ve su dueño: si exporta el coach, vacíos)
      const idsMsg = out.comentarios.map((c) => c.id);
      out.comentario_reacciones = perfilId && idsMsg.length ? await b.select('comentario_reacciones', { in: { comentario_id: idsMsg }, eq: { usuario_id: perfilId } }).catch(() => []) : [];
      out.comentario_destacados = perfilId && idsMsg.length ? await b.select('comentario_destacados', { in: { comentario_id: idsMsg }, eq: { usuario_id: perfilId } }).catch(() => []) : [];
      // Las preguntas que le hace su coach (también las de todos y las archivadas), para entender sus respuestas
      out.preguntas_checkin = await api.preguntasCheckin(atletaId, { archivadas: true });
      // Las notificaciones solo las ve su dueño (si exporta el coach, salen vacías); de los móviles, sin sus claves
      out.preferencias_notificaciones = perfilId ? await b.select('preferencias_notificaciones', { eq: { usuario_id: perfilId } }) : [];
      out.notificaciones = perfilId ? await b.select('notificaciones', { eq: { usuario_id: perfilId } }) : [];
      out.suscripciones_push = perfilId ? (await b.select('suscripciones_push', { eq: { usuario_id: perfilId } }))
        .map(({ id, dispositivo, creada_en, usada_en }) => ({ id, dispositivo, creada_en, usada_en })) : [];
      // Comidas (v0.26): sus comidas del día, su recetario (con las recetas) y su menú
      for (const t of ['comidas_atleta', 'recetas_atleta', 'menu_comidas', 'menu_dias', 'recetas_favoritas']) out[t] = await b.select(t, { eq: { atleta_id: atletaId } }).catch(() => []);
      // (080) «A su medida»: las imágenes que su coach le ha puesto (sus frases van en su ficha, con lo demás)
      out.atletas_imagenes = await b.select('atletas_imagenes', { eq: { atleta_id: atletaId } }).catch((e) => { if (falta080(e)) return []; throw e; });
      // (079) las fotos de sus platos que aún se guardan (30 días)
      out.menu_fotos = await b.select('menu_fotos', { eq: { atleta_id: atletaId }, pagina: 5 }).catch((e) => { if (falta079(e)) return []; throw e; });
      // La comunidad (v0.43): si entró, con qué nombre y lo que ha publicado, comentado, reaccionado y avisado. El
      // propio atleta, con comunidad_mis_datos() (también lo oculto y aunque haya salido); el coach, de las tablas.
      if (perfilId && perfilId === uid()) {
        out.comunidad = await b.rpc('comunidad_mis_datos', {}).catch(() => null);
        // (113) y lo de la comunidad a tu medida: a quién has bloqueado, lo que sigues y los avisos del coach que has visto
        const extra = out.comunidad ? await b.rpc('comunidad_mis_datos_113', {}).catch(() => null) : null;
        if (extra) out.comunidad = { ...out.comunidad, ...extra };
        // (114) y lo que ocultas, a quién silencias, tus «A mí también», tus listas de espera y tus retos propuestos
        const extra114 = out.comunidad ? await b.rpc('comunidad_mis_datos_114', {}).catch(() => null) : null;
        if (extra114) out.comunidad = { ...out.comunidad, ...extra114 };
      }
      else {
        const [miembro, publicaciones, comentarios, reacciones, votos, animos] = await Promise.all(['comunidad_miembros', 'comunidad_posts', 'comunidad_comentarios', 'comunidad_reacciones', 'comunidad_votos', 'comunidad_animos']
          .map((t) => b.select(t, { eq: { atleta_id: atletaId } }).catch(() => [])));
        // (v0.47) sus votos y sus ánimos, sin identificadores de otras personas: de los mandados y los recibidos, solo
        // cuándo; de sus menciones, cuántas (su texto ya dice a quién nombró)
        const animos_recibidos = (await b.select('comunidad_animos', { eq: { para_atleta_id: atletaId }, cols: 'semana,creado_en' }).catch(() => []))
          .map(({ semana, creado_en }) => ({ semana, creado_en }));
        const sinMenciones = (x) => ({ ...x, menciones: (x.menciones || []).length });
        // (v0.69, 041) sus 💪 a comentarios y las bienvenidas, también sin identificadores de otras personas
        const [reacComentarios, bienDadas, bienRecibidas] = await Promise.all([
          b.select('comunidad_comentario_reacciones', { eq: { atleta_id: atletaId }, cols: 'comentario_id,creado_en' }).catch(() => []),
          b.select('comunidad_bienvenidas', { eq: { atleta_id: atletaId }, cols: 'creado_en' }).catch(() => []),
          b.select('comunidad_bienvenidas', { eq: { para_atleta_id: atletaId }, cols: 'creado_en' }).catch(() => []),
        ]);
        out.comunidad = {
          miembro: miembro[0] || null, publicaciones: publicaciones.map(sinMenciones), comentarios: comentarios.map(sinMenciones), reacciones, votos,
          animos_mandados: animos.map(({ semana, creado_en }) => ({ semana, creado_en })), animos_recibidos,
          reacciones_comentarios: reacComentarios.map(({ comentario_id, creado_en }) => ({ comentario_id, creado_en })),
          bienvenidas_dadas: bienDadas.map(({ creado_en }) => ({ creado_en })), bienvenidas_recibidas: bienRecibidas.map(({ creado_en }) => ({ creado_en })),
        };
      }
      out.recetas = out.recetas_atleta.length ? await b.select('recetas', { in: { id: unicos(out.recetas_atleta.map((x) => x.receta_id)) } }).catch(() => []) : [];
      out.semanas = await b.select('semanas', { in: { bloque_id: out.bloques.map((x) => x.id) } });
      out.sesiones = await b.select('sesiones', { in: { semana_id: out.semanas.map((s) => s.id) } });
      out.sesion_ejercicios = await b.select('sesion_ejercicios', { in: { sesion_id: out.sesiones.map((s) => s.id) } });
      return out;
    },
    async seriesCsv(atletaId) {
      return seriesACsv(await api.historial(atletaId));
    },
    // Copia de todo (coach): para guardarla tú una vez al mes, además de las copias de Supabase
    async copiaCompleta() {
      const out = { exportado_en: new Date().toISOString(), version: 2 };
      // (los cobros, si la base aún no tiene la migración 020, vacíos: la copia no se queda a medias)
      // Solo si la tabla no existe: cualquier otro fallo (un corte, un tiempo de espera) para la copia, para que
      // nunca parezca completa sin estarlo
      const noExiste = (e) => /schema cache|does not exist|no existe|PGRST205|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);
      for (const t of TABLAS_COPIA) out[t] = await b.select(t, t === 'recetas' ? { pagina: 50 } : {}).catch((e) => { if (TABLAS_OPCIONALES.includes(t) && noExiste(e)) return []; throw e; });
      // (revisión) las tablas que solo se abren con funciones (las de la 050 y la 051): sin la 051, nada
      out.privado = await b.rpc('copia_privada', {}).catch((e) => { if (falta051(e)) return null; throw e; });
      return out;
    },
    // (v0.209, 087) Las migraciones que le faltan a la base, para avisar en Cuenta. Sin la 087 la base no lo puede decir:
    // falta al menos esa. null si no se sabe (sin red, o la cuenta aún no ha escrito su código de verificación)
    async migracionesPendientes() {
      try {
        return migracionesQueFaltan(await b.rpc('migracion_actual', {}));
      } catch (e) {
        const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
        if (/migracion_actual/.test(m) && /schema cache|does not exist|no existe|PGRST202|42883|function|funci\u00f3n/i.test(m)) return migracionesQueFaltan(null);
        return null;
      }
    },

    // ------------------------------------------------------------ coach: atletas
    // Los atletas, con su foto de perfil (si la han puesto; la foto está en su perfil, no en la ficha)
    // Los atletas del coach. Su propia ficha de atleta (modo atleta, v0.37: la vinculada a su cuenta) no sale en las
    // listas: ni en Atletas ni en Revisar, Mensajes o Cobros
    async atletas() {
      const { atletas, fotosP } = await atletasYFotos();
      if (!fotosP) return atletas;
      const deCada = await fotosP;
      return atletas.map((a) => conFotoDe(a, deCada));
    },
    // soloAtleta (v0.49): el de un atleta (la cabecera de su ficha), con los mismos cálculos que el panel
    async resumenes(hoy = hoyISO(), { soloAtleta = null } = {}) {
      // (v0.207) sus fotos llegan a la vez que lo demás (antes, primero las fotos y luego todo lo demás)
      const { atletas: todos, fotosP } = await atletasYFotos();
      const atletas = todos.filter((a) => !soloAtleta || a.id === soloAtleta);
      if (!atletas.length) return [];
      const ids = atletas.map((a) => a.id);
      // (pulido 4) Todo lo que solo depende de la lista de atletas se pide a la vez (antes, una consulta detrás de otra:
      // unas veinte esperas seguidas; ahora, las cinco de la cadena más larga). Los cálculos son los mismos.
      const desde = sumarDias(lunesDe(hoy), -63);
      const lunesHoy = lunesDe(hoy);
      // (v0.175, 078) las pausas de todos (son pocas); sin la 078, ninguna. (v0.207) a la vez que lo demás
      const pausasDe = {};
      const lasPausas = b.select('pausas', { in: { atleta_id: ids } }).catch(() => []).then((xs) => { for (const x of xs) (pausasDe[x.atleta_id] ||= []).push(x); });
      // El bloque de cada atleta: el activo (o ajustado); si no tiene, el planificado más reciente (como lo que ve el atleta)
      const delPrograma = (async () => {
        const candidatos = await b.select('bloques', { in: { atleta_id: ids, estado: ['activo', 'ajustado', 'planificado'] }, eq: { es_plantilla: false } });
        const bloques = ids.map((id) => bloqueActual(candidatos.filter((x) => x.atleta_id === id))).filter(Boolean);
        const semanas = await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) } });
        const semanasPorBloque = agrupar(semanas, 'bloque_id');
        const actuales = {};
        for (const bl of bloques) {
          const visibles = (semanasPorBloque[bl.id] || []).filter((s) => s.programacion === 'programada');
          const act = semanaActual(visibles, hoy);
          if (act) actuales[bl.id] = act;
        }
        const sesiones = agrupar(await b.select('sesiones', { in: { semana_id: Object.values(actuales).map((s) => s.id) } }), 'semana_id');
        return { bloques, semanasPorBloque, actuales, sesiones };
      })();
      const delSeguimiento = Promise.all([
        b.select('pesos', { in: { atleta_id: ids }, gte: { fecha: desde }, order: [['fecha', 'desc']] }),
        b.select('checkins', { in: { atleta_id: ids }, gte: { semana_inicio: desde }, order: [['semana_inicio', 'desc']] }),
        b.select('molestias', { in: { atleta_id: ids }, gte: { semana_inicio: sumarDias(lunesDe(hoy), -14) } }),
        // la última serie de cada atleta: (pulido 3) con la migración 048, una sola consulta; sin ella, una pequeña
        // por atleta, en paralelo, como antes
        ultimasSeries(ids),
      ]);
      const delHistorial = (async () => {
        // Sesiones hechas en las últimas 6 semanas (para la carga), de todos sus bloques
        const todosBloques = await b.select('bloques', { in: { atleta_id: ids }, eq: { es_plantilla: false }, cols: COLS_BLOQUE });
        const todasSemanas = todosBloques.length ? await b.select('semanas', { in: { bloque_id: todosBloques.map((x) => x.id) }, cols: 'id,bloque_id,fecha_inicio,programacion,numero' }) : [];
        // v0.49: las minigráficas del panel: sesiones hechas de las programadas en las 6 últimas semanas (con la actual)
        const sem6 = semanasQueCuentan(todasSemanas, todosBloques).filter((w) => lunesDe(w.fecha_inicio) >= sumarDias(lunesHoy, -35) && lunesDe(w.fecha_inicio) <= lunesHoy);
        // Cumplimiento de las 4 últimas semanas acabadas: sesiones, series pautadas hechas y esfuerzo frente a la pauta
        const sem4 = semanasQueCuentan(todasSemanas, todosBloques).filter((w) => lunesDe(w.fecha_inicio) >= sumarDias(lunesHoy, -28) && lunesDe(w.fecha_inicio) < lunesHoy);
        const [recientes, ses6, cuatro, NAT] = await Promise.all([
          todasSemanas.length ? b.select('sesiones', { in: { semana_id: todasSemanas.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: sumarDias(lunesDe(hoy), -42) } }) : [],
          sem6.length ? b.select('sesiones', { in: { semana_id: sem6.map((w) => w.id) }, cols: 'id,semana_id,completada' }) : [],
          (async () => {
            const ses4 = sem4.length ? await b.select('sesiones', { in: { semana_id: sem4.map((w) => w.id) }, cols: 'id,semana_id,completada' }) : [];
            const pau4 = ses4.length ? await b.select('sesion_ejercicios', { in: { sesion_id: ses4.map((x) => x.id) }, cols: 'id,sesion_id,series,rpe_objetivo,rir_objetivo' }) : [];
            const ser4 = pau4.length ? await b.select('series', { in: { sesion_ejercicio_id: pau4.map((x) => x.id) }, cols: 'sesion_ejercicio_id,reps,rpe,rir', limit: 20000 }) : [];
            return { ses4, pau4, ser4 };
          })(),
          // v0.53: quien tiene objetivo de días por semana (microciclos) se mide por semanas de lunes a domingo con ese
          // objetivo: la de hoy (sus sesiones), las 6 de la minigráfica y el cumplimiento de las 4 últimas acabadas (de lo
          // hecho en ellas y, por lo que faltó hasta su objetivo, las siguientes pendientes de su programa, en su orden)
          semanasNaturalesPanel(atletas, { todosBloques, todasSemanas, hoy }),
        ]);
        return { todosBloques, todasSemanas, sem6, sem4, recientes, ses6, ...cuatro, NAT };
      })();
      // Hábitos: cumplimiento de la última semana (7 días hasta hoy) de cada atleta
      const delosHabitos = (async () => {
        const habitosTodos = await b.select('habitos', { in: { atleta_id: ids }, eq: { activo: true } });
        const regsHab = habitosTodos.length ? await b.select('registros_habito', { in: { habito_id: habitosTodos.map((h) => h.id) }, gte: { fecha: sumarDias(hoy, -7) } }) : [];
        return { habitosTodos, regsHab };
      })();
      const [
        { bloques, semanasPorBloque, actuales, sesiones },
        [pesos, checkins, molestias, ultimas],
        { todosBloques, todasSemanas, sem6, sem4, recientes, ses6, ses4, pau4, ser4, NAT },
        { habitosTodos, regsHab },
        planesN, regsN, cambiosR, cuestionarios, pagosTodos, abiertas054,
      ] = await Promise.all([
        delPrograma, delSeguimiento, delHistorial, delosHabitos,
        // Nutrición: sus planes y qué días ha apuntado en la última semana
        b.select('planes_nutricion', { in: { atleta_id: ids } }).catch(() => []),
        b.select('registros_nutricion', { in: { atleta_id: ids }, gte: { fecha: sumarDias(hoy, -7) }, cols: 'atleta_id,fecha' }).catch(() => []),
        // Recetas que piden cambiar (v0.26; sin la migración 022, ninguna)
        b.select('recetas_atleta', { in: { atleta_id: ids }, nonulo: ['cambio_pedido_en'], cols: 'atleta_id' }).catch(() => []),
        // Cuestionarios con algo de salud que revisar
        b.select('cuestionarios', { in: { atleta_id: ids }, cols: 'atleta_id,resultado,otras,completado_en,revisado_en' }).catch(() => []),
        // Cobros (v0.25, solo el coach; sin la migración 020, sin columna): cómo va cada uno, para verlo en el panel
        b.select('pagos', { in: { atleta_id: ids } }).catch(() => null),
        // (054) Las sesiones empezadas y sin terminar (sin la migración, ninguna)
        api.sesionesAbiertas().catch(() => []),
        lasPausas,
      ]);
      const deCada = fotosP ? await fotosP : null;
      const lunesSem4 = Object.fromEntries(sem4.map((w) => [w.id, lunesDe(w.fecha_inicio)]));
      const bloqueDeSemana = Object.fromEntries(todasSemanas.map((w) => [w.id, w.bloque_id]));
      const atletaDeBloque = Object.fromEntries(todosBloques.map((x) => [x.id, x.atleta_id]));
      const R = {};
      for (const x of recientes) (R[atletaDeBloque[bloqueDeSemana[x.semana_id]]] ||= []).push(x);
      const P = agrupar(pesos, 'atleta_id'), C = agrupar(checkins, 'atleta_id'), M = agrupar(molestias, 'atleta_id');
      const ultima = {};
      for (const [s] of ultimas) if (s) ultima[s.atleta_id] = fechaDe(s.registrada_en);
      const S4 = {};
      for (const x of ses4) (S4[atletaDeBloque[bloqueDeSemana[x.semana_id]]] ||= []).push({ ...x, semana_lunes: lunesSem4[x.semana_id] });
      const regsPorHabito = agrupar(regsHab, 'habito_id');
      const habitosPorAtleta = agrupar(habitosTodos, 'atleta_id');
      const PN = agrupar(planesN, 'atleta_id'), RN = agrupar(regsN, 'atleta_id');
      const CR = agrupar(cambiosR, 'atleta_id');
      const Q = Object.fromEntries(cuestionarios.map((c) => [c.atleta_id, c]));
      const res = atletas.map((a) => {
        const s4 = S4[a.id] || [];
        const ids4 = new Set(s4.map((x) => x.id));
        const p4 = pau4.filter((p) => ids4.has(p.sesion_id));
        const idsP4 = new Set(p4.map((p) => p.id));
        const nat = NAT[a.id] || null;
        const cumple = nat ? nat.cumplimiento : s4.length ? cumplimiento({ sesiones: s4, pautas: p4, series: ser4.filter((x) => idsP4.has(x.sesion_ejercicio_id)) }, hoy) : null;
        const bloque = bloques.filter((x) => x.atleta_id === a.id).sort((x, y) => (x.fecha_inicio < y.fecha_inicio ? 1 : -1))[0] || null;
        const semana = bloque ? actuales[bloque.id] || null : null;
        const cs = C[a.id] || [];
        const misSemanas = sem6.filter((w) => atletaDeBloque[w.bloque_id] === a.id);
        const idsMias = new Set(misSemanas.map((w) => w.id));
        const chispas = {
          peso: chispaPeso(P[a.id] || [], hoy, 8),
          sesiones: nat ? nat.chispa : chispaSesiones(misSemanas, ses6.filter((x) => idsMias.has(x.semana_id)), hoy, 6),
        };
        // (v0.175, 078) en pausa: para el panel, las alertas, el tablero y «A quién escribir» cuenta como pausado
        // (en la base sigue activo, para que le lleguen los mensajes de su coach)
        const pausa = pausaVigente(pausasDe[a.id] || [], hoy);
        const aF = deCada ? conFotoDe(a, deCada) : a;
        return { pausa: pausa || null, ...resumenAtleta({
          atleta: pausa && aF.estado === 'activo' ? { ...aF, estado: 'pausado' } : aF, bloque, semana,
          semanas: bloque ? semanasPorBloque[bloque.id] || [] : [],
          sesiones: semana ? sesiones[semana.id] || [] : [],
          pesos: P[a.id] || [], checkins: cs,
          molestias: (M[a.id] || []).filter((m) => cs[0] && m.semana_inicio === cs[0].semana_inicio),
          ultimaSerie: ultima[a.id] || null,
          sesionesRecientes: R[a.id] || [],
          cumplimiento: cumple,
          habitos: cumplimientoHabitos(habitosPorAtleta[a.id] || [], regsPorHabito, hoy),
          nutricion: a.nutricion === false ? [] : avisosNutricion({ planes: PN[a.id] || [], registros: RN[a.id] || [], ritmoReal: ritmoPeso(tendenciaPeso(P[a.id] || [])) }, hoy),
          cuestionario: avisoCuestionario(Q[a.id]),
          esencial: a.modalidad === 'por_su_cuenta' ? { cuestionario: Q[a.id] || null } : null,
          abiertas: (abiertas054 || []).filter((x) => x.atleta_id === a.id),
          cambiosReceta: (CR[a.id] || []).length,
          diasNutricion: a.nutricion === false ? null : unicos((RN[a.id] || []).filter((x) => x.fecha > sumarDias(hoy, -7) && x.fecha <= hoy).map((x) => x.fecha)).length,
          diasSemana: nat ? nat.diasSemana : null, semanaNatural: nat ? nat.actual : null,
        }, hoy), chispas };
      });
      if (pagosTodos) {
        const PG = agrupar(pagosTodos, 'atleta_id');
        for (const r of res) r.cobro = PG[r.atleta_id]?.length ? resumenCobros(PG[r.atleta_id], hoy) : null;
      }
      return res.sort((x, y) => x.prioridad - y.prioridad || x.nombre.localeCompare(y.nombre, 'es'));
    },
    async crearAtleta({ nombre, email = null, objetivo = null, notion_url = null, nivel = null, nutricion = true, entrenamiento = true, carrera = false }) {
      // nivel y nutricion (v0.22) y entrenamiento (v0.26) solo si son distintos de lo de siempre (así una base sin
      // la migración 018 o la 022 sigue dando de alta)
      const fila = { nombre, email, objetivo, notion_url, ...(nivel ? { nivel } : {}), ...(nutricion === false ? { nutricion: false } : {}), ...(entrenamiento === false ? { entrenamiento: false } : {}), ...(carrera ? { carrera: true } : {}) };
      return (await b.insert('atletas', [fila]).catch(falta018).catch(falta022).catch(falta056))[0];
    },
    async actualizarAtleta(id, cambios) {
      // Fecha de contratación del servicio (v0.73): un día válido y no futuro (cuenta para los aniversarios)
      if ('fecha_alta' in cambios) {
        const v = String(cambios.fecha_alta || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T12:00:00Z`)) || v > fechaMadrid()) throw new Error('La fecha de contratación tiene que ser un día válido, hoy o antes');
      }
      // Días de entreno por semana (v0.53): de 1 a 7, o vacío / null para «Automático»
      if ('dias_semana' in cambios) {
        const v = diasSemanaValido(cambios.dias_semana);
        if (v == null && cambios.dias_semana != null && cambios.dias_semana !== '') throw new Error('Los días de entreno por semana van de 1 a 7 (o «Automático»)');
        cambios = { ...cambios, dias_semana: v };
      }
      return (await b.update('atletas', cambios, { eq: { id } }).catch(falta018).catch(falta022).catch(falta031).catch(falta056))[0];
    },
    // Borra al atleta con todo lo suyo, también sus vídeos y fotos de Storage
    // Borrado completo: todo lo que haya en su carpeta de Storage (registrado o no) y después su ficha,
    // que arrastra el resto de sus datos.
    async borrarAtleta(atletaId) {
      const registrados = await b.select('archivos', { eq: { atleta_id: atletaId }, cols: 'id,ruta' });
      const enCarpeta = await b.storage.listar(atletaId);
      const rutas = [...new Set([...registrados.map((a) => a.ruta), ...enCarpeta])];
      // (v0.56) y sus notas de voz (bucket «voz»; sin la 034, no hay)
      const voces = [...new Set([...registrados.map((a) => a.ruta).filter((r) => cuboDe(r) === 'voz'), ...(await b.storage.listar(atletaId, 'voz').catch(() => []))])];
      // Y sus fotos del muro (v0.43, bucket «comunidad»; sin la migración 027, no hay)
      const delMuro = await b.storage.listar(atletaId, 'comunidad').catch(() => []);
      // (v0.60, revisión H1) Primero la fila (si la base no la deja borrar, sus archivos siguen ahí) y después Storage: lo
      // borrado sale de la cola de Storage (lo que no se pueda borrar ahora se queda en ella y lo vacía el coach)
      const r = await b.delete('atletas', { eq: { id: atletaId } });
      const hechas = [];
      if (rutas.length) hechas.push(...((await b.storage.borrar(rutas.filter((x) => cuboDe(x) === 'archivos')).catch(() => null)) || []));
      if (voces.length) hechas.push(...((await b.storage.borrar(voces, 'voz').catch(() => null)) || []));
      if (delMuro.length) await b.storage.borrar(delMuro, 'comunidad').catch(() => {});
      if (hechas.length) await b.rpc('storage_borrado', { p_rutas: hechas }).catch(() => {});
      return r;
    },
    // Verificación en dos pasos del coach: una vez activada, la base la exige siempre
    async exigirDosPasos(valor) {
      return b.update('perfiles', { exige_2fa: !!valor }, { eq: { id: uid() } });
    },
    // dias: cuánto vale el código (de serie, 14; los de FBE Esencial, hasta una semana después de su lunes: diasInvitacion)
    async crearInvitacion(atletaId, dias = null) {
      return b.rpc('crear_invitacion', dias ? { p_atleta: atletaId, p_dias: dias } : { p_atleta: atletaId });
    },
    // (alta, 097) Quien acaba de crear su cuenta: por qué no vale su código (valido, no_existe, caducado, usado,
    // reemplazado, demasiados o vinculada) y si es de FBE Esencial. Sin la 097: null (se canjea a ciegas, como antes).
    async estadoInvitacion(codigo) {
      try { return await b.rpc('invitacion_estado', { p_codigo: String(codigo || '') }); } catch (e) { if (falta097(e)) return null; throw e; }
    },
    // (alta, 097) El coach: el alta de cada uno de FBE Esencial (invitación, cuenta, avisos, cuestionario, visto bueno, plan
    // y primera sesión). Sin la 097: null.
    async esencialAltaEstado() {
      try { return await b.rpc('esencial_alta_estado', {}); } catch (e) { if (falta097(e)) return null; throw e; }
    },
    // ------------------------------------------------------------ FBE Esencial (migración 091)
    // Sin la 091: { falta091: true } (la app lo dice sin romperse)
    // El coach da de alta a quien va por su cuenta: la ficha (modalidad, nivel, servicio y el lunes en que empieza su tanda)
    // y su código de invitación. inicio: 'AAAA-MM-DD' (un lunes); nutricion: el nivel «Entrenamiento y nutrición».
    async crearAtletaEsencial({ nombre, email = null, nutricion = false, inicio = null }) {
      if (!String(nombre || '').trim()) throw new Error('Falta el nombre.');
      if (inicio && (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || lunesDe(inicio) !== inicio)) throw new Error('La fecha de inicio tiene que ser un lunes.');
      const atleta = await api.crearAtleta({ nombre: String(nombre).trim(), email: email ? String(email).trim() : null, nivel: 'novato', nutricion: !!nutricion,
        objetivo: nutricion ? 'FBE Esencial · Entrenamiento y nutrición' : 'FBE Esencial · Entrenamiento' });
      try {
        await b.update('atletas', { modalidad: 'por_su_cuenta', esencial_inicio: inicio || null }, { eq: { id: atleta.id } });
      } catch (e) {
        await b.delete('atletas', { eq: { id: atleta.id } }).catch(() => {});
        if (falta091(e)) return { falta091: true };
        throw e;
      }
      // (alta, 9) su código vale hasta una semana después de su lunes (las altas se hacen semanas antes)
      const dias = diasInvitacion({ esencial: true, inicio, hoy: fechaMadrid() });
      const codigo = await api.crearInvitacion(atleta.id, dias);
      return { atleta: { ...atleta, modalidad: 'por_su_cuenta', esencial_inicio: inicio || null }, codigo, caduca: sumarDias(fechaMadrid(), dias) };
    },
    // (FBE Esencial en el App Store, 16/12/2026) Sus suscripciones de Apple (migración 133: las escribe el servidor; cada uno
    // ve las suyas). Sin la tabla (una base sin la 133), ninguna
    async misSuscripcionesApple() {
      try {
        const yo = uid();
        if (!yo) return [];
        return await b.select('apple_suscripciones', { eq: { usuario_id: yo }, cols: 'producto,estado,caduca_en,renueva,creada_en,actualizada_en' });
      } catch (e) { if (/apple_suscripciones|schema cache|does not exist|no existe|PGRST20[0-9]|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`)) return []; throw e; }
    },
    // Lo de FBE Esencial de su ficha, recién leído (el visto bueno lo confirma el coach con la app del atleta abierta)
    async estadoEsencial(atletaId) {
      try {
        return (await b.select('atletas', { eq: { id: atletaId }, cols: 'id,modalidad,esencial_inicio,visto_bueno_pedido_en,visto_bueno_en' }))[0] || null;
      } catch (e) { if (falta091(e)) return { falta091: true }; throw e; }
    },
    // Su plan (el atleta, el suyo; el coach, el de cualquiera): la plantilla según su cuestionario, desde su lunes
    async esencialAsignarPlan(atletaId = null) {
      try { return await b.rpc('esencial_asignar_plan', atletaId ? { p_atleta: atletaId } : {}); } catch (e) { if (falta091(e)) return { falta091: true }; throw e; }
    },
    async esencialPedirVistoBueno() {
      try { return { pedido_en: await b.rpc('esencial_pedir_visto_bueno', {}) }; } catch (e) { if (falta091(e)) return { falta091: true }; throw e; }
    },
    // El coach confirma el visto bueno médico y, si ya tiene el cuestionario, le asigna su plan
    async esencialConfirmarVistoBueno(atletaId) {
      try {
        await b.update('atletas', { visto_bueno_en: new Date().toISOString() }, { eq: { id: atletaId } });
      } catch (e) { if (falta091(e)) return { falta091: true }; throw e; }
      return api.esencialAsignarPlan(atletaId).catch((e) => ({ error: e.message }));
    },
    // (FBE Esencial, tanda 3, migración 092) La semana siguiente de quien va por su cuenta, sola: si toca (la última está
    // hecha o ya es su lunes siguiente), el motor la prepara aquí, en su móvil, y la base la guarda (y lo comprueba todo).
    // Con una posible errata antes de su lunes, no se prepara: devuelve las preguntas para la tarjeta. El motor se carga
    // solo entonces. → null (nada que hacer) | { semana } | { preguntas, base, inicio } | { falta092: true }
    async prepararSemanaEsencial(atletaId, opciones = {}) { return (await import('./api-esencial.js')).prepararSemana(api, b, atletaId, opciones); },
    // (098) El cierre de la semana de quien va por su cuenta: 'pasar' | 'repetir' (el domingo) | 'pausa' | 'reanudar'. La base
    // lo comprueba todo y corre el plan si toca. → { decision, semana, inicio, faltan } | { falta098: true }
    async esencialCerrarSemana(decision, atletaId = null) {
      try {
        return await b.rpc('esencial_cerrar_semana', { p_decision: decision, ...(atletaId ? { p_atleta: atletaId } : {}) });
      } catch (e) { if (falta098(e)) return { falta098: true }; throw e; }
    },
    // (098, el panel del coach) Las semanas de quienes van por su cuenta con algo elegido al cerrarlas desde ese lunes:
    // [{ atleta_id, nombre, numero, bloque, cierre, lunes, repetida }]
    async esencialCierres(desde) { return (await import('./api-esencial.js')).cierres(b, desde); },
    // (099) El catálogo de rutinas de quien va por su cuenta (con sus días y sus ejercicios) y elegir una (o ninguna)
    async esencialCatalogo() { return (await import('./api-esencial.js')).catalogo(b); },
    async esencialElegirRutina(nombre, atletaId = null) { return (await import('./api-esencial.js')).elegirRutina(b, nombre, atletaId); },
    async esencialRutina(atletaId, opciones = {}) { return (await import('./api-esencial.js')).rutina(api, b, atletaId, opciones); },
    async esencialRutinas() { return (await import('./api-esencial.js')).rutinas(b); },
    async esencialPlantillaEnCatalogo(id, valor) { return (await import('./api-esencial.js')).plantillaEnCatalogo(b, id, valor); },
    // (093) FBE Esencial con nutrición: el plan de partida lo calcula la base (como planInicial) con sus datos; devuelve
    // el plan. datos: { sexo, edad, altura, peso, actividad, objetivo, tca }.
    async esencialPlanComida(datos, atletaId = null) {
      const num = (v) => (v == null || v === '' ? null : Number(String(v).replace(',', '.')));
      const p = { sexo: datos.sexo, edad: num(datos.edad), altura: num(datos.altura), peso: num(datos.peso), actividad: num(datos.actividad), objetivo: datos.objetivo, tca: datos.tca === true };
      try {
        return await b.rpc('esencial_plan_comida', { p, ...(atletaId ? { p_atleta: atletaId } : {}) });
      } catch (e) { if (falta093(e)) throw new Error('Falta la migración 093 en la base: díselo a tu coach.'); throw e; }
    },
    // (093) El ajuste de la semana, si toca (lo calcula el móvil con ajusteComidaEsencial; la base pone los topes). Devuelve
    // el id del plan nuevo, null si aún no toca o { falta093: true }.
    async esencialAjusteComida(ajuste, atletaId = null) {
      const p = { kcal: ajuste.kcal, proteina_g: ajuste.proteina_g, carbos_g: ajuste.carbos_g, grasa_g: ajuste.grasa_g, motivo: ajuste.motivo };
      try {
        return await b.rpc('esencial_ajuste_comida', { p, ...(atletaId ? { p_atleta: atletaId } : {}) });
      } catch (e) { if (falta093(e)) return { falta093: true }; throw e; }
    },
    // (096) FBE Esencial: entrenar 3 días (o volver a 2) desde el lunes siguiente (solo en las plantillas de novato, desde la
    // semana 5). Devuelve los días pedidos o { falta096: true }.
    async esencialCambiarDias(dias, atletaId = null) {
      try { return await b.rpc('esencial_cambiar_dias', { p_dias: Number(dias), ...(atletaId ? { p_atleta: atletaId } : {}) }); } catch (e) { if (falta096(e)) return { falta096: true }; throw e; }
    },
    // (094) FBE Esencial: «en mi gimnasio, siempre esta». Cambia sus sesiones sin hacer (menos la que tiene abierta,
    // `excepto`) y las semanas que le prepare la app. alternativaId vacío: vuelve al de la guía. Devuelve cuántos cambió.
    async esencialAlternativa(ejercicioId, alternativaId = null, { excepto = null, atletaId = null } = {}) {
      try {
        return await b.rpc('esencial_alternativa', { p_ejercicio: ejercicioId, p_alternativa: alternativaId || null, p_excepto: excepto || null, ...(atletaId ? { p_atleta: atletaId } : {}) });
      } catch (e) { if (falta094(e)) throw new Error('Para dejarlo cambiado para siempre falta la migración 094: díselo a Pelayo.'); throw e; }
    },
    // (094) ¿Está la 094? La columna esencial_alternativas de atletas
    async esencial094() {
      if (!api._v094) {
        const pr = b.select('atletas', { cols: 'id,esencial_alternativas', limit: 1 }).then(() => true).catch((e) => {
          const m = `${e?.message || ''} ${e?.code || ''}`;
          if (/permission|permiso|42501/i.test(m)) return null;
          return /esencial_alternativas|schema cache|does not exist|no existe|could not find|PGRST20[0-9]|42703/i.test(m) ? false : null;
        });
        api._v094 = pr;
        pr.then((x) => { if (x == null && api._v094 === pr) api._v094 = null; });
      }
      return api._v094;
    },
    // (piloto de FBE Esencial) La encuesta de las semanas 6 y 12: una tarea de texto a cada uno (030). Las que ya tienen,
    // por su título (la más reciente de cada atleta va primero).
    async encuestaEsencial(ids = [], titulos) {
      if (!ids.length) return [];
      return b.select('tareas', { in: { atleta_id: ids, titulo: [].concat(titulos) }, order: [['creada_en', 'desc']] }).catch(() => []);
    },
    async enviarEncuestaEsencial(ids = [], { titulo, detalle }) {
      const fecha = fechaMadrid();
      let n = 0;
      for (const id of ids) { await api.ponerTarea(id, { tipo: 'texto', titulo, detalle, fecha }); n++; }
      return n;
    },
    // (093) Si dijo que tiene o ha tenido un trastorno de la conducta alimentaria (con TCA, el plan no baja solo)
    async esencialTca(atletaId) {
      const [c] = await b.select('cuestionarios', { eq: { atleta_id: atletaId }, cols: 'atleta_id,tca' }).catch(() => []);
      return c?.tca ?? null;
    },
    // (091) La tarjeta de posible errata: «Sí, es correcto» marca esas series como confirmadas (el motor ya no las descarta)
    async esencialConfirmarSeries(pautaId, numeros = []) {
      const filas = await b.select('series', { eq: { sesion_ejercicio_id: pautaId } });
      for (const s of filas.filter((x) => numeros.includes(Number(x.numero)))) await b.update('series', { confirmada: true }, { eq: { id: s.id } });
      return true;
    },
    async ficha(atletaId) {
      // (pulido 4) la ficha y lo suyo se piden a la vez; la foto, que sale de su perfil, a la vez que lo demás
      const [atleta, checkins, pesos, molestias, notas] = await Promise.all([
        (async () => {
          const [ficha] = await b.select('atletas', { eq: { id: atletaId } });
          const fotoDe = ficha?.perfil_id ? (await fotosDePerfiles([ficha.perfil_id])).get(ficha.perfil_id) || null : null;
          return ficha ? { ...ficha, foto: fotoDe } : ficha;
        })(),
        b.select('checkins', { eq: { atleta_id: atletaId }, order: [['semana_inicio', 'desc']], limit: 26 }),
        b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'asc']] }),
        b.select('molestias', { eq: { atleta_id: atletaId }, order: [['semana_inicio', 'desc']], limit: 100 }),
        b.select('notas_coach', { eq: { atleta_id: atletaId }, order: [['creado_en', 'desc']] }),
      ]);
      // (v0.186) las notas de un ejercicio (las del editor) no salen entre las notas de la ficha
      // (v0.201) ni tus temas pendientes de «A quién escribir»: van aparte (los abiertos y los ya hablados)
      return { atleta, checkins, pesos, molestias, notas: (notas || []).filter((n) => !leerNotaEjercicio(n.texto) && !leerPendiente(n.texto)),
        pendientes: pendientesPorAtleta(notas || [], { todos: true })[atletaId] || [] };
    },
    // Lo que tiene puesto este atleta (para que el coach vea de un vistazo cuánto le pide la app y lo mantenga sencillo)
    async funcionesAtleta(atletaId) {
      const [habitos, planes, preguntas, cuestionario, atleta] = await Promise.all([
        b.select('habitos', { eq: { atleta_id: atletaId, activo: true }, cols: 'id' }).catch(() => []),
        api.planesNutricion(atletaId).catch(() => []),
        api.preguntasCheckin(atletaId).catch(() => []),
        api.cuestionario(atletaId).catch(() => null),
        b.select('atletas', { eq: { id: atletaId } }).then((x) => x[0]).catch(() => null),
      ]);
      const hoy = hoyISO();
      return {
        habitos: habitos.length,
        nutricion: planVigente(planes, hoy)?.modo || null,
        conNutricion: atleta?.nutricion !== false,
        preguntas: preguntas.length,
        apartados: atleta?.checkin_apartados ?? null,
        cuestionario: cuestionario?.completado_en ? 'hecho' : cuestionario?.pedido_en ? 'pedido' : 'no',
      };
    },
    // El atleta: solo cómo va con sus pagos (v0.25, migración 021). Sin cobros apuntados (o sin la 021), null
    async miCobro() {
      const r = await b.rpc('mi_cobro', {}).catch(() => null);
      const f = Array.isArray(r) ? r[0] : r;
      if (!f || !f.estado) return null;
      const dia = (x) => (x == null ? null : typeof x === 'string' ? x.slice(0, 10) : x.toISOString?.().slice(0, 10) ?? null);
      return { pagadoHasta: dia(f.pagado_hasta), debe: Number(f.debe) || 0, debeDesde: dia(f.debe_desde), estado: f.estado };
    },
    // ------------------------------------------------------------ coach: cobros (v0.24, solo el coach)
    async cobrosAtleta(atletaId) {
      const [acuerdo, pagos] = await Promise.all([
        b.select('cobros_atletas', { eq: { atleta_id: atletaId } }).then((x) => x[0] || null),
        b.select('pagos', { eq: { atleta_id: atletaId }, order: [['periodo_desde', 'desc']] }),
      ]).catch(falta020);
      return { acuerdo, pagos };
    },
    async guardarAcuerdoCobro(atletaId, campos) {
      const fila = { atleta_id: atletaId, servicio: campos.servicio?.trim() || null, precio_mes: campos.precio_mes ?? null, ciclo: campos.ciclo || 'mensual',
        desde: campos.desde || null, nota: campos.nota?.trim() || null, actualizado_en: new Date().toISOString() };
      return (await b.upsert('cobros_atletas', [fila], 'atleta_id').catch(falta020))[0];
    },
    async guardarPago(fila) {
      const limpio = {
        atleta_id: fila.atleta_id, periodo_desde: fila.periodo_desde, periodo_hasta: fila.periodo_hasta, importe: Number(fila.importe),
        estado: fila.estado || 'pendiente', fecha_pago: fila.estado === 'pagado' ? fila.fecha_pago || hoyISO() : null,
        metodo: fila.metodo || null, nota: fila.nota?.trim() || null,
      };
      if (fila.id) return (await b.update('pagos', limpio, { eq: { id: fila.id } }).catch(falta020))[0];
      return (await b.insert('pagos', [limpio]).catch(falta020))[0];
    },
    async marcarPagado(id, { fecha_pago = hoyISO(), metodo = null } = {}) {
      return (await b.update('pagos', { estado: 'pagado', fecha_pago, ...(metodo ? { metodo } : {}) }, { eq: { id } }))[0];
    },
    async borrarPago(id) {
      return b.delete('pagos', { eq: { id } });
    },
    // Todos los atletas de un vistazo (Cuenta → Cobros): cómo va cada uno y lo cobrado este mes
    async cobrosTodos(hoy = hoyISO()) {
      const [atletas, acuerdos, pagos] = await Promise.all([
        b.select('atletas', { cols: 'id,nombre,estado,perfil_id', order: [['nombre', 'asc']] }).then((xs) => xs.filter((a) => a.perfil_id == null || a.perfil_id !== uid())),
        b.select('cobros_atletas', {}),
        b.select('pagos', {}), // pocos: todos (una deuda vieja o un pago atrasado de hace un año también cuentan)
      ]).catch(falta020);
      const A = Object.fromEntries(acuerdos.map((x) => [x.atleta_id, x]));
      const P = agrupar(pagos, 'atleta_id');
      // Los de baja, solo si aún deben algo
      const filas = atletas.filter((a) => A[a.id] || P[a.id]?.length).map((a) => ({ atleta: a, acuerdo: A[a.id] || null, ...resumenCobros(P[a.id] || [], hoy) }))
        .filter((x) => x.atleta.estado !== 'baja' || x.debe > 0);
      return { filas, cobradoMes: cobradoEnMes(pagos, hoy.slice(0, 7)), cobradoMesAnterior: cobradoEnMes(pagos, sumarMeses(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7)) };
    },
    async crearNota(atletaId, texto) {
      return (await b.insert('notas_coach', [{ atleta_id: atletaId, texto }]))[0];
    },
    async borrarNota(id) {
      return b.delete('notas_coach', { eq: { id } });
    },

    // ------------------------------------------------------------ coach: bandeja de revisión
    // Lo que espera tu respuesta: sesiones hechas y check-ins sin revisar (últimas 4 semanas),
    // comentarios de atletas sin leer y vídeos sin revisar.
    async bandeja(hoy = hoyISO()) {
      const desde = sumarDias(hoy, -28);
      const [sesiones, checkins, comentarios, archivos, atletas] = await Promise.all([
        b.select('sesiones', { eq: { completada: true }, nulo: ['revisada_en'], gte: { fecha_realizada: desde }, order: [['fecha_realizada', 'desc']] }),
        b.select('checkins', { nulo: ['revisado_en'], gte: { semana_inicio: desde }, order: [['semana_inicio', 'desc']] }),
        b.select('comentarios', { eq: { autor: 'atleta' }, nulo: ['leido_en'], order: [['creado_en', 'desc']] }).then((xs) => xs.filter((c) => !c.eliminado_en)),
        b.select('archivos', { nulo: ['revisado_en'], neq: { tipo: 'adjunto' }, order: [['creado_en', 'desc']] }).then((xs) => xs.filter((a) => a.tipo !== 'documento' && a.tipo !== 'audio')),
        api.atletas(),
      ]);
      // (FBE Esencial) quien va por su cuenta no pasa por Revisar: sus sesiones, check-ins y demás no esperan respuesta
      const A = porId(atletas.filter((a) => a.modalidad !== 'por_su_cuenta'));
      // (pulido 4) Lo que sale de esa primera tanda se pide a la vez (antes, una consulta detrás de otra: unas quince
      // esperas seguidas; ahora, dos). Lo que se arma con ello es lo mismo.
      const vids = archivos.map((a) => ({ ...a, atleta: A[a.atleta_id] || null })).filter((a) => a.atleta);
      const [
        [semanas, bloques], [pautas, series], molestias, sesionesAdj, preguntas, deVideos, deRecetas, comunidad, deTareas, audiosMsg, previosCk,
      ] = await Promise.all([
        (async () => {
          const semanas = porId(await b.select('semanas', { in: { id: unicos(sesiones.map((s) => s.semana_id)) } }));
          const bloques = porId(await b.select('bloques', { in: { id: unicos(Object.values(semanas).map((w) => w.bloque_id)) } }));
          return [semanas, bloques];
        })(),
        (async () => {
          const pautas = await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) } });
          const series = await b.select('series', { in: { sesion_ejercicio_id: pautas.map((p) => p.id) } });
          return [pautas, series];
        })(),
        checkins.length ? b.select('molestias', { in: { atleta_id: unicos(checkins.map((c) => c.atleta_id)) }, gte: { semana_inicio: desde } }) : [],
        b.select('sesiones', { in: { id: unicos(comentarios.map((c) => c.sesion_id)).filter((id) => !sesiones.some((s) => s.id === id)) } }).then(porId),
        // Las preguntas del coach que se han respondido en esos check-ins
        checkins.some((c) => c.respuestas) ? b.select('preguntas_checkin', {}).catch(() => []).then(porId) : {},
        // (v0.57) los vídeos, con su ejercicio, su serie y su corrección (para «Revisar seguidos»)
        (async () => {
          // (v0.61) de todos los que van con un ejercicio de una sesión: su sesión y su orden en ella (para «Revisar la sesión»)
          const seIds = unicos(vids.filter((a) => a.sesion_ejercicio_id).map((a) => a.sesion_ejercicio_id));
          const [PA, extra, autos] = await Promise.all([
            seIds.length ? b.select('sesion_ejercicios', { in: { id: seIds }, cols: 'id,ejercicio_id,sesion_id,orden' }).catch(() => []).then(porId) : {},
            api.extrasVideos(vids),
            // (v0.59, 037) y lo que nota el atleta (su valoración al enviarlo)
            api.autoevaluaciones(vids.filter((a) => a.tipo === 'video_tecnica').map((a) => a.id)).catch(() => ({})),
          ]);
          const sIds = unicos(Object.values(PA).map((x) => x.sesion_id).filter(Boolean));
          const ejDe = (a) => a.ejercicio_id || PA[a.sesion_ejercicio_id]?.ejercicio_id || null;
          const ejIds = unicos(vids.map(ejDe));
          const [SV, EJ] = await Promise.all([
            sIds.length ? b.select('sesiones', { in: { id: sIds }, cols: 'id,nombre,fecha_realizada' }).catch(() => []).then(porId) : {},
            ejIds.length ? b.select('ejercicios', { in: { id: ejIds }, cols: 'id,nombre,grupos_musculares,tipo' }).catch(() => []).then(porId) : {},
          ]);
          return { PA, SV, EJ, extra, autos, ejDe };
        })(),
        // Recetas que un atleta pide cambiar (v0.26; sin la migración 022, ninguna)
        (async () => {
          const cambios = await b.select('recetas_atleta', { nonulo: ['cambio_pedido_en'], order: [['cambio_pedido_en', 'desc']] }).catch(() => []);
          const R = cambios.length ? porId(await b.select('recetas', { in: { id: unicos(cambios.map((c) => c.receta_id)) }, cols: 'id,nombre,foto_mini' })) : {};
          return { cambios, R };
        })(),
        // Avisos de la comunidad (v0.43; sin la migración 027, ninguno)
        api.reportesComunidad().catch(() => []),
        // Tareas hechas por revisar (v0.48; sin la migración 030, ninguna)
        (async () => {
          const tareas = await b.select('tareas', { nonulo: ['hecha_en'], nulo: ['revisada_en'], order: [['hecha_en', 'desc']] }).catch(() => []);
          const ejT = unicos(tareas.map((t) => t.ejercicio_id));
          const arT = unicos(tareas.map((t) => t.archivo_id));
          const [EJ, AR] = await Promise.all([
            ejT.length ? b.select('ejercicios', { in: { id: ejT }, cols: 'id,nombre' }).then(porId).catch(() => ({})) : {},
            arT.length ? b.select('archivos', { in: { id: arT } }).then(porId).catch(() => ({})) : {},
          ]);
          return { tareas, EJ, AR };
        })(),
        // (v0.196) las notas de voz de los mensajes sin leer (para oírlas en la tarjeta)
        (async () => {
          const ids = unicos(comentarios.map((c) => c.archivo_id).filter(Boolean));
          if (!ids.length) return {};
          const xs = await b.select('archivos', { in: { id: ids } }).catch(() => []);
          return Object.fromEntries(xs.filter((x) => x.tipo === 'audio').map((x) => [x.id, { id: x.id, ruta: x.ruta, duracion_seg: x.duracion_seg ?? null, onda: x.onda || null, mime: x.mime || null }]));
        })(),
        // (v0.195) el check-in anterior de cada uno (para ver qué ha cambiado sin abrir su ficha)
        checkins.length ? b.select('checkins', { in: { atleta_id: unicos(checkins.map((c) => c.atleta_id)) }, gte: { semana_inicio: sumarDias(desde, -35) }, order: [['semana_inicio', 'desc']] }).catch(() => []) : [],
      ]);
      const seriesPorPauta = agrupar(series, 'sesion_ejercicio_id');
      const pautasPorSesion = agrupar(pautas, 'sesion_id');
      const todasSesiones = { ...porId(sesiones), ...sesionesAdj };
      const items = {
        sesiones: sesiones.map((s) => {
          const w = semanas[s.semana_id];
          const atletaId = bloques[w?.bloque_id]?.atleta_id;
          const ps = pautasPorSesion[s.id] || [];
          const hechas = ps.flatMap((p) => seriesPorPauta[p.id] || []);
          return {
            ...s, semana: w || null, atleta: A[atletaId] || null,
            series: { hechas: hechas.length, pautadas: ps.reduce((t, p) => t + p.series, 0) },
            rpeMax: Math.max(0, ...hechas.map((x) => Number(x.rpe) || 0)) || null,
            cortas: ps.filter((p) => (seriesPorPauta[p.id] || []).some((x) => p.reps_min != null && x.reps < p.reps_min)).length,
          };
        }).filter((s) => s.atleta),
        checkins: checkins.map((c) => ({ ...c, atleta: A[c.atleta_id] || null, molestias: molestias.filter((m) => m.atleta_id === c.atleta_id && m.semana_inicio === c.semana_inicio && m.intensidad > 0),
          respuestasLeidas: respuestasDe(c, preguntas), anterior: previosCk.find((x) => x.atleta_id === c.atleta_id && x.semana_inicio < c.semana_inicio) || null })).filter((c) => c.atleta),
        comentarios: comentarios.map((c) => ({ ...c, atleta: A[c.atleta_id] || null, sesion: c.sesion_id ? todasSesiones[c.sesion_id] || null : null,
          audio: c.archivo_id && audiosMsg[c.archivo_id] ? audiosMsg[c.archivo_id] : null })).filter((c) => c.atleta),
        archivos: vids,
        recetas: [],
      };
      {
        const { PA, SV, EJ, extra, autos, ejDe } = deVideos;
        items.archivos = vids.map((a) => {
          const pa = a.sesion_ejercicio_id ? PA[a.sesion_ejercicio_id] || null : null;
          const se = pa?.sesion_id ? SV[pa.sesion_id] || null : null;
          return { ...a, ejercicio: EJ[ejDe(a)] || null, serie: extra.series[a.id] || null, revision: extra.revisiones[a.id] || null, autoevaluacion: autos[a.id] || null,
            pauta: pa ? { sesion_id: pa.sesion_id, orden: pa.orden } : null, sesionVideo: se ? { id: se.id, nombre: se.nombre, fecha: se.fecha_realizada || a.fecha } : null };
        });
      }
      {
        const { cambios, R } = deRecetas;
        if (cambios.length) items.recetas = cambios.map((c) => ({ ...c, receta: R[c.receta_id] || null, atleta: A[c.atleta_id] || null })).filter((c) => c.atleta && c.receta);
      }
      items.comunidad = comunidad;
      // (076) los objetivos que proponen los atletas y esperan respuesta
      items.objetivos = (await api.propuestasPendientes().catch(() => [])).map((x) => ({ ...x, atleta: A[x.atleta_id] || null })).filter((x) => x.atleta);
      {
        const { tareas, EJ, AR } = deTareas;
        items.tareas = tareas.map((t) => ({ ...t, atleta: A[t.atleta_id] || null, ejercicio: EJ[t.ejercicio_id] || null, archivo: AR[t.archivo_id] || null })).filter((t) => t.atleta);
      }
      // Los mensajes cuentan por conversación (como se ven en Revisar), no uno a uno
      const hilo = (c) => c.sesion_id || c.checkin_id || c.archivo_id || `general-${c.atleta_id}`;
      const unicosHilos = [...new Map(items.comentarios.map((c) => [hilo(c), c])).values()];
      const porAtleta = {};
      for (const lista of [items.sesiones, items.checkins, unicosHilos, items.archivos, items.recetas, items.tareas, items.objetivos]) for (const x of lista) porAtleta[x.atleta.id] = (porAtleta[x.atleta.id] || 0) + 1;
      return { ...items, total: items.sesiones.length + items.checkins.length + unicosHilos.length + items.archivos.length + items.recetas.length + items.comunidad.length + items.tareas.length + items.objetivos.length, porAtleta };
    },
    async marcarRevisado(tipo, id, revisado = true) {
      const [tabla, col] = REVISION[tipo];
      return (await b.update(tabla, { [col]: revisado ? new Date().toISOString() : null }, { eq: { id } }))[0];
    },

    // ------------------------------------------------------------ coach: programar
    async bloqueCompleto(bloqueId) {
      // (pulido 4) el bloque y sus semanas, a la vez (una espera menos al abrir el editor)
      const [[bloque], semanas] = await Promise.all([
        b.select('bloques', { eq: { id: bloqueId } }),
        b.select('semanas', { eq: { bloque_id: bloqueId }, order: [['numero', 'asc']] }),
      ]);
      if (!bloque) throw new Error('No se encuentra el bloque.');
      const sesiones = await b.select('sesiones', { in: { semana_id: semanas.map((s) => s.id) }, order: [['orden', 'asc']] });
      const pautas = await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((s) => s.id) }, order: [['orden', 'asc']] });
      const series = bloque.es_plantilla ? [] : await b.select('series', { in: { sesion_ejercicio_id: pautas.map((p) => p.id) }, order: [['numero', 'asc']] });
      return {
        bloque, semanas,
        sesiones: agrupar(sesiones, 'semana_id'),
        pautas: agrupar(pautas, 'sesion_id'),
        series: agrupar(series, 'sesion_ejercicio_id'),
      };
    },
    async bloquesDe(atletaId) {
      return b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, order: [['fecha_inicio', 'desc'], ['numero', 'desc']] });
    },
    async plantillas() {
      return b.select('bloques', { eq: { es_plantilla: true }, order: [['nombre', 'asc']] });
    },
    // (3/12/2026, capítulo de selección) Los movimientos básicos que le faltan a cada plantilla (en api-equipo.js, fuera del arranque)
    async faltanEnPlantillas(ids = []) { return (await import('./api-equipo.js')).faltanEnPlantillas(api, b, ids); },
    async resumenDePlantillas(ids = []) { return (await import('./api-equipo.js')).resumenDePlantillas(api, b, ids); },
    // (pulido 3.5) La biblioteca de ejercicios (unos 385 kB con sus instrucciones) se guarda en el dispositivo y solo
    // se vuelve a bajar cuando cambia: con la migración 048, la base da una huella de su contenido (una respuesta de
    // unas letras) y, si es la de lo guardado, no se baja nada. Sin la migración, se baja entera como hasta ahora.
    async biblioteca() {
      const entera = () => b.select('ejercicios', { order: [['nombre', 'asc']] });
      const yo = uid();
      if (!yo || con048 === false) return entera();
      let huella;
      try { huella = await b.rpc('biblioteca_huella'); con048 = true; } catch (e) { if (!falta048(e)) throw e; con048 = false; return entera(); }
      const copias = (filas) => filas.map((x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x))));
      if (bibliotecaGuardada && bibliotecaGuardada.de === yo && bibliotecaGuardada.huella === huella) return copias(bibliotecaGuardada.filas);
      // (la base del navegador solo se abre si hay nota de que se guardó: la primera vez no hay nada que leer)
      let nota = null; try { nota = localStorage.getItem(NOTA_BIBLIOTECA); } catch { /* sin almacenamiento */ }
      const delMovil = nota === yo ? await copiaDelMovil().leer(yo, CLAVE_BIBLIOTECA).catch(() => null) : null;
      if (delMovil?.datos?.huella === huella && Array.isArray(delMovil.datos.filas)) {
        bibliotecaGuardada = { de: yo, huella, filas: delMovil.datos.filas };
        return copias(bibliotecaGuardada.filas);
      }
      const filas = await entera();
      // (si cambiara justo entre la huella y la descarga, la huella siguiente ya no coincide y se vuelve a bajar)
      if (uid() === yo) {
        bibliotecaGuardada = { de: yo, huella, filas };
        copiaDelMovil().guardar(yo, CLAVE_BIBLIOTECA, { huella, filas }).then((ok) => { if (ok) { try { localStorage.setItem(NOTA_BIBLIOTECA, yo); } catch { /* */ } } }, () => {});
      }
      return copias(filas);
    },
    async ejerciciosPorIds(ids) {
      return ids.length ? b.select('ejercicios', { in: { id: ids } }) : [];
    },
    async crear(tabla, fila) { return (await b.insert(tabla, [fila]))[0]; },
    async actualizar(tabla, id, cambios) { return (await b.update(tabla, cambios, { eq: { id } }))[0]; },
    // Pauta serie a serie (migración 024): con detalle, el resumen de siempre sale de él; sin él (null), se deja el
    // resumen como está y vuelven las series iguales. Devuelve los cambios guardados.
    async guardarDetalle(pautaId, detalle) {
      const d = detalle == null ? null : limpiarDetalle(detalle);
      if (detalle != null && !d) throw new Error('Revisa las series: reps entre 0 y 1000, kilos entre 0 y 9999 y RPE entre 1 y 10.');
      const cambios = d ? { series_detalle: d, ...agregadosDetalle(d), backoff_pct: null } : { series_detalle: null };
      await b.update('sesion_ejercicios', cambios, { eq: { id: pautaId } }).catch(falta024);
      return cambios;
    },
    async borrar(tabla, id) { return b.delete(tabla, { eq: { id } }); },
    // Deja las semanas de un bloque seguidas desde la 1 (y, con fecha de inicio, una por semana desde ella)
    async renumerarSemanas(bloqueId) {
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId } });
      const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, order: [['numero', 'asc']] });
      for (const [i, w] of semanas.entries()) {
        const cambios = { numero: i + 1, ...(bloque?.fecha_inicio ? { fecha_inicio: sumarDias(bloque.fecha_inicio, 7 * i) } : {}) };
        if (cambios.numero !== w.numero || (cambios.fecha_inicio && cambios.fecha_inicio !== w.fecha_inicio)) await b.update('semanas', cambios, { eq: { id: w.id } });
      }
    },
    // Borrar una semana de un bloque: las de después suben un puesto (la 4 pasa a ser la 3) y una semana antes,
    // para que el bloque siga siendo seguido (antes, al borrar las 3 primeras, la que quedaba seguía siendo la «semana 4»)
    async borrarSemana(semanaId) {
      const [s] = await b.select('semanas', { eq: { id: semanaId } });
      await b.delete('semanas', { eq: { id: semanaId } });
      if (!s) return [];
      const despues = (await b.select('semanas', { eq: { bloque_id: s.bloque_id }, order: [['numero', 'asc']] })).filter((w) => w.numero > s.numero);
      const movidas = [];
      for (const w of despues) {
        const [x] = await b.update('semanas', { numero: w.numero - 1, ...(w.fecha_inicio ? { fecha_inicio: sumarDias(w.fecha_inicio, -7) } : {}) }, { eq: { id: w.id } });
        movidas.push(x);
      }
      return movidas;
    },

    // Variantes de material (v0.30): los ejercicios de los bloques en marcha o por empezar cuya variante nombra un
    // material distinto del ejercicio («Press militar sentado con mancuernas», variante «En máquina»). Uno por bloque,
    // ejercicio y variante (se repite en cada semana), con las propuestas de la biblioteca.
    async variantesPorRevisar() {
      const [bloques, atletas, biblioteca] = await Promise.all([
        b.select('bloques', { eq: { es_plantilla: false }, in: { estado: ['planificado', 'activo', 'ajustado'] } }),
        api.atletas(),
        api.biblioteca(),
      ]);
      const A = porId(atletas), E = porId(biblioteca);
      const vivos = bloques.filter((x) => A[x.atleta_id] && A[x.atleta_id].estado !== 'baja');
      if (!vivos.length) return [];
      // (pulido 3.3) solo las columnas que hacen falta: las pautas enteras de todos los bloques vivos eran 430 kB
      const semanas = await b.select('semanas', { in: { bloque_id: vivos.map((x) => x.id) }, cols: 'id,bloque_id' });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id,semana_id,nombre' }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, nonulo: ['variante'], cols: 'id,sesion_id,ejercicio_id,variante' }) : [];
      const S = porId(sesiones), W = porId(semanas), B = porId(vivos);
      const grupos = new Map();
      for (const p of pautas) {
        const ej = E[p.ejercicio_id];
        const r = ej && revisarVariante(ej, p.variante, biblioteca);
        if (!r) continue;
        const bloque = B[W[S[p.sesion_id]?.semana_id]?.bloque_id];
        if (!bloque) continue;
        const clave = `${bloque.id}|${ej.id}|${p.variante}`;
        if (!grupos.has(clave)) grupos.set(clave, { clave, atleta: A[bloque.atleta_id], bloque, ejercicio: ej, variante: p.variante, revision: r, pautas: 0, sesion: S[p.sesion_id]?.nombre || null });
        grupos.get(clave).pautas++;
      }
      return [...grupos.values()].sort((x, y) => x.atleta.nombre.localeCompare(y.atleta.nombre, 'es') || x.ejercicio.nombre.localeCompare(y.ejercicio.nombre, 'es'));
    },
    // Cambia en todo el bloque (todas las semanas) el ejercicio con esa variante: por el ejercicio que cuadra (lo ya
    // registrado pasa a él, que es el que se hizo) y la variante sin el material; o, sin ejercicio nuevo, quita la variante.
    async corregirVariante({ bloqueId, ejercicioId, variante, nuevoEjercicioId = null }) {
      // Un bloque cerrado es historia: no se le cambia nada de golpe
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId }, cols: 'id,estado' });
      if (!bloque) throw new Error('No se encuentra el bloque.');
      if (['finalizado', 'cancelado'].includes(bloque.estado)) throw new Error('Ese bloque ya está cerrado: cámbialo a mano si hace falta.');
      const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, cols: 'id' });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id' }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, eq: { ejercicio_id: ejercicioId, variante }, cols: 'id' }) : [];
      if (!pautas.length) return 0;
      const cambios = nuevoEjercicioId ? { ejercicio_id: nuevoEjercicioId, variante: varianteSinMaterial(variante) } : { variante: null };
      const ids = pautas.map((p) => p.id);
      await b.update('sesion_ejercicios', cambios, { in: { id: ids } });
      // Los vídeos de esas series pasan también al ejercicio nuevo (si no, en su diario saldrían con el viejo)
      if (nuevoEjercicioId) await b.update('archivos', { ejercicio_id: nuevoEjercicioId }, { in: { sesion_ejercicio_id: ids }, eq: { ejercicio_id: ejercicioId } }).catch(() => {});
      return pautas.length;
    },

    // Copia una semana (sesiones y prescripción) a un bloque, con progresión opcional.
    // conNota: al copiar un bloque entero (plantillas) la nota de cada semana va con ella; al duplicar una semana, no
    // destinoId: copiar dentro de una semana que ya existe (vacía) en lugar de crear otra
    // sinCarrera (v0.218): sin las carreras (a quien le va la carrera por calendario: le llegan de su plan)
    async copiarSemana(semanaId, { bloque_id, numero, fecha_inicio = null, progresion = {}, programacion = 'en_programacion', conNota = false, destinoId = null, sinCarrera = false }) {
      const [origen] = await b.select('semanas', { eq: { id: semanaId } });
      let nueva;
      if (destinoId) {
        [nueva] = await b.select('semanas', { eq: { id: destinoId } });
        // Se rellena en borrador (aunque estuviera publicada vacía) y conserva su foco; si ya era de descarga, se
        // prepara como descarga
        const cambios = { ...(!nueva.foco && origen.foco ? { foco: origen.foco } : {}), ...(nueva.programacion === 'programada' ? { programacion: 'en_programacion' } : {}) };
        if (Object.keys(cambios).length) [nueva] = await b.update('semanas', cambios, { eq: { id: destinoId } });
      } else {
        [nueva] = await b.insert('semanas', [{ bloque_id, numero, foco: focoSemana(origen.foco), fecha_inicio, nota_coach: conNota ? origen.nota_coach ?? null : null, programacion }]);
      }
      const sesiones = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'asc']] });
      const opciones = opcionesDe(progresion);
      const fijos = new Set(progresion.fijos || []);
      const descarga = !!progresion.descarga || (!!destinoId && nueva.foco === 'descarga');
      if (descarga) [nueva] = await b.update('semanas', { foco: 'descarga' }, { eq: { id: nueva.id } });
      // El nombre de cada ejercicio, para el salto de carga (barra, mancuernas, máquina)
      const todas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'ejercicio_id' }) : [];
      const ids = unicos(todas.map((x) => x.ejercicio_id));
      const ejsCopia = ids.length ? Object.fromEntries((await b.select('ejercicios', { in: { id: ids }, cols: 'id,nombre,tipo' })).map((e) => [e.id, e])) : {};
      const nombres = Object.fromEntries(Object.values(ejsCopia).map((e) => [e.id, e.nombre]));
      // (4/12/2026, capítulo de periodización, punto 10) con una de las progresiones del bloque de un toque, la suya
      const tipoProg = progresion.tipo || null;
      const { pautaSiguiente } = tipoProg ? await import('../logica/bloque-toque.js') : {};
      const paresMusica = [];  // (072) la música de cada sesión, con ella
      for (const s of sesiones) {
        if (sinCarrera && esCarrera(s)) continue;
        const [copiaSesion] = await b.insert('sesiones', [{ semana_id: nueva.id, orden: s.orden, nombre: s.nombre, tipo: s.tipo, intencion: s.intencion, dinamica: s.dinamica, cardio: s.cardio ?? null, ...(s.video_url ? { video_url: s.video_url, video_titulo: s.video_titulo ?? null } : {}) }]);  // (059) y su vídeo
        paresMusica.push([s.id, copiaSesion.id]);
        const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: s.id }, order: [['orden', 'asc']] });
        if (!pautas.length) continue;
        await b.insert('sesion_ejercicios', pautas.map((p) => {
          // (series_detalle solo si la base lo tiene: sin la 024, la fila no trae la columna y no se manda)
          const campos = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null]));
          // (v0.186) los ejercicios con candado pasan tal cual: ni progresan ni se descargan
          const f = fijos.has(p.ejercicio_id) ? campos : tipoProg ? pautaSiguiente(campos, { tipo: tipoProg, paso: progresion.paso || 1, ejercicio: ejsCopia[p.ejercicio_id] || {}, descarga })
            : progresarPauta(campos, opciones, { nombre: nombres[p.ejercicio_id] || '', descarga });
          f.sesion_id = copiaSesion.id;
          return f;
        }));
      }
      await api.copiarMusica(paresMusica);
      return nueva;
    },
    // Duplica una semana con progresión: en la siguiente si está vacía (los bloques nacen con sus semanas creadas),
    // y si no, en una semana nueva al final
    // (v0.218) A quien le va la carrera por calendario, las carreras no se copian (le llegan de su plan, cada semana), y la
    // siguiente cuenta como vacía si solo tiene carreras sin hacer de antes (se quitan: en borrador, el atleta no las veía)
    async duplicarSemana(semanaId, progresion = {}) {
      const [origen] = await b.select('semanas', { eq: { id: semanaId } });
      const hermanas = await b.select('semanas', { eq: { bloque_id: origen.bloque_id } });
      const [bl] = await b.select('bloques', { eq: { id: origen.bloque_id }, cols: 'id,atleta_id,es_plantilla' }).catch(() => []);
      const sinCarrera = !!bl?.atleta_id && !bl.es_plantilla && (await ritmoDe(bl.atleta_id)).carril;
      const siguiente = hermanas.find((w) => w.numero === origen.numero + 1);
      if (siguiente) {
        const ya = await b.select('sesiones', { eq: { semana_id: siguiente.id }, cols: 'id,tipo,cardio,completada' });
        const carreras = sinCarrera && siguiente.programacion !== 'programada' ? ya.filter((x) => esCarrera(x) && !x.completada) : [];
        if (ya.length === carreras.length) {
          if (carreras.length) await b.delete('sesiones', { in: { id: carreras.map((x) => x.id) } });
          return api.copiarSemana(semanaId, { bloque_id: origen.bloque_id, numero: siguiente.numero, progresion, destinoId: siguiente.id, sinCarrera });
        }
      }
      const numero = Math.max(...hermanas.map((s) => s.numero)) + 1;
      const ultima = hermanas.sort((x, y) => y.numero - x.numero)[0];
      return api.copiarSemana(semanaId, {
        bloque_id: origen.bloque_id, numero, progresion,
        fecha_inicio: ultima.fecha_inicio ? sumarDias(ultima.fecha_inicio, 7) : null, sinCarrera,
      });
    },
    // Preparar varias semanas de un golpe (el mes): cada una sale de la anterior con su progresión, en borrador.
    // opciones: { n: 1-4, kg, rpe, rir, reps, descargaUltima, tipo (una progresión del bloque de un toque) }. Devuelve las
    // semanas nuevas, en orden.
    async prepararSemanas(semanaId, { n = 1, descargaUltima = false, ...progresion } = {}) {
      const total = Math.max(1, Math.min(4, Math.round(Number(n) || 1)));
      const nuevas = [];
      let origen = semanaId;
      for (let i = 1; i <= total; i++) {
        const nueva = await api.duplicarSemana(origen, { ...progresion, paso: i, descarga: descargaUltima && i === total });
        nuevas.push(nueva);
        origen = nueva.id;
      }
      return nuevas;
    },
    // (v0.218) al publicar a quien le va la carrera por calendario, sus carreras de esta semana, al día (si se acaba de
    // publicar el microciclo siguiente, las que aún no tenga)
    async publicarSemana(semanaId, publicar = true) {
      const r = (await b.update('semanas', { programacion: publicar ? 'programada' : 'en_programacion' }, { eq: { id: semanaId } }))[0];
      if (publicar && r?.bloque_id) {
        const [bl] = await b.select('bloques', { eq: { id: r.bloque_id }, cols: 'id,atleta_id,es_plantilla' }).catch(() => []);
        if (bl?.atleta_id && !bl.es_plantilla) await api.carreraAlDia(bl.atleta_id).catch(() => null);
      }
      return r;
    },
    // Copia un bloque entero: para un atleta (desde plantilla o bloque anterior) o como plantilla nueva.
    async copiarBloque(origenId, { atleta_id = null, fecha_inicio = null, numero = null, nombre = null }) {
      fecha_inicio = fecha_inicio ? lunesDe(fecha_inicio) : null;
      const [origen] = await b.select('bloques', { eq: { id: origenId } });
      const esPlantilla = !atleta_id;
      let n = numero;
      if (!esPlantilla && n == null) {
        const previos = await api.bloquesDe(atleta_id);
        n = Math.max(0, ...previos.map((x) => x.numero || 0)) + 1;
      }
      const [nuevo] = await b.insert('bloques', [{
        atleta_id, es_plantilla: esPlantilla, numero: esPlantilla ? null : n, nombre: nombre || origen.nombre,
        foco: origen.foco, objetivo: origen.objetivo, descripcion: origen.descripcion,
        fecha_inicio: esPlantilla ? null : fecha_inicio, estado: 'planificado',
      }]);
      const semanas = await b.select('semanas', { eq: { bloque_id: origenId }, order: [['numero', 'asc']] });
      // (v0.218) a quien le va la carrera por calendario, sin las carreras: le llegan de su plan
      const sinCarrera = !esPlantilla && !!atleta_id && (await ritmoDe(atleta_id)).carril;
      for (const s of semanas) {
        await api.copiarSemana(s.id, {
          bloque_id: nuevo.id, numero: s.numero,
          fecha_inicio: !esPlantilla && fecha_inicio ? sumarDias(fecha_inicio, (s.numero - 1) * 7) : null,
          programacion: esPlantilla ? 'no_iniciada' : 'en_programacion',
          conNota: true, sinCarrera,
        });
      }
      await api.copiarMusica([], origenId, nuevo.id);  // (072) y la del bloque
      return nuevo;
    },
    // Una plantilla a varios atletas a la vez: un bloque (en borrador) para cada uno, uno detrás de otro
    async asignarPlantilla(plantillaId, atletaIds, fecha_inicio, alAvanzar = null) {
      const res = [];
      for (const atleta_id of atletaIds) {
        try { res.push({ atleta_id, ok: true, bloque: await api.copiarBloque(plantillaId, { atleta_id, fecha_inicio }) }); }
        catch (e) { res.push({ atleta_id, ok: false, error: e.message }); }
        alAvanzar?.(res.length);
      }
      return res;
    },
    async nuevoBloque(atletaId, { nombre, foco = null, objetivo = null, fecha_inicio, semanas = 4, sesionesPorSemana = 3 }) {
      fecha_inicio = fecha_inicio ? lunesDe(fecha_inicio) : null; // las semanas van de lunes a domingo
      const previos = await api.bloquesDe(atletaId);
      const numero = Math.max(0, ...previos.map((x) => x.numero || 0)) + 1;
      const [bloque] = await b.insert('bloques', [{ atleta_id: atletaId, numero, nombre, foco, objetivo, fecha_inicio, estado: 'planificado' }]);
      for (let i = 1; i <= semanas; i++) {
        const [s] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: i, foco: focoSemana(foco), fecha_inicio: fecha_inicio ? sumarDias(fecha_inicio, (i - 1) * 7) : null, programacion: 'en_programacion' }]);
        if (i === 1) {
          await b.insert('sesiones', Array.from({ length: sesionesPorSemana }, (_, k) => ({ semana_id: s.id, orden: k + 1, nombre: `Día ${k + 1}` })));
        }
      }
      return bloque;
    },
    async nuevaPlantilla({ nombre, foco = null, semanas = 4, sesionesPorSemana = 3 }) {
      const [bloque] = await b.insert('bloques', [{ es_plantilla: true, atleta_id: null, nombre, foco, estado: 'planificado' }]);
      for (let i = 1; i <= semanas; i++) {
        const [s] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: i, foco: focoSemana(foco), programacion: 'no_iniciada' }]);
        if (i === 1) await b.insert('sesiones', Array.from({ length: sesionesPorSemana }, (_, k) => ({ semana_id: s.id, orden: k + 1, nombre: `Día ${k + 1}` })));
      }
      return bloque;
    },
    async nuevaSemana(bloqueId) {
      const hermanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, order: [['numero', 'desc']] });
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId } });
      const ultima = hermanas[0];
      return (await b.insert('semanas', [{
        bloque_id: bloqueId, numero: (ultima?.numero || 0) + 1, foco: ultima?.foco ?? focoSemana(bloque.foco),
        fecha_inicio: ultima?.fecha_inicio ? sumarDias(ultima.fecha_inicio, 7) : bloque.fecha_inicio,
        programacion: bloque.es_plantilla ? 'no_iniciada' : 'en_programacion',
      }]))[0];
    },
    async nuevaSesion(semanaId) {
      const ss = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'desc']], limit: 1 });
      const orden = (ss[0]?.orden || 0) + 1;
      return (await b.insert('sesiones', [{ semana_id: semanaId, orden, nombre: `Día ${orden}` }]))[0];
    },
    async nuevaPauta(sesionId, ejercicioId, base = {}) {
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      return (await b.insert('sesion_ejercicios', [{
        sesion_id: sesionId, ejercicio_id: ejercicioId, orden: (ps[0]?.orden || 0) + 1,
        prioridad: 'media', series: 3, reps_min: 8, reps_max: 10, rir_objetivo: 2, descanso_seg: 120, ...base,
      }]))[0];
    },
    // Cambiar el lunes en que empieza un bloque mueve con él todas sus semanas
    async cambiarInicioBloque(bloqueId, fecha) {
      const lunes = fecha ? lunesDe(fecha) : null;
      const [bloque] = await b.update('bloques', { fecha_inicio: lunes }, { eq: { id: bloqueId } });
      if (lunes) {
        const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId } });
        await Promise.all(semanas.map((w) => b.update('semanas', { fecha_inicio: sumarDias(lunes, (w.numero - 1) * 7) }, { eq: { id: w.id } })));
      }
      return bloque;
    },
    async activarBloque(bloqueId, atletaId) {
      const otros = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, in: { estado: ['activo', 'ajustado'] } });
      for (const o of otros) if (o.id !== bloqueId) await b.update('bloques', { estado: 'finalizado' }, { eq: { id: o.id } });
      return (await b.update('bloques', { estado: 'activo' }, { eq: { id: bloqueId } }))[0];
    },
    // (v0.184) varios ejercicios de una vez, cada uno con sus valores de partida: [{ ejercicio_id, ...base }]
    async nuevasPautas(sesionId, lista = []) {
      if (!lista.length) return [];
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const desde = ps[0]?.orden || 0;
      return b.insert('sesion_ejercicios', lista.slice(0, 20).map((x, i) => ({
        sesion_id: sesionId, orden: desde + i + 1, prioridad: 'media', series: 3, reps_min: 8, reps_max: 10, rir_objetivo: 2, descanso_seg: 120, ...x,
      })));
    },
    // (v0.184) el orden de los ejercicios de una sesion (o de las sesiones de una semana), tal como llega
    async ordenarPautas(sesionId, ids = []) {
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']] });
      const pos = Object.fromEntries(ids.map((id, k) => [id, k + 1]));
      const resto = pautas.filter((p) => !(p.id in pos));
      resto.forEach((p, k) => { pos[p.id] = ids.length + k + 1; });
      await Promise.all(pautas.map((p) => (p.orden !== pos[p.id] ? b.update('sesion_ejercicios', { orden: pos[p.id] }, { eq: { id: p.id } }) : null)));
    },
    async ordenarSesiones(semanaId, ids = []) {
      const sesiones = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'asc']] });
      const pos = Object.fromEntries(ids.map((id, k) => [id, k + 1]));
      sesiones.filter((x) => !(x.id in pos)).forEach((x, k) => { pos[x.id] = ids.length + k + 1; });
      // La base no deja dos sesiones de una semana con el mismo orden (unique (semana_id, orden)): las que cambian pasan
      // primero a un puesto de paso, lejos de los de verdad, y despues a su sitio, una a una
      const cambian = sesiones.filter((x) => x.orden !== pos[x.id]);
      const paso = Math.max(1000, ...sesiones.map((x) => x.orden || 0)) + 1;
      for (const [k, x] of cambian.entries()) await b.update('sesiones', { orden: paso + k }, { eq: { id: x.id } });
      for (const x of cambian) await b.update('sesiones', { orden: pos[x.id] }, { eq: { id: x.id } });
    },
    // (v0.184) el mismo ejercicio otra vez, justo debajo, con su prescripcion
    async duplicarPauta(pautaId) {
      const [p] = await b.select('sesion_ejercicios', { eq: { id: pautaId } });
      if (!p) return null;
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: p.sesion_id }, order: [['orden', 'asc']] });
      const fila = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null]));
      const [copia] = await b.insert('sesion_ejercicios', [{ ...fila, sesion_id: p.sesion_id, orden: pautas.length + 1 }]);
      const ids = pautas.map((x) => x.id);
      ids.splice(ids.indexOf(pautaId) + 1, 0, copia.id);
      await api.ordenarPautas(p.sesion_id, ids);
      return copia;
    },
    // (v0.184) una sesion entera (con sus ejercicios, su cardio, su video y su musica) a otra semana del bloque, o a la
    // suya («(copia)»). Tal cual, sin progresion; lo registrado no se copia.
    async copiarSesion(sesionId, semanaDestinoId) {
      const [s] = await b.select('sesiones', { eq: { id: sesionId } });
      if (!s) return null;
      const ss = await b.select('sesiones', { eq: { semana_id: semanaDestinoId }, order: [['orden', 'desc']], limit: 1 });
      const misma = s.semana_id === semanaDestinoId;
      const [copia] = await b.insert('sesiones', [{ semana_id: semanaDestinoId, orden: (ss[0]?.orden || 0) + 1, nombre: misma ? `${s.nombre} (copia)`.slice(0, 80) : s.nombre, tipo: s.tipo, intencion: s.intencion, dinamica: s.dinamica, cardio: s.cardio ?? null, ...(s.video_url ? { video_url: s.video_url, video_titulo: s.video_titulo ?? null } : {}) }]);
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: s.id }, order: [['orden', 'asc']] });
      if (pautas.length) {
        await b.insert('sesion_ejercicios', pautas.map((p) => ({ ...Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null])), sesion_id: copia.id })));
      }
      await api.copiarMusica([[s.id, copia.id]]);
      return copia;
    },
    // (v0.206) su ritmo: entrenos y duración media de las 4 últimas semanas frente a las 4 de antes
    async ritmoEntreno(atletaId, hoy = hoyISO()) {
      const [{ ritmoEntrenos }, entrenos] = await Promise.all([logicaActividad(), api.entrenamientos(atletaId)]);
      return ritmoEntrenos(entrenos, hoy);
    },
    // (v0.186) cuantos comentarios escribio el atleta en cada sesion: { sesionId: n }
    // (v0.205) las sesiones a las que ya le has escrito algo en su hilo (Registro: «Ya le has escrito»)
    async sesionesConTuyo(atletaId, ids = []) {
      if (!ids.length) return new Set();
      const filas = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, in: { sesion_id: ids }, cols: 'sesion_id,eliminado_en' }).catch(() => []);
      return new Set(filas.filter((c) => c.sesion_id && !c.eliminado_en).map((c) => c.sesion_id));
    },
    async comentariosDeSesiones(ids = []) {
      if (!ids.length) return {};
      const filas = await b.select('comentarios', { in: { sesion_id: ids }, eq: { autor: 'atleta' }, cols: 'sesion_id,eliminado_en' });
      const out = {};
      for (const c of filas) if (!c.eliminado_en && c.sesion_id) out[c.sesion_id] = (out[c.sesion_id] || 0) + 1;
      return out;
    },
    // (v0.186) la nota solo para el coach y el candado de cada ejercicio de un atleta: { ejercicioId: { id, nota, fijado } }.
    // Viven en sus notas privadas (el atleta nunca las ve), una por ejercicio.
    async notasDeEjercicio(atletaId) {
      return notasPorEjercicio(await b.select('notas_coach', { eq: { atleta_id: atletaId }, order: [['creado_en', 'asc']] }));
    },
    async guardarNotaDeEjercicio(atletaId, ejercicioId, { nota = '', fijado = false } = {}) {
      const texto = escribirNotaEjercicio(ejercicioId, { nota, fijado });
      const viejas = (await b.select('notas_coach', { eq: { atleta_id: atletaId } })).filter((n) => leerNotaEjercicio(n.texto)?.ejercicioId === String(ejercicioId));
      // primero la nueva y despues se quitan las viejas: si algo falla a medias, no se pierde lo que habia
      const nueva = texto ? (await b.insert('notas_coach', [{ atleta_id: atletaId, texto }]))[0] : null;
      for (const v of viejas) await b.delete('notas_coach', { eq: { id: v.id } });
      return nueva ? { id: nueva.id, ...leerNotaEjercicio(nueva.texto) } : null;
    },
    // (v0.186) las sesiones del programa de un atleta, para traer una al de otro: las de sus 4 ultimas semanas con
    // sesiones, de la mas nueva a la mas vieja. [{ numero, sesiones: [{ id, nombre, tipo, ejercicios, series }] }]
    async sesionesDeAtleta(atletaId) {
      const bloque = bloqueActual(await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, in: { estado: ['activo', 'ajustado', 'planificado'] } }));
      if (!bloque) return [];
      const semanas = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'desc']] });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, order: [['orden', 'asc']] }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,series' }) : [];
      return semanas.map((w) => ({ numero: w.numero, sesiones: sesiones.filter((x) => x.semana_id === w.id).map((x) => {
        const suyas = pautas.filter((p) => p.sesion_id === x.id);
        return { id: x.id, nombre: x.nombre, tipo: x.tipo, ejercicios: suyas.length, series: suyas.reduce((t, p) => t + (Number(p.series) || 0), 0) };
      }) })).filter((w) => w.sesiones.length).slice(0, 4);
    },
    // (v0.186) su mejor 1RM estimado en cada ejercicio, de todo su historial: { ejercicioId: kg }
    async mejoresRm(atletaId) {
      const out = {};
      for (const x of await api.historial(atletaId)) {
        const v = e1rm(x) || 0;
        if (v > 0 && x.ejercicio_id && v > (out[x.ejercicio_id] || 0)) out[x.ejercicio_id] = v;
      }
      return out;
    },
    // (v0.186) quien queda por programar: los atletas activos con entrenamiento, sin pausa hoy, cuyo bloque no tiene
    // publicada esta semana o la que viene. [{ atleta_id, nombre, bloque_id, falta: 'esta'|'siguiente' }]
    async porProgramar(hoy = hoyISO()) {
      // (v0.207) sin esperar a sus fotos, que aquí no salen
      const atletas = (await atletasYFotos()).atletas.filter((a) => a.estado === 'activo' && a.entrenamiento !== false);
      if (!atletas.length) return [];
      const ids = atletas.map((a) => a.id);
      const pausasDe = {};
      // (v0.207) las pausas y los bloques, a la vez
      const [pausas, candidatos] = await Promise.all([
        b.select('pausas', { in: { atleta_id: ids } }).catch(() => []),
        b.select('bloques', { in: { atleta_id: ids, estado: ['activo', 'ajustado', 'planificado'] }, eq: { es_plantilla: false } }),
      ]);
      for (const x of pausas) (pausasDe[x.atleta_id] ||= []).push(x);
      const filas = atletas.filter((a) => !pausaVigente(pausasDe[a.id] || [], hoy))
        .map((a) => ({ atleta_id: a.id, nombre: a.nombre, bloque: bloqueActual(candidatos.filter((x) => x.atleta_id === a.id)) })).filter((x) => x.bloque);
      if (!filas.length) return [];
      const semanas = agrupar(await b.select('semanas', { in: { bloque_id: filas.map((x) => x.bloque.id) }, cols: 'id,bloque_id,fecha_inicio,programacion' }), 'bloque_id');
      return quienFalta(filas.map((x) => ({ atleta_id: x.atleta_id, nombre: x.nombre, bloque_id: x.bloque.id, semanas: semanas[x.bloque.id] || [] })), lunesDe(hoy), sumarDias);
    },
    // (v0.185) un ejercicio a otra sesion: lo mueve (con lo que el atleta tenga registrado en el) o lo copia, al final
    async moverPautaA(pautaId, sesionId) {
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const [p] = await b.update('sesion_ejercicios', { sesion_id: sesionId, orden: (ps[0]?.orden || 0) + 1, superserie: null }, { eq: { id: pautaId } });
      return p;
    },
    async copiarPautaA(pautaId, sesionId) {
      const [p] = await b.select('sesion_ejercicios', { eq: { id: pautaId } });
      if (!p) return null;
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const fila = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null]));
      return (await b.insert('sesion_ejercicios', [{ ...fila, superserie: null, sesion_id: sesionId, orden: (ps[0]?.orden || 0) + 1 }]))[0];
    },
    // (v0.185) Sesiones guardadas: viven en una plantilla mas, «Sesiones guardadas» (una semana con una sesion por cada
    // una), asi que se editan en Plantillas como cualquier otra y no hace falta tabla nueva. Se crea al guardar la primera.
    async sesionesGuardadas() {
      const [bloque] = await b.select('bloques', { eq: { es_plantilla: true, nombre: NOMBRE_GUARDADAS }, limit: 1 });
      if (!bloque) return [];
      const [semana] = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']], limit: 1 });
      if (!semana) return [];
      const sesiones = await b.select('sesiones', { eq: { semana_id: semana.id }, order: [['orden', 'asc']] });
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,series' }) : [];
      return sesiones.map((x) => ({ id: x.id, nombre: x.nombre, tipo: x.tipo, ejercicios: pautas.filter((p) => p.sesion_id === x.id).length, series: pautas.filter((p) => p.sesion_id === x.id).reduce((t, p) => t + (Number(p.series) || 0), 0) }));
    },
    async guardarSesion(sesionId, nombre = null) {
      let [bloque] = await b.select('bloques', { eq: { es_plantilla: true, nombre: NOMBRE_GUARDADAS }, limit: 1 });
      if (!bloque) [bloque] = await b.insert('bloques', [{ es_plantilla: true, atleta_id: null, nombre: NOMBRE_GUARDADAS, foco: null, estado: 'planificado' }]);
      let [semana] = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']], limit: 1 });
      if (!semana) [semana] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: 1, foco: null, programacion: 'no_iniciada' }]);
      const copia = await api.copiarSesion(sesionId, semana.id);
      const n = String(nombre || '').trim().slice(0, 80);
      if (copia && n && n !== copia.nombre) return (await b.update('sesiones', { nombre: n }, { eq: { id: copia.id } }))[0];
      return copia;
    },
    // (v0.184) deshacer «quitar un ejercicio»: vuelve a crearlo con su prescripcion (solo sus campos de siempre) en su sitio
    async restaurarPauta(fila, idsAntes = []) {
      const limpia = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || fila[c] != null).map((c) => [c, fila[c] ?? null]));
      const [n] = await b.insert('sesion_ejercicios', [{ ...limpia, sesion_id: fila.sesion_id }]);
      const ids = idsAntes.filter((x) => x !== fila.id);
      ids.splice(Math.max(0, Math.min(ids.length, (fila.orden || 1) - 1)), 0, n.id);
      await api.ordenarPautas(fila.sesion_id, ids);
      return n;
    },
    async moverPauta(sesionId, pautaId, delta) {
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']] });
      const i = pautas.findIndex((p) => p.id === pautaId);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= pautas.length) return;
      [pautas[i], pautas[j]] = [pautas[j], pautas[i]];
      await Promise.all(pautas.map((p, k) => (p.orden !== k + 1 ? b.update('sesion_ejercicios', { orden: k + 1 }, { eq: { id: p.id } }) : null)));
    },
  };

  // ------------------------------------------------------------ v0.65: abrir sin cobertura
  // Lo que hace falta para abrir Hoy y la sesión (tu perfil y tu ficha, los consentimientos, el programa, cada sesión con «ant.»
  // y las notas, tus marcas y los «Recuerda») se guarda en el móvil al llegar de la base (datos/copia.js, por cuenta; solo lo
  // tuyo: lo de otros atletas que ve el coach, nunca). Al pedirlo otra vez, la base tiene ESPERA_RED_MS para contestar; si no
  // contesta (o no hay red), sale la copia, y lo de la base, cuando llega, se guarda y se avisa a la pantalla («fbe-copia») para
  // que se ponga al día sola. Si la red acaba de fallar, durante un rato ni se espera: la copia, al momento.
  const ESPERA_RED_MS = 1200;
  let redFlojaHasta = 0;
  let miAtletaId = null;
  const sinRedAhora = () => typeof navigator !== 'undefined' && navigator.onLine === false;
  const sinConexion = () => { const e = new Error('Sin conexión.'); e.sinConexion = true; return e; };
  // (pulido 3.8) alInstante: lo de abrir la app (tu perfil, tu ficha, los consentimientos y el programa). La primera vez
  // que se pide desde que se abrió la app, si hay copia, sale la copia sin esperar a la base (antes se le daban 1,2 s
  // a cada una, una detrás de otra: con una cobertura regular, Hoy tardaba 2 o 3 segundos en verse); lo de la base llega
  // enseguida por «fbe-copia» y la pantalla se pone al día sola. Las veces siguientes (tras guardar algo, al cambiar de
  // día), como siempre: primero la base. vale: si esa copia sirve para enseñarla sin esperar.
  // (belleza 393, v0.290) Con red en el móvil pero sin llegar al servidor, se avisa («fbe-servidor») para que la banda de
  // arriba lo diga; al primer dato que llega, se quita
  let servidorCaido = false;
  const avisarServidor = (caido) => {
    if (servidorCaido === caido) return;
    servidorCaido = caido;
    try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('fbe-servidor', { detail: { caido } })); } catch { /* sin aviso */ }
  };
  const abiertas = new Set();
  async function conCopia(clave, pedir, { alInstante = false, vale = null } = {}) {
    const id = uid();
    const red = Promise.resolve().then(pedir);
    if (!id) return red;
    const almacen = copiaDelMovil();
    red.then((d) => { redFlojaHasta = 0; avisarServidor(false); if (uid() === id) almacen.guardar(id, clave, d); }, (e) => { if (esTemporal(e)) { redFlojaHasta = Date.now() + 20000; if (e?.sinConexion && !sinRedAhora()) avisarServidor(true); } });
    const guardada = await almacen.leer(id, clave);
    const primera = !abiertas.has(`${id}|${clave}`);
    abiertas.add(`${id}|${clave}`);
    if (!guardada) return red;
    let deCopia = false;
    red.then((d) => { if (deCopia && uid() === id && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('fbe-copia', { detail: { clave, datos: d } })); }, () => {});
    let instante = false;
    try { instante = alInstante && primera && (!vale || !!vale(guardada.datos)); } catch { instante = false; }
    const espera = instante || sinRedAhora() || Date.now() < redFlojaHasta ? 0 : ESPERA_RED_MS;
    const r = await Promise.race([red.then((d) => ({ d }), (e) => ({ e })), new Promise((ok) => { setTimeout(() => ok(null), espera); })]);
    if (r && 'd' in r) return r.d;
    if (r && !esTemporal(r.e)) throw r.e;
    // (enseñar la copia al instante no quiere decir que la red vaya mal)
    if (!r && !instante) redFlojaHasta = Date.now() + 20000;
    deCopia = true;
    return guardada.datos;
  }
  // (pulido 3.9) Lo apuntado en Hoy sin conexión (una comida, un hábito, el peso: datos/cola.js) se ve encima de lo que
  // diga la base hasta que se envía: si la pantalla se vuelve a cargar antes, no «se desmarca». usarCola: main.jsx le
  // da aquí lo que espera en la cola
  let enCola = () => [];
  const leido = { menuSemana: api.menuSemana, registrosHabitos: api.registrosHabitos, pesos: api.pesos };
  Object.assign(api, {
    usarCola(fn) { enCola = typeof fn === 'function' ? fn : () => []; },
    menuSemana: async (atletaId, lunes) => menuConCola(await leido.menuSemana(atletaId, lunes), enCola(), atletaId),
    registrosHabitos: async (atletaId, desde, hasta = null) => registrosHabitoConCola(await leido.registrosHabitos(atletaId, desde, hasta), enCola(), atletaId, { desde, hasta }),
    pesos: async (atletaId, dias = 120) => pesosConCola(await leido.pesos(atletaId, dias), enCola(), atletaId, { desde: sumarDias(hoyISO(), -dias) }),
  });
  const propia = (atletaId) => !!atletaId && atletaId === miAtletaId;
  const sinCopia = { perfil: api.perfil, miAtleta: api.miAtleta, consentimientos: api.consentimientos, programa: api.programa, sesion: api.sesion, marcasPrevias: api.marcasPrevias, recordatoriosActivos: api.recordatoriosActivos };
  Object.assign(api, {
    // (al instante solo para atletas: la cuenta de coach comprueba su verificación en dos pasos con lo que diga la base)
    perfil: () => conCopia(CLAVES_COPIA.perfil(), sinCopia.perfil, { alInstante: true, vale: (p) => !!p?.id && p.rol !== 'coach' }),
    async miAtleta() {
      const a = await conCopia(CLAVES_COPIA.atleta(), sinCopia.miAtleta, { alInstante: true, vale: (x) => !!x?.id });
      miAtletaId = a?.id || null;
      return a;
    },
    consentimientos: () => conCopia(CLAVES_COPIA.consentimientos(), sinCopia.consentimientos, { alInstante: true, vale: (x) => Array.isArray(x) }),
    programa: (atletaId, opciones) => (opciones === undefined && propia(atletaId) ? conCopia(CLAVES_COPIA.programa(atletaId), () => sinCopia.programa(atletaId), { alInstante: true, vale: (x) => !!x }) : sinCopia.programa(atletaId, opciones)),
    sesion: (sesionId, atletaId) => (propia(atletaId) ? conCopia(CLAVES_COPIA.sesion(sesionId), () => sinCopia.sesion(sesionId, atletaId)) : sinCopia.sesion(sesionId, atletaId)),
    marcasPrevias: (atletaId, sesionId = null) => (propia(atletaId) && sesionId ? conCopia(CLAVES_COPIA.marcas(sesionId), () => sinCopia.marcasPrevias(atletaId, sesionId)) : sinCopia.marcasPrevias(atletaId, sesionId)),
    // (con la copia, sin red no vale «ninguno»: la de antes no se pisa con una lista vacía)
    recordatoriosActivos: (atletaId) => (!propia(atletaId) ? sinCopia.recordatoriosActivos(atletaId) : conCopia(CLAVES_COPIA.recordatorios(atletaId), async () => {
      const v = await api.video037();
      if (v === null) throw sinConexion();
      return v ? (await b.rpc('recordatorios_activos', { p_atleta: atletaId })) || [] : [];
    })),
    // Tras una visita con conexión: las sesiones que quedan de esta semana (hoy y lo que viene) se dejan en el móvil, con sus
    // marcas y los recordatorios; solo lo que no se ha puesto al día en la última media hora (para no cargar la base)
    async prepararSinRed(p, { n = 3, hace = 30 * 60000 } = {}) {
      const id = uid();
      if (!id || !propia(p?.bloque?.atleta_id) || sinRedAhora()) return 0;
      const almacen = copiaDelMovil();
      const viejo = async (clave) => { const x = await almacen.leer(id, clave); return !x || Date.now() - x.t > hace; };
      let hechas = 0;
      for (const s of sesionesAPreparar(p, n)) {
        if (sinRedAhora() || uid() !== id) break;
        try {
          if (await viejo(CLAVES_COPIA.sesion(s))) { await api.sesion(s, miAtletaId); hechas++; }
          if (await viejo(CLAVES_COPIA.marcas(s))) await api.marcasPrevias(miAtletaId, s);
        } catch { break; }
      }
      if (hechas && await viejo(CLAVES_COPIA.recordatorios(miAtletaId))) await api.recordatoriosActivos(miAtletaId).catch(() => {});
      return hechas;
    },
  });

  // ------------------------------------------------------------ (pulido 2.9) la lista del coach, al abrir
  // La última lista de atletas que cargó el coach se queda en su dispositivo (con la copia de arriba: por cuenta, se
  // borra entera al cerrar la sesión y caduca a los 14 días sin usarse), para enseñarla al abrir la app mientras llega
  // la de ahora. Es lo mismo que enseña la lista (nombre, estado, avisos, cumplimiento, la tendencia de peso), nada más.
  const CLAVE_LISTA = 'lista-atletas';
  const resumenesDeLaBase = api.resumenes;
  Object.assign(api, {
    async resumenes(hoy, opciones) {
      const id = uid();
      const lista = await resumenesDeLaBase(hoy, opciones);
      if (id && hoy === undefined && !opciones?.soloAtleta && uid() === id && Array.isArray(lista)) copiaDelMovil().guardar(id, CLAVE_LISTA, lista).catch(() => {});
      return lista;
    },
    // La guardada (o null): solo para enseñarla mientras llega la de ahora
    async resumenesGuardados() {
      const id = uid();
      if (!id) return null;
      const x = await copiaDelMovil().leer(id, CLAVE_LISTA).catch(() => null);
      return Array.isArray(x?.datos) && uid() === id ? x.datos : null;
    },
  });

  // (v0.65, revisión) lo que se apunta (directo o desde la cola) se pone también en la copia de su sesión: si no, al volver a
  // abrir la app sin red (o con la red lenta) la sesión salía de una copia sin esas series, proponía otra vez la serie 1 y
  // la nueva pisaba la de verdad en la base. Se usa la misma mezcla que pone encima lo que espera en la cola.
  const sesionDeEjercicio = new Map(); // sesion_ejercicio_id → sesion id (de las sesiones propias que se han abierto)
  const anotarSesion = (sesionId, d) => { for (const e of d?.ejercicios || []) sesionDeEjercicio.set(e.id, sesionId); };
  const leerSesion = api.sesion;
  api.sesion = async (sesionId, atletaId) => { const d = await leerSesion(sesionId, atletaId); if (propia(atletaId)) anotarSesion(sesionId, d); return d; };
  let ponerAlDia = Promise.resolve();
  const enLaCopia = (sesionId, op) => {
    const id = uid();
    if (!id || !sesionId) return;
    // (una detrás de otra: dos series seguidas no se pisan al leer y guardar la copia)
    ponerAlDia = ponerAlDia.then(async () => {
      const almacen = copiaDelMovil();
      const clave = CLAVES_COPIA.sesion(sesionId);
      const x = await almacen.leer(id, clave);
      if (x?.datos && uid() === id) await almacen.guardar(id, clave, sesionConCola(x.datos, [op]));
    }).catch(() => {});
  };
  const originales = { guardarSerie: api.guardarSerie, borrarSerie: api.borrarSerie, marcarSesion: api.marcarSesion };
  Object.assign(api, {
    async guardarSerie(datos, atletaId) {
      const fila = await originales.guardarSerie(datos, atletaId);
      enLaCopia(sesionDeEjercicio.get(datos.sesion_ejercicio_id), { tipo: 'serie', datos: { ...datos, ...(fila || {}) } });
      return fila;
    },
    async borrarSerie(sesionEjercicioId, numero) {
      const r = await originales.borrarSerie(sesionEjercicioId, numero);
      enLaCopia(sesionDeEjercicio.get(sesionEjercicioId), { tipo: 'borrarSerie', datos: { sesion_ejercicio_id: sesionEjercicioId, numero } });
      return r;
    },
    async marcarSesion(sesionId, cambios) {
      const r = await originales.marcarSesion(sesionId, cambios);
      enLaCopia(sesionId, { tipo: 'sesion', datos: { id: sesionId, cambios } });
      return r;
    },
  });
  // (v0.208, rendimiento) Las comprobaciones de migración («¿tiene la base la 0XX?») se recuerdan en el móvil cuando dicen
  // que sí: una migración ejecutada no se deshace, y antes se volvían a preguntar en cada apertura (unas 25 consultas al
  // entrar). Lo que dice que no, o no se sabe, se vuelve a mirar como siempre: así se nota en cuanto se ejecuta.
  // (por base: la clave lleva el modo y la dirección de Supabase)
  // (rendimiento, 18/12/2026) también las de la 100 en adelante (comunidad113, comunidad114, equipo119, tension120,
  // android135): el patrón solo cogía las 0XX y esas cinco se volvían a preguntar en cada apertura (api.versionLegal)
  const claveSondas = `fbe-sondas:${backend.modo || 'otro'}:${backend.url || ''}`;
  const leerSondas = () => { try { const x = JSON.parse(localStorage.getItem(claveSondas) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } };
  let sondasSi = leerSondas();
  for (const k of Object.keys(api)) {
    if (!/^[a-zA-Z]+\d{3}$/.test(k) || /^exigir/.test(k) || typeof api[k] !== 'function') continue;
    const original = api[k];
    api[k] = function (...a) {
      if (sondasSi[k] === true) return Promise.resolve(true);
      const r = original.apply(this, a);
      Promise.resolve(r).then((x) => {
        if (x !== true || sondasSi[k] === true) return;
        sondasSi = { ...leerSondas(), [k]: true };
        try { localStorage.setItem(claveSondas, JSON.stringify(sondasSi)); } catch { /* sin almacenamiento: se pregunta cada vez, como antes */ }
      }, () => {});
      return r;
    };
  }
  return api;
}
