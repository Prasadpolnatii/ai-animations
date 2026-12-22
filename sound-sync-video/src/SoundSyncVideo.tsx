import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { ShapeIt, ShipIt, TypeIt } from "./scenes/Cuts";
import { Intro } from "./scenes/Intro";
import { Outro } from "./scenes/Outro";
import { Reveal } from "./scenes/Reveal";
import { Words } from "./scenes/Words";
import { Soundtrack } from "./Soundtrack";
import { useFontReady } from "./theme";
import { SCENES } from "./timing";

/** Scenes measure text, so none of them may draw before the font is ready. */
export const withFont = (Scene: React.FC): React.FC => {
  const Wrapped: React.FC = () => (useFontReady() ? <Scene /> : null);
  Wrapped.displayName = `WithFont(${Scene.name})`;
  return Wrapped;
};

export const SCENE_COMPONENTS = {
  intro: withFont(Intro),
  reveal: withFont(Reveal),
  type: withFont(TypeIt),
  shape: withFont(ShapeIt),
  ship: withFont(ShipIt),
  words: withFont(Words),
  outro: withFont(Outro),
} satisfies Record<keyof typeof SCENES, React.FC>;

export const SoundSyncVideo: React.FC = () => (
  <AbsoluteFill>
    {(Object.keys(SCENES) as (keyof typeof SCENES)[]).map((id) => {
      const Scene = SCENE_COMPONENTS[id];
      return (
        <Sequence
          key={id}
          name={id}
          from={SCENES[id].from}
          durationInFrames={SCENES[id].duration}
        >
          <Scene />
        </Sequence>
      );
    })}
    <Soundtrack />
  </AbsoluteFill>
);
