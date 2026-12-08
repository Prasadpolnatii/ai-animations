import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { timeline } from "./data";
import { at, sec2f } from "./lib/cues";
import { C } from "./theme";
import { FilmGrain } from "./components/primitives";
import { ChapterOverlay, EvidenceMeterOverlay, QuoteOverlay, ScriptureOverlay } from "./components/overlays";
import { ColdOpen } from "./scenes/ColdOpen";
import { Intro } from "./scenes/Intro";
import { Ch01Mesha } from "./scenes/Ch01Mesha";
import { PendingChapter } from "./scenes/PendingChapter";
import { Ch02BlackObelisk, Ch03TelDan } from "./scenes/act1";
import { Ch04Hezekiah, Ch05Lachish, Ch06Prism } from "./scenes/act2";
import { Ch07KetefHinnom, Ch08Chronicle, Ch09Jehoiachin, Ch10Cyrus } from "./scenes/act3";
import { Ch11Scrolls, Ch12Caiaphas, Ch13Pilate, Ch14Yehohanan, Outro } from "./scenes/act4";
import { TitleCard } from "./scenes/TitleCard";

const SCENES: Record<string, React.FC> = {
  cold_open: ColdOpen,
  intro: Intro,
  ch01_mesha: Ch01Mesha,
  ch02_black_obelisk: Ch02BlackObelisk,
  ch03_tel_dan: Ch03TelDan,
  ch04_hezekiah: Ch04Hezekiah,
  ch05_lachish_reliefs: Ch05Lachish,
  ch06_sennacherib_prism: Ch06Prism,
  ch07_ketef_hinnom: Ch07KetefHinnom,
  ch08_babylon_chronicle: Ch08Chronicle,
  ch09_jehoiachin: Ch09Jehoiachin,
  ch10_cyrus: Ch10Cyrus,
  ch11_dead_sea_scrolls: Ch11Scrolls,
  ch12_caiaphas: Ch12Caiaphas,
  ch13_pilate: Ch13Pilate,
  ch14_yehohanan: Ch14Yehohanan,
  outro: Outro,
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
    <FilmGrain />
    {/* The master is mono at -14 LUFS. Remotion writes it as dual-mono stereo, which BS.1770 measures
        +3 LU louder, so the stereo deliverable gets -3.01 dB to measure -14 LUFS as stereo too. */}
    <Audio src={staticFile("audio/master.wav")} volume={DUAL_MONO_GAIN} />
  </AbsoluteFill>
);
