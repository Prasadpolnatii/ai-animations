import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";
import { DEEP_END, SWALLOW_FRAME, kmFromNineveh } from "../story";
import { GOLD, SCHEDULE } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

// Header: the story's title and a live counter of how far Jonah is from Nineveh, from his real
// position every frame. It climbs as he runs west and counts down as he finally goes east.
export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const km = kmFromNineveh(frame);
  const trend = kmFromNineveh(frame + 6) - kmFromNineveh(frame - 6);
  // inside the fish (while it circles for three days) the distance wobbles: say where he is instead
  // One tag at a time, never two on top of each other: the direction tags are fully out before
  // "IN THE DEEP" comes in, and it is fully out before they come back.
  const block = interpolate(frame, [SWALLOW_FRAME - 12, SWALLOW_FRAME - 4, DEEP_END, DEEP_END + 8], [0, 1, 1, 0], clamp);
  const deep = interpolate(frame, [SWALLOW_FRAME - 4, SWALLOW_FRAME + 4, DEEP_END - 8, DEEP_END], [0, 1, 1, 0], clamp);
  const west = interpolate(trend, [2, 12], [0, 1], clamp) * (1 - block);
  const east = interpolate(trend, [-12, -2], [1, 0], clamp) * (1 - block);
  return (
    <>
      <Interactive.Div
        name="Series title"
        style={{
          position: "absolute",
          top: 88,
          left: 70,
          right: 70,
          fontFamily: display,
          fontWeight: 500,
          fontSize: 33,
          textShadow: "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)",
          letterSpacing: 4,
          color: GOLD,
          textTransform: "uppercase",
        }}
      >
        Jonah: sent east, ran west
      </Interactive.Div>
      <div
        style={{
          position: "absolute",
          top: 132,
          left: 70,
          right: 70,
          textShadow: "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          fontFamily: display,
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <span style={{ fontSize: 124, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {Math.round(km).toLocaleString("en-US")}
          </span>
          <span style={{ fontSize: 33, fontWeight: 500, opacity: 0.75, letterSpacing: 2, lineHeight: 1.05 }}>
            KM FROM
            <br />
            NINEVEH
          </span>
        </div>
        <div style={{ position: "relative", width: 380, height: 60, paddingBottom: 14, whiteSpace: "nowrap" }}>
          <div style={{ position: "absolute", right: 0, bottom: 10, fontSize: 33, fontWeight: 600, letterSpacing: 3, color: "#ff8a6e", opacity: west }}>
            {"\u2190 RUNNING WEST"}
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 10, fontSize: 33, fontWeight: 600, letterSpacing: 3, color: GOLD, opacity: east }}>
            {"GOING EAST \u2192"}
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 10, fontSize: 33, fontWeight: 600, letterSpacing: 3, color: "#8fd3ff", opacity: deep }}>
            IN THE DEEP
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
              top: 300,
              left: 80,
              right: 80,
              display: "flex",
              gap: 28,
              opacity: enter * (1 - exit),
              textShadow: "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)",
              translate: `0px ${(1 - enter) * 40 + exit * -24}px`,
            }}
          >
            <div style={{ width: 10, borderRadius: 5, background: GOLD, boxShadow: `0 0 24px ${GOLD}` }} />
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 500,
                  fontSize: 26,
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
                  fontSize: b.title.length > 18 ? 60 : 72,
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
                  fontSize: 35,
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
