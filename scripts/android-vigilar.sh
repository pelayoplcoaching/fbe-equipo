#!/usr/bin/env bash
# (Android, rama app-android) Para averiguar por qué se cierra el emulador de GitHub: deja el emulador quieto (modo
# «quieto»), o abre la app solo con adb (modo «app»), y durante dos minutos y medio apunta cada 10 segundos si sigue vivo,
# su carga y, en el modo «app», si la app sigue abierta; al final, lo que dijo Android.
#   bash scripts/android-vigilar.sh quieto|app <apk> <carpeta>
modo="$1"; apk="$2"; salida="${3:-capturas-android}"
mkdir -p "$salida"
PKG=com.fuerzabasadaenevidencia.equipo
t0=$(date +%s)
if [ "$modo" = app ]; then
  adb install -r "$apk" && echo "instalada ($(( $(date +%s) - t0 )) s)"
  # lo que dice Android, guardado fuera del emulador mientras pasa (si el emulador se cierra, queda hasta el final)
  adb logcat -c || true
  adb logcat -v time > "$salida/logcat.txt" 2>&1 &
  adb shell am start -W -n "$PKG/.MainActivity"
fi
for i in $(seq 1 15); do
  sleep 10
  s=$(( $(date +%s) - t0 ))
  if ! carga=$(timeout 15 adb shell cat /proc/loadavg 2>&1); then echo "[$s s] EL EMULADOR NO RESPONDE: $carga"; break; fi
  app=""; [ "$modo" = app ] && app=" app: $(timeout 10 adb shell pidof $PKG || echo cerrada)"
  echo "[$s s] vivo, carga $carga$app"
  [ "$i" = 3 ] || [ "$i" = 9 ] && timeout 20 adb exec-out screencap -p > "$salida/vigilar-$i.png" 2>/dev/null || true
done
if [ -s "$salida/logcat.txt" ]; then
  echo "--- lo último que dijo Android ($(wc -l < "$salida/logcat.txt") líneas)"
  grep -vE "^-+ beginning|ActivityManager: (freezing|sync unfroze)" "$salida/logcat.txt" | tail -n 120 | cut -c1-240
else
  timeout 20 adb logcat -d -t 2000 2>/dev/null | grep -E "AndroidRuntime|FATAL|chromium|Capacitor|lowmemorykiller|Process .* died|ANR" | tail -n 60 || true
fi
pgrep -fa qemu-system >/dev/null && echo "el proceso del emulador sigue" || echo "EL PROCESO DEL EMULADOR YA NO ESTÁ"
