#!/usr/bin/env bash
# (Widgets) Pinta las hojas de capturas de los widgets (Capturas.swift) en el simulador de iPhone. Solo en un Mac con
# Xcode: bash nativa/capturas/hacer.sh [carpeta]. Lo usa .github/workflows/ios-capturas.yml.
set -euo pipefail
cd "$(dirname "$0")/.."
out="$(cd "$(dirname "${1:-/tmp/capturas}")" 2>/dev/null && pwd)/$(basename "${1:-/tmp/capturas}")"
mkdir -p "$out"
bin="$(mktemp -d)/capturas"
SDK="$(xcrun --sdk iphonesimulator --show-sdk-path)"
W=ios/App/FBEWidgets
C=ios/App/Compartido
xcrun -sdk iphonesimulator swiftc -swift-version 5 -parse-as-library -target arm64-apple-ios17.0-simulator -sdk "$SDK" \
  "$W/Estilo.swift" "$W/HoyWidget.swift" "$W/AtletaWidgets.swift" "$W/CoachWidgets.swift" "$W/DescansoVivo.swift" "$W/Proveedor.swift" "$W/Logo.swift" "$W/TravesiaWidget.swift" \
  "$C/WidgetsDatos.swift" "$C/Descanso.swift" "$C/Alarma.swift" capturas/Capturas.swift -o "$bin"
udid="$(xcrun simctl list devices available -j | python3 -c '
import json, sys
d = json.load(sys.stdin)["devices"]
ios = sorted([k for k in d if "iOS" in k], key=lambda k: [int(x) for x in k.rsplit("iOS-", 1)[1].split("-")])
for k in reversed(ios):
    for x in d[k]:
        if x["name"].startswith("iPhone") and "Pro" in x["name"] and "Max" not in x["name"]:
            print(x["udid"]); sys.exit()
for k in reversed(ios):
    for x in d[k]:
        if x["name"].startswith("iPhone"):
            print(x["udid"]); sys.exit()
')"
echo "Simulador: $udid"
xcrun simctl boot "$udid" 2>/dev/null || true
xcrun simctl bootstatus "$udid" -b >/dev/null
# (1.0.7) la foto de muestra del plato de «Menú de hoy»: la de la casa de «Arroz con pollo y verduras»
foto="$(ls "$(pwd)"/../web/imagenes/casa/casa-f137-240.*.webp 2>/dev/null | head -n 1 || true)"
xcrun simctl spawn "$udid" "$bin" "$out" "$foto"
ls -la "$out"
