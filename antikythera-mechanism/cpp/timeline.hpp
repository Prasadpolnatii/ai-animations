// timeline.hpp — the single source of truth for the edit.
// The native soundtrack renderer reads it directly; the browser reads it via
// wasm exports. The mechanism's drive angle is integrated from DRIVE_KEYS, and
// every clockwork "tick" you hear is the moment a tooth of the main wheel
// passes — computed from the same function that turns the gears on screen.
#pragma once

namespace tl {

constexpr float DURATION = 50.0f;
constexpr float XFADE = 0.5f;

enum ShotId {
  SHOT_HOOK = 0,  // macro: bronze gears turning in the dark
  SHOT_GLOBE,     // Earth -> Mediterranean, "1900"
  SHOT_MAP,       // Peloponnese, Kythera, Antikythera, Crete
  SHOT_WRECK,     // underwater: amphorae, statues, the lump
  SHOT_XRAY,      // corroded Fragment A, CT scan reveals gears
  SHOT_MECH,      // reconstruction assembles, crank turns, front dial
  SHOT_SAROS,     // back dial: 223-month eclipse spiral
  SHOT_ECLIPSE,   // the predicted eclipse
  SHOT_OUTRO,     // hero shot, "the oldest known analog computer"
  SHOT_COUNT
};

struct Shot { int id; float start, end; };
constexpr Shot SHOTS[SHOT_COUNT] = {
    {SHOT_HOOK, 0.0f, 5.5f},    {SHOT_GLOBE, 5.5f, 10.5f},  {SHOT_MAP, 10.5f, 15.0f},
    {SHOT_WRECK, 15.0f, 21.5f}, {SHOT_XRAY, 21.5f, 28.5f},  {SHOT_MECH, 28.5f, 35.0f},
    {SHOT_SAROS, 35.0f, 39.5f}, {SHOT_ECLIPSE, 39.5f, 44.5f}, {SHOT_OUTRO, 44.5f, 50.0f},
};

// Drive-wheel speed keyframes (t, radians/second), linearly interpolated.
// One turn of the main wheel = one solar year on the front dial.
struct Key { float t, v; };
constexpr Key DRIVE_KEYS[] = {
    {0.0f, 0.35f},  {5.3f, 0.35f}, {5.6f, 0.0f},   // hook: slow, deliberate
    {29.6f, 0.0f},  {30.4f, 0.9f}, {31.6f, 1.6f}, // mech: the crank starts turning
    {34.8f, 1.6f},  {35.2f, 2.6f}, {39.3f, 2.6f}, // saros: months fly by
    {39.6f, 0.0f},  {44.6f, 0.0f}, {45.2f, 0.45f}, {50.0f, 0.45f},
};
constexpr int DRIVE_KEY_COUNT = sizeof(DRIVE_KEYS) / sizeof(DRIVE_KEYS[0]);
constexpr int MAIN_WHEEL_TEETH = 224;
constexpr int TICK_DIVISOR = 4;  // one audible tick every 4 teeth

// integral of the piecewise-linear speed curve
inline float drive_angle(float t) {
  float a = 0.f;
  for (int i = 0; i + 1 < DRIVE_KEY_COUNT; i++) {
    float t0 = DRIVE_KEYS[i].t, t1 = DRIVE_KEYS[i + 1].t, v0 = DRIVE_KEYS[i].v, v1 = DRIVE_KEYS[i + 1].v;
    if (t <= t0) break;
    float te = t < t1 ? t : t1;
    float vt = v0 + (v1 - v0) * (te - t0) / (t1 - t0);
    a += (v0 + vt) * 0.5f * (te - t0);
  }
  return a;
}

constexpr float SCAN_START = 23.4f;   // CT scan line starts sweeping
constexpr float SCAN_END = 26.2f;     // whole fragment revealed
constexpr float ASSEMBLE_END = 30.0f; // exploded gears have flown into place
constexpr float TOTALITY = 42.3f;     // the moon covers the sun

}  // namespace tl
