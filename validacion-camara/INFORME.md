# Validación de la cámara de técnica con vídeos reales

23 de diciembre de 2026 · primera vuelta sobre FBE Equipo v0.368.0 (`main`, 1ff5c0e); segunda vuelta sobre v0.371.0 (apartado 0) · banco de pruebas en `validacion-camara/` ([cómo repetirlo](LEEME.md))

Todo lo que sigue sale de ejecutar el código actual de la app sobre vídeos reales de personas entrenando, con
referencias que no vienen del algoritmo evaluado (etiquetas de los conjuntos de datos, anotaciones hechas a ojo antes de
pasar cada prueba y un encóder). Nada se ha activado, publicado ni desplegado.

## 0 septies. Coger las mancuernas antes de las zancadas (sesión de la app, 23/12/2026 por la noche, v0.371.7)

Lo que 0 sexies dejaba mal: en tres zancadas con mancuernas (dv-549334, dv-549290, dv-549289) seguía contando la de cogerlas. La regla
pide que las manos bajen **bastante más** que en las demás, y en una zancada con mancuernas ya bajan casi al suelo en cada repetición.
Lo que cambia es el tronco: al cogerlas se dobla y en la zancada va erguido. Así que, **solo en zancadas** (patrón `unilateral`), tampoco
cuenta la del principio o la del final en la que las manos pasan de la rodilla y el tronco se ve a menos de 0,75 de su altura normal.

| | Series | Exactas, v0.371.6 → v0.371.7 | Dentro de ±1 | Mejoran | Empeoran |
|---|---|---|---|---|---|
| Todas | 546 | 372 → **378** | 455 → 455 | 6 | **0** |
| Las 11 nuevas | 11 | 7 → **10** | | 3 | 0 |

Las otras tres que mejoran son de otra fuente (MM-Fit, w18-s10, s11 y s12). Con el umbral en cualquier punto entre 0,75 y 0,9 sale lo mismo.
En sentadilla no se aplica: ahí el tronco se inclina en la propia repetición y estropeaba dos series. **Las 11 ya no son prueba
independiente de esta regla** (la de 0 quinquies sí la pasó con ellas, sin haberlas visto: 3 → 7).

Sigue sin prueba independiente lo de remo y brazo, y sin ningún vídeo el hip thrust.

## 0 sexies. El contador v0.371.6 con tomas que no había visto (24/12/2026, sesión de validación)

Rama `validacion-coger-peso`, salida de `contador-coger-peso` (47f16d7). No se ha tocado ninguna regla.

**En las 535 de antes** se reproduce 0 quinquies: exactas 341 → 365, mejoran 32, empeoran las mismas 5.

**Tomas nuevas: 11**, de DVIDS (dominio público, demostraciones de los Marines), que no estaban en el banco ni se han visto
al pensar la regla. Contadas a ojo por dos anotadores independientes **antes** de pasar el contador; coincidieron en las 11.
Nueve son prueba justa (pantalla completa, cámara fija, cuerpo entero, una persona). Los nombres de ejercicio son los de la
biblioteca de la app.

| Prueba justa | Real | v0.371.5 | v0.371.6 | |
|---|---|---|---|---|
| Zancada estática con mancuernas, coge y deja (dv-548725) | 5 | 7 | **5** | mejora |
| Zancada estática con mancuernas, coge y deja (dv-548450) | 5 | 7 | **5** | mejora |
| Sentadilla lateral con mancuernas, coge y deja (dv-548454) | 4 | 6 | **4** | mejora |
| Zancada con press sobre la cabeza, coge y deja (dv-549332) | 4 | 6 | **4** | mejora |
| Zancada adelante con mancuernas, coge y deja (dv-549334) | 6 | 7 | 7 | igual |
| Zancada lateral con mancuernas, las coge (dv-549290) | 6 | 7 | 7 | igual |
| Zancada cruzada atrás con mancuernas, las coge (dv-549289) | 4 | 5 | 5 | igual |
| Zancada adelante con barra, del soporte (dv-549282) | 3 | 3 | 3 | igual |
| Zancada atrás con barra, del soporte (dv-549287) | 5 | 5 | 5 | igual |

| Aparte | Real | v0.371.5 | v0.371.6 | |
|---|---|---|---|---|
| Remo renegado con pesas rusas, en plancha, persona pequeña (dv-679693) | 7 | 4 | 4 | igual |
| Remo a una mano con pesa rusa, pantalla partida sin sincronizar (dv-679697) | 3 | 3 | 3 | igual |

Total en las 11: exactas 3 → 7; mejoran 4, empeora 0. En prueba justa: 2 → 6 de 9.

**Lo que dice:** la regla de «coger y dejar el peso» funciona en tomas que no había visto: quita las dos de más en las
cuatro series en que se coge y se deja, y no estropea ninguna. **Lo que queda:** en tres series sigue sobrando una, la de
coger las mancuernas (dv-549334, dv-549290 y dv-549289); en las tres el contador ya marcaba 1 antes de empezar la serie.
En dv-549334 se coge y se deja, y solo sobra una.

**Límites de esta prueba:** todas son del mismo sitio y del mismo tipo de vídeo que las 19 anteriores (una persona, series
de 3 a 6 repeticiones), y todas de pierna. De lo que pedías:

1. **Hip thrust o puente de glúteo: ninguno.** No hay en DVIDS (recorridas más de 1.500 fichas alrededor de la serie y buscado por nombre),
   ni en Zenodo. Hay un conjunto en Kaggle que dice ser CC0 con una carpeta de hip thrust, pero son vídeos recopilados de
   terceros y no se ve que quien lo sube tenga los derechos: no se usa.
2. **Press de banca y press de hombros con mancuernas: nada nuevo.** Lo único público son las tomas en pantalla partida que ya
   estaban en las 19.
3. **Curl y remo con mancuernas a pantalla completa: ninguno.** Zancada con mancuernas, sí: las 7 de arriba.

Otros tramos de DVIDS mirados y no usados: las fichas 5174xx-5175xx son los mismos vídeos que ya están en el banco, subidos
dos veces; el resto de la serie es con latas de munición, sacos, TRX, gomas o estiramientos.

## 0 quinquies. Coger y dejar el peso ya no cuenta (sesión de la app, 23/12/2026 por la noche, v0.371.6)

Con lo que ha encontrado 0 quater. Los puntos nuevos dan, antes de tocar nada, los mismos números que esa sesión en las 19.

| | Series | Exactas, v0.371.5 → v0.371.6 | Dentro de ±1 | Mejoran | Empeoran |
|---|---|---|---|---|---|
| Las 516 de antes | 516 | 336 → **352** | 424 → **430** | 24 | 5 |
| Las 19 nuevas | 19 | 5 → **13** | 11 → **15** | 8 | 0 |
| Todas | 535 | 341 → **365** | 435 → **445** | 32 | 5 |

**Ojo con las 19:** la regla se ha pensado mirándolas, así que ya **no son una prueba independiente**. Lo que la sostiene es que
también mejora las 516, que no se miraron para pensarla (sí para decidir en qué ejercicios se aplica).

**Qué se ha hecho:**

- **Coger y dejar el peso.** Se ve igual que una repetición, pero las manos bajan por debajo de la rodilla y bastante más que en las
  demás de la serie (0,3 veces el tronco). Las del principio y las del final que son así no cuentan. Con esto sobra la regla que solo
  valía para el rumano. Se aplica en sentadilla, zancada, rumano, peso muerto a una pierna, buenos días, remo y brazo. No en flexiones,
  press, olímpicos ni peso muerto: ahí las manos bajan como parte del gesto, y medido, empeoraba.
- **Rumano: la última vale aunque no se vuelva a bajar** (se acaba de pie). Era la repetición que se perdía en dv-548459.
- **Peso muerto a una pierna y buenos días: se sigue el hombro.** La cadera casi no se mueve.

Con el umbral entre 0,25 y 0,35 las exactas se quedan entre 363 y 365. A 5 y a 3,3 fotogramas por segundo, 364 y 359.
En pantalla no hay más saltos que antes, y el último número que se ve queda a ±1 en 132 de las 148 series en que se aplica (antes 123).

**Las 5 que empeoran**, todas de una o dos repeticiones: mmfit w16-s22 (10 · 9 → 8), w16-s23 (10 · 8 → 7) y w16-s26 (10 · 10 → 8), de brazo;
w17-s14 zancadas (14 · 14 → 13); y mv-001 sentadilla sin peso (17 · 13 → 11).

**Los nombres de ejercicio (la duda de 0 quater):** la biblioteca de la app no tiene ni press Arnold ni patada de tríceps, y llama a los
otros «Curl martillo con mancuernas», «Press banca agarre cerrado» y «Peso muerto unilateral con mancuerna». Con esos nombres se aplica la
misma regla que con los de la anotación. Al revisarlos salió algo que el banco no podía enseñar: «bisagra» incluye también hip thrust y
puentes, donde los hombros no se mueven. Quedan fuera de todo lo de este apartado, con su prueba.

**Sigue mal:** press Arnold (3 · 6), press de banca con mancuernas (4 · 11) y agarre cerrado desde los pies (5 · 1), curl martillo (3 · 2),
extensión de tríceps (3 · 1); de hip thrust no hay ni un vídeo; y el modelo del iPhone sigue sin medirse.

## 0 quater. El contador v0.371.5 con tomas que no había visto (23/12/2026, sesión de validación)

Rama `validacion-contador-nuevo`, salida de `contador-barra` (e153f21). No se ha tocado ninguna regla del contador.

**En las 516 de antes** se reproduce lo de 0 ter: exactas 292 → 336, dentro de ±1 396 → 424, mejoran 66 y empeoran 9 (las mismas 9).

**Tomas nuevas: 19**, todas de DVIDS (dominio público, demostraciones de los Marines, Capt. Matthew Holfinger), que no
estaban en el banco. Contadas a ojo por dos anotadores independientes **antes** de pasar el contador; coincidieron en las 19.
Solo 7 valen como prueba justa (pantalla completa, cámara fija, cuerpo entero, una persona). Las otras 12 van aparte: 11 en
pantalla partida (dos vistas, persona pequeña) y 1 de press de banca vista desde los pies, con el cuerpo cortado.

| Prueba justa | Real | v0.371.4 | v0.371.5 | |
|---|---|---|---|---|
| Peso muerto con barra hexagonal, 5 reps, la coge y la deja | 5 | 6 | **5** | mejora |
| Peso muerto rumano con mancuernas, las coge del suelo | 3 | 4 | 2 | igual de lejos, al otro lado |
| Peso muerto a una pierna con mancuernas, las coge del suelo | 3 | 1 | 1 | igual |
| Sentadilla con mancuernas, las coge del suelo | 4 | 5 | 5 | igual |
| Sentadilla goblet con pesa rusa, la coge y la deja | 7 | 9 | 9 | igual |
| Sentadilla sin peso | 5 | 5 | 5 | igual |
| Zancada estática con barra | 5 | 5 | 5 | igual |

| Aparte (pantalla partida, salvo la última) | Real | v0.371.4 | v0.371.5 | |
|---|---|---|---|---|
| Remo con mancuernas, las coge del suelo | 3 | 6 | **3** | mejora |
| Peso muerto rumano con mancuernas, coge y deja | 3 | 5 | 4 | mejora |
| Patada de tríceps con mancuerna | 3 | 7 | 6 | mejora |
| **Curl de bíceps con mancuernas, las deja en el suelo** | 3 | 3 | **4** | **empeora** |
| Curl martillo | 3 | 2 | 2 | igual |
| Extensión de tríceps | 3 | 1 | 1 | igual |
| Press de hombros | 3 | 3 | 3 | igual |
| Press Arnold | 3 | 6 | 6 | igual |
| Press de banca con mancuernas | 4 | 11 | 11 | igual |
| Press inclinado con mancuernas | 3 | 4 | 4 | igual |
| Peso muerto a una pierna con mancuernas | 3 | 5 | 5 | igual |
| Press de banca con barra, agarre cerrado (vista desde los pies) | 5 | 1 | 1 | igual |

Total en las 19 nuevas: exactas 4 → 5; mejoran 4, empeora 1, cambia sin acercarse 1.

**Lo que dice y lo que no:**

- Las reglas nuevas no rompen nada en lo que no habían visto y aciertan el único peso muerto con barra nuevo. Pero la
  prueba es corta: **un** peso muerto con barra y **un** rumano en prueba justa.
- El rumano con mancuernas pasa de contar una de más a una de menos: coger las mancuernas del suelo ya no cuenta, pero se
  pierde una repetición de verdad.
- La que empeora (curl, 3 → 4): la repetición de más llega después de la serie, al dejar las mancuernas en el suelo. En esa
  toma además el curl es uno con cada brazo y uno con los dos. Es pantalla partida.
- Coger o dejar el peso en el suelo sigue contando en sentadilla con mancuernas y goblet (una de más antes, y otra después
  en la goblet): ahí no se ha tocado nada.
- Los nombres de ejercicio de la app para curl martillo, patada de tríceps, peso muerto a una pierna, press Arnold y agarre
  cerrado los he puesto yo en la anotación; si la app los llama de otra forma, la regla aplicada puede no ser la suya.

**Las cuatro que empeoraban «porque los puntos son de otra persona»**, vistas en el vídeo con los puntos pintados encima:

- dv-892958-0302: **cierto.** Los puntos están toda la toma en un soldado que mira de pie a la izquierda.
- dv-892958-0512: **cierto.** Están en un espectador a la izquierda; el levantador, de espaldas en el centro, no los tiene nunca.
- dv-892958-0000: **cierto en la serie.** Saltan entre el instructor y un soldado de pie a la derecha; durante las cuatro
  repeticiones (110 a 134 s) están en el soldado de la derecha.
- dv-963217-0376: **no.** Los puntos están sobre el levantador, pero mal puestos: de espaldas, doblado y medio tapado por un
  hombre en primer plano, el modelo coloca los tobillos en la espalda y los hombros en la cadera. No es otra persona; es el
  esqueleto del levantador descolocado.

**No encontrado:** peso muerto y rumano **con barra** de varias repeticiones más allá de lo que ya había; curl, remo y
elevaciones con mancuernas a pantalla completa (solo en pantalla partida; elevaciones, ninguna válida: la única es un vídeo
de tres paneles con tres ejercicios a la vez); sentadilla y press de banca con barra de varias repeticiones nuevas. Otra
serie pública de DVIDS («Fitness Workout», 2020) es con gomas, no con mancuernas, y no se ha usado.

## 0 ter. El contador, arreglado con los puntos del cuerpo (sesión de la app, 23/12/2026 por la tarde)

Sin vídeos: con los puntos del cuerpo de las 516 series (rama `puntos-camara`), metidos con `meter-puntos.mjs`. Antes de tocar nada se
comprobó que el contador da lo mismo que `contador-referencia.json`: **516 de 516, en todos los campos**.

| Contador | Exactas | Dentro de ±1 |
|---|---|---|
| El de la primera vuelta (sin modo experimental) | 269 | 361 |
| Modo experimental, v0.371.4 | 292 | 396 |
| **Modo experimental, v0.371.5** | **336** | **424** |

Frente a la v0.371.4 mejora 66 series y empeora 9. Sin el modo experimental, las 516 dan lo mismo que antes.

| Grupo | Series | Exactas antes → ahora | Dentro de ±1 |
|---|---|---|---|
| Peso muerto suelto, gimnasio real (MyDeadlift) | 191 | 175 → 188 | 187 → 191 |
| Peso muerto y rumano de demostración, cámara fija | 3 | 0 → 3 (8, 5 y 5 → 5, 3 y 3) | 0 → 3 |
| Peso muerto, competición, una repetición | 12 | 0 → 4 | 4 → 7 |
| Peso muerto con barra hexagonal, cámara en mano | 14 | 2 → 6 | 8 → 8 |
| Curl de bíceps (MM-Fit) | 16 | 0 → 6 | 0 → 11 |
| Remo con mancuernas | 15 | 0 → 6 | 10 → 14 |
| Elevaciones laterales | 13 | 1 → 8 | 11 → 12 |
| Extensión de tríceps | 15 | 4 → 5 | 11 → 13 |

**Qué se ha hecho, y por qué:**

- **Peso muerto y rumano: se sigue el hombro, no la muñeca.** Abajo, los discos tapan las muñecas, el modelo las adivina y tiemblan: de
  ahí salían las repeticiones de más «dentro de la serie». El hombro hace el mismo recorrido y se ve siempre.
- **Una repetición lo es si después la barra vuelve a bajar.** En las tomas bien grabadas sobraba siempre una, la misma: levantarse al
  final, ya sin la barra. Para la cámara es igual que un tirón, pero nadie vuelve a bajar. En pantalla, el número sale al bajar.
- **Rumano:** coger la barra del suelo y dejarla recorren el doble que las repeticiones; eso no cuenta.
- **Brazo y remo: la muñeca respecto al hombro.** Al agacharse a por las mancuernas bajan los dos. En press de hombros, press de banca y
  push press no se hace: ahí empeoraba.
- **Brazo: cada mano por su lado** (`dosMunecas`), para el curl alterno. Solo ahí: en lo demás no aporta y estropeaba dos clips.

**No están ajustadas a dedo:** moviendo cada umbral (bajar entre 0,2 y 0,7; juntas entre 0,3 y 0,6; del suelo entre 1,3 y 1,6) las exactas
del banco se quedan entre 312 y 316 con solo lo del peso muerto. A 5 y a 3,3 fotogramas por segundo, el peso muerto da lo mismo (203 y 204 de 221). En las
personas de MM-Fit que no se habían usado para ajustar nada (w18 a w20) mejoran igual: remo 0 → 5 de 9, curl 0 → 4 de 10, laterales 1 → 5 de 7.
Pero las reglas se han pensado mirando estas mismas series: la prueba de verdad es con grabaciones nuevas.

**Las 9 que empeoran:** tres pesos muertos en los que los puntos no son del levantador, sino de alguien de alrededor
(dv-892958-0000, -0302 y -0512, comprobado en el vídeo); uno en el que son suyos pero están descolocados (dv-963217-0376: de espaldas,
doblado y medio tapado; ver 0 quater); un remo en pantalla partida (dv-639914, 3 · 7 → 10); y cuatro de MM-Fit por una o dos
repeticiones (w16-s15 remo, 10 · 11 → 12; w16-s23 tríceps, 10 · 10 → 8; w17-s29 laterales, 10 · 12 → 13; w20-s18 tríceps, 10 · 10 → 11).

**Lo que sigue mal:**

- Con gente alrededor, el modelo coge a otra persona: no lo arregla el contador.
- En el peso muerto, si te agachas a la barra y te vuelves a levantar antes de empezar, eso cuenta.
- Sentadilla y press de banca no se han tocado. En press de banca desde antes de tumbarse no hay ninguna toma válida.
- El modelo del iPhone no se ha probado: prueba 6 de `PRUEBA-EN-IPHONE.md`.
- El análisis automático del vídeo (`tecnica-auto.js`) sigue la muñeca en el peso muerto por su cuenta y no se ha tocado.

## 0 bis. Tercera vuelta: sin vídeos propios (23/12/2026)

No va a haber vídeos propios: todo lo que dependía de ellos se cubre aquí con material público, o se dice que no se puede.
Este apartado es posterior al 0 y lo sustituye donde no coincidan. **Lo último está en 0 bis.8** (series de varias repeticiones).

> **Al juntarlo con la app (sesión de la app, 23/12/2026):** encendido el modo experimental
> del contador, en todos los ejercicios (decisión de Pelayo, 23/12 a las 16:09: mejora 45 series y no empeora ninguna; en el iPhone, sin
> medir). De los cuatro ajustes del contador se ha quitado
> `sinSueltas`, como recomienda este informe; los otros tres siguen apagados. Donde el texto hable de `sinSueltas`, es historia.

### 0 bis.1 Qué se ha buscado y qué ha salido

| Dónde | Resultado |
|---|---|
| Zenodo (14 búsquedas por su API) | Nada nuevo con barra. Un «Squat Dataset» sin barra y datos de fuerza sin vídeo. |
| Mendeley Data | Su buscador público no responde a programas. Por buscador general: solo MyDeadlift y el multivista, que ya están. |
| GitHub (15 búsquedas de proyectos de seguimiento de barra) | Solo uno trae vídeos de series (BarTrace, 13 vídeos con el peso de cada uno), pero su permiso es «para usar en BarTrace»: **no se usa** y se ha borrado lo bajado. |
| Wikimedia Commons | Sigue devolviendo «demasiadas peticiones» a esta dirección y pide escribirles para seguir; no se ha insistido. Los 9 archivos de 0.5 siguen sin bajar. |
| Kaggle «Workout/Exercises Video» | Licencia CC BY-NC-SA: no vale. |
| **DVIDS (medios del ejército de EE. UU., dominio público)** | **Lo que ha servido.** 13 vídeos de competiciones de powerlifting bajados; 4 usados (uno más, «Courtesy Video» sin autor militar, se deja fuera por prudencia). Separados en sus 50 tomas continuas de 8 s o más; **23 entran** en el banco. |

De las 50 tomas, dos anotadores independientes las miraron enteras: entran las 23 en que los dos ven el levantamiento completo
y coinciden en ejercicio y recuento (en 2 de ellas no coincidían, 1 frente a 2, y un tercer vistazo lo dejó en 1; están marcadas
como dudosas). Las otras 27 son primeros planos, tomas tapadas por ayudantes, rótulos o mezclas de planos (lista y motivo en
`anotaciones/dvids.json`).

### 0 bis.2 Conseguido frente al objetivo, ahora

| Lo que pedías | Antes | Ahora | Lo que sigue faltando |
|---|---|---|---|
| Sentadilla con barra, 10 series completas | 2 demostraciones | **+8 tomas** en gimnasio real, con discos y gente; en 5 al menos un anotador ve al levantador antes de coger la barra | Son intentos de competición: **una repetición** cada una. Ninguna serie de varias. |
| Press de banca, 10 series | 4 clips, todos ya tumbado | **+3 tomas** | Una repetición cada una. **Ninguna en la que los dos anotadores vean tumbarse**: las dos que lo mostraban quedaron fuera porque un ayudante tapa el levantamiento. |
| Peso muerto, 10 series | 191 repeticiones sueltas | **+12 tomas**; en 8 se le ve antes de agarrar la barra, y casi todas siguen hasta soltarla | Una repetición cada una. |
| Hip thrust, press militar con barra | Ninguno | Ninguno | No hay nada con licencia válida en lo que alcanzo. |
| Fondos de gimnasio real con discos colgados | Solo MyDeadlift con barra | **+23 tomas** con jaulas, discos sueltos y en soportes, público y ayudantes | Espejos: sigo sin ver ninguno. |
| Mismo atleta y misma carga a distinto esfuerzo, con RPE | Ninguno | **Ninguno en vídeo.** En su lugar, datos abiertos de encóder con el RIR real (0 bis.5) | No existe en abierto, que yo haya encontrado, vídeo con RPE fiable. |

### 0 bis.3 El contador con lo de antes y lo de después (lo que no se había podido medir)

Es la primera vez que el banco tiene levantamientos con barra grabados desde antes de coger la barra hasta después de
dejarla. Cada toma tiene **una** repetición. Lo que marca la app al parar:

| | Tomas | Exactas | Dentro de ±1 | Lo que marca |
|---|---|---|---|---|
| Sentadilla con barra | 8 | 3 | 7 | 0, 1, 1, 1, 2, 2, 2, 3 |
| Press de banca | 3 | 1 | 2 | 1, 2, 5 |
| Peso muerto | 12 | **0** | 4 | 2, 2, 2, 2, 3, 3, 4, 4, 4, 5, 5, 7 |
| Todas | 23 | 4 | 13 | **63 repeticiones contadas donde hay 23** |

De las 63: 19 las cuenta **antes** de empezar el levantamiento, 26 durante y 18 **después**. En peso muerto, 8 de 12 tomas
ya marcan algo antes de empezar (agacharse a colocar las manos, tensar, recolocarse) y 9 de 12 suman después (soltar la
barra, agacharse otra vez). Solo con cámara fija y cuerpo entero: sentadilla 2 de 5 exactas, peso muerto 0 de 6.

Las correcciones no lo arreglan: `esperarSerie`, `sinSueltas` y `dosMunecas` dan el mismo número en las 23 salvo una
(`sinSueltas` baja una de 5 a 3); `finCompleto` acierta una de peso muerto (de 2 a 1). El modo experimental da exactamente lo mismo que el normal en las 23,
también en las 3 de banca: **no se enciende** con este material, y sigue sin haber una toma válida desde antes de tumbarse.

Qué significa: con una serie de verdad, donde alguien se coloca, saca la barra y la deja, el contador de hoy cuenta de más
con barra. Hasta ahora no se veía porque los clips empezaban y acababan dentro de la serie. Pega: son competiciones, con
ayudantes pegados al levantador y cámara de reportero; en 9 de las 23 la cámara se mueve o hay duda. No es un gimnasio vacío
con el móvil apoyado.

### 0 bis.4 Disco y seguimiento en estas tomas

Disco anotado a ojo en 46 fotogramas (antes de empezar y arriba), sin ver el detector. Con discos de colores y la barra vista
casi siempre en oblicuo: 7 se ven redondos, 28 como elipse y 11 de canto.

- «Buscarlo solo» con 0,85: de los 7 redondos **no ve ninguno**. En los 39 que no se ven redondos se calla en 38 y en 1
  señala algo del fondo. No propone nada falso sobre discos sueltos, jaulas ni cabezas: 1 propuesta equivocada en 46.
  Con esto el total del banco queda en 47 de 87 discos redondos (54 %; antes 47 de 80).
- Seguidor, tocando el disco a mano: en 6 de 23 no arranca (no encuentra dónde agarrarse). De las 17 que arrancan, sigue
  hasta el final 10 y está sobre el disco con la barra arriba en 8. Da exactamente 1 repetición en 7 de 17 (en 6 da 0 y en 4
  da 2).

### 0 bis.5 Cuánto se frena la última repetición (sin cifra de RIR)

No hay vídeo emparejado, así que se mide con los datos abiertos que ya estaban en el banco (osf.io/5ejcp: 46 personas,
sentadilla con barra, 276 series hasta el fallo al 70, 80 y 90 %, velocidad de encóder). Como cada serie llega al fallo,
«parar con N en la recámara» es la repetición a la que le quedaban N: misma persona, misma carga, misma serie.
`scripts/frenada-datos-abiertos.py`.

| Le quedaban | Más lenta que la primera (mediana) | De cada 10 series, 8 están entre |
|---|---|---|
| 0 | 47,7 % | 28 % y 64 % |
| 1 | 37,3 % | 16 % y 53 % |
| 2 | 30,9 % | 11 % y 48 % |
| 3 | 27,1 % | 10 % y 42 % |
| 4 | 22,8 % | 6 % y 38 % |

- Dentro de la misma serie, la del fallo es 10,5 puntos más lenta que la anterior (mediana); en el 12,3 % de las series no
  fue más lenta.
- Depende mucho de la carga: con 1 en la recámara, 41 % de frenada al 70 % y 28 % al 90 %.
- La mitad de las repeticiones con 0-1 en la recámara frenan un 42 % o más. También frena tanto el 18 % de las que tenían
  2, el 7 % de las que tenían 3-4 y el 1,4 % de las que tenían 5 o más.

Lectura: la frenada distingue bien «muy lejos» de «al límite», y mal entre 0, 1 y 2. Y esto es con encóder: la cámara hoy
sigue el disco hasta el final en 10 de 17 tomas nuevas y 4 de 17 pesos muertos de MyDeadlift. **Sigue sin haber base para
enseñar una cifra de RIR.** Sí la hay, con una velocidad bien medida, para un aviso del tipo «esta última ha ido mucho más
lenta que la primera», sin número.

### 0 bis.6 Qué cambia en las recomendaciones

| Función | Antes | Ahora |
|---|---|---|
| Contador, como está | Experimental | **Experimental, y con un aviso nuevo:** con barra cuenta de más antes y después de la serie (63 por 23). Es lo primero que hay que arreglar antes de enseñarlo. |
| `esperarSerie` | Experimental | Experimental. No arregla lo anterior. |
| Modo experimental en banca | No todavía | **No todavía.** En 3 tomas nuevas no cambia nada. La prueba «desde antes de tumbarse» solo puede hacerse ya en el iPhone. |
| «Buscarlo solo» con 0,85 | Encendido como propuesta | Igual. Falla por callar (0 de 7 redondos nuevos), no por inventar. Con discos vistos en oblicuo no propone nada: hay que poder tocar a mano. |
| Seguidor | Experimental, sin velocidades | Igual. |
| RIR por velocidad | Ninguna cifra | **Ninguna cifra.** |

### 0 bis.7 Límites

- Las 23 tomas son de un solo tipo de sitio (competiciones militares) y de una repetición. Sirven para lo de antes y lo de
  después, no para saber cómo cuenta una serie de 8.
- Siguen sin cubrir: series de varias repeticiones con barra desde antes de cogerla, banca desde antes de tumbarse, hip
  thrust, press militar con barra y vídeo con RPE.
- El punto 15 (rodillas) sigue pendiente: la app no tiene la función.
- En el entorno se han permitido dos sitios más para poder bajar esto: `www.dvidshub.net` y su servidor de vídeo.

### 0 bis.8 Ampliación del mismo día: series de varias repeticiones con barra

Una segunda búsqueda en DVIDS sí encontró series de varias repeticiones. Lo que dice este apartado corrige a 0 bis.2 y
0 bis.7 donde decían «ninguna serie de varias». Con esto el banco tiene **1.010 vídeos y 516 series contadas**.

| Material nuevo (dominio público) | Qué es | Tomas |
|---|---|---|
| Demostraciones de los Marines, 2017 (Capt. Matthew Holfinger) | Una persona, gimnasio real, cámara fija, cuerpo entero, de pie junto a la barra antes de empezar. Sentadilla trasera (7 reps), frontal (5), lateral (5), sobre la cabeza (6), búlgara (4), peso muerto (5) y rumano (3) | 7 |
| Demostraciones de los Marines, 2018 (mismo autor) | Press de banca, press inclinado, remo con barra, buenos días, push press, peso muerto rumano y **press militar de pie**, 3 reps cada una. **Pantalla partida**: dos vistas a media altura, la persona se ve pequeña | 7 |
| Prueba de peso muerto a 3 repeticiones del ejército (Jason Norris) | Barra hexagonal, al aire libre, con gente alrededor, cámara en mano. 27 tomas; entran las 14 con un solo levantador y cuerpo entero (de 1 a 9 reps) | 14 |

Dos anotadores independientes coincidieron en el recuento de todas. Quedan fuera una con goma en vez de barra, otra con
dos ejercicios seguidos, 9 primeros planos, 3 tomas con varios levantadores seguidos y 1 mitad primer plano.

**Contador, como está hoy:**

| | Tomas | Reps reales | Marca | Exactas | ±1 | De más antes / después de la serie |
|---|---|---|---|---|---|---|
| Demostraciones 2017, cámara fija y cuerpo entero | 7 | 35 | 42 | 4 | 4 | 3 / 1 |
| · de ellas, las 4 sentadillas a dos piernas | 4 | 23 | 23 | **4** | 4 | 0 / 0 |
| · peso muerto, rumano y búlgara | 3 | 12 | 19 | 0 | 0 | 3 / 1 |
| Demostraciones 2018, pantalla partida | 7 | 21 | 38 | 0 | 2 | 13 / 6 |
| Peso muerto a 3 reps, cámara en mano | 14 | 54 | 57 | 2 | 8 | 13 / 6 |

- **Sentadilla con barra, bien grabada: 4 de 4 exactas** (7, 5, 5 y 6 repeticiones), sin contar nada antes ni después. Es
  el mejor resultado del contador con barra en todo el banco.
- **Peso muerto sigue fallando** incluso con cámara fija, de lado y cuerpo entero: marca 8 donde hay 5 (las 3 de más,
  dentro de la serie), y 5 donde hay 3 en el rumano. En las 14 tomas con barra hexagonal: 2 exactas; en unas cuenta de
  más (10 por 7) y en otras de menos (5 por 9, 1 por 3).
- Las de pantalla partida no son una prueba justa: nadie graba así y hay dos figuras en imagen. Se anotan pero no deben
  pesar en la decisión. Aun así, lo único que hay de press de banca (marca 12 por 3) y de press militar de pie (4 por 3).
- Modo experimental: en estas 28 tomas da lo mismo que el normal. En todo el banco sigue mejorando 45 series y empeorando 0.
- Ajustes, en todo el banco (516 series): `esperarSerie` no cambia ninguna; `sinSueltas` mejora 26 y empeora 10;
  `finCompleto` mejora 7 y empeora 3; `dosMunecas` mejora 16 y empeora 2. Total del contador: 269 exactas y 361 dentro de ±1.

**Disco y seguimiento** en el peso muerto de demostración (disco negro visto redondo, de lado): «Buscarlo solo» lo
encuentra en los 2 fotogramas anotados; el seguidor, tocando el disco, lo sigue el 98 % de la toma y cuenta **5 de 5**
repeticiones, donde el contador por puntos del cuerpo marca 8. Total del banco: 49 de 89 discos redondos (55 %),
78 propuestas falsas en 1.468 fotogramas sin disco redondo (5,3 %).

**Qué cambia:**

- Con barra, el contador vale para sentadilla bien encuadrada y no vale todavía para peso muerto. La recomendación sigue
  siendo «experimental», pero ya se puede decir por ejercicio.
- En peso muerto visto de lado con el disco redondo, contar con el disco funciona donde los puntos del cuerpo fallan
  (una sola toma: es una pista, no una prueba).
- Press de banca desde antes de tumbarse, hip thrust y vídeo con RPE siguen sin cubrir. Press militar con barra: solo la
  toma de pantalla partida.

## 0. Segunda vuelta (v0.371.0): lo conseguido, lo medido y lo que recomiendo

Lo de este apartado es posterior al resto del informe y lo sustituye donde no coincidan. Se ha hecho sobre la v0.371.0, en la
rama `claude/validacion-camara-lo-que-falta` (que ya lleva dentro `main` hasta la v0.371.1), con 959 vídeos (antes 214). Nada está encendido: todo lo nuevo es una opción
apagada, y sin las opciones la app hace exactamente lo de antes (comprobado serie a serie, ver 0.6).

### 0.1 Lo conseguido frente a lo que pedías

| Lo que pedías | Conseguido | Lo que falta y por qué |
|---|---|---|
| Sentadilla con barra, 10 series completas | **Ninguna nueva.** Siguen las 2 demostraciones de Commons (2 y 4 repeticiones). | No hay series completas con licencia válida: Commons y Mixkit son planos cortos. Sí hay 24 vídeos de sentadilla **sin barra** en gimnasio real (multivista), 21 con recuento válido. |
| Press de banca, 10 series | **4 clips**: 2 demostraciones de Commons (una nueva, 3 repeticiones) y 2 de Mixkit (6 y 4 repeticiones). | Todos empiezan ya tumbado. **Ninguno grabado desde antes de tumbarse.** |
| Peso muerto, 10 series | **191 repeticiones sueltas** con barra y discos en gimnasios reales (MyDeadlift: 7 personas, de lado, móvil fijo, con máquinas y gente detrás). | El conjunto viene cortado repetición a repetición: ninguna serie completa. |
| Dominadas | **3 clips** de Mixkit con recuento (1, 2 y 8 repeticiones). | Otro quedó fuera porque los dos anotadores no coincidieron (2 y 3) y otro no eran dominadas. |
| Hip thrust | **Ninguno.** | No he encontrado ninguno con licencia que lo permita. |
| Remo con barra | **1 demostración** de Commons (5 s, 2 repeticiones). | |
| Press militar con barra | **Ninguno bajado.** | Hay uno localizado en Commons que no se deja bajar desde aquí (ver 0.5). |
| Fondos de gimnasio real | **477 vídeos** del multivista grabados en un gimnasio de verdad (23 personas; máquinas, jaulas, mancuerneros, discos en los soportes, gente detrás), sin barra, y las 191 repeticiones de MyDeadlift, con barra. Otros 44 del multivista (3 personas) están grabados en una casa. | No he visto espejos en ninguno, y con barra y discos colgados detrás solo hay lo de MyDeadlift. El multivista lleva las caras difuminadas y algunos fotogramas difuminados enteros, que engañan al detector (0.3). |
| Mismo atleta y misma carga a distinto esfuerzo, con RIR o RPE | **Ninguno.** | No hay vídeo público así. Se cubre con datos abiertos de encóder (0 bis.5). |

De las tres vías que diste: de los candidatos de Commons han entrado 2 (press de banca y remo con barra) y quedan 9 sin
bajar (0.5); MyDeadlift y el multivista de Mendeley están enteros, bajados por su API pública, sin saltar ninguna
comprobación; BigThree100 no se ha usado: su página no responde desde aquí, no he podido leer su licencia y por lo que se
describe en una nota de su universidad son datos de movimiento grabados con relojes, no vídeo. Además: 31 clips de Mixkit con su licencia libre (los 37 con licencia «restringida»,
solo para uso personal, se han dejado fuera).

Recuentos nuevos: 64 vídeos contados a ojo por dos anotadores independientes, sin usar el contador. Coincidieron en 60; los
4 en que no coincidieron (por una repetición) no entran en las cifras. Otros 2 del multivista venían mal (uno es copia exacta
del vídeo de otra persona y otro no es una sentadilla) y están excluidos. Quedan 58 series nuevas con recuento.

### 0.2 Recomendación por función

| Función | Recomendación | En qué números se apoya |
|---|---|---|
| Contador, como está hoy | **Dejar como experimental.** | 259 de 465 series exactas (55,7 %), 334 dentro de ±1 (71,8 %). Con barra, sin contar los dos tiempos ni el peso muerto suelto: 13 de 20 exactas y 19 dentro de ±1 (son clips cortos, no series completas). Peso muerto suelto: 175 de 191. Flexiones: 0 de 33. |
| Contador, modo experimental (hombro y postura) | **Encender en flexiones. En press de banca, no todavía.** | En 465 series mejora 45 y **no empeora ninguna**; en las otras 420 da el mismo número. Lo que mejora: flexiones (32 de 33 series), extensión de tríceps (10) y press de hombros con mancuernas (3). En flexiones pasa de 0 a 17 exactas y de 1 a 26 dentro de ±1; en las 16 del multivista, que no existían cuando se ajustó, de 0 a 5 exactas y de 0 a 11 dentro de ±1. Tríceps y press de hombros solo están medidos en MM-Fit (una sala y una cámara); en las semanas que no se usaron para ajustar mejoran 6 y 3 series y no empeora ninguna. En los 4 clips de banca da lo mismo que el de siempre. No hay ningún vídeo público de banca grabado desde antes de tumbarse, así que eso sigue sin probar (ver 0 bis.3: tampoco en las tomas nuevas). |
| Contador: no enseñar el número hasta que haya dos repeticiones (`esperarSerie`) | **Dejar como experimental.** | El recuento al parar no cambia en ninguna de las 465. El número que aparece antes de empezar la serie baja de 139 series a 53, y las veces que el número baja en pantalla, de 180 a 119. A cambio, una repetición suelta no sale en pantalla hasta parar: 178 de los 191 pesos muertos sueltos pasan de marcar 1 a marcar 0 mientras se graba. |
| Contador: no contar la repetición cortada al parar (`finCompleto`) | **Dejar como experimental.** | Mejora 6 series y empeora 3 (0.4). |
| Contador: las dos muñecas por separado (`dosMunecas`) | **Dejar como experimental.** Encenderlo solo en curl de bíceps sí tiene números. | Mejora las 16 series de curl de bíceps con mancuernas (exactas de 0 a 6, dentro de ±1 de 0 a 14) y no mejora ningún otro ejercicio. Empeora 2 clips de Mixkit de otros ejercicios (0.4). |
| Contador: quitar las repeticiones sueltas (`sinSueltas`) | **Quitar.** | Mejora 20 y empeora 10. En las 60 series añadidas después de ajustarlo (Mixkit, multivista y dos de Commons) no mejora ninguna y empeora 6. |
| «Buscarlo solo» con 0,85 | **Dejarlo encendido como está: una propuesta que la persona confirma.** No bajar el tamaño mínimo ni mirar más fotogramas. | Acierta 47 de 80 discos redondos (58,8 %). Propone un círculo donde no hay ningún disco en 78 de 1.456 fotogramas (5,4 %): 5,3 % en MM-Fit y 2,8 % en gimnasio real; contra una pared lisa y sin puntos del cuerpo, 34 %, casi siempre la cabeza. Mirando todos los fotogramas de los vídeos sin barra (7.310) sale igual: 4,9 %, y 2,9 % en gimnasio real. En peso muerto en gimnasio real (MyDeadlift) acierta 18 de 35. |
| Seguir la barra, como está hoy | **Dejar como experimental. No dar velocidades.** | Tocando el disco a mano en peso muerto en gimnasio real (MyDeadlift), sigue hasta el final 4 de 17 y está sobre el disco, con la barra arriba, en 4 de 10. En los dos tiempos, 0 de 9. |
| Seguidor: abstenerse si deja de parecer un disco | **Encender cuando el seguimiento arranque de una propuesta automática.** | De las 73 trayectorias que arrancan sobre algo que no es un disco, para 41, y las que acaban dando 3 «repeticiones» o más bajan de 36 a 18. Sobre discos de verdad (50 trayectorias) no corta ninguna que siguiera encima: ninguna de las 35 de sentadilla, banca y peso muerto, y 2 de dos tiempos que ya se habían ido del disco. |
| Seguidor: recuperar la barra | **Dejar como experimental y no admitir los levantamientos olímpicos.** | Peso muerto: hasta el final, de 4 a 7 de 17. Dos tiempos: de 0 a 3 de 9. Pero también sigue más tiempo lo que no es un disco (de 36 a 42 con 3 «repeticiones» o más) y junto a «abstenerse» pierde parte de lo ganado. |
| RIR por velocidad | **No enseñar ninguna cifra** (igual que antes). | Ver 0 bis.5: la frenada medida con encóder no separa 0, 1 y 2 en la recámara. |
| Rodillas, frente y lado | **Pendiente.** | La app no tiene la función. El multivista sí da material para cuando exista: sus tres cámaras graban la misma serie a la vez, aunque no empiezan ni acaban en el mismo instante. |

### 0.3 Lo medido con los vídeos nuevos

**Contador** (lo que hace la app hoy, 465 series):

| Grupo | Series | Exactas | Dentro de ±1 | Sesgo |
|---|---|---|---|---|
| Lo de la primera vuelta | 214 | 66 | 111 | −0,61 |
| Peso muerto suelto, gimnasio real (MyDeadlift) | 191 | 175 | 187 | +0,06 |
| Mixkit (clips cortos de gimnasio) | 21 | 9 | 19 | +0,57 |
| Sentadilla sin barra, de frente (multivista) | 8 | 6 | 8 | −0,25 |
| Sentadilla sin barra, en diagonal | 7 | 0 | 4 | −1,29 |
| Sentadilla sin barra, de lado | 6 | 1 | 3 | −2,33 |
| Flexiones (multivista), contador de hoy | 16 | 0 | 0 | −9,94 |
| Flexiones (multivista), modo experimental | 16 | 5 | 11 | −0,44 |
| Commons, lo nuevo (banca y remo con barra) | 2 | 2 | 2 | 0 |

- **Press de banca** (4 clips, todos empezados ya tumbado): 3 exactos; el cuarto cuenta 3 donde hay 2. En uno de los cuatro
  (Mixkit, 4 repeticiones) ya marcaba 1 antes de empezar. El modo experimental da lo mismo en los cuatro.
- **Dominadas** (3 clips): 1 exacto; en los otros dos cuenta una de más (3 donde hay 2 y 9 donde hay 8).
- **Series completas grabadas desde antes de coger la barra: no hay ninguna**, así que eso no se ha podido medir.
- En Mixkit y multivista (58 series) el número ya marcaba 1 o más antes de empezar en 11 y bajó en pantalla en 36.
- La sentadilla se cuenta bien de frente y mal de lado y en diagonal: en esas dos vistas se le escapan repeticiones.

**Disco con 0,85** (1.569 fotogramas de 774 vídeos; 80 con un disco redondo a la vista, 33 con el disco girado, de canto o
tapado y 1.456 sin ningún disco a la vista):

| Dónde | Acierta el disco redondo | Propone un círculo donde no hay disco |
|---|---|---|
| Todo el banco | 47 de 80 (58,8 %) | 78 de 1.456 (5,4 %) |
| Dos tiempos (de lado los aciertos) | 29 de 45 | 2 de 76 |
| Peso muerto en gimnasio real (MyDeadlift) | 18 de 35 (51,4 %) | — |
| MM-Fit (sala sin barra) | — | 16 de 300 (5,3 %) |
| Multivista, en gimnasio real sin barra (477 vídeos) | — | 27 de 954 (2,8 %) |
| Multivista, en una casa contra pared lisa (44 vídeos) | — | 30 de 88 (34,1 %) |

- Con el 0,67 de antes: 57 de 80 y 861 de 1.456 (59 %). Con 0,8: 54 de 80 y 199 de 1.456 (13,7 %). Con 0,9: 36 de 80 y 32.
  El cambio a 0,85 aguanta con los vídeos nuevos: los falsos siguen en el 5 % de media y son el 2,8 % en gimnasio real sin barra.
  Lo que cuesta es más de lo que decía el barrido de la primera vuelta: en peso muerto en gimnasio real se queda sin ver casi
  la mitad de los discos (17 de 35), y en esos 42 fotogramas no señala ninguna otra cosa.
- Con los puntos del cuerpo (aproximación de lo que hace el iPhone): 40 de 80, y 37 de los 498 fotogramas sin disco que
  tienen puntos del cuerpo (7,4 %).
- En qué cae cuando se equivoca en el multivista, mirados los 57 uno a uno. En gimnasio (27): 9 en la cabeza, 7 en fotogramas
  que el propio conjunto trae difuminados enteros, 4 en el cuerpo, 4 en un ventilador de pared, 1 en el disco de una
  mancuerna, 1 en un objeto de un soporte y 1 en el suelo. **Ninguno claro en un disco colgado.** En casa (30): 23 en la cabeza
  o la cara, 6 en el disco de una mancuerna y 1 en el cuerpo. La cabeza oscura sobre una pared clara es lo que más le engaña;
  aquí el detector iba sin puntos del cuerpo, que es lo que en el iPhone le hace esquivarla.
- **En todos los fotogramas** (uno cada 3 s de los 689 vídeos sin barra, enteros: 7.310 fotogramas en los que cualquier
  círculo es inventado). Sale lo mismo que mirando dos fotogramas por vídeo:

  | Dónde | Vídeos | Fotogramas | Propone un círculo con 0,85 | Vídeos en que lo propone alguna vez | Con 0,67 | Con 0,8 | Con 0,9 |
  |---|---|---|---|---|---|---|---|
  | Multivista, en gimnasio real | 477 | 4.880 | 140 (2,9 %) | 85 (17,8 %) | 53,2 % | 10,7 % | 0,8 % |
  | Multivista, en una casa | 44 | 403 | 115 (28,5 %) | 26 (59,1 %) | 71,5 % | 40,7 % | 15,9 % |
  | MM-Fit | 150 | 1.927 | 97 (5,0 %) | 55 (36,7 %) | 73,3 % | 15,9 % | 1,4 % |
  | Mixkit, clips sin barra | 18 | 100 | 5 (5,0 %) | 4 (22,2 %) | 56 % | 13 % | 1 % |
  | Todo | 689 | 7.310 | 357 (4,9 %) | 170 (24,7 %) | 59,5 % | 13,8 % | 1,8 % |

  Lo que cuenta para la app es la columna por fotograma, porque «Buscarlo solo» mira un solo fotograma. La de vídeos dice
  otra cosa: mirando unos diez fotogramas por vídeo, en uno de cada cuatro acaba proponiendo algo alguna vez, y por eso mirar
  más fotogramas (corrección 8) empeora.

**Seguidor** (el de hoy, sin ajustes):

| Cómo empieza | Trayectorias | Sigue hasta el final | Sobre el disco en el control |
|---|---|---|---|
| Tocando el disco, Commons (sentadilla y banca) | 4 | 3 | 1 de 1 |
| Tocando el disco, peso muerto en gimnasio real | 17 | 4 | 4 de 10 |
| Tocando el disco, dos tiempos de lado | 9 | 0 | 0 de 9 |
| Tocando la barra, press landmine | 4 | 2 | — |
| Solo, disco bien detectado (peso muerto) | 10 | 1 | 1 de 5 |
| Solo, sobre algo que no es el disco (MM-Fit y multivista) | 73 | 40 | no hay disco |

De esas 73 que arrancan sobre algo que no es un disco, 61 dan alguna «repetición» y 36 dan 3 o más. Con 0,85 pasa mucho
menos que antes (73 trayectorias de 1.342 fotogramas, frente a 227 de 300), pero cuando pasa sigue midiendo.

### 0.4 Las correcciones 3 a 8, cada una antes y después

Cada una es una opción apagada. «Antes» es la app de `HEAD` (`--base=HEAD`); «después», la misma con esa sola opción.

| N.º | Corrección | Opción | Mejoran | Empeoran | Recomendación |
|---|---|---|---|---|---|
| 3 | No enseñar el número hasta que haya una serie | `esperarSerie` | Antes de empezar marcaba algo en 139 series; ahora en 53 | Al parar, ninguna. En pantalla, 195: no enseña las repeticiones sueltas | Experimental |
| 3 | Descartar las repeticiones sueltas | `sinSueltas` | 20 | **10** | Quitar |
| 6 | No dar por completa la repetición cortada al parar | `finCompleto` | 6 | **3** | Experimental |
| 7 | Las dos muñecas por separado | `dosMunecas` | 16 | **2** | Experimental |
| 4 | Seguidor: abstenerse | `abstenerse` | Para 41 de 73 trayectorias que no siguen un disco | **2**, las dos ya fuera del disco | Encender con la propuesta automática |
| 5 | Seguidor: recuperar la barra | `recuperar` | 12 de 50 | **3** | Experimental |
| 8 | Disco: admitir discos más pequeños | (solo medido) | Ninguno | Aciertos de 47 a 45 y falsos de 78 a 97 | No hacerlo |
| 8 | Disco: mirar los fotogramas siguientes | (solo medido) | Aciertos de 47 a 52 de 80 | Falsos de 78 a 174 de 1.456 | No hacerlo |

Las que empeoran, con sus números (referencia · antes → después):

- **`sinSueltas`, 10 series.** MM-Fit: press de hombros w16-s10, 10 · 7 → 6; tríceps w16-s21, 10 · 10 → 9; abdominales w18-s18,
  10 · 6 → 5; tríceps w18-s20, 10 · 9 → 7. En las cuatro, lo que quita está fuera de la serie etiquetada: eran repeticiones
  de más que tapaban otras que el contador no veía. Multivista: sentadilla 001 en diagonal, 17 · 13 → 12; flexiones 003 en
  diagonal, 19 · 9 → 8; flexiones 003 de frente, 19 · 15 → 14; sentadilla 003 de lado, 19 · 18 → 17; flexiones 006 de frente,
  17 · 5 → 3; sentadilla 007 de lado, 15 · 12 → 7. Aquí quita repeticiones buenas: cuando al contador se le escapan varias
  seguidas, las que quedan parecen sueltas.
- **`finCompleto`, 3 series** (MM-Fit): tríceps w19-s21, 11 · 2 → 1; abdominales w20-s15, 10 · 1 → 0; elevaciones laterales
  w19-s26, 9 · 9 → 8. En las dos primeras quita un gesto de después de la serie que el vídeo corta a medias (el recuento ya era
  malo). En la tercera quita la última repetición buena, porque el clip acaba justo cuando termina de subir. Mejora 6: cuatro
  pesos muertos sueltos (2 → 1, 2 → 1, 2 → 1 y 3 → 2 con referencia 1), unas dominadas (2 · 3 → 2) y una sentadilla (10 · 12 → 11).
- **`dosMunecas`, 2 clips de Mixkit**: elevación de rodillas colgado, 5 · 5 → 9; cargada, sentadilla y press con mancuernas,
  1 · 3 → 5. La referencia del primero es dudosa (sale de las notas de los anotadores, que lo contaron como dominadas). Los
  umbrales se retocaron una vez, tras ver que la primera versión estropeaba tres series de dos tiempos; esos dos
  clips llegaron después y no se ha vuelto a tocar.
- **`esperarSerie`**: al parar no cambia nada. Mientras se graba, el número al acabar la serie queda peor en 195: 178 pesos
  muertos sueltos (de 1 a 0), 11 series de MM-Fit en las que el contador solo veía 1 de 10 (de 1 a 0), 3 clips de Mixkit (de 1
  a 0) y 3 series del multivista (dos de 2 a 0 y una de 1 a 0).
- **`abstenerse`, 2 trayectorias** de dos tiempos tocando el disco: cj-0022 de lado, 3 · 1 → 0 (seguía el 31 % y ahora el 5 %);
  cj-0041 de lado, 3 · 1 → 0 (del 27 % al 23 %). Las dos ya estaban fuera del disco en el control: pararlas es lo que se le pide.
- **`recuperar`, 3 trayectorias** de dos tiempos: cj-0032 de lado, 3 · 1 → 6; cj-0042 de lado tocando, 3 · 1 → 11; y solo,
  3 · 0 → 11. Ahora sigue la barra hasta el final (antes el 20 %), pero cada levantamiento tiene varias subidas y las cuenta
  todas. Además, lo que no es un disco también se sigue más: con 3 «repeticiones» o más, de 36 a 42 de 73.
- **`abstenerse` y `recuperar` juntas**: mejoran 8 y empeoran 5 de 50; «abstenerse» corta parte de lo que «recuperar» acaba de
  encontrar (dos tiempos sobre el disco en el control: 3 con «recuperar», 1 con las dos).
- **Disco más pequeño**: con el mínimo en 0,04 (hoy 0,045), 45 de 80 y 97 falsos; con 0,035, 39 y 239; con 0,03, 37 y 362.
  Conociendo la altura de la persona y bajando a 0,07 de esa altura: de 40 a 43 de 80, y de 37 a 65 falsos de 498. Los discos
  que no ve en gimnasio real no se arreglan con el tamaño.
- **Mirar 0,2, 0,4 y 0,6 s después**: 5 aciertos más (22 en vez de 18 de 35 en peso muerto) y los falsos de 5,4 % a 12 %.

### 0.5 Lo que hay que bajar a mano

Wikimedia Commons corta las descargas desde este entorno (responde «demasiadas peticiones») y no se ha forzado. Son nueve
archivos. Ya no son imprescindibles (ver 0 bis: DVIDS cubre lo de antes y lo de después con barra). Si aun así se quieren,
se bajan con el navegador y van, con su nombre tal cual, a `validacion-camara/local/originales/commons/`.

| Archivo | Pesa | Licencia | Enlace |
|---|---|---|---|
| `Deadlift_-_exercise_demonstration_video.webm` | 0,4 MB (446.868 bytes) | CC BY 3.0 | https://upload.wikimedia.org/wikipedia/commons/6/62/Deadlift_-_exercise_demonstration_video.webm |
| `Shoulder_press_-_exercise_demonstration_video.webm` | 0,5 MB (463.728 bytes) | CC BY 3.0 | https://upload.wikimedia.org/wikipedia/commons/6/69/Shoulder_press_-_exercise_demonstration_video.webm |
| `Army_Combat_Fitness_Test-_3_Repetition_Maximum_Deadlift_(MDL)_(Event_1).webm` | 23,3 MB (23.306.867 bytes) | Dominio público | https://upload.wikimedia.org/wikipedia/commons/a/af/Army_Combat_Fitness_Test-_3_Repetition_Maximum_Deadlift_%28MDL%29_%28Event_1%29.webm |
| `Free_Weight_Training_Assistive_Exercise-_Assistive_Sumo_Deadlift.webm` | 7,5 MB (7.480.564 bytes) | Dominio público | https://upload.wikimedia.org/wikipedia/commons/2/29/Free_Weight_Training_Assistive_Exercise-_Assistive_Sumo_Deadlift.webm |
| `Half_rack_resistance_exercise_workout.webm` | 23,6 MB (23.632.071 bytes) | CC BY 3.0 | https://upload.wikimedia.org/wikipedia/commons/e/eb/Half_rack_resistance_exercise_workout.webm |
| `Goldenberg_bench_press_world_record_156kg_2020.webm` | 17,0 MB (16.974.659 bytes) | CC BY-SA 4.0 | https://upload.wikimedia.org/wikipedia/commons/e/eb/Goldenberg_bench_press_world_record_156kg_2020.webm |
| `Crossfit_Squat_Snatch.webm` | 9,0 MB (9.039.413 bytes) | CC BY-SA 4.0 | https://upload.wikimedia.org/wikipedia/commons/c/c5/Crossfit_Squat_Snatch.webm |
| `Strength_Training_Circuit-_Forward_Lunge.webm` | 6,7 MB (6.677.033 bytes) | Dominio público | https://upload.wikimedia.org/wikipedia/commons/5/57/Strength_Training_Circuit-_Forward_Lunge.webm |
| `Kettlebell_Lunge_and_Twist.webm` | 3,0 MB (3.005.172 bytes) | CC BY-SA 4.0 | https://upload.wikimedia.org/wikipedia/commons/2/21/Kettlebell_Lunge_and_Twist.webm |

Los dos primeros son los que más interesan (peso muerto y press militar con barra, del mismo autor que los que ya hay). Los
enlaces, tamaños y licencias son los que da la API de Commons. Ninguno se ha visto todavía: su contenido está por revisar, y
puede que alguno no sirva.

### 0.6 Qué ha cambiado en el código y qué no

- `web/src/logica/contar-vivo.js`: cuatro opciones nuevas en `crearContador` (`sinSueltas`, `esperarSerie`, `finCompleto`,
  `dosMunecas`), apagadas. Sin ellas, en las 465 series el recuento, el número en pantalla, el momento de cada repetición y el
  recorte son idénticos a los de `HEAD`: 0 diferencias.
- `web/src/logica/seguir-disco.js` (nuevo): `crearSeguidorDeDisco(…, { abstenerse, recuperar })`. Sin opciones devuelve el
  seguidor de siempre. `analisis.js` y `disco.js` no se han tocado, y la interfaz sigue llamando al seguidor de siempre.
- La corrección 8 (disco) se ha medido en el banco (`probar-disco.mjs --reintentos` y los radios mínimos) y no se ha llevado a
  la app, porque las dos variantes empeoran. La interfaz (`web/src/ui/`) no se ha tocado.
- Pruebas: 12 comprobaciones nuevas en `test/contar-vivo.test.mjs` (38 en total) y un archivo nuevo, `test/seguir-disco.test.mjs`
  (11), añadido a `npm test`. Los 365 archivos de prueba del repositorio pasan en la rama, ya con `main` (v0.371.1) dentro.
  Para añadir la prueba nueva se ha tocado la línea `test` de `package.json`: si la sesión de la app la cambia a la vez, habrá
  que juntar las dos.
- Para encender algo: el modo experimental y los ajustes del contador se pasan en
  `web/src/ui/tecnica/analisis/contar-camara.js:12`; «abstenerse», cambiando `crearSeguidor` por `crearSeguidorDeDisco` en
  `web/src/ui/tecnica/analisis/procesar.js:109`.

### 0.7 Límites de esta vuelta

- Sigue sin haber series completas con barra grabadas desde antes de cogerla, ni banca desde antes de tumbarse, ni series
  emparejadas. Lo que dependa de eso está sin medir, no medido a medias.
- Los recuentos nuevos son de dos anotadores que miraban fotogramas, no de quien hizo la serie. Donde dudaron está apuntado.
- Los clips de Mixkit pueden estar a cámara lenta: valen para contar y para el disco, no para velocidades.
- El modelo de Apple del iPhone no se ha ejecutado. Qué probar allí y cómo apuntarlo: [PRUEBA-EN-IPHONE.md](PRUEBA-EN-IPHONE.md).

## 1. Veredicto por función (primera vuelta, 214 vídeos)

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

**Las correcciones 3 a 8 están hechas como opciones apagadas y medidas una a una: el resultado está en el apartado 0.4.**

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
