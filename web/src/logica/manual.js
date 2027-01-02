// (Manual de la app, 14/12/2026, noche) Lo que pidió Pelayo a las 22:53: «un manual de instrucciones de la app […] tiene
// demasiadas funcionalidades y tiene que haber un sitio con imágenes donde las explique y enseñe cómo usarlas».
// Capítulos con su portada (man-<capítulo>, 16:9) y fichas: cada ficha explica una cosa en dos a cuatro pasos, con su
// ilustración (man-<capítulo>-<ficha>, 1:1; mientras no llega, la de reserva, que ya está en la app) y una captura real de
// la pantalla, sacada de la demo (manual-cap-<capítulo>-<ficha>; scripts/manual-capturas.mjs).
//   si: a quién le sale (sin «si», a todos): 'app' (solo en la app de iPhone), 'coach' (con coach: no va por su cuenta),
//       'propio' (va por su cuenta, FBE Esencial), 'entreno' (le llevan el entrenamiento), 'comida' (le llevan la
//       nutrición), 'equipo' (con la comunidad abierta), 'app104' (la app de iPhone 1.0.4 en adelante: lo que llega con
//       ella, como la carrera al reloj o compartir desde Fotos)
//   ir: la pestaña a la que lleva «Ir allí» (si la tiene)
// Textos aprobados por Pelayo el 15/12/2026 (doc del proyecto «claude/manual-textos.md»); publicado desde la v0.326.
export { MANUAL_PUBLICADO, verManual, rutaManual } from './manual-ruta.js';

export const MANUAL = [
  {
    id: 'empezar', titulo: 'Primeros pasos', entrada: 'Lo básico para moverte por la app.', res: 'guia-empieza',
    fichas: [
      { id: 'instalar', titulo: 'Tenla en tu pantalla de inicio', res: 'nat-accesos-icono', pasos: [
        'En el iPhone, descarga FBE Equipo del App Store y entra con tu cuenta.',
        'Si prefieres el navegador: en el iPhone, ábrela en Safari, toca Compartir y «Añadir a pantalla de inicio»; en Android, en Chrome, toca el menú ⋮ y «Instalar aplicación».',
        'Se abre a pantalla completa, como cualquier otra app.',
      ] },
      { id: 'entrar', titulo: 'Entrar con tu cuenta', res: 'nat-face-id', pasos: [
        'La primera vez, toca «Activa tu cuenta» y escribe el código de invitación que te ha dado tu coach (FBE-XXXXX-XXXXX).',
        'Pon tus datos y elige una contraseña.',
        'Las siguientes veces, «Entrar» con tu correo y tu contraseña.',
      ] },
      { id: 'barra', titulo: 'Dónde está cada cosa', res: 'vacio-destacados', cap: true, pasos: [
        'Abajo tienes las secciones que más usas, empezando por Hoy. Salen las de lo que llevas con tu coach.',
        'En «Más» está el resto: el check-in, Aprende, el equipo, tu perfil y lo que no quepa abajo.',
        'Tu perfil también se abre tocando tu foto, arriba.',
      ] },
      { id: 'buscar', titulo: 'Buscar en la app', res: 'vacio-buscar', cap: true, pasos: [
        'Toca «Más» y luego «Buscar en la app».',
        'Escribe lo que buscas: una sesión, un ejercicio, una receta, una guía o un ajuste.',
        'Toca el resultado para ir directo.',
      ] },
    ],
  },
  {
    id: 'hoy', titulo: 'Hoy', entrada: 'Lo que te toca hoy, de un vistazo.', res: 'bienvenida-manana', ir: 'hoy',
    fichas: [
      { id: 'dia', titulo: 'Tu día', res: 'vacio-tareas', cap: true, ir: 'hoy', pasos: [
        'En Hoy, «Tu día» es la lista de lo que te toca: la sesión, el peso, los hábitos, la comida…',
        'Toca una fila para hacerla; al terminarla, se marca como hecha.',
        'Con todo hecho, verás «Día redondo».',
      ] },
      { id: 'sesion', titulo: 'Tu sesión de hoy', res: 'sesion-fullbody', cap: true, ir: 'hoy', si: 'entreno', pasos: [
        'La tarjeta de arriba te dice qué sesión toca, cuánto dura y cuántos ejercicios tiene.',
        'Toca «Empezar» para abrirla.',
        'Si un día no hay sesión, la tarjeta te lo dice: hoy descansas.',
      ] },
      { id: 'llegas', titulo: '¿Cómo llegas hoy?', res: 'bienvenida-tarde', si: 'propio', ir: 'hoy', pasos: [
        'Antes de la sesión, toca una de las tres caras.',
        'Si quieres, añade las horas que has dormido y si tienes agujetas fuertes en lo de hoy.',
        'La app te propone cómo hacer la sesión; tú eliges «Hacerlo así» o «Entrenar normal».',
      ] },
      { id: 'marcar', titulo: 'Hábitos y suplementos', res: 'protocolo-suplementos', ir: 'hoy', pasos: [
        'Tus hábitos y tus suplementos de hoy salen en «Tu día».',
        'Tócalos para marcarlos como hechos.',
        'En el iPhone también puedes marcarlos desde el widget o desde el aviso, sin abrir la app.',
      ] },
    ],
  },
  {
    id: 'sesion', titulo: 'Entrenar', entrada: 'Cómo apuntar tu sesión, serie a serie.', res: 'sesion-pierna', si: 'entreno',
    fichas: [
      { id: 'empezar', titulo: 'Empezar la sesión', res: 'celebra-primera', cap: true, pasos: [
        'Abre la sesión desde Hoy o desde Semana y toca «Empezar sesión».',
        'Arriba ves el ejercicio que toca y, debajo, sus series con lo que te propone la app.',
        'Los colores de los discos marcan la prioridad: rojo, obligatorio; azul, muy importante; amarillo, accesorio; verde, prescindible.',
      ] },
      { id: 'apuntar', titulo: 'Apuntar una serie', res: 'herr-metronomo', cap: true, pasos: [
        'Los kilos y las repeticiones ya vienen con lo que te propone la app.',
        'Cámbialos si hace falta, con − y + o escribiéndolos.',
        'Marca la serie como hecha: se guarda y empieza el descanso.',
      ] },
      { id: 'esfuerzo', titulo: 'El esfuerzo (RPE y RIR)', res: 'protocolo-fuerza-recamara', pasos: [
        'Si tu coach te pauta el esfuerzo, apúntalo en cada serie.',
        'El RPE va del 1 al 10: 10 es no poder hacer ni una más. El RIR son las repeticiones que te quedaban en recámara.',
        'RPE 8 es dejar unas 2 en recámara (RIR 2); RPE 9, una (RIR 1).',
      ] },
      { id: 'descanso', titulo: 'El descanso', res: 'protocolo-fuerza-descanso', pasos: [
        'Al marcar una serie empieza la cuenta atrás del descanso.',
        'Puedes sumar 30 segundos o saltarlo.',
        'En el iPhone, la cuenta atrás sigue en la pantalla bloqueada y en el Apple Watch.',
      ] },
      { id: 'cambiar', titulo: 'Si la máquina está ocupada', res: 'herr-comparar', pasos: [
        'Abre el ejercicio y toca «Cambiar».',
        'Verás las alternativas equivalentes que acepta tu coach.',
        'Lo que apuntes queda a nombre de la alternativa: tu historial no se mezcla y tu coach ve el cambio.',
      ] },
      { id: 'aproximacion', titulo: 'Las series de aproximación', res: 'protocolo-fuerza-rampa', pasos: [
        'Son el calentamiento antes de las series de trabajo: subes poco a poco, con pocas repeticiones.',
        'En los básicos, toca «Aproximación» en el ejercicio para ver las cargas y los discos.',
        'No hace falta apuntarlas.',
      ] },
      { id: 'terminar', titulo: 'Terminar la sesión', res: 'celebra-semana', pasos: [
        'Cuando acabes, toca «Terminar sesión».',
        'Si quieres, deja una nota para tu coach.',
        'Verás el resumen de lo que has hecho, con tus récords si los hay.',
      ] },
      { id: 'sinred', titulo: 'Sin cobertura en el gimnasio', res: 'vacio-espera', pasos: [
        'Sigue apuntando como siempre: las series se guardan en el móvil.',
        'Se envían solas cuando vuelve la conexión.',
        'Una banda naranja te avisa de cuántas quedan por enviar.',
      ] },
    ],
  },
  {
    id: 'tecnica', titulo: 'Tus vídeos de técnica', entrada: 'Para que tu coach vea cómo haces cada ejercicio.', res: 'herr-camara', si: 'entreno',
    fichas: [
      { id: 'grabar', titulo: 'Grabar la serie', res: 'herr-camara', si: 'coach', pasos: [
        'En el ejercicio, toca «Vídeo para tu coach».',
        'Con «Grabar con guía», la app cuenta hacia atrás y para sola.',
        'Graba solo la serie, de lado y con el cuerpo entero en el plano: unos 30 segundos bastan.',
      ] },
      { id: 'enviar', titulo: 'Enviarlo a tu coach', res: 'nat-subida-fondo', si: 'coach', pasos: [
        'Recorta el vídeo si te sobra el principio o el final y envíalo.',
        'Se sube solo, aunque salgas de la app.',
        'Tu coach lo ve y te contesta en el mismo vídeo.',
      ] },
      { id: 'correccion', titulo: 'La corrección de tu coach', res: 'herr-comparar', si: 'coach', pasos: [
        'Tu coach te contesta en el mismo vídeo, con sus marcas encima.',
        'En Perfil, «Lo que te ha corregido tu coach» junta sus correcciones, ejercicio a ejercicio.',
      ] },
      { id: 'que-grabar', ilu: 'man-tecnica-correccion', titulo: 'Qué grabar', res: 'herr-camara', si: 'coach', pasos: [
        'Antes de empezar una sesión verás «Hoy graba», con los ejercicios que tu coach quiere volver a ver.',
        'Lo que ya haces bien no hace falta que lo grabes cada semana.',
        'En Progreso, «Mi técnica» te dice qué haces ya bien y qué queda por corregir.',
      ] },
      { id: 'lenta', titulo: 'A cámara lenta', res: 'nat-camara-lenta', si: ['app', 'coach'], pasos: [
        'En «Grabar con guía», toca «Cámara lenta del iPhone».',
        'Graba a 240 fotogramas por segundo (o lo que dé tu iPhone) y tu coach lo abre a cámara lenta.',
      ] },
    ],
  },
  {
    id: 'semana', titulo: 'Tu semana y tu plan', entrada: 'Qué toca esta semana y qué día haces cada sesión.', res: 'semana-1', ir: 'semana', si: 'entreno',
    fichas: [
      { id: 'ver', titulo: 'Tu semana', res: 'semana-2', cap: true, ir: 'semana', pasos: [
        'En Semana ves las sesiones de esta semana y las que ya has hecho.',
        'Toca una sesión para ver sus ejercicios o empezarla.',
      ] },
      { id: 'mover', titulo: 'Qué día haces cada sesión', res: 'semana-3', ir: 'semana', pasos: [
        'En tu plan de la semana, toca una sesión de la tira para cambiarle el día.',
        'Elige el día o déjala sin día fijo.',
        'Si quieres, añádelo a tu calendario y te avisa a tu hora.',
      ] },
      { id: 'bloque', titulo: 'Tu bloque', res: 'celebra-bloque', ir: 'semana', pasos: [
        'Tu entrenamiento va por bloques de varias semanas, cada uno con su objetivo.',
        'En Semana ves en qué semana del bloque vas y las que vienen.',
        'Las semanas de descarga llevan algo menos de carga para recuperar.',
      ] },
    ],
  },
  {
    id: 'checkin', titulo: 'El check-in', entrada: 'Tu repaso de la semana, en un minuto.', res: 'checkin-inicio', ir: 'checkin',
    fichas: [
      { id: 'cuando', titulo: 'Cuándo se hace', res: 'checkin-medidas', pasos: [
        'Una vez por semana, mejor el domingo o el lunes, sobre la semana que acaba.',
        'Pésate en ayunas, después de ir al baño.',
        'Si notas una molestia fuerte o que no mejora, no esperes al check-in: avisa a tu coach.',
      ] },
      { id: 'corto', ilu: 'man-checkin-cuando', titulo: 'El corto y el completo', res: 'checkin-inicio', si: 'coach', pasos: [
        'Al acabar la última sesión de la semana te sale el corto: energía, recuperación y si te ha molestado algo.',
        'Una vez al mes toca el completo, con el sueño, la motivación y alguna medida.',
        'Si una semana quieres contar más, entra en el check-in y toca «Hacer el completo».',
      ] },
      { id: 'medidas', ilu: 'man-checkin-fotos', titulo: 'Tu peso y tus medidas', res: 'checkin-medidas', pasos: [
        'El check-in empieza por tu peso de hoy, en ayunas.',
        'Si tu coach te las pide, apunta también tus medidas, como la cintura.',
      ] },
      { id: 'responder', titulo: 'Responder', res: 'checkin-descanso', cap: true, ir: 'checkin', pasos: [
        'Va de una pregunta en una: con una respuesta, pasa sola a la siguiente.',
        'Puedes saltar una pregunta con «Siguiente».',
        'Al final, «Repasa y envía»: toca cualquier respuesta para cambiarla.',
      ] },
      { id: 'igual', titulo: 'Igual que la semana pasada', res: 'checkin-enviado', pasos: [
        'Si tu semana ha sido parecida, «Igual que la semana pasada» rellena las respuestas de la anterior.',
        'Cambia solo lo que sea distinto y envíalo.',
      ] },
      { id: 'hablar', titulo: 'Contestar hablando', res: 'ia-checkin-voz', si: 'app', pasos: [
        'En el iPhone, toca «Contestar hablando» y cuéntalo con tus palabras.',
        'Se rellenan las respuestas y las repasas antes de enviarlas. Lo que dices no se guarda.',
      ] },
    ],
  },
  {
    id: 'comida', titulo: 'Tu comida', entrada: 'Tu menú, lo que comes y tus recetas.', res: 'checkin-alimentacion', ir: 'comidas', si: 'comida',
    fichas: [
      { id: 'menu', titulo: 'Tu menú de hoy', res: 'receta-encaja', cap: true, ir: 'comidas', pasos: [
        'En Comidas ves tu menú del día, comida a comida.',
        'Cuando te la comas, toca «Ya la he comido».',
      ] },
      { id: 'apuntar', titulo: 'Apuntar lo que comes', res: 'receta-ensalada', ir: 'comidas', pasos: [
        'En Comidas, en la comida que toca, añade lo que has comido.',
        'Busca el alimento por su nombre o elígelo de «Alimentos básicos».',
        'Pon los gramos y guárdalo.',
      ] },
      { id: 'escaner', titulo: 'Apuntar un envase', res: 'ia-con-tus-palabras', pasos: [
        'Al buscar un alimento, toca «Escanear el código» y apunta al código de barras con la cámara.',
        'En el iPhone, «Leer la etiqueta» saca los valores de la tabla del envase.',
        'Revisa los gramos y guárdalo.',
      ] },
      { id: 'recetario', titulo: 'El recetario', res: 'receta-pasta', pasos: [
        'Las recetas del equipo, con sus cantidades y sus pasos.',
        'Búscalas por su nombre o por el tipo de comida.',
        'En el iPhone, «¿Qué ceno?» te propone tres que encajan con lo que te queda hoy.',
      ] },
      { id: 'compra', titulo: 'La lista de la compra', res: 'protocolo-comida-real', pasos: [
        'Con el menú de la semana, la app junta en la lista de la compra lo que necesitas.',
        'Añade lo que falte («café, papel de cocina…») y cópiala para llevarla donde quieras.',
      ] },
    ],
  },
  {
    id: 'progreso', titulo: 'Tu progreso', entrada: 'Tus récords, tu peso, tus fotos y lo que llega de Salud.', res: 'progreso-resumen', ir: 'progreso',
    fichas: [
      { id: 'records', titulo: 'Récords y gráficas', res: 'progreso-fuerza', cap: true, ir: 'progreso', si: 'entreno', pasos: [
        'En Progreso ves tus récords y cómo evoluciona cada ejercicio.',
        'Toca un ejercicio para ver su ficha: sus gráficas, sus récords y su historial.',
      ] },
      { id: 'peso', titulo: 'Tu peso y tus medidas', res: 'progreso-cuerpo', ir: 'progreso', pasos: [
        'Tu peso y tus medidas, semana a semana, con su gráfica.',
        'Los apuntas en el check-in o desde «Tu día».',
      ] },
      { id: 'fotos', titulo: 'Tus fotos', res: 'vacio-fotos', ir: 'progreso', pasos: [
        'Guarda tus fotos de progreso con su fecha: de frente, de perfil y de espalda.',
        'Compara dos fechas, «Antes» y «Después», lado a lado o con el deslizador.',
      ] },
      { id: 'salud', titulo: 'Lo que llega de Salud', res: 'salud-conexion', si: 'app', pasos: [
        'Conecta Salud del iPhone para que tus pasos, tu sueño y tu pulso en reposo lleguen solos.',
        'Los ves en tu tabla de Salud y, si tienes coach, también los ve él.',
      ] },
    ],
  },
  {
    id: 'mensajes', titulo: 'Mensajes con tu coach', entrada: 'Para todo lo que no es de una sesión concreta.', res: 'vacio-mensajes', ir: 'mensajes', si: 'coach',
    fichas: [
      { id: 'escribir', titulo: 'Dónde escribir', res: 'vacio-mensajes', cap: true, ir: 'mensajes', pasos: [
        'Si es sobre una sesión, escríbelo en la propia sesión, en «Comentarios con tu coach»; si es del check-in, en el check-in.',
        'Para todo lo demás (un viaje, una molestia, una duda), en Mensajes.',
        'Le llega al momento y te contesta ahí.',
      ] },
      { id: 'voz', titulo: 'Las notas de voz', res: 'vacio-notas-voz', ir: 'mensajes', pasos: [
        'Puedes mandarle una nota de voz en lugar de escribir.',
        'En el iPhone, las notas de voz que recibes se pueden pasar a texto.',
      ] },
      { id: 'adjuntar', titulo: 'Fotos, vídeos y documentos', res: 'vacio-documentos', ir: 'mensajes', pasos: [
        'Toca «Adjuntar» y elige fotos, vídeos o documentos.',
        'Le llegan en el mismo chat, con lo que le escribas.',
      ] },
    ],
  },
  {
    id: 'equipo', titulo: 'El equipo', entrada: 'El muro de los atletas de FBE.', res: 'equipo-manada', ir: 'equipo', si: 'equipo',
    fichas: [
      { id: 'muro', titulo: 'El muro', res: 'vacio-comunidad', cap: true, ir: 'equipo', pasos: [
        'Lo que comparten los atletas del equipo: entrenos, logros y preguntas.',
        'Reacciona o comenta, como en cualquier red.',
      ] },
      { id: 'retos', titulo: 'Los retos', res: 'equipo-reto', ir: 'equipo', pasos: [
        'Apúntate a los retos del equipo y mira cómo vas.',
        'Cada reto tiene su meta y su fecha.',
      ] },
      { id: 'ranking', titulo: 'El ranking y tu privacidad', res: 'vacio-ranking', ir: 'equipo', pasos: [
        'El ranking del equipo cuenta cuánto entrena cada uno.',
        'Si no quieres salir, activa «No salir en el ranking».',
      ] },
    ],
  },
  {
    id: 'aprende', titulo: 'Aprende y protocolos', entrada: 'Guías, técnica y hábitos con evidencia.', res: 'guia-entrenar', ir: 'aprende',
    fichas: [
      { id: 'guias', titulo: 'Las guías', res: 'guia-mas', cap: true, ir: 'aprende', pasos: [
        'En Aprende, guías por grupo muscular y la técnica de cada ejercicio.',
        'Busca dentro de las guías lo que quieras saber.',
      ] },
      { id: 'apuntes', titulo: 'Tus apuntes', res: 'vacio-guardado', ir: 'hoy', pasos: [
        'En Hoy, «Tus apuntes» te trae el apunte de hoy: medio minuto para aprender algo.',
        'Con «Repasar» vuelves a lo que toca repasar, para que no se olvide.',
        'Al final de cada bloque, un examen corto.',
      ] },
      { id: 'escuchar', titulo: 'Escuchar en vez de leer', res: 'nat-escuchar', si: 'app', pasos: [
        'Toca «Escuchar la guía» y la lee la voz de tu iPhone.',
        'Sigue sonando con el móvil bloqueado.',
      ] },
      { id: 'protocolos', titulo: 'Los protocolos', res: 'protocolos', ir: 'protocolos', pasos: [
        'Sueño, luz, estrés y más: hábitos con evidencia, paso a paso.',
        'Algunos son guiados: respirar, meditar o moverte, con la app marcando el ritmo.',
      ] },
    ],
  },
  {
    id: 'iphone', titulo: 'Tu iPhone y tu reloj', entrada: 'Lo que hace la app con tu iPhone y tu Apple Watch.', res: 'nat-anillos', si: 'app',
    fichas: [
      { id: 'widgets', titulo: 'Los widgets', res: 'nat-widgets-instante', pasos: [
        'Mantén pulsada la pantalla de inicio, toca + y busca FBE Equipo.',
        'Elige «Hoy», «Lo de hoy», «Tu semana», «Menú de hoy» o «Cómo llegas hoy».',
        'Desde el widget puedes marcar lo de hoy sin abrir la app.',
      ] },
      { id: 'bloqueada', titulo: 'En la pantalla bloqueada', res: 'nat-hecha-fuera', pasos: [
        'Durante la sesión, la pantalla bloqueada y la isla enseñan la serie que toca y el descanso.',
        'Toca «Hecha» para apuntarla sin abrir la app.',
        'Con «La sesión de hoy en la pantalla bloqueada» activado, también sale por la mañana con «Empezar».',
      ] },
      { id: 'reloj', titulo: 'El Apple Watch', res: 'nat-reloj-solo', pasos: [
        'Al empezar la sesión en el iPhone, el reloj se abre solo y mide tu pulso.',
        'Apunta la serie con la corona y «Hecha»; el descanso empieza solo.',
        'Sin el iPhone cerca, el reloj sigue: las series pasan a tu sesión al volver.',
      ] },
      { id: 'grabar', titulo: 'Grabar con el iPhone bloqueado', res: 'nat-camara-bloqueada', si: 'coach', pasos: [
        'Añade «Grabar la serie» a la pantalla bloqueada, al Centro de control o al botón de Acción (iOS 18).',
        'Abre la cámara lenta sin desbloquear.',
        'Al abrir la app, tus vídeos te esperan para enviárselos a tu coach.',
      ] },
      { id: 'siri', titulo: 'Siri y los atajos', res: 'ia-siri', pasos: [
        'Pídele a Siri tu proteína de hoy, apuntar tu peso o empezar un descanso.',
        'Mantén pulsado el icono de la app para ir directo a lo que más usas.',
      ] },
      { id: 'salud', titulo: 'Salud y los anillos', res: 'nat-escribir-salud', pasos: [
        'En Ajustes → «Tu iPhone y tu reloj» eliges qué va a Salud: tus sesiones, tus calorías, tu proteína y tu ánimo.',
        'Con «Tus sesiones en los anillos», tu sesión cuenta para los anillos.',
      ] },
      { id: 'faceid', titulo: 'Bloquear con Face ID', res: 'nat-face-id', pasos: [
        'En Ajustes → «Tu iPhone y tu reloj», activa «Pedir Face ID».',
        'Al volver a la app te lo pide; mientras está cerrada, no se ve nada de dentro.',
      ] },
      // (1.0.4, 15/12/2026) lo de la 1.0.4: solo a quien tiene esa app (si: 'app104'). Textos aprobados por Pelayo el 15/12 a
      // las 10:26 (doc «claude/tanda-1-0-4-textos.md»); sus ilustraciones, las nat-* de esa mañana
      { id: 'carrera-reloj', titulo: 'Tu salida de carrera, al reloj', ilu: 'nat-carrera-reloj', res: 'nat-reloj-solo', si: 'app104', pasos: [
        'Abre la salida en Carrera y toca «Mandarla al Apple Watch».',
        'En el reloj, abre Entreno: la tienes arriba, con sus tramos y tus zonas.',
      ] },
      { id: 'zonas', titulo: 'Tus zonas en cada cardio', ilu: 'nat-zonas-pulso', res: 'salud-vo2', si: 'app104', pasos: [
        'Al terminar un cardio, toca «Traer de Salud» y elige el entreno.',
        'Debajo ves el tiempo en cada zona, con tus zonas de carrera o con las de Salud.',
      ] },
      { id: 'musica', titulo: 'Tu música de Apple Music', ilu: 'nat-musica', res: 'nat-escuchar', si: 'app104', pasos: [
        'En la sesión, toca «Tu música» y luego «Conectar Apple Music».',
        'Elige una de tus listas; si quieres, que empiece sola al empezar la sesión.',
        'Pausa o pasa de canción desde la sesión o desde la pantalla bloqueada.',
      ] },
      { id: 'compartir', titulo: 'Compartir desde Fotos', ilu: 'nat-compartir-fotos', res: 'nat-subida-fondo', si: ['app104', 'coach'], pasos: [
        'En Fotos, elige la foto o el vídeo y toca Compartir → FBE Equipo.',
        'Abre la app: lo tienes listo para enviárselo a tu coach.',
      ] },
    ],
  },
  {
    id: 'ajustes', titulo: 'Tu perfil y tus ajustes', entrada: 'Tu cuenta, tus avisos y cómo quieres ver la app.', res: 'perfil-estudio', ir: 'perfil',
    fichas: [
      { id: 'perfil', titulo: 'Tu perfil', res: 'perfil-montana', cap: true, ir: 'perfil', pasos: [
        'Tócalo desde tu foto, arriba.',
        'En «Lo tuyo» eliges cómo quieres que te llamemos, tu porqué, tus ejercicios, tu música y tu cumpleaños.',
      ] },
      { id: 'avisos', titulo: 'Los avisos', res: 'protocolos-recordatorio', ir: 'perfil', pasos: [
        'En Perfil → Ajustes → Notificaciones, toca «Activar» y acepta el permiso.',
        'Elige qué te llega y a qué hora.',
        'Nunca llevan tus datos de salud ni el texto de los mensajes.',
      ] },
      { id: 'apariencia', titulo: 'Tema, letra y sonido', res: 'perfil-estrellas', ir: 'perfil', pasos: [
        'En Perfil → Ajustes eliges el tema (claro, oscuro o el del móvil), el tamaño de la letra y la unidad de las cargas.',
        'Ahí también están el sonido y la vibración.',
      ] },
      { id: 'datos', titulo: 'Tus datos y tu privacidad', res: 'vacio-guardado', ir: 'perfil', pasos: [
        'Tus datos los ves tú y tu coach.',
        'En Perfil → Ajustes puedes leer la política de privacidad y «Descargar mis datos».',
      ] },
    ],
  },
];

// ¿Le sale esta ficha (o este capítulo) a esta persona? q: { app, coach, propio, entreno, comida, equipo, todo }
export function sale(x, q = {}) {
  if (q.todo || !x?.si) return true;
  if (Array.isArray(x.si)) return x.si.every((si) => sale({ si }, q));
  if (x.si === 'app') return !!q.app;
  if (x.si === 'coach') return !q.propio;
  if (x.si === 'propio') return !!q.propio;
  if (x.si === 'entreno') return q.entreno !== false;
  if (x.si === 'comida') return !!q.comida;
  if (x.si === 'equipo') return !!q.equipo;
  if (x.si === 'app104') return !!q.app104;
  return true;
}

// (15/12/2026) Para quien va por su cuenta (FBE Esencial no tiene coach): las frases que hablan de «tu coach», dichas sin
// él (aprobadas por Pelayo el 15/12/2026 a las 11:54; doc «claude/esencial-app-store-textos.md»; MANUAL_ESENCIAL en
// manual-ruta.js). Cada frase de la izquierda tiene que seguir en el manual (lo comprueba test/manual.test.mjs).
export const MANUAL_SIN_COACH = [
  ['el código de invitación que te ha dado tu coach (FBE-XXXXX-XXXXX)', 'el código de tu invitación (FBE-XXXXX-XXXXX)'],
  ['Salen las de lo que llevas con tu coach.', 'Salen las de lo que tienes en tu plan.'],
  ['Si tu coach te pauta el esfuerzo, apúntalo en cada serie.', 'Si tu plan te pide el esfuerzo, apúntalo en cada serie.'],
  ['Verás las alternativas equivalentes que acepta tu coach.', 'Verás las alternativas equivalentes de ese ejercicio.'],
  ['tu historial no se mezcla y tu coach ve el cambio.', 'tu historial no se mezcla.'],
  ['Si quieres, deja una nota para tu coach.', 'Si quieres, deja una nota.'],
  ['no esperes al check-in: avisa a tu coach.', 'no esperes al check-in: apúntala en tus molestias.'],
  ['Si tu coach te las pide, apunta también tus medidas, como la cintura.', 'Si quieres, apunta también tus medidas, como la cintura.'],
  ['Tus datos los ves tú y tu coach.', 'Tus datos los ves tú y Pelayo.'],
];
export const sinCoach = (t) => MANUAL_SIN_COACH.reduce((x, [a, b]) => x.split(a).join(b), String(t ?? ''));

// Los capítulos que le salen, cada uno con sus fichas (sin capítulos vacíos)
export function manualDe(q = {}) {
  const caps = MANUAL.filter((c) => sale(c, q)).map((c) => ({ ...c, fichas: c.fichas.filter((f) => sale(f, q)) })).filter((c) => c.fichas.length);
  if (!q.propio || q.todo) return caps;
  return caps.map((c) => ({ ...c, entrada: sinCoach(c.entrada), fichas: c.fichas.map((f) => ({ ...f, pasos: f.pasos.map(sinCoach) })) }));
}

// Para «Buscar en la app»: una línea por ficha, con su capítulo y sus pasos para buscar dentro
export function fichasParaBuscar(q = {}) {
  return manualDe(q).flatMap((c) => c.fichas.map((f) => ({ id: `${c.id}/${f.id}`, titulo: f.titulo, detalle: c.titulo, mas: f.pasos.join(' ') })));
}

// Los nombres de su ilustración y de su captura (armados con join: con una plantilla de texto, la construcción creería que las clases
// man-* se arman en el código y dejaría sus estilos en el CSS común)
export const iluCapitulo = (c) => ['man', c.id].join('-');
export const iluFicha = (c, f) => f.ilu || ['man', c.id, f.id].join('-');
export const capturaFicha = (c, f) => ['manual-cap', c.id, f.id].join('-');
