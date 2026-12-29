// lens: draws the film's pictures.
//   lens still  OUT.jpg W H t1,t2,...          a strip of single moments
//   lens frames DIR W H first last [step]      numbered frames, skipping those already there
//   lens sound  OUT.json 0 0 0                 what the sound needs to know
// Settings from the environment: LENS_CACHE, LENS_MAP, LENS_SCORE, LENS_DETAIL (1 = final, 0.5 = quick), LENS_SPP, LENS_BOUNCES
#include "movie.h"
#include <sys/stat.h>

static string env(const char* k, const char* d) { const char* v = getenv(k); return v ? v : d; }
static bool there(const string& f) { struct stat s; return stat(f.c_str(), &s) == 0 && s.st_size > 0; }

int main(int c, char** v) {
  if (c < 6) die("usage: lens still|frames ..."); string mode = v[1], out = v[2]; int W = atoi(v[3]), H = atoi(v[4]), spp = atoi(env("LENS_SPP", "12").c_str()); loadScore(env("LENS_SCORE", "src/score.json")); string cache = env("LENS_CACHE", "cache"); mkdir(cache.c_str(), 0755); Set::maps = env("LENS_MAP", "assets/map");
  Movie m(cache, atof(env("LENS_DETAIL", "1").c_str()), atoi(env("LENS_BOUNCES", "4").c_str())); vector<uint8_t> rgb;
  if (mode == "sound") { m.sound(out); return 0; }
  if (mode == "still") { vector<float> ts; for (char* q = strtok(v[5], ","); q; q = strtok(nullptr, ",")) ts.push_back(atof(q)); int n = ts.size(); vector<uint8_t> strip((size_t)W * n * H * 3); for (int i = 0; i < n; i++) { double a = now(); m.draw(ts[i], W, H, spp, lroundf(ts[i] * 30), rgb); fprintf(stderr, "  t = %.2f  %.2f s\n", ts[i], now() - a); for (int y = 0; y < H; y++) memcpy(&strip[((size_t)y * W * n + (size_t)i * W) * 3], &rgb[(size_t)y * W * 3], W * 3); } saveJpeg(out, strip, W * n, H, 92); }
  else { mkdir(out.c_str(), 0755); int a = atoi(v[5]), b = atoi(v[6]), step = c > 7 ? atoi(v[7]) : 1, last = -99; char f[32]; for (int i = a; i <= b; i += step) { snprintf(f, 32, "/%05d.jpg", i); if (there(out + f)) continue; double q = now(); if (step == 1 && last != i - 1) for (int k = i - 3; k < i; k++) m.draw(k < 0 ? at("end") + k / 30.f : k / 30.f, W, H, spp, k, rgb);        // three pictures nobody sees, so that the first one has a past too
      last = i; m.draw(i / 30.f, W, H, spp, i, rgb); saveJpeg(out + f, rgb, W, H, 96); printf("%d %.2f\n", i, now() - q); fflush(stdout); } }
}
