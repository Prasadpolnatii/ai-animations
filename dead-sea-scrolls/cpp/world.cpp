// world.cpp — procedural generator for "The Dead Sea Scrolls".
//
// Compiled to WebAssembly with clang (wasm32, freestanding — no libc, no
// Emscripten). Three.js only assembles the buffers produced here:
//   * the Judean desert at Qumran: stepped limestone escarpment, eroded marl
//     terrace, Wadi Qumran, the Dead Sea shore; cave openings; the ruins
//   * the inside of Cave 1, Qumran-style cylindrical scroll jars and lids
//   * a jar that shatters: shards cut from the jar surface + rigid-body
//     simulation (gravity, floor bounces, friction, spin)
//   * the Great Isaiah Scroll: parchment strip that unrolls off an
//     Archimedean spiral (length-preserving), parchment texture
//   * the Shrine of the Book's lid-shaped dome, a curled newspaper sheet
//   * coastline rasteriser for the globe and the regional map
#include "fmath.hpp"
#include "noise.hpp"
#include "timeline.hpp"

using namespace fm;

#define EXPORT extern "C" __attribute__((used, visibility("default")))

// ---------------------------------------------------------------- memory ----
#ifdef __wasm__
extern "C" unsigned char __heap_base;
static usize g_heap = 0;
extern "C" void* memset(void* d, int c, usize n) {
  u8* p = (u8*)d;
  while (n--) *p++ = (u8)c;
  return d;
}
extern "C" void* memcpy(void* d, const void* s, usize n) {
  u8* p = (u8*)d;
  const u8* q = (const u8*)s;
  while (n--) *p++ = *q++;
  return d;
}
static void* halloc(usize n) {
  if (!g_heap) g_heap = (usize)&__heap_base;
  g_heap = (g_heap + 15) & ~(usize)15;
  void* p = (void*)g_heap;
  g_heap += n;
  usize need = (g_heap + 65535) / 65536;
  usize have = __builtin_wasm_memory_size(0);
  if (need > have) __builtin_wasm_memory_grow(0, need - have);
  u8* b = (u8*)p;
  for (usize i = 0; i < n; i++) b[i] = 0;
  return p;
}
EXPORT usize heap_mark() { return g_heap; }
EXPORT void heap_release(usize m) { g_heap = m; }
#else
extern "C" void* calloc(usize, usize);
static void* halloc(usize n) { return calloc(1, n); }
EXPORT usize heap_mark() { return 0; }
EXPORT void heap_release(usize) {}
#endif

EXPORT void* alloc(int bytes) { return halloc((usize)bytes); }
static int g_count = 0;
EXPORT int last_count() { return g_count; }

// ------------------------------------------------------------- timeline ----
EXPORT int shot_count() { return tl::SHOT_COUNT; }
EXPORT float shot_start(int i) { return tl::SHOTS[i].start; }
EXPORT float shot_end(int i) { return tl::SHOTS[i].end; }
EXPORT int shot_cut(int i) { return tl::SHOTS[i].cutIn ? 1 : 0; }
EXPORT float duration() { return tl::DURATION; }
EXPORT float xfade() { return tl::XFADE; }
EXPORT float ev(int i) {
  const float e[] = {tl::STONE_RELEASE, tl::SHATTER, tl::SLOWMO, tl::LID_OPEN, tl::SCROLLS,
                     tl::UNROLL_START, tl::UNROLL_END, tl::CRAZY, tl::VERSE_GLOW, tl::AD_CIRCLE};
  return e[i];
}

// ------------------------------------------------------------- helpers ----
static float lin(float c) { return pow(saturate(c), 2.2f); }
static u8 to8(float c) { return (u8)(saturate(c) * 255.f + 0.5f); }
struct C3 { float r, g, b; };
static C3 cmix(C3 a, C3 b, float t) { return {mix(a.r, b.r, t), mix(a.g, b.g, t), mix(a.b, b.b, t)}; }
static C3 cmul(C3 a, float s) { return {a.r * s, a.g * s, a.b * s}; }

static void accumulateNormals(const float* P, int stride, float* N, int nstride, const u32* idx, int nIdx, usize nv) {
  for (usize v = 0; v < nv; v++) N[v * nstride] = N[v * nstride + 1] = N[v * nstride + 2] = 0.f;
  for (int k = 0; k < nIdx; k += 3) {
    u32 t[3] = {idx[k], idx[k + 1], idx[k + 2]};
    V3 pa = v3(P[t[0] * stride], P[t[0] * stride + 1], P[t[0] * stride + 2]);
    V3 pb = v3(P[t[1] * stride], P[t[1] * stride + 1], P[t[1] * stride + 2]);
    V3 pc = v3(P[t[2] * stride], P[t[2] * stride + 1], P[t[2] * stride + 2]);
    V3 f = cross(pb - pa, pc - pa);
    for (int m = 0; m < 3; m++) { float* n = N + t[m] * nstride; n[0] += f.x; n[1] += f.y; n[2] += f.z; }
  }
  for (usize v = 0; v < nv; v++) {
    float* n = N + v * nstride;
    V3 q = normalize(v3(n[0], n[1], n[2]));
    n[0] = q.x; n[1] = q.y; n[2] = q.z;
  }
}

static u32* g_idx = nullptr;
static int g_idxCount = 0;
EXPORT u32* last_indices() { g_count = g_idxCount; return g_idx; }
static u32* gridIndices(int nu, int nv, bool wrapU) {
  int cu = wrapU ? nu : nu - 1;
  u32* idx = (u32*)halloc(sizeof(u32) * (usize)cu * (nv - 1) * 6);
  int k = 0;
  for (int j = 0; j < nv - 1; j++)
    for (int i = 0; i < cu; i++) {
      u32 a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, d = b + nu;
      idx[k++] = a; idx[k++] = c; idx[k++] = b;
      idx[k++] = b; idx[k++] = c; idx[k++] = d;
    }
  g_idx = idx; g_idxCount = k;
  return idx;
}

// ================================================================= DESERT ===
// x: west -> east (cliffs in the west, the Dead Sea in the east), z: north -> south.
// 1 unit = 2.5 m. The Dead Sea surface is y = 0.
static float escarpX(float z) { return 18.f * nz::fbm2(z * 0.006f, 1.7f, 3, 3) + 6.f * nz::fbm2(z * 0.03f, 2.9f, 2, 4); }
static float wadiZ(float x) { return 55.f + 8.f * sin(x * 0.015f) + 4.f * nz::noise2(x * 0.03f, 0.5f, 5); }
static float shoreX(float z) { return 128.f + 10.f * nz::noise2(z * 0.01f, 7.f, 6); }
static const float SITE_X = 22.f, SITE_Z = 22.f;

static float desertHeight(float x, float z) {
  float ex = x + escarpX(z);
  float cliffT = smoothstep(-35.f, -78.f, ex);
  float hc = 112.f * cliffT;
  float q = hc / 9.f;  // limestone ledges
  hc = 9.f * (floor(q) + smoothstep(0.25f, 0.8f, fract(q))) * 0.8f + hc * 0.2f;
  float terr = 32.f - max(0.f, ex + 35.f) * 0.17f;
  float hills = 12.f * nz::fbm2(x * 0.007f, z * 0.007f, 4, 7) * cliffT;
  float badland = smoothstep(-45.f, -20.f, ex) * (1.f - smoothstep(95.f, 125.f, x));
  float gw = nz::fbm2(x * 0.02f, z * 0.02f, 2, 8) * 0.6f;
  float gully = pow(1.f - fm::abs(nz::noise2(x * 0.012f + gw, z * 0.05f, 9)), 9.f) * 13.f * badland;
  float rough = (nz::ridged2(x * 0.04f, z * 0.04f, 4, 10) - 0.4f) * 4.f * badland + 3.f * nz::fbm2(x * 0.03f, z * 0.03f, 3, 11) * cliffT;
  // vertical erosion runnels down the escarpment, and fine rock texture
  float face = cliffT * (1.f - cliffT) * 4.f;
  float runnel = pow(1.f - fm::abs(nz::noise2(z * 0.07f + 0.4f * nz::fbm2(x * 0.05f, z * 0.05f, 2, 15), x * 0.012f, 16)), 7.f) * 2.5f * face;
  float fine = (nz::ridged2(x * 0.22f, z * 0.22f, 3, 17) - 0.45f) * 2.2f * cliffT + 0.6f * nz::fbm2(x * 0.5f, z * 0.5f, 2, 18) * face;
  float h = terr + hc + hills - gully + rough - runnel + fine;
  // Wadi Qumran: a canyon that cuts through cliff and terrace
  float wz = wadiZ(x);
  float dw = (z - wz) / (6.f + 0.05f * max(0.f, x + 60.f));
  h -= exp(-dw * dw) * (20.f + 60.f * cliffT) * (1.f - smoothstep(110.f, 135.f, x));
  // the plateau where the settlement stands
  float sd = sqrt((x - SITE_X) * (x - SITE_X) + (z - SITE_Z) * (z - SITE_Z));
  float flat = 1.f - smoothstep(14.f, 26.f, sd);
  float siteH = 32.f - max(0.f, SITE_X + escarpX(SITE_Z) + 35.f) * 0.17f;
  h = mix(h, siteH, flat);
  // shore and sea floor
  float sx = shoreX(z);
  h = mix(h, -6.f, smoothstep(sx - 12.f, sx + 18.f, x));
  return h;
}
EXPORT float desert_height(float x, float z) { return desertHeight(x, z); }
EXPORT float site_x() { return SITE_X; }
EXPORT float site_z() { return SITE_Z; }

// positions | normals | colours (linear)
EXPORT float* desert_mesh(int n, float size, float cx, float cz) {
  usize nv = (usize)n * n;
  float* buf = (float*)halloc(sizeof(float) * nv * 9);
  float *P = buf, *N = buf + nv * 3, *C = buf + nv * 6;
  float cell = size / (n - 1);
  const C3 lime{0.78f, 0.66f, 0.48f}, limeDark{0.52f, 0.42f, 0.31f}, lred{0.72f, 0.53f, 0.37f},
      marl{0.88f, 0.82f, 0.68f}, marlDark{0.70f, 0.62f, 0.49f}, salt{0.94f, 0.93f, 0.88f}, seabed{0.36f, 0.44f, 0.40f},
      scrub{0.42f, 0.40f, 0.27f};
  for (int j = 0; j < n; j++)
    for (int i = 0; i < n; i++) {
      usize v = (usize)j * n + i;
      float x = cx - size * 0.5f + i * cell, z = cz - size * 0.5f + j * cell, h = desertHeight(x, z);
      float e = max(cell * 0.5f, 0.35f);
      V3 nr = normalize(v3(desertHeight(x - e, z) - desertHeight(x + e, z), 2.f * e, desertHeight(x, z - e) - desertHeight(x, z + e)));
      P[v * 3] = x; P[v * 3 + 1] = h; P[v * 3 + 2] = z;
      N[v * 3] = nr.x; N[v * 3 + 1] = nr.y; N[v * 3 + 2] = nr.z;
      float ex = x + escarpX(z);
      float cliffT = smoothstep(-35.f, -78.f, ex);
      float steep = smoothstep(0.25f, 0.6f, 1.f - nr.y);
      float band = fract(h / 9.f + 0.12f * nz::noise2(x * 0.05f, z * 0.05f, 12));
      float strata = smoothstep(0.08f, 0.0f, band) + smoothstep(0.88f, 1.f, band);
      float m = nz::fbm2(x * 0.05f, z * 0.05f, 4, 13) * 0.5f + 0.5f;
      C3 rock = cmix(lime, lred, smoothstep(0.45f, 0.75f, m) * 0.6f);
      // alternating beds: each 9-unit layer gets its own tone
      float bedTone = nz::u01(nz::hash((u32)(int)floor(h / 9.f + 0.12f * nz::noise2(x * 0.05f, z * 0.05f, 12)) * 2654435761u));
      rock = cmul(rock, 0.78f + 0.32f * bedTone);
      rock = cmix(rock, limeDark, strata * 0.85f * steep);
      C3 c = cmix(cmix(marl, marlDark, steep * 0.7f), rock, saturate(cliffT * 1.3f + steep * 0.4f * cliffT));
      float sc = smoothstep(0.72f, 0.9f, nz::noise2(x * 0.4f, z * 0.4f, 14)) * (1.f - steep) * smoothstep(2.f, 6.f, h);
      c = cmix(c, scrub, sc * 0.55f);
      c = cmix(c, salt, 1.f - smoothstep(0.4f, 2.5f, h));
      c = cmix(c, seabed, 1.f - smoothstep(-1.5f, 0.2f, h));
      c = cmul(c, 0.9f + 0.18f * m);
      C[v * 3] = lin(c.r); C[v * 3 + 1] = lin(c.g); C[v * 3 + 2] = lin(c.b);
    }
  gridIndices(n, n, false);
  g_count = (int)nv;
  return buf;
}

// Cave openings on steep faces. 7 floats each: x, y, z, nx, ny, nz, size.
// The first one is Cave 1.
EXPORT float* caves() {
  struct Target { float z, h, size; };
  const Target T[] = {{-100.f, 56.f, 1.25f}, {-140.f, 96.f, 3.2f}, {-110.f, 72.f, 2.6f}, {-70.f, 108.f, 2.8f}, {-185.f, 64.f, 2.4f},
                      {-30.f, 84.f, 2.2f},  {100.f, 78.f, 2.7f},  {150.f, 100.f, 2.4f}, {48.f, 22.f, 2.0f}, {44.f, 16.f, 1.8f}};
  const int NT = sizeof(T) / sizeof(T[0]);
  float* out = (float*)halloc(sizeof(float) * NT * 7);
  for (int k = 0; k < NT; k++) {
    float bestX = 0, best = 1e9f;
    for (float x = -160.f; x < 120.f; x += 0.5f) {
      float h = desertHeight(x, T[k].z);
      float hx = desertHeight(x + 1.f, T[k].z) - desertHeight(x - 1.f, T[k].z);
      float steepness = fm::abs(hx) * 0.5f;
      float score = fm::abs(h - T[k].h) + (steepness < 0.9f ? 50.f : 0.f);
      if (score < best) { best = score; bestX = x; }
    }
    float x = bestX, z = T[k].z, e = 1.f;
    V3 nr = normalize(v3(desertHeight(x - e, z) - desertHeight(x + e, z), 2.f * e, desertHeight(x, z - e) - desertHeight(x, z + e)));
    float* o = out + k * 7;
    o[0] = x; o[1] = desertHeight(x, z); o[2] = z; o[3] = nr.x; o[4] = nr.y; o[5] = nr.z; o[6] = T[k].size;
  }
  g_count = NT;
  return out;
}

// Ruins of the settlement: 7 floats per wall: x, y, z, length, height, thickness, rotY
EXPORT float* ruins(int seed) {
  struct W { float x0, z0, x1, z1, h; };
  const W walls[] = {
      {-12, -14, 12, -14, 1.4f}, {12, -14, 12, 14, 1.2f}, {12, 14, -12, 14, 1.0f}, {-12, 14, -12, -14, 1.3f},  // compound
      {-12, -2, 4, -2, 0.9f},    {4, -14, 4, 6, 1.0f},    {-4, -2, -4, 14, 0.8f},  {4, 6, 12, 6, 0.8f},
      {-12, 6, -4, 6, 0.7f},     {12, -4, 20, -4, 0.7f},  {20, -4, 20, 10, 0.6f},  {20, 10, 12, 10, 0.6f},   // annex
      {-20, -8, -12, -8, 0.6f},  {-20, -8, -20, 8, 0.5f}, {-20, 8, -12, 8, 0.5f},
  };
  const int NW = sizeof(walls) / sizeof(walls[0]);
  float* out = (float*)halloc(sizeof(float) * (NW * 6 + 4) * 7);
  nz::Rng rng((u32)seed);
  int n = 0;
  for (int k = 0; k < NW; k++) {
    // split each wall into ruined segments of varying height
    float L = sqrt((walls[k].x1 - walls[k].x0) * (walls[k].x1 - walls[k].x0) + (walls[k].z1 - walls[k].z0) * (walls[k].z1 - walls[k].z0));
    int segs = (int)ceil(L / 4.f);
    float rot = atan2(-(walls[k].z1 - walls[k].z0), walls[k].x1 - walls[k].x0);
    for (int s = 0; s < segs; s++) {
      if (rng.next() < 0.12f) continue;  // collapsed gaps
      float t = (s + 0.5f) / segs;
      float x = SITE_X + mix(walls[k].x0, walls[k].x1, t), z = SITE_Z + mix(walls[k].z0, walls[k].z1, t);
      float* o = out + n * 7;
      o[0] = x; o[1] = desertHeight(x, z) - 0.3f; o[2] = z;
      o[3] = L / segs * rng.range(0.8f, 1.0f); o[4] = walls[k].h * rng.range(0.5f, 1.3f) + 0.3f; o[5] = 0.7f; o[6] = rot;
      n++;
    }
  }
  // the tower
  float* o = out + n * 7;
  o[0] = SITE_X + 8.f; o[1] = desertHeight(SITE_X + 8.f, SITE_Z - 10.f) - 0.3f; o[2] = SITE_Z - 10.f;
  o[3] = 5.f; o[4] = 3.2f; o[5] = 5.f; o[6] = 0.f;
  n++;
  g_count = n;
  return out;
}

// ============================================================ CLIFF WALL ===
// Close-up set for the hook (metres): a vertical limestone face with strata
// ledges, cracks and a jagged top, with a real hole cut for the cave mouth.
// pos | nor | col; indices (cells inside the hole are left out) via last_indices().
static float holeDist(float x, float y, float hx, float hy, int seed) {
  float a = atan2(y - hy, x - hx);
  float jag = 1.f + 0.06f * sin(a * 2.f + 1.f) + 0.05f * sin(a * 5.f + 2.f) + 0.04f * nz::noise2(cos(a) * 2.f, sin(a) * 2.f, (u32)seed + 8);
  return sqrt((x - hx) * (x - hx) / (0.62f * 0.62f) + (y - hy) * (y - hy) / (0.42f * 0.42f)) / jag;
}
static float wallDepth(float x, float y, int seed, float hx, float hy) {
  // irregular beds: thickness wanders, each bed has a sharp lip and erodes back underneath
  float layer = y / 0.75f + 1.6f * nz::fbm2(x * 0.07f, y * 0.05f, 3, (u32)seed) + 0.3f * nz::fbm2(x * 0.4f, y * 0.4f, 2, (u32)seed + 11);
  float f = fract(layer);
  float bed = nz::u01(nz::hash((u32)(int)floor(layer) * 7919u + (u32)seed));
  float ledge = (0.02f + 0.11f * bed * bed) * smoothstep(0.0f, 0.05f, f) * pow(1.f - f, 0.8f);
  float bulge = 0.8f * nz::fbm2(x * 0.1f, y * 0.1f, 4, (u32)seed + 2) + 0.15f * nz::fbm2(x * 0.6f, y * 0.6f, 3, (u32)seed + 12);
  float crack = -0.1f * pow(1.f - fm::abs(nz::noise2(x * 0.9f + 0.3f * y, y * 0.15f, (u32)seed + 3)), 14.f);
  float grain = 0.035f * nz::fbm2(x * 3.f, y * 3.f, 3, (u32)seed + 4) + 0.04f * nz::ridged2(x * 1.2f, y * 1.2f, 3, (u32)seed + 9);
  // the cave mouth: the face curls into a deep funnel
  float dh = holeDist(x, y, hx, hy, seed);
  float rim = -0.22f * (1.f - smoothstep(1.0f, 1.7f, dh));
  float funnel = dh < 1.12f ? -2.6f * pow(saturate((1.12f - dh) / 1.12f), 0.75f) : 0.f;
  return ledge + bulge + crack + grain + rim + funnel;
}
EXPORT float* cliff_wall(int nx, int ny, float w, float h, float hx, float hy, int seed) {
  usize nv = (usize)(nx + 1) * (ny + 1);
  float* buf = (float*)halloc(sizeof(float) * nv * 9);
  float *P = buf, *N = buf + nv * 3, *C = buf + nv * 6;
  const C3 lime{0.80f, 0.69f, 0.52f}, dark{0.50f, 0.40f, 0.29f}, red{0.74f, 0.55f, 0.38f}, pale{0.88f, 0.82f, 0.70f};
  for (int j = 0; j <= ny; j++)
    for (int i = 0; i <= nx; i++) {
      float x = -w * 0.5f + w * i / nx, y = h * j / ny;
      float top = h - 0.6f - 0.7f * fm::abs(nz::fbm2(x * 0.25f, 9.f, 3, (u32)seed + 5));
      float yy = min(y, top);
      float z = wallDepth(x, yy, seed, hx, hy);
      if (y > top) z -= (y - top) * 2.5f;
      usize v = (usize)j * (nx + 1) + i;
      P[v * 3] = x; P[v * 3 + 1] = yy; P[v * 3 + 2] = z;
      float layer = fract(yy / 0.75f + 1.6f * nz::fbm2(x * 0.07f, yy * 0.05f, 3, (u32)seed) + 0.3f * nz::fbm2(x * 0.4f, yy * 0.4f, 2, (u32)seed + 11));
      float m = nz::fbm2(x * 0.7f, yy * 0.7f, 4, (u32)seed + 6) * 0.5f + 0.5f;
      C3 c = cmix(lime, red, smoothstep(0.5f, 0.8f, m) * 0.5f);
      c = cmix(c, pale, smoothstep(0.75f, 0.95f, nz::noise2(x * 1.3f, yy * 4.f, (u32)seed + 7)) * 0.5f);
      c = cmix(c, dark, smoothstep(0.12f, 0.0f, layer) * 0.7f);
      float dh = holeDist(x, yy, hx, hy, seed);
      c = cmul(c, 0.5f + 0.5f * smoothstep(1.0f, 1.9f, dh));  // grime around the mouth
      c = cmul(c, 0.06f + 0.94f * pow(smoothstep(0.55f, 1.25f, dh), 1.6f));  // darkness inside
      C[v * 3] = lin(c.r); C[v * 3 + 1] = lin(c.g); C[v * 3 + 2] = lin(c.b);
    }
  u32* idx = (u32*)halloc(sizeof(u32) * (usize)nx * ny * 6);
  int k = 0;
  for (int j = 0; j < ny; j++)
    for (int i = 0; i < nx; i++) {
      u32 a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = c;
      idx[k++] = b; idx[k++] = d; idx[k++] = c;
    }
  g_idx = idx; g_idxCount = k;
  accumulateNormals(P, 3, N, 3, idx, k, nv);
  g_count = (int)nv;
  return buf;
}

// =================================================================== CAVE ===
// Inside of Cave 1 (metres): a lumpy ellipsoid shell with a flat dusty floor.
// pos | nor | col, indices via last_indices(). Use with THREE.BackSide.
EXPORT float* cave_mesh(int nu, int nvv, int seed) {
  usize nv = (usize)nu * nvv;
  float* buf = (float*)halloc(sizeof(float) * nv * 9);
  float *P = buf, *N = buf + nv * 3, *C = buf + nv * 6;
  const C3 wall{0.55f, 0.44f, 0.32f}, dark{0.30f, 0.23f, 0.17f}, pale{0.72f, 0.62f, 0.47f}, dust{0.62f, 0.54f, 0.42f};
  for (int j = 0; j < nvv; j++)
    for (int i = 0; i < nu; i++) {
      float th = TAU * i / nu, ph = PI * j / (nvv - 1);
      V3 d = v3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th));
      V3 p = v3(d.x * 2.6f, d.y * 1.9f + 1.2f, d.z * 4.2f);
      float big = nz::fbm3(p.x * 0.6f, p.y * 0.6f, p.z * 0.6f, 4, (u32)seed);
      float small = nz::ridged2(th * 6.f + p.y, ph * 6.f, 3, (u32)seed + 2);
      p = p + d * (0.45f * big + 0.08f * small);
      bool floor = p.y < 0.f;
      if (floor) p.y = 0.f + 0.03f * nz::fbm2(p.x * 2.f, p.z * 2.f, 3, (u32)seed + 4);
      usize v = (usize)j * nu + i;
      P[v * 3] = p.x; P[v * 3 + 1] = p.y; P[v * 3 + 2] = p.z;
      float m = nz::fbm3(p.x * 1.5f, p.y * 1.5f, p.z * 1.5f, 4, (u32)seed + 6) * 0.5f + 0.5f;
      C3 c = cmix(dark, wall, smoothstep(0.3f, 0.6f, m));
      c = cmix(c, pale, smoothstep(0.65f, 0.85f, m) * 0.6f);
      if (floor) c = cmix(dust, dark, smoothstep(0.55f, 0.8f, m) * 0.4f);
      C[v * 3] = lin(c.r); C[v * 3 + 1] = lin(c.g); C[v * 3 + 2] = lin(c.b);
    }
  u32* idx = gridIndices(nu, nvv, true);
  accumulateNormals(P, 3, N, 3, idx, g_idxCount, nv);
  g_count = (int)nv;
  return buf;
}

// Qumran scroll jar (metres): cylindrical body, rounded shoulder, wide mouth.
static const int JP = 15;
static const float JAR[JP][2] = {
    {0.0f, 0.0f},     {0.085f, 0.0f},   {0.11f, 0.015f},  {0.125f, 0.06f},  {0.132f, 0.2f},
    {0.134f, 0.36f},  {0.13f, 0.48f},   {0.118f, 0.545f}, {0.098f, 0.585f}, {0.085f, 0.605f},
    {0.083f, 0.625f}, {0.09f, 0.635f},  {0.088f, 0.645f}, {0.075f, 0.64f},  {0.072f, 0.6f},
};
static void jarAt(float s, float& r, float& y) {  // s in [0,1] along the polyline
  float f = s * (JP - 1);
  int i = imin((int)f, JP - 2);
  float t = f - i;
  r = mix(JAR[i][0], JAR[i + 1][0], t);
  y = mix(JAR[i][1], JAR[i + 1][1], t);
}
EXPORT float* jar_profile(int n) {
  float* out = (float*)halloc(sizeof(float) * (usize)n * 2);
  for (int i = 0; i < n; i++) jarAt((float)i / (n - 1), out[i * 2], out[i * 2 + 1]);
  g_count = n;
  return out;
}
// bowl-shaped lid with a knob, (r, y) from the top centre outwards and back
EXPORT float* lid_profile(int n) {
  float* out = (float*)halloc(sizeof(float) * (usize)n * 2);
  for (int i = 0; i < n; i++) {
    float t = (float)i / (n - 1);
    float r, y;
    if (t < 0.15f) { r = mix(0.0f, 0.03f, t / 0.15f); y = 0.07f; }               // knob top
    else if (t < 0.25f) { r = 0.03f; y = mix(0.07f, 0.045f, (t - 0.15f) / 0.1f); } // knob side
    else if (t < 0.8f) { float u = (t - 0.25f) / 0.55f; r = mix(0.03f, 0.125f, u); y = 0.045f * (1.f - u * u); } // dome
    else { float u = (t - 0.8f) / 0.2f; r = mix(0.125f, 0.105f, u); y = mix(0.f, 0.02f, u); } // underside lip
    out[i * 2] = r; out[i * 2 + 1] = y;
  }
  g_count = n;
  return out;
}

// Jars standing around the cave: 6 floats: x, z, rotY, tilt, scale, hasLid
EXPORT float* cave_jars(int seed) {
  const float P[][3] = {{-1.3f, -1.8f, 1}, {-0.95f, -2.35f, 1}, {-1.65f, -0.9f, 0}, {0.95f, -2.2f, 1},
                        {1.35f, -1.3f, 1}, {1.6f, -0.3f, 0},    {-0.4f, -2.7f, 1}};
  const int NJ = sizeof(P) / sizeof(P[0]);
  float* out = (float*)halloc(sizeof(float) * NJ * 6);
  nz::Rng rng((u32)seed);
  for (int k = 0; k < NJ; k++) {
    float* o = out + k * 6;
    o[0] = P[k][0]; o[1] = P[k][1]; o[2] = rng.range(0.f, TAU);
    o[3] = P[k][2] > 0.5f ? rng.range(-0.04f, 0.04f) : 1.45f;  // lidless ones have fallen over
    o[4] = rng.range(0.92f, 1.08f); o[5] = P[k][2];
  }
  g_count = NJ;
  return out;
}

// ------------------------------------------------------------- shattering ----
// The jar surface is cut into shards along jittered, jagged seams. Each shard
// is a thick curved patch (outer + inner skin + broken edges). Then a small
// rigid-body sim flings them from the impact point: gravity, floor bounces,
// friction and tumbling.
struct Shard {
  V3 c;        // centroid (rest, jar space)
  V3 vel, spin;
  int v0, nv;  // vertex range in the soup
};
static Shard* g_shards = nullptr;
static int g_nShards = 0;
static float* g_rest = nullptr;  // rest pose: pos(3) nor(3) uv(2)
static int g_restN = 0;
static V3 g_jarPos{0, 0, 0};

static V3 jarPoint(float th, float s, float inset) {
  float r, y;
  jarAt(s, r, y);
  r = max(0.f, r - inset);
  return v3(r * cos(th), y, r * sin(th));
}

EXPORT int shard_build(int nTh, int nS, int seed, float jx, float jz, float impactTh) {
  g_jarPos = v3(jx, 0, jz);
  const int SUB = 5;
  const float TH = 0.011f;  // wall thickness
  int maxShards = nTh * nS;
  int perShard = SUB * SUB * 12 + SUB * 4 * 6;
  g_rest = (float*)halloc(sizeof(float) * (usize)maxShards * perShard * 8);
  g_shards = (Shard*)halloc(sizeof(Shard) * (usize)maxShards);
  nz::Rng rng((u32)seed);
  // jittered seam nodes (shared by neighbouring shards so pieces fit together)
  auto nodeTh = [&](int i, int j) { return TAU * i / nTh + (i == 0 ? 0.f : (nz::u01(nz::hash2(i, j, 71)) - 0.5f) * 0.35f * TAU / nTh); };
  auto nodeS = [&](int i, int j) {
    if (j == 0) return 0.08f;
    if (j == nS) return 1.0f;
    return 0.08f + 0.92f * ((float)j / nS + (nz::u01(nz::hash2(i % nTh, j, 73)) - 0.5f) * 0.4f / nS);
  };
  int nv = 0, ns = 0;
  auto emit = [&](V3 p, V3 n, float u, float v) {
    float* o = g_rest + (usize)nv * 8;
    o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = n.x; o[4] = n.y; o[5] = n.z; o[6] = u; o[7] = v;
    nv++;
  };
  auto tri = [&](V3 a, V3 b, V3 c, V3 hint, float u, float v) {
    V3 n = cross(b - a, c - a);
    if (dot(n, hint) < 0.f) { V3 t = b; b = c; c = t; n = n * -1.f; }
    n = normalize(n);
    emit(a, n, u, v); emit(b, n, u, v); emit(c, n, u, v);
  };
  for (int i = 0; i < nTh; i++)
    for (int j = 0; j < nS; j++) {
      Shard& sh = g_shards[ns];
      sh.v0 = nv;
      // corner params (bilinear) + jagged edges
      float t00 = nodeTh(i, j), t10 = nodeTh(i + 1, j), t01 = nodeTh(i, j + 1), t11 = nodeTh(i + 1, j + 1);
      if (i + 1 == nTh) { t10 = TAU; t11 = TAU; }
      float s00 = nodeS(i, j), s10 = nodeS(i + 1, j), s01 = nodeS(i, j + 1), s11 = nodeS(i + 1, j + 1);
      auto param = [&](float a, float b, float& th, float& s) {
        th = mix(mix(t00, t10, a), mix(t01, t11, a), b);
        s = mix(mix(s00, s10, a), mix(s01, s11, a), b);
        // jagged seams: perturb interior of edges only (shared corners stay put)
        float jag = nz::noise2(th * 9.f, s * 23.f, 77) * 0.06f;
        if ((a <= 0.f || a >= 1.f) && b > 0.f && b < 1.f) th += jag * (TAU / nTh);
        if ((b <= 0.f || b >= 1.f) && a > 0.f && a < 1.f && !(j == 0 && b <= 0.f) && !(j + 1 == nS && b >= 1.f)) s += jag * (1.f / nS);
      };
      V3 grid[SUB + 1][SUB + 1], gin[SUB + 1][SUB + 1];
      V3 c{0, 0, 0};
      for (int b = 0; b <= SUB; b++)
        for (int a = 0; a <= SUB; a++) {
          float th, s;
          param((float)a / SUB, (float)b / SUB, th, s);
          grid[b][a] = jarPoint(th, s, 0.f);
          gin[b][a] = jarPoint(th, s, TH);
          c = c + grid[b][a];
        }
      c = c * (1.f / ((SUB + 1) * (SUB + 1)));
      V3 outward = normalize(v3(c.x, 0.f, c.z));
      float uu = (float)i / nTh, vv = (float)j / nS;
      for (int b = 0; b < SUB; b++)
        for (int a = 0; a < SUB; a++) {
          tri(grid[b][a], grid[b][a + 1], grid[b + 1][a + 1], outward, uu, vv);
          tri(grid[b][a], grid[b + 1][a + 1], grid[b + 1][a], outward, uu, vv);
          tri(gin[b][a], gin[b][a + 1], gin[b + 1][a + 1], outward * -1.f, uu, vv);
          tri(gin[b][a], gin[b + 1][a + 1], gin[b + 1][a], outward * -1.f, uu, vv);
        }
      // broken edges around the border
      for (int k = 0; k < SUB; k++) {
        V3 e[4][2] = {{grid[0][k], grid[0][k + 1]}, {grid[SUB][k], grid[SUB][k + 1]}, {grid[k][0], grid[k + 1][0]}, {grid[k][SUB], grid[k + 1][SUB]}};
        V3 f[4][2] = {{gin[0][k], gin[0][k + 1]}, {gin[SUB][k], gin[SUB][k + 1]}, {gin[k][0], gin[k + 1][0]}, {gin[k][SUB], gin[k + 1][SUB]}};
        for (int m = 0; m < 4; m++) {
          V3 mid = (e[m][0] + e[m][1]) * 0.5f;
          V3 hint = normalize(mid - c);
          tri(e[m][0], e[m][1], f[m][1], hint, 0.99f, 0.99f);
          tri(e[m][0], f[m][1], f[m][0], hint, 0.99f, 0.99f);
        }
      }
      sh.nv = nv - sh.v0;
      sh.c = c;
      // velocity: away from the impact point on the jar's side, plus some lift
      V3 impact = jarPoint(impactTh, 0.45f, 0.f);
      V3 away = normalize(c - impact * 0.6f);
      float dist = length(c - impact);
      float sp = rng.range(0.5f, 1.3f) * (1.2f - min(dist * 2.5f, 0.8f));
      sh.vel = away * sp + v3(0, rng.range(0.3f, 1.1f), 0);
      sh.spin = v3(rng.range(-7.f, 7.f), rng.range(-7.f, 7.f), rng.range(-7.f, 7.f));
      // the base stays mostly put
      if (j == 0) { sh.vel = sh.vel * 0.15f; sh.spin = sh.spin * 0.1f; }
      // shift vertices to be relative to the centroid
      for (int q = sh.v0; q < nv; q++) {
        float* o = g_rest + (usize)q * 8;
        o[0] -= c.x; o[1] -= c.y; o[2] -= c.z;
      }
      ns++;
    }
  g_nShards = ns;
  g_restN = nv;
  g_count = nv;
  return ns;
}
EXPORT float* shard_rest() { g_count = g_restN; return g_rest; }

// rotate a vector by axis-angle (Rodrigues)
static V3 rot(V3 v, V3 axis, float ang) {
  float l = length(axis);
  if (l < 1e-6f) return v;
  V3 k = axis * (1.f / l);
  float c = cos(ang), s = sin(ang);
  return v * c + cross(k, v) * s + k * (dot(k, v) * (1.f - c));
}

// simulate to time tau (seconds after impact); returns world pos(3) + nor(3) per vertex
EXPORT float* shard_eval(float tau) {
  float* out = (float*)halloc(sizeof(float) * (usize)g_restN * 6);
  const float dt = 1.f / 240.f;
  for (int k = 0; k < g_nShards; k++) {
    const Shard& sh = g_shards[k];
    V3 p = sh.c, v = sh.vel, w = sh.spin;
    float ang = 0.f;
    V3 axis = sh.spin;
    float t = 0.f;
    bool resting = false;
    while (t < tau && !resting) {
      float h = min(dt, tau - t);
      v.y -= 9.81f * h;
      p = p + v * h;
      ang += length(w) * h;
      if (p.y < 0.012f) {  // floor
        p.y = 0.012f;
        if (v.y < 0.f) v.y = -v.y * 0.32f;
        v.x *= 0.7f; v.z *= 0.7f;
        w = w * 0.6f;
        if (fm::abs(v.y) < 0.08f && length(v) < 0.08f) resting = true;
      }
      t += h;
    }
    // contact with the floor uses the shard's real extent, not just its centre
    float minY = 1e9f;
    for (int q = sh.v0; q < sh.v0 + sh.nv; q++) {
      const float* r = g_rest + (usize)q * 8;
      minY = min(minY, rot(v3(r[0], r[1], r[2]), axis, ang).y);
    }
    if (p.y + minY < 0.002f) p.y = 0.002f - minY;
    for (int q = sh.v0; q < sh.v0 + sh.nv; q++) {
      const float* r = g_rest + (usize)q * 8;
      V3 lp = rot(v3(r[0], r[1], r[2]), axis, ang), ln = rot(v3(r[3], r[4], r[5]), axis, ang);
      float* o = out + (usize)q * 6;
      V3 wp = p + lp + g_jarPos;
      o[0] = wp.x; o[1] = wp.y; o[2] = wp.z; o[3] = ln.x; o[4] = ln.y; o[5] = ln.z;
    }
  }
  g_count = g_restN;
  return out;
}

// ================================================================= SCROLL ===
// A parchment strip of length L and height H lies flat for s < u and is wound
// on an Archimedean spiral for s >= u. Winding conserves length: the roll's
// outer radius R satisfies pi (R^2 - r0^2) = (L - u) * b.
// Interleaved pos(3) nor(3) uv(2); indices via last_indices().
static u32* g_scrollIdx = nullptr;
static int g_scrollSegs = -1, g_scrollRows = -1;
// persistent index buffer (call once, outside any scratch scope)
EXPORT u32* scroll_init(int segs, int rows) {
  int nu = segs + 1;
  usize cnt = (usize)segs * rows * 6;
  g_scrollIdx = (u32*)halloc(sizeof(u32) * cnt);
  int k = 0;
  for (int j = 0; j < rows; j++)
    for (int i = 0; i < segs; i++) {
      u32 a = j * nu + i, b2 = a + 1, c = a + nu, d = c + 1;
      g_scrollIdx[k++] = a; g_scrollIdx[k++] = c; g_scrollIdx[k++] = b2;
      g_scrollIdx[k++] = b2; g_scrollIdx[k++] = c; g_scrollIdx[k++] = d;
    }
  g_scrollSegs = segs; g_scrollRows = rows;
  g_count = k;
  return g_scrollIdx;
}
EXPORT float* scroll_mesh(int segs, int rows, float L, float H, float u, float r0, float b) {
  int nu = segs + 1, nvv = rows + 1;
  usize nv = (usize)nu * nvv;
  float* buf = (float*)halloc(sizeof(float) * nv * 8);
  float R = sqrt(r0 * r0 + max(0.f, L - u) * b / PI);
  for (int i = 0; i < nu; i++) {
    // denser sampling inside the roll
    float s = (float)i / segs;
    s = s * L;
    float x, y;
    if (s <= u) {
      x = s; y = 0.0015f * nz::fbm2(s * 7.f, 0.3f, 3, 5);
    } else {
      float l = s - u;
      float r = sqrt(max(r0 * r0, R * R - l * b / PI));
      float th = (TAU / b) * (R - r);
      x = u + r * sin(th);
      y = R - r * cos(th);
    }
    for (int j = 0; j < nvv; j++) {
      float zz = ((float)j / rows - 0.5f) * H;
      float edge = smoothstep(0.82f, 1.f, fm::abs(zz) / (H * 0.5f));
      float wav = s <= u ? 0.004f * edge * edge + 0.0012f * nz::noise2(s * 9.f, zz * 30.f, 6) : 0.f;
      float* o = buf + ((usize)j * nu + i) * 8;
      o[0] = x; o[1] = y + wav; o[2] = zz;
      o[6] = s / L; o[7] = (float)j / rows;
    }
  }
  if (g_scrollSegs != segs || g_scrollRows != rows) { g_count = 0; return nullptr; }  // call scroll_init first
  accumulateNormals(buf, 8, buf + 3, 8, g_scrollIdx, segs * rows * 6, nv);
  g_idx = g_scrollIdx; g_idxCount = segs * rows * 6;
  g_count = (int)nv;
  return buf;
}
EXPORT float scroll_roll_radius(float L, float u, float r0, float b) { return sqrt(r0 * r0 + max(0.f, L - u) * b / PI); }

// =================================================================== DOME ===
// The Shrine of the Book: a white, lid-shaped dome with fine ribs.
EXPORT float* dome_mesh(int nu, int nvv) {
  usize nv = (usize)nu * nvv;
  float* buf = (float*)halloc(sizeof(float) * nv * 6);
  for (int j = 0; j < nvv; j++) {
    float t = (float)j / (nvv - 1);  // 0 base .. 1 top
    float r = 10.f * (1.f - t), y;
    if (t < 0.92f) y = 6.8f * (1.f - pow(r / 10.f, 1.7f));
    else { r = mix(0.8f, 0.f, (t - 0.92f) / 0.08f); y = 6.8f + 1.6f * (1.f - (t - 0.92f) / 0.08f * 0.2f); }
    if (t > 0.88f && t < 0.92f) { r = mix(1.2f, 0.8f, (t - 0.88f) / 0.04f); y = mix(6.75f, 8.4f, (t - 0.88f) / 0.04f); }
    for (int i = 0; i < nu; i++) {
      float th = TAU * i / nu;
      float rib = 0.08f * (0.5f + 0.5f * cos(th * 48.f)) * (t < 0.88f ? 1.f : 0.f);
      float* o = buf + ((usize)j * nu + i) * 6;
      o[0] = (r + rib) * cos(th); o[1] = y; o[2] = (r + rib) * sin(th);
    }
  }
  u32* idx = gridIndices(nu, nvv, true);
  accumulateNormals(buf, 6, buf + 3, 6, idx, g_idxCount, nv);
  g_count = (int)nv;
  return buf;
}

// a sheet of newspaper with a soft centre fold and a lifted corner
EXPORT float* paper_mesh(int nx, int ny, float w, float h) {
  usize nv = (usize)(nx + 1) * (ny + 1);
  float* buf = (float*)halloc(sizeof(float) * nv * 8);
  for (int j = 0; j <= ny; j++)
    for (int i = 0; i <= nx; i++) {
      float u = (float)i / nx, v = (float)j / ny;
      float x = (u - 0.5f) * w, z = (v - 0.5f) * h;
      float fold = 0.012f * (1.f - fm::abs(z / (h * 0.5f)));
      float corner = 0.09f * pow(saturate((u - 0.7f) / 0.3f), 2.f) * pow(saturate((v - 0.65f) / 0.35f), 2.f);
      float ripple = 0.004f * nz::fbm2(u * 3.f, v * 3.f, 3, 9);
      float* o = buf + ((usize)j * (nx + 1) + i) * 8;
      o[0] = x; o[1] = fold + corner + ripple; o[2] = z; o[6] = u; o[7] = 1.f - v;
    }
  u32* idx = gridIndices(nx + 1, ny + 1, false);
  accumulateNormals(buf, 8, buf + 3, 8, idx, g_idxCount, nv);
  g_count = (int)nv;
  return buf;
}

// =============================================================== TEXTURES ===
// kind 0: parchment (alpha = tiny holes), 1: linen weave, 2: limestone, 3: basalt, 4: plaza stone
EXPORT u8* texture(int w, int h, int seed, int kind) {
  u8* px = (u8*)halloc((usize)w * h * 4);
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      float u = (float)i / w, v = (float)j / h;
      C3 c{0, 0, 0};
      float a = 1.f;
      if (kind == 0) {
        float m = nz::fbm2(u * 14.f, v * 3.5f, 5, (u32)seed) * 0.5f + 0.5f;
        float stain = smoothstep(0.55f, 0.8f, nz::fbm2(u * 5.f + 3.f, v * 1.5f, 4, (u32)seed + 1) * 0.5f + 0.5f);
        c = cmix(C3{0.82f, 0.72f, 0.54f}, C3{0.70f, 0.58f, 0.40f}, m);
        c = cmix(c, C3{0.50f, 0.38f, 0.24f}, stain * 0.55f);
        float edge = min(v, 1.f - v);
        float ragged = 0.04f + 0.03f * nz::fbm2(u * 40.f, 0.f, 3, (u32)seed + 2);
        c = cmul(c, 0.55f + 0.45f * smoothstep(0.0f, ragged + 0.06f, edge));
        float fiber = nz::noise2(u * 900.f, v * 60.f, (u32)seed + 3) * 0.035f;
        c = {c.r + fiber, c.g + fiber, c.b + fiber * 0.7f};
        if (edge < ragged) a = 0.f;  // torn, worn edges
        float hole = nz::fbm2(u * 22.f, v * 6.f, 3, (u32)seed + 4);
        if (hole > 0.52f) a = 0.f;
        else if (hole > 0.46f) c = cmul(c, 0.6f);  // darkened rim of a hole
      } else if (kind == 1) {
        float wx = sin(i * 1.4f) * 0.5f + 0.5f, wy = sin(j * 1.4f) * 0.5f + 0.5f;
        float weave = ((i / 2 + j / 2) & 1) ? wx : wy;
        float m = nz::fbm2(u * 6.f, v * 6.f, 4, (u32)seed) * 0.5f + 0.5f;
        c = cmix(C3{0.66f, 0.60f, 0.48f}, C3{0.85f, 0.80f, 0.68f}, 0.4f + 0.4f * weave);
        c = cmix(c, C3{0.45f, 0.38f, 0.28f}, smoothstep(0.6f, 0.85f, m) * 0.6f);
      } else if (kind == 2) {
        float m = nz::fbm2(u * 8.f, v * 8.f, 6, (u32)seed) * 0.5f + 0.5f;
        c = cmix(C3{0.50f, 0.40f, 0.29f}, C3{0.76f, 0.65f, 0.49f}, m);
        float crack = smoothstep(0.93f, 0.99f, nz::ridged2(u * 6.f, v * 6.f, 4, (u32)seed + 1));
        c = cmul(c, 1.f - 0.5f * crack);
      } else if (kind == 3) {
        float m = nz::fbm2(u * 20.f, v * 20.f, 5, (u32)seed) * 0.5f + 0.5f;
        c = cmix(C3{0.06f, 0.06f, 0.065f}, C3{0.16f, 0.16f, 0.17f}, m);
      } else {
        float bx = fract(u * 8.f), by = fract(v * 8.f + (((int)(u * 8.f)) & 1) * 0.5f);
        float joint = smoothstep(0.02f, 0.0f, min(min(bx, 1.f - bx), min(by, 1.f - by)));
        float m = nz::fbm2(u * 30.f, v * 30.f, 3, (u32)seed) * 0.5f + 0.5f;
        c = cmix(C3{0.80f, 0.74f, 0.62f}, C3{0.90f, 0.85f, 0.74f}, m);
        c = cmul(c, 1.f - 0.4f * joint);
      }
      u8* o = px + ((usize)j * w + i) * 4;
      o[0] = to8(c.r); o[1] = to8(c.g); o[2] = to8(c.b); o[3] = to8(a);
    }
  return px;
}

// =================================================================== MAPS ===
// rings layout: [nRings, len_0 .. len_{n-1}, lon,lat, lon,lat, ...] (even-odd:
// a lake ring inside a land ring becomes water). mode 0 globe, 1 desert region.
static void insertionSort(float* a, int n) {
  for (int i = 1; i < n; i++) {
    float v = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; }
    a[j + 1] = v;
  }
}
static void chamfer(float* d, int w, int h) {
  const float A = 1.f, B = 1.4142f;
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      float v = d[y * w + x];
      if (x > 0) v = min(v, d[y * w + x - 1] + A);
      if (y > 0) {
        v = min(v, d[(y - 1) * w + x] + A);
        if (x > 0) v = min(v, d[(y - 1) * w + x - 1] + B);
        if (x < w - 1) v = min(v, d[(y - 1) * w + x + 1] + B);
      }
      d[y * w + x] = v;
    }
  for (int y = h - 1; y >= 0; y--)
    for (int x = w - 1; x >= 0; x--) {
      float v = d[y * w + x];
      if (x < w - 1) v = min(v, d[y * w + x + 1] + A);
      if (y < h - 1) {
        v = min(v, d[(y + 1) * w + x] + A);
        if (x < w - 1) v = min(v, d[(y + 1) * w + x + 1] + B);
        if (x > 0) v = min(v, d[(y + 1) * w + x - 1] + B);
      }
      d[y * w + x] = v;
    }
}

EXPORT u8* map_raster(int w, int h, float lon0, float lat0, float lon1, float lat1, const float* rings, int mode) {
  int nRings = (int)rings[0];
  const float* lens = rings + 1;
  const float* pts = rings + 1 + nRings;
  int nEdges = 0;
  for (int r = 0; r < nRings; r++) nEdges += (int)lens[r];
  const int SUB = 4;
  int rows = h * SUB;
  float* E = (float*)halloc(sizeof(float) * (usize)nEdges * 4);
  int ne = 0;
  {
    const float* p = pts;
    for (int r = 0; r < nRings; r++) {
      int len = (int)lens[r];
      for (int k = 0; k < len; k++) {
        int k2 = (k + 1) % len;
        float ax = (p[k * 2] - lon0) / (lon1 - lon0) * w, ay = (lat1 - p[k * 2 + 1]) / (lat1 - lat0) * rows;
        float bx = (p[k2 * 2] - lon0) / (lon1 - lon0) * w, by = (lat1 - p[k2 * 2 + 1]) / (lat1 - lat0) * rows;
        if (ay == by) continue;
        if (fm::abs(p[k * 2] - p[k2 * 2]) > 180.f) continue;
        float* e = E + ne * 4;
        e[0] = ax; e[1] = ay; e[2] = bx; e[3] = by;
        ne++;
      }
      p += len * 2;
    }
  }
  const int BAND = 16;
  int nb = (rows + BAND - 1) / BAND;
  int* cnt = (int*)halloc(sizeof(int) * (usize)(nb + 1));
  auto bandRange = [&](const float* e, int& b0, int& b1) {
    float y0 = min(e[1], e[3]), y1 = max(e[1], e[3]);
    b0 = imax(0, (int)floor(y0) / BAND);
    b1 = imin(nb - 1, (int)floor(y1) / BAND);
  };
  for (int i = 0; i < ne; i++) {
    int b0, b1; bandRange(E + i * 4, b0, b1);
    for (int b = b0; b <= b1; b++) cnt[b + 1]++;
  }
  for (int b = 0; b < nb; b++) cnt[b + 1] += cnt[b];
  int* lists = (int*)halloc(sizeof(int) * (usize)(cnt[nb] + 1));
  int* fill = (int*)halloc(sizeof(int) * (usize)nb);
  for (int i = 0; i < ne; i++) {
    int b0, b1; bandRange(E + i * 4, b0, b1);
    for (int b = b0; b <= b1; b++) lists[cnt[b] + fill[b]++] = i;
  }
  float* cov = (float*)halloc(sizeof(float) * (usize)w * h);
  float* xs = (float*)halloc(sizeof(float) * 8192);
  for (int sr = 0; sr < rows; sr++) {
    float yc = sr + 0.5f;
    int b = sr / BAND, nx = 0;
    if (b >= nb) break;
    for (int q = cnt[b]; q < cnt[b + 1] && nx < 8192; q++) {
      const float* e = E + lists[q] * 4;
      float y0 = e[1], y1 = e[3];
      if ((yc >= y0 && yc < y1) || (yc >= y1 && yc < y0)) xs[nx++] = e[0] + (yc - y0) / (y1 - y0) * (e[2] - e[0]);
    }
    insertionSort(xs, nx);
    float* row = cov + (usize)(sr / SUB) * w;
    for (int k = 0; k + 1 < nx; k += 2) {
      float a = clamp(xs[k], 0.f, (float)w), bb = clamp(xs[k + 1], 0.f, (float)w);
      if (bb <= a) continue;
      int ia = (int)a, ib = (int)bb;
      if (ia == ib) { if (ia < w) row[ia] += (bb - a) / SUB; continue; }
      if (ia < w) row[ia] += (1.f - (a - ia)) / SUB;
      for (int x = ia + 1; x < ib && x < w; x++) row[x] += 1.f / SUB;
      if (ib < w) row[ib] += (bb - ib) / SUB;
    }
  }
  usize np = (usize)w * h;
  float* dLand = (float*)halloc(sizeof(float) * np);
  float* dSea = (float*)halloc(sizeof(float) * np);
  for (usize i = 0; i < np; i++) {
    bool land = cov[i] > 0.5f;
    dLand[i] = land ? 1e6f : 0.f;
    dSea[i] = land ? 0.f : 1e6f;
  }
  chamfer(dLand, w, h);
  chamfer(dSea, w, h);
  float degPerPx = (lon1 - lon0) / w;
  float* elev = (float*)halloc(sizeof(float) * np);
  float freq = mode == 0 ? 0.22f : 6.f;
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      usize i = (usize)y * w + x;
      if (cov[i] <= 0.f) continue;
      float lon = lon0 + (x + 0.5f) * degPerPx, lat = lat1 - (y + 0.5f) / h * (lat1 - lat0);
      float inland = smoothstep(0.f, mode == 0 ? 2.5f : 0.06f, dLand[i] * degPerPx);
      float e = nz::ridged2(lon * freq, lat * freq, mode == 0 ? 6 : 7, 1234) * 0.85f + 0.15f * nz::fbm2(lon * freq * 0.3f, lat * freq * 0.3f, 3, 55);
      if (mode == 1) e *= 0.5f + 0.9f * smoothstep(34.9f, 35.25f, lon) * (1.f - smoothstep(35.3f, 35.45f, lon)) + 0.6f * smoothstep(35.6f, 35.8f, lon);
      elev[i] = e * inland;
    }
  const C3 deep{0.020f, 0.075f, 0.17f}, midS{0.04f, 0.19f, 0.33f}, shallow{0.12f, 0.42f, 0.52f};
  const C3 sand{0.80f, 0.66f, 0.45f}, steppe{0.62f, 0.55f, 0.36f}, green{0.25f, 0.34f, 0.15f},
      forest{0.13f, 0.24f, 0.10f}, tundra{0.50f, 0.50f, 0.42f}, ice{0.93f, 0.95f, 0.97f}, rockc{0.48f, 0.40f, 0.31f};
  const C3 desertA{0.80f, 0.68f, 0.50f}, desertB{0.62f, 0.50f, 0.36f}, olive{0.47f, 0.47f, 0.30f}, saltc{0.90f, 0.88f, 0.80f};
  u8* img = (u8*)halloc(np * 4);
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      usize i = (usize)y * w + x;
      float lon = lon0 + (x + 0.5f) * degPerPx, lat = lat1 - (y + 0.5f) / h * (lat1 - lat0);
      float alat = fm::abs(lat);
      float off = dSea[i] * degPerPx;
      float shelf = exp(-off / (mode == 0 ? 1.2f : 0.03f));
      C3 sea = cmix(deep, midS, exp(-off / (mode == 0 ? 6.f : 0.25f)));
      sea = cmix(sea, shallow, shelf * 0.85f);
      float sn = nz::fbm2(lon * 0.8f, lat * 0.8f, 3, 31) * 0.04f;
      sea = {sea.r + sn, sea.g + sn, sea.b + sn};
      float ex = elev[i + (x < w - 1 ? 1 : 0)] - elev[i - (x > 0 ? 1 : 0)];
      float ey = elev[i + (y < h - 1 ? w : 0)] - elev[i - (y > 0 ? w : 0)];
      float relief = mode == 0 ? 7.f : 10.f;
      V3 nrm = normalize(v3(-ex * relief, -ey * relief, 1.f));
      float shade = saturate(dot(nrm, normalize(v3(-0.6f, -0.7f, 0.9f)))) * 1.15f;
      float e = elev[i];
      float inl = dLand[i] * degPerPx;
      C3 land;
      if (mode == 1) {
        // green coastal plain in the west, the dry Judean desert in the east
        float dry = smoothstep(35.0f, 35.3f, lon);
        land = cmix(olive, desertA, dry);
        land = cmix(land, desertB, smoothstep(0.35f, 0.75f, e) * 0.7f);
        land = cmix(land, saltc, (1.f - smoothstep(0.f, 0.012f, inl)) * dry * 0.6f);
      } else {
        float dry = exp(-((alat - 24.f) / 8.5f) * ((alat - 24.f) / 8.5f));
        if (lat > 0.f && lon > -18.f && lon < 62.f) dry = max(dry, exp(-((lat - 25.f) / 10.f) * ((lat - 25.f) / 10.f)));
        dry *= smoothstep(0.f, 4.f, inl) * 0.6f + 0.4f;
        dry = saturate(dry + 0.18f * nz::fbm2(lon * 0.2f, lat * 0.2f, 3, 8));
        land = cmix(green, steppe, smoothstep(0.25f, 0.55f, dry));
        land = cmix(land, sand, smoothstep(0.55f, 0.8f, dry));
        land = cmix(land, forest, smoothstep(12.f, 2.f, alat) * 0.8f + smoothstep(48.f, 58.f, alat) * smoothstep(70.f, 62.f, alat) * 0.7f);
        land = cmix(land, tundra, smoothstep(62.f, 70.f, alat));
        land = cmix(land, rockc, smoothstep(0.55f, 0.85f, e) * 0.6f);
        float icy = smoothstep(-58.f, -64.f, lat) + smoothstep(72.f, 76.f, lat);
        if (lat > 59.f && lon > -74.f && lon < -11.f) icy = max(icy, smoothstep(0.f, 1.2f, inl));
        land = cmix(land, ice, saturate(icy));
      }
      land = cmul(land, 0.55f + 0.6f * shade);
      C3 c = cmix(sea, land, saturate(cov[i]));
      u8* o = img + i * 4;
      o[0] = to8(c.r); o[1] = to8(c.g); o[2] = to8(c.b); o[3] = 255;
    }
  g_count = (int)np;
  return img;
}
