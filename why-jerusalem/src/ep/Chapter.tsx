import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { FilmLook } from "../components/FilmLook";
import { Sfx } from "../components/Sfx";
import { BROLL } from "./broll";
import { BrollLayer } from "./shots/Broll";
import { ChapterCard } from "./shots/ChapterCard";
import { Enter, ENTER_DUR, ENTER_SFX, ShotCtx, ShotEnter } from "./shot";
import { chapter, ChapterId, F } from "./time";

export type ShotDef = {
  /** Chapter time (s) the shot cuts in. */
  from: number;
  enter?: Enter;
  el: React.ReactNode;
  name?: string;
};

export type ChapterDef = {
  id: ChapterId;
  /** Subtitle under the chapter title, e.g. "JUDEA · 63 BC – AD 26". */
  kicker: string;
  shots: ShotDef[];
  /** Music bed volume (the score is pre-ducked under the voice). */
  musicVolume?: number;
};

/** Renders a chapter: title card, shots with transitions, narration, score. */
export const Chapter: React.FC<{ def: ChapterDef }> = ({ def }) => {
  const info = chapter(def.id);
  const total = F(info.dur);
  const shots: ShotDef[] = [
    ...(info.card > 0
      ? [{ from: 0, enter: "cut" as Enter, name: "card", el: <ChapterCard number={info.number} title={info.title} kicker={def.kicker} dur={info.card} /> }]
      : []),
    ...def.shots,
  ].sort((a, b) => a.from - b.from);

  return (
    <FilmLook>
      <AbsoluteFill style={{ backgroundColor: "#0b0a09" }}>
        {shots.map((s, i) => {
          const from = F(s.from);
          const next = shots[i + 1];
          // Keep this shot alive under the next one while it transitions in.
          const overlap = next ? F(ENTER_DUR[next.enter ?? "cut"]) + 2 : 0;
          const end = next ? F(next.from) + overlap : total;
          const enter = s.enter ?? "cut";
          const sfx = ENTER_SFX[enter];
          return (
            <Sequence key={i} from={from} durationInFrames={Math.max(1, end - from)} name={s.name ?? `shot ${i}`} premountFor={45}>
              <ShotCtx.Provider value={{ start: s.from, end: next ? next.from : info.dur }}>
                <ShotEnter kind={enter} seed={`${def.id}${i}`}>
                  {s.el}
                </ShotEnter>
                {sfx && i > 0 ? <Sfx name={sfx.sfx} at={Math.max(0, -F(sfx.lead))} volume={sfx.vol} /> : null}
              </ShotCtx.Provider>
            </Sequence>
          );
        })}
        <BrollLayer inserts={BROLL()[def.id] ?? []} />
      </AbsoluteFill>
      {info.beats.map((b) => (
        <Sequence key={b.id} from={F(b.start)} durationInFrames={F(b.dur) + 15} name={`vo ${b.id}`} layout="none">
          <Audio src={staticFile(b.file)} volume={1} />
        </Sequence>
      ))}
      <Audio src={staticFile(`music/${def.id}.mp3`)} volume={def.musicVolume ?? 0.55} />
    </FilmLook>
  );
};
