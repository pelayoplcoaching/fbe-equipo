#!/bin/bash
# Tira de fotogramas para contar repeticiones a ojo (sin usar el contador): N fotogramas por segundo, en una rejilla,
# cada uno con su segundo escrito encima. No cambia el vídeo: solo saca una imagen para mirarla.
#   tira.sh <vídeo> <salida.jpg> [por_segundo=3] [alto_celda=150] [columnas=12]
set -euo pipefail
v="$1"; out="$2"; fps="${3:-3}"; alto="${4:-150}"; col="${5:-12}"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$v")
n=$(python3 -I -c "import math,sys; print(max(1, math.ceil(float(sys.argv[1])*float(sys.argv[2]))))" "$dur" "$fps")
fil=$(( (n + col - 1) / col ))
ffmpeg -nostdin -v error -y -i "$v" -vf "fps=${fps},scale=-2:${alto},drawtext=text='%{eif\:t*10\:d}':x=3:y=3:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=${col}x${fil}:padding=2:color=gray" -frames:v 1 -q:v 4 "$out" </dev/null
