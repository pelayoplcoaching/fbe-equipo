#!/usr/bin/env bash
# (21/12/2026) Capturas de la app de verdad en el simulador de iPhone, con la demo y siguiendo guion.json (cada paso: el JavaScript
# que toca algo, lo que tiene que aparecer y cuánto esperar). Solo en un Mac con Xcode y con la app ya compilada en Debug:
#   bash nativa/pantallas/hacer.sh <App.app> [carpeta de salida]. Lo usa .github/workflows/ios-pantallas.yml.
#   Con GUION=guion-sesion.json, otro guion de esta carpeta (el corto de la sesión).
set -euo pipefail
guion_de="${GUION:-guion.json}"; app="$1"; out="${2:-/tmp/pantallas}"; aqui="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$out"
id="com.fuerzabasadaenevidencia.equipo"
elige() { xcrun simctl list devices available -j | python3 -c '
import json, re, sys
d = json.load(sys.stdin)["devices"]
# (23/12/2026: hay sistemas con apellido, «iOS-27-2-iPhone19-4»: de cada uno, solo los numeros del principio)
num = lambda k: [int(x) for x in re.match(r"[0-9-]*", k.rsplit("iOS-", 1)[1]).group(0).strip("-").split("-") if x]
ios = sorted([k for k in d if "SimRuntime.iOS-" in k], key=num)
for quiero in (lambda n: n.startswith("iPhone") and "Pro" in n and "Max" not in n, lambda n: n.startswith("iPhone")):
    for k in reversed(ios):
        for x in d[k]:
            if quiero(x["name"]):
                print(x["udid"], x["name"].replace(" ", "_") + "_" + k.rsplit("iOS-", 1)[1]); sys.exit()
'; }
read -r udid nombre <<<"$(elige)" || true
if [ -z "${udid:-}" ]; then
  # (un Mac sin ningun iPhone creado: el Pro mas nuevo, con el sistema mas nuevo que lo admita)
  tipo="$(xcrun simctl list devicetypes | grep -E "^iPhone [0-9]+ Pro \\(" | tail -n 1 | sed -E "s/.*\\((com[^)]*)\\).*/\\1/")"
  xcrun simctl create "iPhone Pro de prueba" "$tipo" >/dev/null
  read -r udid nombre <<<"$(elige)"
fi
echo "Simulador: $nombre ($udid)"
xcrun simctl boot "$udid" 2>/dev/null || true
xcrun simctl bootstatus "$udid" -b >/dev/null
xcrun simctl status_bar "$udid" override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
xcrun simctl ui "$udid" appearance light
# (el teclado, sin su lección de la primera vez; en español)
xcrun simctl spawn "$udid" defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true || true
xcrun simctl spawn "$udid" defaults write -g AppleLanguages -array es-ES || true
xcrun simctl spawn "$udid" defaults write -g AppleLocale -string es_ES || true
xcrun simctl install "$udid" "$app"
# (22/12/2026) recien encendido, a veces iOS no abre la app a la primera («FBSOpenApplicationServiceErrorDomain»)
abierta=
for intento in 1 2 3 4; do
  if SIMCTL_CHILD_FBE_GUION="$(cat "$aqui/$guion_de")" xcrun simctl launch --stdout="$out/consola.txt" --stderr="$out/consola-2.txt" "$udid" "$id"; then abierta=1; break; fi
  echo "no se abre (intento $intento)"; sleep 15
done
[ -n "$abierta" ] || exit 1
datos="$(xcrun simctl get_app_container "$udid" "$id" data)/Documents"
n="$(python3 -c 'import json,sys; print(len(json.load(open(sys.argv[1]))))' "$aqui/$guion_de")"
tema=light
for ((i = 0; i < n; i++)); do
  read -r nom quiere <<<"$(python3 -c 'import json,sys; p=json.load(open(sys.argv[1]))[int(sys.argv[2])]; print(p["nombre"], p.get("tema") or "")' "$aqui/$guion_de" "$i")"
  for _ in $(seq 1 280); do [ -f "$datos/listo-$i" ] && break; sleep 0.25; done
  if [ ! -f "$datos/listo-$i" ]; then echo "PARO en $nom"; xcrun simctl io "$udid" screenshot "$out/paro-$nom.png" || true; break; fi
  if [ -n "${quiere:-}" ] && [ "$quiere" != "$tema" ]; then xcrun simctl ui "$udid" appearance "$quiere"; tema="$quiere"; sleep 2; fi
  xcrun simctl io "$udid" screenshot "$out/$nom.png" >/dev/null 2>&1
  echo "$nom $(tr '\n' ' ' < "$datos/listo-$i")" | tee -a "$out/pasos.txt"
  touch "$datos/hecho-$i"
done
# más pequeñas (la mitad), para mirarlas sin que pesen
for f in "$out"/*.png; do sips -Z 1300 "$f" >/dev/null 2>&1 || true; done
echo "$nombre" > "$out/simulador.txt"
xcrun simctl spawn "$udid" log show --last 5m --predicate 'process == "App"' --style compact 2>/dev/null | grep -iE "error|exception|fault" | grep -v "makeImagePlus" | tail -n 60 > "$out/registro.txt" || true
ls -la "$out"
