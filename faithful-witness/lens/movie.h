// Which set is on when, and how one scene hands over to the next: always through a circle.
#pragma once
#include "shots.h"

struct Movie {
  string cache; float detail; int bounces; std::unordered_map<string, std::unique_ptr<Set>> sets; std::unordered_map<string, int> used; std::unordered_map<string, std::unique_ptr<Film>> films; int turn = 0;
  Movie(const string& c, float d, int b) : cache(c), detail(d), bounces(b) {}
  Set& set(const string& n) { auto& s = sets[n]; used[n] = turn; if (!s) { for (auto i = sets.begin(); i != sets.end();) if (i->second && turn - used[i->first] > 40) { films.erase(i->first); i = sets.erase(i); } else ++i; auto& q = sets[n]; q = newSet(n); q->cache = cache; q->detail = detail; q->build(); return *q; } return *s; }
  /** One scene at one moment, not yet turned into a finished picture. */
  Film& take(const string& n, float t, int W, int H, int spp, uint32_t frame, Grade& g) {
    Set& S = set(n); auto& f = films[n]; if (!f || f->W != W || f->H != H) f = std::make_unique<Film>(S.w, W, H); Film& F = *f; F.spp = spp; F.bounces = bounces; const float shutter = .4f; Shot q; q.cam.aspect = q.was.aspect = (float)W / H; S.clear(); S.show(t, shutter, q); q.cam.aspect = q.was.aspect = (float)W / H; if (q.jump) q.was = q.cam; if (const char* e = getenv("LENS_LOOK")) { float v[7] = {0, 1, 5, 0, 1, 0, 45}; sscanf(e, "%f,%f,%f,%f,%f,%f,%f", v, v + 1, v + 2, v + 3, v + 4, v + 5, v + 6); q.cam.look({v[0], v[1], v[2]}, {v[3], v[4], v[5]}, v[6]); q.cam.lens = 0; q.was = q.cam; }       // a free camera, to look round in a set
    S.w.commit(); F.haze = q.haze; F.bounces = bounces + q.bounces; F.trace(q.was, q.cam, frame); F.air(q.cam, frame); F.denoise(); F.steady(Cam::between(q.was, q.cam, .5f), frame); if (q.after) q.after(F, q.cam); F.sparks(q.cam, q.was, q.sparks); g = q.g; return F; }
  void draw(float t, int W, int H, int spp, uint32_t frame, vector<uint8_t>& rgb) {
    turn++; const Cut c = plan(t); if (t >= 900) t -= 900; Grade g; Film& A = take(c.scene, t, W, H, spp, frame, g);
    if (!c.next.empty() && c.r > 0) { vector<V3> keep = A.hdr; Grade gb; Film& B = take(c.next, t, W, H, spp, frame, gb); const float px = H; vector<V3>& out = B.hdr; vector<V3> in = out; parfor(H, [&](int y) { for (int x = 0; x < W; x++) { const float dx = (x + .5f - c.x * W) / px, dy = (y + .5f - c.y * H) / px, r = sqrtf(dx * dx + dy * dy), k = 1 - smooth(c.r - c.soft, c.r + c.soft * .3f, r); const size_t i = (size_t)y * W + x; V3 b = in[i]; if ((c.lens > 0 || c.follow > 0) && r < c.r + c.soft) { const float q = r / c.r, z = 1 - c.lens * powf(q, 5) * .55f, X = clampf(c.x * W + dx * px * z - c.follow * (c.x - .5f) * W, .5f, W - .501f) - .5f, Y = clampf(c.y * H + dy * px * z - c.follow * (c.y - .5f) * H, .5f, H - .501f) - .5f; const int X0 = X, Y0 = Y, X1 = min(W - 1, X0 + 1), Y1 = min(H - 1, Y0 + 1); auto at = [&](int m, int n) { return in[(size_t)n * W + m]; }; b = mix(mix(at(X0, Y0), at(X1, Y0), X - X0), mix(at(X0, Y1), at(X1, Y1), X - X0), Y - Y0); }        // the edge bends the picture like a drop
        V3 e = mix(keep[i] * A_over(g, gb), b, k * c.deep); if (c.rim > 0) e += c.glow * (c.rim * expf(-powf((r - c.r) / (.006f + c.soft * .5f), 2))); out[i] = e; } }, 8); B.finish(gb, frame, rgb); return; }
    A.finish(g, frame, rgb); }
  static float A_over(const Grade& a, const Grade& b) { return a.exposure / b.exposure; }
  /** Where the names of the map stand in every picture (src/labels.json, read by src/Words.tsx), and how fast the camera flies (audio/heard.json is the same file). */
  void sound(const string& out) {
    struct Name { const char* key; float a, b, lat, lon; }; const Name names[] = {{"egypt", 9.3f, 11.0f, 28.35f, 31.0f}, {"redsea", 9.3f, 11.0f, 27.35f, 34.45f}, {"sinai", 9.3f, 11.0f, 29.55f, 33.85f}, {"canaan", 9.3f, 11.0f, 31.7f, 35.6f}, {"jerusalem", 54.8f, 57.0f, 31.78f, 35.23f}};
    Space& S = static_cast<Space&>(set("space")); FILE* f = fopen(out.c_str(), "w"); if (!f) die("cannot write " + out); fprintf(f, "{\n"); for (size_t i = 0; i < std::size(names); i++) { const Name& n = names[i]; const int a = lroundf(n.a * 30), b = lroundf(n.b * 30); fprintf(f, "  \"%s\": {\"from\": %d, \"at\": [", n.key, a); for (int k = a; k <= b; k++) { Shot q; S.clear(); S.show(k / 30.f, .4f, q); q.cam.aspect = 9 / 16.f; float x = -1, y = -1, z; const V3 p = S.earthAt + S.earthTurn.vec(place(n.lat, n.lon)) * ER; if (!q.cam.put(p, 1, 1, x, y, z)) x = y = -1; fprintf(f, "%s[%.4f, %.4f]", k == a ? "" : ", ", x, y); } fprintf(f, "]}%s\n", i + 1 < std::size(names) ? "," : ""); } fprintf(f, "}\n"); fclose(f); }
};
