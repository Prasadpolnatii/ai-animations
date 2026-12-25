#!/bin/bash
# github_bundle.sh OIDN_DIR OUT  -> the engine with the libraries it needs, ready to run on another Ubuntu 24.04 machine
set -e; D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$2/lib"; cp "$D/build/evergreen" "$2/"
for l in libOpenImageDenoise.so.2 libOpenImageDenoise_core.so.2.3.3 libOpenImageDenoise_device_cpu.so.2.3.3 libtbb.so.12; do cp -L "$1/lib/$l" "$2/lib/$l"; done
cp -L "$(ldd "$D/build/evergreen" | awk '/libembree4/{print $3}')" "$2/lib/libembree4.so.4"
ffmpeg -v error -y -i "$D/assets/title_4k.png" -f rawvideo -pix_fmt gray "$2/title_4k.gray"
