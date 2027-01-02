// (v0.207) Que la app compila, y que lo que se descarga al abrirla no crece sin darnos cuenta.
//   node test/compila.test.mjs
// 1. npm test también compila la app, con las mismas opciones que la construcción (scripts/opciones-build.mjs), sin
//    escribir nada. En la v0.177 un import repetido rompía la compilación y no se vio hasta la prueba completa.
// 2. Presupuesto de peso: lo que se descarga y se procesa al abrir la app (app.js con todo lo que importa de entrada, y
//    los estilos) no puede pasar de PRESUPUESTO. Si una mejora de verdad lo necesita, se sube aquí a propósito (y se
//    dice en el README); si una versión lo baja, se baja también, para que no vuelva a crecer.
import * as esbuild from 'esbuild';
import { gzipSync } from 'node:zlib';
import { join, relative } from 'node:path';
import { opcionesApp, opcionesWorker, soloAscii, PRODUCCION, archivosDeArranque, trozosSoloCoach } from '../scripts/opciones-build.mjs';
import { cssDelCoach, separarCssPorTrozos, duenosDeCodigo } from '../scripts/css-coach.mjs';
import { cubos } from '../scripts/css-cubos.mjs';
import { sinMuertas } from '../scripts/css-muertas.mjs';
import { estiloPortada, marcadoPortada } from '../scripts/portada.mjs';
import { readFileSync } from 'node:fs';

// En KB (1024 bytes). «gz»: lo que viaja por la red (comprimido); «crudo»: lo que el móvil tiene que leer y procesar.
// (v0.207: el código al abrir bajó de 2974 KB a unos 2050 con la lista de las ilustraciones; los estilos, 1068 KB)
// (v0.208: a unos 1680 KB, 568 comprimido: las hojas de Hoy al abrirlas, lo de Revisar fuera del atleta, el texto de la
// política al leerla y lo ligero de la sesión aparte)
// (v0.209: los estilos, de 1068 a unos 920 KB, 189 a 165 comprimido: los que solo usa el coach van aparte, scripts/css-coach.mjs)
// (v0.210: unos 875 KB, 155 comprimido: los de cada pantalla que no sale al abrir van con su trozo, y ni esos ni los del coach
// cambian quién gana un empate de la cascada: las reglas que podrían hacerlo se quedan en el común o llevan copias detrás)
// (v0.232: 1790 KB crudo con FBE Esencial; lo de antes de empezar, sus pantallas y las marcas ya van en su trozo; el
// comprimido, igual)
// (v0.252: 606 KB comprimido; la lista de novedades de la política, al abrir el aviso: se baja a 607)
// (v0.258: estilos a 902 KB: la v0.257 se quedó a 19 bytes de los 900 y el reparto deja en el común una regla de la gráfica
// del perfil, .perfil-punto.atipico, en cuanto una palabra del arranque —«mal», la cara de «¿Cómo llegas hoy?»— coincide con
// una clase que podría pisarla; lo nuevo de cada pantalla sigue yendo con su trozo)
// (v0.261: belleza A para las dos apps, a propósito: estilos a 912 KB (162 comprimido) y código a 608 comprimido. Es la
// carcasa (la barra flotante, «Tu sesión», la cabecera) y Hoy, que salen al abrir: no pueden ir en un trozo. Las reglas de
// lo de cada pantalla van con su trozo y las del común llevan la clase doble para no obligar a copiar las de los trozos)
// (v0.262: belleza B, estilos a 914 KB: casi todo va con el trozo de su pantalla (la sesión, Progreso, la ayuda); al común
// solo llegan los retoques de piezas que salen al abrir)
// (v0.263: belleza C, estilos a 916 KB: la X de las hojas, las tiras de chips y el aro del avatar salen en todas partes)
// (v0.264: belleza, segunda vuelta, sin subir: lo que retocaba reglas que ya existían se hizo en su sitio)
// (v0.265: tercera vuelta, estilos a 918 KB (163 comprimido): los interruptores con su forma, el filo de luz de las
// ilustraciones en oscuro y las pestañas de Progreso con la letra grande salen al abrir; lo demás, con su trozo)
// (v0.268: 151-200, segunda vuelta, estilos a 919 KB: «Tu día» como línea de tiempo y el aro del descanso en la tira de la
// semana salen al abrir (medio KB); «Tus meses» y «Tus semanas», con su trozo. Las reglas nuevas llevan :not(#n) para que el
// reparto no arrastre al arranque reglas de los trozos con la misma especificidad)
// (v0.269: código a 610 comprimido, a propósito: las ilustraciones nuevas de 151-200 de los vacíos, los avisos y el panel
// van en la lista de las ilustraciones, que se espera al abrir (unos 36 bytes comprimidos cada una); las de pantallas que se
// cargan aparte (portadas del perfil y, cuando lleguen, el final de la sesión, su historia y las cabeceras de Progreso), en
// datos/imagenes-trozos.json, que viaja con esas pantallas y no cuenta aquí)
// (v0.270: estilos a 920, a propósito: los dos avisos que salen al abrir llevan su ilustración (la versión nueva, en el
// círculo de la píldora, y «Ponla en tu pantalla de inicio», en lugar del icono), unos 400 bytes; comprimido, sigue en 163.
// Los vacíos del panel de coach van en la lista de los trozos, que viaja con el panel)
// (v0.272: código a 612 comprimido, a propósito: los gestos de la app (la barra de abajo, las historias, la regla de «Tu
// peso») viven en sus trozos, pero cada uno deja en el arranque el gancho que lo pide y sus marcas en la barra y en Hoy,
// unos 900 bytes entre la v0.271 y esta; la v0.271 se quedó a 49 bytes del tope)
// (v0.274: estilos a 924 y 164 comprimido, y código a 613 comprimido, a propósito: Hoy es lo que se ve al abrir la app,
// y su orden nuevo (los tramos con su título, «Tu día» arriba, las dos filas que se deslizan, el vídeo de la semana en el
// estante, las filas de acciones y los textos largos en tres líneas con «Leer más») va en el arranque: 25 reglas, 3,4 KB
// de estilos, y unos 600 bytes de código. La pila de avisos y «¿Qué necesitas?» recogida van con sus trozos)
// (v0.278: estilos a 928, a propósito: la luz y la materia son de toda la app y van en el arranque: la luz cálida de
// noche (las superficies y el texto en los tres temas), las sombras que siguen a la hora, el reflejo de la barra de abajo,
// las fotos de los platos en oscuro, los dibujos de línea de los vacíos con la noche de la marca y la tarjeta de Hoy en dos
// planos: 4,3 KB. Las hojas de los diales de la v0.277 salieron del arranque: 12 KB de código menos)
// (v0.279: estilos a 929: el afinado medido pantalla a pantalla toca piezas del arranque —la cabecera pegada con el
// nombre entero, la marca y los títulos con letra «Muy grande», «Leer más» con 44 px de toque y el hueco de las filas de
// Hoy—: 1 KB)
// (v0.285: código otra vez a 610 comprimido, el de la v0.270: el trazado del lobo ya no viaja en el código; la app lo lee
// del index.html, donde va una vez escondido (loboD() en ui/lobo-trazo.js): 12 KB menos, 6 comprimidos. Tras las tres
// tandas de 201-350, el arranque pesa menos que antes de empezarlas: 1778 KB y 607 comprimidos, frente a 1783 y 610)
// (comunidad a tu medida, migración 113: código a 1793 KB y 611 comprimido, a propósito. Lo de sus botones va con la pantalla
// Equipo, no al abrir (datos/api-medida.js, logica/comunidad-medida.js y ui/comunidad-borradores.js: al principio sumaba 9 KB al
// arranque); en datos/api.js, que sí se carga al abrir, quedan la sonda de la 113, las columnas nuevas del muro y de los
// comentarios, la pausa en el número de la pestaña, las notas de voz que se borran de Storage y lo que lleva cada aviso en
// Revisar: unos 2,9 KB, 1,2 comprimidos. Los estilos, sin subir: las reglas nuevas llevan :not(#n) y van con su trozo)
// (belleza de la comunidad, 30/11/2026: código a 1773 KB y 605 comprimido, por debajo de lo de antes de la 113. Hoy solo usaba
// la tarjeta del aniversario de ui/Celebracion.jsx, y por ella se cargaban al abrir el resto de «momentos y celebración» (las
// reacciones, las pegatinas, los momentos, los hitos, «<Mes> en el equipo»): ahora van en ui/CelebracionEquipo.jsx, con la
// pantalla Equipo, y sus estilos con su trozo. Estilos, igual: 929)
// (comunidad, segunda tanda, migración 114: código a 1776 KB y 607 comprimido, a propósito. Lo de sus botones va con la pantalla
// Equipo (datos/api-comunidad114.js, logica/comunidad114.js, ui/ComunidadTanda2.jsx), y también lo de la 114 que api.js solo usa con
// Equipo abierto (lo destacado, las reacciones de los comentarios, comentar con una foto). En el arranque quedan: en datos/api.js, la
// sonda (una sola para la 113 y la 114), las columnas nuevas del muro y de los comentarios, el muro de una sola publicación (la de un
// enlace o un aviso), la barra de la subida de fotos y las cuentas de las encuestas anónimas (también en Perfil > Guardados); en
// logica/comunidad.js, las encuestas anónimas y de varias; en ui/comunidad-local.js y en la app, apuntar la publicación de un enlace
// (#equipo/<id>) al abrir; y las dos tablas nuevas de la copia. Unos 2,6 KB, 1,5 comprimidos. Estilos, igual: 929. Las reglas nuevas
// van con su trozo y no devuelven al común reglas de otras pantallas: los iconos llevan su clase (ieq-*, con dos :not(#n): una regla
// «.algo svg», o una clase que solo llega por un componente, choca con las de cualquier pantalla) y las caras se miden por su caja)
// (protocolos FBE, migración 115: código a 1777 KB y 607 comprimido, a propósito. La pantalla, su catálogo, sus botones
// (datos/api-protocolos.js), la tarjeta de Hoy y lo del coach van aparte; en el arranque quedan: la pestaña y si se ve
// (logica/protocolos-ver.js, en la app), la tarjeta de Hoy pedida con perezoso, el aviso «Tus protocolos» en Ajustes →
// Avisos, sus dos funciones de consulta en la lista de las que no vacían lo recordado, guardar las preferencias sin
// «protocolos» en una base sin la 115 (ahora en un bucle, para los tres avisos nuevos) y sus datos en «Descargar mis
// datos». Unos 0,9 KB, 0,1 comprimidos. Estilos, igual: 929; las reglas nuevas llevan :not(#n) y van con su trozo)
// (protocolos, otras 20 + 100 mejoras y migración 117: código a 1778 KB y 608 comprimido, a propósito. Todo lo de la pantalla,
// la tarjeta de Hoy, la ficha del coach y Revisar va en sus trozos; en el arranque quedan: la versión de la política con o sin
// la 117 y sus dos funciones de consulta (datos/api.js), el enlace directo #protocolo/<id> (al abrir la app y con ella
// abierta) y abrir dentro de la app ese enlace cuando llega por el chat. Unos 1,4 KB, 0,4 comprimidos. Estilos, igual: 929)
// (FBE Equipo, cuestionario completo y «Entrenar con cabeza», migración 119: código a 1780 KB y 608 comprimido, a propósito.
// Los pasos nuevos, la ficha del coach, las 14 fichas, sus imágenes y lo leído van en sus trozos (y la limpieza de lo nuevo
// del cuestionario se carga al guardarlo); en el arranque quedan: la versión de la política con o sin la 119 y su consulta,
// guardar el cuestionario y borrar lo de salud en una base sin la 119, el paso «Mide tu cintura» de los primeros pasos y la
// tarjeta de Hoy por cargar. Unos 2 KB, menos de 0,1 comprimidos. Estilos, igual: 929)
// (3/12/2026, capítulo de técnica: código a 1781 KB y 609 comprimido, a propósito: las seis figuras de ejercicio nuevas
// —cuello, encogimientos y elevación de rodillas— van en la lista de las ilustraciones, que se espera al abrir (las de los
// ejercicios salen en Hoy, la sesión y las guías), y la ficha lee dos campos más, los detalles y «Si te molesta». Lo que
// hace con ellos, la ficha nueva de Aprende y el aviso, en sus trozos)
// (y 1783 KB con la migración 120: la versión de la política con o sin la 120 y su sonda, «Tengo la tensión alta» en las
// preguntas de salud y guardarlas en una base sin la 120. Estilos a 930: los botones de frase (.chip-frase) los usa ahora
// también la corrección de vídeos y pasan a los comunes; comprimido, igual)
// (y 1784 KB, 610 comprimido, el 3/12/2026, con el capítulo de descansos: el descanso según el tipo de ejercicio y el de
// entre vueltas de una superserie van en la sesión y en los ajustes, que se abren al arrancar; las frases, la ficha 21 y
// los avisos, fuera)
// (y el 4/12/2026: en Semana, las dos líneas del reparto llevan su hueco guardado para que la pantalla no se mueva al
// cargar; cabe en el mismo tope)
// (y los estilos, 931 KB y 165 comprimido, el 4/12/2026, con el capítulo de distribución y frecuencia: no hay estilos
// nuevos, pero unas diez reglas que iban con su pantalla (unos 900 bytes: la escalera de marcas, el radar, la revisión)
// pasan a las comunes porque su código se reparte ahora en más trozos)
// (y 1785 KB, el 4/12/2026, con el mismo capítulo: «Empezar por la sesión que se saltó» va en Hoy, que se abre al
// arrancar, y tiene que pintarse a la primera para que la pantalla no se mueva; unos 800 bytes. Comprimido, igual)
// (y 1786 KB, el 4/12/2026: con lo de Esfuerzo, Sobrecarga y Volumen ya publicado, lo de este capítulo queda 150 bytes por
// encima de 1785. Comprimido, igual)
// (y 1787 KB, 611 comprimido, el 4/12/2026, con el capítulo de periodización: «Dónde estás» («Semana 5 de 8 · Volumen ·
// descarga en la semana 8») sustituye a la semana y el foco en la tarjeta de Hoy, que se pinta al abrir; unos 1.000 bytes.
// Lo de carga, descansos y técnicas avanzadas va todo en sus trozos)
// (y 1790 KB, 612 comprimido, y 933 de estilos, el 4/12/2026, con el capítulo de nutrición, cardio y suplementos: el
// catálogo de suplementos crece (los niveles de cada uno y dos nuevos, unos 1.300 bytes) y lo usa la tarjeta de
// suplementos de Hoy, que se pinta al abrir; los días de más cambian el objetivo de cada día en el resumen de nutrición
// (unos 800) y el aviso de intervalos va con el cardio (unos 500). Los estilos, las fases del plan del año en la revisión)
// (y 1791 KB, el 5/12/2026, con la belleza por capítulos: el mapa muscular sin rótulos para las fichas y el estado de cada
// punto en la barra de tiempo del vídeo van en código que se carga al abrir, y el reparto de trozos cambia un poco al
// cargar el mapa aparte; unos 300 bytes. Comprimido, igual)
// (5/12/2026, tres rondas más de belleza por capítulos) Pelayo sube el tope de lo que se descarga al abrir «hasta 10 KB»
// (comprimido) para que Hoy, la sesión, Nutrición y la tarjeta de suplementos lleven sus mejoras: 5 KB para el código
// (612 → 617) y 5 KB para los estilos (165 → 170); sin comprimir, lo que eso da de sí (1791 → 1806 y 933 → 963).
// (app de iPhone, rama app-ios: código a 611 comprimido: ui/nativo.js, lo que hace que la web sepa que va dentro de la app
// y se porte como instalada, y el paso de la vibración a la nativa, tienen que estar desde el primer instante; lo demás
// de la app de iPhone va en su trozo. Revisar al unirla a main)
// (app de iPhone, Salud sin atajos y avisos del propio iPhone: código a 1793 sin comprimir. Lo que tiene que estar al abrir:
// mandar Salud al entrar en la app (App.jsx), el paso de las notificaciones y del aviso del descanso a los del iPhone
// (datos/push.js, datos/api.js, ui/nativo.js) y la llamada a la hoja de Salud de la app; la hoja, lo que lee Salud y lo
// que programa los avisos van en sus trozos. Comprimido sigue en 611)
// (rama app-ios con la main del 30/11/2026, la belleza de la comunidad: 1776 KB y 606 comprimido. Es lo de main, 1773 y 605,
// más lo de la app de iPhone que tiene que estar al abrir; los 1793 y 611 de antes eran con la main de la 113, más pesada)
// (10/12/2026, rama app-ios con la main de la v0.312: el tope de main, 1806 y 617, mas lo de la app de iPhone que tiene que
// estar al abrir. Medido: 1801 KB y 618 comprimido; la main sola, 1799 y 617)
// (10/12/2026, la app de iPhone ya unida a main: 1803 KB y 618 comprimido, con 57 bytes libres. El aviso del App Store
// (logica/app-store.js) decide en Hoy si se ofrece y cambia el primer paso «Ponla en tu pantalla de inicio» por
// «Descárgala del App Store»: eso tiene que estar al abrir; la tarjeta va en su trozo. 700 bytes comprimidos: 619)
// (11/12/2026, mejoras nativas de la app de iPhone) lo que tiene que estar al abrir: lo de mañana para los widgets (lo
// calcula Hoy con el plan que ya tiene), «Empezar» de Siri, Atajos y los avisos (#empezar, en AtletaApp) y la llamada al
// entrar que pide el buscador del iPhone y la foto del coach (todo lo demás va en sus trozos: ui/app-extra.js,
// ui/widgets-app.js, ui/fondo.js, y las dos ilustraciones nuevas en datos/imagenes-trozos.json). Medido: 1803 KB y 634558
// bytes comprimidos, 190 por encima del tope de 619: 620
// (14/12/2026, IA del iPhone, segunda tanda, v0.322) código a 621 comprimido, a propósito: con lo que esa tanda deja en el
// arranque (sus pantallas van en sus trozos), 635345 bytes medidos aquí y 635415 en GitHub, 24 por encima del redondeo de 620
// (14/12/2026, IA del iPhone tercera tanda y tanda de diciembre, v0.323 y v0.324) código a 622 comprimido y estilos a 966 KB
// (171 comprimido), a propósito: «Tu año» (la historia, frente al año anterior, el tipo de atleta y los objetivos) sigue en el
// arranque porque Hoy y Progreso lo enseñan: en su propio trozo, el reparto de esbuild partía el arranque en seis archivos
// más y pesaba más comprimido. Al abrir quedan también los accesos rápidos del icono y la marca de la serie para «Hecha»;
// la voz, la subida en segundo plano y lo de la IA van en sus trozos. Estilos: los de «Tu año», el botón de escuchar y
// algunas reglas de la IA que el reparto deja en el común. Medido: 1852341 y 636791 bytes; estilos, 988432 y 174834
// (14/12/2026, nativas, v0.325) código a 623 comprimido, a propósito: al abrir quedan lo poco que lleva lo nativo fuera de
// sus trozos (la elección de ejercicio compartida por «Compartir» y los vídeos de la pantalla bloqueada, la columna del
// VO2max y del ciclo en la tabla de Salud, y las dos llamadas nuevas de la base); la cámara, el plan del reloj, la hoja de
// Ajustes y lo de Salud van en sus trozos. Medido: 1853259 y 637458 bytes
// (la misma noche, lo que Pelayo dejó a mi criterio: la pregunta del ánimo y su escala, el ánimo al guardar el check-in
// sin la 131, y el día del ciclo en «Tu día» de Hoy; lo de Salud, en su trozo. Medido: 1854030 y 637680 bytes)
// (manual de la app, 14/12/2026, noche: lo que necesita la app al abrir para abrirlo con #manual, logica/manual-ruta.js,
// y su enchufe en AtletaApp; sus textos, su hoja y su lista de capturas van en su trozo. Medido: 1855203 y 638278 bytes)
// (1.0.4, 15/12/2026: las zonas de pulso, la carrera al reloj y la menopausia. Al abrir solo queda lo de siempre: comprobar
// las zonas de lo hecho, guardar sin ellas si falta la 132, borrar la menopausia y los dos enchufes perezosos; el cálculo,
// el botón y la barra van en sus trozos. Medido: 1856830 y 639340 bytes)
// (y el manual, aún sin quien va por su cuenta: la comprobación de verManual. Medido: 1858075 y 639877 bytes)
// (FBE Esencial en el App Store, 15/12/2026: al abrir, comprobar con el iPhone lo que tiene pagado quien va por su cuenta,
// el aviso de «Volver a FBE Esencial» y la fila de «Tu suscripción»; los planes, la compra y crear la cuenta van en sus
// trozos. Medido: 1858761 y 640078 bytes)
// (la travesía y Aprende para el App Store, 15/12/2026: código a 1818 y 627 comprimido, a propósito. Al abrir hacen falta
// los enlaces de Aprende y de la travesía (los del buscador del iPhone, los compartidos y el widget llegan al abrir la app:
// logica/aprende-ruta.js, ui/aprende-ir.js y ui/travesia-ir.js) y lo que el widget «Tu travesía» y la vibración de cada
// momento piden a la tarjeta de Hoy; lo pesado va al vuelo: ui/widgets-app.js, el índice de Aprende (logica/aprende-indice.js)
// y el repaso del aviso (ui/apuntes-repaso.js, logica/apuntes-repaso.js), que al principio sumaban 11 KB. Medido: 1861734 y
// 641658 bytes. Estilos a 970: las reglas nuevas llevan :not(#n), pero la cascada deja en el común algunas que no parte
// (los iconos de la postal y del sello, la barra de «Seguir leyendo» y los fotogramas de la portada). Medido: 993676 y 175631)
// (v0.329.2, 15/12/2026, noche) +0,5 KB: los vídeos de YouTube de la app de iPhone por la página puente de la web (el
// «Error 153»: el reproductor, que está al abrir por el chat, elige entre YouTube directo y la página puente y habla con la
// que toque). Medido: 1862202 y 641885 bytes
// (v0.330.2, 16/12/2026) +1 KB: las compras promocionadas del App Store (la app escucha la tienda desde que arranca, para
// no perder la compra que llega antes de abrir la pantalla de FBE Esencial) y el aviso del App Store con su enlace.
// Medido: 1863193 y 642263 bytes
// (1.0.5, tanda de FBE Esencial, 16/12/2026) cabe en lo mismo: lo nuevo va en sus trozos (la marca de su objetivo usa las
// cuentas de Progreso, que ya están al abrir; la racha compartida, un trozo propio). Medido: 1863535 y 642606 bytes
// (app de Android, rama app-android, 16/12/2026) +1 KB: saber si es la app de Android (sin los plugins del iPhone), su token
// de Google para los avisos (la 135) y los textos de Health Connect que están al abrir. Medido: 1864543 y 643003 bytes
// (v0.336.1, 18/12/2026, noche) −236 KB (−78 comprimidos): las tarjetas de Hoy que solo salen algunos días o a algunos
// atletas (carrera, informe del bloque, tu mes, tu año, viaje, suplementos, objetivos, vídeo de la semana, directo, el
// estante «Para aprender») y el plan de la semana, que se abre al tocar, pasan a sus trozos; la
// tarjeta del cardio pide en su trozo la pauta de carrera y el metrónomo. Lo que se pedía con ellas y Hoy necesita desde
// el principio (los datos de suplementos, objetivos y calendario; la ficha de una lista de música; si una pauta es de
// carrera) queda al abrir en archivos pequeños (ui/atleta/cargas-hoy.js, musica-ficha.js, carrera-pauta.js). El aviso de
// medallas nuevas se queda al abrir: abre su hoja solo al entrar y, si llega un momento después, tapa lo que se toca.
// Medido: 1622587 y 563187 bytes; estilos, 980050 y 173303
const PRESUPUESTO = {
  // (18/12/2026, rendimiento) +1 KB: ponerse al día cada vez menos sin tocar nada, el tope de las lecturas y las partes del arranque
  // (18/12/2026, rendimiento 2) +2 KB: lo ya visto hoy, guardado en el móvil para volver a abrir la app (ui/recuerdos-guardados.js)
  // y la medida «hasta ver Hoy entero». Medido: 1627320 y 565057 bytes
  // (22/12/2026, «la tanda de ordenar», v0.366.0) código a 554 comprimido, a propósito: +1 KB. La tanda deja al abrir lo
  // justo (que una pista de la primera vez quede apuntada al hacer lo que explica, ui/comunes.jsx, y la cabecera de Logros
  // que pinta Progreso, ui/Logros.jsx; lo demás va en sus trozos) y el tope se había quedado a 8 bytes: los nombres de los
  // trozos cambian con cada versión y mueven el comprimido unas decenas de bytes, más en GitHub que aquí. El bloque 4 no
  // añade nada al arranque y aun así se pasó. Medido: 1611079 y 566752 bytes aquí; 566798 en GitHub (15 por encima de 553)
  // (2/1/2027, v0.381.0) código a 555 comprimido, a propósito: +1 KB. En el día: las lecturas directas del iPhone (lo que hay al
  // abrir es solo decidir el camino; el resto va en su trozo), las lecturas que ya no se repiten, la sesión en un viaje (166) y
  // que lo que llega tarde de la base no pise lo recién apuntado. Con la sesión en un viaje quedaban 6 bytes, y el comprimido
  // se mueve unas decenas entre aquí y GitHub. Medido: 1611537 y 567802 bytes antes de lo último
  js: { crudo: 1590, gz: 555 },
  // (belleza de lo nuevo, 14/12/2026, noche: «Día 12 de tu ciclo» en Hoy, que está al abrir, y lo que la cascada no deja
  // partir por pantallas: los movimientos dentro de «reducir movimiento» y sus @keyframes. Medido: 990819 y 175219 bytes)
  // (tanda de la noche del 15 al 16/12/2026, FBE Esencial en el App Store: +2,5 KB sin comprimir, lo mismo comprimido) la
  // pantalla de los planes se abre ahora también desde Ajustes («Añade la nutrición», «Pásate al anual»): como desde el trozo
  // de Ajustes se llega a todo lo que alcanza la pantalla de los planes, el reparto de estilos deja en el común, para no
  // cambiar empates de la cascada, unas reglas que antes iban con ese trozo (perfiles de sonido, comunidad, cocina).
  // Medido: 996230 y 176127 bytes
  // (v0.331.2, 16/12/2026, el reloj desde «Empezar» y con el RPE: +1 KB sin comprimir, sin CSS nuevo) al cambiar el trozo de
  // la sesión, el reparto copia al común cinco reglas más para no cambiar empates (el «antes» del reloj de la sesión y de
  // «La última vez», el tempo y la respuesta de Pelayo). Medido: 997669 y 176337 bytes
  // (tanda del fin de semana, 18/12/2026, accesibilidad: +1 KB) las iniciales de los avatares, las letras de los días y la cuenta
  // atrás de la píldora, pintadas con la hoja de estilos (para que lo que se ve coincida con lo que lee VoiceOver), y la tarjeta
  // que se toca entera con un botón dentro. Medido: 980687 y 173467 bytes
  // (tanda del fin de semana, punto 10, adelgazar los estilos: −7,5 KB) fuera las reglas cuyas clases no salen en ningún sitio
  // y las declaraciones que pisa del todo otra más abajo en su mismo archivo (mismo selector y @media); capturas de cada pestaña
  // antes y después, en claro y oscuro, iguales. Medido: 973179 y 172468 bytes (con margen para la accesibilidad de la rama)
  // (21/12/2026, el chat más como WhatsApp: +0,7 KB) las listas y las citas de los mensajes (las pinta el texto de cualquier
  // hilo, así que van en el común) y los movimientos de un emoji solo al llegar (sus @keyframes se quedan en el común).
  // Medido: 976058 y 173131 bytes
  // (21/12/2026, tandas 2 y 3 del chat como WhatsApp: +0,8 KB) los eventos del chat, la franja del aviso de ausencia, las
  // etiquetas de las conversaciones, la barra de la nota de voz que sigue sonando (sale en cualquier pantalla) y la hoja de
  // borrar una pegatina tuya. Medido: 976817 y 173248 bytes
  // (21/12/2026, «de alto nivel» 1: +3,4 KB) las gráficas de las respuestas a tu historial, «Con lo que tengo», «En sus notas y
  // check-ins», el bloque resumido, las fotos alineadas, los macros de una receta y la cuenta de repeticiones de la cámara.
  // Medido: 980201 y 173800 bytes
  // (22/12/2026, −19 KB) al montar la app se quitan las declaraciones que otra pisa siempre (scripts/css-muertas.mjs).
  // Medido: 961000 y 172200 bytes
  css: { crudo: 942, gz: 169 },
};

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const raiz = new URL('..', import.meta.url).pathname;
const kb = (n) => Math.round(n / 1024);

console.log('La app compila');
// (los avisos que de verdad son fallos: un import de algo que no existe da undefined, sin error)
const GRAVES = new Set(['import-is-undefined', 'duplicate-object-key', 'duplicate-case', 'equals-nan', 'assign-to-constant', 'assign-to-import', 'call-import-namespace', 'direct-eval']);
const graves = (r) => r.warnings.filter((w) => GRAVES.has(w.id)).map((w) => `${w.id}: ${w.text} (${w.location?.file}:${w.location?.line})`);
let w = null, r = null;
try {
  w = await esbuild.build({ ...opcionesWorker(raiz), logLevel: 'silent' });
  r = await esbuild.build({ ...opcionesApp(raiz, { rutaWorker: 'chunks/analisis-PRUEBA.js', poseDir: 'modelos/pose-prueba/' }), ...PRODUCCION, outdir: join(raiz, 'dist-prueba'), write: false, logLevel: 'silent' });
} catch (e) {
  check(false, `la app compila: ${(e.errors || []).slice(0, 3).map((x) => `${x.text} (${x.location?.file}:${x.location?.line})`).join(' | ') || e.message}`);
  console.log(`\n${ok} correctas, ${fallos} fallidas`);
  process.exit(1);
}
check(!!w && !!r, `la app y el worker del análisis compilan (${r.outputFiles.length} archivos)`);
const g = [...graves(w), ...graves(r)];
check(g.length === 0, `sin avisos que sean fallos (un import de algo que no existe, una clave repetida…)${g.length ? `: ${g.slice(0, 3).join(' | ')}` : ''}`);
let ascii = null;
try { soloAscii(w.outputFiles[0].text, 'El worker'); for (const f of r.outputFiles) if (/\.(js|css)$/.test(f.path)) soloAscii(f.text, relative(raiz, f.path)); } catch (e) { ascii = e.message; }
check(!ascii, `todo lo empaquetado es ASCII (un carácter con tilde dentro de una expresión regular rompe la app)${ascii ? `: ${ascii.slice(0, 200)}` : ''}`);

console.log('\nLo que se descarga al abrir la app');
const { app, arranque } = archivosDeArranque(r.metafile);
const porRuta = new Map(r.outputFiles.map((f) => [relative(process.cwd(), f.path), f.contents]));
const medir = (rutas) => rutas.reduce((t, f) => { const b = porRuta.get(f); return b ? { crudo: t.crudo + b.length, gz: t.gz + gzipSync(b, { level: 9 }).length } : t; }, { crudo: 0, gz: 0 });
// (con la lista de las ilustraciones: va en su propio trozo, pero se pide y se espera al abrir)
const lista = Object.entries(r.metafile.outputs).filter(([, o]) => Object.keys(o.inputs || {}).some((m) => m.endsWith('web/src/datos/lista-imagenes.js'))).map(([f]) => f);
const js = medir([...new Set([...arranque, ...lista])]);
// (v0.209) los estilos del atleta, sin los que solo usa el coach (van aparte, como en scripts/build.mjs)
const soloCoach = trozosSoloCoach(r.metafile);
const texto = (f) => Buffer.from(porRuta.get(f)).toString('utf8');
const jsRutas = [...porRuta.keys()].filter((f) => f.endsWith('.js'));
const rutaCss = [...porRuta.keys()].find((f) => /(^|\/)app\.css$/.test(f));
// (v0.210) con el dueño de cada clase mirando todo el código, como en scripts/build.mjs (para no cambiar empates de la cascada)
const lista0 = new Set(Object.entries(r.metafile.outputs).filter(([, o]) => Object.keys(o.inputs || {}).some((m) => m.endsWith('web/src/datos/lista-imagenes.js'))).map(([f]) => f));
const perezosos = new Set(jsRutas.filter((f) => !arranque.has(f) && !lista0.has(f) && !soloCoach.has(f) && /(^|\/)chunks\//.test(f)));
const extraCss = `${readFileSync(join(raiz, 'web/index.html'), 'utf8')}\n${marcadoPortada}\n${estiloPortada()}`;
const duenoDe = duenosDeCodigo({ textos: new Map(jsRutas.map((f) => [f, texto(f)])), coach: soloCoach, candidatos: perezosos, extra: extraCss });
const partesCss = cssDelCoach(sinMuertas(texto(rutaCss)).css, { jsCoach: jsRutas.filter((f) => soloCoach.has(f)).map(texto).join('\n'),
  jsOtros: `${jsRutas.filter((f) => !soloCoach.has(f)).map(texto).join('\n')}\n${extraCss}`, duenoDe });
// (v0.210) y sin los de cada pantalla que no sale al abrir (van con su trozo, como en scripts/build.mjs)
const partesTrozos = separarCssPorTrozos(partesCss.comun, { textos: new Map(jsRutas.map((f) => [f, texto(f)])), candidatos: perezosos, extra: extraCss, duenoDe });
// (v0.214) con las reglas «universales» metidas en cubos, como en scripts/build.mjs (scripts/css-cubos.mjs)
const comunCss = cubos(partesTrozos.comun).css, coachCss = cubos(partesCss.coach).css;
const css = { crudo: Buffer.byteLength(comunCss), gz: gzipSync(Buffer.from(comunCss), { level: 9 }).length };
const cssCoach = { crudo: Buffer.byteLength(coachCss), gz: gzipSync(Buffer.from(coachCss), { level: 9 }).length };
check(!!app && arranque.size >= 1 && lista.length === 1 && js.crudo > 0 && css.crudo > 0, `app.js y lo que importa de entrada: ${arranque.size} archivos, y la lista de las ilustraciones aparte`);
check(kb(js.crudo) <= PRESUPUESTO.js.crudo && kb(js.gz) <= PRESUPUESTO.js.gz, `código al abrir: ${kb(js.crudo)} KB (${kb(js.gz)} KB comprimido); como mucho ${PRESUPUESTO.js.crudo} (${PRESUPUESTO.js.gz}) · ${js.crudo} y ${js.gz} bytes`);
check(kb(css.crudo) <= PRESUPUESTO.css.crudo && kb(css.gz) <= PRESUPUESTO.css.gz, `estilos: ${kb(css.crudo)} KB (${kb(css.gz)} KB comprimido); como mucho ${PRESUPUESTO.css.crudo} (${PRESUPUESTO.css.gz}) · ${css.crudo} y ${css.gz} bytes`);
check(partesCss.reglas > 500 && kb(cssCoach.crudo) >= 100, `los del coach, aparte: ${partesCss.reglas} reglas, ${kb(cssCoach.crudo)} KB (${kb(cssCoach.gz)} comprimido) que el móvil de un atleta no descarga`);
check(partesTrozos.reglas > 1000 && partesTrozos.porTrozo.size >= 10, `los de cada pantalla, con su trozo: ${partesTrozos.reglas} reglas en ${partesTrozos.porTrozo.size} trozos`);
// (y si ha bajado mucho, que se baje el presupuesto: así no vuelve a crecer hasta donde estaba)
const holgura = (x, tope) => kb(x) >= tope * 0.85;
check(holgura(js.gz, PRESUPUESTO.js.gz) && holgura(css.gz, PRESUPUESTO.css.gz), `el presupuesto está ajustado (si lo de ahora queda más de un 15 % por debajo, toca bajarlo)`);

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
