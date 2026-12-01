import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { body, display } from "../fonts";
import { GOLD, SCHEDULE, WIDE, journeyColor, kmTravelledAt } from "../timeline";

// Layout: 9:16 stacks header, then cards over the map; 16:9 keeps the header band at the top and
// the cards in a column on the left, the globe to the right.
const L = WIDE
  ? { band: 200, title: 40, row: 80, side: 72, cardTop: 216, cardWidth: 760 }
  : { band: 300, title: 78, row: 120, side: 64, cardTop: 286, cardWidth: 936 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const SHADOW = "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)";

// ---------- AGE: how old the child is at each beat (not yet born, newborn, 40 days, under 2) ----------
const AgeTag: React.FC<{ frame: number }> = ({ frame }) => {
  const b = [...SCHEDULE].reverse().find((s) => frame >= s.birth - 6) ?? SCHEDULE[0];
  const prev = SCHEDULE[Math.max(0, b.index - 1)];
  const changed = b.age !== prev.age;
  const pulse = changed ? interpolate(frame - b.birth, [-6, 2, 30], [0, 1, 0], clamp) : 0;
  const enter = interpolate(frame, [14, 28], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", opacity: enter, textShadow: SHADOW }}>
      <span style={{ fontSize: 22, fontWeight: 500, letterSpacing: 3, color: "rgba(255,255,255,0.7)" }}>AGE</span>
      <span
        style={{
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1,
          color: pulse > 0.05 ? "#ffe08a" : "#ffffff",
          textTransform: "uppercase",
          scale: String(1 + 0.12 * pulse),
          transformOrigin: "right center",
        }}
      >
        {b.age}
      </span>
    </div>
  );
};

// Header: the series title, a live KM TRAVELLED counter (Paul's real position every frame) and the
// SCARS row, in one compact band over a light veil, so the map stays in view.
export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const km = kmTravelledAt(frame);
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: L.band,
          background: "linear-gradient(180deg, rgba(8,10,20,0.55) 0%, rgba(8,10,20,0.32) 60%, rgba(8,10,20,0) 100%)",
        }}
      />
      <Interactive.Div
        name="Series title"
        style={{
          position: "absolute",
          top: L.title,
          left: L.side,
          right: L.side,
          fontFamily: display,
          fontWeight: 500,
          fontSize: 30,
          textShadow: SHADOW,
          letterSpacing: 4,
          color: GOLD,
          textTransform: "uppercase",
        }}
      >
        Before He was two · about 1,000 km
      </Interactive.Div>
      <div
        style={{
          position: "absolute",
          top: L.row,
          left: L.side,
          right: L.side,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          fontFamily: display,
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, textShadow: SHADOW }}>
          <span style={{ fontSize: 88, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
            {Math.round(km).toLocaleString("en-US")}
          </span>
          <span style={{ fontSize: 26, fontWeight: 500, opacity: 0.78, letterSpacing: 2, lineHeight: 1.05 }}>
            KM
            <br />
            TRAVELLED
          </span>
        </div>
        <AgeTag frame={frame} />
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
        const accent = b.journeyColor === undefined ? GOLD : journeyColor(b.journeyColor);
        return (
          <div
            key={b.index}
            style={{
              position: "absolute",
              top: L.cardTop,
              left: 72,
              width: L.cardWidth,
              display: "flex",
              gap: 26,
              opacity: enter * (1 - exit),
              textShadow: SHADOW,
              translate: `0px ${(1 - enter) * 40 + exit * -24}px`,
            }}
          >
            <div style={{ width: 10, borderRadius: 5, background: accent, boxShadow: `0 0 24px ${accent}` }} />
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 500,
                  fontSize: 26,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: "rgba(255,255,255,0.66)",
                }}
              >
                {b.kicker}
              </div>
              <div
                style={{
                  fontFamily: display,
                  fontWeight: 700,
                  fontSize: b.title.length > 18 ? 62 : 72,
                  lineHeight: 1.05,
                  color: GOLD,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {b.title}
              </div>
              <div style={{ fontFamily: body, fontSize: 35, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: 8 }}>{b.fact}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};
