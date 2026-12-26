#!/bin/bash
# render_part.sh name firstFrame lastFrame [concurrency]: one silent high-quality part of SamuraiLong
cd /home/user/claude-shorts-/remotion; npx remotion render src/index.ts SamuraiLong /home/user/wydk/longform/samurai/out/$1.mp4 --frames=$2-$3 --concurrency=${4:-3} --public-dir=/home/user/wydk/longform/samurai/pub --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell --codec=h264 --crf=16 --jpeg-quality=92 --muted --log=error
