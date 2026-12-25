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
  (@capgo/capacitor-health: lee pasos, sueño, peso, pulso y entrenamientos) y audio nativo (el aullido con sonido al abrir).
- Plugin propio `FbeSalud` (`ios/App/App/FbeSaludPlugin.swift`, registrado en `ViewController.swift`, que es la pantalla de
  Capacitor con nuestros plugins; la crea `SceneDelegate.swift`): una sola hoja de permisos de Salud (leer pasos, sueño,
  pulso en reposo y HRV, y apuntar entrenos), saber si se pueden apuntar entrenos y apuntar el entreno al terminar la sesión
  (HKWorkoutBuilder, con el tipo de `tipoSalud`: fuerza, flexibilidad, carrera, bici, remo, elíptica, natación, caminar o
  cardio). Desde la web: `Capacitor.Plugins.FbeSalud` (no hace falta @capacitor/core: la carcasa pone los plugins en
  `window.Capacitor.Plugins` antes de cargar la página).
- `ios/App/App/App.entitlements`: el permiso de Salud (HealthKit) y el de avisos remotos (`aps-environment`: `development`
  aquí; al subirla a TestFlight o al App Store, Xcode lo cambia a producción).
- `ios/App/App/AppDelegate.swift`: pasa al plugin de avisos el token que da Apple (o el fallo).
- `ios/App/App/PrivacyInfo.xcprivacy`: el manifiesto de privacidad de la app (sin rastreo; nombre, correo, identificador,
  salud, actividad física, fotos y vídeos, audio, mensajes y errores, todo ligado a la cuenta y solo para que funcione la
  app). Tiene que coincidir con lo que se declare en App Store Connect.
- Icono: el mismo que el de la pantalla de inicio de la web (`scripts/iconos.mjs`, `icono({ tema: 'equipo' })`) a 1024 px.
  Pantalla de arranque: la noche de la portada (#1E1548), sin nada encima.
- `ios/App/App/Info.plist`: los textos de los permisos (Salud, micrófono, cámara, fotos), aprobados por Pelayo el 29/11/2026.

## Cómo se prueba

- Cada subida a la rama `app-ios` compila la app para el simulador en un Mac de GitHub (`.github/workflows/ios.yml`), sin
  firmar y sin cuenta de Apple: dice si el proyecto y sus plugins compilan. No toca las pruebas ni la publicación de la web.
- A mano: `npm run build` en la raíz, y aquí `npm ci && npx cap sync ios`.

## Lo que hace la web dentro de la app

- `ui/nativo.js`: sabe que va dentro (`esApp()`), llega a los plugins (`pluginNativo()`), se porta como instalada y guarda
  el permiso de avisos del iPhone (`permisoAvisos()`, `avisaAlMovil()`).
- Vibración nativa (`ui/hapticos-nativo.js`) y el aullido con sonido nativo (`ui/aullido-voz.js`).
- Salud sin atajos (`ui/salud-nativa.js` y la hoja `ui/atleta/SaludApp.jsx`): «Conectar con Salud» pide el permiso, crea la
  clave (la del atajo, si había, deja de valer) y manda los últimos 14 días; después, al entrar y al volver a la app (como
  mucho cada 2 horas, `App.jsx`), los últimos 7, a la misma función `integraciones/salud` que el atajo y en su formato
  (`logica/salud-nativa.js`), con el HTTP nativo (`CapacitorHttp`: la función no responde a páginas web). La clave se
  guarda en el móvil ligada al atleta: si entra otra cuenta en el mismo iPhone, no se usa. «Apuntar en Salud» al terminar
  la sesión va directo (sin atajo) y recuerda las sesiones ya apuntadas.
- Avisos (`datos/avisos-app.js`): el final del descanso es un aviso del propio iPhone (mismo texto que el del servidor,
  respeta el tipo «Descanso» de Notificaciones; llega con la pantalla bloqueada y sin conexión). Activar las
  notificaciones en la hoja de Notificaciones pide el permiso del iPhone (`datos/push.js`, en la app) y apunta el iPhone
  en APNs: su token va a la base (`registrar_iphone_push`, migración 112) y se pone al día al abrir la app. La función
  `enviar-notificaciones` manda a Apple los avisos de esos iPhone (`apns.js`, con la clave .p8: pasos en el README,
  «Notificaciones al móvil»). Tocar un aviso abre su pantalla.
- «Borrar mi cuenta» (Perfil → Cuenta, también en la web): la solicitud le llega al coach, que la cierra desde su Cuenta
  (migración 112; `datos/api-borrado.js`).
- Todo lo de la app va en trozos que la web nunca pide; en el arranque solo están las comprobaciones (`test/nativo.test.mjs`
  y el presupuesto de `test/compila.test.mjs`).

## Subir a TestFlight (cuando esté la cuenta de Apple)

`.github/workflows/ios-testflight.yml` compila la app firmada y la sube a App Store Connect, sin Mac propio: firma
automática con una clave de API (Xcode crea en la nube el certificado y el perfil). Se lanza al subir la rama
`app-ios-testflight` (`git push origin app-ios:app-ios-testflight`) o, cuando el archivo esté en main, a mano desde Actions.
1. Pelayo, en App Store Connect: crea la app («FBE Equipo», identificador `com.fuerzabasadaenevidencia.equipo`) y, en
   Usuarios y acceso → Integraciones → App Store Connect API, una clave con acceso **Admin**. Descarga el `.p8` (solo una
   vez) y apunta su Key ID y el Issuer ID.
2. En GitHub (Settings → Secrets and variables → Actions): `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID` y `ASC_KEY` (todo
   el contenido del `.p8`). Sin ellos, el primer paso dice cuáles faltan y para.
3. Cada subida lleva como número de compilación el de la ejecución; la versión de la tienda es la de `package.json` de esta
   carpeta (1.0.0). Apple la procesa unos minutos y sale en TestFlight.

## Pendiente

- Con la cuenta de Apple de Pelayo: firma, capacidades (Salud y avisos) en el identificador, TestFlight y clave de avisos.
- La migración 112 en la base, la función `enviar-notificaciones` nueva y los tres secretos de Apple (APNS_*): los pone
  Pelayo cuando tenga la cuenta.
- Qué parte de `dist` va dentro de la app: hoy se copia entera, con `modelos/` (17,6 MB) e `imagenes/` (20 MB), que en la
  web se piden cuando hacen falta.
- Actualizaciones de la parte web sin pasar por Apple (cláusula 3.3.1(B) de su acuerdo).

# La app de Android (rama `app-android`, fase 1, 12/12/2026)

La misma carcasa, en `android/` (generada con `npx cap add android`; se sincroniza con `npx cap sync android`). Mismo
identificador (`com.fuerzabasadaenevidencia.equipo`, que en Google Play tampoco se puede cambiar después), Android 16
(API 36, lo que pide Google Play desde agosto de 2026) y como mínimo Android 8 (API 26, lo que pedirá Health Connect).

- Plugins en Android (`capacitor.config.json` → `android.includePlugins`): vibración, avisos del propio móvil (el final del
  descanso), compartir, archivos, barra de estado, arranque y audio nativo. Los avisos del servidor
  (`@capacitor/push-notifications`) solo entran si está Firebase: la compilación de GitHub copia `android/app/google-services.json`
  del secreto `GOOGLE_SERVICES_JSON` y añade el plugin (sin él, apuntarse cerraría la app; el archivo no va al repositorio).
  Salud (Health Connect), desde la fase 3.
- (25/12/2026) **Se pone al día sola, como la del iPhone** (`@capgo/capacitor-updater`): al abrirla baja lo publicado en la
  web y lo usa la vez siguiente. Google lo permite para lo que corre en el navegador de la app (Play Console, «Device and
  Network Abuse»); lo nativo (plugins, permisos) sigue pasando por la tienda. Quien tenga una versión anterior a esta la
  tiene que actualizar una vez desde Google Play. La web publicada tiene que llevar este cambio ANTES de que la app salga
  en la tienda: si no, el actualizador la da por mala a los 20 segundos y vuelve a la que venía con la app.
- **Nada a terceros:** el plugin manda de serie, en cada arranque, un número al azar del móvil y las versiones a
  `plugin.capgo.app`. Con `statsUrl`, `updateUrl` y `channelUrl` vacíos no manda nada. Las apps de iPhone hasta la 1.0.12
  (y la 1.0.13 de TestFlight) se compilaron sin esto.
- La web sabe en cuál va (`plataformaApp()`, `esAppAndroid()` en `web/src/ui/nativo.js`): en Android `pluginNativo()` no
  da los plugins del iPhone (FbeApp, FbeWidgets), así que
  todo lo que depende de ellos no sale (como en una compilación vieja del iPhone). La hoja de Salud es la de la web y los
  pasos para volver a dar permiso a los avisos son los de Android. Dentro de la app no se apunta el service worker.
- Icono y arranque: `python3 nativa/iconos-android.py` (del icono de la web pensado para Android, `icono-maskable-512.png`).
- Permisos: cámara y micrófono (vídeos de técnica, notas de voz, dictar); los de avisos y vibración, de sus plugins.
- `.github/workflows/android.yml`: compila la app de prueba (APK sin firmar para la tienda; se descarga del resumen de la
  ejecución) y la abre en un emulador de Android 15 con `scripts/android-probar.mjs` (demo de atleta y de coach, botón
  atrás, en horizontal), con capturas e `informe.json`.

- Avisos del servidor (fase 2, hecho en la rama): la app apunta su token de Google en la base («fcm:», migración 131,
  `registrar_android_push`) y crea un canal de avisos por grupo (los de la hoja de Notificaciones); la función
  `enviar-notificaciones` los manda por FCM v1 (`fcm.js`) con el secreto `FCM_CUENTA` (el JSON de la cuenta de servicio de
  Firebase). Pruebas: `test/fcm.test.mjs` y el camino de Android en `test/nativo.test.mjs`.

- Botones en los avisos (17/12/2026, v0.333.1), como en el iPhone: «Responder», «Hecho», «Me lo he comido» y «Empezar».
  Esos avisos llegan solo con «data» (`fcm.js`, `CATEGORIAS_ANDROID`) y los pinta `FbeAvisosService.kt`, que sustituye al
  servicio del plugin de avisos (quitado en el manifiesto) y le pasa lo demás y el token. Cada botón abre la app con
  `fbe_accion` (y lo escrito en `fbe_texto`, que pone `MainActivity`); el plugin lo pasa a la web como un toque. En Android
  «Hecho» abre la app y lo apunta ella (en el iPhone, sin abrirla). Icono pequeño propio: `ic_stat_fbe` (el lobo blanco).
  Al cambiar `fcm.js`, volver a desplegar `enviar-notificaciones` cuando los probadores tengan la compilación nueva.
  Pruebas: `test/android-botones.test.mjs`.

## Pendiente (fase 2 y tienda)
- Pelayo: cuenta de Google Play Console; proyecto de Firebase con la app Android `com.fuerzabasadaenevidencia.equipo`:
  su `google-services.json` en el secreto de GitHub `GOOGLE_SERVICES_JSON` y la clave de su cuenta de servicio (JSON) en
  el secreto de Supabase `FCM_CUENTA`; después, la migración 131 y volver a desplegar `enviar-notificaciones`.
- Health Connect con `@capgo/capacitor-health`: pasos, sueño, pulso en reposo y HRV (y apuntar entrenos, si el plugin lo
  permite), quitando del manifiesto los permisos de salud que no se usen (Google pide justificar cada uno).
- Firma para la tienda (clave de subida en los secretos de GitHub) y compilación AAB; ficha de la tienda, privacidad,
  declaración de apps de salud, cuenta de demostración y prueba cerrada (12 personas, 14 días, si la cuenta es personal).
