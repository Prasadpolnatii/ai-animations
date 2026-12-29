// Which set is on when, and how one scene hands over to the next.
#pragma once
#include "shots.h"

struct Movie {
  string cache; float detail; int bounces; std::unordered_map<string, std::unique_ptr<Set>> sets; std::unordered_map<string, int> used; std::unordered_map<string, std::unique_ptr<Film>> films; int turn = 0;
  Movie(const string& c, float d, int b) : cache(c), detail(d), bounces(b) {}
  static std::unique_ptr<Set> make(const string& n) {
#define SET(name, Kind) if (n == name) return std::make_unique<Kind>();
    SETS
#undef SET
    die("no set called " + n); }
  Set& set(const string& n) { auto& s = sets[n]; used[n] = turn; if (!s) { for (auto i = sets.begin(); i != sets.end();) if (i->second && turn - used[i->first] > 40) { for (auto f = films.begin(); f != films.end();) f = f->first == i->first || f->first.rfind(i->first + "-", 0) == 0 ? films.erase(f) : std::next(f); i = sets.erase(i); } /* every film made in this set goes with it */ else ++i; auto& q = sets[n]; q = make(n); q->cache = cache; q->detail = detail; q->build(); return *q; } return *s; }
  /** One scene at one moment, not yet turned into a finished picture. */
  Film& take(const string& n, float t, float shutter, int W, int H, int spp, uint32_t frame, Grade& g, float reach = 1, const string& key = "") {
    Set& S = set(n); auto& f = films[n + key]; used[n + key] = turn; if (!f || f->W != W || f->H != H) f = std::make_unique<Film>(S.w, W, H); Film& F = *f; Shot q; q.cam.aspect = q.was.aspect = (float)W / H; S.clear(); S.show(t, shutter, q); q.cam.th *= reach; q.was.th *= reach; q.cam.aspect = q.was.aspect = (float)W / H; if (q.jump) q.was = q.cam; if (const char* e = getenv("LENS_LOOK")) { float v[7] = {0, 1, 5, 0, 1, 0, 45}; sscanf(e, "%f,%f,%f,%f,%f,%f,%f", v, v + 1, v + 2, v + 3, v + 4, v + 5, v + 6); q.cam.look({v[0], v[1], v[2]}, {v[3], v[4], v[5]}, v[6]); q.cam.lens = 0; q.was = q.cam; }       // a free camera, to look round in a set
    S.w.commit(); F.haze = q.haze; F.bounces = bounces + q.bounces; F.spp = max(1, (int)lroundf(spp * q.more)); F.trace(q.was, q.cam, frame); F.air(q.cam, frame); F.denoise(); F.steady(Cam::between(q.was, q.cam, .5f), frame); if (q.after) q.after(F, q.cam); F.sparks(q.cam, q.was, q.sparks); g = q.g; return F; }
  static Grade blend(const Grade& a, const Grade& b, float k) { Grade g = a; g.exposure = b.exposure; g.contrast = mix(a.contrast, b.contrast, k); g.colour = mix(a.colour, b.colour, k); g.vignette = mix(a.vignette, b.vignette, k); g.bloom = mix(a.bloom, b.bloom, k); g.white = mix(a.white, b.white, k); return g; }
  /** The picture at second `seen` of the film. */
  void draw(float seen, int W, int H, int spp, uint32_t frame, vector<uint8_t>& rgb) {
    const bool look = getenv("SET"); const float t = look ? seen : stage(seen), open_ = look ? .4f : max(.05f, (t - stage(seen - .4f / 30)) * 30);        // the shutter stays open for .4 of a picture of the film, whatever the stage clock does
    turn++; Set::fine = W > 1500 || getenv("LENS_CLOSE") ? .62f : 1; const Cut c = getenv("SET") ? Cut{getenv("SET")} : plan(t); Grade g;
    if (c.scene == "watcher" || c.next == "watcher") { Grade gi; vector<uint8_t> pic; const int h = H * 3 / 4, w_ = h * 11 / 16; const float back_ = t > at("eyes") - .5f ? LOOP : 0; static const float later = getenv("LENS_SEEN") ? atof(getenv("LENS_SEEN")) : 0; /* for the cover: another moment stands in the eye */ Film& I = take("citadel", t - back_ + later, open_, w_, h, max(2, spp / 2), frame, gi, 1, "-seen"); gi.vignette = 0; gi.grain = 0; I.finish(gi, frame, pic); Tex x; x.ch = 3; x.srgb = true; x.wrap = false; x.m.push_back({w_, h, pic}); Watcher::seen = std::move(x); }        // what stands in the eye is the film itself
    Film& A = take(c.scene, t, open_, W, H, spp, frame, g); if (c.next.empty()) { A.finish(g, frame, rgb); return; }
    const vector<V3> keep = A.hdr; Grade gb; Film& B = take(c.next, t + c.shift, open_, W, H, spp, frame, gb); const float over = g.exposure / gb.exposure; parfor(H, [&](int y) { for (int x = 0; x < W; x++) { const size_t i = (size_t)y * W + x; float k = c.mix; V3 rim{}; if (c.hole > 0) { const float dx = (x + .5f - W * .5f) / H, dy = (y + .5f - H * .5f) / H, r = sqrtf(dx * dx + dy * dy), a = atan2f(dy, dx), edge = c.calm ? c.hole : c.hole * (1 + .10f * gnoise({cosf(a) * 3, sinf(a) * 3, 5}) + .05f * gnoise({cosf(a) * 11, sinf(a) * 11, 2})); k = c.calm ? 1 - smooth(edge * .55f, edge, r) : 1 - smooth(edge - .004f - c.hole * .03f, edge, r); if (!c.calm) rim = V3{1, .84f, .56f} * (.55f * expf(-powf((r - edge) / (.004f + .02f * c.hole), 2)) * (.6f + .4f * gnoise({a * 30, r * 40, 1}))); } B.hdr[i] = mix(keep[i] * over, B.hdr[i], k) + rim; } }, 8); B.finish(blend(g, gb, c.hole > 0 ? 1 : c.mix), frame, rgb); }
  /** Where the names of the map stand in every picture (src/labels.json, read by src/Words.tsx). */
  void sound(const string& out) { Set::blind = true; FILE* f = fopen(out.c_str(), "w"); if (!f) die("cannot write " + out); fprintf(f, "{\n"); const auto names = labels(); for (size_t i = 0; i < names.size(); i++) { const Name& n = names[i]; Set& S = set(n.set); const int a = lroundf(film(n.a) * 30), b = lroundf(film(n.b) * 30); fprintf(f, "  \"%s\": {\"from\": %d, \"at\": [", n.key, a); for (int k = a; k <= b; k++) { Shot q; S.clear(); S.show(stage(k / 30.f), .4f, q); q.cam.aspect = 9 / 16.f; float x = -1, y = -1, z; if (!q.cam.put(n.p, 1, 1, x, y, z)) x = y = -1; fprintf(f, "%s[%.4f, %.4f]", k == a ? "" : ", ", x, y); } fprintf(f, "]}%s\n", i + 1 < names.size() ? "," : ""); } fprintf(f, "}\n"); fclose(f); }
};
