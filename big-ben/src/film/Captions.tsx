import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import cards from "../captions.json";
import { clamp, out } from "../ease";
import { heavy } from "../fonts";
import { FPS, frameAt, GOLD, SCORE, shot, type ShotName } from "../timeline";

/** How dark the band behind the words is, per shot (the bells and the page bring their own). */
const VEIL: [ShotName, number][] = [
  ["city", 0.5],
  ["gears", 0.78],
  ["plaque", 0.35],
  ["parliament", 0.7],
  ["strike", 0.86],
];

export const CaptionVeil: React.FC = () => {
  const frame = useCurrentFrame();
  const found = VEIL.find(([name]) => {
    const s = shot(name);
    return frame >= s.from && frame < s.from + s.durationInFrames;
  });
  if (!found || frame >= frameAt(SCORE.strike) + 9) {
    return null;
  }
  // stay out of the flash as the camera goes through the glass
  const flash = SCORE.shots.gears[0] * FPS;
  const k =
    found[1] * interpolate(Math.abs(frame - flash), [3, 12], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, rgba(3,6,14,0) 54%, rgba(3,6,14,${k * 0.8}) 65%, rgba(3,6,14,${k}) 74%, rgba(3,6,14,${k * 0.8}) 100%)`,
      }}
    />
  );
};

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const card = cards.find(
    (c) => frame >= frameAt(c.from) - 1 && frame < frameAt(c.to),
  );
  if (!card) {
    return null;
  }
  // over the river and under the verse the words sit lower, clear of the bus and the text
  const during = (name: ShotName) =>
    card.from >= SCORE.shots[name][0] && card.from < SCORE.shots[name][1];
  const low = during("page") || during("city");
  return (
    <AbsoluteFill
      style={{
        top: low ? 1430 : 1290,
        alignItems: "center",
        opacity: interpolate(
          frame,
          [frameAt(card.to) - 3, frameAt(card.to)],
          [1, 0],
          clamp,
        ),
      }}
    >
      <div
        style={{
          width: 900,
          textAlign: "center",
          textWrap: "balance",
          fontFamily: heavy,
          fontWeight: 800,
          fontSize: 82,
          lineHeight: 1.12,
          letterSpacing: -1,
          color: "white",
          textShadow:
            "0 5px 22px rgba(0,0,0,0.9), 0 2px 5px rgba(0,0,0,0.8), 0 0 60px rgba(0,0,0,0.6)",
        }}
      >
        {card.words.map((w, i) => {
          const f = frame - frameAt(w.at);
          return (
            <React.Fragment key={i}>
              {i ? " " : null}
              <span
                style={{
                  display: "inline-block",
                  color: w.gold ? GOLD : undefined,
                  opacity: interpolate(f, [-1, 2], [0, 1], clamp),
                  translate: `0px ${interpolate(f, [-1, 6], [18, 0], out)}px`,
                }}
              >
                {w.text}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
