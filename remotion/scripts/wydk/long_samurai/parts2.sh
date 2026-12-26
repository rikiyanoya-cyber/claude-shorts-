#!/bin/bash
# the remaining parts, once every Blender frame is there; each part is checked for its frame count
cd "$(dirname "$0")"; O=/home/user/wydk/longform/samurai
one() { rm -f $O/out/$1.ok; ./render_part.sh $1 $2 $3 ${4:-3} 2>&1 | grep -E "Error|\(404|Could not"; N=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $O/out/$1.mp4 | tr -d ,); echo $1 $N $(($3-$2+1)); [ "$N" = "$(($3-$2+1))" ] && echo ok > $O/out/$1.ok; }
one p07 7938 10382 2
until grep -q RYODONE $O/later2.log; do sleep 5; done
for p in "p00 0 1889" "p01 1890 2087" "p03 2355 2469" "p05 4901 7786" "p06 7787 7937" "p08 10383 10514" "p10 11839 11918" "p12 12900 13018" "p14 16125 16173"; do one $p; done; echo PARTS2DONE
