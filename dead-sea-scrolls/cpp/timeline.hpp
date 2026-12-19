// timeline.hpp — the single source of truth for the edit.
// Read directly by the native soundtrack renderer and, via wasm exports, by
// the browser, so the crash of the jar, the boom of each reveal and the
// rustle of the unrolling scroll land exactly on the picture.
#pragma once

namespace tl {

constexpr float DURATION = 58.0f;
constexpr float XFADE = 0.5f;

enum ShotId {
  SHOT_THROW = 0,  // a stone arcs into a dark cave mouth
  SHOT_SHATTER,    // hard cut: inside, a jar explodes in slow motion
  SHOT_GLOBE,      // Earth -> the Dead Sea, "1947"
  SHOT_MAP,        // Jerusalem, Jericho, Qumran, the Dead Sea
  SHOT_CLIFFS,     // aerial: the cliffs and caves of Qumran
  SHOT_CAVE,       // inside Cave 1: jars, a lid lifts, scrolls in linen
  SHOT_SCROLL,     // the Great Isaiah Scroll unrolls
  SHOT_GAP,        // the 1,000-year gap on a timeline
  SHOT_VERSE,      // Isaiah 40:8 glows on the parchment
  SHOT_AD,         // 1954: the scrolls for sale in a newspaper ad
  SHOT_OUTRO,      // the Shrine of the Book, Jerusalem
  SHOT_COUNT
};

struct Shot { int id; float start, end; bool cutIn; };
constexpr Shot SHOTS[SHOT_COUNT] = {
    {SHOT_THROW, 0.0f, 2.7f, false},    {SHOT_SHATTER, 2.7f, 6.0f, true},
    {SHOT_GLOBE, 6.0f, 10.5f, false},   {SHOT_MAP, 10.5f, 15.0f, false},
    {SHOT_CLIFFS, 15.0f, 21.0f, false}, {SHOT_CAVE, 21.0f, 27.5f, false},
    {SHOT_SCROLL, 27.5f, 34.0f, false}, {SHOT_GAP, 34.0f, 40.5f, false},
    {SHOT_VERSE, 40.5f, 47.0f, false},  {SHOT_AD, 47.0f, 52.0f, false},
    {SHOT_OUTRO, 52.0f, 58.0f, false},
};

constexpr float STONE_RELEASE = 0.55f;  // the shepherd lets the stone fly
constexpr float SHATTER = 2.7f;         // the stone hits a jar (hard cut)
constexpr float SLOWMO = 0.38f;         // shard time runs at 38% after impact
constexpr float LID_OPEN = 23.6f;       // a lid lifts off an intact jar
constexpr float SCROLLS = 24.4f;        // "SCROLLS" — the reveal
constexpr float UNROLL_START = 27.8f;   // the Isaiah scroll unrolls
constexpr float UNROLL_END = 31.6f;
constexpr float CRAZY = 34.3f;          // "but here's the crazy part"
constexpr float VERSE_GLOW = 44.3f;     // Isaiah 40:8 lights up
constexpr float AD_CIRCLE = 49.0f;      // the ad gets circled

}  // namespace tl
