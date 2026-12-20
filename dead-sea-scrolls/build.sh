#!/usr/bin/env bash
# Build the C++ parts:
#   cpp/world.cpp -> public/world.wasm      (clang, wasm32, freestanding — no Emscripten)
#   cpp/audio.cpp -> build/audio            (native) -> public/soundtrack.wav
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p public build

clang++ --target=wasm32 -std=c++17 -O3 -ffreestanding -nostdlib -fno-exceptions -fno-rtti \
  -fvisibility=hidden -Wall -Wno-unused-function \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,--initial-memory=33554432 -Wl,--strip-all \
  -o public/world.wasm cpp/world.cpp
echo "built public/world.wasm ($(wc -c < public/world.wasm) bytes)"

clang++ -std=c++17 -O2 -Wall -o build/audio cpp/audio.cpp
./build/audio public/soundtrack.wav public/narration.wav

# Native self-test of the world generator (same code as the wasm build)
clang++ -std=c++17 -O2 -Wall -Wno-unused-function -o build/world_test cpp/world_test.cpp
./build/world_test
