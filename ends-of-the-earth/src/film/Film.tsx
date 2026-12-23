import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage } from "../stage/Stage";
import { sceneAt } from "./scenes";
import { Words } from "./Words";

/** The pictures alone, without words. */
export const Pictures: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = useMemo(() => sceneAt(f / fps), [f, fps]);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Stage scene={scene} />
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill>
    <Pictures />
    <Words />
    <Audio src={staticFile("audio/mix.wav")} />
  </AbsoluteFill>
);
