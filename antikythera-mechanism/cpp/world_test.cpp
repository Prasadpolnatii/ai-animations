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
  // freestanding math vs libm
  float worst = 0;
  for (float x = -20.f; x < 20.f; x += 0.013f) {
    worst = std::fmax(worst, std::fabs(fm::sin(x) - std::sin(x)));
    worst = std::fmax(worst, std::fabs(fm::cos(x) - std::cos(x)));
  }
  CHECK(worst < 1e-4f, "sin/cos error %g", worst);
  float wl = 0;
  for (float x = 0.01f; x < 100.f; x *= 1.07f) wl = std::fmax(wl, std::fabs(fm::log(x) - std::log(x)));
  CHECK(wl < 1e-3f, "log error %g", wl);
  float wa = 0;
  for (float y = -3; y < 3; y += 0.1f)
    for (float x = -3; x < 3; x += 0.1f) wa = std::fmax(wa, std::fabs(fm::atan2(y, x) - std::atan2(y, x)));
  CHECK(wa < 1e-3f, "atan2 error %g", wa);

  // drive integration is monotonic and matches the keyframes
  float prev = -1;
  for (float t = 0; t <= tl::DURATION; t += 0.01f) {
    float d = drive(t);
    CHECK(d >= prev - 1e-5f, "drive not monotonic at %g", t);
    prev = d;
  }
  CHECK(std::fabs(drive(5.f) - 0.35f * 5.f) < 1e-3f, "drive(5) = %g", drive(5.f));

  // gear train: meshing gears must touch (centre distance == R1 + R2) and
  // turn in opposite directions at the inverse tooth ratio
  float* tr = train();
  int n = last_count();
  for (int i = 1; i < n; i++) {
    const float* g = tr + i * 10;
    const float* p = tr + (int)g[9] * 10;
    float d = std::hypot(g[0] - p[0], g[1] - p[1]);
    if (d > 1e-5f) {
      CHECK(std::fabs(d - (g[3] + p[3])) < 1e-4f, "gear %d centre distance", i);
      CHECK(std::fabs(g[6] * g[4] + p[6] * p[4]) < 1e-3f, "gear %d ratio", i);
    } else {
      CHECK(std::fabs(g[6] - p[6]) < 1e-6f, "coaxial gear %d ratio", i);
    }
  }
  std::printf("gear train: %d gears\n", n);
  float* gm = gear_mesh(224, MODULE, 0.02f, 1);
  std::printf("great wheel mesh: %d vertices\n", (int)gm[0]);
  CHECK(gm[0] > 1000, "gear mesh too small");

  // pin-and-slot anomaly stays within ~6.3 degrees
  float maxA = 0;
  for (float D = 0; D < 40.f; D += 0.01f) {
    float* s = sky_eval(D);
    float mean = 1.1f + D / TAU * (254.f / 19.f) * TAU;
    float a = s[1] - mean;
    maxA = std::fmax(maxA, std::fabs(a));
  }
  std::printf("lunar anomaly max %.2f deg\n", maxA * 180.f / PI);
  CHECK(maxA > 0.09f && maxA < 0.13f, "anomaly out of range");

  u8* gl = saros_glyphs();
  int solar = 0, lunar = 0;
  for (int i = 0; i < 223; i++) { solar += gl[i] & 1; lunar += (gl[i] >> 1) & 1; }
  std::printf("saros: %d solar, %d lunar eclipse months\n", solar, lunar);
  CHECK(solar > 20 && lunar > 15, "too few eclipses");

  fragment_mesh(160, 120, 3);
  std::printf("fragment vertices %d\n", last_count());
  float* w = wreck_items(7);
  (void)w;
  std::printf("wreck items %d\n", last_count());
  return fails ? 1 : 0;
}
