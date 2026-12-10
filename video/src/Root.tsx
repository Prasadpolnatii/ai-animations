import React from "react";
import { Composition, Folder } from "remotion";
import { Documentary } from "./Documentary";
import { PROOF_FRAMES, Proof } from "./v2/Proof";
import { MapSheet } from "./v2/MapSheet";
import { Batch, Cut } from "./v2/Batch";
import cutB1 from "./v2/cuts/b1.json";
import cutB2 from "./v2/cuts/b2.json";
import cutB0 from "./v2/cuts/b0.json";
import { Trailer, TRAILER_FRAMES } from "./v2/Trailer";
import cutB3 from "./v2/cuts/b3.json";
import { STYLE_FRAMES, STYLE_FRAME_LEN, StyleFrames } from "./v2/StyleFrames";
import { chapter, FPS, TOTAL_FRAMES } from "./data";

// Locked to audio/master/timeline.json: 54,473 frames at 30 fps (30:15.752).
const PREVIEW_END = chapter("ch02_black_obelisk").frame; // 00:00 → 04:05.470

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Documentary" component={Documentary} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    <Folder name="Previews">
      <Composition id="Preview-ColdOpen-Intro-Ch01" component={Documentary} durationInFrames={PREVIEW_END} fps={FPS} width={1920} height={1080} />
    </Folder>
    <Folder name="V2">
      <Composition id="V2-B1-Ch02-05" component={() => <Batch cut={cutB1 as unknown as Cut} />} durationInFrames={Math.round((cutB1 as unknown as Cut).duration * FPS)} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-B2-Ch06-09" component={() => <Batch cut={cutB2 as unknown as Cut} />} durationInFrames={Math.round((cutB2 as unknown as Cut).duration * FPS)} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-B0-Opening" component={() => <Batch cut={cutB0 as unknown as Cut} />} durationInFrames={Math.round((cutB0 as unknown as Cut).duration * FPS)} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-Trailer-Vertical" component={Trailer} durationInFrames={TRAILER_FRAMES} fps={FPS} width={1080} height={1920} />
      <Composition id="V2-B3-Ch10-Outro" component={() => <Batch cut={cutB3 as unknown as Cut} />} durationInFrames={Math.round((cutB3 as unknown as Cut).duration * FPS)} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-MapSheet" component={MapSheet} durationInFrames={480} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-Proof" component={Proof} durationInFrames={PROOF_FRAMES} fps={FPS} width={1920} height={1080} />
      <Composition id="V2-StyleFrames" component={StyleFrames} durationInFrames={STYLE_FRAMES.length * STYLE_FRAME_LEN} fps={FPS} width={1920} height={1080} />
    </Folder>
  </>
);
