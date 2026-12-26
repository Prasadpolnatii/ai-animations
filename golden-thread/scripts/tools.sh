#!/usr/bin/env bash
# The denoiser (Intel Open Image Denoise 2.3.3, Apache 2.0), checked and unpacked once. Prints the folder it is in.
#
#   export OIDN=$(bash scripts/tools.sh)
set -euo pipefail
dir="${1:-$HOME/oidn-2.3.3.x86_64.linux}"
if [ ! -f "$dir/lib/libOpenImageDenoise.so" ]; then
  tmp=$(mktemp -d)
  curl -sSfL --retry 5 --retry-all-errors -o "$tmp/oidn.tar.gz" https://github.com/RenderKit/oidn/releases/download/v2.3.3/oidn-2.3.3.x86_64.linux.tar.gz
  echo "3c385230d9e6f63527ba72f2229594dbac5051674219d72e0044b5d0b841796f  $tmp/oidn.tar.gz" | sha256sum --check --quiet >&2
  mkdir -p "$dir"; tar -xzf "$tmp/oidn.tar.gz" -C "$dir" --strip-components=1; rm -rf "$tmp"
fi
echo "$dir"
