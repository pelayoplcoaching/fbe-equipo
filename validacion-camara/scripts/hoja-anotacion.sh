#!/bin/sh
# Un fotograma con una cuadrícula numerada (décimas del ancho y del alto), para anotar a ojo dónde está el disco SIN ver lo
# que dice el detector. Uso: hoja-anotacion.sh <vídeo> <segundo> <salida.jpg> [ancho=900] [recorte x0:y0:x1:y1 en 0-1]
v="$1"; t="$2"; out="$3"; ancho="${4:-900}"; rec="$5"
f="scale=${ancho}:-2"
if [ -n "$rec" ]; then
  x0=$(echo "$rec" | cut -d: -f1); y0=$(echo "$rec" | cut -d: -f2); x1=$(echo "$rec" | cut -d: -f3); y1=$(echo "$rec" | cut -d: -f4)
  f="crop=iw*($x1-$x0):ih*($y1-$y0):iw*$x0:ih*$y0,scale=${ancho}:-2"
else x0=0; y0=0; x1=1; y1=1; fi
g="drawgrid=w=iw/10:h=ih/10:t=1:c=yellow@0.55"
for i in 1 2 3 4 5 6 7 8 9; do
  lx=$(awk "BEGIN{printf \"%.3f\", $x0+($x1-$x0)*$i/10}"); ly=$(awk "BEGIN{printf \"%.3f\", $y0+($y1-$y0)*$i/10}")
  g="$g,drawtext=text='$lx':x=w*$i/10+2:y=2:fontsize=13:fontcolor=yellow:box=1:boxcolor=black@0.6,drawtext=text='$ly':x=2:y=h*$i/10+2:fontsize=13:fontcolor=yellow:box=1:boxcolor=black@0.6"
done
ffmpeg -nostdin -v error -y -ss "$t" -i "$v" -frames:v 1 -vf "$f,$g" -q:v 3 "$out"
