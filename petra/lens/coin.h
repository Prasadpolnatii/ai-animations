// A silver drachm of Aretas IV: his long-haired portrait and the words that ring it. Radius 1; scaled when placed.
#pragma once
#include "light.h"
#include "sculpt.h"

struct CoinArt {
  Tex legend; vector<std::pair<float, float>> face;
  static float seg(float x, float y, float ax, float ay, float bx, float by) { float dx = bx - ax, dy = by - ay, t = sat(((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 1e-9f)); return hypotf(x - ax - dx * t, y - ay - dy * t); }
  explicit CoinArt(const string& letters) : legend(Tex::load(letters + "/coin-legend.png", false, 3, false)) {
    const float k[][2] = {{.13f, .56f}, {.215f, .50f}, {.262f, .415f}, {.282f, .345f}, {.274f, .305f}, {.318f, .235f}, {.368f, .160f}, {.358f, .128f}, {.300f, .118f}, {.322f, .078f}, {.316f, .052f}, {.288f, .040f}, {.312f, .012f}, {.300f, -.020f}, {.276f, -.036f}, {.300f, -.085f}, {.290f, -.130f}, {.245f, -.160f}, {.165f, -.165f}, {.105f, -.195f}, {.092f, -.270f}, {.120f, -.345f}, {.235f, -.420f}, {.335f, -.520f}, {.20f, -.600f}, {-.02f, -.635f}, {-.24f, -.600f}, {-.40f, -.500f}, {-.36f, -.40f}, {-.27f, -.33f}, {-.25f, -.24f}, {-.33f, -.12f}, {-.39f, .04f}, {-.405f, .20f}, {-.365f, .36f}, {-.27f, .49f}, {-.12f, .575f}, {.02f, .59f}};
    int n = sizeof k / sizeof *k; for (int i = 0; i < n; i++) for (int j = 0; j < 6; j++) { float t = j / 6.f; auto c = [&](int q, int a) { return k[(i + q + n) % n][a]; }; auto f = [&](int a) { return .5f * (2 * c(0, a) + (c(1, a) - c(-1, a)) * t + (2 * c(-1, a) - 5 * c(0, a) + 4 * c(1, a) - c(2, a)) * t * t + (3 * c(0, a) - c(-1, a) - 3 * c(1, a) + c(2, a)) * t * t * t); }; face.push_back({f(0), f(1)}); }
  }
  float inside(float x, float y) const { bool in = false; float d = 9; int n = face.size(); for (int i = 0, j = n - 1; i < n; j = i++) { auto [ax, ay] = face[i]; auto [bx, by] = face[j]; if ((ay > y) != (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) in = !in; d = min(d, seg(x, y, ax, ay, bx, by)); } return in ? d : -d; }
  static float bump(float d, float w) { return expf(-d * d / (w * w)); }
  /** Height of the portrait side above the field at (x, y), y up. */
  float portrait(float x, float y) const {
    x -= .03f; y += .02f; float d = inside(x, y), h = 0; if (d > 0) { float dome = 1 - powf(1 - sat(d / .20f), 2.2f); h = .118f * sqrtf(dome);
      float hairline = .16f - .10f * smooth(.5f, .1f, y) - .06f * smooth(.12f, -.15f, y); bool hair = x < hairline + .10f * smooth(.38f, .55f, y) && y > -.42f - x * .3f && !(y < -.17f && x > -.02f);
      if (hair) { float s;                                                     // rows of curled locks round the crown, long wavy curls down the neck
        if (y > -.05f) { float cx = x + .11f, cy = y - .27f, r = hypotf(cx, cy) / .078f + .3f, k = floorf(r), v = r - k, n = 6 + 5 * k, u = fract(atan2f(cy, cx) / TAU * n + .5f * fmodf(k, 2) + .30f * sinf(v * 3.4f)) - .5f; s = sqrtf(max(0.f, 1 - 4.2f * u * u)) * (1.05f - .75f * v) + .16f * sinf(u * 30) * (1 - v); }
        else { float u = fract(x * 8.5f + .40f * sinf(y * 21 + 5 * floorf(x * 8.5f))) - .5f; s = sqrtf(max(0.f, 1 - 4.2f * u * u)) * (.75f + .25f * sinf(y * 42)) + .14f * sinf(u * 28); } h += .030f * s * smooth(0, .04f, d); }
      // wreath: a band with leaves from brow to nape
      { float best = 9, leaf = 0; float px = .245f, py = .475f; for (int i = 1; i <= 12; i++) { float t = i / 12.f, qx = mix(.245f, -.345f, t), qy = .475f - .10f * t * t - .20f * t + .10f * sinf(t * PI); best = min(best, seg(x, y, px, py, qx, qy)); for (int s : {-1, 1}) { float mx = (px + qx) / 2, my = (py + qy) / 2, dx = -(qx - px), dy = -(qy - py), l = hypotf(dx, dy); dx /= l; dy /= l; float ax = dx * .8f - s * dy * .6f, ay = dy * .8f + s * dx * .6f, u = (x - mx) * ax + (y - my) * ay, v = -(x - mx) * ay + (y - my) * ax; float e = hypotf((u - .042f) / .046f, v / .0155f); leaf = max(leaf, sqrtf(max(0.f, 1 - e * e)) - .25f * bump(v, .003f) * (e < 1)); } px = qx; py = qy; } h = max(h, .125f * smooth(.012f, .004f, best)); h += .036f * leaf; }
      // brow, eye, cheek, nostril, mouth, ear
      h += .022f * bump(seg(x, y, .135f, .335f, .275f, .345f), .017f) - .020f * bump(hypotf(x - .235f, (y - .285f) * 1.3f), .050f); float lid = seg(x, y, .165f, .283f, .245f, .296f); h += .014f * bump(lid, .010f) + .011f * bump(seg(x, y, .172f, .266f, .238f, .266f), .008f) + .016f * bump(hypotf(x - .216f, y - .279f), .013f);
      h += .018f * bump(hypotf(x - .175f, y - .17f), .085f) - .016f * bump(hypotf(x - .325f, y - .145f), .013f) + .012f * bump(hypotf(x - .305f, y - .165f), .020f) - .024f * bump(seg(x, y, .312f, .046f, .232f, .040f), .009f) - .010f * bump(seg(x, y, .262f, .118f, .222f, .060f), .015f); h += .010f * bump(seg(x, y, .20f, -.10f, .07f, .02f), .05f);
      float ear = hypotf((x + .015f) * 1.45f, y - .205f); h += .020f * bump(ear - .052f, .012f) - .008f * bump(ear, .028f);
      if (y < -.27f - .25f * fabsf(x)) h += .017f * sinf((x * .8f + y * .9f) * 58 + 3 * sinf(x * 7)) * smooth(0, .06f, d); }                          // folds of the cloak
    return h;
  }
  float front(float x, float y) const {
    float r = hypotf(x, y), h = portrait(x, y); float L[3]; legend.read(.5f + x * .5f, .5f - y * .5f, 1.5f, 0, L); h = max(h, .052f * smooth(.25f, .8f, L[0])); float a = atan2f(y, x) / TAU * 78, f = (fract(a) - .5f) / 78 * TAU * .935f; h = max(h, .036f * sqrtf(max(0.f, 1 - (f * f + (r - .935f) * (r - .935f)) / (.026f * .026f))));   // ring of beads
    return h + .010f * gnoise({x * 3, y * 3, 5}) + .0035f * gnoise({x * 21, y * 21, 8}) - .012f * smooth(.35f, .6f, gnoise({x * 9, y * 9, 1})); }
  float back(float x, float y) const { float r = hypotf(x, y), h = 0; for (int s : {-1, 1}) { float px = s * x, best = 9, wide = 0; float ax = -.30f, ay = -.52f; for (int i = 1; i <= 14; i++) { float t = i / 14.f, bx = -.30f + .62f * t + .10f * sinf(t * PI), by = -.52f + .95f * t; float q = seg(px, y, ax, ay, bx, by), w = mix(.03f, .135f, t); if (q - w < best) { best = q - w; wide = w; } ax = bx; ay = by; } if (best < 0) h = max(h, .10f * sqrtf(1 - powf(1 + best / wide, 2))); } float a = atan2f(y, x) / TAU * 78, f = (fract(a) - .5f) / 78 * TAU * .935f; h = max(h, .036f * sqrtf(max(0.f, 1 - (f * f + (r - .935f) * (r - .935f)) / (.026f * .026f)))); return h + .010f * gnoise({x * 3, y * 3, 9}) + .0035f * gnoise({x * 21, y * 21, 3}); }
  /** Lying flat, portrait up, its top toward -z. */
  Mesh mesh(int n = 420) const {
    Mesh m; const float T = .085f; auto rim = [](float a) { return .985f + .018f * gnoise({cosf(a) * 1.4f, sinf(a) * 1.4f, 4}) + .008f * gnoise({cosf(a) * 6, sinf(a) * 6, 7}); };
    for (int side : {1, -1}) { uint32_t base = m.p.size(); int R = n / 2, S = n * 2; vector<V3> P((R + 1) * S); parfor(R + 1, [&](int i) { for (int j = 0; j < S; j++) { float a = j * TAU / S, t = i / (float)R, r = rim(a) * t, x = r * cosf(a), y = r * sinf(a); float lip = smooth(1.f, .93f, t); float h = T * (.72f + .28f * sqrtf(sat(1 - powf(t, 14)))) + (side > 0 ? front(x, y) : back(x, y)) * lip; if (i == R) h = T * .45f; P[i * S + j] = {x, side * h, -y}; } });
      for (int i = 0; i <= R; i++) for (int j = 0; j < S; j++) { auto at = [&](int a, int b) { return P[min(R, max(0, a)) * S + (b + S) % S]; }; V3 u = at(i + 1, j) - at(i - 1, j), v = at(i, j + 1) - at(i, j - 1); V3 nn = i == 0 ? V3{0, (float)side, 0} : norm(cross(v, u) * (float)side); if (nn.y * side < 0) nn = -nn; m.add(P[i * S + j], nn, M_COIN); }
      for (int i = 0; i < R; i++) for (int j = 0; j < S; j++) { uint32_t a = base + i * S + j, b = base + i * S + (j + 1) % S, c = a + S, d = b + S; if (side > 0) { m.tri(a, b, d); m.tri(a, d, c); } else { m.tri(a, d, b); m.tri(a, c, d); } } }
    int S = n * 2, half = m.p.size() / 2; uint32_t e = m.p.size(); for (int j = 0; j < S; j++) for (int k = 0; k < 2; k++) { V3 q = m.p[(k ? half : 0) + (half - S) + j]; m.add(q, norm({q.x, 0, q.z}), M_COIN); } for (int j = 0; j < S; j++) { uint32_t a = e + j * 2, b = e + (j + 1) % S * 2; m.tri(a, a + 1, b); m.tri(b, a + 1, b + 1); }
    // grime settles in the hollows: store how sheltered each point is
    for (int s = 0; s < 2; s++) { int R = n / 2, S2 = n * 2, o = s * half; for (int i = 0; i <= R; i++) for (int j = 0; j < S2; j++) { float h = fabsf(m.p[o + i * S2 + j].y), sum = 0; int c = 0; for (int k = 0; k < 12; k++) { float a = k * TAU / 12; const float reach = 7 * n / 560.f; int di = lroundf(cosf(a) * reach), dj = lroundf(sinf(a) * reach * R / max(20.f, (float)i) * .32f); int ii = min(R - 2, max(0, i + di)); sum += fabsf(m.p[o + ii * S2 + ((j + dj) % S2 + S2) % S2].y); c++; } m.tone[o + i * S2 + j] = clampf(128 + (h - sum / c) * 3300, 0, 255); } }
    return m;
  }
};
