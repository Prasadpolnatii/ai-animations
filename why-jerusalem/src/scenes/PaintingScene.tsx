import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { HandCircle, HandNote } from "../components/Annotations";
import { TornPhoto, Typewriter, typeFrames } from "../components/Collage";
import { Letterbox } from "../components/FilmLook";
import { Sfx } from "../components/Sfx";
import { colors, fonts } from "../theme";
import { lineStart, rel, wordAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const S = "painting" as const;

// Painting box on screen (before the scene camera is applied).
const BOX = { x: 960, y: 542, w: 500, h: 785 }; // painting aspect (1331x2090), inside the letterbox
const at = (fx: number, fy: number): [number, number] => [BOX.x - BOX.w / 2 + fx * BOX.w, BOX.y - BOX.h / 2 + fy * BOX.h];
const CITY = at(0.7, 0.835);
const FACE = at(0.52, 0.24);

/** Hook #1: start on the event itself — a dateline, then the crucifixion. */
export const PaintingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tDate = 6;
  const dateline = "JERUSALEM  ·  c. AD 33";
  const tPaint = rel(S, lineStart("s1")) - 6;
  const tWalls = rel(S, wordAt("s1", "walls"));
  const tJeru = rel(S, wordAt("s1", "Jerusalem"));
  const tRome = rel(S, wordAt("s1", "Rome executed"));
  const tGal = rel(S, wordAt("s1", "Galilee"));

  // Scene camera: (scale, focus point) keyframes, eased.
  const keys = [
    { t: tPaint, s: 1.0, p: [960, 560] },
    { t: tWalls - 8, s: 1.1, p: [960, 560] },
    { t: tWalls + 22, s: 2.5, p: CITY },
    { t: tRome, s: 2.5, p: CITY },
    { t: tRome + 34, s: 2.0, p: FACE },
    { t: tGal + 40, s: 2.15, p: FACE },
  ];
  const ts = keys.map((k) => k.t);
  const ease = Easing.bezier(0.6, 0, 0.25, 1);
  const s = interpolate(frame, ts, keys.map((k) => k.s), { ...clamp, easing: ease });
  const px = interpolate(frame, ts, keys.map((k) => k.p[0]), { ...clamp, easing: ease });
  const py = interpolate(frame, ts, keys.map((k) => k.p[1]), { ...clamp, easing: ease });
  const tx = 960 - px * s;
  const ty = 560 - py * s;

  const dateOut = interpolate(frame, [tPaint - 4, tPaint + 10], [1, 0], clamp);
  const lightFlicker = 0.85 + 0.15 * Math.sin(frame * 0.7) * Math.sin(frame * 0.23);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.black }}>
      {/* desk */}
      <AbsoluteFill style={{ opacity: interpolate(frame, [tPaint - 10, tPaint + 20], [0, 1], clamp) }}>
        <Img src={staticFile("tex/paper.jpg")} style={{ width: "100%", height: "100%", filter: "brightness(0.32) sepia(0.4)" }} />
      </AbsoluteFill>

      <AbsoluteFill style={{ transformOrigin: "0 0", translate: `${tx}px ${ty}px`, scale: String(s) }}>
        <TornPhoto
          src="img/crucifixion_murillo.jpg"
          width={BOX.w}
          height={BOX.h}
          x={BOX.x}
          y={BOX.y}
          rotate={-1.2}
          at={tPaint}
          seed="murillo"
          imgStyle={{ filter: `contrast(1.08) brightness(${lightFlicker})` }}
        />
        <HandCircle x={CITY[0]} y={CITY[1]} rx={95} ry={32} width={3.6}
          progress={interpolate(frame, [tJeru - 4, tJeru + 16], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) })} />
        <HandNote x={CITY[0] - 45} y={CITY[1] + 26} text="Jerusalem" size={36} at={tJeru + 10} rotate={-6} />
      </AbsoluteFill>

      {/* Lower-third: who */}
      {frame >= tGal - 6 ? (
        <div style={{ position: "absolute", left: 140, bottom: 190, opacity: interpolate(frame, [tGal - 6, tGal + 4], [0, 1], clamp) }}>
          <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 52, letterSpacing: 6, color: colors.ink, background: colors.paper, padding: "6px 22px", rotate: "-1.5deg", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
            JESUS OF NAZARETH
          </div>
          <Typewriter text="a Galilean, executed by Rome" at={tGal + 6} style={{ fontSize: 30, color: colors.paper, marginTop: 12, marginLeft: 6 }} />
        </div>
      ) : null}

      {/* Dateline */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: dateOut }}>
        <Typewriter text={dateline} at={tDate} cps={16} style={{ fontSize: 64, color: colors.paper, letterSpacing: 6 }} />
      </AbsoluteFill>

      <Letterbox amount={1} />

      {/* sound */}
      <Sfx name="projector" at={0} volume={0.35} />
      {typeFrames(dateline, tDate, fps, 16).map((fr, i) => <Sfx key={`t${i}`} name="type" at={fr} volume={0.5} />)}
      <Sfx name="boom" at={tPaint} volume={0.6} />
      <Sfx name="paper" at={tPaint + 2} volume={0.5} />
      <Sfx name="whoosh_long" at={tWalls - 6} volume={0.35} />
      <Sfx name="marker" at={tJeru - 4} volume={0.45} durationInFrames={22} />
      <Sfx name="whoosh_short" at={tRome + 2} volume={0.3} />
      <Sfx name="paper" at={tGal - 6} volume={0.45} />
      {typeFrames("a Galilean, executed by Rome", tGal + 6, fps).map((fr, i) => <Sfx key={`g${i}`} name="type" at={fr} volume={0.3} />)}
    </AbsoluteFill>
  );
};
