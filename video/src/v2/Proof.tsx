/**
 * v2 "Stone & Scroll" proof: cold open + 3 s picture-only pause + chapter 1 (2:05.1–3:17.1), unbroken narration.
 * The cut (shot starts, SFX, music moods) lives in proofCut.json, shared with tools/make_proof_audio.py.
 * Integrity: artifacts are real photos or public-domain drawings; the five scene plates are tagged RECONSTRUCTION.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import cut from "./proofCut.json";
import wordsJson from "../data/words.json";
import { assets } from "../data";
import { FilmGrainLite as FilmGrain } from "./fx";
import { BlurLine, KineticCenter, ShatterWord } from "./Kinetic";
import { MapFlat } from "./MapFlat";
import { Drift, Dust, LightShafts, PaperGround, TealGround, TornReveal, Vignette2, WindowShadow, tornOffsets } from "./fx";
import { CutPhoto, MatchFrame, SteleShape, fadeUp } from "./StyleFrames";
import { F2, T, label } from "./theme2";

const FPS = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const fr = (s: number) => Math.round(s * FPS);
/** master-narration seconds → proof seconds */
const M = (m: number) => (m <= 56.7 ? m : m - 65.4);
const SHOTS = cut.shots as Array<[string, number]>;
export const PROOF_FRAMES = fr(cut.duration);

type Word = { w: string; t0: number; t1: number };
const WORDS: Word[] = ((wordsJson as unknown as { words?: Word[] }).words ?? (wordsJson as unknown as Word[])) as Word[];
/** Display tokens of `text` timed to the spoken words in master [m0, m1), by order. */
const sync = (text: string, m0: number, m1: number, hi: string[] = []) => {
  const spoken = WORDS.filter((w) => w.t0 >= m0 && w.t0 < m1);
  const toks = text.split(" ");
  return toks.map((w, i) => {
    const sp = spoken[Math.min(i, spoken.length - 1)];
    const t = spoken.length === toks.length ? sp.t0 : m0 + ((m1 - m0) * i) / toks.length;
    return { w, t: M(t), hi: hi.includes(w.replace(/[^\wʿ’']/g, "")) };
  });
};

/* ─────────── shared building blocks ─────────── */
export const Recon: React.FC = () => (
  <div style={{ position: "absolute", left: 48, bottom: 30, fontFamily: F2.impact, fontWeight: 800, fontSize: 13, letterSpacing: "0.2em", color: "rgba(244,238,226,0.78)", border: "1.2px solid rgba(244,238,226,0.55)", padding: "3px 8px", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
    RECONSTRUCTION
  </div>
);
/** Museum replicas (assets kind "replica") always carry this tag, wherever the photo appears full-frame. */
export const ReplicaTag: React.FC = () => (
  <div style={{ position: "absolute", left: 48, bottom: 30, fontFamily: F2.impact, fontWeight: 800, fontSize: 13, letterSpacing: "0.2em", color: "rgba(244,238,226,0.78)", border: "1.2px solid rgba(244,238,226,0.55)", padding: "3px 8px", textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>
    REPLICA · ON DISPLAY, ISRAEL MUSEUM
  </div>
);
export const Credit: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => (
  <div style={{ position: "absolute", right: 48, bottom: 32, fontFamily: F2.impact, fontWeight: 500, fontSize: 15, letterSpacing: "0.05em", color: dark ? "rgba(22,19,15,0.6)" : "rgba(244,238,226,0.72)", textShadow: dark ? undefined : "0 1px 3px rgba(0,0,0,0.9)" }}>{text}</div>
);
export const IllusTag: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: 48, bottom: 30, display: "flex", gap: 10, alignItems: "center", fontFamily: F2.impact, fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase" }}>
    <span style={{ border: `1.2px solid ${T.cream}`, color: T.cream, padding: "3px 8px", fontWeight: 800 }}>Illustration</span>
    <span style={{ color: T.creamDim, fontWeight: 600 }}>{text}</span>
  </div>
);

/** A scene plate with a camera move (zoom + pan in px), optional shake, a teal/amber grade, and the RECONSTRUCTION tag. */
export const Plate: React.FC<{ id: string; z: [number, number]; x?: [number, number]; y?: [number, number]; shake?: number; fire?: boolean; lantern?: boolean; scrim?: "bl" | "top"; children?: React.ReactNode }> = ({ id, z, x = [0, 0], y = [0, 0], shake = 0, fire, lantern, scrim, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
  const e = t * t * (3 - 2 * t) * 0.6 + t * 0.4;
  const sx = shake * (Math.sin(f * 1.7) * 0.6 + Math.sin(f * 3.1 + 1) * 0.4);
  const sy = shake * (Math.cos(f * 1.3) * 0.6 + Math.sin(f * 2.3) * 0.4);
  const flick = 0.75 + 0.25 * (0.5 * Math.sin(f * 0.9) + 0.3 * Math.sin(f * 2.3 + 1) + 0.2 * (random(`fl${Math.floor(f / 2)}`) - 0.5) * 2);
  return (
    <AbsoluteFill style={{ background: T.tealDeep, overflow: "hidden" }}>
      <Img
        src={staticFile(`img/v2/g/${id}.jpg`)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `translate3d(${x[0] + (x[1] - x[0]) * e + sx}px, ${y[0] + (y[1] - y[0]) * e + sy}px, 0) scale(${z[0] + (z[1] - z[0]) * e})` }}
      />
      {/* the Empire grade is baked into img/v2/g; fire/lantern flicker is a baked glow, opacity only */}
      {fire ? <Img src={staticFile("fx/fire_glow.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.75 * flick }} /> : null}
      {lantern ? <Img src={staticFile("fx/lantern_glow.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.75 * flick }} /> : null}
      {/* a soft dark edge behind small type, only where the plate is bright */}
      {scrim === "bl" ? <AbsoluteFill style={{ background: "radial-gradient(ellipse 48% 42% at 14% 86%, rgba(5,14,18,0.72) 0%, rgba(5,14,18,0.4) 45%, rgba(5,14,18,0) 100%)" }} /> : null}
      {scrim === "top" ? <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,14,18,0.62) 0%, rgba(5,14,18,0.3) 16%, rgba(5,14,18,0) 34%)" }} /> : null}
      {children}
      <Vignette2 strength={0.5} />
      <Recon />
    </AbsoluteFill>
  );
};

/** A real photo with a camera move, moving light, and a left-side scrim for type. */
export const Photo: React.FC<{ id: string; pos?: string; z: [number, number]; x?: [number, number]; y?: [number, number]; window?: boolean; scrim?: boolean; tealTone?: boolean; raw?: boolean; children?: React.ReactNode }> = ({ id, pos = "50% 50%", z, x = [0, 0], y = [0, 0], window, scrim = true, tealTone, raw, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
  const a = assets[id];
  return (
    <AbsoluteFill style={{ background: T.tealDeep, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate3d(${x[0] + (x[1] - x[0]) * t}px, ${y[0] + (y[1] - y[0]) * t}px, 0) scale(${z[0] + (z[1] - z[0]) * t})` }}>
        {/* grades baked by tools/make_fx_textures.py: bright (default), __raw, __teal */}
        <Img src={staticFile(`img/v2/g/${a.src.split("/").pop()!.replace(/\.jpg$/, "")}${tealTone ? "__teal" : raw ? "__raw" : ""}.jpg`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos }} />
        {window ? <WindowShadow from={-700} to={250} opacity={0.42} /> : null}
      </AbsoluteFill>
      <LightShafts angle={28} strength={0.32} count={3} seed={`ph${id}`} />
      <Dust n={50} seed={`ph${id}`} />
      {scrim ? <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(8,27,33,0.9) 0%, rgba(8,27,33,0.55) 32%, rgba(8,27,33,0) 58%)" }} /> : null}
      {children}
      <Vignette2 strength={0.45} />
      <Credit text={a.credit} />
      {a.kind === "replica" ? <ReplicaTag /> : null}
    </AbsoluteFill>
  );
};

/** The Lidzbarski drawing cut to the stele outline, as a cream linocut. */
export const SteleCut: React.FC<{ w: number; h: number; seed?: string }> = ({ w, h, seed = "stele" }) => (
  <SteleShape w={w} h={h} seed={seed}>
    <Img src={staticFile("img/v2/mesha_drawing_lino.png")} style={{ position: "absolute", left: -0.155 * 1600 * (w / 1260), top: -0.03 * h, width: 1600 * (w / 1260) }} />
  </SteleShape>
);

/** Words timed to the narration, resolving out of a blur. */
export const SyncQuote: React.FC<{ toks: Array<{ w: string; t: number; hi: boolean }>; shotStart: number; style: React.CSSProperties; hiColor?: string }> = ({ toks, shotStart, style, hiColor = T.red }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {toks.map((tk, i) => {
        const at = fr(tk.t) - fr(shotStart) - 3;
        const p = interpolate(f, [at, at + 9], [0, 1], clamp);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.26em", opacity: 0.12 + 0.88 * p, filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined, color: tk.hi ? hiColor : undefined }}>
            {tk.w}
          </span>
        );
      })}
    </div>
  );
};

/** Torn-paper change of world: the old ground underneath, the new shot torn on over it. */
export const WorldWipe: React.FC<{ from: "teal" | "paper"; children: React.ReactNode; seed: string }> = ({ from, children, seed }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  // once the tear has crossed the frame, render the shot directly: no clip, no ground underneath
  if (p >= 1) return <>{children}</>;
  return (
    <AbsoluteFill>
      {from === "teal" ? <TealGround /> : <PaperGround />}
      <TornShadow p={p} seed={seed} />
      <TornReveal p={p} dir="right" seed={seed} amp={40}>
        {children}
      </TornReveal>
    </AbsoluteFill>
  );
};

/** Hard, soft-edged shadow along a torn edge (a second torn clip a little further on, darkened): no filter. */
export const TornShadow: React.FC<{ p: number; seed: string; amp?: number; dx?: number }> = ({ p, seed, amp = 40, dx = 0.012 }) => (
  <>
    <TornReveal p={Math.min(1.2, p + dx)} dir="right" seed={seed} amp={amp}>
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.22)" }} />
    </TornReveal>
    <TornReveal p={Math.min(1.2, p + dx * 0.5)} dir="right" seed={seed} amp={amp}>
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.18)" }} />
    </TornReveal>
  </>
);

/** The stele breaks: glowing cracks at crackF, then shards fly at breakF. */
export const SteleShatter: React.FC<{ crackF: number; breakF: number }> = ({ crackF, breakF }) => {
  const f = useCurrentFrame();
  const W = 560;
  const H = 840;
  const X0 = 680;
  const Y0 = 110;
  const nx = 5;
  const ny = 7;
  const P = (i: number, j: number): [number, number] => {
    const edge = i === 0 || j === 0 || i === nx || j === ny;
    const jx = edge ? 0 : (random(`sx${i}${j}`) - 0.5) * (W / nx) * 0.7;
    const jy = edge ? 0 : (random(`sy${i}${j}`) - 0.5) * (H / ny) * 0.7;
    return [(i / nx) * W + jx, (j / ny) * H + jy];
  };
  const tris: Array<[number, number][]> = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      if (random(`d${i}${j}`) > 0.5) tris.push([a, b, c], [a, c, d]);
      else tris.push([a, b, d], [b, c, d]);
    }
  const crack = interpolate(f, [crackF, crackF + 10], [0, 1], clamp);
  const t = Math.max(0, f - breakF);
  const flash = interpolate(f, [breakF, breakF + 2, breakF + 10], [0, 0.85, 0], clamp);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: X0, top: Y0, width: W, height: H, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
        {tris.map((tri, k) => {
          const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - W / 2;
          const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 - H / 2;
          const v = 6 + 10 * random(`v${k}`);
          const dx = (cx / 60) * v * t * 0.9 + (random(`vx${k}`) - 0.5) * 4 * t;
          const dy = (cy / 60) * v * t * 0.6 + 0.35 * t * t;
          const rot = (random(`r${k}`) - 0.5) * 9 * t;
          const o = interpolate(t, [10, 30], [1, 0], clamp);
          const poly = tri.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",");
          return (
            <div key={k} style={{ position: "absolute", inset: 0, clipPath: `polygon(${poly})`, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, transformOrigin: `${cx + W / 2}px ${cy + H / 2}px`, opacity: o }}>
              <SteleCut w={W} h={H} />
            </div>
          );
        })}
        {t === 0 ? (
          <SteleShape w={W} h={H} seed="stele">
            <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
              {tris.slice(0, 26).map((tri, k) => (
                <path key={k} d={`M${tri[0][0]} ${tri[0][1]}L${tri[1][0]} ${tri[1][1]}`} pathLength={1} strokeDasharray={`${crack} 1`} stroke="#ff9a3c" strokeWidth={3} style={{ filter: "drop-shadow(0 0 6px #ff6a1a)" }} />
              ))}
            </svg>
          </SteleShape>
        ) : null}
      </div>
      <AbsoluteFill style={{ background: "#fff3dc", opacity: flash, mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};

/** A torn cream scrap that slams onto the teal with one word on it. */
export const Scrap: React.FC<{ word: string; inF: number; x: number; y: number; rot: number; seed: string; size?: number }> = ({ word, inF, x, y, rot, seed, size = 96 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - inF, fps, config: { damping: 12, stiffness: 240, mass: 0.6 } });
  if (f < inF) return null;
  const o = tornOffsets(seed, 16, 10);
  const w = 120 + word.length * size * 0.62;
  const h = size * 1.7;
  const pts = [
    ...Array.from({ length: 9 }).map((_, i) => `${(i / 8) * w}px ${o[i]}px`),
    ...Array.from({ length: 9 }).map((_, i) => `${w + o[i + 4] * 0.5}px ${(i / 8) * h}px`).slice(1),
    ...Array.from({ length: 9 }).map((_, i) => `${w - (i / 8) * w}px ${h + o[i + 7]}px`).slice(1),
  ];
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${1.7 - 0.7 * s})`, opacity: interpolate(s, [0, 0.25], [0, 1], clamp), filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.5))" }}>
      <div style={{ width: w, height: h, background: T.paper, clipPath: `polygon(${pts.join(",")})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F2.display, fontWeight: 800, fontSize: size, color: T.ink }}>
        {word}
      </div>
    </div>
  );
};

export const ScrollLabel: React.FC<{ text: string; inF: number; color?: string }> = ({ text, inF, color = T.red }) => {
  const f = useCurrentFrame();
  return <div style={{ ...label(color), ...fadeUp(f, inF) }}>{text}</div>;
};

/* ─────────── the shots ─────────── */
type ShotFn = (o: { start: number; at: (p: number) => number }) => React.ReactNode;

const SHOT_RENDER: Record<string, ShotFn> = {
  A01_1869: ({ at }) => (
    <Plate id="S01_night_fire" z={[1.18, 1.08]} y={[30, 0]} fire>
      <Dust n={60} seed="emb" color="255, 170, 90" max={0.9} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 70 }}>
        <BlurLine text="NOVEMBER" inF={0} perWord={1} style={{ ...label(T.amber), fontSize: 26, letterSpacing: "0.5em" }} />
        <ShatterWord text="1869" inF={at(1.05)} size={250} seed="1869" />
      </AbsoluteFill>
    </Plate>
  ),
  A02_map_jordan: ({ at }) => (
    <MapFlat
      cams={[{ f: 0, lon: 37.9, lat: 30.9, zoom: 2.3 }, { f: at(5.65), lon: 36.9, lat: 31.15, zoom: 3.2 }]}
      regions={[{ name: "Jordan", inF: at(3.6) }]}
      title={{ title: "Jordan (modern border)", sub: "Dhiban · Dead Sea", tag: "Modern border", inF: 2 }}
      labels={[
        { text: "Jordan", lon: 36.6, lat: 30.75, inF: at(4.75), size: 46 },
        { text: "Syria", lon: 37.6, lat: 33.6, inF: at(3.4), kind: "country" },
        { text: "Iraq", lon: 41.2, lat: 32.6, inF: at(3.4), kind: "country" },
        { text: "Saudi Arabia", lon: 39.2, lat: 29.6, inF: at(3.4), kind: "country" },
        { text: "Israel", lon: 34.85, lat: 31.15, inF: at(3.4), kind: "country", size: 24 },
        { text: "Dhiban", lon: 35.776, lat: 31.501, inF: at(3.0), kind: "city", sub: "(ancient Dibon)" },
        { text: "Dead Sea", lon: 35.3, lat: 31.42, inF: at(3.3), kind: "water", size: 20, anchor: "end" },
      ]}
      caption="Map: Natural Earth vectors & relief (public domain) · modern borders"
    />
  ),
  A03_fire_stone: () => (
    <Plate id="S01_night_fire" z={[1.55, 1.68]} x={[-180, -60]} y={[90, 60]} fire>
      <Dust n={70} seed="emb2" color="255, 160, 80" max={0.9} />
    </Plate>
  ),
  A04_stele_rises: ({ at }) => {
    const f = useCurrentFrame();
    const reveal = interpolate(f, [0, 34], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <TealGround glow={[60, 35]} />
        <LightShafts angle={22} strength={0.5} count={4} seed="a4" />
        <Drift z0={1.0} z1={1.06} dy={-14}>
          <div style={{ position: "absolute", left: 660, top: 90, width: 600, height: 900, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
            <TornReveal p={reveal} dir="up" w={600} h={900} seed="a4up" amp={28}>
              <SteleCut w={600} h={900} />
            </TornReveal>
          </div>
          {/* height marker: the stone is about 1.24 m (just over 4 ft) tall */}
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            <path d="M 1320 90 L 1320 990 M 1300 90 L 1340 90 M 1300 990 L 1340 990" stroke={T.cream} strokeWidth={2.5} pathLength={1} strokeDasharray={`${interpolate(f, [at(9.6), at(10.3)], [0, 1], clamp)} 1`} fill="none" />
          </svg>
          <div style={{ position: "absolute", left: 1360, top: 500, fontFamily: F2.impact, fontWeight: 900, fontSize: 64, color: T.cream, ...fadeUp(f, at(9.7)) }}>
            ≈ 4 ft
            <div style={{ fontWeight: 600, fontSize: 26, color: T.creamDim }}>1.24 m</div>
          </div>
          <div style={{ position: "absolute", left: 150, top: 470, ...fadeUp(f, at(10.9)) }}>
            <div style={label(T.amber)}>Covered edge to edge</div>
            <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 86, color: T.cream, lineHeight: 1, marginTop: 12 }}>34 lines</div>
          </div>
        </Drift>
        <Dust n={70} seed="a4" />
        <Vignette2 strength={0.5} />
        <IllusTag text="after M. Lidzbarski's 1898 drawing · public domain" />
      </AbsoluteFill>
    );
  },
  A05_water: () => (
    <Plate id="S02_water_crack" z={[1.06, 1.22]} x={[0, -70]} y={[0, 20]} shake={2.5} fire>
      <Steam />
    </Plate>
  ),
  A06_shatter: ({ at }) => (
    <AbsoluteFill>
      <TealGround glow={[50, 40]} />
      <LightShafts angle={18} strength={0.4} count={3} seed="a6" />
      <SteleShatter crackF={at(18.9)} breakF={at(19.9)} />
      <Dust n={90} seed="a6" />
      <Vignette2 strength={0.55} />
      <IllusTag text="after M. Lidzbarski's 1898 drawing · public domain" />
    </AbsoluteFill>
  ),
  A07_destroy: ({ at }) => (
    <AbsoluteFill>
      <TealGround glow={[50, 50]} />
      <Drift z0={1.3} z1={1.42} dx={40} roll={3}>
        <div style={{ position: "absolute", left: 1150, top: -120, width: 500, height: 750, opacity: 0.1, transform: "rotate(14deg)" }}>
          <SteleCut w={500} h={750} />
        </div>
      </Drift>
      <LightShafts angle={26} strength={0.4} count={3} seed="a7" />
      <KineticCenter>
        <BlurLine text="they would rather" inF={at(21.55)} perWord={3} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 46, color: T.creamDim, marginBottom: 6 }} />
        <ShatterWord text="DESTROY IT" inF={at(22.15)} breakF={at(23.55)} size={200} seed="destroy" />
        <BlurLine text="than hand it over" inF={at(23.05)} perWord={3} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 40, color: T.creamDim, marginTop: 10 }} />
      </KineticCenter>
      <Dust n={60} seed="a7" />
      <Vignette2 strength={0.55} />
    </AbsoluteFill>
  ),
  A08_foreigners: ({ at }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const s = spring({ frame: f, fps, config: { damping: 18, stiffness: 140 } });
    const a = assets["clermont"];
    return (
      <WorldWipe from="teal" seed="a8">
        <PaperGround />
        <Drift z0={1.0} z1={1.04} dx={-16}>
          <CutPhoto src={a.src} w={400} h={560} seed="clermont" objectPosition="50% 25%" style={{ left: 330 + (1 - s) * -200, top: 230, transform: `rotate(${-3 + (1 - s) * -5}deg)` }} />
          <div style={{ position: "absolute", left: 860, top: 380, width: 820 }}>
            <ScrollLabel text="The foreigners" inF={at(24.15)} />
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 76, lineHeight: 1.02, color: T.ink, marginTop: 14, ...fadeUp(f, at(24.2)) }}>“who wanted it”</div>
            <div style={{ fontFamily: F2.body, fontSize: 28, color: T.inkSoft, marginTop: 18, ...fadeUp(f, at(24.5)) }}>Among them: Charles Clermont-Ganneau, French consulate in Jerusalem</div>
          </div>
        </Drift>
        <Credit text={a.credit} dark />
      </WorldWipe>
    );
  },
  A09_squeeze_wide: () => <Plate id="S03_paper_squeeze" z={[1.05, 1.16]} x={[30, -30]} lantern />,
  A10_squeeze_close: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Plate id="S03_paper_squeeze" z={[1.75, 1.95]} x={[160, 20]} y={[-120, -170]} lantern scrim="bl">
        <div style={{ position: "absolute", left: 120, bottom: 120, ...fadeUp(f, at(29.6)) }}>
          <div style={{ ...label(T.amber), textShadow: "0 1px 3px rgba(0,0,0,0.9), 0 0 14px rgba(0,0,0,0.6)" }}>A paper “squeeze”</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 52, color: T.cream, marginTop: 10, textShadow: "0 4px 18px rgba(0,0,0,0.8)" }}>to copy every letter</div>
        </div>
      </Plate>
    );
  },
  A11_flight: () => <Plate id="S04_flight" z={[1.12, 1.3]} x={[90, -110]} y={[10, -20]} shake={4} />,
  A12_tear: ({ at }) => {
    const f = useCurrentFrame();
    const p = interpolate(f, [at(35.2), at(36.6)], [1, 0], { ...clamp, easing: (x) => x * x });
    const lift = interpolate(f, [at(35.2), at(36.6)], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <TealGround glow={[40, 50]} />
        <LightShafts angle={20} strength={0.4} count={3} seed="a12" />
        <Drift z0={1.0} z1={1.05}>
          <div style={{ position: "absolute", left: 610, top: 120, width: 520, height: 780, opacity: 0.85, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
            <SteleCut w={520} h={780} seed="tear-stele" />
          </div>
        </Drift>
        <div style={{ position: "absolute", inset: 0, transform: `translate(${lift * 120}px, ${lift * -60}px) rotate(${lift * 4}deg)`, filter: "drop-shadow(-14px 0 20px rgba(0,0,0,0.5))" }}>
          <TornReveal p={p} dir="right" seed="a12tear" amp={60}>
            <Plate id="S03_paper_squeeze" z={[1.3, 1.36]} x={[0, -20]} lantern />
          </TornReveal>
        </div>
        <Dust n={60} seed="a12" />
        <div style={{ position: "absolute", right: 120, bottom: 120, textAlign: "right", ...fadeUp(f, at(36.7)) }}>
          <div style={label(T.amber)}>torn off the stone</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 64, color: T.cream, marginTop: 8 }}>while still wet</div>
        </div>
      </AbsoluteFill>
    );
  },
  A13_ripped: ({ at }) => (
    <AbsoluteFill>
      <TealGround glow={[50, 50]} />
      <LightShafts angle={22} strength={0.35} count={3} seed="a13" />
      <Drift z0={1.0} z1={1.06} dx={-20}>
        <Scrap word="Ripped." inF={at(38.4)} x={560} y={360} rot={-6} seed="s1" />
        <Scrap word="Soggy." inF={at(39.4)} x={1300} y={520} rot={4} seed="s2" />
        <Scrap word="Barely saved." inF={at(40.2)} x={840} y={780} rot={-2} seed="s3" size={104} />
      </Drift>
      <Dust n={50} seed="a13" />
      <Vignette2 strength={0.5} />
    </AbsoluteFill>
  ),
  A14_paper_page: ({ at }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const s1 = spring({ frame: f, fps, config: { damping: 18, stiffness: 120 } });
    const s2 = spring({ frame: f - at(44.3), fps, config: { damping: 18, stiffness: 120 } });
    const a = assets["mesha_full"];
    return (
      <WorldWipe from="teal" seed="a14">
        <PaperGround />
        <Drift z0={1.0} z1={1.05} dx={-30}>
          <div style={{ position: "absolute", left: 140, top: 150, transform: `translateY(${(1 - s1) * 80}px)`, opacity: s1 }}>
            <CutPhoto src="img/v2/scenes/S03_paper_squeeze.jpg" w={640} h={420} seed="sq-cut" objectPosition="55% 60%" style={{ position: "relative", transform: "rotate(-3deg)" }} />
            <div style={{ fontFamily: F2.body, fontSize: 20, color: T.inkSoft, marginTop: 16, letterSpacing: "0.12em" }}>RECONSTRUCTION · the paper copy, 1869</div>
          </div>
          <div style={{ position: "absolute", left: 160, top: 690, width: 780 }}>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 62, lineHeight: 1.05, color: T.ink, ...fadeUp(f, at(41.6)) }}>
              That torn paper is <span style={{ color: T.red }}>why we can read it</span>
            </div>
          </div>
          <div style={{ position: "absolute", left: 1180, top: 120, transform: `translateX(${(1 - s2) * 240}px)`, opacity: s2 }}>
            <CutPhoto src={a.src} w={460} h={720} seed="mesha-cut2" objectPosition="50% 45%" style={{ position: "relative", transform: "rotate(2deg)" }} />
            <div style={{ fontFamily: F2.body, fontSize: 22, color: T.inkSoft, marginTop: 14 }}>
              <b style={{ fontFamily: F2.display, color: T.ink }}>Today</b> · Louvre, Paris
            </div>
          </div>
        </Drift>
        <Credit text={a.credit} dark />
      </WorldWipe>
    );
  },
  A15_what_it_says: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Photo id="mesha_detail" z={[1.08, 1.24]} x={[0, -60]} window>
        <div style={{ position: "absolute", left: 120, top: 760 }}>
          <div style={{ ...label(T.amber), ...fadeUp(f, at(46.0)) }}>Enemy record · Moab</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 76, color: T.cream, marginTop: 12, ...fadeUp(f, at(46.4)) }}>What it says…</div>
        </div>
      </Photo>
    );
  },
  A16_not_friend: ({ at }) => {
    const f = useCurrentFrame();
    const strike = interpolate(f, [at(51.55), at(51.95)], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <TealGround glow={[50, 45]} />
        <LightShafts angle={26} strength={0.4} count={3} seed="a16" />
        <KineticCenter>
          <BlurLine text="this stone was not carved by" inF={at(48.9)} perWord={4} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 46, color: T.creamDim, marginBottom: 14 }} />
          <div style={{ position: "relative", fontFamily: F2.impact, fontWeight: 900, fontSize: 150, color: T.cream, lineHeight: 1, ...fadeUp(f, at(50.85), 8) }}>
            A FRIEND OF ISRAEL
            <div style={{ position: "absolute", left: -20, right: -20, top: "52%", height: 14, background: T.red, transformOrigin: "0 50%", transform: `scaleX(${strike}) rotate(-2deg)`, boxShadow: `0 0 18px ${T.redGlow}` }} />
          </div>
        </KineticCenter>
        <Dust n={50} seed="a16" />
        <Vignette2 strength={0.55} />
      </AbsoluteFill>
    );
  },
  A17_enemy: ({ at }) => (
    <AbsoluteFill>
      <TealGround glow={[50, 45]} />
      <Drift z0={1.25} z1={1.35} dx={60}>
        <Img src={staticFile("img/v2/mesha_drawing_lino.png")} style={{ position: "absolute", left: 560, top: -500, width: 900, opacity: 0.07, transform: "rotate(-8deg)" }} />
      </Drift>
      <LightShafts angle={26} strength={0.45} count={3} seed="k" />
      <Dust n={70} seed="k" />
      <KineticCenter>
        <BlurLine text="it was carved by" inF={at(52.3)} perWord={4} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 44, color: T.creamDim, marginBottom: 10 }} />
        <ShatterWord text="ISRAEL'S ENEMY" inF={at(53.2)} breakF={at(54.6)} size={190} seed="enemy" />
      </KineticCenter>
      <Vignette2 strength={0.55} />
    </AbsoluteFill>
  ),
  A18_names_king: ({ at }) => {
    const f = useCurrentFrame();
    const hit = interpolate(f, [at(55.45), at(55.75)], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <TealGround glow={[60, 40]} />
        <LightShafts angle={22} strength={0.4} count={3} seed="a18" />
        <Drift z0={1.08} z1={1.16} dx={-30}>
          <div style={{ position: "absolute", left: 1120, top: 100, width: 560, height: 840, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
            <SteleCut w={560} h={840} seed="a18s" />
          </div>
        </Drift>
        <div style={{ position: "absolute", left: 150, top: 400 }}>
          <BlurLine text="…and it names" inF={at(55.0)} perWord={3} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 48, color: T.creamDim }} />
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 124, lineHeight: 1, marginTop: 10, color: T.red, opacity: hit, transform: `scale(${1.25 - 0.25 * hit})`, transformOrigin: "0 50%", textShadow: `0 0 ${36 * hit}px ${T.redGlow}` }}>ISRAEL'S KING</div>
        </div>
        <Dust n={60} seed="a18" />
        <Vignette2 strength={0.5} />
        <IllusTag text="after M. Lidzbarski's 1898 drawing · public domain" />
      </AbsoluteFill>
    );
  },
  P_chapter_card: () => {
    const f = useCurrentFrame();
    const reveal = interpolate(f, [0, 30], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <TealGround glow={[68, 35]} />
        <LightShafts angle={22} strength={0.55} count={4} seed="pc" />
        <Drift z0={1.0} z1={1.06} dx={-30} dy={-10}>
          <div style={{ position: "absolute", left: 1080, top: 80, width: 600, height: 900, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
            <TornReveal p={reveal} dir="up" w={600} h={900} seed="pc-up" amp={28}>
              <SteleCut w={600} h={900} />
            </TornReveal>
          </div>
        </Drift>
        <AbsoluteFill style={{ padding: "0 0 0 150px", justifyContent: "center" }}>
          <div style={{ ...label(T.amber), ...fadeUp(f, 12) }}>Chapter one</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 112, lineHeight: 0.98, color: T.cream, marginTop: 18, ...fadeUp(f, 20) }}>
            The Mesha
            <br />
            Stele
          </div>
          <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 30, color: T.creamDim, marginTop: 22, ...fadeUp(f, 34) }}>Moab · c. 840 BC</div>
        </AbsoluteFill>
        <Dust n={80} seed="pc" />
        <Vignette2 strength={0.5} />
        <IllusTag text="after M. Lidzbarski's 1898 drawing · public domain" />
      </AbsoluteFill>
    );
  },
  B01_dhiban_840: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Plate id="S05_dhiban_840bc" z={[1.12, 1.03]} y={[-30, 10]} scrim="top">
        <LightShafts angle={-28} strength={0.25} count={3} seed="b1" />
        <Dust n={60} seed="b1" color="255, 230, 190" />
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 80 }}>
          <div style={{ ...label(T.cream), fontSize: 22, letterSpacing: "0.4em", textShadow: "0 1px 3px rgba(0,0,0,0.9), 0 0 16px rgba(0,0,0,0.65)", ...fadeUp(f, at(M(126.4))) }}>Dibon, kingdom of Moab</div>
          <ShatterWord text="840 BC" inF={at(M(128.3))} size={230} seed="840" />
        </AbsoluteFill>
      </Plate>
    );
  },
  B02_map_moab: ({ at }) => (
    <MapFlat
      cams={[{ f: 0, lon: 36.2, lat: 31.35, zoom: 4.6 }, { f: at(M(133.25)), lon: 35.95, lat: 31.5, zoom: 6.0 }]}
      regions={[{ region: "moab", role: "primary", inF: at(M(130.6)) - 16 }]}
      title={{ title: "The kingdom of Moab", sub: "East of the Dead Sea · c. 840 BC", inF: 4 }}
      labels={[
        { text: "Kingdom\nof Moab", lon: 35.9, lat: 31.22, inF: at(M(130.62)), size: 38 },
        { text: "Dhiban", lon: 35.776, lat: 31.501, inF: at(M(129.5)), kind: "capital", sub: "(capital)" },
        { text: "Dead Sea", lon: 35.36, lat: 31.62, inF: at(M(132.9)), kind: "water", size: 19, anchor: "end" },
      ]}
    />
  ),
  B03_map_rivals: ({ at }) => (
    <MapFlat
      cams={[{ f: 0, lon: 35.85, lat: 31.6, zoom: 5.8 }, { f: at(M(135.95)), lon: 35.75, lat: 31.85, zoom: 5.4 }]}
      regions={[{ region: "moab", role: "primary", inF: -60 }, { region: "israel", role: "secondary", inF: at(M(133.92)) - 10 }]}
      title={{ title: "Kingdom of Israel vs. Kingdom of Moab", sub: "Iron Age southern Levant · c. 840 BC", inF: -30 }}
      labels={[
        { text: "Kingdom\nof Moab", lon: 35.9, lat: 31.22, inF: -30, size: 38 },
        { text: "Kingdom\nof Israel", lon: 35.2, lat: 32.42, inF: at(M(134.0)), size: 36 },
        { text: "Dhiban", lon: 35.776, lat: 31.501, inF: -30, kind: "capital", sub: "(capital)" },
        { text: "Samaria", lon: 35.19, lat: 32.28, inF: at(M(134.3)), kind: "capital" },
        { text: "Dead Sea", lon: 35.36, lat: 31.62, inF: -30, kind: "water", size: 19, anchor: "end" },
      ]}
    />
  ),
  B04_louvre: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Photo id="mesha_full" pos="50% 40%" z={[1.04, 1.14]} y={[0, -30]} window>
        <div style={{ position: "absolute", left: 120, top: 700 }}>
          <div style={{ ...label(T.amber), ...fadeUp(f, at(M(136.9))) }}>Louvre, Paris · AO 5066</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 84, color: T.cream, marginTop: 12, ...fadeUp(f, at(M(137.2))) }}>Look closely</div>
          <div style={{ display: "flex", gap: 26, marginTop: 18, fontFamily: F2.impact, fontWeight: 700, fontSize: 30, color: T.cream, ...fadeUp(f, at(M(138.5))) }}>
            <span><span style={{ display: "inline-block", width: 26, height: 26, background: "#8a6a4a", marginRight: 10, verticalAlign: -4 }} />brown</span>
            <span><span style={{ display: "inline-block", width: 26, height: 26, background: "#1a1a1a", border: "1px solid #666", marginRight: 10, verticalAlign: -4 }} />black</span>
          </div>
        </div>
      </Photo>
    );
  },
  B05_brown: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Photo id="mesha_detail" z={[1.3, 1.45]} x={[60, -40]} y={[30, 0]}>
        <div style={{ position: "absolute", left: 120, top: 740 }}>
          <div style={{ ...label("#d9a877"), ...fadeUp(f, at(M(139.7))) }}>Brown</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 70, color: T.cream, marginTop: 10, ...fadeUp(f, at(M(140.9))) }}>the original fragments</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 28, color: T.creamDim, marginTop: 8, ...fadeUp(f, at(M(142.1))) }}>collected after the explosion</div>
        </div>
      </Photo>
    );
  },
  B06_black: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <Photo id="mesha_full" pos="50% 80%" z={[1.35, 1.25]} x={[-40, 20]}>
        <div style={{ position: "absolute", left: 120, top: 740 }}>
          <div style={{ ...label(T.cream), ...fadeUp(f, at(M(144.4))) }}>Black</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 70, color: T.cream, marginTop: 10, ...fadeUp(f, at(M(145.9))) }}>the restoration</div>
        </div>
      </Photo>
    );
  },
  B07_paper_copy: ({ at }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const s = spring({ frame: f, fps, config: { damping: 16, stiffness: 120 } });
    return (
      <AbsoluteFill>
        <TealGround glow={[40, 45]} />
        <LightShafts angle={22} strength={0.45} count={3} seed="b7" />
        <Drift z0={1.0} z1={1.06} dx={-20}>
          <div style={{ position: "absolute", left: 980, top: 180, transform: `translateX(${(1 - s) * 300}px) rotate(${3 - (1 - s) * 6}deg)`, opacity: s }}>
            <CutPhoto src="img/v2/scenes/S03_paper_squeeze.jpg" w={720} h={470} seed="b7cut" objectPosition="55% 60%" style={{ position: "relative" }} />
            <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 13, letterSpacing: "0.2em", color: T.creamDim, marginTop: 14 }}>RECONSTRUCTION</div>
          </div>
          <div style={{ position: "absolute", left: 150, top: 430, width: 760 }}>
            <div style={{ ...label(T.amber), ...fadeUp(f, at(M(147.4))) }}>Rebuilt from</div>
            <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 96, lineHeight: 1, color: T.cream, marginTop: 12, ...fadeUp(f, at(M(148.1))) }}>that torn paper copy</div>
          </div>
        </Drift>
        <Dust n={60} seed="b7" />
        <Vignette2 strength={0.5} />
      </AbsoluteFill>
    );
  },
  B08_bible_readers: ({ at }) => {
    const f = useCurrentFrame();
    return (
      <WorldWipe from="teal" seed="b8">
        <PaperGround />
        <Drift z0={1.0} z1={1.05} dx={-24}>
          <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 200 }}>
            <ScrollLabel text="The Bible" inF={8} />
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 210, lineHeight: 1, color: T.red, marginTop: 10, ...fadeUp(f, at(M(150.1)), 10) }}>Mesha</div>
            <div style={{ fontFamily: F2.body, fontSize: 52, color: T.ink, marginTop: 18, ...fadeUp(f, at(M(150.7))) }}>is no stranger to Bible readers.</div>
          </AbsoluteFill>
        </Drift>
      </WorldWipe>
    );
  },
  B09_2kings_a: ({ start, at }) => <TwoKings start={start} at={at} scale={[1.0, 1.04]} x={[0, -20]} first />,
  B10_2kings_b: ({ start, at }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const n1 = spring({ frame: f - at(M(160.6)), fps, config: { damping: 14, stiffness: 160 } });
    const n2 = spring({ frame: f - at(M(162.38)), fps, config: { damping: 14, stiffness: 160 } });
    return (
      <AbsoluteFill>
        <TwoKings start={start} at={at} scale={[1.02, 1.06]} x={[-640, -700]} first={false} />
        <div style={{ position: "absolute", left: 1240, top: 150, fontFamily: F2.display, fontWeight: 800, color: T.ink, lineHeight: 0.95 }}>
          <div style={{ fontSize: 150, opacity: n1, transform: `translateY(${(1 - n1) * 40}px)` }}>100,000</div>
          <div style={{ fontFamily: F2.body, fontSize: 40, color: T.inkSoft, opacity: n1 }}>lambs</div>
          <div style={{ fontSize: 150, marginTop: 30, opacity: n2, transform: `translateY(${(1 - n2) * 40}px)` }}>100,000</div>
          <div style={{ fontFamily: F2.body, fontSize: 40, color: T.inkSoft, opacity: n2 }}>rams, with the wool</div>
        </div>
      </AbsoluteFill>
    );
  },
  B11_rebelled: ({ at }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const s = spring({ frame: f - at(M(166.2)), fps, config: { damping: 11, stiffness: 220, mass: 0.6 } });
    return (
      <AbsoluteFill>
        <PaperGround />
        <Drift z0={1.0} z1={1.05} dx={-20}>
          <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 200 }}>
            <ScrollLabel text="The Bible · 2 Kings 3:5 · KJV" inF={at(M(164.8))} />
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 200, lineHeight: 1, color: T.ink, marginTop: 10, ...fadeUp(f, at(M(165.85)), 8) }}>Moab</div>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 200, lineHeight: 1, color: T.red, opacity: interpolate(s, [0, 0.2], [0, 1], clamp), transform: `scale(${1.5 - 0.5 * s})`, transformOrigin: "0 50%" }}>rebelled.</div>
            <div style={{ fontFamily: F2.body, fontSize: 30, color: T.inkSoft, marginTop: 26, ...fadeUp(f, at(M(166.8))) }}>“…the king of Moab rebelled against the king of Israel.”</div>
          </AbsoluteFill>
        </Drift>
      </AbsoluteFill>
    );
  },
  B12_meshas_side: ({ at }) => (
    <WorldWipe from="paper" seed="b12">
      <Photo id="mesha_detail" z={[1.18, 1.3]} x={[0, -50]} window>
        <div style={{ position: "absolute", left: 120, top: 640, width: 980 }}>
          <div style={label(T.amber)}>Enemy record · Moab</div>
          <BlurLine text="Now listen to Mesha's side of the story." inF={at(M(168.2))} perWord={5} style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 82, lineHeight: 1.04, color: T.cream, marginTop: 14 }} />
        </div>
      </Photo>
    </WorldWipe>
  ),
  B13_omri_quote: ({ start }) => (
    <AbsoluteFill>
      <TealGround glow={[70, 40]} />
      <LightShafts angle={22} strength={0.45} count={3} seed="b13" />
      <Drift z0={1.0} z1={1.07} dx={-30}>
        <div style={{ position: "absolute", left: 1220, top: 110, width: 560, height: 840, opacity: 0.9, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
          <SteleCut w={560} h={840} seed="b13s" />
        </div>
      </Drift>
      <div style={{ position: "absolute", left: 140, top: 300, width: 980 }}>
        <div style={label(T.amber)}>Mesha Stele · lines 4–5 · translation</div>
        <SyncQuote toks={sync("“Omri was king of Israel, and he oppressed Moab many days.”", 171.0, 175.44)} shotStart={start} style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 74, lineHeight: 1.12, color: T.cream, marginTop: 22 }} />
      </div>
      <Dust n={60} seed="b13" />
      <Vignette2 strength={0.5} />
      <IllusTag text="after M. Lidzbarski's 1898 drawing · public domain" />
    </AbsoluteFill>
  ),
  B14_son_quote: ({ start }) => (
    <Photo id="mesha_yhwh" z={[1.1, 1.22]} x={[-40, 30]} tealTone>
      <div style={{ position: "absolute", left: 140, top: 300, width: 1100 }}>
        <div style={label(T.amber)}>Mesha Stele · line 6 · translation</div>
        <SyncQuote toks={sync("“And his son succeeded him, and he also said, I will oppress Moab.”", 175.44, 181.0)} shotStart={start} style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 70, lineHeight: 1.12, color: T.cream, marginTop: 22 }} />
      </div>
    </Photo>
  ),
  B15_forever: ({ start, at }) => (
    <AbsoluteFill>
      <TealGround glow={[50, 45]} />
      <Drift z0={1.2} z1={1.32} dx={-50}>
        <Img src={staticFile("img/v2/mesha_drawing_lino.png")} style={{ position: "absolute", left: 300, top: -420, width: 1000, opacity: 0.08, transform: "rotate(6deg)" }} />
      </Drift>
      <LightShafts angle={24} strength={0.45} count={3} seed="b15" />
      <KineticCenter>
        <SyncQuote toks={sync("“But I looked down on him and on his house,", 181.4, 184.1)} shotStart={start} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 44, color: T.creamDim, marginBottom: 14 }} />
        <SyncQuote toks={sync("and Israel has perished", 184.1, 186.2)} shotStart={start} style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 92, color: T.cream, marginBottom: 4 }} />
        <ShatterWord text="FOREVER.”" inF={at(M(186.2))} breakF={at(M(186.95))} size={210} seed="forever" />
      </KineticCenter>
      <Dust n={60} seed="b15" />
      <Vignette2 strength={0.55} />
    </AbsoluteFill>
  ),
  B16_match: ({ at }) => (
    <MatchFrame
      leftInF={2}
      hitF={at(M(187.92))}
      rightInF={at(M(189.6))}
      threadF={at(M(190.6))}
      stampF={at(M(193.25))}
      enemyRef="The enemy · Mesha Stele, lines 4–5"
      bibleRef="The Bible · 1 Kings 16:23–24 · KJV"
      bibleText="“…began Omri to reign over Israel… And he bought the hill Samaria… and built on the hill…”"
    />
  ),
  B17_own_words: () => {
    const f = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();
    const tail = React.useContext(ProofTail);
    const out = tail ? interpolate(f, [durationInFrames - 26, durationInFrames], [1, 0], clamp) : 1;
    return (
      <AbsoluteFill style={{ opacity: out }}>
        <TealGround glow={[50, 45]} />
        <LightShafts angle={22} strength={0.5} count={4} seed="b17" />
        <Drift z0={1.0} z1={1.1}>
          <KineticCenter>
            <div style={{ fontFamily: F2.phoenician, fontSize: 260, color: T.red, direction: "rtl", textShadow: `0 0 60px ${T.redGlow}`, ...fadeUp(f, 0, 10) }}>𐤏𐤌𐤓𐤉</div>
            <div style={{ ...label(T.cream), fontSize: 22, marginTop: 30, ...fadeUp(f, 10) }}>ʿMRY · “Omri”</div>
            <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 52, color: T.cream, marginTop: 16, ...fadeUp(f, 18) }}>in his enemy's own words</div>
          </KineticCenter>
        </Drift>
        <Dust n={70} seed="b17" />
        <Vignette2 strength={0.55} />
      </AbsoluteFill>
    );
  },
};

/** 2 Kings 3:4 page, words timed to the narration (used by two shots with different camera framing). */
const TwoKings: React.FC<{ start: number; at: (p: number) => number; scale: [number, number]; x: [number, number]; first: boolean }> = ({ start, at, scale, x, first }) => {
  const f = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
  const s = first ? spring({ frame: f - at(M(152.6)), fps, config: { damping: 18, stiffness: 90 } }) : 1;
  const a = assets["mesha_full"];
  return (
    <AbsoluteFill>
      <PaperGround />
      <AbsoluteFill style={{ transformOrigin: "50% 40%", transform: `translateX(${x[0] + (x[1] - x[0]) * t}px) scale(${scale[0] + (scale[1] - scale[0]) * t})` }}>
        <CutPhoto src={a.src} w={520} h={800} seed="mesha-cut" objectPosition="50% 45%" style={{ left: 170 + (1 - s) * -260, top: 110, transform: `rotate(${-2.2 + (1 - s) * -4}deg)`, opacity: s }} />
        <div style={{ position: "absolute", left: 830, top: 150, width: 920 }}>
          <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 150, lineHeight: 1, color: T.ink, ...(first ? fadeUp(f, 6) : {}) }}>”</div>
          <div style={{ ...label(T.red), marginTop: -10, ...(first ? fadeUp(f, at(M(152.7))) : {}) }}>The Bible · 2 Kings 3:4 · KJV</div>
          <SyncQuote
            toks={sync("And Mesha king of Moab was a sheepmaster, and rendered unto the king of Israel an hundred thousand lambs, and an hundred thousand rams, with the wool.", 155.5, 164.2).map((tk, i) => ({ ...tk, hi: i >= 1 && i <= 4 }))}
            shotStart={start}
            style={{ fontFamily: F2.body, fontSize: 48, lineHeight: 1.32, color: T.ink, marginTop: 26 }}
          />
        </div>
      </AbsoluteFill>
      <Credit text={a.credit} dark />
    </AbsoluteFill>
  );
};

/** Steam: soft white plumes rising off the hot stone. */
export const Steam: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      {Array.from({ length: 14 }).map((_, i) => {
        const born = 10 + i * 6;
        const age = f - born;
        if (age < 0) return null;
        const x = 1250 + (random(`stx${i}`) - 0.5) * 420 + age * (random(`stv${i}`) - 0.3) * 2;
        const y = 760 - age * (3 + 3 * random(`sty${i}`));
        const r = 80 + age * 3;
        const o = interpolate(age, [0, 8, 70], [0, 0.35, 0], clamp);
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)", opacity: o, filter: "blur(14px)" }} />;
      })}
    </AbsoluteFill>
  );
};

export const Proof: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {SHOTS.slice(0, -1).map(([id, t], i) => {
      const end = SHOTS[i + 1][1];
      const render = SHOT_RENDER[id];
      const from = fr(t);
      const at = (p: number) => fr(p) - from;
      return (
        <Sequence key={id} from={from} durationInFrames={fr(end) - from} name={id}>
          <ShotBody render={render} start={t} at={at} />
        </Sequence>
      );
    })}
    <FilmGrain opacity={0.06} />
  </AbsoluteFill>
);

/** False when a proof scene is reused inside a longer cut (no fade-to-black at the proof's last shot). */
export const ProofTail = React.createContext(true);

/** One approved proof scene, timed exactly as in the proof, for reuse in a batch cut (Batch kind "proof"). */
export const ProofScene: React.FC<{ id: string }> = ({ id }) => {
  const t = SHOTS.find((s) => s[0] === id)![1];
  const from = fr(t);
  return (
    <ProofTail.Provider value={false}>
      <ShotBody render={SHOT_RENDER[id]} start={t} at={(p: number) => fr(p) - from} />
    </ProofTail.Provider>
  );
};

/** Renders a shot as a component so its hooks run inside the Sequence. */
const ShotBody: React.FC<{ render: ShotFn; start: number; at: (p: number) => number }> = ({ render, start, at }) => <>{render({ start, at })}</>;
