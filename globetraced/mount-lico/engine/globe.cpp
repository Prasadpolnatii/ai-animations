// GlobeTraced renderer: one continuous camera from space to 3D terrain, on the CPU, at any resolution.
// Real data only for the land: NASA Blue Marble + Sentinel-2 (colour), Copernicus DEM (height), VIIRS (clouds).
// Procedural detail is added below the 10 m pixel: tree crowns, rock grain.
//   globe RAWDIR FRAMES.txt W H SPP OUTPATTERN(%05d.ppm or "-" for raw rgb on stdout) [first last]
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <omp.h>
using namespace std;
typedef double D;
struct V { D x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, D s) { return {a.x * s, a.y * s, a.z * s}; }
static inline D dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline V norm(V a) { return a * (1 / sqrt(dot(a, a))); }
static inline V mix3(V a, V b, D t) { return a * (1 - t) + b * t; }
struct C { float r, g, b; };
static inline C operator+(C a, C b) { return {a.r + b.r, a.g + b.g, a.b + b.b}; }
static inline C operator*(C a, float s) { return {a.r * s, a.g * s, a.b * s}; }
static inline C operator*(C a, C b) { return {a.r * b.r, a.g * b.g, a.b * b.b}; }
static inline C mix(C a, C b, float t) { return a * (1 - t) + b * t; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float cl(float x, float a = 0, float b = 1) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }

const D R = 6371000, LAT = -15.79083 * M_PI / 180, LON = 37.36278 * M_PI / 180;
static float LUT[256];
static string dir;
template <class T> vector<T> load(const string& f, size_t n) {
  vector<T> v(n); FILE* p = fopen((dir + "/" + f).c_str(), "rb");
  if (!p || fread(v.data(), sizeof(T), n, p) != n) { fprintf(stderr, "cannot read %s\n", f.c_str()); exit(1); }
  fclose(p); return v;
}
// ---- textures with mip levels
struct Tex {
  struct L { int n; vector<unsigned char> d; }; vector<L> m; int ch;
  void init(const string& f, int n, int c) {
    ch = c; m.push_back({n, load<unsigned char>(f, (size_t)n * n * c)});
    while (m.back().n > 8) { L& a = m.back(); L b; b.n = a.n / 2; b.d.resize((size_t)b.n * b.n * c);
      for (int y = 0; y < b.n; y++) for (int x = 0; x < b.n; x++) for (int k = 0; k < c; k++) {
        size_t i = ((size_t)2 * y * a.n + 2 * x) * c + k;
        b.d[((size_t)y * b.n + x) * c + k] = (a.d[i] + a.d[i + c] + a.d[i + (size_t)a.n * c] + a.d[i + (size_t)a.n * c + c] + 2) / 4; }
      m.push_back(move(b)); }
  }
  inline C bil(const L& l, D u, D v, bool wrap) const {
    float x = u * l.n - .5, y = v * l.n - .5; int i = floor(x), j = floor(y); float fx = x - i, fy = y - j;
    // smoother than bilinear when magnified: hides the texel diamond pattern
    fx = fx * fx * (3 - 2 * fx) * .5f + fx * .5f; fy = fy * fy * (3 - 2 * fy) * .5f + fy * .5f;
    int i1 = i + 1, j1 = min(max(j + 1, 0), l.n - 1); j = min(max(j, 0), l.n - 1);
    if (wrap) { i = (i % l.n + l.n) % l.n; i1 = (i1 % l.n + l.n) % l.n; } else { i = min(max(i, 0), l.n - 1); i1 = min(max(i1, 0), l.n - 1); }
    float o[3] = {0, 0, 0}; const unsigned char *a = &l.d[((size_t)j * l.n + i) * ch], *b = &l.d[((size_t)j * l.n + i1) * ch], *c = &l.d[((size_t)j1 * l.n + i) * ch], *d = &l.d[((size_t)j1 * l.n + i1) * ch];
    for (int k = 0; k < ch; k++) {
      if (ch == 1) o[k] = ((a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy) / 255;
      else o[k] = (LUT[a[k]] * (1 - fx) + LUT[b[k]] * fx) * (1 - fy) + (LUT[c[k]] * (1 - fx) + LUT[d[k]] * fx) * fy; }
    return {o[0], o[1], o[2]};
  }
  // texels = size of the pixel footprint, in level-0 texels
  C get(D u, D v, float texels, bool wrap = false) const {
    float l = cl(log2f(max(texels, 1e-3f)), 0, m.size() - 1.001f); int i = l; float f = l - i;
    C a = bil(m[i], u, v, wrap); return f < .02f ? a : mix(a, bil(m[i + 1], u, v, wrap), f);
  }
};
struct Grid { int n; D half; vector<float> d;   // north-up, local metres
  float at(D x, D y) const { float u = (x + half) / (2 * half) * n - .5f, v = (half - y) / (2 * half) * n - .5f; u = cl(u, 0, n - 1.001f); v = cl(v, 0, n - 1.001f);
    int i = u, j = v; float a = u - i, b = v - j; const float* p = &d[(size_t)j * n + i]; return (p[0] * (1 - a) + p[1] * a) * (1 - b) + (p[n] * (1 - a) + p[n + 1] * a) * b; } };
struct Win { D x, y, w; };
static Tex TG, T8, T10, T12, TN, TCL, TTXT; static Win W8, W10, W12; static Grid DN, DW, RIM; static vector<float> MOZ; const int MZ = 2560;
// ---- noise
static inline float h2(int x, int y) { unsigned n = x * 374761393u + y * 668265263u; n = (n ^ (n >> 13)) * 1274126177u; return ((n ^ (n >> 16)) & 0xffffff) / 16777216.f; }
static inline float vn(D x, D y) { int i = floor(x), j = floor(y); float a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; }
static float fbm(D x, D y, int o) { float s = 0, a = .5; for (int i = 0; i < o; i++) { s += a * vn(x, y); D t = x * 1.6 + y * 1.2; y = -x * 1.2 + y * 1.6; x = t; a *= .5; } return s; }
// streaks: octaves keep their direction, so a stretched pattern stays vertical
static float fbs(D x, D y, int o) { float s = 0, a = .5; for (int i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= .5; } return s; }
// ---- tree crowns: a 1 km tile that repeats
const int CN = 2048; const D CT = 820; static vector<float> CH, CI;
static void crowns() {
  CH.assign(CN * CN, 0); CI.assign(CN * CN, 0); srand(7); const int G = 92; const float cs = CN / (float)G;
  for (int gy = 0; gy < G; gy++) for (int gx = 0; gx < G; gx++) for (int k = 0; k < 2; k++) {
    float cx = (gx + rand() / (float)RAND_MAX) * cs, cy = (gy + rand() / (float)RAND_MAX) * cs, q = rand() / (float)RAND_MAX, id = rand() / (float)RAND_MAX;
    float r = cs * (.42f + .5f * q * q) * (k ? .7f : 1.f), top = .45f + .55f * q; int ri = r + 2; float ph = id * 6.28f;
    for (int y = -ri; y <= ri; y++) for (int x = -ri; x <= ri; x++) {
      float an = atan2f(y, x), rr = r * (1 + .05f * sinf(an * 3 + ph) + .04f * sinf(an * 7 + ph * 3)); float d2 = (x * x + y * y) / (rr * rr); if (d2 >= 1) continue;
      int px = ((int)cx + x + CN) % CN, py = ((int)cy + y + CN) % CN; float h = top * (.45f + .55f * sqrtf(1 - d2)) + .13f * (vn(px * .27, py * .27) - .5f) + .07f * (vn(px * .6, py * .6) - .5f);
      float& o = CH[py * CN + px]; if (h > o) { o = h; CI[py * CN + px] = id; } } }
}
static inline float crown(D x, D y, float* id) {
  D u = x / CT, v = y / CT; u = (u - floor(u)) * CN; v = (v - floor(v)) * CN; int i = u, j = v; float a = u - i, b = v - j; i &= CN - 1; j &= CN - 1; int i1 = (i + 1) & (CN - 1), j1 = (j + 1) & (CN - 1);
  if (id) *id = CI[j * CN + i];
  return (CH[j * CN + i] * (1 - a) + CH[j * CN + i1] * a) * (1 - b) + (CH[j1 * CN + i] * (1 - a) + CH[j1 * CN + i1] * a) * b;
}
// open country: a second tile with single, rounded trees and bushes, clear of each other
static vector<float> SH, SI;
static void bushes() {
  SH.assign(CN * CN, 0); SI.assign(CN * CN, 0); srand(21); const int G = 40; const float cs = CN / (float)G; auto rn = [] { return rand() / (float)RAND_MAX; };
  for (int gy = 0; gy < G; gy++) for (int gx = 0; gx < G; gx++) { if (rn() > .62f) continue; float q = rn(), id = rn(), r = (2.0f + 4.6f * q * q) * CN / CT, cx = (gx + .25f + .5f * rn()) * cs, cy = (gy + .25f + .5f * rn()) * cs, top = .10f + .42f * q; int ri = r + 2;
    for (int y = -ri; y <= ri; y++) for (int x = -ri; x <= ri; x++) { int px = ((int)cx + x + CN) % CN, py = ((int)cy + y + CN) % CN; float nz = vn(px * .5, py * .5) - .5f, d2 = (x * x + y * y) / (r * r) * (1 + .5f * nz); if (d2 >= 1) continue; float h = top * powf(1 - d2, .42f) + .05f * nz * (1 - d2); float& o = SH[py * CN + px]; if (h > o) { o = h; SI[py * CN + px] = id; } } }
}
static inline float tree(D x, D y, float f, float* id) {
  float h = f > .24f ? crown(x, y, id) * ss(.24f, .72f, f) : 0; if (f > .70f) return h;
  D u = (x + y * .31) / CT, v = (y - x * .31) / CT; u = (u - floor(u)) * CN; v = (v - floor(v)) * CN; int i = u, j = v; float a = u - i, b = v - j; i &= CN - 1; j &= CN - 1; int i1 = (i + 1) & (CN - 1), j1 = (j + 1) & (CN - 1);
  float q = (SH[j * CN + i] * (1 - a) + SH[j * CN + i1] * a) * (1 - b) + (SH[j1 * CN + i] * (1 - a) + SH[j1 * CN + i1] * a) * b; q *= ss(.05f, .10f, f);
  if (q > h) { h = q; if (id) *id = SI[j * CN + i]; } return h;
}
// ---- land height
const float FLAT = 500;
static inline float ground(D x, D y) {
  D m = max(fabs(x), fabs(y)); float h;
  if (m < 7000) h = DN.at(x, y); else { h = DW.at(x, y); if (m < 7600) h = mixf(DN.at(x, y), h, ss(7000, 7600, m)); if (m > 42000) h = mixf(h, FLAT, ss(42000, 50000, m)); }
  return h - (x * x + y * y) / (2 * R);
}
// how much forest stands here (0..1), from the satellite photo; the ring of rock stays bare
static Grid FOR; static inline float forest(D x, D y) { return fabs(x) < 10200 && fabs(y) < 10200 ? FOR.at(x, y) : 0; }
static inline float land(D x, D y, float fp, float g) {   // g = ground height; fp = pixel footprint in metres
  if (fp > 14) return g; float f = forest(x, y); if (f < .05f) return g;
  return g + tree(x, y, f, 0) * 21.f * (1 - ss(6, 14, fp));
}
struct Hit { D t; int kind; };   // 1 terrain, 2 sphere, 0 sky
static D sphere(V o, V d, D r) { V c = o + V{0, 0, R}; D b = dot(c, d), q = dot(c, c) - r * r, s = b * b - q; if (s < 0) return -1; s = sqrt(s); D t = -b - s; return t > 0 ? t : (-b + s > 0 ? -b + s : -1); }
static Hit trace(V o, V d, D pix) {
  const D far = 50000; D top = 2500, t = 0;
  if (o.z < 70000 && fabs(o.x) < far && fabs(o.y) < far) {
    if (o.z > top) { if (d.z >= -1e-6) goto sph; t = (o.z - top) / -d.z; }
    D prev = t; for (int i = 0; i < 900; i++) {
      V p = o + d * t; if (fabs(p.x) > far || fabs(p.y) > far) break; if (p.z > top && d.z > 0) return {0, 0};
      float fp = t * pix, g = ground(p.x, p.y); D gap = p.z - g; if (gap < 24) gap = p.z - land(p.x, p.y, fp, g); else gap -= 21;
      if (gap <= 0) { D a = prev, b = t; for (int k = 0; k < 7; k++) { D m = (a + b) / 2; V q = o + d * m; if (q.z < land(q.x, q.y, fp, ground(q.x, q.y))) b = m; else a = m; } return {(a + b) / 2, 1}; }
      prev = t; t += max(gap * .42, max((D)fp * .8, .35)); }
  }
sph: D s = sphere(o, d, R + FLAT); return s > 0 ? Hit{s, 2} : Hit{0, 0};
}
static float shadow(V p, V l, float fp) {
  float s = 1; D t = 2 + fp; for (int i = 0; i < 70; i++) { V q = p + l * t; if (q.z > 1700) break; float g = ground(q.x, q.y); D gap = q.z - (q.z - g < 24 ? land(q.x, q.y, fp, g) : g + 21);
    if (gap < -.2) return 0; s = min(s, (float)(gap * 22 / t + .15)); t += max(gap * .6, 1.5 + t * .03); if (t > 5000) break; }
  return cl(s);
}
// ---- colour of the land
struct Fr { V o, at, up; D fov; float moz, ring, txt, cloud, expo, haze; };
static V SUN = norm(V{cos(33 * M_PI / 180) * sin(243 * M_PI / 180), cos(33 * M_PI / 180) * cos(243 * M_PI / 180), sin(33 * M_PI / 180)});
static void lonlat(V p, D& mx, D& my, V& n) {  // local -> mercator 0..1
  n = norm(p + V{0, 0, R}); D sl = sin(LAT), cp = cos(LAT); D z = n.y * cp + n.z * sl, a = -n.y * sl + n.z * cp; D lon = LON + atan2(n.x, a); z = min(max(z, -.9962), .9962);
  mx = lon / (2 * M_PI) + .5; mx -= floor(mx); my = .5 - atanh(z) / (2 * M_PI);
}
static inline float edge(D u, D v, float w) { return ss(0, w, min(min(u, 1 - u), min(v, 1 - v))); }
static C albedo(V p, D mx, D my, float fp) {
  float ms = 1 / (2 * M_PI * R * sqrt(max(.02, 1 - pow(tanh((.5 - my) * 2 * M_PI), 2))));  // metres -> mercator
  C c = TG.get(mx, my, fp * ms * 8192, true);
  auto lay = [&](Tex& T, Win& w, int n) { D u = (mx - w.x) / w.w, v = (my - w.y) / w.w; if (u <= 0 || v <= 0 || u >= 1 || v >= 1) return; float tx = fp * ms / w.w * n, k = edge(u, v, .12f) * (1 - ss(2.5f, 7, tx)); if (k > 0) c = mix(c, T.get(u, v, tx), k); };
  lay(T8, W8, 5120); lay(T10, W10, 4096); lay(T12, W12, 4096);
  if (fp < 80 && fabs(p.x) < 10240 && fabs(p.y) < 10240) { D u = (p.x + 10240) / 20480, v = (10240 - p.y) / 20480; float k = edge(u, v, .1f) * (1 - ss(25, 80, fp)); if (k > 0) c = mix(c, TN.get(u, v, fp / 10), k); }
  return c;
}
// ---- air: single scattering, the same for the rim seen from space and the haze near the ground
static void air(V o, V d, D tmax, C& in, C& tr, float haze) {
  const D top = R + 90000; V c = o + V{0, 0, R}; D b = dot(c, d), q = dot(c, c) - top * top, s = b * b - q; in = {0, 0, 0}; tr = {1, 1, 1}; if (s <= 0) return; s = sqrt(s); D a = max(0., -b - s), e = min(tmax, -b + s); if (e <= a) return;
  const C br = {5.8e-6f, 13.5e-6f, 33.1e-6f}; const float bm = 5e-6f * haze; const int N = 14; float mu = dot(d, SUN), pr = .0597f * (1 + mu * mu), g = .76f, pm = .1194f * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * powf(1 + g * g - 2 * g * mu, 1.5f));
  float or_ = 0, om = 0; C sr = {0, 0, 0}, sm = {0, 0, 0}; D prev = 0;
  for (int i = 0; i < N; i++) { D f = (i + 1.) / N; D x = tmax < e + 1 && a == 0 ? pow(f, 1.6) : f; D ds = (x - prev) * (e - a), t = a + (prev + x) / 2 * (e - a); prev = x; V p = c + d * t; D r = sqrt(dot(p, p)), h = max(0., r - R); float dr = exp(-h / 8000) * ds, dm = exp(-h / 1200) * ds; or_ += dr; om += dm;
    float cs = dot(p, SUN) / r; if (cs < -.12f) continue; float ch = 1 / (max(cs, 0.f) + .15f * powf(93.885f - acosf(cl(cs, 0, 1)) * 57.296f, -1.253f)); if (cs < 0) ch *= 1 + -cs * 60; float lr = 8000 * exp(-h / 8000) * ch, lm = 1200 * exp(-h / 1200) * ch;
    float m = bm * 1.1f * (om + lm); C at = {expf(-br.r * (or_ + lr) - m), expf(-br.g * (or_ + lr) - m), expf(-br.b * (or_ + lr) - m)}; sr = sr + at * dr; sm = sm + at * dm; }
  in = (sr * br * pr + sm * (bm * pm)) * 20.f; float m = bm * 1.1f * om; tr = {expf(-br.r * or_ - m), expf(-br.g * or_ - m), expf(-br.b * or_ - m)};
}
static float cloudA(V p, float fp, float lowdet) { D mx, my; V n; lonlat(p, mx, my, n); float a = TCL.get(mx, my, fp / 9780, true).r; D r = sqrt(p.x * p.x + p.y * p.y); a *= ss(500000, 1900000, r); { D q = 1.0 / (fp > 6000 ? 60000 : 30000); float k = fbm(p.x * q, p.y * q, 5); a = cl(a * (.55f + .95f * k) + (k - .5f) * .35f * a); } if (lowdet > 0) { float k = fbm(p.x / 21000, p.y / 21000, 5); a = mixf(a, cl(a * 1.5f + (k - .52f) * 1.6f), lowdet); } return cl(a); }

static C shade(const Fr& F, V o, V d, D pix) {
  Hit h = trace(o, d, pix); C col = {0, 0, 0}; D T = 1e12;
  if (h.kind) {
    T = h.t; V p = o + d * T; D mx, my; V n; lonlat(p, mx, my, n); float fp = T * pix, ct = max(.12, fabs(dot(n, d))); float fa = fp / sqrtf(ct); C a = albedo(p, mx, my, fa); float sun = 1, amb = 1; V N = n;
    float near = h.kind == 1 ? 1 - ss(20, 90, fp) : 0;
    if (h.kind == 1) {
      float e = max(fp, .6f), f = forest(p.x, p.y); auto H = [&](D x, D y) { return land(x, y, fp, ground(x, y)); }; auto Gd = [&](D x, D y) { return ground(x, y); };
      N = norm(V{H(p.x - e, p.y) - H(p.x + e, p.y), H(p.x, p.y - e) - H(p.x, p.y + e), 2. * e}); D e2 = max(9.f, fp); V N2 = norm(V{Gd(p.x - e2, p.y) - Gd(p.x + e2, p.y), Gd(p.x, p.y - e2) - Gd(p.x, p.y + e2), 2 * e2});
      float steep = 1 - ss(.56f, .74f, N2.z), dt = 1 - ss(3, 16, fp);
      // bare rock: granite with dark water streaks, instead of the photo's stretched, shadowed pixels
      float rl = hypot(p.x - 60, p.y - 60), al = rl < 1400 ? 520 * atan2(p.y - 60, p.x - 60) : (p.x * .8 + p.y * .6); al += 5 * fbm(p.z / 40, al / 50, 3); float st = fbs(al / 9, p.z / 95, 5), st2 = fbs(al / 2.6 + 40, p.z / 30, 4), gr = fbs(al / 3.3, p.z / 2.9, 4), big = fbm(al / 60, p.z / 45, 3);
      C rock = mix(C{.070f, .060f, .054f}, C{.255f, .200f, .165f}, cl(ss(.28f, .68f, st) * .75f + (big - .5f) * .8f + .12f)); rock = rock * (.72f + .5f * st2) * (.8f + .4f * gr); rock = mix(rock, C{.05f, .075f, .03f}, ss(.60f, .76f, fbm(al / 14 + 9, p.z / 9, 4)) * .7f);
      N = norm(mix3(N, N2, steep * (1 - f))); float rk = steep * (1 - f * .6f);
      if (fabs(p.x) < 1100 && fabs(p.y) < 1100) { float dd = RIM.at(p.x, p.y), e1 = fbm(p.x / 34, p.y / 34, 5); float ringk = ss(-215, -170, dd + (e1 - .5f) * 90) * ss(4, -14, dd + (e1 - .5f) * 26); float veg = ss(.52f, .62f, fbm(p.x / 11 + 3, p.y / 11, 5)) * (1 - steep) * .8f; rk = max(rk, ringk * (1 - veg) * (1 - f)); }
      else rk *= ss(.25f, .55f, fbm(p.x / 40, p.y / 40, 4) + steep * .35f); a = mix(a, rock, rk * near);
      if (rk > .05f && dt > 0) { float q = (st2 - .5f) * .9f + (gr - .5f) * .8f; N = norm(N + V{-N2.y * q * .9, N2.x * q * .9, (gr - .5) * .5} * (rk * dt)); }
      // open country: break up the 10 m pixels with bushes, grass and bare soil
      if (rk < .95f) { float dn = 1 - ss(2, 18, fp); { float lu = .3f * a.r + .6f * a.g + .1f * a.b; C soil = {lu * 1.22f, lu * 1.0f, lu * .55f}; a = mix(a, soil, .55f * dn); float gs = fbm(p.x / 1.7, p.y / 1.7, 3), tf = ss(.42f, .62f, fbm(p.x / 9 + 5, p.y / 9, 4)); a = a * (1 + (gs - .45f) * 1.1f * dn); a = mix(a, C{.050f, .062f, .018f} * (.6f + 1.1f * gs), tf * .55f * dn * (1 - f)); } float k = fbm(p.x / 7, p.y / 7, 5), k2 = fbm(p.x / 31 + 7, p.y / 31, 4); float v = 1 + ((k - .48f) * 1.3f + (k2 - .48f) * .9f) * dn * (1 - f); a = mix(a * cl(v, .35f, 1.7f), a, rk); float bush = ss(.60f, .66f, fbm(p.x / 5 + 31, p.y / 5, 3)) * dn * (1 - f) * (1 - rk) * .75f; a = mix(a, C{.022f, .036f, .012f}, bush); }
      if (f > .05f && dt > 0) { float id = 0, hh = tree(p.x, p.y, f, &id), on = ss(.012f, .05f, hh); C leaf = mix(mix(C{.020f, .046f, .012f}, C{.055f, .085f, .020f}, id), C{.075f, .070f, .022f}, ss(.93f, .97f, id)); leaf = leaf * (.52f + .55f * fbm(p.x / 1.3, p.y / 1.3, 3)); a = mix(a, leaf, on * dt * .88f); amb = mixf(1, .25f + .85f * min(1.f, hh / max(.3f, ss(.24f, .72f, f))), on * dt); }
      if (fp < 60) { V q = p + N2 * (.8 + fp * .7); sun = shadow(q, SUN, fp); }
    }
    float nl = max(0., dot(N, SUN)); C light;
    if (h.kind == 1) { float w = near; float lit = mixf(.92f, nl * sun * 1.55f, w); C sk = {.20f, .27f, .38f}; float up = .55f + .45f * N.z; light = C{1.18f, 1.03f, .84f} * lit * 1.55f + sk * (up * amb * mixf(.4f, 1.f, w)); a = a * 1.35f; }
    else { float day = ss(-.08f, .30f, nl); light = C{1.05f, 1.f, .94f} * (day * (1.15f + .75f * nl)); float oc = ss(.0f, .02f, a.b - max(a.r, a.g)); V hv = norm(SUN - d); float sp = powf(max(0., dot(n, hv)), 60); a = a * 1.55f; col = col + C{1.f, .86f, .65f} * (sp * oc * .16f * day); }
    if (F.cloud > 0 && h.kind == 2) { D s = 9000 / max(.15, dot(n, SUN)); light = light * (1 - .55f * F.cloud * cloudA(p + SUN * s, max(fp, 4000.f), 0)); }
    col = col + a * light;
    // glowing borders and the outline of the forest
    if (F.moz > 0) { D u = (mx - W8.x) / W8.w * MZ, v = (my - W8.y) / W8.w * MZ; if (u > 1 && v > 1 && u < MZ - 2 && v < MZ - 2) { int i = u, j = v; float x = u - i, y = v - j; const float* q = &MOZ[(size_t)j * MZ + i]; float dd = (q[0] * (1 - x) + q[1] * x) * (1 - y) + (q[MZ] * (1 - x) + q[MZ + 1] * x) * y; float px = max(fp / (float)(W8.w * 2 * M_PI * R * cos(LAT) / MZ), .02f); float l = expf(-powf(dd / (2.2f * px + .25f), 2)), gl = expf(-fabsf(dd) / (16 * px)); col = mix(col, col * .55f, F.moz * .55f * (dd < 0 ? 1 : 0)); col = col + (C{1.f, .72f, .22f} * (l * 1.5f + gl * .42f) + C{.10f, .07f, .02f} * (dd > 0 ? .7f : 0.f)) * F.moz; } }
    if (F.ring > 0 && fabs(p.x) < 1150 && fabs(p.y) < 1150) { float dd = RIM.at(p.x, p.y); float l = expf(-powf(dd / (3.f + 1.4f * fp), 2)), gl = expf(-fabsf(dd) / (22.f + 7 * fp)); col = col + C{1.f, .74f, .20f} * ((l * 1.7f + gl * .5f) * F.ring); }
    if (F.txt > 0) { V q = p; if (h.kind == 1 && d.z < -.05) q = p + d * ((p.z - ground(p.x, p.y)) / -d.z); D c = cos(.0), u = (q.x * c - 60) / 1900 + .5, v = -(q.y + 1250) / 1900 + .5; if (u > 0 && v > 0 && u < 1 && v < 1) { float q = TTXT.get(u, v, fp / 1900 * 2048).r; col = mix(col, C{1.9f, 1.75f, 1.45f}, q * F.txt * .92f); } }
  } else {  // stars
    D th = acos(cl(d.z, -1, 1)) * 260, ph = atan2(d.y, d.x) * 260; int i = floor(th), j = floor(ph); float r = h2(i, j); if (r > .9955f) { float dx = th - i - .5f, dy = ph - j - .5f; float s = expf(-(dx * dx + dy * dy) * 60) * powf(h2(i + 9, j - 5), 3) * 1.6f; col = {s, s, s * 1.1f}; }
  }
  if (F.cloud > 0) { D s = sphere(o, d, R + 9000); if (s > 0 && s < T && o.z > 9000) { V p = o + d * s; float fp = s * pix; V n = norm(p + V{0, 0, R}); float a = cloudA(p, fp, 1 - ss(300000, 2500000, o.z)) * F.cloud; float day = ss(-.08f, .35f, dot(n, SUN)); col = mix(col, C{1.f, 1.f, 1.02f} * (1.75f * day + .01f), a * .93f); } }
  C in, tr; air(o, d, T, in, tr, F.haze); if (h.kind) { float k = mixf(.50f, .42f, ss(5000, 300000, o.z)); in = in * k; tr = {powf(tr.r, k), powf(tr.g, k), powf(tr.b, k)}; float gr = in.r * .3f + in.g * .4f + in.b * .3f; in = mix(in, C{gr * .98f, gr, gr * 1.10f}, .55f * (1 - ss(5000, 300000, o.z))); }
  C out = col * tr + in; float low = 1 - ss(15000, 80000, o.z);
  if (low > 0) { float e = max(0., d.z), mu = max(0., dot(d, SUN)); C sky = mix(C{1.05f, .98f, .88f}, C{.11f, .30f, .80f}, powf(cl(e * 2.1f), .50f)); sky = sky + C{1.f, .78f, .5f} * (.35f * powf(mu, 8) + 1.5f * powf(mu, 400)); float cv = fbm(d.x / (e + .12) * 1.3, d.y / (e + .12) * 1.3, 5); sky = mix(sky, C{1.15f, 1.1f, 1.05f}, ss(.50f, .78f, cv) * ss(.01f, .12f, e) * .75f);
    if (!h.kind) out = mix(out, sky, low); else { D te = d.z < 0 ? min(T, 2600 / max(-d.z, 1e-3)) : T; float hz = 1 - expf(-te / 95000. * F.haze); out = mix(out, mix(sky, C{.62f, .72f, .86f}, .45f), low * hz * .9f); } }
  return out;
}
static inline float tone(float x) { x *= .82f; return cl((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)); }
int main(int n, char** v) {
  if (n < 7) { fprintf(stderr, "usage: globe RAW FRAMES W H SPP OUT [first last]\n"); return 1; }
  dir = v[1]; int W = atoi(v[3]), H = atoi(v[4]), S = atoi(v[5]); string out = v[6]; for (int i = 0; i < 256; i++) LUT[i] = powf(i / 255.f, 2.2f);
  FILE* mf = fopen((dir + "/windows.txt").c_str(), "r"); if (!mf || fscanf(mf, "%lf %lf %lf %lf %lf %lf %lf %lf %lf", &W8.x, &W8.y, &W8.w, &W10.x, &W10.y, &W10.w, &W12.x, &W12.y, &W12.w) != 9) return 2; fclose(mf);
  #pragma omp parallel sections
  {
  #pragma omp section
  { TG.init("g.rgb", 8192, 3); TCL.init("cloud.a", 4096, 1); crowns(); bushes(); }
  #pragma omp section
  { T8.init("r8.rgb", 5120, 3); TTXT.init("text.a", 2048, 1); }
  #pragma omp section
  { T10.init("e10.rgb", 4096, 3); T12.init("e12.rgb", 4096, 3); }
  #pragma omp section
  { TN.init("near.rgb", 2048, 3); DN = {3072, 7680, load<float>("d_near.f", 3072 * 3072)}; DW = {1024, 51200, load<float>("d_wide.f", 1024 * 1024)}; RIM = {1200, 1200, load<float>("rim.f", 1200 * 1200)}; FOR = {2048, 10240, load<float>("forest.f", 2048 * 2048)}; MOZ = load<float>("moz.f", (size_t)MZ * MZ); }
  }
  vector<Fr> fr; FILE* f = fopen(v[2], "r"); Fr q; while (f && fscanf(f, "%lf %lf %lf %lf %lf %lf %lf %lf %lf %lf %f %f %f %f %f %f", &q.o.x, &q.o.y, &q.o.z, &q.at.x, &q.at.y, &q.at.z, &q.up.x, &q.up.y, &q.up.z, &q.fov, &q.moz, &q.ring, &q.txt, &q.cloud, &q.expo, &q.haze) == 16) fr.push_back(q);
  int a = n > 7 ? atoi(v[7]) : 0, b = n > 8 ? atoi(v[8]) : fr.size(); b = min(b, (int)fr.size()); vector<unsigned char> im((size_t)W * H * 3);
  for (int k = a; k < b; k++) {
    Fr F = fr[k]; V fw = norm(F.at - F.o); V r2 = norm(cross(fw, F.up)), u2 = cross(r2, fw); D th = tan(F.fov * M_PI / 360), pix = 2 * th / H;
    double t0 = omp_get_wtime();
    #pragma omp parallel for schedule(dynamic, 4)
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { C c = {0, 0, 0}; for (int s = 0; s < S; s++) { D jx = S == 1 ? .5 : (s + .5) / S, jy = S == 1 ? .5 : fmod(s * .618034 + .31, 1); V d = norm(fw + r2 * ((x + jx - W / 2.) * pix) + u2 * ((H / 2. - y - jy) * pix)); C e = shade(F, F.o, d, pix); e = {min(e.r, 6.f), min(e.g, 6.f), min(e.b, 6.f)}; c = c + e; }
      c = c * (F.expo / S); float l = .2126f * c.r + .7152f * c.g + .0722f * c.b; c = {max(0.f, l + (c.r - l) * 1.12f), max(0.f, l + (c.g - l) * 1.12f), max(0.f, l + (c.b - l) * 1.12f)}; float dz = (h2(x + k * 7, y + k * 13) - .5f); unsigned char* o = &im[((size_t)y * W + x) * 3]; float ch[3] = {c.r, c.g, c.b}; for (int i = 0; i < 3; i++) o[i] = cl(powf(tone(ch[i]), 1 / 2.2f) * 255 + .5f + dz, 0, 255); }
    if (out == "-") fwrite(im.data(), 1, im.size(), stdout); else { char nm[512]; snprintf(nm, 512, out.c_str(), k); FILE* p = fopen(nm, "wb"); fprintf(p, "P6 %d %d 255\n", W, H); fwrite(im.data(), 1, im.size(), p); fclose(p); }
    fprintf(stderr, "frame %d %.2fs\n", k, omp_get_wtime() - t0);
  }
}
