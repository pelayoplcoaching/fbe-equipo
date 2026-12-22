# Las imágenes de la ficha del App Store (10/12/2026)

Con la app en modo demostración (atletas inventados; nunca datos reales). Antes: `npm run build`.

| Qué | Tamaño | Guiones |
|---|---|---|
| Capturas de iPhone, pestaña «iPhone con Dynamic Island (pantalla mediana)», la obligatoria | 1206 × 2622 | `capturas-iphone.mjs <app> <salida>` y luego `marcos-iphone.mjs <app> <salida>` (les pone la frase) |
| Capturas de iPad de 13" (obligatorias mientras la app sea de iPhone y iPad) | 2064 × 2752 | `capturas-ipad.mjs <app> <salida>` y `marcos-ipad.mjs <app> <salida>` |
| Cabecera de la página (opcional, iOS 27) | 3840 × 1646, área segura 1646 × 661 en (1097, 493), PNG sin transparencia | `creativos.mjs <app> <carpeta de capturas de iPhone> <salida> [guias]` |
| Resultados de búsqueda (opcional) | 3840 × 2560, área segura 2168 × 1030 en (836, 765) | el mismo |

- Los tamaños cambian: comprobarlos antes en https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
  y https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications. (El 10/12 hice primero las de
  1320 × 2868, la pantalla grande, que ya no es la obligatoria, y Apple las rechazó.)
- Los PNG de la captura se pasan a JPG sin transparencia (Pillow) antes de subirlos; los creativos, a PNG en RGB.
- En la de mensajes se quitan la nota de la demo, la etiqueta de fecha flotante y el mensaje con la foto de ejemplo.
- Frases aprobadas por Pelayo: «Tu sesión de hoy, lista», «Sabes qué toca y por qué», «El menú de la semana, con su lista de la compra»,
  «Más de 500 recetas ajustadas a tu plan», «Tu progreso, sin rellenar nada», «Tu coach, a un mensaje»; en los creativos, «Tu entreno, tu
  nutrición y tu coach». Sin precios, direcciones web ni distintivos de Apple (norma 2.3.14).

### La 1.0.7 (19/12/2026): pantalla bloqueada y widgets
- `FBE_FECHA=2026-12-17T18:30:00+01:00 node capturas-iphone.mjs <app> <salida>`: la demo en un día de entreno (si no, depende de la hora a la que se saquen).
- Dos capturas montadas: la pantalla bloqueada con la sesión en vivo y sus cinco RPE, y la pantalla de inicio con los widgets.
  `python3 recortar-widgets.py <hojas del simulador> <tarjetas>` (hojas de la rama `capturas-widgets`) y
  `FBE_FONDO=<la ilustración compartir-lobo-luna de dist> node pantallas-bloqueo-widgets.mjs <app> <tarjetas> <salida>`.
- Frases: las seis de siempre más «Marca tu RPE desde la pantalla bloqueada» y «La foto de tu plato, en tus widgets»
  (lista en «claude/app-store-1-0-7.md» del proyecto); `marcos-iphone.mjs <app> <salida> <lista.json>`.

### La 1.0.8 (19/12/2026): el análisis automático
- `FBE_FECHA=2026-12-17T18:30:00+01:00 node captura-analisis.mjs <app> <salida>`: el vídeo de técnica de Ana con «Tu análisis» y la palanca
  abierta (con unos puntos de prueba encima del monigote del vídeo de ejemplo: la demo no lleva el modelo).
- Las nueve, con `marcos-iphone.mjs <app> <salida> <lista.json>` (lista en «claude/app-store-1-0-8.md» del proyecto).

## El vídeo de la ficha y la demo en bucle (22/12/2026)
- `FBE_FECHA=2026-12-17T18:30:00+01:00 node nativa/tienda/video-ficha.mjs <app> <salida>`: `ficha.mp4`, 886 × 1920, 30 fps, unos 29 s (Apple
  pide de 15 a 30), H.264 y una pista de sonido en silencio. Siete escenas de la demo con las frases ya aprobadas de las capturas.
- `SIN_FRASE=1 …` (el mismo): `bucle.mp4`, sin frases ni sonido, para la web, y su primera imagen (`bucle.jpg`).
- El guion lleva el reloj de la página fotograma a fotograma: por eso sale fluido en cualquier ordenador. La hora, la batería y el dedo son
  dibujos encima; en el recetario se quitan las cuentas de la demo (lleva diez recetas; la app, más de 500).
- Requisitos: https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications

## Google Play (16/12/2026)

| Qué | Tamaño | Guiones |
|---|---|---|
| Capturas de móvil (de 2 a 8) | 1080 × 1920 | `capturas-android.mjs <app> <salida>` (un Android de 412 × 915) y luego `marcos-android.mjs <app> <salida>` |
| Gráfico de funciones | 1024 × 500, sin transparencia | `marcos-android.mjs` (el mismo) |
| Icono | 512 × 512 | `marcos-android.mjs` (copia `web/iconos/icono-maskable-512.png`: Google le pone las esquinas) |

- Las capturas del iPhone no valen en Google Play: no acepta capturas más del doble de altas que de anchas.
- Mismas frases que en el App Store; en el gráfico, «Tu entreno, tu nutrición y tu coach». Sin precios, direcciones web ni distintivos de tiendas.
