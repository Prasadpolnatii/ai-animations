#!/usr/bin/env bash
# Compile the picture engine. Needs g++ 12+, Embree 4, stb and libjpeg:
#   apt-get install g++ libembree-dev libstb-dev libjpeg-dev
# The program is made for the processor it is built on: on another machine, build it again (it can be a good deal slower there).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
g++ -std=c++20 -O3 -march=native -ffast-math -fno-finite-math-only -Wno-unused-result -o build/lens lens/main.cpp -lembree4 -ljpeg -lpthread
