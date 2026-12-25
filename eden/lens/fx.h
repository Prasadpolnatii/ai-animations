// Light that has no surface: the glowing routes.
#pragma once
#include "film.h"

/** A glowing line through many points. Drawn once per pixel, so its joints never add up into beads. */
struct Thread { vector<V3> p; vector<float> a; V3 col; float wide = .0011f, spread = 3.4f, soft = .10f; bool hidden = true; };        // a: strength at each point; wide: half-width as a share of the picture's height; hidden: mountains can stand in front
inline void thread(Film& F, const Cam& c, const Thread& t) {
  static vector<float> cover; const int W = F.W, H = F.H; if (cover.size() != (size_t)W * H) cover.assign((size_t)W * H, 0); struct P { float x, y, d; bool on; }; vector<P> q(t.p.size()); for (size_t i = 0; i < q.size(); i++) q[i].on = c.put(t.p[i], W, H, q[i].x, q[i].y, q[i].d);
  int X0 = W, X1 = -1, Y0 = H, Y1 = -1; const float r = max(.55f, t.wide * H), R = r * t.spread + 1;
  for (size_t i = 0; i + 1 < q.size(); i++) { const P &a = q[i], &b = q[i + 1]; if (!a.on || !b.on || (t.a[i] <= 0 && t.a[i + 1] <= 0)) continue; float vx = b.x - a.x, vy = b.y - a.y, vv = vx * vx + vy * vy; if (vv > 4.f * H * H) continue; int x0 = max(0, (int)floorf(min(a.x, b.x) - R)), x1 = min(W - 1, (int)ceilf(max(a.x, b.x) + R)), y0 = max(0, (int)floorf(min(a.y, b.y) - R)), y1 = min(H - 1, (int)ceilf(max(a.y, b.y) + R)); if (x1 < x0 || y1 < y0) continue; X0 = min(X0, x0); X1 = max(X1, x1); Y0 = min(Y0, y0); Y1 = max(Y1, y1);
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { size_t k = (size_t)y * W + x; float px = x + .5f - a.x, py = y + .5f - a.y, u = vv > 1e-4f ? sat((px * vx + py * vy) / vv) : 0, dx = px - vx * u, dy = py - vy * u, D = sqrtf(dx * dx + dy * dy); if (D > R) continue; if (t.hidden && F.z[k] < mix(a.d, b.d, u) * .985f) continue; float in = sat(r - D + .5f) * mix(1.f, .75f, sat(D / r)), out = powf(1 - D / R, 2) * t.soft * 3, v = max(in, out) * mix(t.a[i], t.a[i + 1], u); if (v > cover[k]) cover[k] = v; } }
  for (int y = Y0; y <= Y1; y++) for (int x = X0; x <= X1; x++) { size_t k = (size_t)y * W + x; if (cover[k] > 0) { F.hdr[k] += t.col * cover[k]; cover[k] = 0; } } }
