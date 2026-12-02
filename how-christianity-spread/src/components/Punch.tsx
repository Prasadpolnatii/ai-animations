import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { body, display, ui } from "../fonts";
import { PUNCHES, Punch, STATS, Stat } from "../scenes";
import { GOLD } from "../timeline";

// The hook layer: kinetic headline words that slam in on the frame each is spoken, and the cold
// open's counter. Words land in 7 frames (scale 1.55 -> 1, blur 14 px -> 0, a white flash on the
// letters); the block leaves in 8 frames, drifting up.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const land = Easing.bezier(0.2, 0.9, 0.25, 1);

const PunchBlock: React.FC<{ p: Punch; frame: number }> = ({ p, frame }) => {
  if (frame < p.from || frame > p.to) return null;
  const out = interpolate(frame, [p.to - 8, p.to], [1, 0], clamp);
  const lift = (1 - out) * -24;
  const size = p.size ?? 120;
  const dim = (p.dim ?? 0) * interpolate(frame, [p.from, p.from + 8], [0, 1], clamp) * out;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {dim > 0 ? <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% ${((p.y ?? 540) / 1080) * 100}%, rgba(4,6,12,${dim}) 0%, rgba(4,6,12,${dim * 0.55}) 60%, rgba(4,6,12,${dim * 0.3}) 100%)` }} /> : null}
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: p.y ?? 540,
          transform: `translateY(-50%) translateY(${lift}px)`,
          opacity: out,
          textAlign: "center",
        }}
      >
        {p.lines.map((line, li) => (
          <div key={li} style={{ display: "flex", justifyContent: "center", gap: size * 0.28, lineHeight: 1.02 }}>
            {line.map((w, wi) => {
              const t = interpolate(frame, [w.f, w.f + 7], [0, 1], { ...clamp, easing: land });
              if (t <= 0) return <span key={wi} style={{ visibility: "hidden", fontFamily: display, fontWeight: 800, fontSize: size, letterSpacing: size * 0.02 }}>{w.text}</span>;
              const flash = interpolate(frame, [w.f + 2, w.f + 12], [1, 0], clamp);
              const color = w.color ?? "#ffffff";
              return (
                <span
                  key={wi}
                  style={{
                    display: "inline-block",
                    fontFamily: display,
                    fontWeight: 800,
                    fontSize: size,
                    letterSpacing: size * 0.02,
                    color,
                    opacity: Math.min(1, t * 1.6),
                    transform: `scale(${1.55 - 0.55 * t})`,
                    filter: `blur(${(1 - t) * 14}px)`,
                    textShadow: `0 6px 30px rgba(0,0,0,0.75), 0 0 ${28 * flash}px rgba(255,255,255,${0.9 * flash}), 0 0 ${60 * flash}px ${color}`,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------- The counter (S1): 0 -> 2,300,000,000, then the "3 in 10" row ----------
const Person: React.FC<{ lit: number; on: number }> = ({ lit, on }) => (
  <svg width={46} height={92} viewBox="0 0 46 92" style={{ opacity: on, transform: `translateY(${(1 - on) * 18}px)` }}>
    <circle cx={23} cy={14} r={12} fill={lit ? GOLD : "rgba(255,255,255,0.22)"} />
    <path d="M4 92 V48 Q4 30 23 30 Q42 30 42 48 V92 Z" fill={lit ? GOLD : "rgba(255,255,255,0.22)"} />
  </svg>
);
const StatBlock: React.FC<{ st: Stat; frame: number }> = ({ st, frame }) => {
  if (frame < st.from || frame > st.to) return null;
  const op = interpolate(frame, [st.from, st.from + 10, st.to - 10, st.to], [0, 1, 1, 0], clamp);
  const roll = interpolate(frame, [st.rollFrom, st.rollTo], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0.0, 0.15, 1) });
  const n = Math.round(st.value * roll);
  const done = interpolate(frame, [st.rollTo, st.rollTo + 10], [0, 1], clamp);
  const pop = 1 + 0.06 * Math.sin(Math.PI * done);
  return (
    <div style={{ position: "absolute", left: 72, top: 300, width: 760, opacity: op }}>
      <div style={{ fontFamily: display, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: "rgba(255,255,255,0.85)" }}>{st.label}</div>
      <div
        style={{
          fontFamily: ui,
          fontWeight: 800,
          fontSize: 124,
          letterSpacing: -2,
          lineHeight: 1.05,
          color: GOLD,
          fontVariantNumeric: "tabular-nums",
          transform: `scale(${pop})`,
          transformOrigin: "0% 50%",
          textShadow: `0 6px 30px rgba(0,0,0,0.7), 0 0 ${40 * done}px rgba(255,201,60,0.55)`,
        }}
      >
        {n.toLocaleString("en-US")}
      </div>
      <div style={{ fontFamily: body, fontSize: 21, color: "rgba(255,255,255,0.65)", marginTop: 6 }}>{st.source}</div>
      <div style={{ display: "flex", gap: 14, marginTop: 44 }}>
        {Array.from({ length: 10 }, (_, k) => (
          <Person key={k} lit={k < st.ratio ? 1 : 0} on={interpolate(frame, [st.ratioAt + k * 2, st.ratioAt + k * 2 + 8], [0, 1], clamp)} />
        ))}
      </div>
      <div style={{ fontFamily: ui, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: "#ffffff", marginTop: 16, opacity: interpolate(frame, [st.ratioAt + 14, st.ratioAt + 26], [0, 1], clamp) }}>
        {st.ratioText}
      </div>
    </div>
  );
};

export const Punches: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {STATS.map((st, i) => (
        <StatBlock key={`st-${i}`} st={st} frame={frame} />
      ))}
      {PUNCHES.map((p, i) => (
        <PunchBlock key={i} p={p} frame={frame} />
      ))}
    </>
  );
};
