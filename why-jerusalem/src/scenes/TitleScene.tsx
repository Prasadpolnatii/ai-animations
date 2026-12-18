import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { tornClip, Typewriter, typeFrames } from "../components/Collage";
import { Sfx } from "../components/Sfx";
import { colors, fonts } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Title slam after a beat of silence: the payoff of the cold open. */
export const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const slam = spring({ frame, fps, config: { damping: 12, stiffness: 220, mass: 0.7 } });
  const sub = "THE ROAD TO THE CROSS";
  const subAt = 34;
  const shake = frame < 14 ? (random(`sh${frame}`) - 0.5) * (14 - frame) * 1.6 : 0;
  const pan = interpolate(frame, [0, durationInFrames], [0, -160]);
  const leak = interpolate(frame, [0, 6, 40], [0, 0.85, 0], clamp);
  const out = interpolate(frame, [durationInFrames - 24, durationInFrames], [0, 1], clamp);
  const zoom = interpolate(frame, [0, durationInFrames], [1.0, 1.06], { easing: Easing.out(Easing.quad) });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.black, translate: `${shake}px ${shake * 0.6}px` }}>
      <Img src={staticFile("tex/paper.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: "brightness(0.3) sepia(0.6)" }} />
      {/* Hollar's 1660 prospect of Jerusalem, torn strip drifting behind */}
      <div
        style={{
          position: "absolute", left: 960 + pan, top: 540, width: 2300, height: 860, translate: "-50% -50%", rotate: "-2deg",
          opacity: interpolate(frame, [0, 10], [0, 0.42], clamp), clipPath: tornClip("hollar", 1.6, 40), scale: String(zoom),
        }}
      >
        <Img src={staticFile("img/jerusalem_hollar_1660.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "sepia(0.8) contrast(1.1) brightness(0.9)" }} />
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.0) 30%, rgba(0,0,0,0.7) 100%)" }} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", scale: String(zoom) }}>
        <div style={{ textAlign: "center", scale: String(interpolate(slam, [0, 1], [2.2, 1])), opacity: Math.min(1, slam * 2.5) }}>
          <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 90, letterSpacing: 40, color: colors.red, marginBottom: -24, paddingLeft: 40 }}>WHY</div>
          <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 230, lineHeight: 1, color: colors.paper, letterSpacing: 6, textShadow: "0 10px 40px rgba(0,0,0,0.7)" }}>
            JERUSALEM?
          </div>
        </div>
        <div style={{ height: 6, width: interpolate(frame, [20, 40], [0, 760], { ...clamp, easing: Easing.out(Easing.cubic) }), background: colors.red, marginTop: 26 }} />
        <Typewriter text={sub} at={subAt} cps={18} caret={false} style={{ fontSize: 46, letterSpacing: 12, color: colors.paper, marginTop: 26 }} />
        <div style={{ fontFamily: fonts.label, fontSize: 28, letterSpacing: 10, color: "rgba(239,230,210,0.6)", marginTop: 34, opacity: interpolate(frame, [80, 100], [0, 1], clamp) }}>
          EPISODE 1 · A HISTORY IN MAPS
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ background: "radial-gradient(circle at 75% 20%, rgba(255,170,60,0.9), rgba(255,90,20,0.3) 35%, rgba(0,0,0,0) 65%)", mixBlendMode: "screen", opacity: leak }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: out }} />

      <Sfx name="braam" at={0} volume={1} />
      <Sfx name="boom" at={0} volume={0.7} />
      <Sfx name="marker" at={20} volume={0.3} durationInFrames={20} />
      {typeFrames(sub, subAt, fps, 18).map((fr, i) => <Sfx key={i} name="type" at={fr} volume={0.45} />)}
    </AbsoluteFill>
  );
};
