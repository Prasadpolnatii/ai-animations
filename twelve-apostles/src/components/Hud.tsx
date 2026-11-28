import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";
import { GOLD, SCHEDULE, apostlesAt, continentsAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const apostles = apostlesAt(frame);
  const continents = continentsAt(frame);
  const lastApostle = [...SCHEDULE].reverse().find((b) => b.apostle && b.birth <= frame)?.birth ?? -99;
  const tick = interpolate(frame, [lastApostle, lastApostle + 4, lastApostle + 14], [1, 1.12, 1], clamp);
  const lastChange = [...SCHEDULE].reverse().find((b) => b.continents && b.birth <= frame)?.birth ?? -99;
  const bump = interpolate(frame, [lastChange, lastChange + 4, lastChange + 14], [1, 1.2, 1], clamp);

  return (
    <>
      <Interactive.Div
        name="Series title"
        style={{
          position: "absolute",
          top: 104,
          left: 80,
          right: 80,
          fontFamily: display,
          fontWeight: 500,
          fontSize: 40,
          letterSpacing: 4,
          color: "#ffc93c",
          textTransform: "uppercase",
          opacity: interpolate(frame, [0, 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Where the 12 apostles went
      </Interactive.Div>
      <div
        style={{
          position: "absolute",
          top: 158,
          left: 80,
          right: 80,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          fontFamily: display,
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <span
            style={{
              fontSize: 176,
              fontWeight: 700,
              lineHeight: 1,
              fontVariantNumeric: "tabular-nums",
              scale: String(tick),
              transformOrigin: "left bottom",
            }}
          >
            {apostles}
          </span>
          <span style={{ fontSize: 44, fontWeight: 500, opacity: 0.65, letterSpacing: 2 }}>OF 12 APOSTLES</span>
        </div>
        <div style={{ textAlign: "right", paddingBottom: 10 }}>
          <div
            style={{
              fontSize: 112,
              fontWeight: 700,
              lineHeight: 1,
              color: GOLD,
              scale: String(bump),
              transformOrigin: "right bottom",
            }}
          >
            {continents}
          </div>
          <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: 3, opacity: 0.7 }}>
            {continents === 1 ? "CONTINENT" : "CONTINENTS"}
          </div>
        </div>
      </div>
    </>
  );
};

export const BeatCards: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {SCHEDULE.map((b) => {
        // Cards never overlap: the outgoing card is gone by next - 5, the incoming one starts at birth - 4.
        if (frame < b.birth - 4 || frame > b.next) return null;
        const enter = interpolate(frame, [b.birth - 4, b.birth + 10], [0, 1], { ...clamp, easing: easeOut });
        const exit = interpolate(frame, [b.next - 14, b.next - 5], [0, 1], clamp);
        return (
          <div
            key={b.index}
            style={{
              position: "absolute",
              top: 384,
              left: 80,
              right: 80,
              display: "flex",
              gap: 28,
              opacity: enter * (1 - exit),
              translate: `0px ${(1 - enter) * 40 + exit * -24}px`,
            }}
          >
            <div style={{ width: 10, borderRadius: 5, background: GOLD, boxShadow: `0 0 24px ${GOLD}` }} />
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 500,
                  fontSize: 30,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                {b.kicker}
              </div>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 700,
                  fontSize: b.title.length > 18 ? 70 : 84,
                  lineHeight: 1.05,
                  color: GOLD,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {b.title}
              </div>
              <div
                style={{
                  fontFamily: body,
                  fontSize: 40,
                  lineHeight: 1.25,
                  color: "rgba(255,255,255,0.9)",
                  marginTop: 8,
                }}
              >
                {b.fact}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

// Big counter that runs during a beat's hold (used for Africa, 1900 -> 2020).
export const StatCounter: React.FC = () => {
  const frame = useCurrentFrame();
  const b = SCHEDULE.find((s) => s.stat && frame >= s.birth && frame <= s.next);
  if (!b || !b.stat) return null;
  const value = Math.round(
    interpolate(frame, [b.birth + 8, b.next - 14], [b.stat.from, b.stat.to], {
      ...clamp,
      easing: Easing.bezier(0.65, 0, 0.35, 1),
    }),
  );
  const show = interpolate(frame, [b.birth, b.birth + 10, b.next - 8, b.next], [0, 1, 1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1480,
        textAlign: "center",
        fontFamily: display,
        color: "white",
        opacity: show,
        textShadow: "0 4px 24px rgba(0,0,0,0.8)",
      }}
    >
      <div style={{ fontSize: 150, fontWeight: 700, lineHeight: 1, color: GOLD, fontVariantNumeric: "tabular-nums" }}>
        {value}M
      </div>
      <div style={{ fontSize: 40, fontWeight: 500, letterSpacing: 3, textTransform: "uppercase" }}>
        {b.stat.label}
      </div>
    </div>
  );
};
