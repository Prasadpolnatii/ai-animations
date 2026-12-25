import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { display, serif } from "../fonts";
import { FPS, verses } from "../timeline";
import { OpenBible } from "./OpenBible";
import { VoiceWave } from "./VoiceWave";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Lower third. Shows the verse being recited; falls back to a title when verses.json has none. */
export const ScripturePanel: React.FC<{ glow: number }> = ({ glow }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const verse = verses.find((v) => t >= v.start && t < v.end);
  const words = verse?.text.split(" ") ?? [];
  const length = verse?.text.length ?? 0;
  const size = length > 190 ? 29 : length > 100 ? 36 : 46;

  return (
    <div
      style={{
        position: "absolute",
        left: 130,
        right: 130,
        top: 806,
        height: 236,
        borderRadius: 26,
        border: "3px solid #c9973f",
        background:
          "linear-gradient(100deg, #2a1420ee, #1a1836ee 55%, #2a1420ee)",
        display: "flex",
        alignItems: "center",
        gap: 34,
        padding: "0 46px",
        boxSizing: "border-box",
        opacity: interpolate(frame, [0, 24], [0, 1], clamp),
        translate: interpolate(frame, [0, 30], ["0px 120px", "0px 0px"], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <OpenBible glow={glow} width={240} style={{ flexShrink: 0 }} />
      {verse ? (
        <>
          <div
            style={{
              flex: 1,
              fontFamily: serif,
              fontWeight: 600,
              fontSize: size,
              lineHeight: 1.5,
              color: "#fff4d6",
            }}
          >
            {words.map((w, i) => {
              // Reveal across the first 80% of the verse, so text leads the voice slightly.
              const at =
                verse.start +
                ((verse.end - verse.start) * 0.8 * i) / words.length;
              return (
                <span
                  key={i}
                  style={{
                    opacity: interpolate(
                      t,
                      [at - 0.15, at + 0.25],
                      [0.22, 1],
                      clamp,
                    ),
                  }}
                >
                  {w}{" "}
                </span>
              );
            })}
          </div>
          <div style={{ width: 250, flexShrink: 0, textAlign: "center" }}>
            <div
              style={{
                fontFamily: display,
                fontSize: 32,
                lineHeight: 1.35,
                color: "#f4c25b",
                marginBottom: 12,
              }}
            >
              {verse.ref}
            </div>
            <VoiceWave footageFrame={frame} width={250} height={60} />
          </div>
        </>
      ) : (
        <>
          <div
            style={{
              flexShrink: 0,
              fontFamily: display,
              fontSize: 76,
              lineHeight: 1.4,
              color: "#ffe3a1",
            }}
          >
            దేవుని వాక్యము
          </div>
          <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
            <VoiceWave footageFrame={frame} width={640} height={150} />
          </div>
        </>
      )}
    </div>
  );
};
