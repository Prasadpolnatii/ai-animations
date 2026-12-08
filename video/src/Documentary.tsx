import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { timeline } from "./data";
import { at, sec2f } from "./lib/cues";
import { C } from "./theme";
import { ChapterOverlay, EvidenceMeterOverlay, QuoteOverlay, ScriptureOverlay } from "./components/overlays";
import { ColdOpen } from "./scenes/ColdOpen";
import { Intro } from "./scenes/Intro";
import { Ch01Mesha } from "./scenes/Ch01Mesha";
import { PendingChapter } from "./scenes/PendingChapter";
import { TitleCard } from "./scenes/TitleCard";

const SCENES: Record<string, React.FC> = {
  cold_open: ColdOpen,
  intro: Intro,
  ch01_mesha: Ch01Mesha,
};

// Each chapter keeps rendering 30 frames past its end so the next chapter can dissolve over it.
const TAIL = 30;
const titleIn = sec2f(at("cold_open", "names israel's king", { edge: "end" }) + 0.15);
const TITLE_DUR = 105;
const DUAL_MONO_GAIN = Math.pow(10, -3.01 / 20);

export const Documentary: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    {timeline.chapters.map((ch) => {
      const Scene = SCENES[ch.id];
      return (
        <Sequence key={ch.id} name={ch.title} from={ch.frame} durationInFrames={ch.end.frame - ch.frame + TAIL}>
          {Scene ? <Scene /> : <PendingChapter id={ch.id} />}
        </Sequence>
      );
    })}
    {/* Global overlays: never clipped by a chapter boundary */}
    <ChapterOverlay />
    <ScriptureOverlay />
    <QuoteOverlay />
    <EvidenceMeterOverlay />
    <Sequence name="Main title" from={titleIn} durationInFrames={TITLE_DUR}>
      <TitleCard dur={TITLE_DUR} />
    </Sequence>
    {/* The master is mono at -14 LUFS. Remotion writes it as dual-mono stereo, which BS.1770 measures
        +3 LU louder, so the stereo deliverable gets -3.01 dB to measure -14 LUFS as stereo too. */}
    <Audio src={staticFile("audio/master.wav")} volume={DUAL_MONO_GAIN} />
  </AbsoluteFill>
);
