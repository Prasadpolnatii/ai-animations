// world.cpp — procedural generator for "The Antikythera Mechanism".
//
// Compiled to WebAssembly with clang (wasm32, freestanding — no libc, no
// Emscripten). Three.js only assembles the buffers this module produces:
//   * bronze gears with hand-cut triangular teeth, 4 spokes, square arbors
//   * the gear train: centres from meshing distances, ratios, tooth phasing
//   * the corroded Fragment A, with the great wheel's spokes showing through
//   * seabed, amphora profile and the scattered cargo of the wreck
//   * astronomy: Sun & Moon longitudes, the pin-and-slot lunar anomaly,
//     moon phase, and the 223-month Saros eclipse table for the back dial
//   * coastline rasteriser (globe + Aegean map) and material textures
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
EXPORT float duration() { return tl::DURATION; }
EXPORT float xfade() { return tl::XFADE; }
EXPORT float drive(float t) { return tl::drive_angle(t); }
EXPORT float scan_start() { return tl::SCAN_START; }
EXPORT float scan_end() { return tl::SCAN_END; }
EXPORT float assemble_end() { return tl::ASSEMBLE_END; }
EXPORT float totality() { return tl::TOTALITY; }

// ------------------------------------------------------------- helpers ----
static float lin(float c) { return pow(saturate(c), 2.2f); }
static u8 to8(float c) { return (u8)(saturate(c) * 255.f + 0.5f); }
struct C3 { float r, g, b; };
static C3 cmix(C3 a, C3 b, float t) { return {mix(a.r, b.r, t), mix(a.g, b.g, t), mix(a.b, b.b, t)}; }
static C3 cmul(C3 a, float s) { return {a.r * s, a.g * s, a.b * s}; }

static void accumulateNormals(const float* P, float* N, const u32* idx, int nIdx, usize nv) {
  for (usize i = 0; i < nv * 3; i++) N[i] = 0.f;
  for (int k = 0; k < nIdx; k += 3) {
    u32 t[3] = {idx[k], idx[k + 1], idx[k + 2]};
    V3 pa = v3(P[t[0] * 3], P[t[0] * 3 + 1], P[t[0] * 3 + 2]);
    V3 pb = v3(P[t[1] * 3], P[t[1] * 3 + 1], P[t[1] * 3 + 2]);
    V3 pc = v3(P[t[2] * 3], P[t[2] * 3 + 1], P[t[2] * 3 + 2]);
    V3 f = cross(pb - pa, pc - pa);
    for (int m = 0; m < 3; m++) { N[t[m] * 3] += f.x; N[t[m] * 3 + 1] += f.y; N[t[m] * 3 + 2] += f.z; }
  }
  for (usize v = 0; v < nv; v++) {
    V3 q = normalize(v3(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]));
    N[v * 3] = q.x; N[v * 3 + 1] = q.y; N[v * 3 + 2] = q.z;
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

// ================================================================== GEARS ===
// Triangle soup with flat normals. Every face is oriented by a "hint" vector
// that points out of the solid, so winding never needs to be hand-checked.
struct Soup {
  float* v;  // interleaved px py pz nx ny nz u v
  int n, cap;
  float R;   // for planar UVs
  void vert(V3 p, V3 nr) {
    if (n >= cap) return;
    float* o = v + (usize)n * 8;
    o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = nr.x; o[4] = nr.y; o[5] = nr.z;
    o[6] = p.x / (2.f * R) + 0.5f; o[7] = p.y / (2.f * R) + 0.5f;
    n++;
  }
  void tri(V3 a, V3 b, V3 c, V3 hint) {
    V3 nr = cross(b - a, c - a);
    if (dot(nr, hint) < 0.f) { V3 t = b; b = c; c = t; nr = nr * -1.f; }
    nr = normalize(nr);
    vert(a, nr); vert(b, nr); vert(c, nr);
  }
  void quad(V3 a, V3 b, V3 c, V3 d, V3 hint) { tri(a, b, c, hint); tri(a, c, d, hint); }
  void box(V3 c, V3 ax, V3 ay, V3 az) {  // centre + half-axes
    V3 s[8];
    for (int i = 0; i < 8; i++) s[i] = c + ax * (i & 1 ? 1.f : -1.f) + ay * (i & 2 ? 1.f : -1.f) + az * (i & 4 ? 1.f : -1.f);
    quad(s[1], s[3], s[7], s[5], ax); quad(s[0], s[2], s[6], s[4], ax * -1.f);
    quad(s[2], s[3], s[7], s[6], ay); quad(s[0], s[1], s[5], s[4], ay * -1.f);
    quad(s[4], s[5], s[7], s[6], az); quad(s[0], s[1], s[3], s[2], az * -1.f);
  }
};

static V3 polar(float r, float a, float z) { return v3(r * cos(a), r * sin(a), z); }

// returns [vertexCount, then vertexCount * 8 interleaved floats]
EXPORT float* gear_mesh(int T, float module, float thick, int seed) {
  const float R = module * T * 0.5f, rRoot = R - 1.15f * module, rTip = R + module;
  float rim = max(2.4f * module, 0.075f * R);
  float rIn = rRoot - rim;
  float rHub = max(0.17f * R, 2.6f * module);
  bool solid = T < 30 || rIn - rHub < 5.f * module;
  float rWeb = solid ? rHub : rIn;
  const int P = T * 3;  // contour points: root, tip-a, tip-b per tooth
  usize cap = (usize)P * 24 + 4096 * 6;
  Soup s{(float*)halloc(sizeof(float) * (cap * 8 + 1)) + 1, 0, (int)cap, R};
  nz::Rng rng((u32)seed);
  // hand-cut irregularity
  float* ang = (float*)halloc(sizeof(float) * P);
  float* rad = (float*)halloc(sizeof(float) * P);
  for (int k = 0; k < T; k++) {
    float step = TAU / T, jit = rng.range(-0.06f, 0.06f) * step;
    float tipR = rTip * (1.f + rng.range(-0.012f, 0.008f));
    ang[k * 3] = (k - 0.5f) * step;          rad[k * 3] = rRoot;
    ang[k * 3 + 1] = (k - 0.06f) * step + jit; rad[k * 3 + 1] = tipR;
    ang[k * 3 + 2] = (k + 0.06f) * step + jit; rad[k * 3 + 2] = tipR;
  }
  const float h = thick * 0.5f;
  const V3 up{0, 0, 1}, dn{0, 0, -1};
  for (int k = 0; k < P; k++) {
    int k2 = (k + 1) % P;
    float a0 = ang[k], a1 = k2 ? ang[k2] : ang[0] + TAU;
    V3 o0t = polar(rad[k], a0, h), o1t = polar(rad[k2], a1, h), o0b = polar(rad[k], a0, -h), o1b = polar(rad[k2], a1, -h);
    V3 i0t = polar(rWeb, a0, h), i1t = polar(rWeb, a1, h), i0b = polar(rWeb, a0, -h), i1b = polar(rWeb, a1, -h);
    s.tri(i0t, o0t, o1t, up); s.tri(i0t, o1t, i1t, up);
    s.tri(i0b, o0b, o1b, dn); s.tri(i0b, o1b, i1b, dn);
    V3 mid = normalize(polar(1.f, (a0 + a1) * 0.5f, 0.f));
    // outer (tooth flank) wall: hint = outward normal of the flank in the plane
    V3 e = o1t - o0t;
    V3 outN = normalize(v3(e.y, -e.x, 0.f));
    if (dot(outN, mid) < 0.f) outN = outN * -1.f;
    s.quad(o0t, o1t, o1b, o0b, outN);
    if (!solid) s.quad(i0t, i1t, i1b, i0b, mid * -1.f);
  }
  // hub with a square arbor hole, slightly proud of the web
  const int HS = 32;
  float hh = h * 1.6f, hole = rHub * 0.36f;
  for (int k = 0; k < HS; k++) {
    float a0 = TAU * k / HS, a1 = TAU * (k + 1) / HS;
    auto sq = [&](float a) { return hole / max(abs(cos(a)), abs(sin(a))); };
    V3 h0t = polar(sq(a0), a0, hh), h1t = polar(sq(a1), a1, hh), h0b = polar(sq(a0), a0, -hh), h1b = polar(sq(a1), a1, -hh);
    V3 r0t = polar(rHub, a0, hh), r1t = polar(rHub, a1, hh), r0b = polar(rHub, a0, -hh), r1b = polar(rHub, a1, -hh);
    s.tri(h0t, r0t, r1t, up); s.tri(h0t, r1t, h1t, up);
    s.tri(h0b, r0b, r1b, dn); s.tri(h0b, r1b, h1b, dn);
    V3 mid = polar(1.f, (a0 + a1) * 0.5f, 0.f);
    s.quad(r0t, r1t, r1b, r0b, mid);
    s.quad(h0t, h1t, h1b, h0b, mid * -1.f);
  }
  // four spokes (the Antikythera wheels are crossed)
  if (!solid) {
    float w = max(0.085f * R, 1.8f * module);
    float a0 = rng.range(0.f, PI * 0.5f);
    for (int k = 0; k < 4; k++) {
      float a = a0 + k * PI * 0.5f;
      V3 dir = polar(1.f, a, 0.f), side = polar(1.f, a + PI * 0.5f, 0.f);
      float r0 = rHub * 0.9f, r1 = rIn + rim * 0.3f;
      s.box(dir * ((r0 + r1) * 0.5f), dir * ((r1 - r0) * 0.5f), side * (w * 0.5f), v3(0, 0, h * 0.92f));
    }
  }
  float* out = s.v - 1;
  out[0] = (float)s.n;
  g_count = s.n;
  return out;
}

// ------------------------------------------------------------ gear train ----
// A plausible-looking reconstruction: four layers behind and in front of the
// great wheel. Centres follow from the meshing distances.
struct GearDef { int T, parent; int coax; float phiDeg, z; };
static const float MODULE = 0.0052f;
static const GearDef TRAIN[] = {
    {224, -1, 0, 0.f, 0.000f},  // 0  great wheel (one turn = one year)
    {48, 0, 1, 0.f, 0.050f},    // 1
    {24, 1, 0, 20.f, 0.050f},   // 2
    {64, 2, 1, 0.f, 0.100f},    // 3
    {38, 3, 0, -40.f, 0.100f},  // 4
    {127, 4, 1, 0.f, 0.150f},   // 5
    {32, 5, 0, 200.f, 0.150f},  // 6
    {32, 6, 1, 0.f, 0.200f},    // 7
    {50, 7, 0, 150.f, 0.200f},  // 8
    {96, 0, 1, 0.f, -0.050f},   // 9
    {15, 9, 0, -100.f, -0.050f},// 10
    {53, 10, 1, 0.f, -0.100f},  // 11
    {27, 11, 0, -80.f, -0.100f},// 12
    {223, 12, 1, 0.f, -0.150f}, // 13 the big back wheel
    {60, 13, 0, -30.f, -0.150f},// 14
    {20, 14, 1, 0.f, -0.200f},  // 15
    {60, 15, 0, -150.f, -0.200f},// 16
    {38, 0, 0, 110.f, 0.000f},  // 17
    {60, 17, 1, 0.f, -0.050f},  // 18
    {30, 18, 0, 60.f, -0.050f}, // 19
    {54, 0, 0, 170.f, 0.000f},  // 20
    {45, 20, 1, 0.f, 0.050f},   // 21
    {22, 21, 0, -110.f, 0.050f},// 22
};
static const int NTRAIN = sizeof(TRAIN) / sizeof(TRAIN[0]);
// per gear: x, y, z, R, T, thick, ratio, offset, module, parent
EXPORT float* train() {
  float* out = (float*)halloc(sizeof(float) * NTRAIN * 10);
  for (int i = 0; i < NTRAIN; i++) {
    const GearDef& g = TRAIN[i];
    float* o = out + i * 10;
    float R = MODULE * g.T * 0.5f;
    float x = 0.f, y = 0.12f, ratio = 1.f, off = 0.f;
    if (g.parent >= 0) {
      const float* p = out + g.parent * 10;
      if (g.coax) { x = p[0]; y = p[1]; ratio = p[6]; off = p[7] + 0.3f * i; }
      else {
        float phi = g.phiDeg * PI / 180.f, Tp = p[4], Tc = (float)g.T, d = p[3] + R;
        x = p[0] + d * cos(phi); y = p[1] + d * sin(phi);
        ratio = -p[6] * Tp / Tc;
        // teeth interlock: a tooth of the parent at phi meets a gap of the child
        off = phi + PI - PI / Tc + (phi - p[7]) * Tp / Tc;
      }
    }
    o[0] = x; o[1] = y; o[2] = g.z; o[3] = R; o[4] = (float)g.T;
    o[5] = g.T > 150 ? 0.022f : 0.018f;
    o[6] = ratio; o[7] = off; o[8] = MODULE; o[9] = (float)g.parent;
  }
  g_count = NTRAIN;
  return out;
}

// ============================================================= FRAGMENT A ===
// A corroded, flattened lump; the great wheel's rim and spokes show through.
// Layout: pos[nv*3] | nor[nv*3] | col[nv*3]; indices via last_indices()
EXPORT float* fragment_mesh(int nu, int nvv, int seed) {
  usize nv = (usize)nu * nvv;
  float* buf = (float*)halloc(sizeof(float) * nv * 9);
  float *P = buf, *N = buf + nv * 3, *C = buf + nv * 6;
  const C3 patina{0.22f, 0.33f, 0.25f}, rust{0.36f, 0.27f, 0.16f}, crust{0.62f, 0.60f, 0.50f}, bronze{0.52f, 0.38f, 0.19f};
  const float gx = 0.06f, gy = 0.02f, gR = 0.56f;  // embedded great wheel
  for (int j = 0; j < nvv; j++)
    for (int i = 0; i < nu; i++) {
      float th = TAU * i / nu, ph = PI * j / (nvv - 1);
      float sx = sin(ph) * cos(th), sy = sin(ph) * sin(th), sz = cos(ph);
      // outline: broken, irregular
      float outline = 1.f + 0.22f * nz::fbm2(cos(th) * 1.4f + 3.f, sin(th) * 1.4f, 4, (u32)seed) +
                      0.06f * nz::fbm2(cos(th) * 6.f, sin(th) * 6.f, 3, (u32)seed + 9);
      float x = 0.98f * outline * sx, y = 0.80f * outline * sy;
      float zs = (sz > 0.f ? 1.f : -1.f);
      float face = pow(abs(sz), 0.35f);  // flat faces, rounded edges
      float z = 0.15f * zs * face * (1.f + 0.25f * nz::fbm2(x * 2.f, y * 2.f, 3, (u32)seed + 4));
      float emb = 0.f;
      if (sz > 0.3f) {
        float dx = x - gx, dy = y - gy, r = sqrt(dx * dx + dy * dy), a = atan2(dy, dx);
        float ring = smoothstep(gR - 0.1f, gR - 0.08f, r) * (1.f - smoothstep(gR - 0.01f, gR + 0.01f, r));
        float sp = 0.f;
        for (int k = 0; k < 4; k++) {
          float sa = 0.35f + k * PI * 0.5f;
          float across = abs(dx * sin(sa) - dy * cos(sa)), along = dx * cos(sa) + dy * sin(sa);
          sp = max(sp, (1.f - smoothstep(0.03f, 0.045f, across)) * smoothstep(0.08f, 0.1f, along) * (1.f - smoothstep(gR - 0.1f, gR - 0.08f, along)));
        }
        float hub = 1.f - smoothstep(0.08f, 0.1f, r);
        float teeth = (1.f - smoothstep(0.f, 0.02f, abs(r - gR - 0.012f))) * (0.5f + 0.5f * sin(a * 112.f));
        emb = (ring + sp + hub) * 0.022f + teeth * 0.01f;
        emb *= smoothstep(0.3f, 0.6f, sz) * (0.55f + 0.45f * nz::fbm2(x * 3.f, y * 3.f, 3, 61));  // partly eaten away
      }
      float corr = 0.018f * nz::fbm3(x * 7.f, y * 7.f, z * 7.f, 4, (u32)seed + 2) +
                   0.012f * nz::ridged2(x * 14.f + z, y * 14.f, 3, (u32)seed + 3);
      V3 n0 = normalize(v3(sx, sy, sz * 3.f));
      V3 p = v3(x, y, z) + v3(0, 0, emb * zs) + n0 * corr;
      usize v = (usize)j * nu + i;
      P[v * 3] = p.x; P[v * 3 + 1] = p.y; P[v * 3 + 2] = p.z;
      float m = nz::fbm3(x * 4.f, y * 4.f, z * 4.f, 5, (u32)seed + 7) * 0.5f + 0.5f;
      C3 c = cmix(rust, patina, smoothstep(0.35f, 0.6f, m));
      c = cmix(c, crust, smoothstep(0.62f, 0.8f, m) * 0.8f);
      c = cmix(c, bronze, saturate(emb * 40.f) * 0.55f);
      c = cmul(c, 0.8f + 0.35f * saturate(0.5f + corr * 30.f));
      C[v * 3] = lin(c.r); C[v * 3 + 1] = lin(c.g); C[v * 3 + 2] = lin(c.b);
    }
  u32* idx = gridIndices(nu, nvv, true);
  accumulateNormals(P, N, idx, g_idxCount, nv);
  g_count = (int)nv;
  return buf;
}

// ================================================================== WRECK ===
static float seabedHeight(float x, float z) {
  float slope = -0.06f * z - 0.02f * x;
  float rocks = smoothstep(0.55f, 0.85f, nz::fbm2(x * 0.06f, z * 0.06f, 4, 31) * 0.5f + 0.5f) *
                nz::ridged2(x * 0.15f, z * 0.15f, 5, 32) * 3.5f;
  float warp = nz::fbm2(x * 0.08f, z * 0.08f, 3, 33) * 6.f;
  float ripples = 0.07f * sin(x * 2.2f + warp) * (0.6f + 0.4f * nz::noise2(x * 0.2f, z * 0.2f, 34));
  float mound = 0.6f * exp(-(x * x) / 60.f - (z * z) / 300.f);  // the buried hull
  return slope + rocks + ripples + mound + 0.5f * nz::fbm2(x * 0.03f, z * 0.03f, 3, 35);
}
EXPORT float seabed_height(float x, float z) { return seabedHeight(x, z); }

// pos | nor | col, indices via last_indices()
EXPORT float* seabed_mesh(int n, float size) {
  usize nv = (usize)n * n;
  float* buf = (float*)halloc(sizeof(float) * nv * 9);
  float *P = buf, *N = buf + nv * 3, *C = buf + nv * 6;
  const C3 sand{0.66f, 0.62f, 0.50f}, rock{0.33f, 0.34f, 0.29f}, weed{0.25f, 0.33f, 0.21f};
  float cell = size / (n - 1);
  for (int j = 0; j < n; j++)
    for (int i = 0; i < n; i++) {
      usize v = (usize)j * n + i;
      float x = -size * 0.5f + i * cell, z = -size * 0.5f + j * cell, h = seabedHeight(x, z);
      float e = cell * 0.5f;
      V3 nr = normalize(v3(seabedHeight(x - e, z) - seabedHeight(x + e, z), 2.f * e, seabedHeight(x, z - e) - seabedHeight(x, z + e)));
      P[v * 3] = x; P[v * 3 + 1] = h; P[v * 3 + 2] = z;
      N[v * 3] = nr.x; N[v * 3 + 1] = nr.y; N[v * 3 + 2] = nr.z;
      float rk = smoothstep(0.15f, 0.45f, 1.f - nr.y) + smoothstep(0.6f, 1.6f, h - (-0.06f * z - 0.02f * x));
      float m = nz::fbm2(x * 0.4f, z * 0.4f, 4, 36) * 0.5f + 0.5f;
      C3 c = cmix(sand, rock, saturate(rk));
      c = cmix(c, weed, saturate(rk) * smoothstep(0.5f, 0.75f, m) * 0.8f);
      c = cmul(c, 0.82f + 0.3f * m);
      C[v * 3] = lin(c.r); C[v * 3 + 1] = lin(c.g); C[v * 3 + 2] = lin(c.b);
    }
  gridIndices(n, n, false);
  g_count = (int)nv;
  return buf;
}

// classic transport amphora: (radius, height) pairs, base toe to rim
EXPORT float* amphora_profile(int n) {
  float* out = (float*)halloc(sizeof(float) * (usize)n * 2);
  for (int i = 0; i < n; i++) {
    float t = (float)i / (n - 1);  // 0 toe .. 1 rim
    float y = t * 1.0f;
    float r;
    if (t < 0.08f) r = mix(0.015f, 0.05f, t / 0.08f);                      // toe
    else if (t < 0.62f) r = 0.05f + 0.13f * sin((t - 0.08f) / 0.54f * PI * 0.62f); // belly
    else if (t < 0.7f) r = mix(0.155f, 0.07f, smoothstep(0.62f, 0.7f, t));   // shoulder
    else if (t < 0.95f) r = 0.055f;                                           // neck
    else r = 0.07f;                                                           // rim
    out[i * 2] = r; out[i * 2 + 1] = y;
  }
  g_count = n;
  return out;
}

// Cargo of the wreck. 8 floats per item: type, x, y, z, rx, ry, rz, scale
// type 0 amphora, 1 hull rib, 2 marble statue, 3 bronze statue, 4 the lump
EXPORT float* wreck_items(int seed) {
  const int MAXI = 400;
  float* out = (float*)halloc(sizeof(float) * MAXI * 8);
  nz::Rng rng((u32)seed);
  int n = 0;
  auto put = [&](int type, float x, float z, float yOff, float rx, float ry, float rz, float sc) {
    if (n >= MAXI) return;
    float* o = out + n * 8;
    o[0] = (float)type; o[1] = x; o[2] = seabedHeight(x, z) + yOff; o[3] = z;
    o[4] = rx; o[5] = ry; o[6] = rz; o[7] = sc;
    n++;
  };
  // hull ribs along the ship's axis (z), half buried
  for (int k = 0; k < 15; k++) {
    float z = -12.f + k * 1.6f + rng.range(-0.2f, 0.2f);
    put(1, rng.range(-0.3f, 0.3f), z, -0.35f, rng.range(-0.08f, 0.08f), rng.range(-0.1f, 0.1f), rng.range(-0.15f, 0.15f), rng.range(0.85f, 1.1f));
  }
  // amphorae spilled in clusters over and around the hull
  for (int k = 0; k < 120; k++) {
    float cz = rng.range(-16.f, 3.5f), spread = 2.2f + 2.f * smoothstep(-6.f, -16.f, cz);
    float x = rng.range(-spread, spread) * (0.4f + 0.6f * rng.next()), z = cz + rng.range(-1.f, 1.f);
    bool standing = rng.next() < 0.12f;
    float lie = standing ? rng.range(-0.25f, 0.25f) : PI * 0.5f + rng.range(-0.35f, 0.35f);
    put(0, x, z, standing ? -0.25f : rng.range(0.02f, 0.1f), lie, rng.range(0.f, TAU), rng.range(-0.3f, 0.3f), rng.range(0.85f, 1.1f));
  }
  // "bodies" on the seabed: marble and bronze statues lying among the cargo
  put(2, -1.4f, 4.6f, 0.12f, 0.f, 0.5f, 0.f, 1.f);
  put(2, 1.6f, 5.6f, 0.12f, 0.f, -2.4f, 0.f, 0.95f);
  put(3, 2.9f, 3.4f, 0.1f, 0.f, 2.6f, 0.f, 1.f);
  put(2, -3.0f, 1.2f, 0.12f, 0.f, 1.4f, 0.f, 1.05f);
  // the corroded lump that held the mechanism
  put(4, 0.9f, 8.6f, 0.06f, 0.25f, 0.8f, 0.1f, 0.22f);
  g_count = n;
  return out;
}

// =============================================================== ASTRONOMY ===
// Inputs: drive angle D of the great wheel (one turn = one year).
// Out: 0 sun longitude, 1 moon longitude (with pin-and-slot anomaly),
//      2 moon phase angle, 3 synodic months elapsed, 4 saros pointer angle,
//      5 saros pointer radius (0..1 across the four-turn spiral)
static const float PIN_SLOT_E = 0.11f;  // pin offset / pin radius -> ~6.3 deg max
EXPORT float* sky_eval(float D) {
  float* o = (float*)halloc(sizeof(float) * 8);
  float years = D / TAU;
  float sun = D + 0.4f;
  float meanMoon = 1.1f + TAU * years * (254.f / 19.f);        // Metonic: 254 sidereal months / 19 y
  float M = 2.3f + TAU * years * (365.2422f / 27.5545f);       // lunar anomaly
  // pin-and-slot: second wheel turns at a varying rate around an offset axis
  M -= TAU * floor(M / TAU + 0.5f);
  float anomaly = atan2(sin(M), cos(M) - PIN_SLOT_E) - M;
  anomaly -= TAU * floor(anomaly / TAU + 0.5f);
  float moon = meanMoon + anomaly;
  float months = years * (235.f / 19.f);                       // Metonic: 235 synodic months / 19 y
  float sar = months - floor(months / 223.f) * 223.f;
  o[0] = sun; o[1] = moon; o[2] = moon - sun; o[3] = months;
  o[4] = sar / 223.f * 4.f * TAU;                              // four turns per Saros
  o[5] = sar / 223.f;
  return o;
}

// Eclipse table for one Saros (223 lunations): a syzygy is eclipse-capable
// when the Moon is close to a node of its orbit. 0 none, 1 solar (H, Helios),
// 2 lunar (Sigma, Selene), 3 both in the same month cell.
EXPORT u8* saros_glyphs() {
  u8* g = (u8*)halloc(224);
  const float syn = 29.530589f, drac = 27.212221f;
  for (int m = 0; m < 223; m++) {
    u8 code = 0;
    for (int half = 0; half < 2; half++) {
      float days = (m + 0.5f * half) * syn;
      float F = fract(0.02f + days / drac) * TAU;   // argument of latitude
      float dist = min(fm::abs(sin(F * 0.5f)), fm::abs(cos(F * 0.5f)));  // near a node?
      float limit = half == 0 ? 0.17f : 0.11f;      // solar limits are wider than lunar
      if (dist < limit) code |= (half == 0 ? 1 : 2);
    }
    g[m] = code;
  }
  g_count = 223;
  return g;
}

// =============================================================== TEXTURES ===
// kind 0: wood (case), 1: bronze plate with patina, 2: marble
EXPORT u8* texture(int w, int h, int seed, int kind) {
  u8* px = (u8*)halloc((usize)w * h * 4);
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      float u = (float)i / w, v = (float)j / h;
      C3 c;
      if (kind == 0) {
        float warp = nz::fbm2(u * 3.f, v * 0.6f, 4, (u32)seed) * 2.2f;
        float ring = fract((u * 9.f + warp) * 2.f);
        float g = smoothstep(0.f, 0.15f, ring) * (1.f - smoothstep(0.55f, 1.f, ring));
        c = cmix(C3{0.25f, 0.14f, 0.07f}, C3{0.47f, 0.30f, 0.16f}, g);
        float fiber = nz::noise2(u * 300.f, v * 8.f, (u32)seed + 1) * 0.06f;
        c = {c.r + fiber, c.g + fiber * 0.8f, c.b + fiber * 0.5f};
      } else if (kind == 1) {
        float brush = nz::noise2(u * 600.f, v * 30.f, (u32)seed) * 0.018f;
        float m = nz::fbm2(u * 7.f, v * 7.f, 5, (u32)seed + 3) * 0.5f + 0.5f;
        c = cmix(C3{0.70f, 0.52f, 0.30f}, C3{0.55f, 0.40f, 0.22f}, m);
        float pat = smoothstep(0.62f, 0.8f, nz::fbm2(u * 4.f + 7.f, v * 4.f, 5, (u32)seed + 5) * 0.5f + 0.5f);
        c = cmix(c, C3{0.30f, 0.44f, 0.36f}, pat * 0.85f);
        c = {c.r + brush, c.g + brush, c.b + brush};
      } else {
        float vein = nz::ridged2(u * 3.f + nz::fbm2(u * 2.f, v * 2.f, 4, (u32)seed) * 1.5f, v * 3.f, 5, (u32)seed + 1);
        c = cmix(C3{0.86f, 0.84f, 0.79f}, C3{0.62f, 0.62f, 0.60f}, smoothstep(0.75f, 0.95f, vein) * 0.7f);
        float stain = smoothstep(0.55f, 0.8f, nz::fbm2(u * 5.f, v * 5.f, 4, (u32)seed + 8) * 0.5f + 0.5f);
        c = cmix(c, C3{0.45f, 0.50f, 0.38f}, stain * 0.5f);  // sea growth
      }
      u8* o = px + ((usize)j * w + i) * 4;
      o[0] = to8(c.r); o[1] = to8(c.g); o[2] = to8(c.b); o[3] = 255;
    }
  return px;
}

// =================================================================== MAPS ===
// Rasterise Natural Earth land polygons into an equirectangular image.
// rings layout: [nRings, len_0 .. len_{n-1}, lon,lat, lon,lat, ...]
// mode 0: whole globe (biomes, ice caps); mode 1: regional close-up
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
        if (fm::abs(p[k * 2] - p[k2 * 2]) > 180.f) continue;  // antimeridian wrap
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
  float freq = mode == 0 ? 0.22f : 1.6f;
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      usize i = (usize)y * w + x;
      if (cov[i] <= 0.f) continue;
      float lon = lon0 + (x + 0.5f) * degPerPx, lat = lat1 - (y + 0.5f) / h * (lat1 - lat0);
      float inland = smoothstep(0.f, mode == 0 ? 2.5f : 0.25f, dLand[i] * degPerPx);
      elev[i] = (nz::ridged2(lon * freq, lat * freq, mode == 0 ? 6 : 7, 1234) * 0.85f +
                 0.15f * nz::fbm2(lon * freq * 0.3f, lat * freq * 0.3f, 3, 55)) * inland;
    }
  const C3 deep{0.020f, 0.075f, 0.17f}, midS{0.04f, 0.19f, 0.33f}, shallow{0.12f, 0.42f, 0.52f};
  const C3 sand{0.80f, 0.66f, 0.45f}, steppe{0.62f, 0.55f, 0.36f}, green{0.25f, 0.34f, 0.15f},
      forest{0.13f, 0.24f, 0.10f}, tundra{0.50f, 0.50f, 0.42f}, ice{0.93f, 0.95f, 0.97f}, rockc{0.48f, 0.40f, 0.31f},
      med{0.55f, 0.50f, 0.32f};
  u8* img = (u8*)halloc(np * 4);
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      usize i = (usize)y * w + x;
      float lon = lon0 + (x + 0.5f) * degPerPx, lat = lat1 - (y + 0.5f) / h * (lat1 - lat0);
      float alat = fm::abs(lat);
      float off = dSea[i] * degPerPx;
      float shelf = exp(-off / (mode == 0 ? 1.2f : 0.12f));
      C3 sea = cmix(deep, midS, exp(-off / (mode == 0 ? 6.f : 0.9f)));
      sea = cmix(sea, shallow, shelf * 0.85f);
      float sn = nz::fbm2(lon * 0.8f, lat * 0.8f, 3, 31) * 0.04f;
      sea = {sea.r + sn, sea.g + sn, sea.b + sn};
      float ex = elev[i + (x < w - 1 ? 1 : 0)] - elev[i - (x > 0 ? 1 : 0)];
      float ey = elev[i + (y < h - 1 ? w : 0)] - elev[i - (y > 0 ? w : 0)];
      float relief = mode == 0 ? 7.f : 9.f;
      V3 nrm = normalize(v3(-ex * relief, -ey * relief, 1.f));
      float shade = saturate(dot(nrm, normalize(v3(-0.6f, -0.7f, 0.9f)))) * 1.15f;
      float e = elev[i];
      float inl = dLand[i] * degPerPx;
      float dry = exp(-((alat - 24.f) / 8.5f) * ((alat - 24.f) / 8.5f));
      if (lat > 0.f && lon > -18.f && lon < 62.f) dry = max(dry, exp(-((lat - 25.f) / 10.f) * ((lat - 25.f) / 10.f)));
      dry *= smoothstep(0.f, mode == 0 ? 4.f : 1.f, inl) * 0.6f + 0.4f;
      dry = saturate(dry + 0.18f * nz::fbm2(lon * 0.2f, lat * 0.2f, 3, 8));
      C3 land;
      if (mode == 1) {
        land = cmix(green, med, 0.55f + 0.3f * nz::fbm2(lon * 1.2f, lat * 1.2f, 4, 17));
        land = cmix(land, rockc, smoothstep(0.35f, 0.75f, e));
      } else {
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
