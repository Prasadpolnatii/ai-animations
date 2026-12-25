// lens: draws the film's pictures.
//   lens still  OUT.jpg W H t1,t2,...          a strip of single moments
//   lens frames DIR W H first last [step]      numbered frames, skipping those already there
//   lens sound  OUT.json 0 0 0                 what the sound needs to know: when every block turns over, how near and on which side, and how fast we fly
// Settings from the environment: LENS_CACHE, LENS_LETTERS, LENS_MAP, LENS_SCORE, LENS_THROW, LENS_DETAIL (1 = final, 0.5 = quick), LENS_SPP, LENS_BOUNCES
#include "flight.h"
#include <sys/stat.h>

static string env(const char* k, const char* d) { const char* v = getenv(k); return v ? v : d; }
static bool there(const string& f) { struct stat s; return stat(f.c_str(), &s) == 0 && s.st_size > 0; }
static void draw(Play& p, float t, int W, int H, int spp, uint32_t n, vector<uint8_t>& rgb) {
  static std::unique_ptr<Film> film; if (!film || film->W != W || film->H != H) film = std::make_unique<Film>(p.s.w, W, H); Film& F = *film; F.spp = spp; static const int B = atoi(env("LENS_BOUNCES", "4").c_str()); F.bounces = B; const float shutter = .5f;
  Shot q = p.at_(t, shutter); Cam was = p.camera(t - shutter / 30); q.cam.aspect = was.aspect = (float)W / H; if (len(was.p - q.cam.p) > 4) was = q.cam; p.s.w.commit(); F.haze = q.haze; F.trace(was, q.cam, n); F.air(q.cam, n); F.denoise(); F.steady(Cam::between(was, q.cam, .5f), n); F.sparks(q.cam, was, q.sparks); F.finish(q.g, n, rgb); }

/** Every block that turns near the camera, and the camera's own path, for audio/soundtrack.py. */
static void writeSound(Play& p, const string& out, float end) {
  FILE* f = fopen(out.c_str(), "w"); if (!f) die("cannot write " + out); fprintf(f, "{\"cam\": ["); const int R = 60, N = end * R; vector<Cam> cam(N + 1); for (int n = 0; n <= N; n++) cam[n] = p.camera((float)n / R);
  for (int n = 0; n <= N; n++) { const Cam &c = cam[n], &b = cam[max(0, n - 1)]; fprintf(f, "%s[%.2f,%.2f,%.2f,%.1f,%.3f]", n ? "," : "", c.p.x, c.p.y, c.p.z, len(c.p - b.p) * R, acosf(clampf(dot(c.f, b.f), -1, 1)) * R); }
  fprintf(f, "], \"turns\": ["); bool first = true; for (int j = 0; j < Board::NJ; j++) for (int i = 0; i < Board::NI; i++) { float u = i + .5f, v = j + .5f; for (auto& k : p.turns) { float a = k.when(i, j, u, v); if (a > 1e8f) continue; float t = a + Play::FLIP * .85f; if (t >= end) continue; const Cam& c = cam[min(N, (int)(t * R))]; V3 d = V3{u, 0, -v} - c.p; float r = len(d), g = 1 / (1 + r * r / 90); if (g < .012f) continue; fprintf(f, "%s[%.3f,%.3f,%.2f,%d]", first ? "" : ",", t, g, clampf(dot(d, c.r) / (r + 3), -1, 1), k.side); first = false; } }
  fprintf(f, "]}\n"); fclose(f); }

int main(int c, char** v) {
  if (c < 6) die("usage: lens still|frames ..."); string mode = v[1], out = v[2]; int W = atoi(v[3]), H = atoi(v[4]), spp = atoi(env("LENS_SPP", "12").c_str()); loadScore(env("LENS_SCORE", "src/score.json")); string cache = env("LENS_CACHE", "cache"); mkdir(cache.c_str(), 0755);
  Stage s(cache, env("LENS_MAP", "assets/map"), env("LENS_LETTERS", "assets/letters"), atof(env("LENS_DETAIL", "1").c_str())); Play p(s, env("LENS_THROW", "assets/dice.f32")); p.plan(); p.fly(); vector<uint8_t> rgb;
  if (mode == "sound") { writeSound(p, out, atof(v[5]) > 0 ? atof(v[5]) : at("end")); return 0; }
  if (mode == "still") { vector<float> ts; for (char* q = strtok(v[5], ","); q; q = strtok(nullptr, ",")) ts.push_back(atof(q)); int n = ts.size(); vector<uint8_t> strip((size_t)W * n * H * 3); for (int i = 0; i < n; i++) { double a = now(); draw(p, ts[i], W, H, spp, lroundf(ts[i] * 30), rgb); fprintf(stderr, "  t = %.2f  %.2f s\n", ts[i], now() - a); for (int y = 0; y < H; y++) memcpy(&strip[((size_t)y * W * n + (size_t)i * W) * 3], &rgb[(size_t)y * W * 3], W * 3); } saveJpeg(out, strip, W * n, H, 92); }
  else { mkdir(out.c_str(), 0755); int a = atoi(v[5]), b = atoi(v[6]), step = c > 7 ? atoi(v[7]) : 1, last = -99; const char* hold = getenv("LENS_HOLD"); char f[32]; for (int i = a; i <= b; i += step) { snprintf(f, 32, "/%05d.jpg", i); if (there(out + f)) continue; double q = now(); if (step == 1 && last != i - 1) for (int k = max(0, i - 3); k < i; k++) draw(p, (hold ? a : k) / 30.f, W, H, spp, k, rgb);        // three pictures nobody sees, so that the first one has a past too
      last = i; draw(p, (hold ? a : i) / 30.f, W, H, spp, i, rgb); saveJpeg(out + f, rgb, W, H, 96); printf("%d %.2f\n", i, now() - q); fflush(stdout); } }
}
