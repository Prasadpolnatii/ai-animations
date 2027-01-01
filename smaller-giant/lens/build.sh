#!/usr/bin/env bash
# Compile the picture engine. Needs g++ 12+, Embree 4, stb, libjpeg and Intel's Open Image Denoise 2.3 (OIDN=its folder):
#   apt-get install g++ libembree-dev libstb-dev libjpeg-dev
# The same instructions for every processor, and no estimated roots (Intel and AMD estimate differently): cloth falls the same way on every
# computer. With -march=native a cloak jumped wherever the pieces of two computers met.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${OIDN:?set OIDN to the folder of oidn-2.3.3.x86_64.linux}"
mkdir -p build
g++ -std=c++20 -O3 -march=x86-64-v3 -mno-recip -ffast-math -fno-finite-math-only -Wno-unused-result -I"$OIDN/include" -o "build/${1:-lens}" "lens/${1:-main}.cpp" -lembree4 -ljpeg -lpthread -L"$OIDN/lib" -lOpenImageDenoise -Wl,-rpath,"$OIDN/lib"
