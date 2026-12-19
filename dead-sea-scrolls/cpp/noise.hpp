// noise.hpp — deterministic hashing, RNG, value/gradient noise and fBm.
#pragma once
#include "fmath.hpp"

namespace nz {

inline u32 hash(u32 x) {
  x ^= x >> 16; x *= 0x7feb352dU;
  x ^= x >> 15; x *= 0x846ca68bU;
  x ^= x >> 16;
  return x;
}
inline u32 hash2(i32 x, i32 y, u32 seed) { return hash((u32)x * 0x8da6b343U ^ hash((u32)y * 0xd8163841U ^ seed)); }
inline u32 hash3(i32 x, i32 y, i32 z, u32 seed) { return hash((u32)z * 0xcb1ab31fU ^ hash2(x, y, seed)); }
inline float u01(u32 h) { return (float)(h >> 8) * (1.f / 16777216.f); }

struct Rng {
  u32 s;
  explicit Rng(u32 seed) : s(hash(seed + 0x9e3779b9U)) {}
  u32 nexti() { s = s * 1664525U + 1013904223U; return hash(s); }
  float next() { return u01(nexti()); }
  float range(float a, float b) { return a + (b - a) * next(); }
};

inline float quintic(float t) { return t * t * t * (t * (t * 6.f - 15.f) + 10.f); }

// 2D gradient noise in [-1,1]
inline float grad2(u32 h, float x, float y) {
  float a = u01(h) * fm::TAU;
  return fm::cos(a) * x + fm::sin(a) * y;
}
inline float noise2(float x, float y, u32 seed = 0) {
  float fx = fm::floor(x), fy = fm::floor(y);
  i32 ix = (i32)fx, iy = (i32)fy;
  float dx = x - fx, dy = y - fy;
  float u = quintic(dx), v = quintic(dy);
  float n00 = grad2(hash2(ix, iy, seed), dx, dy);
  float n10 = grad2(hash2(ix + 1, iy, seed), dx - 1.f, dy);
  float n01 = grad2(hash2(ix, iy + 1, seed), dx, dy - 1.f);
  float n11 = grad2(hash2(ix + 1, iy + 1, seed), dx - 1.f, dy - 1.f);
  return 1.41f * fm::mix(fm::mix(n00, n10, u), fm::mix(n01, n11, u), v);
}

// 3D value noise in [-1,1]
inline float noise3(float x, float y, float z, u32 seed = 0) {
  float fx = fm::floor(x), fy = fm::floor(y), fz = fm::floor(z);
  i32 ix = (i32)fx, iy = (i32)fy, iz = (i32)fz;
  float u = quintic(x - fx), v = quintic(y - fy), w = quintic(z - fz);
  auto c = [&](int a, int b, int d) { return u01(hash3(ix + a, iy + b, iz + d, seed)) * 2.f - 1.f; };
  float x00 = fm::mix(c(0, 0, 0), c(1, 0, 0), u), x10 = fm::mix(c(0, 1, 0), c(1, 1, 0), u);
  float x01 = fm::mix(c(0, 0, 1), c(1, 0, 1), u), x11 = fm::mix(c(0, 1, 1), c(1, 1, 1), u);
  return fm::mix(fm::mix(x00, x10, v), fm::mix(x01, x11, v), w);
}

inline float fbm2(float x, float y, int oct, u32 seed = 0, float lac = 2.03f, float gain = 0.5f) {
  float a = 0.5f, s = 0.f, norm = 0.f;
  for (int i = 0; i < oct; i++) {
    s += a * noise2(x, y, seed + (u32)i * 101u);
    norm += a;
    // rotate a little between octaves to hide grid alignment
    float nx = 0.8f * x - 0.6f * y, ny = 0.6f * x + 0.8f * y;
    x = nx * lac; y = ny * lac;
    a *= gain;
  }
  return s / norm;
}
inline float ridged2(float x, float y, int oct, u32 seed = 0) {
  float a = 0.5f, s = 0.f, norm = 0.f, w = 1.f;
  for (int i = 0; i < oct; i++) {
    float n = 1.f - fm::abs(noise2(x, y, seed + (u32)i * 131u));
    n *= n * w;
    w = fm::saturate(n * 1.6f);
    s += a * n; norm += a;
    float nx = 0.8f * x - 0.6f * y, ny = 0.6f * x + 0.8f * y;
    x = nx * 2.07f; y = ny * 2.07f;
    a *= 0.5f;
  }
  return s / norm;
}
inline float fbm3(float x, float y, float z, int oct, u32 seed = 0) {
  float a = 0.5f, s = 0.f, norm = 0.f;
  for (int i = 0; i < oct; i++) {
    s += a * noise3(x, y, z, seed + (u32)i * 71u);
    norm += a;
    x *= 2.01f; y *= 2.03f; z *= 1.99f;
    a *= 0.5f;
  }
  return s / norm;
}

}  // namespace nz
