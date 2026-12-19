import React from "react";
import { Series } from "remotion";
import { ColdOpen } from "./ColdOpen";
import { Chapter } from "./ep/Chapter";
import { CHAPTER_DEFS } from "./ep/chapters";
import { chapter, F } from "./ep/time";
import { TOTAL_FRAMES } from "./timeline";

export const chapterFrames = (id: Parameters<typeof chapter>[0]) => F(chapter(id).dur);
export const EPISODE_FRAMES = TOTAL_FRAMES + CHAPTER_DEFS.reduce((a, d) => a + chapterFrames(d.id), 0);

/** The full episode: cold open + chapters 1-7. */
export const Episode: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={TOTAL_FRAMES} name="Cold open">
      <ColdOpen />
    </Series.Sequence>
    {CHAPTER_DEFS.map((d) => (
      <Series.Sequence key={d.id} durationInFrames={chapterFrames(d.id)} name={`Chapter ${d.id}`}>
        <Chapter def={d} />
      </Series.Sequence>
    ))}
  </Series>
);
