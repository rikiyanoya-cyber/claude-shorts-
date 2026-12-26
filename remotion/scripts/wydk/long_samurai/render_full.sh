#!/bin/bash
# the whole film in 16 contiguous parts (two at a time), each checked for its frame count; finished parts are kept
cd "$(dirname "$0")"; O=/home/user/wydk/longform/samurai/out; export O
one() { i=$1; a=$((i*1144)); b=$(((i+1)*1144-1)); [ $i = 15 ] && b=18296; n=$(printf p%02d $i); [ -s $O/$n.ok ] && return; ./render_part.sh $n $a $b 2 2>&1 | grep -E "Error|\(404|Could not"; N=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $O/$n.mp4 | tr -d ,); echo $n $N $((b-a+1)); [ "$N" = "$((b-a+1))" ] && echo ok > $O/$n.ok; }
export -f one; seq 0 15 | xargs -P 2 -I{} bash -c 'one {}'; echo FULLDONE $(date +%T)
