import timelineJson from "./timeline.json";
import wordsJson from "./words.json";
import assetsJson from "./assets.json";
import type { Asset, Timeline, Word } from "./types";

// Synced from audio/master/ by `npm run sync-data`. Never hand-edit these JSON files.
export const timeline = timelineJson as unknown as Timeline;
export const words = wordsJson as Word[];
export const assets = assetsJson as unknown as Record<string, Asset>;
export const FPS = timeline.fps;
export const TOTAL_FRAMES = timeline.duration.frame;

export const chapter = (id: string) => {
  const c = timeline.chapters.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown chapter ${id}`);
  return c;
};
