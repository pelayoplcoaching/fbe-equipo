# FBE Equipo como app de iPhone (preparación del App Store)

La misma web de `dist/` dentro de una carcasa nativa hecha con Capacitor 8. Esta carpeta lleva sus propias dependencias
(no toca las de la web ni su arranque). El plan entero, lo que hace cada uno y las decisiones, en el documento del proyecto
«claude/app-store-preparacion.md».

## Qué hay

- `capacitor.config.json`: identificador `com.fuerzabasadaenevidencia.equipo` (aprobado por Pelayo el 29/11/2026: no se
  puede cambiar una vez creada la app en App Store Connect), nombre «FBE Equipo» y la web de `../dist`.
- `ios/`: el proyecto de Xcode, generado con `npx cap add ios --packagemanager SPM` (Swift Package Manager, sin CocoaPods:
  se genera y se sincroniza en Linux; compilar necesita un Mac, que pone GitHub).
- Plugins: app, vibración (haptics), avisos locales y remotos, barra de estado, pantalla de arranque, Salud
  (@capgo/capacitor-health: lee pasos, sueño, peso, pulso y entrenamientos; escribe peso; los entrenamientos se apuntarán
  con un plugin propio) y audio nativo (el aullido con sonido al abrir).
- Icono: el mismo que el de la pantalla de inicio de la web (`scripts/iconos.mjs`, `icono({ tema: 'equipo' })`) a 1024 px.
  Pantalla de arranque: la noche de la portada (#1E1548), sin nada encima.
- `ios/App/App/Info.plist`: los textos de los permisos (Salud, micrófono, cámara, fotos), aprobados por Pelayo el 29/11/2026.

## Cómo se prueba

- Cada subida a la rama `app-ios` compila la app para el simulador en un Mac de GitHub (`.github/workflows/ios.yml`), sin
  firmar y sin cuenta de Apple: dice si el proyecto y sus plugins compilan. No toca las pruebas ni la publicación de la web.
- A mano: `npm run build` en la raíz, y aquí `npm ci && npx cap sync ios`.

## Pendiente

- Con la cuenta de Apple de Pelayo: firma, capacidades (Salud y avisos) en el identificador, TestFlight y clave de avisos.
- En la web (`ui/nativo.js`): saber que va dentro de la app y usar lo nativo (vibración, aviso del descanso, el aullido con
  sonido, Salud hacia la función `integraciones`).
- Qué parte de `dist` va dentro de la app: hoy se copia entera, con `modelos/` (17,6 MB) e `imagenes/` (20 MB), que en la
  web se piden cuando hacen falta.
- Actualizaciones de la parte web sin pasar por Apple (cláusula 3.3.1(B) de su acuerdo).
