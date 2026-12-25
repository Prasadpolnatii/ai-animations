// The play: what every block, piece, lamp and the camera do at every moment. One stage, one flight of the camera.
#pragma once
#include "stage.h"

// ---- time ----
inline std::unordered_map<string, float>& marks() { static std::unordered_map<string, float> m; return m; }
inline float at(const char* k) { auto i = marks().find(k); if (i == marks().end()) die(string("no such moment: ") + k); return i->second; }
inline void loadScore(const string& f) { auto b = Board::bytes(f); string s(b.begin(), b.end()); size_t a = s.find("\"marks\""), e = s.find('}', a); for (size_t p = s.find('{', a); p < e;) { size_t q = s.find('"', p + 1); if (q == string::npos || q > e) break; size_t r = s.find('"', q + 1), c = s.find(':', r); marks()[s.substr(q + 1, r - q - 1)] = atof(s.c_str() + c + 1); p = s.find(',', c); if (p == string::npos) break; } }
inline float over(float x) { x = sat(x); float c = 1.4f, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; }   // a little too far, then back
inline float into(float t, float a, float b) { return sat((t - a) / (b - a)); }

/** Smooth path through timed points; the spacing of the times sets the speed. focus 0: on the point we look at. */
struct Key { float t; V3 from, to; float fov = 50, roll = 0, lens = .05f, focus = 0, bend = 0; };
struct Track { vector<Key> k;
  static float hermite(float a, float b, float ma, float mb, float h, float x) { float x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * a + (x3 - 2 * x2 + x) * h * ma + (-2 * x3 + 3 * x2) * b + (x3 - x2) * h * mb; }
  template <class G> float val(float t, G g) const { const int n = k.size(); int i = 0; while (i < n - 2 && t > k[i + 1].t) i++; auto slope = [&](int j) { if (j <= 0) return (g(k[1]) - g(k[0])) / (k[1].t - k[0].t); if (j >= n - 1) return (g(k[n - 1]) - g(k[n - 2])) / (k[n - 1].t - k[n - 2].t); float a = (g(k[j]) - g(k[j - 1])) / (k[j].t - k[j - 1].t), b = (g(k[j + 1]) - g(k[j])) / (k[j + 1].t - k[j].t); if (a * b <= 0) return 0.f; float h0 = k[j].t - k[j - 1].t, h1 = k[j + 1].t - k[j].t, w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; return (w0 + w1) / (w0 / a + w1 / b); };
    float h = k[i + 1].t - k[i].t, x = (t - k[i].t) / h; if (x < 0) return g(k[0]) + slope(0) * (t - k[0].t); if (x > 1) return g(k[n - 1]) + slope(n - 1) * (t - k[n - 1].t); return hermite(g(k[i]), g(k[i + 1]), slope(i), slope(i + 1), h, x); }
  Cam operator()(float t) const { auto v = [&](V3 Key::*m) { return V3{val(t, [&](const Key& q) { return (q.*m).x; }), val(t, [&](const Key& q) { return (q.*m).y; }), val(t, [&](const Key& q) { return (q.*m).z; })}; }; Cam c; V3 a = v(&Key::from), b = v(&Key::to); c.look(a, b, val(t, [](const Key& q) { return q.fov; }), val(t, [](const Key& q) { return q.roll; })); c.lens = max(0.f, val(t, [](const Key& q) { return q.lens; })); c.bend = sat(val(t, [](const Key& q) { return q.bend; })); float f = val(t, [&](const Key& q) { return q.focus > 0 ? q.focus : len(q.to - q.from); }); c.focus = max(.3f, f); return c; } };
inline void shake(Cam& c, float t, float a) { if (a <= 0) return; V3 n{gnoise({t * 9, 1, 0}) + .5f * gnoise({t * 23, 5, 0}), gnoise({t * 9, 2, 0}) + .5f * gnoise({t * 23, 6, 0}), gnoise({t * 7, 3, 0})}; c.f = norm(c.f + (c.r * n.x + c.u * n.y) * (.020f * a)); c.r = norm(cross(c.f, c.u)); c.u = cross(c.r, c.f); c.spin(n.z * 1.5f * a); }

struct Shot { Cam cam; Grade g; Haze haze; vector<Spark> sparks; };

struct Play {
  Stage& s; vector<float> dice; const V3 SUSA{48.4f, 0, -77.7f}, KING{63, 0, -79}, DOOR{63, 0, -124}, STEP{63, 0, -97}, BOOK{49.0f, 0, -58.6f}, TRAP{63, 0, -43};
  Play(Stage& st, const string& throwFile) : s(st) { auto b = Board::bytes(throwFile); dice.resize(b.size() / 4); memcpy(dice.data(), b.data(), b.size()); }

  // ---- the dice ----
  Xf die(int n, float t) const { float x = clampf(t * 120, 0, 479.99f); int i = x; x -= i; const float *a = &dice[(n * 481 + i) * 7], *b = a + 7; float q[4], sg = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1.f : 1.f, l = 0; for (int k = 0; k < 4; k++) { q[k] = mix(a[3 + k], b[3 + k] * sg, x); l += q[k] * q[k]; } l = 1 / sqrtf(l); float w = q[0] * l, X = q[1] * l, Y = q[2] * l, Z = q[3] * l; Xf r; r.X = {1 - 2 * (Y * Y + Z * Z), 2 * (X * Y + Z * w), 2 * (X * Z - Y * w)}; r.Y = {2 * (X * Y - Z * w), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z + X * w)}; r.Z = {2 * (X * Z + Y * w), 2 * (Y * Z - X * w), 1 - 2 * (X * X + Y * Y)}; r.T = {mix(a[0], b[0], x), mix(a[1], b[1], x), mix(a[2], b[2], x)}; return r * Sc(3.6f); }

  /** At the end time runs backwards: the dice rise from the board to where the film began, and it can start again without a seam. */
  float rewind(float t) const { return 1.30f * powf(1 - into(t, at("last") - .10f, at("end") - .05f), 1.7f); }
  /** 1 while we look straight down from high above. */
  float high(float t) const { return max(ramp(t, at("map") + 1.0f, at("empire") + .1f) * (1 - ramp(t, at("india") - 1.35f, at("india") - .75f)), max(ramp(t, at("else") - .5f, at("else")) * (1 - ramp(t, at("else") + .7f, at("else") + 1.4f)), ramp(t, at("above") + .5f, at("above") + 2.4f) * (1 - ramp(t, at("last") - .1f, at("last") + .9f)))); }

  // ---- the blocks ----
  struct Knock { float t; V3 p; float power; };
  vector<Knock> knocks() const { vector<Knock> k{{1.290f, {25.3f, 0, -93.8f}, 3.4f}, {1.351f, {5.f, 0, -85.1f}, 3.2f}, {2.376f, {32.5f, 0, -64.4f}, 2.0f}, {2.494f, {33.1f, 0, -61.9f}, .8f}, {2.733f, {18.3f, 0, -63.6f}, 1.7f}, {at("order"), SUSA, 4.6f}, {at("mate"), TRAP, 2.6f}, {at("last") - .10f, {25.3f, 0, -93.8f}, 1.7f}, {at("last") - .06f, {5.f, 0, -85.1f}, 1.6f}}; for (int i = 0; i < 4; i++) k.push_back({stepTime(i + 1), queenStop(i + 1), i == 3 ? 1.1f : .55f}); for (int i = 0; i < 4; i++) k.push_back({comeTime(i + 1), comeStop(i + 1), i == 3 ? 1.6f : .9f}); return k; }
  vector<Knock> hits; float hopAt(float u, float v, float t, float& tilt) const { float y = 0; tilt = 0; for (auto& k : hits) { float dt = t - k.t; if (dt <= 0 || dt > 4) continue; float r = hypotf(u - k.p.x, v + k.p.z), A = k.power * expf(-r / 12); if (A < .02f) continue; float x = (dt - r / 34) / (.26f + .17f * sqrtf(A)); if (x <= 0 || x >= 1) continue; y += 4 * A * x * (1 - x); tilt += A * .22f * sinf(PI * x); } return y; }

  /** How long the black tide needs to reach a place this far from Susa: first a creep, then a rush. */
  static float tide(float r) { return .06f + (r < 45 ? r / 15.5f : 2.903f + (r - 45) / 17.f); }
  static bool nearInitial(float u, float v, float reach) { float gv = (106 - v) / 72, gu = u / 72; if (gu < .75f || gv < 0 || gv > 1) return false; float m[3]; board().grid.read(gu, gv, 0, 0, m); return (m[0] - .5f) * 4 > -reach; }
  /** When a block turns over, and what it then shows. 1e9: never. */
  struct Over { std::function<float(int, int, float, float)> when; int side; }; vector<Over> turns;
  void plan() {
    hits = knocks(); const float N = 1e9f; auto far = [](float u, float v, V3 p) { return hypotf(u - p.x, v + p.z); }; auto jig = [](int i, int j, int k) { return .10f * hf(j * 72 + i, k); };
    turns = {
      {[=](int i, int j, float u, float v) { return at("pip") + .10f + far(u, v, {36, 0, -52}) / 105 + jig(i, j, 1); }, S_BOOK},
      {[=](int i, int j, float, float v) { return at("map") + (140 - v) / 92 + jig(i, j, 2); }, S_MAP},
      {[=](int i, int j, float u, float v) { return at("order") + tide(far(u, v, SUSA)) + jig(i, j, 3); }, S_BLACK},
      {[=](int, int, float u, float v) { return fabsf(u - 63) < 1.6f && fabsf(v - 124) < 1.6f ? at("else") + .56f + .09f * (fabsf(u - 63) + fabsf(v - 124)) : N; }, S_GILT},
      {[=](int i, int j, float u, float v) { return u > 54 && v > 67 && v < 132 && !(fabsf(u - 63) < 1.6f && fabsf(v - 124) < 1.6f) ? at("hall") - .1f + far(u, v, DOOR) / 42 + jig(i, j, 4) : N; }, S_CHECK},
      {[=](int i, int j, float u, float v) { return v > 88 && v < 106 && nearInitial(u, v, .55f) ? at("yod") + far(u, v, STEP) / 15 + jig(i, j, 5) : N; }, S_GRID},
      {[=](int, int, float u, float v) { int n = hour(u, v); return n < 0 ? N : at("two") + .35f + n * .085f; }, S_GILT},
      {[=](int i, int j, float u, float v) { return v > 70 && v < 88 && hour(u, v) >= 0 && !nearInitial(u, v, .55f) ? at("he") + .15f + fmodf(atan2f(u - 63, v - 79) + TAU, TAU) * .16f + jig(i, j, 6) : N; }, S_CHECK},
      {[=](int i, int j, float u, float v) { return v > 70 && v < 88 && nearInitial(u, v, .55f) ? at("he") + fmodf(atan2f(u - 63, v - 79) + TAU, TAU) * .16f + jig(i, j, 6) : N; }, S_GRID},
      {[=](int i, int j, float u, float v) { return u > 44 && v > 54 && v < 70 ? at("page") + .02f + fabsf(u - 58) / 26 + jig(i, j, 7) : N; }, S_BOOK},
      {[=](int i, int j, float u, float v) { return v > 52 && v < 70 && nearInitial(u, v, .55f) ? at("vav") + (70 - v) / 24 + jig(i, j, 8) : N; }, S_GRID},
      {[=](int i, int j, float u, float v) { return v > 34 && v < 52 && nearInitial(u, v, .55f) ? at("he2") + far(u, v, TRAP) / 16 + jig(i, j, 9) : N; }, S_GRID},
      {[=](int i, int j, float u, float v) { return v > 34 && v < 106 && nearInitial(u, v, .55f) ? N : at("mate") + .05f + far(u, v, TRAP) / 62 + jig(i, j, 10); }, S_GOLDMAP},
      {[=](int i, int j, float u, float v) { return at("grid") + (92 - min(92.f, far(u, v, {36, 0, -70}))) / 60 + jig(i, j, 11) * 1.5f; }, S_GRID},
      {[=](int i, int j, float u, float v) { return at("last") + .05f + far(u, v, {15, 0, -90}) / 70 + jig(i, j, 12); }, S_MAP}}; }
  /** Twelve golden hours round the king who cannot sleep: which one lies here, or -1. */
  static int hour(float u, float v) { for (int n = 0; n < 12; n++) { float a = n * TAU / 12, x = 63 + 8.1f * sinf(a), z = 79 + 8.1f * cosf(a); if (max(fabsf(u - x), fabsf(v - z)) < (n % 3 ? .62f : 1.1f)) return n; } return -1; }
  /** The open book in the floor: two curved pages, a deep fold between them. */
  static float leaf(float u) { float p = fabsf(u - 58) / 14; return 2.5f * (1 - powf(1 - min(1.f, p / .30f), 2.2f)) * (1 - .55f * p) + .25f; }
  static constexpr float FLIP = .38f;
  struct State { int from, to; float t0; bool turning; };
  State state(int i, int j, float t) const { const float u = i + .5f, v = j + .5f; State r{S_MAP, S_MAP, -9, false}; for (auto& k : turns) { float a = k.when(i, j, u, v); if (a > 1e8f) continue; if (t < a) break; r.from = r.to; r.to = k.side; r.t0 = a; r.turning = t < a + FLIP; if (r.turning) break; } return r; }

  /** How high a block stands, apart from knocks and turning. */
  float height(int i, int j, float t) const {
    const float u = i + .5f, v = j + .5f; float y = 0;
    if (t > at("map") - .2f && t < at("map") + 2.2f) { float d = (v - (140 - 92 * (t - at("map")))) / 3.4f; y += 6.5f * expf(-d * d) * (.80f + .35f * hf(j * 72 + i, 61)) * ramp(t, at("map") - .2f, at("map") + .15f); }        // the crest of the flood that brings the map
    if (int p = board().province(i, j)) { float up = at("empire") + p / 127.f * 1.35f, a = over(into(t, up, up + .45f)), gone = at("order") + tide(hypotf(u - SUSA.x, v + SUSA.z)); y += .95f * a * (1 - ramp(t, gone - .1f, gone + .25f)); }
    // the king's hall: pillars rise on both sides, steps lead up to him
    if (t > at("hall") - .5f && t < at("two") + 1.6f) { bool side = (i >= 55 && i <= 56) || (i >= 69 && i <= 70); int n = (j - 82) / 6; if (side && j >= 82 && j < 130 && (j - 82) % 6 < 2) { float a = at("hall") + .05f + (7 - n) * .115f, b = at("two") - .1f + n * .05f; y += 27 * over(into(t, a, a + .55f)) * (1 - ramp(t, b, b + .7f)); } }
    if (t > at("hall") - .5f && t < at("three") + 1) { float r = max(fabsf(u - KING.x), fabsf(v + KING.z)), h = r < 3.6f ? 2.4f : r < 5.2f ? 1.6f : r < 6.8f ? .8f : 0; if (h > 0) y += h * ramp(t, at("hall") + .1f, at("hall") + .9f) * (1 - ramp(t, at("three") - .2f, at("three") + .7f)); }
    // the sleepless night: the floor tosses and turns round him
    { float a = ramp(t, at("two"), at("two") + .5f) * (1 - ramp(t, at("three") - .5f, at("three") + .1f)); if (a > 0) { float r = hypotf(u - KING.x, v + KING.z), q = atan2f(u - KING.x, v + KING.z); if (r > 7 && r < 26) y += a * .85f * smooth(7, 9, r) * smooth(26, 16, r) * (.5f + .5f * sinf(q * 3 + r * .55f - (t - at("two")) * 7.5f)); } }
    // the king's book rises out of the floor and opens; letters lift a little where they are being read
    if (t > at("page") && t < at("four") + 1 && u > 44 && v > 54 && v < 70) { float a = at("page") + .10f + fabsf(u - 58) / 26; y += leaf(u) * over(into(t, a, a + .6f)) * (1 - ramp(t, at("vav") - .1f + (70 - v) / 24, at("vav") + .3f + (70 - v) / 24)); float ago = since(t, u, v); if (ago > 0 && ago < 4 && v < 69 && v > 55) y += .22f * ago * expf(-ago * 1.6f) * 4; if (j == 55 && u > 46 && u < 52 && ago > 0) y += .55f * over(ago * 1.5f) * (1 - ramp(t, at("vav") - .1f + (70 - v) / 24, at("vav") + .3f + (70 - v) / 24)); }
    // seen from above: each word of the queen is lifted out of the board as it is read
    if (t > at("grid") + 2 && t < at("name") + 1.2f && v > 34 && v < 106) { int row = clampf(floorf((106 - v) / 18), 0, 3); float a = wordTime(row), m[3]; board().grid.read(u / 72, (106 - v) / 72, 0, 0, m); if ((m[0] - .5f) * 4 > -.55f) y += 1.5f * over(into(t, a, a + .34f)) * (1 - ramp(t, at("name") - .1f + row * .05f, at("name") + .45f + row * .05f)); }
    // the trap opens under the man who built it
    if (t > at("trap") && t < at("above") + 1) { float r = hypotf(u - TRAP.x, v + TRAP.z), shut = 1 - ramp(t, at("mate") - .15f, at("mate") + .25f); if (r < 11) { float a = at("trap") + .10f + r * .075f + .05f * hf(j * 72 + i, 77); y -= (r < 4.6f ? 46 : (11 - r) * (11 - r) * .34f) * easeIn(into(t, a, a + 1.1f), 2.2f) * shut; } }
    return y; }
  /** How many lines of the king's book have been read to him: 14 on the right page, 14 on the left; the last one, with the name, slowly. */
  float progress(float t) const { const float a = at("page"), e = at("jew"); return 14 * into(t, a + .95f, a + 2.05f) + 13 * powf(into(t, a + 2.12f, e - .62f), .85f) + into(t, e - .60f, e - .10f); }
  /** How long ago the letter in this place was read, in lines; below 0: not yet. */
  float since(float t, float u, float v) const { float line = 68.5f - v, c = u > 57.5f ? (70.5f - u) / 12 : (56.5f - u) / 12; return progress(t) - (line + (u > 57.5f ? 0 : 14) + sat(c)); }

  struct Pose { float y, ang, tx, tz; };
  Pose pose(const State& q, int i, int j, float t) const { float tilt, y = height(i, j, t) + hopAt(i + .5f, j + .5f, t, tilt); Pose p{y, 0, 0, 0}; if (tilt > 0) { p.tx = tilt * (hf(j * 72 + i, 31) * 2 - 1); p.tz = tilt * (hf(j * 72 + i, 32) * 2 - 1); } if (q.turning) { float x = into(t, q.t0, q.t0 + FLIP); p.ang = PI * ease(x); p.y += .82f * sinf(PI * x); } return p; }
  static Xf place(int i, int j, const Pose& p, bool under) { Xf x = Tr(i + .5f, p.y - .25f, -(j + .5f)); if (p.tx || p.tz) x = x * Rx(p.tx) * Rz(p.tz); return x * Rx(p.ang + (under ? PI : 0)) * Tr(0, .25f, 0); }

  /** The four words of the queen light up one after another, from the top down. */
  float wordTime(int row) const { return at("grid") + 2.28f + row * .50f; }
  float letterTime(int row) const { return at("name") + row * .33f; }
  float flare(int row, float t) const { float a = letterTime(row); return 1.5f * into(t, a, a + .10f) * mix(1.f, .09f, ramp(t, a + .1f, a + .9f)); }        // the four first letters light up and rise, one after another
  void light(Thing& T, int side, int i, int j, float t) const { const float u = i + .5f, v = j + .5f; T.k[0] = side; T.k[1] = 0; T.k[2] = 0; T.k[3] = 0;
    if (side == S_BOOK) { if (t < at("map") + 4) { float bar = mix(14.f, 150.f, powf(into(t, at("book") + .4f, at("map") + .3f), 1.25f)); const float own = .11f * ramp(t, at("book"), at("book") + .5f) * (1 - ramp(t, at("map") + .6f, at("map") + 1.05f)); T.k[1] = own * (.55f + .9f * hf(j * 72 + i, 71) * (.6f + .4f * sinf(t * 2.1f + 9 * hf(j * 72 + i, 72)))) + (1.5f + own * 9) * expf(-powf((v - bar) / 2.4f, 2)); } else { T.k[3] = 1; float ago = since(t, u, v), on = ago <= 0 ? 0 : .06f + 1.5f * expf(-ago * .60f); if (j == 55 && u > 46 && u < 52 && ago > 0) on = 1.25f + .6f * ramp(t, at("jew") - .1f, at("jew") + .2f); T.k[1] = on * (1 - .6f * ramp(t, at("four") - .3f, at("four") + .4f)); } }
    if (side == S_MAP) { int p = board().province(i, j); if (p) { float up = at("empire") + p / 127.f * 1.35f; T.k[3] = t > at("mate") ? 0 : ramp(t, up - .1f, up + .2f); T.k[1] = 1.6f * ramp(t, up - .05f, up + .1f) * (1 - ramp(t, up + .15f, up + .9f)); } }
    if (side == S_BLACK) { T.k[2] = 1 - ramp(t, at("one") + .2f, at("one") + 1.6f); T.k[1] = ramp(t, at("else") - .75f, at("else") - .1f) * (1 - ramp(t, at("else") + .95f, at("else") + 1.7f)); }                    // the map in the dark: only its coasts, in gold
    if (side == S_GILT) T.k[1] = t > at("two") ? .28f : .35f * (1 - .7f * ramp(t, at("one"), at("one") + 1)) + 2.6f * expf(-max(0.f, t - at("else") - .75f) * 2.4f);
    if (side == S_GRID) { bool late = t > at("grid") - .1f; T.k[3] = late ? 1 : 0; T.k[2] = late ? 1 : 0; int row = clampf(floorf((106 - v) / 18), 0, 3); float t0 = row == 0 ? at("yod") : row == 1 ? at("he") : row == 2 ? at("vav") : at("he2"), glow = .16f + 1.1f * ramp(t, t0, t0 + .3f) * (1 - ramp(t, t0 + .5f, t0 + 2.2f)); if (t > at("name") - .5f) glow = max(glow, flare(row, t)); T.k[1] = glow; if (late) { float a = wordTime(row), all = ramp(t, wordTime(0) - .3f, wordTime(0)) * (1 - ramp(t, wordTime(3) + .6f, wordTime(3) + 1.0f)), mine = ramp(t, a, a + .16f); T.k[2] = mix(1.f, mix(.55f, 1 + .75f * expf(-max(0.f, t - a - .16f) * 2.2f), mine), all); } if (late && t > at("name")) T.k[2] = mix(1.f, .34f, ramp(t, at("name"), at("name") + .8f)); } }

  void blocks(float t, float dt) {
    vector<vector<Thing>> row(Board::NJ); const Model *flat = &s.get("flat"), *post = &s.get("post");
    parfor(Board::NJ, [&](int j) { auto& out = row[j]; for (int i = 0; i < Board::NI; i++) { const int n = j * Board::NI + i; State q = state(i, j, t); Pose b = pose(q, i, j, t), a = pose(q, i, j, t - dt); const bool moves = fabsf(a.y - b.y) > 1e-4f || fabsf(a.ang - b.ang) > 1e-4f || fabsf(a.tx - b.tx) > 1e-4f;
        auto side = [&](int what, bool under) { Thing T; T.skin = T_TILE; T.seed = n; T.g = what == S_MAP || what == S_GOLDMAP ? s.relief[n].get() : flat; T.b = place(i, j, b, under); T.a = place(i, j, a, under); T.moves = moves; light(T, what, i, j, t); out.push_back(T); };
        if (q.turning) { side(q.from, false); side(q.to, true); } else side(q.to, false);
        if (b.y > .20f && !q.turning && b.tx == 0) { Thing T; T.skin = T_PLAIN; T.g = post; T.b = Tr(i + .5f, b.y - .25f, -(j + .5f)) * Sc(1, b.y + 1.4f, 1); T.a = Tr(i + .5f, a.y - .25f, -(j + .5f)) * Sc(1, max(.05f, a.y + 1.4f), 1); T.moves = moves; T.k[0] = q.to == S_MAP || q.to == S_GOLDMAP || (q.to == S_BOOK && t > at("order")); T.k[2] = b.y > 5; out.push_back(T); } } }, 4);
    for (auto& r : row) s.w.things.insert(s.w.things.end(), r.begin(), r.end()); }

  // ---- the pieces ----
  void put(const char* g, const Xf& a, const Xf& b, int skin, uint32_t seed = 1, float glow = 0) { Thing T; T.g = &s.get(g); T.a = a; T.b = b; T.moves = len(a.T - b.T) + len(a.X - b.X) + len(a.Y - b.Y) > 1e-4f; T.skin = skin; T.seed = seed; T.k[1] = glow; s.w.things.push_back(T); }
  /** Something set down from place to place by a hand nobody sees: lifted, carried, put down. */
  static V3 carry(V3 a, V3 b, float x, float high) { float k = ease(x); return mix(a, b, k) + V3{0, high * powf(max(0.f, sinf(PI * sat(x))), .8f), 0}; }
  float stepTime(int n) const { return at("walk") + n * (at("yod") - at("walk")) / 4; }
  V3 queenStop(int n) const { return mix(DOOR, STEP, n / 4.f); }
  Xf queenAt(float t) const { float rise = easeOut(into(t, at("one") + .1f, at("one") + 2.3f), 2.4f); V3 p = DOOR + V3{0, mix(-13.f, 0.f, rise), 0}; for (int n = 0; n < 4; n++) { float b = stepTime(n + 1), a = b - .36f; if (t > a) p = carry(queenStop(n), queenStop(n + 1), into(t, a, b), 1.5f); } return Tr(p) * Ry(rise * 2.6f) * Sc(2.4f); }
  float comeTime(int n) const { return at("four") + .9f + n * (at("he2") - at("four") - .9f) / 4; }
  V3 comeStop(int n) const { return mix(V3{63, 0, -8}, TRAP, n / 4.f); }
  Xf vizierAt(float t) const {
    if (t < at("else")) { float x = t - at("order"); float y = x < 0 ? min(90.f, 60 * -x + 260 * x * x) : 0; if (x > 0) y = -.35f * expf(-x * 9) * sinf(x * 40); y -= 20 * ramp(t, at("else") - .6f, at("else")); return Tr(SUSA + V3{0, y, 0}) * Sc(2.9f); }
    V3 p = comeStop(0); for (int n = 0; n < 4; n++) { float b = comeTime(n + 1), a = b - .40f; if (t > a) p = carry(comeStop(n), comeStop(n + 1), into(t, a, b), 1.7f); } float f = t - at("trap") - .25f; Xf x = Tr(p); if (f > 0) { float lean = min(2.6f, .10f * f + 1.15f * f * f), drop = f > .45f ? 21 * (f - .45f) * (f - .45f) : 0; x = Tr(p + V3{1.0f * f, -drop, 0}) * Turn({.35f, 0, -1}, lean) ; } return x * Ry(PI) * Sc(2.8f); }
  Xf knightAt(int n, float t) const { const float A[9] = {-100, -58, -20, 22, 62, 104, 150, 196, 232}; V3 d{sinf(rad(A[n])), 0, -cosf(rad(A[n]))}; float t0 = at("order") + .30f + .05f * n, x = (t - t0) / .60f; int h = max(0, (int)floorf(x)); float q = x < 0 ? 0 : x - h, L = 9.4f; V3 p = SUSA + d * (6 + L * (h + ease(q))) + V3{0, 5.2f * 4 * q * (1 - q), 0}; float pitch = x < 0 ? 0 : (q - .5f) * .75f; float out = 1 - ramp(t, t0 - .15f, t0 + .05f); p.y -= 12 * out; p.y -= 30 * ramp(t, at("else") - .7f, at("else") + .1f); return Tr(p) * Ry(atan2f(d.x, d.z)) * Rx(pitch) * Sc(2.3f); }
  void pieces(float t, float dt) {
    auto both = [&](const char* g, std::function<Xf(float)> f, int skin, uint32_t seed, float glow = 0) { put(g, f(t - dt), f(t), skin, seed, glow); };
    put("floor", Tr(0, -1.6f, 0), Tr(0, -1.6f, 0), T_PLAIN); put("frame", Xf{}, Xf{}, T_PLAIN); if (t > at("trap") - .1f && t < at("above")) put("shaft", Tr(TRAP), Tr(TRAP), T_BLACK, 8); if (t > at("name") - .1f) for (int r = 0; r < 4; r++) both(("wall" + std::to_string(r)).c_str(), [=, this](float q) { return Tr(0, mix(-4.5f, .02f, easeOut(into(q, letterTime(r), letterTime(r) + .75f), 3)) - 4.8f * ramp(q, at("last") + .30f + .06f * r, at("last") + .72f + .06f * r), 0); }, T_GOLD, 80 + r, .42f * flare(r, t)); for (int k = 0; k < 10; k++) for (float x : {-24.f, 96.f, -58.f, 130.f}) { Xf q = Tr(x, -1.6f, 22.f - k * 23); put("column", q, q, T_IVORY, k * 4 + (int)x); }
    if (t < at("book") - .03f) for (int n = 0; n < 2; n++) both("die", [=, this](float q) { return die(n, max(0.f, q)); }, T_DIE, 5 + n);
    if (t > at("last") - .7f) for (int n = 0; n < 2; n++) both("die", [=, this](float q) { Xf x = die(n, rewind(q)); x.T.y -= 13 * (1 - ramp(q, at("last") - .6f, at("last") - .08f)); return x; }, T_DIE, 5 + n);
    if (t > at("map") - .6f && t < at("order") + 3) { auto sign = [&](const char* w, float x, float y, float z, float k, float t0) { both(w, [=](float q) { float r = over(into(q, t0, t0 + .5f)); return Tr(x, mix(-7.f, y, r), z) * Sc(k); }, T_GOLD, 3); }; sign("INDIA", 30, .12f, -22, 1.5f, at("india") - 1.02f); sign("ETHIOPIA", 17, 1.35f, -111, .60f, at("india") + .55f); }
    if ((t > at("order") - .4f && t < at("else") + .1f) || t > at("four")) if (t < at("mate") + .1f) both("vizier", [this](float q) { return vizierAt(q); }, T_BLACK, 9);
    if (t > at("order") && t < at("else") + .2f) for (int n = 0; n < 9; n++) both("knight", [=, this](float q) { return knightAt(n, q); }, T_BLACK, 20 + n);
    auto leave = [&](float q) { return -16 * ramp(q, at("above") + .4f, at("above") + 1.6f); };
    if (t > at("one") && t < at("above") + 1.6f) both("queen", [&, this](float q) { Xf x = queenAt(q); x.T.y += leave(q); return x; }, T_IVORY, 2, .12f * ramp(t, at("yod"), at("yod") + .4f));
    if (t > at("hall") - .1f && t < at("above") + 1.6f) { both("king", [&, this](float q) { float r = over(into(q, at("hall") + .35f, at("hall") + 1.1f)), dais = 2.4f * (1 - ramp(q, at("three") - .2f, at("three") + .7f)); float toss = ramp(q, at("two") + .2f, at("two") + .7f) * (1 - ramp(q, at("three") - .3f, at("three"))); return Tr(KING + V3{0, mix(-15.f, dais, r) + leave(q), 0}) * Ry(PI + toss * .5f * sinf((q - at("two")) * 5.1f)) * Rz(toss * .035f * sinf((q - at("two")) * 3.7f)) * Sc(2.7f); }, T_IVORY, 1);
      both("rod", [&, this](float q) { float r = over(into(q, at("hall") + .4f, at("hall") + 1.1f)), low = ease(into(q, at("yod") - .15f, at("yod") + .35f)), dais = 2.4f * (1 - ramp(q, at("three") - .2f, at("three") + .7f)); float hand = -TAU * 2 * ease(into(q, at("two") + .30f, at("three") - .1f)); return Tr(KING) * Ry(hand) * Tr(2.6f * (1 - ramp(q, at("two"), at("two") + .4f)), mix(-15.f, dais + 4.6f, r) + leave(q), -1.6f) * Rx(-low * 1.42f) * Tr(0, mix(-4.4f, -1.5f, low), 0) * Sc(2.2f); }, T_GOLD, 4, 1.2f * ramp(t, at("yod"), at("yod") + .3f) * (1 - ramp(t, at("two") + .4f, at("two") + 1.4f))); }
    if (t > at("hall") && t < at("two") + 1.2f) for (int n = 0; n < 10; n++) { int k = n / 2; float side = n & 1 ? 1 : -1; V3 p{63 + side * 4.7f, 0, -(88.f + k * 6)}; both("guard", [=, this](float q) { float up = over(into(q, at("hall") + .15f + (5 - k) * .10f, at("hall") + .7f + (5 - k) * .10f)), pass = queenAt(q).T.z, bow = ramp(q, at("die") + (5 - k) * .04f, at("die") + .28f + (5 - k) * .04f) * (1 - ramp(pass, p.z - 17.f, p.z - 11.f)); return Tr(p + V3{0, mix(-15.f, 0.f, up) - 16 * ramp(q, at("two") + .1f, at("two") + .9f), 0}) * Rz(side * bow * .52f) * Ry(side > 0 ? PI : 0) * Sc(2.2f); }, T_BLACK, 40 + n); }
    if (t > at("jew") - .2f && t < at("above") + 1.6f) both("pawn", [&, this](float q) { float r = over(into(q, at("jew") - .1f, at("jew") + .5f)), on = leaf(BOOK.x) * (1 - ramp(q, at("vav") + .37f, at("vav") + .77f)); return Tr(BOOK + V3{0, mix(-7.f, on, r) + leave(q), 0}) * Sc(1.9f); }, T_IVORY, 7, .10f * ramp(t, at("jew"), at("jew") + .3f));
    if (t > at("four") - .1f && t < at("mate") + .1f) { for (int n = 0; n < 2; n++) both("die", [=, this](float q) { float a = at("four") + .3f; Xf x = die(n, 2.0f + clampf(q - a, 0, 1.6f)), e = die(n, 3.6f); V3 to = n ? V3{54.5f, 0, -36} : V3{70.4f, 0, -33.5f}; x.T = V3{x.T.x - e.T.x, x.T.y, x.T.z - e.T.z} * .62f + to; x.X *= .62f; x.Y *= .62f; x.Z *= .62f; x.T.y -= 16 * ramp(q, at("trap") + .3f, at("trap") + 1.3f); return x; }, T_DIE, 5 + n);
      for (float side : {-1.f, 1.f}) both("door", [=, this](float q) { float o = ease(into(q, at("four") + .15f, at("four") + 1.5f)), up = 1 - ramp(q, at("trap") - .1f, at("trap") + .8f); return Tr(63 + side * 9.2f, -30 * (1 - up), -26.5f) * Ry(side * -o * 1.75f) * Sc(side, 1, 1); }, T_BLACK, 60); } }

  // ---- lamps ----
  static Panel lamp(V3 p, V3 to, float a, float b, V3 col, float tight = 0, float beam = 0) { V3 n = norm(to - p), x = norm(cross(fabsf(n.y) > .95f ? V3{0, 0, 1} : V3{0, 1, 0}, n)), y = cross(n, x); return {p, x * a, y * b, col, tight, false, beam}; }
  void lamps(float t, const Cam& c) {
    auto& P = s.w.panels; P.clear(); auto when = [&](const char* a, float before, float after, const char* b, float b0, float b1) { return ramp(t, at(a) - before, at(a) + after) * (1 - ramp(t, at(b) + b0, at(b) + b1)); };
    // how bright the great soft light is: day over the map, night in the story, day again at the end
    float day = .62f; auto turnTo = [&](const char* k, float a, float b, float v) { day = mix(day, v, ramp(t, at(k) + a, at(k) + b)); }; turnTo("pip", 0, .6f, .10f); turnTo("map", -.35f, .5f, .80f); turnTo("order", .2f, 1.6f, .42f); turnTo("order", 2.4f, 3.2f, .10f); turnTo("else", -.55f, -.1f, .50f); turnTo("else", .55f, 1.3f, .07f); turnTo("one", 0, 1, .10f); turnTo("two", 0, 1, .05f); turnTo("three", 0, 1, .09f); turnTo("four", 0, 1, .035f); turnTo("mate", 0, .7f, .85f); turnTo("grid", 0, 1.6f, .62f); turnTo("name", -.4f, .6f, .42f); turnTo("dive", .1f, 1.0f, .30f); turnTo("last", .1f, 1.7f, .62f);
    V3 mid = c.p + c.f * 22; mid.y = 0; mid.x = clampf(mid.x, 14, 60); mid.z = clampf(mid.z, -126, -12); const float up = high(t); mid = mix(mid, V3{36, 0, -70}, up);
    P.push_back(lamp(mid + mix(V3{-26, 62, 4}, V3{-118, 74, 60}, up), mid, mix(34.f, 46.f, up), mix(34.f, 46.f, up), V3{1.f, .955f, .87f} * (mix(7.2f, t < at("order") ? 23.f : 17.f, up) * day)));
    V3 cool{.45f, .70f, 1.f}, warm{1.f, .72f, .42f}; float rim = mix(1.f, .8f, up) * mix(1.f, .5f, 1 - sat(day * 4)); P.push_back(lamp(mid + V3{-74, 30, -40}, mid + V3{0, 6, 0}, 6, 30, cool * (20 * rim))); P.push_back(lamp(mid + V3{78, 26, -34}, mid + V3{0, 4, 0}, 5, 26, warm * (17 * rim)));
    auto spot = [&](V3 p, V3 to, float k, V3 col, float tight, float beam, float size = 1.6f) { if (k > .001f) P.push_back(lamp(p, to, size, size, col * k, tight, beam)); };
    V3 white{1.f, .93f, .80f}, gold{1.f, .77f, .42f};
    { bool late = t > at("last") - 1; V3 q = die(0, late ? rewind(t) : min(t, 3.4f)).T; spot({q.x - 16, 104, q.z + 14}, q, 1500 * (late ? ramp(t, at("last"), at("last") + 1.4f) : 1 - ramp(t, at("pip") + .2f, at("book"))), white, 210, .0032f, 2.6f); }
    { float bar = when("order", .25f, .15f, "else", -.7f, -.1f); spot(SUSA + V3{6, 96, 10}, SUSA, 1900 * bar, white, 190, .0045f, 2.2f); }
    { float k = when("order", -1.7f, 2.3f, "else", -1.0f, -.2f); if (k > .001f) { V3 d = norm(V3{sinf(rad(-20)), 0, -cosf(rad(-20))}); Panel q = lamp(SUSA - d * 16 + V3{0, 19, 0}, SUSA + d * 40 + V3{0, 5, 0}, 15, 8, V3{.80f, .90f, 1.f} * (26 * k), 5, .0030f); P.push_back(q); } }        // behind the horses
    spot(DOOR + V3{0, 78, 3}, DOOR + V3{0, 4, 0}, 2600 * when("else", -.95f, 1.5f, "hall", .2f, 1.4f), gold, 520, .0045f); spot(DOOR + V3{-26, 34, 22}, DOOR + V3{0, 7, 0}, 520 * when("one", .1f, .9f, "hall", .4f, 1.4f), white, 60, 0, 3);
    { V3 q = queenAt(t).T; q.y = 0; spot(q + V3{-5, 58, 16}, q + V3{0, 5, 0}, 2500 * when("hall", 0, .8f, "two", .5f, 1.6f), white, 300, .0045f); }
    { float k = when("one", -.25f, 1.2f, "two", -.40f, -.06f); if (k > .001f) { V3 q = queenAt(t).T; q.y = 0; V3 side = c.p - q; side.y = 0; side = norm(side); V3 left{-side.z, 0, side.x}; V3 from = q + side * 15 + left * 13 + V3{0, 17, 0}; P.push_back(lamp(from, q + V3{0, 7.5f, 0}, 5.5f, 5.5f, V3{1.f, .89f, .72f} * (9.5f * k))); } }        // the light goes with the camera and stays on her face
    spot(KING + V3{-6, 60, 20}, KING + V3{0, 7, 0}, 2300 * when("hall", -.4f, 1.2f, "two", 0, .6f), gold, 330, .0045f); { float a = (t - at("two")) * 1.75f + 2.2f; spot(KING + V3{cosf(a) * 40, 23, sinf(a) * 40}, KING + V3{0, 1, 0}, 2300 * when("two", -.1f, .7f, "three", -.4f, .4f), {.66f, .80f, 1.f}, 34, .0012f, 1.4f); }
    spot({30, 40, -44}, {58, 0, -62}, 130 * when("page", -.1f, .7f, "four", -.3f, .4f), V3{.70f, .84f, 1.f}, 30, 0, 3); spot({78, 30, -36}, {60, 0, -62}, 46 * when("page", -.1f, .7f, "four", -.3f, .4f), V3{1.f, .80f, .52f}, 20, 0, 4); spot(BOOK + V3{-10, 44, 16}, BOOK + V3{0, 2, 0}, 2000 * when("jew", .2f, .3f, "four", -.2f, .6f), white, 420, .005f);
    if (t > at("four") - .2f && t < at("mate")) { float k = ramp(t, at("four") + .15f, at("four") + 1.2f) * (1 - ramp(t, at("trap") + .2f, at("trap") + 1)); Panel q = lamp({63, 13, 6}, {63, 7, -60}, 8.5f, 13, V3{1.f, .88f, .66f} * (24 * k), 3, .0042f); q.seen = true; P.push_back(q); spot(TRAP + V3{-14, 50, -22}, TRAP + V3{0, 6, 0}, 1500 * when("he2", .5f, .3f, "mate", -.6f, 0), white, 260, .003f); spot(TRAP + V3{0, 60, 0}, TRAP - V3{0, 40, 0}, 2600 * when("trap", 0, .5f, "mate", -.3f, 0), gold, 200, .004f, 2); }
    if (t > at("mate") - .2f && t < at("above") + 3) spot({30, 120, -30}, {40, 0, -76}, 900 * when("mate", .05f, .5f, "above", .5f, 2.6f), gold, 26, .0008f, 4);
    if (t > at("name") - .3f && t < at("last") + .3f) { float k = ramp(t, at("name") - .2f, at("name") + 1.2f) * (1 - ramp(t, at("last") - .5f, at("last") + .2f)); P.push_back(lamp({104, 30, -58}, {63, 2, -62}, 4, 44, V3{1.f, .90f, .72f} * (15 * k))); P.push_back(lamp({22, 34, -40}, {63, 2, -64}, 5, 30, V3{.80f, .90f, 1.f} * (8 * k))); P.push_back(lamp({66, 60, 34}, {63, 0, -60}, 26, 5, V3{1.f, .95f, .84f} * (9 * k))); }        // light for the gold to mirror
    if (t > at("dive") - .2f) { float k = ramp(t, at("dive"), at("dive") + 1) * (1 - ramp(t, at("last") - .5f, at("last") + .2f)); spot({44, 84, -30}, {63, 2, -66}, 1500 * k, white, 60, .0010f, 4); float low = ramp(t, at("dive") + .75f, at("dive") + 1.2f) * k; P.push_back(lamp({60, 30, 26}, {63, 3, -44}, 26, 9, V3{1.f, .95f, .85f} * (1.7f * low))); } }

  // ---- the flight ----
  struct Leg { float from, blend; std::function<Cam(float)> go; }; vector<Leg> legs; void fly();
  Cam camera(float t) const { size_t i = 0; while (i + 1 < legs.size() && t >= legs[i + 1].from) i++; Cam c = legs[i].go(t); if (i > 0 && legs[i].blend > 0 && t < legs[i].from + legs[i].blend) { float k = ramp(t, legs[i].from, legs[i].from + legs[i].blend); c = Cam::between(legs[i - 1].go(t), c, k); } float q = 0; for (auto& k : hits) { float dt = t - k.t; if (dt > 0 && dt < 1.2f) q += k.power * expf(-dt * 5.5f) / (1 + len(c.p - k.p) * .035f); } shake(c, t, min(2.6f, q)); return c; }

  Shot at_(float t, float shutter) { Shot o; const float dt = shutter / 30; s.w.things.clear(); blocks(t, dt); pieces(t, dt); o.cam = camera(t); lamps(t, o.cam); mood(t, o); return o; }
  void mood(float t, Shot& o) const {
    Grade& g = o.g; g.exposure = 1.16f; g.contrast = 1.38f; g.bloom = .070f; float dark = ramp(t, at("else") - .5f, at("else")) * (1 - ramp(t, at("mate"), at("mate") + .5f)); o.haze.thick = mix(.0030f, .0048f, dark); o.haze.col = mix(V3{.014f, .021f, .034f}, V3{.005f, .008f, .016f}, dark); o.haze.thick *= 1 - .85f * high(t);
    g.fade = max(max(0.f, 1 - fabsf(t - at("book")) / .10f), max(0.f, 1 - fabsf(t - at("mate") + .02f) / .06f)); g.white = .80f * into(t, at("mate"), at("mate") + .04f) * (1 - ramp(t, at("mate") + .04f, at("mate") + .42f)); g.white = max(g.white, .30f * into(t, at("order") - .03f, at("order")) * (1 - ramp(t, at("order"), at("order") + .22f)));
    const Cam& c = o.cam; const float rush = len(c.p - camera(t - .02f).p) * 50, calm = 1 / (1 + rush * rush / 90); for (int i = 0; i < 420; i++) { V3 r = hv(i, 901), q = hv(i, 902); const float S = 34; V3 p{r.x * S + t * (.5f - q.x), r.y * S * .8f + t * (.35f + .5f * q.y), r.z * S + t * (.5f - q.z)}; V3 lo = c.p - v3(S / 2); p = {lo.x + fmodf(fmodf(p.x - lo.x, S) + S, S), lo.y + fmodf(fmodf(p.y - lo.y, S * .8f) + S * .8f, S * .8f), lo.z + fmodf(fmodf(p.z - lo.z, S) + S, S)}; if (p.y < .1f) continue; float d = len(p - c.p); if (d < .8f) continue; o.sparks.push_back({p, p, mix(V3{1.f, .80f, .50f}, V3{.6f, .8f, 1.f}, q.x > .7f ? 1.f : 0.f) * (.50f * calm * smooth(S / 2, S / 4, d) * (.4f + .6f * sinf(t * (1 + 3 * q.y) + i))), .012f + .016f * q.z}); if (o.sparks.back().col.x <= 0) o.sparks.pop_back(); } }
};
