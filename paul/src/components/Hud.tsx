import React from "react";
import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { Scar } from "../data";
import { body, display } from "../fonts";
import { GOLD, SCHEDULE, WIDE, journeyColor, kmTravelledAt, markFrame } from "../timeline";

// Layout: 9:16 stacks header, then cards over the map; 16:9 keeps the header band at the top and
// the cards in a column on the left, the globe to the right.
const L = WIDE
  ? { band: 200, title: 40, row: 80, side: 72, cardTop: 216, cardWidth: 760 }
  : { band: 300, title: 78, row: 120, side: 64, cardTop: 286, cardWidth: 936 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const SHADOW = "0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)";

// ---------- SCARS: Paul's own list (2 Corinthians 11:24-25) ----------
// Shown from the start as his totals (Acts never says when the five whippings happened); an item
// flashes when the story shows one, and the shipwrecks go from 3 to 4+ at Malta.
const SCARS: { kind: Scar; label: string; count: string }[] = [
  { kind: "whipped", label: "WHIPPED", count: "5" },
  { kind: "rods", label: "RODS", count: "3" },
  { kind: "stoned", label: "STONED", count: "1" },
  { kind: "wrecked", label: "WRECKED", count: "3" },
];
const scarEvents = SCHEDULE.filter((b) => b.scar).map((b) => ({ ...b.scar!, frame: markFrame(b.line, b.scar!.mark) }));

const ScarIcon: React.FC<{ kind: Scar; color: string }> = ({ kind, color }) => {
  const s = { fill: "none", stroke: color, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={34} height={34} viewBox="0 0 34 34">
      {kind === "whipped" ? (
        <>
          <path d="M5 29 L11 22" {...s} strokeWidth={4} />
          <path d="M11 22 C 20 14, 30 18, 27 8 C 25 3, 18 4, 17 9" {...s} />
        </>
      ) : kind === "rods" ? (
        <>
          <path d="M8 29 L22 5" {...s} />
          <path d="M14 30 L17 4" {...s} />
          <path d="M20 30 L12 5" {...s} />
          <path d="M9 21 L23 21" {...s} strokeWidth={2} />
        </>
      ) : kind === "stoned" ? (
        <>
          <path d="M6 22 L9 13 L17 9 L26 12 L29 21 L23 27 L12 28 Z" {...s} />
          <path d="M13 17 L19 15" {...s} strokeWidth={2} />
        </>
      ) : (
        <>
          <path d="M3 22 L13 22 L15 26 L6 26 Z" {...s} />
          <path d="M19 24 L31 19 L28 25 L20 27 Z" {...s} />
          <path d="M11 22 L16 5 L23 14 Z" {...s} />
          <path d="M2 30 Q 9 27 16 30 T 32 30" {...s} strokeWidth={2} />
        </>
      )}
    </svg>
  );
};

const ScarsRow: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ display: "flex", gap: 22, alignItems: "flex-end" }}>
    {SCARS.map((sc, i) => {
      // the row types in, item by item, as the header arrives
      const enter = interpolate(frame, [14 + i * 6, 26 + i * 6], [0, 1], { ...clamp, easing: easeOut });
      const ev = scarEvents.filter((e) => e.kind === sc.kind && frame >= e.frame - 2);
      const hit = ev.length ? ev[ev.length - 1] : null;
      const flash = hit ? interpolate(frame - hit.frame, [-2, 3, 40], [0, 1, 0], clamp) : 0;
      const count = hit?.to ?? sc.count;
      const color = flash > 0.05 ? "#ff6b5a" : "#ffffff";
      return (
        <div
          key={sc.kind}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: enter,
            translate: `0px ${(1 - enter) * 10}px`,
            scale: String(1 + 0.22 * flash),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, filter: `drop-shadow(0 2px 6px rgba(0,0,0,0.9))` }}>
            <ScarIcon kind={sc.kind} color={flash > 0.05 ? "#ff6b5a" : GOLD} />
            <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, color, fontVariantNumeric: "tabular-nums", textShadow: SHADOW }}>{count}</span>
          </div>
          <span style={{ fontSize: 17, fontWeight: 500, letterSpacing: 2, marginTop: 4, color: "rgba(255,255,255,0.72)", textShadow: SHADOW }}>{sc.label}</span>
        </div>
      );
    })}
  </div>
);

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
        Paul · one man. Over 14,000 km.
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
        <ScarsRow frame={frame} />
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
