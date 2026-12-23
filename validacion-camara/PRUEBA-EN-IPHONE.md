# Qué probar en el iPhone y cómo apuntarlo

El banco de pruebas de esta carpeta usa el modelo de puntos del cuerpo de la web (MediaPipe) dentro de un navegador. En el
iPhone la app usa el modelo de Apple, que solo funciona en el propio teléfono: **nada de lo que sigue se ha podido medir
aquí**. Son seis pruebas cortas. Cada una dice qué hacer, qué mirar y en qué columnas apuntarlo.

Las hojas para apuntar están en `plantillas/`: una fila por serie grabada. Se pueden abrir con Numbers o Excel. Cuando
estén rellenas, súbelas a la misma carpeta de Drive que los vídeos.

## Antes de empezar

- Apunta una vez el modelo de iPhone, la versión de iOS y la versión de la app (columna `telefono` y `version_app`).
- Graba como lo haría un atleta: el teléfono apoyado o en trípode, sin moverlo, con el cuerpo entero y la barra dentro del
  encuadre durante toda la serie.
- Empieza a grabar **antes** de acercarte a la barra (o de tumbarte en el banco) y para **después** de dejarla. Eso es justo
  lo que el banco de pruebas casi no tiene.
- Lo que está apagado (el modo experimental del contador y los ajustes nuevos) no se puede probar en el teléfono hasta que
  la sesión de la app ponga un interruptor de pruebas. Las pruebas 1 a 4 son de lo que la app hace hoy.

## Prueba 1 · El contador mientras grabas (hoja `iphone-contador.csv`)

Seis ejercicios, dos series de cada uno, una de lado y otra en diagonal: sentadilla, press de banca, peso muerto, dominadas,
remo con barra y press militar. Si puedes, una serie más de curl alterno con mancuernas y otra de flexiones.

En cada serie mira la pantalla (o grábala con la grabación de pantalla del iPhone y míralo después) y apunta:

| Columna | Qué apuntar |
|---|---|
| `reps_reales` | Las que has hecho de verdad, completas. |
| `numero_al_empezar` | Qué número marcaba justo antes de empezar la primera repetición. Lo correcto es 0. |
| `numero_al_acabar` | Qué número marcaba al terminar la última, antes de dejar la barra. |
| `numero_al_parar` | Qué número da al parar la grabación. |
| `bajo_el_numero` | `si` si en algún momento el número de la pantalla bajó. |
| `recorte_bien` | `si` si el recorte que propone deja fuera el rato de antes y de después, sin comerse ninguna repetición. |
| `nota` | Lo raro: se quedó en 0, contó al coger la barra, contó de dos en dos... |

Lo que más interesa saber: si en press de banca cuenta algo al tumbarte o al sacar la barra, y si en peso muerto cuenta el
agacharse a cogerla.

## Prueba 2 · «Buscarlo solo» (hoja `iphone-disco.csv`)

Con diez vídeos tuyos con barra (valen los de la prueba 1), pulsa «Buscarlo solo» en el primer fotograma del tramo y apunta:

| Columna | Qué apuntar |
|---|---|
| `propone` | `disco` (el círculo cae sobre el disco de la barra que levantas), `otro` (sobre otra cosa) o `nada`. |
| `que_era` | Si fue `otro`: qué señaló (un disco colgado en el rack, la cabeza, un reloj, un espejo...). |
| `tamano_bien` | `si` si el círculo tiene más o menos el tamaño del disco. |
| `fondo` | Qué había detrás: discos colgados, espejo, máquinas, pared lisa. |

Haz al menos tres en el sitio más difícil del gimnasio: con discos colgados detrás y con un espejo en el encuadre. Y dos con
una barra **sin discos** o con discos pequeños: ahí lo correcto es `nada`.

## Prueba 3 · El seguimiento de la barra (misma hoja, columnas de la derecha)

En los mismos vídeos, después de aceptar el círculo (o de tocar el disco a mano si no lo encontró):

| Columna | Qué apuntar |
|---|---|
| `empezado` | `solo` si aceptaste el círculo propuesto, `a_mano` si tocaste tú el disco. |
| `siguio_hasta_el_final` | `si` si el trazo sigue al disco toda la serie. Si no, el segundo en el que se va o se pierde. |
| `reps_medidas` | Cuántas repeticiones mide. |
| `reps_reales` | Las de verdad. |

Aquí el banco dice que se pierde en los levantamientos rápidos (cargada, arrancada): si tienes ocasión, graba uno.

## Prueba 4 · Series emparejadas: cuánto se frena la última (hoja `iphone-emparejadas.csv`)

No hace falta mandar ningún vídeo: se apunta en la hoja y ya. El mismo día, el mismo ejercicio y **la misma carga**, una serie cómoda
(RPE 6-7) y otra al límite (RPE 9-10), con cinco minutos de descanso entre las dos. Apunta el RPE nada más acabar cada una,
antes de mirar ningún número de la app. Con sentadilla, press de banca y peso muerto basta.

| Columna | Qué apuntar |
|---|---|
| `pareja` | El mismo texto en las dos series que se comparan (por ejemplo `sentadilla-100`). |
| `kg`, `reps`, `rpe` | La carga, las repeticiones hechas y el RPE que sentiste. |
| `velocidad_primera`, `velocidad_ultima` | Las que enseñe la app para la primera y la última repetición. |

No sale ninguna cifra de RIR: solo cuánto se frena la última. Para comparar: con encóder, en datos abiertos de sentadilla
(INFORME 0 bis.5), la última repetición va un 48 % más lenta que la primera si se llega al fallo, un 37 % si quedaba una y
un 23 % si quedaban cuatro, con mucha diferencia entre personas. Si la app da frenadas muy lejos de eso en una serie al
límite, lo que falla es la medida de la cámara.

## Prueba 5 · Que el teléfono aguante (columna `nota` de la hoja del contador)

En una serie larga (más de un minuto): ¿el número va con retraso?, ¿se calienta el teléfono?, ¿se para la grabación?

## Qué resultado haría cambiar algo

- **El contador marca 1 o más antes de empezar** en más de una serie de cada cuatro: conviene el ajuste que espera a dos
  repeticiones seguidas (`esperarSerie`), sabiendo que entonces un single no sale en pantalla hasta parar.
- **Cuenta de más al dejar la barra o al parar a medias**: conviene `finCompleto`.
- **En flexiones se queda muy corto** (en el banco, el contador de hoy no acierta ninguna de 33 series y se deja unas nueve
  repeticiones por serie): si en el iPhone pasa lo mismo, confirma lo del banco y conviene encender ahí el modo experimental.
- **«Buscarlo solo» señala `otro`** en más de un vídeo de cada diez con discos colgados o espejos: no debería ofrecerse sin
  que la persona confirme el círculo (hoy ya lo confirma).
- **Se pierde en más de uno de cada cinco vídeos lentos** (sentadilla, banca, peso muerto): el seguidor no está listo para
  dar velocidades, con o sin los ajustes nuevos.

## Prueba 6 · Lo de antes y lo de después con barra (hoja `iphone-contador.csv`)

Es lo más importante que ha salido en la última vuelta del banco: en 23 levantamientos de competición de una repetición,
grabados desde antes de coger la barra hasta después de dejarla, el contador marcó 63. En peso muerto no acertó ninguno de 12.
En cambio, en 4 series de sentadilla con cámara fija y cuerpo entero acertó las 4. Lo que más interesa comprobar es el peso muerto.

Con sentadilla, press de banca y peso muerto con barra: pulsa grabar **antes de acercarte a la barra**, colócate, haz la
serie, deja la barra, aléjate y entonces para. En la columna `nota` apunta cuánto marcaba justo antes de la primera
repetición y cuánto al dejar la barra, además del número final. En press de banca, empieza de pie junto al banco: es la
única forma que queda de probar el modo experimental desde antes de tumbarse.
