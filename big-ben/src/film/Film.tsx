import { Audio, Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { shot, TOTAL } from "../timeline";
import { Words } from "./Words";

const FULL: React.CSSProperties = { width: "100%", height: "100%" };

export const Film: React.FC = () => {
  const story = shot("city").from;
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Sequence name="Shot 1" {...shot("hook")}>
        <Video
          src={staticFile("shots/shot01.mp4")}
          muted
          objectFit="cover"
          style={FULL}
        />
      </Sequence>
      <Sequence name="Shots 2-7" from={story} durationInFrames={TOTAL - story}>
        <Video
          src={staticFile("shots/story.mp4")}
          muted
          objectFit="cover"
          style={FULL}
        />
      </Sequence>
      <Words />
      <Audio src={staticFile("audio/mix.wav")} />
    </AbsoluteFill>
  );
};
