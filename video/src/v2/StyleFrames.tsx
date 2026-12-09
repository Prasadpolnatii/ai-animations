/**
 * v2 "Stone & Scroll" style frames, 6 × 5 s, for approval before the proof.
 * Real artifacts are real photos or public-domain drawings of them; nothing here is generated imagery.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { assets } from "../data";

import { BlurLine, KineticCenter, ShatterWord } from "./Kinetic";
import { MapPortolan } from "./MapPortolan";
import { Drift, Dust, FilmGrainLite as FilmGrain, LightShafts, PaperGround, TealGround, TornReveal, Vignette2, WindowShadow, tornOffsets } from "./fx";
import { F2, T, label } from "./theme2";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SF = 150;

export const Credit: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => (
  <div style={{ position: "absolute", right: 48, bottom: 34, fontFamily: F2.impact, fontWeight: 500, fontSize: 15, letterSpacing: "0.05em", color: dark ? "rgba(22,19,15,0.6)" : "rgba(244,238,226,0.72)", textShadow: dark ? undefined : "0 1px 3px rgba(0,0,0,0.9)" }}>
    {text}
  </div>
);

export const Tag: React.FC<{ kind: string; text: string; dark?: boolean }> = ({ kind, text, dark }) => (
  <div style={{ position: "absolute", left: 48, bottom: 30, display: "flex", gap: 10, alignItems: "center", fontFamily: F2.impact, fontSize: 14, letterSpacing: "0.12em", textTransform: "uppercase" }}>
    <span style={{ border: `1.5px solid ${dark ? T.ink : T.cream}`, color: dark ? T.ink : T.cream, padding: "3px 8px", fontWeight: 800 }}>{kind}</span>
    <span style={{ color: dark ? T.inkSoft : T.creamDim, fontWeight: 600 }}>{text}</span>
  </div>
);

export const fadeUp = (f: number, inF: number, d = 14) => {
  const p = interpolate(f, [inF, inF + d], [0, 1], { ...clamp });
  return { opacity: p, transform: `translateY(${(1 - p) * 18}px)`, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined } as React.CSSProperties;
};

/* ───────────── 1 · Empire world: the enemy's record as a cream linocut on deep teal ───────────── */
export const SteleShape: React.FC<{ w: number; h: number; seed: string; children: React.ReactNode }> = ({ w, h, seed, children }) => {
  // rounded-top stele silhouette with a slightly torn, hand-cut edge
  const off = tornOffsets(seed, 80, 7);
  const pts: string[] = [];
  const r = w / 2;
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI + (i / 40) * Math.PI;
    const rr = r + off[i];
    pts.push(`${(r + rr * Math.cos(a)).toFixed(1)}px ${(r + rr * Math.sin(a)).toFixed(1)}px`);
  }
  for (let i = 0; i <= 20; i++) pts.push(`${(w + off[41 + i % 39] * 0.8).toFixed(1)}px ${(r + (i / 20) * (h - r)).toFixed(1)}px`);
  for (let i = 0; i <= 20; i++) pts.push(`${(off[(i * 3) % 80] * 0.8).toFixed(1)}px ${(h - (i / 20) * (h - r)).toFixed(1)}px`);
  return <div style={{ position: "absolute", inset: 0, width: w, height: h, clipPath: `polygon(${pts.join(",")})` }}>{children}</div>;
};

export const EmpireFrame: React.FC = () => {
  const f = useCurrentFrame();
  const reveal = interpolate(f, [4, 40], [0, 1], { ...clamp });
  const W = 640;
  const H = 960;
  return (
    <AbsoluteFill>
      <TealGround glow={[70, 35]} />
      <Drift z0={1.12} z1={1.18} dx={-60} depth={1}>
        <Img src={staticFile("img/v2/lachish_lino.png")} style={{ position: "absolute", left: -200, top: 120, width: 2400, opacity: 0.09, WebkitMaskImage: "radial-gradient(ellipse 50% 45% at 50% 60%, #000 40%, transparent 100%)", maskImage: "radial-gradient(ellipse 50% 45% at 50% 60%, #000 40%, transparent 100%)" }} />
      </Drift>
      <LightShafts angle={22} strength={0.5} count={4} seed="emp" />
      <Drift z0={1.0} z1={1.07} dx={-36} dy={-10} roll={-0.6}>
        <div style={{ position: "absolute", left: 1050, top: 70, width: W, height: H, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
          <TornReveal p={reveal} dir="up" w={W} h={H} seed="stele-up" amp={30}>
            <SteleShape w={W} h={H} seed="stele">
              {/* Lidzbarski's 1898 drawing of the inscription, cut to the stone's outline */}
              <Img src={staticFile("img/v2/mesha_drawing_lino.png")} style={{ position: "absolute", left: -0.155 * 1600 * (W / 1260), top: -0.03 * H, width: 1600 * (W / 1260) }} />
            </SteleShape>
          </TornReveal>
        </div>
      </Drift>
      <Dust n={80} seed="emp" />
      <AbsoluteFill style={{ padding: "0 0 0 150px", justifyContent: "center" }}>
        <div style={{ ...label(T.amber), ...fadeUp(f, 22) }}>Enemy record · Moab</div>
        <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 104, lineHeight: 0.98, color: T.cream, marginTop: 18, ...fadeUp(f, 30) }}>
          The Mesha
          <br />
          Stele
        </div>
        <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 30, color: T.creamDim, marginTop: 22, ...fadeUp(f, 44) }}>Carved c. 840 BC by Israel's enemy</div>
      </AbsoluteFill>
      <Vignette2 strength={0.5} />
      <Tag kind="Illustration" text="after M. Lidzbarski's 1898 drawing of the stele · public domain" />
    </AbsoluteFill>
  );
};

/* ───────────── 2 · Scroll world: the Bible's side, a bright editorial page ───────────── */
export const CutPhoto: React.FC<{ src: string; w: number; h: number; seed: string; style?: React.CSSProperties; objectPosition?: string }> = ({ src, w, h, seed, style, objectPosition }) => {
  // an irregular hand-cut polygon, like a fresco lifted off the wall
  const o = tornOffsets(seed, 12, 44);
  const poly = [
    [0 + o[0], 0 + o[1]],
    [w * 0.55 + o[2], 0 - Math.abs(o[3]) * 0.5],
    [w + o[4], 0 + o[5]],
    [w - Math.abs(o[6]), h * 0.5 + o[7]],
    [w + o[8], h + o[9] * 0.5],
    [w * 0.4 + o[10], h + Math.abs(o[11]) * 0.4],
    [0 + o[12] * 0.6, h + o[1] * 0.5],
    [0 + Math.abs(o[3]) * 0.6, h * 0.45 + o[5]],
  ];
  return (
    <div style={{ position: "absolute", width: w, height: h, filter: "drop-shadow(0 22px 30px rgba(40,30,18,0.35)) drop-shadow(0 4px 6px rgba(40,30,18,0.3))", ...style }}>
      <div style={{ width: w, height: h, clipPath: `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})` }}>
        <Img src={staticFile(src)} style={{ width: w, height: h, objectFit: "cover", objectPosition }} />
      </div>
    </div>
  );
};

export const Quote: React.FC<{ words: Array<[string, boolean]>; inF: number; perWord?: number; style: React.CSSProperties; red?: string }> = ({ words, inF, perWord = 3, style, red = T.red }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {words.map(([w, hi], i) => {
        const p = interpolate(f, [inF + i * perWord, inF + i * perWord + 10], [0, 1], clamp);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: w === "“" || /^[.,;:!?”’…]+$/.test(words[i + 1]?.[0] ?? "") ? "0.04em" : "0.26em", opacity: p, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined, color: hi ? red : undefined }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const splitHi = (text: string, hi: string): Array<[string, boolean]> => {
  const i = text.indexOf(hi);
  const pre = text.slice(0, i).trim().split(" ").filter(Boolean).map((w) => [w, false] as [string, boolean]);
  const mid = hi.split(" ").map((w) => [w, true] as [string, boolean]);
  const post = text.slice(i + hi.length).trim().split(" ").filter(Boolean).map((w) => [w, false] as [string, boolean]);
  return [...pre, ...mid, ...post];
};

export const ScrollFrame: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 18, stiffness: 90 } });
  const a = assets["mesha_full"];
  return (
    <AbsoluteFill>
      <PaperGround />
      <Drift z0={1.0} z1={1.05} dx={-24}>
        <CutPhoto src={a.src} w={520} h={800} seed="mesha-cut" objectPosition="50% 45%" style={{ left: 170 + (1 - s) * -260, top: 110, transform: `rotate(${-2.2 + (1 - s) * -4}deg)`, opacity: s }} />
        <div style={{ position: "absolute", left: 190, top: 945, fontFamily: F2.body, color: T.ink, ...fadeUp(f, 24) }}>
          <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 30 }}>The Mesha Stele</div>
          <div style={{ fontSize: 19, color: T.inkSoft, marginTop: 2 }}>Moab, c. 840 BC · Louvre, Paris</div>
        </div>
        <div style={{ position: "absolute", left: 830, top: 150, width: 920 }}>
          <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 150, lineHeight: 1, color: T.ink, ...fadeUp(f, 8) }}>”</div>
          <div style={{ ...label(T.red), marginTop: -10, ...fadeUp(f, 14) }}>The Bible · 2 Kings 3:4 · KJV</div>
          <Quote
            inF={24}
            words={splitHi("And Mesha king of Moab was a sheepmaster, and rendered unto the king of Israel an hundred thousand lambs, and an hundred thousand rams, with the wool.", "Mesha king of Moab")}
            style={{ fontFamily: F2.body, fontSize: 48, lineHeight: 1.32, color: T.ink, marginTop: 26 }}
          />
          <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 150, lineHeight: 1, color: T.ink, textAlign: "right", marginTop: 6, ...fadeUp(f, 100) }}>”</div>
        </div>
      </Drift>
      <Credit text={a.credit} dark />
    </AbsoluteFill>
  );
};

/* ───────────── 3 · The Match: the same name in the enemy's stone and in the Bible ───────────── */
export type MatchProps = {
  /** frames (relative to the shot) for: left text in, right text in, both names turn red, red thread, stamp */
  leftInF?: number;
  rightInF?: number;
  hitF?: number;
  threadF?: number;
  stampF?: number;
  bibleRef?: string;
  bibleText?: string;
  enemyRef?: string;
  enemyWord?: string;
  enemyScript?: string;
  enemyScriptFont?: string;
  enemyNote?: string;
  enemyQuote?: Array<[string, boolean]>;
  bibleWord?: string;
  stampText?: string;
};
export const MatchFrame: React.FC<MatchProps> = (props) => {
  let {
  leftInF = 10,
  rightInF = 14,
  hitF = 58,
  threadF = 70,
  stampF = 92,
  bibleRef = "The Bible · 1 Kings 16:23 · KJV",
  bibleText = "“In the thirty and first year of Asa king of Judah began Omri to reign over Israel, twelve years…”",
  enemyRef = "The enemy · Mesha Stele, lines 4–5",
  enemyWord = "OMRI",
  enemyScript = "𐤏𐤌𐤓𐤉",
  enemyScriptFont = F2.phoenician,
  enemyNote = "ʿMRY · typeset in the stele's own alphabet",
  enemyQuote,
  bibleWord = "Omri",
  stampText = "SAME KING",
} = props;
  void 0;
  const f = useCurrentFrame();
  const { fps, durationInFrames: D } = useVideoConfig();
  // timing guard: stamp starts no later than D-36 (it lands in ~10 frames, then holds >= 0.8 s);
  // the red thread finishes before the stamp, the names turn red before the thread, the Bible text is in before both
  stampF = Math.max(14, Math.min(stampF, D - 36));
  threadF = Math.max(8, Math.min(threadF, stampF - 24));
  hitF = Math.max(4, Math.min(hitF, threadF - 8));
  rightInF = Math.max(2, Math.min(rightInF, threadF - 12));
  const inL = spring({ frame: f, fps, config: { damping: 20, stiffness: 120 } });
  const inR = spring({ frame: f - 6, fps, config: { damping: 20, stiffness: 120 } });
  const hit = interpolate(f, [hitF, hitF + 8], [0, 1], clamp);
  const pulse = hit * (1 + 0.06 * Math.max(0, Math.sin((f - hitF) / 5)) * interpolate(f, [hitF, hitF + 32], [1, 0], clamp) + 0.018 * Math.sin((f - hitF) / 11) * interpolate(f, [hitF + 20, hitF + 40], [0, 1], clamp));
  const line = interpolate(f, [threadF, threadF + 22], [0, 1], { ...clamp });
  const stamp = spring({ frame: f - stampF, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  const red = (base: string) => (hit > 0 ? `color-mix(in srgb, ${T.red} ${hit * 100}%, ${base})` : base);
  return (
    <AbsoluteFill>
      {/* right: the Scroll world */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - inR) * 300}px)`, clipPath: "inset(0 0 0 0)" }}>
        <div style={{ position: "absolute", inset: 0, clipPath: "polygon(44% 0, 100% 0, 100% 100%, 44% 100%)" }}>
          <PaperGround />
          <div style={{ position: "absolute", left: 1090, top: 220, width: 720 }}>
            <div style={{ ...label(T.red), ...fadeUp(f, rightInF) }}>{bibleRef}</div>
            <div style={{ height: 98 }} />
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: Math.min(150, 1300 / bibleWord.length), lineHeight: 1, whiteSpace: "nowrap", color: red(T.ink), transform: `scale(${pulse > 0 ? pulse : 1})`, transformOrigin: "0% 50%", ...fadeUp(f, rightInF + 10) }}>{bibleWord}</div>
            <Quote inF={rightInF + 20} perWord={2} words={splitHi(bibleText, bibleWord)} red={hit > 0.5 ? T.red : T.ink} style={{ fontFamily: F2.body, fontSize: 36, lineHeight: 1.35, color: T.ink, marginTop: 22 }} />
          </div>
        </div>
      </div>
      {/* left: the Empire world */}
      <div style={{ position: "absolute", inset: 0, transform: `translate3d(${(1 - inL) * -300}px, 0, 0)` }}>
        <TornReveal p={0.518} dir="right" seed="match-split" amp={34}>
          <AbsoluteFill style={{ background: "rgba(0,0,0,0.3)" }} />
        </TornReveal>
        <TornReveal p={0.51} dir="right" seed="match-split" amp={34}>
          <TealGround glow={[25, 40]} />
          <LightShafts angle={20} strength={0.35} count={2} seed="m" />
          <Dust n={40} seed="m" />
          <div style={{ position: "absolute", left: 120, top: 220, width: 700 }}>
            <div style={{ ...label(T.amber), ...fadeUp(f, leftInF) }}>{enemyRef}</div>
            <div style={{ fontFamily: enemyScriptFont, fontSize: enemyScriptFont === F2.phoenician ? 64 : 40, fontWeight: 600, color: T.creamDim, marginTop: 34, direction: enemyScriptFont === F2.phoenician ? "rtl" : "ltr", textAlign: "left", ...fadeUp(f, leftInF + 6) }}>{enemyScript}</div>
            <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: Math.min(150, 1000 / enemyWord.length), lineHeight: 1, whiteSpace: "nowrap", color: red(T.cream), marginTop: 6, transform: `scale(${pulse > 0 ? pulse : 1})`, transformOrigin: "0% 50%", textShadow: hit ? `0 0 ${40 * hit}px ${T.redGlow}` : undefined, ...fadeUp(f, leftInF + 10) }}>
              {enemyWord}
            </div>
            <Quote inF={leftInF + 20} perWord={2} words={enemyQuote ?? [["“", false], ["Omri", true], ...splitHi("was king of Israel, and he oppressed Moab many days.”", "Moab").map(([w]) => [w, false] as [string, boolean])]} red={hit > 0.5 ? T.red : T.cream} style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 36, lineHeight: 1.3, color: T.cream, marginTop: 22 }} />
            <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 17, letterSpacing: "0.08em", color: T.creamDim, marginTop: 16, ...fadeUp(f, leftInF + 30) }}>{enemyNote}</div>
          </div>
        </TornReveal>
      </div>
      {/* the red thread between the two names */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={`M 520 488 C 760 ${380 + 14 * Math.sin(f / 13)}, 900 ${600 - 14 * Math.sin(f / 13)}, 1090 488`} pathLength={1} strokeDasharray={`${line} 1`} stroke={T.red} strokeWidth={5} fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${T.redGlow})` }} />
        {line > 0.98 ? <circle cx={1090} cy={488} r={8} fill={T.red} /> : null}
        {line > 0 ? <circle cx={520} cy={488} r={8} fill={T.red} /> : null}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 830,
          transform: `translate(-50%, -50%) rotate(-4deg) scale(${stamp > 0.01 ? 2.2 - 1.2 * stamp : 0})`,
          opacity: interpolate(stamp, [0, 0.2], [0, 1], clamp),
          fontFamily: F2.impact,
          fontWeight: 900,
          fontSize: 54,
          letterSpacing: "0.12em",
          color: T.red,
          border: `5px solid ${T.red}`,
          padding: "8px 26px 6px",
          background: "rgba(244,238,226,0.92)",
          boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
        }}
      >
        {stampText}
      </div>
    </AbsoluteFill>
  );
};

/* ───────────── 4 · The new map ───────────── */
export const MapFrame: React.FC = () => (
  <MapPortolan
    cams={[
      { f: 0, lon: 35.95, lat: 31.95, zoom: 5.2, tilt: 44, bearing: -8 },
      { f: SF, lon: 35.8, lat: 31.7, zoom: 6.4, tilt: 40, bearing: 3 },
    ]}
    regions={[
      { region: "israel", inF: 4 },
      { region: "moab", inF: 22 },
    ]}
    labels={[
      { text: "Israel", lon: 35.25, lat: 32.45, inF: 34, size: 52 },
      { text: "Moab", lon: 36.0, lat: 31.32, inF: 50, size: 52 },
      { text: "Dead Sea", lon: 35.5, lat: 31.62, inF: 44, kind: "water", rotate: -78 },
      { text: "Dhiban", lon: 35.776, lat: 31.501, inF: 64, kind: "city" },
      { text: "Samaria", lon: 35.19, lat: 32.28, inF: 70, kind: "city" },
      { text: "Mediterranean", lon: 34.45, lat: 32.2, inF: 20, kind: "water", rotate: -72 },
    ]}
    roses={[[34.2, 31.2], [37.2, 32.9]]}
  />
);

/* ───────────── 5 · Kinetic type ───────────── */
export const KineticFrame: React.FC = () => (
  <AbsoluteFill>
    <TealGround glow={[50, 45]} />
    <Drift z0={1.25} z1={1.35} dx={60}>
      <Img src={staticFile("img/v2/mesha_drawing_lino.png")} style={{ position: "absolute", left: 560, top: -500, width: 900, opacity: 0.07, transform: "rotate(-8deg)" }} />
    </Drift>
    <LightShafts angle={26} strength={0.45} count={3} seed="k" />
    <Dust n={70} seed="k" />
    <KineticCenter>
      <BlurLine text="this stone was carved by" inF={4} perWord={4} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 44, color: T.creamDim, marginBottom: 10 }} />
      <ShatterWord text="ISRAEL'S ENEMY" inF={24} breakF={120} size={190} seed="enemy" />
    </KineticCenter>
    <Vignette2 strength={0.55} />
  </AbsoluteFill>
);

/* ───────────── 6 · Moving photo hero ───────────── */
export const PhotoHeroFrame: React.FC = () => {
  const f = useCurrentFrame();
  const a = assets["mesha_full"];
  const focus = interpolate(f, [0, 34], [9, 0], clamp);
  return (
    <AbsoluteFill style={{ background: T.tealDeep }}>
      <Drift z0={1.04} z1={1.16} dy={-40} dx={-20}>
        <Img src={staticFile(a.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 38%", filter: focus > 0.2 ? `blur(${focus}px)` : undefined }} />
        <WindowShadow from={-700} to={200} opacity={0.75} />
      </Drift>
      <LightShafts angle={30} strength={0.4} count={3} seed="hero" />
      <Dust n={70} seed="hero" />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(8,27,33,0.88) 0%, rgba(8,27,33,0.55) 30%, rgba(8,27,33,0) 55%)" }} />
      <div style={{ position: "absolute", left: 120, top: 640 }}>
        <div style={{ ...label(T.amber), ...fadeUp(f, 30) }}>Enemy record · Moab · c. 840 BC</div>
        <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 92, lineHeight: 1, color: T.cream, marginTop: 14, ...fadeUp(f, 36) }}>The Mesha Stele</div>
        <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 28, color: T.creamDim, marginTop: 14, ...fadeUp(f, 46) }}>Brown: the original pieces · black: the restoration</div>
      </div>
      <Vignette2 strength={0.45} />
      <Credit text={a.credit} />
    </AbsoluteFill>
  );
};

export const STYLE_FRAMES = [EmpireFrame, ScrollFrame, MatchFrame, MapFrame, KineticFrame, PhotoHeroFrame];
export const STYLE_FRAME_LEN = SF;

export const StyleFrames: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {STYLE_FRAMES.map((C, i) => (
      <Sequence key={i} from={i * SF} durationInFrames={SF}>
        <C />
      </Sequence>
    ))}
    <FilmGrain opacity={0.06} />
  </AbsoluteFill>
);
