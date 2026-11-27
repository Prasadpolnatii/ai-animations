import { Easing, interpolate } from "remotion";
import { BRANCHES, BranchId, END_YEAR, EVENTS } from "./data";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

// ---------- Timing (frames, relative to the timeline scene) ----------
export const INTRO_FRAMES = 90;
export const TIMELINE_OFFSET = 78; // timeline starts slightly before the intro ends (crossfade)

const TRAVEL = 16; // frames the year counter spends travelling to the next event
const SLOT = 52; // regular event length
const MAJOR_SLOT = 75; // major event length
const FINAL_TRAVEL = 45; // last event -> present day

export type ScheduledEvent = (typeof EVENTS)[number] & {
  index: number;
  travelStart: number;
  birth: number; // frame the year counter lands on the event year
  next: number; // birth frame of the next event (or end of timeline)
};

const scheduled: ScheduledEvent[] = [];
{
  let t = 0;
  EVENTS.forEach((e, index) => {
    const travel = index === 0 ? 10 : TRAVEL;
    scheduled.push({ ...e, index, travelStart: t, birth: t + travel, next: 0 });
    t += e.major ? MAJOR_SLOT : SLOT;
  });
  scheduled.forEach((e, i) => {
    e.next = i < scheduled.length - 1 ? scheduled[i + 1].birth : scheduled[i].birth + 9999;
  });
}
export const SCHEDULE = scheduled;

const lastEvent = scheduled[scheduled.length - 1];
export const TREE_COMPLETE = lastEvent.travelStart + SLOT + FINAL_TRAVEL;
lastEvent.next = TREE_COMPLETE;

export const OUTRO_START = TREE_COMPLETE + 20;
export const OUTRO_FRAMES = 250;
export const TIMELINE_FRAMES = OUTRO_START + OUTRO_FRAMES;
export const TOTAL_FRAMES = TIMELINE_OFFSET + TIMELINE_FRAMES;

export const BIRTH_FRAME = Object.fromEntries(
  scheduled.flatMap((e) => e.branches.map((id) => [id, e.birth])),
) as Record<BranchId, number>;

// ---------- Year counter ----------
const yearKeys: { frame: number; year: number }[] = [];
scheduled.forEach((e, i) => {
  const prevYear = i === 0 ? e.year : scheduled[i - 1].year;
  yearKeys.push({ frame: e.travelStart, year: prevYear });
  yearKeys.push({ frame: e.birth, year: e.year });
});
yearKeys.push({ frame: TREE_COMPLETE - FINAL_TRAVEL, year: lastEvent.year });
yearKeys.push({ frame: TREE_COMPLETE, year: END_YEAR });

export const yearAt = (frame: number) =>
  interpolate(
    frame,
    yearKeys.map((k) => k.frame),
    yearKeys.map((k) => k.year),
    {
      easing: Easing.bezier(0.65, 0, 0.35, 1),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

// Number of distinct churches alive at a given frame.
export const churchCountAt = (frame: number) => {
  const year = yearAt(frame);
  return BRANCHES.filter((b) => {
    const born = frame >= BIRTH_FRAME[b.id];
    const dead = b.end !== undefined && year >= b.end && frame >= BIRTH_FRAME.cath;
    return born && !dead;
  }).length;
};

// ---------- Tree geometry ----------
export const TREE_TOP = 684;
export const TREE_BOTTOM = 1404;
export const LABEL_TOP = TREE_BOTTOM + 18;
export const FORK_DY = 22;

const LANE_LEFT = 74;
const LANE_RIGHT = WIDTH - 130; // keep clear of the Shorts action buttons
const LANE_COUNT = 25;
export const LANE_GAP = (LANE_RIGHT - LANE_LEFT) / (LANE_COUNT - 1);
export const laneX = (lane: number) => LANE_LEFT + lane * LANE_GAP;

// Piecewise time scale: early centuries compressed, the busy modern era stretched.
const Y_ANCHORS: [number, number][] = [
  [33, 0],
  [1000, 0.14],
  [1500, 0.27],
  [1560, 0.38],
  [1700, 0.5],
  [1800, 0.58],
  [1900, 0.78],
  [END_YEAR, 1],
];

export const yOf = (year: number) =>
  TREE_TOP +
  (TREE_BOTTOM - TREE_TOP) *
    interpolate(
      year,
      Y_ANCHORS.map((a) => a[0]),
      Y_ANCHORS.map((a) => a[1]),
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
