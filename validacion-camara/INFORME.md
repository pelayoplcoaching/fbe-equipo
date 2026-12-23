# Validación de la cámara de técnica con vídeos reales

23 de diciembre de 2026 · FBE Equipo v0.368.0 (`main`, 1ff5c0e) · banco de pruebas en `validacion-camara/` ([cómo repetirlo](LEEME.md))

Todo lo que sigue sale de ejecutar el código actual de la app sobre vídeos reales de personas entrenando, con
referencias que no vienen del algoritmo evaluado (etiquetas de los conjuntos de datos, anotaciones hechas a ojo antes de
pasar cada prueba y un encóder). Nada se ha activado, publicado ni desplegado.

## 1. Veredicto por función

| Punto | Función | Qué se ha podido probar de verdad | Recomendación |
|---|---|---|---|
| 13 | Contador de repeticiones | 214 series reales. Con barra en sentadilla y press de banca, solo 4 demostraciones cortas; ninguna de peso muerto. | **Seguir como experimental.** Cuenta bien la sentadilla (21 de 24 series exactas entre sentadilla, banca y landmine; las 24 dentro de ±1) pero falla de forma sistemática en flexiones y accesorios de brazo, cuenta gestos de colocarse y el número en pantalla sube antes de empezar la serie en 6 de cada 10. No está validado para series completas de banca ni de peso muerto. |
| 18 | Detectar el disco | 449 fotogramas de 214 vídeos: 149 con el disco anotado a ojo y 300 de vídeos sin barra. | **No lanzar como detección automática. Mantenerla solo como propuesta que la persona confirma.** Cuando hay un disco visible lo marca bien 2 de cada 3 veces, pero cuando no lo hay se inventa uno en el 69 % de los fotogramas. Pidiéndole un círculo más completo ese 69 % baja al 5 % casi sin perder aciertos (cambio propuesto, no aplicado). |
| 18 | Seguir el disco | 279 trayectorias en 172 vídeos. | **Seguir como experimental.** En sentadilla y banca a velocidad normal sigue bien (4 vídeos), pero pierde la barra en todos los levantamientos rápidos (0 de 9) y no se abstiene: si arranca sobre algo que no es un disco, lo sigue hasta el final el 72 % de las veces y saca 3 o más «repeticiones» el 17 %. |
| 14 | RIR por velocidad | Datos abiertos de 46 personas (velocidad medida con encóder). En vídeo, sin etiquetas de RIR y sin referencia espacial. | **No lanzar una cifra de RIR.** Con la velocidad exacta de un encóder, el error medio es de 1,5 a 2,2 repeticiones y no mejora a contar las repeticiones hechas. Como mucho, un aviso de «te estás frenando», y como experimental. La velocidad en m/s del vídeo no está validada. |
| 15 | Rodillas, frente y lado | Nada: la app no tiene esa función y no se han podido bajar grabaciones simultáneas de sentadilla. | **Pendiente.** |

## 2. Material reunido y cuánto es válido

| Fuente | Licencia | Qué es | Vídeos | Sirve para |
|---|---|---|---|---|
| Wikimedia Commons (FitnessScape, Your Move) | CC BY 3.0 y CC BY-SA 4.0 | Demostraciones de sentadilla (2), press de banca (1) y press inclinado (1) con barra y discos. 6-14 s, 2-4 repeticiones, cámara fija en diagonal | 4 | Contador, disco y seguidor. **Lo único con los básicos con barra.** |
| MM-CleanJerk (Zenodo 24676946) | CC BY 4.0 | 28 series de dos tiempos (3-5 levantamientos), cada una grabada a la vez de frente y de lado; 13 personas; 20, 30 y 40 kg; 9 series con discos y 19 con la barra sola | 56 | Disco (redondo de lado, de canto de frente, barra sin discos), seguidor en movimiento rápido, contador fuera de catálogo |
| Press landmine (Zenodo 18598087) | CC BY 4.0 | 4 demostraciones de 3 repeticiones, con velocidad de encóder GymAware | 4 | Contador, disco girado, disco de fondo, velocidad relativa |
| MM-Fit (Zenodo 7607736) | CC BY 4.0 | 150 series de 5 personas sin barra: sentadilla, zancadas, flexiones, press y remo con mancuernas, abdominales, tríceps, curl, elevaciones, jumping jacks. Con lo de antes y lo de después de cada serie | 150 | Contador y **controles negativos** del disco |
| OSF 5ejcp (Jukic et al., 2024) | Sin licencia explícita: solo análisis interno | Velocidad de cada repetición de 276 series de sentadilla al fallo (46 personas, 70, 80 y 90 % de 1RM, dos días) | — | RIR |

214 vídeos, unos 160 minutos. Todos tienen autor, licencia y URL en `manifiesto.csv`; ninguno es privado ni generado.

Frente a los objetivos del encargo:

| Objetivo | Conseguido |
|---|---|
| A. Sentadilla, ≥ 10 series con barra | **2 demostraciones** (2 y 4 repeticiones). Más 16 series sin barra. |
| A. Press de banca, ≥ 10 series | **2 demostraciones** (banca e inclinado, 2 repeticiones). |
| A. Peso muerto, ≥ 10 series | **Ninguna.** |
| B. Dominadas / hip thrust | **Ninguna.** |
| B. Remo, press militar, zancadas (≥ 5) | 15 de remo y 12 de press, pero con mancuernas; 15 de zancadas; 4 de press landmine con barra. |
| C. ≥ 20 controles sin barra con discos | 150 series sin barra y 19 con barra sin discos (× 2 cámaras). **Faltan fondos de gimnasio real** con discos colgados y espejos: solo hay un disco de fondo en un rack, discos en el suelo y un mural con una barra pintada. |
| D. Mismo atleta y carga a distinto esfuerzo, con RIR o RPE | **Ninguno en vídeo.** El RIR en vídeo queda sin validar. |

Por qué falta lo que falta: MyDeadlift y el conjunto multivista están en Mendeley Data, cuya descarga pasa por una
comprobación antibots que no se ha intentado saltar; Wikimedia Commons limita las peticiones y solo dejó bajar cuatro
vídeos (quedan ocho candidatos localizados y sin revisar, listados en `fuentes.json`); YouTube no es accesible desde
el entorno de trabajo; BigThree100 no se ha descargado. No se ha pedido permiso a nadie.

## 3. Cómo se ha probado

- **Código evaluado**: el de la app, sin copiar ni reescribir (`contar-vivo.js`, `disco.js`, `analisis.js`,
  `tecnica-auto.js`). Los puntos del cuerpo salen del mismo modelo que usa la web (MediaPipe Pose), a 10 por segundo.
- **Repeticiones de referencia**: las etiquetas de MM-Fit y MM-CleanJerk, comprobadas a ojo en 4 series (coinciden las
  4); en Commons, contadas a ojo en tiras de fotogramas.
- **Disco de referencia**: posición y tamaño anotados a ojo sobre una cuadrícula **antes** de pasar el detector (143 + 6
  fotogramas). Donde hay disco redondo, los 30 aciertos del detector cumplen también un criterio el doble de estricto,
  lo que respalda la anotación.
- **Vídeos**: se conserva el original; las copias MP4 mantienen fotogramas, duración y velocidad. Los clips de MM-Fit
  incluyen 8 s antes y después de cada serie.
- 34 de los 214 registros llevan alguna anotación marcada como dudosa (casi todas, la vista de cámara en diagonal).

## 4. Punto 13 · Contador de repeticiones

Recuento al parar la grabación, con el nombre del ejercicio que tendría en la app.

| Ejercicio | Series | Exactas | Dentro de ±1 | Error medio | Sesgo |
|---|---|---|---|---|---|
| Sentadilla con barra (Commons) | 2 | 2 | 2 | 0 | 0 |
| Press inclinado con barra (Commons) | 1 | 1 | 1 | 0 | 0 |
| Press de banca con barra (Commons) | 1 | 0 | 1 | 1 | +1 |
| Press landmine a una mano | 4 | 4 | 4 | 0 | 0 |
| Sentadilla sin barra | 16 | 14 (87,5 %) | 16 (100 %) | 0,13 | +0,13 |
| Zancadas | 15 | 6 (40 %) | 11 (73 %) | 0,87 | +0,87 |
| Press de hombros con mancuernas | 12 | 4 (33 %) | 8 (67 %) | 2,5 | −2 |
| Remo con mancuernas | 15 | 0 | 10 (67 %) | 1,33 | +1,2 |
| Elevaciones laterales | 13 | 1 (8 %) | 11 (85 %) | 1,08 | +1,08 |
| Jumping jacks | 14 | 7 (50 %) | 12 (86 %) | 0,79 | +0,36 |
| Abdominales | 17 | 6 (35 %) | 8 (47 %) | 2,06 | −0,29 |
| Curl de bíceps alterno | 16 | 0 | 0 | 4,38 | −4,37 |
| Extensión de tríceps | 15 | 1 (7 %) | 4 (27 %) | 6,6 | −6,33 |
| Flexiones | 17 | 0 | 1 (6 %) | 8,24 | −8,12 |
| Dos tiempos (fuera del catálogo) | 56 | 20 (36 %) | 22 (39 %) | 2,7 | +2,66 |
| **Todo** | **214** | **66 (30,8 %)** | **111 (51,9 %)** | **2,74** | **−0,61** |

Casos de fallo, de mayor a menor peso:

1. **Flexiones: cuenta 1 de 10.** Dos causas, comprobadas por separado: sigue las muñecas, que están quietas en el suelo;
   y echarse al suelo recorre mucho más que una flexión, con lo que el detector (que pide a cada repetición un 30 % del
   recorrido de todo lo grabado) deja de verlas. Lo segundo afecta a cualquier ejercicio en el que la persona se tumba o
   se sienta durante la grabación, **y por tanto probablemente al press de banca grabado desde antes de tumbarse**, que
   no se ha podido comprobar.
2. **Cuenta gestos que no son repeticiones.** Al parar, hay repeticiones situadas antes de empezar la serie en 88 de 214
   y después de acabarla en 50 (coger y dejar las mancuernas, sentarse, levantarse). Con solo lo grabado durante la
   serie, las zancadas pasan de 6 a 13 exactas de 15, el remo de 0 a 8 de 15 y la sentadilla de 14 a 16 de 16.
3. **El número en pantalla no es fiable durante la grabación.** Ya marcaba 1 o más al empezar la serie en 128 de 214
   (60 %), y bajó alguna vez a la vista en 135 (63 %).
4. **Cuenta como completa una repetición a medias**: en el press de banca, la tercera subida, cortada por el final del
   vídeo (2 completas, cuenta 3).
5. **Ejercicios alternos**: en el curl alterno sigue una sola muñeca y cuenta la mitad (5-6 de 10), siempre.
6. **Tríceps y abdominales**: recuentos erráticos (errores de −10 a +1 y de −9 a +4).
7. **Levantamientos compuestos**: en los dos tiempos cuenta la cargada y el envión por separado en la mitad de los
   levantamientos (118 de 244 cuentan 2; 115, 1). No es un ejercicio del catálogo.

Por ángulo de cámara: de frente, 30 % exactas (108 series); de lado, 27 % (74); en diagonal, 36 % (28). No se puede
separar el efecto del ángulo del efecto del ejercicio (las flexiones y los abdominales son todos de lado). En la
sentadilla, exacta en 8 de 10 de frente y en 8 de 8 en diagonal; no hay sentadillas de lado. Darle 5 puntos por segundo
en vez de 10 no cambia nada (66 exactas en ambos casos).

## 5. Punto 18 · Detectar el disco

Cada fila es un tipo de fotograma. «Bien» significa centro dentro de medio radio y tamaño entre 0,6 y 1,5 veces el anotado.

| Caso | Fotogramas (vídeos) | Lo marca bien | Marca otra cosa o se lo inventa | No dice nada |
|---|---|---|---|---|
| A. Disco de la barra, redondo (dos tiempos de lado) | 45 (9) | 30 (67 %) | 9 (20 %) | 6 (13 %) |
| B. Disco girado u oblicuo (Commons, landmine) | 8 (6) | 5 (63 %) | 1 | 2 |
| C. Disco de canto (vista frontal) | 18 (9) | — | 7 (39 %) | 11 (61 %), lo correcto |
| D. Barra sin discos | 78 (40) | — | **33 (42 %)** | 45 (58 %), lo correcto |
| E. Sin barra (MM-Fit) | 300 (150) | — | **227 (76 %)** | 73 (24 %), lo correcto |

- **En sentadilla y banca reales (Commons) acierta en los 5 fotogramas nítidos**, con el disco en diagonal, y calla
  en el que es un fundido desde blanco. Es poco material, pero es el caso de uso real.
- Sensibilidad con disco visible: 35 de 53 (66 %). Falla con el disco pequeño o lejano (por debajo de su tamaño mínimo)
  y con un disco claro sobre suelo claro (un vídeo entero).
- **Falsos positivos: 260 de 378 fotogramas sin disco (69 %).** Precisión global, 11 %. En MM-Fit, lo inventado cae
  sobre la cabeza (74), sobre el cuerpo (65) o en el fondo (88; entre lo mirado a ojo, sillas).
- **Disco de fondo frente a disco de la barra: casi sin material.** Solo hay 7 objetos redondos de fondo anotados, en 4
  fotogramas (un disco colgado en un rack, discos tumbados). No marcó ninguno, pero es muy poco para afirmar que los
  distingue.
- Darle los puntos del cuerpo (lo que hace la app del iPhone, aquí aproximado con MediaPipe) apenas ayuda: sin barra se
  lo inventa en 200 de 300.
- Las pruebas sintéticas del repositorio (`test/disco.test.mjs`) dan un 10 % de falsos positivos (4 de 40): subestiman
  mucho lo que pasa con imágenes reales.

Qué pasa si se le exige un círculo más completo (el parámetro `minVuelta`, hoy 0,67):

| `minVuelta` | Disco visible marcado bien | Se lo inventa sin disco | Precisión |
|---|---|---|---|
| 0,67 (actual) | 35/53 (66 %) | 260/378 (69 %) | 11 % |
| 0,80 | 34/53 (64 %) | 53/378 (14 %) | 37 % |
| **0,85** | **34/53 (64 %)** | **19/378 (5 %)** | **63 %** |
| 0,90 | 27/53 (51 %) | 4/378 (1 %) | 87 % |

## 6. Punto 18 · Seguir el disco

| Arranque | Trayectorias | Llega al final sin perderse | Repeticiones = referencia |
|---|---|---|---|
| Sobre el disco anotado, sentadilla y banca (Commons) | 4 | 3 (la cuarta se pierde en la cortinilla final) | 3 de 4 (la cuarta, la repetición cortada de banca) |
| Sobre el disco anotado, dos tiempos de lado | 9 | **0** (lo pierde en el primer levantamiento, entre 8,8 y 13,9 s) | 0 de 9 |
| Sobre el disco anotado, landmine (disco girado) | 2 | 0 | 1 de 2 |
| Sobre la barra sin disco, landmine | 2 | 2 | 1 de 2 |
| Donde dijo el detector y era un disco real (Commons) | 4 | 3 | 3 de 4 |
| Donde dijo el detector y **no** era un disco, sin barra (MM-Fit) | 227 | **164 (72 %)** | Da alguna repetición en 80 (35 %) y 3 o más en 39 (17 %) |
| Ídem, dos tiempos y landmine | 25 | 18 (72 %) | Da alguna repetición en 17 |
| Donde dijo el detector y era el disco, dos tiempos de lado | 6 | 0 | 0 de 6 |

- En sentadilla y banca a velocidad normal, arrancando a mano o desde la propuesta del detector da lo mismo, y en el
  único vídeo con control posterior el círculo sigue encima del disco.
- En los levantamientos rápidos el disco sale movido y la coincidencia cae por debajo del mínimo tres fotogramas
  seguidos. La app avisa y deja volver a marcar, pero no lo recupera sola.
- **No se abstiene.** Arrancado sobre una cabeza o una silla, sigue con confianza media de 0,93 y entrega una
  trayectoria. Junto con el 69 % de falsos positivos del detector, la cadena automática (detectar, seguir, medir)
  produciría mediciones inventadas en vídeos sin barra.

## 7. Punto 14 · Velocidad y RIR

**Lo que hay en la app**: mide duración de la subida, velocidad media y pérdida de velocidad de cada repetición a
partir de la trayectoria del disco. No existe ningún estimador de RIR.

**Lo medido en vídeo.** Ningún vídeo tiene una referencia espacial medida, así que no se da ninguna cifra en m/s: solo
velocidades relativas entre repeticiones. Contraste con encóder: 2 vídeos de landmine con 3 repeticiones cada uno; el
orden de más lenta a más rápida coincide en uno y no en el otro. Es anecdótico (6 repeticiones, y la correspondencia
entre vídeo y ensayo se deduce del número de archivo). **La velocidad del vídeo queda sin validar.**

**Los datos abiertos** (OSF 5ejcp): 46 personas, 276 series de sentadilla al fallo, 2601 repeticiones con su velocidad
de encóder; el RIR real de cada repetición se calcula porque la serie llega al fallo. Las personas se separan entre
ajuste y validación.

| Modelo, evaluado en personas que no ha visto | Error medio (reps) | Dentro de ±1 |
|---|---|---|
| Siempre la misma cifra | 3,57 | — |
| **Sin velocidad: repeticiones típicas con esa carga menos las hechas** | **2,04** | **50 %** |
| Velocidad (recta) | 2,21 | 34 % |
| Pérdida de velocidad | 2,66 | — |
| Velocidad + % de 1RM | 2,14 | — |
| Velocidad + pérdida + % de 1RM | 2,01 | — |

| Modelo individual: se ajusta con el día 1 de cada persona y se prueba en su día 2 | Error medio | Dentro de ±1 |
|---|---|---|
| Su propia recta de velocidad por carga | 1,53 (la peor persona, 3,09) | 48 % |
| **Sin velocidad: sus repeticiones del día 1 menos las hechas** | **1,55** | **58 %** |

Por carga, el modelo general de velocidad falla 2,66 al 70 %, 1,82 al 80 % y 1,55 al 90 %. Cerca del fallo (RIR 0-1)
tiende a decir que queda más de lo que queda (+1,35).

Avisar de «te queda 1 o ninguna»: por velocidad baja, detecta el 87 % con un 80 % de especificidad, y acierta el
55 % de las veces que avisa; por pérdida de velocidad con umbral propio de cada persona, 72 %, 86 % y 65 %.

Y esto es con un encóder. Añadiendo un error de medida de 0,04 m/s, el error individual sube de 1,53 a 1,88; con
0,08 m/s, a 2,30.

**Conclusión.** La velocidad no predice el RIR mejor que contar repeticiones, ni en general ni persona a persona; solo
hay datos de sentadilla, y el vídeo añade un error que no se ha podido medir. La evidencia sostiene, como mucho, un
aviso de frenada o de cercanía al fallo, con uno de cada dos o tres avisos equivocados.

## 8. Punto 15 · Rodillas

La app no tiene ninguna comparación de rodillas entre frente y lado: solo clasifica la vista de un vídeo (`vistaDe`).
Las únicas grabaciones simultáneas de frente y de lado son las de dos tiempos; el conjunto multivista de sentadilla no
se pudo bajar. Queda pendiente. Lo único medible: `vistaDe` nunca confunde frente con lado (88 de 108 frontales y 69 de
74 laterales bien; el resto los da como diagonal), pero la mitad de las diagonales las da como frontales (13 de 28).

## 9. Limitaciones

- **El modelo del iPhone (Apple Vision) no se puede ejecutar fuera de un iPhone.** Todo está probado con el modelo de
  la web; los resultados en iPhone pueden diferir.
- Los básicos con barra descansan en 4 demostraciones de pocos segundos, con rótulos sobreimpresos, vista en diagonal y
  sin sacar ni dejar la barra. No hay ni una serie completa de sentadilla, banca o peso muerto con barra.
- MM-Fit está grabado en una sala, con poca luz y a 720p; los dos tiempos, con la cara difuminada, sensores en el
  cuerpo y cargas ligeras. Ninguno se parece a un gimnasio lleno.
- Las repeticiones de referencia de MM-Fit son las etiquetas del conjunto; solo se han recontado a ojo 4 series.
- El modo experimental del contador se ajustó mirando a 2 personas y se validó con otras 3. Son pocas.
- Sin referencia espacial ni etiquetas de RIR o RPE en ningún vídeo.

## 10. Correcciones propuestas, por impacto

1. **Disco: exigir un círculo más completo (`minVuelta` 0,85) y no arrancar nunca el seguimiento sin confirmación.**
   Falsos positivos del 69 % al 5 %, aciertos del 66 % al 64 %. No aplicado: cambia el comportamiento por defecto y
   hace fallar dos comprobaciones sintéticas (encuentra 45 de 60 escenas en lugar de 51; con cuerpo, 46 en lugar de 56).
2. **Contador: contar dentro de la postura y seguir el hombro con las manos quietas.** *Hecho, apagado por defecto*
   (ver abajo).
3. **Contador: no mostrar ni contar hasta que haya una serie.** Esperar a dos repeticiones parecidas seguidas antes de
   enseñar el número, y descartar las repeticiones sueltas separadas del resto.
4. **Seguidor: abstenerse.** Comprobar cada cierto tiempo que lo seguido sigue pareciendo un disco del mismo tamaño;
   si no, marcar el tramo como dudoso y no medir.
5. **Seguidor: recuperar la barra** buscando el disco cerca de la última posición cuando cae la confianza, o declarar
   no admitidos los levantamientos olímpicos.
6. **Contador: no dar por completa una repetición que no ha terminado** al parar la grabación.
7. **Contador: ejercicios alternos y de brazo.** Seguir las dos muñecas por separado, o no ofrecer el contador en ellos.
8. **Disco: tamaño mínimo y primer fotograma.** Admitir discos más pequeños cuando se conoce la altura de la persona;
   si el primer fotograma es un fundido, probar los siguientes.
9. **Pruebas del detector con imágenes reales**: las sintéticas dan una idea demasiado buena.
10. **RIR: no enseñar una cifra.** Si se quiere algo, un aviso de frenada y, mejor, las repeticiones hechas frente a
    las habituales de esa persona con esa carga.

### Cambios hechos y verificados (sin activar nada)

- **`web/src/logica/contar-vivo.js`**: nueva opción `crearContador({ ejercicio, experimental: true })`. Sin pedirla,
  el contador hace exactamente lo de antes. Con ella: en flexiones y fondos sigue el hombro, y si en todo lo grabado
  casi no ve repeticiones busca una serie dentro de la postura en la que la persona se queda.
  - En el banco: **cambian 29 series y las 29 mejoran**; ninguna empeora. Exactas, de 66 a 84 de 214.
  - Flexiones: de 0 a 12 exactas de 17. En las 3 personas no miradas al ajustarlo: de 0 a 5 de 9, dentro de ±1 de 1 a
    7 de 9, error medio de 7,67 a 1,22. No recupera las series en las que el contador actual ya veía 3 o más.
  - También mejora 3 series de press de hombros y 10 de extensión de tríceps.
  - Para activarlo: pasar `experimental: true` en `web/src/ui/tecnica/analisis/contar-camara.js:12`. Antes conviene
    probarlo con vídeos propios de press de banca grabados desde antes de tumbarse.
- **`test/contar-vivo.test.mjs`**: 6 comprobaciones nuevas (26 en total, todas pasan): sin la opción todo sigue igual,
  con ella cuenta 10 flexiones de 10 durante la serie, los 13 casos de siempre no cambian y un doble pesado sigue
  siendo un doble.
- **Comprobado que no cambia nada por defecto**: en los 214 vídeos, el contador del directorio de trabajo sin la opción
  da exactamente lo mismo que el de `main` (recuento, número en pantalla, momento de cada repetición y recorte
  propuesto): `probar-contador.mjs --base=HEAD`. Y pasan los 363 archivos de prueba del repositorio.
- **`validacion-camara/`**: el banco de pruebas completo (scripts, fuentes, anotaciones, manifiesto e informe).
- Nada está confirmado en Git ni subido: los dos archivos modificados y la carpeta nueva están solo en el directorio de
  trabajo.

## 10 bis. Lo decidido después del informe (23/12/2026, sesión de la app)

Pelayo pasó este informe a la sesión que lleva la app («resultado y qué hay que hacer»). Lo hecho con él, en la v0.371.0:

- **El banco y el modo experimental del contador, mezclados** en la rama de publicación (esta carpeta y
  `crearContador({ experimental: true })`, que sigue apagado).
- **Disco: `minVuelta` pasa de 0,67 a 0,85** (`web/src/logica/disco.js`), la corrección 1 de la lista. El seguimiento ya no
  arrancaba nunca solo: «Buscarlo solo» propone el círculo y la persona lo mira antes de seguir. Las dos comprobaciones
  sintéticas de `test/disco.test.mjs` se han bajado a lo que da ahora (45 y 46 de 60) y la de falsos positivos se ha apretado
  (0 de 40; antes 4). **Las cifras con vídeos reales son las del barrido de este informe: no se han vuelto a medir** (el
  banco, con sus 25 GB de vídeos, no está en la sesión de la app). En `probar-disco.mjs` y `resumen.mjs`, la fila «el de la
  app» es ahora la de 0,85 y el 0,67 de antes queda en el barrido para comparar.
- **Modo experimental del contador: sigue apagado.** Se enciende cuando esté probado con press de banca grabado desde antes
  de tumbarse (los vídeos que está reuniendo Pelayo), como pide este informe.
- **RIR: no se enseña ninguna cifra** (la app no tiene estimador de RIR; se queda así).
- **Sin hacer, porque piden medir antes y después con el banco:** las correcciones 3 a 8 (no enseñar el número hasta que
  haya una serie, no dar por completa una repetición cortada, que el seguidor se abstenga y recupere la barra, los
  ejercicios alternos, el tamaño mínimo del disco).

## 11. Repetirlo

`LEEME.md` tiene los pasos. Las tablas de este informe salen de `node validacion-camara/scripts/resumen.mjs` y de
`local/resultados/rir.json`. Los vídeos no están en Git: se vuelven a bajar con `descargar.mjs`, que comprueba la suma
de cada archivo.
