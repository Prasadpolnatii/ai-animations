import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from "remotion";
import { colors, fonts } from "../../theme";
import { Cue, useShot, useT } from "../shot";
import { prog } from "../time";

/**
 * Chapter title: huge outlined numeral with a light sweep, the title unmasked
 * letter by letter, a red rule drawing across and a typed kicker. Slow push-in.
 */
export const ChapterCard: React.FC<{ number: number; title: string; kicker: string; dur: number }> = ({ number, title, kicker, dur }) => {
  const t = useT();
  const { start } = useShot();
  const lt = t - start;
  const push = interpolate(lt, [0, dur], [1, 1.07]);
  const numIn = prog(lt, 0.1, 0.9, Easing.out(Easing.cubic));
  const sweep = interpolate(lt, [0.4, 2.4], [-40, 140], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rule = prog(lt, 0.9, 0.9);
  const typed = Math.floor(Math.max(0, lt - 1.5) * 24);
  const out = 1 - prog(lt, dur - 0.5, 0.5);
  const n = String(number).padStart(2, "0");
  return (
    <AbsoluteFill style={{ background: "#0d0b09", overflow: "hidden" }}>
      <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.08, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ scale: String(push), opacity: out, alignItems: "center", justifyContent: "center", perspective: 1400 }}>
        <div
          style={{
            fontFamily: fonts.label, fontWeight: 700, fontSize: 470, lineHeight: 1, letterSpacing: 10,
            color: "transparent", WebkitTextStroke: `3px rgba(201,154,46,${0.35 + numIn * 0.4})`,
            backgroundImage: `linear-gradient(100deg, rgba(0,0,0,0) ${sweep - 18}%, rgba(255,226,160,0.95) ${sweep}%, rgba(0,0,0,0) ${sweep + 18}%)`,
            WebkitBackgroundClip: "text", backgroundClip: "text",
            transform: `rotateX(${(1 - numIn) * 50}deg) translateY(${(1 - numIn) * 60}px)`, opacity: numIn,
            position: "absolute", top: 120,
          }}
        >
          {n}
        </div>
        <div style={{ position: "absolute", top: 560, display: "flex", gap: 2 }}>
          {title.split("").map((ch, i) => {
            const p = prog(lt, 0.55 + i * 0.035, 0.5, Easing.out(Easing.cubic));
            return (
              <span
                key={i}
                style={{
                  fontFamily: fonts.display, fontWeight: 800, fontSize: 132, color: colors.paper, opacity: p,
                  display: "inline-block", translate: `0 ${(1 - p) * 40}px`, filter: p < 0.99 ? `blur(${(1 - p) * 10}px)` : undefined,
                  whiteSpace: "pre", textShadow: "0 8px 40px rgba(0,0,0,0.7)",
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 760, width: 760 * rule, height: 5, background: colors.red, boxShadow: "0 0 18px rgba(200,48,42,0.6)" }} />
        <div style={{ position: "absolute", top: 800, fontFamily: fonts.type, fontSize: 36, letterSpacing: 6, color: "rgba(239,230,210,0.82)" }}>
          {kicker.slice(0, typed)}
          <span style={{ opacity: Math.floor(lt * 3) % 2 ? 1 : 0 }}>▌</span>
        </div>
        <div style={{ position: "absolute", top: 70, fontFamily: fonts.label, fontSize: 30, letterSpacing: 14, color: "rgba(239,230,210,0.5)", opacity: prog(lt, 0.3, 0.6) }}>
          CHAPTER
        </div>
      </AbsoluteFill>
      <Cue at={start + 0.05} sfx="braam" vol={0.7} />
      <Cue at={start + 0.5} sfx="whoosh_long" vol={0.35} />
      <Cue at={start + 1.5} sfx="type" vol={0.35} />
      <Cue at={start + 2.0} sfx="type" vol={0.3} />
    </AbsoluteFill>
  );
};
