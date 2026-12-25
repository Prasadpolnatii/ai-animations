// lens: draws the film's pictures.
//   lens still  OUT.jpg W H t1,t2,...          a strip of single moments
//   lens frames DIR W H first last [step]      numbered frames, skipping those already there
// Settings from the environment: LENS_CACHE, LENS_TEXTURES, LENS_LETTERS, LENS_MAP, LENS_SCORE, LENS_DETAIL (1 = final, 0.5 = quick), LENS_SPP
#include "shots.h"

static string env(const char* k, const char* d) { const char* v = getenv(k); return v ? v : d; }
static void draw(Stage& s, float t, int W, int H, int spp, uint32_t n, vector<uint8_t>& rgb) {
  const Shot& shot = shotAt(t); s.open(shot.set(t), shot.look(t)); s.now = t; const float dt = 1 / 30.f; Frame was = shot.go(s, t - dt); s.lit.clear(); Frame f = shot.go(s, t); f.cam.aspect = was.cam.aspect = (float)W / H;
  for (size_t i = 0; i < f.moves.size(); i++) { Body& b = s.w.bodies[f.moves[i].first]; b.x = f.moves[i].second; b.was = i < was.moves.size() && len(was.moves[i].second.X) > 1e-6f ? was.moves[i].second : b.x; } s.w.lamps = f.lamps; s.w.fill = f.fill; if (f.light) f.light(s.w.look); s.w.commit();
  for (size_t i = 0; i < f.sparks.size(); i++) { f.sparks[i].was = i < was.sparks.size() && was.sparks[i].r > 0 ? was.sparks[i].p : f.sparks[i].p; if (len(f.sparks[i].was - f.sparks[i].p) > max(2.f, f.sparks[i].r * 30)) f.sparks[i].was = f.sparks[i].p; }
  static std::unique_ptr<Film> film; if (!film || film->W != W || film->H != H) film = std::make_unique<Film>(s.w, W, H); Film& F = *film; F.spp = spp; F.shutter = f.shutter; F.planetAir = f.air; F.trace(f.cam, was.cam, n); F.air(f.cam, n, f.reach, f.steps); for (auto& q : f.fires) F.blaze(f.cam, q, n); for (auto& q : f.threads) thread(F, f.cam, q); F.dust(f.cam, f.puffs); F.focus(f.cam); F.motionBlur(); F.sparks(f.cam, was.cam, f.sparks); for (auto& h : f.halos) F.halo(f.cam, h.p, h.col, h.size, h.test); for (auto& l : f.labels) F.label(f.cam, l.p, s.word(l.name), l.col, l.wide, l.alpha, l.lift, l.test); F.finish(f.g, n, rgb); }

int main(int c, char** v) {
  if (c < 6) die("usage: lens still|frames ..."); string mode = v[1], out = v[2]; int W = atoi(v[3]), H = atoi(v[4]); loadScore(env("LENS_SCORE", "src/score.json")); int spp = atoi(env("LENS_SPP", "4").c_str()); string cache = env("LENS_CACHE", "cache"); mkdir(cache.c_str(), 0755);
  Stage s(cache, env("LENS_LETTERS", "assets/letters"), env("LENS_TEXTURES", "assets/textures"), env("LENS_MAP", "assets/map"), atof(env("LENS_DETAIL", "1").c_str())); vector<uint8_t> rgb;
  if (mode == "still") { vector<float> ts; for (char* p = strtok(v[5], ","); p; p = strtok(nullptr, ",")) ts.push_back(atof(p)); int n = ts.size(); vector<uint8_t> strip((size_t)W * n * H * 3); for (int i = 0; i < n; i++) { double a = now(); draw(s, ts[i], W, H, spp, lroundf(ts[i] * 30), rgb); fprintf(stderr, "  t = %.2f  %.2f s\n", ts[i], now() - a); for (int y = 0; y < H; y++) memcpy(&strip[((size_t)y * W * n + (size_t)i * W) * 3], &rgb[(size_t)y * W * 3], W * 3); } saveJpeg(out, strip, W * n, H, 92); }
  else { mkdir(out.c_str(), 0755); int a = atoi(v[5]), b = atoi(v[6]), step = c > 7 ? atoi(v[7]) : 1; for (int i = a; i <= b; i += step) { char f[32]; snprintf(f, 32, "/%05d.jpg", i); if (there(out + f)) continue; double q = now(); draw(s, i / 30.f, W, H, spp, i, rgb); saveJpeg(out + f, rgb, W, H, 96); printf("%d %.2f\n", i, now() - q); fflush(stdout); } }
}
