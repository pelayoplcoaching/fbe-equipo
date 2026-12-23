# Banco de pruebas de la cámara de técnica (vídeos reales)

Pruebas de las funciones de cámara con grabaciones reales de personas entrenando, sacadas de conjuntos de datos abiertos.
Mide lo que hace **el código de la app tal como está** (`web/src/logica/*.js`, sin copiar ni tocar nada) y lo compara con
referencias que no salen del propio algoritmo: etiquetas de los autores de cada conjunto, anotaciones hechas a mano y
medidas de un encóder.

- Punto 13 · contador de repeticiones → `scripts/probar-contador.mjs`
- Punto 18 · detectar el disco de la barra → `scripts/probar-disco.mjs`; seguirlo → `scripts/probar-seguidor.mjs`
- Punto 14 · velocidad y RIR → `scripts/probar-seguidor.mjs` (lo que se mide en el vídeo) y `scripts/rir-datos-abiertos.py`
  (si la velocidad permite estimar el RIR, con datos abiertos de velocidad y fallo real)
- Punto 15 · rodillas de frente y de lado → no hay función que probar; ver el informe

El resultado, con las recomendaciones, está en [`INFORME.md`](INFORME.md).

## Qué va al repositorio y qué no

| | |
|---|---|
| `fuentes.json` | De dónde sale cada cosa: URL, autores, licencia y suma de comprobación de cada archivo. También las fuentes descartadas y por qué. |
| `anotaciones/*.json` | Lo anotado a mano (posición del disco, comprobación de repeticiones, vista). |
| `manifiesto.json` / `manifiesto.csv` | Un registro por vídeo: fuente, licencia, ejercicio, vista, resolución, repeticiones, disco, peso, deportista anónimo… Lo escribe `preparar.mjs`. |
| `scripts/` | Todo lo necesario para repetir las pruebas. |
| `local/` | **No va a Git** (`.gitignore`): originales descargados, clips, cachés y resultados. Nada de aquí se sube a ningún sitio. |

No hay vídeos privados de deportistas de FBE: solo conjuntos públicos con licencia que permite este uso.

## Repetir las pruebas

Hace falta Node 22, `ffmpeg`, Python 3 y Chromium con Playwright (para ejecutar el mismo modelo de pose que usa la web).
Unos 25 GB de disco y varias horas de máquina, casi todas en la extracción de los puntos del cuerpo.

```bash
npm ci
node validacion-camara/scripts/descargar.mjs        # ~12 GB a local/originales, con comprobación de sumas
node validacion-camara/scripts/preparar.mjs         # clips en local/videos y manifiesto
node validacion-camara/scripts/pose.mjs --procesos=4            # puntos del cuerpo de cada clip (caché)
node validacion-camara/scripts/probar-contador.mjs  # punto 13
node validacion-camara/scripts/probar-disco.mjs     # punto 18: detección
node validacion-camara/scripts/probar-seguidor.mjs  # punto 18: seguimiento · punto 14: tiempos y velocidad relativa
python3 -m venv validacion-camara/local/venv && validacion-camara/local/venv/bin/pip install pandas openpyxl numpy scipy statsmodels
validacion-camara/local/venv/bin/python -I validacion-camara/scripts/rir-datos-abiertos.py   # punto 14: RIR
```

Después, `node validacion-camara/scripts/resumen.mjs` saca las tablas del informe a partir de esos resultados.

Los cuatro vídeos de Wikimedia Commons los baja `descargar.mjs` como los demás; si Commons limita las peticiones (HTTP 429,
lo habitual), `python3 -I validacion-camara/scripts/bajar-commons.py "<Nombre_del_archivo.webm>" …` reintenta con paciencia.
`scripts/buscar-commons.py "barbell squat" "deadlift" …` lista candidatos con su licencia y su autor, sin bajar nada.

Opciones útiles:

- `--filtro=<regex>` (todos los `probar-*` y `pose.mjs`): solo los vídeos cuyo identificador encaje.
- `--base=<revisión de Git>` (p. ej. `--base=HEAD`): prueba la lógica de la app **de esa revisión** en vez de la del directorio
  de trabajo y deja los resultados en `local/resultados/base-<revisión>/`. Sirve para comparar el antes y el después de un cambio.
- `probar-contador.mjs --ajustes=esperarSerie,finCompleto,dosMunecas` (uno o varios): enciende esos ajustes del
  contador (apagados en la app) y deja el resultado en `contador-<ajustes>.json`. El antes y el después, serie a serie:
  `node scripts/comparar.mjs local/resultados/base-HEAD/contador.json local/resultados/contador-finCompleto.json` (lista las
  series que empeoran con sus números; `--todo` lista también las que mejoran; `--campo=marcaba_al_acabar_serie` mira el
  número de la pantalla en vez del recuento al parar).
- `probar-seguidor.mjs --ajustes=abstenerse,recuperar`: lo mismo con los dos ajustes del seguidor (`logica/seguir-disco.js`);
  el resultado va a `seguidor-<ajustes>.json`.
- `probar-disco.mjs --reintentos`: además, si en un fotograma no sale nada, mira 0,2, 0,4 y 0,6 s después.
  `probar-disco.mjs --cada=3`: en los vídeos sin barra, un fotograma cada 3 s de todo el vídeo (va a `disco-todo-el-video.json`).
  Es larga (más de una hora en un solo proceso): se puede repartir con `--parte=a --filtro='^mmfit-'`, `--parte=b --filtro=…`,
  y cada proceso deja su `disco-todo-el-video-<parte>.json`.
- `scripts/tira.sh <vídeo> <salida.jpg> [por_segundo] [alto] [columnas]`: una tira de fotogramas con el tiempo en décimas de
  segundo, para contar repeticiones a ojo.
- `scripts/bajar-dvids.sh`: baja los vídeos de DVIDS (dominio público) y los separa en tomas continuas; después,
  `preparar.mjs --solo=dvids`. Sus anotaciones: `anotaciones/dvids.json`, `repeticiones-dvids.json` y `disco-dvids.json`.
- `scripts/frenada-datos-abiertos.py`: cuánto se frena la repetición final según las que quedaban, con los datos abiertos
  de encóder (sin vídeo y sin cifra de RIR).
- `scripts/frenada.mjs`: con los vídeos propios emparejados, cuánto se frena la última repetición (sin cifra de RIR).
- `probar-seguidor.mjs --conservar`: en una pasada parcial, mantiene las filas anteriores de los demás vídeos.
- `probar-contador.mjs` da, además del recuento de la app, cuatro variantes: sin decirle el ejercicio, a 5 fotogramas por
  segundo, solo con lo grabado durante la serie (para saber cuánto del error viene de colocarse y de soltar) y el modo
  `experimental` de `crearContador` (apagado en la app).


Los resultados quedan en `local/resultados/` (`contador.json`, `disco.json` y sus imágenes, `seguidor.json`, `rir.json`,
y un `.csv` de cada uno). Todos los scripts aceptan `--filtro=<expresión regular>` sobre el identificador del vídeo.

## Medir un cambio sin tener los vídeos

Los puntos del cuerpo que saca `pose.mjs` son números: juntos ocupan unos megas y no llevan ninguna imagen. Donde estén los vídeos:
`node validacion-camara/scripts/sacar-puntos.mjs` los deja en `puntos/<fuente>.json.gz` (solo las series con repeticiones contadas, y
nunca los vídeos propios). Van en la rama `puntos-camara`, no en `main`, para no engordar el repositorio. En otra máquina, con esa
carpeta puesta: `node validacion-camara/scripts/meter-puntos.mjs` y después `probar-contador.mjs` y `comparar.mjs`, como siempre. Los
recuentos salen idénticos a los de la máquina con vídeos. El disco y el seguidor no se pueden medir así: necesitan la imagen.

## Vídeos propios (no van al repositorio)

Se dejan en `local/originales/propios/` con un `etiquetas.csv` al lado (la plantilla está en
`plantillas/etiquetas-videos-propios.csv`: archivo, ejercicio, kg, reps, rpe, rir, vista, pareja, nota). «pareja» es el mismo
texto en las series que se comparan entre sí (mismo ejercicio y misma carga a distinto esfuerzo). `preparar.mjs --solo=propios`
los pasa a `local/videos/propios/` y los apunta en `local/manifiesto.json` con fuente «propios»; **no** salen en
`manifiesto.json` ni en `manifiesto.csv`. Lo que se anote a ojo sobre ellos va en `local/anotaciones/*.json`, con el mismo
formato que `anotaciones/`. Qué probar en el iPhone y cómo apuntarlo: [PRUEBA-EN-IPHONE.md](PRUEBA-EN-IPHONE.md).

## Cómo se preparan los vídeos

- Se guarda el original tal cual. De MM-Fit (entrenamientos enteros de 30-70 min) se corta un clip por serie con 8 s
  antes y 8 s después (o hasta la mitad del descanso con la serie vecina), para que estén los momentos de colocarse y de
  soltar el peso. Los de MM-CleanJerk y los del press landmine se usan enteros.
- Los clips se codifican en H.264 (MP4) sin tocar la velocidad, el número de fotogramas por segundo, la resolución ni la
  proporción. No se interpola nada.
- El contador se prueba como en la app: el modelo de pose de la web (MediaPipe Pose 0.5, el ligero), imagen de 256 px de
  lado mayor y un fotograma cada 100 ms.
- El detector de disco, como en la app: el fotograma reducido a 320 px de lado mayor.
- El seguidor, como `seguirBarra()`: un fotograma cada 1/30 s, 60 s como mucho, imagen de unos 360 px de ancho.

## Lo que este banco no puede hacer

- **El modelo del iPhone (Apple Vision) no se puede ejecutar fuera de un iPhone.** Todo lo que depende de los puntos del
  cuerpo está probado con el modelo de la web. Donde la app del iPhone usa esos puntos para ayudar al detector de disco,
  aquí se aproxima con los de MediaPipe y se dice.
- No hay vídeos abiertos de series completas de sentadilla, press de banca o peso muerto con barra y discos que se hayan
  podido descargar desde aquí (ver `fuentes.json`, apartado `no_usadas`). Para añadir vídeos propios o bajados a mano
  (con licencia que lo permita): dejarlos en `local/originales/commons/`, apuntarlos en `anotaciones/commons.json` y
  repetir desde `preparar.mjs`. El formato:

  ```json
  { "videos": [ { "id": "sq-001", "carpeta": "sentadilla-con-barra", "archivo_original": "sq-001.webm",
                  "url": "https://…", "autor": "…", "licencia": "CC BY 4.0", "ejercicio": "sentadilla con barra",
                  "ejercicio_app": { "nombre": "Sentadilla trasera" }, "barra": true, "atleta": "sq-a1" } ] }
  ```

  Las repeticiones, la vista y el disco de esos vídeos se anotan a mano en `anotaciones/` (mismo formato que
  `repeticiones.json`, `vista.json` y `disco.json`), con la clave `id`. Sin repeticiones anotadas, el contador no los evalúa.
- Ningún vídeo tiene una referencia espacial medida: la velocidad en m/s no se puede validar.

## Anotar más vídeos

`scripts/hoja-anotacion.sh <vídeo> <segundo> <salida.jpg>` saca un fotograma con una cuadrícula numerada para anotar a ojo
el centro y el radio del disco **antes** de ver lo que dice el detector. El formato está explicado al principio de
`anotaciones/disco.json`.
