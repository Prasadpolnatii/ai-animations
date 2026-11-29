import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Globe } from "../components/Globe";
import { StoryOverlays } from "../components/StoryOverlays";
import { StormShot } from "../StormTest";
import { WreckShot } from "../WreckTest";
import { BeatCards, Header } from "../components/Hud";
import { MapSfx } from "../components/Soundtrack";
import { quakeAt } from "../story";
import { OUTRO_FRAMES, OUTRO_START, STORM_FRAMES, STORM_IN, STORM_OUT, WRECK_FRAMES, WRECK_IN, WRECK_OUT } from "../timeline";
import { Outro } from "./Outro";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const MapScene: React.FC = () => {
  const frame = useCurrentFrame();
  // In the outro the globe stays behind the closing numbers, the whole route on it
  const recede = interpolate(frame, [OUTRO_START, OUTRO_START + 16], [0, 1], clamp);
  const [qx, qy] = quakeAt(frame);
  const in3d = (frame >= STORM_IN + 4 && frame <= STORM_OUT - 4) || (frame >= WRECK_IN + 4 && frame <= WRECK_OUT - 4);

  return (
    <AbsoluteFill name="Map" style={{ background: "radial-gradient(circle at 50% 62%, #1b1f3a 0%, #0b0d17 70%)" }}>
      <AbsoluteFill style={{ opacity: 1 - recede * 0.5, filter: recede > 0 ? `blur(${recede * 2}px)` : undefined, translate: `${qx}px ${qy}px` }}>
        {/* the globe is hidden under the 3D shots, so it isn't drawn there */}
        {in3d ? null : <Globe />}
        <StoryOverlays />
      </AbsoluteFill>
      {/* the storm: the 3D grain ship in the gale, cut in from a dive into the clouds */}
      <Sequence name="Storm at sea (3D)" from={STORM_IN} durationInFrames={STORM_FRAMES} layout="absolute-fill">
        <StormShot gain={0.7} />
        <AbsoluteFill style={{ background: "#e8eef8", opacity: interpolate(frame, [STORM_IN, STORM_IN + 8, STORM_OUT - 6, STORM_OUT], [0.9, 0, 0, 0.6], clamp) }} />
      </Sequence>
      <AbsoluteFill style={{ background: "#e8eef8", opacity: interpolate(frame, [STORM_OUT - 1, STORM_OUT, STORM_OUT + 12], [0, 0.6, 0], clamp), pointerEvents: "none" }} />
      {/* the wreck off Malta (3D): in and out on short dips to black */}
      <Sequence name="Wreck off Malta (3D)" from={WRECK_IN} durationInFrames={WRECK_FRAMES} layout="absolute-fill">
        <WreckShot gain={0.8} />
        <AbsoluteFill style={{ background: "#000", opacity: interpolate(frame, [WRECK_IN, WRECK_IN + 6, WRECK_OUT - 6, WRECK_OUT], [1, 0, 0, 1], clamp) }} />
      </Sequence>
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(frame, [WRECK_OUT - 1, WRECK_OUT, WRECK_OUT + 8], [0, 1, 0], clamp), pointerEvents: "none" }} />
      <AbsoluteFill style={{ opacity: 1 - recede }}>
        <BeatCards />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: interpolate(frame, [0, 10], [0, 1], clamp) * (1 - recede * 0.0) }}>
        <Header />
      </AbsoluteFill>
      <MapSfx />
      <Sequence name="Outro" from={OUTRO_START} durationInFrames={OUTRO_FRAMES} layout="absolute-fill">
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
