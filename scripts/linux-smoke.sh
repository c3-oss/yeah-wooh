#!/usr/bin/env bash
set -euo pipefail
export SDL_AUDIODRIVER=dummy
export WEBKIT_DISABLE_DMABUF_RENDERER=1
mkdir -p build
"${1:-dist/yeah-wooh}" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
window=$(timeout 20 xdotool search --onlyvisible --sync --name '^Yeah! Wooh!$' | head -n 1)
xdotool windowfocus --sync "$window"
sleep 3
xdotool key q Up w
sleep 1
snapshot() {
    xwd -silent -id "$window" -out build/window.xwd
    ffmpeg -y -loglevel error -i build/window.xwd -frames:v 1 "$1"
}
snapshot build/start.png
sleep 0.4
snapshot build/linux.png
if cmp -s build/start.png build/linux.png; then
    echo "Playback display did not advance" >&2
    exit 1
fi
xdotool key space
sleep 1
snapshot build/paused.png
sleep 0.4
snapshot build/still.png
cmp build/paused.png build/still.png
echo "Linux playback and pause passed."
