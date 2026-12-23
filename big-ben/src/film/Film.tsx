import { Audio, Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Watermark } from "../components/Watermark";
import { shot, TOTAL } from "../timeline";
import { Captions, CaptionVeil } from "./Captions";
import { HookTitle } from "./HookTitle";
import { Prayer } from "./Prayer";
import { SingIt } from "./SingIt";
import { Verse } from "./Verse";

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
        <HookTitle />
      </Sequence>
      <Sequence name="Shots 2-7" from={story} durationInFrames={TOTAL - story}>
        <Video
          src={staticFile("shots/story.mp4")}
          muted
          objectFit="cover"
          style={FULL}
        />
      </Sequence>
      <CaptionVeil />
      <Sequence name="Prayer" {...shot("bells")}>
        <Prayer />
      </Sequence>
      <Sequence name="Verse" {...shot("page")}>
        <Verse />
      </Sequence>
      <Sequence name="Sing it" {...shot("strike")}>
        <SingIt />
      </Sequence>
      <Captions />
      <Watermark />
      <Audio src={staticFile("audio/mix.wav")} />
    </AbsoluteFill>
  );
};
