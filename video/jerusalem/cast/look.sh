#!/bin/bash
# look.sh NAME W H SPP dist camZ lookZ fov turn sunAz sunEl expo figs... -> st/NAME.png
O=/tmp/claude-0/s/172118526523/scratchpad/jer; cd $O; n=$1; shift; ./film . look st/$n.ppm "$@" 2>&1 | grep -v "shots\|ready"; ffmpeg -v error -y -i st/$n.ppm st/$n.png; rm st/$n.ppm
