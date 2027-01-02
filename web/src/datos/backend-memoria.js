// Backend de la demo: todo en el navegador, con el mismo interfaz que el de Supabase.
// No hay permisos por fila: la demo la usa una sola persona que puede cambiar de rol. Sí imita los
// triggers que cambian lo que ve la app (autor de los comentarios, revisiones pendientes…).
import { hoyISO, sumarDias as sumar, diasEntre as diasEntreIso, lunesDe, fechaMadrid } from '../logica/fechas.js';
import { RPC_DOS, rpcDos, masMeses } from './demo-dos.js';
import { textoVisible } from '../logica/texto.js';
import { resumenCobros } from '../logica/cobros.js';
import { resultadoCribado } from '../logica/cuestionario.js';
import { inicialValido, saludExtraValida } from '../logica/cuestionario-inicial.js';
import { plantillaEsencial } from '../logica/esencial-alta.js';
import { enGimnasio } from '../logica/esencial-gustos.js';
import { copiarPlantillaEsencial, primerasACasa, semanaSiguienteEsencial, planComidaEsencialDemo, ajusteComidaEsencialDemo, planMotorDemo, revisionNutricionDemo, pruebaDemo, alternativaEsencialDemo, cambiarDiasEsencialDemo, cerrarSemanaEsencialDemo, elegirRutinaEsencialDemo, rehacerSinEmpezarDemo, catalogoEsencialDemo, dolorDemo, molestiaValidaDemo } from './semilla-esencial.js';
import { respuestaValida } from '../logica/preguntas.js';
import { dibujoValido } from '../logica/dibujo.js';
import { cardioValido, cardioHechoValido, pautaValida } from '../logica/cardio.js';
import { fasesValidas, semanaPlanValida } from '../logica/carrera.js';
import { VERSION_NORMAS } from './normas-comunidad.js';
import { ENLACE_NOVEDAD } from '../logica/apuntes.js';
import { MIGRACION_ULTIMA } from './migracion.js';
import { fechaMadrid as fMadrid, instanteMadrid, partesMadrid } from '../logica/fechas.js';
import { emojiValido } from '../logica/emojis.js';
import { leerDatos as leerDatosRendimiento, leerEntorno as leerEntornoRendimiento } from '../logica/rendimiento.js';
import { opcionesEncuesta } from '../logica/encuestas.js';
import { preguntaDe as preguntaDe143, ordenBingo as ordenBingo143, lineasBingo as lineasBingo143 } from '../logica/comunidad-143.js';
import { TEMAS_SE_DE as TEMAS_SE_DE_149, problemaCompromiso as problemaCompromiso149 } from '../logica/comunidad-149.js';
import { PROTOCOLOS_RETO as PROTOCOLOS_RETO_145, NOMBRES_PROTOCOLO_RETO as NOMBRES_PROTOCOLO_145, META_CLUB as META_CLUB_145, MAX_CLUBES as MAX_CLUBES_145 } from '../logica/comunidad-145.js';
import { limpiarPersonal, MOMENTO_VALIDO, LIMITES as LIMITES_PERSONAL, urlMusica } from '../logica/personal.js';
import { claveValida as claveMusica, ETIQUETAS_LISTA } from '../logica/musica.js';
import { MATERIAL_PERFIL } from '../logica/material.js';
// (072) al salir de la comunidad, su canción, su propuesta del reto y su voto se borran
const MUSICA_FUERA = { cancion_url: null, cancion_en: null, reto_cancion_url: null, reto_mes: null, reto_voto: null, reto_voto_mes: null };
import { URL_ATAJO } from '../logica/integraciones.js';
import { checklistValido, tempoValido, plantillaValida, videosViejos } from '../logica/tecnica.js';
import { analisisValido } from '../logica/analisis.js';
import { recordatorioValido, fraseValida, autoevaluacionValida, MAX_RECORDATORIOS } from '../logica/correccion.js';
import { repsManualValidas } from '../logica/repeticiones.js';
import { compararVersiones } from '../logica/privacidad.js';
import { dosAngulosValido } from '../logica/angulos.js';
import { umbralValido } from '../logica/cargaVelocidad.js';
import { retoMaximo, rachaPareja, TEMAS, temaAlPublicar, eventoValido, textoFiltrado, palabrasDeTexto, MAX_PLANTILLAS, MAX_MOTIVO_DESTACADO } from '../logica/comunidad.js';
import { ultimoDia } from '../logica/mes.js';
import { aniversarioDe, REACCIONES_TODAS, pegatinaValida, textoPegatina, limpiarMomento, HITOS, reaccionMasUsada, HORAS_MOMENTO } from '../logica/celebracion.js';
// Como la 033: lo que no lleva el nombre de un documento (control, invisibles y de dirección del texto, barras y <>:"|?*)
const NOMBRE_PROHIBIDO = new RegExp('[/\\\\\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u202a-\\u202e\\u2066-\\u2069\\ufeff<>:"|?*]');

const ahora = () => new Date().toISOString();
const uuid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));

export const CODIGO_MFA_DEMO = '123456';

const DEFECTOS = {
  perfiles: () => ({ rol: 'atleta', creado_en: ahora(), exige_2fa: false, foto: null }),
  atletas: () => ({ estado: 'invitado', fecha_alta: hoyISO(), creado_en: ahora(), perfil_id: null, email: null, objetivo: null, notion_url: null, progresion_auto: true, volumen_objetivo: null, checkin_apartados: null, nutricion: true, entrenamiento: true, nivel: null, peso_frecuencia: 'diario', baja_en: null, dias_semana: null, reglas_motor: null, propio: null }),
  invitaciones: () => ({ creada_en: ahora(), usada_en: null }),
  consentimientos: () => ({ aceptado_en: ahora(), revocado_en: null }),
  ejercicios: () => ({ grupos_musculares: [], activo: true, variante: null, video_url: null, instrucciones: null, errores: null, alternativas: [], tipo: [], rango_reps: null, creado_en: ahora() }),
  bloques: () => ({ es_plantilla: false, estado: 'planificado', atleta_id: null, numero: null, foco: null, objetivo: null, objetivo_logrado: null, descripcion: null, fecha_inicio: null, fecha_fin: null, fase_id: null, creado_en: ahora() }),
  semanas: () => ({ programacion: 'no_iniciada', foco: null, fecha_inicio: null, nota_coach: null, propuesta_motor: null }),
  sesiones: () => ({ tipo: 'fuerza', completada: false, intencion: null, dinamica: null, fecha_realizada: null, nota_atleta: null, duracion_min: null, rpe_sesion: null, revisada_en: null, preparacion: null, dia_previsto: null, cardio: null, cardio_hecho: null }),
  sesion_ejercicios: () => ({ prioridad: 'media', superserie: null, reps_min: null, reps_max: null, rir_objetivo: null, rpe_objetivo: null, carga_sugerida_kg: null, descanso_seg: null, tempo: null, notas_coach: null, variante: null, backoff_pct: null, series_detalle: null }),
  series: () => ({ registrada_en: ahora(), kg: null, reps: null, rpe: null, rir: null, nota: null, sustituto_id: null, tecnica: null, reps_extra: null }),   // (125) la técnica y lo de más
  pesos: () => ({ fecha: hoyISO(), notas: null }),
  checkins: () => ({ creado_en: ahora(), revisado_en: null, respuestas: null }),
  molestias: () => ({ notas: null }),
  notas_coach: () => ({ creado_en: ahora() }),
  medidas: () => ({ fecha: hoyISO(), cintura_cm: null, cadera_cm: null, pecho_cm: null, brazo_cm: null, muslo_cm: null, pantorrilla_cm: null, notas: null }),
  marcas: () => ({ fecha: hoyISO(), reps: 1, tipo: 'test', notas: null }),
  pausas: () => ({ hasta: null, motivo: 'otro', nota: null, creado_en: ahora() }),
  objetivos: () => ({ progreso_pct: 0, estado: 'no_iniciado', descripcion: null, fecha_limite: null, ejercicio_id: null, kg_objetivo: null, reps_objetivo: null, e1rm_inicio: null, tipo: null, peso_objetivo: null, peso_inicio: null, distancia_km: null, tiempo_seg: null, propuesto_por_atleta: false, creado_en: ahora() }),
  archivos: () => ({ fecha: hoyISO(), sesion_ejercicio_id: null, ejercicio_id: null, comentario_coach: null, nota_atleta: null, mime: null, bytes: null, revisado_en: null, creado_en: ahora(), pose: null, poster_ruta: null, duracion_seg: null, destacado: false, nombre: null, paginas: null, serie_numero: null, repite_de: null, angulo_de: null, fps_captura: null }),
  // v0.57 (035): la corrección de cada vídeo y las listas de puntos clave del coach
  video_revisiones: () => ({ puntuacion: null, checklist: null, tempo: null, voz_archivo_id: null, voz_inicio: null, visto_el: null, corregido_en: null, actualizado_en: ahora(), analisis: null, reps_manual: null, dos_angulos: null }),
  tecnica_plantillas: () => ({ actualizado_en: ahora() }),
  // v0.59 (037): recordatorios, frases, vídeos modelo y la valoración del atleta
  recordatorios_tecnica: () => ({ archivo_id: null, segundo: null, activo: true, creado_en: ahora(), actualizado_en: ahora() }),
  frases_correccion: () => ({ ejercicio_id: null, dibujo: null, orden: 0, creado_en: ahora() }),
  // Como la 039: la velocidad mínima de un ejercicio (para el 1RM estimado por la velocidad)
  umbrales_velocidad: () => ({ actualizado_en: ahora() }),
  // Como la 040: la revisión semanal del coach (una por atleta y lunes)
  revisiones_semanales: () => ({ hecha: false, nota: null, estado: null, en_grupo: false, actualizado_en: ahora() }),
  // Como la 082: los ajustes de la revisión de cada coach
  revision_ajustes: () => ({ frases: [], orden: [], modo: null, vista: null, excepcion: null, actualizado_en: ahora() }),
  revisar_apartados: () => ({ hasta: null, fijada: false, etiqueta: null, creado_en: ahora() }),
  // Como la 085: la lista de Atletas a gusto del coach
  atletas_panel: () => ({ fijado: false, etiquetas: [], nota: null, actualizado_en: ahora() }),
  panel_ajustes: () => ({ datos: {}, actualizado_en: ahora() }),
  radar_ajustes: () => ({ datos: {}, actualizado_en: ahora() }),
  videos_modelo: () => ({ poster_ruta: null, duracion_seg: null, mime: null, bytes: null, angulo: null, orden: 0, creado_en: ahora() }),
  video_autoevaluacion: () => ({ rpe: null, nota: null, molestia: null, zona: null, creado_en: ahora(), actualizado_en: ahora() }),
  comentarios: () => ({ sesion_id: null, checkin_id: null, archivo_id: null, leido_en: null, creado_en: ahora(), dibujo: null, adjunto: false, enviar_en: null, responde_a: null, editado_en: null, eliminado_en: null, cliente_id: null, reenviado: false, entregado_en: null, escuchado_en: null, video_respuesta_id: null, resumen_sesion: false, una_vez: false, una_vez_abierta_en: null, responde_seg: null }),
  // v0.55 (033): fijar, silenciar y las listas de difusión
  conversacion_fijado: () => ({ hasta: null, fijado_en: ahora() }),
  chat_silencios: () => ({ hasta: null, creado_en: ahora() }),
  listas_difusion: () => ({ creada_en: ahora() }),
  // Migración 032: el chat como WhatsApp
  conversacion_estado: () => ({ fijada_en: null, archivada_en: null, no_leida: false, actualizado_en: ahora() }),
  recursos: () => ({ atleta_id: null, categoria: 'general', descripcion: null, url: null, orden: 0, destacado: false, directo_en: null, creado_en: ahora() }),
  youtube_canal: () => ({ id: true, titulo: null, activo: true, actualizado_en: ahora() }),
  // (060) la novedad de la semana
  novedades: () => ({ fuente: null, enlace: null, publicada: false, publicada_en: null, creada_en: ahora(), tipo: 'novedad', ejercicio_id: null, opciones: null, correcta: null, explicaciones: null, audio_ruta: null, audio_segundos: null }),
  notas_ejercicio: () => ({ actualizado_en: ahora() }),
  respuestas_guardadas: () => ({ orden: 0, creado_en: ahora() }),
  avisos: () => ({ atleta_id: null, desde: hoyISO(), hasta: null, creado_en: ahora(), enviar_en: null }),
  // Migración 030: tareas puntuales y sus plantillas
  tareas: () => ({ detalle: null, ejercicio_id: null, fecha: fMadrid(), hecha_en: null, respuesta: null, archivo_id: null, revisada_en: null, creada_en: ahora() }),
  tareas_plantillas: () => ({ detalle: null, ejercicio_id: null, orden: 0, creada_en: ahora() }),
  habitos: () => ({ tipo: 'numero', objetivo: null, unidad: null, sentido: 'al_menos', dias_semana: 7, icono: 'libre', orden: 0, activo: true, creado_en: ahora(), origen: 'coach' }),
  registros_habito: () => ({ actualizado_en: ahora() }),
  planes_nutricion: () => ({ modo: 'macros', fase: 'mantener', ritmo_pct: null, kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, fibra_g: null, kcal_descanso: null, carbos_descanso_g: null, grasa_descanso_g: null, pautas: null, motivo: null, creado_en: ahora() }),
  registros_nutricion: () => ({ kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, fibra_g: null, completo: true, cumplido: null, nota: null, actualizado_en: ahora() }),
  preferencias_notificaciones: () => ({ desactivados: ['sesion_hecha'], hora_manana: '08:30:00', hora_tarde: '21:00:00', dia_checkin: 7, silencio_desde: '22:30:00', silencio_hasta: '08:00:00', email: false, actualizado_en: ahora() }),
  suscripciones_push: () => ({ dispositivo: null, creada_en: ahora(), usada_en: null, fallos: 0, ultimo_error: null }),
  cuestionarios: () => ({ objetivo: null, objetivos: null, objetivo_detalle: null, experiencia: null, dias_semana: null, minutos_sesion: null, lugar: null, material: [],
    otros_deportes: null, activo: null, enfermedad: null, enfermedad_detalle: null, sintomas: null, otras: null, medicacion_detalle: null,
    lesiones: null, alergias: null, inicial: null, salud_extra: null, resultado: null, completado_en: null, pedido_en: null, revisado_en: null, creado_en: ahora(), actualizado_en: ahora() }),
  cobros_atletas: () => ({ servicio: null, precio_mes: null, ciclo: 'mensual', desde: null, nota: null, actualizado_en: ahora() }),
  pagos: () => ({ estado: 'pendiente', fecha_pago: null, metodo: null, nota: null, creado_en: ahora() }),
  // Migración 022: recetas, recetario de cada atleta, sus comidas del día y su menú
  recetas: () => ({ tomas: [], raciones: 1, kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, ingredientes: [], preparacion: null, minutos: null, etiquetas: [], foto: null, foto_mini: null, para_todos: false, libro: null, creada_en: ahora(), actualizada_en: ahora() }),
  // Migración 057: las guías del coach, sus fichas de ejercicio y qué ficha lleva cada ejercicio
  guias: () => ({ subtitulo: null, grupo: null, orden: 0, contenido: {}, publicada: true, creada_en: ahora(), actualizada_en: ahora() }),
  fichas_ejercicio: () => ({ orden: 0, ficha: {}, actualizada_en: ahora() }),
  ejercicios_fichas: () => ({ creado_en: ahora() }),
  // Migración 055: las recetas del equipo que cada atleta se guarda
  recetas_favoritas: () => ({ creada_en: ahora() }),
  conceptos_leidos: () => ({ leido_en: ahora() }),
  // Migración 122: las series de referencia y quién puede hacerlas
  series_referencia: () => ({ sesion_ejercicio_id: null, numero: null, fecha: new Date().toISOString().slice(0, 10), origen: 'app', subir: null, creado_en: ahora() }),
  referencia_permisos: () => ({ puesto_en: ahora() }),
  // Migración 123: lo que el árbol de FBE Esencial recuerda de cada atleta (una fila por atleta y clave)
  esencial_arbol: () => ({ valor: {}, actualizado_en: ahora() }),
  // Migración 126: el plan del año de FBE Equipo (sus fases y su fecha clave)
  plan_fases: () => ({ nota: null, creada_en: ahora() }),
  plan_fecha_clave: () => ({ actualizado_en: ahora() }),
  plan_pruebas: () => ({ actualizado_en: ahora() }),   // (159)
  // (160) tu tensión y tus analíticas
  apuntes_permiso: () => ({ dado_en: ahora(), ve_coach: false, actualizado_en: ahora() }),
  tension_tomas: () => ({ hora: null, pulso: null, nota: null, creado_en: ahora() }),
  analiticas: () => ({ nota: null, creado_en: ahora() }),
  recetas_atleta: () => ({ factor: 1, orden: 0, nota: null, favorita: false, cambio_pedido_en: null, cambio_nota: null, creada_en: ahora() }),
  comidas_atleta: () => ({ tomas: ['desayuno', 'comida', 'merienda', 'cena'], opcional: null, actualizado_en: ahora() }),
  // Migración 023: los días sin su comida opcional
  menu_dias: () => ({ creado_en: ahora() }),
  menu_comidas: () => ({ receta_id: null, raciones: 1, kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, hecho: false, orden: 0, fuera: false, con_foto: false, creado_en: ahora() }),
  menu_fotos: () => ({ creado_en: ahora() }),
  atletas_imagenes: () => ({ actualizada_en: ahora() }),   // (080) «A su medida»: las imágenes propias de un atleta
  preguntas_checkin: () => ({ atleta_id: null, tipo: 'escala', unidad: null, ayuda: null, etiqueta_min: null, etiqueta_max: null, orden: 0, activa: true, creado_en: ahora() }),
  // Migración 027: la comunidad del equipo
  comunidad_posts: () => ({ tipo: 'post', texto: null, foto_ruta: null, sesion_id: null, resumen: null, fijada: false, oculta: false, atleta_id: null, creado_en: ahora(), menciones: [], encuesta: null, reto_id: null, tema: null, fotos: null, mejor_comentario: null, publicar_en: null, retenida: false, editado_en: null, foto_alt: null, video_id: null, video_titulo: null, audio_ruta: null, audio_seg: null, fijada_perfil_en: null,
    // (114) el comentario fijado, lo destacado y la receta compartida
    comentario_fijado: null, destacada_hasta: null, receta_id: null,
    // (148) lo pegado (una guía o un protocolo) y de qué quedada o receta de la semana es una foto
    adjunto: null, evento_id: null, cocinada_id: null }),
  comunidad_comentarios: () => ({ oculto: false, atleta_id: null, creado_en: ahora(), menciones: [], responde_a: null, retenido: false, pegatina: null, audio_ruta: null, audio_seg: null, editado_en: null, foto_ruta: null }),
  // (044) eventos, plantillas y el atleta de la semana
  comunidad_eventos: () => ({ descripcion: null, plazas: null, cancelado_en: null, creado_en: ahora(), actualizado_en: ahora(), creado_por: null }),
  comunidad_plantillas: () => ({ creado_en: ahora() }),
  comunidad_retos: () => ({ descripcion: null, modo: 'individual', medida: 'sesiones', equipos: null, protocolo: null, creado_en: ahora() }),
  // Como la 056: la carrera de cada atleta, sus carreras, las semanas del plan, las revisiones y la biblioteca del coach
  carrera_atleta: () => ({ lthr: null, fc_max: null, fc_reposo: null, test_fecha: null, test_tipo: null, zonas: null, umbral: null, plan_nombre: null, plan_inicio: null, fases: null, ventanas: null, nota: null,
    salud_riesgo: null, salud_visto_bueno: null, farmaco_pulso: null, farmaco_cambio: null, prudente: null, actualizado_en: ahora() }),
  // (089) la mañana siguiente
  carrera_mananas: () => ({ sesion_id: null, donde: null, hueso: null, salto: null, creado_en: ahora() }),
  carrera_eventos: () => ({ distancia_km: null, desnivel_m: null, prioridad: 'B', decision: 'va', objetivo_seg: null, objetivo_ritmo: null, nota: null, resultado_seg: null, resultado_nota: null, creado_en: ahora() }),
  carrera_semanas: () => ({ etiqueta: null, km_min: null, km_max: null, ab: null, clave: null, nota: null, sesiones: [], actualizado_en: ahora() }),
  // (136) la petición de un plan de carrera (FBE Equipo)
  carrera_peticiones: () => ({ fecha: null, dias: 2, km_ahora: null, larga_km: null, nivel: null, nota: null, estado: 'pendiente', respuesta: null, creada_en: ahora(), resuelta_en: null }),
  carrera_revisiones: () => ({ criterio: null, decision: null, estado: 'pendiente', creado_en: ahora() }),
  carrera_recetas: () => ({ orden: 0, creado_en: ahora() }),
  // (migración 100) FBE Esencial: lo que le cuenta a la app (las preguntas para el directo…)
  esencial_notas: () => ({ texto: null, datos: {}, desde: null, hasta: null, creada_en: ahora(), respuesta: null, pregunta_publica: null, respondida_en: null, publica: false }),
  // (migración 103) FBE Esencial: «A quién escribir» con memoria y «¿Por qué te vas?»
  esencial_contactos: () => ({ escrito_en: ahora() }),
  esencial_bajas: () => ({ texto: null, creada_en: ahora() }),
};

// Borrados en cascada, como en el esquema SQL.
const CASCADA = {
  atletas: [['bloques', 'atleta_id'], ['invitaciones', 'atleta_id'], ['atletas_panel', 'atleta_id'], ['series', 'atleta_id'], ['pesos', 'atleta_id'],
    ['checkins', 'atleta_id'], ['molestias', 'atleta_id'], ['notas_coach', 'atleta_id'], ['medidas', 'atleta_id'],
    ['marcas', 'atleta_id'], ['objetivos', 'atleta_id'], ['archivos', 'atleta_id'], ['comentarios', 'atleta_id'], ['recursos', 'atleta_id'],
    ['notas_ejercicio', 'atleta_id'], ['avisos', 'atleta_id'], ['habitos', 'atleta_id'], ['registros_habito', 'atleta_id'],
    ['planes_nutricion', 'atleta_id'], ['registros_nutricion', 'atleta_id'], ['cuestionarios', 'atleta_id'], ['preguntas_checkin', 'atleta_id'],
    ['cobros_atletas', 'atleta_id'], ['agenda_vida', 'atleta_id'], ['objetivos_propuestos', 'atleta_id'], ['objetivos_rondas', 'atleta_id'], ['suplementos', 'atleta_id'], ['suplementos_tomas', 'atleta_id'], ['protocolos_atleta', 'atleta_id'], ['protocolos_hechos', 'atleta_id'], ['esencial_orla', 'atleta_id'], ['pausas', 'atleta_id'], ['menu_fotos', 'atleta_id'], ['atletas_imagenes', 'atleta_id'], ['musica_sesion', 'atleta_id'], ['musica_aperturas_lista', 'atleta_id'], ['pagos', 'atleta_id'], ['recetas_atleta', 'atleta_id'], ['comidas_atleta', 'atleta_id'], ['menu_comidas', 'atleta_id'], ['menu_dias', 'atleta_id'], ['recetas_favoritas', 'atleta_id'], ['videos_vistos', 'atleta_id'], ['travesia_semanas', 'atleta_id'], ['apuntes_vistos', 'atleta_id'], ['travesia_envios', 'atleta_id'], ['travesia_perfil', 'atleta_id'], ['travesia_dia', 'atleta_id'], ['travesia_aullidos', 'atleta_id'], ['travesia_aullidos', 'para_atleta_id'], ['travesia_liga', 'atleta_id'], ['apuntes_semanas', 'atleta_id'],
    ['comunidad_miembros', 'atleta_id'], ['comunidad_posts', 'atleta_id'], ['comunidad_comentarios', 'atleta_id'], ['comunidad_reacciones', 'atleta_id'],
    ['comunidad_votos', 'atleta_id'], ['comunidad_animos', 'atleta_id'], ['comunidad_animos', 'para_atleta_id'],
    ['comunidad_comentario_reacciones', 'atleta_id'], ['comunidad_bienvenidas', 'atleta_id'], ['comunidad_bienvenidas', 'para_atleta_id'],
    ['comunidad_companeros', 'de_atleta_id'], ['comunidad_companeros', 'para_atleta_id'], ['comunidad_reto_equipos', 'atleta_id'], ['comunidad_evento_asistentes', 'atleta_id'], ['comunidad_destacados', 'atleta_id'], ['comunidad_evento_espera', 'atleta_id'], ['comunidad_retos_propuestas', 'atleta_id'], ['comunidad_amitambien', 'atleta_id'], ['tareas', 'atleta_id'], ['conversacion_estado', 'atleta_id'],
    ['conversacion_fijado', 'atleta_id'], ['chat_silencios', 'atleta_id'], ['listas_difusion_miembros', 'atleta_id'], ['encuestas_chat', 'atleta_id'], ['chat_eventos', 'atleta_id'], ['encuesta_votos', 'atleta_id'], ['video_revisiones', 'atleta_id'],
    ['recordatorios_tecnica', 'atleta_id'], ['video_autoevaluacion', 'atleta_id'], ['revisiones_semanales', 'atleta_id'],
    ['integraciones', 'atleta_id'], ['salud_diaria', 'atleta_id'], ['contacto_atleta', 'atleta_id'], ['salud_copias', 'atleta_id'],
    ['carrera_atleta', 'atleta_id'], ['carrera_eventos', 'atleta_id'], ['carrera_semanas', 'atleta_id'], ['carrera_revisiones', 'atleta_id'], ['carrera_mananas', 'atleta_id'], ['carrera_peticiones', 'atleta_id'], ['reloj', 'atleta_id'], ['esencial_notas', 'atleta_id'], ['medicacion_atleta', 'atleta_id'], ['pruebas_fisicas', 'atleta_id'], ['dolor_registros', 'atleta_id'], ['conceptos_leidos', 'atleta_id'], ['series_referencia', 'atleta_id'], ['referencia_permisos', 'atleta_id'], ['esencial_arbol', 'atleta_id'], ['plan_fases', 'atleta_id'], ['plan_fecha_clave', 'atleta_id'], ['apuntes_permiso', 'atleta_id'], ['tension_tomas', 'atleta_id'], ['analiticas', 'atleta_id'], ['plan_pruebas', 'atleta_id']],
  // Como la 035: la corrección se va con su vídeo; la lista de puntos clave, con su ejercicio
  archivos: [['video_revisiones', 'archivo_id'], ['video_autoevaluacion', 'archivo_id']],
  guias: [['fichas_ejercicio', 'guia_id'], ['comunidad_semana_elegida', 'guia_id']],
  fichas_ejercicio: [['ejercicios_fichas', 'ficha_id']],
  ejercicios: [['ejercicios_fichas', 'ejercicio_id'], ['tecnica_plantillas', 'ejercicio_id'], ['recordatorios_tecnica', 'ejercicio_id'], ['frases_correccion', 'ejercicio_id'], ['videos_modelo', 'ejercicio_id'], ['umbrales_velocidad', 'ejercicio_id']],
  // Como la 032: las reacciones y los destacados se van con su mensaje; (033) y lo fijado
  comentarios: [['comentario_reacciones', 'comentario_id'], ['comentario_destacados', 'comentario_id'], ['conversacion_fijado', 'comentario_id'], ['encuestas_chat', 'comentario_id'], ['chat_eventos', 'comentario_id']],
  // Como la 034: el voto se va con su encuesta
  encuestas_chat: [['encuesta_votos', 'encuesta_id']],
  listas_difusion: [['listas_difusion_miembros', 'lista_id']],
  // (043: lo guardado y la pregunta frecuente se van con su publicación)
  comunidad_posts: [['comunidad_comentarios', 'post_id'], ['comunidad_reacciones', 'post_id'], ['comunidad_votos', 'post_id'], ['comunidad_guardados', 'post_id'], ['comunidad_preguntas', 'post_id'], ['comunidad_seguimientos', 'post_id'], ['comunidad_lecturas', 'post_id'], ['comunidad_amitambien', 'post_id'], ['comunidad_ayudante_ocultos', 'post_id'], ['comunidad_ayudante_acciones', 'post_id']],
  // Como la 041: los 💪 se van con su comentario
  comunidad_comentarios: [['comunidad_comentario_reacciones', 'comentario_id'], ['comunidad_servido', 'comentario_id'], ['comunidad_ayudante_ocultos', 'comentario_id']],   // (141) y sus «me ha servido»
  // Como la 042: el reparto de un reto por equipos se va con el reto
  comunidad_retos: [['comunidad_reto_equipos', 'reto_id'], ['comunidad_reto_mensajes', 'reto_id']],
  comunidad_compromisos: [['comunidad_compromiso_animos', 'compromiso_id']],
  comunidad_juntos: [['comunidad_juntos_miembros', 'sala_id'], ['comunidad_juntos_choques', 'sala_id']],   // (151)
  comunidad_eventos: [['comunidad_evento_asistentes', 'evento_id'], ['comunidad_evento_espera', 'evento_id'], ['comunidad_evento_codigos', 'evento_id'], ['comunidad_evento_presentes', 'evento_id'], ['comunidad_evento_intentos', 'evento_id']],
  recetas: [['recetas_atleta', 'receta_id'], ['recetas_favoritas', 'receta_id'], ['comunidad_semana_elegida', 'receta_id']],
  habitos: [['registros_habito', 'habito_id']],
  menu_comidas: [['menu_fotos', 'entrada_id']],   // (079) la foto se va con su comida
  bloques: [['semanas', 'bloque_id']],
  semanas: [['sesiones', 'semana_id']],
  sesiones: [['sesion_ejercicios', 'sesion_id'], ['comentarios', 'sesion_id']],
  sesion_ejercicios: [['series', 'sesion_ejercicio_id']],
};
// Al borrar estas filas, los comentarios se quedan sin el enlace (on delete set null)
const ANULAR = { comunidad_eventos: [['comunidad_posts', 'evento_id']], plan_fases: [['bloques', 'fase_id']], objetivos: [['objetivos_propuestos', 'objetivo_id']], comentarios: [['comentarios', 'responde_a']], comunidad_retos: [['comunidad_posts', 'reto_id'], ['comunidad_retos_propuestas', 'reto_id']], sesiones: [['comunidad_posts', 'sesion_id'], ['dolor_registros', 'sesion_id']], comunidad_posts: [['comunidad_reportes', 'post_id'], ['comunidad_semana_elegida', 'post_id']], comunidad_comentarios: [['comunidad_reportes', 'comentario_id'], ['comunidad_comentarios', 'responde_a'], ['comunidad_posts', 'mejor_comentario'], ['comunidad_preguntas', 'comentario_id'], ['comunidad_posts', 'comentario_fijado']], recetas: [['menu_comidas', 'receta_id'], ['comunidad_posts', 'receta_id'], ['comunidad_posts', 'cocinada_id']], checkins: [['comentarios', 'checkin_id']], archivos: [['comentarios', 'archivo_id'], ['tareas', 'archivo_id'], ['archivos', 'repite_de'], ['video_revisiones', 'voz_archivo_id'], ['recordatorios_tecnica', 'archivo_id'], ['comentarios', 'video_respuesta_id'], ['archivos', 'angulo_de']], ejercicios: [['objetivos', 'ejercicio_id'], ['objetivos_propuestos', 'ejercicio_id'], ['tareas', 'ejercicio_id'], ['tareas_plantillas', 'ejercicio_id']], sesion_ejercicios: [['archivos', 'sesion_ejercicio_id'], ['novedades', 'ejercicio_id']] };

const cumple = (fila, f = {}) => {
  for (const [k, v] of Object.entries(f.eq || {})) if ((fila[k] ?? null) !== v) return false;
  for (const [k, v] of Object.entries(f.neq || {})) if (fila[k] === v) return false;
  for (const [k, v] of Object.entries(f.in || {})) if (!v.includes(fila[k])) return false;
  for (const [k, v] of Object.entries(f.gte || {})) if (fila[k] == null || fila[k] < v) return false;
  for (const [k, v] of Object.entries(f.lte || {})) if (fila[k] == null || fila[k] > v) return false;
  for (const k of f.nulo || []) if (fila[k] != null) return false;
  for (const k of f.nonulo || []) if (fila[k] == null) return false;
  return true;
};

const copia = (x) => JSON.parse(JSON.stringify(x));
const entero160 = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// Tablas con una fila por atleta y sin «id» (su clave es atleta_id)
const SIN_ID = ['apuntes_permiso', 'comunidad_ayudantes', 'comunidad_juntos_miembros', 'comunidad_pareja_apuntados', 'comunidad_parejas_mes', 'comunidad_capsulas', 'comunidad_compromiso_animos', 'comunidad_semana_elegida', 'comunidad_evento_codigos', 'comunidad_evento_presentes', 'comunidad_evento_intentos', 'esencial_orla', 'comunidad_reto_mensajes', 'comunidad_club_miembros', 'comunidad_dia_preguntas', 'comunidad_dia_respuestas', 'comunidad_pulso', 'comunidad_pulso_hecho', 'comunidad_amigo_apuntados', 'comunidad_amigo_parejas', 'conceptos_leidos', 'referencia_permisos', 'esencial_arbol', 'plan_fecha_clave', 'plan_pruebas', 'comunidad_bloqueos', 'comunidad_seguimientos', 'comunidad_lecturas', 'comunidad_silenciados', 'comunidad_evento_espera', 'comunidad_amitambien', 'comunidad_retos_amigos_miembros', 'comunidad_seguidos', 'comunidad_competicion_suerte', 'comunidad_servido', 'comunidad_video_propuestas', 'menu_fotos', 'atletas_imagenes', 'videos_vistos', 'travesia_semanas', 'apuntes_vistos', 'travesia_envios', 'travesia_perfil', 'travesia_dia', 'travesia_aullidos', 'travesia_liga', 'travesia_reto_equipo', 'travesia_fiesta', 'voces_coach', 'youtube_canal', 'cobros_atletas', 'comidas_atleta', 'menu_dias', 'recetas_favoritas', 'ejercicios_fichas', 'comunidad_miembros', 'comunidad_reacciones', 'comunidad_votos', 'comunidad_animos', 'comunidad_comentario_reacciones', 'comunidad_bienvenidas', 'comunidad_reto_equipos', 'comunidad_guardados', 'comunidad_evento_asistentes', 'apuntes_semanas',
  'comentario_reacciones', 'comentario_destacados', 'conversacion_estado', 'presencia', 'chat_cupos', 'storage_por_borrar',
  'conversacion_fijado', 'chat_silencios', 'listas_difusion_miembros', 'encuesta_votos', 'privacidad_vista', 'video_revisiones', 'tecnica_plantillas', 'video_autoevaluacion', 'umbrales_velocidad', 'revisiones_semanales', 'revision_ajustes', 'revisar_apartados', 'atletas_panel', 'panel_ajustes', 'radar_ajustes', 'carrera_atleta', 'carrera_semanas', 'portadas'];
// Como la 032: los seis emojis del chat, y cuánto se puede hacer por hora (el coach no tiene cupo)
const EMOJIS_CHAT = ['❤️', '👍', '💪', '😂', '😮', '🙏'];
const CUPO_CHAT = { reaccion: 120, destacar: 120, edicion: 30, eliminar: 30, presencia: 30, silenciar: 30, voto: 120, autoevaluacion: 30 };
// Como la 033: los del coach (reenviar, mensajes por hora; difundir, envíos por hora)
const CUPO_COACH = { reenviar: 300, difusion: 30, encuesta: 30 };
const AVISO_CUPO_CHAT = { reaccion: 'Has reaccionado muchas veces en la última hora: espera un poco', destacar: 'Has destacado muchos mensajes en la última hora: espera un poco',
  edicion: 'Has editado muchos mensajes en la última hora: espera un poco', eliminar: 'Has eliminado muchos mensajes en la última hora: espera un poco',
  presencia: 'Has cambiado muchas veces «Mostrar cuándo estoy en línea»: espera un poco',
  silenciar: 'Has silenciado y activado el chat muchas veces en la última hora: espera un poco',
  reenviar: 'Has reenviado muchos mensajes en la última hora: espera un poco', difusion: 'Has enviado muchas difusiones en la última hora: espera un poco',
  voto: 'Has votado muchas veces en la última hora: espera un poco', encuesta: 'Has creado muchas encuestas en la última hora: espera un poco',
  autoevaluacion: 'Has cambiado muchas veces tu valoración en la última hora: espera un poco' };

function guardarLocal(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento: la demo vive en memoria */ }
}
function leerLocal(clave) {
  try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : null; } catch { return null; }
}

// (v0.65, para probar «abrir sin cobertura» en la demo: localStorage «fbe-demo-sin-red» = 1) sin conexión, la demo tampoco
// llega a la «base»: ni lee ni escribe, como el de verdad (si no, sin red sigue funcionando entera, que es lo que hace siempre)
function sinRedDemo() {
  try {
    if (typeof navigator === 'undefined' || navigator.onLine !== false || localStorage.getItem('fbe-demo-sin-red') !== '1') return;
  } catch { return; }
  const e = new Error('Sin conexión.');
  e.sinConexion = true;
  throw e;
}

export function crearBackendMemoria({ semilla, clave = 'fbe-demo-v2', persistir = true } = {}) {
  // (la demo de FBE Esencial cambia de versión cuando su semilla trae algo que la copia guardada no tiene, como el catálogo
  // de rutinas de la 099: la copia de la versión anterior se tira)
  if (persistir && clave === 'fbe-demo-esencial-v2') { try { localStorage.removeItem('fbe-demo-esencial-v1'); localStorage.removeItem('fbe-demo-esencial-v1-sesion'); } catch { /* sin almacenamiento */ } }
  let db = (persistir && leerLocal(clave)) || semilla();
  let sesion = (persistir && leerLocal(clave + '-sesion')) || null;
  const oyentes = new Set();
  const ficheros = new Map();  // ruta → Blob (solo en memoria: no sobreviven a recargar la página)
  const urls = new Map();
  const alias = new Map();     // v0.55: ruta de una copia → la del original (los ejemplos de la demo no son blobs)
  const trozos = new Map();    // v0.57: lo subido de cada subida «por trozos» a medias (de 0 a 10), por su dirección
  let temporizador = null;

  const tabla = (t) => (db[t] ||= []);
  const persistirYa = () => {
    if (!persistir) return;
    clearTimeout(temporizador);
    // (079) las fotos enteras de los platos no caben en el almacenamiento del navegador: en la demo se guarda la miniatura
    temporizador = setTimeout(() => guardarLocal(clave, db.menu_fotos?.length ? { ...db, menu_fotos: db.menu_fotos.map((f) => ({ ...f, foto: f.mini })) } : db), 150);
  };
  // (051) Como fbe_privado.salud_borrar: lo que llegó de Salud y sus copias (lo que siga igual que lo dejó el atajo)
  const saludBorrarDemo = (a) => {
    for (const c of tabla('salud_copias').filter((x) => x.atleta_id === a)) {
      if (c.tipo === 'peso') db.pesos = tabla('pesos').filter((p) => !(p.atleta_id === a && p.fecha === c.fecha && Number(p.kg) === Number(c.valor_puesto) && p.notas === 'Desde Salud'));
      else {
        const r = tabla('registros_habito').find((x) => x.habito_id === c.habito_id && x.fecha === c.fecha && Number(x.valor) === Number(c.valor_puesto));
        if (r && c.valor_previo == null) db.registros_habito = tabla('registros_habito').filter((x) => x !== r);
        else if (r) r.valor = c.valor_previo;
      }
    }
    db.salud_copias = tabla('salud_copias').filter((x) => x.atleta_id !== a);
    db.salud_diaria = tabla('salud_diaria').filter((x) => x.atleta_id !== a);
    persistirYa();
  };
  const avisar = () => { guardarLocal(clave + '-sesion', persistir ? sesion : null); oyentes.forEach((f) => f(sesion)); };
  const esCoach = () => tabla('perfiles').find((p) => p.id === sesion?.user.id)?.rol === 'coach';
  const buscar = (t, id) => tabla(t).find((x) => x.id === id);
  const miPerfil = () => tabla('perfiles').find((p) => p.id === sesion?.user.id);
  const deBaja = () => !esCoach() && tabla('atletas').some((a) => a.perfil_id === sesion?.user.id && a.estado === 'baja');
  // (160) la tensión y las analíticas: quién las ve, y las escrituras (solo su atleta; sin el permiso, nada; al retirarlo se va todo)
  const T160 = ['apuntes_permiso', 'tension_tomas', 'analiticas'];
  const veApuntes = (id) => tabla('apuntes_permiso').some((p) => p.atleta_id === id && (id === miAtletaId() || (p.ve_coach && esCoach())));
  const sinRls = () => new Error('new row violates row-level security policy');
  function apuntar160(t, fila, antes = null) {
    if (!miAtletaId() || fila.atleta_id !== miAtletaId()) throw sinRls();
    if (t !== 'apuntes_permiso') {
      if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
      if (!tabla('apuntes_permiso').some((p) => p.atleta_id === fila.atleta_id)) throw new Error(`insert or update on table "${t}" violates foreign key constraint "${t}_atleta_id_fkey"`);
    }
    const x = antes ? { ...antes, ...copia(fila) } : { ...(t === 'apuntes_permiso' ? {} : { id: uuid() }), ...DEFECTOS[t](), ...copia(fila) };
    comprobarChecks(t, x);
    if (antes) return Object.assign(antes, x);
    if (t === 'apuntes_permiso' && tabla(t).some((p) => p.atleta_id === x.atleta_id)) throw new Error('duplicate key value violates unique constraint "apuntes_permiso_pkey"');
    tabla(t).push(x);
    return x;
  }
  const ESCRIBE_ATLETA = ['series', 'pesos', 'checkins', 'molestias', 'medidas', 'marcas', 'comentarios', 'archivos', 'sesiones', 'notas_ejercicio', 'registros_habito', 'registros_nutricion', 'cuestionarios', 'menu_comidas', 'comidas_atleta', 'recetas_atleta', 'menu_dias', 'recetas_favoritas', 'comunidad_posts', 'comunidad_comentarios', 'conceptos_leidos', 'series_referencia'];
  const comprobarAlta = (t) => {
    if (ESCRIBE_ATLETA.includes(t) && deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
  };
  const atletaDeSesion = (sesionId) => {
    const s = buscar('sesiones', sesionId);
    const w = s && buscar('semanas', s.semana_id);
    return (w && buscar('bloques', w.bloque_id))?.atleta_id ?? null;
  };

  // Como la migración 027: la comunidad. Lo de los demás solo se ve dentro (abierta, sin haber salido ni haber
  // sido sacado, con el texto vigente aceptado, sin estar de baja y sin ser la ficha del coach); el coach, todo.
  // (El texto cambió en la 029, v0.47: como VERSION_COMUNIDAD de api.js)
  const VERSION_COMUNIDAD = 'comunidad-2026-11-b';
  const perfilDe = (id) => tabla('perfiles').find((p) => p.id === id);
  const comunidadActiva = () => !!tabla('comunidad_ajustes').find((x) => x.id === true)?.activa;
  const miembroVisto = (m) => { const a = m && buscar('atletas', m.atleta_id); return !!a && !m.salido_en && !m.bloqueado && m.version === VERSION_COMUNIDAD && m.normas_version === VERSION_NORMAS && a.perfil_id === m.perfil_id && a.estado !== 'baja' && perfilDe(m.perfil_id)?.rol !== 'coach'; };
  const esMiembro = (pid) => miembroVisto(tabla('comunidad_miembros').find((x) => x.perfil_id === pid));
  const soyMiembro = () => !!sesion && comunidadActiva() && esMiembro(sesion.user.id);
  const veComunidad = () => esCoach() || soyMiembro();
  // (113) entre dos que se han bloqueado, nada de lo del otro (el coach lo ve todo)
  const hayBloqueo = (a, b) => !!a && !!b && a !== b && tabla('comunidad_bloqueos').some((k) => (k.quien === a && k.a_quien === b) || (k.quien === b && k.a_quien === a));
  const autorVisible = (pid) => veComunidad() && (perfilDe(pid)?.rol === 'coach' || esMiembro(pid)) && (esCoach() || !hayBloqueo(sesion?.user.id, pid));
  // (044) lo programado, hasta su hora, y lo retenido (salvo a su autor), solo el coach
  // (045) y un momento, solo sus 24 horas
  const postALaVista = (x) => !x.oculta && (!x.retenida || x.autor_id === sesion?.user.id) && (!x.publicar_en || Date.parse(x.publicar_en) <= Date.now())
    && (x.tipo !== 'momento' || Date.parse(x.creado_en) > Date.now() - HORAS_MOMENTO * 3600e3)
    // (revisión) un aniversario, los demás solo mientras su autor sale en el ranking
    && (x.tipo !== 'aniversario' || x.autor_id === sesion?.user.id || !tabla('comunidad_miembros').some((m) => m.perfil_id === x.autor_id && m.sin_ranking))
    // (143) lo que el coach publica para un grupo, solo los del grupo (y quien lo publica)
    && (!x.para_grupo || x.autor_id === sesion?.user.id || grupoDe143(sesion?.user.id, x.para_grupo, x.publicar_en || x.creado_en));
  const encuestaAnonima = (id) => buscar('comunidad_posts', id)?.encuesta?.anonima === true;
  const postVisible = (id) => { const x = buscar('comunidad_posts', id); return !!x && (esCoach() || (postALaVista(x) && soyMiembro() && autorVisible(x.autor_id))); };
  const comentarioALaVista = (k) => !k.oculto && (!k.retenido || k.autor_id === sesion?.user.id);
  const comentarioEquipoVisible = (id) => { const k = buscar('comunidad_comentarios', id); return !!k && (esCoach() || (comentarioALaVista(k) && soyMiembro() && autorVisible(k.autor_id) && postVisible(k.post_id))); };
  // (044) el atleta de la semana: el de ahora, si sigue dentro y sale en el ranking (el coach, todos)
  const destacadoVisible = (d) => { const m = tabla('comunidad_miembros').find((x) => x.perfil_id === d.perfil_id); return soyMiembro() && esMiembro(d.perfil_id) && !m?.sin_ranking && Date.parse(d.desde) <= Date.now() && Date.parse(d.hasta) > Date.now(); };
  const VISIBLE = {
    // Como la 156: un archivo de ver una vez no lo lee nadie (ni el coach): solo chat_una_vez_abrir, una vez
    archivos: (x) => x.tipo !== 'una_vez',
    comunidad_miembros: (x) => esCoach() || x.perfil_id === sesion?.user.id,
    // (113) a quién he bloqueado y lo que sigo, solo lo mío; quién ha visto qué, nadie (por sus funciones)
    comunidad_bloqueos: (x) => x.quien === sesion?.user.id,
    comunidad_seguimientos: (x) => x.perfil_id === sesion?.user.id,
    comunidad_lecturas: () => false,
    // (114) a quién he silenciado y mis «A mí también», solo lo mío; quién espera en una quedada, como quién va; los retos propuestos,
    // el coach y quien los propone
    comunidad_silenciados: (x) => x.quien === sesion?.user.id,
    comunidad_amitambien: (x) => x.perfil_id === sesion?.user.id,
    // (141) cada uno, lo suyo: lo demás, por sus funciones
    comunidad_retos_amigos: () => false,
    // (143) la pregunta del día, las gracias y el pulso, solo por sus funciones
    comunidad_dia_preguntas: () => false,
    comunidad_dia_respuestas: () => false,
    comunidad_gracias: () => false,
    comunidad_pulso: () => false,
    comunidad_pulso_hecho: () => false,
    // (145) los mensajes por el camino y los clubes, solo por sus funciones
    comunidad_reto_mensajes: () => false,
    comunidad_clubes: () => false,
    comunidad_club_miembros: () => false,
    // (146) si sale con su nombre en la orla, por sus funciones
    esencial_orla: () => false,
    // (147) el código, quién estuvo y los intentos, por sus funciones
    comunidad_evento_codigos: () => false,
    comunidad_evento_presentes: () => false,
    comunidad_evento_intentos: () => false,
    // (148) la guía y la receta de la semana, por sus funciones
    comunidad_semana_elegida: () => false,
    // (149) los compromisos y sus ánimos, por sus funciones
    comunidad_compromisos: () => false,
    comunidad_compromiso_animos: () => false,
    // (150) la pareja del mes y la cápsula, por sus funciones
    comunidad_pareja_apuntados: () => false,
    comunidad_parejas_mes: () => false,
    comunidad_capsulas: () => false,
    // (151) entrenar a la vez, por sus funciones
    comunidad_juntos: () => false,
    comunidad_juntos_miembros: () => false,
    comunidad_juntos_choques: () => false,
    // (152) invitados y ayudantes, por sus funciones
    comunidad_invitados: () => false,
    comunidad_ayudantes: () => false,
    comunidad_ayudante_ocultos: () => false,
    comunidad_ayudante_acciones: () => false,
    comunidad_retos_amigos_miembros: (x) => x.perfil_id === sesion?.user.id,
    comunidad_seguidos: (x) => x.quien === sesion?.user.id,
    comunidad_competiciones: (x) => x.perfil_id === sesion?.user.id,
    comunidad_competicion_suerte: (x) => x.perfil_id === sesion?.user.id,
    comunidad_servido: (x) => x.perfil_id === sesion?.user.id,
    comunidad_video_propuestas: (x) => esCoach() || tabla('atletas').some((a) => a.id === x.atleta_id && a.perfil_id === sesion?.user.id),
    comunidad_evento_espera: (x) => esCoach() || (soyMiembro() && autorVisible(x.perfil_id)),
    comunidad_retos_propuestas: (x) => esCoach() || x.perfil_id === sesion?.user.id,
    comunidad_posts: (x) => esCoach() || (postALaVista(x) && soyMiembro() && autorVisible(x.autor_id)),
    comunidad_comentarios: (x) => esCoach() || (comentarioALaVista(x) && soyMiembro() && autorVisible(x.autor_id) && postVisible(x.post_id)),
    comunidad_reacciones: (x) => esCoach() || (soyMiembro() && autorVisible(x.autor_id) && postVisible(x.post_id)),
    comunidad_reportes: () => esCoach(),
    comunidad_retos: () => esCoach() || soyMiembro(),
    comunidad_cupos: () => false,
    // Como la 029: los votos, como las reacciones; los ánimos, los que uno manda y los que recibe
    // (114) de una encuesta anónima, cada uno solo ve su voto (tampoco el coach los de los demás)
    comunidad_votos: (x) => (x.autor_id === sesion?.user.id || !encuestaAnonima(x.post_id)) && (esCoach() || (soyMiembro() && autorVisible(x.autor_id) && postVisible(x.post_id))),
    comunidad_animos: (x) => esCoach() || (soyMiembro() && ((x.para === sesion?.user.id && autorVisible(x.de)) || (x.de === sesion?.user.id && autorVisible(x.para)))),
    // Como la 041: los 💪 a comentarios, como las reacciones (del comentario que se ve); las bienvenidas, como los ánimos
    comunidad_comentario_reacciones: (x) => esCoach() || (soyMiembro() && autorVisible(x.autor_id) && comentarioEquipoVisible(x.comentario_id)),
    comunidad_bienvenidas: (x) => esCoach() || (soyMiembro() && ((x.para === sesion?.user.id && autorVisible(x.de)) || (x.de === sesion?.user.id && autorVisible(x.para)))),
    // Como la 042: las parejas, cada uno las suyas (con quien sigue dentro; el coach, todas); el reparto de los equipos, solo el coach
    comunidad_companeros: (x) => esCoach() || (soyMiembro() && ((x.de === sesion?.user.id && autorVisible(x.para)) || (x.para === sesion?.user.id && autorVisible(x.de)))),
    comunidad_reto_equipos: () => esCoach(),
    // Como la 043: lo guardado, solo su dueño; las preguntas frecuentes, los de dentro y el coach
    comunidad_guardados: (x) => x.perfil_id === sesion?.user.id,
    comunidad_preguntas: () => esCoach() || soyMiembro(),
    // Como la 044: los eventos, dentro; quién va, como las reacciones; las plantillas y la moderación, el coach
    comunidad_eventos: () => esCoach() || soyMiembro(),
    comunidad_evento_asistentes: (x) => esCoach() || (soyMiembro() && autorVisible(x.perfil_id)),
    comunidad_plantillas: () => esCoach(),
    comunidad_destacados: (d) => esCoach() || destacadoVisible(d),
    comunidad_moderacion: () => esCoach(),
    // (045) los aniversarios ya puestos, solo la base
    comunidad_aniversarios: () => false,
    // (053) los duelos, los dos y el coach; la intención y el voto al compañero, cada uno el suyo; los padrinos, los de dentro
    comunidad_duelos: (x) => esCoach() || (soyMiembro() && (x.de === sesion?.user.id || x.para === sesion?.user.id)),
    comunidad_intenciones: (x) => esCoach() || x.perfil_id === sesion?.user.id,
    comunidad_padrinos: (x) => esCoach() || (soyMiembro() && (x.nuevo === sesion?.user.id || x.padrino === sesion?.user.id)),
    comunidad_votos_semana: (x) => esCoach() || x.de === sesion?.user.id,
    // (050) la personalización, solo por sus funciones
    personal_atleta: () => false,
    mensajes_coach: () => false,
    musica_coach: () => false,
    // (051) las integraciones, solo por sus funciones
    integraciones: () => false,
    reloj: () => false,
    salud_diaria: () => false,
    salud_copias: () => false,
    atajos_coach: () => false,
    contacto_atleta: () => false,
    // Como la 030: los mensajes y avisos programados no los ve el atleta hasta su hora; las tareas, el coach y su atleta
    // (y, como en la base, cada atleta solo ve sus mensajes y los avisos para todos o para él)
    comentarios: (x) => esCoach() || (x.atleta_id === miAtletaId() && (!x.enviar_en || Date.parse(x.enviar_en) <= Date.now())),
    avisos: (x) => esCoach() || ((x.atleta_id == null || x.atleta_id === miAtletaId()) && (!x.enviar_en || Date.parse(x.enviar_en) <= Date.now())),
    // Las notificaciones, cada uno las suyas; el atleta, las pendientes solo cuando ya tocan (las de lo programado)
    notificaciones: (x) => x.usuario_id === sesion?.user.id && (esCoach() || x.estado !== 'pendiente' || Date.parse(x.enviar_desde) <= Date.now()),
    tareas: (x) => esCoach() || x.atleta_id === miAtletaId(),
    tareas_plantillas: () => esCoach(),
    // Como la 032: reacciones, de las dos partes y en lo que se ve; destacados, cada uno los suyos; el estado de las
    // conversaciones, solo el coach; la presencia, la propia y la de la otra parte (si los dos la enseñan)
    comentario_reacciones: (x) => comentarioVisible(x.comentario_id),
    comentario_destacados: (x) => x.usuario_id === sesion?.user.id && comentarioVisible(x.comentario_id),
    conversacion_estado: () => esCoach(),
    presencia: (x) => x.usuario_id === sesion?.user.id || (x.visible !== false && presenciaPuedoVer(x.usuario_id)),
    chat_cupos: () => false,
    // Como la 033: lo fijado, el coach y ese atleta (mientras no caduca); los silencios, cada uno los suyos; las listas
    // de difusión, solo el coach
    conversacion_fijado: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId() && (x.hasta == null || Date.parse(x.hasta) > Date.now())),
    chat_silencios: (x) => x.usuario_id === sesion?.user.id,
    listas_difusion: () => esCoach(),
    listas_difusion_miembros: () => esCoach(),
    // Como la 034: las encuestas, el coach y el atleta de esa conversación (de mensajes ya salidos); el voto, el coach y él
    encuestas_chat: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId() && comentarioVisible(x.comentario_id)),
    encuesta_votos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 155: los eventos del chat, el coach y el atleta de esa conversación; el aviso de ausencia, todos con sesión
    chat_eventos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    coach_ausencia: () => !!sesion?.user,
    // Como la 034: la versión de la política vista, la propia (y el coach, todas)
    privacidad_vista: (x) => x.usuario_id === sesion?.user.id || esCoach(),
    // Como la 035: la corrección (con sus horas), solo el coach: el atleta lee la suya con video_correcciones() (días);
    // las listas de puntos clave, solo el coach
    video_revisiones: () => esCoach(),
    tecnica_plantillas: () => esCoach(),
    // Como la 037: recordatorios, frases y vídeos modelo, solo el coach (el atleta lee sus recordatorios activos con
    // recordatorios_activos() y los vídeos modelo con videos_modelo_de()); la valoración, el coach y su atleta
    recordatorios_tecnica: () => esCoach(),
    frases_correccion: () => esCoach(),
    videos_modelo: () => esCoach(),
    // Como la 039: la velocidad mínima de cada ejercicio, solo el coach (el atleta la lee con umbrales_velocidad_de())
    umbrales_velocidad: () => esCoach(),
    // Como la 040: la revisión semanal, solo el coach
    revisiones_semanales: () => esCoach(),
    // Como la 082: los ajustes de la revisión, solo su coach
    revision_ajustes: (x) => esCoach() && x.usuario_id === sesion?.user.id,
    // Como la 083: lo apartado o fijado en «Revisar», solo su coach
    revisar_apartados: (x) => esCoach() && x.usuario_id === sesion?.user.id,
    // Como la 085: lo de la lista de Atletas, solo su coach
    atletas_panel: (x) => esCoach() && x.usuario_id === sesion?.user.id,
    panel_ajustes: (x) => esCoach() && x.usuario_id === sesion?.user.id,
    // Como la 086: tu manera de escribir en «A quién escribir», solo su coach
    radar_ajustes: (x) => esCoach() && x.usuario_id === sesion?.user.id,
    // Como la 056: lo de carrera, el coach y su atleta (la biblioteca de recetas, solo el coach)
    carrera_atleta: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_mananas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_eventos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_semanas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_peticiones: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_revisiones: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    carrera_recetas: () => esCoach(),
    esencial_notas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (103) lo del panel de FBE Esencial, solo el coach; el motivo de baja, también su atleta
    esencial_ajustes: () => esCoach(),
    esencial_ajustes_registro: () => esCoach(),
    esencial_contactos: () => esCoach(),
    esencial_consultas: () => esCoach(),
    esencial_bajas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (105) el perfil del cuestionario de nutrición: él lo ve (lo escribe nutricion_plan_motor); el coach, todo
    nutricion_perfiles: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (106) el historial de sus revisiones de cada 4 semanas: lo ve él (y el coach); solo lo escribe la revisión
    nutricion_revisiones: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (107) su lista de medicación: la ve él (la escribe guardar_medicacion) y el coach
    medicacion_atleta: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (108) sus pruebas: las ve él (las escribe guardar_prueba) y el coach
    pruebas_fisicas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (109) sus molestias fuera del check-in: las ve él (las escribe apuntar_dolor) y el coach
    dolor_registros: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    video_autoevaluacion: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 057: las guías publicadas, sus fichas y sus enlaces los ven los atletas; el coach, todo
    guias: (x) => esCoach() || (!!miAtletaId() && x.publicada),
    fichas_ejercicio: (x) => esCoach() || (!!miAtletaId() && tabla('guias').some((g) => g.id === x.guia_id && g.publicada)),
    ejercicios_fichas: (x) => esCoach() || (!!miAtletaId() && tabla('fichas_ejercicio').some((f) => f.id === x.ficha_id && tabla('guias').some((g) => g.id === f.guia_id && g.publicada))),
    // Como la 055: las recetas del equipo que se guarda cada atleta (él las suyas; el coach, todas)
    recetas_favoritas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    conceptos_leidos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 122: cada atleta, las suyas; el coach, todas
    series_referencia: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    referencia_permisos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 123: cada atleta, lo suyo; el coach, todo
    esencial_arbol: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 126: las fases, solo el coach (el atleta las ve sin notas con plan_anual_mio); la fecha clave, también él
    plan_fases: () => esCoach(),
    plan_pruebas: () => esCoach(),
    // Como la 160: el atleta, lo suyo; el coach, solo si el atleta lo ha encendido
    apuntes_permiso: (x) => veApuntes(x.atleta_id), tension_tomas: (x) => veApuntes(x.atleta_id), analiticas: (x) => veApuntes(x.atleta_id),
    plan_fecha_clave: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // Como la 059: el canal, los atletas si está activo; lo visto, cada atleta lo suyo y el coach todo
    youtube_canal: (x) => esCoach() || (!!miAtletaId() && x.activo !== false),
    videos_vistos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (060) la novedad de la semana (publicada, para los atletas), la travesía y los apuntes vistos (cada uno lo suyo)
    novedades: (x) => esCoach() || (!!miAtletaId() && x.publicada === true),
    travesia_semanas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    apuntes_vistos: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    travesia_envios: () => false,   // (solo para sumar_travesia())
    // (062) el rango y la etapa del día, cada uno lo suyo y el coach todo; los aullidos, los que ha mandado (y el coach)
    travesia_perfil: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    travesia_dia: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    travesia_aullidos: (x) => esCoach() || x.de === sesion?.user.id,
    // (063) la liga, cada uno la suya; el reto del equipo y la fiesta, solo el coach (los demás, con travesia_equipo())
    travesia_liga: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    // (065, revisión) los puntos de apuntes, como la travesía; los duelos, solo el coach (el atleta, con apuntes_duelos_mios)
    apuntes_semanas: (x) => esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()),
    apuntes_duelos: () => esCoach(),
    travesia_reto_equipo: () => esCoach(),
    travesia_fiesta: () => esCoach(),
    // (068) las frases del coach: las ve él y cualquier atleta con ficha (para descargar los audios)
    voces_coach: () => esCoach() || (!!miAtletaId() && !deBaja()),
  };
  const comentarioVisible = (id) => { const c = buscar('comentarios', id); return !!c && VISIBLE.comentarios(c); };
  const programadoAun = (c) => !!c?.enviar_en && Date.parse(c.enviar_en) > Date.now();
  const comentarioReaccionable = (id) => { const c = buscar('comentarios', id); return !!c && !c.eliminado_en && !programadoAun(c) && (esCoach() || (!!miAtletaId() && c.atleta_id === miAtletaId())); };
  const presenciaMiaVisible = () => tabla('presencia').find((x) => x.usuario_id === sesion?.user.id)?.visible !== false;
  const presenciaPuedoVer = (pid) => !!sesion && pid !== sesion.user.id && presenciaMiaVisible()
    && ((esCoach() && tabla('atletas').some((a) => a.perfil_id === pid)) || (!!miAtletaId() && perfilDe(pid)?.rol === 'coach'));
  function gastarCupoChat(tipo) {
    const uid = sesion?.user.id;
    if (!uid || esCoach()) return;
    db.chat_cupos = tabla('chat_cupos').filter((c) => Date.parse(c.creado_en) > Date.now() - 2 * 3600000);
    if (tabla('chat_cupos').filter((c) => c.perfil_id === uid && c.tipo === tipo && Date.parse(c.creado_en) > Date.now() - 3600000).length >= CUPO_CHAT[tipo]) throw new Error(AVISO_CUPO_CHAT[tipo]);
    tabla('chat_cupos').push({ perfil_id: uid, tipo, creado_en: ahora() });
  }
  // Como la 032: el hilo de un mensaje (el chat, una sesión, un check-in o un vídeo del diario)
  function gastarCupoCoach(tipo, n) {
    const uid = sesion?.user.id;
    db.chat_cupos = tabla('chat_cupos').filter((c) => Date.parse(c.creado_en) > Date.now() - 2 * 3600000);
    if (tabla('chat_cupos').filter((c) => c.perfil_id === uid && c.tipo === tipo && Date.parse(c.creado_en) > Date.now() - 3600000).length + n > CUPO_COACH[tipo]) throw new Error(AVISO_CUPO_CHAT[tipo]);
    for (let i = 0; i < n; i++) tabla('chat_cupos').push({ perfil_id: uid, tipo, creado_en: ahora() });
  }
  const hiloDe = (c) => [c.sesion_id || null, c.checkin_id || null, c.adjunto ? null : c.archivo_id || null].join('|');
  // Como la 032: las horas del estado de una conversación las pone la base; archivar desfija; 3 fijadas como mucho
  function prepararEstadoConversacion(f, antes) {
    f.fijada_en = f.fijada_en == null ? null : antes?.fijada_en || ahora();
    f.archivada_en = f.archivada_en == null ? null : antes?.archivada_en || ahora();
    if (f.archivada_en) f.fijada_en = null;
    f.no_leida = !!f.no_leida;
    // Como la 155: las etiquetas, de las cinco que hay y sin repetir
    f.etiquetas = Array.isArray(f.etiquetas) ? f.etiquetas : (antes?.etiquetas || []);
    if (f.etiquetas.length > 5 || new Set(f.etiquetas).size !== f.etiquetas.length || f.etiquetas.some((e) => !['revisar', 'nuevo', 'seguimiento', 'pago', 'pausa'].includes(e))) throw new Error('new row for relation "conversacion_estado" violates check constraint "conversacion_etiquetas_validas"');
    if (f.fijada_en && tabla('conversacion_estado').filter((e) => e.fijada_en && e.atleta_id !== f.atleta_id).length >= 3) throw new Error('Puedes fijar 3 conversaciones como mucho');
    f.actualizado_en = ahora();
  }
  // Como la 032 (revisión): vaciar un mensaje (eliminar para todos), la cola de Storage y lo que Storage deja ver y borrar
  function vaciarComentario(c) {
    Object.assign(c, { texto: 'Se eliminó este mensaje', dibujo: null, pegatina: null, responde_a: null, responde_seg: null, editado_en: null, eliminado_en: c.eliminado_en || ahora(), archivo_id: c.adjunto ? null : c.archivo_id, resumen_sesion: false });
    db.comentario_reacciones = tabla('comentario_reacciones').filter((r) => r.comentario_id !== c.id);
    db.comentario_destacados = tabla('comentario_destacados').filter((d) => d.comentario_id !== c.id);
    // Como la 033: si estaba fijado, se desfija
    db.conversacion_fijado = tabla('conversacion_fijado').filter((f) => f.comentario_id !== c.id);
    // Como la 034: su encuesta (y su voto), fuera
    db.chat_eventos = tabla('chat_eventos').filter((e) => e.comentario_id !== c.id);   // (155)
    const enc = tabla('encuestas_chat').filter((e) => e.comentario_id === c.id).map((e) => e.id);
    if (enc.length) { db.encuestas_chat = tabla('encuestas_chat').filter((e) => !enc.includes(e.id)); db.encuesta_votos = tabla('encuesta_votos').filter((v) => !enc.includes(v.encuesta_id)); }
    db.notificaciones = tabla('notificaciones').filter((n) => !(n.clave === `comentario:${c.id}` && n.estado === 'pendiente'));
    // Como la 038: su respuesta en vídeo se va con él
    if (c.video_respuesta_id && buscar('archivos', c.video_respuesta_id)?.tipo === 'adjunto') borrarCascada('archivos', [c.video_respuesta_id]);
  }
  // (045: la clave es el bucket y la ruta)
  const encolar = (rutas, bucket = 'archivos') => { for (const r of rutas) if (r && !tabla('storage_por_borrar').some((x) => x.ruta === r && (x.bucket || 'archivos') === bucket)) tabla('storage_por_borrar').push({ ruta: r, bucket, creado_en: ahora() }); };
  // (038) también el vídeo de una respuesta en el hilo de un vídeo
  const archivoConMensajes = (id) => tabla('comentarios').some((c) => c.archivo_id === id || c.video_respuesta_id === id);
  // Como la 033: quién subió un archivo (lo pone la base; los de la demo de antes, de quien escribió su mensaje)
  const subidoPor = (a) => a?.subido_por ?? (tabla('comentarios').some((c) => c.archivo_id === a?.id && c.autor === 'atleta') ? 'atleta'
    : tabla('comentarios').some((c) => c.archivo_id === a?.id && c.autor === 'coach') ? 'coach' : null);
  const archivoDeRuta = (ruta) => tabla('archivos').find((a) => a.ruta === ruta || a.poster_ruta === ruta);
  const archivoVisible = (ruta) => { if (esCoach()) return true; if (modeloVisible(ruta)) return true; if (videoDelMuroVisible(ruta)) return true; const a = archivoDeRuta(ruta); return !!a && !!miAtletaId() && a.atleta_id === miAtletaId() && ruta.split('/')[0] === miAtletaId(); };
  // Como la 141 (fbe_archivos_comunidad_ver): un vídeo de técnica compartido en el muro, a quien ve su publicación
  const videoDelMuroVisible = (ruta) => tabla('archivos').some((a) => a.ruta === ruta && a.tipo === 'video_tecnica' && tabla('comunidad_posts').some((x) => x.video_archivo_id === a.id && postVisible(x.id)));
  // Como la 037 (fbe_modelos_ver): un vídeo modelo (o su miniatura), a los atletas vinculados que no están de baja; nada más de modelos/
  const modeloVisible = (ruta) => String(ruta || '').split('/')[0] === 'modelos' && !!miAtletaId() && !deBaja() && tabla('videos_modelo').some((m) => m.ruta === ruta || m.poster_ruta === ruta);
  const archivoBorrable = (ruta) => {
    if (esCoach()) return true;
    const a = archivoDeRuta(ruta);
    // (156) la foto o el vídeo de ver una vez que le ha mandado su coach, una vez abierto
    if (a?.tipo === 'una_vez') return a.atleta_id === miAtletaId() && tabla('comentarios').some((c) => c.archivo_id === a.id && c.una_vez && c.autor === 'coach' && c.una_vez_abierta_en);
    return !!a && archivoVisible(ruta) && !DEL_CHAT.includes(a.tipo);
  };
  // Como la 033: las fotos, los vídeos y los documentos del chat; (034) y las notas de voz
  const DEL_CHAT = ['adjunto', 'documento', 'audio'];
  const deBajaYo = () => !esCoach() && deBaja();
  const miAtletaId = () => tabla('atletas').find((a) => a.perfil_id === sesion?.user.id)?.id || null;
  // (043: también las de comunidad_posts.fotos)
  const usaFoto = (x, ruta) => x.foto_ruta === ruta || (Array.isArray(x.fotos) && x.fotos.includes(ruta));
  // (073) la portada: la suya, el coach y, si los dos están en la comunidad, el equipo
  const enComunidad = (pid) => comunidadActiva() && tabla('comunidad_miembros').some((m) => m.perfil_id === pid && !m.salido_en && !m.bloqueado);
  const portadaVisible = (ruta) => tabla('portadas').some((p) => p.ruta === ruta && (p.perfil_id === sesion?.user.id || esCoach() || (enComunidad(p.perfil_id) && enComunidad(sesion?.user.id))));
  // (113) y las notas de voz (de una pregunta o de un comentario), que van en el mismo bucket
  const usaRuta = (x, ruta) => usaFoto(x, ruta) || x.audio_ruta === ruta;
  // (114) y las fotos de los comentarios
  const usaRutaK = (k, ruta) => k.audio_ruta === ruta || (k.foto_ruta != null && k.foto_ruta === ruta);
  const fotoVisible = (ruta) => esCoach() || (!!miAtletaId() && ruta.split('/')[0] === miAtletaId()) || tabla('comunidad_posts').some((x) => usaRuta(x, ruta) && postVisible(x.id))
    || tabla('comunidad_comentarios').some((k) => usaRutaK(k, ruta) && comentarioEquipoVisible(k.id));
  const fotoRegistrada = (ruta) => veComunidad() && (tabla('comunidad_posts').some((x) => usaRuta(x, ruta) && x.autor_id === sesion?.user.id && !x.oculta && Date.parse(x.creado_en) > Date.now() - 15 * 60000)
    || tabla('comunidad_comentarios').some((k) => usaRutaK(k, ruta) && k.autor_id === sesion?.user.id && !k.oculto && Date.parse(k.creado_en) > Date.now() - 15 * 60000));
  const fotoBorrable = (ruta) => !!miAtletaId() && ruta.split('/')[0] === miAtletaId() && !tabla('comunidad_posts').some((x) => usaRuta(x, ruta))
    && !tabla('comunidad_comentarios').some((k) => usaRutaK(k, ruta)) && !tabla('comunidad_reportes').some((r) => usaCopia(r, ruta) && !r.resuelto_en);
  // (043, revisión) el aviso al coach guarda todas las fotos de lo avisado (copia_fotos) hasta que se resuelve
  function usaCopia(r, ruta) { return r.copia_foto === ruta || (Array.isArray(r.copia_fotos) && r.copia_fotos.includes(ruta)); }
  const sinPermiso = () => new Error('new row violates row-level security policy');
  // Cupos diarios (comunidad_cupos: no se borra con lo publicado)
  function gastarCupo(tipo) {
    const uid = sesion?.user.id;
    if (!uid || esCoach()) return;
    const max = tipo === 'comentario' ? 100 : tipo === 'animo' ? 40 : tipo === 'voto' ? 30 : 20;
    const usados = tabla('comunidad_cupos').filter((c) => c.perfil_id === uid && c.tipo === tipo && Date.parse(c.creado_en) > Date.now() - 864e5).length;
    if (usados >= max) throw new Error(tipo === 'post' ? 'Has publicado 20 veces en las últimas 24 horas: espera un poco' : tipo === 'comentario' ? 'Has escrito 100 comentarios en las últimas 24 horas: espera un poco'
      : tipo === 'animo' ? 'Has mandado 40 ánimos en las últimas 24 horas: mañana, más' : tipo === 'voto' ? 'Has votado 30 veces en las últimas 24 horas: mañana, más'
        : 'Has avisado 20 veces en las últimas 24 horas: escribe a tu coach');
    tabla('comunidad_cupos').push({ id: tabla('comunidad_cupos').length + 1, perfil_id: uid, tipo, creado_en: ahora() });
  }
  // Un nombre que se puede usar en el equipo (null) o por qué no
  const DIACRITICOS = new RegExp('[\\u0300-\\u036f]', 'g'); // (en un texto: el empaquetado deja ASCII puro)
  const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(DIACRITICOS, '');
  function problemaNombre(v, atletaId) {
    if (!(v.length >= 2 && v.length <= 40 && textoVisible(v))) return 'Tu nombre en el equipo, de 2 a 40 letras';
    const n = normal(v);
    if (/(^|[^a-z0-9])(coach|entrenador|entrenadora|fbe)([^a-z0-9]|$)/.test(n)) return 'Ese nombre se confunde con el del coach: elige otro';
    if (tabla('perfiles').some((p) => p.rol === 'coach' && String(p.nombre || '').trim() && n.split(' ')[0] === normal(String(p.nombre).trim()).split(' ')[0])) return 'Ese nombre se confunde con el del coach: elige otro';
    if (tabla('comunidad_miembros').some((m) => !m.salido_en && m.atleta_id !== atletaId && m.nombre.toLowerCase() === v.toLowerCase())) return 'Ya hay alguien en el equipo con ese nombre: elige otro';
    return null;
  }
  // Como la 029: de las menciones quedan solo quienes están dentro (o el coach), nunca el autor, sin repetir y 5 como mucho
  const limpiarMenciones = (ids, autor) => [...new Set((Array.isArray(ids) ? ids : []).filter((x) => x && x !== autor && (perfilDe(x)?.rol === 'coach' || esMiembro(x)) && !hayBloqueo(autor, x)))].slice(0, 5); // (113: sin bloqueos)
  function prepararPost(f) {
    const uid = sesion?.user.id;
    Object.assign(f, { autor_id: uid, creado_en: ahora(), oculta: false, sesion_id: null, resumen: null, reto_id: null });
    const encuestaLimpia = (e) => {
      if (!e || typeof e !== 'object' || !Array.isArray(e.opciones)) throw new Error('Una encuesta lleva de 2 a 4 opciones');
      const cierre = e.cierre ? Date.parse(e.cierre) : null;
      if (e.cierre && !Number.isFinite(cierre)) throw new Error('El cierre de la encuesta no es una fecha válida');
      if (cierre != null && cierre <= Date.now() + 5 * 60000) throw new Error('El cierre de la encuesta, más adelante (o sin cierre)');
      return { opciones: e.opciones.map((o) => String(o ?? '').trim()), cierre: cierre != null ? new Date(cierre).toISOString() : null,
        // (114) anónima y de varias respuestas
        ...(e.anonima === true ? { anonima: true } : {}), ...(e.varias === true ? { varias: true } : {}) };
    };
    if (esCoach()) {
      f.atleta_id = null;
      f.cita_post_id = null;
      if (f.tipo !== 'aviso' && f.tipo !== 'encuesta' && f.tipo !== 'momento') throw new Error('Como coach, en el muro publicas avisos, encuestas y momentos');
      if (f.foto_ruta && (!['aviso', 'momento'].includes(f.tipo) || !String(f.foto_ruta).startsWith('coach/'))) throw new Error('La foto no va en su sitio');
      f.encuesta = f.tipo === 'encuesta' ? encuestaLimpia(f.encuesta) : null;
      // (143) para un grupo: solo avisos, encuestas y momentos
      if (!['corredores', 'nuevos', 'esencial'].includes(f.para_grupo) || !['aviso', 'encuesta', 'momento'].includes(f.tipo)) f.para_grupo = null;
    } else {
      if (!soyMiembro()) throw sinPermiso();
      f.para_grupo = null;
      f.atleta_id = miAtletaId();
      f.fijada = false;
      if (f.tipo !== 'post' && f.tipo !== 'momento' && f.tipo !== 'encuesta') throw new Error('Los avisos son del coach, y los entrenos y los logros se comparten desde su sitio');
      // (053) una encuesta al día por atleta, sin programar ni fotos
      if (f.tipo === 'encuesta') {
        if (tabla('comunidad_posts').some((x) => x.autor_id === uid && x.tipo === 'encuesta' && Date.parse(x.creado_en) > Date.now() - 864e5)) throw new Error('Una encuesta al día: mañana, otra');
        f.encuesta = encuestaLimpia(f.encuesta);
        f.publicar_en = null; f.foto_ruta = null; f.fotos = null;
      } else f.encuesta = null;
      if (f.foto_ruta && !String(f.foto_ruta).startsWith(`${f.atleta_id}/`)) throw new Error('La foto no va en su sitio');
      // (053) citar: una publicación que se ve, que no sea un momento ni la propia, y con texto
      if (f.cita_post_id) {
        if (f.tipo !== 'post') throw new Error('Solo una publicación normal cita a otra');
        const c = buscar('comunidad_posts', f.cita_post_id);
        if (!c || c.tipo === 'momento' || c.autor_id === uid || !postVisible(c.id)) throw new Error('Esa publicación ya no está (o es tuya)');
        if (!String(f.texto || '').trim()) throw new Error('Al citar, escribe algo');
      } else f.cita_post_id = null;
    }
    f.menciones = limpiarMenciones(f.menciones, uid);
    // Como la 043 (comunidad_post_tema): el tema que toca, las fotos en la carpeta de la primera y sin mejor respuesta
    f.mejor_comentario = null;
    if (f.tipo === 'post' && f.tema === 'avisos') throw new Error('Los avisos son del coach: elige otro tema');
    f.tema = temaAlPublicar(f.tipo, f.tema, esCoach());
    // Como la 045 (comunidad_post_momento): un momento, una foto y una línea de hasta 140, sin tema, varias fotos ni menciones
    if (f.tipo === 'momento') {
      const l = limpiarMomento(f.texto);
      if (l.error) throw new Error('La línea de un momento, hasta 140 letras');
      if (!f.foto_ruta) throw new Error('Un momento lleva una foto');
      Object.assign(f, { texto: l.texto, tema: null, fotos: null, menciones: [] });
    }
    if (f.fotos != null && (!Array.isArray(f.fotos) || f.fotos.some((x) => !x || String(x).split('/')[0] !== String(f.foto_ruta || '').split('/')[0]))) throw new Error('La foto no va en su sitio');
    // (revisión) una foto, en una sola publicación (aunque la otra esté oculta) y no la de un aviso abierto al coach
    const rutas = [f.foto_ruta, ...(Array.isArray(f.fotos) ? f.fotos : [])].filter(Boolean);
    // (045, revisión) ni la de un momento caducado que espera a borrarse de Storage
    if (rutas.some((r) => tabla('comunidad_posts').some((x) => x.id !== f.id && usaFoto(x, r)) || tabla('comunidad_comentarios').some((k) => k.foto_ruta === r) || tabla('comunidad_reportes').some((k) => !k.resuelto_en && usaCopia(k, r))
      || tabla('storage_por_borrar').some((x) => x.bucket === 'comunidad' && x.ruta === r))) throw new Error('Esa foto ya está en otra publicación');
    // Como la 044 (comunidad_post_programar): lo programado, un aviso o una encuesta del coach de 30 s a 90 días vista; sale con la
    // fecha de su hora y sin menciones
    if (f.publicar_en != null && !(Date.parse(f.publicar_en) > Date.now() + 30000)) f.publicar_en = null;
    if (f.publicar_en != null) {
      if (!esCoach()) throw new Error('Solo el coach programa publicaciones');
      if (!['aviso', 'encuesta'].includes(f.tipo)) throw new Error('Se programan los avisos y las encuestas');
      if (Date.parse(f.publicar_en) > Date.now() + 90 * 864e5) throw new Error('Como mucho a 90 días vista');
      if (f.tipo === 'encuesta' && f.encuesta?.cierre && Date.parse(f.encuesta.cierre) <= Date.parse(f.publicar_en) + 5 * 60000) throw new Error('El cierre de la encuesta, después de publicarla');
      f.publicar_en = new Date(Date.parse(f.publicar_en)).toISOString();
      f.creado_en = f.publicar_en;
      f.menciones = [];
    }
    // (044, comunidad_post_moderar) silenciado no; el modo lento; con una palabra filtrada, retenida
    f.retenida = !['aviso', 'encuesta'].includes(f.tipo) && moderarEntrada(uid, ['post', 'momento'].includes(f.tipo), f.texto);
    prepararPost113(f);
    gastarCupo('post');
  }
  // Como la 113 (comunidad_post_113): el vídeo, solo en un aviso del coach; la frase de las fotos, solo con fotos; la nota de voz, solo
  // en una pregunta y de su carpeta (y si no hay texto, el suyo); sin editar ni fijar en el perfil al publicar
  function prepararPost113(f) {
    f.editado_en = null; f.fijada_perfil_en = null;
    // (114, comunidad_post_114) nada se publica ya destacado ni con un comentario fijado; una receta, solo con su función
    f.destacada_hasta = null; f.comentario_fijado = null;
    if (f.tipo !== 'receta') f.receta_id = null;
    if (f.tipo !== 'aviso' || f.atleta_id) { f.video_id = null; f.video_titulo = null; }
    if (f.video_id != null && (!/^[A-Za-z0-9_-]{11}$/.test(String(f.video_id)) || !textoCorto(f.video_titulo, 200) || !String(f.video_titulo || '').trim())) throw new Error('Ese vídeo no se puede compartir');
    const conFotos = !!f.foto_ruta || (Array.isArray(f.fotos) && f.fotos.length > 0);
    f.foto_alt = conFotos ? (String(f.foto_alt ?? '').replace(/\s+/g, ' ').trim() || null) : null;
    if (f.foto_alt && f.foto_alt.length > 300) throw new Error('La frase de la foto, hasta 300 letras');
    if (f.audio_ruta != null) {
      if (f.tipo !== 'post' || f.tema !== 'pregunta') throw new Error('La nota de voz va en las preguntas al coach');
      if (String(f.audio_ruta).split('/')[0] !== String(f.atleta_id || 'coach')) throw new Error('La nota de voz no va en su sitio');
      if (!(Number(f.audio_seg) >= 1 && Number(f.audio_seg) <= 60)) throw new Error('La nota de voz, hasta un minuto');
      if (!String(f.texto || '').trim()) f.texto = 'Pregunta en una nota de voz';
    } else f.audio_seg = null;
  }
  // Como fbe_privado.comunidad_moderar_entrada (044): para un atleta (el coach nunca), silenciado no publica ni comenta; con el modo
  // lento, una publicación cada X minutos; devuelve si lleva una palabra filtrada (y entonces se retiene)
  function moderarEntrada(autor, publicacion, texto) {
    if (!autor || perfilDe(autor)?.rol === 'coach') return false;
    const hasta = tabla('comunidad_miembros').find((m) => m.perfil_id === autor)?.silenciado_hasta;
    if (hasta && Date.parse(hasta) > Date.now()) {
      const p = partesMadrid(hasta);
      throw new Error(`Tu coach ha pausado tus publicaciones y comentarios hasta el ${Number(p.fecha.slice(8))}/${Number(p.fecha.slice(5, 7))} a las ${p.hora}. Mientras, puedes leer y reaccionar.`);
    }
    const m = tabla('comunidad_moderacion').find((x) => x.id === true) || { palabras: [], lento_min: 0 };
    if (publicacion && m.lento_min > 0) {
      const ultima = tabla('comunidad_posts').filter((x) => x.autor_id === autor && ['post', 'momento'].includes(x.tipo)).map((x) => x.creado_en).sort().at(-1); // (045: y los momentos)
      if (ultima && Date.parse(ultima) > Date.now() - m.lento_min * 60000) {
        throw new Error(`Modo lento: una publicación cada ${m.lento_min} minutos. Podrás volver a publicar a las ${partesMadrid(new Date(Date.parse(ultima) + m.lento_min * 60000)).hora}.`);
      }
    }
    return textoFiltrado(texto, m.palabras || []);
  }
  // Como comunidad_evento_preparar (044): las fechas las pone la base; nuevo (o con otra hora), más adelante y como mucho a un
  // año; cancelado, no se descancela
  function prepararEvento(f, antes = null) {
    if (!antes) {
      f.creado_en = ahora(); f.cancelado_en = null;
      // (053) un atleta propone una quedada como él mismo, con hasta 3 abiertas y 30 plazas
      if (!esCoach()) {
        f.creado_por = sesion?.user.id;
        if (tabla('comunidad_eventos').filter((e) => e.creado_por === f.creado_por && !e.cancelado_en && Date.parse(e.empieza_en) > Date.now()).length >= 3) throw new Error('Como mucho tres quedadas abiertas a la vez');
        if (f.plazas != null && f.plazas !== '' && Number(f.plazas) > 30) throw new Error('Una quedada, hasta 30 plazas');
      }
    } else {
      f.creado_en = antes.creado_en;
      f.creado_por = antes.creado_por ?? null;
      f.cancelado_en = antes.cancelado_en || (f.cancelado_en ? ahora() : null);
    }
    f.actualizado_en = ahora();
    f.titulo = String(f.titulo ?? '').trim();
    f.lugar = String(f.lugar ?? '').trim();
    f.descripcion = String(f.descripcion ?? '').trim() || null;
    f.plazas = f.plazas == null || f.plazas === '' ? null : Number(f.plazas);
    if ((!antes || f.empieza_en !== antes.empieza_en) && !f.cancelado_en) {
      const t = Date.parse(f.empieza_en);
      if (!(t > Date.now())) throw new Error('El evento, más adelante (esa hora ya ha pasado)');
      if (t > Date.now() + 366 * 864e5) throw new Error('El evento, como mucho dentro de un año');
      f.empieza_en = new Date(t).toISOString();
    }
  }
  function prepararComentarioComunidad(f) {
    const uid = sesion?.user.id;
    if (!(esCoach() || soyMiembro()) || !postVisible(f.post_id)) throw sinPermiso();
    Object.assign(f, { autor_id: uid, creado_en: ahora(), oculto: false, atleta_id: esCoach() ? null : miAtletaId() });
    f.menciones = limpiarMenciones(f.menciones, uid);
    // (045) un momento no lleva comentarios; una pegatina lleva su texto y ninguna mención
    if (buscar('comunidad_posts', f.post_id)?.tipo === 'momento') throw new Error('Los momentos no llevan comentarios: reacciona');
    if (f.pegatina != null) {
      if (!pegatinaValida(f.pegatina)) throw new Error('Esa pegatina no existe');
      Object.assign(f, { texto: textoPegatina(f.pegatina), menciones: [] });
    }
    // (113) una nota de voz de hasta un minuto, de su carpeta (y si no hay texto, «Nota de voz»); no con una pegatina
    if (f.audio_ruta != null) {
      if (f.pegatina != null) throw new Error('Una pegatina o una nota de voz, no las dos');
      if (String(f.audio_ruta).split('/')[0] !== String(f.atleta_id || 'coach')) throw new Error('La nota de voz no va en su sitio');
      if (!(Number(f.audio_seg) >= 1 && Number(f.audio_seg) <= 60)) throw new Error('La nota de voz, hasta un minuto');
      if (!String(f.texto || '').trim()) f.texto = 'Nota de voz';
    } else f.audio_seg = null;
    // (114) una foto, de su carpeta y en un solo sitio, sola (sin pegatina ni nota de voz); sin texto, «Foto». Nunca «editado» al comentar
    f.editado_en = null;
    if (f.foto_ruta != null) {
      if (f.pegatina != null || f.audio_ruta != null) throw new Error('Una foto, una pegatina o una nota de voz: una sola cosa');
      if (String(f.foto_ruta).split('/')[0] !== String(f.atleta_id || 'coach')) throw new Error('La foto no va en su sitio');
      if (!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)\/[A-Za-z0-9]{8,40}\.jpg$/.test(String(f.foto_ruta))) throw new Error('violates check constraint "comunidad_comentarios_foto_valida"');
      const r = f.foto_ruta;
      if (tabla('comunidad_posts').some((x) => usaFoto(x, r)) || tabla('comunidad_comentarios').some((k) => k.foto_ruta === r) || tabla('comunidad_reportes').some((k) => !k.resuelto_en && usaCopia(k, r))
        || tabla('storage_por_borrar').some((x) => x.bucket === 'comunidad' && x.ruta === r)) throw new Error('Esa foto ya está en otra publicación');
      if (!String(f.texto || '').trim()) f.texto = 'Foto';
    } else f.foto_ruta = null;
    f.retenido = moderarEntrada(uid, false, f.texto); // (044)
    // Como la 041: una respuesta, a un comentario de la misma publicación que se ve; a una respuesta, cuelga del mismo
    if (f.responde_a) {
      const padre = buscar('comunidad_comentarios', f.responde_a);
      if (padre?.responde_a) f.responde_a = padre.responde_a;
      const k = buscar('comunidad_comentarios', f.responde_a);
      if (!k || k.post_id !== f.post_id || !comentarioEquipoVisible(k.id)) throw new Error('Ese comentario ya no está');
    } else f.responde_a = null;
    gastarCupo('comentario');
  }
  // La mejor serie de cada ejercicio de una sesión y su 1RM estimado (como comunidad_compartir_sesion)
  const e1rmBase = (s) => {
    const k = Number(s.kg), r = Number(s.reps);
    if (!(k > 0) || !(r >= 1 && r <= 12)) return null;
    const res = s.rir != null ? Math.max(0, Number(s.rir)) : s.rpe != null ? Math.max(0, 10 - Number(s.rpe)) : 0;
    return Math.round(k * (r + res <= 1 ? 1 : 1 + (r + res) / 30) * 10) / 10;
  };

  // Lo que en Supabase hacen los triggers
  // Como la 089: la ficha de salud para correr, solo con el consentimiento de salud del atleta (la escriba quien la escriba)
  const SALUD_CARRERA = ['salud_riesgo', 'salud_visto_bueno', 'farmaco_pulso', 'farmaco_cambio', 'prudente'];
  function saludCarreraDemo(f, atletaId) {
    if (SALUD_CARRERA.some((k) => f[k] != null) && !consentimientoDe(atletaId)) for (const k of SALUD_CARRERA) if (k in f) f[k] = null;
  }
  // Como la 089: la mañana siguiente, la del propio atleta, con su consentimiento, de esa semana y de una salida suya
  function prepararMananaDemo(f, antes = null) {
    if (esCoach() || !miAtletaId() || f.atleta_id !== miAtletaId() || (antes && antes.atleta_id !== miAtletaId())) throw sinPermiso();
    if (!consentimientoDe(f.atleta_id)) throw new Error('Para apuntar cómo te levantas hace falta el consentimiento de datos de salud');
    const hoy = hoyISO();
    if (f.fecha > sumar(hoy, 1) || f.fecha < sumar(hoy, -7)) throw new Error('La mañana siguiente se apunta esa semana');
    if (!antes && tabla('carrera_mananas').some((x) => x.atleta_id === f.atleta_id && x.fecha === f.fecha)) throw new Error('duplicate key value violates unique constraint "carrera_mananas_atleta_id_fecha_key"');
  }
  function antesDeInsertar(t, f, { interno = false } = {}) {
    comprobarAlta(t);
    if (t === 'carrera_atleta') saludCarreraDemo(f, f.atleta_id);
    if (t === 'carrera_mananas') prepararMananaDemo(f);
    if (t === 'comunidad_posts') prepararPost(f);
    if (t === 'comunidad_comentarios') prepararComentarioComunidad(f);
    // (044) los eventos y las plantillas (como mucho 30)
    if (t === 'comunidad_eventos') prepararEvento(f);
    if (t === 'comunidad_plantillas') {
      if (tabla(t).length >= MAX_PLANTILLAS) throw new Error(`Como mucho ${MAX_PLANTILLAS} plantillas: borra alguna antes`);
      f.texto = String(f.texto ?? '').trim();
      f.creado_en = ahora();
    }
    if (t === 'series' && !f.atleta_id) {
      const se = buscar('sesion_ejercicios', f.sesion_ejercicio_id);
      f.atleta_id = se ? atletaDeSesion(se.sesion_id) : null;
    }
    if (t === 'comentarios') {
      f.autor = esCoach() ? 'coach' : 'atleta';
      // Como la 030: programar, solo el coach y en el chat; como mucho a 90 días; uno para «ya mismo» sale ya
      if (f.enviar_en != null) {
        if (f.autor !== 'coach' || f.sesion_id || f.checkin_id || f.archivo_id) throw new Error('Solo los mensajes del coach en el chat se pueden programar');
        if (Date.parse(f.enviar_en) > Date.now() + 90 * 864e5) throw new Error('Un mensaje se programa como mucho a 90 días vista');
        if (!(Date.parse(f.enviar_en) > Date.now() + 30000)) f.enviar_en = null;
      }
      if (f.sesion_id) f.atleta_id = atletaDeSesion(f.sesion_id);
      else if (f.checkin_id) f.atleta_id = buscar('checkins', f.checkin_id)?.atleta_id;
      else if (f.archivo_id) f.atleta_id = buscar('archivos', f.archivo_id)?.atleta_id;
      if (!f.atleta_id) throw new Error('No se puede comentar aquí');
      // Como la 035: la voz del coach sobre un vídeo no va en un mensaje (al borrar el vídeo, se borra)
      if (f.archivo_id && esVozDeVideo(f.archivo_id)) throw new Error('Esa nota de voz es la voz de tu coach sobre un vídeo: no va en un mensaje');
      // Como atleta_crear (002): un atleta solo escribe en su conversación
      if (!esCoach() && f.atleta_id !== miAtletaId()) throw sinPermiso();
      // Como la 014: el adjunto lo fija la base según el tipo del archivo (033: también un documento)
      f.adjunto = !!f.archivo_id && DEL_CHAT.includes(buscar('archivos', f.archivo_id)?.tipo);
      // Como la 033: una foto, un vídeo o un documento del chat, en un mensaje de quien lo subió
      if (!interno && f.adjunto && subidoPor(buscar('archivos', f.archivo_id)) !== f.autor) throw new Error('Ese archivo no lo has subido tú');
      f.leido_en = null;
      // Como la 033: «Reenviado» solo lo pone chat_reenviar; «entregado», la base; el id del móvil no se repite
      if (!interno) f.reenviado = false;
      f.entregado_en = null;
      f.escuchado_en = null;
      f.cliente_id = f.cliente_id || null;
      if (f.cliente_id && tabla('comentarios').some((x) => x.atleta_id === f.atleta_id && x.autor === f.autor && x.cliente_id === f.cliente_id)) {
        throw new Error('duplicate key value violates unique constraint "comentarios_cliente_unico"');
      }
      f.creado_en = f.enviar_en ? new Date(Date.parse(f.enviar_en)).toISOString() : ahora();
      // Como la 032: nadie crea un mensaje ya editado o eliminado; la cita, de la misma conversación y del mismo hilo,
      // de algo que quien escribe ya ve, que ya ha salido y que no se ha eliminado
      f.editado_en = null; f.eliminado_en = null;
      comprobarRespuestaVideo(f, interno);
      // Como la 039: el resumen de una sesión, solo del coach, en el hilo de una sesión y uno por sesión
      if (f.resumen_sesion) {
        if (f.autor !== 'coach' || !esCoach()) throw new Error('El resumen de una sesión lo escribe tu coach');
        if (!f.sesion_id || f.archivo_id || f.checkin_id) throw new Error('El resumen va en el hilo de una sesión');
        if (tabla('comentarios').some((c) => c.sesion_id === f.sesion_id && c.resumen_sesion && !c.eliminado_en)) throw new Error('Ya le has mandado el resumen de esta sesión: lo tiene en el hilo de la sesión (si quieres cambiarlo, edítalo)');
        f.resumen_sesion = true;
      } else f.resumen_sesion = false;
      if (f.responde_a) {
        const c = buscar('comentarios', f.responde_a);
        if (!c || !VISIBLE.comentarios(c) || c.atleta_id !== f.atleta_id || hiloDe(c) !== hiloDe(f) || c.eliminado_en || programadoAun(c)) {
          throw new Error('Solo puedes responder a un mensaje de esta conversación');
        }
      } else f.responde_a = null;
      // Como la 157: el segundo de la nota de voz a la que responde (solo con cita, y si la cita es una nota de voz)
      { const cit = f.responde_a ? buscar('comentarios', f.responde_a) : null; const aud = cit?.archivo_id ? buscar('archivos', cit.archivo_id) : null;
        f.responde_seg = aud?.tipo === 'audio' && Number.isInteger(f.responde_seg) && f.responde_seg >= 0 && f.responde_seg <= 600 ? f.responde_seg : null; }
      // Como la 154: una pegatina va suelta en el chat; la de texto, de 1 a 40 letras y 3 líneas como mucho
      if (f.pegatina != null) {
        if (!/^(p[0-9]{3}|c-[a-z_]{2,24}|t[1-4])$/.test(String(f.pegatina))) throw new Error('new row for relation "comentarios" violates check constraint "comentarios_pegatina_valida"');
        if (f.archivo_id || f.sesion_id || f.checkin_id || f.dibujo || f.enviar_en) throw new Error('Una pegatina va suelta en el chat');
        if (f.pegatina[0] === 't') {
          const tx = String(f.texto || '').trim();
          if (![...tx].length || [...tx].length > 40 || tx.split('\n').length > 3) throw new Error('Una pegatina de texto lleva entre 1 y 40 letras, en 3 líneas como mucho');
        }
      } else f.pegatina = null;
      // Como la 156: ver una vez, solo una foto o un vídeo del chat recién subido (que pasa a ser de ver una vez); un archivo
      // de ver una vez no se vuelve a mandar
      if (f.archivo_id && buscar('archivos', f.archivo_id)?.tipo === 'una_vez') throw new Error('Una foto o un vídeo de ver una vez no se vuelve a mandar');
      f.una_vez_abierta_en = null;
      if (f.una_vez) {
        const a = buscar('archivos', f.archivo_id);
        if (!f.archivo_id || !f.adjunto || f.sesion_id || f.checkin_id || f.enviar_en || f.dibujo || f.pegatina
            || !a || a.tipo !== 'adjunto' || a.atleta_id !== f.atleta_id || a.derivado_de || !/^(image|video)\//.test(a.mime || '')
            || tabla('comentarios').some((k) => k.archivo_id === a.id)) throw new Error('Solo una foto o un vídeo del chat se manda para ver una vez');
        f.texto = /^video\//.test(a.mime || '') ? 'Vídeo' : 'Foto';
        a.tipo = 'una_vez';
        f.una_vez = true;
      } else f.una_vez = false;
    }
    if (t === 'avisos') prepararAviso(f, null);
    if (t === 'tareas') f.creada_en = ahora();
    if (t === 'tareas_plantillas') {
      if (tabla('tareas_plantillas').length >= 30) throw new Error('Ya tienes 30 plantillas de tareas: borra alguna antes de guardar otra');
      f.creada_en = ahora();
    }
    if (t === 'atletas') fechaBaja(f, null);
    if (t === 'archivos') {
      // Como la 035: el día de un archivo del atleta, como mucho mañana (en Madrid)
      if (!esCoach() && f.fecha && f.fecha > sumar(fechaMadrid(), 1)) f.fecha = sumar(fechaMadrid(), 1);
      comprobarEnlaces(f);
      comprobarAngulo(f, null);
      // Como la 035: el fotograma de un vídeo, solo del coach y de un vídeo de técnica de ese atleta
      if (f.derivado_de != null) {
        if (!esCoach()) throw new Error('Solo el coach manda un fotograma de un vídeo');
        const v = buscar('archivos', f.derivado_de);
        if (!v || v.tipo !== 'video_tecnica' || v.atleta_id !== f.atleta_id || f.tipo !== 'adjunto' || !/^image\//.test(f.mime || '')) throw new Error('El fotograma tiene que ser de un vídeo de técnica de este atleta');
      } else f.derivado_de = null;
    }
    if (t === 'video_revisiones') {
      if (tabla(t).some((x) => x.archivo_id === f.archivo_id)) throw new Error('duplicate key value violates unique constraint "video_revisiones_pkey"');
      prepararRevision(f, null);
    }
    if (t === 'recordatorios_tecnica') prepararRecordatorio(f, null);
    if (t === 'frases_correccion') prepararFrase(f, null);
    if (t === 'videos_modelo') prepararModelo(f, null);
    if (t === 'umbrales_velocidad') prepararUmbral(f, null);
    if (t === 'video_autoevaluacion') {
      if (tabla(t).some((x) => x.archivo_id === f.archivo_id)) throw new Error('duplicate key value violates unique constraint "video_autoevaluacion_pkey"');
      prepararAutoevaluacion(f, null);
    }
    if (t === 'umbrales_velocidad' && tabla(t).some((x) => x.ejercicio_id === f.ejercicio_id)) throw new Error('duplicate key value violates unique constraint "umbrales_velocidad_pkey"');
    if (t === 'tecnica_plantillas') {
      if (tabla(t).some((x) => x.ejercicio_id === f.ejercicio_id)) throw new Error('duplicate key value violates unique constraint "tecnica_plantillas_pkey"');
      f.puntos = (f.puntos || []).map((x) => String(x).trim()); f.actualizado_en = ahora();
    }
    if (t === 'archivos') {
      f.subido_por = esCoach() ? 'coach' : 'atleta';
      // Como la 034: una ruta que espera a borrarse de Storage no se vuelve a registrar
      if (tabla('storage_por_borrar').some((x) => x.ruta === f.ruta || (f.poster_ruta && x.ruta === f.poster_ruta))) throw new Error('Esa ruta ya se usó para un archivo eliminado: no se puede volver a registrar');
    }
    if (!esCoach()) {
      if (t === 'checkins') f.revisado_en = null;
      if (t === 'archivos') {
        // (como archivo_proteger, 003: cuándo llegó lo pone la base; la limpieza de la 035 cuenta desde ahí)
        f.revisado_en = null; f.comentario_coach = null; f.creado_en = ahora();
        // Como la 034: las notas de voz, 60 al día (aparte)
        if (f.tipo === 'audio' && tabla('archivos').filter((a) => a.atleta_id === f.atleta_id && a.tipo === 'audio' && Date.parse(a.creado_en) > Date.now() - 864e5).length >= 60) {
          throw new Error('Has enviado 60 notas de voz en las últimas 24 horas: espera un poco');
        }
        // Como la 033: como mucho 10 documentos al día (el atleta)
        if (f.tipo === 'documento' && tabla('archivos').filter((a) => a.atleta_id === f.atleta_id && a.tipo === 'documento' && Date.parse(a.creado_en) > Date.now() - 864e5).length >= 10) {
          throw new Error('Has enviado 10 documentos en las últimas 24 horas: espera un poco');
        }
      }
    }
    if (t === 'registros_habito') prepararRegistroHabito(f);
    if (t === 'registros_nutricion') prepararRegistroNutricion(f);
    if (t === 'sesiones') comprobarDiaPrevisto(f);
    if (t === 'cuestionarios') prepararCuestionario(f, null);
    if (t === 'checkins') validarRespuestas(f, null);
    // Como la 022: el menú es dato de salud (con su consentimiento, lo escriba quien lo escriba) y el atleta solo
    // apunta recetas de su recetario (o texto libre)
    if (t === 'menu_comidas') { comprobarMenu(f, null); f.con_foto = false; }   // (079) con_foto lo lleva la base
    // Como la 023: un día sin la comida opcional es dato de salud (con consentimiento) y va una vez por día
    if (t === 'menu_dias') {
      if (!consentimientoDe(f.atleta_id)) throw new Error('Para organizar el menú hace falta el consentimiento de datos de salud del atleta');
      if (tabla('menu_dias').some((x) => x.atleta_id === f.atleta_id && x.fecha === f.fecha)) throw new Error('duplicate key value violates unique constraint "menu_dias_pkey"');
    }
    // Como la 057: una guía por clave, una ficha por orden en su guía y una ficha por ejercicio
    if (t === 'guias' && tabla('guias').some((x) => x.clave === f.clave)) throw new Error('duplicate key value violates unique constraint "guias_clave_key"');
    // Como la 060: la novedad, con su título y su texto; al publicarla, la base apunta cuándo
    if (t === 'novedades') {
      if (!String(f.titulo || '').trim() || [...String(f.titulo)].length > 90 || !String(f.texto || '').trim() || [...String(f.texto)].length > 500) throw new Error('new row for relation "novedades" violates check constraint "novedades_validas"');
      if (f.enlace && !ENLACE_NOVEDAD.test(f.enlace)) throw new Error('new row for relation "novedades" violates check constraint "novedades_validas"');
      // (061) un apunte suelto del coach (tipo 'apunte'), el único que puede llevar ejercicio
      f.tipo = f.tipo ?? 'novedad';
      // (064) o una pregunta del coach: dos a cuatro opciones, la buena entre ellas y, si las hay, una explicación por opción
      const malo = () => { throw new Error('new row for relation "novedades" violates check constraint "novedades_tipo_valido"'); };
      if (!['novedad', 'apunte', 'pregunta'].includes(f.tipo) || (f.ejercicio_id && f.tipo === 'novedad')) malo();
      if (f.tipo === 'pregunta') {
        const ops = f.opciones;
        if (!Array.isArray(ops) || ops.length < 2 || ops.length > 4 || !Number.isInteger(f.correcta) || f.correcta < 0 || f.correcta >= ops.length) malo();
        if (f.explicaciones != null && (!Array.isArray(f.explicaciones) || f.explicaciones.length !== ops.length)) malo();
      } else if (f.opciones != null || f.correcta != null || f.explicaciones != null) malo();
      if ((f.audio_ruta == null) !== (f.audio_segundos == null) || (f.audio_ruta != null && (!/^audio\/[0-9a-f-]{36}\.(webm|ogg|m4a|mp4|mp3|aac|wav)$/.test(f.audio_ruta) || !(f.audio_segundos >= 1 && f.audio_segundos <= 300))))
        throw new Error('new row for relation "novedades" violates check constraint "novedades_audio_valido"');
      f.publicada_en = f.publicada ? (f.publicada_en || ahora()) : null;
    }
    if (t === 'fichas_ejercicio') {
      if (!buscar('guias', f.guia_id)) throw new Error('insert or update on table "fichas_ejercicio" violates foreign key constraint');
      if (tabla('fichas_ejercicio').some((x) => x.guia_id === f.guia_id && Number(x.orden) === Number(f.orden))) throw new Error('duplicate key value violates unique constraint "fichas_ejercicio_guia_id_orden_key"');
    }
    if (t === 'ejercicios_fichas') {
      if (!buscar('ejercicios', f.ejercicio_id) || !buscar('fichas_ejercicio', f.ficha_id)) throw new Error('insert or update on table "ejercicios_fichas" violates foreign key constraint');
      if (tabla('ejercicios_fichas').some((x) => x.ejercicio_id === f.ejercicio_id)) throw new Error('duplicate key value violates unique constraint "ejercicios_fichas_pkey"');
    }
    // Como la 122: la serie de referencia la apunta su atleta (origen app) o su coach (lo que vio en un vídeo)
    if (t === 'series_referencia') {
      const n = (v, a, z) => Number.isFinite(Number(v)) && Number(v) >= a && Number(v) <= z;
      if (!(esCoach() || (!!miAtletaId() && f.atleta_id === miAtletaId() && (f.origen ?? 'app') === 'app'))) throw sinPermiso();
      if (!buscar('atletas', f.atleta_id) || !buscar('ejercicios', f.ejercicio_id) || !n(f.usuales, 1, 100) || !n(f.hechas, 1, 200) || !n(f.dicho, 0, 10) || !n(f.real, 0, 100) || !['app', 'coach'].includes(f.origen ?? 'app')) throw new Error('new row for relation "series_referencia" violates check constraint');
      if ((f.origen ?? 'app') === 'app' && f.sesion_ejercicio_id && tabla(t).some((x) => x.origen === 'app' && x.sesion_ejercicio_id === f.sesion_ejercicio_id && x.numero === f.numero)) throw new Error('duplicate key value violates unique constraint "series_referencia_serie"');
    }
    if (t === 'referencia_permisos') {
      if (!esCoach()) throw sinPermiso();
      if (tabla(t).some((x) => x.atleta_id === f.atleta_id)) throw new Error('duplicate key value violates unique constraint "referencia_permisos_pkey"');
    }
    // Como la 123: lo del árbol lo guarda su atleta (o su coach); una fila por atleta y clave
    if (t === 'esencial_arbol') {
      if (!(esCoach() || (!!miAtletaId() && f.atleta_id === miAtletaId()))) throw sinPermiso();
      if (!buscar('atletas', f.atleta_id) || !/^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(String(f.clave || '')) || (f.valor != null && (typeof f.valor !== 'object' || Array.isArray(f.valor) || JSON.stringify(f.valor).length > 4000))) throw new Error('new row for relation "esencial_arbol" violates check constraint');
      if (tabla(t).some((x) => x.atleta_id === f.atleta_id && x.clave === f.clave)) throw new Error('duplicate key value violates unique constraint "esencial_arbol_pkey"');
    }
    // Como la 119: lo leído de «Entrenar con cabeza» lo marca su atleta (una vez cada ficha)
    if (t === 'conceptos_leidos') {
      if (esCoach() || !miAtletaId() || f.atleta_id !== miAtletaId() || !/^[a-z0-9-]{1,40}$/.test(String(f.concepto || ''))) throw sinPermiso();
      if (tabla('conceptos_leidos').some((x) => x.atleta_id === f.atleta_id && x.concepto === f.concepto)) throw new Error('duplicate key value violates unique constraint "conceptos_leidos_pkey"');
    }
    // Como la 055: el atleta se guarda recetas del equipo (solo él, solo las del equipo y una vez cada una)
    if (t === 'recetas_favoritas') {
      if (esCoach() || !miAtletaId() || f.atleta_id !== miAtletaId() || !tabla('recetas').some((r) => r.id === f.receta_id && r.para_todos)) throw sinPermiso();
      if (tabla('recetas_favoritas').some((x) => x.atleta_id === f.atleta_id && x.receta_id === f.receta_id)) throw new Error('duplicate key value violates unique constraint "recetas_favoritas_pkey"');
    }
    // Como la 023: una receta, una vez por comida y tipo de día en cada recetario
    if (t === 'recetas_atleta' && tabla('recetas_atleta').some((x) => x.atleta_id === f.atleta_id && x.receta_id === f.receta_id && x.toma === f.toma && (x.variante || null) === (f.variante || null))) {
      throw new Error('duplicate key value violates unique constraint "recetas_atleta_unica"');
    }
    // Como la 023: cuál es la comida opcional lo decide el coach
    if (t === 'comidas_atleta') { if (!esCoach()) f.opcional = null; normalizarOpcional(f); }
  }
  // Como la 030: un aviso con hora de salida empieza ese día (en Madrid); uno para «ya mismo» sale ya
  function prepararAviso(f, antes) {
    if (f.enviar_en != null && (!antes || f.enviar_en !== antes.enviar_en)) {
      if (Date.parse(f.enviar_en) > Date.now() + 90 * 864e5) throw new Error('Un aviso se programa como mucho a 90 días vista');
      if (!(Date.parse(f.enviar_en) > Date.now() + 30000)) f.enviar_en = null;
    }
    // Uno que ya ha salido no se vuelve a esconder programándolo
    if (antes && f.enviar_en != null && f.enviar_en !== antes.enviar_en
        && ((antes.enviar_en && Date.parse(antes.enviar_en) <= Date.now()) || (!antes.enviar_en && antes.desde <= fMadrid()))) {
      throw new Error('Este aviso ya ha salido: no se puede volver a programar (publica uno nuevo)');
    }
    if (f.enviar_en) f.desde = fMadrid(new Date(f.enviar_en));
  }
  // Como la 030: el día de la baja lo pone la base al pasar a «baja» y se quita al volver
  function fechaBaja(f, antes) {
    if (f.estado !== 'baja') f.baja_en = null;
    else if (!antes || antes.estado !== 'baja') f.baja_en = f.baja_en || fMadrid();
    // (como la 042: darse de baja termina sus parejas de racha)
    if (antes?.perfil_id && f.estado === 'baja' && antes.estado !== 'baja') db.comunidad_companeros = tabla('comunidad_companeros').filter((c) => c.de !== antes.perfil_id && c.para !== antes.perfil_id);
    if (f.baja_en && (f.baja_en < '2020-01-01' || f.baja_en > fMadrid())) throw new Error('El día de la baja, entre 2020 y hoy');
  }
  // Como la 030 (comentario_preparar): de un mensaje programado que aún no ha salido, el coach cambia el texto y la
  // hora (o lo manda ya); lo demás no se edita
  // v0.54 (032): además, editar lo propio (solo el texto, de un mensaje sin foto ni vídeo y en sus 15 minutos; la hora
  // de la edición la pone la base); «editado», «eliminado» y la cita no se tocan (eliminar va por comentario_eliminar)
  // Como la 033: el id del móvil, «Reenviado» y «entregado» no se cambian después
  // (038) y la respuesta en vídeo de un mensaje
  const FIJOS_033 = ['cliente_id', 'reenviado', 'entregado_en', 'escuchado_en', 'video_respuesta_id'];
  function prepararComentario(m, antes) {
    const yo = esCoach() ? 'coach' : 'atleta';
    // Como la 154: una pegatina no se cambia por otra ni se edita (al eliminarla para todos se va con el resto)
    if ((m.pegatina ?? null) !== (antes.pegatina ?? null)) throw new Error('Una pegatina no se cambia por otra');
    if (antes.pegatina && m.texto !== antes.texto) throw new Error('Una pegatina no se edita');
    // Como la 157: el momento de una respuesta no cambia
    if ((m.responde_seg ?? null) !== (antes.responde_seg ?? null)) throw new Error('El momento de una respuesta no se cambia');
    // Como la 156: la marca de ver una vez no cambia, «abierta» solo la pone chat_una_vez_abrir y no se edita
    if ((m.una_vez ?? false) !== (antes.una_vez ?? false)) throw new Error('Un mensaje no pasa a ser (ni deja de ser) de ver una vez');
    if ((m.una_vez_abierta_en ?? null) !== (antes.una_vez_abierta_en ?? null)) throw new Error('Una foto de ver una vez se abre desde el chat');
    if (antes.una_vez && m.texto !== antes.texto) throw new Error('Una foto o un vídeo de ver una vez no se edita');
    // Como la 039: la marca del resumen de una sesión no se pone ni se quita después
    if ((m.resumen_sesion ?? false) !== (antes.resumen_sesion ?? false)) throw new Error('Un mensaje no pasa a ser (ni deja de ser) el resumen de una sesión');
    const igual = (k) => (m[k] ?? null) === (antes[k] ?? null);
    if (esCoach() && antes.autor === 'coach' && antes.enviar_en && Date.parse(antes.enviar_en) > Date.now()) {
      if (!['responde_a', 'editado_en', 'eliminado_en', 'archivo_id', 'atleta_id', 'sesion_id', 'checkin_id', 'autor', 'dibujo', 'adjunto', ...FIJOS_033].every(igual)) throw new Error('De un mensaje programado solo se cambian el texto y la hora');
      if (m.enviar_en != null && Date.parse(m.enviar_en) > Date.now() + 90 * 864e5) throw new Error('Un mensaje se programa como mucho a 90 días vista');
      if (m.enviar_en != null && !(Date.parse(m.enviar_en) > Date.now() + 30000)) m.enviar_en = null;
      m.creado_en = m.enviar_en ? new Date(Date.parse(m.enviar_en)).toISOString() : ahora();
      m.leido_en = null;
      return;
    }
    if (m.texto !== antes.texto) {
      if (antes.autor !== yo) throw new Error('Solo quien escribió un mensaje puede editarlo');
      if (deBajaYo()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
      if (antes.eliminado_en) throw new Error('Ese mensaje se eliminó: ya no se puede editar');
      if (antes.archivo_id || antes.dibujo || tabla('encuestas_chat').some((e) => e.comentario_id === antes.id)) throw new Error('Solo se editan los mensajes de texto');
      if (tabla('chat_eventos').some((e) => e.comentario_id === antes.id)) throw new Error('Un evento no se edita: elimínalo y manda otro');
      if (Date.parse(antes.creado_en) < Date.now() - 15 * 60000) throw new Error('Un mensaje se edita en los 15 minutos siguientes a enviarlo');
      if (!['atleta_id', 'sesion_id', 'checkin_id', 'archivo_id', 'autor', 'creado_en', 'dibujo', 'adjunto', 'enviar_en', 'responde_a', 'eliminado_en', 'leido_en', ...FIJOS_033].every(igual)) throw new Error('De un mensaje solo se cambia el texto');
      if (!textoVisible(String(m.texto || ''))) throw new Error('Escribe el mensaje');
      gastarCupoChat('edicion');
      m.editado_en = ahora();
      return;
    }
    if (!['enviar_en', 'responde_a', 'editado_en', 'eliminado_en', 'atleta_id', 'sesion_id', 'checkin_id', 'autor', 'archivo_id', 'creado_en', 'dibujo', 'adjunto', ...FIJOS_033].every(igual)) throw new Error('Un comentario no se puede editar');
    if (antes.autor === yo && !igual('leido_en')) throw new Error('Solo quien recibe un comentario lo marca como leído');
    // «Leído» lo fecha la base, una vez y para siempre; sin «Mostrar cuándo estoy en línea», solo el día
    if (!igual('leido_en')) {
      if (m.leido_en == null) throw new Error('Un mensaje leído no vuelve a «no leído»');
      m.leido_en = antes.leido_en || (presenciaMiaVisible() ? ahora() : new Date(Date.parse(instanteMadrid(fMadrid(), '00:00'))).toISOString());
      // Como la 033: leído es también entregado
      m.entregado_en = antes.entregado_en || (Date.parse(m.leido_en) < Date.parse(antes.creado_en) ? antes.creado_en : m.leido_en);
    }
  }
  function despuesDeInsertar(t, f) {
    // (053) quien propone una quedada, va
    if (t === 'comunidad_eventos' && f.creado_por) {
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === f.creado_por);
      tabla('comunidad_evento_asistentes').push({ evento_id: f.id, perfil_id: f.creado_por, atleta_id: m?.atleta_id || null, va: true, creado_en: ahora() });
    }
    // Como la 032: un mensaje nuevo del atleta saca su conversación de archivadas
    if (t === 'comentarios' && f.autor === 'atleta') for (const e of tabla('conversacion_estado')) if (e.atleta_id === f.atleta_id) e.archivada_en = null;
    if (t === 'comentarios' && f.autor === 'coach') {
      const [tb, col, id] = f.sesion_id ? ['sesiones', 'revisada_en', f.sesion_id] : f.checkin_id ? ['checkins', 'revisado_en', f.checkin_id] : f.archivo_id ? ['archivos', 'revisado_en', f.archivo_id] : [];
      const fila = tb && buscar(tb, id);
      if (fila && !fila[col]) fila[col] = ahora();
    }
  }
  function antesDeActualizar(t, cambios, fila = null) {
    const c = { ...cambios };
    if (t !== 'comentarios') comprobarAlta(t);
    // (089) la ficha de salud para correr, con el consentimiento; la mañana siguiente, la suya
    if (fila && t === 'carrera_atleta') saludCarreraDemo(c, fila.atleta_id);
    if (fila && t === 'carrera_mananas') prepararMananaDemo({ ...fila, ...c }, fila);
    if (t === 'archivos' && 'subido_por' in c) throw new Error('No se cambia quién subió un archivo');
    if (t === 'archivos' && 'derivado_de' in c) throw new Error('No se cambia de qué vídeo sale un fotograma');
    if (t === 'notas_ejercicio') c.actualizado_en = ahora();
    if (t === 'recetas') { c.actualizada_en = ahora(); delete c.creada_en; }
    if (t === 'guias') { c.actualizada_en = ahora(); delete c.creada_en; }
    // (060) la fecha de publicación la pone la base (al publicar, si no la tenía; al despublicar, fuera)
    if (t === 'novedades') {
      // (061 y 064) novedad, apunte suelto o pregunta (con dos a cuatro opciones, la buena entre ellas y una explicación por opción)
      const malo = () => { throw new Error('new row for relation "novedades" violates check constraint "novedades_tipo_valido"'); };
      if ('tipo' in c && !['novedad', 'apunte', 'pregunta'].includes(c.tipo)) malo();
      if (c.ejercicio_id && 'tipo' in c && c.tipo === 'novedad') malo();
      if (c.tipo === 'pregunta') {
        const ops = c.opciones;
        if (!Array.isArray(ops) || ops.length < 2 || ops.length > 4 || !Number.isInteger(c.correcta) || c.correcta < 0 || c.correcta >= ops.length) malo();
        if (c.explicaciones != null && (!Array.isArray(c.explicaciones) || c.explicaciones.length !== ops.length)) malo();
      } else if ('tipo' in c && (c.opciones != null || c.correcta != null || c.explicaciones != null)) malo();
      if ('audio_ruta' in c && ((c.audio_ruta == null) !== (c.audio_segundos == null) || (c.audio_ruta != null && (!/^audio\/[0-9a-f-]{36}\.(webm|ogg|m4a|mp4|mp3|aac|wav)$/.test(c.audio_ruta) || !(c.audio_segundos >= 1 && c.audio_segundos <= 300)))))
        throw new Error('new row for relation "novedades" violates check constraint "novedades_audio_valido"');
    }
    if (t === 'novedades') { delete c.creada_en; delete c.publicada_en; if (c.publicada === false) c.publicada_en = null; else if (c.publicada === true) c.publicada_en = '__al_publicar__'; }
    if (t === 'fichas_ejercicio') c.actualizada_en = ahora();
    if (t === 'comidas_atleta' && !esCoach()) delete c.opcional;
    // Como la 022: de su recetario, el atleta solo cambia la favorita y la petición de cambio (la fecha la pone la base)
    if (t === 'recetas_atleta' && !esCoach()) {
      if (Object.keys(c).some((k) => !['favorita', 'cambio_pedido_en', 'cambio_nota'].includes(k))) throw new Error('Solo el coach puede cambiar tu recetario: pídele el cambio');
      if ('cambio_pedido_en' in c) c.cambio_pedido_en = c.cambio_pedido_en ? ahora() : null; // por fila, ver update
    }
    if (t === 'recetas_atleta' && 'cambio_pedido_en' in c && c.cambio_pedido_en == null) c.cambio_nota = null;
    if (t === 'perfiles' && c.exige_2fa === false && miPerfil()?.exige_2fa && sesion?.aal !== 'aal2') {
      throw new Error('Para desactivar la verificación en dos pasos tienes que haber entrado con ella');
    }
    // Como la 029 (proteger_sesion): el atleta no fecha una sesión después de mañana (en Madrid)
    if (t === 'sesiones' && !esCoach() && c.fecha_realizada && c.fecha_realizada > sumar(fechaMadrid(), 1)) {
      throw new Error('La fecha de la sesión no puede ser posterior a hoy: elige el día en que la hiciste');
    }
    if (!esCoach()) {
      // Como la migración 008: planificar el día no deja la sesión pendiente de revisar
      if (t === 'sesiones') { if (Object.keys(c).some((k) => k !== 'dia_previsto' && k !== 'revisada_en')) c.revisada_en = null; else delete c.revisada_en; }
      if (t === 'checkins') c.revisado_en = null;
      // Como la migración 014: de un archivo, el atleta solo cambia el pie, el ejercicio y si está destacado
      // (y puede quitar la miniatura si no llegó a subirse: poster_ruta a null)
      // (como la 038: y su otro ángulo, que mira su propio disparador; el ritmo de grabación, nadie)
      if (t === 'archivos' && Object.keys(c).some((k) => !['nota_atleta', 'ejercicio_id', 'destacado', 'angulo_de'].includes(k) && !(k === 'poster_ruta' && c[k] == null))) {
        throw new Error('De un archivo solo puedes cambiar el pie, el ejercicio y si está destacado');
      }
    }
    return c;
  }

  // Como la migración 008: el registro va al atleta del hábito; sí/no solo 0 o 1; ni días futuros ni hábitos archivados
  function prepararRegistroHabito(f) {
    const h = buscar('habitos', f.habito_id);
    if (!h) throw new Error('No puedes apuntar en ese hábito');
    f.atleta_id = h.atleta_id;
    f.actualizado_en = ahora();
    const v = Number(f.valor);
    if (!Number.isFinite(v) || v < 0 || v >= 1e6) throw new Error('Algún valor está fuera de rango.');
    if (h.tipo === 'si_no' && v !== 0 && v !== 1) throw new Error('Un hábito de sí o no se apunta con 1 (hecho) o 0 (no)');
    f.valor = Math.round(v * 100) / 100; // numeric(9,2), como en la base
    // Datos de salud: con el consentimiento del atleta, los escriba quien los escriba (también el coach)
    const atleta = buscar('atletas', h.atleta_id);
    if (!tabla('consentimientos').some((x) => atleta && x.perfil_id === atleta.perfil_id && x.tipo === 'datos_salud' && !x.revocado_en)) {
      throw new Error(esCoach() ? 'Para apuntar hábitos hace falta el consentimiento de datos de salud del atleta' : 'Para apuntar tus hábitos hace falta el consentimiento de datos de salud');
    }
    if (!esCoach()) {
      if (!h.activo) throw new Error('Ese hábito ya no está activo');
      if (f.fecha > sumar(hoyISO(), 1)) throw new Error('No se puede apuntar un día que aún no ha llegado');
    }
  }
  // Como la migración 008: un hábito no cambia de atleta, ni de tipo si ya tiene días apuntados
  function protegerHabito(fila, c) {
    if ('atleta_id' in c && c.atleta_id !== fila.atleta_id) throw new Error('Un hábito no se puede pasar a otro atleta: créale uno nuevo');
    if ('tipo' in c && c.tipo !== fila.tipo && tabla('registros_habito').some((r) => r.habito_id === fila.id)) {
      throw new Error('Este hábito ya tiene días apuntados: para apuntarlo de otra forma, quítalo y crea otro');
    }
  }
  // Como la migración 009: datos de salud con el consentimiento del atleta (lo escriba quien lo escriba),
  // y el atleta nada en días que no han llegado
  function prepararRegistroNutricion(f) {
    f.actualizado_en = ahora();
    const atleta = buscar('atletas', f.atleta_id);
    if (!tabla('consentimientos').some((x) => atleta && x.perfil_id === atleta.perfil_id && x.tipo === 'datos_salud' && !x.revocado_en)) {
      throw new Error('Para apuntar la nutrición hace falta el consentimiento de datos de salud del atleta');
    }
    if (!esCoach() && f.fecha > sumar(hoyISO(), 1)) throw new Error('No se puede apuntar un día que aún no ha llegado');
  }
  function normalizarOpcional(f) {
    if (f.opcional && !(Array.isArray(f.tomas) && f.tomas.includes(f.opcional) && f.tomas.length >= 2)) f.opcional = null;
  }
  function comprobarMenu(nueva, antes) {
    if (!consentimientoDe(nueva.atleta_id)) throw new Error('Para organizar el menú hace falta el consentimiento de datos de salud del atleta');
    if (nueva.receta_id && !esCoach() && (!antes || nueva.receta_id !== antes.receta_id)
      && !tabla('recetas_atleta').some((a) => a.atleta_id === nueva.atleta_id && a.receta_id === nueva.receta_id)
      // (055) o del recetario del equipo
      && !tabla('recetas').some((r) => r.id === nueva.receta_id && r.para_todos)) throw new Error('Esa receta no está en tu recetario');
  }
  const consentimientoDe = (atletaId) => {
    const atleta = buscar('atletas', atletaId);
    return tabla('consentimientos').some((x) => atleta && x.perfil_id === atleta.perfil_id && x.tipo === 'datos_salud' && !x.revocado_en);
  };
  // (136) La carrera de FBE Esencial (empezar, dejar, apuntar una salida) y la petición de un plan en FBE Equipo (pedir,
  // anular, aceptar o no), como esa migración (sin los avisos)
  const carrera136Demo = (nombre, args = {}) => {
    const hoy = fMadrid(), lunes = lunesDe(hoy), ahoraIso = new Date().toISOString();
    const quitar = (t, pred) => { const l = tabla(t); for (let i = l.length - 1; i >= 0; i--) if (pred(l[i])) l.splice(i, 1); };
    if (nombre === 'carrera_peticion_resolver') {
      if (!esCoach()) throw new Error('Solo el coach');
      if (!['aceptada', 'rechazada'].includes(args.p_estado)) throw new Error('Acepta o no la petición');
      const p = tabla('carrera_peticiones').find((x) => x.id === args.p_id && x.estado === 'pendiente');
      if (!p) throw new Error('Esa petición ya no está pendiente');
      const txt = String(args.p_respuesta ?? '').trim();
      Object.assign(p, { estado: args.p_estado, respuesta: txt && textoVisible(txt) ? txt.slice(0, 500) : null, resuelta_en: ahoraIso });
      if (args.p_estado === 'aceptada') { const at = buscar('atletas', p.atleta_id); if (at) at.carrera = true; }
      return copia(p);
    }
    const a = buscar('atletas', miAtletaId());
    if (nombre === 'carrera_peticion_anular') {
      const p = tabla('carrera_peticiones').find((x) => x.id === args.p_id && a && x.atleta_id === a.id && x.estado === 'pendiente');
      if (!p) return false;
      Object.assign(p, { estado: 'anulada', resuelta_en: ahoraIso });
      return true;
    }
    if (nombre === 'carrera_pedir_plan') {
      if (!a) throw new Error('Solo los atletas piden un plan de carrera');
      if (a.modalidad === 'por_su_cuenta') throw new Error('Solo para quien lleva seguimiento (FBE Equipo)');
      if (a.estado === 'baja' || a.entrenamiento === false) throw new Error('Tu plan no lleva entrenamiento');
      if (a.carrera) throw new Error('Ya tienes plan de carrera: háblalo con tu coach');
      const p = args.p || {};
      const km = Number(p.km), dias = p.dias == null ? 2 : Number(p.dias);
      if (![5, 10].includes(km)) throw new Error('Elige 5 o 10 km');
      if (p.fecha && p.fecha < sumar(hoy, 7)) throw new Error('La carrera, como pronto dentro de una semana');
      if (!Number.isInteger(dias) || dias < 2 || dias > 6) throw new Error('Los días de correr, de 2 a 6');
      if (tabla('carrera_peticiones').some((x) => x.atleta_id === a.id && x.estado === 'pendiente')) throw new Error('Ya tienes una petición pendiente');
      const nota = String(p.nota ?? '').trim();
      const fila = { id: uuid(), atleta_id: a.id, ...DEFECTOS.carrera_peticiones(), distancia_km: km, fecha: p.fecha || null, dias, km_ahora: p.km_ahora ?? null,
        larga_km: p.larga_km ?? null, nivel: ['empieza', 'intermedio', 'avanzado'].includes(p.nivel) ? p.nivel : null, nota: nota && textoVisible(nota) ? nota.slice(0, 500) : null };
      tabla('carrera_peticiones').push(fila);
      return copia(fila);
    }
    // FBE Esencial
    if (!a) throw new Error('No hay atleta');
    if (a.modalidad !== 'por_su_cuenta') throw new Error('Solo para quien va por su cuenta (FBE Esencial)');
    if (a.estado !== 'activo' || a.entrenamiento === false) throw new Error('Tu cuenta no está activa');
    if (nombre === 'carrera_esencial_dejar') {
      const n = tabla('carrera_semanas').filter((x) => x.atleta_id === a.id && x.lunes >= lunes).length;
      quitar('carrera_semanas', (x) => x.atleta_id === a.id && x.lunes >= lunes);
      quitar('carrera_eventos', (x) => x.atleta_id === a.id && x.fecha >= hoy);
      const pf = tabla('carrera_atleta').find((x) => x.atleta_id === a.id);
      if (pf) Object.assign(pf, { plan_nombre: null, plan_inicio: null, fases: null });
      a.carrera = false;
      return { semanas: n };
    }
    if (nombre === 'carrera_esencial_empezar') {
      const p = args.p || {};
      const km = Number(p.km), sem = Array.isArray(p.semanas) ? p.semanas : null;
      if (!sem || typeof p !== 'object') throw new Error('Plan no válido');
      if (![5, 10].includes(km)) throw new Error('Elige 5 o 10 km');
      if (!p.fecha || p.fecha <= hoy) throw new Error('La carrera tiene que ser más adelante');
      if (!p.inicio || lunesDe(p.inicio) !== p.inicio || p.inicio < lunes || p.inicio > lunesDe(p.fecha)) throw new Error('El plan empieza un lunes, desde esta semana');
      if (sem.length < 1 || sem.length > 24 || sumar(p.inicio, 7 * (sem.length - 1)) !== lunesDe(p.fecha)) throw new Error('El plan, de 1 a 24 semanas seguidas hasta la de la carrera');
      sem.forEach((w, i) => {
        const ses = Array.isArray(w?.sesiones) ? w.sesiones : null;
        if (!ses || w.lunes !== sumar(p.inicio, 7 * i) || ses.filter((x) => x?.tipo !== 'descanso').length > 2 || ses.filter((x) => x?.tipo === 'carrera').length > (i === sem.length - 1 ? 1 : 0)
          || Number(w.km_max || 0) > 60) throw new Error('El plan no vale: como mucho 2 salidas y 60 km por semana, y la carrera en la última');
        if (!semanaPlanValida(w) || (w.etiqueta != null && String(w.etiqueta).length > 24) || (w.clave != null && String(w.clave).length > 300)
          || (w.km_min != null && w.km_max != null && Number(w.km_max) < Number(w.km_min))) throw new Error('El plan no vale: vuelve a prepararlo');
      });
      if (!fasesValidas(p.fases)) throw new Error('El plan no vale: vuelve a prepararlo');
      const nombreP = String(p.nombre || '').trim().slice(0, 80) || `Tu ${km} km`;
      quitar('carrera_semanas', (x) => x.atleta_id === a.id && x.lunes >= lunes);
      for (const w of sem) tabla('carrera_semanas').push({ atleta_id: a.id, ...DEFECTOS.carrera_semanas(), lunes: w.lunes, etiqueta: w.etiqueta || null, km_min: w.km_min ?? null, km_max: w.km_max ?? null, clave: w.clave || null, nota: w.nota || null, sesiones: copia(w.sesiones) });
      quitar('carrera_eventos', (x) => x.atleta_id === a.id && x.fecha >= hoy);
      tabla('carrera_eventos').push({ id: uuid(), atleta_id: a.id, ...DEFECTOS.carrera_eventos(), nombre: nombreP, fecha: p.fecha, distancia_km: km, prioridad: 'A', decision: 'va' });
      let pf = tabla('carrera_atleta').find((x) => x.atleta_id === a.id);
      if (!pf) { pf = { atleta_id: a.id }; tabla('carrera_atleta').push(pf); }
      Object.assign(pf, { plan_nombre: nombreP, plan_inicio: p.inicio, fases: copia(p.fases), ventanas: 2, prudente: consentimientoDe(a.id) ? !!p.prudente : null, actualizado_en: ahoraIso });
      a.carrera = true;
      return { semanas: sem.length, inicio: p.inicio, fecha: p.fecha };
    }
    // carrera_esencial_apuntar
    if (!a.carrera) throw new Error('No tienes plan de carrera');
    const plan = tabla('carrera_semanas').find((x) => x.atleta_id === a.id && x.lunes === lunes)?.sesiones;
    const i = Number(args.p_i);
    const it = Array.isArray(plan) && Number.isInteger(i) && i >= 0 && i < plan.length ? plan[i] : null;
    if (!it || it.tipo === 'descanso') throw new Error('Esa salida no está en tu plan de esta semana');
    const titulo = String(it.titulo || (it.tipo === 'larga' ? 'Tirada larga' : it.tipo === 'calidad' ? 'Carrera de calidad' : 'Rodaje suave')).slice(0, 60);
    const hecho = args.p_hecho && typeof args.p_hecho === 'object' ? { ...args.p_hecho } : null;
    if (!hecho || hecho.modalidad !== 'carrera' || !cardioHechoValido(hecho)) throw new Error('Lo que has corrido no es válido');
    const bloques = tabla('bloques').filter((x) => x.atleta_id === a.id && !x.es_plantilla);
    const semanas = tabla('semanas').filter((w) => bloques.some((x) => x.id === w.bloque_id));
    const domingo = sumar(lunes, 6);
    // (una vez por salida: si dos se llaman igual, caben dos con ese nombre)
    const tituloDe = (s) => String(s.titulo || (s.tipo === 'larga' ? 'Tirada larga' : s.tipo === 'calidad' ? 'Carrera de calidad' : 'Rodaje suave')).slice(0, 60);
    const caben = plan.filter((s) => s && s.tipo !== 'descanso' && tituloDe(s) === titulo).length;
    if (tabla('sesiones').filter((x) => semanas.some((w) => w.id === x.semana_id) && x.completada && x.nombre === titulo && x.fecha_realizada >= lunes && x.fecha_realizada <= domingo
      && x.tipo === 'cardio' && (!x.cardio || x.cardio.modalidad === 'carrera')).length >= caben) throw new Error('Esa salida ya está apuntada esta semana');
    const activo = (w) => ['activo', 'ajustado'].includes(bloques.find((x) => x.id === w.bloque_id)?.estado);
    const w = semanas.filter((x) => x.fecha_inicio && x.fecha_inicio <= hoy && sumar(x.fecha_inicio, 6) >= hoy)
      .sort((x, y) => (activo(y) - activo(x)) || ((y.numero || 0) - (x.numero || 0)))[0];
    if (!w) throw new Error('Para apuntar tus salidas, tu plan de fuerza tiene que estar en marcha esta semana.');
    if (!consentimientoDe(a.id)) for (const k of ['fc_media', 'fc_max', 'dolor', 'semaforo']) delete hecho[k];
    const { titulo: _t, dia: _d, ...pauta } = it;
    const cardio = { modalidad: 'carrera', ...pauta };
    const orden = Math.max(0, ...tabla('sesiones').filter((x) => x.semana_id === w.id).map((x) => x.orden || 0)) + 1;
    const fila = { id: uuid(), ...DEFECTOS.sesiones(), semana_id: w.id, orden, nombre: titulo, tipo: 'cardio', cardio: pautaValida(cardio, true) ? cardio : null,
      completada: true, fecha_realizada: hoy, cardio_hecho: hecho, duracion_min: hecho.minutos };
    tabla('sesiones').push(fila);
    return fila.id;
  };
  // Como la migración 011: un valor de salud nuevo pide el consentimiento (dejarlo igual o borrarlo, no); la
  // recomendación la pone la base; la revisión y la petición, solo el coach y con la hora de la base; si cambia
  // lo de salud, vuelve a estar por revisar; la fecha de completado, la de ahora (y no la cambia el coach)
  const SALUD_CUESTIONARIO = ['activo', 'enfermedad', 'enfermedad_detalle', 'sintomas', 'otras', 'medicacion_detalle', 'lesiones', 'alergias', 'salud_extra'];
  // Como la migración 016: «objetivos» y «objetivo» (el principal) siempre de acuerdo
  function armonizarObjetivos(nueva, antes) {
    const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    if (Array.isArray(nueva.objetivos) && !nueva.objetivos.length) nueva.objetivos = null;
    if (!antes || !igual(nueva.objetivos, antes.objetivos)) {
      if (nueva.objetivos != null) { nueva.objetivos = [...new Set(nueva.objetivos)]; nueva.objetivo = nueva.objetivos[0]; }
      else if (antes && nueva.objetivo === antes.objetivo) nueva.objetivo = null;
      else nueva.objetivos = nueva.objetivo == null ? null : [nueva.objetivo];
    } else if (nueva.objetivo !== antes.objetivo) {
      const previos = antes.objetivos || [];
      nueva.objetivos = nueva.objetivo == null ? null
        : previos.includes(nueva.objetivo) ? [nueva.objetivo, ...previos.filter((o) => o !== nueva.objetivo)] : [nueva.objetivo, ...previos.slice(1)];
    }
  }
  function prepararCuestionario(nueva, antes) {
    if (antes && nueva.atleta_id !== antes.atleta_id) throw new Error('Un cuestionario no se puede pasar a otro atleta');
    armonizarObjetivos(nueva, antes);
    const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const pide = SALUD_CUESTIONARIO.some((k) => nueva[k] != null && !igual(nueva[k], antes?.[k]));
    if (pide && !consentimientoDe(nueva.atleta_id)) throw new Error('Para responder lo de salud hace falta el consentimiento de datos de salud del atleta');
    const cambia = !!antes && SALUD_CUESTIONARIO.some((k) => !igual(nueva[k], antes[k]));
    nueva.resultado = resultadoCribado(nueva);
    const coach = esCoach();
    if (!coach) { nueva.revisado_en = antes?.revisado_en ?? null; nueva.pedido_en = antes?.pedido_en ?? null; }
    if (coach) {
      if (nueva.pedido_en && nueva.pedido_en !== antes?.pedido_en) nueva.pedido_en = ahora();
      if (nueva.revisado_en && nueva.revisado_en !== antes?.revisado_en) nueva.revisado_en = ahora();
    }
    if (cambia) nueva.revisado_en = null;
    if (nueva.completado_en && (!antes || nueva.completado_en !== antes.completado_en)) nueva.completado_en = ahora();
    if (coach && antes && nueva.completado_en !== antes.completado_en) nueva.completado_en = antes.completado_en;
    nueva.actualizado_en = ahora();
  }
  // Como la migración 011: cada respuesta, de una pregunta de ese atleta (o para todos) y con su forma; las que
  // ya estaban y no cambian se dejan
  function validarRespuestas(nueva, antes) {
    const r = nueva.respuestas;
    if (r == null) return;
    if (typeof r !== 'object' || Array.isArray(r) || Object.keys(r).length > 100) throw new Error('Respuestas del check-in no válidas');
    // Lo que ya estaba: el check-in de esa semana (en un alta que en realidad es un upsert, también)
    const previas = (antes || tabla('checkins').find((x) => x.atleta_id === nueva.atleta_id && x.semana_inicio === nueva.semana_inicio))?.respuestas;
    for (const [k, v] of Object.entries(r)) {
      if (previas && k in previas && JSON.stringify(previas[k]) === JSON.stringify(v)) continue;
      const p = tabla('preguntas_checkin').find((q) => q.id === k && (q.atleta_id === nueva.atleta_id || q.atleta_id == null));
      if (!p) throw new Error('Una de las respuestas no es de una pregunta de tu check-in');
      if (!respuestaValida(p, v)) throw new Error(`La respuesta a «${p.texto.slice(0, 60)}» no tiene la forma que toca`);
    }
  }
  // Como la migración 011: con respuestas, una pregunta no se borra (se archiva) ni cambia de tipo o de atleta
  const conRespuestas = (id) => tabla('checkins').some((x) => x.respuestas && id in x.respuestas);
  function protegerPregunta(fila, c) {
    const cambia = ('tipo' in c && c.tipo !== fila.tipo) || ('atleta_id' in c && (c.atleta_id ?? null) !== (fila.atleta_id ?? null));
    if (cambia && conRespuestas(fila.id)) {
      throw new Error('Esta pregunta ya tiene respuestas: para cambiarle el tipo o a quién va, archívala y crea otra');
    }
  }

  // El día previsto, dentro de la semana de la sesión
  function comprobarDiaPrevisto(f) {
    if (!f.dia_previsto) return;
    const w = buscar('semanas', f.semana_id);
    if (!w?.fecha_inicio || f.dia_previsto < w.fecha_inicio || f.dia_previsto > sumar(w.fecha_inicio, 6)) {
      throw new Error('El día previsto tiene que estar dentro de la semana de la sesión');
    }
  }

  // Como la migración 005: forma exacta y consentimiento de salud del atleta dueño de la sesión
  // (si cambia el valor; vaciarla se puede siempre). (110) O la de un toque: la cara y, si quiere, las horas (de 2 a 14,
  // de media en media hora), las agujetas y lo que eligió
  function comprobarPreparacion(fila, p) {
    if (p == null) return;
    const tres = typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length === 3
      && ['sueno', 'energia', 'molestias'].every((k) => [1, 2, 3].includes(p[k]));
    const toque = typeof p === 'object' && !Array.isArray(p) && ['bien', 'regular', 'mal'].includes(p.cara)
      && Object.keys(p).every((k) => ['cara', 'horas', 'agujetas', 'asi'].includes(k))
      && (p.horas == null || (typeof p.horas === 'number' && p.horas >= 2 && p.horas <= 14 && Number.isInteger(p.horas * 2)))
      && (!('agujetas' in p) || typeof p.agujetas === 'boolean') && (p.asi == null || typeof p.asi === 'boolean');
    const ok = tres || toque;
    if (!ok) throw new Error('new row for relation "sesiones" violates check constraint "sesiones_preparacion_valida"');
    if (JSON.stringify(p) === JSON.stringify(fila.preparacion ?? null)) return;
    const atleta = buscar('atletas', atletaDeSesion(fila.id));
    if (!tabla('consentimientos').some((x) => atleta && x.perfil_id === atleta.perfil_id && x.tipo === 'datos_salud' && !x.revocado_en)) {
      throw new Error('Para guardar cómo llega a la sesión hace falta el consentimiento de datos de salud del atleta');
    }
  }

  // Las restricciones CHECK de la base que la app puede tocar desde la interfaz (para que la demo rechace lo mismo)
  const n = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  const entre = (v, a, b) => v === null || (Number.isFinite(v) && v >= a && v <= b);
  const entero = (v) => v === null || Number.isInteger(v);
  // Como numeric(…,1) y las fechas de las restricciones de la base (de 2020 a 2099)
  const unDecimal = (v) => n(v) === null || Math.round(n(v) * 10) / 10 === n(v);
  const fechaValida = (f) => typeof f === 'string' && f >= '2020-01-01' && f < '2100-01-01';
  const FOCOS_BLOQUE = ['tecnica', 'volumen', 'intensidad', 'adaptacion', 'descarga', 'mixto'];
  const FOCOS_SEMANA = ['tecnica', 'volumen', 'intensidad', 'adaptacion', 'descarga', 'evaluacion', 'peaking'];
  const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f);
  const textoCorto = (v, max) => v == null || (String(v).length >= 1 && String(v).length <= max && textoVisible(v));
  const TOMAS = ['desayuno', 'media_manana', 'comida', 'merienda', 'cena', 'recena'];
  // Como public.comunidad_encuesta_valida (029): de 2 a 4 opciones distintas, de 1 a 80 letras, y el cierre
  // (114: y «anonima» y «varias», solo si son true)
  const encuestaValida = (e) => !!e && typeof e === 'object' && !Array.isArray(e) && Object.keys(e).every((k) => ['opciones', 'cierre', 'anonima', 'varias'].includes(k))
    && (e.anonima === undefined || e.anonima === true) && (e.varias === undefined || e.varias === true)
    && Array.isArray(e.opciones) && e.opciones.length >= 2 && e.opciones.length <= 4 && e.opciones.every((o) => typeof o === 'string' && textoCorto(o, 80) && o != null)
    && new Set(e.opciones.map((o) => o.trim().toLowerCase())).size === e.opciones.length && (e.cierre == null || typeof e.cierre === 'string');
  // Como public.comunidad_equipos_validos (042): dos nombres distintos, de 1 a 30 letras, sin espacios sobrantes
  const equiposValidos = (e) => Array.isArray(e) && e.length === 2 && e.every((t) => typeof t === 'string' && t.length >= 1 && t.length <= 30 && t === t.trim() && textoVisible(t))
    && e[0].trim().toLowerCase() !== e[1].trim().toLowerCase();
  // Como public.comunidad_fotos_validas (043): de 2 a 4, sin repetir, con la ruta de siempre y la primera es foto_ruta
  const fotosValidas = (fotos, primera) => fotos == null || (Array.isArray(fotos) && fotos.length >= 2 && fotos.length <= 4 && fotos[0] === primera && new Set(fotos).size === fotos.length
    && fotos.every((x) => typeof x === 'string' && /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)\/[A-Za-z0-9]{8,40}\.jpg$/.test(x)));
  const FOTO_OK = (v, max) => v == null || (String(v).length <= max && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(String(v)));
  // Como tareas_validas (030)
  const tareaValida = (f) => ['foto', 'medida', 'video', 'texto'].includes(f.tipo) && textoCorto(f.titulo, 120) && f.titulo != null && textoCorto(f.detalle, 600)
    && (f.ejercicio_id == null || f.tipo === 'video');
  const CHECKS = {
    tareas: (f) => tareaValida(f) && fechaValida(f.fecha) && textoCorto(f.respuesta, 500) && (f.hecha_en != null || (f.respuesta == null && f.archivo_id == null && f.revisada_en == null)),
    tareas_plantillas: (f) => tareaValida(f) && entre(n(f.orden), 0, 999),
    // Migración 027: la comunidad
    // (029: logros, encuestas y menciones)
    // (114: y las recetas compartidas, con su resumen; lo destacado, solo de un atleta)
    comunidad_posts: (f) => ['aviso', 'post', 'entreno', 'logro', 'encuesta', 'momento', 'aniversario', 'receta'].includes(f.tipo) && textoCorto(f.texto, 2000) && (!['aviso', 'encuesta'].includes(f.tipo) || f.texto != null)
      && (f.tipo !== 'encuesta' || String(f.texto).length <= 300)
      && (f.tipo !== 'post' || f.texto != null || f.foto_ruta != null || f.adjunto != null) && ['entreno', 'logro', 'aniversario', 'receta'].includes(f.tipo) === (f.resumen != null) && (!f.fijada || ['aviso', 'encuesta'].includes(f.tipo))
      // (148: lo pegado, en publicaciones y avisos y sin foto; la quedada y la receta, con su foto; una cosa a la vez)
      && (f.adjunto == null || (['post', 'aviso'].includes(f.tipo) && f.foto_ruta == null && f.fotos == null)) && (f.evento_id == null || (['post', 'aviso'].includes(f.tipo) && f.foto_ruta != null))
      && (f.cocinada_id == null || (f.tipo === 'post' && f.foto_ruta != null)) && [f.adjunto, f.evento_id, f.cocinada_id].filter((v) => v != null).length <= 1
      && (f.tipo === 'receta' || f.receta_id == null) && (f.destacada_hasta == null || (f.atleta_id != null && ['post', 'entreno', 'logro', 'receta'].includes(f.tipo)))
      && (f.tipo === 'logro' || f.reto_id == null) && (['post', 'aviso', 'momento'].includes(f.tipo) || f.foto_ruta == null)
      // (045: un momento, con su foto y hasta 140; un aniversario, sin texto ni foto)
      && (f.tipo !== 'momento' || (f.foto_ruta != null && f.fotos == null && (f.texto == null || String(f.texto).length <= 140) && f.publicar_en == null && !(f.menciones || []).length && f.tema == null))
      && (f.tipo !== 'aniversario' || (f.texto == null && f.foto_ruta == null && typeof f.resumen?.meses === 'number'))
      && (f.tipo === 'encuesta') === (f.encuesta != null) && (f.encuesta == null || encuestaValida(f.encuesta)) && Array.isArray(f.menciones) && f.menciones.length <= 5
      // (043: el tema y las fotos, como comunidad_posts_043_validos)
      && (f.tema == null || TEMAS.some(([k]) => k === f.tema)) && (f.tema !== 'pregunta' || f.tipo === 'post') && (f.tema !== 'avisos' || ['aviso', 'encuesta'].includes(f.tipo))
      && (f.fotos == null || ['post', 'aviso'].includes(f.tipo)) && fotosValidas(f.fotos, f.foto_ruta)
      && (f.publicar_en == null || ['aviso', 'encuesta'].includes(f.tipo)) && !(f.retenida && ['aviso', 'encuesta'].includes(f.tipo)),
    // (044) eventos, plantillas, el atleta de la semana y lo programado
    comunidad_eventos: (f) => !eventoValido(f) && f.empieza_en != null,
    comunidad_plantillas: (f) => f.texto != null && textoCorto(f.texto, 2000),
    comunidad_preguntas: (f) => f.pregunta != null && textoCorto(f.pregunta, 2000) && f.respuesta != null && textoCorto(f.respuesta, 2000),
    comunidad_comentarios: (f) => f.texto != null && textoCorto(f.texto, 1000) && Array.isArray(f.menciones) && f.menciones.length <= 5 && (f.pegatina == null || pegatinaValida(f.pegatina))
      && (f.foto_ruta == null || /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|coach)\/[A-Za-z0-9]{8,40}\.jpg$/.test(String(f.foto_ruta))),
    comunidad_retos: (f) => textoCorto(f.titulo, 80) && f.titulo != null && textoCorto(f.descripcion, 500) && esFecha(f.desde) && esFecha(f.hasta) && f.hasta >= f.desde
      && diasEntreIso(f.desde, f.hasta) <= 366 && ['individual', 'equipo', 'equipos'].includes(f.modo ?? 'individual') && ['sesiones', 'cardio', 'semanas', 'protocolo', 'tecnica'].includes(f.medida ?? 'sesiones')
      // (145) el protocolo, solo en los de un protocolo y de los que se pueden compartir
      && ((f.medida === 'protocolo') === (f.protocolo != null)) && (f.protocolo == null || PROTOCOLOS_RETO_145.includes(f.protocolo))
      && Number.isInteger(n(f.objetivo)) && entre(n(f.objetivo), 1, retoMaximo(f.modo ?? 'individual', f.medida ?? 'sesiones'))
      // (042: por equipos, con los nombres de los dos)
      && ((f.modo === 'equipos') === (f.equipos != null)) && (f.equipos == null || equiposValidos(f.equipos)),
    // Migración 057: guías y fichas
    guias: (f) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(String(f.clave || '')) && textoCorto(f.titulo, 80) && f.titulo != null && textoCorto(f.subtitulo, 160)
      && (f.grupo == null || ['pectoral', 'espalda', 'deltoides', 'cuadriceps', 'gluteo', 'isquiotibiales', 'biceps', 'triceps', 'abdominales', 'gemelo', 'antebrazo', 'aductores', 'lumbares'].includes(f.grupo))
      && entre(n(f.orden), 0, 999) && f.contenido && typeof f.contenido === 'object' && !Array.isArray(f.contenido) && JSON.stringify(f.contenido).length <= 200000 && typeof f.publicada === 'boolean',
    fichas_ejercicio: (f) => textoCorto(f.nombre, 120) && f.nombre != null && entre(n(f.orden), 0, 999) && f.ficha && typeof f.ficha === 'object' && !Array.isArray(f.ficha) && JSON.stringify(f.ficha).length <= 40000,
    // Migración 022: recetas, recetario, comidas del día y menú
    recetas: (f) => textoCorto(f.nombre, 80) && f.nombre != null && Array.isArray(f.tomas) && f.tomas.length <= 6 && f.tomas.every((t) => TOMAS.includes(t))
      && Number.isInteger(n(f.raciones)) && entre(n(f.raciones), 1, 20) && entre(n(f.kcal), 0, 5000) && entre(n(f.proteina_g), 0, 500) && entre(n(f.carbos_g), 0, 800) && entre(n(f.grasa_g), 0, 400)
      && Array.isArray(f.ingredientes) && f.ingredientes.length <= 40 && f.ingredientes.every((i) => i && typeof i === 'object' && Object.keys(i).every((k) => ['nombre', 'cantidad', 'unidad'].includes(k)) && textoCorto(i.nombre, 80) && i.nombre != null
        && (i.cantidad == null || (typeof i.cantidad === 'number' && i.cantidad > 0 && i.cantidad <= 100000)) && (i.unidad == null || textoCorto(i.unidad, 16)))
      && textoCorto(f.preparacion, 4000) && (f.minutos == null || entre(n(f.minutos), 0, 600)) && Array.isArray(f.etiquetas) && f.etiquetas.length <= 8 && f.etiquetas.every((e) => textoCorto(e, 24) && e != null)
      && FOTO_OK(f.foto, 250000) && FOTO_OK(f.foto_mini, 40000)
      // (055) para todo el equipo y lo que trae de un recetario escrito
      && (f.para_todos == null || typeof f.para_todos === 'boolean') && libroValido(f.libro),
    recetas_atleta: (f) => (f.variante == null || ['con', 'sin'].includes(f.variante)) && TOMAS.includes(f.toma) && entre(Number(f.factor), 0.25, 5) && entre(n(f.orden), 0, 999) && textoCorto(f.nota, 300) && (f.cambio_nota == null || (f.cambio_pedido_en != null && textoCorto(f.cambio_nota, 300))),
    comidas_atleta: (f) => Array.isArray(f.tomas) && f.tomas.length >= 1 && f.tomas.length <= 6 && f.tomas.every((t) => TOMAS.includes(t)) && new Set(f.tomas).size === f.tomas.length,
    menu_comidas: (f) => fechaValida(f.fecha) && TOMAS.includes(f.toma) && textoCorto(f.texto, 120) && f.texto != null && entre(Number(f.raciones), 0.25, 10)
      && entre(n(f.kcal), 0, 15000) && entre(n(f.proteina_g), 0, 1500) && entre(n(f.carbos_g), 0, 2500) && entre(n(f.grasa_g), 0, 1000) && entre(n(f.orden), 0, 99)
      && (f.fuera == null || typeof f.fuera === 'boolean') && !(f.fuera && f.receta_id),   // (079) comer fuera no es una receta
    // Migración 020: cobros
    cobros_atletas: (f) => ['mensual', 'trimestral', 'semestral', 'anual'].includes(f.ciclo) && (f.precio_mes == null || entre(Number(f.precio_mes), 0, 10000))
      && textoCorto(f.servicio, 60) && textoCorto(f.nota, 500),
    pagos: (f) => esFecha(f.periodo_desde) && esFecha(f.periodo_hasta) && f.periodo_hasta >= f.periodo_desde && diasEntreIso(f.periodo_desde, f.periodo_hasta) <= 400
      && entre(Number(f.importe), 0, 100000) && ['pendiente', 'retrasado', 'pagado'].includes(f.estado)
      && (f.metodo == null || ['transferencia', 'efectivo', 'bizum', 'tarjeta', 'otro'].includes(f.metodo))
      && (f.fecha_pago == null || (f.estado === 'pagado' && esFecha(f.fecha_pago))) && textoCorto(f.nota, 300),
    // Como la migración 015: la foto de perfil, una imagen pequeña en base64
    perfiles: (f) => f.foto == null || (String(f.foto).length <= 80000 && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(String(f.foto))),
    sesion_ejercicios: (f) => {
      const series = n(f.series), rmin = n(f.reps_min), rmax = n(f.reps_max);
      return series !== null && entero(series) && entre(series, 1, 20) && entero(rmin) && entre(rmin, 0, 1e6) && entero(rmax) && entre(rmax, 0, 1e6)
        && (rmin === null || rmax === null || rmin <= rmax) && entre(n(f.rir_objetivo), 0, 10) && entre(n(f.rpe_objetivo), 1, 10)
        && entre(n(f.carga_sugerida_kg), 0, 9999.99) && entero(n(f.descanso_seg)) && entre(n(f.descanso_seg), 0, 900)
        && (n(f.backoff_pct) === null || (n(f.backoff_pct) >= 1 && n(f.backoff_pct) <= 50 && series >= 2))
        // Como la migración 024: el detalle serie a serie, una por serie y sin top + back-off
        && (f.series_detalle == null || (Array.isArray(f.series_detalle) && f.series_detalle.length === series && n(f.backoff_pct) === null
          && f.series_detalle.every((x) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every((k) => ['reps', 'kg', 'rpe'].includes(k))
            && (x.reps == null || (typeof x.reps === 'number' && Number.isInteger(x.reps) && x.reps >= 0 && x.reps <= 1000))
            && (x.kg == null || (typeof x.kg === 'number' && x.kg >= 0 && x.kg <= 9999.99))
            && (x.rpe == null || (typeof x.rpe === 'number' && x.rpe >= 1 && x.rpe <= 10)))));
    },
    series: (f) => entero(n(f.numero)) && n(f.numero) >= 1 && entre(n(f.kg), 0, 9999.99) && entero(n(f.reps)) && entre(n(f.reps), 0, 1e6)
      && entre(n(f.rpe), 1, 10) && entre(n(f.rir), 0, 10),
    // Como la migración 013: la pauta de cardio y lo hecho, con su forma exacta
    sesiones: (f) => (f.cardio == null || cardioValido(f.cardio)) && (f.cardio_hecho == null || cardioHechoValido(f.cardio_hecho)),
    // Como la 057
    carrera_atleta: (f) => entre(n(f.lthr), 100, 230) && entre(n(f.fc_max), 100, 240) && entre(n(f.fc_reposo), 30, 120) && entre(n(f.ventanas), 1, 7)
      && (f.zonas == null || (Array.isArray(f.zonas) && f.zonas.length === 4 && f.zonas.every((x, i) => !i || x > f.zonas[i - 1]) && f.zonas[0] >= 60 && f.zonas[3] <= 240))
      && (f.umbral == null || (Array.isArray(f.umbral) && f.umbral.length >= 1 && f.umbral.length <= 2 && f.umbral.every((x) => x >= 120 && x <= 900)))
      && (f.fases == null || fasesValidas(f.fases)) && (f.plan_inicio == null || new Date(`${f.plan_inicio}T12:00:00Z`).getUTCDay() === 1)
      && (f.test_tipo == null || ['friel30', 'campo', 'laboratorio', 'estimado'].includes(f.test_tipo)),
    // Como la 126
    plan_fases: (f) => ['musculo', 'fuerza', 'definicion', 'mantenimiento', 'prueba', 'transicion', 'especializacion', 'otra'].includes(f.tipo)
      && String(f.nombre || '').trim().length >= 1 && String(f.nombre).trim().length <= 60 && esFecha(f.desde) && esFecha(f.hasta) && f.hasta >= f.desde
      && (Date.parse(`${f.hasta}T12:00:00Z`) - Date.parse(`${f.desde}T12:00:00Z`)) / 864e5 <= 371 && (f.nota == null || String(f.nota).length <= 600),
    // Como la 160
    apuntes_permiso: (f) => String(f.version || '').length >= 1 && String(f.version).length <= 40,
    tension_tomas: (f) => esFecha(f.fecha) && entero160(f.sistolica, 40, 300) && entero160(f.diastolica, 20, 200) && f.sistolica > f.diastolica && (f.pulso == null || entero160(f.pulso, 20, 250))
      && (f.nota == null || (String(f.nota).length >= 1 && String(f.nota).length <= 200)),
    analiticas: (f) => esFecha(f.fecha) && Array.isArray(f.valores) && f.valores.length >= 1 && f.valores.length <= 60 && JSON.stringify(f.valores).length <= 20000 && (f.nota == null || (String(f.nota).length >= 1 && String(f.nota).length <= 500)),
    // Como la 159
    plan_pruebas: (f) => !!f.prueba && typeof f.prueba === 'object' && !Array.isArray(f.prueba) && ['fuerza', 'hyrox', 'oposicion'].includes(f.prueba.tipo) && JSON.stringify(f.prueba).length <= 20000,
    plan_fecha_clave: (f) => esFecha(f.fecha) && String(f.que || '').trim().length >= 1 && String(f.que).trim().length <= 60,
    carrera_eventos: (f) => !!String(f.nombre || '').trim() && String(f.nombre).length <= 80 && !!f.fecha && ['A', 'B', 'C'].includes(f.prioridad) && ['va', 'entreno', 'no', 'pendiente'].includes(f.decision)
      && (f.distancia_km == null || (n(f.distancia_km) > 0 && n(f.distancia_km) <= 400)),
    carrera_semanas: (f) => new Date(`${f.lunes}T12:00:00Z`).getUTCDay() === 1 && semanaPlanValida(f) && (f.ab == null || ['A', 'B'].includes(f.ab))
      && (f.km_min == null || f.km_max == null || n(f.km_max) >= n(f.km_min)),
    carrera_revisiones: (f) => !!f.fecha && !!String(f.titulo || '').trim() && ['pendiente', 'verde', 'ambar', 'rojo'].includes(f.estado),
    carrera_recetas: (f) => !!String(f.nombre || '').trim() && pautaValida(f.pauta, true) && Array.isArray(f.pauta?.partes),
    // Como la 089
    carrera_mananas: (f) => !!f.fecha && Number.isInteger(n(f.dolor)) && entre(n(f.dolor), 0, 10) && ['mejor', 'igual', 'peor'].includes(f.como)
      && (f.donde == null || (String(f.donde).length >= 1 && String(f.donde).length <= 40)),
    // Como la migración 014: tipos, miniatura en su carpeta y duración
    archivos: (f) => (f.pose == null || (f.tipo === 'foto_progreso' && ['frente', 'perfil', 'espalda'].includes(f.pose)))
      && ['video_tecnica', 'foto_progreso', 'adjunto', 'documento', 'audio'].includes(f.tipo)
      // Como la 034, la 081 y la 157: una nota de voz, audio de 1 a 181 segundos y hasta 4,5 MB, con su ruta audio-…; su onda, de 8 a 64 barras
      && (f.tipo !== 'audio' || (['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'].includes(f.mime) && n(f.bytes) >= 1 && n(f.bytes) <= 4718592
        && entero(n(f.duracion_seg)) && entre(n(f.duracion_seg), 1, 181) && /\/audio-[A-Za-z0-9._-]+\.(webm|ogg|m4a|mp4|mp3|aac|wav)$/.test(String(f.ruta)) && f.nombre == null && f.poster_ruta == null && f.paginas == null))
      && (f.onda == null || (f.tipo === 'audio' && Array.isArray(f.onda) && f.onda.length >= 8 && f.onda.length <= 64 && f.onda.every((x) => Number.isInteger(x) && x >= 0 && x <= 100)))
      // Como la 033: un documento es un PDF de hasta 20 MB, con su nombre (saneado) y una ruta .pdf
      && (f.tipo !== 'documento' || (f.mime === 'application/pdf' && n(f.bytes) >= 1 && n(f.bytes) <= 20971520 && /\.pdf$/.test(String(f.ruta)) && /\.pdf$/i.test(String(f.nombre ?? '')) && f.poster_ruta == null))
      // (sin barras, «..», caracteres de control ni invisibles, ni <>:"|?*, ni punto o espacio al principio)
      && (f.nombre == null || ([...String(f.nombre)].length >= 1 && [...String(f.nombre)].length <= 120 && !NOMBRE_PROHIBIDO.test(String(f.nombre)) && !String(f.nombre).includes('..') && !/^[.\s]/.test(String(f.nombre)) && textoVisible(String(f.nombre))))
      && (f.paginas == null || (entero(n(f.paginas)) && entre(n(f.paginas), 1, 5000)))
      && (f.poster_ruta == null || (new RegExp(`^${f.atleta_id}/[A-Za-z0-9_-][A-Za-z0-9._-]{0,150}$`).test(String(f.poster_ruta)) && !String(f.poster_ruta).includes('..') && f.poster_ruta !== f.ruta))
      && (f.duracion_seg == null || (entero(n(f.duracion_seg)) && entre(n(f.duracion_seg), 0, 3600)))
      // Como la 035: la serie (de 1 a 30) y la repetición, solo en un vídeo de técnica
      && (f.serie_numero == null || (f.tipo === 'video_tecnica' && entero(n(f.serie_numero)) && entre(n(f.serie_numero), 1, 30)))
      && (f.repite_de == null || (f.tipo === 'video_tecnica' && f.repite_de !== f.id))
      // Como la 038: el otro ángulo y el ritmo de grabación, solo en un vídeo de técnica
      && (f.angulo_de == null || (f.tipo === 'video_tecnica' && f.angulo_de !== f.id))
      && (f.fps_captura == null || (f.tipo === 'video_tecnica' && entero(n(f.fps_captura)) && entre(n(f.fps_captura), 24, 240))),
    video_revisiones: (f) => (f.puntuacion == null || (entero(n(f.puntuacion)) && entre(n(f.puntuacion), 1, 5)))
      && (f.checklist == null || checklistValido(f.checklist)) && (f.tempo == null || tempoValido(f.tempo))
      && (f.voz_inicio == null || (n(f.voz_inicio) >= 0 && n(f.voz_inicio) < 3600))
      // Como la 036: el análisis automático, con su forma exacta (analisis_valido)
      && (f.analisis == null || analisisValido(f.analisis))
      // Como la 037: las marcas de repetición a mano
      && (f.reps_manual == null || repsManualValidas(f.reps_manual))
      // Como la 038: el desfase de los dos ángulos
      && (f.dos_angulos == null || dosAngulosValido(f.dos_angulos)),
    tecnica_plantillas: (f) => plantillaValida(f.puntos),
    // Como la 037
    recordatorios_tecnica: (f) => recordatorioValido(f),
    frases_correccion: (f) => fraseValida(f),
    videos_modelo: (f) => new RegExp(`^modelos/${f.ejercicio_id}/modelo-[A-Za-z0-9_-]{6,40}\\.(mp4|mov|webm)$`).test(String(f.ruta)) && (f.poster_ruta == null || f.poster_ruta === `${f.ruta}.jpg`)
      && (f.duracion_seg == null || (entero(n(f.duracion_seg)) && entre(n(f.duracion_seg), 0, 600))) && (f.mime == null || ['video/mp4', 'video/quicktime', 'video/webm'].includes(f.mime))
      && (f.bytes == null || (entero(n(f.bytes)) && entre(n(f.bytes), 1, 209715200))) && (f.angulo == null || ([...String(f.angulo)].length >= 1 && [...String(f.angulo)].length <= 40 && textoVisible(f.angulo)))
      && entero(n(f.orden)) && entre(n(f.orden), 0, 99),
    video_autoevaluacion: (f) => autoevaluacionValida(f),
    // Como la 039: de 0,05 a 1 m/s con 3 decimales como mucho (umbral_velocidad_valido)
    umbrales_velocidad: (f) => umbralValido(f.vmin),
    // Como la 040: el lunes, un lunes; la nota, de 500 caracteres como mucho
    revisiones_semanales: (f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f.lunes)) && new Date(`${f.lunes}T12:00:00Z`).getUTCDay() === 1 && (f.nota == null || [...String(f.nota)].length <= 500) && (f.estado == null || ['esperando', 'programar'].includes(f.estado)),
    // Como la 083: la clave de una tarjeta y, o un día, o fijada
    // (y como la 084: una etiqueta de 1 a 30 caracteres, sin caracteres de control)
    revisar_apartados: (f) => /^[a-z]{1,2}-[A-Za-z0-9-]{1,80}$/.test(String(f.clave || '')) && (f.hasta != null || f.fijada === true || f.etiqueta != null) && (f.hasta == null || /^\d{4}-\d{2}-\d{2}$/.test(String(f.hasta)))
      && (f.etiqueta == null || (typeof f.etiqueta === 'string' && [...f.etiqueta].length >= 1 && [...f.etiqueta].length <= 30 && !/[\u0000-\u001f\u007f]/.test(f.etiqueta))),
    // Como la 085: hasta 8 etiquetas de 1 a 24 caracteres sin repetir, una nota de hasta 200 y algo puesto; los ajustes, un objeto de hasta 32 KB
    atletas_panel: (f) => Array.isArray(f.etiquetas) && f.etiquetas.length <= 8 && f.etiquetas.every((x) => typeof x === 'string' && [...x].length >= 1 && [...x].length <= 24 && x === x.trim() && !/[\u0000-\u001f\u007f]/.test(x))
      && new Set(f.etiquetas.map((x) => x.toLowerCase())).size === f.etiquetas.length
      && (f.nota == null || (typeof f.nota === 'string' && [...f.nota].length >= 1 && [...f.nota].length <= 200 && !/[\u0000-\u001f\u007f]/.test(f.nota)))
      && (f.fijado === true || f.etiquetas.length > 0 || f.nota != null),
    panel_ajustes: (f) => !!f.datos && typeof f.datos === 'object' && !Array.isArray(f.datos) && new TextEncoder().encode(JSON.stringify(f.datos)).length <= 32768,
    radar_ajustes: (f) => !!f.datos && typeof f.datos === 'object' && !Array.isArray(f.datos) && new TextEncoder().encode(JSON.stringify(f.datos)).length <= 16384,
    // Como la 082 (revision_ajustes_validos)
    revision_ajustes: (f) => Array.isArray(f.frases) && f.frases.length <= 20 && f.frases.every((x) => typeof x === 'string' && [...x].length >= 1 && [...x].length <= 300)
      && Array.isArray(f.orden) && f.orden.length <= 500 && f.orden.every((x) => typeof x === 'string' && /^[0-9a-fA-F-]{36}$/.test(x))
      && (f.modo == null || ['urgencia', 'nombre', 'antiguedad', 'mio'].includes(f.modo)) && (f.vista == null || ['lista', 'tabla'].includes(f.vista)),
    semanas: (f) => f.foco == null || FOCOS_SEMANA.includes(f.foco),
    bloques: (f) => f.foco == null || FOCOS_BLOQUE.includes(f.foco),
    habitos: (f) => {
      const nombre = String(f.nombre ?? '');
      const visible = textoVisible(nombre);
      const base = nombre.length >= 1 && nombre.length <= 60 && visible && ['numero', 'si_no'].includes(f.tipo) && ['al_menos', 'como_mucho'].includes(f.sentido)
        && entero(n(f.dias_semana)) && entre(n(f.dias_semana), 1, 7) && ['pasos', 'proteina', 'agua', 'sueno', 'movilidad', 'verdura', 'libre'].includes(f.icono)
        && (f.unidad == null || (String(f.unidad).length >= 1 && String(f.unidad).length <= 12 && textoVisible(f.unidad)));
      if (!base) return false;
      return f.tipo === 'numero' ? n(f.objetivo) !== null && n(f.objetivo) > 0 && n(f.objetivo) < 1e6 : f.objetivo == null && f.unidad == null && f.sentido === 'al_menos';
    },
    // Como la migración 009
    avisos: (f) => String(f.texto ?? '').length >= 1 && String(f.texto).length <= 600 && textoVisible(f.texto),
    planes_nutricion: (f) => {
      const k = n(f.kcal), kd = n(f.kcal_descanso), r = n(f.ritmo_pct);
      const cifras = [f.kcal, f.kcal_descanso, f.proteina_g, f.carbos_g, f.grasa_g, f.carbos_descanso_g, f.grasa_descanso_g, f.fibra_g].map(n);
      const base = cifras.every(entero) && (r === null || Math.round(r * 100) / 100 === r) && fechaValida(f.desde)
        && ['macros', 'kcal_proteina', 'sin_contar'].includes(f.modo) && ['perder', 'mantener', 'ganar', 'recomposicion'].includes(f.fase)
        && !!f.desde && entre(r, -1.5, 1) && (f.fase !== 'perder' || r === null || r < 0) && (f.fase !== 'ganar' || r === null || r > 0)
        && entre(k, 800, 8000) && entre(kd, 800, 8000) && entre(n(f.proteina_g), 20, 600) && entre(n(f.carbos_g), 0, 1500) && entre(n(f.carbos_descanso_g), 0, 1500)
        && entre(n(f.grasa_g), 10, 500) && entre(n(f.grasa_descanso_g), 10, 500) && entre(n(f.fibra_g), 5, 150)
        && (f.pautas == null || (String(f.pautas).length <= 4000 && textoVisible(f.pautas))) && (f.motivo == null || (String(f.motivo).length <= 280 && textoVisible(f.motivo)))
        && (f.fase !== 'mantener' || r === null || r === 0);
      if (!base) return false;
      const p = n(f.proteina_g);
      const cuadra = (kcal, c, g) => Math.abs(kcal - (4 * p + 4 * c + 9 * g)) <= Math.max(50, kcal * 0.05);
      if (f.modo === 'macros') return k !== null && p !== null && n(f.carbos_g) !== null && n(f.grasa_g) !== null && (kd === null) === (n(f.carbos_descanso_g) === null) && (kd === null) === (n(f.grasa_descanso_g) === null)
        && cuadra(k, n(f.carbos_g), n(f.grasa_g)) && (kd === null || cuadra(kd, n(f.carbos_descanso_g), n(f.grasa_descanso_g)));
      if (f.modo === 'kcal_proteina') return k !== null && p !== null && k >= 4 * p && (kd === null || kd >= 4 * p) && [f.carbos_g, f.grasa_g, f.carbos_descanso_g, f.grasa_descanso_g].every((x) => n(x) === null);
      return [f.kcal, f.kcal_descanso, f.proteina_g, f.carbos_g, f.grasa_g, f.carbos_descanso_g, f.grasa_descanso_g, f.fibra_g].every((x) => n(x) === null);
    },
    // Como la migración 010
    preferencias_notificaciones: (f) => {
      const hora = (h) => /^\d\d:\d\d(:00)?$/.test(String(h ?? ''));
      const h5 = (h) => String(h).slice(0, 5);
      const tipos = ['respuesta', 'semana', 'aviso', 'sesion_hoy', 'checkin', 'habitos', 'nutricion', 'cuestionario', 'mensaje', 'checkin_recibido', 'video_recibido', 'sesion_hecha', 'cuestionario_recibido', 'descanso', 'comunidad', 'tarea', 'tarea_hecha', 'repaso', 'suplementos', 'protocolos', 'esencial_lunes'];
      return Array.isArray(f.desactivados) && f.desactivados.every((t) => tipos.includes(t))
        && hora(f.hora_manana) && h5(f.hora_manana) >= '05:00' && h5(f.hora_manana) <= '12:00'
        && hora(f.hora_tarde) && h5(f.hora_tarde) >= '12:00' && h5(f.hora_tarde) <= '23:30'
        && Number.isInteger(Number(f.dia_checkin)) && Number(f.dia_checkin) >= 1 && Number(f.dia_checkin) <= 7
        && (f.silencio_desde == null) === (f.silencio_hasta == null)
        && (f.silencio_desde == null || (hora(f.silencio_desde) && hora(f.silencio_hasta) && h5(f.silencio_desde) !== h5(f.silencio_hasta)));
    },
    // Como la migración 012: el dibujo, solo en comentarios de un vídeo y con su forma
    comentarios: (f) => f.dibujo == null || (f.archivo_id != null && dibujoValido(f.dibujo)),
    // Como la migración 011
    cuestionarios: (f) => {
      const en = (v, lista) => v == null || lista.includes(v);
      const todos = (v, lista) => v == null || (Array.isArray(v) && v.every((x) => lista.includes(x)));
      const txt = (v, max) => v == null || (String(v).length <= max && textoVisible(v));
      const ZONAS = ['cuello', 'hombro', 'codo', 'muneca_mano', 'espalda_alta', 'zona_lumbar', 'cadera', 'rodilla', 'tobillo_pie', 'otra'];
      const lesiones = f.lesiones == null || (Array.isArray(f.lesiones) && f.lesiones.length <= 10 && f.lesiones.every((l) => l && typeof l === 'object' && !Array.isArray(l)
        && Object.keys(l).every((k) => ['zona', 'limita', 'nota'].includes(k)) && ZONAS.includes(l.zona) && [0, 1, 2].includes(l.limita)
        && (l.nota == null || (typeof l.nota === 'string' && l.nota.length <= 200 && textoVisible(l.nota)))));
      const OBJ = ['fuerza', 'musculo', 'perder_grasa', 'salud', 'rendimiento', 'otro'];
      return en(f.objetivo, OBJ) && (f.objetivos == null || (Array.isArray(f.objetivos) && f.objetivos.length >= 1 && f.objetivos.length <= 6 && f.objetivos.every((o) => OBJ.includes(o)) && f.objetivo === f.objetivos[0])) && txt(f.objetivo_detalle, 600)
        && en(f.experiencia, ['ninguna', 'menos_1', '1_3', '3_5', 'mas_5']) && (f.dias_semana == null || (Number.isInteger(f.dias_semana) && f.dias_semana >= 1 && f.dias_semana <= 7))
        && (f.minutos_sesion == null || (Number.isInteger(f.minutos_sesion) && f.minutos_sesion >= 15 && f.minutos_sesion <= 240))
        && en(f.lugar, ['gimnasio', 'gimnasio_basico', 'casa', 'aire_libre']) && Array.isArray(f.material)
        && todos(f.material, ['barra', 'rack', 'banco', 'mancuernas', 'kettlebells', 'poleas', 'maquinas', 'gomas', 'dominadas', 'cardio'])
        && txt(f.otros_deportes, 200) && txt(f.enfermedad_detalle, 300) && txt(f.medicacion_detalle, 300) && txt(f.alergias, 300)
        && todos(f.sintomas, ['dolor_pecho', 'falta_aire', 'mareo', 'palpitaciones', 'tobillos', 'claudicacion', 'soplo', 'fatiga', 'ortopnea'])
        && todos(f.otras, ['embarazo', 'posparto', 'cirugia', 'medicacion', 'limitacion_medica', 'tension_alta']) && lesiones   // (120) con la tensión alta
        // (119) lo nuevo del cuestionario completo de FBE Equipo
        && inicialValido(f.inicial) && saludExtraValida(f.salud_extra);
    },
    preguntas_checkin: (f) => {
      const txt = (v, max) => v == null || (String(v).length <= max && textoVisible(v));
      return typeof f.texto === 'string' && f.texto.length >= 1 && f.texto.length <= 160 && textoVisible(f.texto)
        && ['escala', 'numero', 'si_no', 'texto'].includes(f.tipo) && (f.unidad == null || (f.tipo === 'numero' && txt(f.unidad, 12)))
        && txt(f.ayuda, 200) && (f.etiqueta_min == null || (f.tipo === 'escala' && txt(f.etiqueta_min, 30)))
        && (f.etiqueta_max == null || (f.tipo === 'escala' && txt(f.etiqueta_max, 30))) && Number.isInteger(f.orden) && f.orden >= 0 && f.orden <= 99;
    },
    atletas: (f) => (f.checkin_apartados == null || (Array.isArray(f.checkin_apartados) && f.checkin_apartados.every((x) => ['peso', 'descanso', 'molestias', 'alimentacion', 'medidas', 'reloj'].includes(x))))
      && (f.nivel == null || ['novato', 'novato_intermedio', 'intermedio', 'avanzado'].includes(f.nivel)) && (f.nutricion === undefined || typeof f.nutricion === 'boolean')
      && (f.entrenamiento === undefined || typeof f.entrenamiento === 'boolean') && (f.entrenamiento !== false || f.nutricion !== false)
      // Como la 031: días de entreno por semana, null (automático) o de 1 a 7
      && (f.dias_semana == null || (Number.isInteger(f.dias_semana) && f.dias_semana >= 1 && f.dias_semana <= 7)),
    registros_nutricion: (f) => fechaValida(f.fecha) && unDecimal(f.proteina_g) && unDecimal(f.carbos_g) && unDecimal(f.grasa_g) && unDecimal(f.fibra_g)
      && entre(n(f.kcal), 0, 15000) && entero(n(f.kcal)) && entre(n(f.proteina_g), 0, 1500) && entre(n(f.carbos_g), 0, 2500) && entre(n(f.grasa_g), 0, 1000)
      && entre(n(f.fibra_g), 0, 300) && (f.cumplido == null || [0, 1, 2].includes(Number(f.cumplido))) && (f.nota == null || (String(f.nota).length <= 280 && textoVisible(f.nota)))
      && (n(f.kcal) !== null || n(f.proteina_g) !== null || f.cumplido != null),
  };
  // (109) la tabla de molestias del check-in (las zonas y, con valor, que la intensidad vaya con él) y las de fuera del
  // check-in que escribe el coach directamente (como dolor_registros_validos)
  CHECKS.molestias = (f) => molestiaValidaDemo(f);
  CHECKS.dolor_registros = (f) => !!dolorDemo({ zona: f.zona, valor: Number(f.valor), momento: f.momento, sesion_id: f.sesion_id ?? null }) && fechaValida(f.fecha);
  function comprobarChecks(t, fila) {
    if (CHECKS[t] && !CHECKS[t](fila)) throw new Error('Algún valor está fuera de rango.');
  }

  // Como la 078: una pausa con sentido (el estado del atleta no cambia)
  function comprobarPausa(f) {
    const dia = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
    if (!dia(f.desde) || (f.hasta != null && (!dia(f.hasta) || f.hasta < f.desde)) || f.desde < '2020-01-01' || f.desde > '2100-01-01' || (f.hasta != null && f.hasta > '2100-01-01')
      || !['vacaciones', 'trabajo', 'personal', 'otro'].includes(f.motivo) || (f.nota != null && (typeof f.nota !== 'string' || f.nota.length < 1 || f.nota.length > 200 || !textoVisible(f.nota)))) {
      throw new Error('new row for relation "pausas" violates check constraint "pausas_validas"');
    }
  }

  // Como la migración 007: sin ejercicio no hay marca; con ejercicio, una marca razonable (hasta 12 repeticiones)
  function comprobarMarca(f) {
    // (076) como objetivos_tipo_valido
    const entre = (v, a, z) => v == null || (Number(v) >= a && Number(v) <= z);
    if (!(f.tipo == null || ['fuerza', 'peso', 'carrera', 'libre'].includes(f.tipo)) || !entre(f.peso_objetivo, 30, 300) || !entre(f.peso_inicio, 30, 300) || !entre(f.distancia_km, 0.1, 500) || !entre(f.tiempo_seg, 30, 360000)
      || (f.tipo === 'peso' && f.peso_objetivo == null) || (f.tipo === 'carrera' && (f.distancia_km == null || f.tiempo_seg == null))) {
      throw new Error('new row for relation "objetivos" violates check constraint "objetivos_tipo_valido"');
    }
    if (f.ejercicio_id == null) { f.kg_objetivo = null; f.reps_objetivo = null; f.e1rm_inicio = null; return; }
    const kg = Number(f.kg_objetivo), reps = Number(f.reps_objetivo);
    if (f.kg_objetivo == null || f.reps_objetivo == null || !(kg >= 0.5 && kg <= 1000) || !(reps >= 1 && reps <= 12)) {
      throw new Error('new row for relation "objetivos" violates check constraint "objetivos_marca_valida"');
    }
  }

  // Como receta_libro_valido (055): textos cortos con claves conocidas; «medidas», textos o nulos
  const CLAVES_LIBRO = ['capitulo', 'bloque', 'codigo', 'descripcion', 'nota', 'encaje', 'dificultad', 'batch', 'objetivo', 'rendimiento', 'porcion', 'tiempo', 'medidas'];
  const libroValido = (l) => l == null || (typeof l === 'object' && !Array.isArray(l) && Object.entries(l).every(([k, v]) => CLAVES_LIBRO.includes(k)
    && (k === 'medidas' ? Array.isArray(v) && v.length <= 40 && v.every((m) => m === null || (typeof m === 'string' && m.trim().length >= 1 && m.length <= 60))
      : typeof v === 'string' && v.trim().length >= 1 && v.length <= (['descripcion', 'nota', 'encaje'].includes(k) ? 1200 : 80))));
  const soloCoach = (t) => { if (['plan_fases', 'plan_fecha_clave', 'plan_pruebas', 'esencial_ajustes', 'esencial_contactos', 'nutricion_perfiles', 'nutricion_revisiones', 'medicacion_atleta', 'pruebas_fisicas', 'dolor_registros', 'revisar_apartados', 'atletas_panel', 'panel_ajustes', 'radar_ajustes', 'pausas', 'novedades', 'cobros_atletas', 'pagos', 'recetas', 'guias', 'fichas_ejercicio', 'ejercicios_fichas', 'tareas', 'tareas_plantillas', 'conversacion_estado', 'conversacion_fijado', 'listas_difusion', 'listas_difusion_miembros', 'video_revisiones', 'tecnica_plantillas', 'recordatorios_tecnica', 'frases_correccion', 'videos_modelo', 'umbrales_velocidad', 'revisiones_semanales', 'revision_ajustes', 'carrera_atleta', 'carrera_eventos', 'carrera_semanas', 'carrera_revisiones', 'carrera_recetas', 'carrera_peticiones', 'youtube_canal', 'videos_vistos'].includes(t) && !esCoach()) throw new Error('new row violates row-level security policy'); };
  // Como la 035 (archivo_enlaces): la serie, de un ejercicio de una sesión de ese atleta; la repetición, de un vídeo suyo
  // (si el coach lo pasa a otro atleta, la serie y la repetición que no son de ese atleta se quitan)
  function comprobarEnlaces(f, antes = null) {
    const mueve = !!antes && f.atleta_id !== antes.atleta_id;
    if (f.sesion_ejercicio_id == null) f.serie_numero = null;
    if (f.serie_numero != null && (!antes || f.serie_numero !== antes.serie_numero || f.sesion_ejercicio_id !== antes.sesion_ejercicio_id || mueve)) {
      const se = buscar('sesion_ejercicios', f.sesion_ejercicio_id);
      if (!se || atletaDeSesion(se.sesion_id) !== f.atleta_id) {
        if (mueve && f.serie_numero === antes.serie_numero && f.sesion_ejercicio_id === antes.sesion_ejercicio_id) f.serie_numero = null;
        else throw new Error('Esa serie no es de este atleta');
      }
    }
    if (f.repite_de != null && (!antes || f.repite_de !== antes.repite_de || mueve)) {
      const o = buscar('archivos', f.repite_de);
      if (!o || o.atleta_id !== f.atleta_id || o.tipo !== 'video_tecnica' || o.id === f.id) {
        if (mueve && f.repite_de === antes.repite_de) f.repite_de = null;
        else throw new Error('Solo se repite un vídeo de técnica tuyo');
      }
    }
  }
  // Como la 038 (comentario_respuesta_video): una respuesta en vídeo, en el hilo de un vídeo de técnica; su vídeo, un
  // archivo del chat (mp4 o webm) de quien escribe y de ese atleta, recién subido, de 1 s al tope (3 min el coach, 1 el
  // atleta, con un segundo de margen), hasta 100 MB y en ningún otro mensaje. Y un vídeo de respuesta no va en otro mensaje.
  function comprobarRespuestaVideo(f) {
    if (f.archivo_id && tabla('comentarios').some((c) => c.video_respuesta_id === f.archivo_id && c.id !== f.id)) throw new Error('Ese vídeo es una respuesta en el hilo de un vídeo: no va en otro mensaje');
    if (f.video_respuesta_id == null) { f.video_respuesta_id = null; return; }
    const v = buscar('archivos', f.archivo_id);
    if (!v || v.tipo !== 'video_tecnica' || f.adjunto || f.sesion_id || f.checkin_id) throw new Error('Una respuesta en vídeo va en el hilo de un vídeo de técnica');
    const a = buscar('archivos', f.video_respuesta_id);
    const tope = f.autor === 'coach' ? 181 : 61;
    if (!a || a.tipo !== 'adjunto' || a.atleta_id !== f.atleta_id || subidoPor(a) !== f.autor || !['video/mp4', 'video/webm'].includes(a.mime)
      || !(Number(a.duracion_seg) >= 1 && Number(a.duracion_seg) <= tope) || !(Number(a.bytes) >= 1 && Number(a.bytes) <= 104857600)
      || Date.parse(a.creado_en) < Date.now() - 3600e3 || archivoConMensajes(a.id)
      // (como la 038: ya subido, y de 100 MB como mucho según Storage, no según la fila)
      || !(Number(ficheros.get(a.ruta)?.size) >= 1 && Number(ficheros.get(a.ruta)?.size) <= 104857600)) {
      throw new Error(`La respuesta tiene que ser un vídeo tuyo recién grabado para este hilo (de hasta ${f.autor === 'coach' ? 3 : 1} min)`);
    }
  }
  // Como la 038 (archivo_angulo_fps): el otro ángulo, otro vídeo de técnica del mismo atleta sin pareja (sin cadenas); al
  // pasarlo a otro atleta, se desenlaza; el ritmo de grabación no se cambia después
  function comprobarAngulo(f, antes) {
    if (antes && (f.fps_captura ?? null) !== (antes.fps_captura ?? null)) throw new Error('El ritmo de grabación de un vídeo no se cambia');
    if (antes && f.atleta_id !== antes.atleta_id) f.angulo_de = null;
    f.angulo_de = f.angulo_de ?? null;
    // (como la 038: al desenlazarlos o cambiar de pareja, el desfase de los dos se quita)
    if (antes?.angulo_de && f.angulo_de !== antes.angulo_de) {
      for (const r of tabla('video_revisiones')) if (r.dos_angulos && ((r.archivo_id === antes.id && r.dos_angulos.con === antes.angulo_de) || (r.archivo_id === antes.angulo_de && r.dos_angulos.con === antes.id))) r.dos_angulos = null;
    }
    if (f.angulo_de == null || (antes && f.angulo_de === antes.angulo_de)) return;
    if (antes && deBajaYo()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
    const p = buscar('archivos', f.angulo_de);
    if (!p || p.tipo !== 'video_tecnica' || f.tipo !== 'video_tecnica' || p.atleta_id !== f.atleta_id || p.id === f.id) throw new Error('El otro ángulo tiene que ser otro vídeo de técnica del mismo atleta');
    if (p.angulo_de || tabla('archivos').some((x) => x.angulo_de === p.id && x.id !== f.id) || (antes && tabla('archivos').some((x) => x.angulo_de === f.id))) {
      throw new Error('Ese vídeo ya tiene su otro ángulo: como mucho dos ángulos de una serie');
    }
  }
  // Como la 038: al borrar un vídeo de técnica, sus respuestas en vídeo y el desfase que lo nombra
  function antesDeBorrarVideos(ids) {
    const respuestas = tabla('comentarios').filter((c) => ids.includes(c.archivo_id) && c.video_respuesta_id && !ids.includes(c.video_respuesta_id)).map((c) => c.video_respuesta_id)
      .filter((id) => buscar('archivos', id)?.tipo === 'adjunto');
    for (const r of tabla('video_revisiones')) if (r.dos_angulos && ids.includes(r.dos_angulos.con)) r.dos_angulos = null;
    return respuestas;
  }
  // Como la 035 (al_mover_archivo): el vídeo que pasa a otro atleta se lleva su corrección (sin la voz del coach, que era
  // del primero) y las repeticiones del primero se quedan sueltas
  function alMoverArchivo(fila, atletaAntes) {
    if (fila.atleta_id === atletaAntes) return;
    for (const r of tabla('video_revisiones')) {
      if (r.archivo_id !== fila.id) continue;
      const voz = r.voz_archivo_id;
      if (voz) { r.voz_archivo_id = null; r.voz_inicio = null; r.actualizado_en = ahora(); }
      r.atleta_id = fila.atleta_id;
      if (voz) soltarVoz(voz);
    }
    for (const x of tabla('archivos')) if (x.repite_de === fila.id && x.atleta_id !== fila.atleta_id) x.repite_de = null;
    db.notificaciones = tabla('notificaciones').filter((n) => !(n.estado === 'pendiente' && [`video:${fila.id}`, `archivo:${fila.id}`].includes(n.clave)));
    // Como la 038: sus dos ángulos (los dos lados) y el desfase guardado
    fila.angulo_de = null;
    for (const x of tabla('archivos')) if (x.angulo_de === fila.id) x.angulo_de = null;
    for (const r of tabla('video_revisiones')) if (r.dos_angulos && (r.archivo_id === fila.id || r.dos_angulos.con === fila.id)) r.dos_angulos = null;
    // Como la 037: del hilo del vídeo (no los adjuntos del chat), lo del atleta de antes se borra y lo del coach va con
    // el vídeo (sin «leído» ni las reacciones y los destacados del de antes); sus avisos pendientes, fuera
    const perfilAntes = buscar('atletas', atletaAntes)?.perfil_id || null;
    const hilo = tabla('comentarios').filter((c) => c.archivo_id === fila.id && !c.adjunto);
    const ids = hilo.map((c) => c.id);
    if (ids.length) {
      // Como la 038: sus respuestas en vídeo, fuera (y a la cola de Storage)
      const resp = hilo.map((c) => c.video_respuesta_id).filter((id) => id && buscar('archivos', id)?.tipo === 'adjunto');
      if (resp.length) borrarCascada('archivos', resp);
      db.notificaciones = tabla('notificaciones').filter((n) => !(n.estado === 'pendiente' && ids.some((id) => n.clave === `comentario:${id}`)));
      const delAtleta = hilo.filter((c) => c.autor !== 'coach').map((c) => c.id);
      if (delAtleta.length) borrarCascada('comentarios', delAtleta);
      if (perfilAntes) {
        db.comentario_reacciones = tabla('comentario_reacciones').filter((r) => !(ids.includes(r.comentario_id) && r.usuario_id === perfilAntes));
        db.comentario_destacados = tabla('comentario_destacados').filter((r) => !(ids.includes(r.comentario_id) && r.usuario_id === perfilAntes));
      }
      db.conversacion_fijado = tabla('conversacion_fijado').filter((x) => !ids.includes(x.comentario_id));
      for (const c of tabla('comentarios')) if (ids.includes(c.id) && c.autor === 'coach') Object.assign(c, { atleta_id: fila.atleta_id, leido_en: null, entregado_en: null, escuchado_en: null });
    }
    // Su valoración (del de antes) se borra; sus recordatorios van con él (activos solo si caben)
    db.video_autoevaluacion = tabla('video_autoevaluacion').filter((x) => x.archivo_id !== fila.id);
    const recs = tabla('recordatorios_tecnica').filter((x) => x.archivo_id === fila.id && x.atleta_id === atletaAntes)
      .sort((a, b) => (b.activo - a.activo) || String(b.actualizado_en).localeCompare(String(a.actualizado_en)));
    for (const r of recs) {
      const caben = tabla('recordatorios_tecnica').filter((y) => y.atleta_id === fila.atleta_id && y.ejercicio_id === r.ejercicio_id && y.activo).length < MAX_RECORDATORIOS;
      Object.assign(r, { atleta_id: fila.atleta_id, activo: r.activo && caben, actualizado_en: ahora() });
    }
  }
  // Como la 037 (recordatorio_preparar): el vídeo, uno de técnica de ese atleta; como mucho 3 activos por atleta y
  // ejercicio; no cambia de atleta ni de ejercicio; las fechas, de la base
  function prepararRecordatorio(f, antes) {
    if (antes && (f.atleta_id !== antes.atleta_id || f.ejercicio_id !== antes.ejercicio_id)) throw new Error('Un recordatorio no cambia de atleta ni de ejercicio: fija otro');
    f.texto = String(f.texto ?? '').replace(/\s+/g, ' ').trim();
    if (f.archivo_id == null) { if (antes?.archivo_id) f.segundo = null; }
    else if (!antes || f.archivo_id !== antes.archivo_id) {
      const a = buscar('archivos', f.archivo_id);
      if (!a || a.tipo !== 'video_tecnica' || a.atleta_id !== f.atleta_id) throw new Error('El vídeo del recordatorio tiene que ser un vídeo de técnica de este atleta');
    }
    if (f.segundo != null) f.segundo = Number(f.segundo);
    if (f.activo && (!antes || !antes.activo) && tabla('recordatorios_tecnica').filter((r) => r !== antes && r.id !== f.id && r.atleta_id === f.atleta_id && r.ejercicio_id === f.ejercicio_id && r.activo).length >= MAX_RECORDATORIOS) {
      throw new Error('Como mucho 3 recordatorios activos por ejercicio: quita alguno antes');
    }
    f.creado_en = antes ? antes.creado_en : ahora();
    f.actualizado_en = ahora();
  }
  // Como la 037 (frase_preparar): sin espacios de más; como mucho 300 (y 40 por ejercicio)
  function prepararFrase(f, antes) {
    f.texto = String(f.texto ?? '').replace(/\s+/g, ' ').trim();
    if (!antes) {
      if (tabla('frases_correccion').length >= 300) throw new Error('Como mucho 300 frases: borra alguna antes');
      if (tabla('frases_correccion').filter((x) => (x.ejercicio_id ?? null) === (f.ejercicio_id ?? null)).length >= 40) throw new Error('Como mucho 40 frases por ejercicio: borra alguna antes');
      f.creado_en = ahora();
    } else f.creado_en = antes.creado_en;
  }
  // Como la 039 (umbral_velocidad_preparar): no cambia de ejercicio, sin ceros de más, la fecha de la base, 1000 como mucho
  function prepararUmbral(f, antes) {
    if (antes && f.ejercicio_id !== antes.ejercicio_id) throw new Error('Una velocidad mínima no cambia de ejercicio');
    if (typeof f.vmin === 'string' && f.vmin.trim() !== '') f.vmin = Number(f.vmin);
    if (!antes && tabla('umbrales_velocidad').length >= 1000) throw new Error('Como mucho 1000 velocidades mínimas: quita alguna antes');
    f.actualizado_en = ahora();
  }
  // Como la 037 (video_modelo_preparar): 6 por ejercicio; una ruta de la cola de Storage no vuelve; de uno subido solo
  // cambian el ángulo, el orden, la duración y quitar la miniatura
  function prepararModelo(f, antes) {
    f.angulo = f.angulo == null ? null : String(f.angulo).replace(/\s+/g, ' ').trim() || null;
    if (!antes) {
      if (tabla('storage_por_borrar').some((x) => x.ruta === f.ruta || (f.poster_ruta && x.ruta === f.poster_ruta))) throw new Error('Esa ruta ya se usó para un archivo eliminado: no se puede volver a registrar');
      if (tabla('videos_modelo').filter((m) => m.ejercicio_id === f.ejercicio_id).length >= 6) throw new Error('Como mucho 6 vídeos modelo por ejercicio: borra alguno antes');
      if (tabla('videos_modelo').some((m) => m.ruta === f.ruta)) throw new Error('duplicate key value violates unique constraint "videos_modelo_ruta_unica"');
      f.creado_en = ahora();
    } else if (['id', 'ejercicio_id', 'ruta', 'mime', 'bytes', 'creado_en'].some((k) => f[k] !== antes[k]) || (f.poster_ruta != null && f.poster_ruta !== antes.poster_ruta)) {
      throw new Error('De un vídeo modelo solo se cambian el ángulo, el orden y la duración');
    }
  }
  // Como la 037 (video_autoevaluacion_preparar): de un vídeo de técnica; el atleta, de los suyos (no de baja) mientras su
  // coach no lo ha revisado ni corregido; la molestia, con su consentimiento de salud; con su cupo; el coach, no la escribe
  function prepararAutoevaluacion(f, antes) {
    if (antes && f.archivo_id !== antes.archivo_id) throw new Error('Una valoración no cambia de vídeo');
    const a = buscar('archivos', f.archivo_id);
    // (como la 037: el mismo error si no existe, no es un vídeo de técnica o es de otro)
    if (!a || a.tipo !== 'video_tecnica' || (!esCoach() && a.atleta_id !== miAtletaId())) throw new Error('Solo valoras tus vídeos de técnica');
    f.atleta_id = a.atleta_id;
    f.nota = f.nota == null ? null : String(f.nota).trim() || null;
    if (f.molestia !== true) f.zona = null;
    if (esCoach()) throw new Error('La valoración es del atleta: tú la lees');
    if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
    if (a.revisado_en || tabla('video_revisiones').some((r) => r.archivo_id === a.id && r.corregido_en)) throw new Error('Tu coach ya ha revisado este vídeo: tu valoración ya no se cambia');
    if ((f.molestia != null || f.zona != null) && (!antes || f.molestia !== antes.molestia || f.zona !== antes.zona) && !consentimientoDe(a.atleta_id)) {
      throw new Error('Para contar si notas alguna molestia hace falta tu consentimiento de datos de salud');
    }
    // (como la 037: una vez por cambio; lo que no cambia nada, no cuenta)
    if (!antes || ['rpe', 'nota', 'molestia', 'zona'].some((k) => (f[k] ?? null) !== (antes[k] ?? null))) gastarCupoChat('autoevaluacion');
    f.creado_en = antes ? antes.creado_en : ahora();
    f.actualizado_en = ahora();
  }
  // Como la 035 (video_revision_preparar): de un vídeo de técnica; el tempo, dentro del vídeo; la voz, una nota de voz de
  // ese atleta subida por el coach; «Visto», el día de hoy (y se queda); «Corregido», la primera vez que lleva algo
  function prepararRevision(f, antes) {
    // Como la 165: cómo va lo que corrigió
    if (f.estado != null && !['corregido', 'mejor', 'igual', 'bien', 'corregir'].includes(f.estado)) throw new Error('new row for relation "video_revisiones" violates check constraint "video_revisiones_estado_valido"');
    if (antes && f.archivo_id !== antes.archivo_id) throw new Error('Una corrección no cambia de vídeo');
    const a = buscar('archivos', f.archivo_id);
    if (!a || a.tipo !== 'video_tecnica') throw new Error('Solo se corrige un vídeo de técnica');
    f.atleta_id = a.atleta_id;
    const dur = (Number.isFinite(a.duracion_seg) ? a.duracion_seg : 3599) + 1;
    if (f.tempo != null && f.tempo.reps?.flat().some((x) => x > dur)) throw new Error('El tempo se sale del vídeo');
    // Como la 036: el análisis, dentro del vídeo
    if (f.analisis != null && analisisValido(f.analisis) && !analisisValido(f.analisis, dur - 1)) throw new Error('El análisis se sale del vídeo');
    // Como la 037: las marcas de repetición a mano, dentro del vídeo
    if (f.reps_manual != null && repsManualValidas(f.reps_manual) && (!antes || JSON.stringify(f.reps_manual) !== JSON.stringify(antes.reps_manual)) && !repsManualValidas(f.reps_manual, dur - 1)) throw new Error('Las marcas de repetición se salen del vídeo');
    // Como la 038: el desfase, con el otro ángulo de este vídeo
    if (f.dos_angulos != null && dosAngulosValido(f.dos_angulos) && JSON.stringify(f.dos_angulos) !== JSON.stringify(antes?.dos_angulos ?? null)) {
      const con = f.dos_angulos.con;
      if (!(a.angulo_de === con || buscar('archivos', con)?.angulo_de === a.id)) throw new Error('El desfase es con el otro ángulo de este vídeo');
    }
    if (f.voz_archivo_id == null) f.voz_inicio = null;
    else if (!antes || f.voz_archivo_id !== antes.voz_archivo_id) {
      const v = buscar('archivos', f.voz_archivo_id);
      if (!v || v.tipo !== 'audio' || v.atleta_id !== a.atleta_id || subidoPor(v) !== 'coach') throw new Error('La voz tiene que ser una nota de voz tuya para este atleta');
      if (archivoConMensajes(v.id)) throw new Error('Esa nota de voz ya está en el chat: graba la voz para el vídeo');
      if (tabla('video_revisiones').some((r) => r !== antes && r.voz_archivo_id === f.voz_archivo_id && r.archivo_id !== f.archivo_id)) throw new Error('duplicate key value violates unique constraint "video_revisiones_voz_unica"');
    }
    if (f.voz_archivo_id != null) { f.voz_inicio = Number(f.voz_inicio) || 0; if (f.voz_inicio > dur) throw new Error('La voz empieza después de que acabe el vídeo'); }
    const hoy = fMadrid();
    f.visto_el = antes ? (antes.visto_el || (f.visto_el ? hoy : null)) : (f.visto_el ? hoy : null);
    f.corregido_en = antes ? antes.corregido_en || null : null;
    if (!f.corregido_en && (f.puntuacion != null || f.checklist != null || f.tempo != null || f.voz_archivo_id != null || f.analisis != null)) f.corregido_en = ahora();
    // actualizado_en, solo cuando cambia la corrección (abrir el vídeo no la cambia)
    const igualQue = (k) => JSON.stringify(f[k] ?? null) === JSON.stringify(antes?.[k] ?? null);
    f.actualizado_en = antes && ['puntuacion', 'checklist', 'tempo', 'voz_archivo_id', 'voz_inicio', 'analisis'].every(igualQue) ? antes.actualizado_en : ahora();
  }
  // La voz de una corrección que se quita (o se cambia por otra) se va con su archivo (como la 035)
  const soltarVoz = (id) => { if (id && buscar('archivos', id)?.tipo === 'audio') borrarCascada('archivos', [id]); };
  const esVozDeVideo = (id) => tabla('video_revisiones').some((r) => r.voz_archivo_id === id);
  // Como la 033: lo fijado (de esa conversación, ya salido y sin eliminar; de 1 hora a 30 días o sin límite)
  function prepararFijado(f, antes) {
    if (antes && f.atleta_id !== antes.atleta_id) throw new Error('No se puede pasar a otro atleta');
    const c = buscar('comentarios', f.comentario_id);
    if (!c || c.atleta_id !== f.atleta_id || c.eliminado_en || programadoAun(c)) throw new Error('Solo se fija un mensaje de esta conversación que ya ha salido');
    if (f.hasta != null && (Date.parse(f.hasta) < Date.now() + 55 * 60000 || Date.parse(f.hasta) > Date.now() + 31 * 864e5)) throw new Error('Un mensaje se fija de 1 hora a 30 días (o sin límite)');
    f.fijado_en = ahora();
  }
  // Como la 033: cada uno silencia lo suyo (el coach, cualquier atleta; un atleta, su conversación), 8 horas, 1 semana o siempre
  function prepararSilencio(f, antes) {
    if (antes && (f.atleta_id !== antes.atleta_id || f.usuario_id !== antes.usuario_id)) throw new Error('De un silencio solo se cambia hasta cuándo');
    f.usuario_id = sesion?.user.id || null;
    if (!f.usuario_id || !(esCoach() || (miAtletaId() && f.atleta_id === miAtletaId()))) throw new Error('Solo puedes silenciar tus conversaciones');
    if (!buscar('atletas', f.atleta_id)) throw new Error('Falta un dato relacionado (puede que se haya borrado).');
    gastarCupoChat('silenciar');
    if (f.hasta != null && (!(Date.parse(f.hasta) > Date.now()) || Date.parse(f.hasta) > Date.now() + 8 * 864e5)) throw new Error('Se silencia 8 horas, 1 semana o siempre');
    f.creado_en = ahora();
    // Las notificaciones pendientes de esa conversación que saldrían mientras dura, fuera
    // (solo las del chat: las que llevan a #mensajes; un comentario en una sesión, un check-in o un vídeo sigue avisando)
    db.notificaciones = tabla('notificaciones').filter((x) => !(x.usuario_id === f.usuario_id && x.estado === 'pendiente' && ['respuesta', 'mensaje'].includes(x.tipo)
      && /^#mensajes(\/|$)/.test(String(x.url || ''))
      && (f.hasta == null || Date.parse(x.enviar_desde) < Date.parse(f.hasta))
      && (String(x.clave).startsWith(`mensaje:${f.atleta_id}:`) || (String(x.clave).startsWith('comentario:') && buscar('comentarios', String(x.clave).slice(11))?.atleta_id === f.atleta_id))));
  }
  // Como la 033: las listas, 30 como mucho, con nombre (sin repetir); 256 atletas por lista
  function prepararLista(t, f, antes) {
    if (t === 'listas_difusion') {
      f.nombre = String(f.nombre ?? '').trim();
      if (!(f.nombre.length >= 1 && f.nombre.length <= 40 && textoVisible(f.nombre))) throw new Error('Algún valor está fuera de rango.');
      if (tabla(t).some((x) => x !== antes && x.id !== f.id && x.nombre.trim().toLowerCase() === f.nombre.toLowerCase())) throw new Error('duplicate key value violates unique constraint "listas_difusion_nombre_unico"');
      if (!antes && tabla(t).length >= 30) throw new Error('Como mucho 30 listas de difusión');
      f.creada_en = antes ? antes.creada_en : ahora();
    } else {
      if (!buscar('listas_difusion', f.lista_id) || !buscar('atletas', f.atleta_id)) throw new Error('Falta un dato relacionado (puede que se haya borrado).');
      if (tabla(t).some((x) => x.lista_id === f.lista_id && x.atleta_id === f.atleta_id)) throw new Error('duplicate key value violates unique constraint "listas_difusion_miembros_pkey"');
      if (tabla(t).filter((x) => x.lista_id === f.lista_id).length >= 256) throw new Error('Una lista de difusión, como mucho 256 atletas');
    }
  }
  // Como la 034: la versión de la política vista, a su nombre; una que exista (no más de un mes vista), con su formato, y
  // nunca hacia atrás; la hora, la del servidor
  function prepararPrivacidad(f, antes) {
    f.usuario_id = sesion?.user.id || null;
    if (!f.usuario_id) throw new Error('Necesitas iniciar sesión');
    if (antes && f.usuario_id !== antes.usuario_id) throw new Error('Solo la tuya');
    // (como la 037: «AAAA-MM» o con su revisión, «AAAA-MM.n»; el mes, como mucho el que viene; se compara por partes)
    // (como la 043: la revisión, de una o dos cifras)
    if (!/^20[0-9]{2}-(0[1-9]|1[0-2])(\.[1-9][0-9]?)?$/.test(String(f.version ?? ''))) throw new Error('Algún valor está fuera de rango.');
    const [y, m] = fMadrid(new Date()).split('-').map(Number);
    const tope = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
    if (f.version.slice(0, 7) > tope) throw new Error('Esa versión de la política aún no existe');
    if (antes && compararVersiones(f.version, antes.version) < 0) f.version = antes.version;
    f.vista_en = ahora();
  }
  // Como la 032: la presencia solo se escribe con presencia_marcar(); los cupos, nadie
  const sinPermisoTabla = (t) => new Error(`permission denied for table ${t}`);
  // Como la 032: reaccionar y destacar, a su nombre, en mensajes que ya han salido y no se han eliminado; una por persona
  function prepararReaccionODestacado(t, f) {
    if (deBajaYo()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
    f.usuario_id = sesion?.user.id || null;
    // Como la 034: cualquier emoji (uno), no solo los seis de siempre
    if (t === 'comentario_reacciones' && !emojiValido(f.emoji)) throw new Error('Algún valor está fuera de rango.');
    if (!f.usuario_id || !comentarioReaccionable(f.comentario_id)) throw sinPermiso();
    if (tabla(t).some((x) => x.comentario_id === f.comentario_id && x.usuario_id === f.usuario_id)) throw new Error(`duplicate key value violates unique constraint "${t}_pkey"`);
    gastarCupoChat(t === 'comentario_reacciones' ? 'reaccion' : 'destacar');
    f.creado_en = ahora();
  }
  // (103) cada cambio de los ajustes de FBE Esencial, en su registro (como el disparador)
  const sinHoraAjuste = (x) => { const { actualizado_en, actualizado_por, ...resto } = x; return copia(resto); };
  const registrarAjuste = (antes, despues) => {
    const r = tabla('esencial_ajustes_registro');
    r.push({ id: r.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1, clave: (despues || antes).clave, antes: antes ? sinHoraAjuste(antes) : null, despues: despues ? sinHoraAjuste(despues) : null, en: ahora(), por: sesion?.user.id || null });
  };
  function insertar(t, fila, opciones = {}) {
    soloCoach(t);
    if (['esencial_ajustes_registro', 'esencial_consultas'].includes(t)) throw sinPermiso();
    if (t === 'esencial_ajustes') {
      const x = { encendido: false, texto: null, solo_atleta: null, valor: null, ...copia(fila), actualizado_en: ahora(), actualizado_por: sesion?.user.id || null };
      if (!/^[a-z0-9_]+(:[a-z0-9_-]+)?$/.test(x.clave || '') || String(x.clave).length > 80) throw new Error('new row violates check constraint "esencial_ajustes_validos"');
      if (tabla(t).some((y) => y.clave === x.clave)) throw new Error('duplicate key value violates unique constraint "esencial_ajustes_pkey"');
      tabla(t).push(x);
      registrarAjuste(null, x);
      return x;
    }
    if (t === 'esencial_bajas') {
      if (esCoach()) { /* el coach, todo */ } else if (fila.atleta_id !== miAtletaId() || !tabla('atletas').some((a) => a.id === fila.atleta_id && a.modalidad === 'por_su_cuenta')) throw new Error('new row violates row-level security policy');
      if (!['tiempo', 'precio', 'seguimiento', 'app', 'resultados', 'otro'].includes(fila.motivo)) throw new Error('new row violates check constraint "esencial_bajas_validas"');
    }
    // (060) la travesía y los apuntes vistos, solo con sumar_travesia() y apuntar_apunte(); los envíos, nadie
    if (['presencia', 'chat_cupos', 'encuestas_chat', 'encuesta_votos', 'chat_eventos', 'personal_atleta', 'mensajes_coach', 'musica_coach', 'integraciones', 'salud_diaria', 'atajos_coach', 'contacto_atleta', 'reloj', 'travesia_semanas', 'apuntes_vistos', 'travesia_envios', 'travesia_perfil', 'travesia_dia', 'travesia_aullidos', 'travesia_liga', 'travesia_reto_equipo', 'travesia_fiesta', 'voces_coach', 'apuntes_semanas', 'apuntes_duelos', 'agenda_vida', 'objetivos_propuestos', 'objetivos_rondas', 'suplementos', 'suplementos_tomas', 'protocolos_atleta', 'protocolos_hechos', 'musica_sesion', 'musica_aperturas_lista', 'musica_biblioteca', 'musica_retos', 'animo_fijados', 'portadas'].includes(t)) throw sinPermisoTabla(t);
    // Como la 027: entrar, reaccionar y avisar al coach van por sus funciones; los retos, solo el coach
    if (['comunidad_ajustes', 'comunidad_miembros', 'comunidad_reacciones', 'comunidad_reportes', 'comunidad_cupos', 'comunidad_votos', 'comunidad_animos', 'comunidad_comentario_reacciones', 'comunidad_bienvenidas', 'comunidad_companeros', 'comunidad_reto_equipos', 'comunidad_guardados', 'comunidad_preguntas',
      'comunidad_evento_asistentes', 'comunidad_destacados', 'comunidad_moderacion',
      // (113 y 114) lo de la comunidad a tu medida y la segunda tanda, solo por sus funciones
      'comunidad_bloqueos', 'comunidad_seguimientos', 'comunidad_lecturas', 'comunidad_silenciados', 'comunidad_evento_espera', 'comunidad_retos_propuestas', 'comunidad_amitambien',
      // (141) y lo de la tanda del 19/12
      'comunidad_retos_amigos', 'comunidad_retos_amigos_miembros', 'comunidad_seguidos', 'comunidad_competiciones', 'comunidad_competicion_suerte', 'comunidad_servido', 'comunidad_video_propuestas', 'comunidad_amigo_rondas', 'comunidad_amigo_apuntados', 'comunidad_amigo_parejas', 'comunidad_amigo_animos',
      'comunidad_dia_preguntas', 'comunidad_dia_respuestas', 'comunidad_gracias', 'comunidad_pulso', 'comunidad_pulso_hecho',
      // (145)
      'comunidad_reto_mensajes', 'comunidad_clubes', 'comunidad_club_miembros', 'esencial_orla', 'comunidad_evento_codigos', 'comunidad_evento_presentes', 'comunidad_evento_intentos', 'comunidad_semana_elegida', 'comunidad_compromisos', 'comunidad_compromiso_animos', 'comunidad_pareja_apuntados', 'comunidad_parejas_mes', 'comunidad_capsulas', 'comunidad_juntos', 'comunidad_juntos_miembros', 'comunidad_juntos_choques', 'comunidad_invitados', 'comunidad_ayudantes', 'comunidad_ayudante_ocultos', 'comunidad_ayudante_acciones'].includes(t)) throw sinPermiso();
    if (['comunidad_retos', 'comunidad_plantillas'].includes(t) && !esCoach()) throw sinPermiso();
    // (053) una quedada la propone también un atleta de dentro (como él mismo); lo demás de la tanda social va por funciones
    if (t === 'comunidad_eventos' && !esCoach() && !(soyMiembro() && comunidadActiva() && fila.creado_por === sesion?.user.id)) throw sinPermiso();
    if (['comunidad_duelos', 'comunidad_intenciones', 'comunidad_padrinos', 'comunidad_votos_semana'].includes(t)) throw sinPermiso();
    if (t === 'recetas_atleta' && !esCoach()) throw new Error('new row violates row-level security policy');
    const nueva = { ...(SIN_ID.includes(t) ? {} : { id: uuid() }), ...(DEFECTOS[t]?.() || {}), ...copia(fila) };
    if (t === 'comentario_reacciones' || t === 'comentario_destacados') prepararReaccionODestacado(t, nueva);
    if (t === 'conversacion_estado') {
      if (tabla(t).some((x) => x.atleta_id === nueva.atleta_id)) throw new Error('duplicate key value violates unique constraint "conversacion_estado_pkey"');
      prepararEstadoConversacion(nueva, null);
    }
    if (t === 'conversacion_fijado') {
      if (tabla(t).some((x) => x.atleta_id === nueva.atleta_id)) throw new Error('duplicate key value violates unique constraint "conversacion_fijado_pkey"');
      prepararFijado(nueva, null);
    }
    if (t === 'privacidad_vista') {
      prepararPrivacidad(nueva, null);
      if (tabla(t).some((x) => x.usuario_id === nueva.usuario_id)) throw new Error('duplicate key value violates unique constraint "privacidad_vista_pkey"');
    }
    // Como la 083: la suya (el usuario lo pone la base), de hoy a 60 días, una por tarjeta y hasta 500
    if (t === 'revisar_apartados') {
      nueva.usuario_id = sesion?.user.id || null;
      if (!nueva.usuario_id || !esCoach()) throw sinPermiso();
      const hoy = fMadrid();
      const tope = new Date(`${hoy}T12:00:00Z`); tope.setUTCDate(tope.getUTCDate() + 60);
      if (nueva.hasta != null && (nueva.hasta < hoy || nueva.hasta > tope.toISOString().slice(0, 10))) throw new Error('El día en que vuelve a salir tiene que ser de hoy a 60 días');
      if (tabla(t).some((x) => x.usuario_id === nueva.usuario_id && x.clave === nueva.clave)) throw new Error('duplicate key value violates unique constraint "revisar_apartados_pkey"');
      if (tabla(t).filter((x) => x.usuario_id === nueva.usuario_id).length >= 500) throw new Error('Tienes demasiadas tarjetas apartadas o fijadas (500)');
    }
    // Como la 085: la suya (el usuario lo pone la base), una por atleta y hasta 500
    if (t === 'atletas_panel' || t === 'panel_ajustes' || t === 'radar_ajustes') {
      nueva.usuario_id = sesion?.user.id || null;
      if (!nueva.usuario_id || !esCoach()) throw sinPermiso();
      nueva.actualizado_en = ahora();
      if (t === 'atletas_panel') {
        if (!tabla('atletas').some((a) => a.id === nueva.atleta_id)) throw new Error('insert or update on table "atletas_panel" violates foreign key constraint');
        if (tabla(t).some((x) => x.usuario_id === nueva.usuario_id && x.atleta_id === nueva.atleta_id)) throw new Error('duplicate key value violates unique constraint "atletas_panel_pkey"');
        if (tabla(t).filter((x) => x.usuario_id === nueva.usuario_id).length >= 500) throw new Error('Tienes demasiados atletas fijados, etiquetados o con nota (500)');
      } else if (tabla(t).some((x) => x.usuario_id === nueva.usuario_id)) throw new Error(`duplicate key value violates unique constraint "${t}_pkey"`);
    }
    if (t === 'chat_silencios') {
      prepararSilencio(nueva, null);
      if (tabla(t).some((x) => x.usuario_id === nueva.usuario_id && x.atleta_id === nueva.atleta_id)) throw new Error('duplicate key value violates unique constraint "chat_silencios_pkey"');
    }
    if (t === 'listas_difusion' || t === 'listas_difusion_miembros') prepararLista(t, nueva, null);
    antesDeInsertar(t, nueva, opciones);
    if (t === 'objetivos') comprobarMarca(nueva);
    if (t === 'pausas') comprobarPausa(nueva);
    comprobarChecks(t, nueva);
    tabla(t).push(nueva);
    despuesDeInsertar(t, nueva);
    return nueva;
  }

  function borrarCascada(t, ids) {
    // Como la 032 (revisión): al borrar un archivo, su ruta y su miniatura a la cola de Storage; los mensajes de un
    // adjunto del chat quedan como eliminados (salvo si se borra el atleta entero: se va todo)
    // Como la 035: la voz del coach de las correcciones que se van con su vídeo, también
    // Como la 038: un mensaje con respuesta en vídeo que se borra se lleva su vídeo
    if (t === 'comentarios') {
      const resp = tabla('comentarios').filter((c) => ids.includes(c.id) && c.video_respuesta_id && buscar('archivos', c.video_respuesta_id)?.tipo === 'adjunto').map((c) => c.video_respuesta_id);
      if (resp.length) borrarCascada('archivos', resp);
    }
    if (t === 'archivos') {
      const respuestas = antesDeBorrarVideos(tabla('archivos').filter((x) => ids.includes(x.id) && x.tipo === 'video_tecnica').map((x) => x.id));
      if (respuestas.length) ids = [...ids, ...respuestas.filter((r) => !ids.includes(r))];
      const voces = tabla('video_revisiones').filter((r) => ids.includes(r.archivo_id) && r.voz_archivo_id && !ids.includes(r.voz_archivo_id)).map((r) => r.voz_archivo_id);
      // (y, como la 035, un dibujo sin su vídeo no vale: se quita de sus comentarios)
      for (const c of tabla('comentarios')) if (ids.includes(c.archivo_id) && c.dibujo) c.dibujo = null;
      if (voces.length) { ids = [...ids, ...voces]; }
      for (const a of tabla('archivos').filter((x) => ids.includes(x.id))) {
        encolar([a.ruta, a.poster_ruta], a.tipo === 'audio' ? 'voz' : 'archivos');
        // Como la 038: el archivo de una respuesta en vídeo que se borra deja su mensaje como eliminado (si su hilo sigue)
        if (a.tipo === 'adjunto' && buscar('atletas', a.atleta_id)) {
          for (const c of tabla('comentarios').filter((k) => k.video_respuesta_id === a.id && k.archivo_id && !ids.includes(k.archivo_id) && buscar('archivos', k.archivo_id))) {
            c.video_respuesta_id = null;
            if (!c.eliminado_en) vaciarComentario(c);
          }
        }
        if (DEL_CHAT.includes(a.tipo) && buscar('atletas', a.atleta_id)) {
          for (const c of tabla('comentarios').filter((k) => k.archivo_id === a.id)) vaciarComentario(c);
          for (const c of tabla('comentarios').filter((k) => k.archivo_id === a.id)) c.archivo_id = null;
        }
      }
    }
    // Como la 037: un vídeo modelo que se va (o el ejercicio con los suyos), a la cola de Storage
    if (t === 'videos_modelo') for (const m of tabla('videos_modelo').filter((x) => ids.includes(x.id))) encolar([m.ruta, m.poster_ruta], 'archivos');
    for (const [hija, col] of CASCADA[t] || []) {
      // Las que no tienen «id» (una fila por atleta) se borran por su columna
      if (SIN_ID.includes(hija)) { db[hija] = tabla(hija).filter((x) => !ids.includes(x[col])); continue; }
      const idsHijas = tabla(hija).filter((x) => ids.includes(x[col])).map((x) => x.id);
      if (idsHijas.length) borrarCascada(hija, idsHijas);
    }
    for (const [hija, col] of ANULAR[t] || []) for (const x of tabla(hija)) if (ids.includes(x[col])) { x[col] = null; if (hija === 'objetivos') comprobarMarca(x); if (hija === 'video_revisiones') x.voz_inicio = null; if (hija === 'recordatorios_tecnica') x.segundo = null; }
    db[t] = tabla(t).filter((x) => !ids.includes(x.id));
  }

  const usuario = () => tabla('auth_users').find((x) => x.id === sesion?.user.id);
  // «data:tipo;base64,…» → URL de blob (una vez por ruta)
  const aBlob = (dataUrl, ruta) => {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:') || typeof URL?.createObjectURL !== 'function' || typeof atob !== 'function') return dataUrl;
    try {
      const coma = dataUrl.indexOf(',');
      const tipo = dataUrl.slice(5, coma).replace(/;base64$/, '');
      const bin = atob(dataUrl.slice(coma + 1));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const u = URL.createObjectURL(new Blob([bytes], { type: tipo }));
      urls.set(ruta, u);
      return u;
    } catch { return dataUrl; }
  };

  // Las funciones de la comunidad (como las de la migración 027)
  const limpiarNombre = (t) => String(t || '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();
  const sesionesDe = (atletaId) => {
    const bloques = new Set(tabla('bloques').filter((x) => x.atleta_id === atletaId && !x.es_plantilla).map((x) => x.id));
    const semanas = new Set(tabla('semanas').filter((w) => bloques.has(w.bloque_id)).map((w) => w.id));
    return tabla('sesiones').filter((x) => semanas.has(x.semana_id));
  };
  const nombreDe = (pid) => tabla('comunidad_miembros').find((m) => m.perfil_id === pid)?.nombre
    || (perfilDe(pid)?.rol === 'coach' ? String(perfilDe(pid).nombre || '').trim().split(/\s+/)[0] || 'Coach' : 'Alguien del equipo');
  // Como la 029: semanas publicadas (una por lunes: la del bloque más reciente), rachas, retos conseguidos
  const lunesHoy = () => lunesDe(fechaMadrid());
  // Como la 029: las sesiones que cuentan (terminadas, de semanas publicadas de bloques no cancelados, con fecha de
  // hasta hoy en Madrid, como mucho 2 por día: las de la semana más antigua)
  function sesionesValidas(atletaId) {
    const hoy = fechaMadrid();
    const bl = Object.fromEntries(tabla('bloques').filter((x) => x.atleta_id === atletaId && !x.es_plantilla && x.estado !== 'cancelado').map((x) => [x.id, x]));
    const ws = Object.fromEntries(tabla('semanas').filter((w) => bl[w.bloque_id] && w.programacion === 'programada').map((w) => [w.id, w]));
    const hechas = tabla('sesiones').filter((x) => ws[x.semana_id] && x.completada && x.fecha_realizada && x.fecha_realizada <= hoy)
      .sort((a, b2) => String(ws[a.semana_id].fecha_inicio || '').localeCompare(String(ws[b2.semana_id].fecha_inicio || '')) || (a.orden || 0) - (b2.orden || 0) || String(a.id).localeCompare(String(b2.id)));
    const porDia = {};
    return hechas.filter((x) => (porDia[x.fecha_realizada] = (porDia[x.fecha_realizada] || 0) + 1) <= 2);
  }
  function semanasDe(atletaId) {
    const bl = tabla('bloques').filter((x) => x.atleta_id === atletaId && !x.es_plantilla && x.estado !== 'cancelado')
      .sort((x, y) => String(y.fecha_inicio || '').localeCompare(String(x.fecha_inicio || '')) || (y.numero || 0) - (x.numero || 0));
    const porLunes = new Map();
    for (const x of bl) {
      for (const w of tabla('semanas').filter((s2) => s2.bloque_id === x.id && s2.programacion === 'programada' && s2.fecha_inicio)) {
        const l = lunesDe(w.fecha_inicio);
        if (l <= lunesHoy() && !porLunes.has(l)) porLunes.set(l, w);
      }
    }
    const validas = sesionesValidas(atletaId);
    return [...porLunes.entries()].map(([lunes, w]) => {
      const ss = tabla('sesiones').filter((x) => x.semana_id === w.id);
      return { lunes, previstas: ss.length, hechas: validas.filter((x) => x.semana_id === w.id).length };
    }).filter((x) => x.previstas > 0).sort((a, b2) => (a.lunes < b2.lunes ? 1 : -1));
  }
  function rachaDe(atletaId) {
    const semanas = semanasDe(atletaId);
    const cuentan = semanas.filter((x) => x.lunes < lunesHoy() || x.hechas >= x.previstas);
    const rota = cuentan.findIndex((x) => x.hechas < x.previstas);
    return { racha: rota === -1 ? cuentan.length : rota, semana_completa: semanas.some((x) => x.lunes === lunesHoy() && x.hechas >= x.previstas) };
  }
  const hechasEntre = (atletaId, desde, hasta) => sesionesValidas(atletaId).filter((x) => x.fecha_realizada >= desde && x.fecha_realizada <= hasta).length;
  const dentroTodos = () => tabla('comunidad_miembros').filter(miembroVisto);
  // Como la 042: lo que cuenta cada reto (sesiones, minutos de cardio de quien los cuenta o semanas completas), los equipos
  const valor = (medida, atletaId, desde, hasta) => {
    if (medida === 'cardio') {
      return sesionesValidas(atletaId).filter((x) => x.fecha_realizada >= desde && x.fecha_realizada <= hasta)
        .reduce((a, x) => a + (typeof x.cardio_hecho?.minutos === 'number' ? Math.floor(x.cardio_hecho.minutos) : 0), 0);
    }
    if (medida === 'semanas') return semanasDe(atletaId).filter((x) => x.lunes >= lunesDe(desde) && x.lunes <= hasta && x.hechas >= x.previstas).length;
    return hechasEntre(atletaId, desde, hasta);
  };
  const valorReto = (r, atletaId) => {
    const medida = r.medida || 'sesiones';
    if (medida === 'cardio' && !tabla('comunidad_miembros').find((x) => x.atleta_id === atletaId)?.cardio_en_retos) return 0;
    // (145) los días marcados del protocolo (hasta hoy) y los vídeos de técnica (el segundo ángulo de la misma serie no cuenta)
    if (medida === 'protocolo') { const h = fechaMadrid(); return tabla('protocolos_hechos').filter((x) => x.atleta_id === atletaId && x.protocolo === r.protocolo && x.fecha >= r.desde && x.fecha <= (r.hasta < h ? r.hasta : h)).length; }
    if (medida === 'tecnica') return tabla('archivos').filter((x) => x.atleta_id === atletaId && x.tipo === 'video_tecnica' && !x.angulo_de && x.fecha >= r.desde && x.fecha <= r.hasta).length;
    return valor(medida, atletaId, r.desde, r.hasta);
  };
  const equipoDe = (r, atletaId) => tabla('comunidad_reto_equipos').find((x) => x.reto_id === r.id && x.atleta_id === atletaId)?.equipo ?? null;
  // (sin quien no sale en el ranking: puede estar en el equipo, pero lo suyo no suma, así no se le adivina restando)
  const totalEquipo = (r, equipo) => dentroTodos().filter((m) => !m.sin_ranking && equipoDe(r, m.atleta_id) === equipo).reduce((a, m) => a + valorReto(r, m.atleta_id), 0);
  const totalReto = (r) => (r.modo === 'equipos' ? totalEquipo(r, 0) + totalEquipo(r, 1)
    : dentroTodos().filter((m) => !m.sin_ranking).reduce((a, m) => a + valorReto(r, m.atleta_id), 0));
  const retoConseguido = (r, atletaId) => {
    const m = tabla('comunidad_miembros').find((x) => x.atleta_id === atletaId);
    if (!m || r.hasta < fechaMadrid(new Date(m.entrado_en || m.creado_en))) return false;
    const modo = r.modo || 'individual';
    const eq = equipoDe(r, atletaId);
    return (modo === 'equipo' ? totalReto(r) : modo === 'equipos' ? (eq == null ? 0 : totalEquipo(r, eq)) : valorReto(r, atletaId)) >= r.objetivo;
  };
  // Como la 042: la racha de dos (y la mejor) y si ha completado esta semana
  const rachasPareja = (a, b2, desde = null) => rachaPareja(semanasDe(a), semanasDe(b2), { lunesHoy: lunesHoy(), desde });
  const semanaCompleta = (atletaId) => { const x = semanasDe(atletaId).find((w) => w.lunes === lunesHoy()); return x ? x.hechas >= x.previstas : null; };
  const otroDe = (c, pid) => (c.de === pid ? c.para : c.de);
  // (como la 042: esté como esté el otro; las parejas de quien sale, es sacado o se da de baja ya se borran)
  const companerosOcupados = (pid) => tabla('comunidad_companeros').filter((c) => (c.de === pid || c.para === pid) && (c.estado === 'aceptada' || c.de === pid)).length;
  const insigniasDe = (m) => {
    const pid = m.perfil_id;
    const parejas = tabla('comunidad_companeros').filter((c) => c.estado === 'aceptada' && (c.de === pid || c.para === pid)).map((c) => {
      const o = dentroTodos().find((x) => x.perfil_id === otroDe(c, pid));
      return o ? rachasPareja(m.atleta_id, o.atleta_id, fechaMadrid(new Date(c.aceptado_en))).mejor : 0;
    });
    return [
      ['primera_publicacion', tabla('comunidad_posts').filter((x) => x.autor_id === pid && !x.oculta && x.tipo !== 'aniversario').length, 1],
      ['animos_10', tabla('comunidad_animos').filter((x) => x.de === pid).length, 10],
      ['reacciones_25', tabla('comunidad_reacciones').filter((x) => x.autor_id === pid).length, 25],
      ['retos_5', tabla('comunidad_retos').filter((r) => retoConseguido(r, m.atleta_id)).length, 5],
      ['racha_4', rachasPareja(m.atleta_id, m.atleta_id).mejor, 4],
      ['pareja_4', Math.max(0, ...parejas), 4],
      // (053) las sociales
      ['animador_25', tabla('comunidad_animos').filter((x) => x.de === pid).length, 25],
      ['anfitrion_3', tabla('comunidad_bienvenidas').filter((x) => x.de === pid).length, 3],
      ['padrino_1', tabla('comunidad_padrinos').filter((x) => x.padrino === pid).length, 1],
      ['puntual_3', tabla('comunidad_evento_asistentes').filter((a) => a.perfil_id === pid && a.va && (() => { const e = buscar('comunidad_eventos', a.evento_id); return e && !e.cancelado_en && Date.parse(e.empieza_en) < Date.now(); })()).length, 3],
    ];
  };
  // Como crear_recordatorios() de la 045 (en la demo no hay servidor: se hace al leer el muro): el aniversario del día en el muro
  // (una vez por persona y aniversario; de quien está dentro y sale en el ranking) y borrar los momentos de hace más de 24 horas
  // (su foto, a la cola de Storage, salvo la de un aviso abierto al coach)
  function pasadaComunidadDemo() {
    let cambio = false;
    const hoy = fechaMadrid();
    if (comunidadActiva()) {
      for (const m of dentroTodos().filter((x) => !x.sin_ranking)) {
        const an = aniversarioDe(buscar('atletas', m.atleta_id)?.fecha_alta, hoy);
        if (!an || tabla('comunidad_aniversarios').some((h) => h.perfil_id === m.perfil_id && h.meses === an.meses)) continue;
        tabla('comunidad_aniversarios').push({ perfil_id: m.perfil_id, meses: an.meses, fecha: hoy, creado_en: ahora() });
        tabla('comunidad_posts').push({ id: uuid(), autor_id: m.perfil_id, atleta_id: m.atleta_id, tipo: 'aniversario', texto: null, foto_ruta: null, sesion_id: null, resumen: { meses: an.meses, fecha: hoy },
          fijada: false, oculta: false, creado_en: ahora(), menciones: [], encuesta: null, reto_id: null, tema: null, fotos: null, mejor_comentario: null, publicar_en: null, retenida: false });
        cambio = true;
      }
    }
    const caducados = tabla('comunidad_posts').filter((x) => x.tipo === 'momento' && Date.parse(x.creado_en) <= Date.now() - HORAS_MOMENTO * 3600e3);
    if (caducados.length) {
      encolar(caducados.map((x) => x.foto_ruta).filter((r) => r && !tabla('comunidad_reportes').some((k) => !k.resuelto_en && usaCopia(k, r))), 'comunidad');
      borrarCascada('comunidad_posts', caducados.map((x) => x.id));
      cambio = true;
    }
    if (cambio) persistirYa();
  }
  // (054) Como la migración 054 (cierre.sql)
  function rpcCierre(nombre, args, uid, coach, yo) {
    const atletaDeSesion = (s) => { const w = buscar('semanas', s.semana_id); const b = w && buscar('bloques', w.bloque_id); return b?.atleta_id || null; };
    const seriesDe = (sesionId) => { const ses = tabla('sesion_ejercicios').filter((x) => x.sesion_id === sesionId); const ids = new Set(ses.map((x) => x.id)); return { pautas: ses, series: tabla('series').filter((x) => ids.has(x.sesion_ejercicio_id)) }; };
    if (nombre === 'sesiones_abiertas') {
      if (!uid) return [];
      const mio = yo?.id || null;
      return tabla('sesiones').filter((s) => !s.completada).map((s) => {
        const atletaId = atletaDeSesion(s);
        if (!atletaId || (args.p_atleta && atletaId !== args.p_atleta) || !(coach || atletaId === mio)) return null;
        const { pautas, series } = seriesDe(s.id);
        if (!series.length) return null;
        const ultima = series.map((x) => x.registrada_en).sort().pop();
        if (Date.parse(ultima) <= Date.now() - 14 * 864e5) return null;
        const w = buscar('semanas', s.semana_id);
        return { sesion_id: s.id, atleta_id: atletaId, nombre: s.nombre, ultima_serie: ultima, series_hechas: series.length, series_pautadas: pautas.reduce((t, x) => t + (x.series || 0), 0), semana_inicio: w?.fecha_inicio || null };
      }).filter(Boolean).sort((a, b) => String(b.ultima_serie).localeCompare(String(a.ultima_serie)));
    }
    if (nombre === 'atleta_resumen_semana') {
      if (!uid || !(coach || args.p_atleta === yo?.id)) return null;
      const hoy = fechaMadrid();
      const lunes = args.p_lunes || lunesDe(hoy), domingo = sumar(lunes, 6);
      const hechas = tabla('sesiones').filter((s) => s.completada && s.fecha_realizada >= lunes && s.fecha_realizada <= domingo && atletaDeSesion(s) === args.p_atleta);
      const previstas = tabla('sesiones').filter((s) => { const w = buscar('semanas', s.semana_id); return w && w.fecha_inicio === lunes && w.programacion === 'programada' && atletaDeSesion(s) === args.p_atleta; }).length;
      const series = hechas.flatMap((s) => seriesDe(s.id).series);
      const conRpe = series.filter((x) => Number(x.rpe) > 0);
      const rpes = hechas.map((s) => s.rpe_sesion).filter((x) => x != null);
      const r1 = (v) => Math.round(v * 10) / 10;
      const pesos = tabla('pesos').filter((p) => p.atleta_id === args.p_atleta).sort((a, b) => b.fecha.localeCompare(a.fecha));
      const p0 = pesos[0] || null;
      const p4 = p0 ? pesos.find((p) => p.fecha <= sumar(p0.fecha, -28)) : null;
      const ck = tabla('checkins').filter((c) => c.atleta_id === args.p_atleta && (c.semana_inicio === lunes || c.semana_inicio === sumar(lunes, -7))).sort((a, b) => b.semana_inicio.localeCompare(a.semana_inicio))[0] || null;
      return {
        lunes,
        sesiones: { hechas: hechas.length, previstas, rpe_sesion: rpes.length ? r1(rpes.reduce((a, b) => a + Number(b), 0) / rpes.length) : null,
          rpe_series: conRpe.length ? r1(conRpe.reduce((a, b) => a + Number(b.rpe), 0) / conRpe.length) : null,
          minutos: hechas.reduce((t, s) => t + (s.duracion_min || 0), 0), series: series.length, toneladas: r1(series.reduce((t, x) => t + (Number(x.kg) || 0) * (Number(x.reps) || 0), 0) / 1000),
          ultima: hechas.map((s) => s.fecha_realizada).sort().pop() || null },
        peso: p0 ? { kg: Number(p0.kg), fecha: p0.fecha, cambio_4s: p4 ? r1(Number(p0.kg) - Number(p4.kg)) : null } : null,
        checkin: ck ? { semana: ck.semana_inicio, creado_en: ck.creado_en, energia: ck.energia, motivacion: ck.motivacion, horas_sueno: ck.horas_sueno } : null,
        videos_sin_revisar: tabla('archivos').filter((a) => a.atleta_id === args.p_atleta && a.tipo === 'video_tecnica' && !a.revisado_en).length,
        sesiones_abiertas: rpcCierre('sesiones_abiertas', { p_atleta: args.p_atleta }, uid, coach, yo).length,
        sin_leer: coach ? tabla('comentarios').filter((m) => m.atleta_id === args.p_atleta && m.autor === 'atleta' && !m.leido_en && !m.eliminado_en).length : null,
      };
    }
    if (nombre === 'habito_sugerido_activar') {
      if (!yo) throw new Error('Solo un atleta activa sus hábitos');
      if (yo.estado === 'baja') throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
      const nombreH = String(args.p_nombre || '').trim();
      if (!nombreH || nombreH.length > 60) throw new Error('El hábito necesita un nombre (hasta 60 letras)');
      if (!['numero', 'si_no'].includes(args.p_tipo)) throw new Error('Tipo de hábito no válido');
      const mios = tabla('habitos').filter((h) => h.atleta_id === yo.id);
      if (mios.filter((h) => h.activo).length >= 5) throw new Error('Como mucho cinco hábitos activos');
      if (mios.some((h) => h.activo && h.nombre.toLowerCase() === nombreH.toLowerCase())) throw new Error('Ya tienes ese hábito');
      const h = { id: uuid(), atleta_id: yo.id, nombre: nombreH, tipo: args.p_tipo, objetivo: args.p_objetivo ?? null, unidad: args.p_unidad || null, sentido: args.p_sentido || 'al_menos', dias_semana: args.p_dias || 7,
        icono: args.p_icono || 'libre', orden: Math.min(99, Math.max(0, ...mios.map((x) => x.orden || 0)) + 1), activo: true, creado_en: ahora(), origen: 'sugerido' };
      tabla('habitos').push(h);
      return h.id;
    }
    return undefined;
  }
  // (053) Como la migración 053 (social.sql), con lo que ve quien llama
  function rpcSocial(nombre, args, uid, coach, yo) {
    const hoy = fechaMadrid();
    const miembroMio = () => tabla('comunidad_miembros').find((x) => x.perfil_id === uid);
    const conFoto = (m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, foto: perfilDe(m.perfil_id)?.foto || null });
    const dentro = (pid) => dentroTodos().find((x) => x.perfil_id === pid);
    const limpio = (t, max) => { const v = String(t || '').replace(/\s+/g, ' ').trim(); if (v.length > max) throw new Error(`Hasta ${max} letras`); return v || null; };
    const mejoresDe = (semana) => {
      const votos = tabla('comunidad_votos_semana').filter((v) => v.semana === semana && dentro(v.para) && dentro(v.de));
      const por = {}; for (const v of votos) por[v.para] = (por[v.para] || 0) + 1;
      const tope = Math.max(0, ...Object.values(por));
      return tope >= 2 ? Object.entries(por).filter(([, n]) => n === tope).map(([pid, n]) => ({ pid, n })) : [];
    };
    const vecesElegido = (pid) => [...new Set(tabla('comunidad_votos_semana').filter((v) => v.para === pid && v.semana < lunesHoy()).map((v) => v.semana))].filter((w) => mejoresDe(w).some((x) => x.pid === pid)).length;
    const semanasAnimando = (pid) => { let l = lunesHoy(), n = 0; const hay = (w) => tabla('comunidad_animos').some((a) => a.de === pid && a.semana === w); if (!hay(l)) l = sumar(l, -7); while (hay(l) && n < 520) { n++; l = sumar(l, -7); } return n; };
    // (070) compañero afín: quien busca (y sale en el ranking) ve a los demás que buscan, con su franja y sus días
    if (nombre === 'comunidad_busco_companero') {
      if (!soyMiembro()) throw new Error('Para buscar compañero tienes que estar en la comunidad');
      const m = miembroMio();
      if (args.p_si && m.sin_ranking) throw new Error('Para buscar compañero tienes que salir en el ranking');
      m.busca_companero = !!args.p_si;
      persistirYa();
      return !!args.p_si;
    }
    if (nombre === 'comunidad_afines') {
      if (!soyMiembro()) return null;
      const m = miembroMio();
      const busca = !!m.busca_companero;
      if (!busca || m.sin_ranking) return { busca, sin_ranking: !!m.sin_ranking, afines: [] };
      const desde = Date.now() - 56 * 864e5;
      const franjaDe = (h) => (h < 12 ? 'manana' : h < 16 ? 'mediodia' : h < 21 ? 'tarde' : 'noche');
      const habitos = (atletaId) => {
        const ss = tabla('series').filter((s) => s.atleta_id === atletaId && Date.parse(s.registrada_en) > desde);
        const horas = {}, dias = {}, fechas = new Set();
        for (const s of ss) {
          const p = partesMadrid(s.registrada_en), h = Number(String(p.hora).slice(0, 2));
          if (h >= 5) horas[franjaDe(h)] = (horas[franjaDe(h)] || 0) + 1;
          const f = p.fecha;
          if (!fechas.has(f)) { fechas.add(f); const d = ((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7) + 1; dias[d] = (dias[d] || 0) + 1; }
        }
        return { franja: Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0] || null, dias: Object.entries(dias).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d]) => Number(d)), por_semana: Math.round((fechas.size / 8) * 10) / 10 };
      };
      return { busca, sin_ranking: false, afines: dentroTodos().filter((x) => x.busca_companero && !x.sin_ranking).map((x) => ({ perfil_id: x.perfil_id, nombre: x.nombre, ...habitos(x.atleta_id), yo: x.perfil_id === uid }))
        .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre))) };
    }
    if (nombre === 'comunidad_social_ajustes') {
      if (!soyMiembro()) throw new Error('No estás en la comunidad');
      const m = miembroMio();
      if (args.p_cumple != null) m.cumple_equipo = !!args.p_cumple;
      if (args.p_ausencia != null) m.ver_ausencia = !!args.p_ausencia;
      return { cumple_equipo: !!m.cumple_equipo, ver_ausencia: !!m.ver_ausencia };
    }
    if (nombre === 'comunidad_cumples') {
      if (!uid || !veComunidad()) return [];
      const [mes, dia] = [Number(hoy.slice(5, 7)), Number(hoy.slice(8, 10))];
      return dentroTodos().filter((m) => m.cumple_equipo && tabla('personal_atleta').some((p) => p.atleta_id === m.atleta_id && p.cumple_mes === mes && p.cumple_dia === dia))
        .sort((a, b) => a.nombre.localeCompare(b.nombre)).map((m) => ({ ...conFoto(m), soy_yo: m.perfil_id === uid }));
    }
    if (nombre === 'comunidad_intencion') {
      if (!uid || !comunidadActiva() || !soyMiembro()) throw new Error('No estás en la comunidad');
      db.comunidad_intenciones = tabla('comunidad_intenciones').filter((i) => i.fecha >= hoy);
      if (!args.p_fecha) { db.comunidad_intenciones = tabla('comunidad_intenciones').filter((i) => i.perfil_id !== uid); return null; }
      if (args.p_fecha !== hoy && args.p_fecha !== sumar(hoy, 1)) throw new Error('Hoy o mañana');
      const nota = limpio(args.p_nota, 40);
      const hora = args.p_hora ? String(args.p_hora).slice(0, 5) + ':00' : null;
      db.comunidad_intenciones = tabla('comunidad_intenciones').filter((i) => i.perfil_id !== uid);
      tabla('comunidad_intenciones').push({ perfil_id: uid, atleta_id: yo?.id || null, fecha: args.p_fecha, hora, nota, creado_en: ahora() });
      return { fecha: args.p_fecha, hora, nota };
    }
    if (nombre === 'comunidad_intenciones') {
      if (!uid || !veComunidad()) return [];
      return tabla('comunidad_intenciones').filter((i) => i.fecha >= hoy && dentro(i.perfil_id))
        .map((i) => ({ ...conFoto(dentro(i.perfil_id)), fecha: i.fecha, hora: i.hora, nota: i.nota, soy_yo: i.perfil_id === uid }))
        .sort((a, b) => a.fecha.localeCompare(b.fecha) || String(a.hora || '~').localeCompare(String(b.hora || '~')) || a.nombre.localeCompare(b.nombre));
    }
    if (nombre === 'comunidad_duelo_proponer') {
      if (!uid || !comunidadActiva() || !soyMiembro()) throw new Error('Para retar tienes que estar en la comunidad (y abierta)');
      if (!args.p_para || args.p_para === uid) throw new Error('A ti mismo ya te retas cada semana');
      const dow = new Date(`${hoy}T12:00:00Z`).getUTCDay();
      const semana = sumar(lunesHoy(), args.p_proxima || dow === 0 ? 7 : 0);
      const el = dentro(args.p_para), mio = dentro(uid);
      if (!el) throw new Error('Esa persona ya no está en el equipo');
      if (mio?.sin_ranking || el.sin_ranking) throw new Error('Los duelos cuentan sesiones: los dos tenéis que salir en el ranking');
      if (tabla('comunidad_duelos').filter((d) => (d.de === uid || d.para === uid) && d.estado !== 'rechazado' && sumar(d.semana, 6) >= hoy).length >= 3) throw new Error('Como mucho tres duelos a la vez');
      if (tabla('comunidad_duelos').filter((d) => (d.de === args.p_para || d.para === args.p_para) && d.estado !== 'rechazado' && sumar(d.semana, 6) >= hoy).length >= 3) throw new Error('Esa persona ya tiene tres duelos: rétale más adelante');
      if (tabla('comunidad_duelos').some((d) => d.semana === semana && [d.de, d.para].includes(uid) && [d.de, d.para].includes(args.p_para))) throw new Error('Ya tenéis un duelo esa semana');
      gastarCupo('animo');
      const d = { id: uuid(), de: uid, para: args.p_para, de_atleta: yo?.id || null, para_atleta: el.atleta_id, semana, estado: 'pendiente', creado_en: ahora(), respondido_en: null };
      tabla('comunidad_duelos').push(d);
      return d.id;
    }
    if (nombre === 'comunidad_duelo_responder') {
      if (!uid || !soyMiembro()) throw new Error('No estás en la comunidad');
      const d = tabla('comunidad_duelos').find((x) => x.id === args.p_id && x.para === uid && x.estado === 'pendiente');
      if (!d) throw new Error('Ese duelo ya no está pendiente');
      if (sumar(d.semana, 6) < hoy) throw new Error('Esa semana ya pasó');
      if (args.p_acepta) {
        const el = dentro(d.de), mio = dentro(uid);
        if (!el || el.sin_ranking || !mio || mio.sin_ranking) throw new Error('Los duelos cuentan sesiones: los dos tenéis que salir en el ranking');
        if (tabla('comunidad_duelos').filter((x) => (x.de === uid || x.para === uid) && x.estado !== 'rechazado' && x.id !== d.id && sumar(x.semana, 6) >= hoy).length >= 3) throw new Error('Como mucho tres duelos a la vez');
      }
      d.estado = args.p_acepta ? 'aceptado' : 'rechazado'; d.respondido_en = ahora();
      return d.estado;
    }
    if (nombre === 'comunidad_duelo_retirar') {
      db.comunidad_duelos = tabla('comunidad_duelos').filter((d) => !(d.id === args.p_id && d.de === uid && d.estado === 'pendiente'));
      return null;
    }
    if (nombre === 'comunidad_duelos_mios') {
      if (!uid) return [];
      const todos = args.p_todos && coach;
      if (!todos && !soyMiembro()) return [];
      const l = lunesHoy();
      return tabla('comunidad_duelos').filter((d) => (todos || d.de === uid || d.para === uid) && d.semana >= sumar(l, -7) && d.semana <= sumar(l, 7))
        .sort((a, b) => b.semana.localeCompare(a.semana) || String(b.creado_en).localeCompare(String(a.creado_en)))
        .map((d) => {
          const soyRetador = d.de === uid;
          const rival = soyRetador ? d.para : d.de, yoP = soyRetador ? d.de : d.para;
          const [miA, suA] = soyRetador ? [d.de_atleta, d.para_atleta] : [d.para_atleta, d.de_atleta];
          // (053) la foto y las sesiones del rival, solo si sigue dentro (y, las sesiones, en el ranking); el coach lo ve todo
          const dr = dentro(rival), veSuyas = todos || (dr && !dr.sin_ranking);
          return { id: d.id, semana: d.semana, estado: d.estado, soy_retador: soyRetador, rival, rival_nombre: dr?.nombre || 'Alguien del equipo', rival_foto: todos || dr ? perfilDe(rival)?.foto || null : null,
            yo: yoP, yo_nombre: dentro(yoP)?.nombre || 'Alguien del equipo', mias: miA ? hechasEntre(miA, d.semana, sumar(d.semana, 6)) : 0, suyas: !veSuyas ? null : suA ? hechasEntre(suA, d.semana, sumar(d.semana, 6)) : 0,
            acabado: sumar(d.semana, 6) < hoy, creado_en: d.creado_en };
        });
    }
    if (nombre === 'comunidad_apadrinar') {
      if (!uid || !comunidadActiva() || !soyMiembro()) throw new Error('No estás en la comunidad');
      if (!args.p_nuevo || args.p_nuevo === uid) throw new Error('A ti mismo no te puedes apadrinar');
      if (Date.parse(miembroMio().creado_en) > Date.now() - 56 * 864e5) throw new Error('Para acompañar a alguien hay que llevar 8 semanas en el equipo');
      const nuevo = dentro(args.p_nuevo);
      if (!nuevo) throw new Error('Esa persona ya no está en el equipo');
      if (Date.parse(nuevo.creado_en) <= Date.now() - 14 * 864e5) throw new Error('Se acompaña a quien lleva menos de dos semanas en el equipo');
      const vigente = (x) => x.hasta >= hoy && !x.terminado_en;
      if (tabla('comunidad_padrinos').some((x) => x.nuevo === args.p_nuevo && vigente(x))) throw new Error('Ya tiene quien le acompañe');
      if (tabla('comunidad_padrinos').filter((x) => x.padrino === uid && vigente(x)).length >= 2) throw new Error('Como mucho dos personas a la vez');
      db.comunidad_padrinos = tabla('comunidad_padrinos').filter((x) => x.nuevo !== args.p_nuevo);
      const hasta = sumar(hoy, 30);
      tabla('comunidad_padrinos').push({ nuevo: args.p_nuevo, padrino: uid, nuevo_atleta: nuevo.atleta_id, padrino_atleta: yo?.id || null, desde: hoy, hasta, terminado_en: null, creado_en: ahora() });
      return hasta;
    }
    if (nombre === 'comunidad_padrino_quitar') {
      for (const x of tabla('comunidad_padrinos')) if (!x.terminado_en && ((x.nuevo === (args.p_nuevo || uid) && x.padrino === uid) || (!args.p_nuevo && x.nuevo === uid))) x.terminado_en = ahora();
      return null;
    }
    if (nombre === 'comunidad_padrinos_lista') {
      if (!uid || !veComunidad()) return null;
      const m = miembroMio();
      return {
        puedo: !!m && Date.parse(m.creado_en) <= Date.now() - 56 * 864e5,
        vigentes: tabla('comunidad_padrinos').filter((x) => x.hasta >= hoy && !x.terminado_en && dentro(x.nuevo) && dentro(x.padrino)).sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)))
          .map((x) => ({ nuevo: x.nuevo, nuevo_nombre: dentro(x.nuevo).nombre, nuevo_foto: perfilDe(x.nuevo)?.foto || null, padrino: x.padrino, padrino_nombre: dentro(x.padrino).nombre, padrino_foto: perfilDe(x.padrino)?.foto || null, desde: x.desde, hasta: x.hasta })),
        sin_padrino: dentroTodos().filter((x) => x.perfil_id !== uid && Date.parse(x.creado_en) > Date.now() - 14 * 864e5 && !tabla('comunidad_padrinos').some((p) => p.nuevo === x.perfil_id && p.hasta >= hoy && !p.terminado_en))
          .sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en))).map((x) => ({ ...conFoto(x), desde: x.creado_en })),
      };
    }
    if (nombre === 'comunidad_votar_companero') {
      if (!uid || !comunidadActiva() || !soyMiembro()) throw new Error('Para votar tienes que estar en la comunidad (y abierta)');
      const semana = lunesHoy();
      if (!args.p_para) { db.comunidad_votos_semana = tabla('comunidad_votos_semana').filter((v) => !(v.de === uid && v.semana === semana)); return semana; }
      if (args.p_para === uid) throw new Error('A ti no te puedes votar');
      const el = dentro(args.p_para);
      if (!el) throw new Error('Esa persona ya no está en el equipo');
      const ya = tabla('comunidad_votos_semana').find((v) => v.de === uid && v.semana === semana);
      if (!(ya && ya.para === args.p_para)) gastarCupo('voto');
      if (ya) Object.assign(ya, { para: args.p_para, para_atleta: el.atleta_id, creado_en: ahora() });
      else tabla('comunidad_votos_semana').push({ semana, de: uid, para: args.p_para, de_atleta: yo?.id || null, para_atleta: el.atleta_id, creado_en: ahora() });
      return semana;
    }
    // (061) la manada en la travesía: como travesia_manada() (la clasificación de la semana entre quienes están dentro, sin
    // los que no quieren salir en el ranking, quién ha corrido hoy y lo que suma el equipo en el mes)
    if (nombre === 'travesia_manada') {
      if (!uid || !veComunidad()) return null;
      const hoy = fechaMadrid(), lunes = lunesHoy(), mes = `${hoy.slice(0, 7)}-01`;
      const miembros = dentroTodos();
      const de = (t) => miembros.find((m) => m.atleta_id === t.atleta_id);
      const filas = tabla('travesia_semanas').filter((t) => t.semana === lunes && t.metros > 0 && de(t) && (!de(t).sin_ranking || de(t).perfil_id === uid))
        .map((t) => ({ nombre: de(t).nombre, metros: t.metros, estrellas: t.estrellas, mejor: t.mejor, yo: de(t).perfil_id === uid, hoy: fechaMadrid(new Date(t.actualizada_en)) === hoy, perfil: de(t).perfil_id === uid ? null : de(t).perfil_id }))
        .sort((x, y) => y.metros - x.metros || x.nombre.localeCompare(y.nombre));
      // (cada semana, en el mes de su jueves; lo de quien no sale en el ranking, solo si son al menos tres)
      const delMes = tabla('travesia_semanas').filter((t) => de(t) && sumar(t.semana, 3).slice(0, 7) === hoy.slice(0, 7));
      const vis = delMes.filter((t) => !de(t).sin_ranking), oc = delMes.filter((t) => de(t).sin_ranking);
      const nOc = new Set(oc.map((t) => t.atleta_id)).size;
      const cuenta = nOc >= 3 ? delMes : vis;
      return { semana: lunes, filas, equipo: { mes, metros: cuenta.reduce((n, t) => n + t.metros, 0), miembros: new Set(cuenta.map((t) => t.atleta_id)).size } };
    }
    // (062) La travesía al nivel de los mejores: el rango que se junta, la etapa del día y los aullidos (como la 062)
    if (nombre === 'guardar_travesia_perfil') {
      const aid = yo?.id;
      if (!aid || yo.estado === 'baja') return null;
      const limpio = { rango: Math.min(999, Math.max(0, Math.round(Number(args.p_rango) || 0))), hechas: Math.min(1e6, Math.max(0, Math.round(Number(args.p_hechas) || 0))),
        activas: (Array.isArray(args.p_activas) ? args.p_activas : []).slice(0, 3).filter((x) => /^[a-z0-9]{1,20}$/.test(x?.id || '')).map((x) => ({ id: x.id, valor: Math.min(1e7, Math.max(0, Math.round(Number(x.valor) || 0))) })),
        logros: Object.fromEntries(Object.entries(args.p_logros && typeof args.p_logros === 'object' ? args.p_logros : {}).filter(([k, d]) => /^[a-z0-9]{1,20}$/.test(k) && /^20[2-9]\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)).slice(0, 60)),
        potenciadores: [...new Set((args.p_potenciadores || []).filter((p) => ['iman', 'luna', 'aullido'].includes(p)))],
        // (063) las rutas elegidas y las doradas
        rutas: (Array.isArray(args.p_rutas) ? args.p_rutas : []).filter((u) => ['picos', 'pirineos', 'camino'].includes(u)).slice(0, 50), doradas: Math.min(1e5, Math.max(0, Math.round(Number(args.p_doradas) || 0))) };
      const r = tabla('travesia_perfil').find((x) => x.atleta_id === aid);
      if (r) {
        if (r.rango > limpio.rango) { limpio.rango = r.rango; limpio.activas = r.activas; }
        else if (r.rango === limpio.rango) limpio.activas = (limpio.activas.length ? limpio.activas : r.activas).map((a) => ({ id: a.id, valor: Math.max(a.valor, r.activas.find((b2) => b2.id === a.id)?.valor || 0) }));
        for (const [k, d] of Object.entries(r.logros || {})) if (!limpio.logros[k] || limpio.logros[k] > d) limpio.logros[k] = d;
        if (Object.keys(limpio.logros).length > 100) limpio.logros = { ...(r.logros || {}) };   // (como la base: con tope)
        limpio.hechas = Math.max(limpio.hechas, r.hechas);
        limpio.potenciadores = [...new Set([...limpio.potenciadores, ...(r.potenciadores || [])])];
        if (args.p_rutas == null || (r.rutas || []).length > limpio.rutas.length) limpio.rutas = r.rutas || [];
        limpio.doradas = Math.max(limpio.doradas, r.doradas || 0);
        Object.assign(r, limpio, { actualizada_en: ahora() });
      } else tabla('travesia_perfil').push({ atleta_id: aid, ...limpio, actualizada_en: ahora() });
      return copia(limpio);
    }
    if (nombre === 'sumar_etapa_del_dia') {
      const aid = yo?.id;
      if (!aid || yo.estado === 'baja') return null;
      db.travesia_dia = tabla('travesia_dia').filter((x) => x.dia >= sumar(hoy, -7));   // (los últimos ocho días, los de todos)
      let r = tabla('travesia_dia').find((x) => x.atleta_id === aid && x.dia === hoy);
      const m = Math.min(800, Math.max(0, Math.round(Number(args.p_metros) || 0))), e = Math.min(1000, Math.max(0, Math.round(Number(args.p_estrellas) || 0)));
      // (063) el rastro del intento, si tiene sentido (parejas de x en dm y altura en cm; como mucho 240)
      const ra = args.p_rastro, rastro = Array.isArray(ra) && ra.length >= 2 && ra.length <= 480 && ra.length % 2 === 0 && ra.every((v, i) => Number.isInteger(v) && (i % 2 === 0 ? v >= 0 && v <= 8000 : v >= -200 && v <= 1000)) ? ra.slice() : null;
      if (!r) { r = { atleta_id: aid, dia: hoy, metros: m, estrellas: e, intentos: 1, rastro, actualizada_en: ahora() }; tabla('travesia_dia').push(r); }
      else if (r.intentos < 3) { if (m > r.metros) { r.metros = m; r.estrellas = e; r.rastro = rastro; } r.intentos += 1; r.actualizada_en = ahora(); }
      return { dia: r.dia, metros: r.metros, estrellas: r.estrellas, intentos: r.intentos };
    }
    if (nombre === 'travesia_dia_clasif') {
      if (!uid || !veComunidad()) return null;
      const miembros = dentroTodos();
      const filas = tabla('travesia_dia').filter((t) => t.dia === hoy && t.metros > 0).map((t) => ({ t, m: miembros.find((x) => x.atleta_id === t.atleta_id) }))
        .filter(({ m }) => m && (!m.sin_ranking || m.perfil_id === uid)).map(({ t, m }) => ({ nombre: m.nombre, metros: t.metros, yo: m.perfil_id === uid }))
        .sort((x, y) => y.metros - x.metros || x.nombre.localeCompare(y.nombre));
      return { dia: hoy, filas };
    }
    if (nombre === 'travesia_aullar') {
      // (como la base: solo quien está dentro y no está silenciado; el coach no aúlla)
      if (!uid || coach || !veComunidad() || !dentro(uid)) throw new Error('Para aullar tienes que estar en la comunidad');
      if (tabla('comunidad_miembros').some((k) => k.perfil_id === uid && k.silenciado_hasta && k.silenciado_hasta > ahora())) throw new Error('Mientras estás silenciado no puedes aullar');
      if (!args.p_perfil || args.p_perfil === uid) throw new Error('A ti no te puedes aullar');
      const el = dentro(args.p_perfil);
      if (!el || el.sin_ranking) throw new Error('Esa persona no está en la clasificación');
      if (tabla('travesia_aullidos').some((a) => a.de === uid && a.para === args.p_perfil && a.dia === hoy)) throw new Error('Hoy ya le has aullado');
      if (tabla('travesia_aullidos').filter((a) => a.de === uid && a.dia === hoy).length >= 20) throw new Error('Por hoy ya has aullado bastante');
      db.travesia_aullidos = tabla('travesia_aullidos').filter((a) => a.dia >= sumar(hoy, -14));
      db.travesia_dia = tabla('travesia_dia').filter((x) => x.dia >= sumar(hoy, -7));
      tabla('travesia_aullidos').push({ de: uid, para: args.p_perfil, atleta_id: yo?.id || null, para_atleta_id: el.atleta_id, dia: hoy, creado_en: ahora() });
      return null;
    }
    // (063) el remate: el fantasma de un compañero, las ligas de la semana, el reto del coach y la fiesta (como la 063)
    if (nombre === 'travesia_dia_fantasma') {
      if (!uid || !soyMiembro()) return null;
      const mio = tabla('travesia_dia').find((t) => t.atleta_id === yo?.id && t.dia === hoy)?.metros || 0;
      const otros = tabla('travesia_dia').filter((t) => t.dia === hoy && t.metros > 0 && Array.isArray(t.rastro)).map((t) => ({ t, m: dentroTodos().find((x) => x.atleta_id === t.atleta_id) }))
        .filter(({ m }) => m && !m.sin_ranking && m.perfil_id !== uid);
      const delante = otros.filter(({ t }) => t.metros > mio).sort((a, b2) => a.t.metros - b2.t.metros || a.m.nombre.localeCompare(b2.m.nombre));
      const e = delante[0] || otros.sort((a, b2) => b2.t.metros - a.t.metros || a.m.nombre.localeCompare(b2.m.nombre))[0];
      return e ? { nombre: e.m.nombre, metros: e.t.metros, rastro: e.t.rastro.slice() } : null;
    }
    if (nombre === 'travesia_liga') {
      if (!uid || !soyMiembro()) return null;
      const yoM = dentroTodos().find((x) => x.perfil_id === uid);
      if (!yoM) return null;
      const lunes = lunesHoy();
      if (yoM.sin_ranking) return { semana: lunes, fuera: true };
      const orden = (aid, sem) => { let h = 0; for (const ch of `${aid}${sem}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
      // (como la base tras su revisión: el grupo se guarda; solo entran quienes han jugado en las últimas cuatro semanas)
      const juega = (aid) => tabla('travesia_semanas').some((t) => t.atleta_id === aid && t.semana >= sumar(lunes, -28) && t.metros > 0);
      const grupos = (sem) => tabla('travesia_liga').filter((l) => l.semana === sem && dentroTodos().some((x) => x.atleta_id === l.atleta_id && !x.sin_ranking))
        .map((l) => ({ atleta_id: l.atleta_id, nivel: l.nivel, grupo: l.grupo || 0, metros: tabla('travesia_semanas').find((t) => t.atleta_id === l.atleta_id && t.semana === sem)?.metros || 0 }));
      if (!tabla('travesia_liga').some((l) => l.atleta_id === yoM.atleta_id && l.semana === lunes)) {
        if (!tabla('travesia_liga').some((l) => l.semana === lunes)) {
          const previa = tabla('travesia_liga').map((l) => l.semana).filter((x) => x < lunes).sort().pop() || null;
          const antes = previa ? grupos(previa) : [];
          const nuevos = [];
          for (const g of antes) {
            if (!juega(g.atleta_id)) continue;
            const del = antes.filter((x) => x.nivel === g.nivel && x.grupo === g.grupo).sort((a, b2) => b2.metros - a.metros || String(a.atleta_id).localeCompare(String(b2.atleta_id)));
            const puesto = del.indexOf(g) + 1, seguida = previa === sumar(lunes, -7);
            const baja = seguida && puesto === del.length && del.length >= 3 && g.metros < del[puesto - 2].metros;
            nuevos.push({ atleta_id: g.atleta_id, nivel: Math.min(2, Math.max(0, g.nivel + (seguida && puesto === 1 && g.metros > 0 && del.length >= 2 ? 1 : 0) - (baja ? 1 : 0))) });
          }
          for (const nivel of [0, 1, 2]) {
            const de = nuevos.filter((x) => x.nivel === nivel).sort((a, b2) => orden(a.atleta_id, lunes) - orden(b2.atleta_id, lunes));
            const n = Math.max(1, Math.ceil(de.length / 5));
            de.forEach((x, k) => tabla('travesia_liga').push({ atleta_id: x.atleta_id, semana: lunes, nivel, grupo: k % n }));
          }
          db.travesia_liga = tabla('travesia_liga').filter((l) => l.semana >= sumar(lunes, -21));
        }
        if (!tabla('travesia_liga').some((l) => l.atleta_id === yoM.atleta_id && l.semana === lunes)) {
          if (!juega(yoM.atleta_id)) return { semana: lunes, sin_jugar: true };
          const cuantos = new Map();
          for (const l of tabla('travesia_liga')) if (l.semana === lunes && l.nivel === 0) cuantos.set(l.grupo || 0, (cuantos.get(l.grupo || 0) || 0) + 1);
          const sitio = [...cuantos.entries()].filter(([, n]) => n < 5).sort((a, b2) => a[1] - b2[1] || a[0] - b2[0])[0];
          const grupo = sitio ? sitio[0] : (cuantos.size ? Math.max(...cuantos.keys()) + 1 : 0);
          tabla('travesia_liga').push({ atleta_id: yoM.atleta_id, semana: lunes, nivel: 0, grupo });
        }
      }
      const g = grupos(lunes), mio = g.find((x) => x.atleta_id === yoM.atleta_id);
      const grupo = g.filter((x) => x.nivel === mio.nivel && x.grupo === mio.grupo).map((x) => ({ nombre: dentroTodos().find((m) => m.atleta_id === x.atleta_id).nombre, metros: x.metros, yo: x.atleta_id === yoM.atleta_id }))
        .sort((a, b2) => b2.metros - a.metros || a.nombre.localeCompare(b2.nombre));
      return { semana: lunes, nivel: mio.nivel, grupo };
    }
    if (nombre === 'travesia_poner_reto') {
      if (!esCoach()) throw new Error('Solo el coach pone el reto del equipo');
      const lunes = lunesHoy(), m = Math.round(Number(args.p_metros) || 0);
      if (m > 0 && (m < 1000 || m > 1e7)) throw new Error('El reto va de 1 a 10.000 km');   // (como la base: antes de tocar nada)
      db.travesia_reto_equipo = tabla('travesia_reto_equipo').filter((r) => r.semana !== lunes && r.semana >= sumar(lunes, -56));
      if (m <= 0) return null;
      tabla('travesia_reto_equipo').push({ semana: lunes, metros: m, texto: String(args.p_texto || '').trim().slice(0, 80), actualizado_en: ahora() });
      return null;
    }
    if (nombre === 'travesia_equipo') {
      if (!uid || !veComunidad()) return null;
      const lunes = lunesHoy(), mes = `${hoy.slice(0, 7)}-01`;
      const de = (t) => dentroTodos().find((m) => m.atleta_id === t.atleta_id);
      const suma = (filas) => { const oc = new Set(filas.filter((t) => de(t).sin_ranking).map((t) => t.atleta_id)).size; const c = filas.filter((t) => !de(t).sin_ranking || oc >= 3); return { metros: c.reduce((n, t) => n + t.metros, 0), miembros: new Set(c.map((t) => t.atleta_id)).size }; };
      const semana = suma(tabla('travesia_semanas').filter((t) => de(t) && t.semana === lunes)).metros;
      const delMes = suma(tabla('travesia_semanas').filter((t) => de(t) && sumar(t.semana, 3).slice(0, 7) === hoy.slice(0, 7)));
      const reto = tabla('travesia_reto_equipo').find((r) => r.semana === lunes);
      let fiesta = tabla('travesia_fiesta').find((x) => x.mes === mes);
      if (!fiesta && delMes.miembros > 0 && delMes.metros >= Math.max(50000, delMes.miembros * 15000)) { fiesta = { mes, dia: hoy }; tabla('travesia_fiesta').push(fiesta); }
      return { semana, reto: reto ? { metros: reto.metros, texto: reto.texto, hecho: semana } : null, fiesta: fiesta ? { mes: fiesta.mes, dia: fiesta.dia } : null };
    }
    if (nombre === 'travesia_aullidos_recibidos') {
      if (!uid || !veComunidad() || !dentro(uid)) return [];   // (y solo mientras quien los recibe sigue dentro)
      return tabla('travesia_aullidos').filter((a) => a.para === uid && a.dia >= sumar(hoy, -7) && dentro(a.de))
        .sort((x, y) => String(y.creado_en).localeCompare(String(x.creado_en))).map((a) => ({ nombre: dentro(a.de).nombre, dia: a.dia }));
    }
    // (065) Apuntes con los demás: los puntos de la semana, la liga, los duelos y lo del equipo (solo cuentas)
    if (nombre === 'apuntes_semana_sumar') {
      if (!yo || coach) throw Object.assign(new Error('Solo un atleta'), { code: '42501' });
      if (yo.estado === 'baja') return false;
      const l = lunesHoy();
      db.apuntes_semanas = tabla('apuntes_semanas').filter((r) => r.semana >= sumar(l, -84));
      if (![l, sumar(l, -7)].includes(args.p_semana)) throw Object.assign(new Error('Esa semana no vale'), { code: '22023' });
      const pts = Math.round(Number(args.p_puntos)), aps = Math.round(Number(args.p_apuntes));
      if (!(pts >= 0 && pts <= 20000 && aps >= 0 && aps <= 2000)) throw Object.assign(new Error('Esas cifras no valen'), { code: '22023' });
      const x = tabla('apuntes_semanas').find((r) => r.atleta_id === yo.id && r.semana === args.p_semana);
      if (x) { x.puntos = Math.max(x.puntos, pts); x.apuntes = Math.max(x.apuntes, aps); x.actualizada_en = new Date().toISOString(); }
      else tabla('apuntes_semanas').push({ atleta_id: yo.id, semana: args.p_semana, puntos: pts, apuntes: aps, actualizada_en: new Date().toISOString() });
      return true;
    }
    if (nombre === 'apuntes_liga') {
      if (!uid || !veComunidad()) return null;
      const l = lunesHoy(), miembros = dentroTodos();
      const de = (t) => miembros.find((m) => m.atleta_id === t.atleta_id);
      const semana = tabla('apuntes_semanas').filter((t) => t.semana === l && t.puntos > 0 && de(t));
      const filas = semana.filter((t) => !de(t).sin_ranking || de(t).perfil_id === uid).map((t) => ({ nombre: de(t).nombre, puntos: t.puntos, apuntes: t.apuntes, yo: de(t).perfil_id === uid }))
        .sort((x, y) => y.puntos - x.puntos || x.nombre.localeCompare(y.nombre));
      const yoSin = miembros.find((m) => m.perfil_id === uid)?.sin_ranking;
      const gente = coach || yoSin ? [] : miembros.filter((m) => !m.sin_ranking && m.perfil_id !== uid).map((m) => ({ id: m.perfil_id, nombre: m.nombre })).sort((x, y) => x.nombre.localeCompare(y.nombre));
      const vis = semana.filter((t) => !de(t).sin_ranking), oc = semana.filter((t) => de(t).sin_ranking);
      const cuenta = oc.length >= 3 ? semana : vis;
      return { semana: l, filas, gente, equipo: { puntos: cuenta.reduce((n, t) => n + t.puntos, 0), miembros: cuenta.length } };
    }
    if (nombre === 'apuntes_duelo_retar') {
      const yoM = dentroTodos().find((m) => m.perfil_id === uid), el = dentroTodos().find((m) => m.perfil_id === args.p_para);
      if (!yoM) throw Object.assign(new Error('Para retar tienes que estar en la comunidad (y abierta)'), { code: '42501' });
      if (!args.p_para || args.p_para === uid) throw Object.assign(new Error('Contra ti ya juegas cada día'), { code: '22023' });
      if (!el) throw Object.assign(new Error('Esa persona ya no está en el equipo'), { code: '42501' });
      if (yoM.sin_ranking || el.sin_ranking) throw Object.assign(new Error('Los duelos enseñan aciertos: los dos tenéis que salir en el ranking'), { code: '22023' });
      // (como la base tras su revisión: comunidad abierta, sin silenciar, y los topes solo con quien sigue dentro)
      if (!veComunidad()) throw Object.assign(new Error('Para retar tienes que estar en la comunidad (y abierta)'), { code: '42501' });
      if (tabla('comunidad_miembros').some((k) => k.perfil_id === uid && k.silenciado_hasta && k.silenciado_hasta > ahora())) throw Object.assign(new Error('Mientras estás silenciado no puedes retar'), { code: '42501' });
      const hoy = fechaMadrid(), vivo = (x) => x.caduca >= hoy && (x.aciertos_de == null || x.aciertos_para == null);
      db.apuntes_duelos = tabla('apuntes_duelos').filter((x) => x.caduca >= sumar(hoy, -30));
      const vivos = (pid) => tabla('apuntes_duelos').filter((x) => [x.de, x.para].includes(pid) && vivo(x) && dentroTodos().some((m) => m.perfil_id === (x.de === pid ? x.para : x.de))).length;
      if (vivos(uid) >= 3) throw Object.assign(new Error('Como mucho tres duelos a la vez'), { code: '54000' });
      if (vivos(args.p_para) >= 3) throw Object.assign(new Error('Esa persona ya tiene tres duelos: rétale más adelante'), { code: '54000' });
      if (tabla('apuntes_duelos').some((x) => [x.de, x.para].includes(uid) && [x.de, x.para].includes(args.p_para) && vivo(x))) throw Object.assign(new Error('Ya tenéis un duelo sin acabar'), { code: '23505' });
      const id = crypto.randomUUID();
      tabla('apuntes_duelos').push({ id, de: uid, para: args.p_para, semilla: Math.round(Number(args.p_semilla)) || 1, aciertos_de: null, aciertos_para: null, creado_en: new Date().toISOString(), caduca: sumar(hoy, 7) });
      return id;
    }
    if (nombre === 'apuntes_duelo_contestar') {
      const x = tabla('apuntes_duelos').find((d) => d.id === args.p_id && [d.de, d.para].includes(uid));
      const n = Number(args.p_aciertos);
      if (!Number.isInteger(n) || n < 0 || n > 5) throw Object.assign(new Error('De 0 a 5'), { code: '22023' });
      if (!x) throw Object.assign(new Error('Ese duelo no es tuyo'), { code: '42501' });
      if (x.caduca < fechaMadrid()) throw Object.assign(new Error('Ese duelo ya ha caducado'), { code: '22023' });
      const campo = x.de === uid ? 'aciertos_de' : 'aciertos_para';
      if (x[campo] != null) throw Object.assign(new Error('Ya lo has contestado'), { code: '23505' });
      x[campo] = n;
      return true;
    }
    if (nombre === 'apuntes_duelos_mios') {
      if (!uid || !soyMiembro()) return [];
      const hoy = fechaMadrid(), miembros = dentroTodos();
      return tabla('apuntes_duelos').filter((d) => [d.de, d.para].includes(uid) && d.caduca >= sumar(hoy, -7)).sort((a, b) => b.creado_en.localeCompare(a.creado_en)).slice(0, 20).map((d) => {
        const soy = d.de === uid, rival = miembros.find((m) => m.perfil_id === (soy ? d.para : d.de));
        const mios = soy ? d.aciertos_de : d.aciertos_para, suyos = soy ? d.aciertos_para : d.aciertos_de;
        return { id: d.id, soy_retador: soy, rival_nombre: rival?.nombre || 'Alguien del equipo', semilla: d.semilla, mios, suyos: mios != null && rival && !rival.sin_ranking ? suyos : null,
          rival_contesto: suyos != null, caduca: d.caduca, acabado: (d.aciertos_de != null && d.aciertos_para != null) || d.caduca < hoy, creado_en: d.creado_en };
      });
    }
    if (nombre === 'apuntes_dominio_equipo') {
      if (!coach) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
      const por = new Map();
      const activos = new Set(tabla('atletas').filter((a) => a.estado !== 'baja').map((a) => a.id));
      for (const v of tabla('apuntes_vistos')) { if (!activos.has(v.atleta_id)) continue; const x = por.get(v.apunte) || { n: 0, suma: 0, dom: 0 }; x.n += 1; x.suma += v.caja || 0; if ((v.caja || 0) >= 3) x.dom += 1; por.set(v.apunte, x); }
      return [...por].map(([apunte, x]) => ({ apunte, atletas: x.n, caja_media: Math.round((x.suma / x.n) * 100) / 100, dominan: x.dom })).sort((a, b) => b.atletas - a.atletas || a.apunte.localeCompare(b.apunte));
    }
    if (nombre === 'apuntes_participacion') {
      if (!coach) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
      const l = lunesHoy(), activos = new Set(tabla('atletas').filter((a) => a.estado !== 'baja').map((a) => a.id));
      return [35, 28, 21, 14, 7, 0].map((n) => {
        const sem = sumar(l, -n), filas = tabla('apuntes_semanas').filter((s) => s.semana === sem && activos.has(s.atleta_id));
        return { semana: sem, atletas: filas.filter((s) => s.puntos > 0 || s.apuntes > 0).length, puntos: filas.reduce((a, s) => a + s.puntos, 0), activos: tabla('atletas').filter((a) => a.estado === 'activo').length };
      });
    }
    // (061) «Lo que más se falla»: solo cuentas, de dos atletas en adelante, y solo para el coach
    if (nombre === 'apuntes_fallados') {
      if (!esCoach()) return [];
      const quien = new Map();
      for (const v of tabla('apuntes_vistos')) if (v.sabia === false) { if (!quien.has(v.apunte)) quien.set(v.apunte, new Set()); quien.get(v.apunte).add(v.atleta_id); }
      return [...quien.entries()].filter(([, s]) => s.size >= 2).map(([apunte, s]) => ({ apunte, atletas: s.size }))
        .sort((x, y) => y.atletas - x.atletas || x.apunte.localeCompare(y.apunte)).slice(0, Math.min(1000, Math.max(1, Number(args.p_limite) || 300)));
    }
    if (nombre === 'comunidad_companero_semana') {
      if (!uid || !veComunidad()) return null;
      const pasada = sumar(lunesHoy(), -7);
      return {
        semana: pasada,
        elegidos: mejoresDe(pasada).map(({ pid, n }) => ({ ...conFoto(dentro(pid)), votos: n })).sort((a, b) => a.nombre.localeCompare(b.nombre)),
        mi_voto: tabla('comunidad_votos_semana').find((v) => v.de === uid && v.semana === lunesHoy())?.para || null,
        votos: tabla('comunidad_votos_semana').filter((v) => v.semana === lunesHoy()).length,
        mis_veces: vecesElegido(uid),
      };
    }
    if (nombre === 'comunidad_huella') {
      if (!uid || !veComunidad()) return null;
      const pid = args.p_perfil || uid;
      const m = dentro(pid);
      if (!m) return null;
      const cuenta = (t, f) => tabla(t).filter(f).length;
      const sesionesSemana = (atletaId, semana) => (atletaId ? hechasEntre(atletaId, semana, sumar(semana, 6)) : 0);
      return {
        desde: m.creado_en,
        animos_dados: cuenta('comunidad_animos', (a) => a.de === pid), animos_recibidos: cuenta('comunidad_animos', (a) => a.para === pid),
        bienvenidas: cuenta('comunidad_bienvenidas', (b) => b.de === pid), comentarios: cuenta('comunidad_comentarios', (c) => c.autor_id === pid && !c.oculto),
        reacciones: cuenta('comunidad_reacciones', (r) => r.autor_id === pid),
        quedadas: cuenta('comunidad_evento_asistentes', (a) => a.perfil_id === pid && a.va && (() => { const e = buscar('comunidad_eventos', a.evento_id); return e && !e.cancelado_en && Date.parse(e.empieza_en) < Date.now(); })()),
        ahijados: cuenta('comunidad_padrinos', (x) => x.padrino === pid), elegido: vecesElegido(pid), semanas_animando: semanasAnimando(pid),
        duelos_ganados: cuenta('comunidad_duelos', (d) => [d.de, d.para].includes(pid) && d.estado === 'aceptado' && sumar(d.semana, 6) < hoy
          && sesionesSemana(d.de === pid ? d.de_atleta : d.para_atleta, d.semana) > sesionesSemana(d.de === pid ? d.para_atleta : d.de_atleta, d.semana)),
      };
    }
    if (nombre === 'comunidad_sin_entrenar') {
      if (!uid || !veComunidad()) return [];
      return dentroTodos().filter((m) => m.ver_ausencia && m.perfil_id !== uid && buscar('atletas', m.atleta_id)?.entrenamiento !== false).map((m) => {
        const ultima = sesionesValidas(m.atleta_id).map((x) => x.fecha_realizada).sort().pop() || fechaMadrid(new Date(m.creado_en));
        return { ...conFoto(m), dias: Math.round((Date.parse(hoy) - Date.parse(ultima)) / 864e5) };
      }).filter((x) => x.dias >= 5).sort((a, b) => b.dias - a.dias || a.nombre.localeCompare(b.nombre)).slice(0, 10);
    }
    return undefined;
  }
  // Como la migración 113: bloquear, editar, fijar en el perfil, seguir, pausar, los avisos a tu medida, las normas del equipo, quién ha
  // visto los avisos del coach, la participación y lo nuevo para «Descargar mis datos». undefined: no es de la 113
  function rpc113(nombre, args, uid, coach) {
    const miMiembro = () => tabla('comunidad_miembros').find((m) => m.perfil_id === uid);
    const nombreMiembro = (pid) => tabla('comunidad_miembros').filter((m) => m.perfil_id === pid).sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)))[0]?.nombre || null;
    const quitarPendientes = () => { db.notificaciones = tabla('notificaciones').filter((n) => !(n.usuario_id === uid && n.tipo === 'comunidad' && n.estado === 'pendiente')); };
    switch (nombre) {
      case 'comunidad_113': return true;
      case 'comunidad_bloquear': {
        const p = args.p_perfil;
        if (!uid || !soyMiembro()) throw new Error('Para bloquear a alguien tienes que estar en la comunidad');
        if (!p || p === uid) throw new Error('A ti no te puedes bloquear');
        if (perfilDe(p)?.rol === 'coach') throw new Error('Al coach no se le puede bloquear');
        if (!tabla('comunidad_miembros').some((m) => m.perfil_id === p)) throw new Error('Esa persona no está en el equipo');
        if (tabla('comunidad_bloqueos').filter((k) => k.quien === uid).length >= 200) throw new Error('Has llegado al límite de personas bloqueadas');
        if (!tabla('comunidad_bloqueos').some((k) => k.quien === uid && k.a_quien === p)) tabla('comunidad_bloqueos').push({ quien: uid, a_quien: p, creado_en: ahora() });
        const par = (x, a = 'de', b = 'para') => (x[a] === uid && x[b] === p) || (x[a] === p && x[b] === uid);
        db.comunidad_companeros = tabla('comunidad_companeros').filter((x) => !par(x));
        const hoy113 = fechaMadrid();
        db.comunidad_duelos = tabla('comunidad_duelos').filter((x) => !(par(x) && sumar(x.semana, 6) >= hoy113));
        for (const x of tabla('comunidad_padrinos')) if (par(x, 'nuevo', 'padrino') && x.hasta >= hoy113 && !x.terminado_en) x.terminado_en = ahora();
        return null;
      }
      case 'comunidad_desbloquear':
        if (!uid) throw new Error('Necesitas iniciar sesión');
        db.comunidad_bloqueos = tabla('comunidad_bloqueos').filter((k) => !(k.quien === uid && k.a_quien === args.p_perfil));
        return null;
      case 'comunidad_mis_bloqueos':
        return tabla('comunidad_bloqueos').filter((k) => k.quien === uid).sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)))
          .map((k) => ({ perfil_id: k.a_quien, nombre: nombreMiembro(k.a_quien) || 'Alguien que ya no está en el equipo', foto: perfilDe(k.a_quien)?.foto || null, desde: k.creado_en }));
      case 'comunidad_editar_post': {
        if (!uid || !veComunidad()) throw new Error('Para editar tienes que estar en la comunidad');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || x.autor_id !== uid) throw new Error('Solo puedes editar lo tuyo');
        if (x.oculta) throw new Error('Esa publicación ya no está');
        if (!['post', 'aviso', 'entreno', 'logro', 'momento'].includes(x.tipo)) throw new Error('Esto no se puede editar');
        if (x.publicar_en && Date.parse(x.publicar_en) > Date.now()) throw new Error('Lo programado se cambia en «Programados»');
        if (Math.max(Date.parse(x.creado_en), Date.parse(x.publicar_en || x.creado_en)) < Date.now() - 15 * 60000) throw new Error('Se puede editar durante los 15 minutos después de publicar');
        let t = String(args.p_texto ?? '').trim() || null;
        const conFotos = !!x.foto_ruta || (Array.isArray(x.fotos) && x.fotos.length > 0);
        if (!t && (x.tipo === 'aviso' || (x.tipo === 'post' && !conFotos && !x.audio_ruta))) throw new Error('Escribe algo');
        if (!t && x.audio_ruta) t = 'Pregunta en una nota de voz';
        if (t && t.length > 2000) throw new Error('Hasta 2.000 letras');
        const alt = String(args.p_alt ?? '').replace(/\s+/g, ' ').trim() || null;
        if (alt && alt.length > 300) throw new Error('La frase de la foto, hasta 300 letras');
        const retener = !coach && moderarEntrada(uid, false, t);
        Object.assign(x, { texto: t, menciones: limpiarMenciones(args.p_menciones, uid), foto_alt: conFotos ? alt : null, editado_en: ahora(), retenida: !!x.retenida || retener });
        return x.editado_en;
      }
      case 'comunidad_fijar_en_perfil': {
        if (!uid || !soyMiembro()) throw new Error('Para fijar tienes que estar en la comunidad');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || x.autor_id !== uid || x.oculta) throw new Error('Solo puedes fijar lo tuyo');
        if (!['post', 'entreno', 'logro', 'aniversario'].includes(x.tipo)) throw new Error('Esto no se puede fijar en tu perfil');
        if (args.p_fijar && !x.fijada_perfil_en && tabla('comunidad_posts').filter((k) => k.autor_id === uid && k.fijada_perfil_en).length >= 3) throw new Error('Ya tienes 3 fijadas en tu perfil: quita una antes');
        x.fijada_perfil_en = args.p_fijar ? (x.fijada_perfil_en || ahora()) : null;
        return !!args.p_fijar;
      }
      case 'comunidad_seguir': {
        if (!uid || !veComunidad()) throw new Error('Para seguir una publicación tienes que estar en la comunidad');
        const quitar = () => { db.comunidad_seguimientos = tabla('comunidad_seguimientos').filter((k) => !(k.perfil_id === uid && k.post_id === args.p_post)); };
        if (args.p_sigue == null) { quitar(); return null; }
        if (!postVisible(args.p_post)) throw new Error('Esa publicación ya no está');
        quitar();
        tabla('comunidad_seguimientos').push({ perfil_id: uid, post_id: args.p_post, sigue: !!args.p_sigue, creado_en: ahora() });
        return !!args.p_sigue;
      }
      case 'comunidad_pausar': {
        if (!uid || !soyMiembro()) throw new Error('Para pausar la comunidad tienes que estar dentro');
        const d = args.p_dias;
        if (d != null && !(d >= 1 && d <= 90)) throw new Error('La pausa, de 1 a 90 días');
        const m = miMiembro();
        m.pausa_hasta = d == null ? null : new Date(Date.now() + d * 864e5).toISOString();
        if (m.pausa_hasta) quitarPendientes();
        return m.pausa_hasta;
      }
      case 'comunidad_avisos_modo': {
        if (!uid || !soyMiembro()) throw new Error('Para cambiar tus avisos tienes que estar en la comunidad');
        if (!['todo', 'menciones', 'resumen', 'nada'].includes(args.p_modo)) throw new Error('Esa opción no existe'); // (114: y el resumen diario)
        miMiembro().avisos = args.p_modo;
        if (args.p_modo === 'nada') quitarPendientes();
        return args.p_modo;
      }
      case 'comunidad_normas_equipo_guardar': {
        if (!coach) throw new Error('Las normas del equipo las escribe el coach');
        const v = String(args.p_texto ?? '').trim() || null;
        if (v && v.length > 3000) throw new Error('Las normas, hasta 3.000 letras');
        let a = tabla('comunidad_ajustes').find((x) => x.id === true);
        if (!a) { a = { id: true, activa: false, actualizado_en: ahora() }; tabla('comunidad_ajustes').push(a); }
        a.normas_equipo_en = v == null ? null : v !== a.normas_equipo ? ahora() : a.normas_equipo_en;
        a.normas_equipo = v;
        return a.normas_equipo_en;
      }
      case 'comunidad_normas_equipo_aceptar': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const t = ahora();
        for (const m of tabla('comunidad_miembros')) if (m.perfil_id === uid) m.normas_equipo_leidas_en = t;
        return t;
      }
      case 'comunidad_visto': {
        if (!uid || !soyMiembro()) return 0;
        const m = miMiembro();
        if (!m.ultima_visita || Date.parse(m.ultima_visita) < Date.now() - 10 * 60000) m.ultima_visita = ahora();
        let n = 0;
        for (const id of (args.p_posts || []).slice(0, 50)) {
          const x = buscar('comunidad_posts', id);
          if (!x || !['aviso', 'encuesta'].includes(x.tipo) || x.atleta_id || x.autor_id === uid || !postVisible(id)) continue;
          if (tabla('comunidad_lecturas').some((l) => l.post_id === id && l.perfil_id === uid)) continue;
          tabla('comunidad_lecturas').push({ post_id: id, perfil_id: uid, visto_en: ahora() });
          n++;
        }
        return n;
      }
      case 'comunidad_vistos': {
        if (!coach) throw new Error('Solo el coach');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || x.atleta_id || !['aviso', 'encuesta'].includes(x.tipo)) return null;
        const dentro = dentroTodos();
        // (solo los números: decisión de Pelayo, 30/11/2026)
        return { vistos: tabla('comunidad_lecturas').filter((l) => l.post_id === x.id && dentro.some((d) => d.perfil_id === l.perfil_id)).length, de: dentro.length };
      }
      case 'comunidad_participacion': {
        if (!coach) throw new Error('Solo el coach');
        const desde = Date.now() - 28 * 864e5;
        const reciente = (x) => Date.parse(x.creado_en) > desde;
        // (solo los números, sin nombres: decisión de Pelayo, 30/11/2026)
        const r = { miembros: 0, publican: 0, miran: 0, ausentes: 0, publicaciones: 0, comentarios: 0, reacciones: 0 };
        for (const m of dentroTodos()) {
          const pub = tabla('comunidad_posts').filter((x) => x.autor_id === m.perfil_id && ['post', 'entreno', 'logro', 'encuesta', 'momento'].includes(x.tipo) && reciente(x)).length;
          const com = tabla('comunidad_comentarios').filter((x) => x.autor_id === m.perfil_id && reciente(x)).length;
          const rea = tabla('comunidad_reacciones').filter((x) => x.autor_id === m.perfil_id && reciente(x)).length;
          const visita = m.ultima_visita || m.entrado_en || m.creado_en;
          r.miembros++; r.publicaciones += pub; r.comentarios += com; r.reacciones += rea;
          if (pub + com > 0) r.publican++; else if (Date.parse(visita) < Date.now() - 14 * 864e5) r.ausentes++; else r.miran++;
        }
        return r;
      }
      case 'comunidad_mis_datos_113':
        if (!uid) return null;
        return {
          bloqueos: tabla('comunidad_bloqueos').filter((k) => k.quien === uid).map((k) => ({ a: nombreMiembro(k.a_quien) || 'Alguien del equipo', desde: k.creado_en })),
          seguimientos: tabla('comunidad_seguimientos').filter((k) => k.perfil_id === uid).map((k) => ({ post_id: k.post_id, sigue: k.sigue, desde: k.creado_en })),
          avisos_del_coach_vistos: tabla('comunidad_lecturas').filter((l) => l.perfil_id === uid).map((l) => ({ post_id: l.post_id, visto_en: l.visto_en })),
        };
      default: return undefined;
    }
  }
  // Como la migración 114: lo que cada uno oculta, silenciar, editar un comentario, sus reacciones, el fijado, las cuentas de las
  // encuestas anónimas, la lista de espera, los retos propuestos, «A mí también», destacar, compartir una receta y lo nuevo para
  // «Descargar mis datos». (Los avisos, el resumen diario y los enlaces a la publicación son de la base: la demo no manda avisos)
  const vanAlEvento = (id) => tabla('comunidad_evento_asistentes').filter((a) => a.evento_id === id && a.va && esMiembro(a.perfil_id)).length;
  const esperanEvento = (id) => tabla('comunidad_evento_espera').filter((w) => w.evento_id === id && esMiembro(w.perfil_id))
    .sort((a, b2) => String(a.creado_en).localeCompare(String(b2.creado_en)) || String(a.perfil_id).localeCompare(String(b2.perfil_id)));
  // Si hay plaza y alguien espera, entra el primero de la lista (como fbe_privado.comunidad_evento_promover)
  function promoverEspera(id) {
    const e = buscar('comunidad_eventos', id);
    if (!e || e.cancelado_en || Date.parse(e.empieza_en) <= Date.now()) return 0;
    let n = 0;
    for (;;) {
      if (e.plazas != null && vanAlEvento(e.id) >= e.plazas) break;
      const w = esperanEvento(e.id)[0];
      if (!w) break;
      db.comunidad_evento_espera = tabla('comunidad_evento_espera').filter((x) => x !== w);
      const a = tabla('comunidad_evento_asistentes').find((x) => x.evento_id === e.id && x.perfil_id === w.perfil_id);
      if (a) Object.assign(a, { va: true, creado_en: ahora() });
      else tabla('comunidad_evento_asistentes').push({ evento_id: e.id, perfil_id: w.perfil_id, atleta_id: w.atleta_id ?? null, va: true, creado_en: ahora() });
      n++;
    }
    return n;
  }
  function rpc114(nombre, args, uid, coach, yo) {
    const miMiembro = () => tabla('comunidad_miembros').find((m) => m.perfil_id === uid && !m.salido_en);
    const nombreMiembro = (pid) => tabla('comunidad_miembros').filter((m) => m.perfil_id === pid).sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))[0]?.nombre || null;
    const visibles = (lista) => [...new Set(lista || [])].length > 100 ? [] : [...new Set(lista || [])];
    switch (nombre) {
      case 'comunidad_114': return true;
      case 'comunidad_mis_filtros': {
        if (!uid || !soyMiembro()) throw new Error('No estás en la comunidad');
        const limpia = (l, f = (x) => x) => (l == null ? null : [...new Set(l.filter((x) => x != null).map(f).filter((x) => x !== ''))].sort());
        const temas = limpia(args.p_temas);
        const palabras = limpia(args.p_palabras, (x) => String(x).replace(/\s+/g, ' ').trim().toLowerCase());
        const tarjetas = limpia(args.p_tarjetas);
        const ok = (temas || []).length <= 5 && (palabras || []).length <= 30 && (tarjetas || []).length <= 30
          && (temas || []).every((t) => t !== 'avisos' && TEMAS.some(([k]) => k === t))
          && (palabras || []).every((w) => w.length >= 2 && w.length <= 40 && textoVisible(w))
          && (tarjetas || []).every((k) => /^[a-z][a-z_]{1,29}$/.test(k));
        if (!ok) throw new Error('Hasta 5 temas, 30 palabras (de 2 a 40 letras) y 30 tarjetas');
        const m = miMiembro();
        if (!m) throw new Error('No estás en la comunidad');
        if (temas) m.temas_ocultos = temas;
        if (palabras) m.palabras_silenciadas = palabras;
        if (tarjetas) m.tarjetas_ocultas = tarjetas;
        return { temas_ocultos: m.temas_ocultos || [], palabras_silenciadas: m.palabras_silenciadas || [], tarjetas_ocultas: m.tarjetas_ocultas || [] };
      }
      case 'comunidad_silenciar_persona': {
        const p = args.p_perfil;
        if (!uid || !soyMiembro()) throw new Error('Para silenciar tienes que estar en la comunidad');
        if (!p || p === uid) throw new Error('A ti no te puedes silenciar');
        if (perfilDe(p)?.rol === 'coach') throw new Error('Al coach no se le silencia: sus avisos son para todo el equipo');
        if (args.p_silenciar) {
          if (!dentroTodos().some((m) => m.perfil_id === p)) throw new Error('Esa persona ya no está en el equipo');
          if (tabla('comunidad_silenciados').filter((k) => k.quien === uid).length >= 200) throw new Error('Como mucho 200 personas silenciadas');
          if (!tabla('comunidad_silenciados').some((k) => k.quien === uid && k.a_quien === p)) tabla('comunidad_silenciados').push({ quien: uid, a_quien: p, creado_en: ahora() });
        } else db.comunidad_silenciados = tabla('comunidad_silenciados').filter((k) => !(k.quien === uid && k.a_quien === p));
        return !!args.p_silenciar;
      }
      case 'comunidad_editar_comentario': {
        if (!uid || !veComunidad()) throw new Error('Para editar tienes que estar en la comunidad');
        const k = buscar('comunidad_comentarios', args.p_comentario);
        if (!k || k.autor_id !== uid) throw new Error('Solo puedes editar lo tuyo');
        if (k.oculto) throw new Error('Ese comentario ya no está');
        if (k.pegatina != null || k.audio_ruta != null) throw new Error('Una pegatina o una nota de voz no se editan');
        if (Date.parse(k.creado_en) < Date.now() - 15 * 60000) throw new Error('Se puede editar durante los 15 minutos después de comentar');
        let t = String(args.p_texto ?? '').trim() || null;
        if (!t && !k.foto_ruta) throw new Error('Escribe algo');
        if (!t) t = 'Foto';
        if (t.length > 1000) throw new Error('Hasta 1.000 letras');
        const retener = !coach && moderarEntrada(uid, false, t);
        Object.assign(k, { texto: t, menciones: limpiarMenciones(args.p_menciones, uid), editado_en: ahora(), retenido: !!k.retenido || retener });
        return k.editado_en;
      }
      case 'comunidad_reaccionar_comentario': {
        if (args.p_tipo === undefined) return undefined; // la de siempre (💪, como la 041)
        if (!uid || !veComunidad()) throw new Error('Para reaccionar tienes que estar en la comunidad');
        if (!['fuerza', 'fuego', 'aplauso', 'corazon'].includes(args.p_tipo)) throw new Error('Esa reacción no existe');
        if (!comentarioEquipoVisible(args.p_comentario)) throw new Error('Ese comentario ya no está');
        const ya = tabla('comunidad_comentario_reacciones').find((x) => x.comentario_id === args.p_comentario && x.autor_id === uid);
        if (ya && (ya.tipo || 'fuerza') === args.p_tipo) { db.comunidad_comentario_reacciones = tabla('comunidad_comentario_reacciones').filter((x) => x !== ya); return null; }
        if (ya) Object.assign(ya, { tipo: args.p_tipo, creado_en: ahora() });
        else tabla('comunidad_comentario_reacciones').push({ comentario_id: args.p_comentario, autor_id: uid, atleta_id: coach ? null : yo?.id || null, tipo: args.p_tipo, creado_en: ahora() });
        return args.p_tipo;
      }
      case 'comunidad_fijar_comentario': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || !postVisible(x.id)) throw new Error('Esa publicación ya no está');
        if (!(coach || (x.autor_id === uid && soyMiembro()))) throw new Error('El comentario fijado lo elige quien ha publicado (o el coach)');
        const c = args.p_comentario ? buscar('comunidad_comentarios', args.p_comentario) : null;
        if (args.p_comentario && (!c || c.post_id !== x.id || c.oculto || c.retenido || !comentarioEquipoVisible(c.id))) throw new Error('Ese comentario ya no está');
        x.comentario_fijado = args.p_comentario || null;
        return x.comentario_fijado;
      }
      case 'comunidad_encuesta_cuentas': {
        if (!uid || !veComunidad()) return [];
        const out = [];
        for (const id of visibles(args.p_posts)) {
          const x = buscar('comunidad_posts', id);
          if (!x || x.tipo !== 'encuesta' || !postVisible(id)) continue;
          const vs = tabla('comunidad_votos').filter((v) => v.post_id === id && autorVisible(v.autor_id));
          const personas = new Set(vs.map((v) => v.autor_id)).size;
          const por = {};
          for (const v of vs) por[v.opcion] = (por[v.opcion] || 0) + 1;
          for (const [op, n] of Object.entries(por)) out.push({ post_id: id, opcion: Number(op), votos: n, personas });
        }
        return out;
      }
      case 'comunidad_evento_esperar': {
        if (!uid || !soyMiembro()) throw new Error('Para apuntarte tienes que estar en la comunidad');
        const e = buscar('comunidad_eventos', args.p_evento);
        if (!e) throw new Error('Ese evento ya no está');
        if (!args.p_esperar) { db.comunidad_evento_espera = tabla('comunidad_evento_espera').filter((w) => !(w.evento_id === e.id && w.perfil_id === uid)); return null; }
        if (e.cancelado_en) throw new Error('Ese evento está cancelado');
        if (Date.parse(e.empieza_en) <= Date.now()) throw new Error('Ese evento ya ha empezado');
        if (tabla('comunidad_evento_asistentes').some((a) => a.evento_id === e.id && a.perfil_id === uid && a.va)) throw new Error('Ya vas');
        if (e.plazas == null || vanAlEvento(e.id) < e.plazas) throw new Error('Aún quedan plazas: apúntate sin esperar');
        if (tabla('comunidad_evento_espera').filter((w) => w.evento_id === e.id).length >= 100) throw new Error('La lista de espera está llena');
        if (!tabla('comunidad_evento_espera').some((w) => w.evento_id === e.id && w.perfil_id === uid)) tabla('comunidad_evento_espera').push({ evento_id: e.id, perfil_id: uid, atleta_id: yo?.id || null, creado_en: ahora() });
        return esperanEvento(e.id).findIndex((w) => w.perfil_id === uid) + 1;
      }
      case 'comunidad_reto_proponer': {
        if (!uid || !soyMiembro()) throw new Error('Para proponer un reto tienes que estar en la comunidad');
        const titulo = String(args.p_titulo ?? '').replace(/\s+/g, ' ').trim() || null;
        const desc = String(args.p_descripcion ?? '').trim() || null;
        if (!titulo) throw new Error('Ponle un título al reto');
        if (titulo.length > 80) throw new Error('El título, hasta 80 letras');
        if (desc && desc.length > 500) throw new Error('La explicación, hasta 500 letras');
        const o = Number(args.p_objetivo ?? 8), d = Number(args.p_dias ?? 14);
        if (!Number.isInteger(o) || o < 1 || o > 100) throw new Error('El objetivo, de 1 a 100 sesiones');
        if (!Number.isInteger(d) || d < 3 || d > 90) throw new Error('De 3 a 90 días');
        const mias = tabla('comunidad_retos_propuestas').filter((r) => r.perfil_id === uid);
        if (mias.some((r) => r.estado === 'pendiente')) throw new Error('Ya tienes una propuesta esperando a tu coach');
        if (mias.filter((r) => Date.parse(r.creado_en) > Date.now() - 30 * 864e5).length >= 3) throw new Error('Como mucho tres propuestas al mes');
        if (moderarEntrada(uid, false, [titulo, desc].filter(Boolean).join(' '))) throw new Error('Revisa las palabras de tu propuesta');
        if (!textoVisible(titulo) || (desc && !textoVisible(desc))) throw new Error('violates check constraint "comunidad_retos_propuestas_validas"');
        const r = { id: uuid(), perfil_id: uid, atleta_id: yo?.id || null, titulo, descripcion: desc, objetivo: o, dias: d, estado: 'pendiente', reto_id: null, creado_en: ahora(), resuelta_en: null };
        tabla('comunidad_retos_propuestas').push(r);
        return r.id;
      }
      case 'comunidad_reto_propuesta_retirar':
        db.comunidad_retos_propuestas = tabla('comunidad_retos_propuestas').filter((r) => !(r.id === args.p_id && r.perfil_id === uid && r.estado === 'pendiente'));
        return null;
      case 'comunidad_reto_propuesta_resolver': {
        if (!coach) throw new Error('Las propuestas las resuelve el coach');
        const x = buscar('comunidad_retos_propuestas', args.p_id);
        if (!x) throw new Error('Esa propuesta ya no está');
        if (x.estado !== 'pendiente') return x.estado;
        if (args.p_reto && !buscar('comunidad_retos', args.p_reto)) throw new Error('Ese reto no existe');
        Object.assign(x, { estado: args.p_reto ? 'aprobada' : 'descartada', reto_id: args.p_reto || null, resuelta_en: ahora() });
        return x.estado;
      }
      case 'comunidad_amitambien': {
        if (!uid || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || !postVisible(x.id) || x.tema !== 'pregunta') throw new Error('Esa pregunta ya no está');
        if (x.autor_id === uid) throw new Error('Es tu pregunta');
        if (args.p_si) { if (!tabla('comunidad_amitambien').some((a) => a.post_id === x.id && a.perfil_id === uid)) tabla('comunidad_amitambien').push({ post_id: x.id, perfil_id: uid, atleta_id: yo?.id || null, creado_en: ahora() }); }
        else db.comunidad_amitambien = tabla('comunidad_amitambien').filter((a) => !(a.post_id === x.id && a.perfil_id === uid));
        return tabla('comunidad_amitambien').filter((a) => a.post_id === x.id && autorVisible(a.perfil_id)).length;
      }
      case 'comunidad_amitambien_cuentas': {
        if (!uid || !veComunidad()) return [];
        return visibles(args.p_posts).filter((id) => postVisible(id)).map((id) => {
          const as = tabla('comunidad_amitambien').filter((a) => a.post_id === id && autorVisible(a.perfil_id));
          return as.length ? { post_id: id, n: as.length, mio: as.some((a) => a.perfil_id === uid) } : null;
        }).filter(Boolean);
      }
      case 'comunidad_destacar_post': {
        if (!coach) throw new Error('Destacar es cosa del coach');
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || x.oculta) throw new Error('Esa publicación ya no está');
        const hasta = args.p_destacar ? new Date(Date.now() + 864e5).toISOString() : null;
        if (hasta) {
          if (!x.atleta_id || !['post', 'entreno', 'logro', 'receta'].includes(x.tipo)) throw new Error('Se destaca la publicación de un atleta');
          if (x.retenida) throw new Error('Primero apruébala');
          for (const k of tabla('comunidad_posts')) if (k.destacada_hasta != null && k.id !== x.id) k.destacada_hasta = null;
        }
        x.destacada_hasta = hasta;
        return hasta;
      }
      case 'comunidad_compartir_receta': {
        if (!uid || !soyMiembro()) throw new Error('Para compartir tienes que estar en la comunidad');
        const r = tabla('recetas').find((k) => k.id === args.p_receta && k.para_todos);
        if (!r) throw new Error('Esa receta no está en el recetario del equipo');
        const texto = String(args.p_texto ?? '').trim() || null;
        if (texto && texto.length > 2000) throw new Error('Hasta 2.000 letras');
        const resumen = Object.fromEntries(Object.entries({ nombre: r.nombre, kcal: r.kcal, proteina_g: r.proteina_g, carbos_g: r.carbos_g, grasa_g: r.grasa_g, minutos: r.minutos, raciones: r.raciones }).filter(([, v]) => v != null));
        // (como al publicar: el tema que pone la base, «Charla», y el cupo de publicaciones)
        const post = { ...DEFECTOS.comunidad_posts(), id: uuid(), tipo: 'receta', tema: 'charla', autor_id: uid, atleta_id: yo?.id || null, texto, receta_id: r.id, resumen, retenida: !!texto && moderarEntrada(uid, true, texto) };
        comprobarChecks('comunidad_posts', post);
        gastarCupo('post');
        tabla('comunidad_posts').push(post);
        return post.id;
      }
      case 'comunidad_mis_datos_114': {
        if (!uid) return null;
        const m = tabla('comunidad_miembros').filter((k) => k.perfil_id === uid).sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))[0];
        const orden = (l) => l.sort((a, b2) => String(a.creado_en).localeCompare(String(b2.creado_en)));
        return {
          lo_que_ocultas: m ? { temas: m.temas_ocultos || [], palabras: m.palabras_silenciadas || [], tarjetas: m.tarjetas_ocultas || [] } : null,
          silenciados: orden(tabla('comunidad_silenciados').filter((k) => k.quien === uid)).map((k) => ({ a: nombreMiembro(k.a_quien) || 'Alguien del equipo', desde: k.creado_en })),
          a_mi_tambien: orden(tabla('comunidad_amitambien').filter((a) => a.perfil_id === uid)).map((a) => ({ post_id: a.post_id, desde: a.creado_en })),
          listas_de_espera: orden(tabla('comunidad_evento_espera').filter((w) => w.perfil_id === uid)).map((w) => ({ evento_id: w.evento_id, desde: w.creado_en })),
          retos_propuestos: orden(tabla('comunidad_retos_propuestas').filter((r) => r.perfil_id === uid)).map((r) => ({ titulo: r.titulo, descripcion: r.descripcion, objetivo: r.objetivo, dias: r.dias, estado: r.estado, creado_en: r.creado_en })),
        };
      }
      default: return undefined;
    }
  }
  // Como la migración 141 (la comunidad, tanda del 19/12): los retos entre amigos, las temporadas del ranking, la llama del equipo,
  // «Mis personas», el gimnasio y el estado, las competiciones y «Me ha servido». (Los avisos son de la base: la demo no los manda)
  const ESTADOS_141 = ['viaje', 'guardias', 'examenes', 'trabajo', 'familia', 'vacaciones', 'a_tope'];
  const DEPORTES_141 = ['powerlifting', 'halterofilia', 'carrera', 'trail', 'triatlon', 'ciclismo', 'natacion', 'crossfit', 'hyrox', 'otro'];
  function rpc141(nombre, args, uid, coach, yo) {
    const hoy = fechaMadrid();
    const dentroDe = (pid) => dentroTodos().find((m) => m.perfil_id === pid);
    const miembro = () => { if (!uid || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const ve = () => !!uid && (coach || soyMiembro());
    const semanasCompletas = (atletaId, desde, hasta) => semanasDe(atletaId).filter((x) => x.lunes >= desde && x.lunes <= hasta && x.previstas > 0 && x.hechas >= x.previstas).length;
    const valorReto = (r, atletaId) => (r.medida === 'semanas' ? semanasCompletas(atletaId, r.desde, r.hasta) : hechasEntre(atletaId, r.desde, r.hasta < hoy ? r.hasta : hoy));
    const trimestre = (dia) => { const m = Number(dia.slice(5, 7)); const ini = Math.floor((m - 1) / 3) * 3 + 1; const a = Number(dia.slice(0, 4));
      const desde = `${a}-${String(ini).padStart(2, '0')}-01`; const sig = ini + 3 > 12 ? `${a + 1}-01-01` : `${a}-${String(ini + 3).padStart(2, '0')}-01`; return { desde, hasta: sumar(sig, -1) }; };
    const filasTemporada = (desde, hasta) => dentroTodos().map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, sin_ranking: !!m.sin_ranking,
      semanas: semanasCompletas(m.atleta_id, desde, hasta), sesiones: hechasEntre(m.atleta_id, desde, hasta) }));
    const ordenTemporada = (a, b2) => b2.semanas - a.semanas || b2.sesiones - a.sesiones || String(a.nombre).localeCompare(String(b2.nombre));
    switch (nombre) {
      case 'comunidad_141': return true;
      // ---- Retos entre amigos
      case 'comunidad_reto_amigos_crear': {
        miembro();
        if (!yo) throw new Error('Para esto tienes que estar en la comunidad');
        const titulo = String(args.p_titulo || '').trim();
        const tipo = args.p_tipo ?? 'meta', medida = args.p_medida ?? 'sesiones';
        const desde = args.p_desde || hoy, hasta = args.p_hasta || sumar(hoy, 27);
        if (titulo.length < 3 || titulo.length > 60) throw new Error('El título, entre 3 y 60 letras');
        if (!['meta', 'ranking'].includes(tipo) || !['sesiones', 'semanas'].includes(medida)) throw new Error('Ese tipo de reto no existe');
        if (hasta < hoy || hasta < desde || diasEntreIso(desde, hasta) > 92 || desde < sumar(hoy, -31)) throw new Error('Las fechas: como mucho tres meses, que no haya terminado y que no empezara hace más de un mes');
        if (tipo === 'meta' && !(Number.isInteger(args.p_objetivo) && args.p_objetivo >= 1 && args.p_objetivo <= 2000)) throw new Error('El objetivo, entre 1 y 2000');
        if (tabla('comunidad_retos_amigos').filter((r) => r.creado_por === uid && r.hasta >= hoy).length >= 3) throw new Error('Ya tienes tres retos entre amigos en marcha');
        const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let codigo;
        do { codigo = Array.from({ length: 6 }, () => letras[Math.floor(Math.random() * letras.length)]).join(''); } while (tabla('comunidad_retos_amigos').some((r) => r.codigo === codigo));
        const r = { id: uuid(), creado_por: uid, titulo, tipo, medida, objetivo: tipo === 'meta' ? args.p_objetivo : null, desde, hasta, codigo, creado_en: ahora() };
        tabla('comunidad_retos_amigos').push(r);
        tabla('comunidad_retos_amigos_miembros').push({ reto_id: r.id, perfil_id: uid, atleta_id: yo.id, unido_en: ahora() });
        return { id: r.id, codigo };
      }
      case 'comunidad_reto_amigos_unirme': {
        miembro();
        if (!yo) throw new Error('Para esto tienes que estar en la comunidad');
        const r = tabla('comunidad_retos_amigos').find((k) => k.codigo === String(args.p_codigo || '').trim().toUpperCase());
        if (!r || r.hasta < hoy || hayBloqueo(uid, r.creado_por)) throw new Error('Ese código no es de ningún reto en marcha');
        const ms = tabla('comunidad_retos_amigos_miembros').filter((k) => k.reto_id === r.id);
        if (ms.some((k) => k.perfil_id === uid)) return r.id;
        if (ms.length >= 10) throw new Error('Ese reto ya está completo (10 personas)');
        tabla('comunidad_retos_amigos_miembros').push({ reto_id: r.id, perfil_id: uid, atleta_id: yo.id, unido_en: ahora() });
        return r.id;
      }
      case 'comunidad_reto_amigos_salir': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        if (tabla('comunidad_retos_amigos').some((r) => r.id === args.p_reto && r.creado_por === uid)) {
          db.comunidad_retos_amigos = tabla('comunidad_retos_amigos').filter((r) => r.id !== args.p_reto);
          db.comunidad_retos_amigos_miembros = tabla('comunidad_retos_amigos_miembros').filter((k) => k.reto_id !== args.p_reto);
        } else db.comunidad_retos_amigos_miembros = tabla('comunidad_retos_amigos_miembros').filter((k) => !(k.reto_id === args.p_reto && k.perfil_id === uid));
        return null;
      }
      case 'comunidad_retos_amigos': {
        if (!uid || !soyMiembro()) return [];
        const mias = new Set(tabla('comunidad_retos_amigos_miembros').filter((k) => k.perfil_id === uid).map((k) => k.reto_id));
        return tabla('comunidad_retos_amigos').filter((r) => mias.has(r.id) && r.hasta >= sumar(hoy, -30))
          .sort((a, b2) => String(b2.hasta).localeCompare(String(a.hasta)) || String(b2.creado_en).localeCompare(String(a.creado_en)))
          .map((r) => ({ id: r.id, titulo: r.titulo, tipo: r.tipo, medida: r.medida, objetivo: r.objetivo, desde: r.desde, hasta: r.hasta, codigo: r.codigo, mio: r.creado_por === uid,
            personas: tabla('comunidad_retos_amigos_miembros').filter((k) => k.reto_id === r.id && dentroDe(k.perfil_id))
              .map((k) => { const d = dentroDe(k.perfil_id); return { perfil_id: d.perfil_id, nombre: d.nombre, yo: d.perfil_id === uid, valor: valorReto(r, d.atleta_id) }; })
              .sort((a, b2) => String(a.nombre).localeCompare(String(b2.nombre))) }));
      }
      // ---- Temporadas del ranking
      case 'comunidad_temporada': {
        if (!ve()) return null;
        const dia = args.p_dia && args.p_dia < hoy ? args.p_dia : hoy;
        const t = trimestre(dia), antes = trimestre(sumar(t.desde, -1));
        return {
          desde: t.desde, hasta: t.hasta,
          filas: filasTemporada(t.desde, t.hasta).filter((f) => !f.sin_ranking || f.perfil_id === uid).sort(ordenTemporada)
            .map((f) => ({ perfil_id: f.perfil_id, nombre: f.nombre, semanas: f.semanas, sesiones: f.sesiones, yo: f.perfil_id === uid, fuera: f.sin_ranking })),
          anterior: { desde: antes.desde, hasta: antes.hasta,
            podio: filasTemporada(antes.desde, antes.hasta).filter((f) => !f.sin_ranking && f.semanas > 0).sort(ordenTemporada).slice(0, 3)
              .map((f) => ({ perfil_id: f.perfil_id, nombre: f.nombre, semanas: f.semanas, sesiones: f.sesiones })) },
        };
      }
      // ---- La llama del equipo
      case 'comunidad_llama': {
        if (!ve()) return null;
        const pct = tabla('comunidad_ajustes').find((x) => x.id === true)?.llama_pct ?? 60;
        const lunes = lunesHoy();
        const porLunes = new Map();
        for (const m of dentroTodos().filter((x) => !x.sin_ranking)) {
          for (const w of semanasDe(m.atleta_id)) {
            if (!(w.previstas > 0)) continue;
            const c = porLunes.get(w.lunes) || { con_plan: 0, completas: 0 };
            c.con_plan++; if (w.hechas >= w.previstas) c.completas++;
            porLunes.set(w.lunes, c);
          }
        }
        let semanas = 0;
        for (const l of [...porLunes.keys()].filter((l) => l < lunes && l >= sumar(lunes, -7 * 52)).sort().reverse()) {
          const c = porLunes.get(l);
          if (c.con_plan < 2) continue;
          if (c.completas * 100 < pct * c.con_plan) break;
          semanas++;
        }
        const esta = porLunes.get(lunes) || { con_plan: 0, completas: 0 };
        return { pct, semanas, esta };
      }
      case 'comunidad_llama_ajustar': {
        if (!coach) throw new Error('Solo el coach cambia esto');
        if (!(Number.isInteger(args.p_pct) && args.p_pct >= 30 && args.p_pct <= 100)) throw new Error('El porcentaje, entre 30 y 100');
        const a = tabla('comunidad_ajustes').find((x) => x.id === true);
        if (a) Object.assign(a, { llama_pct: args.p_pct, actualizado_en: ahora() });
        return args.p_pct;
      }
      // ---- «Mis personas»
      case 'comunidad_seguir_persona': {
        miembro();
        if (!args.p_perfil || args.p_perfil === uid) throw new Error('A ti ya te sigues de cerca');
        const ya = tabla('comunidad_seguidos').find((x) => x.quien === uid && x.a_quien === args.p_perfil);
        if (!args.p_seguir) { db.comunidad_seguidos = tabla('comunidad_seguidos').filter((x) => x !== ya); return false; }
        if (!autorVisible(args.p_perfil)) throw new Error('Esa persona ya no está en el equipo');
        if (!ya && tabla('comunidad_seguidos').filter((x) => x.quien === uid).length >= 30) throw new Error('Hasta 30 personas');
        if (ya) ya.avisar = !!args.p_avisar; else tabla('comunidad_seguidos').push({ quien: uid, a_quien: args.p_perfil, avisar: !!args.p_avisar, creado_en: ahora() });
        return true;
      }
      // ---- Tu gimnasio y tu estado
      case 'comunidad_mi_gimnasio': {
        miembro();
        const v = String(args.p_gimnasio || '').replace(/\s+/g, ' ').trim() || null;
        if (v && (v.length < 2 || v.length > 60)) throw new Error('El nombre del gimnasio, entre 2 y 60 letras');
        const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en);
        if (m) m.gimnasio = v;
        return v;
      }
      case 'comunidad_mi_estado': {
        miembro();
        const e = args.p_estado ?? null, h = args.p_hasta ?? null;
        if (e != null && !ESTADOS_141.includes(e)) throw new Error('Ese estado no existe');
        if (e != null && h != null && (h < hoy || h > sumar(hoy, 62))) throw new Error('Hasta un día de los próximos dos meses');
        const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en);
        if (m) Object.assign(m, { estado: e, estado_hasta: e == null ? null : h });
        return e;
      }
      case 'comunidad_fichas': {
        if (!ve()) return [];
        return dentroTodos().map((m) => { const vivo = m.estado && (!m.estado_hasta || m.estado_hasta >= hoy);
          return { perfil_id: m.perfil_id, gimnasio: m.gimnasio || null, estado: vivo ? m.estado : null, estado_hasta: vivo && m.estado_hasta ? m.estado_hasta : null }; })
          .filter((f) => (f.gimnasio || f.estado) && (f.perfil_id === uid || autorVisible(f.perfil_id)));
      }
      // ---- Competiciones del equipo
      case 'comunidad_competicion_guardar': {
        miembro();
        if (!yo) throw new Error('Para esto tienes que estar en la comunidad');
        const titulo = String(args.p_titulo || '').trim(), lugar = String(args.p_lugar || '').trim() || null;
        if (titulo.length < 3 || titulo.length > 80) throw new Error('El nombre de la competición, entre 3 y 80 letras');
        if (!DEPORTES_141.includes(args.p_deporte)) throw new Error('Ese deporte no está en la lista');
        if (!args.p_fecha || args.p_fecha < hoy || args.p_fecha > sumar(hoy, 400)) throw new Error('La fecha, de hoy a dentro de un año');
        if (lugar && lugar.length > 80) throw new Error('El lugar, hasta 80 letras');
        if (!args.p_id) {
          if (tabla('comunidad_competiciones').filter((c) => c.perfil_id === uid && c.fecha >= hoy).length >= 5) throw new Error('Hasta cinco competiciones por venir');
          const c = { id: uuid(), perfil_id: uid, atleta_id: yo.id, titulo, deporte: args.p_deporte, fecha: args.p_fecha, lugar, resultado: null, creado_en: ahora() };
          tabla('comunidad_competiciones').push(c);
          return c.id;
        }
        const c = tabla('comunidad_competiciones').find((k) => k.id === args.p_id && k.perfil_id === uid);
        if (!c) throw new Error('Esa competición ya no está');
        Object.assign(c, { titulo, deporte: args.p_deporte, fecha: args.p_fecha, lugar });
        return c.id;
      }
      case 'comunidad_competicion_resultado': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const v = String(args.p_resultado || '').trim() || null;
        if (v && v.length > 200) throw new Error('El resultado, hasta 200 letras');
        const c = tabla('comunidad_competiciones').find((k) => k.id === args.p_id && k.perfil_id === uid && k.fecha <= hoy);
        if (!c) throw new Error('El resultado se apunta cuando la competición ya ha sido');
        c.resultado = v;
        return null;
      }
      case 'comunidad_competicion_borrar': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const fuera = new Set(tabla('comunidad_competiciones').filter((c) => c.id === args.p_id && (c.perfil_id === uid || coach)).map((c) => c.id));
        db.comunidad_competiciones = tabla('comunidad_competiciones').filter((c) => !fuera.has(c.id));
        db.comunidad_competicion_suerte = tabla('comunidad_competicion_suerte').filter((x) => !fuera.has(x.competicion_id));
        return null;
      }
      case 'comunidad_competicion_suerte': {
        if (!ve()) throw new Error('Para esto tienes que estar en la comunidad');
        const c = tabla('comunidad_competiciones').find((k) => k.id === args.p_id && autorVisible(k.perfil_id));
        if (!c) throw new Error('Esa competición ya no está');
        if (c.perfil_id === uid) throw new Error('Es tu competición');
        const ya = tabla('comunidad_competicion_suerte').find((x) => x.competicion_id === c.id && x.perfil_id === uid);
        if (args.p_si) {
          if (c.fecha < hoy) throw new Error('Esa competición ya ha sido');
          if (!ya) tabla('comunidad_competicion_suerte').push({ competicion_id: c.id, perfil_id: uid, creado_en: ahora() });
        } else db.comunidad_competicion_suerte = tabla('comunidad_competicion_suerte').filter((x) => x !== ya);
        return tabla('comunidad_competicion_suerte').filter((x) => x.competicion_id === c.id && autorVisible(x.perfil_id)).length;
      }
      case 'comunidad_competiciones': {
        if (!ve()) return [];
        return tabla('comunidad_competiciones').filter((c) => c.fecha >= sumar(hoy, -30) && dentroDe(c.perfil_id) && (c.perfil_id === uid || autorVisible(c.perfil_id)))
          .sort((a, b2) => String(a.fecha).localeCompare(String(b2.fecha)) || String(a.creado_en).localeCompare(String(b2.creado_en)))
          .map((c) => ({ id: c.id, perfil_id: c.perfil_id, nombre: dentroDe(c.perfil_id).nombre, titulo: c.titulo, deporte: c.deporte, fecha: c.fecha, lugar: c.lugar, resultado: c.resultado,
            mia: c.perfil_id === uid, suerte: tabla('comunidad_competicion_suerte').filter((x) => x.competicion_id === c.id && autorVisible(x.perfil_id)).length,
            yo_suerte: tabla('comunidad_competicion_suerte').some((x) => x.competicion_id === c.id && x.perfil_id === uid) }));
      }
      // ---- «Me ha servido»
      case 'comunidad_servido': {
        if (!ve()) throw new Error('Para esto tienes que estar en la comunidad');
        const k = buscar('comunidad_comentarios', args.p_comentario);
        if (!k || !postVisible(k.post_id) || !autorVisible(k.autor_id)) throw new Error('Ese comentario ya no está');
        if (k.autor_id === uid) throw new Error('Es tu comentario');
        const ya = tabla('comunidad_servido').find((x) => x.comentario_id === k.id && x.perfil_id === uid);
        if (args.p_si) { if (!ya) tabla('comunidad_servido').push({ comentario_id: k.id, perfil_id: uid, creado_en: ahora() }); }
        else db.comunidad_servido = tabla('comunidad_servido').filter((x) => x !== ya);
        return tabla('comunidad_servido').filter((x) => x.comentario_id === k.id && autorVisible(x.perfil_id)).length;
      }
      case 'comunidad_servido_cuentas': {
        if (!ve()) return [];
        const ids = [...new Set(args.p_comentarios || [])];
        if (ids.length > 300) return [];
        return ids.map((id) => {
          const k = buscar('comunidad_comentarios', id);
          const ss = k && postVisible(k.post_id) ? tabla('comunidad_servido').filter((x) => x.comentario_id === id && autorVisible(x.perfil_id)) : [];
          return ss.length ? { comentario_id: id, n: ss.length, mio: ss.some((x) => x.perfil_id === uid) } : null;
        }).filter(Boolean);
      }
      case 'comunidad_ayudados': {
        if (!ve()) return 0;
        const suyos = new Set(tabla('comunidad_comentarios').filter((k) => k.autor_id === args.p_perfil).map((k) => k.id));
        return new Set(tabla('comunidad_servido').filter((x) => suyos.has(x.comentario_id) && autorVisible(x.perfil_id)).map((x) => x.perfil_id)).size;
      }
      // ---- Los vídeos de técnica, en el muro
      case 'comunidad_compartir_video': {
        miembro();
        const a = buscar('archivos', args.p_archivo);
        if (!yo || !a || a.tipo !== 'video_tecnica' || a.atleta_id !== yo.id) throw new Error('Solo puedes compartir un vídeo de técnica tuyo');
        if (tabla('comunidad_posts').some((x) => x.video_archivo_id === a.id)) throw new Error('Ese vídeo ya está compartido en el equipo');
        const texto = String(args.p_texto || '').trim() || 'Mi vídeo de técnica';
        if (texto.length > 2000) throw new Error('Hasta 2.000 letras');
        const r = tabla('video_revisiones').find((k) => k.archivo_id === a.id) || null;
        const se = a.sesion_ejercicio_id ? buscar('sesion_ejercicios', a.sesion_ejercicio_id) : null;
        const e = se ? buscar('ejercicios', se.ejercicio_id) : null;
        const puntos = (r?.checklist?.puntos || []).filter((k) => k.e === 'bien' || k.e === 'mal').map((k) => ({ t: String(k.t).slice(0, 120), e: k.e }));
        const tecnica = { ...(e ? { ejercicio: [e.nombre, e.variante ? `(${e.variante})` : ''].filter(Boolean).join(' ') } : {}), fecha: a.fecha, ...(r?.puntuacion ? { nota: r.puntuacion } : {}),
          ...(puntos.length ? { puntos } : {}), corregido: !!r?.corregido_en };
        const post = { id: uuid(), tipo: 'post', autor_id: uid, atleta_id: yo.id, texto, foto_ruta: null, sesion_id: null, resumen: null, fijada: false, oculta: false, creado_en: ahora(), menciones: [],
          encuesta: null, reto_id: null, tema: 'tecnica', fotos: null, mejor_comentario: null, publicar_en: null, retenida: false, video_archivo_id: a.id, tecnica };
        tabla('comunidad_posts').push(post);
        for (const k of tabla('comunidad_video_propuestas')) if (k.archivo_id === a.id && k.estado === 'pendiente') Object.assign(k, { estado: 'aceptada', respondido_en: ahora() });
        return post.id;
      }
      case 'comunidad_video_ruta': {
        const x = buscar('comunidad_posts', args.p_post);
        if (!uid || !x?.video_archivo_id || !postVisible(x.id)) return null;
        return buscar('archivos', x.video_archivo_id)?.ruta || null;
      }
      case 'comunidad_video_proponer': {
        if (!coach) throw new Error('Solo el coach propone compartir un vídeo');
        const a = buscar('archivos', args.p_archivo);
        if (!a || a.tipo !== 'video_tecnica') throw new Error('Ese vídeo ya no está');
        if (!dentroTodos().some((m) => m.atleta_id === a.atleta_id)) throw new Error('Ese atleta no está en la comunidad');
        if (tabla('comunidad_posts').some((x) => x.video_archivo_id === a.id)) throw new Error('Ese vídeo ya está compartido en el equipo');
        const ya = tabla('comunidad_video_propuestas').find((k) => k.archivo_id === a.id);
        if (ya) { if (ya.estado !== 'pendiente') Object.assign(ya, { estado: 'pendiente', propuesto_en: ahora(), respondido_en: null }); }
        else tabla('comunidad_video_propuestas').push({ archivo_id: a.id, atleta_id: a.atleta_id, estado: 'pendiente', propuesto_en: ahora(), respondido_en: null });
        return 'pendiente';
      }
      case 'comunidad_video_responder': {
        if (!uid || !yo) throw new Error('Necesitas iniciar sesión');
        const k = tabla('comunidad_video_propuestas').find((x) => x.archivo_id === args.p_archivo && x.atleta_id === yo.id && x.estado === 'pendiente');
        if (!k) throw new Error('Esa propuesta ya no está');
        if (args.p_si) return rpc141('comunidad_compartir_video', { p_archivo: args.p_archivo, p_texto: args.p_texto ?? null }, uid, coach, yo);
        Object.assign(k, { estado: 'rechazada', respondido_en: ahora() });
        return null;
      }
      case 'comunidad_mis_datos_141': {
        if (!uid) return null;
        const m = tabla('comunidad_miembros').filter((k) => k.perfil_id === uid).sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))[0];
        const nombreDe = (pid) => tabla('comunidad_miembros').filter((k) => k.perfil_id === pid).sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))[0]?.nombre || 'Alguien del equipo';
        return {
          gimnasio_y_estado: m ? { gimnasio: m.gimnasio ?? null, estado: m.estado ?? null, estado_hasta: m.estado_hasta ?? null } : null,
          mis_personas: tabla('comunidad_seguidos').filter((x) => x.quien === uid).map((x) => ({ a: nombreDe(x.a_quien), con_aviso: !!x.avisar, desde: x.creado_en })),
          retos_entre_amigos: tabla('comunidad_retos_amigos_miembros').filter((k) => k.perfil_id === uid).map((k) => { const r = buscar('comunidad_retos_amigos', k.reto_id);
            return r ? { titulo: r.titulo, tipo: r.tipo, medida: r.medida, objetivo: r.objetivo, desde: r.desde, hasta: r.hasta, creado_por_mi: r.creado_por === uid, unido_en: k.unido_en } : null; }).filter(Boolean),
          competiciones: tabla('comunidad_competiciones').filter((c) => c.perfil_id === uid).map((c) => ({ titulo: c.titulo, deporte: c.deporte, fecha: c.fecha, lugar: c.lugar, resultado: c.resultado, creado_en: c.creado_en })),
          suerte_deseada: tabla('comunidad_competicion_suerte').filter((x) => x.perfil_id === uid).map((x) => ({ competicion_id: x.competicion_id, desde: x.creado_en })),
          me_ha_servido: tabla('comunidad_servido').filter((x) => x.perfil_id === uid).map((x) => ({ comentario_id: x.comentario_id, desde: x.creado_en })),
          videos_compartidos: tabla('comunidad_posts').filter((x) => x.autor_id === uid && x.video_archivo_id).map((x) => ({ publicacion_id: x.id, texto: x.texto, compartido_en: x.creado_en, lo_que_se_ve: x.tecnica })),
          propuestas_de_compartir_video: yo ? tabla('comunidad_video_propuestas').filter((k) => k.atleta_id === yo.id).map((k) => ({ estado: k.estado, propuesto_en: k.propuesto_en, respondido_en: k.respondido_en })) : [],
        };
      }
      default: return undefined;
    }
  }
  // (142) El amigo invisible de ánimos, como la migración: el coach lo organiza, se apuntan hasta el día antes, el primer día se
  // sortea en un círculo (sin juntar a quien ha bloqueado a otro si se puede), hasta 3 ánimos al día y al terminar se descubre
  const FRASES_142 = ['¡A por la sesión de hoy! 💪', 'Se nota tu constancia.', 'Esta semana la vas a bordar.', 'Un día más sumando: ¡bien!',
    'Tu esfuerzo anima al equipo.', 'Descansa bien, que mañana toca.', '¡Vamos, que tú puedes!', 'Qué bien verte por aquí.'];
  function rpc142(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(amigo|142|mis_datos_142)/.test(nombre)) return undefined;
    const hoy = fechaMadrid();
    const nombreDe = (pid) => tabla('comunidad_miembros').filter((k) => k.perfil_id === pid).sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))[0]?.nombre || 'Alguien del equipo';
    const dentro = (pid) => tabla('comunidad_miembros').some((m) => m.perfil_id === pid && !m.salido_en);
    const diaDe = (ts) => fechaMadrid(new Date(ts));
    const ronda = () => tabla('comunidad_amigo_rondas').filter((r) => (!r.cancelada_en && sumar(r.acaba, 7) >= hoy) || (r.cancelada_en && Date.parse(r.cancelada_en) >= Date.now() - 7 * 864e5))
      .sort((a, b2) => String(b2.empieza).localeCompare(String(a.empieza)) || String(b2.creado_en).localeCompare(String(a.creado_en)))[0] || null;
    const sortear = (r) => {
      if (!r || r.sorteado_en || r.cancelada_en || r.empieza > hoy) return;
      let v = tabla('comunidad_amigo_apuntados').filter((k) => k.ronda_id === r.id && dentro(k.perfil_id)).map((k) => k.perfil_id);
      if (v.length < 3) { Object.assign(r, { cancelada_en: ahora(), motivo: 'pocos' }); return; }
      for (let i = 0; i < 50; i++) {
        v = v.map((x) => [Math.random(), x]).sort((a, b2) => a[0] - b2[0]).map((x) => x[1]);
        if (!v.some((x, j) => hayBloqueo(x, v[(j + 1) % v.length]) || hayBloqueo(v[(j + 1) % v.length], x))) break;
      }
      v.forEach((x, j) => tabla('comunidad_amigo_parejas').push({ ronda_id: r.id, de: x, para: v[(j + 1) % v.length] }));
      r.sorteado_en = ahora();
    };
    switch (nombre) {
      case 'comunidad_142': return true;
      case 'comunidad_amigo_organizar': {
        if (!coach) throw new Error('Solo el coach organiza el amigo invisible');
        const e = args.p_empieza;
        if (!e || e < sumar(hoy, 1) || e > sumar(hoy, 30)) throw new Error('Que empiece entre mañana y dentro de un mes');
        if (tabla('comunidad_amigo_rondas').some((r) => !r.cancelada_en && r.acaba >= hoy)) throw new Error('Ya hay un amigo invisible organizado');
        const r = { id: uuid(), creado_por: uid, empieza: e, acaba: sumar(e, 6), sorteado_en: null, cancelada_en: null, motivo: null, creado_en: ahora() };
        tabla('comunidad_amigo_rondas').push(r);
        return r.id;
      }
      case 'comunidad_amigo_cancelar': {
        if (!coach) throw new Error('Solo el coach cancela el amigo invisible');
        const r = buscar('comunidad_amigo_rondas', args.p_ronda);
        if (!r || r.cancelada_en || r.acaba < hoy) throw new Error('Ese amigo invisible ya no está en marcha');
        Object.assign(r, { cancelada_en: ahora(), motivo: 'coach' });
        return null;
      }
      case 'comunidad_amigo_apuntarme': {
        if (!uid || !yo || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const r = buscar('comunidad_amigo_rondas', args.p_ronda);
        if (!r || r.cancelada_en || r.empieza <= hoy) throw new Error('Ya no te puedes apuntar: el sorteo está hecho');
        const ya = tabla('comunidad_amigo_apuntados').find((k) => k.ronda_id === r.id && k.perfil_id === uid);
        if (args.p_si !== false) { if (!ya) tabla('comunidad_amigo_apuntados').push({ ronda_id: r.id, perfil_id: uid, atleta_id: yo.id, apuntado_en: ahora() }); }
        else db.comunidad_amigo_apuntados = tabla('comunidad_amigo_apuntados').filter((k) => k !== ya);
        return null;
      }
      case 'comunidad_amigo_animar': {
        if (!uid || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const f = args.p_frase;
        if (!Number.isInteger(f) || f < 0 || f > 7) throw new Error('Ese ánimo no existe');
        const r = ronda();
        sortear(r);
        if (!r || !r.sorteado_en || r.cancelada_en || hoy < r.empieza || hoy > r.acaba) throw new Error('El amigo invisible no está en marcha');
        const p = tabla('comunidad_amigo_parejas').find((k) => k.ronda_id === r.id && k.de === uid);
        if (!p) throw new Error('No estás en este amigo invisible');
        if (!dentro(p.para)) throw new Error('Esa persona ya no está en el equipo');
        if (tabla('comunidad_amigo_animos').filter((a) => a.ronda_id === r.id && a.de === uid && diaDe(a.creado_en) === hoy).length >= 3) throw new Error('Hoy ya le has mandado tres ánimos: mañana, más');
        tabla('comunidad_amigo_animos').push({ id: uuid(), ronda_id: r.id, de: uid, para: p.para, frase: f, creado_en: ahora() });
        return null;
      }
      case 'comunidad_amigo': {
        if (!uid || !(coach || soyMiembro())) return null;
        const r = ronda();
        if (!r) return null;
        sortear(r);
        const estado = r.cancelada_en ? 'cancelada' : hoy < r.empieza ? 'apuntarse' : hoy <= r.acaba ? 'en_marcha' : 'terminada';
        const para = coach ? null : tabla('comunidad_amigo_parejas').find((k) => k.ronda_id === r.id && k.de === uid)?.para || null;
        const de = coach || estado !== 'terminada' ? null : tabla('comunidad_amigo_parejas').find((k) => k.ronda_id === r.id && k.para === uid)?.de || null;
        const an = tabla('comunidad_amigo_animos').filter((a) => a.ronda_id === r.id);
        return {
          id: r.id, empieza: r.empieza, acaba: r.acaba, estado, motivo: r.motivo, coach,
          apuntados: tabla('comunidad_amigo_apuntados').filter((k) => k.ronda_id === r.id).length,
          yo_apuntado: tabla('comunidad_amigo_apuntados').some((k) => k.ronda_id === r.id && k.perfil_id === uid),
          participantes: tabla('comunidad_amigo_parejas').filter((k) => k.ronda_id === r.id).length,
          total_animos: an.length,
          a_quien: para ? { perfil_id: para, nombre: nombreDe(para) } : null,
          era: de ? { perfil_id: de, nombre: nombreDe(de) } : null,
          mandados: an.filter((a) => a.de === uid).length,
          mandados_hoy: an.filter((a) => a.de === uid && diaDe(a.creado_en) === hoy).length,
          recibidos: an.filter((a) => a.para === uid).sort((a, b2) => String(a.creado_en).localeCompare(String(b2.creado_en))).map((a) => ({ frase: a.frase, en: a.creado_en })),
        };
      }
      case 'comunidad_mis_datos_142': {
        if (!uid) return null;
        const rd = (id) => buscar('comunidad_amigo_rondas', id);
        return {
          amigo_invisible_apuntado: tabla('comunidad_amigo_apuntados').filter((k) => k.perfil_id === uid).map((k) => ({ empieza: rd(k.ronda_id)?.empieza, acaba: rd(k.ronda_id)?.acaba, apuntado_en: k.apuntado_en })),
          amigo_invisible_animabas_a: tabla('comunidad_amigo_parejas').filter((k) => k.de === uid).map((k) => ({ empieza: rd(k.ronda_id)?.empieza, a: nombreDe(k.para) })),
          amigo_invisible_animos_mandados: tabla('comunidad_amigo_animos').filter((a) => a.de === uid).map((a) => ({ frase: FRASES_142[a.frase], en: a.creado_en })),
          amigo_invisible_animos_recibidos: tabla('comunidad_amigo_animos').filter((a) => a.para === uid).map((a) => ({ frase: FRASES_142[a.frase], en: a.creado_en, de: (rd(a.ronda_id)?.acaba || hoy) < hoy ? nombreDe(a.de) : null })),
        };
      }
      default: return undefined;
    }
  }
  // (143) La pregunta del día y los rituales, las gracias, el bingo, las quedadas que se repiten, el pulso (solo recuentos), los
  // grupos y las horas del equipo, como la migración
  // (150) Como la 150: la pareja del mes y la cápsula del tiempo
  function rpc150(nombre, args, uid, coach) {
    if (!/^comunidad_(150|mis_datos_150|pareja|pareja_apuntarme|pareja_saludar|capsula|capsula_poner)$/.test(nombre)) return undefined;
    const hoy = fechaMadrid();
    const mes = `${hoy.slice(0, 7)}-01`;
    const mesAntes = (() => { const [a, m] = hoy.split('-').map(Number); return m === 1 ? `${a - 1}-12-01` : `${a}-${String(m - 1).padStart(2, '0')}-01`; })();
    const dentro = (pid) => dentroTodos().some((m) => m.perfil_id === pid);
    const nombreDe = (pid) => dentroTodos().find((m) => m.perfil_id === pid)?.nombre || 'Alguien del equipo';
    const miembroAtleta = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const fila = (pid) => tabla('comunidad_parejas_mes').find((k) => k.mes === mes && k.perfil_id === pid) || null;
    const sortear = () => {
      if (tabla('comunidad_parejas_mes').some((k) => k.mes === mes)) return;
      const quedan = tabla('comunidad_pareja_apuntados').map((k) => k.perfil_id).filter(dentro).sort(() => Math.random() - 0.5);
      if (quedan.length < 2) return;
      while (quedan.length) {
        const a = quedan.shift();
        const antes = tabla('comunidad_parejas_mes').find((k) => k.mes === mesAntes && k.perfil_id === a)?.pareja_id;
        let b = quedan.find((x) => !hayBloqueo(a, x) && x !== antes) || quedan.find((x) => !hayBloqueo(a, x)) || null;
        if (!b) { tabla('comunidad_parejas_mes').push({ mes, perfil_id: a, pareja_id: null, saludo_en: null }); continue; }
        quedan.splice(quedan.indexOf(b), 1);
        tabla('comunidad_parejas_mes').push({ mes, perfil_id: a, pareja_id: b, saludo_en: null }, { mes, perfil_id: b, pareja_id: a, saludo_en: null });
      }
    };
    const mesNum = Number(hoy.slice(5, 7)), anio = Number(hoy.slice(0, 4));
    switch (nombre) {
      case 'comunidad_150': return true;
      case 'comunidad_pareja_apuntarme': {
        miembroAtleta();
        if (args.p_si) { if (!tabla('comunidad_pareja_apuntados').some((k) => k.perfil_id === uid)) tabla('comunidad_pareja_apuntados').push({ perfil_id: uid, desde: ahora() }); }
        else db.comunidad_pareja_apuntados = tabla('comunidad_pareja_apuntados').filter((k) => k.perfil_id !== uid);
        return null;
      }
      case 'comunidad_pareja': {
        if (!uid || !(coach || soyMiembro())) return null;
        sortear();
        if (coach) return { coach: true, mes, apuntados: tabla('comunidad_pareja_apuntados').filter((k) => dentro(k.perfil_id)).length, parejas: tabla('comunidad_parejas_mes').filter((k) => k.mes === mes && k.pareja_id).length / 2 };
        const p = fila(uid), otra = p?.pareja_id ? fila(p.pareja_id) : null;
        return { apuntado: tabla('comunidad_pareja_apuntados').some((k) => k.perfil_id === uid), mes, tengo: !!p,
          pareja: p?.pareja_id && dentro(p.pareja_id) ? { perfil_id: p.pareja_id, nombre: nombreDe(p.pareja_id) } : null, saludada: !!p?.saludo_en, me_saluda: !!otra?.saludo_en };
      }
      case 'comunidad_pareja_saludar': {
        const p = fila(uid);
        if (!p?.pareja_id || !dentro(p.pareja_id)) throw new Error('Este mes no tienes pareja');
        if (!p.saludo_en) p.saludo_en = ahora();
        return null;
      }
      case 'comunidad_capsula_poner': {
        miembroAtleta();
        if (mesNum > 2) throw new Error('La cápsula se escribe en enero y febrero');
        const t = String(args.p_texto ?? '').trim();
        if (t.length < 3 || t.length > 1000) throw new Error('Tu mensaje, entre 3 y 1.000 letras');
        const c = tabla('comunidad_capsulas').find((k) => k.perfil_id === uid && k.anio === anio);
        if (c) Object.assign(c, { texto: t, actualizada_en: ahora() });
        else tabla('comunidad_capsulas').push({ perfil_id: uid, anio, texto: t, creada_en: ahora(), actualizada_en: ahora() });
        return null;
      }
      case 'comunidad_capsula': {
        if (!uid || coach || !soyMiembro()) return null;
        const c = tabla('comunidad_capsulas').find((k) => k.perfil_id === uid && k.anio === anio);
        return { anio, escribir: mesNum <= 2, abierta: mesNum === 12, hay: !!c, texto: c && (mesNum <= 2 || mesNum === 12) ? c.texto : null, escrita_en: c?.creada_en || null };
      }
      case 'comunidad_mis_datos_150': {
        if (!uid) return null;
        return {
          pareja_del_mes_apuntado: tabla('comunidad_pareja_apuntados').some((k) => k.perfil_id === uid),
          parejas_del_mes: tabla('comunidad_parejas_mes').filter((k) => k.perfil_id === uid).map((k) => ({ mes: k.mes, pareja: k.pareja_id ? nombreDe(k.pareja_id) : null, saludaste: k.saludo_en })),
          capsulas_del_tiempo: tabla('comunidad_capsulas').filter((k) => k.perfil_id === uid).map((k) => ({ anio: k.anio, texto: k.texto, escrita: k.creada_en })),
        };
      }
      default: return undefined;
    }
  }

  // (152) Como la 152: una semana de invitado y los ayudantes
  function rpc152(nombre, args, uid, coach) {
    if (!/^comunidad_(152|mis_datos_152|invitados|invitado_(pedir|decidir|quitar|ver)|sin_invitados(_poner)?|ayudantes|ayudante_(poner|ocultar|ocultar_comentario|fijar_comentario|panel))$/.test(nombre)) return undefined;
    const ya = Date.now();
    const dentro = (pid) => dentroTodos().find((m) => m.perfil_id === pid) || null;
    const nombreDe = (pid) => dentro(pid)?.nombre || (tabla('perfiles').find((p) => p.id === pid && p.rol === 'coach') ? String(tabla('perfiles').find((p) => p.id === pid).nombre || 'Coach').trim() : 'Alguien del equipo');
    const miembroAtleta = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const vigente = (i) => i.estado === 'aprobada' && Date.parse(i.caduca_en) > ya;
    const esCoachPid = (pid) => tabla('perfiles').some((p) => p.id === pid && p.rol === 'coach');
    const soyAyudante = () => !!uid && !coach && tabla('comunidad_ayudantes').some((a) => a.perfil_id === uid) && !!dentro(uid);
    const apuntar = (accion, post_id, comentario_id, autor_id) => {
      db.comunidad_ayudante_acciones = tabla('comunidad_ayudante_acciones').filter((a) => Date.parse(a.en) > ya - 90 * 864e5);
      tabla('comunidad_ayudante_acciones').push({ id: crypto.randomUUID(), perfil_id: uid, accion, post_id, comentario_id, autor_id, en: ahora() });
    };
    const ayudante = () => { if (!soyAyudante()) throw new Error('Esto es de los ayudantes del equipo'); };
    const comVisible = (c) => !!c && !c.oculto && !c.retenido && comentarioEquipoVisible(c.id);
    const miembroDe = (pid) => tabla('comunidad_miembros').find((m) => m.perfil_id === pid && !m.salido_en) || null;
    switch (nombre) {
      case 'comunidad_152': return true;
      case 'comunidad_invitado_pedir': {
        miembroAtleta();
        const para = String(args.p_para ?? '').trim();
        if (para.length < 2 || para.length > 40) throw new Error('Su nombre, entre 2 y 40 letras');
        const mias = tabla('comunidad_invitados').filter((i) => i.perfil_id === uid);
        if (mias.some((i) => i.estado === 'pendiente' || vigente(i))) throw new Error('Ya tienes una invitación en marcha');
        if (mias.filter((i) => Date.parse(i.pedida_en) > ya - 30 * 864e5).length >= 3) throw new Error('Como mucho tres invitaciones al mes');
        db.comunidad_invitados = tabla('comunidad_invitados').filter((i) => i.estado === 'pendiente' || Date.parse(i.caduca_en || i.decidida_en) > ya - 30 * 864e5);
        const i = { id: crypto.randomUUID(), perfil_id: uid, para, estado: 'pendiente', token: null, pedida_en: ahora(), decidida_en: null, caduca_en: null, vistas: 0, vista_en: null };
        tabla('comunidad_invitados').push(i);
        return i.id;
      }
      case 'comunidad_invitado_decidir': {
        if (!coach) throw new Error('Esto lo decide el coach');
        const i = tabla('comunidad_invitados').find((k) => k.id === args.p_id && k.estado === 'pendiente');
        if (!i) throw new Error('Esa invitación ya no está pendiente');
        if (args.p_si) Object.assign(i, { estado: 'aprobada', decidida_en: ahora(), caduca_en: new Date(ya + 7 * 864e5).toISOString(), token: (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '') });
        else Object.assign(i, { estado: 'rechazada', decidida_en: ahora() });
        return null;
      }
      case 'comunidad_invitado_quitar': {
        const i = tabla('comunidad_invitados').find((k) => k.id === args.p_id && (k.perfil_id === uid || coach) && ['pendiente', 'aprobada'].includes(k.estado));
        if (!i) throw new Error('Esa invitación no es tuya');
        Object.assign(i, { estado: 'retirada', token: null, decidida_en: i.decidida_en || ahora(), caduca_en: i.caduca_en && Date.parse(i.caduca_en) < ya ? i.caduca_en : ahora() });
        return null;
      }
      case 'comunidad_invitados': {
        if (!uid) return null;
        const fila = (i, conToken) => ({ id: i.id, para: i.para, estado: i.estado, pedida_en: i.pedida_en, caduca_en: i.caduca_en, vistas: i.vistas, vigente: vigente(i), ...(conToken ? { token: vigente(i) ? i.token : null } : { de: nombreDe(i.perfil_id) }) });
        if (coach) return tabla('comunidad_invitados').filter((i) => i.estado === 'pendiente' || vigente(i)).sort((a, b2) => (a.estado !== 'pendiente') - (b2.estado !== 'pendiente') || Date.parse(b2.pedida_en) - Date.parse(a.pedida_en)).map((i) => fila(i, false));
        if (!soyMiembro()) return null;
        return tabla('comunidad_invitados').filter((i) => i.perfil_id === uid && Date.parse(i.pedida_en) > ya - 30 * 864e5).sort((a, b2) => Date.parse(b2.pedida_en) - Date.parse(a.pedida_en)).map((i) => fila(i, true));
      }
      case 'comunidad_sin_invitados_poner': {
        if (!uid || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const m = miembroDe(uid);
        if (m) m.sin_invitados = !!args.p_si;
        return !!args.p_si;
      }
      case 'comunidad_sin_invitados': return !!miembroDe(uid)?.sin_invitados;
      case 'comunidad_invitado_ver': {
        const t = String(args.p_token || '');
        if (!/^[0-9a-f]{64}$/.test(t)) return null;
        const i = tabla('comunidad_invitados').find((k) => k.token === t && k.estado === 'aprobada');
        if (!i) return null;
        if (!vigente(i) || !dentro(i.perfil_id) || !comunidadActiva()) return { caducada: true };
        i.vistas = (i.vistas || 0) + 1; i.vista_en = ahora();
        const coachP = tabla('perfiles').filter((p) => p.rol === 'coach').sort((a, b2) => String(a.creado_en || '').localeCompare(String(b2.creado_en || '')))[0];
        const sinNombre = (x) => { let v = x.texto || ''; for (const m of x.menciones || []) { const n = nombreDe(m); if (n) v = v.split(`@${n}`).join('@alguien'); } return v; };
        const cuando = (x) => x.publicar_en || x.creado_en;
        const posts = tabla('comunidad_posts').filter((x) => ['aviso', 'post'].includes(x.tipo) && (x.tema || '') !== 'pregunta' && x.texto && !x.oculta && !x.retenida
            && (!x.publicar_en || Date.parse(x.publicar_en) <= ya) && !x.para_grupo && Date.parse(cuando(x)) > ya - 60 * 864e5
            && (x.atleta_id == null ? esCoachPid(x.autor_id) : (!!dentro(x.autor_id) && !miembroDe(x.autor_id)?.sin_invitados)))
          .sort((a, b2) => Date.parse(cuando(b2)) - Date.parse(cuando(a))).slice(0, 30)
          .map((x) => ({ id: x.id, tipo: x.tipo, del_coach: x.atleta_id == null, texto: sinNombre(x), foto: !!(x.foto_ruta || (x.fotos || []).length), adjunto: x.adjunto?.titulo || null,
            reacciones: tabla('comunidad_reacciones').filter((r) => r.post_id === x.id).length, comentarios: tabla('comunidad_comentarios').filter((c) => c.post_id === x.id && !c.oculto && !c.retenido).length, creado_en: cuando(x) }));
        return { caducada: false, caduca_en: i.caduca_en, coach: String(coachP?.nombre || '').trim().split(' ')[0], miembros: dentroTodos().length, posts };
      }
      case 'comunidad_ayudante_poner': {
        if (!coach) throw new Error('Los ayudantes los nombra el coach');
        if (!args.p_si) { db.comunidad_ayudantes = tabla('comunidad_ayudantes').filter((a) => a.perfil_id !== args.p_perfil); return null; }
        if (!dentro(args.p_perfil)) throw new Error('Esa persona no está en la comunidad');
        if (tabla('comunidad_ayudantes').some((a) => a.perfil_id === args.p_perfil)) return null;
        if (tabla('comunidad_ayudantes').filter((a) => dentro(a.perfil_id)).length >= 2) throw new Error('Como mucho dos ayudantes: quita uno antes');
        db.comunidad_ayudantes = tabla('comunidad_ayudantes').filter((a) => dentro(a.perfil_id));
        tabla('comunidad_ayudantes').push({ perfil_id: args.p_perfil, desde: ahora() });
        return null;
      }
      case 'comunidad_ayudantes': {
        if (!uid || !(coach || soyMiembro())) return [];
        return tabla('comunidad_ayudantes').filter((a) => dentro(a.perfil_id)).sort((a, b2) => Date.parse(a.desde) - Date.parse(b2.desde)).map((a) => ({ perfil_id: a.perfil_id, nombre: nombreDe(a.perfil_id), yo: a.perfil_id === uid }));
      }
      case 'comunidad_ayudante_ocultar': {
        ayudante();
        const x = buscar('comunidad_posts', args.p_post);
        if (!x) throw new Error('Esa publicación ya no está');
        if (args.p_si !== false) {
          if (!postVisible(x.id) || x.oculta) throw new Error('Esa publicación ya no está');
          if (x.atleta_id == null || x.autor_id === uid) throw new Error('Solo publicaciones de otros atletas');
          x.oculta = true;
          if (!tabla('comunidad_ayudante_ocultos').some((o) => o.post_id === x.id)) tabla('comunidad_ayudante_ocultos').push({ id: crypto.randomUUID(), post_id: x.id, comentario_id: null, por: uid, en: ahora() });
          apuntar('ocultar', x.id, null, x.autor_id);
        } else {
          if (!x.oculta || !tabla('comunidad_ayudante_ocultos').some((o) => o.post_id === x.id)) throw new Error('Esa la ha ocultado el coach: solo él la vuelve a mostrar');
          x.oculta = false;
          db.comunidad_ayudante_ocultos = tabla('comunidad_ayudante_ocultos').filter((o) => o.post_id !== x.id);
          apuntar('mostrar', x.id, null, x.autor_id);
        }
        return null;
      }
      case 'comunidad_ayudante_ocultar_comentario': {
        ayudante();
        const c = buscar('comunidad_comentarios', args.p_comentario);
        if (!c) throw new Error('Ese comentario ya no está');
        if (args.p_si !== false) {
          if (!comVisible(c)) throw new Error('Ese comentario ya no está');
          if (c.atleta_id == null || c.autor_id === uid) throw new Error('Solo comentarios de otros atletas');
          c.oculto = true;
          if (!tabla('comunidad_ayudante_ocultos').some((o) => o.comentario_id === c.id)) tabla('comunidad_ayudante_ocultos').push({ id: crypto.randomUUID(), post_id: null, comentario_id: c.id, por: uid, en: ahora() });
          apuntar('ocultar_comentario', c.post_id, c.id, c.autor_id);
        } else {
          if (!c.oculto || !tabla('comunidad_ayudante_ocultos').some((o) => o.comentario_id === c.id)) throw new Error('Ese lo ha ocultado el coach: solo él lo vuelve a mostrar');
          c.oculto = false;
          db.comunidad_ayudante_ocultos = tabla('comunidad_ayudante_ocultos').filter((o) => o.comentario_id !== c.id);
          apuntar('mostrar_comentario', c.post_id, c.id, c.autor_id);
        }
        return null;
      }
      case 'comunidad_ayudante_fijar_comentario': {
        ayudante();
        const x = buscar('comunidad_posts', args.p_post);
        if (!x || !postVisible(x.id)) throw new Error('Esa publicación ya no está');
        if (x.atleta_id == null) throw new Error('En lo del coach, lo fija el coach');
        const c = args.p_comentario ? buscar('comunidad_comentarios', args.p_comentario) : null;
        if (args.p_comentario && (!c || c.post_id !== x.id || !comVisible(c))) throw new Error('Ese comentario ya no está');
        x.comentario_fijado = args.p_comentario || null;
        apuntar(args.p_comentario ? 'fijar_comentario' : 'quitar_fijado', x.id, args.p_comentario || null, x.autor_id);
        return x.comentario_fijado;
      }
      case 'comunidad_ayudante_panel': {
        if (!uid) return null;
        const texto = (a) => String((a.comentario_id && buscar('comunidad_comentarios', a.comentario_id)?.texto) || (a.post_id && buscar('comunidad_posts', a.post_id)?.texto) || '').slice(0, 140);
        if (coach) return { coach: true, acciones: tabla('comunidad_ayudante_acciones').filter((a) => Date.parse(a.en) > ya - 90 * 864e5).sort((a, b2) => Date.parse(b2.en) - Date.parse(a.en)).slice(0, 30)
          .map((a) => ({ id: a.id, quien: nombreDe(a.perfil_id), accion: a.accion, post_id: a.post_id, autor: a.autor_id ? nombreDe(a.autor_id) : null, texto: texto(a), en: a.en })) };
        if (!soyAyudante()) return { ayudante: false };
        return { ayudante: true, ocultos: tabla('comunidad_ayudante_ocultos').filter((o) => o.por === uid).map((o) => {
          const x = o.post_id ? buscar('comunidad_posts', o.post_id) : null, c = o.comentario_id ? buscar('comunidad_comentarios', o.comentario_id) : null;
          if (!(x?.oculta || c?.oculto)) return null;
          return { id: o.id, tipo: x ? 'post' : 'comentario', post_id: x ? x.id : c.post_id, comentario_id: c ? c.id : null, autor: nombreDe((x || c).autor_id), texto: String((x || c).texto || '').slice(0, 140), en: o.en };
        }).filter(Boolean).sort((a, b2) => Date.parse(b2.en) - Date.parse(a.en)) };
      }
      case 'comunidad_mis_datos_152': {
        if (!uid) return null;
        return {
          invitaciones: tabla('comunidad_invitados').filter((i) => i.perfil_id === uid).map((i) => ({ para: i.para, estado: i.estado, pedida_en: i.pedida_en, caduca_en: i.caduca_en, vistas: i.vistas })),
          que_los_invitados_no_vean_lo_que_publicas: !!miembroDe(uid)?.sin_invitados,
          ayudante: tabla('comunidad_ayudantes').some((a) => a.perfil_id === uid),
          como_ayudante: tabla('comunidad_ayudante_acciones').filter((a) => a.perfil_id === uid).map((a) => ({ accion: a.accion, en: a.en })),
        };
      }
      default: return undefined;
    }
  }

  // (151) Como la 151: entrenar a la vez (cuántas series lleva cada uno, solo cuántas, y chocar la mano)
  function rpc151(nombre, args, uid, coach) {
    if (!/^comunidad_(151|mis_datos_151|juntos|juntos_(crear|quitar|unirme|chocar|choques_mios))$/.test(nombre)) return undefined;
    const ya = Date.now();
    const dentro = (pid) => dentroTodos().find((m) => m.perfil_id === pid) || null;
    const nombreDe = (pid) => dentro(pid)?.nombre || 'Alguien del equipo';
    const miembroAtleta = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const t = (x) => Date.parse(x);
    const enMarcha = (j) => ya >= t(j.empieza_en) - 15 * 60000 && ya <= t(j.empieza_en) + 3 * 3600000;
    const abierto = (j) => t(j.empieza_en) + 3 * 3600000 > ya;
    const sala = (id) => tabla('comunidad_juntos').find((j) => j.id === id) || null;
    const miembros = (id) => tabla('comunidad_juntos_miembros').filter((m) => m.sala_id === id);
    switch (nombre) {
      case 'comunidad_151': return true;
      case 'comunidad_juntos_crear': {
        miembroAtleta();
        const e = t(args.p_empieza);
        if (!Number.isFinite(e) || e < ya - 30 * 60000 || e > ya + 12 * 3600000) throw new Error('Una hora de ahora a dentro de doce horas');
        if (tabla('comunidad_juntos').some((j) => j.creado_por === uid && abierto(j))) throw new Error('Ya tienes uno abierto: quítalo antes de abrir otro');
        const viejos = new Set(tabla('comunidad_juntos').filter((j) => t(j.empieza_en) < ya - 2 * 864e5).map((j) => j.id));
        db.comunidad_juntos = tabla('comunidad_juntos').filter((j) => !viejos.has(j.id));
        db.comunidad_juntos_miembros = tabla('comunidad_juntos_miembros').filter((m) => !viejos.has(m.sala_id));
        db.comunidad_juntos_choques = tabla('comunidad_juntos_choques').filter((c) => !viejos.has(c.sala_id));
        const j = { id: crypto.randomUUID(), creado_por: uid, empieza_en: new Date(e).toISOString(), creado_en: ahora() };
        tabla('comunidad_juntos').push(j);
        tabla('comunidad_juntos_miembros').push({ sala_id: j.id, perfil_id: uid, atleta_id: dentro(uid)?.atleta_id || null, unido_en: ahora() });
        return j.id;
      }
      case 'comunidad_juntos_quitar': {
        const j = sala(args.p_sala);
        if (!j || !(j.creado_por === uid || coach)) throw new Error('Ese no lo has abierto tú');
        db.comunidad_juntos = tabla('comunidad_juntos').filter((k) => k.id !== j.id);
        db.comunidad_juntos_miembros = tabla('comunidad_juntos_miembros').filter((m) => m.sala_id !== j.id);
        db.comunidad_juntos_choques = tabla('comunidad_juntos_choques').filter((c) => c.sala_id !== j.id);
        return null;
      }
      case 'comunidad_juntos_unirme': {
        miembroAtleta();
        const j = sala(args.p_sala);
        if (!j || !abierto(j) || !dentro(j.creado_por) || hayBloqueo(uid, j.creado_por)) throw new Error('Ese ya no está');
        if (args.p_si === false) {
          if (j.creado_por === uid) throw new Error('Es tuyo: si no vas, quítalo');
          db.comunidad_juntos_miembros = tabla('comunidad_juntos_miembros').filter((m) => !(m.sala_id === j.id && m.perfil_id === uid));
          return null;
        }
        if (miembros(j.id).length >= 8) throw new Error('Ya son ocho: está completo');
        if (!miembros(j.id).some((m) => m.perfil_id === uid)) tabla('comunidad_juntos_miembros').push({ sala_id: j.id, perfil_id: uid, atleta_id: dentro(uid)?.atleta_id || null, unido_en: ahora() });
        return null;
      }
      case 'comunidad_juntos': {
        if (!uid || !(coach || soyMiembro())) return [];
        return tabla('comunidad_juntos').filter((j) => abierto(j) && t(j.empieza_en) < ya + 13 * 3600000 && dentro(j.creado_por) && (coach || !hayBloqueo(uid, j.creado_por)))
          .sort((a, b2) => t(a.empieza_en) - t(b2.empieza_en))
          .map((j) => {
            const marcha = enMarcha(j);
            const ms = miembros(j.id).filter((m) => dentro(m.perfil_id) && (coach || !hayBloqueo(uid, m.perfil_id))).sort((a, b2) => t(a.unido_en) - t(b2.unido_en));
            return {
              id: j.id, creado_por: j.creado_por, nombre: nombreDe(j.creado_por), empieza_en: j.empieza_en, en_marcha: marcha, mio: j.creado_por === uid,
              dentro: miembros(j.id).some((m) => m.perfil_id === uid),
              miembros: ms.map((m) => {
                const desde = Math.max(t(j.empieza_en), t(m.unido_en)) - 15 * 60000, hasta = t(j.empieza_en) + 3 * 3600000;
                const series = marcha ? tabla('series').filter((x) => x.atleta_id && x.atleta_id === m.atleta_id && t(x.registrada_en) >= desde && t(x.registrada_en) <= hasta).length : null;
                return { perfil_id: m.perfil_id, nombre: nombreDe(m.perfil_id), yo: m.perfil_id === uid, series };
              }),
            };
          });
      }
      case 'comunidad_juntos_chocar': {
        const j = sala(args.p_sala);
        if (!j || !enMarcha(j)) throw new Error('Ahora no está en marcha');
        const ms = miembros(j.id);
        if (!ms.some((m) => m.perfil_id === uid) || !ms.some((m) => m.perfil_id === args.p_para) || args.p_para === uid || hayBloqueo(uid, args.p_para)) throw new Error('Solo con alguien que entrena contigo ahora');
        if (tabla('comunidad_juntos_choques').some((c) => c.sala_id === j.id && c.de === uid && c.para === args.p_para && t(c.en) > ya - 60000)) return null;
        tabla('comunidad_juntos_choques').push({ id: crypto.randomUUID(), sala_id: j.id, de: uid, para: args.p_para, en: ahora() });
        return null;
      }
      case 'comunidad_juntos_choques_mios': {
        if (!uid) return [];
        const desde = Math.max(args.p_desde ? t(args.p_desde) : ya - 10 * 60000, ya - 3 * 3600000);
        return tabla('comunidad_juntos_choques').filter((c) => c.para === uid && t(c.en) > desde && !hayBloqueo(c.de, c.para))
          .sort((a, b2) => t(a.en) - t(b2.en)).map((c) => ({ id: c.id, nombre: nombreDe(c.de), en: c.en }));
      }
      case 'comunidad_mis_datos_151': {
        if (!uid) return null;
        return {
          a_la_vez: tabla('comunidad_juntos_miembros').filter((m) => m.perfil_id === uid).map((m) => ({ m, j: sala(m.sala_id) })).filter((x) => x.j)
            .sort((a, b2) => t(a.j.empieza_en) - t(b2.j.empieza_en)).map(({ m, j }) => ({ a_las: j.empieza_en, lo_abriste: j.creado_por === uid, te_sumaste: m.unido_en })),
          choques_dados: tabla('comunidad_juntos_choques').filter((c) => c.de === uid).length,
          choques_recibidos: tabla('comunidad_juntos_choques').filter((c) => c.para === uid).length,
        };
      }
      default: return undefined;
    }
  }

  // (149) Como la 149: los compromisos públicos y «Sé de esto»
  function rpc149(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(149|mis_datos_149|compromisos|compromiso_(poner|cumplido|quitar|animar)|se_de|se_de_poner)$/.test(nombre)) return undefined;
    const hoy = fechaMadrid();
    const ve = () => !!uid && (coach || soyMiembro());
    const dentro = (pid) => dentroTodos().find((m) => m.perfil_id === pid) || null;
    const nombreDe = (pid) => dentro(pid)?.nombre || 'Alguien del equipo';
    const linea = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
    const TEMAS = TEMAS_SE_DE_149.map(([k]) => k);
    switch (nombre) {
      case 'comunidad_149': return true;
      case 'comunidad_compromiso_poner': {
        if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const t = linea(args.p_texto);
        const p = problemaCompromiso149(t, args.p_fecha, hoy);
        if (p) throw new Error(p);
        if (moderarEntrada(uid, false, t)) throw new Error('Hay palabras que no van en el equipo');
        if (tabla('comunidad_compromisos').filter((c) => c.perfil_id === uid && !c.cumplido_en && c.fecha >= hoy).length >= 2) throw new Error('Como mucho dos compromisos a la vez: cumple o quita uno');
        const c = { id: uuid(), perfil_id: uid, texto: t, fecha: args.p_fecha, cumplido_en: null, creado_en: ahora() };
        tabla('comunidad_compromisos').push(c);
        return c.id;
      }
      case 'comunidad_compromiso_cumplido': {
        const c = tabla('comunidad_compromisos').find((k) => k.id === args.p_id && k.perfil_id === uid);
        if (!c) throw new Error('Ese compromiso no es tuyo');
        if (!c.cumplido_en) c.cumplido_en = ahora();
        return null;
      }
      case 'comunidad_compromiso_quitar': {
        const c = tabla('comunidad_compromisos').find((k) => k.id === args.p_id && (k.perfil_id === uid || coach));
        if (!c) throw new Error('Ese compromiso no es tuyo');
        db.comunidad_compromisos = tabla('comunidad_compromisos').filter((k) => k.id !== c.id);
        db.comunidad_compromiso_animos = tabla('comunidad_compromiso_animos').filter((k) => k.compromiso_id !== c.id);
        return null;
      }
      case 'comunidad_compromiso_animar': {
        if (!ve()) throw new Error('Para esto tienes que estar en la comunidad');
        const c = tabla('comunidad_compromisos').find((k) => k.id === args.p_id);
        if (!c || !dentro(c.perfil_id)) throw new Error('Ese compromiso ya no está');
        if (c.perfil_id === uid) throw new Error('Tu propio compromiso no lo animas tú');
        const ya = tabla('comunidad_compromiso_animos').some((k) => k.compromiso_id === c.id && k.perfil_id === uid);
        if (args.p_si === false) { db.comunidad_compromiso_animos = tabla('comunidad_compromiso_animos').filter((k) => !(k.compromiso_id === c.id && k.perfil_id === uid)); return null; }
        if (!ya) tabla('comunidad_compromiso_animos').push({ compromiso_id: c.id, perfil_id: uid, en: ahora() });
        return null;
      }
      case 'comunidad_compromisos': {
        if (!ve()) return [];
        const hace14 = new Date(Date.now() - 14 * 864e5).toISOString();
        return tabla('comunidad_compromisos').filter((c) => (dentro(c.perfil_id) || c.perfil_id === uid) && ((!c.cumplido_en && c.fecha >= sumar(hoy, -7)) || (c.cumplido_en && c.cumplido_en > hace14)))
          .sort((a, b2) => Number(!!a.cumplido_en) - Number(!!b2.cumplido_en) || String(a.fecha).localeCompare(String(b2.fecha)) || String(a.creado_en).localeCompare(String(b2.creado_en)))
          .map((c) => { const an = tabla('comunidad_compromiso_animos').filter((k) => k.compromiso_id === c.id);
            return { id: c.id, perfil_id: c.perfil_id, nombre: nombreDe(c.perfil_id), texto: c.texto, fecha: c.fecha, cumplido_en: c.cumplido_en, animos: an.length, animado: an.some((k) => k.perfil_id === uid), mio: c.perfil_id === uid }; });
      }
      case 'comunidad_se_de_poner': {
        if (!uid || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad');
        const v = [...new Set((args.p_temas || []).filter(Boolean))].sort();
        if (v.length > 3) throw new Error('Como mucho tres');
        if (v.some((k) => !TEMAS.includes(k))) throw new Error('Eso no está en la lista');
        for (const m of tabla('comunidad_miembros')) if (m.perfil_id === uid && !m.salido_en) m.se_de = v.length ? v : null;
        return v.length ? v : null;
      }
      case 'comunidad_se_de': {
        if (!ve()) return [];
        return dentroTodos().filter((m) => Array.isArray(m.se_de) && m.se_de.length).sort((a, b2) => String(a.nombre).localeCompare(String(b2.nombre)))
          .map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, temas: m.se_de, yo: m.perfil_id === uid }));
      }
      case 'comunidad_mis_datos_149': {
        if (!uid) return null;
        const m = tabla('comunidad_miembros').find((k) => k.perfil_id === uid && !k.salido_en);
        return {
          compromisos: tabla('comunidad_compromisos').filter((c) => c.perfil_id === uid).map((c) => ({ texto: c.texto, fecha: c.fecha, cumplido: c.cumplido_en, creado: c.creado_en, animos: tabla('comunidad_compromiso_animos').filter((k) => k.compromiso_id === c.id).length })),
          compromisos_que_animas: tabla('comunidad_compromiso_animos').filter((k) => k.perfil_id === uid).map((k) => { const c = buscar('comunidad_compromisos', k.compromiso_id); return { de: c ? nombreDe(c.perfil_id) : null, texto: c?.texto || null, desde: k.en }; }),
          se_de: m?.se_de || null,
        };
      }
      default: return undefined;
    }
  }

  // (148) Como la 148: compartir una guía o un protocolo, la guía y la receta de la semana y las fotos (de la quedada y de la receta)
  function rpc148(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(148|mis_datos_148|compartir_(guia|protocolo)|guia_semana_poner|receta_semana_poner|semana_quitar|semana|foto_(receta_semana|quedada)|fotos_148)$/.test(nombre)) return undefined;
    const linea = (s) => String(s ?? '').trim() || null;
    const lunes = lunesHoy();
    const desdeLunes = instanteMadrid(lunes, '00:00');
    const nombreDe = (pid) => dentroTodos().find((m) => m.perfil_id === pid)?.nombre || String(tabla('perfiles').find((p) => p.id === pid && p.rol === 'coach')?.nombre || '').split(' ')[0] || 'Alguien del equipo';
    const ve = () => !!uid && (coach || soyMiembro());
    const elegida = (tipo) => tabla('comunidad_semana_elegida').find((s) => s.lunes === lunes && s.tipo === tipo) || null;
    const soloCoach = () => { if (!coach) throw new Error('Solo el coach'); };
    // (como fbe_privado.comunidad_publicar_148: un atleta, «post»; el coach, «aviso», que necesita texto)
    const publicar = ({ texto, adjunto = null, foto = null, evento = null, receta = null }) => {
      if (!uid || (!coach && !soyMiembro())) throw new Error('Para compartir tienes que estar en la comunidad');
      const t = linea(texto);
      if (t && t.length > 2000) throw new Error('Hasta 2.000 letras');
      if (coach && !t) throw new Error('Escribe unas palabras para el equipo');
      if (foto != null && !new RegExp(`^${coach ? 'coach' : (yo?.id || '-')}/[A-Za-z0-9]{8,40}\\.jpg$`).test(foto)) throw new Error('Esa foto no vale');
      const post = { ...DEFECTOS.comunidad_posts(), id: uuid(), tipo: coach ? 'aviso' : 'post', tema: coach ? null : 'charla', autor_id: uid, atleta_id: coach ? null : yo?.id || null, texto: t,
        adjunto, foto_ruta: foto, evento_id: evento, cocinada_id: receta, retenida: !coach && !!t && moderarEntrada(uid, true, t) };
      comprobarChecks('comunidad_posts', post);
      gastarCupo('post');
      tabla('comunidad_posts').push(post);
      return post.id;
    };
    const compartirGuia = (id, texto) => {
      const g = tabla('guias').find((k) => k.id === id && k.publicada);
      if (!g) throw new Error('Esa guía no está en Aprende');
      return publicar({ texto, adjunto: { tipo: 'guia', guia_id: g.id, clave: g.clave, titulo: g.titulo, ...(g.subtitulo ? { subtitulo: g.subtitulo } : {}) } });
    };
    const fotosAbiertas = (e) => !!e && !e.cancelado_en && Date.now() >= Date.parse(e.empieza_en) && Date.now() <= Date.parse(e.empieza_en) + 3 * 864e5
      && (coach || e.creado_por === uid || tabla('comunidad_evento_asistentes').some((a) => a.evento_id === e.id && a.perfil_id === uid && a.va)
          || tabla('comunidad_evento_presentes').some((p) => p.evento_id === e.id && p.perfil_id === uid));
    switch (nombre) {
      case 'comunidad_148': return true;
      case 'comunidad_compartir_guia': return compartirGuia(args.p_guia, args.p_texto);
      case 'comunidad_compartir_protocolo': {
        const n = PROTOCOLOS_RETO_145.includes(args.p_protocolo) ? NOMBRES_PROTOCOLO_145[args.p_protocolo] : null;
        if (!n) throw new Error('Ese protocolo no se comparte en el equipo');
        return publicar({ texto: args.p_texto, adjunto: { tipo: 'protocolo', id: args.p_protocolo, titulo: n } });
      }
      case 'comunidad_guia_semana_poner': {
        soloCoach();
        const t = linea(args.p_texto);
        if (!t || t.length < 3 || t.length > 300) throw new Error('Cuenta por qué esta guía, entre 3 y 300 letras');
        const post = compartirGuia(args.p_guia, t);
        const s = elegida('guia');
        if (s) Object.assign(s, { guia_id: args.p_guia, post_id: post, texto: t, puesta_en: ahora() });
        else tabla('comunidad_semana_elegida').push({ lunes, tipo: 'guia', guia_id: args.p_guia, receta_id: null, post_id: post, texto: t, puesta_en: ahora() });
        return post;
      }
      case 'comunidad_receta_semana_poner': {
        soloCoach();
        if (!tabla('recetas').some((r) => r.id === args.p_receta && r.para_todos)) throw new Error('Esa receta no está en el recetario del equipo');
        const t = linea(args.p_texto);
        if (t && (t.length < 3 || t.length > 300)) throw new Error('Unas palabras, entre 3 y 300 letras');
        const s = elegida('receta');
        if (s) Object.assign(s, { receta_id: args.p_receta, texto: t, puesta_en: ahora() });
        else tabla('comunidad_semana_elegida').push({ lunes, tipo: 'receta', guia_id: null, receta_id: args.p_receta, post_id: null, texto: t, puesta_en: ahora() });
        return null;
      }
      case 'comunidad_semana_quitar': {
        soloCoach();
        db.comunidad_semana_elegida = tabla('comunidad_semana_elegida').filter((s) => !(s.lunes === lunes && s.tipo === args.p_tipo));
        return null;
      }
      case 'comunidad_semana': {
        if (!ve()) return null;
        const sg = elegida('guia'), sr = elegida('receta');
        const g = sg && tabla('guias').find((k) => k.id === sg.guia_id && k.publicada);
        const r = sr && tabla('recetas').find((k) => k.id === sr.receta_id && k.para_todos);
        const suyas = r ? tabla('comunidad_posts').filter((x) => x.cocinada_id === r.id && x.creado_en >= desdeLunes) : [];
        const limpio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
        return {
          lunes,
          guia: g ? limpio({ guia_id: g.id, clave: g.clave, titulo: g.titulo, subtitulo: g.subtitulo, texto: sg.texto, post_id: sg.post_id && postVisible(sg.post_id) ? sg.post_id : null,
            comentarios: tabla('comunidad_comentarios').filter((c) => c.post_id === sg.post_id && !c.oculto && !c.retenido).length }) : null,
          receta: r ? limpio({ receta_id: r.id, nombre: r.nombre, kcal: r.kcal, proteina_g: r.proteina_g, carbos_g: r.carbos_g, grasa_g: r.grasa_g, minutos: r.minutos, raciones: r.raciones, texto: sr.texto,
            hechas: new Set(suyas.filter((x) => postVisible(x.id)).map((x) => x.autor_id)).size, yo: suyas.some((x) => x.autor_id === uid) }) : null,
        };
      }
      case 'comunidad_foto_receta_semana': {
        if (coach) throw new Error('La foto de la receta la suben los atletas');
        const s = elegida('receta');
        if (!s) throw new Error('Esta semana no hay receta del equipo');
        if (tabla('comunidad_posts').some((x) => x.cocinada_id === s.receta_id && x.autor_id === uid && x.creado_en >= desdeLunes)) throw new Error('Ya has subido tu foto de esta receta');
        if (!args.p_ruta) throw new Error('Elige una foto');
        return publicar({ texto: args.p_texto, foto: args.p_ruta, receta: s.receta_id });
      }
      case 'comunidad_foto_quedada': {
        if (!fotosAbiertas(buscar('comunidad_eventos', args.p_evento))) throw new Error('Las fotos de una quedada las suben quienes iban, desde que empieza hasta tres días después');
        if (tabla('comunidad_posts').filter((x) => x.evento_id === args.p_evento && x.autor_id === uid).length >= 3) throw new Error('Como mucho tres fotos tuyas por quedada');
        if (!args.p_ruta) throw new Error('Elige una foto');
        return publicar({ texto: args.p_texto, foto: args.p_ruta, evento: args.p_evento });
      }
      case 'comunidad_fotos_148': {
        if (!ve()) return [];
        const sr = elegida('receta');
        const hace60 = new Date(Date.now() - 60 * 864e5).toISOString();
        return tabla('comunidad_posts').filter((x) => ((x.evento_id && x.creado_en > hace60) || (sr && x.cocinada_id === sr.receta_id && x.creado_en >= desdeLunes)) && postVisible(x.id))
          .sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))
          .map((x) => ({ clase: x.evento_id ? 'quedada' : 'receta', ref: x.evento_id || x.cocinada_id, post_id: x.id, foto_ruta: x.foto_ruta, nombre: nombreDe(x.autor_id), yo: x.autor_id === uid, en: x.creado_en }));
      }
      case 'comunidad_mis_datos_148': {
        if (!uid) return null;
        const mias = tabla('comunidad_posts').filter((x) => x.autor_id === uid);
        return {
          guias_y_protocolos_compartidos: mias.filter((x) => x.adjunto).map((x) => ({ cuando: x.creado_en, que: x.adjunto.tipo, titulo: x.adjunto.titulo, texto: x.texto })),
          fotos_de_quedadas: mias.filter((x) => x.evento_id).map((x) => ({ cuando: x.creado_en, evento: buscar('comunidad_eventos', x.evento_id)?.titulo || null, foto: x.foto_ruta, texto: x.texto })),
          recetas_de_la_semana_hechas: mias.filter((x) => x.cocinada_id).map((x) => ({ cuando: x.creado_en, receta: tabla('recetas').find((r) => r.id === x.cocinada_id)?.nombre || null, foto: x.foto_ruta, texto: x.texto })),
        };
      }
      default: return undefined;
    }
  }

  // (147) Como la 147: las quedadas de verdad (salidas de carrera por ritmos y el código para confirmar que se estuvo)
  function rpc147(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(147|mis_datos_147|evento_carrera|evento_ritmo|evento_codigo|evento_estuve|eventos_ritmos|eventos_presentes)$/.test(nombre)) return undefined;
    const miembro = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const organiza = (e) => !!uid && (coach || e?.creado_por === uid);
    const abierto = (e) => !!e && !e.cancelado_en && Date.now() >= Date.parse(e.empieza_en) - 30 * 60e3 && Date.now() <= Date.parse(e.empieza_en) + 6 * 3600e3;
    const ve = () => !!uid && (coach || soyMiembro());
    const nombreDe = (pid) => dentroTodos().find((m) => m.perfil_id === pid)?.nombre || null;
    switch (nombre) {
      case 'comunidad_147': return true;
      case 'comunidad_evento_carrera': {
        const e = buscar('comunidad_eventos', args.p_evento);
        if (!organiza(e)) throw new Error('Solo quien organiza el evento');
        if (e.cancelado_en || Date.parse(e.empieza_en) <= Date.now()) throw new Error('Ese evento ya no se puede cambiar');
        if (args.p_km == null) { e.carrera = null; for (const a of tabla('comunidad_evento_asistentes')) if (a.evento_id === e.id) a.ritmo = null; return null; }
        const km = Math.round(Number(args.p_km) * 10) / 10, rs = args.p_ritmos || [];
        if (!(km >= 1 && km <= 50) || !(rs.length >= 1 && rs.length <= 4) || new Set(rs).size !== rs.length || rs.some((r) => !/^[3-9]:[0-5][0-9]$/.test(r))) throw new Error('La distancia, de 1 a 50 km; y de 1 a 4 ritmos distintos, como 5:30');
        e.carrera = { km, ritmos: rs };
        for (const a of tabla('comunidad_evento_asistentes')) if (a.evento_id === e.id && a.ritmo && !rs.includes(a.ritmo)) a.ritmo = null;
        return null;
      }
      case 'comunidad_evento_ritmo': {
        miembro();
        const e = buscar('comunidad_eventos', args.p_evento);
        if (!e || e.cancelado_en || !e.carrera) throw new Error('Ese evento no es una salida de carrera');
        if (args.p_ritmo != null && !e.carrera.ritmos.includes(args.p_ritmo)) throw new Error('Ese ritmo no está en la salida');
        const a = tabla('comunidad_evento_asistentes').find((x) => x.evento_id === e.id && x.perfil_id === uid && x.va);
        if (!a) throw new Error('Apúntate primero');
        a.ritmo = args.p_ritmo ?? null;
        return null;
      }
      case 'comunidad_eventos_ritmos': {
        if (!ve()) return [];
        return tabla('comunidad_evento_asistentes').filter((a) => a.va && a.ritmo && buscar('comunidad_eventos', a.evento_id)?.carrera && (nombreDe(a.perfil_id) || a.perfil_id === uid))
          .map((a) => ({ evento_id: a.evento_id, ritmo: a.ritmo, perfil_id: a.perfil_id, nombre: nombreDe(a.perfil_id) || 'Tú', yo: a.perfil_id === uid }));
      }
      case 'comunidad_evento_codigo': {
        const e = buscar('comunidad_eventos', args.p_evento);
        if (!organiza(e)) throw new Error('Solo quien organiza el evento');
        if (!abierto(e)) return null;
        let c = tabla('comunidad_evento_codigos').find((x) => x.evento_id === e.id);
        if (!c) { c = { evento_id: e.id, codigo: String(Math.floor(Math.random() * 10000)).padStart(4, '0'), creado_en: ahora() }; tabla('comunidad_evento_codigos').push(c); }
        return c.codigo;
      }
      case 'comunidad_evento_estuve': {
        miembro();
        const e = buscar('comunidad_eventos', args.p_evento);
        if (tabla('comunidad_evento_presentes').some((p) => p.evento_id === args.p_evento && p.perfil_id === uid)) return 'ya';
        if (!abierto(e)) return 'cerrado';
        let i = tabla('comunidad_evento_intentos').find((x) => x.evento_id === e.id && x.perfil_id === uid);
        if (i && i.n >= 5) return 'tope';
        const bien = tabla('comunidad_evento_codigos').find((x) => x.evento_id === e.id)?.codigo;
        if (!bien || String(args.p_codigo ?? '').trim() !== bien) {
          if (!i) { i = { evento_id: e.id, perfil_id: uid, n: 0 }; tabla('comunidad_evento_intentos').push(i); }
          i.n += 1;
          return i.n >= 5 ? 'tope' : 'mal';
        }
        tabla('comunidad_evento_presentes').push({ evento_id: e.id, perfil_id: uid, en: ahora() });
        return 'ok';
      }
      case 'comunidad_eventos_presentes': {
        if (!ve()) return [];
        return tabla('comunidad_evento_presentes').filter((p) => nombreDe(p.perfil_id) || p.perfil_id === uid)
          .sort((a, b2) => String(a.en).localeCompare(String(b2.en))).map((p) => ({ evento_id: p.evento_id, perfil_id: p.perfil_id, nombre: nombreDe(p.perfil_id) || 'Tú', yo: p.perfil_id === uid }));
      }
      case 'comunidad_mis_datos_147': {
        if (!uid) return null;
        const t = (id) => buscar('comunidad_eventos', id)?.titulo || '';
        return { quedadas_en_las_que_estuve: tabla('comunidad_evento_presentes').filter((p) => p.perfil_id === uid).map((p) => ({ evento: t(p.evento_id), confirmado: p.en })),
          ritmos_elegidos: tabla('comunidad_evento_asistentes').filter((a) => a.perfil_id === uid && a.ritmo).map((a) => ({ evento: t(a.evento_id), ritmo: a.ritmo })) };
      }
      default: return undefined;
    }
  }

  // (145) Como la 145: los mensajes por el camino de un reto y los clubes de hitos
  function rpc145(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(145|mis_datos_145|reto_mensaje|club)/.test(nombre)) return undefined;
    const miembro = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const linea = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
    const yoDentro = () => (uid && !coach ? dentroTodos().find((m) => m.perfil_id === uid) || null : null);
    const avance = (r, atletaId) => {
      if (r.modo === 'equipo') return totalReto(r);
      if (r.modo === 'equipos') { const eq = equipoDe(r, atletaId); return eq == null ? 0 : totalEquipo(r, eq); }
      return valorReto(r, atletaId);
    };
    // Lo que lleva cada uno para los clubes que se llenan solos
    const valoresClub = (m) => {
      const a = tabla('atletas').find((x) => x.id === m.atleta_id);
      const hoyC = fechaMadrid();
      const alta = String(a?.fecha_alta || a?.creado_en || hoyC).slice(0, 10);
      const [y1, m1, d1] = alta.split('-').map(Number), [y2, m2, d2] = hoyC.split('-').map(Number);
      return { sesiones: hechasEntre(m.atleta_id, '2000-01-01', hoyC), semanas: semanasDe(m.atleta_id).filter((x) => x.hechas >= x.previstas).length,
        meses: Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)) };
    };
    switch (nombre) {
      case 'comunidad_145': return true;
      case 'comunidad_reto_mensaje_poner': {
        if (!coach) throw new Error('Solo el coach deja mensajes en un reto');
        const r = buscar('comunidad_retos', args.p_reto);
        if (!r) throw new Error('Ese reto no existe');
        const p = Number(args.p_porcentaje);
        if (![25, 50, 75].includes(p)) throw new Error('Al 25, al 50 o al 75 %');
        const t = linea(args.p_texto);
        db.comunidad_reto_mensajes = tabla('comunidad_reto_mensajes').filter((m) => !(m.reto_id === r.id && m.porcentaje === p));
        if (!t) return null;
        if (t.length < 3 || t.length > 280) throw new Error('El mensaje, entre 3 y 280 letras');
        tabla('comunidad_reto_mensajes').push({ reto_id: r.id, porcentaje: p, texto: t, creado_en: ahora() });
        return null;
      }
      case 'comunidad_reto_mensajes': {
        const d = yoDentro();
        if (!uid || (!coach && !d)) return [];
        return tabla('comunidad_reto_mensajes').map((m) => {
          const r = buscar('comunidad_retos', m.reto_id);
          if (!r) return null;
          if (coach) return { reto_id: m.reto_id, porcentaje: m.porcentaje, texto: m.texto, abierto: null };
          const abierto = avance(r, d.atleta_id) * 100 >= r.objetivo * m.porcentaje;
          return { reto_id: m.reto_id, porcentaje: m.porcentaje, texto: abierto ? m.texto : null, abierto };
        }).filter(Boolean).sort((a, b2) => String(a.reto_id).localeCompare(String(b2.reto_id)) || a.porcentaje - b2.porcentaje);
      }
      case 'comunidad_club_crear': {
        if (!coach) throw new Error('Solo el coach crea los clubes');
        const t = linea(args.p_titulo);
        if (t.length < 3 || t.length > 60) throw new Error('El nombre del club, entre 3 y 60 letras');
        const tipo = args.p_tipo;
        if (!['sesiones', 'semanas', 'meses', 'propio'].includes(tipo)) throw new Error('Ese tipo de club no existe');
        const meta = Number(args.p_meta);
        if (tipo !== 'propio' && !(Number.isInteger(meta) && meta >= 1 && meta <= META_CLUB_145[tipo])) throw new Error(`La cifra del club, de 1 a ${META_CLUB_145[tipo]} ${{ sesiones: 'sesiones', semanas: 'semanas', meses: 'meses' }[tipo]}`);
        if (tabla('comunidad_clubes').length >= MAX_CLUBES_145) throw new Error('Ya hay 12 clubes: borra uno para crear otro');
        const id = uuid();
        tabla('comunidad_clubes').push({ id, titulo: t, tipo, meta: tipo === 'propio' ? null : meta, creado_por: uid, creado_en: ahora() });
        return id;
      }
      case 'comunidad_club_borrar': {
        if (!coach) throw new Error('Solo el coach borra los clubes');
        db.comunidad_clubes = tabla('comunidad_clubes').filter((c) => c.id !== args.p_club);
        db.comunidad_club_miembros = tabla('comunidad_club_miembros').filter((k) => k.club_id !== args.p_club);
        return null;
      }
      case 'comunidad_club_entrar': {
        miembro();
        const c = buscar('comunidad_clubes', args.p_club);
        if (!c) throw new Error('Ese club no existe');
        if (c.tipo !== 'propio') throw new Error('En este club se entra solo, al llegar a su cifra');
        if (!tabla('comunidad_club_miembros').some((k) => k.club_id === c.id && k.perfil_id === uid)) tabla('comunidad_club_miembros').push({ club_id: c.id, perfil_id: uid, desde: ahora() });
        return null;
      }
      case 'comunidad_club_salir': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const quien = args.p_perfil || uid;
        if (quien !== uid && !coach) throw new Error('Solo el coach saca a alguien de un club');
        db.comunidad_club_miembros = tabla('comunidad_club_miembros').filter((k) => !(k.club_id === args.p_club && k.perfil_id === quien));
        return null;
      }
      case 'comunidad_clubes': {
        if (!uid || (!coach && !soyMiembro())) return [];
        const valores = dentroTodos().map((m) => ({ ...m, v: valoresClub(m) }));
        return [...tabla('comunidad_clubes')].sort((a, b2) => String(a.creado_en).localeCompare(String(b2.creado_en)) || a.titulo.localeCompare(b2.titulo, 'es')).map((c) => {
          const dentro = c.tipo === 'propio'
            ? tabla('comunidad_club_miembros').filter((k) => k.club_id === c.id).map((k) => { const m = valores.find((x) => x.perfil_id === k.perfil_id); return m ? { perfil_id: m.perfil_id, nombre: m.nombre, desde: k.desde } : null; }).filter(Boolean)
              .sort((a, b2) => String(a.desde).localeCompare(String(b2.desde)))
            : valores.filter((m) => m.v[c.tipo] >= c.meta && (!m.sin_ranking || m.perfil_id === uid || coach)).map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, desde: null }))
              .sort((a, b2) => String(a.nombre).localeCompare(String(b2.nombre), 'es'));
          const mio = valores.find((m) => m.perfil_id === uid);
          return { id: c.id, titulo: c.titulo, tipo: c.tipo, meta: c.meta, n: dentro.length, personas: dentro, mio: dentro.some((x) => x.perfil_id === uid),
            mi_valor: c.tipo === 'propio' || !mio ? null : mio.v[c.tipo] };
        });
      }
      case 'comunidad_mis_datos_145': {
        if (!uid) return null;
        return { clubes: tabla('comunidad_club_miembros').filter((k) => k.perfil_id === uid).map((k) => ({ club: buscar('comunidad_clubes', k.club_id)?.titulo || '', desde: k.desde })) };
      }
      default: return undefined;
    }
  }

  function rpc143(nombre, args, uid, coach, yo) {
    if (!/^comunidad_(143|mis_datos_143|pregunta_|rituales|ajustes_143|dar_gracias|gracias_|bingo|evento_repetir|serie_cancelar|pulso_|grupos|horas)/.test(nombre)) return undefined;
    const hoy = fechaMadrid();
    const aj = () => tabla('comunidad_ajustes').find((x) => x.id === true) || {};
    const ve = () => !!uid && (coach || soyMiembro());
    const miembro = () => { if (!uid || coach || !soyMiembro()) throw new Error('Para esto tienes que estar en la comunidad'); };
    const soloCoach = (t = 'Solo el coach') => { if (!coach) throw new Error(t); };
    const pregunta = (dia) => preguntaDe143(dia, { propia: tabla('comunidad_dia_preguntas').find((x) => x.dia === dia)?.pregunta || null, rituales: aj().rituales !== false, ligera: aj().pregunta_dia === true });
    const linea = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
    const madrid = (ts) => partesMadrid(new Date(ts));
    const mes = `${hoy.slice(0, 8)}01`;
    const enGrupo = (pid, g, cuando) => grupoDe143(pid, g, cuando);
    switch (nombre) {
      case 'comunidad_143': return true;
      // ---- La pregunta del día
      case 'comunidad_pregunta_dia': {
        if (!ve()) return null;
        const q = pregunta(hoy);
        if (!q) return null;
        const lunes = sumar(hoy, -4);
        return { dia: hoy, pregunta: q.pregunta, tipo: q.tipo,
          respuestas: tabla('comunidad_dia_respuestas').filter((r) => r.dia === hoy && (r.perfil_id === uid || autorVisible(r.perfil_id)))
            .sort((a, b2) => String(a.creado_en).localeCompare(String(b2.creado_en))).map((r) => ({ perfil_id: r.perfil_id, texto: r.texto, creado_en: r.creado_en, yo: r.perfil_id === uid })),
          objetivo_lunes: q.tipo === 'viernes' && pregunta(lunes)?.tipo === 'lunes' ? tabla('comunidad_dia_respuestas').find((r) => r.dia === lunes && r.perfil_id === uid)?.texto || null : null };
      }
      case 'comunidad_pregunta_responder': {
        miembro();
        const q = pregunta(hoy);
        if (!q) throw new Error('Hoy no hay pregunta del día');
        const t = linea(args.p_texto);
        if (t.length > 80) throw new Error('La respuesta, en una línea: como mucho 80 letras');
        if (t && moderarEntrada(uid, false, t)) throw new Error('Hay palabras que no van en el equipo');
        db.comunidad_dia_respuestas = tabla('comunidad_dia_respuestas').filter((r) => !(r.dia === hoy && r.perfil_id === uid));
        if (!t) return null;
        tabla('comunidad_dia_respuestas').push({ dia: hoy, perfil_id: uid, pregunta: q.pregunta, texto: t, creado_en: ahora() });
        return null;
      }
      case 'comunidad_pregunta_quitar': {
        soloCoach();
        db.comunidad_dia_respuestas = tabla('comunidad_dia_respuestas').filter((r) => !(r.dia === args.p_dia && r.perfil_id === args.p_perfil));
        return null;
      }
      case 'comunidad_pregunta_poner': {
        soloCoach('Solo el coach pone la pregunta del día');
        const dia = args.p_dia;
        if (!dia || dia < hoy || dia > sumar(hoy, 60)) throw new Error('Para un día entre hoy y dentro de dos meses');
        const t = linea(args.p_pregunta);
        if (t && (t.length < 5 || t.length > 140)) throw new Error('La pregunta, entre 5 y 140 letras');
        db.comunidad_dia_preguntas = tabla('comunidad_dia_preguntas').filter((x) => x.dia !== dia);
        if (!t) return null;
        tabla('comunidad_dia_preguntas').push({ dia, pregunta: t, creado_por: uid, creado_en: ahora() });
        return null;
      }
      case 'comunidad_rituales': {
        if (!coach) return null;
        return { rituales: aj().rituales !== false, pregunta_dia: aj().pregunta_dia === true, pulso: aj().pulso === true,
          dias: Array.from({ length: 14 }, (_, i) => { const d = sumar(hoy, i); const q = pregunta(d); return { dia: d, pregunta: q?.pregunta ?? null, tipo: q?.tipo ?? null }; }) };
      }
      case 'comunidad_ajustes_143': {
        soloCoach();
        const a = aj();
        if (args.p_rituales != null) a.rituales = !!args.p_rituales;
        if (args.p_pregunta_dia != null) a.pregunta_dia = !!args.p_pregunta_dia;
        if (args.p_pulso != null) a.pulso = !!args.p_pulso;
        return null;
      }
      // ---- Gracias
      case 'comunidad_dar_gracias': {
        miembro();
        const para = args.p_para;
        if (!para || para === uid) throw new Error('Elige a quién le das las gracias');
        if ((!esMiembro(para) && perfilDe(para)?.rol !== 'coach') || hayBloqueo(uid, para)) throw new Error('Esa persona no está en el equipo');
        const t = linea(args.p_texto);
        if (t.length < 3 || t.length > 140) throw new Error('Cuenta por qué, entre 3 y 140 letras');
        if (moderarEntrada(uid, false, t)) throw new Error('Hay palabras que no van en el equipo');
        if (tabla('comunidad_gracias').filter((g) => g.de === uid && Date.parse(g.creado_en) > Date.now() - 864e5).length >= 5) throw new Error('Hoy ya has dado cinco veces las gracias: mañana, más');
        const g = { id: uuid(), de: uid, para, texto: t, creado_en: ahora() };
        tabla('comunidad_gracias').push(g);
        return g.id;
      }
      case 'comunidad_gracias_lista': {
        if (!ve()) return null;
        const desde = Date.parse(instanteMadrid(sumar(lunesHoy(), -7), '00:00'));
        return tabla('comunidad_gracias').filter((g) => Date.parse(g.creado_en) >= desde && (g.de === uid || autorVisible(g.de)) && (g.para === uid || autorVisible(g.para)))
          .sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en)))
          .map((g) => ({ id: g.id, de: g.de, para: g.para, texto: g.texto, creado_en: g.creado_en, mia: g.de === uid, para_mi: g.para === uid }));
      }
      case 'comunidad_gracias_borrar': {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const g = buscar('comunidad_gracias', args.p_id);
        if (!g || !(g.de === uid || coach)) throw new Error('Eso ya no está (o no es tuyo)');
        db.comunidad_gracias = tabla('comunidad_gracias').filter((x) => x !== g);
        return null;
      }
      // ---- El bingo del mes
      case 'comunidad_bingo': {
        if (!ve()) return null;
        const orden = ordenBingo143(mes);
        const dentro = (ts) => { const f = fechaMadrid(new Date(ts)); return f >= mes && f <= hoy; };
        const hechasDe = (m) => {
          const h = [];
          const misSeries = new Set(tabla('sesion_ejercicios').filter((se) => atletaDeSesion(se.sesion_id) === m.atleta_id).map((se) => se.id));
          if (tabla('series').some((x) => misSeries.has(x.sesion_ejercicio_id) && x.registrada_en && dentro(x.registrada_en) && Number(madrid(x.registrada_en).hora.slice(0, 2)) < 10)) h.push('manana');
          if (semanasDe(m.atleta_id).some((w) => w.lunes <= hoy && sumar(w.lunes, 6) >= mes && w.previstas > 0 && w.hechas >= w.previstas)) h.push('semana');
          if (sesionesValidas(m.atleta_id).some((x) => x.fecha_realizada >= mes && x.fecha_realizada <= hoy && [0, 6].includes(new Date(`${x.fecha_realizada}T12:00:00Z`).getUTCDay()))) h.push('finde');
          if (new Set(tabla('comunidad_animos').filter((a) => a.de === m.perfil_id && dentro(a.creado_en)).map((a) => a.para)).size >= 3) h.push('animar');
          if (tabla('comunidad_posts').some((x) => x.autor_id === m.perfil_id && !x.oculta && x.tipo !== 'aniversario' && dentro(x.creado_en))) h.push('publicar');
          if (tabla('comunidad_reacciones').filter((r) => r.autor_id === m.perfil_id && dentro(r.creado_en)).length >= 5) h.push('reaccionar');
          if (tabla('comunidad_comentarios').some((k) => k.autor_id === m.perfil_id && dentro(k.creado_en) && buscar('comunidad_posts', k.post_id)?.autor_id !== m.perfil_id)) h.push('comentar');
          if (tabla('comunidad_dia_respuestas').some((r) => r.perfil_id === m.perfil_id && r.dia >= mes && r.dia <= hoy)) h.push('pregunta');
          if (tabla('comunidad_gracias').some((g) => g.de === m.perfil_id && dentro(g.creado_en))) h.push('gracias');
          return h;
        };
        let mias = null, conLinea = 0, conBingo = 0;
        const todos = dentroTodos();
        for (const m of todos) {
          const h = hechasDe(m);
          if (m.perfil_id === uid) mias = h;
          const l = lineasBingo143(orden, h);
          if (l.n > 0) conLinea++;
          if (l.bingo) conBingo++;
        }
        const [an, mn] = [Number(mes.slice(0, 4)), Number(mes.slice(5, 7))];
        return { mes, hasta: sumar(mn === 12 ? `${an + 1}-01-01` : `${an}-${String(mn + 1).padStart(2, '0')}-01`, -1),
          orden, hechas: coach ? null : mias || [], equipo: { personas: todos.length, con_linea: conLinea, con_bingo: conBingo } };
      }
      // ---- Quedadas que se repiten
      case 'comunidad_evento_repetir': {
        soloCoach('Solo el coach repite un evento');
        const n = args.p_semanas;
        if (!Number.isInteger(n) || n < 1 || n > 12) throw new Error('Entre 1 y 12 semanas más');
        const e = buscar('comunidad_eventos', args.p_evento);
        if (!e || e.cancelado_en || e.creado_por) throw new Error('Ese evento ya no está (o no es tuyo)');
        if (e.serie_id) throw new Error('Ese evento ya se repite');
        e.serie_id = uuid();
        const p = madrid(e.empieza_en);
        let puestos = 0;
        for (let k = 1; k <= n; k++) {
          const cuando = instanteMadrid(sumar(p.fecha, 7 * k), p.hora);
          if (Date.parse(cuando) > Date.now() + 365 * 864e5) break;
          tabla('comunidad_eventos').push({ ...e, id: uuid(), empieza_en: cuando, cancelado_en: null, creado_en: ahora(), actualizado_en: ahora() });
          puestos++;
        }
        return puestos;
      }
      case 'comunidad_serie_cancelar': {
        soloCoach();
        let n = 0;
        for (const e of tabla('comunidad_eventos')) if (e.serie_id === args.p_serie && !e.cancelado_en && Date.parse(e.empieza_en) > Date.now()) { e.cancelado_en = ahora(); n++; }
        return n;
      }
      // ---- El pulso (solo recuentos)
      case 'comunidad_pulso_votar': {
        miembro();
        if (aj().pulso !== true) throw new Error('El pulso no está en marcha');
        const nota = args.p_nota;
        if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new Error('Del 1 al 5');
        if (tabla('comunidad_pulso_hecho').some((h) => h.mes === mes && h.perfil_id === uid)) throw new Error('Este mes ya has contestado');
        tabla('comunidad_pulso_hecho').push({ mes, perfil_id: uid });
        let fila = tabla('comunidad_pulso').find((x) => x.mes === mes);
        if (!fila) { fila = { mes, n: [0, 0, 0, 0, 0] }; tabla('comunidad_pulso').push(fila); }
        fila.n[nota - 1]++;
        return null;
      }
      case 'comunidad_pulso_estado': {
        if (!uid) return null;
        const activo = aj().pulso === true;
        if (coach) {
          const limite = sumar(mes, -31 * 5);
          return { activo, personas: dentroTodos().length,
            meses: tabla('comunidad_pulso').filter((x) => x.mes >= limite.slice(0, 8) + '01').sort((a, b2) => b2.mes.localeCompare(a.mes)).map((x) => {
              const total = x.n.reduce((a, b2) => a + b2, 0);
              return { mes: x.mes, n: total, media: total >= 3 ? Math.round((x.n.reduce((a, c, i) => a + c * (i + 1), 0) / total) * 10) / 10 : null, reparto: total >= 3 ? [...x.n] : null };
            }) };
        }
        if (!soyMiembro()) return null;
        return { activo, mes, hecho: tabla('comunidad_pulso_hecho').some((h) => h.mes === mes && h.perfil_id === uid) };
      }
      // ---- Los grupos
      case 'comunidad_grupos': {
        if (!coach) return null;
        const t = dentroTodos();
        return Object.fromEntries(['corredores', 'nuevos', 'esencial'].map((g) => [g, t.filter((m) => enGrupo(m.perfil_id, g, ahora())).length]));
      }
      // ---- Las horas del equipo
      case 'comunidad_horas': {
        if (!uid) return null;
        const que = args.p_que || 'entreno';
        if (!['entreno', 'muro'].includes(que)) throw new Error('Eso no se cuenta');
        if (que === 'entreno' ? !ve() : !coach) return null;
        const desde = Date.now() - 28 * 864e5;
        const marcas = new Set();
        const apuntar = (quien, ts) => { if (!ts || Date.parse(ts) < desde) return; const p = madrid(ts); marcas.add(`${quien}|${p.fecha}|${Number(p.hora.slice(0, 2))}`); };
        if (que === 'entreno') {
          for (const m of dentroTodos().filter((x) => !x.sin_ranking)) {
            const suyas = new Set(tabla('sesion_ejercicios').filter((se) => atletaDeSesion(se.sesion_id) === m.atleta_id).map((se) => se.id));
            for (const x of tabla('series')) if (suyas.has(x.sesion_ejercicio_id)) apuntar(m.perfil_id, x.registrada_en);
          }
        } else {
          const dentro = new Set(dentroTodos().map((m) => m.perfil_id));
          for (const r of tabla('comunidad_reacciones')) if (dentro.has(r.autor_id)) apuntar(r.autor_id, r.creado_en);
          for (const k of tabla('comunidad_comentarios')) if (dentro.has(k.autor_id)) apuntar(k.autor_id, k.creado_en);
          for (const l of tabla('comunidad_lecturas')) if (dentro.has(l.perfil_id)) apuntar(l.perfil_id, l.visto_en);
        }
        const filas = [...marcas].map((x) => { const [quien, dia, h] = x.split('|'); return { quien, dia, h: Number(h) }; });
        const personas = new Set(filas.map((f) => f.quien)).size;
        if (personas < 3) return { personas, pocos: true };
        const horas = Array(24).fill(0), dias = Array(7).fill(0);
        for (const f of filas) horas[f.h]++;
        for (const x of new Set(filas.map((f) => `${f.quien}|${f.dia}`))) { const d = x.split('|')[1]; dias[(new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7]++; }
        return { personas, horas, dias };
      }
      case 'comunidad_mis_datos_143': {
        if (!uid) return null;
        return {
          pregunta_del_dia: tabla('comunidad_dia_respuestas').filter((r) => r.perfil_id === uid).sort((a, b2) => a.dia.localeCompare(b2.dia)).map((r) => ({ dia: r.dia, pregunta: r.pregunta, respuesta: r.texto })),
          gracias_dadas: tabla('comunidad_gracias').filter((g) => g.de === uid).map((g) => ({ a: nombreDe(g.para), texto: g.texto, en: g.creado_en })),
          gracias_recibidas: tabla('comunidad_gracias').filter((g) => g.para === uid).map((g) => ({ de: nombreDe(g.de), texto: g.texto, en: g.creado_en })),
          pulso_contestado: tabla('comunidad_pulso_hecho').filter((h) => h.perfil_id === uid).map((h) => h.mes).sort(),
        };
      }
      default: return undefined;
    }
  }
  // (143) ¿Es alguien de un grupo? (como fbe_privado.comunidad_en_grupo)
  function grupoDe143(pid, g, cuando) {
    if (!g) return true;
    const m = tabla('comunidad_miembros').find((x) => x.perfil_id === pid && !x.salido_en);
    const a = m && buscar('atletas', m.atleta_id);
    if (!a) return false;
    if (g === 'corredores') return !!a.carrera;
    if (g === 'esencial') return a.modalidad === 'por_su_cuenta';
    if (g === 'nuevos') return Date.parse(m.creado_en) > Date.parse(cuando || ahora()) - 30 * 864e5;
    return false;
  }
  function rpcComunidad(nombre, args, uid, perfil) {
    const yo = tabla('atletas').find((a) => a.perfil_id === uid);
    const coach = perfil?.rol === 'coach';
    // (113) ni ánimo, ni bienvenida, ni invitaciones, duelos o padrinos entre dos que se han bloqueado; y lo de la comunidad a tu medida
    const conQuien = { comunidad_animar: 'p_perfil', comunidad_dar_bienvenida: 'p_perfil', comunidad_invitar_companero: 'p_perfil', comunidad_duelo_proponer: 'p_para', comunidad_apadrinar: 'p_nuevo' }[nombre];
    if (conQuien && hayBloqueo(uid, args?.[conQuien])) throw new Error('Con esta persona no se puede');
    const r141 = rpc141(nombre, args || {}, uid, coach, yo);
    if (r141 !== undefined) return r141;
    const r142 = rpc142(nombre, args || {}, uid, coach, yo);
    if (r142 !== undefined) return r142;
    const r143 = rpc143(nombre, args || {}, uid, coach, yo);
    if (r143 !== undefined) return r143;
    const r145 = rpc145(nombre, args || {}, uid, coach, yo);
    if (r145 !== undefined) return r145;
    const r147 = rpc147(nombre, args || {}, uid, coach, yo);
    if (r147 !== undefined) return r147;
    const r148 = rpc148(nombre, args || {}, uid, coach, yo);
    if (r148 !== undefined) return r148;
    const r149 = rpc149(nombre, args || {}, uid, coach, yo);
    if (r149 !== undefined) return r149;
    const r150 = rpc150(nombre, args || {}, uid, coach);
    if (r150 !== undefined) return r150;
    const r151 = rpc151(nombre, args || {}, uid, coach);
    if (r151 !== undefined) return r151;
    const r152 = rpc152(nombre, args || {}, uid, coach);
    if (r152 !== undefined) return r152;
    const r114 = rpc114(nombre, args || {}, uid, coach, yo);
    if (r114 !== undefined) return r114;
    const r113 = rpc113(nombre, args || {}, uid, coach, yo);
    if (r113 !== undefined) return r113;
    if (nombre === 'comunidad_unirme') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      if (coach) throw new Error('El coach está en la comunidad como coach, no como miembro');
      if (!yo) throw new Error('Solo los atletas del equipo pueden entrar');
      if (yo.estado === 'baja') throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
      if (!comunidadActiva()) throw new Error('La comunidad no está abierta');
      const m = tabla('comunidad_miembros').find((x) => x.atleta_id === yo.id);
      if (m?.bloqueado) throw new Error('Tu coach te ha sacado de la comunidad: habla con él si quieres volver');
      if (args.p_version !== VERSION_COMUNIDAD) throw new Error('El texto que aceptas no es el vigente: recarga la app y vuelve a intentarlo');
      // Como la 028: con las normas vigentes leídas
      if (args.p_normas !== VERSION_NORMAS) throw new Error(args.p_normas === undefined ? 'Para entrar hay que leer antes las normas del equipo: actualiza la app y vuelve a intentarlo' : 'Antes de entrar, lee las normas del equipo vigentes: recarga la app y vuelve a intentarlo');
      const v = limpiarNombre(args.p_nombre);
      const problema = problemaNombre(v, yo.id);
      if (problema) throw new Error(problema);
      const normas = { normas_version: args.p_normas, normas_leidas_en: ahora() };
      // (como la 029: entrado_en, la última vez que entró o volvió; aceptar lo nuevo estando dentro no la cambia)
      if (m) Object.assign(m, { busca_companero: false, perfil_id: uid, nombre: v, version: args.p_version, aceptado_en: ahora(), salido_en: null, nombre_cambiado_en: null, ...normas, entrado_en: m.salido_en ? ahora() : (m.entrado_en || m.creado_en) });
      else tabla('comunidad_miembros').push({ atleta_id: yo.id, perfil_id: uid, nombre: v, version: args.p_version, aceptado_en: ahora(), salido_en: null, sin_ranking: false, bloqueado: false, nombre_cambiado_en: null, creado_en: ahora(), entrado_en: ahora(), ver_entrenando: false, cardio_en_retos: false, ...normas,
        // (113) como los valores por defecto de sus columnas
        pausa_hasta: null, avisos: 'todo', normas_equipo_leidas_en: null, ultima_visita: null,
        // (114) lo que cada uno oculta
        temas_ocultos: [], palabras_silenciadas: [], tarjetas_ocultas: [] });
      return null;
    }
    if (nombre === 'comunidad_salir') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      // (como la 041, revisión: al salir se apaga «Entrenando ahora»)
      for (const m of tabla('comunidad_miembros')) if (m.perfil_id === uid && !m.salido_en) { m.salido_en = ahora(); m.ver_entrenando = false; m.busca_companero = false; Object.assign(m, MUSICA_FUERA); }
      // (053) lo que solo tiene sentido estando dentro se va siempre
      const hoy053 = fechaMadrid();
      db.comunidad_intenciones = tabla('comunidad_intenciones').filter((x) => x.perfil_id !== uid);
      db.comunidad_duelos = tabla('comunidad_duelos').filter((x) => !((x.de === uid || x.para === uid) && sumar(x.semana, 6) >= hoy053));
      for (const x of tabla('comunidad_padrinos')) if ((x.nuevo === uid || x.padrino === uid) && x.hasta >= hoy053 && !x.terminado_en) x.terminado_en = ahora();
      // (114) las listas de espera y las propuestas de reto pendientes
      db.comunidad_evento_espera = tabla('comunidad_evento_espera').filter((x) => x.perfil_id !== uid);
      db.comunidad_retos_propuestas = tabla('comunidad_retos_propuestas').filter((x) => !(x.perfil_id === uid && x.estado === 'pendiente'));
      // (141) sus retos entre amigos (los suyos, para todos), a quién seguía y quién le seguía, su gimnasio y su estado, y sus competiciones por venir
      {
        const suyos = new Set(tabla('comunidad_retos_amigos').filter((r) => r.creado_por === uid).map((r) => r.id));
        db.comunidad_retos_amigos = tabla('comunidad_retos_amigos').filter((r) => !suyos.has(r.id));
        db.comunidad_retos_amigos_miembros = tabla('comunidad_retos_amigos_miembros').filter((k) => !suyos.has(k.reto_id) && k.perfil_id !== uid);
        db.comunidad_seguidos = tabla('comunidad_seguidos').filter((x) => x.quien !== uid && x.a_quien !== uid);
        for (const m of tabla('comunidad_miembros')) if (m.perfil_id === uid) Object.assign(m, { gimnasio: null, estado: null, estado_hasta: null });
        const porVenir = new Set(tabla('comunidad_competiciones').filter((c) => c.perfil_id === uid && c.fecha >= hoy053).map((c) => c.id));
        db.comunidad_competiciones = tabla('comunidad_competiciones').filter((c) => !porVenir.has(c.id));
        db.comunidad_competicion_suerte = tabla('comunidad_competicion_suerte').filter((x) => !porVenir.has(x.competicion_id));
      }
      // (142) si estaba apuntado a un amigo invisible que aún no se ha sorteado, deja de estarlo
      db.comunidad_amigo_apuntados = tabla('comunidad_amigo_apuntados').filter((k) => !(k.perfil_id === uid && !buscar('comunidad_amigo_rondas', k.ronda_id)?.sorteado_en));
      // (145) los clubes en los que había entrado diciendo que lo había conseguido
      db.comunidad_club_miembros = tabla('comunidad_club_miembros').filter((k) => k.perfil_id !== uid);
      // (149) sus compromisos (con sus ánimos) y su «Sé de esto»
      {
        const suyos149 = new Set(tabla('comunidad_compromisos').filter((c) => c.perfil_id === uid).map((c) => c.id));
        db.comunidad_compromisos = tabla('comunidad_compromisos').filter((c) => !suyos149.has(c.id));
        db.comunidad_compromiso_animos = tabla('comunidad_compromiso_animos').filter((k) => !suyos149.has(k.compromiso_id));
        for (const m of tabla('comunidad_miembros')) if (m.perfil_id === uid) m.se_de = null;
      }
      // (150) deja de estar apuntado a la pareja del mes
      db.comunidad_pareja_apuntados = tabla('comunidad_pareja_apuntados').filter((k) => k.perfil_id !== uid);
      // (151) los «a la vez» que abrió (con quién estaba y sus choques) y en los que estaba
      {
        const suyos151 = new Set(tabla('comunidad_juntos').filter((j) => j.creado_por === uid).map((j) => j.id));
        db.comunidad_juntos = tabla('comunidad_juntos').filter((j) => !suyos151.has(j.id));
        db.comunidad_juntos_miembros = tabla('comunidad_juntos_miembros').filter((m) => !suyos151.has(m.sala_id) && m.perfil_id !== uid);
        db.comunidad_juntos_choques = tabla('comunidad_juntos_choques').filter((c) => !suyos151.has(c.sala_id));
      }
      // (152) sus invitaciones (el enlace deja de valer) y, si era ayudante, deja de serlo
      db.comunidad_invitados = tabla('comunidad_invitados').filter((i) => i.perfil_id !== uid);
      db.comunidad_ayudantes = tabla('comunidad_ayudantes').filter((a) => a.perfil_id !== uid);
      let fotos = [];
      if (args.p_borrar && !coach) {
        // (141) todas sus competiciones, la suerte que deseó y sus «me ha servido»
        {
          const suyas = new Set(tabla('comunidad_competiciones').filter((c) => c.perfil_id === uid).map((c) => c.id));
          db.comunidad_competiciones = tabla('comunidad_competiciones').filter((c) => !suyas.has(c.id));
          db.comunidad_competicion_suerte = tabla('comunidad_competicion_suerte').filter((x) => !suyas.has(x.competicion_id) && x.perfil_id !== uid);
          db.comunidad_servido = tabla('comunidad_servido').filter((x) => x.perfil_id !== uid);
          // (142) sus ánimos del amigo invisible, sus parejas y a qué se apuntó
          db.comunidad_amigo_animos = tabla('comunidad_amigo_animos').filter((a) => a.de !== uid && a.para !== uid);
          db.comunidad_amigo_parejas = tabla('comunidad_amigo_parejas').filter((k) => k.de !== uid && k.para !== uid);
          db.comunidad_amigo_apuntados = tabla('comunidad_amigo_apuntados').filter((k) => k.perfil_id !== uid);
          // (147) las quedadas en las que confirmó que estuvo y sus intentos
          db.comunidad_evento_presentes = tabla('comunidad_evento_presentes').filter((p) => p.perfil_id !== uid);
          db.comunidad_evento_intentos = tabla('comunidad_evento_intentos').filter((p) => p.perfil_id !== uid);
          // (149) los ánimos que dio a los compromisos de otros
          db.comunidad_compromiso_animos = tabla('comunidad_compromiso_animos').filter((k) => k.perfil_id !== uid);
          // (150) sus parejas del mes (a quien le tocó, sin nombre) y su cápsula
          db.comunidad_parejas_mes = tabla('comunidad_parejas_mes').filter((k) => k.perfil_id !== uid);
          for (const k of tabla('comunidad_parejas_mes')) if (k.pareja_id === uid) k.pareja_id = null;
          db.comunidad_capsulas = tabla('comunidad_capsulas').filter((k) => k.perfil_id !== uid);
          // (151) los choques de mano que dio y recibió
          db.comunidad_juntos_choques = tabla('comunidad_juntos_choques').filter((c) => c.de !== uid && c.para !== uid);
          // (152) lo que hizo como ayudante (lo que ocultó sigue oculto)
          db.comunidad_ayudante_acciones = tabla('comunidad_ayudante_acciones').filter((a) => a.perfil_id !== uid);
          db.comunidad_ayudante_ocultos = tabla('comunidad_ayudante_ocultos').filter((o) => o.por !== uid);
          // (143) sus respuestas a la pregunta del día, sus gracias (dadas y recibidas) y qué meses contestó el pulso
          db.comunidad_dia_respuestas = tabla('comunidad_dia_respuestas').filter((r) => r.perfil_id !== uid);
          db.comunidad_gracias = tabla('comunidad_gracias').filter((g) => g.de !== uid && g.para !== uid);
          db.comunidad_pulso_hecho = tabla('comunidad_pulso_hecho').filter((h) => h.perfil_id !== uid);
        }
        db.comunidad_duelos = tabla('comunidad_duelos').filter((x) => x.de !== uid && x.para !== uid);
        db.comunidad_padrinos = tabla('comunidad_padrinos').filter((x) => x.nuevo !== uid && x.padrino !== uid);
        db.comunidad_votos_semana = tabla('comunidad_votos_semana').filter((x) => x.de !== uid && x.para !== uid);
        for (const e of tabla('comunidad_eventos')) if (e.creado_por === uid && Date.parse(e.empieza_en) > Date.now() && !e.cancelado_en) e.cancelado_en = ahora();
        // (043: también las de varias fotos, y lo que ha guardado)
        fotos = [...new Set(tabla('comunidad_posts').filter((x) => x.autor_id === uid).flatMap((x) => (Array.isArray(x.fotos) && x.fotos.length ? x.fotos : [x.foto_ruta]))
          // (113) y sus notas de voz (de sus preguntas y sus comentarios), del mismo bucket
          .concat(tabla('comunidad_posts').filter((x) => x.autor_id === uid).map((x) => x.audio_ruta), tabla('comunidad_comentarios').filter((k) => k.autor_id === uid).flatMap((k) => [k.audio_ruta, k.foto_ruta]))
          .filter((r) => r && !tabla('comunidad_reportes').some((k) => usaCopia(k, r) && !k.resuelto_en)))];
        // (113) sus bloqueos, lo que seguía y los avisos del coach que vio
        db.comunidad_bloqueos = tabla('comunidad_bloqueos').filter((x) => x.quien !== uid);
        db.comunidad_seguimientos = tabla('comunidad_seguimientos').filter((x) => x.perfil_id !== uid);
        db.comunidad_lecturas = tabla('comunidad_lecturas').filter((x) => x.perfil_id !== uid);
        // (114) a quién silenció, sus «A mí también» y sus propuestas de reto
        db.comunidad_silenciados = tabla('comunidad_silenciados').filter((x) => x.quien !== uid);
        db.comunidad_amitambien = tabla('comunidad_amitambien').filter((x) => x.perfil_id !== uid);
        db.comunidad_retos_propuestas = tabla('comunidad_retos_propuestas').filter((x) => x.perfil_id !== uid);
        db.comunidad_guardados = tabla('comunidad_guardados').filter((x) => x.perfil_id !== uid);
        const iba114 = [...new Set(tabla('comunidad_evento_asistentes').filter((x) => x.perfil_id === uid && x.va).map((x) => x.evento_id))];
        db.comunidad_evento_asistentes = tabla('comunidad_evento_asistentes').filter((x) => x.perfil_id !== uid); // (044)
        for (const id of iba114) promoverEspera(id); // (114) sus plazas, para quien espera
        db.comunidad_reacciones = tabla('comunidad_reacciones').filter((x) => x.autor_id !== uid);
        // (029) también sus votos y los ánimos que ha mandado
        db.comunidad_votos = tabla('comunidad_votos').filter((x) => x.autor_id !== uid);
        db.comunidad_animos = tabla('comunidad_animos').filter((x) => x.de !== uid && x.para !== uid);
        // (como la 041: también sus 💪 a comentarios y las bienvenidas, dadas y recibidas)
        db.comunidad_comentario_reacciones = tabla('comunidad_comentario_reacciones').filter((x) => x.autor_id !== uid);
        db.comunidad_bienvenidas = tabla('comunidad_bienvenidas').filter((x) => x.de !== uid && x.para !== uid);
        borrarCascada('comunidad_comentarios', tabla('comunidad_comentarios').filter((x) => x.autor_id === uid).map((x) => x.id));
        borrarCascada('comunidad_posts', tabla('comunidad_posts').filter((x) => x.autor_id === uid).map((x) => x.id));
      }
      // (como la 042: salir termina sus parejas)
      db.comunidad_companeros = tabla('comunidad_companeros').filter((c) => c.de !== uid && c.para !== uid);
      return fotos;
    }
    if (nombre === 'comunidad_ajustar') {
      if (!soyMiembro()) throw new Error('No estás en la comunidad');
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en);
      if (args.p_nombre != null) {
        const v = limpiarNombre(args.p_nombre);
        if (v !== m.nombre) {
          if (m.nombre_cambiado_en && Date.parse(m.nombre_cambiado_en) > Date.now() - 864e5) throw new Error('Ya has cambiado tu nombre hoy: podrás volver a hacerlo mañana');
          const problema = problemaNombre(v, m.atleta_id);
          if (problema) throw new Error(problema);
          Object.assign(m, { nombre: v, nombre_cambiado_en: ahora() });
        }
      }
      if (args.p_sin_ranking != null) { if (args.p_sin_ranking && !m.sin_ranking) m.busca_companero = false; m.sin_ranking = !!args.p_sin_ranking; }   // (070, revisión)
      return null;
    }
    if (nombre === 'comunidad_expulsar') {
      if (!esCoach()) throw new Error('Solo el coach puede sacar a alguien de la comunidad');
      const m = tabla('comunidad_miembros').find((x) => x.atleta_id === args.p_atleta);
      if (!m) throw new Error('Ese atleta no ha entrado en la comunidad');
      if (args.p_bloquear !== false) Object.assign(m, { salido_en: m.salido_en || ahora(), bloqueado: true, ver_entrenando: false }, m.salido_en ? {} : MUSICA_FUERA);
      else m.bloqueado = false;
      // (como la 042: que el coach le saque termina sus parejas de racha)
      if (args.p_bloquear !== false) db.comunidad_companeros = tabla('comunidad_companeros').filter((c) => c.de !== m.perfil_id && c.para !== m.perfil_id);
      return null;
    }
    if (nombre === 'comunidad_moderar' || nombre === 'comunidad_moderar_comentario') {
      if (!esCoach()) throw new Error('Fijar u ocultar es cosa del coach');
      const x = nombre === 'comunidad_moderar' ? buscar('comunidad_posts', args.p_post) : buscar('comunidad_comentarios', args.p_comentario);
      if (!x) throw new Error('Ya no está');
      if (nombre === 'comunidad_moderar') {
        const nueva = { ...x, fijada: args.p_fijada ?? x.fijada, oculta: args.p_oculta ?? x.oculta };
        comprobarChecks('comunidad_posts', nueva);
        Object.assign(x, { fijada: nueva.fijada, oculta: nueva.oculta });
      } else if (args.p_oculto != null) x.oculto = !!args.p_oculto;
      return null;
    }
    if (nombre === 'comunidad_personas') {
      if (!veComunidad()) return [];
      return [
        ...tabla('perfiles').filter((p) => p.rol === 'coach').map((p) => ({ perfil_id: p.id, nombre: String(p.nombre || '').trim() || 'Coach', foto: p.foto || null, coach: true })),
        ...tabla('comunidad_miembros').filter(miembroVisto).map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, foto: perfilDe(m.perfil_id)?.foto || null, coach: false })),
      ];
    }
    if (nombre === 'comunidad_reaccionar') {
      if (!veComunidad()) throw new Error('Para reaccionar tienes que estar en la comunidad');
      if (!postVisible(args.p_post)) throw new Error('Esa publicación ya no está');
      if (args.p_tipo != null && !REACCIONES_TODAS.some(([k]) => k === args.p_tipo)) throw new Error('Esa reacción no existe'); // (las seis de la 045)
      const ya = tabla('comunidad_reacciones').find((x) => x.post_id === args.p_post && x.autor_id === uid);
      if (args.p_tipo == null || ya?.tipo === args.p_tipo) { db.comunidad_reacciones = tabla('comunidad_reacciones').filter((x) => x !== ya); return null; }
      if (ya) Object.assign(ya, { tipo: args.p_tipo, creado_en: ahora() });
      else tabla('comunidad_reacciones').push({ post_id: args.p_post, autor_id: uid, atleta_id: coach ? null : yo?.id || null, tipo: args.p_tipo, creado_en: ahora() });
      return args.p_tipo;
    }
    if (nombre === 'comunidad_avisar_coach') {
      if (!soyMiembro()) throw new Error('Para avisar al coach tienes que estar en la comunidad');
      let c = null, x = null;
      if (args.p_comentario) {
        c = buscar('comunidad_comentarios', args.p_comentario);
        if (!c || !VISIBLE.comunidad_comentarios(c)) throw new Error('Ese comentario ya no está');
        x = buscar('comunidad_posts', c.post_id);
      } else {
        x = args.p_post && buscar('comunidad_posts', args.p_post);
        if (!x || !postVisible(x.id)) throw new Error('Esa publicación ya no está');
      }
      const motivo = String(args.p_motivo || '').trim() || null;
      if (motivo && motivo.length > 300) throw new Error('El motivo, hasta 300 letras');
      const ya = tabla('comunidad_reportes').find((r) => r.autor_id === uid && r.post_id === x.id && (r.comentario_id || null) === (args.p_comentario || null) && !r.resuelto_en);
      if (ya) return ya.id;
      gastarCupo('reporte');
      const de = c || x;
      const r = {
        id: uuid(), post_id: x.id, comentario_id: c?.id || null, autor_id: uid, motivo, creado_en: ahora(), resuelto_en: null, de_comentario: !!c,
        copia_tipo: c ? 'comentario' : x.tipo, copia_texto: c ? c.texto : x.tipo === 'entreno' ? ['Entreno compartido', x.resumen?.nombre, x.texto].filter(Boolean).join(': ')
          : x.tipo === 'logro' ? ['Logro', x.resumen?.titulo, x.texto].filter(Boolean).join(': ')
            // (114) una receta compartida, con su nombre; un comentario con foto guarda su foto
            : x.tipo === 'receta' ? ['Receta', x.resumen?.nombre, x.texto].filter(Boolean).join(': ') : x.texto,
        copia_foto: c ? c.foto_ruta || null : x.foto_ruta, copia_fotos: c ? null : x.fotos || null, copia_autor_id: de.autor_id, copia_autor_nombre: nombreDe(de.autor_id), copia_atleta_id: de.atleta_id, copia_creado_en: de.creado_en,
      };
      tabla('comunidad_reportes').push(r);
      return r.id;
    }
    if (nombre === 'comunidad_retos_progreso') {
      if (!veComunidad()) return [];
      const ms = tabla('comunidad_miembros').filter((m) => miembroVisto(m) && (!m.sin_ranking || m.perfil_id === uid));
      // (como la 042: lo que cuenta cada reto; en uno de cardio, solo quien cuenta sus minutos; por equipos, los de algún equipo)
      return tabla('comunidad_retos').flatMap((r) => ms.filter((m) => m.perfil_id === uid || (((r.medida || 'sesiones') !== 'cardio' || m.cardio_en_retos) && (r.modo !== 'equipos' || equipoDe(r, m.atleta_id) != null)))
        .map((m) => ({ reto_id: r.id, perfil_id: m.perfil_id, nombre: m.nombre, objetivo: r.objetivo, yo: m.perfil_id === uid, hechas: valorReto(r, m.atleta_id) })));
    }
    // Como la 042: los equipos de los retos por equipos, repartirlos, las sesiones recientes y los minutos de cardio
    if (nombre === 'comunidad_retos_equipos') {
      if (!uid || !veComunidad()) return [];
      return tabla('comunidad_retos').filter((r) => r.modo === 'equipos').flatMap((r) => [0, 1].map((e) => ({
        reto_id: r.id, equipo: e, nombre: r.equipos?.[e] || null, total: totalEquipo(r, e),
        personas: dentroTodos().filter((m) => equipoDe(r, m.atleta_id) === e && (esCoach() || !m.sin_ranking || m.perfil_id === uid))
          .sort((a, b2) => a.nombre.localeCompare(b2.nombre)).map((m) => m.perfil_id),
      })));
    }
    if (nombre === 'comunidad_reto_equipos_guardar') {
      if (!esCoach()) throw new Error('Solo el coach reparte los equipos');
      const r = buscar('comunidad_retos', args.p_reto);
      if (!r || r.modo !== 'equipos') throw new Error('Ese reto no es por equipos');
      const a = args.p_equipo_a || [], b2 = args.p_equipo_b || [];
      if (a.some((x) => b2.includes(x))) throw new Error('Una persona no puede estar en los dos equipos');
      db.comunidad_reto_equipos = tabla('comunidad_reto_equipos').filter((x) => x.reto_id !== r.id);
      const filas = [[a, 0], [b2, 1]].flatMap(([lista, equipo]) => dentroTodos().filter((m) => lista.includes(m.perfil_id)).map((m) => ({ reto_id: r.id, atleta_id: m.atleta_id, perfil_id: m.perfil_id, equipo })));
      tabla('comunidad_reto_equipos').push(...filas);
      return filas.length;
    }
    if (nombre === 'comunidad_sesiones_recientes') {
      if (!esCoach()) return [];
      const desde = sumar(fechaMadrid(), -27);
      return dentroTodos().map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, sesiones: hechasEntre(m.atleta_id, desde, fechaMadrid()) })).sort((a, b2) => a.nombre.localeCompare(b2.nombre));
    }
    if (nombre === 'comunidad_cardio_en_retos') {
      if (!soyMiembro()) throw new Error('No estás en la comunidad');
      tabla('comunidad_miembros').find((x) => x.perfil_id === uid).cardio_en_retos = !!args.p_contar;
      return !!args.p_contar;
    }
    // Como la 042: compañeros de racha
    if (nombre === 'comunidad_invitar_companero') {
      if (!uid || !soyMiembro()) throw new Error('Para tener compañeros de racha tienes que estar en la comunidad');
      if (!args.p_perfil || args.p_perfil === uid) throw new Error('Tu compañero de racha tiene que ser otra persona del equipo');
      const m = dentroTodos().find((x) => x.perfil_id === args.p_perfil);
      if (!m) throw new Error('Esa persona ya no está en el equipo');
      if (tabla('comunidad_companeros').some((c) => (c.de === uid && c.para === m.perfil_id) || (c.para === uid && c.de === m.perfil_id))) throw new Error('Ya sois compañeros de racha (o hay una invitación pendiente)');
      if (companerosOcupados(uid) >= 3) throw new Error('Puedes tener hasta 3 compañeros de racha (contando las invitaciones que has mandado)');
      if (companerosOcupados(m.perfil_id) >= 3) throw new Error('Esa persona ya tiene 3 compañeros de racha');
      gastarCupo('animo');
      const c = { id: uuid(), de: uid, para: m.perfil_id, de_atleta_id: yo?.id || null, para_atleta_id: m.atleta_id, estado: 'pendiente', creado_en: ahora(), aceptado_en: null };
      tabla('comunidad_companeros').push(c);
      return c.id;
    }
    if (nombre === 'comunidad_responder_companero') {
      if (!uid || !soyMiembro()) throw new Error('Para tener compañeros de racha tienes que estar en la comunidad');
      const c = tabla('comunidad_companeros').find((x) => x.id === args.p_id && x.para === uid && x.estado === 'pendiente' && esMiembro(x.de));
      if (!c) throw new Error('Esa invitación ya no está');
      if (!args.p_aceptar) { db.comunidad_companeros = tabla('comunidad_companeros').filter((x) => x !== c); return false; }
      if (companerosOcupados(uid) >= 3) throw new Error('Ya tienes 3 compañeros de racha: termina con alguno antes de aceptar');
      if (companerosOcupados(c.de) > 3) throw new Error('Esa persona ya tiene 3 compañeros de racha');
      Object.assign(c, { estado: 'aceptada', aceptado_en: ahora() });
      return true;
    }
    if (nombre === 'comunidad_dejar_companero') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      const c = tabla('comunidad_companeros').find((x) => x.id === args.p_id && (x.de === uid || x.para === uid));
      if (!c) throw new Error('Esa pareja ya no está');
      db.comunidad_companeros = tabla('comunidad_companeros').filter((x) => x !== c);
      return null;
    }
    if (nombre === 'comunidad_companeros') {
      if (!uid || !veComunidad()) return [];
      const quien = args.p_perfil || uid;
      const y = dentroTodos().find((x) => x.perfil_id === quien);
      if (!y) return [];
      return tabla('comunidad_companeros').filter((c) => c.de === quien || c.para === quien).flatMap((c) => {
        const o = dentroTodos().find((x) => x.perfil_id === otroDe(c, quien));
        const mia = c.de === uid || c.para === uid;
        if (!o || (c.estado !== 'aceptada' && !mia) || !(esCoach() || mia || (!y.sin_ranking && !o.sin_ranking))) return [];
        const ok = c.estado === 'aceptada';
        return [{ id: c.id, perfil_id: o.perfil_id, nombre: o.nombre, foto: perfilDe(o.perfil_id)?.foto || null, estado: c.estado, invito: c.de === quien,
          racha: ok ? rachasPareja(y.atleta_id, o.atleta_id, fechaMadrid(new Date(c.aceptado_en))).racha : null,
          mi_semana: ok && (esCoach() || mia) ? semanaCompleta(y.atleta_id) : null, su_semana: ok && (esCoach() || mia) ? semanaCompleta(o.atleta_id) : null, creado_en: c.creado_en }];
      }).sort((a, b2) => a.estado.localeCompare(b2.estado) || a.nombre.localeCompare(b2.nombre));
    }
    // (072) lo que suena en el equipo, el reto musical del mes y la lista de los compañeros de racha
    const puedeMusica = () => soyMiembro() && !tabla('comunidad_miembros').some((k) => k.perfil_id === uid && k.silenciado_hasta && k.silenciado_hasta > ahora());
    const urlMusicaOk = (u) => !!u && u.length <= 300 && urlMusica(u) && !/^https:\/\/[^/]+\/?$/.test(u);
    const mesM = () => fechaMadrid().slice(0, 7);
    if (nombre === 'comunidad_cancion_guardar') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      const v = String(args.p_url ?? '').trim() || null;
      if (v && !puedeMusica()) throw Object.assign(new Error('Ahora no puedes compartir en el equipo'), { code: '42501' });
      if (v && !urlMusicaOk(v)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en);
      if (m) Object.assign(m, { cancion_url: v, cancion_en: v ? ahora() : null });
      persistirYa();
      return null;
    }
    if (nombre === 'comunidad_canciones') {
      if (!uid || !veComunidad()) return [];
      return dentroTodos().filter((m) => m.cancion_url).sort((a, b2) => String(b2.cancion_en).localeCompare(String(a.cancion_en))).slice(0, 60)
        .map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, url: m.cancion_url, en: m.cancion_en, yo: m.perfil_id === uid }));
    }
    if (nombre === 'musica_reto_guardar') {
      if (!esCoach()) throw new Error('Solo el coach');
      if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(args.p_mes || ''))) throw new Error('Mes no válido');
      const t = String(args.p_tema ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim();
      db.musica_retos = tabla('musica_retos').filter((x) => x.mes !== args.p_mes);
      if (t) { if (t.length < 3 || t.length > 80) throw new Error('El tema, de 3 a 80 caracteres'); tabla('musica_retos').push({ mes: args.p_mes, tema: t, creado_en: ahora() }); }
      persistirYa();
      return null;
    }
    if (nombre === 'comunidad_reto_musical') {
      if (!uid || !veComunidad()) return null;
      const mes = mesM(), r = tabla('musica_retos').find((x) => x.mes === mes);
      if (!r) return null;
      const yo = tabla('comunidad_miembros').find((x) => x.perfil_id === uid);
      return { mes, tema: r.tema, mi_voto: yo?.reto_voto_mes === mes ? yo.reto_voto : null,
        canciones: dentroTodos().filter((m) => m.reto_mes === mes).map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, url: m.reto_cancion_url,
          votos: tabla('comunidad_miembros').filter((o) => o.reto_voto === m.perfil_id && o.reto_voto_mes === mes && !o.salido_en).length, yo: m.perfil_id === uid }))
          .sort((a, b2) => b2.votos - a.votos || a.nombre.localeCompare(b2.nombre)) };
    }
    if (nombre === 'comunidad_reto_cancion') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      const v = String(args.p_url ?? '').trim() || null, mes = mesM();
      if (v && !puedeMusica()) throw Object.assign(new Error('Ahora no puedes compartir en el equipo'), { code: '42501' });
      if (v && !tabla('musica_retos').some((x) => x.mes === mes)) throw new Error('Este mes no hay reto musical');
      if (v && !urlMusicaOk(v)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en);
      if (m) Object.assign(m, { reto_cancion_url: v, reto_mes: v ? mes : null });
      if (!v) for (const o of tabla('comunidad_miembros')) if (o.reto_voto === uid && o.reto_voto_mes === mes) Object.assign(o, { reto_voto: null, reto_voto_mes: null });
      persistirYa();
      return null;
    }
    if (nombre === 'comunidad_reto_votar') {
      if (!uid || !soyMiembro()) throw Object.assign(new Error('Solo estando dentro de la comunidad'), { code: '42501' });
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid && !x.salido_en), mes = mesM();
      if (!args.p_perfil) { Object.assign(m, { reto_voto: null, reto_voto_mes: null }); persistirYa(); return null; }
      if (args.p_perfil === uid) throw new Error('A la tuya no te puedes votar');
      if (!dentroTodos().some((o) => o.perfil_id === args.p_perfil && o.reto_mes === mes)) throw new Error('Esa canción ya no está en el reto');
      Object.assign(m, { reto_voto: args.p_perfil, reto_voto_mes: mes });
      persistirYa();
      return null;
    }
    if (nombre === 'comunidad_listas_companeros') {
      if (!uid) return [];
      return tabla('comunidad_companeros').filter((c) => c.estado === 'aceptada' && (c.de === uid || c.para === uid)).sort((a, b2) => String(a.aceptado_en).localeCompare(String(b2.aceptado_en)))
        .map((c) => ({ id: c.id, otro: tabla('comunidad_miembros').find((m) => m.perfil_id === otroDe(c, uid) && !m.salido_en)?.nombre || 'Tu compañero', url: c.lista_url ?? null }));
    }
    if (nombre === 'comunidad_companero_lista') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      const v = String(args.p_url ?? '').trim() || null;
      if (v && !urlMusicaOk(v)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      const c = tabla('comunidad_companeros').find((x) => x.id === args.p_id && (x.de === uid || x.para === uid) && x.estado === 'aceptada');
      if (!c) throw new Error('Esa pareja no es tuya');
      c.lista_url = v;
      persistirYa();
      return null;
    }
    if (nombre === 'comunidad_insignias') {
      if (!uid || !veComunidad()) return [];
      return dentroTodos().filter((m) => !args.p_perfil || m.perfil_id === args.p_perfil).flatMap((m) => insigniasDe(m)
        .filter(([, v, meta]) => esCoach() || m.perfil_id === uid || (!m.sin_ranking && v >= meta))
        .map(([clave, v, meta]) => ({ perfil_id: m.perfil_id, clave, valor: Math.min(v, meta), meta })));
    }
    // Como la 029: el total del equipo en cada reto (sin quien no sale en el ranking)
    if (nombre === 'comunidad_retos_totales') {
      if (!veComunidad()) return [];
      return tabla('comunidad_retos').map((r) => ({ reto_id: r.id, modo: r.modo || 'individual', total: totalReto(r) }));
    }
    // Como la 043: guardar, buscar, la mejor respuesta y las preguntas frecuentes
    if (nombre === 'comunidad_guardar') {
      if (!uid || !veComunidad()) throw new Error('Para guardar publicaciones tienes que estar en la comunidad');
      if (args.p_guardar === false) { db.comunidad_guardados = tabla('comunidad_guardados').filter((x) => !(x.perfil_id === uid && x.post_id === args.p_post)); return false; }
      if (!postVisible(args.p_post)) throw new Error('Esa publicación ya no está');
      if (!tabla('comunidad_guardados').some((x) => x.perfil_id === uid && x.post_id === args.p_post)) tabla('comunidad_guardados').push({ perfil_id: uid, post_id: args.p_post, creado_en: ahora() });
      return true;
    }
    if (nombre === 'comunidad_buscar') {
      const t = String(args.p_texto ?? '').trim();
      if (!uid || !veComunidad() || t.length < 2 || t.length > 100) return [];
      const q = normal(t);
      return tabla('comunidad_posts').filter((x) => postVisible(x.id) && (!args.p_antes || x.creado_en < args.p_antes)
        && normal([x.texto, x.resumen?.nombre, x.resumen?.titulo, nombreDe(x.autor_id)].filter(Boolean).join(' ')).includes(q))
        .sort((a, b2) => (a.creado_en < b2.creado_en ? 1 : -1)).slice(0, Math.min(101, Math.max(1, Number(args.p_limite) || 20))).map((x) => ({ id: x.id, creado_en: x.creado_en }));
    }
    if (nombre === 'comunidad_mejor_respuesta') {
      if (!uid) throw new Error('Necesitas iniciar sesión');
      const x = postVisible(args.p_post) ? buscar('comunidad_posts', args.p_post) : null;
      if (!x) throw new Error('Esa publicación ya no está');
      if (!(coach || (x.autor_id === uid && soyMiembro()))) throw new Error('La mejor respuesta la elige quien ha publicado (o el coach)');
      if (args.p_comentario) {
        const k = buscar('comunidad_comentarios', args.p_comentario);
        if (!k || k.post_id !== x.id || k.oculto || !comentarioEquipoVisible(k.id)) throw new Error('Ese comentario ya no está');
        if (k.autor_id === x.autor_id) throw new Error('La mejor respuesta tiene que ser de otra persona');
      }
      x.mejor_comentario = args.p_comentario || null;
      return x.mejor_comentario;
    }
    if (nombre === 'comunidad_guardar_pregunta') {
      if (!coach) throw new Error('Las preguntas frecuentes las guarda el coach');
      const x = buscar('comunidad_posts', args.p_post);
      if (!x) throw new Error('Esa publicación ya no está');
      if (x.tema !== 'pregunta') throw new Error('Solo las preguntas para el coach se guardan como preguntas frecuentes');
      const k = buscar('comunidad_comentarios', args.p_comentario);
      if (!k || k.post_id !== x.id || perfilDe(k.autor_id)?.rol !== 'coach') throw new Error('La respuesta tiene que ser un comentario tuyo en esa pregunta');
      const pregunta = String(args.p_pregunta ?? '').trim() || x.texto, respuesta = String(args.p_respuesta ?? '').trim() || k.texto;
      if (!pregunta || !textoCorto(pregunta, 2000)) throw new Error('Escribe la pregunta (hasta 2000 letras)');
      if (!textoCorto(respuesta, 2000)) throw new Error('Escribe la respuesta (hasta 2000 letras)');
      let q = tabla('comunidad_preguntas').find((y) => y.post_id === x.id);
      if (q) Object.assign(q, { comentario_id: k.id, pregunta, respuesta, actualizado_en: ahora() });
      else { q = { id: uuid(), post_id: x.id, comentario_id: k.id, pregunta, respuesta, creado_en: ahora(), actualizado_en: ahora() }; tabla('comunidad_preguntas').push(q); }
      x.mejor_comentario = k.id;
      return q.id;
    }
    // Como la 044: eventos, lo programado, el atleta de la semana, la moderación y el panel
    if (nombre === 'comunidad_evento_responder') {
      if (!uid || !soyMiembro()) throw new Error('Para apuntarte tienes que estar en la comunidad');
      const e = buscar('comunidad_eventos', args.p_evento);
      if (!e) throw new Error('Ese evento ya no está');
      if (e.cancelado_en) throw new Error('Ese evento está cancelado');
      if (Date.parse(e.empieza_en) <= Date.now()) throw new Error('Ese evento ya ha empezado');
      const resto = tabla('comunidad_evento_asistentes').filter((x) => !(x.evento_id === e.id && x.perfil_id === uid));
      // (114) quien deja su plaza la pasa al primero de la lista de espera; quien se apunta deja de esperar
      const iba = tabla('comunidad_evento_asistentes').some((x) => x.evento_id === e.id && x.perfil_id === uid && x.va);
      if (args.p_va == null) { db.comunidad_evento_asistentes = resto; if (iba) promoverEspera(e.id); return null; }
      if (args.p_va && e.plazas != null && resto.filter((x) => x.evento_id === e.id && x.va && esMiembro(x.perfil_id)).length >= e.plazas) throw new Error('No quedan plazas');
      db.comunidad_evento_asistentes = [...resto, { evento_id: e.id, perfil_id: uid, atleta_id: yo?.id || null, va: !!args.p_va, creado_en: ahora() }];
      if (args.p_va) db.comunidad_evento_espera = tabla('comunidad_evento_espera').filter((x) => !(x.evento_id === e.id && x.perfil_id === uid));
      else if (iba) promoverEspera(e.id);
      return !!args.p_va;
    }
    if (nombre === 'comunidad_programado_cambiar') {
      if (!coach) throw new Error('Lo programado lo cambia el coach');
      const x = buscar('comunidad_posts', args.p_post);
      if (!x) throw new Error('Esa publicación ya no está');
      if (!x.publicar_en || Date.parse(x.publicar_en) <= Date.now()) throw new Error('Ya se ha publicado: no se puede cambiar');
      const texto = String(args.p_texto ?? '').trim() || x.texto;
      let cuando = args.p_publicar_en && Date.parse(args.p_publicar_en) > Date.now() + 30000 ? new Date(Date.parse(args.p_publicar_en)).toISOString() : ahora();
      if (Date.parse(cuando) > Date.now() + 90 * 864e5) throw new Error('Como mucho a 90 días vista');
      if (x.tipo === 'encuesta' && x.encuesta?.cierre && Date.parse(x.encuesta.cierre) <= Date.parse(cuando) + 5 * 60000) throw new Error('El cierre de la encuesta, después de publicarla');
      comprobarChecks('comunidad_posts', { ...x, texto });
      Object.assign(x, { texto, publicar_en: cuando, creado_en: cuando });
      return cuando;
    }
    if (nombre === 'comunidad_destacar') {
      if (!coach) throw new Error('El atleta de la semana lo elige el coach');
      const motivo = String(args.p_motivo ?? '').replace(/\s+/g, ' ').trim();
      if (!motivo || motivo.length > MAX_MOTIVO_DESTACADO || !textoVisible(motivo)) throw new Error('Escribe por qué, en una línea (hasta 140 letras)');
      const m = dentroTodos().find((x) => x.perfil_id === args.p_perfil);
      if (!m) throw new Error('Esa persona no está en la comunidad');
      if (m.sin_ranking) throw new Error('Ha elegido no salir en el ranking: elige a otra persona');
      for (const d of tabla('comunidad_destacados')) if (Date.parse(d.hasta) > Date.now()) d.hasta = new Date(Math.max(Date.parse(d.desde), Date.now())).toISOString();
      const d = { id: uuid(), perfil_id: m.perfil_id, atleta_id: m.atleta_id, motivo, desde: ahora(), hasta: new Date(Date.now() + 7 * 864e5).toISOString(), creado_en: ahora() };
      tabla('comunidad_destacados').push(d);
      return d.id;
    }
    if (nombre === 'comunidad_destacado_quitar') {
      if (!coach) throw new Error('El atleta de la semana lo elige el coach');
      for (const d of tabla('comunidad_destacados')) if (Date.parse(d.hasta) > Date.now()) d.hasta = new Date(Math.max(Date.parse(d.desde), Date.now())).toISOString();
      return null;
    }
    if (nombre === 'comunidad_silenciar') {
      if (!coach) throw new Error('Silenciar es cosa del coach');
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === args.p_perfil);
      if (!m) throw new Error('Esa persona no ha entrado en la comunidad');
      const h = Number(args.p_horas) || 0;
      m.silenciado_hasta = h > 0 ? new Date(Date.now() + Math.min(h, 24 * 30) * 3600e3).toISOString() : null;
      return m.silenciado_hasta;
    }
    if (nombre === 'comunidad_moderacion_guardar') {
      if (!coach) throw new Error('La moderación es cosa del coach');
      const palabras = palabrasDeTexto((args.p_palabras || []).join('\n'));
      if (palabras.length > 100) throw new Error('Hasta 100 palabras, de 2 a 40 letras cada una');
      const lento = Number(args.p_lento) || 0;
      if (lento < 0 || lento > 1440) throw new Error('El modo lento, de 0 a 1440 minutos');
      let m = tabla('comunidad_moderacion').find((x) => x.id === true);
      if (!m) { m = { id: true }; tabla('comunidad_moderacion').push(m); }
      Object.assign(m, { palabras, lento_min: lento, actualizado_en: ahora() });
      return null;
    }
    if (nombre === 'comunidad_aprobar') {
      if (!coach) throw new Error('Aprobar es cosa del coach');
      const x = args.p_comentario ? buscar('comunidad_comentarios', args.p_comentario) : buscar('comunidad_posts', args.p_post);
      if (!x) throw new Error('Ya no está');
      if (args.p_comentario) x.retenido = false; else x.retenida = false;
      return null;
    }
    if (nombre === 'comunidad_panel') {
      if (!coach) throw new Error('El panel de la comunidad es del coach');
      const lunes = lunesHoy();
      const desde = Date.now() - 35 * 864e5;
      const act = [...tabla('comunidad_posts').filter((x) => x.atleta_id && x.tipo !== 'aniversario').map((x) => [x.autor_id, x.creado_en, 'p']),
        ...tabla('comunidad_comentarios').filter((x) => x.atleta_id).map((x) => [x.autor_id, x.creado_en, 'c']),
        ...tabla('comunidad_reacciones').filter((x) => x.atleta_id).map((x) => [x.autor_id, x.creado_en, 'r'])]
        .filter(([, c]) => Date.parse(c) >= desde && Date.parse(c) <= Date.now());
      const enSemana = (l) => act.filter(([, c]) => { const d = fechaMadrid(new Date(c)); return d >= l && d <= sumar(l, 6); });
      const dentro = dentroTodos();
      const ultimaDe = (pid) => [...tabla('comunidad_posts').filter((x) => x.tipo !== 'aniversario'), ...tabla('comunidad_comentarios'), ...tabla('comunidad_reacciones')].filter((x) => x.autor_id === pid).map((x) => x.creado_en).sort().at(-1) || null;
      const hace28 = Date.now() - 28 * 864e5, hace30 = Date.now() - 30 * 864e5;
      return {
        semanas: [3, 2, 1, 0].map((i) => { const l = sumar(lunes, -7 * i); const a = enSemana(l); return { lunes: l, activos: new Set(a.map(([pid]) => pid)).size, publicaciones: a.filter((x) => x[2] === 'p').length, reacciones: a.filter((x) => x[2] === 'r').length, comentarios: a.filter((x) => x[2] === 'c').length }; }),
        miembros: dentro.length,
        nunca: tabla('atletas').filter((a) => a.perfil_id && a.estado !== 'baja' && perfilDe(a.perfil_id)?.rol !== 'coach' && !tabla('comunidad_miembros').some((m) => m.atleta_id === a.id))
          .map((a) => ({ atleta_id: a.id, nombre: a.nombre })).sort((a, b2) => a.nombre.localeCompare(b2.nombre)),
        inactivos: dentro.filter((m) => !(ultimaDe(m.perfil_id) && Date.parse(ultimaDe(m.perfil_id)) > hace30))
          .map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, sin_ranking: !!m.sin_ranking, ultima: ultimaDe(m.perfil_id) })).sort((a, b2) => a.nombre.localeCompare(b2.nombre)),
        reportes: tabla('comunidad_reportes').filter((r) => !r.resuelto_en).length,
        retenidos: tabla('comunidad_posts').filter((x) => x.retenida).length + tabla('comunidad_comentarios').filter((x) => x.retenido).length,
        activos: dentro.map((m) => { const a = act.filter(([pid, c]) => pid === m.perfil_id && Date.parse(c) > hace28); const n = (k) => a.filter((x) => x[2] === k).length;
          return { perfil_id: m.perfil_id, nombre: m.nombre, sin_ranking: !!m.sin_ranking, publicaciones: n('p'), comentarios: n('c'), reacciones: n('r'), total: a.length }; })
          .filter((x) => x.total > 0).sort((a, b2) => b2.total - a.total || a.nombre.localeCompare(b2.nombre)).slice(0, 5),
      };
    }
    // Como la 045: «<Mes> en el equipo» (solo recuentos; sin quien no sale en el ranking ni quien ya no está; lo oculto, lo retenido y
    // lo programado no cuenta) y los hitos del equipo
    if (nombre === 'comunidad_mes_equipo') {
      if (!uid || !veComunidad()) return null;
      const hoy = fechaMadrid();
      const dia = args.p_mes || sumar(hoy, -Number(hoy.slice(8, 10)));
      const desde = `${dia.slice(0, 7)}-01`, hasta = ultimoDia(dia.slice(0, 7));
      if (desde > hoy) return null;
      const cuentan = dentroTodos().filter((m) => !m.sin_ranking);
      const enMes = (iso) => { const d = fechaMadrid(new Date(iso)); return d >= desde && d <= hasta; };
      const sigue = (pid) => perfilDe(pid)?.rol === 'coach' || dentroTodos().some((m) => m.perfil_id === pid);
      const cuenta = (pid) => perfilDe(pid)?.rol === 'coach' || cuentan.some((m) => m.perfil_id === pid);
      const aLaVista = (x) => !!x && !x.oculta && !x.retenida && (!x.publicar_en || Date.parse(x.publicar_en) <= Date.now());
      const recordsDe = (ps) => tabla('comunidad_posts').filter((x) => x.tipo === 'entreno' && aLaVista(x) && ps.has(x.autor_id) && enMes(x.creado_en))
        .reduce((a, x) => a + (x.resumen?.ejercicios || []).filter((e) => e.record).length, 0);
      const reac = tabla('comunidad_reacciones').filter((r) => { const x = buscar('comunidad_posts', r.post_id); return enMes(r.creado_en) && aLaVista(x) && cuenta(r.autor_id) && cuenta(x.autor_id); });
      const mio = coach ? null : dentroTodos().find((m) => m.perfil_id === uid);
      return {
        mes: desde.slice(0, 7),
        equipo: {
          sesiones: cuentan.reduce((a, m) => a + hechasEntre(m.atleta_id, desde, hasta), 0),
          semanas_completas: cuentan.reduce((a, m) => a + semanasDe(m.atleta_id).filter((x) => x.lunes >= desde && x.lunes <= hasta && x.hechas >= x.previstas).length, 0),
          records: recordsDe(new Set(cuentan.map((m) => m.perfil_id))),
          retos: tabla('comunidad_retos').filter((r) => r.hasta >= desde && r.hasta <= hasta && cuentan.some((m) => retoConseguido(r, m.atleta_id))).length,
          reaccion: reaccionMasUsada(reac.map((r) => r.tipo)),
          racha: Math.max(0, ...cuentan.map((m) => rachaDe(m.atleta_id).racha)),
          miembros: cuentan.length,
        },
        yo: mio ? {
          sesiones: hechasEntre(mio.atleta_id, desde, hasta), records: recordsDe(new Set([uid])), racha: rachaDe(mio.atleta_id).racha,
          animos_dados: tabla('comunidad_animos').filter((a) => a.de === uid && enMes(a.creado_en) && sigue(a.para)).length,
          animos_recibidos: tabla('comunidad_animos').filter((a) => a.para === uid && enMes(a.creado_en) && sigue(a.de)).length,
        } : null,
      };
    }
    if (nombre === 'comunidad_hitos') {
      if (!uid || !veComunidad()) return [];
      const hoy = fechaMadrid();
      const desde = tabla('comunidad_miembros').map((m) => fechaMadrid(new Date(m.creado_en))).sort()[0] || hoy;
      const cuentan = dentroTodos().filter((m) => !m.sin_ranking);
      const ps = new Set(cuentan.map((m) => m.perfil_id));
      const v = {
        sesiones: cuentan.reduce((a, m) => a + hechasEntre(m.atleta_id, desde, hoy), 0),
        records: tabla('comunidad_posts').filter((x) => x.tipo === 'entreno' && !x.oculta && !x.retenida && ps.has(x.autor_id) && fechaMadrid(new Date(x.creado_en)) >= desde)
          .reduce((a, x) => a + (x.resumen?.ejercicios || []).filter((e) => e.record).length, 0),
        retos: tabla('comunidad_retos').filter((r) => r.hasta >= desde && cuentan.some((m) => retoConseguido(r, m.atleta_id))).length,
      };
      return HITOS.map(([clave, medida, meta]) => ({ clave, medida, meta, valor: v[medida] }));
    }
    if (nombre === 'comunidad_version') return VERSION_COMUNIDAD;
    if (nombre === 'comunidad_rachas') {
      if (!veComunidad()) return [];
      return dentroTodos().filter((m) => esCoach() || !m.sin_ranking || m.perfil_id === uid)
        .map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, ...rachaDe(m.atleta_id), yo: m.perfil_id === uid })).filter((x) => x.racha >= 1);
    }
    if (nombre === 'comunidad_resumen_semana') {
      if (!veComunidad()) return [];
      const l = lunesHoy(), dom = sumar(l, 6), hoy = fechaMadrid();
      const cuentan = dentroTodos().filter((m) => !m.sin_ranking);
      const perfiles = new Set(cuentan.map((m) => m.perfil_id));
      return [{
        sesiones: cuentan.reduce((a, m) => a + hechasEntre(m.atleta_id, l, dom), 0),
        semana_completa: cuentan.filter((m) => semanasDe(m.atleta_id).some((x) => x.lunes === l && x.hechas >= x.previstas)).length,
        miembros: cuentan.length,
        records: tabla('comunidad_posts').filter((x) => x.tipo === 'entreno' && !x.oculta && !x.retenida && perfiles.has(x.autor_id) && fechaMadrid(new Date(x.creado_en)) >= l && fechaMadrid(new Date(x.creado_en)) <= dom)
          .reduce((a, x) => a + (x.resumen?.ejercicios || []).filter((e) => e.record).length, 0),
        retos: tabla('comunidad_retos').filter((r) => hoy >= r.desde && hoy <= r.hasta).length,
      }];
    }
    if (nombre === 'comunidad_perfil') {
      if (!uid || !veComunidad()) return [];
      const p = perfilDe(args.p_perfil);
      if (p?.rol === 'coach') return [{ perfil_id: p.id, nombre: String(p.nombre || '').trim() || 'Coach', foto: p.foto || null, coach: true, desde: null, racha: null, retos: null, retos_titulos: null, entrenos: 0, yo: p.id === uid }];
      const m = dentroTodos().find((x) => x.perfil_id === args.p_perfil);
      if (!m) return [];
      const ver = esCoach() || !m.sin_ranking || m.perfil_id === uid;
      const conseguidos = tabla('comunidad_retos').filter((r) => retoConseguido(r, m.atleta_id)).sort((a, b2) => (a.hasta < b2.hasta ? 1 : a.hasta > b2.hasta ? -1 : a.titulo.localeCompare(b2.titulo)));
      return [{
        perfil_id: m.perfil_id, nombre: m.nombre, foto: p?.foto || null, coach: false, desde: m.creado_en,
        // (como la 029: sin racha ni retos sale igual que sin ranking, null)
        racha: ver ? rachaDe(m.atleta_id).racha || null : null, retos: ver ? conseguidos.length || null : null, retos_titulos: ver && conseguidos.length ? conseguidos.slice(0, 20).map((r) => r.titulo) : null,
        entrenos: tabla('comunidad_posts').filter((x) => x.autor_id === m.perfil_id && x.tipo === 'entreno' && (esCoach() || (!x.oculta && !x.retenida))).length, yo: m.perfil_id === uid,
      }];
    }
    if (nombre === 'comunidad_compartir_logro') {
      if (!uid || !soyMiembro()) throw new Error('Para compartir en el equipo tienes que estar en la comunidad');
      const r = buscar('comunidad_retos', args.p_reto);
      if (!r) throw new Error('Ese reto ya no está');
      if (!retoConseguido(r, yo.id)) throw new Error('Ese reto aún no está conseguido');
      if (tabla('comunidad_posts').some((x) => x.autor_id === uid && x.reto_id === r.id && x.tipo === 'logro')) throw new Error('Este logro ya está compartido en el equipo');
      gastarCupo('post');
      const modo = r.modo || 'individual';
      const post = {
        id: uuid(), autor_id: uid, atleta_id: yo.id, tipo: 'logro', texto: String(args.p_texto || '').trim() || null, foto_ruta: null, sesion_id: null, reto_id: r.id, menciones: [], encuesta: null,
        fijada: false, oculta: false, creado_en: ahora(), tema: 'logros', fotos: null, mejor_comentario: null, // (043: con su tema)
        // (como la 042: con lo que cuenta el reto y, por equipos, el total y el nombre de su equipo)
        resumen: { titulo: r.titulo, modo, medida: r.medida || 'sesiones', objetivo: r.objetivo, desde: r.desde, hasta: r.hasta,
          hechas: modo === 'equipo' ? totalReto(r) : modo === 'equipos' ? totalEquipo(r, equipoDe(r, yo.id)) : valorReto(r, yo.id),
          ...(modo === 'equipos' && equipoDe(r, yo.id) != null ? { equipo: r.equipos?.[equipoDe(r, yo.id)] } : {}) },
      };
      post.publicar_en = null;
      post.retenida = moderarEntrada(uid, false, post.texto); // (como la 044)
      comprobarChecks('comunidad_posts', post);
      tabla('comunidad_posts').push(post);
      return post.id;
    }
    if (nombre === 'comunidad_votar') {
      if (!uid || !soyMiembro()) throw new Error('Para votar tienes que estar en la comunidad');
      const x = buscar('comunidad_posts', args.p_post);
      if (!x || x.tipo !== 'encuesta' || !postVisible(x.id)) throw new Error('Esa encuesta ya no está');
      const op = args.p_opcion;
      if (!Number.isInteger(op) || op < 0 || op >= x.encuesta.opciones.length) throw new Error('Esa opción no existe');
      if (x.encuesta.cierre && Date.parse(x.encuesta.cierre) <= Date.now()) throw new Error('La encuesta ya está cerrada');
      // (114) en una de varias respuestas, cada opción se marca o se desmarca (devuelve la que queda marcada, o null)
      if (x.encuesta.varias === true) {
        const marcada = tabla('comunidad_votos').find((v) => v.post_id === x.id && v.autor_id === uid && v.opcion === op);
        if (marcada) { db.comunidad_votos = tabla('comunidad_votos').filter((v) => v !== marcada); return null; }
        gastarCupo('voto');
        tabla('comunidad_votos').push({ post_id: x.id, autor_id: uid, atleta_id: yo?.id || null, opcion: op, creado_en: ahora() });
        return op;
      }
      const ya = tabla('comunidad_votos').find((v) => v.post_id === x.id && v.autor_id === uid);
      if (ya?.opcion === op) return op;
      gastarCupo('voto');
      if (ya) Object.assign(ya, { opcion: op, creado_en: ahora() });
      else tabla('comunidad_votos').push({ post_id: x.id, autor_id: uid, atleta_id: yo?.id || null, opcion: op, creado_en: ahora() });
      return op;
    }
    if (nombre === 'comunidad_animar') {
      if (!uid || !comunidadActiva() || !veComunidad()) throw new Error('Para animar tienes que estar en la comunidad (y abierta)');
      if (!args.p_perfil || args.p_perfil === uid) throw new Error('A ti no te puedes mandar ánimo (¡pero vas bien!)');
      const m = dentroTodos().find((x) => x.perfil_id === args.p_perfil);
      if (!m) throw new Error('Esa persona ya no está en el equipo');
      const semana = lunesHoy();
      if (tabla('comunidad_animos').some((a) => a.de === uid && a.para === args.p_perfil && a.semana === semana)) throw new Error('Ya le has mandado ánimo esta semana');
      // (053) con unas palabras (hasta 80)
      const texto = String(args.p_texto || '').replace(/\s+/g, ' ').trim() || null;
      if (texto && texto.length > 80) throw new Error('Las palabras del ánimo, hasta 80 letras');
      gastarCupo('animo');
      tabla('comunidad_animos').push({ de: uid, para: args.p_perfil, atleta_id: coach ? null : yo?.id || null, para_atleta_id: m.atleta_id, semana, creado_en: ahora(), texto });
      return semana;
    }
    // (053) la parte social: ajustes, cumpleaños, intenciones, duelos, padrinos, compañero de la semana, huella y quién necesita un ánimo
    const r053 = rpcSocial(nombre, args, uid, coach, yo);
    if (r053 !== undefined) return r053;
    // Como la 041: 💪 a comentarios, bienvenida a los nuevos y «entrenando ahora»
    if (nombre === 'comunidad_reaccionar_comentario') {
      if (!uid || !veComunidad()) throw new Error('Para reaccionar tienes que estar en la comunidad');
      if (!comentarioEquipoVisible(args.p_comentario)) throw new Error('Ese comentario ya no está');
      const ya = tabla('comunidad_comentario_reacciones').find((x) => x.comentario_id === args.p_comentario && x.autor_id === uid);
      if (ya) { db.comunidad_comentario_reacciones = tabla('comunidad_comentario_reacciones').filter((x) => x !== ya); return false; }
      tabla('comunidad_comentario_reacciones').push({ comentario_id: args.p_comentario, autor_id: uid, atleta_id: coach ? null : yo?.id || null, tipo: 'fuerza', creado_en: ahora() });
      return true;
    }
    if (nombre === 'comunidad_nuevos') {
      if (!uid || !veComunidad()) return [];
      return dentroTodos().filter((m) => m.perfil_id !== uid && Date.parse(m.creado_en) > Date.now() - 7 * 864e5)
        .sort((a, b2) => Date.parse(b2.creado_en) - Date.parse(a.creado_en)).slice(0, 20)
        .map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, foto: perfilDe(m.perfil_id)?.foto || null, desde: m.creado_en,
          bienvenida: tabla('comunidad_bienvenidas').some((x) => x.de === uid && x.para === m.perfil_id) }));
    }
    if (nombre === 'comunidad_dar_bienvenida') {
      if (!uid || !comunidadActiva() || !veComunidad()) throw new Error('Para dar la bienvenida tienes que estar en la comunidad (y abierta)');
      if (!args.p_perfil || args.p_perfil === uid) throw new Error('A ti no te puedes dar la bienvenida');
      const m = dentroTodos().find((x) => x.perfil_id === args.p_perfil);
      if (!m) throw new Error('Esa persona ya no está en el equipo');
      if (Date.parse(m.creado_en) <= Date.now() - 7 * 864e5) throw new Error('La bienvenida se da en su primera semana en el equipo');
      if (tabla('comunidad_bienvenidas').some((x) => x.de === uid && x.para === args.p_perfil)) throw new Error('Ya le has dado la bienvenida');
      gastarCupo('animo');
      tabla('comunidad_bienvenidas').push({ de: uid, para: args.p_perfil, atleta_id: coach ? null : yo?.id || null, para_atleta_id: m.atleta_id, creado_en: ahora() });
      return null;
    }
    if (nombre === 'comunidad_entrenando_visible') {
      if (!soyMiembro()) throw new Error('No estás en la comunidad');
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid);
      m.ver_entrenando = !!args.p_visible;
      return !!args.p_visible;
    }
    if (nombre === 'comunidad_entrenando_ahora') {
      if (!uid || !veComunidad()) return [];
      const desde = Date.now() - 20 * 60000, hasta = Date.now() + 60000;
      return dentroTodos().filter((m) => m.ver_entrenando && m.perfil_id !== uid && tabla('series').some((x) => {
        if (x.atleta_id !== m.atleta_id) return false;
        const t = Date.parse(x.registrada_en);
        if (!(t > desde && t <= hasta)) return false;
        const se = buscar('sesion_ejercicios', x.sesion_ejercicio_id);
        const s = se && buscar('sesiones', se.sesion_id);
        return !!s && !s.completada;
      })).sort((a, b2) => a.nombre.localeCompare(b2.nombre)).slice(0, 30).map((m) => ({ perfil_id: m.perfil_id, nombre: m.nombre, foto: perfilDe(m.perfil_id)?.foto || null }));
    }
    if (nombre === 'comunidad_ranking') {
      if (!veComunidad()) return [];
      const lunes = lunesHoy();
      const out = [];
      for (const m of tabla('comunidad_miembros').filter((x) => miembroVisto(x) && (!x.sin_ranking || x.perfil_id === uid))) {
        const bl = tabla('bloques').filter((x) => x.atleta_id === m.atleta_id && !x.es_plantilla && x.estado !== 'cancelado')
          .sort((x, y) => String(y.fecha_inicio || '').localeCompare(String(x.fecha_inicio || '')) || (y.numero || 0) - (x.numero || 0));
        let w = null;
        for (const x of bl) { w = tabla('semanas').find((s2) => s2.bloque_id === x.id && s2.programacion === 'programada' && s2.fecha_inicio === lunes); if (w) break; }
        const ss = w ? tabla('sesiones').filter((x) => x.semana_id === w.id) : [];
        // (como la 029: solo las sesiones que cuentan)
        if (ss.length) out.push({ perfil_id: m.perfil_id, nombre: m.nombre, hechas: sesionesValidas(m.atleta_id).filter((x) => x.semana_id === w.id).length, previstas: ss.length, yo: m.perfil_id === uid });
      }
      return out;
    }
    if (nombre === 'comunidad_mis_datos') {
      if (!uid) return null;
      const m = tabla('comunidad_miembros').find((x) => x.perfil_id === uid);
      return {
        miembro: m ? (({ perfil_id, ...resto }) => resto)(m) : null,
        // (como la 029: de las menciones, cuántas)
        publicaciones: tabla('comunidad_posts').filter((x) => x.autor_id === uid).map((x) => ({ ...x, menciones: (x.menciones || []).length })),
        comentarios: tabla('comunidad_comentarios').filter((x) => x.autor_id === uid).map((x) => ({ ...x, menciones: (x.menciones || []).length })),
        reacciones: tabla('comunidad_reacciones').filter((x) => x.autor_id === uid),
        votos: tabla('comunidad_votos').filter((x) => x.autor_id === uid),
        animos_mandados: tabla('comunidad_animos').filter((x) => x.de === uid).map((a) => (esMiembro(a.para)
          ? { para: a.para, para_nombre: nombreDe(a.para), semana: a.semana, creado_en: a.creado_en } : { para_nombre: 'Alguien del equipo', semana: a.semana, creado_en: a.creado_en })),
        animos_recibidos: tabla('comunidad_animos').filter((x) => x.para === uid).map((a) => ({ semana: a.semana, creado_en: a.creado_en })),
        // (como la 041)
        reacciones_comentarios: tabla('comunidad_comentario_reacciones').filter((x) => x.autor_id === uid).map((r) => ({ comentario_id: r.comentario_id, creado_en: r.creado_en })),
        // (como la 042: sus compañeros de racha, con quién solo si sigue dentro)
        companeros: tabla('comunidad_companeros').filter((c) => c.de === uid || c.para === uid).map((c) => ({ con: esMiembro(otroDe(c, uid)) ? nombreDe(otroDe(c, uid)) : 'Alguien del equipo',
          estado: c.estado, invitaste: c.de === uid, creado_en: c.creado_en, aceptado_en: c.aceptado_en })),
        bienvenidas_dadas: tabla('comunidad_bienvenidas').filter((x) => x.de === uid).map((b2) => (esMiembro(b2.para)
          ? { para: b2.para, para_nombre: nombreDe(b2.para), creado_en: b2.creado_en } : { para_nombre: 'Alguien del equipo', creado_en: b2.creado_en })),
        bienvenidas_recibidas: tabla('comunidad_bienvenidas').filter((x) => x.para === uid).map((b2) => ({ creado_en: b2.creado_en })),
        // (como la 043: lo que ha guardado y las preguntas frecuentes que salen de sus preguntas)
        guardados: tabla('comunidad_guardados').filter((x) => x.perfil_id === uid).map((g) => ({ post_id: g.post_id, creado_en: g.creado_en })),
        preguntas_frecuentes: tabla('comunidad_preguntas').filter((q) => buscar('comunidad_posts', q.post_id)?.autor_id === uid).map((q) => ({ post_id: q.post_id, pregunta: q.pregunta, respuesta: q.respuesta, creado_en: q.creado_en })),
        // (como la 044: sus respuestas a los eventos y las veces que ha sido atleta de la semana)
        eventos: tabla('comunidad_evento_asistentes').filter((x) => x.perfil_id === uid).map((a) => ({ evento: buscar('comunidad_eventos', a.evento_id)?.titulo || null, empieza_en: buscar('comunidad_eventos', a.evento_id)?.empieza_en || null, va: a.va, creado_en: a.creado_en })),
        atleta_de_la_semana: tabla('comunidad_destacados').filter((d) => d.perfil_id === uid).map((d) => ({ motivo: d.motivo, desde: d.desde, hasta: d.hasta })),
        avisos_al_coach: tabla('comunidad_reportes').filter((x) => x.autor_id === uid).map((r) => ({ id: r.id, post_id: r.post_id, comentario_id: r.comentario_id, motivo: r.motivo, creado_en: r.creado_en, resuelto_en: r.resuelto_en })),
      };
    }
    if (nombre === 'comunidad_compartir_sesion') {
      if (!uid || !soyMiembro()) throw new Error('Para compartir en el equipo tienes que estar en la comunidad');
      const s = buscar('sesiones', args.p_sesion);
      const w = s && buscar('semanas', s.semana_id);
      const bl = w && buscar('bloques', w.bloque_id);
      if (!s || !bl || bl.es_plantilla || bl.atleta_id !== yo?.id || w.programacion !== 'programada') throw new Error('Esa sesión no es tuya');
      if (!s.completada) throw new Error('Solo se comparte una sesión terminada');
      if (tabla('comunidad_posts').some((x) => x.sesion_id === s.id)) throw new Error('Esta sesión ya está compartida en el equipo');
      gastarCupo('post');
      const kilos = !!args.p_kilos;
      const pautaDe = (id) => buscar('sesion_ejercicios', id);
      const todas = tabla('series').filter((x) => x.atleta_id === yo.id && Number(x.reps) > 0 && pautaDe(x.sesion_ejercicio_id))
        .map((x) => { const p = pautaDe(x.sesion_ejercicio_id); return { ...x, ejercicio_id: x.sustituto_id || p.ejercicio_id, sesion_id: p.sesion_id, orden: p.orden, e1rm: e1rmBase(x) }; });
      const hechas = todas.filter((x) => x.sesion_id === s.id);
      const inicio = tabla('series').filter((x) => x.atleta_id === yo.id && pautaDe(x.sesion_ejercicio_id)?.sesion_id === s.id).map((x) => x.registrada_en).sort()[0] || ahora();
      const previas = todas.filter((x) => x.sesion_id !== s.id && x.registrada_en < inicio);
      const porEj = new Map();
      for (const x of hechas) {
        const ya = porEj.get(x.ejercicio_id);
        const mejor = !ya || (x.e1rm ?? -1) > (ya.e1rm ?? -1) || ((x.e1rm ?? -1) === (ya.e1rm ?? -1) && (Number(x.kg) || 0) > (Number(ya.kg) || 0)) || ((x.e1rm ?? -1) === (ya.e1rm ?? -1) && (Number(x.kg) || 0) === (Number(ya.kg) || 0) && x.reps > ya.reps);
        porEj.set(x.ejercicio_id, { ...(mejor ? x : ya), orden: Math.min(x.orden, ya?.orden ?? x.orden) });
      }
      const esRecord = (x) => {
        const hoy = hechas.filter((y) => y.ejercicio_id === x.ejercicio_id);
        const antes = previas.filter((y) => y.ejercicio_id === x.ejercicio_id);
        const maxE = (l) => l.reduce((m, y) => (y.e1rm != null && (m == null || y.e1rm > m) ? y.e1rm : m), null);
        const maxR = (l) => l.filter((y) => !(Number(y.kg) > 0)).reduce((m, y) => (m == null || y.reps > m ? y.reps : m), null);
        const eHoy = maxE(hoy), eAntes = maxE(antes);
        if (eHoy != null && eAntes != null && eHoy > eAntes) return true;
        const conCarga = hoy.some((y) => Number(y.kg) > 0);
        return !conCarga && maxR(antes) != null && maxR(hoy) > maxR(antes);
      };
      const nombreEj = (id) => buscar('ejercicios', id)?.nombre || 'Ejercicio';
      const ejercicios = [...porEj.values()].sort((a, b2) => a.orden - b2.orden || nombreEj(a.ejercicio_id).localeCompare(nombreEj(b2.ejercicio_id))).slice(0, 30).map((x) => {
        const record = esRecord(x);
        return { nombre: nombreEj(x.ejercicio_id).slice(0, 80), record, ...(kilos && Number(x.kg) > 0 ? { kg: Number(x.kg) } : {}), ...(kilos ? { reps: x.reps } : {}), ...(kilos && record && x.e1rm != null ? { e1rm: x.e1rm } : {}) };
      });
      const texto = String(args.p_texto || '').trim() || null;
      const post = {
        id: uuid(), autor_id: uid, atleta_id: yo.id, tipo: 'entreno', texto, foto_ruta: null, sesion_id: s.id, fijada: false, oculta: false, creado_en: ahora(), menciones: [], encuesta: null, reto_id: null, tema: null, fotos: null, mejor_comentario: null,
        resumen: { nombre: s.nombre, tipo: s.tipo, fecha: s.fecha_realizada || hoyISO(), ...(s.duracion_min != null ? { minutos: s.duracion_min } : {}), series: hechas.length, con_kilos: kilos, ejercicios },
      };
      post.publicar_en = null;
      post.retenida = moderarEntrada(uid, false, post.texto); // (como la 044)
      comprobarChecks('comunidad_posts', post);
      tabla('comunidad_posts').push(post);
      return post.id;
    }
    throw new Error(`Función no disponible en la demo: ${nombre}`);
  }

  // v0.54: «escribiendo…» y «en línea» en la demo, entre pestañas del mismo navegador (BroadcastChannel), con las
  // mismas reglas que las políticas de realtime.messages de la 032: solo el coach y ese atleta; la presencia, solo si
  // enseñas la tuya (y entonces ves la de los demás)
  const canales = new Set();
  function canalChat(atletaId, oyente = {}) {
    if (typeof BroadcastChannel === 'undefined' || !sesion) return null;
    const atleta = buscar('atletas', atletaId);
    if (!atleta || !(esCoach() || (atleta.perfil_id && atleta.perfil_id === sesion.user.id))) { oyente.alEstado?.(false); return null; }
    const yo = sesion.user.id;
    const visible = presenciaMiaVisible();
    // (revisión) Sin «Mostrar cuándo estoy en línea», ni «en línea» ni «escribiendo…»: el canal entero
    if (!visible) { setTimeout(() => oyente.alEstado?.(false), 0); return null; }
    const bc = new BroadcastChannel(`fbe-demo-chat:${atletaId}`);
    const vistos = new Map();
    const enLinea = () => visible && [...vistos.entries()].some(([id, t]) => id !== yo && Date.now() - t < 12000);
    const decir = (tipo, extra = {}) => { try { bc.postMessage({ tipo, de: yo, ...extra }); } catch { /* */ } };
    bc.onmessage = ({ data }) => {
      if (!data || data.de === yo) return;
      if (data.tipo === 'escribiendo') oyente.alEscribir?.(data.r === 'coach' ? 'coach' : 'atleta', data.v ? 'voz' : null);
      else if (data.tipo === 'cambio') oyente.alCambio?.();
      else if (visible && (data.tipo === 'hola' || data.tipo === 'aqui')) { vistos.set(data.de, Date.now()); oyente.alPresencia?.(enLinea()); if (data.tipo === 'hola') decir('aqui'); }
      else if (visible && data.tipo === 'adios') { vistos.delete(data.de); oyente.alPresencia?.(enLinea()); }
    };
    if (visible) decir('hola');
    const latido = setInterval(() => { if (visible) decir('aqui'); oyente.alPresencia?.(enLinea()); }, 4000);
    const x = { cerrar: () => { clearInterval(latido); if (visible) decir('adios'); try { bc.close(); } catch { /* */ } } };
    canales.add(x);
    setTimeout(() => oyente.alEstado?.(true), 0);
    let ultimo = 0;
    return {
      escribiendo(rol, que = null) { if (Date.now() - ultimo < 2500) return; ultimo = Date.now(); decir('escribiendo', { r: rol === 'coach' ? 'coach' : 'atleta', ...(que === 'voz' ? { v: 1 } : {}) }); },
      cambio() { decir('cambio'); },
      soltar() { canales.delete(x); x.cerrar(); },
    };
  }

  const b = {
    modo: 'demo',
    canalChat,
    reiniciarChats() { for (const x of canales) x.cerrar(); canales.clear(); },
    async iniciar() {},
    reiniciar() {
      db = semilla();
      sesion = null;
      guardarLocal(clave, db);
      avisar();
    },
    auth: {
      sesion: () => sesion,
      async entrar(email, password) {
        const u = tabla('auth_users').find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
        if (!u || u.password !== password) throw new Error('Email o contraseña incorrectos.');
        sesion = { user: { id: u.id, email: u.email }, aal: 'aal1' };
        avisar();
      },
      async registrar(email, password, nombre) {
        email = String(email).trim().toLowerCase();
        // (alta, 6) como Supabase: el código del error, para ofrecer «Entrar» y «He olvidado mi contraseña»
        if (tabla('auth_users').some((x) => x.email === email)) throw Object.assign(new Error('Ya hay una cuenta con ese email. Entra con tu contraseña.'), { codigo: 'user_already_exists' });
        if (String(password).length < 10) throw Object.assign(new Error('Esa contraseña es fácil de adivinar: usa al menos 10 caracteres y mezcla palabras, números o signos.'), { codigo: 'weak_password' });
        const id = uuid();
        tabla('auth_users').push({ id, email, password });
        insertar('perfiles', { id, nombre: nombre || email.split('@')[0] });
        // (16/12/2026, la llegada a FBE Esencial) en un navegador automático, las pruebas piden confirmar el correo con
        // «fbe-probar-confirmar»: la cuenta queda sin sesión hasta escribir el código (en la demo, 123456)
        try { if (navigator.webdriver && localStorage.getItem('fbe-probar-confirmar') === '1') { persistirYa(); return { confirmarEmail: true }; } } catch { /* */ }
        sesion = { user: { id, email }, aal: 'aal1' };
        persistirYa();
        avisar();
        return { confirmarEmail: false };
      },
      // (16/12/2026) el código del correo (en la demo, 123456) y entrar con Apple (en la demo, una cuenta por token)
      async verificarCodigo(email, codigo) {
        const u = tabla('auth_users').find((x) => x.email === String(email || '').trim().toLowerCase());
        if (!u || String(codigo || '').replace(/\D/g, '') !== '123456') throw Object.assign(new Error('El enlace ha caducado o ya se usó. Pide otro.'), { codigo: 'otp_expired' });
        sesion = { user: { id: u.id, email: u.email }, aal: 'aal1' };
        avisar();
      },
      async entrarConApple(token) {
        const email = `${String(token || 'apple').replace(/[^a-z0-9]/gi, '').slice(0, 20).toLowerCase() || 'apple'}@privaterelay.appleid.com`;
        let u = tabla('auth_users').find((x) => x.email === email);
        if (!u) {
          u = { id: uuid(), email, password: null };
          tabla('auth_users').push(u);
          insertar('perfiles', { id: u.id, nombre: email.split('@')[0] });
        }
        sesion = { user: { id: u.id, email }, aal: 'aal1' };
        persistirYa();
        avisar();
      },
      async salir() { sesion = null; avisar(); },
      // (perfil, tanda 4) cerrar en todos los dispositivos (en la demo, como salir), el último acceso y cambiar el correo
      // (en la demo no se manda nada: se cambia y ya)
      async salirEnTodos() { sesion = null; avisar(); },
      async ultimoAcceso() { const u = usuario(); return u?.ultimo_acceso || (u ? (u.ultimo_acceso = new Date(Date.now() - 3600000).toISOString()) : null); },
      async cambiarCorreo(email) {
        const e = String(email || '').trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('Ese correo no parece válido.');
        if (tabla('auth_users').some((x) => x.email === e)) throw new Error('Ya hay una cuenta con ese correo.');
        const u = usuario();
        if (u) { u.email = e; sesion = { ...sesion, user: { ...sesion.user, email: e } }; persistirYa(); }
        return { confirmar: false };
      },
      async recuperar() {},
      async reenviarConfirmacion() {},   // (en la demo no hay correos que confirmar)
      async cambiarPassword(password) {
        const u = usuario();
        if (u) u.password = password;
        persistirYa();
      },
      alCambiar(f) { oyentes.add(f); return () => oyentes.delete(f); },
      // En la demo, el código de la app de verificación es siempre 123456
      mfa: {
        async nivel() {
          const verificados = (usuario()?.mfa || []).filter((f) => f.estado === 'verified');
          return { actual: sesion?.aal || 'aal1', siguiente: verificados.length ? 'aal2' : 'aal1' };
        },
        async factores() { return copia(usuario()?.mfa || []); },
        async inscribir(nombre) {
          const u = usuario();
          u.mfa = (u.mfa || []).filter((f) => f.estado === 'verified');
          const f = { id: uuid(), nombre, estado: 'unverified', creado: ahora() };
          u.mfa.push(f);
          persistirYa();
          const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges"><rect width="21" height="21" fill="#fff"/><path d="M1 1h7v7H1zM13 1h7v7h-7zM1 13h7v7H1z" fill="none" stroke="#000"/><path d="M3 3h3v3H3zM15 3h3v3h-3zM3 15h3v3H3zM10 2h1v2h-1zM9 9h3v3H9zM14 10h2v1h-2zM10 14h1v4h-1zM13 13h1v1h-1zM15 15h3v1h-3zM17 17h1v2h-1z"/></svg>';
          return { id: f.id, qr: `data:image/svg+xml;utf-8,${encodeURIComponent(svg)}`, secreto: 'DEMO DEMO DEMO DEMO' };
        },
        async verificar(factorId, codigo) {
          const f = (usuario()?.mfa || []).find((x) => x.id === factorId);
          if (!f || String(codigo).replace(/\s/g, '') !== CODIGO_MFA_DEMO) throw new Error('Código incorrecto o caducado. En la demo es 123456.');
          f.estado = 'verified';
          sesion = { ...sesion, aal: 'aal2' };
          persistirYa();
          avisar();
        },
        async quitar(factorId) {
          const u = usuario();
          u.mfa = (u.mfa || []).filter((x) => x.id !== factorId);
          persistirYa();
        },
      },
    },
    storage: {
      // Sin conexión (el navegador lo dice), como en el de verdad: así la demo enseña cómo un vídeo se queda guardado
      // en el móvil y se envía solo al volver la cobertura
      // bucket «comunidad» (v0.43): las fotos del muro, con las reglas de la 027 (verlas si se ve su publicación;
      // borrarlas solo si ya nadie las usa; subirlas si su publicación ya está registrada)
      async subir(ruta, archivo, tipo, { alProgreso = null, senal = null, bucket = 'archivos', urlSubida = null, alUrlSubida = null } = {}) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) { const e = new Error('Sin conexión.'); e.sinConexion = true; throw e; }
        // (v0.56, para probar el progreso y «Cancelar»): con «fbe-demo-subida-lenta» (ms), la subida va por pasos
        // (v0.57) como la subida por trozos (TUS): si se corta la conexión a medias, se queda lo subido y, con su dirección
        // (urlSubida), sigue por ahí
        const lenta = (() => { try { return Math.min(20000, Number(localStorage.getItem('fbe-demo-subida-lenta')) || 0); } catch { return 0; } })();
        if (lenta && bucket === 'archivos') {
          const dir = urlSubida && trozos.has(urlSubida) ? urlSubida : `demo-tus:${ruta}:${uuid()}`;
          if (!trozos.has(dir)) trozos.set(dir, 0);
          alUrlSubida?.(dir);
          await new Promise((ok, mal) => {
            let i = trozos.get(dir);
            if (i > 0) alProgreso?.(Math.min(0.95, i / 10));
            const t = setInterval(() => {
              if (typeof navigator !== 'undefined' && navigator.onLine === false) { clearInterval(t); const e = new Error('Sin conexión.'); e.sinConexion = true; mal(e); return; }
              i++; trozos.set(dir, i); alProgreso?.(Math.min(0.95, i / 10));
              if (i >= 10) { clearInterval(t); trozos.delete(dir); ok(); }
            }, lenta / 10);
            if (senal) senal.abortar = () => { clearInterval(t); trozos.delete(dir); const e = new Error('Cancelado'); e.cancelado = true; mal(e); };
          });
        }
        // (065) las audio-píldoras del coach: las sube el coach, en audio/<uuid>.<ext>, hasta 5 MB y solo audio
        if (bucket === 'apuntes') {
          if (!esCoach() || !/^audio\/[0-9a-f-]{36}\.(webm|ogg|m4a|mp4|mp3|aac|wav)$/.test(ruta)) throw sinPermiso();
          if (archivo?.size > 5242880) throw new Error('The object exceeded the maximum allowed size');
          ficheros.set(`apuntes:${ruta}`, archivo); alProgreso?.(1); return;
        }
        // (068) las frases del coach: solo él sube, 2 MB y solo audio
        if (bucket === 'voces-coach') {
          if (!esCoach() || !/^voces\/(vamos|ultima|record|fin_sesion|buen_trabajo|fin_descanso|saludo|mitad_sesion|a_por_record|ultimo_ejercicio)-[0-9a-f-]{8,40}\.(webm|ogg|m4a|mp4|mp3|aac)$/.test(ruta)) throw sinPermiso();
          if (archivo?.size > 2097152) throw new Error('The object exceeded the maximum allowed size');
          if (!['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'].includes(String(tipo || '').split(';')[0])) throw new Error('mime type not supported');
          ficheros.set(`voces-coach:${ruta}`, archivo); alProgreso?.(1); return;
        }
        // (073) las portadas: el atleta, en su carpeta, 600 KB y solo JPEG o WebP
        if (bucket === 'portadas') {
          if (!miAtletaId() || deBaja() || ruta.split('/')[0] !== sesion?.user.id || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|webp)$/.test(ruta)) throw sinPermiso();
          if (archivo?.size > 614400) throw new Error('The object exceeded the maximum allowed size');
          if (!['image/jpeg', 'image/webp'].includes(String(tipo || '').split(';')[0])) throw new Error('mime type not supported');
          ficheros.set(`portadas:${ruta}`, archivo); alProgreso?.(1); return;
        }
        if (bucket === 'comunidad') {
          if (!fotoRegistrada(ruta)) throw sinPermiso();
          if (archivo?.size > 614400) throw new Error('El archivo supera el tamaño máximo permitido.');
          ficheros.set(`comunidad:${ruta}`, archivo); alProgreso?.(1); return;
        }
        // Como la 034 (y la 157): las notas de voz, en su bucket («voz»: 4,5 MB y solo audio, registradas como nota de voz); en
        // «archivos», nunca una nota de voz
        const a = archivoDeRuta(ruta);
        if (bucket === 'voz') {
          if (a?.tipo !== 'audio' || a.ruta !== ruta || !(esCoach() || (a.atleta_id === miAtletaId() && ruta.split('/')[0] === miAtletaId()))) throw sinPermiso();
          if (archivo?.size > 4718592) throw new Error('The object exceeded the maximum allowed size');
          if (!['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'].includes(String(tipo || '').split(';')[0])) throw new Error('mime type not supported');
        } else if (bucket === 'archivos' && a?.tipo === 'audio') throw sinPermiso();
        // Como la 037: en modelos/ solo sube el coach
        else if (bucket === 'archivos' && String(ruta).split('/')[0] === 'modelos' && !esCoach()) throw sinPermiso();
        ficheros.set(ruta, archivo); alProgreso?.(1);
      },
      // Como la 033: copiar en Storage (con los permisos de quien copia: ver el de origen y poder subir el de destino, que
      // tiene que estar registrado si no es el coach)
      async copiar(desde, hasta, bucket = 'archivos') {
        if (!['archivos', 'voz'].includes(bucket) || !archivoVisible(desde) || (bucket === 'voz') !== (archivoDeRuta(desde)?.tipo === 'audio')) throw new Error('No tienes permiso para ver ese archivo.');
        if ((bucket === 'voz') !== (archivoDeRuta(hasta)?.tipo === 'audio')) throw sinPermiso();
        if (!esCoach() && !(archivoDeRuta(hasta)?.atleta_id === miAtletaId() && hasta.split('/')[0] === miAtletaId())) throw sinPermiso();
        if (ficheros.has(hasta) || alias.has(hasta)) throw new Error('The resource already exists');
        if (ficheros.has(desde)) ficheros.set(hasta, ficheros.get(desde)); else alias.set(hasta, alias.get(desde) || desde);
      },
      async url(ruta, segundos = 3600, bucket = 'archivos') {
        if (bucket === 'apuntes') {
          // (065) el coach, todos; sus atletas, el de una novedad publicada
          if (!(esCoach() || (miAtletaId() && tabla('novedades').some((n) => n.audio_ruta === ruta && n.publicada)))) throw new Error('No tienes permiso para ver ese archivo.');
          let f = ficheros.get(`apuntes:${ruta}`);
          // (la demo no guarda los archivos al recargar: el de una novedad de antes se sirve como un silencio de su duración)
          if (!f) {
            const nov = tabla('novedades').find((n) => n.audio_ruta === ruta);
            if (!nov) throw new Error('Object not found');
            const tasa = 8000, n = tasa * Math.min(5, nov.audio_segundos || 1), buf = new Uint8Array(44 + n), dv = new DataView(buf.buffer);
            [...'RIFF'].forEach((c, i) => { buf[i] = c.charCodeAt(0); }); dv.setUint32(4, 36 + n, true); [...'WAVEfmt '].forEach((c, i) => { buf[8 + i] = c.charCodeAt(0); });
            dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, tasa, true); dv.setUint32(28, tasa, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
            [...'data'].forEach((c, i) => { buf[36 + i] = c.charCodeAt(0); }); dv.setUint32(40, n, true); buf.fill(128, 44);
            f = new Blob([buf], { type: 'audio/wav' });
          }
          const clave = `apuntes:${ruta}`;
          if (!urls.has(clave)) urls.set(clave, URL.createObjectURL(f));
          return urls.get(clave);
        }
        if (bucket === 'voces-coach') {
          // (revisión, 068) sus atletas que no están de baja, solo los audios de las frases guardadas
          if (!(esCoach() || (miAtletaId() && !deBaja() && tabla('voces_coach').some((x) => x.ruta === ruta)))) throw new Error('No tienes permiso para ver ese archivo.');
          const fv = ficheros.get(`voces-coach:${ruta}`);
          if (!fv) { const e = new Error('En la demo, los audios solo se guardan hasta recargar la página.'); e.noDisponible = true; throw e; }
          if (!urls.has(`voces-coach:${ruta}`)) urls.set(`voces-coach:${ruta}`, URL.createObjectURL(fv));
          return urls.get(`voces-coach:${ruta}`);
        }
        if (bucket === 'portadas') {
          if (!(ruta.split('/')[0] === sesion?.user.id || portadaVisible(ruta))) throw new Error('No tienes permiso para ver ese archivo.');
          const fp = ficheros.get(`portadas:${ruta}`);
          if (!fp) { const e = new Error('En la demo, los vídeos y fotos solo se guardan hasta recargar la página.'); e.noDisponible = true; throw e; }
          if (!urls.has(`portadas:${ruta}`)) urls.set(`portadas:${ruta}`, URL.createObjectURL(fp));
          return urls.get(`portadas:${ruta}`);
        }
        if (bucket === 'comunidad') {
          if (!fotoVisible(ruta)) throw new Error('No tienes permiso para ver ese archivo.');
          ruta = `comunidad:${ruta}`;
        }
        // Como la 032 (revisión): un atleta solo ve lo de su carpeta que tiene su fila en archivos; (034) cada cosa en su bucket
        else if (!archivoVisible(ruta) || (bucket === 'voz') !== (archivoDeRuta(ruta)?.tipo === 'audio')) throw new Error('No tienes permiso para ver ese archivo.');
        if (urls.has(ruta)) return urls.get(ruta);
        // Una copia (033) de un ejemplo de la demo: se sirve como el original
        if (!ficheros.has(ruta) && alias.has(ruta)) ruta = alias.get(ruta);
        if (urls.has(ruta)) return urls.get(ruta);
        const f = ficheros.get(ruta);
        // Los ejemplos de la demo van incrustados en base64: se sirven como blob (la política de seguridad de
        // la app no deja cargar «data:» en vídeos e imágenes)
        // (la promesa se guarda antes de esperar: dos peticiones a la vez de la misma ruta comparten el blob)
        if (!f && /(\/|-)ejemplo-sentadilla\.mp4$/.test(ruta)) { const pr = import('./video-demo.js').then((m) => aBlob(m.VIDEO_EJEMPLO, ruta)); urls.set(ruta, pr); return pr; }
        // v0.58: el del análisis de la barra (un disco que hace 3 repeticiones; WebM)
        if (!f && ruta.endsWith('/ejemplo-barra.webm')) { const pr = import('./video-barra-demo.js').then((m) => aBlob(m.VIDEO_BARRA, ruta)); urls.set(ruta, pr); return pr; }
        // v0.50: la miniatura del vídeo de ejemplo (para la bandeja del coach y el diario)
        if (!f && /(\/|-)ejemplo-sentadilla\.mp4\.jpg$/.test(ruta)) { const pr = import('./poster-demo.js').then((m) => aBlob(m.POSTER_EJEMPLO, ruta)); urls.set(ruta, pr); return pr; }
        const foto = !f && ruta.match(/\/ejemplo-foto-(\d)\.jpg$/);
        if (foto) { const pr = import('./fotos-demo.js').then((m) => aBlob(m.FOTOS_EJEMPLO[foto[1]], ruta)); urls.set(ruta, pr); return pr; }
        if (!f) {
          const e = new Error('En la demo, los vídeos y fotos solo se guardan hasta recargar la página.');
          e.noDisponible = true;
          throw e;
        }
        const u = URL.createObjectURL(f);
        urls.set(ruta, u);
        return u;
      },
      async borrar(rutas, bucket = 'archivos') {
        const hechas = [];
        for (let r of rutas) {
          const nombre = r;
          if (bucket === 'voces-coach') { if (!esCoach()) continue; r = `voces-coach:${r}`; ficheros.delete(r); hechas.push(nombre); continue; }
          if (bucket === 'portadas') { if (!esCoach() && r.split('/')[0] !== sesion?.user.id) continue; r = `portadas:${r}`; ficheros.delete(r); hechas.push(nombre); continue; }
          if (bucket === 'comunidad') { if (!esCoach() && !fotoBorrable(r)) continue; r = `comunidad:${r}`; }
          // Como la 032 (revisión): un atleta solo borra lo suyo que puede borrar (con su fila; no un adjunto con mensajes);
          // (034) de «voz», solo el coach
          else if (bucket === 'voz' ? !esCoach() : !archivoBorrable(r)) continue;
          // (v0.58) Los ejemplos de la demo (vídeos y fotos incrustados) los comparten varios archivos con la misma ruta: su
          // blob se queda toda la sesión (si se soltara, el otro vídeo que lo está cargando daría ERR_FILE_NOT_FOUND). Lo que
          // se subió de verdad se suelta, pero un rato después, cuando ya nadie lo está cargando.
          const subido = ficheros.has(r);
          ficheros.delete(r); alias.delete(r);
          if (subido && urls.has(r)) { const u = urls.get(r); urls.delete(r); if (typeof u === 'string') setTimeout(() => { try { URL.revokeObjectURL(u); } catch { /* */ } }, 10000); }
          hechas.push(nombre);
        }
        return hechas;
      },
      async listar(carpeta, bucket = 'archivos') {
        const pre = bucket === 'comunidad' ? `comunidad:${carpeta}/` : `${carpeta}/`;
        return [...ficheros.keys()].filter((r) => r.startsWith(pre)).map((r) => (bucket === 'comunidad' ? r.slice('comunidad:'.length) : r));
      },
    },
    async select(t, f = {}) {
      // (076) las propuestas de objetivo y las rondas, solo por sus funciones (ni leerlas)
      if (['objetivos_propuestos', 'objetivos_rondas', 'suplementos', 'suplementos_tomas', 'protocolos_atleta', 'protocolos_hechos'].includes(t)) throw sinPermisoTabla(t);
      // (078) las pausas: el coach, todas; el atleta, las suyas
      if (t === 'pausas' && !esCoach()) return copia(tabla('pausas').filter((x) => x.atleta_id === miAtletaId() && cumple(x, f)));
      // (133) las suscripciones de Apple: el coach, todas; cada uno, las suyas (las escribe solo el servidor)
      if (t === 'stripe_suscripciones' && !esCoach()) return copia(tabla(t).filter((x) => x.atleta_id === miAtletaId() && cumple(x, f)));   // (137) las de la web, igual
      if (t === 'regalos' && !esCoach()) return [];   // (158) la fila del regalo (con quien lo compró), solo el coach
      if (t === 'apple_suscripciones' && !esCoach()) return copia(tabla(t).filter((x) => x.usuario_id === usuario()?.id && cumple(x, f)));
      // (079) las fotos de los platos: 30 días; el coach, todas; el atleta, las suyas
      if (t === 'menu_fotos') {
        const vivas = tabla('menu_fotos').filter((x) => Date.now() - Date.parse(x.creado_en) < 30 * 864e5 && (esCoach() || x.atleta_id === miAtletaId()) && cumple(x, f));
        vivas.sort((a, b2) => String(a.fecha).localeCompare(String(b2.fecha)) || String(a.creado_en).localeCompare(String(b2.creado_en)));
        const cols = f.cols ? String(f.cols).split(',') : null;
        return copia((f.limit ? vivas.slice(0, f.limit) : vivas).map((x) => (cols ? Object.fromEntries(cols.map((k) => [k, x[k]])) : x)));
      }
      // (080) «A su medida»: las imágenes propias; el coach, todas; el atleta, las suyas
      if (t === 'atletas_imagenes') {
        const cols = f.cols ? String(f.cols).split(',') : null;
        return copia(tabla(t).filter((x) => (esCoach() || x.atleta_id === miAtletaId()) && cumple(x, f)).map((x) => (cols ? Object.fromEntries(cols.map((k) => [k.trim(), x[k.trim()]])) : x)));
      }
      sinRedDemo();
      // Para ver las siluetas de carga en la demo: localStorage «fbe-demo-retraso» = milisegundos por consulta
      const retraso = (() => { try { return Math.min(5000, Number(localStorage.getItem('fbe-demo-retraso')) || 0); } catch { return 0; } })();
      if (retraso) await new Promise((r) => setTimeout(r, retraso));
      // En la demo, el coach con la verificación activada y sin el segundo paso no ve nada (como en Supabase)
      const u = usuario();
      if (esCoach() && sesion?.aal !== 'aal2' && (miPerfil()?.exige_2fa || (u?.mfa || []).some((x) => x.estado === 'verified')) && !['perfiles'].includes(t)) return [];
      // Los cobros solo los ve el coach (migración 020)
      if (['cobros_atletas', 'pagos'].includes(t) && !esCoach()) return [];
      if (t === 'comunidad_posts') pasadaComunidadDemo(); // (045)
      let filas = tabla(t).filter((x) => cumple(x, f) && (!VISIBLE[t] || VISIBLE[t](x)));
      for (const [col, dir] of [...(f.order || [])].reverse()) {
        filas = filas.sort((a, b2) => {
          const x = a[col], y = b2[col];
          if (x == null && y == null) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return (x < y ? -1 : x > y ? 1 : 0) * (dir === 'desc' ? -1 : 1);
        });
      }
      if (f.limit) filas = filas.slice(0, f.limit);
      // (pulido 3) Como en Supabase, solo viajan las columnas que se piden: así las pruebas notan si una pantalla usa
      // una columna que su consulta no pide (antes la demo las daba todas y el fallo solo salía con la base de verdad)
      if (f.cols && typeof f.cols === 'string' && f.cols !== '*') {
        const cols = f.cols.split(',').map((c) => c.trim()).filter(Boolean);
        return copia(filas.map((x) => Object.fromEntries(cols.filter((c) => c in x).map((c) => [c, x[c]]))));
      }
      return copia(filas);
    },
    async insert(t, filas) {
      sinRedDemo();
      // Sin conexión (el navegador lo dice), los mensajes no salen (como en el de verdad): así la demo enseña la bandeja de
      // salida (⏱) y cómo se envían solos al volver la cobertura
      if (t === 'comentarios' && typeof navigator !== 'undefined' && navigator.onLine === false) { const e = new Error('Sin conexión.'); e.sinConexion = true; throw e; }
      if (t === 'menu_fotos') throw sinPermisoTabla(t);   // (079) solo con plato_foto_guardar
      if (t === 'atletas_imagenes') throw sinPermisoTabla(t);   // (080) solo con a_medida_imagen_poner
      // (para probar «!» con «Reintentar» y «Eliminar» en la demo: localStorage «fbe-demo-rechazar» = 1 rechaza el siguiente)
      if (t === 'comentarios') { let r = null; try { r = localStorage.getItem('fbe-demo-rechazar'); if (r) localStorage.removeItem('fbe-demo-rechazar'); } catch { /* */ } if (r) throw new Error('La demo ha rechazado este mensaje (prueba)'); }
      const lista = Array.isArray(filas) ? filas : [filas];
      const res = lista.map((f) => (T160.includes(t) ? apuntar160(t, f) : insertar(t, f)));
      persistirYa();
      return copia(res);
    },
    async update(t, cambios, f) {
      sinRedDemo();
      // Como la 160: cada atleta, lo suyo
      if (T160.includes(t)) {
        const filas = tabla(t).filter((x) => cumple(x, f) && !!miAtletaId() && x.atleta_id === miAtletaId());
        for (const x of filas) apuntar160(t, { ...copia(cambios), atleta_id: cambios.atleta_id ?? x.atleta_id }, x);
        persistirYa();
        return copia(filas);
      }
      // Como la 123: lo del árbol, cada atleta lo suyo; el coach, todo
      if (t === 'esencial_arbol') {
        if (!esCoach()) comprobarAlta(t);
        const filas = tabla(t).filter((x) => cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId())));
        for (const x of filas) Object.assign(x, copia(cambios), { actualizado_en: ahora() });
        persistirYa();
        return copia(filas);
      }
      // Como la 122: el atleta cambia las suyas (las de origen app: «Subir» / «Ahora no»); el coach, todas. El permiso, solo el coach
      if (t === 'series_referencia' || t === 'referencia_permisos') {
        if (t === 'referencia_permisos' && !esCoach()) return [];
        if (!esCoach()) comprobarAlta(t);
        const filas = tabla(t).filter((x) => cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId() && x.origen === 'app')));
        for (const x of filas) Object.assign(x, copia(cambios), t === 'referencia_permisos' ? { puesto_en: ahora() } : {});
        persistirYa();
        return copia(filas);
      }
      if (t === 'esencial_ajustes') {
        if (!esCoach()) return [];
        const res = tabla(t).filter((x) => cumple(x, f)).map((x) => { const antes = { ...x }; Object.assign(x, copia(cambios), { actualizado_en: ahora(), actualizado_por: sesion?.user.id || null }); registrarAjuste(antes, x); return x; });
        persistirYa();
        return copia(res);
      }
      if (t === 'pausas' && !esCoach()) return [];   // (078) las pausas, solo el coach
      if (t === 'menu_fotos' || t === 'atletas_imagenes') throw sinPermisoTabla(t);   // (079, 080)
      if (t === 'recetas_favoritas' || t === 'conceptos_leidos') throw sinPermisoTabla(t);   // (055, 119) se pone o se quita, no se cambia
      // (051, como su trigger) al retirar el consentimiento de datos de salud, Salud del iPhone se desconecta y lo que
      // llegó de ahí se borra (lo que escribió él se queda)
      if (t === 'consentimientos' && cambios?.revocado_en) {
        for (const c of tabla(t).filter((x) => cumple(x, f) && x.tipo === 'datos_salud' && !x.revocado_en)) {
          for (const a of tabla('atletas').filter((x) => x.perfil_id === c.perfil_id)) {
            const i = tabla('integraciones').find((x) => x.atleta_id === a.id);
            if (i) Object.assign(i, { salud: false, salud_desde: null, salud_ultimo: null });
            // (079) y las fotos de sus platos se borran
            db.menu_fotos = tabla('menu_fotos').filter((x) => x.atleta_id !== a.id);
            for (const m of tabla('menu_comidas')) if (m.atleta_id === a.id) m.con_foto = false;
            saludBorrarDemo(a.id);
          }
        }
      }
      if (['cobros_atletas', 'pagos', 'recetas', 'guias', 'fichas_ejercicio', 'ejercicios_fichas', 'video_revisiones', 'tecnica_plantillas', 'recordatorios_tecnica', 'frases_correccion', 'videos_modelo', 'umbrales_velocidad', 'carrera_atleta', 'carrera_eventos', 'carrera_semanas', 'carrera_revisiones', 'carrera_recetas', 'carrera_peticiones'].includes(t) && !esCoach()) return [];
      // Como la 037: recordatorios, frases y vídeos modelo (el coach, con sus triggers); la valoración, el atleta de la suya
      if (['recordatorios_tecnica', 'frases_correccion', 'videos_modelo', 'video_autoevaluacion', 'umbrales_velocidad'].includes(t)) {
        const filas = tabla(t).filter((x) => cumple(x, f) && VISIBLE[t](x));
        const nuevas = filas.map((x) => {
          const m = { ...x, ...copia(cambios) };
          if (t === 'recordatorios_tecnica') prepararRecordatorio(m, x);
          else if (t === 'frases_correccion') prepararFrase(m, x);
          else if (t === 'videos_modelo') prepararModelo(m, x);
          else if (t === 'umbrales_velocidad') prepararUmbral(m, x);
          else { if (m.atleta_id !== x.atleta_id && 'atleta_id' in cambios && cambios.atleta_id !== miAtletaId()) throw sinPermiso(); prepararAutoevaluacion(m, x); }
          comprobarChecks(t, m);
          return [x, m];
        });
        for (const [x, m] of nuevas) {
          const posterAntes = t === 'videos_modelo' ? x.poster_ruta : null;
          // (060) al publicar una novedad que no lo estaba, ahora; si ya lo estaba, su fecha de siempre
          if (t === 'novedades' && m.publicada_en === '__al_publicar__') m.publicada_en = x.publicada_en || ahora();
          Object.assign(x, m);
          if (posterAntes && !x.poster_ruta) encolar([posterAntes], 'archivos');
        }
        persistirYa();
        return copia(filas);
      }
      // Como la 035: la corrección (con su trigger) y las listas de puntos clave, el coach
      if (t === 'video_revisiones' || t === 'tecnica_plantillas') {
        const filas = tabla(t).filter((x) => cumple(x, f));
        for (const x of filas) {
          const m = { ...x, ...copia(cambios) };
          if (t === 'video_revisiones') prepararRevision(m, x); else { m.puntos = (m.puntos || []).map((p) => String(p).trim()); m.actualizado_en = ahora(); }
          comprobarChecks(t, m);
          const vozAntes = x.voz_archivo_id;
          Object.assign(x, m);
          if (t === 'video_revisiones' && vozAntes && vozAntes !== x.voz_archivo_id) soltarVoz(vozAntes);
        }
        persistirYa();
        return copia(filas);
      }
      // Como la 032: de una reacción, solo el emoji de la propia (en un mensaje en que aún se puede reaccionar); el estado
      // de las conversaciones, el coach; la presencia (solo con su función), los destacados y los cupos no se cambian
      if (['presencia', 'chat_cupos', 'comentario_destacados', 'encuestas_chat', 'encuesta_votos', 'chat_eventos', 'travesia_semanas', 'apuntes_vistos', 'travesia_envios', 'travesia_perfil', 'travesia_dia', 'travesia_aullidos', 'travesia_liga', 'travesia_reto_equipo', 'travesia_fiesta', 'voces_coach', 'apuntes_semanas', 'apuntes_duelos', 'agenda_vida', 'objetivos_propuestos', 'objetivos_rondas', 'suplementos', 'suplementos_tomas', 'protocolos_atleta', 'protocolos_hechos', 'musica_sesion', 'musica_aperturas_lista', 'musica_biblioteca', 'musica_retos', 'animo_fijados', 'portadas'].includes(t)) throw sinPermisoTabla(t);
      if (t === 'comentario_reacciones') {
        if (Object.keys(cambios).some((k) => k !== 'emoji')) throw new Error('De una reacción solo se cambia el emoji');
        if (!emojiValido(cambios.emoji)) throw new Error('Algún valor está fuera de rango.');
        const filas = tabla(t).filter((x) => cumple(x, f) && x.usuario_id === sesion?.user.id);
        if (filas.length && deBajaYo()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        for (const x of filas) { if (!comentarioReaccionable(x.comentario_id)) throw sinPermiso(); gastarCupoChat('reaccion'); Object.assign(x, { emoji: cambios.emoji, creado_en: ahora() }); }
        persistirYa();
        return copia(filas);
      }
      // Como la 033: lo fijado y las listas, el coach; cada silencio, quien lo puso; los miembros no se cambian (se quitan y se ponen)
      if (t === 'listas_difusion_miembros') throw sinPermisoTabla(t);
      if (t === 'privacidad_vista') {
        const filas = tabla(t).filter((x) => cumple(x, f) && x.usuario_id === sesion?.user.id);
        for (const x of filas) { const m = { ...x, ...copia(cambios) }; prepararPrivacidad(m, x); Object.assign(x, m); }
        persistirYa();
        return copia(filas);
      }
      if (t === 'conversacion_fijado' || t === 'listas_difusion' || t === 'chat_silencios') {
        if (t !== 'chat_silencios' && !esCoach()) return [];
        const filas = tabla(t).filter((x) => cumple(x, f) && VISIBLE[t](x));
        for (const x of filas) {
          const m = { ...x, ...copia(cambios) };
          if (t === 'conversacion_fijado') prepararFijado(m, x); else if (t === 'chat_silencios') prepararSilencio(m, x); else prepararLista(t, m, x);
          Object.assign(x, m);
        }
        persistirYa();
        return copia(filas);
      }
      if (t === 'conversacion_estado') {
        if (!esCoach()) return [];
        const filas = tabla(t).filter((x) => cumple(x, f));
        for (const x of filas) { const m = { ...x, ...copia(cambios), atleta_id: x.atleta_id }; prepararEstadoConversacion(m, x); Object.assign(x, m); }
        persistirYa();
        return copia(filas);
      }
      // Como la 027: en la comunidad, los atletas no cambian nada directamente; el coach abre o cierra, resuelve
      // avisos y cambia sus retos. Publicaciones y comentarios no se cambian (fijar y ocultar van por funciones).
      if (t.startsWith('comunidad_')) {
        if (['comunidad_posts', 'comunidad_comentarios', 'comunidad_miembros', 'comunidad_reacciones', 'comunidad_cupos', 'comunidad_votos', 'comunidad_animos', 'comunidad_companeros', 'comunidad_reto_equipos'].includes(t)) throw new Error('permission denied for table ' + t);
        // (053) un atleta cambia o cancela la quedada que propuso
        if (!esCoach() && !(t === 'comunidad_eventos' && soyMiembro())) return [];
        if (['comunidad_evento_asistentes', 'comunidad_destacados', 'comunidad_moderacion', 'comunidad_plantillas'].includes(t)) throw new Error('permission denied for table ' + t);
        // (044) un evento: como comunidad_evento_preparar (y al cancelarlo se queda cancelado)
        if (t === 'comunidad_eventos') {
          const filas = tabla(t).filter((fila) => cumple(fila, f) && (esCoach() || fila.creado_por === sesion?.user.id));
          const nuevas = filas.map((fila) => { const m = { ...fila, ...copia(cambios) }; prepararEvento(m, fila); comprobarChecks(t, m); return [fila, m]; });
          for (const [fila, m] of nuevas) {
            const masPlazas = m.plazas !== fila.plazas;
            Object.assign(fila, m);
            if (masPlazas) promoverEspera(fila.id); // (114) con más plazas, entra quien espera
          }
          persistirYa();
          return copia(filas);
        }
        const permitidas = { comunidad_ajustes: ['activa'], comunidad_reportes: ['resuelto_en'] }[t];
        if (permitidas && Object.keys(cambios).some((k) => !permitidas.includes(k))) throw new Error('De un aviso solo se cambia si está resuelto');
        const filas = tabla(t).filter((fila) => cumple(fila, f));
        if (t === 'comunidad_retos') for (const fila of filas) comprobarChecks(t, { ...fila, ...cambios });
        for (const fila of filas) {
          const c = { ...copia(cambios) };
          if (t === 'comunidad_reportes') c.resuelto_en = c.resuelto_en ? fila.resuelto_en || ahora() : null;
          if (t === 'comunidad_ajustes') c.actualizado_en = ahora();
          if (t === 'comunidad_retos') delete c.creado_en;
          Object.assign(fila, c);
        }
        persistirYa();
        return copia(filas);
      }
      const res = [];
      // Como la 030 (y la 031): los avisos y la ficha del atleta solo los cambia el coach (el atleta, ni su estado ni su baja,
      // ni sus días de entreno por semana)
      if ((t === 'avisos' || t === 'atletas') && !esCoach()) return [];
      const c = antesDeActualizar(t, cambios);
      // Como en la base (RLS): nadie cambia lo que no ve (el atleta no marca leído un mensaje que aún no ha salido)
      const filas = tabla(t).filter((fila) => cumple(fila, f) && (esCoach() || !VISIBLE[t] || VISIBLE[t](fila)));
      const porFilaFecha = new Map();
      if (t === 'sesiones' && 'preparacion' in c) for (const fila of filas) comprobarPreparacion(fila, c.preparacion);
      // (089) la ficha de salud para correr, con el consentimiento; la mañana siguiente, la suya
      if (t === 'carrera_atleta') for (const fila of filas) saludCarreraDemo(c, fila.atleta_id);
      if (t === 'carrera_mananas') for (const fila of filas) prepararMananaDemo({ ...fila, ...c }, fila);
      // Como la 056: la FC, el dolor y el semáforo, solo con el consentimiento de datos de salud del atleta (escriba quien escriba)
      if (t === 'sesiones' && c.cardio_hecho && typeof c.cardio_hecho === 'object' && ['fc_media', 'fc_max', 'dolor', 'semaforo'].some((k) => k in c.cardio_hecho)
        && filas.some((fila) => !consentimientoDe(atletaDeSesion(fila.id)))) {
        c.cardio_hecho = { ...c.cardio_hecho };
        for (const k of ['fc_media', 'fc_max', 'dolor', 'semaforo']) delete c.cardio_hecho[k];
      }
      if (t === 'sesiones' && 'dia_previsto' in c) for (const fila of filas) comprobarDiaPrevisto({ ...fila, ...c });
      // Como la migración 008: si el coach mueve una semana, el plan del atleta se mueve con ella
      if (t === 'semanas' && 'fecha_inicio' in c) {
        for (const fila of filas) {
          if (fila.fecha_inicio === c.fecha_inicio) continue;
          for (const ses of tabla('sesiones')) {
            if (ses.semana_id !== fila.id || !ses.dia_previsto) continue;
            ses.dia_previsto = fila.fecha_inicio && c.fecha_inicio ? sumar(ses.dia_previsto, diasEntreIso(fila.fecha_inicio, c.fecha_inicio)) : null;
          }
        }
      }
      if (t === 'habitos') for (const fila of filas) protegerHabito(fila, c);
      if (t === 'menu_comidas') { delete c.con_foto; for (const fila of filas) { comprobarMenu({ ...fila, ...c }, fila); if (fila.con_foto && 'fecha' in c && c.fecha !== fila.fecha) throw new Error('Una comida con foto no se cambia de día'); } }   // (079) con_foto no se cambia desde la app
      // Como la 023: tampoco al cambiarla, la misma receta dos veces en una comida para el mismo tipo de día
      if (t === 'recetas_atleta' && ('toma' in c || 'variante' in c)) for (const fila of filas) {
        const m = { ...fila, ...c };
        if (tabla('recetas_atleta').some((x) => x !== fila && x.atleta_id === m.atleta_id && x.receta_id === m.receta_id && x.toma === m.toma && (x.variante || null) === (m.variante || null))) {
          throw new Error('duplicate key value violates unique constraint "recetas_atleta_unica"');
        }
      }
      if (t === 'recetas_atleta' && !esCoach() && c.cambio_pedido_en) {
        // Como la 022: la fecha de la petición solo cambia al pedirla o al cambiar la nota
        for (const fila of filas) if (fila.cambio_pedido_en && ('cambio_nota' in c ? c.cambio_nota : fila.cambio_nota) === fila.cambio_nota) porFilaFecha.set(fila, fila.cambio_pedido_en);
      }
      if ((t === 'planes_nutricion' || t === 'registros_nutricion') && 'atleta_id' in c && filas.some((fila) => fila.atleta_id !== c.atleta_id)) throw new Error('No se puede pasar a otro atleta');
      if (t === 'registros_nutricion') for (const fila of filas) prepararRegistroNutricion({ ...fila, ...c });
      if (t === 'objetivos') for (const fila of filas) comprobarMarca({ ...fila, ...copia(c) });
      if (t === 'preguntas_checkin') for (const fila of filas) protegerPregunta(fila, c);
      if (t === 'checkins' && 'respuestas' in c) for (const fila of filas) validarRespuestas({ ...fila, ...copia(c) }, fila);
      const porFila = new Map();
      // Como la 030: tareas (no cambian de atleta; solo el coach), avisos programados, bajas y mensajes programados
      if (t === 'tareas' || t === 'tareas_plantillas') { if (!esCoach()) return []; if ('atleta_id' in c && filas.some((fila) => fila.atleta_id !== c.atleta_id)) throw new Error('Una tarea no se puede pasar a otro atleta: ponle una nueva'); delete c.creada_en; }
      if (t === 'avisos' || t === 'atletas' || t === 'comentarios') {
        for (const fila of filas) {
          const m = { ...fila, ...copia(c) };
          if (t === 'avisos') prepararAviso(m, fila);
          if (t === 'atletas' && ('estado' in c || 'baja_en' in c)) fechaBaja(m, fila);
          if (t === 'comentarios') prepararComentario(m, fila);
          porFila.set(fila, m);
        }
      }
      // Cuestionarios: lo que pone el trigger depende de cada fila
      if (t === 'cuestionarios') for (const fila of filas) { const m = { ...copia(fila), ...copia(c) }; prepararCuestionario(m, fila); porFila.set(fila, m); }
      // (lo que ajusta comprobarEnlaces en cada fila, como el trigger: se aplica después)
      const ajustes = new Map();
      // (como la 037, archivos_aa_mover: al pasar a otro atleta, ni el pie, ni la estrella, ni la serie del de antes)
      const LIMPIAR_AL_MOVER = { nota_atleta: null, destacado: false, sesion_ejercicio_id: null, serie_numero: null };
      if (t === 'archivos') for (const fila of filas) { const m = porFila.get(fila) || { ...fila, ...copia(c) }; const mueve = m.atleta_id !== fila.atleta_id; if (mueve) Object.assign(m, LIMPIAR_AL_MOVER); comprobarEnlaces(m, fila); comprobarAngulo(m, fila); ajustes.set(fila, { serie_numero: m.serie_numero ?? null, repite_de: m.repite_de ?? null, angulo_de: m.angulo_de ?? null, atleta: fila.atleta_id, mueve }); }
      for (const fila of filas) comprobarChecks(t, porFila.get(fila) || { ...fila, ...copia(c) });
      for (const fila of filas) {
        if (porFila.has(fila)) { Object.assign(fila, porFila.get(fila)); res.push(fila); continue; }
        // Como la migración 008: si la sesión cambia de semana, su día previsto se quita (salvo que venga uno nuevo)
        if (t === 'sesiones' && 'semana_id' in c && c.semana_id !== fila.semana_id && !('dia_previsto' in c)) fila.dia_previsto = null;
        // Como la 032: la ruta o la miniatura que deja de estar registrada, a la cola de Storage
        const antes = t === 'archivos' ? [fila.ruta, fila.poster_ruta] : [];
        Object.assign(fila, copia(c));
        if (t === 'archivos') {
          encolar(antes.filter((r) => r && r !== fila.ruta && r !== fila.poster_ruta));
          const aj = ajustes.get(fila);
          if (aj) { if (aj.mueve) Object.assign(fila, LIMPIAR_AL_MOVER); fila.serie_numero = aj.serie_numero; fila.repite_de = aj.repite_de; fila.angulo_de = aj.angulo_de; alMoverArchivo(fila, aj.atleta); }
        }
        if (porFilaFecha.has(fila)) fila.cambio_pedido_en = porFilaFecha.get(fila);
        if (t === 'comidas_atleta') normalizarOpcional(fila);
        if (t === 'objetivos') comprobarMarca(fila); res.push(fila);
      }
      if (t === 'pausas') for (const x of res) comprobarPausa(x);
      persistirYa();
      return copia(res);
    },
    async upsert(t, filas, onConflict) {
      sinRedDemo();
      if (T160.includes(t)) {   // (160)
        const res = (Array.isArray(filas) ? filas : [filas]).map((x) => apuntar160(t, x, tabla(t).find((y) => (t === 'apuntes_permiso' ? y.atleta_id === x.atleta_id : !!x.id && y.id === x.id)) || null));
        persistirYa();
        return copia(res);
      }
      // Como la 123: lo del árbol, una fila por atleta y clave (la suya, o cualquiera el coach)
      if (t === 'esencial_arbol') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const x = tabla(t).find((y) => y.atleta_id === fila.atleta_id && y.clave === fila.clave);
          if (!x) return insertar(t, fila);
          if (!(esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()))) throw sinPermiso();
          comprobarAlta(t);
          Object.assign(x, { valor: copia(fila.valor ?? {}), actualizado_en: ahora() });
          return x;
        });
        persistirYa();
        return copia(res);
      }
      // Como la 155: el aviso de ausencia, una fila, del coach; el día, de hoy a seis meses; la nota, hasta 200 letras
      if (t === 'coach_ausencia') {
        if (!esCoach()) throw new Error('new row violates row-level security policy');
        const fila = (Array.isArray(filas) ? filas : [filas])[0] || {};
        const hoy = fechaMadrid();
        const hasta = String(fila.hasta || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta) || hasta < hoy || hasta > sumar(hoy, 180)) throw new Error('Elige un día de aquí a seis meses');
        const texto = String(fila.texto || '').replace(/\s+/g, ' ').trim();
        if (texto.length > 200) throw new Error('new row for relation "coach_ausencia" violates check constraint "coach_ausencia_valida"');
        db.coach_ausencia = [{ id: 1, hasta, texto, actualizada_en: ahora() }];
        persistirYa();
        return copia(db.coach_ausencia);
      }
      // Como la 122: el permiso lo pone (o lo cambia) el coach
      if (t === 'referencia_permisos') {
        if (!esCoach()) throw sinPermiso();
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const x = tabla(t).find((y) => y.atleta_id === fila.atleta_id);
          if (!x) return insertar(t, fila);
          Object.assign(x, { permitido: !!fila.permitido, puesto_en: ahora() });
          return x;
        });
        persistirYa();
        return copia(res);
      }
      if (t === 'menu_fotos' || t === 'atletas_imagenes') throw sinPermisoTabla(t);   // (079, 080)
      soloCoach(t);
      // Como la 037: la valoración del atleta (una por vídeo)
      if (t === 'video_autoevaluacion') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const existente = tabla(t).find((x) => x.archivo_id === fila.archivo_id);
          if (!existente) return insertar(t, fila);
          if (!VISIBLE[t](existente) || esCoach()) throw sinPermiso();
          const m = { ...existente, ...copia(fila) };
          prepararAutoevaluacion(m, existente);
          comprobarChecks(t, m);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // Como la 039: la velocidad mínima, una por ejercicio (solo el coach, con su trigger)
      if (t === 'umbrales_velocidad') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const existente = tabla(t).find((x) => x.ejercicio_id === fila.ejercicio_id);
          if (!existente) return insertar(t, fila);
          const m = { ...existente, ...copia(fila) };
          prepararUmbral(m, existente);
          comprobarChecks(t, m);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // Como la 082: una por coach (la suya; la hora la pone la base)
      // (y como la 085: los ajustes de la lista de Atletas, uno por coach; lo de cada atleta, uno por coach y atleta)
      if (t === 'revision_ajustes' || t === 'panel_ajustes' || t === 'radar_ajustes' || t === 'atletas_panel') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const yo = sesion?.user.id;
          if (fila.usuario_id && fila.usuario_id !== yo) throw sinPermiso();
          if (t !== 'revision_ajustes' && !esCoach()) throw sinPermiso();
          const existente = tabla(t).find((x) => x.usuario_id === yo && (t !== 'atletas_panel' || x.atleta_id === fila.atleta_id));
          const m = { ...(existente || {}), ...copia(fila), usuario_id: yo, actualizado_en: ahora() };
          if (!existente) return insertar(t, m);
          comprobarChecks(t, m);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // Como la 040: una por atleta y lunes (el trigger pone la hora y deja la nota vacía en null)
      if (t === 'revisiones_semanales') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const limpia = (m) => { m.actualizado_en = ahora(); if (m.nota != null && !String(m.nota).trim()) m.nota = null; return m; };
          const existente = tabla(t).find((x) => x.atleta_id === fila.atleta_id && x.lunes === fila.lunes);
          if (!existente) return insertar(t, limpia({ ...copia(fila) }));
          const m = limpia({ ...existente, ...copia(fila) });
          comprobarChecks(t, m);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      if (t === 'video_revisiones' || t === 'tecnica_plantillas') {
        const clave = t === 'video_revisiones' ? 'archivo_id' : 'ejercicio_id';
        const res = (Array.isArray(filas) ? filas : [filas]).map((fila) => {
          const existente = tabla(t).find((x) => x[clave] === fila[clave]);
          if (!existente) return insertar(t, fila);
          const m = { ...existente, ...copia(fila) };
          if (t === 'video_revisiones') prepararRevision(m, existente); else { m.puntos = (m.puntos || []).map((p) => String(p).trim()); m.actualizado_en = ahora(); }
          comprobarChecks(t, m);
          const vozAntes = existente.voz_archivo_id;
          Object.assign(existente, m);
          if (t === 'video_revisiones' && vozAntes && vozAntes !== existente.voz_archivo_id) soltarVoz(vozAntes);
          return existente;
        });
        persistirYa();
        return copia(res);
      }
      if (['presencia', 'chat_cupos', 'comentario_destacados', 'encuestas_chat', 'encuesta_votos', 'chat_eventos', 'travesia_semanas', 'apuntes_vistos', 'travesia_envios', 'travesia_perfil', 'travesia_dia', 'travesia_aullidos', 'travesia_liga', 'travesia_reto_equipo', 'travesia_fiesta', 'voces_coach', 'apuntes_semanas', 'apuntes_duelos', 'agenda_vida', 'objetivos_propuestos', 'objetivos_rondas', 'suplementos', 'suplementos_tomas', 'protocolos_atleta', 'protocolos_hechos', 'musica_sesion', 'musica_aperturas_lista', 'musica_biblioteca', 'musica_retos', 'animo_fijados', 'portadas'].includes(t)) throw sinPermisoTabla(t);
      // Como la 034: la versión vista (con el usuario que sea, la base la pone a tu nombre: es la tuya la que cambia)
      if (t === 'privacidad_vista') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((f) => {
          const existente = tabla(t).find((x) => x.usuario_id === sesion?.user.id);
          if (!existente) return insertar(t, f);
          const m = { ...existente, ...copia(f) };
          prepararPrivacidad(m, existente);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // Como la 033: lo fijado (uno por conversación) y el silencio propio
      if (t === 'conversacion_fijado' || t === 'chat_silencios') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((f) => {
          const existente = t === 'conversacion_fijado' ? tabla(t).find((x) => x.atleta_id === f.atleta_id)
            : tabla(t).find((x) => x.atleta_id === f.atleta_id && x.usuario_id === sesion?.user.id);
          if (!existente) return insertar(t, f);
          const m = { ...existente, ...copia(f) };
          if (t === 'conversacion_fijado') prepararFijado(m, existente); else prepararSilencio(m, existente);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // Como la 032: el estado de una conversación (el coach) y la reacción propia (insertar o cambiar el emoji)
      if (t === 'conversacion_estado' || t === 'comentario_reacciones') {
        const res = (Array.isArray(filas) ? filas : [filas]).map((f) => {
          const existente = t === 'conversacion_estado' ? tabla(t).find((x) => x.atleta_id === f.atleta_id)
            : tabla(t).find((x) => x.comentario_id === f.comentario_id && x.usuario_id === sesion?.user.id);
          if (!existente) return insertar(t, f);
          if (t === 'comentario_reacciones') {
            if (deBajaYo()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
            if (!EMOJIS_CHAT.includes(f.emoji)) throw new Error('Algún valor está fuera de rango.');
            if (!comentarioReaccionable(existente.comentario_id)) throw sinPermiso();
            gastarCupoChat('reaccion');
            return Object.assign(existente, { emoji: f.emoji, creado_en: ahora() });
          }
          const m = { ...existente, ...copia(f) };
          prepararEstadoConversacion(m, existente);
          return Object.assign(existente, m);
        });
        persistirYa();
        return copia(res);
      }
      // (v0.210) sin columnas, la clave primaria (como Postgres): guardar el canal de YouTube en la demo fallaba con «split»
      const cols = String(onConflict || 'id').split(',').map((c) => c.trim());
      const lista = Array.isArray(filas) ? filas : [filas];
      const res = lista.map((f) => {
        const existente = tabla(t).find((x) => cols.every((c) => x[c] === f[c]));
        if (existente) {
          const c = copia(antesDeActualizar(t, f, existente));
          if (t === 'registros_habito') prepararRegistroHabito(Object.assign(c, { habito_id: existente.habito_id, fecha: existente.fecha }));
          if (t === 'registros_nutricion') { const m = { ...existente, ...c }; prepararRegistroNutricion(m); c.actualizado_en = m.actualizado_en; }
          if (t === 'checkins' && 'respuestas' in c) validarRespuestas({ ...existente, ...c }, existente);
          if (t === 'cuestionarios') { const m = { ...copia(existente), ...c }; prepararCuestionario(m, existente); Object.assign(c, m); }
          comprobarChecks(t, { ...existente, ...c });
          Object.assign(existente, c, { id: existente.id });
          if (t === 'comidas_atleta') normalizarOpcional(existente);
          return existente;
        }
        return insertar(t, f);
      });
      persistirYa();
      return copia(res);
    },
    async delete(t, f) {
      sinRedDemo();
      // Como la 160: cada atleta, lo suyo; al retirar el permiso se van sus tomas y sus analíticas
      if (T160.includes(t)) {
        const suya = (x) => cumple(x, f) && !!miAtletaId() && x.atleta_id === miAtletaId();
        if (t === 'apuntes_permiso' && tabla(t).some(suya)) for (const u of ['tension_tomas', 'analiticas']) db[u] = tabla(u).filter((x) => x.atleta_id !== miAtletaId());
        db[t] = tabla(t).filter((x) => !suya(x));
        persistirYa();
        return [];
      }
      // Como la 123: lo del árbol, cada atleta lo suyo; el coach, todo
      if (t === 'esencial_arbol') {
        if (!esCoach()) comprobarAlta(t);
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()))));
        persistirYa();
        return [];
      }
      // Como la 122: el atleta quita las suyas (origen app); el coach, cualquiera. El permiso, solo el coach
      if (t === 'series_referencia' || t === 'referencia_permisos') {
        if (t === 'referencia_permisos' && !esCoach()) return [];
        if (!esCoach()) comprobarAlta(t);
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId() && x.origen === 'app'))));
        persistirYa();
        return [];
      }
      if (t === 'esencial_ajustes') {
        if (!esCoach()) return [];
        for (const x of tabla(t).filter((y) => cumple(y, f))) registrarAjuste({ ...x }, null);
        db[t] = tabla(t).filter((x) => !cumple(x, f));
        persistirYa();
        return [];
      }
      if (t === 'menu_fotos') throw sinPermisoTabla(t);   // (079) solo con plato_foto_quitar
      if (t === 'atletas_imagenes') throw sinPermisoTabla(t);   // (080) solo con a_medida_imagen_quitar
      // (107) su lista de medicación: la borra él (al borrar sus respuestas de salud) o el coach. (108) Sus pruebas, igual.
      // (109) Y sus molestias de fuera del check-in
      if (t === 'medicacion_atleta' || t === 'pruebas_fisicas' || t === 'dolor_registros') {
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId()))));
        persistirYa();
        return [];
      }
      // (078) las pausas las quita el coach
      if (t === 'pausas') {
        if (!esCoach()) return [];
        db[t] = tabla(t).filter((x) => !cumple(x, f));
        persistirYa();
        return [];
      }
      if (['novedades', 'cobros_atletas', 'pagos', 'recetas', 'guias', 'fichas_ejercicio', 'ejercicios_fichas', 'recetas_atleta', 'tareas', 'tareas_plantillas', 'conversacion_estado', 'video_revisiones', 'tecnica_plantillas', 'recordatorios_tecnica', 'frases_correccion', 'videos_modelo', 'umbrales_velocidad', 'carrera_atleta', 'carrera_eventos', 'carrera_semanas', 'carrera_revisiones', 'carrera_recetas', 'carrera_peticiones'].includes(t) && !esCoach()) return [];
      // Como la 119: lo leído lo desmarca su atleta (el coach solo lo ve)
      if (t === 'conceptos_leidos') {
        if (esCoach() || !miAtletaId()) return [];
        comprobarAlta(t);
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && x.atleta_id === miAtletaId()));
        persistirYa();
        return [];
      }
      // Como la 055: la receta guardada la quita su atleta (el coach solo las ve)
      if (t === 'recetas_favoritas') {
        if (esCoach() || !miAtletaId()) return [];
        comprobarAlta(t);
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && x.atleta_id === miAtletaId()));
        persistirYa();
        return [];
      }
      // Como la 037: la valoración la quita su atleta (el coach solo la lee)
      if (t === 'video_autoevaluacion') {
        if (esCoach() || !miAtletaId()) return [];
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && x.atleta_id === miAtletaId()));
        persistirYa();
        return [];
      }
      // Como la 035: al quitar una corrección, su voz se va con ella
      if (t === 'video_revisiones') {
        const fuera = tabla(t).filter((x) => cumple(x, f));
        db[t] = tabla(t).filter((x) => !fuera.includes(x));
        for (const x of fuera) soltarVoz(x.voz_archivo_id);
        persistirYa();
        return [];
      }
      // Como la 032: el atleta no borra mensajes a mano (los elimina para todos con comentario_eliminar); reacciones y
      // destacados, cada uno los suyos; la presencia y los cupos, nadie
      if (t === 'comentarios' && !esCoach()) return [];
      if (['presencia', 'chat_cupos', 'encuestas_chat', 'encuesta_votos', 'chat_eventos'].includes(t)) throw sinPermisoTabla(t);
      // (155) el aviso de ausencia lo quita el coach
      if (t === 'coach_ausencia') { if (!esCoach()) throw sinPermiso(); db.coach_ausencia = []; persistirYa(); return []; }
      if (['conversacion_fijado', 'listas_difusion', 'listas_difusion_miembros'].includes(t) && !esCoach()) return [];
      if (t === 'listas_difusion') { borrarCascada(t, tabla(t).filter((x) => cumple(x, f)).map((x) => x.id)); persistirYa(); return []; }
      if (t === 'comentario_reacciones' || t === 'comentario_destacados' || t === 'chat_silencios') {
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && x.usuario_id === sesion?.user.id));
        persistirYa();
        return [];
      }
      // Como la 027: cada uno borra lo suyo (que ve); el coach, cualquier publicación o comentario, sus retos y avisos
      if (t.startsWith('comunidad_')) {
        if (['comunidad_ajustes', 'comunidad_miembros', 'comunidad_reacciones', 'comunidad_reportes', 'comunidad_cupos', 'comunidad_votos', 'comunidad_animos', 'comunidad_companeros', 'comunidad_reto_equipos', 'comunidad_guardados',
          'comunidad_evento_asistentes', 'comunidad_destacados', 'comunidad_moderacion'].includes(t)) return [];
        if (['comunidad_retos', 'comunidad_eventos', 'comunidad_plantillas'].includes(t) && !esCoach()) return [];
        const ids = tabla(t).filter((x) => cumple(x, f) && (esCoach() || (x.autor_id === sesion?.user.id && VISIBLE[t](x)))).map((x) => x.id);
        borrarCascada(t, ids);
        persistirYa();
        return [];
      }
      // (060) lo de la travesía y los apuntes vistos: el coach cualquiera; el atleta, lo suyo
      if (t === 'apuntes_duelos') { db[t] = tabla(t).filter((x) => !(cumple(x, f) && esCoach())); persistirYa(); return []; }   // (065: solo el coach)
      if (t === 'travesia_semanas' || t === 'apuntes_vistos' || t === 'travesia_perfil' || t === 'travesia_dia' || t === 'travesia_liga' || t === 'apuntes_semanas') {
        // (062: lo de hoy de la etapa del día, el atleta no lo borra: le daría intentos de más)
        const hoyM = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && (esCoach() || (!!miAtletaId() && x.atleta_id === miAtletaId() && !(t === 'travesia_dia' && x.dia >= hoyM)))));
        persistirYa();
        return [];
      }
      if (t === 'voces_coach') throw sinPermisoTabla(t);
      if (t === 'travesia_reto_equipo' || t === 'travesia_fiesta') {
        if (esCoach()) db[t] = tabla(t).filter((x) => !cumple(x, f));
        persistirYa();
        return [];
      }
      if (t === 'travesia_aullidos') {
        db[t] = tabla(t).filter((x) => !(cumple(x, f) && esCoach()));   // (062: quien aúlla no lo borra; se van solos)
        persistirYa();
        return [];
      }
      if (t === 'travesia_envios') throw sinPermisoTabla(t);
      if (SIN_ID.includes(t)) { db[t] = tabla(t).filter((x) => !cumple(x, f)); persistirYa(); return; }
      // Como la 032 (revisión): el atleta borra sus archivos, pero no un adjunto del chat que lleva mensajes
      // (035) ni la voz del coach de una corrección
      const ids = tabla(t).filter((x) => cumple(x, f) && (t !== 'archivos' || esCoach() || (x.atleta_id === miAtletaId() && (!DEL_CHAT.includes(x.tipo) || !archivoConMensajes(x.id)) && !esVozDeVideo(x.id)))).map((x) => x.id);
      if (t === 'preguntas_checkin' && ids.some(conRespuestas)) throw new Error('Esta pregunta ya tiene respuestas: archívala para no perderlas');
      // Como la 030: si se borra el archivo con que se hizo una tarea aún sin revisar, la tarea vuelve a pendiente
      if (t === 'archivos') for (const k of tabla('tareas')) if (ids.includes(k.archivo_id) && !k.revisada_en) Object.assign(k, { hecha_en: null, respuesta: null, archivo_id: null });
      borrarCascada(t, ids);
      persistirYa();
    },
    // (059) Las funciones de Supabase: en la demo, solo «youtube-canal», con unos vídeos inventados (ids que no existen:
    // salen sin miniatura) para enseñar cómo queda «Aprende» con el canal puesto
    async funcion(nombre) {
      sinRedDemo();
      if (nombre !== 'youtube-canal') throw new Error('Esta función no está en la demo');
      const c = tabla('youtube_canal')[0];
      if (!c || (!esCoach() && c.activo === false)) return { canal: null, videos: [] };
      const hace = (d) => new Date(Date.now() - d * 86400000).toISOString();
      return { canal: { id: 'UCdemoFBEdemoFBEdemoFBE0', nombre: c.canal, titulo: 'FBE Coaching (demo)' }, videos: [
        { id: 'FBEdemo0001', titulo: 'Sentadilla: los 3 errores que más veo', publicado: hace(2), descripcion: 'La técnica, paso a paso.' },
        { id: 'FBEdemo0002', titulo: 'Cómo programar una semana de descarga', publicado: hace(9), descripcion: null },
        { id: 'FBEdemo0003', titulo: 'Proteína: cuánta y cuándo (lo que dice la evidencia)', publicado: hace(16), descripcion: null },
      ] };
    },
    async rpc(nombre, args) {
      sinRedDemo();
      const uid = sesion?.user.id;
      const perfil = tabla('perfiles').find((p) => p.id === uid);
      // Migración 021: el resumen de los pagos del atleta con la sesión abierta (solo eso)
      if (nombre === 'mi_cobro') {
        const yo = tabla('atletas').find((a) => a.perfil_id === uid);
        const pagos = yo ? tabla('pagos').filter((x) => x.atleta_id === yo.id) : [];
        if (!pagos.length) return [];
        const r = resumenCobros(pagos, hoyISO());
        const debeDesde = pagos.filter((x) => x.estado !== 'pagado' && x.periodo_desde <= hoyISO()).map((x) => x.periodo_desde).sort()[0] || null;
        return [{ pagado_hasta: r.pagadoHasta, debe: r.debe, debe_desde: debeDesde, estado: r.estado === 'sin_datos' ? 'al_dia' : r.estado }];
      }
      // (090) el resultado de una carrera: el atleta, de las suyas que ya han sido (hasta 60 días); el coach, de cualquiera
      // (091) FBE Esencial: su plan (la plantilla según su cuestionario, copiada desde su lunes, como en la base) y el visto bueno
      if (nombre === 'tension_160') return true;   // (160) tu tensión y tus analíticas
      if (nombre === 'equipo_159') return true;   // (159) revision por excepcion y preparar una fecha
      if (nombre === 'esencial_asignar_plan') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes pedir tu propio plan');
        const a = tabla('atletas').find((x) => x.id === id);
        if (!a) throw new Error('Ese atleta no existe');
        if (a.modalidad !== 'por_su_cuenta') throw new Error('Solo para quien va por su cuenta (FBE Esencial)');
        const ya = tabla('bloques').filter((x) => x.atleta_id === id && !x.es_plantilla && ['activo', 'ajustado', 'planificado'].includes(x.estado))
          .sort((x, y) => String(y.fecha_inicio || '').localeCompare(String(x.fecha_inicio || '')))[0];
        if (ya) return { bloque: ya.id, nuevo: false };
        const c = tabla('cuestionarios').find((x) => x.atleta_id === id);
        if (!c?.completado_en || !c.resultado) throw new Error('Antes, el cuestionario (con la parte de salud)');
        if (c.resultado !== 'sin_valoracion' && !a.visto_bueno_en) throw new Error('Antes de empezar, el visto bueno médico');
        const plantillas = tabla('bloques').filter((x) => x.es_plantilla).sort((x, y) => String(x.creado_en || '').localeCompare(String(y.creado_en || '')));
        // (099) la criba y la rutina que ha elegido de su catálogo (si no, la de su cuestionario)
        const primeras = (c.experiencia || 'ninguna') === 'ninguna' || (c.experiencia === 'menos_1' && (c.gustos?.ahora === 'parado' || c.gustos?.tecnica === 'no'));
        const suya = !primeras && a.esencial_plantilla && a.esencial_plantilla !== 'Primeras 4 semanas' && plantillas.find((x) => x.esencial_catalogo && x.nombre === a.esencial_plantilla);
        const elegida = primeras ? 'Primeras 4 semanas' : suya ? suya.nombre : plantillaEsencial(c);
        const pl = plantillas.find((x) => x.nombre === elegida) || plantillas.find((x) => x.nombre === 'Primeras 4 semanas');
        if (!pl) throw new Error('No está la plantilla «Primeras 4 semanas»');
        // Su lunes: el de su tanda si aún no ha llegado; si ya llegó (esta semana) o pasó, este lunes hasta el miércoles y,
        // desde el jueves, el siguiente (097); sin tanda, el próximo lunes
        const hoyM = fechaMadrid(), lunesM = lunesDe(hoyM);
        const tarde = Math.round((Date.parse(`${hoyM}T12:00:00Z`) - Date.parse(`${lunesM}T12:00:00Z`)) / 864e5) > 2;
        const inicio = !a.esencial_inicio ? (hoyM === lunesM ? hoyM : sumar(lunesM, 7)) : a.esencial_inicio > lunesM ? a.esencial_inicio : tarde ? sumar(lunesM, 7) : lunesM;
        const nuevo = copiarPlantillaEsencial(tabla, { plantilla: pl, atletaId: id, inicio, uuid, ahoraISO: new Date().toISOString() });
        if (!enGimnasio(c)) primerasACasa(tabla, nuevo, c);   // (163) las cuatro semanas, en su versión para casa
        // (099) las plantillas de la biblioteca no llevan esfuerzo: de partida, «te sobran 2-3» (menos en lo que va por tiempo)
        const susSemanas = new Set(tabla('semanas').filter((w) => w.bloque_id === nuevo.id).map((w) => w.id));
        const susSesiones = new Set(tabla('sesiones').filter((s) => susSemanas.has(s.semana_id)).map((s) => s.id));
        for (const x of tabla('sesion_ejercicios')) {
          if (susSesiones.has(x.sesion_id) && x.rir_objetivo == null && x.rpe_objetivo == null && !tabla('ejercicios').find((e) => e.id === x.ejercicio_id)?.por_tiempo) x.rir_objetivo = 2.5;
        }
        persistirYa();
        return { bloque: nuevo.id, nuevo: true, plantilla: pl.nombre, inicio };
      }
      // (092) FBE Esencial: la semana siguiente, preparada por el motor en su móvil (como en la base)
      if (nombre === 'esencial_semana_siguiente') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes preparar tu propia semana');
        const r = semanaSiguienteEsencial(tabla, { p: args?.p || {}, atletaId: id, hoy: fechaMadrid(), uuid, ahoraISO: new Date().toISOString() });
        persistirYa();
        return r;
      }
      // (094) FBE Esencial: la alternativa para siempre (como en la base)
      // (099) FBE Esencial: el catálogo de rutinas y elegir una, como en la base
      // (migración 100) las dudas del directo que Pelayo ha contestado y hecho públicas, sin quién preguntó
      // (126) el plan del año del atleta que llama: sus fases (sin las notas del coach) y su fecha clave
      if (nombre === 'plan_anual_mio') {
        const yo = miAtletaId();
        const fases = tabla('plan_fases').filter((f) => yo && f.atleta_id === yo)
          .sort((a, b) => String(a.desde).localeCompare(String(b.desde)) || String(a.creada_en).localeCompare(String(b.creada_en)))
          .map(({ id, tipo, nombre: n, desde, hasta }) => ({ id, tipo, nombre: n, desde, hasta }));
        const c = tabla('plan_fecha_clave').find((x) => yo && x.atleta_id === yo);
        return copia({ fases, clave: c ? { fecha: c.fecha, que: c.que } : null });
      }
      if (nombre === 'esencial_respuestas_publicas') {
        const yo = tabla('atletas').find((x) => x.id === miAtletaId());
        if (!esCoach() && yo?.modalidad !== 'por_su_cuenta') return [];
        return tabla('esencial_notas').filter((x) => x.tipo === 'pregunta_directo' && x.publica && x.respuesta && x.pregunta_publica)
          .sort((a, b) => String(b.respondida_en || '').localeCompare(String(a.respondida_en || '')))
          .map((x) => ({ id: x.id, pregunta: x.pregunta_publica, respuesta: x.respuesta, respondida_en: x.respondida_en, video: x.respuesta_video || null }));
      }
      // (1.0.5, migración 134) la pregunta del mes, el grupo de salida y la racha compartida, como en la base (más corto)
      const esencialDe = (id) => { const a = tabla('atletas').find((x) => x.id === id); return !!a && a.modalidad === 'por_su_cuenta' && a.estado !== 'baja'; };
      const mesHoy = fechaMadrid().slice(0, 7), lunes134 = lunesDe(fechaMadrid());
      const delMes = (n) => fMadrid(new Date(n.creada_en)).slice(0, 7) === mesHoy;
      if (nombre === 'esencial_preguntas_votacion') {
        const yo = miAtletaId();
        if (!esCoach() && !esencialDe(yo)) return null;
        const votos = tabla('esencial_votos');
        return tabla('esencial_notas').filter((n) => n.tipo === 'pregunta_directo' && n.en_votacion && !n.respondida_en && delMes(n))
          .sort((a, b) => String(a.creada_en).localeCompare(String(b.creada_en)))
          .map((n) => ({ id: n.id, pregunta: n.pregunta_publica, votos: votos.filter((v) => v.pregunta_id === n.id).length, mia: votos.some((v) => v.pregunta_id === n.id && v.atleta_id === yo), propia: n.atleta_id === yo }));
      }
      if (nombre === 'esencial_votar') {
        const yo = miAtletaId();
        if (!esencialDe(yo)) throw new Error('Solo quien va por su cuenta');
        const n = tabla('esencial_notas').find((x) => x.id === args?.p_pregunta);
        if (!n || n.tipo !== 'pregunta_directo' || !n.en_votacion || n.respondida_en || !delMes(n)) throw new Error('Esa pregunta ya no se vota');
        if (n.atleta_id === yo) throw new Error('La tuya no se vota');
        const v = tabla('esencial_votos'), i = v.findIndex((x) => x.pregunta_id === n.id && x.atleta_id === yo);
        if (args?.p_si !== false && i < 0) v.push({ pregunta_id: n.id, atleta_id: yo, creado_en: new Date().toISOString() });
        if (args?.p_si === false && i >= 0) v.splice(i, 1);
        persistirYa();
        return v.filter((x) => x.pregunta_id === n.id).length;
      }
      if (nombre === 'esencial_mi_grupo') {
        const yo = tabla('atletas').find((x) => x.id === miAtletaId());
        if (!yo || !esencialDe(yo.id) || !yo.esencial_inicio || yo.esencial_inicio > fechaMadrid()) return null;
        const es = tabla('atletas').filter((a) => esencialDe(a.id) && a.esencial_inicio);
        const grupoDe = (ini) => { let v = ini; for (let i = 0; i < 60; i++) { if (es.filter((a) => a.esencial_inicio === v).length >= 3) return v; const antes = es.map((a) => a.esencial_inicio).filter((x) => x < v).sort().at(-1); if (!antes) return v; v = antes; } return v; };
        const g = grupoDe(yo.esencial_inicio);
        const del = es.filter((a) => a.esencial_inicio <= fechaMadrid() && grupoDe(a.esencial_inicio) === g);
        const hizo = (a) => { const bs = tabla('bloques').filter((x) => x.atleta_id === a.id && !x.es_plantilla).map((x) => x.id); const ws = tabla('semanas').filter((w) => bs.includes(w.bloque_id) && w.fecha_inicio === lunes134).map((w) => w.id); return tabla('sesiones').some((x) => ws.includes(x.semana_id) && x.completada); };
        const autores = del.map((a) => tabla('comunidad_miembros').find((m) => m.atleta_id === a.id && !m.salido_en && !m.bloqueado)?.perfil_id).filter(Boolean);
        return { lunes: g, semana: Math.floor(diasEntreIso(g, lunes134) / 7) + 1, personas: del.length, entrenado: del.filter(hizo).length, autores };
      }
      // (146) Como la 146: «Tus cuatro primeras semanas» y la orla del grupo (con la regla del grupo de la 134)
      if (['esencial_reto_inicio', 'esencial_orla', 'esencial_orla_nombre', 'esencial_mis_datos_146', 'esencial_146'].includes(nombre)) {
        if (nombre === 'esencial_146') return true;
        const yo = tabla('atletas').find((x) => x.id === miAtletaId());
        if (nombre === 'esencial_mis_datos_146') return yo ? { orla_con_nombre: !!tabla('esencial_orla').find((x) => x.atleta_id === yo.id)?.con_nombre } : null;
        if (nombre === 'esencial_orla_nombre') {
          if (!yo || !esencialDe(yo.id)) throw new Error('Esto es para quien va por su cuenta en FBE Esencial');
          const f = tabla('esencial_orla').find((x) => x.atleta_id === yo.id);
          if (f) Object.assign(f, { con_nombre: !!args?.p_si, cambiado_en: new Date().toISOString() }); else tabla('esencial_orla').push({ atleta_id: yo.id, con_nombre: !!args?.p_si, cambiado_en: new Date().toISOString() });
          persistirYa();
          return null;
        }
        const hoy146 = fechaMadrid();
        if (!yo || !esencialDe(yo.id) || !yo.esencial_inicio || yo.esencial_inicio > hoy146) return null;
        const vivos = tabla('atletas').filter((a) => esencialDe(a.id) && a.esencial_inicio);
        const grupoDe = (ini) => { let v = ini; for (let i = 0; i < 60; i++) { if (vivos.filter((a) => a.esencial_inicio === v).length >= 3) return v; const antes = vivos.map((a) => a.esencial_inicio).filter((x) => x < v).sort().at(-1); if (!antes) return v; v = antes; } return v; };
        const g = grupoDe(yo.esencial_inicio);
        const semana = Math.floor(diasEntreIso(g, lunes134) / 7) + 1;
        const estado = (id, l) => {
          const bs = tabla('bloques').filter((x) => x.atleta_id === id && !x.es_plantilla && x.estado !== 'cancelado').map((x) => x.id);
          const ws = tabla('semanas').filter((w) => bs.includes(w.bloque_id) && w.fecha_inicio === l);
          const ss = tabla('sesiones').filter((x) => ws.some((w) => w.id === x.semana_id));
          if (ws.some((w) => w.esencial_cierre === 'pausa') || !ss.length) return 'pausa';
          return ss.filter((x) => x.completada).length * 2 >= ss.length ? 'si' : 'no';
        };
        const delGrupo = (todos) => tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta' && a.esencial_inicio && a.esencial_inicio <= hoy146 && (todos || a.estado !== 'baja') && grupoDe(a.esencial_inicio) === g);
        if (nombre === 'esencial_reto_inicio') {
          if (semana < 1 || semana > 5) return null;
          const mias = [0, 1, 2, 3].map((k) => { const l = sumar(g, 7 * k); if (l > lunes134) return null; const e = estado(yo.id, l); return l === lunes134 && e !== 'si' ? null : e; });
          const del = delGrupo(false);
          const alDia = del.filter((a) => ![0, 1, 2, 3].some((k) => sumar(g, 7 * k) < lunes134 && estado(a.id, sumar(g, 7 * k)) === 'no')).length;
          return { lunes: g, semana, mias, personas: del.length, al_dia: alDia };
        }
        // la orla
        if (semana < 13 || semana > 20) return null;
        const todos = delGrupo(true);
        if (todos.length < 3) return null;
        const sesionesDe = (a) => { const bs = tabla('bloques').filter((x) => x.atleta_id === a.id && !x.es_plantilla && x.estado !== 'cancelado').map((x) => x.id);
          const ws = tabla('semanas').filter((w) => bs.includes(w.bloque_id) && w.fecha_inicio >= g && w.fecha_inicio < sumar(g, 84));
          return tabla('sesiones').filter((x) => x.completada && ws.some((w) => w.id === x.semana_id)).map((x) => ({ x, l: ws.find((w) => w.id === x.semana_id).fecha_inicio })); };
        const conNombre = (a) => !!tabla('esencial_orla').find((x) => x.atleta_id === a.id)?.con_nombre;
        return { lunes: g, empezasteis: todos.length, llegasteis: todos.filter((a) => a.estado !== 'baja' && sesionesDe(a).some((s) => s.l >= sumar(g, 70))).length,
          sesiones: todos.reduce((n, a) => n + sesionesDe(a).length, 0),
          semanas: todos.reduce((n, a) => n + Array.from({ length: 12 }, (_, k) => estado(a.id, sumar(g, 7 * k))).filter((e) => e === 'si').length, 0),
          con_nombre: conNombre(yo),
          nombres: delGrupo(false).filter(conNombre).map((a) => String(a.nombre || '').trim().split(/\s+/)[0]).sort((x, y) => x.localeCompare(y, 'es')) };
      }
      const rachaSemana = (id, l) => {
        const bs = tabla('bloques').filter((x) => x.atleta_id === id && !x.es_plantilla && x.estado !== 'cancelado').map((x) => x.id);
        const ws = tabla('semanas').filter((w) => bs.includes(w.bloque_id) && w.fecha_inicio === l);
        const ss = tabla('sesiones').filter((x) => ws.some((w) => w.id === x.semana_id));
        if (ws.some((w) => w.esencial_cierre === 'pausa') || !ss.length) return 'pausa';
        return ss.filter((x) => x.completada).length * 2 >= ss.length ? 'si' : 'no';
      };
      const rachaSemanas = (r) => {
        let n = 0;
        const desde = lunesDe(fMadrid(new Date(r.creada_en)));
        for (let l = lunes134; l >= desde; l = sumar(l, -7)) {
          const ms = tabla('rachas_miembros').filter((m) => m.racha_id === r.id && fMadrid(new Date(m.unido_en)) < sumar(l, 7));
          const es = ms.map((m) => rachaSemana(m.atleta_id, l));
          if (es.includes('no')) { if (l === lunes134) continue; break; }
          if (es.includes('si')) n++;
        }
        return n;
      };
      if (RPC_DOS.includes(nombre)) return copia(rpcDos(nombre, args, { tabla, insertar, borrar: (t, id) => { borrarCascada(t, [id]); }, persistirYa, yo: miAtletaId(), uid: usuario()?.id, uuid, hoy: fechaMadrid(), sumar, lunesDe }));   // (158)
      if (nombre === 'mis_rachas') {
        const yo = miAtletaId();
        if (!yo) return [];
        const ms = tabla('rachas_miembros');
        return tabla('rachas').filter((r) => ms.some((m) => m.racha_id === r.id && m.atleta_id === yo)).map((r) => ({ id: r.id, codigo: r.codigo, semanas: rachaSemanas(r),
          miembros: ms.filter((m) => m.racha_id === r.id).map((m) => ({ id: m.atleta_id, nombre: String(tabla('atletas').find((a) => a.id === m.atleta_id)?.nombre || '').trim().split(' ')[0], yo: m.atleta_id === yo,
            cumplida: rachaSemana(m.atleta_id, lunes134) === 'si', toque: tabla('rachas_toques').some((t) => t.racha_id === r.id && t.de_id === yo && t.para_id === m.atleta_id && t.lunes === lunes134), silencio: m.atleta_id === yo ? !!m.silencio : null })) }));
      }
      if (nombre === 'racha_crear') {
        const yo = miAtletaId();
        if (!yo) throw new Error('Solo atletas');
        if (tabla('rachas_miembros').filter((m) => m.atleta_id === yo).length >= 3) throw new Error('Como mucho, tres rachas');
        const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const codigo = Array.from({ length: 6 }, () => L[Math.floor(Math.random() * L.length)]).join('');
        const r = { id: uuid(), codigo, creada_por: yo, creada_en: new Date().toISOString() };
        tabla('rachas').push(r);
        tabla('rachas_miembros').push({ racha_id: r.id, atleta_id: yo, unido_en: r.creada_en, silencio: false });
        persistirYa();
        return { id: r.id, codigo };
      }
      if (nombre === 'racha_unirse') {
        const yo = miAtletaId();
        if (!yo) throw new Error('Solo atletas');
        const r = tabla('rachas').find((x) => x.codigo === String(args?.p_codigo || '').trim().toUpperCase());
        if (!r) return 'no';
        const ms = tabla('rachas_miembros');
        if (ms.some((m) => m.racha_id === r.id && m.atleta_id === yo)) return 'ya';
        if (ms.filter((m) => m.racha_id === r.id).length >= 5) return 'llena';
        if (ms.filter((m) => m.atleta_id === yo).length >= 3) return 'tope';
        ms.push({ racha_id: r.id, atleta_id: yo, unido_en: new Date().toISOString(), silencio: false });
        persistirYa();
        return 'ok';
      }
      if (nombre === 'racha_salir') {
        const yo = miAtletaId(), ms = tabla('rachas_miembros'), i = ms.findIndex((m) => m.racha_id === args?.p_racha && m.atleta_id === yo);
        if (i < 0) return false;
        ms.splice(i, 1);
        if (!ms.some((m) => m.racha_id === args.p_racha)) { db.rachas = tabla('rachas').filter((r) => r.id !== args.p_racha); db.rachas_toques = tabla('rachas_toques').filter((t) => t.racha_id !== args.p_racha); }
        persistirYa();
        return true;
      }
      if (nombre === 'racha_silencio') {
        const m = tabla('rachas_miembros').find((x) => x.racha_id === args?.p_racha && x.atleta_id === miAtletaId());
        if (!m) return false;
        m.silencio = !!args.p_si; persistirYa();
        return true;
      }
      if (nombre === 'racha_toque') {
        const yo = miAtletaId(), ms = tabla('rachas_miembros');
        if (!yo || args?.p_para === yo || !ms.some((m) => m.racha_id === args?.p_racha && m.atleta_id === yo)) return 'no';
        const m = ms.find((x) => x.racha_id === args.p_racha && x.atleta_id === args.p_para);
        if (!m) return 'no';
        if (rachaSemana(m.atleta_id, lunes134) === 'si') return 'cumplida';
        const t = tabla('rachas_toques');
        if (t.some((x) => x.racha_id === args.p_racha && x.de_id === yo && x.para_id === args.p_para && x.lunes === lunes134)) return 'ya';
        t.push({ racha_id: args.p_racha, de_id: yo, para_id: args.p_para, lunes: lunes134, creado_en: new Date().toISOString() });
        persistirYa();
        return m.silencio ? 'silencio' : 'ok';
      }
      // (migración 100) el reto de la semana: cuántos de FBE Esencial tienen semana, han entrenado y la han completado
      if (nombre === 'esencial_equipo_semana') {
        const yo = tabla('atletas').find((x) => x.id === miAtletaId());
        if (!esCoach() && yo?.modalidad !== 'por_su_cuenta') return null;
        const lunesHoy = lunesDe(fechaMadrid());
        const filas = tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta' && a.estado === 'activo').map((a) => {
          const bs = tabla('bloques').filter((x) => x.atleta_id === a.id && !x.es_plantilla && ['activo', 'ajustado'].includes(x.estado)).map((x) => x.id);
          const ws = tabla('semanas').filter((w) => bs.includes(w.bloque_id) && w.fecha_inicio === lunesHoy && w.programacion === 'programada').map((w) => w.id);
          const ss = tabla('sesiones').filter((s) => ws.includes(s.semana_id));
          return { total: ss.length, hechas: ss.filter((s) => s.completada).length };
        }).filter((t) => t.total > 0);
        if (filas.length < 5) return null;
        return { lunes: lunesHoy, con: filas.length, completas: filas.filter((t) => t.hechas >= t.total).length, entrenando: filas.filter((t) => t.hechas > 0).length };
      }
      if (nombre === 'esencial_catalogo') {
        const yo = tabla('atletas').find((x) => x.id === miAtletaId());
        return esCoach() || yo?.modalidad === 'por_su_cuenta' ? catalogoEsencialDemo(tabla) : [];
      }
      if (nombre === 'esencial_elegir_rutina') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes elegir tu propia rutina');
        const r = elegirRutinaEsencialDemo(tabla, { nombre: args?.p_nombre ?? null, atletaId: id });
        // (antes de su lunes y sin nada apuntado, el plan se rehace con la elegida, como en la base)
        const que = r.rutina ? rehacerSinEmpezarDemo(tabla, { atletaId: id, nombre: r.rutina, hoy: fechaMadrid() }) : null;
        if (que === 'plan') {
          const plan = await this.rpc('esencial_asignar_plan', { p_atleta: id });
          return { ...r, rehecho: true, bloque: plan.bloque };
        }
        if (que === 'preparar') { persistirYa(); return { ...r, rehecho: true, preparar: true }; }
        persistirYa();
        return r;
      }
      // (098) FBE Esencial: cerrar la semana (pasar, repetir, pausa o reanudar), como en la base
      if (nombre === 'esencial_cerrar_semana') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes cerrar tu propia semana');
        const r = cerrarSemanaEsencialDemo(tabla, { decision: args?.p_decision, atletaId: id, hoy: fechaMadrid(), coach: esCoach() });
        persistirYa();
        return r;
      }
      if (nombre === 'esencial_alternativa') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes cambiar tu propio plan');
        const r = alternativaEsencialDemo(tabla, { ejercicio: args?.p_ejercicio, alternativa: args?.p_alternativa || null, excepto: args?.p_excepto || null, atletaId: id });
        persistirYa();
        return r;
      }
      // (096) FBE Esencial: tres días (o volver a dos) desde la semana siguiente (como en la base)
      if (nombre === 'esencial_cambiar_dias') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes cambiar tus propios días');
        const r = cambiarDiasEsencialDemo(tabla, { dias: args?.p_dias, atletaId: id });
        persistirYa();
        return r;
      }
      // (107) su lista de medicación (como en la base: quién puede, su consentimiento de salud y los límites de cada uno)
      if (nombre === 'guardar_medicacion') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes guardar tu propia medicación');
        if (!buscar('atletas', id)) throw new Error('Ese atleta no existe');
        if (!consentimientoDe(id)) throw new Error('Hace falta tu consentimiento de salud');
        const l = args?.p_lista;
        const noVale = () => new Error('Esa lista no vale');
        if (!Array.isArray(l) || l.length > 30) throw noVale();
        const limpia = [], pids = new Set();
        const nulo = (v) => v === undefined || v === null;
        for (const x of l) {
          if (!x || typeof x !== 'object' || Array.isArray(x)) throw noVale();
          const pid = x.pid, nombre2 = String(x.nombre ?? '').replace(/\s+/g, ' ').trim(), texto = String(x.texto ?? '').replace(/\s+/g, ' ').trim();
          if (typeof pid !== 'string' || !/^[a-z0-9_]{2,60}$/.test(pid) || pids.has(pid) || !nombre2 || nombre2.length > 80 || texto.length > 80) throw noVale();
          if (!(nulo(x.dosis) || typeof x.dosis === 'number') || !(nulo(x.tomas) || typeof x.tomas === 'number')) throw noVale();
          if ((!nulo(x.dosis) && (x.dosis <= 0 || x.dosis > 100000)) || (!nulo(x.tomas) && (x.tomas < 1 || x.tomas > 12 || !Number.isInteger(x.tomas)))) throw noVale();
          pids.add(pid);
          limpia.push({ pid, nombre: nombre2, dosis: nulo(x.dosis) ? null : x.dosis, tomas: nulo(x.tomas) ? null : x.tomas, texto: texto || null });
        }
        const version = String(args?.p_version ?? '').trim().slice(0, 20) || null;
        const t = tabla('medicacion_atleta');
        let fila = t.find((x) => x.atleta_id === id);
        if (fila) Object.assign(fila, { lista: limpia, version_base: version, confirmado_en: new Date().toISOString() });
        else { fila = { atleta_id: id, lista: limpia, version_base: version, confirmado_en: new Date().toISOString() }; t.push(fila); }
        persistirYa();
        return copia(fila);
      }
      // (110) no hace nada: dice que la base admite «¿Cómo llegas hoy?» de un toque
      if (nombre === 'preparacion_un_toque') return true;
      // (111) no hace nada: dice que la base guarda lo de la constancia (el plan B y el plan mínimo)
      if (nombre === 'constancia_111') return true;
      // (109) una molestia fuera del check-in (como en la base: quién puede, su consentimiento de salud, que valga y, si va
      // con una sesión, que sea suya); una por zona, día, momento y sesión: si ya estaba, se cambia su valor
      if (nombre === 'apuntar_dolor') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes apuntar tus propias molestias');
        if (!buscar('atletas', id)) throw new Error('Ese atleta no existe');
        if (!consentimientoDe(id)) throw new Error('Hace falta tu consentimiento de salud');
        const r = dolorDemo(args?.p);
        if (!r) throw new Error('Esa molestia no vale');
        if (r.sesion_id) {
          const s = buscar('sesiones', r.sesion_id), w = s && buscar('semanas', s.semana_id), bl = w && buscar('bloques', w.bloque_id);
          if (!bl || bl.atleta_id !== id) throw new Error('Esa sesión no es tuya');
        }
        const t = tabla('dolor_registros');
        const fecha = fechaMadrid();
        const ahora = new Date().toISOString();
        let fila = t.find((x) => x.atleta_id === id && x.zona === r.zona && x.fecha === fecha && x.momento === r.momento && (x.sesion_id ?? null) === r.sesion_id);
        if (fila) Object.assign(fila, { valor: r.valor, creado_en: ahora });
        else { fila = { id: uuid(), atleta_id: id, fecha, ...r, creado_en: ahora }; t.push(fila); }
        persistirYa();
        return copia(fila);
      }
      // (108) una de sus pruebas (como en la base: quién puede, su consentimiento de salud y los límites de cada prueba)
      if (nombre === 'guardar_prueba') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes guardar tus propias pruebas');
        if (!buscar('atletas', id)) throw new Error('Ese atleta no existe');
        if (!consentimientoDe(id)) throw new Error('Hace falta tu consentimiento de salud');
        const r = pruebaDemo(args?.p);
        if (!r) throw new Error('Esa prueba no vale');
        const t = tabla('pruebas_fisicas');
        const fecha = fechaMadrid();
        let fila = t.find((x) => x.atleta_id === id && x.prueba === r.prueba && x.fecha === fecha);
        const ahora = new Date().toISOString();
        if (fila) Object.assign(fila, { valor: r.valor, detalle: r.detalle, edad: r.edad, sexo: r.sexo, creado_en: ahora });
        else { fila = { id: uuid(), atleta_id: id, fecha, ...r, creado_en: ahora }; t.push(fila); }
        persistirYa();
        return copia(fila);
      }
      // (105) el motor de nutrición: el plan con el cuestionario de nutrición y la revisión de cada 4 semanas (como en la base)
      if (nombre === 'nutricion_plan_motor' || nombre === 'nutricion_revision') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes tocar tu propio plan');
        const f = nombre === 'nutricion_plan_motor' ? planMotorDemo : revisionNutricionDemo;
        const r = f(tabla, { p: args?.p || {}, atletaId: id, hoy: fechaMadrid(), uuid, ahoraISO: new Date().toISOString() });
        persistirYa();
        return r;
      }
      // (093) FBE Esencial con nutrición: su plan de partida y el ajuste de la semana (como en la base)
      if (nombre === 'esencial_plan_comida' || nombre === 'esencial_ajuste_comida') {
        const id = args?.p_atleta || miAtletaId();
        if (!id) throw new Error('No hay atleta');
        if (!esCoach() && id !== miAtletaId()) throw new Error('Solo puedes tocar tu propio plan');
        const f = nombre === 'esencial_plan_comida' ? planComidaEsencialDemo : ajusteComidaEsencialDemo;
        const r = f(tabla, { p: args?.p || {}, atletaId: id, hoy: fechaMadrid(), uuid, ahoraISO: new Date().toISOString() });
        persistirYa();
        return r;
      }
      if (nombre === 'esencial_pedir_visto_bueno') {
        const a = tabla('atletas').find((x) => x.id === miAtletaId());
        if (!a) throw new Error('No hay atleta');
        if (a.modalidad !== 'por_su_cuenta') throw new Error('Solo para quien va por su cuenta (FBE Esencial)');
        a.visto_bueno_pedido_en = new Date().toISOString();
        persistirYa();
        return a.visto_bueno_pedido_en;
      }
      if (nombre === 'carrera_resultado_poner') {
        const ev = tabla('carrera_eventos').find((x) => x.id === args?.p_evento);
        if (!ev) throw new Error('Esa carrera no existe');
        const hoy = hoyISO();
        if (!esCoach()) {
          if (!miAtletaId() || ev.atleta_id !== miAtletaId()) throw sinPermiso();
          if (ev.fecha > hoy) throw new Error('Esa carrera aún no ha llegado');
          if (ev.fecha < sumar(hoy, -60)) throw new Error('El resultado se apunta en los 60 días siguientes a la carrera');
        }
        const seg = args?.p_seg == null ? null : Number(args.p_seg);
        if (seg != null && (!Number.isInteger(seg) || seg < 60 || seg > 172800)) throw new Error('El tiempo, entre 1 minuto y 48 horas');
        const nota = String(args?.p_nota ?? '').trim();
        Object.assign(ev, { resultado_seg: seg, resultado_nota: seg == null || !nota ? null : nota.slice(0, 500) });
        persistirYa();
        return copia(ev);
      }
      if (nombre === 'nombre_coach') return uid && (esCoach() || miAtletaId()) ? String(tabla('perfiles').filter((p) => p.rol === 'coach').sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)))[0]?.nombre || '').trim().split(/\s+/)[0].slice(0, 30) || null : null;
      // (048) el resumen de cada conversación y la última serie de cada atleta: con lo que ve quien llama
      // (lo que deja ver la base, sin pasar por select: el coach sin el segundo paso no ve nada)
      const veo048 = (t) => (esCoach() && sesion?.aal !== 'aal2' && (miPerfil()?.exige_2fa || (usuario()?.mfa || []).some((x) => x.estado === 'verified')) ? [] : tabla(t).filter((x) => !VISIBLE[t] || VISIBLE[t](x)));
      // (049) cómo va la app en cada dispositivo: cada uno apunta lo suyo (una fila por dispositivo y día, que se
      // sustituye entera); el coach lo lee sin nombres (un código por dispositivo) y lo puede borrar
      // (050) la personalización: lo de cada atleta, por sus funciones (nadie toca la tabla); los mensajes del coach
      const personalJson = (x) => (x ? { apodo: x.apodo ?? null, porque: x.porque ?? null, favoritos: [...(x.favoritos || [])], musica_url: x.musica_url ?? null, cancion_url: x.cancion_url ?? null, genero: x.genero ?? null, tono: x.tono ?? null, meta_nombre: x.meta_nombre ?? null, meta_fecha: x.meta_fecha ?? null, meta_cifra: x.meta_cifra ?? null, meta_unidad: x.meta_unidad ?? null, manual_feedback: x.manual_feedback ?? null, manual_motiva: x.manual_motiva ? [...x.manual_motiva] : null, manual_evitar: x.manual_evitar ?? null, musica_listas: (x.musica_listas || []).map((l) => ({ ...l })), himno_ultima_url: x.himno_ultima_url ?? null, himno_vuelta_url: x.himno_vuelta_url ?? null, evitados: (x.evitados || []).map((e) => ({ ...e })), material: JSON.parse(JSON.stringify(x.material || {})), musica_aperturas: { ...(x.musica_aperturas || {}) }, cumple_mes: x.cumple_mes ?? null, cumple_dia: x.cumple_dia ?? null, actualizado_en: x.actualizado_en } : null);
      // (069) su agenda de vida y su manual
      // (revisión) lo que verá el otro: sin invisibles ni caracteres de dirección (y, si se pide, los espacios juntos)
      const limpioVisible = (t, juntar) => { let v = String(t ?? '').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ''); if (juntar) v = v.replace(/[\s\u0000-\u001f\u007f]+/g, ' '); v = v.trim(); return v && textoVisible(v) ? v : null; };
      const agendaDe = (p) => { if (esCoach()) { if (!p || !tabla('atletas').some((x) => x.id === p)) throw new Error('Ese atleta no existe'); return p; } const a = miAtletaId(); if (!a) throw new Error('Solo el atleta o su coach'); return a; };
      const agendaJson = (x) => ({ id: x.id, tipo: x.tipo, fecha: x.fecha, titulo: x.titulo ?? null, nota: x.nota ?? null, respuesta: x.respuesta ?? null, respuesta_nota: x.respuesta_nota ?? null, respondida_en: x.respondida_en ?? null, autor: x.autor, creado_en: x.creado_en });
      // (077) los suplementos: todo por funciones (como la base)
      // (079) la foto del plato
      if (nombre === 'platos_limpiar') { if (!sesion?.user) throw Object.assign(new Error('Sin sesión'), { code: '42501' }); for (const v of tabla('menu_fotos').filter((x) => Date.now() - Date.parse(x.creado_en) >= 30 * 864e5)) { const m = tabla('menu_comidas').find((x) => x.id === v.entrada_id); if (m) m.con_foto = false; tabla('menu_fotos').splice(tabla('menu_fotos').indexOf(v), 1); } persistirYa(); return null; }
      if (nombre === 'plato_foto_guardar' || nombre === 'plato_foto_quitar') {
        const BAJA = 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada';
        let e = tabla('menu_comidas').find((x) => x.id === args?.p_entrada);
        const purgar = () => {
          const viejas = tabla('menu_fotos').filter((x) => Date.now() - Date.parse(x.creado_en) >= 30 * 864e5);
          for (const v of viejas) { const m = tabla('menu_comidas').find((x) => x.id === v.entrada_id); if (m) m.con_foto = false; tabla('menu_fotos').splice(tabla('menu_fotos').indexOf(v), 1); }
        };
        if (nombre === 'plato_foto_quitar') {
          if (!e) return null;
          if (!esCoach()) {
            if (!miAtletaId() || e.atleta_id !== miAtletaId()) throw Object.assign(new Error('Eso no es tuyo'), { code: '42501' });
          }
          const i = tabla('menu_fotos').findIndex((x) => x.entrada_id === e.id);
          if (i >= 0) tabla('menu_fotos').splice(i, 1);
          e.con_foto = false;
          persistirYa();
          return null;
        }
        const yo = miAtletaId();
        if (!yo || (args?.p_entrada && (!e || e.atleta_id !== yo))) throw Object.assign(new Error('Eso no es tuyo'), { code: '42501' });
        if (deBaja()) throw Object.assign(new Error(BAJA), { code: '42501' });
        if (!consentimientoDe(yo)) throw Object.assign(new Error('Para guardar la foto del plato hace falta tu consentimiento de datos de salud'), { code: '42501' });
        const hoyM = fMadrid();
        const vale = (v, max) => typeof v === 'string' && v.length >= 200 && v.length <= max && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
        if (!vale(args?.p_foto, 400000) || !vale(args?.p_mini, 24000)) throw Object.assign(new Error('Esa foto no vale'), { code: '22023' });
        const fechaE = e ? e.fecha : args?.p_fecha;
        if (!e && (!args?.p_fecha || !args?.p_toma)) throw Object.assign(new Error('Falta el día o la comida'), { code: '22023' });
        if (fechaE < sumar(hoyM, -7) || fechaE > sumar(hoyM, 1)) throw Object.assign(new Error('La foto, de una comida de esta semana'), { code: '22023' });
        if (tabla('menu_fotos').filter((x) => x.atleta_id === yo && x.fecha === fechaE && x.entrada_id !== e?.id).length >= 12) throw Object.assign(new Error('Como mucho, 12 fotos por día'), { code: '22023' });
        if (tabla('menu_fotos').filter((x) => x.atleta_id === yo && x.entrada_id !== e?.id).length >= 150) throw Object.assign(new Error('Tienes demasiadas fotos guardadas: quita alguna antes'), { code: '22023' });
        if (!e) {
          const texto = String(args?.p_texto || '').trim().slice(0, 120) || 'Foto del plato';
          if (!TOMAS.includes(args.p_toma) || !textoCorto(texto, 120)) throw Object.assign(new Error('Esa comida no vale'), { code: '23514' });
          e = { id: uuid(), atleta_id: yo, fecha: args.p_fecha, toma: args.p_toma, receta_id: null, texto, raciones: 1, kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, hecho: true, orden: 0, fuera: false, con_foto: false, creado_en: ahora() };
          tabla('menu_comidas').push(e);
        }
        const ya = tabla('menu_fotos').find((x) => x.entrada_id === e.id);
        if (ya) Object.assign(ya, { foto: args.p_foto, mini: args.p_mini, fecha: e.fecha, creado_en: ahora() });
        else tabla('menu_fotos').push({ entrada_id: e.id, atleta_id: e.atleta_id, fecha: e.fecha, foto: args.p_foto, mini: args.p_mini, creado_en: ahora() });
        e.con_foto = true; e.hecho = true;
        purgar();
        persistirYa();
        return e.id;
      }
      // (080) «A su medida»: el coach pone y quita las imágenes propias de un atleta
      if (nombre === 'a_medida_imagen_poner' || nombre === 'a_medida_imagen_quitar') {
        if (!esCoach()) throw Object.assign(new Error(nombre.endsWith('poner') ? 'Solo el coach pone las imágenes de un atleta' : 'Solo el coach quita las imágenes de un atleta'), { code: '42501' });
        const l = tabla('atletas_imagenes'), i = l.findIndex((x) => x.atleta_id === args?.p_atleta && x.hueco === args?.p_hueco);
        if (nombre.endsWith('quitar')) { if (i >= 0) { l.splice(i, 1); persistirYa(); } return null; }
        if (!args?.p_atleta || !tabla('atletas').some((x) => x.id === args.p_atleta)) throw Object.assign(new Error('No encuentro a ese atleta'), { code: '22023' });
        if (!['perfil', 'antes', 'record'].includes(args?.p_hueco)) throw Object.assign(new Error('Ese hueco no vale'), { code: '22023' });
        const img = args?.p_imagen;
        if (typeof img !== 'string' || img.length < 200 || img.length > 600000 || !/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(img)) throw Object.assign(new Error('Esa imagen no vale'), { code: '22023' });
        if (i >= 0) Object.assign(l[i], { imagen: img, actualizada_en: ahora() });
        else l.push({ atleta_id: args.p_atleta, hueco: args.p_hueco, imagen: img, actualizada_en: ahora() });
        persistirYa();
        return null;
      }
      if (/^suplementos?_(de|guardar|quitar|aviso|tomar)$/.test(nombre)) {
        const BAJA = 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada';
        const supDe = (pa) => { if (esCoach()) { if (!pa || !tabla('atletas').some((x) => x.id === pa)) throw new Error('Ese atleta no existe'); return pa; } const a = miAtletaId(); if (!a) throw Object.assign(new Error('Solo el atleta o su coach'), { code: '42501' }); return a; };
        const supJson = (x) => ({ id: x.id, atleta_id: x.atleta_id, clave: x.clave ?? null, nombre: x.nombre, dosis: x.dosis ?? null, momento: x.momento, aviso_hora: x.aviso_hora ?? null, origen: x.origen, activo: x.activo, creado_en: x.creado_en });
        const MOM = ['manana', 'antes', 'despues', 'comida', 'noche', 'cuando'];
        if (nombre === 'suplementos_de') {
          const a = supDe(args?.p_atleta), desde = args?.p_desde || sumar(fMadrid(), -35);
          return { suplementos: tabla('suplementos').filter((x) => x.atleta_id === a && (x.activo || args?.p_todos === true)).sort((x, y) => String(x.creado_en).localeCompare(String(y.creado_en)) || String(x.id).localeCompare(String(y.id))).map(supJson),
            tomas: tabla('suplementos_tomas').filter((t) => t.atleta_id === a && t.fecha >= desde).sort((x, y) => x.fecha.localeCompare(y.fecha) || String(x.suplemento_id).localeCompare(String(y.suplemento_id))).map((t) => ({ suplemento_id: t.suplemento_id, fecha: t.fecha })) };
        }
        if (nombre === 'suplemento_guardar') {
          const a = supDe(args?.p_atleta), d = args?.p_datos, coach = esCoach();
          if (!coach && deBaja()) throw new Error(BAJA);
          if (!d || typeof d !== 'object' || Array.isArray(d) || ['id', 'clave', 'nombre', 'dosis', 'momento'].some((k) => d[k] != null && typeof d[k] !== 'string')) throw new Error('Esos datos no valen');
          const nom = limpioVisible(d.nombre, true), dosis = limpioVisible(d.dosis, true), clave = d.clave || null, momento = d.momento || 'cuando';
          if (!nom) throw new Error('Ponle un nombre');
          if (nom.length > 40) throw new Error('El nombre, como mucho 40 caracteres');
          if (dosis && dosis.length > 40) throw new Error('La dosis, como mucho 40 caracteres');
          if (clave && !/^[a-z0-9-]{1,30}$/.test(clave)) throw new Error('Ese suplemento no está en la lista');
          if (!MOM.includes(momento)) throw new Error('Ese momento no vale');
          if (d.id) {
            const x = tabla('suplementos').find((r) => r.id === d.id && r.atleta_id === a);
            if (!x || !x.activo) throw new Error('Ese suplemento no existe');
            if (tabla('suplementos').some((r) => r.atleta_id === a && r.activo && r.id !== x.id && r.nombre.toLowerCase() === nom.toLowerCase())) throw new Error('Ese ya está en la lista');
            if (!coach && x.origen !== 'atleta') throw Object.assign(new Error('Este te lo ha pautado tu coach: pídele a él que lo cambie'), { code: '42501' });
            Object.assign(x, { clave, nombre: nom, dosis, momento });
            persistirYa();
            return supJson(x);
          }
          const activos = tabla('suplementos').filter((x) => x.atleta_id === a && x.activo);
          if (activos.length >= 8) throw new Error('Como mucho, 8 suplementos a la vez: quita alguno antes');
          if (activos.some((x) => x.nombre.toLowerCase() === nom.toLowerCase())) throw new Error('Ese ya está en la lista');
          if (tabla('suplementos').filter((x) => x.atleta_id === a).length >= 100) throw new Error('Has añadido y quitado demasiados: escribe a tu coach');
          const fila = { id: uuid(), atleta_id: a, clave, nombre: nom, dosis, momento, aviso_hora: null, origen: coach ? 'coach' : 'atleta', activo: true, creado_en: ahora() };
          tabla('suplementos').push(fila);
          persistirYa();
          return supJson(fila);
        }
        const x = tabla('suplementos').find((r) => r.id === args?.p_id);
        if (nombre === 'suplemento_quitar') {
          if (!x) return null;
          if (!esCoach()) {
            if (x.atleta_id !== miAtletaId()) throw Object.assign(new Error('Eso no es tuyo'), { code: '42501' });
            if (deBaja()) throw new Error(BAJA);
            if (x.origen !== 'atleta') throw Object.assign(new Error('Este te lo ha pautado tu coach: pídele a él que lo quite'), { code: '42501' });
          }
          Object.assign(x, { activo: false, aviso_hora: null });
          persistirYa();
          return null;
        }
        if (!x || x.atleta_id !== miAtletaId() || !x.activo) throw Object.assign(new Error('Eso no es tuyo'), { code: '42501' });
        if (deBaja()) throw new Error(BAJA);
        if (nombre === 'suplemento_aviso') {
          const h = args?.p_hora ?? null;
          if (h != null && (typeof h !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(h))) throw new Error('Esa hora no vale');
          if (h != null && (h < '05:00' || h > '23:30')) throw new Error('La hora del aviso, entre las 5:00 y las 23:30');
          x.aviso_hora = h;
          persistirYa();
          return supJson(x);
        }
        const hoyS = fMadrid(), f = args?.p_fecha || hoyS;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || f < sumar(hoyS, -1) || f > sumar(hoyS, 1)) throw new Error('Solo se marca lo de hoy o lo de ayer');
        const l = tabla('suplementos_tomas'), i = l.findIndex((t) => t.suplemento_id === x.id && t.fecha === f);
        if (args?.p_hecho === false) { if (i >= 0) l.splice(i, 1); } else if (i < 0) l.push({ suplemento_id: x.id, atleta_id: x.atleta_id, fecha: f, creado_en: ahora() });
        persistirYa();
        return null;
      }
      // (129) los recordatorios de nutricion que enciende cada atleta: la base los tiene, y el de pesarse solo se ofrece a quien
      // contesto que no tiene antecedente de TCA (y sin el SCOFF positivo), como en la migracion
      if (nombre === 'nutricion_avisos_129') return true;
      if (nombre === 'nutricion_aviso_peso') {
        const quien = args?.p_atleta || miAtletaId();
        if (!quien || !(esCoach() || quien === miAtletaId())) return false;
        const c = tabla('cuestionarios').find((x) => x.atleta_id === quien);
        return !!c && c.tca === false && Object.values(c.nutricion_salud?.scoff || {}).filter((v) => v === true).length < 2;
      }
      // (115, 116, 117 y 128) los protocolos FBE: como esas migraciones (lo activa y lo marca cada atleta; su coach lo ve)
      if (nombre === 'protocolos_115' || nombre === 'protocolos_116' || nombre === 'protocolos_117' || nombre === 'protocolos_128') return true;
      // (131) la app de Android: la demo la tiene
      if (nombre === 'android_135') return true;
      // (153) los mensajes desde el aviso del iPhone: en la demo, la base ya los tiene (la política que toca es la de la 153)
      if (nombre === 'mensajes_153') return true;
      // (154) las pegatinas del chat: la demo las tiene
      if (nombre === 'pegatinas_154') return true;
      // (136) la carrera de FBE Esencial y la petición de un plan en FBE Equipo, como esa migración
      if (nombre === 'carrera_136') return true;
      if (/^carrera_(pedir_plan|peticion_anular|peticion_resolver|esencial_empezar|esencial_dejar|esencial_apuntar)$/.test(nombre)) {
        const r = carrera136Demo(nombre, args);
        persistirYa();
        return r;
      }
      if (/^protocolos?_(de|activar|quitar|hecho|pausar|dias|nota|equipo|cardio)$/.test(nombre)) {
        const BAJA = 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada';
        const hoyP = fMadrid();
        const pJson = (x) => ({ protocolo: x.protocolo, nombre: x.nombre, aviso_hora: x.aviso_hora ?? null, tras_amanecer: !!x.tras_amanecer, antes_atardecer: !!x.antes_atardecer, activo: x.activo, desde: x.desde, creado_en: x.creado_en,
          pausa_desde: x.pausa_desde ?? null, pausa_hasta: x.pausa_hasta ?? null, aviso_dias: x.aviso_dias ?? null });
        const hJson = (h, conNota = true) => ({ protocolo: h.protocolo, fecha: h.fecha, ...(conNota && h.nota ? { nota: h.nota } : {}), ...(conNota && h.tipo ? { tipo: h.tipo, minutos: h.minutos } : {}) });
        // (117) el equipo, para el coach: los que no están de baja y tienen alguno activado (sin las notas)
        if (nombre === 'protocolos_equipo') {
          if (!esCoach()) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
          const desdeE = sumar(hoyP, -35);
          return tabla('atletas').filter((at) => at.estado !== 'baja' && tabla('protocolos_atleta').some((x) => x.atleta_id === at.id && x.activo))
            .sort((x, y) => String(x.nombre).localeCompare(String(y.nombre)))
            .map((at) => ({ atleta_id: at.id, nombre: at.nombre,
              protocolos: tabla('protocolos_atleta').filter((x) => x.atleta_id === at.id && x.activo).sort((x, y) => String(x.creado_en).localeCompare(String(y.creado_en)) || x.protocolo.localeCompare(y.protocolo)).map(pJson),
              hechos: tabla('protocolos_hechos').filter((h) => h.atleta_id === at.id && h.fecha >= desdeE).sort((x, y) => x.fecha.localeCompare(y.fecha) || x.protocolo.localeCompare(y.protocolo)).map((h) => hJson(h, false)) }));
        }
        if (nombre === 'protocolos_de') {
          let a;
          if (esCoach()) { a = args?.p_atleta; if (!a || !tabla('atletas').some((x) => x.id === a)) throw Object.assign(new Error('Ese atleta no existe'), { code: '22023' }); }
          else { a = miAtletaId(); if (!a) throw Object.assign(new Error('Solo el atleta o su coach'), { code: '42501' }); }
          const desde = args?.p_desde || sumar(hoyP, -35);
          return { protocolos: tabla('protocolos_atleta').filter((x) => x.atleta_id === a && (x.activo || args?.p_todos === true)).sort((x, y) => String(x.creado_en).localeCompare(String(y.creado_en)) || x.protocolo.localeCompare(y.protocolo)).map(pJson),
            hechos: tabla('protocolos_hechos').filter((h) => h.atleta_id === a && h.fecha >= desde).sort((x, y) => x.fecha.localeCompare(y.fecha) || x.protocolo.localeCompare(y.protocolo)).map((h) => hJson(h)) };
        }
        const a = miAtletaId();
        if (!a) throw Object.assign(new Error('Los protocolos los activa y los marca cada atleta'), { code: '42501' });
        if (deBaja()) throw new Error(BAJA);
        const l = tabla('protocolos_atleta'), id = args?.p_protocolo;
        if (nombre === 'protocolo_activar') {
          const nom = limpioVisible(args?.p_nombre, true), h = args?.p_hora ?? null;
          if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,40}$/.test(id) || !nom || nom.length > 60) throw Object.assign(new Error('Ese protocolo no existe'), { code: '22023' });
          if (h != null && (typeof h !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(h))) throw Object.assign(new Error('Esa hora no vale'), { code: '22023' });
          if (h != null && (h < '05:00' || h > '23:30')) throw Object.assign(new Error('La hora del recordatorio, entre las 5:00 y las 23:30'), { code: '22023' });
          // (116) el recordatorio que espera al amanecer o el que no pasa de antes de la puesta de sol, uno u otro
          if (args?.p_amanecer === true && args?.p_atardecer === true) throw Object.assign(new Error('Esa hora no vale'), { code: '22023' });
          const x = l.find((r) => r.atleta_id === a && r.protocolo === id);
          if (!x?.activo && l.filter((r) => r.atleta_id === a && r.activo).length >= 3) throw Object.assign(new Error('Como mucho, 3 protocolos a la vez: quita alguno antes'), { code: '22023' });
          if (x) Object.assign(x, { nombre: nom, aviso_hora: h, tras_amanecer: args?.p_amanecer === true, antes_atardecer: args?.p_atardecer === true, desde: x.activo ? x.desde : hoyP, activo: true });
          else l.push({ atleta_id: a, protocolo: id, nombre: nom, aviso_hora: h, tras_amanecer: args?.p_amanecer === true, antes_atardecer: args?.p_atardecer === true, activo: true, desde: hoyP, creado_en: ahora() });
          persistirYa();
          return pJson(l.find((r) => r.atleta_id === a && r.protocolo === id));
        }
        const x = l.find((r) => r.atleta_id === a && r.protocolo === id);
        if (nombre === 'protocolo_quitar') { if (x) { Object.assign(x, { activo: false, aviso_hora: null, pausa_desde: null, pausa_hasta: null, aviso_dias: null }); persistirYa(); } return null; }
        // (117) la nota de un día marcado (de la última semana)
        if (nombre === 'protocolo_nota') {
          const fn = args?.p_fecha, nota = limpioVisible(args?.p_nota, true) || null;
          if (!fn || fn > hoyP || fn < sumar(hoyP, -6)) throw Object.assign(new Error('Solo se anota lo de esta última semana'), { code: '22023' });
          if (nota && nota.length > 280) throw Object.assign(new Error('La nota, como mucho 280 letras'), { code: '22023' });
          const h = tabla('protocolos_hechos').find((r) => r.atleta_id === a && r.protocolo === id && r.fecha === fn);
          if (!h) throw Object.assign(new Error('Márcalo primero; luego le pones la nota'), { code: '22023' });
          h.nota = nota; persistirYa(); return null;
        }
        // (128) el tipo y los minutos del cardio de un día: lo marca (si no lo estaba) o se los quita
        if (nombre === 'protocolo_cardio') {
          if (id !== 'cardio') throw Object.assign(new Error('El tipo y los minutos son solo del cardio'), { code: '22023' });
          if (!x?.activo) throw Object.assign(new Error('Ese protocolo no lo tienes activado'), { code: '22023' });
          const fc = args?.p_fecha || hoyP, tipo = args?.p_tipo || null, min = args?.p_minutos ?? null;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fc) || fc > hoyP || fc < sumar(hoyP, -6)) throw Object.assign(new Error('Solo se marca lo de esta última semana'), { code: '22023' });
          if ((tipo == null) !== (min == null)) throw Object.assign(new Error('Elige el tipo y los minutos'), { code: '22023' });
          if (tipo != null && !['suave', 'media', 'intensa'].includes(tipo)) throw Object.assign(new Error('Ese tipo no vale: suave, media o intensa'), { code: '22023' });
          if (min != null && !(Number.isInteger(min) && min >= 1 && min <= 300)) throw Object.assign(new Error('Los minutos, de 1 a 300'), { code: '22023' });
          const hs = tabla('protocolos_hechos');
          let h = hs.find((r) => r.atleta_id === a && r.protocolo === id && r.fecha === fc);
          if (!h) { h = { atleta_id: a, protocolo: id, fecha: fc, creado_en: ahora() }; hs.push(h); }
          if (tipo) Object.assign(h, { tipo, minutos: min }); else { delete h.tipo; delete h.minutos; }
          persistirYa(); return hJson(h);
        }
        if (!x?.activo) throw Object.assign(new Error('Ese protocolo no lo tienes activado'), { code: '22023' });
        // (117) pausarlo hasta un día (como mucho 60) o reanudarlo; y qué días le llega el recordatorio
        if (nombre === 'protocolo_pausar') {
          const hasta = args?.p_hasta ?? null;
          if (hasta == null) {
            if (x.pausa_desde && x.pausa_desde >= hoyP) Object.assign(x, { pausa_desde: null, pausa_hasta: null });
            else if (x.pausa_desde && x.pausa_desde < hoyP && x.pausa_hasta >= hoyP) x.pausa_hasta = sumar(hoyP, -1);
          } else {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(hasta) || hasta < hoyP || hasta > sumar(hoyP, 60)) throw Object.assign(new Error('Como mucho, una pausa de 60 días'), { code: '22023' });
            const enPausa = x.pausa_desde && hoyP >= x.pausa_desde && hoyP <= x.pausa_hasta;
            Object.assign(x, { pausa_desde: enPausa ? x.pausa_desde : hoyP, pausa_hasta: hasta });
          }
          persistirYa(); return pJson(x);
        }
        if (nombre === 'protocolo_dias') {
          let d = args?.p_dias == null ? null : [...new Set(args.p_dias.map(Number))].sort((m, n) => m - n);
          if (d && (!d.length || d.some((n) => !Number.isInteger(n) || n < 1 || n > 7))) throw Object.assign(new Error('Elige al menos un día'), { code: '22023' });
          if (d && d.length === 7) d = null;
          x.aviso_dias = d; persistirYa(); return pJson(x);
        }
        const f = args?.p_fecha || hoyP;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || f > hoyP || f < sumar(hoyP, -6)) throw Object.assign(new Error('Solo se marca lo de esta última semana'), { code: '22023' });
        const hs = tabla('protocolos_hechos'), i = hs.findIndex((r) => r.atleta_id === a && r.protocolo === id && r.fecha === f);
        if (args?.p_hecho === false) { if (i >= 0) hs.splice(i, 1); } else if (i < 0) hs.push({ atleta_id: a, protocolo: id, fecha: f, creado_en: ahora() });
        persistirYa();
        return null;
      }
      // (076) los objetivos que propone el atleta: todo por funciones (como la base)
      if (/^objetivos?_propuestas?_|^objetivos_proponer$/.test(nombre)) {
        const saludDe = (a) => { const at = tabla('atletas').find((x) => x.id === a); return tabla('consentimientos').some((x) => at && x.perfil_id === at.perfil_id && x.tipo === 'datos_salud' && !x.revocado_en); };
        const propJson = (x) => ({ id: x.id, atleta_id: x.atleta_id, tipo: x.tipo, ejercicio_id: x.ejercicio_id ?? null, ejercicio: tabla('ejercicios').find((e) => e.id === x.ejercicio_id)?.nombre ?? null,
          kg: x.kg ?? null, reps: x.reps ?? null, peso_kg: x.peso_kg ?? null, distancia_km: x.distancia_km ?? null, tiempo_seg: x.tiempo_seg ?? null, titulo: x.titulo ?? null, motivo: x.motivo ?? null,
          fecha: x.fecha ?? null, estado: x.estado, nota_coach: x.nota_coach ?? null, objetivo_id: x.objetivo_id ?? null, creado_en: x.creado_en, resuelto_en: x.resuelto_en ?? null });
        const propuestasDe = (a, todo) => ({ contestado_en: tabla('objetivos_rondas').find((r) => r.atleta_id === a)?.contestado_en ?? null,
          propuestas: tabla('objetivos_propuestos').filter((x) => x.atleta_id === a && (todo || x.estado === 'pendiente' || (x.resuelto_en && Date.now() - new Date(x.resuelto_en).getTime() < 30 * 86400000)))
            .sort((x, y) => String(x.creado_en).localeCompare(String(y.creado_en)) || String(x.id).localeCompare(String(y.id))).map(propJson) });
        const BAJA = 'Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada';
        if (nombre === 'objetivos_propuestas_mias') {
          const a = miAtletaId();
          if (!a) throw Object.assign(new Error('Solo el atleta ve sus propuestas'), { code: '42501' });
          return propuestasDe(a, args?.p_todo === true);
        }
        if (nombre === 'objetivos_proponer') {
          const a = miAtletaId(), l = args?.p_propuestas, hoyO = fMadrid();
          if (!a || esCoach()) throw Object.assign(new Error('Solo el atleta propone sus objetivos'), { code: '42501' });
          if (deBaja()) throw new Error(BAJA);
          if (!Array.isArray(l) || l.length > 5) throw new Error('Como mucho, 5 objetivos a la vez');
          if (tabla('objetivos_propuestos').filter((x) => x.atleta_id === a && x.estado === 'pendiente').length + l.length > 5) throw new Error('Ya tienes 5 objetivos esperando a tu coach: retira alguno o espera a que conteste');
          const filas = [];
          for (const x of l) {
            if (!x || typeof x !== 'object' || Array.isArray(x) || ['tipo', 'ejercicio_id', 'titulo', 'motivo', 'fecha'].some((k) => x[k] != null && typeof x[k] !== 'string')
              || ['kg', 'reps', 'peso_kg', 'distancia_km', 'tiempo_seg'].some((k) => x[k] != null && typeof x[k] !== 'number')) throw new Error('Esos datos no valen');
            if (!['fuerza', 'peso', 'carrera', 'libre'].includes(x.tipo)) throw new Error('Tipo de objetivo no válido');
            let titulo = limpioVisible(x.titulo, true); const motivo = limpioVisible(x.motivo, true);
            if (titulo && titulo.length > 80) throw new Error('El objetivo, como mucho 80 caracteres');
            if (motivo && motivo.length > 200) throw new Error('El porqué, como mucho 200 caracteres');
            const f = x.fecha ?? null;
            if (f != null && (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(new Date(`${f}T12:00:00Z`).getTime()))) throw new Error('Fecha no válida');
            if (f != null && (f < hoyO || f > sumar(hoyO, 730))) throw new Error('La fecha tiene que estar entre hoy y dentro de dos años');
            const fila = { id: uuid(), atleta_id: a, tipo: x.tipo, ejercicio_id: null, kg: null, reps: null, peso_kg: null, distancia_km: null, tiempo_seg: null, titulo: null, motivo, fecha: f, estado: 'pendiente', nota_coach: null, objetivo_id: null, creado_en: new Date(Date.now() + filas.length).toISOString(), resuelto_en: null };
            const r2 = (v) => Math.round(v * 100) / 100;
            if (x.tipo === 'fuerza') {
              if (!x.ejercicio_id || !tabla('ejercicios').some((e) => e.id === x.ejercicio_id)) throw new Error('Elige el ejercicio');
              if (x.kg == null || x.kg < 0.5 || x.kg > 1000) throw new Error('Los kilos, entre 0,5 y 1000');
              if (x.reps == null || !Number.isInteger(x.reps) || x.reps < 1 || x.reps > 12) throw new Error('Las repeticiones, de 1 a 12');
              Object.assign(fila, { ejercicio_id: x.ejercicio_id, kg: r2(x.kg), reps: x.reps });
            } else if (x.tipo === 'peso') {
              if (!saludDe(a)) throw Object.assign(new Error('Para proponer un peso hace falta tu consentimiento de datos de salud (Perfil)'), { code: '42501' });
              if (x.peso_kg == null || x.peso_kg < 30 || x.peso_kg > 300) throw new Error('El peso, entre 30 y 300 kg');
              fila.peso_kg = r2(x.peso_kg);
            } else if (x.tipo === 'carrera') {
              if (x.distancia_km == null || x.distancia_km < 0.1 || x.distancia_km > 500) throw new Error('La distancia, entre 0,1 y 500 km');
              if (x.tiempo_seg == null || !Number.isInteger(x.tiempo_seg) || x.tiempo_seg < 30 || x.tiempo_seg > 360000) throw new Error('El tiempo no vale');
              Object.assign(fila, { distancia_km: r2(x.distancia_km), tiempo_seg: x.tiempo_seg });
            } else {
              if (!titulo) throw new Error('Escribe tu objetivo');
              fila.titulo = titulo;
            }
            filas.push(fila);
          }
          tabla('objetivos_propuestos').push(...filas);
          const ronda = tabla('objetivos_rondas').find((r) => r.atleta_id === a);
          if (ronda) ronda.contestado_en = ahora(); else tabla('objetivos_rondas').push({ atleta_id: a, contestado_en: ahora() });
          persistirYa();
          return propuestasDe(a, false);
        }
        if (nombre === 'objetivo_propuesta_retirar') {
          const x = tabla('objetivos_propuestos').find((r) => r.id === args?.p_id);
          if (!x) return null;
          if (x.atleta_id !== miAtletaId()) throw Object.assign(new Error('Eso no es tuyo'), { code: '42501' });
          if (deBaja()) throw new Error(BAJA);
          if (x.estado !== 'pendiente') throw new Error('Tu coach ya la ha contestado');
          db.objetivos_propuestos = tabla('objetivos_propuestos').filter((r) => r.id !== x.id);
          persistirYa();
          return null;
        }
        if (nombre === 'objetivos_propuestas_pendientes') {
          if (!esCoach()) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
          return tabla('objetivos_propuestos').filter((x) => x.estado === 'pendiente' && (!args?.p_atleta || x.atleta_id === args.p_atleta))
            .sort((x, y) => String(x.creado_en).localeCompare(String(y.creado_en)) || String(x.id).localeCompare(String(y.id))).map(propJson);
        }
        if (nombre === 'objetivo_propuesta_resolver') {
          if (!esCoach()) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
          if (typeof args?.p_aceptar !== 'boolean') throw new Error('Di si la aceptas o no');
          const nota = limpioVisible(args?.p_nota, true);
          if (nota && nota.length > 200) throw new Error('La nota, como mucho 200 caracteres');
          const x = tabla('objetivos_propuestos').find((r) => r.id === args?.p_id);
          if (!x) throw new Error('Esa propuesta no existe');
          if (x.estado !== 'pendiente') throw new Error('Esa propuesta ya estaba contestada');
          if (args.p_aceptar && !tabla('objetivos').some((o) => o.id === args?.p_objetivo && o.atleta_id === x.atleta_id)) throw new Error('Falta el objetivo de ese atleta');
          if (args.p_aceptar && x.tipo === 'peso' && !saludDe(x.atleta_id)) throw Object.assign(new Error('Ha retirado su consentimiento de datos de salud: un objetivo de peso no se puede aceptar'), { code: '42501' });
          Object.assign(x, { estado: args.p_aceptar ? 'aceptada' : 'descartada', objetivo_id: args.p_aceptar ? args.p_objetivo : null, nota_coach: nota, resuelto_en: ahora() });
          persistirYa();
          return propJson(x);
        }
      }
      if (nombre === 'agenda_lista') {
        const a = agendaDe(args?.p_atleta), hoyA = fMadrid();
        const desde = args?.p_desde || sumar(hoyA, -60), hasta = args?.p_hasta || sumar(hoyA, 365);
        return tabla('agenda_vida').filter((x) => x.atleta_id === a && x.fecha >= desde && x.fecha <= hasta).sort((x, y) => x.fecha.localeCompare(y.fecha) || String(x.creado_en).localeCompare(String(y.creado_en))).map(agendaJson);
      }
      if (nombre === 'agenda_guardar') {
        const a = agendaDe(args?.p_atleta), d = args?.p_datos || {}, hoyA = fMadrid();
        // (069, revisión) cada clave, texto (o nada)
        if (typeof d !== 'object' || Array.isArray(d) || ['tipo', 'fecha', 'titulo', 'nota'].some((k) => d[k] != null && typeof d[k] !== 'string')) throw new Error('Esos datos no valen');
        if (!esCoach() && deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (!['evento', 'dificil', 'guardia', 'hito', 'reto'].includes(d.tipo)) throw new Error('Tipo no válido');
        if (d.tipo === 'reto' && !esCoach()) throw new Error('El reto lo pone el coach');
        let f = String(d.fecha || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || f < sumar(hoyA, -366) || f > sumar(hoyA, 730)) throw new Error('La fecha tiene que estar entre hace un año y dentro de dos');
        if (d.tipo === 'dificil') f = sumar(f, -(((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7)));   // (revisión) por su lunes
        const titulo = limpioVisible(d.titulo, true), nota = limpioVisible(d.nota, false);
        if (!titulo && !['dificil', 'guardia'].includes(d.tipo)) throw new Error('Ponle un nombre');
        if (titulo && titulo.length > 80) throw new Error('El nombre, como mucho 80 caracteres');
        if (nota && nota.length > 300) throw new Error('La nota, como mucho 300 caracteres');
        const ya = ['dificil', 'guardia'].includes(d.tipo) && tabla('agenda_vida').find((x) => x.atleta_id === a && x.tipo === d.tipo && x.fecha === f);
        if (ya) return agendaJson(ya);
        const fila = { id: uuid(), atleta_id: a, tipo: d.tipo, fecha: f, titulo, nota, respuesta: null, respuesta_nota: null, respondida_en: null, autor: esCoach() ? 'coach' : 'atleta', creado_en: ahora() };
        tabla('agenda_vida').push(fila);
        persistirYa();
        return agendaJson(fila);
      }
      if (nombre === 'agenda_borrar') {
        const x = tabla('agenda_vida').find((r) => r.id === args?.p_id);
        if (!x) return null;
        if (!esCoach() && (x.atleta_id !== miAtletaId() || x.autor !== 'atleta')) throw new Error('Solo puedes borrar lo que apuntaste tú');
        if (!esCoach() && deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        db.agenda_vida = tabla('agenda_vida').filter((r) => r.id !== x.id);
        persistirYa();
        return null;
      }
      if (nombre === 'agenda_responder') {
        const x = tabla('agenda_vida').find((r) => r.id === args?.p_id);
        if (!x || x.atleta_id !== miAtletaId()) throw new Error('Eso no es tuyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (x.tipo !== 'evento') throw new Error('Eso no se contesta');
        if (!['bien', 'regular', 'mal'].includes(args?.p_respuesta)) throw new Error('Respuesta no válida');
        const n = limpioVisible(args?.p_nota, false);
        if (n && n.length > 300) throw new Error('Como mucho 300 caracteres');
        Object.assign(x, { respuesta: args.p_respuesta, respuesta_nota: n, respondida_en: ahora() });
        persistirYa();
        return agendaJson(x);
      }
      if (nombre === 'personal_manual_guardar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta guarda lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Faltan los datos');
        // (069, revisión) cada clave con su tipo; la que no viene se queda como estaba
        if (['manual_feedback', 'manual_evitar'].some((k) => d[k] != null && typeof d[k] !== 'string') || (d.manual_motiva != null && (!Array.isArray(d.manual_motiva) || d.manual_motiva.some((m) => typeof m !== 'string')))) throw new Error('Esos datos no valen');
        const antes = tabla('personal_atleta').find((x) => x.atleta_id === a) || {};
        const fb = 'manual_feedback' in d ? d.manual_feedback || null : antes.manual_feedback ?? null;
        const mot = 'manual_motiva' in d ? (Array.isArray(d.manual_motiva) ? [...new Set(d.manual_motiva)] : null) : antes.manual_motiva ?? null;
        const ev = 'manual_evitar' in d ? limpioVisible(d.manual_evitar, true) : antes.manual_evitar ?? null;
        if (fb && !['directo', 'suave'].includes(fb)) throw new Error('Feedback no válido');
        if (mot && mot.some((m) => !['datos', 'retos', 'reconocimiento', 'compania', 'progreso'].includes(m))) throw new Error('Eso no está en la lista');
        if (ev && ev.length > 200) throw new Error('Como mucho 200 caracteres');
        let fila = tabla('personal_atleta').find((x) => x.atleta_id === a);
        if (!fila) { fila = { atleta_id: a, apodo: null, porque: null, favoritos: [], musica_url: null, cancion_url: null, cumple_mes: null, cumple_dia: null, musica_aperturas: {} }; tabla('personal_atleta').push(fila); }
        Object.assign(fila, { manual_feedback: fb, manual_motiva: mot && mot.length ? mot : null, manual_evitar: ev, actualizado_en: ahora() });
        persistirYa();
        return personalJson(fila);
      }
      if (nombre === 'personal_mio') {
        const a = miAtletaId();
        return a ? personalJson(tabla('personal_atleta').find((x) => x.atleta_id === a)) : null;
      }
      if (nombre === 'personal_guardar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta guarda lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Faltan los datos');
        if (Array.isArray(d.favoritos) && d.favoritos.length > LIMITES_PERSONAL.favoritos) throw new Error('Como mucho 3 ejercicios');
        if (String(d.apodo ?? '').trim().length > LIMITES_PERSONAL.apodo || String(d.porque ?? '').trim().length > LIMITES_PERSONAL.porque) throw new Error('new row for relation "personal_atleta" violates check constraint "personal_atleta_valido"');
        const limpio = limpiarPersonal(d);
        const antes = tabla('personal_atleta').find((x) => x.atleta_id === a);
        db.personal_atleta = tabla('personal_atleta').filter((x) => x.atleta_id !== a);
        const fila = { atleta_id: a, ...limpio, musica_aperturas: { ...(antes?.musica_aperturas || {}) }, actualizado_en: ahora(),
          // (066) cómo le hablamos y su meta se quedan
          genero: antes?.genero ?? null, tono: antes?.tono ?? null, meta_nombre: antes?.meta_nombre ?? null, meta_fecha: antes?.meta_fecha ?? null, meta_cifra: antes?.meta_cifra ?? null, meta_unidad: antes?.meta_unidad ?? null,
          // (069 y 072) su manual y su música 3 también se quedan
          manual_feedback: antes?.manual_feedback ?? null, manual_motiva: antes?.manual_motiva ?? null, manual_evitar: antes?.manual_evitar ?? null,
          musica_listas: antes?.musica_listas || [], himno_ultima_url: antes?.himno_ultima_url ?? null, himno_vuelta_url: antes?.himno_vuelta_url ?? null };
        tabla('personal_atleta').push(fila);
        persistirYa();
        return personalJson(fila);
      }
      // (066) cómo le hablamos y su meta: solo esas claves (como la base)
      if (nombre === 'personal_ajustes_guardar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta guarda lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Faltan los datos');
        let fila = tabla('personal_atleta').find((x) => x.atleta_id === a);
        if (!fila) { fila = { atleta_id: a, apodo: null, porque: null, favoritos: [], musica_url: null, cancion_url: null, cumple_mes: null, cumple_dia: null, musica_aperturas: {}, actualizado_en: ahora() }; tabla('personal_atleta').push(fila); }
        const nuevo = { genero: 'genero' in d ? d.genero || null : fila.genero ?? null, tono: 'tono' in d ? d.tono || null : fila.tono ?? null };
        if (nuevo.genero && !['f', 'm', 'n'].includes(nuevo.genero)) throw new Error('Ese trato no existe');
        if (nuevo.tono && !['cercano', 'directo', 'tope'].includes(nuevo.tono)) throw new Error('Ese tono no existe');
        if ('meta_nombre' in d) {
          // (como la base tras su revisión: texto, sin controles ni invisibles; fecha de verdad; cifra con dos decimales)
          for (const k of ['genero', 'tono', 'meta_nombre', 'meta_fecha', 'meta_unidad']) if (k in d && d[k] != null && typeof d[k] !== 'string') throw new Error('Esos datos no valen');
          const n = String(d.meta_nombre || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim();
          const hoy = fMadrid();
          let f = n ? d.meta_fecha || null : null, c = n && d.meta_cifra != null && d.meta_cifra !== '' ? Math.round(Number(d.meta_cifra) * 100) / 100 : null, u = c != null ? d.meta_unidad || null : null;
          if (f && (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(Date.parse(`${f}T12:00:00Z`)) || new Date(`${f}T12:00:00Z`).toISOString().slice(0, 10) !== f)) throw new Error('Fecha o cifra de la meta no válidas');
          if (n.length > 60) throw new Error('Tu meta: como mucho 60 caracteres');
          if (f && (f < hoy || f > sumar(hoy, 730))) throw new Error('La fecha de tu meta tiene que estar entre hoy y dentro de dos años');
          if (c != null && (!(c > 0 && c <= 100000) || !['kg', 'km', 'min', 'reps', 'cm', '%'].includes(u))) throw new Error('La cifra de tu meta necesita un número y su unidad');
          Object.assign(nuevo, { meta_nombre: n || null, meta_fecha: f, meta_cifra: c, meta_unidad: u });
        }
        Object.assign(fila, nuevo, { actualizado_en: ahora() });
        persistirYa();
        return personalJson(fila);
      }
      if (nombre === 'personal_atletas') {
        if (!esCoach()) throw new Error('Solo el coach');
        return tabla('personal_atleta').filter((x) => buscar('atletas', x.atleta_id)).map((x) => ({ ...personalJson(x), atleta_id: x.atleta_id }));
      }
      if (nombre === 'personal_musica_abierta') {
        const a = miAtletaId();
        if (!a || deBaja()) return null;
        const mes = fMadrid().slice(0, 7);
        let fila = tabla('personal_atleta').find((x) => x.atleta_id === a);
        if (!fila) { fila = { atleta_id: a, apodo: null, porque: null, favoritos: [], musica_url: null, cancion_url: null, cumple_mes: null, cumple_dia: null, musica_aperturas: {}, actualizado_en: ahora() }; tabla('personal_atleta').push(fila); }
        fila.musica_aperturas = { ...(fila.musica_aperturas || {}), [mes]: Math.min(500, (Number(fila.musica_aperturas?.[mes]) || 0) + 1) };
        persistirYa();
        return null;
      }
      // (072) la música 3: sus listas con etiqueta y sus himnos, la música de cada sesión, lo que más abre, la biblioteca del coach…
      const musicaOk = (u) => typeof u === 'string' && u.length <= 300 && !!urlMusica(u);
      if (nombre === 'personal_musica_guardar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta guarda lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Faltan los datos');
        if (['himno_ultima_url', 'himno_vuelta_url'].some((k) => d[k] != null && typeof d[k] !== 'string') || ('musica_listas' in d && !Array.isArray(d.musica_listas))) throw new Error('Esos datos no valen');
        let fila = tabla('personal_atleta').find((x) => x.atleta_id === a);
        const listas = 'musica_listas' in d ? d.musica_listas : fila?.musica_listas || [];
        if (listas.length > 12) throw new Error('Como mucho 12 listas');
        if (listas.some((l) => !l || typeof l !== 'object' || !musicaOk(l.url) || !ETIQUETAS_LISTA.some(([k]) => k === l.etiqueta) || Object.keys(l).length > 2)) throw new Error('Cada lista, con su enlace de música y una etiqueta de la lista');
        const h = (k) => (k in d ? String(d[k] ?? '').trim() || null : fila?.[k] ?? null);
        const ultima = h('himno_ultima_url'), vuelta = h('himno_vuelta_url');
        if ((ultima && !musicaOk(ultima)) || (vuelta && !musicaOk(vuelta))) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
        if (!fila) { fila = { atleta_id: a, apodo: null, porque: null, favoritos: [], musica_url: null, cancion_url: null, cumple_mes: null, cumple_dia: null, musica_aperturas: {} }; tabla('personal_atleta').push(fila); }
        Object.assign(fila, { musica_listas: listas.map((l) => ({ url: l.url, etiqueta: l.etiqueta })), himno_ultima_url: ultima, himno_vuelta_url: vuelta, actualizado_en: ahora() });
        persistirYa();
        return personalJson(fila);
      }
      // (073) el perfil 4: lo que evita y su material, el rincón de ánimo (solo suyo) y la foto de portada
      if (nombre === 'personal_perfil4_guardar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta guarda lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).some((k) => !['evitados', 'material'].includes(k))) throw new Error('Faltan los datos');
        let fila = tabla('personal_atleta').find((x) => x.atleta_id === a);
        const evitados = 'evitados' in d ? d.evitados : fila?.evitados || [];
        const material = 'material' in d ? d.material : fila?.material || {};
        if (!Array.isArray(evitados) || evitados.length > 60) throw new Error('Como mucho 60 ejercicios que evitar');
        if (evitados.some((x) => !x || typeof x !== 'object' || Object.keys(x).length !== 2 || !['gusto', 'molestia', 'material', 'no_noto'].includes(x.motivo) || typeof x.ejercicio_id !== 'string')) throw new Error('Cada ejercicio, con su motivo (no me gusta, me molesta, no tengo el material o no lo noto)');
        if (evitados.some((x) => !buscar('ejercicios', x.ejercicio_id)) || new Set(evitados.map((x) => x.ejercicio_id)).size !== evitados.length) throw new Error('Algún ejercicio no está en la biblioteca (o está repetido)');
        const claves = MATERIAL_PERFIL.map(([k]) => k);
        const matOk = material && typeof material === 'object' && !Array.isArray(material) && Object.keys(material).every((k) => ['casa', 'viaje', 'mancuernas_kg'].includes(k))
          && ['casa', 'viaje'].every((l) => !(l in material) || (Array.isArray(material[l]) && material[l].length <= 10 && material[l].every((x) => claves.includes(x))))
          && (material.mancuernas_kg == null || (typeof material.mancuernas_kg === 'number' && material.mancuernas_kg >= 1 && material.mancuernas_kg <= 100));
        if (!matOk) throw new Error('Ese material no vale');
        if (!fila) { fila = { atleta_id: a, apodo: null, porque: null, favoritos: [], musica_url: null, cancion_url: null, cumple_mes: null, cumple_dia: null, musica_aperturas: {} }; tabla('personal_atleta').push(fila); }
        Object.assign(fila, { evitados: evitados.map((x) => ({ ejercicio_id: x.ejercicio_id, motivo: x.motivo })), material: JSON.parse(JSON.stringify(material)), actualizado_en: ahora() });
        persistirYa();
        return personalJson(fila);
      }
      if (nombre === 'animo_fijar') {
        const a = miAtletaId(), id = args?.p_id, tipo = args?.p_tipo;
        if (!a) throw new Error('Solo el atleta fija mensajes');
        if (!['chat', 'comunidad'].includes(tipo) || !id) throw new Error('Ese mensaje no vale');
        const campo = tipo === 'chat' ? 'comentario_id' : 'comunidad_comentario_id';
        const lista = tabla('animo_fijados');
        if (!args?.p_fijar) { for (let i = lista.length - 1; i >= 0; i--) if (lista[i].atleta_id === a && lista[i][campo] === id) lista.splice(i, 1); persistirYa(); return false; }
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (tipo === 'chat' && !tabla('comentarios').some((c) => c.id === id && c.atleta_id === a && c.autor === 'coach' && !c.eliminado_en && (!c.enviar_en || c.enviar_en <= ahora()))) throw new Error('Solo se fijan mensajes de tu coach en tu chat');
        if (tipo === 'comunidad') {
          const c = buscar('comunidad_comentarios', id), post = c && buscar('comunidad_posts', c.post_id);
          if (!c || !post || post.autor_id !== sesion?.user.id || c.autor_id === sesion?.user.id || !VISIBLE.comunidad_comentarios(c)) throw new Error('Solo se fijan comentarios de compañeros en tus publicaciones');
        }
        if (lista.some((x) => x.atleta_id === a && x[campo] === id)) return true;
        if (lista.filter((x) => x.atleta_id === a).length >= 20) throw new Error('Como mucho 20 mensajes en tu rincón de ánimo');
        lista.push({ id: uuid(), atleta_id: a, comentario_id: tipo === 'chat' ? id : null, comunidad_comentario_id: tipo === 'comunidad' ? id : null, fijado_en: ahora() });
        persistirYa();
        return true;
      }
      if (nombre === 'animo_mios') {
        const a = miAtletaId();
        if (!a) return [];
        return tabla('animo_fijados').filter((f) => f.atleta_id === a).map((f) => {
          if (f.comentario_id) {
            const c = buscar('comentarios', f.comentario_id);
            return c && c.atleta_id === a && !c.eliminado_en && (!c.enviar_en || c.enviar_en <= ahora()) ? { id: f.id, tipo: 'chat', ref_id: c.id, texto: c.texto, autor: 'Tu coach', creado_en: c.creado_en, fijado_en: f.fijado_en } : null;
          }
          const c = buscar('comunidad_comentarios', f.comunidad_comentario_id), post = c && buscar('comunidad_posts', c.post_id);
          if (!c || !post || post.autor_id !== sesion?.user.id || !VISIBLE.comunidad_comentarios(c)) return null;
          const m = tabla('comunidad_miembros').find((x) => x.perfil_id === c.autor_id);
          const rol = tabla('perfiles').find((x) => x.id === c.autor_id)?.rol;
          return { id: f.id, tipo: 'comunidad', ref_id: c.id, texto: c.texto, autor: m?.nombre || (rol === 'coach' ? 'Tu coach' : 'Un compañero'), creado_en: c.creado_en, fijado_en: f.fijado_en };
        }).filter(Boolean).sort((x, y) => String(y.fijado_en).localeCompare(String(x.fijado_en)));
      }
      if (nombre === 'portada_poner') {
        const r = String(args?.p_ruta || ''), yo = sesion?.user.id;
        if (!miAtletaId()) throw new Error('Solo el atleta pone su portada');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|webp)$/.test(r) || r.split('/')[0] !== yo) throw new Error('Esa foto no vale');
        if (!ficheros.has(`portadas:${r}`)) throw new Error('La foto no se ha subido');
        if (tabla('storage_por_borrar').some((x) => x.ruta === r)) throw new Error('Esa foto ya se quitó');
        const fila = tabla('portadas').find((x) => x.perfil_id === yo);
        if (fila) { if (fila.ruta !== r) encolar([fila.ruta], 'portadas'); Object.assign(fila, { ruta: r, actualizada_en: ahora() }); }
        else tabla('portadas').push({ perfil_id: yo, ruta: r, actualizada_en: ahora() });
        persistirYa();
        return r;
      }
      if (nombre === 'portada_quitar') {
        const l = tabla('portadas'), i = l.findIndex((x) => x.perfil_id === sesion?.user.id);
        if (i >= 0) { encolar([l[i].ruta], 'portadas'); l.splice(i, 1); persistirYa(); }
        return null;
      }
      if (nombre === 'portada_de') {
        const fila = tabla('portadas').find((x) => x.perfil_id === (args?.p_perfil || sesion?.user.id));
        return fila && portadaVisible(fila.ruta) ? fila.ruta : null;
      }
      if (nombre === 'musica_abierta_lista') {
        const a = miAtletaId(), u = String(args?.p_url || '').trim();
        if (!a || deBaja() || !musicaOk(u)) return null;
        const ps = args?.p_sesion || null;
        if (ps && atletaDeSesion(ps) === a) {
          db.musica_sesion = tabla('musica_sesion').filter((x) => x.sesion_id !== ps);
          tabla('musica_sesion').push({ sesion_id: ps, atleta_id: a, url: u, abierta_en: ahora() });
        }
        const mes = fMadrid().slice(0, 7), t = tabla('musica_aperturas_lista');
        const f = t.find((x) => x.atleta_id === a && x.mes === mes && x.url === u);
        if (f) f.n = Math.min(500, f.n + 1);
        else if (t.filter((x) => x.atleta_id === a && x.mes === mes).length < 60) t.push({ atleta_id: a, mes, url: u, n: 1 });
        persistirYa();
        return null;
      }
      if (nombre === 'musica_de_sesiones') {
        const ids = Array.isArray(args?.p_ids) ? args.p_ids : [];
        if (ids.length > 400) return {};
        const coach = esCoach(), a = miAtletaId();
        return Object.fromEntries(tabla('musica_sesion').filter((x) => ids.includes(x.sesion_id) && (coach || x.atleta_id === a)).map((x) => [x.sesion_id, x.url]));
      }
      if (nombre === 'musica_mia') {   // (072, revisión) para su descarga
        const a = esCoach() ? args?.p_atleta : miAtletaId();
        if (!a) return null;
        return { sesiones: tabla('musica_sesion').filter((x) => x.atleta_id === a).map(({ sesion_id, url, abierta_en }) => ({ sesion_id, url, abierta_en })),
          aperturas: tabla('musica_aperturas_lista').filter((x) => x.atleta_id === a).map(({ mes, url, n }) => ({ mes, url, n })) };
      }
      if (nombre === 'musica_mas_abierta') {
        const a = args?.p_atleta || miAtletaId();
        if (!a || (args?.p_atleta && !esCoach() && args.p_atleta !== miAtletaId())) return [];
        const sum = {};
        for (const x of tabla('musica_aperturas_lista')) if (x.atleta_id === a && x.mes >= args.p_desde && x.mes <= args.p_hasta) sum[x.url] = (sum[x.url] || 0) + x.n;
        return Object.entries(sum).map(([url, n]) => ({ url, n })).sort((x, y) => y.n - x.n || x.url.localeCompare(y.url)).slice(0, Math.min(Math.max(Number(args?.p_limite) || 5, 1), 2000));
      }
      if (nombre === 'musica_copiar') {
        if (!esCoach()) throw new Error('Solo el coach');
        let n = 0;
        const poner = (k, u) => { db.musica_coach = tabla('musica_coach').filter((m) => m.clave !== k); tabla('musica_coach').push({ clave: k, url: u, actualizado_en: ahora() }); n++; };
        const de = (k) => tabla('musica_coach').find((m) => m.clave === k)?.url;
        if (args?.p_bloque_de && args?.p_bloque_a && de(`bloque:${args.p_bloque_de}`)) poner(`bloque:${args.p_bloque_a}`, de(`bloque:${args.p_bloque_de}`));
        const U = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
        for (const par of (Array.isArray(args?.p_pares) ? args.p_pares : []).slice(0, 200)) {
          if (!Array.isArray(par) || par.length !== 2 || !U.test(par[0]) || !U.test(par[1])) continue;
          const u = de(`sesion:${par[0]}`);
          if (u) poner(`sesion:${par[1]}`, u);
        }
        persistirYa();
        return n;
      }
      if (nombre === 'musica_biblioteca') {
        if (!esCoach()) throw new Error('Solo el coach');
        return tabla('musica_biblioteca').map((x) => ({ ...x, etiquetas: [...x.etiquetas] })).sort((x, y) => String(y.actualizado_en).localeCompare(String(x.actualizado_en)));
      }
      if (nombre === 'musica_biblioteca_guardar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const d = args?.p_datos;
        if (!d || typeof d !== 'object') throw new Error('Faltan los datos');
        const url = String(d.url || '').trim();
        if (!musicaOk(url)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
        if ('etiquetas' in d && !Array.isArray(d.etiquetas)) throw new Error('Etiquetas no válidas');
        const limpio = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
        const etiquetas = [...new Set((d.etiquetas || []).map((t) => limpio(t, 24).toLowerCase()).filter(Boolean))];
        if (etiquetas.length > 8) throw new Error('Como mucho 8 etiquetas');
        const num = (v) => (v == null || v === '' ? null : Number(v));
        const energia = num(d.energia), bpm = num(d.bpm), minutos = num(d.minutos);
        if ([energia, bpm, minutos].some((v) => v != null && !Number.isInteger(v))) throw new Error('Energía, bpm y minutos tienen que ser números');
        if ((energia != null && (energia < 1 || energia > 3)) || (bpm != null && (bpm < 40 || bpm > 220)) || (minutos != null && (minutos < 1 || minutos > 900))) throw new Error('Energía de 1 a 3, bpm de 40 a 220 y minutos de 1 a 900');
        const campos = { url, etiquetas, energia, bpm, minutos, genero: limpio(d.genero, 40) || null, nota: limpio(d.nota, 140) || null, actualizado_en: ahora() };
        const t = tabla('musica_biblioteca');
        let f = (d.id && t.find((x) => x.id === d.id)) || t.find((x) => x.url === url);
        if (f) Object.assign(f, campos); else { f = { id: uuid(), creado_en: ahora(), ...campos }; t.push(f); }
        persistirYa();
        return f.id;
      }
      if (nombre === 'musica_biblioteca_borrar') {
        if (!esCoach()) throw new Error('Solo el coach');
        db.musica_biblioteca = tabla('musica_biblioteca').filter((x) => x.id !== args?.p_id);
        persistirYa();
        return null;
      }
      if (nombre === 'musica_coach_uso') {
        if (!esCoach()) throw new Error('Solo el coach');
        const desde = String(args?.p_desde || '');
        if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(desde)) throw new Error('Mes no válido');
        const suyas = new Set([...tabla('musica_coach').map((m) => m.url), ...tabla('musica_biblioteca').map((b2) => b2.url)]);
        const sum = {};
        for (const x of tabla('musica_aperturas_lista')) if (x.mes >= desde && suyas.has(x.url)) { const v = sum[x.url] || (sum[x.url] = { url: x.url, n: 0, at: new Set() }); v.n += x.n; v.at.add(x.atleta_id); }
        const hechas = tabla('sesiones').filter((x) => x.completada && x.fecha_realizada && x.fecha_realizada >= `${desde}-01`);
        const conM = new Set(tabla('musica_sesion').map((x) => x.sesion_id));
        return { listas: Object.values(sum).map((v) => ({ url: v.url, n: v.n, atletas: v.at.size })).sort((x, y) => y.n - x.n || x.url.localeCompare(y.url)).slice(0, 20),
          sesiones: hechas.length, con_musica: hechas.filter((x) => conM.has(x.id)).length };
      }
      if (nombre === 'musica_coach_lista') {
        if (!esCoach()) throw new Error('Solo el coach');
        return Object.fromEntries(tabla('musica_coach').map((m) => [m.clave, m.url]));
      }
      if (nombre === 'musica_coach_guardar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const k = String(args?.p_clave || ''), u = String(args?.p_url ?? '').trim();
        if (!claveMusica(k) || (u && (!urlMusica(u) || u.length > 300))) throw new Error('new row for relation "musica_coach" violates check constraint "musica_coach_valida"');
        db.musica_coach = tabla('musica_coach').filter((m) => m.clave !== k);
        if (u) tabla('musica_coach').push({ clave: k, url: u, actualizado_en: ahora() });
        persistirYa();
        return null;
      }
      if (nombre === 'musica_para') {
        const coach = esCoach(), a = miAtletaId();
        if (!coach && !a) return {};
        const ps = args?.p_sesion || null, pb = args?.p_bloque || null;
        const ses = !!ps && (coach || atletaDeSesion(ps) === a);
        const blo = !!pb && (coach || buscar('bloques', pb)?.atleta_id === a);
        return Object.fromEntries(tabla('musica_coach').filter((m) => !/^(sesion|bloque):/.test(m.clave) || (ses && m.clave === `sesion:${ps}`) || (blo && m.clave === `bloque:${pb}`)).map((m) => [m.clave, m.url]));
      }
      if (nombre === 'mensajes_coach') {
        if (!esCoach() && !miAtletaId()) return [];
        return tabla('mensajes_coach').map((m) => ({ momento: m.momento, texto: m.texto, audio_ruta: m.audio_ruta ?? null, audio_segundos: m.audio_segundos ?? null, actualizado_en: m.actualizado_en })).sort((x, y) => x.momento.localeCompare(y.momento));
      }
      // (051) las integraciones: Salud del iPhone y el calendario (en la demo, el enlace no lleva a ninguna parte)
      const hex64 = () => Array.from({ length: 64 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
      const integ = (a) => tabla('integraciones').find((x) => x.atleta_id === a);
      const integNueva = (a) => { let i = integ(a); if (!i) { i = { atleta_id: a, salud: false, salud_desde: null, salud_ultimo: null, calendario: false, calendario_desde: null, calendario_ultimo: null, cal_hora: '18:00', cal_minutos: 75, cal_aviso: 30 }; tabla('integraciones').push(i); } return i; };
      const opcionesCal = (i, o) => {
        if (!o || typeof o !== 'object') return;
        if ('hora' in o) { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(o.hora || ''))) throw new Error('Hora no válida (HH:MM)'); i.cal_hora = o.hora; }
        if (o.minutos != null && o.minutos !== '') { const m = Number(o.minutos); if (!(m >= 15 && m <= 240)) throw new Error('La duración va de 15 a 240 minutos'); i.cal_minutos = m; }
        if (o.aviso != null && o.aviso !== '') { const v = Number(o.aviso); if (!(v >= 0 && v <= 1440)) throw new Error('El aviso va de 0 a 1440 minutos'); i.cal_aviso = v; }
        if ('detalle' in o) { if (typeof o.detalle !== 'boolean') throw new Error('Detalle no válido'); i.cal_detalle = o.detalle; }
      };
      // (060) la travesía: como sumar_travesia() (por semanas, con sus topes; el coach sin ficha y los de baja no apuntan)
      if (nombre === 'sumar_travesia') {
        const a = miAtletaId();
        if (!a || deBaja()) return null;
        const etapas = Math.min(Math.max(Math.round(Number(args.p_etapas ?? 1)) || 1, 1), 60);
        const metros = Math.min(Math.max(Math.round(Number(args.p_metros) || 0), 0), 5000 * etapas, 60000);
        if (metros <= 0) return null;
        // (v0.148) un envío repetido (el mismo p_envio) no suma, como en la base
        if (args.p_envio != null) {
          const env = tabla('travesia_envios');
          if (env.some((x) => x.atleta_id === a && x.envio === args.p_envio)) return null;
          env.push({ atleta_id: a, envio: String(args.p_envio), creado_en: ahora() });
          if (env.length > 500) db.travesia_envios = env.slice(-500);
        }
        const estrellas = Math.min(Math.max(Math.round(Number(args.p_estrellas) || 0), 0), 400 * etapas);
        const mejor = Math.min(Math.max(Math.round(Number(args.p_mejor ?? (etapas === 1 ? metros : 0)) || 0), 0), 5000, metros);
        const hoy = new Date(); const lunes = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7))).toISOString().slice(0, 10);
        const x = tabla('travesia_semanas').find((t) => t.atleta_id === a && t.semana === lunes);
        if (!x) tabla('travesia_semanas').push({ atleta_id: a, semana: lunes, metros, estrellas, etapas, mejor, actualizada_en: ahora() });
        else Object.assign(x, { metros: Math.min(x.metros + metros, 2000000), estrellas: Math.min(x.estrellas + estrellas, 200000), etapas: Math.min(x.etapas + etapas, 20000), mejor: Math.max(x.mejor, mejor), actualizada_en: ahora() });
        persistirYa();
        return null;
      }
      // (060) los apuntes vistos: como apuntar_apunte() (otra vez = otro día)
      if (nombre === 'apuntar_apunte') {
        const a = miAtletaId();
        if (!a || deBaja()) return null;
        if (!/^[a-z]:[A-Za-z0-9:_-]{1,78}$/.test(String(args.p_apunte || ''))) throw Object.assign(new Error('Ese no es un apunte'), { code: '22023' });   // (061: cualquier letra)
        const hoy = new Date(); const dia = new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())).toISOString().slice(0, 10);
        const sabia = typeof args.p_sabia === 'boolean' ? args.p_sabia : null;
        // (064) la caja y la próxima vez del repaso espaciado (de 0 a 5; entre hoy y dentro de 60 días)
        const caja = args.p_caja == null ? null : Number(args.p_caja), proxima = args.p_proxima == null ? null : String(args.p_proxima).slice(0, 10);
        if (caja != null && !(Number.isInteger(caja) && caja >= 0 && caja <= 5)) throw Object.assign(new Error('Esa caja no existe'), { code: '22023' });
        if (proxima != null && (!/^\d{4}-\d{2}-\d{2}$/.test(proxima) || proxima < dia || proxima > sumar(dia, 60))) throw Object.assign(new Error('Esa fecha de repaso no vale'), { code: '22023' });
        const x = tabla('apuntes_vistos').find((v) => v.atleta_id === a && v.apunte === args.p_apunte);
        if (!x) tabla('apuntes_vistos').push({ atleta_id: a, apunte: args.p_apunte, veces: 1, ultimo: dia, sabia, primera_vez: ahora(), caja: caja ?? 0, proxima });
        else { if (x.ultimo < dia) { x.veces += 1; x.ultimo = dia; } if (sabia != null) x.sabia = sabia; if (caja != null) x.caja = caja; if (proxima != null) x.proxima = proxima; }
        persistirYa();
        return null;
      }
      // (059) lo que ve cada atleta: como apuntar_video_visto() (otra vez = pasada media hora; el coach no apunta)
      if (nombre === 'apuntar_video_visto') {
        const a = miAtletaId();
        if (!a || deBaja()) return null;
        if (!/^[A-Za-z0-9_-]{11}$/.test(String(args.p_video || ''))) throw new Error('Ese no es un vídeo de YouTube');
        const seg = Math.min(Math.max(Number(args.p_segundos) || 0, 0), 21600);
        const titulo = String(args.p_titulo || '').replace(/\s+/g, ' ').trim().slice(0, 120) || null;
        const x = tabla('videos_vistos').find((v) => v.atleta_id === a && v.video === args.p_video);
        if (!x) { tabla('videos_vistos').push({ atleta_id: a, video: args.p_video, titulo, veces: 1, segundos: seg, completo: !!args.p_completo, primera_vez: ahora(), ultima_vez: ahora() }); return null; }
        if (Date.parse(x.ultima_vez) < Date.now() - 30 * 60000) x.veces += 1;
        Object.assign(x, { titulo: titulo || x.titulo, segundos: x.segundos + seg, completo: x.completo || !!args.p_completo, ultima_vez: ahora() });
        return null;
      }
      if (nombre === 'integraciones_mias') {
        const a = miAtletaId();
        if (!a) return null;
        const i = integ(a) || {};
        return { salud: { activa: !!i.salud, desde: i.salud_desde || null, ultimo: i.salud_ultimo || null },
          calendario: { activo: !!i.calendario, desde: i.calendario_desde || null, ultimo: i.calendario_ultimo || null, hora: i.cal_hora || '18:00', minutos: i.cal_minutos || 75, aviso: i.cal_aviso ?? 30, detalle: !!i.cal_detalle },
          atajos: Object.fromEntries(tabla('atajos_coach').map((x) => [x.clave, x.url])) };
      }
      if (nombre === 'integracion_crear') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta conecta lo suyo');
        const tipo = args?.p_tipo;
        if (!['salud', 'calendario'].includes(tipo)) throw new Error('Tipo no válido');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (tipo === 'salud' && !consentimientoDe(a)) throw new Error('Para traer datos de Salud hace falta tu consentimiento de datos de salud');
        const i = integNueva(a);
        if (tipo === 'salud') { i.salud = true; i.salud_desde = i.salud_desde || ahora(); } else { opcionesCal(i, args?.p_opciones); i.calendario = true; i.calendario_desde = i.calendario_desde || ahora(); }
        persistirYa();
        return hex64();
      }
      if (nombre === 'calendario_opciones') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta cambia lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const i = integNueva(a);
        opcionesCal(i, args?.p_opciones);
        persistirYa();
        return { hora: i.cal_hora, minutos: i.cal_minutos, aviso: i.cal_aviso, detalle: !!i.cal_detalle };
      }
      if (nombre === 'integracion_quitar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta desconecta lo suyo');
        const i = integ(a);
        if (args?.p_tipo === 'salud') {
          if (i) Object.assign(i, { salud: false, salud_desde: null, salud_ultimo: null });
          if (args?.p_borrar) saludBorrarDemo(a);
        } else if (args?.p_tipo === 'calendario') {
          if (i) Object.assign(i, { calendario: false, calendario_desde: null, calendario_ultimo: null });
        } else throw new Error('Tipo no válido');
        persistirYa();
        return null;
      }
      if (nombre === 'salud_diaria_de') {
        const at = args?.p_atleta;
        if (!at || !(esCoach() || at === miAtletaId())) return { conectada: false, ultimo: null, dias: [] };
        const hoyM = fMadrid();
        const desde = args?.p_desde || sumar(hoyM, -13), hasta = args?.p_hasta || sumar(hoyM, 1);
        const i = integ(at);
        return { conectada: !!i?.salud, ultimo: i?.salud_ultimo || null,
          dias: tabla('salud_diaria').filter((x) => x.atleta_id === at && x.fecha >= desde && x.fecha <= hasta).sort((x, y) => y.fecha.localeCompare(x.fecha))
            .map((x) => ({ fecha: x.fecha, pasos: x.pasos ?? null, sueno_min: x.sueno_min ?? null, fc_reposo: x.fc_reposo ?? null, hrv: x.hrv ?? null, peso_kg: x.peso_kg ?? null })) };
      }
      if (nombre === 'salud_recibir' || nombre === 'calendario_de') throw new Error(`permission denied for function ${nombre}`);
      if (nombre === 'atajos_lista') {
        if (!esCoach()) throw new Error('Solo el coach');
        return Object.fromEntries(tabla('atajos_coach').map((x) => [x.clave, x.url]));
      }
      if (nombre === 'atajo_guardar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const k = args?.p_clave, u = String(args?.p_url ?? '').trim();
        if (!['salud', 'entreno', 'reloj'].includes(k)) throw new Error('Atajo no válido');
        if (u && !URL_ATAJO.test(u)) throw new Error('new row for relation "atajos_coach" violates check constraint "atajos_coach_valido"');
        db.atajos_coach = tabla('atajos_coach').filter((x) => x.clave !== k);
        if (u) tabla('atajos_coach').push({ clave: k, url: u, actualizado_en: ahora() });
        persistirYa();
        return null;
      }
      // (058) el modo reloj (en la demo, la clave no lleva a ninguna parte: no hay función «reloj»)
      if (nombre === 'reloj_mio') {
        const a = miAtletaId();
        if (!a) return null;
        const r = tabla('reloj').find((x) => x.atleta_id === a);
        return { activo: !!r, desde: r?.desde || null, ultimo: r?.ultimo || null, unidad: r?.unidad || 'kg', sesion_id: r?.sesion_id || null, saltados: r?.saltados || [], atajo: tabla('atajos_coach').find((x) => x.clave === 'reloj')?.url || null };
      }
      if (nombre === 'reloj_crear') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta conecta lo suyo');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const u = args?.p_unidad ?? 'kg';
        if (!['kg', 'lb'].includes(u)) throw new Error('Unidad no válida');
        db.reloj = tabla('reloj').filter((x) => x.atleta_id !== a);
        tabla('reloj').push({ atleta_id: a, unidad: u, desde: ahora(), ultimo: null });
        persistirYa();
        return Array.from({ length: 64 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
      }
      if (nombre === 'reloj_unidad') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta cambia lo suyo');
        if (!['kg', 'lb'].includes(args?.p_unidad)) throw new Error('Unidad no válida');
        const r = tabla('reloj').find((x) => x.atleta_id === a);
        if (r) { r.unidad = args.p_unidad; persistirYa(); }
        return null;
      }
      if (nombre === 'reloj_quitar') {
        const a = miAtletaId();
        if (!a) throw new Error('Solo el atleta desconecta lo suyo');
        db.reloj = tabla('reloj').filter((x) => x.atleta_id !== a);
        persistirYa();
        return null;
      }
      if (/^reloj_(estado|serie|saltar|elegir|terminar)$/.test(nombre)) throw new Error(`permission denied for function ${nombre}`);
      if (nombre === 'contacto_mio') return tabla('contacto_atleta').find((x) => x.atleta_id === miAtletaId())?.telefono || null;
      if (nombre === 'copia_privada') {
        if (!esCoach()) throw new Error('Solo el coach');
        return Object.fromEntries(['personal_atleta', 'mensajes_coach', 'musica_coach', 'integraciones', 'salud_diaria', 'salud_copias', 'atajos_coach', 'contacto_atleta', 'agenda_vida', 'objetivos_propuestos', 'objetivos_rondas', 'suplementos', 'suplementos_tomas', 'pausas', 'protocolos_atleta', 'protocolos_hechos', 'musica_sesion', 'musica_aperturas_lista', 'musica_biblioteca', 'musica_retos', 'portadas'].map((t) => [t, copia(tabla(t))]));
      }
      // (087) por qué migración va la base: esta, al día
      if (nombre === 'migracion_actual') {
        if (!esCoach()) throw new Error('Solo el coach');
        return MIGRACION_ULTIMA;
      }
      if (nombre === 'contactos') {
        if (!esCoach()) throw new Error('Solo el coach');
        return Object.fromEntries(tabla('contacto_atleta').filter((x) => buscar('atletas', x.atleta_id)).map((x) => [x.atleta_id, x.telefono]));
      }
      if (nombre === 'contacto_guardar') {
        if (!esCoach()) throw new Error('Solo el coach');
        if (!buscar('atletas', args?.p_atleta)) throw new Error('Ese atleta no existe');
        let t = String(args?.p_telefono ?? '').replace(/[\s().-]/g, '');
        db.contacto_atleta = tabla('contacto_atleta').filter((x) => x.atleta_id !== args.p_atleta);
        if (t) {
          if (t.startsWith('00')) t = `+${t.slice(2)}`;
          if (!/^\+?\d{6,15}$/.test(t)) throw new Error('Teléfono no válido');
          tabla('contacto_atleta').push({ atleta_id: args.p_atleta, telefono: t, actualizado_en: ahora() });
        }
        persistirYa();
        return null;
      }
      if (nombre === 'mensaje_coach_audio') {
        if (!esCoach()) throw new Error('Solo el coach');
        const m = tabla('mensajes_coach').find((x) => x.momento === args?.p_momento);
        if (!m) throw new Error('Escribe antes el mensaje');
        const r = args?.p_ruta || null, sg = Number(args?.p_segundos);
        if (r && (!/^voz\/[0-9a-f-]{36}\.(webm|ogg|m4a|mp4|mp3|aac|wav)$/.test(r) || !(sg >= 1 && sg <= 120))) throw new Error('Audio no válido (hasta 2 minutos)');
        Object.assign(m, { audio_ruta: r, audio_segundos: r ? Math.round(sg) : null, actualizado_en: ahora() });
        persistirYa();
        return null;
      }
      if (nombre === 'mensaje_coach_guardar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const mo = args?.p_momento, t = String(args?.p_texto ?? '').trim();
        if (!MOMENTO_VALIDO.has(mo)) throw new Error('Momento no válido');
        if (t.length > LIMITES_PERSONAL.mensaje) throw new Error('Como mucho 400 caracteres');
        const antes = tabla('mensajes_coach').find((m) => m.momento === mo);
        db.mensajes_coach = tabla('mensajes_coach').filter((m) => m.momento !== mo);
        if (t) tabla('mensajes_coach').push({ momento: mo, texto: t, audio_ruta: antes?.audio_ruta ?? null, audio_segundos: antes?.audio_segundos ?? null, actualizado_en: ahora() });
        persistirYa();
        return null;
      }
      if (nombre === 'rendimiento_apuntar') {
        if (!uid) return null;
        const dia = String(args?.p_dia || ''), disp = String(args?.p_dispositivo || '');
        const hoy = hoyISO();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia < sumar(hoy, -2) || dia > sumar(hoy, 1) || !/^[0-9a-f-]{36}$/.test(disp)) return null;
        const datos = leerDatosRendimiento(args?.p_datos), entorno = leerEntornoRendimiento(args?.p_entorno);
        if (!Object.keys(datos).length || JSON.stringify(datos).length > 12000) return null;
        const t = tabla('rendimiento_app');
        const mios = new Set(t.filter((x) => x.perfil_id === uid).map((x) => x.dispositivo));
        if (!mios.has(disp) && mios.size >= 8) return null;
        db.rendimiento_app = t.filter((x) => x.dia >= sumar(hoy, -60) && !(x.perfil_id === uid && x.dispositivo === disp && x.dia === dia));
        tabla('rendimiento_app').push({ perfil_id: uid, dispositivo: disp, dia, rol: esCoach() ? 'coach' : 'atleta', version: String(args?.p_version || '').slice(0, 40), entorno, datos, actualizado_en: ahora() });
        persistirYa();
        return null;
      }
      if (nombre === 'rendimiento_resumen') {
        if (!esCoach() || !veo048('perfiles').length) return [];
        const desde = sumar(hoyISO(), -Math.min(60, Math.max(1, Number(args?.p_dias) || 14)));
        const codigo = (x) => { let h = 5381; for (const ch of `${x.perfil_id}${x.dispositivo}`) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, '0'); };
        return tabla('rendimiento_app').filter((x) => x.dia >= desde).map((x) => ({ dispositivo: codigo(x), dia: x.dia, rol: x.rol, version: x.version, entorno: structuredClone(x.entorno), datos: structuredClone(x.datos) }))
          .sort((x, y) => (x.dia < y.dia ? 1 : x.dia > y.dia ? -1 : x.dispositivo.localeCompare(y.dispositivo)));
      }
      if (nombre === 'rendimiento_borrar') {
        if (!esCoach() || !veo048('perfiles').length) throw new Error('Solo el coach puede borrar las medidas');
        db.rendimiento_app = [];
        persistirYa();
        return null;
      }
      if (nombre === 'conversaciones_resumen') {
        const visibles = veo048('comentarios');
        const futuro = (x) => !!x.enviar_en && Date.parse(x.enviar_en) > Date.now();
        const por = new Map();
        for (const x of visibles) { if (!por.has(x.atleta_id)) por.set(x.atleta_id, []); por.get(x.atleta_id).push(x); }
        return [...por].map(([atleta_id, xs]) => {
          const salidos = xs.filter((x) => !futuro(x)).sort((x, y) => String(y.creado_en).localeCompare(String(x.creado_en)) || String(y.id).localeCompare(String(x.id)));
          const u = salidos[0];
          return {
            atleta_id,
            sin_leer: salidos.filter((x) => x.autor === 'atleta' && !x.leido_en && !x.eliminado_en).length,
            programados: xs.filter(futuro).length,
            ultimo: u ? { id: u.id, atleta_id: u.atleta_id, autor: u.autor, texto: String(u.texto ?? '').slice(0, 300), creado_en: u.creado_en, leido_en: u.leido_en ?? null, sesion_id: u.sesion_id ?? null, checkin_id: u.checkin_id ?? null,
              archivo_id: u.archivo_id ?? null, enviar_en: u.enviar_en ?? null, adjunto: !!u.adjunto, eliminado_en: u.eliminado_en ?? null, editado_en: u.editado_en ?? null, entregado_en: u.entregado_en ?? null } : null,
          };
        });
      }
      // (166) la sesión, de un viaje: lo mismo que se ve pidiéndolo tabla a tabla
      if (nombre === 'sesion_entera' || nombre === 'sesion_con_ultimas') {
        const copia = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
        const porIdAsc = (x, y) => String(x.id).localeCompare(String(y.id));
        const ses = veo048('sesiones').find((x) => x.id === args?.p_sesion) || null;
        const pa = veo048('sesion_ejercicios').filter((x) => x.sesion_id === args?.p_sesion).sort((x, y) => (x.orden ?? Infinity) - (y.orden ?? Infinity) || porIdAsc(x, y));
        const idsPa = new Set(pa.map((x) => x.id));
        const se = veo048('series').filter((x) => idsPa.has(x.sesion_ejercicio_id)).sort((x, y) => (x.numero ?? Infinity) - (y.numero ?? Infinity) || porIdAsc(x, y));
        const ejs = veo048('ejercicios');
        const ids = new Set(pa.map((x) => x.ejercicio_id));
        for (const e of ejs.filter((x) => ids.has(x.id))) for (const alt of e.alternativas || []) ids.add(alt);
        for (const x of se) if (x.sustituto_id) ids.add(x.sustituto_id);
        const entera = { sesion: ses, semana: ses ? veo048('semanas').find((x) => x.id === ses.semana_id) || null : null, pautados: pa, series: se, ejercicios: ejs.filter((x) => ids.has(x.id)).sort(porIdAsc) };
        if (nombre === 'sesion_entera') return copia(entera);
        // (167) y, de cada ejercicio de la sesión, las series de la última sesión anterior en que el atleta lo hizo
        const P = new Map(veo048('sesion_ejercicios').map((p) => [p.id, p]));
        const ef = veo048('series').filter((x) => x.atleta_id === args?.p_atleta).map((x) => { const p = P.get(x.sesion_ejercicio_id); return p && p.sesion_id !== args?.p_sesion ? { x, sesion_id: p.sesion_id, ej: x.sustituto_id || p.ejercicio_id } : null; })
          .filter((f) => f && ids.has(f.ej)).sort((f, g) => String(g.x.registrada_en).localeCompare(String(f.x.registrada_en)) || porIdAsc(f.x, g.x));
        const ult = new Map();
        for (const f of ef) if (!ult.has(f.ej)) ult.set(f.ej, f.sesion_id);
        const rec = [...new Map(ef.filter((f) => ult.get(f.ej) === f.sesion_id).map((f) => [f.x.id, f.x])).values()];
        const idsRec = new Set(rec.map((x) => x.sesion_ejercicio_id)), sesRec = new Set(ult.values());
        return copia({ ...entera, recientes: rec, pautas_recientes: [...P.values()].filter((p) => idsRec.has(p.id)).sort(porIdAsc),
          sesiones_recientes: veo048('sesiones').filter((x) => sesRec.has(x.id)).sort(porIdAsc).map((x) => ({ id: x.id, fecha_realizada: x.fecha_realizada ?? null })) });
      }
      if (nombre === 'historial_huella') {
        const antes = Date.parse(args?.p_antes);
        const P = new Map(veo048('sesion_ejercicios').map((p) => [p.id, p])), S = new Map(veo048('sesiones').map((x) => [x.id, x]));
        const filas = veo048('series').filter((x) => x.atleta_id === args?.p_atleta && Date.parse(x.registrada_en) < antes).sort((x, y) => String(x.id).localeCompare(String(y.id)))
          .map((x) => { const p = P.get(x.sesion_ejercicio_id); return [x, p?.sesion_id || '', p?.ejercicio_id || '', S.get(p?.sesion_id)?.fecha_realizada || '']; });
        let h = 5381; for (const ch of JSON.stringify(filas)) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
        return `${filas.length}:${h.toString(16)}`;
      }
      if (nombre === 'biblioteca_huella') {
        const filas = veo048('ejercicios').slice().sort((x, y) => String(x.id).localeCompare(String(y.id)));
        let h = 5381; for (const ch of JSON.stringify(filas)) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;   // (un resumen cualquiera de su contenido)
        return `${filas.length}:${h.toString(16)}`;
      }
      // (120) lo que admite «otras» del cuestionario (la app la llama para saber si la base tiene la 120)
      if (nombre === 'cuestionario_otras_validas') return args?.p_otras == null || (Array.isArray(args.p_otras) && args.p_otras.every((o) => ['embarazo', 'posparto', 'cirugia', 'medicacion', 'limitacion_medica', 'tension_alta'].includes(o)));
      if (nombre === 'ultimas_series') {
        const ids = new Set(args?.p_atletas || []);
        const ult = new Map();
        for (const x of veo048('series')) if (ids.has(x.atleta_id) && (!ult.has(x.atleta_id) || String(x.registrada_en) > String(ult.get(x.atleta_id)))) ult.set(x.atleta_id, x.registrada_en);
        return [...ult].map(([atleta_id, registrada_en]) => ({ atleta_id, registrada_en }));
      }
      // (047) la foto de alguien en grande, para quien ya puede ver su foto (sin p_perfil, la del coach)
      if (nombre === 'foto_grande_de') {
        if (!uid) return null;
        const coach = tabla('perfiles').filter((p) => p.rol === 'coach').sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)))[0];
        const p = tabla('perfiles').find((x) => x.id === (args.p_perfil || coach?.id));
        if (!p) return null;
        const puede = p.id === uid || esCoach() || p.rol === 'coach' || (soyMiembro() && esMiembro(p.id));
        return puede ? p.foto_grande || p.foto || null : null;
      }
      if (nombre === 'foto_coach') return uid ? tabla('perfiles').filter((p) => p.rol === 'coach').sort((a, b) => String(a.creado_en).localeCompare(String(b.creado_en)))[0]?.foto || null : null;
      if (nombre === 'crear_invitacion') {
        if (perfil?.rol !== 'coach') throw new Error('Solo el coach puede crear invitaciones');
        const atleta = tabla('atletas').find((a) => a.id === args.p_atleta && !a.perfil_id);
        if (!atleta) throw new Error('El atleta no existe o ya tiene cuenta');
        const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const bytes = new Uint8Array(10);
        crypto.getRandomValues(bytes);
        const crudo = [...bytes].map((x) => alfabeto[x % 32]).join('');
        const codigo = `FBE-${crudo.slice(0, 5)}-${crudo.slice(5)}`;
        for (const i of tabla('invitaciones')) if (i.atleta_id === atleta.id && !i.usada_en) i.caduca_en = ahora();
        insertar('invitaciones', { atleta_id: atleta.id, codigo, caduca_en: new Date(Date.now() + (args.p_dias || 14) * 864e5).toISOString() });
        persistirYa();
        return codigo;
      }
      if (nombre === 'canjear_invitacion') {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        if (perfil?.rol === 'coach' || tabla('atletas').some((a) => a.perfil_id === uid)) throw new Error('Esta cuenta ya está vinculada');
        const canon = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const inv = tabla('invitaciones').find((i) => canon(i.codigo) === canon(args.p_codigo) && !i.usada_en && i.caduca_en > ahora());
        const atleta = inv && tabla('atletas').find((a) => a.id === inv.atleta_id && !a.perfil_id);
        if (!atleta) return null;
        atleta.perfil_id = uid;
        atleta.estado = 'activo';
        inv.usada_en = ahora();
        // (158) el correo de su cuenta, si la ficha no tenía; y, si es un regalo, su lunes y hasta cuándo dura
        if (atleta.modalidad === 'por_su_cuenta') {
          atleta.email = atleta.email || usuario()?.email || null;
          const rg = tabla('regalos').find((x) => x.atleta_id === atleta.id && !x.canjeado_en && !x.devuelto_en);
          if (rg) { rg.canjeado_en = ahora(); rg.inicio = atleta.esencial_inicio = sumar(lunesDe(fechaMadrid()), 7); rg.hasta = masMeses(rg.inicio, rg.meses); }
        }
        persistirYa();
        return atleta.id;
      }
      // (alta, 097) Por qué no vale un código, como la base (sin el límite de intentos: en la demo no hace falta)
      if (nombre === 'invitacion_estado') {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        if (perfil?.rol === 'coach' || tabla('atletas').some((a) => a.perfil_id === uid)) return { estado: 'vinculada', esencial: false };
        const canon = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const inv = tabla('invitaciones').find((i) => canon(i.codigo) === canon(args.p_codigo));
        if (!inv) return { estado: 'no_existe', esencial: false };
        const atleta = tabla('atletas').find((a) => a.id === inv.atleta_id);
        const esencial = atleta?.modalidad === 'por_su_cuenta';
        const estado = inv.usada_en || atleta?.perfil_id ? 'usado' : inv.caduca_en > ahora() ? 'valido'
          : tabla('invitaciones').some((i) => i.atleta_id === inv.atleta_id && i !== inv && String(i.creada_en) > String(inv.creada_en)) ? 'reemplazado' : 'caducado';
        return { estado, esencial };
      }
      // (alta, 097) El alta de cada uno de FBE Esencial, para el panel del coach
      if (nombre === 'esencial_alta_estado') {
        if (perfil?.rol !== 'coach') throw Object.assign(new Error('Solo el coach'), { code: '42501' });
        const prefs = (pid) => tabla('preferencias_notificaciones').find((p) => p.usuario_id === pid);
        return tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((a) => {
          const invs = tabla('invitaciones').filter((i) => i.atleta_id === a.id).sort((x, y) => String(y.creada_en).localeCompare(String(x.creada_en)));
          const c = tabla('cuestionarios').find((x) => x.atleta_id === a.id);
          const bloques = tabla('bloques').filter((x) => x.atleta_id === a.id && !x.es_plantilla);
          const semanas = new Set(tabla('semanas').filter((w) => bloques.some((x) => x.id === w.bloque_id)).map((w) => w.id));
          const hechas = tabla('sesiones').filter((s) => semanas.has(s.semana_id) && s.completada && s.fecha_realizada).map((s) => s.fecha_realizada).sort();
          return {
            atleta_id: a.id, inicio: a.esencial_inicio || null, invitado_en: invs[0]?.creada_en || null, caduca_en: invs[0]?.caduca_en || null,
            activado_en: invs.filter((i) => i.usada_en).map((i) => i.usada_en).sort()[0] || (a.perfil_id ? a.fecha_alta || null : null),
            push: !!a.perfil_id && tabla('suscripciones_push').some((s) => s.usuario_id === a.perfil_id), email: !!a.perfil_id && !!prefs(a.perfil_id)?.email,
            cuestionario_en: c?.completado_en || null, resultado: c?.resultado || null,
            visto_bueno_pedido_en: a.visto_bueno_pedido_en || null, visto_bueno_en: a.visto_bueno_en || null,
            plan_inicio: bloques.map((x) => x.fecha_inicio).filter(Boolean).sort()[0] || null, primera_sesion: hechas[0] || null,
            // (102) sus días (las sesiones de su primera semana, todas con día), su gimnasio y su primera semana
            ...(() => {
              const pi = bloques.map((x) => x.fecha_inicio).filter(Boolean).sort()[0] || null;
              const w1 = new Set(tabla('semanas').filter((w) => bloques.some((x) => x.id === w.bloque_id) && w.programacion === 'programada' && w.fecha_inicio === pi).map((w) => w.id));
              const ss = tabla('sesiones').filter((s) => w1.has(s.semana_id));
              return { dias: ss.length ? ss.every((s) => s.dia_previsto) : null,
                gimnasio: tabla('esencial_notas').some((n) => n.atleta_id === a.id && n.tipo === 'gimnasio') || Object.keys(a.esencial_alternativas || {}).length > 0,
                primera_semana: pi };
            })(),
          };
        });
      }
      // (103) Lo de su panel, para cada atleta de FBE Esencial: si está encendido para él, su texto y su número
      if (nombre === 'esencial_ajustes_mios') {
        const yo = miAtletaId();
        const a = yo && tabla('atletas').find((x) => x.id === yo);
        if (!esCoach() && !(a && a.modalidad === 'por_su_cuenta' && a.estado !== 'baja')) return [];
        return tabla('esencial_ajustes').slice().sort((x, y) => x.clave.localeCompare(y.clave)).map((x) => ({ clave: x.clave, encendido: !!x.encendido || (!!yo && x.solo_atleta === yo), texto: copia(x.texto ?? null), valor: x.valor ?? null }));
      }
      if (nombre === 'esencial_contar_consulta') {
        const clave = String(args?.p_clave || '');
        const a = tabla('atletas').find((x) => x.id === miAtletaId());
        if (!/^[a-z0-9_-]{1,60}$/.test(clave) || !a || a.modalidad !== 'por_su_cuenta' || a.estado === 'baja') return null;
        const semana = lunesDe(fechaMadrid());
        const c = tabla('esencial_consultas').find((x) => x.clave === clave && x.semana === semana);
        if (c) c.n += 1; else tabla('esencial_consultas').push({ clave, semana, n: 1 });
        persistirYa();
        return null;
      }
      if (nombre === 'esencial_semanas_piloto') {
        if (!esCoach()) throw Object.assign(new Error('Solo el coach'), { code: '42501' });
        const suyos = new Set(tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta').map((a) => a.id));
        const bloques = tabla('bloques').filter((b) => !b.es_plantilla && suyos.has(b.atleta_id));
        const bDe = new Map(bloques.map((b) => [b.id, b]));
        const ws = tabla('semanas').filter((w) => bDe.has(w.bloque_id) && w.programacion === 'programada' && w.fecha_inicio);
        const pautasDe = (w) => { const ss = new Set(tabla('sesiones').filter((s) => s.semana_id === w.id).map((s) => s.id)); return tabla('sesion_ejercicios').filter((p) => ss.has(p.sesion_id)); };
        return ws.map((w) => {
          const b = bDe.get(w.bloque_id);
          const ss = tabla('sesiones').filter((s) => s.semana_id === w.id);
          const ps = pautasDe(w);
          const previa = ws.find((x) => bDe.get(x.bloque_id).atleta_id === b.atleta_id && x.fecha_inicio === sumar(w.fecha_inicio, -7));
          const psPrevia = previa ? pautasDe(previa) : [];
          return { atleta_id: b.atleta_id, semana_id: w.id, inicio: w.fecha_inicio, numero: w.numero, bloque: b.nombre, marcas: !!w.marcas, cierre: w.esencial_cierre || null,
            total: ss.length, hechas: ss.filter((s) => s.completada).length,
            cambios: new Set(tabla('series').filter((r) => r.sustituto_id && ps.some((p) => p.id === r.sesion_ejercicio_id)).map((r) => r.sesion_ejercicio_id)).size,
            sube: ps.filter((p) => p.carga_sugerida_kg != null && psPrevia.some((q) => q.ejercicio_id === p.ejercicio_id && q.carga_sugerida_kg != null && Number(p.carga_sugerida_kg) > Number(q.carga_sugerida_kg))).length };
        }).sort((x, y) => String(x.atleta_id).localeCompare(String(y.atleta_id)) || String(x.inicio).localeCompare(String(y.inicio)));
      }
      // (104) La comida de FBE Esencial, en recuentos (solo el coach): plan, TCA, pesadas en 14 días, días apuntados en 7 y ajustes
      if (nombre === 'esencial_comida_panel') {
        if (!esCoach()) return [];
        const hoyM = fechaMadrid();
        return tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta' && a.estado !== 'baja' && a.nutricion !== false).map((a) => {
          const planes = tabla('planes_nutricion').filter((x) => x.atleta_id === a.id);
          const ajustes = planes.filter((x) => String(x.motivo || '').startsWith('Ajuste de la semana'));
          const c = tabla('cuestionarios').find((x) => x.atleta_id === a.id);
          // (106) los cambios de la revisión de cada 4 semanas cuentan como ajustes; con el SCOFF positivo, como con antecedente
          const revs = tabla('nutricion_revisiones').filter((x) => x.atleta_id === a.id && (x.tipo === 'baja' || x.tipo === 'sube'));
          const scoff = Object.values(c?.nutricion_salud?.scoff || {}).filter((v) => v === true).length >= 2;
          return { atleta_id: a.id, plan: planes.length > 0, tca: c?.tca === true || scoff,
            pesadas_14: new Set(tabla('pesos').filter((x) => x.atleta_id === a.id && x.fecha > sumar(hoyM, -14) && x.fecha <= hoyM).map((x) => x.fecha)).size,
            dias_7: tabla('registros_nutricion').filter((x) => x.atleta_id === a.id && x.fecha > sumar(hoyM, -7) && x.fecha <= hoyM && (x.kcal != null || x.cumplido != null)).length,
            ajustes: ajustes.length + revs.length, ajustes_7: ajustes.filter((x) => x.desde > sumar(hoyM, -7)).length + revs.filter((x) => x.fecha > sumar(hoyM, -7)).length };
        }).sort((x, y) => String(x.atleta_id).localeCompare(String(y.atleta_id)));
      }
      // (102) Cuántos empiezan su mismo lunes (solo el número; con menos de tres, null)
      if (nombre === 'esencial_companeros') {
        const yo = tabla('atletas').find((a) => a.perfil_id === uid && a.modalidad === 'por_su_cuenta' && a.estado !== 'baja');
        if (!yo?.esencial_inicio) return null;
        const n = tabla('atletas').filter((a) => a.modalidad === 'por_su_cuenta' && a.estado !== 'baja' && a.esencial_inicio === yo.esencial_inicio).length;
        return n >= 3 ? n : null;
      }
      // Notificaciones: en la demo no hay móviles a los que enviar
      if (nombre === 'probar_notificacion') {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        const email = tabla('preferencias_notificaciones').some((p) => p.usuario_id === uid && p.email);
        return email || tabla('suscripciones_push').some((x) => x.usuario_id === uid) ? 'ok' : 'sin_canal';
      }
      if (nombre === 'registrar_suscripcion_push' || nombre === 'actualizar_suscripcion_push') throw new Error('En la demo no se pueden activar las notificaciones');
      if (nombre === 'programar_descanso') return 'sin_canal'; // en la demo no hay notificaciones
      if (nombre === 'cancelar_descanso') return null;
      // Migración 035: «Visto por tu coach» (el día, el primero) y la limpieza de vídeos antiguos (solo el coach)
      if (nombre === 'video_visto') {
        if (!esCoach()) throw new Error('Solo el coach');
        const a = buscar('archivos', args.p_archivo);
        if (!a || a.tipo !== 'video_tecnica') return null;
        let r = tabla('video_revisiones').find((x) => x.archivo_id === a.id);
        if (!r) r = insertar('video_revisiones', { archivo_id: a.id, atleta_id: a.atleta_id, visto_el: fMadrid() });
        else if (!r.visto_el) { const m = { ...r, visto_el: fMadrid() }; prepararRevision(m, r); Object.assign(r, m); }
        persistirYa();
        return r.visto_el;
      }
      // Como la 035: la corrección como la lee la app, sin ninguna hora (de «Visto» y «Corregido», el día en Madrid)
      if (nombre === 'video_correcciones') {
        if (!uid || !(esCoach() || miAtletaId())) throw new Error('Necesitas iniciar sesión');
        const ids = args.p_archivos;
        if (!Array.isArray(ids) || ids.length > 1000) throw new Error('De 0 a 1000 vídeos de una vez');
        return copia(tabla('video_revisiones').filter((r) => ids.includes(r.archivo_id) && (esCoach() || r.atleta_id === miAtletaId()))
          .map((r) => ({ archivo_id: r.archivo_id, atleta_id: r.atleta_id, puntuacion: r.puntuacion ?? null, checklist: r.checklist ?? null, tempo: r.tempo ?? null,
            voz_archivo_id: r.voz_archivo_id ?? null, voz_inicio: r.voz_inicio ?? null, visto_el: r.visto_el ?? null, corregido_el: r.corregido_en ? fMadrid(new Date(r.corregido_en)) : null,
            // (036) y el análisis automático que guardó el coach
            // (165) y cómo va lo que le corrigió
            analisis: r.analisis ?? null, dos_angulos: r.dos_angulos ?? null, estado: r.estado ?? null })));
      }
      // Como la 037: los recordatorios activos de un atleta (el atleta, los suyos; sin horas) y los vídeos modelo
      if (nombre === 'recordatorios_activos') {
        if (!uid || !(esCoach() || miAtletaId())) throw new Error('Necesitas iniciar sesión');
        const enlace = (r) => { const a = r.archivo_id && buscar('archivos', r.archivo_id); return a && a.atleta_id === r.atleta_id && a.tipo === 'video_tecnica'; };
        return copia(tabla('recordatorios_tecnica').filter((r) => r.activo && r.atleta_id === args.p_atleta && (esCoach() || r.atleta_id === miAtletaId()))
          .sort((a, b) => String(a.ejercicio_id).localeCompare(String(b.ejercicio_id)) || String(a.creado_en).localeCompare(String(b.creado_en)))
          .map((r) => ({ id: r.id, ejercicio_id: r.ejercicio_id, texto: r.texto, archivo_id: enlace(r) ? r.archivo_id : null, segundo: enlace(r) ? r.segundo ?? null : null,
            actualizado_el: r.actualizado_en ? fMadrid(new Date(r.actualizado_en)) : null })));
      }
      // Como la 039: la velocidad mínima de unos ejercicios (el coach y los atletas vinculados; sin horas)
      if (nombre === 'umbrales_velocidad_de') {
        if (!uid || !(esCoach() || miAtletaId())) throw new Error('Necesitas iniciar sesión');
        const ids = args.p_ejercicios;
        if (!Array.isArray(ids) || ids.length > 200) throw new Error('De 0 a 200 ejercicios de una vez');
        return copia(tabla('umbrales_velocidad').filter((u) => ids.includes(u.ejercicio_id) && umbralValido(Number(u.vmin)))
          .sort((a, b) => String(a.ejercicio_id).localeCompare(String(b.ejercicio_id))).map((u) => ({ ejercicio_id: u.ejercicio_id, vmin: Number(u.vmin) })));
      }
      if (nombre === 'videos_modelo_de') {
        if (!uid || !(esCoach() || miAtletaId())) throw new Error('Necesitas iniciar sesión');
        const ids = args.p_ejercicios;
        if (!Array.isArray(ids) || ids.length > 200) throw new Error('De 0 a 200 ejercicios de una vez');
        if (!esCoach() && deBaja()) return [];
        return copia(tabla('videos_modelo').filter((m) => ids.includes(m.ejercicio_id))
          .sort((a, b) => String(a.ejercicio_id).localeCompare(String(b.ejercicio_id)) || (a.orden - b.orden) || String(a.creado_en).localeCompare(String(b.creado_en)))
          .map(({ id, ejercicio_id, ruta, poster_ruta, duracion_seg, angulo, orden }) => ({ id, ejercicio_id, ruta, poster_ruta: poster_ruta ?? null, duracion_seg: duracion_seg ?? null, angulo: angulo ?? null, orden })));
      }
      if (nombre === 'videos_limpieza' || nombre === 'videos_limpiar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const meses = Number(args.p_meses), dias = Number(args.p_dias ?? 30);
        if (!Number.isInteger(meses) || meses < 1 || meses > 60 || !Number.isInteger(dias) || dias < 7 || dias > 365) throw new Error('De 1 a 60 meses y de 7 a 365 días');
        const viejos = videosViejos(tabla('archivos'), { comentarios: tabla('comentarios'), revisiones: tabla('video_revisiones'), tareas: tabla('tareas'), meses, dias, hoy: fMadrid() })
          .sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : x.id < y.id ? -1 : 1));
        if (nombre === 'videos_limpieza') {
          return { n: viejos.length, bytes: viejos.reduce((t, a) => t + (Number(a.bytes) || 0), 0),
            lista: viejos.slice(0, 300).map((a) => ({ id: a.id, atleta_id: a.atleta_id, fecha: a.fecha, bytes: a.bytes ?? null, ejercicio_id: a.ejercicio_id ?? null })) };
        }
        const pedidos = Array.isArray(args.p_ids) ? args.p_ids : [];
        if (pedidos.length < 1 || pedidos.length > 300) throw new Error('De 1 a 300 vídeos de una vez');
        const fuera = viejos.filter((a) => pedidos.includes(a.id));
        for (const k of tabla('tareas')) if (fuera.some((a) => a.id === k.archivo_id) && !k.revisada_en) Object.assign(k, { hecha_en: null, respuesta: null, archivo_id: null });
        borrarCascada('archivos', fuera.map((a) => a.id));
        persistirYa();
        return { n: fuera.length, bytes: fuera.reduce((t, a) => t + (Number(a.bytes) || 0), 0) };
      }
      // Migración 030: el atleta marca una tarea suya; las semanas de un bloque (sin nada de las no publicadas)
      if (nombre === 'tarea_completar') {
        const yo = tabla('atletas').find((a) => a.perfil_id === uid);
        if (!uid || !yo) throw new Error('Solo el atleta de la tarea puede marcarla');
        if (yo.estado === 'baja') throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const x = tabla('tareas').find((k) => k.id === args.p_tarea && k.atleta_id === yo.id);
        if (!x) throw new Error('Esa tarea ya no está');
        if (x.revisada_en) throw new Error('Tu coach ya la ha revisado: si quieres cambiar algo, escríbele');
        if (args.p_hecha === false) { Object.assign(x, { hecha_en: null, respuesta: null, archivo_id: null }); persistirYa(); return null; }
        if (x.fecha > fMadrid()) throw new Error('Esta tarea es para otro día: podrás hacerla ese día');
        const resp = String(args.p_respuesta || '').trim() || null;
        if (resp && (resp.length > 500 || !textoVisible(resp))) throw new Error('La respuesta, hasta 500 letras');
        if (x.tipo === 'foto' || x.tipo === 'video') {
          const a = buscar('archivos', args.p_archivo);
          if (!a || a.atleta_id !== yo.id || a.tipo !== (x.tipo === 'foto' ? 'foto_progreso' : 'video_tecnica')) throw new Error(`Para esta tarea hace falta ${x.tipo === 'foto' ? 'tu foto de progreso' : 'tu vídeo de técnica'}`);
          if (x.tipo === 'video' && x.ejercicio_id && a.ejercicio_id !== x.ejercicio_id && buscar('sesion_ejercicios', a.sesion_ejercicio_id)?.ejercicio_id !== x.ejercicio_id) {
            throw new Error(`Ese vídeo es de otro ejercicio: para esta tarea hace falta uno de ${buscar('ejercicios', x.ejercicio_id)?.nombre || 'su ejercicio'}`);
          }
          if (tabla('tareas').some((k) => k.archivo_id === a.id && k.id !== x.id)) throw new Error('Esa foto o ese vídeo ya sirvió para otra tarea: haz uno nuevo');
        } else if (args.p_archivo) throw new Error('Esta tarea no lleva foto ni vídeo');
        if (x.tipo === 'medida' && !tabla('pesos').some((p) => p.atleta_id === yo.id && p.fecha >= x.fecha) && !tabla('medidas').some((m) => m.atleta_id === yo.id && m.fecha >= x.fecha)) throw new Error('Apunta antes tu peso o tus medidas');
        Object.assign(x, { hecha_en: x.hecha_en || ahora(), respuesta: resp, archivo_id: args.p_archivo || null });
        persistirYa();
        return x.hecha_en;
      }
      // Migración 032: eliminar para todos, la última conexión y buscar en los mensajes
      if (nombre === 'comentario_eliminar') {
        const c = buscar('comentarios', args.p_comentario);
        if (!uid) throw new Error('Necesitas iniciar sesión');
        if (!c || !(esCoach() || (miAtletaId() && c.atleta_id === miAtletaId() && !programadoAun(c)))) throw new Error('Ese mensaje ya no está');
        if (c.autor !== (esCoach() ? 'coach' : 'atleta')) throw new Error('Solo puedes eliminar tus mensajes');
        if (c.eliminado_en) return { estado: 'eliminado', rutas: [] };
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (programadoAun(c)) { borrarCascada('comentarios', [c.id]); db.notificaciones = tabla('notificaciones').filter((n) => n.clave !== `comentario:${c.id}`); persistirYa(); return { estado: 'cancelado', rutas: [] }; }
        if (Date.parse(c.creado_en) < Date.now() - 48 * 3600000) throw new Error('Un mensaje se elimina para todos en las 48 horas siguientes a enviarlo');
        gastarCupoChat('eliminar');
        const adj = c.adjunto && c.archivo_id ? buscar('archivos', c.archivo_id) : null;
        const delMensaje = [...DEL_CHAT, 'una_vez']; // (156) también lo de ver una vez
        const rutas = adj && delMensaje.includes(adj.tipo) ? [adj.ruta, adj.poster_ruta].filter(Boolean) : [];
        // (como la 038: al coach, también las del vídeo de una respuesta en vídeo)
        const resp = esCoach() && c.video_respuesta_id ? buscar('archivos', c.video_respuesta_id) : null;
        if (resp) rutas.push(...[resp.ruta, resp.poster_ruta].filter(Boolean));
        vaciarComentario(c);
        if (adj && delMensaje.includes(adj.tipo)) { for (const k of tabla('comentarios')) if (k.archivo_id === adj.id && k.id !== c.id) k.archivo_id = null; borrarCascada('archivos', [adj.id]); }
        persistirYa();
        return { estado: 'eliminado', rutas };
      }
      // La cola de Storage, para el coach
      if (nombre === 'storage_pendiente') {
        if (!esCoach()) throw new Error('Solo el coach');
        return tabla('storage_por_borrar').slice(0, Math.min(1000, Math.max(1, args?.p_limite || 200))).map((x) => x.ruta);
      }
      if (nombre === 'storage_pendiente_cubos') {
        if (!esCoach()) throw new Error('Solo el coach');
        return tabla('storage_por_borrar').slice(0, Math.min(1000, Math.max(1, args?.p_limite || 200))).map((x) => ({ ruta: x.ruta, bucket: x.bucket || 'archivos' }));
      }
      // Como la 045: quitar de la cola lo borrado de un bucket (la clave es el bucket y la ruta)
      if (nombre === 'storage_borrado_cubo') {
        if (!esCoach()) throw new Error('Solo el coach');
        const antes = tabla('storage_por_borrar').length;
        db.storage_por_borrar = tabla('storage_por_borrar').filter((x) => !((x.bucket || 'archivos') === args.p_bucket && (args.p_rutas || []).includes(x.ruta)));
        persistirYa();
        return antes - tabla('storage_por_borrar').length;
      }
      if (nombre === 'storage_borrado') {
        if (!esCoach()) throw new Error('Solo el coach');
        const antes = tabla('storage_por_borrar').length;
        db.storage_por_borrar = tabla('storage_por_borrar').filter((x) => !(args.p_rutas || []).includes(x.ruta));
        persistirYa();
        return antes - tabla('storage_por_borrar').length;
      }
      if (nombre === 'presencia_marcar') {
        if (!uid) throw new Error('Necesitas iniciar sesión');
        let r = tabla('presencia').find((x) => x.usuario_id === uid);
        const visible = args?.p_visible ?? r?.visible ?? true;
        if (r && visible === r.visible && (!visible || (r.ultima_conexion && Date.parse(r.ultima_conexion) > Date.now() - 55000))) return { visible: r.visible, ultima_conexion: r.ultima_conexion };
        if (r && visible !== r.visible) gastarCupoChat('presencia');
        if (!r) { r = { usuario_id: uid }; tabla('presencia').push(r); }
        Object.assign(r, { visible, ultima_conexion: visible ? ahora() : null, actualizado_en: ahora() });
        persistirYa();
        return { visible: r.visible, ultima_conexion: r.ultima_conexion };
      }
      if (nombre === 'chat_buscar') {
        const sin = (t) => String(t || '').toLowerCase().normalize('NFD').replace(DIACRITICOS, '');
        const q = sin(String(args.p_texto || '').trim());
        if (!esCoach() || q.length < 2 || q.length > 100) return [];
        return copia(tabla('comentarios').filter((c) => !c.eliminado_en && !(c.archivo_id && ['Foto', 'Vídeo', 'Documento', 'Nota de voz'].includes(c.texto)) && sin(c.texto).includes(q))
          .sort((a, b2) => String(b2.creado_en).localeCompare(String(a.creado_en))).slice(0, Math.min(100, Math.max(1, args.p_limite || 40)))
          .map(({ id, atleta_id, autor, texto, creado_en, enviar_en }) => ({ id, atleta_id, autor, texto: String(texto).slice(0, 300), creado_en, enviar_en: enviar_en || null })));
      }
      // Migración 033: entregado, reenviar y difundir
      if (nombre === 'marcar_entregados') {
        // Sin «Mostrar cuándo estoy en línea», nada (diría cuándo abre la app): se da por entregado al leerlo
        if (!uid || !presenciaMiaVisible()) return 0;
        const cuando = ahora();
        const mio = miAtletaId();
        let n = 0;
        for (const c of tabla('comentarios')) {
          if (c.entregado_en || c.eliminado_en) continue;
          if ((esCoach() && c.autor === 'atleta') || (!esCoach() && mio && c.autor === 'coach' && c.atleta_id === mio && !programadoAun(c))) { c.entregado_en = cuando; n++; }
        }
        if (n) persistirYa();
        return n;
      }
      if (nombre === 'chat_reenviar' || nombre === 'chat_difundir') {
        if (!uid || !esCoach()) throw new Error(nombre === 'chat_reenviar' ? 'Solo el coach puede reenviar mensajes' : 'Solo el coach envía difusiones');
        // ¿Es esta la copia de ese archivo para ese atleta? (del chat, suya, recién registrada, del mismo formato y sin mensajes)
        const copiaValida = (id, atletaId, tipo, mime) => { const a = buscar('archivos', id); return !!a && a.atleta_id === atletaId && DEL_CHAT.includes(a.tipo) && subidoPor(a) === 'coach' && (!tipo || a.tipo === tipo) && (!mime || a.mime === mime) && Date.parse(a.creado_en) > Date.now() - 3600000 && !a.derivado_de && !archivoConMensajes(a.id); };
        const nuevo = (fila, reenviado) => {
          const ya = fila.cliente_id && tabla('comentarios').find((x) => x.atleta_id === fila.atleta_id && x.autor === 'coach' && x.cliente_id === fila.cliente_id);
          if (ya) return null;
          const c = insertar('comentarios', fila, { interno: true });
          c.reenviado = !!reenviado;
          return c;
        };
        const antes = copia(db);
        try {
          if (nombre === 'chat_reenviar') {
            const c = buscar('comentarios', args.p_comentario);
            if (!c || c.autor !== 'coach' || c.eliminado_en || programadoAun(c) || c.sesion_id || c.checkin_id || (c.archivo_id && !c.adjunto) || c.dibujo) throw new Error('Solo se reenvían tus mensajes del chat que ya han salido');
            if (tabla('encuestas_chat').some((e) => e.comentario_id === c.id)) throw new Error('Una encuesta no se reenvía: crea otra (o mándala a una lista de difusión)');
            if (tabla('chat_eventos').some((e) => e.comentario_id === c.id)) throw new Error('Un evento no se reenvía: manda otro');
            const a = c.archivo_id ? buscar('archivos', c.archivo_id) : null;
            // Solo lo que subió el coach: nunca la foto o el PDF de un atleta al chat de otro
            if (c.archivo_id && (!a || subidoPor(a) !== 'coach' || tabla('comentarios').some((k) => k.archivo_id === a.id && k.autor === 'atleta'))) throw new Error('Solo se reenvían las fotos, vídeos y documentos que has enviado tú');
            // Como la 035: ni el fotograma del vídeo de un atleta
            if (a?.derivado_de) throw new Error('Un fotograma del vídeo de un atleta es solo suyo: no se reenvía');
            const ds = Array.isArray(args.p_destinos) ? args.p_destinos : [];
            if (ds.length < 1 || ds.length > 50) throw new Error('Se reenvía a entre 1 y 50 atletas');
            if (new Set(ds.map((d) => d.atleta)).size !== ds.length) throw new Error('Un atleta, una vez');
            gastarCupoCoach('reenviar', ds.length);
            const out = [];
            for (const d of ds) {
              const at = buscar('atletas', d.atleta);
              if (!at || at.estado === 'baja') throw new Error('Uno de los atletas no está (o está de baja)');
              if (a && (!d.archivo || !copiaValida(d.archivo, d.atleta, a.tipo, a.mime))) throw new Error('Falta la copia del archivo para uno de los atletas');
              if (!a && d.archivo) throw new Error('Este mensaje no lleva archivo');
              const k = nuevo({ atleta_id: d.atleta, texto: c.texto, archivo_id: d.archivo || null, cliente_id: d.cliente || null }, true);
              if (k) out.push({ atleta_id: d.atleta, id: k.id });
            }
            persistirYa();
            return out;
          }
          if (!buscar('listas_difusion', args.p_lista)) throw new Error('Esa lista ya no está');
          let t = String(args.p_texto || '').trim();
          const ds = Array.isArray(args.p_destinos) && args.p_destinos.length ? args.p_destinos : null;
          if (t.length > 4000) throw new Error('Un mensaje, hasta 4000 letras');
          if (!ds && !textoVisible(t)) throw new Error('Escribe el mensaje');
          if (ds && args.p_enviar_en) throw new Error('Los mensajes con foto, vídeo o documento no se pueden programar');
          const a0 = ds ? buscar('archivos', ds[0].archivo) : null;
          if (ds && !a0) throw new Error('Falta el archivo');
          if (ds && !textoVisible(t)) t = a0.tipo === 'documento' ? 'Documento' : a0.tipo === 'audio' ? 'Nota de voz' : /^image\//.test(a0.mime || '') ? 'Foto' : 'Vídeo';
          gastarCupoCoach('difusion', 1);
          const miembros = tabla('listas_difusion_miembros').filter((m) => m.lista_id === args.p_lista).map((m) => buscar('atletas', m.atleta_id)).filter(Boolean)
            .sort((x, y) => x.nombre.localeCompare(y.nombre));
          const ids = [];
          let saltados = 0;
          for (const m of miembros) {
            if (m.estado === 'baja') { saltados++; continue; }
            let archivoId = null;
            if (ds) {
              archivoId = ds.find((d) => d.atleta === m.id)?.archivo || null;
              if (!archivoId || !copiaValida(archivoId, m.id, a0.tipo, a0.mime)) throw new Error('Falta la copia del archivo para uno de los atletas de la lista');
            }
            const k = nuevo({ atleta_id: m.id, texto: t, archivo_id: archivoId, enviar_en: args.p_enviar_en || null, cliente_id: args.p_cliente || null }, false);
            if (k) ids.push(k.id);
          }
          persistirYa();
          return { enviados: ids.length, saltados, ids };
        } catch (e) { db = antes; throw e; }
      }
      // Migración 081: cuánto puede durar una nota de voz (dos minutos)
      if (nombre === 'voz_limite_seg') return 180; // (157) tres minutos
      if (nombre === 'voz_157') return true;
      // Migración 034: «escuchado», encuestas y votos
      if (nombre === 'marcar_escuchado') {
        if (!uid || !(esCoach() || miAtletaId())) throw new Error('Necesitas iniciar sesión');
        const c = buscar('comentarios', args.p_comentario);
        const a = c?.archivo_id ? buscar('archivos', c.archivo_id) : null;
        if (!c || c.eliminado_en || a?.tipo !== 'audio' || !((esCoach() && c.autor === 'atleta') || (!esCoach() && c.atleta_id === miAtletaId() && c.autor === 'coach' && !programadoAun(c)))) throw new Error('Esa nota de voz no es para ti');
        if (c.escuchado_en || !presenciaMiaVisible()) return c.escuchado_en || null;
        const t = ahora();
        Object.assign(c, { escuchado_en: t, leido_en: c.leido_en || t, entregado_en: c.entregado_en || t });
        persistirYa();
        return t;
      }
      if (nombre === 'chat_encuesta') {
        if (!uid || !esCoach()) throw new Error('Solo el coach crea encuestas');
        if (!!args.p_atleta === !!args.p_lista) throw new Error('Una encuesta va a un atleta o a una lista');
        const pregunta = String(args.p_pregunta || '').trim();
        if (!pregunta || pregunta.length > 300 || !textoVisible(pregunta)) throw new Error('Escribe la pregunta (hasta 300 letras)');
        const ops = opcionesEncuesta(args.p_opciones);
        if (!ops.ok) throw new Error(ops.error);
        if (args.p_lista && !buscar('listas_difusion', args.p_lista)) throw new Error('Esa lista ya no está');
        const antes = copia(db);
        try {
          gastarCupoCoach('encuesta', 1);
          const destinos = args.p_atleta ? [buscar('atletas', args.p_atleta)].filter(Boolean)
            : tabla('listas_difusion_miembros').filter((m) => m.lista_id === args.p_lista).map((m) => buscar('atletas', m.atleta_id)).filter(Boolean).sort((x, y) => x.nombre.localeCompare(y.nombre));
          if (args.p_atleta && !destinos.length) throw new Error('Ese atleta no está');
          const ids = [];
          let saltados = 0;
          for (const m of destinos) {
            if (m.estado === 'baja') { if (args.p_atleta) throw new Error('Está de baja: no se le puede enviar'); saltados++; continue; }
            if (args.p_cliente && tabla('comentarios').some((x) => x.atleta_id === m.id && x.autor === 'coach' && x.cliente_id === args.p_cliente)) continue;
            const k = insertar('comentarios', { atleta_id: m.id, texto: pregunta, cliente_id: args.p_cliente || null }, { interno: true });
            tabla('encuestas_chat').push({ id: uuid(), comentario_id: k.id, atleta_id: m.id, pregunta, opciones: ops.opciones, multiple: !!args.p_multiple, creada_en: ahora() });
            ids.push(k.id);
          }
          persistirYa();
          return { enviados: ids.length, saltados, ids };
        } catch (e) { db = antes; throw e; }
      }
      // (155) los eventos del chat: los manda el coach (con su mensaje) y los contesta el atleta de esa conversación
      if (nombre === 'chat_155') return true;
      // Como la 156: ver una vez (abrir y cerrar, quien lo recibe; caducar, el coach)
      if (nombre === 'chat_156') return true;
      if (nombre === 'chat_una_vez_abrir' || nombre === 'chat_una_vez_cerrar') {
        if (!sesion?.user?.id) throw new Error('Necesitas iniciar sesión');
        const c = buscar('comentarios', args.p_comentario);
        const para = !!c && c.una_vez && (esCoach() ? c.autor === 'atleta' : (!!miAtletaId() && c.atleta_id === miAtletaId() && c.autor === 'coach'));
        if (!para || (nombre === 'chat_una_vez_abrir' && c.eliminado_en)) throw new Error('Esa foto no es para ti');
        if (nombre === 'chat_una_vez_abrir') {
          // (si no llegó a descargarse, otra vez en los 10 minutos siguientes, hasta cerrarla)
          if (c.una_vez_abierta_en && (!c.archivo_id || Date.parse(c.una_vez_abierta_en) < Date.now() - 600000)) throw new Error('Ya la has abierto: era para ver una vez');
          const a = c.archivo_id ? buscar('archivos', c.archivo_id) : null;
          if (!a || a.tipo !== 'una_vez') throw new Error('Ya no está: se borra a los 14 días si nadie la abre');
          c.una_vez_abierta_en = c.una_vez_abierta_en || ahora();
          persistirYa();
          return { ruta: a.ruta, poster: a.poster_ruta || null, mime: a.mime || null };
        }
        if (!c.una_vez_abierta_en || !c.archivo_id) return false;
        const id = c.archivo_id;
        c.archivo_id = null;
        if (buscar('archivos', id)?.tipo === 'una_vez') borrarCascada('archivos', [id]);
        persistirYa();
        return true;
      }
      if (nombre === 'chat_una_vez_caducar') {
        if (!esCoach()) throw new Error('Solo el coach');
        const ya = Date.now();
        const fuera = tabla('comentarios').filter((k) => k.una_vez && k.archivo_id && (k.eliminado_en
          || (k.una_vez_abierta_en && Date.parse(k.una_vez_abierta_en) < ya - 3600000) || (!k.una_vez_abierta_en && Date.parse(k.creado_en) < ya - 14 * 864e5))).slice(0, 500);
        for (const k of fuera) { const id = k.archivo_id; k.archivo_id = null; if (buscar('archivos', id)?.tipo === 'una_vez') borrarCascada('archivos', [id]); }
        if (fuera.length) persistirYa();
        return fuera.length;
      }
      if (nombre === 'chat_evento') {
        if (!uid || !esCoach()) throw new Error('Solo el coach manda eventos');
        const at = buscar('atletas', args.p_atleta);
        if (!at || at.estado === 'baja') throw new Error('Ese atleta no está (o está de baja)');
        const titulo = String(args.p_titulo || '').replace(/\s+/g, ' ').trim();
        if (!titulo || titulo.length > 80 || !textoVisible(titulo)) throw new Error('Escribe qué es (hasta 80 letras)');
        const t0 = Date.parse(args.p_empieza);
        if (!Number.isFinite(t0) || t0 < Date.now() - 3600e3 || t0 > Date.now() + 365 * 864e5) throw new Error('Elige un día y una hora de aquí a un año');
        const minutos = Number(args.p_minutos ?? 30);
        if (!Number.isInteger(minutos) || minutos < 5 || minutos > 240) throw new Error('Un evento dura entre 5 minutos y 4 horas');
        const enlace = String(args.p_enlace || '').trim() || null;
        if (enlace && (enlace.length > 300 || !/^https:\/\/\S+$/.test(enlace))) throw new Error('El enlace tiene que empezar por https://');
        if (args.p_cliente) { const ya = tabla('comentarios').find((x) => x.atleta_id === at.id && x.autor === 'coach' && x.cliente_id === args.p_cliente); if (ya) return ya.id; }
        gastarCupoCoach('encuesta', 1);
        const p = partesMadrid(new Date(t0).toISOString());
        const k = insertar('comentarios', { atleta_id: at.id, texto: `📅 ${titulo} · ${p.fecha.slice(8, 10)}/${p.fecha.slice(5, 7)} ${p.hora}`, cliente_id: args.p_cliente || null }, { interno: true });
        tabla('chat_eventos').push({ id: uuid(), comentario_id: k.id, atleta_id: at.id, titulo, empieza_en: new Date(t0).toISOString(), minutos, enlace, respuesta: null, respondido_en: null, creado_en: ahora() });
        persistirYa();
        return k.id;
      }
      if (nombre === 'chat_evento_responder') {
        const mio = miAtletaId();
        if (!uid || !mio || esCoach()) throw new Error('Solo el atleta de la conversación contesta');
        const e = buscar('chat_eventos', args.p_evento);
        const c = e ? buscar('comentarios', e.comentario_id) : null;
        if (!e || e.atleta_id !== mio || !c || c.eliminado_en) throw new Error('Ese evento no está');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        if (args.p_respuesta != null && !['voy', 'no'].includes(args.p_respuesta)) throw new Error('Contesta «voy» o «no»');
        gastarCupoChat('voto');
        Object.assign(e, { respuesta: args.p_respuesta ?? null, respondido_en: args.p_respuesta ? ahora() : null });
        persistirYa();
        return e.respuesta;
      }
      if (nombre === 'encuesta_votar') {
        const mio = miAtletaId();
        if (!uid || !mio || esCoach()) throw new Error('Solo el atleta de la conversación vota');
        const e = buscar('encuestas_chat', args.p_encuesta);
        const c = e ? buscar('comentarios', e.comentario_id) : null;
        if (!e || e.atleta_id !== mio || !c || c.eliminado_en || programadoAun(c)) throw new Error('Esa encuesta no está');
        if (deBaja()) throw new Error('Tu cuenta está de baja: puedes ver y descargar tus datos, pero no añadir ni cambiar nada');
        const pedido = Array.isArray(args.p_opciones) ? args.p_opciones : [];
        const voto = [...new Set(pedido)].sort((x, y) => x - y);
        if (voto.length !== pedido.length || voto.some((x) => !Number.isInteger(x) || x < 0 || x >= e.opciones.length)) throw new Error('Esa opción no está en la encuesta');
        if (!e.multiple && voto.length > 1) throw new Error('En esta encuesta se elige una opción');
        gastarCupoChat('voto');
        db.encuesta_votos = tabla('encuesta_votos').filter((v) => v.encuesta_id !== e.id);
        if (voto.length) tabla('encuesta_votos').push({ encuesta_id: e.id, atleta_id: mio, opciones: voto, votado_en: ahora() });
        persistirYa();
        return voto.length ? voto : null;
      }
      if (nombre === 'bloque_semanas') {
        const bl = buscar('bloques', args.p_bloque);
        const mio = tabla('atletas').find((a) => a.perfil_id === uid)?.id;
        if (!bl || bl.es_plantilla || !(esCoach() || (bl.atleta_id && bl.atleta_id === mio))) return [];
        return tabla('semanas').filter((w) => w.bloque_id === bl.id).sort((a, b2) => a.numero - b2.numero).map((w) => ({ numero: w.numero, fecha_inicio: w.fecha_inicio, publicada: w.programacion === 'programada' }));
      }
      // Migración 027: la comunidad del equipo
      if (nombre === 'travesia_manada') return copia(rpcComunidad(nombre, args || {}, uid, perfil) ?? null);   // (061) solo lee
      if (nombre === 'apuntes_fallados') return copia(rpcComunidad(nombre, args || {}, uid, perfil) ?? []);   // (061) solo cuentas
      // (062) el rango que se junta, la etapa del día y los aullidos
      // (063) el fantasma, las ligas, el reto del coach y la fiesta
      // (068) las frases del coach: solo el coach las guarda o las quita (devuelven la ruta del audio que hay que borrar)
      if (nombre === 'voces_coach_guardar' || nombre === 'voces_coach_quitar') {
        if (!esCoach()) throw new Error(nombre === 'voces_coach_guardar' ? 'Solo el coach graba sus frases' : 'Solo el coach quita sus frases');
        const claveV = String((args || {}).p_clave || ''), antes = tabla('voces_coach').find((x) => x.clave === claveV);
        if (nombre === 'voces_coach_quitar') { db.voces_coach = tabla('voces_coach').filter((x) => x.clave !== claveV); persistirYa(); return antes?.ruta || null; }
        if (!['vamos', 'ultima', 'record', 'fin_sesion', 'buen_trabajo', 'fin_descanso', 'saludo', 'mitad_sesion', 'a_por_record', 'ultimo_ejercicio'].includes(claveV) || !/^voces\/[a-z_]{3,20}-[0-9a-f-]{8,40}\.(webm|ogg|m4a|mp4|mp3|aac)$/.test((args || {}).p_ruta || '') || !String((args || {}).p_ruta).startsWith(`voces/${claveV}-`)) throw new Error('new row violates check constraint "voces_coach_valida"');
        const fila = { clave: claveV, ruta: (args || {}).p_ruta, duracion_ms: Math.min(8000, Math.max(0, Math.round(Number((args || {}).p_duracion_ms) || 0))), actualizada_en: ahora() };
        const rutaAntes = antes?.ruta || null;
        if (antes) Object.assign(antes, fila); else tabla('voces_coach').push(fila);
        persistirYa();
        return rutaAntes && rutaAntes !== fila.ruta ? rutaAntes : null;
      }
      if (['guardar_travesia_perfil', 'sumar_etapa_del_dia', 'travesia_dia_clasif', 'travesia_aullar', 'travesia_aullidos_recibidos', 'travesia_dia_fantasma', 'travesia_liga', 'travesia_poner_reto', 'travesia_equipo'].includes(nombre)) {
        const r = rpcComunidad(nombre, args || {}, uid, perfil);
        persistirYa();
        return copia(r ?? (nombre === 'travesia_aullidos_recibidos' ? [] : null));
      }
      if (['apuntes_semana_sumar', 'apuntes_liga', 'apuntes_duelo_retar', 'apuntes_duelo_contestar', 'apuntes_duelos_mios', 'apuntes_dominio_equipo', 'apuntes_participacion'].includes(nombre)) {
        const r = rpcComunidad(nombre, args || {}, uid, perfil);   // (065)
        persistirYa();
        return copia(r ?? null);
      }
      if (nombre.startsWith('comunidad_') || nombre === 'musica_reto_guardar') {   // (072) el tema del reto musical, con la comunidad
        const r = rpcComunidad(nombre, args || {}, uid, perfil);
        persistirYa();
        return copia(r ?? null);
      }
      // (054) el cierre: sesiones abiertas, la semana de un vistazo y los hábitos sugeridos
      if (['sesiones_abiertas', 'atleta_resumen_semana', 'habito_sugerido_activar'].includes(nombre)) {
        const r = rpcCierre(nombre, args || {}, uid, perfil?.rol === 'coach', tabla('atletas').find((a) => a.perfil_id === uid));
        persistirYa();
        return copia(r ?? null);
      }
      throw new Error(`Función no disponible en la demo: ${nombre}`);
    },
  };
  return b;
}
