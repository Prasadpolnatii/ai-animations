// Petra in metres: the Treasury (Al-Khazneh), its court, and the last 200 m of the Siq.
// x runs along the facade, y is up from the top step, +z points out of the facade into the court.
// Proportions measured from published dimensions (38.8 m to the top of the urn) and photographs; ornament is simplified.
#pragma once
#include "sculpt.h"

enum PetraMat : uint8_t { ROCK = 0, CARVED = 1, SAND = 2, STEP = 3 };
constexpr float COURT = -1.7f;                                      // ground level in front of the steps

/** The way through the mountain, from the court (s = 0) back toward the outside world. */
struct SiqPath {
  vector<V3> pt; vector<float> s; vector<float> T, S; static constexpr float X0 = -48, Z0 = 26, C = .25f; static constexpr int W = 400, H = 900;
  SiqPath() {
    const V3 k[] = {{1.2f, 0, 24}, {1.2f, 0, 36}, {-.6f, 0, 49}, {-5.5f, 0, 62}, {-5, 0, 78}, {3.5f, 0, 92}, {9.5f, 0, 106}, {7, 0, 122}, {-2.5f, 0, 136}, {-8.5f, 0, 152}, {-5, 0, 168}, {4.5f, 0, 182}, {9.5f, 0, 198}, {5.5f, 0, 214}, {-2, 0, 230}, {-4, 0, 250}, {-4, 0, 262}};
    int n = sizeof k / sizeof *k;
    for (int i = 0; i + 1 < n; i++) for (int j = 0; j < 24; j++) { float t = j / 24.f; V3 a = k[max(0, i - 1)], b = k[i], c = k[i + 1], d = k[min(n - 1, i + 2)];
      pt.push_back((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * (t * t) + (b * 3 - a - c * 3 + d) * (t * t * t)) * .5f); }
    s.push_back(0); for (size_t i = 1; i < pt.size(); i++) s.push_back(s.back() + len(pt[i] - pt[i - 1]));
    float s0 = 0; for (size_t i = 0; i < pt.size(); i++) if (pt[i].z < 36) s0 = s[i]; for (auto& v : s) v -= s0;      // s = 0 at the mouth
    T.resize(W * H); S.resize(W * H);
    parfor(H, [&](int j) { for (int i = 0; i < W; i++) { V3 p{X0 + i * C, 0, Z0 + j * C}; float best = 1e9f; for (size_t q = 0; q + 1 < pt.size(); q++) { V3 a = pt[q], d = pt[q + 1] - a; float t = sat(dot(p - a, d) / dot(d, d)); V3 e = p - a - d * t; float r = dot(e, e); if (r < best) { best = r; float side = e.x * d.z - e.z * d.x; T[j * W + i] = (side < 0 ? -1 : 1) * sqrtf(r); S[j * W + i] = mix(s[q], s[q + 1], t); } } } });
  }
  /** Sideways distance from the middle of the path, and distance along it. */
  std::pair<float, float> at(V3 p) const { float u = clampf((p.x - X0) / C, 0, W - 1.001f), v = clampf((p.z - Z0) / C, 0, H - 1.001f); int i = u, j = v; float a = u - i, b = v - j; size_t k = (size_t)j * W + i;
    auto g = [&](const vector<float>& m) { return mix(mix(m[k], m[k + 1], a), mix(m[k + W], m[k + W + 1], a), b); }; float over = max(0.f, max(fabsf(p.x - X0 - W * C / 2) - W * C / 2, 0.f)); return {g(T) + (g(T) < 0 ? -over : over), g(S)}; }
  /** Point on the floor of the path, `along` metres from the mouth. */
  V3 on(float along) const { if (along <= s[0]) return pt[0]; for (size_t i = 1; i < s.size(); i++) if (along <= s[i]) return mix(pt[i - 1], pt[i], (along - s[i - 1]) / (s[i] - s[i - 1])); return pt.back(); }
};
inline const SiqPath& siq() { static SiqPath p; return p; }
inline float siqShift(float s, float y) {                             // both walls move together: the canyon is one split rock
  float k = smooth(2, 14, s); return k * (1.5f * gnoise({s * .045f, y * .055f, 3.3f}) * 2 + 1.1f * sinf(y * .085f + s * .06f) + y * .055f * sinf(s * .037f + 1.f) * 1.6f) + (1 - k) * .012f * y;
}
inline float siqHalf(float s, float y) {
  float mouth = 1 - smooth(1.5f, 13, s), w = 2.5f + 1.0f * gnoise({s * .05f, 7.1f, y * .02f}) + .95f * gnoise({s * .11f, y * .07f, 1.7f}) + .55f * smooth(3.5f, .4f, y - COURT);
  w += (.075f + .075f * smooth(22, 40, s)) * max(0.f, y - 13) + .45f * smooth(20, 6, y); w -= 1.3f * smooth(.25f, .75f, gnoise({s * .033f, y * .035f, 9.4f}) + .25f) * smooth(10, 24, y);
  w = mix(w, 1.95f + .24f * sinf(y * .22f + 1) + .014f * y + .30f * smooth(4, 0, y), mouth * .92f); w = max(w, .7f); return mix(w, -2.5f, smooth(219, 230, s));
}
inline float hills(float x, float z) {                                 // the top of the mountain: pale domes with gullies between
  V3 p{x, 0, z}; float h = 50 + 7 * gnoise(p * .017f + V3{3, 0, 8}) * 1.6f; h += 8 * smooth(30, 8, z); float dome = 0; for (int k = 0; k < 2; k++) { float f = k ? .085f : .045f, a = k ? 2.4f : 5.5f; float n = gnoise(p * f + V3{9.f * k, 4, 2}); dome += a * sqrtf(max(0.f, 1 - fabsf(n) * 2.1f)); }
  h += dome - 5 + 9 * smooth(26, 6, z) * smooth(-70, -20, z); float lip = smooth(66, 38, z) * smooth(16, 30, z) * smooth(42, 12, fabsf(x - 4)); h -= lip * (h - 45) * .85f;     // lower rim opposite: this is where the morning sun comes over
  return h;
}

/** Bands in the sandstone, tilted and swept as in the real walls. */
inline float bedding(V3 p) { return p.y + .055f * p.x + .03f * p.z + 1.6f * gnoise(p * .045f) + .35f * gnoise(p * .21f); }
inline float carvedMask(V3 p) { return smooth(15.75f, 15.2f, fabsf(p.x - .2f)) * smooth(45, 42, p.y) * smooth(6.2f, 4.6f, p.z) * smooth(-60, -30, p.z); }

inline float rockSkin(V3 p) {
  float b = bedding(p), wild = 1 - carvedMask(p);
  float ledge = .16f * gnoise({p.x * .03f, b * .9f, p.z * .03f}) + .09f * gnoise({p.x * .06f, b * 2.3f, p.z * .06f});
  float line = powf(1 - fabsf(2 * fract(b * .83f + .35f * gnoise(p * .13f)) - 1), 9) * .075f;                       // thin raised ribs, about a metre apart
  float rough = fbm(p * .55f, 3) * .24f + fbm(p * 2.3f, 3) * .055f, flute = .22f * gnoise({p.x * .42f, p.y * .035f, p.z * .42f});
  float d = -(ledge + line + rough + flute) * wild;
  if (wild < 1) d -= (1 - wild) * (.016f * fbm(p * 1.7f, 3) + .010f * gnoise(p * 7.f) + .014f * gnoise({p.x * .3f, b * 5.f, p.z * .3f}));
  return d;
}

inline void addMountain(Sculpt& s) {
  siq();
  s.add({}, [](V3 p) { return p.y < 34 ? (p.y - 42) * .62f : (p.y - hills(p.x, p.z)) * .62f; });
  // the court: a wide well in the rock, open to the sky, running off to both sides
  s.cut({{-90, -4, -2}, {95, 90, 44}}, [](V3 p) { float bulge = 1.6f * gnoise({p.x * .06f, p.y * .05f, 5.5f}) + .02f * (p.y - 10), back = 7.2f + .05f * max(0.f, p.y - 46) + 1.3f * gnoise({p.x * .05f, p.y * .045f, 2.f}), front = 36 + bulge + .06f * max(0.f, p.y - 20) + 3 * smooth(16, 40, fabsf(p.x - 2)) * gnoise({p.x * .04f, 0, 1});
    float side = fabsf(p.x - 3) - (44 + 5 * gnoise({p.z * .06f, p.y * .05f, 8})); return max(max(back - p.z, p.z - front), max(side, COURT - .1f - p.y)); }, 3.f);
  // the Siq
  s.cut({{-46, -4, 30}, {46, 120, 262}}, [](V3 p) { auto [t, al] = siq().at(p); if (al < -8) return 1e3f; float w = siqHalf(al, p.y), c = siqShift(al, p.y); float d = fabsf(t - c) - w; return max(d * .72f, COURT - .1f - p.y); }, 1.4f);
}

/** The recess the facade stands in, seen as a rough arch cut back under an overhang. */
inline void addRecess(Sculpt& s) {
  auto top = [](V3 p) { return 44.5f + 3.2f * smooth(-8, 12, p.x) - .035f * p.x * p.x * smooth(9, 17, fabsf(p.x)) + 1.4f * gnoise({p.x * .16f, 0, p.z * .2f}) + .19f * (7 - p.z) * smooth(9, 0, fabsf(p.x - 3)); };
  s.cut({{-18, -3, -3}, {19, 52, 12}}, [=](V3 p) { float side = max(-15.85f - p.x + .012f * (p.y - 20), p.x - 16.25f); return max(max(side, COURT - .1f - p.y), max(p.y - top(p), -1.15f - p.z)); }, .5f);
  s.cut({{-8.4f, 20, -7}, {8.4f, 52, 0}}, [=](V3 p) { return max(max(fabsf(p.x) - 7.55f, 20.25f - p.y), max(p.y - top(p) + .3f, max(-5.3f - p.z, p.z + .9f))); }, .1f);
}

struct Facade {
  Turned bigCol, bigCap, upCol, upCap, thCol, urn, roof, crown;
  Facade() {
    bigCol.o = {{0, 1.16f}, {.30f, 1.16f}, {.30f, 1.08f}, {.36f, 1.12f}, {.46f, 1.12f}, {.54f, 1.0f}, {.62f, .94f}, {.70f, .98f}, {.80f, .97f}, {.86f, .86f}, {1.0f, .82f}, {5.5f, .815f}, {11.9f, .705f}, {11.98f, .78f}, {12.1f, .78f}, {12.16f, .70f}};
    upCol.o = {{0, .92f}, {.24f, .92f}, {.26f, .86f}, {.40f, .88f}, {.48f, .76f}, {.58f, .78f}, {.66f, .68f}, {.78f, .655f}, {4.5f, .65f}, {9.1f, .565f}, {9.18f, .62f}, {9.28f, .62f}, {9.33f, .56f}};
    thCol.o = {{0, .78f}, {.22f, .78f}, {.36f, .74f}, {.44f, .62f}, {.52f, .60f}, {4.2f, .565f}, {8.1f, .50f}, {8.18f, .55f}, {8.26f, .55f}, {8.3f, .49f}};
    urn.o = {{0, .62f}, {.12f, .66f}, {.22f, .40f}, {.42f, .34f}, {.55f, .52f}, {.85f, .90f}, {1.25f, 1.06f}, {1.6f, .98f}, {1.92f, .62f}, {2.05f, .50f}, {2.15f, .56f}, {2.25f, .36f}, {2.45f, .30f}, {2.6f, .10f}};
    roof.o = {{0, 3.95f}, {.10f, 3.9f}, {.25f, 3.1f}, {.55f, 2.1f}, {1.0f, 1.25f}, {1.5f, .78f}, {1.85f, .66f}};
    crown.o = {{0, .60f}, {.12f, .74f}, {.24f, .62f}, {.7f, .72f}, {1.3f, .95f}, {1.7f, 1.22f}, {1.86f, 1.30f}};
  }
  /** A flower capital: two rings of leaves under curled corners and a thin hollow-sided slab. */
  static float capital(V3 p, V3 c, float r, float h) {
    V3 q = p - c; float y = q.y / h, a = atan2f(q.x, q.z), R = sqrtf(q.x * q.x + q.z * q.z);
    float bell = r * (1.0f + .10f * smooth(0, .3f, y) + .42f * powf(sat(y), 2.2f));
    float leaf = 0; for (int k = 0; k < 2; k++) { float t = (y - (k ? .22f : .0f)) / .34f; if (t > 0 && t < 1.05f) { float w = powf(fabsf(cosf(a * 4 + (k ? PI / 2 : 0))), .7f); leaf = max(leaf, r * (.10f + .20f * t * t) * w * smooth(1.05f, .92f, t)); } }
    float d = max(fabsf(q.y - h * .43f) - h * .43f, R - bell - leaf) * .7f;
    for (int i = 0; i < 4; i++) { float t = PI / 4 + i * PI / 2; V3 v{sinf(t), 0, cosf(t)}; V3 e = v * (r * 1.52f) + V3{0, h * .74f, 0}; V3 u = q - e; float along = dot(u, cross(v, {0, 1, 0})); V3 w = u - cross(v, {0, 1, 0}) * along; float ring = fabsf(len(w) - r * .17f) - r * .085f; d = smin(d, max(ring, fabsf(along) - r * .16f), r * .08f); }   // corner scrolls
    V3 s = vabs(q - V3{0, h * .93f, 0}); float hollow = r * 1.62f - .22f * r * (1 - powf(sat(min(s.x, s.z) / (r * 1.5f)), 2)); float slab = max(max(s.x, s.z) - hollow, s.y - h * .07f); slab = max(slab, s.x + s.z - r * 2.9f);
    d = min(d, slab); d = min(d, sdBall(q, V3{0, h * .92f, r * 1.42f}, r * .16f)); return d;
  }
  void column(Sculpt& s, V3 c, const Turned& t, float shaft, float r, float capH) const {
    const Turned* tp = &t; float R = t.o[0].second * 1.6f; s.add({c + V3{-R, 0, -R}, c + V3{R, shaft + .1f, R}}, [=](V3 p) { return (*tp)(p, c); });
    V3 k = c + V3{0, shaft, 0}; s.add({k + V3{-R * 1.2f, 0, -R * 1.2f}, k + V3{R * 1.2f, capH + .05f, R * 1.2f}}, [=](V3 p) { return capital(p, k, r, capH); });
    float pl = t.o[0].second * .98f; s.add({c + V3{-pl, -.02f, -pl}, c + V3{pl, .24f, pl}}, [=](V3 p) { return sdBox(p, c + V3{0, .10f, 0}, {pl, .12f, pl}, .02f); });
  }
  /** Mouldings running along x: a stack of (height, how far it stands out), with small blocks under the shelf. */
  static float band(V3 p, float x0, float x1, float zBack, float zFront, float y0, const float (*st)[2], int n, float dentY, float dentH, float dentOut, float pitch) {
    float top = y0 + st[n - 1][0]; if (p.y < y0 - 2 || p.y > top + 2) return max(max(y0 - p.y, p.y - top), 0.f) + 0.f;
    float d = 1e9f, y = y0; float cx = (x0 + x1) / 2, hx = (x1 - x0) / 2;
    for (int i = 0; i < n; i++) { float a = y, b = y0 + st[i][0], out = st[i][1]; d = min(d, sdBox(p, {cx, (a + b) / 2, (zBack + zFront + out) / 2}, {hx + max(0.f, out), (b - a) / 2 + .002f, (zFront + out - zBack) / 2})); y = b; }
    if (dentH > 0) { float u = p.x / pitch; float f = (fract(u) - .5f) * pitch; V3 q{f, p.y - (dentY + dentH / 2), p.z - (zFront + dentOut / 2)}; float e = sdBox(q, {}, {pitch * .29f, dentH / 2, dentOut / 2 + .02f}); e = max(e, max(x0 - .02f - p.x, p.x - x1 - .02f)); d = min(d, e); }
    return d;
  }
  /** Worn figures in relief: head, body, skirt, arms, weathered until only the pose is left. */
  static float figure(V3 p, V3 c, float h, float lean, float wear) {
    V3 q = (p - c) / h; q.x -= lean * q.y; float n = .05f * fbm(q * 5.f + c, 3) + .025f * gnoise(q * 17.f);
    float d = sdEgg(q, {0, .30f, 0}, {.155f, .30f, .13f}); d = smin(d, sdEgg(q, {0, .62f, .02f}, {.135f, .20f, .11f}), .08f); d = smin(d, sdBall(q, {.01f, .90f, .03f}, .072f), .05f);
    d = smin(d, sdRod(q, {.12f, .74f, .02f}, {.27f, .56f, .09f}, .042f, .032f), .05f); d = smin(d, sdRod(q, {-.12f, .74f, .02f}, {-.27f, .86f, .07f}, .042f, .03f), .05f); d = smin(d, sdRod(q, {.05f, .30f, .05f}, {.10f, .02f, .08f}, .07f, .05f), .08f);
    return (d + n * (.6f + wear)) * h;
  }
  void build(Sculpt& s) const {
    // ---- lower storey ----
    for (float x : {-13.1f, 13.1f}) column(s, {x, 0, -.35f}, bigCol, 12.15f, .72f, 1.85f);
    for (float x : {-8.1f, -3.4f, 3.4f, 8.1f}) column(s, {x, 0, 0}, bigCol, 12.15f, .72f, 1.85f);
    s.add({{-15, -3, -6}, {15, 0, 1.7f}}, [](V3 p) { return sdBox(p, {0, -1.5f, -3}, {14.7f, 1.5f, 4.55f}, .03f); });
    s.add({{-14.9f, -3, 0}, {14.9f, 0, 5}}, [](V3 p) { float d = 1e9f; for (int i = 0; i < 5; i++) d = min(d, sdBox(p, {0, -1.5f - .34f * (i + 1), 2}, {14.2f - .15f * i, 1.5f, .1f + .42f * (i + 1)}, .02f)); return d; });
    static const float lowE[][2] = {{.42f, 0}, {.80f, .06f}, {.92f, .16f}, {2.02f, .02f}, {2.12f, .16f}, {2.36f, .22f}, {2.52f, .62f}, {2.95f, .98f}, {3.15f, 1.12f}};
    for (int side : {-1, 1}) s.add({{side < 0 ? -15.6f : 6, 13.9f, -6}, {side < 0 ? -6.f : 15.6f, 17.3f, 2.4f}}, [=](V3 p) { V3 q{p.x * side, p.y, p.z}; float d = band(q, 7.0f, 14.15f, -6, .52f, 14, lowE, 9, 16.14f, .22f, .22f, .36f); return d - .035f * max(0.f, gnoise({p.x * 1.9f, p.y * 2.4f, 1})) * smooth(14.95f, 15.1f, p.y) * smooth(16.05f, 15.9f, p.y); });
    s.add({{-10.4f, 13.9f, -6}, {10.4f, 17.3f, 2.9f}}, [](V3 p) { float d = band(p, -9.02f, 9.02f, -6, .98f, 14, lowE, 9, 16.14f, .22f, .22f, .36f); float v = fract(p.x / 1.5f) - .5f; float vine = .06f * smooth(.35f, .0f, fabsf(p.y - 15.45f - .22f * sinf(p.x * 4.2f)) - .05f) + .05f * smooth(.28f, .1f, sqrtf(v * v * 2.2f + (p.y - 15.45f) * (p.y - 15.45f))); return d - vine * smooth(14.95f, 15.05f, p.y) * smooth(16.05f, 15.95f, p.y); });
    // pediment
    auto gable = [](V3 p, float halfW, float base, float apex, float back, float front, float shelf, float lip) {
      float k = (apex - base) / halfW, c = 1 / sqrtf(1 + k * k), roof = (p.y - base - (halfW - fabsf(p.x)) * k) * c; float field = max(max(roof + shelf, base - p.y), max(p.z - front, back - p.z));
      float rake = max(max(fabsf(roof + shelf * .5f) - shelf * .5f, max(p.z - front - lip, back - p.z)), max(base - .05f - p.y, fabsf(p.x) - halfW - .3f)); float rake2 = max(max(fabsf(roof + shelf * .82f) - shelf * .14f, max(p.z - front - lip * .55f, back - p.z)), base - p.y); return min(field, min(rake, rake2)); };
    s.add({{-11.3f, 17, -3}, {11.3f, 20.9f, 2.9f}}, [=](V3 p) { float d = gable(p, 10.75f, 17.15f, 20.15f, -2.5f, 1.05f, .52f, 1.0f); float r = sqrtf(p.x * p.x * .16f + (p.y - 18.2f) * (p.y - 18.2f)); d -= .07f * max(0.f, sinf(p.x * 2.1f) * sinf(p.y * 5 + p.x)) * smooth(1.35f, .8f, r) * (p.z > .5f); return d; });
    s.add({{-1.6f, 17.3f, .8f}, {1.6f, 19.8f, 1.7f}}, [](V3 p) { return sdEgg(p, {0, 18.35f, 1.0f}, {.85f, .95f, .33f}) + .12f * fbm(p * 2.2f, 3); }, .15f);
    s.add({{-1.6f, 20, .4f}, {1.6f, 22.0f, 2.4f}}, [](V3 p) { V3 q = p - V3{0, 20.95f, 1.35f}; float disc = max(sqrtf(q.x * q.x + q.y * q.y) - .62f, fabsf(q.z) - .22f); float horns = 1e9f; for (int i : {-1, 1}) horns = min(horns, sdRod(q, {i * .5f, -.45f, 0}, {i * 1.05f, .35f, 0}, .20f, .13f)); return min(min(disc, horns), sdBox(q, {0, -.62f, 0}, {.95f, .25f, .32f}, .05f)) + .06f * fbm(p * 2.5f, 3); }, .1f);
    for (int i : {-1, 1}) { s.add({{i * 10.9f - 1.5f, 17, -.4f}, {i * 10.9f + 1.5f, 19, 2.6f}}, [=](V3 p) { V3 c{i * 10.75f, 17.75f, 1.2f}; float d = 1e9f; for (int k = 0; k < 5; k++) { float a = rad(-50 + 25 * k); d = min(d, sdRod(p, c, c + V3{sinf(a) * 1.05f, cosf(a) * .95f, 0}, .24f, .13f)); } return d + .05f * fbm(p * 3.f, 2); }, .08f);
      s.add({{i * 12.9f - 1.6f, 17, -1.6f}, {i * 12.9f + 1.6f, 19.3f, 1.9f}}, [=](V3 p) { V3 c{i * 12.95f, 17.95f, .45f}; float d = smin(sdEgg(p, c, {1.0f, .72f, .72f}), sdBox(p, c - V3{0, .62f, 0}, {1.1f, .22f, .75f}, .05f), .15f); d = smin(d, sdEgg(p, c + V3{-i * .62f, .45f, .25f}, {.42f, .45f, .42f}), .2f); return d + .16f * fbm(p * 1.7f, 3); }, .1f); }
    // the low storey between the two orders
    static const float att[][2] = {{2.05f, 0}, {2.14f, .10f}, {2.55f, .04f}, {2.72f, .26f}, {2.95f, .40f}};
    s.add({{-14.6f, 17, -7}, {14.6f, 20.4f, .9f}}, [](V3 p) { float d = band(p, -13.85f, 13.85f, -6.5f, .12f, 17.35f, att, 5, 0, 0, 0, 1); V3 q{(fract(p.x / .95f) - .5f) * .95f, p.y - 19.68f, p.z - .16f}; return min(d, max(sdEgg(q, {}, {.17f, .17f, .10f}), fabsf(p.x) - 13.6f)); });
    // back walls of the side bays, their worn riders, and the ledges below them
    for (int i : {-1, 1}) { s.add({{i * 10.6f - 2.3f, 2.2f, -1.7f}, {i * 10.6f + 2.3f, 9.2f, .6f}}, [=](V3 p) { V3 c{i * 10.6f, 3.2f, -1.0f}; V3 q = p - c; q.x *= i; float n = .34f * fbm(q * .95f + V3{i * 3.f, 1, 2}, 3) + .15f * fbm(q * 2.9f, 3);
        float horse = smin(sdEgg(q, {-.15f, 2.0f, .05f}, {1.2f, .74f, .40f}), sdRod(q, {-1.05f, 2.4f, .1f}, {-1.35f, 3.7f, .15f}, .40f, .22f), .3f); for (float x : {-1.05f, -.65f, .6f, .95f}) horse = smin(horse, sdRod(q, {x, 1.6f, .05f}, {x + .18f, -.1f, .05f}, .21f, .10f), .18f);
        float man = smin(sdRod(q, {.45f, 2.4f, .2f}, {.35f, 4.2f, .2f}, .42f, .36f), sdRod(q, {.1f, 4.0f, .25f}, {-.55f, 3.3f, .35f}, .17f, .12f), .2f); man = smin(man, sdBall(q, {.35f, 4.85f, .2f}, .26f), .15f); return smin(horse, man, .25f) + n * (.7f + .5f * smooth(3.4f, 5.2f, q.y)); }, .25f);
      s.add({{i * 10.6f - 2.2f, 1.6f, -1.6f}, {i * 10.6f + 2.2f, 3.1f, .2f}}, [=](V3 p) { return min(sdBox(p, {i * 10.6f, 2.75f, -1.0f}, {1.75f, .16f, .55f}, .03f), sdBox(p, {i * 10.6f, 2.1f, -1.05f}, {1.5f, .5f, .35f}, .03f)); }); }
    // the porch and its doors
    s.cut({{-7.4f, -.2f, -7.8f}, {7.4f, 14.1f, .2f}}, [](V3 p) { return sdBox(p, {0, 6.95f, -3.6f}, {7.15f, 6.95f, 3.75f}, .02f); });
    for (int i : {-1, 1}) s.add({{i * 7.0f - 1.0f, 0, -1.6f}, {i * 7.0f + 1.0f, 14.1f, .3f}}, [=](V3 p) { return min(sdBox(p, {i * 7.0f, 7, -.75f}, {.62f, 7.0f, .55f}, .03f), sdBox(p, {i * 7.0f, 13.6f, -.75f}, {.85f, .4f, .75f}, .04f)); });
    s.add({{-4.2f, 0, -8}, {4.2f, 11.6f, -6.1f}}, [](V3 p) { float d = sdBox(p, {0, 4.9f, -7.2f}, {3.05f, 4.9f, .55f}, .03f); d = min(d, sdBox(p, {0, 10.1f, -7.1f}, {3.35f, .32f, .75f}, .03f)); d = min(d, sdBox(p, {0, 10.65f, -7.05f}, {3.7f, .20f, .95f}, .03f)); d = min(d, sdBox(p, {0, 9.4f, -7.1f}, {2.75f, .30f, .62f}, .03f)); return max(d, -sdBox(p, {0, 4.3f, -6.4f}, {2.45f, 4.45f, .5f})); });
    s.add({{-3.4f, -.2f, -8}, {3.4f, 1.3f, -4}}, [](V3 p) { float d = 1e9f; for (int i = 0; i < 5; i++) d = min(d, sdBox(p, {0, .12f + .24f * i - .6f, -7}, {3.1f, .72f, 2.2f - .36f * i}, .02f)); return d; });
    s.cut({{-2.1f, 1.0f, -10.5f}, {2.1f, 8.7f, -5.5f}}, [](V3 p) { return sdBox(p, {0, 4.85f, -8}, {1.92f, 3.62f, 2.4f}, .02f); });
    s.cut({{-.8f, 11.4f, -10}, {.8f, 13.1f, -6}}, [](V3 p) { return sdBox(p, {0, 12.3f, -8}, {.62f, .55f, 1.5f}); });
    s.cut({{-6.2f, .9f, -22}, {6.2f, 11.3f, -9}}, [](V3 p) { return sdBox(p, {0, 6.1f, -15.4f}, {6, 5.0f, 6}, .05f); });                        // the great room, empty
    for (int i : {-1, 1}) { s.add({{i * 7.2f - .9f, .3f, -6.4f}, {i * 7.2f + .9f, 8.6f, -1.6f}}, [=](V3 p) { float d = sdBox(p, {i * 7.15f, 3.9f, -4}, {.32f, 3.8f, 1.75f}, .03f); d = min(d, sdBox(p, {i * 7.1f, 7.55f, -4}, {.55f, .24f, 2.0f}, .03f)); return d; }); s.cut({{i * 8.2f - 2.4f, .4f, -5.6f}, {i * 8.2f + 2.4f, 7, -2.4f}}, [=](V3 p) { return sdBox(p, {i * 8.6f, 3.6f, -4}, {2.2f, 3.0f, 1.25f}); }); s.cut({{i * 7.2f - .8f, 8.7f, -4.9f}, {i * 7.2f + .8f, 10.6f, -3.1f}}, [=](V3 p) { V3 q = p - V3{i * 7.2f, 9.6f, -4}; return max(sqrtf(q.y * q.y + q.z * q.z) - .72f, fabsf(q.x) - .7f); }); }
    // ---- upper storey ----
    const float U = 20.3f;
    for (int i : {-1, 1}) { column(s, {i * 12.95f, U, -.15f}, upCol, 9.32f, .575f, 1.72f); column(s, {i * 7.95f, U, -.15f}, upCol, 9.32f, .575f, 1.72f); column(s, {i * 7.75f, U, -4.4f}, upCol, 9.32f, .575f, 1.72f);
      s.add({{i * 10.45f - 3.9f, U, -8}, {i * 10.45f + 3.9f, 31.5f, -.5f}}, [=](V3 p) { return min(sdBox(p, {i * 10.5f, 25.9f, -4.4f}, {3.05f, 5.8f, 3.5f}, .02f), sdBox(p, {i * 13.2f, 25.9f, -4.0f}, {.72f, 5.8f, 3.4f}, .02f)); });
      static const float upE[][2] = {{.36f, 0}, {.70f, .06f}, {.80f, .14f}, {1.62f, .02f}, {1.72f, .14f}, {1.92f, .20f}, {2.06f, .55f}, {2.42f, .86f}, {2.6f, .98f}};
      s.add({{i * 10.4f - 5.2f, 31.2f, -8}, {i * 10.4f + 5.2f, 34.1f, 1.8f}}, [=](V3 p) { V3 q{p.x * i, p.y, p.z}; float d = band(q, 7.0f, 13.9f, -7.5f, .48f, 31.34f, upE, 9, 33.08f, .19f, .19f, .31f); float v = fract(q.x / 1.38f) - .5f; float swag = fabsf(p.y - 32.68f + .30f * (1 - 4 * v * v)) - .085f; d -= .075f * smooth(.10f, -.02f, swag) * smooth(32.1f, 32.2f, p.y) * smooth(32.98f, 32.9f, p.y); return d; });
      // half of a gable, highest on the inside, with its broken end turned back into the rock
      s.add({{i * 10.4f - 5.2f, 33.8f, -8}, {i * 10.4f + 5.2f, 37.9f, 1.9f}}, [=](V3 p) { float x = p.x * i; const float x1 = 14.75f, x0 = 6.55f, k = (37.05f - 34.0f) / (x1 - x0), c = 1 / sqrtf(1 + k * k); float roof = (p.y - 34.0f - (x1 - x) * k) * c, in = x0 - x;
        float field = max(max(roof + .46f, 33.95f - p.y), max(max(p.z - .55f, -7.5f - p.z), max(in + .45f, x - x1))); float rake = max(max(fabsf(roof + .23f) - .23f, max(p.z - 1.42f, -7.5f - p.z)), max(33.9f - p.y, max(in, x - x1 - .1f))); float rake2 = max(max(fabsf(roof + .40f) - .10f, max(p.z - 1.0f, -7.5f - p.z)), max(33.9f - p.y, max(in + .2f, x - x1))); return min(field, min(rake, rake2)); });
      s.add({{i * 7.6f - 2.2f, 36, -2.6f}, {i * 7.6f + 2.2f, 40, 1.9f}}, [=](V3 p) { V3 c{i * 7.7f, 37.7f, -.25f}; return smin(sdEgg(p, c, {1.28f, 1.05f, .95f}), sdEgg(p, c + V3{i * .25f, -.7f, 0}, {1.35f, .6f, 1.0f}), .4f) + .26f * fbm(p * 1.3f, 4); }, .1f);
      s.add({{i * 14.2f - 1.7f, 33.8f, -1.6f}, {i * 14.2f + 1.7f, 36.6f, 1.9f}}, [=](V3 p) { return sdEgg(p, {i * 14.15f, 35.05f, .35f}, {.88f, .74f, .78f}) + .2f * fbm(p * 1.6f, 4); }, .1f);
      s.add({{i * 10.4f - 3, 33.5f, -14}, {i * 10.4f + 3, 52, -1.6f}}, [=](V3 p) { return sdBox(p, {i * 10.4f - .1f, 43, -7.6f}, {2.6f - .012f * (p.y - 34), 9.5f, 5.4f}, .05f); });            // stumps of the obelisks, still joined to the mountain
      s.add({{i * 10.45f - 1.6f, U, -1.6f}, {i * 10.45f + 1.6f, 22.9f, .5f}}, [=](V3 p) { return min(sdBox(p, {i * 10.45f, 21.2f, -.75f}, {1.12f, .92f, .55f}, .03f), sdBox(p, {i * 10.45f, 22.18f, -.7f}, {1.32f, .17f, .72f}, .03f)); });
      s.add({{i * 10.45f - 1.8f, 22, -1.7f}, {i * 10.45f + 1.8f, 28, .6f}}, [=](V3 p) { float d = figure(p, {i * 10.45f, 22.35f, -.72f}, 4.3f, i * .06f, .8f); d = smin(d, sdRod(p, {i * 10.45f - 1.0f, 26.9f, -.85f}, {i * 10.45f + 1.0f, 27.1f, -.85f}, .16f, .16f), .15f); return d; }, .2f);
      static const float inE[][2] = {{.32f, 0}, {.62f, .06f}, {.72f, .12f}, {1.42f, .02f}, {1.52f, .14f}, {1.72f, .42f}, {2.05f, .60f}};
      s.add({{-7.4f, 31, -8}, {7.4f, 33.7f, -3.6f}}, [=](V3 p) { return band(p, -7.3f, 7.3f, -7.9f, -4.72f, 31.36f, inE, 7, 32.82f, .16f, .16f, .28f); });
      for (float x : {5.95f, 3.7f}) column(s, {i * x, U, -5.0f}, upCol, 9.32f, .575f, 1.72f);
      s.add({{i * 4.85f - 1.4f, U + .5f, -6}, {i * 4.85f + 1.4f, 26.2f, -4.2f}}, [=](V3 p) { float d = figure(p, {i * 4.85f, U + 1.1f, -5.2f}, 3.6f, 0, 1.1f); for (int k : {-1, 1}) d = smin(d, sdRod(p, {i * 4.85f + k * .3f, U + 3.6f, -5.2f}, {i * 4.85f + k * 1.0f, U + 4.7f, -5.2f}, .22f, .10f), .15f); return d; }, .2f); }
    // the round kiosk
    const V3 O{0, U, -2.75f};
    s.add({{-2.3f, U, -5.2f}, {2.3f, 30.7f, -.4f}}, [=](V3 p) { V3 q = p - O; return max(sqrtf(q.x * q.x + q.z * q.z) - 1.85f, max(-q.y, q.y - 10.4f)); });
    for (float a : {-43.f, 43.f, -98.f, 98.f}) { V3 c = O + V3{sinf(rad(a)) * 2.92f, 0, cosf(rad(a)) * 2.92f}; column(s, c, thCol, 8.3f, .50f, 1.55f); }
    static const float ringE[][2] = {{.30f, 0}, {.60f, .05f}, {.70f, .12f}, {1.45f, .0f}, {1.55f, .12f}, {1.74f, .18f}, {1.88f, .55f}, {2.2f, .82f}, {2.38f, .95f}};
    s.add({{-4.6f, 29.9f, -7.4f}, {4.6f, 32.8f, 1.9f}}, [=](V3 p) { V3 q = p - O; float r = sqrtf(q.x * q.x + q.z * q.z), a = atan2f(q.x, q.z); V3 f{a * 3.42f, p.y, r}; float d = band(f, -99, 99, 0, 3.42f, 30.14f, ringE, 9, 31.74f, .17f, .16f, .30f); float v = fract(f.x / 1.34f) - .5f; float swag = fabsf(p.y - 31.38f + .26f * (1 - 4 * v * v)) - .08f; return d - .07f * smooth(.10f, -.02f, swag) * smooth(30.88f, 30.98f, p.y) * smooth(31.62f, 31.54f, p.y); });
    s.add({{-4.8f, 32.2f, -7.6f}, {4.8f, 33.9f, 2.1f}}, [=](V3 p) { V3 q = p - O; float r = sqrtf(q.x * q.x + q.z * q.z), a = atan2f(q.x, q.z) / TAU * 18; float f = (fract(a) - .5f) / 18 * TAU * 4.2f; V3 e{f, p.y - 32.45f, r - 4.14f}; float w2 = .30f * sqrtf(sat(1 - e.y / .78f)) * smooth(-.2f, .12f, e.y + .1f); return max(max(fabsf(e.x) - w2, fabsf(e.z) - .10f - .05f * cosf(e.x * 22)), max(-.2f - e.y, e.y - .78f)) * .75f; }, .03f);
    s.add({{-4.4f, 32.3f, -7.2f}, {4.4f, 34.5f, 1.7f}}, [=, this](V3 p) { return roof(p, O + V3{0, 12.2f, 0}); });
    s.add({{-2.1f, 34.1f, -4.9f}, {2.1f, 36.6f, -.6f}}, [=, this](V3 p) { V3 c = O + V3{0, 14.0f, 0}; float a = atan2f(p.x - c.x, p.z - c.z); return crown(p, c) - .10f * powf(fabsf(cosf(a * 4)), 2) * smooth(34.5f, 35.8f, p.y); });
    s.add({{-1.3f, 36, -4.1f}, {1.3f, 39, -1.4f}}, [=, this](V3 p) { return urn(p, O + V3{0, 15.86f, 0}) + .04f * fbm(p * 2.2f, 3); });
    s.add({{-1.7f, U, -1.6f}, {1.7f, 22.6f, .4f}}, [](V3 p) { return min(sdBox(p, {0, 21.05f, -.75f}, {1.02f, .75f, .62f}, .03f), sdBox(p, {0, 21.86f, -.7f}, {1.2f, .15f, .78f}, .03f)); });
    s.add({{-1.6f, 21.8f, -1.7f}, {1.6f, 27.2f, .4f}}, [](V3 p) { return figure(p, {0, 22.0f, -.62f}, 4.5f, 0, .35f); }, .15f);
    // rows of climbing holes up both sides
    s.cut({{-16.5f, .5f, -2}, {17, 41, -.2f}}, [](V3 p) { float best = 1e9f; for (int c = 0; c < 4; c++) { float x = c < 2 ? -15.45f + c * .75f : 14.8f + (c - 2) * .75f; float v = p.y / .92f + (c & 1) * .5f, f = (fract(v) - .5f) * .92f; if (hf((int)floorf(v) + 100, c) < .12f) continue; best = min(best, sdBox({p.x - x, f, p.z + 1.1f}, {}, {.17f, .15f, .38f}, .03f)); } return max(best, max(1.4f - p.y, p.y - 40)); });
  }
};

inline Sculpt petraRock(bool carved) {
  Sculpt s; addMountain(s); addRecess(s); static Facade f; if (carved) f.build(s);
  s.add({{-90, -6, -8}, {95, COURT + 2.2f, 262}}, [](V3 p) { float bed = COURT + .10f * gnoise(p * V3{.16f, 0, .16f}) + .035f * gnoise(p * V3{.9f, 0, .9f}); if (p.z > 34) { auto [t, al] = siq().at(p); bed += .004f * max(0.f, al) + .30f * smooth(1.2f, 3.6f, fabsf(t)) * (.6f + .8f * vnoise(p * V3{.35f, 0, .35f})); } else bed += .5f * smooth(26, 44, fabsf(p.x)) + .35f * smooth(33, 36.5f, p.z); return (p.y - bed) * .9f; }, .35f);
  s.skin = [](V3 p) { if (p.y < COURT + .35f) { float k = smooth(COURT + .35f, COURT + .12f, p.y); return rockSkin(p) * (1 - k) - .012f * gnoise(p * 2.4f) * k; } return rockSkin(p); }; s.skinReach = .45f;
  s.look = [](V3 p, V3 n) -> std::pair<uint8_t, uint8_t> { float b = bedding(p); uint8_t tone = clampf(128 + 90 * gnoise({p.x * .02f, b * .55f, p.z * .02f}) + 40 * gnoise({p.x * .04f, b * 1.9f, p.z * .04f}), 0, 255);
    if (n.y > .75f && p.y < COURT + .55f) return {SAND, tone}; if (p.y < .02f && fabsf(p.x) < 14.9f && p.z < 5 && p.z > -.9f) return {STEP, tone}; return {carvedMask(p) > .5f ? CARVED : ROCK, tone}; };
  return s;
}
