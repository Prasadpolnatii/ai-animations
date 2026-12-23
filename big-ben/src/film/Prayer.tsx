import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, out } from "../ease";
import { heavy } from "../fonts";
import { frameAt, GOLD, SCORE } from "../timeline";
import { Tile } from "./Tile";

const START = SCORE.shots.bells[0];
const notes = SCORE.phrases.flatMap((p) => p.at.map((at) => at - START));

/** Shot 4: sixteen notes, sixteen words. Each tile clears on its own bell. */
export const Prayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ fontFamily: heavy }}>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(0deg, rgba(3,6,14,0.82) 0%, rgba(3,6,14,0.66) 30%, rgba(3,6,14,0) 52%)",
        }}
      />
      {SCORE.phrases.map((p, k) => {
        const from = k === 0 ? 0.08 : p.at[0] - START - 0.4;
        const next = SCORE.phrases[k + 1];
        const to = next ? next.at[0] - START - 0.46 : n / fps - 0.12;
        if (t < from || t > to) {
          return null;
        }
        return (
          <AbsoluteFill
            key={k}
            style={{
              top: 1168,
              alignItems: "center",
              gap: 26,
              fontWeight: 900,
              fontSize: 104,
              lineHeight: 1.05,
              opacity: Math.min(
                interpolate(t, [from, from + 0.1], [0, 1], clamp),
                interpolate(t, [to - 0.12, to], [1, 0], clamp),
              ),
              translate: `0px ${interpolate(t, [from, from + 0.3], [40, 0], out)}px`,
            }}
          >
            {[0, 2].map((i) => (
              <div key={i} style={{ display: "flex", gap: 26 }}>
                {[i, i + 1].map((j) => (
                  <Tile
                    key={j}
                    text={p.words[j]}
                    at={p.at[j] - START}
                    reveal
                    size={104}
                  />
                ))}
              </div>
            ))}
          </AbsoluteFill>
        );
      })}
      {/* progress: a dot for every bell */}
      <div
        style={{
          position: "absolute",
          top: 1618,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 14,
        }}
      >
        {notes.map((at, i) => {
          const f = frame - frameAt(at);
          return (
            <div
              key={at}
              style={{
                width: 20,
                height: 20,
                marginRight: i % 4 === 3 && i < 15 ? 20 : 0,
                borderRadius: "50%",
                border: `3px solid ${GOLD}`,
                backgroundColor: f >= 0 ? GOLD : "transparent",
                opacity: f >= 0 ? 1 : 0.45,
                scale:
                  f < 0 ? 1 : interpolate(f, [0, 2, 10], [1, 1.7, 1], clamp),
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
