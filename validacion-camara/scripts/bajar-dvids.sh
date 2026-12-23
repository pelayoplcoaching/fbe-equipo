#!/bin/bash
# Vídeos de DVIDS (medios del ejército de EE. UU., dominio público): competiciones de powerlifting grabadas en gimnasios
# reales, con barra y discos. Son montajes: cada vídeo se separa en sus tomas continuas (de corte a corte), y solo se
# guardan las de 8 s o más. Dentro de cada toma no se quita nada ni se cambia el ritmo ni el tamaño.
#   bash validacion-camara/scripts/bajar-dvids.sh
# Hace falta que la red deje salir a www.dvidshub.net y a d34w7g4gy10iej.cloudfront.net. Va despacio a propósito.
# La búsqueda de la web de DVIDS tiene una comprobación antibots: no se usa; la lista de vídeos es fija (abajo).
set -euo pipefail
cd "$(dirname "$0")/.."
D=local/originales/dvids; T=$D/tomas; mkdir -p "$T"
AGENTE="validacion-interna/1.0"
# id de la ficha (https://www.dvidshub.net/video/<id>) · estos cuatro se separan en tomas. Otros nueve se bajaron, se miraron y no se usan:
# planos cortos, a oscuras o sin levantamientos seguidos; y el 605110 (Warrior Games 2018) figura como «Courtesy Video»,
# sin autor militar identificado: aunque la ficha dice dominio público, puede tener derechos de terceros y se deja fuera.
USADOS="963217 1032557 961680 943123 892958"
# demostraciones de un ejercicio con barra, de una sola toma y cámara fija (Marine Corps TECOM): se usan enteras, tal cual
ENTEROS="548423 548426 548428 548431 548433 548435 548436 548437 639911 639914 639920 639922 639925 639927 639930 639931 548459 639938 548726 548720 639941 636921 636923 636924 679650 636929 636941 636933 636919 548441 549336 548733 636920 636927 679638 548443 549334 549332 549289 549290 548725 548450 548454 549282 549287 679693 679697"
bajar() { id=$1; [ -s "$D/$id.mp4" ] && return 0
  url=$(curl -sL -m 60 -A "$AGENTE" "https://www.dvidshub.net/video/$id" | grep -oE "https://d34w7g4gy10iej.cloudfront.net/[^\"' ]+\.mp4" | head -1)
  [ -n "$url" ] || { echo "· $id: no encuentro el archivo en la ficha"; return 1; }
  curl -s -m 900 -A "$AGENTE" -o "$D/$id.mp4" "$url"; sleep 3; }
for id in $ENTEROS; do bajar $id || continue; [ -e "$T/dv-$id-0000.mp4" ] || ln "$D/$id.mp4" "$T/dv-$id-0000.mp4" 2>/dev/null || cp "$D/$id.mp4" "$T/dv-$id-0000.mp4"; done
for id in $USADOS; do
  bajar $id || continue
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$D/$id.mp4")
  # cortes de montaje: cambio brusco de imagen (umbral 0,30 sobre el vídeo reducido a 320 px de ancho)
  cortes=$(ffmpeg -nostdin -v info -i "$D/$id.mp4" -vf "scale=320:-2,select='gt(scene,0.30)',showinfo" -an -f null - 2>&1 | grep -oE "pts_time:[0-9.]+" | cut -d: -f2 | tr '\n' ' ')
  python3 -I - "$id" "$dur" $cortes <<'PY' | while read -r a b nombre; do
import sys
vid, dur = sys.argv[1], float(sys.argv[2]); c = [0.0] + [float(x) for x in sys.argv[3:]] + [dur]
for a, b in zip(c, c[1:]):
    if b - a >= 8: print(f"{a + 0.12:.3f} {b - 0.12:.3f} dv-{vid}-{int(a):04d}")   # 0,12 s de margen para no coger fotogramas de la toma vecina
PY
    [ -s "$T/$nombre.mp4" ] || ffmpeg -nostdin -v error -y -ss "$a" -to "$b" -i "$D/$id.mp4" -map 0:v:0 -an -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p "$T/$nombre.mp4"
  done
  echo "· $id: $(ls "$T" | grep -c "dv-$id-") tomas"
done
