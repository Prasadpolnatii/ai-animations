// world_test.cpp — native sanity checks for the generator (run by build.sh).
#include <cmath>
#include <cstdio>

#include "world.cpp"

static int fails = 0;
#define CHECK(cond, ...)                 \
  do {                                   \
    if (!(cond)) {                       \
      std::printf("FAIL: " __VA_ARGS__); \
      std::printf("\n");                 \
      fails++;                           \
    }                                    \
  } while (0)

int main() {
  float worst = 0;
  for (float x = -20.f; x < 20.f; x += 0.013f) worst = std::fmax(worst, std::fabs(fm::sin(x) - std::sin(x)));
  CHECK(worst < 1e-4f, "sin error %g", worst);
  float wl = 0;
  for (float x = 0.01f; x < 100.f; x *= 1.07f) wl = std::fmax(wl, std::fabs(fm::log(x) - std::log(x)));
  CHECK(wl < 1e-3f, "log error %g", wl);

  // landscape: cliffs in the west, terrace in the middle, sea in the east
  float hw = desert_height(-150.f, 0.f), hm = desert_height(40.f, -60.f), he = desert_height(200.f, 0.f);
  std::printf("heights: cliff top %.1f  terrace %.1f  sea floor %.1f\n", hw, hm, he);
  CHECK(hw > 120.f && hm > 5.f && hm < 45.f && he < 0.f, "terrain profile");
  float* cv = caves();
  int nc = last_count();
  std::printf("caves: %d, hook cave at (%.0f, %.0f, %.0f) normal.y %.2f\n", nc, cv[0], cv[1], cv[2], cv[4]);
  CHECK(cv[4] < 0.8f, "the hook cave should sit on a steep face");
  ruins(3);
  std::printf("ruin wall pieces: %d\n", last_count());

  // shattering: shards must start exactly where the jar is and end on the floor
  int ns = shard_build(9, 6, 5, 0.f, 0.f, 1.2f);
  float* rest = shard_rest();
  int nv = last_count();
  float* a = shard_eval(0.f);
  float maxR = 0;
  for (int i = 0; i < nv; i++) maxR = std::fmax(maxR, std::hypot(a[i * 6], a[i * 6 + 2]));
  CHECK(maxR < 0.14f, "shards at t=0 must form the intact jar (r=%g)", maxR);
  float* b = shard_eval(4.f);
  float minY = 1, maxY = -1;
  for (int i = 0; i < nv; i++) { minY = std::fmin(minY, b[i * 6 + 1]); maxY = std::fmax(maxY, b[i * 6 + 1]); }
  std::printf("shards: %d (%d verts); after 4 s y in [%.3f, %.3f]\n", ns, nv, minY, maxY);
  CHECK(minY > -0.1f && maxY < 0.4f, "shards should have settled on the floor");
  (void)rest;

  // scroll: winding conserves length (flat part + spiral arc = L)
  scroll_init(600, 8);
  const float L = 7.34f, u = 1.3f, r0 = 0.012f, bb = 0.0035f;
  float* sm = scroll_mesh(600, 8, L, 0.26f, u, r0, bb);
  float len = 0;
  for (int i = 0; i < 600; i++) {
    float* p = sm + i * 8;
    float* q = sm + (i + 1) * 8;
    len += std::sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
  }
  std::printf("scroll strip length %.3f (expected %.3f), roll radius %.3f\n", len, L, scroll_roll_radius(L, u, r0, bb));
  CHECK(std::fabs(len - L) / L < 0.03f, "scroll length not conserved");
  return fails ? 1 : 0;
}
