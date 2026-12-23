# Capturas de la app de verdad en el simulador

- `guion.json`: los pasos (qué se toca, a qué se espera y cuánto). `tema` cambia el claro y el oscuro del iPhone.
- `guion-sesion.json` (23/12/2026): el corto de la sesión, con el cristal encendido (la cuenta del descanso y el pie del enfoque). Se pide a mano: `gh workflow run ios-pantallas.yml --ref <rama> -f guion=guion-sesion.json`.
- `hacer.sh`: enciende el simulador, instala la app y va haciendo una captura por paso. La app lee el guion con la variable `FBE_GUION` (`GuionPantallas`, en `ViewController.swift`), solo en Debug y en el simulador: no va en la app que se sube a Apple.
- Se lanza solo al subir cambios de esta carpeta a una rama `app-ios*` (`.github/workflows/ios-pantallas.yml`). Las capturas quedan en la rama `capturas-pantallas`, en una carpeta con el nombre de la rama, junto con `pasos.txt` (en cada paso: el color de la hora que pide la app, el que sale, el alto de la web y el fondo de la ventana).
- Los pasos 50 a 62 repasan el color de la hora después de escribir en el buscador y en el chat.
- Si el trabajo acaba con «The job was not acquired by Runner», GitHub no tenía ningún Mac libre: se vuelve a lanzar.
