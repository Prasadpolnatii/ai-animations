import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { tornClip, Tape, Typewriter, typeFrames } from "../components/Collage";
import { HandNote } from "../components/Annotations";
import { Sfx } from "../components/Sfx";
import { TACITUS } from "../data/history";
import { colors, fonts } from "../theme";
import { rel, wordAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const S = "tacitus" as const;

/** Highlighter swipe behind text, driven by progress 0..1. */
const Mark: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => (
  <span
    style={{
      backgroundImage: `linear-gradient(100deg, rgba(255,210,0,0) 0%, ${colors.highlight} 4%, ${colors.highlight} 96%, rgba(255,210,0,0) 100%)`,
      backgroundRepeat: "no-repeat",
      backgroundSize: `${p * 100}% 78%`,
      backgroundPosition: "0 70%",
      padding: "0 4px",
      margin: "0 -4px",
      fontWeight: p > 0.5 ? 600 : 400,
    }}
  >
    {children}
  </span>
);

/** Hook #3: proof from the enemy's own records — credibility beat. */
export const TacitusScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tHistorian = rel(S, wordAt("s4", "historian"));
  const tChristus = rel(S, wordAt("s4", "Christus"));
  const tPilate = rel(S, wordAt("s4", "Pontius"));

  const enter = spring({ frame: frame - 2, fps, config: { damping: 16, stiffness: 90 } });
  const hlC = interpolate(frame, [tChristus - 2, tChristus + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const hlP = interpolate(frame, [tPilate - 2, tPilate + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });

  // Document "camera": slow push, then drift toward the highlighted lines.
  const scale = interpolate(frame, [0, tChristus, tPilate + 30], [1.0, 1.12, 1.22], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const ty = interpolate(frame, [0, tChristus, tPilate + 30], [0, -40, -90], { ...clamp, easing: Easing.inOut(Easing.sin) });

  const ref = TACITUS.ref;
  return (
    <AbsoluteFill style={{ backgroundColor: colors.black }}>
      <Img src={staticFile("tex/paper.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: "brightness(0.38) sepia(0.5)" }} />
      <AbsoluteFill style={{ scale: String(scale), translate: `0 ${ty}px` }}>
        {/* Salzmann's 1854 photo of Jerusalem's walls, tucked behind the page */}
        <div
          style={{
            position: "absolute", left: 1350, top: 190, width: 560, height: 380, rotate: "7deg",
            translate: `${interpolate(enter, [0, 1], [500, 0])}px 0`, filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.55))",
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: "#f1ead8", clipPath: tornClip("salz") }}>
            <Img src={staticFile("img/jerusalem_salzmann_1854.jpg")} style={{ position: "absolute", inset: 16, width: "calc(100% - 32px)", height: "calc(100% - 32px)", objectFit: "cover", filter: "sepia(0.35)" }} />
          </div>
        </div>

        <div
          style={{
            position: "absolute", left: 960, top: 560, width: 1180, height: 820, translate: `calc(-50% + ${interpolate(enter, [0, 1], [1400, 0])}px) -50%`,
            rotate: `${interpolate(enter, [0, 1], [8, -1.6])}deg`, filter: "drop-shadow(0 26px 40px rgba(0,0,0,0.6))",
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: "#efe5cc", clipPath: tornClip("tacitus", 0.8, 34), padding: "64px 86px" }}>
            <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.5 }} />
            <div style={{ position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `3px solid ${colors.ink}`, paddingBottom: 12 }}>
                <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 40, letterSpacing: 6, color: colors.ink }}>{ref}</div>
                <div style={{ fontFamily: fonts.type, fontSize: 28, color: colors.inkSoft }}>{TACITUS.written}</div>
              </div>
              <div style={{ fontFamily: fonts.serifItalic, fontSize: 30, lineHeight: 1.45, color: "rgba(29,26,22,0.55)", marginTop: 26 }}>
                {TACITUS.latin}
              </div>
              <div style={{ fontFamily: fonts.serif, fontSize: 44, lineHeight: 1.42, color: colors.ink, marginTop: 26 }}>
                {TACITUS.english.map((seg, i) =>
                  seg.hl === "christus" ? <Mark key={i} p={hlC}>{seg.t}</Mark> : seg.hl === "pilate" ? <Mark key={i} p={hlP}>{seg.t}</Mark> : <span key={i}>{seg.t}</span>,
                )}
              </div>
            </div>
          </div>
          <Tape x="50%" y="0%" rotate={-3} seed="tac" w={220} />
        </div>
      </AbsoluteFill>

      {/* "Not a Christian source" credibility tag */}
      {frame >= tHistorian ? (
        <div style={{ position: "absolute", left: 90, bottom: 110, rotate: "-3deg" }}>
          <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 38, letterSpacing: 4, color: colors.paper, background: colors.red, padding: "6px 20px", boxShadow: "0 8px 20px rgba(0,0,0,0.5)" }}>
            ROMAN SOURCE
          </div>
          <Typewriter text="not a Christian writer" at={tHistorian + 6} style={{ fontSize: 28, color: colors.paper, marginTop: 10 }} />
        </div>
      ) : null}
      <HandNote x={1440} y={330} text="← the man Rome killed" size={46} at={tChristus + 14} rotate={-6} color={colors.red} />

      <Sfx name="paper_long" at={0} volume={0.6} />
      <Sfx name="rm_page-turn" at={4} volume={0.35} />
      <Sfx name="stamp" at={tHistorian} volume={0.6} />
      {typeFrames("not a Christian writer", tHistorian + 6, fps).map((fr, i) => <Sfx key={i} name="type" at={fr} volume={0.3} />)}
      <Sfx name="marker" at={tChristus - 2} volume={0.45} durationInFrames={14} />
      <Sfx name="marker" at={tPilate - 2} volume={0.45} durationInFrames={18} />
    </AbsoluteFill>
  );
};
