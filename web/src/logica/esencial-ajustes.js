// FBE Esencial (tanda 8, v0.249): «Tu panel: lo apagado, en tu mano». Lógica pura del panel del coach: lo que está apagado
// esperando su visto bueno (con su interruptor, su texto editable y «probarlo en una cuenta»), el registro de lo que cambia,
// «Tal cual», la curva del piloto, los candidatos a un programa con seguimiento, lo que ha hecho la app esta semana,
// Stripe frente a la app, la hoja de cálculo del piloto y el tope de avisos.
import { APAGADO, PENDIENTES, RESPUESTAS, LECCIONES_MOMENTO, CATEGORIAS, MOTIVOS_BAJA } from './esencial-respuestas.js';
import { NOTAS_LUNES, DIA_A_DIA } from './esencial-cerca.js';
import { LISTON_ESENCIAL } from './esencial-piloto.js';
import { RESPUESTAS_COMIDA, HOJAS_COMIDA, LECCIONES_COMIDA, AVISOS_PESO } from './esencial-comida.js';

const diasEntre = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / 864e5);
const sumar = (iso, n) => new Date(Date.parse(`${String(iso).slice(0, 10)}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const lunesDe = (iso) => { const d = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`); return sumar(iso, -((d.getUTCDay() + 6) % 7)); };

// ---------- (81) Lo apagado: qué es cada cosa, de qué tipo y dónde verla ----------
// tipo: 'texto' (palabras suyas o de salud: se pueden corregir), 'regla' (cambia cómo progresa o qué hace la app) o 'salud'
// ver: en qué persona de la demo se ve (para «Ver como…»); textos: las claves de sus textos editables
const N = (o) => Object.keys(o).map(Number).sort((a, b) => a - b);
const hojaTexto = (k, nombre) => ({ clave: `hoja:${k}`, nombre, campos: { texto: HOJAS_COMIDA[k].lineas.join('\n') } });
const HOJA_FUERA = hojaTexto('fuera', 'Hoy como fuera'), HOJA_HAMBRE = hojaTexto('hambre', 'Tengo mucha hambre');
const HOJA_PASADO = hojaTexto('pasado', 'Me he pasado'), HOJA_CELEBRACION = hojaTexto('celebracion', 'Tengo una celebración');
export const REVISAR = [
  { clave: 'notas_lunes', titulo: 'Tu nota de cada lunes', tipo: 'texto', que: 'Arriba en Hoy, cada lunes, una nota tuya de esa semana del plan (de la 1 a la 12).', ver: ['tomas', 'semana 5'],
    textos: N(NOTAS_LUNES).map((n) => ({ clave: `nota_lunes:${n}`, nombre: `Semana ${n}`, campos: { texto: NOTAS_LUNES[n] } })) },
  { clave: 'salud_nueva', titulo: 'Cuatro respuestas de salud nuevas', tipo: 'salud', que: 'En el centro de respuestas: resfriado, mareo, dormir mal y la regla.', ver: ['tomas', 'Respuestas › Dolor y salud'],
    textos: PENDIENTES.map((x) => ({ clave: `respuesta:${x.id}`, nombre: x.q, campos: { q: x.q, r: x.r } })) },
  { clave: 'lecciones_momento', titulo: 'Lecciones que saltan cuando toca', tipo: 'texto', que: 'Su primera descarga, su primer estancamiento, una semana a medias, la vuelta tras un parón y una rutina nueva.', ver: ['tomas', 'su revisión de la semana'],
    textos: Object.entries(LECCIONES_MOMENTO).map(([id, [t, x]]) => ({ clave: `momento:${id}`, nombre: t, campos: { titulo: t, texto: x } })) },
  { clave: 'dia_a_dia', titulo: 'Sus dos primeras semanas, día a día', tipo: 'texto', que: 'Una línea en Hoy cada día de sus dos primeras semanas.', ver: ['ines', 'Hoy'],
    textos: N(DIA_A_DIA).map((n) => ({ clave: `dia:${n}`, nombre: `Día ${n}`, campos: { texto: DIA_A_DIA[n] } })) },
  { clave: 'checkin_responde', titulo: 'El check-in contesta', tipo: 'salud', que: 'Una línea de qué hacer esta semana con el poco sueño o la poca motivación que marca.', ver: ['tomas', 'el check-in'] },
  { clave: 'enfermo', titulo: '«Estoy enfermo»', tipo: 'salud', que: 'En «¿Qué necesitas?»: qué hacer con su plan si está enfermo y cuándo volver.', ver: ['tomas', '¿Qué necesitas?'] },
  { clave: 'molestia_sigue', titulo: 'El seguimiento de una molestia', tipo: 'salud', que: 'A los tres y a los siete días de marcar una molestia, la app le pregunta cómo va.', ver: ['tomas', 'Me duele algo'] },
  { clave: 'salud_al_dia', titulo: 'Repasar su salud', tipo: 'salud', que: 'Cada seis meses, o si marca un síntoma, la app le pide repasar las preguntas de salud.', ver: ['tomas', 'Hoy'] },
  { clave: 'alarma', titulo: 'La señal de alarma', tipo: 'salud', que: 'Si marca una señal de alarma, «para y consulta», bien claro, y la app no sube hasta que confirme.', ver: ['tomas', 'el check-in'] },
  { clave: 'molestia_frena', titulo: 'Con una molestia, no sube', tipo: 'regla', que: 'Con una molestia moderada en una zona, la app no sube carga en lo que la carga. Lo que dice ya la lección de la semana 5.', ver: ['tomas', 'su semana'] },
  { clave: 'suave', titulo: '«Esta semana la necesito suave»', tipo: 'regla', que: 'Una semana de descarga cuando la pide él: la app mantiene los kilos y quita una serie.', ver: ['tomas', '¿Qué necesitas?'] },
  { clave: 'dos_duras', titulo: 'Dos sesiones duras seguidas: no sube', tipo: 'regla', que: 'Si marca dos sesiones seguidas como duras, la semana siguiente no sube.', ver: ['tomas', 'al acabar una sesión'] },
  { clave: 'variante', titulo: 'Una variante para un ejercicio atascado', tipo: 'regla', que: 'Si un ejercicio lleva tres semanas igual, le propone una variante.', ver: ['tomas', 'Cambiar un ejercicio'] },
  { clave: 'kilos_partida', titulo: 'Sus kilos de partida', tipo: 'regla', que: 'Quien ya entrena apunta antes de empezar con cuántos kilos va; en la semana 1, «¿Qué peso pongo?» se los recuerda.', ver: ['andresm', 'Hoy, antes de su lunes'] },
  { clave: 'medico', titulo: 'Qué pedirle a su médico', tipo: 'salud', que: 'Si su cribado pide valoración médica: un texto para enseñar en la consulta y qué pasa mientras.', ver: ['clara', 'Hoy'] },
  // (v0.250, tanda 9) la comida (solo para quien lleva nutrición; en la demo, Carmen). En las hojas, cada línea es un párrafo
  { clave: 'respuestas_comida', titulo: 'Quince respuestas de comida', tipo: 'salud', que: 'En el centro de respuestas, un tema nuevo, «La comida». Con antecedente de TCA no salen las que hablan de perder, de bajar el plan o de pesarse.', ver: ['carmen', 'Respuestas › La comida'],
    textos: RESPUESTAS_COMIDA.map((x) => ({ clave: `respuesta:${x.id}`, nombre: x.q, campos: { q: x.q, r: x.r } })) },
  { clave: 'comida_fuera', titulo: '«Hoy como fuera»', tipo: 'texto', que: 'En «¿Qué necesitas?»: cómo elegir sin apuntar gramos.', ver: ['carmen', '¿Qué necesitas?'], textos: [HOJA_FUERA] },
  { clave: 'hambre', titulo: '«Tengo mucha hambre»', tipo: 'salud', que: 'En «¿Qué necesitas?»: qué hacer si tiene hambre a menudo.', ver: ['carmen', '¿Qué necesitas?'], textos: [HOJA_HAMBRE] },
  { clave: 'me_he_pasado', titulo: '«Me he pasado»', tipo: 'texto', que: 'En «¿Qué necesitas?»: sin castigo ni compensar; qué hace la app (nada) y por qué. Nunca con antecedente de TCA.', ver: ['carmen', '¿Qué necesitas?'], textos: [HOJA_PASADO] },
  { clave: 'celebracion', titulo: 'Las celebraciones', tipo: 'regla', que: 'En «¿Qué necesitas?», «Tengo una celebración»: apunta el día y la app no usa el peso de ese día ni de los dos siguientes para ajustar su plan.', ver: ['carmen', '¿Qué necesitas?'], textos: [HOJA_CELEBRACION] },
  { clave: 'comida_viaje', titulo: 'La comida, de viaje', tipo: 'regla', que: 'Mientras está de viaje y la semana de la vuelta, la app no ajusta su plan de comida; en Hoy le dice que coma para mantener, con la cifra.', ver: ['carmen', 'Hoy, de viaje'] },
  { clave: 'aviso_peso', titulo: 'Si baja muy deprisa o se para', tipo: 'salud', que: 'En su revisión: si baja más de un 1 % a la semana, o su peso lleva tres semanas parado, qué pasa y qué hacer. Solo si busca perder.', ver: ['carmen', 'su revisión de la semana'],
    textos: [['deprisa', 'Baja muy deprisa'], ['parado', 'Tres semanas parado']].map(([k, nombre]) => ({ clave: `aviso_peso:${k}`, nombre, campos: { titulo: AVISOS_PESO[k][0], texto: AVISOS_PESO[k][1] } })) },
  { clave: 'checkin_comida', titulo: 'El check-in contesta al hambre y a la energía', tipo: 'salud', que: 'Con mucha hambre, o con poca energía comiendo para perder, una línea de qué hacer.', ver: ['carmen', 'el check-in'] },
  { clave: 'lecciones_comida', titulo: 'Cuatro lecciones de comida', tipo: 'texto', que: 'En su revisión, una vez cada una: su primer ajuste, una semana sin bajar, su primer fin de semana y su primera comida fuera.', ver: ['carmen', 'su revisión de la semana'],
    textos: Object.entries(LECCIONES_COMIDA).map(([id, [t, x]]) => ({ clave: `leccion_comida:${id}`, nombre: t, campos: { titulo: t, texto: x } })) },
  // (v0.252, motor de nutrición) en el cuestionario de nutrición; apagado, la pregunta de TCA de siempre y el embarazo de su cuestionario
  { clave: 'salud_comida', titulo: 'Las preguntas de salud del cuestionario de nutrición', tipo: 'salud', que: 'Antes de calcular su plan de comida: si está embarazada o da el pecho, una enfermedad renal crónica, insulina o sulfonilureas y una cirugía bariátrica (con cualquiera, la app no calcula su plan y le dice que lo paute su médico o un dietista-nutricionista), y las cinco preguntas del SCOFF sobre cómo se lleva con la comida (con dos «sí», solo mantener y sin pedirle que se pese). Apagado: solo la pregunta de TCA de siempre y el embarazo que marcó en su cuestionario de entreno.', ver: ['ines', 'Tu plan de comida'] },
  // (v0.257, motor de molestias) la tabla de zonas de cada ejercicio y lo que hace con ella (en la demo, Tomás)
  { clave: 'sesion_corta', titulo: 'Una sesión corta, con superseries', tipo: 'regla', que: 'En «¿Cuánto tiempo tienes hoy?», con 25 minutos: le propone los multiarticulares primero, con sus series, y el resto por parejas en superserie (sin repetir zona). Con «Hacerlo así», su sesión de hoy va así; lo pautado no cambia.', ver: ['tomas', 'la portada de su sesión'] },
  { clave: 'descarga_senales', titulo: 'Una descarga por señales', tipo: 'regla', que: 'Además de las descargas de su plantilla: si lleva dos semanas seguidas llegando regular o mal a la mitad o más de sus sesiones y sus marcas bajan (dos o más de sus ejercicios principales a la baja), la semana siguiente es de descarga, con su porqué en la nota.', ver: ['tomas', 'su semana'] },
  // (3/12/2026, capítulo de esfuerzo, migración 122)
  { clave: 'referencia', titulo: 'La serie de referencia', tipo: 'salud', que: 'De vez en cuando (la primera, desde su semana 6; después, cada 2 a 8 semanas según lo que salga), en la última serie de una máquina, una polea o un ejercicio pequeño que lleve al menos cuatro semanas haciendo: hace sus repeticiones de siempre y sigue hasta que no le sale otra bien hecha. Así la app sabe cuánto le sobraba de verdad. Nunca en un ejercicio grande, en descarga, en una semana suave, a la vuelta de un parón ni con una molestia en la zona; y nunca a quien marcó la tensión alta, embarazo o posparto, o necesitó el visto bueno médico (salvo que se lo actives a mano en su ficha).', ver: ['tomas', 'su sesión'] },
  { clave: 'calibracion', titulo: 'El motor usa su calibración', tipo: 'regla', que: 'Si una serie de referencia dice que se queda corto, la app lo tiene en cuenta al preparar su semana: lee su esfuerzo hasta dos puntos por debajo de lo que apunta, hasta la siguiente serie de referencia, con los topes de subida de siempre. Solo actúa si hay series de referencia.', ver: ['tomas', 'su semana'] },
  // (3/12/2026, capítulo de esfuerzo, punto 13)
  { clave: 'limite_semana', titulo: 'Demasiadas series al límite', tipo: 'regla', que: 'Si en una semana lleva al límite (apunta que no le salía otra) un tercio de sus series o más, la semana siguiente no sube en los ejercicios en los que llegó; con dos o más series al límite en un ejercicio grande, tampoco en ese. No cuentan la plancha ni su serie de referencia. Se lo dice en la nota de la semana.', ver: ['tomas', 'su semana'] },
  // (3/12/2026, capítulo de sobrecarga progresiva, migración 123: el árbol al atascarse)
  { clave: 'arbol_lento', titulo: 'Atascado: primero, bajar más despacio', tipo: 'regla', que: 'Cuando un ejercicio lleva tres semanas igual (de las que cuentan: ni descarga, ni suaves, ni de vuelta, ni llegando mal), antes de bajarle el peso: dos semanas con el mismo peso y las mismas repeticiones, bajando en tres segundos las dos últimas de cada serie. Si en ese tiempo supera su marca, el atasco se acaba. Con esto apagado, va directo al paso siguiente.', ver: ['tomas', 'su semana'] },
  { clave: 'una_serie_mas', titulo: 'Atascado: una serie más', tipo: 'regla', que: 'Segundo paso de un atasco: una serie más en ese ejercicio durante dos semanas. Solo si hace menos de cuatro series, si no hay otro ejercicio de esa sesión con una serie añadida, si no viene llegando mal y pasadas sus primeras 12 semanas. Se quita sola al volver a subir de peso o si empieza a llegar mal. Con esto apagado, tras bajar más despacio va la bajada del 10 %.', ver: ['tomas', 'su semana'] },
  { clave: 'sesiones_cortas', titulo: 'Quiero sesiones más cortas', tipo: 'regla', que: 'Opción que elige el atleta (en «Tu rutina» y, si marca poco tiempo tres veces en dos semanas, en «¿Cuánto tiempo tienes hoy?»): cada semana, 15 segundos menos de descanso en máquinas y ejercicios pequeños, hasta un minuto; los grandes con barra no se tocan. Si una semana hace menos repeticiones con el mismo peso en un ejercicio, ese vuelve a su descanso de la semana anterior y se queda ahí. Lo puede quitar cuando quiera: todo vuelve a lo de antes. Se lo dice en la nota de la semana. La pauta no cambia: la sesión usa el descanso acortado.', ver: ['tomas', 'la sesión'] },
  // (4/12/2026, capítulo de técnicas avanzadas, punto 12)
  { clave: 'arbol_tecnica', titulo: 'Atascado: una técnica en la última serie', tipo: 'regla', que: 'Segundo paso de un atasco, solo para quien lleva más de un año entrenando (su cuestionario más el tiempo en el plan), más de 24 semanas en FBE Esencial y ninguna molestia apuntada la última semana, y solo en máquinas, poleas y ejercicios pequeños (nunca en los grandes con barra): en vez de una serie más, dos semanas con una técnica en la última serie. Parciales en estiramiento en curl femoral, jalones, remos, curl de bíceps y elevaciones laterales; serie descendente en el resto de máquinas y poleas. La sesión le guía la técnica y le pregunta cuántas hizo de más (sin sumarlas a sus repeticiones). Pasadas las dos semanas sin superar su marca, va la bajada del 10 %. Frase: «Llevas tres semanas igual en {ejercicio}. Estas dos semanas, en la última serie, {técnica}.» Con esto apagado, el segundo paso es una serie más (si está encendida).', ver: ['tomas', 'su semana'] },
  // (4/12/2026, capítulo de periodización, puntos 4 y 7)
  { clave: 'descarga_ofrecida', titulo: 'Una descarga ofrecida a las ocho semanas', tipo: 'regla', que: 'Cuando lleva ocho semanas seguidas de trabajo normal y sus series van cerca del límite, la app le ofrece una semana suave. Decide él. Nunca durante su primer año. Frase: «Llevas {n} semanas seguidas apretando. Una semana suave ahora te deja listo para seguir subiendo.» Botones: «Sí, la que viene suave» y «Sigo una semana más»; si dice que no dos veces, no se la vuelve a ofrecer en cuatro semanas. Si dice que sí, la semana que viene sale como la suave que se pide en «¿Qué necesitas?» (una serie menos de cada ejercicio y más margen) y la siguiente repite la carga, aunque esa otra opción esté apagada.', ver: ['tomas', 'Hoy'] },
  { clave: 'temporada_corta', titulo: 'Una temporada con menos tiempo', tipo: 'regla', que: 'En «¿Qué necesitas?», «Viene una temporada con menos tiempo»: marca de qué fecha a qué fecha (de una a 16 semanas) y esas semanas su sesión va con el plan mínimo (lo principal, con dos series) sin pedirlo cada lunes. En «Tu rutina» ve «Temporada con menos tiempo, hasta el …» y puede volver ya a su rutina; al acabar, «Se acabó la temporada corta. Vuelves a {rutina}, la primera semana con margen.»', ver: ['tomas', 'la sesión'] },
  // (4/12/2026, capítulo de nutrición, cardio y suplementos, punto 5; texto aprobado por Pelayo a las 11:08)
  { clave: 'dias_mas', titulo: 'Días de más', tipo: 'regla', que: 'En un plan para perder grasa, el atleta puede pasar uno o dos días por semana a mantenimiento; el resto de días bajan lo justo para que la media no cambie, sin pasar nunca de tus suelos. No se ofrece con antecedente de trastorno de la conducta alimentaria. Frase: «¿Te vendría bien un respiro? Puedes comer más uno o dos días por semana y algo menos el resto. La media de la semana no cambia.» Botones: «Un día», «Dos días» y «Seguir igual».', ver: ['tomas', 'Hoy'] },
  { clave: 'mas_ligero', titulo: 'Con una molestia: más ligero y con más repeticiones', tipo: 'regla', que: 'Con una zona en ámbar o en rojo, en los ejercicios que la cargan mucho, la tarjeta de la molestia ofrece una opción más: seguir con el mismo ejercicio, de 15 a 20 repeticiones y con el peso que le corresponde (lo calcula la app desde lo pautado). La elige el atleta, con «Más ligero, de 15 a 20»; la app no lo cambia sola. Se recuerda para la siguiente sesión con esa zona, hasta que vuelva a «Como estaba». Frase: «Mismo ejercicio, más ligero y con más repeticiones. De 15 a 20 con menos peso: la zona trabaja y carga menos. Si pasa de 3 sobre 10, para y cambia de ejercicio.»', ver: ['tomas', 'la sesión'] },
  { clave: 'peso_partida', titulo: 'El primer día con un ejercicio: su peso de partida', tipo: 'regla', que: 'El primer día con un ejercicio (sin kilos puestos y sin haberlo hecho antes en su rutina), la app le acompaña serie a serie hasta que una cae en su zona: las repeticiones del plan con el esfuerzo que toca. Con esto encendido, la semana siguiente ese ejercicio empieza con ese peso, y se lo dice al encontrarlo («La semana que viene empiezas aquí») y en el «¿Por qué?». Con esto apagado, el acompañamiento sale igual, pero la semana siguiente la decide el motor como siempre.', ver: ['tomas', 'su semana'] },
  { clave: 'peso_no_sale', titulo: 'Peso nuevo que no sale', tipo: 'regla', que: 'La semana en que le sube el peso, si su primera serie con el peso nuevo sale al límite (apunta que no le salía otra) o se queda 2 o más repeticiones por debajo del mínimo, la semana siguiente vuelve al peso anterior y busca una repetición más que la última vez con ese peso; cuando la consigue, la app vuelve a subir como siempre. Se lo dice en la nota de la semana y en el «¿Por qué?». Con esto apagado, la app espera dos semanas por debajo del rango antes de bajar.', ver: ['tomas', 'su semana'] },
  { clave: 'una_serie_menos', titulo: 'Atascado y sin recuperarse: una serie menos', tipo: 'regla', que: 'Cuando un ejercicio lleva tres semanas igual y viene sin recuperarse (llega regular o mal a la mitad o más de sus sesiones, su último check-in viene bajo de energía o de recuperación, o tiene una molestia en esa zona): una serie menos en ese ejercicio, en su primera sesión de la semana, durante dos semanas. Después, si ya se recupera, vuelve a sus series; si no, otras dos semanas. Nunca por debajo de dos series, ni en sus primeras cuatro semanas, ni en dos ejercicios del mismo músculo a la vez. Mientras dura, la escalera del atasco espera. Con esto apagado, esas semanas no cuentan como atasco y no se toca nada.', ver: ['tomas', 'su semana'] },
  { clave: 'primera_serie', titulo: 'La regla de la primera serie', tipo: 'regla', que: 'En la sesión, con el esfuerzo de la primera serie de cada ejercicio: si le sobraron 2 o más repeticiones de las pautadas, la app le propone subir un salto el resto de series; si le sobraron menos, bajar un 2,5-5 %. Solo en FBE Esencial (tus atletas siguen con su ajuste serie a serie).', ver: ['tomas', 'Su sesión, tras la primera serie'] },
  // (v0.260, la constancia: C1 a C9 de las reglas del 26/11; en la demo, con «?previa=1»)
  { clave: 'constancia_aviso', titulo: 'Un aviso suave cuando se le pasan dos sesiones', tipo: 'regla', que: 'Arriba en Hoy, cuando se le pasan dos sesiones seguidas de los días que eligió (y aún no lleva una semana sin entrenar, que ya tiene su tarjeta): «No pasa nada y no hay nada que recuperar: la siguiente, cuando puedas», con su plan B si lo tiene y «Cambiar mis días».', ver: ['tomas', 'su Hoy'] },
  { clave: 'vuelta_esencial', titulo: 'La vuelta tras un parón, con tu escala', tipo: 'regla', que: 'Al preparar su semana: con menos de 2 semanas parado, sigue igual; de 2 a 4, una serie menos y un 10 % menos; con más de 4, un 20 % menos y una serie menos, y la semana siguiente repite esa carga, sin subir (dos semanas de vuelta). Tus atletas con seguimiento siguen con la vuelta de siempre.', ver: ['tomas', 'su semana'] },
  { clave: 'plan_minimo', titulo: 'El plan mínimo, tras dos semanas flojas', tipo: 'regla', que: 'Tras dos semanas seguidas con menos de la mitad de sus sesiones, en Hoy: «Dos semanas con el plan mínimo» (2 días de unos 30 minutos con lo principal, con 2 series). Si lo acepta, sus sesiones van así dos semanas (con «Entrenar normal» si un día quiere) y después vuelve su plan. Sustituye a «¿Lo ajustamos para que encaje?». Con la migración 111.', ver: ['tomas', 'su Hoy'] },
  { clave: 'avisos_constancia', titulo: 'Los avisos de constancia en el móvil', tipo: 'regla', que: 'Con la migración 111: un aviso amable cuando se le pasan dos sesiones seguidas, a la hora a la que suele entrenar (la de su plan B o, si no la tiene, la de la tarde) y nunca de noche; como mucho 3 avisos de constancia a la semana, dentro del tope de avisos que ya hay. Se enciende aquí; sin encenderlo, solo el de siempre a los 7 días.', ver: ['tomas', 'su Hoy'] },
  { clave: 'plan_b', titulo: 'Su plan B al empezar', tipo: 'texto', que: 'En «Antes de tu lunes»: «Tu plan para cuando se tuerza», a qué hora suele entrenar y qué hace si un día no puede (al día siguiente, la sesión mínima o el fin de semana). Lo usan el aviso suave y los avisos del móvil. Con la migración 111.', ver: ['lucia', 'Hasta tu lunes'] },
  { clave: 'revision_6', titulo: 'La revisión de la semana 6', tipo: 'texto', que: 'Al empezar su semana 6: «Tus seis semanas», cuántas sesiones lleva de las que tenía y cuántas semanas completas, y si no le ha cabido todo, «Cambiar mis días» o «Cambiar de rutina».', ver: ['tomas', 'su Hoy'] },
  { clave: 'antes_baja', titulo: 'Antes de la baja', tipo: 'regla', que: 'Con tres semanas flojas seguidas o un «¿Cómo vamos?» de 5 o menos, en Hoy: «¿Te lo ponemos más fácil?» con una pausa, el plan mínimo o una rutina que encaje mejor. Y lo mismo en «Tu suscripción», antes de ir al portal.', ver: ['tomas', 'su suscripción'] },
  { clave: 'como_llegas', titulo: '«¿Cómo llegas hoy?» de un toque', tipo: 'regla', que: 'Antes de la sesión, tres caras (bien, regular, mal) y, si quiere, las horas que ha dormido y si tiene agujetas fuertes en lo de hoy. Con «regular» (o menos de 6 horas), la app le propone los kilos de la última vez y una serie menos en los accesorios; con «mal», la sesión mínima (lo principal, con 2 series) o pasarla a otro día; con agujetas, un calentamiento más largo y no subir. Nada cambia hasta que toca «Hacerlo así». Necesita la migración 110.', ver: ['tomas', 'Su sesión'] },
  { clave: 'molestias_zona', titulo: 'El motor de molestias, con la tabla de zonas', tipo: 'regla', que: 'Con la tabla de zonas de cada ejercicio (la que confirmaste en el formulario el 26/11): con una molestia abierta, la app le pregunta cómo está antes de cada sesión que carga esa zona, durante (hasta 3 sigue; con 4, sin subir; si pasa de 4 o sube 2, baja o cambia) y a la mañana siguiente (si está 2 puntos peor, la siguiente sesión va con una serie menos y un 10 % menos). En ámbar, o si va a peor, lo que carga esa zona no sube; en rojo, en la sesión pasa a su alternativa que menos la carga. Y a los 3 y 7 días, «¿Cómo va?».', ver: ['tomas', 'Me duele algo y su sesión'] },
  // (1.0.5, punto 9; Pelayo, 16/12/2026: «9 (después del lanzamiento): 5 y 10 km; 2 días a la semana; en los dos planes»)
  { clave: 'carrera_esencial', titulo: 'Su plan de carrera de 5 o 10 km', tipo: 'regla', que: 'En su perfil, «Prepara un 5 o un 10 km»: la app le prepara un plan para correr 2 días a la semana con las reglas del asistente de carrera (el tuyo), sin «avanzado» y sin series en Z5 si su cuestionario pide valoración médica para lo intenso (si la pide para todo, no se prepara). Elige la fecha (o la app propone la primera a la que llega bien) y sus dos días. En Hoy ve su salida de la semana con el semáforo antes de salir y la apunta al acabar; cuenta en «Tu carrera» y en la mañana siguiente. Puede dejar el plan cuando quiera. Necesita la migración 136.', ver: ['tomas', 'su perfil'] },
  // (27/12/2026, las seis mejoras de FBE Esencial, 6)
  { clave: 'traer_pesos', titulo: 'Traer sus pesos de otra app', tipo: 'regla', que: 'En «Tus kilos de partida», quien apuntaba en otra app elige el archivo que exporta y la app le propone con cuántos kilos empezar en cada ejercicio de su rutina (el de una serie de unas diez repeticiones, hacia abajo). Pone solo lo que es el mismo ejercicio y de los últimos tres meses; lo demás lo confirma él. El archivo no sale de su móvil y su plan no cambia: son los kilos que ya le recuerda «¿Qué peso pongo?».', ver: ['andresm', 'Hoy, antes de su lunes › Mis kilos'] },
  // (27/12/2026, las seis mejoras de FBE Esencial, 1, 3 y 4; Pelayo, formulario del 27/12 a las 16:48: la ★ en todas)
  { clave: 'bloques', titulo: 'Los bloques de 12 semanas', tipo: 'regla', que: 'En «Tu rutina», en qué bloque está y qué semana es. En la última, «Tu siguiente bloque»: lo que ha conseguido, el bloque que la app le propone (por su objetivo, su edad, sus pruebas y el bloque del que viene) y los otros. Son cuatro: ganar músculo, fuerza en los básicos, fuerza 45+ y adelgazar sin perder músculo. Elige él, con una de sus rutinas del catálogo; si no elige, sigue como está. Si sigue subiendo con la suya, se le ofrece seguir con ella, con la primera semana suave. Las reglas de progresión no cambian. En «adelgazar», mantener los kilos cuenta como conseguido y se recuerda medir la cintura; no pregunta por medicación y no se ofrece con un embarazo, la lactancia o un trastorno de la conducta alimentaria. Sustituye a «¿Y ahora qué?».', ver: ['rosa', 'Semana › Tu rutina'] },
  { clave: 'fuerza_45', titulo: 'La edad por tramos (45+)', tipo: 'regla', que: 'En sus gustos, en lugar de «¿Tienes 60 años o más?», «¿Cuántos años tienes?» en cuatro tramos. Desde los 45 se le puede proponer el bloque «Fuerza 45+»; las reglas que ya había desde los 60 no cambian.', ver: ['marina', 'su cuestionario'] },
  { clave: 'potencia_60', titulo: 'Potencia desde los 60', tipo: 'salud', que: 'Desde la semana 5, dos series ligeras y rápidas de seis antes del primer ejercicio de pierna de cada sesión: subir todo lo rápido que pueda y bajar despacio, con unas dos terceras partes de su peso de ese día. No se apuntan ni cambian su progresión. Nunca con la tensión alta, con una molestia de pierna o de espalda, si su cuestionario pidió visto bueno médico, ni en una semana suave o de descarga.', ver: ['rosa', 'su sesión de hoy'] },
  { clave: 'equilibrio_60', titulo: 'Dos minutos de equilibrio desde los 60', tipo: 'salud', que: 'Al final de cada sesión, cuatro turnos de 30 segundos junto a una pared: pies juntos, un pie algo delante, un pie justo delante del otro o a una pierna. Pasa a la siguiente postura cuando aguanta los 30 segundos sin tocar la pared. Es opcional y no cuenta para completar la sesión.', ver: ['rosa', 'el final de su sesión'] },
  // (27/12/2026, las seis mejoras de FBE Esencial, 5; Pelayo, formulario: 13a y 14a)
  { clave: 'dos_regalo', titulo: 'El plan para dos y el regalo', tipo: 'texto', que: 'Se compran en la web. Con el plan para dos, quien paga invita desde Hoy a la otra persona: cada una tiene su cuenta y su plan, y cuando las dos están dentro se crea su racha compartida. Si no entra el cobro, se paran las dos; cualquiera puede separarse. El regalo (3 meses o un año) empieza el lunes siguiente a usar el código; en Hoy se ve de quién es y hasta cuándo dura, y al acabar no se cobra nada. Quien ya tenía cuenta puede usar el código en ella. Necesita la migración 158.', ver: ['tomas', 'Hoy: su plan para dos (y con Rosa, el regalo)'] },
];
export const REVISAR_POR = Object.fromEntries(REVISAR.map((x) => [x.clave, x]));
// (97 y 98) Los ajustes que no son textos: el tope de avisos, tu resumen de los lunes y (v0.251) el directo de dudas
export const AJUSTES = [
  { clave: 'tope_dia', titulo: 'Como mucho un aviso al día', que: 'De los avisos automáticos de FBE Esencial, como mucho uno al día por atleta (el primero que toque).' },
  { clave: 'tope_semana', titulo: 'Como mucho N avisos a la semana', que: 'De los avisos automáticos de FBE Esencial, como mucho este número por atleta y semana (de lunes a domingo).', numero: [3, 14, 7] },
  { clave: 'resumen_lunes', titulo: 'Tu resumen de los lunes', que: 'Cada lunes por la mañana, un aviso a ti con cuántos entrenaron la semana pasada, quién lleva siete días sin entrenar y las preguntas nuevas para el directo. Te llega como el resto de tus avisos: al móvil o por correo.' },
  // (v0.251) oculto de serie (decisión de Pelayo, 26/11/2026); lo lee conDirecto() en la app de cada atleta y, aquí, directoEncendido()
  { clave: 'directo', titulo: 'El directo de dudas', que: 'Apagado: FBE Esencial no tiene directos y no sale nada de ellos. Si lo enciendes, vuelve lo de antes: «Preguntar a Pelayo» en «¿Qué necesitas?» (para el directo del mes, cinco preguntas al mes como mucho) y, aquí en tu panel, sus preguntas para contestarlas y sacarlas en «Respuestas».' },
];
export const TODAS_LAS_CLAVES = [...REVISAR.map((x) => x.clave), ...AJUSTES.map((x) => x.clave)];
// que las claves de lo apagado y las de REVISAR coincidan (lo comprueban las pruebas)
// (cada cosa apagada tiene su ficha; las encendidas en la app, desde el 26/11, también: para corregir sus textos)
export const revisarCompleto = () => [...APAGADO].every((k) => REVISAR.some((x) => x.clave === k));
export const enLaApp = (clave) => !APAGADO.has(clave);

// El estado de cada cosa, con las filas de esencial_ajustes: { clave, encendido, solo_atleta, texto, valor } → por clave
export function estadoDe(filas = []) {
  const por = new Map((filas || []).map((f) => [f.clave, f]));
  return REVISAR.map((x) => {
    const f = por.get(x.clave) || null;
    const editados = (x.textos || []).filter((t) => por.get(t.clave)?.texto).length;
    // (26/11/2026) lo que Pelayo encendió en el formulario va encendido en la app para todos: «Encendido en la app»
    if (!APAGADO.has(x.clave)) return { ...x, encendido: true, solo: null, editados, estado: 'en_la_app' };
    return { ...x, encendido: f?.encendido === true, solo: f?.solo_atleta || null, editados, estado: f?.encendido ? 'encendido' : f?.solo_atleta ? 'probando' : 'apagado' };
  });
}
// Lo que se guarda al editar un texto: solo los campos que cambian frente a los de la app (null si no cambia nada)
export function textoNuevo(porDefecto = {}, escrito = {}) {
  const out = {};
  for (const [k, v] of Object.entries(porDefecto)) {
    const t = String(escrito?.[k] ?? '').trim();
    if (t && t !== v) {
      if (t.length > 1500) return { error: 'Es demasiado largo (como mucho 1500 caracteres).' };
      out[k] = t;
    }
  }
  return Object.keys(out).length ? out : null;
}
// (86) Una respuesta nueva: { cat, q, r } → lo que se guarda o { error }; id: a partir de la pregunta
export function respuestaNueva({ cat = 'app', q = '', r = '' } = {}, existentes = []) {
  const qq = String(q).trim(), rr = String(r).trim();
  if (qq.length < 5 || rr.length < 10) return { error: 'Escribe la pregunta y la respuesta.' };
  if (qq.length > 140 || rr.length > 1500) return { error: 'Es demasiado largo (la pregunta, como mucho 140; la respuesta, 1500).' };
  const base = qq.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'respuesta';
  const usados = new Set([...RESPUESTAS.map((x) => x.id), ...existentes]);
  let id = base, i = 2;
  while (usados.has(id)) id = `${base}-${i++}`;
  return { clave: `respuesta_nueva:${id}`, texto: { cat: CATEGORIAS.some((c) => c[0] === cat) ? cat : 'app', q: qq, r: rr } };
}

// ---------- (87) El registro: lo que ha cambiado, en palabras ----------
// fila: { clave, antes, despues, en } (antes/despues: la fila entera o null) → texto
export function textoRegistro(f = {}) {
  const x = REVISAR_POR[f.clave] || AJUSTES.find((a) => a.clave === f.clave) || null;
  const t = REVISAR.flatMap((r) => r.textos || []).find((y) => y.clave === f.clave) || null;
  const nombre = x?.titulo || (t ? `${t.nombre}` : /^respuesta_nueva:/.test(f.clave) ? `la respuesta «${f.despues?.texto?.q || f.antes?.texto?.q || ''}»` : /^respuesta:/.test(f.clave) ? `la respuesta «${f.clave.slice(10)}»` : f.clave);
  if (!f.despues) return `Quitaste lo tuyo de ${nombre}`;
  if (!f.antes) return f.despues.texto ? `Escribiste ${nombre}` : f.despues.encendido ? `Encendiste ${nombre}` : f.despues.solo_atleta ? `Probaste ${nombre} en una cuenta` : `Pusiste ${nombre}`;
  if (!!f.antes.encendido !== !!f.despues.encendido) return `${f.despues.encendido ? 'Encendiste' : 'Apagaste'} ${nombre}`;
  if ((f.antes.solo_atleta || null) !== (f.despues.solo_atleta || null)) return f.despues.solo_atleta ? `Probaste ${nombre} en una cuenta` : `Dejaste de probar ${nombre}`;
  if (JSON.stringify(f.antes.texto || null) !== JSON.stringify(f.despues.texto || null)) return `Corregiste ${nombre}`;
  if (f.antes.valor !== f.despues.valor) return `Cambiaste ${nombre} a ${f.despues.valor}`;
  return `Tocaste ${nombre}`;
}

// ---------- (88, 89, 93, 95 y 99) El piloto, semana a semana ----------
// filas: las de esencial_semanas_piloto() [{ atleta_id, semana_id, inicio, numero, bloque, marcas, cierre, total, hechas,
// cambios, sube }]; hoy: 'AAAA-MM-DD'. Solo cuentan las semanas ya terminadas.
const terminada = (w, hoy) => sumar(w.inicio, 6) < hoy;
// (88) «Tal cual»: hecha entera, sin cambiar ningún ejercicio en la sesión y sin repetirla ni pausarla
export const talCual = (w) => Number(w.total) > 0 && Number(w.hechas) >= Number(w.total) && !Number(w.cambios) && !['repetir', 'pausa'].includes(w.cierre);
export function talCualDe(filas = [], hoy) {
  const por = new Map();
  for (const w of (filas || []).filter((x) => terminada(x, hoy) && Number(x.total) > 0)) {
    const a = por.get(w.atleta_id) || { atleta_id: w.atleta_id, semanas: 0, talCual: 0, cambios: 0, repite: 0, pausa: 0, incompletas: 0 };
    a.semanas++;
    if (talCual(w)) a.talCual++;
    if (Number(w.cambios)) a.cambios++;
    if (w.cierre === 'repetir') a.repite++;
    if (w.cierre === 'pausa') a.pausa++;
    if (Number(w.hechas) < Number(w.total) && w.cierre !== 'pausa') a.incompletas++;
    por.set(w.atleta_id, a);
  }
  const lista = [...por.values()];
  const semanas = lista.reduce((n, a) => n + a.semanas, 0), tc = lista.reduce((n, a) => n + a.talCual, 0);
  return { lista, semanas, talCual: tc, pct: semanas ? Math.round((tc / semanas) * 100) : null };
}
// (89) La curva: de los que empezaron, cuántos entrenaron (al menos una sesión) cada semana de su plan, de la 1 a la 12
// (la semana N de cada uno cuenta desde su primer lunes)
export function curvaPiloto(filas = [], hoy, semanas = 12) {
  const inicio = new Map();
  for (const w of filas || []) if (!inicio.has(w.atleta_id) || w.inicio < inicio.get(w.atleta_id)) inicio.set(w.atleta_id, w.inicio);
  const puntos = [];
  for (let n = 1; n <= semanas; n++) {
    const enEsa = [...inicio.entries()].filter(([, i]) => terminada({ inicio: sumar(i, 7 * (n - 1)) }, hoy));
    if (!enEsa.length) break;
    const entrenaron = enEsa.filter(([id, i]) => (filas || []).some((w) => w.atleta_id === id && lunesDe(w.inicio) === sumar(i, 7 * (n - 1)) && Number(w.hechas) > 0)).length;
    puntos.push({ n, total: enEsa.length, entrenaron, pct: Math.round((entrenaron / enEsa.length) * 100) });
  }
  return { puntos, liston: Math.round(LISTON_ESENCIAL.siguen * 100) };
}
// (93) Candidatos a un programa con seguimiento: ocho semanas seguidas (las últimas terminadas) con todas sus sesiones, o
// que ha mirado «hablar con Pelayo» (una nota 'hablar'). hablar: [{ atleta_id, creada_en }]
export function candidatos(filas = [], hoy, hablar = []) {
  const por = new Map();
  for (const w of (filas || []).filter((x) => terminada(x, hoy) && Number(x.total) > 0 && x.cierre !== 'pausa')) (por.get(w.atleta_id) || por.set(w.atleta_id, []).get(w.atleta_id)).push(w);
  const out = new Map();
  for (const [id, ws] of por) {
    const ult = ws.sort((a, b) => String(a.inicio).localeCompare(String(b.inicio))).slice(-8);
    if (ult.length === 8 && ult.every((w) => Number(w.hechas) >= Number(w.total))) out.set(id, { atleta_id: id, motivo: 'ocho semanas seguidas con todo hecho' });
  }
  for (const h of hablar || []) if (!out.has(h.atleta_id)) out.set(h.atleta_id, { atleta_id: h.atleta_id, motivo: `miró «hablar con Pelayo» el ${String(h.creada_en).slice(8, 10)}/${String(h.creada_en).slice(5, 7)}` });
  return [...out.values()];
}
// (95) Lo que ha hecho la app esta semana (la que empieza el lunes de hoy) y la pasada: semanas preparadas, subidas de
// carga, pausas, repeticiones y viajes. viajes: notas 'viaje' [{ desde, hasta }]
export function loQueHizo(filas = [], hoy, viajes = []) {
  const lunes = lunesDe(hoy);
  const de = (l) => (filas || []).filter((w) => lunesDe(w.inicio) === l);
  const esta = de(lunes), pasada = de(sumar(lunes, -7));
  return {
    preparadas: esta.length,
    subidas: esta.reduce((n, w) => n + (Number(w.sube) || 0), 0),
    conSubidas: esta.filter((w) => Number(w.sube) > 0).length,
    pausas: pasada.filter((w) => w.cierre === 'pausa').length + esta.filter((w) => w.cierre === 'pausa').length,
    repiten: pasada.filter((w) => w.cierre === 'repetir').length,
    pasoSolo: pasada.filter((w) => w.cierre === 'auto').length,
    viajes: (viajes || []).filter((v) => v.desde && v.hasta && String(v.desde).slice(0, 10) <= sumar(lunes, 6) && String(v.hasta).slice(0, 10) >= lunes).length,
  };
}
// (99) La hoja de cálculo del piloto: una fila por atleta y semana (CSV con punto y coma, para Excel en español)
const celda = (v) => { const t = v == null ? '' : String(v); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function csvPiloto(filas = [], nombres = new Map()) {
  const cab = ['Atleta', 'Semana del plan', 'Lunes', 'Plan', 'Sesiones', 'Hechas', 'Ejercicios cambiados', 'Subidas de carga', 'Cierre', 'Tal cual'];
  const inicio = new Map();
  for (const w of filas || []) if (!inicio.has(w.atleta_id) || w.inicio < inicio.get(w.atleta_id)) inicio.set(w.atleta_id, w.inicio);
  const lineas = [...(filas || [])].sort((a, b) => String(nombres.get(a.atleta_id) || '').localeCompare(String(nombres.get(b.atleta_id) || ''), 'es') || String(a.inicio).localeCompare(String(b.inicio)))
    .map((w) => [nombres.get(w.atleta_id) || 'Sin nombre', Math.floor(diasEntre(inicio.get(w.atleta_id), w.inicio) / 7) + 1, String(w.inicio).slice(0, 10), w.bloque || '', w.total, w.hechas, w.cambios, w.sube, w.cierre || '', talCual(w) ? 'sí' : 'no']);
  return [cab, ...lineas].map((l) => l.map(celda).join(';')).join('\r\n');
}

// ---------- (91) Stripe frente a la app ----------
// texto: lo que pega de Stripe (la lista de suscripciones, copiada o exportada en CSV): por cada línea, el correo y el estado
// (active, trialing, past_due, canceled, incomplete…). atletas: [{ email, estado, nombre }] de FBE Esencial.
// (en inglés, como los exporta Stripe, o en español, como los enseña su panel)
const ESTADOS = {
  incomplete_expired: 'incomplete_expired', past_due: 'past_due', trialing: 'trialing', active: 'active', unpaid: 'unpaid', canceled: 'canceled', cancelled: 'canceled',
  incomplete: 'incomplete', paused: 'paused', activa: 'active', activo: 'active', prueba: 'trialing', vencida: 'past_due', vencido: 'past_due', impagada: 'unpaid',
  cancelada: 'canceled', cancelado: 'canceled', pausada: 'paused', incompleta: 'incomplete',
};
export function leerStripe(texto = '') {
  const out = new Map();
  for (const linea of String(texto).split(/\r?\n/)) {
    const email = (linea.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0];
    if (!email) continue;
    const resto = linea.replace(email, ' ');
    const k = Object.keys(ESTADOS).find((x) => new RegExp(`(^|[^a-z_])${x}([^a-z_]|$)`, 'i').test(resto));
    const est = k ? ESTADOS[k] : null;
    const e = email.toLowerCase();
    if (!out.has(e) || est === 'active' || est === 'trialing') out.set(e, est);
  }
  return out;
}
export function stripeFrenteApp(texto, atletas = []) {
  const stripe = leerStripe(texto);
  const app = new Map((atletas || []).filter((a) => a.email).map((a) => [String(a.email).toLowerCase(), a]));
  const sinAcceso = [], deBajaYDentro = [], impagados = [], sinStripe = [];
  for (const [email, est] of stripe) {
    const a = app.get(email);
    const activa = ['active', 'trialing'].includes(est);
    if (activa && (!a || a.estado === 'invitado')) sinAcceso.push({ email, nombre: a?.nombre || null, motivo: a ? 'no ha activado su cuenta' : 'no tiene ficha en la app' });
    if (['canceled', 'cancelled', 'incomplete_expired'].includes(est) && a && a.estado !== 'baja') deBajaYDentro.push({ email, nombre: a.nombre });
    if (['past_due', 'unpaid'].includes(est) && a) impagados.push({ email, nombre: a.nombre });
  }
  for (const [email, a] of app) if (!stripe.has(email) && a.estado !== 'baja') sinStripe.push({ email, nombre: a.nombre });
  return { leidas: stripe.size, sinAcceso, deBajaYDentro, impagados, sinStripe };
}

// ---------- (92) ¿Por qué te vas? (la lista vive con las respuestas: la usa también la hoja del atleta) ----------
export { MOTIVOS_BAJA };

// ---------- (97) El tope de avisos: cuántos le quedan hoy y esta semana ----------
// enviados: fechas 'AAAA-MM-DD' de sus avisos automáticos de FBE Esencial; tope: { dia: bool, semana: n | null }
export function topeAlcanzado(enviados = [], hoy, tope = {}) {
  const lunes = lunesDe(hoy);
  if (tope.dia && enviados.filter((d) => d === hoy).length >= 1) return 'dia';
  if (Number(tope.semana) > 0 && enviados.filter((d) => d >= lunes && d <= hoy).length >= Number(tope.semana)) return 'semana';
  return null;
}
