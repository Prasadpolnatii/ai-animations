import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Backdrop } from "./components/Backdrop";
import { Footage } from "./components/Footage";
import { ScripturePanel } from "./components/ScripturePanel";
import { StainedGlass } from "./components/StainedGlass";
import { TitleCard } from "./components/TitleCard";
import { FOOTAGE, INTRO, OUTRO, smoothLevel } from "./timeline";

export const Recitation: React.FC = () => {
  const f = useCurrentFrame() - INTRO;
  const glow = smoothLevel(f, 6);
  // Each ring of glass reacts a little later than the one inside it.
  const rings = [0, 1, 2, 3].map((r) => smoothLevel(f - r * 5, 3));

  return (
    <AbsoluteFill>
      <Backdrop glow={glow} />
      <Sequence name="Intro" durationInFrames={INTRO}>
        <TitleCard title="దేవుని వాక్యము" subtitle="లేఖన పఠనము" fadeOut />
      </Sequence>
      <Sequence name="Recitation" from={INTRO} durationInFrames={FOOTAGE}>
        <StainedGlass
          id="l"
          motif="cross"
          levels={rings}
          style={{ left: 32, top: 50 }}
        />
        <StainedGlass
          id="r"
          motif="dove"
          levels={rings}
          style={{ right: 32, top: 50 }}
        />
        <Footage />
        <ScripturePanel glow={glow} />
        <Audio src={staticFile("media/voice.wav")} />
      </Sequence>
      <Sequence name="Outro" from={INTRO + FOOTAGE} durationInFrames={OUTRO}>
        <TitleCard title="దేవునికే మహిమ" fadeOut />
      </Sequence>
    </AbsoluteFill>
  );
};
