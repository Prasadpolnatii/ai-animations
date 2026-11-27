import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { BRANCH_BY_ID } from "../data";
import { body, display } from "../fonts";
import { SCHEDULE, churchCountAt, yearAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const year = Math.round(yearAt(frame));
  const count = churchCountAt(frame);
  const lastBirth = [...SCHEDULE].reverse().find((e) => e.birth <= frame)?.birth ?? 0;
  const bump = interpolate(frame, [lastBirth, lastBirth + 4, lastBirth + 14], [1, 1.18, 1], clamp);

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
          letterSpacing: 5,
          color: "#ffc93c",
          textTransform: "uppercase",
          opacity: interpolate(frame, [0, 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Every Christian church · 2,000 years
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
          <span style={{ fontSize: 64, fontWeight: 500, opacity: 0.6 }}>AD</span>
          <span style={{ fontSize: 176, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {year}
          </span>
        </div>
        <div style={{ textAlign: "right", paddingBottom: 10 }}>
          <div
            style={{
              fontSize: 112,
              fontWeight: 700,
              lineHeight: 1,
              color: "#ffc93c",
              scale: String(bump),
              transformOrigin: "right bottom",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {count}
          </div>
          <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: 3, opacity: 0.7 }}>
            {count === 1 ? "CHURCH" : "CHURCHES"}
          </div>
        </div>
      </div>
    </>
  );
};

export const EventCards: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <>
      {SCHEDULE.map((e) => {
        if (frame < e.birth - 6 || frame > e.next) return null;
        const first = BRANCH_BY_ID[e.branches[0]];
        const color = e.color ?? first.color;
        const kicker =
          e.kicker ?? `Branches from ${first.parent ? BRANCH_BY_ID[first.parent].name : ""}`;

        const enter = interpolate(frame, [e.birth - 6, e.birth + 10], [0, 1], { ...clamp, easing: easeOut });
        const exit = interpolate(frame, [e.next - 10, e.next - 2], [0, 1], clamp);

        return (
          <div
            key={e.index}
            style={{
              position: "absolute",
              top: 384,
              left: 80,
              right: 80,
              height: 260,
              display: "flex",
              gap: 28,
              opacity: enter * (1 - exit),
              translate: `0px ${(1 - enter) * 40 + exit * -24}px`,
            }}
          >
            <div style={{ width: 10, borderRadius: 5, background: color, boxShadow: `0 0 24px ${color}` }} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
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
                {kicker}
              </div>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 700,
                  fontSize: 84,
                  lineHeight: 1.05,
                  color,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {e.title}
              </div>
              <div
                style={{
                  fontFamily: body,
                  fontWeight: 400,
                  fontSize: 40,
                  lineHeight: 1.25,
                  color: "rgba(255,255,255,0.88)",
                  marginTop: 8,
                }}
              >
                {e.fact}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};
