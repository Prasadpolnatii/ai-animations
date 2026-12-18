import React from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";

/**
 * Global "shot on film, printed on paper" finish: grain, dust, gate weave,
 * exposure flicker and vignette. Wrap the whole edit with it.
 */
export const FilmLook: React.FC<{ children: React.ReactNode; grain?: number; dust?: number }> = ({
  children,
  grain = 0.2,
  dust = 0.55,
}) => {
  const frame = useCurrentFrame();
  const step = Math.floor(frame / 2); // grain + weave update at 15fps, like real film
  const weaveX = (random(`wx${step}`) - 0.5) * 2.2;
  const weaveY = (random(`wy${step}`) - 0.5) * 2.2;
  const flicker = 0.035 * random(`fl${step}`);
  const showDust = random(`ds${step}`) < 0.45;
  const dustIdx = Math.floor(random(`di${step}`) * 6);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ translate: `${weaveX}px ${weaveY}px`, scale: "1.004" }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: flicker, pointerEvents: "none" }} />
      <Img
        src={staticFile(`tex/grain_${step % 8}.png`)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "overlay", opacity: grain }}
      />
      {showDust ? (
        <Img
          src={staticFile(`tex/dust_${dustIdx}.png`)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: dust, rotate: `${dustIdx * 90}deg` }}
        />
      ) : null}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 55%, rgba(20,12,4,0.55) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/** Multiply a paper texture over a layer (maps, cards). */
export const PaperOverlay: React.FC<{ opacity?: number }> = ({ opacity = 0.55 }) => (
  <Img
    src={staticFile("tex/paper_grey.jpg")}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity }}
  />
);

/** Cinematic letterbox bars, animatable (0 = none, 1 = full 2.39:1). */
export const Letterbox: React.FC<{ amount: number }> = ({ amount }) => {
  const bar = 132 * amount;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: bar, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: bar, background: "#000" }} />
    </>
  );
};
