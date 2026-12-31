import React from "react";
import { AbsoluteFill, Audio, Composition, OffthreadVideo, staticFile } from "remotion";
import { Cover } from "./Cover";
import { Words } from "./Words";
import score from "./score.json";

/** The film as it goes out: ray-traced pictures (scripts/pictures.sh), words, sound. */
const Film: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "black" }}>
    <OffthreadVideo src={staticFile("pictures.mp4")} muted />
    <Words />
    <Audio src={staticFile("audio/mix.wav")} />
  </AbsoluteFill>
);

const size = { durationInFrames: Math.round(score.duration * score.fps), fps: score.fps, width: 1080, height: 1920 };

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} {...size} />
    <Composition id="Words" component={Words} {...size} />
    <Composition id="Cover" component={Cover} {...size} durationInFrames={1} />
  </>
);
