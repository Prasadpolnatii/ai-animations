// fmath.hpp — tiny freestanding math library.
// Works both when compiled to wasm32 with no libc (-ffreestanding -nostdlib)
// and natively, so the browser geometry and the native audio renderer share
// exactly the same numeric code.
#pragma once

typedef unsigned int u32;
typedef int i32;
typedef unsigned char u8;
typedef unsigned long usize;

namespace fm {

constexpr float PI = 3.14159265358979323846f;
constexpr float TAU = 6.28318530717958647692f;

inline float sqrt(float x) { return __builtin_sqrtf(x < 0.f ? 0.f : x); }
inline float floor(float x) { return __builtin_floorf(x); }
inline float ceil(float x) { return __builtin_ceilf(x); }
inline float abs(float x) { return __builtin_fabsf(x); }
inline float min(float a, float b) { return a < b ? a : b; }
inline float max(float a, float b) { return a > b ? a : b; }
inline int imin(int a, int b) { return a < b ? a : b; }
inline int imax(int a, int b) { return a > b ? a : b; }
inline float clamp(float x, float a, float b) { return x < a ? a : (x > b ? b : x); }
inline float saturate(float x) { return clamp(x, 0.f, 1.f); }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline float fract(float x) { return x - floor(x); }
inline float smoothstep(float e0, float e1, float x) {
  float t = saturate((x - e0) / (e1 - e0));
  return t * t * (3.f - 2.f * t);
}

// sin via range reduction to [-pi/2, pi/2] + odd Taylor polynomial (err < 1e-6)
inline float sin(float x) {
  x = x - TAU * floor((x + PI) / TAU);  // [-pi, pi)
  if (x > PI * 0.5f) x = PI - x;
  else if (x < -PI * 0.5f) x = -PI - x;
  float x2 = x * x;
  return x * (1.f + x2 * (-1.f / 6.f + x2 * (1.f / 120.f + x2 * (-1.f / 5040.f + x2 * (1.f / 362880.f)))));
}
inline float cos(float x) { return sin(x + PI * 0.5f); }

// 2^x : integer part through the float exponent bits, fraction by polynomial
inline float exp2(float x) {
  x = clamp(x, -126.f, 126.f);
  float fi = floor(x);
  float f = x - fi;
  float p = 1.f + f * (0.6931472f + f * (0.2402265f + f * (0.0555041f + f * (0.0096181f + f * 0.0013334f))));
  union { float f; u32 i; } u;
  u.i = (u32)((int)fi + 127) << 23;
  return p * u.f;
}
inline float exp(float x) { return exp2(x * 1.44269504f); }

inline float log2(float x) {
  if (x <= 0.f) return -126.f;
  union { float f; u32 i; } u = {x};
  float e = (float)((int)((u.i >> 23) & 255) - 127);
  u.i = (u.i & 0x007FFFFF) | 0x3F800000;  // mantissa in [1,2)
  float m = u.f - 1.f;
  // ln(1+m) = 2 atanh(s), s = m / (2 + m), s in [0, 1/3)
  float sv = m / (2.f + m), s2 = sv * sv;
  float ln = 2.f * sv * (1.f + s2 * (1.f / 3.f + s2 * (1.f / 5.f + s2 * (1.f / 7.f + s2 * (1.f / 9.f + s2 / 11.f)))));
  float l = ln * 1.44269504f;
  return e + l;
}
inline float log(float x) { return log2(x) * 0.69314718f; }
inline float pow(float a, float b) { return a <= 0.f ? 0.f : exp2(b * log2(a)); }

inline float atan(float x) {
  // atan on all reals using atan(x) = pi/2 - atan(1/x) for |x|>1
  bool inv = abs(x) > 1.f;
  float z = inv ? 1.f / x : x;
  float z2 = z * z;
  float r = z * (0.99997726f + z2 * (-0.33262347f + z2 * (0.19354346f + z2 * (-0.11643287f + z2 * (0.05265332f + z2 * -0.01172120f)))));
  if (inv) r = (x > 0.f ? PI * 0.5f : -PI * 0.5f) - r;
  return r;
}
inline float atan2(float y, float x) {
  if (x > 0.f) return atan(y / x);
  if (x < 0.f) return atan(y / x) + (y >= 0.f ? PI : -PI);
  return y > 0.f ? PI * 0.5f : (y < 0.f ? -PI * 0.5f : 0.f);
}

struct V3 {
  float x, y, z;
};
inline V3 v3(float x, float y, float z) { return V3{x, y, z}; }
inline V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V3 operator*(V3 a, float s) { return {a.x * s, a.y * s, a.z * s}; }
inline float dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float length(V3 a) { return sqrt(dot(a, a)); }
inline V3 normalize(V3 a) {
  float l = length(a);
  return l > 1e-12f ? a * (1.f / l) : V3{0.f, 1.f, 0.f};
}

}  // namespace fm
