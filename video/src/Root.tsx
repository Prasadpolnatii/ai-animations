import React from "react";
import { Composition, Folder } from "remotion";
import { Documentary } from "./Documentary";
import { chapter, FPS, TOTAL_FRAMES } from "./data";

// Locked to audio/master/timeline.json: 54,473 frames at 30 fps (30:15.752).
const PREVIEW_END = chapter("ch02_black_obelisk").frame; // 00:00 → 04:05.470

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Documentary" component={Documentary} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    <Folder name="Previews">
      <Composition id="Preview-ColdOpen-Intro-Ch01" component={Documentary} durationInFrames={PREVIEW_END} fps={FPS} width={1920} height={1080} />
    </Folder>
  </>
);
