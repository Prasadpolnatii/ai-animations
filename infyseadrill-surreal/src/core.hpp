// Small math, noise, logo distance fields and camera shared by every scene.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

constexpr float PI = 3.14159265f;

struct V {
  float x = 0, y = 0, z = 0;
  V() = default;
  V(float a) : x(a), y(a), z(a) {}
  V(float a, float b, float c) : x(a), y(b), z(c) {}
};
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline V operator-(V a) { return {-a.x, -a.y, -a.z}; }
inline V& operator+=(V& a, V b) { return a = a + b; }
inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V a) { return std::sqrt(dot(a, a)); }
inline V norm(V a) { return a * V(1.f / (len(a) + 1e-9f)); }
inline V reflect(V d, V n) { return d - n * V(2 * dot(d, n)); }
inline float clamp(float x, float a = 0, float b = 1) { return std::min(b, std::max(a, x)); }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline V mix(V a, V b, float t) { return a + (b - a) * V(t); }
inline float sstep(float a, float b, float x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
inline float fract(float x) { return x - std::floor(x); }
inline float smin(float a, float b, float k) {
  if (k < 1e-4f) return std::min(a, b);
  float h = std::max(k - std::fabs(a - b), 0.f) / k;
  return std::min(a, b) - h * h * k * .25f;
}
/// Eased 0..1 progress of t between a and b.
inline float ease(float a, float b, float t) { float x = clamp((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); }
inline float outE(float a, float b, float t) { float x = 1 - clamp((t - a) / (b - a)); return 1 - x * x * x * x; }
inline V srgb(int hex) {
  auto f = [](int c) { return std::pow(c / 255.f, 2.2f); };
  return {f(hex >> 16 & 255), f(hex >> 8 & 255), f(hex & 255)};
}

inline uint32_t hashi(uint32_t x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; return x ^ x >> 16; }
inline float h1(int a, int b = 0, int c = 0) {
  return (hashi(uint32_t(a) * 73856093U ^ uint32_t(b) * 19349663U ^ uint32_t(c) * 83492791U) & 0xffffff) / 16777216.f;
}
inline float noise(V p) {
  float fx = std::floor(p.x), fy = std::floor(p.y), fz = std::floor(p.z);
  int i = int(fx), j = int(fy), k = int(fz);
  float x = p.x - fx, y = p.y - fy, z = p.z - fz;
  x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
  auto e = [&](int c) {
    return mix(mix(h1(i, j, k + c), h1(i + 1, j, k + c), x), mix(h1(i, j + 1, k + c), h1(i + 1, j + 1, k + c), x), y);
  };
  return mix(e(0), e(1), z);
}
inline float fbm(V p, int oct) {
  float s = 0, a = .5f;
  for (int i = 0; i < oct; i++) { s += a * noise(p); p = V(p.y * 2.03f + 7.1f, p.z * 2.01f - 3.7f, p.x * 2.05f + 1.3f); a *= .5f; }
  return s;
}

/// Signed distance field of one logo layer; 1 world unit = 100 logo pixels, origin = logo centre, y up.
struct Glyphs {
  int w = 0, h = 0;
  std::vector<float> d;

  static void edt1(const float* f, float* o, int n, std::vector<int>& v, std::vector<float>& z) {
    int k = 0; v[0] = 0; z[0] = -1e20f; z[1] = 1e20f;
    for (int q = 1; q < n; q++) {
      float s;
      while ((s = ((f[q] + float(q) * q) - (f[v[k]] + float(v[k]) * v[k])) / (2 * q - 2 * v[k])) <= z[k]) k--;
      v[++k] = q; z[k] = s; z[k + 1] = 1e20f;
    }
    k = 0;
    for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; o[q] = float(q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  static std::vector<float> edt(const std::vector<uint8_t>& m, int w, int h, bool inside) {
    std::vector<float> g(w * h), a(std::max(w, h)), b(std::max(w, h)), z(std::max(w, h) + 1);
    std::vector<int> v(std::max(w, h) + 1);
    for (int i = 0; i < w * h; i++) g[i] = (m[i] > 127) == inside ? 0 : 1e8f;
    for (int x = 0; x < w; x++) { for (int y = 0; y < h; y++) a[y] = g[y * w + x]; edt1(a.data(), b.data(), h, v, z); for (int y = 0; y < h; y++) g[y * w + x] = b[y]; }
    for (int y = 0; y < h; y++) { std::copy_n(&g[y * w], w, a.begin()); edt1(a.data(), b.data(), w, v, z); std::copy_n(b.begin(), w, &g[y * w]); }
    return g;
  }
  void load(const std::string& path) {
    FILE* f = std::fopen(path.c_str(), "rb");
    int mx = 0;
    if (!f || std::fscanf(f, "P5 %d %d %d", &w, &h, &mx) != 3) { std::fprintf(stderr, "cannot read %s\n", path.c_str()); std::exit(1); }
    std::fgetc(f);
    std::vector<uint8_t> m(w * h);
    if (std::fread(m.data(), 1, m.size(), f) != m.size()) { std::fprintf(stderr, "short read %s\n", path.c_str()); std::exit(1); }
    std::fclose(f);
    auto o = edt(m, w, h, true), i = edt(m, w, h, false);
    std::vector<float> t(w * h);
    for (int k = 0; k < w * h; k++) t[k] = (std::sqrt(o[k]) - std::sqrt(i[k])) * .01f;
    d = t;  // light blur removes pixel stair-steps from the contours
    for (int pass = 0; pass < 2; pass++) {
      for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) {
        const float* p = &t[y * w + x];
        d[y * w + x] = (4 * p[0] + 2 * (p[1] + p[-1] + p[w] + p[-w]) + p[w + 1] + p[w - 1] + p[-w + 1] + p[-w - 1]) / 16;
      }
      t = d;
    }
  }
  float at(float x, float y) const {
    float u = x * 100 + 873, v = 273 - y * 100;
    float cu = clamp(u, 0, w - 1.01f), cv = clamp(v, 0, h - 1.01f);
    int i = int(cu), j = int(cv);
    float a = cu - i, b = cv - j;
    const float* p = &d[j * w + i];
    float s = mix(mix(p[0], p[1], a), mix(p[w], p[w + 1], a), b);
    if (u != cu || v != cv) s = std::max(s, 0.f) + .01f * std::hypot(u - cu, v - cv);
    return s;
  }
};

struct Camera {
  V o, r, u, f;
  float fl = 1.6f;  // focal length relative to half the frame height
  static Camera look(V from, V to, float roll, float fl, V up = {0, 1, 0}) {
    Camera c; c.o = from; c.f = norm(to - from); c.r = norm(cross(c.f, up)); c.u = cross(c.r, c.f); c.fl = fl;
    V r = c.r * V(std::cos(roll)) + c.u * V(std::sin(roll));
    c.u = c.u * V(std::cos(roll)) - c.r * V(std::sin(roll)); c.r = r;
    return c;
  }
  V dir(float x, float y) const { return norm(f * V(fl) + r * V(x) + u * V(y)); }
  bool project(V p, float& x, float& y, float& z) const {
    V q = p - o; z = dot(q, f); if (z < .05f) return false;
    x = dot(q, r) / z * fl; y = dot(q, u) / z * fl; return true;
  }
};

struct Hit { V col; float depth = 1e9f; };
/// Screen-space particle, drawn as a motion-blurred capsule between two world positions.
struct Dot { V a, b; float r; V col; bool solid; };

struct Logo { Glyphs infy, sea, star; };

/// Edit points, in seconds.
namespace cue {
constexpr float planet = 5.2f, impact = 7.2f, tunnel = 9.0f, crack = 11.4f, burst = 12.0f, land = 15.0f, end = 18.0f;
}
