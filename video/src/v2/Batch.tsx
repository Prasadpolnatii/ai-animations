/**
 * Renders a resolved batch cut (src/v2/cuts/<id>.json, built by tools/build_cut.py) in the Stone & Scroll language.
 * One component per shot kind; every time in the cut is in batch seconds and becomes a frame offset inside its shot.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { assets } from "../data";

import { BlurLine, KineticCenter, ShatterWord } from "./Kinetic";
import { MapFlat } from "./MapFlat";
import { Drift, Dust, FilmGrainLite as FilmGrain, LightShafts, PaperGround, TealGround, TornReveal, Vignette2, artSlug } from "./fx";
import { CutPhoto, MatchFrame, fadeUp } from "./StyleFrames";
import { Credit, IllusTag, Photo, Plate, ProofScene, Recon, TornShadow, WorldWipe } from "./Proof";
import { F2, T, label } from "./theme2";

const FPS = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const fr = (s: number) => Math.round(s * FPS);
/* eslint-disable @typescript-eslint/no-explicit-any */
type Props = Record<string, any>;
type Shot = { id: string; kind: string; t: number; end: number; props: Props };
export type Cut = { id: string; fps: number; duration: number; shots: Shot[] };
type Ctx = { p: Props; rel: (t: number) => number; dur: number; start: number };

const WORLD: Record<string, "teal" | "paper"> = { stitle: "paper", sverse: "paper", spage: "paper", seal: "paper", sealmatch: "paper" };
const worldOf = (s: Shot) => WORLD[s.kind] ?? (s.kind === "list" ? (s.props.world as "teal" | "paper") : "teal");

/* ───────── small shared pieces ───────── */
const Lower: React.FC<{ l?: Props; rel: (t: number) => number; dark?: boolean; top?: number }> = ({ l, rel, dark, top = 700 }) => {
  const f = useCurrentFrame();
  if (!l) return null;
  const at = l.at !== undefined ? rel(l.at) : 6;
  return (
    <div style={{ position: "absolute", left: 120, top, width: 1100 }}>
      {l.kicker ? <div style={{ ...label(dark ? T.red : T.amber), ...fadeUp(f, at), textShadow: dark ? undefined : "0 1px 3px rgba(0,0,0,0.9)" }}>{l.kicker}</div> : null}
      {l.title ? <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 72, lineHeight: 1.02, color: dark ? T.ink : T.cream, marginTop: 12, textShadow: dark ? undefined : "0 4px 22px rgba(0,0,0,0.75)", ...fadeUp(f, at + 4) }}>{l.title}</div> : null}
      {l.sub ? <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 30, color: dark ? T.inkSoft : T.creamDim, marginTop: 12, textShadow: dark ? undefined : "0 2px 10px rgba(0,0,0,0.8)", ...fadeUp(f, at + 10) }}>{l.sub}</div> : null}
    </div>
  );
};
const wordSize = (w: string, max = 220) => Math.max(96, Math.min(max, 1750 / Math.max(4, w.length * 0.6)));
const Big: React.FC<{ b?: Props; rel: (t: number) => number }> = ({ b, rel }) =>
  b ? (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 70 }}>
      <ShatterWord text={b.text} inF={rel(b.at)} size={b.size ?? wordSize(b.text, 240)} seed={b.text} />
    </AbsoluteFill>
  ) : null;

const toksOf = (p: Props, start: number, staticIn = false) => {
  const words: string[] = String(p.text).split(" ");
  const hi: string[] = p.hi ?? [];
  return words.map((w, i) => ({ w, t: staticIn || !p.toks ? start + 0.35 + i * 0.05 : (p.toks[i] as number), hi: hi.includes(w) }));
};
const Words: React.FC<{ toks: Array<{ w: string; t: number; hi: boolean }>; start: number; style: React.CSSProperties; hiColor?: string }> = ({ toks, start, style, hiColor = T.red }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {toks.map((tk, i) => {
        const at = fr(tk.t) - fr(start) - 3;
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
const BgLayer: React.FC<{ bg?: Props; dim?: number; backdrop?: string; seed?: string }> = ({ bg, backdrop, seed }) => {
  if (!bg) return <TealGround art={backdrop} seed={seed} />;
  // pre-baked, teal-toned and dimmed (tools/make_fx_textures.py -> fx/bg/<slug>.jpg); only the drift animates
  const src = bg.lino ? bg.lino : bg.photo ? assets[bg.photo].src : `img/v2/scenes/${bg.plate}.jpg`;
  return (
    <AbsoluteFill style={{ background: T.tealDeep, overflow: "hidden" }}>
      <Drift z0={1.0} z1={1.08} dx={-60}>
        <Img src={staticFile(`fx/bg/${artSlug(src)}.jpg`)} style={{ position: "absolute", left: -192, top: -108, width: 2304, height: 1296, maxWidth: "none" }} />
      </Drift>
    </AbsoluteFill>
  );
};
const MARK = {
  teal: { check: "#8cc49a", x: T.red, q: T.amber, dot: T.cream },
  paper: { check: "#3f7d4f", x: T.red, q: "#b5822a", dot: T.ink },
} as const;
const Mark: React.FC<{ m: string; world: "teal" | "paper" }> = ({ m, world }) => {
  const c = (MARK[world] as Record<string, string>)[m] ?? T.cream;
  const sym = m === "check" ? "✓" : m === "x" ? "✕" : m === "q" ? "?" : "•";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 22, border: `3px solid ${c}`, color: c, fontFamily: F2.impact, fontWeight: 900, fontSize: 26, marginRight: 22, flex: "0 0 auto" }}>{sym}</span>
  );
};
const Stamp: React.FC<{ at: number; text: string; x?: number; y?: number }> = ({ at, text, x = 960, y = 860 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  if (f < at) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(-4deg) scale(${2.2 - 1.2 * s})`, opacity: interpolate(s, [0, 0.2], [0, 1], clamp), fontFamily: F2.impact, fontWeight: 900, fontSize: 54, letterSpacing: "0.12em", color: T.red, border: `5px solid ${T.red}`, padding: "8px 26px 6px", background: "rgba(244,238,226,0.94)", boxShadow: "0 12px 30px rgba(0,0,0,0.35)", whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
};

/* ───────── shot kinds ───────── */
const K: Record<string, React.FC<Ctx>> = {
  card: ({ p }) => {
    const f = useCurrentFrame();
    const reveal = interpolate(f, [0, 30], [0, 1], clamp);
    const credit = p.photo ? assets[p.photo].credit : undefined;
    return (
      <AbsoluteFill>
        {p.plate ? (
          <AbsoluteFill>
            <Plate id={p.plate} z={[1.12, 1.05]} />
            <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(8,27,33,0.92) 0%, rgba(8,27,33,0.7) 45%, rgba(8,27,33,0.2) 100%)" }} />
          </AbsoluteFill>
        ) : (
          <TealGround glow={[68, 35]} />
        )}
        <LightShafts angle={22} strength={0.5} count={4} seed={`card${p.title}`} />
        {p.lino ? (
          <Drift z0={1.0} z1={1.06} dx={-30}>
            <div style={{ position: "absolute", left: 980, top: 170, width: 820, height: 740, filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.55))" }}>
              <TornReveal p={reveal} dir="up" w={820} h={740} seed={`cu${p.title}`} amp={26}>
                <Img src={staticFile(p.lino)} style={{ width: 820, height: 740, objectFit: "cover" }} />
              </TornReveal>
            </div>
          </Drift>
        ) : null}
        {p.photo ? (
          <Drift z0={1.0} z1={1.06} dx={-24}>
            <div style={{ position: "absolute", left: 1060, top: 130, opacity: reveal }}>
              <CutPhoto src={assets[p.photo].src} w={640} h={800} seed={`cp${p.title}`} style={{ position: "relative", transform: "rotate(2deg)" }} />
            </div>
          </Drift>
        ) : null}
        <AbsoluteFill style={{ padding: "0 0 0 150px", justifyContent: "center" }}>
          {p.act ? <div style={{ ...label(T.creamDim), fontSize: 16, ...fadeUp(f, 6) }}>{p.act}</div> : null}
          <div style={{ ...label(T.amber), marginTop: 10, ...fadeUp(f, 12) }}>{p.num}</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 104, lineHeight: 0.98, color: T.cream, marginTop: 18, whiteSpace: "pre-line", maxWidth: p.lino || p.photo ? 760 : 1400, ...fadeUp(f, 20) }}>{p.title}</div>
          <div style={{ fontFamily: F2.impact, fontWeight: 600, fontSize: 30, color: T.creamDim, marginTop: 22, maxWidth: p.lino || p.photo ? 760 : 1400, ...fadeUp(f, 34) }}>{p.sub}</div>
        </AbsoluteFill>
        <Dust n={80} seed={`card${p.num}`} />
        <Vignette2 strength={0.5} />
        {p.tag ? <IllusTag text={p.tag} /> : null}
        {credit ? <Credit text={credit} /> : null}
      </AbsoluteFill>
    );
  },
  plate: ({ p, rel }) => (
    <Plate id={p.id} z={p.z ?? [1.05, 1.12]} x={p.x} y={p.y} shake={p.shake} fire={p.fire} lantern={p.lantern} scrim={p.label ? "bl" : p.scrim}>
      <Dust n={50} seed={`pl${p.id}`} color="255, 225, 180" />
      <Big b={p.big} rel={rel} />
      <Lower l={p.label} rel={rel} />
    </Plate>
  ),
  photo: ({ p, rel }) => {
    const f = useCurrentFrame();
    const mk = p.marker;
    return (
      <Photo id={p.asset} pos={p.pos} z={p.z ?? [1.04, 1.12]} x={p.x} y={p.y} window={p.raw ? false : (p.window ?? true)} tealTone={p.tealTone} raw={p.raw}>
        <Lower l={p.label} rel={rel} />
        {mk ? (
          <>
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
              <path d="M 1480 90 L 1480 990 M 1460 90 L 1500 90 M 1460 990 L 1500 990" stroke={T.cream} strokeWidth={2.5} pathLength={1} strokeDasharray={`${interpolate(f, [rel(mk.at), rel(mk.at) + 18], [0, 1], clamp)} 1`} fill="none" />
            </svg>
            <div style={{ position: "absolute", left: 1520, top: 480, fontFamily: F2.impact, fontWeight: 900, fontSize: 64, color: T.cream, textShadow: "0 3px 14px rgba(0,0,0,0.8)", ...fadeUp(f, rel(mk.at)) }}>
              {mk.text}
              <div style={{ fontWeight: 600, fontSize: 26, color: T.creamDim }}>{mk.sub}</div>
            </div>
          </>
        ) : null}
        {p.tag ? (
          <div style={{ position: "absolute", left: 48, bottom: 30, fontFamily: F2.impact, fontWeight: 800, fontSize: 13, letterSpacing: "0.2em", color: T.cream, border: `1.2px solid ${T.cream}`, padding: "3px 8px", textTransform: "uppercase" }}>{p.tag}</div>
        ) : null}
      </Photo>
    );
  },
  // an approved proof scene (cold open / Ch. 1), reused frame-for-frame in a longer cut
  proof: ({ p }) => <ProofScene id={p.scene} />,
  // a small real photo, never blown up full-screen: hand-cut print on the teal ground
  frame: ({ p, rel }) => {
    const a = assets[p.asset];
    const z = p.z ?? [1.0, 1.07];
    return (
      <AbsoluteFill>
        <TealGround glow={[72, 42]} art={p.backdrop} seed={`fr${p.asset}`} />
        <LightShafts angle={24} strength={0.42} count={3} seed={`fr${p.asset}`} />
        <Drift z0={z[0]} z1={z[1]} dx={-26} origin="70% 45%">
          <div style={{ position: "absolute", left: 1010, top: 130 }}>
            <CutPhoto src={a.src} w={700} h={740} seed={`fr${p.asset}`} objectPosition={p.pos ?? "50% 45%"} style={{ position: "relative", transform: "rotate(-1.5deg)" }} />
          </div>
        </Drift>
        <Dust n={50} seed={`fr${p.asset}`} />
        <Lower l={p.label} rel={rel} />
        <Vignette2 strength={0.5} />
        <Credit text={a.credit} />
      </AbsoluteFill>
    );
  },
  lino: ({ p, rel }) => {
    const f = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();
    const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
    const z = p.z ?? [1.02, 1.1];
    const x = p.x ?? [0, -40];
    const y = p.y ?? [0, 0];
    return (
      <AbsoluteFill>
        <TealGround glow={[50, 40]} />
        <AbsoluteFill style={{ transform: `translate(${x[0] + (x[1] - x[0]) * t}px, ${y[0] + (y[1] - y[0]) * t}px) scale(${z[0] + (z[1] - z[0]) * t})` }}>
          <Img src={staticFile(p.img)} style={{ position: "absolute", left: 60, top: 60, width: 1800, height: 960, objectFit: "contain", filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.5))" }} />
        </AbsoluteFill>
        <LightShafts angle={22} strength={0.4} count={3} seed={`li${p.img}`} />
        <Dust n={50} seed={`li${p.img}`} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 50% 45% at 12% 88%, rgba(8,27,33,0.85) 0%, rgba(8,27,33,0) 100%)" }} />
        <Lower l={p.label} rel={rel} />
        <Vignette2 strength={0.5} />
        {p.tag ? <IllusTag text={p.tag} /> : null}
      </AbsoluteFill>
    );
  },
  map: ({ p, rel }) => {
    const S = (v: number) => rel(v);
    const cams = (p.cams as Props[]).map((c) => ({ f: S(c.t), lon: c.lon, lat: c.lat, zoom: c.zoom }));
    const regions = (p.regions ?? []).map((r: Props) => ({ ...r, inF: S(r.inF) }));
    const labels = (p.labels ?? []).map((l: Props) => ({ ...l, inF: S(l.inF) }));
    const routes = (p.routes ?? []).map((r: Props) => ({ ...r, inF: S(r.inF), dur: Math.round((r.dur ?? 1.5) * FPS) }));
    const title = p.title ? { ...p.title, inF: S(p.title.inF) } : undefined;
    const badge = p.badge ? { ...p.badge, src: assets[p.badge.asset].src, credit: assets[p.badge.asset].credit, inF: S(p.badge.inF) } : undefined;
    return <MapFlat cams={cams} regions={regions} labels={labels} routes={routes} title={title} badge={badge} />;
  },
  kinetic: ({ p, rel, dur }) => (
    <AbsoluteFill>
      <BgLayer bg={p.bg} backdrop={p.backdrop} seed={p.word} />
      <LightShafts angle={26} strength={0.4} count={3} seed={`k${p.word}`} />
      <Dust n={60} seed={`k${p.word}`} />
      <KineticCenter>
        {p.pre ? <BlurLine text={p.pre} inF={2} perWord={3} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 46, color: T.creamDim, marginBottom: 10, textAlign: "center" }} /> : null}
        <ShatterWord text={p.word} inF={Math.max(0, Math.min(rel(p.word_at), dur - (2 * [...String(p.word)].length + 26)))} breakF={p.break_at === "end" ? dur - 14 : p.break_at ? rel(p.break_at) : undefined} size={wordSize(p.word)} color={p.red ? T.red : T.cream} seed={p.word} />
        {p.post ? <BlurLine text={p.post} inF={Math.min(rel(p.post_at), dur - (3 * String(p.post).split(" ").length + 22))} perWord={3} style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 42, color: T.creamDim, marginTop: 14, textAlign: "center" }} /> : null}
      </KineticCenter>
      <Vignette2 strength={0.55} />
    </AbsoluteFill>
  ),
  equote: ({ p, start }) => {
    const toks = toksOf(p, start);
    const size = toks.length > 18 ? 58 : 68;
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ transform: p.second ? "scale(1.06)" : undefined }}>
          <BgLayer bg={p.bg} dim={0.74} backdrop={p.backdrop} seed={p.label} />
        </AbsoluteFill>
        <LightShafts angle={22} strength={0.4} count={3} seed={`eq${p.label}`} />
        <Dust n={50} seed={`eq${p.label}`} />
        <Drift z0={p.second ? 1.06 : 1.0} z1={p.second ? 1.12 : 1.06} dx={-10} dy={-12} origin="0% 45%">
          <div style={{ position: "absolute", left: 140, top: p.second ? 300 : 280, width: 1440 }}>
            <div style={label(T.amber)}>{p.label}</div>
            <Words toks={toks} start={start} style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: size, lineHeight: 1.14, color: T.cream, marginTop: 22 }} />
          </div>
        </Drift>
        <Vignette2 strength={0.5} />
      </AbsoluteFill>
    );
  },
  sverse: ({ p, start }) => {
    const f = useCurrentFrame();
    const toks = toksOf(p, start, p.static);
    const cut = p.cut as Props | undefined;
    const second = !!p.second;
    const hasCut = !!cut && !second;
    const left = hasCut ? 830 : 220;
    const w = hasCut ? 930 : 1480;
    const cutSrc = cut ? (cut.photo ? assets[cut.photo].src : `img/v2/scenes/${cut.plate}.jpg`) : "";
    return (
      <AbsoluteFill>
        <PaperGround />
        <Drift z0={second ? 1.06 : 1.0} z1={second ? 1.12 : 1.06} dx={-10} dy={-10} origin="0% 45%">
          {hasCut ? (
            <div style={{ position: "absolute", left: 160, top: 130 }}>
              <CutPhoto src={cutSrc} w={540} h={760} seed={`sv${p.ref}`} objectPosition={cut!.pos ?? "50% 45%"} style={{ position: "relative", transform: "rotate(-2deg)" }} />
              <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 13, letterSpacing: "0.2em", color: T.inkSoft, marginTop: 16 }}>
                {cut!.plate ? "RECONSTRUCTION" : p.tag ? p.tag.toUpperCase() : assets[cut!.photo].credit}
              </div>
            </div>
          ) : null}
          <div style={{ position: "absolute", left, top: p.big ? 150 : 200, width: w }}>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 140, lineHeight: 0.9, color: T.ink, ...fadeUp(f, 4) }}>”</div>
            <div style={{ ...label(T.red), marginTop: 2, ...fadeUp(f, 8) }}>{p.ref}</div>
            {p.big ? <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 150, lineHeight: 1, color: T.red, marginTop: 14, ...fadeUp(f, 12) }}>{p.big}</div> : null}
            <Words toks={toks} start={start} style={{ fontFamily: F2.body, fontSize: toks.length > 26 ? 44 : 50, lineHeight: 1.3, color: T.ink, marginTop: 24 }} />
          </div>
        </Drift>
      </AbsoluteFill>
    );
  },
  stitle: ({ p, rel }) => {
    const f = useCurrentFrame();
    return (
      <AbsoluteFill>
        <PaperGround />
        <Drift z0={1.0} z1={1.07} dx={-10} dy={-10} origin="0% 50%">
          <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 200, paddingRight: 200 }}>
            <div style={{ ...label(T.red), ...fadeUp(f, 6) }}>{p.kicker}</div>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 170, lineHeight: 1, color: p.ink ? T.ink : T.red, marginTop: 14, ...fadeUp(f, 10, 10) }}>{p.big}</div>
            {p.sub ? <div style={{ fontFamily: F2.body, fontSize: 48, color: T.ink, marginTop: 26, maxWidth: 1400, ...fadeUp(f, p.sub_at !== undefined ? rel(p.sub_at) : 24) }}>{p.sub}</div> : null}
          </AbsoluteFill>
        </Drift>
      </AbsoluteFill>
    );
  },
  list: ({ p, rel }) => {
    const f = useCurrentFrame();
    const world = (p.world ?? "teal") as "teal" | "paper";
    const dark = world === "paper";
    return (
      <AbsoluteFill>
        {dark ? <PaperGround seed={p.kicker} /> : <TealGround glow={[40, 40]} art={p.backdrop} seed={p.kicker} />}
        {!dark ? <LightShafts angle={22} strength={0.35} count={3} seed={`ls${p.kicker}`} /> : null}
        <Drift z0={p.second ? 1.06 : 1.0} z1={p.second ? 1.12 : 1.06} dx={-10} dy={-12} origin="0% 45%">
          <div style={{ position: "absolute", left: 170, top: 300, width: 1500 }}>
            <div style={{ ...label(dark ? T.red : T.amber), ...fadeUp(f, 4) }}>{p.kicker}</div>
            {(p.items as Props[]).map((it, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", marginTop: i === 0 ? 34 : 26, ...fadeUp(f, rel(it.at)) }}>
                <Mark m={it.mark} world={world} />
                <div style={{ fontFamily: dark ? F2.body : F2.impact, fontWeight: dark ? 400 : 700, fontSize: dark ? 50 : 50, color: dark ? T.ink : T.cream, lineHeight: 1.18 }}>{it.text}</div>
              </div>
            ))}
          </div>
        </Drift>
        {!dark ? <Dust n={40} seed={`ls${p.kicker}`} /> : null}
      </AbsoluteFill>
    );
  },
  meter: ({ p, rel, dur }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const RC: Record<string, [string, string, number]> = { green: ["#7fb87a", "GREEN · CONFIRMED", 0.17], yellow: ["#d8b24a", "YELLOW · ONE DETAIL DEBATED", 0.5], orange: ["#d9823a", "ORANGE · DEBATED", 0.83] };
    return (
      <AbsoluteFill>
        <TealGround glow={[50, 50]} art={p.backdrop} seed="meter" />
        <LightShafts angle={22} strength={0.45} count={4} seed="meter" />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.06 * (f / dur)}) translateX(${-30 * (f / dur)}px)` }}>
          <div style={{ width: 1180 }}>
            <div style={{ ...label(T.amber), fontSize: 22, ...fadeUp(f, 2) }}>Evidence meter</div>
            {(p.items as Props[]).map((it, i) => {
              const short = dur < 90;
              const at = Math.max(4 + i * 6, Math.min(rel(it.at), dur - 40));
              const s = spring({ frame: f - at, fps, config: short ? { damping: 16, stiffness: 300 } : { damping: 12, stiffness: 160 } });
              const [col, word, pos] = RC[it.rating];
              return (
                <div key={i} style={{ marginTop: 40, ...fadeUp(f, Math.max(4, at - 16)) }}>
                  <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 44, color: T.cream }}>{it.label}</div>
                  <div style={{ position: "relative", display: "flex", gap: 10, marginTop: 18 }}>
                    {["#7fb87a", "#d8b24a", "#d9823a"].map((c, k) => (
                      <div key={k} style={{ flex: 1, height: 20, background: c, opacity: RC[it.rating][0] === c ? (0.35 + 0.65 * s) * (0.82 + 0.18 * Math.sin(f / 7)) : 0.28, boxShadow: RC[it.rating][0] === c && s > 0.5 ? `0 0 ${18 + 14 * Math.sin(f / 7)}px ${c}` : undefined }} />
                    ))}
                    <div style={{ position: "absolute", left: `${pos * 100 + 0.8 * Math.sin(f / 9)}%`, top: -18 - 4 * Math.abs(Math.sin(f / 11)), transform: `translateX(-50%) scale(${s})`, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: `16px solid ${T.cream}` }} />
                  </div>
                  <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 36, letterSpacing: "0.1em", color: col, marginTop: 14, opacity: s }}>{word}</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
        <Dust n={40} seed="meter" />
        <Vignette2 strength={0.5} />
      </AbsoluteFill>
    );
  },
  match: ({ p, rel, dur }) => {
    const eq = String(p.enemyQuote ?? "").split(" ").map((w) => [w, w === p.enemyHi] as [string, boolean]);
    return (
      <MatchFrame
        leftInF={2}
        hitF={Math.max(6, rel(p.hitAt))}
        rightInF={Math.max(8, rel(p.rightAt))}
        threadF={Math.max(12, rel(p.threadAt))}
        stampF={rel(p.stampAt)}
        enemyRef={p.enemyRef}
        enemyWord={p.enemyWord}
        enemyScript={p.enemyScript}
        enemyScriptFont={p.enemyScriptFont === "impact" ? F2.impact : F2.phoenician}
        enemyNote={p.enemyNote}
        enemyQuote={eq.length > 1 ? eq : undefined}
        bibleRef={p.bibleRef}
        bibleWord={p.bibleWord}
        bibleText={p.bibleText}
        stampText={p.stampText}
      />
    );
  },
  letters: ({ p, rel }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const L = [...String(p.letters)];
    const lat = String(p.latin).split(" ");
    const at = rel(p.lettersAt);
    return (
      <AbsoluteFill>
        <BgLayer bg={{ photo: "teldan_stele" }} dim={0.8} />
        <LightShafts angle={22} strength={0.45} count={3} seed="letters" />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.0012 * f}) translateX(${-0.4 * f}px)` }}>
          <div style={{ ...label(T.amber), fontSize: 22, ...fadeUp(f, 4) }}>Read right to left · typeset</div>
          <div style={{ display: "flex", flexDirection: "row-reverse", gap: 34, marginTop: 40 }}>
            {L.map((ch, i) => {
              const s = spring({ frame: f - at - i * 7, fps, config: { damping: 12, stiffness: 180 } });
              return (
                <div key={i} style={{ textAlign: "center", opacity: interpolate(s, [0, 0.3], [0, 1], clamp), transform: `translateY(${(1 - s) * -40}px) scale(${1.3 - 0.3 * s})` }}>
                  <div style={{ fontFamily: F2.phoenician, fontSize: 170, color: T.cream, lineHeight: 1.1, textShadow: `0 0 ${30 * s}px rgba(242,180,92,0.45)` }}>{ch}</div>
                  <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 40, color: T.amber, marginTop: 6, ...fadeUp(f, rel(p.latin_at) + i * 3) }}>{lat[i]}</div>
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: F2.impact, fontWeight: 700, fontSize: 40, color: T.creamDim, marginTop: 40, ...fadeUp(f, rel(p.latin_at) + 20) }}>six letters, run together as a single name</div>
        </AbsoluteFill>
        <Dust n={60} seed="letters" />
        <Vignette2 strength={0.55} />
        <Credit text={assets["teldan_stele"].credit} />
      </AbsoluteFill>
    );
  },
  compare: ({ p, rel }) => {
    const f = useCurrentFrame();
    const r = p.right_at !== undefined ? rel(p.right_at) : 30;
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", inset: 0, clipPath: "polygon(46% 0, 100% 0, 100% 100%, 46% 100%)" }}>
          <PaperGround />
          <div style={{ position: "absolute", left: 1060, top: 420, width: 760 }}>
            <div style={{ ...label(T.red), ...fadeUp(f, 14) }}>{p.right.label}</div>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 72, lineHeight: 1.05, color: T.ink, marginTop: 18, ...fadeUp(f, Math.min(r, 40)) }}>{p.right.text}</div>
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0 }}>
          <TornShadow p={0.51} seed="compare" amp={34} dx={0.008} />
          <TornReveal p={0.51} dir="right" seed="compare" amp={34}>
            <TealGround glow={[25, 40]} art={p.backdrop} seed="compare" />
            <div style={{ position: "absolute", left: 120, top: 200 }}>
              <div style={{ ...label(T.amber), fontSize: 22, ...fadeUp(f, 2) }}>{p.kicker ?? "Who's telling the truth?"}</div>
              <div style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: 78, lineHeight: 1, color: T.cream, marginTop: 14, width: 760, ...fadeUp(f, 4) }}>{p.title}</div>
            </div>
            <div style={{ position: "absolute", left: 120, top: 520, width: 760 }}>
              <div style={{ ...label(T.amber), ...fadeUp(f, 8) }}>{p.left.label}</div>
              <div style={{ fontFamily: F2.impact, fontWeight: 800, fontSize: 58, lineHeight: 1.1, color: T.cream, marginTop: 18, ...fadeUp(f, 10) }}>{p.left.text}</div>
            </div>
          </TornReveal>
        </div>
      </AbsoluteFill>
    );
  },
  spage: ({ p, rel }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const s = spring({ frame: f, fps, config: { damping: 18, stiffness: 110 } });
    return (
      <AbsoluteFill>
        <PaperGround />
        <Drift z0={1.0} z1={1.05} dx={-20}>
          <div style={{ position: "absolute", left: 220, top: 90, transform: `translateY(${(1 - s) * 80}px) rotate(-1.5deg)`, opacity: s }}>
            <CutPhoto src={p.img} w={520} h={840} seed="spage" objectPosition="50% 50%" style={{ position: "relative" }} />
          </div>
          <div style={{ position: "absolute", left: 900, top: 330, width: 860 }}>
            <div style={{ ...label(T.red), ...fadeUp(f, 8) }}>Hezekiah's Tunnel</div>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 170, lineHeight: 1, color: T.ink, marginTop: 10, ...fadeUp(f, rel(p.big_at), 10) }}>{p.big}</div>
            <div style={{ fontFamily: F2.body, fontSize: 52, color: T.ink, marginTop: 18, ...fadeUp(f, rel(p.sub_at)) }}>{p.sub}</div>
            <div style={{ fontFamily: F2.body, fontSize: 20, color: T.inkSoft, marginTop: 60, ...fadeUp(f, 20) }}>{p.caption}</div>
          </div>
        </Drift>
      </AbsoluteFill>
    );
  },
  seal: ({ p, rel }) => {
    const f = useCurrentFrame();
    const draw = interpolate(f, [rel(p.inAt), rel(p.inAt) + 40], [0, 1], clamp);
    return (
      <AbsoluteFill>
        <PaperGround />
        <Drift z0={1.0} z1={1.05} dx={-16}>
          <SealDrawing x={600} y={540} draw={draw} />
          <div style={{ position: "absolute", left: 1080, top: 400, width: 720 }}>
            <div style={{ ...label(T.red), ...fadeUp(f, 6) }}>The king's seal · Ophel, Jerusalem · announced 2015</div>
            <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 84, lineHeight: 1.04, color: T.ink, marginTop: 16, ...fadeUp(f, 10) }}>A tiny clay seal impression</div>
            <div style={{ fontFamily: F2.body, fontSize: 40, color: T.inkSoft, marginTop: 18, ...fadeUp(f, rel(p.readAt)) }}>smaller than a fingernail</div>
          </div>
        </Drift>
        <div style={{ position: "absolute", left: 48, bottom: 30, display: "flex", gap: 10, alignItems: "center", fontFamily: F2.impact, fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase" }}>
          <span style={{ border: `1.2px solid ${T.ink}`, color: T.ink, padding: "3px 8px", fontWeight: 800 }}>Illustration</span>
          <span style={{ color: T.inkSoft, fontWeight: 600 }}>line drawing after the published bulla · letters typeset · no free photo exists</span>
        </div>
      </AbsoluteFill>
    );
  },
  sealmatch: ({ p, rel, dur }) => {
    const f = useCurrentFrame();
    const hit = interpolate(f, [rel(p.hitAt), rel(p.hitAt) + 8], [0, 1], clamp);
    const stampAt = Math.max(14, Math.min(rel(p.stampAt), dur - 36));
    const threadAt = Math.max(8, Math.min(rel(p.threadAt), stampAt - 24));
    const line = interpolate(f, [threadAt, threadAt + 20], [0, 1], clamp);
    const red = (on: boolean) => (on && hit > 0.5 ? T.red : T.ink);
    return (
      <AbsoluteFill>
        <PaperGround seed="sealmatch" />
        <AbsoluteFill style={{ transformOrigin: "50% 50%", transform: `translate3d(${-10 * (f / dur)}px, ${-6 * (f / dur)}px, 0) scale(${1 + 0.04 * (f / dur)})` }}>
        <SealDrawing x={430} y={400} draw={1} scale={0.62} />
        <div style={{ position: "absolute", left: 150, top: 640, width: 620 }}>
          <div style={label(T.red)}>The seal · Judah's voice</div>
          <div style={{ fontFamily: F2.display, fontWeight: 800, fontSize: 52, lineHeight: 1.12, color: T.ink, marginTop: 14 }}>
            “Belonging to <span style={{ color: red(true) }}>Hezekiah, son of Ahaz, king of Judah</span>”
          </div>
        </div>
        <div style={{ position: "absolute", left: 1060, top: 360, width: 720 }}>
          <div style={{ ...label(T.red), ...fadeUp(f, 10) }}>The Bible · 2 Kings 18:1 · KJV</div>
          <div style={{ fontFamily: F2.body, fontSize: 46, lineHeight: 1.3, color: T.ink, marginTop: 18, ...fadeUp(f, 16) }}>
            “…that <span style={{ color: red(true) }}>Hezekiah the son of Ahaz king of Judah</span> began to reign.”
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <path d="M 720 700 C 860 560, 900 560, 1060 470" pathLength={1} strokeDasharray={`${line} 1`} stroke={T.red} strokeWidth={5} fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${T.redGlow})` }} />
        </svg>
        </AbsoluteFill>
        <Stamp at={stampAt} text={p.stampText} y={900} />
      </AbsoluteFill>
    );
  },
  slams: ({ p, rel }) => {
    const f = useCurrentFrame();
    const { fps } = useVideoConfig();
    const words = p.words as Array<[string, number]>;
    // lastScale: shrink a long red last line (and soften its slam-in) so it stays inside the safe area
    const ls: number = p.lastScale ?? 1;
    return (
      <AbsoluteFill>
        <TealGround glow={[50, 50]} art={p.backdrop} seed="slams" />
        <LightShafts angle={24} strength={0.4} count={3} seed="slams" />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          {words.map(([w, at], i) => {
            const s = spring({ frame: f - rel(at), fps, config: { damping: 11, stiffness: 240, mass: 0.6 } });
            const last = i === words.length - 1;
            return (
              <div key={i} style={{ fontFamily: F2.impact, fontWeight: 900, fontSize: Math.min(last ? 210 : 120, 2300 / w.length) * (last ? ls : 1), lineHeight: 1.05, whiteSpace: "nowrap", color: last ? T.red : T.cream, opacity: interpolate(s, [0, 0.25], [0, last ? 1 : 0.85], clamp), transform: `scale(${last && p.lastScale ? 1.25 - 0.25 * s : 1.6 - 0.6 * s})`, textShadow: last ? `0 0 40px ${T.redGlow}` : "0 8px 30px rgba(0,0,0,0.45)" }}>
                {w}
              </div>
            );
          })}
        </AbsoluteFill>
        <Dust n={50} seed="slams" />
        <Vignette2 strength={0.55} />
      </AbsoluteFill>
    );
  },
  split: ({ p, rel, dur }) => {
    const f = useCurrentFrame();
    const stampAt = Math.max(14, Math.min(rel(p.stampAt), dur - 36));
    const threadAt = Math.max(8, Math.min(rel(p.threadAt), stampAt - 24));
    const line = interpolate(f, [threadAt, threadAt + 20], [0, 1], clamp);
    const ph = assets[p.right.photo];
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", inset: 0, clipPath: "polygon(46% 0, 100% 0, 100% 100%, 46% 100%)" }}>
          <PaperGround />
          <CutPhoto src={ph.src} w={720} h={520} seed="split" style={{ left: 1060, top: 220, transform: "rotate(2deg)" }} />
          <div style={{ position: "absolute", left: 1080, top: 790, ...label(T.red) }}>{p.right.label}</div>
          <div style={{ position: "absolute", right: 48, bottom: 32, fontFamily: F2.impact, fontWeight: 500, fontSize: 15, color: "rgba(22,19,15,0.6)" }}>{ph.credit}</div>
        </div>
        <div style={{ position: "absolute", inset: 0 }}>
          <TornShadow p={0.51} seed="split" amp={34} dx={0.008} />
          <TornReveal p={0.51} dir="right" seed="split" amp={34}>
            <TealGround glow={[25, 40]} />
            <Drift z0={1.0} z1={1.05} dx={-20}>
              <Img src={staticFile(p.left.lino)} style={{ position: "absolute", left: 80, top: 200, width: 800, height: 540, objectFit: "contain" }} />
            </Drift>
            <div style={{ position: "absolute", left: 120, top: 790, ...label(T.amber) }}>{p.left.label}</div>
            <IllusTag text="after Layard's drawing · Wellcome Collection · CC BY 4.0" />
          </TornReveal>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <path d="M 700 470 C 860 380, 960 560, 1100 470" pathLength={1} strokeDasharray={`${line} 1`} stroke={T.red} strokeWidth={5} fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${T.redGlow})` }} />
        </svg>
        <Stamp at={stampAt} text={p.stampText} y={920} />
      </AbsoluteFill>
    );
  },
};

/** A royal bulla as a line drawing: winged sun and typeset Paleo-Hebrew (no photo of this seal is freely licensed). */
const SealDrawing: React.FC<{ x: number; y: number; draw: number; scale?: number }> = ({ x, y, draw, scale = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${scale})` }}>
    <svg width={760} height={680} viewBox="-380 -340 760 680" style={{ display: "block" }}>
      <ellipse rx={330} ry={290} fill="rgba(160,110,70,0.10)" stroke={T.ink} strokeWidth={5} pathLength={1} strokeDasharray={`${draw} 1`} />
      <ellipse rx={300} ry={262} fill="none" stroke="rgba(22,19,15,0.45)" strokeWidth={2} pathLength={1} strokeDasharray={`${draw} 1`} />
      <line x1={-250} y1={-70} x2={250} y2={-70} stroke="rgba(22,19,15,0.55)" strokeWidth={2} opacity={draw} />
      <line x1={-250} y1={95} x2={250} y2={95} stroke="rgba(22,19,15,0.55)" strokeWidth={2} opacity={draw} />
      <g opacity={draw} stroke={T.ink} strokeWidth={4} fill="none" strokeLinecap="round">
        <circle cx={0} cy={12} r={30} />
        {[0, 1, 2].map((k) => (
          <React.Fragment key={k}>
            <path d={`M -36 ${k * 12} C -110 ${-30 + k * 16} -170 ${-10 + k * 20} -${200 - k * 30} ${26 + k * 10}`} />
            <path d={`M 36 ${k * 12} C 110 ${-30 + k * 16} 170 ${-10 + k * 20} ${200 - k * 30} ${26 + k * 10}`} />
          </React.Fragment>
        ))}
      </g>
    </svg>
    <div style={{ position: "absolute", left: 0, top: 0, width: 760, height: 680, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: draw }}>
      <div style={{ fontFamily: F2.phoenician, fontSize: 64, color: T.ink, direction: "rtl", marginBottom: 170 }}>𐤋𐤇𐤆𐤒𐤉𐤄𐤅 𐤀𐤇𐤆</div>
      <div style={{ fontFamily: F2.phoenician, fontSize: 64, color: T.ink, direction: "rtl" }}>𐤌𐤋𐤊 𐤉𐤄𐤃𐤄</div>
    </div>
  </div>
);

const ShotBody: React.FC<{ s: Shot; prev?: Shot }> = ({ s, prev }) => {
  const C = K[s.kind];
  const from = fr(s.t);
  const ctx: Ctx = { p: s.props, rel: (t: number) => fr(t) - from, dur: fr(s.end) - from, start: s.t };
  const body = C ? <C {...ctx} /> : <AbsoluteFill style={{ background: "#300" }} />;
  const w = worldOf(s);
  const pw = prev ? worldOf(prev) : w;
  return pw !== w ? (
    <WorldWipe from={pw} seed={s.id}>
      {body}
    </WorldWipe>
  ) : (
    body
  );
};

export const Batch: React.FC<{ cut: Cut }> = ({ cut }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {cut.shots.map((s, i) => {
      const from = fr(s.t);
      return (
        <Sequence key={s.id} from={from} durationInFrames={fr(s.end) - from} name={s.id}>
          <ShotBody s={s} prev={cut.shots[i - 1]} />
        </Sequence>
      );
    })}
    <FilmGrain opacity={0.06} />
  </AbsoluteFill>
);

// keep the linter quiet about intentionally unused imports used only by some kinds
void random;
void Recon;
