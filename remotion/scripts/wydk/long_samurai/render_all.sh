#!/bin/bash
# one scene after another (Cycles already uses every core); finished frames are kept, so it can be stopped and restarted
cd "$(dirname "$0")"; P=/home/user/wydk/bpyenv/bin/python
for s in door desk title flash bill ryo debt coins swords brush lords line eldest walk rice dim sale; do $P scenes.py $s 2>&1 | grep -E "Error|line [0-9]|DONE"; done; echo ALLDONE
