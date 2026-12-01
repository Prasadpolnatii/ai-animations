import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Globe } from "../components/Globe";
import { StoryOverlays } from "../components/StoryOverlays";
import { BeatCards, Header } from "../components/Hud";
import { MapSfx } from "../components/Soundtrack";
import { SHOT_COMPONENTS } from "../shots";
import { OUTRO_FRAMES, OUTRO_START, SHOTS } from "../timeline";
import { Outro } from "./Outro";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIP = 6; // frames of the dip to black between the map and a 3D shot

export const MapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const recede = interpolate(frame, [OUTRO_START, OUTRO_START + 16], [0, 1], clamp);
  const covered = SHOTS.some((s) => frame >= s.from + DIP && frame < s.to - DIP);

  return (
    <AbsoluteFill name="Map" style={{ background: "radial-gradient(circle at 50% 62%, #1b1f3a 0%, #0b0d17 70%)" }}>
      <AbsoluteFill style={{ opacity: 1 - recede * 0.5, filter: recede > 0 ? `blur(${recede * 2}px)` : undefined }}>
        {covered ? null : <Globe />}
        <StoryOverlays />
      </AbsoluteFill>
      {SHOTS.map((s) => {
        const Shot = SHOT_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} name={`3D: ${s.id}`} from={s.from} durationInFrames={s.to - s.from} layout="absolute-fill">
            <Shot />
            <AbsoluteFill
              style={{ background: "#000", opacity: interpolate(frame, [s.from, s.from + DIP, s.to - DIP, s.to], [1, 0, 0, 1], clamp), pointerEvents: "none" }}
            />
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ opacity: 1 - recede }}>
        <BeatCards />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: interpolate(frame, [70, 100], [0, 1], clamp) }}>
        <Header />
      </AbsoluteFill>
      <MapSfx />
      <Sequence name="Outro" from={OUTRO_START} durationInFrames={OUTRO_FRAMES} layout="absolute-fill">
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
