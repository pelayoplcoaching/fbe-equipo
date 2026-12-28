// La copia completa del coach (Cuenta → Copia completa): qué tablas lleva y cuáles no, y por qué.
// (v0.209) Antes, cada migración nueva tenía que acordarse de añadir sus tablas aquí, y unas cuantas se quedaron fuera.
// Ahora test/copia.test.mjs lee todas las tablas que crean schema.sql y las migraciones y falla si alguna no está en la
// copia (aquí), en la copia privada (la función copia_privada de la base, para las que solo se abren con funciones) o
// en FUERA_DE_COPIA con su motivo.

// La comunidad del equipo (v0.43, migración 027)
const TABLAS_COMUNIDAD = ['comunidad_ajustes', 'comunidad_miembros', 'comunidad_posts', 'comunidad_comentarios', 'comunidad_reacciones', 'comunidad_reportes', 'comunidad_retos',
  'comunidad_votos', 'comunidad_animos', 'comunidad_comentario_reacciones', 'comunidad_bienvenidas', 'comunidad_companeros', 'comunidad_reto_equipos', 'comunidad_preguntas',
  // v0.72 (044): eventos, plantillas, atleta de la semana y moderación
  'comunidad_eventos', 'comunidad_evento_asistentes', 'comunidad_plantillas', 'comunidad_destacados', 'comunidad_moderacion',
  // (social, 053): duelos, intenciones, padrinos y los votos al compañero de la semana (el coach las lee enteras)
  'comunidad_duelos', 'comunidad_intenciones', 'comunidad_padrinos', 'comunidad_votos_semana',
  // (v0.209, 043) las publicaciones guardadas (las tuyas: las de cada atleta solo las ve él)
  'comunidad_guardados',
  // (114) las listas de espera de las quedadas y las propuestas de reto (el coach las lee enteras)
  'comunidad_evento_espera', 'comunidad_retos_propuestas'];
// (v0.133, 056) lo de carrera; (v0.228, 089) y la mañana siguiente; (1.0.5, 136) y las peticiones de un plan
const TABLAS_CARRERA = ['carrera_atleta', 'carrera_eventos', 'carrera_semanas', 'carrera_revisiones', 'carrera_recetas', 'carrera_mananas', 'carrera_peticiones'];
// (059) lo de YouTube: el canal del coach y lo que ve cada atleta
const TABLAS_YOUTUBE = ['youtube_canal', 'videos_vistos'];
// (060) los descansos: la novedad de la semana, la travesía y los apuntes vistos
const TABLAS_DESCANSOS = ['novedades', 'travesia_semanas', 'apuntes_vistos', 'travesia_perfil', 'travesia_dia', 'travesia_aullidos', 'travesia_liga', 'travesia_reto_equipo', 'travesia_fiesta', 'apuntes_semanas', 'apuntes_duelos'];
// (068) las frases del coach, con su voz (los audios van en su bucket; aquí, sus filas)
const TABLAS_SONIDO = ['voces_coach'];
// (v0.209) las que se quedaron fuera: el chat (fijados, silencios, listas de difusión y encuestas, 033 y 034), la
// privacidad leída (034), los umbrales de velocidad (039), las imágenes «a su medida» (080) y tus ajustes de la
// revisión, de Revisar, del panel de atletas y de «A quién escribir» (082 a 086). (Los silencios y las preferencias de
// avisos, las tuyas: las de cada atleta solo las ve él)
const TABLAS_209 = ['conversacion_fijado', 'chat_silencios', 'listas_difusion', 'listas_difusion_miembros', 'encuestas_chat', 'encuesta_votos',
  'privacidad_vista', 'preferencias_notificaciones', 'umbrales_velocidad', 'atletas_imagenes', 'revision_ajustes', 'revisar_apartados', 'atletas_panel', 'panel_ajustes', 'radar_ajustes'];

// (100) FBE Esencial: lo que quien va por su cuenta le cuenta a la app (su pregunta para el directo, «¿Cómo vamos?»); (103) lo
// que enciendes o escribes en tu panel (con su registro), a quién has escrito, por qué se van y lo que más se consulta
const TABLAS_ESENCIAL = ['esencial_notas', 'esencial_ajustes', 'esencial_ajustes_registro', 'esencial_contactos', 'esencial_bajas', 'esencial_consultas',
  // (105) el perfil del cuestionario de nutrición; (106) el historial de sus revisiones de cada 4 semanas
  'nutricion_perfiles', 'nutricion_revisiones',
  // (107) la lista de medicación que confirma cada atleta (para Pauta Activa; dato de salud); (108) sus pruebas físicas;
  // (109) sus molestias de fuera del check-in
  'medicacion_atleta', 'pruebas_fisicas', 'dolor_registros'];

// (119) lo leído de «Entrenar con cabeza»
const TABLAS_119 = ['conceptos_leidos'];

// (122) las series de referencia de cada atleta y el permiso que le pones a mano
const TABLAS_122 = ['series_referencia', 'referencia_permisos'];

// (123) lo que el árbol de FBE Esencial recuerda de cada atleta
const TABLAS_123 = ['esencial_arbol'];

// (126) el plan del año de cada atleta: sus fases y su fecha clave; (159) y de qué es esa fecha, con sus intentos y sus marcas
const TABLAS_126 = ['plan_fases', 'plan_fecha_clave', 'plan_pruebas'];

// (134) los votos de la pregunta del mes y las rachas compartidas (con quién y los toques de cada semana)
const TABLAS_134 = ['esencial_votos', 'rachas', 'rachas_miembros', 'rachas_toques'];

// Las que puede no tener aún una base (cobros, 020; comidas, 022; comunidad, 027; tareas, 030; el chat, 032; los
// vídeos, 035; la revisión semanal, 040…): sin ellas, la copia sale igual
// (155) el chat más como WhatsApp: los eventos del chat (con su respuesta) y tu aviso de ausencia
const TABLAS_155 = ['chat_eventos', 'coach_ausencia'];
export const TABLAS_OPCIONALES = ['cobros_atletas', 'pagos', 'recetas', 'recetas_atleta', 'comidas_atleta', 'menu_comidas', 'menu_dias', 'recetas_favoritas', 'guias', 'fichas_ejercicio', 'ejercicios_fichas', ...TABLAS_COMUNIDAD, 'tareas', 'tareas_plantillas',
  'comentario_reacciones', 'comentario_destacados', 'conversacion_estado', 'video_revisiones', 'tecnica_plantillas',
  'recordatorios_tecnica', 'frases_correccion', 'videos_modelo', 'video_autoevaluacion', 'revisiones_semanales', ...TABLAS_CARRERA, ...TABLAS_YOUTUBE, ...TABLAS_DESCANSOS, ...TABLAS_SONIDO, ...TABLAS_209, ...TABLAS_155, ...TABLAS_ESENCIAL, ...TABLAS_119, ...TABLAS_122, ...TABLAS_123, ...TABLAS_126, ...TABLAS_134];

// Tablas de una copia completa (todo lo que el coach puede leer, menos lo de FUERA_DE_COPIA)
export const TABLAS_COPIA = ['perfiles', 'atletas', 'invitaciones', 'consentimientos', 'ejercicios', 'bloques', 'semanas', 'sesiones',
  'sesion_ejercicios', 'series', 'pesos', 'checkins', 'molestias', 'notas_coach', 'medidas', 'marcas', 'objetivos',
  'archivos', 'comentarios', 'recursos', 'notas_ejercicio', 'respuestas_guardadas', 'avisos', 'habitos', 'registros_habito',
  'planes_nutricion', 'registros_nutricion', 'cuestionarios', 'preguntas_checkin', ...TABLAS_OPCIONALES];

// Lo que no va en la copia, a propósito (no son datos que haga falta recuperar, o no se pueden leer ni hace falta)
// (27/12/2026) «PURE»: solo lo leen las pruebas; sin la marca, viajaba en lo que descarga cada movil al abrir la app
export const FUERA_DE_COPIA = /* @__PURE__ */ Object.freeze({
  // (160) a propósito: son del atleta. Una copia tuya las guardaría aunque él las borre o te las quite
  apuntes_permiso: 'el permiso de cada atleta para apuntar su tensión y sus analíticas: es suyo, no va en tu copia',
  tension_tomas: 'la tensión que apunta cada atleta: es suya, no va en tu copia aunque te la enseñe',
  analiticas: 'las analíticas que apunta cada atleta: son suyas, no van en tu copia aunque te las enseñe',
  fbe_migraciones: 'qué migraciones tiene la base: es de la base, no de tus datos (Cuenta te avisa si falta alguna)',
  intentos_invitacion: 'los intentos fallidos de códigos de invitación: son para frenar a quien prueba códigos al azar',
  suscripciones_push: 'las direcciones de los avisos de cada móvil: cada móvil las vuelve a dar al abrir la app',
  notificaciones: 'la cola de avisos ya enviados o por enviar',
  solicitudes_borrado: 'las solicitudes de «Borrar mi cuenta»: al cerrarlas no queda nada de la persona, y una copia la devolvería',
  errores_app: 'los errores de la app: un registro técnico que se vacía solo',
  rendimiento_app: 'los tiempos de la app: un registro técnico que se vacía solo',
  presencia: 'quién está conectado ahora mismo',
  apple_suscripciones: '(133) las suscripciones de FBE Esencial compradas con Apple: las tiene Apple y la app las vuelve a pedir al abrirse',
  apple_tokens: '(134) el permiso de Entrar con Apple de cada cuenta: solo lo lee el servidor, para retirarlo al borrar la cuenta; Apple lo vuelve a dar al entrar',
  garmin_conexiones: '(161) el permiso de cada atleta en su Garmin: solo lo lee el servidor; tras restaurar la base, se vuelve a conectar',
  garmin_vueltas: '(161) quién está dando el permiso ahora mismo en Garmin: dura 15 minutos',
  garmin_envios: '(161) qué sesiones se han mandado a Garmin: al volver a conectar se mandan otra vez',
  garmin_ajustes: '(161) a quién le sale el reloj Garmin: se vuelve a abrir en Cuenta con un toque',
  garmin_adioses: '(161) permisos por retirar en Garmin de cuentas borradas: se vacía solo',
  stripe_suscripciones: '(137) las suscripciones de FBE Esencial pagadas en la web: las tiene Stripe y cada aviso suyo las vuelve a escribir',
  regalos: '(158) los regalos de FBE Esencial: los tiene Stripe',
  chat_cupos: 'el contador del límite de mensajes por minuto',
  comunidad_cupos: 'el contador del límite de publicaciones por minuto',
  travesia_envios: 'el registro de envíos de La travesía, solo para que no se repitan',
  reloj: 'el enlace del reloj de cada atleta: se vuelve a vincular desde el reloj',
  menu_fotos: 'las fotos de los platos: pesan mucho y se borran solas a los 30 días',
  animo_fijados: 'el rincón de ánimo de cada atleta: solo lo ve él, ni siquiera su coach',
  // (113) la comunidad a tu medida
  comunidad_bloqueos: 'a quién ha bloqueado cada atleta en el equipo: solo lo sabe él, ni siquiera su coach',
  comunidad_seguimientos: 'qué publicaciones sigue o ha dejado de seguir cada uno: sin ello, los avisos vuelven a ser los de siempre',
  comunidad_lecturas: 'quién ha visto cada aviso del coach: solo sirve para contarlos (y el coach solo ve los números)',
  // (114) la segunda tanda
  comunidad_silenciados: 'a quién ha silenciado cada atleta en el muro: solo lo sabe él, ni siquiera su coach',
  comunidad_amitambien: 'quién ha marcado «A mí también» en cada pregunta: solo sirve para contarlas (el coach ve cuántas)',
  // (141) lo de la comunidad del 19/12: el coach no lo lee directamente (va por funciones), así que una copia normal lo traería vacío
  comunidad_retos_amigos: 'los retos entre amigos: pequeños y de pocas semanas, los montan los atletas entre ellos (el coach no los lee)',
  comunidad_retos_amigos_miembros: 'quién está en cada reto entre amigos: va con su reto, que tampoco va en la copia',
  comunidad_seguidos: 'a quién sigue de cerca cada atleta («Mis personas»): solo lo sabe él, ni siquiera su coach',
  comunidad_competiciones: 'las competiciones que apunta cada atleta para el equipo: las pone y las quita él (el coach no las lee aparte)',
  comunidad_competicion_suerte: 'quién ha deseado suerte en cada competición: solo sirve para contarlas',
  comunidad_servido: 'quién ha marcado «Me ha servido» en cada respuesta: solo sirve para contarlas',
  comunidad_video_propuestas: 'las propuestas del coach de compartir un vídeo en el equipo: solo sirven mientras el atleta contesta',
  // (142) el amigo invisible de ánimos: va por funciones (el coach solo ve recuentos), así que una copia normal lo traería vacío
  comunidad_amigo_rondas: 'los amigos invisibles de ánimos que organiza el coach: duran una semana y solo sirven mientras se juegan',
  comunidad_amigo_apuntados: 'quién se apunta a cada amigo invisible: va con su ronda, que tampoco va en la copia',
  comunidad_amigo_parejas: 'a quién anima cada uno en el amigo invisible: es secreto (ni el coach lo ve)',
  comunidad_amigo_animos: 'los ánimos secretos del amigo invisible: llegan sin el nombre de quien los manda (ni el coach los lee)',
  comunidad_dia_preguntas: 'las preguntas del día que pone el coach para un día concreto: solo sirven ese día',
  comunidad_dia_respuestas: 'las respuestas de una línea a la pregunta del día: son de cada atleta (van en «Descargar mis datos») y solo sirven ese día',
  comunidad_gracias: 'las gracias públicas entre los del equipo: se ven dos semanas y son de quien las da (van en «Descargar mis datos»)',
  comunidad_pulso: 'los recuentos del pulso del equipo (cuántos contestaron 1, 2, 3, 4 y 5 cada mes): anónimos, sin nada de nadie',
  comunidad_pulso_hecho: 'quién ha contestado ya el pulso de cada mes (no qué contestó): solo sirve para no contestar dos veces',
  // (145) los mensajes por el camino y los clubes van por funciones (cada atleta ve solo lo que ha abierto), así que una copia normal los traería vacíos
  comunidad_reto_mensajes: 'los mensajes del coach dentro de un reto (al 25, al 50 y al 75 %): van con su reto y solo sirven mientras dura',
  comunidad_clubes: 'los clubes de hitos que crea el coach: se vuelven a crear en un momento',
  comunidad_club_miembros: 'quién ha dicho que lo ha conseguido en cada club propio: es de cada atleta (va en «Descargar mis datos»)',
  // (146) si cada uno quiere salir con su nombre en la orla de su grupo: va por funciones
  esencial_orla: 'si cada atleta de FBE Esencial quiere salir con su nombre en la orla de su grupo: lo elige él (va en «Descargar mis datos»)',
  // (147) las quedadas de verdad: van por funciones
  comunidad_evento_codigos: 'el código de cada quedada para confirmar que se estuvo: solo sirve unas horas',
  comunidad_evento_presentes: 'quién confirmó con el código que estuvo en cada quedada: es de cada atleta (va en «Descargar mis datos»)',
  comunidad_evento_intentos: 'cuántas veces ha fallado alguien el código de una quedada: solo sirve para no adivinarlo',
  comunidad_semana_elegida: 'la guía y la receta de la semana del equipo: las elige el coach y se cambian cada semana',
  comunidad_compromisos: 'los compromisos que cada uno hace en el equipo: van en «Descargar mis datos» de cada uno y se borran al salir',
  comunidad_compromiso_animos: 'quién anima el compromiso de quién: van en «Descargar mis datos» de cada uno',
  comunidad_pareja_apuntados: 'quién se ha apuntado a la pareja del mes: va en «Descargar mis datos» de cada uno',
  comunidad_parejas_mes: 'las parejas del mes (solo las ve cada uno, la suya): van en «Descargar mis datos» de cada uno',
  comunidad_capsulas: 'la cápsula del tiempo de cada uno: solo la lee quien la escribe; va en su «Descargar mis datos»',
  comunidad_juntos: 'los «a la vez» de hoy (se borran a los dos días): van en «Descargar mis datos» de cada uno',
  comunidad_juntos_miembros: 'quién se suma a cada «a la vez»: va en «Descargar mis datos» de cada uno',
  comunidad_juntos_choques: 'los choques de mano entre series (se borran con su «a la vez»): cuántos, en «Descargar mis datos»',
  comunidad_invitados: 'las invitaciones de una semana (se borran a los 30 días de terminar): van en «Descargar mis datos» de quien invita',
  comunidad_ayudantes: 'quiénes son los ayudantes del equipo (lo pone el coach): va en «Descargar mis datos» de cada uno',
  comunidad_ayudante_ocultos: 'lo que ha ocultado cada ayudante (para que solo un ayudante o el coach lo vuelvan a mostrar)',
  comunidad_ayudante_acciones: 'lo que hace cada ayudante, para el coach (90 días): va en «Descargar mis datos» de cada ayudante',
  avisos_quitar: '(153) los avisos de un chat ya leído que hay que quitar de los iPhone: una cola técnica que se vacía sola',
});
