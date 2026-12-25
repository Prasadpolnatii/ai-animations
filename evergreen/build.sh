#!/bin/sh
# needs: g++ 12+, libembree-dev (4.x), and Intel Open Image Denoise 2.3 unpacked at $OIDN
set -e
cd "$(dirname "$0")"; mkdir -p build
g++ -std=c++20 -O3 -march=${ARCH:-native} -ffast-math -fno-finite-math-only -mprefer-vector-width=512 -Wno-unused-result \
  -I"$OIDN/include" src/main.cpp -o build/evergreen -L"$OIDN/lib" -lOpenImageDenoise -lembree4 -lpthread -Wl,--disable-new-dtags,-rpath,"\$ORIGIN/lib:$OIDN/lib"
