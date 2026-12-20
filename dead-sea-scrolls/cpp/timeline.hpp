// timeline.hpp — the edit. Shot boundaries and cue times are derived from the
// narration (narration/build_narration.py writes timeline.gen.hpp), so the
// picture, the music and the voice share one clock. The native soundtrack
// renderer includes this directly; the browser reads it through wasm exports.
#pragma once
#include "timeline.gen.hpp"

namespace tl {

constexpr float XFADE = 0.5f;

enum ShotId {
  SHOT_THROW = 0,  // a stone arcs into a dark cave mouth
  SHOT_SHATTER,    // hard cut: inside, a jar explodes in slow motion
  SHOT_GLOBE,      // Earth (NASA Blue Marble) -> the Dead Sea, "1947"
  SHOT_MAP,        // Blue Marble map: Jerusalem, Qumran, the Dead Sea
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
    {SHOT_THROW, T_THROW_START, T_THROW_END, false},       {SHOT_SHATTER, T_SHATTER_START, T_SHATTER_END, true},
    {SHOT_GLOBE, T_GLOBE_START, T_GLOBE_END, false},       {SHOT_MAP, T_MAP_START, T_MAP_END, false},
    {SHOT_CLIFFS, T_CLIFFS_START, T_CLIFFS_END, false},    {SHOT_CAVE, T_CAVE_START, T_CAVE_END, false},
    {SHOT_SCROLL, T_SCROLL_START, T_SCROLL_END, false},    {SHOT_GAP, T_GAP_START, T_GAP_END, false},
    {SHOT_VERSE, T_VERSE_START, T_VERSE_END, false},       {SHOT_AD, T_AD_START, T_AD_END, false},
    {SHOT_OUTRO, T_OUTRO_START, T_OUTRO_END, false},
};

}  // namespace tl
